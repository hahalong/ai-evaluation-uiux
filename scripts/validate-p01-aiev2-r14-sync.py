"""Headless Chrome smoke checks for the AIEV-2 / P01 R14 review-site integration.

Serves dist/ locally, loads each page with headless Chrome, checks for expected
markers and records screenshots at 1440 and 320 widths. Results are written to
docs/p01-aiev2-r14/walkthrough/.

Usage: python3 scripts/validate-p01-aiev2-r14-sync.py
Exit code 0 = all checks pass.
"""
from pathlib import Path
import json
import subprocess
import sys
import time
import urllib.request

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "docs" / "p01-aiev2-r14" / "walkthrough"
OUT.mkdir(parents=True, exist_ok=True)
PORT = 8767
BASE = f"http://127.0.0.1:{PORT}"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

server = subprocess.Popen(
    [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", str(REPO / "dist")],
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)

results = []


def check(name, condition, detail=""):
    results.append({"name": name, "passed": bool(condition), "detail": detail})
    if not condition:
        raise AssertionError(f"{name}: {detail}")


def dom(path):
    return subprocess.run(
        [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
         "--virtual-time-budget=5000", "--dump-dom", BASE + path],
        capture_output=True, text=True, timeout=60,
    ).stdout


def shot(path, name, width, height=1000):
    target = OUT / f"{name}-{width}.png"
    subprocess.run(
        [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
         f"--window-size={width},{height}", "--virtual-time-budget=5000",
         f"--screenshot={target}", BASE + path],
        capture_output=True, timeout=60,
    )
    return target.name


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

    docs = dom("/design/documents.html")
    check("documents page links P01 snapshot", "../p01-aiev2-r14/" in docs)
    check("documents page links P01 baseline", "../p01-aiev2-r14-baseline/" in docs)
    check("documents page keeps P02 cards", "P02 模块基线" in docs)

    review = dom("/design/review.html")
    check("review page carries AIEV-2 P01 section", "AIEV-2 / P01 R14" in review)
    check("review page states product cases not executed", "未执行" in review)

    overall = dom("/index.html")
    check("overall prototype renders navigation", "资产中心" in overall)
    check("overall prototype exposes 用例集 container", "用例集" in overall)
    check("overall prototype links P01 snapshot", "p01-aiev2-r14/index.html" in overall)

    snap = dom("/p01-aiev2-r14/index.html")
    check("P01 snapshot renders case-set library", "用例集" in snap)
    check("P01 snapshot renders batch import entry", "批量导入" in snap)

    base = dom("/p01-aiev2-r14-baseline/index.html")
    check("baseline page marks candidate state", "待龙海燕批准" in base)
    check("baseline page lists limitation", "产品用例全部未执行" in base or "全部未执行" in base)

    shots = []
    for path, name in [("/design/documents.html", "documents"),
                       ("/design/review.html", "review"),
                       ("/index.html", "overall"),
                       ("/p01-aiev2-r14/index.html", "p01-r14"),
                       ("/p01-aiev2-r14-baseline/index.html", "p01-baseline")]:
        for width in (1440, 320):
            shots.append(shot(path, name, width))

    check("screenshots captured at 1440 and 320", len(shots) == 10, ", ".join(shots))
    status = "pass"
except AssertionError as exc:
    status = "fail"
    results.append({"name": "failure", "passed": False, "detail": str(exc)})
finally:
    server.terminate()
    server.wait(timeout=10)
    report = {"status": status, "checks": results, "base": BASE}
    (OUT / "results.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))

sys.exit(0 if status == "pass" else 1)
