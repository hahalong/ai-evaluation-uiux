#!/usr/bin/env python3
"""Real Headless Chrome (Playwright) walkthrough for P03 模型评测 (AIEV-6 · V1.1).

Covers all Architect R1 (P1-1..6, P2-1..4) and PRD-UIUX-Reviewer R1 (R1-01..07, P2-01..12) probes:
1. 6 viewports [320, 375, 768, 1024, 1280, 1440]: 0px horizontal overflow on prd-v1.0.html & index.html.
2. Zero console/page errors; 6 SVG zoom + Esc focus return.
3. Zero demo buttons matching 尝试|注入|(4xx) on main UI (outside #drillConsole).
4. All 5 real business UI flows (op012 register, F031 suite assemble+fixture+dual-sign, F030 create+op019+op022, F030 op023 cancel, F033 compare+op144).
5. R1-03 PUBLISHED suite immutable (zero write buttons & 409 API guard).
6. R1-04 R3 guard blocks COMPLETED with unresolved timeout/gaps (409), terminal disables writes.
7. R1-05 & P1-1 op180 retire/restore preserves DRAFT match_status, blocks VALIDATING (409), blocks TECHNICAL SoD (403).
8. R1-06 Unauthorized roles have ZERO op_job_ anywhere in DOM + 404 zero-leak on direct receipt lookup.
9. R1-07 PRJ-CAR -> PRJ-ENT leaves ZERO CAR device/isolation IDs in DOM while keeping F033 version comparison visible.
10. P2-01..12: 503 blocks ALL writes, trial sum=120 & attempt+12 & missing gap cleared, param change invalidates MATCHED,
    append-only self-test history, 3-part verdict + Schema fail + 504, modal focus + Esc return,
    hash replaceState Back not trapped, strict /^[1-9]\\d*$/ rejecting "03"/" 3 "/"+3"/"0"/"-99"/"1.5"/"abc",
    T8 unlock guidance after op144 RESOLVED, P01 placeholder route.
"""
from __future__ import annotations

import json
import pathlib
import re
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


def assert_zero_main_demo_buttons(page, ctx: str) -> None:
    labels = page.evaluate("""() => {
      return [...document.querySelectorAll('button')]
        .filter(b => !b.closest('#drillConsole') && !b.closest('#writeModal'))
        .map(b => (b.innerText || '').trim());
    }""")
    bad = [l for l in labels if re.search(r"尝试|注入|\(4\d\d\)", l)]
    assert not bad, f"Main UI demo buttons found in {ctx}: {bad}"


