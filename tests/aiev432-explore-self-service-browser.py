#!/usr/bin/env python3
"""Playwright Headless Chrome 6-viewport & interactive walkthrough for AIEV-432 (AIEV-429 V1.2)."""
import json
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROTO_URL = (ROOT / "dist/explore-self-service-v1.2/index.html").as_uri()
V14_URL = (ROOT / "dist/aiev94-v1.4/index.html").as_uri()
VIEWPORTS = [320, 375, 768, 1024, 1280, 1440]

console_errors = []
page_errors = []


def assert_no_overflow(page, label, vp):
    ov = page.evaluate("Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
    assert ov == 0, f"Horizontal overflow {ov}px on {label} at {vp}px"


def assert_top_page_header(page, label):
    ok = page.evaluate("""() => {
      const main = document.getElementById('main-content');
      if (!main || !main.firstElementChild) return false;
      const first = main.firstElementChild;
      return first.tagName === 'HEADER' && first.getAttribute('data-component') === 'PageHeader';
    }""")
    assert ok, f"Route {label} missing top-level <header data-component='PageHeader'>"


with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True, channel="chrome")
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))

    # 1. Open prototype & verify strict 4+3 left navigation
    page.goto(PROTO_URL + "#/objects/connect", wait_until="load")
    assert page.locator('[data-nav-group="workspace"]').count() == 4, "Workspace nav must have 4 items"
    assert page.locator('[data-nav-group="admin"]').count() == 3, "Admin nav must have 3 items"
    assert_top_page_header(page, "/objects/connect")

    # 2. P02 Local curl parser: warning on @file / unsupported flags + valid parse
    page.click("#btn-open-curl-modal")
    page.click("#btn-curl-fill-warn")
    page.click("#btn-curl-parse-apply")
    fb_text = page.locator("#curl-parse-feedback").inner_text()
    assert "local.pdf" in fb_text and "--retry" in fb_text, f"Missing @file/--retry warning: {fb_text}"
    page.click("#btn-curl-cancel")

    page.click("#btn-open-curl-modal")
    page.click("#btn-curl-fill-valid")
    page.click("#btn-curl-parse-apply")
    cred_text = page.locator("#cred-status-box").inner_text()
    assert "sha256:" in cred_text and "9981" not in cred_text, f"Credential echo must hide last-4 plaintext: {cred_text}"

    # 3. Invalid static JSONPath blocks probe
    page.fill("#inp-jsonpath", "$..content")
    assert page.locator("#err-jsonpath").is_visible(), "Invalid JSONPath error not displayed"
    assert page.locator("#btn-run-probe").is_disabled(), "Probe button should be disabled for invalid JSONPath"
    page.fill("#inp-jsonpath", "$.delta.content")
    assert not page.locator("#btn-run-probe").is_disabled(), "Probe button should be enabled after restoring valid JSONPath"

    # 4. Run probe -> PASSED -> edit left field -> DIRTY degradation disables launch CTA
    page.click("#btn-run-probe")
    page.wait_for_function("() => !document.getElementById('btn-launch-explore-from-connect').disabled", timeout=3000)
    assert "你好！我是" in page.locator("#probe-receipt").inner_text(), "Probe reply text missing"

    page.fill("#inp-obj-name", "示例智能体（改名触发左改右脏）")
    assert page.locator("#probe-dirty-banner").is_visible(), "Dirty banner should appear after left edit"
    assert page.locator("#btn-launch-explore-from-connect").is_disabled(), "Launch CTA must be disabled when config is dirty"

    # Re-probe to restore clean PASSED state
    page.click("#btn-run-probe")
    page.wait_for_function("() => !document.getElementById('btn-launch-explore-from-connect').disabled", timeout=3000)

    # 5. Revoke credential -> 403 CREDENTIAL_REVOKED -> Replace derives new immutable access_profile
    page.click("#btn-revoke-cred")
    page.click("#btn-rev-confirm")
    page.click("#btn-run-probe")
    assert "403 CREDENTIAL_REVOKED" in page.locator("#probe-receipt").inner_text(), "Expected 403 CREDENTIAL_REVOKED after revoke"
    page.click("#btn-err-replace-cred")
    page.fill("#inp-modal-new-secret", "new-secret-token-xyz")
    page.click("#btn-rep-confirm")
    assert "ap-v" in page.locator("section[aria-label='左侧被测对象接入配置']").inner_text()
    page.click("#btn-run-probe")
    page.wait_for_function("() => !document.getElementById('btn-launch-explore-from-connect').disabled", timeout=3000)

    # 6. P01 1-Minute Quick Dataset Drawer (GBK CSV + protectedColumn fix -> EXPLORE_READY)
    page.click("#btn-open-quick-ds-from-connect")
    page.click('[data-qd-tab="csv"]')
    page.click("#btn-qd-load-gbk")
    assert page.locator("#btn-qd-save").is_disabled(), "Unresolved protectedColumn should disable save"
    page.click("#btn-qd-move-ref")
    assert not page.locator("#btn-qd-save").is_disabled(), "Save should enable after moving protectedColumn"
    page.click("#btn-qd-save")

    # 7. P04 2-Step Explore Drawer: over-limit 422 -> deterministic sampling -> Result Page
    page.click("#btn-launch-explore-from-connect")
    page.click('[data-exp-ds="DS-EXP-LONG-68"]')
    page.uncheck("#chk-det-sample")
    page.click("#btn-exp-submit")
    assert page.locator("#err-explore-limit").is_visible(), "Expected 422 EXPLORE_SCOPE_LIMIT_EXCEEDED error"
    page.click("#btn-fix-det-sample")
    page.click("#btn-exp-submit")
    page.wait_for_selector("header[data-route='/tasks/:taskId/explore-runs/:flowId']", timeout=3000)
    assert_top_page_header(page, "/tasks/:taskId/explore-runs/:flowId")

    # 8. Polling 502/503 sync-paused state freezes lastRefreshAt
    before_ts = page.locator("#run-last-refresh").inner_text()
    page.locator("details.qa-sim-panel summary").click()
    page.click("#btn-sim-run-503")
    assert page.locator("#run-sync-paused-banner").is_visible(), "Expected 502/503 sync paused banner"
    paused_ts = page.locator("#run-last-refresh").inner_text()
    assert paused_ts == before_ts, f"502/503 sync pause must NOT advance lastRefreshAt: {before_ts} -> {paused_ts}"
    page.click("#btn-run-recover-sync")

    # 9. AIEV-424 Read-Only Viewer: hides write buttons & hides credential handle/digest
    page.select_option("#global-role-select", "READONLY_VIEWER")
    assert page.locator("#btn-run-share-modal").count() == 0, "Read-only viewer must not see share write button"
    assert page.locator("#btn-run-rerun-failed").count() == 0, "Read-only viewer must not see rerun write button"
    assert page.locator("#btn-run-to-formal").count() == 0, "Read-only viewer must not see promote-to-formal button"
    page.locator("[data-open-evidence='0']").click()
    page.click('[data-ev-tab="tech"]')
    assert page.locator("#ev-readonly-cred-hidden").is_visible(), "Read-only viewer must see credential hidden notice"
    assert page.locator("#ev-owner-cred-row").count() == 0, "Read-only viewer must NOT see credential handle"
    page.click("#btn-ev-close")

    # Revoke share -> 403 for READONLY_VIEWER; UNAUTHORIZED -> 404
    page.select_option("#global-role-select", "TECH_EVAL")
    page.locator("details.qa-sim-panel summary").click()
    page.click("#btn-sim-toggle-share")
    page.select_option("#global-role-select", "READONLY_VIEWER")
    assert "403 PERMISSION_DENIED" in page.locator("#main-content").inner_text(), "Revoked share must return 403"
    page.select_option("#global-role-select", "UNAUTHORIZED")
    assert "404 NOT_FOUND" in page.locator("#main-content").inner_text(), "Unauthorized third party must return 404"

    # 10. P15 /operations SECURITY_ADMIN exclusive boundary & 0ms role downgrade cleanup
    page.select_option("#global-role-select", "TECH_EVAL")
    page.goto(PROTO_URL + "#/operations", wait_until="load")
    assert_top_page_header(page, "/operations")
    assert page.locator("#tab-ops-egress").count() == 0, "TECHNICAL must NOT see Security Egress tab"

    page.goto(PROTO_URL + "#/operations?tab=egress", wait_until="load")
    assert page.locator("#ops-403-notice").is_visible(), "Deep-link /operations?tab=egress must be blocked for TECHNICAL"

    page.select_option("#global-role-select", "SECURITY_ADMIN")
    assert page.locator("#tab-ops-egress").is_visible(), "SECURITY_ADMIN must see Security Egress tab"
    page.click("#tab-ops-egress")
    page.wait_for_selector("#btn-provision-baseplate", timeout=5000)
    page.click("#btn-provision-baseplate")
    assert "已成功幂等注入全部 7 类 SYSTEM_BUILTIN 默认底座" in page.locator("#main-content").inner_text()

    # 0ms role downgrade from SECURITY_ADMIN to TECH_EVAL
    page.select_option("#global-role-select", "TECH_EVAL")
    assert page.locator("#tab-ops-egress").count() == 0, "0ms downgrade must immediately hide Security Egress tab"
    assert page.locator("#ops-403-notice").is_visible(), "0ms downgrade must show fallback cleanup notice"

    # 11. 6-Viewport Zero Horizontal Overflow Verification across all core routes
    routes = [
        ("#/objects/connect", "TECH_EVAL"),
        ("#/assets", "TECH_EVAL"),
        ("#/tasks", "TECH_EVAL"),
        ("#/tasks/TASK-EXP-2026-01/explore-runs/FLOW-EXP-001", "TECH_EVAL"),
        ("#/operations", "TECH_EVAL"),
        ("#/operations?tab=egress", "SECURITY_ADMIN"),
    ]
    for route, role in routes:
        page.select_option("#global-role-select", role)
        page.goto(PROTO_URL + route, wait_until="load")
        assert_top_page_header(page, route)
        for vp in VIEWPORTS:
            page.set_viewport_size({"width": vp, "height": 900})
            assert_no_overflow(page, f"{route}({role})", vp)

    # 12. Verify non-invasive entry in V1.4-R1 P15-UI-01
    page.set_viewport_size({"width": 1280, "height": 900})
    page.goto(V14_URL, wait_until="load")
    page.evaluate("""() => {
      const findBtn = (txt) => Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes(txt));
      const b1 = findBtn('平台管理'); if (b1) b1.click();
    }""")
    page.evaluate("""() => {
      const findBtn = (txt) => Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes(txt));
      const b2 = findBtn('运行保障与审计'); if (b2) b2.click();
    }""")
    page.evaluate("""() => {
      const findBtn = (txt) => Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === txt);
      const b3 = findBtn('资源与接入总览'); if (b3) b3.click();
    }""")
    page.wait_for_selector("#aiev432-explore-v12-banner", timeout=5000)

    browser.close()

assert len(console_errors) == 0, f"Console errors: {console_errors}"
assert len(page_errors) == 0, f"Page errors: {page_errors}"
print(json.dumps({
    "status": "PASS",
    "viewports_verified": VIEWPORTS,
    "routes_verified": len(routes),
    "console_errors": 0,
    "page_errors": 0
}, ensure_ascii=False))
