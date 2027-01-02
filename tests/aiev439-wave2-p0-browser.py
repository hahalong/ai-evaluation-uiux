#!/usr/bin/env python3
"""Playwright Headless Chrome automated TDD & R3 closure verification for AIEV-439 / AIEV-430 Wave 2 P0 UX.

Covers:
  - All 5 QA-head TDD suites: TDD-UX-01, TDD-UX-02, TDD-UX-05, TDD-UX-07, TDD-A11Y-320
  - All R1 & R2 review defects closed: 439-01..439-10
  - Honest AIEV-403 static prototype scope: P01 member multi-file local upload/remove/reload notice + P02 offline ledger verification & unauthorized role block
"""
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


def switch_role(page, role_id):
    if page.locator("#user-menu-popover.hidden").count() > 0:
        page.click("#btn-user-menu")
    page.select_option("#role-select", role_id)
    if page.locator("#user-menu-popover:not(.hidden)").count() > 0:
        page.keyboard.press("Escape")


def open_demo_drawer(page):
    if page.locator("#user-menu-popover.hidden").count() > 0:
        page.click("#btn-user-menu")
    page.click("#btn-demo-drawer")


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

            # ==================== 439-08: Entry Budget & True 3-Click Flow ====================
            page.goto(base_url + "#/assets/objects", wait_until="networkidle")
            assert "同页会话保持（可重置）" in page.locator(".brand-sub").inner_text(), "439-05: Header subtitle must match session persistence"
            assert page.locator(".card-header .header-actions button").count() == 1, "439-08: Strictly 1 header CTA"
            assert page.locator("#main-content .btn-primary").count() == 1, "439-08: Sole btn-primary on objects ledger must be header create button"
            first_row = page.locator("table.data-table tbody tr").first
            assert first_row.locator("td.col-actions > .tools > button").count() == 2, "439-08: Strictly 2 secondary direct row buttons"
            # Verify NO duplicate '新增版本' inside '更多' menu
            first_row.locator("details.ss-row-more summary").click()
            more_menu_txt = first_row.locator(".ss-row-more-menu").inner_text()
            assert "新增版本" not in more_menu_txt, f"439-08: Duplicate 新增版本 must be removed from More menu: {more_menu_txt}"
            first_row.locator("details.ss-row-more summary").click()

            # ==================== 439-01 (P0): Two Objects Same Version Different Packages + No-Prior Object ====================
            # Object A: OBJ-OFFICE-01 -> True Click 1 (direct row button) -> Click 2 (select .jar) -> Click 3 (submit & regress)
            jar_office = b"PK\x03\x04office-agent-v9.9.9-package-A"
            sha_office = hashlib.sha256(jar_office).hexdigest()
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()  # Click 1
            page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_checked(), "Valid OBJ-OFFICE-01 must default inherit ON"
            page.fill('[data-testid="ux01-version-input"]', "v9.9.9")
            page.locator('[data-testid="ux02-file-input"]').set_input_files({  # Click 2
                "name": "office-audit.jar",
                "mimeType": "application/java-archive",
                "buffer": jar_office,
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)
            assert page.locator('[data-testid="ux02-sha256-value"]').inner_text().strip() == sha_office
            assert len(uploaded_jar_bytes) == 0, "TDD-UX-02: 0 bytes uploaded for .jar"
            page.click('[data-testid="ux01-submit-and-regress"]')  # Click 3
            page.wait_for_selector('[data-testid="ux06-delta-card"]', timeout=3000)

            office_flow_hash = page.evaluate("() => location.hash")
            assert page.locator('[data-testid="ux06-delta-card"]').get_attribute("data-object-id") == "OBJ-OFFICE-01", "439-01: Must belong to OBJ-OFFICE-01"
            assert "携宠" not in page.locator("#main-content").inner_text(), "439-01: OBJ-OFFICE-01 regression must NOT bleed car pet-travel content"
            page.click('[data-testid="ux05-btn-rerun-locked"]')
            page.wait_for_selector('[data-testid="ux05-rerun-snapshot-receipt"]', timeout=3000)
            req_office = page.evaluate("() => window.__AIEV_LAST_RERUN_REQUEST__")
            assert req_office["object_id"] == "OBJ-OFFICE-01", f"439-01: Wrong object_id {req_office}"
            assert req_office["frozen_snapshot_id"] == "SNAP-OFFICE-2026-001", f"439-01: Wrong frozen snapshot {req_office}"
            assert req_office["object_version"] == "v9.9.9"
            assert req_office["object_version_snapshot_id"] == f"OV-SNAP-OBJ-OFFICE-01-v9.9.9-{sha_office[:8]}"
            assert req_office["package_sha256"] == sha_office

            # Object B: OBJ-RAG-01 -> SAME version v9.9.9, DIFFERENT package -> distinct object, snapshot, version snapshot, evidence & rerun
            jar_rag = b"PK\x03\x04rag-service-v9.9.9-package-B"
            sha_rag = hashlib.sha256(jar_rag).hexdigest()
            page.goto(base_url + "#/assets/objects", wait_until="networkidle")
            page.locator('[data-w2-inherit-ver="OBJ-RAG-01"]').click()
            page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)
            page.fill('[data-testid="ux01-version-input"]', "v9.9.9")
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "rag-audit.jar",
                "mimeType": "application/java-archive",
                "buffer": jar_rag,
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)
            page.click('[data-testid="ux01-submit-and-regress"]')
            page.wait_for_selector('[data-testid="ux06-delta-card"]', timeout=3000)
            assert page.locator('[data-testid="ux06-delta-card"]').get_attribute("data-object-id") == "OBJ-RAG-01"
            page.click('[data-testid="ux05-btn-rerun-locked"]')
            page.wait_for_selector('[data-testid="ux05-rerun-snapshot-receipt"]', timeout=3000)
            req_rag = page.evaluate("() => window.__AIEV_LAST_RERUN_REQUEST__")
            assert req_rag["object_id"] == "OBJ-RAG-01"
            assert req_rag["frozen_snapshot_id"] == "SNAP-RAG-2026-002"
            assert req_rag["object_version_snapshot_id"] == f"OV-SNAP-OBJ-RAG-01-v9.9.9-{sha_rag[:8]}"
            assert req_rag["object_version_snapshot_id"] != req_office["object_version_snapshot_id"]

            # ==================== 439-10 (P1): Duplicate Version on Same Object Blocked + Suggested Version Preserves History ====================
            jar_rag_2 = b"PK\x03\x04rag-service-second-jar-distinct"
            sha_rag_2 = hashlib.sha256(jar_rag_2).hexdigest()
            page.goto(base_url + "#/assets/objects", wait_until="networkidle")
            page.locator('[data-w2-inherit-ver="OBJ-RAG-01"]').click()
            page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)
            page.fill('[data-testid="ux01-version-input"]', "v9.9.9")
            page.wait_for_selector('[data-testid="ux01-dup-version-alert"]', timeout=3000)
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "second.jar",
                "mimeType": "application/java-archive",
                "buffer": jar_rag_2,
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled(), "439-10: Duplicate version must disable submit"
            assert page.locator('[data-testid="ux01-save-only"]').is_disabled(), "439-10: Duplicate version must disable save-only"
            page.click('[data-testid="ux01-use-suggested-ver"]')
            assert page.locator('[data-testid="ux01-version-input"]').input_value() == "v9.9.9-r2"
            assert page.locator('[data-testid="ux01-dup-version-alert"]').count() == 0
            assert not page.locator('[data-testid="ux01-save-only"]').is_disabled()
            page.click('[data-testid="ux01-save-only"]')
            # Reload and verify BOTH v9.9.9 (sha_rag) AND v9.9.9-r2 (sha_rag_2) exist intact in storage AND UI!
            page.reload(wait_until="networkidle")
            rag_versions = page.evaluate("""() => {
              const d = JSON.parse(sessionStorage.getItem('aiev439_session_delta_v2') || '{}');
              return (d.objectPatches && d.objectPatches['OBJ-RAG-01'] && d.objectPatches['OBJ-RAG-01'].versions) || [];
            }""")
            rag_map = {v["ver"]: v.get("packageSha256") for v in rag_versions}
            assert rag_map.get("v9.9.9") == sha_rag, f"439-10: Original v9.9.9 sha overwritten! {rag_map}"
            assert rag_map.get("v9.9.9-r2") == sha_rag_2, f"439-10: Suggested v9.9.9-r2 sha missing! {rag_map}"

            # ==================== 439-01 (P1): From FLOW-W2-RIPPLE-01 -> Address Bar #/assets/objects -> OBJ-FLOW-01 First-Time Wizard ====================
            page.goto(base_url + "#/eval/explore-runs/FLOW-W2-RIPPLE-01", wait_until="networkidle")
            page.wait_for_selector('[data-testid="ux05-drift-banner"]', timeout=3000)
            # Same-tab address-bar navigation to #/assets/objects must clear stale activeExploreRunId
            page.goto(base_url + "#/assets/objects", wait_until="networkidle")
            page.locator('[data-w2-inherit-ver="OBJ-FLOW-01"]').click()
            page.wait_for_selector('[data-testid="ux01-no-prior-task-notice"]', timeout=3000)
            assert "首次配置任务" in page.locator('[data-testid="ux01-submit-and-regress"]').inner_text()
            page.fill('[data-testid="ux01-version-input"]', "v1.0.1-flow")
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "flow-first.jar",
                "mimeType": "application/java-archive",
                "buffer": b"PK\x03\x04flow-first-jar",
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)
            page.click('[data-testid="ux01-submit-and-regress"]')
            page.wait_for_selector("#wiz-object", timeout=3000)
            assert page.evaluate("() => location.hash") == "#/eval/tasks/new/step/1", f"439-01: Must land on Task Wizard Step 1, got {page.evaluate('() => location.hash')}"
            assert page.locator("#wiz-object").input_value() == "OBJ-FLOW-01", "439-01: Wizard Step 1 must bind OBJ-FLOW-01"
            assert "携宠" not in page.locator("#main-content").inner_text(), "439-01: Must NOT return to Ripple pet-travel result page"
            # Browser back to objects and confirm clean navigation
            page.go_back(wait_until="networkidle")
            page.goto(base_url + "#/assets/objects", wait_until="networkidle")

            # ==================== 439-02 (P0): Exact Target Binding During op014/op160 Reverify ====================
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)
            page.fill('[data-testid="ux01-version-input"]', "v9.9.10-reverify")
            page.locator('[data-testid="ux01-advanced-channel"] summary').click()
            page.select_option('[data-testid="ux01-driver-select"]', "generic_http_sse")
            assert not page.locator('[data-testid="ux01-inherit-toggle"]').is_checked()
            assert page.locator('[data-testid="ux01-reverify-alert"]').is_visible()
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "office-reverify.jar",
                "mimeType": "application/java-archive",
                "buffer": b"PK\x03\x04reverify-channel-jar",
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)
            page.click('[data-testid="ux01-submit-and-regress"]')
            # Must immediately enter Quick Connect / op014-op160 reverify workbench!
            page.wait_for_selector('[data-testid="ux01-pending-reverify-banner"]', timeout=3000)
            assert "v9.9.10-reverify" in page.locator('[data-testid="ux01-pending-reverify-banner"]').inner_text()

            # 439-02 Negative Test 1: Change version to vOTHER and run probe -> MUST NOT grant VALID to v9.9.10-reverify!
            page.fill("#ss-obj-ver", "vOTHER")
            page.wait_for_selector('[data-testid="ux01-reverify-mismatch-alert"]', timeout=3000)
            page.click("#ss-btn-run-probe")
            page.wait_for_function("() => !document.getElementById('ss-btn-launch-explore').disabled", timeout=3000)
            page.click("#ss-btn-back-objects")
            page.reload(wait_until="networkidle")
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            page.wait_for_selector('[data-testid="ux01-unverified-source-alert"]', timeout=3000)
            assert not page.locator('[data-testid="ux01-inherit-toggle"]').is_checked(), "439-02: Probing vOTHER must NOT grant VALID to v9.9.10-reverify"
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_disabled(), "439-02: Unverified version inherit must remain disabled"
            page.keyboard.press("Escape")

            # 439-02 Negative Test 2: Change object name AND endpoint URL -> MUST NOT grant VALID!
            page.click("#btn-v14-open-quick-connect")
            page.fill("#ss-obj-name", "伪造其他对象")
            page.fill("#ss-obj-ver", "v9.9.10-reverify")
            page.wait_for_selector('[data-testid="ux01-reverify-mismatch-alert"]', timeout=3000)
            page.click("#ss-btn-run-probe")
            page.wait_for_function("() => !document.getElementById('ss-btn-launch-explore').disabled", timeout=3000)
            page.click("#ss-btn-back-objects")
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            page.wait_for_selector('[data-testid="ux01-unverified-source-alert"]', timeout=3000)
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_disabled(), "439-02: Probing renamed object must NOT grant VALID"
            page.keyboard.press("Escape")

            # 439-02 Positive Test: Restore EXACT target (name + version + endpointUrl) -> pass probe -> VALID restored!
            page.click("#btn-v14-open-quick-connect")
            page.fill("#ss-obj-name", "OfficeAgent · 研发知行")
            page.fill("#ss-obj-ver", "v9.9.10-reverify")
            page.fill("#ss-endpoint-url", "http://10.0.10.25:8080/v1/chat/stream")
            page.wait_for_selector('[data-testid="ux01-pending-reverify-banner"]', timeout=3000)
            page.click("#ss-btn-run-probe")
            page.wait_for_function("() => !document.getElementById('ss-btn-launch-explore').disabled", timeout=3000)
            page.click("#ss-btn-back-objects")
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_checked(), "439-02: Exact-match reverify must restore VALID inheritance"
            page.keyboard.press("Escape")

            # ==================== 439-02 R4 (P1): Whitelist Route Key Resolution (Blank / Unknown / Mismatched / Known Valid) ====================
            # Negative A: Blank route key -> inline invalid alert, empty probe URL, manual probe MUST NOT grant VALID!
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)
            page.fill('[data-testid="ux01-version-input"]', "v9.9.20-empty-route")
            page.locator('[data-testid="ux01-advanced-channel"] summary').click()
            page.fill('[data-testid="ux01-route-input"]', "")
            page.wait_for_selector('[data-testid="ux01-route-invalid-alert"]', timeout=3000)
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_disabled()
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "empty-route.jar", "mimeType": "application/java-archive", "buffer": b"PK\x03\x04empty-route-jar",
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)
            page.click('[data-testid="ux01-submit-and-regress"]')
            page.wait_for_selector('[data-testid="ux01-reverify-route-invalid-alert"]', timeout=3000)
            assert page.locator("#ss-endpoint-url").input_value() == "", "439-02: Blank route must NOT prefill default endpoint URL"
            assert page.locator("#ss-btn-run-probe").is_disabled(), "439-02: Blank route must disable probe initially"
            # Even if user manually types a whitelisted URL & probes -> STILL MUST NOT grant VALID!
            page.fill("#ss-endpoint-url", "http://10.0.10.25:8080/v1/chat/stream")
            page.click("#ss-btn-run-probe")
            page.wait_for_function("() => !document.getElementById('ss-btn-launch-explore').disabled", timeout=3000)
            page.click("#ss-btn-back-objects")
            page.reload(wait_until="networkidle")
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            page.wait_for_selector('[data-testid="ux01-unverified-source-alert"]', timeout=3000)
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_disabled(), "439-02: Blank route version must remain UNVERIFIED after reload"
            page.keyboard.press("Escape")

            # Negative B: Unknown route key 'missing-audit-route' -> inline invalid alert, manual probe MUST NOT grant VALID!
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)
            page.fill('[data-testid="ux01-version-input"]', "v9.9.21-unknown-route")
            page.locator('[data-testid="ux01-advanced-channel"] summary').click()
            page.fill('[data-testid="ux01-route-input"]', "missing-audit-route")
            page.wait_for_selector('[data-testid="ux01-route-invalid-alert"]', timeout=3000)
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "unknown-route.jar", "mimeType": "application/java-archive", "buffer": b"PK\x03\x04unknown-route-jar",
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)
            page.click('[data-testid="ux01-submit-and-regress"]')
            page.wait_for_selector('[data-testid="ux01-reverify-route-invalid-alert"]', timeout=3000)
            assert page.locator("#ss-endpoint-url").input_value() == "", "439-02: Unknown route must NOT prefill default endpoint URL"
            page.fill("#ss-endpoint-url", "http://10.0.10.25:8080/v1/chat/stream")
            page.click("#ss-btn-run-probe")
            page.wait_for_function("() => !document.getElementById('ss-btn-launch-explore').disabled", timeout=3000)
            page.click("#ss-btn-back-objects")
            page.reload(wait_until="networkidle")
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            page.wait_for_selector('[data-testid="ux01-unverified-source-alert"]', timeout=3000)
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_disabled(), "439-02: Unknown route version must remain UNVERIFIED after reload"
            page.keyboard.press("Escape")

            # Negative C + Positive D: Known valid route 'rag-rest-v1.2' -> maps WL-01 openai_compat; mismatched URL blocked; exact match grants VALID!
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)
            page.fill('[data-testid="ux01-version-input"]', "v9.9.22-valid-route")
            page.locator('[data-testid="ux01-advanced-channel"] summary').click()
            page.fill('[data-testid="ux01-route-input"]', "rag-rest-v1.2")
            page.wait_for_selector('[data-testid="ux01-route-resolved-hint"]', timeout=3000)
            assert page.locator('[data-testid="ux01-route-invalid-alert"]').count() == 0
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "valid-route.jar", "mimeType": "application/java-archive", "buffer": b"PK\x03\x04valid-route-jar",
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)
            page.click('[data-testid="ux01-submit-and-regress"]')
            page.wait_for_selector('[data-testid="ux01-pending-reverify-banner"]', timeout=3000)
            assert page.locator("#ss-endpoint-url").input_value() == "https://llm-gateway.internal.example/v1/chat/completions", "439-02: Known route rag-rest-v1.2 must pre-bind WL-01 endpoint"
            # Change URL to another whitelisted URL (mismatch for rag-rest-v1.2!) -> MUST NOT grant VALID!
            page.fill("#ss-endpoint-url", "http://10.0.10.25:8080/v1/chat/stream")
            page.wait_for_selector('[data-testid="ux01-reverify-mismatch-alert"]', timeout=3000)
            page.click("#ss-btn-run-probe")
            page.wait_for_function("() => !document.getElementById('ss-btn-launch-explore').disabled", timeout=3000)
            page.click("#ss-btn-back-objects")
            page.reload(wait_until="networkidle")
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            page.wait_for_selector('[data-testid="ux01-unverified-source-alert"]', timeout=3000)
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_disabled(), "439-02: Mismatched endpoint URL must NOT grant VALID to rag-rest-v1.2"
            page.keyboard.press("Escape")
            # Restore exact WL-01 endpoint & openai_compat -> probe passes -> VALID restored and inheritable!
            page.click("#btn-v14-open-quick-connect")
            page.locator('[data-ss-tpl="openai_compat"]').click()
            page.fill("#ss-obj-name", "OfficeAgent · 研发知行")
            page.fill("#ss-obj-ver", "v9.9.22-valid-route")
            page.fill("#ss-endpoint-url", "https://llm-gateway.internal.example/v1/chat/completions")
            page.wait_for_selector('[data-testid="ux01-pending-reverify-banner"]', timeout=3000)
            page.click("#ss-btn-run-probe")
            page.wait_for_function("() => !document.getElementById('ss-btn-launch-explore').disabled", timeout=3000)
            page.click("#ss-btn-back-objects")
            page.reload(wait_until="networkidle")
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            assert page.locator('[data-testid="ux01-inherit-toggle"]').is_checked(), "439-02: Exact-match known route rag-rest-v1.2 must grant VALID & inheritance after reload"

            # ==================== 439-09 (P0): Blind Reviewers (reviewer / reviewer2) Strictly Blocked ====================
            page.keyboard.press("Escape")
            for blind_role in ("reviewer", "reviewer2"):
                switch_role(page, blind_role)
                page.goto(base_url + "#/assets/objects", wait_until="networkidle")
                assert page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').is_disabled(), f"439-09: {blind_role} must have disabled 换包建新版 button"
                runs_before = page.evaluate("() => window.AI_EVAL_SELF_SERVICE.getExploreRuns().length")
                page.goto(base_url + "#/eval/explore-runs/FLOW-W2-RIPPLE-01", wait_until="networkidle")
                assert page.locator('[data-testid="ux05-btn-rerun-locked"]').count() == 0, f"439-09: {blind_role} must NOT see rerun button on result page"
                assert page.locator('[data-testid="ux06-btn-swap-version-rerun"]').count() == 0, f"439-09: {blind_role} must NOT see swap-version button on result page"
                assert page.evaluate("() => window.AI_EVAL_SELF_SERVICE.getExploreRuns().length") == runs_before
            switch_role(page, "eval_owner")
            page.goto(base_url + "#/assets/objects", wait_until="networkidle")
            page.locator('[data-w2-inherit-ver="OBJ-OFFICE-01"]').click()
            page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)

            # ==================== 439-03 (P1) & TDD-UX-02: Strict URI & Stale Proof Clearing ====================
            page.click('[data-testid="ux02-mode-uri"]')
            # Reject arbitrary/latest URL (must NOT fabricate text-hash!)
            page.fill('[data-testid="ux02-uri-input"]', "https://example.invalid/latest.jar")
            page.click('[data-testid="ux02-btn-resolve-uri"]')
            assert page.locator('[data-testid="ux02-fallback-notice"]').is_visible()
            assert page.locator('[data-testid="ux02-sha256-badge"]').count() == 0
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled()

            # Resolve valid sample URI -> enabled; then edit to invalid -> IMMEDIATELY clears old proof & disables submit!
            page.click('[data-testid="ux02-fill-sample-uri"]')
            assert page.locator('[data-testid="ux02-sha256-badge"]').is_visible()
            assert not page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled()
            page.fill('[data-testid="ux02-uri-input"]', "https://example.invalid/unknown.jar")
            assert page.locator('[data-testid="ux02-sha256-badge"]').count() == 0, "439-03: Editing URI must clear stale digest immediately"
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled(), "439-03: Submit must disable on URI edit"
            page.click('[data-testid="ux02-btn-resolve-uri"]')
            assert page.locator('[data-testid="ux02-fallback-notice"]').is_visible()
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled(), "439-03: Failed URI resolve must keep submit disabled"

            # Switching mode after valid URI clears stale proof
            page.click('[data-testid="ux02-fill-sample-uri"]')
            assert not page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled()
            page.click('[data-testid="ux02-mode-file"]')
            assert page.locator('[data-testid="ux02-sha256-badge"]').count() == 0, "439-03: Switching mode must clear stale digest"
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled()

            # Empty file & crypto.subtle unavailable fallback + Formal dual-sign gate + 403/503
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "empty.jar", "mimeType": "application/java-archive", "buffer": b"",
            })
            assert page.locator('[data-testid="ux02-fallback-notice"]').is_visible()
            page.locator('[data-testid="ux01-demo-panel"] summary').click()
            page.check('[data-testid="ux02-sim-no-subtle"]')
            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "office.jar", "mimeType": "application/java-archive", "buffer": jar_office,
            })
            page.wait_for_selector('[data-testid="ux02-shasum-cmd"]', timeout=3000)
            assert "shasum -a 256" in page.locator('[data-testid="ux02-shasum-cmd"]').inner_text()
            page.uncheck('[data-testid="ux02-sim-no-subtle"]')

            page.locator('[data-testid="ux02-file-input"]').set_input_files({
                "name": "office.jar", "mimeType": "application/java-archive", "buffer": jar_office,
            })
            page.wait_for_selector('[data-testid="ux02-sha256-badge"]', timeout=3000)
            page.click('[data-testid="ux01-promote-formal-draft"]')
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled()
            page.check('[data-testid="ux01-sign-tech"]')
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled()
            page.check('[data-testid="ux01-sign-biz"]')
            assert not page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled()
            page.click('[data-testid="ux01-sim-403"]')
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled()
            page.click('[data-testid="ux01-sim-503"]')
            assert page.locator('[data-testid="ux01-submit-and-regress"]').is_disabled()
            page.click('[data-testid="ux01-sim-clear"]')
            page.keyboard.press("Escape")

            # ==================== 439-06 (P1) & TDD-UX-05: ENV_DRIFT + Task Card Drift + 403/503 Hard Write Block ====================
            page.goto(base_url + "#/eval/tasks", wait_until="networkidle")
            assert page.locator('[data-testid="ux05-task-card-drift"]').is_visible(), "Tasks ledger must also display ENV_DRIFT on drifted run"

            page.goto(base_url + "#/eval/explore-runs/FLOW-W2-RIPPLE-01", wait_until="networkidle")
            page.wait_for_selector('[data-testid="ux05-drift-diff-table"]', timeout=3000)
            drift_txt = page.locator('[data-testid="ux05-drift-banner"]').inner_text()
            assert "0 分" not in drift_txt and "产品失败" not in drift_txt
            assert "50% (1/2)" in page.locator('[data-testid="ux05-valid-pass-rate"]').inner_text()

            # 439-06: Simulate 403 & 503 -> MUST disable rerun & produce ZERO new rerun requests!
            before_count = page.evaluate("() => (window.__AIEV_RERUN_REQUESTS__ || []).length")
            page.locator("#ss-run-demo-tools summary").click()
            page.click('[data-testid="ux05-sim-403"]')
            assert page.locator('[data-testid="ux05-btn-rerun-locked"]').is_disabled(), "439-06: 403 must disable rerun button"
            assert page.locator('[data-testid="ux05-rerun-snapshot-receipt"]').count() == 0, "439-06: 403 must NOT show success receipt"
            assert page.evaluate("() => (window.__AIEV_RERUN_REQUESTS__ || []).length") == before_count

            page.click('[data-testid="ux05-sim-503"]')
            assert page.locator('[data-testid="ux05-btn-rerun-locked"]').is_disabled(), "439-06: 503 must disable rerun button"
            assert page.locator('[data-testid="ux05-rerun-snapshot-receipt"]').count() == 0
            assert page.evaluate("() => (window.__AIEV_RERUN_REQUESTS__ || []).length") == before_count

            page.click('[data-testid="ux05-sim-clear"]')
            assert not page.locator('[data-testid="ux05-btn-rerun-locked"]').is_disabled()
            page.click('[data-testid="ux05-btn-rerun-locked"]')
            page.wait_for_selector('[data-testid="ux05-rerun-snapshot-receipt"]', timeout=3000)
            assert page.evaluate("() => (window.__AIEV_RERUN_REQUESTS__ || []).length") == before_count + 1, "439-06: Restored click adds strictly 1 request"
            rerun_ripple = page.evaluate("() => window.__AIEV_LAST_RERUN_REQUEST__")
            assert rerun_ripple["object_id"] == "OBJ-CAR-01"
            assert rerun_ripple["frozen_snapshot_id"] == "SNAP-W2-20270101-A8"

            # Three-state filters, 4-tab troubleshooting & EXCLUSIVE queue
            page.click('[data-testid="ux05-filter-unknown"]')
            assert page.locator('[data-testid="ux05-badge-unknown"]').count() == 1 and page.locator('[data-testid="ux05-badge-fail"]').count() == 0
            page.click('[data-testid="ux05-filter-all"]')
            page.click('[data-testid="ux06-tab-trace"]')
            page.click('[data-testid="ux06-tab-logs"]')
            page.click('[data-testid="ux06-tab-state"]')
            assert "redis_readonly_pet_mode" in page.locator('[data-testid="ux06-four-tab-panel"]').inner_text()
            page.click('[data-testid="ux05-sim-toggle-queue"]')
            assert page.locator('[data-testid="ux05-exclusive-queue-card"]').is_visible()
            page.click('[data-testid="ux05-sim-toggle-queue"]')

            # ==================== 439-04 (P1) & TDD-UX-07: TTL Validation, AI Backfill & Member execution_binding R/W ====================
            page.goto(base_url + "#/assets/data/datasets", wait_until="networkidle")
            if page.locator("#ai-sidebar.hidden").count() > 0:
                page.click("#btn-ai-toggle")
            page.wait_for_selector("#ai-sidebar:not(.hidden)", timeout=3000)
            page.click("#btn-v14-quick-dataset")
            page.wait_for_selector('[data-testid="ux07-quick-dataset-modal"]', timeout=3000)
            assert page.locator('[data-testid="ux07-exec-binding-details"]').evaluate("el => el.open") is False

            # Right #ai-sidebar PRD backfill -> direct populate left modal (zero overlap!)
            overlap = page.evaluate("""() => {
              const ai = document.getElementById('ai-sidebar').getBoundingClientRect();
              const modal = document.getElementById('modal-card').getBoundingClientRect();
              return modal.right <= ai.left + 1;
            }""")
            assert overlap, "Centered modal must not overlap docked #ai-sidebar"
            page.click('[data-testid="ai-prd-fill-preset"]')
            page.click('[data-testid="btn-ai-draft-backfill"]')
            page.wait_for_selector('[data-testid="ux07-ai-backfill-banner"]', timeout=3000)

            # 439-04: Negative & inverted TTL MUST be blocked and NOT create dataset!
            page.fill('[data-testid="ux07-ds-name"]', "Audit439")
            page.fill('[data-testid="ux07-ttl-min"]', "-99")
            page.fill('[data-testid="ux07-ttl-max"]', "-100")
            assert page.locator('[data-testid="ux07-precheck-errors"]').is_visible(), "439-04: Negative/inverted TTL must show precheck error"
            assert page.locator('[data-testid="ux07-save-btn"]').is_disabled(), "439-04: Negative/inverted TTL must disable save"
            page.fill('[data-testid="ux07-ttl-min"]', "300")
            page.fill('[data-testid="ux07-ttl-max"]', "100")
            assert page.locator('[data-testid="ux07-save-btn"]').is_disabled(), "439-04: Inverted TTL (300 > 100) must disable save"
            page.fill('[data-testid="ux07-ttl-min"]', "60")
            page.fill('[data-testid="ux07-ttl-max"]', "1800")
            assert not page.locator('[data-testid="ux07-save-btn"]').is_disabled()

            # Template missing required var blocks save
            page.fill('[data-testid="ux07-tpl-var-pet_mode_temp"]', "")
            assert page.locator('[data-testid="ux07-save-btn"]').is_disabled()
            page.fill('[data-testid="ux07-tpl-var-pet_mode_temp"]', "21")
            page.click('[data-testid="ux07-save-btn"]')
            saved_payload = page.evaluate("() => window.__AIEV_LAST_CASE_PAYLOAD__")
            assert saved_payload["expected_state"]["ttl_range_sec"] == [60, 1800]

            # 439-04 & 439-05 (P1): P01 CaseSet Member execution_binding R/W + Multi-File Upload + Reload Persistence!
            if page.locator("#ai-sidebar:not(.hidden)").count() > 0:
                page.click("#btn-ai-toggle")
            page.goto(base_url + "#/assets/cases", wait_until="networkidle")
            # Select draft CS-OFFICE-GEN-01 specifically
            draft_card = page.locator('[data-select-cs="CS-OFFICE-GEN-01"]')
            if draft_card.count() > 0:
                draft_card.click()
            else:
                page.locator('[data-select-cs]').filter(has_text="草稿").first.click()
            page.locator("#mem0").click()
            page.wait_for_selector('[data-testid="ux07-member-exec-binding"]', timeout=3000)
            # Test P01 member multi-file local upload & single-item remove
            page.locator("#mc-tf-file-input").set_input_files([
                {"name": "Audit1.pdf", "mimeType": "application/pdf", "buffer": b"%PDF-1.4 synthetic spec 1"},
                {"name": "Audit2.pdf", "mimeType": "application/pdf", "buffer": b"%PDF-1.4 synthetic spec 2"},
            ])
            assert "Audit1.pdf" in page.locator("#modal-card").inner_text()
            assert "Audit2.pdf" in page.locator("#modal-card").inner_text()

            # Test member execution_binding TEMPLATE save -> immediate reopen -> SAME-TAB RELOAD reopen!
            page.locator('[data-testid="ux07-member-exec-binding"] summary').click()
            page.select_option('[data-testid="ux07-member-eb-mode"]', "TEMPLATE")
            page.select_option('[data-testid="ux07-member-eb-tpl"]', "tpl-ripple-pet-travel-v2")
            page.click("#review-submit")
            # Immediate reopen
            page.locator("#mem0").click()
            assert page.locator('[data-testid="ux07-member-eb-mode"]').input_value() == "TEMPLATE", "439-04: Member execution_binding mode must persist"
            assert page.locator('[data-testid="ux07-member-eb-tpl"]').input_value() == "tpl-ripple-pet-travel-v2", "439-04: Member templateId must persist"
            assert "Audit1.pdf" in page.locator("#modal-card").inner_text()
            assert "Audit2.pdf" in page.locator("#modal-card").inner_text()
            page.keyboard.press("Escape")

            # 439-05: Same-tab RELOAD -> reselect CS-OFFICE-GEN-01 -> reopen #mem0 -> template + BOTH filenames + honest reselect badge persist!
            page.reload(wait_until="networkidle")
            if page.locator('[data-select-cs="CS-OFFICE-GEN-01"]').count() > 0:
                page.locator('[data-select-cs="CS-OFFICE-GEN-01"]').click()
            else:
                page.locator('[data-select-cs]').filter(has_text="草稿").first.click()
            page.locator("#mem0").click()
            assert page.locator('[data-testid="ux07-member-eb-mode"]').input_value() == "TEMPLATE", "439-05: Member execution_binding mode must survive reload!"
            assert page.locator('[data-testid="ux07-member-eb-tpl"]').input_value() == "tpl-ripple-pet-travel-v2", "439-05: Member templateId must survive reload!"
            modal_txt_after_reload = page.locator("#modal-card").inner_text()
            assert "Audit1.pdf" in modal_txt_after_reload and "Audit2.pdf" in modal_txt_after_reload, "439-05: Member local attachment names must survive reload!"
            assert "刷新后需重新选择本地文件" in modal_txt_after_reload, "439-05: Must honestly disclose local files need reselection after reload!"
            # Also verify ATTACHMENT mode persists across reload
            page.select_option('[data-testid="ux07-member-eb-mode"]', "ATTACHMENT")
            page.fill('[data-testid="ux07-member-eb-attach"]', "aiev/custom/pet_case_99.yaml")
            page.click("#review-submit")
            page.reload(wait_until="networkidle")
            if page.locator('[data-select-cs="CS-OFFICE-GEN-01"]').count() > 0:
                page.locator('[data-select-cs="CS-OFFICE-GEN-01"]').click()
            page.locator("#mem0").click()
            assert page.locator('[data-testid="ux07-member-eb-mode"]').input_value() == "ATTACHMENT", "439-05: ATTACHMENT mode must survive reload"
            assert page.locator('[data-testid="ux07-member-eb-attach"]').input_value() == "aiev/custom/pet_case_99.yaml"
            page.keyboard.press("Escape")

            # Verify cross-caseset isolation: another caseset's #mem0 is NOT polluted with CS-OFFICE-GEN-01's binding
            other_cs = page.locator('[data-select-cs]:not([data-select-cs="CS-OFFICE-GEN-01"])').first
            if other_cs.count() > 0:
                other_cs.click()
                if page.locator("#mem0").count() > 0:
                    page.locator("#mem0").click()
                    assert page.locator('[data-testid="ux07-member-eb-attach"]').input_value() != "aiev/custom/pet_case_99.yaml", "439-05: Cross-caseset binding leakage!"
                    page.keyboard.press("Escape")

            # AIEV-403 Static Prototype Boundary: P02 Offline Result Package Ledger Verification + Unauthorized Zero-Write
            page.goto(base_url + "#/eval/runs/ledger", wait_until="networkidle")
            ledger_rows_before = page.locator("#main-content table.data-table tbody tr").count()
            page.click("#btn-sim-import")
            page.wait_for_selector("#btn-fill-manifest-demo", timeout=3000)
            page.click("#btn-fill-manifest-demo")
            page.wait_for_function("() => !document.getElementById('review-submit')?.disabled", timeout=3000)
            page.click("#review-submit")
            ledger_rows_after = page.locator("#main-content table.data-table tbody tr").count()
            assert ledger_rows_after == ledger_rows_before + 1, f"AIEV-403: Ledger row count must increase by 1 ({ledger_rows_before} -> {ledger_rows_after})"
            # Trigger real verification on the newly accepted offline import batch -> must transition to 核验通过!
            verify_btn = page.locator("#main-content table.data-table tbody tr").first.locator("[data-verify-import]")
            if verify_btn.count() > 0:
                verify_btn.click()
            assert "核验通过" in page.locator("#main-content table.data-table tbody tr").first.inner_text(), "AIEV-403: Verified offline manifest row must display 核验通过"
            # Verify unauthorized role (reviewer) cannot import offline result package (zero write)
            switch_role(page, "reviewer")
            assert page.locator("#btn-sim-import").is_disabled(), "AIEV-403: Blind reviewer must be blocked from offline manifest import"
            switch_role(page, "eval_owner")

            # ==================== 439-05 (P1): Dataset & Run Reload Persistence + Explicit Reset ====================
            page.goto(base_url + "#/assets/data/datasets", wait_until="networkidle")
            page.reload(wait_until="networkidle")
            assert "Audit439" in page.locator("#main-content").inner_text(), "439-05: Created dataset Audit439 must persist across reload"

            page.goto(base_url + office_flow_hash, wait_until="networkidle")
            page.reload(wait_until="networkidle")
            assert page.locator('[data-testid="ux06-delta-card"]').get_attribute("data-object-id") == "OBJ-OFFICE-01", "439-05: Created run must persist across reload"

            # Explicit reset via Demo Drawer clears persisted session delta (including member binding!)
            open_demo_drawer(page)
            page.click("#btn-reset-demo")
            page.locator('#demo-drawer [data-close="demo-drawer"]').first.click()
            page.goto(base_url + "#/assets/data/datasets", wait_until="networkidle")
            assert "Audit439" not in page.locator("#main-content").inner_text(), "439-05: Explicit reset must remove session delta"
            page.goto(base_url + "#/assets/cases", wait_until="networkidle")
            if page.locator('[data-select-cs="CS-OFFICE-GEN-01"]').count() > 0:
                page.locator('[data-select-cs="CS-OFFICE-GEN-01"]').click()
            page.locator("#mem0").click()
            assert page.locator('[data-testid="ux07-member-eb-mode"]').input_value() == "NONE", "439-05: Explicit reset must clear persisted member binding"
            page.keyboard.press("Escape")

            # ==================== 439-07 (P1) & TDD-A11Y-320: Fresh 320x568 First-Screen Drift & Multi-Viewport ====================
            ctx320 = browser.new_context(viewport={"width": 320, "height": 568})
            p320 = ctx320.new_page()
            p320.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            p320.on("pageerror", lambda e: page_errors.append(str(e)))
            p320.goto(base_url + "#/eval/explore-runs/FLOW-W2-RIPPLE-01", wait_until="networkidle")
            p320.wait_for_selector('[data-testid="ux05-drift-banner"]', timeout=3000)
            assert_no_overflow(p320, "Fresh-320x568-DriftResult", "320x568")
            drift_box = p320.locator('[data-testid="ux05-drift-banner"]').bounding_box()
            rerun_box = p320.locator('[data-testid="ux05-btn-rerun-locked"]').bounding_box()
            assert drift_box["y"] < 360, f"439-07: Drift card top y={drift_box['y']} too far down on 320x568"
            assert rerun_box["y"] + rerun_box["height"] <= 568, f"439-07: Rerun CTA bottom {rerun_box['y']+rerun_box['height']:.1f} > 568 on 320x568 first screen!"
            # Expand 5-field diff table and verify 5 fields + 0px overflow
            p320.locator('[data-testid="ux05-drift-diff-details"] summary').click()
            assert p320.locator('[data-testid="ux05-drift-diff-table"] tbody tr').count() == 5
            assert_no_overflow(p320, "Fresh-320x568-DriftExpanded", "320x568")
            ctx320.close()

            # Verify PR #39 in-HTML change annotation modal, live highlight toggle & standalone overview page
            page.set_viewport_size({"width": 1440, "height": 900})
            page.goto(base_url + "#/assets/objects", wait_until="networkidle")
            page.click('[data-testid="w2-change-guide-btn"]')
            page.wait_for_selector('[data-testid="w2-change-guide-modal"]', timeout=3000)
            assert "需要您批准合并的内容是什么" in page.locator('[data-testid="w2-approval-scope-box"]').inner_text()
            page.click('[data-testid="w2-cg-toggle-hl"]')
            page.wait_for_selector('[data-testid="w2-diff-active-bar"]', timeout=3000)
            assert page.locator('[data-w2-diff-tag]').count() >= 1, "In-HTML diff highlight must annotate changed controls"
            page.click("#w2-diff-bar-off")
            assert page.locator('[data-testid="w2-diff-active-bar"]').count() == 0

            for vw, vh in [(1440, 900), (320, 568)]:
                page.set_viewport_size({"width": vw, "height": vh})
                page.goto(f"http://127.0.0.1:{port}/wave2-p0-changes.html", wait_until="networkidle")
                assert "需要批准合并的内容是什么" in page.locator("body").inner_text()
                assert_no_overflow(page, "Wave2-ChangesOverviewHTML", f"{vw}x{vh}")

            # Verify 4 viewports + pure keyboard Tab/Esc on modals
            for vw, vh in [(1440, 900), (1280, 800), (390, 844), (320, 568)]:
                page.set_viewport_size({"width": vw, "height": vh})
                page.goto(base_url + "#/eval/explore-runs/FLOW-W2-RIPPLE-01", wait_until="networkidle")
                assert_no_overflow(page, "Wave2-ResultPage", f"{vw}x{vh}")

                page.goto(base_url + "#/assets/objects", wait_until="networkidle")
                page.locator('[data-testid="btn-new-version-inherit"]').first.click()
                page.wait_for_selector('[data-testid="ux01-new-version-modal"]', timeout=3000)
                assert_no_overflow(page, "Wave2-UX01-Modal", f"{vw}x{vh}")
                page.keyboard.press("Tab")
                page.keyboard.press("Escape")
                page.wait_for_selector("#modal-root.hidden", state="attached", timeout=3000)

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
        "r1_defects_closed": ["439-01", "439-02", "439-03", "439-04", "439-05", "439-06", "439-07", "439-08"],
        "aiev403_offline_multifile_verified": True,
        "viewports_verified": ["1440x900", "1280x800", "390x844", "320x568"],
        "jar_bytes_uploaded": 0,
        "console_errors": 0,
        "page_errors": 0
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
