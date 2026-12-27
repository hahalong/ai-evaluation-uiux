#!/usr/bin/env python3
"""Headless Chromium E2E verification for AIEV-208 Priority 1-4 UI/UX sync."""
import os
import sys
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
INDEX_URL = (ROOT / "dist/index.html").as_uri()
PRD_URL = (ROOT / "dist/p02-bl-1.1/prd-r4.1.html").as_uri()

def run():
    chrome_path = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    launch_kwargs = {"headless": True}
    if os.path.exists(chrome_path):
        launch_kwargs["executable_path"] = chrome_path

    passed = 0
    def check(cond, label):
        nonlocal passed
        if not cond:
            raise AssertionError(f"FAIL: {label}")
        passed += 1
        print(f"PASS: {label}")

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)
        for vp in [(1440, 900), (1280, 800)]:
            ctx = browser.new_context(viewport={"width": vp[0], "height": vp[1]})
            page = ctx.new_page()
            console_errs, page_errs = [], []
            page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errs.append(str(e)))

            page.goto(INDEX_URL, wait_until="load")
            page.wait_for_selector("#main-content")

            # Priority 4: Reference Dicts under 数据与参考 + JSON/YAML upload + P06-UI-01 binding
            page.click('[data-nav-mod="assets"]')
            page.click('[data-asset-cat="data"]')
            page.click('[data-asset-sub="ref_dicts"]')
            check(page.locator("#ref-dicts-card").is_visible(), f"[{vp[0]}] P4 ref_dicts sub-tab visible")
            check("COVESA VSS v6.1" in page.locator("#ref-dicts-card").inner_text(), f"[{vp[0]}] P4 VSS v6.1 seed present")
            page.click("#btn-upload-ref-dict")
            page.fill("#rd-name", "金融口径白名单")
            page.fill("#rd-ver", "v1.0")
            page.select_option("#rd-lic", "Apache-2.0")
            page.fill("#rd-body", '{"rules":["no_realtime"]}')
            page.click("#review-submit")
            check("NOTICE_FILE_REQUIRED" in page.locator("#review-warning").inner_text(), f"[{vp[0]}] P4 missing NOTICE blocked 422")
            check(page.locator("#rd-lic").input_value() == "Apache-2.0", f"[{vp[0]}] P4 license value preserved on 422")
            page.fill("#rd-notice", "NOTICE-Apache-2.0.txt")
            page.click("#review-submit")
            check("金融口径白名单" in page.locator("#ref-dicts-card").inner_text(), f"[{vp[0]}] P4 valid JSON dict published")

            # Check P06-UI-01 exact version dropdown
            page.click('[data-asset-cat="scoring"]')
            page.click('[data-asset-sub="scorers"]')
            sel = page.locator("[data-scorer-ref-dict]").first
            check(sel.is_visible(), f"[{vp[0]}] P4 scorer exact-version reference dict dropdown visible")
            opts_text = sel.inner_text()
            check("COVESA VSS v6.1" in opts_text and "金融口径白名单" in opts_text, f"[{vp[0]}] P4 published active dicts listed")

            # Priority 2: FE03 SELF_HOSTED ARTIFACT_BUNDLE_MANIFEST validation & secret rejection
            page.click('[data-asset-cat="objects"]')
            page.click("#btn-add-object")
            check(not page.locator("#obj-access-details").evaluate("e => e.open"), f"[{vp[0]}] P2 access details collapsed by default (A-04)")
            page.fill("#objectName", "RAGFlow 外部栈")
            page.fill("#sw", "v1.1.0")
            page.click("#obj-access-details summary")
            page.select_option("#obj-proof-mode", "ARTIFACT_BUNDLE_MANIFEST")
            check(page.locator("#obj-manifest-wrap").is_visible(), f"[{vp[0]}] P2 manifest textarea visible")
            page.fill("#obj-manifest-json", '{"API_KEY":"leak","containers":[]}')
            page.click("#review-submit")
            check("INVALID_BUNDLE_MANIFEST" in page.locator("#review-warning").inner_text(), f"[{vp[0]}] P2 secret key rejected 422")
            valid_manifest = '{"schema_version":"1.0","compose_file_sha256":"sha256:' + 'a'*64 + '","containers":[{"service_name":"ragflow-server","image_ref":"infiniflow/ragflow:v1.1.0","repo_digest":"sha256:' + 'b'*64 + '"}]}'
            page.fill("#obj-manifest-json", valid_manifest)
            page.click("#review-submit")
            check("RAGFlow 外部栈" in page.locator("#main-content").inner_text(), f"[{vp[0]}] P2 valid multi-container object saved")

            # Priority 1 & Priority 3: Wizard Step 1 companion env + offline auto-hide + Step 2 no-GT & non-commercial guardrails
            page.click('[data-nav-mod="eval"]')
            page.click("#btn-new-formal")
            check(page.locator("#wiz-companion-env-box").is_visible(), f"[{vp[0]}] P1 companion env box visible on online mode")
            check(not page.locator("#wiz-companion-env-box").evaluate("e => e.open"), f"[{vp[0]}] P1 companion env collapsed by default")
            page.click("#wiz-companion-env-box summary")
            page.check("#wiz-companion-toggle")
            page.select_option("#wiz-companion-select", "CENV-CAR-SIM")
            check(page.locator("#wiz-companion-select").input_value() == "CENV-CAR-SIM", f"[{vp[0]}] P1 companion env bound")
            # Switch to offline -> confirm modal -> auto-hidden
            page.locator('[data-path-card]').nth(1).click()
            if page.locator("#m-path-confirm").is_visible():
                page.click("#m-path-confirm")
            check(page.locator("#wiz-companion-env-box").count() == 0, f"[{vp[0]}] P1 companion env auto-hidden on offline mode")
            page.locator('[data-path-card]').nth(0).click()
            if page.locator("#m-path-confirm").is_visible():
                page.click("#m-path-confirm")

            # Step 2: non-commercial disabled + no-GT guardrail banner
            page.click("#btn-manual-assemble")
            nc_disabled = page.locator('#wiz-dataset option[value="DS-FIN-NC-MINI"]').evaluate("o => o.disabled")
            check(nc_disabled, f"[{vp[0]}] P3 non-commercial dataset disabled in commercial project")
            page.select_option("#wiz-dataset", "DS-WILDCHAT-MINI")
            check(page.locator("#wiz-no-gt-guardrail").is_visible(), f"[{vp[0]}] P3 WildChat-1M no-ground-truth guardrail banner visible")

            # Priority 1: P04-UI-07 companion env reset card
            page.click("#btn-back-task-list")
            if page.locator("#discard").is_visible():
                page.click("#discard")
            page.click('[data-eval-tab="runs"]')
            page.click('[data-runs-sub="cleanup"]')
            check(page.locator("#p04-companion-reset-card").is_visible(), f"[{vp[0]}] P1 P04-UI-07 companion reset card visible")

            overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            check(not overflow, f"[{vp[0]}] 0 horizontal overflow")
            check(len(console_errs) == 0, f"[{vp[0]}] 0 console errors: {console_errs}")
            check(len(page_errs) == 0, f"[{vp[0]}] 0 page errors: {page_errs}")
            ctx.close()

        # Verify updated P02 R4.1 HTML renders cleanly at 1440px
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        c_err, p_err = [], []
        page.on("console", lambda m: c_err.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: p_err.append(str(e)))
        page.goto(PRD_URL, wait_until="load")
        body = page.locator("body").inner_text()
        check("ARTIFACT_BUNDLE_MANIFEST" in body and "COMPANION_ENV_REQUIRED" in body and "reference_dict" in body, "[prd-r4.1.html] AIEV-208 Priority 1-4 sections rendered")
        check(page.locator('figure.diagram-card').count() == 11, "[prd-r4.1.html] 11 diagram cards intact")
        check(len(c_err) == 0 and len(p_err) == 0, f"[prd-r4.1.html] 0 console/page errors")
        ctx.close()
        browser.close()

    print(f"ALL_PASSED: {passed} checks passed (0 failed)")

if __name__ == "__main__":
    run()
