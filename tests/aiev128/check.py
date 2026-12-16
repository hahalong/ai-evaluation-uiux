"""Run from repository root with Python Playwright. CHROME is optional."""

import csv, json, os, sys, re, traceback, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path("dist/aiev94-v1.4").resolve()
samples = Path("tests/aiev128/samples")
out = Path(os.getenv("EVIDENCE_DIR", "evidence-128"))
out.mkdir(exist_ok=True)
fig = Path("docs/aiev94-v1.4/figures")
log = {}
errors = []


def L(sel):
    return p.locator(sel).first


def c(sel):
    L(sel).click()


def btn(id):
    c("#" + id)


def f(id, text):
    L("#" + id).fill(str(text))


def choose(id, v):
    L("#" + id).select_option(str(v))


def role(k):
    choose("role-select", k)


def tab(k):
    if L("#btn-mobile-nav").is_visible() and not L("#sidebar.open").count():
        btn("btn-mobile-nav")
    c('[data-nav-mod="' + k + '"]')


def step(i):
    c(f'[data-goto-step="{i}"]')


def asset(k, sub=None):
    tab("assets")
    c(f'[data-asset-cat="{k}"]')
    if sub:
        c(f'[data-asset-sub="{sub}"]')


def ev(k):
    tab("eval")
    c(f'[data-eval-tab="{k}"]')


def photo(n):
    path = next(fig.glob(f"fig-8-{n}-*.png"))
    p.screenshot(timeout=90000, path=str(out / path.name), full_page=True)


def shot(k):
    p.screenshot(timeout=90000, path=str(out / (k + ".png")))


def assertText(s, sel="body"):
    expect(L(sel)).to_contain_text(s, timeout=1400)


def submit():
    btn("review-submit")


def close():
    btn("review-close")


def fresh():
    p.goto((root / "index.html").as_uri(), wait_until="domcontentloaded", timeout=30000)
    L("#nav-container button").wait_for()


def flag(id, value=True):
    btn("btn-demo-drawer")
    L("#flag-" + id).set_checked(value)
    c(".drawer-footer [data-close]")


def meta(name="合同核验"):
    f("meta-name", name)
    choose("meta-object", "OBJ-OFFICE-01")
    if L("#meta-gov-details").count() and not L("#meta-gov-details[open]").count():
        c("#meta-gov-details summary")
    choose("meta-tag", "留出与盲测")
    choose("meta-level", "内部")
    choose("meta-pii", "否")


def newset():
    asset("cases", "casesets")
    btn("btn-new-caseset")
    meta()
    submit()


def upload(name, id="file"):
    L("#" + id).set_input_files(samples / name)


def cases(name="cases.csv", commit=True, src="table"):
    btn("btn-start-batch-import")
    c(f'[data-bi-src="{src}"]')
    btn("btn-bi-next")
    upload(name)
    btn("btn-bi-next")
    assertText("隔离", "#reviewRows")
    if commit:
        btn("btn-bi-next")
        btn("btn-bi-finish")


def add():
    btn("btn-add-member")
    f("mc-title", "测试用例")
    f("mc-input", "合同")
    f("mc-steps", "检查")
    f("mc-exp", "提取包含 TBD 的业务文本")
    submit()


def send():
    btn("btn-open-cs-confirm")
    btn("send")
    close()


def sign(who):
    role(who)
    btn("btn-open-cs-confirm")
    btn("sign")


def prepare():
    tab("eval")
    btn("btn-new-formal")
    f("wiz-name", "正式候选")


def trial():
    step(3)
    btn("btn-run-trial")
    step(4)


def freeze(special=False):
    if L("#btn-confirm-tech").count():
        btn("btn-confirm-tech")
    role("biz_owner")
    if L("#btn-confirm-biz").count():
        btn("btn-confirm-biz")
    if special:
        role("eval_owner")
        assert L("#btn-freeze-plan").is_disabled()
        role("qa_auditor")
        btn("confirmQA")
    role("eval_owner")
    btn("btn-freeze-plan")
    assertText("已冻结", "main")


def w1():
    newset()
    add()
    btn("mem0")
    f("mc-exp", " ")
    submit()
    assertText("预期结果", "#review-warning")
    assert L("#mc-exp").get_attribute("aria-invalid") == "true"
    f("mc-exp", "核对含 TBD 的合同")
    submit()
    assert not L("#mem1").count()
    send()
    role("sys_tech")
    btn("btn-open-cs-confirm")
    assert L("#sign").is_disabled() and L("#publish").is_disabled()
    close()
    sign("biz_owner")
    assertText("待绑定的评测负责人确认")
    close()
    sign("eval_owner")
    close()
    role("biz_owner")
    btn("btn-open-cs-confirm")
    assert L("#publish").is_disabled()
    assertText("双方已确认")
    close()
    role("eval_owner")
    btn("btn-open-cs-confirm")
    btn("withdraw")
    for level in ["机密", "内部"]:
        btn("meta")
        if L("#meta-gov-details").count() and not L("#meta-gov-details[open]").count():
            c("#meta-gov-details summary")
        choose("meta-level", level)
        submit()
    btn("btn-open-cs-confirm")
    assertText("原签署失效")
    assert L("#publish").is_disabled()
    assert len(re.findall("[0-9a-f]{64}", L("#modal-card").inner_text())) >= 4
    shot("01-audit")
    close()
    send()
    sign("biz_owner")
    close()
    sign("eval_owner")
    btn("publish")
    assert not L("#btn-add-member").count()
    return "单行编辑、空预期拦截、业务先签、双签撤回改密级、原摘要审计、重签发布只读"


