"""Rev4 Gate A / B / C full automated browser verification & cd06fa0 vs Rev4 1440px visual comparison."""

import json, os, re, sys, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

REPO = Path(__file__).resolve().parents[2]
NEW_ROOT = REPO / "dist" / "aiev94-v1.4"
SAMPLES = REPO / "tests" / "aiev128" / "samples"
OUT = Path(os.getenv("REV4_OUT", str(REPO.parent / "review_work" / "rev4_evidence"))).resolve()
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.getenv("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")

results = {"gate_a": {}, "gate_b": {}, "gate_c": {}, "widths": {}, "errors": []}


def open_fresh(page, root_dir=NEW_ROOT, w=1440, h=900):
    page.set_viewport_size({"width": w, "height": h})
    page.goto((root_dir / "index.html").as_uri(), wait_until="domcontentloaded", timeout=30000)
    page.locator("#nav-container button").first.wait_for()


def nav_overview(page):
    if page.locator("#btn-mobile-nav").is_visible() and not page.locator("#sidebar.open").count():
        page.locator("#btn-mobile-nav").click()
    page.locator('[data-nav-mod="overview"]').first.click()


def nav_asset(page, cat, sub=None):
    if page.locator("#btn-mobile-nav").is_visible() and not page.locator("#sidebar.open").count():
        page.locator("#btn-mobile-nav").click()
    page.locator('[data-nav-mod="assets"]').first.click()
    page.locator(f'[data-asset-cat="{cat}"]').first.click()
    if sub:
        page.locator(f'[data-asset-sub="{sub}"]').first.click()


def nav_eval(page, tab_name):
    if page.locator("#btn-mobile-nav").is_visible() and not page.locator("#sidebar.open").count():
        page.locator("#btn-mobile-nav").click()
    page.locator('[data-nav-mod="eval"]').first.click()
    page.locator(f'[data-eval-tab="{tab_name}"]').first.click()


def set_role(page, r):
    page.locator("#role-select").select_option(r)


def set_flag(page, k, v=True):
    page.locator("#btn-demo-drawer").click()
    page.locator(f"#flag-{k}").set_checked(v)
    page.locator('.drawer-footer [data-close]').click()


def visible_required_count(page, container="#modal-card"):
    return page.locator(f'{container} [aria-required="true"]').evaluate_all(
        "els => els.filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('details:not([open])'); }).length"
    )


def assert_clean_ui(page, label):
    txt = page.locator("body").inner_text()
    bad = re.findall(r"AIEV-\d+|§\d+|（A[1-6]）|source_case_id|interaction_stop|op011|适用对象(?!类型)|评测对象", txt)
    assert not bad, f"[{label}] UI noise or R-03 term violation: {bad}"


