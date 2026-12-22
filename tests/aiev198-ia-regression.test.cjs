const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-198: 2x3 正交评测模型、离线评测门禁统一与实时评分汇总守卫", () => {
  const app = read("dist/aiev94-v1.4/app.js");

  // Step 1 strictly 2 cards (在线评测 / 离线评测) in grid-2, keeping internal paths contract
  const ppIdx = app.indexOf("function pathPanel(t)");
  const ppBlock = app.slice(ppIdx, ppIdx + 3600);
  assert.ok(ppBlock.includes('title:"在线评测"') && ppBlock.includes('title:"离线评测"'), "第①步缺少「在线评测 / 离线评测」双卡定义");
  assert.ok(!ppBlock.includes('title:"人工执行"'), "第①步不应再单列第 3 张「人工执行」卡片");
  assert.ok(ppBlock.includes('class="grid-2"') && !ppBlock.includes('class="grid-3"'), "第①步评测方式应采用 grid-2 双卡布局");
  assert.ok(ppBlock.includes('id="wiz-access-entry"'), "第①步选中研发知行时缺少紧凑 1 行调用入口下拉框");
  assert.ok(ppBlock.includes("observabilityMatrix") && ppBlock.includes("<details"), "第①步选中企业制度 RAG 时缺少默认折叠的 8 环节可观测范围提示");

  // Unified isOfflineImportMode gate helper & zero solo stale .executionMode.includes("已有记录") regressions
  assert.ok(app.includes("function isOfflineImportMode(t)"), "缺少统一离线评测门禁辅助函数 isOfflineImportMode");
  const soloStaleChecks = app
    .split(/\r?\n/)
    .filter((line) => /executionMode\??\.includes\("已有记录"\)/.test(line) && !line.includes('includes("离线")'));
  assert.equal(soloStaleChecks.length, 0, `app.js 不得残留未兼容「离线」的旧式 executionMode.includes("已有记录") 判定：\n${soloStaleChecks.join("\n")}`);

  // Step 2 live summary synchronization (both Step 2 summary and top wizard badge, oninput + onchange)
  assert.ok(app.includes('id="wiz-scoring-summary"') && app.includes('id="wiz-top-mode-badge"'), "缺少第②步与向导顶部实时汇总标签");
  assert.ok(app.includes('on("gateForm", syncGateForm, "oninput")') && app.includes('on("gateForm", syncGateForm, "onchange")'), "gateForm 须同时监听 oninput 与 onchange 同步汇总标签");
  assert.ok(app.includes("function execModeSimple(t)") && app.includes("function scoringSummaryOf(t)"), "缺少 2x3 正交汇总函数 execModeSimple / scoringSummaryOf");
});