def preview_state():
    # Read the same snapshot as the original/preview switch without navigating.
    return p.evaluate("""() => {
        const link = document.querySelector(".version-tabs a")
        link.addEventListener("click", e => e.preventDefault(), {once:true})
        link.click()
        const key = Object.keys(sessionStorage).find(k => k.startsWith("aiev94:v1.4:"))
        const value = JSON.parse(sessionStorage.getItem(key))
        sessionStorage.removeItem(key)
        return [key, value]
    }""")


def w2():
    asset("data", "datasets")
    btn("btn-open-ds-import")
    for name in ["dataset.csv", "dataset.jsonl", "paste.tsv", "choose-sheet.xlsx"]:
        if name == "paste.tsv":
            f("paste", (samples / name).read_text())
        else:
            upload(name)
        if name.endswith("xlsx"):
            expect(p.locator("#sheet option")).to_have_count(2)
            L("#sheet").select_option(index=1)
            f("header", 2)
        assertText("新增 2", "#reviewRows")
        assertText("隔离 1", "#reviewRows")
    choose("col2", "context")
    assert L("#review-submit").is_disabled()
    choose("col2", "ref")
    submit()
    assertText("名称", "#review-warning")
    meta()
    shot("02-sheet")
    submit()
    btn("dataset0")
    assertText("D-01")
    assert "合成参考-甲" not in L("#modal-card").inner_text()
    close()
    role("qa_auditor")
    c("[data-asset-sub=references]")
    assert p.locator("[id^=viewREF]").count() == 2
    role("eval_owner")
    c("[data-asset-sub=datasets]")
    flag("refFail")
    btn("btn-open-ds-import-2")
    meta("回滚测试")
    upload("dataset.csv")
    assertText("新增 2")
    submit()
    assertText("封存失败")
    close()
    assert "回滚测试" not in L("main").inner_text()
    fresh()
    asset("data", "datasets")
    btn("btn-open-ds-import-2")
    meta("待发布样本")
    upload("dataset.csv")
    assertText("新增 2", "#reviewRows")
    submit()
    key, state = preview_state()
    draft = next(d for d in state["datasets"] if d["name"] == "待发布样本")
    asset("suites", "suite_list")
    btn("btn-new-suite")
    assert L(f'#ns-ds option[value="{draft["id"]}"]').is_disabled()
    btn("m-close")
    prepare()
    step(2)
    opt = L(f'#wiz-dataset option[value="{draft["id"]}"]')
    assert opt.is_disabled() and "草稿" in opt.inner_text()
    step(1)
    c("[data-set-tier=special]")
    step(2)
    assert opt.is_disabled() and "草稿" in opt.inner_text()
    selected = L("#wiz-dataset").input_value()
    assert selected and selected != draft["id"]
    L("#wiz-dataset").evaluate("""(el, id) => {
        el.value = id
        el.dispatchEvent(new Event('change', {bubbles:true}))
    }""", draft["id"])
    assert L("#wiz-dataset").input_value() == selected
    shot("02-draft")
    # Restore a saved pre-fix formal task that already referenced a draft.
    saved = next(t for t in state["tasks"] if t["id"] == "TASK-2026-003")
    saved.update(datasetId=draft["id"], suiteId="", trialPassed=False)
    state.update(topModule="eval", evalTab="tasks", activeTaskId=saved["id"],
                 isCreatingDraft=False, wizardStep=3)
    p.evaluate("([k,v])=>sessionStorage.setItem(k,JSON.stringify(v))", [key, state])
    fresh()
    btn("btn-run-trial")
    assertText("发布状态", "#toast-root")
    assert not next(t for t in preview_state()[1]["tasks"] if t["id"] == saved["id"])["trialPassed"]
    shot("02-stale-trial")
    asset("data", "datasets")
    btn("dsSign0")
    btn("send")
    btn("sign")
    assert L("#publish").is_disabled()
    close()
    role("biz_owner")
    btn("dsSign0")
    btn("sign")
    assert L("#publish").is_disabled()
    close()
    role("eval_owner")
    btn("dsSign0")
    btn("publish")
    assertText("已发布固定版本", "#toast-root")
    prepare()
    step(2)
    choose("wiz-dataset", draft["id"])
    assert L("#wiz-dataset").input_value() == draft["id"]
    step(3)
    btn("btn-run-trial")
    assertText("本地试评通过", "#toast-root")
    step(4)
    freeze()
    shot("02-published")
    return "四种来源各 2 有效 1 隔离、金标与回滚，正式/专项与套件禁选草稿、拒绝改绑、旧草稿试评拦截、双签发布后绑定试评并冻结"


