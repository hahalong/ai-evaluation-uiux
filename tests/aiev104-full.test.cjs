const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const V14_DIR = path.join(ROOT, "dist", "aiev94-v1.4");
const DOCS_DIR = path.join(ROOT, "docs", "aiev104");

function loadRoadmapModule() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(V14_DIR, "roadmap-data.js"), "utf8"), ctx);
  return ctx.window;
}

test("AIEV-104: 89/89 全平台页面 0 线框，逐页有唯一编号、需求依据与高保真路由", () => {
  const win = loadRoadmapModule();
  assert.equal(win.AI_EVAL_ROADMAP.length, 58);
  assert.equal(win.AI_EVAL_ALL_89.length, 89);
  assert.equal(new Set(win.AI_EVAL_ALL_89.map((x) => x.ref)).size, 89);

  for (const p of win.AI_EVAL_ROADMAP) {
    assert.ok(!p.v2Status.includes("待下游"), `${p.ref} 仍为待下游补全线框`);
    assert.ok(p.route && p.route.topModule, `${p.ref} 缺少高保真跳转路由`);
  }
  for (const p of win.AI_EVAL_ALL_89) {
    assert.ok(p.reqRef && p.reqRef.length >= 4, `${p.ref} 缺少需求依据`);
    assert.ok(p.route && p.route.topModule, `${p.ref} 缺少跳转路由`);
    assert.ok(!p.status.includes("线框"), `${p.ref} 状态仍含线框`);
  }

  const csv = fs.readFileSync(path.join(DOCS_DIR, "page-mapping-89.csv"), "utf8").trim().split(/\r?\n/);
  assert.equal(csv.length, 90, "CSV 应含 1 行表头 + 89 行页面");
});

test("AIEV-104: 全部 53 个扩展高保真页（52 原线框 + P04-02）与 4 个深化治理页均支持六态渲染无异常", () => {
  const win = loadRoadmapModule();
  const extMod = win.AI_EVAL_EXT_MODULE;
  const extPages = [
    "P03-UI-01","P03-UI-02","P03-UI-03","P03-UI-04","P03-UI-05","P03-UI-06",
    "P04-UI-02","P04-UI-03","P04-UI-04","P04-UI-06","P04-UI-07",
    "P05-UI-01","P05-UI-04","P05-UI-05",
    "P06-UI-02","P06-UI-04","P06-UI-06",
    "P08-UI-07",
    "P09-UI-01","P09-UI-02","P09-UI-03","P09-UI-04","P09-UI-05",
    "P10-UI-01","P10-UI-02","P10-UI-03","P10-UI-04","P10-UI-05","P10-UI-06",
    "P11-UI-01","P11-UI-02","P11-UI-03","P11-UI-04","P11-UI-05","P11-UI-06",
    "P12-UI-02","P12-UI-03","P12-UI-04","P12-UI-05","P12-UI-06",
    "P13-UI-01","P13-UI-02","P13-UI-03","P13-UI-05","P13-UI-06",
    "P14-UI-01","P14-UI-02","P14-UI-04","P14-UI-05","P14-UI-06",
    "P15-UI-01","P15-UI-02","P15-UI-04","P15-UI-05","P15-UI-07",
  ];
  const mockCtx = {
    state: {
      aiEnabled: true,
      tasks: [{ id: "TASK-2026-001", name: "测试任务", revision: "r1", tier: "formal", runStatus: "已完成", verdict: "通过", suiteId: "ST-OFFICE-PDF", snapshots: [{ id: "SNAP-1", verdictRuleVersion: "V1.4 §5.3", blockFailCount: 0, missingCount: 0, reasonCodes: [] }] }],
      caseSets: [{ id: "CS-1", status: "草稿", members: [] }],
      auditLogs: [],
    },
    role: { id: "eval_owner", name: "林工", title: "评测负责人" },
    isTaskRevoked: () => false,
  };
  const states = ["normal", "loading", "empty", "conflict", "denied", "dep_error"];
  for (const ref of extPages) {
    for (const st of states) {
      extMod.getState().uiStateByPage[ref] = st;
      const html = extMod.renderPage(ref, mockCtx);
      assert.ok(html.includes(ref), `${ref} [${st}] 未包含页面编号`);
      assert.ok(!html.includes("已挂载。"), `${ref} 命中了默认占位分支`);
      assert.ok(html.length > 200, `${ref} [${st}] 内容过短`);
    }
    extMod.getState().uiStateByPage[ref] = "normal";
  }
});

