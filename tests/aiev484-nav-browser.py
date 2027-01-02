#!/usr/bin/env python3
"""Multi-viewport Playwright verification for AIEV-484 global navigation redesign."""
import functools
import http.server
import os
import pathlib
import socketserver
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

            # 1. Desktop 1440x900 full navigation contract verification
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)

            page.goto(url, wait_until="networkidle")

            # 1a. Strictly 6 primary nav items in exact order + custom SVG icons (no single Hanzi)
            labels = page.eval_on_selector_all(
                "#nav-container .nav-primary-item .nav-label-full",
                "els => els.map(e => e.textContent.trim())"
            )
            assert_eq(
                labels == ["工作台", "评测对象", "评测执行", "评测资产", "质量运营", "平台管理"],
                f"6 primary menus in exact order: {labels}"
            )
            svg_counts = page.eval_on_selector_all(
                "#nav-container .nav-primary-item .nav-icon",
                "els => els.map(e => ({ svg: e.querySelectorAll('svg').length, text: e.textContent.trim() }))"
            )
            assert_eq(
                all(x["svg"] == 1 and x["text"] == "" for x in svg_counts),
                f"All 6 icons are custom SVGs with no single-character fallback: {svg_counts}"
            )

            # 1b. Collapse button is in sidebar-footer, NOT at top of nav-container
            collapse_in_footer = page.locator(".sidebar-footer #btn-sidebar-collapse").count()
            assert_eq(collapse_in_footer == 1, "Collapse button lives inside .sidebar-footer")

            # 1c. Only active workspace is lit; remaining 5 are neutral cool gray rgb(241, 245, 249) / rgb(100, 116, 139)
            def check_palette(active_mod, expected_badge_bg, expected_accent):
                styles = page.evaluate("""() => {
                    return [...document.querySelectorAll('#nav-container .nav-primary-item')].map(btn => {
                        const ico = btn.querySelector('.nav-icon');
                        const cs = getComputedStyle(ico);
                        return {
                            mod: btn.dataset.navMod,
                            active: btn.classList.contains('active'),
                            bg: cs.backgroundColor,
                            color: cs.color,
                        };
                    });
                }""")
                for s in styles:
                    if s["mod"] == active_mod:
                        assert_eq(
                            s["active"] and s["bg"] == expected_badge_bg and s["color"] == expected_accent,
                            f"Active [{active_mod}] lit badge={s['bg']} color={s['color']}"
                        )
                    else:
                        assert_eq(
                            (not s["active"]) and s["bg"] == "rgb(241, 245, 249)" and s["color"] == "rgb(100, 116, 139)",
                            f"Inactive [{s['mod']}] neutral cool gray badge={s['bg']} color={s['color']}"
                        )

            check_palette("overview", "rgb(224, 242, 254)", "rgb(2, 132, 199)")

            # 1d. Direct click 评测对象 (no redundant top module-tabs)
            page.click('[data-nav-mod="objects"]')
            check_palette("objects", "rgb(238, 242, 255)", "rgb(79, 70, 229)")
            assert_eq(page.locator("#main-content .module-tabs").count() == 0, "评测对象 has zero redundant top .module-tabs")

            # 1e. Accordion single-open behavior across 评测执行 / 评测资产 / 质量运营 / 平台管理
            page.click('[data-nav-mod="eval"]')
            check_palette("eval", "rgb(219, 234, 254)", "rgb(37, 99, 235)")
            assert_eq(page.locator("#nav-container .nav-sub-list").count() == 1, "Only 1 accordion open (eval)")
            eval_subs = page.eval_on_selector_all('[data-nav-sublist="eval"] .nav-sub-item', "els => els.map(e => e.textContent.trim())")
            assert_eq(eval_subs == ["评测任务", "执行记录", "专家评审"], f"评测执行 3 sub-items: {eval_subs}")
            assert_eq(page.locator("#main-content .module-tabs").count() == 0, "评测执行 removes redundant top .module-tabs")

            page.click('[data-nav-mod="assets"]')
            check_palette("assets", "rgb(243, 232, 255)", "rgb(124, 58, 237)")
            assert_eq(page.locator("#nav-container .nav-sub-list").count() == 1, "Only 1 accordion open (assets auto-closes eval)")
            asset_subs = page.eval_on_selector_all('[data-nav-sublist="assets"] .nav-sub-item', "els => els.map(e => e.textContent.trim())")
            assert_eq(asset_subs == ["场景与用例", "数据与参考", "指标与评分", "套件与环境"], f"评测资产 4 sub-items: {asset_subs}")
            assert_eq(page.locator("#main-content .module-tabs").count() == 0, "评测资产 removes redundant top .module-tabs")

            page.click('[data-nav-mod="quality"]')
            check_palette("quality", "rgb(220, 252, 231)", "rgb(5, 150, 105)")
            assert_eq(page.locator("#nav-container .nav-sub-list").count() == 1, "Only 1 accordion open (quality)")
            q_subs = page.eval_on_selector_all('[data-nav-sublist="quality"] .nav-sub-item', "els => els.map(e => e.textContent.trim())")
            assert_eq(q_subs == ["实验与选型", "专项分析", "问题诊断", "持续监测"], f"质量运营 4 sub-items: {q_subs}")

            # 1f. Platform admin uses champagne gold A (#f8f1e3 / #a4753b -> rgb(248, 241, 227) / rgb(164, 117, 59))
            page.click('[data-nav-mod="admin"]')
            check_palette("admin", "rgb(248, 241, 227)", "rgb(164, 117, 59)")
            assert_eq(page.locator("#nav-container .nav-sub-list").count() == 1, "Only 1 accordion open (admin)")
            admin_subs = page.eval_on_selector_all('[data-nav-sublist="admin"] .nav-sub-item', "els => els.map(e => e.textContent.trim())")
            assert_eq(admin_subs == ["权限与隔离", "预算与用量", "运行与审计"], f"平台管理 3 sub-items: {admin_subs}")
            admin_row_bg = page.eval_on_selector('[data-nav-mod="admin"]', "el => getComputedStyle(el).backgroundColor")
            assert_eq(admin_row_bg == "rgb(253, 251, 247)", f"平台管理 active row light bg={admin_row_bg} (#fdfbf7)")

            # 1g. /calibrations route highlights 评测资产 → 指标与评分
            page.evaluate("() => { location.hash = '#/calibrations'; }")
            page.wait_for_function("() => document.querySelector('[data-nav-mod=\"assets\"].active') !== null")
            assert_eq(
                page.locator('[data-nav-mod="assets"][data-nav-sub="scoring"].active').count() == 1,
                "#/calibrations highlights 评测资产 → 指标与评分"
            )

            # 1h. 3-segment topbar: project switcher on left + tools + AI + avatar capsule on right
            page.click("#btn-project-switcher")
            assert_eq(page.locator("#project-menu:not(.hidden)").count() == 1, "Project switcher menu opens")
            page.click('#project-menu [data-project-id="PRJ-ENT-RAG"]')
            assert_eq(page.locator("#project-switcher-label").text_content().strip() == "企业知识库 RAG 评测", "Project switcher updates label")

            page.click("#btn-user-menu")
            assert_eq(page.locator("#user-menu-popover:not(.hidden)").count() == 1, "Avatar capsule menu opens")
            page.keyboard.press("Escape")
            assert_eq(page.locator("#user-menu-popover.hidden").count() == 1, "Escape closes avatar capsule menu")

            # 1i. 68px Rail mode + short labels + Flyout popover navigation
            page.click("#btn-sidebar-collapse")
            page.wait_for_function("() => Math.abs(document.getElementById('sidebar').getBoundingClientRect().width - 68) <= 2")
            short_labels = page.eval_on_selector_all(
                "#nav-container .nav-primary-item .nav-label-short",
                "els => els.map(e => e.textContent.trim())"
            )
            assert_eq(short_labels == ["工作台", "对象", "评测", "资产", "质量", "管理"], f"68px Rail short labels: {short_labels}")

            # Click 质量 icon in Rail -> opens Flyout -> click 问题诊断 -> navigates without expanding sidebar
            page.click('#nav-container .nav-primary-item[data-nav-mod="quality"]')
            page.wait_for_selector("#nav-rail-flyout:not(.hidden)")
            page.click('#nav-rail-flyout [data-nav-sub="diagnosis"]')
            assert_eq(page.locator("#nav-rail-flyout.hidden").count() == 1, "Flyout closes after sub-item click")
            assert_eq("问题诊断" in page.locator("#main-content .page-title").text_content(), "Flyout navigates directly to 问题诊断")
            assert_eq(abs(page.locator("#sidebar").bounding_box()["width"] - 68) <= 2, "Sidebar stays in 68px Rail after Flyout navigation")

            # Restore expanded sidebar, verify 89-page module labels still annotate cleanly
            page.click("#btn-sidebar-collapse")
            page.wait_for_function("() => Math.abs(document.getElementById('sidebar').getBoundingClientRect().width - 224) <= 2")
            page.click("#module-mode")
            title_label = page.locator("#main-content .page-title").get_attribute("data-module-label")
            assert_eq(bool(title_label and "P10" in title_label), f"Module labels work after removing redundant tabs: {title_label}")
            page.click("#module-mode")

            assert_eq(len(errors) == 0, f"1440x900 zero errors ({errors})")
            ctx.close()

            # 2. Multi-viewport coexistence with docked AI assistant (1440x900, 1280x800, 1024x768, 900x700)
            for vw, vh in [(1440, 900), (1280, 800), (1024, 768), (900, 700)]:
                ctx = browser.new_context(viewport={"width": vw, "height": vh})
                page = ctx.new_page()
                errs = []
                page.on("pageerror", lambda e: errs.append(str(e)))
                page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
                page.goto(url, wait_until="networkidle")
                page.click("#btn-ai-toggle")
                page.wait_for_selector("#ai-sidebar:not(.hidden)")
                ov = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
                assert_eq(ov <= 2, f"{vw}x{vh} with AI assistant zero horizontal overflow ({ov}px)")
                if vw >= 1024:
                    sb_w = page.locator("#sidebar").bounding_box()["width"]
                    main_b = page.locator("#main-content").bounding_box()
                    ai_b = page.locator("#ai-sidebar").bounding_box()
                    assert_eq(abs(sb_w - 68) <= 2, f"{vw}x{vh} auto-collapses to 68px Rail when AI assistant opens ({sb_w:.0f}px)")
                    assert_eq(main_b["x"] + main_b["width"] <= ai_b["x"] + 1, f"{vw}x{vh} zero overlap with AI assistant")
                    # Flyout works while AI assistant is open!
                    page.click('#nav-container .nav-primary-item[data-nav-mod="admin"]')
                    page.wait_for_selector("#nav-rail-flyout:not(.hidden)")
                    page.click('#nav-rail-flyout [data-nav-sub="usage"]')
                    assert_eq("预算与用量" in page.locator("#main-content .page-title").text_content(), f"{vw}x{vh} Rail Flyout jumps to 预算与用量 while AI open")
                assert_eq(len(errs) == 0, f"{vw}x{vh} zero console/page errors ({errs})")
                ctx.close()

            browser.close()
    finally:
        httpd.shutdown()
    print("ALL AIEV-484 PROTOTYPE NAVIGATION MULTI-VIEWPORT CHECKS PASSED")


if __name__ == "__main__":
    main()
