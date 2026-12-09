"""Browser smoke checks for the AIEV-40/P02 R3 review-site integration.

Requires Playwright and a local Chrome installation. The local server is always
stopped before the command exits. Screenshots and machine results are written to
docs/p02-aiev40-r3/walkthrough/.
"""
from pathlib import Path
import json
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "docs" / "p02-aiev40-r3" / "walkthrough"
OUT.mkdir(parents=True, exist_ok=True)
BASE = "http://127.0.0.1:8765"
results = []
log = (OUT / "server.log").open("w")
server = subprocess.Popen(
    [sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1", "--directory", str(REPO / "dist")],
    stdout=log,
    stderr=subprocess.STDOUT,
)


def check(name, condition, detail=""):
    if not condition:
        raise AssertionError(f"{name}: {detail}")
    results.append({"name": name, "passed": True, "detail": detail})


try:
    for _ in range(40):
        try:
            with urllib.request.urlopen(BASE + "/design/documents.html", timeout=1) as response:
                if response.status == 200:
                    break
        except Exception:
            time.sleep(0.25)
    else:
        raise RuntimeError("local static server did not become ready")

    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        for width in (1440, 320):
            page = browser.new_page(viewport={"width": width, "height": 1000}, device_scale_factor=1)
            errors = []
            http_errors = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" and "Failed to load resource" not in msg.text else None)
            page.on("response", lambda response: http_errors.append(f"{response.status} {response.url}") if response.status >= 400 else None)

            page.goto(BASE + "/design/documents.html", wait_until="networkidle")
            card = page.locator('a.card[href="../p02-aiev40-r3/"]')
            check(f"{width}px document-centre R3 card", card.is_visible())
            check(f"{width}px document centre has no body overflow", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            card.scroll_into_view_if_needed()
            page.screenshot(path=str(OUT / f"documents-{width}.png"), full_page=False)
            card.click()
            page.wait_for_load_state("networkidle")
            check(f"{width}px document-centre link opens R3", "p02-aiev40-r3" in page.url)
            check(f"{width}px R3 coverage rows", page.locator("#coverage-table tbody tr").count() == 18)
            check(f"{width}px R3 relation rows", page.locator("#relations-table tbody tr").count() == 114)
            check(f"{width}px R3 acceptance rows", page.locator("#acceptance-table tbody tr").count() == 232)
            check(f"{width}px R3 page has no body overflow", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            page.locator("#acSearch").fill("AC-P02-47a-rag")
            check(f"{width}px RAG independent case filter", page.locator("#acceptance-table tbody tr:visible").count() == 1)
            check(f"{width}px RAG independent case count", "1 / 232" in page.locator("#acCount").inner_text())
            page.locator("#acceptance").scroll_into_view_if_needed()
            page.wait_for_timeout(100)
            page.screenshot(path=str(OUT / f"p02-r3-rag-{width}.png"), full_page=False)

            page.goto(BASE + "/index.html", wait_until="networkidle")
            page.evaluate("go('design')")
            entry = page.locator('a[href="p02-aiev40-r3/index.html"]')
            check(f"{width}px overall-prototype R3 entry", entry.is_visible())
            entry.click()
            page.wait_for_load_state("networkidle")
            check(f"{width}px overall-prototype link opens R3", "p02-aiev40-r3" in page.url)

            page.goto(BASE + "/design/review.html", wait_until="networkidle")
            review_entry = page.locator('a[href="../p02-aiev40-r3/"]')
            check(f"{width}px review-page R3 entry", review_entry.is_visible())
            review_entry.click()
            page.wait_for_load_state("networkidle")
            check(f"{width}px review-page link opens R3", "p02-aiev40-r3" in page.url)
            unexpected_http = [item for item in http_errors if not item.endswith("/favicon.ico")]
            check(f"{width}px no unexpected HTTP errors", not unexpected_http, "; ".join(unexpected_http))
            check(f"{width}px browser console has no errors", not errors, "; ".join(errors))
            page.close()
        browser.close()
finally:
    server.terminate()
    try:
        server.wait(timeout=5)
    except subprocess.TimeoutExpired:
        server.kill()
        server.wait(timeout=5)
    log.close()

report = {"passed": len(results), "failed": 0, "checks": results, "server_stopped": server.poll() is not None}
(OUT / "results.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps({"passed": len(results), "failed": 0, "server_stopped": report["server_stopped"]}, ensure_ascii=False))
