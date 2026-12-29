const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-338 / AIEV-163：P14-2 受控设备与独占环境资源池（V2.2-converged）图文 PRD、高保真 UI/UX 原型与基线文档完整且洁净", () => {
  const files = [
    "dist/p14-2-v2.2/prd-v2.2.html",
    "dist/p14-2-v2.2/index.html",
    "docs/p14-2-v2.2/P14-2-受控设备与独占环境资源池-细化PRD-V2.2.md",
    "docs/p14-2-v2.2/P14-2-操作映射与验收追溯矩阵-V2.2.md",
  ];

  for (const rel of files) {
    const text = read(rel);
    assert.ok(text.length > 5000, `${rel} 内容异常偏短`);
    assert.doesNotMatch(text, /北汽|baic/i, `${rel} 公开副本不得暴露机构名称`);
    assert.doesNotMatch(text, /姜都|王健|孙鸿喆/, `${rel} 不得包含个人分工姓名`);
  }

  const prdHtml = read("dist/p14-2-v2.2/prd-v2.2.html");
  assert.ok(prdHtml.includes('href="./index.html"'), "prd-v2.2.html 应指向同目录 ./index.html 高保真原型");
  assert.ok(prdHtml.includes("V2.2-converged"), "prd-v2.2.html 应标明 V2.2-converged");
  assert.ok(prdHtml.includes("仅 `T2`") || prdHtml.includes("仅 <code>T2</code>") || prdHtml.includes("仅 T2/T8 递增"), "prd-v2.2.html 应体现 D1.2 仅 T2/T8 递增 epoch");
  assert.ok(prdHtml.includes("LEASED_OTHER"), "prd-v2.2.html 应包含跨项目脱敏 LEASED_OTHER");
  assert.ok(prdHtml.includes("dispatch_fence_version"), "prd-v2.2.html 应包含 P02 A8-07 dispatch_fence_version");
  assert.ok(prdHtml.includes("browser_closed") && prdHtml.includes("session_cleared"), "prd-v2.2.html 应包含网页双侧清理字段");
  assert.ok(prdHtml.includes("cleanup_evidence_ids"), "prd-v2.2.html 应写全 op087 的 cleanup_evidence_ids");
  assert.ok(prdHtml.includes("ACKNOWLEDGED"), "prd-v2.2.html AC18 应保留 ACKNOWLEDGED 原告警态");
  assert.equal((prdHtml.match(/<svg\b/g) || []).length, 7, "prd-v2.2.html 应内嵌 7 张矢量 SVG（含资产/证据/执行链图与上下篇五泳道详细流程图）");
  for (const kw of ["PROJECT_PRIVATE", "SHARED_POOL", "PHYSICAL_BENCH", "BROWSER_SANDBOX", "SIMULATION_ENV", "SNAPSHOT_DATASTORE", "可选的平台兜底治理角色", "platform.reset", "platform.vacant", "Executor", "Adapter", "Connector"]) {
    assert.ok(prdHtml.includes(kw), `prd-v2.2.html 缺少 2026-12-29 增补要素 ${kw}`);
  }

  for (let i = 1; i <= 16; i++) {
    const op = `P142-ACT-${String(i).padStart(2, "0")}`;
    assert.ok(prdHtml.includes(`<code>${op}</code>`), `prd-v2.2.html 缺少操作项 ${op}`);
  }
  for (let i = 1; i <= 23; i++) {
    const ac = `P142-AC${String(i).padStart(2, "0")}`;
    assert.ok(prdHtml.includes(`<code>${ac}</code>`), `prd-v2.2.html 缺少独立展开的验收项 ${ac}`);
  }

  const protoHtml = read("dist/p14-2-v2.2/index.html");
  assert.ok(protoHtml.includes('href="./prd-v2.2.html"'), "index.html 应指向同目录 ./prd-v2.2.html 图文 PRD");
  assert.ok(protoHtml.includes("LEASED_OTHER"), "index.html 应展示跨项目 LEASED_OTHER 脱敏交互");
  assert.ok(protoHtml.includes("op108-clean") && protoHtml.includes("btnEarlyHandover"), "index.html 应包含 op108 独立核验与人工提前交权交互");
  assert.ok(protoHtml.includes("RESOURCE_CONFLICT") && protoHtml.includes("STALE_LEASE_SETTLEMENT") && protoHtml.includes("VERIFIER_GRANT_REQUIRED"), "index.html 应包含统一错误码 RESOURCE_CONFLICT、T6后迟到结算拒写 STALE_LEASE_SETTLEMENT 与显式核验授权门控");

  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("AIEV-338") && changelog.includes("p14-2-v2.2"), "CHANGELOG.md 缺少 AIEV-338 P14-2 V2.2 记录");
});
