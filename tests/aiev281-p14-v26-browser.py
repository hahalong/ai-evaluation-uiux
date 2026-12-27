#!/usr/bin/env python3
"""Playwright Chrome walkthrough for AIEV-281 P14 V2.6-R2 dual-baseline UI/UX sync."""
import json
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
V14_URL = (ROOT / "dist/aiev94-v1.4/index.html").as_uri()
P14_PROTO_URL = (ROOT / "dist/p14-v2.6/index.html").as_uri()
P14_PRD_URL = (ROOT / "dist/p14-v2.6/prd-v2.6-r2.html").as_uri()

console_errors = []
page_errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True, channel="chrome")
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))

    # 1. Verify integrated V1.4-R1 prototype P14-UI-01 / P14-UI-04 / P14-UI-05
    page.goto(V14_URL, wait_until="load")
    # Jump directly via JS API or UI clicks to admin -> usage -> P14-UI-01
    page.evaluate("""() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('平台管理'));
      if (btn) btn.click();
    }""")
    page.evaluate("""() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('预算与用量'));
      if (btn) btn.click();
    }""")
    page.evaluate("""() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === '预算总览');
      if (btn) btn.click();
    }""")
    page.wait_for_selector("#p14-v26-mode-panel", timeout=5000)

    # Verify 3 project policy cards + PRJ-CAR 81% warning badge
    card_cnt = page.locator("[data-p14-policy-card]").count()
    assert card_cnt == 3, f"Expected 3 policy cards, got {card_cnt}"
    car_card_text = page.locator("[data-p14-policy-card='PRJ-CAR']").inner_text()
    assert "已达参考预警线" in car_card_text, f"Missing 80% warning badge on PRJ-CAR: {car_card_text}"

    # Test PRJ-EXP upgrade to STRICT -> 422 BUDGET_ACCOUNT_REQUIRED + audit row added
    page.click("[data-p14-select-pol='PRJ-EXP']")
    page.select_option("#p14-v26-target-mode", "STRICT_BUDGET_CONTROL")
    page.click("#btn-p14-v26-apply-mode")
    hist_text = page.locator("#p14-v26-history-table").inner_text()
    assert "422 BUDGET_ACCOUNT_REQUIRED" in hist_text, f"Expected 422 refusal in history: {hist_text}"

    # Test PRJ-EXP switch to COST_TRACKING_ONLY -> TRACKING_ACCOUNT initialized
    page.select_option("#p14-v26-target-mode", "COST_TRACKING_ONLY")
    page.fill("#p14-v26-ref-limit", "5000")
    page.click("#btn-p14-v26-apply-mode")
    exp_card_text = page.locator("[data-p14-policy-card='PRJ-EXP']").inner_text()
    assert "TRACKING_ACCOUNT" in exp_card_text and "¥5000" in exp_card_text, f"Unexpected PRJ-EXP card: {exp_card_text}"

    # Test archive guard 409 PROJECT_ARCHIVED
    page.click("#btn-p14-v26-toggle-archive")
    assert page.locator("#btn-p14-v26-apply-mode").is_disabled(), "Archived project should disable apply button"

    # Check P14-UI-04 and P14-UI-05 banners
    page.evaluate("""() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === '预检与预留');
      if (btn) btn.click();
    }""")
    page.wait_for_selector("#p14-v26-preflight-banner", timeout=5000)

    page.evaluate("""() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === '到顶与阻塞');
      if (btn) btn.click();
    }""")
    page.wait_for_selector("#p14-v26-gate-banner", timeout=5000)

    # 2. Verify standalone dist/p14-v2.6/index.html & prd-v2.6-r2.html across 6 viewports
    vps = [320, 768, 820, 1024, 1280, 1440]
    page.goto(P14_PRD_URL, wait_until="load")
    assert page.locator("#acTbl tbody tr").count() == 22, "Expected 22 AC rows in published PRD HTML"
    for w in vps:
        page.set_viewport_size({"width": w, "height": 900})
        ov = page.evaluate("Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
        assert ov == 0, f"PRD HTML overflow {ov}px at {w}px"

    page.goto(P14_PROTO_URL, wait_until="load")
    for w in vps:
        page.set_viewport_size({"width": w, "height": 900})
        for t in ["v1", "v2", "v3", "v4"]:
            page.click(f"#tab-{t}")
            ov = page.evaluate("Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
            assert ov == 0, f"Proto {t} overflow {ov}px at {w}px"

    browser.close()

assert len(console_errors) == 0, f"Console errors: {console_errors}"
assert len(page_errors) == 0, f"Page errors: {page_errors}"
print(json.dumps({"status": "PASS", "v14_p14_panel": True, "standalone_p14_6vp_zero_overflow": True, "console_errors": 0, "page_errors": 0}, ensure_ascii=False))
