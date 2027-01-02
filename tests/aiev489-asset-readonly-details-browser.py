#!/usr/bin/env python3
"""Multi-viewport Playwright verification for AIEV-489 structured read-only asset detail modals & U1-U4 guards."""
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
    if not page.locator("#role-select").is_visible():
        page.click("#btn-user-menu")
        page.wait_for_selector("#role-select", timeout=5000)
    page.select_option("#role-select", role_id)
    page.wait_for_timeout(150)
    if page.locator("#role-select").is_visible():
        page.click("#btn-user-menu")
        page.wait_for_timeout(80)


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

    # 1. Metrics (metric / check / gate) + explicit version check (U3)
    page.goto(f"{url}#/assets/scoring/metrics", wait_until="networkidle")
    page.wait_for_selector('[data-metric-detail="0"]', timeout=5000)
    page.click('[data-metric-detail="0"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-visibility-mode") == "READONLY_DETAIL", "Metric modal visibility_mode == READONLY_DETAIL")
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-version") == "v1.2", "M-FACT shows explicit version v1.2")
    m_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("指标口径与统计聚合" in m_txt and "检查规则与观测契约" in m_txt and "门禁阈值与采纳规则" in m_txt, "Metric modal renders metric/check/gate structured sections")
    assert_eq("SHOULD_BE_STRIPPED" not in m_txt and "signers" not in m_txt, "Metric modal strips signers")
    assert_no_dead_workflow_buttons(page, "Metric")
    assert_eq(not page.evaluate("document.documentElement.scrollWidth > window.innerWidth"), "0 horizontal overflow on Metric modal")
    page.click("#review-close")

    # 2. Suites + U1 sealed case_set protection + U4 deep-link direct target & reload
    page.goto(f"{url}#/assets/suites/suite_list", wait_until="networkidle")
    page.wait_for_selector('[data-suite-detail="ST-OFFICE-PDF"]', timeout=5000)
    page.click('[data-suite-detail="ST-OFFICE-PDF"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    s_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("套件成员清单" in s_txt and "默认评分规则" in s_txt, "Suite modal renders member table and default scoring rules")
    assert_eq("OfficeAgent" in s_txt and "关键事实与数字准确率" in s_txt, "Suite modal resolves readable object and metric names")
    assert_eq("不展开内容与样本数" in s_txt and "120 条" not in s_txt, "Suite modal hides sealed dataset sample count and content")
    # U1: Sealed case_set CS-OFFICE-01 must NOT render a clickable jump link in Suite
    assert_eq(page.locator('[data-ro-nav-id="CS-OFFICE-01"]').count() == 0, "U1: Sealed case_set CS-OFFICE-01 has no jump link in Suite modal")
    assert_eq("封存集不提供成员跳转" in s_txt, "U1: Sealed case_set explicitly marked non-jumpable")
    assert_no_dead_workflow_buttons(page, "Suite")
    assert_eq(not page.evaluate("document.documentElement.scrollWidth > window.innerWidth"), "0 horizontal overflow on Suite modal")

    # U4: Click sealed dataset DS-OFFICE-PDF in Suite -> lands directly on DS-OFFICE-PDF COUNT_ONLY_SEALED modal (not 7-item table)
    page.click('[data-ro-nav-id="DS-OFFICE-PDF"]')
    page.wait_for_selector("#ds-samples-section", timeout=5000)
    assert_eq("assetId=DS-OFFICE-PDF" in page.url and "ver=v1" in page.url, f"U4: URL carries target dataset ID+ver ({page.url})")
    assert_eq(page.get_attribute("#ds-samples-section", "data-visibility-mode") == "COUNT_ONLY_SEALED", "U4: Direct jump to DS-OFFICE-PDF opens COUNT_ONLY_SEALED modal")
    assert_eq(page.locator("[data-ds-sample-row]").count() == 0, "U4: DS-OFFICE-PDF sealed modal renders 0 sample rows")
    # U4: Reload preserves DS-OFFICE-PDF target modal
    page.reload(wait_until="networkidle")
    page.wait_for_selector("#ds-samples-section", timeout=5000)
    assert_eq(page.get_attribute("#ds-samples-section", "data-visibility-mode") == "COUNT_ONLY_SEALED", "U4: Reload stays on DS-OFFICE-PDF COUNT_ONLY_SEALED modal")
    assert_eq("DS-OFFICE-PDF" in page.locator("#modal-root").inner_text(), "U4: Reload restores DS-OFFICE-PDF modal")
    if screenshots_dir and width == 1440:
        page.screenshot(path=str(pathlib.Path(screenshots_dir) / "aiev489_u4_dataset_direct.png"))
    page.click("#review-close")
    switch_role(page, "biz_owner")

    # U4: Non-first dataset DS-RAG-POLICY (v2) from ST-RAG-STD -> lands directly on v2 paginated modal & survives reload
    page.goto(f"{url}#/assets/suites/suite_list", wait_until="networkidle")
    page.wait_for_selector('[data-suite-detail="ST-RAG-STD"]', timeout=5000)
    page.click('[data-suite-detail="ST-RAG-STD"]')
    page.wait_for_selector('[data-ro-nav-id="DS-RAG-POLICY"]', timeout=5000)
    page.click('[data-ro-nav-id="DS-RAG-POLICY"]')
    page.wait_for_selector("#ds-sample-page-info", timeout=5000)
    assert_eq("assetId=DS-RAG-POLICY" in page.url and "ver=v2" in page.url, f"U4: Non-first dataset URL carries ID+ver v2 ({page.url})")
    assert_eq("DS-RAG-POLICY" in page.locator("#modal-root").inner_text() and "v2" in page.locator(".ds-detail-meta").inner_text(), "U4: Direct jump opens DS-RAG-POLICY v2 modal")
    page.reload(wait_until="networkidle")
    page.wait_for_selector("#ds-sample-page-info", timeout=5000)
    assert_eq("DS-RAG-POLICY" in page.locator("#modal-root").inner_text(), "U4: Reload stays on non-first dataset DS-RAG-POLICY v2")
    page.click("#review-close")
    switch_role(page, "biz_owner")

    # U4: Explicit version mismatch on dataset must NOT silently open wrong version
    page.goto(f"{url}#/assets/data/datasets?assetId=DS-RAG-POLICY&ver=v99", wait_until="networkidle")
    page.wait_for_selector("#asset-version-mismatch", timeout=5000)
    mismatch_txt = page.locator("#modal-root").inner_text()
    assert_eq("未找到目标版本" in mismatch_txt and "v99" in mismatch_txt, "U4: Dataset version mismatch shows '未找到目标版本' instead of wrong version")
    page.click("#review-close")

    # U4: Same-page hash switch from valid suite v1.2 modal to mismatched suite v99 MUST clear stale v1.2 modal
    page.goto(f"{url}#/assets/suites/suite_list", wait_until="networkidle")
    page.wait_for_selector('[data-suite-detail="ST-OFFICE-PDF"]', timeout=5000)
    page.click('[data-suite-detail="ST-OFFICE-PDF"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq("默认评分规则" in page.locator("#modal-root").inner_text(), "U4: Suite ST-OFFICE-PDF v1.2 modal initially open")
    page.goto(f"{url}#/assets/suites/suite_list?assetId=ST-OFFICE-PDF&ver=v99", wait_until="networkidle")
    page.wait_for_selector("#asset-version-mismatch", timeout=5000)
    suite_mm_txt = page.locator("#modal-root").inner_text()
    assert_eq("未找到目标版本" in suite_mm_txt and "v99" in suite_mm_txt and "默认评分规则" not in suite_mm_txt, "U4: Same-page switch to suite v99 clears stale v1.2 modal and shows mismatch")
    if screenshots_dir and width == 1440:
        page.screenshot(path=str(pathlib.Path(screenshots_dir) / "aiev489_r3_u4_suite_mismatch.png"))
    page.click("#review-close")

    # U4: CaseSet version mismatch (#/assets/cases/casesets?assetId=CS-OFFICE-GEN-PUB&ver=v99) direct & reload MUST NOT show v1 members
    page.goto(f"{url}#/assets/cases/casesets?assetId=CS-OFFICE-GEN-PUB&ver=v99", wait_until="networkidle")
    page.wait_for_selector("#cs-version-mismatch", timeout=5000)
    cs_mm_txt = page.locator("#cs-right-col").inner_text()
    assert_eq("v99" in cs_mm_txt and "CASE-FILE-001" not in cs_mm_txt and "CASE-OFF-001" not in cs_mm_txt, "U4: CaseSet v99 shows mismatch without falling back to v1 members")
    if screenshots_dir and width == 1440:
        page.screenshot(path=str(pathlib.Path(screenshots_dir) / "aiev489_r3_u4_caseset_mismatch.png"))
    page.reload(wait_until="networkidle")
    page.wait_for_selector("#cs-version-mismatch", timeout=5000)
    assert_eq("CASE-FILE-001" not in page.locator("#cs-right-col").inner_text(), "U4: Reload on CaseSet v99 still blocks v1 members")
    switch_role(page, "biz_owner")

    # U1: Direct open + reload of sealed case_set CS-OFFICE-01 MUST hide all members & expectations
    page.goto(f"{url}#/assets/cases/casesets?assetId=CS-OFFICE-01&ver=v1", wait_until="networkidle")
    page.wait_for_selector("#cs-sealed-section", timeout=5000)
    cs_sealed_txt = page.locator("#cs-right-col").inner_text()
    assert_eq(page.get_attribute("#cs-sealed-section", "data-visibility-mode") == "COUNT_ONLY_SEALED", "U1: Direct CS-OFFICE-01 renders COUNT_ONLY_SEALED")
    for leaked in ("CASE-OFF-001", "CASE-OFF-002", "模板页完整", "列出全部冲突"):
        assert_eq(leaked not in cs_sealed_txt, f"U1: Sealed CS-OFFICE-01 does not expose '{leaked}'")
    assert_eq(page.locator("[data-open-member]").count() == 0, "U1: Sealed CS-OFFICE-01 renders 0 member detail triggers")
    if screenshots_dir and width == 1440:
        page.screenshot(path=str(pathlib.Path(screenshots_dir) / "aiev489_u1_sealed_caseset.png"))
    page.reload(wait_until="networkidle")
    page.wait_for_selector("#cs-sealed-section", timeout=5000)
    assert_eq("CASE-OFF-001" not in page.locator("#cs-right-col").inner_text(), "U1: Reload on CS-OFFICE-01 keeps members sealed")
    switch_role(page, "biz_owner")

    # U1 + U4: Regular non-first case_set CS-OFFICE-GEN-PUB from ST-OFFICE-GEN IS readable & persists across reload
    page.goto(f"{url}#/assets/suites/suite_list", wait_until="networkidle")
    page.wait_for_selector('[data-suite-detail="ST-OFFICE-GEN"]', timeout=5000)
    page.click('[data-suite-detail="ST-OFFICE-GEN"]')
    page.wait_for_selector('[data-ro-nav-id="CS-OFFICE-GEN-PUB"]', timeout=5000)
    page.click('[data-ro-nav-id="CS-OFFICE-GEN-PUB"]')
    page.wait_for_selector("#cs-right-col", timeout=5000)
    assert_eq("CASE-FILE-001" in page.locator("#cs-right-col").inner_text(), "U1/U4: Regular case_set CS-OFFICE-GEN-PUB renders members normally")
    page.reload(wait_until="networkidle")
    page.wait_for_selector("#cs-right-col", timeout=5000)
    assert_eq("CS-OFFICE-GEN-PUB" in page.locator("#cs-right-col").inner_text() and "CASE-FILE-001" in page.locator("#cs-right-col").inner_text(), "U4: Reload stays on non-first regular case_set CS-OFFICE-GEN-PUB")
    switch_role(page, "biz_owner")

    # 3. Scenario Templates (scenario)
    page.goto(f"{url}#/assets/cases/templates", wait_until="networkidle")
    page.wait_for_selector('[data-template-detail="TPL-OFFICE-GEN"]', timeout=5000)
    page.click('[data-template-detail="TPL-OFFICE-GEN"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-kind") == "scenario", "Scenario modal asset_kind == scenario")
    t_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("任务类型与场景说明" in t_txt and "必需断言与前置条件" in t_txt and "输入参数 Schema" in t_txt, "Scenario modal renders structured sections")
    assert_eq("SHOULD_BE_STRIPPED" not in t_txt and "reference_answer" not in t_txt, "Scenario modal strips reference_answer")
    assert_no_dead_workflow_buttons(page, "Scenario")
    page.click("#review-close")

    # 4. Executors & Adapters (U3 explicit versions + explicit environment bindings, zero fallback inference)
    page.goto(f"{url}#/assets/suites/executors", wait_until="networkidle")
    page.wait_for_selector('[data-executor-detail="0"]', timeout=5000)

    # 4a. EXE-OFFICE-SSE -> version v1.4 (matches name!), unbound environment
    page.click('[data-executor-detail="0"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-version") == "v1.4", "U3: EXE-OFFICE-SSE shows consistent version v1.4")
    page.locator("#asset-ro-section details summary").click()
    a_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("未绑定专属执行环境" in a_txt, "U3: EXE-OFFICE-SSE shows unbound environment (no false inference)")
    for secret_kw in ("REDACTED_BEARER_TOKEN", "REDACTED_API_KEY", "REDACTED_SESSION_COOKIE", "REDACTED"):
        assert_eq(secret_kw not in a_txt, f"Adapter modal strips credential value '{secret_kw}'")
    assert_no_dead_workflow_buttons(page, "Adapter")
    page.click("#review-close")

    # 4b. EXE-RAG-API -> version v1.2 (matches name!), MUST NOT falsely show OfficeAgent sandbox
    page.click('[data-executor-detail="2"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-kind") == "executor", "Executor modal asset_kind == executor")
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-version") == "v1.2", "U3: EXE-RAG-API shows consistent version v1.2")
    e_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("未绑定专属执行环境" in e_txt and "受控浏览器沙箱" not in e_txt, "U3: EXE-RAG-API does NOT infer OfficeAgent sandbox as bound env")
    assert_eq("REDACTED_TOKEN" not in e_txt and "access_token" not in e_txt, "Executor modal strips access_token")
    assert_no_dead_workflow_buttons(page, "Executor")
    if screenshots_dir and width == 1440:
        page.screenshot(path=str(pathlib.Path(screenshots_dir) / "aiev489_u3_executor_truthful.png"))
    page.click("#review-close")

    # 4c. EXE-OFFICE-WEB -> version v1.1, explicitly bound to ENV-WEB-01 -> click lands directly on ENV-WEB-01 detail & persists across reload (U3 + U4)
    page.click('[data-executor-detail="1"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-version") == "v1.1", "U3: EXE-OFFICE-WEB shows consistent version v1.1")
    page.wait_for_selector('[data-ro-nav-id="ENV-WEB-01"]', timeout=5000)
    page.click('[data-ro-nav-id="ENV-WEB-01"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq("assetId=ENV-WEB-01" in page.url and "ver=v1.0" in page.url, f"U4: Environment jump URL carries ID+ver ({page.url})")
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-kind") == "environment", "U4: Direct jump opens ENV-WEB-01 environment detail modal")
    env_txt = page.locator("#asset-ro-section").inner_text()
    assert_eq("环境资源池与隔离策略" in env_txt and "REDACTED_ENV_PASSWORD" not in env_txt, "Environment detail renders pool/isolation & strips secrets")
    page.reload(wait_until="networkidle")
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    assert_eq(page.get_attribute("#asset-ro-section", "data-asset-id") == "ENV-WEB-01", "U4: Reload stays on ENV-WEB-01 detail modal")
    page.click("#review-close")

    # 5. U2 Negative access control: reviewer & reviewer2 blocked across ALL asset pages, deep links, impact & history with ZERO metadata/task leak
    for blind_role in ("reviewer", "reviewer2"):
        switch_role(page, blind_role)
        for route in (
            "#/assets/suites/suite_list",
            "#/assets/suites/suite_list?assetId=ST-OFFICE-PDF&ver=v1.2",
            "#/assets/scoring/metrics",
            "#/assets/cases/casesets",
            "#/assets/cases/templates",
            "#/assets/data/datasets",
            "#/assets/suites/executors",
            "#/assets/suites/envs",
        ):
            page.goto(f"{url}{route}", wait_until="networkidle")
            page.wait_for_selector("#asset-catalog-denied", timeout=5000)
            denied_txt = page.locator("#main-content").inner_text()
            assert_eq(page.get_attribute("#asset-catalog-denied", "data-visibility-mode") == "PERMISSION_DENIED", f"U2 ({blind_role}): {route} shows PERMISSION_DENIED")
            assert_eq(page.locator("[data-impact]").count() == 0, f"U2 ({blind_role}): {route} renders 0 impact buttons")
            assert_eq(page.locator("[data-history]").count() == 0, f"U2 ({blind_role}): {route} renders 0 history buttons")
            for forbidden in ("ST-OFFICE-PDF", "TASK-2026-001", "M-FACT", "EXE-OFFICE-SSE", "DS-OFFICE-PDF", "CS-OFFICE-01", "赵经理"):
                assert_eq(forbidden not in denied_txt, f"U2 ({blind_role}): {route} leaks zero '{forbidden}'")
        if screenshots_dir and width == 1440 and blind_role == "reviewer":
            page.goto(f"{url}#/assets/suites/suite_list", wait_until="networkidle")
            page.wait_for_selector("#asset-catalog-denied", timeout=5000)
            page.screenshot(path=str(pathlib.Path(screenshots_dir) / "aiev489_u2_reviewer_blocked.png"))

    # U2: Role switch mid-session (biz_owner viewing suite -> switch to reviewer -> modal cleared, 403 view, 0 leaks)
    switch_role(page, "biz_owner")
    page.goto(f"{url}#/assets/suites/suite_list", wait_until="networkidle")
    page.click('[data-suite-detail="ST-OFFICE-PDF"]')
    page.wait_for_selector("#asset-ro-section", timeout=5000)
    page.click("#review-close")
    switch_role(page, "reviewer")
    page.wait_for_selector("#asset-catalog-denied", timeout=5000)
    assert_eq("ST-OFFICE-PDF" not in page.locator("#main-content").inner_text(), "U2: Switching from biz_owner to reviewer clears all suite metadata")

    assert_eq(len(errors) == 0, f"0 console/page errors: {errors}")
    ctx.close()


def check_mobile_320(browser, url):
    print("\n=== Narrow Viewport 320x800 (P2 overflow check) ===")
    ctx = browser.new_context(viewport={"width": 320, "height": 800})
    page = ctx.new_page()
    page.goto(url, wait_until="networkidle")
    switch_role(page, "biz_owner")
    for route, sel in (
        ("#/assets/scoring/metrics", '[data-metric-detail="0"]'),
        ("#/assets/suites/suite_list", '[data-suite-detail="ST-OFFICE-PDF"]'),
        ("#/assets/cases/templates", '[data-template-detail="TPL-OFFICE-GEN"]'),
        ("#/assets/suites/executors", '[data-executor-detail="0"]'),
        ("#/assets/suites/envs", '[data-env-detail="0"]'),
    ):
        page.goto(f"{url}{route}", wait_until="networkidle")
        page.wait_for_selector(sel, timeout=5000)
        page.locator(sel).first.evaluate("el => el.click()")
        page.wait_for_selector("#asset-ro-section", timeout=5000)
        sw, iw, mc_sw, mc_cw, mc_right = page.evaluate("""() => {
            const mc = document.getElementById('modal-card');
            const r = mc.getBoundingClientRect();
            return [document.documentElement.scrollWidth, window.innerWidth, mc.scrollWidth, mc.clientWidth, Math.round(r.right)];
        }""")
        assert_eq(sw <= iw and mc_sw <= mc_cw + 1 and mc_right <= 320, f"320x800 {route}: 0 horizontal overflow on page & modal (doc={sw}/{iw}, modal={mc_sw}/{mc_cw}, right={mc_right})")
        page.click("#review-close")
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
            check_mobile_320(browser, url)
            browser.close()
        print("\nALL AIEV-489 PLAYWRIGHT (INCLUDING U1-U4 + 320px) CHECKS PASSED!")
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
