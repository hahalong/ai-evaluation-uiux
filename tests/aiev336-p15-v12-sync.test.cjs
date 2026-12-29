const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-336 / AIEV-166 / AIEV-167：P15-1 & P15-2（4.30 底线版 V1.2-converged）图文 PRD、高保真 UI/UX 原型与冻结文档完整且洁净", () => {
  const files = [
    "dist/p15-v1.2/prd-v1.2.html",
    "dist/p15-v1.2/index.html",
    "docs/p15-v1.2/P15-1-P15-2-430底线版细化PRD-V1.2.md",
    "docs/p15-v1.2/P15-1-P15-2-操作映射与验收追溯矩阵-V1.2.md",
    "docs/p15-v1.2/P15-1-P15-2-UIUX交互规格与走查记录-V1.2.md",
  ];

  for (const rel of files) {
    const text = read(rel);
    assert.ok(text.length > 5000, `${rel} 内容异常偏短`);
    assert.doesNotMatch(text, /北汽|baic/i, `${rel} 公开副本不得暴露机构名称`);
    assert.doesNotMatch(text, /姜都|王健|孙鸿喆/, `${rel} 不得包含个人分工姓名`);
  }

  const prdHtml = read("dist/p15-v1.2/prd-v1.2.html");
  assert.ok(prdHtml.includes('href="./index.html"'), "prd-v1.2.html 应指向同目录 ./index.html 高保真原型");
  assert.ok(prdHtml.includes("已冻结（2026-12-29 龙海燕批准）"), "prd-v1.2.html 缺少 C-07/C-11/D-03 冻结标记");
  assert.ok(!prdHtml.includes('"request_id":'), "op044 封闭请求示例不得包含 request_id");
  assert.ok(prdHtml.includes("op049"), "灾备演练应包含 op049 旧代次领取拒绝");
  assert.ok(prdHtml.includes("budget:{account_id}:{usage_id}"), "预算去重键应使用 usage_id");
  assert.ok(prdHtml.includes("inbox:{consumer}:{event_id}"), "Inbox 冲突去重键应使用 consumer+event_id");
  assert.ok(prdHtml.includes("EVIDENCE_NOT_RELATED"), "prd-v1.2.html 应包含 op144 证据相关性 422 判定规则");
  assert.ok(!prdHtml.includes("&amp;amp;"), "prd-v1.2.html 不得包含重复转义 &amp;amp;");
  assert.equal((prdHtml.match(/<svg\b/g) || []).length, 6, "prd-v1.2.html 应内嵌 6 张高清矢量 SVG（含 3 张五泳道交互流程图）");

  for (let i = 1; i <= 18; i++) {
    const op = `P15-ACT-${String(i).padStart(2, "0")}`;
    assert.ok(prdHtml.includes(`<code>${op}</code>`), `prd-v1.2.html 缺少操作项 ${op}`);
  }
  for (const ac of [
    "F113-AC1", "F113-AC2", "F113-AC3",
    "F114-AC1", "F114-AC2", "F114-AC3",
    "F115-AC1", "F115-AC2", "F115-AC3",
    "F116-AC1", "F116-AC2", "F116-AC3",
    "P15-AC-PURGE-LOCK",
    "AC-R2-10a-denied", "AC-R2-10a-hold", "AC-R2-10a-strict", "AC-R2-10a-expired",
    "AC-FIX-A12a", "AC-R2-09a",
    "F117-AC1", "F117-AC2", "F117-AC3",
    "F121-AC1", "F121-AC2", "F121-AC3",
    "AC-R2-11a",
  ]) {
    assert.ok(prdHtml.includes(`<code>${ac}</code>`), `prd-v1.2.html 缺少独立展开的验收项 ${ac}`);
  }

  const protoHtml = read("dist/p15-v1.2/index.html");
  assert.ok(protoHtml.includes('href="./prd-v1.2.html"'), "index.html 应指向同目录 ./prd-v1.2.html 图文 PRD");
  assert.ok(protoHtml.includes("BUDGET_READ"), "index.html 应包含 BUDGET_READ 独立控制");
  assert.ok(protoHtml.includes("op107") && protoHtml.includes("op108"), "index.html 应分离 op107 核清与 op108 清理");
  assert.ok(protoHtml.includes("btnInitCancel") && protoHtml.includes("EVIDENCE_NOT_RELATED") && protoHtml.includes("INVALID_TIME_RANGE"), "index.html 应包含评测负责人取消起点、op144 相关性校验与 op048 UTC 时间校验");

  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("AIEV-336") && changelog.includes("p15-v1.2"), "CHANGELOG.md 缺少 AIEV-336 P15 V1.2 记录");
});
