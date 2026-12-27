const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-281 双基线同步：整体 V1.4-R1 原型 P14-UI-01/04/05 集成三模式与关键守卫且保持 89 页骨架", () => {
  const rm = read("dist/aiev94-v1.4/roadmap-data.js");

  for (const token of [
    "p14ProjectPolicies:",
    "p14ModeAuditLog:",
    'id="p14-v26-mode-panel"',
    'id="p14-v26-history-table"',
    'id="p14-v26-preflight-banner"',
    'id="p14-v26-gate-banner"',
    "UNMANAGED",
    "COST_TRACKING_ONLY",
    "STRICT_BUDGET_CONTROL",
    "TRACKING_ACCOUNT",
    "FORMAL_BUDGET",
    "409 PROJECT_ARCHIVED",
    "422 BUDGET_ACCOUNT_REQUIRED",
    "422 BUDGET_BALANCE_EXHAUSTED",
    "409 ACTIVE_RESERVATIONS_EXIST",
    "403 MODE_DOWNGRADE_FORBIDDEN",
    "LEASED_OTHER",
    "../p14-v2.6/index.html",
    "../p14-v2.6/prd-v2.6-r2.html",
  ]) {
    assert.ok(rm.includes(token), `roadmap-data.js 缺少关键 V2.6-R2 同步标识：${token}`);
  }
});

test("AIEV-281 双基线同步：独立 P14 V2.6-R2 在线原型、PRD 与同步文档完整且零机构名称泄露", () => {
  const files = [
    "dist/p14-v2.6/index.html",
    "dist/p14-v2.6/prd-v2.6-r2.html",
    "docs/p14-aiev281-v2.6/P14-预算与成本-三种项目级管理模式-细化PRD-V2.6-R2.md",
    "docs/p14-aiev281-v2.6/主PRD-V1.4-R1-P14增量差异草案.md",
    "docs/p14-aiev281-v2.6/AIEV-281-P14-V2.6-R2双基线同步记录.md",
  ];

  for (const rel of files) {
    const text = read(rel);
    assert.ok(text.length > 1000, `${rel} 内容异常偏短`);
    assert.doesNotMatch(text, /北汽|baic/i, `${rel} 公开副本不得暴露机构名称`);
  }

  const prdHtml = read("dist/p14-v2.6/prd-v2.6-r2.html");
  for (let i = 1; i <= 22; i++) {
    const ac = `AC-V2-${String(i).padStart(2, "0")}`;
    assert.ok(prdHtml.includes(`<code>${ac}</code>`), `prd-v2.6-r2.html 缺少独立展开的 ${ac}`);
  }
  assert.ok(prdHtml.includes("zoomTriggerEl"), "prd-v2.6-r2.html 缺少 SVG 放大焦点回归逻辑");
  assert.ok(prdHtml.includes('href="./index.html"'), "prd-v2.6-r2.html 应指向同目录 ./index.html 原型");

  const diffDoc = read("docs/p14-aiev281-v2.6/主PRD-V1.4-R1-P14增量差异草案.md");
  for (const clause of ["P-DEC-02", "SW-05", "SW-07", "EX-17", "TRACKING_ACCOUNT", "409 PROJECT_ARCHIVED"]) {
    assert.ok(diffDoc.includes(clause), `主 PRD 增量差异草案缺少 ${clause}`);
  }

  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("AIEV-281") && changelog.includes("V2.6-R2"), "CHANGELOG.md 缺少 AIEV-281 V2.6-R2 记录");
});
