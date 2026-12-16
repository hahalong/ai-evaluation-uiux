"""Offline P02 parity checks. All changes go through visible controls."""

import os
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
out = Path(os.getenv("EVIDENCE", "evidence-140"))
out.mkdir(exist_ok=True, parents=True)
entry = (root / "dist/aiev94-v1.4/index.html").as_uri()
task = "TASK-2026-003"
external = "外部已有记录回传（离线数据回灌）"
automatic = "平台执行＋自动/人工评分"
errors = []


def fresh(width=1440):
    global page, loc, click, select, fill
    if browser.contexts:
        browser.contexts[0].close()
    page = browser.new_page(offline=True, viewport={"width": width, "height": 1024})
    page.set_default_timeout(10000)
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on(
        "console", lambda msg: errors.append(msg.text) if msg.type == "error" else None
    )
    page.goto(entry)
    loc, click, select, fill = page.locator, page.click, page.select_option, page.fill


def shot(name):
    assert not errors, errors
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path=out / (name + ".png"), full_page=True)
    print("PASS", name)


def step(n):
    click(f'[data-goto-step="{n}"]')


def role(key):
    select("#role-select", key)


def open_task(key=task):
    click(f'button[data-open-task="{key}"]')


def setup():
    fresh()
    open_task()
    step(1)
    click('[data-path-card="已有记录接收"]')
    fill("#prepare", "合成来源 v1.0 · 已授权")
    step(2)


def mode(value):
    control = loc("#wiz-exec-mode")
    if not control.is_visible():
        control.locator("xpath=ancestor::details/summary").click()
    select("#wiz-exec-mode", value)


def upload(n):
    click("#btn-go-import-for-task")
    click("#manifest-quick-box summary")
    fill("#import-flow", f"FLOW-{task}-{n:02}")
    click("#btn-op011-register")
    verify = loc("[data-verify-import]").first
    package = verify.get_attribute("data-verify-import")
    verify.click()
    click('[data-eval-tab="tasks"]')
    open_task()
    step(3)
    assert loc("#btn-run-trial").is_enabled()
    return package


def freeze():
    step(4)
    click("#btn-confirm-tech")
    click("#btn-wiz-save")
    role("biz_owner")
    click("#btn-confirm-biz")
    role("eval_owner")
    click("#btn-freeze-plan")
    assert "已冻结" in loc(".state-strip").inner_text()


def roundtrip(group):
    setup()
    mode(external)
    if group == "C":
        select("#wiz-dataset", "DS-OFFICE-PDF")
        select("#wiz-caseset", "CS-OFFICE-01")
        step(3)
        assert loc("#btn-run-trial").is_disabled()
        upload(1)
    step(3)
    assert loc("#btn-run-trial").is_enabled()
    if not os.getenv("BASELINE"):
        check_id = loc("#material-check").inner_text()
    if group == "B":
        click("#btn-run-trial")
    step(2)
    mode(automatic)
    mode(external)
    step(3)
    if os.getenv("BASELINE"):
        assert loc("#btn-run-trial").is_enabled()
        if group != "B":
            click("#btn-run-trial")
        freeze()
        shot(group + "-before")
        return
    assert loc("#btn-run-trial").is_disabled()
    assert "试评有效（" not in loc("#main-content").inner_text()
    shot(group + "-blocked")
    step(4)
    assert loc("#btn-freeze-plan").is_disabled()
    step(3)
    new_package = upload(2 if group == "C" else 1)
    assert loc("#material-check").inner_text() == "PRE-" + new_package != check_id
    assert "试评有效（" not in loc("#main-content").inner_text()
    step(4)
    assert loc("#btn-freeze-plan").is_disabled()
    step(3)
    click("#btn-run-trial")
    step(2)
    mode(external)
    step(3)
    assert "试评有效（" in loc("#main-content").inner_text()
    freeze()
    shot(group + "-frozen")


def overview():
    click('[data-nav-mod="eval"]')
    click('[data-eval-tab="runs"]')
    assert loc("[data-runs-sub]").count() == 5
    click('[data-runs-sub="global"]')


