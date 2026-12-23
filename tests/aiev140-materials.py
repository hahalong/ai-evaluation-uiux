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


def sign():
    step(4)
    click("#btn-confirm-tech")
    click("#btn-wiz-save")
    role("biz_owner")
    click("#btn-confirm-biz")
    role("eval_owner")
    assert loc("#btn-freeze-plan").is_enabled()


def freeze():
    sign()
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


def register(flow, outcome):
    click("#btn-back-task-list")
    click('[data-eval-tab="runs"]')
    click('[data-runs-sub="ledger"]')
    click("#btn-sim-import")
    click("#manifest-quick-box summary")
    select("#import-task", task)
    fill("#import-flow", flow)
    select("#import-outcome", outcome)
    click("#btn-op011-register")
    return loc("tr").filter(has_text=flow).locator("[data-verify-import]")


def reopen():
    click('[data-eval-tab="tasks"]')
    open_task()
    step(3)


def switch_package(new_first=False):
    setup()
    step(3)
    if new_first:
        click("#btn-wiz-save")
        register("FLOW-2026-003-07", "ok").click()
        reopen()
    original = loc("#material-check").inner_text()
    click("#btn-run-trial")
    sign()
    click("#btn-wiz-save")
    flow = "FLOW-2026-003-08" if new_first else "FLOW-2026-003-02"
    verify = register(flow, "fail")
    package = verify.get_attribute("data-verify-import")
    reopen()
    assert loc("#material-check").inner_text() == original
    step(4)
    assert loc("#btn-freeze-plan").is_enabled()
    click("#btn-back-task-list")
    click('[data-eval-tab="runs"]')
    click('[data-runs-sub="ledger"]')
    verify.click()
    reopen()
    assert loc("#material-check").inner_text() == "PRE-" + package != original
    name = "P1-A-new" if new_first else "P1-A-seed"
    if os.getenv("MULTIPACK_BASELINE"):
        assert "试评有效（" in loc("#main-content").inner_text()
        step(4)
        click("#btn-freeze-plan")
        assert "已冻结" in loc(".state-strip").inner_text()
    else:
        assert "试评有效（" not in loc("#main-content").inner_text()
        assert "材料核验号已变更" in loc("#main-content").inner_text()
        step(4)
        assert loc("#btn-freeze-plan").is_disabled()
        shot(name + "-blocked")
        step(3)
        click("#btn-run-trial")
        step(4)
        assert loc("#btn-freeze-plan").is_disabled()
        assert "待 赵经理" in loc("#main-content").inner_text()
        freeze()
    step(5)
    assert loc("#step5-import-select").input_value() == package
    shot(name + "-frozen")


def frozen_package():
    setup()
    step(3)
    original = loc("#material-check").inner_text()
    original_label = loc("#material-check").locator("..").inner_text()
    click("#btn-run-trial")
    freeze()
    step(5)
    click("#btn-start-run")
    assert "4/4" in loc("#coverage").inner_text()
    step(5)
    click("#newRecord")
    click("#btn-fill-manifest-demo")
    data = json.loads(loc("#manifestText").input_value())
    data["records"] = [dict(data["records"][0], sample_or_case_ref="CASE-FILE-002")]
    fill("#manifestText", json.dumps(data))
    click("#review-submit")
    verify = loc("tr").filter(has_text=data["flow_id"]).locator("[data-verify-import]")
    supplement = verify.get_attribute("data-verify-import")
    verify.click()
    reopen()
    baseline = bool(os.getenv("MULTIPACK_BASELINE"))
    assert loc("#material-check").inner_text() == ("PRE-" + supplement if baseline else original)
    shot("P1-B-source")
    step(2)
    click("#btn-new-plan-rev")
    step(3)
    click("#reuse-material")
    verify = loc("[data-verify-import]")
    copied = verify.get_attribute("data-verify-import")
    verify.click()
    click('[data-eval-tab="tasks"]')
    open_task(task + "-R2")
    step(3)
    assert loc("#material-check").inner_text() == "PRE-" + copied
    assert "PRE-" + copied not in (original, "PRE-" + supplement)
    if not baseline:
        digest = original_label.split("摘要 ")[1].split(" · ")[0]
        assert digest in loc("#material-check").locator("..").inner_text()
    click("#btn-run-trial")
    freeze()
    step(5)
    click("#btn-start-run")
    assert ("1/4" if baseline else "4/4") in loc("#coverage").inner_text()
    shot("P1-B-revision")
    click("#btn-back-task-list")
    open_task()
    step(6)
    assert "4/4" in loc("#coverage").inner_text()
    step(5)
    click("#btn-start-run")
    assert "1/4" in loc("#coverage").inner_text()
    if not baseline:
        step(3)
        assert loc("#material-check").inner_text() == original
        shot("P1-B-after-adoption")


