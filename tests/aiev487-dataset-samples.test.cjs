const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-487：数据集详情只读分页条目明细、盲测/留出隔离红线与洁净度校验", () => {
  const css = read("dist/aiev94-v1.4/app.css");
  const js = read("dist/aiev94-v1.4/app.js");
  const changelog = read("CHANGELOG.md");

  // 1. Prototype CSS includes dataset sample preview & sealed card styles
  for (const sel of [
    ".ds-samples-section",
    ".ds-samples-banner",
    ".ds-samples-toolbar",
    ".ds-samples-table",
    ".ds-sample-expand-row",
    ".ds-sample-json",
    ".ds-pagination",
    ".ds-sealed-card",
    ".ds-empty-card",
  ]) {
    assert.ok(css.includes(sel), `dist/aiev94-v1.4/app.css 缺少样式规则：${sel}`);
  }

  // 2. Prototype JS implements graded visibility, sanitization, pagination & isolation
  for (const kw of [
    "DS_SAMPLE_HIDDEN_KEYS",
    "function sanitizeDatasetSample(",
    "function isDatasetSealed(",
    "function resolveDatasetSamples(",
    "function openDatasetDetailModal(",
    "COUNT_ONLY_SEALED",
    "READONLY_SAMPLES",
    "PERMISSION_DENIED",
    "只读预览 · 独立参考答案已按隔离规则剥离",
    "该数据集为盲测／留出集，已按隔离规则隐藏条目明细",
    "当前版本暂无数据条目",
  ]) {
    assert.ok(js.includes(kw), `dist/aiev94-v1.4/app.js 缺少关键实现：${kw}`);
  }

  // 3. Clean CHANGELOG (no org/person/IP leakage)
  assert.ok(changelog.includes("AIEV-487"), "CHANGELOG.md 应记录 AIEV-487 数据集详情条目明细预览");
  const topSection = changelog.split("\n## ")[0] + "\n## " + (changelog.split("\n## ")[1] || "");
  assert.doesNotMatch(topSection, /北汽|baic/i, "CHANGELOG.md 新增段不得暴露机构名称");
  assert.doesNotMatch(topSection, /龙海燕|姜都|孙鸿喆|田庆博|hahalong9/, "CHANGELOG.md 新增段不得包含个人姓名");
  assert.doesNotMatch(topSection, /120\.27\.205\.23/, "CHANGELOG.md 新增段不得暴露内网测试 IP");
});