def w3():
    newset()
    cases(commit=False)
    assertText("新增 3")
    assertText("隔离 1")
    photo(7)
    btn("btn-bi-next")
    btn("btn-bi-finish")
    btn("btn-start-batch-import")
    c('[data-bi-src="table"]')
    btn("btn-bi-next")
    upload("cases-revised.csv")
    btn("btn-bi-next")
    assertText("更新 3")
    assertText("新增 0")
    btn("btn-bi-next")
    btn("btn-bi-finish")
    btn("btn-start-batch-import")
    c('[data-bi-src="table"]')
    btn("btn-bi-next")
    upload("cases-revised.csv")
    btn("btn-bi-next")
    assertText("跳过 3")
    btn("btn-bi-cancel")
    cases("cases-mixed.zip", commit=False, src="definition_zip")
    assertText("新增 2")
    assertText("隔离 3")
    btn("btn-bi-next")
    btn("btn-bi-finish")
    assert L("#mem4").count()
    cases(commit=False)
    btn("pause")
    flag("noWrite")
    btn("resume")
    assertText("403")
    flag("noWrite", False)
    flag("sourceLost")
    assert not L("#resume").count()
    assert "C-04" not in p.content()
    return "新增 3、隔离 1，重导更新 3、同批跳过 3，混合包 2/3，撤写、撤读"


def w4():
    assertText("新建用例", "#ov-jump-cases")
    assert "复杂 Agent 用例新建" not in L("main").inner_text()
    for tag in ["MODEL", "FLOW"]:
        fresh()
        asset("objects")
        btn("taskOBJ-" + tag + "-01")
        f("wiz-name", tag)
        assert L("#wiz-object").input_value() == "OBJ-" + tag + "-01"
        step(2)
        assert L("#wiz-dataset").input_value() == "DS-" + tag
        assert not L('#wiz-dataset option[value="DS-OFFICE-PDF"]').count()
        trial()
        freeze()
        step(5)
        btn("btn-start-run")
        assertText("快照")
        shot("04-" + tag)
    return "模型、工作流固定版本各走通装配、试评、确认、冻结、快照"


def w5():
    newset()
    btn("btn-inline-ai-draft")
    btn("generate")
    assertText("请填写需求依据")
    f("basis", "正常提取；空页提示；跨页核对")
    if L("#ai-more-opts").count() and not L("#ai-more-opts[open]").count():
        c("#ai-more-opts summary")
    for k in [0, -1, 1.5]:
        f("amount", k)
        btn("generate")
        assertText("正整数")
    f("amount", 1)
    btn("generate")
    assertText("预览 1")
    f("amount", 3)
    assert not L("#pick0").count()
    L("#negative").set_checked(True)
    btn("generate")
    assertText("预览 3")
    f("aiTitle0", "核对日期")
    btn("pick0")
    shot("05-preview")
    submit()
    assertText("核对日期", "main")
    assert not L("#mem1").count()
    btn("btn-ai-toggle")
    btn("ai-act-draft-cases")
    f("basis", "车控车窗")
    btn("generate")
    assertText("不匹配")
    close()
    btn("btn-close-ai")
    btn("mem0")
    f("mc-exp", "待补全")
    btn("saveAccept")
    assertText("预期", "#review-warning")
    return "两入口、1→3 条、旧预览失效、选 1 写 1、跨域拒绝、缺预期拒绝"


def w6():
    asset("cases")
    btn("btn-new-caseset")
    submit()
    assertText("名称")
    meta()
    submit()
    btn("btn-open-cs-confirm")
    assert L("#send").is_disabled() and L("#publish").is_disabled()
    close()
    add()
    send()
    sign("eval_owner")
    btn("withdraw")
    btn("del0")
    btn("btn-open-cs-confirm")
    assertText("空集不能")
    return "必填留值，独立空集与签后撤回删空均禁止发布"


def w7():
    newset()
    c("[data-asset-sub=templates]")
    c("[data-template]")
    assert L("#target").input_value() == "" and not L("#fixed").is_editable()
    L("#target").select_option(index=1)
    submit()
    assertText("核对必填")
    f("material", "合同 · 资料")
    choose("format", "PDF")
    submit()
    c("[data-asset-sub=casesets]")
    c('[data-cs-card]:has-text("合同核验")')
    assert L("#mem0").count() and not L("#mem1").count()
    c("[data-asset-sub=templates]")
    c("[data-template]")
    choose("target", "new")
    meta("取消实例")
    close()
    c("[data-asset-sub=casesets]")
    assert "取消实例" not in L("main").inner_text()
    return "未默认选集、参数留值、约束只读、指定集新增 1、取消无残留"


def w8():
    asset("data", "datasets")
    for name, value in [("第一版", "第一页甲"), ("第二版", "第二页乙")]:
        btn("btn-open-ds-import")
        meta(name)
        f("paste", "sample_id,input,gold_answer_page\nD-01,问题," + value)
        submit()
    role("qa_auditor")
    c("[data-asset-sub=references]")
    for i, value in enumerate(["第一页甲", "第二页乙"]):
        p.locator("[id^=viewREF]").nth(i).click()
        assertText(value, "#modal-card")
        assertText(hashlib.sha256(value.encode()).hexdigest(), "#modal-card")
        close()
    role("sys_tech")
    assertText("403", "main")
    assert "第一页甲" not in p.content()
    role("qa_auditor")
    flag("refLost")
    assert not L("[id^=viewREF]").count()
    return "同号样本两份材料分别匹配 SHA-256，切人或撤权后拒绝"


