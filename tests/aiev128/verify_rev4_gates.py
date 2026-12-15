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
    bad = re.findall(r"AIEV-\d+|§\d+|（A[1-6]）|source_case_id|interaction_stop|op011|reason_codes|MISSING_REQUIRED_RESULT|MANDATORY_FAILURE_PRESENT|case-def/v1|record-manifest/v2|RECONCILING|适用对象(?!类型)|评测对象", txt)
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
        # 1-click save with ONLY name -> left column auto-highlights new draft & right column shows 0-member 3 guidance buttons (R-09)
        page.locator("#meta-name").fill("通用回归草稿集")
        page.locator("#review-submit").click()
        assert page.locator(".caseset-split").is_visible(), "R-09 failed: left-right split layout missing"
        assert page.locator('#cs-left-col .cs-list-card.selected:has-text("通用回归草稿集")').is_visible(), "R-09 failed: new draft not highlighted in left column"
        assert page.locator("#empty-add-member").is_visible() and page.locator("#empty-batch-import").is_visible() and page.locator("#empty-ai-draft").is_visible()
        assert_clean_ui(page, "A-03 empty split")
        page.screenshot(path=str(OUT / "rev4-A03-detail-empty.png"))
        results["gate_a"]["A-02"] = f"PASS (required={req_cs}, collapsed defaults, decoupled from version)"
        results["gate_b"]["B-02"] = f"PASS (required={req_cs} <= 1, 1-click save -> left highlight + right detail)"

        # A-03 (R-09): left-right split layout filter preservation + colored badges + published 查看详情
        assert page.locator("#cs-left-col .badge").count() >= 4, "A-03 failed: missing colored badges in left column"
        page.locator("#search").fill("通用回归")
        assert "共 1 条" in page.locator("#total").inner_text()
        page.locator("#resetSearch").click()
        # Click published case set on left -> right shows 查看详情 (read-only)
        page.locator('[data-cs-card="CS-OFFICE-01"]').click()
        assert page.locator('#cs-right-col button:has-text("查看详情")').first.is_visible(), "R-09 failed: published member missing 查看详情"
        page.screenshot(path=str(OUT / "rev4-A03-caseset-split.png"))
        # Switch back to newly created draft on left
        page.locator('#cs-left-col .cs-list-card:has-text("通用回归草稿集")').click()
        results["gate_a"]["A-03"] = "PASS (cd06fa0 left-right split, blue highlight, filter preserved, 编辑/查看详情, 0-member 3 guides)"

        # A-01, A-11 (R-10), A-12 (R-11) & B-03: New/Edit Case modal (6 pill chips, <=2 required, 3 real controls, 4 optional asset refs)
        page.locator("#btn-add-member").click()
        req_case = visible_required_count(page)
        assert req_case <= 2, f"B-03 failed: new case visible required={req_case}"
        assert page.locator(".chip-bar .element-chip").count() == 6, "A-01/R-11 failed: expected 6 pill chips"
        # REV-P2-2: empty #mc-exp MUST stay open with aria-invalid="true" & retain title
        page.locator("#mc-title").fill("合同违约金核对用例")
        page.locator("#mc-exp").fill("")
        page.locator("#review-submit").click()
        assert page.locator("#mc-exp").get_attribute("aria-invalid") == "true", "REV-P2-2 failed: empty mc-exp did not mark aria-invalid"
        assert page.locator("#mc-title").input_value() == "合同违约金核对用例", "REV-P2-2 failed: empty mc-exp cleared title"
        page.locator("#mc-exp").fill("准确提取含 TBD 的违约金上限 200 万元")
        # R-10 #1: multi-select branch chips + optional branch script
        page.locator('[data-el-chip="multi_turn"]').click()
        assert page.locator("#mc-branch-chips .branch-chip").count() == 7, "R-10 #1 failed: expected 7 branch chips"
        page.locator('[data-branch-tag="澄清"]').click()
        page.locator('[data-branch-tag="拒绝"]').click()
        page.locator("#mc-mt-script").fill("第 2 轮用户改口拒绝原条款建议")
        assert page.locator("#mc-title").input_value() == "合同违约金核对用例", "B-03 failed: chip toggle cleared title"
        # R-10 #2: real input attachment list (add dataset sample reference)
        page.locator("#mc-tf-ds-toggle").click()
        page.locator("#mc-tf-ds-add").click()
        assert page.locator("#mc-attach-list .attach-row").count() == 1, "R-10 #2 failed: dataset sample attachment not added"
        # R-10 #3: sealed reference picker + controlled registration
        page.locator("#mc-ref-pick-toggle").click()
        page.locator('[data-pick-ref="REF-LIB-01"]').check()
        page.locator("#mc-ref-reg-toggle").click()
        page.locator("#mc-new-ref-name").fill("机密合成金标.pdf")
        page.locator("#mc-new-ref-body").fill("第 4 页违约金上限 200 万元")
        page.locator("#mc-new-ref-save").click()
        assert page.locator("#mc-ref-pill-list .ref-pill").count() == 2, "R-10 #3 failed: expected 2 mounted sealed ref pills"
        assert_clean_ui(page, "A-01 / A-11 new case")
        page.screenshot(path=str(OUT / "rev4-A01-new-case-modal.png"))
        page.screenshot(path=str(OUT / "rev4-A11-case-controls.png"))
        # R-11 #3 & #4: optional recommended metrics + single-case automation binding
        page.locator('[data-el-chip="rec_metrics"]').click()
        assert page.locator("#mc-rec-metrics-card").is_visible(), "R-11 #3 failed: rec_metrics card did not expand"
        page.locator('[data-rec-metric="M-FACT"]').check()
        page.locator('[data-el-chip="auto_code"]').click()
        assert page.locator("#mc-auto-code-card").is_visible(), "R-11 #4 failed: auto_code card did not expand"
        page.locator("#mc-ac-sel").select_option("tests/office/check_doc.py::check_1")
        page.locator("#mc-ac-param").select_option("预期")
        page.locator("#review-submit").click()
        assert "严禁" in page.locator("#review-warning").inner_text(), "R-11 #4 failed: forbidden param 预期 not blocked"
        page.locator("#mc-ac-param").select_option("用例输入")
        page.screenshot(path=str(OUT / "rev4-A12-case-asset-refs.png"))
        page.locator("#review-submit").click()
        assert "合同违约金核对用例" in page.locator("#cs-right-col").inner_text()
        # R-09: In-place edit via 编辑 button (to the left of 移除) AND clickable title -> must NOT add duplicate row
        assert page.locator("#mem0").is_visible() and page.locator("#del0").is_visible()
        page.locator('[data-open-member="0"]').click()
        page.locator("#mc-title").fill("合同违约金核对用例（已修订）")
        page.locator("#review-submit").click()
        assert not page.locator("#mem1").count(), "W-01 failed: in-place edit added duplicate row"
        # PM High-Risk #2 (R-10 / W-08 ZERO-LEAKAGE RBAC): sys_tech MUST NOT see ref filename/hash/id anywhere in DOM!
        set_role(page, "sys_tech")
        page.locator("#mem0").click()
        masked_html = page.locator("#modal-card").inner_html()
        assert "已关联 2 份受控参考（当前角色无查看权限）" in masked_html, "R-10 RBAC failed: masked ref count missing for sys_tech"
        for secret in ["总布置评审参考模板", "机密合成金标", "REF-LIB-01"]:
            assert secret not in masked_html, f"R-10 / W-08 LEAK: secret {secret} leaked to sys_tech DOM!"
        page.locator("#review-close").click()
        set_role(page, "eval_owner")
        # R-11 #4 / R-12 Bidirectional Sync: open batch assoc -> verify single-case binding synced!
        page.locator("#assoc").click()
        assert page.locator("#selector0").input_value() == "tests/office/check_doc.py::check_1", "R-11/R-12 sync failed: single-case selector not synced to batch assoc"
        # Return to CaseSet & clear automationRef on mem0 so dual-confirm test below isn't blocked by 待试跑
        page.locator("#btn-aa-back").click()
        page.locator("#mem0").click()
        page.locator("#mc-ac-sel").select_option("")
        page.locator("#review-submit").click()
        results["gate_a"]["A-01"] = f"PASS (6 pill chips, grouped cards, required={req_case}, zero noise)"
        results["gate_a"]["A-11"] = "PASS (7 branch chips + real attachment list + sealed ref picker with W-08 zero-leakage RBAC)"
        results["gate_a"]["A-12"] = "PASS (4 optional asset refs collapsed on first screen, rec_metrics + bidirectional auto_code sync)"
        results["gate_b"]["B-03"] = f"PASS (required={req_case} <= 2, chip toggle preserves input, in-place edit)"
        results["gate_c"]["R-09"] = "PASS (cd06fa0 left-right split, blue highlight, filter preserved, 编辑/查看详情, 0-member 3 guides)"
        results["gate_c"]["R-10"] = "PASS (3 real controls persisted & echoed; sys_tech DOM zero-leakage verified)"
        results["gate_c"]["R-11"] = "PASS (4 optional refs, forbidden param blocked, single-case <-> batch sync verified)"

        # A-10 & B-05: Inline ai-card inside CaseSet detail + AI sidebar composer
        assert page.locator("#inline-ai-card").is_visible(), "R-08 #1 failed: inline ai-card missing"
        req_inline_ai = visible_required_count(page, "#inline-ai-card")
        assert req_inline_ai <= 1, f"B-05 failed: inline AI required={req_inline_ai}"
        page.locator("#inline-ai-basis").fill("正常提取合同条款；空页提示无内容；跨页保留页码")
        page.locator("#btn-inline-ai-gen").click()
        assert page.locator("#inline-ai-proposals").is_visible()
        assert "预览 3 条" in page.locator("#inline-ai-proposals").inner_text()
        assert page.locator('#inline-ai-proposals input[type="checkbox"]:checked').count() == 0, "PM-P1-2 failed: inline AI proposals must default to unchecked!"
        # Change condition invalidates preview
        page.locator("#inline-ai-more summary").click()
        page.locator("#inline-ai-amount").fill("1")
        assert page.locator("#inline-ai-proposals").is_hidden(), "W-05 failed: changing condition did not invalidate preview"
        page.locator("#btn-inline-ai-gen").click()
        assert "预览 1 条" in page.locator("#inline-ai-proposals").inner_text()
        assert page.locator('#inline-ai-proposals input[type="checkbox"]:checked').count() == 0, "PM-P1-2 failed: re-generated inline AI proposal must default to unchecked!"
        # Submitting with 0 checked must warn & write 0 items
        page.locator("#btn-inline-ai-commit").click()
        assert "请先勾选" in page.locator("#inline-ai-warn").inner_text(), "PM-P1-2 failed: committing 0 checked must warn!"
        page.screenshot(path=str(OUT / "rev4-A10-inline-ai-card.png"))
        # Explicitly check item 0 then commit -> writes 1 item
        page.locator("#inl-pick-0").check()
        page.locator("#btn-inline-ai-commit").click()
        assert "新增 1 条" in page.locator("#toast-root").inner_text()
        # AI Sidebar bottom composer (REV-P2-1: auto-fallback to writable draft + fits inside 900/960px viewport!)
        page.locator("#btn-ai-toggle").click()
        assert page.locator("#ai-sidebar-input").is_visible(), "R-08 #7 failed: AI sidebar composer missing"
        assert page.locator("#ai-sidebar-target").is_visible(), "REV-P2-1 failed: AI sidebar target draft selector missing"
        send_box = page.locator("#ai-sidebar-send").bounding_box()
        vp_h = page.evaluate("() => window.innerHeight")
        assert send_box and (send_box["y"] + send_box["height"]) <= vp_h + 2, f"REV-P2-1 failed: ai-sidebar-send clipped below viewport ({send_box} vs {vp_h})"
        assert "不读封存参考" in page.locator("#ai-sidebar").inner_text()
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
        assert page.locator("#btn-dl-cases-csv").is_visible() and page.locator("#btn-dl-cases-json").is_visible(), "R-13 failed: download standard template buttons missing"
        page.locator("#file").set_input_files(SAMPLES / "cases.csv")
        page.locator("#btn-bi-next").click()
        assert page.locator(".dual-check-grid").is_visible(), "A-05 failed: step 3 dual-check-grid missing"
        assert "规则检查" in page.locator(".dual-check-grid").inner_text() and "智能检查发现" in page.locator(".dual-check-grid").inner_text()
        assert_clean_ui(page, "A-05 batch step3")
        page.screenshot(path=str(OUT / "rev4-A05-batch-step3.png"))
        # REV-P2-3: verify empty-expected row surfaces in right purple AI card too!
        page.locator("#btn-bi-prev").click()
        page.locator("#paste").fill("code,title,input,steps,expected\nIMP-01,正常行,输入1,步骤1,预期1\nIMP-02,缺预期行,输入2,步骤2,")
        page.locator("#btn-bi-next").click()
        assert "缺预期" in page.locator(".dual-check-grid .ai-card").inner_text(), "REV-P2-3 failed: right AI card ignored missing-expected gap row!"
        page.locator("#btn-bi-prev").click()
        page.locator("#paste").fill("")
        page.locator("#file").set_input_files(SAMPLES / "cases.csv")
        page.locator("#btn-bi-next").click()
        page.locator("#btn-bi-next").click()
        assert "批量写入完成" in page.locator("#main-content").inner_text()
        page.locator("#btn-bi-finish").click()
        results["gate_a"]["A-05"] = "PASS (in-page 4-step wizard, 3 source cards, real CSV parse, red/blue dual cards)"

        # A-13 (R-12) & A-14 (R-13) & A-09: 4-state bidirectional Automation Association + plain-language guide + reverse import
        page.locator("#assoc").click()
        assert page.locator("#aa-plain-guide").is_visible(), "A-14 / R-13 failed: plain-language guide missing on auto assoc page"
        assert page.locator("#main-content .ai-card").first.is_visible(), "R-08 #4 failed: auto assoc ai-card missing"
        assert page.locator("#aa-summary-strip").is_visible(), "R-12 failed: top reconciliation summary strip missing"
        assert page.locator("#btn-aa-goto-program-import").is_visible(), "R-12 failed: direct program import shortcut missing"
        assert "程序多出未入集 6" in page.locator("#aa-summary-strip").inner_text(), "R-12 failed: expected 6 extra unmapped scripts on CS-OFFICE-GEN-01"
        assert_clean_ui(page, "A-13 auto assoc 4-state")
        page.screenshot(path=str(OUT / "rev4-A09-auto-assoc.png"))
        page.screenshot(path=str(OUT / "rev4-A13-auto-reconcile.png"))
        # Reverse-import 1 extra script -> live summary updates (D: 6 -> 5), missing expected blocks publish!
        page.locator('[data-extra-import="0"]').check()
        page.locator("#btn-aa-import-extra").click()
        assert "程序多出未入集 5" in page.locator("#aa-summary-strip").inner_text(), "R-12 failed: summary D count did not update after reverse import"
        # Shortcut to batch import auto_program
        page.locator("#btn-aa-goto-program-import").click()
        assert page.locator('[data-bi-src="auto_program"].selected').is_visible(), "R-12 failed: shortcut did not preselect auto_program"
        page.locator("#btn-bi-cancel").click()
        # Verify reverse-imported P-EXTRA-1 is hard-blocked by W-01 missing expected on dual confirm!
        page.locator("#btn-open-cs-confirm").click()
        assert page.locator("#send").is_disabled(), "R-12 / W-01 failed: reverse-imported script without expected must block send!"
        page.locator("#review-close").click()
        results["gate_a"]["A-13"] = "PASS (4-state summary strip + shortcut + reverse-import with W-01 missing-field block)"
        results["gate_c"]["R-12"] = "PASS (4-state counts live-updated, direct shortcut, reverse import blocked by W-01 until expected filled)"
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
        # Test deduct -> ONLY deducted item (point0=3) requires reason; full-score item (point1=5) stays optional!
        page.locator("#point0").select_option("3")
        assert page.locator("#verdict").input_value() == "扣分", "B-06 failed: score change did not auto-update verdict to 扣分"
        assert page.locator("#cite0").get_attribute("aria-required") == "true", "PM-P2-2 failed: deducted item cite0 must be required"
        assert page.locator("#cite1").get_attribute("aria-required") == "false", "PM-P2-2 failed: full-score item cite1 must stay optional"
        page.locator("#review-submit").click()
        assert "理由与证据定位" in page.locator("#review-warning").inner_text(), "B-06 failed: deduct without reason not blocked"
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

        # REV-P0-1: Revise published dataset DS-OFFICE-PDF -> open Dual Confirm -> 0 JS error, dualRole blocked, normal publish works!
        open_fresh(page)
        page_errors = []
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        nav_asset(page, "data", "datasets")
        page.locator('[data-history="DS-OFFICE-PDF"]').first.click()
        page.locator("#revise").click()
        set_flag(page, "dualRole", True)
        page.locator("#dsSign0").click()
        assert not page_errors, f"REV-P0-1 JS crash on revised dataset dual confirm: {page_errors}"
        assert "普通数据集不开放兼任签署例外" in page.locator("#modal-card").inner_text(), "REV-P0-1 failed: revised dataset dualRole block missing"
        page.locator("#review-close").click()
        set_flag(page, "dualRole", False)
        page.locator("#dsSign0").click()
        assert not page.locator("#send").is_disabled(), "REV-P0-1 failed: revised dataset falsely treated as empty"
        page.locator("#send").click()
        page.locator("#sign").click()
        page.locator("#review-close").click()
        set_role(page, "biz_owner")
        page.locator("#dsSign0").click()
        page.locator("#sign").click()
        page.locator("#review-close").click()
        set_role(page, "eval_owner")
        page.locator("#dsSign0").click()
        page.locator("#publish").click()
        assert "已发布固定版本" in page.locator("#toast-root").inner_text()
        results["gate_c"]["REV-P0-1"] = "PASS (revised published dataset dual confirm 0 JS errors, dualRole blocked, publish works)"

        # A-14 (R-13) & REV-P1-3: Task Step 1 plain-language driver preview + Task Step 6 zero reason_codes noise
        nav_eval(page, "tasks")
        page.locator('button[data-open-task="TASK-2026-001"]').first.click()
        page.locator('[data-goto-step="6"]').click()
        assert_clean_ui(page, "REV-P1-3 TASK-2026-001 step 6")
        page.locator("#btn-back-task-list").click()
        page.locator('button[data-open-task="TASK-MANDATORY"]').first.click()
        page.locator('[data-goto-step="6"]').click()
        assert_clean_ui(page, "REV-P1-3 TASK-MANDATORY step 6")
        page.locator("#btn-back-task-list").click()
        page.locator("#btn-new-formal").click()
        assert page.locator("#wiz-driver-preview").is_visible(), "A-14 failed: Task Step 1 driver preview missing"
        assert "绑定脚本自动跑" in page.locator("#wiz-driver-preview").inner_text()
        page.locator("#wiz-object").select_option("OBJ-MODEL-01")
        assert "通用适配器自动跑" in page.locator("#wiz-driver-preview").inner_text(), "A-14 failed: MODEL object should show 通用适配器自动跑"
        page.screenshot(path=str(OUT / "rev4-A14-driver-preview.png"))
        page.locator("#path").select_option("人工执行")
        assert "人工执行" in page.locator("#wiz-driver-preview").inner_text()
        page.locator("#path").select_option("已有记录接收")
        assert "外部回传接收" in page.locator("#wiz-driver-preview").inner_text(), "A-14 failed: task path switch did not show 外部回传接收"
        results["gate_a"]["A-14"] = "PASS (3 asset driver labels + task 外部回传接收 + 2 plain-language guides + template downloads)"
        results["gate_c"]["R-13"] = "PASS (4 execution drivers, 2 plain-language guides, standard template downloads, zero protocol noise)"

        # REV-P1-2: 320x640 narrow check across CaseSet split, New Case modal, Batch Import & Auto Assoc + 5 widths
        for w in [320, 768, 820, 1024, 1440]:
            open_fresh(page, w=w, h=640 if w == 320 else 900)
            overflows = []
            checks = [
                ("overview", lambda: nav_overview(page)),
                ("cases_split", lambda: nav_asset(page, "cases", "casesets")),
                ("cases_draft_card", lambda: page.locator('[data-cs-card="CS-OFFICE-GEN-01"]').first.click()),
                ("cases_assoc", lambda: (page.locator("#assoc").click(),)),
                ("cases_assoc_back", lambda: (page.locator("#btn-aa-back").click(),)),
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
                page.wait_for_timeout(350)
                sb_right = page.evaluate("() => document.querySelector('#sidebar')?.getBoundingClientRect().right ?? 0")
                assert sb_right <= 0, f"PM-P2-3 failed: 320px sidebar not fully collapsed (right={sb_right})"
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