test("AIEV-198: 评测中心三 Tab 与五大工作域去重归位守卫", () => {
  const app = read("dist/aiev94-v1.4/app.js");

  // Eval Center strictly 3 tabs: 评测任务 | 执行记录 | 专家评审
  const emIdx = app.indexOf("function renderEvalModule()");
  const emBlock = app.slice(emIdx, emIdx + 1800);
  assert.ok(
    emBlock.includes('{ k: "tasks", label: "评测任务" }') &&
    emBlock.includes('{ k: "runs", label: "执行记录" }') &&
    emBlock.includes('{ k: "human_eval", label: "专家评审" }'),
    "评测中心主 Tab 必须精确为「评测任务 | 执行记录 | 专家评审」"
  );
  assert.ok(!emBlock.includes('{ k: "specialists"'), "评测中心主 Tab 不得再保留 specialists 第 4 个 Tab");
  assert.ok(emBlock.includes("+ 新建独立金标批次"), "专家评审右上角应保留「+ 新建独立金标批次」");

  // Runs sub-tabs strictly 4: 平台运行记录 | 离线结果包核验 | 自动评分作业 | 环境清理状态
  const riIdx = app.indexOf("function renderRunsInner()");
  const riBlock = app.slice(riIdx, riIdx + 1400);
  assert.ok(
    riBlock.includes('{ k: "global", label: "平台运行记录" }') &&
    riBlock.includes('{ k: "ledger", label: "离线结果包核验" }') &&
    riBlock.includes('{ k: "scorejobs", label: "自动评分作业" }') &&
    riBlock.includes('{ k: "cleanup", label: "环境清理状态" }'),
    "执行记录子页签必须精确为 4 项"
  );
  assert.ok(!riBlock.includes("P15-UI-02") && !riBlock.includes("P08-UI-07"), "执行记录不得再重复挂载 P15-UI-02 或跨层挂载 P08-UI-07");

  // Human Eval sub-tabs strictly 3
  const heIdx = app.indexOf("function renderHumanEvalInner()");
  const heBlock = app.slice(heIdx, heIdx + 700);
  assert.ok(
    heBlock.includes('{k:"batches",label:"评审批次与仲裁"}') &&
    heBlock.includes('{k:"assign",label:"分派与评审员资格"}') &&
    heBlock.includes('{k:"spotcheck",label:"质审抽检与锁定"}'),
    "专家评审子页签必须为「评审批次与仲裁 | 分派与评审员资格 | 质审抽检与锁定」"
  );

  // Workbench (Overview): 我的待办与动态 | 协作与待办, P12-UI-06 removed
  const ovIdx = app.indexOf("function renderOverview()");
  const ovBlock = app.slice(ovIdx, ovIdx + 2400);
  assert.ok(ovBlock.includes("我的待办与动态") && ovBlock.includes("协作与待办"), "工作台主 Tab 应为「我的待办与动态 | 协作与待办」");
  assert.ok(!ovBlock.includes("P12-UI-06"), "工作台协作与待办不应再重复保留 P12-UI-06");
  assert.ok(app.includes("专家评审工作台") && app.includes("离线评测（结果包核验）"), "工作台快捷入口未同步更新");

  // Assets scoring strictly 5 static capability pages
  const asIdx = app.indexOf("function renderAssetsModule()");
  const asBlock = app.slice(asIdx, asIdx + 2200);
  assert.ok(asBlock.includes('{ k: "scoring", label: "指标与评分能力" }'), "资产与对象应命名为「指标与评分能力」");
  assert.ok(!asBlock.includes('{ k: "scorejobs"') && !asBlock.includes('{ k: "drift"'), "资产与对象评分能力页不得保留运行态 scorejobs 或监测态 drift");

  // Quality Operations strictly 4 tabs with P06-UI-06 & P08-UI-07 in continuous
  const qIdx = app.indexOf("function renderQualityModule()");
  const qBlock = app.slice(qIdx, qIdx + 2000);
  assert.ok(
    qBlock.includes('{ k: "compare", label: "实验与选型对比" }') &&
    qBlock.includes('{ k: "specialists", label: "专项结果分析" }') &&
    qBlock.includes('{ k: "diagnosis", label: "问题诊断" }') &&
    qBlock.includes('{ k: "continuous", label: "持续评测与监测" }'),
    "质量运营主 Tab 必须精确为 4 项"
  );
  assert.ok(qBlock.includes("P06-UI-06") && qBlock.includes("P08-UI-07"), "质量运营持续评测与监测必须整合 P06-UI-06 与 P08-UI-07");

  // Admin: 预算与用量
  const adIdx = app.indexOf("function renderAdminModule()");
  const adBlock = app.slice(adIdx, adIdx + 700);
  assert.ok(adBlock.includes('{ k: "usage", label: "预算与用量" }'), "平台管理 Tab 应统一命名为「预算与用量」");
});

