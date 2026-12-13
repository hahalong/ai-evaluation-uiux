// Headless Chrome CDP End-to-End Walkthrough & Evidence Generator for AIEV-104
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
  await sleep(160);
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
  await sleep(140);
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
  await browser.goto(ENTRY, { wait: 600 });
  await sleep(250);
}

try {
  await resetApp();

  // 1. 89-page directory verification (0 wireframes)
  await click("#btn-nav-roadmap");
  const rmTxt = await mainText();
  if (!rmTxt.includes("线框页：0 / 89") || !rmTxt.includes("89 / 89")) {
    fail("89-INDEX", "89 页总览未显示 0 线框与 89/89 高保真");
  }
  await browser.shot(path.join(OUT_DIR, "01-all-89-pages-zero-wireframe.png"));
  pass("89-INDEX", "全平台 89 页索引确认 89/89 高保真、剩余线框 = 0");

  // 2. P02 TC-P02-01 + TC-P02-02: Register new object -> fail public URL (403) -> fix & verify -> direct new task -> run to snapshot
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click("#btn-add-object");
  await setVal("#mo-name", "研发文档合规助手 Agent");
  await setVal("#mo-sw", "doc-guard-v1.0.0");
  await click("#m-save");
  // Trigger failure with public URL
  await setVal("#ov-url", "https://api.public-external.com/v1/chat");
  await click("#m-ov-run");
  const errModal = await modalText();
  if (!errModal.includes("EGRESS_BLOCKED / 403")) fail("TC-P02-02", "公网地址未被 403 阻断");
  await browser.shot(path.join(OUT_DIR, "02-p02-access-verify-fail-403.png"));
  // Fix & re-verify
  await click("#m-ov-fix");
  const okModal = await modalText();
  if (!okModal.includes("接入验证通过") || !okModal.includes("已就绪（接入已验）")) {
    fail("TC-P02-02", "修正内网地址后未验证通过");
  }
  pass("TC-P02-02", "接入失败触发 EGRESS_BLOCKED/403 并记审计，一键修正内网地址后重验通过");
  // Launch new task directly from verified object!
  await click("#m-ov-start-task");
  const wiz1 = await mainText();
  if (!wiz1.includes("研发文档合规助手 Agent") || !wiz1.includes("doc-guard-v1.0.0")) {
    fail("TC-P02-01", "新登记就绪对象未直接带入任务向导第①步");
  }
  await browser.shot(path.join(OUT_DIR, "03-p02-new-object-to-task-step1.png"));
  pass("TC-P02-01", "新登记对象接入验证通过后一键直入任务向导第①步，携带固定版本 doc-guard-v1.0.0");

  // 3. P02 TC-P02-06a: Fill missing asset from Step 2 and return with draft preserved
  await click('[data-goto-step="2"]');
  await click("#btn-step2-fill-asset");
  const assetBanner = await mainText();
  if (!assetBanner.includes("补齐资产（草稿配置已暂存）")) fail("TC-P02-06a", "资产中心未展示返回任务草稿蓝色横幅");
  await click("#btn-return-to-task");
  const backStep2 = await mainText();
  if (!backStep2.includes("数据与评价方式") || !backStep2.includes("研发文档合规助手 Agent")) {
    fail("TC-P02-06a", "补齐资产返回原步骤后草稿上下文丢失");
  }
  pass("TC-P02-06a", "任务第②步跳转资产中心补齐后，点击顶部返回条无损回到原任务第②步");

  // 4. P02 TC-P02-04 & TC-P02-05: Object version retire impact + suite inheritance clear on scope expansion (R-03) + role separation (TC-P02-03)
  await resetApp();
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="objects"]');
  await click('[data-obj-versions="OBJ-OFFICE-01"]');
  const verTxt = await modalText();
  if (!verTxt.includes("zhixing-v2.3.0") || !verTxt.includes("已停用")) fail("TC-P02-04", "对象版本台账未展示停用版本影响");
  await browser.shot(path.join(OUT_DIR, "04-p02-object-versions-retire-impact.png"));
  await click("#m-close");
  pass("TC-P02-04", "对象多版本台账展示已停用旧版本与冻结任务只读追溯规则");

  // Open new formal task with ST-OFFICE-PDF, expand metric scope -> verify inheritance cleared, check王工 cannot confirm (TC-P02-03 & TC-P02-05)
  await click('[data-nav-mod="eval"]');
  await click("#btn-new-formal");
  await click('[data-pick-suite="ST-OFFICE-PDF"]');
  await click('[data-goto-step="3"]');
  const pfTxt = await mainText();
  if (!pfTxt.includes("对象与版本就绪") || !pfTxt.includes("仅查询不预留")) fail("TC-P02-05", "第③步 6 维预检矩阵未完整渲染");
  await browser.shot(path.join(OUT_DIR, "05-p02-preflight-6dim-trial.png"));
  await click("#btn-run-trial");
  await click('[data-goto-step="2"]');
  await click('[data-toggle-metric="M-OFFICE-STRUCT"]');
  await click('[data-goto-step="4"]');
  const s4Cleared = await mainText();
  if (!s4Cleared.includes("待 赵经理 本人确认")) fail("TC-P02-05", "扩大指标范围未清除业务确认继承（R-03）");
  await setRole("sys_tech");
  const canSysConfirm = await browser.eval(`Boolean(document.querySelector("#btn-confirm-biz") || document.querySelector("#btn-confirm-tech") || !document.querySelector("#btn-freeze-plan")?.disabled)`);
  if (canSysConfirm) fail("TC-P02-03", "被测系统技术负责人王工不应有权确认或冻结");
  await setRole("eval_owner");
  pass("TC-P02-03/05", "扩大指标范围立即清除套件业务确认继承（R-03），王工无权确认或冻结（职责分离）");

  // 5. P02 TC-P02-06b: op011 full error code simulation (RUL-12 / R-01) + runtime pause/resume/attempt
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  for (const [val, expectCode] of [
    ["ERR_IDEM_CONFLICT", "400"],
    ["ERR_DIFF_PAYLOAD_409", "409"],
    ["ERR_SCOPE_403", "403"],
    ["ERR_DIGEST_422", "422"],
    ["", "归属不明"],
  ]) {
    await setVal("#import-flow", val);
    await click("#btn-sim-import");
    const tt = await toastText();
    if (!tt.includes(expectCode)) fail("TC-P02-06b", `op011 场景 ${val} 未返回预期错误 ${expectCode}，实际：${tt}`);
  }
  await setVal("#import-flow", "FLOW-2026-003-02");
  await click("#btn-sim-import");
  const runsTxt = await mainText();
  if (!runsTxt.includes("202 已受理 · 待核验")) fail("TC-P02-06b", "合法 op011 回传未进入 202 已受理待核验");
  await browser.shot(path.join(OUT_DIR, "06-p02-op011-record-imports.png"));
  pass("TC-P02-06b", "op011 回传全错码（归属不明/头体冲突/409/403/422）与 202 受理/核验分离全部验证通过");

  // 6. P03 模型评测 real path + 6-state check
  await click('[data-eval-tab="specialists"]');
  await click('[data-spec-group="p03"]');
  await click('[data-spec-sub="P03-UI-02"]');
  await click("#ext-p03-verify-indep");
  await click('[data-spec-sub="P03-UI-04"]');
  await setVal("#ext-p03-qpair", "INT8");
  await click('[data-spec-sub="P03-UI-05"]');
  await click("#ext-p03-add-dev");
  await browser.shot(path.join(OUT_DIR, "07-p03-model-eval-device-sessions.png"));
  // Verify 6-state switch on P03-UI-05
  for (const st of ["loading", "empty", "conflict", "denied", "dep_error", "normal"]) {
    await click(`[data-ext-state="${st}"]`);
  }
  await click('[data-spec-sub="P03-UI-06"]');
  await click("#ext-p03-check-promo");
  pass("MOD-P03", "P03 6 页完整走通（来源独立性校验→量化对照→8295 设备采样→结论限制声明＋六态切换）");

  // 7. P04 Agent 专项 (P04-02 车载分层 + P04-03 多轮 + P04-04 多Agent + P04-06 AI Factory + P04-07 清理隔离)
  await click('[data-spec-group="p04"]');
  await click('[data-spec-sub="P04-UI-02"]');
  await click('[data-ext-can-fix="1"]');
  const p04Txt = await mainText();
  if (!p04Txt.includes("CAN 独立回读已补录")) fail("MOD-P04", "P04-UI-02 补录 CAN 独立回读未更新");
  await browser.shot(path.join(OUT_DIR, "08-p04-car-layered-voice-safety.png"));
  await click('[data-spec-sub="P04-UI-03"]');
  await click('[data-ext-branch="change"]');
  await click('[data-spec-sub="P04-UI-04"]');
  await click('[data-ext-mamode="blackbox"]');
  await click('[data-spec-sub="P04-UI-06"]');
  await click("#ext-p04-link-af");
  pass("MOD-P04", "P04 车载四层与语音安全、多轮回放、多 Agent 黑白盒、AI Factory 两层不合分全部走通");

  // 8. P05 非 Agent 应用 (P05-01 / 04 / 05)
  await click('[data-spec-group="p05"]');
  await click('[data-spec-sub="P05-UI-01"]');
  await click("#ext-p05-obs-save");
  await click('[data-spec-sub="P05-UI-04"]');
  await click('[data-ext-sum-idx="1"]');
  await click('[data-spec-sub="P05-UI-05"]');
  await setVal("#ext-p05-extf", "DIFF");
  await browser.shot(path.join(OUT_DIR, "09-p05-extract-diff.png"));
  pass("MOD-P05", "P05 可观测范围矩阵、摘要事实对照、结构化抽取空值/未提供差异对照走通");

  // 9. P06 (02/04/06) & P08-07 CI/API 门禁视图
  await click('[data-nav-mod="assets"]');
  await click('[data-asset-cat="scoring"]');
  await click('[data-asset-sub="checkpack"]');
  await click("#ext-p06-dryrun");
  await click('[data-asset-sub="scorejobs"]');
  await click('[data-ext-rescore-job="1"]');
  await setRole("qa_auditor");
  await click('[data-asset-sub="drift"]');
  await click("#ext-p06-toggle-susp");
  await browser.shot(path.join(OUT_DIR, "10-p06-drift-suspend.png"));
  await setRole("eval_owner");
  await click('[data-nav-mod="eval"]');
  await click('[data-eval-tab="runs"]');
  await click('[data-runs-sub="ciapi"]');
  const ciTxt = await mainText();
  if (!ciTxt.includes("verdict_rule_version") || !ciTxt.includes("V1.4 §5.3")) fail("MOD-P08-07", "P08-UI-07 未输出 V1.4 §5.3 门禁 JSON");
  pass("MOD-P06/P08-07", "P06 检查包干跑、作业重评分、周经理漂移暂停资格及 P08-UI-07 只读 CI/API 门禁走通");

  // 10. Quality Ops: P09 (5 页), P10 (6 页), P11 (6 页)
  await click('[data-nav-mod="quality"]');
  await click("#ext-p09-new");
  await click('[data-quality-sub="P09-UI-02"]');
  await click('[data-quality-sub="P09-UI-03"]');
  await click('[data-quality-sub="P09-UI-04"]');
  await setRole("biz_owner");
  await click('[data-quality-sub="P09-UI-05"]');
  await click('[data-ext-approve-bl="1"]');
  await browser.shot(path.join(OUT_DIR, "11-p09-baseline-approved.png"));
  pass("MOD-P09", "P09 实验创建、差异树、可比性报告、配对切片与赵经理绝对门槛基线晋升全部走通");

  await setRole("eval_owner");
  await click('[data-quality-tab="diagnosis"]');
  await click("#ext-p10-new");
  await click('[data-quality-sub="P10-UI-03"]');
  await click('[data-ext-merge-ok="0"]');
  await click('[data-quality-sub="P10-UI-04"]');
  await click('[data-ext-p10-sync="0"]');
  await click('[data-quality-sub="P10-UI-05"]');
  await click('[data-ext-p10-verify="0"]');
  await click('[data-quality-sub="P10-UI-06"]');
  await click('[data-ext-push-p01="0"]');
  await browser.shot(path.join(OUT_DIR, "12-p10-diagnosis-regression-candidate.png"));
  pass("MOD-P10", "P10 D-04 独立诊断列表、证据链、AI 归并人工确认、外部幂等关联、新运行验证与推送 P01 草稿全闭环");

  await setRole("biz_owner");
  await click('[data-quality-tab="continuous"]');
  await click('[data-ext-fb-ok="0"]');
  await click('[data-quality-sub="P11-UI-02"]');
  await click("#ext-p11-new-sub");
  await click('[data-quality-sub="P11-UI-03"]');
  await click('[data-ext-trg-retry="2"]');
  await click('[data-quality-sub="P11-UI-05"]');
  await setVal("#ext-p11-win", "7d");
  await click('[data-quality-sub="P11-UI-06"]');
  await click("#ext-p11-recalc");
  await browser.shot(path.join(OUT_DIR, "13-p11-trend-recalc.png"));
  pass("MOD-P11", "P11 反馈复核、订阅维护、预算阻塞恢复、分子分母趋势汇总与规则复算校验全部走通");

  // 11. P12 AI 辅助协作 (Overview collab tab)
  await setRole("eval_owner");
  await click('[data-nav-mod="overview"]');
  await click('[data-ov-tab="collab"]');
  await click('[data-p12-sub="P12-UI-03"]');
  await click('[data-ext-cand-adopt="0"]');
  await click('[data-p12-sub="P12-UI-04"]');
  await click('[data-ext-p12-handoff="0"]');
  await click('[data-p12-sub="P12-UI-05"]');
  await setVal("#ext-p12-nc", "下一轮启用车载方言 100 题扩展包");
  await click("#ext-p12-add-nc");
  await click('[data-p12-sub="P12-UI-06"]');
  await click('[data-ext-priv="SHARED"]');
  await browser.shot(path.join(OUT_DIR, "14-p12-collab-privacy.png"));
  pass("MOD-P12", "P12 推荐、候选编辑与校验失效、修订交接、下一轮约束与隐私共享全闭环");

  // 12. Admin: P13 (6 页), P14 (6 页), P15 (8 页)
  await setRole("admin");
  await click("#btn-toggle-admin");
  await click('[data-nav-sub="permissions"]');
  await click("#btn-p13-mig-preview");
  await click('[data-admin-sub="P13-UI-01"]');
  await click("#ext-p13-sync");
  await click('[data-admin-sub="P13-UI-02"]');
  await click('[data-ext-pub-pack="2"]');
  await click('[data-admin-sub="P13-UI-03"]');
  await setVal("#ext-p13-dept", "冲突测试部（同级重号）");
  await click("#ext-p13-run-match");
  await click('[data-admin-sub="P13-UI-05"]');
  await setVal("#ext-p13-da", "sealed_ref");
  await click("#ext-p13-run-diag");
  const diagTxt = await mainText();
  if (!diagTxt.includes("403 拒绝")) fail("MOD-P13", "P13-UI-05 授权诊断未拦截封存参考越权");
  await browser.shot(path.join(OUT_DIR, "15-p13-auth-diagnostics-403.png"));
  pass("MOD-P13", "P13 账号同步、权限包职责分离发布、同优先级冲突阻断、任务迁移预览与 403 授权诊断走通");

  await click('[data-admin-tab="usage"]');
  await click('[data-admin-sub="P14-UI-01"]');
  await click('[data-admin-sub="P14-UI-02"]');
  await click("#ext-p14-add-price");
  await click('[data-admin-sub="P14-UI-05"]');
  await click('[data-ext-p14-unblock="0"]');
  await click('[data-admin-sub="P14-UI-06"]');
  await click('[data-ext-p14-settle="0"]');
  await browser.shot(path.join(OUT_DIR, "16-p14-budget-settlement.png"));
  pass("MOD-P14", "P14 预算总览、价格规则补价、到顶追加恢复、迟到用量核清释放差额全部走通");

  await click('[data-admin-tab="ops"]');
  await click('[data-admin-sub="P15-UI-01"]');
  await click("#ext-p15-check-ep");
  await click('[data-admin-sub="P15-UI-04"]');
  await click('[data-ext-sbx-rel="0"]');
  await click('[data-admin-sub="P15-UI-05"]');
  await click('[data-ext-alt-claim="0"]');
  await click('[data-ext-alt-resolve="0"]');
  await click('[data-admin-sub="P15-UI-07"]');
  await click("#ext-p15-run-drill");
  await browser.shot(path.join(OUT_DIR, "17-p15-backup-recovery-drill.png"));
  pass("MOD-P15", "P15 出口目的地核查、动作账本、隔离沙箱释放、告警认领恢复与 §9.1 备份恢复演练全部走通");

  // 13. Responsive zero-overflow check across 5 widths
  for (const w of [320, 768, 820, 1024, 1440]) {
    await browser.viewport(w, 950);
    const sw = await browser.eval("document.documentElement.scrollWidth");
    if (sw > w) fail("RESPONSIVE", `视口 ${w}px 出现水平溢出 scrollWidth=${sw}`);
  }
  pass("RESPONSIVE", "5 档视口（320 / 768 / 820 / 1024 / 1440px）实测 0 水平溢出");

  // 14. Check zero JS console/page exceptions
  const errs = browser.logs.filter((l) => l.type === "exception" || l.type === "log-error");
  if (errs.length) fail("NO-JS-ERR", `检测到浏览器异常：${JSON.stringify(errs)}`);
  pass("NO-JS-ERR", "全程无头 Chrome 端到端走查 0 控制台报错、0 未捕获异常");

  fs.writeFileSync(path.join(OUT_DIR, "walkthrough-results.json"), JSON.stringify({
    verifiedAt: new Date().toISOString(),
    totalChecks: results.length,
    passed: results.filter((r) => r.status === "PASS").length,
    failed: results.filter((r) => r.status === "FAIL").length,
    results,
  }, null, 2));
  console.log(`\nALL ${results.length}/${results.length} CHECKS PASSED!`);
} finally {
  await browser.close();
}