def w9():
    asset("objects")
    for kind in ["API", "网页", "容器", "可执行程序包", "SDK"]:
        btn("btn-add-object")
        f("objectName", kind + "对象")
        f("sw", "1")
        if L("#obj-access-details").count() and not L("#obj-access-details[open]").count():
            c("#obj-access-details summary")
        f("modelVer", "1")
        choose("access", kind)
        f("addr", "invalid")
        submit()
        p.locator("[id^=verifyOBJ-]").last.click()
        btn("checkAccess")
        assertText("验证失败", "#review-warning")
        f("addr", "https://example.invalid" if kind in ("API", "网页") else "demo@v1")
        btn("checkAccess")
        assertText("已就绪", "#toast-root")
    p.locator("[id^=verifyOBJ-]").last.click()
    f("deps", "新依赖")
    submit()
    assertText("待接入验证", "main")
    btn("verifyOBJ-OFFICE-01")
    assertText("禁止原地改配")
    close()
    return "五种接入各验证失败与成功，改依赖重验、冻结版本禁改"


def w10():
    for tier in ["explore", "formal", "special"]:
        for path in ["自动执行", "人工执行", "已有记录接收"]:
            fresh()
            prepare()
            c("[data-set-tier=" + tier + "]")
            choose("path", path)
            if path != "自动执行":
                f("prepare", "合成 v1 · 授权用户 · 第 1 页")
            if tier == "explore":
                step(5)
                assertText("探索", "main")
                continue
            if path == "已有记录接收":
                step(3)
                assert L("#btn-run-trial").is_disabled()
                btn("btn-go-import-for-task")
                c("#manifest-quick-box summary")
                registered = L("#import-task").input_value()
                btn("btn-op011-register")
                c("[data-verify-import]")
                ev("tasks")
                c(f'button[data-open-task="{registered}"]')
            trial()
            if tier == "special":
                assert "已继承套件确认" not in L("main").inner_text()
                for k in ["samePerson", "dualRole"]:
                    flag(k)
                    assertText("专项须三人")
                    assert L("#btn-freeze-plan").is_disabled()
                    flag(k, False)
            freeze(tier == "special")
            if tier == "formal" and path == "自动执行":
                # Both controls are available on a fresh frozen plan. A cancelled
                # run below instead requires a new round before completion.
                step(5)
                for id in ["btn-enter-running", "btn-start-run"]:
                    assert L("#" + id).is_enabled() and not L("#" + id + " + .reason").count()
            if tier == "special":
                photo(3)
            step(1)
            assert L("#path").is_disabled()
            step(2)
            assert L("#accThreshold").is_disabled()
    fresh()
    ev("tasks")
    c("button[data-open-task=TASK-2026-001]")
    step(5)
    btn("btn-enter-running")
    btn("btn-cancel-run")
    assertText("异常核查", "main")

    def locked(id):
        control = L("#" + id)
        assert control.is_disabled()
        reason = L("#" + id + " + .reason")
        assert reason.is_visible() and reason.get_attribute("id") == control.get_attribute("aria-describedby")
        reason.focus()
        expect(reason).to_be_focused()
        message = reason.inner_text()
        assert "异常核查未核清" in message and "异常对账台" in message
        assert "管理员" not in message and "申请权限" not in message

    for id in ["btn-enter-running", "btn-start-run"]:
        locked(id)
    shot("reconciling")
    for i in (1, 2, 4):
        step(i)
        locked("btn-new-plan-rev")
    step(5)
    btn("btn-goto-reconcile")
    role("admin")
    c('[data-resolve-rec="0"]')
    role("eval_owner")
    ev("tasks")
    c("button[data-open-task=TASK-2026-001]")
    step(5)
    # A cancelled run is terminal. Only a new round can enable completion.
    assert L("#btn-start-run").is_disabled()
    assert L("#btn-enter-running").is_enabled() and not L("#btn-enter-running + .reason").count()
    shot("reconciled")
    step(2)
    assert L("#btn-new-plan-rev").is_enabled()
    step(5)
    btn("btn-enter-running")
    assert L("#btn-finish-run").is_enabled() and not L("#btn-finish-run + .reason").count()
    return "取消后锁运行与修订，禁用原因可聚焦并指向异常对账台，核清后解锁。三档 × 三路径，专项同人和关联方阻断，无质审不得冻结，冻结只读"


def w11():
    prepare()
    step(2)
    for key, v in [
        ("accThreshold", -1),
        ("accThreshold", 101),
        ("accThreshold", ""),
        ("fatalMax", 0.5),
        ("placeholder", 1),
    ]:
        f(key, v)
        assert L("#invalid").inner_text()
        assert L("#" + key).input_value() == str(v)
        f(key, 70 if key == "accThreshold" else 0)
    assertText("70% 时未达标")
    choose("accOp", ">=")
    assertText("70% 时达标")
    choose("mode-M-FACT", "混合")
    step(3)
    assertText("须指定协议")
    step(2)
    choose("protocol-M-FACT", "双盲 v1 · 页码与依据")
    trial()
    assertText("试评有效")
    shot("11-digest")
    fresh()
    ev("tasks")
    c("button[data-open-task=TASK-MANDATORY]")
    step(6)
    assertText("1/2 · 1 项强制失败 · 1 项缺失", "#coverage")
    assertText("暂不能判定", "#coexist-verdict-alert")
    shot("rul13-before")
    flag("simulateMissingManual", False)
    assertText("2/2 · 1 项强制失败 · 0 项缺失", "#coverage")
    assertText("拦截", "#block-verdict-alert")
    c(".snapshot-history summary")
    assertText("暂不能判定", ".snapshot-history")
    shot("rul13-after")
    return "强制失败+未锁 1/2 暂不能判定→2/2 拦截，旧快照保留。空值、越界、小数与强制项留值，70% 等值，混合评分协议，试评有效"


