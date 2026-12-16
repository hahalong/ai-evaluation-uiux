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
browser.close()
pw.stop()
