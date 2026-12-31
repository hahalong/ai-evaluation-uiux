const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-464：AI 助手右侧推挤分栏、1024px 断点、左栏联动与拖拽调宽口径完整且洁净", () => {
  const html = read("dist/aiev94-v1.4/index.html");
  const css = read("dist/aiev94-v1.4/app.css");
  const js = read("dist/aiev94-v1.4/app.js");
  const changelog = read("CHANGELOG.md");

  assert.match(html, /id="btn-ai-toggle"[^>]*aria-expanded="false"[^>]*aria-controls="ai-sidebar"/);
  assert.match(html, /id="ai-sidebar-resizer"/);
  assert.match(html, /role="separator"/);
  assert.match(html, /aria-valuemin="320"/);
  assert.match(html, /aria-valuemax="480"/);
  assert.match(html, /aria-valuenow="360"/);

  assert.match(css, /width:\s*var\(--ai-sidebar-w,\s*360px\)/);
  assert.match(css, /@media\s*\(max-width:\s*1023px\)/);
  assert.doesNotMatch(css, /@media\s*\(max-width:\s*1120px\)/);
  assert.match(css, /\.ai-sidebar-resizer\s*\{/);

  for (const kw of [
    "AI_SIDEBAR_WIDTH_KEY",
    "AI_SIDEBAR_MIN = 320",
    "AI_SIDEBAR_MAX = 480",
    "AI_SIDEBAR_DEFAULT = 360",
    "AI_SIDEBAR_DESKTOP_MIN = 1024",
    "AI_MAIN_MIN_WIDTH = 560",
    "sidebarAiOverride",
    "applyAiSidebarLayout",
  ]) {
    assert.ok(js.includes(kw), `dist/aiev94-v1.4/app.js 缺少关键实现：${kw}`);
  }

  assert.ok(changelog.includes("AIEV-464"), "CHANGELOG.md 应记录 AIEV-464 原型对齐更新");
  const topSection = changelog.split("\n## ")[0];
  assert.doesNotMatch(topSection, /北汽|baic/i, "CHANGELOG.md 新增段不得暴露机构名称");
  assert.doesNotMatch(topSection, /龙海燕|姜都|孙鸿喆|田庆博|hahalong9/, "CHANGELOG.md 新增段不得包含个人姓名");
  assert.doesNotMatch(topSection, /120\.27\.205\.23/, "CHANGELOG.md 新增段不得暴露内网测试 IP");
});