def w12():
    ev("runs")
    btn("btn-sim-import")
    upload("manifest.json", "manifestFile")
    assertText("流程缺失", "#report")
    close()
    ev("tasks")
    c("button[data-open-task=TASK-2026-003]")
    step(4)
    role("biz_owner")
    btn("btn-confirm-biz")
    role("eval_owner")
    btn("btn-freeze-plan")
    step(5)
    assert L("#btn-enter-running").is_disabled()
    btn("register-dispatch")
    ev("runs")
    btn("btn-sim-import")
    upload("manifest.json", "manifestFile")
    assertText("有效记录 1", "#report")
    f("manifestText", "")
    assertText("有效记录 0", "#report")
    for name in ["manifest-no-flow.json", "manifest-no-attempt.json"]:
        f("manifestText", (samples / name).read_text())
        assert L("#review-submit").is_disabled()
    m = json.loads((samples / "manifest.json").read_text())
    f("manifestText", json.dumps(m).replace("s3://", "https://"))
    assert L("#report").get_attribute("data-error-code") == "ERR_SCOPE_403"
    assertText("材料超出获准范围", "#report")
    assert "403" not in L("#report").inner_text() and L("#review-submit").is_disabled()
    dispatch = dict(
        m, source_kind="DISPATCHED_EXTERNAL_EXECUTION", attempt_id="ATT-" + m["flow_id"]
    )
    f("manifestText", json.dumps(dispatch))
    assertText("有效记录 1", "#report")
    f("attempt", "伪造")
    assertText("冲突", "#report")
    f("attempt", "")
    choose("flow", "FLOW-2026-003-02")
    assertText("归属冲突", "#report")
    choose("flow", "")
    for name in ["manifest-hash-error.json", "manifest.json"]:
        if name == "manifest.json":
            btn("btn-sim-import")
        f("manifestText", (samples / name).read_text())
        assertText("有效记录 1", "#report")
        submit()
        assertText("已受理，待核验", "main")
        assert not L("[id^=scoreIMP]").count()
        shot("12-pending")
        c("[data-verify-import]")
    assertText("核验失败", "main")
    failed = L('[data-error-code="ERR_DIGEST_422"]').inner_text()
    assert "产物或附件摘要不一致" in failed and "422" not in failed
    assertText("核验通过，可进入评分", "main")
    shot("12-verification")
    assert p.locator("[id^=scoreIMP]").count() == 1
    c("[id^=scoreIMP]")
    assertText("已进入评分")
    btn("btn-sim-import")
    upload("manifest.json", "manifestFile")
    assertText("有效记录 1")
    submit()
    assertText("未重复写入")
    return "文件和粘贴各 1 条，清空归零，缺流程、缺尝试、摘要错拒绝入评，仅通过可评分，重复拦截"


def w13():
    newset()
    btn("btn-start-batch-import")
    c('[data-bi-src="auto_program"]')
    btn("btn-bi-next")
    assertText("4 条入口")
    choose("programVer", "office@v2")
    assertText("3 条入口")
    choose("programVer", "office@v1")
    btn("btn-bi-next")
    assertText("新增 4")
    btn("btn-bi-next")
    btn("btn-bi-finish")
    btn("assoc")
    assertText("歧义待选")
    assertText("未发现对应脚本")
    choose("param0", "预期")
    btn("btn-aa-save")
    assertText("禁止预期", "#aa-warn")
    choose("param0", "用例输入")
    choose("mode0", "人工")
    btn("btn-aa-save")
    assertText("待试跑")
    btn("btn-ai-toggle")
    btn("chk-ai-enabled")
    btn("btn-close-ai")
    btn("assoc")
    assert L("#mode0").input_value() == "人工"
    btn("runMap")
    assertText("本地映射检查")
    btn("btn-aa-back")
    assertText("已跑通")
    return "程序清单随版本切换，2 唯一 1 歧义 1 未匹配，改后 1 待试跑，关 AI 重进保留"