test("AIEV-198: RUL-14 前台二元分类、零禁用词与底层三值契约守卫", () => {
  const files = [
    "dist/index.html",
    "dist/aiev94-v1.4/index.html",
    "dist/aiev94-v1.4/app.js",
    "dist/aiev94-v1.4/roadmap-data.js",
    "dist/aiev94-v1.4/module-map.js",
    "dist/aiev94-v1.4/module-labels.js",
  ];
  const forbidden = [/非\s*Agent/g, /离线回灌/g, /数据回灌/g, /全局运行/g];
  for (const rel of files) {
    const src = read(rel);
    for (const pat of forbidden) {
      const m = src.match(pat);
      assert.equal(m, null, `${rel} 残留禁用词 ${pat}: ${m}`);
    }
  }

  const app = read("dist/aiev94-v1.4/app.js");
  // Underlying 3-value contract & enterpriseAgentCount strictly excludes APPLICATION
  assert.ok(app.includes('techObjectType: "APPLICATION"'), "OBJ-RAG-01 须保留底层 APPLICATION 契约标识");
  assert.ok(
    app.includes('return state.objects.filter(o => o.domain === "enterprise" && objectTypeCode(o.category) === "AGENT").length;'),
    "enterpriseAgentCount() 须严格仅计入 AGENT，排除 APPLICATION（RAG / 工作流 Agent）"
  );
  assert.ok(app.includes("function objectFrontGroup(o)") && app.includes("AUTONOMOUS_AGENT") && app.includes("WORKFLOW_AGENT"), "缺少 RUL-14 前台二元分类映射函数 objectFrontGroup");
  assert.ok(app.includes('id="task-filter-objtype"') && app.includes('id="task-filter-exec"'), "任务台账筛选栏缺少 RUL-14 分类与在线/离线方式筛选项");
});

test("AIEV-198: 89 页路由去重、双入口一致性与 module-labels/module-map 同步守卫", () => {
  const ctx = { window: {} };
  vm.runInNewContext(read("dist/aiev94-v1.4/roadmap-data.js"), ctx);
  vm.runInNewContext(read("dist/aiev94-v1.4/module-map.js"), ctx);

  const routes = JSON.parse(JSON.stringify(ctx.window.AI_EVAL_EXT_MODULE.PAGE_ROUTES));
  assert.deepEqual(routes["P12-UI-06"], { topModule: "admin", adminTab: "permissions", extPage: "P13-UI-06" });
  assert.deepEqual(routes["P06-UI-04"], { topModule: "eval", evalTab: "runs", runsSub: "scorejobs" });
  assert.deepEqual(routes["P06-UI-06"], { topModule: "quality", qualityTab: "continuous", extPage: "P06-UI-06" });
  assert.deepEqual(routes["P08-UI-07"], { topModule: "quality", qualityTab: "continuous", extPage: "P08-UI-07" });
  assert.deepEqual(routes["P15-UI-02"], { topModule: "admin", adminTab: "ops", extPage: "P15-UI-02" });
  for (const ref of ["P03-UI-01", "P04-UI-02", "P05-UI-01", "P05-UI-04", "P05-UI-05"]) {
    assert.equal(routes[ref].topModule, "quality", `${ref} 应归口至质量运营`);
    assert.equal(routes[ref].qualityTab, "specialists", `${ref} 应归口至专项结果分析`);
  }

  const mm = ctx.window.ModuleMap;
  assert.equal(mm.modules.P05, "工作流 Agent 评测");
  assert.equal(mm.modules.P07, "专家评审");
  assert.ok(mm.tabs.qualityTab.specialists, "module-map 缺少 qualityTab.specialists 映射");
  assert.ok(mm.tabs.runsSub.scorejobs, "module-map 缺少 runsSub.scorejobs 映射");
  assert.equal(mm.pages.size, 89, "module-map 应完整覆盖 89 页");

  const ml = read("dist/aiev94-v1.4/module-labels.js");
  assert.ok(ml.includes('el.dataset.qualityTab === "specialists"'), "module-labels.js 须支持 qualityTab=specialists 标注解析");

  // Dual entry HTML structural parity check
  const rootHtml = read("dist/index.html");
  const subHtml = read("dist/aiev94-v1.4/index.html");
  const normalize = (html) =>
    html
      .replace(/\.\/aiev94-v1\.4\//g, "./")
      .replace(/\.\.\//g, "./")
      .replace(/V1\.4-R1 · (?:默认|预览)/g, "V1.4-R1 · ENTRY");
  assert.equal(normalize(rootHtml), normalize(subHtml), "dist/index.html 与 dist/aiev94-v1.4/index.html 除相对路径与默认/预览标识外应完全一致");
});
