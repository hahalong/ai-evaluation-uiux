const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

function parseCsvStrict(text, expectedCols, label) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(",");
  assert.equal(headers.length, expectedCols, `${label} 表头必须严格 ${expectedCols} 列`);
  return {
    headers,
    rows: lines.slice(1).map((line, i) => {
      const cols = line.split(",");
      assert.equal(cols.length, expectedCols, `${label} 第 ${i + 2} 行列数(${cols.length})必须等于表头(${expectedCols})`);
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] ?? "";
      });
      return obj;
    }),
  };
}

test("AIEV-6｜P03 模型评测（V1.1）文档、CSV 真源、离线 HTML PRD 与高保真原型同步完整且洁净", () => {
  const files = [
    "docs/p03-v1.0/P03_V1.0_operations.csv",
    "docs/p03-v1.0/P03_V1.0_acceptance.csv",
    "docs/p03-v1.0/P03-模型评测-细化PRD-V1.0.md",
    "docs/p03-v1.0/P03-操作映射与验收追溯矩阵-V1.0.md",
    "docs/p03-v1.0/P03-UIUX交互规格与真实Chrome走查记录-V1.0.md",
    "dist/p03-v1.0/prd-v1.0.html",
    "dist/p03-v1.0/index.html",
  ];

  const forbidden = /(龙海燕|王健|姜都|陶勇兵|田庆博|孙鸿喆|张三|李四|王五|赵六|北汽|baic)/i;
  const deprecatedCodes = /\b(MODEL_TECH|DEVICE_OPS|BUSINESS_OWNER|VIEWER|op012-ext|ISOLATION_BATCH_MISMATCH|OBJECT_VERSION_DISABLED)\b/;

  for (const rel of files) {
    const text = read(rel);
    assert.ok(text.length > 3000, `${rel} 内容异常偏短`);
    assert.doesNotMatch(text, forbidden, `${rel} 严禁包含人名或内部机构名`);
    assert.doesNotMatch(text, deprecatedCodes, `${rel} 严禁残留非现网角色编码或已废弃合同代号`);
    assert.ok(!text.includes("冻结事件套件"), `${rel} 严禁出现不当用语「冻结事件套件」`);
    assert.ok(!text.includes("&amp;amp;"), `${rel} 存在双重转义 &amp;amp;`);
    assert.ok(!text.includes("\\*\\*"), `${rel} 存在 Markdown 转义残留 \\*\\*`);
  }

  // 1. Validate CSV headers, per-row exact column counts, valid priority, and 100% bidirectional symmetry
  const opsCsv = parseCsvStrict(read("docs/p03-v1.0/P03_V1.0_operations.csv"), 20, "operations.csv");
  const accCsv = parseCsvStrict(read("docs/p03-v1.0/P03_V1.0_acceptance.csv"), 21, "acceptance.csv");
  assert.equal(opsCsv.rows.length, 18, "operations.csv 必须包含 18 项操作");
  assert.equal(accCsv.rows.length, 24, "acceptance.csv 必须包含 24 条验收");

  const opMap = new Map();
  for (const r of opsCsv.rows) {
    assert.ok(!r["错误与恢复"].includes("422/409") && !r["错误与恢复"].includes("409/422"), `${r["动作ID"]} 禁混写 422/409`);
    opMap.set(r["动作ID"], new Set(r["验收ID"].split("|").map((s) => s.trim()).filter(Boolean)));
  }
  const acMap = new Map();
  for (const r of accCsv.rows) {
    assert.ok(["P0", "P1", "P2"].includes(r["优先级"]), `${r["验收ID"]} 优先级非法: ${r["优先级"]}`);
    acMap.set(r["验收ID"], new Set(r["动作ID"].split("|").map((s) => s.trim()).filter(Boolean)));
  }
  for (const [opId, acSet] of opMap.entries()) {
    for (const acId of acSet) {
      assert.ok(acMap.has(acId), `悬空验收 ID ${acId} 出现在 ${opId}`);
      assert.ok(acMap.get(acId).has(opId), `不对称映射: ${opId} -> ${acId}`);
    }
  }
  for (const [acId, opSet] of acMap.entries()) {
    for (const opId of opSet) {
      assert.ok(opMap.has(opId), `悬空动作 ID ${opId} 出现在 ${acId}`);
      assert.ok(opMap.get(opId).has(acId), `不对称映射: ${acId} -> ${opId}`);
    }
  }

  // 2. Validate Markdown PRD structure, zero ProseMirror traps, zero bold-bracket typos, and V1.1 contract alignment
  const prdMd = read("docs/p03-v1.0/P03-模型评测-细化PRD-V1.0.md");
  assert.ok(!prdMd.toLowerCase().includes("<br"), "Markdown PRD 不得包含原始 <br> 标签");
  assert.doesNotMatch(prdMd, /(?:\*\*[`（“【《]|[`)）】”》]\*\*)/, "Markdown PRD 存在 ProseMirror 紧贴标点加粗风险");
  assert.doesNotMatch(prdMd, /\*\*[^*\n]*[（(][^*\n）)]*\*\*/, "Markdown PRD 存在括号被 ** 截断排版错误");
  for (const kw of [
    "V1.1",
    "1.1 本模块主要解决什么问题",
    "1.2 在整个系统中的位置与跨模块关系",
    "1.3 核心设计简要介绍",
    "1.4 术语、代号与平台简称速查表",
    "hosting_tier",
    "SELF_HOSTED",
    "MANAGED_BLACKBOX",
    "blackbox_declaration",
    "dependencies.build_sha256",
    "BLACKBOX_BUILD_DIGEST_FORBIDDEN",
    "BUILD_DIGEST_REQUIRED",
    "VENDOR_EGRESS_DENIED",
    "SEALED_REFERENCE_FORBIDDEN",
    "UNBOUND_PARAMETER_OVERRIDE",
    "UPSTREAM_USAGE_UNAVAILABLE",
    "UNPRICED",
    "op180",
    "RETIRED",
    "OBJECT_VERSION_RETIRED",
    "INDEPENDENCE_REQUIRED",
    "op024",
    "EVIDENCE_NOT_RELATED",
    "DeviceMeasurement",
    "/api/v1/asset-versions/{id}/fixture-validations",
    "AssetPayload_suite",
    "op033",
    "op036",
    "op120",
    "op034",
    "registry.object_version_availability",
    "registry.validation",
    "workflow.runtime_checkpoint",
    "reference.item",
    "results.snapshot",
    "EX01",
    "EX09",
    "PL02",
    "OC01–OC06",
  ]) {
    assert.ok(prdMd.includes(kw), `Markdown PRD 缺少关键内容: ${kw}`);
  }

  // 3. Validate offline HTML PRD
  const prdHtml = read("dist/p03-v1.0/prd-v1.0.html");
  assert.ok(prdHtml.includes("V1.1"), "prd-v1.0.html 应标注 V1.1");
  assert.ok(!prdHtml.toLowerCase().includes("&lt;br"), "prd-v1.0.html 不得露出转义字面 <br>");
  assert.ok(prdHtml.includes('href="./index.html"'), "prd-v1.0.html 应链接至 ./index.html");
  assert.equal((prdHtml.match(/<svg\b/g) || []).length, 6, "prd-v1.0.html 应内嵌 6 张高清矢量 SVG");
  assert.ok(prdHtml.includes("min-width:280px"), "prd-v1.0.html 附录表路径列应设 min-width:280px");
  for (let i = 1; i <= 18; i++) {
    const op = `P03-ACT-${String(i).padStart(2, "0")}`;
    assert.ok(prdHtml.includes(`<code>${op}</code>`), `prd-v1.0.html 缺少操作项 ${op}`);
  }
  for (let i = 1; i <= 24; i++) {
    const ac = `P03-AC${String(i).padStart(2, "0")}`;
    assert.ok(prdHtml.includes(`<code>${ac}</code>`), `prd-v1.0.html 缺少验收项 ${ac}`);
  }

  // 4. Validate interactive prototype markers & ZERO demo buttons on main UI HTML
  const protoHtml = read("dist/p03-v1.0/index.html");
  assert.ok(protoHtml.includes("V1.1"), "index.html 原型应标注 V1.1");
  assert.ok(protoHtml.includes('href="./prd-v1.0.html"'), "index.html 应链接至 ./prd-v1.0.html");

  // Strip <details id="drillConsole">...</details> and <script>...</script> to verify main UI buttons
  const mainUiHtml = protoHtml
    .replace(/<details[^>]*id="drillConsole"[\s\S]*?<\/details>/g, "")
    .replace(/<script[\s\S]*?<\/script>/g, "");
  const mainButtons = [...mainUiHtml.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((m) =>
    m[1].replace(/<[^>]+>/g, "").trim()
  );
  for (const label of mainButtons) {
    assert.doesNotMatch(label, /尝试|注入|\(4\d\d\)/, `主屏发现禁止的演示按钮文案: ${label}`);
  }

  for (const kw of [
    "clearTransientUi",
    "canViewJob",
    "validateExpectedVersion",
    "drillConsole",
    "hosting_tier",
    "blackbox_declaration",
    "build_sha256",
    "BLACKBOX_BUILD_DIGEST_FORBIDDEN",
    "BUILD_DIGEST_REQUIRED",
    "VENDOR_EGRESS_DENIED",
    "UNBOUND_PARAMETER_OVERRIDE",
    "UPSTREAM_USAGE_UNAVAILABLE",
    "EVIDENCE_NOT_RELATED",
    "OBJECT_VERSION_RETIRED",
    "INDEPENDENCE_REQUIRED",
    "SUITE_ALREADY_PUBLISHED",
    "SNAPSHOT_SCORING_INCOMPLETE",
    "QUALITY_ERROR_NOT_RECOVERABLE",
    "IDENTICAL_BASELINE_AND_CANDIDATE",
    "OFFLINE_CANNOT_SUBSTITUTE_DEVICE",
    "BENCH_CANNOT_SUBSTITUTE_REAL_DEVICE",
    "RUN_CANCEL_IN_PROGRESS_OR_UNKNOWN",
    "APPROVED_EGRESS_REFS",
    "f030RunSelect",
    "cmpModeReadonly",
    "openReconcileConflictModal",
    "f030SseEmpty",
    "BASELINE_REQUIRED_FOR_QUANT_COMPARE",
    "CROSS_PROJECT_DATASET_FORBIDDEN",
    "drillRunPendingShards",
    "replaceState",
  ]) {
    assert.ok(protoHtml.includes(kw), `index.html 原型缺少关键防呆或业务标识: ${kw}`);
  }

  // 5. Validate Dual-Baseline Sync artifacts (Master PRD diff A1~A7 + Traceability + Overall UI/UX 6-page banners)
  const diffDoc = read("docs/p03-v1.0/主PRD-V1.4-R1-P03-V1.1增量差异清单.md");
  const traceDoc = read("docs/p03-v1.0/AIEV-6-P03-V1.1双基线同步与追溯记录.md");
  for (const [label, doc] of [["主PRD差异清单", diffDoc], ["双基线追溯记录", traceDoc]]) {
    assert.doesNotMatch(doc, forbidden, `${label} 严禁包含人名或内部机构名`);
    assert.doesNotMatch(doc, deprecatedCodes, `${label} 严禁残留非现网角色编码或已废弃合同代号`);
    assert.ok(!doc.includes("\\*\\*"), `${label} 存在 Markdown 转义残留 \\*\\*`);
    assert.doesNotMatch(doc, /(?:\*\*[`（“【《]|[`)）】”》]\*\*)/, `${label} 存在 ProseMirror 紧贴标点加粗风险`);
  }
  for (let i = 1; i <= 7; i++) {
    assert.ok(diffDoc.includes(`DIFF-P03-0${i}`), `主PRD差异清单缺少 DIFF-P03-0${i}`);
  }
  for (const b of ["`B1`", "`B2`", "`B3`", "`B4`", "P2-R3-01", "P2-R3-04"]) {
    assert.ok(traceDoc.includes(b), `双基线追溯记录缺少 ${b}`);
  }
  const roadmapJs = read("dist/aiev94-v1.4/roadmap-data.js");
  for (const bannerId of [
    "p03-v11-overview-banner",
    "p03-v11-onboarding-banner",
    "p03-v11-suite-banner",
    "p03-v11-quant-banner",
    "p03-v11-edge-banner",
    "p03-v11-handoff-banner",
    "P03_ROLE_MAP",
    'p03ProtoHref("f029")',
    'p03ProtoHref("f031")',
    'p03ProtoHref("f030")',
    'p03ProtoHref("f033")',
    'p03PrdHref(',
    "/p03-v1.0/prd-v1.0.html",
  ]) {
    assert.ok(roadmapJs.includes(bannerId), `dist/aiev94-v1.4/roadmap-data.js 缺少双基线同步挂载项: ${bannerId}`);
  }
  // R4-01~04 & R5 context propagation / Fail-Closed sync assertions
  assert.ok(protoHtml.includes("applyContextFromUrl") && protoHtml.includes("syncUrlContext"), "P03 原型缺少跨页身份/项目解析与刷新保持");
  assert.ok(protoHtml.includes('id="topPrdLink"') && protoHtml.includes("addEventListener('popstate', syncFromHash)"), "P03 原型缺少顶部 PRD 链接同步或 popstate 回写防复活守卫");
  assert.ok(prdHtml.includes("URLSearchParams(window.location.search"), "P03 图文 PRD 缺少返回原型链接的角色/项目透传或 Fail-Closed 收口");
  const appJs = read("dist/aiev94-v1.4/app.js");
  assert.ok(appJs.includes('parts[0] === "models"'), "dist/aiev94-v1.4/app.js 缺少 #/models 路由别名");
  for (const kw of ["F-09 / F-27 / F-28", "FR-P03-02 / FR-P03-07", "F-27 → FR-P03-03 → AC-17", "F-28 → FR-P03-04 → AC-18", "F-29 → FR-P03-05 → AC-19", "rev 3", "rev 5"]) {
    assert.ok(diffDoc.includes(kw), `主PRD差异清单缺少 R4-04 精确追溯项: ${kw}`);
  }
});
