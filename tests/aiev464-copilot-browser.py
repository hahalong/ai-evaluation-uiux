#!/usr/bin/env python3
"""Multi-viewport Playwright verification for AIEV-464 docked/resizable AI sidebar."""
import functools
import http.server
import os
import pathlib
import socketserver
import sys
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent / "dist"


def launch_browser(p):
    exe = os.getenv("CHROME")
    if exe:
        return p.chromium.launch(headless=True, executable_path=exe)
    try:
        return p.chromium.launch(headless=True, channel="chrome")
    except Exception:
        return p.chromium.launch(headless=True)


def start_server():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    class QuietTCPServer(socketserver.TCPServer):
        allow_reuse_address = True
    httpd = QuietTCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def assert_eq(cond, msg):
    if not cond:
        raise AssertionError(msg)
    print(f"  [PASS] {msg}")


def main():
    httpd, port = start_server()
    url = f"http://127.0.0.1:{port}/aiev94-v1.4/index.html"
    try:
        with sync_playwright() as p:
            browser = launch_browser(p)

            # 1. Desktop 1440x900: side-by-side non-overlapping, rail auto-collapse/restore, drag resize & persist, Esc close
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)

            page.goto(url, wait_until="networkidle")
            sb_before = page.locator("#sidebar").bounding_box()["width"]
            assert_eq(abs(sb_before - 224) <= 2, f"1440x900 initial sidebar width={sb_before:.0f}px (224px)")
            assert_eq(page.locator("#btn-ai-toggle").get_attribute("aria-expanded") == "false", "aria-expanded=false before open")

            page.click("#btn-ai-toggle")
            page.wait_for_selector("#ai-sidebar:not(.hidden)")
            page.wait_for_function("() => Math.abs(document.getElementById('sidebar').getBoundingClientRect().width - 68) <= 2")
            assert_eq(page.locator("#btn-ai-toggle").get_attribute("aria-expanded") == "true", "aria-expanded=true after open")

            sb_open = page.locator("#sidebar").bounding_box()["width"]
            main_box = page.locator("#main-content").bounding_box()
            ai_box = page.locator("#ai-sidebar").bounding_box()
            assert_eq(abs(sb_open - 68) <= 2, f"1440x900 sidebar auto-collapsed to rail={sb_open:.0f}px (68px)")
            assert_eq(main_box["x"] + main_box["width"] <= ai_box["x"] + 1, f"1440x900 no overlap: main.right={main_box['x']+main_box['width']:.1f} <= ai.left={ai_box['x']:.1f}")
            assert_eq(main_box["width"] >= 560, f"1440x900 main width={main_box['width']:.0f} >= 560px")
            assert_eq(abs(ai_box["width"] - 360) <= 2, f"1440x900 default AI panel width={ai_box['width']:.0f}px (360px)")
            overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            assert_eq(overflow <= 2, f"1440x900 zero horizontal overflow ({overflow}px)")

            # Main area stays interactive while AI panel is open (switch to eval tasks)
            page.click('[data-nav-mod="eval"]')
            assert_eq(page.locator("#ai-sidebar").is_visible(), "1440x900 main navigation clickable while AI panel open")

            # Drag resize wider (attempt beyond 480 -> clamped to 480)
            resizer_box = page.locator("#ai-sidebar-resizer").bounding_box()
            cx = resizer_box["x"] + resizer_box["width"] / 2
            cy = resizer_box["y"] + 200
            page.mouse.move(cx, cy)
            page.mouse.down()
            page.mouse.move(cx - 200, cy, steps=5)
            page.mouse.up()
            w_max = page.locator("#ai-sidebar").bounding_box()["width"]
            assert_eq(abs(w_max - 480) <= 2, f"1440x900 drag clamp max={w_max:.0f}px (480px)")

            # Drag resize narrower (attempt below 320 -> clamped to 320)
            resizer_box = page.locator("#ai-sidebar-resizer").bounding_box()
            cx = resizer_box["x"] + resizer_box["width"] / 2
            page.mouse.move(cx, cy)
            page.mouse.down()
            page.mouse.move(cx + 300, cy, steps=5)
            page.mouse.up()
            w_min = page.locator("#ai-sidebar").bounding_box()["width"]
            assert_eq(abs(w_min - 320) <= 2, f"1440x900 drag clamp min={w_min:.0f}px (320px)")

            # Keyboard resize (+16px * 5 = 400px) & persistence across reload
            page.locator("#ai-sidebar-resizer").focus()
            for _ in range(5):
                page.keyboard.press("ArrowLeft")
            w_kbd = page.locator("#ai-sidebar").bounding_box()["width"]
            assert_eq(abs(w_kbd - 400) <= 2, f"1440x900 keyboard ArrowLeft resized to {w_kbd:.0f}px (400px)")

            page.reload(wait_until="networkidle")
            page.click("#btn-ai-toggle")
            page.wait_for_selector("#ai-sidebar:not(.hidden)")
            w_persisted = page.locator("#ai-sidebar").bounding_box()["width"]
            assert_eq(abs(w_persisted - 400) <= 2, f"1440x900 persisted width after reload={w_persisted:.0f}px (400px)")

            # Manual expand sidebar override while AI open, then close AI -> restores expanded without polluting navigation-rail
            page.click("#btn-sidebar-collapse")
            page.wait_for_function("() => Math.abs(document.getElementById('sidebar').getBoundingClientRect().width - 224) <= 2")
            sb_manual = page.locator("#sidebar").bounding_box()["width"]
            assert_eq(abs(sb_manual - 224) <= 2, f"1440x900 manual expand override while AI open={sb_manual:.0f}px")

            # Esc inside AI sidebar closes it
            page.locator("#ai-sidebar-input").focus()
            page.keyboard.press("Escape")
            assert_eq(not page.locator("#ai-sidebar").is_visible(), "1440x900 Escape inside AI sidebar closes panel")
            page.wait_for_function("() => Math.abs(document.getElementById('sidebar').getBoundingClientRect().width - 224) <= 2")
            sb_after = page.locator("#sidebar").bounding_box()["width"]
            nav_rail_storage = page.evaluate("() => window.localStorage.getItem('navigation-rail')")
            assert_eq(abs(sb_after - 224) <= 2 and nav_rail_storage is None, f"1440x900 sidebar restored to {sb_after:.0f}px & navigation-rail untouched ({nav_rail_storage})")
            assert_eq(len(errors) == 0, f"1440x900 zero errors ({errors})")
            ctx.close()

            # 2. Desktop 1280x800 & 1024x768: side-by-side non-overlapping & main >= 560px
            for vw, vh in [(1280, 800), (1024, 768)]:
                ctx = browser.new_context(viewport={"width": vw, "height": vh})
                page = ctx.new_page()
                errs = []
                page.on("pageerror", lambda e: errs.append(str(e)))
                page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
                page.goto(url, wait_until="networkidle")
                page.click("#btn-ai-toggle")
                page.wait_for_selector("#ai-sidebar:not(.hidden)")
                main_b = page.locator("#main-content").bounding_box()
                ai_b = page.locator("#ai-sidebar").bounding_box()
                mode = page.locator("#ai-sidebar").get_attribute("data-layout-mode")
                ov = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
                assert_eq(mode == "docked", f"{vw}x{vh} mode=docked")
                assert_eq(main_b["x"] + main_b["width"] <= ai_b["x"] + 1, f"{vw}x{vh} no overlap: main.right={main_b['x']+main_b['width']:.1f} <= ai.left={ai_b['x']:.1f}")
                assert_eq(main_b["width"] >= 560, f"{vw}x{vh} main width={main_b['width']:.0f} >= 560px")
                assert_eq(ov <= 2, f"{vw}x{vh} zero horizontal overflow ({ov}px)")
                assert_eq(len(errs) == 0, f"{vw}x{vh} zero errors ({errs})")
                ctx.close()

            # 3. Narrow 900x700 (< 1024px): fixed right drawer without blocking dark mask, click outside closes
            ctx = browser.new_context(viewport={"width": 900, "height": 700})
            page = ctx.new_page()
            errs = []
            page.on("pageerror", lambda e: errs.append(str(e)))
            page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            page.goto(url, wait_until="networkidle")
            page.click("#btn-ai-toggle")
            page.wait_for_selector("#ai-sidebar:not(.hidden)")
            pos = page.evaluate("() => getComputedStyle(document.getElementById('ai-sidebar')).position")
            mode = page.locator("#ai-sidebar").get_attribute("data-layout-mode")
            assert_eq(pos == "fixed" and mode == "drawer", f"900x700 degrades to fixed drawer (position={pos}, mode={mode})")
            # Click on main content area (outside drawer) -> dismisses without dark backdrop lock
            page.mouse.click(120, 260)
            assert_eq(not page.locator("#ai-sidebar").is_visible(), "900x700 clicking outside dismisses non-blocking drawer")
            assert_eq(len(errs) == 0, f"900x700 zero errors ({errs})")
            ctx.close()

            browser.close()
    finally:
        httpd.shutdown()
    print("ALL AIEV-464 PROTOTYPE MULTI-VIEWPORT CHECKS PASSED")


if __name__ == "__main__":
    main()
