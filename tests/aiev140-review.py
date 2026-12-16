"""Offline regression paths for the joint review of AIEV-140."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = Path(os.environ.get("EVIDENCE", "evidence-140"))
out.mkdir(parents=True, exist_ok=True)
pw = sync_playwright().start()
browser = pw.chromium.launch(executable_path=os.getenv("CHROME"))
page = browser.new_page(offline=True, viewport={"width": 1280, "height": 960})
page.set_default_timeout(10000)
errors = []
page.on("pageerror", lambda err: errors.append(str(err)))
page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
loc = page.locator
click = page.click
select = page.select_option
fill = page.fill


def fresh(width=1280, height=960):
    page.set_viewport_size(dict(width=width, height=height))
    page.goto((root / "dist/aiev94-v1.4/index.html").as_uri())


def role(key):
    select("#role-select", key)


def go(ref):
    if loc("#btn-mobile-nav").is_visible():
        click("#btn-mobile-nav")
    click("#btn-nav-roadmap")
    if not loc(f'[data-rm-open="{ref}"]').count():
        click("#btn-rm-toggle-scope")
    click(f'[data-rm-open="{ref}"]')


def body():
    return loc("body").inner_text()


def shot(name):
    assert not errors, errors
    page.screenshot(path=out / (name + ".png"), full_page=False)
    print("PASS", name, flush=True)


fresh()
go("P11-UI-03")
retry = '[data-ext-trg-retry="TRG-103"]'
page.evaluate("() => {window.retry = document.querySelector('[data-ext-trg-retry]').onclick}")
click(retry)
run = "RUN-TASK-2026-005-1"
assert run in body() and "已预留 ¥140" in body()
page.evaluate("window.retry()")
shot("PM-P1-5-trigger")
go("P11-UI-04")
row = loc("tr").filter(has_text=run)
assert row.count() == 1 and all(x in row.inner_text() for x in ("SUB-02", "ST-RAG-STD v2.0", "运行中"))
shot("PM-P1-5-run")
go("P08-UI-07")
assert loc("#ext-p08-task option").count() == 6
select("#ext-p08-task", "TASK-2026-005")
assert run in body() and "SNAPSHOT_NOT_PUBLISHED" in body()
shot("PM-P1-5-ci")
go("P14-UI-04")
reserved = loc("tr").filter(has_text=run)
assert reserved.count() == 1 and "¥ 140" in reserved.inner_text()
shot("PM-P1-5-reservation")

fresh()
go("P11-UI-02")
click('[data-ext-sub-edit="SUB-02"]')
go("P11-UI-03")
for who, reason in [("reviewer", "403"), ("eval_owner", "双签失效")]:
    role(who)
    click(retry)
    assert reason in body() and loc(retry).is_visible() and "已预留 ¥140" not in body()
    shot("PM-P0-2-" + who)
go("P08-UI-07")
assert loc("#ext-p08-task option").count() == 5
go("P14-UI-04")
assert "RSV-TRG-103" not in body()
go("P11-UI-02")
click('[data-ext-sub-eval-auth="SUB-02"]')
assert loc('[data-ext-sub-toggle="SUB-02"]').is_disabled()
role("biz_owner")
click('[data-ext-sub-biz-auth="SUB-02"]')
role("eval_owner")
go("P11-UI-03")
click(retry)
assert loc(retry).is_visible() and "已预留 ¥140" not in body()
go("P11-UI-02")
click('[data-ext-sub-toggle="SUB-02"]')
go("P11-UI-03")
role("reviewer")
click(retry)
assert loc(retry).is_visible() and "403" in body()
role("eval_owner")
# Exercise the budget boundary using only the local synthetic ledger.
page.evaluate("() => {AI_EVAL_EXT_MODULE.getState().p14Budgets[0].total = 8300}")
click(retry)
assert loc(retry).is_visible() and "预算复检未通过" in body()
page.evaluate("() => {AI_EVAL_EXT_MODULE.getState().p14Budgets[0].total = 10000}")
click(retry)
assert run in body()
shot("PM-P0-2-reauthorized")

fresh()
role("admin")
go("P13-UI-04")
toggle = '[data-toggle-bind="0"]'
click(toggle)
fill("#rv-reason", "项目结束")
click("#m-rv-confirm")
click('[data-edit-bind="0"]')
assert loc("#bm-pack").is_disabled()
shot("PM-P1-1")
click("#m-bm-save")
assert "恢复绑定" in loc(toggle).inner_text()
role("eval_owner")
go("P08-UI-04")
assert not loc("[data-view-evidence]").count()
click("#snapshot-export")
assert "403" in body()
shot("PM-P0-1-denied")
role("admin")
go("P13-UI-04")
click(toggle)
role("eval_owner")
go("P08-UI-04")
click("#snapshot-export")
with page.expect_download() as dl:
    click("#review-submit")
assert dl.value.suggested_filename == "SNAP-TASK-2026-001-r1.txt"
shot("PM-P0-1-restored")

fresh()
role("admin")
go("P13-UI-04")
click("#btn-open-bind-new")
select("#bm-task", "TASK-2026-001")
assert loc("#bm-pack").is_disabled()
select("#bm-task", "TASK-2026-003")
assert loc("#bm-pack").is_disabled()
select("#bm-biz", "孙经理")
select("#bm-eval", "马工")
click("#m-bm-save")
go("P13-UI-05")
for who, task, action, result in [
    ("eval_owner", "003", "freeze", "不能冻结"),
    ("eval_successor", "003", "freeze", "校验通过"),
    ("sys_tech", "001", "export", "无报告导出权限"),
]:
    select("#ext-p13-dr", who)
    select("#ext-p13-dt", "TASK-2026-" + task)
    select("#ext-p13-da", action)
    click("#ext-p13-run-diag")
    assert result in body()
    shot("PM-P1-3-" + who)
role("sys_tech")
go("P08-UI-04")
click("#snapshot-export")
assert "403" in body()
role("biz_owner")
go("P12-UI-01")
assert "绑定业务负责人：孙经理" not in body()
for who, owner, button in [
    ("biz_successor", "孙经理", "#btn-confirm-biz"),
    ("eval_successor", "马工", "#btn-confirm-tech"),
]:
    role(who)
    go("P12-UI-01")
    assert "负责人：" + owner in body(), body()[-1100:]
    shot("PM-P1-2-" + who)
    click("[data-ov-todo]")
    click(button)
click("#btn-freeze-plan")
assert "已冻结" in loc(".state-strip").inner_text()
shot("PM-P1-2-frozen")

fresh()
go("P09-UI-01")
base, cand = ["SNAP-TASK-2026-" + num + "-r1" for num in ("001", "004")]
select("#base", base)
select("#variable", "数据集")
text = loc("tr").filter(has_text=cand).first.inner_text()
assert all(x in text for x in ("不可比", "禁止正式归因", "已配对 0", "未配对 6", "未知 2")), text
shot("PM-P1-4-compare")
click("#ext-p09-new")
fill("#ext-p09-c-name", "跨数据集")
fill("#ext-p09-c-var", "数据集")
select("#ext-p09-c-base", base)
select("#ext-p09-c-cand", cand)
click("#ext-p09-create-submit")
assert "不可比" in loc("tr").filter(has_text="跨数据集").inner_text()
go("P09-UI-03")
assert "不可比" in body() and "禁止" in body() and "2 / 0" in body()
shot("PM-P1-4-report")

# UX01
fresh()
go("P05-UI-03")
assert "2/2" in loc("#coverage").inner_text() and "0 项缺失" in loc("#coverage").inner_text()
click('[data-view-evidence="0"]')
assert "有效（非正式）" in loc("#modal-card").inner_text()
click("#m-close")
shot("UX01")

# UX02 / UX06
for width in (320, 820, 1280):
    fresh(width)
    click("#ov-new-task")
    fill("#wiz-name", "回到装配页")
    click("#btn-manual-assemble")
    select("#wiz-dataset", "DS-OFFICE-GEN")
    select("#wiz-caseset", "CS-OFFICE-01")
    click("#btn-step2-fill-asset")
    assert "TASK-2026-005" in body()
    if width != 820:
        role("biz_owner")
        click("#review-submit")
        role("eval_owner")
    click("#btn-return-task-draft")
    assert loc("#wiz-dataset").input_value() == "DS-OFFICE-GEN"
    assert loc("#wiz-caseset").input_value() == "CS-OFFICE-01"
    assert "TASK-2026-005" in body() and "回到装配页" in body() and "OfficeAgent · 研发知行" in body()
    shot("UX02-" + str(width))
    click("#btn-wiz-save")
    click("#btn-back-task-list")
    click('button[data-open-task="TASK-2026-005"]')
    assert loc("#wiz-dataset").input_value() == "DS-OFFICE-GEN"
    shot("UX06-" + str(width))

# UX03
fresh()
go("P04-UI-05")
click('[data-view-evidence="0"]')
assert "SMP-" in loc("#modal-card").inner_text()
shot("UX03-pdf")
click("#m-close")
click('button[data-open-task="TASK-2026-003"]')
assert loc("#btn-freeze-plan").is_disabled() and "待 赵经理 本人确认" in body() and "未开始" in body()
shot("UX03-pending")

# UX04
fresh(320, 740)
click("#btn-ai-toggle")
for question in ("有哪些安全红线？", "哪些要人工确认？"):
    fill("#ai-sidebar-input", question)
    click("#ai-sidebar-send")
assert loc(".copilot-msg-user").count() == 2
assert loc(".copilot-msg-ai").count() >= 2
log = loc("#copilot-chat-log")
assert log.evaluate("el=>el.clientHeight") >= 180
for i, msg in enumerate([loc(".copilot-msg-user").first, loc(".copilot-msg-ai").last]):
    msg.scroll_into_view_if_needed()
    assert msg.evaluate("el=>el.getBoundingClientRect().top < innerHeight && el.getBoundingClientRect().bottom > 0")
    shot("UX04-" + str(i))
loc("#ai-sidebar-input").scroll_into_view_if_needed()
click("#btn-close-ai")
assert not log.is_visible()

# UX05
for width in (1024, 1280, 1440):
    fresh(width)
    for who in ("eval_owner", "sys_tech"):
        role(who)
        assert loc(".brand-sub").evaluate("el => el.clientWidth >= el.scrollWidth && el.clientHeight >= el.scrollHeight")
        for btn in loc(".topbar button:visible, #role-select").all():
            btn.click(trial=True)
            assert btn.evaluate("el => el.getBoundingClientRect().right <= innerWidth")
    shot("UX05-" + str(width))

# UX07
fresh()
click('[data-nav-mod="eval"]')
click('[data-open-task="TASK-MANDATORY"]')
assert "1/2" in loc("#coverage").inner_text()
go("P08-UI-02")
assert "3/4" in loc("#coverage").inner_text()
shot("UX07")

# UX08
fresh()
click("#btn-nav-roadmap")
for status, count in [("pending", 52), ("completed", 6), ("ALL", 58)]:
    select("#rm-status", status)
    assert loc("table [data-rm-open]").count() == count
select("#rm-mod", "P11")
select("#rm-status", "pending")
assert loc("table [data-rm-open]").count() == 6
click("#btn-rm-toggle-scope")
assert not loc("#rm-status").count() and loc("[data-rm-open]").count() == 89
loc("#btn-rm-toggle-scope").scroll_into_view_if_needed()
shot("UX08")
click("#btn-rm-toggle-scope")
assert loc("#rm-status").input_value() == "ALL"

# UX09
for width in (320, 768, 820, 1024, 1440):
    fresh(width)
    go("P01-UI-01")
    click("#btn-new-caseset")
    assert loc("#meta-name:focus").count()
    for key in ("Shift+Tab", "Shift+Tab", "Tab", "Tab"):
        page.keyboard.press(key)
        assert loc("#modal-card :focus").count()
    click("#review-submit")
    assert loc('#meta-name[aria-invalid=true]:focus').count()
    assert loc("#meta-name").get_attribute("aria-describedby") == "meta-name-error"
    shot("UX09-" + str(width))
    click("#review-close")
    assert loc("#btn-new-caseset:focus").count()

# UX10
fresh()
go("P01-UI-02")
cards = loc("[data-cs-card] .mono")
before = cards.all_inner_texts()
click("#batch")
select("#bi-target-mode", "new")
fill("#meta-name", "导入演练")
select("#meta-object", "OBJ-OFFICE-01")
click("#btn-bi-next")
loc("#file").set_input_files(root / "tests/aiev128/samples/cases.csv")
click("#btn-bi-next")
assert "隔离" in loc("#reviewRows").inner_text()
click("#btn-bi-next")
click("#btn-bi-finish")
go("P01-UI-01")
loc("[data-cs-card]").filter(has_text="导入演练").click()
assert cards.all_inner_texts()[1:] == before and len(before) == 6
assert loc("tr").filter(has_text="表格导入").count() == 3
assert "C-04" not in body()
shot("UX10")
# Follow-up review of ca5b99a
import json


def reassign(number):
    role("admin")
    go("P13-UI-04")
    loc("tr").filter(has_text="TASK-2026-" + number).locator("[data-edit-bind]").click()
    select("#bm-biz", "孙经理")
    select("#bm-eval", "马工")
    click("#m-bm-save")
    role("eval_successor")


def step(n):
    click(f'[data-goto-step="{n}"]')


def gate():
    go("P08-UI-07")
    select("#ext-p08-task", "TASK-2026-005")
    return json.loads(loc("[data-gate-payload]").get_attribute("data-gate-payload"))


# PM P0-A
fresh()
reassign("001")
go("P08-UI-04")
step(4)
assert "绑定人：林工" in body() and "绑定人：赵经理" in body()
step(2)
click("#btn-new-plan-rev")
step(3)
click("#btn-run-trial")
step(4)
assert "绑定人：马工" in body() and "绑定人：孙经理" in body()
role("eval_owner")
assert not loc("#btn-confirm-tech").count()
role("biz_owner")
assert not loc("#btn-confirm-biz").count()
role("eval_successor")
click("#btn-confirm-tech")
assert loc("#btn-freeze-plan").is_disabled()
role("biz_successor")
click("#btn-confirm-biz")
role("eval_successor")
assert "已本人确认（马工）" in body() and "已本人确认（孙经理）" in body()
click("#btn-freeze-plan")
assert "已冻结" in loc(".state-strip").inner_text()
shot("R2-P0-A-revision")
go("P08-UI-04")
step(4)
assert "绑定人：林工" in body() and "绑定人：赵经理" in body()
shot("R2-P0-A-original")

# PM P0-B and P1-B
for owner in ("eval_owner", "admin"):
    fresh()
    role(owner)
    go("P11-UI-03")
    click('[data-ext-trg-retry="TRG-103"]')
    role("eval_owner")
    go("P11-UI-04")
    click('[data-open-task="TASK-2026-005"]')
    assert "150 样本 ＋ 2 用例" in body() and "CASE-RAG-002" in body()
    click("#btn-finish-run")
    assert "152/152" in loc("#coverage").inner_text()
    assert "CASE-RAG-001" in body() and "CASE-RAG-002" in body() and "SMP-NEW-01" not in body()
    assert loc("[data-view-evidence]").count() == 152
    shot("R2-P0-B-report-" + owner)
    data = gate()
    assert data["gate_pass"] and data["dataset_coverage"] == "150/150" and data["caseset_coverage"] == "2/2"
    shot("R2-P0-B-gate-" + owner)
    go("P11-UI-04")
    click('[data-open-task="TASK-2026-005"]')
    step(5)
    assert "已完成 152/152" in body()
    click("#btn-enter-running")
    go("P11-UI-04")
    row = loc("tr").filter(has_text="TRG-103")
    original, current = [row.locator(f"[data-{k}-run]").inner_text() for k in ("origin", "current")]
    assert "RUN-TASK-2026-005-1" in original and "已完成" in original and "005-r1" in original
    assert "RUN-TASK-2026-005-2" in current and "运行中" in current and "未出报" in current
    shot("R2-P1-B-live-" + owner)
    data = gate()
    assert data["active_run_id"] == "RUN-TASK-2026-005-2" and not data["gate_pass"]
    go("P11-UI-04")
    click('[data-open-task="TASK-2026-005"]')
    loc("#omit-rag-receipt").check()
    click("#btn-finish-run")
    assert "151/152" in loc("#coverage").inner_text()
    data = gate()
    assert not data["gate_pass"] and data["caseset_coverage"] == "1/2" and data["missing_count"] == 1
    assert "MISSING_REQUIRED_RESULT" in data["reason_codes"]
    shot("R2-P0-B-missing-" + owner)
    go("P11-UI-04")
    assert "005-r1" in row.locator("[data-origin-run]").inner_text()
    assert "005-r2" in row.locator("[data-current-run]").inner_text()
    shot("R2-P1-B-history-" + owner)
    go("P14-UI-04")
    assert loc("tr").filter(has_text="RSV-TRG-103").count() == 1
    assert "RUN-TASK-2026-005-1" in body() and "RUN-TASK-2026-005-2" not in body()

# PM P1-A
fresh()
reassign("003")
go("P12-UI-01")
click("[data-ov-todo]")
click("#btn-confirm-tech")
role("biz_successor")
click("#btn-confirm-biz")
role("eval_successor")
click("#btn-freeze-plan")
step(5)
click("#newRecord")
assert loc("#manifestText").is_visible()
click("#review-close")
click("#btn-start-run")
step(5)
role("eval_owner")
assert loc("#btn-go-import-for-task").is_disabled() and loc("#newRecord").is_disabled()
role("eval_successor")
click("#btn-go-import-for-task")
click("#btn-fill-manifest-demo")
assert loc("#review-submit").is_enabled(), loc("#report").inner_text()
shot("R2-P1-A-import")
click("#review-submit")
verify = loc("[data-verify-import]").first
assert verify.is_enabled()
role("eval_owner")
assert verify.is_disabled()
hint = loc("#" + verify.get_attribute("aria-describedby"))
assert "仅当前绑定的评测负责人可核验" in hint.inner_text()
hint.focus()
shot("R2-P1-A-denied")
role("eval_successor")
verify.click()
assert "核验通过" in body()
shot("R2-P1-A-verified")
go("P12-UI-01")
click('button[data-open-task="TASK-2026-003"]')
step(5)
assert loc("#btn-start-run").is_enabled()
click("#btn-start-run")
assert "SNAP-TASK-2026-003-r2" in body()
shot("R2-P1-A-r2")

# UX06 from Recent tasks
for width in (320, 820, 1280):
    fresh(width)
    click("#ov-new-task")
    fill("#wiz-name", "概览继续装配")
    click("#btn-manual-assemble")
    select("#wiz-dataset", "DS-OFFICE-GEN")
    click("#btn-wiz-save")
    for tag in ("strong", "button"):
        go("P12-UI-01")
        click(f'{tag}[data-open-task="TASK-2026-005"]')
        assert loc("#wiz-dataset").input_value() == "DS-OFFICE-GEN"
        shot(f"R2-UX06-{width}-{tag}")
    go("P12-UI-01")
    click('button[data-open-task="TASK-2026-003"]')
    assert loc("#btn-freeze-plan").is_visible()
    go("P12-UI-01")
    click('strong[data-open-task="TASK-2026-001"]')
    assert "3/4" in loc("#coverage").inner_text()

# Follow-up review of f3489e2
def open_003():
    go("P12-UI-01")
    click('button[data-open-task="TASK-2026-003"]')


def assigned_import(width=1280):
    fresh(width)
    reassign("003")
    open_003()
    click("#btn-confirm-tech")
    role("biz_successor")
    click("#btn-confirm-biz")
    role("eval_successor")
    click("#btn-freeze-plan")
    step(5)
    click("#btn-start-run")
    assert "4/4" in loc("#coverage").inner_text()
    step(5)
    click("#btn-go-import-for-task")
    click("#btn-fill-manifest-demo")
    return json.loads(loc("#manifestText").input_value())


def assert_import_conflict():
    warning = loc("#review-warning")
    notice = loc("#toast-root .toast").last
    for el in (warning, notice):
        assert el.is_visible() and el.get_attribute("data-error-code") == "ERR_DIFF_PAYLOAD_409"
        text = el.inner_text()
        assert "已用于其他内容" in text and "新的流水号" in text
        assert not any(code in text for code in ("409", "ERR_", "PAYLOAD", "flow_id", "idempotency_key"))
    assert warning.inner_text() == notice.inner_text()
    box = notice.bounding_box()
    assert box["y"] + box["height"] <= warning.bounding_box()["y"]
    assert box["x"] >= 0 and box["x"] + box["width"] <= page.viewport_size["width"]


def adopt_manifest(m):
    fill("#manifestText", json.dumps(m))
    assert loc("#review-submit").is_enabled(), loc("#report").inner_text()
    click("#review-submit")
    row = loc("tr").filter(has_text=m["flow_id"])
    assert row.count() == 1
    package = row.locator("td").first.inner_text()
    row.locator("[data-verify-import]").click()
    open_003()
    step(5)
    click("#btn-start-run")
    return package


def check_003():
    go("P08-UI-07")
    select("#ext-p08-task", "TASK-2026-003")
    return json.loads(loc("[data-gate-payload]").get_attribute("data-gate-payload"))


# PM P0: a lone case must not borrow any other item from the previous snapshot.
m = assigned_import()
m["flow_id"] = "FLOW-2026-003-02"
record = dict(m["records"][0], sample_or_case_ref="CASE-FILE-002",
              output_ref="s3://intranet-ai-eval/outputs/only-markdown.md")
m["records"] = [record, dict(record, sample_or_case_ref="GEN-MD-02")]
fill("#manifestText", json.dumps(m))
assert loc("#review-submit").is_disabled() and "重复回传" in body()
m["records"] = [record]
package = adopt_manifest(m)
assert "1/4" in loc("#coverage").inner_text()
assert "缺 3 项" in body() and "补交完整回传包" in body()
assert not loc("[data-supplement]").count()
shot("R3-P0-report")
for index in range(4):
    click(f'[data-view-evidence="{index}"]')
    detail = loc("#modal-card").inner_text()
    if index == 1:
        assert package in detail and "CASE-FILE-002" in detail and "only-markdown.md" in detail
        assert "benchmark_plan.md" not in detail
        shot("R3-P0-match")
    else:
        assert "未回传" in detail and package not in detail and "86.5" not in detail
        if not index:
            shot("R3-P0-absent")
    click("#m-close")
click("#snapshot-export")
with page.expect_download() as dl:
    click("#review-submit")
report = dl.value.path().read_text()
assert "必测有效覆盖：1/4" in report and "3 项缺测" in report and "86.5" not in report
assert "补交完整回传包" in report and package in report and "暂不能判定" in report
step(5)
assert "已完成 1/4" in body() and "32/32" not in body()
shot("R3-P0-progress")
data = check_003()
assert data["snapshot_revision"] == "r2" and data["import_package_id"] == package
assert not data["gate_pass"] and data["missing_count"] == 3
assert data["dataset_coverage"] == "0/2" and data["caseset_coverage"] == "1/2"
assert "MISSING_REQUIRED_RESULT" in data["reason_codes"]
shot("R3-P0-gate")
open_003()
click("#btn-go-import-for-task")
click("#btn-fill-manifest-demo")
full = json.loads(loc("#manifestText").input_value())
assert full["flow_id"] not in (m["flow_id"], "FLOW-2026-003-01")
restored = adopt_manifest(full)
assert "4/4" in loc("#coverage").inner_text() and package != restored
data = check_003()
assert data["gate_pass"] and data["snapshot_revision"] == "r3" and data["import_package_id"] == restored
shot("R3-P0-recovery")

# PM P1: flow identity is shared by file and quick registration.
m = assigned_import()
assert m["flow_id"] != "FLOW-2026-003-01"
fill("#manifestText", json.dumps(dict(m, flow_id="FLOW-2026-003-01")))
click("#review-submit")
assert_import_conflict()
shot("R3-P1-seed")
package = adopt_manifest(m)
step(5)
click("#btn-go-import-for-task")
fill("#manifestText", json.dumps(dict(reversed(list(m.items())))))
click("#review-submit")
warning = loc("#review-warning").inner_text()
assert "未重复写入" in warning and package in warning and "003-r2" in warning
shot("R3-P1-replay")
m["records"][0]["trace_ref"] = "s3://intranet-ai-eval/traces/new.log"
fill("#manifestText", json.dumps(m))
click("#review-submit")
assert_import_conflict()
click("#manifest-quick-box summary")
select("#import-task", "TASK-2026-003")
fill("#import-flow", m["flow_id"])
click("#btn-op011-register")
assert_import_conflict()
shot("R3-P1-cross")
fill("#import-flow", "FLOW-2026-003-01")
click("#btn-op011-register")
assert "003-r1" in loc("#review-warning").inner_text()
select("#import-outcome", "fail")
click("#btn-op011-register")
assert_import_conflict()
click("#review-close")
assert loc("tr").filter(has_text=m["flow_id"]).count() == 1
open_003()
step(5)
assert loc("#btn-start-run").is_disabled()
data = check_003()
assert data["snapshot_revision"] == "r2" and data["import_package_id"] == package
shot("R3-P1-unchanged")

# UX11: follow the displayed action after a missing receipt.
fresh()
role("admin")
go("P11-UI-03")
click('[data-ext-trg-retry="TRG-103"]')
role("eval_owner")
go("P11-UI-04")
click('[data-open-task="TASK-2026-005"]')
click("#btn-finish-run")
step(5)
click("#btn-enter-running")
loc("#omit-rag-receipt").check()
click("#btn-finish-run")
assert "151/152" in loc("#coverage").inner_text()
assert not gate()["gate_pass"]
go("P11-UI-04")
click('[data-open-task="TASK-2026-005"]')
# The index defaults to 001. Open 005 through the ledger to inspect the shared report.
assert "发起新一轮独立运行" in loc("#missing-evidence-alert").inner_text()
assert "补充归档记录后重新评分" not in body() and not loc("[data-supplement]").count()
shot("R3-UX11-advice")
click('[data-view-evidence="151"]')
assert "CASE-RAG-002" in loc("#modal-card").inner_text() and "未收到" in loc("#modal-card").inner_text()
shot("R3-UX11-readonly")
click("#m-close")
click("#snapshot-export")
with page.expect_download() as dl:
    click("#review-submit")
report = dl.value.path().read_text()
assert "发起新一轮独立运行" in report and "151/152" in report
go("P12-UI-01")
click('button[data-open-task="TASK-2026-005"]')
assert "发起新一轮独立运行" in loc("#missing-evidence-alert").inner_text()
click("#btn-retry-missing")
# UX11: the next step must not send the user back to a read-only report.
advice = loc('[data-error-code="RUN_ALREADY_COMPLETED"]').inner_text()
assert "缺少回执" in advice and "发起新一轮独立运行" in advice
assert not any(v in advice for v in ("第⑥步", "补证", "重新评分", "新建方案修订"))
assert loc("#btn-enter-running").is_enabled()
shot("R4-UX11-step5")
click("#btn-enter-running")
assert not loc("#omit-rag-receipt").is_checked()
shot("R3-UX11-run")
click("#btn-finish-run")
assert "152/152" in loc("#coverage").inner_text()
data = gate()
assert data["gate_pass"] and data["snapshot_revision"] == "r3"
shot("R3-UX11-pass")
shot("R4-UX11-recovered")


# UX12: both conflict routes preserve the accepted package, including on a phone.
for width in (320, 1440):
    demo = assigned_import(width)
    first_flow = "FLOW-2026-003-01"
    click("#manifest-quick-box summary")
    select("#import-task", "TASK-2026-003")
    fill("#import-flow", first_flow)
    click("#btn-op011-register")
    assert "003-r1" in loc("#review-warning").inner_text()
    select("#import-outcome", "fail")
    click("#btn-op011-register")
    assert_import_conflict()
    shot(f"R4-UX12-quick-{width}")
    click("#review-close")
    open_003()
    step(5)
    click("#newRecord")
    fill("#manifestText", json.dumps(dict(demo, flow_id=first_flow)))
    click("#review-submit")
    assert_import_conflict()
    shot(f"R4-UX12-file-{width}")
    click("#review-close")
    assert loc("#btn-start-run").is_disabled()
    step(6)
    assert "4/4" in loc("#coverage").inner_text()
    data = check_003()
    assert data["snapshot_revision"] == "r1" and data["import_flow_id"] == first_flow
    assert data["import_package_id"] == "IMP-ZX-20261213-01" and data["gate_pass"]

# UX14: explain why the former owner cannot supply missing records.
m = assigned_import()
m["records"] = [m["records"][1]]
partial = adopt_manifest(m)
role("eval_owner")
supplement = loc("#btn-go-import-for-task")
assert supplement.is_disabled()
reason_id = supplement.get_attribute("aria-describedby")
assert "仅当前绑定的评测负责人可补交" in loc("#" + reason_id).inner_text()
loc("#" + reason_id).focus()
shot("R4-UX14-denied")
role("eval_successor")
assert supplement.is_enabled()
supplement.focus()
shot("R4-UX14-allowed")

# PM P2 and UX13: the last viewed runs tab was CI. Follow the new package through verification.
assert check_003()["snapshot_revision"] == "r2"
open_003()
step(5)
click("#newRecord")
click("#btn-fill-manifest-demo")
full = json.loads(loc("#manifestText").input_value())
click("#review-submit")
assert loc('[data-runs-sub="ledger"]').evaluate("el => el.classList.contains('active')")
assert not loc("[data-gate-payload]").count()
row = loc("tr").filter(has_text=full["flow_id"])
verify = row.locator("[data-verify-import]")
accepted = verify.get_attribute("data-verify-import")
assert accepted != partial and verify.evaluate("el => el === document.activeElement")
assert "待核验" in row.inner_text() and "TASK-2026-003" in row.inner_text()
shot("R4-PM-ledger")
verify.click()
notice = loc("#toast-root .toast").last.inner_text()
assert accepted in notice and "第⑤步" in notice and "③" not in notice
shot("R4-UX13-verified")
open_003()
step(5)
assert loc("#btn-start-run").is_enabled() and accepted in body()
shot("R4-UX13-step5")
click("#btn-start-run")
assert "4/4" in loc("#coverage").inner_text()
data = check_003()
assert data["snapshot_revision"] == "r3" and data["import_package_id"] == accepted and data["gate_pass"]
shot("R4-PM-r3")


browser.close()
pw.stop()