def batch(mode):
    click("#batch-score")
    select("#batch-mode", mode)
    click("#review-submit")


def toggle_environment():
    click('[data-env-plan="ENV-WEB-01"]')


def save_reopen():
    click("#btn-wiz-save")
    click("#btn-back-task-list")
    open_task("TASK-2026-005")


def start_pdf(width=1440):
    fresh(width)
    if loc("#btn-mobile-nav").is_visible():
        click("#btn-mobile-nav")
    click('[data-nav-mod="eval"]')
    click("#btn-new-formal")
    click('[data-pick-suite="ST-OFFICE-PDF"]')
    step(3)
    click("#btn-run-trial")


def changes():
    for width, env_first in [(320, False), (820, True), (1440, False)]:
        start_pdf(width)
        sign()
        save_reopen()
        step(2)
        batch("人工")
        batch("自动")
        step(3)
        assert "试评有效（" in loc("#main-content").inner_text()
        step(4)
        assert loc("#btn-freeze-plan").is_disabled()
        assert not loc("#plan-diff").count()
        shot(f"UX2-restored-{width}")
        sign()
        save_reopen()
        step(2)
        if env_first:
            toggle_environment()
        batch("人工")
        if not env_first:
            toggle_environment()
        step(3)
        click("#btn-run-trial")
        save_reopen()
        role("biz_owner")
        step(4)
        diff = loc("#plan-diff").inner_text()
        assert "环境计划" in diff and "评分方式" in diff and diff.count("人工") >= 3, diff
        assert loc("#btn-confirm-biz").is_enabled()
        shot(f"UX4-both-{width}")
        role("eval_owner")
        step(2)
        if env_first:
            batch("自动")
        else:
            toggle_environment()
        save_reopen()
        step(4)
        diff = loc("#plan-diff").inner_text()
        assert ("评分方式" in diff) != env_first and ("环境计划" in diff) == env_first, diff
        shot(f"UX4-undo-{width}")


def single_signatures():
    for signer in ("biz_owner", "eval_owner", "both"):
        for env_first in (False, True):
            width = 820 if env_first else 320
            start_pdf(width)
            step(4)
            if signer == "both":
                sign()
            else:
                role(signer)
                click("#btn-confirm-biz" if signer == "biz_owner" else "#btn-confirm-tech")
                role("eval_owner")
                assert loc("#btn-freeze-plan").is_disabled()
            save_reopen()
            step(2)
            if env_first:
                toggle_environment()
            batch("人工")
            if not env_first:
                toggle_environment()
            step(3)
            click("#btn-run-trial")
            save_reopen()
            role("eval_owner" if signer == "eval_owner" else "biz_owner")
            step(4)
            diff = loc("#plan-diff").inner_text()
            key = f"sign-{signer}-{width}"
            shot(key)
            assert "环境计划" in diff and "评分方式" in diff and diff.count("人工") >= 3, diff
            assert loc("#btn-freeze-plan").is_disabled()
            role("eval_owner")
            step(2)
            if env_first:
                batch("自动")
            else:
                toggle_environment()
            save_reopen()
            role("eval_owner" if signer == "eval_owner" else "biz_owner")
            step(4)
            diff = loc("#plan-diff").inner_text()
            assert ("评分方式" in diff) != env_first and ("环境计划" in diff) == env_first, diff
            shot(key + "-undo")


