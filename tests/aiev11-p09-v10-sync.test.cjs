const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cur);
      cur = "";
    } else if (ch === "\n") {
      row.push(cur.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.length || row.length) {
    row.push(cur.replace(/\r$/, ""));
    rows.push(row);
  }
  return rows.filter((r) => r.length > 1 || (r.length === 1 && r[0].trim() !== ""));
}

test("AIEV-11：P09 实验对比（V1.0）全量交付物洁净度、单源 CSV 对称性、6 张矢量 SVG 与高保真原型契约校验", () => {
  const files = [
    "docs/p09-v1.0/P09_V1.0_operations.csv",
    "docs/p09-v1.0/P09_V1.0_acceptance.csv",
    "docs/p09-v1.0/P09-实验对比-细化PRD-V1.0.md",
    "docs/p09-v1.0/P09-操作映射与验收追溯矩阵-V1.0.md",
    "docs/p09-v1.0/P09-UIUX交互规格与真实Chrome走查记录-V1.0.md",
    "dist/p09-v1.0/prd-v1.0.html",
    "dist/p09-v1.0/index.html",
  ];

  const forbidden = /龙海燕|王健|姜都|陶勇兵|田庆博|孙鸿喆|北汽|baic/i;
  for (const rel of files) {
    const txt = read(rel);
    assert.ok(txt.length > 3000, `${rel} 内容异常偏短`);
    assert.doesNotMatch(txt, forbidden, `${rel} 不得包含个人姓名或内部机构名`);
    assert.ok(!txt.includes("<br/>") && !txt.includes("<br />"), `${rel} 不得残留字面 <br/>`);
    assert.ok(!txt.includes("&amp;amp;"), `${rel} 不得包含双重转义 &amp;amp;`);
  }

  // 1. Verify exact CSV schemas & 100% bidirectional symmetry
  const opsRows = parseCsv(read("docs/p09-v1.0/P09_V1.0_operations.csv"));
  const accRows = parseCsv(read("docs/p09-v1.0/P09_V1.0_acceptance.csv"));
  assert.equal(opsRows[0].length, 20, "operations.csv 必须严格 20 列");
  assert.equal(accRows[0].length, 21, "acceptance.csv 必须严格 21 列");
  assert.equal(opsRows.length - 1, 16, "operations.csv 必须包含 16 项操作");
  assert.equal(accRows.length - 1, 24, "acceptance.csv 必须包含 24 条验收");

  const opToAc = new Map();
  const acToOp = new Map();
  for (const r of opsRows.slice(1)) {
    const id = r[0].trim();
    const acs = r[19].split(",").map((s) => s.trim()).filter(Boolean);
    assert.ok(acs.length > 0, `${id} 必须关联至少一条验收`);
    opToAc.set(id, new Set(acs));
  }
  for (const r of accRows.slice(1)) {
    const id = r[0].trim();
    const ops = r[8].split(",").map((s) => s.trim()).filter(Boolean);
    assert.ok(ops.length > 0, `${id} 必须关联至少一个动作`);
    acToOp.set(id, new Set(ops));
  }
  for (const [opId, acSet] of opToAc) {
    for (const acId of acSet) {
      assert.ok(acToOp.has(acId), `${opId} 引用了不存在的 ${acId}`);
      assert.ok(acToOp.get(acId).has(opId), `双向不对称：${opId} -> ${acId}，但反向缺失`);
    }
  }
  for (const [acId, opSet] of acToOp) {
    for (const opId of opSet) {
      assert.ok(opToAc.has(opId), `${acId} 引用了不存在的 ${opId}`);
      assert.ok(opToAc.get(opId).has(acId), `双向不对称：${acId} -> ${opId}，但反向缺失`);
    }
  }

  // 2. Verify PRD Markdown hygiene (no ProseMirror ** hazards)
  const prdMd = read("docs/p09-v1.0/P09-实验对比-细化PRD-V1.0.md");
  assert.doesNotMatch(prdMd, /\*\*`|`\*\*|\*\*[“「《（]|[”」》）]\*\*/, "PRD MD 不得出现紧贴反引号或中文标点的 **");

  // 3. Verify Offline HTML PRD completeness
  const prdHtml = read("dist/p09-v1.0/prd-v1.0.html");
  assert.ok(prdHtml.includes('href="./index.html"'), "prd-v1.0.html 应链接到 ./index.html");
  assert.equal((prdHtml.match(/<svg\b/g) || []).length, 6, "prd-v1.0.html 必须内嵌 6 张矢量 SVG");
  assert.ok(prdHtml.includes("min-width:280px"), "prd-v1.0.html #opTable 接口列必须设 min-width:280px");
  for (const kw of [
    "snapshot_id", "manifest_id", "COMPARABLE", "PARTIAL", "INCOMPARABLE",
    "declared_variable", "controlled_variables", "pair_key_schema", "independent_unit",
    "slice_definition_hash", "missing_pair_policy", "baseline_spec", "effective_from",
    "MANAGED_BLACKBOX", "ARTIFACT_BUNDLE_MANIFEST", "RepoDigests", "cost_per_1k_calls",
    "op036", "op120", "op095", "op037", "RG01", "FORCE RLS", "CAPABILITY_UNAVAILABLE",
    "底层可能存在供应商静默变更，不可直接等同可复现回归",
    "SELF_HOSTED（多容器制品清单锁版 · 未源码重建）",
  ]) {
    assert.ok(prdHtml.includes(kw), `prd-v1.0.html 缺少关键要素：${kw}`);
  }
  for (let i = 1; i <= 16; i++) {
    const id = `P09-ACT-${String(i).padStart(2, "0")}`;
    assert.ok(prdHtml.includes(`<code>${id}</code>`), `prd-v1.0.html 缺少 ${id}`);
  }
  for (let i = 1; i <= 24; i++) {
    const id = `P09-AC${String(i).padStart(2, "0")}`;
    assert.ok(prdHtml.includes(`<code>${id}</code>`), `prd-v1.0.html 缺少 ${id}`);
  }

  // 4. Verify Interactive Prototype completeness
  const protoHtml = read("dist/p09-v1.0/index.html");
  assert.ok(protoHtml.includes('href="./prd-v1.0.html"'), "index.html 应链接到 ./prd-v1.0.html");
  for (const kw of [
    "clearTransientUi", "validateExpectedVersion", "canViewJob",
    "drillConsole", "MANAGED_BLACKBOX", "ARTIFACT_BUNDLE_MANIFEST",
    "RepoDigests", "cost_per_1k_calls", "effective_from",
    "BATCH_ID_MISMATCH", "BASELINE_ABSOLUTE_GATE_FAILED",
    "SELF_APPROVAL_FORBIDDEN", "ADMIN_IMPLICIT_APPROVAL_FORBIDDEN",
    "CAPABILITY_UNAVAILABLE",
  ]) {
    assert.ok(protoHtml.includes(kw), `index.html 缺少核心交互或防呆标识：${kw}`);
  }
});
