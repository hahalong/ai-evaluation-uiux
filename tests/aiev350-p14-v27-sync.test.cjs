const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-353 / AIEV-350 / AIEV-254：P14-1 预算与成本（V2.7-R5 · 闭环 R3 全部 14 项缺陷并对齐 TD-V2.0）整体导航与独立基线完整且洁净", () => {
  const files = [
    "dist/p14-v2.7/prd-v2.7-r2.html",
    "dist/p14-v2.7/prd-v2.7-r3.html",
    "dist/p14-v2.7/prd-v2.7-r5.html",
    "dist/p14-v2.7/index.html",
    "docs/p14-v2.7/P14-1-预算与成本管理-细化PRD-V2.7-R2.md",
    "docs/p14-v2.7/P14-1-预算与成本管理-细化PRD-V2.7-R3.md",
    "docs/p14-v2.7/P14-1-预算与成本管理-细化PRD-V2.7-R5.md",
    "docs/p14-v2.7/P14-1-高保真UIUX规格与走查记录-V2.7-R2.md",
    "docs/p14-v2.7/P14-1-高保真UIUX规格与走查记录-V2.7-R3.md",
    "docs/p14-v2.7/P14-1-高保真UIUX规格与走查记录-V2.7-R5.md",
    "docs/p14-v2.7/P14-1_V2.7-R2_operations.csv",
    "docs/p14-v2.7/P14-1_V2.7-R2_acceptance.csv",
    "docs/p14-v2.7/P14-1_V2.7-R5_operations.csv",
    "docs/p14-v2.7/P14-1_V2.7-R5_acceptance.csv",
    "docs/p14-v2.7/主PRD-V1.4-R1-P14-1-V2.7-R2增量差异清单.md",
    "docs/p14-v2.7/主PRD-V1.4-R1-P14-1-V2.7-R5增量差异清单.md",
    "docs/p14-v2.7/AIEV-350-P14-1-V2.7-R2双基线同步与追溯记录.md",
    "docs/p14-v2.7/AIEV-350-P14-1-V2.7-R5双基线同步与追溯记录.md",
    "docs/p14-v2.7/walkthrough_report_v27_r5.json",
  ];

  for (const rel of files) {
    const text = read(rel);
    assert.ok(text.length > 400, `${rel} 内容异常偏短`);
    assert.doesNotMatch(text, /北汽|baic/i, `${rel} 公开副本不得暴露机构名称`);
    assert.doesNotMatch(text, /龙海燕|姜都|孙鸿喆|田庆博|hahalong9/, `${rel} 不得包含个人姓名`);
    assert.doesNotMatch(text, /\\\*\\\*|&amp;amp;|&lt;br\/?&gt;/, `${rel} 不得包含转义污染`);
  }

  const prdHtml = read("dist/p14-v2.7/prd-v2.7-r5.html");
  assert.ok(prdHtml.includes('href="./index.html"'), "prd-v2.7-r5.html 应双向链接至 ./index.html");
  assert.equal((prdHtml.match(/<svg\b/g) || []).length, 5, "prd-v2.7-r5.html 应内嵌 5 张矢量 SVG");
  assert.ok(!prdHtml.includes("|---|"), "prd-v2.7-r5.html 不得残留原始 Markdown 表格分隔符");
  assert.ok(!prdHtml.includes("PARTIAL_FAILED"), "prd-v2.7-r5.html 不得残留不可达状态 PARTIAL_FAILED");
  assert.ok(prdHtml.includes("术语、公式代号与平台简称速查表") && prdHtml.includes("46 条"), "prd-v2.7-r5.html 应包含 46 条术语速查表");
  assert.ok(prdHtml.includes("A = L - C - P - R") && prdHtml.includes("核定预算总额"), "prd-v2.7-r5.html 应解释唯一可用额公式各代号");
  for (let i = 1; i <= 20; i++) {
    const op = `P14-ACT-${String(i).padStart(2, "0")}`;
    assert.ok(prdHtml.includes(op), `prd-v2.7-r5.html 缺少操作项 ${op}`);
  }
  for (let i = 1; i <= 28; i++) {
    const ac = `AC-V2-${String(i).padStart(2, "0")}`;
    assert.ok(prdHtml.includes(ac), `prd-v2.7-r5.html 缺少验收项 ${ac}`);
  }
  for (const kw of [
    "DEC-P14-04",
    "PENDING_EFFECTIVE",
    "dispatch.usage_entry",
    "reprice_job_snapshot",
    "999,999,999,999.99",
    "AMOUNT_RANGE",
    "JOB_IN_PROGRESS",
    "REPLAY_IN_PROGRESS",
    "REPLAY_REASON_REQUIRED",
    "TASK_CANCELLED",
    "PARTIAL_UNRESOLVED",
    "PROVIDER_FALLBACK",
    "PRICE_METADATA_MISSING",
    "meter_exclusion",
    "release_seq",
    "P15-AC-PURGE-LOCK",
    "MODE_DOWNGRADE_FORBIDDEN",
    "PERMISSION_DENIED",
    "TD-V2.0",
    "TD-V2.1",
  ]) {
    assert.ok(prdHtml.includes(kw), `prd-v2.7-r5.html 缺少关键要素：${kw}`);
  }

  const protoHtml = read("dist/p14-v2.7/index.html");
  assert.ok(protoHtml.includes('href="./prd-v2.7-r5.html"'), "index.html 应双向链接至 ./prd-v2.7-r5.html");
  assert.ok(!protoHtml.includes("AUDITOR"), "原型不得包含已延期的独立 AUDITOR 角色");
  assert.ok(!protoHtml.includes("PARTIAL_FAILED"), "原型不得残留不可达状态 PARTIAL_FAILED");
  assert.ok(protoHtml.includes("总额") && protoHtml.includes("已确认") && protoHtml.includes("可用"), "index.html 应补充中文金额标注");
  for (const kw of [
    "validateExpectedVersion",
    "clearTransientUi",
    "canViewReceipt",
    "canOperateRun",
    "canOperateJob",
    "getScopedJobView",
    "restoreFocusAfterRender",
    "simReleaseHold20Clear",
    "recordCrossingIfNeeded",
    "guardWriteAction",
    "parseExactDecimal",
    "parseStrictDateOrUtc",
    "roundHalfEvenCents",
    "isRefThresholdReached",
    "parseCsv",
    "RECONCILING",
    "REPRICING",
    "PARTIAL_UNRESOLVED",
    "REPLAY_QUEUED",
    "REPLAY_IN_PROGRESS",
    "TASK_CANCELLED",
    "PROVIDER_FALLBACK",
    "PRICE_METADATA_MISSING",
    "PENDING_EFFECTIVE",
    "modalTriggerId",
    "pricing",
  ]) {
    assert.ok(protoHtml.includes(kw), `index.html 缺少关键状态机/防呆实现：${kw}`);
  }

  const opsCsv = read("docs/p14-v2.7/P14-1_V2.7-R5_operations.csv");
  assert.ok(opsCsv.includes("不强制 X-Project-Id") && opsCsv.includes("P14-ACT-20"), "V2.7-R5 operations.csv 应包含 P14-ACT-20 与全局定价作用域");

  const rm = read("dist/aiev94-v1.4/roadmap-data.js");
  for (const token of [
    'id="p14-v27-upgrade-banner"',
    'id="p14-v27-pricing-banner"',
    "/p14-v2.7/index.html",
    "/p14-v2.7/prd-v2.7-r5.html",
  ]) {
    assert.ok(rm.includes(token), `roadmap-data.js 缺少 V2.7-R5 导航同步标识：${token}`);
  }

  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("AIEV-353") && changelog.includes("V2.7-R5"), "CHANGELOG.md 缺少 AIEV-353 V2.7-R5 记录");
});
