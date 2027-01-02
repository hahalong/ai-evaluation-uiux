#!/usr/bin/env python3
"""Real Headless Chrome (Playwright) walkthrough for P03 模型评测 (AIEV-6 · V1.0).

Verifies:
1. Both prd-v1.0.html and index.html across 6 viewports [320, 375, 768, 1024, 1280, 1440]: 0px horizontal overflow.
2. Zero console errors and zero page errors.
3. All 6 embedded vector SVGs in prd-v1.0.html: zoom modal opens cleanly & Esc returns focus to trigger button.
4. All 6 prototype guardrails + core P03 domain flows (F029/F031/F032/F030/F033).
"""
from __future__ import annotations

import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PRD_URL = (ROOT / "dist/p03-v1.0/prd-v1.0.html").as_uri()
PROTO_URL = (ROOT / "dist/p03-v1.0/index.html").as_uri()
VIEWPORTS = [320, 375, 768, 1024, 1280, 1440]

console_errors: list[str] = []
page_errors: list[str] = []
results: dict[str, object] = {}


def launch_browser(pw):
    try:
        return pw.chromium.launch(headless=True, channel="chrome")
    except Exception:
        return pw.chromium.launch(headless=True)


def check_overflow(page, label: str) -> None:
    ov = page.evaluate("Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
    assert ov == 0, f"Horizontal overflow {ov}px at {label}"


def main() -> int:
    with sync_playwright() as pw:
        browser = launch_browser(pw)
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))

        # ======================================================================
        # PART 1: Verify prd-v1.0.html (6 viewports, 6 SVGs zoom + Esc focus, tables)
        # ======================================================================
        page.goto(PRD_URL, wait_until="load")
        assert page.locator("#opTable tbody tr").count() == 18, "Expected 18 op rows in prd-v1.0.html"
        assert page.locator("#tcTable tbody tr").count() == 24, "Expected 24 ac rows in prd-v1.0.html"

        # Check wide column min-width on desktop
        col5_width = page.evaluate("document.querySelector('#opTable td:nth-child(5)').getBoundingClientRect().width")
        assert col5_width >= 270, f"Expected #opTable td:nth-child(5) >= 270px, got {col5_width}"

        # Check all 6 SVG zoom buttons + Esc focus return
        for i in range(1, 7):
            fig_id = f"fig-{i}"
            btn = page.locator(f'button.zoom-btn[data-zoom="{fig_id}"]')
            btn.scroll_into_view_if_needed()
            btn.click()
            page.wait_for_selector("#figZoom.show", timeout=3000)
            zoom_svg_cnt = page.locator("#zoomInner svg").count()
            assert zoom_svg_cnt == 1, f"Zoom modal missing SVG for {fig_id}"
            page.keyboard.press("Escape")
            page.wait_for_function("!document.getElementById('figZoom').classList.contains('show')", timeout=3000)
            focused_zoom = page.evaluate("document.activeElement && document.activeElement.getAttribute('data-zoom')")
            assert focused_zoom == fig_id, f"Esc did not return focus to {fig_id} trigger button (got {focused_zoom})"

        # Check search filter works
        page.fill("#opSearch", "EX09")
        assert "当前显示 1 条" in page.locator("#opCount").inner_text()
        page.fill("#opSearch", "")

        # 6 viewports overflow check on PRD HTML
        for w in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": 900})
            check_overflow(page, f"prd-v1.0.html@{w}px")

        results["prd_html_6vp_zero_overflow"] = True
        results["prd_6_svg_zoom_esc_focus"] = True
        results["prd_op_col5_width_px"] = round(col5_width, 1)

        # ======================================================================
        # PART 2: Verify index.html (6 viewports across all 4 tabs + all 6 guardrails)
        # ======================================================================
        page.set_viewport_size({"width": 1280, "height": 900})
        page.goto(PROTO_URL, wait_until="load")

        # 2.1 Multi-viewport 0px overflow across all 4 tabs
        for w in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": 900})
            for t in ["f029", "f031", "f030", "f033"]:
                page.click(f"#tabBtn-{t}")
                check_overflow(page, f"index.html#{t}@{w}px")
        results["proto_4tabs_6vp_zero_overflow"] = True

        page.set_viewport_size({"width": 1280, "height": 900})
        page.click("#tabBtn-f029")

        # 2.2 Domain F029 checks: URL-only freeze 422, unapproved vendor 403, unbound param 422
        page.click('[data-act="freeze-check"][data-id="objv_car_draft_url"]')
        assert "422 BUILD_DIGEST_REQUIRED" in page.locator("#toastWrap").inner_text()
        page.click('[data-act="vendor-test"][data-id="objv_ext_unapproved"]')
        assert "403 VENDOR_EGRESS_DENIED" in page.locator("#toastWrap").inner_text()
        page.click("#btnTestUnboundOverride")
        assert "422 UNBOUND_PARAMETER_OVERRIDE" in page.locator("#toastWrap").inner_text()

        # 2.3 Guardrail #1: 202 ACK amber intermediate state + query FAILED keeps external fact UNKNOWN
        # Also verify settled item blocks duplicate submit
        assert page.locator('[data-act="run-selftest"][data-id="objv_car_v32"]').is_disabled(), "Settled model should block duplicate submit"
        page.click('[data-act="run-selftest"][data-id="objv_car_v32_sft"]')
        card_text = page.locator('[data-model-card="objv_car_v32_sft"]').inner_text()
        assert "VALIDATING（202 ACK 琥珀中间态）" in card_text, f"Missing 202 amber state: {card_text}"

        # Open drill console & advance to FAILED -> external fact MUST remain UNKNOWN (never passed/released)
        page.click("#drillConsole summary")
        page.click("#drillAdvanceFailUnknown")
        card_text = page.locator('[data-model-card="objv_car_v32_sft"]').inner_text()
        assert "UNKNOWN" in card_text and "MATCHED（" not in card_text, f"External fact must stay UNKNOWN: {card_text}"

        # Retry self-test after UNKNOWN and advance to SUCCEEDED
        page.click('[data-act="run-selftest"][data-id="objv_car_v32_sft"]')
        page.click("#drillAdvanceOk")
        card_text = page.locator('[data-model-card="objv_car_v32_sft"]').inner_text()
        assert "MATCHED（连通/Schema/任务通过）" in card_text, f"Expected MATCHED after SUCCEEDED: {card_text}"
        results["guardrail_1_202_and_unknown"] = True

        # 2.4 Guardrail #5: Shared validateExpectedVersion across write modal #1 (F029 toggle-avail)
        page.click('[data-act="toggle-avail"][data-id="objv_car_v32"]')
        page.wait_for_selector("#writeModal.open")
        for bad_val in ["", "-99", "abc"]:
            page.fill("#inpExpectedVer", bad_val)
            page.click("#btnConfirmAvail")
            assert "422 INVALID_EXPECTED_VERSION" in page.locator("#modalErrBox").inner_text()
        page.fill("#inpExpectedVer", "1")  # stale (current=3)
        page.click("#btnConfirmAvail")
        assert "409 VERSION_CONFLICT" in page.locator("#modalErrBox").inner_text()
        page.fill("#inpExpectedVer", "3")
        page.click("#btnConfirmAvail")
        assert not page.locator("#writeModal").evaluate("el => el.classList.contains('open')")
        assert "DISABLED" in page.locator('[data-model-card="objv_car_v32"]').inner_text()

        # 2.5 Guardrail #2 + #4: 0ms role switch clears toasts, modal DOM, search input, hides write controls;
        # and same-source receipt viewer returns 404 zero leak for VIEWER
        page.fill("#f029Search", "CarLLM")
        page.click('[data-act="toggle-avail"][data-id="objv_car_v32"]')
        page.wait_for_selector("#writeModal.open")
        page.select_option("#roleSelect", "VIEWER")
        assert page.locator("#toastWrap").inner_text().strip() == "", "Toasts must clear immediately on role switch"
        assert not page.locator("#writeModal").evaluate("el => el.classList.contains('open')"), "Modal must close on role switch"
        assert page.locator("#modalTitle").inner_text().strip() == "", "Modal title DOM must be emptied"
        assert page.locator("#modalBody").inner_text().strip() == "", "Modal body DOM must be emptied"
        assert page.locator("#f029Search").input_value() == "", "Filter input must reset on role switch"

        # Guardrail #4: VIEWER clicks receipt button -> 404 zero leak (no op_job_001 or ev_selftest_car_001)
        page.click('[data-act="view-receipt"][data-job="op_job_001"]')
        page.wait_for_selector("#writeModal.open")
        modal_body = page.locator("#modalBody").inner_text()
        assert "404 OPERATION_NOT_FOUND" in modal_body
        assert "op_job_001" not in modal_body and "ev_selftest_car_001" not in modal_body
        page.click("#modalCloseX")

        # Test project switch zero-data hash redirect (PRJ-ENT has no #tab=f033)
        page.select_option("#roleSelect", "EVALUATOR")
        page.click("#tabBtn-f033")
        page.select_option("#projSelect", "PRJ-ENT")
        assert "#tab=f029" in page.url, f"Expected redirect to #tab=f029 on PRJ-ENT, got {page.url}"
        # Test P01 empty state on PRJ-ENT + refresh button
        page.click("#tabBtn-f031")
        assert "新标签页前往 P01 新建并发布" in page.locator("#p01SelectorWrap").inner_text()
        page.click("#btnEmptyRefreshP01")
        assert "ds_ent_qa_v3@3" in page.locator("#p01AssetSelect").inner_html()
        results["guardrail_2_and_4_role_switch_and_404"] = True

        # Switch back to PRJ-CAR for F031 dual-sign, F030 recovery/polling/cross-task, F033 isolation
        page.select_option("#projSelect", "PRJ-CAR")

        # 2.6 Domain F031/F032: fixture, dual-sign self-sign block 403, exposure denominator 422, F032 catalog 422/403
        page.click("#tabBtn-f031")
        page.click('[data-act="freeze-event-suite"][data-id="suite_car_evt_v1"]')
        assert "422 EXPOSURE_DENOMINATOR_REQUIRED" in page.locator("#toastWrap").inner_text()
        page.click('[data-act="run-fixture"][data-id="suite_car_qa_v1"]')
        page.click('[data-act="sign-tech"][data-id="suite_car_qa_v1"]')
        page.click('[data-act="sign-biz"][data-id="suite_car_qa_v1"]')  # Same account -> 403
        assert "403 SELF_APPROVAL_FORBIDDEN" in page.locator("#toastWrap").inner_text()
        page.select_option("#roleSelect", "BUSINESS_OWNER")
        page.click("#tabBtn-f031")
        page.click('[data-act="sign-biz"][data-id="suite_car_qa_v1"]')
        assert "PUBLISHED" in page.locator('[data-suite-card="suite_car_qa_v1"]').inner_text()
        page.click('[data-act="f032-publish"][data-code="KNOWLEDGE"]')
        assert "422 QUALIFICATION_EVIDENCE_REQUIRED" in page.locator("#toastWrap").inner_text()
        page.click('[data-act="f032-sec-unauth"]')
        assert "403 SECURITY_SCOPE_UNAUTHORIZED" in page.locator("#toastWrap").inner_text()
        results["f031_f032_domain_flows"] = True

        # 2.7 Domain F030 + Guardrail #3 (cross-task zero leak) + Guardrail #5 (recover modal) + Guardrail #6 (503 & terminal polling)
        page.select_option("#roleSelect", "EVALUATOR")
        page.click("#tabBtn-f030")
        assert "UPSTREAM_USAGE_UNAVAILABLE" in page.locator("#f030SseViewer").inner_text()
        assert "reasoning" in page.locator("#f030SseViewer").inner_text()
        assert "provider_debug" not in page.locator("#f030SseViewer .code-box").inner_text()

        # Wrong answer recovery refused 409
        page.click('[data-act="recover-wrong"][data-shard="sample_q3"]')
        assert "409 QUALITY_ERROR_NOT_RECOVERABLE" in page.locator("#toastWrap").inner_text()

        # Recover modal validateExpectedVersion (-99 -> 422, stale -> 409, valid -> 202 -> SUCCEEDED increments attempt NOT trial)
        jobs_before = page.locator("#drillStatusNote").inner_text()
        page.click('[data-act="open-recover"][data-shard="shard_s2"]')
        page.fill("#inpExpectedVer", "-99")
        page.click("#btnConfirmRecover")
        assert "422 INVALID_EXPECTED_VERSION" in page.locator("#modalErrBox").inner_text()
        page.fill("#inpExpectedVer", "2")
        page.click("#btnConfirmRecover")
        assert "409 VERSION_CONFLICT" in page.locator("#modalErrBox").inner_text()
        assert page.locator("#drillStatusNote").inner_text() == jobs_before, "Invalid CAS must create ZERO jobs"

        page.fill("#inpExpectedVer", "5")
        page.click("#btnConfirmRecover")
        assert "RECOVERY_QUEUED（202 琥珀态）" in page.locator('[data-shard-card="shard_s2"]').inner_text()
        page.click("#drillAdvanceOk")
        assert page.locator("#valPlannedTrials").inner_text().strip() == "120", "Planned trial count must NOT change"
        assert page.locator("#valActualAttempts").inner_text().strip() == "121", "Actual attempt count must increment to 121"

        # Guardrail #3 (part A): Inject cross-task & orphan alerts -> ZERO leakage into #taskSummaryList
        page.click("#drillInjectCrossTask")
        summary_txt = page.locator("#taskSummaryList").inner_text()
        assert "run_foreign_999" not in summary_txt and "无关联 run_id" not in summary_txt, f"Cross-task leakage: {summary_txt}"

        # Guardrail #6: 503 pauses polling and manual refresh errors without advancing lastSyncAt; terminal stops polling
        sync_before_503 = page.locator("#lastSyncVal").inner_text().strip()
        page.click("#drillToggle503")
        assert page.locator("#pollTimerState").inner_text().strip() == "PAUSED_503"
        page.click("#btnManualPoll")
        assert page.locator("#lastSyncVal").inner_text().strip() == sync_before_503, "503 manual refresh must NOT advance lastSyncAt"
        page.click("#drillToggle503")
        page.click("#drillCompleteRun")
        assert page.locator("#pollTimerState").inner_text().strip() == "STOPPED_TERMINAL"
        results["guardrail_3a_5_6_f030_flows"] = True

        # 2.8 Domain F033 + Guardrail #3 (strict dual isolation_id) + Guardrail #5 (isolation modal CAS)
        page.select_option("#roleSelect", "DEVICE_OPS")
        page.click("#tabBtn-f033")
        page.click("#btnTrySimSub")
        assert "422 SIMULATION_CANNOT_SUBSTITUTE_DEVICE" in page.locator("#toastWrap").inner_text()
        page.click("#drillInjectBadEvidence")
        page.click("#btnOpenIsoResolve")
        page.wait_for_selector("#writeModal.open")

        # Test CAS -99 on isolation modal
        page.fill("#inpExpectedVer", "-99")
        page.click("#btnConfirmIsoResolve")
        assert "422 INVALID_EXPECTED_VERSION" in page.locator("#modalErrBox").inner_text()

        # Restore valid version, test missing isolation_id evidence -> 422 ISOLATION_BATCH_MISMATCH
        page.fill("#inpExpectedVer", "3")
        page.select_option("#selIsoEv", "ev_injected_blank")
        page.click("#btnConfirmIsoResolve")
        assert "422 ISOLATION_BATCH_MISMATCH" in page.locator("#modalErrBox").inner_text()

        # Test stale batch isolation_id -> 422 ISOLATION_BATCH_MISMATCH
        page.select_option("#selIsoEv", "ev_reset_old_001")
        page.click("#btnConfirmIsoResolve")
        assert "422 ISOLATION_BATCH_MISMATCH" in page.locator("#modalErrBox").inner_text()

        # Test exact matching isolation_id -> RESOLVED (device state remains independently QUARANTINED)
        page.select_option("#selIsoEv", "ev_reset_t8_009")
        page.click("#btnConfirmIsoResolve")
        assert not page.locator("#writeModal").evaluate("el => el.classList.contains('open')")
        assert "RESOLVED" in page.locator("#f033DevicePanel").inner_text()
        assert page.locator("#valEdgeState").inner_text().strip() == "QUARANTINED"
        results["guardrail_3b_f033_isolation_strict_match"] = True

        browser.close()

    assert len(console_errors) == 0, f"Console errors: {console_errors}"
    assert len(page_errors) == 0, f"Page errors: {page_errors}"
    results["console_errors"] = 0
    results["page_errors"] = 0
    results["status"] = "PASS"
    print(json.dumps(results, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
