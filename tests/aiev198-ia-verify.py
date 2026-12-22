#!/usr/bin/env python3
"""
AIEV-198 End-to-End Playwright Verification (PR #24)
Verifies across BOTH dual entries (dist/index.html & dist/aiev94-v1.4/index.html)
and BOTH required viewports (1440x900 & 1280x800), plus cold-start (?coldStart=1)
and 89-page module-labels guard:
  1. Eval Center 3 Tabs (评测任务 | 执行记录 | 专家评审) + 4 Runs sub-tabs + 3 Expert Review sub-tabs
  2. 2x3 Orthogonal Model (在线评测 / 离线评测 in Step 1; live scoring summary in Step 2; offline gate in Step 3)
  3. RUL-14 Front-end Binary Taxonomy (Agent 评测 [自主 Agent / 工作流 Agent] | 模型评测),
     0 occurrences of forbidden terms (非 Agent / 离线回灌 / 数据回灌 / 全局运行),
     Zhixing compact 1-line entry selector, RAG default-collapsed 8-stage observability details,
     and underlying enterpriseAgentCount() excluding APPLICATION
  4. Domain deduplication across Workbench / Assets / Quality / Admin
  5. Zero console errors, zero page errors, zero horizontal overflow across all screens & cold-start
  6. 89-page module-labels full walkthrough with zero undefined descriptions and zero overflow
"""
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PORT = 8768
ROOT_URL = f"http://127.0.0.1:{PORT}/index.html"
V14_URL = f"http://127.0.0.1:{PORT}/aiev94-v1.4/index.html"
FORBIDDEN_PATTERNS = [
    ("非 Agent", re.compile(r"非\s*Agent")),
    ("离线回灌", re.compile(r"离线回灌")),
    ("数据回灌", re.compile(r"数据回灌")),
    ("全局运行", re.compile(r"全局运行")),
]

results = []


def ok(item_id, detail):
    results.append({"id": item_id, "status": "PASS", "detail": detail})
    print(f"✔ [{item_id}] {detail}")


def fail(item_id, detail):
    results.append({"id": item_id, "status": "FAIL", "detail": detail})
    print(f"✘ [{item_id}] {detail}", file=sys.stderr)
    raise AssertionError(f"[{item_id}] {detail}")


def assert_cond(cond, item_id, detail):
    if cond:
        ok(item_id, detail)
    else:
        fail(item_id, detail)


def check_page_health(page, label, width):
    info = page.evaluate("""() => ({
      text: document.body.innerText,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth
    })""")
    if info["scrollW"] > info["clientW"]:
        fail(f"OVERFLOW-{label}-{width}", f"{label} ({width}px) 横向溢出: scrollW={info['scrollW']} > clientW={info['clientW']}")
    for name, pat in FORBIDDEN_PATTERNS:
        if pat.search(info["text"]):
            fail(f"FORBIDDEN-{label}-{width}", f"{label} ({width}px) 前台可见文案残留禁用词「{name}」")


