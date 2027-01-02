#!/usr/bin/env python3
"""Playwright headless Chrome verification for P09 V1.0 PRD HTML & interactive UI/UX prototype."""
import json
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PRD_URL = (ROOT / "dist/p09-v1.0/prd-v1.0.html").as_uri()
PROTO_URL = (ROOT / "dist/p09-v1.0/index.html").as_uri()
VIEWPORTS = [320, 375, 768, 1024, 1280, 1440]


def launch_browser(pw):
    try:
        return pw.chromium.launch(headless=True, channel="chrome"), "chrome"
    except Exception:
        return pw.chromium.launch(headless=True), "chromium"


def main():
    console_errors = []
    page_errors = []
    report = {"browser": None, "prd": {}, "proto": {}, "guardrails": {}, "domain_flows": {}}

    with sync_playwright() as pw:
        browser, engine = launch_browser(pw)
        report["browser"] = engine
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))

        # =====================================================================
        # PART 1: Verify dist/p09-v1.0/prd-v1.0.html (6 viewports + 6 SVG zoom)
        # =====================================================================
        page.goto(PRD_URL, wait_until="load")
        op_count = page.locator("#opTable tbody tr").count()
        ac_count = page.locator("#tcTable tbody tr").count()
        svg_count = page.locator("figure.diagram-card svg").count()
        assert op_count == 16, f"Expected 16 ops, got {op_count}"
        assert ac_count == 24, f"Expected 24 ACs, got {ac_count}"
        assert svg_count == 6, f"Expected 6 SVGs, got {svg_count}"

        # Check wide column min-width >= 280px on desktop
        col5_w = page.evaluate("document.querySelector('#opTable td:nth-child(5)').getBoundingClientRect().width")
        assert col5_w >= 280, f"Expected #opTable col 5 width >= 280px, got {col5_w}"

        # Test all 6 SVG zoom buttons + Esc focus return to exact trigger button
        zoom_verified = 0
        for i in range(1, 7):
            fid = f"fig-{i}"
            btn = page.locator(f'button.zoom-btn[data-zoom="{fid}"]')
            btn.scroll_into_view_if_needed()
            btn.click()
            page.wait_for_selector("#figZoom.show", timeout=3000)
            assert page.locator("#figZoom .zoom-inner svg").count() == 1, f"{fid} zoomed SVG missing"
            page.keyboard.press("Escape")
            assert not page.locator("#figZoom").evaluate("el => el.classList.contains('show')"), f"{fid} zoom failed to close on Esc"
            focused_zoom = page.evaluate("document.activeElement && document.activeElement.getAttribute('data-zoom')")
            assert focused_zoom == fid, f"Esc focus did not return to {fid} trigger button (got {focused_zoom})"
            zoom_verified += 1

        # Test search filtering
        page.fill("#opSearch", "op095")
        assert page.locator("#opTable tbody tr:visible").count() >= 1
        page.fill("#opSearch", "")
        page.fill("#tcSearch", "P09-AC18")
        assert page.locator("#tcTable tbody tr:visible").count() == 1
        page.fill("#tcSearch", "")

        # 6 viewports zero horizontal overflow on PRD HTML
        prd_ov = {}
        for w in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": 900})
            ov = page.evaluate("Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
            prd_ov[str(w)] = ov
            assert ov == 0, f"PRD HTML horizontal overflow {ov}px at {w}px"

        report["prd"] = {
            "ops": op_count, "acs": ac_count, "svgs": svg_count,
            "zoom_esc_focus_verified": zoom_verified, "col5_width_px": round(col5_w, 1),
            "overflow_by_viewport": prd_ov,
        }

        # =====================================================================
        # PART 2: Verify dist/p09-v1.0/index.html across 6 viewports & all tabs
        # =====================================================================
        page.set_viewport_size({"width": 1280, "height": 900})
        page.goto(PROTO_URL, wait_until="load")

        proto_ov = {}
        for w in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": 900})
            max_ov = 0
            for t in ["f059", "f060", "f061", "f062"]:
                page.click(f"#tabBtn-{t}")
                ov = page.evaluate("Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
                max_ov = max(max_ov, ov)
                assert ov == 0, f"Prototype tab {t} overflow {ov}px at {w}px"
            proto_ov[str(w)] = max_ov
        report["proto"]["overflow_by_viewport"] = proto_ov

        # Reset viewport to 1280 for deep functional & 6-guardrail verification
        page.set_viewport_size({"width": 1280, "height": 900})
        page.click("#tabBtn-f059")

        # --- Domain Flows: F059 ---
        # 1) Multi-container ARTIFACT_BUNDLE_MANIFEST disclosure & RepoDigests diff
        assert "SELF_HOSTED（多容器制品清单锁版 · 未源码重建）" in page.locator("#repoDigestsDrawer").inner_text()
        assert "CHANGED" in page.locator("#repoDigestsDrawer").inner_text()
        assert "ADDED" in page.locator("#repoDigestsDrawer").inner_text()
        assert "REMOVED" in page.locator("#repoDigestsDrawer").inner_text()

        # 2) MANAGED_BLACKBOX cross-time-window non-dismissible banner
        page.select_option("#f059Preset", "blackbox_window")
        bb_text = page.locator("#blackboxBanner").inner_text()
        assert "底层可能存在供应商静默变更，不可直接等同可复现回归" in bb_text

        # 3) Multi-variable non-attributable warning disables promote shortcut
        page.select_option("#f059Preset", "multi_var")
        assert page.locator("#btnF059PromoteShortcut").is_disabled(), "Multi-variable must disable baseline promotion"

        # 4) Zero common coverage -> delta=null, NEVER 100%, disables promote
        page.select_option("#f059Preset", "zero_cov")
        assert "null" in page.locator("#f059Kpis").inner_text()
        assert page.locator("#btnF059PromoteShortcut").is_disabled(), "Zero coverage must disable baseline promotion"

        # Return to single_manifest
        page.select_option("#f059Preset", "single_manifest")

        # --- Domain Flows: F060 ---
        page.click("#tabBtn-f060")
        # Overlapping slices + correlated trip frames deduplicated effective_independent_n
        eff_n = int(page.locator("#effectiveNVal").inner_text().strip())
        assert eff_n == 4, f"Expected deduplicated independent trip n=4 for SL-NIGHT+SL-RAIN (not naive 10), got {eff_n}"
        # Toggle zero common coverage on F060
        page.click("#btnToggleZeroCovDemo")
        assert page.locator("#f060DeltaVal").inner_text().strip() == "null"
        assert "绝不报 100%" in page.locator("#zeroCovBanner").inner_text()
        page.click("#btnToggleZeroCovDemo")
        # Handoff degraded sample to P10 (op037)
        page.locator("[data-handoff-p10]").first.click()
        assert "201 已转入 P10 问题诊断" in page.locator("#toastWrap").inner_text()
        report["domain_flows"]["f059_f060"] = "PASS"

        # --- Guardrail #3: Task-scoped summary (comparison_id) + strict dual-side batch_id ---
        page.locator("#drillConsole summary").click()
        before_scoped = int(page.locator("#f060ConflictCount").inner_text().strip())
        page.click("#drillInjectCrossCmp")
        after_scoped = int(page.locator("#f060ConflictCount").inner_text().strip())
        assert before_scoped == after_scoped, "Cross-comparison record leaked into current comparison summary!"

        # Missing batch_id -> strict 422 & button disabled
        page.click("#drillInjectMissingBatch")
        page.locator("[data-resolve-conflict]").first.click()
        page.click("#btnSubmitConflict")
        assert "422 BATCH_ID_MISMATCH" in page.locator("#mErrBox").inner_text()
        assert page.locator("#btnSubmitConflict").is_disabled()
        page.click("#modalCloseBtn")

        # Stale batch_id -> strict 422 & button disabled
        page.click("#drillInjectStaleBatch")
        page.locator("[data-resolve-conflict]").first.click()
        page.click("#btnSubmitConflict")
        assert "422 BATCH_ID_MISMATCH" in page.locator("#mErrBox").inner_text()
        assert page.locator("#btnSubmitConflict").is_disabled()
        page.click("#modalCloseBtn")
        report["guardrails"]["g3_scoped_and_strict_batch_id"] = "PASS"

        # Reset drill to clean state before testing Guardrail #5 across ALL 4 write modals
        page.click("#drillReset")

        # --- Guardrail #5: Shared validateExpectedVersion across ALL 4 write modals ---
        # Modal 1: Conflict resolve (Δ3)
        # Modal 2: Baseline promote (op095)
        # Modal 3: Candidate approval (Δ4)
        # Modal 4: Default switch (Δ5)
        modal_tests = [
            ("conflict", "window.__P09_TEST__.openConflictFor('CONF-001')", "#btnSubmitConflict"),
            ("promote", "window.__P09_TEST__.openPromoteFor('snap-car-v24-002')", "#btnSubmitPromote"),
            ("approval", "window.__P09_TEST__.openApprovalFor('BL-CAND-01')", "#btnSubmitApproval"),
            ("switch", "window.__P09_TEST__.openDefaultSwitchFor('bl-ver-car-v1.0')", "#btnSubmitSwitch"),
        ]
        for mname, open_js, sub_sel in modal_tests:
            jobs_before = page.evaluate("window.__P09_TEST__.getState().jobsCount")
            cands_before = page.evaluate("window.__P09_TEST__.getState().candidatesCount")
            page.evaluate(open_js)
            for bad_val, expected_code in [("", "422"), ("-99", "422"), ("1.5", "422"), ("999", "409")]:
                page.fill("#mExpectedVer", bad_val)
                page.click(sub_sel)
                err_txt = page.locator("#mErrBox").inner_text()
                assert expected_code in err_txt, f"Modal {mname} input '{bad_val}' expected {expected_code}, got '{err_txt}'"
            page.click("#modalCloseBtn")
            assert page.evaluate("window.__P09_TEST__.getState().jobsCount") == jobs_before, f"Modal {mname} leaked job on invalid version"
            assert page.evaluate("window.__P09_TEST__.getState().candidatesCount") == cands_before, f"Modal {mname} leaked candidate on invalid version"
        report["guardrails"]["g5_all_4_write_modals_version_validation"] = "PASS"

        # --- Domain Flows: F061 (hard block FAIL, SoD, audit rollback, separate approve vs future default switch keeping history unchanged) ---
        page.click("#tabBtn-f061")
        # 1) Hard block mandatory FAIL snapshot
        page.locator('[data-promote-snap="snap-car-v24-fail"]').click()
        page.click("#btnSubmitPromote")
        assert "422 BASELINE_ABSOLUTE_GATE_FAILED" in page.locator("#mErrBox").inner_text()
        page.click("#modalCloseBtn")

        # 2) Applicant self-approval blocked (403)
        page.locator('[data-approve-cand="BL-CAND-01"]').click()
        page.click("#btnSubmitApproval")
        assert "403 SELF_APPROVAL_FORBIDDEN" in page.locator("#mErrBox").inner_text()
        page.click("#modalCloseBtn")

        # 3) SECURITY_ADMIN implicit approval blocked (403)
        page.select_option("#roleSelect", "SECURITY_ADMIN")
        page.click("#tabBtn-f061")
        page.locator('[data-approve-cand="BL-CAND-01"]').click()
        page.click("#btnSubmitApproval")
        assert "403 ADMIN_IMPLICIT_APPROVAL_FORBIDDEN" in page.locator("#mErrBox").inner_text()
        page.click("#modalCloseBtn")

        # 4) QUALITY_REVIEWER with audit failure -> rollback (remains CANDIDATE_PENDING)
        page.select_option("#roleSelect", "QUALITY_REVIEWER")
        page.click("#tabBtn-f061")
        page.click("#drillToggleAuditFail")
        page.locator('[data-approve-cand="BL-CAND-01"]').click()
        page.click("#btnSubmitApproval")
        assert "503 AUDIT_WRITE_FAILED" in page.locator("#mErrBox").inner_text()
        page.click("#modalCloseBtn")
        assert "CANDIDATE_PENDING" in page.locator("#candidateList").inner_text()
        page.click("#drillToggleAuditFail")

        # 5) QUALITY_REVIEWER with permission revoked -> 403
        page.click("#drillToggleRevoke")
        page.locator('[data-approve-cand="BL-CAND-01"]').click()
        page.click("#btnSubmitApproval")
        assert "403 PERMISSION_REVOKED" in page.locator("#mErrBox").inner_text()
        page.click("#modalCloseBtn")
        page.click("#drillToggleRevoke")

        # 6) QUALITY_REVIEWER approves candidate -> publishes baseline WITHOUT switching default yet
        page.locator('[data-approve-cand="BL-CAND-01"]').click()
        page.click("#btnSubmitApproval")
        assert "当前未来默认基线：bl-ver-car-v1.0" in page.locator("#activeDefaultTag").inner_text(), "Approving baseline must NOT auto-switch default!"

        # 7) BUSINESS_OWNER switches future default -> activeDefault changes, historical experiments STILL bind bl-ver-car-v1.0!
        page.select_option("#roleSelect", "BUSINESS_OWNER")
        page.click("#tabBtn-f061")
        page.locator('[data-switch-default]:not([disabled])').first.click()
        page.click("#btnSubmitSwitch")
        assert "bl-ver-car-v2.4" in page.locator("#activeDefaultTag").inner_text()
        hist_txt = page.locator("#histExpWrap").inner_text()
        assert "EXP-HIST-01" in hist_txt and "bl-ver-car-v1.0" in hist_txt and "bl-ver-car-v2.4" not in hist_txt, "Historical experiments drifted!"
        report["domain_flows"]["f061_sod_rollback_and_history_immutable"] = "PASS"

        # --- Guardrail #1 & #6: 202 amber, FAILED->UNKNOWN (both orders), 503 paused manual refresh no sync advance, terminal auto-stop ---
        page.click("#drillReset")
        page.click("#tabBtn-f062")
        # Order A: 503 outage -> badge paused, manual refresh MUST NOT advance lastSyncAt
        sync_before_503 = page.locator("#lastSyncAt").inner_text().strip()
        page.click("#drillToggle503")
        assert "503 故障暂停" in page.locator("#pollStatusBadge").inner_text()
        page.click("#btnManualSync")
        sync_after_503 = page.locator("#lastSyncAt").inner_text().strip()
        assert sync_before_503 == sync_after_503, f"503 manual refresh illegally advanced lastSyncAt: {sync_before_503} -> {sync_after_503}"
        page.click("#drillToggle503")

        # Order B: Advance active 202 job to FAILED -> external fact MUST remain UNKNOWN (never resolved/released)
        page.click("#drillAdvanceFail")
        job_txt = page.locator("#jobList").inner_text()
        assert "FAILED" in job_txt and "UNKNOWN" in job_txt
        assert "已全部核清" not in job_txt and "RELEASED" not in job_txt

        # Retry clears failure error & returns to amber QUEUED, then advance to SUCCEEDED -> terminal stops polling!
        page.locator("[data-retry-job]").first.click()
        assert "QUEUED" in page.locator("#jobList").inner_text()
        assert page.evaluate("window.__P09_TEST__.getState().pollActive") is True
        page.click("#drillAdvanceOk")
        assert "SUCCEEDED" in page.locator("#jobList").inner_text()
        assert "已终态禁重发" in page.locator("#jobList").inner_text()
        assert "真正终态 · 已停轮询" in page.locator("#pollStatusBadge").inner_text()
        assert page.evaluate("window.__P09_TEST__.getState().pollActive") is False
        # Also test F063 disabled 503 fence
        page.click("#btnTestF063")
        assert "503 CAPABILITY_UNAVAILABLE" in page.locator("#toastWrap").inner_text()
        report["guardrails"]["g1_async_amber_unknown_both_orders"] = "PASS"
        report["guardrails"]["g6_polling_503_and_terminal_stop"] = "PASS"

        # --- Guardrail #2 & #4: Frame-0 role switch clears transient UI/modal/filters/unauthorized hash + canViewJob 404 zero leak ---
        page.click("#drillReset")
        page.click("#tabBtn-f060")
        page.fill("#pairSearch", "S007")
        page.click("#tabBtn-f061")
        page.locator('[data-approve-cand="BL-CAND-01"]').click()
        page.click("#btnSubmitApproval")  # produces error toast while modal is open
        assert page.locator("#toastWrap .toast").count() >= 1
        assert page.locator("#modalBg.open").count() == 1

        # Immediately switch to VIEWER (0ms)
        page.select_option("#roleSelect", "VIEWER")
        assert page.locator("#toastWrap .toast").count() == 0, "Old toasts not cleared on role switch!"
        assert page.locator("#modalBg.open").count() == 0, "Modal not closed on role switch!"
        assert page.locator("#modalTitle").inner_text() == "", "Modal title DOM not emptied!"
        assert page.locator("#modalBody").inner_html() == "", "Modal body DOM not emptied!"
        assert page.locator("#modalFoot").inner_html() == "", "Modal foot DOM not emptied!"
        assert page.locator("#pairSearch").input_value() == "", "Filter input not cleared!"
        assert page.locator("#tabBtn-f061").is_hidden(), "Unauthorized tab F061 still visible to VIEWER!"
        assert page.evaluate("window.__P09_TEST__.getState().activeTab") == "f059", "Unauthorized tab did not redirect to f059!"
        # Verify BUDGET_READ cost column hidden for VIEWER
        assert "cost_per_1k_calls" not in page.locator("#selectionTemplate").inner_text(), "Cost column leaked to VIEWER!"

        # Guardrail #4: VIEWER probing EVALUATOR's private job receipt -> 404 zero leak of job_id/evidence_ref
        page.click("#tabBtn-f062")
        assert page.locator("#jobList [data-job-card]").count() == 0, "Private job leaked into VIEWER job list!"
        page.click("#btnProbePrivateReceipt")
        m_txt = page.locator("#modalBody").inner_text()
        assert "404 JOB_NOT_FOUND" in m_txt
        assert "JOB-P09-1001" not in m_txt and "ev://p08" not in m_txt, f"404 receipt leaked job_id or evidence_ref: {m_txt}"
        page.click("#modalCloseBtn")
        report["guardrails"]["g2_frame0_role_switch_clear_and_redirect"] = "PASS"
        report["guardrails"]["g4_can_view_job_404_zero_leak"] = "PASS"

        # Empty project state & refresh test (PRJ-ENT)
        page.select_option("#projSelect", "PRJ-ENT")
        page.click("#tabBtn-f059")
        assert "尚无已发布固定结果快照" in page.locator("#f059EmptyArea").inner_text()
        page.click("#btnEntRefresh")
        assert not page.locator("#f059MainArea").is_hidden()
        report["domain_flows"]["empty_project_and_rls_isolation"] = "PASS"

        browser.close()

    assert len(console_errors) == 0, f"Console errors detected: {console_errors}"
    assert len(page_errors) == 0, f"Page errors detected: {page_errors}"
    report["console_errors"] = 0
    report["page_errors"] = 0
    report["status"] = "PASS"
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