def main() -> int:
    with sync_playwright() as pw:
        browser = launch_browser(pw)
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))

        # ======================================================================
        # PART 1: Verify prd-v1.0.html (V1.1, 6 viewports, 6 SVGs zoom + Esc focus)
        # ======================================================================
        page.goto(PRD_URL, wait_until="load")
        assert "V1.1" in page.title()
        assert page.locator("#opTable tbody tr").count() == 18
        assert page.locator("#tcTable tbody tr").count() == 24

        col5_width = page.evaluate("document.querySelector('#opTable td:nth-child(5)').getBoundingClientRect().width")
        assert col5_width >= 270, f"Expected #opTable td:nth-child(5) >= 270px, got {col5_width}"

        for i in range(1, 7):
            fig_id = f"fig-{i}"
            btn = page.locator(f'button.zoom-btn[data-zoom="{fig_id}"]')
            btn.scroll_into_view_if_needed()
            btn.click()
            page.wait_for_selector("#figZoom.show", timeout=3000)
            assert page.locator("#zoomInner svg").count() == 1
            page.keyboard.press("Escape")
            page.wait_for_function("!document.getElementById('figZoom').classList.contains('show')", timeout=3000)
            focused_zoom = page.evaluate("document.activeElement && document.activeElement.getAttribute('data-zoom')")
            assert focused_zoom == fig_id, f"Esc did not return focus to {fig_id} (got {focused_zoom})"

        page.fill("#opSearch", "EX09")
        assert "当前显示 1 条" in page.locator("#opCount").inner_text()
        page.fill("#opSearch", "")

        for w in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": 900})
            check_overflow(page, f"prd-v1.0.html@{w}px")

        results["prd_html_6vp_zero_overflow"] = True
        results["prd_6_svg_zoom_esc_focus"] = True
        results["prd_op_col5_width_px"] = round(col5_width, 1)

        # ======================================================================
        # PART 2: Verify index.html (V1.1) — 6 viewports × 4 tabs + zero main demo btns
        # ======================================================================
        page.set_viewport_size({"width": 1280, "height": 900})
        page.goto(f"{PROTO_URL}?role=EVALUATOR&project=PRJ-CAR#tab=f029", wait_until="load")
        assert "V1.1" in page.title()

        for w in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": 900})
            for t in ["f029", "f031", "f030", "f033"]:
                page.click(f"#tabBtn-{t}")
                check_overflow(page, f"index.html#{t}@{w}px")
        results["proto_4tabs_6vp_zero_overflow"] = True

        page.set_viewport_size({"width": 1280, "height": 900})
        for role in ["EVALUATOR", "EVALUATION_OWNER", "TECHNICAL", "BUSINESS", "SECURITY_ADMIN", "READONLY_MEMBER"]:
            page.select_option("#roleSelect", role)
            for t in ["f029", "f031", "f030", "f033"]:
                page.click(f"#tabBtn-{t}")
                assert_zero_main_demo_buttons(page, f"{role}/{t}")
        results["r1_02_zero_main_demo_buttons"] = True

        # ======================================================================
        # PART 3: R1-06 Same-source canViewJob() — ZERO op_job_ in DOM for unauthorized roles + 404
        # ======================================================================
        for unauth_role in ["TECHNICAL", "BUSINESS", "EVALUATION_OWNER", "SECURITY_ADMIN", "READONLY_MEMBER"]:
            page.select_option("#roleSelect", unauth_role)
            for t in ["f029", "f030"]:
                page.click(f"#tabBtn-{t}")
                dom_html = page.evaluate("""() => {
                  const c = document.body.cloneNode(true);
                  c.querySelectorAll('script').forEach(s => s.remove());
                  return c.innerHTML;
                }""")
                assert "op_job_" not in dom_html, f"DOM leaked op_job_ under role {unauth_role} tab {t}"
            res404 = page.evaluate("window.__p03Api.openReceiptModal('op_job_001')")
            assert res404["status"] == 404
            modal_txt = page.locator("#modalBody").inner_text()
            assert "404 OPERATION_NOT_FOUND" in modal_txt
            assert "op_job_001" not in modal_txt and "ev_selftest_car_001" not in modal_txt
            page.keyboard.press("Escape")
        results["r1_06_zero_op_job_in_dom_and_404"] = True

        # ======================================================================
        # PART 4: Flow 1 (F029) — op012 register, P2-03 param change, P2-04/05 history+verdicts, P2-06 modal a11y
        # ======================================================================
        page.select_option("#roleSelect", "EVALUATOR")
        page.click("#tabBtn-f029")

        # P2-06 + P2-N4: Modal focus enters modal, 30x Tab + 10x Shift+Tab focus trap stays inside modal, & Esc returns focus
        page.click("#btnOpenRegisterModel")
        page.wait_for_selector("#writeModal.open")
        focus_in_modal = page.evaluate("Boolean(document.activeElement && document.activeElement.closest('#writeModal'))")
        assert focus_in_modal, "Focus must move into modal on open"
        for _ in range(30):
            page.keyboard.press("Tab")
            assert page.evaluate("Boolean(document.activeElement && document.activeElement.closest('#writeModal'))"), "Focus escaped modal on Tab!"
        for _ in range(10):
            page.keyboard.press("Shift+Tab")
            assert page.evaluate("Boolean(document.activeElement && document.activeElement.closest('#writeModal'))"), "Focus escaped modal on Shift+Tab!"
        page.keyboard.press("Escape")
        assert not page.locator("#writeModal").evaluate("el => el.classList.contains('open')")
        focused_id = page.evaluate("document.activeElement && document.activeElement.id")
        assert focused_id == "btnOpenRegisterModel", f"Esc did not return focus to trigger (got {focused_id})"
        results["p2_06_n4_modal_focus_trap_30_tabs_and_esc"] = True

        # op012 register: MANAGED_BLACKBOX with build_sha256 -> 422 BLACKBOX_BUILD_DIGEST_FORBIDDEN
        page.click("#btnOpenRegisterModel")
        page.select_option("#regTier", "MANAGED_BLACKBOX")
        page.fill("#bbShaForbidden", "a" * 64)
        page.click("#btnConfirmRegister")
        assert "422 BLACKBOX_BUILD_DIGEST_FORBIDDEN" in page.locator("#modalErrBox").inner_text()

        # P2-N2: MANAGED_BLACKBOX with arbitrary unverified approval_ref ("anything") MUST NOT be approved; self-test -> 403 VENDOR_EGRESS_DENIED
        page.fill("#bbShaForbidden", "")
        page.fill("#regVerLabel", "bb-arbitrary-ref")
        page.fill("#bbApproval", "anything")
        page.click("#btnConfirmRegister")
        new_bb_id = page.locator("#f029ModelList .record-card").first.get_attribute("data-model-card")
        page.click(f'[data-act="run-selftest"][data-id="{new_bb_id}"]')
        assert "403 VENDOR_EGRESS_DENIED" in page.locator("#toastWrap").inner_text()
        results["p2_n2_blackbox_arbitrary_ref_denied_403"] = True

        # op012 register: valid SELF_HOSTED with 64-char hex -> appends card
        page.click("#btnOpenRegisterModel")
        page.select_option("#regTier", "SELF_HOSTED")
        page.fill("#regVerLabel", "v3.5.0-new")
        page.fill("#regSha", "b" * 64)
        page.click("#btnConfirmRegister")
        assert "v3.5.0-new" in page.locator("#f029ModelList").inner_text()

        # P2-03 + P2-N5: Per-model param config: unbound -> 422; valid change on objv_car_v32 resets ONLY objv_car_v32 (objv_car_v32_int4 stays MATCHED!)
        assert "MATCHED" in page.locator('[data-model-card="objv_car_v32"]').inner_text()
        assert "MATCHED" in page.locator('[data-model-card="objv_car_v32_int4"]').inner_text()
        page.click('[data-act="config-params"][data-id="objv_car_v32"]')
        page.fill("#inpUnboundKey", "custom_secret_flag")
        page.click("#btnSaveParams")
        assert "422 UNBOUND_PARAMETER_OVERRIDE" in page.locator("#modalErrBox").inner_text()
        page.fill("#inpUnboundKey", "")
        page.fill("#inpTemp", "0.15")
        page.click("#btnSaveParams")
        assert "DRAFT" in page.locator('[data-model-card="objv_car_v32"]').inner_text(), "Valid param change must reset selected model to DRAFT"
        assert "MATCHED" in page.locator('[data-model-card="objv_car_v32_int4"]').inner_text(), "Other MATCHED models must NOT be reset (P2-N5)"
        results["p2_03_n5_per_model_param_reset"] = True

        # Unapproved vendor real self-test button -> 403 VENDOR_EGRESS_DENIED
        page.click('[data-act="run-selftest"][data-id="objv_ext_unapproved"]')
        assert "403 VENDOR_EGRESS_DENIED" in page.locator("#toastWrap").inner_text()

        # Open drill console and run self-test history: Schema FAIL -> 504 TIMEOUT -> UNKNOWN -> SUCCEEDED (P2-04 + P2-05)
        page.click("#drillConsole summary")
        page.click('[data-act="run-selftest"][data-id="objv_car_v32"]')
        page.click("#drillAdvanceSchemaFail")
        assert "FAILED" in page.locator('[data-model-card="objv_car_v32"]').inner_text()

        page.click('[data-act="run-selftest"][data-id="objv_car_v32"]')
        page.click("#drillAdvance504")
        assert "FAILED" in page.locator('[data-model-card="objv_car_v32"]').inner_text()

        page.click('[data-act="run-selftest"][data-id="objv_car_v32"]')
        page.click("#drillAdvanceFailUnknown")
        assert "UNKNOWN" in page.locator('[data-model-card="objv_car_v32"]').inner_text()

        page.click('[data-act="run-selftest"][data-id="objv_car_v32"]')
        page.click("#drillAdvanceOk")
        assert "MATCHED" in page.locator('[data-model-card="objv_car_v32"]').inner_text()

        # Verify P2-04 append-only history preserved prior failures + P2-05 3 independent verdicts & raw output
        hist_btns = page.locator('[data-model-card="objv_car_v32"] [data-act="view-receipt"]')
        assert hist_btns.count() >= 5, f"Expected >=5 history receipts preserved, got {hist_btns.count()}"
        hist_btns.nth(1).click()  # Schema FAIL receipt
        page.wait_for_selector("#writeModal.open")
        receipt_txt = page.locator("#modalBody").inner_text()
        assert "1. 连通性" in receipt_txt and "2. Schema 校验" in receipt_txt and "3. 任务能力匹配" in receipt_txt
        assert "展开原始请求与脱敏输出证据" in receipt_txt
        page.keyboard.press("Escape")
        results["p2_04_05_selftest_history_and_3_verdicts"] = True

        # ======================================================================
        # PART 5: R1-05 & P1-1 — op180 SoD (TECHNICAL 403), VALIDATING block (409),
        #         DRAFT retire/restore preserves DRAFT, P2-08 strict expected_version
        # ======================================================================
        # Start self-test on objv_car_v32_sft so it is VALIDATING
        page.click('[data-act="run-selftest"][data-id="objv_car_v32_sft"]')
        assert "VALIDATING" in page.locator('[data-model-card="objv_car_v32_sft"]').inner_text()

        # P2-N7: op180 checks ROLE_FORBIDDEN first (TECHNICAL -> 403 ROLE_FORBIDDEN), then SoD (EVALUATION_OWNER on own object objv_car_v32_int4 -> 403 INDEPENDENCE_REQUIRED)
        page.select_option("#roleSelect", "TECHNICAL")
        tech_res = page.evaluate("""() => window.__p03Api.submitOp180('objv_car_v32', {
          action:'RETIRE', expected_version:'3', impact_hash:'sha256:imp_car_v32_01', reason:'tech', confirmed:true
        })""")
        assert tech_res["status"] == 403 and tech_res["code"] == "ROLE_FORBIDDEN", f"Expected ROLE_FORBIDDEN for TECHNICAL, got {tech_res}"

        page.select_option("#roleSelect", "EVALUATION_OWNER")
        sod_res = page.evaluate("""() => window.__p03Api.submitOp180('objv_car_v32_int4', {
          action:'RETIRE', expected_version:'2', impact_hash:'sha256:imp_car_int4_01', reason:'self', confirmed:true
        })""")
        assert sod_res["status"] == 403 and sod_res["code"] == "INDEPENDENCE_REQUIRED", f"Unexpected SoD: {sod_res}"

        # EVALUATION_OWNER retiring VALIDATING model -> 409 OBJECT_VERSION_VALIDATING (and button disabled)
        assert page.locator('[data-act="toggle-avail"][data-id="objv_car_v32_sft"]').is_disabled()
        val_block = page.evaluate("""() => window.__p03Api.submitOp180('objv_car_v32_sft', {
          action:'RETIRE', expected_version:'2', impact_hash:'sha256:imp_car_sft_02', reason:'test', confirmed:true
        })""")
        assert val_block["status"] == 409 and val_block["code"] == "OBJECT_VERSION_VALIDATING"

        # Now retire a DRAFT model (objv_car_draft_url) & restore -> match_status MUST stay DRAFT!
        # Also test P2-08 strict expected_version: "", "03", " 3 ", "+3", "0", "-99", "1.5", "abc" -> 422; stale -> 409
        page.click('[data-act="toggle-avail"][data-id="objv_car_draft_url"]')
        page.wait_for_selector("#writeModal.open")
        for bad_v in ["", "03", " 3 ", "+3", "0", "-99", "1.5", "abc"]:
            page.fill("#inpExpectedVer", bad_v)
            page.click("#btnConfirmAvail")
            assert "422 INVALID_EXPECTED_VERSION" in page.locator("#modalErrBox").inner_text(), f"Failed to reject {bad_v!r}"
        page.fill("#inpExpectedVer", "99")
        page.click("#btnConfirmAvail")
        assert "409 VERSION_CONFLICT" in page.locator("#modalErrBox").inner_text()
        page.fill("#inpExpectedVer", "1")
        page.click("#btnConfirmAvail")
        assert "RETIRED" in page.locator('[data-model-card="objv_car_draft_url"]').inner_text()
        assert "DRAFT" in page.locator('[data-model-card="objv_car_draft_url"]').inner_text()

        # Restore it -> availability ACTIVE, match_status STILL DRAFT (never becomes MATCHED!)
        page.click('[data-act="toggle-avail"][data-id="objv_car_draft_url"]')
        page.fill("#inpExpectedVer", "2")
        page.click("#btnConfirmAvail")
        card_after = page.locator('[data-model-card="objv_car_draft_url"]').inner_text()
        assert "ACTIVE" in card_after and "DRAFT" in card_after and "MATCHED" not in card_after
        results["r1_05_p1_1_op180_orthogonal_and_sod"] = True
        results["p2_08_strict_expected_version_regex"] = True

        # Retire objv_car_v32 temporarily so we can test op019 preflight 409 OBJECT_VERSION_RETIRED, then restore it
        page.click('[data-act="toggle-avail"][data-id="objv_car_v32"]')
        page.fill("#inpExpectedVer", "3")
        page.click("#btnConfirmAvail")
        assert "RETIRED" in page.locator('[data-model-card="objv_car_v32"]').inner_text()

        # ======================================================================
        # PART 6: Flow 2 (F031 + F032) & R1-03 PUBLISHED immutable & P2-10 P01 route
        # ======================================================================
        # Test PRJ-ENT P01 placeholder link (P2-10) & PUBLISHED suite zero write buttons across ALL 6 roles (R1-03)
        page.select_option("#projSelect", "PRJ-ENT")
        page.click("#tabBtn-f031")
        p01_href = page.locator("#p01SelectorWrap a").first.get_attribute("href")
        assert p01_href == "../aiev94-v1.4/index.html#/assets/data/datasets", f"Bad P01 link: {p01_href}"
        page.click("#btnEmptyRefreshP01")
        assert "ds_ent_qa_v3@3" in page.locator("#p01AssetSelect").inner_html()

        for role in ["EVALUATOR", "EVALUATION_OWNER", "TECHNICAL", "BUSINESS", "SECURITY_ADMIN", "READONLY_MEMBER"]:
            page.select_option("#roleSelect", role)
            page.click("#tabBtn-f031")
            pub_card = page.locator('[data-suite-card="suite_ent_doc_v1"]')
            assert pub_card.locator('[data-act="sign-tech"]').count() == 0
            assert pub_card.locator('[data-act="sign-biz"]').count() == 0
            assert pub_card.locator('[data-act="run-fixture"]').count() == 0
        # Direct API call on PUBLISHED returns 409 without mutating signers
        page.select_option("#roleSelect", "BUSINESS")
        pub_guard = page.evaluate("window.__p03Api.signSuiteBiz('suite_ent_doc_v1')")
        assert pub_guard["status"] == 409 and pub_guard["code"] == "SUITE_ALREADY_PUBLISHED"
        results["r1_03_published_suite_immutable"] = True
        results["p2_10_p01_placeholder_route"] = True

        # Switch back to PRJ-CAR and run real Flow 2: assemble -> fixture -> tech sign -> same-account 403 -> BUSINESS publish
        page.select_option("#projSelect", "PRJ-CAR")
        page.select_option("#roleSelect", "EVALUATOR")
        page.click("#tabBtn-f031")
        # Event suite missing exposure denominator -> 422 EXPOSURE_DENOMINATOR_REQUIRED
        page.click('[data-act="run-fixture"][data-id="suite_car_evt_v1"]')
        assert "422 EXPOSURE_DENOMINATOR_REQUIRED" in page.locator("#toastWrap").inner_text()

        # Real assemble suite form + P2-N3 async 202 fixture validation (negative misjudged PASS -> FAIL branch -> re-run -> PASS)
        page.click("#btnOpenAssembleSuite")
        page.fill("#suiteNameInp", "实时装配回归测试套件")
        page.click("#btnConfirmAssemble")
        new_suite_id = page.locator("#f031SuiteList .record-card").first.get_attribute("data-suite-card")
        page.click(f'[data-act="run-fixture"][data-id="{new_suite_id}"]')
        assert "夹具校验中（202 琥珀态）" in page.locator(f'[data-suite-card="{new_suite_id}"]').inner_text()
        page.click("#drillAdvanceFixtureFail")
        assert "反例被误判为 PASS" in page.locator(f'[data-suite-card="{new_suite_id}"]').inner_text()
        # Tech sign MUST remain blocked when fixture failed
        fail_sign = page.evaluate(f"window.__p03Api.signSuiteTech('{new_suite_id}')")
        assert fail_sign["status"] == 422 and fail_sign["code"] == "QUALIFICATION_EVIDENCE_REQUIRED"
        # Re-run fixture -> advance OK -> now tech sign succeeds
        page.click(f'[data-act="run-fixture"][data-id="{new_suite_id}"]')
        page.click("#drillAdvanceOk")
        assert "正例 PASS / 反例 FAIL / 缺记录 UNKNOWN" in page.locator(f'[data-suite-card="{new_suite_id}"]').inner_text()
        page.click(f'[data-act="sign-tech"][data-id="{new_suite_id}"]')
        results["p2_n3_async_202_fixture_and_fail_branch"] = True

        # P2-N7: EVALUATION_OWNER calling signSuiteBiz -> 403 ROLE_FORBIDDEN (not SELF_APPROVAL_FORBIDDEN!)
        page.select_option("#roleSelect", "EVALUATION_OWNER")
        eo_biz_res = page.evaluate(f"window.__p03Api.signSuiteBiz('{new_suite_id}')")
        assert eo_biz_res["status"] == 403 and eo_biz_res["code"] == "ROLE_FORBIDDEN", f"Expected ROLE_FORBIDDEN, got {eo_biz_res}"

        # BUSINESS with same account as techSigner -> 403 SELF_APPROVAL_FORBIDDEN; distinct BUSINESS account -> 200 PUBLISHED
        page.select_option("#roleSelect", "BUSINESS")
        same_acct_res = page.evaluate(f"window.__p03Api.signSuiteBiz('{new_suite_id}', {{actorAccount: 'acct_eval_01'}})")
        assert same_acct_res["status"] == 403 and same_acct_res["code"] == "SELF_APPROVAL_FORBIDDEN"
        page.click("#tabBtn-f031")
        page.click(f'[data-act="sign-biz"][data-id="{new_suite_id}"]')
        assert "PUBLISHED" in page.locator(f'[data-suite-card="{new_suite_id}"]').inner_text()
        results["p2_n7_role_before_sod"] = True

        # F032 real extension draft modal (422 without evidence, 403 SECURITY without auth)
        page.select_option("#roleSelect", "EVALUATOR")
        page.click("#tabBtn-f031")
        page.click("#btnOpenF032Draft")
        page.select_option("#f032CatSel", "KNOWLEDGE")
        page.select_option("#f032ActionSel", "PUBLISH_SUPPORTED")
        page.click("#btnConfirmF032")
        assert "422 QUALIFICATION_EVIDENCE_REQUIRED" in page.locator("#modalErrBox").inner_text()
        page.select_option("#f032CatSel", "SECURITY")
        page.click("#btnConfirmF032")
        assert "403 SECURITY_SCOPE_UNAUTHORIZED" in page.locator("#modalErrBox").inner_text()
        page.keyboard.press("Escape")
        results["flow2_f031_f032_real_ui"] = True

        # ======================================================================
        # PART 7: Flow 3 & 4 (F030) — R2-01 append-only runs + PENDING shards, R2-02 ENT dataset/register isolation,
        #         op019 preflight blocks, R1-04 R3 guard, P2-02 trials=120 & +12 attempts, P2-N6 real reconcile modal,
        #         op023 cancel + P2-N1 CANCEL_UNKNOWN disables recovery & pauses polling
        # ======================================================================
        page.click("#tabBtn-f030")
        # P2-02: sum of shard trials strictly equals 120
        shard_sum = page.evaluate("""() => {
          const r = window.__p03Api.getCurrentRun('PRJ-CAR');
          return r.shards.reduce((acc, s) => acc + s.trials, 0);
        }""")
        assert shard_sum == 120 and page.locator("#valPlannedTrials").inner_text().strip() == "120"

        # R2-01: Creating a new run while run_car_20270102_01 is RUNNING MUST NOT overwrite old run & new shards start PENDING!
        page.click("#btnOpenNewRun")
        page.select_option("#selRunModel", "objv_car_v32_int4")  # ACTIVE + MATCHED
        page.select_option("#selRunPurpose", "INDEPENDENT_HOLDOUT")
        page.select_option("#selRunDataset", "ds_car_indep_v4@4")
        page.click("#btnRunPreflight")
        assert not page.locator("#btnFreezeStartRun").is_disabled()
        page.click("#btnFreezeStartRun")
        # New run is selected with PENDING shards (NOT SUCCEEDED!), SSE empty state (P2-R3-01), and R3 blocks completing it
        assert "PENDING" in page.locator("#f030ShardList").inner_text()
        assert "SUCCEEDED" not in page.locator("#f030ShardList").inner_text()
        assert page.locator("#f030SseEmpty").count() == 1, "New run with 0 attempts must show SSE empty state (P2-R3-01)"
        assert "sample_042" not in page.locator("#f030SseViewer").inner_text(), "New run must NOT borrow prior run sample_042!"
        results["p2_r3_01_new_run_sse_empty_state"] = True
        r3_pending = page.evaluate("window.__p03Api.completeRunWithR3Guard()")
        assert r3_pending["status"] == 409 and r3_pending["code"] == "SNAPSHOT_SCORING_INCOMPLETE"
        # Old run run_car_20270102_01 MUST still exist in #f030RunSelect with S2 TIMEOUT and 2 gaps intact!
        run_opts = page.evaluate("Array.from(document.querySelectorAll('#f030RunSelect option')).map(o => o.value)")
        assert "run_car_20270102_01" in run_opts and len(run_opts) == 2
        page.select_option("#f030RunSelect", "run_car_20270102_01")
        assert page.locator("#valRunStatus").inner_text().strip() == "RUNNING"
        assert "TIMEOUT" in page.locator('[data-shard-card="shard_s2"]').inner_text()
        assert "sample_089" in page.locator("#f030GapList").inner_text()
        assert "sample_044" in page.locator("#f030GapList").inner_text()
        results["r2_01_append_only_runs_and_pending_shards"] = True

        # Flow 3: New Run + op019 Preflight (blocks RETIRED 409, BUILD_DIGEST_REQUIRED 422, DATA_LEAKAGE_OVERLAP 422)
        page.click("#btnOpenNewRun")
        page.select_option("#selRunModel", "objv_car_v32")  # Currently RETIRED!
        page.click("#btnRunPreflight")
        assert "409 OBJECT_VERSION_RETIRED" in page.locator("#preflightResultBox").inner_text()
        assert page.locator("#btnFreezeStartRun").is_disabled()

        page.select_option("#selRunModel", "objv_car_draft_url")  # Missing build_sha256!
        page.click("#btnRunPreflight")
        assert "422 BUILD_DIGEST_REQUIRED" in page.locator("#preflightResultBox").inner_text()

        page.select_option("#selRunModel", "objv_car_v32_int4")
        page.select_option("#selRunPurpose", "INDEPENDENT_HOLDOUT")
        page.select_option("#selRunDataset", "ds_car_train_v2")  # Training overlap from model lineage!
        page.click("#btnRunPreflight")
        assert "422 DATA_LEAKAGE_OVERLAP" in page.locator("#preflightResultBox").inner_text()
        page.keyboard.press("Escape")
        results["flow3_f030_op019_preflight_blocks"] = True

        # R2-02 + P2-R3-03: Under PRJ-ENT, New Run & Register Model modals MUST have ZERO ds_car_ or obj_car_,
        #                   manual cross-project ds_car_ in lineage -> 422 CROSS_PROJECT_DATASET_FORBIDDEN,
        #                   ENT dataset passes & ENT overlap blocks 422, P2-R3-04 advances PENDING -> SUCCEEDED -> COMPLETED!
        page.select_option("#projSelect", "PRJ-ENT")
        page.click("#tabBtn-f029")
        page.click("#btnOpenRegisterModel")
        reg_ent_html = page.locator("#writeModal").inner_html()
        assert "obj_car_" not in reg_ent_html and "ds_car_" not in reg_ent_html, "PRJ-ENT register modal leaked CAR IDs!"
        assert page.locator("#regObjId").input_value() == "obj_ent_rag"
        # P2-R3-03: Typing foreign dataset ds_car_train_v2 into ENT lineage -> 422 CROSS_PROJECT_DATASET_FORBIDDEN
        page.fill("#regLineage", "BASE_72B -> ds_car_train_v2")
        page.click("#btnConfirmRegister")
        assert "422 CROSS_PROJECT_DATASET_FORBIDDEN" in page.locator("#modalErrBox").inner_text()
        results["p2_r3_03_lineage_cross_project_dataset_blocked_422"] = True
        page.keyboard.press("Escape")

        page.click("#tabBtn-f030")
        page.click("#btnOpenNewRun")
        run_ent_html = page.locator("#writeModal").inner_html()
        assert "ds_car_" not in run_ent_html and "obj_car_" not in run_ent_html, "PRJ-ENT new run modal leaked CAR datasets/objects!"
        ent_ds_opts = page.evaluate("Array.from(document.querySelectorAll('#selRunDataset option')).map(o => o.value)")
        assert "ds_ent_qa_v3@3" in ent_ds_opts and "ds_ent_train_v1" in ent_ds_opts
        # ENT lineage overlap check
        page.select_option("#selRunModel", "objv_ent_rag_v2")
        page.select_option("#selRunPurpose", "INDEPENDENT_HOLDOUT")
        page.select_option("#selRunDataset", "ds_ent_train_v1")
        page.click("#btnRunPreflight")
        assert "422 DATA_LEAKAGE_OVERLAP" in page.locator("#preflightResultBox").inner_text()
        # ENT valid dataset freeze -> appends new PENDING run -> P2-R3-04 drillRunPendingShards -> COMPLETED!
        page.select_option("#selRunDataset", "ds_ent_qa_v3@3")
        page.click("#btnRunPreflight")
        assert not page.locator("#btnFreezeStartRun").is_disabled()
        page.click("#btnFreezeStartRun")
        assert "PENDING" in page.locator("#f030ShardList").inner_text()
        assert page.locator("#f030SseEmpty").count() == 1
        page.click("#drillRunPendingShards")
        assert "SUCCEEDED" in page.locator("#f030ShardList").inner_text()
        assert page.locator("#valActualAttempts").inner_text().strip() == "120"
        assert "ent_001" in page.locator("#f030SseViewer").inner_text()
        page.click("#drillCompleteRun")
        assert page.locator("#valRunStatus").inner_text().strip() == "COMPLETED"
        results["p2_r3_04_drill_advance_pending_to_completed"] = True
        results["r2_02_ent_zero_car_leak_and_lineage_overlap"] = True

        # Switch back to PRJ-CAR & select run_car_20270102_01
        page.select_option("#projSelect", "PRJ-CAR")
        page.click("#tabBtn-f030")
        page.select_option("#f030RunSelect", "run_car_20270102_01")

        # R1-04: Unresolved TIMEOUT shard S2 + gaps MUST block COMPLETED (409 SNAPSHOT_SCORING_INCOMPLETE)
        r3_block = page.evaluate("window.__p03Api.completeRunWithR3Guard()")
        assert r3_block["status"] == 409 and r3_block["code"] == "SNAPSHOT_SCORING_INCOMPLETE"
        assert page.locator("#valRunStatus").inner_text().strip() == "RUNNING"

        # Wrong answer Q3 recovery via op024 -> 409 QUALITY_ERROR_NOT_RECOVERABLE
        qa_block = page.evaluate("window.__p03Api.submitRecoveryOp024('sample_q3', '5')")
        assert qa_block["status"] == 409 and qa_block["code"] == "QUALITY_ERROR_NOT_RECOVERABLE"

        # Recover S2 via op024 modal (strict expected_version + attempt +12 + sample_089 cleared)
        page.click('[data-act="open-recover"][data-shard="shard_s2"]')
        page.fill("#inpExpectedVer", "05")
        page.click("#btnConfirmRecover")
        assert "422 INVALID_EXPECTED_VERSION" in page.locator("#modalErrBox").inner_text()
        page.fill("#inpExpectedVer", " 5 ")
        page.click("#btnConfirmRecover")
        assert "422 INVALID_EXPECTED_VERSION" in page.locator("#modalErrBox").inner_text()
        page.fill("#inpExpectedVer", "5")
        page.click("#btnConfirmRecover")
        assert "RECOVERY_QUEUED" in page.locator('[data-shard-card="shard_s2"]').inner_text()
        page.click("#drillAdvanceOk")
        assert page.locator("#valPlannedTrials").inner_text().strip() == "120"
        assert page.locator("#valActualAttempts").inner_text().strip() == "132", "Expected attempts=120+12=132"
        assert "sample_089" not in page.locator("#f030GapList").inner_text(), "Recovered shard must clear sample_089"
        results["p2_02_trial_120_attempt_plus_12_and_gap_clear"] = True

        # Cross-task injection zero leakage
        page.click("#drillInjectCrossTask")
        summary_txt = page.locator("#taskSummaryList").inner_text()
        assert "run_foreign_999" not in summary_txt and "无关联 run_id" not in summary_txt

        # P2-N6: Reconcile sample_044 conflict via REAL business entry on the gap row -> now R3 passes -> COMPLETED
        page.click('[data-act="reconcile-conflict"][data-gap="sample_044"]')
        page.wait_for_selector("#writeModal.open")
        page.fill("#inpReconReason", "")
        page.click("#btnConfirmReconcile")
        assert "422 REASON_REQUIRED" in page.locator("#modalErrBox").inner_text()
        page.fill("#inpReconReason", "已协同 P15 核查审计哈希，确认采用权威回执 sha256:bb27")
        page.click("#btnConfirmReconcile")
        assert "sample_044" not in page.locator("#f030GapList").inner_text()
        results["p2_n6_real_conflict_reconcile_modal"] = True

        page.click("#drillCompleteRun")
        assert page.locator("#valRunStatus").inner_text().strip() == "COMPLETED"
        assert page.locator("#pollTimerState").inner_text().strip() == "STOPPED_TERMINAL"
        assert page.locator("#btnOpenCancelRun").is_disabled()
        term_block = page.evaluate("window.__p03Api.submitRecoveryOp024('shard_s2', '7')")
        assert term_block["status"] == 409 and term_block["code"] == "RUN_ALREADY_TERMINAL"
        results["r1_04_r3_guard_and_terminal_lock"] = True

        # Restore objv_car_v32 and test Flow 4 (op023 cancel -> CANCEL_REQUESTED -> UNKNOWN disables recovery & PAUSED_UNKNOWN -> re-cancel -> CANCELLED)
        page.select_option("#roleSelect", "EVALUATION_OWNER")
        page.click("#tabBtn-f029")
        page.click('[data-act="toggle-avail"][data-id="objv_car_v32"]')
        page.fill("#inpExpectedVer", "4")
        page.click("#btnConfirmAvail")

        page.select_option("#roleSelect", "EVALUATOR")
        page.click("#tabBtn-f030")
        # Select the newly appended RUNNING run (index 0) and test op023 cancel -> CANCEL_UNKNOWN -> P2-N1 guards
        first_run_id = page.evaluate("document.querySelector('#f030RunSelect option').value")
        page.select_option("#f030RunSelect", first_run_id)
        assert page.locator("#valRunStatus").inner_text().strip() == "RUNNING"

        page.click("#btnOpenCancelRun")
        page.fill("#inpExpectedVer", "1")
        page.click("#btnConfirmCancelRun")
        assert page.locator("#valRunStatus").inner_text().strip() == "CANCEL_REQUESTED"
        page.click("#drillAdvanceFailUnknown")
        assert page.locator("#valRunStatus").inner_text().strip() == "UNKNOWN"
        assert page.locator("#pollTimerState").inner_text().strip() == "PAUSED_UNKNOWN"
        assert "已释放" not in page.locator("#valRunStatus").inner_text()
        # P2-N1: Direct op024 recovery in CANCEL_UNKNOWN MUST return 409 RUN_CANCEL_IN_PROGRESS_OR_UNKNOWN
        unk_rec = page.evaluate("window.__p03Api.submitRecoveryOp024('shard_s2', '2')")
        assert unk_rec["status"] == 409 and unk_rec["code"] == "RUN_CANCEL_IN_PROGRESS_OR_UNKNOWN"
        # Re-cancel from UNKNOWN -> SUCCEEDED -> CANCELLED (terminal)
        page.click("#btnOpenCancelRun")
        page.fill("#inpExpectedVer", "2")
        page.click("#btnConfirmCancelRun")
        page.click("#drillAdvanceOk")
        assert page.locator("#valRunStatus").inner_text().strip() == "CANCELLED"
        assert page.locator("#pollTimerState").inner_text().strip() == "STOPPED_TERMINAL"
        results["flow4_p2_n1_cancel_unknown_guards_and_cancelled"] = True

        # ======================================================================
        # PART 8: Flow 5 (F033) + R1-07 per-project zero leak + P1-4 op144 closed schema + P2-09 T8 guidance
        # ======================================================================
        page.click("#tabBtn-f033")
        assert "dev_orin_bench_02" in page.locator("#view-f033").inner_html()
        assert "ISO-20270102-02" in page.locator("#view-f033").inner_html()

        # R1-07: Switch PRJ-CAR -> PRJ-ENT: F033 stays visible with ENT comparisons, ZERO CAR device/isolation IDs in DOM!
        page.select_option("#projSelect", "PRJ-ENT")
        page.click("#tabBtn-f033")
        f033_ent_html = page.locator("#view-f033").inner_html()
        assert "EntKnowledge" in f033_ent_html, "PRJ-ENT must still show version comparisons in F033"
        assert "无受控物理设备" in f033_ent_html
        assert "dev_orin_bench_02" not in f033_ent_html and "ISO-20270102-02" not in f033_ent_html, "Cross-project CAR device leaked into PRJ-ENT!"
        results["r1_07_per_project_f033_zero_dom_leak"] = True

        # Switch back to PRJ-CAR for Flow 5 real comparison modal (R2-03 full coverage!) + op144 closed schema
        page.select_option("#projSelect", "PRJ-CAR")
        page.click("#tabBtn-f033")
        page.click("#btnOpenNewCompare")
        # R2-03: Baseline MUST default to "" ("无合格基准版本") and collection_mode MUST be readonly!
        assert page.locator("#cmpBaseSel").input_value() == "", "Baseline dropdown must default to empty!"
        assert page.evaluate("document.getElementById('cmpModeReadonly').readOnly === true"), "collection_mode must be readonly!"

        # SFT_GAIN with no baseline -> 422 BASELINE_REQUIRED_FOR_GAIN_CLAIM
        page.select_option("#cmpTypeSel", "SFT_GAIN")
        page.select_option("#cmpCandSel", "objv_car_v32_int4")
        page.click("#btnConfirmCompare")
        assert "422 BASELINE_REQUIRED_FOR_GAIN_CLAIM" in page.locator("#modalErrBox").inner_text()

        # P2-R3-02: QUANT_COMPARE with no baseline -> 422 BASELINE_REQUIRED_FOR_QUANT_COMPARE (never FULL!)
        page.select_option("#cmpTypeSel", "QUANT_COMPARE")
        page.select_option("#cmpBaseSel", "")
        page.select_option("#cmpCandSel", "objv_car_v32_int4")
        page.click("#btnConfirmCompare")
        assert "422 BASELINE_REQUIRED_FOR_QUANT_COMPARE" in page.locator("#modalErrBox").inner_text()
        results["p2_r3_02_quant_requires_baseline_and_single_version_not_full"] = True

        # R2-03: Baseline == Candidate -> 422 IDENTICAL_BASELINE_AND_CANDIDATE
        page.select_option("#cmpBaseSel", "objv_car_v32")
        page.select_option("#cmpCandSel", "objv_car_v32")
        page.click("#btnConfirmCompare")
        assert "422 IDENTICAL_BASELINE_AND_CANDIDATE" in page.locator("#modalErrBox").inner_text()

        # R2-03: SFT_GAIN with unapproved blackbox baseline -> 403 VENDOR_EGRESS_DENIED; missing-digest candidate -> 422 BUILD_DIGEST_REQUIRED
        page.select_option("#cmpBaseSel", "objv_ext_unapproved")
        page.select_option("#cmpCandSel", "objv_car_v32")
        page.click("#btnConfirmCompare")
        assert "403 VENDOR_EGRESS_DENIED" in page.locator("#modalErrBox").inner_text()

        page.select_option("#cmpBaseSel", "objv_car_v32")
        page.select_option("#cmpCandSel", "objv_car_draft_url")
        page.click("#btnConfirmCompare")
        assert "422 BUILD_DIGEST_REQUIRED" in page.locator("#modalErrBox").inner_text()

        # R2-03: EDGE_REAL_DEVICE rejects SIMULATION (422), OFFLINE (422), BENCH (422), and missing window (409)!
        page.select_option("#cmpTypeSel", "EDGE_REAL_DEVICE")
        page.select_option("#cmpBaseSel", "objv_car_v32")
        page.select_option("#cmpCandSel", "objv_ext_unapproved")  # SIMULATION
        assert page.locator("#cmpModeReadonly").input_value() == "SIMULATION"
        page.click("#btnConfirmCompare")
        assert "422 SIMULATION_CANNOT_SUBSTITUTE_DEVICE" in page.locator("#modalErrBox").inner_text()

        page.select_option("#cmpCandSel", "objv_car_offline_eval")  # OFFLINE
        assert page.locator("#cmpModeReadonly").input_value() == "OFFLINE"
        page.click("#btnConfirmCompare")
        assert "422 OFFLINE_CANNOT_SUBSTITUTE_DEVICE" in page.locator("#modalErrBox").inner_text()

        page.select_option("#cmpCandSel", "objv_car_v32_sft")  # BENCH
        assert page.locator("#cmpModeReadonly").input_value() == "BENCH"
        page.click("#btnConfirmCompare")
        assert "422 BENCH_CANNOT_SUBSTITUTE_REAL_DEVICE" in page.locator("#modalErrBox").inner_text()

        page.select_option("#cmpCandSel", "objv_car_v32_int4")  # REAL_DEVICE
        assert page.locator("#cmpModeReadonly").input_value() == "REAL_DEVICE"
        page.select_option("#cmpWinSel", "")
        page.click("#btnConfirmCompare")
        assert "409 DEVICE_WINDOW_UNAVAILABLE" in page.locator("#modalErrBox").inner_text()

        # Valid REAL_DEVICE comparison with NO baseline -> honest SINGLE_VERSION label (NEVER FULL!)
        page.select_option("#cmpBaseSel", "")
        page.select_option("#cmpWinSel", "WIN-ORIN-20270102")
        page.click("#btnConfirmCompare")
        first_cmp_txt = page.locator("#f033CompareList .record-card").first.inner_text()
        assert "单版本实机效果评估（无对照基准）" in first_cmp_txt and "FULL 完全可比" not in first_cmp_txt

        # Valid REAL_DEVICE two-version comparison saves cleanly (with approved window), and PARTIAL still works!
        page.click("#btnOpenNewCompare")
        page.select_option("#cmpTypeSel", "EDGE_REAL_DEVICE")
        page.select_option("#cmpBaseSel", "objv_car_v32")
        page.select_option("#cmpCandSel", "objv_car_v32_int4")
        page.select_option("#cmpWinSel", "WIN-ORIN-20270102")
        page.click("#btnConfirmCompare")
        assert "objv_car_v32 vs objv_car_v32_int4（EDGE_REAL_DEVICE）" in page.locator("#f033CompareList").inner_text()

        page.click("#btnOpenNewCompare")
        page.select_option("#cmpTypeSel", "QUANT_COMPARE")
        page.select_option("#cmpBaseSel", "objv_car_v32")
        page.select_option("#cmpCandSel", "objv_car_v32_int4")
        page.check("#chkHwChanged")
        page.click("#btnConfirmCompare")
        assert "PARTIAL" in page.locator("#f033CompareList").inner_text()
        results["r2_03_f033_strict_compare_guards"] = True

        # TECHNICAL op144 closed schema: empty reason 422, bad CAS 422, blank/old evidence 422 EVIDENCE_NOT_RELATED, valid -> RESOLVED + T8 guidance
        page.select_option("#roleSelect", "TECHNICAL")
        page.click("#tabBtn-f033")
        page.click("#drillInjectBadEvidence")
        page.click("#btnOpenIsoResolve")
        page.wait_for_selector("#writeModal.open")

        page.fill("#inpIsoReason", "")
        page.click("#btnConfirmIsoResolve")
        assert "422 REASON_REQUIRED" in page.locator("#modalErrBox").inner_text()

        page.fill("#inpIsoReason", "已核查复位证据")
        page.fill("#inpExpectedVer", "03")
        page.click("#btnConfirmIsoResolve")
        assert "422 INVALID_EXPECTED_VERSION" in page.locator("#modalErrBox").inner_text()

        page.fill("#inpExpectedVer", "3")
        page.select_option("#selIsoEv", "ev_injected_blank")
        page.click("#btnConfirmIsoResolve")
        assert "422 EVIDENCE_NOT_RELATED" in page.locator("#modalErrBox").inner_text()

        page.select_option("#selIsoEv", "ev_reset_old_001")
        page.click("#btnConfirmIsoResolve")
        assert "422 EVIDENCE_NOT_RELATED" in page.locator("#modalErrBox").inner_text()

        page.select_option("#selIsoEv", "ev_reset_t8_009")
        page.click("#btnConfirmIsoResolve")
        assert not page.locator("#writeModal").evaluate("el => el.classList.contains('open')")
        assert "RESOLVED" in page.locator("#f033DevicePanel").inner_text()
        assert page.locator("#valEdgeState").inner_text().strip() == "QUARANTINED"
        assert "P14-2 T8 独立复位核验解锁" in page.locator("#t8UnlockGuidance").inner_text()
        results["p1_4_p2_09_op144_evidence_not_related_and_t8_guidance"] = True

        # ======================================================================
        # PART 9: P2-01 (503 Fail-Closed across ALL writes) + P2-07 (replaceState Back not trapped)
        # ======================================================================
        page.select_option("#roleSelect", "EVALUATOR")
        page.click("#drillReset")
        page.click("#drillToggle503")
        assert page.locator("#pollTimerState").inner_text().strip() == "PAUSED_503"
        sync_before = page.locator("#lastSyncVal").inner_text().strip()
        page.click("#tabBtn-f030")
        page.click("#btnManualPoll")
        assert page.locator("#lastSyncVal").inner_text().strip() == sync_before

        # Verify writes across ALL 4 tabs reject with 503
        # Tab 1 F029: param save
        page.click("#tabBtn-f029")
        page.click("#btnOpenParamConfig")
        page.click("#btnSaveParams")
        assert "503 DEPENDENCY_UNAVAILABLE" in page.locator("#modalErrBox").inner_text()
        page.keyboard.press("Escape")
        # Tab 2 F031: fixture run
        page.click("#tabBtn-f031")
        page.click('[data-act="run-fixture"][data-id="suite_car_qa_v1"]')
        assert "503 DEPENDENCY_UNAVAILABLE" in page.locator("#toastWrap").inner_text()
        # Tab 3 F030: recover
        page.click("#tabBtn-f030")
        r503 = page.evaluate("window.__p03Api.submitRecoveryOp024('shard_s2', '5')")
        assert r503["status"] == 503
        # Tab 4 F033: compare save
        page.click("#tabBtn-f033")
        page.click("#btnOpenNewCompare")
        page.click("#btnConfirmCompare")
        assert "503 DEPENDENCY_UNAVAILABLE" in page.locator("#modalErrBox").inner_text()
        page.keyboard.press("Escape")
        page.click("#drillToggle503")
        results["p2_01_503_blocks_all_writes_4tabs"] = True

        # P2-07: Hash redirect uses history.replaceState so browser Back is not trapped
        page.click("#tabBtn-f030")
        assert "#tab=f030" in page.url
        page.evaluate("window.location.hash = '#tab=invalid_route_probe'")
        page.wait_for_function("window.location.hash === '#tab=f029'", timeout=3000)
        page.go_back()
        page.wait_for_function("window.location.hash === '#tab=f030'", timeout=3000)
        results["p2_07_hash_replaceState_back_not_trapped"] = True

        # ======================================================================
        # PART 10: Dual-Baseline Sync — Overall V1.4-R1 UI/UX Shell & R4-01~03 Cross-Page Role/Project Guardrails
        # ======================================================================
        shell_v14_url = (ROOT / "dist/aiev94-v1.4/index.html").as_uri()
        page.set_viewport_size({"width": 1280, "height": 900})

        # R4-02: Cold-open #/models lands on P03-UI-01 without INVALID_ROUTE error
        page.goto(f"{shell_v14_url}#/models", wait_until="load")
        page.wait_for_selector("#p03-v11-overview-banner", timeout=5000)
        assert "深链地址无效" not in page.locator("body").inner_text(), "#/models must not show INVALID_ROUTE"
        results["r4_02_cold_open_models_route"] = True

        # Check all 6 pages (P03-UI-01..06) & R4-03 P03-UI-06 direct F033 button & R5 PRD link context propagation under biz_owner -> BUSINESS/PRJ-ENT
        page.select_option("#role-select", "biz_owner")
        expected_pages = [
            ("P03-UI-01", "p03-v11-overview-banner", [
                "../p03-v1.0/index.html?role=BUSINESS&project=PRJ-ENT#tab=f030",
                "../p03-v1.0/prd-v1.0.html?role=BUSINESS&project=PRJ-ENT",
            ]),
            ("P03-UI-02", "p03-v11-onboarding-banner", [
                "../p03-v1.0/index.html?role=BUSINESS&project=PRJ-ENT#tab=f029",
                "../p03-v1.0/prd-v1.0.html?role=BUSINESS&project=PRJ-ENT#sec-4-1",
            ]),
            ("P03-UI-03", "p03-v11-suite-banner", [
                "../p03-v1.0/index.html?role=BUSINESS&project=PRJ-ENT#tab=f031",
                "../p03-v1.0/index.html?role=BUSINESS&project=PRJ-ENT#tab=f030",
            ]),
            ("P03-UI-04", "p03-v11-quant-banner", [
                "../p03-v1.0/index.html?role=BUSINESS&project=PRJ-ENT#tab=f033",
                "../p03-v1.0/prd-v1.0.html?role=BUSINESS&project=PRJ-ENT#sec-4-4",
            ]),
            ("P03-UI-05", "p03-v11-edge-banner", [
                "../p03-v1.0/index.html?role=BUSINESS&project=PRJ-ENT#tab=f033",
                "../p03-v1.0/prd-v1.0.html?role=BUSINESS&project=PRJ-ENT#sec-4-4",
            ]),
            ("P03-UI-06", "p03-v11-handoff-banner", [
                "../p03-v1.0/index.html?role=BUSINESS&project=PRJ-ENT#tab=f030",
                "../p03-v1.0/index.html?role=BUSINESS&project=PRJ-ENT#tab=f033",
                "../p03-v1.0/prd-v1.0.html?role=BUSINESS&project=PRJ-ENT#sec-4-6",
            ]),
        ]
        for page_id, banner_id, want_hrefs in expected_pages:
            page.goto(f"{shell_v14_url}#/quality/specialists/{page_id}", wait_until="load")
            page.select_option("#role-select", "biz_owner")
            page.wait_for_selector(f"#{banner_id}", timeout=5000)
            hrefs = page.locator(f"#{banner_id} a").evaluate_all("els => els.map(e => e.getAttribute('href'))")
            for wh in want_hrefs:
                assert wh in hrefs, f"{page_id} missing expected href {wh}; got {hrefs}"
            check_overflow(page, f"shell#{page_id}@1280px")
        results["r4_03_ui06_direct_f033_and_6pages_wired"] = True

        # R4-01a: Follow biz_owner link -> BUSINESS + PRJ-ENT, cannot create run, zero PRJ-CAR runs
        page.goto(f"{PROTO_URL}?role=BUSINESS&project=PRJ-ENT#tab=f030", wait_until="load")
        assert page.locator("#roleSelect").input_value() == "BUSINESS"
        assert page.locator("#projSelect").input_value() == "PRJ-ENT"
        assert not page.locator("#btnOpenNewRun").is_visible(), "BUSINESS must not see New Run button"
        assert "run_car_" not in page.locator("main").inner_text(), "PRJ-ENT must not show PRJ-CAR runs"

        # R4-01b: Unmapped role (e.g. qa_auditor/unknown) -> fail-closed READONLY_MEMBER, cannot create run
        page.goto(f"{PROTO_URL}?role=unknown_unmapped_role&project=PRJ-CAR#tab=f030", wait_until="load")
        assert page.locator("#roleSelect").input_value() == "READONLY_MEMBER"
        assert not page.locator("#btnOpenNewRun").is_visible(), "READONLY_MEMBER must not see New Run button"

        # R4-01c: qa_auditor in shell maps to READONLY_MEMBER
        page.goto(f"{shell_v14_url}#/quality/specialists/P03-UI-01", wait_until="load")
        page.select_option("#role-select", "qa_auditor")
        qa_href = page.locator("#p03-v11-overview-banner a").first.get_attribute("href")
        assert "role=READONLY_MEMBER" in qa_href, f"qa_auditor must map to READONLY_MEMBER, got {qa_href}"

        # R4-01d: EVALUATOR + PRJ-ENT can preflight & start ENT run with zero CAR runs, and reload preserves BUSINESS/PRJ-ENT
        page.goto(f"{PROTO_URL}?role=EVALUATOR&project=PRJ-ENT#tab=f030", wait_until="load")
        assert page.locator("#roleSelect").input_value() == "EVALUATOR"
        assert page.locator("#projSelect").input_value() == "PRJ-ENT"
        assert "run_car_" not in page.locator("main").inner_text()
        page.click("#btnOpenNewRun")
        page.click("#btnRunPreflight")
        page.click("#btnFreezeStartRun")
        assert "run_prj_ent_" in page.locator("#f030RunSelect").inner_text()
        page.select_option("#roleSelect", "BUSINESS")
        page.reload(wait_until="load")
        assert page.locator("#roleSelect").input_value() == "BUSINESS", "Reload must preserve BUSINESS role"
        assert page.locator("#projSelect").input_value() == "PRJ-ENT", "Reload must preserve PRJ-ENT project"
        assert not page.locator("#btnOpenNewRun").is_visible()
        results["r4_01_cross_page_role_project_and_reload"] = True

        # R5-Path1: Round-trip via prd-v1.0.html preserves BUSINESS/PRJ-ENT & READONLY_MEMBER/PRJ-CAR (and bare PRD fails closed)
        assert page.locator("#topPrdLink").get_attribute("href") == "./prd-v1.0.html?role=BUSINESS&project=PRJ-ENT"
        page.click("#topPrdLink")
        page.wait_for_load_state("load")
        assert page.locator(".proto-link-btn").get_attribute("href") == "./index.html?role=BUSINESS&project=PRJ-ENT"
        page.click(".proto-link-btn")
        page.wait_for_load_state("load")
        assert page.locator("#roleSelect").input_value() == "BUSINESS"
        assert page.locator("#projSelect").input_value() == "PRJ-ENT"
        page.click("#tabBtn-f030")
        assert not page.locator("#btnOpenNewRun").is_visible()
        assert "run_car_" not in page.locator("main").inner_text()

        # Bare prd-v1.0.html without params -> back-to-prototype link fails closed to READONLY_MEMBER/PRJ-CAR
        page.goto(PRD_URL, wait_until="load")
        assert page.locator(".proto-link-btn").get_attribute("href") == "./index.html?role=READONLY_MEMBER&project=PRJ-CAR"
        page.click(".proto-link-btn")
        page.wait_for_load_state("load")
        assert page.locator("#roleSelect").input_value() == "READONLY_MEMBER"
        page.click("#tabBtn-f030")
        assert not page.locator("#btnOpenNewRun").is_visible()
        results["r5_path1_prd_roundtrip_and_bare_prd_fail_closed"] = True

        # R5-Path2: Browser Back + Reload after downgrading EVALUATOR -> BUSINESS MUST NOT resurrect EVALUATOR!
        page.goto(f"{PROTO_URL}?role=EVALUATOR&project=PRJ-ENT#tab=f030", wait_until="load")
        page.click("#tabBtn-f029")
        assert "#tab=f029" in page.url
        page.select_option("#roleSelect", "BUSINESS")
        page.select_option("#projSelect", "PRJ-CAR")
        page.go_back()
        page.wait_for_function("window.location.hash === '#tab=f030'", timeout=3000)
        assert "role=BUSINESS" in page.url and "project=PRJ-CAR" in page.url, f"Back resurrected stale query: {page.url}"
        page.reload(wait_until="load")
        assert page.locator("#roleSelect").input_value() == "BUSINESS", "Back+Reload resurrected EVALUATOR!"
        assert page.locator("#projSelect").input_value() == "PRJ-CAR", "Back+Reload resurrected PRJ-ENT!"
        assert not page.locator("#btnOpenNewRun").is_visible()
        page.go_forward()
        page.wait_for_function("window.location.hash === '#tab=f029'", timeout=3000)
        assert "role=BUSINESS" in page.url and "project=PRJ-CAR" in page.url
        results["r5_path2_back_reload_no_role_resurrection"] = True

        # R5-Path3: Missing, empty, or partial query params MUST Fail-Closed to READONLY_MEMBER!
        incomplete_urls = [
            f"{PROTO_URL}?role=&project=PRJ-ENT#tab=f030",
            f"{PROTO_URL}?project=PRJ-ENT#tab=f030",
            f"{PROTO_URL}?role=EVALUATOR&project=#tab=f030",
            f"{PROTO_URL}?role=EVALUATOR#tab=f030",
            f"{PROTO_URL}#tab=f030",
            PROTO_URL,
        ]
        for u in incomplete_urls:
            page.goto(u, wait_until="load")
            assert page.locator("#roleSelect").input_value() == "READONLY_MEMBER", f"URL {u} failed to Fail-Closed to READONLY_MEMBER!"
            page.click("#tabBtn-f030")
            assert not page.locator("#btnOpenNewRun").is_visible(), f"URL {u} exposed New Run button!"
        results["r5_path3_incomplete_params_fail_closed"] = True
        results["dual_baseline_overall_uiux_6pages_wired"] = True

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
