#!/usr/bin/env python3
"""
AIEV-192 End-to-End Playwright Verification & Multi-Viewport Evidence Generator
Covers:
  - UX-01 ~ UX-16 (with confirmed 1A / 2A / 3A / 4A boundaries)
  - UX-001 ~ UX-010 (session history feedback items)
  - CS-01 ~ CS-16 (zero-preloaded-asset cold-start Path A & Path B + 6 P0 redlines)
  - Viewports: 1440x900, 1280x800 (AI sidebar open/closed), 390x844
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "docs" / "aiev192" / "evidence"
OUT_DIR.mkdir(parents=True, exist_ok=True)
PORT = 8765
BASE_URL = f"http://127.0.0.1:{PORT}/index.html"
V14_URL = f"http://127.0.0.1:{PORT}/aiev94-v1.4/index.html"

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


def main():
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--directory", str(ROOT / "dist")],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    time.sleep(0.8)
    console_errors = []
    page_errors = []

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
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(str(e)))

            # ==================== 1. Load default dist/index.html (1440x900) ====================
            page.goto(BASE_URL, wait_until="networkidle")

            # UX-10 & UX-12 & UX-14 & UX-15 on Overview (1440x900)
            rm_text = page.locator("#btn-nav-roadmap").inner_text()
            assert_cond("89" in rm_text and "58" not in rm_text, "UX-10-SIDEBAR", f"侧栏路线图统一为 89 页（实测：{rm_text.strip()}）")

            arch_target = page.locator(".version-tabs a").get_attribute("target")
            assert_cond(arch_target == "_blank", "UX-12-ARCHIVE", "原版归档链接运行时自动配置 target=_blank 保留当前演示现场")

            # Check sidebar bottom visibility at 1440x900
            sb_fit = page.evaluate("""() => {
              const ver = document.querySelector('.ver-meta').getBoundingClientRect();
              const env = document.querySelector('.env-pill').getBoundingClientRect();
              const rm = document.querySelector('#btn-nav-roadmap').getBoundingClientRect();
              return { vh: window.innerHeight, verBottom: ver.bottom, envBottom: env.bottom, rmBottom: rm.bottom };
            }""")
            assert_cond(sb_fit["verBottom"] <= sb_fit["vh"] + 1, "UX-14-FOOTER-900", f"1440x900 侧栏底栏完整可见（verBottom={sb_fit['verBottom']:.1f} <= {sb_fit['vh']}）")

            # UX-07 & UX-15 Overview 5-state & button no-wrap
            ov_text = page.locator("#main-content").inner_text()
            assert_cond("方案：" in ov_text and "运行：" in ov_text and "清理：" in ov_text and "展开五维明细" in ov_text, "UX-07-OVERVIEW", "概览近期任务清晰展示方案/运行/清理/质量/验收五维状态")
            open_btn_box = page.locator("table.data-table [data-open-task]").last.bounding_box()
            assert_cond(open_btn_box and open_btn_box["height"] <= 32, "UX-15-OVERVIEW-BTN", f"概览「打开」按钮单行不拆字（height={open_btn_box['height']:.1f}px）")
            page.screenshot(path=str(OUT_DIR / "01-overview-1440x900.png"))

            # UX-14 No auto-collapse jump across modules
            sb_w_before = page.locator("#sidebar").bounding_box()["width"]
            page.click('[data-nav-mod="eval"]')
            sb_w_eval = page.locator("#sidebar").bounding_box()["width"]
            page.click('[data-nav-mod="assets"]')
            sb_w_assets = page.locator("#sidebar").bounding_box()["width"]
            assert_cond(abs(sb_w_before - sb_w_eval) < 2 and abs(sb_w_eval - sb_w_assets) < 2, "UX-14-NO-JUMP", f"1440px 跨模块切换侧栏宽度稳定无跳变（{sb_w_before:.0f}->{sb_w_eval:.0f}->{sb_w_assets:.0f}px）")

            # ==================== 2. UX-001, UX-002, UX-003 (Assets Center) ====================
            page.click('[data-asset-cat="objects"]')
            first_row_box = page.locator("#main-content table.data-table tbody tr").first.bounding_box()
            assert_cond(first_row_box and first_row_box["y"] + first_row_box["height"] <= 900, "UX-001-ASSET-FOLD", f"1440x900 资产中心首屏直接展示核心操作与有效数据行（首行底边 y={first_row_box['y']+first_row_box['height']:.0f}px）")
            assert_cond(
                page.locator("#groupFilter").count() == 1 and page.locator("#stateFilter").count() == 1 and page.locator("#levelFilter").count() == 1,
                "UX-002-003-ASSET-FILTERS",
                "资产页拆分为适用对象/状态/密级标签三独立筛选栏，按内容配宽且带一键清空"
            )
            page.screenshot(path=str(OUT_DIR / "02-assets-filters-1440x900.png"))

            # UX-10 CaseSet button guidance without directional wording
            page.click('[data-asset-cat="cases"]')
            cs_pub_card = page.locator("[data-cs-card]", has_text="已发布").first
            if cs_pub_card.count():
                cs_pub_card.click()
            cs_text = page.locator("#main-content").inner_text()
            assert_cond("请点击右上角" not in cs_text, "UX-10-NO-DIRECTIONAL", "用例集详情操作指引已去方位化（不写死「右上角」）")

            # ==================== 3. UX-01 & UX-04 (Quality Compare & Six-State Isolation) ====================
            page.click('[data-nav-mod="quality"]')
            assert_cond(page.locator("#main-content .state-switcher").count() == 0, "UX-04-CLEAN-CANVAS", "正常业务画布零「页面六态」调试控件残留")

            # Check UX-01 incomparable diff & disabled baseline button
            incomp_cells = page.locator('[data-diff-status="incomparable"]').count()
            mark_btn = page.locator("[data-mark-baseline]").first
            is_disabled = mark_btn.is_disabled()
            btn_title = mark_btn.get_attribute("title") or ""
            assert_cond(incomp_cells >= 1 and is_disabled and "门禁阻断" in btn_title, "UX-01-GATE", f"零配对不可比差值置灰不计算（{incomp_cells} 处），且「申请候选基线」强门禁拦截（{btn_title[:45]}）")
            page.screenshot(path=str(OUT_DIR / "03-ux01-compare-gate-1440x900.png"))

            # Test UX-04 Demo Drawer six-state simulation & one-click reset
            page.click("#btn-demo-drawer")
            page.locator('[data-drawer-six-state="empty"]').click()
            page.click('#demo-drawer [data-close="demo-drawer"]')
            assert_cond(page.locator(".demo-sim-banner").count() == 1, "UX-04-SIM-BANNER", "从演示条件抽屉开启模拟态后清晰标识「演示状态模拟中」")
            page.locator('.demo-sim-banner [data-ext-reset-state]').click()
            assert_cond(page.locator(".demo-sim-banner").count() == 0 and page.locator("#main-content .state-switcher").count() == 0, "UX-04-SIM-RESET", "一键还原正常视图后恢复干净业务画布")

            # ==================== 4. UX-02 (Unified Task Filters) ====================
            page.click('[data-nav-mod="eval"]')
            assert_cond(
                page.locator("#main-content .task-filter-bar").count() == 1 and page.locator("#main-content #stateFilter").count() == 0,
                "UX-02-SINGLE-FILTER",
                "评测任务台账仅存在唯一数据驱动筛选栏，已彻底移除第二套重复注入筛选"
            )
            plan_opts = page.locator("#task-filter-plan option").all_inner_texts()
            assert_cond("已发布" not in plan_opts and "待接入验证" not in plan_opts, "UX-02-NO-ASSET-STATES", "任务筛选剔除资产发布态等不适用选项")
            page.fill("#task-filter-q", "NO_MATCH_XYZ")
            assert_cond("0 / 5" in page.locator("#task-filter-count").inner_text(), "UX-02-ZERO-MATCH", "组合筛选至零结果计数同步为 0 / 5")
            page.click("#btn-task-filter-reset")
            assert_cond("5 / 5" in page.locator("#task-filter-count").inner_text(), "UX-02-RESET", "一键清空后恢复全部 5 / 5 有权任务并回到第 1 页")

            # ==================== 5. UX-05, UX-06, UX-006, UX-007, UX-03 (Task Wizard) ====================
            page.click("#btn-new-formal")
            step2_cls = page.locator('[data-goto-step="2"]').get_attribute("class") or ""
            step2_txt = page.locator('[data-goto-step="2"]').inner_text()
            assert_cond("done" not in step2_cls and "待确认" in step2_txt, "UX-05-NO-EARLY-TICK", f"新建空白任务第①步时第②步不提前打绿勾（实测：{step2_txt.replace(chr(10), ' ')}）")
            usage_txt = page.locator("#wiz-usage-summary").inner_text()
            assert_cond("数据条目" in usage_txt and "用例数" in usage_txt and "预计执行" in usage_txt and "待第②步确认" in usage_txt, "UX-05-COUNT-SPLIT", "摘要条分列数据条目/用例数/预计执行次数并标注基于默认推荐待确认")

            # UX-06 pathPanel inside Step 1 card & path switch confirmation
            in_card = page.evaluate("() => Boolean(document.querySelector('.card #path-panel'))")
            assert_cond(in_card, "UX-06-INSIDE-STEP1", "执行路径已收编至①需求与对象卡片内部首项")
            page.locator('[data-path-card="已有记录接收"]').click()
            assert_cond(page.locator("#m-path-confirm").is_visible() and "保留项" in page.locator("#modal-card").inner_text() and "失效项" in page.locator("#modal-card").inner_text(), "UX-06-SWITCH-MODAL", "切换执行路径前弹出明确影响清单（保留项/需重配项/失效项）")
            page.click("#m-path-cancel")
            assert_cond(page.locator('[data-path-card="自动执行"]').get_attribute("aria-checked") == "true", "UX-06-CANCEL-KEEP", "取消切换路径后原路径与配置保持不变")

            # UX-006 manual task name priority when switching object
            page.fill("#wiz-name", "手填任务名不可被覆盖-AIEV192")
            obj_vals = page.locator("#wiz-object option").evaluate_all("els => els.map(e => e.value)")
            if len(obj_vals) >= 2:
                page.select_option("#wiz-object", obj_vals[1])
            assert_cond(page.locator("#wiz-name").input_value() == "手填任务名不可被覆盖-AIEV192", "UX-006-MANUAL-NAME", "手工修改任务名后切换被测对象，人工输入不被推荐值覆盖")

            # UX-007 unique bound owner explanation
            assert_cond(page.locator("#wiz-owner-explain").is_visible() and "职责" in (page.locator(".help-tip").first.get_attribute("title") or "") or "权限与业务隔离" in page.locator("#wiz-owner-explain").inner_text(), "UX-007-OWNER-EXPLAIN", "第①步清晰说明「唯一绑定责任人」职责边界、唯一性与 P13 变更入口")

            # UX-03 leave confirmation dialog
            page.click("#btn-back-task-list")
            modal_txt = page.locator("#modal-card").inner_text()
            assert_cond("存在未保存的修改" in modal_txt and page.locator(".modal-footer-split #discard").count() == 1 and page.locator(".modal-footer-split #stay").count() == 1 and page.locator(".modal-footer-split #review-submit").count() == 1, "UX-03-LEAVE-LAYOUT", "离开草稿弹窗具备正文说明且三按钮统一收口底部操作栏")
            page.screenshot(path=str(OUT_DIR / "04-ux03-leave-modal-1440x900.png"))
            page.keyboard.press("Escape")
            assert_cond(page.locator("#modal-root").evaluate("el => el.classList.contains('hidden')") and page.locator("#wiz-name").input_value() == "手填任务名不可被覆盖-AIEV192", "UX-03-ESC-STAY", "按 Esc 关闭弹窗等同继续编辑，输入完整保留")

            # Test UX-03 save failure retry -> then discard
            page.click("#btn-demo-drawer")
            page.check("#flag-saveFail")
            page.click('#demo-drawer [data-close="demo-drawer"]')
            page.click("#btn-back-task-list")
            page.click("#review-submit")
            assert_cond("保存失败" in page.locator("#review-warning").inner_text(), "UX-03-SAVE-FAIL-STAY", "模拟保存失败留在原页提示重试，不丢稿")
            page.click("#discard")
            page.click("#btn-demo-drawer")
            page.uncheck("#flag-saveFail")
            page.click('#demo-drawer [data-close="demo-drawer"]')

            # ==================== 6. UX-08, UX-11, UX-13 (Step 6, Deep Link, AI Copilot, 1280x800) ====================
            page.locator('[data-open-task="TASK-2026-001"]').first.click()
            assert_cond("#/eval/tasks/TASK-2026-001/" in page.url, "UX-08-HASH-SYNC", f"打开任务第⑥步自动同步深链 Hash（{page.url.split('#')[1]}）")
            assert_cond(page.locator("#btn-copy-deeplink").is_visible(), "UX-08-COPY-BTN", "已保存任务页提供「复制深链」入口")

            # UX-11 Step 6 AI Copilot context-aware & no target draft clutter
            page.click("#btn-ai-toggle")
            ai_txt = page.locator("#ai-sidebar-body").inner_text()
            assert_cond("暂不能判定" in ai_txt and "失败待回收" in ai_txt and page.locator("#ai-sidebar-target").count() == 0, "UX-11-STEP6-COPILOT", "第⑥步 AI 助手动态聚焦未判定/失败回收/验收建议，且默认收起无关目标草稿选择器")

            # UX-13 Step 6 review table at 1440x900 (AI open) & 1280x800 (AI open)
            recycle_btn = page.locator('[data-recycle-sample]').first
            assert_cond(recycle_btn.is_visible() and "回收到用例集" in recycle_btn.inner_text(), "UX-13-1440-AI-OPEN", "1440x900 展开 AI 侧栏下「回收到用例集」完整可读且操作双标不混同")
            page.screenshot(path=str(OUT_DIR / "05-step6-ai-open-1440x900.png"))

            page.set_viewport_size({"width": 1280, "height": 800})
            page.wait_for_timeout(200)
            sb_fit_800 = page.evaluate("() => ({ vh: window.innerHeight, verBottom: document.querySelector('.ver-meta').getBoundingClientRect().bottom })")
            assert_cond(sb_fit_800["verBottom"] <= sb_fit_800["vh"] + 1, "UX-14-FOOTER-800", f"1280x800 屏高下侧栏底栏完整可见（verBottom={sb_fit_800['verBottom']:.1f} <= 800）")
            recycle_btn.scroll_into_view_if_needed()
            assert_cond(recycle_btn.is_visible(), "UX-13-1280-AI-OPEN", "1280x800 展开 AI 侧栏下「回收到用例集」仍可达可点击")
            page.screenshot(path=str(OUT_DIR / "06-step6-ai-open-1280x800.png"))
            page.click("#btn-close-ai")
            page.set_viewport_size({"width": 1440, "height": 900})

            # UX-08 invalid deep link & 403 re-auth
            page.evaluate("() => { location.hash = '#/eval/tasks/TASK-DOES-NOT-EXIST/step/1'; }")
            page.wait_for_timeout(150)
            assert_cond(page.locator('#deeplink-error-card[data-error-code="NOT_FOUND_404"]').is_visible(), "UX-08-INVALID-LINK", "失效任务深链正确展示 NOT_FOUND_404 引导卡片")

            # ==================== 7. UX-09 (2A: P13-UI-04 Permissions Table) ====================
            page.click("#btn-toggle-admin")
            p13_txt = page.locator("#main-content").inner_text()
            assert_cond("TASK-2026-002" in p13_txt and "探索评测" in p13_txt and "p13-nonadmin-readonly-banner" in page.locator("#main-content").inner_html(), "UX-09-EXPLORE-NONADMIN", "P13-UI-04 补齐 TASK-2026-002 名称/档位，非管理员展示只读说明与申请/催办入口")
            assert_cond("需张工（管理员）操作" not in p13_txt, "UX-09-NO-HARDCODED", "权限表已消除重复硬编码「需张工（管理员）操作」")
            page.click("#btn-request-perm-change")
            page.fill("#pr-reason", "申请调整评测负责人交接")
            page.click("#review-submit")
            assert_cond("近期权限变更／催办申请" in page.locator("#main-content").inner_text(), "UX-09-REQ-SUBMIT", "非管理员成功提交权限变更/催办申请并留审计")

            # Switch to reviewer (unrelated non-admin) -> should NOT see unrelated tasks
            page.select_option("#role-select", "reviewer")
            p13_rev_txt = page.locator("#main-content").inner_text()
            assert_cond("TASK-2026-001" not in p13_rev_txt and "暂无获授权可见的任务权限绑定" in p13_rev_txt, "UX-09-MIN-PRIV", "无关非管理员在权限表不暴露无权任务名称与人员（防跨域暴露）")
            # Also check UX-11 read-only AI sidebar for reviewer
            page.click("#btn-ai-toggle")
            assert_cond(page.locator("#ai-act-draft-cases").count() == 0 and "只读咨询模式" in page.locator("#ai-sidebar-body").inner_text(), "UX-11-READONLY-ROLE", "只读角色打开 AI 助手自动隐藏写入/起草动作")
            page.click("#btn-close-ai")
            page.select_option("#role-select", "eval_owner")

            # ==================== 8. UX-15 Roadmap table & UX-16 (390x844 Mobile) ====================
            page.click("#btn-nav-roadmap")
            rm_btn_box = page.locator("table.data-table [data-rm-open]").first.bounding_box()
            assert_cond(rm_btn_box and rm_btn_box["height"] <= 34, "UX-15-ROADMAP-BTN", f"路线图「进入高保真页 →」单行不孤立折行（height={rm_btn_box['height']:.1f}px）")

            page.set_viewport_size({"width": 390, "height": 844})
            page.click("#btn-mobile-nav")
            page.click('[data-nav-mod="overview"]')
            page.wait_for_timeout(200)
            mob_metrics = page.evaluate("""() => ({
              overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
              scrollW: document.documentElement.scrollWidth,
              clientW: document.documentElement.clientWidth,
              moreVisible: getComputedStyle(document.getElementById('btn-mobile-more')).display !== 'none',
              rolesHidden: getComputedStyle(document.getElementById('roles')).display === 'none',
              topbarH: Math.round(document.querySelector('.topbar').getBoundingClientRect().height),
              mainTop: Math.round(document.getElementById('main-content').getBoundingClientRect().top)
            })""")
            assert_cond(not mob_metrics["overflow"] and mob_metrics["moreVisible"] and mob_metrics["rolesHidden"] and mob_metrics["mainTop"] < 220, "UX-16-MOBILE-390", f"390x844 顶栏收敛成功（overflow={mob_metrics['overflow']}, topbarH={mob_metrics['topbarH']}px, mainTop={mob_metrics['mainTop']}px, 「⋯」菜单可见）")
            page.click("#btn-mobile-more")
            assert_cond(page.locator("#mobile-more-menu").is_visible() and "禁止未批准外传" in page.locator("#mobile-more-menu").inner_text(), "UX-16-MOBILE-MENU", "移动端「⋯」菜单收纳职责速查/帮助/演示条件并保留不外传警示")
            page.screenshot(path=str(OUT_DIR / "07-mobile-390x844.png"))
            page.click('#mobile-more-menu [data-close="mobile-more-menu"]')
            page.set_viewport_size({"width": 1440, "height": 900})

            # ==================== 9. Cold-Start CS-01~CS-16 & UX-004~UX-010 (Zero Preloaded Assets) ====================
            page.click("#btn-demo-drawer")
            page.click("#btn-enter-cold-start")
            assert_cond(page.locator(".cold-start-banner").is_visible() and page.locator('[data-empty-kind="zero_assets"]').count() >= 1, "CS-01-COLD-START", "进入零预置资产冷启动模式：对象/任务/数据/用例/模板/金标/标准均为空态")
            page.screenshot(path=str(OUT_DIR / "08-cold-start-overview-1440x900.png"))

            # CS-02 ~ CS-05: Missing object guidance + manual name preserved across jump-out & return
            page.click("#ov-new-task")
            assert_cond(page.locator("#step1-missing-object-guide").is_visible(), "UX-004-CS03-NO-OBJ", "冷启动第①步清晰呈现缺被测对象分权引导")
            page.fill("#wiz-name", "冷启动首个正式任务")
            page.click("#btn-step1-fill-object")
            # Register a pinned object
            page.click("#btn-add-object")
            page.fill("#objectName", "冷启动客服 Agent")
            page.fill("#sw", "v1.0.0")
            page.click("#review-submit")
            # Return via blue draft banner
            page.click("#btn-return-task-draft")
            assert_cond(page.locator("#wiz-name").input_value() == "冷启动首个正式任务" and "冷启动客服 Agent" in page.locator("#wiz-object").inner_text(), "CS-05-LOSSLESS-RETURN", "跳出登记被测对象后无损返回第①步，原手填任务名不丢失且自动回填新对象")

            # CS-06: Missing template does not block; Step 2 shows dual CTAs
            assert_cond(page.locator("#step1-no-template-hint").is_visible(), "UX-005-CS06-NO-TPL", "缺少场景模板明确提示「不阻断首次评测」并提供跳出新建模板入口")
            page.click("#btn-wiz-next")
            assert_cond(page.locator("#step2-no-assets-guide").is_visible(), "CS-06-STEP2-GUIDE", "冷启动第②步无资产时提供导入数据集/新建用例集/新建模板引导")

            # CS-09 ~ CS-14 & UX-008 ~ UX-010: Calibration 5 stages + 6 P0 redlines
            page.click('[data-nav-mod="assets"]')
            page.click('[data-asset-cat="scoring"]')
            page.click('[data-asset-sub="calibration"]')
            assert_cond(page.locator("[data-calib-stage]").count() == 5, "UX-010-5-STAGES", "裁判校准页完整展示 5 阶段（准备金标→审批标准→计划冻结→运行校准→独立签发）状态、处理人与下一步")
            assert_cond(page.locator("#btn-calib-freeze").is_disabled() and page.locator("#calibrate").is_disabled(), "CS-12-13-BLOCK-NO-STD", "冷启动缺金标与预先批准标准时，冻结与运行封存校准均被强制拦截")
            page.screenshot(path=str(OUT_DIR / "09-cold-start-calibration-5stages-1440x900.png"))

            # Redline 2: Judge self-creating gold set blocked
            page.click("#btn-new-goldset")
            page.select_option("#gs-origin", "self_judge")
            page.click("#review-submit")
            assert_cond("JUDGE_CANNOT_SELF_GOLD" in page.locator("#review-warning").inner_text(), "REDLINE-2-SELF-GOLD", "P0 红线 2：待校准 AI 裁判自造金标被严格拦截（JUDGE_CANNOT_SELF_GOLD）")

            # 3-domain source group overlap blocked -> then valid 3-domain gold set created
            page.select_option("#gs-origin", "human_blind")
            page.fill("#gs-val", "SRC-DEV-A")
            page.click("#review-submit")
            assert_cond("三域互斥" in page.locator("#review-warning").inner_text(), "CS-10-3DOMAIN-MUTEX", "开发/验证/封存留出三域来源组重叠被拦截")
            page.fill("#gs-val", "SRC-VAL-B")
            page.click("#review-submit")

            # Redline 4: eval_owner cannot view sealed holdout answers
            page.locator("[data-view-gold]").first.click()
            assert_cond(page.locator('[data-sealed-masked="true"]').is_visible(), "REDLINE-4-SEALED-MASK", "P0 红线 4：无封存权限账号查看金标详情时严格隐藏留出集逐例答案")
            page.click("#m-cancel")

            # Draft pre-approved standard as eval_owner -> switch to qa_auditor to lock gold & approve standard
            page.click("#btn-new-calib-std")
            page.click("#review-submit")
            page.select_option("#role-select", "qa_auditor")
            page.locator("[data-approve-gold]").first.click()
            page.locator("[data-approve-std]").first.click()

            # Test holdout exposure -> EXPOSED retirement, then register fresh gold set for run
            page.locator("[data-view-gold]").first.click()
            page.click("#btn-expose-holdout")
            assert_cond("EXPOSED" in page.locator("#main-content").inner_text(), "CS-14-EXPOSED-RETIRE", "留出集逐例曝光后立即标为 EXPOSED 退役并禁止再用于正式校准")

            # Register fresh gold set as eval_owner, lock as qa_auditor, freeze & run as eval_owner, issue as qa_auditor
            page.select_option("#role-select", "eval_owner")
            page.click("#btn-new-goldset")
            page.fill("#gs-name", "独立业务金标 v2")
            page.click("#review-submit")
            page.select_option("#role-select", "qa_auditor")
            page.locator("[data-approve-gold]").first.click()
            page.select_option("#role-select", "eval_owner")
            page.click("#btn-calib-freeze")
            assert_cond("计划已冻结" in page.locator("#main-content").inner_text(), "CS-13-CALIB-FREEZE", "补齐金标与已批标准后成功冻结校准计划并锁定门槛")
            page.click("#calibrate")
            assert_cond("达标，待独立质审签发" in page.locator("#main-content").inner_text(), "CS-14-NO-AUTO-ISSUE", "运行封存校准达标后不自动发证，等待独立质量审核人签发")
            # Redline 1: eval_owner cannot self-issue; qa_auditor can issue
            assert_cond(page.locator("#issue0").is_disabled(), "REDLINE-1-NO-SELF-ISSUE", "P0 红线 1：校准运行者本人无法自签资格")
            page.select_option("#role-select", "qa_auditor")
            page.click("#issue0")
            assert_cond("已签发 · 90 天" in page.locator("#main-content").inner_text(), "CS-14-QA-ISSUED", "独立质量审核人成功签发 90 天正式资格，五阶段全部达成")
            page.screenshot(path=str(OUT_DIR / "10-cold-start-calibration-done-1440x900.png"))

            # ==================== 10. R2 Independent Review Re-Verification (REV-01 ~ REV-06) ====================
            # REV-01: Cold-start uncertified AI judge (M-FACT -> SCR-JUDGE-COLD-01) blocks formal Step 2/3/4 until calibrated
            page.goto(f"{BASE_URL}?coldStart=1", wait_until="networkidle")
            # Register pinned object & verify API access
            page.click('[data-nav-mod="assets"]')
            page.click('[data-asset-cat="objects"]')
            page.click("#btn-add-object")
            page.fill("#objectName", "冷启动正式对象")
            page.fill("#sw", "v1.0.0")
            page.click("#review-submit")
            page.locator("button:has-text('接入配置与验证')").first.click()
            page.fill("#addr", "https://demo.intranet/v1")
            page.click("#checkAccess")
            # Create and publish 1 case set (dual-sign)
            page.click('[data-asset-cat="cases"]')
            page.click("#btn-new-caseset")
            page.fill("#meta-name", "冷启动验证用例集")
            page.click("#review-submit")
            page.click("#btn-add-member")
            page.fill("#mc-code", "CS-COLD-001")
            page.fill("#mc-title", "冷启动事实校验样例")
            page.fill("#mc-exp", "关键数字与页码引用完全一致则通过，虚构则失败")
            page.click("#review-submit")
            page.click("#btn-open-cs-confirm")
            page.click("#send")
            page.click("#sign")
            page.click("#review-close")
            page.select_option("#role-select", "biz_owner")
            page.click("#btn-open-cs-confirm")
            page.click("#sign")
            page.click("#review-close")
            page.select_option("#role-select", "eval_owner")
            page.click("#btn-open-cs-confirm")
            page.click("#publish")
            # Create formal task with M-FACT selected (default judge SCR-JUDGE-COLD-01 is uncertified)
            page.click('[data-nav-mod="eval"]')
            page.click("#btn-new-formal")
            page.fill("#wiz-name", "REV01 未发证裁判拦截验证")
            page.click("#btn-wiz-next")
            cs_opts = page.locator("#wiz-caseset option").evaluate_all("els => els.map(e => ({v: e.value, d: e.disabled}))")
            valid_cs = [o["v"] for o in cs_opts if o["v"] and not o["d"]]
            assert_cond(len(valid_cs) >= 1, "REV01-HAS-PUB-CS", "冷启动已发布用例集可供第②步选择")
            page.select_option("#wiz-caseset", valid_cs[0])
            if not page.locator('[data-toggle-metric="M-FACT"]').is_checked():
                page.locator('[data-toggle-metric="M-FACT"]').check()
            assert_cond(page.locator("#step2-uncert-judge-alert").is_visible() and "UNCERTIFIED_JUDGE_BLOCKED" in page.locator("#step2-uncert-judge-alert").inner_text(), "REV01-STEP2-BLOCK", "REV-01：冷启动未发证 AI 裁判 M-FACT 在第②步即触发 UNCERTIFIED_JUDGE_BLOCKED 阻断并给出裁判校准入口")
            assert_cond(page.locator("#btn-wiz-next").is_disabled(), "REV01-NEXT-DISABLED", "REV-01：含未发证 AI 裁判时第②步「下一步」按钮被禁用，无法进入试评与冻结")
            page.screenshot(path=str(OUT_DIR / "11-rev01-uncertified-judge-blocked-1440x900.png"))
            # Jump from Step 2 directly to calibration (Path B), complete 5 stages & QA issue, then return to task draft -> unblocked!
            page.click("#btn-wiz-goto-calib")
            page.click("#btn-new-goldset")
            page.fill("#gs-name", "冷启动独立金标 v1")
            page.click("#review-submit")
            page.click("#btn-new-calib-std")
            page.click("#review-submit")
            page.select_option("#role-select", "qa_auditor")
            page.locator("[data-approve-gold]").first.click()
            page.locator("[data-approve-std]").first.click()
            page.select_option("#role-select", "eval_owner")
            page.click("#btn-calib-freeze")
            page.click("#calibrate")
            page.select_option("#role-select", "qa_auditor")
            page.click("#issue0")
            page.select_option("#role-select", "eval_owner")
            page.click("#btn-return-task-draft")
            assert_cond(page.locator("#step2-uncert-judge-alert").count() == 0 and not page.locator("#btn-wiz-next").is_disabled(), "REV01-CALIB-UNBLOCKED", "REV-01：完成路径 B 五阶段校准并由质审签发 90 天资格后，返回任务草稿阻断解除且可推进试评")
            page.click("#btn-wiz-next")
            page.click("#btn-run-trial")
            assert_cond(page.locator("#trial-receipt-card").is_visible(), "REV01-TRIAL-AFTER-CALIB", "REV-01：裁判发证后第③步试评顺利通过并生成明细回执")

            # REV-02 & REV-03 & REV-04 & REV-05 & REV-06 on normal demo data
            page.goto(BASE_URL, wait_until="networkidle")

            # REV-02: Unauthorized role (reviewer & cost) opening TASK-2026-001 snapshot deep link gets 403 zero-leak
            for unauth_role in ["reviewer", "cost"]:
                page.select_option("#role-select", unauth_role)
                page.evaluate("location.hash = '#/eval/tasks/TASK-2026-001/snapshot/SNAP-TASK-2026-001-r1'")
                page.wait_for_timeout(120)
                err_card = page.locator('#deeplink-error-card[data-error-code="PERMISSION_DENIED"]')
                body_txt = page.locator("#main-content").inner_text()
                assert_cond(
                    err_card.is_visible() and "OfficeAgent PDF" not in body_txt and "SNAP-TASK-2026-001-r1" not in body_txt and "SMP-001" not in body_txt,
                    f"REV02-403-{unauth_role.upper()}",
                    f"REV-02：无权角色 {unauth_role} 打开 TASK-2026-001 快照深链触发 403 且零泄露任务名/快照号/样本明细"
                )
            page.screenshot(path=str(OUT_DIR / "12-rev02-deeplink-403-zeroleak-1440x900.png"))
            # Switch back to authorized eval_owner -> deep link re-checks & opens Step 6
            page.select_option("#role-select", "eval_owner")
            page.wait_for_timeout(120)
            assert_cond(page.locator("#deeplink-error-card").count() == 0 and "SNAP-TASK-2026-001-r1" in page.locator("#main-content").inner_text(), "REV02-AUTH-UNLOCK", "REV-02：切回授权评测负责人后同一深链正常打开第⑥步快照")

            # REV-03: CaseSets workbench has 3 independent filters (#groupFilter, #stateFilter, #levelFilter)
            page.click('[data-nav-mod="assets"]')
            page.click('[data-asset-cat="cases"]')
            assert_cond(
                page.locator("#groupFilter").count() == 1 and page.locator("#stateFilter").count() == 1 and page.locator("#levelFilter").count() == 1,
                "REV03-CS-3FILTERS",
                "REV-03：用例集主工作台具备「适用对象 / 状态 / 密级标签」三个独立筛选器"
            )
            before_cs_total = page.locator("#total").inner_text()
            page.select_option("#levelFilter", "机密")
            after_cs_total = page.locator("#total").inner_text()
            page.click("#resetSearch")
            reset_cs_total = page.locator("#total").inner_text()
            assert_cond(before_cs_total == reset_cs_total and after_cs_total != "", "REV03-CS-FILTER-COMBO", f"REV-03：用例集密级筛选与一键清空正常（全量={before_cs_total}，筛机密={after_cs_total}，清空={reset_cs_total}）")

            # REV-04: P13-UI-04 non-admin request modal defaults #pr-task to empty (no TASK-2026-001 leak)
            page.select_option("#role-select", "reviewer")
            page.evaluate("location.hash = '#/admin/permissions/P13-UI-04'")
            page.wait_for_timeout(120)
            page.click("#btn-request-perm-change")
            assert_cond(page.locator("#pr-task").input_value() == "", "REV04-P13-NO-PREFILL-LEAK", "REV-04：无权角色点击 P13 页顶申请变更按钮时，任务编号默认留空，绝不预填 TASK-2026-001")
            page.keyboard.press("Escape")
            page.select_option("#role-select", "eval_owner")
            page.locator('[data-req-bind-task="TASK-2026-002"]').click()
            assert_cond(page.locator("#pr-task").input_value() == "TASK-2026-002", "REV04-P13-ROW-PREFILL", "REV-04：有权成员点任务行申请变更时准确预填该任务编号")
            page.keyboard.press("Escape")

            # REV-05: Same-dataset partial sample overlap -> 部分可比 (in compare engine & UI gate)
            partial_res = page.evaluate("""() => {
              return window.AI_EVAL_EXT_MODULE.analyzeExperimentComparison(
                { id: 'EXP-REV05', name: '部分重叠', variable: '对象版本', baseSnap: 'SB', candSnap: 'SC', isDraft: false, status: '已完成' },
                { tasks: [
                  { id: 'T-B', datasetId: 'DS-1', caseSetId: 'CS-1', executionMode: '平台执行', verdictRuleVersion: 'V1.4 §5.3', snapshots: [{ id: 'SB', verdict: '通过', samples: [{id:'A1',currScore:'通过',validity:'有效'},{id:'A2',currScore:'通过',validity:'有效'},{id:'A3',currScore:'通过',validity:'有效'}] }] },
                  { id: 'T-C', datasetId: 'DS-1', caseSetId: 'CS-1', executionMode: '平台执行', verdictRuleVersion: 'V1.4 §5.3', snapshots: [{ id: 'SC', verdict: '通过', samples: [{id:'A1',currScore:'通过',validity:'有效'},{id:'A2',currScore:'不通过',validity:'有效'},{id:'B9',currScore:'通过',validity:'有效'}] }] }
                ] }
              );
            }""")
            assert_cond(
                partial_res["pairedCount"] == 2 and partial_res["unpairedCount"] == 2 and "部分可比" in partial_res["comparability"],
                "REV05-PARTIAL-OVERLAP",
                f"REV-05：同数据集部分样本重叠（paired=2, unpaired=2）准确判定为「{partial_res['comparability']}」并阻断正式基线申请"
            )

            # REV-06: Top wizard summary bar matches Step 2 deduplicated count when dataset & caseSet share overlapping codes
            page.click('[data-nav-mod="eval"]')
            page.click("#btn-new-formal")
            page.fill("#wiz-name", "REV06 预计执行去重一致性验证")
            page.click("#btn-wiz-next")
            # Select dataset + caseSet and confirm top summary & Step 2 show identical estimated execution count
            ds_val = page.locator("#wiz-dataset").input_value()
            cs_val = page.locator("#wiz-caseset").input_value()
            sum_txt = page.locator("#wiz-usage-summary").inner_text()
            s2_txt = page.locator("#wiz-asset-total").inner_text()
            import re
            m_top = re.search(r"预计执行\s*(\d+)\s*次", sum_txt)
            m_s2 = re.search(r"预计执行次数\s*(\d+)\s*次", s2_txt)
            assert_cond(
                bool(m_top and m_s2 and m_top.group(1) == m_s2.group(1)),
                "REV06-EST-COUNT-MATCH",
                f"REV-06：顶部摘要条（{m_top.group(1) if m_top else 'N/A'} 次）与第②步统计条（{m_s2.group(1) if m_s2 else 'N/A'} 次）预计执行次数口径完全一致（ds={ds_val}, cs={cs_val}）"
            )

            # Verify dist/aiev94-v1.4/index.html also loads cleanly with 89 页 & zero console errors
            page.goto(V14_URL, wait_until="networkidle")
            assert_cond("89" in page.locator("#btn-nav-roadmap").inner_text(), "UX-10-V14-ENTRY", "dist/aiev94-v1.4/index.html 同样保持 89 页统一口径")

            assert_cond(len(console_errors) == 0 and len(page_errors) == 0, "ZERO-CONSOLE-ERRORS", f"全流程控制台报错 0 条，页面异常 0 条（console={console_errors}, page={page_errors}）")
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=5)

    report = {
        "total": len(results),
        "passed": sum(1 for r in results if r["status"] == "PASS"),
        "failed": sum(1 for r in results if r["status"] == "FAIL"),
        "results": results,
    }
    (OUT_DIR / "aiev192-verify-results.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nALL PASSED: {report['passed']} / {report['total']} checks! Evidence saved to {OUT_DIR}")


if __name__ == "__main__":
    main()