def separate_signatures():
    start_pdf()
    sign()
    step(2)
    batch("人工")
    step(3)
    click("#btn-run-trial")
    step(4)
    role("biz_owner")
    click("#btn-confirm-biz")
    role("eval_owner")
    step(2)
    toggle_environment()
    step(3)
    click("#btn-run-trial")
    save_reopen()
    step(4)
    for signer in ("biz_owner", "eval_owner"):
        role(signer)
        diff = loc("#plan-diff").inner_text()
        assert "环境计划" in diff and ("评分方式" in diff) == (signer == "eval_owner"), diff
        shot("resign-" + signer)
    sign()
    assert not loc("#plan-diff").count()


def restored_fields():
    for key in ("score", "threshold"):
        start_pdf()
        sign()
        step(2)
        before = loc("#fingerprint").inner_text()
        if key == "score":
            select("#score-M-FACT", "SCR-OFFICE-GEN-JUDGE")
        else:
            fill("#accThreshold", "75")
        assert before != loc("#fingerprint").inner_text()
        step(3)
        assert "试评有效（" not in loc("#main-content").inner_text()
        step(2)
        if key == "score":
            select("#score-M-FACT", "默认")
        else:
            fill("#accThreshold", "70")
        save_reopen()
        step(2)
        restored = loc("#fingerprint").inner_text()
        step(3)
        shot("restored-" + key)
        assert before == restored
        assert "试评有效（" in loc("#main-content").inner_text()
        step(4)
        assert not loc("#plan-diff").count()
        assert loc("#btn-freeze-plan").is_disabled()
        sign()


def qualification():
    start_pdf()
    sign()
    step(2)
    batch("人工")
    batch("自动")
    step(3)
    assert "试评有效（" in loc("#main-content").inner_text()
    for expired in (True, False):
        click("#btn-demo-drawer")
        click("#flag-qualExpired")
        click('.drawer-footer [data-close="demo-drawer"]')
        status = loc(".kpi-sub").filter(has_text="试评状态").inner_text()
        shot("qual-expired" if expired else "qual-restored")
        assert "完整摘要不符" not in status, status
        assert loc("#btn-run-trial").is_disabled() == expired
        assert ("资格已过期" if expired else "试评有效（") in status, status


def switch_drift(task_id=task):
    click("#btn-wiz-save")
    click("#btn-back-task-list")
    role("qa_auditor")
    if loc("#btn-mobile-nav").is_visible():
        click("#btn-mobile-nav")
    click('[data-nav-mod="assets"]')
    click('[data-asset-cat="scoring"]')
    click('[data-asset-sub="drift"]')
    click("#ext-p06-toggle-susp")
    role("eval_owner")
    if loc("#btn-mobile-nav").is_visible():
        click("#btn-mobile-nav")
    click('[data-nav-mod="eval"]')
    open_task(task_id)
    step(3)


def no_scorers(count):
    batch("人工")
    controls = loc('#gateForm select[id^="score-"]')
    assert controls.count() == count
    for control in controls.all():
        control.select_option("")
    assert all(item.input_value() == "" for item in controls.all())


def manual_records():
    for signed, width in [(False, 320), (True, 820), (True, 1440)]:
        setup()
        no_scorers(4)
        click("#btn-wiz-save")
        click("#btn-back-task-list")
        open_task()
        step(3)
        assert loc("#btn-run-trial").is_disabled()
        package = upload(7)
        if signed:
            click("#btn-run-trial")
            sign()
        switch_drift()
        page.set_viewport_size({"width": width, "height": 1024})
        assert loc("#material-check").inner_text() == "PRE-" + package
        shot(f"manual-records-{width}")
        assert loc("#btn-run-trial").is_enabled()
        assert "无需自动裁判" in loc(".preflight-grid").inner_text()
        if not signed:
            click("#btn-run-trial")
            sign()
        else:
            assert "试评有效（" in loc("#main-content").inner_text()
            step(4)
        assert loc("#btn-freeze-plan").is_enabled()
        click("#btn-freeze-plan")
        assert "已冻结" in loc(".state-strip").inner_text()
        step(5)
        assert loc("#btn-start-run").is_enabled()
        shot(f"manual-frozen-{width}")


