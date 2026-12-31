#!/usr/bin/env python3
"""Playwright Headless Chrome 6-viewport & interactive walkthrough for AIEV-432 (AIEV-429 V1.2 R2)."""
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

    # 2. REV-432-04: Local curl parser (-u Basic + @file warning + Bearer) & required fields guard
    page.click("#btn-open-curl-modal")
    page.click("#btn-curl-fill-warn")
    page.click("#btn-curl-parse-apply")
    fb_text = page.locator("#curl-parse-feedback").inner_text()
    assert "local.pdf" in fb_text and "--retry" in fb_text, f"Missing @file/--retry warning: {fb_text}"
    page.click("#btn-curl-cancel")

    page.click("#btn-open-curl-modal")
    page.click("#btn-curl-fill-basic")
    page.click("#btn-curl-parse-apply")
    cred_basic = page.locator("#cred-status-box").inner_text()
    assert "sha256:" in cred_basic and "5566" not in cred_basic, f"Basic -u must strip secret without last-4: {cred_basic}"

    page.click("#btn-open-curl-modal")
    page.click("#btn-curl-fill-valid")
    page.click("#btn-curl-parse-apply")
    cred_text = page.locator("#cred-status-box").inner_text()
    assert "sha256:" in cred_text and "9981" not in cred_text, f"Credential echo must hide last-4 plaintext: {cred_text}"

    # Required fields empty disables probe
    page.fill("#inp-obj-name", "")
    assert page.locator("#btn-run-probe").is_disabled(), "Empty object name must disable probe"
    page.fill("#inp-obj-name", "示例智能体（内网后端 API）")
    page.fill("#inp-obj-ver", "")
    assert page.locator("#btn-run-probe").is_disabled(), "Empty version must disable probe"
    page.fill("#inp-obj-ver", "v2026.12.31-r1")

    # 3. Invalid static JSONPath blocks probe
    page.fill("#inp-jsonpath", "$..content")
    assert page.locator("#err-jsonpath").is_visible(), "Invalid JSONPath error not displayed"
    assert page.locator("#btn-run-probe").is_disabled(), "Probe button should be disabled for invalid JSONPath"
    page.fill("#inp-jsonpath", "$.delta.content")
    assert not page.locator("#btn-run-probe").is_disabled(), "Probe button should be enabled after restoring valid JSONPath"

    # 4. REV-432-05: Typing new whitelisted URL WITHOUT prior blur -> first click on #btn-run-probe fires immediately!
    page.fill("#inp-endpoint-url", "https://llm-gateway.internal.example/v1/chat/completions")
    page.click("#btn-run-probe")
    page.wait_for_function("() => !document.getElementById('btn-launch-explore-from-connect').disabled", timeout=3000)
    assert "你好！我是" in page.locator("#probe-receipt").inner_text(), "First click after URL edit must trigger probe without being swallowed"
    page.fill("#inp-endpoint-url", "http://10.0.10.25:8080/v1/chat/stream")
    assert page.locator("#probe-dirty-banner").is_visible(), "Dirty banner should appear immediately after left edit"
    assert page.locator("#btn-launch-explore-from-connect").is_disabled(), "Launch CTA must be disabled when config is dirty"

    # 5. REV-432-03: POLL_503 has NO empty red danger card, AND editing URL to 169.254.169.254 during SYNC_PAUSED degrades to DIRTY on recover!
    page.locator("details.qa-sim-panel summary").click()
    page.click('[data-probe-sim="POLL_503"]')
    page.click("#btn-run-probe")
    page.wait_for_selector("#probe-sync-paused-banner", timeout=3000)
    assert page.locator("#probe-receipt .callout-danger").count() == 0, "SYNC_PAUSED must NOT render empty red danger card"
    assert page.locator("#probe-receipt-sync-paused").is_visible(), "SYNC_PAUSED should render calm paused card"

    page.fill("#inp-endpoint-url", "http://169.254.169.254/latest/meta-data/")
    page.click("#btn-probe-recover-sync")
    assert page.locator("#probe-dirty-banner").is_visible(), "Recovering after editing URL to blacklist MUST degrade to DIRTY"
    assert page.locator("#btn-launch-explore-from-connect").is_disabled(), "Launch CTA must stay disabled after recovering diverged config"

    # Restore valid URL & normal outcome
    page.fill("#inp-endpoint-url", "http://10.0.10.25:8080/v1/chat/stream")
    page.locator("details.qa-sim-panel summary").click()
    page.click('[data-probe-sim="SUCCESS"]')
    page.click("#btn-run-probe")
    page.wait_for_function("() => !document.getElementById('btn-launch-explore-from-connect').disabled", timeout=3000)

    # 6. REV-432-02: Pre-condition gates (0-baseplate PRJ-EMPTY-01, stripped cred NONE, and #/tasks drawer blocking revoked/unprobed)
    # Path B: 0-baseplate empty project blocks probe
    page.select_option("#connect-proj-select", "PRJ-EMPTY-01")
    assert page.locator("#connect-baseplate-missing-banner").is_visible()
    assert page.locator("#btn-run-probe").is_disabled(), "0-baseplate project must disable probe"

    # Path A: Transfer from UNASSIGNED strips credential (NONE) -> blocks probe!
    page.select_option("#connect-proj-select", "UNASSIGNED")
    page.click("#btn-transfer-project-demo")
    page.click("#btn-tr-confirm")
    assert "422 CREDENTIAL_REQUIRED" in page.locator("#cred-status-box").inner_text()
    assert page.locator("#btn-run-probe").is_disabled(), "Stripped credential (NONE) must disable probe"

    # Restore credential via replace modal -> re-probe
    page.click("#btn-replace-cred")
    page.fill("#inp-modal-new-secret", "proj-secret-token-abc")
    page.click("#btn-rep-confirm")
    page.click("#btn-run-probe")
    page.wait_for_function("() => !document.getElementById('btn-launch-explore-from-connect').disabled", timeout=3000)

    # Path C: Revoke credential -> probe shows 403 CREDENTIAL_REVOKED AND #/tasks drawer blocks launch!
    page.click("#btn-revoke-cred")
    page.click("#btn-rev-confirm")
    page.click("#btn-run-probe")
    assert "403 CREDENTIAL_REVOKED" in page.locator("#probe-receipt").inner_text()
    page.goto(PROTO_URL + "#/tasks", wait_until="load")
    page.click("#btn-tasks-open-explore")
    assert page.locator("#err-explore-precondition").is_visible(), "#/tasks explore drawer must block revoked credential"
    assert page.locator("#btn-exp-submit").is_disabled(), "Explore submit must be disabled when precondition fails"
    page.click("#btn-exp-goto-connect")

    # Replace credential & pass probe cleanly
    page.click("#btn-replace-cred")
    page.fill("#inp-modal-new-secret", "new-secret-token-xyz")
    page.click("#btn-rep-confirm")
    page.click("#btn-run-probe")
    page.wait_for_function("() => !document.getElementById('btn-launch-explore-from-connect').disabled", timeout=3000)

    # 7. REV-432-04: P01 Quick Dataset Drawer table tab (0-row blocked + delete-all then add-row recovers cleanly + GBK CSV)
    page.click("#btn-open-quick-ds-from-connect")
    page.click('[data-qd-tab="table"]')
    page.locator('[data-qd-del="0"]').click()
    page.locator('[data-qd-del="0"]').click()
    assert page.locator("#btn-qd-save").is_disabled(), "0-row table must disable save"
    page.click("#btn-qd-add-row")
    page.fill('[data-qd-row-q="0"]', "删行后新增的有效问题")
    assert not page.locator("#btn-qd-save").is_disabled(), "Typing in newly added row must re-enable save button"
    page.fill("#qd-name", "")
    assert page.locator("#btn-qd-save").is_disabled(), "Empty dataset name must disable save"
    page.fill("#qd-name", "表格新增测试集")
    assert not page.locator("#btn-qd-save").is_disabled()

    page.click('[data-qd-tab="csv"]')
    page.click("#btn-qd-load-gbk")
    assert page.locator("#btn-qd-save").is_disabled(), "Unresolved protectedColumn should disable save"
    page.click("#btn-qd-move-ref")
    assert not page.locator("#btn-qd-save").is_disabled(), "Save should enable after moving protectedColumn"
    page.click("#btn-qd-save")

    # 8. REV-432-05: 2-Step Explore Drawer over-limit 422 -> deterministic 50/50 count consistency + RUNNING 503 recovery & 202 emergency stop!
    page.click("#btn-launch-explore-from-connect")
    page.click('[data-exp-ds="DS-EXP-LONG-68"]')
    page.uncheck("#chk-det-sample")
    page.click("#btn-exp-submit")
    assert page.locator("#err-explore-limit").is_visible(), "Expected 422 EXPLORE_SCOPE_LIMIT_EXCEEDED error"
    page.click("#btn-fix-det-sample")
    page.click("#btn-exp-submit")
    page.wait_for_selector("header[data-route='/tasks/:taskId/explore-runs/:flowId']", timeout=3000)
    assert_top_page_header(page, "/tasks/:taskId/explore-runs/:flowId")

    # Test RUNNING -> 502/503 sync pause -> recover -> automatically advances to COMPLETED with 50/50 counts!
    before_ts = page.locator("#run-last-refresh").inner_text()
    page.locator("details.qa-sim-panel summary").click()
    page.click("#btn-sim-run-503")
    assert page.locator("#run-sync-paused-banner").is_visible()
    assert page.locator("#run-last-refresh").inner_text() == before_ts, "502/503 sync pause must NOT advance lastRefreshAt"
    page.wait_for_timeout(1050)
    page.click("#btn-run-recover-sync")
    page.wait_for_function("() => document.getElementById('run-terminal-badge')?.textContent === 'COMPLETED'", timeout=3000)

    assert page.locator("#kpi-sample-total").inner_text() == "50 条", "Expected 50 条 sample total"
    assert page.locator("#kpi-success-ratio").inner_text() == "50 / 50", "Expected 50 / 50 success ratio"
    assert "调用被测对象 (50/50)" in page.locator(".stage-bar").inner_text(), "Stage bar must show (50/50)"
    page.click("#btn-toggle-all-records")
    assert page.locator("section[aria-label='问答与脱敏回复正文直显台账'] tbody tr").count() == 50, "Expanding all records must show 50 rows"

    # Test Emergency Stop 202 CANCEL_REQUESTED intermediate state -> CANCELLED
    page.locator("details.qa-sim-panel summary").click()
    page.click("#btn-sim-run-active")
    page.click("#btn-run-emergency-stop")
    assert page.locator("#run-cancel-requested-banner").is_visible(), "Emergency stop must first show 202 CANCEL_REQUESTED"
    page.wait_for_function("() => document.getElementById('run-terminal-badge')?.textContent === 'CANCELLED'", timeout=3000)

    # 9. REV-432-01: Cross-route role guards (READONLY_VIEWER & UNAUTHORIZED) + Single-project scope filtering + UNASSIGNED refresh handle
    page.goto(PROTO_URL + "#/tasks/TASK-EXP-2026-01/explore-runs/FLOW-EXP-001", wait_until="load")
    page.select_option("#global-role-select", "READONLY_VIEWER")
    assert page.locator("#btn-run-share-modal").count() == 0
    assert page.locator("#btn-run-rerun-failed").count() == 0
    assert page.locator("#btn-run-to-formal").count() == 0
    page.locator("[data-open-evidence='0']").click()
    page.click('[data-ev-tab="tech"]')
    assert page.locator("#ev-readonly-cred-hidden").is_visible()
    assert page.locator("#ev-owner-cred-row").count() == 0
    page.click("#btn-ev-close")

    # READONLY_VIEWER on /objects/connect & /assets sees zero credentials/forms, on /tasks sees only shared runs without write buttons
    page.goto(PROTO_URL + "#/objects/connect", wait_until="load")
    assert page.locator("#route-readonly-guard").is_visible(), "READONLY_VIEWER must be blocked on /objects/connect"
    assert "secret://" not in page.locator("#main-content").inner_text(), "READONLY_VIEWER must NOT see credential handle"
    page.goto(PROTO_URL + "#/assets", wait_until="load")
    assert page.locator("#route-readonly-guard").is_visible(), "READONLY_VIEWER must be blocked on /assets"
    page.goto(PROTO_URL + "#/tasks", wait_until="load")
    assert page.locator("#btn-tasks-open-explore").count() == 0, "READONLY_VIEWER must NOT see explore launch button on /tasks"

    # Revoke share -> READONLY_VIEWER sees empty shared list on /tasks and 403 on result page
    page.select_option("#global-role-select", "TECH_EVAL")
    page.goto(PROTO_URL + "#/tasks/TASK-EXP-2026-01/explore-runs/FLOW-EXP-001", wait_until="load")
    page.locator("details.qa-sim-panel summary").click()
    page.click("#btn-sim-toggle-share")
    page.select_option("#global-role-select", "READONLY_VIEWER")
    assert "403 PERMISSION_DENIED" in page.locator("#main-content").inner_text()
    page.goto(PROTO_URL + "#/tasks", wait_until="load")
    assert page.locator("#ro-shared-empty").is_visible(), "Revoked share must disappear from READONLY_VIEWER /tasks list"

    # UNAUTHORIZED across ALL routes -> 404 NOT_FOUND with zero leakage
    page.select_option("#global-role-select", "UNAUTHORIZED")
    for r in ["#/tasks", "#/objects/connect", "#/assets", "#/tasks/TASK-EXP-2026-01/explore-runs/FLOW-EXP-001"]:
        page.goto(PROTO_URL + r, wait_until="load")
        assert "404" in page.locator("#main-content").inner_text(), f"UNAUTHORIZED must see 404 on {r}"
        assert "secret://" not in page.locator("#main-content").inner_text()
        assert "TASK-EXP-2026-01" not in page.locator("#main-content").inner_text()

    # Single-project scope isolation (PRJ-CAR must NOT see PRJ-CS-01's DS-EXP-LONG-68) & UNASSIGNED F5 reload handle match
    page.select_option("#global-role-select", "TECH_EVAL")
    page.select_option("#global-project-select", "PRJ-CAR")
    page.goto(PROTO_URL + "#/assets", wait_until="load")
    assert "DS-EXP-LONG-68" not in page.locator("#main-content").inner_text(), "PRJ-CAR must NOT leak PRJ-CS-01 datasets"

    page.select_option("#global-project-select", "UNASSIGNED")
    page.goto(PROTO_URL + "#/objects/connect", wait_until="load")
    page.reload(wait_until="load")
    assert "secret://project/UNASSIGNED/" in page.locator("#cred-status-box").inner_text(), "UNASSIGNED reload must preserve UNASSIGNED credential handle namespace"

    # 10. REV-432-04 & REV-432-06: P15 /operations SECURITY_ADMIN exclusive boundary, full modal validation, 0ms downgrade
    page.goto(PROTO_URL + "#/operations", wait_until="load")
    assert_top_page_header(page, "/operations")
    assert page.locator("#tab-ops-egress").count() == 0

    page.goto(PROTO_URL + "#/operations?tab=egress", wait_until="load")
    assert page.locator("#ops-403-notice").is_visible()

    page.select_option("#global-role-select", "SECURITY_ADMIN")
    assert page.locator("#tab-ops-egress").is_visible()
    page.click("#tab-ops-egress")
    page.wait_for_selector("#btn-add-egress-rule", timeout=5000)
    assert "7 大类 / 9 项 SYSTEM_BUILTIN" in page.locator("#main-content").inner_text()

    # Whitelist modal blocks 127.0.0.1, -99, high-risk port 5432, http root /, empty purpose
    page.click("#btn-add-egress-rule")
    page.select_option("#wl-proto", "http")
    page.fill("#wl-host", "127.0.0.1")
    page.fill("#wl-port", "-99")
    page.fill("#wl-prefix", "/")
    page.fill("#wl-purpose", "")
    page.click("#btn-wl-save")
    assert "403 EGRESS_BLOCKED" in page.locator("#wl-form-error").inner_text(), "127.0.0.1 must be blocked"

    page.fill("#wl-host", "10.0.10.26")
    page.fill("#wl-port", "-99")
    page.click("#btn-wl-save")
    assert "422 SCHEMA_INVALID" in page.locator("#wl-form-error").inner_text(), "-99 port must be blocked"

    page.fill("#wl-port", "5432")
    page.click("#btn-wl-save")
    assert "403 EGRESS_BLOCKED" in page.locator("#wl-form-error").inner_text(), "High-risk port 5432 must be blocked"

    page.fill("#wl-port", "8080")
    page.fill("#wl-prefix", "/")
    page.click("#btn-wl-save")
    assert "422 SCHEMA_INVALID" in page.locator("#wl-form-error").inner_text(), "http root / must be blocked"

    page.fill("#wl-prefix", "/v1/")
    page.click("#btn-wl-save")
    assert "422 SCHEMA_INVALID" in page.locator("#wl-form-error").inner_text(), "Empty purpose must be blocked"
    page.click("#btn-wl-cancel")

    page.click("#btn-provision-baseplate")
    assert "7 大类 / 9 项 SYSTEM_BUILTIN 默认底座" in page.locator("#main-content").inner_text()

    # 0ms role downgrade from SECURITY_ADMIN to TECH_EVAL
    page.select_option("#global-role-select", "TECH_EVAL")
    assert page.locator("#tab-ops-egress").count() == 0
    assert page.locator("#ops-403-notice").is_visible()

    # 11. 6-Viewport Zero Horizontal Overflow Verification across all core routes
    page.select_option("#global-project-select", "PRJ-CS-01")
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

    # 12. Verify FUSED V1.4-R1 main UI/UX integration + AI Sidebar (#ai-sidebar) coexistence at 1440px & 1280px!
    def assert_no_ai_overlap(selector, label, vp):
        res = page.evaluate("""(sel) => {
          const ai = document.getElementById('ai-sidebar');
          const el = document.querySelector(sel);
          if (!ai || ai.classList.contains('hidden')) return { ok: false, reason: 'ai-sidebar not visible' };
          if (!el) return { ok: false, reason: sel + ' not found' };
          const ar = ai.getBoundingClientRect();
          const er = el.getBoundingClientRect();
          const overlap = er.right > ar.left + 1;
          return { ok: !overlap, aiLeft: ar.left, elRight: er.right, width: er.width };
        }""", selector)
        assert res["ok"], f"AI sidebar overlap on {label} at {vp}px: {res}"

    for vp in [1440, 1280]:
        page.set_viewport_size({"width": vp, "height": 900})
        page.goto(V14_URL + "#/assets/data/datasets", wait_until="load")
        # Open right-side ✦ AI 助手 (#ai-sidebar)
        if page.locator("#ai-sidebar.hidden").count() > 0:
            page.click("#btn-ai-toggle")
        page.wait_for_selector("#ai-sidebar:not(.hidden)", timeout=3000)

        # Verify P01 keeps 5 categories and ZERO PlanSources inside P01 Datasets
        assert page.locator('[data-asset-cat]').count() == 5, "P01 must retain 5 asset categories"
        assert page.locator("#ss-plan-sources-card").count() == 0, "PlanSources must NOT appear inside P01 Assets"
        # REV-432-09: No duplicate purple banner button; strictly 1 primary + 1 secondary outline in Datasets header
        assert page.locator("#btn-open-ds-import").count() == 0, "REV-432-09: purple banner #btn-open-ds-import must be removed"
        assert page.locator(".card-header .header-actions button").count() == 2, "REV-432-09: Datasets header must have strictly 2 buttons"
        assert "btn-secondary" in (page.locator("#btn-open-ds-import-2").get_attribute("class") or ""), "REV-432-09: #btn-open-ds-import-2 must be secondary outline"
        assert_no_overflow(page, f"V14-Datasets-AI-Open", vp)

        # Scenario 1: 1-Minute Quick Dataset Centered Modal (#modal-root) with #ai-sidebar open
        page.click("#btn-v14-quick-dataset")
        page.wait_for_selector("#ss-qd-save", timeout=3000)
        assert_no_ai_overlap("#modal-card", "V14-QuickDatasetModal", vp)
        assert_no_overflow(page, f"V14-QuickDatasetModal-AI-Open", vp)
        page.click("#ss-qd-save")
        assert "EXPLORE_READY" in page.locator("#main-content").inner_text()

        # REV-432-08: Assets -> Objects outer ledger has strictly 1 primary create button & <=2 visible row buttons
        page.goto(V14_URL + "#/assets/objects", wait_until="load")
        assert page.locator(".card-header .header-actions button").count() == 1, "REV-432-08: Objects ledger must have strictly 1 create button"
        assert page.locator("#btn-add-object").count() == 0, "REV-432-08: #btn-add-object must NOT sit in outer Objects ledger header"
        first_row_direct_btns = page.locator("table.data-table tbody tr").first.locator("td.col-actions > .tools > button").count()
        assert first_row_direct_btns == 2, f"REV-432-08: Expected 2 visible row buttons, got {first_row_direct_btns}"
        assert page.locator("table.data-table tbody tr").first.locator("details.ss-row-more").count() == 1, "REV-432-08: Low-frequency row actions must fold into details.ss-row-more"
        page.click("#btn-v14-open-quick-connect")
        page.wait_for_selector("#ss-quick-connect-root", timeout=3000)
        assert "active-explore" in (page.locator("#ss-tier-explore").get_attribute("class") or ""), "REV-432-08: Quick connect must default to EXPLORE tier"
        page.click("#ss-tier-formal")
        assert page.locator("#btn-add-object").is_visible(), "REV-432-08: #btn-add-object must live inside FORMAL tier panel"
        page.click("#ss-tier-explore")

        # Scenario 2: P02 Quick Connect inside 资产 -> 被测对象 + 2-Step Explore Centered Modal with #ai-sidebar open
        assert_no_ai_overlap("#ss-quick-connect-root", "V14-QuickConnect", vp)
        assert_no_overflow(page, f"V14-QuickConnect-AI-Open", vp)
        page.click("#ss-btn-run-probe")
        page.wait_for_function("() => !document.getElementById('ss-btn-launch-explore').disabled", timeout=3000)
        page.click("#ss-btn-launch-explore")
        page.wait_for_selector("#ss-exp-submit", timeout=3000)
        assert_no_ai_overlap("#modal-card", "V14-TwoStepExploreModal", vp)
        assert_no_overflow(page, f"V14-TwoStepExploreModal-AI-Open", vp)
        page.click('[data-ss-exp-ds="DS-EXP-LONG-68"]')
        page.click("#ss-exp-submit")

        # Scenario 3: Explore Result Page Inline Evidence Expansion & Centered Evidence Modal with #ai-sidebar open
        page.wait_for_selector("#ss-result-table-card", timeout=3000)
        page.wait_for_selector("#ss-inline-evidence-row", timeout=3000)
        # REV-432-10: Single button per sample row; modal amplify only inside expanded row; #ss-run-persona moved out of PageHeader into bottom <details>
        assert page.locator(".page-header #ss-run-persona").count() == 0, "REV-432-10: #ss-run-persona must NOT be in business PageHeader"
        assert page.locator("#ss-run-demo-tools #ss-run-persona").count() == 1, "REV-432-10: #ss-run-persona must reside inside collapsed bottom details"
        assert page.locator("#ss-result-table-card td.col-actions button").first.inner_text().strip() in ("查看证据 ▾", "收起证据 ▴")
        assert page.locator("#ss-result-table-card td.col-actions [data-ss-modal-seq]").count() == 0, "REV-432-10: Row actions must NOT have duplicate modal button"
        assert_no_ai_overlap("#ss-result-table-card", "V14-ExploreResultInline", vp)
        assert_no_overflow(page, f"V14-ExploreResult-AI-Open", vp)
        page.locator('#ss-inline-evidence-row [data-ss-modal-seq="1"]').click()
        page.wait_for_selector("#modal-card", timeout=3000)
        assert_no_ai_overlap("#modal-card", "V14-ExploreEvidenceModal", vp)
        page.click("#m-ok")

        # REV-432-07: Unified Tasks Ledger (0 extra top card, strictly 2 header buttons, #btn-new-explore & #ov-go-explore open 2-step modal!)
        page.goto(V14_URL + "#/eval/tasks", wait_until="load")
        assert page.locator("#ss-explore-runs-card").count() == 0, "REV-432-07: Extra top explore runs card must be removed"
        assert page.locator("#ss-btn-open-2step-from-tasks").count() == 0, "REV-432-07: 3rd explore button must be removed"
        assert page.locator(".page-header .header-actions button").count() == 2, "REV-432-07: Tasks header must have strictly 2 buttons (1 explore + 1 formal)"
        assert page.locator('table.data-table tr[data-ss-unified-run="FLOW-EXP-001"]').count() == 1, "REV-432-07: Explore runs must be merged into unified task ledger"
        page.click("#btn-new-explore")
        page.wait_for_selector("#ss-exp-submit", timeout=3000)
        assert_no_ai_overlap("#modal-card", "V14-Tasks-ExploreBtn-Modal", vp)
        page.click("#m-cancel")

        page.goto(V14_URL + "#/overview", wait_until="load")
        page.click("#ov-go-explore")
        page.wait_for_selector("#ss-exp-submit", timeout=3000)
        assert_no_ai_overlap("#modal-card", "V14-Overview-ExploreBtn-Modal", vp)
        page.click("#m-cancel")

        # Scenario 4 & REV-432-10: PlanSources fused in-place inside Task Wizard Step 2, zero #editData, hidden synced #wiz-dataset
        page.goto(V14_URL + "#/eval/tasks/TASK-2026-002/step/2", wait_until="load")
        page.wait_for_selector("#ss-plan-sources-card", timeout=5000)
        assert page.locator("#editData").count() == 0, "REV-432-10: Redundant #editData button must be removed"
        assert "sr-only" in (page.locator("#wiz-dataset").get_attribute("class") or ""), "REV-432-10: Legacy #wiz-dataset must be sr-only synced hook"
        assert page.locator('#ss-plan-sources-card [data-ss-pick-ds=""]').count() == 1, "REV-432-10: PlanSources picker must include '不使用数据集' option"
        page.click('#ss-plan-sources-card [data-ss-pick-ds=""]')
        assert page.locator("#wiz-dataset").input_value() == "", "REV-432-10: Picking empty must sync #wiz-dataset to ''"
        assert_no_ai_overlap("#ss-plan-sources-card", "V14-TaskWizardStep2-PlanSources", vp)
        assert_no_overflow(page, f"V14-TaskWizardStep2-AI-Open", vp)

    # REV-432-11: Verify 0px horizontal overflow at 320px (and 375px) across all fused V1.4-R1 routes (with AI sidebar closed on narrow mobile)
    if page.locator("#ai-sidebar:not(.hidden)").count() > 0:
        page.click("#btn-ai-toggle")
    for vp in [320, 375, 768]:
        page.set_viewport_size({"width": vp, "height": 900})
        for fused_route in [
            "#/overview",
            "#/eval/tasks",
            "#/assets/objects",
            "#/assets/objects/connect",
            "#/assets/data/datasets",
            "#/eval/tasks/TASK-2026-002/step/2",
            "#/eval/explore-runs/FLOW-EXP-001",
        ]:
            page.goto(V14_URL + fused_route, wait_until="load")
            assert_no_overflow(page, f"V14-{fused_route}", vp)

    # Scenario 5: P15 Security Egress exclusive to admin (SECURITY_ADMIN) inside V1.4 Admin -> Ops
    page.set_viewport_size({"width": 1280, "height": 900})
    page.goto(V14_URL + "#/admin/ops/P15-UI-01", wait_until="load")
    page.wait_for_selector("#aiev432-explore-v12-banner", timeout=5000)
    assert page.locator('[data-admin-sub="P15-EGRESS"]').count() == 0, "Non-admin must NOT see P15-EGRESS pill"
    page.select_option("#role-select", "admin")
    assert page.locator('[data-admin-sub="P15-EGRESS"]').count() == 1, "Admin MUST see P15-EGRESS pill"
    page.click('[data-admin-sub="P15-EGRESS"]')
    page.wait_for_selector("#ss-btn-add-wl", timeout=3000)
    page.select_option("#role-select", "eval_owner")
    assert page.locator('[data-admin-sub="P15-EGRESS"]').count() == 0, "0ms downgrade must hide P15-EGRESS pill"
    assert page.locator("#v14-ops-egress-403").is_visible(), "0ms downgrade must show 403 notice"

    browser.close()

assert len(console_errors) == 0, f"Console errors: {console_errors}"
assert len(page_errors) == 0, f"Page errors: {page_errors}"
print(json.dumps({
    "status": "PASS",
    "fused_v14_ai_sidebar_verified": [1440, 1280],
    "r2_defects_verified": ["REV-432-01", "REV-432-02", "REV-432-03", "REV-432-04", "REV-432-05", "REV-432-06"],
    "viewports_verified": VIEWPORTS,
    "routes_verified": len(routes),
    "console_errors": 0,
    "page_errors": 0
}, ensure_ascii=False))