def verify_viewport(browser, entry_name, base_url, width, height):
    console_errors = []
    page_errors = []
    context = browser.new_context(viewport={"width": width, "height": height})
    page = context.new_page()
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    tag = f"{entry_name}-{width}x{height}"

    page.goto(base_url, wait_until="networkidle")
    check_page_health(page, f"{tag}-workbench-summary", width)

    # 1. Workbench (工作台)
    ov_tabs = [t.strip() for t in page.locator(".module-tabs .module-tab").all_inner_texts()]
    assert_cond(ov_tabs == ["我的待办与动态", "协作与待办"], f"{tag}-WORKBENCH-TABS", f"工作台主 Tab 精确为 {ov_tabs}")
    ov_body = page.locator("#main-content").inner_text()
    assert_cond("专家评审工作台" in ov_body and "离线评测（结果包核验）" in ov_body, f"{tag}-WORKBENCH-QUICK", "工作台快捷入口已同步为「专家评审工作台」「离线评测（结果包核验）」")
    page.click('[data-ov-tab="collab"]')
    check_page_health(page, f"{tag}-workbench-collab", width)
    p12_pills = page.locator("[data-p12-sub]").evaluate_all("els => els.map(e => e.dataset.p12Sub)")
    assert_cond("P12-UI-06" not in p12_pills and len(p12_pills) == 4, f"{tag}-NO-DUP-P12-06", f"协作与待办已移除重复 P12-UI-06（当前：{p12_pills}）")

    # 2. Eval Center 3 Tabs + Sub-tabs + Compact Filters
    page.click('[data-nav-mod="eval"]')
    check_page_health(page, f"{tag}-eval-tasks", width)
    eval_tabs = [t.strip() for t in page.locator(".module-tabs .module-tab").all_inner_texts()]
    assert_cond(eval_tabs == ["评测任务", "执行记录", "专家评审"], f"{tag}-EVAL-3TABS", f"评测中心主 Tab 精确为 {eval_tabs}")
    assert_cond(page.locator("#task-filter-objtype").count() == 1 and page.locator("#task-filter-exec").count() == 1, f"{tag}-TASK-FILTERS", "评测任务单行筛选栏含 RUL-14 分类与在线/离线筛选")

    # Test RUL-14 filter & online/offline filter interaction
    page.select_option("#task-filter-objtype", "WORKFLOW_AGENT")
    wf_cnt = page.locator("#task-filter-count").inner_text()
    assert_cond(wf_cnt.startswith("1 /"), f"{tag}-FILTER-WORKFLOW", f"按工作流 Agent 筛选准确匹配 RAG 任务（{wf_cnt}）")
    page.select_option("#task-filter-objtype", "ALL")
    page.select_option("#task-filter-exec", "offline")
    off_cnt = page.locator("#task-filter-count").inner_text()
    assert_cond(not off_cnt.startswith("0 /"), f"{tag}-FILTER-OFFLINE", f"按离线评测筛选命中离线任务（{off_cnt}）")
    page.click("#btn-task-filter-reset")

    # Runs tab: 4 sub-pills
    page.click('[data-eval-tab="runs"]')
    check_page_health(page, f"{tag}-eval-runs-global", width)
    run_pills = [t.strip() for t in page.locator("[data-runs-sub]").all_inner_texts()]
    assert_cond(run_pills == ["平台运行记录", "离线结果包核验", "自动评分作业", "环境清理状态"], f"{tag}-RUNS-4SUBS", f"执行记录子页签精确为 {run_pills}")
    for sub in ["ledger", "scorejobs", "cleanup"]:
        page.click(f'[data-runs-sub="{sub}"]')
        check_page_health(page, f"{tag}-eval-runs-{sub}", width)

    # Expert Review tab: 3 sub-pills + +新建独立金标批次
    page.click('[data-eval-tab="human_eval"]')
    check_page_health(page, f"{tag}-eval-human-batches", width)
    hb_pills = [t.strip() for t in page.locator("[data-human-sub]").all_inner_texts()]
    assert_cond(hb_pills == ["评审批次与仲裁", "分派与评审员资格", "质审抽检与锁定"], f"{tag}-HUMAN-3SUBS", f"专家评审子页签精确为 {hb_pills}")
    assert_cond(page.locator("#btn-new-hb").inner_text().strip() == "+ 新建独立金标批次", f"{tag}-HUMAN-GOLD-BTN", "专家评审右上角保留「+ 新建独立金标批次」")
    for sub in ["assign", "spotcheck"]:
        page.click(f'[data-human-sub="{sub}"]')
        check_page_health(page, f"{tag}-eval-human-{sub}", width)

    # 3. 2x3 Orthogonal Model in Wizard Step 1 & Step 2 + Zhixing Entry + RAG Collapsible 8-stage
    page.click('[data-eval-tab="tasks"]')
    page.click("#btn-new-formal")
    check_page_health(page, f"{tag}-wizard-step1", width)
    card_titles = [t.strip() for t in page.locator("#path-panel [data-path-card] strong").all_inner_texts()]
    assert_cond(card_titles == ["在线评测", "离线评测"], f"{tag}-WIZ-2CARDS", f"向导第①步评测方式精确为双卡 {card_titles}")

    # Zhixing compact 1-line parallel entry selector
    page.select_option("#wiz-object", "OBJ-OFFICE-01")
    assert_cond(page.locator("#wiz-access-entry").is_visible(), f"{tag}-ZHIXING-ENTRY", "选中「研发知行」展示紧凑 1 行调用入口下拉框")
    entry_opts = page.locator("#wiz-access-entry option").evaluate_all("els => els.map(e => ({v: e.value, d: e.disabled, t: e.textContent}))")
    assert_cond(
        len(entry_opts) == 3 and not entry_opts[0]["d"] and entry_opts[1]["d"] and entry_opts[2]["d"],
        f"{tag}-ZHIXING-ENTRY-STATES",
        "研发知行调用入口：内网后端接口可选，飞书端/Web端待补授权保持禁用"
    )

    # RAG default-collapsed 8-stage observability details
    page.select_option("#wiz-object", "OBJ-RAG-01")
    check_page_health(page, f"{tag}-wizard-step1-rag", width)
    rag_details = page.locator("#path-panel details").first
    assert_cond(rag_details.count() == 1 and rag_details.get_attribute("open") is None, f"{tag}-RAG-COLLAPSED", "选中「企业制度 RAG」时 8 环节可观测范围提示默认折叠")
    rag_details.locator("summary").click()
    assert_cond(rag_details.locator(".badge").count() == 8, f"{tag}-RAG-8STAGES", "展开 RAG 可观测范围完整展示 8 环节状态")

    # Switch back to Office object, switch to Offline mode, verify Step 2 live summary & Step 3 offline gate
    page.select_option("#wiz-object", "OBJ-OFFICE-01")
    page.locator('[data-path-card="已有记录接收"]').click()
    if page.locator("#m-path-confirm").is_visible():
        page.click("#m-path-confirm")
    page.fill("#prepare", "离线结果包演练来源 v1")
    page.fill("#wiz-name", "AIEV198 正交模型验证任务")
    page.click("#btn-wiz-next")
    check_page_health(page, f"{tag}-wizard-step2", width)

    mode_selects = page.locator('#gateForm select[id^="mode-"]')
    ms_count = mode_selects.count()
    assert_cond(ms_count >= 1, f"{tag}-STEP2-METRIC-MODES", f"第②步包含 {ms_count} 个逐指标评分模式选择器")
    # Set all metrics to 人工 -> expect 人工评分 in both summary and top badge
    for i in range(ms_count):
        mode_selects.nth(i).select_option("人工")
    sum_human = page.locator("#wiz-scoring-summary").inner_text()
    top_human = page.locator("#wiz-top-mode-badge").inner_text()
    assert_cond("离线评测" in sum_human and "人工评分" in sum_human and "离线评测" in top_human and "人工评分" in top_human, f"{tag}-LIVE-HUMAN", f"全切人工后实时汇总同步为：{top_human}")
    # Set first metric to 自动 -> if >=2 metrics expect 混合评分, else 自动评分
    mode_selects.first.select_option("自动")
    sum_after = page.locator("#wiz-scoring-summary").inner_text()
    top_after = page.locator("#wiz-top-mode-badge").inner_text()
    expected_label = "混合评分" if ms_count >= 2 else "自动评分"
    assert_cond(expected_label in sum_after and expected_label in top_after, f"{tag}-LIVE-MIX", f"切换单个指标后实时汇总同步为：{top_after}")
    # Set all to 自动 -> 自动评分
    for i in range(ms_count):
        mode_selects.nth(i).select_option("自动")
    top_auto = page.locator("#wiz-top-mode-badge").inner_text()
    assert_cond("自动评分" in top_auto, f"{tag}-LIVE-AUTO", f"全切自动后实时汇总同步为：{top_auto}")

    # Confirm Step 2 -> Step 3 must enforce offline import package gate!
    page.click("#btn-wiz-next")
    step3_txt = page.locator("#main-content").inner_text()
    assert_cond(
        "缺少核验通过的外部回传记录包" in step3_txt and page.locator("#btn-go-import-for-task").is_visible(),
        f"{tag}-STEP3-OFFLINE-GATE",
        "第①步选离线评测后，第③步准确触发外部回传记录包核验门禁并给出补交入口"
    )
    # Discard draft cleanly
    page.click("#btn-back-task-list")
    if page.locator("#discard").is_visible():
        page.click("#discard")

    # 4. Assets & Objects (资产与对象): 指标与评分能力 strictly 5 static pages
    page.click('[data-nav-mod="assets"]')
    page.click('[data-asset-cat="scoring"]')
    check_page_health(page, f"{tag}-assets-scoring", width)
    scoring_subs = page.locator("[data-asset-sub]").evaluate_all("els => els.map(e => e.dataset.assetSub)")
    assert_cond(
        scoring_subs == ["metrics", "checkpack", "scorers", "calibration", "judge"],
        f"{tag}-ASSETS-SCORING-5",
        f"资产与对象「指标与评分能力」精简为 5 个静态能力页（{scoring_subs}）"
    )
    # Verify enterpriseAgentCount governance on Objects page (OBJ-RAG-01 APPLICATION excluded)
    page.click('[data-asset-cat="objects"]')
    check_page_health(page, f"{tag}-assets-objects", width)
    obj_text = page.locator("#main-content").inner_text()
    assert_cond(
        "企业 Agent 统计为 2 个（混合应用 RAG 独立归类，不计入企业 Agent 数量）" in obj_text and "Agent 评测" in obj_text and "非 Agent" not in obj_text,
        f"{tag}-OBJECTS-RUL14",
        "被测对象页按 RUL-14 归类且 enterpriseAgentCount() 严格排除 APPLICATION（企业 Agent 统计为 2 个，排除 RAG）"
    )

    # 5. Quality Operations (质量运营): 4 parallel tabs
    page.click('[data-nav-mod="quality"]')
    check_page_health(page, f"{tag}-quality-compare", width)
    q_tabs = [t.strip() for t in page.locator(".module-tabs .module-tab").all_inner_texts()]
    assert_cond(
        q_tabs == ["实验与选型对比", "专项结果分析", "问题诊断", "持续评测与监测"],
        f"{tag}-QUALITY-4TABS",
        f"质量运营主 Tab 精确为 {q_tabs}"
    )
    page.click('[data-quality-tab="specialists"]')
    check_page_health(page, f"{tag}-quality-specialists", width)
    spec_groups = [t.strip() for t in page.locator("[data-spec-group]").all_inner_texts()]
    assert_cond(
        any("模型评测" in g for g in spec_groups) and any("自主 Agent" in g for g in spec_groups) and any("工作流 Agent" in g for g in spec_groups),
        f"{tag}-QUALITY-SPEC-GROUPS",
        f"专项结果分析三分组精确对齐 RUL-14：{spec_groups}"
    )
    for grp in ["p04", "p05"]:
        page.click(f'[data-spec-group="{grp}"]')
        check_page_health(page, f"{tag}-quality-spec-{grp}", width)
    page.click('[data-quality-tab="diagnosis"]')
    check_page_health(page, f"{tag}-quality-diagnosis", width)
    page.click('[data-quality-tab="continuous"]')
    check_page_health(page, f"{tag}-quality-continuous", width)
    cont_subs = page.locator("[data-quality-sub]").evaluate_all("els => els.map(e => e.dataset.qualitySub)")
    assert_cond("P06-UI-06" in cont_subs and "P08-UI-07" in cont_subs, f"{tag}-QUALITY-CONT-INTEGRATED", "持续评测与监测已整合 P06-UI-06 与 P08-UI-07")
    for ref in ["P06-UI-06", "P08-UI-07"]:
        page.click(f'[data-quality-sub="{ref}"]')
        check_page_health(page, f"{tag}-quality-cont-{ref}", width)

    # 6. Admin (平台管理): 预算与用量 & P15-UI-02 sole entry
    if not page.locator('[data-nav-sub="usage"]').is_visible():
        page.click("#btn-toggle-admin")
    page.click('[data-nav-sub="usage"]')
    check_page_health(page, f"{tag}-admin-usage", width)
    admin_tabs = [t.strip() for t in page.locator(".module-tabs .module-tab").all_inner_texts()]
    assert_cond("预算与用量" in admin_tabs, f"{tag}-ADMIN-USAGE", f"平台管理统一命名为「预算与用量」（{admin_tabs}）")
    page.click('[data-nav-sub="ops"]')
    page.click('[data-admin-sub="P15-UI-02"]')
    check_page_health(page, f"{tag}-admin-ops-p15-02", width)

    # 7. Legacy hash compatibility: #/eval/specialists -> quality/specialists
    page.evaluate("location.hash = '#/eval/specialists'")
    page.wait_for_timeout(120)
    assert_cond(
        page.locator('[data-quality-tab="specialists"].active').count() == 1,
        f"{tag}-LEGACY-HASH-REDIRECT",
        "旧深链 #/eval/specialists 平滑兼容重定向至质量运营 → 专项结果分析"
    )

    # 8. Cold-start mode check at this viewport
    page.goto(f"{base_url}?coldStart=1", wait_until="networkidle")
    check_page_health(page, f"{tag}-coldstart-overview", width)
    page.click('[data-nav-mod="eval"]')
    check_page_health(page, f"{tag}-coldstart-eval", width)
    cs_eval_tabs = [t.strip() for t in page.locator(".module-tabs .module-tab").all_inner_texts()]
    assert_cond(cs_eval_tabs == ["评测任务", "执行记录", "专家评审"], f"{tag}-COLDSTART-3TABS", "冷启动模式下评测中心同样保持 3 Tab 收口")
    page.click("#btn-new-formal")
    check_page_health(page, f"{tag}-coldstart-step1", width)
    cs_cards = [t.strip() for t in page.locator("#path-panel [data-path-card] strong").all_inner_texts()]
    assert_cond(cs_cards == ["在线评测", "离线评测"], f"{tag}-COLDSTART-2CARDS", "冷启动模式下向导第①步同样保持在线/离线二元入口")

    # 9. On primary 1440x900 desktop pass, also run full 89-page module-labels check
    if width == 1440:
        page.goto(base_url, wait_until="networkidle")
        page.click("#module-mode")
        page.click("#btn-nav-roadmap")
        refs = page.evaluate("() => window.AI_EVAL_ALL_89.map(p => [p.ref, p.reqRef.split('/')[0]])")
        assert_cond(len(refs) == 89, f"{tag}-MODULE-LABELS-COUNT", "89 页模块标注总数核验 = 89")
        broken_refs = []
        overflow_refs = []
        missing_req_refs = []
        for ref, req in refs:
            sel = f'[data-rm-open="{ref}"]'
            page.locator(sel).first.evaluate("b => b.click()")
            chk = page.evaluate("""() => ({
              labels: [...document.querySelectorAll('.breadcrumb,.page-title')].map(e => e.dataset.moduleLabel || '').join(' '),
              broken: [...document.querySelectorAll('[data-module-label]')].some(e => (e.getAttribute('aria-description') || '').includes('undefined')),
              overflow: document.documentElement.scrollWidth > window.innerWidth
            })""")
            if req not in chk["labels"]:
                missing_req_refs.append((ref, req, chk["labels"]))
            if chk["broken"]:
                broken_refs.append(ref)
            if chk["overflow"]:
                overflow_refs.append(ref)
            page.locator("#btn-nav-roadmap").evaluate("b => b.click()")
        assert_cond(
            not broken_refs and not overflow_refs and not missing_req_refs,
            f"{tag}-MODULE-LABELS-89",
            f"89/89 页模块标注全量核验通过（broken={broken_refs}, overflow={overflow_refs}, missing_req={missing_req_refs}）"
        )

    assert_cond(
        len(console_errors) == 0 and len(page_errors) == 0,
        f"{tag}-ZERO-ERRORS",
        f"{tag} 全流程 0 控制台报错、0 页面未捕获异常（console={console_errors}, page={page_errors}）"
    )
    context.close()


def main():
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--directory", str(ROOT / "dist")],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    time.sleep(0.8)
    try:
        with sync_playwright() as p:
            exe = os.environ.get("CHROME")
            if not exe:
                for cand in [
                    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
                    str(Path.home() / "Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell"),
                ]:
                    if os.path.exists(cand):
                        exe = cand
                        break
            browser = p.chromium.launch(headless=True, executable_path=exe) if exe else p.chromium.launch(headless=True)
            for entry_name, url in [("root", ROOT_URL), ("v14", V14_URL)]:
                for width, height in [(1440, 900), (1280, 800)]:
                    verify_viewport(browser, entry_name, url, width, height)
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=5)

    passed = sum(1 for r in results if r["status"] == "PASS")
    print(f"\nALL PASSED: {passed} / {len(results)} AIEV-198 checks!")


if __name__ == "__main__":
    main()