def ledger():
    fresh()
    overview()
    for key in ("status", "cleanup", "version"):
        select("#runs-" + key, index=1)
        assert loc(".data-table tbody tr").count()
        select("#runs-" + key, "")
    page.set_viewport_size({"width": 320, "height": 900})
    loc("td summary").first.click()
    shot("UX1-ledger")
    page.set_viewport_size({"width": 1440, "height": 1024})
    loc('[data-open-step="5"]').first.click()
    assert "⑤ 运行与评分" in loc("#main-content").inner_text()
    role("admin")
    click("#btn-nav-roadmap")
    click('[data-rm-open="P13-UI-04"]')
    click('[data-toggle-bind="0"]')
    fill("#rv-reason", "合成撤权")
    click("#m-rv-confirm")
    overview()
    assert "TASK-2026-001" not in loc("#main-content").inner_text()
    shot("UX1-revoked")


def inherited():
    fresh()
    click('[data-nav-mod="eval"]')
    click("#btn-new-formal")
    click('[data-pick-suite="ST-OFFICE-PDF"]')
    step(3)
    click("#btn-run-trial")
    step(2)
    assert loc("#inherited").get_attribute("open") is None
    before = loc("#fingerprint").inner_text()
    click("#batch-score")
    assert "清除套件业务确认" in loc("#score-impact").inner_text()
    shot("UX2-preview")
    click("#review-close")
    assert before == loc("#fingerprint").inner_text()
    checkbox = '[data-toggle-metric="M-OFFICE-STRUCT"]'
    click(checkbox)
    click(checkbox)
    step(3)
    assert "试评有效（" in loc("#main-content").inner_text()
    step(4)
    assert "待 赵经理" in loc("#main-content").inner_text()
    shot("UX2-trial-only")
    step(2)
    click("#batch-score")
    click("#review-submit")
    assert before != loc("#fingerprint").inner_text()
    step(3)
    assert "试评有效（" not in loc("#main-content").inner_text()
    step(4)
    assert "评分方式" in loc("#plan-diff").inner_text()
    shot("UX4-diff")


def quarantine():
    setup()
    mode(automatic)
    mode(external)
    step(3)
    click("#btn-go-import-for-task")
    click("#btn-fill-manifest-demo")
    manifest = json.loads(loc("#manifestText").input_value())
    rows = manifest["records"][:3]
    rows[0].pop("output_ref")
    manifest["records"] = rows + [rows[1]]
    fill("#manifestText", json.dumps(manifest))
    assert loc("#review-submit").is_enabled(), loc("#report").inner_text()
    click("#review-submit")
    click("[data-verify-import]")
    counts = loc("[data-row-counts]")
    assert "有效 2 · 隔离 1" in counts.inner_text()
    click("[data-repair]")
    file = {"name": "sample.txt", "mimeType": "text/plain", "buffer": b"wrong"}
    loc("#fix-file").set_input_files(file)
    click("#review-submit")
    expect(loc("#review-warning")).to_contain_text("摘要不符")
    file["buffer"] = "合成回传产物，仅供本地演示。\n".encode()
    loc("#fix-file").set_input_files(file)
    for field in ("flow", "pkg", "check", "item"):
        key = "#fix-" + field
        value = loc(key).input_value()
        fill(key, value + "0")
        click("#review-submit")
        expect(loc("#review-warning")).to_contain_text("不一致")
        assert "有效 2 · 隔离 1" in counts.inner_text()
        fill(key, value)
    shot("UX3-rejected")
    click("#review-submit")
    loc("#fix-file").wait_for(state="detached")
    assert all(
        s in counts.inner_text()
        for s in ["有效 3 · 隔离 0", "包内总数 3", "去重 1", "任务必测 4"]
    )
    assert not loc("[data-repair]").count()
    shot("UX3-fixed")


def revision():
    setup()
    step(3)
    original = loc("#material-check").inner_text()
    click("#btn-run-trial")
    freeze()
    step(2)
    click("#btn-new-plan-rev")
    step(3)
    assert loc("#btn-run-trial").is_disabled()
    click("#reuse-material")
    verify = loc("[data-verify-import]")
    new = verify.get_attribute("data-verify-import")
    verify.click()
    click('[data-eval-tab="tasks"]')
    open_task(task + "-R2")
    step(3)
    assert loc("#material-check").inner_text() == "PRE-" + new != original
    assert loc("#btn-run-trial").is_enabled()
    shot("R2-independent")
    click("#btn-back-task-list")
    open_task()
    step(3)
    assert loc("#material-check").inner_text() == original


