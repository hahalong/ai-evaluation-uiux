"""Run with Python, Playwright and Chromium. Pass the extracted uiux-v2 or dist/aiev94-v1.4 directory."""

from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import re
import sys

root = Path(sys.argv[1] if len(sys.argv) > 1 else "dist/aiev94-v1.4").resolve()
ev = Path(os.getenv("EVIDENCE_DIR", "B1-check"))
ev.mkdir(exist_ok=True)
w = sync_playwright().start()
b = w.chromium.launch(executable_path=os.getenv("CHROME") or None)
print("Chromium", b.version)
p = b.new_page(viewport={"width": 1440, "height": 980})
p.set_default_timeout(2600)
errors = []
downloads = []
p.on("download", lambda d: downloads.append(d.suggested_filename))
p.on("pageerror", lambda e: errors.append(str(e)))
p.on("requestfailed", lambda r: errors.append(r.url.split("/")[-1]))
locate = p.locator


def c(sel):
    locate(sel).first.click()


def body():
    return locate("main").inner_text()


def shot(k):
    print("CHECK", k, flush=True)
    p.screenshot(path=str(ev / (k + ".png")), full_page=True)


def role(k):
    locate("#role-select").select_option(k)


def tab(k):
    c('[data-nav-mod="' + k + '"]')


def task(k):
    tab("eval")
    c('button[data-open-task="TASK-2026-' + k + '"]')


def step(i):
    c('[data-goto-step="' + str(i) + '"]')


def asset(k):
    tab("assets")
    c('[data-asset-cat="' + k + '"]')


def reset():
    p.goto((root / "index.html").as_uri())
    p.reload()
    locate('[data-nav-mod="eval"]').wait_for()


def impact(k):
    c('[data-impact="' + k + '"]')


def toggle(k):
    impact(k)
    c("#review-submit")
    c("#review-submit")


def no_current():
    assert not locate("#btn-save-acceptance").count()
    assert "SNAP-" not in body() and "SMP-001" not in body()


