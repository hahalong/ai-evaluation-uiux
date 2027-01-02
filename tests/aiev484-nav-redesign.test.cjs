const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-484：6大一级手风琴导航、独立评测对象、方案2微调版专属Icon与3段式顶栏规格完整且洁净", () => {
  const html = read("dist/aiev94-v1.4/index.html");
  const rootHtml = read("dist/index.html");
  const css = read("dist/aiev94-v1.4/app.css");
  const js = read("dist/aiev94-v1.4/app.js");
  const changelog = read("CHANGELOG.md");

  // 1. 3-segment topbar & bottom collapse & rail flyout in both HTML entries
  for (const doc of [html, rootHtml]) {
    assert.match(doc, /id="btn-project-switcher"/);
    assert.match(doc, /id="project-menu"/);
    assert.match(doc, /class="topbar-tools"/);
    assert.match(doc, /id="btn-user-menu"/);
    assert.match(doc, /id="user-menu-popover"/);
    assert.match(doc, /id="btn-sidebar-collapse"/);
    assert.match(doc, /id="nav-rail-flyout"/);
  }

  // 2. Scheme 2 tuned palette (neutral cool gray + 6 semantic active themes, admin champagne gold A)
  assert.match(css, /\[data-nav-theme="overview"\]\s*\{\s*--nav-badge-bg:\s*#e0f2fe;\s*--nav-accent:\s*#0284c7;\s*--nav-row-bg:\s*#f0f9ff;/);
  assert.match(css, /\[data-nav-theme="objects"\]\s*\{\s*--nav-badge-bg:\s*#eef2ff;\s*--nav-accent:\s*#4f46e5;\s*--nav-row-bg:\s*#f5f7ff;/);
  assert.match(css, /\[data-nav-theme="eval"\]\s*\{\s*--nav-badge-bg:\s*#dbeafe;\s*--nav-accent:\s*#2563eb;\s*--nav-row-bg:\s*#eff6ff;/);
  assert.match(css, /\[data-nav-theme="assets"\]\s*\{\s*--nav-badge-bg:\s*#f3e8ff;\s*--nav-accent:\s*#7c3aed;\s*--nav-row-bg:\s*#faf5ff;/);
  assert.match(css, /\[data-nav-theme="quality"\]\s*\{\s*--nav-badge-bg:\s*#dcfce7;\s*--nav-accent:\s*#059669;\s*--nav-row-bg:\s*#ecfdf5;/);
  assert.match(css, /\[data-nav-theme="admin"\]\s*\{\s*--nav-badge-bg:\s*#f8f1e3;\s*--nav-accent:\s*#a4753b;\s*--nav-row-bg:\s*#fdfbf7;/);
  assert.match(css, /\.nav-icon\s*\{[\s\S]*width:\s*28px;\s*height:\s*28px;\s*border-radius:\s*8px;[\s\S]*background:\s*#f1f5f9;\s*color:\s*#64748b;/);
  assert.match(css, /\.nav-rail-flyout\s*\{/);

  // 3. 6 primary menus + accordion tree + SVG icons + calibrations route
  for (const kw of [
    "const NAV_ICONS =",
    "const NAV_TREE =",
    'id: "overview", label: "工作台", short: "工作台"',
    'id: "objects", label: "评测对象", short: "对象"',
    'id: "eval", label: "评测执行", short: "评测"',
    'id: "assets", label: "评测资产", short: "资产"',
    'id: "quality", label: "质量运营", short: "质量"',
    'id: "admin", label: "平台管理", short: "管理"',
    'if (parts[0] === "calibrations")',
    "function openRailFlyout(",
  ]) {
    assert.ok(js.includes(kw), `dist/aiev94-v1.4/app.js 缺少关键实现：${kw}`);
  }

  // 4. Clean CHANGELOG (no org/person/IP leakage)
  assert.ok(changelog.includes("AIEV-484"), "CHANGELOG.md 应记录 AIEV-484 全站导航规整改造");
  const topSection = changelog.split("\n## ")[0] + "\n## " + (changelog.split("\n## ")[1] || "");
  assert.doesNotMatch(topSection, /北汽|baic/i, "CHANGELOG.md 新增段不得暴露机构名称");
  assert.doesNotMatch(topSection, /龙海燕|姜都|孙鸿喆|田庆博|hahalong9/, "CHANGELOG.md 新增段不得包含个人姓名");
  assert.doesNotMatch(topSection, /120\.27\.205\.23/, "CHANGELOG.md 新增段不得暴露内网测试 IP");
});
