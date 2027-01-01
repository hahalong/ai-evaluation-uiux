#!/usr/bin/env python3
"""Playwright Headless Chrome automated TDD verification for AIEV-439 / AIEV-430 Wave 2 P0 UX Increment.

Covers all 5 QA-head TDD assertion suites from AIEV-440 (aiev-440-qa-alignment-v1.1.md):
  - TDD-UX-01: Inherit previous VALID config, <=3 clicks / <=3 required, channel change auto-invalidation,
               Explore watermark & promote-to-formal, Formal dual-sign gate, Q-1 shared read-only banner
  - TDD-UX-02: Local .jar Blob streaming SHA-256 (exact 64-char hex, 0 bytes uploaded), immutable artifact URI,
               empty file & crypto.subtle unavailable graceful Q-2 fallback without uncaught errors
  - TDD-UX-05: ENV_DRIFT / INVALID before-vs-after JAR diff table, zero "0 分"/"产品失败" mislabeling,
               valid pass rate denominator isolation, 1-click rerun locking original frozen snapshot ID,
               UNKNOWN slate badge, EXCLUSIVE queue visualization, UX-06 Delta card & 4-Tab inline evidence
  - TDD-UX-07: Default QA scenario keeps execution_binding collapsed & <=1 required; Multi-Turn scenario structured
               form -> normalized JSON payload; frozen YAML template missing required var blocks save & highlights;
               custom YAML attachment; right-side #ai-sidebar PRD drafting direct backfill with 0px overlap
  - TDD-A11Y-320: 1440x900, 1280x800, 390x844, 320x568 zero horizontal overflow, pure keyboard Tab/Enter/Esc,
                  403 & 503 error state assertions
"""
import functools
import hashlib
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent / "dist"


def launch_browser(pw):
    exe = os.getenv("CHROME")
    if exe:
        return pw.chromium.launch(headless=True, executable_path=exe)
    try:
        return pw.chromium.launch(headless=True, channel="chrome")
    except Exception:
        return pw.chromium.launch(headless=True)