def manual_expiry():
    start_pdf()
    step(1)
    click('[data-path-card="人工执行"]')
    fill("#prepare", "双盲评审 · 每份文档独立记录依据")
    step(2)
    mode("纯人工执行＋独立评审")
    no_scorers(3)
    select("#protocol-M-FACT", "")
    step(3)
    assert "人工评分须指定协议" in loc("#main-content").inner_text()
    assert loc("#btn-run-trial").is_disabled()
    shot("manual-missing-protocol")
    step(2)
    select("#protocol-M-FACT", "双盲 v1 · 页码与依据")
    step(3)
    click("#btn-wiz-save")
    click("#btn-demo-drawer")
    click("#flag-qualExpired")
    click('.drawer-footer [data-close="demo-drawer"]')
    shot("manual-expired")
    assert loc("#btn-run-trial").is_enabled()
    click("#btn-run-trial")
    sign()
    save_reopen()
    step(4)
    assert loc("#btn-freeze-plan").is_enabled()
    click("#btn-freeze-plan")
    assert "已冻结" in loc(".state-strip").inner_text()
    shot("manual-expired-frozen")


def selected_judge():
    for kind, scorer, blocked in [
        ("自动", "SCR-OFFICE-GEN-JUDGE", True),
        ("混合", "SCR-OFFICE-GEN-JUDGE", True),
        ("自动", "SCR-LLM-FACT-01", False),
    ]:
        start_pdf()
        step(2)
        no_scorers(3)
        select("#score-M-FACT", scorer)
        select("#mode-M-FACT", kind)
        step(3)
        click("#btn-run-trial")
        sign()
        switch_drift("TASK-2026-005")
        assert loc("#btn-run-trial").is_disabled() == blocked
        shot("judge-" + (kind if blocked else "other"))
        step(4)
        assert loc("#btn-freeze-plan").is_disabled() == blocked
        if blocked:
            switch_drift("TASK-2026-005")
            assert loc("#btn-run-trial").is_enabled()
            step(4)
            assert loc("#btn-freeze-plan").is_enabled()


def default_judge():
    for width in (320, 1440):
        start_pdf(width)
        step(2)
        batch("人工")
        hint = loc("#judge-M-FACT")
        assert not hint.is_visible()
        select("#mode-M-FACT", "自动")
        assert hint.is_visible() and "SCR-OFFICE-GEN-JUDGE@v1.0" in hint.inner_text()
        shot(f"default-judge-{width}")
        select("#score-M-FACT", "SCR-LLM-FACT-01")
        assert not hint.is_visible()
        select("#score-M-FACT", "默认")
        step(3)
        click("#btn-run-trial")
        sign()
        switch_drift("TASK-2026-005")
        assert loc("#btn-run-trial").is_disabled()
        assert "资格已暂停，影响 M-FACT 关键事实与数字准确率" in loc("#main-content").inner_text()
        shot(f"default-blocked-{width}")


