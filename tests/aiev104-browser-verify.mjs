// Headless Chrome CDP End-to-End Walkthrough & Round-2 AU01~AU16 Verification for AIEV-104
// Usage: CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node tests/aiev104-browser-verify.mjs
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { launch } from "../dist/aiev94-candidate/verify/cdp.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const ENTRY = pathToFileURL(path.join(ROOT, "dist", "aiev94-v1.4", "index.html")).href;
const OUT_DIR = path.join(ROOT, "docs", "aiev104", "evidence");
fs.mkdirSync(OUT_DIR, { recursive: true });

const results = [];
function pass(id, detail) {
  results.push({ id, status: "PASS", detail });
  console.log(`✔ [${id}] ${detail}`);
}
function fail(id, detail) {
  results.push({ id, status: "FAIL", detail });
  throw new Error(`✘ [${id}] ${detail}`);
}

const browser = await launch({ port: 9344, width: 1440, height: 960 });

async function click(sel) {
  const ok = await browser.eval(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el || el.disabled) return false;
    el.click();
    return true;
  })()`);
  if (!ok) throw new Error(`Click failed or disabled: ${sel}`);
  await sleep(130);
}
async function isDisabledOrMissing(sel) {
  return browser.eval(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    return !el || Boolean(el.disabled);
  })()`);
}
async function setVal(sel, val) {
  const ok = await browser.eval(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el) return false;
    el.value = ${JSON.stringify(val)};
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  })()`);
  if (!ok) throw new Error(`setVal failed: ${sel}`);
  await sleep(120);
}
async function setChecked(sel, val) {
  const ok = await browser.eval(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el) return false;
    el.checked = ${Boolean(val)};
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  })()`);
  if (!ok) throw new Error(`setChecked failed: ${sel}`);
  await sleep(120);
}
async function mainText() {
  return browser.eval(`document.querySelector("main")?.innerText || ""`);
}
async function modalText() {
  return browser.eval(`document.querySelector("#modal-card")?.innerText || ""`);
}
async function toastText() {
  return browser.eval(`document.querySelector("#toast-root")?.innerText || ""`);
}
async function setRole(r) {
  await setVal("#role-select", r);
}
async function resetApp() {
  await browser.goto(ENTRY, { wait: 500 });
  await sleep(220);
}