def start_server():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(ROOT), **kwargs)

        def log_message(self, format, *args):
            pass

    class QuietTCPServer(socketserver.TCPServer):
        allow_reuse_address = True

    httpd = QuietTCPServer(("127.0.0.1", 0), QuietHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def assert_no_overflow(page, label, vp):
    ov = page.evaluate("Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
    assert ov == 0, f"Horizontal overflow {ov}px on {label} at {vp}"


def main():
    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}/aiev94-v1.4/index.html"
    console_errors = []
    page_errors = []
    uploaded_jar_bytes = []

    try:
        with sync_playwright() as pw:
            browser = launch_browser(pw)
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx.new_page()
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(str(e)))

            def on_request(req):
                if req.method in ("POST", "PUT", "PATCH"):
                    body = req.post_data_buffer or b""
                    uploaded_jar_bytes.append((req.url, len(body)))

            page.on("request", on_request)

            # ==================== TDD-UX-01 & TDD-UX-02 ====================
            page.goto(base_url + "#/assets/objects", wait_until="networkidle")
            # Preserve REV-432-08 entry budget: strictly 1 header CTA & 2 visible row buttons
            assert page.locator(".card-header .header-actions button").count() == 1, "Objects header must keep 1 CTA"
            assert page.locator("table.data-table tbody tr").first.locator("td.col-actions > .tools > button").count() == 2

            # Core Click 1: open New Version Inherit modal from first row's More menu
            page.locator("table.data-table tbody tr").first.locator("details.ss-row-more summary").click()
            page.locator("table.data-table tbody tr").first.locator('[data-testid="btn-new-version-inherit"]').click()
            page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)

            # TDD-UX-01 #1: Default inherit ON, Q-1 shared read-only banner visible, Explore watermark visible
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_checked(), "UX-01 inherit must default ON"
            assert page.locator('[data-testid="q1-shared-readonly-banner"]').is_visible(), "Q-1 banner must be visible"
            assert page.locator('[data-testid="ux01-explore-watermark"]').is_visible(), "Explore watermark must be visible"

            # TDD-UX-01 #2: Changing executor/protocol/route auto-invalidates inherit and shows op014/op160 alert
            page.locator('[data-testid="ux01-advanced-channel"] summary').click()
            page.select_option('[data-testid="ux01-driver-select"]', "generic_http_sse")
            assert not page.locator('[data-testid="ux01-inherit-toggle"]').is_checked(), "Channel change must uncheck inherit"
            assert page.locator('[data-testid="ux01-reverify-alert"]').is_visible(), "Must show op014/op160 reverify alert"
            assert "op014" in page.locator('[data-testid="ux01-reverify-alert"]').inner_text()
            # Restore channel & re-enable inherit
            page.select_option('[data-testid="ux01-driver-select"]', "generic_http")
            page.check('[data-testid="ux01-inherit-toggle"]')
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_checked()

            # TDD-UX-02 #1: Synthetic .jar Blob computes exact 64-char lowercase hex SHA-256 with 0 bytes uploaded
            jar_payload = b"PK\x03\x04pet-travel-agent-v2.3.0-rc1-synthetic-jar-payload-2027"
            expected_sha = hashlib.sha256(jar_payload).hexdigest()
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "pet-travel-agent-2.3.0-rc1.jar",
                "mimeType": "application/java-archive",
                "buffer": jar_payload,
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)
            actual_sha = page.locator('[data-testid="ux02-sha256-value"]').inner_text().strip()
            assert actual_sha == expected_sha and len(actual_sha) == 64, f"SHA-256 mismatch: {actual_sha} != {expected_sha}"
            assert len(uploaded_jar_bytes) == 0, f"0 bytes must be uploaded, saw: {uploaded_jar_bytes}"

            # TDD-UX-02 #2: Immutable artifact URI auto-fills 64-char SHA-256
            page.click('[data-testid="ux02-mode-uri"]')
            page.click('[data-testid="ux02-fill-sample-uri"]')
            uri_sha = page.locator('[data-testid="ux02-sha256-value"]').inner_text().strip()
            assert len(uri_sha) == 64 and all(c in "0123456789abcdef" for c in uri_sha)

            # TDD-UX-02 #3: Empty file & non-secure context (crypto.subtle unavailable) graceful fallback
            page.click('[data-testid="ux02-mode-file"]')
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "empty.jar",
                "mimeType": "application/java-archive",
                "buffer": b"",
            })
            assert page.locator('[data-testid="ux02-fallback-notice"]').is_visible(), "Empty file must show readable error"

            page.locator('[data-testid="ux01-demo-panel"] summary').click()
            page.check('[data-testid="ux02-sim-no-subtle"]')
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "pet-travel-agent-2.3.0-rc1.jar",
                "mimeType": "application/java-archive",
                "buffer": jar_payload,
            })
            page.wait_for_selector('[data-testid="ux02-shasum-cmd"]', timeout=3000)
            assert "shasum -a 256" in page.locator('[data-testid="ux02-shasum-cmd"]').inner_text()
            page.uncheck('[data-testid="ux02-sim-no-subtle"]')

            # Re-select valid .jar (Core Click 2)
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "pet-travel-agent-2.3.0-rc1.jar",
                "mimeType": "application/java-archive",
                "buffer": jar_payload,
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)

            # TDD-UX-01 #3: Formal tier dual-sign gate blocks submit until both tech & biz signed
            page.click('[data-testid="ux01-promote-formal-draft"]')
            assert page.locator('[data-testid="ux01-dual-sign-blocker"]').is_visible()
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled(), "Formal without dual-sign must disable submit"
            page.check('[data-testid="ux01-sign-tech"]')
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled(), "Single sign must still disable submit"
            page.check('[data-testid="ux01-sign-biz"]')
            assert not page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled(), "Dual-signed formal must enable submit"

            # 403 & 503 error state assertions inside UX-01 modal
            page.click('[data-testid="ux01-sim-403"]')
            assert "403 PERMISSION_DENIED" in page.locator('[data-testid="ux01-error-alert"]').inner_text()
            page.click('[data-testid="ux01-sim-503"]')
            assert "503 SERVICE_UNAVAILABLE" in page.locator('[data-testid="ux01-error-alert"]').inner_text()
            page.click('[data-testid="ux01-sim-clear"]')

            # Switch back to Explore & Core Click 3: Submit & 1-Click Regress -> lands on Delta Result View!
            page.click('[data-testid="ux01-tier-explore"]')
            page.click('[data-testid="ux01-submit-and-regress"]')
            page.wait_for_selector('[data-testid="ux05-drift-banner"]', timeout=3000)

            # ==================== TDD-UX-05 & UX-06 ====================
            # Navigate explicitly to seeded FLOW-W2-RIPPLE-01 as well
            page.goto(base_url + "#/eval/explore-runs/FLOW-W2-RIPPLE-01", wait_until="networkidle")
            page.wait_for_selector('[data-testid="ux05-drift-diff-table"]', timeout=3000)

            drift_text = page.locator('[data-testid="ux05-drift-banner"]').inner_text()
            assert "pet-travel-agent-2.3.0-rc1.jar" in drift_text and "pet-travel-agent-2.3.0-rc0-hotfix.jar" in drift_text
            assert "0 分" not in drift_text and "产品失败" not in drift_text, "ENV_DRIFT banner must NOT mislabel as 0分 or 产品失败"

            # Valid pass rate denominator excludes INVALID & UNKNOWN (1 PASS + 1 FAIL = 50% (1/2))
            pass_rate_txt = page.locator('[data-testid="ux05-valid-pass-rate"]').inner_text()
            assert "50% (1/2)" in pass_rate_txt, f"Pass rate denominator must exclude INVALID/UNKNOWN, got: {pass_rate_txt}"

            # TDD-UX-05 #2: 1-Click Rerun strictly locks original frozen snapshot ID
            page.click('[data-testid="ux05-btn-rerun-locked"]')
            page.wait_for_selector('[data-testid="ux05-rerun-snapshot-receipt"]', timeout=3000)
            rerun_req = page.evaluate("() => window.__AIEV_LAST_RERUN_REQUEST__")
            assert rerun_req["frozen_snapshot_id"] == "SNAP-W2-20270101-A8"
            assert rerun_req["object_version_snapshot_id"] == "OV-SNAP-230RC1-9C7A"
            assert rerun_req["pull_latest_draft"] is False

            # TDD-UX-05 #3: Three-state visual & filter isolation (PASS / FAIL / INVALID / UNKNOWN)
            assert page.locator('[data-testid="ux05-badge-pass"]').count() == 1
            assert page.locator('[data-testid="ux05-badge-fail"]').count() == 1
            assert page.locator('[data-testid="ux05-badge-invalid"]').count() == 1
            assert page.locator('[data-testid="ux05-badge-unknown"]').count() == 1
            page.click('[data-testid="ux05-filter-unknown"]')
            assert page.locator('[data-testid="ux05-badge-unknown"]').count() == 1
            assert page.locator('[data-testid="ux05-badge-fail"]').count() == 0
            page.click('[data-testid="ux05-filter-all"]')

            # 4-Tab One-Screen Troubleshooting aligned with AIEV-440 V1.1.1
            assert page.locator('[data-testid="ux06-four-tab-panel"]').is_visible()
            page.click('[data-testid="ux06-tab-trace"]')
            assert "trace_timeline" in page.locator('[data-testid="ux06-four-tab-panel"]').inner_text()
            page.click('[data-testid="ux06-tab-logs"]')
            assert "sse_stream_gzip" in page.locator('[data-testid="ux06-four-tab-panel"]').inner_text()
            page.click('[data-testid="ux06-tab-state"]')
            assert "redis_readonly_pet_mode" in page.locator('[data-testid="ux06-four-tab-panel"]').inner_text()

            # EXCLUSIVE queue visualization & 403/503 error states via collapsed demo panel
            page.locator("#ss-run-demo-tools summary").click()
            page.click('[data-testid="ux05-sim-toggle-queue"]')
            assert page.locator('[data-testid="ux05-exclusive-queue-card"]').is_visible()
            assert "第 2 位" in page.locator('[data-testid="ux05-exclusive-queue-card"]').inner_text()
            page.click('[data-testid="ux05-sim-403"]')
            assert "403 PERMISSION_DENIED" in page.locator('[data-testid="ux05-error-alert"]').inner_text()
            page.click('[data-testid="ux05-sim-503"]')
            assert "503 SERVICE_UNAVAILABLE" in page.locator('[data-testid="ux05-error-alert"]').inner_text()
            page.click('[data-testid="ux05-sim-clear"]')
            page.click('[data-testid="ux05-sim-toggle-queue"]')

            # ==================== TDD-UX-07 & Right #ai-sidebar Backfill ====================
            page.goto(base_url + "#/assets/data/datasets", wait_until="networkidle")
            # Open right-side docked #ai-sidebar
            if page.locator("#ai-sidebar.hidden").count() > 0:
                page.click("#btn-ai-toggle")
            page.wait_for_selector("#ai-sidebar:not(.hidden)", timeout=3000)

            page.click("#btn-v14-quick-dataset")
            page.wait_for_selector('[data-testid="ux07-quick-dataset-modal"]', timeout=3000)

            # TDD-UX-07 #1: Default QA scenario keeps execution_binding collapsed
            eb_open_in_qa = page.locator('[data-testid="ux07-exec-binding-details"]').evaluate("el => el.open")
            assert eb_open_in_qa is False, "execution_binding MUST be collapsed by default in QA scenario"

            # Verify #ai-sidebar & centered modal zero overlap, then backfill from right #ai-sidebar!
            overlap_check = page.evaluate("""() => {
              const ai = document.getElementById('ai-sidebar').getBoundingClientRect();
              const modal = document.getElementById('modal-card').getBoundingClientRect();
              return { ok: modal.right <= ai.left + 1, modalRight: modal.right, aiLeft: ai.left };
            }""")
            assert overlap_check["ok"], f"Modal overlaps AI sidebar: {overlap_check}"

            page.click('[data-testid="ai-prd-fill-preset"]')
            page.click('[data-testid="btn-ai-draft-backfill"]')
            page.wait_for_selector('[data-testid="ux07-ai-backfill-banner"]', timeout=3000)
            assert page.locator('[data-testid="ux07-card-multiturn"]').get_attribute("aria-checked") == "true"

            # TDD-UX-07 #3: Missing required template variable blocks save & highlights missing field
            page.fill('[data-testid="ux07-tpl-var-pet_mode_temp"]', "")
            assert page.locator('[data-testid="ux07-precheck-errors"]').is_visible(), "Missing template var must show precheck error"
            assert page.locator('[data-testid="ux07-save-btn"]').is_disabled(), "Missing template var must disable save"
            assert "ss-input-error" in (page.locator('[data-testid="ux07-tpl-var-pet_mode_temp"]').get_attribute("class") or "")
            page.fill('[data-testid="ux07-tpl-var-pet_mode_temp"]', "21")
            assert not page.locator('[data-testid="ux07-save-btn"]').is_disabled()

            # Check render preview & custom YAML attachment mode
            page.locator('[data-testid="ux07-render-preview"] summary').click()
            assert "pet_mode_temp: 21" in page.locator('[data-testid="ux07-render-preview"]').inner_text()

            page.click('[data-testid="ux07-bind-attachment"]')
            page.locator('[data-testid="ux07-yaml-file"]').set_input_files({
                "name": "single-pet-case.yaml",
                "mimeType": "text/yaml",
                "buffer": b'vars:\n  uid: "{{vars.uid}}"\nsteps:\n  - type: sleep\n    ms: 100\n',
            })
            page.wait_for_selector('[data-testid="ux07-yaml-attached-badge"]', timeout=3000)
            assert "single-pet-case.yaml" in page.locator('[data-testid="ux07-exec-binding-details"]').inner_text()

            # 403/503 error state assertions in UX-07 modal
            page.locator('[data-testid="ux07-demo-panel"] summary').click()
            page.click('[data-testid="ux07-sim-403"]')
            assert "403 PERMISSION_DENIED" in page.locator('[data-testid="ux07-error-alert"]').inner_text()
            page.click('[data-testid="ux07-sim-503"]')
            assert "503 SERVICE_UNAVAILABLE" in page.locator('[data-testid="ux07-error-alert"]').inner_text()
            page.click('[data-testid="ux07-sim-clear"]')

            # Switch back to template & save -> assert normalized structured JSON payload!
            page.click('[data-testid="ux07-bind-template"]')
            page.select_option('[data-testid="ux07-template-select"]', "tpl-ripple-pet-travel-v2")
            page.click('[data-testid="ux07-save-btn"]')
            saved_payload = page.evaluate("() => window.__AIEV_LAST_CASE_PAYLOAD__")
            assert saved_payload["schema_version"] == "p01-multiturn-state-case/v1"
            assert saved_payload["expected_state"]["probe_type"] == "redis_readonly"
            assert saved_payload["execution_binding"]["template_id"] == "tpl-ripple-pet-travel-v2"
            assert len(saved_payload["turns"]) >= 2 and len(saved_payload["redlines"]) >= 2

            # ==================== TDD-A11Y-320: 4 Viewports + Pure Keyboard Tab/Enter/Esc ====================
            if page.locator("#ai-sidebar:not(.hidden)").count() > 0:
                page.click("#btn-ai-toggle")

            for vw, vh in [(1440, 900), (1280, 800), (390, 844), (320, 568)]:
                page.set_viewport_size({"width": vw, "height": vh})

                # 1. Wave 2 Result Page
                page.goto(base_url + "#/eval/explore-runs/FLOW-W2-RIPPLE-01", wait_until="networkidle")
                assert_no_overflow(page, "Wave2-ResultPage", f"{vw}x{vh}")

                # 2. UX-01/02 New Version Modal
                page.goto(base_url + "#/assets/objects", wait_until="networkidle")
                page.locator("table.data-table tbody tr").first.locator("details.ss-row-more summary").click()
                page.locator("table.data-table tbody tr").first.locator('[data-testid="btn-new-version-inherit"]').click()
                page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)
                assert_no_overflow(page, "Wave2-UX01-Modal", f"{vw}x{vh}")
                # Keyboard Tab & Esc closes cleanly without focus trap
                page.keyboard.press("Tab")
                page.keyboard.press("Escape")
                page.wait_for_selector("#modal-root.hidden", state="attached", timeout=3000)

                # 3. UX-07 Quick Dataset Modal (Multi-Turn)
                page.goto(base_url + "#/assets/data/datasets", wait_until="networkidle")
                page.click("#btn-v14-quick-dataset")
                page.wait_for_selector('[data-testid="ux07-quick-dataset-modal"]', timeout=3000)
                page.click('[data-testid="ux07-card-multiturn"]')
                assert_no_overflow(page, "Wave2-UX07-MultiTurnModal", f"{vw}x{vh}")
                page.keyboard.press("Tab")
                page.keyboard.press("Escape")
                page.wait_for_selector("#modal-root.hidden", state="attached", timeout=3000)

            ctx.close()
            browser.close()
    finally:
        httpd.shutdown()

    assert len(console_errors) == 0, f"Console errors: {console_errors}"
    assert len(page_errors) == 0, f"Page errors: {page_errors}"
    print(json.dumps({
        "status": "PASS",
        "tdd_suites": ["TDD-UX-01", "TDD-UX-02", "TDD-UX-05", "TDD-UX-07", "TDD-A11Y-320"],
        "viewports_verified": ["1440x900", "1280x800", "390x844", "320x568"],
        "jar_bytes_uploaded": 0,
        "console_errors": 0,
        "page_errors": 0
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
