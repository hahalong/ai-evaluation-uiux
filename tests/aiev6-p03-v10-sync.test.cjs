const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

function parseCsvSimple(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(",");
  return {
    headers,
    rows: lines.slice(1).map((line) => {
      const cols = line.split(",");
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] ?? "";
      });
      return obj;
    }),
  };
}

test("AIEV-6｜P03 模型评测（V1.0）文档、CSV 真源、离线 HTML PRD 与高保真原型同步完整且洁净", () => {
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
  for (const rel of files) {
    const text = read(rel);
    assert.ok(text.length > 3000, `${rel} 内容异常偏短`);
    assert.doesNotMatch(text, forbidden, `${rel} 严禁包含人名或内部机构名`);
    assert.ok(!text.includes("&amp;amp;"), `${rel} 存在双重转义 &amp;amp;`);
    assert.ok(!text.includes("\\*\\*"), `${rel} 存在 Markdown 转义残留 \\*\\*`);
  }

  // 1. Validate CSV headers, counts, and 100% bidirectional symmetry
  const opsCsv = parseCsvSimple(read("docs/p03-v1.0/P03_V1.0_operations.csv"));
  const accCsv = parseCsvSimple(read("docs/p03-v1.0/P03_V1.0_acceptance.csv"));
  assert.equal(opsCsv.headers.length, 20, "operations.csv 必须严格 20 列");
  assert.equal(accCsv.headers.length, 21, "acceptance.csv 必须严格 21 列");
  assert.equal(opsCsv.rows.length, 18, "operations.csv 必须包含 18 项操作");
  assert.equal(accCsv.rows.length, 24, "acceptance.csv 必须包含 24 条验收");

  const opMap = new Map();
  for (const r of opsCsv.rows) {
    assert.ok(!r["错误与恢复"].includes("422/409") && !r["错误与恢复"].includes("409/422"), `${r["动作ID"]} 禁混写 422/409`);
    opMap.set(r["动作ID"], new Set(r["验收ID"].split("|").map((s) => s.trim()).filter(Boolean)));
  }
  const acMap = new Map();
  for (const r of accCsv.rows) {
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

  // 2. Validate Markdown PRD structure and zero ProseMirror bold traps
  const prdMd = read("docs/p03-v1.0/P03-模型评测-细化PRD-V1.0.md");
  assert.ok(!prdMd.toLowerCase().includes("<br"), "Markdown PRD 不得包含原始 <br> 标签");
  assert.doesNotMatch(prdMd, /(?:\*\*[`（“【《]|[`)）】”》]\*\*)/, "Markdown PRD 存在 ProseMirror 紧贴标点加粗风险");
  for (const kw of [
    "1.1 本模块主要解决什么问题",
    "1.2 在整个系统中的位置与跨模块关系",
    "1.3 核心设计简要介绍",
    "1.4 术语、代号与平台简称速查表",
    "SELF_HOSTED",
    "MANAGED_BLACKBOX",
    "ARTIFACT_BUNDLE_MANIFEST",
    "BUILD_DIGEST_REQUIRED",
    "VENDOR_EGRESS_DENIED",
    "SEALED_REFERENCE_FORBIDDEN",
    "UNBOUND_PARAMETER_OVERRIDE",
    "UPSTREAM_USAGE_UNAVAILABLE",
    "ISOLATION_BATCH_MISMATCH",
    "EX01",
    "EX09",
    "PL02",
    "OC01–OC06",
  ]) {
    assert.ok(prdMd.includes(kw), `Markdown PRD 缺少关键内容: ${kw}`);
  }

  // 3. Validate offline HTML PRD
  const prdHtml = read("dist/p03-v1.0/prd-v1.0.html");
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

  // 4. Validate interactive prototype markers
  const protoHtml = read("dist/p03-v1.0/index.html");
  assert.ok(protoHtml.includes('href="./prd-v1.0.html"'), "index.html 应链接至 ./prd-v1.0.html");
  for (const kw of [
    "clearTransientUi",
    "canViewJob",
    "validateExpectedVersion",
    "drillConsole",
    "BUILD_DIGEST_REQUIRED",
    "VENDOR_EGRESS_DENIED",
    "UNBOUND_PARAMETER_OVERRIDE",
    "UPSTREAM_USAGE_UNAVAILABLE",
    "ISOLATION_BATCH_MISMATCH",
    "SELF_APPROVAL_FORBIDDEN",
    "SUITE_PUBLISH_DENIED",
    "QUALITY_ERROR_NOT_RECOVERABLE",
  ]) {
    assert.ok(protoHtml.includes(kw), `index.html 原型缺少关键防呆或业务标识: ${kw}`);
  }
});