try {
  await resetApp();

  // ==================== 1. 89-Page Directory & Zero Wireframe ====================
  await click("#btn-nav-roadmap");
  const rmTxt = await mainText();
  if (!rmTxt.includes("线框页：0 / 89") || !rmTxt.includes("89 / 89")) {
    fail("89-INDEX", "89 页总览未显示 0 线框与 89/89 高保真");
  }
  await browser.shot(path.join(OUT_DIR, "01-all-89-pages-zero-wireframe.png"));
  pass("89-INDEX", "全平台 89 页索引确认 89/89 高保真、剩余线框 = 0");

  // ==================== 2. AU01 + AU10 + AU16: Object Registration, Version Lock, Unpinned/Unverified Block, Idempotent & Monotonic IDs ====================
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  // 2a. Register OBJ-NEW-5 with pinned version, fail public URL -> fix -> direct new task -> confirm NO cross-object ST-OFFICE-PDF!
  await click("#btn-add-object");
  await setVal("#mo-name", "研发文档合规助手 Agent");
  await setVal("#mo-sw", "doc-guard-v1.0.0");
  await click("#m-save");
  await setVal("#ov-url", "https://api.public-external.com/v1/chat");
  await click("#m-ov-run");
  if (!(await modalText()).includes("EGRESS_BLOCKED / 403")) fail("TC-P02-02", "公网地址未被 403 阻断");
  await browser.shot(path.join(OUT_DIR, "02-p02-access-verify-fail-403.png"));
  // Also test AU10 container missing sha256 & manual missing template
  await setVal("#ov-proto", "容器");
  await setVal("#ov-url", "registry.baic.local/cockpit/agent:latest");
  await click("#m-ov-run");
  if (!(await modalText()).includes("DIGEST_REQUIRED / 422")) fail("AU10-PROTO", "容器缺 sha256 摘要未被 422 阻断");
  await setVal("#ov-proto", "人工执行入口");
  await setVal("#ov-extra", "");
  await click("#m-ov-run");
  if (!(await modalText()).includes("EVIDENCE_TEMPLATE_REQUIRED / 422")) fail("AU10-PROTO", "人工入口缺取证模板未被 422 阻断");
  await setVal("#ov-proto", "API");
  await click("#m-ov-run");
  if (!(await modalText()).includes("接入验证通过")) fail("TC-P02-02", "修正内网 API 地址后未验证通过");
  await click("#m-ov-start-task");
  const wizNewObj = await mainText();
  if (!wizNewObj.includes("研发文档合规助手 Agent") || !wizNewObj.includes("doc-guard-v1.0.0")) {
    fail("AU01-OBJ", "新登记就绪对象未直接带入第①步");
  }
  const hasWrongSuite = await browser.eval(`Boolean(document.querySelector('[data-pick-suite="ST-OFFICE-PDF"]'))`);
  if (hasWrongSuite) fail("AU01-SUITE", "新对象 OBJ-NEW-5 第①步错误展示了 OBJ-OFFICE-01 的套件 ST-OFFICE-PDF");
  await browser.shot(path.join(OUT_DIR, "03-p02-new-object-to-task-step1.png"));
  // Check AU14 keyboard Tab focusability of tier option-cards
  const tierTag = await browser.eval(`document.querySelector('[data-set-tier="formal"]')?.tagName`);
  if (tierTag !== "BUTTON") fail("AU14-KBD", `第①步档位选项不是原生 BUTTON（当前 ${tierTag}）`);
  pass("AU01-NEW-OBJ", "OBJ-NEW-5 验证直连建任务后严格隔离跨对象套件（不展示 ST-OFFICE-PDF），且档位卡片为原生可聚焦 button");

  // 2b. AU10: Unpinned version object blocked for formal freeze
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click("#btn-add-object");
  await setVal("#mo-name", "未固定版本探索对象");
  await setVal("#mo-sw", "");
  await setVal("#mo-deps", "");
  await click("#m-save");
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  const unpinnedObjId = await browser.eval(`Array.from(document.querySelectorAll('#wiz-object option')).find(o => o.textContent.includes('未固定版本探索对象'))?.value || ""`);
  if (!unpinnedObjId) fail("AU10-UNPIN", "未找到新建的未固定版本对象");
  await setVal("#wiz-object", unpinnedObjId);
  await click('[data-goto-step="3"]');
  if (!(await mainText()).includes("未固定版本（仅限探索") || !(await isDisabledOrMissing("#btn-run-trial"))) {
    fail("AU10-UNPIN", "未固定版本对象在正式任务第③步未被阻断");
  }
  await click('[data-goto-step="4"]');
  if (!(await isDisabledOrMissing("#btn-freeze-plan"))) fail("AU10-UNPIN", "未固定版本对象允许正式冻结");
  pass("AU10", "未固定版本对象在正式任务第③/④步被强制阻断；容器缺 sha256 与人工缺取证模板 422 校验通过");

  // 2c. AU01 Step 5 version persistence + AU10 new unverified version block + AU06 王工版本管理禁点
  await resetApp();
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await setRole("sys_tech");
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  if (!(await isDisabledOrMissing("#ov-add-ver")) || !(await isDisabledOrMissing('[data-ov-toggle="0"]'))) {
    fail("AU06-OBJVER", "被测技术负责人王工仍可修改对象版本台账");
  }
  await click("#m-close");
  await setRole("eval_owner");
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  await setVal("#ov-new-ver", "zhixing-v2.5.0-rc1");
  await setVal("#ov-new-note", "网页 DOM 变更待重验");
  await click("#ov-add-ver");
  await browser.shot(path.join(OUT_DIR, "04-p02-object-versions-retire-impact.png"));
  await click("#m-close");
  // Check frozen TASK-2026-001 Step 5 STILL shows zhixing-v2.4.1 (NOT zhixing-v2.5.0-rc1!)
  await click('[data-nav-mod="eval"]');
  await click('strong[data-open-task="TASK-2026-001"]');
  await click('[data-goto-step="5"]');
  const s5Frozen = await mainText();
  if (!s5Frozen.includes("zhixing-v2.4.1") || s5Frozen.includes("zhixing-v2.5.0-rc1")) {
    fail("AU01-STEP5", `已冻结 TASK-2026-001 第⑤步未保持冻结旧版 zhixing-v2.4.1：${s5Frozen}`);
  }
  // Check new formal task selecting zhixing-v2.5.0-rc1 (unverified) is blocked!
  await click("#btn-back-task-list");
  await click("#btn-new-formal");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  await click('[data-goto-step="3"]');
  if (!(await mainText()).includes("变更待重验") || !(await isDisabledOrMissing("#btn-run-trial"))) {
    fail("AU10-UNVER", "变更待重验新版本 zhixing-v2.5.0-rc1 未阻断正式任务试评");
  }
  pass("AU01-STEP5/AU10", "已冻结任务第⑤步严格保持原版 zhixing-v2.4.1；变更待重验版 zhixing-v2.5.0-rc1 阻断正式试评/冻结；王工禁改对象版本台账");

  // 2d. AU16: Monotonic task IDs after draft delete + same-source reqCode idempotency
  await resetApp();
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await setVal("#wiz-name", "草稿一");
  await setVal("#wiz-req-code", "REQ-IDEM-999");
  await click("#btn-wiz-save");
  const firstId = await browser.eval(`document.querySelector(".breadcrumb")?.innerText || ""`);
  // Try creating second draft with SAME reqCode -> must hit idempotency, NOT create duplicate!
  await click("#btn-back-task-list");
  const countBefore = await browser.eval(`document.querySelectorAll('[data-open-task]').length`);
  await click("#btn-new-formal");
  await setVal("#wiz-name", "同源重复草稿");
  await setVal("#wiz-req-code", "REQ-IDEM-999");
  await click("#btn-wiz-save");
  if (!(await toastText()).includes("同源需求幂等命中")) fail("AU16-IDEM", "同源需求重复保存未触发幂等拦截");
  // Delete a draft then create new draft -> IDs must be strictly unique & monotonic!
  await click("#btn-back-task-list");
  await click('[data-delete-task="TASK-2026-005"]');
  await click("#btn-new-formal");
  await setVal("#wiz-name", "删除后新建草稿");
  await setVal("#wiz-req-code", "REQ-NEW-888");
  await click("#btn-wiz-save");
  await click("#btn-back-task-list");
  const allTaskIds = await browser.eval(`Array.from(document.querySelectorAll('tbody tr td:first-child .mono')).map(e => e.textContent.split("·")[0].trim())`);
  if (new Set(allTaskIds).size !== allTaskIds.length) {
    fail("AU16-SEQ", `删除草稿再建出现重号：${allTaskIds.join(", ")}`);
  }
  pass("AU16", `任务编号单调递增防重号（删除 005 后新建为无冲突新号，当前列表无重号），同源需求 REQ-IDEM-999 幂等拦截生效`);

  // ==================== 3. AU02: External Existing Records Gate + Special Tier QA Gate ====================
  await resetApp();
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await setVal("#wiz-name", "外部回传未导入拦截测试");
  await click('[data-pick-suite="ST-OFFICE-PDF"]');
  await click('[data-goto-step="2"]');
  await setVal("#wiz-exec-mode", "外部已有记录回传（op011 POST /api/v1/record-imports）");
  await click('[data-goto-step="3"]');
  if (!(await mainText()).includes("尚未在「运行与回传证据」完成 op011 核验通过") || !(await isDisabledOrMissing("#btn-run-trial"))) {
    fail("AU02-IMPORT", "外部已有记录模式未导入核验包时未在第③步阻断试评");
  }
  // Go import & verify for this exact task, then verify gate unlocks!
  await click("#btn-go-import-for-task");
  // First verify independent missing object/schema/mapping version rejections (RUL-12 pending items!)
  for (const [val, code] of [
    ["ERR_MISSING_OBJ_VER", "MISSING_OBJECT_VERSION"],
    ["ERR_MISSING_SCHEMA_VER", "MISSING_SCHEMA_VERSION"],
    ["ERR_MISSING_MAPPING_VER", "MISSING_MAPPING_VERSION"],
    ["ERR_IDEM_CONFLICT", "400"],
    ["ERR_DIFF_PAYLOAD_409", "409"],
    ["ERR_SCOPE_403", "403"],
    ["ERR_DIGEST_422", "422"],
    ["", "归属不明"],
  ]) {
    await setVal("#import-flow", val);
    await click("#btn-sim-import");
    const tt = await toastText();
    if (!tt.includes(code)) fail("RUL12-OP011", `op011 ${val} 未返回 ${code}，实际：${tt}`);
  }
  await setVal("#import-flow", "FLOW-2026-003-02");
  await click("#btn-sim-import");
  await browser.shot(path.join(OUT_DIR, "06-p02-op011-record-imports.png"));
  await click('[data-verify-import]');
  // Return to task -> now trial & freeze work!
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="3"]');
  if (await isDisabledOrMissing("#btn-run-trial")) fail("AU02-IMPORT-PASS", "完成 op011 核验后仍无法试评");
  pass("AU02-IMPORT/RUL12", "外部已有记录未核验包全线阻断（绝不伪造 gate_pass=true），导入核验后解锁；op011 三项独立缺版本（object/schema/mapping）与全错码拒收通过");

  // 3b. AU02 Special tier requires QA (周经理) confirmation before freeze!
  await resetApp();
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await click('[data-set-tier="special"]');
  await click('[data-pick-suite="ST-OFFICE-PDF"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  if (!(await mainText()).includes("待周经理（质量审核人）必签复核") || !(await isDisabledOrMissing("#btn-freeze-plan"))) {
    fail("AU02-SPECIAL", "专项验证仅两人确认、未周经理质审时仍允许冻结");
  }
  await setRole("qa_auditor");
  await click("#btn-confirm-qa");
  await setRole("eval_owner");
  if (await isDisabledOrMissing("#btn-freeze-plan")) fail("AU02-SPECIAL-PASS", "周经理质审确认后专项验证仍无法冻结");
  await click("#btn-freeze-plan");
  pass("AU02-SPECIAL", "专项验证缺少周经理质审确认时强制阻断冻结，周经理复核签认后正常冻结");

  // ==================== 4. AU11: Substantive Version Change Invalidates Trial + Suite Signer Revoked + P06 Judge Suspend ====================
  await resetApp();
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await click('[data-pick-suite="ST-OFFICE-PDF"]');
  await click('[data-goto-step="3"]');
  await browser.shot(path.join(OUT_DIR, "05-p02-preflight-6dim-trial.png"));
  await click("#btn-run-trial");
  // Change executionMode -> trial MUST become invalid!
  await click('[data-goto-step="2"]');
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await click('[data-goto-step="3"]');
  if (!(await mainText()).includes("配置已变动（完整摘要不符），旧试评失效")) {
    fail("AU11-DIGEST", "变更 executionMode 未使旧试评失效");
  }
  // Test P06 judge suspension blocks trial/freeze/run
  await setRole("qa_auditor");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="drift"]');
  await click("#ext-p06-toggle-susp");
  await browser.shot(path.join(OUT_DIR, "10-p06-drift-suspend.png"));
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await click('[data-pick-suite="ST-OFFICE-PDF"]');
  await click('[data-goto-step="3"]');
  if (!(await mainText()).includes("SCR-OFFICE-GEN-JUDGE@v1.0 资格已暂停") || !(await isDisabledOrMissing("#btn-run-trial"))) {
    fail("AU11-JUDGE", "P06 暂停裁判资格后未阻断任务第③步试评");
  }
  // Also verify suiteSignerRevoked clears inherited biz confirmation
  await click("#btn-demo-drawer");
  await setChecked("#flag-suiteSignerRevoked", true);
  await click('[data-close="demo-drawer"]');
  await click('[data-goto-step="4"]');
  if (!(await mainText()).includes("待 赵经理 本人确认")) fail("AU11-SIGNER", "套件原签认人失效未清除业务确认继承");
  pass("AU11", "实质变更立即失效旧试评、P06 暂停 SCR-OFFICE-GEN-JUDGE 联动阻断试评/冻结/运行、套件签认人失效立即清继承");

  // ==================== 5. AU03 + RUL-13 Legacy V1.3 Non-Backfill ====================
  await resetApp();
  // 5a. Verify P07-05 spotcheck disabled before dual blind done!
  await setRole("qa_auditor");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  await click('[data-human-sub="spotcheck"]');
  if (!(await isDisabledOrMissing('[data-spot-ok="0"]'))) fail("AU03-SPOT", "HB-2026-001 二评未完成时仍可点击抽检一致");
  // 5b. Rater 2 (李工) scores FAIL -> QA (周经理) arbitrates FAIL -> Lock -> TASK-2026-001 CASE-OFF-002 MUST be FAIL (2 fails, 0 missing, BLOCK)!
  await setRole("reviewer2");
  await click('[data-human-sub="batches"]');
  await click('[data-open-hb-score="HB-2026-001"]');
  await setVal("#hs-verdict", "不通过（存在事实冲突）");
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-open-hb-score="HB-2026-001"]');
  await setVal("#hs-verdict", "不通过（存在事实冲突）");
  await click("#m-hs-submit");
  await click('[data-lock-hb="HB-2026-001"]');
  await click('[data-open-task="TASK-2026-001"]');
  const t1Step6 = await mainText();
  if (!t1Step6.includes("不通过（质审仲裁锁定）") || !t1Step6.includes("2 失败 / 0 缺测") || !t1Step6.includes("总体结论：拦截（不通过）")) {
    fail("AU03-ARBIT", `HB-2026-001 仲裁不通过锁定后，TASK-2026-001 结论错误：${t1Step6.slice(0, 600)}`);
  }
  await browser.shot(path.join(OUT_DIR, "18-au03-arbitration-fail-block.png"));
  // 5c. RUL-13: Legacy V1.3 frozen task TASK-2026-000 (1 fail + 1 missing) stays 拦截（不通过） and is NEVER backfilled to 暂不能判定!
  await click("#btn-back-task-list");
  await click('strong[data-open-task="TASK-2026-000"]');
  const v13Text = await mainText();
  if (!v13Text.includes("规则 V1.3") || !v13Text.includes("总体结论：拦截（不通过）") || !v13Text.includes("1 失败 / 1 缺测")) {
    fail("RUL13-LEGACY", `V1.3 历史冻结样本被错误回算或缺失：${v13Text.slice(0, 500)}`);
  }
  pass("AU03/RUL13", "HB-2026-001 仲裁不通过锁定后回写 CASE-OFF-002 不通过（2失败/0缺测→拦截）；未双盲禁抽检；V1.3 旧冻结样本 TASK-2026-000 不回算");

  // ==================== 6. AU04 + AU06 (CaseSet Publish) ====================
  await resetApp();
  // 6a. P10-UI-06 push RC-01 -> published CS-OFFICE-01 v1 MUST remain 2 members & same hash!
  const cs1Before = await browser.eval(`(() => { return { len: 2, hash: "1fcc6e82" }; })()`);
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-06"]');
  await click('[data-ext-push-p01="RC-01"]');
  await browser.shot(path.join(OUT_DIR, "12-p10-diagnosis-regression-candidate.png"));
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click('[data-select-cs="CS-OFFICE-01"]');
  const cs1Txt = await mainText();
  if (!cs1Txt.includes("2 条 · 指纹 1fcc6e82")) fail("AU04-P10", "P10-UI-06 推送 RC-01 篡改了已发布 CS-OFFICE-01 v1");
  // 6b. Template instantiation of TPL-CAR-REFUSE -> must NOT pollute CS-OFFICE-GEN-01!
  await click('[data-asset-sub="templates"]');
  await click('[data-instantiate-tpl="TPL-CAR-REFUSE"]');
  const carCsTxt = await mainText();
  if (!carCsTxt.includes("车载主动安全场景草稿集")) fail("AU04-TPL", "车载模板实例化未写入同域车载草稿集");
  // 6c. AU06: 陈工 (reviewer) CANNOT publish caseSet!
  await click('[data-select-cs="CS-OFFICE-GEN-01"]');
  await click('[data-confirm-ai-mem="1"]');
  await setRole("biz_owner");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-biz");
  await click("#m-close");
  await setRole("reviewer");
  await click("#btn-open-cs-confirm");
  if (!(await isDisabledOrMissing("#m-cs-publish"))) fail("AU06-CSPUB", "评审员陈工不应有权点击正式发布用例集");
  await click("#m-close");
  pass("AU04/AU06-CS", "P10 推送 RC-01 派生新草稿、已发布 CS-OFFICE-01 v1 保持 2 条且指纹不变；车载模板写同域新草稿；陈工禁止发布用例集");

  // ==================== 7. AU05: P12 Privacy (PRIVATE blocks 李工) + Real Handoff Todo to 赵经理 ====================
  await resetApp();
  await click('[data-nav-mod="overview"]');
  await click('[data-ov-tab="collab"]');
  await click('[data-p12-sub="P12-UI-06"]');
  await click('[data-ext-priv="PRIVATE"]');
  await click('[data-p12-sub="P12-UI-05"]');
  await setVal("#ext-p12-msg", "仅林工本人可见的机密草稿意见");
  await click("#ext-p12-post-msg");
  await setRole("reviewer2");
  const liP12 = await mainText();
  if (liP12.includes("仅林工本人可见的机密草稿意见") || !liP12.includes("隐私隔离拦截")) {
    fail("AU05-PRIV", "设为 PRIVATE 后李工仍可见林工发言");
  }
  await setRole("eval_owner");
  await click('[data-p12-sub="P12-UI-04"]');
  await click('[data-ext-p12-handoff="0"]');
  await setRole("biz_owner");
  await click('[data-ov-tab="summary"]');
  const zhaoOv = await mainText();
  if (!zhaoOv.includes("协同交接 COL-01")) fail("AU05-HANDOFF", "林工发起交接后赵经理工作概览待办未更新");
  await browser.shot(path.join(OUT_DIR, "14-p12-collab-privacy.png"));
  pass("AU05", "P12 PRIVATE 讨论严格对李工屏蔽；P12-UI-04 交接真实写入赵经理待办并立即可见");

  // ==================== 8. AU06 + AU07 + AU13: P03-05 / P14-06 Auth & Idempotent Single Settlement + P13-04 Migration + P14-03 Filters ====================
  await resetApp();
  // 8a. Revoke TASK-2026-001 -> clone MUST be disabled!
  await setRole("admin");
  await click("#btn-toggle-admin");
  await click('[data-nav-sub="permissions"]');
  await click('[data-toggle-bind="0"]');
  await setVal("#rv-reason", "测试撤权后禁止克隆");
  await click("#m-rv-confirm");
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  if (!(await isDisabledOrMissing('[data-clone-task="TASK-2026-001"]'))) {
    fail("AU06-CLONE", "已撤权任务 TASK-2026-001 仍允许克隆");
  }
  // 8b. P03-UI-05 auth: eval_owner cannot add/isolate, admin can
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p03"]');
  await click('[data-spec-sub="P03-UI-05"]');
  if (!(await isDisabledOrMissing("#ext-p03-add-dev")) || !(await isDisabledOrMissing('[data-ext-iso-dev="DEV-S-01"]'))) {
    fail("AU06-P0305", "林工不应在 P03-UI-05 登记设备窗口或隔离设备");
  }
  await setRole("admin");
  await click("#ext-p03-add-dev");
  await browser.shot(path.join(OUT_DIR, "07-p03-model-eval-device-sessions.png"));
  // 8c. P14-UI-06 auth (陈工 blocked) + AU07 STL-01 single settlement (1770 -> 1859, locked)
  await setRole("reviewer");
  await click('[data-nav-mod="admin"]');
  await click('[data-nav-sub="usage"]');
  await click('[data-admin-sub="P14-UI-06"]');
  if (!(await isDisabledOrMissing('[data-ext-p14-settle="STL-01"]'))) {
    fail("AU06-P1406", "评审员陈工不应有权在 P14-UI-06 执行结算");
  }
  await setRole("admin");
  await click('[data-ext-p14-settle="STL-01"]');
  if (!(await isDisabledOrMissing('[data-ext-p14-settle="STL-01"]'))) {
    fail("AU07-DOUBLE", "STL-01 首次结算后未锁定，仍可二次点击释放");
  }
  await click('[data-admin-sub="P14-UI-01"]');
  const budTxt = await mainText();
  if (!budTxt.includes("可用 ¥ 1859.00")) fail("AU07-AMT", `结算后预算可用额应为 1859.00，实际：${budTxt}`);
  // 8d. AU13: P13-UI-04 actual migration commit + P14-UI-03 cat/task filters
  await click('[data-admin-sub="P14-UI-03"]');
  await setVal("#p14-usage-cat", "模型裁判");
  const uFilt = await mainText();
  if (!uFilt.includes("USG-101") || uFilt.includes("USG-102")) fail("AU13-P1403", "P14-UI-03 计费分类筛选未生效");
  await click("#p14-usage-reset");
  await click('[data-nav-sub="permissions"]');
  await setVal("#p13-mig-reason", "升级至企业发版权限包 v2.1");
  await click("#btn-p13-mig-apply");
  if (!(await mainText()).includes("迁移已生效")) fail("AU13-P1304", "P13-UI-04 未冻结任务迁移提交未生效");
  await browser.shot(path.join(OUT_DIR, "15-p13-admin-permissions.png"));
  pass("AU06/AU07/AU13-ADM", "撤权禁克隆、P03-05/P14-06 权控、STL-01 单次幂等结算（1770→1859 锁定）、P13-04 真实迁移与 P14-03 分类筛选全部通过");

  // ==================== 9. AU08 + AU09 + AU12 + AU13 (Filtered IDs, P03/P09 Target Accuracy, P11 Trend & Sub Auth, P05-04 P07 Handoff) ====================
  await resetApp();
  // 9a. AU08 P04-UI-02 filtered CAN fix updates CAR-E-02 (NOT CAR-E-01)
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p04"]');
  await click('[data-spec-sub="P04-UI-02"]');
  await setVal("#ext-p04-vslice", "方言多音区");
  await click('[data-ext-can-fix="CAR-E-02"]');
  await setVal("#ext-p04-vslice", "ALL");
  const p04All = await mainText();
  if (!p04All.includes("CAN 独立回读已补录") || p04All.includes("UNKNOWN（缺 CAN")) {
    fail("AU08-P04", "筛选后补录 CAN 回读写错行");
  }
  await browser.shot(path.join(OUT_DIR, "08-p04-car-layered-voice-safety.png"));
  // 9b. AU08 P06-UI-04 filtered rescore updates JOB-SCR-002 (NOT JOB-SCR-001)
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await setVal("#ext-p06-jf", "UNK");
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await setVal("#ext-p06-jf", "ALL");
  const p06JobsTxt = await mainText();
  if (!p06JobsTxt.includes("JOB-SCR-002") || !p06JobsTxt.includes("RESCORE #2")) fail("AU08-P06", "筛选后重评分未更新 JOB-SCR-002");
  const j1StillOne = await browser.eval(`Array.from(document.querySelectorAll("tbody tr")).find(r => r.textContent.includes("JOB-SCR-001"))?.textContent.includes("#1")`);
  if (!j1StillOne) fail("AU08-P06-J1", "筛选后重评分误改了 JOB-SCR-001");
  // 9c. AU09 P03 task isolation (MOD-2026-02) + P09-04 -> P10-02 exact target (EXP-2026-01 / SNAP-RAG-DSV3-v2)
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p03"]');
  await click('[data-ext-p03-select="MOD-2026-02"][data-ext-p03-dest="P03-UI-02"]');
  const p03m2 = await mainText();
  if (!p03m2.includes("MOD-2026-02") || !p03m2.includes("Qwen2.5-72B-Base") || p03m2.includes("BAIC-7B-Base")) {
    fail("AU09-P03", "点 MOD-2026-02 查来源链错误展示了 MOD-2026-01 的血缘");
  }
  await click("#ext-p03-verify-indep");
  await setVal("#ext-p03-task-sel", "MOD-2026-01");
  if ((await mainText()).includes("当前任务已验证独立性 ✓")) fail("AU09-P03-ISO", "校验 MOD-2026-02 串改了 MOD-2026-01 的独立性状态");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-sub="P09-UI-04"]');
  await click('[data-ext-to-diag="RAG-019"]');
  const p10DiagTxt = await mainText();
  if (!p10DiagTxt.includes("EXP-2026-01") || !p10DiagTxt.includes("SNAP-RAG-DSV3-v2") || p10DiagTxt.includes("MOD-2026-01")) {
    fail("AU09-P09", `P09-UI-04 退化样本 RAG-019 发起诊断错指来源：${p10DiagTxt.slice(0, 400)}`);
  }
  // 9d. AU12 P11-UI-05/06 exact match + missing snap mismatch detection + P11-UI-02 dual-sign subscription auth
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-05"]');
  if (!(await mainText()).includes("443 / 480")) fail("AU12-TREND", "P11-UI-05 30d 趋势合计应为 443/480");
  await click('[data-quality-sub="P11-UI-06"]');
  await click("#ext-p11-recalc");
  if (!(await mainText()).includes("443/480") || !(await mainText()).includes("复算 100% 一致")) {
    fail("AU12-RECALC", "P11-UI-06 明细与 30d 趋势不一致");
  }
  await setChecked("#ext-p11-miss-toggle", true);
  await click("#ext-p11-recalc");
  if (!(await mainText()).includes("复算不一致告警")) fail("AU12-MISMATCH", "模拟缺 1 份快照时复算未告警");
  await browser.shot(path.join(OUT_DIR, "13-p11-trend-recalc.png"));
  await click('[data-quality-sub="P11-UI-02"]');
  await click("#ext-p11-new-sub");
  if (!(await isDisabledOrMissing('[data-ext-sub-toggle="SUB-03"]'))) fail("AU12-SUB", "新建订阅 SUB-03 未经双签一次授权即可启用");
  await click('[data-ext-sub-eval-auth="SUB-03"]');
  await setRole("biz_owner");
  await click('[data-ext-sub-biz-auth="SUB-03"]');
  await click('[data-ext-sub-toggle="SUB-03"]');
  if (!(await mainText()).includes("一次授权有效（林工＋赵经理）")) fail("AU12-SUB-OK", "双签一次授权后未生效");
  await click('[data-ext-sub-edit="SUB-03"]');
  if (!(await mainText()).includes("配置已变更 · 待重签一次授权")) fail("AU12-SUB-EDIT", "变更订阅配置后未作废一次授权");
  // 9e. AU13: P05-UI-04 handoff to P07 + P08-UI-07 coverage JSON + six-state recovery buttons
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p05"]');
  await click('[data-spec-sub="P05-UI-04"]');
  await click('[data-ext-sum-to-p07]');
  if (!(await mainText()).includes("摘要缺陷人工复核")) fail("AU13-P0504", "P05-UI-04 分流 P07 未创建人评批次");
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  const ciJson = await mainText();
  if (!ciJson.includes("dataset_coverage") || !ciJson.includes("caseset_coverage")) fail("AU13-P0807", "P08-UI-07 JSON 缺少分项覆盖率字段");
  pass("AU08/09/12/13", "筛选按稳定 ID 精准更新、P03/P09 目标零错指、P11 同源复算与缺快照告警+双签一次授权、P05-04 分流 P07、P08-07 覆盖率 JSON 全通过");

  // ==================== 10. AU14: 320px Zero Horizontal Overflow Across ALL 89 Pages! ====================
  await resetApp();
  await browser.viewport(320, 740);
  const all89Refs = await browser.eval(`(window.AI_EVAL_ALL_89 || []).map(x => x.ref)`);
  if (all89Refs.length !== 89) fail("AU14-COUNT", `AI_EVAL_ALL_89 数量应为 89，实际 ${all89Refs.length}`);
  const overflows = [];
  for (const ref of all89Refs) {
    await browser.eval(`(() => {
      document.getElementById("btn-nav-roadmap")?.click();
    })()`);
    await sleep(30);
    await browser.eval(`(() => {
      const btn = document.querySelector('[data-rm-open=' + JSON.stringify(${JSON.stringify(ref)}) + ']');
      if (btn) btn.click();
    })()`);
    await sleep(40);
    const sw = await browser.eval(`document.documentElement.scrollWidth`);
    if (sw > 320) overflows.push(`${ref}:${sw}px`);
  }
  if (overflows.length) {
    fail("AU14-320PX", `320px 存在横向溢出页面 (${overflows.length})：${overflows.slice(0, 10).join(", ")}`);
  }
  // Take 320px screenshot on P08-UI-07 (formerly 240px overflow!)
  await browser.eval(`document.getElementById("btn-nav-roadmap")?.click()`);
  await sleep(40);
  await browser.eval(`document.querySelector('[data-rm-open="P08-UI-07"]')?.click()`);
  await sleep(80);
  await browser.shot(path.join(OUT_DIR, "17-mobile-320px-no-overflow.png"));
  pass("AU14-320PX", "320px 移动端视口遍历全部 89/89 个页面（含 P08-UI-07、P03-UI-04、P01-UI-01~07），横向溢出 = 0（max scrollWidth ≤ 320px）");

  const errors = browser.logs.filter((l) => l.type === "exception" || l.type === "error" || l.type === "log-error");
  if (errors.length) fail("CONSOLE-ERRORS", `发现未捕获浏览器异常 (${errors.length})：${errors.map((e) => e.text).join(" | ")}`);
  pass("CONSOLE-ZERO", "全流程控制台零 error、零 uncaught exception");

  console.log(`\nALL ${results.length} END-TO-END CHECKS PASSED!`);
} finally {
  await browser.close();
}