def w14():
    asset("scoring", "judge")
    f("prompt", "合成事实核查")
    btn("debug")
    assert L("#prompt").input_value() == "合成事实核查"
    assertText("/20")
    c("[data-asset-sub=calibration]")
    btn("calibrate")
    submit()
    for k in ["lowAgreement", "falsePass", "shortGold", None]:
        if k:
            flag(k)
        btn("calibrate")
        assert L("#issue0").is_disabled()
        if k:
            flag(k, False)
    role("qa_auditor")
    assert p.locator("[id^=issue]:enabled").count() == 1
    btn("issue0")
    assertText("已签发 · 90 天")
    shot("14-calibration")

    def snapshot():
        data = preview_state()[1]
        return {s["id"]:s for s in data["scorers"]}, data["calibrations"]

    scorers, records = snapshot()
    first = records[0]
    original = scorers[first["id"]]
    assert first["signed"] and original["expires"] > 0
    assert "200 题 · 一致 97.0% · 严重误放行 0" in first["result"]
    role("eval_owner")
    btn("judgeRev0")
    revised = L("#judge").input_value()
    draft = snapshot()[0][revised]
    assert revised != first["id"] and draft["stable"] == original["stable"]
    assert draft["qualStatus"] == "未校准" and draft["status"] == "草稿"
    assert not {"expires", "fingerprint", "config"}.intersection(draft)
    assert not p.locator("[id^=issue]:enabled").count()
    f("temperature", "0.4")
    btn("calibrate")
    assert L("#issue0").is_disabled()
    # Two passing runs on this version must not allow two qualifications.
    f("temperature", "0.4")
    btn("calibrate")
    assert L("#issue0").is_disabled()
    role("qa_auditor")
    assert p.locator("[id^=issue]:enabled").count() == 2
    btn("issue0")
    expect(p.locator("[id^=judgeRev]")).to_have_count(2)
    assert not p.locator("[id^=issue]:enabled").count()
    after, history = snapshot()
    assert not history[1].get("signed") and history[2:] == records and after[first["id"]] == original
    assert history[0]["signed"] and history[0]["id"] == revised
    assert history[0]["result"] == first["result"]
    assert after[revised]["expires"] > original["expires"]
    assert after[revised]["config"]["param"] == "0.4"
    shot("14-reissued")
    (out / "issuance.json").write_text(json.dumps({
        "first":original, "draft":draft, "second":after[revised],
        "originalUnchanged":True, "records":history
    }, ensure_ascii=False, indent=2))
    return "试算保输入，四组门槛，原版与修订各 200 题独立质审，禁自签与重复签发，原资格和历史不变"


def w15():
    assert p.evaluate(
        "window.dispatchEvent(new Event('beforeunload',{cancelable:true}))"
    )
    prepare()
    assert not p.evaluate(
        "window.dispatchEvent(new Event('beforeunload',{cancelable:true}))"
    )
    for i in range(1, 7):
        step(i)
        assertText("实际", ".usage")
    step(1)
    btn("btn-back-task-list")
    btn("stay")
    assert L("#wiz-name").input_value() == "正式候选"
    flag("saveFail")
    tab("assets")
    submit()
    assertText("保存失败")
    btn("stay")
    flag("saveFail", False)
    role("biz_owner")
    btn("discard")
    assert L("#role-select").input_value() == "biz_owner"
    fresh()
    prepare()
    btn("btn-back-task-list")
    submit()
    assertText("正式候选", "main")
    assert p.evaluate("window.dispatchEvent(new Event('beforeunload',{cancelable:true}))")
    asset("scoring", "judge")
    f("prompt", "保存任务后编辑裁判提示词")
    role("qa_auditor")
    assert L("#role-select").input_value() == "qa_auditor"
    assert not L("#discard").count()
    return "六步用量、离页保护、保存失败留页、切人放弃、保存后在裁判页切人不误报"


def w16():
    tab("quality")
    assertText("仅描述")
    L("#base").select_option(index=1)
    choose("variable", "数据集")
    c("[id^=removeSNAP]")
    btn("addCompare")
    for k, word in [("diagnosis", "复验通过"), ("continuous", "暂不能判定")]:
        c("[data-quality-tab=" + k + "]")
        p.locator("main summary").last.click()
        assertText(word)
    return "更换参照和变量，移除、重加，诊断到复验，持续评测到趋势"


def w17():
    asset("suites", "envs")
    for i, j in [(9, 10), (10, 11), (9, 11)]:
        btn("book0")
        f("start", i)
        f("end", j)
        submit()
    assertText("冲突", "#review-warning")
    close()
    btn("cancel0")
    assertText("已取消")
    assert L("#book1").is_disabled()
    role("admin")
    btn("btn-toggle-admin")
    c("[data-nav-sub=ops]")
    c("[data-release-lease]")
    submit()
    assertText("复位证据")
    f("resetEvidence", "初态复测完成")
    submit()
    role("eval_owner")
    asset("suites", "envs")
    assert L("#book1").is_enabled()
    return "相邻可约，重叠拒绝，取消、隔离、复位证据与释放联动"


def w19():
    asset("cases")
    f("search", "回归")
    assertText("共 4", "#total")
    btn("resetSearch")
    c('[data-cs-card]:has-text("已发布")')
    btn("btn-create-cs-rev")
    assertText("修订", "main")
    assert L("#btn-add-member").count()
    for group, sub in [
        ("data", "datasets"),
        ("cases", "templates"),
        ("scoring", "metrics"),
        ("scoring", "scorers"),
        ("suites", "suite_list"),
        ("suites", "executors"),
    ]:
        asset(group, sub)
        c("[data-history]")
        btn("revise")
        assertText("新草稿", "#toast-root")
    return "关键词与重置，七类资产分别新建修订，旧版保留"