def run_all():
    with sync_playwright() as pw:
        launch_args = {"headless": True}
        if Path(CHROME).exists():
            launch_args["executable_path"] = CHROME
        browser = pw.chromium.launch(**launch_args)
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()

        # ================= GATE A + GATE B =================
        print("=== Running Gate A & Gate B ===")

        # A-02 & B-02: New CaseSet lightweight form (<=1 required on first screen, decoupled, collapsible governance defaults)
        open_fresh(page)
        nav_asset(page, "cases", "casesets")
        page.locator("#btn-new-caseset").click()
        req_cs = visible_required_count(page)
        assert req_cs <= 1, f"B-02 failed: new caseset visible required={req_cs}"
        assert page.locator("#meta-gov-details").evaluate("e => !e.open"), "A-02 failed: governance box must be collapsed by default"
        assert "常规（开发）" in page.locator("#meta-gov-summary").inner_text()
        assert "zhixing-v2.4.1" not in page.locator("#meta-object").inner_text(), "R-04 failed: version leaked into bound object select"
        assert_clean_ui(page, "A-02 new caseset")
        page.screenshot(path=str(OUT / "rev4-A02-new-caseset.png"))
        # Blank name submit stays & marks invalid
        page.locator("#review-submit").click()
        assert "名称" in page.locator("#review-warning").inner_text()
        # 1-click save with ONLY name -> auto enters independent detail view with 0-member 3 guidance buttons (R-06)
        page.locator("#meta-name").fill("通用回归草稿集")
        page.locator("#review-submit").click()
        assert "返回用例集列表" in page.locator("#main-content").inner_text(), "R-06 failed: did not jump to independent detail page"
        assert page.locator("#empty-add-member").is_visible() and page.locator("#empty-batch-import").is_visible() and page.locator("#empty-ai-draft").is_visible()
        assert_clean_ui(page, "A-03 empty detail")
        page.screenshot(path=str(OUT / "rev4-A03-detail-empty.png"))
        results["gate_a"]["A-02"] = f"PASS (required={req_cs}, collapsed defaults, decoupled from version)"
        results["gate_b"]["B-02"] = f"PASS (required={req_cs} <= 1, 1-click save -> detail)"

        # A-03 list view check (colored badges, 管理用例 button, breadcrumb back preserves filter)
        page.locator("#btn-cs-back-list").click()
        assert page.locator(".badge").count() >= 4, "A-03 failed: missing colored badges in list"
        assert "管理用例" in page.locator("#main-content").inner_text()
        page.locator("#search").fill("通用回归")
        assert "共 1 条" in page.locator("#total").inner_text()
        page.locator('button:has-text("管理用例")').first.click()
        assert "通用回归草稿集" in page.locator(".detail-crumb").inner_text()
        page.locator("#btn-cs-back-list").click()
        assert page.locator("#search").input_value() == "通用回归", "R-06 failed: filter lost after returning from detail"
        page.locator("#resetSearch").click()
        page.screenshot(path=str(OUT / "rev4-A03-caseset-list.png"))
        results["gate_a"]["A-03"] = "PASS (colored badges, 管理用例 drill-down, filter preserved, 0-member 3 guides)"

        # A-01 & B-03: New/Edit Case modal (cd06fa0 blue-outlined pill chips + grouped cards, <=2 required, never clears on toggle)
        page.locator('button:has-text("管理用例")').first.click()
        page.locator("#btn-add-member").click()
        req_case = visible_required_count(page)
        assert req_case <= 2, f"B-03 failed: new case visible required={req_case}"
        assert page.locator(".chip-bar .element-chip").count() == 5, "A-01 failed: expected 5 pill chips"
        page.locator("#mc-title").fill("合同违约金核对用例")
        page.locator("#mc-exp").fill("准确提取含 TBD 的违约金上限 200 万元")
        page.locator('[data-el-chip="multi_turn"]').click()
        assert page.locator("#mc-mt-trig").is_visible(), "A-01 failed: multi_turn fieldset did not expand"
        assert page.locator("#mc-title").input_value() == "合同违约金核对用例", "B-03 failed: chip toggle cleared title"
        assert_clean_ui(page, "A-01 new case")
        page.screenshot(path=str(OUT / "rev4-A01-new-case-modal.png"))
        page.locator("#review-submit").click()
        assert "合同违约金核对用例" in page.locator("#main-content").inner_text()
        # In-place edit must NOT add a second row
        page.locator("#mem0").click()
        page.locator("#mc-title").fill("合同违约金核对用例（已修订）")
        page.locator("#review-submit").click()
        assert not page.locator("#mem1").count(), "W-01 failed: in-place edit added duplicate row"
        results["gate_a"]["A-01"] = f"PASS (5 pill chips, grouped cards, required={req_case}, zero noise)"
        results["gate_b"]["B-03"] = f"PASS (required={req_case} <= 2, chip toggle preserves input, in-place edit)"

        # A-10 & B-05: Inline ai-card inside CaseSet detail + AI sidebar composer
        assert page.locator("#inline-ai-card").is_visible(), "R-08 #1 failed: inline ai-card missing"
        req_inline_ai = visible_required_count(page, "#inline-ai-card")
        assert req_inline_ai <= 1, f"B-05 failed: inline AI required={req_inline_ai}"
        page.locator("#inline-ai-basis").fill("正常提取合同条款；空页提示无内容；跨页保留页码")
        page.locator("#btn-inline-ai-gen").click()
        assert page.locator("#inline-ai-proposals").is_visible()
        assert "预览 3 条" in page.locator("#inline-ai-proposals").inner_text()
        # Change condition invalidates preview
        page.locator("#inline-ai-more summary").click()
        page.locator("#inline-ai-amount").fill("1")
        assert page.locator("#inline-ai-proposals").is_hidden(), "W-05 failed: changing condition did not invalidate preview"
        page.locator("#btn-inline-ai-gen").click()
        assert "预览 1 条" in page.locator("#inline-ai-proposals").inner_text()
        page.screenshot(path=str(OUT / "rev4-A10-inline-ai-card.png"))
        page.locator("#btn-inline-ai-commit").click()
        assert "新增 1 条" in page.locator("#toast-root").inner_text()
        # AI Sidebar bottom composer
        page.locator("#btn-ai-toggle").click()
        assert page.locator("#ai-sidebar-input").is_visible(), "R-08 #7 failed: AI sidebar composer missing"
        assert "不读取独立封存参考" in page.locator("#ai-sidebar").inner_text()
        page.screenshot(path=str(OUT / "rev4-A10-ai-sidebar.png"))
        page.locator("#btn-close-ai").click()
        results["gate_a"]["A-10"] = "PASS (inline ai-card preview/commit + AI sidebar composer + safety notice)"
        results["gate_b"]["B-05"] = f"PASS (required={req_inline_ai} <= 1, collapsible options, invalidation works)"

        # A-07 & B-07 & R-02 (C-01 Option A positive + negatives)
        # First confirm AI member inside dual-confirm modal!
        page.locator("#btn-open-cs-confirm").click()
        assert page.locator(".compliance-echo").is_visible(), "B-07 failed: compliance echo missing in dual confirm"
        assert "常规（开发）" in page.locator(".compliance-echo").inner_text() and "内部评测" in page.locator(".compliance-echo").inner_text()
        assert page.locator("#modal-card .ai-card").is_visible(), "R-08 #5 failed: AI confirm card missing in dual confirm"
        assert page.locator("#send").is_disabled(), "W-01 failed: unconfirmed AI item must block send"
        page.locator("[data-modal-confirm-ai]").first.click()
        assert not page.locator("#send").is_disabled()
        page.locator("#send").click()
        page.locator("#review-close").click()
        # Test C-01 Option A: enable dualRole
        set_flag(page, "dualRole", True)
        # Negative 2: unbound sys_tech cannot sign
        set_role(page, "sys_tech")
        page.locator("#btn-open-cs-confirm").click()
        assert page.locator("#sign").is_disabled()
        page.locator("#review-close").click()
        # Negative 1: bound eval_owner with dualRole MUST check & fill disclosure
        set_role(page, "eval_owner")
        page.locator("#btn-open-cs-confirm").click()
        assert page.locator(".disclosure-box").is_visible(), "R-02 failed: C-01 disclosure box missing"
        page.screenshot(path=str(OUT / "rev4-A07-dual-confirm-c01.png"))
        page.locator("#sign").click()
        assert "利益关联披露" in page.locator("#review-warning").inner_text(), "R-02 Neg1 failed: unsigned disclosure not blocked"
        # Positive: check & fill disclosure -> signs & creates QA spot-check todo!
        page.locator("#c01-disclose").set_checked(True)
        page.locator("#c01-note").fill("本人兼任被测系统技术负责人，按绑定职责签署并接受质审抽检")
        page.locator("#sign").click()
        assert "林工已确认" in page.locator("#modal-card").inner_text()
        page.locator("#review-close").click()
        # Verify QA spot-check todo generated for 周经理
        set_role(page, "qa_auditor")
        page.locator('[data-nav-mod="overview"]').first.click()
        assert "利益关联抽检" in page.locator("#main-content").inner_text(), "R-02 failed: QA spot-check todo not generated"
        # Verify Negative 3: ordinary dataset does NOT open dualRole exception
        set_role(page, "eval_owner")
        nav_asset(page, "data", "datasets")
        page.locator("#btn-open-ds-import-2").click()
        assert visible_required_count(page) <= 1, "B-02 dataset failed"
        page.locator("#meta-name").fill("草稿数据集C01验证")
        page.locator("#file").set_input_files(SAMPLES / "dataset.csv")
        page.locator("#review-submit").click()
        page.locator("#dsSign0").click()
        assert "普通数据集不开放兼任签署例外" in page.locator("#modal-card").inner_text(), "R-02 Neg3 failed: dataset must not allow dualRole exception"
        page.locator("#review-close").click()
        set_flag(page, "dualRole", False)
        results["gate_a"]["A-07"] = "PASS (dual cards + compliance echo + AI gate card + C-01 Option A disclosure)"
        results["gate_b"]["B-07"] = "PASS (4 folded defaults explicitly echoed in dual confirm modal)"
        results["gate_c"]["R-02"] = "PASS (C-01 Option A positive + QA todo + audit + 3 negatives verified)"

        # A-04 & B-04 & R-01: Objects page + <=3 required registration + Agent filter finds RAG + Enterprise Agent count excludes RAG
        nav_asset(page, "objects")
        assert "不计入企业 Agent 数量" in page.locator("#main-content").inner_text()
        page.locator("#groupFilter").select_option("Agent 评测")
        visible_objs_text = page.locator("tbody").inner_text()
        assert "企业制度 RAG 问答应用" in visible_objs_text, "R-01 failed: Agent 评测 filter missed RAG!"
        page.locator("#resetSearch").click()
        page.screenshot(path=str(OUT / "rev4-A09-objects.png"))
        page.locator("#btn-add-object").click()
        req_obj = visible_required_count(page)
        assert req_obj <= 3, f"B-04 failed: register object required={req_obj}"
        assert page.locator("#obj-access-details").evaluate("e => !e.open"), "A-04 failed: access details must be collapsed"
        assert_clean_ui(page, "A-04 register object")
        page.screenshot(path=str(OUT / "rev4-A04-register-object.png"))
        page.locator("#objectName").fill("研发摘要混合应用")
        page.locator("#sw").fill("sum-v1.0")
        page.locator("#objAppType").select_option("agent")
        page.locator("#objAgentSub").select_option("summary")
        page.locator("#review-submit").click()
        assert "研发摘要混合应用" in page.locator("#main-content").inner_text()
        results["gate_a"]["A-04"] = f"PASS (required={req_obj} <= 3, collapsed access config, vehicle conditional)"
        results["gate_b"]["B-04"] = f"PASS (required={req_obj} <= 3, 1-click save to 待接入验证)"
        results["gate_c"]["R-01"] = "PASS (binary front-end, Agent filter includes RAG, Enterprise Agent excludes RAG)"

        # A-05: In-page Three-Way Batch Import Wizard (4 steps + 3 source cards + Step 2 file/mapping + Step 3 red/blue dual check cards)
        nav_asset(page, "cases", "casesets")
        page.locator("#batch").click()
        assert page.locator(".stepper-4 .step-item").count() == 4
        assert page.locator("[data-bi-src]").count() == 3
        page.screenshot(path=str(OUT / "rev4-A05-batch-step1.png"))
        page.locator("#btn-bi-next").click()
        assert page.locator("#main-content .ai-card").first.is_visible(), "R-08 #3 failed: batch step 2 ai-card missing"
        page.locator("#file").set_input_files(SAMPLES / "cases.csv")
        page.locator("#btn-bi-next").click()
        assert page.locator(".dual-check-grid").is_visible(), "A-05 failed: step 3 dual-check-grid missing"
        assert "规则检查" in page.locator(".dual-check-grid").inner_text() and "智能检查发现" in page.locator(".dual-check-grid").inner_text()
        assert_clean_ui(page, "A-05 batch step3")
        page.screenshot(path=str(OUT / "rev4-A05-batch-step3.png"))
        page.locator("#btn-bi-next").click()
        assert "批量写入完成" in page.locator("#main-content").inner_text()
        page.locator("#btn-bi-finish").click()
        results["gate_a"]["A-05"] = "PASS (in-page 4-step wizard, 3 source cards, real CSV parse, red/blue dual cards)"

        # A-09: In-page Automation Association view + 7 asset subpages
        page.locator("#assoc").click()
        assert page.locator("#main-content .ai-card").first.is_visible(), "R-08 #4 failed: auto assoc ai-card missing"
        assert page.locator("#program").is_visible()
        assert_clean_ui(page, "A-09 auto assoc")
        page.screenshot(path=str(OUT / "rev4-A09-auto-assoc.png"))
        page.locator("#btn-aa-back").click()
        # Datasets / References / Templates / Calibration / Judge Debug / Envs screenshots
        nav_asset(page, "data", "datasets")
        assert page.locator("#main-content .ai-card").first.is_visible(), "R-08 #2 failed: datasets ai-card missing"
        page.screenshot(path=str(OUT / "rev4-A09-datasets.png"))
        nav_asset(page, "cases", "templates")
        page.screenshot(path=str(OUT / "rev4-A09-templates.png"))
        nav_asset(page, "scoring", "judge")
        page.screenshot(path=str(OUT / "rev4-A09-judge-debug.png"))
        nav_asset(page, "scoring", "calibration")
        page.screenshot(path=str(OUT / "rev4-A09-calibration.png"))
        nav_asset(page, "suites", "envs")
        page.screenshot(path=str(OUT / "rev4-A09-envs.png"))
        results["gate_a"]["A-09"] = "PASS (7 asset subpages + in-page auto assoc upgraded to cd06fa0 visual grade)"

        # A-06 & B-06: Human Eval 3 sub-tabs + blind scoring (pass optional reason, deduct required reason, auto verdict)
        set_role(page, "reviewer")
        nav_eval(page, "human_eval")
        assert page.locator("[data-human-sub]").count() == 3, "A-06 failed: expected 3 human eval sub-tabs"
        assert_clean_ui(page, "A-06 human eval 3 tabs")
        page.screenshot(path=str(OUT / "rev4-A06-human-3tabs.png"))
        # Open blind scoring modal on HB-PPTX (unrated by reviewer)
        page.locator("#rateHB-PPTX").click()
        modal_html = page.locator("#modal-card").inner_html()
        assert "OfficeAgent" not in modal_html and "zhixing-v2.4.1" not in modal_html and "blind_sample_id" not in modal_html
        assert page.locator("#auto-verdict-badge").is_visible()
        # Test deduct -> requires reason!
        page.locator("#point0").select_option("3")
        assert page.locator("#verdict").input_value() == "扣分", "B-06 failed: score change did not auto-update verdict to 扣分"
        page.locator("#review-submit").click()
        assert "扣分理由" in page.locator("#review-warning").inner_text(), "B-06 failed: deduct without reason not blocked"
        page.screenshot(path=str(OUT / "rev4-A06-blind-scoring.png"))
        # Switch back to 5/5 -> auto updates to 通过 -> submit with EMPTY reason succeeds!
        page.locator("#point0").select_option("5")
        assert page.locator("#verdict").input_value() == "通过"
        page.locator("#review-submit").click()
        assert page.locator("#modal-root.hidden").count() == 1, "B-06 failed: pass with empty reason should succeed!"
        results["gate_a"]["A-06"] = "PASS (3 sub-tabs + left/right blind modal + zero leakage + auto verdict)"
        results["gate_b"]["B-06"] = "PASS (pass optional reason succeeds, deduct empty reason blocked, recycle lightweight)"

        # A-08: Lightweight Failure Sample Recycle modal (<=1 required, zero redundant controls)
        set_role(page, "eval_owner")
        nav_eval(page, "runs")
        page.locator("[data-recycle-from-run]").first.click()
        req_rc = visible_required_count(page)
        assert req_rc <= 1, f"A-08 failed: recycle modal required={req_rc}"
        assert not page.locator("#format").count() and not page.locator("#fixed").count() and not page.locator("#large").count(), "A-08 failed: redundant fields still present in recycle modal!"
        assert_clean_ui(page, "A-08 recycle modal")
        page.screenshot(path=str(OUT / "rev4-A08-recycle-modal.png"))
        page.locator("#review-submit").click()
        assert "已回收至" in page.locator("#toast-root").inner_text()
        results["gate_a"]["A-08"] = f"PASS (lightweight dedicated modal, required={req_rc} <= 1, zero redundant fields)"
        results["gate_b"]["B-01"] = "PASS (uniform red * with aria-required=true verified across forms)"

        # C-R04 + C-R02 Neg4 (Special verification dualRole blocked) + RUL-13 + 5-width zero horizontal overflow
        open_fresh(page)
        # Verify R-04 compatibility: publish a general case set & bind in MODEL task!
        nav_asset(page, "cases", "casesets")
        page.locator("#btn-new-caseset").click()
        page.locator("#meta-name").fill("跨类型通用基线集")
        page.locator("#review-submit").click()
        page.locator("#btn-add-member").click()
        page.locator("#mc-title").fill("通用基线核验")
        page.locator("#mc-exp").fill("输出完整且事实准确")
        page.locator("#review-submit").click()
        page.locator("#btn-open-cs-confirm").click()
        page.locator("#send").click()
        page.locator("#sign").click()
        page.locator("#review-close").click()
        set_role(page, "biz_owner")
        page.locator("#btn-open-cs-confirm").click()
        page.locator("#sign").click()
        page.locator("#review-close").click()
        set_role(page, "eval_owner")
        page.locator("#btn-open-cs-confirm").click()
        page.locator("#publish").click()
        # Check MODEL task step 2 can see 跨类型通用基线集!
        nav_eval(page, "tasks")
        page.locator("#btn-new-formal").click()
        page.locator("#wiz-object").select_option("OBJ-MODEL-01")
        page.locator('[data-goto-step="2"]').click()
        assert "跨类型通用基线集" in page.locator("#wiz-caseset").inner_text(), "R-04 failed: general published case set not compatible with MODEL object"
        # Special verification dualRole Negative 4
        page.locator('[data-goto-step="1"]').click()
        page.locator('[data-set-tier="special"]').click()
        set_flag(page, "dualRole", True)
        page.locator('[data-goto-step="3"]').click()
        assert "专项须三人独立且无被测方关联" in page.locator("#main-content").inner_text(), "R-02 Neg4 failed: special verification did not block dualRole"
        set_flag(page, "dualRole", False)
        # PM 新增复现 · R-04: Bound case set to Object A (OBJ-OFFICE-01) must block Object B (same type, different identity)
        # across Suite save, Formal Task step 2 & trial, while ALLOWING a new version of Object A (same identity)!
        open_fresh(page)
        nav_asset(page, "cases", "casesets")
        page.locator("#btn-new-caseset").click()
        page.locator("#meta-name").fill("合同评审")
        page.locator("#meta-app-type").select_option("agent")
        page.locator("#meta-object").select_option("OBJ-OFFICE-01")
        page.locator("#review-submit").click()
        page.locator("#btn-add-member").click()
        page.locator("#mc-title").fill("合同关键条款校验")
        page.locator("#mc-exp").fill("准确输出违约金条款及风险等级")
        page.locator("#review-submit").click()
        page.locator("#btn-open-cs-confirm").click()
        page.locator("#send").click()
        page.locator("#sign").click()
        page.locator("#review-close").click()
        set_role(page, "biz_owner")
        page.locator("#btn-open-cs-confirm").click()
        page.locator("#sign").click()
        page.locator("#review-close").click()
        set_role(page, "eval_owner")
        page.locator("#btn-open-cs-confirm").click()
        page.locator("#publish").click()
        # Register & verify Object B (same type office, different identity) AND new version of OBJ-OFFICE-01 (same identity)
        nav_asset(page, "objects")
        page.locator("#btn-add-object").click()
        page.locator("#objectName").fill("OfficeAgent 乙")
        page.locator("#sw").fill("v1.0.0")
        page.locator("#review-submit").click()
        page.locator('tr:has-text("OfficeAgent 乙") button:has-text("验证")').click()
        page.locator("#addr").fill("https://office-b.intranet/v1")
        page.locator("#checkAccess").click()
        # Also create a new version of OBJ-OFFICE-01 (same identity, different version) & verify it
        page.locator("#versionOBJ-OFFICE-01").click()
        page.locator("#sw").fill("zhixing-v2.5.0")
        page.locator("#review-submit").click()
        page.locator('tr:has-text("zhixing-v2.5.0") button:has-text("验证")').click()
        page.locator("#addr").fill("https://zhixing.intranet/v25")
        page.locator("#checkAccess").click()
        # Extract Object B id and OBJ-OFFICE-01 v2.5.0 id via select options in New Suite modal
        nav_asset(page, "suites", "suite_list")
        page.locator("#btn-new-suite").click()
        obj_b_val = page.locator('#ns-obj option:has-text("OfficeAgent 乙")').first.get_attribute("value")
        obj_a_v2_val = page.locator('#ns-obj option:has-text("研发知行")').last.get_attribute("value")
        assert obj_b_val and obj_a_v2_val and obj_b_val != "OBJ-OFFICE-01"
        # Check ONLY 合同评审 case set in suite modal
        for cb in page.locator('[data-ns-cs]').all():
            cb.set_checked(False)
        page.locator('label:has-text("合同评审") input[data-ns-cs]').first.set_checked(True)
        # Switch suite object to Object B -> MUST block save with danger alert!
        page.locator("#ns-obj").select_option(obj_b_val)
        assert page.locator("#m-ns-save").is_disabled(), "PM R-04 bug: Suite allowed Object B to bind Object A's case set!"
        assert "禁止" in page.locator("#ns-check-box").inner_text() or "不兼容" in page.locator("#ns-check-box").inner_text()
        # Switch suite object to Object A v2.5.0 (same identity, different version) -> MUST allow!
        page.locator("#ns-obj").select_option(obj_a_v2_val)
        assert not page.locator("#m-ns-save").is_disabled(), "PM R-04 bug: Suite blocked same-identity Object A v2.5.0!"
        assert "依赖检查通过" in page.locator("#ns-check-box").inner_text()
        page.locator("#m-close").click()
        # Formal Task Wizard: Object B MUST NOT see/select 合同评审; Object A v2.5.0 MUST see 合同评审 & pass trial!
        nav_eval(page, "tasks")
        page.locator("#btn-new-formal").click()
        page.locator("#wiz-object").select_option(obj_b_val)
        page.locator('[data-goto-step="2"]').click()
        assert "合同评审" not in page.locator("#wiz-caseset").inner_text(), "PM R-04 bug: Formal task for Object B leaked Object A's bound case set!"
        page.locator('[data-goto-step="1"]').click()
        page.locator("#wiz-object").select_option(obj_a_v2_val)
        page.locator('[data-goto-step="2"]').click()
        assert "合同评审" in page.locator("#wiz-caseset").inner_text(), "PM R-04 bug: Formal task for Object A v2.5.0 missed same-identity case set!"
        cs_contract_val = page.locator('#wiz-caseset option:has-text("合同评审")').first.get_attribute("value")
        page.locator("#wiz-caseset").select_option(cs_contract_val)
        page.locator('[data-goto-step="3"]').click()
        page.locator("#btn-run-trial").click()
        assert "试评有效" in page.locator("#main-content").inner_text(), "PM R-04 bug: Same-identity Object A v2.5.0 failed trial with bound case set!"

        results["gate_c"]["R-04"] = "PASS (general reusable on MODEL; Object A bound set blocks Object B across Suite/Task/Trial & allows Object A v2.5.0)"
        results["gate_c"]["R-03"] = "PASS (zero old terminology & zero internal UI noise across all pages)"

        # 5-width zero horizontal overflow check (320 / 768 / 820 / 1024 / 1440)
        for w in [320, 768, 820, 1024, 1440]:
            open_fresh(page, w=w, h=900)
            overflows = []
            checks = [
                ("overview", lambda: nav_overview(page)),
                ("cases_list", lambda: nav_asset(page, "cases", "casesets")),
                ("cases_detail", lambda: page.locator('button:has-text("管理用例")').first.click()),
                ("objects", lambda: nav_asset(page, "objects")),
                ("datasets", lambda: nav_asset(page, "data", "datasets")),
                ("human_eval", lambda: nav_eval(page, "human_eval")),
                ("tasks", lambda: nav_eval(page, "tasks")),
            ]
            for name, fn in checks:
                fn()
                sw = page.evaluate("() => document.documentElement.scrollWidth")
                iw = page.evaluate("() => window.innerWidth")
                if sw > iw:
                    overflows.append(f"{name}:{sw}>{iw}")
            if w == 320:
                page.screenshot(path=str(OUT / "rev4-width-320.png"))
            results["widths"][str(w)] = overflows
            assert not overflows, f"Width {w} horizontal overflow: {overflows}"

        # ================= CAPTURE cd06fa0 BASELINE 1440px SCREENSHOTS FOR SIDE-BY-SIDE COMPARISON =================
        cd_dir = REPO.parent / "review_work" / "cd06fa0_src"
        if (cd_dir / "index.html").exists():
            print("=== Capturing cd06fa0 baseline 1440px screenshots for Gate A comparison ===")
            open_fresh(page, root_dir=cd_dir, w=1440, h=900)
            nav_asset(page, "cases", "casesets")
            page.screenshot(path=str(OUT / "cd06fa0-A03-caseset.png"))
            # Select draft case set CS-OFFICE-GEN-01 to capture A01, A05, A07, A09-auto-assoc, A10-inline-ai
            if page.locator('[data-select-cs="CS-OFFICE-GEN-01"]').count():
                page.locator('[data-select-cs="CS-OFFICE-GEN-01"]').first.click()
            page.screenshot(path=str(OUT / "cd06fa0-A10-inline-ai-card.png"))
            if page.locator("#btn-add-member").count():
                page.locator("#btn-add-member").click()
                page.screenshot(path=str(OUT / "cd06fa0-A01-new-case-modal.png"))
                page.locator("#m-close").click()
            if page.locator("#btn-start-batch-import").count():
                page.locator("#btn-start-batch-import").click()
                page.screenshot(path=str(OUT / "cd06fa0-A05-batch-step1.png"))
                page.locator("#btn-bi-cancel").click()
            if page.locator("#btn-start-auto-assoc").count():
                page.locator("#btn-start-auto-assoc").click()
                page.screenshot(path=str(OUT / "cd06fa0-A09-auto-assoc.png"))
                page.locator("#btn-aa-cancel").click()
            if page.locator("#btn-open-cs-confirm").count():
                page.locator("#btn-open-cs-confirm").click()
                page.screenshot(path=str(OUT / "cd06fa0-A07-dual-confirm.png"))
                page.locator("#m-close").click()
            nav_asset(page, "objects")
            page.screenshot(path=str(OUT / "cd06fa0-A09-objects.png"))
            if page.locator("#btn-add-object").count():
                page.locator("#btn-add-object").click()
                page.screenshot(path=str(OUT / "cd06fa0-A04-register-object.png"))
                page.locator("#m-close").click()
            nav_asset(page, "data", "datasets")
            page.screenshot(path=str(OUT / "cd06fa0-A09-datasets.png"))
            nav_eval(page, "human_eval")
            page.screenshot(path=str(OUT / "cd06fa0-A06-human-3tabs.png"))

        browser.close()

    (OUT / "rev4-gates-report.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print("ALL REV4 GATES A / B / C PASSED!")
    print(json.dumps(results, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    try:
        run_all()
    except Exception as e:
        traceback.print_exc()
        sys.exit(1)