def test():
    reset()
    task("001")
    step(2)
    c("#btn-new-plan-rev")
    step(6)
    role("biz_owner")
    no_current()
    shot("01-draft")
    c(".snapshot-history summary")
    assert "SMP-001" in body() and not locate("#btn-save-acceptance").count()
    shot("01-history")
    role("eval_owner")
    step(3)
    c("#btn-run-trial")
    step(4)
    c("#btn-confirm-tech")
    role("biz_owner")
    c("#btn-confirm-biz")
    role("eval_owner")
    c("#btn-freeze-plan")
    step(5)
    c("#btn-enter-running")
    step(6)
    no_current()
    step(5)
    c("#btn-finish-run")
    role("biz_owner")
    assert (
        "SNAP-TASK-2026-001-R2" in body()
        and locate('#acc-decision option[value="接受"]').is_disabled()
    )
    assert "SMP-001" not in body() and "CASE-OFF-002" in body()
    locate("#acc-ack-nonpass").check()
    locate("#acc-note").fill("本修订待人工锁定")
    c("#btn-save-acceptance")
    assert "已保存：附条件接受" in body()
    shot("01-finished")
    reset()
    task("001")
    assert not locate("[data-supplement]").count()
    role("biz_owner")
    assert locate('#acc-decision option[value="接受"]').is_disabled()
    c("#btn-save-acceptance")
    assert "已保存：" not in body()
    locate("#acc-ack-nonpass").check()
    locate("#acc-note").fill("补齐人工材料后核对")
    c("#btn-save-acceptance")
    assert "已保存：附条件接受" in body()
    shot("01-conditional")
    reset()
    asset("cases")
    impact("CS-OFFICE-01")
    assert all(
        k in locate("#modal-card").inner_text()
        for k in ["ST-OFFICE-PDF", "TASK-2026-001", "已冻结"]
    )
    shot("02-impact")
    c("#review-submit")
    c("#review-submit")
    asset("suites")
    assert locate('[data-use-suite="ST-OFFICE-PDF"]').is_disabled()
    c("#btn-new-suite")
    assert locate('[data-ns-cs="CS-OFFICE-01"]').is_disabled()
    shot("02-suite")
    c("#m-close")
    task("001")
    step(2)
    assert (
        locate("#wiz-caseset").input_value() == "CS-OFFICE-01"
        and "CS-OFFICE-01" in locate(".fixed-references").inner_text()
    )
    shot("02-frozen")
    c("#btn-new-plan-rev")
    step(3)
    c("#btn-run-trial")
    assert "已停用，不可新绑定" in locate("#toast-root").inner_text()
    step(4)
    assert not locate("#btn-freeze-plan:enabled").count()
    c("#btn-back-task-list")
    c("#btn-new-formal")
    assert not locate('[data-pick-suite="ST-OFFICE-PDF"]').count()
    step(2)
    assert locate('#wiz-caseset option[value="CS-OFFICE-01"]').is_disabled()
    assert locate("#wiz-caseset").input_value() != "CS-OFFICE-01"
    shot("02-new")
    reset()
    asset("cases")
    toggle("CS-OFFICE-01")
    toggle("CS-OFFICE-01")
    asset("suites")
    assert locate('[data-use-suite="ST-OFFICE-PDF"]').is_enabled()
    toggle("ST-OFFICE-PDF")
    assert locate('[data-use-suite="ST-OFFICE-PDF"]').is_disabled()
    toggle("ST-OFFICE-PDF")
    asset("scoring")
    toggle("M-FACT")
    asset("data")
    toggle("DS-OFFICE-PDF")
    asset("suites")
    c("#btn-new-suite")
    assert locate('#modal-card option[value="DS-OFFICE-PDF"]').is_disabled()
    c("#m-close")
    tab("eval")
    c("#btn-new-formal")
    step(2)
    assert (
        locate('[data-toggle-metric="M-FACT"]').is_disabled()
        and locate('#wiz-dataset option[value="DS-OFFICE-PDF"]').is_disabled()
    )
    shot("02-metric")
    role("admin")
    c("#btn-toggle-admin")
    c("[data-nav-sub=ops]")
    assert "停用新引用" in body() and "恢复新引用" in body()
    shot("02-audit")
    reset()
    task("004")
    assert locate('[data-validity="UNKNOWN"]').count() and "UNKNOWN" not in body()
    assert "缺少独立证据" in body() and "暂不能判定" in body()
    role("sys_tech")
    assert not locate("[data-supplement]").count()
    role("eval_owner")
    c("[data-supplement]")
    c("#review-submit")
    assert "请填全" in locate("#review-warning").inner_text()
    locate("#obs-source").fill("独立归档台账 004")
    locate("#obs-note").fill("经核对，文件内容与原摘要相符")
    locate("#obs-result").select_option("intact")
    c("#review-submit")
    assert locate("#review-warning").is_visible()
    shot("03-invalid")
    locate("#obs-verified").check()
    c("#review-submit")
    assert (
        not locate("[data-supplement]").count()
        and "本次补证重评分" in body()
        and "两次运行" not in body()
    )
    c(".snapshot-history summary")
    assert all(
        v in body()
        for v in [
            "RESCORE",
            "supersedes SNAP-TASK-2026-004-r1",
            "SNAP-TASK-2026-004-r2",
            "UNKNOWN",
            "暂不能判定 → 通过",
        ]
    )
    shot("03-chain")
    with p.expect_download() as dl:
        c("#snapshot-export")
        shot("04-confirm")
        c("#review-submit")
    report = dl.value.path().read_text()
    assert all(
        x in report for x in ["SNAP-TASK-2026-004-r2", "林工", "机密", "OBS-004"]
    )
    assert "独立归档台账" not in report and "经核对" not in report
    assert "冻结规则：V1.4" in report
    assert not re.search(r"§\d+|PRECHECK_STALE|\b(?:A[1-6]|M1|P0[1-9]|P1[0-5]|B[123])\b", report)
    (ev / "synthetic-report.txt").write_text(report)
    role("sys_tech")
    c("#snapshot-export")
    assert "403 拒绝导出" in locate("#toast-root").inner_text()
    shot("04-denied")
    role("admin")
    c("#btn-toggle-admin")
    c("[data-nav-sub=permissions]")
    c('[data-toggle-bind="0"]')
    locate("#rv-reason").fill("模拟项目结束")
    c("#m-rv-confirm")
    role("eval_owner")
    c('[data-nav-mod="eval"]')
    assert "TASK-2026-001" not in body() and "权限已撤销" in body()
    c('[data-nav-mod="quality"]')
    c('[data-quality-tab="continuous"]')
    c('[data-quality-sub="P08-UI-07"]')
    locate("#ext-p08-task").select_option("TASK-2026-001")
    assert '"status": 403' in body()
    # Resume a stale deep link after revocation. Both the report and export must refuse access.
    p.evaluate("""() => {
        const link=document.querySelector(".version-tabs a")
        link.addEventListener("click", e=>e.preventDefault(),{once:true})
        link.click()
        const key=Object.keys(sessionStorage).find(k=>k.startsWith("aiev94:v1.4:"))
        const state=JSON.parse(sessionStorage.getItem(key))
        Object.assign(state,{topModule:"eval",evalTab:"tasks",activeTaskId:"TASK-2026-001",wizardStep:6,isCreatingDraft:false})
        sessionStorage.setItem(key,JSON.stringify(state))
        history.replaceState(null, "", location.pathname + location.search)
    }""")
    p.reload()
    assert "权限拒绝" in body() and "SMP-001" not in body()
    c("#snapshot-export")
    assert "403 拒绝导出" in locate("#toast-root").inner_text()
    shot("04-revoked")
    role("admin")
    if not locate("[data-nav-sub=ops]").is_visible():
        c("#btn-toggle-admin")
    c("[data-nav-sub=ops]")
    assert all(x in body() for x in ["允许导出", "越权导出拦截", "RESCORE"])
    shot("04-audit")
    assert len(downloads) == 1
    reset()
    task("004")
    role("biz_owner")
    locate("#acc-ack-nonpass").check()
    locate("#acc-note").fill("旧版仅供复核")
    c("#btn-save-acceptance")
    role("eval_owner")
    c("[data-supplement]")
    locate("#obs-source").fill("独立复读单 REC-004")
    locate("#obs-note").fill("文件无法读取")
    locate("#obs-result").select_option("broken")
    locate("#obs-verified").check()
    c("#review-submit")
    role("biz_owner")
    assert (
        "已保存：" not in body()
        and locate('#acc-decision option[value="接受"]').is_disabled()
    )
    c(".snapshot-history summary")
    assert "暂不能判定 → 拦截" in body() and "旧版仅供复核" in body()
    shot("03-block")
    reset()
    task("003")
    step(6)
    no_current()
    step(4)
    role("biz_owner")
    c("#btn-confirm-biz")
    role("eval_owner")
    c("#btn-freeze-plan")
    step(5)
    c("#btn-start-run")
    assert all(x in body() for x in ["GEN-PPTX", "GEN-MD", "GEN-DOCX", "GEN-XLSX"])
    shot("office-four")
    for i in [2, 3]:
        c('[data-view-evidence="' + str(i) + '"]')
        assert "独立参考" in locate("#modal-card").inner_text()
        shot("office-" + str(i))
        c("#m-close")
    role("biz_owner")
    locate("#acc-note").fill("按本次运行结果验收")
    c("#btn-save-acceptance")
    assert "已保存：接受" in body()
    for width in [320, 768, 820, 1024, 1440]:
        p.set_viewport_size({"width": width, "height": 950})
        assert p.evaluate("document.documentElement.scrollWidth") <= width, width
    print("PASS 5 widths / no horizontal overflow")
    assert not errors, errors
    print("PASS all UI checks")


try:
    test()
except:
    print(errors, body()[:440], body()[-200:])
    shot("debug")
    raise
finally:
    b.close()
    w.stop()
