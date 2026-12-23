const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("AIEV-208 顺位 1：配套仿真环境 / 只读快照库按需折叠、探活与 P04-UI-07 真实复位守卫", () => {
  const app = read("dist/aiev94-v1.4/app.js");
  const rm = read("dist/aiev94-v1.4/roadmap-data.js");

  assert.ok(app.includes("companionEnvs:"), "state 应包含 companionEnvs 配套环境目录");
  assert.ok(app.includes("function companionEnvProblem(t)"), "缺少 companionEnvProblem 探活与角色匹配校验");
  assert.ok(app.includes("COMPANION_ENV_REQUIRED") && app.includes("COMPANION_ENV_ROLE_MISMATCH") && app.includes("COMPANION_ENV_PROBE_FAILED"), "缺少配套环境 422 阻断错误码");
  assert.ok(app.includes('id="wiz-companion-env-box"') && app.includes('id="wiz-companion-select"') && app.includes('id="wiz-companion-reset"'), "向导第①步缺少配套环境与复位折叠配置区");
  assert.ok(rm.includes('id="p04-companion-reset-card"') && rm.includes("READONLY_VERIFY_ONLY") && rm.includes("NOT_EXECUTED"), "P04-UI-07 缺少外部配套环境真实复位核验卡");
});

test("AIEV-208 顺位 2：SELF_HOSTED 多容器制品清单摘要子模式与 P02 R4.1 双基线守卫", () => {
  const app = read("dist/aiev94-v1.4/app.js");
  assert.ok(app.includes("function validateBundleManifestJson(raw)"), "缺少多容器制品清单校验函数");
  assert.ok(app.includes("ARTIFACT_BUNDLE_MANIFEST") && app.includes("SINGLE_BUILD_DIGEST"), "FE03 缺少 SELF_HOSTED 构建证明子模式切换");
  assert.ok(app.includes("INVALID_BUNDLE_MANIFEST") && app.includes("REVERIFY_REQUIRED") && app.includes("MANIFEST_DRIFT_REVERIFY_REQUIRED"), "缺少清单拒收与漂移重验守卫");
  assert.ok(app.includes('id="plan-manifest-disclosure"') && app.includes("未源码重建"), "冻结清单缺少多容器「未源码重建」披露");

  for (const rel of [
    "docs/p02-bl-1.1/P02模块详细PRD_R4.1.md",
    "dist/p02-bl-1.1/prd-r4.1.html",
    "docs/p02-bl-1.1/AIEV-208-顺位1至4双基线同步记录.md",
  ]) {
    const text = read(rel);
    for (const token of [
      "ARTIFACT_BUNDLE_MANIFEST",
      "REVERIFY_REQUIRED",
      "COMPANION_ENV_REQUIRED",
      "NON_COMMERCIAL_ASSET_FORBIDDEN",
      "GROUND_TRUTH_REQUIRED_BY_SCORER",
      "reference_dict",
    ]) {
      assert.ok(text.includes(token), `${rel} 缺少关键条款标识 ${token}`);
    }
    assert.doesNotMatch(text, /北汽|baic/i, `${rel} 不得暴露机构名称`);
  }
});

test("AIEV-208 顺位 3 & 顺位 4：10 项许可真值表、无真值护栏、参考字典免拆行与评分器精确引用守卫", () => {
  const app = read("dist/aiev94-v1.4/app.js");
  assert.ok(app.includes("const LICENSE_TRUTH_TABLE ="), "缺少 10 项开源许可真值表");
  for (const lic of ["MIT", "Apache-2.0", "MPL-2.0", "CC-BY-4.0", "ODC-By", "CC-BY-NC-4.0", "CC-BY-NC-SA-4.0", "OTHER_RESTRICTED", "PROPRIETARY_INTERNAL", "SYNTHETIC_INTERNAL"]) {
    assert.ok(app.includes(`"${lic}"`), `LICENSE_TRUTH_TABLE 缺少许可枚举 ${lic}`);
  }
  assert.ok(app.includes("NON_COMMERCIAL_ASSET_FORBIDDEN") && app.includes("GROUND_TRUTH_REQUIRED_BY_SCORER"), "缺少非商用与无真值双端阻断");
  assert.ok(app.includes('id="wiz-no-gt-guardrail"') && app.includes("DS-WILDCHAT-MINI") && app.includes("DS-FIN-NC-MINI"), "向导第②步缺少无真值护栏与合规示例数据集");
  assert.ok(app.includes("function renderRefDictsInner()") && app.includes("function openRefDictUploadModal()") && app.includes("INVALID_REFERENCE_DICT") && app.includes("NOTICE_FILE_REQUIRED"), "缺少参考字典免拆行上传与校验");
  assert.ok(app.includes("data-scorer-ref-dict=") && app.includes("DICT-VSS-61"), "评分器管理页缺少参考字典精确版本下拉引用");

  const ctx = { window: {} };
  vm.runInNewContext(read("dist/aiev94-v1.4/roadmap-data.js"), ctx);
  vm.runInNewContext(read("dist/aiev94-v1.4/module-map.js"), ctx);
  assert.ok(ctx.window.ModuleMap.tabs.assetSub.ref_dicts, "module-map 须为 ref_dicts 子页签注册模块归属");
});

test("AIEV-208 硬裁剪红线：顺位 5–6 暂缓项未混入本批 V1.4-R1 整体原型", () => {
  const app = read("dist/aiev94-v1.4/app.js");
  for (const deferredToken of ["WAITING_TARGET_HOST_POOL", "TARGET_HOST_POOL", "source_platform_version_id", "exclusive_host_resource_id"]) {
    assert.ok(!app.includes(deferredToken), `暂缓项顺位 5–6 标识 ${deferredToken} 不得混入本批整体原型 PR`);
  }
});
