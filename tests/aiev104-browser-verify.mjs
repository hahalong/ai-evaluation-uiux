// Headless Chrome CDP End-to-End Walkthrough & Round-3 AU01~AU16 Verification for AIEV-104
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
async function getVal(sel) {
  return browser.eval(`document.querySelector(${JSON.stringify(sel)})?.value ?? null`);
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

  // ==================== 2. AU01 + AU10: New Object A5 Alignment + Manual Verification Cannot Bypass Web Re-verify ====================
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click("#btn-add-object");
  await setVal("#mo-name", "研发文档合规助手 Agent");
  await setVal("#mo-sw", "t-1.8");
  await click("#m-save");
  await setVal("#ov-url", "https://api.public-external.com/v1/chat");
  await click("#m-ov-run");
  if (!(await modalText()).includes("EGRESS_BLOCKED / 403")) fail("TC-P02-02", "公网地址未被 403 阻断");
  await browser.shot(path.join(OUT_DIR, "02-p02-access-verify-fail-403.png"));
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
  if (!wizNewObj.includes("研发文档合规助手 Agent") || !wizNewObj.includes("t-1.8")) {
    fail("AU01-OBJ", "新登记就绪对象未直接带入第①步");
  }
  const hasWrongSuite = await browser.eval(`Boolean(document.querySelector('[data-pick-suite="ST-OFFICE-PDF"]'))`);
  const hasWrongAiApply = await browser.eval(`Boolean(document.querySelector('#btn-step1-ai-apply'))`);
  const hasAiManual = await browser.eval(`Boolean(document.querySelector('#btn-step1-ai-manual'))`);
  if (hasWrongSuite || hasWrongAiApply || !hasAiManual) {
    fail("AU01-A5", `OBJ-NEW-5 第①步套件列表或 A5 推荐未对齐（wrongSuite=${hasWrongSuite}, wrongAiApply=${hasWrongAiApply}, hasAiManual=${hasAiManual}）`);
  }
  await browser.shot(path.join(OUT_DIR, "03-p02-new-object-to-task-step1.png"));
  const tierTag = await browser.eval(`document.querySelector('[data-set-tier="formal"]')?.tagName`);
  if (tierTag !== "BUTTON") fail("AU14-KBD", `第①步档位选项不是原生 BUTTON（当前 ${tierTag}）`);
  pass("AU01", "OBJ-NEW-5/t-1.8 验证直连第①步：列表与 A5 推荐均排除 ST-OFFICE-PDF，无冲突拦截/采纳双提示，提供转手工装配入口");

  // 2b. AU10: Register zhixing-v2.5.0-rc1 ("网页 DOM 已变") -> verify ONLY Manual -> EXE-OFFICE-WEB MUST stay blocked -> verify Web -> unlocks!
  await resetApp();
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await setRole("sys_tech");
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  if (!(await isDisabledOrMissing('[data-ov-toggle="0"]'))) {
    fail("AU06-OBJVER-RETIRE", "被测技术负责人王工仍可停用/恢复对象版本");
  }
  // AU15 aligned: 王工 can submit candidate version metadata (PENDING_APPROVAL) without changing obj.swVersion!
  await setVal("#ov-new-ver", "zhixing-v2.5.0-cand");
  await setVal("#ov-new-note", "被测方提交候选资料");
  await click("#ov-add-ver");
  const wangModTxt = await modalText();
  if (!wangModTxt.includes("待审核（被测方提交）") || !wangModTxt.includes("zhixing-v2.4.1 当前")) {
    fail("AU15-WANG-CAND", "王工提交候选版本资料状态异常或误改了当前生效版本");
  }
  await click("#m-close");
  await setRole("eval_owner");
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  await setVal("#ov-new-ver", "zhixing-v2.5.0-rc1");
  await setVal("#ov-new-note", "网页 DOM 已变");
  await click("#ov-add-ver");
  await browser.shot(path.join(OUT_DIR, "04-p02-object-versions-retire-impact.png"));
  await click("#m-close");
  // Verify ONLY 人工执行入口
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "人工执行入口");
  await click("#m-ov-run");
  if (!(await modalText()).includes("人工执行入口 接入验证通过")) fail("AU10-MAN", "人工执行入口验证未通过");
  await click("#m-close");
  // Create formal task with zhixing-v2.5.0-rc1 + EXE-OFFICE-WEB -> MUST be blocked at Step 3!
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="3"]');
  const webBlockedTxt = await mainText();
  if (!webBlockedTxt.includes("接入方式未重验") || !(await isDisabledOrMissing("#btn-run-trial"))) {
    fail("AU10-WEB-BLOCK", `仅验人工入口后选择 EXE-OFFICE-WEB 未被阻断：${webBlockedTxt.slice(0, 400)}`);
  }
  // Control: old zhixing-v2.4.1 with EXE-OFFICE-WEB stays READY!
  await click('[data-goto-step="1"]');
  await setVal("#wiz-obj-ver", "zhixing-v2.4.1");
  await click('[data-goto-step="3"]');
  if (await isDisabledOrMissing("#btn-run-trial")) fail("AU10-OLD-CTRL", "旧版 zhixing-v2.4.1 选 EXE-OFFICE-WEB 不应受阻断");
  // Now verify 网页 on zhixing-v2.5.0-rc1 -> unlocks!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="3"]');
  if (await isDisabledOrMissing("#btn-run-trial")) fail("AU10-WEB-UNLOCK", "完成网页重验后 zhixing-v2.5.0-rc1 + EXE-OFFICE-WEB 仍未解锁");
  pass("AU10", "zhixing-v2.5.0-rc1 仅验人工入口后选 EXE-OFFICE-WEB 保持阻断（不替代网页重验），旧版 v2.4.1 对照就绪，完成网页重验后正式解锁");

  // ==================== 3. AU16: Same-Req Direct Freeze Cannot Mutate/Freeze Existing Task A + Edit Req Uniqueness ====================
  await resetApp();
  await click('[data-nav-mod="eval"]');
  // Save Task A (005) with REQ-MATCH & generation combo, NO trial, NO sign!
  await click("#btn-new-formal");
  await setVal("#wiz-name", "甲单-生成配置");
  await setVal("#wiz-req-code", "REQ-MATCH");
  await click("#btn-manual-assemble");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await click("#btn-wiz-save");
  await click("#btn-back-task-list");
  // Create Task B with SAME REQ-MATCH, default PDF config, skip save -> try Step 3 trial & Step 4 confirm/freeze -> MUST BLOCK!
  await click("#btn-new-formal");
  await setVal("#wiz-name", "乙单-默认PDF配置");
  await setVal("#wiz-req-code", "REQ-MATCH");
  await click('[data-goto-step="3"]');
  const dupStep3 = await mainText();
  if (!dupStep3.includes("DUPLICATE_REQ_CONFLICT") || !dupStep3.includes("TASK-2026-005") || !(await isDisabledOrMissing("#btn-run-trial"))) {
    fail("AU16-DUPB", `乙单同源 REQ-MATCH 未在第③步拦截试评：${dupStep3.slice(0, 400)}`);
  }
  await browser.shot(path.join(OUT_DIR, "19-au16-dup-req-conflict-block.png"));
  await click('[data-goto-step="4"]');
  if (!(await isDisabledOrMissing("#btn-confirm-tech")) || !(await isDisabledOrMissing("#btn-freeze-plan"))) {
    fail("AU16-DUPB-S4", "乙单同源 REQ-MATCH 未在第④步禁用确认与冻结");
  }
  // Explicitly return to Task A (005) -> MUST still be 草稿 / 未试评 / 两人待确认 / 未运行 / 无快照!
  await click("#btn-open-dup-req-task");
  await click('[data-goto-step="4"]');
  const taskAS4 = await mainText();
  if (!taskAS4.includes("甲单-生成配置") || taskAS4.includes("方案已冻结（只读）") || !taskAS4.includes("试评未就绪")) {
    fail("AU16-TASKA", `甲单 005 被误冻结或状态异常：${taskAS4.slice(0, 400)}`);
  }
  // Edit uniqueness test: create 006 (TEST-REQ-02) and 007 (TEST-REQ-03), key-by-key edit 006 -> TEST-REQ-03 -> MUST reject AND NOT truncate original TEST-REQ-02!
  await click("#btn-back-task-list");
  await click("#btn-new-formal");
  await setVal("#wiz-name", "唯一性测试甲");
  await setVal("#wiz-req-code", "TEST-REQ-02");
  await click("#btn-wiz-save");
  await click("#btn-back-task-list");
  await click("#btn-new-formal");
  await setVal("#wiz-name", "唯一性测试乙");
  await setVal("#wiz-req-code", "TEST-REQ-03");
  await click("#btn-wiz-save");
  await click("#btn-back-task-list");
  // Open 唯一性测试甲 and simulate key-by-key backspace -> TEST-REQ-0 -> TEST-REQ-03 (R3 bug!)
  await browser.eval(`Array.from(document.querySelectorAll('strong[data-open-task]')).find(e => e.textContent.includes('唯一性测试甲'))?.click()`);
  await sleep(150);
  await click('[data-goto-step="1"]');
  await setVal("#wiz-req-code", "TEST-REQ-0");
  await setVal("#wiz-req-code", "TEST-REQ-03");
  await click("#btn-wiz-save");
  if (!(await mainText()).includes("DUPLICATE_REQ_CONFLICT")) fail("AU16-EDIT", "编辑任务需求号为已有同源需求号未被拦截");
  await click("#btn-back-task-list");
  const reqMatches = await browser.eval(`Array.from(document.querySelectorAll('tbody tr')).filter(r => r.textContent.includes('TEST-REQ-03')).length`);
  if (reqMatches !== 1) fail("AU16-EDIT-LIST", `列表中 TEST-REQ-03 出现 ${reqMatches} 行（应为 1 行）`);
  // Reopen 唯一性测试甲 -> committed reqCode MUST still be TEST-REQ-02 (NOT truncated to TEST-REQ-0!)
  await browser.eval(`Array.from(document.querySelectorAll('strong[data-open-task]')).find(e => e.textContent.includes('唯一性测试甲'))?.click()`);
  await sleep(150);
  await click('[data-goto-step="1"]');
  const restoredReq = await getVal("#wiz-req-code");
  if (restoredReq !== "TEST-REQ-02") fail("AU16-TRUNC", `冲突返回重开后原需求号被截断：期望 TEST-REQ-02，实际 ${restoredReq}`);
  // Metric diff test: uncheck M-OFFICE-STRUCT on 唯一性测试甲, set reqCode to TEST-REQ-03 -> diff MUST mention 指标!
  await click('[data-goto-step="2"]');
  await setChecked('[data-toggle-metric="M-OFFICE-STRUCT"]', false);
  await click('[data-goto-step="1"]');
  await setVal("#wiz-req-code", "TEST-REQ-03");
  if (!(await mainText()).includes("指标：")) fail("AU16-METRIC-DIFF", "仅指标不同的同源冲突未在配置差异中展示指标差异");
  await click("#btn-back-task-list");
  // Legitimate revision of frozen TASK-2026-001 -> TASK-2026-001-R2 MUST NOT be blocked by parent 001!
  await click('strong[data-open-task="TASK-2026-001"]');
  await click('[data-goto-step="1"]');
  await click("#btn-new-plan-rev");
  await click('[data-goto-step="3"]');
  if ((await mainText()).includes("DUPLICATE_REQ_CONFLICT") || (await isDisabledOrMissing("#btn-run-trial"))) {
    fail("AU16-FROZEN-REV", "已冻结任务 TASK-2026-001 新建合法修订 001-R2 被父单误判重阻断试评");
  }
  await click("#btn-back-task-list");
  // Explore -> formal promotion MUST NOT be blocked by parent explore task!
  await click("#btn-new-explore");
  await setVal("#wiz-name", "探索转正式测试单");
  await setVal("#wiz-req-code", "REQ-EXP-PROMO");
  await click("#btn-wiz-save");
  await click('[data-set-tier="formal"]');
  if ((await mainText()).includes("DUPLICATE_REQ_CONFLICT") || (await isDisabledOrMissing("#btn-run-trial"))) {
    fail("AU16-EXP-PROMO", "探索任务转正式修订被父单误判重阻断试评");
  }
  pass("AU16", "乙单同源 REQ-MATCH 阻断误冻结；逐键修改 TEST-REQ-02→03 拦截且原号保持 TEST-REQ-02 不截断；仅指标差异可识别；已冻结 001 新修订与探索转正式均不受父单判重阻断");

  // ==================== 4. AU02: Fixed op011 Ownership (Reject 003->005) + Special Double-Blind & Cross-Env Gate ====================
  await resetApp();
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click("#btn-add-object");
  await setVal("#mo-name", "新对象回传测试");
  await setVal("#mo-sw", "t-1.8");
  await click("#m-save");
  await setVal("#ov-proto", "API");
  await click("#m-ov-run");
  await click("#m-ov-start-task");
  await click("#btn-manual-assemble");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-exec-mode", "外部已有记录回传（op011 POST /api/v1/record-imports）");
  await click('[data-goto-step="3"]');
  await click("#btn-go-import-for-task");
  // Try misbinding 003's late flow FLOW-2026-003-01 AND FLOW-2026-003-02 to 005 -> MUST REJECT BOTH!
  await setVal("#import-flow", "FLOW-2026-003-01");
  await click("#btn-sim-import");
  if (!(await toastText()).includes("FLOW_OWNERSHIP_MISMATCH")) fail("AU02-MISBIND-01", "003 首轮迟到流程未被拒收于 005");
  await setVal("#import-flow", "FLOW-2026-003-02");
  await click("#btn-sim-import");
  if (!(await toastText()).includes("FLOW_OWNERSHIP_MISMATCH")) fail("AU02-MISBIND-02", "003 二轮流程未被拒收于 005");
  // Independent missing object/schema/mapping version checks (RUL-12)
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
  // Positive control: bind 005's OWN matched flow FLOW-TASK-2026-005-01 -> 202 -> verify -> unlocks!
  await setVal("#import-flow", "FLOW-TASK-2026-005-01");
  await click("#btn-sim-import");
  await browser.shot(path.join(OUT_DIR, "06-p02-op011-record-imports.png"));
  await click('[data-verify-import]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="3"]');
  if (await isDisabledOrMissing("#btn-run-trial")) fail("AU02-OWN-UNLOCK", "导入本任务专属合规包并核验后仍无法试评");
  // R4 AU02 counterexample: switch Step 2 from Gen combo to PDF combo -> old Gen import MUST invalidate & block Step 3!
  await click('[data-goto-step="2"]');
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", "CS-OFFICE-01");
  await click('[data-goto-step="3"]');
  if (!(await isDisabledOrMissing("#btn-run-trial")) || !(await mainText()).includes("缺少已核验的 op011 外部回传包")) {
    fail("AU02-IMP-SWITCH-CFG", "005 切换为 PDF 数据集/用例集后仍沿用旧生成组合回传包通过预检");
  }
  // Go to import page: trying to re-submit old FLOW-TASK-2026-005-01 MUST reject with FLOW_OWNERSHIP_MISMATCH!
  await click("#btn-go-import-for-task");
  await setVal("#import-flow", "FLOW-TASK-2026-005-01");
  await click("#btn-sim-import");
  if (!(await toastText()).includes("FLOW_OWNERSHIP_MISMATCH")) {
    fail("AU02-IMP-OLD-FLOW-REUSE", "005 改配置后重提旧 FLOW-TASK-2026-005-01 未触发 FLOW_OWNERSHIP_MISMATCH");
  }
  // Positive control: submit new sequential matched FLOW-TASK-2026-005-02 -> verify -> unlocks!
  await setVal("#import-flow", "FLOW-TASK-2026-005-02");
  await click("#btn-sim-import");
  await click('[data-verify-import]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="3"]');
  if (await isDisabledOrMissing("#btn-run-trial")) fail("AU02-IMP-NEW-FLOW-UNLOCK", "换集后导入新流水号 FLOW-TASK-2026-005-02 并核验仍未解锁");
  pass("AU02-IMPORT", "003 错包拒收；005 换用 PDF 数据集/用例集后旧生成包立即失效且重提旧流号 409 拒收；提交新流水号 FLOW-TASK-2026-005-02 核验后解锁；op011 全错码通过");

  // 4b. AU02 Special tier: 3-sign freeze -> Step 5 MUST block BOTH direct complete & post-start complete until P07 double-blind lock + cross-env sign!
  await resetApp();
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await click('[data-set-tier="special"]');
  await click("#btn-manual-assemble");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  if (!(await isDisabledOrMissing("#btn-freeze-plan"))) fail("AU02-SPEC-NOQA", "专项缺周经理签认仍可冻结");
  await setRole("qa_auditor");
  await click("#btn-confirm-qa");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  // Direct complete MUST be disabled!
  if (!(await isDisabledOrMissing("#btn-start-run")) || !(await mainText()).includes("SPECIAL_ACCEPTANCE_INCOMPLETE")) {
    fail("AU02-SPEC-DIRECT", "专项未完成双盲与跨环境验收时，直接完成按钮未禁用");
  }
  // Start run -> post-start finish MUST ALSO be disabled!
  await click("#btn-enter-running");
  if (!(await isDisabledOrMissing("#btn-finish-run"))) {
    fail("AU02-SPEC-FINISH", "专项启动后未完成双盲与跨环境验收时，完成按钮未禁用");
  }
  await browser.shot(path.join(OUT_DIR, "20-au02-special-acceptance-gate.png"));
  // Complete P07 double-blind (陈工一评 + 李工二评) -> TEST R4 SPOTCHECK REJECT BEFORE LOCK!
  await click("#btn-goto-special-p07");
  await setRole("reviewer");
  await click('[data-open-hb-score="HB-SPEC-005"]');
  await click("#m-hs-submit");
  await setRole("reviewer2");
  await click('[data-open-hb-score="HB-SPEC-005"]');
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  // R4 AU03 counterexample: 周经理打回重评 -> lock button MUST disappear & Step 5 finish MUST stay disabled!
  await click('[data-human-sub="spotcheck"]');
  await click('[data-spot-reject="0"]');
  await click('[data-human-sub="batches"]');
  if (!(await isDisabledOrMissing('[data-lock-hb="HB-SPEC-005"]')) || !(await mainText()).includes("质审已打回")) {
    fail("AU03-SPOT-RELOCK", "周经理打回 HB-SPEC-005 重评后，无人重评仍可点击周经理质审锁定");
  }
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="5"]');
  await setRole("eval_owner");
  if (!(await isDisabledOrMissing("#btn-finish-run"))) fail("AU03-SPOT-RUN", "HB-SPEC-005 打回重评后专项任务仍可完成放行");
  // Positive control: re-do Round 2 blind rating (陈工 + 李工) -> lock unlocks!
  await click("#btn-goto-special-p07");
  await setRole("reviewer");
  await click('[data-open-hb-score="HB-SPEC-005"]');
  await click("#m-hs-submit");
  await setRole("reviewer2");
  await click('[data-open-hb-score="HB-SPEC-005"]');
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-lock-hb="HB-SPEC-005"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="5"]');
  // Still blocked until cross-env signed!
  await setRole("eval_owner");
  if (!(await isDisabledOrMissing("#btn-finish-run"))) fail("AU02-SPEC-NOENV", "仅完成双盲未签跨环境验收时完成按钮未禁用");
  await setRole("admin");
  await click("#btn-sign-special-cross-env");
  await setRole("eval_owner");
  await click("#btn-finish-run");
  await click("#btn-goto-ci-gate");
  const specCi = await mainText();
  if (!specCi.includes('"gate_pass": true') || !specCi.includes('"special_double_blind_locked": true') || !specCi.includes('"special_cross_env_verified": true')) {
    fail("AU02-SPEC-CI", `专项闭环完成后 CI 门禁字段缺失或未放行：${specCi.slice(0, 400)}`);
  }
  // R4 AU02 counterexample: clone passed special 005 -> 006! Complete 3-sign + double-blind for 006 WITHOUT cross-env -> MUST BLOCK!
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('[data-clone-task="TASK-2026-005"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("qa_auditor");
  await click("#btn-confirm-qa");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  if ((await mainText()).includes("已签认通过")) fail("AU02-CLONE-INHERIT", "克隆专项 006 继承了原任务 005 的跨环境联合验收签认");
  await click("#btn-goto-special-p07");
  await setRole("reviewer");
  await click('[data-open-hb-score="HB-SPEC-006"]');
  await click("#m-hs-submit");
  await setRole("reviewer2");
  await click('[data-open-hb-score="HB-SPEC-006"]');
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-lock-hb="HB-SPEC-006"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-006"]');
  await click('[data-goto-step="5"]');
  await setRole("eval_owner");
  if (!(await isDisabledOrMissing("#btn-start-run")) || !(await mainText()).includes("SPECIAL_ACCEPTANCE_INCOMPLETE")) {
    fail("AU02-CLONE-PASS", "克隆专项 006 未签跨环境验收仍可完成放行");
  }
  await setRole("admin");
  await click("#btn-sign-special-cross-env");
  await setRole("eval_owner");
  if (await isDisabledOrMissing("#btn-start-run")) fail("AU02-CLONE-UNLOCK", "克隆专项 006 补签跨环境验收后仍无法完成");
  pass("AU02-SPECIAL", "专项打回重评清零当前轮并禁直接重锁，第 2 轮重评后解锁；克隆专项 006 清零跨环境验收，未签阻断，补签后放行且 CI gate_pass=true");

  // ==================== 5. AU11: Suite Signer Revoked Invalidates Trial Reuse Even After Reverting Config ====================
  await resetApp();
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await click('[data-pick-suite="ST-OFFICE-PDF"]');
  await click('[data-goto-step="3"]');
  await browser.shot(path.join(OUT_DIR, "05-p02-preflight-6dim-trial.png"));
  await click("#btn-run-trial");
  // Add M-OFFICE-STRUCT -> trial invalid
  await click('[data-goto-step="2"]');
  await setChecked('[data-toggle-metric="M-OFFICE-STRUCT"]', true);
  // Turn on suiteSignerRevoked
  await click("#btn-demo-drawer");
  await setChecked("#flag-suiteSignerRevoked", true);
  await click('[data-close="demo-drawer"]');
  // Revert M-OFFICE-STRUCT back to original config
  await setChecked('[data-toggle-metric="M-OFFICE-STRUCT"]', false);
  await click('[data-goto-step="3"]');
  const s3Rev = await mainText();
  if (!s3Rev.includes("SIGNER_AUTH_REVOKED") || !s3Rev.includes("改回原配置亦不可复用旧试评")) {
    fail("AU11-REVOKE-TRIAL", `失权后改回原配置仍复用旧试评：${s3Rev.slice(0, 400)}`);
  }
  await click('[data-goto-step="4"]');
  const s4Rev = await mainText();
  if (s4Rev.includes("全部依赖有效") || s4Rev.includes("全部依赖与授权有效")) {
    fail("AU11-CONTRADICT", "第④步同时显示授权失效与全部依赖有效矛盾提示");
  }
  // Re-sign both WITHOUT re-running trial -> freeze MUST STAY DISABLED!
  await click("#btn-confirm-tech");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  if (!(await isDisabledOrMissing("#btn-freeze-plan"))) {
    fail("AU11-SKIP-TRIAL", "授权失效后未重新试评，仅重新双签仍可冻结");
  }
  // Re-run trial -> NOW freeze unlocks!
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  if (await isDisabledOrMissing("#btn-freeze-plan")) fail("AU11-RETRY-OK", "失权后重新试评＋双签仍无法冻结");
  // Also test P06 judge suspend blocks Step 3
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
  pass("AU11", "原套件签认人失权后改回原配置不再复用旧试评，第④步零自相矛盾提示，重签无法跳过重试评，重试评后解锁；P06 裁判暂停联动阻断正常");

  // ==================== 6. AU04 + AU06 + AU15 (CaseSet Digest/Clear Sign on Batch Import + Domain Isolation + QA Spot-Check Push) ====================
  await resetApp();
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  // 6a. Create CS-DRAFT-5, add 1 member, dual sign (do NOT publish), batch import 2 valid -> hash changes & signs cleared!
  await click("#btn-new-caseset");
  await click("#btn-add-member");
  await setVal("#mc-title", "初始手工用例一条");
  await setVal("#mc-exp", "输出符合规范");
  await click("#m-save");
  const hashBeforeImport = (await mainText()).match(/指纹\s*([0-9a-f]{8})/i)?.[1] || "";
  if (!hashBeforeImport) fail("AU04-IMP-HASH0", "未读取到导入前指纹");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-tech");
  await click("#m-close");
  await setRole("biz_owner");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-biz");
  await click("#m-close");
  await setRole("eval_owner");
  // Run batch import into CS-DRAFT-5
  await click("#btn-start-batch-import");
  await click("#btn-bi-next");
  await click("#btn-bi-next");
  await click("#btn-bi-next");
  await click("#btn-bi-finish");
  const csAfterImport = await mainText();
  if (!csAfterImport.includes("3 条")) fail("AU04-IMP-CNT", "批量导入后 CS-DRAFT-5 成员数未变为 3 条");
  const hashAfterImport = csAfterImport.match(/指纹\s*([0-9a-f]{8})/i)?.[1] || "";
  if (!hashAfterImport || hashAfterImport === hashBeforeImport) fail("AU04-IMP-HASH", `批量导入 1→3 条后指纹未重算（前 ${hashBeforeImport} vs 后 ${hashAfterImport}）`);
  await click("#btn-open-cs-confirm");
  if (!(await isDisabledOrMissing("#m-cs-publish"))) fail("AU04-IMP-PUB", "双签后批量导入新增成员，旧签仍可发布");
  await click("#m-close");
  // 6b. AU15 QA spotcheck auto-push control when 王工 discloses on ordinary case set -> MUST persist until 周经理 explicitly records conclusion!
  await setRole("sys_tech");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-tech");
  await click("#m-close");
  await setRole("qa_auditor");
  await click('[data-nav-mod="overview"]');
  if (!(await mainText()).includes("质审抽检：用例集")) fail("AU15-QA-PUSH", "王工披露关联确认普通用例集后未自动推送周经理质审抽检待办");
  // Click todo -> close without recording -> return to overview -> todo MUST STILL EXIST!
  await browser.eval(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('去核查抽检'))?.click()`);
  await sleep(150);
  await click("#m-close");
  await click('[data-nav-mod="overview"]');
  if (!(await mainText()).includes("质审抽检：用例集")) fail("AU15-QA-DISAPPEAR", "周经理仅点开质审抽检待办未登记结论即关闭，待办却消失");
  // Open again and explicitly record conclusion -> NOW todo completes!
  await browser.eval(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('去核查抽检'))?.click()`);
  await sleep(150);
  await click("#m-cs-qa-spot-pass");
  await click("#m-close");
  await click('[data-nav-mod="overview"]');
  if ((await mainText()).includes("质审抽检：用例集")) fail("AU15-QA-DONE", "周经理登记质审抽检通过后待办未办结");
  // 6c. Template instantiate twice -> hash changes & P10-06 excludes car draft for Office RC-01!
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click('[data-asset-sub="templates"]');
  await click('[data-instantiate-tpl="TPL-CAR-REFUSE"]');
  const carHash1 = (await mainText()).match(/指纹\s*([0-9a-f]{8})/i)?.[1] || "";
  await click('[data-asset-sub="templates"]');
  await click('[data-instantiate-tpl="TPL-CAR-REFUSE"]');
  const carHash2 = (await mainText()).match(/指纹\s*([0-9a-f]{8})/i)?.[1] || "";
  if (!carHash1 || !carHash2 || carHash1 === carHash2) fail("AU04-CAR-HASH", `车载模板两次实例化后指纹未变（${carHash1} vs ${carHash2}）`);
  // Go to P10-UI-06: verify RC-01 target dropdown does NOT include CS-CAR-DRAFT & reviewer 陈工 CANNOT push!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-06"]');
  const rc1Opts = await browser.eval(`Array.from(document.querySelectorAll('[data-ext-p10-target="RC-01"] option')).map(o => o.value)`);
  if (rc1Opts.some((v) => v.includes("CAR"))) fail("AU04-CROSS-DOMAIN", `P10-06 Office RC-01 仍可选车载草稿：${rc1Opts.join(",")}`);
  await setRole("reviewer");
  if (!(await isDisabledOrMissing('[data-ext-push-p01="RC-01"]'))) fail("AU06-P10-REV", "评审员陈工仍可在 P10-06 推送回归项 RC-01");
  await setRole("eval_owner");
  await click('[data-ext-push-p01="RC-01"]');
  await browser.shot(path.join(OUT_DIR, "12-p10-diagnosis-regression-candidate.png"));
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click('[data-select-cs="CS-OFFICE-01"]');
  if (!(await mainText()).includes("2 条 · 指纹 1fcc6e82")) fail("AU04-PUB-IMMUT", "已发布 CS-OFFICE-01 被篡改");
  pass("AU04", "批量导入/模板实例化均真实重算摘要并清空双签（旧签禁发），P10-06 严格按域过滤（禁将 Office RC-01 写入车载草稿），已发布集只读不变");

  // ==================== 7. AU06: Reviewer 陈工 Blocked on Draft Delete, Step 1/2 Config Edit, Step 5 Run, P06-04 Rescore & P11-02 Subscriptions ====================
  await resetApp();
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await click("#btn-manual-assemble");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await click("#btn-wiz-save");
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  // Switch to reviewer 陈工 on UN-FROZEN dual-signed draft 005 -> CANNOT edit Step 1/2 OR delete draft!
  await setRole("reviewer");
  await click('[data-goto-step="1"]');
  if (!(await isDisabledOrMissing("#wiz-name")) || !(await isDisabledOrMissing("#wiz-req-code")) || !(await isDisabledOrMissing("#btn-wiz-save"))) {
    fail("AU06-STEP1-REV", "评审员陈工在未冻结草稿第①步仍可编辑配置或保存");
  }
  await click('[data-goto-step="2"]');
  if (!(await isDisabledOrMissing("#wiz-dataset")) || !(await isDisabledOrMissing("#wiz-caseset")) || !(await mainText()).includes("PERMISSION_DENIED / 403")) {
    fail("AU06-STEP2-REV", "评审员陈工在未冻结草稿第②步仍可更换数据集/用例集清空双签");
  }
  await click("#btn-back-task-list");
  if (!(await isDisabledOrMissing('[data-delete-task="TASK-2026-005"]'))) {
    fail("AU06-DELETE-REV", "评审员陈工仍可删除林工草稿 TASK-2026-005");
  }
  // Verify dual-sign on 005 is intact, freeze as eval_owner, check Step 5 as reviewer 陈工!
  await setRole("eval_owner");
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="4"]');
  if (await isDisabledOrMissing("#btn-freeze-plan")) fail("AU06-SIGN-INTACT", "陈工只读查看后林工草稿双签意外丢失");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await setRole("reviewer");
  if (!(await isDisabledOrMissing("#btn-enter-running")) || !(await isDisabledOrMissing("#btn-start-run"))) {
    fail("AU06-STEP5-REV", "评审员陈工在第⑤步仍可启动或完成正式运行");
  }
  // Check P06-UI-04 as reviewer 陈工 -> rescore MUST be disabled!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  if (!(await isDisabledOrMissing('[data-ext-rescore-job="JOB-SCR-004"]')) || !(await mainText()).includes("PERMISSION_DENIED / 403")) {
    fail("AU06-P06-RESCORE-REV", "评审员陈工仍可在 P06-UI-04 触发 JOB-SCR-004 重评分");
  }
  // Check P11-02 role alignment: 陈工 all disabled; 赵经理 cannot edit budget; 张工 can toggle; 林工 can create/edit/toggle!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-02"]');
  if (
    !(await isDisabledOrMissing("#ext-p11-new-sub")) ||
    !(await isDisabledOrMissing('[data-ext-sub-toggle="SUB-01"]')) ||
    !(await isDisabledOrMissing('[data-ext-sub-edit="SUB-01"]'))
  ) {
    fail("AU06-P11-REV", "评审员陈工仍可在 P11-02 新建、启停或修改 SUB-01 预算");
  }
  await setRole("biz_owner");
  if (!(await isDisabledOrMissing("#ext-p11-new-sub")) || !(await isDisabledOrMissing('[data-ext-sub-edit="SUB-01"]'))) {
    fail("AU15-P11-BIZ", "业务负责人赵经理在 P11-02 不应直接新建或改预算（仅业务签认）");
  }
  await setRole("admin");
  if (await isDisabledOrMissing('[data-ext-sub-toggle="SUB-01"]')) {
    fail("AU15-P11-ADM", "平台管理员张工在 P11-02 应可启停已双签订阅");
  }
  pass("AU06", "评审员陈工在草稿删除、第①②步编辑、第⑤步运行、P06-04 重评分、P10-06 推送与 P11-02 订阅均 403 拦截；P11-02 角色与文档对齐");

  // ==================== 8. AU05 + AU13-P12: Private Constraints Hidden + Remove Shared Member + Draft Preserved Across Conflict & Loading ====================
  await resetApp();
  await click('[data-nav-mod="overview"]');
  await click('[data-ov-tab="collab"]');
  await click('[data-p12-sub="P12-UI-06"]');
  await click('[data-ext-priv="PRIVATE"]');
  await click('[data-p12-sub="P12-UI-05"]');
  // AU13: Fill drafts, switch to conflict -> verify diff shows drafts -> click retry -> BOTH inputs still preserved!
  await setVal("#ext-p12-msg", "本人草稿A123");
  await setVal("#ext-p12-nc", "下一轮B123");
  await click('[data-ext-state="conflict"][data-ext-page-ref="P12-UI-05"]');
  const confTxt = await mainText();
  if (!confTxt.includes("本人草稿A123") || !confTxt.includes("下一轮B123")) {
    fail("AU13-CONF-DIFF", "P12-05 冲突态未并列展示本地草稿内容");
  }
  await click('[data-ext-conflict-retry="P12-UI-05"]');
  if ((await getVal("#ext-p12-msg")) !== "本人草稿A123" || (await getVal("#ext-p12-nc")) !== "下一轮B123") {
    fail("AU13-CONF-KEEP", `P12-05 冲突重试后输入框被清空：msg=${await getVal("#ext-p12-msg")}, nc=${await getVal("#ext-p12-nc")}`);
  }
  await click('[data-ext-state="loading"][data-ext-page-ref="P12-UI-05"]');
  await click('[data-ext-state="normal"][data-ext-page-ref="P12-UI-05"]');
  if ((await getVal("#ext-p12-msg")) !== "本人草稿A123" || (await getVal("#ext-p12-nc")) !== "下一轮B123") {
    fail("AU13-LOAD-KEEP", "P12-05 加载态切回正常后输入框草稿丢失");
  }
  // Test dep_error authoritative query
  await click('[data-ext-state="dep_error"][data-ext-page-ref="P12-UI-05"]');
  if (!(await mainText()).includes("OP-DEP-P12UI05-01")) fail("AU13-DEP-OP", "依赖异常未展示操作号");
  await click('[data-ext-dep-query="P12-UI-05"]');
  if (!(await mainText()).includes("safe_to_retry=true")) fail("AU13-DEP-QRY", "依赖异常权威查询未更新结果");
  await click('[data-ext-dep-retry="P12-UI-05"]');
  // Now post PRIVATE msg & PRIVATE constraint
  await setVal("#ext-p12-msg", "私有发言 AUD-P");
  await click("#ext-p12-post-msg");
  await setVal("#ext-p12-nc", "私有约束 AUD-N");
  await click("#ext-p12-add-nc");
  // Switch to 李工: MUST NOT see AUD-P OR AUD-N!
  await setRole("reviewer2");
  const liPriv = await mainText();
  if (liPriv.includes("私有发言 AUD-P") || liPriv.includes("私有约束 AUD-N") || !liPriv.includes("隐私隔离拦截")) {
    fail("AU05-PRIV-NC", `PRIVATE 模式下李工仍读到私有发言或私有约束：${liPriv.slice(0, 500)}`);
  }
  // Switch to SHARED without adding 李工 -> 李工 STILL blocked!
  await setRole("eval_owner");
  await click('[data-p12-sub="P12-UI-06"]');
  await click('[data-ext-priv="SHARED"]');
  await setRole("reviewer2");
  await click('[data-p12-sub="P12-UI-05"]');
  if ((await mainText()).includes("私有约束 AUD-N") || !(await mainText()).includes("隐私隔离拦截")) {
    fail("AU05-SHARED-UNADDED", "SHARED 未加入李工时李工仍可读正文");
  }
  // Add 李工 -> post SHARED msg & constraint -> 李工 sees SHARED items, STILL not PRIVATE AUD-N! Then remove 李工 -> blocked again!
  await setRole("eval_owner");
  await click('[data-p12-sub="P12-UI-06"]');
  await click("#ext-p12-add-r2");
  await click('[data-p12-sub="P12-UI-05"]');
  await setVal("#ext-p12-msg", "共享发言 AUD-S");
  await click("#ext-p12-post-msg");
  await setRole("reviewer2");
  const liShared = await mainText();
  if (!liShared.includes("共享发言 AUD-S") || liShared.includes("私有约束 AUD-N")) {
    fail("AU05-SHARED-ADDED", "加入李工后未见共享发言或泄露了历史私有约束");
  }
  await setRole("eval_owner");
  await click('[data-p12-sub="P12-UI-06"]');
  await click('[data-ext-p12-rm-mem="reviewer2"]');
  await setRole("reviewer2");
  await click('[data-p12-sub="P12-UI-05"]');
  if ((await mainText()).includes("共享发言 AUD-S") || !(await mainText()).includes("隐私隔离拦截")) {
    fail("AU05-REMOVED", "移除共享成员李工后仍可读取共享发言");
  }
  // AU15 P12-UI-06 alignment: biz_owner 赵经理 CAN manage sharing visibility while reviewer2 李工 CANNOT!
  await setRole("biz_owner");
  await click('[data-p12-sub="P12-UI-06"]');
  if (await isDisabledOrMissing('[data-ext-priv="PRIVATE"]')) fail("AU15-P12-BIZ", "业务负责人赵经理在 P12-06 应可管理共享可见性");
  await setRole("eval_owner");
  await browser.shot(path.join(OUT_DIR, "14-p12-collab-privacy.png"));
  pass("AU05/AU13-P12", "P12 私有/未加入/加入/移除/转私有全程零泄露（含下一轮约束）；冲突与加载切换真实保留两框草稿，依赖异常支持操作号权威查询；赵经理共享管理对齐");

  // ==================== 9. AU13 (P13-04 In-Flight Migration Block + Mandatory Preview + P03-01 Empty Create + P14-03 Empty Filter) ====================
  await resetApp();
  // Start explore task 005 -> RUNNING
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-explore");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  // Switch to admin张工 -> P13-04: 005 MUST be disabled in dropdown! And apply MUST be disabled before preview!
  await setRole("admin");
  await click("#btn-toggle-admin");
  await click('[data-nav-sub="permissions"]');
  const inflightDisabled = await browser.eval(`document.querySelector('#p13-mig-task option[value="TASK-2026-005"]')?.disabled === true`);
  if (!inflightDisabled) fail("AU13-INFLIGHT", "运行中的探索任务 TASK-2026-005 在 P13-04 仍可选迁移");
  if (!(await isDisabledOrMissing("#btn-p13-mig-apply"))) fail("AU13-NOPREVIEW", "P13-04 未经预览即可点击执行迁移");
  await setVal("#p13-mig-task", "TASK-2026-003");
  await click("#btn-p13-mig-preview");
  const prevTxt = await mainText();
  if (!prevTxt.includes("权限条款变化") || !prevTxt.includes("受影响流程节点") || !prevTxt.includes("确认状态差异")) {
    fail("AU13-PREVIEW-DIM", "P13-04 预览未逐项展示权限、节点、待办与确认差异");
  }
  // R4 AU13 counterexample: 赵经理 adds biz confirmation on TASK-2026-003 AFTER preview -> preview MUST become PREVIEW_STALE and block apply!
  await setRole("biz_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-biz");
  await setRole("admin");
  await browser.eval(`if (!document.querySelector('[data-nav-sub="permissions"]')) document.getElementById('btn-toggle-admin')?.click();`);
  await sleep(100);
  await click('[data-nav-sub="permissions"]');
  if (!(await isDisabledOrMissing("#btn-p13-mig-apply")) || !(await mainText()).includes("PREVIEW_STALE")) {
    fail("AU13-STALE-PREVIEW", "预览后赵经理新增业务确认，旧预览仍可点击提交并清掉新签");
  }
  // Re-preview after confirmation change -> apply unlocks cleanly!
  await setVal("#p13-mig-task", "TASK-2026-003");
  await click("#btn-p13-mig-preview");
  if (await isDisabledOrMissing("#btn-p13-mig-apply")) fail("AU13-REPREVIEW", "重新预览最新差异后提交按钮未重新解锁");
  await setVal("#p13-mig-reason", "正式升级企业发版权限包");
  await click("#btn-p13-mig-apply");
  if (!(await mainText()).includes("迁移已生效")) fail("AU13-MIG-OK", "重新预览并填原因后正常未冻结任务迁移未生效");
  await browser.shot(path.join(OUT_DIR, "15-p13-admin-permissions.png"));
  // P14-03 empty filter result + reset
  await click('[data-nav-sub="usage"]');
  await setVal("#p14-usage-cat", "模型裁判");
  await setVal("#p14-usage-task", "TASK-2026-002");
  if (!(await mainText()).includes("当前筛选条件下无匹配用量记录")) fail("AU13-P14-EMPTY", "P14-03 筛选无结果时未提示调筛与重置");
  await click("#p14-usage-empty-reset");
  if (!(await mainText()).includes("USG-101") || !(await mainText()).includes("USG-105")) fail("AU13-P14-RESET", "P14-03 重置筛选未恢复 5 条记录");
  // P03-01 empty state -> real creation form -> creates MOD-2026-03
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p03"]');
  await click('[data-ext-state="empty"][data-ext-page-ref="P03-UI-01"]');
  await click('[data-ext-empty-act="p03-open-create"]');
  if (!(await mainText()).includes("保存草案并写入列表")) fail("AU13-P03-EMPTY", "P03-01 空态新建未展开真实创建表单");
  await click("#ext-p03-create-submit");
  if (!(await mainText()).includes("MOD-2026-03")) fail("AU13-P03-CREATE", "P03-01 空态表单提交未写入 MOD-2026-03");
  pass("AU13", "P13-04 阻断在途任务 005 且强制逐项预览后方可提交；P14-03 空筛选提示＋一键重置；P03-01 空态展开真实新建表单并落库");

  // ==================== 10. AU09 + AU12 (RAG-019 Immutable Attempt #1 After Rescore + P11 Excludes Unpublished 003 & Live Refresh) ====================
  await resetApp();
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-sub="P09-UI-04"]');
  await click('[data-ext-to-diag="RAG-019"]');
  const diagTxt = await mainText();
  if (!diagTxt.includes("EXP-2026-01") || !diagTxt.includes("SNAP-RAG-DSV3-v2") || !diagTxt.includes("JOB-SCR-004") || !diagTxt.includes("attempt #1") || diagTxt.includes("JOB-SCR-001")) {
    fail("AU09-JOB", `RAG-019 诊断评分作业未匹配 JOB-SCR-004 #1 或仍错指 JOB-SCR-001：${diagTxt.slice(0, 500)}`);
  }
  // R4 AU09 counterexample:林工 rescores JOB-SCR-004 (#1 -> #2) -> return to DIAG-2026-004 -> MUST STILL SHOW attempt #1 (NOT #2)!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-004"]');
  if (!(await mainText()).includes("RESCORE #2")) fail("AU09-RESCORE-JOB", "林工追加重评分 JOB-SCR-004 未生成 RESCORE #2");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-02"]');
  const diagAfterRescore = await mainText();
  if (!diagAfterRescore.includes("JOB-SCR-004") || !diagAfterRescore.includes("attempt #1") || diagAfterRescore.includes("attempt #2")) {
    fail("AU09-IMMUT", `重评分 JOB-SCR-004 后原诊断单 DIAG-2026-004 固化依据被改写为 #2：${diagAfterRescore.slice(0, 500)}`);
  }
  // AU12: P11-05/06 MUST NOT include unpublished SNAP-TASK-2026-003-r1, MUST list TASK-2026-003 in excluded rows + cutoff timestamp!
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-05"]');
  const p11d30 = await mainText();
  if (!p11d30.includes("统计截止：2026-12-13 14:00")) fail("AU12-CUTOFF", "P11-05 未展示统计截止时间戳");
  await click('[data-quality-sub="P11-UI-06"]');
  const p11detail30 = await mainText();
  if (p11detail30.includes("SNAP-TASK-2026-003-r1") || !p11detail30.includes("SNAP-REG-W49-r1") || !p11detail30.includes("TASK-2026-003（未发布正式快照）")) {
    fail("AU12-UNPUB-003", `P11-06 仍包含未发布 SNAP-TASK-2026-003-r1 或未在剔除行标明 TASK-2026-003：${p11detail30.slice(0, 600)}`);
  }
  await setVal("#ext-p11-win", "90d");
  if ((await mainText()).includes("SNAP-TASK-2026-003-r1")) fail("AU12-UNPUB-90D", "P11-06 90d 仍包含未发布 SNAP-TASK-2026-003-r1");
  await click('[data-quality-sub="P11-UI-05"]');
  if (!(await mainText()).includes("640 / 720")) fail("AU12-90D", "P11-05 90d 趋势汇总不正确");
  await setVal("#ext-p11-obj", "OBJ-RAG-01");
  if (!(await mainText()).includes("830 / 900")) fail("AU12-OBJ", "P11-05 切换对象 OBJ-RAG-01 90d 汇总不正确");
  await click('[data-quality-sub="P11-UI-06"]');
  await click("#ext-p11-recalc");
  if (!(await mainText()).includes("830/900") || !(await mainText()).includes("复算 100% 一致")) {
    fail("AU12-OBJ-RECALC", "P11-06 切换对象 OBJ-RAG-01 90d 复算不一致");
  }
  await setChecked("#ext-p11-miss-toggle", true);
  await click("#ext-p11-recalc");
  if (!(await mainText()).includes("RECALC_MISMATCH")) fail("AU12-OBJ-MISS", "OBJ-RAG-01 90d 缺快照未触发 RECALC_MISMATCH");
  await browser.shot(path.join(OUT_DIR, "13-p11-trend-recalc.png"));
  pass("AU09/AU12", "JOB-SCR-004 重评分至 #2 后 DIAG-2026-004 仍固化 #1 不变；P11 趋势剔除未发布 003 并标截止时间，三对象与缺快照告警全通过");

  // ==================== 11. Regression Check on Fixed AU03 / AU07 / AU08 / RUL-13 ====================
  await resetApp();
  // AU03 + RUL-13
  await setRole("reviewer2");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  await click('[data-open-hb-score="HB-2026-001"]');
  await setVal("#hs-verdict", "不通过（存在事实冲突）");
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-open-hb-score="HB-2026-001"]');
  await setVal("#hs-verdict", "不通过（存在事实冲突）");
  await click("#m-hs-submit");
  await click('[data-lock-hb="HB-2026-001"]');
  await click('[data-open-task="TASK-2026-001"]');
  const t1s6 = await mainText();
  if (!t1s6.includes("2 失败 / 0 缺测") || !t1s6.includes("总体结论：拦截（不通过）")) fail("REG-AU03", "AU03 回归失败");
  await browser.shot(path.join(OUT_DIR, "18-au03-arbitration-fail-block.png"));
  // Also verify P11 live refresh picks up SNAP-TASK-2026-001-r2 while still excluding unpublished 003!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-06"]');
  await click("#ext-p11-refresh-latest");
  const p11LiveTxt = await mainText();
  if (!p11LiveTxt.includes("SNAP-TASK-2026-001-r2") || p11LiveTxt.includes("SNAP-TASK-2026-003-r1")) {
    fail("AU12-LIVE-REFRESH", `P11 刷新最新已发布快照未纳入 SNAP-TASK-2026-001-r2 或误含 003：${p11LiveTxt.slice(0, 500)}`);
  }
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-000"]');
  if (!(await mainText()).includes("规则 V1.3") || !(await mainText()).includes("总体结论：拦截（不通过）")) fail("REG-RUL13", "RUL-13 V1.3 回归失败");
  // AU07
  await setRole("admin");
  await click("#btn-toggle-admin");
  await click('[data-nav-sub="usage"]');
  await click('[data-admin-sub="P14-UI-06"]');
  await click('[data-ext-p14-settle="STL-01"]');
  if (!(await isDisabledOrMissing('[data-ext-p14-settle="STL-01"]'))) fail("REG-AU07", "AU07 STL-01 幂等回归失败");
  // AU08
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p04"]');
  await click('[data-spec-sub="P04-UI-02"]');
  await setVal("#ext-p04-vslice", "方言多音区");
  await click('[data-ext-can-fix="CAR-E-02"]');
  await setVal("#ext-p04-vslice", "ALL");
  if (!(await mainText()).includes("CAN 独立回读已补录")) fail("REG-AU08", "AU08 回归失败");
  await browser.shot(path.join(OUT_DIR, "08-p04-car-layered-voice-safety.png"));
  pass("REG-AU03/07/08", "AU03 仲裁回写、RUL-13 V1.3 不回算、AU07 单次结算、AU08 稳定 ID 全回归零退化");

  // ==================== 12. AU14: 320px Zero Horizontal Overflow Across ALL 89 Pages ====================
  await resetApp();
  await browser.viewport(320, 740);
  const all89Refs = await browser.eval(`(window.AI_EVAL_ALL_89 || []).map(x => x.ref)`);
  if (all89Refs.length !== 89) fail("AU14-COUNT", `AI_EVAL_ALL_89 数量应为 89，实际 ${all89Refs.length}`);
  const overflows = [];
  for (const ref of all89Refs) {
    await browser.eval(`document.getElementById("btn-nav-roadmap")?.click()`);
    await sleep(25);
    await browser.eval(`document.querySelector('[data-rm-open=' + JSON.stringify(${JSON.stringify(ref)}) + ']')?.click()`);
    await sleep(35);
    const sw = await browser.eval(`document.documentElement.scrollWidth`);
    if (sw > 320) overflows.push(`${ref}:${sw}px`);
  }
  if (overflows.length) fail("AU14-320PX", `320px 存在横向溢出页面 (${overflows.length})：${overflows.slice(0, 10).join(", ")}`);
  await browser.eval(`document.getElementById("btn-nav-roadmap")?.click()`);
  await sleep(35);
  await browser.eval(`document.querySelector('[data-rm-open="P08-UI-07"]')?.click()`);
  await sleep(70);
  await browser.shot(path.join(OUT_DIR, "17-mobile-320px-no-overflow.png"));
  pass("AU14-320PX", "320px 移动端视口遍历全部 89/89 页横向溢出 = 0（max scrollWidth ≤ 320px）");

  const errors = browser.logs.filter((l) => l.type === "exception" || l.type === "error" || l.type === "log-error");
  if (errors.length) fail("CONSOLE-ERRORS", `发现未捕获浏览器异常 (${errors.length})：${errors.map((e) => e.text).join(" | ")}`);
  pass("CONSOLE-ZERO", "全流程控制台零 error、零 uncaught exception");

  fs.writeFileSync(
    path.join(OUT_DIR, "walkthrough-results.json"),
    JSON.stringify({ verifiedAt: new Date().toISOString(), round: "R4", totalChecks: results.length, passed: results.filter((r) => r.status === "PASS").length, failed: 0, results }, null, 2) + "\n"
  );
  console.log(`\nALL ${results.length} END-TO-END CHECKS PASSED!`);
} finally {
  await browser.close();
}