def pdf_scope():
    for kind, cases, omit, valid in [
        ("manual", False, False, 0),
        ("manual", True, False, 0),
        ("auto", False, False, 120),
        ("auto", True, False, 121),
        ("auto", False, True, 119),
        ("mixed", False, False, 0),
    ]:
        start_pdf()
        if kind == "manual":
            step(1)
            click('[data-path-card="人工执行"]')
            fill("#prepare", "双盲评审 · 每份文档独立记录依据")
        step(2)
        if not cases:
            select("#wiz-caseset", "")
        if kind == "manual":
            mode("纯人工执行＋独立评审")
            no_scorers(3)
        elif kind == "mixed":
            select("#mode-M-FACT", "混合")
            select("#protocol-M-FACT", "双盲 v1 · 页码与依据")
        step(3)
        click("#btn-run-trial")
        freeze()
        step(5)
        ids = [f"DS-OFFICE-PDF-S{i:02}" for i in range(1, 121)]
        if cases:
            ids += ["CASE-OFF-001", "CASE-OFF-002"]
        total = len(ids)
        label = f"pdf-{kind}-{total}" + ("-omit" if omit else "")
        assert f"0/{total}" in loc("#main-content").inner_text()
        click("#btn-enter-running")
        if omit:
            loc("#omit-rag-receipt").check()
        click("#btn-finish-run")
        coverage = loc("#coverage").inner_text()
        loc("#coverage").scroll_into_view_if_needed()
        page.screenshot(path=out / (label + ".png"))
        rows = loc("tr:has([data-view-evidence]) td:first-child").all_inner_texts()
        click("#snapshot-export")
        with page.expect_download() as dl:
            click("#review-submit")
        report = dl.value.path().read_text()
        click("#btn-goto-ci-gate")
        select("#ext-p08-task", "TASK-2026-005")
        payload = loc("[data-gate-payload]")
        data = json.loads(payload.get_attribute("data-gate-payload"))
        payload.scroll_into_view_if_needed()
        page.screenshot(path=out / (label + "-gate.png"))
        assert not errors, errors
        assert rows == ids, (coverage, rows[:3], data["gate_pass"])
        assert [s.split(" | ")[0] for s in report.splitlines() if " | " in s] == ids
        assert f"{valid}/{total}" in coverage and f"必测有效覆盖：{valid}/{total}" in report
        verdict = "通过" if valid == total else "暂不能判定"
        assert "总体结论：" + verdict in report and data["verdict"] == verdict
        assert data["manual_batch_id"] is None and data["missing_count"] == total - valid
        assert data["gate_pass"] == data["snapshot_gate_pass"] == (valid == total)
        assert data["dataset_coverage"] == f"{min(valid, 120)}/120"
        assert data["caseset_coverage"] == (f"{max(valid-120, 0)}/2" if cases else "0/0")
        print("PASS", label, coverage, data["gate_pass"])
        if omit or (kind == "manual" and not cases):
            click('[data-nav-mod="eval"]')
            click('[data-eval-tab="tasks"]')
            open_task("TASK-2026-005")
            step(5)
            click("#btn-enter-running")
            click("#btn-finish-run")
            assert loc("tr:has([data-view-evidence]) td:first-child").all_inner_texts() == ids
            click("#btn-goto-ci-gate")
            select("#ext-p08-task", "TASK-2026-005")
            again = json.loads(payload.get_attribute("data-gate-payload"))
            assert again["snapshot_id"] == "SNAP-TASK-2026-005-r2"
            assert again["missing_count"] == (0 if omit else 120)
            assert again["gate_pass"] == omit
            print("PASS", label + "-rerun", again["dataset_coverage"], again["gate_pass"])


def thresholds():
    start_pdf()
    step(2)
    fill("#accThreshold", "75")
    step(3)
    click("#btn-run-trial")
    freeze()
    for width in (1440, 820, 320):
        page.set_viewport_size({"width": width, "height": 1024})
        assert ">70%" in loc("#plan-business-rule").inner_text()
        assert "> 75%" in loc("#plan-gate-rule").inner_text()
        shot(f"thresholds-{width}")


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
        switch_package,
        frozen_package,
        changes,
        single_signatures,
        separate_signatures,
        restored_fields,
        qualification,
        manual_records,
        manual_expiry,
        selected_judge,
        default_judge,
        pdf_scope,
        thresholds,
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
        if test is switch_package:
            switch_package(new_first=True)
    browser.close()