test("AIEV-104: P02 细化与 V1.4-R1 裁定约束（RUL-12/RUL-13、R-01~R-06）及 R2 互审修订一致无冲突", () => {
  const appSrc = fs.readFileSync(path.join(V14_DIR, "app.js"), "utf8");
  const rmSrc = fs.readFileSync(path.join(V14_DIR, "roadmap-data.js"), "utf8");
  const p02Doc = fs.readFileSync(path.join(DOCS_DIR, "02-P02对象接入与任务管理细化需求与交互规格.md"), "utf8");
  const decDoc = fs.readFileSync(path.join(DOCS_DIR, "05-未决项与待裁定清单.md"), "utf8");
  assert.ok(appSrc.includes("op011 POST /api/v1/record-imports"), "app.js 缺少 op011 统一回传契约");
  assert.ok(
    appSrc.includes("ERR_MISSING_OBJ_VER") &&
    appSrc.includes("ERR_MISSING_SCHEMA_VER") &&
    appSrc.includes("ERR_MISSING_MAPPING_VER") &&
    appSrc.includes("ERR_IDEM_CONFLICT") &&
    appSrc.includes("ERR_DIFF_PAYLOAD_409") &&
    appSrc.includes("ERR_SCOPE_403") &&
    appSrc.includes("ERR_DIGEST_422"),
    "app.js 缺少 op011 完整异常码（含三项独立缺版本拒收）"
  );
  assert.ok(appSrc.includes("hasVerifiedImportForTask") && appSrc.includes("isJudgeSuspendedForTask"), "app.js 缺少外部回传核验与裁判暂停联动门禁");
  assert.ok(appSrc.includes("getObjVersionBlockReason") && appSrc.includes("nextTaskId"), "app.js 缺少未固定/待重验版本阻断与单调任务号");
  assert.ok(appSrc.includes("DUPLICATE_REQ_CONFLICT") && appSrc.includes("FLOW_OWNERSHIP_MISMATCH") && appSrc.includes("SPECIAL_ACCEPTANCE_INCOMPLETE"), "app.js 缺少 R3 同源冲突/回传固定归属/专项闭环门禁");
  assert.ok(appSrc.includes("onCaseSetMembersMutated") && appSrc.includes("getSpecialAcceptanceGaps"), "app.js 缺少成员变更清签重算与专项验收校验");
  assert.ok(
    appSrc.includes("clearSpecialAcceptance") &&
    appSrc.includes("isSpecialCrossEnvValid") &&
    appSrc.includes("canLockHumanBatch") &&
    appSrc.includes("RE_EVAL_REQUIRED") &&
    appSrc.includes("PREVIEW_STALE") &&
    appSrc.includes("taskRootId") &&
    appSrc.includes("guardPlanOwner"),
    "app.js 缺少 R4 专项重置/打回重评锁禁/过期预览阻断/同根修订豁免/非评测负责人只读守卫"
  );
  assert.ok(appSrc.includes("TASK-2026-000") && appSrc.includes('verdictRuleVersion: "V1.3"'), "app.js 缺少 RUL-13 旧规则冻结不回算对照样本");
  assert.ok(rmSrc.includes("wrapPage: wrapSixState") && rmSrc.includes("dataset_coverage"), "roadmap-data.js 缺少统一六态封装或覆盖率 JSON");
  assert.ok(rmSrc.includes("TREND_OBJECTS") && rmSrc.includes('"90d"') && rmSrc.includes("CROSS_DOMAIN_WRITE_BLOCKED"), "roadmap-data.js 缺少 90d/多对象趋势或跨域写入阻断");
  assert.ok(!rmSrc.includes("SNAP-TASK-2026-003-r1"), "roadmap-data.js 趋势与引用不得再包含未发布任务 SNAP-TASK-2026-003-r1");
  assert.ok(rmSrc.includes("ext-p11-refresh-latest") && rmSrc.includes("attemptHistory") && rmSrc.includes("snapshotBindings") && rmSrc.includes("resolveSnapshotVerdictEnum"), "roadmap-data.js 缺少趋势实时刷新、快照评分映射或结构化结论解析");
  assert.ok(rmSrc.includes("TASK-2026-REG-W49") && !rmSrc.includes('id: "JOB-SCR-003", taskId: "TASK-2026-003"') && !rmSrc.includes('id: "DIAG-2026-003", title: "DOCX↔PDF 跨格式章节定位超时触发待复核", category: "评分", severity: "严重", taskId: "TASK-2026-003"'), "roadmap-data.js 中 W49 归档快照不得与未发布 TASK-2026-003 归属矛盾");
  assert.ok(
    appSrc.includes("findSpecialHumanBatch") &&
    appSrc.includes("nextHumanBatchKey") &&
    appSrc.includes("findHumanBatchByKeyOrId") &&
    appSrc.includes('batchKind: "special_double_blind"') &&
    appSrc.includes('batchKind: "independent"') &&
    appSrc.includes("membersSnapshot") &&
    appSrc.includes("qaSpotFlaggedDigest") &&
    appSrc.includes("isCaseSetQaSuspended") &&
    appSrc.includes("越权提交 op011 外部回传包") &&
    appSrc.includes("越权核验 op011 外部回传包") &&
    appSrc.includes("越权新建正式/专项任务") &&
    !appSrc.includes('caseCode: "MANUAL-IND-01",\n        title,'),
    "app.js 缺少 R5/R6 专项批次唯一键/独立批次隔离/抽检异常暂停新引用/创建权限统一守卫"
  );
  assert.ok(
    !rmSrc.includes("与未发布 TASK-2026-003 无关") &&
    !rmSrc.includes("未发布草稿 TASK-2026-003 仍剔除") &&
    rmSrc.includes("publishedNotSelectedTasks"),
    "roadmap-data.js 不得对 TASK-2026-003 硬编码未发布草稿文案，须按实时发布状态区分未发布与已发布未入选"
  );
  // User-facing six-state errors & Step 6 alerts must use plain business Chinese, not raw technical codes (龙海燕 2026-12-14)
  assert.ok(
    !appSrc.includes("reason_codes=${esc(reasonCodes") &&
    !appSrc.includes("BLOCKED：${esc(objVerBlockReason)}"),
    "app.js 第③/⑥步前端业务可见警示不得再直接显示 reason_codes 或 BLOCKED："
  );
  const winCheck = loadRoadmapModule();
  const extCheck = winCheck.AI_EVAL_EXT_MODULE;
  const ctxCheck = { state: { aiEnabled: true, tasks: [], caseSets: [], auditLogs: [] }, role: { id: "eval_owner", name: "林工", title: "评测负责人" }, isTaskRevoked: () => false };
  for (const st of ["conflict", "denied", "dep_error"]) {
    extCheck.getState().uiStateByPage["P03-UI-01"] = st;
    const html = extCheck.renderPage("P03-UI-01", ctxCheck).replace(/data-error-code="[^"]*"/g, "");
    assert.ok(!/PERMISSION_DENIED|CONFLICT_409|UPSTREAM_503|\b403\b|\b409\b|\b503\b|SHA256/.test(html), `P03-UI-01 六态 [${st}] 前端可见正文不应直接暴露技术错误码`);
  }
  extCheck.getState().uiStateByPage["P03-UI-01"] = "normal";
  extCheck.getState().uiStateByPage["P04-UI-02"] = "dep_error";
  const p04DepHtml = extCheck.renderPage("P04-UI-02", ctxCheck).replace(/data-error-code="[^"]*"/g, "");
  assert.ok(!/CAN 总线独立回读探针|\bUNKNOWN\b/.test(p04DepHtml), "P04-UI-02 依赖异常可见文案不应直接暴露技术探针或 UNKNOWN");
  extCheck.getState().uiStateByPage["P04-UI-02"] = "normal";
  assert.ok(
    appSrc.includes("getImportLedgerSelection") &&
    appSrc.includes("sanitizeDraftAssetRefs") &&
    appSrc.includes("displayRunStatus") &&
    appSrc.includes("displaySampleScore") &&
    appSrc.includes("displaySampleValidity") &&
    !appSrc.includes('"reason_codes: " + (snap.reasonCodes') &&
    rmSrc.includes("isRevokedTaskInState") &&
    rmSrc.includes("hasRestrictedTasksInObject"),
    "R7 缺少撤权统一过滤、克隆/修订前复检清空暂停引用或业务白话化/业务导出规范"
  );
  // P12-UI-05 private/unshared alert must use plain Chinese without exposing PRIVATE / 非共享成员
  extCheck.getState().p12PrivacyMode = "PRIVATE";
  const p12PrivHtml = extCheck.renderPage("P12-UI-05", {
    ...ctxCheck,
    role: { id: "reviewer2", name: "李工", title: "二评评审员" },
  }).replace(/data-error-code="[^"]*"/g, "");
  assert.ok(
    p12PrivHtml.includes("仅本人可见") &&
    p12PrivHtml.includes("联系创建人") &&
    !/\bPRIVATE\b|非共享成员/.test(p12PrivHtml),
    "P12-UI-05 私有访问拦截文案不应暴露 PRIVATE 或 非共享成员"
  );
  // P11-UI-05 / P11-UI-06 must hide revoked tasks and their snapshots/totals
  const revCtx = {
    state: {
      aiEnabled: true,
      tasks: [
        { id: "TASK-2026-001", objectId: "OBJ-OFFICE-01", tier: "formal", runStatus: "已完成", verdict: "暂不能判定", snapshots: [{ id: "SNAP-TASK-2026-001-r1", blockFailCount: 1, missingCount: 1, reasonCodes: [] }] },
        { id: "TASK-2026-003", objectId: "OBJ-OFFICE-01", tier: "formal", runStatus: "已完成", verdict: "通过", snapshots: [{ id: "SNAP-TASK-2026-003-r1", blockFailCount: 0, missingCount: 0, reasonCodes: [] }] },
      ],
      caseSets: [],
      auditLogs: [],
    },
    role: { id: "eval_owner", name: "林工", title: "评测负责人" },
    isTaskRevoked: (id) => id === "TASK-2026-001" || id === "TASK-2026-003",
  };
  extCheck.getState().p11TrendObject = "OBJ-OFFICE-01";
  extCheck.getState().p11TrendWindow = "90d";
  const p11RevChart = extCheck.renderPage("P11-UI-05", revCtx);
  const p11RevDetail = extCheck.renderPage("P11-UI-06", revCtx);
  assert.ok(
    !p11RevChart.includes("115/120") &&
    !p11RevChart.includes("12-M2") &&
    p11RevChart.includes("525 / 600") &&
    !p11RevDetail.includes("SNAP-TASK-2026-001-r1") &&
    !p11RevDetail.includes("SNAP-TASK-2026-003-r1") &&
    !p11RevDetail.includes("TASK-2026-001") &&
    !p11RevDetail.includes("TASK-2026-003") &&
    p11RevDetail.includes("可见范围"),
    "P11-UI-05/06 撤权后仍泄露受限任务的快照、成绩或编号"
  );
  // R8: Cross-page revocation filtering (P06/P09/P10/P11-03/P12-04/P14/P15-02), 004 sync/idempotency, zero UNKNOWN on P04-02/P05-01/P06-04
  assert.ok(
    appSrc.includes("isBatchTaskRevoked") &&
    appSrc.includes("openSupplementEvidence") &&
    rmSrc.includes("isSnapshotOfRevokedTask") &&
    rmSrc.includes("syncJobFromLinkedTask") &&
    rmSrc.includes("IDEMPOTENT_NOOP"),
    "R8 缺少跨页面撤权过滤守卫、004 补证重评同步或幂等重评逻辑"
  );
  const p06RevHtml = extCheck.renderPage("P06-UI-04", revCtx);
  const p10ListRevHtml = extCheck.renderPage("P10-UI-01", revCtx);
  const p10DetRevHtml = extCheck.renderPage("P10-UI-02", revCtx);
  assert.ok(
    !p06RevHtml.includes("JOB-SCR-001") &&
    !p06RevHtml.includes("TASK-2026-001") &&
    !p10ListRevHtml.includes("DIAG-2026-001") &&
    !p10ListRevHtml.includes("总布置评审签核时限") &&
    !p10DetRevHtml.includes("DIAG-2026-001") &&
    !p10DetRevHtml.includes("总布置评审签核时限") &&
    !p10DetRevHtml.includes("模型输出快照 #R2"),
    "R8 撤权 001 后 P06-UI-04 或 P10-UI-01/02 仍泄露受限作业或原始失败依据"
  );
  const p04NormalHtml = extCheck.renderPage("P04-UI-02", ctxCheck).replace(/data-error-code="[^"]*"/g, "");
  const p05NormalHtml = extCheck.renderPage("P05-UI-01", ctxCheck).replace(/data-error-code="[^"]*"/g, "");
  const p06NormalHtml = extCheck.renderPage("P06-UI-04", ctxCheck).replace(/data-error-code="[^"]*"/g, "");
  assert.ok(
    !/\bUNKNOWN\b/.test(p04NormalHtml) && p04NormalHtml.includes("尚未取得车辆回读结果，暂不能判定") &&
    !/\bUNKNOWN\b/.test(p05NormalHtml) && p05NormalHtml.includes("暂未取得重排分数") &&
    !/\bUNKNOWN\b|\bRESCORE\b/.test(p06NormalHtml) && p06NormalHtml.includes("仅看暂不能判定") && p06NormalHtml.includes("重新评分"),
    "R8 P04-02 / P05-01 / P06-04 前端可见文案不应再直接显示 UNKNOWN 或 RESCORE"
  );
  // R9: P09/P10 real authorized source validation, JOB-SCR-001 real snapshot rescore, P05 obs note sync
  assert.ok(
    appSrc.includes("rescoreTaskSnapshot") &&
    rmSrc.includes("getAuthorizedPublishedSnapshots") &&
    rmSrc.includes("getAuthorizedDiagSources") &&
    rmSrc.includes('syncKind: "auto_rescore"') &&
    rmSrc.includes("availNote:") &&
    rmSrc.includes("missingNote:"),
    "R9 缺少 P09/P10 授权快照来源校验、001 统一快照重评分或 P05 说明同步字段"
  );
  const p09LiHtml = extCheck.renderPage("P09-UI-01", { ...ctxCheck, role: { id: "reviewer2", name: "李工", title: "二评评审员" } });
  assert.ok(p09LiHtml.includes('id="ext-p09-new" disabled') && p09LiHtml.includes("无权新建对比实验"), "R9 P09-UI-01 非评测负责人应禁用新建对比实验");
  // R10: Stale open-form revocation guard, unified cross-entry role guards, real snapshot pairing & draft gating, manual vs auto provenance separation
  assert.ok(
    typeof extCheck.reconcileDrafts === "function" &&
    typeof extCheck.analyzeExperimentComparison === "function" &&
    rmSrc.includes("SOURCE_INVALIDATED") &&
    rmSrc.includes("DRAFT_EXPERIMENT_FORBIDDEN") &&
    rmSrc.includes("isManualSampleRecord") &&
    appSrc.includes("autoScoreAttempt") &&
    appSrc.includes("manualProvenance"),
    "R10 缺少表单失效清理守卫、实验真实配对/草稿拦截或自动/人工来源分离逻辑"
  );
  const liCtx = { ...ctxCheck, role: { id: "reviewer2", name: "李工", title: "二评评审员" } };
  const p0904LiHtml = extCheck.renderPage("P09-UI-04", liCtx);
  const p0303LiHtml = extCheck.renderPage("P03-UI-03", liCtx);
  const p1002LiHtml = extCheck.renderPage("P10-UI-02", liCtx);
  assert.ok(
    p0904LiHtml.includes('data-ext-to-diag="RAG-019"') && p0904LiHtml.includes("disabled") && p0904LiHtml.includes("无权发起 P10 问题诊断单") &&
    p0303LiHtml.includes('data-ext-to-diag="MS-02"') && p0303LiHtml.includes("disabled") && p0303LiHtml.includes("无权发起 P10 问题诊断单") &&
    p1002LiHtml.includes('id="ext-p10-recat" disabled') && p1002LiHtml.includes('id="ext-p10-save-cat"') && p1002LiHtml.includes("无权调整五类归因"),
    "R10 只读角色李工在 P09-UI-04 / P03-UI-03 / P10-UI-02 未统一禁用建单与改归因控件"
  );
  const draftAna = extCheck.analyzeExperimentComparison(
    { id: "EXP-DRAFT-TEST", name: "草稿测试", variable: "未声明比较变量（草稿）", baseSnap: "SNAP-TASK-2026-001-r1", candSnap: "SNAP-TASK-2026-004-r1", isDraft: true, status: "草稿", comparability: "草稿（未声明比较变量，未生成正式结论）" },
    {
      tasks: [
        { id: "TASK-2026-001", datasetId: "DS-OFFICE-PDF", caseSetId: "CS-OFFICE-01", executionMode: "平台执行＋人工执行混合", verdictRuleVersion: "V1.4 §5.3", snapshots: [{ id: "SNAP-TASK-2026-001-r1", verdict: "暂不能判定", samples: [{ id: "SMP-001", currScore: "通过", validity: "有效" }, { id: "CASE-OFF-002", currScore: "未执行（缺失）", validity: "待核查" }] }] },
        { id: "TASK-2026-004", datasetId: "DS-OFFICE-GEN", caseSetId: "CS-OFFICE-GEN-PUB", executionMode: "平台执行", verdictRuleVersion: "V1.4 §5.3", snapshots: [{ id: "SNAP-TASK-2026-004-r1", verdict: "暂不能判定", samples: [{ id: "OBS-004", currScore: "UNKNOWN", validity: "UNKNOWN" }, { id: "CHK-004", currScore: "通过", validity: "有效" }] }] },
      ],
    }
  );
  assert.ok(
    draftAna.pairedCount === 0 && draftAna.unpairedCount === 4 && draftAna.unknownCount === 2 &&
    draftAna.canTransferDiag === false && !draftAna.bannerText.includes("支持正式选型") &&
    !draftAna.rows.some((r) => r.id === "RAG-019") &&
    !draftAna.rows.some((r) => String(r.base).includes("UNKNOWN") || String(r.cand).includes("UNKNOWN")) &&
    draftAna.rows.some((r) => r.id === "OBS-004" && String(r.cand).includes("缺少独立证据，暂不能判定")),
    "R10/R11 实验草稿与 001 vs 004 应按实际快照配对、禁止正式结论与 RAG-019 转单，且 OBS-004 不得暴露 UNKNOWN"
  );
  // R11: B1 duplicate completion / frozen manifest guard, H1 clone/rev autoScoreAttempt reset, H2 no false parser drift, H3 DIAG-2026-001 calibration, H4 plain-Chinese OBS-004
  assert.ok(
    appSrc.includes("DUPLICATE_RUN_COMPLETION") &&
    appSrc.includes("LEGACY_ARCHIVE_READONLY") &&
    appSrc.includes("frozenSamplesManifest") &&
    appSrc.includes("cloned.autoScoreAttempt = 0") &&
    rmSrc.includes("formatSampleScoreForUi") &&
    rmSrc.includes("computeSnapshotPassRateLabel"),
    "R11 缺少防重复完成/冻结清单守卫、克隆修订计数清零或 P09 中文状态格式化逻辑"
  );
  const twinsAna = extCheck.analyzeExperimentComparison(
    { id: "EXP-TWINS-TEST", name: "同配置克隆对比", variable: "提示词版本", baseSnap: "SNAP-TASK-2026-005-r1", candSnap: "SNAP-TASK-2026-006-r1", isDraft: false, status: "已完成", comparability: "部分可比（归因受限）" },
    {
      tasks: [
        { id: "TASK-2026-005", datasetId: "DS-OFFICE-PDF", caseSetId: "CS-OFFICE-01", executionMode: "平台执行＋人工执行混合", verdictRuleVersion: "V1.4 §5.3", snapshots: [{ id: "SNAP-TASK-2026-005-r1", verdict: "暂不能判定", samples: [{ id: "SMP-NEW-01", currScore: "通过", validity: "有效" }, { id: "CASE-NEW-01", currScore: "通过", validity: "有效" }, { id: "CASE-OFF-002", currScore: "未执行（缺失）", validity: "待核查" }] }] },
        { id: "TASK-2026-006", datasetId: "DS-OFFICE-PDF", caseSetId: "CS-OFFICE-01", executionMode: "平台执行＋人工执行混合", verdictRuleVersion: "V1.4 §5.3", snapshots: [{ id: "SNAP-TASK-2026-006-r1", verdict: "暂不能判定", samples: [{ id: "SMP-NEW-01", currScore: "通过", validity: "有效" }, { id: "CASE-NEW-01", currScore: "通过", validity: "有效" }, { id: "CASE-OFF-002", currScore: "未执行（缺失）", validity: "待核查" }] }] },
      ],
    }
  );
  assert.ok(
    twinsAna.pairedCount === 3 && twinsAna.unpairedCount === 0 && twinsAna.unknownCount === 1 &&
    twinsAna.comparability === "部分可比（归因受限）" &&
    !twinsAna.scorerSummary.includes("解析器 v1.1") && !twinsAna.bannerText.includes("解析器 v1.1"),
    "R11 H2 同配置克隆对比仅有待人工项时不应虚构解析器 v1.1 → v1.3 漂移"
  );
  const diag001Preset = extCheck.getState().p10Issues.find((x) => x.id === "DIAG-2026-001");
  assert.ok(
    diag001Preset && diag001Preset.sampleId === "SMP-002" && diag001Preset.evidence.includes("模型输出快照 #R2"),
    "R11 H3 预置 DIAG-2026-001 应准确绑定 001-r1 失败样本 SMP-002 与真实证据"
  );
  // R12: B1 per-run independent evidence isolation & cancelled run termination, H3 CLU-01/RC-01 sync to SMP-002, H5 import-mode no fabricated rerun, H6 snapshot vs active-run gate separation
  const clu01Preset = extCheck.getState().p10MergeClusters.find((x) => x.id === "CLU-01");
  const rc01Preset = extCheck.getState().p10RegCandidates.find((x) => x.id === "RC-01");
  assert.ok(
    clu01Preset && clu01Preset.items.includes("SMP-002") && !clu01Preset.summary.includes("占位符") &&
    rc01Preset && rc01Preset.diagId === "DIAG-2026-001" && rc01Preset.sampleId === "SMP-002" &&
    rc01Preset.title.includes("安全红线例外") && !rc01Preset.title.includes("PPTX 模板占位符"),
    "R12 H3 P10 CLU-01 与 RC-01 应与校准后的 DIAG-2026-001 / SMP-002 完全一致且无残留 PPTX 占位符错题"
  );
  assert.ok(
    appSrc.includes("requiresIndependentReadback") &&
    appSrc.includes("CANCELLED_RUN_TERMINATED") &&
    appSrc.includes("NO_NEW_IMPORT_PACKAGE") &&
    appSrc.includes("IMPORT_MODE_NO_DIRECT_EXECUTION") &&
    appSrc.includes("findUnconsumedVerifiedImportForTask") &&
    appSrc.includes("getTaskActiveRunRestriction") &&
    rmSrc.includes("snapshot_gate_pass") &&
    rmSrc.includes("current_round_published") &&
    rmSrc.includes("release_restriction_code") &&
    rmSrc.includes("release_restriction_reason"),
    "R12 缺少跨运行独立证据隔离、取消核清终止原运行、外部已有记录防虚构运行或 P08 历史快照与本轮限制分离契约"
  );
  assert.ok(!rmSrc.includes("D-04 独立"), "roadmap-data.js 不应混淆 D-04 与 RUL-04");
  assert.ok(p02Doc.includes("RUL-12") && p02Doc.includes("RUL-13") && p02Doc.includes("不把 B2 批量多对象评测") && p02Doc.includes("跨环境联合验收"), "P02 规格文档缺少裁定、分期或专项验收约束");
  assert.ok(
    decDoc.includes("DEC-104-07") &&
    decDoc.includes("主稿 §2.1 L135、§2.2 L145") &&
    decDoc.includes("附册 3 §6.1.3 L181") &&
    decDoc.includes("D-06 / 企业统一登录") &&
    decDoc.includes("D-07 / AI Factory"),
    "05-未决项文档 DEC-104-07 引文或外部依赖 D-06/D-07 编号未对齐基线"
  );
  // R13/R14/R15/R16: B1/H5 separated source/recordId/note & target sample ownership checks, DEC-104-01 start-of-run + mid-run explore access snapshot
  assert.ok(
    appSrc.includes("validateEvidenceReceiptSubmission") &&
    appSrc.includes("findSampleOwnershipConflict") &&
    appSrc.includes("EVIDENCE_SAMPLE_CONFLICT") &&
    appSrc.includes("isServiceVersionToken") &&
    appSrc.includes("hasExactReceiptToken") &&
    appSrc.includes("isPlatformInternalToken") &&
    appSrc.includes("EVIDENCE_SOURCE_MISSING") &&
    appSrc.includes("EVIDENCE_INVALID_INTERNAL_ID") &&
    appSrc.includes("EVIDENCE_RECEIPT_RUN_CONFLICT") &&
    appSrc.includes("EVIDENCE_RECORD_ID_MISSING") &&
    appSrc.includes("EVIDENCE_RECEIPT_PACKAGE_CONFLICT") &&
    appSrc.includes("EVIDENCE_PACKAGE_CONFLICT") &&
    appSrc.includes("findSnapshotRecordById") &&
    appSrc.includes("captureExploreAccessState") &&
    appSrc.includes("exploreActiveRunStartAccess") &&
    appSrc.includes("exploreRunAccessSnapshot") &&
    appSrc.includes("step6-explore-midrun-change") &&
    appSrc.includes("getObjVersionAccessGap") &&
    appSrc.includes("buildSamplesFromImportPackage") &&
    appSrc.includes("findUnconsumedVerifiedImportsForTask") &&
    appSrc.includes("getImportPackageDisposition") &&
    appSrc.includes("importVerifyRecords") &&
    appSrc.includes("getRunBackendState") &&
    appSrc.includes("USER_PAUSED") &&
    !appSrc.includes("DEC-104-07 待裁定") &&
    rmSrc.includes("active_run_state") &&
    rmSrc.includes("wait_reason") &&
    rmSrc.includes("import_verify_id") &&
    p02Doc.includes("wait_reason=USER_PAUSED") &&
    p02Doc.includes("EVIDENCE_INVALID_INTERNAL_ID") &&
    p02Doc.includes("EVIDENCE_SAMPLE_CONFLICT") &&
    p02Doc.includes("exploreActiveRunStartAccess") &&
    p02Doc.includes("exploreRunAccessSnapshot") &&
    decDoc.includes("01a275b1-0565-714b-b6af-6970ea477f9e") &&
    decDoc.includes("已批准·方案 A"),
    "R13~R16 缺少目标条目归属校验、探索启动当时与运行期变化快照、内部标识排除或 AIEV-40 裁定同步"
  );
});
