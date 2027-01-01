const { test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-439 / AIEV-430 Wave 2 P0：原型模块、文档、主 PRD 差异、零 #hex 与契约对齐校验", () => {
  const files = [
    "dist/aiev94-v1.4/wave2-ux.css",
    "dist/aiev94-v1.4/wave2-ux.js",
    "dist/wave2-p0-changes.html",
    "docs/wave2-p0-ux/AIEV-439-Wave2-P0体验原型增量-交互规格与自查记录-V1.0.md",
    "docs/wave2-p0-ux/主PRD-V1.4-R1-AIEV-439-Wave2-P0增量差异草案.md",
  ];

  for (const rel of files) {
    const text = read(rel);
    assert.ok(text.length > 1500, `${rel} 内容异常偏短`);
    assert.doesNotMatch(text, /北汽|baic/i, `${rel} 公开副本不得暴露机构名称`);
    assert.doesNotMatch(text, /龙海燕|姜都|孙鸿喆|田庆博|王健|陶勇兵|hahalong9/, `${rel} 不得包含个人姓名`);
    assert.doesNotMatch(text, /120\.27\.205\.23/, `${rel} 不得暴露真实内网测试 IP`);
    assert.ok(!text.includes("\\*\\*"), `${rel} 不得包含残留转义 \\*\\*`);
    assert.ok(!text.includes("&amp;amp;"), `${rel} 不得包含重复转义 &amp;amp;`);
  }

  // 严格零 #hex 硬编码门禁（仅 wave2-ux.css 的 :root 允许定义色值令牌）
  const hexColorRe = /#[0-9a-fA-F]{3,8}\b/g;
  const jsSrc = read("dist/aiev94-v1.4/wave2-ux.js");
  assert.equal(jsSrc.match(hexColorRe), null, "wave2-ux.js 不得包含字面量 #hex 硬编码");
  const cssNoRoot = read("dist/aiev94-v1.4/wave2-ux.css").replace(/:root\s*\{[\s\S]*?\}/, "");
  assert.equal(cssNoRoot.match(hexColorRe), null, "wave2-ux.css 组件规则不得包含 #hex 硬编码");

  // 双入口 index.html 同步挂载校验
  for (const htmlRel of ["dist/aiev94-v1.4/index.html", "dist/index.html"]) {
    const html = read(htmlRel);
    assert.ok(html.includes("wave2-ux.css"), `${htmlRel} 须引入 wave2-ux.css`);
    assert.ok(html.includes("wave2-ux.js"), `${htmlRel} 须引入 wave2-ux.js`);
    assert.ok(
      html.indexOf("wave2-ux.js") < html.indexOf("explore-self-service.js"),
      `${htmlRel} 中 wave2-ux.js 须在 explore-self-service.js 之前加载`
    );
  }

  // AIEV-440 V1.1.1 契约与 QA-head Q-1~Q-5 关键锚点全覆盖校验
  for (const kw of [
    "generic_http",
    "external-http-executor/v2",
    "SHARED_SESSION",
    "EXCLUSIVE",
    "ENV_DRIFT",
    "drift_check",
    "execution_validity",
    "rendered_artifact",
    "trace_timeline",
    "raw_logs",
    "state_snapshots",
    "M24_STATE_MISMATCH",
    "FALSE_SUCCESS_CLAIM",
    "INDEPENDENT_STATE_UNOBSERVED",
    "q1-shared-readonly-banner",
    "ux01-inherit-toggle",
    "ux01-reverify-alert",
    "ux02-sha256-badge",
    "ux02-fallback-notice",
    "ux05-drift-diff-table",
    "ux05-btn-rerun-locked",
    "ux05-exclusive-queue-card",
    "ux06-delta-card",
    "ux06-four-tab-panel",
    "ux07-scenario-cards",
    "ux07-exec-binding-details",
    "ux07-precheck-errors",
    "ai-backfill-panel",
  ]) {
    assert.ok(jsSrc.includes(kw), `wave2-ux.js 缺少关键契约或锚点：${kw}`);
  }

  // 验证 explore-self-service.js 已按 AIEV-440 V1.1.1 将 external_http_runner 驱动对齐为 generic_http
  const ssJs = read("dist/aiev94-v1.4/explore-self-service.js");
  assert.ok(
    ssJs.includes('driver: "generic_http"'),
    "explore-self-service.js 须按 AIEV-440 V1.1.1 将 external_http_runner 驱动对齐为 generic_http"
  );

  // 验证纯前端流式 SHA-256 算法与 Node crypto 标准 FIPS 180-4 输出 100% 一致
  const sandbox = {
    window: {
      setTimeout,
      sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    },
    TextEncoder,
    Uint8Array,
    Uint32Array,
  };
  vm.createContext(sandbox);
  vm.runInContext(jsSrc, sandbox);
  const api = sandbox.window.AI_EVAL_WAVE2_UX;
  assert.ok(api && typeof api.sha256StringHex === "function", "应暴露 AI_EVAL_WAVE2_UX.sha256StringHex");
  for (const sample of ["", "abc", "pet-travel-agent-2.3.0-rc1.jar::binary-payload-test-2027"]) {
    const expected = crypto.createHash("sha256").update(sample, "utf8").digest("hex");
    assert.equal(api.sha256StringHex(sample), expected, `SHA-256 校验失配：${sample}`);
  }

  // 主 PRD 差异草案 4 条款与飞书主 PRD 只读声明校验
  const prdDiff = read("docs/wave2-p0-ux/主PRD-V1.4-R1-AIEV-439-Wave2-P0增量差异草案.md");
  for (const diffId of ["DIFF-439-01", "DIFF-439-02", "DIFF-439-03", "DIFF-439-04"]) {
    assert.ok(prdDiff.includes(diffId), `主 PRD 差异草案缺少条款 ${diffId}`);
  }
  assert.ok(prdDiff.includes("保持只读"), "主 PRD 差异草案须明确飞书主 PRD 保持只读");

  // CHANGELOG 同步记录校验
  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("AIEV-439"), "CHANGELOG.md 应记录 AIEV-439 Wave 2 P0 体验原型增量");
});
