#!/usr/bin/env python3
"""Multi-viewport Playwright verification for AIEV-487 dataset read-only sample preview & sealed isolation."""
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


def check_viewport(browser, url, width, height):
    print(f"\n=== Viewport {width}x{height} ===")
    ctx = browser.new_context(viewport={"width": width, "height": height})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)

    page.goto(url, wait_until="networkidle")
    # Navigate to 评测资产 -> 数据与参考 -> 数据集
    page.goto(f"{url}#/assets/data/datasets", wait_until="networkidle")
    page.wait_for_selector("#dataset0", timeout=5000)

    # 1. Sealed HOLDOUT/BLIND dataset (dataset0 = DS-OFFICE-PDF, 120 samples)
    page.click("#dataset0")
    page.wait_for_selector("#ds-samples-section", timeout=5000)
    mode0 = page.get_attribute("#ds-samples-section", "data-visibility-mode")
    assert_eq(mode0 == "COUNT_ONLY_SEALED", f"DS-OFFICE-PDF visibility_mode is COUNT_ONLY_SEALED ({mode0})")
    rows0 = page.locator("[data-ds-sample-row]").count()
    assert_eq(rows0 == 0, f"DS-OFFICE-PDF renders 0 sample rows in DOM ({rows0})")
    txt0 = page.locator("#ds-samples-section").inner_text()
    assert_eq("共 120 条" in txt0 and "盲测／留出集" in txt0, "DS-OFFICE-PDF shows count (120) and sealed isolation notice")
    overflow0 = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    assert_eq(not overflow0, "0 horizontal overflow on sealed dataset modal")
    page.click("#review-close")

    # 2. Sealed BLIND pool dataset (dataset3 = DS-WILDCHAT-MINI, 20 samples)
    page.click("#dataset3")
    page.wait_for_selector("#ds-samples-section", timeout=5000)
    mode3 = page.get_attribute("#ds-samples-section", "data-visibility-mode")
    assert_eq(mode3 == "COUNT_ONLY_SEALED", f"DS-WILDCHAT-MINI visibility_mode is COUNT_ONLY_SEALED ({mode3})")
    assert_eq(page.locator("[data-ds-sample-row]").count() == 0, "DS-WILDCHAT-MINI renders 0 sample rows")
    page.click("#review-close")

    # 3. Regular published dataset with pagination (dataset1 = DS-OFFICE-GEN, 30 samples -> 2 pages of 20 + 10)
    page.click("#dataset1")
    page.wait_for_selector("#ds-samples-section", timeout=5000)
    mode1 = page.get_attribute("#ds-samples-section", "data-visibility-mode")
    assert_eq(mode1 == "READONLY_SAMPLES", f"DS-OFFICE-GEN visibility_mode is READONLY_SAMPLES ({mode1})")
    p1_rows = page.locator("[data-ds-sample-row]").count()
    assert_eq(p1_rows == 20, f"Page 1 shows default 20 rows ({p1_rows})")
    page_info_1 = page.locator("#ds-sample-page-info").inner_text()
    assert_eq("第 1 / 2 页" in page_info_1, f"Page info shows page 1/2: {page_info_1}")
    banner_txt = page.locator(".ds-samples-banner").inner_text()
    assert_eq("只读预览 · 独立参考答案已按隔离规则剥离" in banner_txt, "Read-only stripped-reference banner visible")

    # Paginate to page 2 -> 10 rows
    page.click("#ds-sample-next")
    p2_rows = page.locator("[data-ds-sample-row]").count()
    assert_eq(p2_rows == 10, f"Page 2 shows remaining 10 rows ({p2_rows})")
    page.click("#ds-sample-prev")
    assert_eq(page.locator("[data-ds-sample-row]").count() == 20, "Prev returns to page 1 (20 rows)")

    # Expand first sample JSON and assert zero reference/gold/hidden_rubric keys
    page.locator("[data-ds-sample-toggle]").first.click()
    json_txt = page.locator(".ds-sample-json").first.inner_text()
    for forbidden in ("gold_answer", "independent_ref", "hidden_rubric", "reference_answer", "scoring_rubric"):
        assert_eq(forbidden not in json_txt, f"Expanded JSON contains zero '{forbidden}' key")

    # Filter by slice tag
    slice_options = page.locator("#ds-sample-slice option").all_text_contents()
    assert_eq(len(slice_options) >= 3, f"Slice filter populated with tags: {slice_options}")
    first_tag = page.locator("#ds-sample-slice option").nth(1).get_attribute("value")
    page.select_option("#ds-sample-slice", first_tag)
    sliced_rows = page.locator("[data-ds-sample-row]").count()
    assert_eq(0 < sliced_rows < 20, f"Slice filter '{first_tag}' narrows rows ({sliced_rows})")
    page.select_option("#ds-sample-slice", "")

    # Search by sample ID
    page.fill("#ds-sample-search", "GEN-025")
    search_rows = page.locator("[data-ds-sample-row]").count()
    assert_eq(search_rows == 1, f"Search 'GEN-025' finds exact 1 row ({search_rows})")
    overflow1 = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    assert_eq(not overflow1, "0 horizontal overflow on regular dataset paginated modal")
    page.click("#review-close")

    # 4. Multi-page regular dataset (dataset2 = DS-RAG-POLICY, 150 samples -> 8 pages)
    page.click("#dataset2")
    page.wait_for_selector("#ds-sample-page-info", timeout=5000)
    rag_info = page.locator("#ds-sample-page-info").inner_text()
    assert_eq("第 1 / 8 页" in rag_info, f"DS-RAG-POLICY paginates 150 rows into 8 pages: {rag_info}")
    page.click("#review-close")

    assert_eq(len(errors) == 0, f"0 console/page errors: {errors}")
    ctx.close()


def main():
    httpd, port = start_server()
    url = f"http://127.0.0.1:{port}/aiev94-v1.4/index.html"
    try:
        with sync_playwright() as p:
            browser = launch_browser(p)
            check_viewport(browser, url, 1440, 900)
            check_viewport(browser, url, 1280, 800)
            browser.close()
        print("\nALL AIEV-487 PLAYWRIGHT CHECKS PASSED!")
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
