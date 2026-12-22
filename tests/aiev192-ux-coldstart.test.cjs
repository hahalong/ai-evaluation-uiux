const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-192: 双入口 HTML 统一 89 页口径、移动端溢出菜单且保留既有归档链接契约", () => {
  for (const rel of ["dist/index.html", "dist/aiev94-v1.4/index.html"]) {
    const html = read(rel);
    assert.ok(html.includes("<title>AI 评测平台</title>"), `${rel} 标题应统一为 AI 评测平台（4A）`);
    assert.ok(html.includes("89 页"), `${rel} 路线图入口应统一为 89 页`);
    assert.ok(!html.includes("58 页"), `${rel} 不得残留 58 页旧口径`);
    assert.ok(html.includes('id="btn-mobile-more"') && html.includes('id="mobile-more-menu"'), `${rel} 缺少移动端「⋯」更多菜单（3A）`);
  }
  assert.ok(read("dist/index.html").includes('<a href="./r11-legacy.html">原版归档（R11 / R2.1）</a>'));
  assert.ok(read("dist/aiev94-v1.4/index.html").includes('<a href="../r11-legacy.html">原版归档（R11 / R2.1）</a>'));
});

test("AIEV-192: 核心门禁与交互整改函数在源码中完整落地（UX-01~16 / UX-001~010 / CS-01~16）", () => {
  const app = read("dist/aiev94-v1.4/app.js");
  const rm = read("dist/aiev94-v1.4/roadmap-data.js");
  const css = read("dist/aiev94-v1.4/app.css");

  // UX-01 (1A): zero-pair diff block + strict baseline promotion gate
  assert.ok(app.includes("function evaluateBaselinePromotionGate"), "缺少基线申请前置强门禁函数");
  assert.ok(app.includes("BASELINE_GATE_BLOCKED"), "缺少基线申请拦截审计码");
  assert.ok(app.includes("—（样本无交集，不可计算）"), "缺少零配对不可比差值置灰文案");
  assert.ok(app.includes("仅基于共同有效样本"), "缺少部分可比共同有效样本分母口径");

  // UX-02 & UX-002 & UX-003: unified task filter & 3-way asset filter
  assert.ok(app.includes('id="task-filter-plan"') && app.includes('id="task-filter-verdict"') && app.includes('id="btn-task-filter-reset"'), "任务台账缺少独立方案态/结论态/清空筛选");
  assert.ok(app.includes('id="levelFilter"') && app.includes('class="asset-filter-bar"'), "资产页缺少三独立筛选栏");

  // UX-03: leave modal explanation + split footer
  assert.ok(app.includes("modal-footer-split") && app.includes("确认离开未保存的任务草稿"), "离开草稿确认弹窗缺少正文说明或底部对齐");

  // UX-04: six-state isolated into Demo Drawer
  assert.ok(rm.includes("demo-sim-banner") && rm.includes("showSixStateBar"), "roadmap-data 缺少六态隔离与模拟提示条");
  assert.ok(app.includes("flag-showSixStateBar") && app.includes("btn-reset-all-six-states"), "演示抽屉缺少六态模拟控制");

  // UX-05 & UX-006 & UX-06: Step 2 pending confirm, manual name priority, path switch confirm
  assert.ok(app.includes("step2Confirmed") && app.includes("pending-confirm"), "缺少第②步未确认不提前打绿勾状态");
  assert.ok(app.includes("nameManuallyEdited"), "缺少手填任务名优先不被覆盖逻辑");
  assert.ok(app.includes("确认切换执行路径"), "缺少切换执行路径影响范围确认弹窗");

  // UX-08: Hash routing + re-auth + invalid link
  assert.ok(app.includes("function buildCurrentHash") && app.includes("function applyRouteFromHash") && app.includes("btn-copy-deeplink"), "缺少深链路由与复制深链能力");

  // UX-09 (2A): explore task binding + non-admin scoping + request/nudge
  assert.ok(app.includes('taskId: "TASK-2026-002"'), "taskBindings 缺少探索任务 TASK-2026-002");
  assert.ok(app.includes("p13-nonadmin-readonly-banner") && app.includes("btn-request-perm-change"), "缺少非管理员只读隔离提示与申请/催办入口");

  // UX-10: no hardcoded 58 页 or directional 右上角 in button guidance
  assert.ok(!app.includes("全平台规划路线图（58 页）"), "侧栏仍硬编码 58 页");
  assert.ok(!app.includes("请点击右上角「+ 基于此版新建修订」"), "用例集详情仍含方位文案「右上角」");

  // UX-11: Step-aware Copilot + context isolation
  assert.ok(app.includes("copilotContextKey") && app.includes("canCopilotWriteInContext"), "AI 助手缺少上下文隔离或只读隐藏写入动作");

  // UX-004~010 & CS-01~16: Cold-start mode + 5-stage calibration + 6 P0 redlines
  assert.ok(app.includes("function createColdStartState") && app.includes("btn-enter-cold-start"), "缺少零预置资产冷启动模式");
  assert.ok(app.includes("JUDGE_CANNOT_SELF_GOLD") && app.includes("CALIB_POSTHOC_LOCKED") && app.includes("EXPOSED"), "缺少冷启动红线拦截码");
  assert.ok(app.includes("calib-stage-tracker") && app.includes("btn-new-goldset") && app.includes("btn-new-calib-std"), "缺少裁判校准五阶段与金标/标准管理入口");
  assert.ok(app.includes("wiz-owner-explain"), "缺少唯一绑定责任人含义与变更说明");

  // UX-13~16 CSS rules
  assert.ok(css.includes(".stacked-status") && css.includes(".table-wrap.is-scrollable"), "缺少第⑥步双标列与横向滚动渐隐样式");
  assert.ok(css.includes(".col-actions .btn") && css.includes("white-space: nowrap !important"), "缺少表格操作按钮防拆字样式");
  assert.ok(css.includes(".mobile-more-btn") && css.includes(".topbar-secondary-btn"), "缺少移动端 390px 顶栏收敛样式");
});
