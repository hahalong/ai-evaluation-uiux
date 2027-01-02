const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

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
    "@media (max-width: 360px)",
  ]) {
    assert.ok(css.includes(sel), `dist/aiev94-v1.4/app.css 缺少样式规则：${sel}`);
  }

  // 2. Prototype JS implements 8-kind readonly projection, nested U1 seal & U4 mismatch guards
  for (const kw of [
    "ASSET_READONLY_HIDDEN_KEYS",
    "ASSET_READONLY_HIDDEN_SUFFIXES",
    "ASSET_READONLY_ROLES",
    "canAccessAssetCatalog",
    "function collectGovernanceSignals(",
    "function collectCaseSetSealSignals(",
    "isCaseSetSealed",
    "function openAssetVersionMismatchModal(",
    "explicitAssetVersion",
    "findAssetByIdAndVersion",
    "openAssetAccessDeniedModal",
    "cs-version-mismatch",
    "asset-version-mismatch",
    "caseSetVersionMismatch",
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

  // 3. No inferred opsLeases[0] fallback & no silent getCaseSet fallback on version mismatch
  assert.ok(!js.includes("|| state.opsLeases[0]"), "执行器/适配器绑定环境不得回退推断 state.opsLeases[0]");
  assert.ok(!js.includes("findAssetByIdAndVersion(state.caseSets, qAssetId, qAssetVer) || getCaseSet"), "用例集指定版本失配时不得静默回退至 getCaseSet");

  // 4. Unit-test nested member governance sealing logic extracted directly from app.js (U1 §3.2)
  const startIdx = js.indexOf("const isSealedGovTag =");
  const endIdx = js.indexOf("function openAssetVersionMismatchModal(");
  assert.ok(startIdx > 0 && endIdx > startIdx, "应能定位 U1 封存判定函数区间");
  const snippet = js.slice(startIdx, endIdx);
  const sandbox = {
    published: (c) => c.status === "已发布",
    state: { datasets: [{ id: "DS-SEALED", govTag: "留出（盲测约束并行）" }, { id: "DS-REG", govTag: "正式验收" }] },
  };
  vm.runInNewContext(`${snippet}; this.exports = { isCaseSetSealed, collectCaseSetSealSignals };`, sandbox);
  const { isCaseSetSealed } = sandbox.exports;

  assert.equal(isCaseSetSealed({ status: "已发布", govTag: "正式验收", members: [{ code: "C1" }] }), false, "普通已发布用例集不应误封存");
  assert.equal(
    isCaseSetSealed({ status: "已发布", govTag: "正式验收", members: [{ code: "C1", sample_binding: { governance: { primary_label: "HOLDOUT" } } }, { code: "C2" }] }),
    true,
    "仅单条成员命中 sample_binding.governance.primary_label=HOLDOUT 必须整集封存"
  );
  assert.equal(
    isCaseSetSealed({ status: "已发布", govTag: "正式验收", members: [{ code: "C1", sample_binding: { metadata: { label: "BLIND" } } }] }),
    true,
    "成员 sample_binding.metadata 命中 BLIND 必须整集封存"
  );
  assert.equal(
    isCaseSetSealed({ status: "已发布", govTag: "正式验收", members: [{ code: "C1", sample_binding: { usage_purposes: ["QUALIFICATION_HOLDOUT"] } }] }),
    true,
    "成员 usage_purposes 含 QUALIFICATION_HOLDOUT 必须整集封存"
  );
  assert.equal(
    isCaseSetSealed({ status: "已发布", govTag: "正式验收", members: [{ code: "C1", sample_binding: { governance_conflict: true } }] }),
    true,
    "成员存在 governance_conflict 必须整集 fail-closed 封存"
  );
  assert.equal(
    isCaseSetSealed({ status: "已发布", govTag: "正式验收", members: [{ code: "C1", sample_binding: { dataset_id: "DS-SEALED" } }] }),
    true,
    "成员 sample_binding.dataset_id 指向封存数据集必须整集封存"
  );

  // 5. Clean CHANGELOG (no org/person/IP leakage)
  assert.ok(changelog.includes("AIEV-489"), "CHANGELOG.md 应记录 AIEV-489 全资产只读详情同步");
  const topSection = changelog.split("\n## ")[0] + "\n## " + (changelog.split("\n## ")[1] || "");
  assert.doesNotMatch(topSection, /北汽|baic/i, "CHANGELOG.md 新增段不得暴露机构名称");
  assert.doesNotMatch(topSection, /龙海燕|姜都|孙鸿喆|田庆博|hahalong9/, "CHANGELOG.md 新增段不得包含个人姓名");
  assert.doesNotMatch(topSection, /120\.27\.205\.23/, "CHANGELOG.md 新增段不得暴露内网测试 IP");
});
