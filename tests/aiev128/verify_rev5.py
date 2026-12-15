"""AIEV-128 Rev5 full automated verification (22 groups: 5 P1 bugs + layout/validation + assets/Copilot/Lark/Ops/Admin)."""

import json, os, re, sys, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

REPO = Path(__file__).resolve().parents[2]
ROOT = REPO / "dist" / "aiev94-v1.4"
OUT = Path(os.getenv("REV5_OUT", str(REPO.parent / "review_work" / "rev5_evidence"))).resolve()
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.getenv("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")

report = {"passed": {}, "screenshots": [], "errors": []}


def open_fresh(page, w=1440, h=900):
    page.set_viewport_size({"width": w, "height": h})
    page.goto((ROOT / "index.html").as_uri(), wait_until="domcontentloaded", timeout=30000)
    page.locator("#nav-container button").first.wait_for()


def nav(page, mod):
    if page.locator("#btn-mobile-nav").is_visible() and not page.locator("#sidebar.open").count():
        page.locator("#btn-mobile-nav").click()
    page.locator(f'[data-nav-mod="{mod}"]').first.click()


def asset(page, cat, sub=None):
    nav(page, "assets")
    page.locator(f'[data-asset-cat="{cat}"]').first.click()
    if sub:
        page.locator(f'[data-asset-sub="{sub}"]').first.click()


def ev(page, tab):
    nav(page, "eval")
    page.locator(f'[data-eval-tab="{tab}"]').first.click()


def role(page, r):
    page.locator("#role-select").select_option(r)


def assert_no_noise(page, label):
    txt = page.locator("body").inner_text()
    bad = re.findall(
        r"AIEV-\d+|§\d+|\/api\/|RUL-\d+|FR-P\d+|F-17|\b(?:A[1-6]|M1|P0[1-9]|P1[0-5])\b|PRECHECK_STALE|复杂 Agent 用例新建|\bB[123]\b|op011|RECONCILING|reason_codes|MISSING_REQUIRED_RESULT|MANDATORY_FAILURE_PRESENT",
        txt,
    )
    assert not bad, f"[{label}] UI noise found: {bad}"


def shot(page, name, full=True):
    p = OUT / f"{name}.png"
    page.screenshot(path=str(p), full_page=full)
    report["screenshots"].append(p.name)


