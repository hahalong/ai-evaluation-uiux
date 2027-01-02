#!/usr/bin/env python3
"""Multi-viewport Playwright verification for AIEV-489 structured read-only asset detail modals."""
import argparse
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


def switch_role(page, role_id):
    page.click("#btn-user-menu")
    page.wait_for_selector("#role-select", timeout=5000)
    page.select_option("#role-select", role_id)
    page.wait_for_timeout(150)


def assert_no_dead_workflow_buttons(page, label):
    modal_txt = page.locator("#modal-root").inner_text()
    for dead_lbl in ("发布版本", "技术确认", "业务确认"):
        dead_btn = page.locator(f"#modal-root button:has-text('{dead_lbl}')").count()
        assert_eq(dead_btn == 0, f"{label}: 0 dead workflow button '{dead_lbl}'")
    assert_eq("版本合规声明" in modal_txt, f"{label}: published compliance heading is '版本合规声明'")


def check_viewport(browser, url, width, height, screenshots_dir=None):
    print(f"\n=== Viewport {width}x{height} ===")
    ctx = browser.new_context(viewport={"width": width, "height": height})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)

    page.goto(url, wait_until="networkidle")

    # Switch to authorized non-creator role (biz_owner) for QA-CONTENT-01 non-owner verification
    switch_role(page, "biz_owner")

    # 1. Metrics (metric / check / gate)
    page.goto(f"{url}#/assets/scoring/metrics", wait_until="networkidle")
    page.wait_for_selector('[data-metric-detail="0"]', timeout=5000)
    page.click('[data-metric-detail="0"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-visibility-mode") == "READONLY_DETAIL", "Metric modal visibility_mode == READONLY_DETAIL")
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-kind") == "metric", "Metric modal asset_kind == metric")
    m_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("指标口径与统计聚合" in m_txt and "检查规则与观测契约" in m_txt and "门禁阈值与采纳规则" in m_txt, "Metric modal renders metric/check/gate structured sections")
    assert_eq("SHOULD_BE_STRIPPED" not in m_txt and "signers" not in m_txt, "Metric modal strips signers")
    assert_no_dead_workflow_buttons(page, "Metric")
    assert_eq(not page.evaluate("document.documentElement.scrollWidth > window.innerWidth"), "0 horizontal overflow on Metric modal")
    if screenshots_dir and width == 1440:
        page.screenshot(path=str(pathlib.Path(screenshots_dir) / "aiev489_proto_metric.png"))
    page.click("#review-close")

    # 2. Suites (suite with resolved_refs & sealed member protection)
    page.goto(f"{url}#/assets/suites/suite_list", wait_until="networkidle")
    page.wait_for_selector('[data-suite-detail="ST-OFFICE-PDF"]', timeout=5000)
    page.click('[data-suite-detail="ST-OFFICE-PDF"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-visibility-mode") == "READONLY_DETAIL", "Suite modal visibility_mode == READONLY_DETAIL")
    s_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("套件成员清单" in s_txt and "默认评分规则" in s_txt, "Suite modal renders member table and default scoring rules")
    assert_eq("OfficeAgent" in s_txt and "关键事实与数字准确率" in s_txt, "Suite modal resolves readable object and metric names")
    assert_eq("不展开内容与样本数" in s_txt and "120 条" not in s_txt, "Suite modal hides sealed dataset sample count and content")
    assert_no_dead_workflow_buttons(page, "Suite")
    assert_eq(not page.evaluate("document.documentElement.scrollWidth > window.innerWidth"), "0 horizontal overflow on Suite modal")
    if screenshots_dir and width == 1440:
        page.screenshot(path=str(pathlib.Path(screenshots_dir) / "aiev489_proto_suite.png"))
    page.click("#review-close")

    # 3. Scenario Templates (scenario)
    page.goto(f"{url}#/assets/cases/templates", wait_until="networkidle")
    page.wait_for_selector('[data-template-detail="TPL-OFFICE-GEN"]', timeout=5000)
    page.click('[data-template-detail="TPL-OFFICE-GEN"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-kind") == "scenario", "Scenario modal asset_kind == scenario")
    t_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("任务类型与场景说明" in t_txt and "必需断言与前置条件" in t_txt and "输入参数 Schema" in t_txt, "Scenario modal renders structured instructions/assertions/schema")
    assert_eq("SHOULD_BE_STRIPPED" not in t_txt and "reference_answer" not in t_txt, "Scenario modal strips reference_answer")
    assert_no_dead_workflow_buttons(page, "Scenario")
    assert_eq(not page.evaluate("document.documentElement.scrollWidth > window.innerWidth"), "0 horizontal overflow on Scenario modal")
    page.click("#review-close")

    # 4. Executors & Adapters (adapter + executor)
    page.goto(f"{url}#/assets/suites/executors", wait_until="networkidle")
    page.wait_for_selector('[data-executor-detail="0"]', timeout=5000)
    page.click('[data-executor-detail="0"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-kind") == "adapter", "Adapter modal asset_kind == adapter")
    page.locator("#asset-ro-section details summary").click()
    a_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("对象适配器协议与能力" in a_txt and "请求 / 结果 / 状态映射" in a_txt, "Adapter modal renders protocol & mappings")
    for secret_kw in ("REDACTED_BEARER_TOKEN", "REDACTED_API_KEY", "REDACTED_SESSION_COOKIE", "REDACTED"):
        assert_eq(secret_kw not in a_txt, f"Adapter modal strips credential value '{secret_kw}'")
    assert_no_dead_workflow_buttons(page, "Adapter")
    assert_eq(not page.evaluate("document.documentElement.scrollWidth > window.innerWidth"), "0 horizontal overflow on Adapter modal")
    if screenshots_dir and width == 1440:
        page.screenshot(path=str(pathlib.Path(screenshots_dir) / "aiev489_proto_adapter.png"))
    page.click("#review-close")

    page.click('[data-executor-detail="2"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-kind") == "executor", "Executor modal asset_kind == executor")
    e_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("受控执行器配置与绑定环境" in e_txt and "受控浏览器沙箱" in e_txt, "Executor modal resolves bound environment readable name")
    assert_eq("REDACTED_TOKEN" not in e_txt and "access_token" not in e_txt, "Executor modal strips access_token")
    assert_no_dead_workflow_buttons(page, "Executor")
    page.click("#review-close")

    # 5. Environments (environment)
    page.goto(f"{url}#/assets/suites/envs", wait_until="networkidle")
    page.wait_for_selector('[data-env-detail="0"]', timeout=5000)
    page.click('[data-env-detail="0"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-kind") == "environment", "Environment modal asset_kind == environment")
    env_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("环境资源池与隔离策略" in env_txt and "出网红线与初始化 / 复位检查清单" in env_txt, "Environment modal renders pool/isolation/egress/reset checks")
    assert_eq("REDACTED_ENV_PASSWORD" not in env_txt and "REDACTED_CLIENT_SECRET" not in env_txt, "Environment modal strips env secrets")
    assert_no_dead_workflow_buttons(page, "Environment")
    assert_eq(not page.evaluate("document.documentElement.scrollWidth > window.innerWidth"), "0 horizontal overflow on Environment modal")
    page.click("#review-close")

    # 6. Negative access control: external blind reviewer (REVIEWER) -> 403 PERMISSION_DENIED
    switch_role(page, "reviewer")
    page.goto(f"{url}#/assets/suites/suite_list", wait_until="networkidle")
    page.wait_for_selector('[data-suite-detail="ST-OFFICE-PDF"]', timeout=5000)
    page.click('[data-suite-detail="ST-OFFICE-PDF"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-visibility-mode") == "PERMISSION_DENIED", "Blind reviewer blocked with PERMISSION_DENIED")
    d_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("403" in d_txt and "外部盲评评审员" in d_txt and "默认评分规则" not in d_txt, "Blind reviewer sees 403 denial card with 0 business config leaked")
    if screenshots_dir and width == 1440:
        page.screenshot(path=str(pathlib.Path(screenshots_dir) / "aiev489_proto_denied.png"))
    page.click("#review-close")

    assert_eq(len(errors) == 0, f"0 console/page errors: {errors}")
    ctx.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots-dir", default="", help="Optional directory to save 1440x900 UAT screenshots")
    args = parser.parse_args()
    if args.screenshots_dir:
        pathlib.Path(args.screenshots_dir).mkdir(parents=True, exist_ok=True)

    httpd, port = start_server()
    url = f"http://127.0.0.1:{port}/aiev94-v1.4/index.html"
    try:
        with sync_playwright() as p:
            browser = launch_browser(p)
            check_viewport(browser, url, 1440, 900, args.screenshots_dir or None)
            check_viewport(browser, url, 1280, 800, None)
            browser.close()
        print("\nALL AIEV-489 PLAYWRIGHT CHECKS PASSED!")
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
