const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-489：全资产结构化只读详情弹窗、U1~U4 隔离引用守卫与洁净度校验", () => {
  const css = read("dist/aiev94-v1.4/app.css");
  const js = read("dist/aiev94-v1.4/app.js");
  const changelog = read("CHANGELOG.md");

  // 1. Prototype CSS includes structured readonly asset detail & narrow viewport styles
  for (const sel of [
    ".asset-ro-stack",
    ".asset-ro-block",
    ".asset-ro-block-head",
    ".asset-ro-list",
    ".asset-ro-compliance",
    ".asset-ro-ref-btn",
    ".asset-ro-prose",
    "@media (max-width: 480px)",
  ]) {
    assert.ok(css.includes(sel), `dist/aiev94-v1.4/app.css 缺少样式规则：${sel}`);
  }

  // 2. Prototype JS implements 8-kind readonly projection, sanitization, U1-U4 guards & deep-link targeting
  for (const kw of [
    "ASSET_READONLY_HIDDEN_KEYS",
    "ASSET_READONLY_HIDDEN_SUFFIXES",
    "ASSET_READONLY_ROLES",
    "canAccessAssetCatalog",
    "isCaseSetSealed",
    "explicitAssetVersion",
    "findAssetByIdAndVersion",
    "openAssetAccessDeniedModal",
    "function sanitizeAssetReadonlyValue(",
    "function resolveAssetRefSummary(",
    "function buildAssetReadonlyProjection(",
    "function openAssetReadonlyDetailModal(",
    "data-metric-detail",
    "data-suite-detail",
    "data-template-detail",
    "data-executor-detail",
    "data-env-detail",
    "data-ro-nav-id",
    "data-ro-nav-ver",
    "cs-sealed-section",
    "asset-catalog-denied",
    "封存集不提供成员跳转",
    "未绑定专属执行环境",
    "未声明版本",
    "READONLY_DETAIL",
    "COUNT_ONLY_SEALED",
    "UNPUBLISHED_NON_OWNER",
    "PERMISSION_DENIED",
    "版本合规声明",
    "只读预览 · 敏感凭据与参考答案已按隔离规则剥离",
  ]) {
    assert.ok(js.includes(kw), `dist/aiev94-v1.4/app.js 缺少关键实现：${kw}`);
  }

  // 3. No inferred opsLeases[0] fallback in adapter/executor projection
  assert.ok(!js.includes("|| state.opsLeases[0]"), "执行器/适配器绑定环境不得回退推断 state.opsLeases[0]");

  // 4. Clean CHANGELOG (no org/person/IP leakage)
  assert.ok(changelog.includes("AIEV-489"), "CHANGELOG.md 应记录 AIEV-489 全资产只读详情同步");
  const topSection = changelog.split("\n## ")[0] + "\n## " + (changelog.split("\n## ")[1] || "");
  assert.doesNotMatch(topSection, /北汽|baic/i, "CHANGELOG.md 新增段不得暴露机构名称");
  assert.doesNotMatch(topSection, /龙海燕|姜都|孙鸿喆|田庆博|hahalong9/, "CHANGELOG.md 新增段不得包含个人姓名");
  assert.doesNotMatch(topSection, /120\.27\.205\.23/, "CHANGELOG.md 新增段不得暴露内网测试 IP");
});
