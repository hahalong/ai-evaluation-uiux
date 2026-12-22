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

let browser;
for (let attempt = 0; attempt < 3; attempt++) {
  try {
    browser = await launch({ port: 9400 + ((process.pid + attempt * 17) % 400), width: 1440, height: 960 });
    break;
  } catch (err) {
    if (attempt === 2) throw err;
    await sleep(1000);
  }
}

// Capture the settled page after transient messages have been read by assertions.
async function capturePage(name) {
  for (let n = 0; n < 45 && await exists("#toast-root .toast"); n++) await sleep(100);
  await browser.shot(path.join(OUT_DIR, name));
}

async function click(sel) {
  if (sel === '[data-eval-tab="specialists"]') {
    await click('[data-nav-mod="quality"]');
    return click('[data-quality-tab="specialists"]');
  }
  if (sel === '[data-asset-sub="scorejobs"]') {
    await click('[data-nav-mod="eval"]');
    await click('[data-eval-tab="runs"]');
    return click('[data-runs-sub="scorejobs"]');
  }
  if (sel === '[data-asset-sub="drift"]') {
    await click('[data-nav-mod="quality"]');
    await click('[data-quality-tab="continuous"]');
    return click('[data-quality-sub="P06-UI-06"]');
  }
  if (sel === '[data-runs-sub="ciapi"]') {
    await click('[data-nav-mod="quality"]');
    await click('[data-quality-tab="continuous"]');
    return click('[data-quality-sub="P08-UI-07"]');
  }
  if (sel === '[data-runs-sub="operations"]') {
    if (!await exists('[data-nav-sub="ops"]')) await click("#btn-toggle-admin");
    await click('[data-nav-sub="ops"]');
    return click('[data-admin-sub="P15-UI-02"]');
  }
  if (sel.startsWith('[data-eval-tab=') && !await exists(sel)) {
    await click('[data-nav-mod="eval"]');
  }
  if (sel.startsWith('[data-runs-sub=') && !await exists(sel)) {
    await click('[data-nav-mod="eval"]');
    await click('[data-eval-tab="runs"]');
  }
  if ((sel.startsWith('[data-asset-cat=') || sel.startsWith('[data-asset-sub=')) && !await exists(sel)) {
    await click('[data-nav-mod="assets"]');
  }
  if (sel.startsWith('[data-quality-tab=') && !await exists(sel)) {
    await click('[data-nav-mod="quality"]');
  }
  if ((sel === "#m-close" || sel === "#m-cancel") && !await exists(sel)) sel = "#review-close";
  if (["#btn-add-member","#btn-open-cs-confirm"].includes(sel) && await exists("#meta-name")) {
    await setVal("#meta-name", "普通评测用例集");
    await click("#review-submit");
  }
  if (sel === "#m-save" && await exists("#mc-title")) {
    await setVal("#mc-input", "合成合同");
    await setVal("#mc-steps", "检查合同条款");
    if (!await exists("#m-save")) sel = "#review-submit";
  }
  if (sel === "#btn-confirm-qa") sel = "#confirmQA";
  if (sel === "#m-save") {
    const isObjForm = await browser.eval(`Boolean(document.querySelector("#objectName") && document.querySelector("#review-submit"))`);
    if (isObjForm) {
      const beforeIds = await browser.eval(`Array.from(document.querySelectorAll('[data-verify-obj]')).map(e => e.dataset.verifyObj)`);
      await click("#review-submit");
      const newObjId = await browser.eval(`(() => {
        const before = ${JSON.stringify(beforeIds)};
        const all = Array.from(document.querySelectorAll('[data-verify-obj]')).map(e => e.dataset.verifyObj);
        return all.find(id => !before.includes(id)) || all[all.length - 1] || null;
      })()`);
      if (newObjId) await click(`[data-verify-obj="${newObjId}"]`);
      return;
    }
  }
  if (sel === "#btn-sim-import") {
    const inQuickModal = await browser.eval(`Boolean(document.querySelector("#btn-op011-register"))`);
    if (inQuickModal) {
      await click("#btn-op011-register");
      return;
    }
  }
  if (sel === "#m-hs-submit") {
    if (await exists("#award")) return click("#review-submit");
    const inUnifiedBlind = await browser.eval(`Boolean(document.querySelector("#verdict") && document.querySelector("#review-submit"))`);
    if (inUnifiedBlind) {
      await click("#review-submit");
      return;
    }
  }
  if (sel === "#m-cs-tech" || sel === "#m-cs-biz") {
    const hasDirect = await browser.eval(`Boolean(document.querySelector(${JSON.stringify(sel)}))`);
    if (!hasDirect) {
      const hasSend = await browser.eval(`(() => { const b = document.querySelector("#send"); return Boolean(b && !b.disabled); })()`);
      if (hasSend) await click("#send");
      const hasDisclose = await browser.eval(`Boolean(document.querySelector("#c01-disclose"))`);
      if (hasDisclose) {
        await browser.eval(`(() => {
          const cb = document.querySelector("#c01-disclose");
          if (cb && !cb.checked) cb.click();
          const note = document.querySelector("#c01-note");
          if (note && !note.value) { note.value = "已披露兼任被测系统技术负责人利益关联并接受质审抽检"; note.dispatchEvent(new Event("input", { bubbles: true })); }
        })()`);
      }
      await click("#sign");
      return;
    }
  }
  if (sel === "#m-cs-publish") {
    const hasDirect = await browser.eval(`Boolean(document.querySelector("#m-cs-publish"))`);
    if (!hasDirect) sel = "#publish";
  }
  let ok = false;
  for (let i = 0; i < 12; i++) {
    ok = await browser.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(sel)});
      if (!el || el.disabled) return false;
      el.click();
      return true;
    })()`);
    if (ok) break;
    await sleep(120);
  }
  if (!ok) throw new Error(`Click failed or disabled: ${sel} ${(await modalText()).slice(-300)} ${(await mainText()).slice(-550)} ${await toastText()} ${JSON.stringify(browser.logs.slice(-2))}`);
  await sleep(2);
  if (sel.includes("data-nav-mod") || sel.includes("data-eval-tab") || sel.includes("data-nav-sub") || sel.includes("data-open-task") || sel === "#btn-back-task-list" || sel === "#btn-nav-roadmap" || sel === "#btn-wiz-done") {
    const hasDiscard = await browser.eval(`Boolean(document.querySelector("#discard"))`);
    if (hasDiscard) {
      await browser.eval(`document.querySelector("#discard")?.click()`);
      await sleep(2);
    }
  }
}
async function isDisabledOrMissing(sel) {
  if (sel === "#btn-confirm-qa") sel = "#confirmQA";
  if (sel === "#m-cs-publish") {
    const hasDirect = await browser.eval(`Boolean(document.querySelector("#m-cs-publish"))`);
    if (!hasDirect) sel = "#publish";
  }
  return browser.eval(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    return !el || Boolean(el.disabled);
  })()`);
}
async function exists(sel) {
  if (sel === "#btn-confirm-qa") sel = "#confirmQA";
  return browser.eval(`Boolean(document.querySelector(${JSON.stringify(sel)}))`);
}
async function setVal(sel, val) {
  if (sel === "#mo-name") sel = "#objectName";
  if (sel === "#mo-sw") sel = "#sw";
  if (sel === "#wiz-exec-mode" && String(val).includes("外部已有记录回传")) {
    if (!await getVal("#prepare")) {
      await click('[data-goto-step="1"]');
      await setVal("#path", "已有记录接收");
      if (await exists("#m-path-confirm")) await click("#m-path-confirm");
      await setVal("#prepare", "合成 v1 · 已授权 · 离线评测");
      await click('[data-goto-step="2"]');
    }
    val = "离线评测（上传结果评测）";
  }
  if (sel === "#import-task" || sel === "#import-flow" || sel === "#import-outcome") {
    const needOpen = await browser.eval(`!document.querySelector(${JSON.stringify(sel)})`);
    if (needOpen) {
      const canOpen = await browser.eval(`(() => { const b = document.querySelector("#btn-sim-import"); return Boolean(b && !b.disabled); })()`);
      if (!canOpen) return;
      await click("#btn-sim-import");
      await browser.eval(`document.querySelector("#manifest-quick-box")?.setAttribute("open", "")`);
    }
    if (sel === "#import-outcome" && val === "pass") val = "ok";
  }
  if (sel === "#hs-verdict") {
    if (await exists("#award")) {
      await setVal("#award", val.includes("不通过") ? "不通过（扣分）" : val);
      return setVal("#reason", val);
    }
    const inUnifiedBlind = await browser.eval(`Boolean(document.querySelector("#verdict") && document.querySelector("#point0"))`);
    if (inUnifiedBlind) {
      if (String(val).includes("不通过")) {
        await setVal("#point0", "3");
        await browser.eval(`(() => { const c = document.querySelector("#cite0"); if (c && !c.value) { c.value = ${JSON.stringify(val)}; c.dispatchEvent(new Event("input", { bubbles: true })); } })()`);
      } else {
        await setVal("#point0", "5");
        await setVal("#point1", "5");
      }
      return;
    }
  }
  if (sel === "#hs-reason") {
    const inUnifiedBlind = await browser.eval(`Boolean(document.querySelector("#cite0"))`);
    if (inUnifiedBlind) sel = "#cite0";
  }
  const ok = await browser.eval(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el) return false;
    el.value = ${JSON.stringify(val)};
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  })()`);
  if (!ok) throw new Error(`setVal failed: ${sel}`);
  await sleep(2);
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
  await sleep(2);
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
async function sendForDisclosure() {
  await click("#btn-open-cs-confirm");
  await setVal("#cs-tech-signer", "sys_tech");
  await click("#send");
  await click("#review-close");
}
async function setRole(r) {
  await setVal("#role-select", r);
  const hasLeaveModal = await browser.eval(`Boolean(document.querySelector("#discard") && document.querySelector("#review-submit"))`);
  if (hasLeaveModal) {
    await browser.eval(`document.querySelector("#review-submit")?.click()`);
    await sleep(2);
    const stillOpen = await browser.eval(`Boolean(document.querySelector("#discard"))`);
    if (stillOpen) {
      await browser.eval(`document.querySelector("#discard")?.click()`);
      await sleep(2);
    }
  }
}
let resetSeq = 0;
async function resetApp() {
  const prevToken = `prev-${++resetSeq}`;
  try {
    await browser.eval(`document.querySelector("#btn-reset-demo")?.click()`);
    await sleep(60);
    await browser.eval(`window.__aievVerifyToken = ${JSON.stringify(prevToken)}`);
  } catch {}
  await browser.goto(`${ENTRY}?r=${resetSeq}`, { wait: 10, settle: 10 });
  for (let i = 0; i < 60; i++) {
    const ready = await browser.eval(`window.__aievVerifyToken !== ${JSON.stringify(prevToken)} && Boolean(document.getElementById("btn-nav-roadmap")) && Boolean(document.querySelector('[data-nav-mod="eval"]'))`);
    if (ready) break;
    await sleep(150);
  }
  await sleep(2);
}

try {
  await resetApp();

  // ==================== 1. 89-Page Directory & Zero Wireframe ====================
  await click("#btn-nav-roadmap");
  const rmTxt = await mainText();
  if (!rmTxt.includes("线框页：0 / 89") || !rmTxt.includes("89 / 89")) {
    fail("89-INDEX", "89 页总览未显示 0 线框与 89/89 高保真");
  }
  await capturePage("01-all-89-pages-zero-wireframe.png");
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
  const egressMod = await modalText();
  if (!egressMod.includes("不在内网允许访问清单内") || /EGRESS_BLOCKED|403/.test(egressMod)) fail("TC-P02-02", `公网地址未被拦截或泄露技术错码：${egressMod}`);
  await capturePage("02-p02-access-verify-fail-403.png");
  await setVal("#ov-proto", "容器");
  await setVal("#ov-url", "registry.baic.local/cockpit/agent:latest");
  await click("#m-ov-run");
  const digestMod = await modalText();
  if (!digestMod.includes("必须填写固定摘要") || /DIGEST_REQUIRED|422/.test(digestMod)) fail("AU10-PROTO", `容器缺 sha256 摘要未被拦截或泄露技术错码：${digestMod}`);
  await setVal("#ov-proto", "人工执行入口");
  await setVal("#ov-extra", "");
  await click("#m-ov-run");
  const manMod = await modalText();
  if (!manMod.includes("必须先登记取证模板编号") || /EVIDENCE_TEMPLATE_REQUIRED|422/.test(manMod)) fail("AU10-PROTO", `人工入口缺取证模板未被拦截或泄露技术错码：${manMod}`);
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
  await capturePage("03-p02-new-object-to-task-step1.png");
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
  await capturePage("04-p02-object-versions-retire-impact.png");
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
  if (!dupStep3.includes("需求编号重复") || !dupStep3.includes("TASK-2026-005") || dupStep3.includes("DUPLICATE_REQ_CONFLICT") || !(await isDisabledOrMissing("#btn-run-trial"))) {
    fail("AU16-DUPB", `乙单同源 REQ-MATCH 未在第③步拦截试评或仍暴露技术错码：${dupStep3.slice(0, 400)}`);
  }
  await capturePage("19-au16-dup-req-conflict-block.png");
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
  if (!(await mainText()).includes("需求编号重复")) fail("AU16-EDIT", "编辑任务需求号为已有同源需求号未被拦截");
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
  if ((await mainText()).includes("需求编号重复") || (await isDisabledOrMissing("#btn-run-trial"))) {
    fail("AU16-FROZEN-REV", "已冻结任务 TASK-2026-001 新建合法修订 001-R2 被父单误判重阻断试评");
  }
  await click("#btn-back-task-list");
  // Explore -> formal promotion MUST NOT be blocked by parent explore task!
  await click("#btn-new-explore");
  await setVal("#wiz-name", "探索转正式测试单");
  await setVal("#wiz-req-code", "REQ-EXP-PROMO");
  await click("#btn-wiz-save");
  await click('[data-set-tier="formal"]');
  if ((await mainText()).includes("需求编号重复") || (await isDisabledOrMissing("#btn-run-trial"))) {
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
  // Try misbinding 003's late flow FLOW-2026-003-01 AND FLOW-2026-003-02 to 005 -> MUST REJECT BOTH with plain Chinese!
  await setVal("#import-flow", "FLOW-2026-003-01");
  await click("#btn-sim-import");
  const mis1 = await toastText();
  if (!mis1.includes("与当前所选任务配置不一致") || /409|FLOW_OWNERSHIP_MISMATCH/.test(mis1)) fail("AU02-MISBIND-01", `003 首轮迟到流程拒收异常或暴露技术错码：${mis1}`);
  await setVal("#import-flow", "FLOW-2026-003-02");
  await click("#btn-sim-import");
  const mis2 = await toastText();
  if (!mis2.includes("与当前所选任务配置不一致") || /409|FLOW_OWNERSHIP_MISMATCH/.test(mis2)) fail("AU02-MISBIND-02", `003 二轮流程拒收异常或暴露技术错码：${mis2}`);
  // Independent missing object/schema/mapping version checks (RUL-12) — plain Chinese user-facing messages
  for (const [val, expectedPhrase] of [
    ["ERR_MISSING_OBJ_VER", "缺少被测对象版本号"],
    ["ERR_MISSING_SCHEMA_VER", "缺少解析规范版本号"],
    ["ERR_MISSING_MAPPING_VER", "缺少字段映射版本号"],
    ["ERR_IDEM_CONFLICT", "提交校验编号前后不一致"],
    ["ERR_DIFF_PAYLOAD_409", "数据包内容发生了变化"],
    ["ERR_SCOPE_403", "超出当前项目或业务域的授权范围"],
    ["ERR_DIGEST_422", "文件完整性校验不符"],
    ["", "归属不明"],
  ]) {
    await setVal("#import-flow", val);
    await click("#btn-sim-import");
    const tt = await toastText();
    if (!tt.includes(expectedPhrase) || /400|403|409|422|MISSING_|CONFLICT|PERMISSION_DENIED|EVIDENCE_DIGEST/.test(tt)) {
      fail("RUL12-OP011", `op011 ${val} 未返回白话提示「${expectedPhrase}」或泄露技术错码，实际：${tt}`);
    }
  }
  // Positive control: bind 005's OWN matched flow FLOW-TASK-2026-005-01 -> 202 -> verify -> unlocks!
  await setVal("#import-flow", "FLOW-TASK-2026-005-01");
  await click("#btn-sim-import");
  await capturePage("06-p02-op011-record-imports.png");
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
  if (!(await isDisabledOrMissing("#btn-run-trial")) || !(await mainText()).includes("缺少核验通过的外部回传记录包")) {
    fail("AU02-IMP-SWITCH-CFG", "005 切换为 PDF 数据集/用例集后仍沿用旧生成组合回传包通过预检");
  }
  // Go to import page: trying to re-submit old FLOW-TASK-2026-005-01 MUST reject with plain Chinese!
  await click("#btn-go-import-for-task");
  await setVal("#import-flow", "FLOW-TASK-2026-005-01");
  await click("#btn-sim-import");
  const oldFlowToast = await toastText();
  if (!oldFlowToast.includes("与当前所选任务配置不一致") || /409|FLOW_OWNERSHIP_MISMATCH/.test(oldFlowToast)) {
    fail("AU02-IMP-OLD-FLOW-REUSE", `005 改配置后重提旧 FLOW-TASK-2026-005-01 未拦截或泄露技术错码：${oldFlowToast}`);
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
  await click("#btn-wiz-save");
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
  const specGateTxt = await mainText();
  if (!(await isDisabledOrMissing("#btn-start-run")) || !specGateTxt.includes("专项验收条件尚未齐备") || specGateTxt.includes("SPECIAL_ACCEPTANCE_INCOMPLETE")) {
    fail("AU02-SPEC-DIRECT", "专项未完成双盲与跨环境验收时，直接完成按钮未禁用或泄露技术错码");
  }
  // Start run -> post-start finish MUST ALSO be disabled!
  await click("#btn-enter-running");
  if (!(await isDisabledOrMissing("#btn-finish-run"))) {
    fail("AU02-SPEC-FINISH", "专项启动后未完成双盲与跨环境验收时，完成按钮未禁用");
  }
  await capturePage("20-au02-special-acceptance-gate.png");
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
  await browser.eval(`Array.from(document.querySelectorAll('tbody tr')).find(r => r.textContent.includes('HB-SPEC-005'))?.querySelector('[data-spot-reject]')?.click()`);
  await sleep(150);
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
  await click("#btn-wiz-save");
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
  if (!(await isDisabledOrMissing("#btn-start-run")) || !(await mainText()).includes("专项验收条件尚未齐备")) {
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
  await capturePage("05-p02-preflight-6dim-trial.png");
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
  if (!s3Rev.includes("原试评结果已失效") || !s3Rev.includes("改回原配置也不能复用旧试评") || s3Rev.includes("SIGNER_AUTH_REVOKED")) {
    fail("AU11-REVOKE-TRIAL", `失权后改回原配置仍复用旧试评或暴露技术错码：${s3Rev.slice(0, 400)}`);
  }
  await click('[data-goto-step="4"]');
  const s4Rev = await mainText();
  if (s4Rev.includes("全部依赖有效") || s4Rev.includes("全部依赖与授权有效")) {
    fail("AU11-CONTRADICT", "第④步同时显示授权失效与全部依赖有效矛盾提示");
  }
  // Re-sign both WITHOUT re-running trial -> freeze MUST STAY DISABLED!
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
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
  await capturePage("10-p06-drift-suspend.png");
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
  // The merged UI requires withdrawal before changing a signed draft.
  await click("#btn-open-cs-confirm");
  await click("#withdraw");
  // Run batch import into CS-DRAFT-5
  await click("#btn-start-batch-import");
  await click('[data-bi-src="table"]');
  await click("#btn-bi-next");
  await setVal("#paste", fs.readFileSync(path.join(ROOT,"tests/aiev128/samples/cases.csv"),"utf8").split(/\r?\n/).slice(0,3).join("\n"));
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
  await sendForDisclosure();
  await setRole("sys_tech");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-tech");
  await click("#m-close");
  await setRole("qa_auditor");
  await click('[data-nav-mod="overview"]');
  if (!(await mainText()).includes("质审抽检 [")) fail("AU15-QA-PUSH", "王工披露关联确认普通用例集后未自动推送周经理质审抽检待办");
  // Click todo -> close without recording -> return to overview -> todo MUST STILL EXIST!
  await browser.eval(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('去核查抽检'))?.click()`);
  await sleep(150);
  await click("#m-close");
  await click('[data-nav-mod="overview"]');
  if (!(await mainText()).includes("质审抽检 [")) fail("AU15-QA-DISAPPEAR", "周经理仅点开质审抽检待办未登记结论即关闭，待办却消失");
  // Open again and explicitly record conclusion -> NOW todo completes!
  await browser.eval(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('去核查抽检'))?.click()`);
  await sleep(150);
  await click("#m-cs-qa-spot-pass");
  await click("#m-close");
  await click('[data-nav-mod="overview"]');
  if ((await mainText()).includes("质审抽检 [")) fail("AU15-QA-DONE", "周经理登记质审抽检通过后待办未办结");
  // 6c. Template instantiate twice -> hash changes & P10-06 excludes car draft for Office RC-01!
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click('[data-asset-sub="templates"]');
  await click('[data-template="TPL-CAR-REFUSE"]');
  await setVal("#target", "new");
  await setVal("#meta-name","车载拒答回归");
  await setVal("#material","合成车载语音样例 1");
  await setVal("#format","PDF");
  await click("#review-submit");
  const carDraft = await browser.eval(`document.querySelector('.cs-list-card.selected')?.dataset.selectCs`);
  const carHash1 = (await mainText()).match(/指纹\s*([0-9a-f]{8})/i)?.[1] || "";
  await click('[data-asset-sub="templates"]');
  await click('[data-template="TPL-CAR-REFUSE"]');
  await setVal("#target", carDraft);

  await setVal("#material","合成车载语音样例 2");
  await setVal("#format","PDF");
  await click("#review-submit");

  const carHash2 = (await mainText()).match(/指纹\s*([0-9a-f]{8})/i)?.[1] || "";
  if (!carHash1 || !carHash2 || carHash1 === carHash2) fail("AU04-CAR-HASH", `车载模板两次实例化后指纹未变（${carHash1} vs ${carHash2}）`);
  // Go to P10-UI-06: verify RC-01 target dropdown does NOT include CS-CAR-DRAFT & reviewer 陈工 CANNOT push!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-06"]');
  const rc1Opts = await browser.eval(`Array.from(document.querySelectorAll('[data-ext-p10-target="RC-01"] option')).map(o => o.value)`);
  if (!carDraft || rc1Opts.includes(carDraft) || rc1Opts.some((v) => v.includes("CAR"))) fail("AU04-CROSS-DOMAIN", `P10-06 Office RC-01 仍可选车载草稿：${rc1Opts.join(",")}`);
  await setRole("reviewer");
  if (!(await isDisabledOrMissing('[data-ext-push-p01="RC-01"]'))) fail("AU06-P10-REV", "评审员陈工仍可在 P10-06 推送回归项 RC-01");
  await setRole("eval_owner");
  await click('[data-ext-push-p01="RC-01"]');
  await capturePage("12-p10-diagnosis-regression-candidate.png");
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
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  // Switch to reviewer 陈工 on UN-FROZEN dual-signed draft 005 -> CANNOT edit Step 1/2 OR delete draft!
  await setRole("reviewer");
  await click('[data-goto-step="1"]');
  if (!(await isDisabledOrMissing("#wiz-name")) || !(await isDisabledOrMissing("#wiz-req-code")) || !(await isDisabledOrMissing("#btn-wiz-save"))) {
    fail("AU06-STEP1-REV", "评审员陈工在未冻结草稿第①步仍可编辑配置或保存");
  }
  await click('[data-goto-step="2"]');
  const revStep2Txt = await mainText();
  if (!(await isDisabledOrMissing("#wiz-dataset")) || !(await isDisabledOrMissing("#wiz-caseset")) || !revStep2Txt.includes("当前身份仅可查看方案") || /PERMISSION_DENIED|403/.test(revStep2Txt)) {
    fail("AU06-STEP2-REV", "评审员陈工在未冻结草稿第②步仍可更换数据集/用例集或暴露技术错码");
  }
  await click("#btn-back-task-list");
  if (!(await isDisabledOrMissing('[data-delete-task="TASK-2026-005"]')) || !(await isDisabledOrMissing('[data-clone-task="TASK-2026-001"]')) || !(await isDisabledOrMissing("#btn-new-formal"))) {
    fail("AU06-DELETE-REV", "评审员陈工仍可删除林工草稿或克隆/新建正式任务");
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
  const p06RevTxt = await mainText();
  if (!(await isDisabledOrMissing('[data-ext-rescore-job="JOB-SCR-004"]')) || !p06RevTxt.includes("无权发起重新评分") || /PERMISSION_DENIED|403/.test(p06RevTxt)) {
    fail("AU06-P06-RESCORE-REV", "评审员陈工仍可在 P06-UI-04 触发 JOB-SCR-004 重评分或暴露技术错码");
  }
  // Check P11-02 role alignment: 陈工 all disabled; 赵经理 cannot edit budget; 张工 can toggle; 林工 can create/edit/toggle!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-02"]');
  if (
    !(await isDisabledOrMissing("#btn-new-recurring-plan")) ||
    !(await isDisabledOrMissing('[data-ext-sub-toggle="SUB-01"]')) ||
    !(await isDisabledOrMissing('[data-ext-sub-edit="SUB-01"]'))
  ) {
    fail("AU06-P11-REV", "评审员陈工仍可在 P11-02 新建、启停或修改 SUB-01 预算");
  }
  await setRole("biz_owner");
  if (!(await isDisabledOrMissing("#btn-new-recurring-plan")) || !(await isDisabledOrMissing('[data-ext-sub-edit="SUB-01"]'))) {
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
  const depQryTxt = await mainText();
  if (!depQryTxt.includes("上次操作未写入数据") || depQryTxt.includes("safe_to_retry")) fail("AU13-DEP-QRY", "依赖异常权威查询未更新白话结果或仍含技术字段");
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
  await capturePage("14-p12-collab-privacy.png");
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
  const migStaleTxt = await mainText();
  if (!(await isDisabledOrMissing("#btn-p13-mig-apply")) || !migStaleTxt.includes("迁移预览已过期") || /PREVIEW_STALE|409/.test(migStaleTxt)) {
    fail("AU13-STALE-PREVIEW", "预览后赵经理新增业务确认，旧预览仍可提交或暴露技术错码");
  }
  // Re-preview after confirmation change -> apply unlocks cleanly!
  await setVal("#p13-mig-task", "TASK-2026-003");
  await click("#btn-p13-mig-preview");
  if (await isDisabledOrMissing("#btn-p13-mig-apply")) fail("AU13-REPREVIEW", "重新预览最新差异后提交按钮未重新解锁");
  await setVal("#p13-mig-reason", "正式升级企业发版权限包");
  await click("#btn-p13-mig-apply");
  if (!(await mainText()).includes("迁移已生效")) fail("AU13-MIG-OK", "重新预览并填原因后正常未冻结任务迁移未生效");
  await capturePage("15-p13-admin-permissions.png");
  // P14-03 empty filter result + reset
  await click('[data-nav-sub="usage"]');
  await setVal("#p14-usage-cat", "模型裁判");
  await setVal("#usage-filter-task", "TASK-2026-002");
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
  if (!(await mainText()).includes("重评分完成（第 2 轮）")) fail("AU09-RESCORE-JOB", "林工追加重评分 JOB-SCR-004 未生成第 2 轮重评分结果");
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
  const recalcMissTxt = await mainText();
  if (!recalcMissTxt.includes("趋势数据复算不一致") || recalcMissTxt.includes("RECALC_MISMATCH")) fail("AU12-OBJ-MISS", "OBJ-RAG-01 90d 缺快照未触发白话告警或暴露技术错码");
  await capturePage("13-p11-trend-recalc.png");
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
  await capturePage("18-au03-arbitration-fail-block.png");
  // Also verify P11 live refresh picks up SNAP-TASK-2026-001-r2 consistently across CI, P11-05 chart, and P11-06 detail!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-06"]');
  await setVal("#ext-p11-win", "90d");
  await click("#ext-p11-refresh-latest");
  const p11LiveTxt = await mainText();
  if (!p11LiveTxt.includes("SNAP-TASK-2026-001-r2") || !p11LiveTxt.includes("114 / 120") || !p11LiveTxt.includes("拦截（不通过）") || p11LiveTxt.includes("SNAP-TASK-2026-003-r1")) {
    fail("AU12-LIVE-REFRESH", `P11-06 刷新最新快照未一致显示 001-r2 拦截/114/120 或误含 003：${p11LiveTxt.slice(0, 600)}`);
  }
  await click('[data-quality-sub="P11-UI-05"]');
  const p11ChartTxt = await mainText();
  if (!p11ChartTxt.includes("114/120 · BLOCK") || p11ChartTxt.includes("115/120 · INCONCLUSIVE")) {
    fail("AU12-CHART-CONSIST", `P11-05 90d 图表刷新后仍显示 115/120 INCONCLUSIVE，未与明细和 CI 对齐为 BLOCK：${p11ChartTxt.slice(0, 600)}`);
  }
  // Verify W49归属一致: P10-02 DIAG-2026-003 & P06-04 JOB-SCR-003 both bind TASK-2026-REG-W49 (NOT unpublished TASK-2026-003!)
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click('[data-ext-p10-open="DIAG-2026-003"]');
  const d003Txt = await mainText();
  if (!d003Txt.includes("TASK-2026-REG-W49") || d003Txt.includes("TASK-2026-003")) {
    fail("AU12-W49-OWNER", `DIAG-2026-003 仍与未发布 TASK-2026-003 矛盾：${d003Txt.slice(0, 500)}`);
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
  if (!(await mainText()).includes("已核验通过（已补录车辆回读）")) fail("REG-AU08", "AU08 回归失败");
  await capturePage("08-p04-car-layered-voice-safety.png");
  pass("REG-AU03/07/08", "AU03 仲裁回写、AU12 图/明细/CI 三方一致与 W49 归属统一、RUL-13 V1.3 不回算、AU07 单次结算、AU08 稳定 ID 全回归零退化");

  // ==================== 12. R5-BLOCK-1: Post-Release Special Re-Review Fail MUST Block & Publish New Snapshot ====================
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
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("qa_auditor");
  await click("#btn-confirm-qa");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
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
  await setRole("admin");
  await click("#btn-sign-special-cross-env");
  await setRole("eval_owner");
  await click("#btn-start-run");
  // Round 1 released: SNAP-TASK-2026-005-r1 PASS
  await click("#btn-goto-ci-gate");
  const r1Ci = await mainText();
  if (!r1Ci.includes('"snapshot_id": "SNAP-TASK-2026-005-r1"') || !r1Ci.includes('"gate_pass": true')) {
    fail("R5-B1-R1", `专项 005 首轮出报未通过：${r1Ci.slice(0, 400)}`);
  }
  // Post-release: 周经理打回重评 -> CI becomes false & publishes r2 INCONCLUSIVE
  await setRole("qa_auditor");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  await click('[data-human-sub="spotcheck"]');
  await browser.eval(`Array.from(document.querySelectorAll('tbody tr')).find(r => r.textContent.includes('HB-SPEC-005'))?.querySelector('[data-spot-reject]')?.click()`);
  await sleep(150);
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-005");
  const rejCi = await mainText();
  if (!rejCi.includes('"gate_pass": false') || !rejCi.includes('"snapshot_id": "SNAP-TASK-2026-005-r2"')) {
    fail("R5-B1-REJ", `专项 005 出报后打回未生成 r2 或 CI 未拦截：${rejCi.slice(0, 500)}`);
  }
  // Round 2: 陈工 pass, 李工 fail, 周经理 arbitrate fail & lock -> MUST publish r3 BLOCK & gate_pass=false!
  await click('[data-eval-tab="human_eval"]');
  await click('[data-human-sub="batches"]');
  await setRole("reviewer");
  await click('[data-open-hb-score="HB-SPEC-005"]');
  await click("#m-hs-submit");
  await setRole("reviewer2");
  await click('[data-open-hb-score="HB-SPEC-005"]');
  await setVal("#hs-verdict", "不通过（存在事实冲突）");
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-open-hb-score="HB-SPEC-005"]');
  await setVal("#hs-verdict", "不通过（存在事实冲突）");
  await click("#m-hs-submit");
  await click('[data-lock-hb="HB-SPEC-005"]');
  // Verify Step 6 & CI BOTH reflect r3, round 2, 1 failure, BLOCK, gate_pass=false, while r1 stays read-only!
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click("details.snapshot-history summary");
  const s6PostRe = await mainText();
  if (!s6PostRe.includes("SNAP-TASK-2026-005-r3") || !s6PostRe.includes("总体结论：拦截（不通过）") || !s6PostRe.includes("第 2 轮专项双盲仲裁锁定") || !s6PostRe.includes("SNAP-TASK-2026-005-r1")) {
    fail("R5-B1-S6", `出报后重评判负第⑥步未更新新快照 r3 或未保留 r1 只读链：${s6PostRe.slice(0, 700)}`);
  }
  await click("#btn-goto-ci-gate");
  const r3Ci = await mainText();
  if (
    !r3Ci.includes('"snapshot_id": "SNAP-TASK-2026-005-r3"') ||
    !r3Ci.includes('"mandatory_fail_count": 1') ||
    !r3Ci.includes('"special_double_blind_round": 2') ||
    !r3Ci.includes('"gate_pass": false')
  ) {
    fail("R5-B1-CI", `出报后重评判负 CI 仍误放行或停留在旧快照 r1：${r3Ci.slice(0, 600)}`);
  }
  pass("R5-B1-POST-RELEASE-RESCORE", "专项 005 出报后打回→第 2 轮仲裁不通过并锁定：追加新快照 r3、失败数=1、round=2、第⑥步与 CI 同源拦截 gate_pass=false，r1 保留只读");

  // ==================== 13. R5-BLOCK-2: Independent Human Batch MUST NOT Substitute Special Batch ====================
  await resetApp();
  await click('[data-nav-mod="eval"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="1"]');
  await click('[data-set-tier="special"]');
  await click("#btn-manual-assemble");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("qa_auditor");
  await click("#btn-confirm-qa");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await setRole("admin");
  await click("#btn-sign-special-cross-env");
  await setRole("eval_owner");
  if (!(await isDisabledOrMissing("#btn-start-run"))) fail("R5-B2-INIT", "003 专项未完成 HB-SPEC-003 前完成按钮未禁用");
  // Create independent human batch & lock it completely
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  await click("#btn-new-hb");
  await setVal("#hb-title", "单独材料盲评 A");
  await click("#m-save");
  const indHbId = await browser.eval(`Array.from(document.querySelectorAll('tbody tr')).find(r => r.textContent.includes('单独材料盲评 A'))?.querySelector('[data-open-hb-score]')?.dataset.openHbScore || ""`);
  if (!indHbId) fail("R5-B2-IND-ID", "未找到新建独立人工批次");
  await setRole("reviewer");
  await click(`[data-open-hb-score="${indHbId}"]`);
  await click("#m-hs-submit");
  await setRole("reviewer2");
  await click(`[data-open-hb-score="${indHbId}"]`);
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click(`[data-lock-hb="${indHbId}"]`);
  // Return to 003 Step 5: MUST STILL BE BLOCKED and still demand HB-SPEC-003!
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  await setRole("eval_owner");
  const s5AfterInd = await mainText();
  if (!(await isDisabledOrMissing("#btn-start-run")) || !s5AfterInd.includes("HB-SPEC-003") || s5AfterInd.includes(`已锁定（${indHbId}`)) {
    fail("R5-B2-SUB", `独立人工批次 ${indHbId} 锁定后错误替代了专项批次 HB-SPEC-003：${s5AfterInd.slice(0, 600)}`);
  }
  // Positive control: complete & lock designated HB-SPEC-003 -> NOW 003 completes & cites HB-SPEC-003!
  await click("#btn-goto-special-p07");
  await setRole("reviewer");
  await click('[data-open-hb-score="HB-SPEC-003"]');
  await click("#m-hs-submit");
  await setRole("reviewer2");
  await click('[data-open-hb-score="HB-SPEC-003"]');
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-lock-hb="HB-SPEC-003"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  await setRole("eval_owner");
  await click("#btn-start-run");
  const s6Spec003 = await mainText();
  if (!s6Spec003.includes("HB-SPEC-003") || s6Spec003.includes(indHbId)) {
    fail("R5-B2-POS", `003 专项正对照报告未正确引用 HB-SPEC-003：${s6Spec003.slice(0, 600)}`);
  }
  pass("R5-B2-INDEPENDENT-ISOLATION", `独立人工批次 ${indHbId} 锁定后绝不替代专项 HB-SPEC-003（仍禁放行）；正对照锁定 HB-SPEC-003 后正确引用放行`);

  // ==================== 14. R5-BLOCK-3: Two R2 Special Revisions Generate Unique Batch IDs & Never Cross-Write ====================
  await resetApp();
  await click('[data-nav-mod="eval"]');
  // Freeze special 005
  await click("#btn-new-formal");
  await click('[data-set-tier="special"]');
  await click("#btn-manual-assemble");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("qa_auditor");
  await click("#btn-confirm-qa");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click("#btn-back-task-list");
  // Clone 005 -> 006 & freeze
  await click('[data-clone-task="TASK-2026-005"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("qa_auditor");
  await click("#btn-confirm-qa");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  // Create R2 on 005 -> freeze
  await click("#btn-back-task-list");
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="1"]');
  await click("#btn-new-plan-rev");
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("qa_auditor");
  await click("#btn-confirm-qa");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  // Create R2 on 006 -> freeze
  await click("#btn-back-task-list");
  await click('strong[data-open-task="TASK-2026-006"]');
  await click('[data-goto-step="1"]');
  await click("#btn-new-plan-rev");
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("qa_auditor");
  await click("#btn-confirm-qa");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  // Verify P07 shows HB-SPEC-005-R2 AND HB-SPEC-006-R2 (never HB-SPEC--R2) and scoring 005-R2 does NOT write to 006-R2!
  await click("#btn-back-task-list");
  await click('[data-eval-tab="human_eval"]');
  const hbListTxt = await mainText();
  if (hbListTxt.includes("HB-SPEC--R2") || !hbListTxt.includes("HB-SPEC-005-R2") || !hbListTxt.includes("HB-SPEC-006-R2")) {
    fail("R5-B3-IDS", `R2 专项批次仍撞号或缺少唯一编号：${hbListTxt.slice(0, 600)}`);
  }
  await setRole("reviewer");
  await click('[data-open-hb-score="HB-SPEC-005-R2"]');
  const modal005R2 = await browser.eval(`document.getElementById("modal-root")?.innerText || ""`);
  if (!modal005R2.includes("TASK-2026-005-R2") || modal005R2.includes("TASK-2026-006-R2")) {
    fail("R5-B3-MODAL", `点击 HB-SPEC-005-R2 打开弹窗却指向 006-R2：${modal005R2.slice(0, 400)}`);
  }
  await click("#m-hs-submit");
  const row005State = await browser.eval(`Array.from(document.querySelectorAll('tbody tr')).find(r => r.textContent.includes('HB-SPEC-005-R2'))?.innerText || ""`);
  const row006State = await browser.eval(`Array.from(document.querySelectorAll('tbody tr')).find(r => r.textContent.includes('HB-SPEC-006-R2'))?.innerText || ""`);
  if (!row005State.includes("盲评中（待二评）") || !row006State.includes("盲评中（待一评）")) {
    fail("R5-B3-CROSSWRITE", `提交 005-R2 一评串写到 006-R2：005=${row005State.slice(0, 200)} | 006=${row006State.slice(0, 200)}`);
  }
  pass("R5-B3-R2-UNIQUE-BATCH", "005-R2 与 006-R2 派生唯一批次号 HB-SPEC-005-R2 / HB-SPEC-006-R2，点开与提交一评精确写入 005-R2，006-R2 保持待一评零串写");

  // ==================== 15. R5-BLOCK-4: Multi-Version Disclosure Spot-Check Todos Never Cross-Complete + Active Flag Blocks Publish ====================
  await resetApp();
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click("#btn-new-caseset");
  await click("#btn-add-member");
  await setVal("#mc-title", "普通样本A");
  await setVal("#mc-exp", "符合预期A");
  await click("#m-save");
  const hashOld = (await mainText()).match(/指纹\s*([0-9a-f]{8})/i)?.[1] || "";
  await sendForDisclosure();
  await setRole("sys_tech");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-tech");
  await click("#m-close");
  await setRole("eval_owner");
  await click("#btn-open-cs-confirm");
  await click("#withdraw");
  await click("#btn-add-member");
  await setVal("#mc-title", "新增样本B");
  await setVal("#mc-exp", "符合预期B");
  await click("#m-save");
  const hashNew = (await mainText()).match(/指纹\s*([0-9a-f]{8})/i)?.[1] || "";
  if (!hashOld || !hashNew || hashOld === hashNew) fail("R5-B4-HASH", `两次变更指纹未变化：${hashOld} vs ${hashNew}`);
  await sendForDisclosure();
  await setRole("sys_tech");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-tech");
  await click("#m-close");
  // 赵经理 signs biz confirmation on new version
  await setRole("biz_owner");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-biz");
  await click("#m-close");
  // 周经理 overview has BOTH old (QASC-001) & new (QASC-002) todos -> click OLD hash todo!
  await setRole("qa_auditor");
  await click('[data-nav-mod="overview"]');
  const ovTwo = await mainText();
  if (!ovTwo.includes(hashOld) || !ovTwo.includes(hashNew)) fail("R5-B4-BOTH", `周经理概览未同时列出新旧指纹待办：${hashOld}, ${hashNew}`);
  const clickedOld = await browser.eval(`(() => {
    const item = Array.from(document.querySelectorAll('main .notif-item')).find(el => el.textContent.includes(${JSON.stringify(hashOld)}) && el.textContent.includes('历史版本已失效'));
    const btn = item?.querySelector('button');
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!clickedOld) fail("R5-B4-CLICK-OLD", `未找到旧指纹 ${hashOld} 的历史版本已失效待办按钮`);
  await sleep(150);
  const oldModalTxt = await modalText();
  if (!oldModalTxt.includes(hashOld) || !oldModalTxt.includes("历史内容版本已失效") || !oldModalTxt.includes("1 条成员")) {
    fail("R5-B4-OLD-MODAL", `点击旧指纹待办未展示旧指纹快照与失效警示：${oldModalTxt.slice(0, 500)}`);
  }
  // Flag old expired version -> ONLY old todo completes, new todo MUST STILL EXIST!
  await click("#m-cs-qa-spot-flag");
  await click("#m-close");
  await click('[data-nav-mod="overview"]');
  const ovAfterOld = await mainText();
  if (ovAfterOld.includes(hashOld) || !ovAfterOld.includes(hashNew)) {
    fail("R5-B4-OLD-ONLY", `办结旧指纹 ${hashOld} 却误消新指纹 ${hashNew} 或未消旧指纹`);
  }
  // Now open NEW active todo and flag abnormal -> clears 王工 disclosure confirmation & blocks publish until 林工 independently re-confirms!
  const clickedNew = await browser.eval(`(() => {
    const item = Array.from(document.querySelectorAll('main .notif-item')).find(el => el.textContent.includes(${JSON.stringify(hashNew)}));
    const btn = item?.querySelector('button');
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!clickedNew) fail("R5-B4-CLICK-NEW", `未找到新指纹 ${hashNew} 待办按钮`);
  await sleep(150);
  await click("#m-cs-qa-spot-flag");
  await click("#m-close");
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click("#btn-open-cs-confirm");
  if (!(await isDisabledOrMissing("#m-cs-publish"))) fail("R5-B4-FLAG-BLOCK", "当前版本抽检标记异常退回后，原双签仍可直接发布");
  // 林工 independently re-confirms -> NOW publish unlocks!
  await click("#m-cs-tech");
  if (await isDisabledOrMissing("#m-cs-publish")) fail("R5-B4-RECONFIRM-OK", "林工独立复核重签后仍无法发布");
  await click("#m-close");
  pass("R5-B4-MULTI-SPOTCHECK", `CS-DRAFT-5 双指纹待办（${hashOld} vs ${hashNew}）按唯一 ID 严格隔离不串办；历史失效版单独留痕不伤新版本；当前版异常退回清空原披露确认并交林工独立复核重签`);

  // ==================== 16. R5-GAPS: AU09 New Diag After Rescore Keeps #1 + AU02 Preset 003 Resubmit After Switching Sets ====================
  await resetApp();
  // AU09: Create DIAG-2026-004 -> Rescore JOB-SCR-004 to #2 -> Create DIAG-2026-005 from SAME SNAP-RAG-DSV3-v2 -> MUST ALSO bind #1!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-sub="P09-UI-04"]');
  await click('[data-ext-to-diag="RAG-019"]');
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-004"]');
  const p06AfterRescore = await mainText();
  if (!p06AfterRescore.includes("SNAP-RAG-DSV3-v2-r2")) fail("R5-AU09-NEWSNAP", "JOB-SCR-004 重评分 #2 未生成可追溯新快照 SNAP-RAG-DSV3-v2-r2");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-04"]');
  await click('[data-ext-to-diag="RAG-019"]');
  const diag005Txt = await mainText();
  if (!diag005Txt.includes("DIAG-2026-005") || !diag005Txt.includes("attempt #1") || diag005Txt.includes("attempt #2")) {
    fail("R5-AU09-NEWDIAG", `重评分后基于同一旧快照 SNAP-RAG-DSV3-v2 新建 DIAG-2026-005 错指 #2：${diag005Txt.slice(0, 500)}`);
  }
  // AU02 Preset 003 switch to PDF combo -> both old FLOW-2026-003-01/02 reject -> new matching FLOW-TASK-2026-003-01 appears & unlocks after verify!
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="2"]');
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", "CS-OFFICE-01");
  await click('[data-goto-step="3"]');
  if (!(await isDisabledOrMissing("#btn-run-trial"))) fail("R5-AU02-003-BLK", "预置 003 换 PDF 组合后旧生成回传包未失效阻断");
  await click("#btn-go-import-for-task");
  await setVal("#import-flow", "FLOW-2026-003-01");
  await click("#btn-sim-import");
  if (!(await toastText()).includes("与当前所选任务配置不一致")) fail("R5-AU02-003-OLD1", "预置 003 换集后旧包 01 未拒收");
  await setVal("#import-flow", "FLOW-2026-003-02");
  await click("#btn-sim-import");
  if (!(await toastText()).includes("与当前所选任务配置不一致")) fail("R5-AU02-003-OLD2", "预置 003 换集后旧包 02 未拒收");
  await setVal("#import-flow", "FLOW-TASK-2026-003-01");
  await click("#btn-sim-import");
  // Before verify: Step 3 MUST still block!
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="3"]');
  if (!(await isDisabledOrMissing("#btn-run-trial"))) fail("R5-AU02-003-202", "003 补交新包 202 未核验前已错误放行试评");
  await click("#btn-go-import-for-task");
  await click('[data-verify-import]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="3"]');
  if (await isDisabledOrMissing("#btn-run-trial")) fail("R5-AU02-003-UNLOCK", "003 补交新包核验通过后仍未解锁试评");
  pass("R5-AU09/AU02-003", "AU09 重评后同快照新建 DIAG-2026-005 仍固守 #1 且 #2 可追溯新快照；预置 003 换 PDF 组合后旧两包拒收、自动生成新流水补交入口且核验后解锁");

  // ==================== 17. R6-BLOCK-1: Only Task evalOwner (林工) May Import & Verify op011 Packages; Reviewers Strictly Blocked ====================
  await resetApp();
  await click('[data-nav-mod="eval"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="2"]');
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", "CS-OFFICE-01");
  await click('[data-goto-step="3"]');
  if (!(await isDisabledOrMissing("#btn-run-trial"))) fail("R6-B1-TRIAL-DIS", "003 换 PDF 组合后试评未禁用");
  // Switch to reviewer (陈工): wizard jump, ledger import submit, overview create buttons MUST all be disabled!
  await setRole("reviewer");
  if (!(await isDisabledOrMissing("#btn-go-import-for-task"))) fail("R6-B1-CHEN-JUMP", "陈工在 003 第③步仍可点击前往回传页导入");
  await click("#btn-back-task-list");
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-01");
  if (!(await isDisabledOrMissing("#btn-sim-import"))) fail("R6-B1-CHEN-SUBMIT", "陈工在回传页仍可点击提交新回传包");
  if (!(await mainText()).includes("当前身份仅可查看外部回传记录")) fail("R6-B1-CHEN-BANNER", "陈工在回传页未看到权限受限提示");
  // Also verify Overview create buttons disabled for reviewer
  await click('[data-nav-mod="overview"]');
  if (!(await isDisabledOrMissing("#ov-new-task")) || !(await isDisabledOrMissing("#ov-go-explore"))) {
    fail("R6-B1-CHEN-OV-CREATE", "陈工在首页概览的新建评测/探索入口未禁用");
  }
  // Switch to reviewer2 (李工): ledger import submit MUST also be disabled!
  await setRole("reviewer2");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-01");
  if (!(await isDisabledOrMissing("#btn-sim-import"))) fail("R6-B1-LI-SUBMIT", "李工在回传页仍可点击提交新回传包");
  // Switch to eval_owner (林工): submit FLOW-TASK-2026-003-01 -> pending verify
  await setRole("eval_owner");
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-01");
  await click("#btn-sim-import");
  if (!(await mainText()).includes("FLOW-TASK-2026-003-01")) fail("R6-B1-LIN-SUBMIT", "林工提交匹配的 FLOW-TASK-2026-003-01 未入账");
  // Switch to 陈工 & 李工 separately: verify button MUST be disabled and record remains pending!
  await setRole("reviewer");
  if (!(await isDisabledOrMissing('[data-verify-import]'))) fail("R6-B1-CHEN-VERIFY", "陈工对 003 待核验回传包仍可点击核验");
  await setRole("reviewer2");
  if (!(await isDisabledOrMissing('[data-verify-import]'))) fail("R6-B1-LI-VERIFY", "李工对 003 待核验回传包仍可点击核验");
  // Positive control: 林工 verifies -> unlocks 003 trial!
  await setRole("eval_owner");
  await click('[data-verify-import]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="3"]');
  if (await isDisabledOrMissing("#btn-run-trial")) fail("R6-B1-LIN-UNLOCK", "林工核验新包后 003 试评未解锁");
  pass("R6-B1-IMPORT-AUTH", "003 换 PDF 组合后陈工与李工均被阻断于向导跳转、回传提交与核验，首页创建入口同步禁用；林工提交并核验后正常解锁试评");

  // ==================== 18. R6-BLOCK-2: Post-Publish QA Spot-Check Rejection Blocks New & Unfrozen Drafts, Pushes Remediation Todo to 林工, Preserves Historical Frozen & Normal Dual-Sign ====================
  await resetApp();
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click("#btn-new-caseset");
  await click("#btn-add-member");
  await setVal("#mc-title", "发布后抽检验证样本A");
  await setVal("#mc-exp", "符合预期");
  await click("#m-save");
  const publishedCs = await browser.eval(`document.querySelector(".cs-list-card.selected").dataset.selectCs`);
  // 王工 discloses -> creates QASC-001; 赵经理 biz confirms; 林工 publishes CS-DRAFT-5 (normal dual-sign, no 3rd sign-off!)
  await sendForDisclosure();
  await setRole("sys_tech");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-tech");
  await click("#m-close");
  await setRole("biz_owner");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-biz");
  await click("#m-close");
  await setRole("eval_owner");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-publish");
  // Task 005: historical task FROZEN BEFORE QA flag (must remain untouched after flag!)
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await click("#btn-manual-assemble");
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", publishedCs);
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  // Task 006: UNFROZEN draft that ALREADY passed trial & dual-sign BEFORE QA flag!
  await click("#btn-back-task-list");
  await click("#btn-new-formal");
  await click("#btn-manual-assemble");
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", publishedCs);
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  // Now 周经理 flags QASC-001 AFTER CS-DRAFT-5 was published and Task 006 was dual-signed!
  await setRole("qa_auditor");
  await click('[data-nav-mod="overview"]');
  const clickedQa001 = await browser.eval(`(() => {
    const item = Array.from(document.querySelectorAll('main .notif-item')).find(el => el.textContent.includes('QASC-001'));
    const btn = item?.querySelector('button');
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!clickedQa001) fail("R6-B2-QA-OPEN", "周经理概览未找到 QASC-001 抽检待办");
  await sleep(150);
  await click("#m-cs-qa-spot-flag");
  await click("#m-close");
  // Reject check 1: 林工 Overview MUST receive remediation todo [QASC-001]!
  await setRole("eval_owner");
  await click('[data-nav-mod="overview"]');
  const linOv = await mainText();
  if (!linOv.includes("QASC-001") || !linOv.includes("质审抽检异常整改")) {
    fail("R6-B2-LIN-TODO", `已发布用例集被退回后林工概览缺少整改待办 QASC-001：${linOv.slice(0, 500)}`);
  }
  // Reject check 2: New task Step 2 MUST disable CS-DRAFT-5!
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await click("#btn-manual-assemble");
  const cs5OptDisabled = await browser.eval(`document.querySelector('#wiz-caseset option[value="${publishedCs}"]')?.disabled === true`);
  if (!cs5OptDisabled) fail("R6-B2-NEW-TASK-OPT", "已发布用例集被抽检退回后，新建任务仍可选 CS-DRAFT-5");
  await click("#btn-back-task-list");
  // Reject check 3: Unfrozen draft TASK-2026-006 (already trial+dual-signed) MUST now block freeze & NOT say 全部依赖与授权有效!
  await click('strong[data-open-task="TASK-2026-006"]');
  await click('[data-goto-step="4"]');
  const t6s4 = await mainText();
  if (!(await isDisabledOrMissing("#btn-freeze-plan")) || !t6s4.includes("依赖资产暂不可用，无法冻结") || t6s4.includes("全部依赖与授权有效")) {
    fail("R6-B2-DRAFT-FREEZE-BLK", `先双签后退回资产，未冻结草稿 TASK-2026-006 第④步仍可冻结或误报全部依赖有效：${t6s4.slice(0, 600)}`);
  }
  // Historical control: TASK-2026-005 (frozen BEFORE flag) stays 已冻结只读!
  await click("#btn-back-task-list");
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="4"]');
  if (!(await mainText()).includes("已冻结")) fail("R6-B2-HIST-FROZEN", "历史已冻结任务 TASK-2026-005 状态受影响");
  // Reject check 4: 王工 (sys_tech) cannot self-reconfirm!
  await setRole("sys_tech");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click(`[data-select-cs="${publishedCs}"]`);
  await click("#btn-open-cs-confirm");
  if (!(await isDisabledOrMissing("#m-cs-tech")) || !(await modalText()).includes("已被质审退回，须林工独立复核")) {
    fail("R6-B2-WANG-SELF", "王工仍可对质审退回的已发布版本自签恢复");
  }
  await click("#m-close");
  // Recovery positive control: 林工 opens remediation todo from Overview -> clicks #m-cs-tech -> restores validity & TASK-2026-006 freezes!
  await setRole("eval_owner");
  await click('[data-nav-mod="overview"]');
  const clickedRem = await browser.eval(`(() => {
    const item = Array.from(document.querySelectorAll('main .notif-item')).find(el => el.textContent.includes('QASC-001'));
    const btn = item?.querySelector('button');
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!clickedRem) fail("R6-B2-LIN-OPEN-REM", "林工概览未找到 QASC-001 整改待办按钮");
  await sleep(150);
  await click("#m-cs-tech");
  await click("#m-close");
  await click('[data-nav-mod="overview"]');
  if ((await mainText()).includes("质审抽检异常整改")) fail("R6-B2-REM-CLEARED", "林工完成独立复核后整改待办未清除");
  await click('[data-nav-mod="eval"]');
  await click('strong[data-open-task="TASK-2026-006"]');
  await click('[data-goto-step="4"]');
  if (await isDisabledOrMissing("#btn-freeze-plan")) fail("R6-B2-RECOVER-FREEZE", "林工独立复核恢复后，草稿 TASK-2026-006 仍无法冻结");
  await click("#btn-freeze-plan");
  if (!(await mainText()).includes("已冻结")) fail("R6-B2-RECOVER-DONE", "林工独立复核恢复后，草稿 TASK-2026-006 冻结未生效");
  pass("R6-B2-POST-PUB-FLAG", "已发布 CS-DRAFT-5 遭周经理退回后：林工收整改待办、新任务禁选、已双签未冻结草稿 006 立即阻断冻结且不误报有效、历史冻结 005 保留只读、王工禁自签；林工独立复核后恢复引用并解锁冻结");

  // ==================== 19. R6-HIGH-1: Plain Chinese Error Messages on Step 6, Step 3, and P04-UI-02 (Structured Codes Stay in P08-UI-07) ====================
  await resetApp();
  await click('[data-nav-mod="eval"]');
  await click('strong[data-open-task="TASK-2026-001"]');
  const s6CoexistHtml = await browser.eval(`(document.getElementById("coexist-verdict-alert")?.innerText || "") + " " + (document.querySelector("main .card-header")?.innerText || "")`);
  if (
    !s6CoexistHtml.includes("1 项未通过") ||
    !s6CoexistHtml.includes("1 项等待人工评审锁定") ||
    !s6CoexistHtml.includes("暂不能判定") ||
    /reason_codes|MISSING_REQUIRED_RESULT|MANDATORY_FAILURE_PRESENT|INCONCLUSIVE|\bBLOCK\b/.test(s6CoexistHtml)
  ) {
    fail("R6-H1-STEP6", `001 第⑥步警示或标题栏仍暴露技术字段/原因码或缺少中文数量与下一步：${s6CoexistHtml}`);
  }
  await click("#btn-back-task-list");
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="2"]');
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", "CS-OFFICE-01");
  await click('[data-goto-step="3"]');
  const s3Txt = await mainText();
  if (!s3Txt.includes("未就绪（缺少核验通过的外部回传记录包）") || /BLOCKED：|READY（|op011 核验通过/.test(s3Txt)) {
    fail("R6-H1-STEP3", `003 第③步仍暴露 BLOCKED/READY/op011 技术措辞：${s3Txt.slice(0, 600)}`);
  }
  await click("#btn-back-task-list");
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p04"]');
  await click('[data-spec-sub="P04-UI-02"]');
  await click('[data-ext-state="dep_error"][data-ext-page-ref="P04-UI-02"]');
  const p04DepTxt = await mainText();
  if (!p04DepTxt.includes("车辆状态独立核验暂未返回最终结果") || /CAN 总线独立回读探针|\bUNKNOWN\b/.test(p04DepTxt)) {
    fail("R6-H1-P04-02", `P04-UI-02 依赖异常仍暴露技术措辞：${p04DepTxt.slice(0, 500)}`);
  }
  // Structured JSON contract in P08-UI-07 MUST still keep reason_codes!
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  const ciJsonTxt = await mainText();
  if (!ciJsonTxt.includes('"reason_codes"') || !ciJsonTxt.includes("MISSING_REQUIRED_RESULT")) {
    fail("R6-H1-CI-RETAIN", "P08-UI-07 CI/API 视图应继续保留结构化 reason_codes 字段");
  }
  pass("R6-H1-PLAIN-CHINESE", "001 第⑥步、003 第③步、P04-UI-02 依赖异常均为清晰中文业务提示（含失败/缺项数、放行结果与下一步），结构化 reason_codes 仅保留在 P08-UI-07 接口视图");

  // ==================== 20. R6-HIGH-2: AU12 Same-Session Published TASK-2026-003 Never Mislabelled as Draft After 90d Refresh ====================
  await resetApp();
  // Step A: Publish TASK-2026-003 -> SNAP-TASK-2026-003-r1
  await click('[data-nav-mod="eval"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="2"]');
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", "CS-OFFICE-01");
  await click('[data-goto-step="3"]');
  await click("#btn-go-import-for-task");
  await setVal("#import-flow", "FLOW-TASK-2026-003-01");
  await click("#btn-sim-import");
  await click('[data-verify-import]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  // Verify CI shows SNAP-TASK-2026-003-r1
  await click("#btn-goto-ci-gate");
  const ci003 = await mainText();
  if (!ci003.includes('"snapshot_id": "SNAP-TASK-2026-003-r1"')) fail("R6-H2-CI-003", "003 补交出报后 CI 未查到 SNAP-TASK-2026-003-r1");
  // Step B: Arbitrate 001 fail & lock in same session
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
  // Step C: Refresh 90d in P11-UI-06 -> MUST NOT call 003 未发布草稿, MUST explain 已发布·未入选 truthfully!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-06"]');
  await setVal("#ext-p11-win", "90d");
  await click("#ext-p11-refresh-latest");
  const p11Pub003 = await mainText();
  if (
    p11Pub003.includes("未发布草稿") ||
    p11Pub003.includes("TASK-2026-003（未发布正式快照）") ||
    p11Pub003.includes("与未发布 TASK-2026-003 无关") ||
    !p11Pub003.includes("已发布·未入选") ||
    !p11Pub003.includes("SNAP-TASK-2026-003-r1") ||
    !p11Pub003.includes("SNAP-TASK-2026-001-r2")
  ) {
    fail("R6-H2-P11-003", `同会话 003 已发布后刷新 90 天趋势，明细仍误称未发布草稿或未按实际发布状态说明未入选原因：${p11Pub003.slice(0, 800)}`);
  }
  await click('[data-quality-sub="P11-UI-05"]');
  const p11PubChart = await mainText();
  if (!p11PubChart.includes("639 / 720") || !p11PubChart.includes("114/120 · BLOCK")) {
    fail("R6-H2-P11-CHART", `同会话刷新后 P11-05 90d 汇总与 001-r2 状态不一致：${p11PubChart.slice(0, 600)}`);
  }
  pass("R6-H2-AU12-PUBLISHED-003", "同会话内 003 出报（SNAP-TASK-2026-003-r1）且 001 仲裁（r2）后刷新 90 天趋势：绝不再称 003 为未发布草稿，如实列示「已发布·未入选」及统计口径原因，图表与明细一致");

  // ==================== 21. R7-BLOCKER-1 (AU06/AU02/AU12): Unified Revocation Filtering Across Import Ledger & Trends (Unselected 003 + Selected 001 + All-Revoked + Restore) ====================
  // Case A: Publish 003, revoke 003 -> check P08 403, Import Ledger (no 003 flow/version/asset leak, no 林工找林工, 001 still operable), P11-06/05 (no 003-r1 leak) -> restore 003 -> verify recovery
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="2"]');
  await setVal("#wiz-exec-mode", "外部已有记录回传（op011 POST /api/v1/record-imports）");
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", "CS-OFFICE-01");
  await click("#btn-wiz-save");
  await click('[data-goto-step="3"]');
  await click("#btn-go-import-for-task");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-02"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  // Confirm 003-r1 PASS in P08-UI-07
  await click("#btn-goto-ci-gate");
  const ci003Before = await mainText();
  if (!ci003Before.includes('"snapshot_id": "SNAP-TASK-2026-003-r1"') || !ci003Before.includes('"verdict": "通过"')) {
    fail("R7-B1-003-PUB", "003 补交出报前基准快照异常");
  }
  // Admin revokes 003 in P13-UI-04
  await setRole("admin");
  const openAdminSub = async (sub) => {
    await browser.eval(`if (!document.querySelector('[data-nav-sub="${sub}"]')) document.getElementById("btn-toggle-admin")?.click();`);
    await sleep(100);
    await click(`[data-nav-sub="${sub}"]`);
  };
  await openAdminSub("permissions");
  const rev003Btn = await browser.eval(`(() => {
    const rows = Array.from(document.querySelectorAll('tr'));
    const r = rows.find(tr => tr.textContent.includes('TASK-2026-003'));
    return r?.querySelector('[data-toggle-bind]')?.getAttribute('data-toggle-bind') ?? null;
  })()`);
  if (rev003Btn === null) fail("R7-B1-FIND003", "P13-UI-04 未找到 TASK-2026-003 绑定行");
  await click(`[data-toggle-bind="${rev003Btn}"]`);
  await setVal("#rv-reason", "R7 撤权隔离测试：撤销 003 权限");
  await click("#m-rv-confirm");
  // Switch back to 林工
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-003");
  const ci003Denied = await mainText();
  if (!ci003Denied.includes('"status": 403') || !ci003Denied.includes("PERMISSION_DENIED")) {
    fail("R7-B1-003-403", "撤销 003 后 P08-UI-07 未返回 403");
  }
  // Check import ledger: MUST NOT show 003 target/flows/assets or 林工找林工, MUST switch to visible 001 & allow 林工 to operate on 001!
  await click('[data-runs-sub="ledger"]');
  await click("#btn-sim-import");
  const ledger003Rev = await browser.eval(`({
    taskVal: document.getElementById('import-task')?.value || '',
    taskOpts: Array.from(document.querySelectorAll('#import-task option')).map(o => o.value + '::' + o.textContent),
    flowVal: document.getElementById('import-flow')?.value || '',
    flowOpts: Array.from(document.querySelectorAll('#import-flow option')).map(o => o.value + '::' + o.textContent),
    btnDisabled: Boolean(document.getElementById('btn-sim-import')?.disabled),
    mainText: document.getElementById('main-content')?.innerText || ''
  })`);
  await click("#review-close");
  const flowJoined = ledger003Rev.flowOpts.join(" | ");
  if (
    ledger003Rev.taskVal !== "TASK-2026-001" ||
    ledger003Rev.flowVal !== "FLOW-TASK-2026-001-01" ||
    ledger003Rev.taskOpts.some((x) => x.includes("TASK-2026-003")) ||
    flowJoined.includes("TASK-2026-003") ||
    flowJoined.includes("FLOW-2026-003") ||
    flowJoined.includes("FLOW-TASK-2026-003") ||
    flowJoined.includes("DS-OFFICE-GEN") ||
    flowJoined.includes("CS-OFFICE-GEN-PUB") ||
    ledger003Rev.mainText.includes("TASK-2026-003") ||
    ledger003Rev.mainText.includes("无权为任务") ||
    ledger003Rev.btnDisabled
  ) {
    fail("R7-B1-LEDGER-003", `撤销 003 后回传台账仍泄露 003 选项/资产或误禁林工操作其他授权任务：${JSON.stringify(ledger003Rev).slice(0, 800)}`);
  }
  // Check P11-UI-06 Office 90d refresh & recalc: MUST NOT show SNAP-TASK-2026-003-r1 or TASK-2026-003!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-06"]');
  await setVal("#ext-p11-obj", "OBJ-OFFICE-01");
  await setVal("#ext-p11-win", "90d");
  await click("#ext-p11-refresh-latest");
  await click("#ext-p11-recalc");
  const p11Rev003 = await mainText();
  if (p11Rev003.includes("SNAP-TASK-2026-003-r1") || p11Rev003.includes("TASK-2026-003") || !p11Rev003.includes("可见范围")) {
    fail("R7-B1-P11-003", `撤销 003 后 P11-UI-06 刷新复算仍泄露 003-r1 或缺少可见范围说明：${p11Rev003.slice(0, 700)}`);
  }
  // Restore 003 -> P08 & P11-UI-06 recover SNAP-TASK-2026-003-r1
  await setRole("admin");
  await openAdminSub("permissions");
  await click(`[data-toggle-bind="${rev003Btn}"]`);
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-003");
  if (!(await mainText()).includes('"snapshot_id": "SNAP-TASK-2026-003-r1"')) {
    fail("R7-B1-RESTORE-003-CI", "恢复 003 后 P08-UI-07 未恢复原快照");
  }
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-06"]');
  await setVal("#ext-p11-win", "90d");
  if (!(await mainText()).includes("SNAP-TASK-2026-003-r1")) {
    fail("R7-B1-RESTORE-003-P11", "恢复 003 后 P11-UI-06 未恢复 003-r1 明细");
  }

  // Case B: Separate clean session -> revoke selected trend task 001 -> check P08 403, P11-UI-05/06 hide 12-M2 & 115/120 & 001-r1 -> restore 001 -> verify recovery; also verify all-revoked empties import ledger!
  await resetApp();
  await setRole("admin");
  await openAdminSub("permissions");
  const rev001Btn = await browser.eval(`(() => {
    const rows = Array.from(document.querySelectorAll('tr'));
    const r = rows.find(tr => tr.textContent.includes('TASK-2026-001'));
    return r?.querySelector('[data-toggle-bind]')?.getAttribute('data-toggle-bind') ?? null;
  })()`);
  await click(`[data-toggle-bind="${rev001Btn}"]`);
  await setVal("#rv-reason", "R7 撤权隔离测试：撤销 001 权限");
  await click("#m-rv-confirm");
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  if (!(await mainText()).includes('"status": 403')) fail("R7-B1-001-403", "撤销 001 后 P08-UI-07 未返回 403");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-06"]');
  await setVal("#ext-p11-obj", "OBJ-OFFICE-01");
  await setVal("#ext-p11-win", "90d");
  await click("#ext-p11-refresh-latest");
  await click("#ext-p11-recalc");
  const p11Rev001Detail = await mainText();
  if (
    p11Rev001Detail.includes("SNAP-TASK-2026-001-r1") ||
    p11Rev001Detail.includes("TASK-2026-001") ||
    p11Rev001Detail.includes("115 / 120") ||
    p11Rev001Detail.includes("12-M2") ||
    !p11Rev001Detail.includes("525/600") ||
    !p11Rev001Detail.includes("可见范围")
  ) {
    fail("R7-B1-001-DETAIL", `撤销 001 后 P11-UI-06 仍泄露 12-M2/001-r1/115/120 或未按可见范围复算 525/600：${p11Rev001Detail.slice(0, 700)}`);
  }
  await click('[data-quality-sub="P11-UI-05"]');
  const p11Rev001Chart = await mainText();
  if (
    p11Rev001Chart.includes("115/120") ||
    p11Rev001Chart.includes("12-M2") ||
    !p11Rev001Chart.includes("525 / 600") ||
    !p11Rev001Chart.includes("可见范围")
  ) {
    fail("R7-B1-001-CHART", `撤销 001 后 P11-UI-05 图表仍泄露 115/120 或 12-M2：${p11Rev001Chart.slice(0, 600)}`);
  }
  // Restore 001 -> verify P08 & P11 restore 001-r1 & 640/720
  await setRole("admin");
  await openAdminSub("permissions");
  await click(`[data-toggle-bind="${rev001Btn}"]`);
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="continuous"]');
  await click('[data-quality-sub="P11-UI-05"]');
  await setVal("#ext-p11-win", "90d");
  if (!(await mainText()).includes("115/120") || !(await mainText()).includes("640 / 720")) {
    fail("R7-B1-RESTORE-001", "恢复 001 后 P11-UI-05 未恢复 12-M2 与 640/720 统计");
  }
  // Case C: Revoke all formal tasks -> import ledger clears selection & disables submit!
  await setRole("admin");
  await openAdminSub("permissions");
  const allActiveBinds = await browser.eval(`Array.from(document.querySelectorAll('[data-toggle-bind]')).filter(b => b.textContent.includes('立即撤权')).map(b => b.getAttribute('data-toggle-bind'))`);
  for (const idx of allActiveBinds) {
    await click(`[data-toggle-bind="${idx}"]`);
    await setVal("#rv-reason", "全撤空态验证");
    await click("#m-rv-confirm");
  }
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  const emptyLedger = await browser.eval(`({
    taskDisabled: !document.getElementById('import-task') || document.getElementById('import-task').disabled,
    taskVal: document.getElementById('import-task')?.value || '',
    flowDisabled: !document.getElementById('import-flow') || document.getElementById('import-flow').disabled,
    flowVal: document.getElementById('import-flow')?.value || '',
    btnDisabled: Boolean(document.getElementById('btn-sim-import')?.disabled),
    txt: document.getElementById('main-content')?.innerText || ''
  })`);
  if (!emptyLedger.taskDisabled || emptyLedger.taskVal !== "" || !emptyLedger.flowDisabled || emptyLedger.flowVal !== "" || !emptyLedger.btnDisabled || !emptyLedger.txt.includes("暂无可访问")) {
    fail("R7-B1-EMPTY-LEDGER", `无可见任务时回传台账未清空选择并禁用提交：${JSON.stringify(emptyLedger).slice(0, 600)}`);
  }
  pass("R7-B1-REVOKE-FILTER", "撤销 003 与 001 后回传台账与 P11 趋势图/明细/复算统一过滤受限对象与快照，无可见任务清空选择，恢复权限后原快照与统计完整还原");

  // ==================== 22. R7-HIGH-1 (AU15/AU04/AU11): Pre-Write Ref Check on Clone & New Revision for QA-Suspended Case Set ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click("#btn-new-caseset");
  await click("#btn-add-member");
  await setVal("#mc-title", "普通样本A");
  await setVal("#mc-exp", "符合预期");
  await click("#m-save");
  const r7CsId = await browser.eval(`document.querySelector(".cs-list-card.selected").dataset.selectCs`);
  // Dual-sign (王工 disclosure + 赵经理 biz) -> publish v1 -> freeze TASK-2026-005
  await sendForDisclosure();
  await setRole("sys_tech");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-tech");
  await click("#m-close");
  await setRole("biz_owner");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-biz");
  await click("#m-close");
  await setRole("eval_owner");
  await click("#btn-open-cs-confirm");
  await click("#m-cs-publish");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click("#btn-new-formal");
  await click("#btn-manual-assemble");
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", r7CsId);
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  // 周经理 rejects QASC-001
  await setRole("qa_auditor");
  await click('[data-nav-mod="overview"]');
  const r7ClickedQa = await browser.eval(`(() => {
    const item = Array.from(document.querySelectorAll('main .notif-item')).find(el => el.textContent.includes('QASC-001'));
    const btn = item?.querySelector('button');
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!r7ClickedQa) fail("R7-H1-QA-OPEN", "周经理概览未找到 QASC-001 抽检待办");
  await sleep(150);
  await click("#m-cs-qa-spot-flag");
  await click("#m-close");
  // Verify impact list shows ONLY TASK-2026-005 before clone/rev
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click(`[data-select-cs="${r7CsId}"]`);
  await click(`[data-impact="${r7CsId}"]`);
  const impactBefore = await browser.eval(`document.getElementById('modal-root')?.innerText || ''`);
  await click("#review-close");
  if (!impactBefore.includes("TASK-2026-005") || impactBefore.includes("TASK-2026-006")) {
    fail("R7-H1-IMPACT-BEFORE", `退回后初始引用反查异常：${impactBefore}`);
  }
  // Clone 005 -> 006: MUST clear suspended CS-DRAFT-5 before write, NOT register 006 in impact!
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('[data-clone-task="TASK-2026-005"]');
  const cloneStep2 = await browser.eval(`({
    csVal: document.getElementById('wiz-caseset')?.value || '',
    notice: document.getElementById('cleared-refs-notice')?.innerText || ''
  })`);
  if (cloneStep2.csVal !== "" || !cloneStep2.notice.includes(r7CsId)) {
    fail("R7-H1-CLONE-CLEAR", `克隆冻结任务 005 未清空暂停引用的用例集或未提示：${JSON.stringify(cloneStep2)}`);
  }
  await click("#btn-wiz-save");
  await click("#btn-back-task-list");
  await click('strong[data-open-task="TASK-2026-006"]');
  await click('[data-goto-step="2"]');
  if ((await getVal("#wiz-caseset")) !== "") fail("R7-H1-CLONE-REOPEN", "保存重开 006 后仍绑定已暂停用例集");
  await click('[data-goto-step="3"]');
  if (!(await isDisabledOrMissing("#btn-run-trial"))) fail("R7-H1-CLONE-TRIAL", "006 缺可用用例集仍可试评");
  // New revision on 005 -> 005-R2: MUST ALSO clear suspended CS-DRAFT-5 before write!
  await click("#btn-back-task-list");
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="4"]');
  await click("#btn-new-plan-rev");
  const revStep2 = await browser.eval(`({
    csVal: document.getElementById('wiz-caseset')?.value || '',
    notice: document.getElementById('cleared-refs-notice')?.innerText || ''
  })`);
  if (revStep2.csVal !== "" || !revStep2.notice.includes(r7CsId)) {
    fail("R7-H1-REV-CLEAR", `冻结任务 005 新建修订 005-R2 未清空暂停引用用例集：${JSON.stringify(revStep2)}`);
  }
  // Check impact list for CS-DRAFT-5: MUST ONLY contain frozen 005 (NO 006, NO 005-R2)!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click(`[data-select-cs="${r7CsId}"]`);
  await click(`[data-impact="${r7CsId}"]`);
  const impactAfter = await browser.eval(`document.getElementById('modal-root')?.innerText || ''`);
  await click("#review-close");
  if (!impactAfter.includes("TASK-2026-005") || impactAfter.includes("TASK-2026-006") || impactAfter.includes("TASK-2026-005-R2")) {
    fail("R7-H1-IMPACT-AFTER", `暂停引用后克隆/新建修订仍写入引用反查清单：${impactAfter}`);
  }
  // Restore via 林工 independent review -> new clone (007) & revision (005-R3) DO legitimately preserve and register CS-DRAFT-5!
  await click('[data-nav-mod="overview"]');
  const r7ClickedRem = await browser.eval(`(() => {
    const item = Array.from(document.querySelectorAll('main .notif-item')).find(el => el.textContent.includes('QASC-001'));
    const btn = item?.querySelector('button');
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!r7ClickedRem) fail("R7-H1-LIN-OPEN-REM", "林工概览未找到 QASC-001 整改待办");
  await sleep(150);
  await click("#m-cs-tech");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('[data-clone-task="TASK-2026-005"]');
  await click('[data-goto-step="2"]');
  if ((await getVal("#wiz-caseset")) !== r7CsId) fail("R7-H1-RESTORED-CLONE", "林工复核恢复后克隆 005 未正常保留合法用例集引用");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click(`[data-select-cs="${r7CsId}"]`);
  await click(`[data-impact="${r7CsId}"]`);
  const impactRestored = await browser.eval(`document.getElementById('modal-root')?.innerText || ''`);
  await click("#review-close");
  if (!impactRestored.includes("TASK-2026-005") || !impactRestored.includes("TASK-2026-007") || impactRestored.includes("TASK-2026-006")) {
    fail("R7-H1-IMPACT-RESTORED", `恢复后合法克隆 007 未登记为新引用或误含旧 006：${impactRestored}`);
  }
  pass("R7-H1-CLONE-REV-SUSPEND", "已发布用例集被抽检退回后，克隆 006 与新建修订 005-R2 均在写入前清空暂停引用、引用反查仅保留冻结 005；林工复核恢复后再建草稿正常登记合法引用");

  // ==================== 23. R7-HIGH-2 (AU13/AU02): Plain Chinese for Cancel/RECONCILING, P12-UI-05 Private, 004 OBS-004 UNKNOWN/Rescore, and Business Export (Retaining Structured Codes in P08/Audit) ====================
  await resetApp();
  await setRole("eval_owner");
  // 23A. 004 Step 6 OBS-004 missing evidence & rescore -> NO UNKNOWN, plain Chinese before & after; export 004 (missing-only & fail-only), 001 (V1.4 coexist), 000 (V1.3 historical)
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-goto-step="6"]');
  const obs004Before = await mainText();
  if (
    /\bUNKNOWN\b/.test(obs004Before) ||
    !obs004Before.includes("缺少独立证据") ||
    !obs004Before.includes("暂不能判定")
  ) {
    fail("R7-H2-004-BEFORE", `004 第⑥步缺独立证据仍显示 UNKNOWN 或缺少中文说明：${obs004Before.slice(0, 700)}`);
  }
  await browser.eval(`(() => {
    window.__capturedExports = [];
    const orig = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => {
      if (blob && typeof blob.text === 'function') {
        blob.text().then((t) => window.__capturedExports.push(t));
      }
      return orig(blob);
    };
  })()`);
  // Export 004 (missing-only)
  await click("#snapshot-export");
  await click("#review-submit");
  await sleep(80);
  // Supplement OBS-004 as broken -> rescore fail-only
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "ARCH-READ-20261214-01");
  await setVal("#obs-result", "broken");
  await setVal("#obs-note", "归档服务回读确认文件损坏不可打开");
  await setChecked("#obs-verified", true);
  await click("#review-submit");
  const obs004After = await mainText();
  if (/\bUNKNOWN\b/.test(obs004After) || !obs004After.includes("由暂不能判定变为不通过")) {
    fail("R7-H2-004-AFTER", `004 补证重评后仍含 UNKNOWN 或未显示「由暂不能判定变为不通过」：${obs004After.slice(0, 700)}`);
  }
  // Export 004 (fail-only)
  await click("#snapshot-export");
  await click("#review-submit");
  await sleep(80);
  // Export 001 (V1.4 fail+missing coexist)
  await click("#btn-back-task-list");
  await click('strong[data-open-task="TASK-2026-001"]');
  await click('[data-goto-step="6"]');
  await click("#snapshot-export");
  await click("#review-submit");
  await sleep(80);
  // Export 000 (V1.3 historical frozen fail+missing -> preserves V1.3 拦截)
  await click("#btn-back-task-list");
  await click('strong[data-open-task="TASK-2026-000"]');
  await click('[data-goto-step="6"]');
  await click("#snapshot-export");
  await click("#review-submit");
  await sleep(100);
  const exportsList = await browser.eval(`window.__capturedExports || []`);
  if (exportsList.length < 4) fail("R7-H2-EXP-COUNT", `应捕获 4 份业务报告导出，实际 ${exportsList.length}`);
  for (let i = 0; i < exportsList.length; i++) {
    const expTxt = exportsList[i];
    if (/reason_codes|MISSING_REQUIRED_RESULT|MANDATORY_FAILURE_PRESENT|\bUNKNOWN\b/.test(expTxt)) {
      fail("R7-H2-EXP-RAW", `第 ${i + 1} 份业务导出报告仍暴露技术字段或 UNKNOWN：${expTxt}`);
    }
  }
  const exp001 = exportsList[2];
  const exp000 = exportsList[3];
  if (!exp001.includes("1 项未通过 / 1 项缺测或待锁定") || !exp001.includes("暂不能判定") || !exp000.includes("V1.3") || !exp000.includes("拦截（不通过）")) {
    fail("R7-H2-EXP-CONTENT", `001/000 业务导出未保留业务失败数/缺项数/历史 V1.3 规则结论：\n001:\n${exp001}\n000:\n${exp000}`);
  }
  // Verify P08-UI-07 STILL preserves structured reason_codes!
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  const ci001Retain = await mainText();
  if (!ci001Retain.includes('"reason_codes"') || !ci001Retain.includes("MISSING_REQUIRED_RESULT") || !ci001Retain.includes("MANDATORY_FAILURE_PRESENT")) {
    fail("R7-H2-CI-RETAIN", "P08-UI-07 CI/API 契约未保留原始 reason_codes");
  }
  // 23B. Cancel running formal task -> Step 5 plain Chinese (NO RECONCILING / 红线 7 / 核实外部终态 / PAUSED / RUNNING), audit keeps RECONCILING
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-001"]');
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-cancel-run");
  const cancelStep5Html = await browser.eval(`(document.getElementById('main-content')?.innerText || '')`);
  if (
    !cancelStep5Html.includes("已停止安排新任务") ||
    !cancelStep5Html.includes("异常对账台") ||
    !cancelStep5Html.includes("核对完成前不能重跑") ||
    /RECONCILING|红线 7|核实外部终态|\bPAUSED\b|\bRUNNING\b/.test(cancelStep5Html)
  ) {
    fail("R7-H2-CANCEL", `取消运行第⑤步仍暴露技术状态或缺少下一步指引：${cancelStep5Html.slice(0, 700)}`);
  }
  // 23C. P12-UI-05 add & remove 李工 + set PRIVATE -> 李工 sees plain Chinese (NO PRIVATE / SHARED / 非共享成员)
  await click('[data-nav-mod="overview"]');
  await click('[data-ov-tab="collab"]');
  await click('[data-p12-sub="P12-UI-06"]');
  await click('[data-ext-priv="SHARED"]');
  await click("#ext-p12-add-r2");
  await click('[data-ext-p12-rm-mem="reviewer2"]');
  await click('[data-ext-priv="PRIVATE"]');
  await setRole("reviewer2");
  await click('[data-p12-sub="P12-UI-05"]');
  const privMsgTxt = await mainText();
  if (!privMsgTxt.includes("仅本人可见") || !privMsgTxt.includes("联系创建人") || /\bPRIVATE\b|\bSHARED\b|非共享成员/.test(privMsgTxt)) {
    fail("R7-H2-P12-PRIV", `P12-UI-05 私有拦截仍含 PRIVATE 或 非共享成员：${privMsgTxt.slice(0, 600)}`);
  }
  // Verify Audit Logs STILL preserve structured RECONCILING & reason_codes!
  await setRole("admin");
  await openAdminSub("ops");
  const auditTxt = await browser.eval(`Array.from(document.querySelectorAll('[data-audit-record]'),r=>r.dataset.auditRecord).join(' ')`);
  if (/RECONCILING|op011|EVIDENCE_SAMPLE_CONFLICT/.test(await mainText())) fail("CF04-AUDIT","审计界面显示了内部状态码");
  if (!auditTxt.includes("RECONCILING") || !auditTxt.includes("reason_codes=")) {
    fail("R7-H2-AUDIT-RETAIN", "审计日志未保留结构化 RECONCILING 或 reason_codes 记录");
  }
  pass("R7-H2-PLAIN-EXPORT", "取消运行、P12-05 私有拦截、004 缺证据与重评、001/004/000 业务导出均为清晰中文原因与下一步（无 RECONCILING/PRIVATE/UNKNOWN/reason_codes），授权接口 P08-07 与审计日志仍保留原始字段");

  // ==================== 24. R8-B1 (AU06/AU03/AU02/AU09): Cross-Page Revocation Enforcement (P07/P06/P10/P09/P11-03/P12-04/P14/P15-02 + Restore Controls) ====================
  // 24A. Revoke 001 BEFORE 2nd rating -> P07/P06/P10/P09/P11-03/P12-04/P14/P15-02 hide & block 001; restore-only control stays SNAP-TASK-2026-001-r1
  await resetApp();
  await setRole("admin");
  await openAdminSub("permissions");
  const r8Rev001Btn = await browser.eval(`(() => {
    const r = Array.from(document.querySelectorAll('tr')).find(tr => tr.textContent.includes('TASK-2026-001'));
    return r?.querySelector('[data-toggle-bind]')?.getAttribute('data-toggle-bind') ?? null;
  })()`);
  await click(`[data-toggle-bind="${r8Rev001Btn}"]`);
  await setVal("#rv-reason", "R8 撤权跨页面复检：二评前撤销 001");
  await click("#m-rv-confirm");
  // 李工 cannot see or score HB-2026-001 in P07, P08-07 returns 403
  await setRole("reviewer2");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  if (!(await mainText()).includes('"status": 403')) fail("R8-B1-R2-P08", "二评前撤销 001 后李工查 P08-07 未返回 403");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  const r2P07Txt = await mainText();
  const r2HasScoreBtn = await exists('[data-open-hb-score="HB-2026-001"]');
  if (r2P07Txt.includes("HB-2026-001") || r2P07Txt.includes("TASK-2026-001") || r2HasScoreBtn) {
    fail("R8-B1-R2-P07", `二评前撤销 001 后李工在 P07 仍可见或可提交 HB-2026-001：${r2P07Txt.slice(0, 500)}`);
  }
  // 周经理 cannot see or lock HB-2026-001 in P07, P08-07 returns 403
  await setRole("qa_auditor");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  if (!(await mainText()).includes('"status": 403')) fail("R8-B1-QA-P08", "二评前撤销 001 后周经理查 P08-07 未返回 403");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  const qaP07Txt = await mainText();
  if (qaP07Txt.includes("HB-2026-001") || await exists('[data-lock-hb="HB-2026-001"]')) {
    fail("R8-B1-QA-P07", `撤销 001 后周经理在 P07 仍可见或可锁定 HB-2026-001：${qaP07Txt.slice(0, 500)}`);
  }
  // 林工 cannot see/rescore JOB-SCR-001 in P06-04, cannot see DIAG-2026-001 failure evidence in P10-01/02, cannot see 001 in tasks/P09/P11-03/P12-04/P14/P15-02, while authorized 004 stays usable
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  const linP06Txt = await mainText();
  if (linP06Txt.includes("JOB-SCR-001") || linP06Txt.includes("TASK-2026-001") || !linP06Txt.includes("JOB-SCR-002")) {
    fail("R8-B1-LIN-P06", `撤销 001 后林工在 P06-04 仍可见 JOB-SCR-001 或误隐藏授权作业 JOB-SCR-002：${linP06Txt.slice(0, 500)}`);
  }
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  const linP10List = await mainText();
  if (linP10List.includes("DIAG-2026-001") || linP10List.includes("总布置评审签核时限")) {
    fail("R8-B1-LIN-P10-01", `撤销 001 后 P10-01 仍可见 DIAG-2026-001：${linP10List.slice(0, 500)}`);
  }
  await click('[data-quality-sub="P10-UI-02"]');
  const linP10Det = await mainText();
  if (linP10Det.includes("DIAG-2026-001") || linP10Det.includes("TASK-2026-001") || linP10Det.includes("总布置评审签核时限") || linP10Det.includes("模型输出快照 #R2")) {
    fail("R8-B1-LIN-P10-02", `撤销 001 后 P10-02 仍泄露 DIAG-2026-001 原始失败依据：${linP10Det.slice(0, 500)}`);
  }
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  const linTasksTxt = await mainText();
  if (linTasksTxt.includes("TASK-2026-001") || !linTasksTxt.includes("TASK-2026-004")) {
    fail("R8-B1-LIN-TASKS", `撤销 001 后任务列表仍含 TASK-2026-001 或误隐藏 TASK-2026-004：${linTasksTxt.slice(0, 500)}`);
  }
  // Control: Restore 001 without any mutation -> verify P08-07 STILL r1 & missing_count=1, P06/P10/P07 restore
  await setRole("admin");
  await openAdminSub("permissions");
  await click(`[data-toggle-bind="${r8Rev001Btn}"]`);
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  const ctrlRestoreP08 = await mainText();
  if (!ctrlRestoreP08.includes('"snapshot_id": "SNAP-TASK-2026-001-r1"') || !ctrlRestoreP08.includes('"missing_count": 1')) {
    fail("R8-B1-CTRL-RESTORE", `仅撤权再恢复对照快照变化（应仍为 r1 缺测 1）：${ctrlRestoreP08.slice(0, 600)}`);
  }
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  if (!(await mainText()).includes("JOB-SCR-001")) fail("R8-B1-RESTORE-P06", "恢复 001 后 P06-04 未恢复 JOB-SCR-001");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  if (!(await mainText()).includes("DIAG-2026-001")) fail("R8-B1-RESTORE-P10", "恢复 001 后 P10-01 未恢复 DIAG-2026-001");

  // 24B. Revoke 001 AFTER 2nd rating & BEFORE lock -> 周经理 blocked -> restore 001 stays r1 -> authorized lock produces r2!
  await resetApp();
  await setRole("reviewer2");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  await click('[data-open-hb-score="HB-2026-001"]');
  await setVal("#hs-verdict", "通过");
  await setVal("#hs-reason", "R8 双评一致对照：确认条款引用一致");
  await click("#m-hs-submit");
  // Now revoke 001 before 周经理 locks
  await setRole("admin");
  await openAdminSub("permissions");
  const r8Rev001BtnB = await browser.eval(`(() => {
    const r = Array.from(document.querySelectorAll('tr')).find(tr => tr.textContent.includes('TASK-2026-001'));
    return r?.querySelector('[data-toggle-bind]')?.getAttribute('data-toggle-bind') ?? null;
  })()`);
  await click(`[data-toggle-bind="${r8Rev001BtnB}"]`);
  await setVal("#rv-reason", "R8 双评后锁定前撤销 001");
  await click("#m-rv-confirm");
  await setRole("qa_auditor");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  if ((await mainText()).includes("HB-2026-001") || await exists('[data-lock-hb="HB-2026-001"]')) {
    fail("R8-B1-AFTER-R2-LOCK-BLOCK", "双评后锁定前撤销 001，周经理在 P07 仍可见或可锁定 HB-2026-001");
  }
  // Restore 001 -> verify STILL r1 before lock -> then 周经理 locks cleanly -> advances to r2!
  await setRole("admin");
  await openAdminSub("permissions");
  await click(`[data-toggle-bind="${r8Rev001BtnB}"]`);
  await setRole("qa_auditor");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  const preLockP08 = await mainText();
  if (!preLockP08.includes('"snapshot_id": "SNAP-TASK-2026-001-r1"') || !preLockP08.includes('"missing_count": 1')) {
    fail("R8-B1-PRELOCK-R1", `双评后撤权再恢复、锁定前快照应仍为 r1 缺测 1：${preLockP08.slice(0, 600)}`);
  }
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  await click('[data-lock-hb="HB-2026-001"]');
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  const postLockP08 = await mainText();
  if (!postLockP08.includes('"snapshot_id": "SNAP-TASK-2026-001-r2"') || !postLockP08.includes('"missing_count": 0') || !postLockP08.includes('"verdict": "拦截（不通过）"')) {
    fail("R8-B1-AUTH-LOCK-R2", `恢复授权后周经理正常锁定未生成 SNAP-TASK-2026-001-r2：${postLockP08.slice(0, 600)}`);
  }
  pass("R8-B1-CROSS-PAGE-REVOKE", "二评前与双评后锁定前撤权均全链路阻断 P07/P06/P10/任务列表读写，仅撤权再恢复快照保持 r1，恢复后正常授权锁定生成 r2 且授权任务 004 不受影响");

  // ==================== 25. R8-H1 (AU09/AU02): 004 JOB-SCR-002 Unified Supplement/Rescore/Snapshot & Idempotency ====================
  // 25A. Click P06-UI-04 rescore without evidence -> blocked & opens supplement modal -> cancel keeps r1 1/1 -> supplement broken -> syncs r2 2/0 across P06/Step6/P08 -> repeat clicks stay 2/0 #2
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  const p06InitTxt = await mainText();
  if (!p06InitTxt.includes("JOB-SCR-002") || !p06InitTxt.includes("SNAP-TASK-2026-004-r1") || !p06InitTxt.includes("暂不能判定（缺独立证据，不折算 0）") || !p06InitTxt.includes("补录证据并重评分")) {
    fail("R8-H1-INIT", `P06-04 初始 JOB-SCR-002 展示不正确：${p06InitTxt.slice(0, 600)}`);
  }
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  if (!(await exists("#obs-source")) || !(await exists("#obs-result"))) {
    fail("R8-H1-GUARD-MODAL", "004 未补证点 P06-04 重评分未拦截并引导打开补证弹窗");
  }
  await click("#review-close");
  const p06AfterCancel = await mainText();
  if (!p06AfterCancel.includes("SNAP-TASK-2026-004-r1") || p06AfterCancel.includes("SNAP-TASK-2026-004-r2") || p06AfterCancel.includes("r1-r2")) {
    fail("R8-H1-CANCEL-UNCHANGED", "取消补证弹窗后 JOB-SCR-002 不应新增快照或变化");
  }
  // Now supplement with broken result from P06-04 entry
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await setVal("#obs-source", "ARC-READBACK-R8-BROKEN");
  await setVal("#obs-result", "broken");
  await setVal("#obs-note", "归档服务回读确认产物文件损坏不可读");
  await click("#obs-verified");
  await click("#review-submit");
  const p06AfterBroken = await mainText();
  if (!p06AfterBroken.includes("SNAP-TASK-2026-004-r2") || !p06AfterBroken.includes("2 / 0") || !p06AfterBroken.includes("#2") || !p06AfterBroken.includes("拦截（不通过）") || p06AfterBroken.includes("r1-r2")) {
    fail("R8-H1-BROKEN-P06", `P06-04 补证判负后未同步为 2/0 #2 SNAP-TASK-2026-004-r2：${p06AfterBroken.slice(0, 650)}`);
  }
  // Repeat rescore clicks twice -> MUST remain 2 / 0 and #2 (never 3 / 0!)
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  const p06AfterRepeat = await mainText();
  if (!p06AfterRepeat.includes("2 / 0") || p06AfterRepeat.includes("3 / 0") || p06AfterRepeat.includes("#3") || p06AfterRepeat.includes("SNAP-TASK-2026-004-r3")) {
    fail("R8-H1-IDEMPOTENT-004", `重复点击 JOB-SCR-002 重评分导致多计或伪造轮次：${p06AfterRepeat.slice(0, 650)}`);
  }
  // Verify Step 6 & P08-07 match SNAP-TASK-2026-004-r2 & 拦截（不通过）
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-004");
  const p08Broken004 = await mainText();
  if (!p08Broken004.includes('"snapshot_id": "SNAP-TASK-2026-004-r2"') || !p08Broken004.includes('"missing_count": 0') || !p08Broken004.includes('"verdict": "拦截（不通过）"') || !p08Broken004.includes('"gate_pass": false')) {
    fail("R8-H1-BROKEN-P08", `P06-04 补证判负后 P08-07 未同步为 SNAP-TASK-2026-004-r2：${p08Broken004.slice(0, 600)}`);
  }
  // 25B. Separate clean session: supplement intact from TASK-2026-004 Step 6 -> verify P06-04 & P08-07 BOTH sync to SNAP-TASK-2026-004-r2, 2/0, 通过!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "ARC-READBACK-R8-INTACT");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "归档服务回读确认输出完整可读");
  await click("#obs-verified");
  await click("#review-submit");
  const step6Intact004 = await mainText();
  if (!step6Intact004.includes("SNAP-TASK-2026-004-r2") || !step6Intact004.includes("通过")) {
    fail("R8-H1-INTACT-STEP6", `004 第⑥步补证判通过后未生成 SNAP-TASK-2026-004-r2：${step6Intact004.slice(0, 600)}`);
  }
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  const p06Intact004 = await mainText();
  if (!p06Intact004.includes("SNAP-TASK-2026-004-r2") || !p06Intact004.includes("2 / 0") || !p06Intact004.includes("#2") || !p06Intact004.includes("重评分完成（第 2 轮 · 通过）")) {
    fail("R8-H1-INTACT-P06", `004 第⑥步补证判通过后 P06-04 未同步为 2/0 #2 通过：${p06Intact004.slice(0, 650)}`);
  }
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-004");
  const p08Intact004 = await mainText();
  if (!p08Intact004.includes('"snapshot_id": "SNAP-TASK-2026-004-r2"') || !p08Intact004.includes('"missing_count": 0') || !p08Intact004.includes('"verdict": "通过"') || !p08Intact004.includes('"gate_pass": true')) {
    fail("R8-H1-INTACT-P08", `004 第⑥步补证判通过后 P08-07 未同步为 r2 通过：${p08Intact004.slice(0, 600)}`);
  }
  pass("R8-H1-004-SYNC-IDEMPOTENT", "004 两个入口（P06-04 与第⑥步）统一补证/重评/快照数据源：缺证阻断并引导补证、判负/判通过均同步 r2 与 P08-07、重复重评幂等不超样本总数");

  // ==================== 26. R8-H2 (AU13/AU02): Zero Raw UNKNOWN / RESCORE on P04-02, P05-01, P06-04 ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p04"]');
  await click('[data-spec-sub="P04-UI-02"]');
  const r8P04Txt = await mainText();
  if (/\bUNKNOWN\b/.test(r8P04Txt) || !r8P04Txt.includes("尚未取得车辆回读结果，暂不能判定。请补录回读记录。")) {
    fail("R8-H2-P04", `P04-02 仍含 UNKNOWN 或缺少原因与下一步提示：${r8P04Txt.slice(0, 600)}`);
  }
  await click('[data-ext-can-fix="CAR-E-02"]');
  if (!(await mainText()).includes("已核验通过（已补录车辆回读）")) {
    fail("R8-H2-P04-FIX", "P04-02 补录回读记录后未更新为已核验通过");
  }
  await click('[data-spec-group="p05"]');
  await click('[data-spec-sub="P05-UI-01"]');
  const r8P05Txt = await mainText();
  if (/\bUNKNOWN\b/.test(r8P05Txt) || !r8P05Txt.includes("记录缺失（暂不能判定）") || !r8P05Txt.includes("暂未取得重排分数，无法核实该环节。请补齐记录后重新验证。")) {
    fail("R8-H2-P05", `P05-01 重排器仍含 UNKNOWN 或缺少原因与下一步提示：${r8P05Txt.slice(0, 600)}`);
  }
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  const r8P06Txt = await mainText();
  if (/\bUNKNOWN\b|\bRESCORE\b/.test(r8P06Txt) || !r8P06Txt.includes("仅看暂不能判定") || !r8P06Txt.includes("已评 / 暂不能判定") || !r8P06Txt.includes("重新评分")) {
    fail("R8-H2-P06", `P06-04 仍含 UNKNOWN/RESCORE 或缺少白话筛选/表头/按钮：${r8P06Txt.slice(0, 600)}`);
  }
  pass("R8-H2-NO-UNKNOWN-COPY", "P04-02 车辆回读、P05-01 重排器与 P06-04 评分作业筛选/表头/状态/按钮均已改为业务中文原因与下一步（零 UNKNOWN / RESCORE）");

  // ==================== 27. R9-B1 (AU06/AU09): P09-UI-01 Experiment Creation Role + Authorized Published Snapshots Guard ====================
  await resetApp();
  await setRole("admin");
  await openAdminSub("permissions");
  const r9Rev001 = await browser.eval(`(() => {
    const r = Array.from(document.querySelectorAll('tr')).find(tr => tr.textContent.includes('TASK-2026-001'));
    return r?.querySelector('[data-toggle-bind]')?.getAttribute('data-toggle-bind') ?? null;
  })()`);
  await click(`[data-toggle-bind="${r9Rev001}"]`);
  await setVal("#rv-reason", "R9 P09 创建鉴权复测：撤销 001");
  await click("#m-rv-confirm");
  // 李工 cannot create experiment
  await setRole("reviewer2");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-01"]');
  if (!(await isDisabledOrMissing("#ext-p09-new")) || !(await mainText()).includes("无权新建对比实验")) {
    fail("R9-B1-LI-BLOCK", "二评员李工在 P09-UI-01 应禁用新建对比实验并提示无权");
  }
  // 林工 opens create form twice while 001 is revoked -> dropdown MUST exclude SNAP-TASK-2026-001-r1 & never write on click
  await setRole("eval_owner");
  await click("#ext-p09-new");
  await click("#ext-p09-new");
  const p09OptsRev001 = await browser.eval(`({
    base: Array.from(document.querySelectorAll('#ext-p09-c-base option')).map(o => o.value),
    cand: Array.from(document.querySelectorAll('#ext-p09-c-cand option')).map(o => o.value),
    txt: document.querySelector('main')?.innerText || ''
  })`);
  if (p09OptsRev001.base.includes("SNAP-TASK-2026-001-r1") || p09OptsRev001.cand.includes("SNAP-TASK-2026-001-r1") || p09OptsRev001.txt.includes("EXP-2026-03")) {
    fail("R9-B1-REV001-OPT", `撤权 001 后 P09 新建表单仍含 001-r1 或直接写入了 EXP-2026-03：${JSON.stringify(p09OptsRev001).slice(0, 500)}`);
  }
  await click("#ext-p09-create-cancel");
  // Revoke ALL formal tasks -> clicking + 新建对比实验 MUST be blocked (0 writes)
  await setRole("admin");
  await openAdminSub("permissions");
  const r9AllRem = await browser.eval(`Array.from(document.querySelectorAll('[data-toggle-bind]')).filter(b => b.textContent.includes('立即撤权')).map(b => b.getAttribute('data-toggle-bind'))`);
  for (const idx of r9AllRem) {
    await click(`[data-toggle-bind="${idx}"]`);
    await setVal("#rv-reason", "R9 全撤正式任务验证");
    await click("#m-rv-confirm");
  }
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-01"]');
  await click("#ext-p09-new");
  await click("#ext-p09-new");
  if ((await exists("#ext-p09-create-submit")) || !(await mainText()).includes("需至少 2 份")) {
    fail("R9-B1-ALL-REV-BLOCK", "全撤正式任务后 P09-UI-01 未阻断新建对比实验");
  }
  // Restore ALL -> verify NO phantom EXP-2026-03/04 appeared; only EXP-2026-01 & EXP-2026-02
  await setRole("admin");
  await openAdminSub("permissions");
  const r9AllRestore = await browser.eval(`Array.from(document.querySelectorAll('[data-toggle-bind]')).filter(b => b.textContent.includes('恢复')).map(b => b.getAttribute('data-toggle-bind'))`);
  for (const idx of r9AllRestore) {
    await click(`[data-toggle-bind="${idx}"]`);
  }
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-01"]');
  const p09AfterRestore = await mainText();
  if (!p09AfterRestore.includes("EXP-2026-01") || !p09AfterRestore.includes("EXP-2026-02") || p09AfterRestore.includes("EXP-2026-03") || p09AfterRestore.includes("EXP-2026-04")) {
    fail("R9-B1-RESTORE-CLEAN", `恢复全部授权后出现撤权期间多出的实验或未恢复原实验：${p09AfterRestore.slice(0, 600)}`);
  }
  // Legitimate creation: without variable -> draft (NOT 可比); with variable -> formal 可比
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-name", "未声明变量草稿对照");
  await setVal("#ext-p09-c-var", "");
  await click("#ext-p09-create-submit");
  const p09DraftTxt = await mainText();
  if (!p09DraftTxt.includes("EXP-2026-03") || !p09DraftTxt.includes("未声明比较变量，未生成正式结论")) {
    fail("R9-B1-DRAFT-NOVAR", `未声明比较变量未存为草稿：${p09DraftTxt.slice(0, 600)}`);
  }
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-name", "正式声明变量对比");
  await setVal("#ext-p09-c-var", "系统提示词与归档核验规则");
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-001-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-004-r1");
  await click("#ext-p09-create-submit");
  const p09FormalTxt = await mainText();
  if (!p09FormalTxt.includes("EXP-2026-04") || !p09FormalTxt.includes("SNAP-TASK-2026-004-r1") || !p09FormalTxt.includes("系统提示词与归档核验规则")) {
    fail("R9-B1-FORMAL-CREATE", `林工合法创建正式对比实验未生效：${p09FormalTxt.slice(0, 600)}`);
  }
  pass("R9-B1-P09-EXP-AUTH", "P09-UI-01 角色与快照授权前置复检通过：李工禁建、撤权 001 禁选 001-r1、全撤阻断且恢复零多余实验、缺变量仅存草稿、林工合法选择两份已发布快照可正常创建");

  // ==================== 28. R9-H1 (AU09/AU06): P10-UI-01 Real Snapshot & Sample Binding (No Explore Task 002 Fabrication) ====================
  await resetApp();
  await setRole("admin");
  await openAdminSub("permissions");
  const r9DiagRev001 = await browser.eval(`(() => {
    const r = Array.from(document.querySelectorAll('tr')).find(tr => tr.textContent.includes('TASK-2026-001'));
    return r?.querySelector('[data-toggle-bind]')?.getAttribute('data-toggle-bind') ?? null;
  })()`);
  await click(`[data-toggle-bind="${r9DiagRev001}"]`);
  await setVal("#rv-reason", "R9 P10 新建诊断真实来源复测：撤销 001");
  await click("#m-rv-confirm");
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  const p10OptsRev001 = await browser.eval(`({
    snaps: Array.from(document.querySelectorAll('#ext-p10-c-snap option')).map(o => o.value),
    samples: Array.from(document.querySelectorAll('#ext-p10-c-sample option')).map(o => o.value)
  })`);
  if (
    p10OptsRev001.snaps.some((v) => v.includes("TASK-2026-001") || v.includes("TASK-2026-002")) ||
    !p10OptsRev001.snaps.includes("TASK-2026-004::SNAP-TASK-2026-004-r1") ||
    p10OptsRev001.samples.includes("SMP-001") ||
    !p10OptsRev001.samples.includes("OBS-004")
  ) {
    fail("R9-H1-DIAG-OPTS", `撤权 001 后 P10 新建来源误含 001/002 或 SMP-001：${JSON.stringify(p10OptsRev001)}`);
  }
  await setVal("#ext-p10-c-snap", "TASK-2026-004::SNAP-TASK-2026-004-r1");
  await setVal("#ext-p10-c-sample", "OBS-004");
  await click("#ext-p10-create-submit");
  await click('[data-ext-p10-open="DIAG-2026-004"]');
  const diag004Det = await mainText();
  if (!diag004Det.includes("TASK-2026-004") || !diag004Det.includes("SNAP-TASK-2026-004-r1") || !diag004Det.includes("OBS-004") || !diag004Det.includes("归档产物独立打开核验") || diag004Det.includes("TASK-2026-002") || diag004Det.includes("SMP-001")) {
    fail("R9-H1-DIAG-MATCH", `新建诊断单 DIAG-2026-004 来源/样本/证据不符：${diag004Det.slice(0, 650)}`);
  }
  // Revoke ALL formal tasks -> MUST block creating new diagnosis (never fall back to explore TASK-2026-002!)
  await setRole("admin");
  await openAdminSub("permissions");
  const r9DiagAllRem = await browser.eval(`Array.from(document.querySelectorAll('[data-toggle-bind]')).filter(b => b.textContent.includes('立即撤权')).map(b => b.getAttribute('data-toggle-bind'))`);
  for (const idx of r9DiagAllRem) {
    await click(`[data-toggle-bind="${idx}"]`);
    await setVal("#rv-reason", "R9 P10 全撤正式任务验证");
    await click("#m-rv-confirm");
  }
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  const p10AllRevTxt = await mainText();
  if ((await exists("#ext-p10-create-submit")) || p10AllRevTxt.includes("DIAG-2026-005") || !p10AllRevTxt.includes("探索任务")) {
    fail("R9-H1-ALL-REV-DIAG", `全撤正式任务后 P10-UI-01 未阻断建单或误建探索任务 002 诊断：${p10AllRevTxt.slice(0, 600)}`);
  }
  pass("R9-H1-P10-REAL-SOURCE", "P10-UI-01 新建诊断单强制绑定有权已发布真实快照与所属样本，单撤 001 后准确绑定 004/OBS-004，全撤阻断绝不误挂探索任务 002 或 SMP-001");

  // ==================== 29. R9-H2 (AU09/AU02): JOB-SCR-001 Unified Task Snapshot Publishing & Idempotency (From r1 & Post-Lock r2) ====================
  // 29A. Rescore JOB-SCR-001 from r1 (before lock) -> real SNAP-TASK-2026-001-r2 in P06/Step6/P08, preserves 1 missing manual lock, repeat click idempotent!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-001"]');
  const p06After001R1 = await mainText();
  if (!p06After001R1.includes("SNAP-TASK-2026-001-r2") || p06After001R1.includes("SNAP-TASK-2026-001-r1-r2") || !p06After001R1.includes("118 / 1") || !p06After001R1.includes("待人工锁定")) {
    fail("R9-H2-001-R1-P06", `001 从 r1 重评未生成真实 SNAP-TASK-2026-001-r2 或误清人工缺项：${p06After001R1.slice(0, 650)}`);
  }
  // Repeat rescore click -> idempotent (still r2, never r3!)
  await click('[data-ext-rescore-job="JOB-SCR-001"]');
  if ((await mainText()).includes("SNAP-TASK-2026-001-r3")) {
    fail("R9-H2-001-R1-IDEM", "001 重复重评误生成 r3 快照");
  }
  // Verify P08-UI-07 & Step 6 snapshot history BOTH show SNAP-TASK-2026-001-r2 with missing_count=1
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  const p08After001R1 = await mainText();
  if (!p08After001R1.includes('"snapshot_id": "SNAP-TASK-2026-001-r2"') || !p08After001R1.includes('"missing_count": 1') || !p08After001R1.includes('"verdict": "暂不能判定"')) {
    fail("R9-H2-001-R1-P08", `001 从 r1 重评后 P08-07 未同步为 SNAP-TASK-2026-001-r2（缺测 1）：${p08After001R1.slice(0, 600)}`);
  }
  await click('[data-eval-tab="tasks"]');
  await click('button[data-open-task="TASK-2026-001"]');
  const step6After001R1 = await mainText();
  if (!step6After001R1.includes("SNAP-TASK-2026-001-r2") || !step6After001R1.includes("快照历史链（2）")) {
    fail("R9-H2-001-R1-STEP6", `001 第⑥步未追溯到重评新快照 SNAP-TASK-2026-001-r2：${step6After001R1.slice(0, 600)}`);
  }
  // 29B. Lock HB-2026-001 first (r1 -> r2) -> then rescore JOB-SCR-001 -> publishes REAL SNAP-TASK-2026-001-r3 in P06/Step6/P08, repeat click idempotent!
  await resetApp();
  await setRole("reviewer2");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  await click('[data-open-hb-score="HB-2026-001"]');
  await setVal("#hs-verdict", "通过");
  await setVal("#hs-reason", "R9 锁定前二评确认一致");
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-lock-hb="HB-2026-001"]');
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  const p06PreR3 = await mainText();
  if (!p06PreR3.includes("SNAP-TASK-2026-001-r2") || !p06PreR3.includes("118 / 0")) {
    fail("R9-H2-001-LOCK-SYNC", `锁定 001 后 P06-04 未自动同步为 r2 / 118/0：${p06PreR3.slice(0, 600)}`);
  }
  await click('[data-ext-rescore-job="JOB-SCR-001"]');
  const p06AfterR3 = await mainText();
  if (!p06AfterR3.includes("SNAP-TASK-2026-001-r3") || p06AfterR3.includes("SNAP-TASK-2026-001-r1-r2") || !p06AfterR3.includes("118 / 0")) {
    fail("R9-H2-001-R3-P06", `锁定后重评 001 未生成真实 SNAP-TASK-2026-001-r3：${p06AfterR3.slice(0, 650)}`);
  }
  await click('[data-ext-rescore-job="JOB-SCR-001"]');
  if ((await mainText()).includes("SNAP-TASK-2026-001-r4")) {
    fail("R9-H2-001-R3-IDEM", "锁定后重复重评 001 误生成 r4 快照");
  }
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  const p08AfterR3 = await mainText();
  if (!p08AfterR3.includes('"snapshot_id": "SNAP-TASK-2026-001-r3"') || !p08AfterR3.includes('"missing_count": 0') || !p08AfterR3.includes('"verdict": "拦截（不通过）"')) {
    fail("R9-H2-001-R3-P08", `锁定后重评 001 后 P08-07 未同步为 SNAP-TASK-2026-001-r3：${p08AfterR3.slice(0, 600)}`);
  }
  await click('[data-eval-tab="tasks"]');
  await click('button[data-open-task="TASK-2026-001"]');
  const step6AfterR3 = await mainText();
  if (!step6AfterR3.includes("SNAP-TASK-2026-001-r3") || !step6AfterR3.includes("快照历史链（3）")) {
    fail("R9-H2-001-R3-STEP6", `锁定后重评 001 第⑥步历史链未完整追溯 r1/r2/r3：${step6AfterR3.slice(0, 600)}`);
  }
  pass("R9-H2-001-RESCORE-SYNC", "001 作业重评（r1 缺人工锁→r2 保留缺项；锁定后 r2→r3 零缺项）均走真实任务快照发布，P06/第⑥步历史/P08 一致可追溯且重复请求幂等不增版");

  // ==================== 30. R9-M1 (AU13): P05-UI-01 Rerank Restore & Reopen Updates Note Consistently ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p05"]');
  await click('[data-spec-sub="P05-UI-01"]');
  await click('[data-ext-toggle-obs="5"]');
  await click("#ext-p05-obs-save");
  await click('[data-spec-sub="P05-UI-04"]');
  await click('[data-spec-sub="P05-UI-01"]');
  const p05Restored = await mainText();
  if (!p05Restored.includes("可获取（已验）") || !p05Restored.includes("已补齐重排分数记录并核验通过") || p05Restored.includes("暂未取得重排分数")) {
    fail("R9-M1-P05-RESTORE", `P05-01 重排器恢复可用保存重开后说明仍提示缺失：${p05Restored.slice(0, 700)}`);
  }
  await click('[data-ext-toggle-obs="5"]');
  await click("#ext-p05-obs-save");
  await click('[data-spec-sub="P05-UI-04"]');
  await click('[data-spec-sub="P05-UI-01"]');
  const p05MissingAgain = await mainText();
  if (!p05MissingAgain.includes("记录缺失（暂不能判定）") || !p05MissingAgain.includes("暂未取得重排分数，无法核实该环节。请补齐记录后重新验证。")) {
    fail("R9-M1-P05-MISSING", `P05-01 重排器再次模拟缺失后未同步恢复缺项提示：${p05MissingAgain.slice(0, 700)}`);
  }
  pass("R9-M1-P05-OBS-SYNC", "P05-UI-01 重排器恢复可用并保存重开后状态与说明同步为已补齐核验，再次模拟缺失时同步恢复缺项指引，无自相矛盾提示");

  // ==================== 31. R10-B1 (AU06/AU09): Open Form Revocation Clears Stale Content & Forbids Auto Source Switch (P10 & P09) ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  await setVal("#ext-p10-c-sample", "SMP-002");
  const p10BeforeRev = await browser.eval(`({ snap: document.getElementById('ext-p10-c-snap')?.value, sample: document.getElementById('ext-p10-c-sample')?.value, title: document.getElementById('ext-p10-c-title')?.value })`);
  if (!p10BeforeRev.snap?.includes("TASK-2026-001") || p10BeforeRev.sample !== "SMP-002" || !p10BeforeRev.title?.includes("总布置评审签核时限")) {
    fail("R10-B1-P10-PRE", `P10 打开新建诊断选 SMP-002 预置失败：${JSON.stringify(p10BeforeRev)}`);
  }
  // 张工 revokes 001 while P10 form is open!
  await setRole("admin");
  await openAdminSub("permissions");
  const r10Rev001Idx = await browser.eval(`(() => {
    const r = Array.from(document.querySelectorAll('tr')).find(tr => tr.textContent.includes('TASK-2026-001'));
    return r ? r.querySelector('[data-toggle-bind]')?.getAttribute('data-toggle-bind') : null;
  })()`);
  await click(`[data-toggle-bind="${r10Rev001Idx}"]`);
  await setVal("#rv-reason", "R10 阻塞 1 打开表单后撤权验证");
  await click("#m-rv-confirm");
  // 林工 checks P08-07 (403) then returns to P10-UI-01 -> MUST clear selection & summary, MUST NOT auto-switch to 004/OBS-004!
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  if (!(await mainText()).includes('"status": 403')) fail("R10-B1-LIN-403", "撤权 001 后林工查 P08-07 未返回 403");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  const p10AfterRev = await browser.eval(`({
    snap: document.getElementById('ext-p10-c-snap')?.value,
    sample: document.getElementById('ext-p10-c-sample')?.value,
    title: document.getElementById('ext-p10-c-title')?.value,
    txt: document.getElementById('main-content')?.textContent || ''
  })`);
  if (
    p10AfterRev.snap !== "" || p10AfterRev.sample !== "" || p10AfterRev.title !== "" ||
    p10AfterRev.txt.includes("总布置评审签核时限") || p10AfterRev.txt.includes("48 小时快捷审批") ||
    !p10AfterRev.txt.includes("原来源已失效")
  ) {
    fail("R10-B1-P10-STALE-CLEAR", `撤权 001 后返回 P10 未清空失效来源或自动换源/残留旧摘要：${JSON.stringify({ ...p10AfterRev, txt: p10AfterRev.txt.slice(0, 500) })}`);
  }
  // Clicking submit directly MUST block and log audit, creating NO DIAG-2026-004!
  await click("#ext-p10-create-submit");
  if ((await mainText()).includes("DIAG-2026-004")) fail("R10-B1-P10-DIRECT-WRITE", "失权后未重选直接点保存竟写入 DIAG-2026-004");
  // Switch to 李工: 403 on 001 and ZERO leaked 001 content in P10 list or evidence chain!
  await setRole("reviewer2");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  if (!(await mainText()).includes('"status": 403')) fail("R10-B1-LI-403", "撤权 001 后李工查 P08-07 未返回 403");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  const liP10Txt = await mainText();
  if (liP10Txt.includes("DIAG-2026-004") || liP10Txt.includes("总布置评审签核时限") || liP10Txt.includes("48 小时快捷审批")) {
    fail("R10-B1-LI-LEAK", `李工在 P10 读到泄露的 001 内容或异常生成的 DIAG-2026-004：${liP10Txt.slice(0, 500)}`);
  }
  // 林工 manually re-selects 004 / OBS-004 -> populates 004 summary & saves cleanly!
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await setVal("#ext-p10-c-snap", "TASK-2026-004::SNAP-TASK-2026-004-r1");
  await setVal("#ext-p10-c-sample", "OBS-004");
  const p10ReselTitle = await browser.eval(`document.getElementById('ext-p10-c-title')?.value || ''`);
  if (!p10ReselTitle.includes("归档产物独立打开核验") || p10ReselTitle.includes("总布置评审签核时限")) {
    fail("R10-B1-P10-RESEL", `重选 004/OBS-004 后摘要未切换为 004 内容：${p10ReselTitle}`);
  }
  await click("#ext-p10-create-submit");
  if (!(await mainText()).includes("DIAG-2026-004") || !(await mainText()).includes("归档产物独立打开核验")) {
    fail("R10-B1-P10-RESEL-SAVE", "重选 004/OBS-004 后正常保存失败");
  }
  // Check audit recorded rejection/invalidation
  await setRole("admin");
  await openAdminSub("ops");
  const b1AuditTxt = await mainText();
  if (!b1AuditTxt.includes("SOURCE_INVALIDATED")) fail("R10-B1-AUDIT", "打开表单后撤权清理与拦截未写入审计日志");
  // Restore 001 -> test P09 open form + revoke 001 + return + manual re-select + auto name sync
  await openAdminSub("permissions");
  await click(`[data-toggle-bind="${r10Rev001Idx}"]`);
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-01"]');
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-var", "提示词版本");
  // Normal manual switch syncs auto name!
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-004-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-000-r1");
  const p09SyncName = await browser.eval(`document.getElementById('ext-p09-c-name')?.value || ''`);
  if (!p09SyncName.includes("TASK-2026-004 vs TASK-2026-000")) {
    fail("R10-B1-P09-AUTONAME", `手动换选快照时默认实验名未同步：${p09SyncName}`);
  }
  // Set back to 001 vs 004, then revoke 001 -> MUST clear base & default name (NO auto swap to 004/000!)
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-001-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-004-r1");
  await setRole("admin");
  await openAdminSub("permissions");
  await click(`[data-toggle-bind="${r10Rev001Idx}"]`);
  await setVal("#rv-reason", "R10 阻塞 1 P09 表单撤权验证");
  await click("#m-rv-confirm");
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-01"]');
  const p09AfterRev = await browser.eval(`({
    base: document.getElementById('ext-p09-c-base')?.value,
    cand: document.getElementById('ext-p09-c-cand')?.value,
    name: document.getElementById('ext-p09-c-name')?.value,
    txt: document.getElementById('main-content')?.textContent || ''
  })`);
  if (p09AfterRev.base !== "" || p09AfterRev.cand !== "SNAP-TASK-2026-004-r1" || p09AfterRev.name !== "" || p09AfterRev.txt.includes("TASK-2026-001 vs TASK-2026-004")) {
    fail("R10-B1-P09-STALE-CLEAR", `撤权 001 后返回 P09 未清空失效基准/旧名称或自动换源为 004/000：${JSON.stringify({ ...p09AfterRev, txt: p09AfterRev.txt.slice(0, 400) })}`);
  }
  await click("#ext-p09-create-submit");
  if ((await mainText()).includes("EXP-2026-03")) fail("R10-B1-P09-DIRECT-WRITE", "P09 失权未重选直接提交竟写入 EXP-2026-03");
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-000-r1");
  const p09ReselName = await browser.eval(`document.getElementById('ext-p09-c-name')?.value || ''`);
  if (!p09ReselName.includes("TASK-2026-000 vs TASK-2026-004")) fail("R10-B1-P09-RESEL-NAME", `P09 重选 000 后名称未同步：${p09ReselName}`);
  await click("#ext-p09-create-submit");
  if (!(await mainText()).includes("EXP-2026-03")) fail("R10-B1-P09-RESEL-SAVE", "P09 重选合法快照后保存失败");
  pass("R10-B1-STALE-FORM-REVOKE", "P10/P09 打开表单后撤权立即清除失效来源、旧摘要与原默认名（零泄露、禁自动换源写入、直接提交 403 留审计），手工换选同步名称且重选/恢复可正常保存");

  // ==================== 32. R10-B2 (AU06/AU09): Unified Role Guards Across P09-04, P03-03 & P10-02 ====================
  await resetApp();
  await setRole("reviewer2");
  // 李工 in P09-UI-04: button disabled + banner
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-04"]');
  if (!(await isDisabledOrMissing('[data-ext-to-diag="RAG-019"]')) || !(await mainText()).includes("无权发起 P10 问题诊断单")) {
    fail("R10-B2-LI-P0904", "李工在 P09-UI-04 仍可点击发起 P10 诊断");
  }
  // Verify handler defense-in-depth (if invoked directly while role is reviewer2 -> blocked + audited, 0 writes!)
  await browser.eval(`(() => { const b = document.querySelector('[data-ext-to-diag="RAG-019"]'); if (b && b.onclick) b.onclick(); })()`);
  await sleep(60);
  // 李工 in P03-UI-03: button disabled + banner
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p03"]');
  await click('[data-spec-sub="P03-UI-03"]');
  if (!(await isDisabledOrMissing('[data-ext-to-diag="MS-02"]')) || !(await mainText()).includes("无权发起 P10 问题诊断单")) {
    fail("R10-B2-LI-P0303", "李工在 P03-UI-03 仍可点击转 P10 诊断");
  }
  await browser.eval(`(() => { const b = document.querySelector('[data-ext-to-diag="MS-02"]'); if (b && b.onclick) b.onclick(); })()`);
  await sleep(60);
  // 李工 in P10-UI-02: recat & save button disabled + banner + handler blocks mutation
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click('[data-ext-p10-open="DIAG-2026-001"]');
  if (!(await isDisabledOrMissing("#ext-p10-recat")) || !(await isDisabledOrMissing("#ext-p10-save-cat")) || !(await mainText()).includes("无权调整五类归因")) {
    fail("R10-B2-LI-P1002", "李工在 P10-UI-02 仍可修改 DIAG-2026-001 归因");
  }
  await browser.eval(`(() => { const s = document.getElementById('ext-p10-recat'); if (s) s.value = '平台环境'; const b = document.getElementById('ext-p10-save-cat'); if (b && b.onclick) b.onclick(); })()`);
  await sleep(60);
  // Switch to 林工: confirm ZERO new issues from 李工 & DIAG-2026-001 still 产品质量!
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  const linCheckLiTxt = await mainText();
  if (linCheckLiTxt.includes("DIAG-2026-004") || !linCheckLiTxt.includes("产品质量")) {
    fail("R10-B2-LI-ZERO-WRITE", `李工越权操作导致新增诊断单或改写归因：${linCheckLiTxt.slice(0, 500)}`);
  }
  // Verify audit logs recorded 李工's 403 denials
  await setRole("admin");
  await openAdminSub("ops");
  const b2AuditTxt = await mainText();
  if (!b2AuditTxt.includes("越权从快捷入口发起 P10 问题诊断单") || !b2AuditTxt.includes("越权调整诊断单归因")) {
    fail("R10-B2-AUDIT", "李工越权转单与改归因拒绝未留审计记录");
  }
  // Positive control: 林工 CAN create from P09-04 & P03-03 and CAN recategorize DIAG-2026-001, plus revoke/restore check!
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-04"]');
  await click('[data-ext-to-diag="RAG-019"]');
  if (!(await mainText()).includes("DIAG-2026-004")) fail("R10-B2-LIN-P0904", "林工合法从 P09-UI-04 转单失败");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p03"]');
  await click('[data-spec-sub="P03-UI-03"]');
  await click('[data-ext-to-diag="MS-02"]');
  if (!(await mainText()).includes("DIAG-2026-005")) fail("R10-B2-LIN-P0303", "林工合法从 P03-UI-03 转单失败");
  await click('[data-quality-sub="P10-UI-01"]');
  await click('[data-ext-p10-open="DIAG-2026-001"]');
  await setVal("#ext-p10-recat", "平台环境");
  await click("#ext-p10-save-cat");
  await click('[data-quality-sub="P10-UI-01"]');
  await click('[data-ext-p10-open="DIAG-2026-001"]');
  if ((await browser.eval(`document.getElementById('ext-p10-recat')?.value`)) !== "平台环境") {
    fail("R10-B2-LIN-RECAT", "林工合法调整 DIAG-2026-001 归因重开后未持久化");
  }
  pass("R10-B2-CROSS-ENTRY-ROLE", "P09-04、P03-03 快捷转单与 P10-02 调整归因统一角色校验：李工全入口禁用且底层 403 留痕零写入，林工合法操作与重开正常");

  // ==================== 33. R10-H1 (AU09/AU06): Draft Gating & Real Snapshot Pairing (No Fake 148 / RAG-019) ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-01"]');
  // 33A: Draft experiment 001 vs 004 (empty variable)
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-001-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-004-r1");
  await setVal("#ext-p09-c-var", "");
  await click("#ext-p09-create-submit");
  await click('[data-ext-p09-open="EXP-2026-03"]');
  const p0902Draft = await mainText();
  if (p0902Draft.includes("DS-RAG-POLICY") || p0902Draft.includes("150 样本一致") || !p0902Draft.includes("DS-OFFICE-PDF") || !p0902Draft.includes("DS-OFFICE-GEN")) {
    fail("R10-H1-DRAFT-TREE", `001 vs 004 草稿差异树误用 RAG 150 样本或未展示真实数据集差异：${p0902Draft.slice(0, 500)}`);
  }
  await click('[data-quality-sub="P09-UI-03"]');
  const p0903Draft = await mainText();
  if (
    p0903Draft.includes("支持单因子归因") || p0903Draft.includes("支持正式选型与基线晋升申请") || p0903Draft.includes("148") ||
    !p0903Draft.includes("禁止正式归因（草稿）") || !p0903Draft.includes("2 / 0")
  ) {
    fail("R10-H1-DRAFT-REPORT", `001 vs 004 草稿可比性报告仍提示支持正式选型或误报 148 配对：${p0903Draft.slice(0, 600)}`);
  }
  await click('[data-quality-sub="P09-UI-04"]');
  const p0904Draft = await mainText();
  if (p0904Draft.includes("RAG-019") || (await exists("[data-ext-to-diag]")) || !p0904Draft.includes("OBS-004") || !p0904Draft.includes("SMP-001")) {
    fail("R10-H1-DRAFT-PAIRS", `001 vs 004 草稿配对页误现 RAG-019 或允许转单：${p0904Draft.slice(0, 600)}`);
  }
  // 33B: Formal experiment 001 vs 004 (variable declared) -> STILL real 0 paired / 6 unpaired, NO RAG-019 transfer!
  await click('[data-quality-sub="P09-UI-01"]');
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-001-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-004-r1");
  await setVal("#ext-p09-c-var", "提示词版本");
  await click("#ext-p09-create-submit");
  await click('[data-ext-p09-open="EXP-2026-04"]');
  await click('[data-quality-sub="P09-UI-03"]');
  const p0903Formal = await mainText();
  if (
    p0903Formal.includes("148") || p0903Formal.includes("支持单因子归因") ||
    !p0903Formal.includes("不可比") || !p0903Formal.includes("禁止正式归因（材料不足）")
  ) {
    fail("R10-H1-FORMAL-INCOMP", `001 vs 004 填变量后未按实际样本无交集判不可比：${p0903Formal.slice(0, 600)}`);
  }
  await click('[data-quality-sub="P09-UI-04"]');
  const p0904Formal = await mainText();
  if (p0904Formal.includes("RAG-019") || (await exists("[data-ext-to-diag]")) || !p0904Formal.includes("OBS-004")) {
    fail("R10-H1-FORMAL-PAIRS", `001 vs 004 填变量后配对页仍含 RAG-019 或允许转单：${p0904Formal.slice(0, 600)}`);
  }
  // 33C: Positive control — existing legal RAG experiment EXP-2026-01 STILL pairs 148 & allows 林工 transferring RAG-019!
  await click('[data-quality-sub="P09-UI-01"]');
  await click('[data-ext-p09-open="EXP-2026-01"]');
  await click('[data-quality-sub="P09-UI-03"]');
  const p0903Rag = await mainText();
  if (!p0903Rag.includes("148") || !p0903Rag.includes("支持单因子归因")) {
    fail("R10-H1-RAG-CTRL", `原有合法 RAG 实验 EXP-2026-01 回归异常：${p0903Rag.slice(0, 500)}`);
  }
  await click('[data-quality-sub="P09-UI-04"]');
  await click('[data-ext-to-diag="RAG-019"]');
  if (!(await mainText()).includes("SNAP-RAG-DSV3-v2") || !(await mainText()).includes("JOB-SCR-004")) {
    fail("R10-H1-RAG-TRANSFER", "原有合法 RAG 实验 RAG-019 林工转单失败");
  }
  pass("R10-H1-DRAFT-AND-REAL-PAIRING", "P09 按所选快照真实核对固定条件与样本配对：001 vs 004 草稿与正式均按实际 0 配对/6 未配对/2 未知展示并禁正式归因与无所属样本转单；合法 RAG 实验仍正常转单");

  // ==================== 34. R10-H2 (AU09/AU02/AU03): Separate Snapshot Version, Auto Attempts & Manual Rounds (Both Sequences) ====================
  // 34A: Manual lock FIRST (r1 -> r2, autoAttempt stays #1!), then Auto rescore (r2 -> r3, autoAttempt becomes #2!)
  await resetApp();
  await setRole("reviewer2");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  await click('[data-open-hb-score="HB-2026-001"]');
  await setVal("#hs-verdict", "通过");
  await setVal("#hs-reason", "R10-H2 先人工后自动对照二评通过");
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-lock-hb="HB-2026-001"]');
  // Check P06-UI-04: JOB-SCR-001 MUST show 自动 #1 (NOT #2!), 快照 r2, 人工第 1 轮!
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  const p06ManualOnly = await mainText();
  if (!p06ManualOnly.includes("SNAP-TASK-2026-001-r2") || !p06ManualOnly.includes("自动 #1 · 快照 r2 · 人工第 1 轮")) {
    fail("R10-H2-A-P06-LOCK", `仅锁定 001 人工批次后 P06-04 误将自动执行计为 #2：${p06ManualOnly.slice(0, 700)}`);
  }
  // Check P10-UI-01 -> create diagnosis for pure manual CASE-OFF-002 on 001-r2 -> NO JOB-SCR-001 / NO attempt #!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  await setVal("#ext-p10-c-snap", "TASK-2026-001::SNAP-TASK-2026-001-r2");
  await setVal("#ext-p10-c-sample", "CASE-OFF-002");
  await click("#ext-p10-create-submit");
  await click('[data-ext-p10-open="DIAG-2026-004"]');
  const diagManualR2 = await mainText();
  if (
    !diagManualR2.includes("SNAP-TASK-2026-001-r2") || !diagManualR2.includes("HB-2026-001") || !diagManualR2.includes("人工第 1 轮") ||
    diagManualR2.includes("JOB-SCR-001") || diagManualR2.includes("attempt #")
  ) {
    fail("R10-H2-A-MANUAL-DIAG", `纯人工 CASE-OFF-002 新诊断误挂 JOB-SCR-001 或 attempt：${diagManualR2.slice(0, 700)}`);
  }
  // Create diagnosis for auto sample SMP-002 on 001-r2 -> MUST show JOB-SCR-001 attempt #1 (NOT #2!)
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  await setVal("#ext-p10-c-snap", "TASK-2026-001::SNAP-TASK-2026-001-r2");
  await setVal("#ext-p10-c-sample", "SMP-002");
  await click("#ext-p10-create-submit");
  await click('[data-ext-p10-open="DIAG-2026-005"]');
  const diagAutoR2 = await mainText();
  if (!diagAutoR2.includes("JOB-SCR-001") || !diagAutoR2.includes("attempt #1") || diagAutoR2.includes("attempt #2")) {
    fail("R10-H2-A-AUTO-R2", `仅人工锁定 r2 尚未自动重评时，SMP-002 诊断误显示 attempt #2：${diagAutoR2.slice(0, 700)}`);
  }
  // NOW trigger FIRST auto rescore in P06-UI-04 -> publishes r3 with autoAttempt #2 (NOT #3!); repeat click idempotent!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-001"]');
  const p06AfterFirstAuto = await mainText();
  if (!p06AfterFirstAuto.includes("SNAP-TASK-2026-001-r3") || !p06AfterFirstAuto.includes("自动 #2 · 快照 r3 · 人工第 1 轮")) {
    fail("R10-H2-A-FIRST-AUTO", `锁定后首次自动重评未准确记录自动 #2 / 快照 r3：${p06AfterFirstAuto.slice(0, 700)}`);
  }
  await click('[data-ext-rescore-job="JOB-SCR-001"]');
  if ((await mainText()).includes("SNAP-TASK-2026-001-r4") || (await mainText()).includes("自动 #3")) {
    fail("R10-H2-A-IDEM", "先人工后自动重复重评误增版或增轮");
  }
  // New SMP-002 diagnosis on 001-r3 -> MUST show attempt #2 (NOT #3!), while earlier DIAG-2026-005 stays #1!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  await setVal("#ext-p10-c-snap", "TASK-2026-001::SNAP-TASK-2026-001-r3");
  await setVal("#ext-p10-c-sample", "SMP-002");
  await click("#ext-p10-create-submit");
  await click('[data-ext-p10-open="DIAG-2026-006"]');
  const diagAutoR3 = await mainText();
  if (!diagAutoR3.includes("JOB-SCR-001") || !diagAutoR3.includes("attempt #2") || diagAutoR3.includes("attempt #3")) {
    fail("R10-H2-A-AUTO-R3", `首次自动重评 r3 后 SMP-002 诊断应为 attempt #2 而非 #3：${diagAutoR3.slice(0, 700)}`);
  }
  await click('[data-quality-sub="P10-UI-01"]');
  await click('[data-ext-p10-open="DIAG-2026-005"]');
  if (!(await mainText()).includes("attempt #1") || (await mainText()).includes("attempt #2")) {
    fail("R10-H2-A-OLD-IMMUT", "自动重评后既有 r2 诊断 DIAG-2026-005 固化 attempt #1 被改写");
  }
  // 34B: Auto rescore FIRST (r1 -> r2, autoAttempt=#2), then Manual lock (r2 -> r3, autoAttempt STAYS #2!)
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-001"]');
  await click('[data-ext-rescore-job="JOB-SCR-001"]'); // idempotent
  if ((await mainText()).includes("SNAP-TASK-2026-001-r3") || !(await mainText()).includes("自动 #2 · 快照 r2")) {
    fail("R10-H2-B-AUTO-FIRST", "先自动重评未生成自动 #2 / 快照 r2 或重复请求不幂等");
  }
  await setRole("reviewer2");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  await click('[data-open-hb-score="HB-2026-001"]');
  await setVal("#hs-verdict", "通过");
  await setVal("#hs-reason", "R10-H2 先自动后人工对照二评通过");
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-lock-hb="HB-2026-001"]');
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  const p06AutoThenManual = await mainText();
  if (!p06AutoThenManual.includes("SNAP-TASK-2026-001-r3") || !p06AutoThenManual.includes("自动 #2 · 快照 r3 · 人工第 1 轮") || p06AutoThenManual.includes("自动 #3")) {
    fail("R10-H2-B-LOCK-NO-INC", `先自动重评再人工锁定后误将自动执行增至 #3：${p06AutoThenManual.slice(0, 700)}`);
  }
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  await setVal("#ext-p10-c-snap", "TASK-2026-001::SNAP-TASK-2026-001-r3");
  await setVal("#ext-p10-c-sample", "CASE-OFF-002");
  await click("#ext-p10-create-submit");
  await click('[data-ext-p10-open="DIAG-2026-004"]');
  const diagBManual = await mainText();
  if (!diagBManual.includes("HB-2026-001") || !diagBManual.includes("人工第 1 轮") || diagBManual.includes("JOB-SCR-001") || diagBManual.includes("attempt #")) {
    fail("R10-H2-B-MANUAL-DIAG", `先自动后人工 r3 中纯人工 CASE-OFF-002 误挂自动评分作业：${diagBManual.slice(0, 700)}`);
  }
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  await setVal("#ext-p10-c-snap", "TASK-2026-001::SNAP-TASK-2026-001-r3");
  await setVal("#ext-p10-c-sample", "SMP-002");
  await click("#ext-p10-create-submit");
  await click('[data-ext-p10-open="DIAG-2026-005"]');
  const diagBAuto = await mainText();
  if (!diagBAuto.includes("JOB-SCR-001") || !diagBAuto.includes("attempt #2") || diagBAuto.includes("attempt #3")) {
    fail("R10-H2-B-AUTO-DIAG", `先自动后人工 r3 中自动样本 SMP-002 误显示 attempt #3：${diagBAuto.slice(0, 700)}`);
  }
  pass("R10-H2-MANUAL-VS-AUTO-PROVENANCE", "快照版本、自动执行次数与人工轮次严格分离：先人工后自动（r2→自动#1/人工第1轮，r3→自动#2）与先自动后人工（r2→自动#2，r3→自动#2/人工第1轮）全通过，纯人工 CASE-OFF-002 仅追溯人工批次且旧诊断不变");

  // ==================== 35. R11-B1 (AU02/AU03/AU09): Block Duplicate Completion & Preserve Frozen Samples/Denominator on 004, 001, 000 ====================
  // 35A: 004 un-supplemented -> Step 5 #btn-start-run disabled & handler blocked -> stays r1, OBS-004 missing, gate_pass=false!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-goto-step="5"]');
  if (!(await isDisabledOrMissing("#btn-start-run")) || !(await mainText()).includes("禁止对同一次运行重复点击完成")) {
    fail("R11-B1-004-BTN", "已完成任务 004 回到第⑤步时完成按钮未禁用或未提示不可重复完成");
  }
  await browser.eval(`(() => { const b = document.getElementById('btn-start-run'); if (b && b.onclick) b.onclick(); })()`);
  await sleep(60);
  await click('[data-goto-step="6"]');
  const s6Dup004 = await mainText();
  if (!s6Dup004.includes("SNAP-TASK-2026-004-r1") || s6Dup004.includes("SNAP-TASK-2026-004-r2") || s6Dup004.includes("SMP-NEW-01") || !s6Dup004.includes("OBS-004")) {
    fail("R11-B1-004-R1", `004 重复完成被误换样本或增发 r2：${s6Dup004.slice(0, 600)}`);
  }
  await click("#btn-goto-ci-gate");
  const ciDup004 = await mainText();
  if (!ciDup004.includes('"snapshot_id": "SNAP-TASK-2026-004-r1"') || !ciDup004.includes('"gate_pass": false') || !ciDup004.includes('"missing_count": 1')) {
    fail("R11-B1-004-CI", `004 重复完成后 P08-07 误放行：${ciDup004.slice(0, 500)}`);
  }
  // 35B: 004 supplement broken (r2 FAIL) -> duplicate complete blocked AND real rerun preserves broken OBS-004!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await setVal("#obs-source", "ARCH-READBACK-B1");
  await setVal("#obs-result", "broken");
  await setVal("#obs-note", "归档文件损坏不可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-goto-step="5"]');
  if (!(await isDisabledOrMissing("#btn-start-run"))) fail("R11-B1-004-BROKEN-DIS", "004 补证判负后第⑤步完成按钮未禁用");
  await click("#btn-enter-running");
  await click("#btn-finish-run");
  const s6Rerun004 = await mainText();
  if (!s6Rerun004.includes("SNAP-TASK-2026-004-r3") || s6Rerun004.includes("SMP-NEW-01") || !s6Rerun004.includes("OBS-004") || !s6Rerun004.includes("暂不能判定")) {
    fail("R11-B1-004-RERUN", `004 判负后发起真实重跑误把 OBS-004 换为通用通过或未要求本轮独立回读：${s6Rerun004.slice(0, 600)}`);
  }
  await click("#btn-goto-ci-gate");
  if (!(await mainText()).includes('"gate_pass": false') || !(await mainText()).includes('"missing_count": 1')) {
    fail("R11-B1-004-RERUN-CI", "004 重跑未补本轮证据时 P08-07 误放行");
  }
  // 35C: 001 duplicate complete blocked + manual lock keeps SMP-002 FAIL & 2/2 coverage; 000 V1.3 read-only blocks both start & complete!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-001"]');
  await click('[data-goto-step="5"]');
  if (!(await isDisabledOrMissing("#btn-start-run"))) fail("R11-B1-001-DIS", "001 回到第⑤步完成按钮未禁用");
  await browser.eval(`(() => { const b = document.getElementById('btn-start-run'); if (b && b.onclick) b.onclick(); })()`);
  await sleep(60);
  await click("#btn-back-task-list");
  await setRole("reviewer2");
  await click('[data-eval-tab="human_eval"]');
  await click('[data-open-hb-score="HB-2026-001"]');
  await setVal("#hs-verdict", "通过");
  await setVal("#hs-reason", "R11-B1 001 锁定对照");
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-lock-hb="HB-2026-001"]');
  await setRole("eval_owner");
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-001");
  const ci001Locked = await mainText();
  if (!ci001Locked.includes('"snapshot_id": "SNAP-TASK-2026-001-r2"') || !ci001Locked.includes('"dataset_coverage": "2/2"') || !ci001Locked.includes('"mandatory_fail_count": 1') || !ci001Locked.includes('"gate_pass": false')) {
    fail("R11-B1-001-LOCK", `001 防重复完成锁定后丢失 SMP-002 或覆盖分母缩水：${ci001Locked.slice(0, 600)}`);
  }
  // 000 V1.3 read-only protection
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-000"]');
  await click('[data-goto-step="5"]');
  if (!(await isDisabledOrMissing("#btn-enter-running")) || !(await isDisabledOrMissing("#btn-start-run")) || !(await mainText()).includes("历史 V1.3 归档快照只读保护")) {
    fail("R11-B1-000-RO", "历史 V1.3 任务 000 第⑤步未同时禁用启动与完成");
  }
  pass("R11-B1-NO-DUP-COMPLETE", "已完成任务 004/001/000 第⑤步禁止重复完成覆盖冻结样本（000 双禁只读），真实重跑严格保留原冻结样本与分母，补证判负与 001 锁定均保持正确拦截");

  // ==================== 36. R11-H1 (AU09/AU02/AU03): Clone & New Revision Reset autoScoreAttempt to #1 ====================
  await resetApp();
  await setRole("eval_owner");
  // Rescore 001 (#1 -> #2), lock HB-2026-001 (r3/#2), rescore 001 again (r4/#3)!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-001"]');
  await setRole("reviewer2");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="human_eval"]');
  await click('[data-open-hb-score="HB-2026-001"]');
  await setVal("#hs-verdict", "通过");
  await setVal("#hs-reason", "R11-H1 推进 001 至 #3 对照");
  await click("#m-hs-submit");
  await setRole("qa_auditor");
  await click('[data-lock-hb="HB-2026-001"]');
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-001"]');
  // Clone 001 (which is now at r4 / #3!) -> run clone TASK-2026-005 -> first run MUST be autoAttempt #1!
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('[data-clone-task="TASK-2026-001"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-confirm-tech");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  await click("details.snapshot-history summary");
  const cloneS6 = await mainText();
  if (!cloneS6.includes("SNAP-TASK-2026-005-r1") || !cloneS6.includes("自动执行 #1") || cloneS6.includes("自动执行 #3") || cloneS6.includes("自动执行 #2")) {
    fail("R11-H1-CLONE-S6", `从 #3 来源克隆 005 首次运行未重置为自动执行 #1：${cloneS6.slice(0, 600)}`);
  }
  await click("#btn-goto-ci-gate");
  if (!(await mainText()).includes('"auto_score_attempt": 1')) {
    fail("R11-H1-CLONE-CI", "克隆 005 首次运行 P08-07 auto_score_attempt 不为 1");
  }
  // New plan revision TASK-2026-001-R2 from 001 (#3) -> first run MUST also be autoAttempt #1 while retaining 001 history!
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-001"]');
  await click('[data-goto-step="4"]');
  await click("#btn-new-plan-rev");
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-confirm-tech");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  await click("details.snapshot-history summary");
  const revS6 = await mainText();
  if (!revS6.includes("SNAP-TASK-2026-001-R2-r1") || !revS6.includes("自动执行 #1") || !revS6.includes("SNAP-TASK-2026-001-r4")) {
    fail("R11-H1-REV-S6", `新建修订 001-R2 首次运行未重置为 #1 或丢失来源历史快照：${revS6.slice(0, 600)}`);
  }
  await click("#btn-goto-ci-gate");
  if (!(await mainText()).includes('"auto_score_attempt": 1')) {
    fail("R11-H1-REV-CI", "新建修订 001-R2 首次运行 P08-07 auto_score_attempt 不为 1");
  }
  pass("R11-H1-ISOLATE-AUTO-ATTEMPT", "来源 001 推进至 r4/#3 后，克隆任务 005 与新建修订 001-R2 首次运行均独立记为自动执行 #1（P08 auto_score_attempt=1）且完整保留原任务历史");

  // ==================== 37. R11-H2 (AU09/AU06): Real Snapshot Metadata Comparability (No Fake Parser v1.1->v1.3 Drift) ====================
  await resetApp();
  await setRole("eval_owner");
  const cloneAndRun = async (srcTaskId) => {
    await click('[data-nav-mod="eval"]');
    await click('[data-eval-tab="tasks"]');
    await click(`[data-clone-task="${srcTaskId}"]`);
    await click('[data-goto-step="3"]');
    await click("#btn-run-trial");
    await click('[data-goto-step="4"]');
    await setRole("biz_owner");
    await click("#btn-confirm-biz");
    await setRole("eval_owner");
    await click("#btn-confirm-tech");
    await click("#btn-freeze-plan");
    await click('[data-goto-step="5"]');
    await click("#btn-start-run");
    await click("#btn-back-task-list");
  };
  await cloneAndRun("TASK-2026-001"); // TASK-2026-005
  await cloneAndRun("TASK-2026-001"); // TASK-2026-006
  await cloneAndRun("TASK-2026-004"); // TASK-2026-007
  await cloneAndRun("TASK-2026-004"); // TASK-2026-008
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-01"]');
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-005-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-006-r1");
  await setVal("#ext-p09-c-var", "提示词版本");
  await click("#ext-p09-create-submit");
  const p09TwinsList = await mainText();
  // Both clones now freeze 120 PDF samples and both cases. The manual case stays unknown.
  const twinsRow = await browser.eval(`document.querySelector('[data-ext-p09-open="EXP-2026-03"]').closest('tr').innerText`);
  if (!p09TwinsList.includes("部分可比（归因受限）") || twinsRow.split("100.0%（121/121，另 1 项未知）").length !== 3 || p09TwinsList.includes("暂不能判定 → 暂不能判定")) {
    fail("R11-H2-TWINS-LIST", `双 001 克隆列表可比性或准确率展示异常：${p09TwinsList.slice(0, 600)}`);
  }
  await click('[data-ext-p09-open="EXP-2026-03"]');
  const p09TwinsTree = await mainText();
  if (p09TwinsTree.includes("解析器 v1.1") || p09TwinsTree.includes("多变量归因受限") || !p09TwinsTree.includes("含 1 项未知／待人工锁定样本")) {
    fail("R11-H2-TWINS-TREE", `双 001 克隆差异树仍虚构解析器 v1.1 → v1.3 漂移：${p09TwinsTree.slice(0, 600)}`);
  }
  await click('[data-quality-sub="P09-UI-03"]');
  const p09TwinsRep = await mainText();
  if (p09TwinsRep.includes("解析器 v1.1") || p09TwinsRep.includes("多变量归因受限") || !p09TwinsRep.includes("部分可比（归因受限）")) {
    fail("R11-H2-TWINS-REP", `双 001 克隆可比性报告仍虚构解析器漂移：${p09TwinsRep.slice(0, 600)}`);
  }
  // Positive control 1: Dual 004 clones (007 vs 008) -> 可比!
  await click('[data-quality-sub="P09-UI-01"]');
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-007-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-008-r1");
  await setVal("#ext-p09-c-var", "归档规则版本");
  await click("#ext-p09-create-submit");
  await click('[data-ext-p09-open="EXP-2026-04"]');
  await click('[data-quality-sub="P09-UI-03"]');
  if (!(await mainText()).includes("支持单因子归因")) {
    fail("R11-H2-004-TWINS", "双 004 克隆同配置无缺项实验未判为可比");
  }
  // Positive control 2: Existing EXP-2026-02 retains real parser drift v1.1 -> v1.3!
  await click('[data-quality-sub="P09-UI-01"]');
  await click('[data-ext-p09-open="EXP-2026-02"]');
  if (!(await mainText()).includes("解析器 v1.1 → v1.3")) {
    fail("R11-H2-EXP02-DRIFT", "原有 EXP-2026-02 真实解析器漂移对照丢失");
  }
  // Preserve the three-item pass-rate check on a real two-sample, one-manual-case plan.
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click("#taskOBJ-MODEL-01");
  await setVal("#wiz-name", "模型三项覆盖对照");
  await click('[data-goto-step="2"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await click("#btn-wiz-save");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  await click("#btn-back-task-list");
  await cloneAndRun("TASK-2026-009");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-01"]');
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-009-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-010-r1");
  await setVal("#ext-p09-c-var", "提示词版本");
  await click("#ext-p09-create-submit");
  const modelRow = await browser.eval(`document.querySelector('[data-ext-p09-open="EXP-2026-05"]').closest('tr').innerText`);
  if (!modelRow.includes("部分可比（归因受限）") || modelRow.split("100.0%（2/2，另 1 项未知）").length !== 3 || modelRow.includes("暂不能判定 → 暂不能判定")) {
    fail("R11-H2-THREE-ITEMS", `模型两条样本与一条待人工用例的通过率异常：${modelRow}`);
  }
  pass("R11-H2-REAL-METADATA-COMPARABILITY", "P09 双 001 克隆各 121/121 另 1 项未知，模型对照各 2/2 另 1 项未知，均部分可比，无虚假解析器漂移。双 004 克隆可比，EXP-2026-02 保留真实漂移");

  // ==================== 38. R11-H3 (AU09/AU02): Calibrated DIAG-2026-001 & Real Frozen Sample Evidence Lookup ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click('[data-ext-p10-open="DIAG-2026-001"]');
  const diag001Txt = await mainText();
  if (
    !diag001Txt.includes("SMP-002") || !diag001Txt.includes("总布置评审签核时限与例外条件问答") ||
    !diag001Txt.includes("模型输出快照 #R2 + 内网裁判 v1.2 理由记录") || !diag001Txt.includes("JOB-SCR-001") ||
    !diag001Txt.includes("attempt #1") || diag001Txt.includes("未替换占位符")
  ) {
    fail("R11-H3-ORIG-DIAG", `预置 DIAG-2026-001 未校准至 001-r1 真实失败样本 SMP-002 及原始证据：${diag001Txt.slice(0, 700)}`);
  }
  // New diagnosis on 001-r1 / SMP-001 correctly looks up PDF p.12 original sample record
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  await setVal("#ext-p10-c-snap", "TASK-2026-001::SNAP-TASK-2026-001-r1");
  await setVal("#ext-p10-c-sample", "SMP-001");
  await click("#ext-p10-create-submit");
  await click('[data-ext-p10-open="DIAG-2026-004"]');
  const diagSmp1Txt = await mainText();
  if (!diagSmp1Txt.includes("SMP-001") || !diagSmp1Txt.includes("PDF 第 12 页原文摘录") || !diagSmp1Txt.includes("原结论：通过")) {
    fail("R11-H3-NEW-SMP1", `同源新建 SMP-001 诊断未反查原快照样本记录：${diagSmp1Txt.slice(0, 700)}`);
  }
  pass("R11-H3-DIAG-FROZEN-EVIDENCE", "预置 DIAG-2026-001 已校准绑定 001-r1 真实失败样本 SMP-002 与原始证据，P10-UI-02 第③栏直接反查固化快照样本标题、结论与原始记录");

  // ==================== 39. R11-H4 (AU13/AU02): P09-UI-04 Plain Chinese Missing-Evidence Copy (Zero UNKNOWN) ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-01"]');
  // Draft 001-r1 vs 004-r1 -> OBS-004 in candidate column MUST be plain Chinese, zero UNKNOWN
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-001-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-004-r1");
  await setVal("#ext-p09-c-var", "");
  await click("#ext-p09-create-submit");
  await click('[data-ext-p09-open="EXP-2026-03"]');
  await click('[data-quality-sub="P09-UI-04"]');
  const h4CandTxt = await mainText();
  if (/\bUNKNOWN\b/.test(h4CandTxt) || !h4CandTxt.includes("缺少独立证据，暂不能判定（请补录归档记录后重评分）")) {
    fail("R11-H4-CAND", `P09-04 候选列 OBS-004 仍显示 UNKNOWN 或缺补证指引：${h4CandTxt.slice(0, 700)}`);
  }
  // Swapped 004-r1 vs 001-r1 (formal) + 李工 read-only -> OBS-004 in baseline column ALSO plain Chinese, zero UNKNOWN!
  await click('[data-quality-sub="P09-UI-01"]');
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-004-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-001-r1");
  await setVal("#ext-p09-c-var", "归档核验规则");
  await click("#ext-p09-create-submit");
  await setRole("reviewer2");
  await click('[data-ext-p09-open="EXP-2026-04"]');
  await click('[data-quality-sub="P09-UI-04"]');
  const h4BaseLiTxt = await mainText();
  if (/\bUNKNOWN\b/.test(h4BaseLiTxt) || !h4BaseLiTxt.includes("缺少独立证据，暂不能判定（请补录归档记录后重评分）")) {
    fail("R11-H4-BASE-LI", `互换顺序且李工只读时 P09-04 基线列 OBS-004 仍暴露 UNKNOWN：${h4BaseLiTxt.slice(0, 700)}`);
  }
  // Supplement 004 -> r2 (intact) -> old EXP-2026-04 (004-r1) keeps missing-evidence Chinese copy; new 004-r2 shows 通过!
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await setVal("#obs-source", "ARCH-READBACK-H4");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "独立归档回读确认文件完整可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="compare"]');
  await click('[data-quality-sub="P09-UI-01"]');
  await click('[data-ext-p09-open="EXP-2026-04"]');
  await click('[data-quality-sub="P09-UI-04"]');
  const h4OldReopen = await mainText();
  if (/\bUNKNOWN\b/.test(h4OldReopen) || !h4OldReopen.includes("缺少独立证据，暂不能判定")) {
    fail("R11-H4-OLD-REOPEN", `补证 004-r2 后回看旧实验 EXP-2026-04（004-r1）未保留原中文缺证据文案或误现 UNKNOWN：${h4OldReopen.slice(0, 700)}`);
  }
  await click('[data-quality-sub="P09-UI-01"]');
  await click("#ext-p09-new");
  await setVal("#ext-p09-c-base", "SNAP-TASK-2026-001-r1");
  await setVal("#ext-p09-c-cand", "SNAP-TASK-2026-004-r2");
  await setVal("#ext-p09-c-var", "补证后对照");
  await click("#ext-p09-create-submit");
  await click('[data-ext-p09-open="EXP-2026-05"]');
  await click('[data-quality-sub="P09-UI-04"]');
  const h4NewR2 = await mainText();
  if (/\bUNKNOWN\b/.test(h4NewR2) || !h4NewR2.includes("OBS-004") || !h4NewR2.includes("通过")) {
    fail("R11-H4-NEW-R2", `补证后新选 004-r2 在 P09-04 未显示 OBS-004 通过：${h4NewR2.slice(0, 700)}`);
  }
  pass("R11-H4-P09-PLAIN-CHINESE-OBS004", "P09-UI-04 在草稿/正式/基线候选互换/李工只读/补证回看旧实验下 OBS-004 均展示中文缺独立证据说明（零 UNKNOWN），旧快照不变且新选 004-r2 显示通过");

  // ==================== 40. R12-B1 (AU02/AU03/AU09): Per-Run Evidence Isolation & Cancelled-Run Termination ====================
  // Helper to capture exported snapshot Blob text without leaving real files
  const captureExportReport = async () => {
    await browser.eval(`(() => {
      window.__r12LastExportText = "";
      window.__r12LastExportPromise = null;
      if (!window.__r12OrigCreateObjectURL) {
        window.__r12OrigCreateObjectURL = URL.createObjectURL.bind(URL);
      }
      URL.createObjectURL = (blob) => {
        if (blob && typeof blob.text === "function") {
          window.__r12LastExportPromise = blob.text().then((txt) => { window.__r12LastExportText = txt; return txt; });
        }
        return window.__r12OrigCreateObjectURL(blob);
      };
    })()`);
    await click("#snapshot-export");
    await click("#review-submit");
    for (let i = 0; i < 40; i++) {
      const txt = await browser.eval(`window.__r12LastExportText || ""`);
      if (txt) return txt;
      await sleep(50);
    }
    return await browser.eval(`window.__r12LastExportText || ""`);
  };
  // 40A: Round 1 A-001 intact (r2 PASS) -> Independent Run -2 without round-2 readback -> r3 MUST block (OBS-004 missing, NOT reusing A-001!) -> Round 2 A-002 intact (r4 PASS) & broken (r4 FAIL)
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "仅核验第 1 次运行归档回读完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-finish-run");
  const r12S6R3 = await mainText();
  if (
    !r12S6R3.includes("SNAP-TASK-2026-004-r3") || !r12S6R3.includes("暂不能判定") ||
    !r12S6R3.includes("RUN-TASK-2026-004-2") || !r12S6R3.includes("历史运行证据不可跨运行复用")
  ) {
    fail("R12-B1-RUN2-NO-REUSE-S6", `第 2 次独立运行未补证却复用第 1 轮 A-001 放行：${r12S6R3.slice(0, 700)}`);
  }
  const r12RepR3 = await captureExportReport();
  if (!r12RepR3.includes("暂不能判定且暂不能放行") || r12RepR3.includes("可按流程推进业务验收与放行")) {
    fail("R12-B1-RUN2-REPORT", `第 2 次独立运行缺证导出报告仍建议放行：${r12RepR3}`);
  }
  await click("#btn-goto-ci-gate");
  const r12CiR3 = await mainText();
  if (!r12CiR3.includes('"snapshot_id": "SNAP-TASK-2026-004-r3"') || !r12CiR3.includes('"gate_pass": false') || !r12CiR3.includes('"missing_count": 1') || !r12CiR3.includes("MISSING_REQUIRED_RESULT")) {
    fail("R12-B1-RUN2-CI", `第 2 次独立运行缺证 P08-07 未拦截：${r12CiR3.slice(0, 700)}`);
  }
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  const r12P06R3 = await mainText();
  if (!r12P06R3.includes("SNAP-TASK-2026-004-r3") || !r12P06R3.includes("暂不能判定（缺独立证据")) {
    fail("R12-B1-RUN2-P06", `第 2 次独立运行缺证 P06 未显示 1/1 暂不能判定：${r12P06R3.slice(0, 700)}`);
  }
  // Round-2 positive control: supplement A-002 intact -> r4 PASS
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await setVal("#obs-source", "A-002");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "第 2 次运行独立归档回读确认完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-004");
  const r12CiR4Ok = await mainText();
  if (!r12CiR4Ok.includes('"snapshot_id": "SNAP-TASK-2026-004-r4"') || !r12CiR4Ok.includes('"gate_pass": true') || !r12CiR4Ok.includes('"missing_count": 0')) {
    fail("R12-B1-RUN2-A002-PASS", `第 2 次运行补录 A-002 文件完整后未正确放行：${r12CiR4Ok.slice(0, 700)}`);
  }
  // Round-2 negative control: supplement A-002 broken -> r4 FAIL
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "第 1 次运行完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-finish-run");
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "A-002");
  await setVal("#obs-result", "broken");
  await setVal("#obs-note", "第 2 次运行归档文件损坏");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r12RepR4Bad = await captureExportReport();
  if (!r12RepR4Bad.includes("禁止放行") || r12RepR4Bad.includes("可按流程推进业务验收与放行")) {
    fail("R12-B1-RUN2-A002-BAD-REP", `第 2 次运行补录 A-002 损坏后报告未拦截：${r12RepR4Bad}`);
  }
  await click("#btn-goto-ci-gate");
  const r12CiR4Bad = await mainText();
  if (!r12CiR4Bad.includes('"snapshot_id": "SNAP-TASK-2026-004-r4"') || !r12CiR4Bad.includes('"gate_pass": false') || !r12CiR4Bad.includes('"mandatory_fail_count": 1')) {
    fail("R12-B1-RUN2-A002-FAIL", `第 2 次运行补录 A-002 损坏后 P08-07 未拦截：${r12CiR4Bad.slice(0, 700)}`);
  }
  // 40B: Cancel -2 -> Reconcile terminates -2 -> direct complete blocked -> start -3 shows -2 terminated (not 运行中)
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "第 1 次运行完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-cancel-run");
  await setRole("admin");
  await openAdminSub("ops");
  await click('[data-resolve-rec="0"]');
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-goto-step="5"]');
  const r12AfterRecS5 = await mainText();
  if (
    !(await isDisabledOrMissing("#btn-start-run")) ||
    !r12AfterRecS5.includes("已取消并核清（已终止，不可继续完成）") ||
    r12AfterRecS5.includes("RUN-TASK-2026-004-2 · 发起新一轮独立运行（按冻结清单逐项核对，历史独立回读证据不跨运行复用） · 运行中")
  ) {
    fail("R12-B1-RECONCILED-TERM", `核清已取消的 -2 后完成按钮未禁用或 -2 仍显示运行中：${r12AfterRecS5.slice(0, 700)}`);
  }
  await browser.eval(`(() => { const b = document.getElementById('btn-start-run'); if (b && b.onclick) b.onclick(); })()`);
  await sleep(60);
  await click('[data-goto-step="6"]');
  if ((await mainText()).includes("SNAP-TASK-2026-004-r3")) {
    fail("R12-B1-RECONCILED-DIRECT-WRITE", "核清后直接触发完成竟绕过重启完成已取消的 -2 并生成 r3");
  }
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  const r12Run3S5 = await mainText();
  if (!r12Run3S5.includes("RUN-TASK-2026-004-3") || !r12Run3S5.includes("已取消并核清（已终止，不可继续完成）")) {
    fail("R12-B1-RUN3-LIST", `启动 -3 后尝试记录未保持 -2 已终止：${r12Run3S5.slice(0, 700)}`);
  }
  await click("#btn-finish-run");
  const r12Run3S6 = await mainText();
  if (!r12Run3S6.includes("SNAP-TASK-2026-004-r3") || !r12Run3S6.includes("RUN-TASK-2026-004-3") || !r12Run3S6.includes("暂不能判定")) {
    fail("R12-B1-RUN3-NO-REUSE", `-3 完成后未按 -3 独立核验缺证拦截：${r12Run3S6.slice(0, 700)}`);
  }
  pass("R12-B1-PER-RUN-EVIDENCE-CANCEL", "004 跨独立运行严禁复用上轮 A-001 放行（-2 缺证在 P06/第⑥步/P08/报告统一拦截，A-002 完整通过/损坏拦截）；取消后核清终止原 -2、禁直接完成且启动 -3 后 -2 不再残留运行中");

  // ==================== 41. R12-H3 (AU09/AU04): P10 Merge Cluster, RC-01 & P01 Draft Push Calibrated to DIAG-2026-001 / SMP-002 ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-03"]');
  const r12CluTxt = await mainText();
  if (!r12CluTxt.includes("安全红线例外条款遗漏类故障") || !r12CluTxt.includes("SMP-002") || r12CluTxt.includes("占位符残留")) {
    fail("R12-H3-CLU01", `P10-UI-03 CLU-01 未对齐 DIAG-2026-001 / SMP-002 或残留占位符文案：${r12CluTxt.slice(0, 600)}`);
  }
  await click('[data-quality-sub="P10-UI-05"]');
  await click('[data-ext-p10-verify="DIAG-2026-001"]');
  await click('[data-quality-sub="P10-UI-06"]');
  const r12RcTxt = await mainText();
  if (!r12RcTxt.includes("总布置评审签核时限安全红线例外必答回归用例") || !r12RcTxt.includes("SMP-002") || r12RcTxt.includes("PPTX 模板占位符")) {
    fail("R12-H3-RC01", `P10-UI-06 RC-01 未对齐 SMP-002 或残留 PPTX 占位符错题：${r12RcTxt.slice(0, 600)}`);
  }
  await click('[data-ext-push-p01="RC-01"]');
  const r12PushedId = await browser.eval(`(document.getElementById('main-content')?.textContent || '').match(/CS-OFFICE-01-REG-\\d+/)?.[0] || ''`);
  if (!r12PushedId) fail("R12-H3-PUSH-ID", "推送 RC-01 后未派生 CS-OFFICE-01-REG-* 草稿");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click('[data-asset-sub="casesets"]');
  await click(`[data-select-cs="${r12PushedId}"]`);
  const r12DraftCsTxt = await mainText();
  if (
    !r12DraftCsTxt.includes("REG-RC-01") ||
    !r12DraftCsTxt.includes("总布置评审签核时限安全红线例外必答回归用例") ||
    !r12DraftCsTxt.includes("SMP-002") ||
    r12DraftCsTxt.includes("PPTX 模板占位符")
  ) {
    fail("R12-H3-DRAFT-MEMBER", `重开派生草稿 ${r12PushedId} 未准确写入 SMP-002 签核时限例外回归项或残留错题：${r12DraftCsTxt.slice(0, 700)}`);
  }
  pass("R12-H3-P10-TO-P01-SYNC", `DIAG-2026-001 → CLU-01 → RC-01 → P01 派生草稿 ${r12PushedId}（REG-RC-01）全链路校准为 SMP-002 安全红线例外回归用例，零残留 PPTX 占位符错题`);

  // ==================== 42. R12-H5 (AU02/AU09): External Record-Import Mode (003) Forbids Fabricating Runs Without New Package ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-2026-003-02");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-02"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="4"]');
  if (!(await isDisabledOrMissing("#btn-freeze-plan")) || !(await isDisabledOrMissing("#btn-confirm-tech"))) {
    fail("R12-H5-STALE-IMPORT", "更换核验包后仍可使用旧试评确认或冻结");
  }
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  if (!(await isDisabledOrMissing("#btn-enter-running"))) {
    fail("R12-H5-003-NO-EXEC-PRE", "外部已有记录任务 003 首次入评前启动执行按钮未禁用");
  }
  await click("#btn-start-run");
  await click('[data-goto-step="5"]');
  const r12ImpS5 = await mainText();
  if (
    !(await isDisabledOrMissing("#btn-enter-running")) ||
    !(await isDisabledOrMissing("#btn-start-run")) ||
    !r12ImpS5.includes("外部已有记录接收模式（FR-P02-07）禁止虚构新运行")
  ) {
    fail("R12-H5-003-LOCKED", `003 消费 IMP-ZX-20261213-02 出报 r1 后无新包时未双禁启动与完成：${r12ImpS5.slice(0, 700)}`);
  }
  await browser.eval(`(() => { const a = document.getElementById('btn-enter-running'); if (a && a.onclick) a.onclick(); const b = document.getElementById('btn-start-run'); if (b && b.onclick) b.onclick(); })()`);
  await sleep(60);
  await click('[data-goto-step="6"]');
  await click("#btn-goto-ci-gate");
  const r12ImpCi1 = await mainText();
  if (!r12ImpCi1.includes('"snapshot_id": "SNAP-TASK-2026-003-r1"') || r12ImpCi1.includes('"snapshot_id": "SNAP-TASK-2026-003-r2"') || !r12ImpCi1.includes('"auto_score_attempt": 1')) {
    fail("R12-H5-003-NO-FAKE-R2", `003 无新包直接调用处理器竟虚构 r2/#2：${r12ImpCi1.slice(0, 600)}`);
  }
  // Positive control: import & verify a genuinely NEW package FLOW-TASK-2026-003-01 -> IMP-ZX-20261213-03 -> publishes r2 bound to new package!
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-01");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-03"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  if (!(await isDisabledOrMissing("#btn-enter-running")) || (await isDisabledOrMissing("#btn-start-run"))) {
    fail("R12-H5-003-NEW-PKG-BTN", "003 核验新包 IMP-ZX-20261213-03 后应仍禁直接执行并开放基于新包发版");
  }
  await click("#btn-start-run");
  await click("#btn-goto-ci-gate");
  const r12ImpCi2 = await mainText();
  if (!r12ImpCi2.includes('"snapshot_id": "SNAP-TASK-2026-003-r2"') || !r12ImpCi2.includes('"import_package_id": "IMP-ZX-20261213-03"') || !r12ImpCi2.includes('"import_flow_id": "FLOW-TASK-2026-003-01"')) {
    fail("R12-H5-003-NEW-PKG-R2", `003 基于新包 IMP-ZX-20261213-03 发布 r2 未在 P08 正确追溯：${r12ImpCi2.slice(0, 700)}`);
  }
  pass("R12-H5-IMPORT-NO-FAKE-RERUN", "外部已有记录任务 003 严格按 FR-P02-07 禁止凭已消费包虚构独立运行与增版（双禁＋409 拦截保持 r1/#1），导入核验新包 FLOW-TASK-2026-003-01 后可合规发布 r2 并追溯新包");

  // ==================== 43. R12-H6 (AU02/AU09): Separate Immutable Snapshot Verdict From Active-Round Gate Restriction ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "r2 通过基线");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  // Start rerun -> RUNNING -> check P08, P06, Step 6 & exported report!
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click('[data-goto-step="6"]');
  const r12H6S6Run = await mainText();
  if (!r12H6S6Run.includes("历史快照结论与本轮运行限制分离") || !r12H6S6Run.includes("历史快照结论：通过")) {
    fail("R12-H6-S6-RUNNING", `重跑运行中第⑥步未分离展示历史快照 r2 与本轮运行限制：${r12H6S6Run.slice(0, 700)}`);
  }
  const r12H6RepRun = await captureExportReport();
  if (!r12H6RepRun.includes("当前轮运行限制") || !r12H6RepRun.includes("本轮暂不放行")) {
    fail("R12-H6-REP-RUNNING", `重跑运行中导出报告未说明本轮未出报暂不放行：${r12H6RepRun}`);
  }
  await click("#btn-goto-ci-gate");
  const r12H6CiRun = await mainText();
  if (
    !r12H6CiRun.includes('"snapshot_id": "SNAP-TASK-2026-004-r2"') ||
    !r12H6CiRun.includes('"snapshot_gate_pass": true') ||
    !r12H6CiRun.includes('"current_round_published": false') ||
    !r12H6CiRun.includes('"gate_pass": false') ||
    !r12H6CiRun.includes('"release_restriction_code": "ACTIVE_RUN_IN_PROGRESS"')
  ) {
    fail("R12-H6-CI-RUNNING", `重跑运行中 P08-07 未分离 snapshot_gate_pass=true 与 ACTIVE_RUN_IN_PROGRESS：${r12H6CiRun.slice(0, 800)}`);
  }
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  const r12H6P06Run = await mainText();
  if (!r12H6P06Run.includes("本轮未出报") || !(await isDisabledOrMissing('[data-ext-rescore-job="JOB-SCR-002"]'))) {
    fail("R12-H6-P06-RUNNING", `重跑运行中 P06-04 未提示本轮未出报限制或仍开放重评：${r12H6P06Run.slice(0, 700)}`);
  }
  // PAUSED -> check ACTIVE_RUN_PAUSED
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-goto-step="5"]');
  await click("#btn-pause-run");
  await click('[data-goto-step="6"]');
  await click("#btn-goto-ci-gate");
  const r12H6CiPause = await mainText();
  if (!r12H6CiPause.includes('"snapshot_gate_pass": true') || !r12H6CiPause.includes('"gate_pass": false') || !r12H6CiPause.includes('"release_restriction_code": "ACTIVE_RUN_PAUSED"')) {
    fail("R12-H6-CI-PAUSED", `暂停态 P08-07 未返回 ACTIVE_RUN_PAUSED 限制码：${r12H6CiPause.slice(0, 800)}`);
  }
  // CANCEL -> RECONCILING -> check ACTIVE_RUN_RECONCILING
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-goto-step="5"]');
  await click("#btn-cancel-run");
  await click('[data-goto-step="6"]');
  await click("#btn-goto-ci-gate");
  const r12H6CiRec = await browser.eval(`JSON.stringify(JSON.parse(document.querySelector('[data-gate-payload]').dataset.gatePayload),null,2)`);
  if ((await mainText()).includes("RECONCILING") || !(await mainText()).includes("异常核查")) fail("CF04-GATE","异常核查展示不正确");
  if (!r12H6CiRec.includes('"snapshot_gate_pass": true') || !r12H6CiRec.includes('"gate_pass": false') || !r12H6CiRec.includes('"release_restriction_code": "ACTIVE_RUN_RECONCILING"')) {
    fail("R12-H6-CI-RECONCILING", `取消待核对态 P08-07 未返回 ACTIVE_RUN_RECONCILING 限制码：${r12H6CiRec.slice(0, 800)}`);
  }
  // RECONCILED -> check PREVIOUS_RUN_CANCELLED_RECONCILED
  await setRole("admin");
  await openAdminSub("ops");
  await click('[data-resolve-rec="0"]');
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-004");
  const r12H6CiReconciled = await mainText();
  if (!r12H6CiReconciled.includes('"snapshot_gate_pass": true') || !r12H6CiReconciled.includes('"gate_pass": false') || !r12H6CiReconciled.includes('"release_restriction_code": "PREVIOUS_RUN_CANCELLED_RECONCILED"')) {
    fail("R12-H6-CI-RECONCILED", `已核清待重跑态 P08-07 未返回 PREVIOUS_RUN_CANCELLED_RECONCILED 限制码：${r12H6CiReconciled.slice(0, 800)}`);
  }
  // Recovery: finish -3 & supplement A-003 intact -> r4 restores current_round_published=true & gate_pass=true!
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-finish-run");
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "A-003");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "第 3 次运行回读完整恢复放行");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click("#btn-goto-ci-gate");
  const r12H6CiRecovered = await mainText();
  if (
    !r12H6CiRecovered.includes('"snapshot_id": "SNAP-TASK-2026-004-r4"') ||
    !r12H6CiRecovered.includes('"snapshot_gate_pass": true') ||
    !r12H6CiRecovered.includes('"current_round_published": true') ||
    !r12H6CiRecovered.includes('"gate_pass": true') ||
    !r12H6CiRecovered.includes('"release_restriction_code": null')
  ) {
    fail("R12-H6-CI-RECOVER", `完成新运行并补证通过后 P08-07 未恢复放行：${r12H6CiRecovered.slice(0, 800)}`);
  }
  pass("R12-H6-P08-SNAPSHOT-VS-ACTIVE-RUN", "004 重跑中/暂停/取消待核对/核清待重跑四阶段 P08-07、P06、第⑥步与导出报告一致分离历史快照 r2 通过结论与本轮未出报限制码，新轮出报补证通过后恢复放行");

  // ==================== 44. R13-B1: Reject Cross-Run Reuse of Already-Used Evidence Receipt (Step 6 & P06) ====================
  // 44A: Step 6 entry rejects both full "RUN-TASK-2026-004-1 / A-001" and short "A-001", keeps input & r3 missing; A-002 intact still passes!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "RUN-TASK-2026-004-1 / A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "仅核验第 1 次运行，文件可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-finish-run");
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "RUN-TASK-2026-004-1 / A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "仅核验第 1 次运行，文件可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r13B1WarnFull = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  const r13B1KeptVal = await browser.eval(`document.getElementById('obs-source')?.value || ''`);
  if (!r13B1WarnFull.includes("这份回执属于第 1 次运行") || !r13B1WarnFull.includes("第 2 次运行") || r13B1KeptVal !== "RUN-TASK-2026-004-1 / A-001") {
    fail("R13-B1-S6-FULL-CONFLICT", `第⑥步重交 -1/A-001 未拦截或未保留输入：warn=${r13B1WarnFull}, kept=${r13B1KeptVal}`);
  }
  // Short receipt code "A-001" alone MUST also be rejected!
  await setVal("#obs-source", "A-001");
  await setVal("#obs-note", "重复填简短编号 A-001");
  await click("#review-submit");
  const r13B1WarnShort = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r13B1WarnShort.includes("这份回执属于第 1 次运行") || !r13B1WarnShort.includes("第 2 次运行")) {
    fail("R13-B1-S6-SHORT-CONFLICT", `第⑥步重交简短编号 A-001 未拦截：warn=${r13B1WarnShort}`);
  }
  await click("#review-close");
  const r13B1S6After = await mainText();
  if (!r13B1S6After.includes("SNAP-TASK-2026-004-r3") || r13B1S6After.includes("SNAP-TASK-2026-004-r4") || !r13B1S6After.includes("暂不能判定")) {
    fail("R13-B1-S6-STAY-R3", `第⑥步拦截冲突回执后竟增版或放行：${r13B1S6After.slice(0, 600)}`);
  }
  // 44B: P06 JOB-SCR-002 entry MUST also reject A-001 / RUN-TASK-2026-004-1 / A-001 and keep r3 & 1/1!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await setVal("#obs-source", "A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "P06 入口重交第 1 轮回执");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r13B1P06Warn = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r13B1P06Warn.includes("这份回执属于第 1 次运行") || !r13B1P06Warn.includes("第 2 次运行")) {
    fail("R13-B1-P06-CONFLICT", `P06 入口重交 A-001 未拦截：warn=${r13B1P06Warn}`);
  }
  await click("#review-close");
  const r13B1P06After = await mainText();
  if (!r13B1P06After.includes("SNAP-TASK-2026-004-r3") || r13B1P06After.includes("SNAP-TASK-2026-004-r4")) {
    fail("R13-B1-P06-STAY-R3", `P06 拦截冲突回执后竟增版：${r13B1P06After.slice(0, 600)}`);
  }
  // Verify A-002 intact still succeeds and produces r4 PASS
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await setVal("#obs-source", "RUN-TASK-2026-004-2 / A-002");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "第 2 次运行独立归档回读完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-004");
  const r13B1CiR4 = await mainText();
  if (!r13B1CiR4.includes('"snapshot_id": "SNAP-TASK-2026-004-r4"') || !r13B1CiR4.includes('"gate_pass": true')) {
    fail("R13-B1-A002-STILL-PASS", `为 -2 补录新回执 A-002 后未放行：${r13B1CiR4.slice(0, 600)}`);
  }
  pass("R13-B1-RECEIPT-OWNERSHIP-GUARD", "第⑥步与 P06 均拦截跨运行重交已用回执（完整 RUN-...-1/A-001 与简短 A-001），保留表单输入且保持 r3 缺证拦截；补录本轮 A-002 正常通过");

  // ==================== 45. R13-H5: Adopted-Package Evidence Generation, Pass/Fail/Missing Controls, Single-Package Consumption & Separated Verification Records ====================
  // 45A: R11 combo (DS-OFFICE-PDF / CS-OFFICE-01): 02 (pass) -> r1; 03 (pass) -> r2 strictly cites 03 with ZERO 02 in r2 step6/P10/report, P08 active_run_id=null & import_verify_id present; 04 (fail) -> r3 BLOCK; 05 (missing) -> r4 INCONCLUSIVE; old r1 still cites 02!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="2"]');
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", "CS-OFFICE-01");
  await click("#btn-wiz-save");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-01");
  await setVal("#import-outcome", "pass");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-02"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  // Import & verify 03 (pass) -> r2
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-02");
  await setVal("#import-outcome", "pass");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-03"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  const r13H5R2Table = await browser.eval(`document.querySelector('.data-table')?.innerText || ''`);
  if (!r13H5R2Table.includes("IMP-ZX-20261213-03") || r13H5R2Table.includes("IMP-ZX-20261213-02")) {
    fail("R13-H5-R2-NO-OLD-02", `r2 第⑥步样本表未按 03 重新生成或仍残留旧包 02：${r13H5R2Table}`);
  }
  // Check old r1 in snapshot history still cites 02 (expand details accordion)!
  await click(".snapshot-history > summary");
  const r13H5Hist = await browser.eval(`document.querySelector('.snapshot-history')?.innerText || ''`);
  if (!r13H5Hist.includes("SNAP-TASK-2026-003-r1") || !r13H5Hist.includes("IMP-ZX-20261213-02")) {
    fail("R13-H5-R1-KEEP-02", `历史快照链中旧 r1 未保留对 02 的追溯：${r13H5Hist.slice(0, 500)}`);
  }
  const r13H5R2Rep = await captureExportReport();
  if (!r13H5R2Rep.includes("SNAP-TASK-2026-003-r2") || r13H5R2Rep.includes("IMP-SMP-02") || r13H5R2Rep.includes("IMP-CASE-02")) {
    fail("R13-H5-R2-REPORT", `r2 导出报告仍列旧包样本编号或未绑定 r2：${r13H5R2Rep}`);
  }
  // Check Step 5 separates verification ledger vs execution attempts, and P08 active_run_id is null!
  await click('[data-goto-step="5"]');
  const r13H5VerifyBox = await browser.eval(`document.getElementById('import-verify-ledger-box')?.innerText || ''`);
  const r13H5ExecBox = await browser.eval(`document.getElementById('execution-attempts-box')?.innerText || ''`);
  if (!r13H5VerifyBox.includes("IMP-VERIFY-IMP-ZX-20261213-03") || r13H5ExecBox.includes("IMP-VERIFY")) {
    fail("R13-H5-SPLIT-LEDGER", `第⑤步未将核验记录与执行尝试分栏：verify=${r13H5VerifyBox.slice(0, 300)} | exec=${r13H5ExecBox.slice(0, 300)}`);
  }
  await click('[data-goto-step="6"]');
  await click("#btn-goto-ci-gate");
  const r13H5P08 = await mainText();
  if (
    !r13H5P08.includes('"snapshot_id": "SNAP-TASK-2026-003-r2"') ||
    !r13H5P08.includes('"import_package_id": "IMP-ZX-20261213-03"') ||
    !r13H5P08.includes('"import_verify_id": "IMP-VERIFY-IMP-ZX-20261213-03"') ||
    !r13H5P08.includes('"active_run_id": null')
  ) {
    fail("R13-H5-P08-NULL-RUNID", `外部已有记录任务 P08 未将 active_run_id 置 null 或缺 import_verify_id：${r13H5P08.slice(0, 800)}`);
  }
  // Check P10 diagnosis on r2 cites 03 and ZERO 02!
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  await setVal("#ext-p10-c-snap", "TASK-2026-003::SNAP-TASK-2026-003-r2");
  await setVal("#ext-p10-c-title", "R13 H5 验证 03 包证据归属");
  await click("#ext-p10-create-submit");
  await click('[data-ext-p10-open]');
  const r13H5P10 = await mainText();
  if (!r13H5P10.includes("IMP-ZX-20261213-03") || r13H5P10.includes("IMP-ZX-20261213-02")) {
    fail("R13-H5-P10-03-ONLY", `P10 对 r2 建单仍残留旧包 02 说明：${r13H5P10.slice(0, 700)}`);
  }
  // 45B: Multi-package + Fail & Missing controls! Import & verify BOTH 04 (fail) and 05 (missing), publish ONCE -> adopts 05 (INCONCLUSIVE), while 04 MUST remain unconsumed & pending adoption, then publish 04 -> r4 BLOCK!
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-03");
  await setVal("#import-outcome", "fail");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-04"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-04");
  await setVal("#import-outcome", "missing");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-05"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  const r13H5R3Missing = await mainText();
  if (!r13H5R3Missing.includes("SNAP-TASK-2026-003-r3") || !r13H5R3Missing.includes("暂不能判定") || !r13H5R3Missing.includes("IMP-ZX-20261213-05")) {
    fail("R13-H5-MISSING-PKG", `缺项回传包 05 未正确判暂不能判定：${r13H5R3Missing.slice(0, 600)}`);
  }
  await click('[data-goto-step="5"]');
  const r13H5MultiAfter = await mainText();
  if (!r13H5MultiAfter.includes("IMP-ZX-20261213-04") || !r13H5MultiAfter.includes("待入评（未消费）") || (await isDisabledOrMissing("#btn-start-run"))) {
    fail("R13-H5-MULTI-UNCONSUMED", `多包核验仅发布 05 后，04 被错误消费或不可查：${r13H5MultiAfter.slice(0, 700)}`);
  }
  await click("#btn-start-run");
  const r13H5R4Fail = await mainText();
  if (!r13H5R4Fail.includes("SNAP-TASK-2026-003-r4") || !r13H5R4Fail.includes("拦截（不通过）") || !r13H5R4Fail.includes("IMP-ZX-20261213-04")) {
    fail("R13-H5-FAIL-PKG", `继续采信失败回传包 04 未正确判拦截（不通过）：${r13H5R4Fail.slice(0, 600)}`);
  }
  pass("R13-H5-IMPORT-REAL-EVIDENCE-MULTI", "003 外部回传包按实际采信包生成单项判定与证据（02/03/04/05 覆盖通过/失败/缺项且旧 r1 保持 02），多包仅消费实际采信包、其余保留待入评去向，第⑤步核验与执行尝试分栏且 P08 active_run_id=null");

  // ==================== 46. R13-H6 + AIEV-40 Decision Sync: 001 Coexistence No Conflict, 004 BizOwner Acceptance Prompt & WAITING/USER_PAUSED + DEC-104-07 ====================
  // 46A: 001 (1 fail + 1 missing, V1.4) across all 4 active-rerun stages MUST show ONLY 暂不能判定 (ZERO 拦截（不通过）) in Step 6!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-001"]');
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click('[data-goto-step="6"]');
  const r13H6_001Run = await mainText();
  if (!r13H6_001Run.includes("本次评测暂不能判定且暂不能放行") || r13H6_001Run.includes("本次评测结论为「拦截（不通过）」")) {
    fail("R13-H6-001-RUNNING", `001 重跑中第⑥步出现「暂不能判定」与「拦截」同屏冲突：${r13H6_001Run.slice(0, 700)}`);
  }
  await click('[data-goto-step="5"]');
  await click("#btn-pause-run");
  await click('[data-goto-step="6"]');
  const r13H6_001Pause = await mainText();
  if (!r13H6_001Pause.includes("本次评测暂不能判定且暂不能放行") || r13H6_001Pause.includes("本次评测结论为「拦截（不通过）」")) {
    fail("R13-H6-001-PAUSED", `001 暂停态第⑥步出现同屏结论冲突：${r13H6_001Pause.slice(0, 700)}`);
  }
  // Also check P08 paused state for WAITING + wait_reason=USER_PAUSED & frontend label "已暂停" (no "已暂停（PAUSED）")!
  await click("#btn-goto-ci-gate");
  const r13DecP08Pause = await mainText();
  if (
    !r13DecP08Pause.includes('"active_run_status": "已暂停"') ||
    !r13DecP08Pause.includes('"active_run_state": "WAITING"') ||
    !r13DecP08Pause.includes('"wait_reason": "USER_PAUSED"') ||
    r13DecP08Pause.includes("已暂停（PAUSED）")
  ) {
    fail("R13-DEC-WAITING-PAUSED", `P08 暂停态未按批准口径映射 WAITING + USER_PAUSED 或仍暴露已暂停（PAUSED）：${r13DecP08Pause.slice(0, 800)}`);
  }
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-001"]');
  await click('[data-goto-step="5"]');
  await click("#btn-cancel-run");
  await click('[data-goto-step="6"]');
  const r13H6_001Rec = await mainText();
  if (!r13H6_001Rec.includes("本次评测暂不能判定且暂不能放行") || r13H6_001Rec.includes("本次评测结论为「拦截（不通过）」")) {
    fail("R13-H6-001-RECONCILING", `001 取消待核对态第⑥步出现同屏结论冲突：${r13H6_001Rec.slice(0, 700)}`);
  }
  await setRole("admin");
  await openAdminSub("ops");
  await click('[data-resolve-rec="0"]');
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-001"]');
  await click('[data-goto-step="6"]');
  const r13H6_001Reconciled = await mainText();
  if (!r13H6_001Reconciled.includes("本次评测暂不能判定且暂不能放行") || r13H6_001Reconciled.includes("本次评测结论为「拦截（不通过）」")) {
    fail("R13-H6-001-RECONCILED", `001 核清待重跑态第⑥步出现同屏结论冲突：${r13H6_001Reconciled.slice(0, 700)}`);
  }
  const r13H6_001Rep = await captureExportReport();
  if (!r13H6_001Rep.includes("总体结论：暂不能判定") || r13H6_001Rep.includes("结论为拦截（不通过）")) {
    fail("R13-H6-001-REPORT", `001 重跑期导出报告未统一为历史快照「暂不能判定」：${r13H6_001Rep}`);
  }
  // 46B: 004 active rerun as bizOwner (赵经理) MUST explain current round not published + recovery condition, NEVER ask 赵经理 to switch to 赵经理!
  await click("#btn-back-task-list");
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "r2 基线");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await setRole("biz_owner");
  await click('[data-goto-step="6"]');
  const r13H6_004Biz = await mainText();
  if (
    !r13H6_004Biz.includes("本轮尚未出报，暂不可提交业务验收") ||
    !r13H6_004Biz.includes("恢复条件") ||
    r13H6_004Biz.includes("当前身份「赵经理」无权代填，请切换为「赵经理")
  ) {
    fail("R13-H6-004-BIZ-PROMPT", `004 重跑期赵经理本人看验收区仍提示切换成赵经理或未说明本轮未出报与恢复条件：${r13H6_004Biz.slice(0, 900)}`);
  }
  // 46C: P01 double-sign modal cleared of "DEC-104-07 待裁定"
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="cases"]');
  await click('[data-asset-sub="casesets"]');
  await click("#btn-new-caseset");
  await click("#btn-open-cs-confirm");
  const r13DecP01Modal = await browser.eval(`document.getElementById('modal-card')?.innerText || ''`);
  if (!r13DecP01Modal.includes("已批准 DEC-104-07 方案 A") || r13DecP01Modal.includes("DEC-104-07 待裁定")) {
    fail("R13-DEC-P01-MODAL", `P01 双签弹窗未同步已批准 DEC-104-07 方案 A 或仍残留待裁定字样：${r13DecP01Modal.slice(0, 600)}`);
  }
  await click("#m-cancel");
  pass("R13-H6-AND-DEC-SYNC", "001 四阶段第⑥步统一按 V1.4 快照展示暂不能判定（零冲突），004 赵经理验收区准确提示本轮未出报及恢复条件，P08 暂停态映射 WAITING+USER_PAUSED，P01 双签弹窗同步已批准 DEC-104-07 方案 A");

  // ==================== 47. R14-B1: Separated Source/RecordId/Note Receipt Validation & No Service-Version False Positive ====================
  // 47A: Round 1 "归档服务 / A-001" + note "回读记录 A-001，文件完整" -> Run -2 -> Step 6 & P06 submit source="归档服务" + note with A-001 MUST block, and bare source="归档服务" without recordId MUST block!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务 / A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "回读记录 A-001，文件完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-finish-run");
  // Step 6: source="归档服务" + note still mentioning A-001 -> MUST block!
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "回读记录 A-001，文件完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r14B1WarnNote = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  const r14B1KeptSrc = await browser.eval(`document.getElementById('obs-source')?.value || ''`);
  if (!r14B1WarnNote.includes("属于第 1 次运行") || !r14B1WarnNote.includes("A-001") || r14B1KeptSrc !== "归档服务") {
    fail("R14-B1-S6-NOTE-BYPASS", `第⑥步用「归档服务」+ 依据 A-001 未拦截或未保留输入：warn=${r14B1WarnNote}, kept=${r14B1KeptSrc}`);
  }
  // Step 6: bare source="归档服务" with no record ID anywhere -> MUST block (422 missing record ID)!
  await setVal("#obs-note", "文件完整可读，无记录编号");
  await click("#review-submit");
  const r14B1WarnNoId = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r14B1WarnNoId.includes("独立归档记录编号")) {
    fail("R14-B1-S6-MISSING-ID", `第⑥步仅填「归档服务」缺记录号未拦截：warn=${r14B1WarnNoId}`);
  }
  await click("#review-close");
  const r14B1S6Stay = await mainText();
  if (!r14B1S6Stay.includes("SNAP-TASK-2026-004-r3") || r14B1S6Stay.includes("SNAP-TASK-2026-004-r4")) {
    fail("R14-B1-S6-STAY-R3", `第⑥步拦截后竟增版：${r14B1S6Stay.slice(0, 600)}`);
  }
  // P06 JOB-SCR-002 entry MUST also block source="归档服务" + note A-001 and keep r3!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "回读记录 A-001，文件完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r14B1P06Warn = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r14B1P06Warn.includes("属于第 1 次运行") || !r14B1P06Warn.includes("A-001")) {
    fail("R14-B1-P06-NOTE-BYPASS", `P06 入口用「归档服务」+ 依据 A-001 未拦截：warn=${r14B1P06Warn}`);
  }
  await click("#review-close");
  const r14B1P06Stay = await mainText();
  if (!r14B1P06Stay.includes("SNAP-TASK-2026-004-r3") || r14B1P06Stay.includes("SNAP-TASK-2026-004-r4")) {
    fail("R14-B1-P06-STAY-R3", `P06 拦截后竟增版：${r14B1P06Stay.slice(0, 600)}`);
  }
  // 47B: Positive control — service version "归档服务 v2" MUST NOT falsely collide between A-001 and A-002!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务 v2 / A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "回读记录 A-001，文件完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-finish-run");
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务 v2 / A-002");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "回读记录 A-002，文件完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click("#btn-goto-ci-gate");
  const r14B1V2Ci = await mainText();
  if (!r14B1V2Ci.includes('"snapshot_id": "SNAP-TASK-2026-004-r4"') || !r14B1V2Ci.includes('"gate_pass": true')) {
    fail("R14-B1-V2-NEW-CODE", `两轮同用「归档服务 v2」时新号 A-002 被误拦：${r14B1V2Ci.slice(0, 700)}`);
  }
  pass("R14-B1-SOURCE-RECORD-NOTE-SEPARATION", "第⑥步与 P06 分离校验来源系统、记录号与补证依据：拦截「归档服务」+ 依据 A-001 与无编号提交（保持 r3），同服务版本「归档服务 v2」下新号 A-002 正常通过");

  // ==================== 48. R14-H5: External Import Missing-Package Per-Package Supplement Isolation & Full Provenance Chain (Zero Fabricated RUN) ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="2"]');
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", "CS-OFFICE-01");
  await click("#btn-wiz-save");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-01");
  await setVal("#import-outcome", "pass");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-02"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  // Import & verify missing package 03 -> r2 (INCONCLUSIVE)
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-02");
  await setVal("#import-outcome", "missing");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-03"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  // Legitimate same-package supplement on 03 (ARC-102) -> r3 PASS with full provenance preserved & ZERO RUN-TASK-2026-003-1!
  await click('[data-supplement="0"]');
  const r14H5Dlg03 = await browser.eval(`document.getElementById('modal-card')?.innerText || ''`);
  if (!r14H5Dlg03.includes("IMP-ZX-20261213-03") || r14H5Dlg03.includes("RUN-TASK-2026-003-1")) {
    fail("R14-H5-DLG-NO-FAKE-RUN", `外部缺项包补证弹窗未绑定包 03 或虚构 RUN-TASK-2026-003-1：${r14H5Dlg03.slice(0, 500)}`);
  }
  await setVal("#obs-source", "ARC-102");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "仅核验包 03 的归档文件可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r14H5Rep03 = await captureExportReport();
  if (!r14H5Rep03.includes("IMP-ZX-20261213-03") || !r14H5Rep03.includes("FLOW-TASK-2026-003-02") || r14H5Rep03.includes("RUN-TASK-2026-003-1")) {
    fail("R14-H5-R3-REPORT", `03 同包补证后导出报告未保留回传来源或含虚构运行：${r14H5Rep03}`);
  }
  await click("#btn-goto-ci-gate");
  const r14H5P08R3 = await mainText();
  if (
    !r14H5P08R3.includes('"snapshot_id": "SNAP-TASK-2026-003-r3"') ||
    !r14H5P08R3.includes('"import_package_id": "IMP-ZX-20261213-03"') ||
    !r14H5P08R3.includes('"import_flow_id": "FLOW-TASK-2026-003-02"') ||
    !r14H5P08R3.includes('"import_verify_id": "IMP-VERIFY-IMP-ZX-20261213-03"') ||
    !r14H5P08R3.includes('"active_run_id": null') ||
    !r14H5P08R3.includes('"gate_pass": true')
  ) {
    fail("R14-H5-P08-R3-CHAIN", `03 同包补证至 r3 丢失流水/核验号或虚构 active_run_id：${r14H5P08R3.slice(0, 900)}`);
  }
  // Check P10 diagnosis on r3 has ZERO fabricated RUN-TASK-2026-003-1
  await click('[data-nav-mod="quality"]');
  await click('[data-quality-tab="diagnosis"]');
  await click('[data-quality-sub="P10-UI-01"]');
  await click("#ext-p10-new");
  await setVal("#ext-p10-c-snap", "TASK-2026-003::SNAP-TASK-2026-003-r3");
  await setVal("#ext-p10-c-title", "R14 H5 核查 r3 同包补证追溯链");
  await click("#ext-p10-create-submit");
  await click('[data-ext-p10-open]');
  const r14H5P10R3 = await mainText();
  if (!r14H5P10R3.includes("IMP-ZX-20261213-03") || !r14H5P10R3.includes("无平台执行") || r14H5P10R3.includes("RUN-TASK-2026-003-1")) {
    fail("R14-H5-P10-NO-FAKE-RUN", `P10 对 r3 建单出现虚构 RUN-TASK-2026-003-1 或丢失包 03 追溯：${r14H5P10R3.slice(0, 800)}`);
  }
  // Import & verify missing package 04 -> r4 (INCONCLUSIVE)
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-03");
  await setVal("#import-outcome", "missing");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-04"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  // Cross-package reuse of ARC-102 + "包 03" on package 04 MUST BE BLOCKED!
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "ARC-102");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "仅核验包 03 的归档文件可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r14H5CrossWarn = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r14H5CrossWarn.includes("IMP-ZX-20261213-03") || !r14H5CrossWarn.includes("不可跨包")) {
    fail("R14-H5-CROSS-PKG-BLOCK", `包 04 复用包 03 回执 ARC-102 未拦截：warn=${r14H5CrossWarn}`);
  }
  // New code ARC-104 but note still citing "包 03" MUST ALSO BE BLOCKED!
  await setVal("#obs-source", "ARC-104");
  await click("#review-submit");
  const r14H5WrongTailWarn = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r14H5WrongTailWarn.includes("指向回传包 03")) {
    fail("R14-H5-WRONG-PKG-NOTE", `包 04 提交新号但依据仍写包 03 未拦截：warn=${r14H5WrongTailWarn}`);
  }
  await click("#review-close");
  const r14H5StayR4 = await mainText();
  if (!r14H5StayR4.includes("SNAP-TASK-2026-003-r4") || r14H5StayR4.includes("SNAP-TASK-2026-003-r5") || !r14H5StayR4.includes("暂不能判定")) {
    fail("R14-H5-STAY-R4", `包 04 拦截跨包补证后未保持 r4 缺项：${r14H5StayR4.slice(0, 700)}`);
  }
  // Negative control on 04: legitimate ARC-104 + broken -> r5 BLOCK with full 04 provenance & active_run_id=null!
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "ARC-104");
  await setVal("#obs-result", "broken");
  await setVal("#obs-note", "核验包 04 的归档文件损坏不可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click("#btn-goto-ci-gate");
  const r14H5P08R5 = await mainText();
  if (
    !r14H5P08R5.includes('"snapshot_id": "SNAP-TASK-2026-003-r5"') ||
    !r14H5P08R5.includes('"import_package_id": "IMP-ZX-20261213-04"') ||
    !r14H5P08R5.includes('"import_flow_id": "FLOW-TASK-2026-003-03"') ||
    !r14H5P08R5.includes('"import_verify_id": "IMP-VERIFY-IMP-ZX-20261213-04"') ||
    !r14H5P08R5.includes('"active_run_id": null') ||
    !r14H5P08R5.includes('"gate_pass": false')
  ) {
    fail("R14-H5-P08-R5-BROKEN", `包 04 补证损坏后 r5 追溯链不完整或误放行：${r14H5P08R5.slice(0, 900)}`);
  }
  // Check Admin Audit Log contains ZERO fabricated RUN-TASK-2026-003-1!
  await setRole("admin");
  await openAdminSub("ops");
  const r14H5Audit = await mainText();
  if (!r14H5Audit.includes("RESCORE 同包补证重评分") || r14H5Audit.includes("RUN-TASK-2026-003-1")) {
    fail("R14-H5-AUDIT-NO-FAKE-RUN", `审计日志缺少同包补证记录或仍出现虚构平台运行 RUN-TASK-2026-003-1：${r14H5Audit.slice(0, 700)}`);
  }
  pass("R14-H5-IMPORT-MISSING-PACKAGE-ISOLATION", "003 外部缺项包按包/流水/核验记录/样本严格隔离补证：04 复用 03 的 ARC-102 或指向包 03 均拦截保持 r4，合法同包补证正反结果在 P08/P10/审计/导出报告完整保留追溯链且全程零虚构 RUN");

  // ==================== 49. R14-DEC-104-01: Explore Report & Pre-Run Warning Strictly Follow Required Access Mode (None / Manual-Only / Web-Verified) ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  await setVal("#ov-new-ver", "zhixing-v2.5.0-rc1");
  await setVal("#ov-new-note", "网页 DOM 已变");
  await click("#ov-add-ver");
  await click("#m-close");
  // Control 1: Completely unverified -> Explore web task warns before run AND in Step 6 report while allowing execution!
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-explore");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="3"]');
  const r14DecNoneS3 = await mainText();
  if (!r14DecNoneS3.includes("接入未重验") || (await isDisabledOrMissing("#btn-explore-skip-run"))) {
    fail("R14-DEC01-NONE-S3", `完全未验时探索第③步未提示接入未重验或错误禁跑：${r14DecNoneS3.slice(0, 600)}`);
  }
  await click("#btn-explore-skip-run");
  const r14DecNoneS5 = await mainText();
  if (!r14DecNoneS5.includes("接入未重验")) {
    fail("R14-DEC01-NONE-S5", `完全未验时探索第⑤步未提示接入未重验：${r14DecNoneS5.slice(0, 600)}`);
  }
  await click("#btn-start-run");
  const r14DecNoneS6 = await mainText();
  if (!r14DecNoneS6.includes("接入未重验")) {
    fail("R14-DEC01-NONE-S6", `完全未验时探索第⑥步报告未标注接入未重验：${r14DecNoneS6.slice(0, 600)}`);
  }
  // Control 2: Verify ONLY 人工执行入口 -> Formal blocks, Explore Step 1 does NOT say 已验可用, Step 3/5/6 MUST still warn 接入未重验 (missing 网页 EXE-OFFICE-WEB)!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "人工执行入口");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="3"]');
  if (!(await isDisabledOrMissing("#btn-run-trial")) || !(await mainText()).includes("接入方式未重验")) {
    fail("R14-DEC01-MAN-FORMAL", "仅验人工入口时正式网页任务未阻断");
  }
  await click("#btn-back-task-list");
  await click("#btn-new-explore");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  const r14DecManOpt = await browser.eval(`Array.from(document.querySelectorAll('#wiz-obj-ver option')).find(o => o.value === 'zhixing-v2.5.0-rc1')?.textContent || ''`);
  if (r14DecManOpt.includes("已验可用") || !r14DecManOpt.includes("网页待重验")) {
    fail("R14-DEC01-MAN-OPT", `仅验人工入口后第①步下拉仍误标已验可用：${r14DecManOpt}`);
  }
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="3"]');
  const r14DecManS3 = await mainText();
  if (!r14DecManS3.includes("接入未重验") || !r14DecManS3.includes("EXE-OFFICE-WEB") || (await isDisabledOrMissing("#btn-explore-skip-run"))) {
    fail("R14-DEC01-MAN-S3", `仅验人工入口后网页探索第③步漏标接入未重验：${r14DecManS3.slice(0, 600)}`);
  }
  await click("#btn-explore-skip-run");
  await click("#btn-start-run");
  const r14DecManS6 = await mainText();
  if (!r14DecManS6.includes("接入未重验") || !r14DecManS6.includes("EXE-OFFICE-WEB")) {
    fail("R14-DEC01-MAN-S6", `仅验人工入口后网页探索第⑥步报告漏标接入未重验：${r14DecManS6.slice(0, 700)}`);
  }
  // Control 3: Verify 网页 -> Formal unlocks AND Explore Step 1 says 已验可用 + Step 3/5/6 ZERO 接入未重验 warning!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-explore");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  const r14DecWebOpt = await browser.eval(`Array.from(document.querySelectorAll('#wiz-obj-ver option')).find(o => o.value === 'zhixing-v2.5.0-rc1')?.textContent || ''`);
  if (!r14DecWebOpt.includes("已验可用") || r14DecWebOpt.includes("待重验")) {
    fail("R14-DEC01-WEB-OPT", `补验网页后第①步下拉未恢复已验可用：${r14DecWebOpt}`);
  }
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="3"]');
  const r14DecWebS3 = await mainText();
  if (r14DecWebS3.includes("接入未重验")) {
    fail("R14-DEC01-WEB-S3", `补验网页后探索第③步仍误报接入未重验：${r14DecWebS3.slice(0, 600)}`);
  }
  await click("#btn-explore-skip-run");
  await click("#btn-start-run");
  const r14DecWebS6 = await mainText();
  if (r14DecWebS6.includes("接入未重验")) {
    fail("R14-DEC01-WEB-S6", `补验网页后探索第⑥步报告仍误标接入未重验：${r14DecWebS6.slice(0, 600)}`);
  }
  pass("R14-DEC-104-01-EXPLORE-PER-MODE", "DEC-104-01 按任务实际接入方式判定：完全未验与仅验人工选 EXE-OFFICE-WEB 时正式阻断、探索第①③⑤⑥步全链路告警并标「接入未重验」；补验网页后正式解锁且探索无多余告警");

  // ==================== 50. R15-H5: Paired Inputs ("包号 03", Prior Snapshot r2, "op011") Blocked & Legitimate Current Sample "IMP-SMP-01" Allowed ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="2"]');
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", "CS-OFFICE-01");
  await click("#btn-wiz-save");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-01");
  await setVal("#import-outcome", "pass");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-02"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  // Missing 03 -> r2 -> supplement ARC-102 -> r3
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-02");
  await setVal("#import-outcome", "missing");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-03"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "ARC-102");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "回传包 IMP-ZX-20261213-03 样本 IMP-SMP-01 文件完整可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  // Missing 04 -> r4
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-03");
  await setVal("#import-outcome", "missing");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-04"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  // 50A: "包号 03" MUST be blocked on package 04!
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "ARC-104");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "仅核验包号 03 的归档文件可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r15H5WarnAlias = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r15H5WarnAlias.includes("指向回传包 03")) {
    fail("R15-H5-BAOHAO-03", `依据写「包号 03」未拦截：warn=${r15H5WarnAlias}`);
  }
  // 50B: Prior snapshot SNAP-TASK-2026-003-r2 (belongs to 03) MUST be blocked on 04!
  await setVal("#obs-note", "仅核验旧快照 SNAP-TASK-2026-003-r2 对应的回传包，文件完整可读");
  await click("#review-submit");
  const r15H5WarnSnap = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r15H5WarnSnap.includes("SNAP-TASK-2026-003-r2") || !r15H5WarnSnap.includes("IMP-ZX-20261213-03")) {
    fail("R15-H5-PRIOR-SNAP-R2", `依据指向旧快照 r2（属包 03）未拦截：warn=${r15H5WarnSnap}`);
  }
  // 50C: Interface name "op011" with empty recordId MUST be blocked!
  await setVal("#obs-source", "op011");
  await setVal("#obs-record-id", "");
  await setVal("#obs-note", "文件完整可读");
  await click("#review-submit");
  const r15H5WarnOp011 = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r15H5WarnOp011.includes("内部样本、作业或接口标识")) {
    fail("R15-H5-OP011-BLOCK", `仅填接口名 op011 留空记录号未拦截：warn=${r15H5WarnOp011}`);
  }
  // 50D: Reverse positive control — legitimate package 04 + current sample IMP-SMP-01 MUST PASS!
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "ARC-104");
  await setVal("#obs-note", "回传包 IMP-ZX-20261213-04 样本 IMP-SMP-01 文件完整可读");
  await click("#review-submit");
  await click("#btn-goto-ci-gate");
  const r15H5P08Pass = await mainText();
  if (
    !r15H5P08Pass.includes('"snapshot_id": "SNAP-TASK-2026-003-r5"') ||
    !r15H5P08Pass.includes('"import_package_id": "IMP-ZX-20261213-04"') ||
    !r15H5P08Pass.includes('"import_flow_id": "FLOW-TASK-2026-003-03"') ||
    !r15H5P08Pass.includes('"import_verify_id": "IMP-VERIFY-IMP-ZX-20261213-04"') ||
    !r15H5P08Pass.includes('"active_run_id": null') ||
    !r15H5P08Pass.includes('"gate_pass": true')
  ) {
    fail("R15-H5-SAMPLE-ID-ALLOW", `合法同包说明携带当前样本 IMP-SMP-01 被误拦或追溯丢失：${r15H5P08Pass.slice(0, 900)}`);
  }
  pass("R15-H5-PAIRED-PACKAGE-OWNERSHIP", "003 外部缺项包拦截「包号 03」、旧快照 r2 与接口名 op011（保持 r4），同时合法同包说明携带当前样本 IMP-SMP-01 正常放行并完整保留包/流水/核验追溯链");

  // ==================== 51. R15-B1: Reject Internal IDs (OBS-004 / JOB-SCR-002), Service Version Field & Empty Source; Allow A-0012 (Exact Token Match vs A-001) ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "回读记录 A-001，文件完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-finish-run");
  // Step 6 checks: OBS-004 in source, "归档服务 v2" in recordId, empty source with A-002 -> ALL MUST BLOCK!
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务 / OBS-004");
  await setVal("#obs-record-id", "");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "已独立回读，文件完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  if (!(await browser.eval(`document.getElementById('review-warning')?.innerText || ''`)).includes("内部样本、作业或接口标识")) {
    fail("R15-B1-S6-OBS004", "第⑥步用样本号 OBS-004 当回执未拦截");
  }
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "归档服务 v2");
  await click("#review-submit");
  if (!(await browser.eval(`document.getElementById('review-warning')?.innerText || ''`)).includes("独立归档记录编号")) {
    fail("R15-B1-S6-VER-IN-ID", "第⑥步记录号填「归档服务 v2」未拦截");
  }
  await setVal("#obs-source", "");
  await setVal("#obs-record-id", "A-002");
  await click("#review-submit");
  if (!(await browser.eval(`document.getElementById('review-warning')?.innerText || ''`)).includes("请填写独立来源系统")) {
    fail("R15-B1-S6-EMPTY-SRC", "第⑥步独立来源留空仅填 A-002 未拦截");
  }
  await click("#review-close");
  // P06 JOB-SCR-002 checks: OBS-004 in recordId & JOB-SCR-002 in source MUST BLOCK!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "OBS-004");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "文件完整可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  if (!(await browser.eval(`document.getElementById('review-warning')?.innerText || ''`)).includes("内部样本、作业或接口标识")) {
    fail("R15-B1-P06-OBS004", "P06 入口记录号填 OBS-004 未拦截");
  }
  await setVal("#obs-source", "归档服务 / JOB-SCR-002");
  await setVal("#obs-record-id", "");
  await click("#review-submit");
  if (!(await browser.eval(`document.getElementById('review-warning')?.innerText || ''`)).includes("内部样本、作业或接口标识")) {
    fail("R15-B1-P06-JOB002", "P06 入口来源填 JOB-SCR-002 未拦截");
  }
  // Reverse positive control: A-0012 in recordId AND note ("回读记录 A-0012，文件完整") MUST NOT falsely collide with A-001!
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "A-0012");
  await setVal("#obs-note", "回读记录 A-0012，文件完整");
  await click("#review-submit");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  await setVal("#ext-p08-task", "TASK-2026-004");
  const r15B1Ci = await mainText();
  if (!r15B1Ci.includes('"snapshot_id": "SNAP-TASK-2026-004-r4"') || !r15B1Ci.includes('"gate_pass": true')) {
    fail("R15-B1-A0012-ALLOW", `新号 A-0012 在依据中被误判为 A-001 导致无法放行：${r15B1Ci.slice(0, 700)}`);
  }
  pass("R15-B1-INTERNAL-ID-AND-EXACT-TOKEN", "第⑥步与 P06 均拦截样本号 OBS-004、作业号 JOB-SCR-002、服务版本「归档服务 v2」及空来源（保持 r3）；精确词边界匹配正确区分 A-0012 与 A-001");

  // ==================== 52. R15-DEC-104-01: Historical Explore Report Preserves Execution-Time Access State Across Later Verification / Failure ====================
  // 52A: Run explore while ONLY 人工 verified -> report warns 接入未重验 -> later verify 网页 -> reopen SAME report -> MUST STILL keep 接入未重验 + separate current readiness notice!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  await setVal("#ov-new-ver", "zhixing-v2.5.0-rc1");
  await setVal("#ov-new-note", "网页 DOM 已变");
  await click("#ov-add-ver");
  await click("#m-close");
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "人工执行入口");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-explore");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="5"]');
  if (!(await mainText()).includes("启动探索运行")) {
    fail("R15-EXPLORE-BTN-COPY", "探索任务第⑤步按钮文案未按档位显示「启动探索运行」");
  }
  await click("#btn-start-run");
  const r15Exp1Before = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  if (!r15Exp1Before.includes("接入未重验")) {
    fail("R15-DEC01-REOPEN-BEFORE", `仅验人工完成探索报告未标接入未重验：${r15Exp1Before}`);
  }
  // Now verify 网页 AFTER completion, then reopen the SAME explore task!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="6"]');
  const r15Exp1After = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  const r15Exp1Live = await browser.eval(`document.getElementById('step6-explore-live-readiness')?.innerText || ''`);
  if (!r15Exp1After.includes("接入未重验") || !r15Exp1Live.includes("当前对象最新就绪态参考")) {
    fail("R15-DEC01-REOPEN-KEEP-WARN", `事后补验网页重开旧探索报告竟抹除接入未重验告警或未另示当前就绪态：banner=${r15Exp1After} | live=${r15Exp1Live}`);
  }
  // 52B: Reverse control — verify 网页 FIRST -> complete explore (no warning) -> later fail 网页 verification -> reopen SAME report -> banner MUST STAY clean (ZERO 接入未重验)!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  await setVal("#ov-new-ver", "zhixing-v2.5.0-rc1");
  await setVal("#ov-new-note", "网页 DOM 已变");
  await click("#ov-add-ver");
  await click("#m-close");
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-explore");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run");
  const r15Exp2Before = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  if (r15Exp2Before.includes("接入未重验")) {
    fail("R15-DEC01-REV-BEFORE", `已验网页完成探索报告误标接入未重验：${r15Exp2Before}`);
  }
  // Trigger subsequent web verification failure!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await setVal("#ov-url", "");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="6"]');
  const r15Exp2After = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  const r15Exp2Live = await browser.eval(`document.getElementById('step6-explore-live-readiness')?.innerText || ''`);
  if (r15Exp2After.includes("接入未重验") || !r15Exp2Live.includes("当前对象最新就绪态参考")) {
    fail("R15-DEC01-REV-NO-RETRO-WARN", `事后网页验证失败竟回溯给旧探索报告新增接入未重验告警：banner=${r15Exp2After} | live=${r15Exp2Live}`);
  }
  pass("R15-DEC-104-01-EXPLORE-IMMUTABLE-REOPEN", "探索报告严格固化执行当时的接入验证状态：仅验人工完跑后补验网页重开仍保留「接入未重验」，已验网页完跑后验证失败重开不回溯新增告警，当前最新就绪态另栏提示");

  // ==================== 53. R16-H5: Sample/Item Ownership Validation (PDF IMP-CASE-01 vs IMP-SMP-01 & Default GEN-MD-02 vs GEN-PPTX-01) + Biz Acceptance Guard ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="2"]');
  await setVal("#wiz-dataset", "DS-OFFICE-PDF");
  await setVal("#wiz-caseset", "CS-OFFICE-01");
  await click("#btn-wiz-save");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-01");
  await setVal("#import-outcome", "pass");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-02"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run"); // r1 from 02
  // Import 03 (missing) -> r2 -> supplement ARC-102 -> r3 -> import 04 (missing IMP-SMP-01, passed IMP-CASE-01) -> r4
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-02");
  await setVal("#import-outcome", "missing");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-03"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  await click("#btn-start-run"); // r2
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "ARC-102");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "核验回传包 IMP-ZX-20261213-03 中的 IMP-SMP-01，文件完整可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit"); // r3
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-TASK-2026-003-03");
  await setVal("#import-outcome", "missing");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-04"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="5"]');
  await click("#btn-start-run"); // r4 (missing IMP-SMP-01)
  // Check 赵经理 before supplement: "接受" MUST be disabled
  await setRole("biz_owner");
  const r16H5BizBefore = await browser.eval(`Boolean(document.querySelector('#acc-decision option[value="接受"]')?.disabled)`);
  if (!r16H5BizBefore) fail("R16-H5-BIZ-BEFORE", "003-r4 缺项时赵经理「接受」选项未被禁用");
  // Switch back to 林工 and submit mismatched item IMP-CASE-01 for target IMP-SMP-01
  await setRole("eval_owner");
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "ARC-104");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "仅核验回传包 IMP-ZX-20261213-04 中的 IMP-CASE-01，文件完整可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r16H5MismatchWarn = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  const r16H5KeptNote = await browser.eval(`document.getElementById('obs-note')?.value || ''`);
  if (!r16H5MismatchWarn.includes("IMP-CASE-01") || !r16H5MismatchWarn.includes("IMP-SMP-01") || !r16H5KeptNote.includes("IMP-CASE-01")) {
    fail("R16-H5-MISMATCH-BLOCK", `用 IMP-CASE-01 补 IMP-SMP-01 未阻断或未保留输入：warn=${r16H5MismatchWarn} | note=${r16H5KeptNote}`);
  }
  await click("#review-close");
  const r16H5StayR4 = await mainText();
  if (!r16H5StayR4.includes("SNAP-TASK-2026-003-r4") || r16H5StayR4.includes("SNAP-TASK-2026-003-r5")) {
    fail("R16-H5-STAY-R4", "错配条目阻断后竟增版至 r5");
  }
  // Confirm 赵经理 STILL cannot select "接受"
  await setRole("biz_owner");
  const r16H5BizAfterMismatch = await browser.eval(`Boolean(document.querySelector('#acc-decision option[value="接受"]')?.disabled)`);
  if (!r16H5BizAfterMismatch) fail("R16-H5-BIZ-STILL-DISABLED", "错配补证被拒后赵经理「接受」选项竟被开放");
  // Positive control: legitimate note mentioning IMP-CASE-01 background AND verifying target IMP-SMP-01 -> MUST pass & allow 赵经理 to save "接受"
  await setRole("eval_owner");
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "ARC-104");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "IMP-CASE-01 已通过包结构核验，本次补充核验回传包 IMP-ZX-20261213-04 中的 IMP-SMP-01，文件完整可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r16H5PassR5 = await mainText();
  if (!r16H5PassR5.includes("SNAP-TASK-2026-003-r5") || !r16H5PassR5.includes("总体结论：通过")) {
    fail("R16-H5-RIGHT-ITEM-PASS", "带背景说明且核验目标条目 IMP-SMP-01 的合法补证未放行至 r5");
  }
  await setRole("biz_owner");
  const r16H5BizEnabled = await browser.eval(`!document.querySelector('#acc-decision option[value="接受"]')?.disabled`);
  if (!r16H5BizEnabled) fail("R16-H5-BIZ-ENABLE-AFTER-VALID", "合法补证通过 r5 后赵经理应可选择「接受」");
  await setVal("#acc-decision", "接受");
  await setVal("#acc-note", "IMP-SMP-01 归档回读核验完整，同意接受 r5");
  await click("#btn-save-acceptance");
  const r16H5BizSaved = await mainText();
  if (!r16H5BizSaved.includes("已保存：接受")) fail("R16-H5-BIZ-SAVE", "合法补证 r5 后赵经理未能保存接受决定");
  // Default Office Gen combo on 003: missing GEN-PPTX-01, passed GEN-MD-02 -> reject GEN-MD-02 only, allow GEN-PPTX-01
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ledger"]');
  await setVal("#import-task", "TASK-2026-003");
  await setVal("#import-flow", "FLOW-2026-003-02");
  await setVal("#import-outcome", "missing");
  await click("#btn-sim-import");
  await click('[data-verify-import="IMP-ZX-20261213-02"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-003"]');
  await click('[data-goto-step="4"]');
  if (!(await isDisabledOrMissing("#btn-freeze-plan")) || !(await isDisabledOrMissing("#btn-confirm-tech"))) {
    fail("R16-H5-STALE-IMPORT", "更换核验包后仍可使用旧试评确认或冻结");
  }
  await click('[data-goto-step="3"]');
  await click("#btn-run-trial");
  await click('[data-goto-step="4"]');
  await click("#btn-confirm-tech");
  await setRole("biz_owner");
  await click("#btn-confirm-biz");
  await setRole("eval_owner");
  await click("#btn-freeze-plan");
  await click('[data-goto-step="5"]');
  await click("#btn-start-run"); // r1 missing GEN-PPTX-01
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "ARC-103");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "本次归档回执仅核验样本 GEN-MD-02，文件完整可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r16H5GenWarn = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r16H5GenWarn.includes("GEN-MD-02") || !r16H5GenWarn.includes("GEN-PPTX-01")) {
    fail("R16-H5-GEN-MISMATCH", `默认组合用 GEN-MD-02 通过 GEN-PPTX-01 未拦截：warn=${r16H5GenWarn}`);
  }
  await setVal("#obs-note", "本次归档回执核验样本 GEN-PPTX-01，文件完整可读");
  await click("#review-submit");
  const r16H5GenPass = await mainText();
  if (!r16H5GenPass.includes("SNAP-TASK-2026-003-r2") || !r16H5GenPass.includes("总体结论：通过")) {
    fail("R16-H5-GEN-PASS", "默认组合改为 GEN-PPTX-01 合法补证未通过");
  }
  pass("R16-H5-SAMPLE-OWNERSHIP-AND-BIZ-ACCEPTANCE", "003 PDF 组合拦截 IMP-CASE-01 替代 IMP-SMP-01（保持 r4、赵经理「接受」保持禁用），带背景且明确核验 IMP-SMP-01 正常得 r5 并开放接受；默认组合拦截 GEN-MD-02 替代 GEN-PPTX-01 并放行正确目标样本");

  // ==================== 54. R16-B1: Sample Ownership Validation on Both Step 6 & P06 (CHK-004 vs OBS-004) + Biz Acceptance Guard ====================
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "A-001");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "首轮 OBS-004 独立回读完整");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit"); // r2
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-finish-run"); // r3 missing OBS-004
  // Step 6: CHK-004 only -> BLOCK
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "A-002");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "本次回执仅对应 CHK-004，文件完整可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r16B1S6Warn = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r16B1S6Warn.includes("CHK-004") || !r16B1S6Warn.includes("OBS-004")) {
    fail("R16-B1-S6-CHK004", `004 第⑥步用 CHK-004 替 OBS-004 未拦截：warn=${r16B1S6Warn}`);
  }
  await click("#review-close");
  // P06 JOB-SCR-002: CHK-004 only -> BLOCK, P06 stays 1/1
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="JOB-SCR-002"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "A-002");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "本次回执仅对应 CHK-004，文件完整可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r16B1P06Warn = await browser.eval(`document.getElementById('review-warning')?.innerText || ''`);
  if (!r16B1P06Warn.includes("CHK-004") || !r16B1P06Warn.includes("OBS-004")) {
    fail("R16-B1-P06-CHK004", `004 P06 入口用 CHK-004 替 OBS-004 未拦截：warn=${r16B1P06Warn}`);
  }
  await click("#review-close");
  const r16B1P06Stay = await mainText();
  if (!/1\s*\/\s*1/.test(r16B1P06Stay) || !r16B1P06Stay.includes("SNAP-TASK-2026-004-r3") || r16B1P06Stay.includes("SNAP-TASK-2026-004-r4")) {
    fail("R16-B1-P06-STAY-1-1", `P06 拦截后 004 作业未保持 1/1 与 r3：${r16B1P06Stay.slice(0, 600)}`);
  }
  // Confirm 赵经理 STILL cannot accept on 004-r3
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-004"]');
  await click('[data-goto-step="6"]');
  await setRole("biz_owner");
  const r16B1BizDisabled = await browser.eval(`Boolean(document.querySelector('#acc-decision option[value="接受"]')?.disabled)`);
  if (!r16B1BizDisabled) fail("R16-B1-BIZ-DISABLED", "004-r3 错配补证被拒后赵经理「接受」选项竟被开放");
  // Positive control: background mentions CHK-004 AND explicitly verifies OBS-004 -> PASS to r4 & allow 赵经理 accept
  await setRole("eval_owner");
  await click('[data-supplement="0"]');
  await setVal("#obs-source", "归档服务");
  await setVal("#obs-record-id", "A-002");
  await setVal("#obs-result", "intact");
  await setVal("#obs-note", "CHK-004 仅检查文件名和格式，本次回执已补充核验 OBS-004 文件完整可读");
  await browser.eval(`(() => { const c = document.getElementById('obs-verified'); if (c && !c.checked) c.click(); })()`);
  await click("#review-submit");
  const r16B1PassR4 = await mainText();
  if (!r16B1PassR4.includes("SNAP-TASK-2026-004-r4") || !r16B1PassR4.includes("总体结论：通过")) {
    fail("R16-B1-RIGHT-ITEM-PASS", "含 CHK-004 背景且明确核验 OBS-004 的合法补证未放行至 r4");
  }
  await setRole("biz_owner");
  await setVal("#acc-decision", "接受");
  await setVal("#acc-note", "OBS-004 独立回读完整，同意接受 004-r4");
  await click("#btn-save-acceptance");
  const r16B1BizSaved = await mainText();
  if (!r16B1BizSaved.includes("已保存：接受")) fail("R16-B1-BIZ-SAVE", "004-r4 合法补证后赵经理未能保存接受");
  pass("R16-B1-SAMPLE-OWNERSHIP-DUAL-ENTRY-AND-BIZ", "004 第⑥步与 P06 双入口拦截仅指向 CHK-004 的补证（保持 r3、P06 1/1、赵经理「接受」禁用），含背景且明确核验 OBS-004 正常放行至 r4 并开放接受");

  // ==================== 55. R16-DEC-104-01: Start-of-Run Explore Access Snapshot + Mid-Run Bidirectional Changes + Reopen + Rerun -2 ====================
  // 55A: Start unverified -> verify 网页 mid-run -> finish -1 -> reopen -1 -> start & finish -2
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  await setVal("#ov-new-ver", "zhixing-v2.5.0-rc1");
  await setVal("#ov-new-note", "网页 DOM 已变");
  await click("#ov-add-ver");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-explore");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running"); // RUN-TASK-2026-005-1 starts UNVERIFIED
  // Verify 网页 MID-RUN!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="5"]');
  const r16MidPassS5 = await browser.eval(`document.getElementById('step5-explore-midrun-change')?.innerText || ''`);
  if (!r16MidPassS5.includes("接入未重验") || !r16MidPassS5.includes("运行期间")) {
    fail("R16-DEC01-MIDPASS-S5", `运行中补验后第⑤步未提示启动时未重验及运行期变化：${r16MidPassS5}`);
  }
  await click("#btn-finish-run"); // Complete -1
  const r16MidPassBanner = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  const r16MidPassMid = await browser.eval(`document.getElementById('step6-explore-midrun-change')?.innerText || ''`);
  const r16MidPassLive = await browser.eval(`document.getElementById('step6-explore-live-readiness')?.innerText || ''`);
  if (!r16MidPassBanner.includes("接入未重验") || !r16MidPassBanner.includes("RUN-TASK-2026-005-1") || !r16MidPassMid.includes("运行期间接入验证变化") || !r16MidPassLive.includes("当前对象最新就绪态参考")) {
    fail("R16-DEC01-MIDPASS-S6", `未重验启动+运行中补验完成后丢启动告警或未分列变化：banner=${r16MidPassBanner} | mid=${r16MidPassMid} | live=${r16MidPassLive}`);
  }
  // Reopen -1
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="6"]');
  const r16MidPassReopen = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  const r16MidPassReopenMid = await browser.eval(`document.getElementById('step6-explore-midrun-change')?.innerText || ''`);
  if (!r16MidPassReopen.includes("接入未重验") || !r16MidPassReopenMid.includes("运行期间接入验证变化")) {
    fail("R16-DEC01-MIDPASS-REOPEN", "重开 -1 后丢失启动时未重验或运行期变化记录");
  }
  // Start & finish -2 (now verified at start -> clean banner, no midrun change!)
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-finish-run");
  const r16MidPassR2Banner = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  const r16MidPassR2Mid = await browser.eval(`document.getElementById('step6-explore-midrun-change')?.innerText || ''`);
  if (r16MidPassR2Banner.includes("接入未重验") || !r16MidPassR2Banner.includes("RUN-TASK-2026-005-2") || r16MidPassR2Mid) {
    fail("R16-DEC01-MIDPASS-R2", `另起 -2 应反映新已验启动状态且无未重验残留：banner=${r16MidPassR2Banner} | mid=${r16MidPassR2Mid}`);
  }
  // 55B: Reverse direction — start verified -> fail 网页 mid-run -> finish -1 -> reopen -1 -> start & finish -2
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  await setVal("#ov-new-ver", "zhixing-v2.5.0-rc1");
  await setVal("#ov-new-note", "网页 DOM 已变");
  await click("#ov-add-ver");
  await click("#m-close");
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-explore");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rc1");
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running"); // RUN-TASK-2026-005-1 starts VERIFIED
  // Fail 网页 verification MID-RUN!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await setVal("#ov-url", "");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="5"]');
  await click("#btn-finish-run"); // Complete -1
  const r16MidFailBanner = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  const r16MidFailMid = await browser.eval(`document.getElementById('step6-explore-midrun-change')?.innerText || ''`);
  const r16MidFailLive = await browser.eval(`document.getElementById('step6-explore-live-readiness')?.innerText || ''`);
  if (r16MidFailBanner.includes("接入未重验") || !r16MidFailBanner.includes("启动当时状态 · 已验证") || !r16MidFailMid.includes("回退") || !r16MidFailLive.includes("当前对象最新就绪态参考")) {
    fail("R16-DEC01-MIDFAIL-S6", `已验启动+运行中回退完成后未保留启动已验或未分列回退变化：banner=${r16MidFailBanner} | mid=${r16MidFailMid} | live=${r16MidFailLive}`);
  }
  // Reopen -1
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="6"]');
  const r16MidFailReopenMid = await browser.eval(`document.getElementById('step6-explore-midrun-change')?.innerText || ''`);
  if (!r16MidFailReopenMid.includes("回退")) fail("R16-DEC01-MIDFAIL-REOPEN", "重开 -1 后丢失运行中回退记录");
  // Start & finish -2 (now unverified at start -> MUST show 接入未重验 on -2!)
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running");
  await click("#btn-finish-run");
  const r16MidFailR2Banner = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  const r16MidFailR2Mid = await browser.eval(`document.getElementById('step6-explore-midrun-change')?.innerText || ''`);
  if (!r16MidFailR2Banner.includes("接入未重验") || !r16MidFailR2Banner.includes("RUN-TASK-2026-005-2") || r16MidFailR2Mid) {
    fail("R16-DEC01-MIDFAIL-R2", `另起 -2 应反映当前未重验启动状态：banner=${r16MidFailR2Banner} | mid=${r16MidFailR2Mid}`);
  }
  pass("R16-DEC-104-01-MIDRUN-BIDIRECTIONAL-AND-R2", "探索模式按启动时刻固化接入状态：未重验启动+运行中补验保留启动「接入未重验」并分列运行期补验与最新就绪态，已验启动+运行中回退保留启动已验并分列运行期回退；重开稳定，另起 -2 按新启动状态独立记录");

  // ==================== 55b. R16 Non-Blocking Item (CF-08): Explore Same-Run Round-Trip Transition Summary ====================
  // Direction A: Start VERIFIED -> mid-run FAIL -> mid-run RESTORE before finish -> Step 6 preserves start VERIFIED AND retains round-trip summary!
  await resetApp();
  await setRole("eval_owner");
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  await setVal("#ov-new-ver", "zhixing-v2.5.0-rt");
  await setVal("#ov-new-note", "网页 DOM 往返变更测试");
  await click("#ov-add-ver");
  await click("#m-close");
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-explore");
  await setVal("#wiz-obj-ver", "zhixing-v2.5.0-rt");
  await click("#btn-manual-assemble");
  await setVal("#wiz-exec-mode", "平台执行＋纯自动评分");
  await setVal("#wiz-dataset", "DS-OFFICE-GEN");
  await setVal("#wiz-caseset", "CS-OFFICE-GEN-PUB");
  await setVal("#wiz-executor", "EXE-OFFICE-WEB");
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running"); // Start VERIFIED
  // Mid-run fail
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await setVal("#ov-url", "");
  await click("#m-ov-run");
  // Mid-run restore
  await setVal("#ov-url", "https://intranet-web.baic.local/zhixing");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="5"]');
  await click("#btn-finish-run");
  const rtABanner = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  const rtAMid = await browser.eval(`document.getElementById('step6-explore-midrun-change')?.innerText || ''`);
  if (rtABanner.includes("接入未重验") || !rtAMid.includes("往返") || !rtAMid.includes("回退") || !rtAMid.includes("补验")) {
    fail("R16-ROUNDTRIP-A", `探索同轮「先回退再恢复」未展示往返中间变更摘要：banner=${rtABanner} | mid=${rtAMid}`);
  }
  // Direction B: Start UNVERIFIED -> mid-run VERIFY -> mid-run FAIL before finish -> Step 6 preserves start UNVERIFIED AND retains round-trip summary!
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await setVal("#ov-url", "");
  await click("#m-ov-run");
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="5"]');
  await click("#btn-enter-running"); // Start UNVERIFIED (-2)
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-verify-obj="OBJ-OFFICE-01"]');
  await setVal("#ov-proto", "网页");
  await setVal("#ov-url", "https://intranet-web.baic.local/zhixing");
  await click("#m-ov-run"); // Mid-run verify
  await setVal("#ov-url", "");
  await click("#m-ov-run"); // Mid-run fail again
  await click("#m-close");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="tasks"]');
  await click('strong[data-open-task="TASK-2026-005"]');
  await click('[data-goto-step="5"]');
  await click("#btn-finish-run");
  const rtBBanner = await browser.eval(`document.getElementById('step6-explore-banner')?.innerText || ''`);
  const rtBMid = await browser.eval(`document.getElementById('step6-explore-midrun-change')?.innerText || ''`);
  if (!rtBBanner.includes("接入未重验") || !rtBMid.includes("往返") || !rtBMid.includes("补验") || !rtBMid.includes("回退")) {
    fail("R16-ROUNDTRIP-B", `探索同轮「先补验再失败」未展示往返中间变更摘要：banner=${rtBBanner} | mid=${rtBMid}`);
  }
  pass("R16-ROUNDTRIP-EXPLORE", "R16 非阻塞项闭环：探索同轮「先回退再恢复」与「先补验再失败」往返变更均保留启动态固化与中间往返变更摘要");

  // ==================== 55c. Integration checks across the directory and native controls ====================
  await resetApp();
  const visit = async ref => {
    await click("#btn-nav-roadmap");
    await click('[data-rm-open="'+ref+'"]');
  };
  await visit("P08-UI-07");
  const seeds=await browser.eval(`Array.from(document.querySelectorAll("#ext-p08-task option"),o=>o.value).sort()`);
  if (seeds.join()!==[0,1,2,3,4].map(i=>"TASK-2026-00"+i).join()) fail("CF03-SEEDS",seeds.join());
  pass("CF03-SEEDS","只读归档 000 与 001～004 共五条任务，复验复用 001 权限与快照");
  await visit("P09-UI-01");
  const candidate=await browser.eval(`document.querySelector("[data-mark-baseline]").dataset.markBaseline`);
  await click("[data-mark-baseline]");
  await visit("P09-UI-05");
  if (!(await mainText()).includes("BL-"+candidate)) fail("CF02-BL","对比页候选未进入基线台账");
  await setRole("biz_owner");
  await click('[data-ext-approve-bl="BL-RAG-02"]');
  if (await exists('[data-ext-approve-bl="BL-RAG-02"]')) fail("CF02-APPROVE","批准后仍可重复审批");
  await capturePage("11-p09-baseline-approved.png");
  await setRole("eval_owner");
  await visit("P10-UI-04");
  await click('[data-ext-p10-handoff="DIAG-2026-001"]');
  await visit("P10-UI-01");
  if (!await browser.eval(`Array.from(document.querySelectorAll("main details")).some(el=>el.textContent.includes("DIAG-2026-001")&&el.textContent.includes("人工交接已签收"))`))
    fail("CF02-HANDOFF","交接回执未回写诊断台账");
  await visit("P11-UI-02");
  await click("#btn-new-recurring-plan");
  await setVal("#cp-name","跨页回归计划");
  await click("#review-submit");
  const planId=await browser.eval(`document.querySelector("[data-ext-sub-eval-auth]").dataset.extSubEvalAuth`);
  const togglePlan='[data-ext-sub-toggle="'+planId+'"]';
  if (!await exists(togglePlan) || !await isDisabledOrMissing(togglePlan)) fail("CF02-SUB","新计划未暂停");
  await click('[data-ext-sub-eval-auth="'+planId+'"]');
  if (!await isDisabledOrMissing(togglePlan)) fail("CF02-SUB","单签后允许启用");
  await setRole("biz_owner");
  await click('[data-ext-sub-biz-auth="'+planId+'"]');
  await setRole("eval_owner");
  await click(togglePlan);
  await visit("P11-UI-02");
  if (!await browser.eval(`Array.from(document.querySelectorAll("main tr")).some(el=>el.innerText.includes("跨页回归计划")&&el.innerText.includes("已启用"))`))
    fail("CF02-SUB","双签启用后未保留计划");
  await capturePage("21-p11-signed-plan.png");
  pass("CF02-QUALITY","跨页核对基线申请、诊断交接与定期计划，未签和单签均禁止启用，双签后可启用");
  await visit("P03-UI-05");
  await capturePage("07-p03-model-eval-device-sessions.png");
  await visit("P05-UI-05");
  await capturePage("09-p05-extract-diff.png");
  await setRole("admin");
  await visit("P13-UI-05");
  await setVal("#ext-p13-da","sealed_ref");
  await click("#ext-p13-run-diag");
  await capturePage("15-p13-auth-diagnostics-403.png");
  await visit("P14-UI-03");
  await click("#btn-reg-price-ver");
  await setVal("#pv-item","文档核验");
  await setVal("#pv-unit","0.08 元/次");
  await click("#review-submit");
  await visit("P14-UI-02");
  if (!(await mainText()).includes("price-2026-v2.1") || !(await mainText()).includes("文档核验")) fail("CF02-PRICE","价格版本未进入规则台账");
  await visit("P14-UI-06");
  await click('[data-ext-p14-settle="STL-01"]');
  await capturePage("16-p14-budget-settlement.png");
  await visit("P15-UI-07");
  await click("#ext-p15-run-drill");
  await capturePage("17-p15-backup-recovery-drill.png");
  pass("CF02-ADMIN","用量页登记价格版本后可在规则页查到，结算与恢复演练可从目录进入并执行");

  // ==================== 56. AU14: visit 89 real destinations at each width ====================
  await resetApp();
  const all89Refs = await browser.eval(`window.AI_EVAL_ALL_89.map(x => x.ref)`);
  if (all89Refs.length !== 89 || new Set(all89Refs).size !== 89) fail("AU14-COUNT","页面目录必须有 89 个唯一编号");
  const widths = [1440, 1024, 820, 768, 320];
  for (const width of widths) {
    await browser.viewport(width, width === 320 ? 740 : 960);
    const problems = [];
    for (const ref of all89Refs) {
      const issue = await browser.eval(`(() => {
        document.getElementById("btn-nav-roadmap").click();
        const entry=document.querySelector('[data-rm-open=' + JSON.stringify(${JSON.stringify(ref)}) + ']');
        if (!entry || entry.disabled) return "无入口";
        entry.click();
        const main=document.getElementById("main-content");
        if (document.getElementById("rm-mod") || !main.innerText.trim()) return "未进入目标页";
        if (/RECONCILING|op011|EVIDENCE_SAMPLE_CONFLICT/.test(document.body.innerText)) return "展示内部状态码";
        const sw=document.documentElement.scrollWidth;
        return sw > ${width} ? sw + "px" : "";
      })()`);
      if (issue) problems.push(ref + " " + issue);
    }
    if (problems.length) fail("AU14-"+width+"PX",problems.join(", "));
    pass("AU14-"+width+"PX",width+"px 遍历 89/89 页，全部可进入，横向溢出为 0");
  }
  await click("#btn-nav-roadmap");
  await click('[data-rm-open="P08-UI-07"]');
  await capturePage("17-mobile-320px-no-overflow.png");


  const errors = browser.logs.filter((l) => l.type === "exception" || l.type === "error" || l.type === "log-error");
  if (errors.length) fail("CONSOLE-ERRORS", `发现未捕获浏览器异常 (${errors.length})：${errors.map((e) => e.text).join(" | ")}`);
  pass("CONSOLE-ZERO", "全流程控制台零 error、零 uncaught exception");

  fs.writeFileSync(
    path.join(OUT_DIR, "walkthrough-results.json"),
    JSON.stringify({ verifiedAt: new Date().toISOString(), round: "R16", totalChecks: results.length, passed: results.filter((r) => r.status === "PASS").length, failed: 0, results }, null, 2) + "\n"
  );
  console.log(`\nALL ${results.length} END-TO-END CHECKS PASSED!`);
} finally {
  await browser.close();
}