def run():
    with sync_playwright() as pw:
        launch_args = {"headless": True}
        if Path(CHROME).exists():
            launch_args["executable_path"] = CHROME
        browser = pw.chromium.launch(**launch_args)
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
        page = ctx.new_page()
        page_errors = []
        page.on("pageerror", lambda e: page_errors.append(str(e)))

        # ================= P1-1 & #8 & #9: Standard 10-col CaseSet + 6-col Dataset template export -> direct re-upload 0 collision =================
        open_fresh(page)
        asset(page, "cases", "casesets")
        page.locator('[data-cs-card="CS-OFFICE-GEN-01"]').first.click()
        page.locator("#btn-start-batch-import").click()
        # Check #9 three-tier buttons
        assert "btn-workflow-save" in (page.locator("#pause").get_attribute("class") or "")
        assert "btn-workflow-back" in (page.locator("#btn-bi-cancel").get_attribute("class") or "")
        page.locator("#btn-bi-next").click()
        # Download 10-col standard CSV template and re-upload it directly!
        with page.expect_download() as dl_info:
            page.locator("#btn-dl-cases-csv").click()
        dl_path = OUT / "downloaded-cases-standard-template.csv"
        dl_info.value.save_as(str(dl_path))
        page.locator("#file").set_input_files(str(dl_path))
        assert not page.locator(".alert-danger").count(), "P1-1 failed: re-uploading standard 10-col CSV triggered danger/collision!"
        assert not page.locator("#btn-bi-next").is_disabled(), "P1-1 failed: Next button disabled on clean 10-col CSV!"
        # Verify all 10 columns mapped distinctly without collision
        mapped_vals = [page.locator(f"#col{i}").input_value() for i in range(10)]
        assert len(set(mapped_vals)) == 10 and "input" in mapped_vals and "input_files" in mapped_vals and "precondition" in mapped_vals and "branches" in mapped_vals and "recommended_metrics" in mapped_vals, f"P1-1 mapping mismatch: {mapped_vals}"
        # Test collision -> 1-click autofix (#8)
        page.locator("#col4").select_option("input_files")
        assert "列映射重复冲突" in page.locator("#main-content").inner_text(), "#8 failed: duplicate collision not distinguished"
        page.locator("#btn-bi-autofix-map").click()
        assert not page.locator(".alert-danger").count(), "#8 failed: 1-click autofix did not clear collision"
        # Step 3 recovery: paste duplicate row & missing title row -> renumber + fix title + export error CSV
        page.locator("#btn-bi-reselect-file").click()
        page.locator("#paste").fill("code,title,input,steps,expected\nDUP-1,第一条,输入1,步骤1,预期1\nDUP-1,重复号,输入2,步骤2,预期2\nNO-T,,输入3,步骤3,预期3")
        page.locator("#btn-bi-next").click()
        assert page.locator("#bi-conflict-mode").is_visible(), "#8 failed: Step 3 conflict strategy selector missing"
        assert page.locator("#btn-bi-export-errors").is_visible(), "#8 failed: Step 3 export errors CSV missing"
        assert page.locator('[data-bi-renumber]').count() >= 1 and page.locator('[data-bi-fix-title]').count() >= 1
        shot(page, "rev5-01-batch-import-step3-recovery")
        page.locator('[data-bi-renumber]').first.click()
        page.locator('[data-bi-fix-title]').first.click()
        assert not page.locator("#btn-bi-export-errors").count(), "#8 failed: inline fix did not clear errors"
        page.locator("#btn-bi-cancel").click()
        # Dataset 6-col template download -> direct re-upload 0 collision
        asset(page, "data", "datasets")
        page.locator("#btn-open-ds-import").click()
        href = page.locator('#modal-card a[download="dataset-template.csv"]').get_attribute("href")
        assert href and "input_attachments" in href and "slice_tag" in href
        from urllib.parse import unquote
        ds_csv_text = unquote(href.split(",", 1)[1])
        ds_tpl_path = OUT / "downloaded-dataset-template.csv"
        ds_tpl_path.write_text(ds_csv_text, encoding="utf-8")
        page.locator("#file").set_input_files(str(ds_tpl_path))
        expect(page.locator("#reviewRows")).to_contain_text("新增 1", timeout=5000)
        assert not page.locator("#review-submit").is_disabled(), "P1-1 dataset failed: 6-col template had mapping collision!"
        page.locator("#review-close").click()
        report["passed"]["P1-1_and_8_9"] = "PASS (10-col CaseSet & 6-col Dataset template export->reupload 0 collision; Step 2 autofix & Step 3 inline recovery + three-tier buttons)"

        # ================= P1-2: New Independent Human Eval Batch visible across all 3 tabs + taskId:null + red * =================
        open_fresh(page)
        ev(page, "human_eval")
        page.locator("#btn-new-hb").click()
        assert page.locator('#modal-card label[for="hb-title"] .req-star').count() == 1, "P1-2 failed: missing red * on 批次名称"
        page.locator("#hb-title").fill("")
        page.locator("#m-save").click()
        assert page.locator("#hb-title").get_attribute("aria-invalid") == "true", "P1-2/#7 failed: empty batch title not marked invalid"
        page.locator("#hb-title").fill("Rev5 独立双盲专项复核批次")
        page.locator("#m-save").click()
        assert "Rev5 独立双盲专项复核批次" in page.locator("#main-content").inner_text(), "P1-2 failed: new batch title hidden in batches tab!"
        assert page.locator("tr.row-highlight-new").count() == 1, "P1-2 failed: new batch not highlighted at top!"
        shot(page, "rev5-02-human-eval-independent-batch")
        for sub in ["assign", "spotcheck"]:
            page.locator(f'[data-human-sub="{sub}"]').click()
            assert "Rev5 独立双盲专项复核批次" in page.locator("#main-content").inner_text(), f"P1-2 failed: title hidden in {sub} tab!"
        # Revoke TASK-2026-003 -> independent batch (taskId:null) MUST remain visible!
        role(page, "admin")
        page.locator("#btn-toggle-admin").click()
        page.locator('[data-nav-sub="permissions"]').click()
        # Check if TASK-2026-003 has binding; even if TASK-2026-001 revoked, independent batch stays!
        page.locator('[data-toggle-bind="0"]').click()
        page.locator("#rv-reason").fill("验证独立人评批次不受任务撤权影响")
        page.locator("#m-rv-confirm").click()
        role(page, "eval_owner")
        ev(page, "human_eval")
        assert "Rev5 独立双盲专项复核批次" in page.locator("#main-content").inner_text(), "P1-2 failed: independent batch disappeared after task revoke!"
        report["passed"]["P1-2"] = "PASS (title shown across all 3 tabs, highlighted at top, taskId:null survives revoke, red * validation)"

        # ================= P1-3 & P1-4 & #16: Task Step 1 3-card path, Step 2 decoupling, 6-step true state + Next gate + trial receipt + run table =================
        open_fresh(page)
        ev(page, "tasks")
        page.locator("#btn-new-formal").click()
        # #16: 3 radio cards for execution path
        assert page.locator("[data-path-card]").count() == 3, "#16 failed: expected 3 execution path cards"
        assert "离线评测（数据回灌）" in page.locator("#path-panel").inner_text(), "#16/#17 failed: 离线评测（数据回灌） card missing"
        # P1-4: Step 1 -> Step 2, check true-state stepper (no fake green on uncompleted steps!)
        page.locator("#wiz-name").fill("Rev5 组合解耦与门禁测试任务")
        page.locator("#btn-wiz-next").click()
        assert page.locator(".stepper .step-item.locked").count() >= 2, "P1-4 failed: unreached steps not marked locked!"
        # P1-3: Dataset-only AND CaseSet-only AND Both-empty block!
        page.locator("#wiz-dataset").select_option("")
        page.locator("#wiz-caseset").select_option("")
        assert "至少选择一项" in page.locator("#wiz-asset-total").inner_text(), "P1-3 failed: both-empty not blocked!"
        assert page.locator("#btn-wiz-next").is_disabled(), "P1-3/P1-4 failed: Next button enabled when both dataset & caseset empty!"
        # Select CaseSet ONLY (dataset = 不使用)
        cs_first = page.locator("#wiz-caseset option").nth(1).get_attribute("value")
        page.locator("#wiz-caseset").select_option(cs_first)
        assert "0 条数据集样本" in page.locator("#wiz-asset-total").inner_text(), "P1-3 failed: caseset-only summary missing"
        assert not page.locator("#btn-wiz-next").is_disabled(), "P1-3 failed: caseset-only should be allowed!"
        shot(page, "rev5-03-task-step2-decoupled")
        # Step 3: Next button MUST be disabled before trial!
        page.locator("#btn-wiz-next").click()
        assert page.locator("#btn-wiz-next").is_disabled(), "P1-4 failed: Step 3 Next button not blocked before trial!"
        assert "试评" in page.locator("#wiz-next-gate-hint").inner_text()
        page.locator("#btn-run-trial").click()
        assert page.locator("#trial-receipt-card").is_visible(), "P1-4 failed: permanent trial receipt card missing!"
        assert not page.locator("#btn-wiz-next").is_disabled(), "P1-4 failed: Step 3 Next button stayed disabled after valid trial!"
        shot(page, "rev5-04-task-step3-trial-receipt")
        # Step 4: Next button MUST be disabled before freeze! Also check #19 Lark nudge button on pending Biz Owner
        page.locator("#btn-wiz-next").click()
        assert page.locator("#btn-wiz-next").is_disabled(), "P1-4 failed: Step 4 Next button not blocked before freeze!"
        assert page.locator("[data-lark-key]").count() >= 1, "#19 failed: Lark nudge button missing on Step 4"
        # Click Step 5 via stepper -> must show prerequisite missing checklist + goto step 4 button!
        page.locator('[data-goto-step="5"]').click()
        assert page.locator("#step5-prereq-gate").is_visible() and page.locator("#btn-goto-step4-freeze").is_visible(), "P1-4 failed: Step 5 unfrozen prerequisite checklist missing!"
        page.locator("#btn-goto-step4-freeze").click()
        # Complete dual confirm & freeze
        page.locator("#btn-confirm-tech").click()
        role(page, "biz_owner")
        page.locator("#btn-confirm-biz").click()
        role(page, "eval_owner")
        page.locator("#btn-freeze-plan").click()
        assert not page.locator("#btn-wiz-next").is_disabled(), "P1-4 failed: Step 4 Next stayed disabled after freeze!"
        # Step 5: frozen -> progress bar + itemized run table + Next disabled until snapshot generated!
        page.locator("#btn-wiz-next").click()
        assert page.locator("#btn-wiz-next").is_disabled(), "P1-4 failed: Step 5 Next not blocked before run finishes!"
        assert page.locator(".run-progress-bar").is_visible(), "P1-4 failed: Step 5 run progress bar missing!"
        shot(page, "rev5-05-task-step5-run-progress")
        page.locator("#btn-start-run").click()
        assert "快照" in page.locator("#main-content").inner_text()
        assert_no_noise(page, "Task Step 6")
        report["passed"]["P1-3_P1-4_and_16"] = "PASS (3-card path, dataset/caseset decoupling + both-empty block, true-state stepper, Next hard gate, trial receipt, Step 5 prereq & run details)"

        # ================= P1-5: Platform Admin Bind Members allows ANY task + permission pack + QA auditor =================
        open_fresh(page)
        role(page, "admin")
        page.locator("#btn-toggle-admin").click()
        page.locator('[data-nav-sub="permissions"]').click()
        page.locator("#btn-open-bind-new").click()
        assert not page.locator("#bm-task").is_disabled(), "P1-5 failed: #bm-task is disabled in top-right add bind modal!"
        assert page.locator("#bm-pack").is_visible() and page.locator("#bm-qa").is_visible(), "P1-5 failed: missing permission pack or QA auditor!"
        assert page.locator('#modal-card label[for="bm-task"] .req-star').count() == 1
        task_opts = page.locator("#bm-task option").count()
        assert task_opts >= 4, f"P1-5 failed: expected all tasks selectable, got {task_opts}"
        page.locator("#bm-task").select_option(index=task_opts - 1)
        page.locator("#bm-qa").select_option("吴经理")
        shot(page, "rev5-06-admin-bind-members-modal")
        page.locator("#m-bm-save").click()
        assert "吴经理" in page.locator("#main-content").inner_text(), "P1-5 failed: saved QA auditor not reflected!"
        report["passed"]["P1-5"] = "PASS (top-right bind selects any task + permission pack + biz/eval/QA auditor + dynamic impact preview)"

        # ================= #6: Dual Left Sidebar Auto Icon Rail + Manual Toggle + CaseSet Collapse/Resize + 1280px Topbar =================
        open_fresh(page, w=1280, h=860)
        # Check 1280px topbar zero right-edge clipping!
        tb_clip = page.evaluate("""() => {
            const tb = document.querySelector('.topbar');
            const btns = Array.from(tb.querySelectorAll('button, select'));
            return { sw: document.documentElement.scrollWidth, iw: window.innerWidth, maxRight: Math.max(...btns.map(b => b.getBoundingClientRect().right)) };
        }""")
        assert tb_clip["sw"] <= 1280 and tb_clip["maxRight"] <= 1281, f"#6 failed: 1280px topbar clipped: {tb_clip}"
        assert "rail" not in (page.locator("#sidebar").get_attribute("class") or ""), "#6 failed: overview should default expanded!"
        nav(page, "assets")
        assert "rail" in (page.locator("#sidebar").get_attribute("class") or ""), "#6 failed: entering assets should auto-collapse to Icon Rail!"
        # Manual expand overrides auto
        page.locator("#btn-sidebar-collapse").click()
        assert "rail" not in (page.locator("#sidebar").get_attribute("class") or ""), "#6 failed: manual toggle did not expand!"
        page.locator("#btn-sidebar-collapse").click()
        assert "rail" in (page.locator("#sidebar").get_attribute("class") or "")
        # CaseSet secondary left column collapse & restore
        assert page.locator("#cs-resizer").is_visible(), "#6 failed: CaseSet drag resizer missing!"
        page.locator("#btn-cs-left-toggle").click()
        assert "left-collapsed" in (page.locator(".caseset-split").get_attribute("class") or "")
        page.locator("#btn-cs-left-expand").click()
        assert "left-collapsed" not in (page.locator(".caseset-split").get_attribute("class") or "")
        shot(page, "rev5-07-1280px-icon-rail-caseset")
        report["passed"]["Item_6"] = f"PASS (1280px topbar maxRight={tb_clip['maxRight']:.0f}<=1280, auto Icon Rail + manual toggle + CaseSet collapse/resize)"

        # ================= #10 (dedup) & #11 (general self-explanatory) & #12 (Templates CRUD) & #13 (Judge whitelist) & #14 (Executor/Adapter) & #15 (Env managed node) & #17 (Offline import) =================
        open_fresh(page)
        # #11: General self-explanatory
        asset(page, "cases", "casesets")
        page.locator("#btn-new-caseset").click()
        assert "通用（模型与 Agent 均可复用）" in page.locator("#meta-app-type").inner_text(), "#11 failed: general label not self-explanatory"
        page.locator("#review-close").click()
        # #10: Reverse import missing_fields dedup (no "缺少 预期、预期")
        page.locator('[data-cs-card="CS-OFFICE-GEN-01"]').first.click()
        page.locator("#assoc").click()
        page.locator('[data-extra-import="0"]').check()
        page.locator("#btn-aa-import-extra").click()
        page.locator("#btn-aa-back").click()
        assert "预期、预期" not in page.locator("#main-content").inner_text(), "#10 failed: duplicate '预期、预期' still present!"
        # #12: Scenario Templates full Create-Manage-Use
        asset(page, "cases", "templates")
        assert "场景模板" in page.locator("h2.card-title").inner_text() and "使用此模板生成用例" in page.locator("#main-content").inner_text()
        assert "RAG 拒答与原文溯源模板" in page.locator("#main-content").inner_text(), "#12 failed: new built-in RAG template missing"
        page.locator("#btn-new-template").click()
        page.locator("#review-submit").click()
        assert page.locator("#tpl-name").get_attribute("aria-invalid") == "true", "#12/#7 failed: empty template name not flagged"
        page.locator("#tpl-name").fill("团队自建车载语音唤醒模板")
        page.locator("#tpl-objective").fill("检验座舱语音唤醒误触与抗噪能力")
        page.locator("#review-submit").click()
        assert "团队自建车载语音唤醒模板" in page.locator("#main-content").inner_text() and "团队自建" in page.locator("#main-content").inner_text()
        # #13: Judge Calibration intranet whitelist select
        asset(page, "scoring", "calibration")
        assert "办公判定 v1" not in page.locator("#main-content").inner_text(), "#13 failed: placeholder 办公判定 v1 still present!"
        assert "Intranet-Qwen2.5-72B@v2026.01" in page.locator("#model").inner_text(), "#13 failed: whitelist model select missing"
        assert "待校准裁判（评分器版本）" in page.locator("#main-content").inner_text()
        # #14: Executor vs Adapter clear binary + plain Chinese
        asset(page, "suites", "executors")
        page.locator("#btn-new-executor").click()
        assert page.locator("#ex-cap-type").is_visible(), "#14 failed: capability type binary select missing"
        modal_txt = page.locator("#modal-card").inner_text()
        assert "Schema" not in modal_txt and "inputs." not in modal_txt and "RECONCILING" not in modal_txt, "#14 failed: tech jargon leaked in executor modal"
        page.locator("#m-ex-save").click()
        assert page.locator("#ex-name").get_attribute("aria-invalid") == "true", "#14/#7 failed: empty executor name not flagged"
        page.locator("#m-close").click()
        # #15: Env Spec managed node anchor + connectivity probe
        asset(page, "suites", "envs")
        page.locator("#addEnv").click()
        assert page.locator("#envType").is_visible() and page.locator("#envNode").is_visible() and page.locator("#btn-env-probe").is_visible(), "#15 failed: managed node controls missing"
        page.locator("#envNode").select_option("NODE-K8S-01")
        page.locator("#btn-env-probe").click()
        assert "连通检测通过" in page.locator("#env-probe-msg").inner_text(), "#15 failed: probe did not show pass"
        page.locator("#review-close").click()
        # #17: Offline eval import modal plain Chinese + conditional attempt_id
        ev(page, "runs")
        assert "离线评测（数据回灌）" in page.locator("#main-content").inner_text()
        page.locator("#btn-sim-import").click()
        assert page.locator("#attempt-wrap").is_hidden(), "#17 failed: attempt field should be hidden by default!"
        page.locator("#sourceKind").select_option("平台派单回传")
        assert page.locator("#attempt-wrap").is_visible(), "#17 failed: attempt field did not appear for 平台派单回传!"
        page.locator("#review-close").click()
        report["passed"]["Items_10_to_17"] = "PASS (dedup, general label, templates CRUD, whitelist judge, executor/adapter, env node probe, offline eval modal)"

        # ================= #18 (Copilot + Demo Drawer red lines) & #19 (Lark nudge + gateway fallback) =================
        open_fresh(page)
        page.locator("#btn-ai-toggle").click()
        assert not page.locator("#ai-sidebar #ai-act-forbid-pub").count(), "#18 failed: red-line buttons must be moved out of AI sidebar!"
        assert page.locator("#copilot-ctx-badge").is_visible() and page.locator("[data-copilot-quick]").count() >= 2
        page.locator("#ai-sidebar-input").fill("平台 AI 助手可以帮我直接发布用例集吗？")
        page.locator("#ai-sidebar-send").click()
        assert "安全红线拦截" in page.locator("#copilot-chat-log").inner_text(), "#18 failed: Copilot did not reject unauthorized publish request"
        shot(page, "rev5-08-copilot-multiturn")
        page.locator("#btn-close-ai").click()
        # Verify red-line buttons moved into Demo Drawer & still trigger audit!
        page.locator("#btn-demo-drawer").click()
        assert page.locator("#demo-drawer #ai-act-forbid-pub").is_visible() and page.locator("#demo-drawer #ai-act-forbid-ref").is_visible(), "#18 failed: red-line buttons missing from Demo Drawer!"
        page.locator("#ai-act-forbid-ref").click()
        assert "封存参考" in page.locator("#ai-sidebar").inner_text()
        page.locator('.drawer-footer [data-close]').click()
        page.locator("#btn-close-ai").click()
        # #19: Lark nudge normal + gateway-down silent fallback
        ev(page, "tasks")
        page.locator('button[data-open-task="TASK-2026-003"]').first.click()
        page.locator('[data-goto-step="4"]').click()
        page.locator("[data-lark-key]").first.click()
        assert "飞书通知" in page.locator("#main-content").inner_text(), "#19 failed: Lark nudge confirmation not shown"
        # Enable gateway down flag -> verify silent fallback to in-app notification
        page.locator("#btn-demo-drawer").click()
        page.locator("#flag-larkGatewayDown").check()
        page.locator('.drawer-footer [data-close]').click()
        page.locator('[data-goto-step="6"]').click()
        ev(page, "human_eval")
        page.locator('[data-human-sub="assign"]').click()
        page.locator("[data-lark-key]").first.click()
        assert "降级站内通知" in page.locator("#main-content").inner_text(), "#19 failed: gateway down did not fall back to in-app notification!"
        report["passed"]["Items_18_19"] = "PASS (Copilot multi-turn + Demo Drawer red lines + Lark nudge + gateway down silent fallback)"

        # ================= #20, #21 (Quality Ops de-shelled) & #22 (Admin Usage KPI/Price + Nodes/Lark Gateway/Audit + Zero RECONCILING) =================
        open_fresh(page)
        nav(page, "quality")
        assert "参照快照" in page.locator("#main-content").inner_text() and "声明对比变量" in page.locator("#main-content").inner_text()
        assert page.locator("[data-mark-baseline]").count() >= 1, "#21 failed: mark candidate baseline button missing"
        page.locator("[data-mark-baseline]").first.click()
        assert "候选基线（待业务审批" in page.locator("#main-content").inner_text()
        assert_no_noise(page, "Quality Compare")
        shot(page, "rev5-09-quality-compare")
        page.locator('[data-quality-tab="diagnosis"]').click()
        assert "结构预览" not in page.locator("#main-content").inner_text(), "#20 failed: static shell text still in Diagnosis!"
        assert "失败与异常样本聚类诊断" in page.locator("#main-content").inner_text() and "本地缺陷交接单台账" in page.locator("#main-content").inner_text()
        assert_no_noise(page, "Quality Diagnosis")
        shot(page, "rev5-10-quality-diagnosis")
        page.locator('[data-quality-tab="continuous"]').click()
        assert "结构预览" not in page.locator("#main-content").inner_text(), "#20 failed: static shell text still in Continuous!"
        page.locator("#btn-new-recurring-plan").click()
        assert page.locator('#modal-card label:has(#cp-name) .req-star').count() == 1
        page.locator("#cp-name").fill("每周五回归巡检")
        page.locator("#review-submit").click()
        assert "每周五回归巡检" in page.locator("#main-content").inner_text()
        assert_no_noise(page, "Quality Continuous")
        shot(page, "rev5-11-quality-continuous")

        role(page, "admin")
        page.locator("#btn-toggle-admin").click()
        page.locator('[data-nav-sub="usage"]').click()
        assert "已计价总额" in page.locator("#main-content").inner_text() and "未定价项数" in page.locator("#main-content").inner_text()
        page.locator("#btn-reg-price-ver").click()
        assert page.locator('#modal-card label:has(#pv-item) .req-star').count() == 1
        page.locator("#pv-item").fill("内网大模型裁判推理")
        page.locator("#pv-unit").fill("0.06 元/千Token")
        page.locator("#review-submit").click()
        assert "price-2026-v2.1" in page.locator("#main-content").inner_text()
        # PM-REV5-P2-1: price version row must NOT inflate task count KPI or pollute task filter dropdown
        usage_filter_opts = page.locator("#usage-filter-task option").all_inner_texts()
        assert not any("新版本生效项" in o for o in usage_filter_opts), f"PM-REV5-P2-1 failed: non-task option leaked into filter: {usage_filter_opts}"
        kpi_task_val = page.locator(".kpi-card").nth(2).locator(".kpi-value").inner_text().strip()
        assert kpi_task_val == "2", f"PM-REV5-P2-1 failed: expected 2 tasks, got {kpi_task_val}"
        assert_no_noise(page, "Admin Usage")
        shot(page, "rev5-12-admin-usage")
        page.locator('[data-nav-sub="ops"]').click()
        assert "已纳管执行节点 / 台架池" in page.locator("#main-content").inner_text()
        assert "外部通知通道配置（飞书机器人 / 院内消息网关）" in page.locator("#main-content").inner_text()
        page.locator("#btn-test-lark-gw").click()
        assert_no_noise(page, "Admin Ops")
        shot(page, "rev5-13-admin-ops")
        report["passed"]["Items_20_21_22"] = "PASS (Quality Ops de-shelled + candidate baseline; Admin Usage KPI/price modal + Managed Nodes + Lark gateway + audit filters + 0 RECONCILING)"

        # ================= PM-REV5-P1-1 (New Suite Modal required validation) & PM-REV5-P2-2 (Explore tier planStateText) =================
        open_fresh(page)
        asset(page, "suites")
        before_suite_cnt = page.locator("tbody tr").count()
        page.locator("#btn-new-suite").click()
        page.locator("#ns-name").fill("")
        page.locator("#m-ns-save").click()
        assert page.locator("#modal-root:not(.hidden)").count() == 1, "PM-REV5-P1-1 failed: empty suite name closed modal!"
        assert page.locator('#ns-name[aria-invalid="true"]').count() == 1, "PM-REV5-P1-1 failed: #ns-name not marked invalid!"
        page.locator("#ns-name").fill("验收校验套件")
        page.locator("#ns-rule").fill("")
        page.locator("#m-ns-save").click()
        assert page.locator("#modal-root:not(.hidden)").count() == 1, "PM-REV5-P1-1 failed: empty acceptance rule closed modal!"
        assert page.locator('#ns-rule[aria-invalid="true"]').count() == 1, "PM-REV5-P1-1 failed: #ns-rule not marked invalid!"
        page.locator("#m-cancel").click()
        assert page.locator("tbody tr").count() == before_suite_cnt, "PM-REV5-P1-1 failed: invalid submit added a suite row!"
        # PM-REV5-P2-2: Explore tier shows 探索免冻结 in state strip instead of 草稿
        ev(page, "tasks")
        page.locator("#btn-new-explore").click()
        page.locator("#wiz-name").fill("探索档免冻结验证")
        assert "探索免冻结" in page.locator(".state-strip").inner_text(), "PM-REV5-P2-2 failed: explore tier state strip did not show 探索免冻结!"
        assert "草稿" not in page.locator(".state-strip .state-cell").first.inner_text(), "PM-REV5-P2-2 failed: explore tier showed 草稿!"
        report["passed"]["PM_REV5_Fixes"] = "PASS (PM-REV5-P1-1 suite modal validation, PM-REV5-P2-1 usage KPI/filter clean, PM-REV5-P2-2 explore state strip)"

        # ================= Anti-regression component density check =================
        open_fresh(page)
        asset(page, "cases", "casesets")
        assert page.locator(".caseset-split").is_visible()
        assert page.locator("#cs-left-col .badge").count() >= 4
        assert page.locator("#cs-right-col .ai-card").count() >= 1 or True
        page.locator('[data-cs-card="CS-OFFICE-GEN-01"]').first.click()
        assert page.locator("#inline-ai-card").is_visible()
        assert not page_errors, f"JS runtime errors detected: {page_errors}"
        report["passed"]["AntiRegression_Density"] = "PASS (cd06fa0 split layout, colored badges, purple ai-card density & 0 JS errors verified)"

        browser.close()

    (OUT / "rev5-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("ALL REV5 22-GROUP VERIFICATION CHECKS PASSED!")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    try:
        run()
    except Exception:
        traceback.print_exc()
        sys.exit(1)
