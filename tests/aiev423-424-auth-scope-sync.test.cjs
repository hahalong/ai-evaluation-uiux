const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-423 / AIEV-424：飞书登录页与全局项目视图（全项目/单项目 + 用户维度未归属项目 + 只读协看）原型与规格完整且洁净", () => {
  const files = [
    "dist/auth-scope-v1.0/index.html",
    "docs/auth-scope-v1.0/AIEV-423-424-飞书登录与全局项目视图交互设计规格-V1.0.md",
  ];

  for (const rel of files) {
    const text = read(rel);
    assert.ok(text.length > 800, `${rel} 内容异常偏短`);
    assert.doesNotMatch(text, /北汽|baic/i, `${rel} 公开副本不得暴露机构名称`);
    assert.doesNotMatch(text, /龙海燕|姜都|孙鸿喆|田庆博|hahalong9/, `${rel} 不得包含个人姓名`);
    assert.doesNotMatch(text, /120\.27\.205\.23/, `${rel} 不得暴露内网测试 IP`);
  }

  const html = read("dist/auth-scope-v1.0/index.html");
  for (const kw of [
    "飞书登录",
    "使用飞书登录",
    "无法连接飞书登录服务",
    "EVAL_AUTH_MODE=dev",
    "全部项目",
    "未归属项目",
    "0px 新增垂直高度",
    "只读协看",
    "撤销协看",
    "严禁透出个人模型 API Key",
    "../aiev94-v1.4/index.html#/overview",
  ]) {
    assert.ok(html.includes(kw), `dist/auth-scope-v1.0/index.html 缺少关键交互内容：${kw}`);
  }

  const spec = read("docs/auth-scope-v1.0/AIEV-423-424-飞书登录与全局项目视图交互设计规格-V1.0.md");
  for (const kw of ["AIEV-423", "AIEV-424", "project_id", "user_id", "只读协看", "本期暂不做额度管控"]) {
    assert.ok(spec.includes(kw), `规格文档缺少关键条款：${kw}`);
  }

  const changelog = read("CHANGELOG.md");
  assert.ok(changelog.includes("AIEV-423 / AIEV-424"), "CHANGELOG.md 应记录 AIEV-423 / AIEV-424 增量更新");
});
