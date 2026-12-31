const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-432 / AIEV-429 V1.2：全链路「3 分钟自助开测」原型、主 PRD 差异草案与规格完整且洁净", () => {
  const files = [
    "dist/aiev94-v1.4/explore-self-service.css",
    "dist/aiev94-v1.4/explore-self-service.js",
    "dist/explore-self-service-v1.2/tokens.css",
    "dist/explore-self-service-v1.2/app.css",
    "dist/explore-self-service-v1.2/index.html",
    "dist/explore-self-service-v1.2/app.js",
    "docs/explore-self-service-v1.2/主PRD-V1.4-R1-AIEV-429-V1.2增量差异草案.md",
    "docs/explore-self-service-v1.2/AIEV-432-3分钟自助开测-UIUX交互规格与自查记录-V1.2.md",
  ];

  for (const rel of files) {
    const text = read(rel);
    assert.ok(text.length > 1500, `${rel} 内容异常偏短`);
    assert.doesNotMatch(text, /北汽|baic/i, `${rel} 公开副本不得暴露机构名称`);
    assert.doesNotMatch(text, /龙海燕|姜都|孙鸿喆|田庆博|王健|hahalong9/, `${rel} 不得包含个人姓名`);
    assert.doesNotMatch(text, /120\.27\.205\.23/, `${rel} 不得暴露真实内网测试 IP`);
    assert.ok(!text.includes("\\*\\*"), `${rel} 不得包含残留转义 \\*\\*`);
    assert.ok(!text.includes("&amp;amp;"), `${rel} 不得包含重复转义 &amp;amp;`);
  }

  // 严格零 #hex 硬编码门禁（仅 tokens.css 与 explore-self-service.css 的 :root 允许定义基础色值）
  const hexColorRe = /#[0-9a-fA-F]{3,8}\b/g;
  for (const rel of [
    "dist/explore-self-service-v1.2/app.css",
    "dist/explore-self-service-v1.2/index.html",
    "dist/explore-self-service-v1.2/app.js",
    "dist/aiev94-v1.4/explore-self-service.js",
  ]) {
    const src = read(rel);
    const matches = src.match(hexColorRe);
    assert.equal(matches, null, `${rel} 不得包含字面量 #hex 硬编码：${matches}`);
  }
  const fusedCssNoRoot = read("dist/aiev94-v1.4/explore-self-service.css").replace(/:root\s*\{[\s\S]*?\}/, "");
  assert.equal(fusedCssNoRoot.match(hexColorRe), null, "explore-self-service.css 组件规则不得包含 #hex 硬编码");

  // 主 UI/UX 双入口融合校验（保留右侧 #ai-sidebar 与居中 #modal-root，无右侧滑出抽屉打架）
  assert.ok(read("dist/aiev94-v1.4/index.html").includes("./explore-self-service.js"), "dist/aiev94-v1.4/index.html 须加载 explore-self-service.js");
  assert.ok(read("dist/index.html").includes("./aiev94-v1.4/explore-self-service.js"), "dist/index.html 须加载 explore-self-service.js");
  const v14App = read("dist/aiev94-v1.4/app.js");
  assert.ok(v14App.includes("btn-v14-open-quick-connect"), "资产 -> 被测对象缺少快速接入入口");
  assert.ok(v14App.includes("btn-v14-quick-dataset"), "资产 -> 数据集缺少 1 分钟快捷建集入口");
  assert.ok(v14App.includes("renderPlanSourcesPicker"), "任务向导第②步缺少 PlanSources 可视化选源器");
  assert.ok(v14App.includes("P15-EGRESS"), "平台管理 -> 运行保障与审计缺少 SECURITY_ADMIN 安全出口策略子页签");

  // 严格 V1.8 左栏 4+3 结构
  const html = read("dist/explore-self-service-v1.2/index.html");
  assert.ok(html.includes('data-nav-structure="4+3"'), "index.html 缺少左栏 4+3 标识");
  assert.equal((html.match(/data-nav-group="workspace"/g) || []).length, 4, "工作空间一级导航必须精确为 4 项");
  assert.equal((html.match(/data-nav-group="admin"/g) || []).length, 3, "平台管理一级导航必须精确为 3 项");

  // 核心业务与安全契约全覆盖校验
  const js = read("dist/explore-self-service-v1.2/app.js");
  for (const kw of [
    'data-component="PageHeader"',
    "http://10.0.10.25:8080/v1/chat/stream",
    "generic_http_sse",
    "external_http_runner",
    "builtin-quick-probe-suite",
    "builtin-generic-http-engine-binding",
    "EXPLORE_ONLY",
    "EXPLORE_READY",
    "PUBLISHED",
    "403 CREDENTIAL_REVOKED",
    "403 EGRESS_BLOCKED",
    "409 FORMAL_ADMISSION_REQUIRED",
    "422 EXPLORE_SCOPE_LIMIT_EXCEEDED",
    "422 SCHEMA_INVALID",
    "503 ACTION_OUTCOME_UNKNOWN",
    "状态同步暂停",
    "配置已修改",
    "SECURITY_ADMIN",
    "ops.egress_allowlist",
    "SYSTEM_BUILTIN",
    "AIEV-424 只读协看",
    "零末 4 位明文",
    "409 BASEPLATE_NOT_READY",
    "422 CREDENTIAL_REQUIRED",
    "409 ACCESS_PROBE_REQUIRED",
    "CANCEL_REQUESTED",
    "7 大类 / 9 项 SYSTEM_BUILTIN",
  ]) {
    assert.ok(js.includes(kw), `app.js 缺少关键交互契约内容：${kw}`);
  }

  // 主 PRD 4 项增量差异条款校验
  const prdDiff = read("docs/explore-self-service-v1.2/主PRD-V1.4-R1-AIEV-429-V1.2增量差异草案.md");
  for (const diffId of ["DIFF-429-01", "DIFF-429-02", "DIFF-429-03", "DIFF-429-04"]) {
    assert.ok(prdDiff.includes(diffId), `主 PRD 增量差异草案缺少条款 ${diffId}`);
  }
  assert.ok(prdDiff.includes("保持只读"), "主 PRD 增量差异草案须明确飞书主 PRD 保持只读");

  // 全局壳页挂接与 CHANGELOG 校验
  const rm = read("dist/aiev94-v1.4/roadmap-data.js");
  assert.ok(rm.includes("aiev432-explore-v12-banner") && rm.includes("explore-self-service-v1.2/index.html"), "roadmap-data.js 缺少非侵入预览入口挂接");

  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("AIEV-432 / AIEV-429"), "CHANGELOG.md 应记录 AIEV-432 / AIEV-429 V1.2 增量同步");
});