def w20():
    asset("cases")
    role("sys_tech")
    btn("roles")
    assertText("不可代签")
    close()
    assert L("#btn-new-caseset").is_disabled()
    L(".reason").focus()
    assertText("平台管理员", ".reason")
    flag("noRead")
    assertText("403", "main")
    assert "回归集" not in L("main").inner_text()
    return "职责速查、键盘禁用原因、撤读后隐藏名称与计数"


def w21():
    btn("btn-nav-roadmap")
    for status, n in [("ALL", 58), ("completed", 6), ("pending", 52), ("ALL", 58)]:
        choose("rm-status", status)
        assert p.locator("main tbody tr").count() == n
    choose("rm-mod", "P03")
    assertText("模型评测", "#rm-mod option:checked")
    assert p.locator("main tbody tr").count() == 6
    choose("rm-mod", "ALL")
    assert p.locator("main tbody tr").count() == 58
    d = fig.parent
    doc = next(d.glob("子文档3*.md")).read_text().splitlines()
    index = list(csv.reader((d / "index.csv").open(encoding="utf-8-sig")))[1:]
    assert len(index) == 148 and all(
        doc[int(row[2]) - 1] == row[4] and row[0] in row[4] for row in index
    )
    roadmap = list(csv.reader((d / "overlap.csv").open(encoding="utf-8-sig")))[1:]
    assert len(roadmap) == 58 and all(
        x[3] in next(d.glob("子文档2*.md")).read_text() for x in roadmap
    )
    fresh()
    newset()
    c(".version-tabs a")
    c(".version-tabs a")
    assertText("合同核验", "main")
    return "58/6/52/58，索引 148，原版往返恢复草稿"


def w22():
    prepare()
    btn("guide")
    for i in range(12):
        btn("example" + str(i))
        assert L("#exercise").input_value()
    btn("copyExample")
    assertText("无授权或审批")
    close()
    assert L("#wiz-name").input_value() == "正式候选"
    return "12 个演练逐个打开，复制独立草稿，返回原任务保值"


def w23():
    ev("human_eval")
    role("reviewer2")
    c("[id^=rateHB]:enabled")
    for term in ["OfficeAgent", "zhixing-v2.4.1", "blind_sample_id"]:
        assert term not in L("main").inner_html() + L("#modal-card").inner_html()
    assertText("合同副本.pdf")
    # R-05 #6: Verdict "通过" allows optional reason (empty reason submits cleanly)
    shot("23-blind")
    submit()
    role("qa_auditor")
    assert not L("[id^=arbHB]").count()
    c("[id^=spotHB]")
    c("[id^=lockHB]")
    assertText("已锁定")
    role("reviewer")
    c("[id^=rateHB]:enabled")
    assertText("季度汇总.pptx")
    assert "合同副本" not in L("#modal-card").inner_html()
    choose("verdict", "无法判断")
    submit()
    assertText("缺证原因", "#review-warning")
    f("lack", "缺第二页")
    submit()
    role("reviewer2")
    c("[id^=rateHB]:enabled")
    choose("point0", "3")
    submit()
    assertText("理由", "#review-warning")
    f("cite0", "数值错误")
    f("cite1", "第二页")
    submit()
    role("qa_auditor")
    c("[id^=arbHB]")
    f("reason", "补件")
    choose("award", "无法判断")
    submit()
    return "材料切换、匿名、通过选填直接提交、扣分与无法判断缺依据拒绝、一致抽检锁定、分歧触发独立仲裁"