def actions():
    fresh()
    open_task()
    step(5)
    assert "评测负责人可控制运行" in loc("#main-content").inner_text()
    role("admin")
    assert loc("#ops-attempt").is_visible() and not loc("#check-limit").count()
    role("cost")
    assert not loc("#ops-attempt").count() and loc("#check-limit").is_visible()
    click("#check-usage")
    assert "资源用量" in loc("#main-content").inner_text()
    shot("UX4-cost")


def environment():
    setup()
    for key in ("source", "adapter", "env"):
        click("#jump-" + key)
        assert loc("#btn-return-task-draft").is_visible()
        click("#btn-return-task-draft")
        assert loc("#wiz-dataset").input_value() == "DS-OFFICE-GEN"
    click('[data-env-plan="ENV-HIL-02"]')
    step(3)
    assert loc("#btn-run-trial").is_disabled()
    step(2)
    click("#jump-env")
    role("admin")
    click('[data-release-lease="1"]')
    fill("#resetEvidence", "合成初态 001")
    click("#review-submit")
    role("eval_owner")
    click("#btn-return-task-draft")
    assert loc('[data-env-plan="ENV-HIL-02"]').is_checked()
    assert "尚未复位" not in loc("#main-content").inner_text()
    shot("UX5-recheck")
    step(1)
    assert loc("#prepare").input_value() == "合成来源 v1.0 · 已授权"
    fresh()
    click("#guide")
    click("#example6")
    click("#adopt-example")
    click("#review-submit")
    assert loc("#wiz-name").input_value() == "读取合同，核对第 4 页引用"
    click("#btn-wiz-save")
    click("#btn-back-task-list")
    open_task("TASK-2026-005")
    step(4)
    assert loc("#btn-freeze-plan").is_disabled()
    shot("FE19-adopt")


def handoff():
    setup()
    step(3)
    click("#btn-run-trial")
    role("biz_owner")
    step(4)
    click("#btn-confirm-biz")
    role("eval_owner")
    assert "待 林工 本人确认技术方案" in loc("#main-content").inner_text()
    click("#btn-notifs")
    assert "待技术确认" in loc("#notif-list").inner_text()
    shot("UX4-handoff")


def pending():
    setup()
    mode(automatic)
    mode(external)
    step(3)
    click("#btn-go-import-for-task")
    click("#manifest-quick-box summary")
    click("#btn-op011-register")
    assert loc("[data-verify-import]").count() == 1
    click('[data-eval-tab="tasks"]')
    open_task()
    step(2)
    mode(automatic)
    mode(external)
    step(3)
    assert loc("#btn-run-trial").is_disabled()
    click("#btn-wiz-save")
    click("#btn-back-task-list")
    click('[data-eval-tab="runs"]')
    assert not loc("[data-verify-import]").count()
    assert loc("tr").filter(has_text="仅供追溯").count() == 2
    shot("P1-pending")


def upgrades():
    fresh()
    click('[data-nav-mod="assets"]')
    click('[data-asset-cat="objects"]')
    for key in ("RAG", "MODEL", "OFFICE"):
        target = loc(f'[data-upgrade-deps="OBJ-{key}-01"]')
        target.locator("xpath=ancestor::details/summary").click()
    shot("UX5-dependencies")
    click('[data-upgrade-deps="OBJ-OFFICE-01"]')
    click('[data-nav-mod="eval"]')
    open_task()
    step(3)
    assert loc("#btn-run-trial").is_disabled()
    step(2)
    click("#recheck-deps")
    step(3)
    assert loc("#btn-run-trial").is_disabled()
    assert loc("#btn-go-import-for-task").is_visible()
    shot("UX5-upgrade")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME"))
    cases = [
        ledger,
        inherited,
        quarantine,
        revision,
        actions,
        environment,
        handoff,
        pending,
        upgrades,
    ]
    if os.getenv("BASELINE"):
        cases = []
    if os.getenv("FOCUS"):
        cases = [f for f in cases if f.__name__ in os.environ["FOCUS"].split(",")]
        assert cases
    else:
        for group in "ABC":
            roundtrip(group)
    for test in cases:
        print(test.__name__)
        test()
    browser.close()