def w18():
    widths = {}
    for width in [320, 768, 820, 1024, 1440]:
        p.set_viewport_size({"width": width, "height": 960})
        fresh()
        if width == 1440:
            photo(1)
        # Measure the actual layout immediately after each synchronous view render.
        result = p.evaluate(r"""() => {
            let results = {}, problems = [];
            const click=sel=>{
                const el=document.querySelector(sel)
                if(!el || el.disabled)throw Error("不可达 "+sel)
                el.click()
            }
            const check=name=>{
                const measured=document.documentElement.scrollWidth
                const noise=document.body.innerText.match(/AIEV-\d+|§\d+|\/api\/|RUL-\d+|FR-P\d+|F-17|\b(?:A[1-6]|M1|P0[1-9]|P1[0-5])\b|PRECHECK_STALE|复杂 Agent 用例新建|\bB[123]\b|op011/g)
                results[name]=measured
                if(measured>innerWidth || noise)problems.push([name, measured, noise])
            }
            const navigate=selector=>{
                if(document.querySelector("#btn-mobile-nav").offsetWidth&&!document.querySelector(".sidebar.open"))click("#btn-mobile-nav")
                click(selector)
            }
            const tab=k=>navigate('[data-nav-mod="'+k+'"]')
            const modal=(selector,k)=>{click(selector);check(k);click("#review-close")}
            check("overview")
            click("#btn-ai-toggle");check("assistant")
            click("#ai-act-plan-draft");check("assistantPlan")
            click("#btn-ai-toggle")
            click("#btn-demo-drawer");check("demo")
            click("#ai-act-forbid-pub");check("assistantPublish")
            click("#ai-act-forbid-ref");check("assistantReference")
            click(".drawer-footer [data-close]")
            click("#btn-close-ai")
            tab("assets")
            for(const [k,subs] of Object.entries({objects:[],cases:["casesets","templates"],data:["datasets","references"],scoring:["metrics","scorers","judge","calibration"],suites:["suite_list","executors","envs"]})){
                click('[data-asset-cat="'+k+'"]');check(k)
                for (const sub of subs){
                    click('[data-asset-sub="'+sub+'"]');check(sub)
                    if(sub==="casesets"){
                        click("#btn-new-caseset");check("new")
                        document.querySelector("#meta-name").value="合同核验"
                        document.querySelector("#meta-object").value="OBJ-OFFICE-01"
                        click("#review-submit")
                        modal("#btn-add-member","member")
                        click("#btn-start-batch-import");check("batch");click("#btn-bi-cancel")
                    }
                    if(sub==="datasets")modal("#btn-open-ds-import","dataset")
                }
            }
            tab("eval")
            for(const k of ["tasks","runs","human_eval"]){
                click('[data-eval-tab="'+k+'"]');check(k)
                if(k==="runs")modal("#btn-sim-import","return")
                if(k==="human_eval"){
                    click("#btn-new-hb");check("newHumanBatch")
                    click("#m-save")
                    if(!document.querySelector("#toast-root").innerText.includes("已创建独立人工批次"))throw Error("未见创建结果")
                    check("humanBatchToast")
                }
            }
            tab("quality")
            for(const k of ["compare","diagnosis","continuous"]){click('[data-quality-tab="'+k+'"]');check(k)}
            navigate("#btn-toggle-admin")
            for(const k of ["permissions","usage","ops"]){navigate('[data-nav-sub="'+k+'"]');check(k)}
            navigate("#btn-nav-roadmap");check("roadmap")
            tab("eval");click("[data-eval-tab=tasks]");click("button[data-open-task=TASK-2026-001]")
            for(let i=1;i<=6;i++){click('[data-goto-step="'+i+'"]');check("step"+i)}
            click('[data-goto-step="4"]')
            click("#btn-demo-drawer");click("#flag-versionChanged");click(".drawer-footer [data-close]")
            if(!document.querySelector("main").innerText.includes("依赖资产版本变化"))throw Error("未见版本提示")
            check("freezeWarning")
            click("#btn-demo-drawer");click("#flag-versionChanged");click(".drawer-footer [data-close]")
            click('[data-goto-step="5"]')
            click("#btn-enter-running");click("#btn-cancel-run");check("reconciling")
            for(const id of ["btn-enter-running","btn-start-run"]){
                const note=document.querySelector("#"+id+" + .reason")
                if(!note?.offsetWidth || !note.innerText.includes("异常对账台") || note.innerText.includes("管理员"))throw Error("缺少核查指引")
            }
            return {results,problems}
        }""")
        widths[width] = result
        (out / "widths.json").write_text(
            json.dumps(widths, ensure_ascii=False, indent=2)
        )
        print("width", width, result["problems"], flush=True)
        expect(p.locator("#toast-root .toast")).to_have_count(0, timeout=7000)
        p.screenshot(path=str(out / f"reconciling-{width}.png"), full_page=True)
        # Exercise the actual pointer path with a wrapped sticky toolbar.
        fresh()
        btn("btn-ai-toggle")
        close_ai = L("#btn-close-ai")
        assert L("#ai-sidebar").bounding_box()["x"] >= 0
        if width == 320:
            shot("assistant-mobile")
        close_ai.click()
        fresh()
        if width == 320:
            btn("btn-mobile-nav")
            expect(L("#sidebar")).to_have_class(re.compile(r"\bopen\b"))
            assert L("#sidebar").bounding_box()["y"] >= L(".topbar").bounding_box()["height"]
            L("[data-nav-mod=eval]").hover()
            shot("navigation-mobile")
        ev("tasks")
        c("button[data-open-task=TASK-2026-001]")
        step(2)
        p.screenshot(
            path=str(out / ("width-" + str(width) + ".png")),
            full_page=True,
            timeout=90000,
        )
        if width == 1440:
            photo(2)
            step(6)
            photo(4)
            role("biz_owner")
            photo(5)
            fresh()
            newset()
            btn("btn-add-member")
            photo(6)
    assert all(not x["problems"] for x in widths.values()), str(widths)[:300]
    return "五档页面、侧栏、人工批次提示、版本告警、异常核查与弹窗横溢及噪音检查"


def run(indices=range(1, 24)):
    for i in indices:
        errors.clear()
        try:
            p.set_viewport_size({"width": 1440, "height": 960})
            fresh()
            message = globals()["w" + str(i)]()
            assert not errors, errors[:3]
            log[i] = dict(passed=True, detail=message)
            print(i, "PASS", message, flush=True)
        except Exception as exc:
            log[i] = dict(passed=False, detail=str(exc)[:350], errors=errors[:3])
            print(i, "FAIL", traceback.format_exc()[-540:], errors[:2], flush=True)
            try:
                shot("failure" + str(i))
            except Exception:
                pass
        (out / "checks.json").write_text(json.dumps(log, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    with sync_playwright() as driver:
        browser = driver.chromium.launch(
            executable_path=os.getenv("CHROME") or None, timeout=240000
        )
        p = browser.new_page()
        p.set_default_timeout(12000)
        p.on("pageerror", lambda e: errors.append(str(e)))
        run(list(map(int, sys.argv[1:])) or range(1, 24))
        browser.close()
        assert all(x["passed"] for x in log.values())
