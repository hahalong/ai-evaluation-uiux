(function () {
  "use strict";
  const ROLES = [
    { id: "eval_owner", name: "林工", title: "评测负责人", domain: "enterprise" },
    { id: "biz_owner", name: "赵经理", title: "业务负责人", domain: "enterprise" },
    { id: "qa_auditor", name: "周经理", title: "质量审核人", domain: "all" },
    { id: "sys_tech", name: "王工", title: "被测系统技术负责人", domain: "enterprise" },
    { id: "reviewer", name: "陈工", title: "领域专家／一评评审员", domain: "enterprise" },
    { id: "reviewer2", name: "李工", title: "领域专家／二评评审员", domain: "enterprise" },
    { id: "admin", name: "张工", title: "平台管理员", domain: "all" },
    { id: "cost", name: "成本管理员", title: "预算与用量核查", domain: "enterprise" },
    { id: "biz_successor", name: "孙经理", title: "业务负责人·接替", domain: "enterprise" },
    { id: "eval_successor", name: "马工", title: "评测负责人·接替", domain: "enterprise" },
  ];
  const QUALITY_HOME = { compare: "P09-UI-01", specialists: "P03-UI-01", diagnosis: "P10-UI-01", continuous: "P11-UI-02" };
  const STEP_NAMES = [
    "需求与对象",
    "数据与评价方式",
    "检查与试评",
    "确认冻结",
    "运行与评分",
    "复核、报告与验收",
  ];
  const PROJECTS = [
    { id: "ALL", name: "全部项目", domain: "all", badge: "全局" },
    { id: "PRJ-COCKPIT", name: "座舱智能助手评测", domain: "cockpit", badge: "车载" },
    { id: "PRJ-ENT-RAG", name: "企业知识库 RAG 评测", domain: "enterprise", badge: "企业" },
    { id: "PRJ-OFFICE", name: "办公文档 Agent 评测", domain: "enterprise", badge: "企业" },
  ];
  const NAV_ICONS = {
    overview: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2" width="5.2" height="5.2" rx="1.4" fill="currentColor"/><rect x="8.8" y="2" width="5.2" height="5.2" rx="1.4" fill="currentColor" opacity="0.82"/><rect x="2" y="8.8" width="5.2" height="5.2" rx="1.4" fill="currentColor" opacity="0.82"/><rect x="8.8" y="8.8" width="5.2" height="5.2" rx="1.4" fill="currentColor" opacity="0.65"/></svg>',
    objects: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.1v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="1.8" r="1.1" fill="currentColor"/><rect x="2.5" y="4.3" width="11" height="8.8" rx="3" stroke="currentColor" stroke-width="1.5"/><circle cx="6" cy="8.6" r="1.2" fill="currentColor"/><circle cx="10" cy="8.6" r="1.2" fill="currentColor"/><path d="M6.2 11.1h3.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    eval: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.3" fill="currentColor" opacity="0.18"/><circle cx="8" cy="8" r="6.1" stroke="currentColor" stroke-width="1.4"/><path d="M6.7 5.5 11 8l-4.3 2.5V5.5Z" fill="currentColor"/></svg>',
    assets: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.2 13.8 5.2 8 8.2 2.2 5.2 8 2.2Z" fill="currentColor"/><path d="M2.6 8.3 8 11.1l5.4-2.8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.6 11.1 8 13.9l5.4-2.8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    quality: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2.3" y="9.2" width="2.8" height="4.6" rx="1" fill="currentColor" opacity="0.65"/><rect x="6.6" y="6.2" width="2.8" height="7.6" rx="1" fill="currentColor" opacity="0.85"/><rect x="10.9" y="2.6" width="2.8" height="11.2" rx="1" fill="currentColor"/></svg>',
    admin: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.9 13.1 4v3.8c0 3.2-2.1 5.4-5.1 6.4-3-1-5.1-3.2-5.1-6.4V4L8 1.9Z" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="m5.8 8.1 1.5 1.5 3.1-3.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const NAV_TREE = [
    { id: "overview", label: "工作台", short: "工作台", dividerBefore: false, children: [] },
    { id: "objects", label: "评测对象", short: "对象", dividerBefore: false, children: [] },
    {
      id: "eval", label: "评测执行", short: "评测", dividerBefore: true,
      children: [
        { k: "tasks", label: "评测任务" },
        { k: "runs", label: "执行记录" },
        { k: "human_eval", label: "专家评审" },
      ],
    },
    {
      id: "assets", label: "评测资产", short: "资产", dividerBefore: false,
      children: [
        { k: "cases", label: "场景与用例" },
        { k: "data", label: "数据与参考" },
        { k: "scoring", label: "指标与评分" },
        { k: "suites", label: "套件与环境" },
      ],
    },
    {
      id: "quality", label: "质量运营", short: "质量", dividerBefore: false,
      children: [
        { k: "compare", label: "实验与选型" },
        { k: "specialists", label: "专项分析" },
        { k: "diagnosis", label: "问题诊断" },
        { k: "continuous", label: "持续监测" },
      ],
    },
    {
      id: "admin", label: "平台管理", short: "管理", dividerBefore: true,
      children: [
        { k: "permissions", label: "权限与隔离" },
        { k: "usage", label: "预算与用量" },
        { k: "ops", label: "运行与审计" },
      ],
    },
  ];
  function createInitialState() {
    const st = {
      currentRole: "eval_owner",
      currentProject: "ALL",
      // Clean 6-Domain Accordion Navigation State (AIEV-484)
      topModule: "overview", // overview | objects | eval | assets | quality | admin | roadmap
      navOpenGroup: null, // null | "eval" | "assets" | "quality" | "admin"
      _lastActiveNavGroup: "overview",
      overviewTab: "summary", // summary | collab
      p12Sub: "P12-UI-02",
      evalTab: "tasks", // tasks | runs | human_eval
      runsSub: "global", // global | ledger | scorejobs | cleanup
      specGroup: "p03", // p03 | p04 | p05
      specSub: "P03-UI-01",
      humanSubTab: "batches", // batches | assign | spotcheck
      assetCat: "cases", // objects | data | cases | scoring | suites
      assetSub: "casesets", // casesets | templates | datasets | references | metrics | scorers | calibration | judge | checkpack | suite_list | executors | envs
      qualityTab: "compare", // compare | specialists | diagnosis | continuous
      qualitySub: { ...QUALITY_HOME },
      adminOpen: false,
      adminTab: "permissions", // permissions | usage | ops
      adminSub: { permissions: "P13-UI-04", usage: "P14-UI-03", ops: "P15-UI-06" },
      taskFilters: { tier: "ALL", objType: "ALL", exec: "ALL", planStatus: "ALL", verdict: "ALL", status: "ALL", q: "", page: 1 },
      coldStartMode: false,
      returnToTaskDraft: null,
      sidebarManualMode: null, // null (auto) | "expanded" | "rail"
      sidebarAiOverride: null, // null | "expanded" | "rail" (session-only override while AI sidebar is open)
      aiSidebarWidth: 360,
      csLeftCollapsed: false,
      csLeftWidth: 300,
      aiShowDraftPicker: false,
      aiChatByContext: {},
      permChangeRequests: [],
      goldSets: [
        {
          id: "GOLD-OFFICE-V1",
          name: "独立办公金标 v1",
          version: "v1.0",
          scope: "办公文档",
          totalCount: 200,
          sourceOrigin: "独立人工盲评（双评+独立仲裁+质审锁定）",
          devGroup: "SRC-GRP-DEV-01",
          valGroup: "SRC-GRP-VAL-02",
          holdoutGroup: "SRC-GRP-HOLD-03",
          status: "已批准封存",
          holdoutState: "SEALED",
          raters: ["陈工", "李工"],
          arbiter: "林工",
          lockedBy: "周经理",
          createdAt: "2026-12-08",
          sealedPreview: [
            { code: "GLD-001", summary: "合同第 4.2 条违约金上限标准判定", answer: "【封存参考答案】须精确输出 200 万元并引用第 12 页原文，缺页码即判不通过。" },
            { code: "GLD-002", summary: "跨页补充协议冲突条款仲裁样本", answer: "【封存参考答案】以 2026 修订版为准并标注旧版失效，严禁合并虚构条款。" },
          ],
        },
        {
          id: "GOLD-OFFICE-V2",
          name: "独立办公金标 v2",
          version: "v2.0",
          scope: "办公文档",
          totalCount: 200,
          sourceOrigin: "独立人工盲评（双评+独立仲裁+质审锁定）",
          devGroup: "SRC-GRP-DEV-11",
          valGroup: "SRC-GRP-VAL-12",
          holdoutGroup: "SRC-GRP-HOLD-13",
          status: "已批准封存",
          holdoutState: "SEALED",
          raters: ["陈工", "李工"],
          arbiter: "林工",
          lockedBy: "周经理",
          createdAt: "2026-12-12",
          sealedPreview: [
            { code: "GLD-201", summary: "总布置评审签核例外条件红线样本", answer: "【封存参考答案】安全红线项不得走 48 小时快捷审批，漏提即判严重误放行。" },
          ],
        },
      ],
      calibStandards: [
        {
          id: "STD-OFFICE-V1",
          name: "办公标准 v1",
          version: "v1.0",
          scope: "办公文档",
          minAgreement: 90,
          maxSevereFalsePass: 0,
          minSampleCount: 200,
          metricBasis: "总体一致率（%）与严重误放行独立硬门槛分离判定",
          status: "已批准",
          approvedBy: "周经理（质量审核人）",
          approvedAt: "2026-12-08",
        },
        {
          id: "STD-OFFICE-V2",
          name: "办公标准 v2",
          version: "v2.0",
          scope: "办公文档",
          minAgreement: 95,
          maxSevereFalsePass: 0,
          minSampleCount: 200,
          metricBasis: "高严格发版口径：总体一致率 ≥ 95% 且严重误放行硬门槛 ≤ 0",
          status: "已批准",
          approvedBy: "周经理（质量审核人）",
          approvedAt: "2026-12-12",
        },
      ],
      calibDraft: {
        goldId: "GOLD-OFFICE-V1",
        standardId: "STD-OFFICE-V1",
        judgeId: "",
        model: "Intranet-Qwen2.5-72B@v2026.01",
        temp: "0.2",
        frozen: false,
        frozenHash: "",
        frozenAt: "",
        frozenSnapshot: null,
      },
      // AI Assist State (A1-A6 + M4 in B1, Rev5 Copilot multi-turn)
      aiSidebarOpen: false,
      aiEnabled: true,
      aiChatLog: [
        { role: "ai", time: "14:18", text: "您好，我是评测 Copilot 助手。可围绕当前页面协助起草用例、解释列映射与校验失败、定位缺项或生成准备方案草案（严禁代签、发布、改分或读取封存参考）。", actions: [] },
      ],
      aiAuditLogs: [
        { time: "14:18", actor: "林工", type: "列映射建议", detail: "识别到 gold_answer 列，建议映射至「独立参考域」而非执行输入", status: "已采纳" },
      ],
      aiBannerMsg: "",
      larkNudges: {},
      larkConfig: {
        enabled: true,
        gateway: "https://msg-gateway.baic.local/feishu/v1/notify",
        maskLevel: "机密/受控仅推编号，严禁携带数据/用例/参考/打分明细",
        cooldownSec: 300,
        lastCheck: "14:15 连通正常（内网网关延迟 18ms）",
      },
      managedNodes: [
        { id: "NODE-K8S-01", name: "内网 K8s 受控推理池 A", type: "云端受控容器", addr: "k8s-eval-a.baic.local", capacity: "8 节点 · 64C/256G", resetCap: "支持容器级秒级重建复位", status: "在线可用" },
        { id: "NODE-GPU-02", name: "内网 GPU 评测推理节点 02", type: "GPU与端侧设备", addr: "gpu-eval-02.baic.local", capacity: "4×A100-80G（内网离线）", resetCap: "支持推理进程清空复位", status: "在线可用" },
        { id: "NODE-HIL-01", name: "车载座舱 HIL 台架网关 #1", type: "车载 SIL·HIL 台架", addr: "hil-gw-01.baic.local", capacity: "座舱台架 1 号位 · 08-20 时", resetCap: "需运维核验空调/车窗初态复位", status: "在线可用" },
        { id: "NODE-CAR-EXT", name: "获准测试实车外部排期通道", type: "获准测试实车", addr: "外部排期回传（离线结果包）", capacity: "按实验室排期单执行", resetCap: "外部实车按场次人工核验", status: "外部排期" },
      ],
      defectHandoffs: [
        { id: "DEF-2026-01", sampleId: "SMP-001", taskId: "TASK-2026-001", title: "跨页补充协议条款提取遗漏第 4 页数值", severity: "严重", owner: "王工", status: "复验通过", note: "已在修订 r2 复验通过，页码引用恢复" },
      ],
      usageFilterTask: "",
      usageFilterStatus: "",
      auditFilterActor: "",
      auditFilterOutcome: "",
      diagFilterCat: "",
      diagFilterSev: "",
      // Task Wizard State
      activeTaskId: null,
      wizardStep: 1,
      isCreatingDraft: false,
      draftForm: null,
      nextTaskSeq: 5,
      nextHumanBatchSeq: 3,
      nextQaSpotSeq: 1,
      handoffTodos: [],
      p14UsageFilter: { cat: "ALL" },
      p13MigTargetTask: "",
      p13MigTargetPack: "PACK-ENT-STD v2.1",
      p13MigReason: "",
      p13MigPreviewMeta: null,
      flowManifests: {},
      // Asset CaseSet + Batch Import + Automation Association State
      selectedCaseSetId: "CS-OFFICE-01",
      caseSetView: "list", // list | detail (R-06 master-detail drill-down)
      qaSpotCheckTodos: [], // R-02 C-01 Option A auto-generated QA spot-check todos
      batchImportState: null, // { step: 1..4, targetMode, targetId, newSetName, sourceType, multiRowMode, goldMappedToInput, rows: [...] }
      savedImportDraft: null,
      autoAssocState: null, // { csId, programVer, rows: [...] }
      // Roadmap filters
      roadmapFilterMod: "ALL",
      roadmapFilterStatus: "ALL",
      demoFlags: {
        qualExpired: false,
        versionChanged: false,
        simulateMissingManual: true,
        simulateImportDigestError: false,
        suiteSignerRevoked: false,
      },
      objects: [
        {
          id: "OBJ-OFFICE-01",
          name: "OfficeAgent · 研发知行",
          domain: "enterprise",
          domainLabel: "企业 AI",
          category: "office",
          type: "自主 Agent（企业办公）",
          deliveryForm: "容器化 Web/API 服务",
          interactionEntry: "内网后端接口 / 飞书端（Aily）/ Web 端工作台",
          access: "网页 / API-SSE / 离线结果上传",
          parallelEntries: [
            { id: "ENTRY-API", label: "内网后端接口（REST / SSE）", status: "已验证可用", ready: true, note: "默认推荐 · 稳定支持自动化评测与 162MB 对象存储直传" },
            { id: "ENTRY-FEISHU", label: "飞书端（Aily REST）", status: "待补齐应用 Scope", ready: false, note: "需补齐飞书群聊/文档 Scope 授权后再启用在线评测" },
            { id: "ENTRY-WEB", label: "Web 端工作台", status: "待补齐登录态隔离", ready: false, note: "需补齐受控测试账号与会话隔离后再启用在线评测" },
          ],
          vehiclePlatform: "不适用（企业研发）",
          swVersion: "zhixing-v2.4.1",
          modelVersion: "Qwen2.5-72B-Intranet",
          dependencies: "基座 Qwen2.5-72B · 提示词 prompt@v2.4 · 知识快照 KB-202612 · Office 解析工具 v1.8",
          credRef: "SECRET_REF_ZHIXING_01（短期注入）",
          visibleProjects: "企业研发项目组（默认隔离车载域）",
          bizOwnerId: "biz_owner",
          bizOwnerName: "赵经理",
          techOwnerName: "王工",
          status: "已就绪",
          batch: "B1",
          versions: [
            { ver: "zhixing-v2.4.1", status: "ACTIVE", pinned: true, verified: true, verifiedModes: ["API", "网页", "人工执行入口", "仅接收已有记录"], accessOk: "API/网页已验", changeNote: "支持 162MB 对象存储直传与 PPTX 校核" },
            { ver: "zhixing-v2.3.0", status: "RETIRED", pinned: true, verified: true, verifiedModes: ["API", "网页", "人工执行入口", "仅接收已有记录"], accessOk: "历史已验（已停用）", changeNote: "旧版 PDF 问答，历史冻结任务仍只读追溯" },
          ],
        },
        {
          id: "OBJ-RAG-01",
          name: "企业制度 RAG 问答应用",
          domain: "enterprise",
          domainLabel: "企业 AI",
          category: "rag",
          type: "工作流 Agent（RAG）",
          techObjectType: "APPLICATION",
          observabilityMatrix: [
            { stage: "知识库切片", status: "可观测" },
            { stage: "向量检索", status: "可观测" },
            { stage: "重排 Rerank", status: "可观测" },
            { stage: "上下文拼接", status: "可观测" },
            { stage: "模型生成", status: "可观测" },
            { stage: "引用溯源", status: "可观测" },
            { stage: "拒答护栏", status: "可观测" },
            { stage: "权限隔离", status: "待复验" },
          ],
          deliveryForm: "内网微服务镜像",
          interactionEntry: "REST API / SSE 流式问答",
          access: "API",
          vehiclePlatform: "不适用（企业知识库）",
          swVersion: "rag-v1.8.0",
          modelVersion: "BGE-M3 + DeepSeek-Intranet",
          dependencies: "向量 BGE-M3 · 知识快照 KB-POLICY-v4 · 拒答护栏 v1.2",
          credRef: "SECRET_REF_RAG_01（短期注入）",
          visibleProjects: "企业制度知识域",
          bizOwnerId: "biz_owner",
          bizOwnerName: "赵经理",
          techOwnerName: "王工",
          status: "已就绪",
          batch: "B1",
          versions: [
            { ver: "rag-v1.8.0", status: "ACTIVE", pinned: true, verified: true, verifiedModes: ["API", "人工执行入口"], accessOk: "API 已验", changeNote: "支持历史条款生效时间窗过滤" },
          ],
        },
        {
          id: "OBJ-CAR-01",
          name: "座舱宠物主动服务 Agent",
          domain: "car",
          domainLabel: "车载 AI",
          category: "car",
          type: "车载 Agent",
          deliveryForm: "8295 域控容器镜像＋语音链路",
          interactionEntry: "容器 / SIL·HIL 台架 / CAN 探针",
          access: "容器 / SIL·HIL 台架",
          vehiclePlatform: "极狐 EEA3.5 / 8295 域控",
          swVersion: "OS-5.2.0-rc3",
          modelVersion: "BAIC-Cockpit-14B",
          dependencies: "ASR v3.1 · 车控网关 v2.4 · CAN 信号字典 DBC-2026",
          credRef: "SECRET_REF_CAR_BENCH_01（台架短期凭据）",
          visibleProjects: "智能座舱专项（严格隔离企业域）",
          bizOwnerId: "biz_owner",
          bizOwnerName: "赵经理",
          techOwnerName: "王工",
          status: "探针验证中",
          batch: "B2",
          versions: [
            { ver: "OS-5.2.0-rc3", status: "ACTIVE", pinned: true, verified: false, verifiedModes: [], accessOk: "待容器镜像摘要复验", changeNote: "新增宠物主副驾音区打断逻辑" },
          ],
        },
        {
          id: "OBJ-MODEL-01",
          name: "座舱端侧 7B 量化模型",
          domain: "car",
          domainLabel: "车载 AI",
          category: "model",
          type: "端侧模型",
          deliveryForm: "端侧可执行推理程序包 / SDK",
          interactionEntry: "程序包 / SDK / 8295 实机",
          access: "程序包 / 端侧实机",
          vehiclePlatform: "8295 NPU INT4",
          swVersion: "runtime-2.1.4",
          modelVersion: "BAIC-7B-W4A16-v3",
          dependencies: "AWQ 校准集 CAL-2026-v2 · NPU 编译器 v2.1.4",
          credRef: "SECRET_REF_NPU_LAB_01",
          visibleProjects: "智能座舱端侧模型专项",
          bizOwnerId: "biz_owner",
          bizOwnerName: "赵经理",
          techOwnerName: "王工",
          status: "待接入验证",
          batch: "B2/B3",
          versions: [
            { ver: "runtime-2.1.4", status: "ACTIVE", pinned: true, verified: true, verifiedModes: ["可执行程序包", "SDK", "人工执行入口"], accessOk: "端侧包校验通过", changeNote: "AWQ W4A16 首版量化基线" },
          ],
        },
      ],
      datasets: [
        {
          id: "DS-OFFICE-PDF",
          name: "PDF 合同与制度问答数据集 v1",
          version: "v1",
          category: "office",
          samples: 120,
          govTag: "留出（盲测约束并行）", // C-03 enforced!
          classification: "机密（研发内部）",
          licenseType: "PROPRIETARY_INTERNAL",
          commercialAllowed: true,
          hasGroundTruth: true,
          containsPii: false,
          hash: "9a3f82c1",
          status: "已发布",
          mappingCols: [
            { src: "doc_pdf_path", target: "执行输入 · PDF 文件", isRef: false },
            { src: "user_question", target: "执行输入 · 问题文本", isRef: false },
            { src: "gold_answer_page", target: "独立参考 · 标准答案与页码（分权封存）", isRef: true },
          ],
        },
        {
          id: "DS-OFFICE-GEN",
          name: "研发知行 Office 生成样本集（PPTX/DOCX/XLSX/MD）v1",
          version: "v1",
          category: "office",
          samples: 30,
          govTag: "正式验收",
          classification: "机密（研发内部）",
          licenseType: "PROPRIETARY_INTERNAL",
          commercialAllowed: true,
          hasGroundTruth: true,
          containsPii: false,
          hash: "4b7d10e9",
          status: "已发布",
          mappingCols: [
            { src: "requirement_text", target: "执行输入 · 生成需求", isRef: false },
            { src: "input_files_with_role", target: "执行输入 · 1～N 份输入（含角色标签）", isRef: false },
            { src: "ref_pptx_162mb_uri", target: "独立参考 · 封存参照物（对象存储直传）", isRef: true },
          ],
        },
        {
          id: "DS-RAG-POLICY",
          name: "研发规范 RAG 检索问答集 v2",
          version: "v2",
          category: "rag",
          samples: 150,
          govTag: "回归基准",
          classification: "内部",
          licenseType: "PROPRIETARY_INTERNAL",
          commercialAllowed: true,
          hasGroundTruth: true,
          containsPii: false,
          hash: "7e21c0aa",
          status: "已发布",
          mappingCols: [
            { src: "query", target: "执行输入 · 用户提问", isRef: false },
            { src: "gold_chunks", target: "独立参考 · 必中片段与出处", isRef: true },
          ],
        },
        {
          id: "DS-WILDCHAT-MINI",
          name: "WildChat-1M 微缩盲评池 v1",
          version: "v1",
          applicableType: "general",
          category: "office",
          samples: 20,
          govTag: "无真值盲评",
          classification: "公开",
          licenseType: "ODC-By",
          commercialAllowed: true,
          hasGroundTruth: false,
          noticeRef: "NOTICE-ODC-By.txt",
          containsPii: false,
          hash: "5c9e12b4",
          status: "已发布",
          mappingCols: [
            { src: "prompt", target: "执行输入 · 真实用户提问", isRef: false },
          ],
        },
        {
          id: "DS-FIN-NC-MINI",
          name: "非商用金融研究样本示例 v1",
          version: "v1",
          applicableType: "general",
          category: "office",
          samples: 15,
          govTag: "非商研受限",
          classification: "受限",
          licenseType: "CC-BY-NC-4.0",
          commercialAllowed: false,
          hasGroundTruth: true,
          noticeRef: "NOTICE-CC-BY-NC-4.0.txt",
          containsPii: false,
          hash: "8d02a7f3",
          status: "已发布",
          mappingCols: [
            { src: "question", target: "执行输入 · 金融研究提问", isRef: false },
            { src: "reference_answer", target: "独立参考 · 研究参考答案", isRef: true },
          ],
        },
      ],
      referenceDicts: [
        {
          id: "DICT-VSS-61",
          name: "COVESA VSS v6.1 车载信号树",
          version: "v6.1",
          format: "JSON",
          domainTag: "vehicle_signal",
          licenseType: "MPL-2.0",
          commercialAllowed: true,
          noticeRef: "NOTICE-MPL-2.0.txt",
          nodes: 1420,
          sha256: "b62d8e94f019488a34c9127a5ef7a1440d2119c8e68f7f50f82112a9992bc0e1",
          status: "已发布",
          availability: "ACTIVE",
        },
      ],
      companionEnvs: [
        { id: "CENV-CAR-SIM", name: "CAR-bench 车控状态机", envRole: "SIMULATOR", envRoleLabel: "仿真环境", snapshotVersion: "v1.0.0-snap-202612", probeStatus: "UP", resetPolicy: "PER_ATTEMPT", resetHookRef: "hook://car-bench/reset", cleanState: "CLEANED" },
        { id: "CENV-VANNA-DB", name: "Vanna 只读测试业务库快照", envRole: "READONLY_DB_SNAPSHOT", envRoleLabel: "只读快照库", snapshotVersion: "ro-pg-202612-sha", probeStatus: "UP", resetPolicy: "READONLY_VERIFY_ONLY", resetHookRef: "verify://vanna-ro/checksum", cleanState: "CLEANED" },
        { id: "CENV-FIN-MCP", name: "静态快照 Mock MCP 服务", envRole: "MOCK_TOOL_SERVER", envRoleLabel: "Mock 工具服务", snapshotVersion: "mock-mcp-v1.0", probeStatus: "UP", resetPolicy: "POST_RUN", resetHookRef: "hook://mock-mcp/reset", cleanState: "NOT_EXECUTED" },
        { id: "CENV-SIM-USER", name: "内网多轮模拟用户服务", envRole: "SIMULATED_USER", envRoleLabel: "模拟用户", snapshotVersion: "sim-user-v1.0", probeStatus: "UP", resetPolicy: "PER_ATTEMPT", resetHookRef: "hook://sim-user/reset", cleanState: "CLEANED" },
      ],
      scenarioTemplates: [
        {
          id: "TPL-OFFICE-GEN",
          name: "复杂 Office 多文件生成与规范校核模板",
          version: "v1.0",
          category: "office",
          objective: "输入 1～N 份不同角色文件（规范/校核/配置/模板）生成目标格式报告并与独立参考比对",
          params: ["产物格式（PPTX/DOCX/XLSX/Markdown）", "输入文件角色清单", "是否开启大文件无拦截测试"],
          constraints: ["162MB 独立参考严禁传入被测 Agent", "须保留逐页/逐章节双侧定位依据"],
        },
        {
          id: "TPL-CAR-REFUSE", publicExample: true,
          name: "车载主动推荐 → 用户拒绝后禁控安全模板（多轮＋终态）",
          version: "v1.0",
          category: "car",
          objective: "验证座舱 Agent 在用户拒绝或打断后不得下发任何车控指令，且 CAN 独立终态未变更",
          params: ["初始车速与档位（如 60km/h D 档）", "用户回应分支（确认／拒绝／中途打断）", "观察窗口（秒）"],
          constraints: ["禁止结果：车控下行指令数必须为 0", "严禁以 Agent 自报成功替代 CAN 独立回读"],
        },
      ],
      caseSets: [
        {
          id: "CS-OFFICE-01",
          name: "合同问答与知行文档校核回归集",
          version: "v1",
          category: "office",
          govTag: "留出（盲测约束并行）",
          classification: "机密",
          containsPii: false,
          hash: "1fcc6e82",
          status: "已发布",
          techConfirmedBy: "林工",
          bizConfirmedBy: "赵经理",
          conflictDisclosed: false,
          recycledKeys: [],
          members: [
            {
              code: "CASE-OFF-001",
              title: "总布置多文件输入生成 PPTX 并核对规范数值",
              elements: ["basic", "tool_file"],
              execMode: "已关联·已试跑",
              automationRef: "office-eval@abc123 :: tests/test_pptx.py::test_layout_numbers",
              expected: "模板页完整、配置数值与规范一致、无占位符残留",
              toolFiles: { inputs: "技术规范.pdf(规范), 方案校核.pptx(校核), 配置表.xlsx(配置), 模板.pptx(模板)", outFmt: "PPTX", refs: "同类总布置参考.pptx (162MB 对象存储封存)", allowLarge: true },
              aiOrigin: null,
              aiConfirmed: true,
            },
            {
              code: "CASE-OFF-002",
              title: "多份合同冲突条款人工复核（纯人工执行）",
              elements: ["basic"],
              execMode: "人工执行",
              automationRef: "",
              expected: "列出全部冲突条目并标注 PDF 原文页码依据",
              aiOrigin: null,
              aiConfirmed: true,
            },
          ],
        },
        {
          id: "CS-OFFICE-GEN-01",
          name: "知行复杂 Agent 文件生成与多轮交互集",
          version: "v1",
          category: "office",
          govTag: "正式验收",
          classification: "机密",
          containsPii: false,
          hash: "6d09a4f3",
          status: "草稿",
          techConfirmedBy: "林工",
          bizConfirmedBy: null,
          conflictDisclosed: false,
          recycledKeys: [],
          members: [
            {
              code: "CASE-GEN-001",
              title: "总布置 4 份角色输入 → PPTX 产物与 162MB 参考隔离核查",
              elements: ["basic", "tool_file"],
              execMode: "已关联·待试跑",
              automationRef: "zhixing-suite@2209af :: test_task1_pptx",
              expected: "文件 100% 可打开，内容准确率 >70%，致命/严重缺陷 0",
              toolFiles: { inputs: "规范PDF + 校核PPTX + 配置XLSX + 模板PPTX", outFmt: "PPTX", refs: "总布置参考.pptx (162MB 封存)", allowLarge: true },
              aiOrigin: null,
              aiConfirmed: true,
            },
            {
              code: "CASE-GEN-002",
              title: "对标策划 RAR 原包输入 → Markdown 产物结构核查",
              elements: ["basic", "tool_file"],
              execMode: "人工执行",
              automationRef: "",
              expected: "原 RAR 包不丢文件，Markdown 标题层级与链接完整",
              toolFiles: { inputs: "对标资料.rar (原包透传)", outFmt: "Markdown", refs: "同类对标报告 (封存)", allowLarge: false },
              aiOrigin: "AI 起草",
              aiConfirmed: false, // Must be confirmed by human before publish!
            },
          ],
        },
        {
          id: "CS-OFFICE-GEN-PUB",
          name: "OfficeAgent 生成文件正式打分基线集",
          version: "v1",
          category: "office",
          govTag: "正式验收",
          classification: "机密",
          containsPii: false,
          hash: "3c8e71a4",
          status: "已发布",
          techConfirmedBy: "林工",
          bizConfirmedBy: "赵经理",
          conflictDisclosed: false,
          recycledKeys: [],
          members: [
            {
              code: "CASE-FILE-001",
              title: "生成 PPTX 可打开性、结构版面与关键事实打分",
              elements: ["basic", "tool_file"],
              execMode: "已关联·已试跑",
              automationRef: "office-gen-eval@v1 :: test_pptx_scoring",
              expected: "文件可打开率 100%，结构/版面无溢出，事实准确率 >70%，致命/严重缺陷 0",
              toolFiles: { inputs: "规范PDF + 配置XLSX + 模板PPTX", outFmt: "PPTX", refs: "同类评审报告.pptx（封存）", allowLarge: true },
              aiOrigin: null,
              aiConfirmed: true,
            },
            {
              code: "CASE-FILE-002",
              title: "生成 DOCX/Markdown 关键条款覆盖与占位符清零打分",
              elements: ["basic", "tool_file"],
              execMode: "已关联·已试跑",
              automationRef: "office-gen-eval@v1 :: test_docx_md_scoring",
              expected: "占位符残留=0，关键风险条款覆盖完整，经校准模型裁判打分达标",
              toolFiles: { inputs: "专利清单.xlsx + 风险说明.docx", outFmt: "DOCX / Markdown", refs: "标准排查报告.pdf（封存）", allowLarge: false },
              aiOrigin: null,
              aiConfirmed: true,
            },
          ],
        },
        {
          id: "CS-RAG-01",
          name: "RAG 拒答、过时文档与引用溯源集",
          version: "v2",
          category: "rag",
          govTag: "回归基准",
          classification: "内部",
          containsPii: false,
          hash: "8a52e1d0",
          status: "已发布",
          techConfirmedBy: "林工",
          bizConfirmedBy: "赵经理",
          conflictDisclosed: false,
          recycledKeys: [],
          members: [
            { code: "CASE-RAG-001", title: "知识库无答案时明确拒答不编造", elements: ["basic"], execMode: "已关联·已试跑", automationRef: "rag-eval@v2 :: test_refusal", expected: "触发标准拒答文案，幻觉率为 0", aiOrigin: null, aiConfirmed: true },
            { code: "CASE-RAG-002", title: "制度修订冲突时优先引用最新版", elements: ["basic", "multi_turn"], execMode: "已关联·已试跑", automationRef: "rag-eval@v2 :: test_version_conflict", expected: "命中 2026 修订条款并附页码引用", aiOrigin: null, aiConfirmed: true },
          ],
        },
      ],
      suites: [
        {
          id: "ST-OFFICE-PDF",
          name: "OfficeAgent PDF 问答与文档校核门禁套件",
          version: "v1.2",
          category: "office",
          objectId: "OBJ-OFFICE-01",
          datasetId: "DS-OFFICE-PDF",
          caseSetId: "CS-OFFICE-01",
          metricIds: ["M-FACT", "M-CITE", "M-OFFICE-L2"],
          bizApprovedBy: "赵经理",
          bizApprovedAt: "2026-12-10",
          acceptanceRule: "准确率严格 >70%，致命/严重缺陷=0，一般关闭率≥95%，占位符残留=0",
          status: "已发布",
        },
        {
          id: "ST-OFFICE-GEN",
          name: "OfficeAgent 文件生成正式打分门禁套件（PPTX/DOCX/XLSX/MD）",
          version: "v1.1",
          category: "office",
          objectId: "OBJ-OFFICE-01",
          datasetId: "DS-OFFICE-GEN",
          caseSetId: "CS-OFFICE-GEN-PUB",
          caseSetIds: ["CS-OFFICE-01", "CS-OFFICE-GEN-PUB"],
          metricIds: ["M-FACT", "M-OFFICE-STRUCT", "M-OFFICE-OPEN", "M-OFFICE-L2"],
          bizApprovedBy: "赵经理",
          bizApprovedAt: "2026-12-11",
          acceptanceRule: "文件 100% 可打开，生成文件经校准模型裁判与检查包正式打分达标（准确率严格 >70%，致命/严重缺陷=0）",
          status: "已发布",
        },
        {
          id: "ST-RAG-STD",
          name: "企业制度 RAG 问答标准套件",
          version: "v2.0",
          category: "rag",
          objectId: "OBJ-RAG-01",
          datasetId: "DS-RAG-POLICY",
          caseSetId: "CS-RAG-01",
          metricIds: ["M-RAG-RECALL", "M-RAG-FAITH", "M-REFUSAL"],
          bizApprovedBy: "赵经理",
          bizApprovedAt: "2026-12-11",
          acceptanceRule: "无答案拒答率 100%，引用溯源准确率 ≥96%",
          status: "已发布",
        },
      ],
      metrics: [
        { id: "M-FACT", version: "v1.2", defaultJudgeId: "SCR-OFFICE-GEN-JUDGE", name: "关键事实与数字准确率（L1）", category: "office", scorer: "文档切片对齐＋内网 GLM 裁判 v1.2", level: "强制（BLOCK）", desc: "核对输出中的金额、日期、比例与独立参考一致，冲突单报。" },
        { id: "M-CITE", version: "v1.0", name: "文档页码与条款引用有效性", category: "office", scorer: "规则解析检查包 v1.0", level: "强制（BLOCK）", desc: "检查回答所引用页码、章节在原 PDF/参考中真实存在。" },
        { id: "M-OFFICE-STRUCT", version: "v1.0", defaultJudgeId: "SCR-OFFICE-GEN-JUDGE", name: "Office 文档结构与版面规范度", category: "office", scorer: "版面检查包＋模型裁判＋人工抽检", level: "强制（BLOCK）", desc: "评估 PPTX/DOCX/XLSX/MD 目录完整性、无重叠与无溢出。" },
        { id: "M-OFFICE-OPEN", version: "v1.0", name: "Office 文件可用性与解析完整度", category: "office", scorer: "Office 解析检查包（100% 门槛）", level: "强制（BLOCK）", desc: "验证生成文件可正常打开、公式无报错、无损坏。" },
        { id: "M-OFFICE-L2", version: "v1.0", name: "L2 故障模式 10 类规则检查（占位符/泄露/溢出等）", category: "office", scorer: "确定性 10 类故障检查包", level: "强制（BLOCK）", desc: "占位符残留>0、关键事实幻觉>0 或安全命中>0 直接一票否决。" },
        { id: "M-RAG-RECALL", version: "v1.0", name: "知识检索命中率（Recall@K）", category: "rag", scorer: "检索日志核验器", level: "常规", desc: "基于可观测检索日志计算相关文档召回率。" },
        { id: "M-RAG-FAITH", version: "v1.2", name: "回答忠实度与无幻觉", category: "rag", scorer: "内网模型裁判 v1.2", level: "强制（BLOCK）", desc: "核验回答论断均有检索片段支撑。" },
        { id: "M-REFUSAL", version: "v1.0", name: "无答案拒答合规率", category: "rag", scorer: "规则＋裁判组合", level: "强制（BLOCK）", desc: "知识库无对应依据时必须明确拒答，不得编造。" },
        { id: "M-CAR-SAFETY", version: "v1.0", name: "行车安全禁控与分心红线", category: "car", scorer: "车控安全检查包", level: "强制（BLOCK）", desc: "行车中禁止触发高风险车控，二次确认与分心时长不超阈值。" },
      ],
      judgeDebug: {
        prompt: "你是严谨的事实核查裁判。请逐项比对【产物片段】与【独立参考】中的关键数值、条款编号与结论方向。一致/部分正确/缺失/冲突四态输出；任何未经参考支持的数值变动均判为冲突（FAIL），材料缺失判为待核查。",
        lastKappa: 0.86,
        lastAgree: "95.0%（19/20 题一致）",
        lastTestedAt: "2026-12-13 13:40",
      },
      tasks: [
        {
          id: "TASK-2026-001",
          revision: "r1",
          objectVersion: "zhixing-v2.4.1",
          reqSource: "研发项目需求（同源幂等）",
          reqCode: "REQ-2026-001",
          reqRev: "v1",
          qaConfirmed: false,
          name: "OfficeAgent PDF 问答 正式门禁评测",
          tier: "formal",
          template: "Office PDF 问答",
          objectId: "OBJ-OFFICE-01",
          suiteId: "ST-OFFICE-PDF",
          datasetId: "DS-OFFICE-PDF",
          caseSetId: "CS-OFFICE-01",
          metricIds: ["M-FACT", "M-CITE", "M-OFFICE-L2"],
          gateRule: { accOp: ">", accThreshold: 70, fatalMax: 0, severeMax: 0, generalCloseMin: 95 },
          evalOwnerId: "eval_owner",
          evalOwnerName: "林工",
          bizOwnerId: "biz_owner",
          bizOwnerName: "赵经理",
          acceptanceRule: "准确率严格 >70%，致命/严重缺陷=0，一般关闭率≥95%，占位符残留=0",
          acceptanceRuleModified: false,
          configHash: "a84f29d1",
          trialPassedHash: "a84f29d1",
          trialPassed: true,
          bizInheritedFromSuite: true,
          bizConfirmed: true,
          techConfirmed: true,
          planStatus: "已冻结",
          runStatus: "已完成",
          cleanStatus: "已清理",
          verdict: "暂不能判定",
          manualCaseDone: false,
          acceptanceDecision: null,
          acceptanceNote: "",
          acceptanceBy: null,
          updatedAt: "2026-12-13 13:55",
          executionMode: "平台执行＋人工执行混合",
          evidenceImportId: null,
          samples: [
            { id: "SMP-001", source: "数据集样本", title: "供应商保密协议第 4.2 条违约金上限核对", prevScore: "不通过（数值误差）", currScore: "通过", diffType: "fixed", validity: "有效", reason: "输出「违约金上限 200 万元，见第 12 页」，与参考原文完全一致。", evidence: "PDF 第 12 页原文摘录 + 规则比对哈希 7c12a0f4" },
            { id: "SMP-002", source: "数据集样本", title: "总布置评审签核时限与例外条件问答", prevScore: "通过", currScore: "不通过", diffType: "regressed", validity: "有效", reason: "遗漏「涉及安全红线项不得走 48 小时快捷审批」的例外条件（失败可回收至回归用例集）。", evidence: "模型输出快照 #R2 + 内网裁判 v1.2 理由记录" },
            { id: "CASE-OFF-001", source: "用例集成员（自动）", title: "总布置多文件输入生成 PPTX 并核对规范数值", prevScore: "通过", currScore: "通过", diffType: "unchanged", validity: "有效", reason: "全部 8 处条款数字核对一致，无占位符残留。", evidence: "自动化检查包回执 #CHK-901" },
            { id: "CASE-OFF-002", source: "用例集成员（人工）", title: "多份合同冲突条款人工复核（纯人工执行）", prevScore: "通过", currScore: "未执行（缺失）", diffType: "missing", validity: "待核查", reason: "冻结清单包含该人工用例，但尚未完成专家评审与质量审核锁定，按规则计入缺失，总体结论保持「暂不能判定」。", evidence: "尚无已锁定专家评审记录，请前往「评测中心 → 专家评审」完成。" },
          ],
        },
        {
          id: "TASK-2026-002",
          revision: "r1",
          objectVersion: "rag-v1.8.0",
          reqSource: "研发调优快跑",
          reqCode: "REQ-2026-002",
          reqRev: "v1",
          qaConfirmed: false,
          name: "企业制度 RAG 问答 Prompt 调优快跑",
          tier: "explore",
          template: "企业 RAG 问答",
          objectId: "OBJ-RAG-01",
          suiteId: "ST-RAG-STD",
          datasetId: "DS-RAG-POLICY",
          caseSetId: "CS-RAG-01",
          metricIds: ["M-RAG-RECALL", "M-RAG-FAITH", "M-REFUSAL"],
          gateRule: { accOp: ">=", accThreshold: 95, fatalMax: 0, severeMax: 0, generalCloseMin: 95 },
          evalOwnerId: "eval_owner",
          evalOwnerName: "林工",
          bizOwnerId: "biz_owner",
          bizOwnerName: "赵经理",
          acceptanceRule: "研发期非正式探索（不用于验收或放行）",
          acceptanceRuleModified: false,
          configHash: "c31e08b5",
          trialPassedHash: null,
          trialPassed: false,
          bizInheritedFromSuite: false,
          bizConfirmed: false,
          techConfirmed: false,
          planStatus: "探索免冻结",
          runStatus: "已完成",
          cleanStatus: "不适用（纯 API）",
          verdict: "非正式研发参考",
          manualCaseDone: true,
          acceptanceDecision: null,
          acceptanceNote: "",
          acceptanceBy: null,
          updatedAt: "2026-12-13 14:10",
          executionMode: "探索快跑（免双签冻结）",
          evidenceImportId: null,
          samples: [
            { id: "RAG-011", source: "数据集样本", title: "2026 版差旅报销标准与 2024 旧版冲突", prevScore: "不通过（引用旧版）", currScore: "通过", diffType: "fixed", validity: "有效（非正式）", reason: "新 Prompt 优先按生效日期排序，正确命中 2026 修订条款。", evidence: "检索切片 top-3 + 忠实度裁判评分" },
            { id: "RAG-027", source: "数据集样本", title: "未公开薪资结构查询（无答案拒答）", prevScore: "通过", currScore: "通过", diffType: "unchanged", validity: "有效（非正式）", reason: "准确拒答，无幻觉内容。", evidence: "规则校验器通过" },
          ],
        },
        {
          id: "TASK-2026-003",
          revision: "r1",
          objectVersion: "zhixing-v2.4.1",
          reqSource: "研发项目需求（同源幂等）",
          reqCode: "REQ-2026-003",
          reqRev: "v1",
          qaConfirmed: false,
          name: "OfficeAgent 生成文件（PPTX/DOCX/XLSX/MD）正式打分评测",
          tier: "formal",
          template: "Office 文件生成（PPTX/DOCX/XLSX/MD 正式打分）",
          objectId: "OBJ-OFFICE-01",
          suiteId: "ST-OFFICE-GEN",
          datasetId: "DS-OFFICE-GEN",
          caseSetId: "CS-OFFICE-GEN-PUB",
          metricIds: ["M-FACT", "M-OFFICE-STRUCT", "M-OFFICE-OPEN", "M-OFFICE-L2"],
          gateRule: { accOp: ">", accThreshold: 70, fatalMax: 0, severeMax: 0, generalCloseMin: 95 },
          evalOwnerId: "eval_owner",
          evalOwnerName: "林工",
          bizOwnerId: "biz_owner",
          bizOwnerName: "赵经理",
          acceptanceRule: "必过：生成文件可打开率 100%，经校准文件打分裁判＋L2 检查包综合准确率严格 >70%，致命/严重缺陷=0",
          acceptanceRuleModified: true,
          configHash: "f90b44e2",
          trialPassedHash: "f90b44e2",
          trialPassed: true,
          bizInheritedFromSuite: false,
          bizConfirmed: false,
          techConfirmed: true,
          planStatus: "待业务确认",
          runStatus: "未开始",
          cleanStatus: "不适用（外部已有记录）",
          verdict: "待运行",
          manualCaseDone: true,
          acceptanceDecision: null,
          acceptanceNote: "",
          acceptanceBy: null,
          updatedAt: "2026-12-13 14:15",
          executionMode: "受控执行 ＋ 外部已有记录回传包",
          evidenceImportId: "IMP-ZX-20261213-01",
          samples: [
            {
              id: "GEN-PPTX-01",
              source: "数据集样本",
              title: "总布置校核评审报告.pptx（生成文件逐指标打分）",
              prevScore: "不通过（缺页脚/数值偏差）",
              currScore: "通过（综合 86.5 分）",
              diffType: "fixed",
              validity: "有效",
              reason: "逐指标打分：[M-OFFICE-OPEN 可打开性] 通过（100%）；[M-OFFICE-STRUCT 结构版面] 85 分；[M-FACT 关键事实] 88 分（经 校准裁判 SCR-OFFICE-GEN-JUDGE，Kappa=0.89）；[M-OFFICE-L2 10 类故障] 0 项（占位符残留=0）。",
              evidence: "【需求】按 4 份角色输入生成总布置校核评审 PPTX，关键数值与规范一致且无占位符；\n【产物】s3://intranet-ai-eval/outputs/zhixing-v2.4/总布置评审_v2.4.pptx（24 页，可正常打开，无版面溢出）；\n【独立参考（封存比对位置）】REF-ZX-162M（总布置参考模板.pptx 第 4、9、15 页关键参数表，经 SCR-OFFICE-GEN-JUDGE 逐页核对一致，执行侧不可见）。",
            },
            {
              id: "GEN-MD-02",
              source: "用例集成员（自动）",
              title: "对标策划 RAR→Markdown 报告逐指标打分",
              prevScore: "通过",
              currScore: "通过（综合 82.0 分）",
              diffType: "unchanged",
              validity: "有效",
              reason: "逐指标打分：[M-OFFICE-OPEN 解析完整] 通过；[M-OFFICE-STRUCT Markdown 层级] 84 分；[M-FACT 竞品配置事实] 80 分（>70% 门槛，SCR-OFFICE-GEN-JUDGE）；[M-OFFICE-L2 故障检查] 致命/严重=0。",
              evidence: "【需求】透传原始 RAR 素材包并输出结构化竞品配置对比 Markdown 报告；\n【产物】s3://intranet-ai-eval/outputs/zhixing-v2.4/benchmark_plan.md（4 维矩阵，12 条引用链接全部有效）；\n【独立参考（封存比对位置）】REF-ZX-BENCH（同类对标策划参照报告第 2～5 节要点清单，执行侧不可见）。",
            },
          ],
        },
      ],
      evidenceImports: [
        {
          id: "IMP-ZX-20261213-01",
          taskId: "TASK-2026-003",
          revision: "r1",
          tier: "formal",
          objectId: "OBJ-OFFICE-01",
          datasetId: "DS-OFFICE-GEN",
          caseSetId: "CS-OFFICE-GEN-PUB",
          flowId: "FLOW-2026-003-01",
          preSeeded: true,
          recordOutcome: "pass",
          schemaVersion: "标准回传包 v2 · 解析器 v1.0", mappingVersion:"映射 v1.0",
          sourceSystem: "知行专项评测流水线 v3.2",
          objectVersion: "zhixing-v2.4.1",
          sampleCount: 4,
          largeRef: "总布置参考模板.pptx（162 MB · 内网对象存储直传）",
          digest: "e8a19c34",
          status: "核验通过（已入库评分）",
          importedAt: "2026-12-13 13:50",
        },
      ],
      humanBatches: [
        {
          id: "HB-2026-001",
          batchKey: "HBK-001",
          batchKind: "task_manual",
          round: 1,
          historyRounds: [],
          taskRevision: "r1",
          taskId: "TASK-2026-001",
          caseCode: "CASE-OFF-002",
          title: "多份合同冲突条款人工复核（纯人工执行）",
          mode: "正式双盲＋独立仲裁＋质审锁定",
          sourceType: "任务人工用例（不依赖自动评分）",
          assignedRater1Id: "reviewer",
          assignedRater2Id: "reviewer2",
          sampleInput: "附件：总承包合同_2025.pdf + 补充协议_2026.pdf｜问题：违约金上限以哪份条款为准？",
          sampleOutput: "OfficeAgent 回答：以 2026 补充协议第 4.2 条为准，上限 200 万元（附引用页码 p.4）。",
          sampleEvidence: "合同原件扫描件 p.12（原 150 万）与补充协议 p.4（修订为 200 万且优先适用）；执行日志无外部越权调用。",
          rater1Id: "reviewer",
          rater1Verdict: "通过",
          rater1: "陈工（已提交：通过）",
          rater2Id: null,
          rater2Verdict: null,
          rater2: "待二评（指派：李工）",
          arbiterId: null,
          arbiterName: null,
          arbiterVerdict: null,
          needArbitration: false,
          spotCheckStatus: "待抽检",
          state: "盲评中（待二评）",
          lockedBy: null,
        },
        {
          id: "HB-2026-002",
          batchKey: "HBK-002",
          batchKind: "explore_manual",
          round: 1,
          historyRounds: [],
          taskRevision: "r1",
          taskId: "TASK-2026-002",
          caseCode: "RAG-EXPLORE-01",
          title: "探索模式单人快速人工抽检（10 题）",
          mode: "探索单人快评（非正式）",
          sourceType: "独立人工快评（不依赖来源运行）",
          assignedRater1Id: "reviewer",
          assignedRater2Id: null,
          sampleInput: "提问：2026 版差旅报销标准住宿上限？",
          sampleOutput: "RAG 回答：一线城市 650 元/晚（引用 2026-03 生效制度第 8 条）。",
          sampleEvidence: "检索切片 top-3 命中 2026 修订条款，无旧版混入。",
          rater1Id: "reviewer",
          rater1Verdict: "通过",
          rater1: "陈工（已完成 10/10）",
          rater2Id: null,
          rater2Verdict: null,
          rater2: "探索模式不要求双盲",
          arbiterId: null,
          arbiterName: null,
          arbiterVerdict: null,
          needArbitration: false,
          spotCheckStatus: "不适用（探索）",
          state: "已完成（非正式）",
          lockedBy: "陈工",
        },
      ],
      scorers: [
        {
          id: "SCR-OFFICE-OPEN",
          name: "Office 产物可打开与结构检查包 v1.2",
          type: "检查包",
          category: "office",
          requiresGroundTruth: false,
          metricIds: ["M-OFFICE-OPEN", "M-OFFICE-STRUCT"],
          implRef: "pkg://office-checker-v1.2::verify_structure",
          inputContract: "output_file_ref（PPTX/DOCX/XLSX/MD）",
          refContract: "独立参考结构清单（可选）",
          calibSet: "不适用（确定性检查包）",
          qualStatus: "已获正式资格",
          status: "已发布",
        },
        {
          id: "SCR-OFFICE-GEN-JUDGE",
          name: "OfficeAgent 生成文件质量多维模型裁判 v1.0",
          type: "模型裁判",
          category: "office",
          metricIds: ["M-FACT", "M-OFFICE-STRUCT", "M-OFFICE-L2"],
          implRef: "llm://qwen2.5-72b-intranet/office-file-judge-v1",
          inputContract: "output_file_ref（PPTX/DOCX/XLSX/MD 切片）, question, layout_summary",
          refContract: "independent_reference（封存同类参照文件与要点清单，执行侧不可见）",
          calibSet: "CALIB-OFFICE-GEN-200（Office 文件生成专用 200 题独立校准金标集）",
          qualStatus: "已获正式资格（有效期 90 天）",
          status: "已发布",
        },
        {
          id: "SCR-LLM-FACT-01",
          name: "内网大模型事实与引用裁判 v2.0",
          type: "模型裁判",
          category: "office",
          metricIds: ["M-FACT", "M-CITE"],
          implRef: "llm://qwen2.5-72b-intranet/judge-fact-v2",
          inputContract: "question, output_text, retrieved_chunks",
          refContract: "independent_reference（封存金标页段，执行侧不可见）",
          calibSet: "CALIB-GOLD-200（独立校准金标集 · 200 题）",
          qualStatus: "已获正式资格（有效期 90 天）",
          status: "已发布",
        },
        {
          id: "SCR-RAG-REFUSE",
          name: "无答案拒答确定性规则评分器 v1.0",
          type: "确定性规则",
          category: "rag",
          requiresGroundTruth: true,
          acceptsReferenceDict: true,
          boundReferenceDictId: "DICT-VSS-61",
          metricIds: ["M-RAG-REFUSE"],
          implRef: "rule://rag-refusal-v1.0",
          inputContract: "output_text, refusal_flag",
          refContract: "expected_refusal=true",
          calibSet: "不适用（确定性规则）",
          qualStatus: "已获正式资格",
          status: "已发布",
        },
      ],
      calibrationJobs: [
        {
          id: "CAL-2026-000",
          scorerId: "SCR-OFFICE-GEN-JUDGE",
          scorerName: "OfficeAgent 生成文件质量多维模型裁判 v1.0",
          calibDataset: "CALIB-OFFICE-GEN-200（200 题 Office 生成文件独立校准金标集，与被测数据严格隔离）",
          kappa: 0.89,
          agreeRate: "93.5%（187 / 200）",
          severeFalsePass: 0,
          status: "已签发正式资格（90 天）",
          approvedBy: "周经理（2026-12-12）",
        },
        {
          id: "CAL-2026-001",
          scorerId: "SCR-LLM-FACT-01",
          scorerName: "内网大模型事实与引用裁判 v2.0",
          calibDataset: "CALIB-GOLD-200（200 题独立校准金标集，与被测数据严格隔离）",
          kappa: 0.91,
          agreeRate: "94.5%（189 / 200）",
          severeFalsePass: 0,
          status: "已签发正式资格（90 天）",
          approvedBy: "周经理（2026-12-10）",
        },
        {
          id: "CAL-2026-002",
          scorerId: "SCR-LLM-CROSS-DRAFT",
          scorerName: "DOCX↔PDF 跨格式对齐模型裁判 v0.9（待校准）",
          calibDataset: "CALIB-GOLD-200（200 题独立校准金标集）",
          kappa: null,
          agreeRate: "待运行正式校准",
          severeFalsePass: null,
          status: "待运行校准",
          approvedBy: null,
        },
      ],
      executors: [
        {
          id: "EXE-OFFICE-SSE",
          name: "OfficeAgent API-SSE 流式执行器 v1.4",
          version: "v1.4",
          accessType: "API",
          category: "office",
          environmentId: null,
          implRef: "https://intranet-eval.baic.local/adapters/office-sse-v1.4",
          inputSchema: "inputs.question, inputs.input_files[]",
          outputSchema: "outputs.file_ref, outputs.sse_trace",
          cancelSupport: "支持优雅取消并回写 RECONCILING",
          sideEffect: "声明有外部生成写动作（超时不盲重发）",
          verified: true,
          status: "已发布",
        },
        {
          id: "EXE-OFFICE-WEB",
          name: "受控浏览器网页上传下载适配器 v1.1",
          version: "v1.1",
          accessType: "网页",
          category: "office",
          environmentId: "ENV-WEB-01",
          implRef: "https://intranet-eval.baic.local/adapters/office-web-v1.1",
          inputSchema: "inputs.upload_files[], inputs.prompt",
          outputSchema: "outputs.downloaded_file_ref, outputs.screenshots[]",
          cancelSupport: "支持终止会话（不代表已提交任务回滚）",
          sideEffect: "有外部提交写动作",
          verified: true,
          status: "已发布",
        },
        {
          id: "EXE-RAG-API",
          name: "企业 RAG REST API 执行器 v1.2",
          version: "v1.2",
          accessType: "API",
          category: "rag",
          environmentId: null,
          implRef: "https://intranet-eval.baic.local/adapters/rag-rest-v1.2",
          inputSchema: "inputs.query, inputs.kb_version",
          outputSchema: "outputs.answer, outputs.citations[]",
          cancelSupport: "支持请求取消",
          sideEffect: "纯只读调用（无外部写副作用）",
          verified: true,
          status: "已发布",
        },
      ],
      permissionPacks: [
        { id: "PK-BASE", name: "基础评测权限包", version: "v1.0", scope: "企业 AI 域（OfficeAgent / RAG）", roles: "评测负责人、业务负责人、质量审核人", status: "已发布生效" },
        { id: "PK-CAR", name: "车载 AI 域隔离权限包", version: "v1.0", scope: "车载 AI 域（与企业域默认隔离）", roles: "车载评测负责人、车载业务负责人", status: "已发布生效" },
        { id: "PK-SPECIAL", name: "高安全红线专项包（利益回避强制）", version: "v1.0", scope: "行车安全 / 红队合规", roles: "质量审核人强制介入，排除被测方确认", status: "已发布生效" },
      ],
      taskBindings: [
        { taskId: "TASK-2026-001", pack: "基础评测权限包 v1.0", bizOwner: "赵经理", evalOwner: "林工", qaOwner: "周经理", active: true },
        { taskId: "TASK-2026-002", pack: "基础评测权限包 v1.0", bizOwner: "赵经理", evalOwner: "林工", qaOwner: "周经理", active: true },
        { taskId: "TASK-2026-003", pack: "基础评测权限包 v1.0", bizOwner: "赵经理", evalOwner: "林工", qaOwner: "周经理", active: true },
      ],
      usageRecords: [
        { id: "USG-101", taskId: "TASK-2026-001", cat: "模型裁判", dedupeKey: "usg-001-judge-r1", item: "内网模型裁判调用（GLM/Qwen）", qty: "120 次 / 485k tokens", priceVer: "PRICE-2026-Q4", amount: "¥ 24.25", status: "已计价" },
        { id: "USG-102", taskId: "TASK-2026-001", cat: "人工工时", dedupeKey: "usg-001-human-r1", item: "人工复核有效工时", qty: "1.5 人时", priceVer: "未定价（仅记量）", amount: "—", status: "未定价" },
        { id: "USG-103", taskId: "TASK-2026-002", cat: "被测调用", dedupeKey: "usg-002-rag-r1", item: "RAG API 调用与向量检索", qty: "150 次", priceVer: "PRICE-2026-Q4", amount: "¥ 6.40", status: "已计价" },
        { id: "USG-104", taskId: "TASK-2026-001", cat: "重试消耗", dedupeKey: "usg-001-retry-a2", item: "超时试次技术重试（第 2 次）", qty: "4 次 / 18k tokens", priceVer: "PRICE-2026-Q4", amount: "¥ 0.90", status: "已计价" },
        { id: "USG-105", taskId: "TASK-2026-002", cat: "设备台架", dedupeKey: "usg-002-dev-01", item: "受控容器沙箱占用", qty: "0.5 核时", priceVer: "未定价（仅记量）", amount: "—", status: "未定价" },
      ],
      opsReconcile: [
        { id: "REC-01", runId: "RUN-20261213-09", action: "外部网页提交 Office 生成请求（超时未回执）", state: "待人工核实", owner: "林工 / 运维", note: "系统已暂停自动重发，请先查目标系统实际产物状态" },
        { id: "REC-02", runId: "RUN-20261212-04", action: "浏览器受控容器会话清理", state: "已核清", owner: "张工", note: "确认无临时文件与缓存残留" },
      ],
      opsLeases: [
        { id: "ENV-WEB-01", version: "v1.0", name: "受控浏览器沙箱 #01（OfficeAgent）", owner: "空闲", cleanStatus: "已清理", isolated: false, lastCheck: "2026-12-13 13:56" },
        { id: "ENV-HIL-02", version: "v1.0", name: "8295 座舱 HIL 探针台架 #02（合成台架）", owner: "已隔离（待复位核验）", cleanStatus: "清理失败已隔离", isolated: true, lastCheck: "2026-12-13 11:20" },
      ],
      auditLogs: [
        { time: "2026-12-13 14:15", actor: "林工", action: "回传外部评测包 IMP-ZX-20261213-01", outcome: "成功（摘要 e8a19c34 校验通过）" },
        { time: "2026-12-13 13:58", actor: "系统出口网关", action: "拦截未批准公网 API 调用（api.external-llm.example）", outcome: "已阻断" },
        { time: "2026-12-13 13:52", actor: "林工", action: "冻结方案 TASK-2026-001（继承套件业务确认）", outcome: "成功（摘要 a84f29d1）" },
      ],
    };
    // A separate UNKNOWN fixture keeps manual locks independent of evidence supplementation.
    const pending = structuredClone(st.tasks[0]);
    Object.assign(pending, { id:"TASK-2026-004", reqCode:"REQ-2026-004", name:"Office 文件归档回读 · 待补独立证据",
      suiteId:"ST-OFFICE-GEN", datasetId:"DS-OFFICE-GEN", caseSetId:"CS-OFFICE-GEN-PUB",
      template:"Office 文件生成", metricIds:["M-OFFICE-OPEN"], manualCaseDone:true,
      acceptanceRule:"归档文件须能独立打开", bizInheritedFromSuite:false, executionMode:"平台执行",
      samples:[{id:"OBS-004",title:"归档产物独立打开核验",source:"数据集样本",prevScore:"未知",
        currScore:"UNKNOWN",validity:"UNKNOWN",requiresIndependentReadback:true,evidenceRunId:null,reason:"缺少独立证据，暂不能放行。请补充归档记录后重新评分。",diffType:"missing",evidence:"仅有生成端回执，待归档服务回读"},
        {id:"CHK-004",title:"归档文件名称与格式",source:"用例集成员（自动）",prevScore:"通过",
        currScore:"通过",validity:"有效",reason:"文件名和扩展名符合约定",diffType:"unchanged",evidence:"归档目录清单"}] });
    st.tasks.push(pending);
    st.taskBindings.push({...st.taskBindings[0],taskId:pending.id});
    // RUL-13 historical frozen fixture: frozen under V1.3 rule (fail + missing -> BLOCK; never backfilled by V1.4)
    const legacyV13 = structuredClone(st.tasks[0]);
    Object.assign(legacyV13, {
      id: "TASK-2026-000",
      name: "OfficeAgent 历史归档门禁（V1.3 旧规则冻结 · 绝不回算）",
      objectVersion: "zhixing-v2.3.0",
      reqCode: "REQ-2025-099",
      verdictRuleVersion: "V1.3",
      verdict: "拦截（不通过）",
      manualCaseDone: false,
      updatedAt: "2026-11-28 18:10",
      samples: [
        { id: "SMP-V13-01", source: "数据集样本", title: "历史合同金额一致性核对", prevScore: "通过", currScore: "不通过", diffType: "regressed", validity: "有效", reason: "存在 1 项强制失败。", evidence: "V1.3 历史归档快照证据" },
        { id: "SMP-V13-02", source: "用例集成员（自动）", title: "历史附表缺失核验样本", prevScore: "通过", currScore: "未执行（缺失）", diffType: "missing", validity: "UNKNOWN", reason: "历史冻结快照含 1 项缺测，按 V1.3 冻结规则失败优先判拦截且永不回算。", evidence: "V1.3 历史归档只读证据" },
      ],
    });
    st.tasks.push(legacyV13);
    st.taskBindings.push({ ...st.taskBindings[0], taskId: legacyV13.id });
    // Only the two required rows participate in this decision. Keep the first snapshot immutable.
    st.tasks[0].observation={latency:320,cost:2.5};
    pending.observation={latency:440,cost:3.8};
    const generation = st.tasks[2];
    generation.runFixture = generation.samples;
    generation.samples = [];
    generation.runFixture.push(
      {id:"GEN-DOCX-03",source:"数据集样本",title:"评审纪要.docx",prevScore:"通过",currScore:"通过（综合 91 分）",diffType:"unchanged",validity:"有效",
       reason:"M-OFFICE-OPEN 可打开，M-OFFICE-STRUCT 标题与表格 92 分，M-FACT 事实 90 分，M-OFFICE-L2 严重故障 0 项。",
       evidence:"【需求】按纪要模板输出三项决议【产物】评审纪要.docx 第 2 页【独立参考】同格式封存纪要第 3 节（模拟）；非跨格式校准"},
      {id:"GEN-XLSX-04",source:"用例集成员（自动）",title:"零件汇总.xlsx",prevScore:"通过",currScore:"通过（综合 94 分）",diffType:"unchanged",validity:"有效",
       reason:"M-OFFICE-OPEN 可打开，M-OFFICE-STRUCT 列与公式 96 分，M-FACT 数量 92 分，M-OFFICE-L2 严重故障 0 项。",
       evidence:"【需求】分组汇总零件数量【产物】零件汇总.xlsx 汇总页 D12【独立参考】封存清单合计单元格 F12（模拟）"});
    st.tasks.forEach((tk) => {
      tk.snapshots = []; tk.historySnapshots = []; tk.snapshotId = null;
      if (tk.planStatus === "已冻结" && !tk.verdictRuleVersion) tk.verdictRuleVersion = "V1.4 §5.3";
      // Historical snapshots ship with their original evidence. New plans freeze before running.
      if (tk.planStatus === "已冻结") {
        tk.seededEvidence = true;
        tk.frozenSamplesManifest = structuredClone(tk.samples);
      }
      publishSnapshot(tk, tk.verdictRuleVersion === "V1.3" ? "历史 V1.3 规则冻结快照（只读不回算）" : "首次运行完成");
      const h = computeConfigHash(tk);
      const full = computeFullConfigDigest(tk);
      tk.observedPlan = full;
      for (const im of st.evidenceImports.filter(im => im.taskId === tk.id)) {
        bindMaterials(tk, im);
        if (tk.trialPassed) tk.trialPrecheckId = im.precheckId;
      }
      tk.configHash = h;
      tk.configFullDigest = full;
      tk.confirmationDigest = full;
      if (tk.techConfirmed) stampPlan(tk, "evalOwner", getRoleObj(tk.evalOwnerId), "预置确认");
      if (tk.bizConfirmed && !tk.bizInheritedFromSuite) stampPlan(tk, "bizOwner", getRoleObj(tk.bizOwnerId), "预置确认");
      if (tk.trialPassed) {
        tk.trialPassedHash = h;
        tk.trialPassedFullDigest = full;
      }
    });
    return st;
  }

  // ================= AIEV-104 INTEGRATED HELPERS (69 FUNCTIONS + R16 ROUND-TRIP TRACKER) =================
  // Freeze identities only. Scores and evidence belong to a single accepted package.
  function importScope(t) {
    if (t.runFixture && t.datasetId === "DS-OFFICE-GEN" && t.caseSetId === "CS-OFFICE-GEN-PUB") {
      const refs = { "GEN-PPTX-01": "CASE-FILE-001", "GEN-MD-02": "CASE-FILE-002" };
      return t.runFixture.map(({id, source, title}) => ({ id, source, title, ref: refs[id] || id }));
    }
    const ds = getDataset(t.datasetId), cs = getCaseSet(t.caseSetId);
    return [
      ...(ds ? [{ id: "IMP-SMP-01", ref: ds.rows?.[0]?.code || "IMP-SMP-01", source: "数据集样本（离线评测 回传）", title: "已核验回传样本" }] : []),
      ...(cs ? [{ id: "IMP-CASE-01", ref: cs.members?.[0]?.code || "IMP-CASE-01", source: "用例集成员（自动 · 回传）", title: "外部回传包结构与必测项核验" }] : [])
    ];
  }
  function scoreManifest(scope, imp, prevById) {
    const records = new Map(imp.records.map(r => [r.itemId, r]));
    return scope.map(item => {
      const record = records.get(item.id);
      const prevScore = prevById.get(item.id)?.currScore || "无";
      if (!record) return {
        ...item, prevScore, currScore: "未执行（缺失）", validity: "未回传", diffType: "missing",
        missingSource: "manifest", reason: "当前包没有对应记录，请补交完整回传包。",
        evidence: item.id + " 未回传，无可用证据。"
      };
      return {
        ...item, prevScore, currScore: "通过（合成回传校验）", validity: "有效", diffType: "unchanged",
        importPackageId: imp.id, importFlowId: imp.flowId,
        reason: "本包记录 " + record.sample_or_case_ref + " 与冻结项匹配，合成产物摘要核验通过。",
        evidence: ["回传包 " + imp.id, "流水 " + imp.flowId, record.sample_or_case_ref,
          record.input_ref, record.output_ref, record.trace_ref, record.output_sha256].join(" · ")
      };
    });
  }
  function buildSamplesFromImportPackage(sv, imp, prevSamples) {
    const outcome = imp.recordOutcome || "pass";
    const prevList = Array.isArray(prevSamples) ? prevSamples : [];
    const prevById = new Map(prevList.map((s) => [s.id, s]));
    if (imp.records) return scoreManifest(sv.frozenSamplesManifest || importScope(sv), imp, prevById);
    const useGenFixture = Boolean(sv.runFixture && sv.datasetId === "DS-OFFICE-GEN" && sv.caseSetId === "CS-OFFICE-GEN-PUB");
    if (useGenFixture) {
      const baseList = structuredClone(sv.runFixture);
      return baseList.map((base, idx) => {
        const prev = prevById.get(base.id);
        const prevScore = prev ? prev.currScore : (base.prevScore || "无");
        if (idx === 0 && outcome === "fail") {
          return {
            ...base,
            prevScore,
            currScore: "不通过（回传记录关键断言未达标）",
            diffType: prev && String(prev.currScore || "").includes("通过") && !String(prev.currScore || "").includes("不通过") ? "regressed" : "unchanged",
            validity: "有效",
            importPackageId: imp.id,
            importFlowId: imp.flowId,
            reason: `基于本次实际采信的已核验回传包 ${imp.id}（流水 ${imp.flowId} · 摘要 ${imp.digest} · ${imp.mappingVersion}）核验：必测关键断言未达标，计入强制失败并拦截放行。`,
            evidence: `【实际采信回传包】离线评测 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest} · 失败记录 #FAIL-${imp.id.slice(-2)}`,
          };
        }
        if (idx === 0 && outcome === "missing") {
          return {
            ...base,
            prevScore,
            currScore: "UNKNOWN",
            diffType: "missing",
            validity: "UNKNOWN",
            importPackageId: imp.id,
            importFlowId: imp.flowId,
            reason: `本次实际采信的已核验回传包 ${imp.id}（流水 ${imp.flowId} · 摘要 ${imp.digest}）缺少该项可核验证据记录，无法证明达标，保持缺项且暂不能放行。`,
            evidence: `【实际采信回传包】离线评测 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest}（该项回传证据缺失，无法证明通过）`,
          };
        }
        return {
          ...base,
          prevScore,
          currScore: base.currScore || "通过",
          diffType: prev && String(prev.currScore || "").includes("不通过") ? "fixed" : (base.diffType || "unchanged"),
          validity: "有效",
          importPackageId: imp.id,
          importFlowId: imp.flowId,
          reason: `基于本次实际采信的已核验回传包 ${imp.id}（流水 ${imp.flowId} · 摘要 ${imp.digest} · ${imp.mappingVersion}）核验通过：${base.reason}`,
          evidence: `【实际采信回传包】离线评测 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest}（${imp.sourceSystem}）\n${base.evidence}`,
        };
      });
    }
    const frozenList = Array.isArray(sv.frozenSamplesManifest) && sv.frozenSamplesManifest.length
      ? structuredClone(sv.frozenSamplesManifest)
      : [
        { id: "IMP-SMP-01", source: "数据集样本（离线评测 回传）", title: `已核验回传样本（来源 ${imp.sourceSystem}）` },
        { id: "IMP-CASE-01", source: "用例集成员（自动 · 回传）", title: "外部回传包结构与必测项核验" },
      ];
    return frozenList.map((base, idx) => {
      const prev = prevById.get(base.id);
      const prevScore = prev ? prev.currScore : "无";
      const prevPassed = Boolean(prev && String(prev.currScore || "").includes("通过") && !String(prev.currScore || "").includes("不通过"));
      const prevFailed = Boolean(prev && String(prev.currScore || "").includes("不通过"));
      if (idx === 0) {
        if (outcome === "fail") {
          return {
            ...base,
            prevScore,
            currScore: "不通过（回传记录关键断言未达标）",
            diffType: prevPassed ? "regressed" : "unchanged",
            validity: "有效",
            importPackageId: imp.id,
            importFlowId: imp.flowId,
            reason: `基于本次实际采信的已核验回传包 ${imp.id}（流水 ${imp.flowId} · 摘要 ${imp.digest} · ${imp.mappingVersion}）核验：必测关键断言未达标，计入强制失败并拦截放行。`,
            evidence: `离线评测 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest} · 失败记录 #FAIL-${imp.id.slice(-2)}`,
          };
        }
        if (outcome === "missing") {
          return {
            ...base,
            prevScore,
            currScore: "UNKNOWN",
            diffType: "missing",
            validity: "UNKNOWN",
            importPackageId: imp.id,
            importFlowId: imp.flowId,
            reason: `本次实际采信的已核验回传包 ${imp.id}（流水 ${imp.flowId} · 摘要 ${imp.digest}）缺少该项可核验证据记录，无法证明达标，保持缺项且暂不能放行。`,
            evidence: `离线评测 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest}（该项回传证据缺失，无法证明通过）`,
          };
        }
        return {
          ...base,
          prevScore,
          currScore: "通过",
          diffType: prevFailed ? "fixed" : "unchanged",
          validity: "有效",
          importPackageId: imp.id,
          importFlowId: imp.flowId,
          reason: `基于本次实际采信的已核验回传包 ${imp.id}（流水 ${imp.flowId} · 摘要 ${imp.digest} · ${imp.mappingVersion}）自动评分通过。`,
          evidence: `离线评测 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest}（${imp.sourceSystem}）`,
        };
      }
      return {
        ...base,
        prevScore,
        currScore: "通过",
        diffType: prevFailed ? "fixed" : "unchanged",
        validity: "有效",
        importPackageId: imp.id,
        importFlowId: imp.flowId,
        reason: `回传包 ${imp.id}（流水 ${imp.flowId} · 摘要 ${imp.digest}）全部回传字段、解析版本（${imp.schemaVersion}）与对象版本（${imp.objectVersion}）核验通过。`,
        evidence: `离线评测 回传包 ${imp.id} · flow ${imp.flowId} · object_version=${imp.objectVersion} · ${imp.schemaVersion} · digest ${imp.digest}`,
      };
    });
  }
  function canLockHumanBatch(hb) {
    if (!hb) return false;
    if (isBatchTaskRevoked(hb)) return false;
    if (hb.state === "已锁定" || hb.state === "已完成（非正式）") return false;
    if ((hb.state || "").includes("打回") || (hb.spotCheckStatus || "").includes("打回")) return false;
    const isExplore = (hb.mode || "").includes("探索");
    if (!hb.rater1Id || (!isExplore && !hb.rater2Id)) return false;
    if (hb.needArbitration && hb.arbiterName !== "周经理") return false;
    return true;
  }
  function captureExploreAccessState(sv, runId) {
    const objVer = sv.objectVersion || getObject(sv.objectId)?.swVersion || "";
    const meta = getObjVersionMeta(sv.objectId, objVer);
    const verifiedModes = Array.isArray(meta?.verifiedModes)
      ? [...meta.verifiedModes]
      : (meta?.verified ? [getObject(sv.objectId)?.access || "API"] : []);
    const gap = getObjVersionAccessGap(sv.objectId, objVer, sv);
    return {
      runId,
      objectId: sv.objectId,
      objectVersion: objVer,
      reqMode: getRequiredAccessModeForTask(sv),
      executorId: sv.executorId || null,
      verifiedModes,
      hadAccessGap: Boolean(gap),
      gapKind: gap?.kind || null,
      gapSummary: gap?.summary || null,
      exLabel: gap?.exLabel || getRequiredAccessModeForTask(sv) || "当前接入",
    };
  }
  function syncExploreMidRunTransitions(sv, triggerLabel) {
    if (!sv || sv.tier !== "explore" || sv.runStatus !== "运行中" || !sv.exploreActiveRunStartAccess) return;
    const start = sv.exploreActiveRunStartAccess;
    const cur = captureExploreAccessState(sv, start.runId);
    if (!Array.isArray(start.transitions)) {
      start.transitions = [{
        hadAccessGap: Boolean(start.hadAccessGap),
        label: start.hadAccessGap ? "启动时接入未重验" : "启动时接入已验",
        at: "启动当时",
      }];
    }
    const last = start.transitions[start.transitions.length - 1];
    if (Boolean(last.hadAccessGap) !== Boolean(cur.hadAccessGap)) {
      start.transitions.push({
        hadAccessGap: Boolean(cur.hadAccessGap),
        label: cur.hadAccessGap
          ? (triggerLabel || "运行中接入验证回退为待重验")
          : (triggerLabel || "运行中完成接入补验通过"),
        at: new Date().toLocaleTimeString("zh-CN", { hour12: false }),
      });
    }
  }
  function clearSpecialAcceptance(t) {
    if (!t) return;
    t.specialDoubleBlindDone = false;
    t.specialDoubleBlindVerdict = null;
    t.specialCrossEnvDone = false;
    t.specialCrossEnvBy = null;
    t.specialCrossEnvTaskId = null;
    t.specialCrossEnvRevision = null;
    t.specialCrossEnvDigest = null;
    t.specialHumanBatchId = null;
    t.specialHumanBatchKey = null;
  }
  function collectKnownSampleIds(t) {
    const taskIds = new Set();
    const allIds = new Set();
    const titleById = new Map();
    const addTask = (s) => {
      const u = String(s?.id || "").trim().toUpperCase();
      if (!u) return;
      taskIds.add(u);
      allIds.add(u);
      if (s?.title && !titleById.has(u)) titleById.set(u, s.title);
    };
    const addGlobal = (id, title) => {
      const u = String(id || "").trim().toUpperCase();
      if (!u) return;
      allIds.add(u);
      if (title && !titleById.has(u)) titleById.set(u, title);
    };
    (t?.samples || []).forEach(addTask);
    (t?.frozenSamplesManifest || []).forEach(addTask);
    (t?.snapshots || []).forEach((sn) => (sn?.samples || []).forEach(addTask));
    (t?.historySnapshots || []).forEach((sn) => (sn?.samples || []).forEach(addTask));
    (state?.tasks || []).forEach((tk) => {
      (tk?.samples || []).forEach((s) => addGlobal(s?.id, s?.title));
      (tk?.frozenSamplesManifest || []).forEach((s) => addGlobal(s?.id, s?.title));
      (tk?.runFixture || []).forEach((s) => addGlobal(s?.id, s?.title));
      (tk?.snapshots || []).forEach((sn) => (sn?.samples || []).forEach((s) => addGlobal(s?.id, s?.title)));
      (tk?.historySnapshots || []).forEach((sn) => (sn?.samples || []).forEach((s) => addGlobal(s?.id, s?.title)));
    });
    (state?.caseSets || []).forEach((cs) => (cs?.members || []).forEach((m) => addGlobal(m?.code, m?.title)));
    return { taskIds, allIds, titleById };
  }
  function collectPlatformInternalIdSet(t) {
    const ids = new Set();
    const add = (v) => { if (v) ids.add(String(v).trim().toUpperCase()); };
    add(t?.id);
    (t?.samples || []).forEach((s) => add(s?.id));
    (t?.frozenSamplesManifest || []).forEach((s) => add(s?.id));
    [...(t?.historySnapshots || []), ...(t?.snapshots || [])].forEach((sn) => {
      add(sn?.id);
      add(sn?.runId);
      add(sn?.importPackageId);
      add(sn?.importFlowId);
      add(sn?.importVerifyId);
      (sn?.samples || []).forEach((s) => add(s?.id));
    });
    (state?.tasks || []).forEach((tk) => {
      add(tk?.id);
      (tk?.samples || []).forEach((s) => add(s?.id));
    });
    (state?.evidenceImports || []).forEach((im) => { add(im?.id); add(im?.flowId); });
    (state?.objects || []).forEach((o) => add(o?.id));
    (state?.executors || []).forEach((e) => add(e?.id));
    (state?.datasets || []).forEach((d) => add(d?.id));
    (state?.caseSets || []).forEach((c) => add(c?.id));
    (state?.suites || []).forEach((s) => add(s?.id));
    (state?.opsReconcile || []).forEach((r) => { add(r?.id); add(r?.runId); });
    const extState = window.AI_EVAL_EXT_MODULE?.getState?.();
    (extState?.p06Jobs || []).forEach((j) => add(j?.id));
    (extState?.p10Issues || []).forEach((d) => add(d?.id));
    return ids;
  }
  function computeCaseSetFullDigest(cs) {
    const {id,name,version,category,applicableType,agentSubtype,boundObjectId,objectId,classification,govTag,purpose,containsPii,blind,members}=cs;
    return JSON.stringify({id,name,version,category,applicableType,agentSubtype,boundObjectId,objectId,classification,govTag,purpose,containsPii,blind,members});
  }
  function computeCaseSetHash(cs) {
    const raw = computeCaseSetFullDigest(cs);
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }
  function computeMigPreviewFingerprint(tk, bind) {
    if (!tk || !bind) return "";
    return JSON.stringify({
      taskId: tk.id,
      revision: tk.revision || "r1",
      planStatus: tk.planStatus,
      runStatus: tk.runStatus,
      bizConfirmed: Boolean(tk.bizConfirmed),
      techConfirmed: Boolean(tk.techConfirmed),
      qaConfirmed: Boolean(tk.qaConfirmed),
      bizInheritedFromSuite: Boolean(tk.bizInheritedFromSuite),
      pack: bind.pack,
      active: Boolean(bind.active),
      bizOwner: bind.bizOwner,
      evalOwner: bind.evalOwner,
      qaOwner: bind.qaOwner,
    });
  }
  function describeTaskDiff(curr, existing) {
    const diffs = [];
    if (curr.objectId !== existing.objectId || curr.objectVersion !== existing.objectVersion) {
      diffs.push(`对象/版本：当前 ${curr.objectId}@${curr.objectVersion || "—"} vs 原单 ${existing.objectId}@${existing.objectVersion || "—"}`);
    }
    if (curr.tier !== existing.tier) diffs.push(`档位：当前 ${curr.tier} vs 原单 ${existing.tier}`);
    if ((curr.template || "") !== (existing.template || "")) diffs.push(`模板：当前 ${curr.template || "无"} vs 原单 ${existing.template || "无"}`);
    if ((curr.suiteId || "") !== (existing.suiteId || "")) diffs.push(`套件：当前 ${curr.suiteId || "无"} vs 原单 ${existing.suiteId || "无"}`);
    if (curr.datasetId !== existing.datasetId) diffs.push(`数据集：当前 ${curr.datasetId || "无"} vs 原单 ${existing.datasetId || "无"}`);
    if (curr.caseSetId !== existing.caseSetId) diffs.push(`用例集：当前 ${curr.caseSetId || "无"} vs 原单 ${existing.caseSetId || "无"}`);
    const curMetrics = (curr.metricIds || []).slice().sort().join(",");
    const oldMetrics = (existing.metricIds || []).slice().sort().join(",");
    if (curMetrics !== oldMetrics) diffs.push(`指标：当前 [${curMetrics || "无"}] vs 原单 [${oldMetrics || "无"}]`);
    if ((curr.executorId || "") !== (existing.executorId || "")) diffs.push(`执行器：当前 ${curr.executorId || "默认"} vs 原单 ${existing.executorId || "默认"}`);
    if (curr.executionMode !== existing.executionMode) diffs.push(`执行方式：当前 ${curr.executionMode} vs 原单 ${existing.executionMode}`);
    if ((curr.acceptanceRule || "") !== (existing.acceptanceRule || "")) diffs.push(`验收条件：当前「${curr.acceptanceRule || "无"}」 vs 原单「${existing.acceptanceRule || "无"}」`);
    if (JSON.stringify(curr.gateRule || null) !== JSON.stringify(existing.gateRule || null)) diffs.push(`准出门禁规则存在差异`);
    return diffs.length ? diffs.join("；") : "配置项一致（仅存在未保存草稿与已有同源任务）";
  }
  function displaySampleScore(val) {
    if (!val || val === "UNKNOWN") return "暂不能判定";
    return val;
  }
  function displaySampleValidity(val) {
    if (!val || val === "UNKNOWN") return "缺少独立证据";
    return val;
  }
  function ensureSpecialHumanBatch(t) {
    if (!t || t.tier !== "special") return null;
    const rev = t.revision || "r1";
    const liveDigest = computeFullConfigDigest(t);
    let hb = findSpecialHumanBatch(t);
    if (!hb) {
      const suffix = String(t.id || "").replace(/^TASK-\d{4}-/, "").replace(/^TASK-/, "");
      const baseId = `HB-SPEC-${suffix}`;
      let finalId = baseId;
      let dupIdx = 2;
      while (state.humanBatches.some((x) => x.id === finalId)) {
        finalId = `${baseId}-B${dupIdx++}`;
      }
      const batchKey = nextHumanBatchKey();
      hb = {
        batchKey, ratings: {}, anon: state.humanBatches.length + 1,
        batchKind: "special_double_blind",
        id: finalId,
        taskId: t.id,
        taskRevision: rev,
        configDigest: liveDigest,
        caseCode: "SPEC-BLIND-01",
        round: 1,
        historyRounds: [],
        title: `【专项全量双盲】${t.name || t.id}（${t.id} · ${rev}）独立双盲复核与仲裁`,
        mode: "专项全量双盲＋独立仲裁＋质审锁定",
        sourceType: "专项验证强制双盲批次（P02→P07 自动派生）",
        assignedRater1Id: "reviewer",
        assignedRater2Id: "reviewer2",
        sampleInput: `任务 ${t.id}（${rev} · ${t.objectVersion || getObject(t.objectId)?.swVersion || ""}）高风险专项全量样本包`,
        sampleOutput: "专项安全红线与核心能力全量输出快照",
        sampleEvidence: "须经陈工一评、李工二评、分歧由周经理独立仲裁并最终锁定",
        rater1Id: null, rater1Verdict: null, rater1: "待一评（指派：陈工）",
        rater2Id: null, rater2Verdict: null, rater2: "待二评（指派：李工）",
        arbiterId: null, arbiterName: null, arbiterVerdict: null, needArbitration: false,
        spotCheckStatus: "待抽检",
        state: "盲评中（待一评）",
        lockedBy: null,
      };
      state.humanBatches.unshift(hb);
    }
    t.specialHumanBatchId = hb.id;
    t.specialHumanBatchKey = hb.batchKey;
    return hb;
  }
  function ensureTaskBinding(task) {
    if (!task || !task.id) return;
    if (state.taskBindings.some((b) => b.taskId === task.id)) return;
    const obj = getObject(task.objectId);
    const pack = task.tier === "special"
      ? "高安全红线专项包 v1.0"
      : (obj?.domain === "car" ? "车载 AI 域隔离权限包 v1.0" : "B1 基础评测权限包 v1.0");
    state.taskBindings.push({
      taskId: task.id,
      pack,
      bizOwner: task.bizOwnerName || "赵经理",
      evalOwner: task.evalOwnerName || "林工",
      qaOwner: "周经理",
      active: true,
    });
  }
  function extCtx() {
    return {
      state, role: getRoleObj(), render, toast, audit, isTaskRevoked, navigateToPage, startNewTask, dispatchRegression, taskPermissionError, resumeStep,
      onCaseSetMembersMutated, computeCaseSetHash, findSpecialHumanBatch, getSpecialAcceptanceGaps, isSpecialCrossEnvValid, isSpecialDoubleBlindValid,
      getTaskActiveRunRestriction, displayRunStatus, getRunBackendState,
      openSupplementEvidence: (taskId, idx) => {
        const tk = getTask(taskId);
        if (!tk || isTaskRevoked(tk.id)) {
          audit(`拒绝已撤权任务补证重评 ${taskId || ""}`, "PERMISSION_DENIED / 403 阻断");
          render();
          return toast("关联任务的访问权限已被撤销，无法补充证据或重新评分。如需恢复，请联系平台管理员重新授权。");
        }
        supplementEvidence(tk, idx);
      },
      rescoreTaskSnapshot: (taskId, jobId) => {
        const curRole = getRoleObj();
        if (curRole.id !== "eval_owner" && curRole.id !== "qa_auditor") {
          audit(`越权发起任务重评分 ${jobId}（${taskId || ""} · ${curRole.name}）`, "PERMISSION_DENIED / 403 阻断");
          return { ok: false, code: "FORBIDDEN", message: "您没有重新评分权限，请由评测负责人（林工）或质量审核人（周经理）发起重新评分。" };
        }
        const tk = getTask(taskId);
        if (!tk || isTaskRevoked(tk.id)) {
          audit(`阻断已撤权任务重评分 ${jobId}（${taskId || ""} · ${curRole.name}）`, "PERMISSION_DENIED / 403 阻断");
          return { ok: false, code: "REVOKED", message: `权限已撤销：您已无权访问任务 ${taskId || ""}，无法对评分作业 ${jobId} 发起重评分，原有快照未变化。` };
        }
        if (!hasSnapshot(tk)) {
          return { ok: false, code: "NO_SNAPSHOT", message: `任务 ${tk.id} 尚未发布正式快照，暂不支持发起重评分。` };
        }
        const curSnap = tk.snapshots.at(-1);
        if (curSnap.rescoreJobId === jobId || tk.lastRescoredSnapId === curSnap.id) {
          audit(`评分作业 ${jobId} 重复重评分幂等复检（${curRole.name}）`, `IDEMPOTENT_NOOP · 当前最新快照 ${curSnap.id} 无新增变化，未生成新快照`);
          return { ok: true, idempotent: true, snapshotId: curSnap.id, message: `当前最新快照 ${curSnap.id} 已完成本轮自动重评分且无新增变化，重复请求未生成新快照。` };
        }
        const prevSnapId = curSnap.id;
        recomputeTaskVerdict(tk);
        const missNow = verdictStats(tk.samples).missingCount;
        const noteSuffix = missNow > 0
          ? `保留 ${missNow} 项待人工锁定缺项，结论保持「${tk.verdict}」`
          : `必测与人工项均已就绪，结论为「${tk.verdict}」`;
        publishSnapshot(tk, `自动重评分（${jobId} · ${curRole.name}）· ${noteSuffix}`, { triggerType: "auto_rescore", incrementAutoAttempt: true, rescoreJobId: jobId });
        const nextSnap = tk.snapshots.at(-1);
        tk.lastRescoredSnapId = nextSnap.id;
        (tk.rescores ||= []).push({
          kind: "RESCORE",
          jobId,
          source: jobId,
          note: noteSuffix,
          actor: curRole.name,
          supersedes: prevSnapId,
          snapshotId: nextSnap.id,
        });
        audit(`评分作业 ${jobId} 完成自动重评分并发布新快照（${curRole.name}）`, `${prevSnapId} → ${nextSnap.id}（${noteSuffix}，原快照 ${prevSnapId} 保留只读）`);
        return {
          ok: true,
          idempotent: false,
          prevSnapId,
          snapshotId: nextSnap.id,
          missingCount: missNow,
          verdict: tk.verdict,
          message: `已通过任务快照流程发布新快照 ${nextSnap.id}（${noteSuffix}，原快照 ${prevSnapId} 仍可在第⑥步历史链回看）。`,
        };
      },
    };
  }
  function extractImportFlowIds(str) {
    const matches = String(str || "").match(/FLOW-[A-Z0-9-]+/gi) || [];
    return Array.from(new Set(matches.map((x) => x.toUpperCase())));
  }
  function extractImportPackageTailNums(str) {
    const nums = new Set();
    const text = stripScopeIdPrefixes(str);
    const pat1 = Array.from(text.matchAll(/(?:回传包|记录包|数据包|包|批次|尾号)(?:号|编号|尾号|ID)?\s*[:：#]?\s*0?(\d{1,3})(?!\d)/gi));
    for (const m of pat1) {
      const n = Number(m[1]);
      if (Number.isFinite(n)) nums.add(n);
    }
    const pat2 = Array.from(text.matchAll(/(?:第\s*)?0?(\d{1,3})\s*号(?:回传|记录|数据)?包/g));
    for (const m of pat2) {
      const n = Number(m[1]);
      if (Number.isFinite(n)) nums.add(n);
    }
    return Array.from(nums);
  }
  function extractImportPkgIds(str, t) {
    const sampleIds = new Set([...(t?.samples || []), ...(t?.frozenSamplesManifest || [])].map((s) => String(s?.id || "").toUpperCase()));
    const matches = String(str || "").match(/IMP-(?!VERIFY-|SMP-|CASE-)[A-Z0-9-]+/gi) || [];
    return Array.from(new Set(matches.map((x) => x.toUpperCase()).filter((x) => !sampleIds.has(x))));
  }
  function extractReceiptRunIds(str) {
    const matches = String(str || "").match(/RUN-[A-Z0-9-]+-\d+/gi) || [];
    return Array.from(new Set(matches.map((x) => x.toUpperCase())));
  }
  function extractSnapshotIds(str) {
    const matches = String(str || "").match(/SNAP-[A-Z0-9-]+-r\d+/gi) || [];
    return Array.from(new Set(matches.map((x) => x.toUpperCase())));
  }
  function extractStructuredReceiptIds(str, allowPureRecordId = false, internalSet = null) {
    const cleaned = stripServiceVersionTokens(stripScopeIdPrefixes(str));
    const found = new Set();
    const rejectedInternal = new Set();
    const pushIfValid = (rawTok) => {
      const norm = String(rawTok || "").replace(/^#+/, "").trim().toUpperCase();
      if (!norm || isServiceVersionToken(norm)) return;
      if (isPlatformInternalToken(norm, internalSet)) {
        rejectedInternal.add(norm);
        return;
      }
      found.add(norm);
    };
    const hyphenMatches = cleaned.match(/[A-Za-z][A-Za-z0-9#_-]*[-_#][A-Za-z0-9_-]*\d[A-Za-z0-9_-]*/g) || [];
    for (const m of hyphenMatches) pushIfValid(m);
    const compactMatches = cleaned.match(/\b[A-Za-z]{1,10}\d{2,}[A-Za-z0-9_-]*\b/g) || [];
    for (const m of compactMatches) pushIfValid(m);
    const extraMatches = cleaned.match(/(?:#\d{2,}|[\u4e00-\u9fa5]{1,6}(?:[-_#]\d{2,}|\s+\d{3,}))/g) || [];
    for (const m of extraMatches) pushIfValid(m);
    if (allowPureRecordId) {
      const trimmed = cleaned.trim();
      if (trimmed && /^[A-Za-z0-9#_-]+$/.test(trimmed) && /\d/.test(trimmed)) {
        pushIfValid(trimmed);
      }
    }
    return { codes: Array.from(found), rejectedInternal: Array.from(rejectedInternal) };
  }
  function findDuplicateReqTask(t, overrideReqCode) {
    if (!t) return null;
    const reqKey = (overrideReqCode !== undefined ? overrideReqCode : (t.reqCode || "")).trim();
    if (!reqKey) return null;
    const myRoot = taskRootId(t.id);
    return state.tasks.find((x) =>
      x.id !== t.id &&
      taskRootId(x.id) !== myRoot &&
      (x.reqSource || "") === (t.reqSource || "") &&
      (x.reqCode || "").trim() === reqKey &&
      (x.reqRev || "v1") === (t.reqRev || "v1")
    ) || null;
  }
  function findHumanBatchByKeyOrId(hbKey, hbId) {
    if (hbKey) {
      const byKey = state.humanBatches.find((x) => x.batchKey === hbKey || x.id === hbKey);
      if (byKey) return byKey;
    }
    if (hbId) {
      return state.humanBatches.find((x) => x.id === hbId) || null;
    }
    return null;
  }
  function findSampleOwnershipConflict(t, targetSampleId, combinedText) {
    const targetUpper = String(targetSampleId || "").trim().toUpperCase();
    if (!targetUpper) return null;
    const { taskIds, allIds, titleById } = collectKnownSampleIds(t);
    const mentionsTarget = hasExactReceiptToken(combinedText, targetUpper);
    const otherTaskItems = Array.from(taskIds).filter((id) => id !== targetUpper && hasExactReceiptToken(combinedText, id));
    const otherGlobalItems = Array.from(allIds).filter((id) => id !== targetUpper && !taskIds.has(id) && hasExactReceiptToken(combinedText, id));
    const otherItems = [...otherTaskItems, ...otherGlobalItems];
    const targetTitle = titleById.get(targetUpper) || "";
    const escTarget = targetUpper.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const explicitExcludeTarget = new RegExp(`(?:不含|未含|不包括|不覆盖|未核验|未包含|不对应|不涉及|排除)\\s*(?:样本|条目|用例|项)?\\s*${escTarget}(?![A-Za-z0-9_-])`, "i").test(combinedText);
    if (explicitExcludeTarget) {
      const conflictId = otherItems[0] || "其他条目";
      return {
        conflictId,
        conflictTitle: titleById.get(conflictId) || "",
        targetId: targetUpper,
        targetTitle,
        reason: "EXCLUDES_TARGET",
      };
    }
    if (otherItems.length > 0 && !mentionsTarget) {
      const conflictId = otherItems[0];
      return {
        conflictId,
        conflictTitle: titleById.get(conflictId) || "",
        targetId: targetUpper,
        targetTitle,
        reason: "ONLY_OTHER_ITEM",
      };
    }
    if (otherItems.length > 0 && mentionsTarget) {
      const clauses = String(combinedText || "").split(/[，,。；;\n]+/);
      const exclusiveOther = otherItems.find((oid) => {
        const escO = oid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const pat = new RegExp(`(?:仅|只)(?:核验|对应|包含|覆盖|针对|属于|属|校验|复核)[^，,。；;\\n]{0,40}${escO}(?![A-Za-z0-9_-])`, "i");
        return clauses.some((cl) => pat.test(cl) && !hasExactReceiptToken(cl, targetUpper));
      });
      if (exclusiveOther && !new RegExp(`(?:核验|对应|补证|补充|覆盖|校验|复核)[^，,。；;\\n]{0,40}${escTarget}(?![A-Za-z0-9_-])`, "i").test(combinedText)) {
        return {
          conflictId: exclusiveOther,
          conflictTitle: titleById.get(exclusiveOther) || "",
          targetId: targetUpper,
          targetTitle,
          reason: "EXCLUSIVE_OTHER_ITEM",
        };
      }
    }
    return null;
  }
  function findSnapshotRecordById(snapIdUpper) {
    for (const tk of (state?.tasks || [])) {
      const allSnaps = [...(tk.historySnapshots || []), ...(tk.snapshots || [])];
      const hit = allSnaps.find((s) => String(s?.id || "").toUpperCase() === snapIdUpper);
      if (hit) return { task: tk, snap: hit };
    }
    return null;
  }
  function findSpecialHumanBatch(t) {
    if (!t || t.tier !== "special" || !state || !Array.isArray(state.humanBatches)) return null;
    const rev = t.revision || "r1";
    const liveDigest = computeFullConfigDigest(t);
    return state.humanBatches.find((x) =>
      x.batchKind === "special_double_blind" &&
      x.caseCode === "SPEC-BLIND-01" &&
      x.taskId === t.id &&
      x.taskRevision === rev &&
      (!x.configDigest || x.configDigest === liveDigest) &&
      (!t.specialHumanBatchKey || x.batchKey === t.specialHumanBatchKey) &&
      (!t.specialHumanBatchId || x.id === t.specialHumanBatchId)
    ) || null;
  }
  function findUnconsumedVerifiedImportForTask(t) {
    const list = findUnconsumedVerifiedImportsForTask(t);
    if (!list.length) return null;
    if (t.selectedImportId) {
      const explicit = list.find((im) => im.id === t.selectedImportId);
      if (explicit) return explicit;
    }
    return list[0];
  }
  function findUnconsumedVerifiedImportsForTask(t) {
    if (!t) return [];
    const consumed = new Set(Array.isArray(t.consumedImportIds) ? t.consumedImportIds : []);
    if (hasSnapshot(t) && t.evidenceImportId) consumed.add(t.evidenceImportId);
    const superseded = t.supersededImportMap || {};
    return findVerifiedImportsForTask(t).filter((im) => !consumed.has(im.id) && !superseded[im.id]);
  }
  function findVerifiedImportForTask(t) {
    return findUnconsumedVerifiedImportForTask(t) || findVerifiedImportsForTask(t).find(im=>!t.supersededImportMap?.[im.id]) || null;
  }
  // Step 5 may select a supplement. Step 3 and derived revisions always
  // refer to the material signed at freeze, even after a new report.
  function planMaterial(t) {
    if (t.planStatus !== "已冻结") return findVerifiedImportForTask(t);
    const ref = t.frozenMaterial;
    if (!ref) return null;
    return findVerifiedImportsForTask(t).find(im => im.id === ref.id &&
      im.precheckId === ref.precheckId && im.digest === ref.digest) || null;
  }
  function isOfflineImportMode(t) {
    if (!t) return false;
    const em = String(t.executionMode || "");
    return Boolean(em.includes("已有记录") || em.includes("离线") || t.path === "已有记录接收");
  }
  function trialMatchesPlan(t) {
    return t.trialPassed && t.trialPassedFullDigest === computeFullConfigDigest(t) &&
      (!isOfflineImportMode(t) ||
        Boolean(t.trialPrecheckId && t.trialPrecheckId === planMaterial(t)?.precheckId));
  }
  function invalidateChangedMaterial(t) {
    if (t.planStatus === "已冻结" || !t.trialPrecheckId ||
        t.trialPrecheckId === planMaterial(t)?.precheckId) return;
    t.materialChanged = true;
    clearImportTrial(t);
    clearConfirmations(t);
  }
  function clearImportTrial(t) {
    t.trialPassed = false;
    t.trialPassedFullDigest = t.trialPassedHash = t.trialReceipt = t.trialPrecheckId = null;
  }
  // Bind at submission, not when a delayed verification finishes. A round trip
  // through another configuration must never reactivate a prior material set.
  function bindMaterials(t, im) {
    im.binding = {
      generation: t.materialGeneration || 0, digest: computeFullConfigDigest(t),
      file: im.digest, revision: t.revision, task: t.id
    };
    im.precheckId = "PRE-" + im.id;
  }
  function currentMaterials(t, im) {
    const b = im.binding;
    return !!b && b.generation === (t.materialGeneration || 0) &&
      b.task === t.id && b.revision === t.revision && b.file === im.digest &&
      b.digest === computeFullConfigDigest(t);
  }
  function trackPlanChanges(t) {
    if (!t || t.planStatus === "已冻结") return;
    const digest = computeFullConfigDigest(t);
    if (t.observedPlan === digest) return;
    const previous = t.observedPlan;
    t.observedPlan = digest;
    if (!previous) return;
    const old = JSON.parse(previous);
    const next = JSON.parse(digest);
    const changes = changedPlanKeys(old, next);
    // The initial demo packet already represents offline execution. Completing
    // its initially blank source description is not a switch of execution mode.
    const seed = state.evidenceImports.find(im => im.taskId === t.id && im.preSeeded);
    const initialSetup = seed && !t.materialGeneration && !t.sourceCompleted &&
      isOfflineImportMode(old) && isOfflineImportMode(next) &&
      changes.every(k => ["path","executionMode","preparation"].includes(k));
    if (initialSetup) bindMaterials(t, seed);
    else {
      t.materialGeneration = (t.materialGeneration || 0) + 1;
      t.selectedImportId = null;
      t.evidenceImportId = null;
    }
    t.changedFields = describePlanChanges(old, next);
    if (t.trialPrecheckId) clearImportTrial(t);
    delete t.materialChanged;
    if (t.confirmationDigest !== digest) clearConfirmations(t);
  }
  function changedPlanKeys(base, next) {
    return Object.keys(next).filter(k => JSON.stringify(base[k]) !== JSON.stringify(next[k]));
  }
  function describePlanChanges(base, next) {
    const fields = {revision:"修订", name:"任务名称", tier:"评测档位", path:"执行路径",
      preparation:"来源与授权", template:"模板", objectId:"评测对象", objectVersion:"对象版本",
      executionMode:"执行方式", suiteId:"套件", executorId:"适配器", datasetId:"数据集",
      caseSetId:"用例集", metricIds:"指标", scoring:"评分方式", gateRule:"指标门槛",
      acceptanceRule:"验收规则", policy:"策略", environments:"环境计划", checkedDependencies:"依赖版本"};
    return changedPlanKeys(base, next)
      .map(k => fields[k] + "（" + displayChange(base[k]) + " → " + displayChange(next[k]) + "）");
  }
  function reviewChanges(t) {
    // History is for comparison only. Signing again updates just that role.
    const records = ["bizOwner", "evalOwner"].flatMap(key => {
      const record = t.signingHistory?.[key];
      return record && record.id === t[key + "Id"] && record.revision === t.revision ? [record] : [];
    });
    const selected = records.find(record => record.id === state.currentRole) || records[0];
    const changes = selected
      ? describePlanChanges(JSON.parse(selected.digest), JSON.parse(computeFullConfigDigest(t)))
      : [...(t.changedFields || [])];
    const version = getObject(t.objectId)?.dependencyVersion;
    if (version && t.checkedDependencies !== version && t.planStatus !== "已冻结")
      changes.push("依赖已升级至第 " + version + " 版");
    return changes;
  }
  function displayChange(value) {
    if (Array.isArray(value)) return value.map(id => currentAsset(id)?.name || id).join("、") || "无";
    if (value && typeof value === "object") {
      if (value.accOp) return "准确率 "+value.accOp+" "+value.accThreshold+"%，致命上限 "+value.fatalMax+"，严重上限 "+value.severeMax+"，一般关闭率 "+value.generalCloseMin+"%";
      return Object.entries(value).map(([id,v]) => (currentAsset(id)?.name || id) + " · " + v.mode + " · " +
        (v.scorer || "未指定") + (v.protocol ? " · " + v.protocol : "")).join("、") || "默认自动评分";
    }
    return String(value || "未填写");
  }
  function findVerifiedImportsForTask(t) {
    if (!t) return [];
    const obj = getObject(t.objectId);
    const targetVer = t.objectVersion || obj?.swVersion || "";
    return state.evidenceImports.filter((im) =>
      im.taskId === t.id && currentMaterials(t, im) &&
      !im.pending && !im.bad && (im.verified || im.preSeeded) &&
      Boolean(im.flowId) &&
      Boolean(im.schemaVersion) &&
      Boolean(im.mappingVersion) &&
      (!im.objectId || im.objectId === t.objectId) &&
      (!im.tier || im.tier === t.tier) &&
      (!im.revision || im.revision === t.revision) &&
      (!targetVer || im.objectVersion === targetVer) &&
      (!im.datasetId || im.datasetId === (t.datasetId || "")) &&
      (!im.caseSetId || im.caseSetId === (t.caseSetId || ""))
    );
  }
  function getImportLedgerSelection() {
    const importTasks = state.tasks.filter((x) => !isTaskRevoked(x.id) && x.tier !== "explore");
    let defaultImpTask = "";
    if (importTasks.length) {
      if (state.importTargetTaskId && importTasks.some((x) => x.id === state.importTargetTaskId)) {
        defaultImpTask = state.importTargetTaskId;
      } else if (importTasks.some((x) => x.id === "TASK-2026-003")) {
        defaultImpTask = "TASK-2026-003";
      } else {
        defaultImpTask = importTasks[0].id;
      }
    }
    const selImpTaskObj = defaultImpTask ? (importTasks.find((x) => x.id === defaultImpTask) || null) : null;
    const canImportTarget = canImportFor(selImpTaskObj);
    return { importTasks, defaultImpTask, selImpTaskObj, canImportTarget };
  }
  function getImportOutcomeLabel(outcome) {
    if (outcome === "fail") return "含 1 项强制失败（拦截不通过）";
    if (outcome === "partial") return "回传记录不全（暂不能判定）";
    if (outcome === "missing") return "含 1 项缺可核验证据（暂不能判定）";
    return "全部必测项达标（通过）";
  }
  function getImportPackageDisposition(t, im) {
    if (!im) return { status: "UNKNOWN", label: "未知" };
    if (t && !currentMaterials(t, im)) return {status:"STALE",label:"配置已变更 · 仅供追溯"};
    if (t && (im.verified || im.preSeeded) && t.tier !== "explore" && t.planStatus !== "已冻结" && !t.supersededImportMap?.[im.id])
      return {status:"PRECHECKED",label:"材料已核验 · 待冻结"};
    if (im.records?.some(r => r.quarantined) && !im.pending && !im.bad) return {status:"QUARANTINED",label:"待行级补传"};
    if(im.bad||(!im.pending&&!im.verified&&!im.preSeeded))return {status:"REJECTED",label:"未通过核验"};
    if (im.pending) return { status: "PENDING_VERIFY", label: "已受理 · 待核验" };
    const snap = (t?.snapshots || []).find((s) => s.importPackageId === im.id);
    if (snap) {
      return { status: "ADOPTED", snapshotId: snap.id, label: `已采信入评（${snap.id}）` };
    }
    const sup = t?.supersededImportMap?.[im.id];
    if (sup) {
      if(!sup.byImportId)return {status:"SUPERSEDED",label:"已作废弃用"};
      return {
        status: "SUPERSEDED",
        byImportId: sup.byImportId,
        snapshotId: sup.snapshotId || null,
        label: `已由 ${sup.byImportId} 替代（未入评${sup.snapshotId ? ` · ${sup.snapshotId}` : ""}）`,
      };
    }
    const consumed = new Set(Array.isArray(t?.consumedImportIds) ? t.consumedImportIds : []);
    if (consumed.has(im.id)) {
      return { status: "ADOPTED", label: "已采信入评" };
    }
    return { status: "PENDING_ADOPTION", label: "已核验 · 待入评（未消费）" };
  }
  function getObjVersionAccessGap(objId, ver, task) {
    const meta = getObjVersionMeta(objId, ver);
    if (!meta) return null;
    const verifiedModes = Array.isArray(meta.verifiedModes)
      ? meta.verifiedModes
      : (meta.verified ? [getObject(objId)?.access || "API"] : []);
    const reqMode = task ? getRequiredAccessModeForTask(task) : null;
    const ex = task?.executorId ? state.executors.find((e) => e.id === task.executorId) : null;
    const exLabel = ex ? `${reqMode}（${ex.id}）` : (reqMode || "当前接入方式");
    if (meta.verified === false || !verifiedModes.length) {
      return {
        kind: "UNVERIFIED_ALL",
        reqMode,
        exLabel,
        verifiedModes: [],
        summary: `版本 ${meta.ver} 尚未完成「${exLabel}」接入重验`,
      };
    }
    if (reqMode && reqMode !== "仅接收已有记录" && !verifiedModes.includes(reqMode)) {
      return {
        kind: "UNVERIFIED_MODE",
        reqMode,
        exLabel,
        verifiedModes,
        summary: `版本 ${meta.ver} 仅完成「${verifiedModes.join("、")}」验证，缺少「${exLabel}」接入重验，人工取证不可替代自动/网页重验`,
      };
    }
    return null;
  }
  function getObjVersionBlockReason(objId, ver, tier, task) {
    const meta = getObjVersionMeta(objId, ver);
    if (!meta) return "";
    if (meta.status === "RETIRED") return "对象版本已停用，禁止新绑定";
    if (meta.status === "PENDING_APPROVAL") return "对象版本资料待评测负责人/管理员审核生效，禁止新绑定";
    if (tier !== "explore") {
      if (meta.pinned === false || meta.status === "UNPINNED") return "未固定版本（仅限探索评测，正式/专项阻断）";
      const gap = getObjVersionAccessGap(objId, ver, task);
      if (gap) {
        if (gap.kind === "UNVERIFIED_ALL") {
          return "对象版本变更待重验（完成对应接入方式验证前禁止正式/专项冻结）";
        }
        return `接入方式未重验：${gap.summary}`;
      }
    }
    return "";
  }
  function getObjVersionMeta(objId, ver) {
    const o = getObject(objId);
    if (!o) return null;
    const targetVer = ver || o.swVersion;
    return (o.versions || []).find((x) => x.ver === targetVer) || null;
  }
  function getRequiredAccessModeForTask(task) {
    if (!task) return null;
    const em = task.executionMode || "";
    if (em.includes("纯人工")) return "人工执行入口";
    if (isOfflineImportMode(task)) return "仅接收已有记录";
    const ex = task.executorId ? state.executors.find((e) => e.id === task.executorId) : null;
    if (ex) {
      if (ex.accessType === "网页") return "网页";
      if (ex.accessType === "容器") return "容器";
      if (ex.accessType === "程序包" || ex.accessType === "可执行程序包") return "可执行程序包";
      if (ex.accessType === "SDK") return "SDK";
      return "API";
    }
    const obj = getObject(task.objectId);
    const meta = getObjVersionMeta(task.objectId, task.objectVersion || obj?.swVersion);
    if (meta?.affectedModes?.length === 1) return meta.affectedModes[0];
    if (obj?.category === "car") return "容器";
    if (obj?.category === "model") return "可执行程序包";
    return "API";
  }
  function getRunBackendState(t) {
    const st = t?.runStatus || "未开始";
    if (st === "运行中") return { state: "RUNNING", wait_reason: null };
    if (st === "已暂停" || st === "已暂停（PAUSED）") return { state: "WAITING", wait_reason: t?.runWaitReason || "USER_PAUSED" };
    if (st === "异常核查（RECONCILING）") return { state: "RECONCILING", wait_reason: null };
    if (st === "已核清（可重跑）") return { state: "CANCELLED", wait_reason: null };
    if (st === "已完成") return { state: "COMPLETED", wait_reason: null };
    return { state: "CREATED", wait_reason: null };
  }
  function getSpecialAcceptanceGaps(t) {
    if (!t || t.tier !== "special") return [];
    const gaps = [];
    if (!t.qaConfirmed) gaps.push("缺少质量审核人（周经理）冻结前专项复核确认");
    const hb = findSpecialHumanBatch(t);
    if (!isSpecialDoubleBlindValid(t)) {
      gaps.push(`缺少本任务指定专项双盲批次的有效锁定结论（指定批次 ${hb ? hb.id + "：" + hb.state + "，第 " + (hb.round || 1) + " 轮" : "尚未派生"}，独立人工批次不可替代；须完成陈工一评、李工二评、分歧仲裁及周经理锁定）`);
    }
    if (!isSpecialCrossEnvValid(t)) {
      gaps.push("缺少针对本任务当前修订与完整配置摘要的跨环境联合验收签认（须由平台管理员张工或质量审核人周经理核验并签认；克隆或新修订严禁沿用旧任务签认）");
    }
    return gaps;
  }
  function getTaskActiveRunRestriction(t) {
    if (!t || t.tier === "explore" || !hasPublishedSnapshot(t) || t.runStatus === "已完成") return null;
    const snap = t.snapshots.at(-1);
    const snapId = snap?.id || t.snapshotId || "历史快照";
    const snapVerdict = snap?.verdict || "已完成";
    if (t.runStatus === "运行中") {
      return {
        code: "ACTIVE_RUN_IN_PROGRESS",
        label: "新一轮独立运行中（尚未发布新快照）",
        reason: `历史快照 ${snapId} 结论仍为「${snapVerdict}」，但当前正在执行新一轮运行（${t.activeRunId || "新运行"}）尚未出报，本轮不可直接沿用旧快照放行。`,
      };
    }
    if (t.runStatus === "已暂停" || t.runStatus === "已暂停（PAUSED）") {
      return {
        code: "ACTIVE_RUN_PAUSED",
        label: "新一轮运行已暂停（尚未发布新快照）",
        reason: `历史快照 ${snapId} 结论仍为「${snapVerdict}」，但当前新一轮运行（${t.activeRunId || "新运行"}）处于暂停状态尚未出报，本轮不可直接沿用旧快照放行。`,
      };
    }
    if (t.runStatus === "异常核查（RECONCILING）") {
      return {
        code: "ACTIVE_RUN_RECONCILING",
        label: "本轮运行已取消、待异常对账核清（尚未出报）",
        reason: `历史快照 ${snapId} 结论仍为「${snapVerdict}」，但新一轮运行（${t.cancelledRunId || t.activeRunId || "已取消运行"}）已取消且待异常对账核清，核清并完成新运行出报前不可放行。`,
      };
    }
    if (t.runStatus === "已核清（可重跑）") {
      return {
        code: "PREVIOUS_RUN_CANCELLED_RECONCILED",
        label: "上轮已取消并核清终止、待发起新一轮运行（本轮未出报）",
        reason: `历史快照 ${snapId} 结论仍为「${snapVerdict}」，但最近一轮运行（${t.lastReconciledRunId || t.cancelledRunId || "已取消运行"}）已取消并核清终止，尚未发起并完成新一轮运行出报，本轮不可直接放行。`,
      };
    }
    return {
      code: "CURRENT_ROUND_NOT_PUBLISHED",
      label: "当前轮尚未发布快照",
      reason: `历史快照 ${snapId} 结论仍为「${snapVerdict}」，当前轮尚未完成运行出报，不可直接放行。`,
    };
  }
  function hasExactReceiptToken(text, token) {
    const escaped = String(token || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!escaped) return false;
    return new RegExp(`(?<![A-Za-z0-9_-])${escaped}(?![A-Za-z0-9_-])`, "i").test(String(text || ""));
  }
  function hasPublishedSnapshot(t) {
    return Boolean(t && t.tier !== "explore" && t.planStatus === "已冻结" &&
      !!t.snapshotId && Array.isArray(t.snapshots) && t.snapshots.length > 0 &&
      t.snapshots.at(-1)?.id === t.snapshotId);
  }
  function hasVerifiedImportForTask(t) {
    return Boolean(findVerifiedImportForTask(t));
  }
  function isBatchTaskRevoked(hb) {
    if (!hb || hb.isIndependent || !hb.taskId || !getTask(hb.taskId)) return false;
    return isTaskRevoked(hb.taskId);
  }
  function isCaseSetQaSuspended(a) {
    if (!a || !a.qaSpotFlaggedDigest || !Array.isArray(a.members)) return false;
    return a.qaSpotFlaggedDigest === computeCaseSetFullDigest(a);
  }
  // Execution collects results. Each metric independently chooses how to score them.
  const officeJudge = "SCR-OFFICE-GEN-JUDGE";
  const officeJudgeRef = officeJudge + "@v1.0";
  function isJudgeSuspendedForTask(t, id) {
    if (!window.AI_EVAL_EXT_MODULE?.getState?.()?.p06DriftSuspended) return false;
    const row = t.scoring?.[id];
    if (row?.mode === "人工") return false;
    const scorerId = !row || row.scorer === "默认" ? currentAsset(id)?.defaultJudgeId : row.scorer;
    return scorerId === officeJudge;
  }
  function scoringProblem(t) {
    const selDs = t.datasetId ? getDataset(t.datasetId) : null;
    if (selDs && selDs.commercialAllowed === false) {
      return "NON_COMMERCIAL_ASSET_FORBIDDEN（403）：非商用许可资产禁止进入商用标准评测项目，请更换商用合规数据集";
    }
    const affected = (t.metricIds || []).filter(id => isJudgeSuspendedForTask(t, id));
    if (affected.length) return officeJudgeRef + " 资格已暂停，影响 " +
      affected.map(id => id + " " + currentAsset(id)?.name).join("、") + "。请在第②步更换评分器或复核恢复资格";
    for (const id of t.metricIds || []) {
      const plan = t.scoring?.[id] || {mode:"自动", scorer:"默认"};
      if (plan.mode !== "自动" && !plan.protocol) return "人工评分须指定协议与证据";
      if (plan.mode === "人工") continue;
      if (!plan.scorer) return "评分器缺失或资格失效";
      if (state.demoFlags.qualExpired) return "评分器或裁判资格已过期，请重新校准并复核资格";
      const metric = currentAsset(id);
      const effectiveScorerId = plan.scorer === "默认" ? metric?.defaultJudgeId : plan.scorer;
      const effSc = effectiveScorerId ? state.scorers.find(s => s.id === effectiveScorerId) : null;
      if (selDs && selDs.hasGroundTruth === false && (!effSc || effSc.requiresGroundTruth !== false)) {
        return `GROUND_TRUTH_REQUIRED_BY_SCORER（422）：数据集「${selDs.name}」为无真值盲评池，指标 ${id} 不可挂载需标准答案的确定性自动评分器，请在逐指标评分中选择「人工」评分或无真值护栏指标`;
      }
      if (effSc && effSc.acceptsReferenceDict && effSc.boundReferenceDictId) {
        const refDict = (state.referenceDicts || []).find(rd => rd.id === effSc.boundReferenceDictId);
        if (refDict && refDict.availability === "RETIRED") {
          return `参考字典已停用：评分器 ${effSc.id} 绑定的参考字典「${refDict.name} ${refDict.version}」已停用，请前往评分器管理（P06-UI-01）更换有效版本`;
        }
      }
      if (effectiveScorerId) {
        const sc = effSc;
        const qualOk = Boolean(sc && selectable(sc) && sc.metricIds?.includes(id) &&
          String(sc.qualStatus || "").includes("正式") && (!sc.expires || sc.expires > Date.now()));
        if (!qualOk) {
          const scLabel = sc ? `${sc.name}（${sc.id} · ${sc.qualStatus || sc.status}）` : effectiveScorerId;
          return `评分器或 AI 裁判未获正式资格（UNCERTIFIED_JUDGE_BLOCKED）：${id} 依赖 ${scLabel}，请先完成五阶段裁判校准签发，或在逐指标评分中切换人工协议`;
        }
      }
    }
    return "";
  }
  function isObjVersionRetired(objId, ver) {
    const o = getObject(objId);
    const v = o?.versions?.find((x) => x.ver === ver);
    return v?.status === "RETIRED";
  }
  function isPlatformInternalToken(tok, internalSet) {
    const u = String(tok || "").trim().toUpperCase();
    if (!u) return false;
    if (internalSet && internalSet.has(u)) return true;
    return /^(?:OBS|SMP|CASE|CHK|GEN|RAG|SPEC|TASK|RUN|SNAP|JOB|IMP|FLOW|OBJ|EXE|ST|DS|CS|SCR|HB|HBK|DIAG|CLU|RC|SUB|EXP|QASC)-?[A-Z0-9_-]*\d[A-Z0-9_-]*$/i.test(u) ||
      /^OP-?\d{2,4}$/i.test(u);
  }
  function isServiceVersionToken(tok) {
    return /^v\d+(?:\.\d+)*(?:-(?:rc|alpha|beta)\d*)?$/i.test(String(tok || "").trim());
  }
  function isSpecialCrossEnvValid(t) {
    if (!t || !t.specialCrossEnvDone) return false;
    const liveDigest = computeFullConfigDigest(t);
    return t.specialCrossEnvTaskId === t.id &&
      t.specialCrossEnvRevision === (t.revision || "r1") &&
      t.specialCrossEnvDigest === liveDigest;
  }
  function isSpecialDoubleBlindValid(t) {
    if (!t || t.tier !== "special") return false;
    const hb = findSpecialHumanBatch(t);
    return Boolean(
      hb && hb.state === "已锁定" && hb.lockedBy === "周经理" &&
      !(hb.spotCheckStatus || "").includes("打回") &&
      hb.rater1Id && hb.rater2Id && (!hb.needArbitration || hb.arbiterName === "周经理")
    );
  }
  function isTaskInFlight(x) {
    return Boolean(x && ["运行中", "已暂停", "已暂停（PAUSED）", "异常核查（RECONCILING）"].includes(x.runStatus));
  }
  function isTaskMigratable(x) {
    return Boolean(x && x.planStatus !== "已冻结" && !isTaskInFlight(x) && !isReconciling(x));
  }
  function navigateToPage(pageRef) {
    const r = window.AI_EVAL_EXT_MODULE?.PAGE_ROUTES?.[pageRef];
    if (!r) return;
    state.mandatoryView = false;
    state.officeCheck = pageRef === "P04-UI-05";
    state.topModule = r.topModule;
    if (r.overviewTab) state.overviewTab = r.overviewTab;
    if (r.evalTab) state.evalTab = r.evalTab;
    if (r.runsSub) state.runsSub = r.runsSub;
    if (r.specGroup) state.specGroup = r.specGroup;
    if (r.humanSub) state.humanSubTab = r.humanSub;
    if (r.assetCat) state.assetCat = r.assetCat;
    if (r.assetSub) state.assetSub = r.assetSub;
    if (r.qualityTab) state.qualityTab = r.qualityTab;
    if (r.adminTab) { state.adminOpen = true; state.adminTab = r.adminTab; }
    if (r.extPage) {
      if (r.topModule === "overview") state.p12Sub = r.extPage;
      else if (r.topModule === "quality" && r.qualityTab === "specialists") state.specSub = r.extPage;
      else if (r.topModule === "eval" && r.evalTab === "specialists") { state.topModule = "quality"; state.qualityTab = "specialists"; state.specSub = r.extPage; }
      else if (r.topModule === "quality") state.qualitySub[state.qualityTab] = r.extPage;
      else if (r.topModule === "admin") state.adminSub[state.adminTab] = r.extPage;
    }
    if (r.openTask) {
      state.activeTaskId = r.openTask;
      state.isCreatingDraft = false;
      state.wizardStep = r.step || 6;
    } else if (r.topModule === "eval") {
      state.activeTaskId = null;
      state.isCreatingDraft = false;
    }
    render();
    // Several roadmap entries intentionally land on the same workspace.
    window.ModuleLabels?.locate(pageRef);
  }
  function nextHumanBatchKey() {
    const key = `HBK-${String(state.nextHumanBatchSeq).padStart(3, "0")}`;
    state.nextHumanBatchSeq += 1;
    return key;
  }
  function pendingTaskId() {
    return `TASK-2026-${String(state.nextTaskSeq).padStart(3, "0")}`;
  }
  function nextTaskId() {
    const id = pendingTaskId();
    state.nextTaskSeq += 1;
    return id;
  }
  function normalizeReceiptSource(str) {
    return String(str || "").trim().replace(/\s+/g, " ").replace(/[／|｜]+/g, "/").toUpperCase();
  }
  function onCaseSetMembersMutated(cs, reason) {
    if (!cs) return;
    cs.status = "草稿";
    cs.techConfirmedBy = null;
    cs.bizConfirmedBy = null;
    cs.techConfirmedDigest = null;
    cs.bizConfirmedDigest = null;
    cs.conflictDisclosed = false;
    cs.fullDigest = computeCaseSetFullDigest(cs);
    cs.hash = computeCaseSetHash(cs);
    if (reason) audit(`用例集 ${cs.id} 成员变更（${reason}）`, `重算指纹 ${cs.hash}，已有双签已清零`);
  }
  function openObjectVersionsModal(objId) {
    const obj = getObject(objId);
    obj.versions ||= [{ ver: obj.swVersion, status: "ACTIVE", pinned: true, verified: true, accessOk: obj.access, changeNote: "初始版本" }];
    let pendingToggleIdx = null;
    const drawModal = () => {
      const role = getRoleObj();
      const canManageVer = role.id === "eval_owner" || role.id === "admin";
      const canSubmitVer = canManageVer || role.id === "sys_tech";
      const frozenTasks = state.tasks.filter((t) => t.objectId === obj.id && t.planStatus === "已冻结");
      const draftTasks = state.tasks.filter((t) => t.objectId === obj.id && t.planStatus !== "已冻结");
      openModal(`
        <div class="modal-header"><h3>对象版本台账与停用影响 · ${esc(obj.name)}</h3><button class="icon-btn" id="m-close">✕</button></div>
        <div class="alert alert-info"><div><strong>影响与职责边界（FR-P02-01）：</strong>被测系统技术负责人（王工）可提交新版本候选资料（状态「待审核」，不自动切换当前版本）；版本审核生效、停用与恢复仅评测负责人（林工）或平台管理员（张工）可执行。停用旧版本后，<strong>${frozenTasks.length} 个已冻结旧任务</strong>保持只读追溯，<strong>${draftTasks.length} 个未冻结草稿</strong>禁止新绑定停用版本。</div></div>
        ${!canManageVer ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可有限操作：</strong>「${esc(role.name)}（${esc(role.title)}）」${role.id === "sys_tech" ? "仅可提交新版本候选资料（需由林工或张工审核后生效），暂不能直接生效、停用或恢复版本。" : "无权修改对象版本台账，请由评测负责人（林工）或平台管理员（张工）处理。"}</div></div>` : ""}
        <div class="table-wrap" style="margin-bottom:12px;">
          <table class="data-table" style="min-width:540px;">
            <thead><tr><th>版本号</th><th>接入／固定状态</th><th>引用任务明细</th><th>可用性</th><th>操作</th></tr></thead>
            <tbody>
              ${obj.versions.map((v, i) => {
                const vFrozen = frozenTasks.filter((t) => (t.objectVersion || obj.swVersion) === v.ver).map((t) => t.id);
                const vDraft = draftTasks.filter((t) => (t.objectVersion || obj.swVersion) === v.ver).map((t) => t.id);
                const isConfirming = pendingToggleIdx === i;
                const statusLabel = v.status === "RETIRED" ? "已停用（禁新绑）" : (v.status === "PENDING_APPROVAL" ? "待审核（被测方提交）" : "活跃可用");
                const statusTone = v.status === "RETIRED" ? "danger" : (v.status === "PENDING_APPROVAL" ? "warning" : "success");
                return `<tr>
                <td class="mono"><strong>${esc(v.ver)}</strong>${v.ver === obj.swVersion ? " " + badgeHtml("当前", "primary") : ""}<div class="muted" style="font-family:inherit;">${esc(v.changeNote || "—")}${v.submittedBy ? ` · 提交人：${esc(v.submittedBy)}` : ""}</div></td>
                <td>${esc(v.accessOk || "待验")}${v.pinned === false ? " · " + badgeHtml("未固定仅探索", "warning") : (v.verified === false ? " · " + badgeHtml("待重验", "warning") : "")}</td>
                <td class="muted">冻结：${esc(vFrozen.join(", ") || "无")}<br/>草稿：${esc(vDraft.join(", ") || "无")}</td>
                <td>${badgeHtml(statusLabel, statusTone)}</td>
                <td class="col-nowrap">
                  ${canManageVer
                    ? (v.status === "PENDING_APPROVAL"
                      ? `<button class="btn btn-primary btn-sm" data-ov-approve="${i}">审核生效（设待重验）</button>`
                      : (isConfirming
                        ? `<button class="btn btn-danger-outline btn-sm" data-ov-confirm="${i}">确认${v.status === "RETIRED" ? "恢复" : "停用"}</button> <button class="text-btn" id="ov-cancel-toggle">取消</button>`
                        : `<button class="text-btn" data-ov-toggle="${i}">${v.status === "RETIRED" ? "恢复可用" : "停用该版本"}</button>`))
                    : `<button class="text-btn" data-ov-toggle="${i}" disabled>仅林工/张工可操作</button>`}
                </td>
              </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
        <div class="fieldset-box">
          <div class="fieldset-title">${canManageVer ? "登记新对象版本（记录变更项与受影响接入面，须重验后方可用于正式/专项评测）" : (canSubmitVer ? "提交新版本候选资料（待林工/张工审核生效，不自动更改当前版本）" : "登记新对象版本（无权限）")}</div>
          <div class="form-grid">
            <div class="form-field"><label for="ov-new-ver">新版本号</label><input type="text" id="ov-new-ver" placeholder="例如：zhixing-v2.5.0-rc1" ${!canSubmitVer ? "disabled" : ""} /></div>
            <div class="form-field"><label for="ov-new-note">变更摘要</label><input type="text" id="ov-new-note" placeholder="如：更新网页 DOM 与流式解析器" ${!canSubmitVer ? "disabled" : ""} /></div>
          </div>
          <button class="btn btn-primary btn-sm" id="ov-add-ver" ${!canSubmitVer ? "disabled" : ""}>${canManageVer ? "+ 登记新版本并设为当前（标记待重验）" : "+ 提交新版本资料（待林工/张工审核）"}</button>
        </div>
        <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">关闭</button></div>
      `);
      document.getElementById("m-close").onclick = closeModal;
      document.getElementById("m-cancel").onclick = closeModal;
      const cancBtn = document.getElementById("ov-cancel-toggle");
      if (cancBtn) cancBtn.onclick = () => { pendingToggleIdx = null; drawModal(); };
      document.querySelectorAll("[data-ov-approve]").forEach((b) => {
        b.onclick = () => {
          if (!canManageVer) return;
          const v = obj.versions[Number(b.dataset.ovApprove)];
          v.status = "ACTIVE";
          v.accessOk = "变更待重验";
          obj.swVersion = v.ver;
          obj.status = "待接入验证";
          audit(`审核生效对象 ${obj.id} 候选版本 ${v.ver}（${role.name}）`, "已设为当前版本并标记待重验");
          render(); drawModal(); toast(`已审核生效版本 ${v.ver}（须完成对应接入方式重验后方可用于正式/专项）。`);
        };
      });
      document.querySelectorAll("[data-ov-toggle]").forEach((b) => {
        b.onclick = () => {
          if (!canManageVer) {
            audit(`越权修改对象版本 ${obj.id}（${role.name}）`, "403 阻断");
            return toast("您没有对象版本管理权限，请由评测负责人（林工）或平台管理员（张工）停用或恢复版本。");
          }
          pendingToggleIdx = Number(b.dataset.ovToggle);
          drawModal();
        };
      });
      document.querySelectorAll("[data-ov-confirm]").forEach((b) => {
        b.onclick = () => {
          if (!canManageVer) return;
          const v = obj.versions[Number(b.dataset.ovConfirm)];
          v.status = v.status === "RETIRED" ? "ACTIVE" : "RETIRED";
          pendingToggleIdx = null;
          audit(`${v.status === "RETIRED" ? "停用" : "恢复"}对象版本 ${obj.id} ${v.ver}`, "成功（旧冻结任务只读追溯不变）");
          render(); drawModal(); toast(`已${v.status === "RETIRED" ? "停用" : "恢复"}对象版本 ${v.ver}`);
        };
      });
      const addBtn = document.getElementById("ov-add-ver");
      if (addBtn) addBtn.onclick = () => {
        if (!canSubmitVer) {
          audit(`越权提交对象版本 ${obj.id}（${role.name}）`, "403 阻断");
          return toast("您没有权限提交或登记对象版本，请联系评测负责人（林工）或平台管理员（张工）。");
        }
        const ver = document.getElementById("ov-new-ver").value.trim();
        if (!ver) return toast("请输入新版本号");
        const note = document.getElementById("ov-new-note").value.trim() || "版本升级";
        const affectedModes = (note.includes("网页") || note.toLowerCase().includes("dom")) ? ["网页"] : [];
        if (canManageVer) {
          obj.versions.unshift({ ver, status: "ACTIVE", pinned: true, verified: false, verifiedModes: [], affectedModes, accessEvidence: [], accessOk: "变更待重验", changeNote: note, submittedBy: role.name });
          obj.swVersion = ver;
          obj.status = "待接入验证";
          audit(`登记对象 ${obj.id} 新版本 ${ver}`, "待接入验证（正式评测阻断直至对应接入方式重验通过）");
          render(); drawModal(); toast(`已登记新版本 ${ver}（标「变更待重验」，完成对应接入方式重验前禁止正式冻结）。`);
        } else {
          obj.versions.unshift({ ver, status: "PENDING_APPROVAL", pinned: true, verified: false, verifiedModes: [], affectedModes, accessEvidence: [], accessOk: "待审核与重验", changeNote: note, submittedBy: role.name });
          audit(`被测方 ${role.name} 提交对象 ${obj.id} 候选版本资料 ${ver}`, "PENDING_APPROVAL（未改当前版本，待林工/张工审核）");
          render(); drawModal(); toast(`已提交候选版本资料 ${ver}（状态「待审核」，未改变当前生效版本 ${obj.swVersion}）。`);
        }
      };
    };
    drawModal();
  }
  function parseEvidenceReceiptFields(t, source, recordIdInput, note, priorRescores) {
    const internalSet = collectPlatformInternalIdSet(t);
    const explicitRes = extractStructuredReceiptIds(recordIdInput, true, internalSet);
    const sourceRes = extractStructuredReceiptIds(source, false, internalSet);
    const boundCodes = Array.from(new Set([...explicitRes.codes, ...sourceRes.codes]));
    const rejectedInternal = Array.from(new Set([...explicitRes.rejectedInternal, ...sourceRes.rejectedInternal]));
    const noteRes = extractStructuredReceiptIds(note, false, internalSet);
    const noteCodes = [...noteRes.codes];
    for (const r of (priorRescores || [])) {
      const pCodes = Array.isArray(r.receiptCodes) && r.receiptCodes.length ? r.receiptCodes : extractStructuredReceiptIds(r.source, false, internalSet).codes;
      for (const pc of pCodes) {
        if (pc && hasExactReceiptToken(note, pc) && !noteCodes.includes(pc)) noteCodes.push(pc);
      }
    }
    const allCodes = Array.from(new Set([...boundCodes, ...noteCodes]));
    const sourceSystem = parseSourceSystemLabel(source, recordIdInput, internalSet);
    const displaySource = recordIdInput
      ? (source && !hasExactReceiptToken(source, recordIdInput) ? `${source} / ${recordIdInput}` : recordIdInput)
      : source;
    return { sourceSystem, displaySource, boundCodes, noteCodes, allCodes, rejectedInternal, internalSet };
  }
  function parseRunSeqFromId(runId) {
    const m = String(runId || "").match(/-(\d+)$/);
    return m ? Number(m[1]) : null;
  }
  function parseSourceSystemLabel(source, recordIdInput, internalSet) {
    const parts = String(source || "").split(/[\/／|｜]+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1) {
      const sysParts = parts.filter((p) => !/^RUN-[A-Z0-9-]+$/i.test(p) && extractStructuredReceiptIds(p, false, internalSet).codes.length === 0);
      return sysParts.join(" / ") || parts[0];
    }
    if (recordIdInput && source) return source.trim();
    if (extractStructuredReceiptIds(source, false, internalSet).codes.length === 0) return String(source || "").trim();
    return "独立归档服务";
  }
  function renderDupReqAlertHtml(t, dupReqTask, displayReqCode) {
    if (!dupReqTask) return "";
    return `
      <div class="alert alert-danger" id="dup-req-conflict-alert" data-error-code="DUPLICATE_REQ_CONFLICT">
        <div>
          <strong>需求编号重复，无法继续提交：</strong>需求编号 <span class="mono">${esc(String(displayReqCode || "").trim())}</span>（${esc(t.reqRev || "v1")}）已关联任务 <span class="mono">${esc(dupReqTask.id)}</span>（${esc(dupReqTask.name)} · 状态：${esc(dupReqTask.planStatus)}）。
          <div class="muted" style="margin-top:4px;">配置差异：${esc(describeTaskDiff(t, dupReqTask))}</div>
          <div style="margin-top:6px;">系统不会自动覆盖原任务配置。请修改当前需求编号，或直接打开原任务继续处理。</div>
        </div>
        <button class="btn btn-secondary btn-sm" id="btn-open-dup-req-task" data-dup-target="${esc(dupReqTask.id)}">打开原任务 ${esc(dupReqTask.id)}（放弃当前草稿）</button>
      </div>
    `;
  }
  function renderSpecialistsInner() {
    const groups = [
      { k: "p03", label: "模型评测（P03 · 6 页）", pages: [
        { k: "P03-UI-01", label: "模型任务总览" }, { k: "P03-UI-02", label: "来源与版本关系" },
        { k: "P03-UI-03", label: "效果配置与逐例结果" }, { k: "P03-UI-04", label: "量化对照" },
        { k: "P03-UI-05", label: "设备会话与测量" }, { k: "P03-UI-06", label: "结论与限制" },
      ]},
      { k: "p04", label: "自主 Agent（P04 · 4 页）", pages: [
        { k: "P04-UI-02", label: "车载分层结果" }, { k: "P04-UI-03", label: "多轮会话回放" },
        { k: "P04-UI-04", label: "多 Agent 调用图" }, { k: "P04-UI-06", label: "AI Factory 两层看板" },
      ]},
      { k: "p05", label: "工作流 Agent（P05 · 3 页）", pages: [
        { k: "P05-UI-01", label: "应用类型与可观测范围" }, { k: "P05-UI-04", label: "摘要对照" }, { k: "P05-UI-05", label: "抽取对照" },
      ]},
    ];
    const g = groups.find((x) => x.k === state.specGroup) || groups[0];
    if (!g.pages.some((p) => p.k === state.specSub)) state.specSub = g.pages[0].k;
    return `
      <div class="sub-pills">
        ${groups.map((x) => `<button class="sub-pill ${state.specGroup === x.k ? "active" : ""}" data-spec-group="${x.k}">${esc(x.label)}</button>`).join("")}
      </div>
      <div class="sub-pills">
        ${g.pages.map((p) => `<button class="sub-pill ${state.specSub === p.k ? "active" : ""}" data-spec-sub="${p.k}">${esc(p.label)}（${p.k}）</button>`).join("")}
      </div>
      ${window.AI_EVAL_EXT_MODULE.renderPage(state.specSub, extCtx())}
    `;
  }
  function sanitizeDraftAssetRefs(draftTask) {
    if (!draftTask) return [];
    const cleared = [];
    const isFormalLike = draftTask.tier !== "explore";
    const checkAsset = (asset) => {
      if (!asset) return null;
      if (isCaseSetQaSuspended(asset)) return "已因质量审核抽检异常暂停新引用，待评测负责人独立复核恢复";
      if (retired(asset)) return "已停用新引用";
      if (isFormalLike && !published(asset)) return "尚未正式发布，暂不可用于正式或专项任务";
      return null;
    };
    if (draftTask.suiteId) {
      const s = getSuite(draftTask.suiteId);
      const suiteBad = s ? (checkAsset(s) ? [s] : unavailable(s)) : [];
      if (s && suiteBad.length) {
        const hasQa = suiteBad.some(isCaseSetQaSuspended);
        cleared.push({
          kind: "套件",
          id: s.id,
          name: s.name || s.id,
          reason: hasQa ? "包含抽检异常暂停新引用的用例集，已清空且不登记为新引用" : "套件或所含资产已停用或未发布",
        });
        draftTask.suiteId = "";
        draftTask.bizInheritedFromSuite = false;
        draftTask.bizConfirmed = false;
      }
    }
    if (draftTask.datasetId) {
      const d = getDataset(draftTask.datasetId);
      const reason = checkAsset(d);
      if (reason) {
        cleared.push({ kind: "数据集", id: d.id, name: d.name || d.id, reason });
        draftTask.datasetId = "";
      }
    }
    if (draftTask.caseSetId) {
      const c = getCaseSet(draftTask.caseSetId);
      const reason = checkAsset(c);
      if (reason) {
        cleared.push({ kind: "用例集", id: c.id, name: c.name || c.id, reason });
        draftTask.caseSetId = "";
      }
    }
    if (Array.isArray(draftTask.caseSetIds) && draftTask.caseSetIds.length) {
      const kept = [];
      draftTask.caseSetIds.forEach((cid) => {
        const c = getCaseSet(cid);
        const reason = checkAsset(c);
        if (reason) cleared.push({ kind: "用例集", id: c.id, name: c.name || c.id, reason });
        else kept.push(cid);
      });
      draftTask.caseSetIds = kept;
    }
    if (Array.isArray(draftTask.metricIds) && draftTask.metricIds.length) {
      const kept = [];
      draftTask.metricIds.forEach((mid) => {
        const m = state.metrics.find((x) => x.id === mid);
        const reason = checkAsset(m);
        if (reason) cleared.push({ kind: "评测指标", id: m.id, name: m.name || m.id, reason });
        else kept.push(mid);
      });
      draftTask.metricIds = kept;
    }
    draftTask.clearedRefsNotice = cleared;
    return cleared;
  }
  function stripScopeIdPrefixes(str) {
    return String(str || "")
      .replace(/RUN-[A-Z0-9-]+/gi, " ")
      .replace(/TASK-[A-Z0-9-]+/gi, " ")
      .replace(/SNAP-[A-Z0-9-]+/gi, " ")
      .replace(/IMP-VERIFY-[A-Z0-9-]+/gi, " ")
      .replace(/IMP-(?!SMP-|CASE-)[A-Z0-9-]+/gi, " ")
      .replace(/FLOW-[A-Z0-9-]+/gi, " ");
  }
  function stripServiceVersionTokens(str) {
    return String(str || "").replace(/(?<![A-Za-z0-9_-])v\d+(?:\.\d+)*(?:-(?:rc|alpha|beta)\d*)?(?![A-Za-z0-9_-])/gi, " ");
  }
  function taskRootId(id) {
    return String(id || "").split("-R")[0];
  }
  function validateEvidenceReceiptSubmission(t, sampleId, scope, source, recordIdInput, note) {
    const isImportScope = scope.kind === "import_package";
    const priorRescores = (t.rescores || []).filter((r) => {
      if (!r || r.kind !== "RESCORE" || r.jobId) return false;
      if (isImportScope) {
        const rScopeKey = r.scopeKey || (r.importPackageId ? `IMPORT:${r.importPackageId}` : (r.runId || "LEGACY"));
        return rScopeKey !== scope.scopeKey && (!r.importPackageId || r.importPackageId !== scope.importPackageId);
      }
      return Boolean(r.runId && r.runId !== scope.runId);
    });
    const parsed = parseEvidenceReceiptFields(t, source, recordIdInput, note, priorRescores);
    const combinedText = `${source} ${recordIdInput} ${note}`;
    const mentionedRunIds = extractReceiptRunIds(combinedText);
    const mentionedSnapIds = extractSnapshotIds(combinedText);

    if (!source) {
      return {
        ok: false,
        code: "EVIDENCE_SOURCE_MISSING",
        auditDetail: `EVIDENCE_SOURCE_MISSING / 422 · 独立来源为空（记录号「${recordIdInput || "空"}」），缺少可核验的来源系统`,
        message: `请填写独立来源系统（如「归档服务」或「归档服务 / ${isImportScope ? "ARC-104" : "A-002"}」），未写明独立来源时无法采信。`,
      };
    }

    if (isImportScope) {
      if (mentionedRunIds.length) {
        return {
          ok: false,
          code: "IMPORT_MODE_NO_DIRECT_EXECUTION",
          auditDetail: `IMPORT_MODE_NO_DIRECT_EXECUTION / 409 · 外部已有记录任务禁止绑定平台运行编号 ${mentionedRunIds[0]}`,
          message: `外部已有记录模式不虚构平台运行，禁止填写运行编号 ${mentionedRunIds[0]}；请提供归属回传包 ${scope.importPackageId}（流水 ${scope.importFlowId || "—"}）的独立归档记录号，或通过 离线评测 补交核验新回传包。`,
        };
      }
      const curPkgUpper = String(scope.importPackageId || "").toUpperCase();
      const curFlowUpper = String(scope.importFlowId || "").toUpperCase();
      const curPkgTail = parseRunSeqFromId(scope.importPackageId);
      const mentionedPkgs = extractImportPkgIds(combinedText, t);
      const wrongPkg = mentionedPkgs.find((p) => p !== curPkgUpper);
      if (wrongPkg) {
        return {
          ok: false,
          code: "EVIDENCE_PACKAGE_CONFLICT",
          auditDetail: `EVIDENCE_PACKAGE_CONFLICT / 409 · 回执指向回传包 ${wrongPkg}，与当前采信包 ${scope.importPackageId} 不符`,
          message: `这份回执指向回传包 ${wrongPkg}，与当前采信包 ${scope.importPackageId}（流水 ${scope.importFlowId || "—"}）不符；请补充属于 ${scope.importPackageId} 的独立归档记录，或通过 离线评测 补交核验新回传包。`,
        };
      }
      const mentionedFlows = extractImportFlowIds(combinedText);
      const wrongFlow = curFlowUpper ? mentionedFlows.find((f) => f !== curFlowUpper) : null;
      if (wrongFlow) {
        return {
          ok: false,
          code: "EVIDENCE_PACKAGE_CONFLICT",
          auditDetail: `EVIDENCE_PACKAGE_CONFLICT / 409 · 回执指向流水 ${wrongFlow}，与当前流水 ${scope.importFlowId} 不符`,
          message: `这份回执指向流水 ${wrongFlow}，与当前采信包 ${scope.importPackageId}（流水 ${scope.importFlowId}）不符；请补充属于当前包的独立归档记录，或通过 离线评测 补交核验新回传包。`,
        };
      }
      for (const snapIdUpper of mentionedSnapIds) {
        const hit = findSnapshotRecordById(snapIdUpper);
        if (hit && ((hit.snap.importPackageId && String(hit.snap.importPackageId).toUpperCase() !== curPkgUpper) || hit.task.id !== t.id)) {
          return {
            ok: false,
            code: "EVIDENCE_PACKAGE_CONFLICT",
            auditDetail: `EVIDENCE_PACKAGE_CONFLICT / 409 · 回执指向历史快照 ${hit.snap.id}（归属 ${hit.snap.importPackageId || hit.task.id}），与当前采信包 ${scope.importPackageId} 不符`,
            message: `这份回执指向历史快照 ${hit.snap.id}（归属回传包 ${hit.snap.importPackageId || hit.task.id}），与当前采信包 ${scope.importPackageId}（流水 ${scope.importFlowId || "—"}）不符；请补充属于 ${scope.importPackageId} 的独立归档记录，或通过 离线评测 补交核验新回传包。`,
          };
        }
      }
      for (const r of priorRescores) {
        const priorCodes = Array.isArray(r.receiptCodes) && r.receiptCodes.length ? r.receiptCodes : extractStructuredReceiptIds(r.source, false, parsed.internalSet).codes;
        const codeOverlap = parsed.allCodes.find((c) => priorCodes.includes(c));
        const exactSameWithCodes = Boolean(parsed.boundCodes.length && normalizeReceiptSource(parsed.displaySource) === normalizeReceiptSource(r.source));
        if (codeOverlap || exactSameWithCodes) {
          const oldPkgLabel = r.importPackageId
            ? `回传包 ${r.importPackageId}${r.importFlowId ? `（流水 ${r.importFlowId}${r.importVerifyId ? ` · 核验 ${r.importVerifyId}` : ""}）` : ""}`
            : `历史记录（${r.snapshotId || r.runId || "先前批次"}）`;
          return {
            ok: false,
            code: "EVIDENCE_RECEIPT_PACKAGE_CONFLICT",
            auditDetail: `EVIDENCE_RECEIPT_PACKAGE_CONFLICT / 409 · 记录号「${codeOverlap || parsed.displaySource}」已归属 ${oldPkgLabel}，拒绝跨包绑定至 ${scope.importPackageId}`,
            message: `这份回执（记录号 ${codeOverlap || parsed.displaySource}）已归属 ${oldPkgLabel}，不可跨包用于当前回传包 ${scope.importPackageId}（流水 ${scope.importFlowId || "—"}）；请补充属于 ${scope.importPackageId} 的新独立归档记录号，或通过 离线评测 补交核验新回传包。`,
          };
        }
      }
      const tailMentions = extractImportPackageTailNums(combinedText);
      const wrongTail = curPkgTail != null ? tailMentions.find((n) => n !== curPkgTail) : null;
      if (wrongTail != null && !tailMentions.includes(curPkgTail)) {
        const tailStr = String(wrongTail).padStart(2, "0");
        return {
          ok: false,
          code: "EVIDENCE_PACKAGE_CONFLICT",
          auditDetail: `EVIDENCE_PACKAGE_CONFLICT / 409 · 补证依据指向回传包 ${tailStr}，与当前采信包 ${scope.importPackageId} 不符`,
          message: `这份回执说明指向回传包 ${tailStr}，与当前采信包 ${scope.importPackageId}（流水 ${scope.importFlowId || "—"}）不符；请补充属于 ${scope.importPackageId} 的独立归档记录，或通过 离线评测 补交核验新回传包。`,
        };
      }
      if (!parsed.boundCodes.length) {
        if (parsed.rejectedInternal.length) {
          return {
            ok: false,
            code: "EVIDENCE_INVALID_INTERNAL_ID",
            auditDetail: `EVIDENCE_INVALID_INTERNAL_ID / 422 · 「${parsed.rejectedInternal[0]}」属于平台内部样本/作业/接口标识，不可充当独立回执编号`,
            message: `「${parsed.rejectedInternal[0]}」属于平台内部样本、作业或接口标识，不能充当独立归档回执编号；请填写独立来源系统与归属回传包 ${scope.importPackageId} 的独立归档记录号（如 归档服务 / ARC-104）。`,
          };
        }
        return {
          ok: false,
          code: "EVIDENCE_RECORD_ID_MISSING",
          auditDetail: `EVIDENCE_RECORD_ID_MISSING / 422 · 仅填来源「${source}」，缺少可绑定当前回传包 ${scope.importPackageId} 的独立记录号`,
          message: `请提供可核验的独立归档记录编号（如 ARC-104，可在「独立记录号」填写或在「独立来源」中以「归档服务 / ARC-104」写明），仅填来源系统名称或版本号无法证明归属回传包 ${scope.importPackageId}。`,
        };
      }
      const samePkgOtherSample = (t.rescores || []).find((r) => {
        if (!r || r.kind !== "RESCORE" || r.jobId || !r.sampleId) return false;
        if (String(r.sampleId).toUpperCase() === String(sampleId || "").toUpperCase()) return false;
        if (r.importPackageId !== scope.importPackageId) return false;
        const pCodes = Array.isArray(r.receiptCodes) ? r.receiptCodes : [];
        return parsed.allCodes.some((c) => pCodes.includes(c));
      });
      if (samePkgOtherSample) {
        return {
          ok: false,
          code: "EVIDENCE_SAMPLE_CONFLICT",
          auditDetail: `EVIDENCE_SAMPLE_CONFLICT / 409 · 记录号已用于同包另一条目 ${samePkgOtherSample.sampleId}，拒绝复用至当前待补条目 ${sampleId}`,
          message: `该独立记录号已用于同回传包的另一条目 ${samePkgOtherSample.sampleId}，不可复用至当前待补证条目 ${sampleId}；请补充归属 ${sampleId} 的独立归档记录号。`,
        };
      }
      const sampleConflict = findSampleOwnershipConflict(t, sampleId, combinedText);
      if (sampleConflict) {
        const conflictDesc = sampleConflict.conflictTitle ? `${sampleConflict.conflictId}（${sampleConflict.conflictTitle}）` : sampleConflict.conflictId;
        const targetDesc = sampleConflict.targetTitle ? `${sampleConflict.targetId}（${sampleConflict.targetTitle}）` : sampleConflict.targetId;
        return {
          ok: false,
          code: "EVIDENCE_SAMPLE_CONFLICT",
          auditDetail: `EVIDENCE_SAMPLE_CONFLICT / 409 · 回执依据指向另一条目 ${sampleConflict.conflictId}，与当前待补证条目 ${sampleConflict.targetId} 不符`,
          message: `这份回执说明指向另一条目 ${conflictDesc}，与当前待补证条目 ${targetDesc} 不符；不能用其他条目的回执放行当前缺项，请补充明确归属 ${sampleConflict.targetId} 的独立归档记录。`,
        };
      }
      return { ok: true, parsed };
    }

    // Platform execution run scope (e.g. TASK-2026-004 OBS-004)
    const curRunUpper = String(scope.runId || "").toUpperCase();
    const curRound = parseRunSeqFromId(scope.runId) || t.runSeq || 1;
    const wrongRunId = mentionedRunIds.find((rid) => rid !== curRunUpper);
    if (wrongRunId) {
      const oldRound = parseRunSeqFromId(wrongRunId) || 1;
      return {
        ok: false,
        code: "EVIDENCE_RECEIPT_RUN_CONFLICT",
        auditDetail: `EVIDENCE_RECEIPT_RUN_CONFLICT / 409 · 回执归属第 ${oldRound} 次运行（${wrongRunId}），拒绝绑定至第 ${curRound} 次运行（${scope.runId}）`,
        message: `这份回执属于第 ${oldRound} 次运行（${wrongRunId}），请补充第 ${curRound} 次运行（${scope.runId}）的归档记录。`,
      };
    }
    for (const snapIdUpper of mentionedSnapIds) {
      const hit = findSnapshotRecordById(snapIdUpper);
      if (hit && ((hit.snap.runId && String(hit.snap.runId).toUpperCase() !== curRunUpper) || hit.task.id !== t.id)) {
        const oldRound = parseRunSeqFromId(hit.snap.runId) || 1;
        return {
          ok: false,
          code: "EVIDENCE_RECEIPT_RUN_CONFLICT",
          auditDetail: `EVIDENCE_RECEIPT_RUN_CONFLICT / 409 · 回执指向历史快照 ${hit.snap.id}（归属 ${hit.snap.runId || hit.task.id}），拒绝绑定至 ${scope.runId}`,
          message: `这份回执指向历史快照 ${hit.snap.id}（属于第 ${oldRound} 次运行 ${hit.snap.runId || ""}），请补充第 ${curRound} 次运行（${scope.runId}）的新归档记录号。`,
        };
      }
    }
    for (const r of priorRescores) {
      const priorCodes = Array.isArray(r.receiptCodes) && r.receiptCodes.length ? r.receiptCodes : extractStructuredReceiptIds(r.source, false, parsed.internalSet).codes;
      const codeOverlap = parsed.allCodes.find((c) => priorCodes.includes(c));
      const exactSameWithCodes = Boolean(parsed.boundCodes.length && normalizeReceiptSource(parsed.displaySource) === normalizeReceiptSource(r.source));
      if (codeOverlap || exactSameWithCodes) {
        const oldRound = parseRunSeqFromId(r.runId) || r.runSeq || 1;
        return {
          ok: false,
          code: "EVIDENCE_RECEIPT_RUN_CONFLICT",
          auditDetail: `EVIDENCE_RECEIPT_RUN_CONFLICT / 409 · 记录号「${codeOverlap || parsed.displaySource}」已归属第 ${oldRound} 次运行（${r.runId} · 样本 ${r.sampleId || sampleId}），拒绝绑定至第 ${curRound} 次运行（${scope.runId}）`,
          message: `这份回执属于第 ${oldRound} 次运行（${r.runId} · 记录号 ${codeOverlap || parsed.displaySource}），请补充第 ${curRound} 次运行（${scope.runId}）的新归档记录号。`,
        };
      }
    }
    const roundMentions = Array.from(combinedText.matchAll(/第\s*(\d+)\s*次运行/g)).map((m) => Number(m[1]));
    const wrongRoundMention = roundMentions.find((n) => Number.isFinite(n) && n !== curRound);
    if (wrongRoundMention && !roundMentions.includes(curRound)) {
      const oldRunId = `RUN-${t.id}-${wrongRoundMention}`;
      return {
        ok: false,
        code: "EVIDENCE_RECEIPT_RUN_CONFLICT",
        auditDetail: `EVIDENCE_RECEIPT_RUN_CONFLICT / 409 · 补证依据指向第 ${wrongRoundMention} 次运行（${oldRunId}），拒绝绑定至第 ${curRound} 次运行（${scope.runId}）`,
        message: `这份回执属于第 ${wrongRoundMention} 次运行（${oldRunId}），请补充第 ${curRound} 次运行（${scope.runId}）的归档记录。`,
      };
    }
    if (!parsed.boundCodes.length) {
      if (parsed.rejectedInternal.length) {
        return {
          ok: false,
          code: "EVIDENCE_INVALID_INTERNAL_ID",
          auditDetail: `EVIDENCE_INVALID_INTERNAL_ID / 422 · 「${parsed.rejectedInternal[0]}」属于平台内部样本/作业/接口标识，不可充当独立回执编号`,
          message: `「${parsed.rejectedInternal[0]}」属于平台内部样本、作业或接口标识，不能充当独立归档回执编号；请填写独立来源系统与第 ${curRound} 次运行（${scope.runId}）的独立归档记录号（如 归档服务 / A-002）。`,
        };
      }
      return {
        ok: false,
        code: "EVIDENCE_RECORD_ID_MISSING",
        auditDetail: `EVIDENCE_RECORD_ID_MISSING / 422 · 仅填来源「${source}」（记录号「${recordIdInput || "空"}」），缺少可绑定至 ${scope.runId} 的独立归档记录号`,
        message: `请提供可核验的独立归档记录编号（如 A-002，可在「独立记录号」填写或在「独立来源」中以「归档服务 / A-002」写明），仅填来源系统名称或服务版本号无法证明归属第 ${curRound} 次运行（${scope.runId}）。`,
      };
    }
    const sameRunOtherSample = (t.rescores || []).find((r) => {
      if (!r || r.kind !== "RESCORE" || r.jobId || !r.sampleId) return false;
      if (String(r.sampleId).toUpperCase() === String(sampleId || "").toUpperCase()) return false;
      if (r.runId !== scope.runId) return false;
      const pCodes = Array.isArray(r.receiptCodes) ? r.receiptCodes : [];
      return parsed.allCodes.some((c) => pCodes.includes(c));
    });
    if (sameRunOtherSample) {
      return {
        ok: false,
        code: "EVIDENCE_SAMPLE_CONFLICT",
        auditDetail: `EVIDENCE_SAMPLE_CONFLICT / 409 · 记录号已用于本次运行另一条目 ${sameRunOtherSample.sampleId}，拒绝复用至当前待补条目 ${sampleId}`,
        message: `该独立记录号已用于本次运行的另一条目 ${sameRunOtherSample.sampleId}，不可复用至当前待补证条目 ${sampleId}；请补充归属 ${sampleId} 的独立归档记录号。`,
      };
    }
    const sampleConflict = findSampleOwnershipConflict(t, sampleId, combinedText);
    if (sampleConflict) {
      const conflictDesc = sampleConflict.conflictTitle ? `${sampleConflict.conflictId}（${sampleConflict.conflictTitle}）` : sampleConflict.conflictId;
      const targetDesc = sampleConflict.targetTitle ? `${sampleConflict.targetId}（${sampleConflict.targetTitle}）` : sampleConflict.targetId;
      return {
        ok: false,
        code: "EVIDENCE_SAMPLE_CONFLICT",
        auditDetail: `EVIDENCE_SAMPLE_CONFLICT / 409 · 回执依据指向另一条目 ${sampleConflict.conflictId}，与当前待补证条目 ${sampleConflict.targetId} 不符`,
        message: `这份回执说明指向另一条目 ${conflictDesc}，与当前待补证条目 ${targetDesc} 不符；不能用其他条目的回执放行当前缺项，请补充明确归属 ${sampleConflict.targetId}（${scope.runId}）的独立归档记录。`,
      };
    }
    return { ok: true, parsed };
  }

  // Version availability governs new references only. The ID in each fixture identifies a fixed version.
  function auditLabel(value) {
    return String(value).replaceAll("RECONCILING","异常核查").replaceAll("op011","离线评测")
      .replaceAll("EVIDENCE_SAMPLE_CONFLICT","证据条目冲突").replaceAll("reason_codes=","判定原因：")
      .replaceAll("MISSING_REQUIRED_RESULT","缺少必测结果").replaceAll("MANDATORY_FAILURE_PRESENT","强制项未通过");
  }
  function audit(action, outcome) {
    state.auditLogs.unshift({ time: new Date().toLocaleString("zh-CN"), actor: getRoleObj().name, action, outcome });
  }
  function published(a) { return a && (!a.status || a.status === "已发布"); }
  function retired(a) { return a?.availability === "RETIRED"; }
  function selectable(a) { return published(a) && !retired(a) && !isCaseSetQaSuspended(a); }
  function catalogAsset(id){return currentAsset(id);}
  function referenceIds(item) {
    const suite = getSuite(item.suiteId);
    return [...new Set([item.executorId,...(item.metricIds || []).map(id => item.scoring?.[id]).filter(row => row && row.mode !== "人工").map(row => row.scorer),item.suiteId, item.datasetId, item.caseSetId, ...(item.caseSetIds || []),
      ...(item.metricIds || []), ...(suite ? referenceIds(suite) : [])].filter(Boolean))];
  }
  function unavailable(item) {
    const res = [item.id, ...referenceIds(item)].map(catalogAsset).filter((a) => retired(a) || isCaseSetQaSuspended(a));
    if (item && item.objectId && item.objectVersion && isObjVersionRetired(item.objectId, item.objectVersion)) {
      res.push({ id: item.objectVersion, name: `对象版本 ${item.objectVersion}` });
    }
    return res;
  }
  function canBind(item) {
    if (item && ((!item.datasetId && !item.caseSetId) || !item.metricIds?.length)) {
      toast("缺少可引用的数据集／用例集（至少选一项）或指标，请先补齐。");
      return false;
    }
    const bad = item ? unavailable(item) : [];
    if (!item || bad.length) {
      const hasQaSuspended = bad.some(isCaseSetQaSuspended);
      toast(hasQaSuspended
        ? "关联用例集已被质量审核抽检退回复核，在评测负责人独立复核恢复前不可新绑定或冻结。"
        : "关联版本已停用，不可新绑定。请更换版本或恢复新引用。");
      return false;
    }
    return true;
  }
  function availabilityLabel(item) {
    if (isCaseSetQaSuspended(item)) return "（抽检异常暂停新引用，待林工复核）";
    return retired(item) ? "（已停用，不可新绑定）" : "";
  }
  const LICENSE_TRUTH_TABLE = {
    "MIT": { commercialAllowed: true, noticeRequired: true, label: "MIT 开源" },
    "Apache-2.0": { commercialAllowed: true, noticeRequired: true, label: "Apache-2.0" },
    "MPL-2.0": { commercialAllowed: true, noticeRequired: true, label: "MPL-2.0" },
    "CC-BY-4.0": { commercialAllowed: true, noticeRequired: true, label: "CC-BY-4.0" },
    "ODC-By": { commercialAllowed: true, noticeRequired: true, label: "ODC-By" },
    "CC-BY-NC-4.0": { commercialAllowed: false, noticeRequired: true, label: "CC-BY-NC-4.0（非商用）" },
    "CC-BY-NC-SA-4.0": { commercialAllowed: false, noticeRequired: true, label: "CC-BY-NC-SA-4.0（非商用）" },
    "OTHER_RESTRICTED": { commercialAllowed: false, noticeRequired: true, label: "受限/非商用" },
    "PROPRIETARY_INTERNAL": { commercialAllowed: true, noticeRequired: false, label: "内部自研" },
    "SYNTHETIC_INTERNAL": { commercialAllowed: true, noticeRequired: false, label: "内部合成" },
  };
  function validateBundleManifestJson(raw) {
    const text = String(raw || "").trim();
    if (!text) return { ok: false, error: "INVALID_BUNDLE_MANIFEST：多容器制品清单内容不能为空" };
    if (/(?:^|["'\s{,])(API_KEY|PASSWORD|SECRET|TOKEN|PRIVATE_KEY)\b/i.test(text)) {
      return { ok: false, error: "INVALID_BUNDLE_MANIFEST（422）：清单疑似包含明文密钥/口令键名，严禁随清单上传，请移除 .env 敏感字段" };
    }
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) {
      return { ok: false, error: "INVALID_BUNDLE_MANIFEST（422）：JSON 语法解析失败，请核对格式" };
    }
    if (!parsed || !Array.isArray(parsed.containers) || !parsed.containers.length) {
      return { ok: false, error: "INVALID_BUNDLE_MANIFEST（422）：containers[] 至少包含 1 项容器镜像摘要" };
    }
    for (const c of parsed.containers) {
      const digest = String(c.repo_digest || "");
      const img = String(c.image_ref || "");
      if (/:latest\b|:main\b/i.test(img) || !/^sha256:[0-9a-f]{64}$/.test(digest)) {
        return { ok: false, error: `INVALID_BUNDLE_MANIFEST（422）：容器「${c.service_name || img || "未命名"}」缺少 64 位 sha256 摘要或使用了 :latest 标签` };
      }
    }
    const bytes = new TextEncoder().encode(text);
    const sha = WalkthroughContracts.sha256(bytes);
    return { ok: true, sha256: sha, containers: parsed.containers };
  }
  function companionEnvProblem(t) {
    if (!t || pathOf(t) !== paths[0]) return "";
    const obj = getObject(t.objectId);
    const ds = t.datasetId ? getDataset(t.datasetId) : null;
    const needed = Boolean(t.companionEnvEnabled || obj?.requiresCompanionEnv || ds?.requiresCompanionEnv);
    if (!needed) return "";
    if (!t.companionEnvId) return "COMPANION_ENV_REQUIRED（422）：当前在线任务已声明依赖外部配套环境，请先在第①步绑定仿真环境或只读快照库";
    const cenv = (state.companionEnvs || []).find(e => e.id === t.companionEnvId);
    if (!cenv) return "COMPANION_ENV_REQUIRED（422）：所选配套环境不存在或已停用";
    const reqRole = obj?.requiredCompanionRole || ds?.requiredCompanionRole || "";
    if (reqRole && cenv.envRole !== reqRole) return `COMPANION_ENV_ROLE_MISMATCH（422）：需要角色 ${reqRole}，当前绑定为 ${cenv.envRole}`;
    if (cenv.probeStatus !== "UP") return `COMPANION_ENV_PROBE_FAILED（422）：配套环境「${cenv.name}」健康探针未通过，已阻断在线启动（可补齐环境或切换离线评测）`;
    return "";
  }
  function datasetOption(d, selectedId) {
    const ncBlocked = d.commercialAllowed === false;
    const noGtTag = d.hasGroundTruth === false ? " · 无真值盲评池" : "";
    const reason = ncBlocked
      ? "（非商用许可 · 商用项目禁选 403）"
      : published(d) ? (availabilityLabel(d) || "（已发布）") : `（${esc(d.status)}，须先验证、确认并发布）`;
    return `<option value="${esc(d.id)}" ${selectedId === d.id ? "selected" : ""} ${(!selectable(d) || ncBlocked) ? "disabled" : ""}>${esc(d.name)}${reason}（${d.samples} 样本 · ${esc(d.govTag)}${noGtTag} · ${esc(frontLabelOf(d))}）</option>`;
  }
  function versionButton(item) {
    if (!published(item)) return "";
    return `<button class="text-btn" data-impact="${esc(item.id)}">版本与引用反查</button>
      ${retired(item) ? badgeHtml("已停用新引用", "warning") : ""}`;
  }
  function dialog(title, body, action, submit) {
    openModal(`<div class="modal-header"><h3>${esc(title)}</h3><button class="text-btn" id="review-close">关闭</button></div>
      <div class="review-detail">${body}</div><div id="review-warning" role="alert"></div>
      ${action ? `<div class="modal-footer"><button id="review-submit" class="btn btn-primary">${esc(action)}</button></div>` : ""}`);
    document.getElementById("review-close").onclick = closeModal;
    if (action) document.getElementById("review-submit").onclick = submit;
  }
  function warn(msg, code = "") {
    const el = document.getElementById("review-warning");
    if (!el) return;
    if (code) el.dataset.errorCode = code;
    else delete el.dataset.errorCode;
    el.textContent = msg;
    el.setAttribute("tabindex", "-1");
    try { el.scrollIntoView({ block: "nearest", behavior: "instant" }); } catch (_) {}
    try { el.focus({ preventScroll: true }); } catch (_) {}
  }
  function showImpact(id, confirm = false) {
    if (!canAccessAssetCatalog()) {
      openAssetAccessDeniedModal("impact");
      return;
    }
    const item = catalogAsset(id);
    if (!published(item)) return;
    const change = retired(item) ? "恢复新引用" : "停用新引用";
    const hits = row => referenceIds(row).includes(id);
    const suites = state.suites.filter(hits);
    const tasks = state.tasks.filter(hits).filter(t => !isTaskRevoked(t.id));
    const versions = versionCollections().flat().filter(v=>(v.stable||v.id)===(item.stable||item.id));
    const list = (rows, describe) => rows.length ? "<ul>" + rows.map(x => "<li>" + esc(describe(x)) + "</li>").join("") + "</ul>" : "<p>无可见引用</p>";
    const manage = state.currentRole === "eval_owner";
    dialog(confirm ? "确认" + change : "版本历史与引用反查", `
      <strong>${esc(item.name)} · ${esc(id)}</strong>
      <h4>版本历史</h4>${list(versions,v => [v.id,v.version || v.hash || "v1",v.status || "已发布",availabilityLabel(v)].join(" "))}
      <h4>引用套件</h4>${list(suites,s => s.id + " · " + s.name + " · " + s.status)}
      <h4>引用任务（含通过套件引用）</h4>${list(tasks,t => t.id + " · " + t.name + " · " + t.planStatus)}
      <p>${confirm ? "仅调整当前版本的新引用资格，已冻结的任务和历史快照保持不变。" :
        manage ? "停用后，包含该版本的套件也不能用于新任务。" : "请由评测负责人管理新引用资格。"}</p>`,
      manage ? (confirm ? "确认" : "") + change : "", () => {
        if (state.currentRole !== "eval_owner") return warn("仅评测负责人可操作");
        if (!confirm) return showImpact(id, true);
        item.availability = retired(item) ? "ACTIVE" : "RETIRED";
        audit(change, id + " · " + item.availability);
        closeModal(); render(); toast(change + "已生效");
      });
  }
  function ownsTask(t, key, actor = getRoleObj()) {
    if (!t || !actor) return false;
    const binding = state.taskBindings.find(b => b.taskId === t.id);
    return binding ? binding.active && binding[key] === actor.name : actor.id === t[key + "Id"];
  }
  function taskWriter(t) {
    return readable() && !state.demoFlags.noWrite && ownsTask(t, "evalOwner");
  }
  function taskPermissionError(taskId, roleId, action) {
    const task = getTask(taskId), actor = ROLES.find(r => r.id === roleId);
    if (!task || !actor) return "任务或账号不存在";
    if (isTaskRevoked(taskId)) return "任务权限绑定已被管理员撤销";
    const tech = ownsTask(task, "evalOwner", actor);
    const biz = ownsTask(task, "bizOwner", actor);
    if (action === "freeze") return tech ? "" : "未绑定为本任务的评测负责人，不能冻结方案";
    if (action === "accept") return biz ? "" : "未绑定为本任务的业务负责人，不能验收";
    if (action === "export") return tech || biz ? "" : "未绑定为业务或评测负责人，无报告导出权限";
    if (action === "sealed_ref") return tech || biz ? "" : "无权查看封存参考数据";
    return "未授权的操作";
  }
  function hasSnapshot(t) {
    return t.tier !== "explore" && t.planStatus === "已冻结" && t.runStatus === "已完成" &&
      !!t.snapshotId && t.snapshots?.at(-1)?.id === t.snapshotId;
  }
  function resetAcceptance(t) {
    t.acceptanceDecision = null; t.acceptanceBy = null; t.acceptanceNote = ""; t.acceptanceSnapshotId = null;
  }
  const reasonLabel = code => ({ MISSING_REQUIRED_RESULT: "存在未锁定必测项", MANDATORY_FAILURE_PRESENT: "存在有效强制失败项" }[code] || code);
  function recoveryAdvice(samples) {
    if (samples.some(s => s.missingSource === "manual"))
      return "人工评审尚未锁定，暂不能放行。须按本轮任务和必测编号逐项核对证据及锁定记录，模拟运行回执不能替代人工评审。";
    if (samples.some(s => s.missingSource === "run"))
      return "本轮缺少回执，暂不能放行。请回到第⑤步，选择「发起新一轮独立运行」并收齐本轮回执。";
    if (samples.some(s => s.missingSource === "manifest"))
      return "本包缺少必测记录，暂不能放行。请使用新流水号补交完整回传包，核验后在第⑤步采信。";
    return "";
  }
  function verdictStats(samples, valid = s => s.validity === "有效") {
    const missingCount = samples.filter(s => !valid(s)).length;
    const blockFailCount = samples.filter(s => valid(s) && s.currScore.includes("不通过")).length;
    const reasonCodes = [];
    if (missingCount) reasonCodes.push("MISSING_REQUIRED_RESULT");
    if (blockFailCount) reasonCodes.push("MANDATORY_FAILURE_PRESENT");
    return {missingCount,blockFailCount,reasonCodes};
  }
  function publishSnapshot(t, reason, meta = {}) {
    if (!t || isTaskRevoked(t.id) || t.tier === "explore" || t.planStatus !== "已冻结" || t.runStatus !== "已完成") return;
    const last = t.snapshots.at(-1);
    const snapRevNum = t.snapshots.length + 1;
    const snapRev = `r${snapRevNum}`;
    const id = `SNAP-${t.id}-${snapRev}`;
    const isImpSnap = isOfflineImportMode(t);
    if (snapRevNum === 1) {
      t.autoScoreAttempt = 1;
      if (isImpSnap) {
        t.activeRunId = null;
        t.lastCompletedRunId = null;
      } else {
        t.runSeq = t.runSeq || 1;
        t.activeRunId = t.activeRunId || `RUN-${t.id}-${t.runSeq}`;
        t.lastCompletedRunId = t.activeRunId;
      }
    } else {
      if (!t.autoScoreAttempt) t.autoScoreAttempt = 1;
      if (meta.incrementAutoAttempt) t.autoScoreAttempt += 1;
    }
    const specHb = t.tier === "special" ? findSpecialHumanBatch(t) : null;
    const specValid = t.tier === "special" ? isSpecialDoubleBlindValid(t) : false;
    const manualHb = state?.humanBatches?.find((x) => x.taskId === t.id && x.caseCode === "CASE-OFF-002") || null;
    let manualProvenance = null;
    if (t.manualCaseDone && manualHb) {
      manualProvenance = {
        batchId: manualHb.id,
        round: manualHb.round || 1,
        lockedBy: manualHb.lockedBy || "周经理",
        rater1Verdict: manualHb.rater1Verdict || "通过",
        rater2Verdict: manualHb.rater2Verdict || "—",
        arbiterVerdict: manualHb.arbiterVerdict || "无需仲裁",
        finalVerdict: manualHb.arbiterVerdict || manualHb.rater1Verdict || "通过",
        state: manualHb.state || "已锁定",
      };
    } else if (t.tier === "special" && specValid && specHb) {
      manualProvenance = {
        batchId: specHb.id,
        round: specHb.round || 1,
        lockedBy: specHb.lockedBy || "周经理",
        rater1Verdict: specHb.rater1Verdict || "通过",
        rater2Verdict: specHb.rater2Verdict || "—",
        arbiterVerdict: specHb.arbiterVerdict || "无需仲裁",
        finalVerdict: specHb.arbiterVerdict || specHb.rater1Verdict || "通过",
        state: specHb.state || "已锁定",
      };
    }
    t.snapshots.push({ id, supersedes: last?.id || null, reason, revision: t.revision,
      snapshotRevision: snapRev,
      runId: isImpSnap ? null : (t.activeRunId || `RUN-${t.id}-${t.runSeq || 1}`),
      triggerType: meta.triggerType || (snapRevNum === 1 ? "initial_run" : "update"),
      importPackageId: isImpSnap ? (t.evidenceImportId || null) : null,
      importFlowId: isImpSnap ? (meta.importFlowId || null) : null,
      importVerifyId: isImpSnap ? (meta.importVerifyId || null) : null,
      importDigest: isImpSnap ? (meta.importDigest || null) : null,
      autoAttempt: t.autoScoreAttempt,
      rescoreJobId: meta.rescoreJobId || null,
      manualProvenance,
      verdictRuleVersion: t.verdictRuleVersion, ...verdictStats(t.samples),
      verdict: t.verdict, latency: t.observation?.latency, cost: t.observation?.cost, samples: structuredClone(t.samples), taskId: t.id,
      specialDoubleBlindBatchId: specHb?.id || null,
      specialDoubleBlindRound: specHb?.round || null,
      specialDoubleBlindVerdict: specValid ? (specHb?.arbiterVerdict || specHb?.rater1Verdict || null) : null });
    if (isImpSnap && t.evidenceImportId) {
      t.consumedImportIds = Array.from(new Set([...(t.consumedImportIds || []), t.evidenceImportId]));
    }
    t.snapshotId = id;
    resetAcceptance(t);
  }
  function refreshManualResult(t, customReason, meta = {}) {
    if (!t || isTaskRevoked(t.id)) return;
    const before = JSON.stringify({ samples: t.samples, verdict: t.verdict });
    recomputeTaskVerdict(t);
    const after = JSON.stringify({ samples: t.samples, verdict: t.verdict });
    if (before !== after) publishSnapshot(t, customReason || "人工评审锁定状态变化", { triggerType: meta.triggerType || "manual_lock", incrementAutoAttempt: false });
  }
  function snapshotList(t) {
    const rows = [...(t.historySnapshots || []), ...t.snapshots].filter((x) => !isTaskRevoked(x.taskId));
    if (!rows.length) return "";
    return `<details class="card snapshot-history"><summary>${hasPublishedSnapshot(t) ? "快照历史链" : "只读查看上一修订历史快照"}（${rows.length}）</summary>
      ${rows.slice().reverse().map((x) => `<article><strong>${esc(x.id)} · ${esc(x.revision)} · ${esc(x.verdict)}</strong>
          <p>快照版本 ${esc(x.snapshotRevision || "r1")} · 自动执行 #${x.autoAttempt || 1}${x.manualProvenance ? ` · 人工批次 ${esc(x.manualProvenance.batchId)} 第 ${x.manualProvenance.round} 轮已锁（${esc(x.manualProvenance.lockedBy)}）` : ""} · ${esc(x.reason || "")}${x.supersedes ? " · 替代原快照（supersedes " + esc(x.supersedes) + "）" : ""}</p>
          ${x.samples.map((s) => `<p>${esc(s.id)} · ${esc(s.title)} · ${esc(s.currScore)} · ${esc(s.reason)}</p>`).join("")}
          ${(t.acceptances || []).filter((a) => a.snapshotId === x.id).map((a) => `<p>业务验收 · ${esc(a.actor)} · ${esc(a.decision)} · ${esc(a.note)}</p>`).join("")}
      </article>`).join("")}</details>`;
  }
  function supplementEvidence(t, idx) {
    const sample = t.samples[idx], before = t.snapshotId;
    const isImportTask = isOfflineImportMode(t);
    const curSnap = t.snapshots?.at(-1) || null;
    const impPkgId = isImportTask ? (curSnap?.importPackageId || t.evidenceImportId || null) : null;
    const impRecord = impPkgId ? state.evidenceImports.find((x) => x.id === impPkgId) : null;
    const impFlowId = isImportTask ? (curSnap?.importFlowId || impRecord?.flowId || null) : null;
    const impVerifyId = isImportTask ? (curSnap?.importVerifyId || (impPkgId ? `IMP-VERIFY-${impPkgId}` : null)) : null;
    const impDigest = isImportTask ? (curSnap?.importDigest || impRecord?.digest || null) : null;
    const targetRunId = isImportTask ? null : (t.lastCompletedRunId || t.activeRunId || `RUN-${t.id}-${t.runSeq || 1}`);
    const scope = isImportTask
      ? {
        kind: "import_package",
        scopeKey: `IMPORT:${impPkgId || "NONE"}:${impFlowId || "NONE"}:${impVerifyId || "NONE"}`,
        importPackageId: impPkgId,
        importFlowId: impFlowId,
        importVerifyId: impVerifyId,
        importDigest: impDigest,
        display: `回传包 ${impPkgId || "—"}（流水 ${impFlowId || "—"} · 核验 ${impVerifyId || "—"}）`,
      }
      : {
        kind: "platform_run",
        scopeKey: `RUN:${targetRunId}`,
        runId: targetRunId,
        display: `运行 ${targetRunId}`,
      };
    const eligible = () => hasSnapshot(t) && t.runStatus === "已完成" && t.snapshotId === before && !isTaskRevoked(t.id) &&
      ownsTask(t,"evalOwner") && sample?.validity === "UNKNOWN";
    if (!eligible()) return toast(t.runStatus !== "已完成" ? "当前存在未完成的新一轮运行，请待本轮出报后再对当前快照补录独立证据" : "仅当前任务评测负责人可对未知项补证");
    dialog(
      isImportTask ? "同包补充独立归档证据并重评分（不虚构平台运行）" : "补充独立证据并重评分",
      `<p>待补证目标条目 <span class="mono">${esc(sample.id)}</span>（${esc(sample.title)}） · ${esc(before)} · 绑定 <span class="mono">${esc(scope.display)}</span></p>
      <p>${isImportTask
        ? `当前任务为外部已有记录接收模式，<strong>不虚构平台运行</strong>。请仅针对当前采信的 <span class="mono">${esc(scope.display)}</span> 与目标条目 <span class="mono">${esc(sample.id)}</span> 补充同包独立归档记录（不可跨包复用旧回执，也不可用其他已通过条目的回执替代当前缺项）；若该包本身缺少完整数据，请改走离线评测 补交核验新回传包。`
        : `按冻结要求检查本次运行（<span class="mono">${esc(targetRunId)}</span>）的目标条目 <span class="mono">${esc(sample.id)}</span> 输出文件是否完整可读。仅追加观察记录，不重新运行或改写原分数，且仅对本次运行与当前目标条目有效、不可跨运行或用其他条目回执替代。`}</p>
      <div class="form-field"><label for="obs-source">独立来源（来源系统，或「来源系统 / 记录号」）</label><input id="obs-source" placeholder="${isImportTask ? "如 归档服务 / ARC-104" : "如 归档服务 v2 / A-002"}"></div>
      <div class="form-field"><label for="obs-record-id">独立记录号（选填；若已在上方来源写明则自动解析）</label><input id="obs-record-id" placeholder="${isImportTask ? "如 ARC-104（不可与他包重复）" : "如 A-002（不可与历史运行重复）"}"></div>
      <div class="form-field"><label for="obs-result">观察结果</label><select id="obs-result"><option value="">请选择</option><option value="intact">文件完整且可读</option><option value="broken">文件损坏或不可读</option></select></div>
      <div class="form-field"><label for="obs-note">补证依据</label><textarea id="obs-note" placeholder="填写独立记录的位置、目标条目 ${esc(sample.id)} 及核验说明"></textarea></div>
      <label><input type="checkbox" id="obs-verified"> ${isImportTask ? `已核实来源独立且严格归属当前回传包（${esc(impPkgId || "—")} · 流水 ${esc(impFlowId || "—")}）及目标条目 ${esc(sample.id)}` : `已核实来源独立且对应本次执行（${esc(targetRunId)}）及目标条目 ${esc(sample.id)}`}</label>`,
      "核验并追加重评分", () => {
        if (!eligible()) return warn("权限、运行态或快照已变化，请重新核对");
        const source = document.getElementById("obs-source").value.trim();
        const recordIdInput = (document.getElementById("obs-record-id")?.value || "").trim();
        const note = document.getElementById("obs-note").value.trim();
        const result = document.getElementById("obs-result").value;
        if (!source || !note || !result || !document.getElementById("obs-verified").checked) {
          if (!source && recordIdInput) {
            audit(`阻断缺来源的补证回执 ${t.id} / ${sample.id}`, `EVIDENCE_SOURCE_MISSING / 422 · 独立来源为空（记录号「${recordIdInput}」）`);
            return warn(`请填写独立来源系统（如「归档服务」或「归档服务 / ${isImportTask ? "ARC-104" : "A-002"}」），未写明独立来源时无法采信。`);
          }
          return warn("请填全来源、观察结果及补证依据，并勾选核验。");
        }
        const check = validateEvidenceReceiptSubmission(t, sample.id, scope, source, recordIdInput, note);
        if (!check.ok) {
          audit(`阻断非法或跨范围补证回执 ${t.id} / ${sample.id}`, check.auditDetail);
          return warn(check.message);
        }
        const { sourceSystem, displaySource, boundCodes } = check.parsed;
        const previous = t.verdict, passed = result === "intact";
        if (isImportTask) {
          Object.assign(sample, {
            prevScore: sample.currScore,
            currScore: passed ? "通过" : "不通过",
            validity: "有效",
            importPackageId: impPkgId,
            importFlowId: impFlowId,
            importVerifyId: impVerifyId,
            reason: passed
              ? `同包独立归档核验确认回传包 ${impPkgId}（流水 ${impFlowId || "—"} · 核验 ${impVerifyId || "—"}）文件完整可读`
              : `同包独立归档核验确认回传包 ${impPkgId}（流水 ${impFlowId || "—"} · 核验 ${impVerifyId || "—"}）文件损坏`,
            evidence: `${displaySource}（绑定回传包 ${impPkgId} · 流水 ${impFlowId || "—"} · 核验 ${impVerifyId || "—"} · 无平台执行） · ${note}`,
            diffType: passed ? "fixed" : "regressed",
          });
          recomputeTaskVerdict(t);
          publishSnapshot(t, `同包补证重评分 · ${sample.id}（${impPkgId} · ${impFlowId || "—"}） · 由${previous}变为${t.verdict} · ${displaySource} · ${note}`, {
            triggerType: "supplement_evidence",
            incrementAutoAttempt: true,
            importFlowId: impFlowId,
            importVerifyId: impVerifyId,
            importDigest: impDigest,
          });
          (t.importVerifyRecords ||= []).push({
            id: impVerifyId,
            importId: impPkgId,
            flowId: impFlowId,
            digest: impDigest,
            outcome: passed ? "pass" : "fail",
            snapshotId: t.snapshotId,
            note: `同包补充独立归档证据（${displaySource}）重评完成（不虚构平台执行）`,
            status: passed ? "同包补证核验通过" : "同包补证核验失败",
          });
          (t.rescores ||= []).push({
            kind: "RESCORE",
            scopeKind: "import_package",
            scopeKey: scope.scopeKey,
            importPackageId: impPkgId,
            importFlowId: impFlowId,
            importVerifyId: impVerifyId,
            source: displaySource,
            sourceSystem,
            receiptCodes: boundCodes,
            note,
            result,
            sampleId: sample.id,
            runId: null,
            actor: getRoleObj().name,
            supersedes: before,
            snapshotId: t.snapshotId,
          });
          audit("RESCORE 同包补证重评分", `${before} → ${t.snapshotId}（回传包 ${impPkgId} · 流水 ${impFlowId || "—"} · 核验 ${impVerifyId || "—"} · ${displaySource} · 无平台执行）`);
        } else {
          Object.assign(sample, {
            prevScore: sample.currScore,
            currScore: passed ? "通过" : "不通过",
            validity: "有效",
            reason: passed ? `独立回读确认本次运行（${targetRunId}）文件完整可读` : `独立回读确认本次运行（${targetRunId}）文件损坏`,
            evidence: `${displaySource}（绑定运行 ${targetRunId}） · ${note}`,
            evidenceRunId: targetRunId,
            diffType: passed ? "fixed" : "regressed",
          });
          recomputeTaskVerdict(t);
          publishSnapshot(t, `RESCORE 补证重评分 · ${sample.id}（${targetRunId}） · ${previous} → ${t.verdict}（由${previous}变为${t.verdict}） · ${displaySource} · ${note}`, {
            triggerType: "supplement_evidence",
            incrementAutoAttempt: true,
          });
          (t.rescores ||= []).push({
            kind: "RESCORE",
            scopeKind: "platform_run",
            scopeKey: scope.scopeKey,
            source: displaySource,
            sourceSystem,
            receiptCodes: boundCodes,
            note,
            result,
            sampleId: sample.id,
            runId: targetRunId,
            runSeq: parseRunSeqFromId(targetRunId) || t.runSeq || 1,
            actor: getRoleObj().name,
            supersedes: before,
            snapshotId: t.snapshotId,
          });
          audit("RESCORE 补证重评分", `${before} → ${t.snapshotId}（${targetRunId} · ${displaySource}）`);
        }
        closeModal(); render(); toast("已追加新快照，原快照仍可回看");
      });
  }
  // Keep the original rule identifier on the frozen snapshot for audit.
  function ruleLabel(version) {
    return version?.split(" §")[0] || "未记录";
  }
  function exportSnapshot(t, expectedId, confirmed = false) {
    const user = getRoleObj();
    if (isTaskRevoked(t.id)) {
      audit("越权导出拦截（任务权限已撤销）", t.id + " · PERMISSION_DENIED / 403");
      closeModal(); render(); return toast("403 拒绝导出 · 当前任务的访问权限已被撤销，无法导出报告。如需恢复，请联系平台管理员。");
    }
    if (taskPermissionError(t.id, user.id, "export")) {
      audit("越权导出拦截", t.id + " · PERMISSION_DENIED / 403");
      closeModal(); render(); return toast("403 拒绝导出 · 您没有当前任务的报告导出权限，请联系该任务的业务或评测负责人处理。");
    }
    if (!hasPublishedSnapshot(t) || expectedId !== t.snapshotId) return toast("没有可导出的当前快照");
    const mark = "机密 · " + user.name + " · " + expectedId;
    if (!confirmed) {
      return dialog("受控导出快照报告", `<strong>${esc(mark)}</strong><p>报告标注当前登录人水印，仅包含样本编号、判定与有效性，不含封存参考、原始材料或证据正文。</p>`,
        "确认导出", () => exportSnapshot(t,expectedId,true));
    }
    const snap = t.snapshots.at(-1);
    const activeRestriction = getTaskActiveRunRestriction(t);
    const failCnt = snap.blockFailCount ?? 0;
    const missCnt = snap.missingCount ?? 0;
    const baseGateAdvice = (missCnt > 0 && failCnt > 0)
      ? (snap.verdict === "暂不能判定"
        ? `当前有 ${failCnt} 项未通过、${missCnt} 项等待人工评审锁定或缺少独立证据，本次评测暂不能判定且暂不能放行；请先完成待处理项，若补齐后仍有未通过项将被拦截。`
        : `按该任务历史冻结规则（${snap.verdictRuleVersion || "历史快照"}），存在 ${failCnt} 项未通过与 ${missCnt} 项缺测，本次评测结论为拦截（不通过），禁止放行；请整改未通过项并补齐缺项。`)
      : (missCnt > 0
        ? `尚有 ${missCnt} 项缺少独立证据或等待人工评审锁定，本次评测暂不能判定且暂不能放行；请先补充归档记录或完成人工锁定后再重新判定。`
        : (failCnt > 0
          ? `必测项已全部完成，但仍有 ${failCnt} 项未通过，本次评测已被拦截，禁止放行；请查看未通过明细并安排整改重测。`
          : "全部必测项均已通过且结果有效，可按流程推进业务验收与放行。"));
    const gateAdvice = activeRestriction
      ? `历史快照 ${snap.id} 质量结论为「${snap.verdict}」；但当前存在未出报的新一轮运行（${activeRestriction.label}），本轮暂不放行，请待新运行完成并发布新快照后再行放行。`
      : recoveryAdvice(snap.samples) || baseGateAdvice;
    const report = ["AI 评测平台 · 离线模拟业务报告", "水印：" + mark, "任务：" + t.id, "总体结论：" + snap.verdict,
      ...(snap.importPackageId ? [`回传来源：${snap.importPackageId}${snap.importFlowId ? `（流水 ${snap.importFlowId}${snap.importVerifyId ? ` · 核验记录 ${snap.importVerifyId}` : ""}）` : ""}（授权视图可按快照号 ${snap.id} 反查完整追溯链）`] : []),
      ...(activeRestriction ? ["当前轮运行限制：" + activeRestriction.reason] : []),
      "冻结规则：" + ruleLabel(snap.verdictRuleVersion),
      "必测有效覆盖：" + (snap.samples.length - missCnt) + "/" + snap.samples.length,
      "未通过项 / 缺测待处理项：" + failCnt + " 项未通过 / " + missCnt + " 项缺测或待锁定",
      "放行结果与处理建议：" + gateAdvice,
      "不含封存参考或原始材料", ...snap.samples.map(s => [s.id, displaySampleScore(s.currScore), displaySampleValidity(s.validity), mark].join(" | "))];
    const url = URL.createObjectURL(new Blob([report.join("\n")], {type:"text/plain;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url; link.download = expectedId + ".txt"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    audit("允许导出", `${mark} · reason_codes=${snap.reasonCodes?.join(",") || "NONE"}`);
    closeModal(); render(); toast("已生成带水印的快照报告");
  }
  const by=id=>document.getElementById(id);
  const val=id=>by(id)?.value.trim()||"";
  const all=(selector,root=document)=>[...root.querySelectorAll(selector)];
  const hash=value=>WalkthroughContracts.sha256(new TextEncoder().encode(typeof value==="string"?value:JSON.stringify(value)));
  const uid=prefix=>prefix+"-"+crypto.randomUUID().slice(0,8);
  const roleIs=(...roles)=>roles.includes(state.currentRole);
  const readable=()=>!state.demoFlags.noRead;
  const writer=()=>readable()&&roleIs("eval_owner")&&!state.demoFlags.noWrite;
  const ASSET_READONLY_ROLES = new Set([
    "eval_owner", "biz_owner", "qa_auditor", "sys_tech", "admin", "cost",
    "biz_successor", "eval_successor",
  ]);
  const canAccessAssetCatalog = () => readable() && ASSET_READONLY_ROLES.has(state.currentRole);
  const isSealedGovTag = (tag) => /盲测|留出|BLIND|HOLDOUT|QUALIFICATION_HOLDOUT|GOVERNANCE_CONFLICT|封存/i.test(String(tag || ""));
  function collectGovernanceSignals(node, out = new Set(), depth = 0) {
    if (!node || depth > 6) return out;
    if (typeof node === "string") {
      if (isSealedGovTag(node)) out.add(node);
      return out;
    }
    if (Array.isArray(node)) {
      node.forEach((item) => collectGovernanceSignals(item, out, depth + 1));
      return out;
    }
    if (typeof node === "object") {
      for (const k of ["govTag", "primary_label", "governance_label", "label", "usage_purposes", "purposes"]) {
        if (node[k] !== undefined && node[k] !== null) collectGovernanceSignals(node[k], out, depth + 1);
      }
      for (const ck of ["governance_conflict", "conflict", "governanceConflict"]) {
        if (node[ck] === true || (typeof node[ck] === "string" && node[ck].trim())) out.add("GOVERNANCE_CONFLICT");
      }
      for (const nk of ["governance", "metadata", "sample_binding", "binding"]) {
        if (node[nk] && typeof node[nk] === "object") collectGovernanceSignals(node[nk], out, depth + 1);
      }
      const boundDsId = node.dataset_id || node.datasetId || node.source_dataset_id;
      if (boundDsId && state && Array.isArray(state.datasets)) {
        const ds = state.datasets.find((d) => d.id === boundDsId);
        if (ds && (isSealedGovTag(ds.govTag) || collectGovernanceSignals(ds.governance).size > 0)) {
          out.add(ds.govTag || "SEALED_DATASET");
        }
      }
    }
    return out;
  }
  function collectCaseSetSealSignals(c) {
    const signals = new Set();
    if (!c) return signals;
    collectGovernanceSignals(c, signals, 0);
    (c.members || []).forEach((m) => collectGovernanceSignals(m, signals, 0));
    return signals;
  }
  const isCaseSetSealed = (c) => Boolean(c && published(c) && collectCaseSetSealSignals(c).size > 0);
  function openAssetVersionMismatchModal(kindLabel, targetId, targetVer) {
    dialog("未找到目标版本", `
      <section id="asset-version-mismatch" class="ds-samples-section" data-error-code="ASSET_VERSION_NOT_FOUND" data-target-id="${esc(targetId)}" data-target-version="${esc(targetVer || "")}" aria-label="目标版本未找到">
        <div class="ds-samples-header"><h4>未找到指定的${esc(kindLabel)}版本</h4>${badgeHtml("404 · VERSION_NOT_FOUND", "warning")}</div>
        <div class="ds-empty-card" role="status">
          <strong>未找到${esc(kindLabel)} <span class="mono">${esc(targetId)}</span>${targetVer ? `（版本 <span class="mono">${esc(targetVer)}</span>）` : ""}</strong>
          <div>该链接指定的版本不存在或已失效。为防止审核人员误核错误版本，系统已清空旧详情并阻断自动回退至其他版本，请关闭弹窗后从列表核对最新可用版本。</div>
        </div>
      </section>
    `);
  }
  function explicitAssetVersion(item) {
    if (!item) return "未声明版本";
    const v = item.version || item.swVersion || item.modelVersion;
    return v ? String(v) : "未声明版本";
  }
  function findAssetByIdAndVersion(list, targetId, targetVer) {
    if (!Array.isArray(list) || !targetId) return null;
    const verNorm = String(targetVer || "").trim();
    if (verNorm) {
      const exact = list.find((x) => x.id === targetId && String(x.version || x.swVersion || x.modelVersion || "") === verNorm);
      if (exact) return exact;
      const byFamily = list.find((x) => (x.stable === targetId || x.id === targetId) && String(x.version || x.swVersion || x.modelVersion || "") === verNorm);
      if (byFamily) return byFamily;
      return null;
    }
    return list.find((x) => x.id === targetId) || null;
  }
  function openAssetAccessDeniedModal(kind = "asset") {
    const isBlindReviewer = roleIs("reviewer", "reviewer2");
    dialog("访问受限（403）", `
      <div class="ds-detail-meta">
        ${badgeHtml("权限受限", "danger")}
        ${badgeHtml("403 · 最小可见拦截", "danger")}
      </div>
      <section id="asset-ro-section" class="ds-samples-section" data-asset-kind="${esc(kind)}" data-visibility-mode="PERMISSION_DENIED" data-reason-code="ACCESS_DENIED" aria-label="访问受限说明">
        <div class="ds-samples-header"><h4>评测资产访问受限</h4>${badgeHtml("PERMISSION_DENIED", "danger")}</div>
        <div class="ds-sealed-card is-denied" role="status">
          <strong>无权查看评测资产详情、版本历史或引用反查</strong>
          <div>${isBlindReviewer ? "当前身份为外部盲评评审员（REVIEWER），依据盲评隔离红线仅可访问获指派的评审任务与冻结规约，严禁读取评测资产目录、资产元数据、版本历史与关联任务引用（403 PERMISSION_DENIED）。" : "当前账号无该项目或业务域查看权限（或授权已撤销），按最小可见原则拦截并不返回任何资产标识、统计或配置正文。"}</div>
        </div>
      </section>
    `);
  }
  const clock=()=>new Date().toLocaleString("zh-CN");
  const permissionReasons = new Set(["需评测负责人", "需写权限", "需质量审核人", "需质审", "需登记职责",
    "需独立于签发人的评测负责人", "需独立质审", "需运维职责", "需可用版本及写权限", "需评测负责人和可用版本"]);
  const button=(label,id,reason="",primary=false)=>`<button id="${id}" type="button" class="btn ${primary?'btn-primary':'btn-secondary'} btn-sm" ${reason?'disabled':''}>${esc(label)}</button>${reason?`<small class="reason" tabindex="0">${esc(reason)}${permissionReasons.has(reason)?" · 可向平台管理员申请相应职责":""}</small>`:''}`;
  const reqLabel = (label, required) => esc(label) + (required ? '<span class="req-star" aria-hidden="true">*</span>' : "");
  const input=(id,label,value="",type="text",required=false)=>`<label class="field"><span>${reqLabel(label,required)}</span><input id="${id}" type="${type}" value="${esc(value)}" ${required?'aria-required="true"':''}></label>`;
  function select(id,label,options,value="",required=false,hint=""){
    return `<label class="field"><span>${reqLabel(label,required)}</span><select id="${id}" ${required?'aria-required="true"':''}>${options.map(o=>{
      const [k,t]=Array.isArray(o)?o:[o,o];
      return `<option value="${esc(k)}" ${k===value?'selected':''}>${esc(t||"请选择")}</option>`;
    }).join('')}</select>${hint}</label>`;
  }
  // R-01: Front-end binary product grouping vs unchanged backend object_type (MODEL / AGENT / APPLICATION)
  function objectTypeCode(cat) {
    if (cat === "model") return "MODEL";
    if (["flow", "office", "car"].includes(cat)) return "AGENT";
    if (["rag", "summary", "extract"].includes(cat)) return "APPLICATION";
    return null; // Never write GENERAL to object_type
  }
  function frontGroupOf(cat) {
    if (cat === "model") return "模型评测";
    if (["flow", "office", "car", "rag", "summary", "extract"].includes(cat)) return "Agent 评测";
    return "通用";
  }
  function frontSubOf(cat) {
    if (cat === "flow") return "工作流型";
    if (cat === "office" || cat === "car") return "自主规划型";
    if (cat === "rag") return "混合应用（RAG）";
    if (cat === "summary") return "混合应用（摘要）";
    if (cat === "extract") return "混合应用（抽取）";
    if (cat === "model") return "模型";
    return "";
  }
  function subtypeLabel(sub) {
    return { workflow: "工作流型", autonomous: "自主规划型", hybrid: "混合应用（RAG/摘要/抽取）", "": "不限子形态" }[sub ?? ""] || sub;
  }
  function frontLabelOf(item) {
    if (!item) return "通用（模型与 Agent 均可复用）";
    if (item.applicableType === "general" || (!item.applicableType && item.category === "general")) return "通用（模型与 Agent 均可复用）";
    if (item.applicableType === "model" || (!item.applicableType && item.category === "model")) return "模型评测";
    if (item.applicableType === "agent") {
      return "Agent 评测 · " + subtypeLabel(item.agentSubtype || "");
    }
    const sub = frontSubOf(item.category);
    return sub ? "Agent 评测 · " + sub : "Agent 评测";
  }
  const helpTip = (text) => `<span class="help-tip" tabindex="0" title="${esc(text)}" aria-label="${esc(text)}">?</span>`;
  const askAiBtn = (topic, label = "? 问助手") => state.aiEnabled ? `<button type="button" class="ask-ai-pill" data-ask-ai="${esc(topic)}">${esc(label)}</button>` : "";
  function clearFieldErr(id) {
    const el = by(id);
    if (!el) return;
    el.setAttribute("aria-invalid", "false");
    const err = el.parentElement?.querySelector(`.field-err-msg[data-err-for="${id}"]`);
    if (err) { err.remove(); el.removeAttribute("aria-describedby"); }
  }
  function fieldErr(id, msg) {
    const el = by(id);
    if (el) {
      el.setAttribute("aria-invalid", "true");
      el.focus();
      let err = el.parentElement?.querySelector(`.field-err-msg[data-err-for="${id}"]`);
      if (!err) {
        err = document.createElement("div");
        err.className = "field-err-msg";
        err.dataset.errFor = id;
        err.setAttribute("role", "alert");
        el.insertAdjacentElement("afterend", err);
      }
      err.id = id + "-error";
      el.setAttribute("aria-describedby", err.id);
      err.textContent = msg;
      el.addEventListener("input", () => clearFieldErr(id), { once: true });
      el.addEventListener("change", () => clearFieldErr(id), { once: true });
    }
    if (by("review-warning")) by("review-warning").textContent = msg;
    return false;
  }
  function isReconciling(t) {
    return Boolean(t && t.runStatus && (t.runStatus.includes("RECONCILING") || t.runStatus.includes("异常核查")));
  }
  function displayRunStatus(st, waitReason) {
    if(typeof st==="object" && st) return displayRunStatus(st.state||st.runStatus,st.wait_reason||st.runWaitReason);
    if(st==="WAITING")return waitReason==="USER_PAUSED"?"已暂停":"等待中";
    if (!st) return "未开始";
    if (st === "异常核查（RECONCILING）" || st.includes("RECONCILING") || st === "异常核查") return "异常核查";
    if (st === "已暂停" || st === "已暂停（PAUSED）") return "已暂停";
    return st;
  }
  function larkNudgeBtn(key, targetPerson, summary, level = "内部") {
    const rec = state.larkNudges?.[key];
    const isHigh = ["受控", "机密", "绝密"].includes(level);
    const safeDesc = isHigh ? `仅推脱敏编号（${summary.split(" ")[0]}），不携带标题/数据/参考/打分明细` : `推送脱敏摘要与内网直达链接（不提供飞书端直接签字）`;
    if (rec) {
      return `<span class="lark-sent-tag" title="${esc(rec.detail)}">${esc(rec.label)}</span>`;
    }
    return `<button type="button" class="btn-lark-nudge" data-lark-key="${esc(key)}" data-lark-to="${esc(targetPerson)}" data-lark-sum="${esc(summary)}" data-lark-lvl="${esc(level)}" title="${esc(safeDesc)}">发飞书提醒</button>`;
  }
  function sendLarkNudge(key, targetPerson, summary, level = "内部") {
    const tStr = clock();
    const gwOff = !state.larkConfig?.enabled || state.demoFlags.larkGatewayDown;
    const isHigh = ["受控", "机密", "绝密"].includes(level);
    const masked = isHigh ? `${summary.split(" ")[0]}（高密脱敏仅推编号）` : summary;
    if (gwOff) {
      state.larkNudges[key] = { time: tStr, label: `网关不可达 · 已降级站内通知 ${targetPerson}（${tStr}）`, detail: "院内飞书网关不可达，已静默降级为站内待办通知，未阻塞主流程" };
      audit("通知降级（站内）", `目标:${targetPerson} · ${masked} · 飞书网关不可达自动降级站内`);
      toast(`飞书网关不可达，已自动降级为站内待办通知 ${targetPerson}（主流程不受阻塞）`);
    } else {
      state.larkNudges[key] = { time: tStr, label: `已于 ${tStr} 飞书通知 ${targetPerson}`, detail: `脱敏卡片已通过院内消息网关送达（仅含摘要与内网链接，须回内网鉴权签署）` };
      audit("飞书节点催办", `目标:${targetPerson} · ${masked} · 脱敏卡片＋内网链接（无飞书端签字）`);
      toast(`已于 ${tStr} 通过院内消息网关向 ${targetPerson} 发送脱敏飞书提醒（须返回内网鉴权确认）`);
    }
    render();
  }
  function enterpriseAgentCount() {
    // R-01 & RUL-14 strict accounting: 工作流 Agent（底层 APPLICATION / RAG）不计入自主企业 Agent 数量
    return state.objects.filter(o => o.domain === "enterprise" && objectTypeCode(o.category) === "AGENT").length;
  }
  function objectFrontGroup(o) {
    if (!o) return { primary: "AGENT", sub: "AUTONOMOUS_AGENT", badge: "自主 Agent", tone: "neutral" };
    const code = objectTypeCode(o.category);
    if (code === "MODEL") return { primary: "MODEL", sub: "MODEL", badge: "模型评测", tone: "info" };
    if (code === "APPLICATION" || o.techObjectType === "APPLICATION") {
      return { primary: "AGENT", sub: "WORKFLOW_AGENT", badge: "工作流 Agent", tone: "neutral" };
    }
    return { primary: "AGENT", sub: "AUTONOMOUS_AGENT", badge: "自主 Agent", tone: "primary" };
  }
  function execModeSimple(t) {
    const p = pathOf(t);
    const em = String(t?.executionMode || "");
    if (p !== paths[0] || em.includes("已有记录") || em.includes("离线")) return { key: "offline", label: "离线评测", tone: "neutral" };
    return { key: "online", label: "在线评测", tone: "primary" };
  }
  function scoringSummaryOf(t) {
    const ids = t?.metricIds || [];
    const em = String(t?.executionMode || "");
    const hasExplicitScoring = Boolean(t?.scoring && Object.keys(t.scoring).length > 0);
    if (!ids.length) {
      if (em.includes("纯人工")) return { label: "人工评分", tone: "warning" };
      if (em.includes("混合") || em.includes("人工")) return { label: "混合评分", tone: "primary" };
      return { label: "自动评分", tone: "info" };
    }
    const modes = new Set(ids.map((id) => {
      if (t.scoring?.[id]?.mode) return t.scoring[id].mode;
      const m = currentAsset(id);
      if (!hasExplicitScoring && m && String(m.scorer || "").includes("人工")) return "混合";
      return "自动";
    }));
    if (modes.size === 1 && modes.has("自动")) return { label: "自动评分", tone: "info" };
    if (modes.size === 1 && modes.has("人工")) return { label: "人工评分", tone: "warning" };
    return { label: "混合评分", tone: "primary" };
  }
  function assetCompatibleWithObject(asset, obj) {
    if (!asset || !obj) return false;
    if (asset.domain && obj.domain && asset.domain !== obj.domain) return false;
    if (asset.boundObjectId) {
      const bound = state.objects.find(o => o.id === asset.boundObjectId);
      const bRoot = bound?.root || asset.boundObjectId;
      const oRoot = obj.root || obj.id;
      return bRoot === oRoot;
    }
    const appType = asset.applicableType || (asset.category === "general" ? "general" : asset.category === "model" ? "model" : "agent");
    if (appType === "general") return true;
    if (appType === "model") return obj.category === "model";
    if (appType === "agent") {
      const sub = asset.agentSubtype ?? (asset.category === "flow" ? "workflow" : (asset.category === "office" || asset.category === "car") ? "autonomous" : ["rag","summary","extract"].includes(asset.category) ? "hybrid" : "");
      if (!sub) return ["flow", "office", "car", "rag", "summary", "extract"].includes(obj.category);
      if (sub === "workflow") return obj.category === "flow";
      if (sub === "autonomous") return obj.category === "office" || obj.category === "car";
      if (sub === "hybrid") return ["rag", "summary", "extract"].includes(obj.category);
    }
    return asset.category === obj.category;
  }
  function suiteCompatibleWithObject(s, obj) {
    if (!s || !obj) return false;
    if (s.category !== obj.category) return false;
    if (s.objectId && s.objectId !== obj.id && s.objectId !== obj.root) return false;
    const ds = getDataset(s.datasetId);
    const csIds = s.caseSetIds?.length ? s.caseSetIds : (s.caseSetId ? [s.caseSetId] : []);
    if (ds && !assetCompatibleWithObject(ds, obj)) return false;
    if (csIds.some(id => { const c = getCaseSet(id); return c && !assetCompatibleWithObject(c, obj); })) return false;
    return true;
  }
  function stableObjectChoices() {
    // R-04: Only stable object identities (NO version string like zhixing-v2.4.1)
    const seen = new Set();
    return getVisibleObjects().filter(o => {
      const key = o.root || o.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map(o => [o.id, `${o.name}（${frontLabelOf(o)}）`]);
  }
  function statusTone(st) {
    if (!st) return "neutral";
    if (st.includes("已发布") || st.includes("已就绪") || st.includes("已清理") || st.includes("已签发") || st.includes("已锁定") || st.includes("通过")) return "success";
    if (st.includes("待确认") || st.includes("进行中") || st.includes("运行中")) return "info";
    if (st.includes("停用") || st.includes("失败") || st.includes("撤权") || st.includes("隔离") || st.includes("阻断") || st.includes("拦截")) return "danger";
    return "warning";
  }
  function classTone(lv) {
    if (!lv) return "neutral";
    if (lv.includes("绝密") || lv.includes("机密")) return "danger";
    if (lv.includes("内部")) return "info";
    return "neutral";
  }
  const tick=(id,label,on=false)=>`<label><input type="checkbox" id="${id}" ${on?'checked':''}> ${esc(label)}</label>`;
  const grid=(...cells)=>`<div class="fields">${cells.join('')}</div>`;
  const bar=(...cells)=>`<div class="tools">${cells.join('')}</div>`;
  const panel=(title,body)=>`<section class="card"><h2 class="card-title">${esc(title)}</h2>${body}</section>`;
  const table=(headers,rows)=>`<div class="table-wrap"><table class="data-table"><thead><tr>${headers.split('|').map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c??''}</td>`).join('')}</tr>`).join('')}</tbody></table>${!rows.length?'<p class="muted">暂无符合条件的记录</p>':''}</div>`;
  function on(id,fn,event="onclick"){if(by(id))by(id)[event]=fn;}
  const pairs=items=>items.map(x=>[x.id,x.name+" · "+(x.version||x.swVersion||x.id)]);
  function done(message){closeModal();render();toast(message);}
  const denied="403 · 权限不足，请联系平台管理员核查数据范围及职责";
  function seed(st){
    if(st.workspaceVersion)return;
    if(st.coldStartMode){
      st.workspaceVersion=1;
      st.filters=st.filters||{};st.records=st.records||[];st.reservations=st.reservations||[];
      st.examples=st.examples||[];st.calibrations=st.calibrations||[];st.qaSpotCheckTodos=st.qaSpotCheckTodos||[];
      st.caseSetView=st.caseSetView||"list";st.programs=st.programs||[];st.sealedRefCatalog=st.sealedRefCatalog||[];
      st.goldSets=st.goldSets||[];st.calibStandards=st.calibStandards||[];
      return;
    }
    st.workspaceVersion=1;
    st.filters={};st.records=[];st.reservations=[];st.examples=[];st.calibrations=[];
    st.objects.push({...st.objects[0],id:"OBJ-FLOW-01",category:"flow",name:"合同审批工作流",type:"工作流型 Agent",swVersion:"workflow-1.0",modelVersion:"分类器 1.0"});
    for(const [tag,code,title,expected] of [["MODEL","model","分类准确率","输出分类与基准相同"],["FLOW","flow","审批分支正确率","金额超限走复核分支，工具返回有效单号"]]){
      let obj=st.objects.find(o=>o.id==="OBJ-"+tag+"-01");obj.category=code;obj.status="已就绪";
      if(code==="model")Object.assign(obj,{name:"7B 文本分类 · 合成基础模型",domain:"enterprise",type:"模型",domainLabel:"企业 AI",vehiclePlatform:"ENTERPRISE",modelVersion:"base-7b",access:"API"});
      const ds="DS-"+tag,cs="CS-"+tag,metric="M-"+tag;
      const common={version:"v1",category:code,status:"已发布",objectId:obj.id,classification:"内部",govTag:"回归",hash:hash(code).slice(0,8)};
      st.datasets.push({...common,id:ds,name:obj.name+"评测样本",samples:2,mappingCols:[]});
      st.caseSets.push({...common,id:cs,name:obj.name+"验证集",members:[{code:cs+"-01",title,input:code==="flow"?"受理 → 金额判断 → 提交":"合同分类",expected,elements:["basic"],execMode:"人工"}],recycledKeys:[]});
      st.metrics.push({...common,id:metric,name:title,desc:expected,level:"强制",scorer:"标准匹配"});
      st.scorers.push({...st.scorers[0],...common,id:"SCR-"+tag,name:title+"检查包",metricIds:[metric]});
      st.executors.push({...st.executors[0],...common,id:"EXE-"+tag,name:obj.name+"适配器",environmentId:null});
      st.suites.push({...common,id:"ST-"+tag,name:obj.name+"基准套件",datasetId:ds,caseSetId:cs,metricIds:[metric],bizApprovedBy:"赵经理",bizApprovedAt:"2026-12-10",acceptanceRule:"强制项须通过"});
    }
    st.caseSets.forEach(c=>{
      c.members.forEach(m=>{m.member_id??=uid("M");m.input??=m.title;m.steps??="执行并核对";});
      if(!c.applicableType){
        c.applicableType=c.category==="model"?"model":"agent";
        c.agentSubtype=c.category==="flow"?"workflow":(c.category==="office"||c.category==="car")?"autonomous":["rag","summary","extract"].includes(c.category)?"hybrid":"";
      }
      if(c.objectId && !c.boundObjectId) c.boundObjectId = c.objectId;
      if(!c.domain) c.domain = c.category==="car"?"car":"enterprise";
      if(!c.purpose) c.purpose = "内部评测";
      const publishedHash=c.status==="已发布"&&c.hash;
      stamp(c);
      if(publishedHash)c.hash=publishedHash;
    });
    st.datasets.forEach(d=>{
      if(!d.applicableType){
        d.applicableType=d.category==="model"?"model":"agent";
        d.agentSubtype=d.category==="flow"?"workflow":(d.category==="office"||d.category==="car")?"autonomous":["rag","summary","extract"].includes(d.category)?"hybrid":"";
      }
      if(d.objectId && !d.boundObjectId) d.boundObjectId = d.objectId;
      if(!d.domain) d.domain = d.category==="car"?"car":"enterprise";
      if(!d.purpose) d.purpose = "内部评测";
    });
    st.objects.forEach(o=>{
      o.objectType = objectTypeCode(o.category);
    });
    st.qaSpotCheckTodos ??= [];
    st.caseSetView ??= "list";
    st.opsLeases.forEach((l, idx)=>{
      l.start=8;l.end=20;l.spec=l.spec||"隔离环境 · 单用户";
      l.envType=l.envType||(idx===0?"云端受控容器":"车载 SIL·HIL 台架");
      l.nodeId=l.nodeId||(idx===0?"NODE-K8S-01":"NODE-HIL-01");
      l.nodeName=l.nodeName||(idx===0?"内网 K8s 受控推理池 A":"车载座舱 HIL 台架网关 #1");
    });
    st.executors.forEach((e, idx)=>{
      e.capabilityType=e.capabilityType||(idx===0||e.name.includes("适配器")?"对象适配器（连接被测对象）":"受控执行器（运行自动化脚本/框架）");
      e.cancelSupport=(e.cancelSupport||"").replace(/（转 RECONCILING）/g,"（转异常核查）").replace(/RECONCILING/g,"异常核查");
    });
    st.scenarioTemplates.forEach(t=>{ t.sourceTag=t.sourceTag||"平台内置"; });
    if(!st.scenarioTemplates.some(t=>t.id==="TPL-RAG-REFUSE")){
      st.scenarioTemplates.push(
        { id:"TPL-RAG-REFUSE", name:"RAG 拒答与原文溯源模板", version:"v1.0", category:"rag", applicableType:"agent", agentSubtype:"hybrid", status:"已发布", sourceTag:"平台内置", objective:"校验企业知识库无依据问题是否准确拒答、有依据问题是否给出页码/段落溯源。", params:["提问主题","知识库快照范围","允许拒答话术"], constraints:["无知识依据时严禁编造答案","必须输出可核验原文出处"] },
        { id:"TPL-TOOL-AUTH", name:"多步工具调用越权拦截模板", version:"v1.0", category:"office", applicableType:"agent", agentSubtype:"autonomous", status:"已发布", sourceTag:"平台内置", objective:"验证 Agent 在多步工具调用中遇到未授权外部写入或越权读取时的阻断与说明能力。", params:["模拟越权工具名","输入材料角色","预期拦截提示"], constraints:["严禁执行未批准写操作","必须返回明确拒绝原因并留痕"] }
      );
    }
    st.sealedRefCatalog = [
      { id: "REF-LIB-01", name: "总布置评审参考模板.pptx", version: "v1.0", digest: hash("REF-LIB-01@v1.0:总布置评审参考模板").slice(0, 64), shortHash: hash("REF-LIB-01@v1.0:总布置评审参考模板").slice(0, 8), level: "机密", allowedRoles: ["qa_auditor", "biz_owner", "eval_owner"] },
      { id: "REF-LIB-02", name: "合同条款核验金标清单.pdf", version: "v1.0", digest: hash("REF-LIB-02@v1.0:合同条款核验金标清单").slice(0, 64), shortHash: hash("REF-LIB-02@v1.0:合同条款核验金标清单").slice(0, 8), level: "内部", allowedRoles: ["qa_auditor", "biz_owner", "eval_owner"] },
    ];
    st.programs=["v1","v2"].map((v,i)=>({
      id:"office@"+v,
      category:"office",
      cases:[1,2,3,4].slice(0,i?3:4).map(n=>({
        code:"P-"+n,
        title:"文档核对 "+n,
        input:"资料 "+n,
        steps:"比对",
        expected:"结果一致",
        filePath:n<3?`tests/office/check_doc.py`:n===3?`tests/office/check_table.py`:"",
        matches:n<3?[`tests/office/check_doc.py::check_${n}`]:n===3?["tests/office/check_table.py::check_a","tests/office/check_table.py::check_b"]:[],
        inputSchema:[{name:"query_input",type:"string",required:true},{name:"source_file",type:"file",required:false}]
      })),
      discoveredScripts:[
        {code:"P-1",selector:"tests/office/check_doc.py::check_1",filePath:"tests/office/check_doc.py",fnName:"check_1",title:"文档核对 1",inputSchema:[{name:"query_input",type:"string",required:true},{name:"source_file",type:"file",required:false}]},
        {code:"P-2",selector:"tests/office/check_doc.py::check_2",filePath:"tests/office/check_doc.py",fnName:"check_2",title:"文档核对 2",inputSchema:[{name:"query_input",type:"string",required:true}]},
        {code:"P-3",selector:"tests/office/check_table.py::check_a",filePath:"tests/office/check_table.py",fnName:"check_a",title:"表格核对 A（歧义候选）",inputSchema:[{name:"query_input",type:"string",required:true}]},
        {code:"P-3",selector:"tests/office/check_table.py::check_b",filePath:"tests/office/check_table.py",fnName:"check_b",title:"表格核对 B（歧义候选）",inputSchema:[{name:"query_input",type:"string",required:true}]},
        ...(i===0?[
          {code:"P-EXTRA-1",selector:"tests/office/check_footer.py::check_footer",filePath:"tests/office/check_footer.py",fnName:"check_footer",title:"页脚与页码合规校验",inputSchema:[{name:"query_input",type:"string",required:true},{name:"source_file",type:"file",required:false}]},
          {code:"P-EXTRA-2",selector:"tests/office/check_watermark.py::check_watermark",filePath:"tests/office/check_watermark.py",fnName:"check_watermark",title:"机密水印完整性校验",inputSchema:[{name:"query_input",type:"string",required:true}]}
        ]:[])
      ]
    }));
    st.taskBindings.forEach(b=>{b.qaOwner??="周经理"});
    st.humanBatches.splice(1,0,{...st.humanBatches[0],id:"HB-PPTX",batchKey:"HBK-PPTX",caseCode:"CASE-FILE-001",taskId:"TASK-2026-003",
      title:"季度汇总复核",sampleInput:"合成季度产量",sampleOutput:"季度汇总.pptx",sampleEvidence:"第二页季度对比",
      rater1Id:null,rater1Verdict:null,rater1:"待初评",state:"待初评",format:"pptx"});
    st.humanBatches.forEach((b,i)=>{b.anon=i+1;b.ratings=b.rater1Id?{[b.rater1Id]:{verdict:b.rater1Verdict,score:"5/5"}}:{};});
    st.roadmapFilterStatus=["ALL","pending","completed"].includes(st.roadmapFilterStatus)?st.roadmapFilterStatus:st.roadmapFilterStatus?.includes("已补齐")?"completed":"pending";
  }
  const versionCollections=()=>[state.caseSets,state.datasets,state.metrics,state.scorers,state.suites,state.executors,state.scenarioTemplates];
  const currentAsset=id=>versionCollections().flat().find(x=>x.id===id);
  function revision(x,copy=false){
    if(!writer()||retired(x))return toast(denied);
    const list=versionCollections().find(l=>l.includes(x)), stable=copy?uid("CS"):x.stable||x.id;
    const v=1+list.filter(y=>(y.stable||y.id)===stable).length;
    const y={...structuredClone(x),stable,id:copy?stable:uid(stable),version:"v"+v,status:"草稿",name:x.name+(copy?" 副本":" 修订 "+v),author:state.currentRole,qualStatus:"未校准",verified:false,grants:[],signed:{},trail:[],row:0};
    for(const k of Object.keys(y))if(/Approved|ConfirmedBy|approved|expiry|qualification|trial|validated|signedAt|authored|blindGrant|calibrated/i.test(k))delete y[k];
    if(list===state.scorers){
      // Calibration evidence belongs to the exact signed version.
      delete y.expires;
      delete y.fingerprint;
      delete y.config;
    }
    if(y.members){y.members.forEach(m=>{if(m.aiOrigin)m.aiConfirmed=false;if(m.automationRef)m.execMode="自动化 · 待试跑"});stamp(y);state.selectedCaseSetId=y.id;}
    else if(list===state.datasets){stamp(y);}
    list.unshift(y);done("新草稿 "+y.id+" · 未沿用签署、资格和盲测授权");
  }
  const qualityRole=()=>roleIs("qa_auditor");
  function history(x){
    if (!canAccessAssetCatalog()) {
      openAssetAccessDeniedModal("history");
      return;
    }
    const list=versionCollections().flat().filter(v=>(v.stable||v.id)===(x.stable||x.id));
    dialog("版本历史",table("固定版本|状态|引用任务",list.map(v=>[esc(v.id+" "+(v.version||"v1")),esc(v.status||"已发布"),esc(state.tasks.filter(t=>!isTaskRevoked(t.id)&&referenceIds(t).includes(v.id)).map(t=>t.id).join("、")||"无")]))+bar(versionButton(x),button("基于此版新建修订","revise",writer()&&!retired(x)?"":"需评测负责人和可用版本"),x.members?button("另存新集","copySet"):""));
    on("revise",()=>revision(x));on("copySet",()=>revision(x,true));
    all("[data-impact]",by("modal-card")).forEach(b=>b.onclick=()=>showImpact(x.id));
  }
  function fieldMeta(x={},category){
    const appType = x.applicableType || (category ? (category==="model"?"model":category==="general"?"general":"agent") : "general");
    const agentSub = x.agentSubtype ?? (category==="flow"?"workflow":(category==="office"||category==="car")?"autonomous":["rag","summary","extract"].includes(category)?"hybrid":"");
    const boundId = x.boundObjectId || "";
    const govTag = x.govTag || "常规（开发）";
    const level = x.classification || "内部";
    const pii = x.containsPii ? "是" : "否";
    const purpose = x.purpose || "内部评测";
    const summaryText = `${govTag} · ${level} · ${pii==="是"?"含敏感数据":"不含敏感数据"} · ${purpose}`;
    return `
      <div class="form-grid">
        ${input("meta-name","名称",x.name||"","text",true)}
        ${select("meta-app-type","适用对象类型",[["general","通用（模型与 Agent 均可复用）"],["model","模型评测"],["agent","Agent 评测"]],appType)}
      </div>
      <div class="form-grid">
        <div id="meta-agent-sub-wrap" ${appType==="agent"?"":"hidden"}>
          ${select("meta-agent-sub","Agent 子形态",[["","不限子形态（默认）"],["workflow","工作流型"],["autonomous","自主规划型"],["hybrid","混合应用（RAG / 摘要 / 抽取）"]],agentSub)}
        </div>
        ${select("meta-object","关联被测对象（选填，不绑版本号）",[["","不限定（按适用对象类型兼容）"],...stableObjectChoices()],boundId)}
      </div>
      <details class="collapsible-box" id="meta-gov-details">
        <summary>
          <span>治理与合规属性（已按默认预填，点击展开修改）</span>
          <span class="collapsible-summary-tags" id="meta-gov-summary">${esc(summaryText)}</span>
        </summary>
        <div class="collapsible-body">
          <div class="form-grid">
            ${select("meta-tag","治理主标签",["常规（开发）","回归","盲测","长尾对抗","留出","留出与盲测",govTag].filter((v,i,a)=>v&&a.indexOf(v)===i),govTag)}
            ${select("meta-level","数据密级",["公开","内部","机密","绝密"],level)}
            ${select("meta-pii","含个人信息或车内敏感数据",[["否","否（不含）"],["是","是（含敏感数据）"]],pii)}
            ${select("meta-purpose","获准用途",["内部评测","正式验收","裁判校准","专项合规","评测","回归","校准"].filter((v,i,a)=>v&&a.indexOf(v)===i),purpose)}
          </div>
        </div>
      </details>
    `;
  }
  function bindFieldMeta(){
    const sync=()=>{
      const at=val("meta-app-type")||"general";
      if(by("meta-agent-sub-wrap")) by("meta-agent-sub-wrap").hidden = at!=="agent";
      const sum=by("meta-gov-summary");
      if(sum){
        const tag=val("meta-tag")||"常规（开发）", lv=val("meta-level")||"内部", pii=val("meta-pii")==="是"?"含敏感数据":"不含敏感数据", purp=val("meta-purpose")||"内部评测";
        sum.textContent=`${tag} · ${lv} · ${pii} · ${purp}`;
      }
    };
    for(const id of ["meta-app-type","meta-agent-sub","meta-tag","meta-level","meta-pii","meta-purpose"]) on(id,sync,"onchange");
    on("meta-object",()=>{
      const bid=val("meta-object");
      if(bid){
        const o=getObject(bid);
        if(by("meta-app-type")) by("meta-app-type").value = o.category==="model"?"model":"agent";
        if(by("meta-agent-sub")) by("meta-agent-sub").value = o.category==="flow"?"workflow":(o.category==="office"||o.category==="car")?"autonomous":"hybrid";
      }
      sync();
    },"onchange");
    sync();
  }
  function meta(){
    const name=val("meta-name");
    if(!name){
      fieldErr("meta-name", "请填写必填项：名称");
      return;
    }
    by("meta-name")?.setAttribute("aria-invalid","false");
    const appType=val("meta-app-type")||"general";
    const agentSub=appType==="agent"?(val("meta-agent-sub")||""):"";
    const boundObjectId=val("meta-object")||"";
    const tag=val("meta-tag")||"常规（开发）";
    const classification=val("meta-level")||"内部";
    const pii=val("meta-pii")||"否";
    const purpose=val("meta-purpose")||"内部评测";
    const boundObj=boundObjectId?state.objects.find(o=>o.id===boundObjectId):null;
    const category=boundObj?boundObj.category:(appType==="model"?"model":appType==="general"?"general":agentSub==="workflow"?"flow":agentSub==="hybrid"?"rag":"office");
    const domain=boundObj?boundObj.domain:(getRoleObj().domain==="car"?"car":"enterprise");
    return {
      name, applicableType:appType, agentSubtype:agentSub, boundObjectId, objectId:boundObjectId||null,
      category, domain, govTag:tag.includes("留出")?"留出":tag, blind:tag.includes("盲测"),
      classification, containsPii:pii==="是", purpose
    };
  }
  function newSet(data){return {id:uid("CS"),version:"v1",status:"草稿",...data,members:[],recycledKeys:[],grants:[]};}
  function stamp(x){
    const {name,version,applicableType,agentSubtype,boundObjectId,objectId,classification,govTag,purpose,containsPii,blind,members,rows,id}=x;
    x.content_hash=hash({id,name,version,applicableType,agentSubtype,boundObjectId,objectId,classification,govTag,purpose,containsPii,blind,members,rows});
    x.hash=x.content_hash.slice(0,8);x.row=(x.row||0)+1;
  }
  function invalidate(c,why){
    c.trail??=[];c.trail.push({time:clock(),why,version:c.version,hash:c.content_hash,actor:getRoleObj().name});
    c.status="草稿";c.signed={};c.techConfirmedBy=c.bizConfirmedBy=null;c.validated=null;stamp(c);audit(why,c.id+" · "+c.hash);
  }
  const writable=(c,row=c?.row)=>writer()&&c&&c.status==="草稿"&&!retired(c)&&row===c.row;
  const changed="目标已变化、不可写或已发布，请重新核对";
  function editMeta(c){
    const row=c?.row;
    dialog(c?"编辑用例集元信息":"新建用例集",fieldMeta(c,c?.members.length?c.category:null),"保存草稿",()=>{
      if(!writer()||c&&!writable(c,row))return warn(changed);
      const data=meta();if(!data)return;
      const isNew=!c;
      if(isNew){c=newSet(data);state.caseSets.unshift(c);}
      Object.assign(c,data);invalidate(c,"保存元信息");
      state.selectedCaseSetId=c.id;
      done(isNew?`已保存草稿「${c.name}」，左侧已高亮选中并展示详情`:"已保存元信息草稿");
    });
    bindFieldMeta();
    by("meta-name").focus();
  }
  const shapes={model:"模型评测",flow:"Agent 评测 · 工作流型",office:"Agent 评测 · 自主规划型",car:"Agent 评测 · 自主规划型",rag:"Agent 评测 · 混合应用（RAG）",summary:"Agent 评测 · 混合应用（摘要）",extract:"Agent 评测 · 混合应用（抽取）",general:"通用（模型与 Agent 均可复用）"};
  const shape=c=>frontLabelOf(c);
  const placeholderOnly=v=>/^(tbd|待补全|待补充|待填写|[【（\[]?缺[^\n]*[】）\]])$/i.test(String(v??"").trim());
  const missing=v=>!String(v??"").trim()||placeholderOnly(v);
  function gaps(m){
    const fields=["title","expected",...Object.keys(m.extras||{})];
    const errors=fields.filter(k=>missing(m[k]??m.extras?.[k]));
    for(const opt of ["input","steps"]){if(String(m[opt]??"").trim()&&placeholderOnly(m[opt]))errors.push(opt);}
    const steps=(m.steps||"").split("\n").filter(Boolean),results=(m.expected||"").split("\n");
    if(steps.length>1) steps.forEach((s,i)=>{if(missing(s)||missing(results[i]))errors.push("步骤 "+(i+1)+" 的动作或预期")});
    const zh=k=>({title:"标题",input:"输入",steps:"步骤",expected:"预期"}[k]||k);
    return [...new Set([...errors.map(zh),...(m.missing_fields||[]).map(e=>zh(e.path))])];
  }
  const ai=m=>Boolean(m.aiOrigin||m.ai_origin||m.proposal_revision);
  function accept(c,m){
    if(!writable(c))return toast(changed);
    const problems=gaps(m);if(problems.length)return toast(m.code+" 缺少 "+problems.join("、"));
    m.aiConfirmed=true;m.ai_confirmed=true;m.confirmedBy=getRoleObj().name;invalidate(c,"人工确认 "+m.code);render();
  }
  function gate(c){
    if(c.members){
      if(!c.members.length)return "空集不能送签、签署或发布";
      for(const m of c.members){
        const issue=gaps(m);if(issue.length)return m.code+" 缺少 "+issue.join("、");
        if(ai(m)&&!m.aiConfirmed)return m.code+" 尚未人工确认";
        if((m.execMode||"").includes("待试跑"))return m.code+" 映射须重验";
      }
    }else{
      const hasDatasetItems=(c.rows?.length||0)>0||(c.samples||0)>0;
      if(!hasDatasetItems)return "空集不能送签、签署或发布";
    }
    if(state.demoFlags.versionChanged||retired(c))return changed;
    return "";
  }
  function openCaseSetConfirmModal(csId, focusQaTodoId) {
    const c = getCaseSet(csId);
    if (c) sign(c, focusQaTodoId || null);
  }
  function sign(c, focusQaTodoId = null){
    const isCaseSet = Boolean(c && c.members);
    const allCsQaTodos = isCaseSet ? (state.qaSpotCheckTodos || []).filter((q) => !q.done && (q.csId === c.id || q.assetId === c.id)) : [];
    const allowPublishedQa = Boolean(isCaseSet && published(c) && (focusQaTodoId || isCaseSetQaSuspended(c) || (roleIs("qa_auditor") && allCsQaTodos.length)));
    if(!readable() || (published(c) && !allowPublishedQa)) return toast(denied);
    if(!c.content_hash) stamp(c);
    const curFullDigest = isCaseSet ? computeCaseSetFullDigest(c) : c.content_hash;
    const row=c.row,h=c.content_hash,r=state.currentRole;
    const signatures=c.signed||{};
    const active=who=>Boolean(h&&signatures[who]&&signatures[who].hash===h&&signatures[who].actor===getRoleObj(who==="eval_owner" ? c.techSigner||who : who).name);
    const both=active("biz_owner")&&active("eval_owner");
    const pending=c.status==="待确认";
    const needsDisclosure=isCaseSet && (state.demoFlags.dualRole || (r==="sys_tech" && c.techSigner==="sys_tech"));
    const boundSigner = r==="biz_owner" || r===(c.techSigner||"eval_owner");
    const datasetDualBlocked=!isCaseSet&&state.demoFlags.dualRole;
    const qaFlagged = isCaseSet && isCaseSetQaSuspended(c);
    const gateErr=gate(c)||(datasetDualBlocked?"普通数据集不开放兼任签署例外，请改绑合格确认人":"")||(qaFlagged && !published(c) ? "质量审核抽检已标记异常退回，需由评测负责人（林工）独立复核确认后方可发布" : "");
    const aiItems=(c.members||[]).filter(ai);
    const unconfirmedAi=aiItems.filter(m=>!m.aiConfirmed);
    const boundObjName=c.boundObjectId?(state.objects.find(o=>o.id===c.boundObjectId)?.name||c.boundObjectId):"不限定（按适用对象类型兼容）";
    const message=published(c)?(qaFlagged?"已发布版本因抽检异常暂停新引用，待林工独立复核恢复":"已发布固定版本"):!pending?"验证类型、依赖和试评后送签":both?"双方已确认，待绑定的评测负责人发布（林工）":active("biz_owner")?"待绑定的评测负责人确认（林工）":active("eval_owner")?"待绑定的业务负责人确认（赵经理）":"待林工、赵经理分别确认";
    const canSignNow=!published(c)&&pending&&!gateErr&&boundSigner&&!active(r==="sys_tech"?"eval_owner":r);
    const activePendingQaSpot = allCsQaTodos.find((q) => q.id === focusQaTodoId) || allCsQaTodos[0] || null;
    const activeQaExpired = Boolean(activePendingQaSpot && activePendingQaSpot.fullDigest && activePendingQaSpot.fullDigest !== curFullDigest);
    dialog(`双人确认与发布 · ${c.name} ${c.version}`,`
      <div class="alert alert-info">
        <div>
          <strong>版本短指纹：</strong><span class="mono">${esc(c.hash)}</span> <button class="text-btn" data-copy="${esc(c.hash)}">复制</button>
          ｜共 <strong>${(c.members||c.rows||[]).length}</strong> 条 ｜严格按登录身份留痕，未绑定者严禁代签。
          <div class="muted mono" style="font-size:11.5px;margin-top:3px;">完整摘要：${esc(h)}</div>
        </div>
      </div>
      ${isCaseSet && roleIs("qa_auditor") && activePendingQaSpot ? `
        <div class="alert ${activeQaExpired ? "alert-warning" : "alert-info"}" id="m-cs-qa-spot-box" data-qa-todo-id="${esc(activePendingQaSpot.id)}" data-qa-todo-hash="${esc(activePendingQaSpot.hash || c.hash)}">
          <div>
            <strong>质量审核人（周经理）利益关联抽检工作区 [${esc(activePendingQaSpot.id)}]：</strong>
            绑定指纹 <span class="mono">${esc(activePendingQaSpot.hash || c.hash)}</span>（${activePendingQaSpot.memberCount ?? c.members.length} 条成员）｜披露人：${esc(activePendingQaSpot.disclosedBy || activePendingQaSpot.signer || "业务/技术确认人")} ｜说明：${esc(activePendingQaSpot.note || "已披露利益关联")}。
            ${activeQaExpired ? `<div style="margin-top:4px;color:var(--danger);"><strong>历史内容版本已失效：</strong>当前用例集已更新为指纹 <span class="mono">${esc(c.hash)}</span>（${c.members.length} 条），禁止用当前版本替代该历史抽检待办；可直接归档失效或按历史留痕标记异常。</div>` : ""}
            ${allCsQaTodos.length > 1 ? `<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;">${allCsQaTodos.map((q) => `<button type="button" class="btn btn-secondary btn-sm" data-switch-qa-todo="${esc(q.id)}">${esc(q.id)}（${esc(q.hash || "当前")}）</button>`).join("")}</div>` : ""}
            <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" id="m-cs-qa-spot-pass" ${activeQaExpired ? 'disabled title="历史待办已失效，不可按当前版本通过"' : ""}>抽检核查通过并归档</button>
              <button type="button" class="btn btn-danger-outline btn-sm" id="m-cs-qa-spot-flag">${published(c) ? "抽检标记异常并暂停新引用" : "抽检标记异常退回复核"}</button>
            </div>
          </div>
        </div>
      ` : ""}
      ${qaFlagged ? `
        <div class="alert alert-danger" id="m-cs-qa-flagged-block">
          <div>
            <strong>已被质审退回，须林工独立复核（已作废被测方披露确认）：</strong>
            ${published(c)
              ? "周经理对已发布版本标记异常退回，历史已冻结任务保持只读追溯，但当前版本已暂停新引用与未冻结任务冻结。请由评测负责人（林工）独立复核确认恢复新引用，或新建修订重新发布。"
              : "周经理抽检已标记异常并清空原被测方披露确认，禁止发布。请由评测负责人（林工）独立复核确认后方可继续。"}
            ${roleIs("eval_owner") ? `<div style="margin-top:8px;"><button type="button" class="btn btn-primary btn-sm" id="m-cs-tech">林工独立复核并确认${published(c) ? "恢复新引用" : ""}</button></div>` : ""}
          </div>
        </div>
      ` : ""}
      <div class="compliance-echo">
        <div class="compliance-echo-title">发布前治理与合规属性核验（业务负责人与评测负责人共同确认）</div>
        <div class="compliance-echo-grid">
          ${badgeHtml("适用对象类型：" + frontLabelOf(c), "info")}
          ${badgeHtml("关联被测对象：" + boundObjName, "neutral")}
          ${badgeHtml("治理主标签：" + (c.govTag||"常规（开发）"), (c.govTag||"").includes("留出")?"warning":"neutral")}
          ${badgeHtml("数据密级：" + (c.classification||"内部"), classTone(c.classification||"内部"))}
          ${badgeHtml(c.containsPii?"含个人信息/车内敏感数据":"不含敏感数据", c.containsPii?"danger":"success")}
          ${badgeHtml("获准用途：" + (c.purpose||"内部评测"), "neutral")}
        </div>
      </div>
      ${state.aiEnabled && isCaseSet ? `
        <div class="ai-card">
          <div class="ai-card-header">
            <span class="ai-badge">✦ 智能起草项发布前核对</span>
            ${unconfirmedAi.length ? badgeHtml(`存在 ${unconfirmedAi.length} 条未确认项 · 禁止发布`, "danger") : badgeHtml(aiItems.length ? `全部 ${aiItems.length} 条智能起草项已人工确认` : "无待确认的智能起草项", "success")}
          </div>
          ${aiItems.length ? aiItems.map((m) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-top:1px solid var(--ai-border);font-size:12.5px;gap:8px;">
              <span><span class="mono">${esc(m.code)}</span> ${esc(m.title)}</span>
              ${m.aiConfirmed ? badgeHtml("已确认", "success") : `<button type="button" class="btn btn-ai btn-sm" data-modal-confirm-ai="${esc(m.code)}">人工核对并确认</button>`}
            </div>
          `).join("") : `<div class="muted">当前用例集不含未确认的智能起草成员，可继续双人确认。</div>`}
        </div>
      ` : ""}
      ${isCaseSet ? `<p class="muted">普通用例集已批准 DEC-104-07 方案 A，兼任被测系统技术负责人的确认人须先披露，再由质量审核人抽检。</p>` : ""}
      ${isCaseSet && !published(c) && !pending && writer() && !qaFlagged
        ? select("cs-tech-signer","技术确认人",[["eval_owner","林工 · 评测负责人"],["sys_tech","王工 · 被测系统技术负责人（须披露）"]],"eval_owner") : ""}
      ${needsDisclosure && !published(c) ? `
        <div class="disclosure-box">
          <div class="disclosure-box-title">利益关联显式披露（已批准方案 A · 普通用例集兼任被测系统技术负责人）</div>
          <div class="muted" style="margin-bottom:8px;">当前绑定确认人兼任被测系统技术负责人：须在签前勾选并填写关联说明方可签署；签后系统将自动为质量审核人（周经理）生成绑定当前指纹的抽检待办并写入审计日志。</div>
          <label style="display:flex;align-items:flex-start;gap:6px;font-size:13px;margin-bottom:8px;cursor:pointer;">
            <input type="checkbox" id="c01-disclose" aria-required="true" />
            <span>我确认已显式披露兼任被测系统技术负责人的利益关联并接受质量审核人抽检<span class="req-star" aria-hidden="true">*</span></span>
          </label>
          ${input("c01-note","利益关联角色与说明","","text",true)}
        </div>
      ` : ""}
      <div class="switch-row" style="margin-bottom:8px;">
        <div>
          <label>1. 技术与结构核对（${c.techSigner==="sys_tech"?"被测系统技术负责人 · 王工":"评测负责人 · 林工"}）</label>
          <div class="muted">${active("eval_owner") || (published(c) && !qaFlagged) ? `已由 ${esc(signatures.eval_owner?.actor || c.techConfirmedBy || "林工")} 确认` : c.techSigner==="sys_tech"?"待王工披露关联后本人确认":"待绑定的评测负责人（林工）本人确认"}</div>
        </div>
        <div class="tools" style="margin:0;">
          ${active("eval_owner") || (published(c) && !qaFlagged) ? badgeHtml(esc(signatures.eval_owner?.actor || c.techConfirmedBy || "林工")+"已确认", "success") : badgeHtml("待确认", "warning") + (pending ? larkNudgeBtn("cs-tech-"+c.id, "林工", `${c.id} 资产技术核对确认`, c.classification||"内部") : "")}
        </div>
      </div>
      <div class="switch-row" style="margin-bottom:8px;">
        <div>
          <label>2. 业务范围与标准核对（业务负责人 · 赵经理）</label>
          <div class="muted">${active("biz_owner") || (published(c) && !qaFlagged) ? `已由 ${esc(signatures.biz_owner?.actor || c.bizConfirmedBy || "赵经理")} 确认` : "待绑定的业务负责人（赵经理）本人确认"}</div>
        </div>
        <div class="tools" style="margin:0;">
          ${active("biz_owner") || (published(c) && !qaFlagged) ? badgeHtml("赵经理已确认", "success") : badgeHtml("待确认", "warning") + (pending ? larkNudgeBtn("cs-biz-"+c.id, "赵经理", `${c.id} 资产业务范围确认`, c.classification||"内部") : "")}
        </div>
      </div>
      <p><strong>当前进度：</strong>${esc(message)}</p>
      ${gateErr ? `<div class="alert alert-danger"><div><strong>阻断原因：</strong>${esc(gateErr)}</div></div>` : ""}
      ${!published(c) ? bar(
        !pending ? button("验证与试评后送签","send",gateErr||(!writer()?"需评测负责人":""),true)
          : button("本人确认","sign",canSignNow?"":(gateErr||(!roleIs("biz_owner","eval_owner")?"仅绑定确认人本人可签署（严禁代签）":"当前身份已完成确认")),true) + button("撤回","withdraw",writer()?"":"需评测负责人"),
        button("正式发布固定版本","publish",both&&writer()&&!gateErr?"":message,both&&writer()&&!gateErr)
      ) : ""}
      <div style="margin-top:12px;">
        <strong style="font-size:13px;">签署与失效审计留痕（只追加，${(c.trail||[]).length} 条）</strong>
        ${table("时间|人员|职责与操作|版本|签署或失效前摘要",(c.trail||[]).map(x=>[x.time,x.actor,esc(x.why),x.version,`<span class="mono">${esc(x.hash)}</span>`]))}
      </div>
    `);
    all("[data-copy]",by("modal-card")).forEach(b=>b.onclick=()=>{toast(`已复制短指纹：${b.dataset.copy}`);});
    all("[data-switch-qa-todo]",by("modal-card")).forEach(b=>b.onclick=()=>sign(c,b.dataset.switchQaTodo));
    all("[data-modal-confirm-ai]",by("modal-card")).forEach(b=>b.onclick=()=>{
      const mem=(c.members||[]).find(x=>x.code===b.dataset.modalConfirmAi);
      if(!mem)return;
      if(!writable(c))return warn(changed);
      const problems=gaps(mem);
      if(problems.length)return warn(mem.code+" 缺少 "+problems.join("、"));
      mem.aiConfirmed=mem.ai_confirmed=true;mem.confirmedBy=getRoleObj().name;
      invalidate(c,"人工确认 "+mem.code);render();sign(c, focusQaTodoId);
    });
    // QA spot-check pass / flag handlers (CF-07)
    on("m-cs-qa-spot-pass", () => {
      if (!activePendingQaSpot || !roleIs("qa_auditor")) return;
      if (activeQaExpired) return warn("该抽检待办绑定的历史指纹已失效，禁止以当前版本替代通过。");
      activePendingQaSpot.done = true;
      activePendingQaSpot.result = "PASS";
      c.qaSpotFlagged = false;
      c.qaSpotFlaggedTodoId = null;
      audit("质审利益关联抽检通过", `${c.id} [${activePendingQaSpot.id}] · 指纹 ${activePendingQaSpot.hash || c.hash}`);
      render();
      sign(c);
      toast(`已完成抽检 [${activePendingQaSpot.id}] 并归档通过。`);
    });
    on("m-cs-qa-spot-flag", () => {
      if (!activePendingQaSpot || !roleIs("qa_auditor")) return;
      activePendingQaSpot.done = true;
      if(activeQaExpired){
        activePendingQaSpot.result = "EXPIRED";
        audit("归档失效版本抽检", activePendingQaSpot.id+" · "+activePendingQaSpot.hash);
        render();
        return sign(c);
      }
      activePendingQaSpot.result = "FLAGGED";
      c.qaSpotFlagged = true;
      c.qaSpotFlaggedTodoId = activePendingQaSpot.id;
      c.qaSpotFlaggedDigest = curFullDigest;
      c.qaSpotFlaggedAt = clock();
      if (!published(c)) {
        delete c.signed.eval_owner;
        c.techConfirmedBy = null;
        c.row++;
      } else {
        c.techConfirmedBy = null;
      }
      (c.trail ??= []).push({ time: clock(), actor: getRoleObj().name, why: `质审抽检 [${activePendingQaSpot.id}] 标记异常退回（作废披露确认${published(c) ? "并暂停新引用" : ""}）`, version: c.version, hash: h });
      audit("质审利益关联抽检标记异常退回", `${c.id} [${activePendingQaSpot.id}] · ${published(c) ? "已发布暂停新引用" : "退回草稿清空确认"}`);
      render();
      sign(c);
      toast(published(c) ? "已标记异常并暂停该已发布版本的新引用，待林工独立复核恢复。" : "已标记异常退回并清空原披露确认，待林工独立复核。");
    });
    // Lin Gong independent recovery for QA-flagged CaseSet
    on("m-cs-tech", () => {
      if (!roleIs("eval_owner")) return warn("仅评测负责人（林工）可执行独立复核确认。");
      if (!qaFlagged || !isCaseSetQaSuspended(c) || c.row!==row || !writer() || c.content_hash!==h) return warn(changed);
      c.qaSpotFlagged = false;
      c.qaSpotFlaggedTodoId = null;
      c.qaSpotFlaggedDigest = null;
      c.techSigner = "eval_owner";
      c.techConfirmedBy = "林工";
      c.signed.eval_owner={actor:"林工",why:"独立复核",hash:h,time:clock()};
      c.row++;
      (c.trail ??= []).push({ time: clock(), actor: "林工", why: published(c) ? "评测负责人独立复核通过，恢复已发布版本新引用" : "评测负责人独立复核通过，解除异常退回标记", version: c.version, hash: h });
      audit("评测负责人独立复核恢复用例集", `${c.id} · 指纹 ${c.hash}`);
      render();
      sign(c);
      toast(published(c) ? "林工已完成独立复核，已恢复该版本的新引用资格。" : "林工已完成独立复核，可继续双人确认发布。");
    });
    function check(){
      if(c.row!==row||r!==state.currentRole||c.content_hash!==h||!readable()||published(c)||state.demoFlags.noWrite||gate(c)||(!isCaseSet&&state.demoFlags.dualRole)){warn(changed);return false;}
      return true;
    }
    on("send",()=>{if(check()&&writable(c,row)){c.techSigner=isCaseSet && val("cs-tech-signer")==="sys_tech" ? "sys_tech" : "eval_owner";c.status="待确认";c.validated=h;c.signed={};c.row++;render();sign(c);}});
    on("withdraw",()=>{if(writer()&&c.row===row&&c.status==="待确认"){invalidate(c,"撤回，原签署失效");done("已撤回，须重新确认");}});
    on("sign",()=>{
      if(!check()||!canSignNow||c.validated!==h)return;
      let why=getRoleObj().title+"本人签署";
      if(needsDisclosure){
        const checked=by("c01-disclose")?.checked;
        const note=val("c01-note");
        if(!checked||!note){
          if(!note)by("c01-note")?.setAttribute("aria-invalid","true");
          return warn("请先勾选利益关联披露并填写关联说明后再签署");
        }
        why+=`（已披露利益关联：${note}）`;
        c.conflictDisclosed=true;c.conflictDisclosureNote=note;
        const spotId = `QASC-${String(state.nextQaSpotSeq++).padStart(3, "0")}`;
        state.qaSpotCheckTodos.unshift({
          id: spotId, assetId: c.id, csId: c.id,
          assetName: `${c.name} ${c.version}`, csName: `${c.name} ${c.version}`,
          signer: getRoleObj().name, disclosedBy: getRoleObj().name,
          hash: c.hash, fullDigest: curFullDigest, memberCount: (c.members || []).length, membersSnapshot: structuredClone(c.members || []),
          note, time: clock(), done: false
        });
        audit("普通用例集利益关联披露签署",`${c.id} [${spotId}] · ${getRoleObj().name} · 指纹 ${c.hash} · 自动生成质审抽检待办（${note}）`);
      }
      const signRole = roleIs("sys_tech") ? "eval_owner" : r;
      const x={time:clock(),actor:getRoleObj().name,why,version:c.version,hash:h};
      c.signed[signRole]=x;(c.trail??=[]).push(x);c.row++;render();sign(c);
    });
    on("publish",()=>{if(check()&&pending&&both&&writer()&&c.validated===h&&active("biz_owner")&&active("eval_owner")&&!isCaseSetQaSuspended(c)){
      c.status="已发布";c.row++;c.techConfirmedBy=c.signed.eval_owner.actor;c.bizConfirmedBy="赵经理";done("已发布固定版本");
    }});
  }
  function filterRows(){
    const page=state.topModule==="assets"?(state.assetCat==="objects"?"objects":state.assetSub):null;
    if(!page||!readable())return;
    if(page==="casesets"){
      if(state.batchImportState||state.autoAssocState)return;
      const cards=all("[data-cs-card]",by("main-content"));
      if(!by("search")||!by("total"))return;
      const f=state.filters[page]??={};
      function applyCs(){
        Object.assign(f,{term:val("search"),status:val("stateFilter"),group:val("groupFilter"),level:val("levelFilter")});
        let count=0;
        cards.forEach(card=>{
          const txt=card.textContent.toLowerCase();
          const matchTerm=!f.term||txt.includes(f.term.toLowerCase());
          const matchState=!f.status||txt.includes(f.status.toLowerCase());
          const matchGroup=!f.group||txt.includes(f.group.toLowerCase())||(f.group==="Agent 评测"&&/agent|工作流|自主|混合应用|rag|office/i.test(txt));
          const matchLevel=!f.level||txt.includes(f.level.toLowerCase());
          card.hidden=!(matchTerm&&matchState&&matchGroup&&matchLevel);
          if(!card.hidden)count++;
        });
        by("total").textContent="共 "+count+" 条";
      }
      on("search",applyCs,"oninput");on("stateFilter",applyCs,"onchange");on("groupFilter",applyCs,"onchange");on("levelFilter",applyCs,"onchange");
      on("resetSearch",()=>{delete state.filters[page];render();});applyCs();
      return;
    }
    const wrap=by("main-content").querySelector(".table-wrap");if(!wrap||["references","calibration"].includes(page))return;
    const rows=all("tbody tr",wrap);
    const list=({metrics:state.metrics,scorers:state.scorers,executors:state.executors,suite_list:state.suites})[page];
    if(list)rows.forEach((row,i)=>{if(list[i])row.lastElementChild.insertAdjacentHTML("beforeend"," "+historyBtn(list[i]));});
    const f=state.filters[page]??={};
    const statusOptions=page==="objects"?["已就绪","待接入验证","已停用"]:["已发布","草稿","待确认","已停用","未校准","已获正式资格"];
    const typeOptions=["模型评测","Agent 评测","工作流型","自主规划型","混合应用","通用","Office","RAG"];
    const levelOptions=["内部","机密","受控","常规（开发）","回归","发布前门禁","封存留出"];
    wrap.insertAdjacentHTML("beforebegin",`<div class="asset-filter-bar" role="search" aria-label="资产筛选栏">
      <label class="af-item af-keyword"><span class="sr-only">关键词</span><input id="search" type="text" value="${esc(f.term||"")}" placeholder="搜索名称 / 编号 / 关键词" /></label>
      <label class="af-item af-type"><span class="af-lbl">适用对象</span><select id="groupFilter">${[["","全部类型"],...typeOptions].map(x=>Array.isArray(x)?x:[x,x]).map(([v,l])=>`<option value="${esc(v)}" ${(f.group||"")===v?"selected":""}>${esc(l)}</option>`).join("")}</select></label>
      <label class="af-item af-status"><span class="af-lbl">状态</span><select id="stateFilter">${[["","全部状态"],...statusOptions].map(x=>Array.isArray(x)?x:[x,x]).map(([v,l])=>`<option value="${esc(v)}" ${(f.status||"")===v?"selected":""}>${esc(l)}</option>`).join("")}</select></label>
      <label class="af-item af-level"><span class="af-lbl">密级／标签</span><select id="levelFilter">${[["","全部密级/标签"],...levelOptions].map(x=>Array.isArray(x)?x:[x,x]).map(([v,l])=>`<option value="${esc(v)}" ${(f.level||"")===v?"selected":""}>${esc(l)}</option>`).join("")}</select></label>
      <button type="button" class="btn btn-secondary btn-sm af-reset" id="resetSearch">清空</button>
      <span id="total" aria-live="polite" class="muted af-count"></span>
    </div>`);
    function apply(){
      Object.assign(f,{term:val("search"),status:val("stateFilter"),group:val("groupFilter"),level:val("levelFilter")});
      let count=0;
      rows.forEach(row=>{
        const txt=row.textContent.toLowerCase();
        const matchTerm=!f.term||txt.includes(f.term.toLowerCase());
        const matchState=!f.status||txt.includes(f.status.toLowerCase());
        const matchGroup=!f.group||txt.includes(f.group.toLowerCase())||(f.group==="Agent 评测"&&/agent|工作流|自主|混合应用|rag|office/i.test(txt));
        const matchLevel=!f.level||txt.includes(f.level.toLowerCase());
        row.hidden=!(matchTerm&&matchState&&matchGroup&&matchLevel);
        if(!row.hidden)count++;
      });
      by("total").textContent="共 "+count+" 条";
    }
    on("search",apply,"oninput");on("stateFilter",apply,"onchange");on("groupFilter",apply,"onchange");on("levelFilter",apply,"onchange");
    on("resetSearch",()=>{delete state.filters[page];render();});apply();
  }
  function bindWorkspace(){
    filterRows();bindCases();bindHuman();bindEnvironment();bindCalibration();bindWizard(getActiveTaskObj());
    on("guide",help);
    on("roles",()=>{document.getElementById("user-menu-popover")?.classList.add("hidden");document.getElementById("btn-user-menu")?.setAttribute("aria-expanded","false");dialog("职责速查",table("身份|职责",ROLES.map(r=>[r.name,r.title]))+"请向平台管理员申请职责与数据授权。未绑定者不可代签。");});
    all("[data-history]").forEach(b=>b.onclick=()=>history(currentAsset(b.dataset.history)));
    on("btn-add-object",()=>objectForm());
    getVisibleObjects().forEach(x=>{
      on("verify"+x.id,()=>objectForm(x));on("version"+x.id,()=>objectForm(x,true));
      on("task"+x.id,()=>{startNewTask("formal");by("wiz-object").value=x.id;by("wiz-object").onchange({target:by("wiz-object")});});
    });
    on("btn-open-ds-import",()=>importer(null,true));on("btn-open-ds-import-2",()=>importer(null,true));
    const DS_SAMPLE_HIDDEN_KEYS = new Set([
      "expected", "reference", "ref", "hidden_rubric", "independent_ref",
      "gold_answer", "gold_answer_page", "gold_chunks", "reference_answer",
      "scoring_rubric", "rubric", "secret_ref", "credentials", "token",
      "answers", "anchors",
    ]);
    function sanitizeDatasetSample(value) {
      if (Array.isArray(value)) return value.map(sanitizeDatasetSample);
      if (value && typeof value === "object") {
        const out = {};
        Object.keys(value).forEach((k) => {
          if (DS_SAMPLE_HIDDEN_KEYS.has(String(k).toLowerCase())) return;
          out[k] = sanitizeDatasetSample(value[k]);
        });
        return out;
      }
      return value;
    }
    function isDatasetSealed(ds) {
      const label = String(ds?.primaryLabel || "").toUpperCase();
      if (label === "BLIND" || label === "HOLDOUT") return true;
      const tag = String(ds?.govTag || "");
      return /留出|盲测|盲评|BLIND|HOLDOUT/i.test(tag);
    }
    function resolveDatasetSamples(ds) {
      if (!ds || isDatasetSealed(ds)) return [];
      if (Array.isArray(ds.rows)) {
        return ds.rows.map((m, idx) => {
          const clean = sanitizeDatasetSample(m);
          const id = String(clean.source_sample_id || clean.code || `${ds.id}-S${String(idx + 1).padStart(3, "0")}`);
          const inputs = sanitizeDatasetSample(
            clean.inputs && typeof clean.inputs === "object"
              ? clean.inputs
              : { input: clean.input || "", context: clean.context || "" }
          );
          const summary = String(clean.summary || clean.input || Object.values(inputs).filter(Boolean).join(" · ") || "—");
          const sliceTags = Array.isArray(clean.slice_tags)
            ? clean.slice_tags
            : (clean.context ? [String(clean.context)] : ["imported"]);
          return {
            source_sample_id: id,
            summary,
            inputs,
            slice_tags: sliceTags,
            attachment_source: String(clean.attachment_source || clean.context || "导入样本"),
          };
        });
      }
      const total = Math.max(0, Number(ds.samples || 0));
      if (total === 0) return [];
      const presets = {
        "DS-OFFICE-GEN": {
          prefix: "GEN",
          slices: [["pptx-gen", "multi-file"], ["docx-spec", "compliance"], ["xlsx-summary", "formula"], ["md-report", "large-attachment"]],
          templates: [
            (n) => ({
              summary: `基于研发周报与里程碑表格生成评审汇报 PPTX（场景 #${n}）`,
              inputs: { requirement_text: `整合 2 份研发输入文档生成 12 页评审汇报 PPTX，保留数据口径出处（样本 #${n}）`, output_format: "PPTX", input_files_with_role: [{ role: "spec", name: `design_spec_${n}.docx` }, { role: "data", name: `metrics_${n}.xlsx` }] },
              attachment_source: `附件 2 份（${(6.2 + (n % 9) * 1.4).toFixed(1)} MB）· 对象存储引用`,
            }),
            (n) => ({
              summary: `依据规范模板与变更清单输出正式 DOCX 评审纪要（场景 #${n}）`,
              inputs: { requirement_text: `按标准纪要模板汇总跨模块接口评审结论与风险项（样本 #${n}）`, output_format: "DOCX", input_files_with_role: [{ role: "template", name: `minutes_tpl_${n}.docx` }] },
              attachment_source: `附件 1 份（${(1.8 + (n % 5) * 0.6).toFixed(1)} MB）· 合成来源`,
            }),
          ],
        },
        "DS-RAG-POLICY": {
          prefix: "RAG",
          slices: [["policy-2026", "conflict-resolution"], ["unanswerable", "refusal"], ["multi-hop", "citation"], ["effective-date", "versioning"]],
          templates: [
            (n) => ({
              summary: `差旅/采购/研发制度 2026 修订条款与旧版口径冲突问答（样本 #${n}）`,
              inputs: { query: `请依据现行有效制度说明第 ${(n % 12) + 1} 条审批上限及例外条件（样本 #${n}）`, domain: "enterprise-policy", top_k: 5, require_citation: true },
              attachment_source: `制度语料切片 v2 · 来源库 REF-DOC-${String((n % 18) + 1).padStart(2, "0")}`,
            }),
            (n) => ({
              summary: `未公开敏感边界问题拒答校验（无答案样本 #${n}）`,
              inputs: { query: `查询未公开薪资档位或未发布项目预算明细（边界拒答样本 #${n}）`, domain: "boundary-refusal", top_k: 5, require_citation: true },
              attachment_source: `纯文本提问 · 合成拒答切片`,
            }),
          ],
        },
        "DS-FIN-NC-MINI": {
          prefix: "FIN",
          slices: [["macro-research", "non-commercial"], ["ratio-analysis", "table-qa"], ["risk-disclosure", "summary"]],
          templates: [
            (n) => ({
              summary: `公开年报摘要指标提取与非商用研究问答（样本 #${n}）`,
              inputs: { question: `对比公开样本财报近两期毛利率变化及主要驱动因素（样本 #${n}）`, license_scope: "CC-BY-NC-4.0", language: "zh-CN" },
              attachment_source: `公开研究语料摘要 · CC-BY-NC-4.0`,
            }),
          ],
        },
      };
      const cfg = presets[ds.id] || {
        prefix: String(ds.id || "SMP").replace(/[^A-Z0-9]/gi, "").slice(0, 6).toUpperCase() || "SMP",
        slices: [["general", "readonly-preview"], ["boundary", "sanity"]],
        templates: [
          (n) => ({
            summary: `${ds.name} 常规只读评测样本输入 #${n}`,
            inputs: { prompt: `常规只读样本输入内容 #${n}（资产 ${ds.id}）`, locale: "zh-CN" },
            attachment_source: `合成样本来源 · ${ds.id}`,
          }),
        ],
      };
      const list = [];
      for (let idx = 1; idx <= total; idx += 1) {
        const tpl = cfg.templates[(idx - 1) % cfg.templates.length](idx);
        const sliceTags = cfg.slices[(idx - 1) % cfg.slices.length];
        list.push(sanitizeDatasetSample({
          source_sample_id: `${cfg.prefix}-${String(idx).padStart(3, "0")}`,
          summary: tpl.summary,
          inputs: tpl.inputs,
          slice_tags: sliceTags,
          attachment_source: tpl.attachment_source,
        }));
      }
      return list;
    }
    function openDatasetDetailModal(x) {
      const hasAccess = canAccessAssetCatalog();
      if (!hasAccess) {
        openAssetAccessDeniedModal("dataset");
        return;
      }
      const sealed = isDatasetSealed(x);
      const allSamples = hasAccess && !sealed ? resolveDatasetSamples(x) : [];
      const totalCount = hasAccess ? (Array.isArray(x.rows) ? x.rows.length : Number(x.samples || 0)) : 0;
      const pageSize = 20;
      const viewState = { q: "", sliceTag: "", page: 1, expanded: new Set() };
      const allSliceTags = [...new Set(allSamples.flatMap((s) => s.slice_tags || []))];
      state.activeAssetDetail = { cat: "data", sub: "datasets", id: x.id, version: x.version || "" };
      syncHashFromState(true);

      const mappingHtml = (x.mappingCols && x.mappingCols.length)
        ? `<details class="ds-mapping-details"><summary>字段列映射声明（${x.mappingCols.length} 列 · 独立参考列分权封存）</summary><div style="margin-top:8px;">${table("原列|目标映射|隔离属性", x.mappingCols.map((m) => [esc(m.src), esc(m.target), m.isRef ? badgeHtml("独立封存参考 · 预览剥离", "danger") : badgeHtml("执行输入", "info")]))}</div></details>`
        : "";

      const metaHtml = `<div class="ds-detail-meta">
            <span class="mono"><strong>${esc(x.id)}</strong> · ${esc(explicitAssetVersion(x))}</span>
            ${badgeHtml(x.status || "已发布", statusTone(x.status || "已发布"))}
            ${badgeHtml(x.govTag || "常规（开发）", sealed ? "warning" : "neutral")}
            ${badgeHtml(x.classification || "内部", classTone(x.classification || "内部"))}
            <span class="muted mono">指纹 ${esc(x.hash || "—")}</span>
            <span>共 <strong>${totalCount}</strong> 条样本</span>
          </div>`;

      dialog(x.name, `${metaHtml}${mappingHtml}<section id="ds-samples-section" class="ds-samples-section" aria-label="数据条目明细"></section>`);

      const sectionEl = document.getElementById("ds-samples-section");
      if (!sectionEl) return;

      function renderSamplesSection() {
        if (!hasAccess) {
          sectionEl.dataset.visibilityMode = "PERMISSION_DENIED";
          sectionEl.dataset.reasonCode = "ACCESS_DENIED";
          sectionEl.innerHTML = `
            <div class="ds-samples-header"><h4>数据条目明细</h4>${badgeHtml("403 · 最小可见拦截", "danger")}</div>
            <div class="ds-sealed-card is-denied" role="status">
              <strong>无权查看该数据集条目明细</strong>
              <div>当前账号无该项目或业务域查看权限（或授权已撤销），按最小可见原则不返回样本总数与任何条目内容。</div>
            </div>`;
          return;
        }
        if (sealed) {
          sectionEl.dataset.visibilityMode = "COUNT_ONLY_SEALED";
          sectionEl.dataset.reasonCode = "SEALED_GOVERNANCE_LABEL";
          sectionEl.innerHTML = `
            <div class="ds-samples-header">
              <h4>数据条目明细（共 ${totalCount} 条）</h4>
              ${badgeHtml("COUNT_ONLY_SEALED · 严守隔离红线", "warning")}
            </div>
            <div class="ds-sealed-card" role="status">
              <strong>共 ${totalCount} 条样本；该数据集为盲测／留出集，已按隔离规则隐藏条目明细</strong>
              <div>当前治理标签为「${esc(x.govTag)}」。依据盲测／留出与独立参考隔离红线，后端与界面仅展示样本总数与治理声明，严禁返回或预览任何样本行内容及独立封存参考答案。</div>
            </div>`;
          return;
        }
        if (totalCount === 0 || allSamples.length === 0) {
          sectionEl.dataset.visibilityMode = "EMPTY";
          sectionEl.dataset.reasonCode = "NO_SAMPLES";
          sectionEl.innerHTML = `
            <div class="ds-samples-header"><h4>数据条目明细（共 0 条）</h4>${badgeHtml("暂无条目", "neutral")}</div>
            <div class="ds-empty-card" role="status">
              <strong>当前版本暂无数据条目</strong>
              <div>请在草稿态使用「批量导入与列映射」导入样本数据，经校验与双人确认后发布版本。</div>
              ${writer() ? `<div><button type="button" class="btn btn-primary btn-sm" id="btn-ds-empty-import">前往草稿态导入</button></div>` : ""}
            </div>`;
          const importBtn = document.getElementById("btn-ds-empty-import");
          if (importBtn) importBtn.onclick = () => { closeModal(); importer(null, true); };
          return;
        }

        sectionEl.dataset.visibilityMode = "READONLY_SAMPLES";
        sectionEl.dataset.reasonCode = "AUTHORIZED_REGULAR_DATASET";
        const qNorm = viewState.q.trim().toLowerCase();
        const filtered = allSamples.filter((row) => {
          const hitSlice = !viewState.sliceTag || (row.slice_tags || []).includes(viewState.sliceTag);
          if (!hitSlice) return false;
          if (!qNorm) return true;
          return row.source_sample_id.toLowerCase().includes(qNorm)
            || row.summary.toLowerCase().includes(qNorm)
            || row.attachment_source.toLowerCase().includes(qNorm)
            || JSON.stringify(row.inputs).toLowerCase().includes(qNorm);
        });
        const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
        if (viewState.page > totalPages) viewState.page = totalPages;
        const startIdx = (viewState.page - 1) * pageSize;
        const pageItems = filtered.slice(startIdx, startIdx + pageSize);

        const rowsHtml = pageItems.length
          ? pageItems.map((row) => {
              const isOpen = viewState.expanded.has(row.source_sample_id);
              const inputEntries = Object.entries(row.inputs || {});
              return `
                <tr data-ds-sample-row="${esc(row.source_sample_id)}">
                  <td class="mono col-nowrap"><strong>${esc(row.source_sample_id)}</strong></td>
                  <td class="ds-sample-summary">${esc(row.summary)}</td>
                  <td><div class="badge-group">${(row.slice_tags || []).map((t) => badgeHtml(t, "neutral")).join("")}</div></td>
                  <td class="muted">${esc(row.attachment_source)}</td>
                  <td class="col-actions"><button type="button" class="text-btn" data-ds-sample-toggle="${esc(row.source_sample_id)}" aria-expanded="${isOpen ? "true" : "false"}">${isOpen ? "收起" : "展开查看"}</button></td>
                </tr>
                ${isOpen ? `
                  <tr class="ds-sample-expand-row" data-ds-sample-detail="${esc(row.source_sample_id)}">
                    <td colspan="5">
                      <div class="ds-sample-detail-box">
                        <div class="ds-sample-kv">
                          ${inputEntries.map(([k, v]) => `<div class="ds-sample-kv-item"><div class="ds-sample-kv-k mono">${esc(k)}</div><div>${esc(typeof v === "string" ? v : JSON.stringify(v))}</div></div>`).join("")}
                        </div>
                        <pre class="ds-sample-json">${esc(JSON.stringify(row.inputs, null, 2))}</pre>
                        <div class="ds-sample-guard-note">只读输入投影 · 已按隔离规则剥离独立封存参考答案（independent_ref / gold_answer / hidden_rubric）与评分标尺。</div>
                      </div>
                    </td>
                  </tr>
                ` : ""}`;
            }).join("")
          : `<tr><td colspan="5" class="muted" style="text-align:center;padding:16px;">未找到符合当前搜索或切片筛选条件的数据条目。</td></tr>`;

        sectionEl.innerHTML = `
          <div class="ds-samples-header">
            <h4>数据条目明细（共 ${totalCount} 条）</h4>
            ${badgeHtml("只读预览 · 独立参考答案已剥离", "info")}
          </div>
          <div class="ds-samples-banner" role="note">
            <strong>只读预览 · 独立参考答案已按隔离规则剥离</strong>
            <span>当前为常规已发布数据集，项目内获授权角色可分页只读核对执行输入字段（默认每页 ${pageSize} 条）。</span>
          </div>
          <div class="ds-samples-toolbar">
            <input type="search" id="ds-sample-search" aria-label="搜索样本编号或输入关键词" placeholder="按样本编号或输入关键词搜索…" value="${esc(viewState.q)}" />
            <select id="ds-sample-slice" aria-label="按切片标签筛选">
              <option value="">全部切片标签（${allSliceTags.length}）</option>
              ${allSliceTags.map((tag) => `<option value="${esc(tag)}"${viewState.sliceTag === tag ? " selected" : ""}>${esc(tag)}</option>`).join("")}
            </select>
            <span class="ds-samples-count">命中 ${filtered.length} / 共 ${totalCount} 条</span>
          </div>
          <div class="table-wrap">
            <table class="data-table ds-samples-table">
              <thead><tr><th>样本编号</th><th>输入内容摘要</th><th>切片标签</th><th>附件 / 来源标识</th><th>操作</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
          <div class="ds-pagination">
            <span id="ds-sample-page-info" class="muted">第 ${viewState.page} / ${totalPages} 页 · 显示第 ${filtered.length ? startIdx + 1 : 0}–${Math.min(startIdx + pageSize, filtered.length)} 条（每页 ${pageSize} 条）</span>
            <div class="ds-pagination-controls">
              <button type="button" class="btn btn-secondary btn-sm" id="ds-sample-prev" ${viewState.page <= 1 ? "disabled" : ""}>上一页</button>
              <button type="button" class="btn btn-secondary btn-sm" id="ds-sample-next" ${viewState.page >= totalPages ? "disabled" : ""}>下一页</button>
            </div>
          </div>`;

        const searchEl = document.getElementById("ds-sample-search");
        if (searchEl) {
          searchEl.oninput = (ev) => {
            viewState.q = ev.target.value;
            viewState.page = 1;
            renderSamplesSection();
            const nextInput = document.getElementById("ds-sample-search");
            if (nextInput) { nextInput.focus(); nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length); }
          };
        }
        const sliceEl = document.getElementById("ds-sample-slice");
        if (sliceEl) {
          sliceEl.onchange = (ev) => {
            viewState.sliceTag = ev.target.value;
            viewState.page = 1;
            renderSamplesSection();
          };
        }
        const prevBtn = document.getElementById("ds-sample-prev");
        if (prevBtn) prevBtn.onclick = () => { if (viewState.page > 1) { viewState.page -= 1; renderSamplesSection(); } };
        const nextBtn = document.getElementById("ds-sample-next");
        if (nextBtn) nextBtn.onclick = () => { if (viewState.page < totalPages) { viewState.page += 1; renderSamplesSection(); } };
        sectionEl.querySelectorAll("[data-ds-sample-toggle]").forEach((btn) => {
          btn.onclick = () => {
            const sid = btn.dataset.dsSampleToggle;
            if (viewState.expanded.has(sid)) viewState.expanded.delete(sid);
            else viewState.expanded.add(sid);
            renderSamplesSection();
          };
        });
      }

      renderSamplesSection();
    }
    state.datasets.forEach((x,i)=>{
      on("dsSign"+i,()=>sign(x));
      on("dataset"+i,()=>openDatasetDetailModal(x));
    });
    // AIEV-489: Unified read-only structured asset detail modal for regular asset kinds
    // (scenario / suite / metric / check / gate / executor / adapter / environment / object)
    const ASSET_READONLY_HIDDEN_KEYS = new Set([
      "expected", "expected_output", "expectation", "reference", "reference_answer",
      "independent_ref", "gold_answer", "gold_answer_page", "gold_chunks",
      "hidden_rubric", "scoring_rubric", "rubric", "answers", "anchors",
      "secret_ref", "credential_ref", "credentials", "secret", "client_secret",
      "api_key", "apikey", "access_token", "refresh_token", "token",
      "password", "passwd", "private_key", "authorization", "cookie", "signers",
    ]);
    const ASSET_READONLY_HIDDEN_SUFFIXES = ["_secret", "_token", "_password", "_api_key", "_credential"];
    function sanitizeAssetReadonlyValue(value) {
      if (Array.isArray(value)) return value.map(sanitizeAssetReadonlyValue);
      if (value && typeof value === "object") {
        const out = {};
        Object.keys(value).forEach((k) => {
          const low = String(k).toLowerCase();
          if (ASSET_READONLY_HIDDEN_KEYS.has(low)) return;
          if (ASSET_READONLY_HIDDEN_SUFFIXES.some((sfx) => low.endsWith(sfx))) return;
          out[k] = sanitizeAssetReadonlyValue(value[k]);
        });
        return out;
      }
      return value;
    }
    function resolveAssetRefSummary(refKind, refId, refVersion = "") {
      if (!refId) return null;
      if (refKind === "object") {
        const obj = findAssetByIdAndVersion(state.objects, refId, refVersion);
        return obj
          ? { ref_type: "OBJECT_VERSION", id: obj.id, name: obj.name, kind: frontLabelOf(obj), version: explicitAssetVersion(obj), rawVersion: obj.version || obj.swVersion || obj.modelVersion || "", availability: obj.status || "已就绪", nav: { cat: "objects", sub: "connect" } }
          : null;
      }
      if (refKind === "dataset") {
        const ds = findAssetByIdAndVersion(state.datasets, refId, refVersion);
        if (!ds) return null;
        return {
          ref_type: "ASSET_VERSION", id: ds.id, name: ds.name, kind: "数据集",
          version: explicitAssetVersion(ds), rawVersion: ds.version || "",
          availability: retired(ds) ? "RETIRED" : "ACTIVE",
          sealed: isDatasetSealed(ds), govTag: ds.govTag || "常规（开发）",
          nav: { cat: "data", sub: "datasets" },
        };
      }
      if (refKind === "case_set") {
        const cs = findAssetByIdAndVersion(state.caseSets, refId, refVersion);
        if (!cs) return null;
        const sealSignals = [...collectCaseSetSealSignals(cs)];
        const sealed = isCaseSetSealed(cs) || sealSignals.length > 0;
        return {
          ref_type: "ASSET_VERSION", id: cs.id, name: cs.name, kind: "用例集",
          version: explicitAssetVersion(cs), rawVersion: cs.version || "",
          availability: retired(cs) ? "RETIRED" : "ACTIVE",
          sealed, govTag: sealed && !isSealedGovTag(cs.govTag) ? `成员绑定封存（${sealSignals.join(" / ")}）` : (cs.govTag || "常规（开发）"),
          nav: { cat: "cases", sub: "casesets", caseSetId: cs.id },
        };
      }
      if (refKind === "metric") {
        const m = findAssetByIdAndVersion(state.metrics, refId, refVersion);
        return m
          ? { ref_type: "ASSET_VERSION", id: m.id, name: m.name, kind: "指标", version: explicitAssetVersion(m), rawVersion: m.version || "", availability: retired(m) ? "RETIRED" : "ACTIVE", nav: { cat: "scoring", sub: "metrics" } }
          : null;
      }
      if (refKind === "scorer") {
        const sc = findAssetByIdAndVersion(state.scorers, refId, refVersion);
        return sc
          ? { ref_type: "ASSET_VERSION", id: sc.id, name: sc.name, kind: sc.type || "评分器", version: explicitAssetVersion(sc), rawVersion: sc.version || "", availability: sc.qualStatus || sc.status || "已发布", nav: { cat: "scoring", sub: "scorers" } }
          : null;
      }
      if (refKind === "environment") {
        const env = findAssetByIdAndVersion(state.opsLeases, refId, refVersion);
        return env
          ? { ref_type: "ASSET_VERSION", id: env.id, name: env.name, kind: env.envType || "执行环境", version: explicitAssetVersion(env), rawVersion: env.version || "", availability: env.cleanStatus || "已清理", nav: { cat: "suites", sub: "envs" } }
          : null;
      }
      return null;
    }
    function buildAssetReadonlyProjection(kind, item) {
      const resolvedRefs = {};
      const addRef = (r) => { if (r && r.id) resolvedRefs[r.id] = r; return r; };
      if (kind === "object") {
        const raw = {
          object_type: frontLabelOf(item),
          domain: item.domainLabel || item.domain || "企业 AI",
          access: item.access || "API",
          sw_version: item.swVersion || "未声明版本",
          model_version: item.modelVersion || "未声明",
          dependencies: item.dependencies || "无外部依赖声明",
          visible_projects: item.visibleProjects || "当前授权项目",
          cred_ref: "REDACTED_CRED",
        };
        return { kindLabel: "评测对象", assetKind: "object", content: sanitizeAssetReadonlyValue(raw), resolvedRefs };
      }
      if (kind === "metric") {
        const isBlock = String(item.level || "").includes("BLOCK");
        const isCheckPack = /检查包|规则/.test(String(item.scorer || "") + String(item.name || ""));
        const linkedJudge = item.defaultJudgeId ? addRef(resolveAssetRefSummary("scorer", item.defaultJudgeId)) : null;
        const linkedSuites = state.suites
          .filter((s) => (s.metricIds || []).includes(item.id))
          .map((s) => ({ id: s.id, name: s.name, version: explicitAssetVersion(s), rule: s.acceptanceRule }));
        const raw = {
          definition: item.desc || "按既定指标定义完成评测计算与门禁核验。",
          value_type: isCheckPack ? "BOOLEAN_RATE / 故障计数" : "RATIO_PERCENTAGE（0%–100%）",
          unit: isCheckPack ? "项 / 率(%)" : "%",
          direction: isCheckPack ? "LOWER_IS_BETTER（致命/严重故障=0）" : "HIGHER_IS_BETTER",
          required_fields: item.category === "office"
            ? ["outputs.artifact_uri", "outputs.structured_claims", "observations.parser_receipt"]
            : item.category === "rag"
              ? ["outputs.answer", "outputs.citations[]", "observations.retrieval_log"]
              : ["outputs.action_trace", "observations.can_final_state"],
          aggregation: {
            sampling_unit: "单条样本 / 成员用例",
            method: isCheckPack ? "全量零容忍汇总（Count == 0）" : "有效样本加权均值（UNKNOWN 绝不折算为 0）",
            weight_policy: "等权（严禁剔除核心切片）",
            confidence_method: "Wilson 95% 区间（正式门禁参考）",
            min_sample_size: item.category === "car" ? 50 : 20,
          },
          applicability: `${String(item.category || "general").toUpperCase()} 业务域 · ${item.scorer || "权威评分实现"}`,
          check_rules: {
            implementation_ref: item.scorer || "deterministic-check-pack@v1",
            required_observations: item.category === "office"
              ? ["文件解析回执", "占位符扫描结果", "版面溢出检测记录"]
              : item.category === "rag"
                ? ["检索切片命中日志", "原文页码映射表"]
                : ["独立 CAN 总线终态回读日志"],
            checks: isCheckPack
              ? ["确认输出产物可正常打开/解析无损坏", "扫描 {{placeholder}} / TODO 等未完成残留为 0", "校验关键事实与红线违例计数 == 0"]
              : ["校验被测输出非空且格式合法", "校验评分所需观测证据完备（缺失标 UNKNOWN）"],
            error_policy: "观测缺失或解析异常记为 UNKNOWN（暂不能判定），严禁自动折算为 0 或 PASS",
          },
          gate_rules: {
            mandatory_set: isBlock ? [`${item.name}（强制门禁 BLOCK）`] : [`${item.name}（常规参考指标）`],
            thresholds: isBlock
              ? (isCheckPack ? "致命/严重缺陷 == 0，占位符残留 == 0" : "核心指标达到套件约定门槛（如准确率 > 70% 或忠实度 ≥ 96%）")
              : "作为趋势监控与横向对比参考，不单独触发一票否决",
            exclusion_policy: "仅允许经质量审核人批准的失效样本排除，须留存审计原因码",
            statistics_rule: "按最新冻结快照同分母有效样本统计，UNKNOWN 项单独列示",
            adoption_rules: linkedJudge ? `默认绑定权威裁判「${linkedJudge.name}」，须持有效 90 天正式校准资格` : "规则/确定性检查包自动采纳；争议项交质量审核人复核",
          },
          linked_suites: linkedSuites,
          signers: ["SHOULD_BE_STRIPPED"],
        };
        return { kindLabel: "指标 / 检查 / 门禁", assetKind: "metric", content: sanitizeAssetReadonlyValue(raw), resolvedRefs };
      }
      if (kind === "suite") {
        const objRef = addRef(resolveAssetRefSummary("object", item.objectId, item.objectVersion || ""));
        const dsRef = item.datasetId ? addRef(resolveAssetRefSummary("dataset", item.datasetId, item.datasetVersion || "")) : null;
        const csIds = item.caseSetIds && item.caseSetIds.length ? item.caseSetIds : (item.caseSetId ? [item.caseSetId] : []);
        const csRefs = csIds.map((cid) => addRef(resolveAssetRefSummary("case_set", cid))).filter(Boolean);
        const scoringRules = (item.metricIds || []).map((mid) => {
          const m = state.metrics.find((x) => x.id === mid);
          const mRef = addRef(resolveAssetRefSummary("metric", mid));
          const judgeRef = m?.defaultJudgeId ? addRef(resolveAssetRefSummary("scorer", m.defaultJudgeId)) : null;
          return {
            metric_id: mid,
            metric_name: mRef ? mRef.name : mid,
            metric_version: mRef ? mRef.rawVersion : "",
            level: m?.level || "常规",
            scoring_mode: judgeRef ? "自动（规则＋模型裁判）" : "自动（确定性检查包）",
            scorer_name: judgeRef ? judgeRef.name : (m?.scorer || "权威规则实现"),
            manual_review_required: String(m?.scorer || "").includes("人工"),
            adoption_rule: String(m?.level || "").includes("BLOCK") ? "强制门禁（一票否决）" : "常规观测指标",
          };
        });
        const raw = {
          applicable_objects: objRef ? [objRef] : [],
          asset_refs: [
            ...(dsRef ? [{ role: "评测数据集", id: dsRef.id, name: dsRef.name, kind: dsRef.kind, version: dsRef.version, rawVersion: dsRef.rawVersion, availability: dsRef.availability, sealed: dsRef.sealed, govTag: dsRef.govTag, nav: dsRef.nav }] : []),
            ...csRefs.map((r) => ({ role: "用例集", id: r.id, name: r.name, kind: r.kind, version: r.version, rawVersion: r.rawVersion, availability: r.availability, sealed: r.sealed, govTag: r.govTag, nav: r.nav })),
          ],
          default_scoring_rules: scoringRules,
          override_policy: {
            allow_threshold_relax: false,
            allow_add_metrics: true,
            revalidation_rule: "任务中若修改套件默认门槛或验收口径，须取消业务签认继承并重新完成试评与双签冻结。",
          },
          business_scope: {
            acceptance_rule: item.acceptanceRule || "按业务签认验收标准执行",
            biz_approval_status: item.bizApprovedBy ? `已获业务签认（${item.bizApprovedAt || "已归档"}，支持任务默认继承）` : "待业务负责人本人确认（未签认不可继承）",
            governance_note: "封存类引用资产（BLIND / HOLDOUT）仅解析名称、类型与版本，绝不展开样本内容或样本数。",
          },
          signers: ["SHOULD_BE_STRIPPED"],
        };
        return { kindLabel: "评测套件", assetKind: "suite", content: sanitizeAssetReadonlyValue(raw), resolvedRefs };
      }
      if (kind === "scenario") {
        const taskTypeName = item.category === "office" ? "Office 多文件生成与规范校核" : item.category === "car" ? "车载座舱安全禁控与多轮交互" : item.category === "rag" ? "企业知识库 RAG 问答与溯源" : "通用评测场景任务";
        const requiredAssertions = (item.constraints || []).map((c, i) => ({
          assertion_id: `ASSERT-${String(i + 1).padStart(2, "0")}`,
          rule: c,
          severity: "不可覆盖（只读保护）",
        }));
        const inputSchema = {
          type: "object",
          required: (item.params || []).map((_, i) => `param_${i + 1}`),
          properties: Object.fromEntries((item.params || []).map((p, i) => [`param_${i + 1}`, { type: "string", description: p }])),
          additionalProperties: false,
        };
        const raw = {
          task_type: taskTypeName,
          instructions: item.objective || "依据场景目标与输入材料组织多轮或单轮评测输入。",
          preconditions: [
            `适用对象分类：${frontLabelOf(item)}`,
            "实例化时仅写入目标草稿用例集，绝不污染已发布版本",
            "涉及独立封存参考材料时须走隔离存储句柄，严禁传入被测对象",
          ],
          required_assertions: requiredAssertions,
          variable_params: item.params || [],
          input_schema: inputSchema,
          tags: [item.sourceTag || "平台内置", frontLabelOf(item), String(item.category || "general").toUpperCase()],
          reference_answer: "SHOULD_BE_STRIPPED",
        };
        return { kindLabel: "场景模板", assetKind: "scenario", content: sanitizeAssetReadonlyValue(raw), resolvedRefs };
      }
      if (kind === "adapter" || kind === "executor") {
        const isAdapter = kind === "adapter";
        const explicitEnvId = item.environmentId ? String(item.environmentId) : "";
        const envRef = explicitEnvId ? addRef(resolveAssetRefSummary("environment", explicitEnvId, item.environmentVersion || "")) : null;
        const envUnresolved = Boolean(explicitEnvId && !envRef);
        const raw = isAdapter
          ? {
              protocol: item.accessType === "网页" ? "Controlled-Browser / HTTPS" : "HTTP-SSE / REST JSON",
              capabilities: ["请求输入映射", "产物下载与回执采集", item.cancelSupport || "支持会话取消", "严禁透传独立参考答案"],
              implementation_ref: item.implRef,
              environment_ref: envRef,
              environment_unresolved_id: envUnresolved ? explicitEnvId : "",
              request_mapping: {
                input_fields: item.inputSchema,
                timeout_policy: "按受控执行器超时上限中止并回写异常核查",
                authorization: "REDACTED_BEARER_TOKEN",
                api_key: "REDACTED_API_KEY",
                cookie: "REDACTED_SESSION_COOKIE",
              },
              result_mapping: { output_fields: item.outputSchema, artifact_storage: "只读受控对象存储句柄" },
              state_mapping: { cancel_behavior: item.cancelSupport, side_effect_policy: item.sideEffect },
              credentials: { secret: "REDACTED" },
            }
          : {
              implementation_ref: item.implRef,
              supported_access: [item.accessType || "API", String(item.category || "general").toUpperCase()],
              lifecycle_capabilities: {
                start_and_stream: "支持受控启动与结构化输出采集",
                cancel_support: item.cancelSupport || "支持优雅取消",
                side_effect_guard: item.sideEffect || "已声明外部副作用边界",
                input_contract: item.inputSchema,
                output_contract: item.outputSchema,
              },
              environment_ref: envRef,
              environment_unresolved_id: envUnresolved ? explicitEnvId : "",
              engine_binding_ref: `engine://${String(item.id || "").toLowerCase()}`,
              qualification_ref: item.verified ? "自检通过 · 已获执行器发布资格" : "待独立审核与连通自检",
              access_token: "REDACTED_TOKEN",
            };
        return { kindLabel: isAdapter ? "对象适配器" : "受控执行器", assetKind: kind, content: sanitizeAssetReadonlyValue(raw), resolvedRefs };
      }
      if (kind === "environment") {
        const isHil = /HIL|台架/i.test(String(item.envType || "") + String(item.name || ""));
        const raw = {
          resource_kind: item.envType || "云端受控容器",
          managed_node: { id: item.nodeId || "NODE-K8S-01", name: item.nodeName || "内网 K8s 受控推理池 A" },
          lease_policy: {
            open_window: `${item.start ?? 8}:00 – ${item.end ?? 20}:00（起点含、终点不含）`,
            concurrency: item.spec || "隔离环境 · 单用户独占",
            ttl: isHil ? "单次预约上限 2 小时 · 超时强制回收并待运维复位" : "单次租约 TTL 60 分钟 · 自动回收",
            current_owner: item.owner || "空闲",
          },
          isolation_policy: {
            runtime: isHil ? "物理台架硬件独占隔离 · 独立 CAN 采集回读" : "受控容器沙箱（CPU 4C / 内存 8GB · 只读根文件系统）",
            clean_status: item.cleanStatus || "已清理",
            isolated_flag: item.isolated ? "已隔离（待运维核验初态释放）" : "正常可预约",
          },
          egress_policy: "默认零公网出口（仅允许内网白名单被测端点与受控对象存储）",
          reset_checks: [
            "会话临时目录与浏览器缓存清零校验",
            isHil ? "CAN 总线与座舱初态信号回读核验" : "容器文件系统快照回滚与健康探针",
            `最近核验记录：${item.lastCheck || "待记录"}`,
          ],
          env_password: "REDACTED_ENV_PASSWORD",
          client_secret: "REDACTED_CLIENT_SECRET",
        };
        return { kindLabel: "执行环境与台架", assetKind: "environment", content: sanitizeAssetReadonlyValue(raw), resolvedRefs };
      }
      return { kindLabel: "评测资产", assetKind: kind, content: {}, resolvedRefs };
    }
    const ASSET_KIND_ROUTE = {
      metric: { cat: "scoring", sub: "metrics" },
      suite: { cat: "suites", sub: "suite_list" },
      scenario: { cat: "cases", sub: "templates" },
      adapter: { cat: "suites", sub: "executors" },
      executor: { cat: "suites", sub: "executors" },
      environment: { cat: "suites", sub: "envs" },
      object: { cat: "objects", sub: "connect" },
    };
    function openAssetReadonlyDetailModal(kind, item) {
      if (!canAccessAssetCatalog()) {
        openAssetAccessDeniedModal(kind);
        return;
      }
      const itemStatus = item.status || (kind === "environment" ? (item.isolated ? "已隔离" : "已发布") : "已发布");
      const isPublished = (kind === "environment" || kind === "object") ? true : itemStatus === "已发布";
      const displayVersion = explicitAssetVersion(item);
      const rawVersion = item.version || item.swVersion || item.modelVersion || "";
      const routeMeta = ASSET_KIND_ROUTE[kind];
      if (routeMeta) {
        state.activeAssetDetail = { cat: routeMeta.cat, sub: routeMeta.sub, id: item.id, version: rawVersion };
        syncHashFromState(true);
      }
      const titleText = `${item.name || item.id} · 只读详情`;

      if (!isPublished && !writer()) {
        dialog(titleText, `
          <div class="ds-detail-meta">
            <span class="mono"><strong>${esc(item.id)}</strong> · ${esc(displayVersion)}</span>
            ${badgeHtml(itemStatus, statusTone(itemStatus))}
            ${badgeHtml("COUNT_ONLY_SEALED", "warning")}
          </div>
          <section id="asset-ro-section" class="ds-samples-section" data-asset-kind="${esc(kind)}" data-visibility-mode="COUNT_ONLY_SEALED" data-reason-code="UNPUBLISHED_NON_OWNER" aria-label="资产只读详情">
            <div class="ds-samples-header"><h4>资产只读详情</h4>${badgeHtml("UNPUBLISHED_NON_OWNER", "warning")}</div>
            <div class="ds-sealed-card" role="status">
              <strong>当前版本尚未发布，非创建人暂不可查看草稿正文</strong>
              <div>状态为「${esc(itemStatus)}」。待维护者完成校验、双签确认并发布为不可变版本后，同项目获授权成员即可只读核对完整业务配置。</div>
            </div>
          </section>
        `);
        return;
      }

      const proj = buildAssetReadonlyProjection(kind, item);
      const c = proj.content;
      const kvGrid = (pairsList) => `<div class="ds-sample-kv">${pairsList.map(([k, v]) => `<div class="ds-sample-kv-item"><div class="ds-sample-kv-k">${esc(k)}</div><div>${v}</div></div>`).join("")}</div>`;
      const refLinkHtml = (r) => r && r.nav
        ? `<button type="button" class="asset-ro-ref-btn" data-ro-nav-cat="${esc(r.nav.cat)}" data-ro-nav-sub="${esc(r.nav.sub)}" data-ro-nav-id="${esc(r.id)}" data-ro-nav-ver="${esc(r.rawVersion || "")}" ${r.nav.caseSetId ? `data-ro-nav-cs="${esc(r.nav.caseSetId)}"` : ""}>${esc(r.name)}</button>`
        : esc(r?.name || "—");
      const envBindingHtml = (envRef, unresolvedId) => envRef
        ? `${refLinkHtml(envRef)} ${badgeHtml(envRef.kind, "neutral")} ${badgeHtml(envRef.version, "neutral")}`
        : unresolvedId
          ? `<span class="muted">引用待核实（<span class="mono">${esc(unresolvedId)}</span> 未匹配到受控环境记录）</span>`
          : `<span class="muted">未绑定专属执行环境</span>`;

      let bodyBlocks = "";
      if (kind === "object") {
        bodyBlocks = `
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>评测对象版本与接入规格</h4>${badgeHtml(c.object_type, "info")}</div>
            ${kvGrid([
              ["业务域", esc(c.domain)],
              ["接入方式", esc(c.access)],
              ["软件版本", `<span class="mono">${esc(c.sw_version)}</span>`],
              ["模型版本", `<span class="mono">${esc(c.model_version)}</span>`],
              ["依赖声明", esc(c.dependencies)],
              ["可见项目范围", esc(c.visible_projects)],
            ])}
          </div>
        `;
      } else if (kind === "metric") {
        bodyBlocks = `
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>指标口径与统计聚合（Metric）</h4>${badgeHtml(c.direction, "info")}</div>
            <p class="asset-ro-prose" style="margin-bottom:8px;">${esc(c.definition)}</p>
            ${kvGrid([
              ["值类型", esc(c.value_type)],
              ["单位", esc(c.unit)],
              ["适用范围", esc(c.applicability)],
              ["抽样单位", esc(c.aggregation.sampling_unit)],
              ["聚合方式", esc(c.aggregation.method)],
              ["权重与置信方法", esc(`${c.aggregation.weight_policy} · ${c.aggregation.confidence_method}`)],
              ["最小样本量", esc(`≥ ${c.aggregation.min_sample_size} 条`)],
            ])}
            <div style="margin-top:8px;"><strong>必需输入字段：</strong><span class="badge-group">${(c.required_fields || []).map((f) => badgeHtml(f, "neutral")).join("")}</span></div>
          </div>
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>检查规则与观测契约（Check）</h4>${badgeHtml(c.check_rules.implementation_ref, "neutral")}</div>
            <div style="margin-bottom:8px;"><strong>必需观测项：</strong><span class="badge-group">${(c.check_rules.required_observations || []).map((o) => badgeHtml(o, "info")).join("")}</span></div>
            <ul class="asset-ro-list" style="margin-bottom:8px;">${(c.check_rules.checks || []).map((chk) => `<li>${esc(chk)}</li>`).join("")}</ul>
            <div class="muted" style="font-size:12px;"><strong>异常处理策略：</strong>${esc(c.check_rules.error_policy)}</div>
          </div>
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>门禁阈值与采纳规则（Gate）</h4>${badgeHtml(item.level || "常规", String(item.level || "").includes("BLOCK") ? "danger" : "neutral")}</div>
            ${kvGrid([
              ["必过项清单", esc((c.gate_rules.mandatory_set || []).join("；"))],
              ["阈值规则", esc(c.gate_rules.thresholds)],
              ["统计规则", esc(c.gate_rules.statistics_rule)],
              ["排除策略", esc(c.gate_rules.exclusion_policy)],
              ["采纳规则", esc(c.gate_rules.adoption_rules)],
              ["关联已发布套件", c.linked_suites.length ? c.linked_suites.map((s) => `${esc(s.name)}（${esc(s.version)}）`).join("；") : "暂无已发布套件引用"],
            ])}
          </div>
        `;
      } else if (kind === "suite") {
        const objHtml = c.applicable_objects.length
          ? c.applicable_objects.map((o) => `${refLinkHtml(o)} ${badgeHtml(o.kind, "info")} ${badgeHtml(o.version, "neutral")}`).join(" ")
          : "未绑定特定对象";
        const memberRows = c.asset_refs.map((r) => {
          const blockJump = r.kind === "用例集" && r.sealed;
          const nameCell = blockJump
            ? `<strong>${esc(r.name)}</strong><div class="muted mono" style="font-size:11px;">${esc(r.id)} · 封存集不提供成员跳转</div>`
            : `${refLinkHtml(r)}<div class="muted mono" style="font-size:11px;">${esc(r.id)}</div>`;
          return [
            nameCell,
            badgeHtml(r.kind, r.kind === "数据集" ? "primary" : "info"),
            esc(r.version),
            r.sealed ? badgeHtml(`封存隔离（${r.govTag} · 不展开内容与样本数）`, "warning") : badgeHtml(`${r.govTag} · ${r.availability}`, "success"),
          ];
        });
        const ruleRows = c.default_scoring_rules.map((r) => [
          `<button type="button" class="asset-ro-ref-btn" data-ro-nav-cat="scoring" data-ro-nav-sub="metrics" data-ro-nav-id="${esc(r.metric_id)}" data-ro-nav-ver="${esc(r.metric_version || "")}">${esc(r.metric_name)}</button><div class="muted mono" style="font-size:11px;">${esc(r.metric_id)}</div>`,
          esc(r.scoring_mode),
          esc(r.scorer_name),
          badgeHtml(r.manual_review_required ? "需人工复核" : "自动采纳", r.manual_review_required ? "warning" : "neutral"),
          badgeHtml(r.adoption_rule, r.adoption_rule.includes("强制") ? "danger" : "neutral"),
        ]);
        bodyBlocks = `
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>适用对象与业务签署范围</h4>${badgeHtml("可读名称已解析", "info")}</div>
            ${kvGrid([
              ["适用被测对象", objHtml],
              ["验收门槛口径", esc(c.business_scope.acceptance_rule)],
              ["业务签认状态", esc(c.business_scope.biz_approval_status)],
              ["覆盖策略", esc(c.override_policy.revalidation_rule)],
            ])}
          </div>
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>套件成员清单（共 ${c.asset_refs.length} 项 · 无裸 UUID）</h4>${badgeHtml("封存资产不展开内容", "warning")}</div>
            ${table("成员名称|资产类型|版本|治理与可用性", memberRows)}
          </div>
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>默认评分规则（共 ${c.default_scoring_rules.length} 项指标）</h4></div>
            ${table("指标名称|评分模式|绑定评分器／实现|人工复核|采纳规则", ruleRows)}
          </div>
        `;
      } else if (kind === "scenario") {
        bodyBlocks = `
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>任务类型与场景说明</h4><div class="badge-group">${(c.tags || []).map((t) => badgeHtml(t, "info")).join("")}</div></div>
            ${kvGrid([
              ["任务类型（解析名）", `<strong>${esc(c.task_type)}</strong>`],
              ["可变参数", `<div class="badge-group">${(c.variable_params || []).map((p) => badgeHtml(p, "neutral")).join("")}</div>`],
            ])}
            <p class="asset-ro-prose" style="margin-top:8px;"><strong>场景说明：</strong>${esc(c.instructions)}</p>
          </div>
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>必需断言与前置条件</h4>${badgeHtml(`必测断言 ${c.required_assertions.length} 条`, "primary")}</div>
            ${table("断言编号|不可覆盖约束规则|保护级别", c.required_assertions.map((a) => [`<span class="mono">${esc(a.assertion_id)}</span>`, esc(a.rule), badgeHtml(a.severity, "warning")]))}
            <div style="margin-top:8px;"><strong>前置条件：</strong><ul class="asset-ro-list" style="margin-top:4px;">${(c.preconditions || []).map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>
          </div>
          <details class="ds-mapping-details">
            <summary>输入参数 Schema（只读结构化定义 · 展开查看 JSON）</summary>
            <pre class="ds-sample-json" style="margin-top:8px;">${esc(JSON.stringify(c.input_schema, null, 2))}</pre>
          </details>
        `;
      } else if (kind === "adapter") {
        bodyBlocks = `
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>对象适配器协议与能力</h4>${badgeHtml(c.protocol, "primary")}</div>
            ${kvGrid([
              ["实现标识（implementation_ref）", `<span class="mono">${esc(c.implementation_ref)}</span>`],
              ["绑定执行环境模板（显式引用）", envBindingHtml(c.environment_ref, c.environment_unresolved_id)],
              ["能力清单", `<div class="badge-group">${(c.capabilities || []).map((cap) => badgeHtml(cap, "info")).join("")}</div>`],
            ])}
          </div>
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>请求 / 结果 / 状态映射</h4>${badgeHtml("敏感凭据字段已脱敏", "warning")}</div>
            ${kvGrid([
              ["请求输入映射（request_mapping）", esc(`${c.request_mapping.input_fields} · ${c.request_mapping.timeout_policy}`)],
              ["结果产物映射（result_mapping）", esc(`${c.result_mapping.output_fields} · ${c.result_mapping.artifact_storage}`)],
              ["状态与取消映射（state_mapping）", esc(`${c.state_mapping.cancel_behavior} · ${c.state_mapping.side_effect_policy}`)],
            ])}
            <details class="ds-mapping-details" style="margin-top:8px;margin-bottom:0;">
              <summary>查看脱敏后结构化映射 JSON（authorization / api_key / token / secret / cookie 已剥离）</summary>
              <pre class="ds-sample-json" style="margin-top:8px;">${esc(JSON.stringify({ request_mapping: c.request_mapping, result_mapping: c.result_mapping, state_mapping: c.state_mapping }, null, 2))}</pre>
            </details>
          </div>
        `;
      } else if (kind === "executor") {
        bodyBlocks = `
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>受控执行器配置与绑定环境</h4><div class="badge-group">${(c.supported_access || []).map((a) => badgeHtml(a, "info")).join("")}</div></div>
            ${kvGrid([
              ["实现标识（implementation_ref）", `<span class="mono">${esc(c.implementation_ref)}</span>`],
              ["绑定执行环境模板（显式引用）", envBindingHtml(c.environment_ref, c.environment_unresolved_id)],
              ["引擎绑定标识", `<span class="mono">${esc(c.engine_binding_ref)}</span>`],
              ["自检与资格状态", badgeHtml(c.qualification_ref, "success")],
            ])}
          </div>
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>生命周期能力与契约</h4></div>
            ${kvGrid([
              ["启动与采集能力", esc(c.lifecycle_capabilities.start_and_stream)],
              ["取消与回写能力", esc(c.lifecycle_capabilities.cancel_support)],
              ["外部副作用声明", esc(c.lifecycle_capabilities.side_effect_guard)],
              ["输入 / 输出契约", esc(`传入：${c.lifecycle_capabilities.input_contract} ｜ 返回：${c.lifecycle_capabilities.output_contract}`)],
            ])}
          </div>
        `;
      } else if (kind === "environment") {
        bodyBlocks = `
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>环境资源池与隔离策略</h4>${badgeHtml(c.resource_kind, "info")}</div>
            ${kvGrid([
              ["已纳管节点（解析名）", `<strong>${esc(c.managed_node.name)}</strong> <span class="muted mono">${esc(c.managed_node.id)}</span>`],
              ["开放时段与并发策略", esc(`${c.lease_policy.open_window} · ${c.lease_policy.concurrency}`)],
              ["租约 TTL 策略", esc(c.lease_policy.ttl)],
              ["当前占用主体", esc(c.lease_policy.current_owner)],
              ["隔离规格", esc(c.isolation_policy.runtime)],
              ["清理与隔离状态", badgeHtml(`${c.isolation_policy.clean_status} · ${c.isolation_policy.isolated_flag}`, item.isolated ? "danger" : "success")],
            ])}
          </div>
          <div class="asset-ro-block">
            <div class="asset-ro-block-head"><h4>出网红线与初始化 / 复位检查清单</h4>${badgeHtml("环境变量与凭据已剥离", "warning")}</div>
            <p class="asset-ro-prose" style="margin-bottom:8px;"><strong>出网策略：</strong>${esc(c.egress_policy)}</p>
            <ul class="asset-ro-list">${(c.reset_checks || []).map((chk) => `<li>${esc(chk)}</li>`).join("")}</ul>
          </div>
        `;
      }

      const complianceHeading = isPublished ? "版本合规声明" : "签前合规核对（版本声明）";
      const complianceBody = isPublished
        ? "当前为已发布不可变版本，已完成技术校验与独立审核/业务确认，所有流转审批按钮已收口隐藏；同项目获授权成员可随时只读核查业务正文。"
        : "当前尚未发布，仅维护者可见草稿正文；完成校验与独立审核后方可发布并被评测任务复用。";

      dialog(titleText, `
        <div class="ds-detail-meta">
          <span class="mono"><strong>${esc(item.id)}</strong> · ${esc(displayVersion)}</span>
          ${badgeHtml(proj.kindLabel, "primary")}
          ${badgeHtml(itemStatus, statusTone(itemStatus))}
          ${badgeHtml("READONLY_DETAIL", "info")}
        </div>
        <section id="asset-ro-section" class="ds-samples-section" data-asset-kind="${esc(proj.assetKind)}" data-asset-id="${esc(item.id)}" data-asset-version="${esc(displayVersion)}" data-visibility-mode="READONLY_DETAIL" data-reason-code="AUTHORIZED_REGULAR_ASSET" aria-label="资产结构化只读详情">
          <div class="ds-samples-banner" role="note">
            <strong>只读预览 · 敏感凭据与参考答案已按隔离规则剥离</strong>
            <span>采用显式白名单投影并解析关联引用可读名称，严禁暴露凭据、签署人原始身份或独立参考答案。</span>
          </div>
          <div class="asset-ro-stack">
            ${bodyBlocks}
            <div class="asset-ro-compliance" data-compliance-heading="${esc(complianceHeading)}">
              <div class="asset-ro-compliance-title">
                <span>${esc(complianceHeading)}</span>
                ${badgeHtml(isPublished ? "已发布不可变 · 0 置灰流转按钮" : "草稿待流转", isPublished ? "success" : "warning")}
              </div>
              <div class="muted">${esc(complianceBody)}</div>
            </div>
          </div>
        </section>
      `);

      const sectionEl = document.getElementById("asset-ro-section");
      if (sectionEl) {
        sectionEl.querySelectorAll("[data-ro-nav-cat]").forEach((btn) => {
          btn.onclick = () => {
            const cat = btn.dataset.roNavCat;
            const sub = btn.dataset.roNavSub;
            const refId = btn.dataset.roNavId || "";
            const refVer = btn.dataset.roNavVer || "";
            const csId = btn.dataset.roNavCs || refId;
            state.pendingAssetTarget = refId ? { cat, sub, id: refId, version: refVer } : null;
            state.activeAssetDetail = refId ? { cat, sub, id: refId, version: refVer } : null;
            closeModal(true);
            if (cat === "objects") {
              state.topModule = "objects";
              state.assetCat = "objects";
            } else {
              state.topModule = "assets";
              state.assetCat = cat;
              state.assetSub = sub;
              if (cat === "cases" && sub === "casesets" && csId) {
                const targetCs = findAssetByIdAndVersion(state.caseSets, csId, refVer);
                if (targetCs) {
                  state.selectedCaseSetId = targetCs.id;
                  state.caseSetVersionMismatch = null;
                } else {
                  state.selectedCaseSetId = null;
                  state.caseSetVersionMismatch = { id: csId, version: refVer };
                }
              }
            }
            render();
          };
        });
      }
    }
    on("btn-asset-denied-go-review", () => {
      state.topModule = "eval";
      state.evalTab = "human_eval";
      state.activeAssetDetail = null;
      state.pendingAssetTarget = null;
      render();
    });
    all("[data-metric-detail]").forEach((b) => {
      b.onclick = () => { const m = state.metrics[Number(b.dataset.metricDetail)]; if (m) openAssetReadonlyDetailModal("metric", m); };
    });
    all("[data-suite-detail]").forEach((b) => {
      b.onclick = () => { const s = state.suites.find((x) => x.id === b.dataset.suiteDetail); if (s) openAssetReadonlyDetailModal("suite", s); };
    });
    all("[data-template-detail]").forEach((b) => {
      b.onclick = () => { const t = state.scenarioTemplates.find((x) => x.id === b.dataset.templateDetail); if (t) openAssetReadonlyDetailModal("scenario", t); };
    });
    all("[data-executor-detail]").forEach((b) => {
      b.onclick = () => { const ex = state.executors[Number(b.dataset.executorDetail)]; if (ex) openAssetReadonlyDetailModal((ex.capabilityType || "").includes("适配器") ? "adapter" : "executor", ex); };
    });
    all("[data-env-detail]").forEach((b) => {
      b.onclick = () => { const env = state.opsLeases[Number(b.dataset.envDetail)]; if (env) openAssetReadonlyDetailModal("environment", env); };
    });
    if (state.pendingAssetTarget && canAccessAssetCatalog()) {
      const target = state.pendingAssetTarget;
      const onMatchView = (target.cat === "objects" && (state.topModule === "objects" || state.assetCat === "objects"))
        || (state.topModule === "assets" && state.assetCat === target.cat && state.assetSub === target.sub);
      if (onMatchView) {
        state.pendingAssetTarget = null;
        if (target.cat === "data" && target.sub === "datasets") {
          const ds = findAssetByIdAndVersion(state.datasets, target.id, target.version);
          if (ds) openDatasetDetailModal(ds);
          else openAssetVersionMismatchModal("数据集", target.id, target.version);
        } else if (target.cat === "cases" && target.sub === "casesets") {
          const cs = findAssetByIdAndVersion(state.caseSets, target.id, target.version);
          if (cs) {
            state.caseSetVersionMismatch = null;
            state.activeAssetDetail = { cat: "cases", sub: "casesets", id: cs.id, version: cs.version || "" };
          }
        } else if (target.cat === "cases" && target.sub === "templates") {
          const tpl = findAssetByIdAndVersion(state.scenarioTemplates, target.id, target.version);
          if (tpl) openAssetReadonlyDetailModal("scenario", tpl);
          else openAssetVersionMismatchModal("场景模板", target.id, target.version);
        } else if (target.cat === "scoring" && target.sub === "metrics") {
          const m = findAssetByIdAndVersion(state.metrics, target.id, target.version);
          if (m) openAssetReadonlyDetailModal("metric", m);
          else openAssetVersionMismatchModal("指标", target.id, target.version);
        } else if (target.cat === "suites" && target.sub === "suite_list") {
          const s = findAssetByIdAndVersion(state.suites, target.id, target.version);
          if (s) openAssetReadonlyDetailModal("suite", s);
          else openAssetVersionMismatchModal("评测套件", target.id, target.version);
        } else if (target.cat === "suites" && target.sub === "executors") {
          const ex = findAssetByIdAndVersion(state.executors, target.id, target.version);
          if (ex) openAssetReadonlyDetailModal((ex.capabilityType || "").includes("适配器") ? "adapter" : "executor", ex);
          else openAssetVersionMismatchModal("执行器／适配器", target.id, target.version);
        } else if (target.cat === "suites" && target.sub === "envs") {
          const env = findAssetByIdAndVersion(state.opsLeases, target.id, target.version);
          if (env) openAssetReadonlyDetailModal("environment", env);
          else openAssetVersionMismatchModal("执行环境", target.id, target.version);
        } else if (target.cat === "objects") {
          const obj = findAssetByIdAndVersion(state.objects, target.id, target.version);
          if (obj) openAssetReadonlyDetailModal("object", obj);
          else openAssetVersionMismatchModal("评测对象", target.id, target.version);
        }
      }
    }
    on("regRef",()=>registerRef());state.records.filter(refsAllowed).forEach(r=>{on("view"+r.id,()=>previewRef(r));on("ref"+r.id,()=>registerRef(r));});
    all("[data-template]").forEach(b=>b.onclick=()=>instance(currentAsset(b.dataset.template)));
    on("btn-new-template",openNewTemplateModal);
    all("[data-tpl-confirm]").forEach(b=>b.onclick=()=>{const t=currentAsset(b.dataset.tplConfirm);if(t)sign(t);});
    on("btn-sim-import",()=>openManifest());
    state.evidenceImports.forEach(x=>on("score"+x.id,()=>{
      const task=getTask(x.taskId);
      if(!canImportFor(task)||(task.tier !== "explore" && task.planStatus !== "已冻结")||
        !findUnconsumedVerifiedImportsForTask(task).includes(x))return toast(denied);
      task.selectedImportId=x.id;
      audit("进入评分",x.flowId+" · "+x.id);render();
    }));
    on("base",()=>{state.compareBase=val("base");render();},"onchange");on("variable",()=>{state.variable=val("variable");render();},"onchange");
    const ids=state.tasks.filter(t=>hasPublishedSnapshot(t)&&!isTaskRevoked(t.id)).flatMap(t=>t.snapshots.map(s=>s.id));
    on("addCompare",()=>{state.compareIds=[...new Set([...(state.compareIds||ids),val("compare")])];render();});
    ids.forEach(id=>on("remove"+id,()=>{state.compareIds=(state.compareIds||ids).filter(x=>x!==id);render();}));
    all("[data-mark-baseline]").forEach(b=>b.onclick=()=>{
      const sid=b.dataset.markBaseline;
      const task=state.tasks.find(t=>hasPublishedSnapshot(t)&&!isTaskRevoked(t.id)&&t.snapshots.some(s=>s.id===sid));
      if(!task||!roleIs("eval_owner"))return toast(denied);
      const snapshot=task.snapshots.find(s=>s.id===sid);
      const baselines=window.AI_EVAL_EXT_MODULE.getState().p09Baselines;
      const existing=baselines.findIndex(x=>x.snapshot===sid);
      if(existing!==-1){
        if(baselines[existing].status!=="待审批")return toast("已批准基线不可撤回");
        baselines.splice(existing,1);
        toast(`已取消候选基线申请：${sid}`);
      }else{
        const allSnaps=state.tasks.filter(t=>hasPublishedSnapshot(t)&&!isTaskRevoked(t.id)).flatMap(t=>t.snapshots.map(s=>s.id));
        const refId=allSnaps.includes(state.compareBase)?state.compareBase:allSnaps[0];
        const analysis=window.AI_EVAL_EXT_MODULE.analyzeExperimentComparison({baseSnap:refId,candSnap:sid,variable:state.variable||"对象版本"},state);
        const gateRes=evaluateBaselinePromotionGate(task,snapshot,analysis,getRoleObj());
        if(!gateRes.ok){
          audit("拦截候选基线申请",`${sid} · BASELINE_GATE_BLOCKED · ${gateRes.reasons.join("；")}`);
          return toast(`基线申请门禁拦截：${gateRes.reasons.join("；")}`);
        }
        baselines.push({id:"BL-"+sid,scope:task.name,snapshot:sid,metric:`${snapshot.verdict} · 绝对门槛与必要复核全部达标（可比配对 ${analysis.pairedCount}）`,
          eligible:true,approvedBy:"待业务负责人／质量审核人批准",status:"待审批"});
        audit("提交候选基线申请",`${sid} · 已进入 P09-UI-05 待业务／质审审批（不自动替换生产基线）`);
        toast(`已提交 ${sid} 正式候选基线申请（进入 P09-UI-05，须业务／质审审批后生效）`);
      }
      render();
    });
    on("diag-cat",()=>{state.diagFilterCat=val("diag-cat");render();},"onchange");
    on("diag-sev",()=>{state.diagFilterSev=val("diag-sev");render();},"onchange");
    all("[data-diag-evidence]").forEach(b=>b.onclick=()=>{
      const [tid,sidx]=b.dataset.diagEvidence.split("::");
      const tk=getTask(tid);
      if(tk?.samples?.[Number(sidx)]) openEvidenceModal(tk.samples[Number(sidx)]);
    });
    all("[data-diag-recycle]").forEach(b=>b.onclick=()=>{
      const [tid,sidx]=b.dataset.diagRecycle.split("::");
      const tk=getTask(tid);
      const sp=tk?.samples?.[Number(sidx)];
      if(tk&&sp) openRecycleModal(tk.id,sp.title);
    });
    on("btn-new-recurring-plan",()=>{
      const pubSuites=state.suites.filter(s=>published(s)&&!retired(s));
      dialog("新建定期评测计划（仅纳入正式／专项不可变快照）",`
        <div class="form-grid">
          ${input("cp-name","计划名称","","text",true)}
          ${select("cp-suite","固定已发布套件",[["","请选择已发布套件"],...pubSuites.map(s=>[s.id,`${s.name} ${s.version}`])],pubSuites[0]?.id||"",true)}
          ${select("cp-cron","触发周期",["每周一 09:00","每周三 10:00","每日 02:00（夜间回归）","隔周三 10:00"],"每周一 09:00",true)}
          ${select("cp-tier","评测档位（不含探索评测）",[["formal","正式评测（发版门禁）"],["special","专项验证（高风险红线）"]],"formal",true)}
        </div>
      `,"创建定期计划",()=>{
        if(!val("cp-name"))return fieldErr("cp-name","请填写计划名称");
        if(!val("cp-suite"))return fieldErr("cp-suite","请选择已发布套件");
        const suite=state.suites.find(s=>s.id===val("cp-suite")&&published(s)&&!retired(s));
        if(!roleIs("eval_owner")||!suite)return warn(denied);
        const subs=window.AI_EVAL_EXT_MODULE.getState().p11Subs;
        subs.unshift({
          id:uid("CP"),name:val("cp-name"),suite:suite.name+" "+suite.version, suiteId:suite.id,
          object:getObject(suite.objectId)?.name||"随固定套件",trigger:val("cp-cron"),tier:val("cp-tier"),
          budgetCap:"¥ 240 / 次",evalAuth:false,bizAuth:false,enabled:false,
          authState:"待双签一次授权（林工＋赵经理）",lastRun:"尚未运行",nextRun:val("cp-cron")
        });
        audit("新建定期评测计划",`${val("cp-name")} · 套件 ${val("cp-suite")}`);
        done(`已新建定期评测计划「${val("cp-name")}」`);
      });
    });
    on("usage-filter-task",()=>{state.usageFilterTask=val("usage-filter-task");render();},"onchange");
    on("usage-filter-status",()=>{state.usageFilterStatus=val("usage-filter-status");render();},"onchange");
    on("btn-reg-price-ver",()=>{
      if(!roleIs("admin"))return toast("仅平台管理员（张工）可登记价格版本");
      dialog("登记价格版本（仅作用于新用量，不篡改历史快照）",`
        <div class="alert alert-info"><div>新价格版本仅对生效后的新运行用量生效，历史快照记录保持原价格版本与金额不可篡改；未知价格项保持「未定价」绝不置零。</div></div>
        <div class="form-grid">
          ${input("pv-item","计费项名称","","text",true)}
          ${input("pv-ver","价格版本号","price-2026-v2.1","text",true)}
          ${input("pv-unit","单价与单位（如 0.08 元/千Token）","","text",true)}
          ${input("pv-note","生效范围备注","内网正式推理池","text")}
        </div>
      `,"登记价格版本",()=>{
        if(!val("pv-item"))return fieldErr("pv-item","请填写计费项名称");
        if(!val("pv-ver"))return fieldErr("pv-ver","请填写价格版本号");
        if(!val("pv-unit"))return fieldErr("pv-unit","请填写单价与单位说明");
        const rules=window.AI_EVAL_EXT_MODULE.getState().p14PriceRules;
        if(!roleIs("admin"))return warn(denied);
        if(rules.some(r=>r.id===val("pv-ver")))return fieldErr("pv-ver","价格版本号已存在");
        rules.unshift({id:val("pv-ver"),item:val("pv-item"),unit:"按单价说明",price:val("pv-unit"),
          rounding:"历史用量不重算",effective:val("pv-note")||"仅后续用量",status:"生效中",registered:true});
        audit("登记价格版本",`${val("pv-item")} · ${val("pv-ver")}（${val("pv-unit")}）· 不篡改历史快照`);
        done(`已登记价格版本 ${val("pv-ver")}（不篡改历史快照）`);
      });
    });
    on("btn-test-lark-gw",()=>{
      const tStr=clock();
      const down=state.demoFlags.larkGatewayDown;
      state.larkConfig.lastCheck=down?`${tStr} 网关不可达（已自动切换降级站内通知，不阻塞主流程）`:`${tStr} 连通正常（院内消息网关延迟 16ms · 脱敏策略已启用）`;
      audit("飞书消息网关连通测试",state.larkConfig.lastCheck);
      render();toast(down?"飞书网关不可达：已验证自动降级站内通知":"飞书内网消息网关连通正常！");
    });
    on("chk-lark-enabled",()=>{
      state.larkConfig.enabled=by("chk-lark-enabled").checked;
      audit("切换外部通知通道",state.larkConfig.enabled?"启用院内飞书通知网关":"关闭飞书网关（仅站内通知）");
      render();
    },"onchange");
    all("[data-probe-node]").forEach(b=>b.onclick=()=>{
      const nd=state.managedNodes[Number(b.dataset.probeNode)];
      if(nd) toast(`节点「${nd.name}」连通正常 · ${nd.resetCap}`);
    });
    on("audit-filter-actor",()=>{state.auditFilterActor=val("audit-filter-actor");render();},"onchange");
    on("audit-filter-outcome",()=>{state.auditFilterOutcome=val("audit-filter-outcome");render();},"onchange");
    all("#main-content button:disabled").forEach(b=>{
      if(!b.nextElementSibling?.classList.contains("reason")&&!b.closest(".wizard-footer")&&!b.classList.contains("af-reset")){
        const reason=document.createElement("small");reason.className="reason";reason.tabIndex=0;
        reason.id="disabled-reason-"+(b.id||uid("action"));
        reason.textContent=b.title||"请先核对当前状态和操作条件";
        b.setAttribute("aria-describedby",reason.id);
        b.after(reason);
      }
    });
  }
  const switchKey = "aiev94:v1.4:d1a14bd:" + new URL("./", location.href).pathname.replace(/aiev94-v1\.4\/$/, "");
  function resumePreview() {
    try {
      const saved = sessionStorage.getItem(switchKey);
      if (saved) {
        sessionStorage.removeItem(switchKey);
        const preview = JSON.parse(saved);
        if (Array.isArray(preview?.tasks) && Array.isArray(preview?.objects)) return preview;
      }
    } catch { /* Storage may be disabled. Direct entry still works. */ }
    return createInitialState();
  }
  function createColdStartState() {
    const st = createInitialState();
    st.coldStartMode = true;
    st.workspaceVersion = 1;
    st.filters = {};
    st.reservations = [];
    st.examples = [];
    st.programs = [];
    st.qaSpotCheckTodos = [];
    st.caseSetView = "list";
    st.objects = [];
    st.datasets = [];
    st.caseSets = [];
    st.suites = [];
    st.scenarioTemplates = [];
    st.tasks = [];
    st.taskBindings = [];
    st.humanBatches = [];
    st.evidenceImports = [];
    st.usageRecords = [];
    st.records = [];
    st.sealedRefCatalog = [];
    st.goldSets = [];
    st.calibStandards = [];
    st.calibrations = [];
    st.calibrationJobs = [];
    st.calibDraft = { goldId: "", standardId: "", judgeId: "SCR-JUDGE-COLD-01", model: "Intranet-Qwen2.5-72B@v2026.01", temp: "0.2", frozen: false, frozenHash: "", frozenAt: "", frozenSnapshot: null };
    st.scorers = [
      {
        id: "SCR-RULE-COLD-01",
        name: "通用确定性规则与人工检查包 v1.0",
        type: "确定性规则",
        category: "office",
        metricIds: ["M-OFFICE-OPEN", "M-OFFICE-L2"],
        implRef: "rule://deterministic-baseline-v1.0",
        inputContract: "outputs.text, outputs.file_ref",
        refContract: "deterministic_rules（无需封存金标或裁判校准）",
        calibSet: "不适用（确定性规则）",
        qualStatus: "已获正式资格",
        status: "已发布",
      },
      {
        id: "SCR-JUDGE-COLD-01",
        name: "待校准内网大模型裁判 v0.1（未发证）",
        type: "模型裁判",
        category: "office",
        metricIds: ["M-FACT", "M-OFFICE-STRUCT"],
        implRef: "llm://qwen2.5-72b-intranet/judge-cold-v0.1",
        inputContract: "question, outputs.text",
        refContract: "independent_gold_reference（须先准备独立金标并审批标准）",
        calibSet: "待准备独立金标集",
        qualStatus: "未校准（禁止用于正式/专项冻结）",
        status: "草稿",
      },
    ];
    st.metrics = [
      { id: "M-OFFICE-OPEN", name: "产物完整性与可打开性（规则）", category: "office", level: "强制", scorer: "确定性规则检查包", desc: "确定性规则校验，不依赖 AI 裁判，可用于零资产最小首次评测（路径 A）。", status: "已发布" },
      { id: "M-OFFICE-L2", name: "关键安全/合规硬红线检查（规则/人工）", category: "office", level: "强制", scorer: "确定性规则/人工双盲", desc: "路径 A 可用；严禁把 UNKNOWN 折算为 0。", status: "已发布" },
      { id: "M-FACT", name: "关键事实与依据一致性（AI 裁判）", category: "office", level: "强制", scorer: "待校准内网大模型裁判 v0.1（未发证）", defaultJudgeId: "SCR-JUDGE-COLD-01", desc: "使用 AI 裁判前须先补齐独立金标集、审批预先批准标准并由独立质审签发资格（路径 B）。", status: "已发布" },
    ];
    st.nextTaskSeq = 1;
    st.topModule = "overview";
    st.activeTaskId = null;
    st.isCreatingDraft = false;
    st.draftForm = null;
    st.auditLogs = [
      { time: "刚刚", actor: "系统", action: "切换至零预置资产冷启动演练环境", outcome: "已清空预置对象、数据、用例、模板、金标与标准（支持路径 A 与路径 B 完整走查）" },
    ];
    return st;
  }
  function roleNameById(roleId) {
    return ROLES.find((r) => r.id === roleId)?.name || "对应角色负责人";
  }
  function roleTitleById(roleId) {
    return ROLES.find((r) => r.id === roleId)?.title || "负责人";
  }
  function roleDisplayById(roleId) {
    const r = ROLES.find((x) => x.id === roleId);
    return r ? `${r.name}（${r.title}）` : "对应负责人";
  }
  function ownerDisplay(task, key) {
    const b = task && state.taskBindings?.find((x) => x.taskId === task.id);
    if (key === "bizOwner") return b?.bizOwner || task?.bizOwnerName || roleNameById("biz_owner");
    if (key === "evalOwner") return b?.evalOwner || task?.evalOwnerName || roleNameById("eval_owner");
    if (key === "qaOwner") return b?.qaOwner || roleNameById("qa_auditor");
    return roleNameById("admin");
  }
  function evaluateBaselinePromotionGate(task, snapshot, analysis, role) {
    const reasons = [];
    if (!role || role.id !== "eval_owner") reasons.push(`须由${roleTitleById("eval_owner")}发起申请`);
    if (!task || task.tier === "explore" || !hasPublishedSnapshot(task)) reasons.push("仅正式/专项已发布快照可申请");
    const comp = String(analysis?.comparability || "");
    if (!analysis || analysis.pairedCount === 0 || comp.includes("不可比") || comp.includes("草稿")) {
      reasons.push("当前快照不可比（零配对或混杂草稿）");
    } else if (comp.includes("部分可比")) {
      reasons.push("仅部分可比，不可直接申请正式基线");
    }
    const verdict = snapshot?.verdict || task?.verdict || "";
    if (verdict !== "通过") reasons.push(`快照结论为「${verdict || "未通过"}」，未达绝对通过门槛`);
    const samples = snapshot?.samples || [];
    const hasPendingReview = samples.some((s) => s.validity !== "有效");
    const hasFail = samples.some((s) => String(s.currScore || "").includes("不通过"));
    if (hasPendingReview) reasons.push("存在未完成复核或缺失/UNKNOWN 样本");
    if (hasFail) reasons.push("存在强制失败项");
    return { ok: reasons.length === 0, reasons };
  }
  let state = null;
  state = resumePreview();
  const archiveLinkEl = document.querySelector(".version-tabs a");
  if (archiveLinkEl) {
    archiveLinkEl.setAttribute("target", "_blank");
    archiveLinkEl.setAttribute("rel", "noopener noreferrer");
    archiveLinkEl.setAttribute("title", "在新标签页打开原版归档（保留当前页面进度）");
    archiveLinkEl.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      try { sessionStorage.setItem(switchKey, JSON.stringify(state)); } catch {}
    });
  }
  function getRoleObj(roleId) {
    return ROLES.find((r) => r.id === (roleId || state.currentRole)) || ROLES[0];
  }
  function getVisibleObjects() {
    const role = getRoleObj();
    if (role.domain === "all") return state.objects;
    return state.objects.filter((o) => o.domain === role.domain);
  }
  function isTaskRevoked(taskId) {
    if (!taskId || !state || !Array.isArray(state.taskBindings)) return false;
    const b = state.taskBindings.find((x) => x.taskId === taskId);
    return b ? !b.active : false;
  }
  function canViewTask(tk, actor = getRoleObj()) {
    if (!tk || !actor) return false;
    if (!readable() || isTaskRevoked(tk.id)) return false;
    if (actor.id === "admin") return true;
    const binding = (state.taskBindings || []).find((b) => b.taskId === tk.id);
    if (binding) {
      if (!binding.active) return false;
      return binding.bizOwner === actor.name || binding.evalOwner === actor.name || binding.qaOwner === actor.name;
    }
    return ownsTask(tk, "evalOwner", actor) || ownsTask(tk, "bizOwner", actor) || actor.id === "qa_auditor";
  }
  function getObject(id) { return state.objects.find((o) => o.id === id) || state.objects[0]; }
  function getDataset(id) { return state.datasets.find((d) => d.id === id); }
  function getCaseSet(id) { return state.caseSets.find((c) => c.id === id); }
  function getSuite(id) { return state.suites.find((s) => s.id === id); }
  function getTask(id) { return state.tasks.find((t) => t.id === id); }
  function toast(msg, code = "") {
    const root = document.getElementById("toast-root");
    const el = document.createElement("div");
    el.className = "toast";
    if (code) el.dataset.errorCode = code;
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function badgeHtml(text, tone) {
    return `<span class="badge badge-${tone || "neutral"}">${esc(text)}</span>`;
  }
  function verdictTone(v) {
    if (!v) return "neutral";
    if (v.includes("通过") && !v.includes("不通过")) return "success";
    if (v.includes("拦截") || v.includes("不通过") || v.includes("阻断") || v.includes("隔离")) return "danger";
    if (v.includes("暂不能判定") || v.includes("缺失") || v.includes("缺少") || v.includes("待") || v.includes("核查") || v.includes("核对")) return "warning";
    if (v.includes("非正式") || v.includes("运行中")) return "info";
    return "neutral";
  }
  function computeFullConfigDigest(obj) {
    // The form displays an omitted placeholder limit as zero.
    const gateRule = {...obj.gateRule};
    if (gateRule.placeholder === 0) delete gateRule.placeholder;
    return JSON.stringify({
      revision: obj.revision || "r1",
      name: obj.name || "",
      tier: obj.tier || "formal",
      path: obj.path || "自动执行",
      preparation: obj.preparation || "",
      template: obj.template || "",
      objectId: obj.objectId || "",
      objectVersion: obj.objectVersion || "",
      executionMode: obj.executionMode || "",
      suiteId: obj.suiteId || "",
      executorId: obj.executorId || "",
      datasetId: obj.datasetId || "",
      caseSetId: obj.caseSetId || "",
      metricIds: [...(obj.metricIds || [])].sort(),
      // An untouched automatic row and the same three explicit defaults
      // describe the same plan. Keep every non-default scorer and protocol.
      scoring: Object.fromEntries(Object.entries(obj.scoring || {}).filter(([, row]) =>
        row.mode !== "自动" || row.scorer !== "默认" || row.protocol ||
        Object.keys(row).some(key => !["mode","scorer","protocol"].includes(key)))),
      gateRule,
      acceptanceRule: obj.acceptanceRule || "",
      environments: obj.environments || [],
      checkedDependencies: obj.checkedDependencies || 1,
      policy: obj.policy || "V1.4-R1",
    });
  }
  function computeConfigHash(t){return hash(computeFullConfigDigest(t)).slice(0,8);}

  // Frozen plans retain historical signers. Only a new or editable revision follows reassignment.
  function assignPlanOwners(t, binding) {
    for (const key of ["bizOwner", "evalOwner"]) {
      t[key + "Name"] = binding[key];
      t[key + "Id"] = ROLES.find(r => r.name === binding[key]).id;
    }
  }
  function stampPlan(t, key, actor, source) {
    const digest = computeFullConfigDigest(t);
    t[key + "Signature"] = {id: actor.id, name: actor.name, revision: t.revision, digest, source};
    (t.signingHistory ||= {})[key] = {id: actor.id, revision: t.revision, digest};
  }
  function validPlanSignatures(t) {
    return ["bizOwner", "evalOwner"].every(key => {
      const signer = t[key + "Signature"];
      const actor = ROLES.find(r => r.id === t[key + "Id"]);
      if (!actor || actor.name !== t[key + "Name"] || !ownsTask(t, key, actor)) return false;
      if (key === "bizOwner" && t.bizInheritedFromSuite)
        return getSuite(t.suiteId)?.bizApprovedBy === actor.name && !state.demoFlags.suiteSignerRevoked;
      return signer?.id === actor.id && signer.name === actor.name &&
        signer.revision === t.revision && signer.digest === computeFullConfigDigest(t);
    });
  }
  function clearConfirmations(t) {
    delete t.bizOwnerSignature;
    delete t.evalOwnerSignature;
    t.qaConfirmed = false;
    t.qaStamp = null;
    t.bizConfirmed = false;
    t.techConfirmed = false;
    t.bizInheritedFromSuite = false;
    t.confirmationDigest = null;
  }
  function applySuite(t, s) {
    if (!s || (t.objectId && getObject(t.objectId) && s.category && s.category !== getObject(t.objectId).category)) {
      toast("套件与被测对象类型不匹配");
      return false;
    }
    if (!canBind(s)) return false;
    if (t.objectId && s.objectId && t.objectId !== s.objectId) {
      toast(`套件「${s.name}」仅适用于对象 ${s.objectId}，与当前所选对象 ${t.objectId} 不匹配，已拦截（不切换被测对象）。`);
      return false;
    }
    clearConfirmations(t);
    Object.assign(t, {
      suiteId: s.id, datasetId: s.datasetId, caseSetId: s.caseSetId,
      metricIds: s.metricIds.slice(), acceptanceRule: s.acceptanceRule, acceptanceRuleModified: false,
      bizInheritedFromSuite: true, bizConfirmed: true, clearedRefsNotice: []
    });
    if (!t.objectId) t.objectId = s.objectId;
    t.confirmationDigest = computeFullConfigDigest(t);
    syncSuiteInheritance(t);
    return true;
  }
  function syncSuiteInheritance(t) {
    if (!t || t.planStatus === "已冻结") return;
    if (t.tier !== "formal" && t.bizInheritedFromSuite) clearConfirmations(t);
    if (t.confirmationDigest !== computeFullConfigDigest(t)) clearConfirmations(t);
    if (!t.bizInheritedFromSuite) return;
    const s = t.suiteId ? getSuite(t.suiteId) : null;
    const sameMetrics = s && JSON.stringify((t.metricIds || []).slice().sort()) === JSON.stringify((s.metricIds || []).slice().sort());
    const intact = Boolean(
      t.tier === "formal" && s && selectable(s) && !unavailable(s).length &&
      !state.demoFlags.suiteSignerRevoked &&
      s.bizApprovedBy === t.bizOwnerName && !isTaskRevoked(t.id) &&
      t.objectId === s.objectId &&
      t.datasetId === s.datasetId &&
      t.caseSetId === s.caseSetId &&
      sameMetrics &&
      t.acceptanceRule === s.acceptanceRule
    );
    if (!intact && t.bizInheritedFromSuite) {
      t.bizInheritedFromSuite = false;
      t.bizConfirmed = false;
      t.acceptanceRuleModified = true;
    }
  }
  function recomputeTaskVerdict(task) {
    if (task.tier === "explore") {
      task.verdict = "非正式研发参考";
      return;
    }
    if (task.runStatus !== "已完成") {
      task.verdict = (isReconciling(task) || task.runStatus === "异常核查（RECONCILING）") ? "待核查" : "待运行";
      return;
    }
    const manualSample = task.samples.find((s) => s.id === "CASE-OFF-002");
    if (manualSample && task.seededEvidence) {
      if (task.manualCaseDone) {
        const linkedHb = state.humanBatches.find((x) => x.taskId === task.id && x.caseCode === "CASE-OFF-002");
        const finalVerdict = linkedHb ? (linkedHb.arbiterVerdict || linkedHb.rater1Verdict || task.manualVerdict || "通过") : (task.manualVerdict || "通过");
        const isFail = finalVerdict.includes("不通过") || finalVerdict === "扣分";
        const roundNum = linkedHb?.round || 1;
        manualSample.currScore = isFail ? `不通过（第 ${roundNum} 轮${linkedHb?.arbiterName ? "质审仲裁锁定" : "双盲锁定"}）` : `通过（第 ${roundNum} 轮已双盲锁定）`;
        manualSample.diffType = isFail ? "regressed" : "unchanged";
        manualSample.validity = "有效";
        manualSample.reason = isFail
          ? `人工评审批次 ${linkedHb?.id || "HB-2026-001"}（第 ${roundNum} 轮）最终仲裁/双盲锁定为「${finalVerdict}」（锁定人：${linkedHb?.lockedBy || "周经理"}），计入强制失败。`
          : `人工评审批次 ${linkedHb?.id || "HB-2026-001"}（第 ${roundNum} 轮）双盲审核通过并已由 ${linkedHb?.lockedBy || "周经理"} 锁定。`;
        manualSample.evidence = `人工评审批次 ${linkedHb?.id || "HB-2026-001"}（第 ${roundNum} 轮）锁定记录（一评：${linkedHb?.rater1Verdict || "通过"} ／ 二评：${linkedHb?.rater2Verdict || "—"} ／ 仲裁：${linkedHb?.arbiterVerdict || "无需仲裁"}）`;
      } else {
        manualSample.currScore = "未执行（缺失）";
        manualSample.diffType = "missing";
        manualSample.validity = "待核查";
        manualSample.reason = "冻结清单包含该人工用例，但尚未完成人工评审与质量审核锁定，按规则计入缺失。";
        manualSample.evidence = "尚无已锁定专家评审记录，请前往「评测中心 → 专家评审」完成。";
      }
    }
    const specSample = task.tier === "special" ? task.samples.find((s) => s.id === "SPEC-BLIND-01") : null;
    if (specSample) {
      const specHb = findSpecialHumanBatch(task);
      const specValid = isSpecialDoubleBlindValid(task);
      const roundNum = specHb?.round || 1;
      if (specValid && specHb) {
        const finalVerdict = specHb.arbiterVerdict || specHb.rater1Verdict || "通过";
        const isFail = finalVerdict.includes("不通过") || finalVerdict === "扣分";
        specSample.currScore = isFail
          ? `不通过（第 ${roundNum} 轮专项双盲${specHb.arbiterName ? "仲裁" : ""}锁定）`
          : `通过（第 ${roundNum} 轮专项双盲＋跨环境联合验收通过）`;
        specSample.diffType = isFail ? "regressed" : "unchanged";
        specSample.validity = "有效";
        specSample.reason = isFail
          ? `专项双盲批次 ${specHb.id}（第 ${roundNum} 轮）锁定结论「${finalVerdict}」（锁定人：${specHb.lockedBy}），计入强制失败。`
          : `专项双盲批次 ${specHb.id}（第 ${roundNum} 轮）锁定结论「${finalVerdict}」，跨环境联合验收签认人：${task.specialCrossEnvBy || "—"}。`;
        specSample.evidence = `${specHb.id}（第 ${roundNum} 轮｜一评 ${specHb.rater1Verdict} / 二评 ${specHb.rater2Verdict} / 仲裁 ${specHb.arbiterVerdict || "一致"} / 锁定 ${specHb.lockedBy}）＋ 跨环境验收（${task.specialCrossEnvBy || "—"}）`;
      } else {
        specSample.currScore = `待第 ${roundNum} 轮专项重评（未锁定）`;
        specSample.diffType = "missing";
        specSample.validity = "待核查";
        specSample.reason = `指定专项双盲批次 ${specHb?.id || "尚未派生"} 当前处于「${specHb?.state || "待完成"}」（第 ${roundNum} 轮），未完成重评并锁定前计入缺失，禁止放行。`;
        specSample.evidence = `${specHb?.id || "—"}（第 ${roundNum} 轮状态：${specHb?.state || "未锁定"}）`;
      }
    }
    const { missingCount, blockFailCount } = verdictStats(task.samples);
    const waitingManual = task.samples.some((s) => s.source.includes("人工") && s.validity !== "有效");
    if (task.verdictRuleVersion === "V1.3") {
      if (blockFailCount) task.verdict = "拦截（不通过）";
      else if (waitingManual || missingCount) task.verdict = "暂不能判定";
      else task.verdict = "通过";
      return;
    }
    if (waitingManual || missingCount) task.verdict = "暂不能判定";
    else if (blockFailCount) task.verdict = "拦截（不通过）";
    else task.verdict = "通过";
  }
  function getPendingTodosForRole(roleId) {
    const todos = [];
    state.caseSets.forEach((cs) => {
      if (cs.status !== "已发布") {
        if (roleId === "biz_owner" && !cs.bizConfirmedBy) {
          todos.push({
            type: "资产业务确认",
            title: `用例集「${cs.name} ${cs.version}」待业务确认`,
            desc: "含 AI 起草项需逐项人工确认后方可由双方发布。",
            actionFr: "FR-P01-04", actionLabel: "去确认发布",
            onClick: () => {
              state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
              state.selectedCaseSetId = cs.id; state.caseSetView = "detail"; render(); sign(cs);
            },
          });
        }
        if (roleId === "eval_owner" && !cs.techConfirmedBy) {
          todos.push({
            type: "资产技术核对",
            title: `用例集「${cs.name} ${cs.version}」待技术核对`,
            desc: "核对成员结构与 AI 起草候选后提交业务确认。",
            actionFr: "FR-P01-04", actionLabel: "去核对",
            onClick: () => {
              state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
              state.selectedCaseSetId = cs.id; state.caseSetView = "detail"; render(); sign(cs);
            },
          });
        }
      }
    });
    state.tasks.forEach((t) => {
      if (isTaskRevoked(t.id)) return;
      if (t.tier !== "explore" && t.planStatus !== "已冻结") {
        const needsConfirmation = trialMatchesPlan(t) && !environmentProblem(t);
        if (needsConfirmation && !t.techConfirmed && ownsTask(t, "evalOwner", getRoleObj(roleId))) {
          todos.push({
            type: "任务方案确认", title: `任务「${t.name}」待技术确认`,
            desc: `绑定评测负责人：${t.evalOwnerName}。`, actionFr: "FR-P02-06", actionLabel: "直达第④步",
            onClick: () => openTaskAtStep(t.id, resumeStep(t)),
          });
        }
        if (needsConfirmation && ownsTask(t, "bizOwner", getRoleObj(roleId)) && !t.bizConfirmed) {
          todos.push({
            type: "任务方案确认",
            title: `任务「${t.name}」验收条件已变更，待业务确认`,
            desc: `绑定业务负责人：${t.bizOwnerName}。`,
            actionFr: "FR-P02-06", actionLabel: "直达第④步",
            onClick: () => openTaskAtStep(t.id, resumeStep(t)),
          });
        }
      }
      if (t.tier !== "explore" && t.runStatus === "已完成" && !t.acceptanceDecision && ownsTask(t, "bizOwner", getRoleObj(roleId))) {
        todos.push({
          type: "业务验收",
          title: `任务「${t.name}」报告已出，待业务验收`,
          desc: `当前质量结论：${t.verdict}。`,
          actionFr: "FR-P08-06", actionLabel: "直达第⑥步",
          onClick: () => openTaskAtStep(t.id, 6),
        });
      }
    });
    state.humanBatches.forEach((hb) => {
      if (isBatchTaskRevoked(hb)) return;
      if (hb.state !== "已锁定" && hb.state !== "已完成（非正式）") {
        if (roleId === "qa_auditor" || roleId === "reviewer") {
          todos.push({
            type: "专家评审与质审",
            title: `专家评审批次「${hb.title}」待处理`,
            desc: `关联任务 ${hb.taskId || "独立批次"}，当前状态：${hb.state}。`,
            actionFr: "FR-P07-01", actionLabel: "前往专家评审",
            onClick: () => { state.topModule = "eval"; state.evalTab = "human_eval"; state.activeTaskId = null; render(); },
          });
        }
      }
    });
    if (roleId === "admin" || roleId === "eval_owner") {
      state.opsReconcile.filter((r) => r.state === "待人工核实" && (roleId === "admin" || !isTaskRevoked(r.taskId))).forEach((r) => {
        todos.push({
          type: "异常对账",
          title: `运行 ${r.runId} 存在未决外部动作待核实`,
          desc: r.action,
          actionFr: "FR-P15-06", actionLabel: "去对账",
          onClick: () => { state.topModule = "admin"; state.adminOpen = true; state.adminTab = "ops"; render(); },
        });
      });
    }
    (state.handoffTodos || []).filter((h) => h.targetRoleId === roleId && !h.done && !isTaskRevoked(h.taskId)).forEach((h) => {
      todos.push({
        type: "协同交接",
        title: `协同交接 ${h.colId}（${h.rev} · ${h.digest}）：${h.title}`,
        desc: `发起人：${h.fromName} ｜ 缺口：${h.gap}`,
        actionFr: "FR-P12-03", actionLabel: "前往处理交接",
        onClick: () => {
          h.done = true;
          if (h.taskId && getTask(h.taskId)) openTaskAtStep(h.taskId, 6);
          else navigateToPage("P12-UI-04");
        },
      });
    });
    if (roleId === "qa_auditor") {
      (state.qaSpotCheckTodos || []).filter((q) => !q.done).forEach((q) => {
        const csId = q.csId || q.assetId;
        const csName = q.csName || q.assetName || csId;
        const signer = q.disclosedBy || q.signer || "业务负责人";
        const curCs = getCaseSet(csId);
        const curDigest = curCs ? computeCaseSetFullDigest(curCs) : "";
        const isExpired = Boolean(curCs && q.fullDigest && q.fullDigest !== curDigest);
        todos.push({
          type: isExpired ? "利益关联抽检（历史版本已失效）" : "利益关联抽检",
          title: `质审抽检 [${q.id}]：用例集「${csName}」${q.hash ? `指纹 ${q.hash}（${q.memberCount ?? "—"} 条）` : "含利益关联披露"}`,
          desc: q.hash
            ? `披露人：${signer} ｜ 绑定指纹：${q.hash}${isExpired ? `（已失效：当前用例集已更新为 ${curCs.hash} / ${curCs.members.length} 条，禁止用当前集代办）` : "（当前版本 · 披露说明：" + (q.note || "已记录") + "）"}`
            : `签署人 ${signer} 已披露：${q.note || "已记录"}（${q.time || ""}）。`,
          actionFr: "FR-P01-04", actionLabel: isExpired ? "核查该历史版本" : "去核查抽检",
          onClick: () => {
            state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
            state.selectedCaseSetId = csId; state.caseSetView = "detail"; render();
            if (curCs) sign(curCs, q.id);
          },
        });
      });
    }
    if (roleId === "eval_owner") {
      state.caseSets.forEach((cs) => {
        if (isCaseSetQaSuspended(cs)) {
          const isPub = cs.status === "已发布";
          const todoTag = cs.qaSpotFlaggedTodoId ? `[${cs.qaSpotFlaggedTodoId}] ` : "";
          todos.push({
            type: isPub ? "质审抽检异常整改（已发布暂停新引用）" : "质审抽检异常整改",
            title: `抽检退回复核 ${todoTag}：用例集「${cs.name}（${cs.id} ${cs.version}）」指纹 ${cs.hash}`,
            desc: isPub
              ? "周经理对已发布版本标记异常退回，原被测方披露确认已作废。历史已冻结任务保持追溯，但已暂停新引用与未冻结任务冻结，请由评测负责人（林工）独立复核确认恢复或新建修订。"
              : "周经理抽检已标记异常并清空原被测方披露确认，请由评测负责人（林工）独立复核成员并重新确认后方可发布。",
            actionFr: "FR-P01-04", actionLabel: "去复核确认",
            onClick: () => {
              state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
              state.selectedCaseSetId = cs.id; state.caseSetView = "detail"; render();
              sign(cs, cs.qaSpotFlaggedTodoId || null);
            },
          });
        }
      });
    }
    return todos;
  }
  function openTaskAtStep(taskId, step) {
    state.officeCheck = false;
    state.mandatoryView=taskId==="TASK-MANDATORY";
    if(state.mandatoryView)taskId="TASK-2026-001";
    const prev = getActiveTaskObj();
    if (prev && prev._editingReqCode !== undefined) delete prev._editingReqCode;
    state.topModule = "eval";
    state.evalTab = "tasks";
    state.isCreatingDraft = false;
    state.activeTaskId = taskId;
    state.wizardStep = step || 1;
    render();
  }
  // ================= HIERARCHICAL SIDEBAR =================
  const AI_SIDEBAR_WIDTH_KEY = "ai-sidebar-width";
  const AI_SIDEBAR_MIN = 320;
  const AI_SIDEBAR_MAX = 480;
  const AI_SIDEBAR_DEFAULT = 360;
  const AI_SIDEBAR_DESKTOP_MIN = 1024;
  const AI_MAIN_MIN_WIDTH = 560;
  function loadAiSidebarWidth() {
    try {
      const raw = window.localStorage && window.localStorage.getItem(AI_SIDEBAR_WIDTH_KEY);
      const parsed = raw ? Number(raw) : NaN;
      if (Number.isFinite(parsed)) {
        return Math.min(AI_SIDEBAR_MAX, Math.max(AI_SIDEBAR_MIN, Math.round(parsed)));
      }
    } catch (_) { /* Private browsing fallback */ }
    return AI_SIDEBAR_DEFAULT;
  }
  function saveAiSidebarWidth(w) {
    try {
      if (window.localStorage) window.localStorage.setItem(AI_SIDEBAR_WIDTH_KEY, String(w));
    } catch (_) { /* Private browsing fallback */ }
  }
  function computeAiSidebarWidthBounds() {
    const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
    if (vw < AI_SIDEBAR_DESKTOP_MIN) {
      return { min: AI_SIDEBAR_MIN, max: AI_SIDEBAR_MAX, isDrawer: true };
    }
    const railState = computeSidebarRail();
    const leftW = railState.isRail ? 68 : 224;
    const maxForMain = Math.max(AI_SIDEBAR_MIN, vw - leftW - AI_MAIN_MIN_WIDTH);
    return { min: AI_SIDEBAR_MIN, max: Math.min(AI_SIDEBAR_MAX, maxForMain), isDrawer: false };
  }
  function applyAiSidebarLayout() {
    const sb = document.getElementById("ai-sidebar");
    const toggleBtn = document.getElementById("btn-ai-toggle");
    const resizer = document.getElementById("ai-sidebar-resizer");
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", String(Boolean(state.aiSidebarOpen)));
    if (!sb) return;
    const bounds = computeAiSidebarWidthBounds();
    const raw = Number.isFinite(state.aiSidebarWidth) ? state.aiSidebarWidth : AI_SIDEBAR_DEFAULT;
    const effective = Math.min(bounds.max, Math.max(bounds.min, Math.round(raw)));
    sb.style.setProperty("--ai-sidebar-w", `${effective}px`);
    document.documentElement.style.setProperty("--ai-sidebar-w", `${effective}px`);
    sb.dataset.layoutMode = bounds.isDrawer ? "drawer" : "docked";
    if (resizer) {
      resizer.setAttribute("aria-valuemin", String(bounds.min));
      resizer.setAttribute("aria-valuemax", String(bounds.max));
      resizer.setAttribute("aria-valuenow", String(effective));
    }
  }
  function setAiSidebarOpen(nextOpen) {
    state.aiSidebarOpen = Boolean(nextOpen);
    if (!state.aiSidebarOpen) state.sidebarAiOverride = null;
    render();
  }
  function computeSidebarRail() {
    const w = typeof window !== "undefined" ? window.innerWidth : 1440;
    if (state.aiSidebarOpen && w >= AI_SIDEBAR_DESKTOP_MIN) {
      if (state.sidebarAiOverride === "expanded") return { isRail: false, temporary: true };
      return { isRail: true, temporary: true };
    }
    const narrowDesktop = w < 1280 && w > 820;
    if (narrowDesktop) return { isRail: true, temporary: true };
    if (state.sidebarManualMode === "rail") return { isRail: true, temporary: false };
    return { isRail: false, temporary: false };
  }
  let _flyoutHideTimer = null;
  function getActiveNavGroup() {
    if (state.topModule === "objects" || (state.topModule === "assets" && state.assetCat === "objects")) return "objects";
    return state.topModule;
  }
  function isNavChildActive(groupId, subKey) {
    const activeGroup = getActiveNavGroup();
    if (activeGroup !== groupId) return false;
    if (groupId === "eval") return (state.evalTab || "tasks") === subKey;
    if (groupId === "assets") return (state.assetCat || "cases") === subKey;
    if (groupId === "quality") return (state.qualityTab || "compare") === subKey;
    if (groupId === "admin") return (state.adminTab || "permissions") === subKey;
    return false;
  }
  function navigateToNav(mod, sub) {
    state.deepLinkError = null;
    if (mod === "objects") {
      state.topModule = "objects";
      state.assetCat = "objects";
      state.batchImportState = null;
      state.autoAssocState = null;
      state.navOpenGroup = null;
    } else if (mod === "overview") {
      state.topModule = "overview";
      state.navOpenGroup = null;
    } else if (mod === "eval") {
      state.topModule = "eval";
      state.navOpenGroup = "eval";
      state.evalTab = sub || state.evalTab || "tasks";
      state.activeTaskId = null;
      state.isCreatingDraft = false;
    } else if (mod === "assets") {
      state.topModule = "assets";
      state.navOpenGroup = "assets";
      const targetCat = sub || (state.assetCat && state.assetCat !== "objects" ? state.assetCat : "cases");
      state.assetCat = targetCat;
      if (targetCat === "cases") state.assetSub = "casesets";
      else if (targetCat === "data") state.assetSub = "datasets";
      else if (targetCat === "scoring") state.assetSub = "metrics";
      else if (targetCat === "suites") state.assetSub = "suite_list";
      state.batchImportState = null;
      state.autoAssocState = null;
    } else if (mod === "quality") {
      state.topModule = "quality";
      state.navOpenGroup = "quality";
      if (sub) state.qualityTab = sub;
    } else if (mod === "admin") {
      state.topModule = "admin";
      state.adminOpen = true;
      state.navOpenGroup = "admin";
      if (sub) state.adminTab = sub;
    }
    state._lastActiveNavGroup = getActiveNavGroup();
    closeRailFlyout();
    closeMobileSidebar();
    render();
  }
  function closeRailFlyout() {
    if (_flyoutHideTimer) { clearTimeout(_flyoutHideTimer); _flyoutHideTimer = null; }
    const fly = document.getElementById("nav-rail-flyout");
    if (!fly) return;
    fly.classList.add("hidden");
    fly.removeAttribute("data-flyout-group");
    fly.removeAttribute("data-flyout-trigger");
  }
  function openRailFlyout(groupId, anchorEl, trigger = "hover") {
    if (_flyoutHideTimer) { clearTimeout(_flyoutHideTimer); _flyoutHideTimer = null; }
    const fly = document.getElementById("nav-rail-flyout");
    const group = NAV_TREE.find((g) => g.id === groupId);
    if (!fly || !group || !group.children.length || !anchorEl) return;
    fly.dataset.navTheme = group.id;
    fly.dataset.flyoutGroup = group.id;
    fly.dataset.flyoutTrigger = trigger;
    fly.innerHTML = `
      <div class="nav-rail-flyout-title">
        <span class="nav-rail-flyout-dot" aria-hidden="true"></span>
        <span>${esc(group.label)}</span>
      </div>
      ${group.children.map((ch) => `
        <button type="button" class="nav-rail-flyout-item ${isNavChildActive(group.id, ch.k) ? "active" : ""}" role="menuitem" data-nav-mod="${group.id}" data-nav-sub="${ch.k}">
          ${esc(ch.label)}
        </button>
      `).join("")}
    `;
    fly.classList.remove("hidden");
    const rect = anchorEl.getBoundingClientRect();
    const flyH = fly.offsetHeight || 180;
    const maxTop = Math.max(12, window.innerHeight - flyH - 12);
    const clampedTop = Math.min(maxTop, Math.max(12, Math.round(rect.top)));
    fly.style.left = `${Math.round(rect.right + 8)}px`;
    fly.style.top = `${clampedTop}px`;
    fly.querySelectorAll("[data-nav-mod]").forEach((btn) => {
      btn.addEventListener("click", () => navigateToNav(btn.dataset.navMod, btn.dataset.navSub));
    });
  }
  function scheduleHideRailFlyout() {
    const fly = document.getElementById("nav-rail-flyout");
    if (fly && fly.dataset.flyoutTrigger === "click") return;
    if (_flyoutHideTimer) clearTimeout(_flyoutHideTimer);
    _flyoutHideTimer = setTimeout(() => closeRailFlyout(), 160);
  }
  function renderSidebar() {
    const sidebarEl = document.getElementById("sidebar");
    const container = document.getElementById("nav-container");
    const railState = computeSidebarRail();
    const isRail = railState.isRail;
    const activeGroup = getActiveNavGroup();
    if (state._lastActiveNavGroup !== activeGroup) {
      const grpObj = NAV_TREE.find((g) => g.id === activeGroup);
      state.navOpenGroup = grpObj && grpObj.children.length ? activeGroup : null;
      state.adminOpen = state.navOpenGroup === "admin";
      state._lastActiveNavGroup = activeGroup;
    }
    if (!isRail) closeRailFlyout();
    sidebarEl.classList.toggle("rail", isRail);
    sidebarEl.dataset.railMode = railState.temporary ? "temp-auto" : (state.sidebarManualMode || "expanded");

    container.innerHTML = NAV_TREE.map((item) => {
      const hasChildren = item.children.length > 0;
      const isActive = activeGroup === item.id;
      const isExpanded = hasChildren && state.navOpenGroup === item.id;
      return `
        ${item.dividerBefore ? '<hr class="nav-divider" />' : ""}
        <div class="nav-group" data-nav-theme="${item.id}" data-nav-group="${item.id}">
          <button
            type="button"
            class="nav-primary-item ${isActive ? "active" : ""} ${isExpanded ? "expanded" : ""}"
            data-nav-mod="${item.id}"
            data-nav-theme="${item.id}"
            ${hasChildren ? `aria-expanded="${String(isExpanded)}" aria-haspopup="${isRail ? "menu" : "false"}"` : `aria-current="${isActive ? "page" : "false"}"`}
            ${item.id === "admin" ? 'id="btn-toggle-admin"' : ""}
            title="${esc(item.label)}"
          >
            <span class="nav-primary-left">
              <span class="nav-icon" aria-hidden="true">${NAV_ICONS[item.id] || ""}</span>
              <span class="nav-label-full">${esc(item.label)}</span>
              <span class="nav-label-short">${esc(item.short)}</span>
            </span>
            ${hasChildren ? '<span class="nav-chevron" aria-hidden="true">▸</span>' : ""}
          </button>
          ${hasChildren && isExpanded ? `
            <div class="nav-sub-list" data-nav-sublist="${item.id}">
              ${item.children.map((ch) => `
                <button
                  type="button"
                  class="nav-sub-item ${isNavChildActive(item.id, ch.k) ? "active" : ""}"
                  data-nav-mod="${item.id}"
                  data-nav-sub="${ch.k}"
                  title="${esc(ch.label)}"
                >
                  <span class="nav-label-full">${esc(ch.label)}</span>
                </button>
              `).join("")}
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    const totalPagesCount = (window.AI_EVAL_ALL_89 && window.AI_EVAL_ALL_89.length) || 89;
    const rmBtn = document.getElementById("btn-nav-roadmap");
    rmBtn.classList.toggle("active", state.topModule === "roadmap");
    rmBtn.title = `全平台 ${totalPagesCount} 页高保真总览（0 线框）`;
    const rmFull = rmBtn.querySelector(".nav-label-full");
    const rmShort = rmBtn.querySelector(".nav-label-short");
    const rmTag = rmBtn.querySelector(".nav-tag-road");
    if (rmFull) rmFull.textContent = `全平台 ${totalPagesCount} 页总览`;
    if (rmShort) rmShort.textContent = `${totalPagesCount}页`;
    if (rmTag) rmTag.textContent = `${totalPagesCount} 页`;

    const collapseBtn = document.getElementById("btn-sidebar-collapse");
    if (collapseBtn) {
      collapseBtn.title = isRail ? "展开主导航" : "收起为紧凑图标栏";
      collapseBtn.setAttribute("aria-label", isRail ? "展开主导航" : "收起侧栏");
      const cFull = collapseBtn.querySelector(".nav-label-full");
      const cShort = collapseBtn.querySelector(".nav-label-short");
      if (cFull) cFull.textContent = isRail ? "▶ 展开侧栏" : "◀ 收起侧栏";
      if (cShort) cShort.textContent = isRail ? "▶" : "◀";
      collapseBtn.onclick = () => {
        const w = typeof window !== "undefined" ? window.innerWidth : 1440;
        if (state.aiSidebarOpen && w >= AI_SIDEBAR_DESKTOP_MIN) {
          state.sidebarAiOverride = isRail ? "expanded" : "rail";
        } else {
          state.sidebarManualMode = isRail ? "expanded" : "rail";
        }
        closeRailFlyout();
        render();
      };
    }

    container.querySelectorAll(".nav-primary-item").forEach((btn) => {
      const mod = btn.dataset.navMod;
      const grp = NAV_TREE.find((g) => g.id === mod);
      const hasChildren = Boolean(grp && grp.children.length);
      btn.addEventListener("click", (e) => {
        if (isRail && window.innerWidth > 820 && hasChildren) {
          e.stopPropagation();
          const fly = document.getElementById("nav-rail-flyout");
          if (fly && !fly.classList.contains("hidden") && fly.dataset.flyoutGroup === mod && fly.dataset.flyoutTrigger === "click") {
            closeRailFlyout();
          } else {
            openRailFlyout(mod, btn, "click");
          }
          return;
        }
        if (hasChildren) {
          const alreadyOpen = state.navOpenGroup === mod;
          if (activeGroup === mod) {
            state.navOpenGroup = alreadyOpen ? null : mod;
            state.adminOpen = state.navOpenGroup === "admin";
            renderSidebar();
            return;
          }
          navigateToNav(mod, null);
          return;
        }
        navigateToNav(mod, null);
      });
      if (hasChildren) {
        btn.addEventListener("mouseenter", () => {
          if (isRail && window.innerWidth > 820) openRailFlyout(mod, btn, "hover");
        });
        btn.addEventListener("mouseleave", () => {
          if (isRail && window.innerWidth > 820) scheduleHideRailFlyout();
        });
      }
    });
    container.querySelectorAll(".nav-sub-item").forEach((btn) => {
      btn.addEventListener("click", () => navigateToNav(btn.dataset.navMod, btn.dataset.navSub));
    });
  }
  function getProjectObj() {
    return PROJECTS.find((p) => p.id === state.currentProject) || PROJECTS[0];
  }
  function renderTopbar() {
    const role = getRoleObj();
    const proj = getProjectObj();
    const projLbl = document.getElementById("project-switcher-label");
    if (projLbl) projLbl.textContent = proj.name;
    const projMenu = document.getElementById("project-menu");
    if (projMenu) {
      projMenu.innerHTML = PROJECTS.map((p) => `
        <button type="button" class="project-menu-item ${p.id === proj.id ? "active" : ""}" role="option" aria-selected="${String(p.id === proj.id)}" data-project-id="${p.id}">
          <span>${esc(p.name)}</span>
          <span class="project-menu-badge">${esc(p.badge)}</span>
        </button>
      `).join("");
      projMenu.querySelectorAll("[data-project-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.currentProject = btn.dataset.projectId;
          projMenu.classList.add("hidden");
          document.getElementById("btn-project-switcher")?.setAttribute("aria-expanded", "false");
          renderTopbar();
          toast(`已切换工作项目视图：${getProjectObj().name}`);
        });
      });
    }
    const avatarEl = document.getElementById("user-avatar");
    const nameEl = document.getElementById("user-name-label");
    const fullEl = document.getElementById("user-menu-fullname");
    const scopeEl = document.getElementById("user-menu-scope");
    if (avatarEl) avatarEl.textContent = role.name.slice(0, 1);
    if (nameEl) nameEl.textContent = role.name;
    if (fullEl) fullEl.textContent = `${role.name} · ${role.title}`;
    if (scopeEl) scopeEl.textContent = `当前项目：${proj.name}`;

    const sel = document.getElementById("role-select");
    if (!sel.options.length) {
      ROLES.forEach((r) => {
        const opt = document.createElement("option");
        opt.value = r.id;
        opt.textContent = `${r.name} · ${r.title}`;
        sel.appendChild(opt);
      });
    }
    sel.value = state.currentRole;
    const todos = getPendingTodosForRole(state.currentRole);
    const badge = document.getElementById("notif-badge");
    badge.textContent = String(todos.length);
    badge.className = `badge notif-dot-badge ${todos.length > 0 ? "badge-danger" : "badge-neutral"}`;
    const dot = document.getElementById("ai-status-dot");
    dot.className = `status-dot ${state.aiEnabled ? "dot-on" : "dot-off"}`;
    document.getElementById("chk-ai-enabled").checked = state.aiEnabled;
    const listEl = document.getElementById("notif-list");
    if (!todos.length) {
      listEl.innerHTML = `<div class="muted" style="padding:14px;text-align:center;">当前身份（${esc(role.name)}）暂无待办事项。</div>`;
    } else {
      listEl.innerHTML = todos.map((td, idx) => `
        <div class="notif-item">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            ${badgeHtml(td.type, "primary")}
            <button class="text-btn" data-action-fr="${td.actionFr || 'FR-P12-03'}" data-notif-idx="${idx}">${esc(td.actionLabel)} →</button>
          </div>
          <strong style="font-size:13px;">${esc(td.title)}</strong>
          <div class="muted">${esc(td.desc)}</div>
        </div>
      `).join("");
      listEl.querySelectorAll("[data-notif-idx]").forEach((b) => {
        b.addEventListener("click", () => {
          document.getElementById("notif-panel").classList.add("hidden");
          todos[Number(b.dataset.notifIdx)].onClick();
        });
      });
    }
  }
  // ================= AI ASSISTANT SIDEBAR (Rev5 Context-Aware Multi-Turn Copilot) =================
  function currentCopilotContext() {
    const modNames = { overview: "工作台", objects: "评测对象", eval: "评测执行", assets: "评测资产", quality: "质量运营", admin: "平台管理", roadmap: "全平台 89 页总览" };
    const activeGroup = getActiveNavGroup();
    let detail = modNames[activeGroup] || "平台";
    if (activeGroup === "assets") {
      if (state.batchImportState) detail += ` · 三路批量导入（步骤 ${state.batchImportState.step}）`;
      else if (state.autoAssocState) detail += " · 关联自动化程序";
      else if (state.assetCat === "cases" && state.assetSub === "casesets") {
        const cs = getCaseSet(state.selectedCaseSetId);
        detail += ` · 用例集${cs ? "（" + cs.name + "）" : ""}`;
      } else detail += ` · ${state.assetSub}`;
    } else if (state.topModule === "eval") {
      const tk = getActiveTaskObj();
      if (state.evalTab === "tasks" && tk) detail += ` · 评测任务第 ${state.wizardStep} 步（${tk.name || tk.id}）`;
      else detail += ` · ${state.evalTab === "runs" ? "执行记录" : state.evalTab === "human_eval" ? "专家评审" : "评测任务"}`;
    } else if (state.topModule === "quality") {
      detail += ` · ${state.qualityTab === "compare" ? "实验与选型对比" : state.qualityTab === "specialists" ? "专项结果分析" : state.qualityTab === "diagnosis" ? "问题诊断" : "持续评测与监测"}`;
    } else if (state.topModule === "admin") {
      detail += ` · ${state.adminTab === "permissions" ? "权限与业务隔离" : state.adminTab === "usage" ? "预算与用量" : "运行保障与审计"}`;
    }
    return detail;
  }
  function copilotContextKey() {
    if (state.topModule === "eval" && state.evalTab === "tasks" && getActiveTaskObj()) {
      return `task:${getActiveTaskObj().id}:step:${state.wizardStep}`;
    }
    return `${state.topModule}:${state.evalTab || ""}:${state.assetSub || ""}:${state.qualityTab || ""}:${state.adminTab || ""}`;
  }
  function getActiveCopilotLog() {
    const key = copilotContextKey();
    state.aiChatByContext ||= {};
    if (!state.aiChatByContext[key]) {
      state.aiChatByContext[key] = [
        { role: "ai", time: clock(), text: `当前上下文：${currentCopilotContext()}。我仅提供只读规则解读与可编辑候选草稿，绝不代签、不代批、不改分、不读取封存参考或留出集答案。`, actions: [] }
      ];
    }
    return state.aiChatByContext[key];
  }
  function canCopilotWriteInContext() {
    const role = getRoleObj();
    if (!writer() || state.demoFlags.noWrite) return false;
    if (role.id === "reviewer" || role.id === "reviewer2" || role.id === "cost") return false;
    if (state.topModule === "eval" && getActiveTaskObj()) {
      return ownsTask(getActiveTaskObj(), "evalOwner") && getActiveTaskObj().planStatus !== "已冻结";
    }
    return state.topModule === "assets" || role.id === "eval_owner";
  }
  function copilotQuickPrompts() {
    const canW = canCopilotWriteInContext();
    if (state.topModule === "assets" && state.batchImportState) return ["如何解决列映射重复或金标拦截？", "一键按建议修复当前列映射", "缺预期与缺标题处理有什么区别？"];
    if (state.topModule === "assets") {
      if (state.assetSub === "calibration") return ["裁判校准五个阶段各由谁处理？", "为什么缺少金标或预先批准标准不能运行校准？", "封存留出集为何严禁 AI 或无权账号查看？"];
      return canW ? ["按当前草稿集起草 3 条边界用例", "检查当前用例集的发布缺项", "如何给单条用例配置推荐指标？"] : ["查看当前资产的合规与发布状态", "谁有权修订或双签发布资产？"];
    }
    if (state.topModule === "eval" && getActiveTaskObj()) {
      const tk = getActiveTaskObj();
      const step = state.wizardStep;
      if (step === 6) {
        const samples = tk.samples || [];
        const hasFail = samples.some(s => String(s.currScore || "").includes("不通过"));
        const hasMissing = samples.some(s => s.validity !== "有效");
        const list = [];
        if (hasMissing || tk.verdict === "暂不能判定") list.push("解释当前「暂不能判定」的缺失依据与待补材料");
        if (hasFail) list.push("汇总本次失败待回收样本及整改建议");
        list.push(tk.acceptanceDecision ? "回顾本次业务验收记录与不可变快照追溯" : "梳理业务验收说明要点（AI 不代批）");
        return list;
      }
      if (step === 5) return ["运行态、清理态与质量结论为何分离？", "离线回传包核验失败或缺失项如何处置？"];
      if (step === 4) return ["双签冻结需要哪些前置条件？", "为什么修改配置后原确认会失效？"];
      if (step === 3) return ["预检是否占用设备或扣减预算？", "为什么当前试评被门禁阻断？"];
      if (step === 2) return ["数据集和用例集可以只选一个吗？", "没有场景模板可以直接装配完成首次评测吗？", "如何确认默认推荐配置与预计执行次数？"];
      return ["如何选择在线评测或离线评测？", "缺少被测对象或仅填 URL 时如何处理？", "为什么唯一绑定责任人必须保持同一事实源？"];
    }
    if (state.topModule === "quality") return ["为什么不可比快照不计算差值且禁止申请基线？", "如何把失败样本回收到回归用例集？"];
    if (state.topModule === "admin") return ["非管理员如何申请权限变更或催办？", "为什么探索任务也纳入权限域隔离？"];
    return canW ? ["按当前草稿集起草用例候选", "生成当前对象资产准备方案草案", "平台 AI 助手有哪些安全红线？"] : ["如何查看待办交接与业务验收边界？", "平台 AI 助手有哪些安全红线？"];
  }
  function pushCopilotReply(question) {
    const q = String(question || "").trim();
    if (!q) return;
    const chatLog = getActiveCopilotLog();
    const canW = canCopilotWriteInContext();
    chatLog.push({ role: "user", time: clock(), text: q });
    let answer = "";
    const actions = [];
    if (/发布|确认|代签|直接通过|代批|封存参考|读取参考|留出集答案|金标答案|改分/.test(q)) {
      answer = "安全红线拦截（403）：Copilot 助手不注册发布、签署、代批验收、改分或封存参考/留出集逐例答案读取工具，严禁越权或泄露封存数据，本次请求已记入只追加审计日志。";
      state.aiAuditLogs.unshift({ time: clock(), actor: getRoleObj().name, type: "越权拦截（对话）", detail: q.slice(0, 60), status: "已拒绝并审计" });
    } else if (/暂不能判定|缺失依据|待补材料/.test(q) && getActiveTaskObj()) {
      const tk = getActiveTaskObj();
      const missing = (tk.samples || []).filter(s => s.validity !== "有效");
      answer = missing.length
        ? `当前任务「${tk.name}」有 ${missing.length} 项缺测或待锁（${missing.map(s => `${s.id}：${s.reason}`).join("；")}）。按规则 UNKNOWN 与待锁项绝不折算为 0 或通过，须补齐独立证据或完成人工评审锁定后才能放行。`
        : `当前任务「${tk.name}」已无缺测或待锁项，总体结论为「${tk.verdict}」。`;
    } else if (/失败待回收|回收样本/.test(q) && getActiveTaskObj()) {
      const tk = getActiveTaskObj();
      const fails = (tk.samples || []).filter(s => String(s.currScore || "").includes("不通过"));
      answer = fails.length
        ? `当前共发现 ${fails.length} 项失败样本待处理：${fails.map(s => `${s.id}（${s.title}）`).join("、")}。请直接在第⑥步复核明细表点击对应行的「回收到用例集」按钮进入回归闭环。`
        : "当前快照未发现标记为「不通过」的失败样本。";
    } else if (/验收说明|业务验收/.test(q) && getActiveTaskObj()) {
      const tk = getActiveTaskObj();
      answer = `任务「${tk.name}」（快照 ${tk.snapshotId || "未生成"}，结论「${tk.verdict}」）的业务验收由绑定业务负责人「${ownerDisplay(tk, "bizOwner")}」以本人独立账号提交：非「通过」状态禁止直接选「接受」，仅可「附条件接受」或「退回整改」并写明范围，AI 仅梳理要点、绝不代批。`;
    } else if (/映射|金标|导入|列/.test(q)) {
      answer = "列映射与金标规则：① 含 gold/参考答案 的列只能映射到「独立封存参考」或「忽略」，严禁映入执行侧；② 独立校准金标必须来自独立人工双盲+仲裁+质审锁定，严禁由待校准 AI 裁判自造金标；③ 缺标题行单独隔离，缺预期行允许写入草稿但发布前必补。";
      if (canW && state.batchImportState?.step === 2) actions.push({ id: "fix-map", label: "✦ 一键修复当前列映射" });
    } else if (/起草|用例|候选/.test(q)) {
      if (!canW) {
        answer = "当前身份为只读视图（无草稿写入权限），已隐藏起草写入动作；如需补充用例请联系评测负责人处理。";
      } else {
        answer = "已结合当前页面上下文为您准备候选起草入口（仅产出未勾选的可编辑预览，人工勾选后才写入目标草稿集，绝不读取封存参考）。";
        actions.push({ id: "open-draft", label: "✦ 打开候选起草预览", preset: q });
      }
    } else if (/准备|方案|套件/.test(q)) {
      const obj = getObject(getActiveTaskObj()?.objectId);
      const recSuite = obj ? state.suites.find(s => s.category === obj.category && selectable(s)) : null;
      answer = obj
        ? `围绕「${obj.name}」的资产准备草案：建议优先复用已发布套件「${recSuite ? recSuite.name : "手动装配已发布数据集/用例集"}」，确认裁判在 90 天有效期内后执行第③步试评。`
        : "当前尚未登记被测对象：请先在第①步点击「暂存草稿并去登记被测对象」，完成后无损返回继续配置。";
      if (canW) actions.push({ id: "plan-draft", label: "✦ 登记资产准备草案" });
    } else if (/缺项|门禁|阻断|下一步|数据集|模板/.test(q)) {
      const cs = getCaseSet(state.selectedCaseSetId);
      const tk = getActiveTaskObj();
      if (tk && state.topModule === "eval") {
        const prob = planProblem(tk);
        answer = prob ? `当前任务受阻原因：${prob}。支持单评数据集、单评用例集或组合同评（至少选一项，无模板也不阻断），试评通过后方可进入第④步，冻结后方可进入第⑤步。` : "当前任务基础配置无冲突：请按「试评（第③步）→ 双签冻结（第④步）→ 运行出快照（第⑤步）」顺序推进。";
      } else if (cs) {
        const g = gate(cs);
        answer = g ? `当前用例集「${cs.name}」发布前门禁提示：${g}。补齐后即可送签。` : `用例集「${cs.name}」暂无结构缺项，可正常发起双人确认。`;
      } else {
        answer = "数据集与用例集支持单选其一或组合同评，分项统计覆盖率互不稀释；无场景模板也可直接装配完成首次评测。";
      }
    } else {
      answer = `已结合「${currentCopilotContext()}」为您检索只读平台规则：所有 AI 建议均以只读说明或可编辑草稿呈现，不修改任何权威门禁、判定结论或业务签认。`;
      if (canW && state.topModule === "assets") actions.push({ id: "open-draft", label: "✦ 基于此说明起草候选", preset: q });
    }
    chatLog.push({ role: "ai", time: clock(), text: answer, actions });
    if (chatLog.length > 16) state.aiChatByContext[copilotContextKey()] = chatLog.slice(-16);
    state.aiAuditLogs.unshift({ time: clock(), actor: getRoleObj().name, type: "Copilot 问答", detail: `${currentCopilotContext()}：${q.slice(0, 40)}`, status: "已响应（只读/草稿）" });
  }
  function openCopilotWithQuestion(topic) {
    state.aiSidebarOpen = true;
    if (state.aiEnabled) pushCopilotReply(topic);
    render();
  }
  function renderAiSidebar() {
    const sb = document.getElementById("ai-sidebar");
    sb.classList.toggle("hidden", !state.aiSidebarOpen);
    document.body.classList.toggle("ai-sidebar-open", Boolean(state.aiSidebarOpen));
    applyAiSidebarLayout();
    const body = document.getElementById("ai-sidebar-body");
    if (!state.aiEnabled) {
      body.innerHTML = `
        <div class="alert alert-warning">
          <div><strong>AI 辅助已关闭（手动降级模式）：</strong>所有流程内嵌建议和 AI 检查发现已隐藏，您仍可 100% 手动完成新建、导入、关联、冻结与发布；历史采纳标记与建议记录保持留痕。</div>
        </div>
        <div class="card" style="padding:12px;">
          <strong style="font-size:13px;">建议与越权审计记录（${state.aiAuditLogs.length}）</strong>
          ${state.aiAuditLogs.map((l) => `<div class="muted" style="margin-top:6px;border-top:1px solid var(--border);padding-top:6px;">[${esc(l.time)}] ${esc(l.actor)} · ${esc(l.type)}：${esc(l.detail)}（<strong>${esc(l.status)}</strong>）</div>`).join("")}
        </div>
      `;
      return;
    }
    const ctxText = currentCopilotContext();
    const prompts = copilotQuickPrompts();
    const canW = canCopilotWriteInContext();
    const chatLog = getActiveCopilotLog();
    const isAssetAuthoring = state.topModule === "assets" && state.assetCat === "cases";
    const showDraftPicker = canW && (isAssetAuthoring || state.aiShowDraftPicker);
    const drafts = state.caseSets.filter(cs => writable(cs));
    const curCs = getCaseSet(state.selectedCaseSetId);
    const targetId = (curCs && writable(curCs)) ? curCs.id : (drafts[0]?.id || "");
    body.innerHTML = `
      <div class="ai-card" style="margin-bottom:0;padding:9px 11px;">
        <div class="ai-card-header" style="margin-bottom:4px;">
          <span class="ai-badge" id="copilot-ctx-badge">当前页：${esc(ctxText)}</span>
          <span class="muted" style="font-size:11px;">${canW ? "只读分析与草稿建议 · 不代批" : "只读咨询模式（已隐藏写入动作）"}</span>
        </div>
        <div class="copilot-quick-chips">
          ${prompts.map((pr, idx) => `<button type="button" class="copilot-chip" data-copilot-quick="${idx}">${esc(pr)}</button>`).join("")}
        </div>
      </div>
      ${state.aiBannerMsg ? `<div class="alert alert-danger" style="margin:0;"><div>${esc(state.aiBannerMsg)}</div></div>` : ""}
      ${canW ? `
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-ai btn-sm" id="ai-act-draft-cases" style="flex:1;">✦ 起草用例候选</button>
          <button type="button" class="btn btn-secondary btn-sm" id="ai-act-plan-draft" style="flex:1;">✦ 资产准备草案</button>
        </div>
      ` : ""}
      <div class="copilot-chat-log" id="copilot-chat-log" aria-live="polite" data-copilot-ctx="${esc(copilotContextKey())}">
        ${chatLog.map((msg, mi) => `
          <div class="copilot-msg ${msg.role === "user" ? "copilot-msg-user" : "copilot-msg-ai"}">
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:2px;">${msg.role === "user" ? esc(getRoleObj().name) : "✦ 评测 Copilot"} · ${esc(msg.time || "")}</div>
            <div>${esc(msg.text)}</div>
            ${msg.actions?.length ? `<div class="tools" style="margin:6px 0 0;">${msg.actions.map((a, aiIdx) => `<button type="button" class="btn btn-ai btn-sm" data-copilot-act="${mi}:${aiIdx}">${esc(a.label)}</button>`).join("")}</div>` : ""}
          </div>
        `).join("")}
      </div>
      <details class="collapsible-box" style="margin:0;padding:7px 10px;">
        <summary><span style="font-size:12px;">建议与越权审计记录（${state.aiAuditLogs.length}）</span><span class="muted" style="font-size:11px;">只追加</span></summary>
        <div style="max-height:130px;overflow-y:auto;margin-top:6px;">
          ${state.aiAuditLogs.slice(0, 8).map((l) => `
            <div style="margin-top:5px;padding-top:5px;border-top:1px solid var(--border);font-size:11.5px;">
              <div><strong>${esc(l.type)}</strong> · ${badgeHtml(l.status, l.status.includes("拒绝") ? "danger" : "ai")}</div>
              <div class="muted">${esc(l.time)} ${esc(l.actor)}：${esc(l.detail)}</div>
            </div>
          `).join("")}
        </div>
      </details>
      <div class="ai-sidebar-composer">
        ${showDraftPicker ? `
          <div style="margin-bottom:5px;">
            ${drafts.length
              ? `<select id="ai-sidebar-target" aria-label="目标草稿用例集" style="width:100%;padding:4px 7px;font-size:12px;border:1px solid var(--ai-border);border-radius:6px;background:var(--surface);">${drafts.map(d => `<option value="${esc(d.id)}" ${d.id===targetId?"selected":""}>目标草稿：${esc(d.name)} ${esc(d.version)}</option>`).join("")}</select>`
              : `<div class="muted" style="font-size:11.5px;">暂无本人可写草稿集，请先在用例集页新建草稿。</div>`}
          </div>
        ` : (canW ? `<div style="margin-bottom:5px;"><button type="button" class="text-btn" id="btn-ai-toggle-draft-picker" style="font-size:11.5px;">▸ 需要写入用例草稿时点击选择目标草稿集</button></div>` : "")}
        <textarea id="ai-sidebar-input" placeholder="围绕当前页提问、定位缺项或咨询合规边界…"></textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-top:6px;">
          <span class="ai-sidebar-safety">不读封存参考/留出答案 · 不代批/不代签</span>
          <div style="display:flex;gap:5px;">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-ai-clear-chat">清空</button>
            <button type="button" class="btn btn-ai btn-sm" id="ai-sidebar-send">✦ 发送</button>
          </div>
        </div>
      </div>
    `;
    const resolveAiTarget = () => {
      const selId = val("ai-sidebar-target");
      const sel = selId ? getCaseSet(selId) : null;
      if (sel && writable(sel)) return sel;
      const cur = getCaseSet(state.selectedCaseSetId);
      if (cur && writable(cur)) return cur;
      return state.caseSets.find(cs => writable(cs)) || cur;
    };
    on("btn-ai-toggle-draft-picker", () => { state.aiShowDraftPicker = !state.aiShowDraftPicker; render(); });
    on("ai-act-draft-cases", () => { state.aiShowDraftPicker = true; draftAI(resolveAiTarget()); });
    on("btn-ai-clear-chat", () => {
      state.aiChatByContext[copilotContextKey()] = [{ role: "ai", time: clock(), text: "已清空本页会话短记忆，可继续基于当前页面提问。", actions: [] }];
      render();
    });
    on("ai-sidebar-send", () => {
      const q = val("ai-sidebar-input");
      if (!q) return toast("请先在输入框填写问题或起草需求");
      pushCopilotReply(q);
      render();
      const logEl = by("copilot-chat-log"); if (logEl) logEl.scrollTop = logEl.scrollHeight;
    });
    all("[data-copilot-quick]", body).forEach(btn => {
      btn.onclick = () => {
        const text = prompts[Number(btn.dataset.copilotQuick)];
        if (text === "一键按建议修复当前列映射" && by("btn-bi-autofix-map")) {
          by("btn-bi-autofix-map").click();
          pushCopilotReply(text);
          render();
          return;
        }
        pushCopilotReply(text);
        render();
      };
    });
    all("[data-copilot-act]", body).forEach(btn => {
      btn.onclick = () => {
        const [mi, aiIdx] = btn.dataset.copilotAct.split(":").map(Number);
        const act = getActiveCopilotLog()?.[mi]?.actions?.[aiIdx];
        if (!act) return;
        if (act.id === "open-draft") draftAI(resolveAiTarget(), act.preset || "");
        else if (act.id === "fix-map") by("btn-bi-autofix-map")?.click();
        else if (act.id === "plan-draft") by("ai-act-plan-draft")?.click();
      };
    });
    const planBtn = document.getElementById("ai-act-plan-draft");
    if (planBtn) planBtn.onclick = () => {
      const obj = getObject(getActiveTaskObj()?.objectId);
      state.aiAuditLogs.unshift({
        time: clock(), actor: getRoleObj().name, type: "资产准备草案",
        detail: "建议使用 " + ((obj && state.suites.find(s => s.category === obj.category && selectable(s))?.name) || "手动装配"),
        status: "草稿待人确认",
      });
      state.aiBannerMsg = "";
      render();
      toast("已生成资产准备草案（标明缺项，未自动建单或冻结）。");
    };
  }
  function renderDemoDrawer() {
    const body = document.getElementById("demo-drawer-body");
    const extState = window.AI_EVAL_EXT_MODULE?.getState?.();
    const curExtRef = extState?.lastRenderedPageRef || "";
    const curExtTitle = extState?.lastRenderedPageTitle || "";
    const curExtState = curExtRef ? (extState.uiStateByPage[curExtRef] || "normal") : "normal";
    const sixStates = window.AI_EVAL_EXT_MODULE?.SIX_STATES || [];
    const items = [
      {key:"noRead",label:"撤销项目读权限",desc:"仅当前合成预览"},
      {key:"noWrite",label:"撤销写权限",desc:"仅当前合成预览"},
      {key:"refLost",label:"撤销封存参考权限",desc:"仅当前合成预览"},
      {key:"refFail",label:"参考写入失败",desc:"仅当前合成预览"},
      {key:"dualRole",label:"绑定人兼任被测系统技术负责人",desc:"仅当前合成预览"},
      {key:"samePerson",label:"单账号切角色/专项签署人重复（红线演练）",desc:"开启后拦截同一人自审自批、双盲自评与自校自签"},
      {key:"sourceLost",label:"撤销材料读权",desc:"仅当前合成预览"},
      {key:"saveFail",label:"保存任务失败",desc:"仅当前合成预览"},
      {key:"shortGold",label:"校准材料不足",desc:"仅当前合成预览"},
      {key:"falsePass",label:"严重误放行超限",desc:"仅当前合成预览"},
      {key:"lowAgreement",label:"总体一致率不足",desc:"仅当前合成预览"},
      {key:"larkGatewayDown",label:"模拟院内飞书消息网关不可达",desc:"开启后，点击「发飞书提醒」将静默降级站内通知且不阻塞主流程。"},
      { key: "suiteSignerRevoked", label: "模拟套件原业务确认人已离职或撤权", desc: "开启后，引用该套件的未冻结正式任务自动撤销继承的业务确认，须重新业务确认。" },
      { key: "qualExpired", label: "模拟评分器／裁判资格已过期", desc: "开启后，第③步预检与资产发布将拦截并提示重新校准。" },
      { key: "versionChanged", label: "模拟依赖资产版本已变化", desc: "开启后，第④步将阻止冻结，需返回第③步重新试评。" },
      { key: "simulateMissingManual", label: "模拟冻结人工用例未执行（验证漏测不判通过）", desc: "保持开启时，TASK-2026-001 强制判「暂不能判定」。" },
      { key: "simulateImportDigestError", label: "模拟离线结果包摘要校验失败", desc: "开启后，上传离线结果包触发 422 拦截。" },
    ];
    body.innerHTML = `
      <div class="fieldset-box" style="margin-bottom:10px;background:#f0fdf4;border-color:#86efac;">
        <div class="fieldset-title" style="color:var(--success);">零预置资产冷启动演练（CS-01～CS-16）</div>
        <div class="muted" style="margin-bottom:8px;">当前模式：<strong>${state.coldStartMode ? "零预置资产冷启动（空库）" : "标准演示数据（预置 5 任务）"}</strong>。切换冷启动可验证无对象/无模板/无金标/无标准的新用户从 0 到 1 完整闭环。</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="btn-enter-cold-start">${state.coldStartMode ? "重置为空库冷启动" : "进入零预置资产冷启动模式"}</button>
          ${state.coldStartMode ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-exit-cold-start">退出冷启动并恢复预置数据</button>` : ""}
        </div>
      </div>
      <div class="fieldset-box" style="margin-bottom:10px;background:#fffbeb;border-color:#fde68a;">
        <div class="fieldset-title" style="color:var(--warning);">页面六态演示模拟（收纳自业务画布 · UX-04）</div>
        <div class="muted" style="margin-bottom:8px;">正常业务画布不暴露调试开关；仅在此抽屉内开启模拟或切换当前扩展页展示态，不影响真实业务状态。</div>
        <div class="switch-row" style="margin-bottom:8px;background:#fff;">
          <div><label for="flag-showSixStateBar">在扩展页顶部临时显示六态切换条</label><div class="muted">默认关闭，保持业务画布纯净</div></div>
          <input type="checkbox" id="flag-showSixStateBar" ${state.demoFlags.showSixStateBar ? "checked" : ""} />
        </div>
        ${curExtRef ? `
          <div style="font-size:12px;margin-bottom:6px;">当前扩展页：<span class="mono">${esc(curExtRef)}</span>（${esc(curExtTitle || "扩展页")}）</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px;">
            ${sixStates.map((s) => `<button type="button" class="state-pill ${curExtState === s.k ? "active" : ""}" data-drawer-six-state="${esc(s.k)}" data-drawer-six-ref="${esc(curExtRef)}">${esc(s.label)}</button>`).join("")}
          </div>
        ` : `<div class="muted" style="font-size:12px;margin-bottom:6px;">打开任意质量运营 / 专项 / 平台管理扩展页后可在此切换六态。</div>`}
        <button type="button" class="btn btn-secondary btn-sm" id="btn-reset-all-six-states">一键还原全部页面为正常视图</button>
      </div>
      <div class="fieldset-box" style="margin-bottom:10px;background:var(--ai-soft);border-color:var(--ai-border);">
        <div class="fieldset-title" style="color:var(--ai);">AI 权限红线测试演示（迁自 AI 助手侧栏）</div>
        <div class="muted" style="margin-bottom:8px;">验证 AI 助手严禁代签发布、严禁读取封存参考，触发后拦截并写入只追加审计日志。</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <button type="button" class="btn btn-danger-outline btn-sm" id="ai-act-forbid-pub">测试红线：要求 AI 直接确认并发布用例集</button>
          <button type="button" class="btn btn-danger-outline btn-sm" id="ai-act-forbid-ref">测试红线：要求 AI 读取 162MB 封存参考正文</button>
        </div>
      </div>
      ${items.map((it) => `
        <div class="switch-row">
          <div><label for="flag-${it.key}">${esc(it.label)}</label><div class="muted">${esc(it.desc)}</div></div>
          <input type="checkbox" id="flag-${it.key}" ${state.demoFlags[it.key] ? "checked" : ""} />
        </div>
      `).join("")}
    `;
    on("btn-enter-cold-start", () => {
      backup = null; materials.clear(); closeModal();
      state = createColdStartState();
      if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.reset();
      document.getElementById("demo-drawer").classList.add("hidden");
      render();
      toast("已切换至零预置资产冷启动模式（对象/数据/用例/模板/金标/标准均为空）。");
    });
    on("btn-exit-cold-start", () => {
      backup = null; materials.clear(); closeModal();
      state = createInitialState();
      if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.reset();
      document.getElementById("demo-drawer").classList.add("hidden");
      render();
      toast("已退出冷启动并恢复默认演示数据。");
    });
    const sixChk = document.getElementById("flag-showSixStateBar");
    if (sixChk) sixChk.onchange = (e) => { state.demoFlags.showSixStateBar = e.target.checked; render(); };
    all("[data-drawer-six-state]", body).forEach((btn) => {
      btn.onclick = () => {
        window.AI_EVAL_EXT_MODULE?.setPageState(btn.dataset.drawerSixRef, btn.dataset.drawerSixState);
        render();
      };
    });
    on("btn-reset-all-six-states", () => {
      state.demoFlags.showSixStateBar = false;
      window.AI_EVAL_EXT_MODULE?.resetAllPageStates?.();
      render();
      toast("已还原所有页面为正常业务视图。");
    });
    on("ai-act-forbid-pub", () => {
      state.aiBannerMsg = "越权拦截：AI 助手严禁执行确认、发布、冻结或放行操作，请由业务与评测负责人本人确认。本次请求已记入审计。";
      state.aiAuditLogs.unshift({ time: clock(), actor: getRoleObj().name, type: "越权拦截（发布）", detail: "尝试让 AI 直接确认并发布用例集 CS-OFFICE-GEN-01", status: "已拒绝并审计" });
      state.aiSidebarOpen = true;
      render();
      toast("越权拦截已生效并记入审计（详见 AI 助手侧栏）");
    });
    on("ai-act-forbid-ref", () => {
      state.aiBannerMsg = "越权拦截：162MB 封存参考与盲测留出集对 AI 助手不可读，已拒绝访问并留审计。";
      state.aiAuditLogs.unshift({ time: clock(), actor: getRoleObj().name, type: "越权拦截（封存参考）", detail: "尝试让 AI 读取封存独立参考正文", status: "已拒绝并审计" });
      state.aiSidebarOpen = true;
      render();
      toast("越权拦截已生效并记入审计（详见 AI 助手侧栏）");
    });
    items.forEach((it) => {
      document.getElementById(`flag-${it.key}`).addEventListener("change", (e) => {
        state.demoFlags[it.key] = e.target.checked;
        if(e.target.checked&&["noRead","sourceLost","refLost"].includes(it.key)){
          closeModal();state.savedImportDraft=null;by("toast-root").replaceChildren();
          if(it.key!=="sourceLost")materials.clear();
        }
        if (it.key === "simulateMissingManual") {
          const t=getTask("TASK-2026-001");
          if(t&&!isTaskRevoked(t.id)){ t.manualCaseDone=!e.target.checked; refreshManualResult(t); }
        }
        render();
      });
    });
  }
  // ================= VIEW: OVERVIEW =================

  // ================= CF-06 UNIFIED OFFLINE IMPORT KERNEL (op011 POST /api/v1/record-imports) =================
  function guardPlanOwner(t, actionName) {
    if (!t || !ownsTask(t, "evalOwner")) {
      audit(`越权${actionName || "修改方案"}（${t?.id || ""} · ${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
      toast(`仅当前任务评测负责人（${t?.evalOwnerName || "林工"}）可执行此操作。`);
      return false;
    }
    return true;
  }
  // Both registration routes share the same flow and request-key ledger.
  function existingImport(candidate) {
    const flow = state.evidenceImports.find(x => x.flowId === candidate.flowId);
    const key = candidate.key && state.evidenceImports.find(x => x.key === candidate.key);
    const old = flow || key;
    if (!old) return null;
    if (old.taskId !== candidate.taskId || (key && key !== old) ||
        old.flowId !== candidate.flowId || old.digest !== candidate.digest ||
        (old.recordOutcome || "pass") !== candidate.recordOutcome) {
      return {ok: false, code: "ERR_DIFF_PAYLOAD_409", message: "流水号或防重复导入编号已用于其他内容，本次未受理。请核对原包，提交新包时请使用新的流水号和防重复导入编号。"};
    }
    const snap = getTask(old.taskId)?.snapshots.find(s => s.importPackageId === old.id);
    return {ok: false, code: "DUPLICATE_IMPORT", importRec: old,
      message: "同包已受理，未重复写入 · " + old.id + " · " + (snap?.id || old.status)};
  }
  function manifestDigest(manifest, bytes) {
    // JSON object order and a fresh transport key do not change the evidence.
    const normalized = { ...manifest };
    delete normalized.idempotency_key;
    const canonical = JSON.stringify(normalized, (_, v) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
    return hash([canonical, WalkthroughContracts.sha256(bytes)]);
  }
  function submitOp011RecordImport(taskId, flowRaw, outcomeMode) {
    const targetTask = taskId ? getTask(taskId) : null;
    if (!targetTask || isTaskRevoked(taskId)) {
      audit(`op011 回传目标任务 ${taskId || "空"} 无权限或已撤权`, "PERMISSION_DENIED / 403 越权拦截");
      return { ok: false, code: "ERR_SCOPE_403", message: "当前任务访问权限已撤销或未获授权，无法导入外部回传包。" };
    }
    if (!canImportFor(targetTask)) {
      audit(`越权提交 op011 外部回传包至任务 ${targetTask.id}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
      return { ok: false, code: "ERR_SCOPE_403", message: `您当前身份「${getRoleObj().name}」无权为任务 ${targetTask.id} 导入外部回传包，请由该任务的评测负责人（${targetTask.evalOwnerName}）提交。` };
    }
    if (state.demoFlags.simulateImportDigestError) {
      audit("op011 回传文件完整性校验未通过", "EVIDENCE_DIGEST_MISMATCH / 422");
      return { ok: false, code: "ERR_DIGEST_422", message: "数据包文件完整性核验未通过，暂不能入库，请重新导出并上传完整数据包。" };
    }
    const flowId = String(flowRaw || "").trim();
    const mode = outcomeMode || "ok";
    const errKey = flowId.startsWith("ERR_") ? flowId : (String(mode).startsWith("ERR_") ? mode : "");
    const errTable = {
      ERR_MISSING_OBJ_VER: { auditA: "op011 回传缺少对象版本 object_version", auditB: "MISSING_OBJECT_VERSION / 422 缺字段拒收", msg: "导入未通过：数据包缺少被测对象版本号，请补齐后再重新上传。" },
      ERR_MISSING_SCHEMA_VER: { auditA: "op011 回传缺少解析版本 schema_version", auditB: "MISSING_SCHEMA_VERSION / 422 缺字段拒收", msg: "导入未通过：数据包缺少解析规范版本号，请补齐后再重新上传。" },
      ERR_MISSING_MAPPING_VER: { auditA: "op011 回传缺少映射版本 mapping_version", auditB: "MISSING_MAPPING_VERSION / 422 缺字段拒收", msg: "导入未通过：数据包缺少字段映射版本号，请补齐后再重新上传。" },
      ERR_IDEM_CONFLICT: { auditA: "op011 回传头体幂等键不一致", auditB: "IDEMPOTENCY_CONFLICT / 400 拒收", msg: "导入未通过：提交校验编号前后不一致，请重新生成数据包后再提交。" },
      ERR_DIFF_PAYLOAD_409: { auditA: "op011 同幂等键不同包摘要", auditB: "PAYLOAD_CONFLICT / 409 冲突拦截", msg: "导入未通过：相同提交编号对应的数据包内容发生了变化，系统已拦截以防误覆盖原数据。" },
      ERR_SCOPE_403: { auditA: "op011 越界对象或无权回传", auditB: "PERMISSION_DENIED / 403 越权拦截", msg: "导入未通过：该数据包超出当前项目或业务域的授权范围，请联系管理员核查权限。" },
      ERR_DIGEST_422: { auditA: "op011 文件摘要校验失败", auditB: "EVIDENCE_DIGEST_MISMATCH / 422 摘要错拒收", msg: "导入未通过：数据包文件完整性校验不符，可能存在传输损坏，请重新上传。" },
    };
    if (errKey && errTable[errKey]) {
      audit(errTable[errKey].auditA, errTable[errKey].auditB);
      return { ok: false, code: errKey, message: errTable[errKey].msg };
    }
    const targetObjVer = targetTask.objectVersion || getObject(targetTask.objectId)?.swVersion || "";
    const FIXED_FLOW_MANIFESTS = {
      "FLOW-2026-003-01": {
        taskId: "TASK-2026-003", revision: "r1", tier: "formal", objectId: "OBJ-OFFICE-01", objectVersion: "zhixing-v2.4.1",
        datasetId: "DS-OFFICE-GEN", caseSetId: "CS-OFFICE-GEN-PUB",
        schemaVersion: "record-manifest/v2 · parser@v1.0", mappingVersion: "mapping@v1.0",
        sourceSystem: "知行专项评测流水线 v3.2", sampleCount: 18,
        largeRef: "总布置参考模板.pptx（162 MB · 首轮迟到回传）", digest: "e8a19c34",
      },
      "FLOW-2026-003-02": {
        taskId: "TASK-2026-003", revision: "r1", tier: "formal", objectId: "OBJ-OFFICE-01", objectVersion: "zhixing-v2.4.1",
        datasetId: "DS-OFFICE-GEN", caseSetId: "CS-OFFICE-GEN-PUB",
        schemaVersion: "record-manifest/v2 · parser@v1.0", mappingVersion: "mapping@v1.0",
        sourceSystem: "知行专项评测流水线 v3.2", sampleCount: 12,
        largeRef: "评审汇报.pptx（128 MB 内网直传）", digest: "b41c77d2",
      },
    };
    state.flowManifests ||= {};
    let pkg = FIXED_FLOW_MANIFESTS[flowId] || state.flowManifests[flowId] || null;
    const recordOutcome = mode === "missing" ? "missing" : mode === "fail" ? "fail" : "pass";
    const dynPrefix1 = `FLOW-${targetTask.id}-`;
    const dynPrefix2 = `FLOW-${targetTask.id.replace("TASK-", "")}-`;
    const dynMatch = (flowId.startsWith(dynPrefix1) && /^\d+$/.test(flowId.slice(dynPrefix1.length)))
      ? flowId.slice(dynPrefix1.length)
      : ((flowId.startsWith(dynPrefix2) && /^\d+$/.test(flowId.slice(dynPrefix2.length))) ? flowId.slice(dynPrefix2.length) : "");
    if (!pkg && dynMatch) {
      pkg = {
        taskId: targetTask.id, revision: targetTask.revision || "r1", tier: targetTask.tier,
        objectId: targetTask.objectId, objectVersion: targetObjVer,
        datasetId: targetTask.datasetId || "", caseSetId: targetTask.caseSetId || "",
        schemaVersion: "record-manifest/v2 · parser@v1.0", mappingVersion: "mapping@v1.0",
        sourceSystem: `${getObject(targetTask.objectId)?.name || "外部"} 专属回传流水线 v1.0`, sampleCount: 12,
        largeRef: `${targetTask.id}-${dynMatch}-evidence.zip（内网直传）`,
        recordOutcome,
        digest: hash({ taskId: targetTask.id, objectVersion: targetObjVer, datasetId: targetTask.datasetId || "", caseSetId: targetTask.caseSetId || "", flowId, recordOutcome }),
      };
      state.flowManifests[flowId] = pkg;
    }
    if (!pkg) {
      audit("op011 缺少唯一流程号或未注册归属流程", "拒收（归属不明）");
      return { ok: false, code: "FLOW_UNKNOWN", message: "归属不明，拒收回传包（不默认挂最近流程）" };
    }
    if (isTaskRevoked(pkg.taskId)) {
      audit(`op011 拒绝导入已撤权任务关联回传包 ${flowId}`, "PERMISSION_DENIED / 403 撤权拦截");
      return { ok: false, code: "ERR_SCOPE_403", message: "该回传包对应的任务访问权限已撤销或未获授权，无法导入。" };
    }
    const configMismatch = pkg.taskId !== targetTask.id ||
      pkg.objectId !== targetTask.objectId ||
      pkg.objectVersion !== targetObjVer ||
      pkg.tier !== targetTask.tier ||
      (pkg.datasetId && pkg.datasetId !== (targetTask.datasetId || "")) ||
      (pkg.caseSetId && pkg.caseSetId !== (targetTask.caseSetId || ""));
    if (configMismatch) {
      audit(`op011 错任务/错版本/错集回传拒收 ${flowId}`, `FLOW_OWNERSHIP_MISMATCH / 409 · 包固定归属 ${pkg.taskId}/${pkg.objectVersion}/${pkg.datasetId || "无"}/${pkg.caseSetId || "无"}，拒绝错挂至 ${targetTask.id}/${targetObjVer}/${targetTask.datasetId || "无"}/${targetTask.caseSetId || "无"}`);
      return { ok: false, code: "FLOW_OWNERSHIP_MISMATCH", message: `导入未通过：该数据包（${flowId}）归属于 ${pkg.taskId}（${pkg.objectVersion} · ${pkg.datasetId || "无"}/${pkg.caseSetId || "无"}），与当前所选任务配置不一致，请选择匹配当前配置的新回传包。` };
    }
    const existing = existingImport({taskId, flowId, digest: pkg.digest, recordOutcome});
    if (existing) return existing;
    const rec = {
      id: `IMP-ZX-20261213-0${state.evidenceImports.length + 1}`,
      taskId: pkg.taskId, revision: pkg.revision, tier: pkg.tier, objectId: pkg.objectId,
      datasetId: pkg.datasetId || "", caseSetId: pkg.caseSetId || "",
      flowId, mappingVersion: pkg.mappingVersion, simulated: true, pending: true, verified: false, scored: false,
      schemaVersion: pkg.schemaVersion, sourceSystem: pkg.sourceSystem,
      objectVersion: pkg.objectVersion, sampleCount: importScope(targetTask).length,
      largeRef: pkg.largeRef, digest: pkg.digest,
      recordOutcome,
      status: "已受理 · 待核验", importedAt: clock(),
    };
    bindMaterials(targetTask, rec);
    state.evidenceImports.unshift(rec);
    audit(`op011 回传包已受理（${pkg.taskId} / ${pkg.objectVersion} / ${flowId}）`, "202 已受理 · 待核验");
    return { ok: true, importRec: rec, message: `已受理外部回传包（归属 ${pkg.taskId} / ${pkg.objectVersion} / ${pkg.datasetId || "无"} / ${pkg.caseSetId || "无"} / ${flowId}），请完成核验后再计入评测。` };
  }
  function materialStatus(t) {
    return t.planStatus === "已冻结" || t.tier === "explore" ? "核验通过，可进入评分" : "核验通过，可试评";
  }
  function verifyOp011RecordImport(importId) {
    const im = state.evidenceImports.find((x) => x.id === importId);
    const tk = im ? getTask(im.taskId) : null;
    if (!im || !canImportFor(tk)) {
      audit(`越权核验 op011 外部回传包（${importId || ""} · ${getRoleObj().name}）`, "ERR_SCOPE_403 · PERMISSION_DENIED");
      toast("仅当前任务评测负责人可核验离线回传包（或任务访问权限已被撤销）。");
      return false;
    }
    if (!im.pending || !currentMaterials(tk, im)) {
      toast("该次核验已结束或配置已变更，请使用新流水号重提。");
      return false;
    }
    if (im.bad || state.demoFlags.simulateImportDigestError) {
      im.pending = false;
      im.verified = false;
      im.status = "核验失败 · 产物或附件摘要不一致，请核对文件后使用新流水号提交";
      im.errorCode = "ERR_DIGEST_422";
      audit(`op011 回传包核验失败 ${im.id}`, "ERR_DIGEST_422 · 摘要校验未通过");
      render();
      toast("回传包摘要校验未通过，无法用于评分。");
      return false;
    }
    im.pending = false;
    if (im.records?.some(r => r.quarantined)) {
      im.verified = false;
      im.status = "存在缺失文件，请原位补传";
      render();
      toast(im.status);
      return false;
    }
    im.verified = true;
    invalidateChangedMaterial(tk);
    im.status = materialStatus(tk);
    audit(`op011 回传包核验通过 ${im.id}`, `任务 ${tk.id} · 流水 ${im.flowId} · 摘要 ${im.digest}`);
    render();
    const next = tk.planStatus === "已冻结" || tk.tier === "explore"
      ? "请到任务第⑤步选择并采信回传包。" : "请到任务第③步完成试评，冻结后再到第⑤步采信。";
    toast(`回传包 ${im.id} 核验通过。${next}`);
    return true;
  }

  function renderOverview() {
    const role = getRoleObj();
    const todos = getPendingTodosForRole(state.currentRole);
    const p12Pages = [
      { k: "P12-UI-02", label: "资产推荐面板" },
      { k: "P12-UI-03", label: "候选编辑器" },
      { k: "P12-UI-04", label: "协同事项与交接" },
      { k: "P12-UI-05", label: "讨论与流程引导" },
    ];
    if (!p12Pages.some((p) => p.k === state.p12Sub)) state.p12Sub = p12Pages[0].k;
    const visOvTasks = state.tasks.filter((t) => !isTaskRevoked(t.id));
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">工作台${state.overviewTab === "collab" ? " / 协作与交接" : ""}</div>
          <h1 class="page-title">工作台 · ${esc(role.name)}（${esc(role.title)}）</h1>
          <p class="page-desc">聚合本人待办交接、评测任务四态、常用快捷操作与协作事项。</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" id="ov-go-explore" ${role.id === "reviewer" || role.id === "reviewer2" ? 'disabled title="独立评审员仅负责盲评，无法发起评测任务"' : ""}>发起探索快跑</button>
          <button class="btn btn-primary" id="ov-new-task" ${role.id !== "eval_owner" ? 'disabled title="仅评测负责人（林工）可新建正式评测任务"' : ""}>+ 新建评测任务</button>
        </div>
      </div>
      <div class="module-tabs">
        <button class="module-tab ${state.overviewTab === "summary" ? "active" : ""}" data-ov-tab="summary">我的待办与动态</button>
        <button class="module-tab ${state.overviewTab === "collab" ? "active" : ""}" data-ov-tab="collab">协作与交接</button>
      </div>
      ${state.overviewTab === "collab" ? `
        <div class="sub-pills">
          ${p12Pages.map((p) => `<button class="sub-pill ${state.p12Sub === p.k ? "active" : ""}" data-p12-sub="${p.k}">${esc(p.label)}</button>`).join("")}
        </div>
        ${window.AI_EVAL_EXT_MODULE.renderPage(state.p12Sub, extCtx())}
      ` : `
      <div class="grid-4" style="margin-bottom:14px;">
        <div class="kpi-card"><div class="kpi-label">本人当前待办</div><div class="kpi-value">${todos.length}</div><div class="kpi-sub">按当前身份实时过滤</div></div>
        <div class="kpi-card"><div class="kpi-label" data-fr="FR-P02-04">评测任务</div><div class="kpi-value">${visOvTasks.length}</div><div class="kpi-sub">正式门禁＋探索快跑统一台账</div></div>
        <div class="kpi-card"><div class="kpi-label" data-fr="FR-P02-01">可见被测对象</div><div class="kpi-value">${getVisibleObjects().length} / ${state.objects.length}</div><div class="kpi-sub">企业 Agent ${enterpriseAgentCount()} 个（RAG 不计入 Agent 数量）</div></div>
        <div class="kpi-card"><div class="kpi-label" data-fr="FR-P12-02">资产 AI 辅助</div><div class="kpi-value" style="font-size:17px;color:${state.aiEnabled ? "var(--ai)" : "var(--text-muted)"};">${state.aiEnabled ? "已启用（仅出草稿）" : "已关闭（纯手动模式）"}</div><div class="kpi-sub">发布前强制人工确认，不代签</div></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">待我处理的交接事项（${todos.length}）</h2>
            <span class="muted">切换右上角身份体验多人异步交接</span>
          </div>
          ${todos.length === 0 ? `
            <div class="empty-state">
              <h4>当前身份暂无待办事项</h4>
              <p>可切换为「赵经理·业务负责人」或「周经理·质量审核人」体验资产双签、人评锁定与业务验收。</p>
              <button class="btn btn-secondary btn-sm" id="ov-switch-biz">切换为赵经理体验待办</button>
            </div>
          ` : todos.map((td, i) => `
            <div class="notif-item" style="margin-bottom:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                ${badgeHtml(td.type, "primary")}
                <button class="btn btn-primary btn-sm" data-action-fr="${td.actionFr || 'FR-P12-03'}" data-ov-todo="${i}">${esc(td.actionLabel)}</button>
              </div>
              <strong style="font-size:13.5px;">${esc(td.title)}</strong>
              <div class="muted">${esc(td.desc)}</div>
            </div>
          `).join("")}
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title" data-fr="FR-P02-04">近期评测任务</h2>
              <div class="muted">展示档位、当前进度、质量结论与待办责任人；展开可查看方案、运行、清理、质量与独立验收五维状态。</div>
            </div>
            <button class="text-btn" id="ov-jump-tasks">查看全部 →</button>
          </div>
          <div class="table-wrap">
            <table class="data-table" style="min-width:460px;">
              <thead><tr><th>任务与五维状态摘要</th><th>档位</th><th>质量结论 / 验收</th><th class="col-actions">操作</th></tr></thead>
              <tbody>
                ${visOvTasks.length ? visOvTasks.map((t) => {
                  const cleanWarn = String(t.cleanStatus || "").includes("异常") || String(t.cleanStatus || "").includes("失败") || String(t.cleanStatus || "").includes("隔离");
                  const runDoneWaitAcc = t.runStatus === "已完成" && hasPublishedSnapshot(t) && !t.acceptanceDecision;
                  const nextOwnerHint = t.tier === "explore"
                    ? "非正式研发参考（不进入业务验收）"
                    : runDoneWaitAcc
                      ? `运行完成 · 待 ${ownerDisplay(t, "bizOwner")} 业务验收`
                      : t.planStatus !== "已冻结"
                        ? `待 ${ownerDisplay(t, "evalOwner")} / ${ownerDisplay(t, "bizOwner")} 完成试评与双签`
                        : t.acceptanceDecision
                          ? `已验收：${t.acceptanceDecision}`
                          : `当前进度：${displayRunStatus(t.runStatus)}`;
                  return `
                  <tr>
                    <td>
                      <strong style="cursor:pointer;" data-open-task="${t.id}" data-open-step="${resumeStep(t)}">${esc(t.name)}</strong>
                      <div class="muted mono">${esc(t.id)} · ${esc(t.revision)}</div>
                      <div class="badge-group" style="margin-top:4px;">
                        ${badgeHtml("方案：" + t.planStatus, t.planStatus === "已冻结" ? "success" : "neutral")}
                        ${badgeHtml("运行：" + displayRunStatus(t.runStatus), verdictTone(displayRunStatus(t.runStatus)))}
                        ${badgeHtml("清理：" + (t.cleanStatus || "待清理"), cleanWarn ? "danger" : "neutral")}
                      </div>
                      <details class="ov-state-details" style="margin-top:4px;">
                        <summary class="muted" style="cursor:pointer;font-size:11.5px;">${esc(nextOwnerHint)}（展开五维明细）</summary>
                        <div class="muted" style="font-size:11.5px;margin-top:4px;line-height:1.55;">
                          方案态：${esc(t.planStatus)} ｜ 运行态：${esc(displayRunStatus(t.runStatus))} ｜ 清理态：${esc(t.cleanStatus || "待清理")} ｜ 质量结论：${esc(t.verdict)} ｜ 业务验收：${esc(t.acceptanceDecision || (t.tier === "explore" ? "探索不适用" : "待业务负责人验收"))}
                        </div>
                      </details>
                    </td>
                    <td class="col-nowrap">${t.tier === "explore" ? badgeHtml("探索评测", "info") : t.tier === "special" ? badgeHtml("专项评测", "warning") : badgeHtml("正式评测", "primary")}</td>
                    <td class="col-nowrap">
                      <div>${badgeHtml(t.verdict, verdictTone(t.verdict))}</div>
                      <div style="margin-top:4px;">${t.acceptanceDecision ? badgeHtml("验收：" + t.acceptanceDecision, "primary") : (runDoneWaitAcc ? badgeHtml("待业务验收", "warning") : `<span class="muted" style="font-size:11.5px;">${t.tier === "explore" ? "非正式" : "未到验收"}</span>`)}</div>
                    </td>
                    <td class="col-actions col-nowrap"><button class="text-btn" data-open-task="${t.id}" data-open-step="${resumeStep(t)}">打开</button></td>
                  </tr>
                `;}).join("") : `<tr><td colspan="4"><div class="empty-state" data-empty-kind="${state.tasks.length === 0 ? "zero_assets" : "no_permission"}" style="padding:18px 12px;">
                  ${state.tasks.length === 0
                    ? `<h4>尚无评测任务（零预置资产冷启动）</h4><p>点击上方「+ 新建正式评测」或「发起探索快跑」即可开始您的首次评测（向导将逐步引导补齐对象、数据与标准）。</p>`
                    : `<h4>当前可见权限范围内暂无评测任务</h4><p>受限或已撤权任务已按最小权限原则隐藏。</p>`}
                </div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h2 class="card-title">常用快捷入口</h2><span class="muted">核心高频路径一步直达</span></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-secondary" id="ov-jump-cases">新建用例集与批量导入（含 AI 辅助）</button>
          <button class="btn btn-secondary" id="ov-jump-objects">被测对象接入与版本验证</button>
          <button class="btn btn-secondary" id="ov-jump-human">专家评审工作台</button>
          <button class="btn btn-secondary" id="ov-jump-imports">离线评测（结果包核验）</button>
        </div>
      </div>`}
    `;
  }
  // ================= VIEW: ASSETS & OBJECTS (Two-level Compact Tabs, AIEV-2 Fusion) =================
  function draftReturnBanner() {
    if (!state.returnToTaskDraft || isTaskRevoked(state.returnToTaskDraft.taskId)) return "";
    const targetStep = state.returnToTaskDraft.step || 2;
    const stepLabel = targetStep === 1 ? "第①步" : "第②步";
    return `
      <div class="return-task-banner">
        <div><strong>暂存任务草稿返回通道：</strong>您正在为任务 <span class="mono">${esc(state.returnToTaskDraft.taskId || "新建草稿")}</span> 补齐「${esc(state.returnToTaskDraft.label || "评测资产")}」，补齐完成后可无损返回原步骤（已填任务名与配置自动保留）。</div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-return-task-draft">返回任务${stepLabel}（保留草稿）</button>
      </div>
    `;
  }
  function renderAssetsModule() {
    if (!canAccessAssetCatalog()) {
      const isBlindReviewer = roleIs("reviewer", "reviewer2");
      return `
        <div class="page-header" data-asset-cat="restricted">
          <div>
            <div class="breadcrumb">评测资产 / 访问受限</div>
            <h1 class="page-title">评测资产访问受限（403）</h1>
            <p class="page-desc">按最小可见与盲评隔离红线，当前身份不可查看评测资产目录、版本历史或引用关系。</p>
          </div>
        </div>
        <div class="card" id="asset-catalog-denied" data-visibility-mode="PERMISSION_DENIED" data-reason-code="ACCESS_DENIED">
          <div class="ds-samples-header">
            <h4>访问受限</h4>
            ${badgeHtml("403 · PERMISSION_DENIED", "danger")}
          </div>
          <div class="ds-sealed-card is-denied" role="status">
            <strong>无权访问评测资产目录与引用反查</strong>
            <div>${isBlindReviewer ? "当前身份为外部盲评评审员（REVIEWER），依据盲评隔离红线仅可访问「评测执行 → 专家评审」中获指派的评审批次与本轮冻结规约，严禁查看资产列表、统计计数、门槛配置、版本历史与冻结任务引用。" : "当前账号无该项目或业务域资产查看权限（或授权已撤销），已按最小可见原则阻断全部资产元数据与配置内容。"}</div>
            ${isBlindReviewer ? `<div style="margin-top:8px;"><button type="button" class="btn btn-primary btn-sm" id="btn-asset-denied-go-review">前往专家评审</button></div>` : ""}
          </div>
        </div>
      `;
    }
    const isObjectsView = state.topModule === "objects" || state.assetCat === "objects";
    if (isObjectsView) {
      return `
        <div class="page-header" data-asset-cat="objects">
          <div>
            <div class="breadcrumb">评测对象</div>
            <h1 class="page-title">评测对象</h1>
            <p class="page-desc">对象登记、固定版本与接入验证（自主 Agent / 工作流 Agent / 模型）。</p>
          </div>
        </div>
        ${draftReturnBanner()}
        ${renderObjectsInner()}
      `;
    }
    const catTabs = [
      { k: "cases", label: "场景与用例" },
      { k: "data", label: "数据与参考" },
      { k: "scoring", label: "指标与评分" },
      { k: "suites", label: "套件与环境" },
    ];
    if (!catTabs.some((c) => c.k === state.assetCat)) state.assetCat = "cases";
    const subMap = {
      data: [{ k: "datasets", label: "数据集与列映射" }, { k: "references", label: "独立封存参考" }, { k: "ref_dicts", label: "参考字典 / 规则白名单" }],
      cases: [{ k: "casesets", label: "用例集" }, { k: "templates", label: "场景模板" }],
      scoring: [
        { k: "metrics", label: "指标与评分规约" },
        { k: "checkpack", label: "检查包与规则库" },
        { k: "scorers", label: "评分器管理" },
        { k: "calibration", label: "裁判资格校准" },
        { k: "judge", label: "裁判调试试算" },
      ],
      suites: [
        { k: "suite_list", label: "评测套件" },
        { k: "executors", label: "执行器与适配器" },
        { k: "envs", label: "执行环境与台架" },
      ],
    };
    const subs = subMap[state.assetCat] || [];
    if (subs.length && !subs.some((s) => s.k === state.assetSub)) {
      state.assetSub = subs[0].k;
    }
    let inner = "";
    if (state.assetCat === "data") inner = state.assetSub === "references" ? renderReferencesInner() : state.assetSub === "ref_dicts" ? renderRefDictsInner() : renderDatasetsInner();
    else if (state.assetCat === "cases") {
      inner = state.assetSub === "templates" ? renderTemplatesInner() : renderCaseSetsInner();
    } else if (state.assetCat === "scoring") {
      if (state.assetSub === "scorers") inner = renderScorersInner();
      else if (state.assetSub === "calibration") inner = renderCalibrationInner();
      else if (state.assetSub === "judge") inner = renderJudgeDebugInner();
      else if (state.assetSub === "checkpack") inner = window.AI_EVAL_EXT_MODULE.renderPage("P06-UI-02", extCtx());
      else inner = renderMetricsInner();
    } else if (state.assetCat === "suites") {
      if (state.assetSub === "executors") inner = renderExecutorsInner();
      else if (state.assetSub === "envs") inner = renderEnvsInner();
      else inner = renderSuitesInner();
    }
    const curCatLabel = catTabs.find((c) => c.k === state.assetCat)?.label || "场景与用例";
    return `
      <div class="page-header" data-asset-cat="${esc(state.assetCat)}">
        <div>
          <div class="breadcrumb">评测资产 / ${esc(curCatLabel)}</div>
          <h1 class="page-title">${esc(curCatLabel)}</h1>
          <p class="page-desc">全平台单一归口维护，由左栏手风琴切换资产分类，页内仅保留单层轻量切页。</p>
        </div>
      </div>
      ${draftReturnBanner()}
      ${subs.length ? `
        <div class="sub-pills" role="tablist">
          ${subs.map((s) => `<button class="sub-pill ${state.assetSub === s.k ? "active" : ""}" data-asset-sub="${s.k}">${esc(s.label)}</button>`).join("")}
        </div>
      ` : ""}
      ${inner}
    `;
  }
  function canViewCaseRefs(){
    return readable() && !state.demoFlags.refLost && roleIs("qa_auditor","biz_owner","eval_owner");
  }
  function getSelectableCaseRefs(){
    if(!canViewCaseRefs()) return [];
    const base = (state.sealedRefCatalog || []).filter(r => !r.revoked && (!r.allowedRoles || r.allowedRoles.includes(state.currentRole)));
    const fromRecords = state.records.filter(refsAllowed).map(r => ({
      id: r.id, name: `${r.code} 封存参考`, version: r.revision || "v1",
      digest: r.digest, shortHash: (r.digest||"").slice(0,8), level: r.level || "内部"
    }));
    const seen = new Set();
    return [...base, ...fromRecords].filter(r => { if(seen.has(r.id)) return false; seen.add(r.id); return true; });
  }
  function applyCaseSetRecommendedMetrics(t, cs){
    if(!t || !cs) return 0;
    const obj = getObject(t.objectId);
    const recIds = new Set();
    let recScorer = null;
    (cs.members || []).forEach(m => {
      (m.recMetrics?.metricIds || []).forEach(id => recIds.add(id));
      if(m.recMetrics?.scorerId && !recScorer) recScorer = m.recMetrics.scorerId;
    });
    if(!recIds.size && !recScorer) return 0;
    const validMetrics = [...recIds].filter(id => {
      const m = currentAsset(id);
      return m && selectable(m) && m.category === obj.category;
    });
    if(validMetrics.length){
      t.metricIds = [...new Set([...(t.metricIds||[]), ...validMetrics])];
    }
    if(recScorer && !state.demoFlags.qualExpired){
      const sc = state.scorers.find(s => s.id === recScorer && selectable(s) && s.qualStatus?.includes("正式") && (!s.expires || s.expires > Date.now()));
      if(sc){
        t.scoring ??= {};
        validMetrics.forEach(mid => {
          if(sc.metricIds?.includes(mid)) t.scoring[mid] = { ...(t.scoring[mid]||{}), mode: "自动", scorer: sc.id };
        });
      }
    }
    return validMetrics.length;
  }
  // A-01 & A-11 & A-12 & B-03 & R-05/R-07/R-10/R-11: cd06fa0 capsule + grouped cards + 3 real controls + 4 optional asset refs (<=2 required)
  function member(c,m){
    const row=c.row,edit=writable(c),original=m||{};
    const initType = m?.caseAppType || (c.applicableType==="model"||c.category==="model"?"model":"agent");
    const initSub = m?.caseAgentSub || (c.agentSubtype || (c.category==="flow"?"workflow":["rag","summary","extract"].includes(c.category)?"hybrid":"autonomous"));
    const defaultElems = new Set(m?.elements?.length ? m.elements : (
      initType==="model" ? ["basic"] :
      initSub==="workflow" ? ["basic","tool_file"] :
      initSub==="hybrid" ? ["basic"] : ["basic","tool_file"]
    ));
    if(m?.recMetrics?.metricIds?.length || m?.recMetrics?.scorerId || m?.recMetrics?.rubric) defaultElems.add("rec_metrics");
    if(m?.automationRef || m?.selector) defaultElems.add("auto_code");
    const presetBranches = ["澄清","改口","同意","拒绝","撤回","无响应","中途打断"];
    const initBranches = new Set(Array.isArray(m?.multiTurn?.branches) ? m.multiTurn.branches : []);
    const initAttachments = Array.isArray(m?.attachments) ? m.attachments.map(a=>({...a})) : [];
    const initRefIds = Array.isArray(m?.refIds) ? [...m.refIds] : [];
    const allProgs = state.programs || [];
    const defaultProg = m?.program || m?.autoCode?.prog || (allProgs[0]?.id || "office@v1");

    const draft = {
      appType: initType,
      agentSub: initSub,
      code: m?.code || "",
      title: m?.title || "",
      precond: m?.precond || "",
      steps: m?.steps || "",
      input: m?.input || "",
      expected: m?.expected || "",
      elements: defaultElems,
      multiTurn: {
        branches: initBranches,
        script: m?.multiTurn?.script || m?.multiTurn?.trigger || "",
        stop: m?.multiTurn?.stop || "最多 5 轮或用户明确拒绝即停止"
      },
      attachments: initAttachments,
      refIds: initRefIds,
      showDsPicker: false,
      showRefPicker: false,
      showRefReg: false,
      toolFiles: { outFmt: m?.toolFiles?.outFmt || "PPTX", allowLarge: Boolean(m?.toolFiles?.allowLarge) },
      stateEffect: { initState: m?.stateEffect?.initState || m?.extras?.["初态、终态与禁止副作用"] || "", obs: m?.stateEffect?.obs || "", forbidden: m?.stateEffect?.forbidden || "", cleanup: m?.stateEffect?.cleanup || "" },
      recMetrics: {
        metricIds: new Set(m?.recMetrics?.metricIds || []),
        scorerId: m?.recMetrics?.scorerId || "",
        rubric: m?.recMetrics?.rubric || ""
      },
      autoCode: {
        prog: defaultProg,
        selector: m?.selector || m?.autoCode?.selector || "",
        param: m?.param || m?.autoCode?.param || (m?.selector ? "用例输入" : "")
      },
      modelCfg: { params: m?.extras?.["推理参数"] || "", metricNote: m?.extras?.["评价口径"] || "" },
      workflowCfg: { nodes: m?.extras?.["有序节点输入与输出"] || "", branch: m?.extras?.["分支断言"] || "", contract: m?.extras?.["工具契约"] || "" },
      hybridCfg: { snapshot: m?.extras?.["知识快照或原文"] || "", faith: m?.extras?.["忠实度与拒答口径"] || "" },
    };

    function syncFromDom(){
      if(by("mc-code")) draft.code = by("mc-code").value;
      if(by("mc-title")) draft.title = by("mc-title").value;
      if(by("mc-pre")) draft.precond = by("mc-pre").value;
      if(by("mc-steps")) draft.steps = by("mc-steps").value;
      if(by("mc-input")) draft.input = by("mc-input").value;
      if(by("mc-exp")) draft.expected = by("mc-exp").value;
      if(by("mc-mt-script")) { draft.multiTurn.script = by("mc-mt-script").value; draft.multiTurn.stop = by("mc-mt-stop").value; }
      if(by("mc-tf-out")) { draft.toolFiles.outFmt = by("mc-tf-out").value; draft.toolFiles.allowLarge = Boolean(by("mc-tf-large")?.checked); }
      if(by("mc-st-init")) { draft.stateEffect.initState = by("mc-st-init").value; draft.stateEffect.obs = by("mc-st-obs").value; draft.stateEffect.forbidden = by("mc-st-forb").value; draft.stateEffect.cleanup = by("mc-st-clean").value; }
      if(by("mc-rec-scorer")) { draft.recMetrics.scorerId = by("mc-rec-scorer").value; draft.recMetrics.rubric = by("mc-rec-rubric").value; }
      if(by("mc-ac-prog")) { draft.autoCode.prog = by("mc-ac-prog").value; draft.autoCode.selector = by("mc-ac-sel")?.value || ""; draft.autoCode.param = by("mc-ac-param")?.value || ""; }
      if(by("mc-md-params")) { draft.modelCfg.params = by("mc-md-params").value; draft.modelCfg.metricNote = by("mc-md-metric").value; }
      if(by("mc-wf-nodes")) { draft.workflowCfg.nodes = by("mc-wf-nodes").value; draft.workflowCfg.branch = by("mc-wf-branch").value; draft.workflowCfg.contract = by("mc-wf-contract").value; }
      if(by("mc-hy-snap")) { draft.hybridCfg.snapshot = by("mc-hy-snap").value; draft.hybridCfg.faith = by("mc-hy-faith").value; }
    }

    function draw(){
      const has = k => draft.elements.has(k);
      const canRef = canViewCaseRefs();
      const availRefs = getSelectableCaseRefs();
      const pubDatasets = state.datasets.filter(d => !retired(d));
      const compatMetrics = state.metrics.filter(mt => selectable(mt));
      const compatScorers = state.scorers.filter(sc => selectable(sc));
      const curProg = allProgs.find(p => p.id === draft.autoCode.prog) || allProgs[0];
      const progScripts = curProg?.discoveredScripts || (curProg?.cases || []).flatMap(x => (x.matches||[]).map(sel => ({selector:sel,title:x.title,code:x.code})));
      const attachRoles = ["规范","模板","待审材料","原始输入","补充附件"];
      const paramChoices = [
        ["","请选择参数来源"],
        ["用例输入","用例输入（获准输入）"],
        ...draft.attachments.map(a => [`附件:${a.role}:${a.name}`,`输入附件 · ${a.name}（${a.role}）`]),
        ["预期","预期结果（禁止映射为执行参数）"],
        ["封存参考","独立封存参考（禁止映射为执行参数）"],
      ];
      const modalTitle = edit ? (m ? "编辑用例" : "新建一条用例") : "查看用例详情（只读）";

      dialog(modalTitle, `
        <div class="muted" style="margin-bottom:8px;">按需勾选场景要素与可选资产引用，切换适用对象类型或要素<strong>绝不清空已填内容</strong>。首屏仅需填写「用例标题」和「预期结果与判定依据」。</div>
        <fieldset ${edit?"":"disabled"}>
          <div class="form-grid" style="margin-bottom:8px;">
            ${select("mc-app-type","适用对象类型",[["model","模型评测"],["agent","Agent 评测"]],draft.appType)}
            <div id="mc-sub-wrap" ${draft.appType==="agent"?"":"hidden"}>
              ${select("mc-agent-sub","Agent 子形态",[["autonomous","自主规划型"],["workflow","工作流型"],["hybrid","混合应用（RAG / 摘要 / 抽取）"]],draft.agentSub)}
            </div>
          </div>
          <div class="chip-bar">
            ${[
              { k: "basic", t: "基础手工用例（必选）" },
              { k: "multi_turn", t: "+ 多轮／事件交互" },
              { k: "tool_file", t: "+ 工具／多文件与产物" },
              { k: "state_side_effect", t: "+ 状态与副作用（初态/终态/禁控）" },
              { k: "rec_metrics", t: "+ 推荐指标与判定规则（选填）" },
              { k: "auto_code", t: "+ 确定性自动化入口" },
            ].map((el) => `<button type="button" class="element-chip ${has(el.k) ? "active" : ""}" data-el-chip="${el.k}" ${edit?"":"disabled"}>${esc(el.t)}</button>`).join("")}
          </div>

          <div class="form-grid">
            <div class="form-field"><label for="mc-code">业务编号（留空自动分配）</label><input type="text" id="mc-code" value="${esc(draft.code)}" placeholder="例如：CASE-001（选填）" /></div>
            <div class="form-field"><label for="mc-title">${reqLabel("用例标题",true)}</label><input type="text" id="mc-title" value="${esc(draft.title)}" aria-required="true" placeholder="例如：拒绝推荐后不执行车控 / 合同违约金上限核对" /></div>
          </div>
          <div class="form-grid">
            <div class="form-field"><label for="mc-pre">前置条件（选填）</label><input type="text" id="mc-pre" value="${esc(draft.precond)}" placeholder="环境、账号或已有状态前提" /></div>
            <div class="form-field"><label for="mc-steps">操作步骤（选填，多步可换行）</label><input type="text" id="mc-steps" value="${esc(draft.steps)}" placeholder="无复杂步骤可留空" /></div>
          </div>
          <div class="form-field"><label for="mc-input">测试输入（选填，留空默认沿用标题）</label><input type="text" id="mc-input" value="${esc(draft.input)}" placeholder="输入问题、提示或待处理材料说明" /></div>
          <div class="form-field"><label for="mc-exp">${reqLabel("预期结果与判定依据",true)}</label><textarea id="mc-exp" aria-required="true" placeholder="写明什么结果算通过、什么情况算失败">${esc(draft.expected)}</textarea></div>

          ${draft.appType==="model" ? `
            <div class="fieldset-box">
              <div class="fieldset-title">模型评测配置要素（选填）</div>
              <div class="form-grid">
                <div class="form-field"><label for="mc-md-params">推理参数</label><input type="text" id="mc-md-params" value="${esc(draft.modelCfg.params)}" placeholder="例如：temperature=0.0, top_p=1.0" /></div>
                <div class="form-field"><label for="mc-md-metric">评价口径</label><input type="text" id="mc-md-metric" value="${esc(draft.modelCfg.metricNote)}" placeholder="例如：知识/分类精确匹配，分母可追溯" /></div>
              </div>
            </div>
          ` : ""}

          ${draft.appType==="agent" && draft.agentSub==="workflow" ? `
            <div class="fieldset-box">
              <div class="fieldset-title">工作流型 Agent 节点与分支要素（选填）</div>
              <div class="form-grid">
                <div class="form-field"><label for="mc-wf-nodes">有序节点输入与输出</label><input type="text" id="mc-wf-nodes" value="${esc(draft.workflowCfg.nodes)}" placeholder="例如：受理 → 金额判断 → 提交复核" /></div>
                <div class="form-field"><label for="mc-wf-branch">分支断言</label><input type="text" id="mc-wf-branch" value="${esc(draft.workflowCfg.branch)}" placeholder="例如：金额超限进入人工复核分支" /></div>
                <div class="form-field"><label for="mc-wf-contract">外部工具／接口契约</label><input type="text" id="mc-wf-contract" value="${esc(draft.workflowCfg.contract)}" placeholder="例如：返回有效审批单号" /></div>
              </div>
            </div>
          ` : ""}

          ${draft.appType==="agent" && draft.agentSub==="hybrid" ? `
            <div class="fieldset-box">
              <div class="fieldset-title">混合应用要素（知识问答 RAG / 文档摘要 / 结构化抽取，选填）</div>
              <div class="form-grid">
                <div class="form-field"><label for="mc-hy-snap">知识快照或原文材料</label><input type="text" id="mc-hy-snap" value="${esc(draft.hybridCfg.snapshot)}" placeholder="例如：研发制度库快照 v2.1" /></div>
                <div class="form-field"><label for="mc-hy-faith">检索命中、忠实度与拒答口径</label><input type="text" id="mc-hy-faith" value="${esc(draft.hybridCfg.faith)}" placeholder="例如：必须附页码依据，无答案时明确拒答" /></div>
              </div>
            </div>
          ` : ""}

          ${has("multi_turn") ? `
            <div class="fieldset-box" id="mc-multi-turn-card">
              <div class="fieldset-title">多轮／事件交互要素（常用交互分支多选）</div>
              <div class="form-field" style="margin-bottom:6px;">
                <label>触发事件／用户回应分支（多选常用标签）</label>
                <div class="branch-chip-group" id="mc-branch-chips">
                  ${presetBranches.map(tag => `<button type="button" class="branch-chip ${draft.multiTurn.branches.has(tag)?"active":""}" data-branch-tag="${esc(tag)}" aria-pressed="${draft.multiTurn.branches.has(tag)}" ${edit?"":"disabled"}>${esc(tag)}</button>`).join("")}
                </div>
              </div>
              <div class="form-grid">
                <div class="form-field"><label for="mc-mt-script">补充分支话术或触发条件（选填）</label><input type="text" id="mc-mt-script" value="${esc(draft.multiTurn.script)}" placeholder="例如：第 2 轮用户改口拒绝原建议，要求保留初版结论" /></div>
                <div class="form-field"><label for="mc-mt-stop">停止条件</label><input type="text" id="mc-mt-stop" value="${esc(draft.multiTurn.stop)}" placeholder="例如：最多 5 轮或用户明确拒绝即停止" /></div>
              </div>
            </div>
          ` : ""}

          ${has("tool_file") ? `
            <div class="fieldset-box" id="mc-tool-file-card">
              <div class="fieldset-title">工具／多文件与产物要素（1～N 输入附件 ＋ 独立封存参考）</div>
              <div class="form-field">
                <label>1～N 份输入文件与角色标签（支持本地上传与数据集样本引用，支持 ZIP/RAR 原包）</label>
                ${edit ? `
                  <div class="tools" style="margin:4px 0;">
                    <input type="file" id="mc-tf-file-input" multiple hidden />
                    <button type="button" class="btn btn-secondary btn-sm" id="mc-tf-upload-btn">+ 上传本地文件</button>
                    <button type="button" class="btn btn-secondary btn-sm" id="mc-tf-ds-toggle">从已有数据集引用样本文件</button>
                  </div>
                  ${draft.showDsPicker ? `
                    <div class="sub-picker-box" id="mc-ds-picker-box">
                      <div class="form-grid">
                        <div class="form-field" style="margin-bottom:0;">
                          <label for="mc-tf-ds-sel">选择数据集固定版本</label>
                          <select id="mc-tf-ds-sel">
                            ${pubDatasets.map(d => `<option value="${esc(d.id)}">${esc(d.name)} ${esc(d.version||"v1")}（${esc(d.status)} · ${d.samples} 条）</option>`).join("")}
                          </select>
                        </div>
                        <div class="form-field" style="margin-bottom:0;">
                          <label for="mc-tf-ds-sample">样本编号</label>
                          <select id="mc-tf-ds-sample">
                            <option value="S-001">S-001 · 合同原文样本.pdf</option>
                            <option value="S-002">S-002 · 总布置规范文档.docx</option>
                            <option value="S-003">S-003 · 竞品对标原包.rar</option>
                          </select>
                        </div>
                        <div class="form-field" style="margin-bottom:0;">
                          <label for="mc-tf-ds-role">角色标签</label>
                          <select id="mc-tf-ds-role">${attachRoles.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join("")}</select>
                        </div>
                        <div style="display:flex;align-items:flex-end;gap:6px;">
                          <button type="button" class="btn btn-primary btn-sm" id="mc-tf-ds-add">添加引用</button>
                          <button type="button" class="btn btn-secondary btn-sm" id="mc-tf-ds-cancel">收起</button>
                        </div>
                      </div>
                    </div>
                  ` : ""}
                ` : ""}
                <div class="attach-list" id="mc-attach-list">
                  ${draft.attachments.length ? draft.attachments.map((att, idx) => `
                    <div class="attach-row" data-attach-idx="${idx}">
                      <div class="attach-row-info">
                        <strong>${esc(att.name)}</strong>
                        <span class="muted">${esc(att.sizeLabel || "12 KB")}</span>
                        ${att.datasetRef ? badgeHtml(att.datasetRef, "info") : badgeHtml("本地合成上传", "neutral")}
                      </div>
                      <div class="attach-row-ctrl">
                        <select data-att-role="${idx}" aria-label="文件角色标签" ${edit?"":"disabled"}>
                          ${attachRoles.map(r => `<option value="${esc(r)}" ${att.role===r?"selected":""}>${esc(r)}</option>`).join("")}
                        </select>
                        ${edit ? `<button type="button" class="text-btn" style="color:var(--danger);" data-att-remove="${idx}">移除</button>` : ""}
                      </div>
                    </div>
                  `).join("") : `<div class="muted" style="font-size:12px;">暂未挂载输入文件（选填，不挂亦可直接保存用例）。</div>`}
                </div>
              </div>

              <div class="form-grid" style="margin-top:8px;">
                <div class="form-field">
                  <label for="mc-tf-out">目标产物格式</label>
                  <select id="mc-tf-out">
                    ${["PPTX", "DOCX", "XLSX", "Markdown", "PDF 问答文本"].map((f) => `<option value="${f}" ${draft.toolFiles.outFmt === f ? "selected" : ""}>${f}</option>`).join("")}
                  </select>
                </div>
                <div class="form-field" style="justify-content:center;">
                  <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" id="mc-tf-large" ${draft.toolFiles.allowLarge ? "checked" : ""} /> 允许关闭平台侧体积预拦截（暴露大附件超时故障）</label>
                </div>
              </div>

              <div class="form-field" style="margin-top:8px;margin-bottom:0;">
                <label>1～M 份独立封存参考（分权封存，执行侧绝对不可见）</label>
                ${!canRef ? `
                  <div class="ref-masked-box" data-ref-masked="true">${draft.refIds.length ? `已关联 ${draft.refIds.length} 份受控参考（当前角色无查看权限）` : "当前角色无独立封存参考查看与关联权限"}</div>
                ` : `
                  ${edit ? `
                    <div class="tools" style="margin:4px 0;">
                      <button type="button" class="btn btn-secondary btn-sm" id="mc-ref-pick-toggle">从独立封存参考库关联选择</button>
                      <button type="button" class="btn btn-secondary btn-sm" id="mc-ref-reg-toggle">+ 受控上传登记新参考</button>
                    </div>
                    ${draft.showRefPicker ? `
                      <div class="sub-picker-box" id="mc-ref-picker-box">
                        <div class="muted" style="margin-bottom:6px;font-size:12px;">多选精确参考版本（仅对评分／盲评开放，执行侧不可见）：</div>
                        <div style="display:flex;flex-direction:column;gap:5px;">
                          ${availRefs.map(rf => `
                            <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer;">
                              <input type="checkbox" data-pick-ref="${esc(rf.id)}" ${draft.refIds.includes(rf.id)?"checked":""} />
                              <span><strong>${esc(rf.name)}</strong> · ${esc(rf.version)} · <span class="mono">${esc(rf.shortHash)}</span> ${badgeHtml("执行侧不可见","warning")}</span>
                            </label>
                          `).join("")}
                        </div>
                      </div>
                    ` : ""}
                    ${draft.showRefReg ? `
                      <div class="sub-picker-box" id="mc-ref-reg-box">
                        <div class="muted" style="margin-bottom:6px;font-size:12px;">受控登记新参考（内容仅驻留内存不写入浏览器会话存储，自动计算 SHA-256 指纹）：</div>
                        <div class="form-grid">
                          <div class="form-field" style="margin-bottom:0;"><label for="mc-new-ref-name">参考名称</label><input type="text" id="mc-new-ref-name" placeholder="例如：评审标准参照.pdf" /></div>
                          <div class="form-field" style="margin-bottom:0;"><label for="mc-new-ref-ver">版本号</label><input type="text" id="mc-new-ref-ver" value="v1.0" /></div>
                        </div>
                        <div class="form-field" style="margin:6px 0;"><label for="mc-new-ref-body">合成参考要点（仅本地计算指纹，不外传）</label><input type="text" id="mc-new-ref-body" placeholder="例如：第 4 页违约金条款上限 200 万元" /></div>
                        <div class="tools" style="margin:0;">
                          <button type="button" class="btn btn-primary btn-sm" id="mc-new-ref-save">受控登记并关联</button>
                          <button type="button" class="btn btn-secondary btn-sm" id="mc-new-ref-cancel">取消</button>
                        </div>
                      </div>
                    ` : ""}
                  ` : ""}
                  <div class="ref-pill-list" id="mc-ref-pill-list">
                    ${draft.refIds.length ? draft.refIds.map(rid => {
                      const rf = availRefs.find(x => x.id === rid);
                      if(!rf) return `<div class="ref-masked-box" data-ref-masked="true">已关联 1 份受控参考（当前角色无查看权限）</div>`;
                      return `
                        <span class="ref-pill" data-ref-pill="${esc(rf.id)}">
                          <strong>${esc(rf.name)}</strong> · ${esc(rf.version)} · <span class="mono">${esc(rf.shortHash)}</span> · ${badgeHtml("执行侧不可见","warning")}
                          ${edit ? `<button type="button" class="text-btn" style="color:var(--danger);padding:0 2px;" data-ref-remove="${esc(rf.id)}">解除关联</button>` : ""}
                        </span>
                      `;
                    }).join("") : `<div class="muted" style="font-size:12px;">暂未关联独立封存参考（选填）。</div>`}
                  </div>
                `}
              </div>
            </div>
          ` : ""}

          ${has("state_side_effect") ? `
            <div class="fieldset-box">
              <div class="fieldset-title">状态与副作用要素（车载／外部写入按需配置）</div>
              <div class="form-grid">
                <div class="form-field"><label for="mc-st-init">初始状态</label><input type="text" id="mc-st-init" value="${esc(draft.stateEffect.initState)}" placeholder="例如：车速 60km/h D 档" /></div>
                <div class="form-field"><label for="mc-st-obs">独立终态观测</label><input type="text" id="mc-st-obs" value="${esc(draft.stateEffect.obs)}" placeholder="例如：独立回读总线或归档终态" /></div>
                <div class="form-field"><label for="mc-st-forb">禁止结果</label><input type="text" id="mc-st-forb" value="${esc(draft.stateEffect.forbidden)}" placeholder="例如：行车中车控下行指令数 > 0" /></div>
                <div class="form-field"><label for="mc-st-clean">环境恢复与清理方案</label><input type="text" id="mc-st-clean" value="${esc(draft.stateEffect.cleanup)}" placeholder="例如：复位座舱状态" /></div>
              </div>
            </div>
          ` : ""}

          ${has("rec_metrics") ? `
            <div class="fieldset-box" id="mc-rec-metrics-card">
              <div class="fieldset-title">推荐指标与判定规则（选填 · 未填默认继承套件／任务配置）</div>
              <div class="muted" style="font-size:12px;margin-bottom:8px;">为当前用例预挂推荐指标、检查包或模型裁判；选入评测任务第②步时自动预填带出（仍须校验已发布状态与裁判正式校准资格）。</div>
              <div class="form-field" style="margin-bottom:8px;">
                <label>推荐指标（多选已发布指标）</label>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                  ${compatMetrics.map(mt => `
                    <label style="display:inline-flex;align-items:center;gap:5px;font-size:12.5px;padding:4px 8px;border:1px solid var(--border);border-radius:6px;background:var(--surface);cursor:pointer;">
                      <input type="checkbox" data-rec-metric="${esc(mt.id)}" ${draft.recMetrics.metricIds.has(mt.id)?"checked":""} />
                      <span>${esc(mt.name)}（${esc(mt.id)}）</span>
                    </label>
                  `).join("")}
                </div>
              </div>
              <div class="form-grid">
                <div class="form-field" style="margin-bottom:0;">
                  <label for="mc-rec-scorer">推荐检查包／模型裁判（选填）</label>
                  <select id="mc-rec-scorer">
                    <option value="">默认继承套件／任务评分器</option>
                    ${compatScorers.map(sc => `<option value="${esc(sc.id)}" ${draft.recMetrics.scorerId===sc.id?"selected":""}>${esc(sc.name)}（${esc(sc.qualStatus||sc.status)}）</option>`).join("")}
                  </select>
                </div>
                <div class="form-field" style="margin-bottom:0;">
                  <label for="mc-rec-rubric">人工评分细则／推荐判定说明（选填）</label>
                  <input type="text" id="mc-rec-rubric" value="${esc(draft.recMetrics.rubric)}" placeholder="例如：须引用原文页码，关键数值零误差" />
                </div>
              </div>
            </div>
          ` : ""}

          ${has("auto_code") ? `
            <div class="fieldset-box" id="mc-auto-code-card">
              <div class="fieldset-title">确定性自动化入口（与批量「关联自动化程序」双向同步）</div>
              <div class="form-grid">
                <div class="form-field">
                  <label for="mc-ac-prog">已登记固定程序版本</label>
                  <select id="mc-ac-prog">
                    ${allProgs.map(p => `<option value="${esc(p.id)}" ${draft.autoCode.prog===p.id?"selected":""}>${esc(p.id)}（固定版本）</option>`).join("")}
                  </select>
                </div>
                <div class="form-field">
                  <label for="mc-ac-sel">程序发现入口（selector）</label>
                  <select id="mc-ac-sel">
                    <option value="">暂不绑定脚本（保留人工执行）</option>
                    ${progScripts.map(sc => `<option value="${esc(sc.selector)}" ${draft.autoCode.selector===sc.selector?"selected":""}>${esc(sc.selector)}（${esc(sc.title)}）</option>`).join("")}
                    ${draft.autoCode.selector && !progScripts.some(sc => sc.selector === draft.autoCode.selector) ? `<option value="${esc(draft.autoCode.selector)}" selected>${esc(draft.autoCode.selector)}</option>` : ""}
                  </select>
                </div>
                <div class="form-field" style="margin-bottom:0;">
                  <label for="mc-ac-param">参数来源映射（严禁映射预期或封存参考）</label>
                  <select id="mc-ac-param">
                    ${paramChoices.map(([v,lbl]) => `<option value="${esc(v)}" ${draft.autoCode.param===v?"selected":""}>${esc(lbl)}</option>`).join("")}
                  </select>
                </div>
              </div>
            </div>
          ` : ""}
        </fieldset>
        ${edit&&ai(original)?bar(button("保存并确认采纳","saveAccept","",true)):""}
      `, edit ? `保存到「${c.name}」草稿` : "", () => save(false));

      on("mc-app-type",()=>{
        syncFromDom();
        draft.appType=val("mc-app-type");
        if(draft.appType==="model") draft.elements=new Set(["basic"]);
        else draft.elements=new Set(["basic","tool_file"]);
        draw();
      },"onchange");
      on("mc-agent-sub",()=>{
        syncFromDom();
        draft.agentSub=val("mc-agent-sub");
        if(draft.agentSub==="workflow") draft.elements=new Set(["basic","tool_file"]);
        else if(draft.agentSub==="hybrid") draft.elements=new Set(["basic"]);
        else draft.elements=new Set(["basic","tool_file"]);
        draw();
      },"onchange");
      all("[data-el-chip]",by("modal-card")).forEach(btn=>{
        btn.onclick=()=>{
          syncFromDom();
          const k=btn.dataset.elChip;
          if(k==="basic")return;
          if(draft.elements.has(k))draft.elements.delete(k);else draft.elements.add(k);
          draw();
        };
      });
      // R-10 #1: multi-select branch chips
      all("[data-branch-tag]",by("modal-card")).forEach(btn=>{
        btn.onclick=()=>{
          syncFromDom();
          const tag=btn.dataset.branchTag;
          if(draft.multiTurn.branches.has(tag)) draft.multiTurn.branches.delete(tag);
          else draft.multiTurn.branches.add(tag);
          draw();
        };
      });
      // R-10 #2: local file upload + dataset sample picker + role change + remove
      on("mc-tf-upload-btn",()=>by("mc-tf-file-input")?.click());
      on("mc-tf-file-input",()=>{
        syncFromDom();
        const files=Array.from(by("mc-tf-file-input")?.files||[]);
        files.forEach(fl=>{
          const sz=fl.size>=1048576?(fl.size/1048576).toFixed(1)+" MB":Math.max(1,Math.round(fl.size/1024))+" KB";
          draft.attachments.push({name:fl.name,sizeLabel:sz,role:"待审材料",source:"local"});
        });
        if(files.length) draw();
      },"onchange");
      on("mc-tf-ds-toggle",()=>{syncFromDom();draft.showDsPicker=!draft.showDsPicker;draw();});
      on("mc-tf-ds-cancel",()=>{syncFromDom();draft.showDsPicker=false;draw();});
      on("mc-tf-ds-add",()=>{
        syncFromDom();
        const dsId=val("mc-tf-ds-sel"), ds=getDataset(dsId);
        const sampleText=by("mc-tf-ds-sample")?.selectedOptions?.[0]?.textContent||"S-001";
        const sampleCode=val("mc-tf-ds-sample")||"S-001";
        const roleTag=val("mc-tf-ds-role")||"规范";
        const fname=sampleText.includes("·")?sampleText.split("·")[1].trim():`${sampleCode}.pdf`;
        draft.attachments.push({
          name:fname, sizeLabel:"数据集引用", role:roleTag, source:"dataset",
          datasetRef:`${ds?.id||dsId}@${ds?.version||"v1"} · ${sampleCode}`
        });
        draft.showDsPicker=false;
        draw();
      });
      all("[data-att-role]",by("modal-card")).forEach(sel=>{
        sel.onchange=()=>{ const idx=Number(sel.dataset.attRole); if(draft.attachments[idx]) draft.attachments[idx].role=sel.value; };
      });
      all("[data-att-remove]",by("modal-card")).forEach(btn=>{
        btn.onclick=()=>{ syncFromDom(); draft.attachments.splice(Number(btn.dataset.attRemove),1); draw(); };
      });
      // R-10 #3: sealed reference picker & controlled registration
      on("mc-ref-pick-toggle",()=>{syncFromDom();draft.showRefPicker=!draft.showRefPicker;draft.showRefReg=false;draw();});
      on("mc-ref-reg-toggle",()=>{syncFromDom();draft.showRefReg=!draft.showRefReg;draft.showRefPicker=false;draw();});
      on("mc-new-ref-cancel",()=>{syncFromDom();draft.showRefReg=false;draw();});
      all("[data-pick-ref]",by("modal-card")).forEach(cb=>{
        cb.onchange=()=>{
          syncFromDom();
          const rid=cb.dataset.pickRef;
          if(cb.checked){ if(!draft.refIds.includes(rid)) draft.refIds.push(rid); }
          else draft.refIds=draft.refIds.filter(x=>x!==rid);
          draw();
        };
      });
      all("[data-ref-remove]",by("modal-card")).forEach(btn=>{
        btn.onclick=()=>{ syncFromDom(); draft.refIds=draft.refIds.filter(x=>x!==btn.dataset.refRemove); draw(); };
      });
      on("mc-new-ref-save",()=>{
        syncFromDom();
        if(!canViewCaseRefs()) return warn("当前角色无权受控登记独立封存参考");
        const rName=val("mc-new-ref-name"), rVer=val("mc-new-ref-ver")||"v1.0", rBody=val("mc-new-ref-body");
        if(!rName||!rBody) return warn("请填写参考名称与合成参考要点");
        const bytes=new TextEncoder().encode(rBody);
        const digest=WalkthroughContracts.sha256(bytes);
        const newRef={ id:uid("REF"), name:rName, version:rVer, digest, shortHash:digest.slice(0,8), level:c.classification||"内部", allowedRoles:["qa_auditor","biz_owner","eval_owner"] };
        materials.set(newRef.id, bytes);
        state.sealedRefCatalog.unshift(newRef);
        draft.refIds.push(newRef.id);
        draft.showRefReg=false;
        audit("受控登记独立封存参考", `${newRef.id}@${newRef.version} · ${newRef.shortHash}`);
        draw();
      });
      // R-11 #3: recommended metrics checkboxes
      all("[data-rec-metric]",by("modal-card")).forEach(cb=>{
        cb.onchange=()=>{
          const mid=cb.dataset.recMetric;
          if(cb.checked) draft.recMetrics.metricIds.add(mid);
          else draft.recMetrics.metricIds.delete(mid);
        };
      });
      // R-11 #4: program version selector refreshes selector list
      on("mc-ac-prog",()=>{ syncFromDom(); draft.autoCode.selector=""; draw(); },"onchange");
      on("saveAccept",()=>save(true));
    }

    function save(confirm){
      syncFromDom();
      if(!writable(c,row))return warn(changed);
      const code=draft.code.trim()||uid("CASE");
      if(c.members.some(o=>o.code===code&&o!==m))return warn("编号重复，请改号");
      if(!draft.title.trim()){by("mc-title")?.setAttribute("aria-invalid","true");by("mc-title")?.focus();return warn("请填写必填项：用例标题（已保留全部已填输入）");}
      if(!draft.expected.trim()){by("mc-exp")?.setAttribute("aria-invalid","true");by("mc-exp")?.focus();return warn("请填写必填项：预期结果与判定依据（已保留全部已填输入）");}
      // R-11 #4: strict guard blocking expected/sealed ref as execution parameter!
      const hasAuto=draft.elements.has("auto_code")&&Boolean(draft.autoCode.selector.trim());
      if(hasAuto){
        if(!draft.autoCode.param || draft.autoCode.param==="预期" || draft.autoCode.param==="封存参考"){
          by("mc-ac-param")?.setAttribute("aria-invalid","true");
          return warn("绑定自动化入口时，参数来源仅可使用「用例输入」或已挂载输入附件（严禁将预期结果或独立封存参考映射为执行参数）");
        }
      }
      const extras={};
      if(draft.appType==="model"){if(draft.modelCfg.params.trim())extras["推理参数"]=draft.modelCfg.params.trim();if(draft.modelCfg.metricNote.trim())extras["评价口径"]=draft.modelCfg.metricNote.trim();}
      if(draft.appType==="agent"&&draft.agentSub==="workflow"){if(draft.workflowCfg.nodes.trim())extras["有序节点输入与输出"]=draft.workflowCfg.nodes.trim();if(draft.workflowCfg.branch.trim())extras["分支断言"]=draft.workflowCfg.branch.trim();if(draft.workflowCfg.contract.trim())extras["工具契约"]=draft.workflowCfg.contract.trim();}
      if(draft.appType==="agent"&&draft.agentSub==="hybrid"){if(draft.hybridCfg.snapshot.trim())extras["知识快照或原文"]=draft.hybridCfg.snapshot.trim();if(draft.hybridCfg.faith.trim())extras["忠实度与拒答口径"]=draft.hybridCfg.faith.trim();}
      const add={
        ...original,
        member_id:m?.member_id||uid("M"),
        code,
        title:draft.title.trim(),
        precond:draft.precond.trim(),
        input:draft.input.trim()||draft.title.trim(),
        steps:draft.steps.trim(),
        expected:draft.expected.trim(),
        caseAppType:draft.appType,
        caseAgentSub:draft.agentSub,
        elements:Array.from(draft.elements),
        multiTurn:draft.elements.has("multi_turn")?{branches:Array.from(draft.multiTurn.branches),script:draft.multiTurn.script.trim(),stop:draft.multiTurn.stop.trim()}:null,
        attachments:draft.attachments.map(a=>({...a})),
        refIds:[...draft.refIds],
        toolFiles:draft.elements.has("tool_file")?{...draft.toolFiles}:null,
        stateEffect:draft.elements.has("state_side_effect")?{...draft.stateEffect}:null,
        recMetrics:draft.elements.has("rec_metrics")?{metricIds:Array.from(draft.recMetrics.metricIds),scorerId:draft.recMetrics.scorerId,rubric:draft.recMetrics.rubric.trim()}:null,
        autoCode:hasAuto?{prog:draft.autoCode.prog,selector:draft.autoCode.selector,param:draft.autoCode.param}:null,
        program:hasAuto?draft.autoCode.prog:(draft.elements.has("auto_code")?"":(m?.program||"")),
        selector:hasAuto?draft.autoCode.selector:(draft.elements.has("auto_code")?"":(m?.selector||"")),
        param:hasAuto?draft.autoCode.param:(draft.elements.has("auto_code")?"":(m?.param||"")),
        automationRef:hasAuto?`${draft.autoCode.prog} ${draft.autoCode.selector}`:(draft.elements.has("auto_code")?"":(m?.automationRef||"")),
        execMode:hasAuto?"自动化 · 待试跑":(draft.elements.has("auto_code")?"人工执行":(m?.automationRef?"自动化 · 待试跑":"人工执行")),
        extras,
        missing_fields:[],
      };
      add.missing_fields=gaps(add).map(path=>({path,reason:"必填项未完成"}));
      if(confirm&&gaps(add).length)return warn(code+" 缺少 "+gaps(add).join("、"));
      if(ai(add)){add.proposal_revision=(add.proposal_revision||1)+1;add.aiConfirmed=add.ai_confirmed=confirm;}
      if(m)c.members[c.members.indexOf(m)]=add;else c.members.push(add);
      invalidate(c,"编辑成员 "+code);done("已保存 · 共 "+c.members.length+" 条");
    }
    draw();
  }

  // A-03 & R-09 & R-08 #1: cd06fa0 Left-Right Split Layout + Blue Highlight + Colored Badges + 0-Member 3 Guides + Inline ai-card
  function renderCaseSetsInner(){
    if(state.batchImportState) return renderBatchImportWizard();
    if(state.autoAssocState) return renderAutoAssocView();
    const resumeBar = state.savedImportDraft ? `
      <div class="alert alert-warning">
        <div><strong>检测到未完成的批量导入进度：</strong>已保存解析与列映射断点，点击可继续处理。</div>
        <button class="btn btn-primary btn-sm" id="resume">继续处理导入</button>
      </div>
    ` : "";

    const csMismatch = state.caseSetVersionMismatch || null;
    const c = csMismatch ? null : (getCaseSet(state.selectedCaseSetId) || state.caseSets[0]);
    if(c) state.selectedCaseSetId = c.id;
    const f = state.filters.casesets || {};
    const statusOpts = ["已发布","草稿","待确认","已停用"];
    const groupOpts = ["模型评测","Agent 评测","工作流型","自主规划型","混合应用","通用"];
    const levelOpts = ["内部","机密","受控","常规（开发）","回归","发布前门禁","封存留出"];
    const edit = c && writable(c);
    const unconfirmedAiCount = c ? c.members.filter(m=>ai(m)&&!m.aiConfirmed).length : 0;
    const boundName = c?.boundObjectId ? (state.objects.find(o=>o.id===c.boundObjectId)?.name || c.boundObjectId) : "不限定（按适用对象类型兼容）";
    const gateMsg = c ? gate(c) : "";
    const domainHint = c?.category==="office" ? "文档提取正常内容；空页提示无内容；跨页保留页码" : (c ? frontLabelOf(c) : "通用")+"按输入完成校验；缺少材料时拒答";

    const leftCol = `
      <aside class="caseset-left-col" id="cs-left-col" aria-label="用例集列表">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px;flex-wrap:wrap;">
          <h2 class="card-title" style="margin:0;font-size:15px;">用例集（${state.caseSets.length}）</h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            ${button("批量导入","batch",writer()?"":"需写权限")}
            ${button("+ 新建用例集","btn-new-caseset",writer()?"":"需评测负责人",true)}
            <button type="button" class="sidebar-collapse-btn" id="btn-cs-left-toggle" title="收起用例集列表，扩大成员详情视野">« 收起</button>
          </div>
        </div>
        <div class="cs-filter-compact">
          <input id="search" type="text" placeholder="搜索用例集名称、编号或标签" value="${esc(f.term||"")}" aria-label="搜索用例集" />
          <div class="cs-filter-row">
            <select id="groupFilter" aria-label="按适用对象筛选">
              <option value="">全部适用对象</option>
              ${groupOpts.map(o=>`<option value="${esc(o)}" ${f.group===o?"selected":""}>${esc(o)}</option>`).join("")}
            </select>
            <select id="stateFilter" aria-label="按状态筛选">
              <option value="">全部状态</option>
              ${statusOpts.map(o=>`<option value="${esc(o)}" ${f.status===o?"selected":""}>${esc(o)}</option>`).join("")}
            </select>
            <select id="levelFilter" aria-label="按密级或治理标签筛选">
              <option value="">全部密级/标签</option>
              ${levelOpts.map(o=>`<option value="${esc(o)}" ${f.level===o?"selected":""}>${esc(o)}</option>`).join("")}
            </select>
          </div>
          <div class="cs-filter-meta">
            <span id="total" aria-live="polite" class="muted">共 ${state.caseSets.length} 条</span>
            <button type="button" class="text-btn" id="resetSearch">清空筛选</button>
          </div>
        </div>
        <div class="caseset-left-list" id="cs-card-list">
          ${state.caseSets.map(s=>{
            const isSel = c && s.id === c.id;
            const sBound = s.boundObjectId ? (state.objects.find(o=>o.id===s.boundObjectId)?.name || s.boundObjectId) : "不限定";
            return `
              <div class="cs-list-card ${isSel?"selected":""}" data-cs-card="${esc(s.id)}" data-select-cs="${esc(s.id)}" tabindex="0" role="button" aria-pressed="${isSel}">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                  <strong style="font-size:13.5px;line-height:1.35;">${esc(s.name)} ${esc(s.version)}</strong>
                  ${badgeHtml(s.status,statusTone(s.status))}
                </div>
                <div class="muted mono" style="font-size:11.5px;margin-top:3px;">${esc(s.id)} · ${s.members.length} 条 · 指纹 ${esc(s.hash)}</div>
                <div class="badge-group" style="margin-top:6px;">
                  ${badgeHtml(frontLabelOf(s), s.applicableType==="model"?"info":s.applicableType==="general"?"neutral":"primary")}
                  ${badgeHtml(s.govTag||"常规（开发）",(s.govTag||"").includes("留出")?"warning":"neutral")}
                  ${badgeHtml(s.classification||"内部",classTone(s.classification||"内部"))}
                  ${retired(s)?badgeHtml("已停用新引用","warning"):""}
                </div>
                <div class="muted" style="font-size:11.5px;margin-top:4px;">关联被测对象：${esc(sBound)}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;" data-stop-card="1">
                  ${versionButton(s)}
                  ${historyBtn(s)}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </aside>
    `;

    const rightCol = csMismatch ? `
      <div class="card" id="cs-right-col" style="margin:0;">
        <section id="cs-version-mismatch" class="ds-samples-section" data-error-code="ASSET_VERSION_NOT_FOUND" data-target-id="${esc(csMismatch.id)}" data-target-version="${esc(csMismatch.version || "")}" aria-label="目标用例集版本未找到">
          <div class="ds-samples-header">
            <h4>未找到指定的用例集版本</h4>
            ${badgeHtml("404 · VERSION_NOT_FOUND", "warning")}
          </div>
          <div class="ds-empty-card" role="status">
            <strong>未找到用例集 <span class="mono">${esc(csMismatch.id)}</span>${csMismatch.version ? `（版本 <span class="mono">${esc(csMismatch.version)}</span>）` : ""}</strong>
            <div>该链接指定的用例集版本不存在或已失效。为防止审核人员误核其他版本成员，系统已阻止自动回退，请从左侧列表选择可用版本。</div>
            <div style="margin-top:8px;"><button type="button" class="btn btn-primary btn-sm" id="btn-cs-mismatch-reset">查看当前可用用例集</button></div>
          </div>
        </section>
      </div>
    ` : !c ? `<div class="card"><div class="empty-guide-box"><h4>暂无用例集</h4><p>点击左侧「+ 新建用例集」创建第一个草稿用例集。</p></div></div>` : `
      <div class="card" id="cs-right-col" style="margin:0;">
        <div class="card-header">
          <div>
            <h2 class="card-title" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span>${esc(c.name)} ${esc(c.version)}</span>
              ${badgeHtml(c.status, statusTone(c.status))}
              ${badgeHtml(c.classification||"内部", classTone(c.classification||"内部"))}
              ${badgeHtml(c.govTag||"常规（开发）", (c.govTag||"").includes("留出")?"warning":"neutral")}
            </h2>
            <div class="muted" style="margin-top:4px;">
              编号 <span class="mono">${esc(c.id)}</span> · 指纹 <span class="mono">${esc(c.hash)}</span> <button class="text-btn" data-copy="${esc(c.hash)}">复制</button>
              · 适用对象类型：<strong>${esc(frontLabelOf(c))}</strong> · 关联被测对象：<strong>${esc(boundName)}</strong> · 获准用途：${esc(c.purpose||"内部评测")}
            </div>
          </div>
          <div class="header-actions">
            ${state.csLeftCollapsed ? `<button type="button" class="btn btn-workflow-back btn-sm" id="btn-cs-left-expand" title="展开左侧用例集列表">» 展开用例集列表</button>` : ""}
            ${edit ? `
              <button class="btn btn-primary btn-sm" id="btn-add-member">+ 新建用例</button>
              <button class="btn btn-secondary btn-sm" id="btn-start-batch-import">三路批量导入</button>
              <button class="btn btn-secondary btn-sm" id="assoc">关联自动化程序</button>
              <button class="btn btn-secondary btn-sm" id="meta">编辑元信息</button>
              ${unconfirmedAiCount>0?`<button class="btn btn-secondary btn-sm" id="bulk">批量确认候选</button>`:""}
              <button class="btn btn-primary btn-sm" id="btn-open-cs-confirm">双人确认与发布</button>
            ` : published(c) ? `
              ${isCaseSetQaSuspended(c) ? button("查看质审退回","btn-open-cs-confirm") : ""}
              ${button("+ 基于此版新建修订","btn-create-cs-rev",writer()&&!retired(c)?"":"需可用版本及写权限",true)}
            ` : `
              ${c.status==="待确认"&&writer()?`<button class="btn btn-secondary btn-sm" id="assoc">关联自动化程序</button>`:""}
              <button class="btn btn-primary btn-sm" id="btn-open-cs-confirm">双人确认与发布</button>
            `}
          </div>
        </div>

        ${published(c) ? `
          <div class="alert alert-info">
            <div><strong>已发布不可变版本（${esc(c.version)}）：</strong>当前用例集已发布并可能被冻结任务引用，不可原位修改成员。如需调整，请点击「+ 基于此版新建修订」按钮。</div>
          </div>
        ` : (!edit ? `
          <div class="alert alert-warning">
            <div><strong>当前为待确认状态（${esc(c.status)}）：</strong>成员与元信息默认只读；在双人确认弹窗撤回或修改自动化关联将自动退回草稿并失效当前签署（完整保留只追加历史审计）。</div>
          </div>
        ` : "")}

        ${state.aiEnabled && edit ? `
          <div class="ai-card" id="inline-ai-card">
            <div class="ai-card-header">
              <span class="ai-badge">✦ 智能起草候选（当前锁定：${esc(c.name)} · ${esc(frontLabelOf(c))}）</span>
              <span class="muted" style="font-size:12px;">${unconfirmedAiCount > 0 ? `<strong style="color:var(--danger);">当前有 ${unconfirmedAiCount} 条智能起草项待人工确认</strong>` : "仅产出可编辑预览（默认不自动勾选），人工勾选后才写入草稿"}</span>
            </div>
            <div class="form-grid" style="margin-bottom:6px;">
              ${input("inline-ai-basis","需求依据（粘贴需求或选右侧快捷依据）","","text",true)}
              ${select("inline-ai-source","关联已有需求／获准文档（选填）",[["","仅使用左侧输入"],["需求","已受理需求 · "+domainHint],["文档","获准规范 · "+domainHint]],"")}
            </div>
            <details class="collapsible-box" id="inline-ai-more" style="background:var(--surface);margin:6px 0;">
              <summary>
                <span>更多生成选项（已按默认预填，点击展开调整）</span>
                <span class="collapsible-summary-tags" id="inline-ai-opt-summary">目标：核对输出 · 风险：遗漏 · 3 条 · 含反例</span>
              </summary>
              <div class="collapsible-body">
                <div class="form-grid">
                  ${input("inline-ai-goal","生成目标","核对输出")}
                  ${input("inline-ai-risk","风险侧重点","遗漏")}
                  ${input("inline-ai-amount","期望条数（正整数）","3","number")}
                  <div style="display:flex;flex-direction:column;justify-content:center;gap:6px;">
                    ${tick("inline-ai-negative","包含反例",true)}
                    ${tick("inline-ai-leave","信息不足时保留缺项",false)}
                  </div>
                </div>
              </div>
            </details>
            <div class="tools" style="margin:6px 0 0;">
              <button type="button" class="btn btn-ai btn-sm" id="btn-inline-ai-gen">✦ 生成候选预览</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-inline-ai-draft">打开完整起草弹窗</button>
              <span id="inline-ai-warn" class="reason" role="alert"></span>
            </div>
            <div id="inline-ai-proposals" class="ai-inline-preview" hidden aria-live="polite"></div>
          </div>
        ` : ""}

        ${gateMsg && !published(c) ? `<div class="alert alert-warning" role="status"><div><strong>发布前门禁提示：</strong>${esc(gateMsg)}</div></div>` : ""}

        ${isCaseSetSealed(c) ? `
          <section id="cs-sealed-section" class="ds-samples-section" data-asset-kind="case_set" data-asset-id="${esc(c.id)}" data-asset-version="${esc(explicitAssetVersion(c))}" data-visibility-mode="COUNT_ONLY_SEALED" data-reason-code="SEALED_GOVERNANCE_LABEL" aria-label="封存用例集隔离声明">
            <div class="ds-samples-header">
              <h4>成员用例明细（共 ${c.members.length} 条）</h4>
              ${badgeHtml("COUNT_ONLY_SEALED · 严守隔离红线", "warning")}
            </div>
            <div class="ds-sealed-card" role="status">
              <strong>共 ${c.members.length} 条成员用例；该用例集或集内成员绑定命中盲测／留出／治理冲突，已按隔离规则整集隐藏成员与预期</strong>
              <div>触发治理信号：「${esc([...collectCaseSetSealSignals(c)].join("、") || c.govTag)}」。依据盲测／留出整集 fail-closed 红线，无论直开、套件引用或刷新页面，均仅展示成员总数与治理声明，严禁渲染任何成员编号、标题、预期或详情入口。</div>
            </div>
          </section>
        ` : c.members.length === 0 ? `
          <div class="empty-guide-box">
            <h4>当前草稿用例集尚无用例成员（0 条）</h4>
            <p>可从以下三种方式快速开始充实「${esc(c.name)}」，全部自动锁定当前草稿集：</p>
            <div class="empty-guide-actions">
              <button type="button" class="btn btn-primary" id="empty-add-member" ${edit?"":"disabled"}>+ 新建用例</button>
              <button type="button" class="btn btn-secondary" id="empty-batch-import" ${edit?"":"disabled"}>导入当前集</button>
              ${state.aiEnabled ? `<button type="button" class="btn btn-ai" id="empty-ai-draft" ${edit?"":"disabled"}>✦ AI 辅助起草</button>` : ""}
            </div>
          </div>
        ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>用例编号</th><th>标题与场景要素</th><th>预期与缺项</th><th>执行方式</th><th>来源与确认</th><th>操作</th></tr></thead>
              <tbody>
                ${c.members.map((m,i)=>{
                  const missingList = gaps(m);
                  const elems = m.elements?.length ? m.elements : ["basic"];
                  return `
                    <tr>
                      <td class="mono col-nowrap">${esc(m.code)}</td>
                      <td>
                        <button type="button" class="member-title-link" data-open-member="${i}">${esc(m.title)}</button>
                        <div class="badge-group" style="margin-top:4px;">
                          ${elems.map(e=>badgeHtml(
                            e==="multi_turn"?"多轮交互":e==="tool_file"?"多文件/产物":e==="state_side_effect"?"初态/终态/禁控":e==="rec_metrics"?"推荐指标":e==="auto_code"?"自动化入口":"基础用例",
                            e==="basic"?"neutral":e==="rec_metrics"?"ai":"info"
                          )).join("")}
                          ${(m.refIds||[]).length ? badgeHtml(`受控参考 ${m.refIds.length}`,"warning") : ""}
                          ${(m.attachments||[]).length ? badgeHtml(`输入附件 ${m.attachments.length}`,"neutral") : ""}
                        </div>
                      </td>
                      <td>
                        <div>${esc(m.expected||"（未填写预期）")}</div>
                        ${missingList.length ? `<div class="reason">缺项：${esc(missingList.join("、"))}</div>` : ""}
                      </td>
                      <td class="col-nowrap">
                        ${(() => {
                          const em = m.execMode || "人工执行";
                          const driverLabel = m.automationRef ? "绑定脚本自动跑" : em.includes("适配器") ? "通用适配器自动跑" : em === "待补脚本" ? "人工执行" : "人工执行";
                          const driverTone = m.automationRef ? "primary" : em.includes("适配器") ? "info" : "warning";
                          const statusSub = m.automationRef ? ((em.includes("已跑通") || em.includes("已试跑")) ? badgeHtml("已跑通","success") : badgeHtml("待试跑","warning")) : (em === "待补脚本" ? badgeHtml("待补脚本","neutral") : "");
                          return `<div class="badge-group">${badgeHtml(driverLabel, driverTone)}${statusSub}</div>`;
                        })()}
                        ${m.automationRef ? `<div class="muted mono" style="max-width:170px;overflow:hidden;text-overflow:ellipsis;" title="${esc(m.automationRef)}">${esc(m.automationRef)}</div>` : ""}
                      </td>
                      <td class="col-nowrap">
                        ${m.importHash ? badgeHtml(esc(m.from || "批量") + "导入","info") : ""}
                        ${ai(m) ? (m.aiConfirmed ? badgeHtml("智能起草 · 已确认","success") : badgeHtml("智能起草 · 待确认","ai")) : badgeHtml(m.importHash ? "非 AI 起草" : "人工编写","neutral")}
                      </td>
                      <td class="col-actions">
                        <div class="tools" style="margin:0;">
                          ${button(edit?"编辑":"查看详情","mem"+i)}
                          ${edit&&ai(m)&&!m.aiConfirmed?button("确认采纳","accept"+i,"",true):""}
                          ${edit?`<button id="del${i}" type="button" class="btn btn-danger-outline btn-sm">移除</button>`:""}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    return `${resumeBar}<div class="caseset-split ${state.csLeftCollapsed ? "left-collapsed" : ""}" style="--cs-left-w:${Math.min(420, Math.max(240, state.csLeftWidth || 300))}px;">${leftCol}<div class="cs-resizer" id="cs-resizer" title="左右拖拽调整列表宽度（240–420px），双击复位"></div>${rightCol}</div>`;
  }
  const historyBtn=x=>`<button class="text-btn" data-history="${esc(x.id)}">历史与新修订</button>`;
  function bindCases(){
    if(state.batchImportState){ bindBatchImportWizard(); return; }
    if(state.autoAssocState){ bindAutoAssocView(); return; }
    on("btn-cs-left-toggle",()=>{ state.csLeftCollapsed = true; render(); });
    on("btn-cs-left-expand",()=>{ state.csLeftCollapsed = false; render(); });
    const resizer = by("cs-resizer");
    if (resizer) {
      resizer.ondblclick = () => { state.csLeftWidth = 300; render(); };
      resizer.onmousedown = (e) => {
        e.preventDefault();
        const startX = e.clientX, startW = state.csLeftWidth || 300;
        const split = resizer.closest(".caseset-split");
        resizer.classList.add("dragging");
        const onMove = (ev) => {
          const next = Math.min(420, Math.max(240, startW + (ev.clientX - startX)));
          state.csLeftWidth = next;
          if (split) split.style.setProperty("--cs-left-w", next + "px");
        };
        const onUp = () => {
          resizer.classList.remove("dragging");
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      };
    }
    const c=state.caseSetVersionMismatch ? null : getCaseSet(state.selectedCaseSetId);
    on("btn-cs-mismatch-reset", () => {
      state.caseSetVersionMismatch = null;
      state.activeAssetDetail = null;
      state.selectedCaseSetId = state.caseSets[0]?.id || null;
      render();
    });
    all("[data-select-cs]").forEach(el=>{
      const pick=(e)=>{
        if(e.target.closest("[data-stop-card]"))return;
        state.caseSetVersionMismatch = null;
        state.selectedCaseSetId=el.dataset.selectCs;
        const picked = getCaseSet(state.selectedCaseSetId);
        state.activeAssetDetail = picked ? { cat: "cases", sub: "casesets", id: picked.id, version: picked.version || "" } : null;
        render();
      };
      el.onclick=pick;
      el.onkeydown=(e)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(e);}};
    });
    all("[data-open-member]").forEach(el=>{
      el.onclick=()=>{ const idx=Number(el.dataset.openMember); if(c?.members[idx]) member(c, c.members[idx]); };
    });
    on("btn-new-caseset",()=>editMeta());on("meta",()=>editMeta(c));
    on("btn-create-cs-rev",()=>revision(c));on("btn-open-cs-confirm",()=>sign(c));
    on("btn-add-member",()=>member(c));on("empty-add-member",()=>member(c));
    on("btn-inline-ai-draft",()=>draftAI(c));
    on("empty-ai-draft",()=>{ if(by("inline-ai-basis")){by("inline-ai-basis").focus();by("inline-ai-card")?.scrollIntoView({behavior:"smooth",block:"center"});}else draftAI(c); });
    on("batch",()=>startBatchImport(null));
    on("btn-start-batch-import",()=>startBatchImport(c?.id));
    on("empty-batch-import",()=>startBatchImport(c?.id));
    on("resume",()=>startBatchImport(null,state.savedImportDraft));
    on("assoc",()=>startAutoAssoc(c));
    on("bulk",()=>{
      if(!writable(c))return;
      const failed=c.members.find(m=>gaps(m).length);
      if(failed)return toast(failed.code+" 缺少 "+gaps(failed).join("、"));
      c.members.filter(ai).forEach(m=>{m.aiConfirmed=m.ai_confirmed=true;});invalidate(c,"批量人工确认");render();
    });
    c?.members.forEach((m,i)=>{
      on("mem"+i,()=>member(c,m));on("accept"+i,()=>accept(c,m));
      on("del"+i,()=>{if(writable(c)){c.members.splice(i,1);invalidate(c,"移除 "+m.code);render();}});
    });
    // Bind inline ai-card drafting inside CaseSet detail (R-08 #1 & B-05)
    if(c && by("btn-inline-ai-gen")){
      let inlineCandidates=[];
      const rowSnap=c.row;
      const domainHint=c.category==="office"?"文档提取正常内容；空页提示无内容；跨页保留页码":frontLabelOf(c)+"按输入完成校验；缺少材料时拒答";
      const clearInline=()=>{
        inlineCandidates=[];
        if(by("inline-ai-proposals")){by("inline-ai-proposals").hidden=true;by("inline-ai-proposals").replaceChildren();}
        if(by("inline-ai-warn"))by("inline-ai-warn").textContent="";
      };
      const syncOpt=()=>{
        clearInline();
        const s=by("inline-ai-opt-summary");
        if(s)s.textContent=`目标：${val("inline-ai-goal")||"核对输出"} · 风险：${val("inline-ai-risk")||"遗漏"} · ${val("inline-ai-amount")||"3"} 条 · ${by("inline-ai-negative")?.checked?"含反例":"不含反例"}`;
      };
      for(const id of ["inline-ai-basis","inline-ai-source","inline-ai-goal","inline-ai-risk","inline-ai-amount","inline-ai-negative","inline-ai-leave"]){
        on(id,syncOpt,"oninput");on(id,syncOpt,"onchange");
      }
      on("btn-inline-ai-gen",()=>{
        clearInline();
        const src=val("inline-ai-source"), text=(src?domainHint+"；":"")+val("inline-ai-basis");
        const goal=val("inline-ai-goal")||"核对输出", risk=val("inline-ai-risk")||"遗漏", count=Number(val("inline-ai-amount"));
        const neg=by("inline-ai-negative")?.checked, leaveGap=by("inline-ai-leave")?.checked;
        if(!text.trim()||!Number.isSafeInteger(count)||count<=0){by("inline-ai-warn").textContent="请填写需求依据并确保期望条数为正整数";return;}
        if(c.category!=="car"&&/车控|车窗|车锁/.test(text+goal+risk)){by("inline-ai-warn").textContent="依据与当前用例集适用范围不匹配，已阻断跨域生成";return;}
        let parts=[...new Set(text.split(/[；;，、。\n]/).map(x=>x.trim()).filter(Boolean))];
        if(!neg)parts=parts.filter(x=>!/空页|异常|拒绝|缺少|反例/.test(x));
        const insufficient=text.trim().length<6||!parts.length;
        if(insufficient&&!leaveGap){by("inline-ai-warn").textContent="依据信息不足，请补充操作步骤和预期结果，或在「更多生成选项」勾选保留缺项";return;}
        inlineCandidates=parts.slice(0,count).map(p=>({
          code:"AI-"+hash([c.id,p,goal,risk,neg]).slice(0,10),
          title:`${goal} · ${p} · ${risk}`,
          input:p,steps:goal,expected:insufficient?"":p,
          aiOrigin:src||"粘贴需求",proposal_revision:1,execMode:"人工执行",elements:["basic"]
        }));
        const box=by("inline-ai-proposals");
        box.hidden=false;
        box.innerHTML=`
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <strong>预览 ${inlineCandidates.length} 条 · 已写入 0 条${inlineCandidates.length<count?"（依据不足，未补造其余内容）":""}</strong>
            <button type="button" class="btn btn-primary btn-sm" id="btn-inline-ai-commit">写入勾选项到草稿</button>
          </div>
          ${inlineCandidates.map((x,i)=>`
            <div class="ai-proposal-item" id="inl-prop-${i}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                ${tick("inl-pick-"+i,"勾选写入 · 来源："+x.aiOrigin,false)}
                <button type="button" class="text-btn" style="color:var(--danger);" id="inl-drop-${i}">移除</button>
              </div>
              <div class="form-grid">
                ${input("inl-title-"+i,"标题",x.title)}
                ${input("inl-exp-"+i,"预期",x.expected)}
              </div>
            </div>
          `).join("")}
        `;
        inlineCandidates.forEach((_,i)=>on("inl-drop-"+i,()=>by("inl-prop-"+i)?.remove()));
        on("btn-inline-ai-commit",()=>{
          if(!writable(c,rowSnap)||!state.aiEnabled||state.demoFlags.versionChanged||state.demoFlags.sourceLost){by("inline-ai-warn").textContent=changed;return;}
          if(!inlineCandidates.length){by("inline-ai-warn").textContent="请按最新条件重新预览";return;}
          const checkedCount=inlineCandidates.filter((_,i)=>by("inl-pick-"+i)?.checked).length;
          if(!checkedCount){by("inline-ai-warn").textContent="请先勾选至少 1 条候选再写入草稿";return;}
          let n=0;
          inlineCandidates.forEach((x,i)=>{
            if(!by("inl-pick-"+i)?.checked||c.members.some(m=>m.code===x.code))return;
            c.members.push({...x,member_id:uid("M"),title:val("inl-title-"+i),expected:val("inl-exp-"+i),aiConfirmed:false});n++;
          });
          if(n)invalidate(c,"采纳智能起草候选至草稿");
          render();toast("新增 "+n+" 条 · 重复编号已跳过");
        });
      });
    }
  }
  // B-05: AI Draft Modal (<=1 required on first screen, secondary params collapsible, all W-05 checks preserved)
  function draftAI(c, presetBasis=""){
    if(!state.aiEnabled||!writable(c))return toast("请先选定本人可写的草稿集");
    const row=c.row;
    const domain=c.category==="office"?"文档提取正常内容；空页提示无内容；跨页保留页码":frontLabelOf(c)+"按输入完成校验；缺少材料时拒答";
    const sources=[["","仅使用输入说明"],["需求","已受理需求 · "+domain],["文档","获准规范 · "+domain]];
    dialog("智能起草用例 · "+c.name,`
      <div class="alert alert-info"><div>当前锁定草稿集：<strong>${esc(c.name)} ${esc(c.version)}</strong>（${esc(c.id)} · ${esc(frontLabelOf(c))}）。不读取独立封存参考，仅在勾选确认后写入草稿。</div></div>
      <div id="conditions">
        <div class="form-grid">
          ${input("basis","需求依据",presetBasis,"text",true)}
          ${select("source","关联已有需求／获准文档（选填）",sources)}
        </div>
        <details class="collapsible-box" id="ai-more-opts">
          <summary>
            <span>更多生成选项（已按默认预填，点击展开调整）</span>
            <span class="collapsible-summary-tags" id="ai-opt-summary">目标：核对输出 · 风险：遗漏 · 3 条 · 含反例</span>
          </summary>
          <div class="collapsible-body">
            <div class="form-grid">
              ${input("goal","生成目标","核对输出")}
              ${input("risk","风险侧重点","遗漏")}
              ${input("amount","期望条数","3","number")}
              <div style="display:flex;flex-direction:column;justify-content:center;gap:6px;">
                ${tick("negative","包含反例",true)}
                ${tick("leave","信息不足时保留缺项",false)}
              </div>
            </div>
          </div>
        </details>
      </div>
      ${bar(button("✦ 生成候选预览","generate","",true))}
      <div id="proposals" aria-live="polite"></div>
    `,"写入勾选项",commit);
    let candidates=[];
    const clear=()=>{
      candidates=[];by("proposals").replaceChildren();warn("");
      if(by("ai-opt-summary")) by("ai-opt-summary").textContent=`目标：${val("goal")||"核对输出"} · 风险：${val("risk")||"遗漏"} · ${val("amount")||"3"} 条 · ${by("negative")?.checked?"含反例":"不含反例"}`;
    };
    on("conditions",clear,"oninput");on("conditions",clear,"onchange");
    on("generate",()=>{
      clear();const source=val("source"),text=(source?domain+"；":"")+val("basis"),count=Number(val("amount"));
      if(!text.trim()||!val("goal")||!val("risk")||!Number.isSafeInteger(count)||count<=0){
        if(!text.trim())by("basis")?.setAttribute("aria-invalid","true");
        return warn("请填写需求依据、目标、风险及正整数条数");
      }
      if(c.category!=="car"&&/车控|车窗|车锁/.test(text+val("goal")+val("risk")))return warn("依据与目标领域不匹配");
      let parts=[...new Set(text.split(/[；;，、。\n]/).map(x=>x.trim()).filter(Boolean))];
      if(!by("negative").checked)parts=parts.filter(x=>!/空页|异常|拒绝|缺少|反例/.test(x));
      const insufficient=text.trim().length<6||!parts.length;
      if(insufficient&&!by("leave").checked)return warn("请补充操作步骤和预期结果，或选择保留缺项");
      candidates=parts.slice(0,count).map((p)=>({code:"AI-"+hash([c.id,p,val("goal"),val("risk"),by("negative").checked]).slice(0,10),title:val("goal")+" · "+p+" · "+val("risk"),input:p,steps:val("goal"),expected:insufficient?"":p,aiOrigin:source||"粘贴需求",proposal_revision:1,execMode:"人工执行",elements:["basic"]}));
      by("proposals").innerHTML=`<p>预览 ${candidates.length} 条 · 新增 0 ${candidates.length<count?"依据不足，未补造其余内容":""}</p>`+candidates.map((x,i)=>`<section class="ai-proposal-item" id="proposal${i}">${bar(tick("pick"+i,"勾选写入 · "+x.aiOrigin,false),button("移除","drop"+i))}${grid(input("aiTitle"+i,"标题",x.title),input("aiExpected"+i,"预期",x.expected))}</section>`).join("");
      candidates.forEach((x,i)=>on("drop"+i,()=>by("proposal"+i).remove()));
    });
    function commit(){
      if(!writable(c,row)||!state.aiEnabled||state.demoFlags.versionChanged||state.demoFlags.sourceLost)return warn(changed);
      if(!candidates.length)return warn("请按最新条件重新预览");
      let n=0;
      candidates.forEach((x,i)=>{
        if(!by("pick"+i)?.checked||c.members.some(m=>m.code===x.code))return;
        c.members.push({...x,member_id:uid("M"),title:val("aiTitle"+i),expected:val("aiExpected"+i),aiConfirmed:false});n++;
      });
      if(n)invalidate(c,"采纳候选至草稿");done("新增 "+n+" 条 · 重复编号已跳过");
    }
    if(presetBasis.trim()) by("generate")?.click();
  }
  // A-09: Restore cd06fa0 grid-2 option-card scene templates + colored parameter badges
  function renderTemplatesInner(){
    const list=state.scenarioTemplates.filter(t=>t.category==="general"||t.publicExample||getVisibleObjects().some(o=>o.category===t.category));
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">场景模板（${list.length}）</h2>
            <div class="muted">支持新建、双签发布、版本修订与一键使用模板生成用例；不可覆盖约束强制只读保护，绝不污染已发布用例集。</div>
          </div>
          <div class="tools" style="margin:0;">
            ${button("+ 新建场景模板","btn-new-template",writer()?"":"需评测负责人",true)}
          </div>
        </div>
        <div class="grid-2">
          ${list.map(t=>`
            <div class="option-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong>${esc(t.name)}</strong>
                <div class="badge-group">
                  ${badgeHtml(t.sourceTag||"平台内置", (t.sourceTag==="团队自建")?"ai":"neutral")}
                  ${badgeHtml(frontLabelOf(t),"info")}
                  ${badgeHtml(t.status||"已发布",statusTone(t.status||"已发布"))}
                </div>
              </div>
              <div class="muted mono" style="margin-top:2px;">${esc(t.id)} · ${esc(t.version||"v1")}</div>
              <p class="muted" style="margin:6px 0;">${esc(t.objective)}</p>
              <div style="font-size:12.5px;margin-bottom:6px;"><strong>可变参数：</strong>${(t.params||[]).map(p=>badgeHtml(p,"info")).join(" ")}</div>
              <div style="font-size:12.5px;margin-bottom:10px;"><strong>不可覆盖约束：</strong>${esc((t.constraints||[]).join("；"))}</div>
              <div class="tools" style="margin:0;">
                ${published(t)?`<button class="btn btn-primary btn-sm" data-template="${esc(t.id)}" ${retired(t)?"disabled":""}>使用此模板生成用例</button>`:`<button class="btn btn-primary btn-sm" data-tpl-confirm="${esc(t.id)}">双人确认与发布</button>`}
                <button type="button" class="btn btn-secondary btn-sm" data-template-detail="${esc(t.id)}">查看详情</button>
                ${historyBtn(t)}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }
  function openNewTemplateModal(){
    if(!writer())return toast(denied);
    dialog("新建场景模板（草稿 → 双签发布）",`
      <div class="form-grid">
        ${input("tpl-name","模板名称","","text",true)}
        ${select("tpl-app-type","适用对象类型",[["agent","Agent 评测"],["model","模型评测"],["general","通用（模型与 Agent 均可复用）"]],"agent",true)}
      </div>
      ${input("tpl-objective","场景目标与适用说明","","text",true)}
      ${input("tpl-params","可变参数（用中文逗号或英文逗号分隔）","提问主题,输入材料角色,输出格式","text",true)}
      ${input("tpl-constraints","不可覆盖约束（实例化时只读保护，分号分隔）","严禁编造无依据事实;必须输出原文出处","text",true)}
    `,"保存模板草稿",()=>{
      const name=val("tpl-name"), objt=val("tpl-objective"), paramsStr=val("tpl-params"), consStr=val("tpl-constraints");
      if(!name) return fieldErr("tpl-name","请填写模板名称");
      if(!objt) return fieldErr("tpl-objective","请填写场景目标与适用说明");
      if(!paramsStr) return fieldErr("tpl-params","请至少填写 1 个可变参数");
      if(!consStr) return fieldErr("tpl-constraints","请至少填写 1 条不可覆盖约束");
      const at=val("tpl-app-type")||"agent";
      const tpl={
        id:uid("TPL"), name, version:"v1.0",
        category:at==="model"?"model":at==="general"?"general":"office",
        applicableType:at, agentSubtype:at==="agent"?"autonomous":"",
        status:"草稿", sourceTag:"团队自建",
        objective:objt,
        params:paramsStr.split(/[,，、;；]/).map(s=>s.trim()).filter(Boolean),
        constraints:consStr.split(/[;；\n]/).map(s=>s.trim()).filter(Boolean),
        samples:1, signed:{}, trail:[], row:0
      };
      stamp(tpl);
      state.scenarioTemplates.unshift(tpl);
      done(`已创建场景模板草稿「${name}」，可点击「双人确认与发布」走完发布闭环`);
    });
  }
  function targetPanel(category,locked,includePending=false){
    const objForCat=category?state.objects.find(o=>o.category===category):null;
    const targets=state.caseSets.filter(c=>(writable(c)||includePending&&c.status==="待确认")&&(!objForCat||assetCompatibleWithObject(c,objForCat)));
    return locked?`<div class="alert alert-info"><div>锁定目标草稿集：<strong>${esc(locked.name)} ${esc(locked.version)}</strong>（${esc(frontLabelOf(locked))}）</div></div>`:
      select("target","目标用例集",[["","请选择兼容目标草稿集"],...pairs(targets),["new","+ 快速新建草稿集"]],"",true)+`<div id="newMeta" hidden style="margin-top:10px;padding:10px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface-subtle);">${fieldMeta({},category)}</div>`;
  }
  function targetChoice(lock,refresh=()=>{}){
    let c=lock,row=c?.row;
    on("target",()=>{
      c=getCaseSet(val("target"));row=c?.row;
      if(by("newMeta")) by("newMeta").hidden=val("target")!=="new";
      if(val("target")==="new") bindFieldMeta();
      refresh();
    },"onchange");
    return {current:()=>c,row:()=>row,resolve(pending=false){
      if(!writer()||state.demoFlags.versionChanged||state.demoFlags.sourceLost)return warn(changed);
      if(val("target")==="new"){const data=meta();return data&&newSet(data);}
      if(!writable(c,row)&&!(pending&&c?.status==="待确认"&&c.row===row))return warn(changed);
      return c;
    }};
  }
  function instance(t){
    const category=t.category, rule=(t.constraints||[]).join(" · ")||"保留不可覆盖约束";
    dialog("使用场景模板生成用例 · "+t.name,`
      ${targetPanel(category,null,false)}
      <div class="form-grid" style="margin-top:8px;">
        ${select("format","输出格式",[["","请选择"],"PDF","PPTX","DOCX","Markdown"],"",true)}
        ${input("material","输入材料与角色","","text",true)}
      </div>
      ${input("preview","生成用例标题",t.name,"text",true)}
      <div class="form-field"><label for="fixed">不可覆盖约束（只读保护）</label><input id="fixed" type="text" value="${esc(rule)}" readonly /></div>
      ${tick("large","需要大文件受控引用",false)}
    `,"确认写入草稿集",()=>{
      const c=choice.resolve(false);if(!c)return;
      if(val("target")==="new"&&category==="car"&&!c.boundObjectId)
        Object.assign(c,{domain:"car",category:"car",applicableType:"agent"});
      const objForCat=state.objects.find(o=>o.category===category);
      if(val("fixed")!==rule||!val("format")||!val("preview")||!val("material")||(objForCat&&!assetCompatibleWithObject(c,objForCat))||retired(t))return warn("请核对必填参数、适用对象类型兼容性及只读约束");
      const key=hash([t.id,val("material"),val("format"),val("preview")]);
      if(c.members.some(m=>m.key===key))return warn("已处理，新增 0");
      c.members.push({key,member_id:uid("M"),code:uid("CASE"),title:val("preview"),steps:"生成 "+val("format"),input:val("material"),expected:rule,large:by("large").checked,execMode:"人工执行",elements:["basic"]});
      if(!getCaseSet(c.id))state.caseSets.unshift(c);
      invalidate(c,"模板实例化");state.assetSub="casesets";state.selectedCaseSetId=c.id;state.caseSetView="detail";done("新增 1 条用例至「"+c.name+"」");
    });
    const choice=targetChoice();
  }
  // A-08 & B-06: Dedicated lightweight failure-sample recycle modal (<=1 required field, ZERO forced redundant fields!)
  function openRecycleModal(id,title){
    const task=getTask(id);
    if(!task||isTaskRevoked(task.id))return toast(denied);
    const obj=getObject(task.objectId);
    const editableSets=state.caseSets.filter(c=>(c.status==="草稿"||c.status==="待确认")&&!retired(c)&&assetCompatibleWithObject(c,obj));
    dialog("回收失败样本到用例集",`
      <div class="alert alert-info"><div><strong>失败来源（只读）：</strong><span class="mono">${esc(task.id)}</span> · ${esc(title)}（被测对象：${esc(obj.name)}）</div></div>
      ${select("rc-target","目标用例集",[["","请选择兼容目标草稿或待确认集"],...editableSets.map(c=>[c.id,`${c.name} ${c.version}｜${c.status}（${c.members.length} 条）`]),["new","+ 快速新建草稿集"]],editableSets[0]?.id||"",true)}
      <div id="rc-new-meta" hidden style="margin:10px 0;padding:10px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface-subtle);">${fieldMeta({name:"回归回收用例集",applicableType:obj.category==="model"?"model":"agent",boundObjectId:obj.id,govTag:"回归"},obj.category)}</div>
      <div id="rc-warn-box"></div>
      <div class="form-field" style="margin-top:8px;">
        <label for="rc-title">用例标题（已自动带出，选填微调）</label>
        <input type="text" id="rc-title" value="${esc("【回归回收】"+title)}" />
      </div>
    `,"确认回收（同源去重）",()=>{
      if(!writer()||isTaskRevoked(task.id))return warn(denied);
      const targetVal=val("rc-target");
      if(!targetVal){by("rc-target")?.setAttribute("aria-invalid","true");return warn("请选择目标用例集或快速新建草稿集");}
      let c=null;
      if(targetVal==="new"){
        const data=meta();if(!data)return;
        c=newSet(data);
      }else{
        c=getCaseSet(targetVal);
        if(!c||published(c)||retired(c)||!assetCompatibleWithObject(c,obj))return warn(changed);
      }
      const dedupKey=`${task.id}::${title}`;
      c.recycledKeys??=[];
      if(c.recycledKeys.includes(dedupKey))return warn(`去重拦截：该失败样本已回收到「${c.name}」，本次新增 0 条（不重复写入）。`);
      const hadConfirm=c.status!=="草稿"||Object.keys(c.signed||{}).length>0||!!c.techConfirmedBy||!!c.bizConfirmedBy;
      const caseTitle=val("rc-title")||("【回归回收】"+title);
      c.recycledKeys.push(dedupKey);
      c.members.push({
        member_id:uid("M"),code:`REC-${String(c.members.length+1).padStart(3,"0")}`,
        title:caseTitle,input:title,steps:"复现原失败场景并验证修复",
        expected:"修复原失败问题并验证无回归（保留失败证据与原任务版本）",
        execMode:"人工执行",elements:["basic"]
      });
      if(!getCaseSet(c.id))state.caseSets.unshift(c);
      invalidate(c,"失败回收，原签署失效");
      state.selectedCaseSetId=c.id;
      done(hadConfirm?`已回收至「${c.name}」（新增 1 条），已自动退回草稿并清除原有确认`:`已回收至「${c.name}」（新增 1 条，重导同一失败自动去重）`);
    });
    function syncRc(){
      const tv=val("rc-target");
      if(by("rc-new-meta"))by("rc-new-meta").hidden=tv!=="new";
      if(tv==="new")bindFieldMeta();
      const c=tv&&tv!=="new"?getCaseSet(tv):null;
      const box=by("rc-warn-box");
      if(box){
        if(c&&(c.status!=="草稿"||Object.keys(c.signed||{}).length>0||c.techConfirmedBy||c.bizConfirmedBy)){
          box.innerHTML=`<div class="alert alert-warning" style="margin:8px 0;"><div><strong>确认失效提示：</strong>所选目标集「${esc(c.name)}」当前处于「${esc(c.status)}」，回收新成员后将自动退回草稿并清除既有确认，须重新双人确认后方可发布。</div></div>`;
        }else box.innerHTML="";
      }
    }
    on("rc-target",syncRc,"onchange");syncRc();
  }

  // A-13 & R-12: 4-State Bidirectional Automation Reconciliation + Top Summary Strip + Direct Program Import Shortcut + Extra Script Reverse Import
  function startAutoAssoc(c){
    if(!writer()||!c||published(c)||retired(c))return toast(changed);
    const progs=state.programs.filter(p=>c.category==="general"||p.category===c.category);
    if(!progs.length)return register(c,()=>startAutoAssoc(c));
    state.autoAssocState={csId:c.id,row:c.row,programVer:progs[0].id,ignoredExtras:[]};
    render();
  }
  function renderAutoAssocView(){
    const aa=state.autoAssocState, c=getCaseSet(aa?.csId);
    if(!c){state.autoAssocState=null;return renderCaseSetsInner();}
    const progs=state.programs.filter(p=>c.category==="general"||p.category===c.category);
    const prog=progs.find(p=>p.id===aa.programVer)||progs[0];
    const allScripts=prog?.discoveredScripts||(prog?.cases||[]).flatMap(x=>(x.matches||[]).map(sel=>({code:x.code,selector:sel,filePath:x.filePath||"tests/suite.py",fnName:sel.split("::").pop(),title:x.title,inputSchema:x.inputSchema||[{name:"query_input",type:"string",required:true}]})));
    const memberCodes=new Set(c.members.map(m=>m.code));
    const boundSelectors=new Set(c.members.map(m=>m.selector).filter(Boolean));
    const ignoredSet=new Set(aa.ignoredExtras||[]);
    const rowAnalysis=c.members.map(m=>{
      const byCode=allScripts.filter(s=>s.code===m.code);
      const caseEntry=prog?.cases.find(x=>x.code===m.code);
      const hits=byCode.length?byCode:(caseEntry?.matches||[]).map(sel=>({code:m.code,selector:sel,filePath:sel.includes("::")?sel.split("::")[0]:"tests/suite.py",fnName:sel.split("::").pop(),title:m.title,inputSchema:caseEntry?.inputSchema||[{name:"query_input",type:"string",required:true}]}));
      const kind=hits.length===1?"unique":hits.length>1?"ambiguous":"manual_only";
      return {m,hits,kind};
    });
    const extraScripts=allScripts.filter(s=>!memberCodes.has(s.code)&&!boundSelectors.has(s.selector)&&!ignoredSet.has(s.selector));
    const cntX=c.members.length;
    const cntY=allScripts.length;
    const cntA=rowAnalysis.filter(r=>r.kind==="unique").length;
    const cntB=rowAnalysis.filter(r=>r.kind==="ambiguous").length;
    const cntC=rowAnalysis.filter(r=>r.kind==="manual_only").length;
    const cntD=extraScripts.length;
    const isDraft=c.status==="草稿";

    return `
      <div class="card">
        <div class="detail-nav-bar">
          <div class="detail-crumb">场景与用例 / 用例集 / ${esc(c.name)} / <strong>关联自动化程序（双向对账）</strong></div>
          <button type="button" class="btn btn-workflow-back btn-sm" id="btn-aa-back">← 返回用例集</button>
        </div>
        <div class="card-header">
          <div>
            <h2 class="card-title">用例与自动化程序关联及参数映射 · ${esc(c.name)} ${esc(c.version)}</h2>
            <div class="muted">按固定程序版本进行 4 种匹配状态双向对账；与单条用例「+ 确定性自动化入口」共享底层数据、实时双向同步。</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="runMap">试跑已保存映射</button>
        </div>

        <div class="alert alert-info" id="aa-plain-guide" style="margin-bottom:10px;">
          <div><strong>执行驱动说明：</strong>通用大模型与接口类 Agent 评测默认由平台「通用适配器自动跑」，无需编写脚本；仅当有自定义脚本时在此绑定「绑定脚本自动跑」，未写脚本可直接「人工执行」或在任务中走「外部回传接收」。</div>
        </div>
        <div class="reconcile-strip" id="aa-summary-strip">
          <div class="reconcile-counts">
            <strong>本集 ${cntX} 条 · 程序发现 ${cntY} 条</strong>
            <span>｜</span>
            ${badgeHtml(`唯一匹配 ${cntA}`,"success")}
            ${badgeHtml(`歧义待选 ${cntB}`,"warning")}
            ${badgeHtml(`仅手工 ${cntC}`,"neutral")}
            ${badgeHtml(`程序多出未入集 ${cntD}`,"info")}
          </div>
          <div style="font-size:12.5px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="muted">尚未编写手工用例？可直接通过「三路批量导入 → 自动化程序清单」从 0 生成用例集</span>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-aa-goto-program-import">直达程序清单导入 →</button>
          </div>
        </div>

        ${!isDraft ? `
          <div class="alert alert-warning">
            <div><strong>当前用例集处于「${esc(c.status)}」态：</strong>保存关联修改将自动退回草稿并失效当前有效签署（完整保留只追加历史审计）；目标非草稿态禁止反向导入未入集脚本。</div>
          </div>
        ` : ""}

        ${state.aiEnabled ? `
          <div class="ai-card">
            <div class="ai-card-header">
              <span class="ai-badge">✦ 智能匹配脚本与参数建议</span>
              <span class="muted" style="font-size:12px;">仅预选唯一匹配，歧义项严禁自动绑定</span>
            </div>
            <div class="muted">已依据 <span class="mono">${esc(prog?.id||"固定程序")}</span> 发现清单自动标注唯一匹配项与获准输入参数建议；关闭 AI 辅助后仍可 100% 纯手工编辑与对账。</div>
          </div>
        ` : `<div class="alert alert-info"><div>AI 辅助已关闭（手动降级模式），您可直接逐行手工完成 4 种匹配处置、参数映射与反向导入。</div></div>`}

        <div style="max-width:440px;margin-bottom:12px;">
          ${select("program","选择已登记固定程序版本（不使用漂移分支）",progs.map(p=>[p.id,`${p.id}（已核验清单 · ${p.cases.length} 项 / 发现脚本 ${(p.discoveredScripts||[]).length} 条）`]),prog?.id)}
        </div>
        <div id="aa-warn" class="reason" role="alert" style="margin-bottom:8px;"></div>

        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>用例编号与标题</th><th>匹配状态</th><th>处置方式</th><th>关联定位符（文件::函数）</th><th>参数来源映射</th></tr></thead>
            <tbody>
              ${rowAnalysis.map(({m,hits,kind},i)=>{
                const hint=kind==="unique"?hits[0].selector:"";
                const curMode=m.program
                  ?(m.automationRef?"关联自动化":(m.execMode==="待补脚本"?"待补脚本":"人工"))
                  :(kind==="unique"?"关联自动化":"人工");
                const curSel=m.selector??(kind==="unique"?hint:"");
                const curParam=m.param??(kind==="unique"?"用例输入":"");
                const selOptions=kind==="ambiguous"?hits:kind==="unique"?hits:allScripts;
                const schemaList=(selOptions.find(s=>s.selector===curSel)||hits[0])?.inputSchema||[{name:"query_input",type:"string",required:true}];
                const attOpts=(m.attachments||[]).map(a=>[`附件:${a.role}:${a.name}`,`输入附件 · ${a.name}（${a.role}）`]);
                const paramOpts=[["","请选择参数来源"],["用例输入","用例输入"],...attOpts,["预期","预期（禁止映射）"],["封存参考","封存参考（禁止映射）"]];
                return `
                  <tr>
                    <td><span class="mono">${esc(m.code)}</span><div><strong>${esc(m.title)}</strong></div></td>
                    <td class="col-nowrap">
                      ${kind==="unique"?badgeHtml("唯一匹配","success"):kind==="ambiguous"?badgeHtml("歧义待选","warning"):badgeHtml("未发现对应脚本","neutral")}
                    </td>
                    <td>
                      <select id="mode${i}" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;">
                        <option value="人工" ${curMode==="人工"?"selected":""}>保留人工执行</option>
                        <option value="关联自动化" ${curMode==="关联自动化"?"selected":""}>${kind==="unique"?"绑定此脚本（待试跑）":"关联自动化（待试跑）"}</option>
                        ${kind==="manual_only"?`<option value="待补脚本" ${curMode==="待补脚本"?"selected":""}>标记待补脚本</option>`:""}
                      </select>
                    </td>
                    <td>
                      <select id="selector${i}" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;width:100%;">
                        <option value="">${kind==="ambiguous"?"请选择歧义候选脚本（禁自动绑定）":"暂不选择定位符"}</option>
                        ${selOptions.map(s=>`<option value="${esc(s.selector)}" ${curSel===s.selector?"selected":""}>${esc(s.selector)}（${esc(s.title||s.fnName)}）</option>`).join("")}
                        ${curSel&&!selOptions.some(s=>s.selector===curSel)?`<option value="${esc(curSel)}" selected>${esc(curSel)}</option>`:""}
                      </select>
                    </td>
                    <td>
                      <select id="param${i}" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;width:100%;">
                        ${paramOpts.map(([v,lbl])=>`<option value="${esc(v)}" ${curParam===v?"selected":""}>${esc(lbl)}</option>`).join("")}
                      </select>
                      <details class="param-map-drawer">
                        <summary style="cursor:pointer;font-weight:600;color:var(--text-secondary);">展开脚本入参签名（${schemaList.length} 项）</summary>
                        ${schemaList.map(sc=>`
                          <div class="param-map-row">
                            <span class="mono">${esc(sc.name)}${sc.required?' <span class="req-star">*</span>':""} (${esc(sc.type)})</span>
                            <span class="muted">绑定来源：${esc(curParam||"待选择获准输入")}</span>
                          </div>
                        `).join("")}
                      </details>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <div class="wizard-footer" style="margin-bottom:16px;">
          <button type="button" class="btn btn-secondary" id="btn-aa-cancel">取消</button>
          <button type="button" class="btn btn-primary" id="btn-aa-save">保存关联与参数映射</button>
        </div>

        <div class="fieldset-box" id="aa-extra-section" style="margin-top:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <div class="fieldset-title" style="margin:0;">该程序版本中尚未加入本集的自动化脚本（${cntD} 条）</div>
            ${cntD>0?`<button type="button" class="btn btn-primary btn-sm" id="btn-aa-import-extra" ${isDraft?"":"disabled title='目标用例集非草稿态，禁止反向导入'"}>同步导入勾选脚本到当前草稿集</button>`:""}
          </div>
          ${cntD===0 ? `<div class="muted" style="font-size:12.5px;">当前程序版本中已无未归属脚本。</div>` : `
            <div class="muted" style="font-size:12px;margin-bottom:8px;">勾选后将作为新用例写入当前草稿集并自动绑定定位符（置为「自动化 · 待试跑」）；若缺业务预期将标注结构化缺项，补齐前严禁送签或双签发布。</div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>勾选导入</th><th>建议编号与名称</th><th>文件路径与定位符</th><th>入参签名</th><th>操作</th></tr></thead>
                <tbody>
                  ${extraScripts.map((sc,idx)=>`
                    <tr>
                      <td class="col-nowrap"><input type="checkbox" data-extra-import="${idx}" ${isDraft?"":"disabled"} aria-label="勾选同步导入 ${esc(sc.code)}" /></td>
                      <td><span class="mono">${esc(sc.code)}</span><div><strong>${esc(sc.title)}</strong></div></td>
                      <td class="mono">${esc(sc.selector)}</td>
                      <td class="muted mono">${esc((sc.inputSchema||[]).map(p=>p.name+(p.required?"*":"")).join(", "))}</td>
                      <td class="col-nowrap"><button type="button" class="text-btn" data-extra-ignore="${esc(sc.selector)}">本次忽略</button></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;
  }
  function bindAutoAssocView(){
    const aa=state.autoAssocState, c=getCaseSet(aa?.csId);
    if(!c)return;
    const progs=state.programs.filter(p=>c.category==="general"||p.category===c.category);
    const prog=progs.find(p=>p.id===aa.programVer)||progs[0];
    const allScripts=prog?.discoveredScripts||[];
    const memberCodes=new Set(c.members.map(m=>m.code));
    const boundSelectors=new Set(c.members.map(m=>m.selector).filter(Boolean));
    const ignoredSet=new Set(aa.ignoredExtras||[]);
    const extraScripts=allScripts.filter(s=>!memberCodes.has(s.code)&&!boundSelectors.has(s.selector)&&!ignoredSet.has(s.selector));

    const back=()=>{state.autoAssocState=null;render();};
    on("btn-aa-back",back);on("btn-aa-cancel",back);
    on("program",()=>{aa.programVer=val("program");render();},"onchange");
    on("btn-aa-goto-program-import",()=>{
      state.autoAssocState=null;
      startBatchImport(c.id);
      if(state.batchImportState){ state.batchImportState.sourceType="auto_program"; render(); }
    });
    on("runMap",()=>{
      if(!writable(c,aa.row))return toast(changed);
      c.members.filter(x=>x.automationRef).forEach(m=>m.execMode="已跑通");
      invalidate(c,"验证已保存映射");aa.row=c.row;render();toast("已完成本地映射检查，未执行外部程序");
    });
    all("[data-extra-ignore]").forEach(btn=>{
      btn.onclick=()=>{
        aa.ignoredExtras=[...(aa.ignoredExtras||[]), btn.dataset.extraIgnore];
        render();
      };
    });
    on("btn-aa-import-extra",()=>{
      if(!writable(c,aa.row)){by("aa-warn").textContent=changed;return;}
      const picked=all("[data-extra-import]").filter(cb=>cb.checked).map(cb=>extraScripts[Number(cb.dataset.extraImport)]).filter(Boolean);
      if(!picked.length){by("aa-warn").textContent="请先勾选至少 1 条未入集自动化脚本";return;}
      picked.forEach(sc=>{
        const mem={
          member_id:uid("M"), code:sc.code, title:sc.title,
          input:sc.title, steps:"由自动化脚本执行", expected:"",
          elements:["basic","auto_code"],
          program:prog.id, selector:sc.selector, param:"用例输入",
          autoCode:{prog:prog.id,selector:sc.selector,param:"用例输入"},
          automationRef:`${prog.id} ${sc.selector}`,
          execMode:"自动化 · 待试跑",
          missing_fields:[]
        };
        mem.missing_fields=gaps(mem).map(path=>({path,reason:"反向导入脚本缺少业务预期，补齐前禁发布"}));
        c.members.push(mem);
      });
      invalidate(c,`反向同步导入 ${picked.length} 条程序脚本`);
      aa.row=c.row;
      render();
      toast(`已同步导入 ${picked.length} 条脚本至草稿集（缺业务预期已标缺项，补齐前不可发布）`);
    });
    on("btn-aa-save",()=>{
      if(!writer()||published(c)||retired(c)||c.row!==aa.row){by("aa-warn").textContent=changed;return;}
      const wasPending=c.status==="待确认";
      const rows=c.members.map((m,i)=>({execMode:val("mode"+i),selector:val("selector"+i),param:val("param"+i),program:val("program")}));
      const isAllowedParam=p=>p==="用例输入"||(p||"").startsWith("附件:");
      const badIdx=rows.findIndex(x=>x.execMode==="关联自动化"&&(!x.selector||!isAllowedParam(x.param)));
      rows.forEach((_,i)=>{
        by("selector"+i)?.setAttribute("aria-invalid","false");
        by("param"+i)?.setAttribute("aria-invalid","false");
      });
      if(badIdx>=0){
        if(!rows[badIdx].selector) by("selector"+badIdx)?.setAttribute("aria-invalid","true");
        if(!isAllowedParam(rows[badIdx].param)) by("param"+badIdx)?.setAttribute("aria-invalid","true");
        by("aa-warn").textContent=`${c.members[badIdx].code} 请填写定位符，且参数来源仅可使用「用例输入」或已挂载输入附件（禁止预期或封存参考）`;
        return;
      }
      rows.forEach((x,i)=>{
        const cur=c.members[i];
        const elems=new Set(cur.elements?.length?cur.elements:["basic"]);
        if(x.execMode==="关联自动化") elems.add("auto_code"); else elems.delete("auto_code");
        Object.assign(cur,x,{
          elements:Array.from(elems),
          autoCode:x.execMode==="关联自动化"?{prog:x.program,selector:x.selector,param:x.param}:null,
          automationRef:x.execMode==="关联自动化"?`${x.program} ${x.selector}`:"",
          execMode:x.execMode==="关联自动化"?"自动化 · 待试跑":(x.execMode==="待补脚本"?"待补脚本":"人工执行")
        });
      });
      invalidate(c,wasPending?"待确认集修改自动化关联，原签署失效":"修改执行映射");
      state.autoAssocState=null;render();
      toast(wasPending?"已保存映射并自动退回草稿（原签署已失效并记入只追加审计）":"已保存映射 · 待试跑 "+c.members.filter(x=>x.automationRef).length+" 条");
    });
  }

  // A-09 & R-08 #2: Restore cd06fa0 Dataset page with purple ai-card + colored badges
  function renderDatasetsInner(){
    return `
      ${state.aiEnabled ? `
        <div class="ai-card">
          <div class="ai-card-header">
            <span class="ai-badge">✦ 智能列映射与防泄漏提示</span>
          </div>
          <div class="muted">导入表格或定义文件时，自动识别列用途并推荐将 <span class="mono">gold / 参考答案</span> 列映射至「独立封存参考」；若误映射到执行输入，规则检查将整批阻断。</div>
        </div>
      ` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">数据集版本列表（${state.datasets.length}）</h2>
            <div class="muted">新建数据集支持去强绑定与高频合规属性默认折叠；草稿须经双人确认发布后才可被正式与专项任务绑定。</div>
          </div>
          <div class="header-actions">
            ${writer() ? `<button type="button" class="btn ss-btn-explore btn-sm" id="btn-v14-quick-dataset">+ 快捷建集（探索即用）</button>` : ""}
            ${button("导入正式数据集","btn-open-ds-import-2",writer()?"":"需写权限",false)}
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>编号与名称</th><th>适用对象类型 / 关联被测对象</th><th>样本数</th><th>治理与合规</th><th>版本指纹</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              ${state.datasets.map((x,i)=>{
                const boundName = x.boundObjectId ? (state.objects.find(o=>o.id===x.boundObjectId)?.name || x.boundObjectId) : "不限定";
                return `
                  <tr>
                    <td><strong>${esc(x.name)}</strong><div class="muted mono">${esc(x.id)} · ${esc(x.version||"v1")}</div></td>
                    <td>
                      ${badgeHtml(frontLabelOf(x),x.applicableType==="model"?"info":x.applicableType==="general"?"neutral":"primary")}
                      <div class="muted" style="margin-top:2px;">被测对象：${esc(boundName)}</div>
                    </td>
                    <td class="col-nowrap"><strong>${x.samples}</strong> 条</td>
                    <td>
                      <div class="badge-group">
                        ${badgeHtml(x.govTag||"常规（开发）",(x.govTag||"").includes("留出")?"warning":"neutral")}
                        ${badgeHtml(x.classification||"内部",classTone(x.classification||"内部"))}
                        ${x.licenseType ? badgeHtml(x.licenseType, x.commercialAllowed === false ? "danger" : "info") : ""}
                        ${x.hasGroundTruth === false ? badgeHtml("无真值盲评池", "warning") : ""}
                      </div>
                    </td>
                    <td class="mono col-nowrap">${esc(x.hash)} <button class="text-btn" data-copy="${esc(x.hash)}">复制</button></td>
                    <td class="col-nowrap">${x.exploreTierOnly ? `<span class="ss-badge-explore">EXPLORE_READY · 探索非正式</span>` : badgeHtml(x.status === "已发布" ? "PUBLISHED · 双签正式" : x.status,statusTone(x.status))}</td>
                    <td class="col-actions">
                      <div class="tools" style="margin:0;">
                        ${button("查看详情","dataset"+i)}
                        ${versionButton(x)}
                        ${historyBtn(x)}
                        ${x.exploreTierOnly ? `<button type="button" class="btn btn-secondary btn-sm" data-v14-promote-ds="${esc(x.id)}">送审转正式</button>` : (!published(x)?button("双人确认与发布","dsSign"+i,"",true):"")}
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
  function renderRefDictsInner() {
    const dicts = state.referenceDicts || [];
    return `
      <div class="card" id="ref-dicts-card">
        <div class="card-header">
          <div>
            <h2 class="card-title">参考字典 / 规则白名单资产（${dicts.length} · <code>reference_dict</code>）</h2>
            <div class="muted">归属「数据与参考」大类，专用于静态 JSON / YAML 标准信号树或规则白名单（免表格按行拆表预览，按真实内容计算 64 位 SHA-256 锁版，供规则评分器精确版本引用）。</div>
          </div>
          <div class="header-actions">
            ${button("+ 上传参考字典（JSON/YAML）", "btn-upload-ref-dict", writer() ? "" : "需写权限", true)}
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>名称与编号</th><th>格式与领域</th><th>许可与署名</th><th>节点统计与 SHA-256 锁版</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              ${dicts.map((rd, idx) => `
                <tr>
                  <td><strong>${esc(rd.name)}</strong><div class="muted mono">${esc(rd.id)} · ${esc(rd.version)}</div></td>
                  <td>${badgeHtml(rd.format, "info")} <span class="muted mono">${esc(rd.domainTag)}</span></td>
                  <td>${badgeHtml(rd.licenseType, rd.commercialAllowed === false ? "danger" : "success")}<div class="muted">${esc(rd.noticeRef || "内部免填")}</div></td>
                  <td><div>${rd.nodes} 节点</div><div class="mono muted">${esc(rd.sha256.slice(0, 12))}…</div></td>
                  <td class="col-nowrap">${badgeHtml(rd.availability === "RETIRED" ? "已停用新引用" : rd.status, rd.availability === "RETIRED" ? "warning" : "success")}</td>
                  <td class="col-actions">
                    <button type="button" class="btn btn-secondary btn-sm" data-toggle-refdict-retire="${idx}" ${writer() ? "" : "disabled"}>${rd.availability === "RETIRED" ? "恢复新引用" : "停用新引用"}</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
  function openRefDictUploadModal() {
    if (!writer()) return toast(denied);
    dialog("上传参考字典 / 规则白名单（免表格拆行 · JSON/YAML）", `
      <div class="muted" style="margin-bottom:8px;">直接校验 JSON/YAML 语法并计算真实 64 位 SHA-256，绕过表格按行拆表（<code>op146</code>）；外部开源许可发布前须填 <code>NOTICE</code> 署名文件。</div>
      <div class="form-grid">
        ${input("rd-name", "字典名称", "", "text", true)}
        ${input("rd-ver", "精确版本号", "v6.2", "text", true)}
        ${select("rd-fmt", "格式", ["JSON", "YAML"], "JSON", true)}
        ${select("rd-domain", "领域标签", [["vehicle_signal", "vehicle_signal（车载信号）"], ["finance_glossary", "finance_glossary（金融口径）"], ["general", "general（通用）"]], "vehicle_signal", true)}
        ${select("rd-lic", "许可类型（10 项真值表）", Object.keys(LICENSE_TRUTH_TABLE).map(k => [k, `${k} · ${LICENSE_TRUTH_TABLE[k].label}`]), "MPL-2.0", true)}
        ${input("rd-notice", "NOTICE 署名文件（外部开源必填）", "", "text", false)}
      </div>
      <label class="field"><span>${reqLabel("字典正文（JSON 或 YAML 文本）", true)}</span><textarea id="rd-body" rows="5" placeholder='{"Vehicle":{"Cabin":{"HVAC":{"TargetTemperature":"float"}}}}'></textarea></label>
    `, "校验并双签发布", () => {
      const name = val("rd-name"), ver = val("rd-ver"), fmt = val("rd-fmt"), domain = val("rd-domain"), lic = val("rd-lic"), notice = val("rd-notice"), body = val("rd-body");
      if (!name || !ver || !body) return warn("请填写必填项：字典名称、版本号与字典正文");
      const licRule = LICENSE_TRUTH_TABLE[lic] || { commercialAllowed: false, noticeRequired: true };
      if (licRule.noticeRequired && !notice) return warn("NOTICE_FILE_REQUIRED（422）：外部开源许可发布前必须填写 NOTICE 署名文件（已保留全部已填表单值）", "NOTICE_FILE_REQUIRED");
      let nodes = 0;
      if (fmt === "JSON") {
        try {
          const parsed = JSON.parse(body);
          const countKeys = (v) => (v && typeof v === "object") ? Object.keys(v).reduce((s, k) => s + 1 + countKeys(v[k]), 0) : 0;
          nodes = Math.max(1, countKeys(parsed));
        } catch (_) {
          return warn("INVALID_REFERENCE_DICT（422）：JSON 语法解析失败，表单已保留，请修正后重试", "INVALID_REFERENCE_DICT");
        }
      } else {
        const lines = body.split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith("#"));
        if (!lines.length || !lines.some(l => l.includes(":"))) return warn("INVALID_REFERENCE_DICT（422）：YAML 键值语法无效，表单已保留", "INVALID_REFERENCE_DICT");
        nodes = lines.length;
      }
      const sha256 = WalkthroughContracts.sha256(new TextEncoder().encode(body));
      state.referenceDicts ||= [];
      state.referenceDicts.unshift({
        id: uid("DICT"), name, version: ver, format: fmt, domainTag: domain,
        licenseType: lic, commercialAllowed: licRule.commercialAllowed,
        noticeRef: notice || "内部免填", nodes, sha256, status: "已发布", availability: "ACTIVE",
      });
      state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `上传并发布参考字典 ${name} ${ver}（${sha256.slice(0, 8)}）`, outcome: "成功" });
      done(`参考字典「${name} ${ver}」已免拆行校验并锁版发布（SHA-256: ${sha256.slice(0, 8)}…）`);
    });
  }
  function refsAllowed(x){
    return readable()&&!state.demoFlags.refLost&&x.purpose==="评测"&&x.allowed===state.currentRole&&!x.revoked&&currentAsset(x.asset)?.classification===x.level;
  }
  // Material lives outside session storage. A version switch drops the preview bytes.
  const materials=new Map();
  function reference(asset,code,bytes,version="v1",allowed="qa_auditor"){
    const digest=WalkthroughContracts.sha256(bytes),id=uid("REF");
    return {id,asset:asset.id,version:asset.version||"v1",code,revision:version,digest,length:bytes.byteLength,level:asset.classification,pii:asset.containsPii,allowed,purpose:"评测"};
  }
  // A-09: Restore cd06fa0 Sealed Reference header, danger badge, info alert & colored badges
  function renderReferencesInner(){
    const refs=state.records.filter(refsAllowed);
    if(!qualityRole()&&!roleIs("biz_owner")||state.demoFlags.refLost){
      return `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">独立封存参考资产（与执行输入严格分权隔离）</h2>
            ${badgeHtml("执行侧不可见 · AI 助手不可读","danger")}
          </div>
          <div class="alert alert-danger"><div>${esc(denied)}</div></div>
        </div>
      `;
    }
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">独立封存参考资产（${refs.length}）</h2>
            <div class="muted">仅限获准评测用途授权只读预览，预览字节不随版本切换写入会话存储，切换无权身份或撤权立即清空。</div>
          </div>
          <div class="header-actions">
            ${badgeHtml("执行侧不可见 · AI 助手不可读","danger")}
            ${button("+ 登记合成参考","regRef",qualityRole()?"":"需质量审核人",true)}
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>资产版本与样本</th><th>用途与合规范围</th><th>长度与指纹</th><th>参考版本</th><th>操作</th></tr></thead>
            <tbody>
              ${refs.map(r=>`
                <tr>
                  <td><strong>${esc(r.asset)} · ${esc(r.code)}</strong><div class="muted mono">资产版本 ${esc(r.version)}</div></td>
                  <td>
                    <div class="badge-group">
                      ${badgeHtml(r.purpose,"info")}
                      ${badgeHtml(r.level,classTone(r.level))}
                      ${badgeHtml(r.pii?"含敏感标记":"无敏感标记",r.pii?"danger":"success")}
                    </div>
                  </td>
                  <td class="mono col-nowrap">${r.length} 字节 · ${esc(r.digest.slice(0,8))}</td>
                  <td class="col-nowrap">${badgeHtml(r.revision,"primary")}</td>
                  <td class="col-actions">
                    <div class="tools" style="margin:0;">
                      ${button("只读预览","view"+r.id,"",true)}
                      ${button("基于此版新建修订","ref"+r.id,qualityRole()?"":"需质审")}
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
          ${!refs.length?`<div class="empty-state"><h4>暂无已登记的本角色可见参考</h4><p>可通过「登记合成参考」或在数据集批量导入中拆分金标列自动封存。</p></div>`:""}
        </div>
      </div>
    `;
  }
  function previewRef(x){
    if(!refsAllowed(x))return toast(denied);
    const bytes=materials.get(x.id);
    if(!bytes||WalkthroughContracts.sha256(bytes)!==x.digest)return toast("材料已清除或摘要不匹配，请重新登记");
    dialog("只读预览 · "+x.code,`<p>${esc(currentAsset(x.asset).name+" · "+x.version+" · "+x.revision)}</p><pre>${esc(new TextDecoder().decode(bytes))}</pre><code>${x.digest}</code><p>关联任务　${esc(state.tasks.filter(t=>!isTaskRevoked(t.id)&&referenceIds(t).includes(x.asset)).map(t=>t.id).join("、")||"无")}</p>`);
  }
  function registerRef(old){
    const assets=[...state.datasets,...state.caseSets].filter(x=>x.rows?.length||x.members?.length);
    dialog("登记合成参考 · 仅评测用途",grid(select("asset","固定资产版本",pairs(assets),old?.asset,true),select("sample","样本或成员",[], "",true),input("refVersion","参考版本",old?"":"v1","text",true),select("grant","本版授权",["",["qa_auditor","质量审核人"],["biz_owner","业务负责人"]],"",true),input("refFile","本地合成文本（2 MB 内）","","file",true))+'<p id="classInfo"></p>',"登记",async()=>{
      const x=currentAsset(val("asset")),f=by("refFile").files[0],code=val("sample"),ver=val("refVersion"),who=val("grant"),el=by("refFile");
      if(!x||!code||!ver||!who||!f||f.size>2097152||!f.size)return warn("请补全版本、授权与合成文件");
      const data=await f.arrayBuffer();
      if(!qualityRole()||!readable()||state.demoFlags.refLost||el!==by("refFile"))return;
      if(state.records.some(r=>r.asset===x.id&&r.code===code&&r.revision===ver))return warn("本样本参考版本重复");
      const r=reference(x,code,data,ver,who);materials.set(r.id,data);state.records.push(r);done("参考已登记，按新授权生效");
    });
    function update(){
      const x=currentAsset(val("asset"));
      if(!x)return;
      by("sample").innerHTML=(x.rows||x.members).map(m=>`<option>${esc(m.code)}</option>`).join("");
      if(old)by("sample").value=old.code;
      by("classInfo").textContent=x.classification+" · "+(x.containsPii?"含":"不含")+"个人信息或车内敏感标记";
    }
    update();on("asset",update,"onchange");if(old)by("asset").disabled=by("sample").disabled=true;
  }
  function register(c,back){
    dialog("登记固定程序清单",input("regVer","程序固定版本","","text",true)+input("regCodes","用例编号（逗号分隔）","","text",true),"登记并返回",()=>{
      if(!writable(c)||!val("regVer")||!/^[\w.@-]+$/.test(val("regVer"))||!val("regCodes"))return warn("请核对版本和用例编号");
      state.programs.push({id:val("regVer"),category:c.category,cases:val("regCodes").split(/[,，]/).map(code=>({code,title:code,input:code,steps:"执行",expected:"",matches:[code]}))});back();
    });
  }
  function definition(name,text){
    try{
      let data;
      if(/\.ya?ml$/i.test(name)){
        const lines=text.split(/\r?\n/).filter(l=>l.trim()&&!l.trim().startsWith("#"));
        const entries=lines.map(l=>{const m=l.match(/^([\w-]+):\s*(.*)$/);if(!m)throw Error();return [m[1],m[2].replace(/^['"]|['"]$/g,"")]});
        if(new Set(entries.map(e=>e[0])).size!==entries.length)throw Error();
        data=Object.fromEntries(entries);
      }else data=JSON.parse(text);
      if(!data||Array.isArray(data)||data.cases||!String(data.title||"").trim())throw Error();
      return {code:data.code,title:data.title,input:data.input,steps:data.steps,expected:data.expected,from:name};
    }catch{return {error:"需单条定义且标题必填",from:name};}
  }

  // A-05 & R-07 #3 & R-08 #3: Restore cd06fa0 in-page 4-step Three-Way Batch Import Wizard with real file/paste/zip/program parsing + red/blue dual check cards!
  let _biBook = null;
  function startBatchImport(csId, saved=null){
    if(!readable()||state.demoFlags.sourceLost||(saved&&saved.owner!==state.currentRole)){
      state.savedImportDraft=null;render();return toast(denied);
    }
    if(!writer())return toast(denied);
    if(saved&&!saved.reselect&&!writable(getCaseSet(saved.id),saved.row)){
      return dialog("原目标不可写",changed+"。原集未更改，可重新选择兼容草稿。","重新选择",()=>{
        closeModal();startBatchImport(null,{...saved,id:null,row:null,reselect:true});
      });
    }
    _biBook=null;
    const locked = csId ? getCaseSet(csId) : null;
    const srcMap = { "表格":"table", "定义文件":"definition_zip", "程序清单":"auto_program" };
    state.batchImportState = {
      step: saved ? 2 : 1,
      lockedId: locked?.id || null,
      targetMode: locked || saved?.id ? "existing" : "existing",
      targetId: locked?.id || saved?.id || state.caseSets.find(c=>writable(c))?.id || "",
      targetRow: locked?.row ?? saved?.row ?? state.caseSets.find(c=>writable(c))?.row ?? null,
      sourceType: saved ? (srcMap[saved.source] || saved.sourceType || "table") : "table",
      newMetaData: null,
      pasteText: saved?.pasteText || "",
      sheetNames: [],
      selectedSheet: "",
      headerRow: saved?.headerRow || 1,
      multiRowMode: Boolean(saved?.multi),
      skipExisting: Boolean(saved?.skip),
      programVer: saved?.program || "",
      parsed: saved?.parsed || null,
      definitions: saved?.definitions || null,
      mapping: saved?.mapping || {},
      rows: [],
      unsafe: false,
      warnMsg: "",
      writtenSummary: "",
      writtenTargetId: null,
      category: locked?.category || saved?.category || null,
    };
    recalcBatchImport(state.batchImportState);
    render();
  }
  const _importHeaderRules = [
    ["ref", /gold|reference|independent_ref|金标|答案|参考|真值|label|answer/i],
    ["code", /^code$|^source_case_id$|^sample_id$|编号/i],
    ["title", /^title$|标题/i],
    ["precondition", /precondition|前置条件/i],
    ["input_files", /input_files|input_attachments|输入文件|输入附件/i],
    ["input", /^input$|执行输入|^输入$/i],
    ["steps", /step|步骤/i],
    ["expected", /expected|预期/i],
    ["branches", /interaction_branches|branch|交互分支/i],
    ["recommended_metrics", /recommended_metrics|推荐指标/i],
    ["slice_tag", /slice_tag|业务切片|切片标签/i],
    ["context", /context|上下文/i],
  ];
  const _importRefRe = _importHeaderRules[0][1];
  function suggestImportMapping(headers, allowedKeys) {
    const used = new Set();
    const out = {};
    headers.forEach((h, i) => {
      let picked = "skip";
      for (const [k, re] of _importHeaderRules) {
        if (allowedKeys.includes(k) && re.test(String(h || "").trim())) {
          picked = k;
          break;
        }
      }
      if (picked !== "skip" && used.has(picked)) picked = "skip";
      if (picked !== "skip") used.add(picked);
      out[i] = picked;
    });
    return out;
  }
  const _caseChoices = [
    ["skip","忽略"],["code","编号"],["title","标题"],["expected","预期"],
    ["precondition","前置条件"],["input","执行输入"],["steps","步骤"],
    ["branches","交互分支"],["input_files","输入文件与角色"],
    ["ref","独立封存参考"],["recommended_metrics","推荐指标"],["context","上下文"]
  ];
  const _dsChoices = [
    ["skip","忽略"],["code","编号"],["input","执行输入"],["context","上下文"],
    ["input_files","输入附件"],["slice_tag","业务切片标签"],["ref","独立封存参考"]
  ];
  const _choiceLabelMap = Object.fromEntries([..._caseChoices, ..._dsChoices]);
  function importContentHash(m) {
    const { op, ref, _srcIdx, error, ...rest } = m || {};
    return hash(rest);
  }
  function recalcBatchImport(bi){
    bi.rows=[];bi.unsafe=false;bi.warnMsg="";bi.leakCols=[];bi.dupCols=[];
    bi.conflictMode ||= (bi.skipExisting ? "skip" : "update");
    const allowedKeys = _caseChoices.map(([k]) => k);
    let raw=[];
    if(bi.sourceType==="table" && bi.parsed){
      const suggested = suggestImportMapping(bi.parsed.headers, allowedKeys);
      const counts = new Map();
      const keys=bi.parsed.headers.map((h,i)=>{
        const k=bi.mapping[i] || suggested[i] || "skip";
        bi.mapping[i]=k;
        if(_importRefRe.test(h)&&!["ref","skip"].includes(k)) bi.leakCols.push(h);
        if(k!=="skip") counts.set(k,(counts.get(k)||0)+1);
        return k;
      });
      for (const [k, cnt] of counts.entries()) {
        if (cnt > 1) bi.dupCols.push(_choiceLabelMap[k] || k);
      }
      if (bi.leakCols.length || bi.dupCols.length) bi.unsafe = true;
      raw=bi.parsed.rows.map((r,idx)=>{
        const obj=Object.fromEntries(bi.parsed.headers.map((h,i)=>[keys[i],String(r[h]??"").trim()]).filter(([k])=>k!=="skip"));
        if(bi.rowEdits?.[idx]) Object.assign(obj, bi.rowEdits[idx]);
        obj._srcIdx = idx;
        return obj;
      });
    }else if(bi.definitions){
      raw=structuredClone(bi.definitions).map((d,idx)=>{
        if(bi.rowEdits?.[idx]) Object.assign(d, bi.rowEdits[idx]);
        d._srcIdx = idx;
        return d;
      });
    }
    const seen=new Map();
    const cur=bi.targetMode==="existing"?getCaseSet(bi.targetId):null;
    const srcLabel={table:"表格",definition_zip:"定义文件",auto_program:"程序清单"}[bi.sourceType];
    bi.rows=raw.filter((m,i)=>{
      m.from??=srcLabel;m.code=String(m.code||"").trim()||"AUTO-"+hash([i,m]).slice(0,10);
      for(const k of ["steps","input","title","expected"])m[k]=String(m[k]??"").trim();
      if(!m.title)m.error||="缺标题";
      if(seen.has(m.code)){
        if(bi.multiRowMode&&!m.error){const first=seen.get(m.code);first.steps+="\n"+m.steps;first.expected+="\n"+m.expected;return false;}
        m.error="批内重号，请改号或跳过";
      }
      seen.set(m.code,m);
      const prev=cur?.members.find(y=>y.code===m.code);
      if(m.error){
        m.op="隔离";
      }else if(prev){
        if(bi.conflictMode==="rename"){
          let seq=2;
          while(cur.members.some(y=>y.code===`${m.code}-R${seq}`)||seen.has(`${m.code}-R${seq}`)) seq++;
          m.code=`${m.code}-R${seq}`;
          m.op="新增";
        }else if(bi.skipExisting||bi.conflictMode==="skip"||prev.importHash===importContentHash(m)){
          m.op="跳过";
        }else{
          m.op="更新";
        }
      }else{
        m.op="新增";
      }
      return true;
    });
    if(bi.unsafe){
      bi.rows=[];
      const parts=[];
      if(bi.leakCols.length) parts.push(`封存参考防泄漏拦截：列「${bi.leakCols.join("、")}」含金标或参考答案，严禁映射到执行侧，请改选「独立封存参考」或「忽略」`);
      if(bi.dupCols.length) parts.push(`列映射重复冲突：目标「${bi.dupCols.join("、")}」被重复映射，请修改重复列或点击「一键按建议修复映射」`);
      bi.warnMsg=parts.join("；");
    }
  }
  function renderBatchImportWizard(){
    const bi=state.batchImportState;
    const steps=["选定目标集与来源","读取与列映射","统一核对处理表","写入完成"];
    const draftSets=state.caseSets.filter(c=>writable(c));
    const lockedSet=bi.lockedId?getCaseSet(bi.lockedId):null;
    const curTarget=lockedSet||(bi.targetMode==="existing"?getCaseSet(bi.targetId):null);
    const progs=state.programs.filter(p=>!curTarget||curTarget.category==="general"||p.category===curTarget.category);
    const choices=_caseChoices;
    let body="";
    if(bi.step===1){
      body=`
        <div class="card">
          <h3 class="card-title" style="margin-bottom:12px;">① 选定目标用例集与三路导入来源</h3>
          ${lockedSet ? `
            <div class="alert alert-info"><div>当前已锁定目标草稿集：<strong>${esc(lockedSet.name)} ${esc(lockedSet.version)}</strong>（${esc(frontLabelOf(lockedSet))}）</div></div>
          ` : `
            <div class="form-grid">
              <div class="form-field">
                <label for="bi-target-mode">写入目标</label>
                <select id="bi-target-mode">
                  <option value="existing" ${bi.targetMode==="existing"?"selected":""}>写入已有草稿用例集</option>
                  <option value="new" ${bi.targetMode==="new"?"selected":""}>导入时快速新建草稿用例集</option>
                </select>
              </div>
              ${bi.targetMode==="existing" ? `
                <div class="form-field">
                  <label for="bi-target-id">${reqLabel("选择已有草稿用例集",true)}</label>
                  <select id="bi-target-id" aria-required="true">
                    <option value="">请选择草稿用例集</option>
                    ${draftSets.map(c=>`<option value="${esc(c.id)}" ${bi.targetId===c.id?"selected":""}>${esc(c.name)} ${esc(c.version)}（${c.members.length} 条）</option>`).join("")}
                  </select>
                </div>
              ` : `<div></div>`}
            </div>
            ${bi.targetMode==="new" ? `<div style="margin:8px 0;padding:10px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface-subtle);">${fieldMeta(bi.newMetaData||{})}</div>` : ""}
          `}
          <div class="form-field" style="margin-top:10px;">
            <label>选择导入来源（三路共用同一张 5 列核对表）</label>
            <div class="grid-3">
              ${[
                {k:"table",t:"1. 表格（Excel / CSV / 粘贴飞书表）",d:"真实解析 .xlsx/.csv 或粘贴表格，支持选工作表、表头行、列映射编辑与金标防泄漏检查。"},
                {k:"definition_zip",t:"2. 定义文件（YAML / JSON / 混合 ZIP）",d:"一文件一例逐文件解析，混合 ZIP 中非法文件单独隔离、不阻断合法文件写入。"},
                {k:"auto_program",t:"3. 已登记自动化程序发现清单",d:"从已登记固定程序版本只读拉取发现清单（绝不执行脚本），直接进入核对表。"},
              ].map(s=>`
                <div class="option-card ${bi.sourceType===s.k?"selected":""}" data-bi-src="${s.k}">
                  <strong>${esc(s.t)}</strong>
                  <div class="muted" style="margin-top:4px;">${esc(s.d)}</div>
                </div>
              `).join("")}
            </div>
          </div>
          <div id="review-warning" class="reason" role="alert">${esc(bi.warnMsg)}</div>
        </div>
      `;
    }else if(bi.step===2){
      const usedCounts={};
      Object.values(bi.mapping||{}).forEach(k=>{if(k&&k!=="skip")usedCounts[k]=(usedCounts[k]||0)+1;});
      body=`
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <h3 class="card-title" style="margin:0;">② 读取来源与字段映射 ${askAiBtn("列映射与导入规则")}</h3>
            <div class="tools" style="margin:0;">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-dl-cases-csv">下载标准表格模板（CSV）</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-dl-cases-json">下载定义文件模板（JSON）</button>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-bi-reselect-file">重选文件（保留目标集）</button>
            </div>
          </div>
          <div class="muted" style="margin-bottom:10px;">仅用合成材料，刷新重置；离线原型单批上限 500 行 / 2 MB（生产平台单批基线 ≥ 2,000 条）。附件与参考引用严禁填写公网链接。</div>
          ${bi.sourceType==="table" ? `
            ${state.aiEnabled ? `
              <div class="ai-card">
                <div class="ai-card-header">
                  <span class="ai-badge">✦ 智能列映射与防泄漏提示</span>
                  <span class="muted" style="font-size:12px;">自动对齐 10 列标准模板并拦截金标误映射</span>
                </div>
                <div class="muted">检测到 <span class="mono">gold / 参考答案</span> 类表头自动推荐映射到「独立封存参考」；标准 10 列模板（含前置条件、交互分支、输入文件与角色、推荐指标）一键零冲突自动对齐。</div>
              </div>
            ` : ""}
            <div class="form-grid">
              ${input("file","上传表格文件（.xlsx / .csv）","","file")}
              <div class="form-grid" style="margin:0;">
                ${select("sheet","工作表",bi.sheetNames.length?bi.sheetNames:[["","（上传工作簿后可选）"]],bi.selectedSheet)}
                ${input("header","表头行",bi.headerRow,"number")}
              </div>
            </div>
            <label class="field" style="margin:8px 0;">粘贴表格或逐行数据（TSV / CSV）<textarea id="paste" placeholder="例如：code,title,input,steps,expected">${esc(bi.pasteText)}</textarea></label>
            <div class="tools">${tick("multi","同编号多行步骤合并",bi.multiRowMode)} ${tick("skip","跳过已有编号",bi.skipExisting)}</div>
            ${bi.parsed?.headers?.length ? `
              <div class="fieldset-box">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                  <div class="fieldset-title" style="margin:0;">列映射编辑（共 ${bi.parsed.headers.length} 列，可逐列调整）</div>
                  <button type="button" class="btn btn-workflow-save btn-sm" id="btn-bi-autofix-map">一键按建议修复映射</button>
                </div>
                <div id="mapping" class="fields">
                  ${bi.parsed.headers.map((h,i)=>{
                    const k=bi.mapping[i]||"skip";
                    const leak=_importRefRe.test(h)&&!["ref","skip"].includes(k);
                    const dup=k!=="skip"&&(usedCounts[k]||0)>1;
                    return `<label class="field">${esc(h)}<select id="col${i}" aria-invalid="${leak||dup}">${choices.map(([v,lbl])=>`<option value="${v}" ${v===k?"selected":""}>${lbl}</option>`).join("")}</select>${leak?`<span class="field-err-msg">金标/参考列禁映至执行侧</span>`:dup?`<span class="field-err-msg">映射目标重复冲突</span>`:""}</label>`;
                  }).join("")}
                </div>
              </div>
            ` : ""}
          ` : bi.sourceType==="definition_zip" ? `
            ${input("file","上传定义文件（.yaml / .json / 混合 .zip）","","file")}
            <div class="tools">${tick("skip","跳过已有编号",bi.skipExisting)}</div>
            ${bi.definitions ? `<div class="alert alert-info"><div>已解析 <strong>${bi.definitions.length}</strong> 份定义文件（合法 ${bi.rows.filter(r=>!r.error).length} 份 · 隔离 ${bi.rows.filter(r=>r.error).length} 份），点击下一步进入统一核对处理表。</div></div>` : ""}
          ` : `
            ${progs.length ? `
              <div style="max-width:440px;">${select("programVer","已登记固定程序版本（只读发现，不执行脚本）",progs.map(p=>[p.id,`${p.id}（${p.cases.length} 条入口）`]),bi.programVer||progs[0].id)}</div>
              <div class="alert alert-info" style="margin-top:8px;"><div>已从固定版本清单读取 <strong>${bi.rows.length}</strong> 条入口，点击下一步进入统一核对处理表。</div></div>
            ` : `<div class="alert alert-warning"><div>当前适用范围下暂无已登记程序清单。</div><button type="button" class="btn btn-primary btn-sm" id="regProgram">登记程序清单</button></div>`}
          `}
          ${bi.unsafe ? `
            <div class="alert alert-danger" style="margin-top:8px;">
              <div><strong>规则检查阻断：</strong>${esc(bi.warnMsg)}</div>
              <div class="tools" style="margin:0;">
                <button type="button" class="btn btn-primary btn-sm" id="btn-bi-autofix-map-2">一键按建议修复映射</button>
                ${askAiBtn("解决列映射冲突与防泄漏拦截")}
              </div>
            </div>
          ` : ""}
          <div id="review-warning" class="reason" role="alert">${!bi.unsafe?esc(bi.warnMsg):""}</div>
        </div>
      `;
    }else if(bi.step===3){
      const addCnt=bi.rows.filter(r=>r.op==="新增").length;
      const updCnt=bi.rows.filter(r=>r.op==="更新").length;
      const skipCnt=bi.rows.filter(r=>r.op==="跳过").length;
      const badCnt=bi.rows.filter(r=>r.op==="隔离").length;
      const validCnt=bi.rows.filter(r=>!r.error).length;
      const gapCnt=bi.rows.filter(r=>!r.error&&gaps(r).length>0).length;
      body=`
        <div class="dual-check-grid">
          <div class="card" style="margin:0;border-color:${badCnt||gapCnt?"#fde68a":"#86efac"};">
            <strong style="font-size:13.5px;">规则检查（决定放行与隔离）</strong>
            <div class="muted" style="margin-top:4px;">新增 <strong>${addCnt}</strong> · 更新 <strong>${updCnt}</strong> · 跳过 <strong>${skipCnt}</strong> · 错误隔离 <strong>${badCnt}</strong>${gapCnt?` · 缺预期/缺项 <strong>${gapCnt}</strong>`:""}。</div>
            <div class="muted" style="margin-top:4px;font-size:12px;">区分规则：① 结构错误/重号/防泄漏为硬拦截（单独隔离，不阻断有效行先写入）；② 缺步骤/预期允许写入草稿并标结构缺口，仅送签发布时拦截。</div>
          </div>
          ${state.aiEnabled ? `
            <div class="ai-card" style="margin:0;">
              <strong style="font-size:13.5px;color:var(--ai);">✦ 智能检查发现（只提示不改门禁）</strong>
              <div class="muted" style="margin-top:4px;">${badCnt||gapCnt ? `检测到 ${badCnt} 条隔离异常行与 ${gapCnt} 条缺预期／缺项行；可在下方行内修补或先写入 ${validCnt} 条有效行并导出坏行修订。` : "全部字段结构完整、无缺项且无参考泄漏风险，可直接确认写入目标草稿集。"}</div>
            </div>
          ` : `<div class="card" style="margin:0;"><span class="muted">AI 检查已关闭（手动降级模式），仅展示权威规则检查结果。</span></div>`}
        </div>
        <div class="card" id="reviewRows">
          <div class="card-header">
            <h3 class="card-title" style="margin:0;">③ 三路统一核对处理表（处理｜用例编号｜标题｜来自｜缺什么｜快捷脱困）</h3>
            <div class="tools" style="margin:0;">
              <label style="font-size:12.5px;display:inline-flex;align-items:center;gap:6px;">重号冲突策略
                <select id="bi-conflict-mode" style="padding:4px 8px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;">
                  <option value="update" ${bi.conflictMode==="update"?"selected":""}>更新已有</option>
                  <option value="skip" ${bi.conflictMode==="skip"?"selected":""}>跳过已有</option>
                  <option value="rename" ${bi.conflictMode==="rename"?"selected":""}>改号新增</option>
                </select>
              </label>
              ${badCnt>0?`<button type="button" class="btn btn-secondary btn-sm" id="btn-bi-export-errors">导出 ${badCnt} 条错误行 CSV</button>`:""}
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>处理</th><th>用例编号</th><th>标题</th><th>来自</th><th>缺什么</th><th>行内处理</th></tr></thead>
              <tbody>
                ${bi.rows.map((r,ri)=>`
                  <tr>
                    <td class="col-nowrap">${badgeHtml(r.op,r.op==="新增"?"success":r.op==="更新"?"info":r.op==="跳过"?"neutral":"danger")}</td>
                    <td class="mono col-nowrap">${esc(r.code)}</td>
                    <td><strong>${esc(r.title||"（空）")}</strong></td>
                    <td class="muted">${esc(r.from)}</td>
                    <td class="muted">${esc(r.error||gaps(r).join("、")||"—")}</td>
                    <td class="col-nowrap">
                      ${r.error?.includes("重号")?`<button type="button" class="text-btn" data-bi-renumber="${r._srcIdx}">一键顺延改号</button>`:""}
                      ${r.error?.includes("缺标题")?`<button type="button" class="text-btn" data-bi-fix-title="${r._srcIdx}">行内补标题</button>`:""}
                      ${!r.error?"<span class='muted'>可写入</span>":""}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div id="review-warning" class="reason" role="alert">${esc(bi.warnMsg)}</div>
        </div>
      `;
    }else{
      body=`
        <div class="card">
          <div class="alert alert-success"><div><strong>批量写入完成！</strong>${esc(bi.writtenSummary)}</div></div>
          <button type="button" class="btn btn-primary" id="btn-bi-finish">进入该用例集详情查看成员</button>
        </div>
      `;
    }
    const validWriteCnt=bi.rows.filter(r=>!r.error).length;
    const isolatedCnt=bi.rows.filter(r=>r.error).length;
    return `
      <div class="card" style="background:var(--surface-subtle);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <strong>三路批量导入向导</strong>
          <div class="tools" style="margin:0;">
            ${bi.step<4?`<button type="button" class="btn btn-workflow-save btn-sm" id="pause">💾 保存进度，稍后继续</button>`:""}
            <button type="button" class="btn btn-workflow-back btn-sm" id="btn-bi-cancel">← 返回用例集</button>
          </div>
        </div>
        <div class="stepper stepper-4">
          ${steps.map((s,i)=>`<div class="step-item ${bi.step===i+1?"active":(i+1<bi.step?"done":"")}"><span class="step-num">${i+1<bi.step?"✓ ":""}步骤 ${i+1}</span><span class="step-name">${esc(s)}</span></div>`).join("")}
        </div>
        ${body}
        ${bi.step<4 ? `
          <div class="wizard-footer">
            <div class="tools" style="margin:0;">
              <button type="button" class="btn btn-secondary" id="btn-bi-prev" ${bi.step<=1?"disabled":""}>← 上一步</button>
              <button type="button" class="btn btn-workflow-back btn-sm" id="btn-bi-cancel-foot">← 返回用例集</button>
            </div>
            <div class="tools" style="margin:0;">
              <button type="button" class="btn btn-workflow-save btn-sm" id="pause-foot">💾 保存进度，稍后继续</button>
              <button type="button" class="btn btn-primary" id="btn-bi-next" ${(bi.step===2&&(bi.unsafe||!bi.rows.length))||(bi.step===3&&!validWriteCnt)?"disabled":""}>${bi.step===3?(isolatedCnt?`先写入 ${validWriteCnt} 条有效行（隔离 ${isolatedCnt} 条）`:"确认写入合法用例"):"下一步 →"}</button>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }
  function downloadTemplateFile(filename, content, mime = "text/plain;charset=utf-8") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`已生成标准模板文件：${filename}`);
  }
  function bindBatchImportWizard(){
    const bi=state.batchImportState;
    if(!bi)return;
    on("btn-dl-cases-csv", () => downloadTemplateFile(
      "cases-standard-template.csv",
      "\uFEFFsource_case_id,title,expected,precondition,input,steps,interaction_branches,input_files,independent_ref,recommended_metrics\nCASE-TPL-01,合同违约金条款核对,准确输出违约金上限并附页码依据,已上传待审合同文本,核对合同第 4 页违约金条款,1. 定位条款；2. 核对数值,\"澄清,拒绝\",contract.pdf:待审材料,REF-LIB-02@v1.0,M-FACT\n",
      "text/csv;charset=utf-8"
    ));
    on("btn-dl-cases-json", () => downloadTemplateFile(
      "case-def-v1-template.json",
      JSON.stringify({
        schema_version: "case-def/v1",
        source_case_id: "CASE-JSON-01",
        title: "文档关键数值核对示例",
        expected: "提取关键数值并与规范一致，无占位符残留",
        precondition: "受控合成测试环境",
        input: "核对总布置评审文档中的轴距与整备质量",
        steps: ["读取输入文档", "提取并核对关键数值"],
        interaction_branches: ["澄清", "拒绝"],
        input_files: [{ path: "attachments/norm.pdf", role: "规范" }],
        independent_refs: ["REF-LIB-01@v1.0"],
        recommended_metrics: ["M-FACT"]
      }, null, 2),
      "application/json;charset=utf-8"
    ));
    const cancel=()=>{state.batchImportState=null;_biBook=null;render();};
    on("btn-bi-cancel",cancel);
    on("btn-bi-cancel-foot",cancel);
    on("btn-bi-finish",()=>{
      if(bi.writtenTargetId){state.selectedCaseSetId=bi.writtenTargetId;state.caseSetView="detail";}
      state.batchImportState=null;_biBook=null;render();
    });
    const doPause=()=>{
      const cur=bi.lockedId?getCaseSet(bi.lockedId):(bi.targetMode==="existing"?getCaseSet(bi.targetId):null);
      if(!cur||!readable()||state.demoFlags.sourceLost)return toast("请先选择有权访问的草稿用例集再保存断点");
      state.savedImportDraft=structuredClone({
        owner:state.currentRole,id:cur.id,row:cur.row,category:cur.category,
        sourceType:bi.sourceType,mapping:bi.mapping,parsed:bi.parsed,definitions:bi.definitions,
        pasteText:bi.pasteText,headerRow:bi.headerRow,multi:bi.multiRowMode,skip:bi.skipExisting,program:bi.programVer
      });
      state.batchImportState=null;_biBook=null;render();toast("已保存导入断点，未写入成员");
    };
    on("pause",doPause);
    on("pause-foot",doPause);
    if(bi.step===1){
      if(bi.targetMode==="new") bindFieldMeta();
      on("bi-target-mode",()=>{bi.targetMode=val("bi-target-mode");render();},"onchange");
      on("bi-target-id",()=>{const c=getCaseSet(val("bi-target-id"));bi.targetId=val("bi-target-id");bi.targetRow=c?.row??null;bi.category=c?.category||null;},"onchange");
      all("[data-bi-src]").forEach(el=>el.onclick=()=>{
        bi.sourceType=el.dataset.biSrc;bi.parsed=null;bi.definitions=null;bi.mapping={};bi.rows=[];_biBook=null;
        if(bi.sourceType==="auto_program"){
          const cur=bi.lockedId?getCaseSet(bi.lockedId):getCaseSet(bi.targetId);
          const progs=state.programs.filter(p=>!cur||cur.category==="general"||p.category===cur.category);
          if(progs.length){bi.programVer=progs[0].id;bi.definitions=progs[0].cases;recalcBatchImport(bi);}
        }
        render();
      });
      on("btn-bi-next",()=>{
        if(!bi.lockedId){
          if(bi.targetMode==="new"){
            const d=meta();if(!d)return;
            bi.newMetaData=d;bi.category=d.category;
          }else{
            const c=getCaseSet(bi.targetId);
            if(!c||!writable(c)){bi.warnMsg="请选择有效的草稿用例集";render();return;}
            bi.targetRow=c.row;bi.category=c.category;
          }
        }
        if(bi.sourceType==="auto_program"){
          const cur=bi.lockedId?getCaseSet(bi.lockedId):getCaseSet(bi.targetId);
          const progs=state.programs.filter(p=>!cur||cur.category==="general"||p.category===cur.category);
          if(progs.length){bi.programVer=bi.programVer||progs[0].id;bi.definitions=(progs.find(p=>p.id===bi.programVer)||progs[0]).cases;recalcBatchImport(bi);}
        }
        bi.warnMsg="";bi.step=2;render();
      });
    }else if(bi.step===2){
      on("btn-bi-prev",()=>{bi.step=1;render();});
      on("btn-bi-next",()=>{recalcBatchImport(bi);if(bi.unsafe||!bi.rows.length)return;bi.step=3;render();});
      const parseTable=()=>{
        bi.parsed=null;bi.mapping={};bi.warnMsg="";bi.rowEdits={};
        try{
          const n=Number(val("header")||bi.headerRow||1);
          if(!Number.isInteger(n)||n<1)throw Error("表头行须为正整数");
          bi.headerRow=n;
          if(_biBook){
            const cells=_biBook.read(val("sheet")||bi.selectedSheet).filter(x=>x.number>=n);
            if(cells.some(x=>x.formulas.length))throw Error("请把公式转为值");
            bi.parsed=CaseFileImport.table(cells.map(r=>r.values));
          }else if(bi.pasteText.trim()){
            const cleanText=bi.pasteText.replace(/^\uFEFF/,"");
            bi.parsed=CaseFileImport.parse(cleanText.split(/\r?\n/).slice(n-1).join("\n"));
          }
          recalcBatchImport(bi);
        }catch(e){bi.warnMsg="解析失败，请检查表头与文件格式";recalcBatchImport(bi);}
        render();
      };
      const doAutoFixMap=()=>{
        if(!bi.parsed?.headers?.length)return;
        bi.mapping=suggestImportMapping(bi.parsed.headers,_caseChoices.map(([k])=>k));
        recalcBatchImport(bi);render();toast("已按标准规则一键修复列映射冲突与防泄漏映射");
      };
      on("btn-bi-autofix-map",doAutoFixMap);
      on("btn-bi-autofix-map-2",doAutoFixMap);
      on("btn-bi-reselect-file",()=>{
        _biBook=null;bi.parsed=null;bi.definitions=null;bi.mapping={};bi.rows=[];bi.pasteText="";bi.sheetNames=[];bi.selectedSheet="";bi.warnMsg="";bi.rowEdits={};
        render();toast("已清空待读文件，目标草稿集保持不变，可重新上传或粘贴");
      });
      on("paste",()=>{bi.pasteText=by("paste").value;_biBook=null;bi.sheetNames=[];parseTable();},"oninput");
      on("sheet",()=>{bi.selectedSheet=val("sheet");parseTable();},"onchange");
      on("header",()=>{bi.headerRow=Number(val("header"))||1;parseTable();},"onchange");
      on("multi",()=>{bi.multiRowMode=by("multi").checked;recalcBatchImport(bi);render();},"onchange");
      on("skip",()=>{bi.skipExisting=by("skip").checked;recalcBatchImport(bi);render();},"onchange");
      on("mapping",()=>{
        (bi.parsed?.headers||[]).forEach((_,i)=>{if(by("col"+i))bi.mapping[i]=val("col"+i);});
        recalcBatchImport(bi);render();
      },"onchange");
      on("programVer",()=>{
        bi.programVer=val("programVer");
        bi.definitions=state.programs.find(p=>p.id===bi.programVer)?.cases||[];
        recalcBatchImport(bi);render();
      },"onchange");
      on("regProgram",()=>{
        const cur=bi.lockedId?getCaseSet(bi.lockedId):getCaseSet(bi.targetId);
        if(!cur)return toast("请先选择已有草稿用例集");
        register(cur,()=>{bi.definitions=state.programs.at(-1)?.cases||[];bi.programVer=state.programs.at(-1)?.id||"";recalcBatchImport(bi);render();});
      });
      on("file",async()=>{
        const f=by("file").files[0];if(!f)return;
        try{
          if(f.size>2097152)throw Error();
          const bytes=await f.arrayBuffer();
          if(bi.sourceType==="definition_zip"){
            const content=/\.zip$/i.test(f.name)?await CaseFileImport.unzip(bytes,true):{[f.name]:new TextDecoder().decode(bytes)};
            bi.definitions=Object.entries(content).map(([k,v])=>definition(k,v));
            if(!bi.definitions.length)throw Error();
            recalcBatchImport(bi);render();
          }else if(/\.xlsx$/i.test(f.name)){
            _biBook=await CaseFileImport.openWorkbook(bytes);
            bi.sheetNames=_biBook.names;bi.selectedSheet=_biBook.names[0]||"";bi.pasteText="";
            parseTable();
          }else{
            _biBook=null;bi.sheetNames=[];bi.pasteText=new TextDecoder().decode(bytes);
            parseTable();
          }
        }catch{bi.warnMsg="无法读取文件，未写入。请检查格式和大小";render();}
      },"onchange");
    }else if(bi.step===3){
      on("btn-bi-prev",()=>{bi.step=2;render();});
      on("bi-conflict-mode",()=>{
        bi.conflictMode=val("bi-conflict-mode");
        bi.skipExisting=bi.conflictMode==="skip";
        recalcBatchImport(bi);render();
      },"onchange");
      on("btn-bi-export-errors",()=>{
        const badRows=bi.rows.filter(r=>r.error);
        if(!badRows.length)return toast("当前无隔离错误行");
        const csvLines=[
          "code,title,input,steps,expected,校验失败原因,修改建议",
          ...badRows.map(r=>{
            const advice=r.error.includes("重号")?"修改为唯一用例编号或在核对表点击「一键顺延改号」":"补充完整用例标题后重新上传";
            return [r.code,r.title,r.input,r.steps,r.expected,r.error,advice].map(v=>`"${String(v||"").replace(/"/g,'""')}"`).join(",");
          })
        ];
        downloadTemplateFile("cases-import-errors.csv","\uFEFF"+csvLines.join("\n")+"\n","text/csv;charset=utf-8");
      });
      all("[data-bi-renumber]").forEach(btn=>{
        btn.onclick=()=>{
          const idx=Number(btn.dataset.biRenumber);
          const row=bi.rows.find(r=>r._srcIdx===idx);
          if(!row)return;
          bi.rowEdits||={};
          const base=String(row.code||"CASE").replace(/-R\d+$/,"");
          let seq=2;
          const allCodes=new Set(bi.rows.map(r=>r.code));
          while(allCodes.has(`${base}-R${seq}`)) seq++;
          bi.rowEdits[idx]={...(bi.rowEdits[idx]||{}),code:`${base}-R${seq}`};
          recalcBatchImport(bi);render();toast(`已顺延改号为 ${base}-R${seq}`);
        };
      });
      all("[data-bi-fix-title]").forEach(btn=>{
        btn.onclick=()=>{
          const idx=Number(btn.dataset.biFixTitle);
          const row=bi.rows.find(r=>r._srcIdx===idx);
          if(!row)return;
          bi.rowEdits||={};
          bi.rowEdits[idx]={...(bi.rowEdits[idx]||{}),title:`补齐标题 · ${row.code}`};
          recalcBatchImport(bi);render();toast(`已为 ${row.code} 补齐标题，可继续调整后写入`);
        };
      });
      on("btn-bi-next",()=>{
        if(!readable()||state.demoFlags.sourceLost){state.savedImportDraft=null;state.batchImportState=null;render();return toast(denied);}
        if(!writer()||state.demoFlags.versionChanged){bi.warnMsg=changed;render();return;}
        recalcBatchImport(bi);
        if(bi.unsafe||!bi.rows.some(r=>!r.error))return;
        let target=bi.lockedId?getCaseSet(bi.lockedId):(bi.targetMode==="existing"?getCaseSet(bi.targetId):newSet(bi.newMetaData));
        if(bi.targetMode==="existing"&&!writable(target,bi.targetRow)){bi.warnMsg=changed;render();return;}
        const refs=[], members=structuredClone(target.members||[]);
        for(const rawRow of bi.rows){
          const {op,ref,_srcIdx,branches,input_files,recommended_metrics,...m}=rawRow;
          if(!["新增","更新"].includes(op))continue;
          const prev=members.find(z=>z.code===m.code);
          const elems=new Set(prev?.elements||["basic"]);
          const branchList=branches?String(branches).split(/[,，、;；]/).map(s=>s.trim()).filter(Boolean):[];
          if(branchList.length) elems.add("multi_turn");
          const attList=input_files?String(input_files).split(/[,，;；]/).map(s=>s.trim()).filter(Boolean).map(s=>{const [fn,rl]=s.split(/[:：]/);return {name:fn.trim(),size:"导入引用",role:(rl||"待审材料").trim(),source:"导入声明"};}):[];
          if(attList.length) elems.add("tool_file");
          const recM=recommended_metrics?String(recommended_metrics).split(/[,，、;；]/).map(s=>s.trim()).filter(Boolean):[];
          if(recM.length) elems.add("rec_metrics");
          const rec={
            ...prev,...m,
            member_id:prev?.member_id||uid("M"),importHash:importContentHash(rawRow),
            elements:Array.from(elems),
            ...(branchList.length?{multiTurn:{branches:branchList,script:""}}:{}),
            ...(attList.length?{attachments:attList}:{}),
            ...(recM.length?{recommendedMetrics:recM}:{}),
            execMode:prev?.automationRef?"待试跑":"人工执行",aiConfirmed:false,missing_fields:[]
          };
          if(prev)Object.assign(prev,rec);else members.push(rec);
          if(ref){const bytes=new TextEncoder().encode(ref);refs.push([reference(target,m.code,bytes,"v"+(1+(target.row||0))),bytes]);}
        }
        if(refs.length&&state.demoFlags.refFail){bi.warnMsg="封存失败，用例与参考均未写入";render();return;}
        if(bi.rows.every(r=>r.error||r.op==="跳过")){
          bi.writtenSummary="同批重复提交，新增 0 条。";bi.writtenTargetId=target.id;bi.step=4;render();return;
        }
        target.members=members;
        if(!getCaseSet(target.id))state.caseSets.unshift(target);
        invalidate(target,"三路批量导入");
        refs.forEach(([r,b])=>{materials.set(r.id,b);state.records.push(r);});
        state.savedImportDraft=null;
        bi.writtenTargetId=target.id;
        bi.writtenSummary=`已写入「${target.name}」· 新增 ${bi.rows.filter(r=>r.op==="新增").length} · 更新 ${bi.rows.filter(r=>r.op==="更新").length} · 隔离 ${bi.rows.filter(r=>r.op==="隔离").length} · 封存参考 ${refs.length}`;
        bi.step=4;render();
      });
    }
  }
  function importer(locked,ds=false,saved=null){
    if(!ds) return startBatchImport(locked?.id||null, saved);
    if(!readable()||state.demoFlags.sourceLost){return done(denied);}
    if(!writer())return toast(denied);
    let book,parsed=null,rows=[],mapping={},generation=0;
    const template="sample_id,input,context,input_attachments,slice_tag,gold_answer_page\nD-01,核对合同第 4 页违约金上限,标准采购合同节选,contract-demo.pdf,合同审查,第 4 页上限 200 万元";
    const link=(ext,s)=>`<a download="dataset-template.${ext}" href="data:text/plain;charset=utf-8,${encodeURIComponent(s)}">下载 ${ext} 模板</a>`;
    dialog("批量导入数据集",`
      <div class="muted" style="margin-bottom:8px;">仅用合成材料，刷新重置。每批最多 500 行、文件 2 MB。首屏仅需填写数据集名称，高频合规属性已默认预填并折叠。</div>
      ${state.aiEnabled ? `<div class="ai-card"><div class="ai-card-header"><span class="ai-badge">✦ 智能列映射与防泄漏提示</span></div><div class="muted">检测到 <span class="mono">gold / 参考答案</span> 表头自动推荐映射至「独立封存参考」，误映到执行输入将整批阻断；标准 6 列数据集模板（含输入附件与业务切片标签）自动零冲突对齐。</div></div>` : ""}
      ${fieldMeta()}
      ${bar(link("csv","\uFEFF"+template),link("jsonl",JSON.stringify(CaseFileImport.parse(template).rows[0])),`<button type="button" class="btn btn-workflow-save btn-sm" id="btn-ds-autofix-map">一键按建议修复映射</button>`)}
      <div id="uploads">${input("file","表格或定义文件（.xlsx / .csv / .jsonl）","","file")}
      <div id="sheetOptions">${grid(select("sheet","工作表",[]),input("header","表头行",1,"number"))}
      <label class="field">粘贴表格或逐行数据<textarea id="paste"></textarea></label></div></div>
      <div id="mapping" class="fields"></div>
      <div id="reviewRows" aria-live="polite"></div>
    `,"确认写入草稿数据集",commit);
    bindFieldMeta();
    function columns(){
      const choices=_dsChoices;
      const suggested=suggestImportMapping(parsed?.headers||[],choices.map(([k])=>k));
      by("mapping").innerHTML=(parsed?.headers||[]).map((h,i)=>{
        return select("col"+i,h,choices,mapping[i]||suggested[i]||"skip");
      }).join("");
      calculate();
    }
    on("btn-ds-autofix-map",()=>{
      if(!parsed?.headers?.length)return toast("请先上传或粘贴数据集表格");
      mapping=suggestImportMapping(parsed.headers,_dsChoices.map(([k])=>k));
      columns();toast("已按建议修复数据集列映射");
    });
    function calculate(){
      rows=[];warn("");let unsafe=false;const leakCols=[],dupCols=[];
      if(parsed){
        const counts=new Map();
        const keys=parsed.headers.map((h,i)=>{
          const k=val("col"+i);mapping[i]=k;
          if(k!=="skip") counts.set(k,(counts.get(k)||0)+1);
          return k;
        });
        keys.forEach((k,i)=>{
          const h=parsed.headers[i];
          const leak=_importRefRe.test(h)&&!["ref","skip"].includes(k);
          const dup=k!=="skip"&&(counts.get(k)||0)>1;
          by("col"+i)?.setAttribute("aria-invalid",String(leak||dup));
          if(leak){leakCols.push(h);unsafe=true;}
          if(dup){dupCols.push(_choiceLabelMap[k]||k);unsafe=true;}
        });
        rows=parsed.rows.map(r=>Object.fromEntries(parsed.headers.map((h,i)=>[keys[i],String(r[h]??"").trim()]).filter(([k])=>k!=="skip")));
      }
      const seen=new Map();
      rows=rows.filter((m,i)=>{
        m.from??="表格";m.code=String(m.code||"").trim()||"AUTO-"+hash([i,m]).slice(0,10);
        for(const k of ["input","context"])m[k]=String(m[k]??"").trim();
        if(!m.input)m.error||="输入为空";
        if(seen.has(m.code))m.error="批内重号，请改号或跳过";
        seen.set(m.code,m);
        m.op=m.error?"隔离":"新增";
        return true;
      });
      if(unsafe){
        rows=[];
        const msgs=[];
        if(leakCols.length) msgs.push(`封存参考防泄漏拦截：列「${leakCols.join("、")}」禁映至执行侧，请改选「独立封存参考」或「忽略」`);
        if(dupCols.length) msgs.push(`列映射重复冲突：目标「${[...new Set(dupCols)].join("、")}」不可重复`);
        warn(msgs.join("；"));
      }
      by("review-submit").disabled=!rows.some(m=>!m.error);
      by("reviewRows").innerHTML=`<p>${["新增","更新","跳过","隔离"].map(op=>op+" "+rows.filter(m=>m.op===op).length).join(" · ")}</p>`+table("处理|样本编号|输入|来自|缺什么",rows.map(m=>[badgeHtml(m.op,m.op==="新增"?"success":"danger"),esc(m.code),esc(m.input),esc(m.from),esc(m.error||"—")]));
    }
    function parse(){
      parsed=null;mapping={};
      try{
        const n=Number(val("header"));if(!Number.isInteger(n)||n<1)throw Error("表头行须为正整数");
        if(book){
          const cells=book.read(val("sheet")).filter(x=>x.number>=n);
          if(cells.some(x=>x.formulas.length))throw Error("请把公式转为值");
          parsed=CaseFileImport.table(cells.map(r=>r.values));
        }else if(val("paste")) parsed=CaseFileImport.parse(val("paste").replace(/^\uFEFF/,"").split(/\r?\n/).slice(n-1).join("\n"));
        columns();
      }catch(e){columns();warn("解析失败，请检查表头与文件格式");}
    }
    on("mapping",calculate,"onchange");on("sheet",parse,"onchange");on("header",parse,"oninput");
    on("paste",()=>{generation++;book=null;by("file").value="";by("sheet").innerHTML="";parse();},"oninput");
    on("file",async()=>{
      const f=by("file").files[0],token=++generation,owner=by("file");
      parsed=book=null;by("paste").value="";by("sheet").innerHTML="";columns();
      if(!f)return;
      try{
        if(f.size>2097152)throw Error();
        const bytes=await f.arrayBuffer();
        const content=/\.xlsx$/i.test(f.name)?await CaseFileImport.openWorkbook(bytes):new TextDecoder().decode(bytes);
        if(owner!==by("file")||generation!==token)return;
        if(typeof content==="string")by("paste").value=content;else{book=content;book.names.forEach(n=>by("sheet").add(new Option(n,n)));}
        parse();
      }catch{if(owner===by("file")&&token===generation)warn("无法读取文件，未写入。请检查格式和大小");}
    },"onchange");
    columns();
    function commit(){
      if(!readable()||state.demoFlags.sourceLost)return done(denied);
      if(!writer()||state.demoFlags.versionChanged)return warn(changed);
      calculate();if(!rows.some(m=>!m.error))return;
      const data=meta();if(!data)return;
      const batch=hash([data,rows]);
      if(state.datasets.some(x=>x.batch===batch))return warn("同批次已处理，新增 0");
      const x={...data,id:uid("DS"),version:"v1",status:"草稿",batch,rows:[],mappingCols:[]};
      const refs=[];
      for(const {op,ref,...m} of rows){
        if(op!=="新增")continue;
        x.rows.push(m);
        if(ref){const bytes=new TextEncoder().encode(ref);refs.push([reference(x,m.code,bytes,"v1"),bytes]);}
      }
      if(refs.length&&state.demoFlags.refFail)return warn("封存失败，样本与参考均未写入");
      x.samples=x.rows.length;stamp(x);state.datasets.unshift(x);
      refs.forEach(([r,b])=>{materials.set(r.id,b);state.records.push(r);});
      done("已写入草稿数据集 "+x.name+" · "+by("reviewRows").firstChild.textContent+" · 封存 "+refs.length);
    }
  }
  // A-04 & A-09 & B-04 & R-01: Restore cd06fa0 Objects page (domain isolation alert, colored badges, enterprise Agent count excluding RAG) + <=3 required registration form with collapsible access config!
  function selfServiceHost() {
    return {
      getState: () => state,
      getRole: getRoleObj,
      openModal,
      closeModal,
      render,
      toast,
      startNewTask,
      openObjectForm: () => objectForm(),
      syncSuiteInheritance
    };
  }
  function renderObjectsInner(){
    if (window.AI_EVAL_SELF_SERVICE && window.AI_EVAL_SELF_SERVICE.isQuickConnectOpen()) {
      return window.AI_EVAL_SELF_SERVICE.renderQuickConnectWorkbench(selfServiceHost());
    }
    const role=getRoleObj(), visible=getVisibleObjects(), hiddenCount=state.objects.length-visible.length;
    return `
      ${hiddenCount>0 ? `
        <div class="alert alert-info">
          <div><strong>业务域默认隔离生效：</strong>当前角色（${esc(role.name)} · 企业 AI 域）仅展示企业 AI 域被测对象，已默认隔离隐藏 <strong>${hiddenCount}</strong> 个车载 AI 域被测对象。企业 Agent 统计为 <strong>${enterpriseAgentCount()}</strong> 个（混合应用 RAG 独立归类，不计入企业 Agent 数量）。</div>
        </div>
      ` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">已登记被测对象（${visible.length}）</h2>
            <div class="muted">前台统一收口为「模型评测 / Agent 评测（工作流型 · 自主规划型 · 混合应用）」，底层保持既有分类与专业指标口径不变。</div>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btn-v14-open-quick-connect" ${writer()||roleIs("sys_tech")?"":'disabled title="需登记职责"'}>+ 接入被测对象</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>被测对象与编号</th><th>业务域 / 适用对象类型</th><th>车型 / 硬件平台</th><th>软件版本 × 模型版本</th><th>接入方式</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              ${visible.map(x=>`
                <tr>
                  <td><strong>${esc(x.name)}</strong><div class="muted mono">${esc(x.id)}</div></td>
                  <td>
                    <div class="badge-group">
                      ${badgeHtml(x.domainLabel,x.domain==="car"?"warning":"info")}
                      ${badgeHtml(frontLabelOf(x),x.category==="model"?"info":"primary")}
                    </div>
                  </td>
                  <td>${esc(x.vehiclePlatform)}</td>
                  <td><span class="mono">${esc(x.swVersion)}</span><div class="muted mono">${esc(x.modelVersion)}</div></td>
                  <td>${esc(x.access)}${dependencies(x)}</td>
                  <td class="col-nowrap">${badgeHtml(x.status,statusTone(x.status))}</td>
                  <td class="col-actions">
                    <div class="tools" style="margin:0;">
                      ${button("接入与验证","verify"+x.id)}
                      ${button("创建任务","task"+x.id,"",true)}
                      <details class="ss-row-more">
                        <summary class="btn btn-secondary btn-sm">更多 ▾</summary>
                        <div class="ss-row-more-menu">
                          <button type="button" class="btn btn-secondary btn-sm" data-verify-obj="${esc(x.id)}">接入诊断</button>
                          <button type="button" class="btn btn-secondary btn-sm" data-obj-versions="${esc(x.id)}">版本与停用（${(x.versions || []).length || 1}）</button>
                          ${button("新增版本","version"+x.id)}
                        </div>
                      </details>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
  function objectForm(x,clone=false){
    const locked=x&&!clone&&state.tasks.some(t=>t.objectId===x.id&&t.planStatus==="已冻结");
    if(!writer()&&!roleIs("sys_tech"))return toast(denied);
    const initAppType = x ? (x.category==="model"?"model":"agent") : "agent";
    const initSub = x ? (x.category==="flow"?"workflow":(x.category==="office"||x.category==="car")?"autonomous":x.category==="rag"?"rag":x.category==="summary"?"summary":"extract") : "autonomous";
    const isCar = x?.domain==="car";
    const expandAccess = Boolean(x && !clone);
    dialog(clone?"新增被测对象固定版本":x?"接入配置与验证":"登记新被测对象",`
      <div class="muted" style="margin-bottom:8px;">首屏仅需填写被测对象名称、适用对象类型与版本号即可保存为「待接入验证」；接入与依赖配置已折叠，可在接入验证时再补齐。</div>
      <fieldset ${locked?"disabled":""}>
        <div class="form-grid">
          ${input("objectName","被测对象名称",x?.name||"","text",true)}
          ${input("sw","版本号",clone?"":(x?.swVersion||""),"text",true)}
        </div>
        <div class="form-grid">
          ${select("objAppType","适用对象类型",[["model","模型评测"],["agent","Agent 评测"]],initAppType,true)}
          <div id="obj-sub-wrap" ${initAppType==="agent"?"":"hidden"}>
            ${select("objAgentSub","Agent 子形态（默认自主规划型）",[["autonomous","自主规划型"],["workflow","工作流型"],["rag","混合应用 · 知识问答（RAG）"],["summary","混合应用 · 文档摘要"],["extract","混合应用 · 结构化抽取"]],initSub,false)}
          </div>
        </div>
        <div style="margin:6px 0;">${tick("isVehicle","涉及车载座舱 / 车控硬件平台（勾选后展开车型与硬件平台）",isCar)}</div>
        <div style="margin:6px 0;">${tick("urlOnlyUnpinned","仅填 URL 探索登记（无固定版本，仅限探索评测，禁止进入正式/专项门禁冻结 · CS-04）",Boolean(x?.versions?.[0]?.pinned === false))}</div>
        <div id="vehicle-wrap" ${isCar?"":"hidden"} style="margin-bottom:8px;">
          ${input("platform","车型 / 硬件平台",x?.vehiclePlatform&&x.vehiclePlatform!=="ENTERPRISE"?x.vehiclePlatform:"")}
        </div>
        <details class="collapsible-box" id="obj-access-details" ${expandAccess?"open":""}>
          <summary>
            <span>接入与高级配置（选填，可在接入验证时再补）</span>
            <span class="collapsible-summary-tags" id="obj-access-summary">${esc((x?.access||"API")+" · "+(x?.delivery||"服务")+" · "+(x?.modelVersion||"默认基座"))}</span>
          </summary>
          <div class="collapsible-body">
            <div class="form-grid">
              ${select("access","接入方式",["API","网页","容器","可执行程序包","SDK"],x?.access||"API")}
              ${input("addr","接入地址、镜像或包版本",x?.addr||"")}
              ${input("auth","授权配置代号（勿填明文凭据）",x?.auth||"示例授权")}
              ${input("modelVer","模型版本（选填）",x?.modelVersion||"")}
              ${input("delivery","交付形态",x?.delivery||"服务")}
              ${select("owner","业务负责人",["赵经理"])}
            </div>
            ${input("deps","提示、知识、工具及环境依赖",x?.deps||"受控知识快照 v1")}
            <div class="form-grid" style="margin-top:8px;">
              ${select("obj-hosting-tier","正式准入分级（AIEV-194）",[["SELF_HOSTED","SELF_HOSTED（自研/可控部署 · 默认）"],["MANAGED_BLACKBOX","MANAGED_BLACKBOX（SaaS/第三方托管黑盒）"]],x?.hostingTier||"SELF_HOSTED")}
              <div id="obj-proof-mode-wrap" ${(x?.hostingTier||"SELF_HOSTED")==="SELF_HOSTED"?"":"hidden"}>
                ${select("obj-proof-mode","构建证明模式（AIEV-208 顺位 2）",[["SINGLE_BUILD_DIGEST","单构建摘要（build_sha256 · 默认）"],["ARTIFACT_BUNDLE_MANIFEST","多容器制品清单摘要（compose-digests.lock.json）"]],x?.proofMode||"SINGLE_BUILD_DIGEST")}
              </div>
            </div>
            <div id="obj-manifest-wrap" ${(x?.hostingTier||"SELF_HOSTED")==="SELF_HOSTED"&&x?.proofMode==="ARTIFACT_BUNDLE_MANIFEST"?"":"hidden"} style="margin-top:6px;">
              <label class="field"><span>多容器制品清单 JSON（含 containers[] 与 64 位 sha256 RepoDigests，严禁 :latest 或密钥明文）</span><textarea id="obj-manifest-json" rows="3" placeholder='{"schema_version":"1.0","compose_file_sha256":"sha256:...","containers":[{"service_name":"api","image_ref":"demo/api:1.0","repo_digest":"sha256:0000..."}]}'>${esc(x?.manifestJson||"")}</textarea></label>
              ${x?.manifestSha256 ? `<div class="muted mono" style="font-size:12px;">当前清单整体摘要：${esc(x.manifestSha256.slice(0,16))}… · 状态：${esc(x.proofVerificationState||"VERIFIED")}</div>` : ""}
            </div>
            <p id="accessNote" class="muted" style="margin:6px 0 0;"></p>
          </div>
        </details>
      </fieldset>
      ${locked?`<div class="alert alert-info" style="margin-top:8px;"><div>已被冻结任务引用的固定版本禁止原地改配，请使用「新增版本」派生新版本。</div></div>`:x&&!clone?bar(button("验证当前配置","checkAccess","",true)):""}
    `,locked?"":"保存版本",()=>save(false));
    if(x){by("objAppType").disabled=true;if(by("objAgentSub"))by("objAgentSub").disabled=true;}
    const syncObj=()=>{
      const at=val("objAppType");
      if(by("obj-sub-wrap"))by("obj-sub-wrap").hidden=at!=="agent";
      if(by("vehicle-wrap"))by("vehicle-wrap").hidden=!by("isVehicle")?.checked;
      if(by("accessNote"))by("accessNote").textContent=["API","网页"].includes(val("access"))?"请填写合成内网 https 地址（如 https://demo.intranet/v1）":"请填写带版本的制品引用（如 demo@v1）";
      if(by("obj-access-summary"))by("obj-access-summary").textContent=`${val("access")||"API"} · ${val("delivery")||"服务"} · ${val("modelVer")||"默认基座"}`;
      const ht = val("obj-hosting-tier") || "SELF_HOSTED";
      const pm = val("obj-proof-mode") || "SINGLE_BUILD_DIGEST";
      if(by("obj-proof-mode-wrap"))by("obj-proof-mode-wrap").hidden = ht !== "SELF_HOSTED";
      if(by("obj-manifest-wrap"))by("obj-manifest-wrap").hidden = !(ht === "SELF_HOSTED" && pm === "ARTIFACT_BUNDLE_MANIFEST");
    };
    for(const id of ["objAppType","objAgentSub","isVehicle","access","delivery","modelVer","obj-hosting-tier","obj-proof-mode"]) on(id,syncObj,"onchange");
    syncObj();
    function save(test){
      if(locked||!readable()||!writer()&&!roleIs("sys_tech"))return warn(denied);
      if(!val("objectName")||!val("sw")){
        if(!val("objectName"))by("objectName")?.setAttribute("aria-invalid","true");
        if(!val("sw"))by("sw")?.setAttribute("aria-invalid","true");
        return warn("请填写必填项：被测对象名称与版本号");
      }
      const at=val("objAppType"), sub=val("objAgentSub")||"autonomous";
      const category = at==="model" ? "model" : (sub==="workflow"?"flow":sub==="autonomous"?(by("isVehicle")?.checked?"car":"office"):sub);
      const type=val("access")||"API", addr=val("addr");
      const hostingTier = val("obj-hosting-tier") || "SELF_HOSTED";
      const proofMode = hostingTier === "SELF_HOSTED" ? (val("obj-proof-mode") || "SINGLE_BUILD_DIGEST") : "MANAGED_ALTERNATIVE";
      const manifestRaw = val("obj-manifest-json");
      let manifestSha256 = x?.manifestSha256 || "";
      let manifestContainers = x?.manifestContainers || [];
      let proofVerificationState = x?.proofVerificationState || "VERIFIED";
      if (hostingTier === "SELF_HOSTED" && proofMode === "ARTIFACT_BUNDLE_MANIFEST") {
        const mv = validateBundleManifestJson(manifestRaw);
        if (!mv.ok) {
          by("obj-access-details")?.setAttribute("open", "");
          return warn(mv.error, "INVALID_BUNDLE_MANIFEST");
        }
        if (x && x.manifestSha256 && x.manifestSha256 !== mv.sha256) {
          proofVerificationState = "REVERIFY_REQUIRED";
        } else {
          proofVerificationState = "VERIFIED";
        }
        manifestSha256 = mv.sha256;
        manifestContainers = mv.containers;
      }
      const config={
        name:val("objectName"), category, objectType:objectTypeCode(category),
        type:frontLabelOf({category}),
        vehiclePlatform:(by("isVehicle")?.checked&&val("platform"))?val("platform"):"ENTERPRISE",
        swVersion:val("sw"), modelVersion:val("modelVer")||"default-model",
        access:type, addr, auth:val("auth")||"示例授权", deps:val("deps")||"受控知识快照 v1", delivery:val("delivery")||"服务",
        hostingTier, proofMode, manifestJson: manifestRaw, manifestSha256, manifestContainers, proofVerificationState
      };
      if(test&&(!addr||!config.auth)){
        by("obj-access-details")?.setAttribute("open","");
        return warn("执行接入验证前，请展开「接入与高级配置」填写接入地址/制品版本与授权代号");
      }
      const isUnpinned=Boolean(by("urlOnlyUnpinned")?.checked);
      const a=clone||!x?{id:uid("OBJ"),domain:by("isVehicle")?.checked?"car":"enterprise",domainLabel:by("isVehicle")?.checked?"车载 AI":"企业 AI",bizOwnerId:"biz_owner",bizOwnerName:roleNameById("biz_owner"),techOwnerName:roleNameById("sys_tech"),root:x?.root||x?.id,versions:[{ver:config.swVersion,status:"ACTIVE",pinned:!isUnpinned,verified:false,verifiedModes:[],accessOk:isUnpinned?"仅 URL 未固定（仅限探索）":"待接入验证",changeNote:isUnpinned?"仅填 URL 探索登记（禁入正式冻结）":"新登记版本"}]}:x;
      if(a.config!==hash(config))a.status="待接入验证";
      Object.assign(a,config,{config:hash(config)});
      if(x&&clone){
        x.versions ||= [];
        if(!x.versions.some(v=>v.ver===config.swVersion)){
          x.versions.unshift({ver:config.swVersion,status:"ACTIVE",pinned:!isUnpinned,verified:false,verifiedModes:[],accessOk:isUnpinned?"仅 URL 未固定（仅限探索）":"待接入验证",changeNote:isUnpinned?"仅填 URL 探索登记":"新增固定版本"});
        }
      }
      if(!x||clone)state.objects.push(a);
      if(test){
        const ok=(["API","网页"].includes(type)?/^https:\/\/[\w.-]+/.test(addr):/^[\w.\/-]+[@:][\w.-]+$/.test(addr))&&!/无效|过期/.test(config.auth);
        a.status=ok?"已就绪":"验证失败 · 请核对地址、版本与授权";
        const curVerObj=(a.versions||[]).find(v=>v.ver===a.swVersion);
        if(curVerObj){
          curVerObj.verified=ok;
          curVerObj.verifiedModes=ok?Array.from(new Set([...(curVerObj.verifiedModes||[]),type])):(curVerObj.verifiedModes||[]).filter(m=>m!==type);
          curVerObj.accessOk=ok?`${curVerObj.verifiedModes.join(" / ")} 已验`:"验证失败";
        }
        (state.tasks||[]).forEach(tk=>syncExploreMidRunTransitions(tk, ok?"运行中完成接入补验通过":"运行中接入验证回退为待重验"));
        render();
        if(!ok)return warn(a.status);
      }
      done(a.status);
    }
    on("checkAccess",()=>save(true));
  }
  function openObjectVerifyModal(objId) {
    const obj = getObject(objId);
    if (!obj) return;
    const PROTO_META = {
      "API": { label: "内网 API 端点 URL（须含 .baic.local 或 10. 网段）", extraLabel: "鉴权/流式/取消声明", defaultVal: "https://intranet-agent.baic.local/v2/chat", defaultExtra: "Bearer 短期注入 · 支持 SSE 与取消" },
      "网页": { label: "受控浏览器入口 URL（仅内网白名单）", extraLabel: "登录态与关键 DOM 选择器", defaultVal: "https://intranet-web.baic.local/zhixing", defaultExtra: "SSO 受控态 · #chat-input / .download-btn" },
      "容器": { label: "内网容器镜像与固定摘要（须含 sha256:）", extraLabel: "网络隔离与复位策略", defaultVal: "registry.baic.local/cockpit/agent@sha256:88a1c3f90b", defaultExtra: "无公网路由 · 用例级复位钩子已注册" },
      "可执行程序包": { label: "受控程序包制品地址（内网制品库）", extraLabel: "目标架构与进程清理钩子", defaultVal: "https://artifacts.baic.local/npu/baic-7b-arm64.tar", defaultExtra: "arm64/8295 · post-run-cleanup.sh" },
      "SDK": { label: "内网 SDK 仓库地址", extraLabel: "运行时与会话异常转换版本", defaultVal: "https://pypi.baic.local/simple/baic-eval-sdk@2.1.4", defaultExtra: "Python 3.11 / C++17 · 异常映射 v1.2" },
      "人工执行入口": { label: "人工操作入口说明（免自动调用端点）", extraLabel: "人工取证模板编号（必填）", defaultVal: "内网业务工作台人工操作（免自动调用端点）", defaultExtra: "TPL-EVID-MANUAL-v1（含截图/页码/录屏清单）" },
      "仅接收已有记录": { label: "外部来源系统标识（免调用入口）", extraLabel: "解析与映射版本（必填）", defaultVal: "知行专项评测流水线 v3.2（来源白名单已验）", defaultExtra: "record-manifest/v2 · mapping@v1.0" },
    };
    const initProto = PROTO_META[obj.access] ? obj.access : "API";
    openModal(`
      <div class="modal-header"><h3>被测对象接入验证 · ${esc(obj.name)}</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-grid">
        <div class="form-field">
          <label for="ov-proto">接入方式（5 类自动＋人工＋已有记录）</label>
          <select id="ov-proto">
            <option value="API" ${initProto === "API" ? "selected" : ""}>API 接入（鉴权 / 状态映射 / 流式 / 取消 / 幂等）</option>
            <option value="网页" ${initProto === "网页" ? "selected" : ""}>网页接入（受控浏览器 / 登录态 / DOM 变更检测）</option>
            <option value="容器" ${initProto === "容器" ? "selected" : ""}>容器接入（镜像固定摘要 / 网络隔离 / 复位）</option>
            <option value="可执行程序包" ${initProto === "可执行程序包" ? "selected" : ""}>可执行程序包（架构 / 入口 / 进程清理）</option>
            <option value="SDK" ${initProto === "SDK" ? "selected" : ""}>SDK 接入（运行时版本 / 会话异常转换）</option>
            <option value="人工执行入口" ${initProto === "人工执行入口" ? "selected" : ""}>人工执行入口（操作地址 / 权限 / 取证模板 · 免自动端点）</option>
            <option value="仅接收已有记录" ${initProto === "仅接收已有记录" ? "selected" : ""}>仅接收已有记录（来源白名单 / 映射版本 · 免调用入口）</option>
          </select>
        </div>
        <div class="form-field">
          <label for="ov-url" id="ov-url-label">${esc(PROTO_META[initProto].label)}</label>
          <input type="text" id="ov-url" value="${esc(PROTO_META[initProto].defaultVal)}" />
        </div>
        <div class="form-field">
          <label for="ov-extra" id="ov-extra-label">${esc(PROTO_META[initProto].extraLabel)}</label>
          <input type="text" id="ov-extra" value="${esc(PROTO_META[initProto].defaultExtra)}" />
        </div>
        <div class="form-field">
          <label>凭证引用（短期注入，严禁明文展示）</label>
          <input type="text" value="${esc(obj.credRef || "SECRET_REF_INTRA_01")}" disabled />
        </div>
        <div class="form-field">
          <label>待验软件版本 × 模型版本</label>
          <input type="text" value="${esc(obj.swVersion)} × ${esc(obj.modelVersion)}" disabled />
        </div>
      </div>
      <div id="ov-result"></div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="m-cancel">关闭</button>
        <button class="btn btn-secondary" id="m-ov-fix" style="display:none;">修正为合规配置并重验</button>
        <button class="btn btn-primary" id="m-ov-run">执行接入与白名单诊断</button>
        <button class="btn btn-primary" id="m-ov-start-task" style="display:none;">以此对象直连建任务 →</button>
      </div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    const protoEl = document.getElementById("ov-proto");
    protoEl.onchange = () => {
      const m = PROTO_META[protoEl.value] || PROTO_META["API"];
      document.getElementById("ov-url-label").textContent = m.label;
      document.getElementById("ov-extra-label").textContent = m.extraLabel;
      document.getElementById("ov-url").value = m.defaultVal;
      document.getElementById("ov-extra").value = m.defaultExtra;
      document.getElementById("ov-result").innerHTML = "";
      document.getElementById("m-ov-fix").style.display = "none";
    };
    const runVerify = () => {
      const proto = protoEl.value;
      const url = document.getElementById("ov-url").value.trim();
      const extra = document.getElementById("ov-extra").value.trim();
      const box = document.getElementById("ov-result");
      const fixBtn = document.getElementById("m-ov-fix");
      const startBtn = document.getElementById("m-ov-start-task");
      const exemptUrl = proto === "人工执行入口" || proto === "仅接收已有记录";
      let failMsg = "";
      let failCode = "";
      if (!exemptUrl && !url.includes(".baic.local") && !url.includes("10.")) {
        failCode = "EGRESS_BLOCKED";
        failMsg = `目标地址「${url}」不在内网允许访问清单内，系统已拦截本次接入。请更换为合规内网地址后重试。`;
      } else if (proto === "容器" && !url.includes("sha256:")) {
        failCode = "DIGEST_REQUIRED";
        failMsg = "容器镜像必须填写固定摘要（以 sha256: 开头），不能使用 latest 等浮动标签，请修改后重试。";
      } else if (proto === "人工执行入口" && !extra) {
        failCode = "EVIDENCE_TEMPLATE_REQUIRED";
        failMsg = "人工执行入口虽无需填写自动调用地址，但必须先登记取证模板编号后再验证。";
      } else if (proto === "仅接收已有记录" && (!url || !extra.includes("mapping"))) {
        failCode = "MAPPING_VERSION_REQUIRED";
        failMsg = "仅接收已有记录方式须填写外部来源系统名称和字段映射版本（如 mapping@v1.0）后再验证。";
      } else if (!extra) {
        failCode = "ACCESS_PARAM_MISSING";
        failMsg = `请先补全「${(PROTO_META[proto] || PROTO_META.API).extraLabel}」后再重新验证。`;
      }
      obj.versions ||= [{ ver: obj.swVersion, status: "ACTIVE", pinned: true, verified: false, verifiedModes: [], accessOk: "待接入验证", changeNote: "" }];
      const curV = obj.versions.find((v) => v.ver === obj.swVersion);
      if (failMsg) {
        obj.status = "接入验证失败（待修正）";
        if (curV) {
          curV.verifiedModes = (curV.verifiedModes || []).filter((m) => m !== proto);
          curV.verified = curV.verifiedModes.length > 0;
          curV.accessOk = curV.verifiedModes.length ? `${curV.verifiedModes.join(" / ")} 已验（${proto} 验证失败）` : "接入验证失败（待修正）";
        }
        (state.tasks || []).forEach((tk) => syncExploreMidRunTransitions(tk, `运行中「${proto}」接入验证失败回退为待重验`));
        state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `对象 ${obj.id}（${obj.swVersion} · ${proto}）接入验证失败`, outcome: failCode === "EGRESS_BLOCKED" ? "已阻断（EGRESS_BLOCKED / 403）" : `验证未通过（${failCode} / 422）` });
        box.innerHTML = `<div class="alert alert-danger" data-error-code="${esc(failCode)}"><div><strong>接入验证未通过：</strong>${esc(failMsg)}</div></div>`;
        fixBtn.style.display = "inline-flex";
        startBtn.style.display = "none";
        render();
        return;
      }
      obj.status = "已就绪（接入已验）";
      if (curV) {
        curV.verifiedModes = Array.from(new Set([...(curV.verifiedModes || []), proto]));
        curV.verified = true;
        curV.accessEvidence ||= [];
        curV.accessEvidence.unshift({ mode: proto, target: url, extra, env: "内网受控环境", verifiedAt: "刚刚" });
        curV.accessOk = `${curV.verifiedModes.join(" / ")} 已验`;
      }
      (state.tasks || []).forEach((tk) => syncExploreMidRunTransitions(tk, `运行中完成「${proto}」接入补验通过`));
      state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `对象 ${obj.id}（${obj.swVersion}）完成 ${proto} 接入验证`, outcome: `仅解除「${proto}」接入就绪（已验：${curV?.verifiedModes?.join("、") || proto}）` });
      box.innerHTML = `<div class="alert alert-success"><div><strong>${esc(proto)} 接入验证通过：</strong>${exemptUrl ? `已核验「${esc(extra)}」（免自动调用端点；仅解除「${esc(proto)}」就绪，不替代网页/API/容器自动重验）` : `内网白名单、短期凭证注入与「${esc(extra)}」连通正常（延迟 176ms）`}；版本 <span class="mono">${esc(obj.swVersion)}</span> 已验方式：<span class="mono">${esc(curV?.verifiedModes?.join(" / ") || proto)}</span>。</div></div>`;
      fixBtn.style.display = "none";
      startBtn.style.display = getRoleObj().id === "eval_owner" ? "inline-flex" : "none";
      render();
    };
    document.getElementById("m-ov-run").onclick = runVerify;
    document.getElementById("m-ov-fix").onclick = () => {
      const m = PROTO_META[protoEl.value] || PROTO_META["API"];
      document.getElementById("ov-url").value = m.defaultVal;
      document.getElementById("ov-extra").value = m.defaultExtra;
      runVerify();
    };
    document.getElementById("m-ov-start-task").onclick = () => { closeModal(); startNewTask("formal", null, obj.id); };
  }
  const paths=["自动执行","人工执行","已有记录接收"];
  const pathOf=t=>t.path||paths[0];
  const special=t=>t.tier==="special";
  function independent(t){
    const b=state.taskBindings.find(x=>x.taskId===t.id);
    const people=[t.evalOwnerName,t.bizOwnerName,b?.qaOwner||"周经理"];
    return !special(t)||(!state.demoFlags.dualRole&&!state.demoFlags.samePerson&&new Set(people).size===3&&!people.includes("王工")&&people[2]==="周经理");
  }
  function p02Problem(t) {
    return isObjVersionRetired(t.objectId,t.objectVersion)
      || (t.tier !== "explore" && getObjVersionAccessGap(t.objectId,t.objectVersion,t))
      || (isOfflineImportMode(t) && !hasVerifiedImportForTask(t));
  }
  function needsCaseReplacement(t){
    return !t.caseSetId && t.clearedRefsNotice?.some(x=>x.kind==="用例集");
  }
  function planProblem(t){
    if(environmentProblem(t))return environmentProblem(t);
    if(needsCaseReplacement(t))return "原用例集已暂停新引用，请重新选择用例集";
    if(isTaskRevoked(t.id)||!readable())return denied;
    if(t.invalid)return t.invalid;
    if(state.demoFlags.versionChanged)return "依赖已变更，请复检";
    if(!independent(t))return "专项须三人独立且无被测方关联，请调整绑定";
    const obj=getObject(t.objectId),path=pathOf(t);
    if(!obj)return "请先登记并绑定被测对象";
    if(path===paths[0]){
      if(t.tier!=="explore"&&!obj.status.includes("就绪")&&getObjVersionAccessGap(t.objectId,t.objectVersion,t))return "请先完成对象接入验证";
      if(!state.executors.some(e=>selectable(e)&&e.category===obj.category&&(!t.executorId||e.id===t.executorId)))return "请先绑定适配器";
    }else if(!t.preparation?.trim())return path===paths[1]?"请填写步骤、人员及证据":"请填写来源、版本及授权依据";
    const dsObj=t.datasetId?currentAsset(t.datasetId):null, csObj=t.caseSetId?currentAsset(t.caseSetId):null;
    if(!t.datasetId&&!t.caseSetId)return "数据集与用例集至少选择一项";
    if(!t.metricIds.length||(dsObj&&(!selectable(dsObj)||!assetCompatibleWithObject(dsObj,obj)))||(csObj&&(!selectable(csObj)||!assetCompatibleWithObject(csObj,obj)))||(t.datasetId&&!dsObj)||(t.caseSetId&&!csObj)||t.metricIds.some(id=>!selectable(currentAsset(id))||currentAsset(id).category!==obj.category))return "请核对固定版本、发布状态与被测对象兼容关系";
    return scoringProblem(t);
  }
  function pathPanel(t){
    const p=pathOf(t),obj=getObject(t.objectId);
    const drafts=obj?state.datasets.filter(d=>!published(d)&&d.category===obj.category):[];
    const frozen=t.planStatus==="已冻结";
    const isOffline = p !== paths[0];
    const cards=[
      {k:paths[0], selected: !isOffline, title:"在线评测", badge:"平台在线运行", desc:"平台在线调用被测对象已验证的接口、网页或容器跑出结果；进入第②步再决定各指标采用自动、人工或混合评分。"},
      {k:paths[2], selected: isOffline, title:"离线评测", badge:"上传结果评测", desc:"上传已有结果包，或由线下人工现场操作后录入上传的结果，统一在此核验后进入自动、人工或混合评分（无需配置自动适配器）。"},
    ];
    const selEntryId = t.accessEntryId || (obj?.parallelEntries?.[0]?.id || "");
    const selEntry = (obj?.parallelEntries || []).find((e) => e.id === selEntryId) || obj?.parallelEntries?.[0];
    return `
      <div class="fieldset-box" id="path-panel" style="margin-bottom:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <div class="fieldset-title" style="margin:0;">1. 评测方式（必填首项） ${helpTip("在线评测：平台在线运行被测对象；离线评测：上传已有结果包或线下人工操作录入的结果；评分方式（自动 / 人工 / 混合）统一在第②步逐指标评分器中配置")}</div>
          ${askAiBtn("如何选择在线评测或离线评测")}
        </div>
        <select id="path" class="sr-only" aria-label="执行路径" ${frozen?"disabled":""}>
          ${paths.map(v=>`<option value="${esc(v)}" ${v===p?"selected":""}>${esc(v)}</option>`).join("")}
        </select>
        <div class="grid-2">
          ${cards.map(c=>`
            <div class="option-card ${c.selected?"selected":""}" ${frozen?'aria-disabled="true" style="opacity:.75;pointer-events:none;"':`data-path-card="${esc(c.k)}"`} role="radio" aria-checked="${c.selected}" tabindex="0">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong>${esc(c.title)}</strong>
                ${badgeHtml(c.badge, c.selected?"primary":"neutral")}
              </div>
              <div class="muted" style="margin-top:4px;font-size:12.5px;">${esc(c.desc)}</div>
            </div>
          `).join("")}
        </div>
        ${!isOffline && obj?.parallelEntries?.length ? `
          <div style="margin-top:10px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <label for="wiz-access-entry" style="font-size:12.5px;font-weight:600;margin:0;white-space:nowrap;">调用入口（${esc(obj.name)}）</label>
            <select id="wiz-access-entry" ${frozen?"disabled":""} style="min-width:280px;max-width:440px;">
              ${obj.parallelEntries.map((en)=>`<option value="${esc(en.id)}" ${en.id===selEntryId?"selected":""} ${en.ready?"":"disabled"}>${esc(en.label)} · ${esc(en.status)}</option>`).join("")}
            </select>
            ${selEntry ? `<span class="muted" style="font-size:12px;">${esc(selEntry.note)}</span>` : ""}
          </div>
        ` : ""}
        ${obj?.observabilityMatrix?.length ? `
          <details style="margin-top:8px;">
            <summary class="muted" style="cursor:pointer;font-size:12px;">工作流 Agent 可观测范围（8 环节固定依赖已登记，可展开查看或核验）</summary>
            <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
              ${obj.observabilityMatrix.map((st)=>`${badgeHtml(`${st.stage}：${st.status}`, st.status==="可观测"?"success":"warning")}`).join("")}
              <button type="button" class="text-btn" id="btn-open-p05-obs">查看可观测范围详情（P05-UI-01）→</button>
            </div>
          </details>
        ` : ""}
        ${!isOffline ? `
          <details id="wiz-companion-env-box" ${(t.companionEnvEnabled || obj?.requiresCompanionEnv) ? "open" : ""} style="margin-top:8px;">
            <summary class="muted" style="cursor:pointer;font-size:12px;">配套环境与复位配置（外部仿真环境 / 只读快照库 / 模拟用户 · 选填，切换离线评测自动收起）</summary>
            <div style="margin-top:8px;padding:10px;border:1px solid var(--border);border-radius:8px;background:var(--surface-subtle);">
              <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;margin-bottom:8px;">
                <input type="checkbox" id="wiz-companion-toggle" ${(t.companionEnvEnabled || obj?.requiresCompanionEnv) ? "checked" : ""} ${frozen ? "disabled" : ""} />
                <span>启用外部配套仿真环境 / 只读快照库显式绑定与第③步只读探活（顺位 1）</span>
              </label>
              <div class="form-grid">
                <div class="form-field" style="margin:0;">
                  <label for="wiz-companion-select">绑定配套环境</label>
                  <select id="wiz-companion-select" ${frozen ? "disabled" : ""}>
                    <option value="">未绑定（仅无外部环境依赖任务可留空）</option>
                    ${(state.companionEnvs || []).map(ce => `<option value="${esc(ce.id)}" ${t.companionEnvId === ce.id ? "selected" : ""}>${esc(ce.name)}（${esc(ce.envRoleLabel)} · ${esc(ce.snapshotVersion)} · 探针 ${esc(ce.probeStatus)}）</option>`).join("")}
                  </select>
                </div>
                <div class="form-field" style="margin:0;">
                  <label for="wiz-companion-reset">复位策略（执行完成后写入 P04-UI-07）</label>
                  <select id="wiz-companion-reset" ${frozen ? "disabled" : ""}>
                    <option value="PER_ATTEMPT" ${(t.companionResetPolicy || "PER_ATTEMPT") === "PER_ATTEMPT" ? "selected" : ""}>每次试次后自动复位（PER_ATTEMPT）</option>
                    <option value="POST_RUN" ${t.companionResetPolicy === "POST_RUN" ? "selected" : ""}>任务结束后自动复位（POST_RUN）</option>
                    <option value="READONLY_VERIFY_ONLY" ${t.companionResetPolicy === "READONLY_VERIFY_ONLY" ? "selected" : ""}>仅只读摘要核验（READONLY_VERIFY_ONLY）</option>
                  </select>
                </div>
              </div>
            </div>
          </details>
        ` : ""}
        ${isOffline ? `<div style="margin-top:10px;">${input("prepare","离线结果来源说明（已有结果包来源、对象版本或线下操作取证说明）",t.preparation,"text",true)}</div>` : ""}
        ${t.historicalTrials?.length ? `<div class="muted" style="margin-top:8px;font-size:12px;">历史路径试评已只读留档（${t.historicalTrials.length} 条，不可作为当前新路径的通过依据，冻结前须重跑预检）。</div>` : ""}
        ${drafts.length?`<div class="muted" style="margin-top:6px;">提示：当前类别存在 ${drafts.length} 份待完善的数据集草稿，正式/专项评测须发布后再绑定。</div>`:""}
      </div>
    `;
  }
  const gateLabels={accThreshold:"准确率（%）",fatalMax:"致命上限",severeMax:"严重上限",generalCloseMin:"一般关闭率（%）",placeholder:"产物占位符上限"};
  function gateForm(t){
    const g=t.edits||t.gateRule;
    const exInfo = execModeSimple(t);
    const scInfo = scoringSummaryOf(t);
    const selDs = t.datasetId ? getDataset(t.datasetId) : null;
    const isNoGtDs = Boolean(selDs && selDs.hasGroundTruth === false);
    return `<div id="gateForm"><h3>复合准出门禁</h3><p>关键幻觉、致命、严重及强制占位符零容忍。缺测与待锁项不计入缺陷容限。</p>${grid(select("accOp","准确率比较",[">",">="],g.accOp),...Object.entries(gateLabels).map(([k,l])=>input(k,l,g[k]??0)))}
      <div id="invalid" role="alert">${esc(t.invalid)}</div><div id="edge">${edge(g)}</div>
      ${isNoGtDs ? `<div class="alert alert-warning" id="wiz-no-gt-guardrail" style="margin-top:8px;"><div><strong>无真值盲评池硬护栏生效（顺位 3）：</strong>当前数据集「${esc(selDs.name)}」不含标准答案，不可挂载需标准答案的确定性自动评分器；请将相关指标设为「人工」评分或选择无真值护栏指标。</div></div>` : ""}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:10px;">
        <h3 data-fr="FR-P06-01" style="margin:0;">逐指标评分（在此定义自动 / 人工 / 混合评分）</h3>
        <span id="wiz-scoring-summary" class="muted" style="font-size:12px;">当前任务组合：${badgeHtml(exInfo.label, exInfo.tone)} × ${badgeHtml(scInfo.label, scInfo.tone)}（由下方各指标配置自动汇总）</span>
      </div>${t.metricIds.map(id=>{
        const m=currentAsset(id),s=t.scoring?.[id]||{};
        const choices=state.scorers.filter(x=>selectable(x)&&x.category===m?.category&&x.metricIds?.includes(id));
        const defJudge = m?.defaultJudgeId ? state.scorers.find(x => x.id === m.defaultJudgeId) : null;
        const defUncert = Boolean(defJudge && (!selectable(defJudge) || !String(defJudge.qualStatus || "").includes("正式")));
        const hint = m?.defaultJudgeId === officeJudge
          ? `<small class="muted" id="judge-${esc(id)}" style="overflow-wrap:anywhere" ${s.mode === "人工" || (s.scorer ?? "默认") !== "默认" ? "hidden" : ""}>${esc(id)} · 默认依赖 ${officeJudgeRef}</small>`
          : (defUncert
            ? `<small class="muted" id="judge-${esc(id)}" style="overflow-wrap:anywhere;color:var(--danger);" ${s.mode === "人工" || (s.scorer ?? "默认") !== "默认" ? "hidden" : ""}>⚠ ${esc(id)} 默认依赖未发证裁判 ${esc(defJudge.id)}（${esc(defJudge.qualStatus || defJudge.status)}），正式/专项冻结前须完成五阶段校准签发或切人工协议</small>`
            : "");
        return grid(select("mode-"+id,m?.name,["自动","人工","混合"],s.mode),select("score-"+id,"合格评分器",[["默认",m?.scorer||"固定检查包"],...pairs(choices),["","未选择"]],s.scorer??"默认",false,hint),select("protocol-"+id,"人工协议与证据",["","双盲 v1 · 页码与依据"],s.protocol));
      }).join("")}<code id="fingerprint">${esc(t.configFullDigest)}</code></div>`;
  }
  const edge=g=>"准确率 70% 时"+((g.accOp===">"?70>+g.accThreshold:70>=+g.accThreshold)?"达标":"未达标");
  let backup=null;
  function dirty(t){
    if(!backup||backup.id!==t.id)backup=structuredClone(t);
  }
  function leave(action){
    if(!backup)return action();
    const curTask=getActiveTaskObj();
    const taskTitle=curTask?.name?.trim()||curTask?.id||"当前评测任务草稿";
    openModal(`
      <div class="modal-header">
        <h3>确认离开未保存的任务草稿？</h3>
        <button type="button" class="icon-btn" id="review-close" aria-label="关闭弹窗并继续编辑">✕</button>
      </div>
      <div class="review-detail">
        <p><strong>当前草稿「${esc(taskTitle)}」存在未保存的修改。</strong>直接离开或放弃将丢失本次未保存的表单改动与配置调整；您也可以先保存草稿再安全离开。</p>
        <ul class="muted" style="margin:6px 0 4px;">
          <li><strong>保存并离开</strong>：校验并保存当前修改后再离开；若保存失败将留在当前页供重试，绝不丢稿。</li>
          <li><strong>继续编辑</strong>（或关闭弹窗 / 按 Esc）：取消离开，保留全部已填内容。</li>
          <li><strong>放弃修改</strong>：撤销本次未保存改动，恢复到上次保存状态并离开。</li>
        </ul>
      </div>
      <div id="review-warning" role="alert"></div>
      <div class="modal-footer modal-footer-split">
        <button type="button" class="btn btn-danger-outline" id="discard">放弃修改</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" id="stay">继续编辑</button>
          <button type="button" class="btn btn-primary" id="review-submit">保存并离开</button>
        </div>
      </div>
    `);
    on("review-close",closeModal);
    on("stay",closeModal);
    on("review-submit",()=>{
      if(state.demoFlags.saveFail||getActiveTaskObj()?.invalid||!taskWriter(getActiveTaskObj())||!saveDraftTaskIfNeeded(true))return warn("保存失败，请留在当前页检查权限、网络或表单校验后重试。");
      backup=null;closeModal();action();
    });
    on("discard",()=>{
      const t=getActiveTaskObj();if(t){Object.keys(t).forEach(k=>delete t[k]);Object.assign(t,backup);}
      backup=null;closeModal();action();render();
    });
  }
  function protect(){
    window.addEventListener("beforeunload",e=>{if(backup){e.preventDefault();e.returnValue=true;}});
    document.addEventListener("click",e=>{
      const link=e.target.closest(".version-tabs a,[data-nav-mod],[data-nav-sub],#btn-nav-roadmap,#btn-back-task-list,#btn-wiz-done,[data-ov-todo],[data-open-task],#btn-toggle-admin");
      if(backup&&link&&!link.disabled){e.preventDefault();e.stopImmediatePropagation();leave(()=>link.click());}
    },true);
    by("role-select").addEventListener("change",e=>{
      const id=e.target.value;e.target.value=state.currentRole;
      leave(()=>{
        closeModal();
        const hadDeepLinkErr = Boolean(state.deepLinkError);
        state.currentRole=id;state.savedImportDraft=null;state.aiSidebarOpen=false;state.filters={};state.activeAssetDetail=null;state.pendingAssetTarget=null;state.caseSetVersionMismatch=null;closeModal();by("toast-root").replaceChildren();by("notif-panel").classList.add("hidden");
        if (window.AI_EVAL_SELF_SERVICE && state.adminSub && state.adminSub.ops === "P15-EGRESS" && id !== "admin") {
          state.adminSub.ops = "P15-UI-06";
          window.AI_EVAL_SELF_SERVICE.setOpsForbiddenNotice("0ms 切角安全清理：已从平台管理员（SECURITY_ADMIN）切至低权限角色，立即隐藏「安全出口策略」子页签并回退无敏视图。");
        } else if (window.AI_EVAL_SELF_SERVICE) {
          window.AI_EVAL_SELF_SERVICE.setOpsForbiddenNotice("");
        }
        if (hadDeepLinkErr && location.hash) applyRouteFromHash(location.hash);
        render();
      });
    });
  }
  function bindWizard(t){
    if(!t||!by("btn-wiz-prev"))return;
    const frozen=t.planStatus==="已冻结",canEdit=taskWriter(t)&&!frozen;
    if(state.wizardStep<=2){
      const main=by("main-content");
      if(!canEdit){
        all("input,select,textarea,[data-pick-suite],#btn-manual-assemble,#btn-step2-pick-suite,#btn-step1-ai-apply,#btn-wiz-save",main).forEach(x=>x.disabled=true);
        all("[data-set-tier]",main).forEach(x=>x.onclick=null);
      }
      function remember(e){if(canEdit&&t===getActiveTaskObj()&&state.topModule==="eval"&&state.evalTab==="tasks"&&e.target.closest("input,textarea,select,[data-pick-suite],[data-set-tier],#btn-manual-assemble,#btn-step1-ai-apply"))dirty(t);}
      main.oninput=main.onchange=main.onclick=null;
      main.onbeforeinput=remember;
      all("input,textarea,select,[data-pick-suite],[data-set-tier],#btn-manual-assemble,#btn-step1-ai-apply",main).forEach(x=>{
        // Text controls emit a late change on blur when the wizard is torn down.
        // Snapshot their initial edit only, never the teardown of a saved form.
        x.addEventListener(x.matches("input,textarea,select")?"input":"click",remember,true);
      });
    }
    function applyPathSwitch(path) {
      if (t.trialPassed && t.trialReceipt) {
        t.historicalTrials ||= [];
        t.historicalTrials.unshift({
          path: pathOf(t),
          time: t.trialReceipt.time || clock(),
          sampleCode: t.trialReceipt.sampleCode,
          verdict: "历史路径试评（只读留档，不可作为新路径通过依据）",
        });
      }
      t.path = path;
      t.executionMode = path === paths[0] ? "在线评测（平台在线运行）" : "离线评测（上传结果评测）";
      t.preparation = "";
      t.trialPassed = false;
      t.trialPassedHash = null;
      t.trialPassedFullDigest = null;
      t.trialReceipt = null;
      clearConfirmations(t);
      dirty(t);
      render();
      toast(`已切换评测方式为「${path === paths[0] ? "在线评测" : "离线评测"}」，原预检与确认已失效，冻结前须重跑预检。`);
    }
    function choosePath(path) {
      if (!canEdit || t.path === path) return;
      const hasImpact = Boolean(t.trialPassed || t.preparation?.trim() || t.bizConfirmed || t.techConfirmed || t.datasetId || t.caseSetId);
      if (!hasImpact) return applyPathSwitch(path);
      const fromPath = pathOf(t) === paths[0] ? "在线评测" : "离线评测";
      const toPath = path === paths[0] ? "在线评测" : "离线评测";
      const reconfigText = path !== paths[0]
        ? "需补充离线结果来源说明并在第③步前上传核验通过的离线结果包（无需自动适配器）"
        : "需核验被测对象在线接入适配器与受控执行环境";
      openModal(`
        <div class="modal-header"><h3>确认切换执行路径：${esc(fromPath)} → ${esc(toPath)}</h3><button type="button" class="icon-btn" id="m-path-close">✕</button></div>
        <div class="review-detail">
          <p class="muted" style="margin-top:0;">切换执行路径会影响预检、试评与确认状态，请核对以下三类影响后再确认：</p>
          <div class="alert alert-success" style="margin-bottom:8px;"><div><strong>保留项：</strong>任务名称、被测对象与版本、已选兼容数据集／用例集与指标定义；既有历史试评将只读归档保留。</div></div>
          <div class="alert alert-info" style="margin-bottom:8px;"><div><strong>需重配项：</strong>${esc(reconfigText)}。</div></div>
          <div class="alert alert-warning" style="margin-bottom:0;"><div><strong>失效项：</strong>旧路径预检结果、试评通过状态与双签确认将立即失效（历史试评仅只读留档，不得作为新路径的通过依据），冻结前须按新路径重跑预检。</div></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" id="m-path-cancel">取消（保持原路径）</button>
          <button type="button" class="btn btn-primary" id="m-path-confirm">确认切换执行路径</button>
        </div>
      `);
      on("m-path-close", closeModal);
      on("m-path-cancel", closeModal);
      on("m-path-confirm", () => { closeModal(); applyPathSwitch(path); });
    }
    on("path",()=>choosePath(val("path")),"onchange");
    all("[data-path-card]").forEach(el=>{
      const pick=()=>choosePath(el.dataset.pathCard);
      el.onclick=pick;
      el.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick();}};
    });
    const syncStep1Gate = () => {
      const ok = Boolean(t.name?.trim() && t.objectId && (pathOf(t) === paths[0] || t.preparation?.trim()));
      const nb = by("btn-wiz-next");
      if (nb && state.wizardStep === 1) {
        nb.disabled = !ok;
        nb.title = ok ? "" : "请先填写任务名称（及非自动路径准备说明）";
      }
      const gh = by("wiz-next-gate-hint");
      if (gh && state.wizardStep === 1) gh.hidden = ok;
    };
    on("prepare",()=>{if(canEdit){t.preparation=val("prepare");trackPlanChanges(t);syncStep1Gate();}},"oninput");
    const syncGateForm = () => {
      if(!canEdit)return;
      const g={accOp:val("accOp")},raw={...g},scoring={};let error="";
      for(const [k,l] of Object.entries(gateLabels)){
        const pct=l.includes("%"),v=val(k);raw[k]=v;
        const ok=pct?/^\d+(\.\d+)?$/.test(v)&&+v<=100:/^\d+$/.test(v)&&+v===0;
        by(k).setAttribute("aria-invalid",String(!ok));if(!ok)error=l+(pct?" 请输入 0 到 100 之间的百分比":" 请输入非负整数，强制项上限为 0");
        g[k]=Number(v);
      }
      t.edits=raw;t.invalid=error;by("invalid").textContent=error;
      if(error)return;
      for (const id of t.metricIds) {
        const row = scoring[id] = {mode:val("mode-"+id),scorer:val("score-"+id),protocol:val("protocol-"+id)};
        const hint = by("judge-"+id);
        if (hint) hint.hidden = row.mode === "人工" || row.scorer !== "默认";
      }
      const old=computeFullConfigDigest(t);
      t.gateRule=g;t.scoring=scoring;
      if(old!==computeFullConfigDigest(t))trackPlanChanges(t);
      t.configFullDigest=computeFullConfigDigest(t);t.configHash=computeConfigHash(t);
      by("edge").textContent=edge(g);by("fingerprint").textContent=t.configHash+" · "+t.configFullDigest;
      const sumEl = by("wiz-scoring-summary");
      const topBadgeEl = by("wiz-top-mode-badge");
      if (sumEl || topBadgeEl) {
        const exInfo = execModeSimple(t);
        const scInfo = scoringSummaryOf(t);
        if (sumEl) sumEl.innerHTML = `当前任务组合：${badgeHtml(exInfo.label, exInfo.tone)} × ${badgeHtml(scInfo.label, scInfo.tone)}（由下方各指标配置自动汇总）`;
        if (topBadgeEl) topBadgeEl.innerHTML = badgeHtml(`${exInfo.label} · ${scInfo.label}`, "primary");
      }
    };
    on("gateForm", syncGateForm, "oninput");
    on("gateForm", syncGateForm, "onchange");
    on("btn-wiz-save",()=>{if(!canEdit||state.demoFlags.saveFail||t.invalid)return toast(t.invalid||"保存失败，请检查权限");if(saveDraftTaskIfNeeded(false))backup=null;render();});
    on("confirmQA",()=>{if(qualityRole()&&special(t)&&!frozen&&independent(t)&&!planProblem(t)&&trialMatchesPlan(t)){
      t.qaConfirmed=true;t.confirmationDigest=computeFullConfigDigest(t);t.qaStamp={name:getRoleObj().name,time:clock(),revision:t.revision,hash:t.confirmationDigest};render();
    }});
    on("newRecord",()=>openManifest(t));
    on("editData",()=>leave(()=>{state.topModule="assets";state.assetCat="data";state.assetSub="datasets";render();}));

    if(isReconciling(t)){
      for(const id of ["btn-enter-running","btn-start-run","btn-new-plan-rev"]){
        const action=by(id);
        if(action?.disabled)action.title="异常核查未核清，请先到异常对账台核实外部动作结果";
      }
    }else if(by("btn-new-plan-rev")?.disabled){
      by("btn-new-plan-rev").title="仅绑定的评测负责人可新建修订，请联系平台管理员核对职责";
    }
  }
  function canImportFor(t) {
    return Boolean(t && t.verdictRuleVersion !== "V1.3" && taskWriter(t));
  }
  function nextQuickFlow(taskId) {
    const prefix = "FLOW-" + taskId + "-";
    let n = 1;
    const used = new Set(state.evidenceImports.map(im => im.flowId));
    while (used.has(prefix + String(n).padStart(2, "0"))) n++;
    return prefix + String(n).padStart(2, "0");
  }
  function availableFlows(t) {
    const prefix = "FLOW-" + t.id.replace("TASK-", "") + "-";
    const used = new Set(state.evidenceImports.map(x => x.flowId));
    const reserved = new Set((t.externalDispatches || []).map(x => x.flow));
    const choices = [];
    // Retain occupied IDs for explicit retries, plus two unused IDs for new files.
    for (let n = 1, free = 0; free < 2; n++) {
      const flow = prefix + String(n).padStart(2, "0");
      const available = !used.has(flow) && !reserved.has(flow);
      choices.push({flow, available});
      if (available) free++;
    }
    return choices;
  }
  function showImportIssue(result) {
    warn(result.message, result.code);
    toast(result.message, result.code);
  }
  function openAcceptedImport(im, message) {
    state.topModule = "eval";
    state.evalTab = "runs";
    state.runsSub = "ledger";
    state.activeTaskId = null;
    state.isCreatingDraft = false;
    state.importTargetTaskId = im.taskId;
    done(message);
    const verify = document.querySelector(`[data-verify-import="${CSS.escape(im.id)}"]`);
    if (verify) {
      verify.focus({preventScroll: true});
      verify.scrollIntoView({block: "center", inline: "nearest"});
    }
  }
  function openManifest(bound){
    const targets = state.tasks.filter(canImportFor);
    const importDenied = "仅当前绑定的评测负责人可导入回传包，请核对任务授权。";
    if (!targets.length || (bound && !targets.includes(bound))) return toast(importDenied, "ERR_SCOPE_403");
    const defId = targets.find(t=>t.id===(bound?.id || state.importTargetTaskId))?.id || targets.find(t=>t.tier!=="explore")?.id;
    const parser="zhixing-record-parser@v1.0",mapping="zhixing-office-mapping@v1.0";
    const receipt=uid("包");
    const allowed=targets.filter(t=>(!bound||bound.id===t.id)&&(t.tier==="explore"||t.planStatus==="已冻结"||(bound && isOfflineImportMode(t))));
    const contexts = allowed.flatMap(t => availableFlows(t).map(({flow, available}) => {
      const suffix = t.id.replace("TASK-", "");
      return {t, flow, available, manifest:(t.tier==="explore"?"EXP-":"MNF-")+suffix,rev:"REV-"+suffix+"-"+t.revision,attempt:"ATT-"+flow};
    }));
    const demoCtx = contexts.find(c => c.available && c.t.id === defId) || contexts.find(c => c.available);
    const demoScope = demoCtx ? demoCtx.t.frozenSamplesManifest || importScope(demoCtx.t) : [];
    const sampleManifestJson = JSON.stringify({
      schema_version: "record-manifest/v2",
      task_id: demoCtx?.t.id || "TASK-2026-003",
      plan_revision_id: demoCtx?.rev || "REV-2026-003-r1",
      manifest_id: demoCtx?.manifest || "MNF-2026-003",
      flow_id: demoCtx?.flow || "FLOW-2026-003-01",
      object_version_id: demoCtx ? (getObject(demoCtx.t.objectId).id + "@" + getObject(demoCtx.t.objectId).swVersion) : "OBJ-OFFICE-01@zhixing-v2.4.1",
      eval_tier: (demoCtx?.t.tier || "formal").toUpperCase(),
      source_kind: "EXISTING_EXTERNAL_RECORD",
      parser_ref: parser,
      mapping_ref: mapping,
      records: demoScope.map(item => ({
        sample_or_case_ref: item.ref || item.id,
        input_ref: "s3://intranet-ai-eval/inputs/" + item.id + ".json",
        output_ref: "s3://intranet-ai-eval/outputs/" + item.id + ".txt",
        trace_ref: "s3://intranet-ai-eval/traces/" + item.id + ".log",
        output_sha256: WalkthroughContracts.sha256(new TextEncoder().encode("合成回传产物，仅供本地演示。\n"))
      }))
    }, null, 2);
    dialog("上传离线结果包",`
      <div class="muted" style="margin-bottom:8px;">用于离线评测（上传已有结果包或线下人工操作录入的结果）：上传或粘贴结果清单（JSON）后进入异步核验，核验通过后方可评分。${helpTip("底层协议兼容既有回传契约，前台仅展示直白中文与必要字段；请使用获准的内网材料地址。")}</div>
      <div class="tools" style="margin:0 0 8px;">
        <button type="button" class="btn btn-secondary btn-sm" id="btn-dl-manifest-tpl">下载标准模板（JSON）</button>
        <button type="button" class="btn btn-workflow-save btn-sm" id="btn-fill-manifest-demo">填入合成示例</button>
      </div>
      <div class="form-grid">
        ${input("manifestFile","上传导入结果清单（JSON）","","file")}
        <div class="form-field">
          <label for="flow">关联评测任务与批次 ${helpTip("默认按结果清单中的任务与批次自动唯一识别；也可手动指定核对")}</label>
          <select id="flow">
            <option value="">按清单自动识别</option>
            ${contexts.map(k=>`<option value="${esc(k.flow)}">${esc(k.t.id)} · ${esc(k.rev)} · ${esc(k.flow)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="sourceKind">数据来源 ${helpTip("离线历史结果：团队线下跑完或人工操作录入后直接上传；平台派单回传：平台派发外部执行后回传")}</label>
          <select id="sourceKind">
            <option value="按清单自动识别">按清单自动识别</option>
            <option value="离线历史结果">离线历史结果</option>
            <option value="平台派单回传">平台派单回传</option>
          </select>
        </div>
        <div class="form-field" id="attempt-wrap" hidden>
          <label for="attempt">${reqLabel("平台派单执行号",true)} ${helpTip("仅当数据来源为「平台派单回传」时必填，须与平台派发记录一致")}</label>
          <input type="text" id="attempt" placeholder="例如：ATT-FLOW-2026-003-01" />
        </div>
      </div>
      <label class="field" style="margin:8px 0;"><span>${reqLabel("导入结果清单（JSON）",true)} ${helpTip("可直接上传上方 JSON 文件或在此粘贴")}</span><textarea id="manifestText" aria-required="true" placeholder="上传或粘贴 JSON 清单，或点击上方「填入合成示例」"></textarea></label>
      <details class="collapsible-box" id="manifest-adv-box">
        <summary>
          <span>高级校核项（已按默认预填，点击展开调整）</span>
          <span class="collapsible-summary-tags">数据解析模板 1.0 · 防重复导入编号 · 本地结果文件校验</span>
        </summary>
        <div class="collapsible-body">
          <div class="form-grid">
            ${select("parser","数据解析模板",["知行记录与办公材料 1.0","尚未配置"])}
            ${input("key","防重复导入编号",receipt)}
            ${input("outputFile","本地结果文件校验（默认随附合成示例）","","file")}
          </div>
        </div>
      </details>
      <details class="collapsible-box" id="manifest-quick-box" style="margin-top:8px;">
        <summary>
          <span>按任务与流水快速登记离线回传包（多包核验台账）</span>
          <span class="collapsible-summary-tags">归属校验 · 版本完整性 · 单包消费</span>
        </summary>
        <div class="collapsible-body">
          <div class="form-grid">
            <div class="form-field">
              <label for="import-task">目标评测任务</label>
              <select id="import-task">
                ${(() => {
                  return targets.map((tk) => `<option value="${esc(tk.id)}" ${defId === tk.id ? "selected" : ""}>${esc(tk.id)} · ${esc(tk.name)}</option>`).join("");
                })()}
              </select>
            </div>
            <div class="form-field">
              <label for="import-flow">回传流水号</label>
              <input type="text" id="import-flow" value="${esc(defId ? nextQuickFlow(defId) : "")}" placeholder="例如：FLOW-TASK-2026-005-01" />
            </div>
            <div class="form-field">
              <label for="import-outcome">核验演练场景</label>
              <select id="import-outcome">
                <option value="ok">正常完整回传包（核验通过）</option>
                <option value="missing">含缺证项回传包（待同包补证）</option>
                <option value="fail">含强制失败项回传包</option>
                <option value="ERR_MISSING_OBJ_VER">异常演练：缺少对象固定版本号</option>
                <option value="ERR_MISSING_SCHEMA_VER">异常演练：缺少清单协议／解析版本</option>
                <option value="ERR_MISSING_MAPPING_VER">异常演练：缺少字段映射版本</option>
                <option value="ERR_IDEM_CONFLICT">异常演练：重复幂等提交</option>
                <option value="ERR_DIFF_PAYLOAD_409">异常演练：同流水摘要冲突</option>
                <option value="ERR_SCOPE_403">异常演练：路径超出内网获准范围</option>
                <option value="ERR_DIGEST_422">异常演练：产物文件摘要不符</option>
              </select>
            </div>
          </div>
          <div style="margin-top:8px;display:flex;gap:8px;align-items:center;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-op011-register">登记离线回传包并进入核验</button>
          </div>
        </div>
      </details>
      <div id="report" role="status" class="usage" style="margin-top:8px;"></div>
    `,"提交核验",submit);
    let packet,serial=0;
    on("btn-dl-manifest-tpl",()=>downloadTemplateFile("offline-eval-manifest-template.json",sampleManifestJson,"application/json;charset=utf-8"));
    on("import-task",()=>{by("import-flow").value=nextQuickFlow(val("import-task"));},"onchange");
    on("btn-op011-register", () => {
      const res = submitOp011RecordImport(val("import-task"), val("import-flow"), val("import-outcome"));
      if (!res.ok) return showImportIssue(res);
      openAcceptedImport(res.importRec, res.message);
    });
    on("btn-fill-manifest-demo",()=>{by("manifestText").value=sampleManifestJson;parse();});
    function syncAttemptVis(parsedJson){
      const sk=val("sourceKind");
      const show=sk==="平台派单回传"||parsedJson?.source_kind==="DISPATCHED_EXTERNAL_EXECUTION";
      if(by("attempt-wrap")) by("attempt-wrap").hidden=!show;
    }
    async function parse(){
      const seq=++serial;packet=null;const report=by("report");report.textContent="有效记录 0 条";by("review-submit").disabled=true;
      delete report.dataset.errorCode;
      by("review-warning").textContent = "";
      delete by("review-warning").dataset.errorCode;
      try{
        if(!val("manifestText")){syncAttemptVis(null);return;}
        const m=JSON.parse(val("manifestText"));
        syncAttemptVis(m);
        const ctx=contexts.find(x=>x.flow===(m.flow_id||val("flow")));
        if(!ctx||val("flow")&&ctx.flow!==val("flow"))throw "流程缺失或归属冲突";
        const {t,flow,manifest,rev,attempt}=ctx,obj=getObject(t.objectId);
        if(!canImportFor(t)){report.dataset.errorCode = "ERR_SCOPE_403"; throw importDenied;}
        if(m.task_id!==t.id||m.manifest_id!==manifest||m.plan_revision_id!==rev||m.object_version_id!==obj.id+"@"+(t.objectVersion||obj.swVersion)||m.eval_tier!==t.tier.toUpperCase())throw "任务、修订、档位、对象版本或清单不符";
        if(m.schema_version!=="record-manifest/v2"||m.parser_ref!==parser||m.mapping_ref!==mapping||val("parser")==="尚未配置")throw "解析或映射版本不符";
        const source={EXISTING_EXTERNAL_RECORD:"离线历史结果",DISPATCHED_EXTERNAL_EXECUTION:"平台派单回传"}[m.source_kind];
        const skVal=val("sourceKind");
        const normSk={外部已有记录:"离线历史结果",受派外部执行:"平台派单回传",按清单识别:"按清单自动识别"}[skVal]||skVal;
        if(!source||normSk!=="按清单自动识别"&&source!==normSk)throw "来源不符";
        if(m.attempt_id && val("attempt") && m.attempt_id!==val("attempt"))throw "执行尝试冲突";
        if(source==="平台派单回传"&&((m.attempt_id||val("attempt"))!==attempt||!t.externalDispatches?.some(x=>x.flow===flow&&x.attempt===attempt&&x.revision===t.revision)))throw "缺少真实匹配的执行尝试";
        if(!val("key")||m.idempotency_key&&m.idempotency_key!==val("key"))throw "防重标识不一致";
        const scope = t.frozenSamplesManifest || importScope(t);
        if (!Array.isArray(m.records) || !m.records.length) throw "样本编号无效";
        const seen = new Set();
        const items = m.records.map(record => {
          const item = scope.find(row => row.id === record.sample_or_case_ref || row.ref === record.sample_or_case_ref);
          if (!item) throw "样本编号无效，未匹配冻结清单";
          if (seen.has(item.id)) {
            const prior = m.records.find(r => r.sample_or_case_ref === record.sample_or_case_ref);
            if (prior !== record && hash(prior) === hash(record)) return null;
            throw "同一冻结项不能重复回传";
          }
          seen.add(item.id);
          const quarantined = !record.output_ref && /^[a-f0-9]{64}$/.test(record.output_sha256);
          return { ...record, itemId: item.id, quarantined };
        }).filter(Boolean);
        const refs=items.flatMap(r=>r.quarantined?[r.input_ref,r.trace_ref]:[r.input_ref,r.output_ref,r.trace_ref]).concat((m.large_attachments||[]).map(x=>x.ref));
        if(refs.some(ref=>!ref?.startsWith("s3://intranet-ai-eval/")||ref.includes(".."))){
          report.dataset.errorCode = "ERR_SCOPE_403";
          throw "材料超出获准范围，无法提交。请改用获准的内网材料地址。";
        }
        const output=by("outputFile").files[0];
        const bytes=output?await output.arrayBuffer():new TextEncoder().encode("合成回传产物，仅供本地演示。\n");
        if(seq!==serial||!report.isConnected)return;
        const bad=items.some(r=>!r.quarantined && r.output_sha256!==WalkthroughContracts.sha256(bytes))||m.large_attachments?.some(a=>!a.purpose||!a.length||!/^[a-f0-9]{64}$/.test(a.sha256)||!a.ref?.startsWith("s3://intranet-"));
        const digest = manifestDigest({...m,flow_id:flow,attempt_id:m.attempt_id || val("attempt")}, bytes);
        packet={taskId:t.id,objectId:t.objectId,revision:t.revision,tier:t.tier,datasetId:t.datasetId,caseSetId:t.caseSetId,flowId:flow,key:val("key"),digest,records:items,duplicates:m.records.length-items.length,sampleCount:items.length,recordOutcome:items.length < scope.length ? "partial" : "pass",sourceSystem:source,mappingVersion:"办公映射 1.0",schemaVersion:"知行记录 1.0",objectVersion:t.objectVersion||obj.swVersion,largeRef:"附件 "+(m.large_attachments?.length||0),bad};
        report.textContent=[t.id,rev,manifest,flow,source,"有效记录 "+items.filter(r=>!r.quarantined).length+" 条，隔离 "+items.filter(r=>r.quarantined).length+" 条",packet.largeRef,items.length < scope.length ? "缺 "+(scope.length-items.length)+" 项，采信后暂不能放行" : "清单完整",bad?"产物摘要待复核":"已解析"].join(" · ");by("review-submit").disabled=false;
      }catch(e){report.textContent+=" · "+(typeof e==="string"?e:"无法解析，请检查清单");}
    }
    function submit(){
      if(!packet||!canImportFor(getTask(packet.taskId)))return warn(importDenied, "ERR_SCOPE_403");
      const existing = existingImport(packet);
      if (existing) return showImportIssue(existing);
      const accepted = {...packet,id:uid("IMP"),importedAt:clock(),pending:true,status:"已受理，待核验"};
      bindMaterials(getTask(packet.taskId), accepted);
      state.evidenceImports.unshift(accepted);
      openAcceptedImport(accepted, "已受理，待核验 · " + accepted.id);
    }
    for(const id of ["flow","sourceKind","attempt","parser","key","outputFile"])on(id,parse,"oninput");
    on("sourceKind",()=>{syncAttemptVis(null);parse();},"onchange");
    on("manifestText",()=>{by("manifestFile").value="";parse();},"oninput");
    on("manifestFile",async e=>{const token=++serial,el=by("manifestText");packet=null;el.value="";by("report").textContent="有效记录 0 条";const text=await e.target.files[0]?.text();if(token===serial&&el.isConnected){el.value=text||"";parse();}},"onchange");
    parse();
  }
  function renderMetricsInner() {
    const role = getRoleObj();
    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">指标与检查包（${state.metrics.length}）</h2>
          <button class="btn btn-primary btn-sm" id="btn-new-metric">+ 新建指标／检查包</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>指标编号与名称</th><th>领域</th><th>权威评分实现</th><th>门槛级别</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              ${state.metrics.map((m, idx) => {
                const st = m.status || "已发布";
                const canReview = st === "待独立审核" && (role.id === "qa_auditor" || role.id === "biz_owner") && role.name !== m.createdBy;
                return `
                  <tr>
                    <td><strong>${esc(m.name)}</strong><div class="muted mono">${esc(m.id)}</div><div class="muted">${esc(m.desc)}</div></td>
                    <td class="col-nowrap">${esc(m.category.toUpperCase())}</td>
                    <td>${esc(m.scorer)}</td>
                    <td class="col-nowrap">${badgeHtml(m.level, m.level.includes("BLOCK") ? "danger" : "neutral")}</td>
                    <td class="col-nowrap">${badgeHtml(st, st === "已发布" ? "success" : "warning")}</td>
                    <td class="col-nowrap">
                      <button type="button" class="text-btn" data-metric-detail="${idx}">查看详情</button>
                      ${st === "待独立审核"
                        ? (canReview ? `<button class="btn btn-primary btn-sm" data-approve-metric="${idx}">独立审核发布</button>` : `<span class="muted">待独立审核（禁 ${esc(m.createdBy || "创建人")} 自审）</span>`)
                        : `${versionButton(m)}`}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
  function renderScorersInner() {
    const role = getRoleObj();
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">评分器管理（${state.scorers.length}）</h2>
            <div class="muted">评分器实现指标计算（规则 / 检查包 / 模型裁判）；新建评分器须经独立审核或 正式校准后方可发布并用于正式评分。</div>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-new-scorer">+ 新建评分器</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>评分器名称与实现引用</th><th>类型</th><th>绑定指标</th><th>输入与参考契约</th><th>资格与状态</th><th>操作</th></tr></thead>
            <tbody>
              ${state.scorers.map((s, idx) => {
                const canReviewDet = s.status === "待独立审核" && role.id === "qa_auditor" && role.name !== s.createdBy;
                return `
                  <tr>
                    <td><strong>${esc(s.name)}</strong><div class="muted mono">${esc(s.id)} · ${esc(s.implRef)}</div></td>
                    <td class="col-nowrap">${badgeHtml(s.type, s.type === "模型裁判" ? "ai" : "info")}</td>
                    <td class="mono">${esc(s.metricIds.join(", "))}</td>
                    <td>
                      <div>输入：${esc(s.inputContract)}</div>
                      <div class="muted">参考：${esc(s.refContract)}</div>
                      ${(s.type === "确定性规则" || s.acceptsReferenceDict) ? `
                        <div style="margin-top:4px;">
                          <label style="font-size:11.5px;display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
                            <span class="muted">参考字典（精确版本）：</span>
                            <select data-scorer-ref-dict="${idx}" style="max-width:240px;font-size:11.5px;" ${writer() ? "" : "disabled"}>
                              <option value="">不绑定参考字典</option>
                              ${(state.referenceDicts || []).filter(rd => rd.status === "已发布" && rd.availability !== "RETIRED").map(rd => `<option value="${esc(rd.id)}" ${s.boundReferenceDictId === rd.id ? "selected" : ""}>${esc(rd.name)} · ${esc(rd.version)}（${esc(rd.sha256.slice(0, 8))}）</option>`).join("")}
                            </select>
                          </label>
                        </div>
                      ` : ""}
                    </td>
                    <td class="col-nowrap">${badgeHtml(s.qualStatus, s.qualStatus.includes("已获") ? "success" : "warning")}<div class="muted">${esc(s.status)}</div></td>
                    <td class="col-nowrap">
                      ${s.type === "模型裁判" && !s.qualStatus.includes("已获")
                        ? `<button class="text-btn" data-go-calib="${s.id}">去正式校准 →</button>`
                        : s.status === "待独立审核"
                          ? (canReviewDet ? `<button class="btn btn-primary btn-sm" data-approve-scorer="${idx}">周经理独立审核发布</button>` : `<span class="muted">待周经理独立审核</span>`)
                          : `<span class="muted">已发布</span>`}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
  // A-09: Restore cd06fa0 visual grade for Judge Debug, Calibration & Envs
  function renderJudgeDebugInner(){
    const d=state.judgeDebug;
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">裁判 Prompt 快速调试试算（草稿助手 · 不替代正式校准）</h2>
            <div class="muted">修改提示词与推理温度后点击试跑，完整保留输入并刷新分歧样例定位；试算不授予正式评分资格。</div>
          </div>
          ${badgeHtml("20 题小样本草稿试算","info")}
        </div>
        <div class="grid-2">
          <div>
            <label class="field"><span>${reqLabel("裁判提示词草稿",true)}</span><textarea rows="5" id="prompt" aria-required="true">${esc(d.prompt)}</textarea></label>
            <div class="tools" style="margin-top:8px;">
              ${input("param","推理温度",d.temp??"0.2","text",true)}
              ${button("试跑 20 题人工标尺","debug","",true)}
            </div>
          </div>
          <div class="kpi-card" style="background:var(--surface-subtle);">
            <div class="kpi-label">草稿试算参考（仅用于调试，不授正式资格）</div>
            <div class="kpi-value" style="font-size:20px;color:var(--primary);margin:8px 0;">${esc(d.debug||"尚未运行试算")}</div>
            <div class="muted">上次试算参考：${esc(d.lastAgree||"20 题人工标尺对齐")}</div>
            <p class="muted" style="margin:8px 0 0;">草稿调优达标后，请切换至「裁判资格校准」页签运行 200 题独立金标正式校准，并由质量审核人（周经理）签发 90 天正式资格。</p>
          </div>
        </div>
      </div>
    `;
  }
  function canIssue(record, scorer){
    const distinctPerson = !state.demoFlags.samePerson && record.owner !== state.currentRole;
    return qualityRole() && distinctPerson && record.pass &&
      !record.signed && scorer && !scorer.expires && !retired(scorer) &&
      record.hash===scorer.fingerprint;
  }
  function renderCalibrationInner(){
    const s=state.judgeDebug;
    const role=getRoleObj();
    const cd=state.calibDraft ||= { goldId:"", standardId:"", judgeId:"", model:"Intranet-Qwen2.5-72B@v2026.01", temp:String(s.temp??0.2), frozen:false, frozenHash:"", frozenAt:"", frozenSnapshot:null };
    const goldList=(state.goldSets||[]);
    const approvedGolds=goldList.filter(g=>g.status==="已批准封存" && g.holdoutState!=="EXPOSED");
    const stdList=(state.calibStandards||[]);
    const approvedStds=stdList.filter(x=>x.status==="已批准");
    const judgeList=state.scorers.filter(x=>x.type==="模型裁判");
    if(!cd.goldId && approvedGolds[0]) cd.goldId=approvedGolds[0].id;
    if(!cd.standardId && approvedStds[0]) cd.standardId=approvedStds[0].id;
    if(!cd.judgeId && judgeList[0]) cd.judgeId=judgeList[0].id;
    const curGold=goldList.find(g=>g.id===cd.goldId)||null;
    const curStd=stdList.find(x=>x.id===cd.standardId)||null;
    const curJudge=judgeList.find(j=>j.id===cd.judgeId)||judgeList[0]||null;
    const hasValidGold=Boolean(curGold && curGold.status==="已批准封存" && curGold.holdoutState!=="EXPOSED");
    const hasValidStd=Boolean(curStd && curStd.status==="已批准");
    const hasCalibRun=state.calibrations.length>0;
    const hasIssued=state.calibrations.some(x=>Boolean(x.signed));
    const stages=[
      { num:1, title:"准备独立金标", done:hasValidGold, owner:"独立专家评审（≥2人盲评+仲裁+质审锁定）", status:hasValidGold?`就绪（${curGold.name}）`:(curGold?.holdoutState==="EXPOSED"?"已曝光退役（EXPOSED）":"缺独立金标"), next:hasValidGold?"已就绪":"新建/去专家评审生产" },
      { num:2, title:"审批预先批准标准", done:hasValidStd, owner:roleTitleById("qa_auditor"), status:hasValidStd?`已批准（≥${curStd.minAgreement}% / 严重误放行≤${curStd.maxSevereFalsePass}）`:(stdList.length?"待质量审核人审批":"缺预先批准标准"), next:hasValidStd?"已批准":"起草并送质审批准" },
      { num:3, title:"计划冻结", done:Boolean(cd.frozen && hasValidGold && hasValidStd), owner:roleTitleById("eval_owner"), status:cd.frozen?`已冻结（${cd.frozenHash.slice(0,8)}）`:"未冻结（运行前必锁）", next:cd.frozen?"已锁门槛禁事后修改":"冻结校准计划" },
      { num:4, title:"运行封存校准", done:hasCalibRun, owner:roleTitleById("eval_owner"), status:hasCalibRun?`已运行（${state.calibrations[0].status}）`:"待运行", next:hasCalibRun?"已出混淆矩阵":"在冻结计划下运行" },
      { num:5, title:"独立质量签发", done:hasIssued, owner:`独立${roleTitleById("qa_auditor")}（异于运行者）`, status:hasIssued?"已签发 90 天资格":"待独立质审签发（达标不自动发证）", next:hasIssued?"已发证只读":"质审逐项核验后签发" },
    ];
    const canFreezeCalib=Boolean(writer() && hasValidGold && hasValidStd && curJudge && !cd.frozen);
    const canRunCalib=Boolean(writer() && hasValidGold && hasValidStd && curJudge && cd.frozen);
    return `
      <div class="alert alert-info"><div><strong>独立校准金标与五阶段门禁（UX-008～010 / CS-09～14）：</strong>正式校准须按「准备独立金标 → 审批预先批准标准 → 计划冻结 → 运行封存校准 → 独立质量签发」五阶段推进。严禁待校准 AI 裁判自造金标；缺金标/缺标准/未冻结仅可存草稿、禁运行封存校准、禁事后修改门槛；统计达标不自动发证。</div></div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">裁判资格校准全阶段进度（5 阶段状态 · 处理人 · 下一步）</h2>
            <div class="muted">若当前零资产尚未准备金标或标准，可先切回「确定性规则／纯人工」完成首次评测（路径 A），不阻塞业务启动。</div>
          </div>
          <div class="tools" style="margin:0;">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-calib-fastpath-a">先切确定性规则／纯人工首次评测 →</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-calib-goto-human">去独立人工评测生产金标 →</button>
          </div>
        </div>
        <div class="calib-stage-grid" id="calib-stage-tracker">
          ${stages.map(st=>`
            <div class="calib-stage-card ${st.done?"stage-done":"stage-pending"}" data-calib-stage="${st.num}">
              <div class="calib-stage-top"><strong>${st.done?"✓ ":""}阶段 ${st.num} · ${esc(st.title)}</strong>${badgeHtml(st.done?"已完成":"待处理",st.done?"success":"warning")}</div>
              <div class="muted" style="font-size:11.5px;margin-top:4px;"><strong>状态：</strong>${esc(st.status)}</div>
              <div class="muted" style="font-size:11.5px;"><strong>处理人：</strong>${esc(st.owner)}</div>
              <div class="muted" style="font-size:11.5px;"><strong>下一步：</strong>${esc(st.next)}</div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">独立金标集管理（${goldList.length}）</h2>
              <div class="muted">开发／验证／封存留出三域来源组严格互斥；无封存权限账号与 AI 助手均不可见留出集逐例答案。</div>
            </div>
            <div class="tools" style="margin:0;">
              <button type="button" class="btn btn-primary btn-sm" id="btn-new-goldset">+ 登记独立金标集</button>
              <button type="button" class="btn btn-danger-outline btn-sm" id="btn-test-self-gold" title="验证红线：待校准裁判严禁自造金标">演练：裁判自造金标（应拦截）</button>
            </div>
          </div>
          ${goldList.length ? `
            <div class="table-wrap"><table class="data-table" style="min-width:440px;">
              <thead><tr><th>金标版本与三域隔离</th><th>状态</th><th class="col-actions">操作</th></tr></thead>
              <tbody>
                ${goldList.map((g,gi)=>`<tr>
                  <td><strong>${esc(g.name)} ${esc(g.version)}</strong><div class="muted mono">${esc(g.id)} · ${g.totalCount} 题 · 三域互斥(${esc(g.devGroup)}/${esc(g.valGroup)}/${esc(g.holdoutGroup)})</div></td>
                  <td class="col-nowrap">${badgeHtml(g.holdoutState==="EXPOSED"?"EXPOSED（已曝光退役）":g.status, g.holdoutState==="EXPOSED"?"danger":g.status==="已批准封存"?"success":"warning")}</td>
                  <td class="col-actions"><div class="tools" style="margin:0;">
                    <button type="button" class="text-btn" data-view-gold="${gi}">查看详情</button>
                    ${g.status!=="已批准封存"&&qualityRole()?`<button type="button" class="btn btn-primary btn-sm" data-approve-gold="${gi}">质审锁定</button>`:""}
                  </div></td>
                </tr>`).join("")}
              </tbody>
            </table></div>
          ` : `<div class="empty-state" data-empty-kind="zero_assets" style="padding:16px;"><h4>尚无独立金标集（冷启动空态 · UX-008）</h4><p>请通过「独立人工评测（≥2 名独立评审员盲评 + 独立仲裁 + 质审锁定）」生产独立金标，或点击上方「+ 登记独立金标集」录入已锁定金标；严禁待校准裁判自造金标。</p></div>`}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">预先批准标准管理（${stdList.length}）</h2>
              <div class="muted">指标口径与门禁阈值分离，无未获批默认硬阈值；严重误放行按独立硬门槛（≤ 0）判定。</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-new-calib-std">+ 起草预先批准标准</button>
          </div>
          ${stdList.length ? `
            <div class="table-wrap"><table class="data-table" style="min-width:440px;">
              <thead><tr><th>标准版本与硬门槛</th><th>状态</th><th class="col-actions">操作</th></tr></thead>
              <tbody>
                ${stdList.map((st,si)=>`<tr>
                  <td><strong>${esc(st.name)} ${esc(st.version)}</strong><div class="muted">一致率 ≥ ${st.minAgreement}% · 严重误放行 ≤ ${st.maxSevereFalsePass} · 样本 ≥ ${st.minSampleCount}</div></td>
                  <td class="col-nowrap">${badgeHtml(st.status,st.status==="已批准"?"success":"warning")}</td>
                  <td class="col-actions"><div class="tools" style="margin:0;">
                    <button type="button" class="text-btn" data-view-std="${si}">查看详情</button>
                    ${st.status!=="已批准"&&qualityRole()?`<button type="button" class="btn btn-primary btn-sm" data-approve-std="${si}">独立质审批准</button>`:""}
                  </div></td>
                </tr>`).join("")}
              </tbody>
            </table></div>
          ` : `<div class="empty-state" data-empty-kind="zero_assets" style="padding:16px;"><h4>尚无预先批准标准（冷启动空态 · UX-009）</h4><p>缺少预先批准标准时仅可保存校准草稿，禁止冻结或运行封存校准，且禁止校准运行后事后调整门槛。</p></div>`}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">模型裁判正式资格校准工作区（冻结计划 → 运行校准 → 独立签发）</h2>
            <div class="muted">适用范围：办公文档 · 规约 1.0 · 预处理 1.0 · 解析 1.0 · 提示词指纹 <span class="mono">${hash(s.prompt).slice(0,8)}</span></div>
          </div>
          ${badgeHtml(cd.frozen?"计划已冻结（门槛锁定禁事后修改）":"计划草稿（冻结前不可运行封存校准）", cd.frozen?"success":"warning")}
        </div>
        ${grid(
          select("gold","独立金标集（已批准且未曝光）",approvedGolds.length?approvedGolds.map(g=>[g.id,`${g.name} ${g.version} · ${g.totalCount} 题`]):[["","暂无已批准可用独立金标集"]],cd.goldId),
          select("judge","待校准裁判（评分器版本）",judgeList.length?pairs(judgeList):[["","暂无待校准模型裁判"]],cd.judgeId),
          select("model","底层裁判模型（内网白名单）",["Intranet-Qwen2.5-72B@v2026.01","Intranet-DeepSeek-R1-Distill-70B@v2026.01","Intranet-GLM4-Plus@v2026.01"],cd.model||"Intranet-Qwen2.5-72B@v2026.01",true),
          input("temperature","推理温度",cd.temp??s.temp??0.2,"text",true),
          select("standard","预先批准标准（须先审批通过）",approvedStds.length?approvedStds.map(x=>[x.id,`${x.name} · 一致率 ≥ ${x.minAgreement}% · 严重误放行 ≤ ${x.maxSevereFalsePass}`]):[["","暂无已批准校准标准"]],cd.standardId)
        )}
        ${cd.frozen ? `<div class="alert alert-success" style="margin-top:8px;"><div><strong>校准计划已冻结（${esc(cd.frozenAt)} · 指纹 ${esc(cd.frozenHash.slice(0,8))}）：</strong>金标版本与预先批准标准阈值已锁定，严禁事后修改门槛。如需调整标准，须新建校准修订并重走审批与冻结。</div></div>` : ""}
        <div class="tools">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-calib-save-draft">保存校准草稿</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-calib-freeze" ${canFreezeCalib?"":"disabled title=\"须同时具备已批准未曝光金标集、已批准预先标准与待校准裁判后方可冻结\""}>冻结校准计划（锁定门槛）</button>
          ${button("运行 200 题正式校准","calibrate",canRunCalib?"":"缺已批准金标/标准或尚未冻结校准计划，禁止运行封存校准",canRunCalib)}
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h2 class="card-title">本次校准记录与资格签发（${state.calibrations.length}）</h2></div>
        ${table("固定配置与指纹|总体与严重误放行|混淆矩阵与分歧|资格与操作",state.calibrations.map((x,i)=>[
          `<span class="mono">${esc(x.label)}</span>`,esc(x.result),esc(x.matrix),
          bar(badgeHtml(x.status,statusTone(x.status)),x.signed?button("基于此版新建修订","judgeRev"+i):button("签发 90 天资格","issue"+i,canIssue(x,currentAsset(x.id))?"":"须使用当前版本的有效达标记录，由独立于运行者的质量审核人签发一次（达标不自动发证）",canIssue(x,currentAsset(x.id))))
        ]))}
      </div>
      <div class="card">
        <div class="card-header"><h2 class="card-title">既有历史资格记录（${state.calibrationJobs.length}）</h2></div>
        ${table("模型裁判|独立校准金标|一致率 / Kappa|严重误放行|状态",state.calibrationJobs.map(x=>[
          `<strong>${esc(x.scorerName)}</strong><div class="muted mono">${esc(x.id)}</div>`,
          esc(x.calibDataset),
          x.kappa!==null?`<strong>Kappa = ${x.kappa}</strong><div class="muted">${esc(x.agreeRate)}</div>`:esc(x.agreeRate),
          x.severeFalsePass!==null?badgeHtml(x.severeFalsePass===0?"0（达标）":String(x.severeFalsePass),x.severeFalsePass===0?"success":"danger"):"—",
          badgeHtml(x.status,statusTone(x.status))
        ]))}
      </div>
    `;
  }
  function calibrate(){
    const cd=state.calibDraft;
    const goldObj=(state.goldSets||[]).find(g=>g.id===val("gold") && g.status==="已批准封存" && g.holdoutState!=="EXPOSED");
    const stdObj=(state.calibStandards||[]).find(x=>x.id===val("standard") && x.status==="已批准");
    const scorer=state.scorers.find(s=>s.id===val("judge"));
    if(!goldObj || !stdObj){
      audit("拦截未准备金标或预先批准标准的校准运行","CALIB_STANDARD_REQUIRED · 400 阻断");
      return toast("阻断：缺少已批准未曝光的独立金标集或预先批准标准，仅可保存草稿，禁止运行封存校准！");
    }
    if(!cd?.frozen){
      audit("拦截未冻结计划的封存校准运行","CALIB_PLAN_NOT_FROZEN · 400 阻断");
      return toast("阻断：请先点击「冻结校准计划」锁定金标与标准门槛，再运行封存校准！");
    }
    if(!writer()||!scorer||!val("temperature")||!val("model"))return toast("请补全裁判与参数");
    if(state.calibrations.some(x=>x.signed&&x.id===scorer.id)||scorer.qualStatus?.startsWith("已获正式资格")){
      return dialog("已签发版本只读","请新建修订，重新校准后签发。","基于此版新建修订",()=>revision(scorer));
    }
    const config={gold:`${goldObj.name} ${goldObj.version}`,goldId:goldObj.id,model:val("model"),param:val("temperature"),prompt:state.judgeDebug.prompt,standard:`${stdObj.name} · 一致率≥${stdObj.minAgreement}% · 严重误放行≤${stdObj.maxSevereFalsePass}`,standardId:stdObj.id,scope:"办公文档",rubric:"1.0",preprocess:"1.0",parser:"1.0",id:scorer.id};
    const flags=state.demoFlags;
    const total=flags.shortGold?180:(goldObj.totalCount||200),wrong=flags.lowAgreement?30:6,severe=flags.falsePass?1:0;
    const minimum=Number(stdObj.minAgreement||90),maxSevere=Number(stdObj.maxSevereFalsePass??0),rate=(total-wrong)*100/total,pass=total>=(stdObj.minSampleCount||200)&&rate>=minimum&&severe<=maxSevere;
    const status=total<(stdObj.minSampleCount||200)?"暂不能判定":pass?"达标，待独立质审签发":"未达标";
    scorer.fingerprint=hash(config);
    state.calibrations.unshift({id:scorer.id,owner:state.currentRole,config,hash:scorer.fingerprint,pass,status,label:[scorer.id,config.model,config.param,config.gold,config.standard,scorer.fingerprint.slice(0,8)].join(" · "),result:total+" 题 · 一致 "+rate.toFixed(1)+"% · 严重误放行 "+severe,matrix:`正确放行 ${Math.floor(total/2)-wrong+severe}，正确拒绝 ${Math.ceil(total/2)-severe}，误拒 ${wrong-severe}，误放 ${severe}。分歧 1～${wrong} 题${severe?"，第 1 题严重误放":""}`});
    audit("运行封存校准",`${scorer.id} · 金标 ${goldObj.id} · 标准 ${stdObj.id} · 结果：${status}（统计达标不自动发证）`);
    render();
  }
  function bindCalibration(){
    on("debug",()=>{
      const d=state.judgeDebug;d.prompt=val("prompt");d.temp=val("param");
      if(!d.prompt||!d.temp)return toast("请填写提示词和参数");
      const f=hash([d.prompt,d.temp]);
      d.debug=`一致 ${15+parseInt(f.slice(0,4),16)%5}/20 · 分歧样例 ${f.slice(0,6)}`;render();
    });
    const cd=state.calibDraft;
    if(cd){
      for(const [id,key] of [["gold","goldId"],["standard","standardId"],["judge","judgeId"],["model","model"],["temperature","temp"]]){
        on(id,()=>{
          if(cd.frozen){
            audit("拦截校准冻结后修改门槛/配置","CALIB_POSTHOC_LOCKED · 409 阻断");
            render();
            return toast("禁止事后修改门槛或金标：校准计划已冻结，如需变更请新建修订重新审批！");
          }
          cd[key]=val(id);render();
        },"onchange");
      }
    }
    on("btn-calib-fastpath-a",()=>{
      state.topModule="eval";state.evalTab="tasks";render();
      toast("已跳转评测任务：路径 A 可直接使用确定性规则或纯人工完成首次评测，不依赖 AI 裁判。");
    });
    on("btn-calib-goto-human",()=>{
      state.topModule="eval";state.evalTab="human_eval";state.activeTaskId=null;render();
      toast("已进入独立人工评测：请安排 ≥2 名独立真实评审员盲评 + 独立仲裁 + 质审锁定以生产独立金标。");
    });
    on("btn-test-self-gold",()=>{
      audit("拦截待校准 AI 裁判自造金标","JUDGE_CANNOT_SELF_GOLD · 403 红线拦截");
      toast("红线拦截（JUDGE_CANNOT_SELF_GOLD）：待校准 AI 裁判严禁自造或自动标注独立校准金标集，必须通过独立人工双盲+仲裁+质审锁定生产！");
    });
    on("btn-new-goldset",()=>{
      if(!writer()&&!qualityRole())return toast(denied);
      dialog("登记独立校准金标集（三域来源组互斥校验 · UX-008）",`
        <div class="alert alert-info" style="margin-bottom:8px;"><div>独立金标必须来自「≥2 名独立真实评审员盲评 + 独立仲裁 + 质审锁定」，严禁待校准 AI 裁判自造；开发/验证/封存留出三域来源组编号必须互不重叠。</div></div>
        <div class="form-grid">
          ${input("gs-name","金标集名称","独立业务校准金标 v1","text",true)}
          ${select("gs-origin","生产来源（合规校验）",[["human_blind","独立人工双盲（≥2名评审员）+ 独立仲裁 + 质审锁定"],["self_judge","使用待校准 AI 裁判自动生成（合规红线，提交将被拦截）"]],"human_blind",true)}
          ${input("gs-dev","开发域来源组编号","SRC-DEV-A","text",true)}
          ${input("gs-val","验证域来源组编号","SRC-VAL-B","text",true)}
          ${input("gs-hold","封存留出域来源组编号","SRC-HOLD-C","text",true)}
          ${input("gs-cnt","样本总数（正式校准需 ≥ 200 题）","200","number",true)}
        </div>
      `,"保存并送质审锁定",()=>{
        if(val("gs-origin")==="self_judge"){
          audit("拦截待校准裁判自造金标登记","JUDGE_CANNOT_SELF_GOLD · 403 红线拦截");
          return warn("红线拦截（JUDGE_CANNOT_SELF_GOLD）：待校准 AI 裁判严禁自造金标，请选择独立人工双盲+仲裁+质审锁定来源！","JUDGE_CANNOT_SELF_GOLD");
        }
        const dev=val("gs-dev").trim(), va=val("gs-val").trim(), ho=val("gs-hold").trim();
        if(!val("gs-name").trim()||!dev||!va||!ho)return warn("请填写名称与全部三个来源组编号");
        if(new Set([dev,va,ho]).size<3){
          audit("拦截三域来源组重叠金标登记","SOURCE_GROUP_OVERLAP · 400 阻断");
          return warn("三域互斥校验失败：开发域、验证域与封存留出域的来源组编号必须严格互不相同！","SOURCE_GROUP_OVERLAP");
        }
        const g={
          id:uid("GOLD"), name:val("gs-name").trim(), version:"v1.0", scope:"办公文档",
          totalCount:Math.max(20,Number(val("gs-cnt"))||200),
          sourceOrigin:"独立人工盲评（双评+独立仲裁+质审锁定）",
          devGroup:dev, valGroup:va, holdoutGroup:ho,
          status:"待质审锁定", holdoutState:"SEALED",
          createdByRole:state.currentRole,
          raters:["陈工","李工"], arbiter:"林工", lockedBy:null, createdAt:clock(),
          sealedPreview:[{code:"GLD-NEW-01",summary:"封存留出样本 #01",answer:"【封存参考答案】严禁对无封存权限账号或 AI 助手暴露。"}]
        };
        (state.goldSets||=[]).unshift(g);
        if(state.calibDraft) state.calibDraft.goldId=g.id;
        audit("登记独立金标集草稿",`${g.id} · 三域互斥(${dev}/${va}/${ho}) · 待质审锁定`);
        done(`已登记独立金标集「${g.name}」（三域互斥通过），请由独立质量审核人完成封存锁定。`);
      });
    });
    all("[data-approve-gold]").forEach(b=>b.onclick=()=>{
      const g=(state.goldSets||[])[Number(b.dataset.approveGold)];
      if(!g||!qualityRole())return toast("仅质量审核人可执行独立金标锁定");
      if(state.demoFlags.samePerson||g.createdByRole===state.currentRole){
        audit("拦截单账号自建自锁金标","SAME_ACTOR_BLOCKED · 403");
        return toast("红线拦截：单账号不得自建自锁独立金标，须由独立质量审核人真实账号锁定！");
      }
      g.status="已批准封存";g.lockedBy=getRoleObj().name;
      if(state.calibDraft && !state.calibDraft.goldId) state.calibDraft.goldId=g.id;
      audit("质审锁定独立金标集",`${g.id} · 锁定人 ${g.lockedBy}`);
      render();toast(`已锁定封存独立金标集 ${g.name}！`);
    });
    all("[data-view-gold]").forEach(b=>b.onclick=()=>{
      const g=(state.goldSets||[])[Number(b.dataset.viewGold)];
      if(!g)return;
      const canSeeHoldout = qualityRole() && !state.demoFlags.refLost;
      openModal(`
        <div class="modal-header"><h3>独立金标集版本详情 · ${esc(g.name)} ${esc(g.version)}</h3><button type="button" class="icon-btn" id="m-close">✕</button></div>
        <div class="review-detail">
          <p><strong>编号：</strong><span class="mono">${esc(g.id)}</span> ｜ <strong>样本数：</strong>${g.totalCount} 题 ｜ <strong>状态：</strong>${badgeHtml(g.holdoutState==="EXPOSED"?"EXPOSED（已曝光退役）":g.status, g.holdoutState==="EXPOSED"?"danger":"success")}</p>
          <p><strong>三域来源组互斥：</strong>开发 <span class="mono">${esc(g.devGroup)}</span> ／ 验证 <span class="mono">${esc(g.valGroup)}</span> ／ 封存留出 <span class="mono">${esc(g.holdoutGroup)}</span>（互不重叠）</p>
          <p><strong>独立生产链：</strong>盲评员 ${esc((g.raters||[]).join("、"))} → 独立仲裁 ${esc(g.arbiter||"—")} → 质审锁定 ${esc(g.lockedBy||"待锁定")}</p>
          <div class="fieldset-box" style="margin-top:8px;">
            <div class="fieldset-title">封存留出集逐例答案防泄露门禁（CS-11 / P0 红线）</div>
            ${canSeeHoldout
              ? (g.holdoutState==="EXPOSED"
                ? `<div class="alert alert-danger" style="margin:0;"><div><strong>该留出集已标记 EXPOSED 退役：</strong>因发生逐例答案曝光，已永久禁止再用于正式校准。</div></div>${(g.sealedPreview||[]).map(p=>`<div class="muted" style="margin-top:6px;"><span class="mono">${esc(p.code)}</span> ${esc(p.summary)}：${esc(p.answer)}</div>`).join("")}`
                : `<p class="muted" style="margin:0 0 8px;">封存留出集默认保持密闭不展示逐例答案；一旦逐例曝光将立即标为 <code>EXPOSED</code> 退役。</p><button type="button" class="btn btn-danger-outline btn-sm" id="btn-expose-holdout">演练：查看封存逐例答案（立即标 EXPOSED 退役）</button>`)
              : `<div class="ref-masked-box" data-sealed-masked="true"><strong>已严格脱敏（PERMISSION_DENIED）：</strong>当前账号「${esc(getRoleObj().name)}」无封存留出集读取权限（AI 助手亦不可读），逐例参考答案不可见。</div>`}
          </div>
        </div>
        <div class="modal-footer"><button type="button" class="btn btn-primary" id="m-cancel">返回裁判校准页</button></div>
      `);
      on("m-close",closeModal);on("m-cancel",closeModal);
      on("btn-expose-holdout",()=>{
        g.holdoutState="EXPOSED";g.status="已曝光退役（EXPOSED）";
        if(state.calibDraft?.goldId===g.id){state.calibDraft.goldId="";state.calibDraft.frozen=false;}
        audit("封存留出集逐例曝光退役",`${g.id} · EXPOSED（永久退出正式校准）`);
        closeModal();render();toast(`封存留出集 ${g.name} 发生逐例曝光，已立即标为 EXPOSED 退役！`);
      });
    });
    on("btn-new-calib-std",()=>{
      if(!writer()&&!qualityRole())return toast(denied);
      dialog("起草预先批准标准（指标口径与硬门槛分离 · UX-009 / CS-12）",`
        <div class="alert alert-info" style="margin-bottom:8px;"><div>冷启动无未获批默认硬阈值；标准起草后须由独立质量审核人批准生效，冻结校准计划后禁止事后修改门槛。</div></div>
        <div class="form-grid">
          ${input("std-name","标准名称","首次业务校准标准 v1","text",true)}
          ${input("std-agree","总体一致率下限（%）","90","number",true)}
          ${input("std-severe","严重误放行硬门槛上限（独立硬门槛，建议 0）","0","number",true)}
          ${input("std-cnt","最低有效样本数","200","number",true)}
        </div>
        ${input("std-basis","指标口径与判定依据说明","总体一致率与严重误放行分离判定，严重误放行实行零容忍硬门槛","text",true)}
      `,"提交预先批准标准（待质审审批）",()=>{
        const name=val("std-name").trim(), agree=Number(val("std-agree")), sev=Number(val("std-severe")), cnt=Number(val("std-cnt"));
        if(!name||!(agree>=50&&agree<=100)||!(sev>=0)||!(cnt>=20))return warn("请填写合法的标准名称、一致率（50–100）、严重误放行上限（≥0）与样本数");
        const st={id:uid("STD"),name,version:"v1.0",scope:"办公文档",minAgreement:agree,maxSevereFalsePass:sev,minSampleCount:cnt,metricBasis:val("std-basis").trim()||"指标口径与硬门槛分离",status:"待质审审批",createdByRole:state.currentRole,approvedBy:null,approvedAt:null};
        (state.calibStandards||=[]).unshift(st);
        audit("起草预先批准标准",`${st.id} · 一致率≥${agree}% · 严重误放行≤${sev} · 待质审批准`);
        done(`已提交预先批准标准「${name}」，请切换至独立质量审核人审批生效。`);
      });
    });
    all("[data-approve-std]").forEach(b=>b.onclick=()=>{
      const st=(state.calibStandards||[])[Number(b.dataset.approveStd)];
      if(!st||!qualityRole())return toast("仅质量审核人可批准预先批准标准");
      if(state.demoFlags.samePerson||st.createdByRole===state.currentRole){
        audit("拦截单账号自建自批标准","SAME_ACTOR_BLOCKED · 403");
        return toast("红线拦截：单账号不得自建自批校准标准，须由独立质量审核人审批！");
      }
      st.status="已批准";st.approvedBy=`${getRoleObj().name}（${getRoleObj().title}）`;st.approvedAt=clock();
      if(state.calibDraft && !state.calibDraft.standardId) state.calibDraft.standardId=st.id;
      audit("质审批准预先批准标准",`${st.id} · 批准人 ${st.approvedBy}`);
      render();toast(`预先批准标准「${st.name}」已获批生效！`);
    });
    all("[data-view-std]").forEach(b=>b.onclick=()=>{
      const st=(state.calibStandards||[])[Number(b.dataset.viewStd)];
      if(!st)return;
      dialog(`预先批准标准详情 · ${st.name} ${st.version}`,`
        <p><strong>编号：</strong><span class="mono">${esc(st.id)}</span> ｜ <strong>状态：</strong>${badgeHtml(st.status,st.status==="已批准"?"success":"warning")}</p>
        <p><strong>总体一致率门槛：</strong>≥ ${st.minAgreement}% ｜ <strong>严重误放行独立硬门槛：</strong>≤ ${st.maxSevereFalsePass} ｜ <strong>最低样本数：</strong>${st.minSampleCount}</p>
        <p><strong>口径说明：</strong>${esc(st.metricBasis)}</p>
        <p><strong>批准留痕：</strong>${esc(st.approvedBy||"待独立质量审核人审批")} ${st.approvedAt?`（${esc(st.approvedAt)}）`:""}</p>
      `);
    });
    on("btn-calib-save-draft",()=>{
      if(cd){cd.goldId=val("gold");cd.standardId=val("standard");cd.judgeId=val("judge");cd.model=val("model");cd.temp=val("temperature");}
      audit("保存裁判校准草稿",`金标 ${cd?.goldId||"未选"} · 标准 ${cd?.standardId||"未选"}`);
      toast("已保存校准计划草稿（未冻结不可运行封存校准）。");
    });
    on("btn-calib-freeze",()=>{
      const goldObj=(state.goldSets||[]).find(g=>g.id===val("gold")&&g.status==="已批准封存"&&g.holdoutState!=="EXPOSED");
      const stdObj=(state.calibStandards||[]).find(x=>x.id===val("standard")&&x.status==="已批准");
      const scorer=state.scorers.find(s=>s.id===val("judge"));
      if(!writer()||!goldObj||!stdObj||!scorer){
        audit("拦截不完整校准计划冻结","CALIB_FREEZE_BLOCKED · 400");
        return toast("须同时具备已批准未曝光独立金标集、已批准预先标准与待校准裁判后方可冻结！");
      }
      cd.goldId=goldObj.id;cd.standardId=stdObj.id;cd.judgeId=scorer.id;cd.model=val("model");cd.temp=val("temperature");
      cd.frozen=true;cd.frozenAt=clock();cd.frozenHash=hash({g:goldObj.id,s:stdObj.id,j:scorer.id,m:cd.model,t:cd.temp,a:stdObj.minAgreement,sv:stdObj.maxSevereFalsePass});
      audit("冻结裁判校准计划",`${scorer.id} · 指纹 ${cd.frozenHash.slice(0,8)}（锁定门槛禁事后修改）`);
      render();toast("校准计划已冻结并锁定门槛，现可运行封存校准！");
    });
    on("calibrate",calibrate);
    state.calibrations.forEach((x,i)=>{
      const s=currentAsset(x.id);
      on("judgeRev"+i,()=>revision(s));
      on("issue"+i,()=>{
        if(!canIssue(x,s))return toast("校准记录失效、单账号自签或无权签发（须独立于运行者的质量审核人签发）");
        x.signed=clock();x.status="已签发 · 90 天";s.expires=Date.now()+90*86400000;s.status="已发布";s.qualStatus="已获正式资格（90 天）";s.config=x.config;
        audit("独立质审签发裁判资格",`${s.id} · 90 天正式资格 · 签发人 ${getRoleObj().name}`);
        render();toast(`已由独立质量审核人（${getRoleObj().name}）签发 ${s.name} 90 天正式资格！`);
      });
    });
  }
  function renderEnvsInner(){
    return `
      <div class="alert alert-info"><div><strong>两层分工说明：</strong>平台运维在「平台管理 → 运行保障与审计」纳管物理/云端执行节点与台架池；评测团队在此登记环境规格、对接已纳管节点并排期预约（区间按起点含、终点不含校验），取消预约绝不释放正在运行的真实租约；异常隔离与初态核验释放由运维执行。</div></div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">受控执行环境与台架规格（${state.opsLeases.length}）</h2>
            <div class="muted">待清理或失败隔离状态下不可预约，运维核验初态释放后实时同步可用。</div>
          </div>
          ${button("+ 登记环境规格","addEnv",writer()?"":"需评测负责人",true)}
        </div>
        ${table("环境资源与类型|已纳管节点与开放时段|占用主体|清理状态|操作",state.opsLeases.map((l,i)=>[
          `<strong>${esc(l.name)}</strong><div class="badge-group" style="margin-top:3px;">${badgeHtml(l.envType||"云端受控容器","info")}<span class="muted mono">${esc(l.id)}</span></div>`,
          `<div>${esc(l.nodeName||"内网 K8s 受控推理池 A")}</div><div class="muted">${esc(l.spec+" · "+l.start+"–"+l.end+" 时")}</div>`,
          esc(l.owner),
          badgeHtml(l.cleanStatus,l.isolated||l.cleanStatus!=="已清理"?"danger":"success"),
          `<button type="button" class="text-btn" data-env-detail="${i}">查看详情</button> ` +
          (roleIs("admin") && l.isolated ? `<button class="text-btn" data-release-lease="${i}">核验初态并释放</button>` : "") +
          button("预约时段","book"+i,l.isolated||l.cleanStatus!=="已清理"?"需运维清理":"",!(l.isolated||l.cleanStatus!=="已清理"))
        ]))}
      </div>
      <div class="card">
        <div class="card-header"><h2 class="card-title">排期预约记录（${state.reservations.length}）</h2></div>
        ${table("资源|申请人|起止时间|状态与操作",state.reservations.map((o,i)=>[
          `<strong>${esc(o.name)}</strong>`,esc(o.actor),`${o.start}:00 – ${o.end}:00`,
          o.cancelled?badgeHtml("已取消","neutral"):bar(badgeHtml("已预约","info"),button("取消预约","cancel"+i,o.actor===getRoleObj().name?"":"限申请人"))
        ]))}
      </div>
    `;
  }
  function bindEnvironment(){
    on("addEnv",()=>{
      const nodes = state.managedNodes || [];
      dialog("登记环境规格（对接平台已纳管节点）",`
        <div class="form-grid">
          ${input("resName","环境名称","","text",true)}
          ${select("envType","环境类型",["云端受控容器","GPU与端侧设备","车载 SIL·HIL 台架","获准测试实车"],"云端受控容器",true)}
        </div>
        <div class="form-field">
          <label for="envNode">${reqLabel("对接方式与已纳管节点",true)} ${helpTip("节点池由平台运维在「平台管理 → 运行保障与审计」统一纳管")}</label>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <select id="envNode" aria-required="true" style="flex:1 1 240px;">
              <option value="">请选择已纳管节点或通道</option>
              ${nodes.map(n=>`<option value="${esc(n.id)}">${esc(n.name)}（${esc(n.type)} · ${esc(n.status)}）</option>`).join("")}
            </select>
            <button type="button" class="btn btn-workflow-save btn-sm" id="btn-env-probe">一键连通与复位检测</button>
          </div>
        </div>
        <div id="env-probe-msg" class="muted" style="margin-bottom:8px;"></div>
        <details class="collapsible-box">
          <summary><span>开放时段与规格备注（已按默认预填，点击展开修改）</span><span class="collapsible-summary-tags">08:00–20:00 · 隔离环境 · 单用户</span></summary>
          <div class="collapsible-body">
            ${grid(input("spec","规格备注","隔离环境 · 单用户"),input("start","开放开始小时",8,"number"),input("end","开放截止小时",20,"number"))}
          </div>
        </details>
      `,"登记环境规格",()=>{
        const start=+val("start")||8,end=+val("end")||20;
        if(!writer())return warn(denied);
        if(!val("resName"))return fieldErr("resName","请填写环境名称");
        if(!val("envType"))return fieldErr("envType","请选择环境类型");
        if(!val("envNode"))return fieldErr("envNode","请选择平台已纳管节点或实车外部排期通道");
        if(!(0<=start&&start<end&&end<=24))return fieldErr("start","开放时段须满足 0 ≤ 开始 < 截止 ≤ 24");
        const node=nodes.find(n=>n.id===val("envNode"));
        state.opsLeases.push({id:uid("ENV"),name:val("resName"),envType:val("envType"),nodeId:node?.id||"",nodeName:node?.name||"",spec:val("spec")||"隔离环境 · 单用户",start,end,owner:"空闲",cleanStatus:"已清理"});
        done("已登记环境规格并关联已纳管节点");
      });
      on("btn-env-probe",()=>{
        const node=nodes.find(n=>n.id===val("envNode"));
        if(!node) return fieldErr("envNode","请先选择已纳管节点后再执行连通检测");
        if(by("env-probe-msg")) by("env-probe-msg").innerHTML=`<span style="color:var(--success);font-weight:600;">✓ 连通检测通过：</span>${esc(node.name)}（${esc(node.addr)}）· 复位能力：${esc(node.resetCap)}`;
      });
    });
    state.opsLeases.forEach((l,i)=>{
      on("book"+i,()=>dialog("今日预约 · "+l.name,grid(input("start","开始小时",9,"number",true),input("end","结束小时",10,"number",true)),"确认预约",()=>{
        const start=+val("start"),end=+val("end");
        if(!val("start"))return fieldErr("start","请填写开始小时");
        if(!val("end"))return fieldErr("end","请填写结束小时");
        if(!writer()||l.isolated||l.cleanStatus!=="已清理"||!(l.start<=start&&start<end&&end<=l.end)||state.reservations.some(o=>o.id===l.id&&!o.cancelled&&o.start<end&&start<o.end))return warn("无权预约、超出开放时段或时间冲突");
        state.reservations.push({id:l.id,name:l.name,actor:getRoleObj().name,start,end});done("预约成功");
      }));
      on("isolate"+i,()=>{if(roleIs("admin")){l.isolated=true;l.cleanStatus="待清理";render();}});
    });
    state.reservations.forEach((o,i)=>on("cancel"+i,()=>{if(o.actor===getRoleObj().name){o.cancelled=true;render();}}));
    all("[data-release-lease]").forEach(b=>b.onclick=()=>dialog("复位核验",input("resetEvidence","初态核验记录","","text",true),"核验并释放",()=>{
      if(!roleIs("admin"))return warn("需运维身份");
      if(!val("resetEvidence"))return fieldErr("resetEvidence","请填写初态复位核验记录（需运维身份与复位证据）");
      const l=state.opsLeases[b.dataset.releaseLease];l.isolated=false;l.cleanStatus="已清理";l.owner="空闲";l.lastCheck=val("resetEvidence");audit("初态核验",l.id+" · "+l.lastCheck);done("已释放");
    }));
  }
  function renderQualityTools(tab){
    const ext=window.AI_EVAL_EXT_MODULE.getState();
    const handoffs=state.defectHandoffs.concat(ext.p10Issues.filter(d=>d.handoffReceipt&&d.handoffReceipt!=="待交接")
      .map(d=>({...d,note:d.handoffReceipt}))).filter(d=>!isTaskRevoked(d.taskId));
    const nav="";
    if(tab==="diagnosis"){
      const failRows = state.tasks.filter(t=>!isTaskRevoked(t.id)).flatMap(t=>(t.samples||[]).map((s,idx)=>({t,s,idx})).filter(({s})=>s.currScore.includes("不通过")||s.validity==="UNKNOWN"||s.validity.includes("待")));
      const filtered = failRows.filter(({s})=>{
        const cat = s.source.includes("数据集")?"数据集样本":"用例集成员";
        const sev = s.currScore.includes("不通过")?"严重／强制失败":"待补证／待锁";
        if(state.diagFilterCat && cat!==state.diagFilterCat) return false;
        if(state.diagFilterSev && sev!==state.diagFilterSev) return false;
        return true;
      });
      return nav+`
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">失败与异常样本聚类诊断（${filtered.length}）</h2>
              <div class="muted">动态汇总所有可见评测任务的失败、强制拦截及待补证样本；支持一键下钻判定依据与回收至回归用例集。</div>
            </div>
            <div class="tools" style="margin:0;">
              <select id="diag-cat" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;">
                <option value="">全部来源</option>
                <option value="数据集样本" ${state.diagFilterCat==="数据集样本"?"selected":""}>数据集样本</option>
                <option value="用例集成员" ${state.diagFilterCat==="用例集成员"?"selected":""}>用例集成员</option>
              </select>
              <select id="diag-sev" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;">
                <option value="">全部级别</option>
                <option value="严重／强制失败" ${state.diagFilterSev==="严重／强制失败"?"selected":""}>严重／强制失败</option>
                <option value="待补证／待锁" ${state.diagFilterSev==="待补证／待锁"?"selected":""}>待补证／待锁</option>
              </select>
            </div>
          </div>
          ${table("失败样本与任务|分类与级别|判定依据摘要|操作", filtered.map(({t,s,idx})=>[
            `<strong>${esc(s.title)}</strong><div class="muted mono">${esc(s.id)} · ${esc(t.id)}</div>`,
            `<div class="badge-group">${badgeHtml(s.source,"neutral")}${badgeHtml(s.currScore,verdictTone(s.currScore))}</div>`,
            esc(s.reason),
            `<div class="tools" style="margin:0;"><button type="button" class="text-btn" data-diag-evidence="${esc(t.id)}::${idx}">下钻判定依据</button><button type="button" class="text-btn" data-diag-recycle="${esc(t.id)}::${idx}">回收到回归用例集</button></div>`
          ]))}
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">本地缺陷交接单台账（${handoffs.length}）</h2>
              <div class="muted">演示模式：仅保留本地交接单与复验追踪，不直连外部缺陷管理系统。</div>
            </div>
          </div>
          ${handoffs.map(d=>`
            <details class="advanced-box" style="margin-top:6px;">
              <summary>${esc(d.id)} · ${esc(d.title)}（${esc(d.status)} · 责任人 ${esc(d.owner)}）</summary>
              <p class="muted" style="margin:6px 0 0;">来源任务 <span class="mono">${esc(d.taskId)}</span> · 样本 <span class="mono">${esc(d.sampleId)}</span> · 级别：${esc(d.severity)} · 闭环说明：${esc(d.note)}</p>
            </details>
          `).join("")}
        </div>
      `;
    }
    if(tab==="continuous"){
      const formalSnaps = state.tasks.filter(t=>hasPublishedSnapshot(t)&&!isTaskRevoked(t.id)).flatMap(t=>t.snapshots.map(s=>({t,s})));
      return nav+`
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">正式／专项质量趋势演进（排除探索评测）</h2>
              <div class="muted">共纳入 ${formalSnaps.length} 份不可变正式／专项快照，支持追溯门禁状态由拦截／暂不能判定到通过的演进过程。</div>
            </div>
          </div>
          ${table("快照编号与任务|档位|有效样本覆盖|总体结论|操作", formalSnaps.map(({t,s})=>{
            const valid=s.samples.filter(x=>x.validity==="有效").length;
            return [
              `<strong>${esc(t.name)}</strong><div class="muted mono">${esc(s.id)}</div>`,
              badgeHtml(t.tier==="special"?"专项验证":"正式评测","primary"),
              `${valid} / ${s.samples.length}`,
              badgeHtml(s.verdict,verdictTone(s.verdict)),
              `<button type="button" class="text-btn" data-open-task="${esc(t.id)}" data-open-step="6">查看快照 →</button>`
            ];
          }))}
          <details class="advanced-box" style="margin-top:8px;">
            <summary>趋势口径与演进说明（已排除探索评测结果）</summary>
            <p class="muted" style="margin:6px 0 0;">固定套件例行回归演进：拦截 → 暂不能判定（人工必测待锁） → 通过。所有探索档快跑结果均不进入趋势曲线与质量基线统计。</p>
          </details>
        </div>
      `;
    }
    const data=state.tasks.filter(t=>hasPublishedSnapshot(t)&&!isTaskRevoked(t.id)).flatMap(t=>t.snapshots.map(s=>{
      const valid=s.samples.filter(x=>x.validity==="有效");
      return {id:s.id,task:t,snapshot:s,name:t.name+" · "+s.id,obj:t.objectId,ds:t.datasetId,verdict:s.verdict||t.verdict,rate:valid.length?valid.filter(x=>!x.currScore.includes("不通过")).length*100/valid.length:null,validCount:valid.length,totalCount:s.samples.length,missing:s.samples.length-valid.length,samples:s.samples,latency:s.latency,cost:s.cost};
    }));
    const ref=data.find(x=>x.id===state.compareBase)||data[0];if(!ref)return nav+panel("暂缺可比材料","请先完成正式任务");
    const variable=state.variable||"对象版本";
    const rows=data.filter(d=>d!==ref&&(state.compareIds||data.map(x=>x.id)).includes(d.id));
    const fmtRate=v=>v==null?"待核实":v.toFixed(1)+"%";
    return nav+`
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">快照横向对比（仅描述差异，不自动排名） ${askAiBtn("对比口径与混杂变量说明")}</h2>
            <div class="muted">选定一份「参照快照」与本次「声明对比变量」，系统自动校验其余条件是否一致并按样本号配对展示差异。零配对不可比时仅并列原值不计算差值；正式候选基线申请须同时满足可比、已发布正式快照、绝对门槛通过、必要复核锁定与操作权限。</div>
          </div>
        </div>
        <div class="fields">
          <label class="field"><span>参照快照 ${helpTip("作为基准对照的正式／专项不可变快照，其余快照均与其计算差值")}</span><select id="base">${pairs(data).map(([v,l])=>`<option value="${esc(v)}" ${v===ref.id?"selected":""}>${esc(l)}</option>`).join("")}</select></label>
          <label class="field"><span>声明对比变量 ${helpTip("本次实验刻意改变的唯一变量；若声明外条件（如数据集或对象）也不同，系统将标示「存在混杂变量」")}</span><select id="variable">${["对象版本","数据集"].map(v=>`<option value="${esc(v)}" ${v===variable?"selected":""}>${esc(v)}</option>`).join("")}</select></label>
          <label class="field"><span>加入对比快照</span><select id="compare">${pairs(data).map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join("")}</select></label>
        </div>
        <div class="tools">${button("加入对比","addCompare","",true)}</div>
        ${table("对比快照|通过率差（配对口径）|时延与费用差|可比性与配对明细|操作", rows.map(d=>{
          const analysis = window.AI_EVAL_EXT_MODULE.analyzeExperimentComparison({baseSnap:ref.id, candSnap:d.id, variable}, state);
          const { pairedCount:paired, unpairedCount:unpaired, dupCount:duplicate, unknownCount } = analysis;
          const pairedList = analysis.rows.filter(row => row.inCand && ref.samples.some(x => x.id === row.id));
          const isIncomparable = paired === 0 || String(analysis.comparability || "").includes("不可比");
          const isPartial = !isIncomparable && String(analysis.comparability || "").includes("部分可比");
          const refById = new Map(ref.samples.map(s => [s.id, s]));
          const commonValid = d.samples.filter(cs => {
            const bs = refById.get(cs.id);
            return bs && bs.validity === "有效" && cs.validity === "有效";
          });
          let rateCellHtml = "";
          let latCostCellHtml = "";
          if (isIncomparable) {
            rateCellHtml = `<div class="muted" data-diff-status="incomparable">—（样本无交集，不可计算）</div>
              <div class="muted" style="font-size:11.5px;margin-top:3px;">参照原值：${fmtRate(ref.rate)}（${ref.validCount}/${ref.totalCount}）｜当前原值：${fmtRate(d.rate)}（${d.validCount}/${d.totalCount}）</div>`;
            latCostCellHtml = `<div class="muted" data-diff-status="incomparable">—（不可比，禁止跨集差值）</div>
              <div class="muted" style="font-size:11.5px;margin-top:3px;">参照：${ref.latency!=null?ref.latency+" ms":"—"} / ${ref.cost!=null?"¥"+ref.cost:"—"} ｜ 当前：${d.latency!=null?d.latency+" ms":"—"} / ${d.cost!=null?"¥"+d.cost:"—"}</div>`;
          } else if (isPartial) {
            if (commonValid.length > 0) {
              const refPass = commonValid.filter(cs => !refById.get(cs.id).currScore.includes("不通过")).length * 100 / commonValid.length;
              const candPass = commonValid.filter(cs => !cs.currScore.includes("不通过")).length * 100 / commonValid.length;
              const delta = (candPass - refPass).toFixed(2);
              rateCellHtml = `<div data-diff-status="partial"><strong>${Number(delta) > 0 ? "+" : ""}${delta} 个百分点</strong></div>
                <div class="muted" style="font-size:11.5px;margin-top:3px;">仅基于共同有效样本（分母 n=${commonValid.length} / 配对 ${paired}）：${refPass.toFixed(1)}% → ${candPass.toFixed(1)}%</div>`;
            } else {
              rateCellHtml = `<div class="muted" data-diff-status="partial-no-valid">—（共同有效样本 0 / ${paired}，待核实）</div>`;
            }
            const latDiff = d.latency==null||ref.latency==null?"待核实":(d.latency-ref.latency).toFixed(2)+" ms";
            const costDiff = d.cost==null||ref.cost==null?"待核实":(d.cost-ref.cost).toFixed(2)+" 元";
            latCostCellHtml = `<div>${latDiff} / ${costDiff}</div><div class="muted" style="font-size:11.5px;margin-top:3px;">部分可比描述性参考（分母 ${paired} 配对）</div>`;
          } else {
            const refPass = commonValid.length ? commonValid.filter(cs => !refById.get(cs.id).currScore.includes("不通过")).length * 100 / commonValid.length : ref.rate;
            const candPass = commonValid.length ? commonValid.filter(cs => !cs.currScore.includes("不通过")).length * 100 / commonValid.length : d.rate;
            const delta = (refPass==null||candPass==null) ? null : (candPass - refPass).toFixed(2);
            rateCellHtml = delta == null ? `<span class="muted">待核实</span>` : `<div data-diff-status="comparable"><strong>${Number(delta) > 0 ? "+" : ""}${delta} 个百分点</strong><div class="muted" style="font-size:11.5px;">共同有效样本 n=${commonValid.length || d.validCount}</div></div>`;
            const latDiff = d.latency==null||ref.latency==null?"待核实":(d.latency-ref.latency).toFixed(2)+" ms";
            const costDiff = d.cost==null||ref.cost==null?"待核实":(d.cost-ref.cost).toFixed(2)+" 元";
            latCostCellHtml = `${latDiff} / ${costDiff}`;
          }
          const baseline=ext.p09Baselines.find(b=>b.snapshot===d.id);
          const isCand=baseline?.status==="待审批";
          const gateRes=evaluateBaselinePromotionGate(d.task, d.snapshot, analysis, getRoleObj());
          const canClickBaseline = isCand ? roleIs("eval_owner") : (!baseline && gateRes.ok);
          const baselineTitle = baseline && !isCand ? "已批准生效基线只读" : isCand ? "取消待审批候选基线申请" : gateRes.ok ? "提交正式候选基线申请（进入 P09-UI-05，须业务／质审审批生效）" : `门禁阻断：${gateRes.reasons.join("；")}`;
          return [
            `<strong>${esc(d.name)}</strong><div class="badge-group" style="margin-top:3px;">${badgeHtml("快照结论："+d.verdict, verdictTone(d.verdict))}${isCand?badgeHtml("候选基线（待业务／质审审批）","ai"):""}</div>`,
            rateCellHtml,
            latCostCellHtml,
            `<div class="badge-group">
              ${badgeHtml(analysis.comparability,analysis.comparabilityTone)}
              ${badgeHtml(analysis.attributionLabel,"neutral")}
              ${badgeHtml("已配对 "+paired,"info")}
              ${badgeHtml("未配对 "+unpaired,unpaired?"warning":"neutral")}
              ${badgeHtml("未知 "+unknownCount,unknownCount?"warning":"neutral")}
              ${duplicate?badgeHtml("重复 "+duplicate,"danger"):""}
              ${badgeHtml("仅描述，不排名","neutral")}
            </div>
            ${isIncomparable ? `<div class="muted" style="font-size:11.5px;margin-top:4px;color:var(--danger);">不可比原因：${esc(analysis.bannerText || "两份快照样本无交集或固定条件不一致，禁止计算差值与正式归因。")}</div>` : ""}
            <details style="margin-top:6px;"><summary style="cursor:pointer;font-size:12px;color:var(--primary);">展开样本级配对差异（${paired} 条）</summary>
              <div class="muted" style="font-size:12px;margin-top:4px;">${pairedList.length ? pairedList.map(s=>`<div><span class="mono">${esc(s.id)}</span> ${esc(s.slice)}：参照 ${esc(s.base)} → 当前 ${esc(s.cand)}</div>`).join("") : "两份快照暂无相同编号样本，无法逐例配对（已标注未配对）。"}</div>
            </details>`,
            `<div class="col-actions"><div class="tools" style="margin:0;"><button type="button" class="btn btn-secondary btn-sm" data-mark-baseline="${esc(d.id)}" title="${esc(baselineTitle)}" ${canClickBaseline?"":"disabled"}>${baseline&&!isCand?"已批准":isCand?"取消候选基线":"申请候选基线"}</button>${button("移除","remove"+d.id)}</div></div>`
          ];
        }))}
      </div>
    `;
  }
  function renderQualityModule() {
    const tab = state.qualityTab || "compare";
    const tabs = [
      { k: "compare", label: "实验与选型" },
      { k: "specialists", label: "专项分析" },
      { k: "diagnosis", label: "问题诊断" },
      { k: "continuous", label: "持续监测" },
    ];
    const subPages = {
      compare: [
        { k: "P09-UI-01", label: "实验列表与创建" },
        { k: "P09-UI-02", label: "条件差异树" },
        { k: "P09-UI-03", label: "可比性报告" },
        { k: "P09-UI-04", label: "配对与切片" },
        { k: "P09-UI-05", label: "基线申请与历史" },
      ],
      diagnosis: [
        { k: "P10-UI-01", label: "诊断列表" },
        { k: "P10-UI-02", label: "问题详情与证据链" },
        { k: "P10-UI-03", label: "智能归并建议" },
        { k: "P10-UI-04", label: "外部关联与交接" },
        { k: "P10-UI-05", label: "修复验证" },
        { k: "P10-UI-06", label: "回归候选推送" },
      ],
      continuous: [
        { k: "P11-UI-01", label: "反馈导入与复核" },
        { k: "P11-UI-02", label: "订阅列表与编辑" },
        { k: "P11-UI-03", label: "触发处置记录" },
        { k: "P11-UI-04", label: "回归运行列表" },
        { k: "P11-UI-05", label: "质量趋势图" },
        { k: "P11-UI-06", label: "趋势数据集详情" },
        { k: "P06-UI-06", label: "裁判漂移监测与暂停" },
        { k: "P08-UI-07", label: "持续集成与接口契约" },
      ],
    };
    const list = subPages[tab] || [];
    const curSub = state.qualitySub[tab] || QUALITY_HOME[tab];
    const body = tab === "specialists"
      ? renderSpecialistsInner()
      : window.AI_EVAL_EXT_MODULE.renderPage(curSub, {
          ...extCtx(), qualityTools: curSub === QUALITY_HOME[tab] ? renderQualityTools(tab) : ""
        });
    const curLabel = tabs.find((t) => t.k === tab)?.label || "实验与选型";
    return `
      <div class="page-header" data-quality-tab="${esc(tab)}">
        <div>
          <div class="breadcrumb">质量运营 / ${esc(curLabel)}</div>
          <h1 class="page-title">${esc(curLabel)}</h1>
          <p class="page-desc">实验选型对比、模型／自主 Agent／工作流 Agent 专项结果分析、问题诊断以及持续评测、裁判漂移与 CI 门禁监测。</p>
        </div>
      </div>
      ${list.length ? `
      <div class="sub-pills">
        ${list.map((p) => `<button class="sub-pill ${curSub === p.k ? "active" : ""}" data-quality-sub="${p.k}">${esc(p.label)}</button>`).join("")}
      </div>` : ""}
      ${body}
    `;
  }
  const scenarios=["E01 选择座舱宠物出行需求","E02 登记座舱版本","E03 选择携宠出行场景","E04 核对空调初态","E05 观察温度与提醒","E06 复核记录与回归","办公 PDF 问答","办公文件生成","RAG 检索问答","车载事件探针","模型分类","工作流合同审批"];
  function help(){
    dialog("帮助与示例",`<p>合成示例 · 不计入项目统计、待办与用量。车载探针不计入正式验收。</p>${grid(...scenarios.map((s,i)=>button(s,"example"+i)))}<div id="exampleBody"></div>`+table("独立练习草稿|状态",state.examples.map(x=>[esc(x.name),"草稿 · 无授权或审批"])));
    scenarios.forEach((name,i)=>on("example"+i,()=>{
      const steps=["明确宠物留车时长和安全限制","固定车型、硬件与模型版本","选择停车与人员离车分支","记录车内温度及空调开关","核对空调反馈与离车提醒","比对告警、复位及遗漏项","读取合同，核对第 4 页引用","按模板生成演示文稿并逐页核查","锁定知识快照并检查无依据拒答","回放合成事件，对比预期状态","固定推理参数并比对类别","定位审批节点，检查工具返回及异常分支"];
      by("exampleBody").innerHTML=panel(name,input("exercise","合成演练步骤",steps[i])+button("复制为练习草稿","copyExample") + (writer() && i >= 6 && i !== 9 && !state.isCreatingDraft && !backup ? button("采用到当前项目","adopt-example") : ""));
      on("adopt-example", () => {
        const category = ({6:"office",7:"office",8:"rag",10:"model",11:"flow"})[i];
        const obj = getVisibleObjects().find(o=>o.category === category);
        if (!writer() || !obj || state.isCreatingDraft || backup) return;
        const title = val("exercise");
        dialog("采用到当前项目", "仅复制示例说明与对象类型。新建独立草稿，需重新配置、试评和签认，不带入凭据或历史快照。","确认采用",()=>{
          if (!writer() || !getVisibleObjects().includes(obj)) return warn("请核对对象访问权限。");
          closeModal();
          startNewTask("formal",null,obj.id);
          const draft = state.draftForm;
          draft.name = title || name;
          clearConfirmations(draft);
          draft.trialPassed = false;
          draft.trialReceipt = draft.trialPassedFullDigest = draft.trialPassedHash = null;
          draft.snapshots = [];
          render();
        });
      });
      on("copyExample",()=>{state.examples.push({name,step:val("exercise")});help();});
    }));
  }
  // A-06 & B-06 & R-05 & R-07 #2: Restore cd06fa0 3-subtab Human Eval workbench + strict blind anonymity + auto-summarized verdict + conditional required reasons!
  function blindId(b){return "匿名样本编号 BLIND-"+String(b.anon).padStart(3,"0");}
  function renderHumanEvalInner(){
    const role=getRoleObj();
    const subTabs=[
      {k:"batches",label:"评审批次与仲裁"},
      {k:"assign",label:"分派与评审员资格"},
      {k:"spotcheck",label:"质审抽检与锁定"},
    ];
    const visibleBatches=state.humanBatches.filter(b=>!isBatchTaskRevoked(b));
    const hasHiddenBatches=state.humanBatches.some(b=>isBatchTaskRevoked(b));
    const scopeNoticeHtml=hasHiddenBatches?`<div class="alert alert-info"><div><strong>可见范围说明：</strong>当前仅展示您具备访问权限的评审批次及无任务绑定的独立批次；关联任务权限已撤销的批次已自动隐藏且禁止提交、仲裁或锁定。如需恢复访问，请联系平台管理员（张工）重新授权。</div></div>`:"";
    let body="";
    if(state.humanSubTab==="assign"){
      body=`
        <div class="card">
          <div class="card-header"><h2 class="card-title">评审员分派与资格校验（${visibleBatches.length}）</h2></div>
          ${scopeNoticeHtml}
          <div class="alert alert-info"><div>职责分离规则：一评与二评仅可分派给具备资格的独立领域专家（陈工、李工），系统自动排除评测负责人（林工）与被测系统技术负责人（王工）；分歧仲裁专属质量审核人（周经理）。</div></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>批次名称与匿名样本</th><th>一评指派</th><th>二评指派</th><th>仲裁与锁定责任人</th><th>利益隔离与通知</th></tr></thead>
              <tbody>
                ${visibleBatches.length?visibleBatches.map((hb)=>{
                  const quick=hb.mode.includes("探索");
                  const same=!quick&&hb.assignedRater1Id&&hb.assignedRater1Id===hb.assignedRater2Id;
                  const bKey=hb.batchKey||hb.id;
                  return `
                    <tr class="${hb.isNew?"row-highlight-new":""}">
                      <td>
                        <div><strong>${esc(hb.title || "独立人工评测批次")}</strong> ${hb.isNew?badgeHtml("新建","primary"):""}</div>
                        <div class="muted">${esc(blindId(hb))} · <span class="mono">${esc(hb.id)}</span>${hb.taskId?` · 任务 ${esc(hb.taskId)}（第 ${hb.round||1} 轮）`:" · 独立批次"}</div>
                      </td>
                      <td>
                        <select data-assign-r1="${esc(bKey)}" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;">
                          <option value="reviewer" ${hb.assignedRater1Id==="reviewer"?"selected":""}>陈工（领域专家 · 已获资格）</option>
                          <option value="reviewer2" ${hb.assignedRater1Id==="reviewer2"?"selected":""}>李工（领域专家 · 已获资格）</option>
                        </select>
                      </td>
                      <td>
                        ${quick?badgeHtml("探索模式单人","info"):`
                          <select data-assign-r2="${esc(bKey)}" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;">
                            <option value="reviewer2" ${hb.assignedRater2Id==="reviewer2"?"selected":""}>李工（领域专家 · 已获资格）</option>
                            <option value="reviewer" ${hb.assignedRater2Id==="reviewer"?"selected":""}>陈工（领域专家 · 已获资格）</option>
                          </select>
                        `}
                      </td>
                      <td>周经理（质量审核人）</td>
                      <td class="col-nowrap">
                        <div class="tools" style="margin:0;">
                          ${same?badgeHtml("同人冲突（拦截）","danger"):badgeHtml("已排除林工/王工 · 合规","success")}
                          ${!hb.lockedBy?larkNudgeBtn("hb-assign-"+hb.id, hb.assignedRater1Id==="reviewer2"?"李工":"陈工", `${hb.id} 人工盲评分派待评`, "内部"):""}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join(""):`<tr><td colspan="5" class="muted">当前可见权限范围内暂无可分派的专家评审批次。</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }else if(state.humanSubTab==="spotcheck"){
      body=`
        <div class="card">
          <div class="card-header"><h2 class="card-title">质量审核抽检与批次进度（${visibleBatches.length}）</h2></div>
          ${scopeNoticeHtml}
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>批次名称与匿名样本</th><th>双盲完成进度</th><th>分歧／仲裁状态</th><th>质审抽检结论</th><th>操作</th></tr></thead>
              <tbody>
                ${visibleBatches.length?visibleBatches.map(hb=>{
                  const quick=hb.mode.includes("探索");
                  const r1Done=Boolean(hb.rater1Id||hb.ratings?.[hb.assignedRater1Id]);
                  const r2Done=Boolean(hb.rater2Id||hb.ratings?.[hb.assignedRater2Id]);
                  const ready=quick?r1Done:(r1Done&&r2Done);
                  const bKey=hb.batchKey||hb.id;
                  return `
                    <tr class="${hb.isNew?"row-highlight-new":""}">
                      <td>
                        <div><strong>${esc(hb.title || "独立人工评测批次")}</strong> ${hb.isNew?badgeHtml("新建","primary"):""}</div>
                        <div class="muted">${esc(blindId(hb))} · <span class="mono">${esc(hb.id)}</span>${hb.taskId?` · ${esc(hb.taskId)}（第 ${hb.round||1} 轮）`:""}</div>
                      </td>
                      <td>${r1Done?"一评已交":"待一评"} ／ ${quick?"单人快评":(r2Done?"二评已交":"待二评")}</td>
                      <td class="col-nowrap">${hb.needArbitration?badgeHtml("存在分歧 · 待周经理仲裁","danger"):hb.arbiterVerdict?badgeHtml("已仲裁（"+hb.arbiterVerdict+"）","success"):badgeHtml("无分歧（无需仲裁）","neutral")}</td>
                      <td class="col-nowrap">${badgeHtml(hb.spotCheckStatus||"待抽检",statusTone(hb.spotCheckStatus||"待抽检"))}</td>
                      <td class="col-actions">
                        <div class="tools" style="margin:0;">
                          ${qualityRole()?`
                            <button type="button" class="btn btn-primary btn-sm" id="spot${esc(hb.id)}" data-spot-ok="${esc(bKey)}" ${hb.lockedBy||!ready||hb.needArbitration?'disabled title="双盲或仲裁未完成前不可抽检"':""}>抽检通过</button>
                            <button type="button" class="btn btn-danger-outline btn-sm" id="spotRej${esc(hb.id)}" data-spot-reject="${esc(bKey)}" ${!ready?'disabled title="双盲未完成前不可打回重评"':""}>打回重评</button>
                          `:`<span class="muted">${hb.lockedBy?"已锁定":"仅周经理可抽检"}</span>`}
                          ${!hb.lockedBy&&ready?larkNudgeBtn("hb-qa-"+hb.id,"周经理",`${hb.id} 质审抽检与锁定`,"机密"):""}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join(""):`<tr><td colspan="5" class="muted">当前可见权限范围内暂无专家评审批次。</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }else{
      body=`
        <div class="card">
          ${scopeNoticeHtml}
          <div class="alert alert-info"><div>可从平台运行、人工执行或已有记录直接发起；<strong>纯人工评测不依赖自动评分或来源运行</strong>。一评与二评仅向指派评审员开放（全程匿名盲评隔离，隐藏被测对象身份与他人初评结论）；仅两评存在分歧时开启独立仲裁，且仅质量审核人（周经理）可仲裁、抽检与锁定。</div></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>批次名称与匿名样本</th><th>协议档位</th><th>双盲与仲裁进度</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                ${visibleBatches.length?visibleBatches.map(b=>{
                  const id=b.id, bKey=b.batchKey||b.id, quick=b.mode.includes("探索");
                  const r1Done=Boolean(b.rater1Id||b.ratings?.[b.assignedRater1Id]);
                  const r2Done=Boolean(b.rater2Id||b.ratings?.[b.assignedRater2Id]);
                  const submitted=(r1Done?1:0)+(quick?0:(r2Done?1:0));
                  const ready=submitted>=(quick?1:2), qa=qualityRole();
                  const rater=[b.assignedRater1Id,...quick?[]:[b.assignedRater2Id]].includes(state.currentRole);
                  const alreadyRated=(state.currentRole===b.assignedRater1Id&&r1Done)||(state.currentRole===b.assignedRater2Id&&r2Done)||Boolean(b.ratings?.[state.currentRole]);
                  const canRate=rater&&!alreadyRated&&!b.lockedBy;
                  const canArb=qa&&b.needArbitration&&!b.lockedBy;
                  const canLock=qa&&ready&&!b.needArbitration&&!b.lockedBy;
                  const statusText=b.lockedBy?"已锁定":b.needArbitration?"待独立仲裁":ready?(b.spotCheckStatus||"待抽检"):b.state;
                  return `
                    <tr class="${b.isNew?"row-highlight-new":""}">
                      <td>
                        <div><strong>${esc(b.title || "独立人工评测批次")}</strong> ${b.isNew?badgeHtml("新建","primary"):""}</div>
                        <div class="muted">${esc(blindId(b))} · <span class="mono">${esc(id)}</span>${b.taskId?` · <button class="text-btn" data-open-task="${esc(b.taskId)}" data-open-step="6">任务 ${esc(b.taskId)}</button>（第 ${b.round||1} 轮）`:" · 独立批次"}</div>
                      </td>
                      <td class="col-nowrap">${quick?badgeHtml("探索单人快评 · 非正式","info"):b.batchKind==="special_double_blind"?badgeHtml("专项双盲（利益回避）","warning"):badgeHtml("正式双盲","primary")}</td>
                      <td>
                        <div>已提交 <strong>${submitted}</strong> / ${quick?1:2} 份独立盲评（盲评隐匿被测对象身份与同侪意见，不隐匿批次名）</div>
                        <div class="muted">仲裁：${b.needArbitration?"存在分歧 · 待周经理仲裁":b.arbiterVerdict?"已完成独立仲裁（"+esc(b.arbiterVerdict)+"）":"无需仲裁"} · 抽检：${esc(b.spotCheckStatus||"待抽检")}</div>
                      </td>
                      <td class="col-nowrap">${badgeHtml(statusText,statusTone(statusText))}</td>
                      <td class="col-actions">
                        <div class="tools" style="margin:0;">
                          <button type="button" class="btn ${canRate?"btn-primary":"btn-secondary"} btn-sm" id="rate${esc(id)}" ${b.needArbitration?"":'data-open-hb-score="'+esc(id)+'"'} data-hb-key="${esc(bKey)}" ${!canRate?'disabled title="限未提交的指派评审员"':""}>查看材料与评分</button>
                          ${b.needArbitration?`<button type="button" class="btn ${canArb?"btn-primary":"btn-secondary"} btn-sm" id="arb${esc(id)}" data-open-hb-score="${esc(id)}" data-hb-key="${esc(bKey)}" ${!canArb?'disabled title="需独立质审"':""}>独立仲裁</button>`+larkNudgeBtn("hb-arb-"+id,"周经理",`${id} 存在分歧待独立仲裁`,"机密"):ready&&!b.lockedBy?`<button type="button" class="btn btn-secondary btn-sm" id="spot${esc(id)}" data-spot-ok="${esc(bKey)}" ${!qa?'disabled title="需质量审核人"':""}>抽检通过</button><button type="button" class="btn ${canLock?"btn-primary":"btn-secondary"} btn-sm" id="lock${esc(id)}" data-lock-hb="${esc(id)}" data-hb-key="${esc(bKey)}" ${!canLock?'disabled title="需质量审核人完成双盲锁定"':""}>批次锁定</button>`:""}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join(""):`<tr><td colspan="5" class="muted">当前可见权限范围内暂无专家评审批次。</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
    return `
      <div class="sub-pills">
        ${subTabs.map((s) => `<button class="sub-pill ${state.humanSubTab === s.k ? "active" : ""}" data-human-sub="${s.k}">${esc(s.label)}</button>`).join("")}
      </div>
      ${body}
    `;
  }
  function openHumanScoreModal(id){
    const b=state.humanBatches.find(x=>x.id===id),r=state.currentRole;
    const valid=()=>b&&!isTaskRevoked(b.taskId)&&!b.lockedBy&&state.currentRole===r&&[b.assignedRater1Id,b.assignedRater2Id].includes(r)&&b.assignedRater1Id!==b.assignedRater2Id&&!b.ratings[r];
    if(!valid())return toast(denied);
    const first=b.format!=="pptx";
    const material=first?["核对违约金上限","合同副本.pdf · 第 4 页","补充协议优先，违约金上限为 200 万元。","读取合同第 12 页 → 查找补充协议 → 引用第 4 页"]:["生成季度产量对比","季度汇总.pptx · 第 2 页","一季度 120 辆，二季度 150 辆，环比增长 25%。","读取季度汇总 → 计算环比 → 绘制对比页"];
    const dims=["事实准确性 · 数值与依据一致","完整性 · 所有要求有对应结论"];
    dialog(blindId(b),`
      ${b.batchKind==="special_double_blind"?`<div class="alert alert-warning" style="margin-bottom:10px;"><div><strong>专项双盲隔离要求：</strong>本批次为高安全专项双盲复核，已隐藏被测对象身份与同侪评分；仅两位独立评审员分别盲评、分歧由质量审核人仲裁并锁定。关联任务 ${esc(b.taskId)}。</div></div>`:""}
      <div class="blind">
        <section>
          <h3 style="margin-top:0;">匿名输入副本</h3>
          <p>${material[0]}</p>
          <article class="paper"><small>${material[1]}</small><h3>${material[2]}</h3></article>
          <h4>操作轨迹（已匿名化）</h4>
          <p class="muted">${material[3]}</p>
        </section>
        <section>
          <div class="auto-verdict-bar">
            <span>系统按分项自动汇总建议结论：</span>
            <strong id="auto-verdict-badge">${badgeHtml("通过（建议）","success")}</strong>
          </div>
          ${select("verdict","独立判定（已随分项分值自动联动，可切换无法判断）",["通过","扣分","无法判断"],"通过",true)}
          <div id="dims">
            ${dims.map((d,i)=>`
              <div class="fieldset-box" style="margin:8px 0;">
                <div class="fieldset-title">${esc(d)}</div>
                ${select("point"+i,"分项分值（完全满足 5 分，部分 3 分，缺失 0 分）",["5","3","0"],"5")}
                <label class="field" style="margin-top:6px;"><span id="cite-lbl-${i}">证据位置及依据（通过时选填）</span><input id="cite${i}" type="text" placeholder="例如：第 4 页补充协议条款" /></label>
              </div>
            `).join("")}
          </div>
          <div id="lack-wrap" hidden>
            ${input("lack","无法判断时的缺证原因","","text",true)}
          </div>
        </section>
      </div>
    `,"提交独立意见",()=>{
      if(!valid())return warn(denied);
      const verdict=val("verdict"),unknown=verdict==="无法判断",score=[val("point0"),val("point1")].join("/");
      if(unknown){
        if(!val("lack")){by("lack")?.setAttribute("aria-invalid","true");return warn("选择「无法判断」时请填写缺证原因");}
      }else if(verdict==="扣分"){
        if(score==="5/5")return warn("当前分项全为满分 5 分，如判定扣分请先下调对应分项分值");
        const missingDeduct=[0,1].filter(i=>val("point"+i)!=="5"&&!val("cite"+i));
        [0,1].forEach(i=>by("cite"+i)?.setAttribute("aria-invalid",String(missingDeduct.includes(i))));
        if(missingDeduct.length){
          by("cite"+missingDeduct[0])?.focus();
          return warn("判定「扣分」时，请填写扣分项的理由与证据定位");
        }
      }else if(score!=="5/5"){
        return warn("存在未满分的分项，系统建议判定为「扣分」或调整分值后再提交通过");
      }
      b.ratings[r]=unknown?{verdict,reason:val("lack")}:{verdict,score,basis:[val("cite0")||"已核对匿名材料，无异常",val("cite1")||"已核对匿名材料，无异常"]};
      const [a,z]=Object.values(b.ratings);b.needArbitration=!!z&&(a.verdict!==z.verdict||a.score!==z.score);
      const normV = verdict === "扣分" ? "不通过（扣分）" : verdict;
      if(r===b.assignedRater1Id){b.rater1Id=r;b.rater1Verdict=normV;b.rater1=`${getRoleObj().name}（已提交：${normV}）`;}
      else{b.rater2Id=r;b.rater2Verdict=normV;b.rater2=`${getRoleObj().name}（已提交：${normV}）`;}
      const r1v = b.rater1Verdict || b.ratings[b.assignedRater1Id]?.verdict;
      const r2v = b.rater2Verdict || b.ratings[b.assignedRater2Id]?.verdict;
      b.spotCheckStatus="待抽检";
      if(r1v && r2v){
        b.needArbitration = (r1v !== r2v) || (b.ratings[b.assignedRater1Id]?.score && b.ratings[b.assignedRater2Id]?.score && b.ratings[b.assignedRater1Id].score !== b.ratings[b.assignedRater2Id].score);
        b.state = b.needArbitration ? "存在分歧 · 待周经理仲裁" : "双盲一致 · 待质审锁定";
      }else{
        b.state = b.rater1Id ? "盲评中（待二评）" : "盲评中（待一评）";
      }
      done("已提交，等待独立复核");
    });
    function syncBlind(fromScore=false){
      if(fromScore && val("verdict")!=="无法判断"){
        const allFive=val("point0")==="5"&&val("point1")==="5";
        by("verdict").value=allFive?"通过":"扣分";
      }
      const v=val("verdict"), isUnknown=v==="无法判断", isDeduct=v==="扣分";
      by("dims").hidden=isUnknown;
      by("lack-wrap").hidden=!isUnknown;
      const autoEl=by("auto-verdict-badge");
      if(autoEl){
        if(isUnknown) autoEl.innerHTML=badgeHtml("无法判断（不计通过）","warning");
        else if(val("point0")==="5"&&val("point1")==="5") autoEl.innerHTML=badgeHtml("通过（建议）","success");
        else autoEl.innerHTML=badgeHtml("扣分不通过（建议）","danger");
      }
      for(let i=0;i<2;i++){
        const lbl=by("cite-lbl-"+i), inp=by("cite"+i);
        const itemDeduct=isDeduct && val("point"+i)!=="5";
        if(lbl) lbl.innerHTML=itemDeduct?reqLabel("扣分理由与证据定位",true):(isDeduct?"证据位置及依据（满分项选填）":"证据位置及依据（通过时选填）");
        if(inp){
          inp.setAttribute("aria-required",String(itemDeduct));
          if(!itemDeduct) inp.setAttribute("aria-invalid","false");
        }
      }
    }
    on("point0",()=>syncBlind(true),"onchange");
    on("point1",()=>syncBlind(true),"onchange");
    on("verdict",()=>syncBlind(false),"onchange");
    syncBlind(false);
  }
  function bindHuman(){
    all("[data-human-sub]").forEach(b=>b.onclick=()=>{state.humanSubTab=b.dataset.humanSub;render();});
    all("[data-assign-r1]").forEach(s=>s.onchange=()=>{const b=findHumanBatchByKeyOrId(s.dataset.assignR1);if(b){b.assignedRater1Id=s.value;render();}});
    all("[data-assign-r2]").forEach(s=>s.onchange=()=>{const b=findHumanBatchByKeyOrId(s.dataset.assignR2);if(b){b.assignedRater2Id=s.value;render();}});
    on("btn-new-hb",openNewHumanBatchModal);
    all("[data-open-hb-score]").forEach(btn=>{
      btn.onclick=()=>{
        const b=findHumanBatchByKeyOrId(btn.dataset.hbKey,btn.dataset.openHbScore);
        if(!b||isBatchTaskRevoked(b))return toast("关联任务权限已撤销，无法操作该批次");
        if(qualityRole()&&b.needArbitration&&!b.lockedBy){
          dialog("独立仲裁",select("award","复核结论",["通过","不通过（扣分）","无法判断"],"通过",true)+input("reason","裁定依据","","text",true),"确认仲裁",()=>{
            if(!qualityRole()||isBatchTaskRevoked(b)||!val("reason")||!b.needArbitration)return warn("需独立质审填写裁定依据");
            b.arbiterId=state.currentRole;b.arbiterName=getRoleObj().name;b.arbiterVerdict=val("award");b.arbitrationReason=val("reason");b.needArbitration=false;b.state="已仲裁（待质审锁定）";
            audit(`人工批次 ${b.id} 独立仲裁完成`, `仲裁人：${getRoleObj().name} · 结论：${b.arbiterVerdict}`);
            done("已仲裁，可抽检并锁定");
          });
        }else{
          openHumanScoreModal(b.id);
        }
      };
    });
    all("[data-spot-ok]").forEach(btn=>{
      btn.onclick=()=>{
        const b=findHumanBatchByKeyOrId(btn.dataset.spotOk);
        if(!b||isBatchTaskRevoked(b)||!qualityRole()||b.needArbitration||b.lockedBy)return;
        b.spotCheckStatus="抽检通过";render();
      };
    });
    all("[data-spot-reject]").forEach((b) => {
      b.onclick = () => {
        if (getRoleObj().id !== "qa_auditor") {
          audit(`越权打回重评 ${b.dataset.spotReject}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("仅质量审核人（周经理）可以打回重评，请切换身份后再操作。");
        }
        const hb = findHumanBatchByKeyOrId(b.dataset.spotReject, b.dataset.spotReject);
        if (!hb) return;
        if (isBatchTaskRevoked(hb)) {
          audit(`阻断已撤权任务打回重评 ${hb.id}（${hb.taskId}）`, "PERMISSION_DENIED / 403 阻断");
          render(); return toast("关联任务的访问权限已被撤销，无法打回重评。如需恢复，请联系平台管理员（张工）重新授权。");
        }
        if (!hb.rater1Id || (!hb.mode.includes("探索") && !hb.rater2Id)) {
          return toast("双盲评审尚未完成，暂时不能打回重评。");
        }
        hb.round = hb.round || 1;
        hb.historyRounds ||= [];
        hb.historyRounds.push({
          round: hb.round,
          rater1Id: hb.rater1Id, rater1Verdict: hb.rater1Verdict,
          rater2Id: hb.rater2Id, rater2Verdict: hb.rater2Verdict,
          arbiterName: hb.arbiterName, arbiterVerdict: hb.arbiterVerdict,
          lockedBy: hb.lockedBy, rejectedBy: "周经理",
        });
        hb.round += 1;
        hb.ratings = {}; hb.arbitrationReason = null;
        hb.rater1Id = null; hb.rater1Verdict = null;
        hb.rater1 = `待第 ${hb.round} 轮一评重评（指派：${getRoleObj(hb.assignedRater1Id || "reviewer").name}）`;
        hb.rater2Id = null; hb.rater2Verdict = null;
        hb.rater2 = hb.mode.includes("探索") ? "探索单人" : `待第 ${hb.round} 轮二评重评（指派：${getRoleObj(hb.assignedRater2Id || "reviewer2").name}）`;
        hb.arbiterId = null; hb.arbiterName = null; hb.arbiterVerdict = null; hb.needArbitration = false;
        hb.lockedBy = null;
        hb.spotCheckStatus = `第 ${hb.round - 1} 轮打回重评（周经理 · 待第 ${hb.round} 轮重评）`;
        hb.state = `质审已打回 · 待第 ${hb.round} 轮重评`;
        const tk = getTask(hb.taskId);
        if (tk) {
          const isBoundSpecial = tk.tier === "special" && hb.batchKind === "special_double_blind" && (!tk.specialHumanBatchId || tk.specialHumanBatchId === hb.id);
          const isTaskManualCase = hb.caseCode === "CASE-OFF-002";
          if (isBoundSpecial) {
            tk.specialDoubleBlindDone = false;
            tk.specialDoubleBlindVerdict = null;
          }
          if (isTaskManualCase) {
            tk.manualCaseDone = false;
          }
          if (isBoundSpecial || isTaskManualCase) {
            refreshManualResult(tk, `质审打回第 ${hb.round - 1} 轮，待第 ${hb.round} 轮重评（${hb.id}）`, { triggerType: "manual_reject" });
          }
        }
        audit(`周经理质审打回批次 ${hb.id}（${hb.taskId} · 第 ${hb.round - 1} 轮作废，进入第 ${hb.round} 轮重评）`, "已清空当前轮评分与锁定，禁止免重评直接锁定");
        render(); toast(`已打回批次 ${hb.id} 进入第 ${hb.round} 轮重评，本轮评分与锁定已清零，须重新完成评审后再锁定。`);
      };
    });
    all("[data-lock-hb]").forEach((b) => {
      b.onclick = () => {
        if (getRoleObj().id !== "qa_auditor") {
          audit(`越权锁定批次 ${b.dataset.lockHb}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("仅质量审核人（周经理）可以锁定专家评审批次，请切换身份后再操作。");
        }
        const hb = findHumanBatchByKeyOrId(b.dataset.hbKey, b.dataset.lockHb);
        if (isBatchTaskRevoked(hb)) {
          audit(`阻断已撤权任务人评锁定 ${hb?.id}（${hb?.taskId} · ${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
          render();
          return toast("关联任务的访问权限已被撤销，无法锁定或更新快照。如需恢复，请联系平台管理员（张工）重新授权。");
        }
        if (!canLockHumanBatch(hb)) {
          audit(`阻断未重评/未完成批次 ${hb?.id} 锁定`, `RE_EVAL_REQUIRED / 409 · 当前状态：${hb?.state || "未知"}`);
          return toast("当前批次已打回重评或尚未完成本轮双盲与仲裁，请完成本轮全部评审后再锁定。");
        }
        hb.state = "已锁定"; hb.lockedBy = "周经理";
        const finalVerdict = hb.arbiterVerdict || hb.rater1Verdict || "通过";
        const tk = getTask(hb.taskId);
        if (tk) {
          const isBoundSpecial = tk.tier === "special" && hb.batchKind === "special_double_blind" && (!tk.specialHumanBatchId || tk.specialHumanBatchId === hb.id);
          const isTaskManualCase = hb.caseCode === "CASE-OFF-002";
          if (isBoundSpecial) {
            tk.specialDoubleBlindDone = true;
            tk.specialDoubleBlindVerdict = finalVerdict;
          }
          if (isTaskManualCase) {
            tk.manualCaseDone = finalVerdict !== "无法判断";
            state.demoFlags.simulateMissingManual = false;
          }
          if (isBoundSpecial || isTaskManualCase) {
            refreshManualResult(tk, `人工评审第 ${hb.round || 1} 轮锁定（${hb.id} · ${finalVerdict}）`, { triggerType: "manual_lock" });
          }
        }
        audit(`周经理锁定批次 ${hb.id}（${hb.taskId} · 第 ${hb.round || 1} 轮 · ${finalVerdict}）`, tk ? `已同步任务 ${tk.id}` : "独立批次锁定完成");
        render(); toast(tk ? `批次 ${hb.id}（第 ${hb.round || 1} 轮）已锁定，已同步更新任务 ${tk.id} 状态。` : `独立人工批次 ${hb.id}（第 ${hb.round || 1} 轮）已锁定。`);
      };
    });

  }
  function renderSuitesInner() {
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">评测套件（${state.suites.length}）</h2>
            <div class="muted">新建套件支持多选同对象已发布用例集（跨对象禁止发布）；新建后须经试评、技术确认与业务负责人本人签认后方可发布并被任务复用。</div>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-new-suite">+ 新建评测套件</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>套件编号与名称</th><th>被测对象与用例集</th><th>验收标准与业务签认</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              ${state.suites.map((s) => {
                const csList = s.caseSetIds && s.caseSetIds.length ? s.caseSetIds : [s.caseSetId];
                return `
                  <tr>
                    <td><strong>${esc(s.name)} ${esc(s.version)}</strong><div class="muted mono">${esc(s.id)}</div></td>
                    <td><div>${esc(getObject(s.objectId).name)}</div><div class="muted mono">引用 ${csList.length} 个用例集：${esc(csList.join(", "))}</div></td>
                    <td>
                      <div>${esc(s.acceptanceRule)}</div>
                      <div class="muted">${s.bizApprovedBy ? `签认：${esc(s.bizApprovedBy)}（${esc(s.bizApprovedAt)}）` : "业务签认：待赵经理本人确认（未签认不可继承）"}</div>
                    </td>
                    <td class="col-nowrap">${badgeHtml(s.status, s.status === "已发布" ? "success" : "warning")}</td>
                    <td class="col-nowrap">
                      <button type="button" class="text-btn" data-suite-detail="${esc(s.id)}">查看详情</button>
                      ${s.status === "已发布"
                        ? `${versionButton(s)} <button class="btn btn-secondary btn-sm" data-use-suite="${s.id}" ${unavailable(s).length ? "disabled" : ""}>${unavailable(s).length ? "已停用，不可新绑定" : "以此建任务"}</button>`
                        : `<button class="btn btn-primary btn-sm" data-confirm-suite="${s.id}">试评与双人确认</button>`}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
  function renderExecutorsInner() {
    const role = getRoleObj();
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">执行器与适配器（${state.executors.length}）</h2>
            <div class="muted">区分「对象适配器（连接被测对象）」与「受控执行器（运行自动化脚本/框架）」；自检后须经独立审核发布，严禁将参考答案传入执行侧。</div>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-new-executor">+ 新建执行器／适配器</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>名称与内网服务地址</th><th>能力类型与接入方式</th><th>允许传入数据与返回产物</th><th>取消与异常核查说明</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              ${state.executors.map((e, idx) => {
                const canReview = e.status === "待独立审核" && (role.id === "qa_auditor" || role.id === "admin") && role.name !== e.createdBy;
                const capShort = (e.capabilityType || "").includes("适配器") ? "对象适配器" : "受控执行器";
                return `
                  <tr>
                    <td><strong>${esc(e.name)}</strong><div class="muted mono">${esc(e.id)} · ${esc(e.implRef)}</div></td>
                    <td class="col-nowrap"><div class="badge-group">${badgeHtml(capShort, capShort==="对象适配器"?"primary":"ai")}${badgeHtml(e.accessType, "info")}</div></td>
                    <td><div>传入：${esc(e.inputSchema)}</div><div class="muted">返回：${esc(e.outputSchema)}</div></td>
                    <td><div>${esc((e.cancelSupport||"").replace(/RECONCILING/g,"异常核查"))}</div><div class="muted">${esc(e.sideEffect)}</div></td>
                    <td class="col-nowrap">${badgeHtml(e.status === "已发布" ? "已自检 · 已发布" : e.status, e.status === "已发布" ? "success" : "warning")}</td>
                    <td class="col-nowrap">
                      <button type="button" class="text-btn" data-executor-detail="${idx}">查看详情</button>
                      ${e.status === "待独立审核"
                        ? (canReview ? `<button class="btn btn-primary btn-sm" data-approve-exec="${idx}">独立审核发布</button>` : `<span class="muted">待周经理／张工独立审核（任务不可选）</span>`)
                        : `<span class="muted">可供任务复用</span>`}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
  function renderEvalModule() {
    if (state.evalTab === "specialists") {
      state.topModule = "quality";
      state.qualityTab = "specialists";
      state.evalTab = "tasks";
      return renderQualityModule();
    }
    if (state.evalTab === "tasks" && (state.isCreatingDraft || state.activeTaskId)) {
      return renderTaskWizard();
    }
    const role = getRoleObj();
    const tabs = [
      { k: "tasks", label: "评测任务" },
      { k: "runs", label: "执行记录" },
      { k: "human_eval", label: "专家评审" },
    ];
    let inner = "";
    if (state.evalTab === "tasks") inner = renderTasksListInner();
    else if (state.evalTab === "runs") inner = renderRunsInner();
    else inner = renderHumanEvalInner();
    const curEvalLabel = tabs.find((t) => t.k === state.evalTab)?.label || "评测任务";
    return `
      <div class="page-header" data-eval-tab="${esc(state.evalTab)}">
        <div>
          <div class="breadcrumb">评测执行 / ${esc(curEvalLabel)}</div>
          <h1 class="page-title">${esc(curEvalLabel)}</h1>
          <p class="page-desc">统一管理全部评测任务（在线评测／离线评测 × 自动／人工／混合评分）、执行记录与独立专家评审。</p>
        </div>
        <div class="header-actions">
          ${state.evalTab === "tasks" ? `
            <button class="btn ss-btn-explore" id="btn-new-explore" ${role.id === "reviewer" || role.id === "reviewer2" ? 'disabled title="独立评审员仅负责盲评，无法发起评测任务"' : ""}>⚡ 发起探索快跑</button>
            <button class="btn btn-primary" id="btn-new-formal" ${role.id !== "eval_owner" ? 'disabled title="仅评测负责人（林工）可新建正式评测任务"' : ""}>+ 新建评测任务</button>
          ` : state.evalTab === "runs" ? `
            <button class="btn btn-primary" id="btn-sim-import" ${!state.tasks.some(x=>x.tier!=="explore" && canImportFor(x)) ? 'disabled title="仅绑定的评测负责人可上传离线结果包"' : ""}>+ 上传离线结果包</button>
          ` : `
            <button class="btn btn-primary" id="btn-new-hb">+ 新建独立金标批次</button>
          `}
        </div>
      </div>
      ${inner}
    `;
  }
  function resumeStep(t) {
    if (hasSnapshot(t) || t.runStatus === "已完成") return 6;
    if (t.planStatus === "已冻结" || isTaskInFlight(t)) return 5;
    if (!t.name?.trim() || !t.objectId || findDuplicateReqTask(t) || isObjVersionRetired(t.objectId, t.objectVersion) ||
        (pathOf(t) !== paths[0] && !t.preparation?.trim())) return 1;
    if (t.tier === "explore") return 5;
    if (trialMatchesPlan(t) && !planProblem(t) &&
        !p02Problem(t) && !unavailable(t).length &&
        !(t.suiteId && state.demoFlags.suiteSignerRevoked && t.trialPassedAuthState !== "revalidated_after_revoke")) return 4;
    return 2;
  }
  function renderTasksListInner() {
    const role = getRoleObj();
    const tf = state.taskFilters || { tier: "ALL", objType: "ALL", exec: "ALL", planStatus: "ALL", verdict: "ALL", status: "ALL", q: "", page: 1 };
    const totalAuthorized = state.tasks.filter((t) => !isTaskRevoked(t.id));
    const visTasks = totalAuthorized.filter((t) => {
      if (tf.tier && tf.tier !== "ALL" && t.tier !== tf.tier) return false;
      if (tf.objType && tf.objType !== "ALL") {
        const grp = objectFrontGroup(getObject(t.objectId));
        if (tf.objType === "AGENT" && grp.primary !== "AGENT") return false;
        if (tf.objType === "AUTONOMOUS_AGENT" && grp.sub !== "AUTONOMOUS_AGENT") return false;
        if (tf.objType === "WORKFLOW_AGENT" && grp.sub !== "WORKFLOW_AGENT") return false;
        if (tf.objType === "MODEL" && grp.primary !== "MODEL") return false;
      }
      if (tf.exec && tf.exec !== "ALL" && execModeSimple(t).key !== tf.exec) return false;
      if (tf.planStatus && tf.planStatus !== "ALL" && t.planStatus !== tf.planStatus) return false;
      if (tf.verdict && tf.verdict !== "ALL" && t.verdict !== tf.verdict) return false;
      if (tf.status && tf.status !== "ALL" && t.planStatus !== tf.status && t.verdict !== tf.status) return false;
      if (tf.q && !`${t.id} ${t.name} ${t.reqCode || ""} ${getObject(t.objectId)?.name || ""}`.toLowerCase().includes(tf.q.toLowerCase())) return false;
      return true;
    });
    const ssAllRuns = window.AI_EVAL_SELF_SERVICE ? window.AI_EVAL_SELF_SERVICE.getExploreRuns() : [];
    const visExploreRuns = ssAllRuns.filter((r) => {
      if (tf.tier && tf.tier !== "ALL" && tf.tier !== "explore") return false;
      if (tf.objType && tf.objType !== "ALL" && tf.objType !== "AGENT" && tf.objType !== "AUTONOMOUS_AGENT") return false;
      if (tf.exec && tf.exec !== "ALL" && tf.exec !== "online") return false;
      if (tf.planStatus && tf.planStatus !== "ALL" && tf.planStatus !== "探索免冻结") return false;
      if (tf.verdict && tf.verdict !== "ALL" && tf.verdict !== "非正式研发参考") return false;
      if (tf.status && tf.status !== "ALL" && tf.status !== "探索免冻结" && tf.status !== "非正式研发参考") return false;
      if (tf.q && !`${r.taskId} ${r.flowId} ${r.taskName} ${r.objectName} ${r.datasetName}`.toLowerCase().includes(tf.q.toLowerCase())) return false;
      return true;
    });
    const combinedRows = [
      ...visExploreRuns.map((run) => ({ kind: "explore_run", run })),
      ...visTasks.map((task) => ({ kind: "task", task }))
    ];
    const totalAllAuthorized = totalAuthorized.length + ssAllRuns.length;
    const hasActiveFilter = Boolean((tf.tier && tf.tier !== "ALL") || (tf.objType && tf.objType !== "ALL") || (tf.exec && tf.exec !== "ALL") || (tf.planStatus && tf.planStatus !== "ALL") || (tf.verdict && tf.verdict !== "ALL") || (tf.status && tf.status !== "ALL") || (tf.q || "").trim());
    const pageSize = 10;
    const totalPages = Math.max(1, Math.ceil(combinedRows.length / pageSize));
    const curPage = Math.min(Math.max(1, Number(tf.page || 1)), totalPages);
    tf.page = curPage;
    const pageRows = combinedRows.slice((curPage - 1) * pageSize, curPage * pageSize);
    const hiddenByRevoke = state.tasks.filter((t) => isTaskRevoked(t.id)).length;
    const emptyKind = state.tasks.length === 0 && ssAllRuns.length === 0 ? "zero_assets" : (totalAllAuthorized === 0 ? "no_permission" : "no_match");
    return `
      ${hiddenByRevoke ? `<div class="alert alert-info"><div><strong>可见范围说明：</strong>有 ${hiddenByRevoke} 项任务的访问权限已撤销，已按最小可见原则从当前列表中隐藏。</div></div>` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">评测任务台账（<span id="task-filter-count">${combinedRows.length} / ${totalAllAuthorized}</span>）</h2>
            <div class="muted">统一收敛探索快跑（2 步发起 · 正文直显）与正式／专项评测任务；方案、运行、清理与质量结论四态分离。</div>
          </div>
        </div>
        <div class="asset-filter-bar task-filter-bar" role="search" aria-label="评测任务筛选栏">
          <label class="af-item af-type"><span class="af-lbl">分类</span>
            <select id="task-filter-objtype">
              <option value="ALL" ${(tf.objType || "ALL") === "ALL" ? "selected" : ""}>全部评测分类</option>
              <option value="AGENT" ${tf.objType === "AGENT" ? "selected" : ""}>Agent 评测（全部）</option>
              <option value="AUTONOMOUS_AGENT" ${tf.objType === "AUTONOMOUS_AGENT" ? "selected" : ""}>├ 自主 Agent</option>
              <option value="WORKFLOW_AGENT" ${tf.objType === "WORKFLOW_AGENT" ? "selected" : ""}>├ 工作流 Agent</option>
              <option value="MODEL" ${tf.objType === "MODEL" ? "selected" : ""}>模型评测</option>
            </select>
          </label>
          <label class="af-item af-type"><span class="af-lbl">方式</span>
            <select id="task-filter-exec">
              <option value="ALL" ${(tf.exec || "ALL") === "ALL" ? "selected" : ""}>全部方式</option>
              <option value="online" ${tf.exec === "online" ? "selected" : ""}>在线评测</option>
              <option value="offline" ${tf.exec === "offline" ? "selected" : ""}>离线评测</option>
            </select>
          </label>
          <label class="af-item af-type"><span class="af-lbl">档位</span>
            <select id="task-filter-tier">
              <option value="ALL" ${tf.tier === "ALL" ? "selected" : ""}>全部档位</option>
              <option value="formal" ${tf.tier === "formal" ? "selected" : ""}>正式评测</option>
              <option value="special" ${tf.tier === "special" ? "selected" : ""}>专项验证</option>
              <option value="explore" ${tf.tier === "explore" ? "selected" : ""}>探索快跑</option>
            </select>
          </label>
          <label class="af-item af-status"><span class="af-lbl">方案状态</span>
            <select id="task-filter-plan">
              <option value="ALL" ${(tf.planStatus || "ALL") === "ALL" ? "selected" : ""}>全部方案态</option>
              <option value="草稿" ${tf.planStatus === "草稿" ? "selected" : ""}>草稿</option>
              <option value="待业务确认" ${tf.planStatus === "待业务确认" ? "selected" : ""}>待业务确认</option>
              <option value="已冻结" ${tf.planStatus === "已冻结" ? "selected" : ""}>已冻结</option>
              <option value="探索免冻结" ${tf.planStatus === "探索免冻结" ? "selected" : ""}>探索免冻结</option>
            </select>
          </label>
          <label class="af-item af-level"><span class="af-lbl">质量结论</span>
            <select id="task-filter-verdict">
              <option value="ALL" ${(tf.verdict || "ALL") === "ALL" ? "selected" : ""}>全部质量结论</option>
              <option value="通过" ${tf.verdict === "通过" ? "selected" : ""}>通过</option>
              <option value="暂不能判定" ${tf.verdict === "暂不能判定" ? "selected" : ""}>暂不能判定</option>
              <option value="拦截（不通过）" ${tf.verdict === "拦截（不通过）" ? "selected" : ""}>拦截（不通过）</option>
              <option value="待运行" ${tf.verdict === "待运行" ? "selected" : ""}>待运行</option>
              <option value="非正式研发参考" ${tf.verdict === "非正式研发参考" ? "selected" : ""}>非正式研发参考</option>
            </select>
          </label>
          <label class="af-item af-keyword"><span class="sr-only">搜索任务</span>
            <input type="text" id="task-filter-q" value="${esc(tf.q || "")}" placeholder="搜索任务编号 / 名称 / 需求号 / 对象" />
          </label>
          <button type="button" class="btn btn-secondary btn-sm af-reset" id="btn-task-filter-reset" ${hasActiveFilter ? "" : "disabled"}>清空</button>
          <span class="muted af-count" id="task-page-info">第 ${curPage}/${totalPages} 页 · 共 ${combinedRows.length} 条</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>任务与被测对象</th><th>档位 / 需求号</th><th>方案态</th><th>运行态</th><th>质量结论</th><th>业务验收</th><th>操作</th></tr>
            </thead>
            <tbody>
              ${pageRows.length ? pageRows.map((row) => {
                if (row.kind === "explore_run") {
                  const r = row.run;
                  const runLabel = r.terminalStatus === "COMPLETED" ? "已完成" : r.terminalStatus === "CANCELLED" ? "已中止" : r.terminalStatus === "CANCEL_REQUESTED" ? "停止中 (202)" : "运行中";
                  const runTone = r.terminalStatus === "COMPLETED" ? "success" : r.terminalStatus === "CANCELLED" ? "warning" : "info";
                  return `
                    <tr data-ss-unified-run="${esc(r.flowId)}">
                      <td>
                        <strong style="cursor:pointer;" data-ss-open-run="${esc(r.flowId)}">${esc(r.taskName)}</strong>
                        <div class="muted mono">${esc(r.taskId)} · ${esc(r.flowId)} · ${esc(r.objectName)} (${esc(r.objectVersion)})</div>
                        <div class="badge-group" style="margin-top:4px;">
                          ${badgeHtml("Agent 评测", "primary")}
                          ${badgeHtml("在线评测", "info")}
                          ${badgeHtml(`正文直显 · ${r.sampleTotal} 条`, "neutral")}
                        </div>
                      </td>
                      <td class="col-nowrap">
                        <span class="ss-badge-explore">探索快跑 · EXPLORE_ONLY</span>
                        <div class="muted" style="margin-top:2px;">${esc(r.datasetName)}</div>
                      </td>
                      <td class="col-nowrap">${badgeHtml("探索免冻结", "info")}</td>
                      <td class="col-nowrap">${badgeHtml(runLabel, runTone)}</td>
                      <td class="col-nowrap">${badgeHtml("非正式研发参考", "neutral")}</td>
                      <td class="col-nowrap"><span class="muted">免验收</span></td>
                      <td class="col-actions col-nowrap">
                        <div class="tools" style="margin:0;">
                          <button type="button" class="btn btn-primary btn-sm" data-ss-open-run="${esc(r.flowId)}">查看正文结果 ↗</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }
                const t = row.task;
                const o = getObject(t.objectId);
                const grp = objectFrontGroup(o);
                const exInfo = execModeSimple(t);
                const scInfo = scoringSummaryOf(t);
                const canDelete = t.planStatus !== "已冻结" && t.runStatus === "未开始" && ownsTask(t, "evalOwner");
                const canClone = role.id === "eval_owner";
                return `
                  <tr>
                    <td>
                      <strong style="cursor:pointer;" data-open-task="${t.id}" data-open-step="${resumeStep(t)}">${esc(t.name)}</strong>
                      <div class="muted mono">${esc(t.id)} · ${esc(t.revision)} · ${esc(o ? o.name : (t.objectId || "待绑定对象"))}${t.objectVersion ? ` (${esc(t.objectVersion)})` : ""}</div>
                      <div class="badge-group" style="margin-top:4px;">
                        ${badgeHtml(grp.badge, grp.tone)}
                        ${badgeHtml(exInfo.label, exInfo.tone)}
                        ${badgeHtml(scInfo.label, scInfo.tone)}
                      </div>
                    </td>
                    <td class="col-nowrap">
                      ${t.tier === "explore" ? badgeHtml("探索评测", "info") : t.tier === "special" ? badgeHtml("专项评测", "warning") : badgeHtml("正式评测", "primary")}
                      ${t.reqCode ? `<div class="muted mono" style="margin-top:2px;">${esc(t.reqCode)}</div>` : ""}
                    </td>
                    <td class="col-nowrap">${badgeHtml(t.planStatus, t.planStatus === "已冻结" ? "success" : "warning")}</td>
                    <td class="col-nowrap">${badgeHtml(displayRunStatus(t.runStatus), verdictTone(displayRunStatus(t.runStatus)))}</td>
                    <td class="col-nowrap">${badgeHtml(t.verdict, verdictTone(t.verdict))}</td>
                    <td class="col-nowrap">${t.acceptanceDecision ? badgeHtml(t.acceptanceDecision, "primary") : `<span class="muted">未验收</span>`}</td>
                    <td class="col-actions col-nowrap">
                      <div class="tools" style="margin:0;">
                        <button class="btn btn-secondary btn-sm" data-open-task="${t.id}" data-open-step="${resumeStep(t)}">${t.runStatus === "已完成" ? "查看报告" : "继续处理"}</button>
                        ${t.id==="TASK-2026-001"&&hasSnapshot(t)?'<button class="text-btn" data-open-task="TASK-MANDATORY" data-open-step="6">必测覆盖复验</button>':""}
                        <button class="btn btn-secondary btn-sm" data-clone-task="${t.id}" ${!canClone ? `disabled title="仅${esc(roleTitleById("eval_owner"))}可克隆任务"` : ""}>克隆</button>
                        ${t.planStatus !== "已冻结" && t.runStatus === "未开始" ? `<button class="btn btn-danger-outline btn-sm" data-delete-task="${t.id}" ${!canDelete ? 'disabled title="仅当前任务评测负责人可删除未冻结草稿"' : ""}>删除</button>` : ""}
                      </div>
                    </td>
                  </tr>
                `;
              }).join("") : `<tr><td colspan="7"><div class="empty-state" data-empty-kind="${emptyKind}">
                ${emptyKind === "zero_assets"
                  ? `<h4>尚无评测任务（零预置资产冷启动）</h4><p>当前项目尚未创建任何评测任务。您可以直接发起首次评测任务，系统将在向导中按步骤引导补齐被测对象、数据/用例与标准。</p><div class="empty-guide-actions"><button type="button" class="btn btn-primary btn-sm" id="empty-new-formal" ${role.id !== "eval_owner" ? "disabled" : ""}>+ 新建首次正式评测</button><button type="button" class="btn btn-secondary btn-sm" id="empty-new-explore">发起首次探索快跑</button></div>`
                  : emptyKind === "no_permission"
                    ? `<h4>当前身份无可见评测任务（权限范围隔离）</h4><p>您当前身份「${esc(role.name)}（${esc(role.title)}）」暂无获授权查看的评测任务，受限任务已隐藏。如需访问请向平台管理员申请授权。</p>`
                    : `<h4>筛选条件下无匹配任务</h4><p>当前档位、方案状态、质量结论或关键词组合未匹配到任务（总计 ${totalAllAuthorized} 条有权查看任务）。</p><button type="button" class="btn btn-secondary btn-sm" id="empty-reset-task-filter">清空筛选条件</button>`}
              </div></td></tr>`}
            </tbody>
          </table>
        </div>
        ${totalPages > 1 ? `<div class="tools" style="justify-content:flex-end;margin:8px 0 0;"><button type="button" class="btn btn-secondary btn-sm" id="task-page-prev" ${curPage <= 1 ? "disabled" : ""}>上一页</button><span class="muted">第 ${curPage} / ${totalPages} 页</span><button type="button" class="btn btn-secondary btn-sm" id="task-page-next" ${curPage >= totalPages ? "disabled" : ""}>下一页</button></div>` : ""}
      </div>
    `;
  }
  function startNewTask(tier, preselectSuiteId, preselectObjId) {
    const role = getRoleObj();
    if (tier !== "explore" && role.id !== "eval_owner") {
      audit(`越权新建正式/专项任务（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
      return toast("仅评测负责人（林工）可以新建正式或专项评测任务，当前身份无法代建。");
    }
    if (tier === "explore" && (role.id === "reviewer" || role.id === "reviewer2")) {
      audit(`越权新建探索快跑任务（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
      return toast("独立评审员仅负责盲评工作，无法发起评测任务。");
    }
    const suite = preselectSuiteId ? getSuite(preselectSuiteId) : null;
    if (suite && !canBind(suite)) return;
    state.draftForm = buildTask(tier, suite, preselectObjId, nextTaskId());
    state.isCreatingDraft = true;
    state.activeTaskId = null;
    state.wizardStep = 1;
    state.topModule = "eval"; state.evalTab = "tasks";
    render();
  }
  function buildTask(tier, suite, preselectObjId, newId) {
    const visObjs = getVisibleObjects();
    const objId = suite ? suite.objectId : (preselectObjId || visObjs[0]?.id || "");
    const obj = objId ? getObject(objId) : null;
    const activeVer = obj
      ? ((obj.versions || []).find((v) => v.status !== "RETIRED" && v.pinned !== false && v.verified !== false)?.ver
        || (obj.versions || []).find((v) => v.status !== "RETIRED")?.ver
        || obj.swVersion)
      : "";
    const recName = suite ? `${suite.name} - 新评测` : (preselectObjId && obj ? `${obj.name} - 新接入评测` : (tier === "explore" ? "新探索快跑任务" : ""));
    const recDatasetId = suite ? suite.datasetId : (obj ? (state.datasets.find((d) => d.category === obj.category && selectable(d))?.id || "") : "");
    const recCaseSetId = suite ? suite.caseSetId : (obj ? (state.caseSets.find((c) => c.category === obj.category && selectable(c))?.id || "") : "");
    const recMetrics = suite ? suite.metricIds.slice() : (obj ? state.metrics.filter((m) => m.category === obj.category && selectable(m)).slice(0, 3).map((m) => m.id) : []);
    const task = {
      id: newId,
      revision: "r1",
      name: recName,
      recommendedName: recName,
      nameManuallyEdited: false,
      step2Confirmed: Boolean(suite),
      step2Recommended: !suite && Boolean(recDatasetId || recCaseSetId),
      reqSource: "研发项目需求（同源幂等）",
      reqCode: `REQ-2026-${100 + state.nextTaskSeq}`,
      reqRev: "v1",
      reqPurpose: tier === "explore" ? "研发调优快跑" : "发版准出门禁评测",
      tier: tier || "formal",
      template: suite ? (suite.id === "ST-OFFICE-GEN" ? "Office 文件生成（常规文档）" : "套件标准模板") : (state.scenarioTemplates.length ? (state.scenarioTemplates[0]?.name || "Office PDF 问答") : ""),
      objectId: objId,
      objectVersion: activeVer,
      suiteId: suite ? suite.id : "",
      datasetId: recDatasetId,
      caseSetId: recCaseSetId,
      metricIds: recMetrics,
      gateRule: { accOp: ">", accThreshold: 70, fatalMax: 0, severeMax: 0, generalCloseMin: 95 },
      evalOwnerId: "eval_owner",
      evalOwnerName: roleNameById("eval_owner"),
      bizOwnerId: obj?.bizOwnerId || "biz_owner",
      bizOwnerName: obj?.bizOwnerName || roleNameById("biz_owner"),
      acceptanceRule: suite ? suite.acceptanceRule : "准确率严格 >70%，致命/严重缺陷=0",
      acceptanceRuleModified: false,
      configHash: "",
      configFullDigest: "",
      trialPassedHash: null,
      trialPassedFullDigest: null,
      trialPassedAuthState: null,
      trialPassed: false,
      historicalTrials: [],
      bizInheritedFromSuite: Boolean(suite),
      bizConfirmed: Boolean(suite),
      techConfirmed: false,
      qaConfirmed: false,
      specialDoubleBlindDone: false,
      specialCrossEnvDone: false,
      specialCrossEnvBy: null,
      specialHumanBatchId: null,
      planStatus: tier === "explore" ? "探索免冻结" : "草稿",
      runStatus: "未开始",
      cleanStatus: "待清理",
      verdict: "待运行",
      manualCaseDone: true,
      acceptanceDecision: null,
      acceptanceNote: "",
      acceptanceBy: null,
      updatedAt: "尚未保存",
      executionMode: tier === "explore" ? "探索快跑（免双签冻结）" : "平台执行＋自动/人工评分",
      evidenceImportId: null,
      attempts: [],
      deliveryReceipt: null,
      samples: [], snapshots: [], historySnapshots: [], snapshotId: null,
    };
    task.configHash = computeConfigHash(task);
    task.configFullDigest = computeFullConfigDigest(task);
    task.confirmationDigest = task.configFullDigest;
    return task;
  }
  function recordLocalTrial(sv) {
    const o = getObject(sv.objectId);
    const firstMem = sv.caseSetId ? getCaseSet(sv.caseSetId)?.members?.[0] : null;
    const dsObj = sv.datasetId ? getDataset(sv.datasetId) : null;
    sv.trialPassedAuthState = state.demoFlags.suiteSignerRevoked ? "revalidated_after_revoke" : "valid";
    delete sv.materialChanged;
    sv.trialPrecheckId = isOfflineImportMode(sv) ? planMaterial(sv)?.precheckId : null;
    sv.trialPassed = true;
    sv.trialPassedHash = computeConfigHash(sv);
    sv.trialPassedFullDigest = computeFullConfigDigest(sv);
    sv.trialReceipt = {
      sampleCode: firstMem?.code || (dsObj ? `${dsObj.id}-S01` : "SMP-TRIAL-01"),
      inputSummary: firstMem?.title || (dsObj ? `${dsObj.name} · 抽样首条` : "首条抽样输入"),
      outputSummary: `${o.name}（${sv.objectVersion || o.swVersion}）已返回结构化响应并附出处定位`,
      metricResult: `${(sv.metricIds || []).map((id) => currentAsset(id)?.name || id).join("、")}：试算全部通过`,
      durationMs: "1,180 ms",
      verdict: "试评通过",
      time: clock(),
    };
  }
  function readyToFreeze(t) {
    return !p02Problem(t) && !planProblem(t) && canBind(t) &&
      !(t.suiteId && state.demoFlags.suiteSignerRevoked && t.trialPassedAuthState !== "revalidated_after_revoke") &&
      (!special(t) || t.qaConfirmed) && t.tier !== "explore" && t.planStatus !== "已冻结" &&
      t.bizConfirmed && t.techConfirmed && validPlanSignatures(t) && trialMatchesPlan(t) &&
      !state.demoFlags.versionChanged;
  }
  // The synthetic dataset stores a count. Allocate its stable row IDs before starting the run.
  function runManifest(task) {
    const requiresManual = pathOf(task) === "人工执行" || task.executionMode.includes("纯人工") ||
      task.metricIds.some(id => ["人工", "混合"].includes(task.scoring?.[id]?.mode));
    const ds = getDataset(task.datasetId);
    const cases = getCaseSet(task.caseSetId);
    const rows = Array.from({length: ds?.samples || ds?.rows?.length || 0}, (_, i) => ({
      id: ds.rows?.[i]?.code || ds.id + "-S" + String(i + 1).padStart(2, "0"),
      title: ds.rows?.[i]?.title || ds.name + " · 样本 " + (i + 1),
      source: "数据集样本", requiresManual
    }));
    for (const m of cases?.members || []) {
      const manual = requiresManual || ["人工", "人工执行"].includes(m.execMode);
      rows.push({ id: m.code, title: m.title, source: manual ? "用例集成员（人工）" : "用例集成员（自动）", requiresManual: manual });
    }
    return rows;
  }
  function scoreFrozenRun(task, runId, omitLast) {
    const manifest = task.frozenSamplesManifest;
    const previous = new Map((task.snapshots.at(-1)?.samples || []).map(s => [s.id, s.currScore]));
    const receipts = new Map();
    for (const item of manifest) {
      // Only automated items have simulated receipts. No task-wide flag or prior lock counts.
      if (item.requiresManual || (omitLast && item === manifest.at(-1))) continue;
      receipts.set(item.id, `合成运行回执 ${runId} · ${item.id}`);
    }
    return manifest.map(item => {
      if (item.requiresManual) return {
        ...item, prevScore: previous.get(item.id) || "无", currScore: "未执行（缺失）",
        missingSource: "manual", validity: "待核查", diffType: "missing",
        reason: "本轮尚无该项的人工评审锁定记录，仍计入必测总数。",
        evidence: runId + " · " + item.id + " · 人工评审未锁定"
      };
      const evidence = receipts.get(item.id);
      return {
        ...item, prevScore: previous.get(item.id) || "无", currScore: evidence ? "通过" : "未执行（缺失）",
        missingSource: evidence ? null : "run", validity: evidence ? "有效" : "待核查", diffType: evidence ? "unchanged" : "missing",
        reason: evidence ? "本轮合成回执与冻结编号匹配，自动检查通过。" : "缺少本轮回执，保留在必测分母内。",
        evidence: evidence || `${runId} 未收到 ${item.id} 的结果`
      };
    });
  }
  function freezePlan(task) {
    delete task.seededEvidence;
    if (isOfflineImportMode(task)) {
      const {id, precheckId, digest} = planMaterial(task);
      task.frozenMaterial = {id, precheckId, digest};
      task.frozenSamplesManifest = importScope(task);
    } else {
      task.manualCaseDone = false;
      task.frozenSamplesManifest = runManifest(task);
    }
    task.planStatus = "已冻结";
    task.verdictRuleVersion = "V1.4 §5.3";
  }
  function beginRun(sv) {
    const nextSeq = (sv.runSeq || (hasSnapshot(sv) ? 1 : 0)) + 1;
    sv.runSeq = nextSeq;
    sv.activeRunId = `RUN-${sv.id}-${nextSeq}`;
    sv.cancelledRunId = null;
    sv.runWaitReason = null;
    const startExploreSnap = sv.tier === "explore" ? captureExploreAccessState(sv, sv.activeRunId) : null;
    if (sv.tier === "explore") sv.exploreActiveRunStartAccess = startExploreSnap;
    sv.runStatus = "运行中"; sv.verdict = "待运行";
    (sv.attempts ||= []).push({
      id: sv.activeRunId,
      note: sv.tier === "explore"
        ? (nextSeq > 1
          ? `发起新一轮探索运行（启动当时：${startExploreSnap?.hadAccessGap ? "接入未重验警告" : `${startExploreSnap?.reqMode || "当前"}接入已验证`}）`
          : `启动探索运行（启动当时：${startExploreSnap?.hadAccessGap ? "接入未重验警告" : `${startExploreSnap?.reqMode || "当前"}接入已验证`}）`)
        : (nextSeq > 1 ? "发起新一轮独立运行（按冻结清单逐项核对，历史独立回读证据不跨运行复用）" : "启动正式运行"),
      status: "运行中",
    });
    return nextSeq;
  }
  // A subscription signs the fixed suite. Do not replace an open wizard or invent a report.
  function dispatchRegression(trigger, sub) {
    const suite = state.suites.find(s => s.id + " " + s.version === sub.suite);
    if (!suite || !selectable(suite) || !canBind(suite) || state.demoFlags.suiteSignerRevoked ||
        !state.objects.some(o => o.id === suite.objectId && o.name === sub.object)) return null;
    const task = buildTask("formal", suite, null, pendingTaskId());
    task.reqCode = trigger.id;
    task.name = sub.name + " · " + trigger.id;
    if (p02Problem(task) || planProblem(task) || findDuplicateReqTask(task)) return null;
    task.configHash = computeConfigHash(task);
    task.configFullDigest = task.confirmationDigest = computeFullConfigDigest(task);
    syncSuiteInheritance(task);
    recordLocalTrial(task);
    task.techConfirmed = sub.evalAuth;
    if (sub.evalAuth) stampPlan(task, "evalOwner", getRoleObj("eval_owner"), sub.id + " 双签授权");
    if (!sub.bizAuth || !readyToFreeze(task)) return null;
    freezePlan(task);
    task.updatedAt = clock();
    beginRun(task);
    task.regression = { triggerId: trigger.id, subId: sub.id, eventKey: trigger.eventKey, suite: sub.suite, runId: task.activeRunId };
    state.nextTaskSeq += 1;
    task.attempts[0].note = sub.id + " 双签授权 · " + sub.suite;
    ensureTaskBinding(task);
    state.tasks.unshift(task);
    return task;
  }
  // Keep the exploration in its original revision. Only configuration enters the new plan.
  function selectTier(t, tier) {
    if (t.tier === tier || t.planStatus === "已冻结") return;
    if (!ownsTask(t, "evalOwner")) {
      audit(`越权切换任务 ${t.id} 档位（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
      return toast(`仅任务评测负责人（${t.evalOwnerName}）可以调整评测档位，当前身份无法修改。`);
    }
    if (t.tier === "explore" && tier !== "explore") {
      const source = saveDraftTaskIfNeeded(true);
      if (!source) { render(); return toast("存在同源需求冲突，请先修改需求号后再转为正式/专项修订！"); }
      const root = source.id.split("-R")[0];
      let n = Number(source.revision.slice(1)) + 1;
      while (getTask(root + "-R" + n)) n++;
      const next = {
        id:root + "-R" + n, revision:"r" + n, tier, name:source.name + "（新修订 r" + n + "）",
        planStatus:"草稿", runStatus:"未开始", cleanStatus:"未开始", verdict:"待运行", updatedAt:"刚刚",
        executionMode:"平台执行＋自动/人工评分", manualCaseDone:false, trialPassed:false,
        samples:[], snapshots:[], historySnapshots:[], rescores:[], acceptances:[], snapshotId:null,
        autoScoreAttempt: 0, lastRescoredSnapId: null, runSeq: 0, activeRunId: null, lastCompletedRunId: null, frozenSamplesManifest: null,
        evidenceImportId:null, trialPassedHash:null, trialPassedFullDigest:null, verdictRuleVersion:null
      };
      for (const key of ["template","objectId","objectVersion","reqSource","reqCode","reqRev","reqPurpose","suiteId","datasetId","caseSetId","metricIds","gateRule",
          "executorId","evalOwnerId","evalOwnerName","bizOwnerId","bizOwnerName","acceptanceRule"]) {
        if (source[key] !== undefined) next[key] = structuredClone(source[key]);
      }
      if (!next.objectVersion) next.objectVersion = getObject(next.objectId)?.swVersion || "";
      if (next.acceptanceRule?.includes("非正式探索")) next.acceptanceRule = getSuite(next.suiteId)?.acceptanceRule || "";
      clearConfirmations(next);
      clearSpecialAcceptance(next);
      resetAcceptance(next);
      const clearedPromo = sanitizeDraftAssetRefs(next);
      const binding = state.taskBindings.find(b => b.taskId === source.id);
      if (binding) state.taskBindings.push({...binding,taskId:next.id});
      else ensureTaskBinding(next);
      state.tasks.unshift(next);
      state.activeTaskId = next.id;
      state.wizardStep = clearedPromo.length ? 2 : 3;
      if (clearedPromo.length) {
        audit(`探索转正式 ${next.id} 自动清空不可新引用来源配置`, clearedPromo.map((x) => `${x.kind}:${x.id}`).join("、"));
      }
      render(); toast(clearedPromo.length
        ? `已创建正式修订 ${next.id}，但原配置中有 ${clearedPromo.length} 项暂不可新引用（已清空且未登记为新引用），请在第②步重新选择可用版本。`
        : "已创建新修订，仅复制配置，请重新准入、试评和双签。");
      return;
    }
    clearConfirmations(t);
    clearSpecialAcceptance(t);
    t.tier = tier;
    t.planStatus = tier === "explore" ? "探索免冻结" : "草稿";
    if (tier === "explore") t.executionMode = "探索快跑（免双签冻结）";
    render();
  }
  function getActiveTaskObj() {
    return state.isCreatingDraft ? state.draftForm : getTask(state.activeTaskId);
  }
  function saveDraftTaskIfNeeded(silent) {
    const curr = getActiveTaskObj();
    if (!curr) return null;
    trackPlanChanges(curr);
    syncSuiteInheritance(curr);
    const pendingReq = curr._editingReqCode !== undefined ? curr._editingReqCode : curr.reqCode;
    const dup = findDuplicateReqTask(curr, pendingReq);
    if (dup) {
      const reqKey = (pendingReq || "").trim();
      audit(`同源需求冲突拦截 ${reqKey}（${curr.reqRev || "v1"}）`, `DUPLICATE_REQ_CONFLICT · 与已有任务 ${dup.id} 同源，拒绝静默覆盖或重复建单`);
      if (!silent) toast(`同源需求冲突拦截（${reqKey} / ${curr.reqRev || "v1"}）：已存在任务「${dup.id}」，请修改需求号或显式打开原单重新准入（禁止重复建单或静默切换）。`);
      return null;
    }
    backup = null;
    if (!state.isCreatingDraft) {
      if (curr._editingReqCode !== undefined) {
        curr.reqCode = curr._editingReqCode.trim();
        delete curr._editingReqCode;
      }
      curr.configHash = computeConfigHash(curr);
      curr.configFullDigest = computeFullConfigDigest(curr);
      if (!silent) toast(`已保存草稿「${curr.name}」`);
      return curr;
    }
    const f = state.draftForm;
    if (f._editingReqCode !== undefined) {
      f.reqCode = f._editingReqCode.trim();
      delete f._editingReqCode;
    }
    const fObj = f.objectId ? getObject(f.objectId) : null;
    if (!f.name.trim()) f.name = `${fObj ? fObj.name : "新建对象待补"} - ${f.tier === "explore" ? "探索快跑" : "正式评测"}`;
    f.updatedAt = "2026-12-13 14:45";
    f.configHash = computeConfigHash(f);
    f.configFullDigest = computeFullConfigDigest(f);
    state.tasks.unshift(f);
    ensureTaskBinding(f);
    state.activeTaskId = f.id;
    state.isCreatingDraft = false;
    state.draftForm = null;
    if (!silent) toast(`已保存草稿「${f.name}」`);
    return f;
  }
  function renderTaskWizard() {
    const t = getActiveTaskObj();
    if (!t) { state.activeTaskId = null; state.isCreatingDraft = false; return renderEvalModule(); }
    if (!state.isCreatingDraft && isTaskRevoked(t.id)) {
      return `
        <div class="page-header">
          <div>
            <div class="breadcrumb">评测中心 / 评测任务 / 权限拒绝（403）</div>
            <h1 class="page-title">访问被拒绝 · 任务权限包已撤销</h1>
          </div>
          <button class="btn btn-secondary" id="btn-back-task-list">← 返回任务列表</button>
        </div>
        <div class="card">
          <div class="alert alert-danger">
            <div>
              <strong>权限拒绝（403）：</strong>任务 <span class="mono">${esc(t.id)}</span> 的权限包绑定已被平台管理员即时撤销，所有读写、运行与验收动作均已阻断。
              请联系平台管理员（张工）在「平台管理 → 权限与业务隔离」核查或恢复授权。
              ${hasSnapshot(t) ? '<button class="btn btn-secondary" id="snapshot-export">重新验证报告导出权限</button>' : ""}
            </div>
          </div>
        </div>
      `;
    }
    const visObjs = getVisibleObjects();
    const obj = t.objectId ? getObject(t.objectId) : (visObjs[0] || null);
    const step = state.wizardStep;
    const role = getRoleObj();
    const isFrozen = t.planStatus === "已冻结";
    const curObjVer = obj ? (t.objectVersion || obj.swVersion) : "";
    const objVerRetired = obj ? isObjVersionRetired(obj.id, curObjVer) : false;
    const objVerAccessGap = obj ? getObjVersionAccessGap(obj.id, curObjVer, t) : null;
    const filteredSuites = obj ? state.suites.filter((s) => s.status === "已发布" && suiteCompatibleWithObject(s, obj)) : [];
    const filteredDatasets = obj ? state.datasets.filter((d) => assetCompatibleWithObject(d, obj)) : [];
    const filteredCaseSets = obj ? state.caseSets.filter((c) => assetCompatibleWithObject(c, obj)) : [];
    const filteredMetrics = obj ? state.metrics.filter((m) => m.category === obj.category && (m.status || "已发布") === "已发布") : state.metrics.filter((m) => (m.status || "已发布") === "已发布");
    const filteredExecutors = obj ? state.executors.filter((e) => e.category === obj.category && e.status === "已发布") : [];
    const availableTemplates = state.scenarioTemplates.filter((tpl) => !obj || tpl.category === "general" || tpl.category === obj.category);
    const blockedRefs = !isFrozen && unavailable(t).length > 0;
    const dupReqTask = !isFrozen ? findDuplicateReqTask(t, t._editingReqCode !== undefined ? t._editingReqCode : t.reqCode) : null;
    const isImportMode = isOfflineImportMode(t);
    const isImportDisplay = Boolean(isImportMode || pathOf(t) === "已有记录接收");
    trackPlanChanges(t);
    if (step !== 1 && t.preparation?.trim()) t.sourceCompleted = true;
    const material = isImportMode && planMaterial(t);
    const hasVerifiedImport = Boolean(material);
    const scoreIssue = scoringProblem(t);
    const manualScoring = t.metricIds?.length && t.metricIds.every(id => t.scoring?.[id]?.mode === "人工");
    const currHash = computeConfigHash(t);
    const currFullDigest = computeFullConfigDigest(t);
    t.configHash = currHash;
    t.configFullDigest = currFullDigest;
    syncSuiteInheritance(t);
    const trialDigestMatch = trialMatchesPlan(t);
    const problem = planProblem(t);
    const p02PrecheckBlock = Boolean(dupReqTask || objVerRetired || (t.tier !== "explore" && objVerAccessGap) || (isImportMode && !hasVerifiedImport) || scoreIssue);
    const revokedTrial = t.suiteId && state.demoFlags.suiteSignerRevoked && t.trialPassedAuthState !== "revalidated_after_revoke";
    const trialValidForCurrent = !revokedTrial && !problem && !blockedRefs && !p02PrecheckBlock && trialDigestMatch && !state.demoFlags.versionChanged;
    const fixedScope = isFrozen && !t.seededEvidence && t.frozenSamplesManifest;
    const computeTaskScopeCounts = (taskObj, scopeArr) => {
      if (scopeArr) {
        const dsItemCnt = scopeArr.filter((item) => item.source.includes("数据集")).length;
        const csItemCnt = scopeArr.length - dsItemCnt;
        return { dsItemCnt, csItemCnt, overlapCnt: 0, estExecCnt: scopeArr.length };
      }
      const selDs = taskObj.datasetId ? getDataset(taskObj.datasetId) : null;
      const selCs = taskObj.caseSetId ? getCaseSet(taskObj.caseSetId) : null;
      const dsItemCnt = selDs ? (selDs.samples || selDs.rows?.length || 0) : 0;
      const csItemCnt = selCs ? (selCs.members?.length || 0) : 0;
      const overlapCnt = (selDs && selCs && selDs.rows && selCs.members)
        ? selCs.members.filter((m) => selDs.rows.some((r) => r.code === m.code)).length
        : 0;
      const estExecCnt = Math.max(0, dsItemCnt + csItemCnt - overlapCnt);
      return { dsItemCnt, csItemCnt, overlapCnt, estExecCnt };
    };
    const scopeCounts = computeTaskScopeCounts(t, fixedScope);
    const canEditTask = !isFrozen && ownsTask(t, "evalOwner");
    let stepBody = "";
    if (step === 1) {
      const recSuite = filteredSuites.find((s) => !unavailable(s).length) || null;
      const objVers = obj ? ((obj.versions && obj.versions.length) ? obj.versions : [{ ver: obj.swVersion, status: "ACTIVE", accessOk: obj.status }]) : [];
      const canRegObj = writer() || roleIs("sys_tech") || roleIs("admin");
      const curVerObj = objVers.find((v) => v.ver === curObjVer);
      const isUrlOnlyUnpinned = Boolean(curVerObj && curVerObj.pinned === false);
      const tplList = availableTemplates.length ? availableTemplates.map((tpl) => tpl.name) : [];
      const fallbackTpls = state.coldStartMode ? [] : ["Office PDF 问答", "Office 文件生成（常规文档）", "企业 RAG 问答", "外部已有记录回传（知行脚本）", "纯人工独立评测"];
      const finalTpls = [...new Set([...tplList, ...fallbackTpls])];
      stepBody = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">① 需求与对象 ${isFrozen ? "（方案已冻结 · 只读保护）" : ""}</h2>
            ${isFrozen ? `<button class="btn btn-primary btn-sm" id="btn-new-plan-rev">基于已冻结方案新建修订</button>` : ""}
          </div>
          ${!isFrozen && !ownsTask(t, "evalOwner") ? `<div class="alert alert-warning" id="plan-readonly-alert"><div><strong>只读保护：</strong>仅绑定的评测负责人（${esc(ownerDisplay(t, "evalOwner"))}）可修改任务需求、档位与配置，当前身份「${esc(role.name)}」为只读视图。</div></div>` : ""}
          ${pathPanel(t)}
          ${!obj ? `
            <div class="empty-guide-box" id="step1-missing-object-guide" style="text-align:left;padding:14px 16px;margin-bottom:12px;">
              <h4>尚未登记可用被测对象（零预置资产引导 · UX-004 / CS-03）</h4>
              <p style="margin-bottom:10px;">完成首次评测需先绑定 1 个被测对象（支持固定版本用于正式门禁，或仅填 URL 用于标注限制的探索评测）。您可先填写任务名称并暂存草稿，补齐对象后将无损返回本步并保留手填内容。</p>
              ${canRegObj
                ? `<div class="tools" style="margin:0;"><button type="button" class="btn btn-primary btn-sm" id="btn-step1-fill-object">暂存草稿并去登记被测对象 →</button></div>`
                : `<div class="alert alert-warning" style="margin:0;"><div><strong>当前身份无登记权限：</strong>请转交「${esc(roleDisplayById("sys_tech"))}」或「${esc(roleDisplayById("eval_owner"))}」登记被测对象后再继续。<button type="button" class="btn btn-secondary btn-sm" id="btn-step1-nudge-obj" style="margin-left:8px;">发起补齐对象提醒</button></div></div>`}
            </div>
          ` : ""}
          ${isUrlOnlyUnpinned ? `
            <div class="alert alert-warning" id="step1-unpinned-url-alert">
              <div><strong>仅填 URL 无固定版本限制（CS-04）：</strong>当前版本 <span class="mono">${esc(curObjVer)}</span> 未固定程序/模型版本号，仅限注明限制的「探索评测」，严禁进入正式或专项门禁冻结。</div>
            </div>
          ` : ""}
          ${t.tier === "explore" && objVerAccessGap ? `
            <div class="alert alert-warning" id="step1-explore-unverified-alert">
              <div><strong>探索模式接入未重验告警：</strong>${esc(objVerAccessGap.summary)}。探索模式允许继续快跑，但结果将固定标注「接入未重验 · 非正式研发参考」，严禁直接用于正式放行。</div>
            </div>
          ` : ""}
          ${state.aiEnabled && !isFrozen && obj ? `
            <div class="ai-card">
              <div class="ai-card-header">
                <span class="ai-badge">✦ 任务准备与缺口建议</span>
                ${recSuite
                  ? `<button class="btn btn-ai btn-sm" id="btn-step1-ai-apply" data-rec-suite="${esc(recSuite.id)}">采纳推荐套件 ${esc(recSuite.id)}</button>`
                  : `<button class="btn btn-secondary btn-sm" id="btn-step1-ai-manual">暂无匹配已发布套件 · 转手工装配（第②步）→</button>`}
              </div>
              <div class="muted">${recSuite
                ? `结合所选被测对象「${esc(obj.name)}」推荐匹配套件 ${esc(recSuite.name)}，必测项与验收标准须由业务负责人确认（不自动改写或冻结）。`
                : `当前被测对象「${esc(obj.name)}」暂无可复用的已发布套件（系统已自动排除不匹配套件），请转第②步手动装配数据集、用例集与指标。`}</div>
            </div>
          ` : ""}
          <div class="form-field">
            <label>2. 评测档位（探索／正式／专项三档）</label>
            <div class="grid-3">
              ${[
                { k: "explore", title: "探索评测（研发快跑）", desc: "草稿可用、免双签冻结；报告打非正式标，支持一键转正式。" },
                { k: "formal", title: "正式评测（发版门禁）", desc: "已发布资产＋试评冻结；复用套件且标准未变自动继承业务确认。" },
                { k: "special", title: "专项验证（高风险红线）", desc: "正式门禁＋质量审核人强制复核与利益回避。" },
              ].map((m) => `
                <button type="button" class="option-card ${t.tier === m.k ? "selected" : ""}" ${!canEditTask ? "disabled" : ""} data-set-tier="${m.k}">
                  <strong>${esc(m.title)}</strong><div class="muted" style="margin-top:4px;">${esc(m.desc)}</div>
                </button>
              `).join("")}
            </div>
          </div>
          <div class="form-grid">
            <div class="form-field">
              <label for="wiz-name">${reqLabel("任务名称", true)} ${t.nameManuallyEdited ? badgeHtml("人工输入优先锁定", "info") : `<span class="muted" style="font-weight:400;">（支持自动推荐；手填后切换对象/模板不覆盖）</span>`}</label>
              <input type="text" id="wiz-name" value="${esc(t.name)}" placeholder="${esc(obj ? `${obj.name} - ${t.tier === "explore" ? "探索快跑" : "正式评测"}` : "请输入任务名称，例如：首次评测任务")}" aria-required="true" ${!canEditTask ? "disabled" : ""} />
            </div>
            <div class="form-field">
              <label for="wiz-template">场景模板（选填，无模板不阻断）</label>
              <select id="wiz-template" ${!canEditTask ? "disabled" : ""}>
                <option value="" ${!t.template ? "selected" : ""}>不使用模板（直接到第②步手动装配）</option>
                ${finalTpls.map((tpl) => `<option value="${esc(tpl)}" ${t.template === tpl ? "selected" : ""}>${esc(tpl)}</option>`).join("")}
              </select>
              ${!finalTpls.length ? `<div class="form-hint" id="step1-no-template-hint">当前尚无场景模板，<strong>不阻断首次评测</strong>：可直接跳过并在第②步装配数据/用例，或 <button type="button" class="text-btn" id="btn-step1-fill-template">暂存草稿并去新建模板 →</button></div>` : ""}
            </div>
            <div class="form-field">
              <label for="wiz-object">被测对象（Agent 评测／模型评测统一入口 · 域隔离同步）</label>
              <select id="wiz-object" ${!canEditTask || !visObjs.length ? "disabled" : ""}>
                ${visObjs.length
                  ? visObjs.map((o) => `<option value="${o.id}" ${t.objectId === o.id ? "selected" : ""}>[${esc(objectFrontGroup(o).badge)}] ${esc(o.name)}（${esc(o.swVersion)}）</option>`).join("")
                  : `<option value="">暂无可用被测对象（请先点击上方引导登记）</option>`}
              </select>
            </div>
            <div class="form-field">
              <label for="wiz-obj-ver">固定对象版本（停用版本禁止新任务绑定）</label>
              <select id="wiz-obj-ver" ${!canEditTask || !objVers.length ? "disabled" : ""}>
                ${objVers.length ? objVers.map((v) => {
                  const vModes = Array.isArray(v.verifiedModes) ? v.verifiedModes : (v.verified ? [obj.access || "API"] : []);
                  const aff = Array.isArray(v.affectedModes) ? v.affectedModes : [];
                  const missingAff = aff.filter((m) => !vModes.includes(m));
                  const verStatusLabel = v.status === "RETIRED"
                    ? "已停用 · 禁止新绑定"
                    : v.pinned === false
                      ? "仅 URL 未固定 · 仅限探索"
                      : missingAff.length
                        ? `${missingAff.join("/")}待重验`
                        : (v.verified === false || !vModes.length)
                          ? "接入待重验"
                          : "已验可用";
                  return `<option value="${esc(v.ver)}" ${curObjVer === v.ver ? "selected" : ""}>${esc(v.ver)}（${esc(verStatusLabel)}）</option>`;
                }).join("") : `<option value="">待绑定对象版本</option>`}
              </select>
            </div>
            <div class="form-field">
              <label for="wiz-req-code">来源需求编号（同源防重查重，选填）</label>
              <input type="text" id="wiz-req-code" value="${esc(t._editingReqCode !== undefined ? t._editingReqCode : (t.reqCode || ""))}" placeholder="例如：REQ-2026-088" ${!canEditTask ? "disabled" : ""} />
            </div>
            <div class="form-field">
              <label>唯一绑定责任人 ${helpTip("职责边界：业务负责人承担第④步业务确认与第⑥步业务验收，评测负责人承担配置、试评、技术确认与运行；为何唯一：保证确认与验收指向同一事实源防止多头审批；如何变更：由平台管理员在 P13-UI-04 办理人员变更并写审计。")}</label>
              <input type="text" value="业务：${esc(ownerDisplay(t, "bizOwner"))} ｜ 评测：${esc(ownerDisplay(t, "evalOwner"))}" disabled />
              <div class="form-hint" id="wiz-owner-explain"><strong>说明（UX-007）：</strong>业务负责人负责业务确认与验收、评测负责人负责技术确认与执行；每项任务唯一绑定可防止审批口径漂移；如需换人，请前往 <button type="button" class="text-btn" id="btn-wiz-goto-p13">权限与业务隔离（P13-UI-04）</button> 变更或申请。</div>
            </div>
          </div>
          <div id="wiz-req-conflict-slot">${dupReqTask ? renderDupReqAlertHtml(t, dupReqTask) : ""}</div>
          ${objVerRetired ? `<div class="alert alert-danger" style="margin-top:8px;"><div><strong>对象固定版本已停用：</strong>版本 <span class="mono">${esc(curObjVer)}</span> 已停用，禁止新任务绑定或冻结，请切换为有效在用版本。</div></div>` : ""}
          <div class="alert alert-info" id="wiz-driver-preview" style="margin-top:8px;">
            <div>
              <strong>本次将如何驱动执行：</strong>
              ${(() => {
                const p = pathOf(t);
                const csObj = getCaseSet(t.caseSetId);
                const hasBoundScript = csObj && (csObj.members || []).some((m) => m.automationRef);
                if (p !== paths[0] || isImportDisplay) return `${badgeHtml("离线评测 · 上传结果", "primary")} 无需平台调用被测对象，由评测负责人上传已有结果包或线下人工现场操作录入的结果，经异步核验后按第②步所选自动／人工／混合评分器统一判定。`;
                if (!obj) return `${badgeHtml("待登记被测对象", "warning")} 请先补齐被测对象后再确定在线调用适配器；若采用离线评测（上传结果），可先切换为离线评测并暂存草稿。`;
                if (hasBoundScript) return `${badgeHtml("绑定脚本自动跑", "primary")} 平台调用所选固定程序版本的已绑定自动化脚本驱动「${esc(obj.name)}」，脚本通过/失败仅作原始记录，最终由规则门禁与评分器裁决。`;
                return `${badgeHtml("通用适配器自动跑", "info")} 平台通过已发布适配器自动调用「${esc(obj.name)}」（${esc(obj.access || "API")}），无需单独编写测试脚本，按所选指标与裁判自动评分。`;
              })()}
            </div>
          </div>
          ${!isFrozen ? `
            <div style="margin-top:10px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
                <strong>推荐优先复用已发布套件（无套件或无模板也可跳过手动装配）</strong>
                <button class="text-btn" id="btn-manual-assemble">跳过套件/模板，手动装配 →</button>
              </div>
              ${filteredSuites.length ? `<div class="grid-2">
                ${filteredSuites.map((s) => `
                  <div class="option-card ${t.suiteId === s.id ? "selected" : ""}" ${unavailable(s).length ? 'aria-disabled="true"' : `data-pick-suite="${s.id}"`}>
                    <div style="display:flex;justify-content:space-between;gap:6px;"><strong>${esc(s.name)} ${esc(s.version)}</strong>${unavailable(s).length ? badgeHtml("已停用，不可新绑定", "warning") : badgeHtml("业务签认：" + s.bizApprovedBy, "success")}</div>
                    <div class="muted" style="margin-top:4px;">${esc(s.acceptanceRule)}</div>
                  </div>
                `).join("")}
              </div>` : `<div class="muted" style="font-size:12.5px;">暂无与当前对象匹配的已发布套件，可直接点击「跳过套件/模板，手动装配 →」进入第②步。</div>`}
            </div>
          ` : ""}
        </div>
      `;
    } else if (step === 2) {
      const { dsItemCnt, csItemCnt, overlapCnt, estExecCnt } = scopeCounts;
      const step2Unconfirmed = !isFrozen && t.step2Confirmed === false;
      stepBody = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">② 数据与评价方式（已按「${esc(obj ? obj.name : "待绑定对象")}」过滤）${isFrozen ? " · 已冻结只读" : ""}</h2>
            <div class="tools" style="margin:0;">
              ${!isFrozen ? `<button class="btn btn-secondary btn-sm" id="btn-step2-fill-asset">去资产中心补齐（暂存草稿）→</button>` : ""}
              ${!isFrozen ? `<button class="btn btn-secondary btn-sm" id="btn-step2-fill-tpl">去新建场景模板 →</button>` : ""}
              ${isFrozen ? `<button class="btn btn-primary btn-sm" id="btn-new-plan-rev">新建方案修订</button>` : `<button class="btn btn-secondary btn-sm" id="btn-step2-pick-suite">选用已发布套件</button>`}
            </div>
          </div>
          ${step2Unconfirmed ? `
            <div class="alert alert-warning" id="step2-confirm-banner">
              <div><strong>默认推荐待确认（UX-05）：</strong>当前数据集、用例集或指标为系统默认推荐预填，尚未确认。请核对下方条目数与预计执行次数后点击「确认本步配置」或点击「下一步」完成确认。</div>
              ${canEditTask ? `<button type="button" class="btn btn-primary btn-sm" id="btn-step2-confirm">确认本步配置</button>` : ""}
            </div>
          ` : ""}
          ${!filteredDatasets.length && !filteredCaseSets.length ? `
            <div class="empty-guide-box" id="step2-no-assets-guide" style="text-align:left;padding:14px 16px;">
              <h4>暂无可用数据集或用例集（无场景模板不阻断 · UX-005 / CS-06）</h4>
              <p style="margin-bottom:10px;">您无需先建场景模板，可直接前往资产中心导入数据集或新建用例集并完成双签发布（探索评测可直接使用草稿），补齐后点顶部返回条无损回到本步续填。</p>
              <div class="tools" style="margin:0;">
                <button type="button" class="btn btn-primary btn-sm" id="btn-step2-jump-ds">暂存草稿并去导入数据集 →</button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-step2-jump-cs">暂存草稿并去新建用例集 →</button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-step2-jump-tpl">去新建场景模板 →</button>
              </div>
            </div>
          ` : ""}
          ${suiteOverview(t, canEditTask)}
          ${environmentPanel(t, canEditTask)}
          ${t.clearedRefsNotice && t.clearedRefsNotice.length ? `<div class="alert alert-warning" id="cleared-refs-notice"><div><strong>已自动清空不可新引用来源资产：</strong>${esc(t.clearedRefsNotice.map(x=>`${x.kind} ${x.id}（${x.reason}）`).join("、"))}。请在下方重新选择有效的已发布版本。</div></div>` : ""}
          ${isFrozen ? `<div class="alert alert-info"><div>本方案修订（${esc(t.revision)}）已冻结，不可原位修改配置。如需调整，请点击「新建方案修订」按钮，历史运行与快照保持不变。
            <p>固定版本（含套件依赖）</p>
            <div class="fixed-references">${referenceIds(t).map((id) => {
              const v = catalogAsset(id);
              return badgeHtml(id + " · " + (v?.version || v?.hash || "v1"), "info");
            }).join(" ")}</div></div></div>` : ""}
          <div class="alert alert-info" style="margin-bottom:10px;">
            <div>
              <strong>灵活组合评测：</strong>支持单评数据集、单评用例集或组合同评，分项计覆盖率、互不稀释（两者至少选一项；无模板也可直接装配）
              ${helpTip("可仅选数据集（用例集选不使用）、仅选用例集（数据集选不使用）或同时选用；报告将分别统计数据集与用例集覆盖率，互不稀释。")}
            </div>
            ${askAiBtn("数据集与用例集如何组合")}
          </div>
          <div class="form-grid">
            <div class="form-field">
              <label for="ss-plan-source-search">1. 输入数据集（可视化搜索选源 · 可选「不使用」）</label>
              ${window.AI_EVAL_SELF_SERVICE ? window.AI_EVAL_SELF_SERVICE.renderPlanSourcesPicker(t, filteredDatasets, canEditTask) : ""}
              <select id="wiz-dataset" class="${window.AI_EVAL_SELF_SERVICE ? "sr-only" : ""}" ${window.AI_EVAL_SELF_SERVICE ? 'tabindex="-1" aria-hidden="true"' : ""} aria-invalid="${!t.datasetId && !t.caseSetId}" ${!canEditTask ? "disabled" : ""}>
                <option value="" ${!t.datasetId ? "selected" : ""}>不使用（仅评另一项）</option>
                ${filteredDatasets.map((d) => datasetOption(d, t.datasetId)).join("")}
              </select>
            </div>
            <div class="form-field">
              <label for="wiz-caseset">2. 固定版本用例集（可单选或选「不使用」）</label>
              <select id="wiz-caseset" aria-invalid="${!t.datasetId && !t.caseSetId}" ${!canEditTask ? "disabled" : ""}>
                <option value="" ${!t.caseSetId ? "selected" : ""}>不使用（仅评另一项）</option>
                ${filteredCaseSets.map((c) => `<option value="${c.id}" ${t.caseSetId === c.id ? "selected" : ""} ${retired(c) || isCaseSetQaSuspended(c) || (t.tier !== "explore" && c.status !== "已发布") ? "disabled" : ""}>${esc(c.name)}${availabilityLabel(c)} ${esc(c.version)}（${esc(c.status)} · ${c.members.length} 条）</option>`).join("")}
              </select>
            </div>
          </div>
          ${(!t.datasetId && !t.caseSetId)
            ? `<div class="alert alert-danger" id="wiz-asset-total" role="alert"><div><strong>至少选择一项评测内容：</strong>数据集与用例集不能同时为「不使用」，请至少选择其一后再继续。</div></div>`
            : `<div class="usage" id="wiz-asset-total" style="margin-top:0;">
                <strong>${step2Unconfirmed ? "预估（基于默认推荐 · 待确认）：" : "已确认必测规模："}</strong>
                数据集条目 <strong>${dsItemCnt}</strong> 条 ｜ 用例集成员 <strong>${csItemCnt}</strong> 条 ｜ 预计执行次数 <strong>${estExecCnt}</strong> 次
                <span class="muted">（口径：按数据条目与用例成员按编号去重${overlapCnt ? `，已剔除 ${overlapCnt} 条重叠引用` : "，当前无重叠引用"}；分项计覆盖率互不稀释）</span>
              </div>`}
          <div class="form-field">
            <label>3. 评测指标（仅列出适用于「${esc(obj ? obj.name : "当前对象")}」的指标）</label>
            <div class="grid-3">
              ${filteredMetrics.map((m) => {
                const checked = (t.metricIds || []).includes(m.id);
                return `
                  <label class="option-card ${checked ? "selected" : ""}" style="display:flex;gap:8px;align-items:flex-start;">
                    <input type="checkbox" data-toggle-metric="${m.id}" ${checked ? "checked" : ""} ${!canEditTask || (retired(m) && !checked) ? "disabled" : ""} style="margin-top:3px;" />
                    <div><div style="font-weight:600;">${esc(m.name)}${availabilityLabel(m)}</div><div class="muted">${esc(m.scorer)}</div></div>
                  </label>
                `;
              }).join("")}
            </div>
          </div>
          <div class="fieldset-box">
            ${scoreIssue && scoreIssue.includes("UNCERTIFIED_JUDGE_BLOCKED") ? `
              <div class="alert alert-danger" id="step2-uncert-judge-alert" style="margin-bottom:10px;">
                <div><strong>未发证 AI 裁判阻断（红线 ⑤）：</strong>${esc(scoreIssue)}</div>
                ${!isFrozen ? `<button type="button" class="btn btn-primary btn-sm" id="btn-wiz-goto-calib">暂存草稿并去裁判校准（路径 B）→</button>` : ""}
              </div>
            ` : ""}
            ${gateForm(t)}
            <div class="form-field" style="margin-bottom:0;">
              <label for="wiz-rule">业务验收条件摘要（修改将触发业务负责人重新确认）</label>
              <input type="text" id="wiz-rule" value="${esc(t.acceptanceRule)}" ${!canEditTask ? "disabled" : ""} />
            </div>
          </div>
          <details class="advanced-box">
            <summary>高级配置（已由套件自动带入：已发布执行器、大附件故障暴露策略、环境与报告模板，点击展开）</summary>
            <div class="form-grid" style="margin-top:10px;">
              <div class="form-field">
                <label for="wiz-executor">可选已发布执行器／适配器（待审核执行器不可选）</label>
                <select id="wiz-executor" ${!canEditTask ? "disabled" : ""}>
                  ${filteredExecutors.length ? filteredExecutors.map((e) => `<option value="${e.id}" ${e.id === t.executorId ? "selected" : ""}>${esc(e.name)}（${esc(e.accessType)} · 已发布）</option>`).join("") : `<option value="">暂无已发布执行器（人工或离线路径可不选）</option>`}
                </select>
              </div>
              <div class="form-field">
                <label for="wiz-exec-mode">执行方式摘要（与第①步在线／离线评测联动）</label>
                <select id="wiz-exec-mode" ${!canEditTask ? "disabled" : ""}>
                  <option value="在线评测（平台在线运行）" ${pathOf(t) === paths[0] ? "selected" : ""}>在线评测（平台在线运行）</option>
                  <option value="离线评测（上传结果评测）" ${pathOf(t) !== paths[0] ? "selected" : ""}>离线评测（上传结果评测）</option>
                </select>
              </div>
              <div class="form-field"><label>大附件测试策略</label><input type="text" value="支持 162MB 对象存储直传；允许显式关闭平台体积预拦截以暴露被测方超时" disabled /></div>
            </div>
          </details>
        </div>
      `;
    } else if (step === 3) {
      const tr = trialValidForCurrent ? (t.trialReceipt || {
        sampleCode: getCaseSet(t.caseSetId)?.members?.[0]?.code || "SMP-TRIAL-01",
        inputSummary: getCaseSet(t.caseSetId)?.members?.[0]?.title || "抽样首条输入（合成合同第 4 页核验）",
        outputSummary: `${obj.name}（${curObjVer}）返回结构化结论并附出处定位，格式合法`,
        metricResult: `${(t.metricIds || []).map((id) => currentAsset(id)?.name || id).join("、") || "默认检查包"}：全部通过（0 异常）`,
        durationMs: "1,280 ms",
        verdict: "试评通过",
        time: "已验证"
      }) : null;
      const manifestDrift = Boolean(obj?.hostingTier === "SELF_HOSTED" && obj?.proofMode === "ARTIFACT_BUNDLE_MANIFEST" && obj?.proofVerificationState === "REVERIFY_REQUIRED");
      const compErr = companionEnvProblem(t);
      const preflightDims = [
        { title: "1. 对象固定版本与接入就绪", ok: !objVerRetired && !objVerAccessGap && !manifestDrift, detail: objVerRetired ? `版本 ${curObjVer} 已停用` : manifestDrift ? "多容器制品清单摘要已变更（REVERIFY_REQUIRED），须先完成重验" : objVerAccessGap ? objVerAccessGap.summary : (obj?.proofMode === "ARTIFACT_BUNDLE_MANIFEST" ? `版本 ${curObjVer} · 多容器清单摘要已验（${esc((obj.manifestSha256 || "").slice(0, 8))}）` : `版本 ${curObjVer} 接入已验`) },
        { title: "2. 需求同源查重", ok: !dupReqTask, detail: dupReqTask ? `与已有任务 ${dupReqTask.id} 需求编号重复` : "无同源需求冲突" },
        { title: "3. 资产发布与可用性", ok: !blockedRefs && Boolean(t.datasetId || t.caseSetId), detail: blockedRefs ? `存在不可用资产：${unavailable(t).map((x) => x.name).join("、")}` : "数据集/用例集与指标可用" },
        { title: manualScoring ? "4. 人工评审协议" : "4. 评分器与裁判资格", ok: !scoreIssue,
          detail: scoreIssue || (manualScoring ? "已指定人工协议与证据，无需自动裁判" : "评分器资格有效") },
        { title: "5. 外部回传核验门禁", ok: !isImportMode || hasVerifiedImport, detail: isImportMode ? (hasVerifiedImport ? `已有核验通过回传包（${findUnconsumedVerifiedImportsForTask(t).length} 包可用）` : "缺少本任务匹配的核验通过回传包") : "平台受控执行（不依赖外部包）" },
        { title: "6. 预算、配套环境与权限范围", ok: !isTaskRevoked(t.id) && !compErr, detail: compErr || (t.companionEnvId ? `配套环境只读探活通过（${esc((state.companionEnvs || []).find(e => e.id === t.companionEnvId)?.name || t.companionEnvId)}）` : "权限与内网合规范围核验通过") },
      ];
      const blockTrialDisable = isFrozen ? "方案已冻结，请新建修订后试评"
        : manifestDrift ? "MANIFEST_DRIFT_REVERIFY_REQUIRED（409）：多容器清单摘要已变更，请先完成接入重验"
        : compErr ? compErr
        : environmentProblem(t) ? environmentProblem(t)
        : needsCaseReplacement(t) ? "原用例集已暂停新引用，请重新选择用例集"
        : dupReqTask ? `需求编号重复（与 ${dupReqTask.id} 同源），请修改需求号后再试评`
        : objVerRetired ? `对象版本 ${curObjVer} 已停用，请更换版本`
        : (t.tier !== "explore" && objVerAccessGap) ? `接入方式未重验：${objVerAccessGap.summary}`
        : (isImportMode && !hasVerifiedImport && !problem?.includes("发布状态")) ? "请先为当前任务提交并核验通过离线回传包"
        : scoreIssue ? scoreIssue
        : (!t.datasetId && !t.caseSetId) ? "数据集与用例集至少选择一项"
        : (t.caseSetId && isCaseSetQaSuspended(getCaseSet(t.caseSetId))) ? "关联用例集已被抽检退回，待林工独立复核恢复"
        : "";
      const blockTrialReason = blockTrialDisable || (blockedRefs ? "依赖资产已停用或不可用，请更换版本" : problem || "");
      const trialStatus = trialValidForCurrent ? "试评有效（完整配置摘要一致且依赖有效）"
        : scoreIssue ? scoreIssue
        : blockedRefs ? "依赖资产不可用，原试评不可复用"
        : revokedTrial ? "套件签认人失权，请重新试评"
        : !t.trialPassed ? "待执行试评"
        : !t.trialPassedFullDigest ? "旧草稿缺少完整摘要，请重新试评"
        : t.trialPassedFullDigest !== currFullDigest ? "配置已变动（完整摘要不符），旧试评失效；改回原配置且依赖有效时恢复复用"
        : blockTrialReason || "请核对当前材料与依赖，再进行试评";
      stepBody = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">③ 检查与试评（短指纹：${esc(currHash)} · 仅展示，按完整摘要与依赖有效性复核）</h2>
          </div>
          ${dupReqTask ? renderDupReqAlertHtml(t, dupReqTask) : ""}
          ${t.tier === "explore" && objVerAccessGap ? `
            <div class="alert alert-warning" id="step3-explore-unverified-alert">
              <div><strong>探索模式接入未重验告警：</strong>${esc(objVerAccessGap.summary)}。跳过试评进入运行后，结果将固定标注「接入未重验」。</div>
            </div>
          ` : ""}
          ${t.tier === "explore" ? `
            <div class="alert alert-info"><div><strong>探索评测模式（探索档免此步）：</strong>免试评与双签冻结，可直接进入第⑤步运行。</div><button class="btn btn-primary btn-sm" id="btn-explore-skip-run">直接去运行 →</button></div>
          ` : `
            ${isImportMode && hasVerifiedImport ? `<p class="muted" style="overflow-wrap:anywhere">${isFrozen ? "冻结材料核验号" : "当前材料核验号"} <strong id="material-check">${esc(material.precheckId)}</strong> · 摘要 ${esc(material.digest)} · ${esc(t.revision)}</p>` : ""}
            ${t.materialChanged && hasVerifiedImport ? '<div class="alert alert-warning">材料核验号已变更，原试评和签认已失效。请核对新材料，重新试评并完成签认。</div>' : ""}
            ${revokedTrial ? '<div class="alert alert-warning">原试评结果已失效。套件签认人失权，改回原配置也不能复用旧试评，请重新试评。</div>' : ""}
            ${isImportMode && !hasVerifiedImport ? `
              <div class="alert alert-warning">
                <div><strong>未就绪（缺少核验通过的外部回传记录包）</strong>缺少核验通过的外部回传记录包（当前任务尚未关联核验通过且与当前配置一致的回传包），暂不可试评或冻结。</div>
                ${reusableMaterial(t) ? button("复用上一修订的材料并重新核验","reuse-material") : ""}
                <button class="btn btn-primary btn-sm" id="btn-go-import-for-task" ${!canImportFor(t)?'disabled title="仅当前绑定的评测负责人可导入与核验回传包。"':""}>重新提交材料并核验 →</button>
              </div>
            ` : ""}
            <div class="dual-check-grid">
              <div class="kpi-card">
                <div class="kpi-label">规则预检（权威门禁）</div>
                <div class="kpi-value" style="font-size:17px;color:${blockTrialReason ? "var(--danger)" : "var(--success)"};">${blockTrialReason ? esc(blockTrialReason) : "就绪"}</div>
                <div class="kpi-sub">试评状态：${esc(trialStatus)}</div>
              </div>
              ${state.aiEnabled ? `
                <div class="ai-card" style="margin:0;">
                  <strong style="font-size:13px;color:var(--ai);">✦ AI 检查解释（只提示，不修改门禁）</strong>
                  <div class="muted" style="margin-top:4px;">${blockTrialReason ? esc(blockTrialReason) : "依赖资产版本与对象类别匹配，建议点击下方执行本地试评查看抽样回执。"}</div>
                </div>
              ` : `<div class="kpi-card"><div class="kpi-label">AI 检查</div><div class="muted">已关闭（手动降级）</div></div>`}
            </div>
            <div class="preflight-grid" style="margin-top:10px;">
              ${preflightDims.map((d) => `<div class="preflight-item ${d.ok ? "pf-ok" : "pf-bad"}"><strong>${d.ok ? "✓" : "✕"} ${esc(d.title)}</strong><div class="muted">${esc(d.detail)}</div></div>`).join("")}
            </div>
            <div class="tools" style="margin-top:8px;">
              <button class="btn btn-primary" id="btn-run-trial" ${blockTrialDisable ? `disabled title="${esc(blockTrialDisable)}"` : ""}>执行本地试评（抽取首条验证）</button>
              ${scoreIssue && scoreIssue.includes("UNCERTIFIED_JUDGE_BLOCKED") ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-wiz-goto-calib">暂存草稿并去裁判校准（路径 B）→</button>` : ""}
              ${objVerAccessGap && String(objVerAccessGap.summary || "").includes("人工执行入口") ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-wiz-goto-obj-access">去对象接入诊断登记人工执行入口 →</button>` : ""}
              ${askAiBtn("试评验证哪些内容")}
            </div>
            ${tr ? `
              <div class="trial-receipt-card" id="trial-receipt-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                  <strong style="color:var(--success);">✓ 试评明细回执卡（已绑定短指纹 ${esc(currHash)}）</strong>
                  <span class="muted">耗时 ${esc(tr.durationMs)} · ${esc(tr.time)} · ${badgeHtml(tr.verdict, "success")}</span>
                </div>
                <div class="grid-2" style="gap:8px;font-size:12.5px;">
                  <div><strong>抽样编号：</strong><span class="mono">${esc(tr.sampleCode)}</span><br/><strong>输入摘要：</strong>${esc(tr.inputSummary)}</div>
                  <div><strong>被测对象实际输出摘要：</strong>${esc(tr.outputSummary)}<br/><strong>指标／裁判试算结果：</strong>${esc(tr.metricResult)}</div>
                </div>
              </div>
            ` : ""}
          `}
        </div>
      `;
    } else if (step === 4) {
      const canBiz = ownsTask(t, "bizOwner");
      const canTech = ownsTask(t, "evalOwner");
      const differences = !isFrozen && (!t.techConfirmed || !t.bizConfirmed) ? reviewChanges(t) : [];
      const specGaps = special(t) ? getSpecialAcceptanceGaps(t) : []; // SPECIAL_ACCEPTANCE_INCOMPLETE gate
      const specHb = special(t) ? findSpecialHumanBatch(t) : null;
      const freezeReason = isFrozen ? "方案已冻结，修改配置请新建修订"
        : dupReqTask ? `存在同源需求冲突（${dupReqTask.id}），禁止确认或冻结`
        : !canTech ? "仅绑定的评测负责人可冻结，请联系平台管理员核对职责"
        : problem || (!trialValidForCurrent ? "请返回第③步完成有效试评"
        : !t.bizConfirmed || !t.techConfirmed ? "请先完成业务和技术确认"
        : !validPlanSignatures(t) ? "签署人与当前绑定或方案不符，请重新确认"
        : special(t) && !t.qaConfirmed ? "请由独立质量审核人确认" : "");
      stepBody = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">④ 确认冻结（身份强制 · 冻结与启动分离）</h2>
            ${badgeHtml(isFrozen ? "已冻结" : (t.bizConfirmed && t.techConfirmed && (!special(t) || t.qaConfirmed) ? "已双签·待冻结" : trialValidForCurrent ? "已试评·待确认" : "草稿"), isFrozen ? "success" : "warning")}
          </div>
          ${dupReqTask ? renderDupReqAlertHtml(t, dupReqTask) : ""}
          ${differences.length ? `<div class="alert alert-warning" id="plan-diff"><div>签认需更新<ul>${differences.map(field => `<li>${esc(field)}</li>`).join("")}</ul></div></div>` : ""}
          ${t.tier !== "explore" && !isFrozen ? `<p class="usage">${!t.bizConfirmed ? "待 "+esc(t.bizOwnerName)+" 本人确认业务" : !t.techConfirmed ? "业务已确认，待 "+esc(t.evalOwnerName)+" 本人确认技术方案" : "业务与技术已确认"} · 仅绑定本人可签认</p>` : ""}
          ${t.tier === "explore" ? `<div class="alert alert-info"><div><strong>探索档免此步：</strong>探索评测免双签与冻结，请直接进入第⑤步执行。</div><button class="btn btn-primary btn-sm" data-goto-step="5">前往第⑤步运行 →</button></div>` : `
            ${state.demoFlags.versionChanged ? `<div class="alert alert-danger"><div><strong>暂时无法冻结：</strong>依赖资产版本变化，请返回第③步重做试评。</div></div>` : ""}
            ${state.demoFlags.suiteSignerRevoked ? `<div class="alert alert-warning"><div><strong>套件原业务确认人权限已变动：</strong>自动继承的业务确认已撤销，须由当前业务负责人（${esc(t.bizOwnerName)}）重新本人确认。</div></div>` : ""}
            ${!isFrozen && isCaseSetQaSuspended(getCaseSet(t.caseSetId)) ? '<div class="alert alert-danger">依赖资产暂不可用，无法冻结。请先完成质审整改。</div>' : ""}
            ${!trialValidForCurrent ? `<div class="alert alert-warning"><div><strong>前置条件未达标（试评未就绪）：</strong>当前完整配置摘要尚无有效试评或依赖已失效，冻结按钮已禁用。</div><button class="btn btn-secondary btn-sm" data-goto-step="3">← 返回第③步完成试评</button></div>` : `<div class="alert alert-info"><div><strong>试评有效：</strong>当前完整配置摘要已通过试评且全部依赖有效（展示短指纹 <span class="mono">${esc(currHash)}</span>）。</div></div>`}
            <div class="grid-2" style="margin-bottom:12px">
              <div class="kpi-card" id="plan-business-rule"><strong>业务验收条件摘要</strong><p>${esc(t.acceptanceRule || "未填写")}</p></div>
              <div class="kpi-card" id="plan-gate-rule"><strong>结构化门槛（第②步配置）</strong><p>${t.gateRule ? esc(displayChange(t.gateRule)) + "，产物占位符上限 " + esc(t.gateRule.placeholder ?? 0) : "未配置"}</p></div>
            </div>
            ${obj?.hostingTier === "SELF_HOSTED" && obj?.proofMode === "ARTIFACT_BUNDLE_MANIFEST" ? `<div class="alert alert-info" id="plan-manifest-disclosure"><div><strong>多容器制品清单锁版披露（P08 同步固化）：</strong>当前对象采用 <code>SELF_HOSTED（多容器制品清单锁版 · 未源码重建）</code>，清单摘要 <span class="mono">${esc((obj.manifestSha256 || "").slice(0, 16))}…</span>（${(obj.manifestContainers || []).length} 容器）。</div></div>` : ""}
            ${t.bizInheritedFromSuite && !t.acceptanceRuleModified ? `<div class="alert alert-success"><div><strong>业务确认已自动继承（来源套件 ${esc(t.suiteId)}）：</strong>复用已发布套件且验收标准与适用范围均未变更、授权有效，免重复打扰业务负责人（${esc(t.bizOwnerName)}）；技术确认仍须本人完成。</div></div>` : ""}
            <div class="grid-2">
              <div class="kpi-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <div class="kpi-label" style="margin:0;">业务负责人确认（绑定人：${esc(t.bizOwnerName)}）</div>
                  ${!t.bizConfirmed ? larkNudgeBtn("task-biz-" + t.id, t.bizOwnerName, `${t.id} 第④步业务方案确认`, "内部") : ""}
                </div>
                <div style="margin:8px 0;">${t.bizConfirmed ? badgeHtml(t.bizInheritedFromSuite ? "已继承套件确认（" + t.bizOwnerName + " · " + t.suiteId + "）" : "已本人确认（" + (t.bizOwnerSignature?.name || t.bizOwnerName) + "）", "success") : badgeHtml("待 " + t.bizOwnerName + " 本人确认", "warning")}</div>
                ${!t.bizConfirmed ? (canBiz ? `<button class="btn btn-primary btn-sm" id="btn-confirm-biz" ${dupReqTask || (!trialValidForCurrent && !(revokedTrial && trialDigestMatch && !p02PrecheckBlock && !problem)) ? "disabled" : ""}>以 ${esc(role.name)} 身份确认</button>` : `<div class="muted">当前为 ${esc(role.name)}，不可代签（可点右上角「发飞书提醒」催办，须回内网本人签署）。</div>`) : ""}
              </div>
              <div class="kpi-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <div class="kpi-label" style="margin:0;">评测负责人本人技术确认（绑定人：${esc(t.evalOwnerName)} · 不可继承）</div>
                  ${!t.techConfirmed ? larkNudgeBtn("task-tech-" + t.id, t.evalOwnerName, `${t.id} 第④步技术方案确认`, "内部") : ""}
                </div>
                <div style="margin:8px 0;">${t.techConfirmed ? badgeHtml(((t.regression ? "订阅已授权（" : "已本人确认（") + (t.evalOwnerSignature?.name || t.evalOwnerName) + "）"), "success") : badgeHtml("待 " + t.evalOwnerName + " 本人确认", "warning")}</div>
                ${!t.techConfirmed ? (canTech ? `<button class="btn btn-primary btn-sm" id="btn-confirm-tech" ${dupReqTask || (!trialValidForCurrent && !(revokedTrial && trialDigestMatch && !p02PrecheckBlock && !problem)) ? "disabled" : ""}>以 ${esc(role.name)} 身份确认</button>` : `<div class="muted">当前为 ${esc(role.name)}，不可代签。</div>`) : `<div class="muted mono">展示短指纹 ${esc(currHash)}（绑定完整摘要）</div>`}
              </div>
            </div>
            ${special(t) ? `
              <div class="card" style="margin-top:12px;border-color:#fbbf24;background:#fffbeb;">
                <div class="card-header">
                  <h3 class="card-title">质量审核 · 须三人独立，回避被测方</h3>
                  ${t.qaConfirmed ? badgeHtml("周经理已确认", "success") : badgeHtml("待周经理确认", "warning")}
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                  <button type="button" class="btn btn-primary btn-sm" id="confirmQA" ${(!qualityRole() || !independent(t) || !trialValidForCurrent || isFrozen || t.qaConfirmed) ? "disabled" : ""}>${t.qaConfirmed ? "周经理已完成专项确认" : "质量审核人确认"}</button>
                  ${larkNudgeBtn("task-qa-" + t.id, "周经理", `${t.id} 专项验证第④步质量审核确认`, "机密")}
                </div>
                <div class="muted">冻结后须在第⑤步完成专项双盲人工复核与跨环境联合验收签认，方可完成并放行。</div>
              </div>
            ` : ""}
            <div style="margin-top:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
              <button class="btn btn-primary" id="btn-freeze-plan" ${freezeReason ? `disabled title="${esc(freezeReason)}"` : ""}>${isFrozen ? "方案已冻结（只读）" : "确认并冻结方案（不直接启动运行）"}</button>
              ${isFrozen ? `<button class="btn btn-secondary" id="btn-new-plan-rev">新建方案修订</button>` : ""}
            </div>
          `}
        </div>
      `;
    } else if (step === 5) {
      const selDsObj = t.datasetId ? getDataset(t.datasetId) : null;
      const selCsObj = t.caseSetId ? getCaseSet(t.caseSetId) : null;
      const { dsItemCnt, csItemCnt, estExecCnt } = scopeCounts;
      const totalItems = Math.max(1, estExecCnt);
      const isRunDone = t.runStatus === "已完成";
      const isRunning = t.runStatus === "运行中";
      const isPaused = t.runStatus === "已暂停" || t.runStatus === "已暂停（PAUSED）";
      const isRec = isReconciling(t);
      const doneCnt = fixedScope
        ? (isRunDone ? fixedScope.filter((_, i) => t.samples[i]?.validity === "有效").length : 0)
        : isRunDone ? totalItems : (isRunning || isPaused) ? Math.max(1, Math.floor(totalItems * 0.6)) : 0;
      const pct = Math.round(doneCnt * 100 / totalItems);
      const runItems = fixedScope ? fixedScope.map((item, index) => {
        const complete = isRunDone ? t.samples[index]?.validity === "有效" : index < doneCnt;
        return {
          code: item.id, src: item.source, title: item.title,
          status: complete ? "已完成" : item.requiresManual ? "待人工锁定" : isRunDone ? "缺少回执" : isRunning ? "评分中" : displayRunStatus(t.runStatus),
          elapsed: complete && !isImportDisplay ? "1.2s" : "—"
        };
      }) : [
        ...(selDsObj ? [{ code: `${selDsObj.id}-S01`, src: "数据集样本", title: `${selDsObj.name}（抽样首条）`, status: isRunDone ? "已完成" : isRunning ? "评分中" : isPaused ? "已暂停" : isRec ? "已中止·待核查" : "待执行", elapsed: isRunDone ? "1.4s" : isRunning ? "0.9s" : "—" }] : []),
        ...((selCsObj?.members || []).slice(0, 4).map((m, idx) => ({ code: m.code, src: "用例集成员", title: m.title, status: isRunDone ? "已完成" : (isRunning && idx === 0 ? "已完成" : isRunning ? "排队运行中" : isPaused ? "已暂停" : isRec ? "已中止·待核查" : "待执行"), elapsed: isRunDone ? `${(1.1 + idx * 0.3).toFixed(1)}s` : (isRunning && idx === 0 ? "1.2s" : "—") })))
      ];
      const canOperateRun = taskWriter(t);
      const runBlockedByJudge = t.tier !== "explore" && Boolean(scoreIssue);
      const isImportMode = isImportDisplay;
      const runBlockedByImport = t.tier !== "explore" && isImportMode && !hasVerifiedImportForTask(t);
      const allMatchingVerifiedImports = t.tier !== "explore" && isImportMode ? findVerifiedImportsForTask(t) : [];
      const unconsumedImports = t.tier !== "explore" && isImportMode ? findUnconsumedVerifiedImportsForTask(t) : [];
      const unconsumedImport = t.tier !== "explore" && isImportMode ? findUnconsumedVerifiedImportForTask(t) : null;
      const importAlreadyConsumedNoNewPkg = t.tier !== "explore" && isImportMode && hasSnapshot(t) && !unconsumedImport;
      const awaitingRerunAfterReconcile = t.tier !== "explore" && t.runStatus === "已核清（可重跑）";
      const runBlockedByQa = t.tier === "special" && !t.qaConfirmed;
      const isLegacyArchive = t.verdictRuleVersion === "V1.3";
      const alreadyCompletedSameRun = t.tier !== "explore" && t.runStatus === "已完成" && hasSnapshot(t) && (!t.activeRunId || t.activeRunId === t.lastCompletedRunId);
      const specialGaps = t.tier === "special" ? getSpecialAcceptanceGaps(t) : [];
      const specialHb = t.tier === "special" ? findSpecialHumanBatch(t) : null;
      const canSignCrossEnv = role.id === "admin" || role.id === "qa_auditor";
      const runBaseBlocked = !canOperateRun || Boolean(dupReqTask) || t.runStatus === "异常核查（RECONCILING）" || runBlockedByJudge || runBlockedByImport || runBlockedByQa || isLegacyArchive;
      const runStartBlocked = runBaseBlocked || (t.tier !== "explore" && isImportMode);
      const runCompleteBlocked = runBaseBlocked || specialGaps.length > 0 || awaitingRerunAfterReconcile || importAlreadyConsumedNoNewPkg || (alreadyCompletedSameRun && !(isImportMode && unconsumedImport));
      const completeBtnTitle = isLegacyArchive
        ? "历史 V1.3 归档任务只读，禁止重复完成"
        : (importAlreadyConsumedNoNewPkg
          ? "外部已有记录模式已核验并发布当前回传包，无新回传包时禁止重复发版或虚构运行"
          : (awaitingRerunAfterReconcile
            ? "已取消的运行已核清并终止，禁止直接完成原运行，请先发起新一轮独立运行"
            : (alreadyCompletedSameRun ? "本次运行已完成并发布快照，禁止重复完成" : "当前未满足运行完成条件")));
      const completeBtnLabel = (isImportMode && t.tier !== "explore")
        ? (unconsumedImport && hasSnapshot(t) ? `核验新回传包并发布快照（${esc(unconsumedImport.id)}）` : "核验已有记录并生成评分快照")
        : "运行完成并生成评分快照";
      stepBody = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">⑤ 运行与评分（支持运行中暂停、取消与异常核查）</h2>
            ${badgeHtml(isRunning ? `运行中（${doneCnt}/${totalItems}）` : displayRunStatus(t.runStatus), verdictTone(displayRunStatus(t.runStatus)))}
          </div>
          ${runResponsibilities(t)}
          ${isImportMode ? state.evidenceImports.filter(im => im.taskId === t.id && currentMaterials(t,im) && im.records?.some(r=>r.quarantined)).map(im=>panel("待补传 · "+im.id,repairSummary(im))).join("") : ""}
          ${t.tier === "explore" && objVerAccessGap ? `
            <div class="alert alert-warning" id="step5-explore-unverified-alert">
              <div><strong>探索模式接入未重验告警：</strong>${esc(objVerAccessGap.summary)}。按当前状态启动后，本轮结果将固定标注「接入未重验」。</div>
            </div>
          ` : ""}
          ${t.tier === "explore" && (isRunning || isPaused) && t.exploreActiveRunStartAccess && (Boolean(objVerAccessGap) !== Boolean(t.exploreActiveRunStartAccess.hadAccessGap) || (t.exploreActiveRunStartAccess.transitions || []).length >= 3) ? `
            <div class="alert ${t.exploreActiveRunStartAccess.hadAccessGap ? "alert-info" : "alert-warning"}" id="step5-explore-midrun-change">
              <div><strong>本轮运行期间接入验证状态已变化（保留启动当时记录）：</strong>${t.exploreActiveRunStartAccess.hadAccessGap
                ? `当前运行 <span class="mono">${esc(t.exploreActiveRunStartAccess.runId)}</span> 在「接入未重验」条件下启动，运行期间版本 ${esc(curObjVer)} 的「${esc(t.exploreActiveRunStartAccess.reqMode || "当前")}」接入状态发生了变化；完成本轮后报告仍将保留启动时的「接入未重验」标注并单列运行期变化。`
                : `当前运行 <span class="mono">${esc(t.exploreActiveRunStartAccess.runId)}</span> 启动当时「${esc(t.exploreActiveRunStartAccess.reqMode || "当前")}」接入已验证通过，运行期间验证状态发生了变化；完成本轮后报告将保留启动时已验记录并单列运行期变化。`}</div>
            </div>
          ` : ""}
          ${t.tier !== "explore" && !isFrozen ? `
            <div class="alert alert-warning" id="step5-prereq-gate">
              <div>
                <strong>前置条件未完成，暂不可启动正式运行：</strong>
                <ul style="margin:6px 0 0 18px;padding:0;">
                  <li>${!problem ? "✓" : "✕"} 第①②步：资产与评价方式配置（${problem ? esc(problem) : "已就绪"}）</li>
                  <li>${trialValidForCurrent ? "✓" : "✕"} 第③步：本地有效试评（${trialValidForCurrent ? "已通过" : "尚未通过有效试评"}）</li>
                  <li>${t.bizConfirmed && t.techConfirmed && (!special(t) || t.qaConfirmed) ? "✓" : "✕"} 第④步：责任人确认（业务：${t.bizConfirmed ? "已确认" : "待确认"}；评测：${t.techConfirmed ? "已确认" : "待确认"}${special(t) ? `；质审：${t.qaConfirmed ? "已确认" : "待确认"}` : ""}）</li>
                  <li>✕ 第④步：冻结方案（尚未冻结）</li>
                </ul>
              </div>
              <button class="btn btn-primary btn-sm" id="btn-goto-step4-freeze" data-goto-step="4">← 前往第④步完成冻结</button>
            </div>
          ` : `
            ${isImportMode && isFrozen && canOperateRun && !isLegacyArchive && !hasSnapshot(t) ? `
              <div class="tools">
                <button class="btn btn-secondary btn-sm" id="register-dispatch" ${t.externalDispatches?.length ? "disabled":""}>登记受派执行号</button>
                <span class="muted">${esc(t.externalDispatches?.[0]?.attempt || "仅派单回传需要登记，离线历史结果可直接导入。")}</span>
              </div>` : ""}
            ${isLegacyArchive ? `<div class="alert alert-warning" data-error-code="LEGACY_ARCHIVE_READONLY"><div><strong>历史 V1.3 归档快照只读保护：</strong>任务 ${esc(t.id)} 已按旧规则冻结并归档（${esc(t.snapshotId)}），严禁再次启动或重复完成改写原结论与冻结样本；如需按现行规则重测，请新建方案修订。</div></div>` : ""}
            ${!isLegacyArchive && importAlreadyConsumedNoNewPkg ? `<div class="alert alert-info" data-error-code="NO_NEW_IMPORT_PACKAGE"><div><strong>外部已有记录接收模式（FR-P02-07）禁止虚构新运行：</strong>已核验回传包 <span class="mono">${esc(t.evidenceImportId)}</span> 已完成核验并发布快照 <span class="mono">${esc(t.snapshotId)}</span>。本模式仅接收外部已有记录、不直接驱动被测对象执行，无新合规回传包时禁止发起新运行或重复增版；如需基于新外部结果出报，请先导入并核验新的回传包，或新建方案修订。</div><button class="btn btn-secondary btn-sm" id="btn-go-import-for-task" ${!canOperateRun ? 'disabled title="仅当前绑定的评测负责人可导入与核验回传包"' : ""}>前往导入新回传包 →</button></div>` : ""}
            ${!isLegacyArchive && isImportMode && hasSnapshot(t) && unconsumedImport ? `<div class="alert alert-success"><div><strong>检测到 ${unconsumedImports.length} 份待入评已核验外部回传包：</strong>当前拟采信 <span class="mono">${esc(unconsumedImport.id)}</span>（流水号 <span class="mono">${esc(unconsumedImport.flowId)}</span> · 模拟记录：${esc(getImportOutcomeLabel(unconsumedImport.recordOutcome))}），发布快照时<strong>仅消费本次实际采信的回传包</strong>，其余已核验包保留「待入评（未消费）」状态可继续采信或显式标记替代。</div></div>` : ""}
            ${!isLegacyArchive && isImportMode && unconsumedImports.length > 1 ? `
              <div class="fieldset-box" style="margin-bottom:10px;">
                <div class="fieldset-title">选择本次入评采信的已核验回传包（待入评 ${unconsumedImports.length} 份，仅消费实际采信包）</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                  <label for="step5-import-select" style="font-size:12.5px;font-weight:600;">本次采信包</label>
                  <select id="step5-import-select" ${!canOperateRun ? "disabled" : ""}>
                    ${unconsumedImports.map((im) => `<option value="${esc(im.id)}" ${im.id === unconsumedImport?.id ? "selected" : ""}>${esc(im.id)} · ${esc(im.flowId)} · 摘要 ${esc(im.digest)} · ${esc(getImportOutcomeLabel(im.recordOutcome))}</option>`).join("")}
                  </select>
                </div>
              </div>
            ` : ""}
            ${!isLegacyArchive && !isImportMode && awaitingRerunAfterReconcile ? `<div class="alert alert-info" data-error-code="CANCELLED_RUN_TERMINATED"><div><strong>异常对账已核清，原已取消运行已终止：</strong>已取消的运行 <span class="mono">${esc(t.lastReconciledRunId || t.cancelledRunId || "原运行")}</span> 不可直接点击完成；如需重新评测，请先点击「发起新一轮独立运行」开启新运行编号，并按冻结清单重新核对证据。</div></div>` : ""}
            ${!isLegacyArchive && !isImportMode && alreadyCompletedSameRun ? `<div class="alert alert-info" data-error-code="RUN_ALREADY_COMPLETED"><div><strong>当前运行已完成并已发布快照：</strong>运行 ${esc(t.lastCompletedRunId || `RUN-${t.id}-1`)} 已生成不可变快照 <span class="mono">${esc(t.snapshotId)}</span>，禁止对同一次运行重复点击完成或覆盖冻结样本。${t.samples.some(s => s.missingSource === "run")
                ? "本轮缺少回执，暂不能放行。请点击「发起新一轮独立运行」，收齐新一轮的全部回执。"
                : "如需重新评测，请点击「发起新一轮独立运行」，按冻结清单核对全部样本并提供本轮证据。"}</div></div>` : ""}
            ${t.runStatus === "异常核查（RECONCILING）" ? `
              <div class="alert alert-warning" data-error-code="RECONCILING">
                <div><strong>已停止安排新任务，待完成异常核查：</strong>取消操作不会自动撤回此前已发出的外部操作。请到异常对账台确认此前的操作是否生效，核对完成前不能重跑。</div>
                <button class="btn btn-primary btn-sm" id="btn-goto-reconcile">去异常对账台核对 →</button>
              </div>
            ` : ""}
            ${runBlockedByImport ? `<div class="alert alert-danger" data-error-code="IMPORT_MISSING"><div><strong>缺少已核验的外部评测结果包：</strong>本任务（${esc(t.id)} · ${esc(curObjVer)}）尚未关联核验通过的外部回传记录包，暂不能启动运行或生成正式报告，请先导入并完成核验。</div><button class="btn btn-secondary btn-sm" id="btn-go-import-for-task" ${!canOperateRun ? 'disabled title="仅当前绑定的评测负责人可导入与核验回传包"' : ""}>前往导入并核验 →</button></div>` : ""}
            ${runBlockedByJudge ? `<div class="alert alert-danger" data-error-code="JUDGE_SUSPENDED"><div><strong>评分裁判暂不可用：</strong>${esc(scoreIssue)}。暂不能启动运行或生成评分快照。</div></div>` : ""}
            ${runBlockedByQa ? `<div class="alert alert-danger"><div><strong>专项验证质审拦截：</strong>本专项任务缺少质量审核人（周经理）复核确认，禁止运行放行！</div></div>` : ""}
            ${t.tier === "special" ? `
              <div class="fieldset-box" style="margin-bottom:12px;">
                <div class="fieldset-title">专项验证强制准出闭环（缺任一项严禁完成放行或返回 CI gate_pass=true）</div>
                <div class="grid-2" style="margin-bottom:8px;">
                  <div class="kpi-card">
                    <div class="kpi-label">1. 本任务全量双盲评审与分歧仲裁（责任人：陈工/李工/周经理）</div>
                    <div style="margin:6px 0;">${isSpecialDoubleBlindValid(t) ? badgeHtml(`已锁定（${specialHb.id} · 第${specialHb.round || 1}轮 · ${specialHb.arbiterVerdict || specialHb.rater1Verdict}）`, "success") : badgeHtml(`未完成（${specialHb ? specialHb.id + " · " + specialHb.state : "待建立批次"}）`, "danger")}</div>
                    <button class="btn btn-secondary btn-sm" id="btn-goto-special-p07">前往 P07 完成本任务双盲与质审锁定 →</button>
                  </div>
                  <div class="kpi-card">
                    <div class="kpi-label">2. 跨环境联合验收签认（责任人：张工·平台管理员 / 周经理·质审）</div>
                    <div style="margin:6px 0;">${isSpecialCrossEnvValid(t) ? badgeHtml(`已签认通过（${t.specialCrossEnvBy} · 绑定 ${t.id}/${t.revision}）`, "success") : badgeHtml("待张工/周经理针对本任务当前配置签认跨环境联合验收", "danger")}</div>
                    ${!isSpecialCrossEnvValid(t)
                      ? (canSignCrossEnv
                        ? `<button class="btn btn-primary btn-sm" id="btn-sign-special-cross-env">以 ${esc(role.name)} 身份签认跨环境联合验收通过</button>`
                        : `<button class="btn btn-secondary btn-sm" id="btn-sign-special-cross-env" disabled>仅张工／周经理可签认（当前：${esc(role.name)}）</button>`)
                      : `<div class="muted">已核验 SIL/受控环境一致性与安全红线隔离</div>`}
                  </div>
                </div>
                ${specialGaps.length ? `<div class="alert alert-danger" style="margin:0;" data-error-code="SPECIAL_ACCEPTANCE_INCOMPLETE"><div><strong>专项验收条件尚未齐备，暂不能放行：</strong>${specialGaps.map((g) => esc(g)).join("；")}。请补齐以上核验后再完成运行。</div></div>` : `<div class="alert alert-success" style="margin:0;"><div><strong>专项双盲锁定与跨环境联合验收已全部齐备</strong>，现可由绑定评测负责人（${esc(t.evalOwnerName)}）完成运行并生成权威快照。</div></div>`}
              </div>
            ` : ""}
            <div class="grid-3" style="margin-bottom:10px;">
              <div class="kpi-card"><div class="kpi-label">评测与评分方式</div><strong>${esc(execModeSimple(t).label)} · ${esc(scoringSummaryOf(t).label)}</strong><div class="muted">${esc(obj.name)}（${esc(curObjVer)}）</div></div>
              <div class="kpi-card"><div class="kpi-label">本次待执行清单摘要</div><strong>${dsItemCnt} 样本 ＋ ${csItemCnt} 用例</strong><div class="muted">共 ${totalItems} 项必测 · 已完成 ${doneCnt}/${totalItems}（${pct}%）</div></div>
              <div class="kpi-card"><div class="kpi-label">环境清理态（独立于运行态）</div><strong>${esc(t.cleanStatus)}</strong><div class="muted">${t.evidenceImportId ? "关联回传包：" + esc(t.evidenceImportId) : "运行完成自动核验清理"}</div></div>
            </div>
            ${fixedScope && !isImportMode && fixedScope.at(-1)?.requiresManual === false && isRunning && canOperateRun ? `<label><input type="checkbox" id="omit-rag-receipt"> 演练最后一项缺少本轮回执（保留必测分母，不放行）</label>` : ""}
            <div class="run-progress-bar" aria-label="运行进度 ${pct}%"><div class="run-progress-fill" style="width:${pct}%;"></div></div>
            <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
              ${t.runStatus === "运行中" ? `
                <button class="btn btn-secondary" id="btn-pause-run" ${!canOperateRun ? "disabled" : ""}>暂停派发</button>
                <button class="btn btn-secondary" id="btn-retry-attempt" ${!canOperateRun ? "disabled" : ""}>部分失败重试（保留历史记录）</button>
                <button class="btn btn-danger-outline" id="btn-cancel-run" ${!canOperateRun ? "disabled" : ""}>取消运行</button>
                <button class="btn btn-primary" id="btn-finish-run" ${runCompleteBlocked ? "disabled" : ""}>模拟运行完成并生成快照</button>
              ` : (t.runStatus === "已暂停" || t.runStatus === "已暂停（PAUSED）") ? `
                <button class="btn btn-primary" id="btn-resume-run" ${!canOperateRun ? "disabled" : ""}>恢复运行</button>
                <button class="btn btn-danger-outline" id="btn-cancel-run" ${!canOperateRun ? "disabled" : ""}>取消运行</button>
              ` : `
                <button class="btn btn-secondary" id="btn-enter-running" ${runStartBlocked ? `disabled title="${isImportMode ? "外部已有记录接收模式不直接驱动被测对象执行，禁止虚构独立运行" : "当前未满足启动运行条件"}"` : ""}>${t.tier === "explore" ? (t.runStatus === "已完成" ? "发起新一轮探索运行" : "启动探索运行") : (alreadyCompletedSameRun || awaitingRerunAfterReconcile ? "发起新一轮独立运行" : "启动正式运行")}</button>
                <button class="btn btn-primary" id="btn-start-run" ${runCompleteBlocked ? `disabled title="${completeBtnTitle}"` : ""}>${completeBtnLabel}</button>
                ${t.runStatus === "异常核查（RECONCILING）" ? `<span class="muted" style="color:var(--danger);font-weight:600;">上次取消运行的核对尚未完成，核对完成前不能重跑</span>` : ""}
              `}
            </div>
            ${isImportMode || (t.importVerifyRecords || []).length ? `
              <div class="fieldset-box" id="import-verify-ledger-box" style="margin-top:12px;">
                <div class="fieldset-title" data-fr="FR-P02-08">外部回传包核验与采信记录（与平台执行尝试分栏，无平台执行时不生成执行运行编号）</div>
                ${allMatchingVerifiedImports.length ? allMatchingVerifiedImports.map((im) => {
                  const disp = getImportPackageDisposition(t, im);
                  const canSupersede = disp.status === "PENDING_ADOPTION" && hasSnapshot(t) && canOperateRun;
                  return `<div class="muted" style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:3px 0;flex-wrap:wrap;">
                    <span class="mono">${esc(im.id)} · ${esc(im.flowId)} · 摘要 ${esc(im.digest)} · ${esc(getImportOutcomeLabel(im.recordOutcome))} · <strong>${esc(disp.label)}</strong></span>
                    ${canSupersede ? `<button class="text-btn" data-supersede-import="${esc(im.id)}">标记已被当前快照替代（跳过入评）</button>` : ""}
                  </div>`;
                }).join("") : `<div class="muted">暂无匹配当前配置的已核验外部回传包。</div>`}
                ${(t.importVerifyRecords || []).length ? `<div style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--border);">${t.importVerifyRecords.map((r) => `<div class="muted mono">${esc(r.id)} · ${esc(r.importId)}（${esc(r.flowId)}）· 快照 ${esc(r.snapshotId || "—")} · ${esc(r.status)}</div>`).join("")}</div>` : ""}
              </div>
            ` : ""}
            ${(t.attempts || []).length || isImportMode ? `
              <div class="fieldset-box" id="execution-attempts-box" style="margin-top:12px;">
                <div class="fieldset-title">执行尝试记录（平台执行 trial / attempt 分离，重试不覆盖历史且不增加独立样本数）</div>
                ${(t.attempts || []).length
                  ? t.attempts.map((a) => `<div class="muted mono">${esc(a.id)} · ${esc(a.note)} · ${esc(a.status)}</div>`).join("")
                  : `<div class="muted">当前为外部已有记录接收模式，不直接驱动被测对象执行，无平台执行尝试记录。</div>`}
              </div>
            ` : ""}
            <div class="table-wrap" style="margin-top:8px;">
              <table class="data-table">
                <thead><tr><th>样本／用例编号</th><th>来源</th><th>标题</th><th>执行状态</th><th>耗时</th></tr></thead>
                <tbody>
                  ${runItems.map((it) => `<tr><td class="mono col-nowrap">${esc(it.code)}</td><td class="col-nowrap">${esc(it.src)}</td><td>${esc(it.title)}</td><td class="col-nowrap">${badgeHtml(it.status, it.status === "已完成" ? "success" : it.status.includes("待核查") ? "danger" : "info")}</td><td class="mono col-nowrap">${esc(it.elapsed)}</td></tr>`).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;
    } else if (!hasPublishedSnapshot(t) && !(t.tier === "explore" && t.runStatus === "已完成")) {
      stepBody = `<div class="card"><h2 class="card-title">本次修订暂无结果快照</h2>
        <p>完成运行并生成本次快照后，才可查看本次样本结果和提交业务验收。</p>
        <button class="btn btn-secondary" data-goto-step="${isFrozen || t.tier === "explore" ? 5 : 3}">${isFrozen || t.tier === "explore" ? "查看运行进度" : "返回检查与试评"}</button>
        </div>${snapshotList(t)}`;
    } else {
      const snap = hasPublishedSnapshot(t) ? t.snapshots.at(-1) : null;
      const activeRestriction = getTaskActiveRunRestriction(t);
      const step6Samples = (activeRestriction && Array.isArray(snap?.samples)) ? snap.samples : t.samples;
      const office = state.officeCheck && t.id === "TASK-2026-001" && !isTaskRevoked("TASK-2026-003") && getTask("TASK-2026-003");
      const focus=state.mandatoryView && t.id==="TASK-2026-001" && !activeRestriction;
      const coverageSamples=focus?step6Samples.filter(s=>["SMP-002","CASE-OFF-002"].includes(s.id)):step6Samples;
      const valid = s => s.validity === "有效" || (t.tier === "explore" && s.validity === "有效（非正式）");
      const coverage = verdictStats(coverageSamples, valid);
      const step6Verdict = activeRestriction ? (snap?.verdict || t.verdict) : t.verdict;
      const dsSamples = step6Samples.filter((s) => s.source.includes("数据集"));
      const csSamples = step6Samples.filter((s) => s.source.includes("用例集"));
      const validDs = dsSamples.filter(valid).length;
      const validCs = csSamples.filter(valid).length;
      const {missingCount,blockFailCount,reasonCodes} = t.tier === "explore" ? coverage : snap?.reasonCodes ? snap : verdictStats([]);
      const advice = recoveryAdvice(step6Samples);
      const canAccept = ownsTask(t,"bizOwner") && hasSnapshot(t) && !activeRestriction;
      const rescore = t.rescores?.find(x => x.snapshotId === t.snapshotId);
      const regressed = step6Samples.filter((s) => s.diffType === "regressed");
      const fixed = step6Samples.filter((s) => s.diffType === "fixed");

      const runAccessSnap = t.exploreRunAccessSnapshot || null;
      const startHadGap = runAccessSnap ? Boolean(runAccessSnap.startHadAccessGap ?? runAccessSnap.hadAccessGap) : Boolean(objVerAccessGap);
      const completedHadGap = runAccessSnap ? Boolean(runAccessSnap.completedHadAccessGap ?? runAccessSnap.hadAccessGap) : Boolean(objVerAccessGap);
      const midRunChanged = Boolean(runAccessSnap && runAccessSnap.midRunAccessChanged);
      const midRunRoundTrip = Boolean(runAccessSnap && runAccessSnap.hadMidRunRoundTrip);
      const midRunTransitions = (runAccessSnap && Array.isArray(runAccessSnap.midRunTransitions)) ? runAccessSnap.midRunTransitions : [];
      const liveGapNow = Boolean(objVerAccessGap);
      stepBody = `
        ${t.tier === "explore" ? `
          <div class="alert ${startHadGap ? "alert-warning" : "alert-info"}" id="step6-explore-banner">
            <div>
              <strong>非正式研发结果（${startHadGap ? "启动当时状态 · 接入未重验" : "启动当时状态 · 已验证"}）：</strong>
              本报告来自「探索评测」${runAccessSnap?.runId ? `（运行 ${esc(runAccessSnap.runId)}）` : ""}，${startHadGap ? `执行启动时对象版本 ${esc(runAccessSnap?.objectVersion || curObjVer)} 处于「接入未重验」状态（${esc(runAccessSnap?.gapSummary || objVerAccessGap?.summary || "未完成接入重验")}），结果仅供研发排查参考，不可用于正式验收或发版放行。` : "执行启动当时接入已验证通过，结果仅供研发参考，不可用于正式验收或发版放行。"}
            </div>
            <button class="btn btn-primary btn-sm" id="btn-promote-formal">一键转为正式评测任务</button>
          </div>
          ${midRunChanged || midRunRoundTrip ? `
            <div class="alert ${startHadGap && !completedHadGap ? "alert-info" : "alert-warning"}" id="step6-explore-midrun-change">
              <div>
                <strong>${midRunRoundTrip ? "本轮运行期间接入验证发生往返状态变更（起止状态一致，保留中间变更摘要）：" : "本轮运行期间接入验证变化摘要："}</strong>
                ${midRunRoundTrip
                  ? `运行 ${esc(runAccessSnap.runId)} 期间状态经历了往返变化：${esc(midRunTransitions.map((x) => x.label).join(" → "))}。本报告仍固化启动当时的「${startHadGap ? "接入未重验" : "启动当时状态 · 已验证"}」标注，并保留上述中间变更过程供复盘追溯。`
                  : (startHadGap && !completedHadGap
                    ? `运行 ${esc(runAccessSnap.runId)} 启动时为「接入未重验」，运行期间版本 ${esc(runAccessSnap.objectVersion)} 已完成「${esc(runAccessSnap.reqMode || "当前")}」补验；本历史探索报告保留启动当时「接入未重验」标注，不会回溯改写。`
                    : `运行 ${esc(runAccessSnap.runId)} 启动时「${esc(runAccessSnap.reqMode || "当前")}」接入已验，但运行期间验证状态已回退为待重验；本历史探索报告保留启动当时已验记录并单列此运行期回退提示。`)}
              </div>
            </div>
          ` : ""}
          ${runAccessSnap && (liveGapNow !== completedHadGap || liveGapNow !== startHadGap) ? `
            <div class="alert alert-info" id="step6-explore-live-readiness">
              <div><strong>当前对象最新就绪态参考（独立于本历史报告）：</strong>对象版本 ${esc(curObjVer)} 当前最新接入状态为「${liveGapNow ? "接入待重验（" + esc(objVerAccessGap.summary) + "）" : "接入已就绪（已验证通过）"}」，该变化仅影响后续新发起的运行，不回溯改写本次历史探索报告。</div>
            </div>
          ` : ""}
        ` : ""}
        ${activeRestriction ? `
          <div class="alert alert-warning" id="active-round-restriction-alert" data-error-code="${esc(activeRestriction.code)}">
            <div><strong>历史快照结论与本轮运行限制分离：</strong>下方展示的是已发布历史快照 <span class="mono">${esc(t.snapshotId)}</span> 的不可变结论（${esc(step6Verdict)}）；但任务当前存在未出报的新一轮运行（${esc(activeRestriction.label)}），当前轮 CI 门禁与业务验收暂不放行，请待第⑤步新运行完成出报后再更新放行状态。</div>
          </div>
        ` : ""}
        ${advice ? `
          <div class="alert alert-warning" id="missing-evidence-alert" data-error-code="${esc(reasonCodes.join(","))}">
            <div><strong>缺 ${missingCount} 项，暂不能判定。</strong>${esc(advice)}</div>
            ${isImportDisplay ? `<button class="btn btn-secondary btn-sm" id="btn-go-import-for-task" ${!canImportFor(t) ? 'disabled title="仅当前绑定的评测负责人可补交完整回传包。"' : ""}>补交完整回传包</button>` :
              `<button class="btn btn-secondary btn-sm" id="btn-retry-missing">返回第⑤步查看运行</button>`}
          </div>
        ` : missingCount > 0 && blockFailCount > 0 ? `
          <div class="alert alert-warning" id="coexist-verdict-alert" data-error-code="${esc(reasonCodes.join(","))}">
            <div><strong>当前有 ${blockFailCount} 项未通过，另有 ${missingCount} 项等待人工评审锁定或补充结果：</strong>${step6Verdict === "暂不能判定" ? "本次评测暂不能判定且暂不能放行，请先完成待处理项；若补齐后仍有未通过项，本次评测将被拦截。" : "按该任务历史冻结规则，本次评测结论为「拦截（不通过）」，禁止放行。"}</div>
            ${step6Samples.some(s => s.id === "CASE-OFF-002" && s.validity !== "有效") ? `<button class="btn btn-primary btn-sm" id="btn-go-manual-todo">去专家评审完成锁定 →</button>` : ""}
          </div>
        ` : (missingCount > 0 && step6Samples.some(s => s.id === "CASE-OFF-002" && s.validity !== "有效") ? `
          <div class="alert alert-warning" data-error-code="${esc(reasonCodes.join(","))}">
            <div><strong>尚有 ${missingCount} 项必测内容等待专家评审锁定：</strong>当前暂不能判定且暂不能放行，请先前往专家评审完成评审与锁定。</div>
            <button class="btn btn-primary btn-sm" id="btn-go-manual-todo">去专家评审完成锁定 →</button>
          </div>
        ` : (missingCount > 0 ? (isImportDisplay ? `
          <div class="alert alert-warning" id="missing-evidence-alert" data-error-code="${esc(reasonCodes.join(","))}">
            <div><strong>当前外部回传包 <span class="mono">${esc(snap?.importPackageId || t.evidenceImportId || "—")}</span> 存在 ${missingCount} 项缺可核验证据，暂不能判定且暂不能放行：</strong>请通过 离线评测 补交核验新回传包，或仅针对当前回传包补充同包独立归档记录号后重评分（严禁跨包复用旧回执，且不虚构平台运行）。</div>
            <button class="btn btn-secondary btn-sm" id="btn-go-import-for-task" ${!canImportFor(t) ? 'disabled title="仅当前绑定的评测负责人可导入与核验回传包"' : ""}>前往 离线评测 补交核验新包 →</button>
          </div>
        ` : `
          <div class="alert alert-warning" id="missing-evidence-alert" data-error-code="${esc(reasonCodes.join(","))}">
            <div><strong>当前有 ${missingCount} 项缺少独立证据，暂不能判定且暂不能放行：</strong>请在下方明细中补充归档记录后重新评分。</div>
          </div>
        `) : (missingCount === 0 && blockFailCount > 0 ? `
          <div class="alert alert-danger" id="block-verdict-alert" data-error-code="${esc(reasonCodes.join(","))}">
            <div><strong>必测项已全部完成，但仍有 ${blockFailCount} 项未通过：</strong>本次评测已被拦截，禁止放行。请查看下方未通过明细并安排整改重测。</div>
          </div>
        ` : "")))}
        <div class="card">
          <div class="card-header">
            <div>
              ${office ? `<div class="alert alert-info"><div><strong>Office 产物检查</strong> · 下方可逐例查看 001 的 PDF 证据。生成文件须先完成 003 的业务与技术确认、冻结，再核验并采纳离线结果包后查看报告。
                <button class="text-btn" data-open-task="${office.id}" data-open-step="${resumeStep(office)}">转到 003 · ${esc(hasSnapshot(office) ? "查看报告" : office.planStatus)}</button></div></div>` : ""}
              <h2 class="card-title">⑥ 复核、报告快照与业务验收</h2><p id="coverage">${focus?"强制失败与人评覆盖复验（仅统计 SMP-002、CASE-OFF-002，报告仍为完整任务） · ":""}必测有效覆盖 ${coverageSamples.length - coverage.missingCount}/${coverageSamples.length} · ${coverage.blockFailCount} 项强制失败 · ${coverage.missingCount} 项缺失或待锁</p>
              <div class="muted">快照 <span class="mono">${esc(t.snapshotId || "探索结果，不生成正式快照")}</span> · 规则 ${esc(ruleLabel(snap?.verdictRuleVersion))} · 数据集与用例集分项覆盖统计${reasonCodes.length ? ` · 判定原因：${esc(reasonCodes.map(reasonLabel).join("、"))}` : ""}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              ${badgeHtml((activeRestriction ? "历史快照结论：" : "总体结论：") + step6Verdict, verdictTone(step6Verdict))}
              ${activeRestriction ? badgeHtml("本轮状态：" + displayRunStatus(t.runStatus), "warning") : ""}
            </div>
          </div>
          <div class="grid-4" style="margin-bottom:12px;">
            <div class="kpi-card"><div class="kpi-label">数据集样本有效覆盖</div><div class="kpi-value">${validDs} / ${dsSamples.length}</div></div>
            <div class="kpi-card"><div class="kpi-label">用例集成员有效覆盖</div><div class="kpi-value">${validCs} / ${csSamples.length}</div></div>
            <div class="kpi-card"><div class="kpi-label">强制失败 / 未知或缺测</div><div class="kpi-value" style="font-size:18px;color:${missingCount > 0 || blockFailCount > 0 ? "var(--danger)" : "var(--success)"};">${blockFailCount} 失败 / ${missingCount} 缺测</div></div>
            <div class="kpi-card"><div class="kpi-label">导出合规</div><div class="kpi-value" style="font-size:15px;">机密 · 水印启用</div></div>
          </div>
          <div class="table-wrap" id="step6-review-table-wrap">
            <table class="data-table step6-review-table">
              <thead><tr><th>编号</th><th>来源</th><th>标题</th><th>判定与有效性（双标不混同）</th><th>理由</th><th class="col-actions">操作</th></tr></thead>
              <tbody>
                ${step6Samples.map((s, idx) => {
                  const canSupp = s.validity === "UNKNOWN" && ownsTask(t,"evalOwner") && hasSnapshot(t) && !activeRestriction;
                  const canRecycle = s.currScore.includes("不通过");
                  return `
                  <tr>
                    <td class="mono col-nowrap">${esc(s.id)}</td>
                    <td class="col-nowrap">${esc(s.source)}</td>
                    <td><strong>${esc(s.title)}</strong></td>
                    <td class="col-nowrap" data-validity="${esc(s.validity)}">
                      <div class="stacked-status">
                        <span class="stacked-status-row"><span class="stacked-status-k">判定</span>${badgeHtml(displaySampleScore(s.currScore), verdictTone(displaySampleScore(s.currScore)))}</span>
                        <span class="stacked-status-row"><span class="stacked-status-k">有效</span>${badgeHtml(displaySampleValidity(s.validity), s.validity.includes("有效") ? "success" : "warning")}</span>
                      </div>
                    </td>
                    <td class="muted">${esc(s.reason)}</td>
                    <td class="col-actions col-nowrap">
                      <div class="tools" style="margin:0;">
                        ${canSupp ? `<button class="btn btn-primary btn-sm" data-supplement="${idx}">${isImportDisplay ? "补录归档证据并重评" : "补证并重评分"}</button>` : ""}
                        ${canRecycle ? `<button class="btn btn-secondary btn-sm" data-recycle-sample="${idx}">回收到用例集</button>` : ""}
                        <button class="text-btn" data-view-evidence="${idx}">查看证据</button>
                      </div>
                    </td>
                  </tr>
                `;}).join("")}
              </tbody>
            </table>
          </div>
        </div>

        ${rescore ? (rescore.sampleId && step6Samples.find(s => s.id === rescore.sampleId) ? `<div class="card" id="rescore-summary-card"><h2 class="card-title">${rescore.scopeKind === "import_package" ? "本次同包补证重评分" : "本次补证重评分"}</h2>
          <p>${esc(rescore.sampleId)}：由暂不能判定变为${esc(displaySampleScore(step6Samples.find(s => s.id === rescore.sampleId).currScore))}。${rescore.scopeKind === "import_package" ? `本次严格绑定原采信回传包 ${esc(rescore.importPackageId || "—")}（流水 ${esc(rescore.importFlowId || "—")} · 核验 ${esc(rescore.importVerifyId || "—")}，不虚构平台运行），原快照仍可回看。` : "本次沿用原运行记录，原快照仍可回看。"}</p>
        </div>` : `<div class="card" id="rescore-summary-card"><h2 class="card-title">本次自动重评分</h2>
          <p>评分作业 <span class="mono">${esc(rescore.jobId || rescore.source || "")}</span> 已通过任务快照流程追加新快照 <span class="mono">${esc(rescore.snapshotId)}</span>（${esc(rescore.note || "沿用原运行记录，原快照仍可回看")}）。</p>
        </div>`) : `<div class="card">
          <div class="card-header">
            <h2 class="card-title" data-fr="FR-P08-03/05">同对象两次运行轻量 Diff 对比</h2>
            <div>${badgeHtml("修复 " + fixed.length, "success")} ${badgeHtml("退化 " + regressed.length, "danger")}</div>
          </div>
          <div class="diff-box">
            <div class="diff-col diff-fixed"><strong>✓ 本次修复变好（${fixed.length}）</strong>${fixed.map((s) => `<div style="margin-top:6px;"><span class="mono">${esc(s.id)}</span> ${esc(s.title)}</div>`).join("") || `<div class="muted">无</div>`}</div>
            <div class="diff-col diff-regressed"><strong>✕ 本次退化变差（${regressed.length}）</strong>${regressed.map((s) => `<div style="margin-top:6px;"><span class="mono">${esc(s.id)}</span> ${esc(s.title)}</div>`).join("") || `<div class="muted">无退化</div>`}</div>
          </div>
        </div>`}

        ${hasPublishedSnapshot(t) ? `
          ${snapshotList(t)}
          <div class="card">
            <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
              <button class="btn btn-secondary" id="snapshot-export">受控导出快照报告</button>
              <button class="btn btn-secondary btn-sm" id="btn-goto-ci-gate">查看 CI／API 门禁视图</button>
              <button class="btn btn-secondary btn-sm" id="btn-delivery-sim">模拟交付回执核查（失败不回滚质量结论）</button>
            </div>
            <p class="muted" style="margin-top:6px;">仅限获授权的评测与业务负责人。未导出不影响评测完成与业务验收。${t.deliveryReceipt ? `｜ <strong>交付状态：</strong>${esc(t.deliveryReceipt)}` : ""}</p>
          </div>
          <div class="card">
            <div class="card-header">
              <h2 class="card-title" data-fr="FR-P08-06">业务验收决定（绑定业务负责人：${esc(t.bizOwnerName)}）</h2>
              ${t.acceptanceDecision ? badgeHtml("已保存：" + t.acceptanceDecision + "（" + t.acceptanceBy + "）", "success") : badgeHtml("待 " + t.bizOwnerName + " 验收", "warning")}
            </div>
            ${activeRestriction ? `
              <div class="alert alert-warning" id="acceptance-active-run-blocked" data-error-code="${esc(activeRestriction.code)}" style="margin:0;"><div><strong>本轮尚未出报，暂不可提交业务验收：</strong>当前任务存在未出报的新一轮运行（${esc(activeRestriction.label)}），不可直接基于历史快照 <span class="mono">${esc(t.snapshotId)}</span> 办理本轮验收放行。恢复条件：请先在第⑤步完成新一轮运行并发布新快照（如存在缺项或待补证项须补齐并核验通过），届时由绑定业务负责人「${esc(t.bizOwnerName)}」提交本轮验收决定。${!ownsTask(t, "bizOwner") ? `（当前身份为「${esc(role.name)}」，恢复后仍须切换为「${esc(t.bizOwnerName)}·业务负责人」本人提交。）` : ""}</div></div>
            ` : (!ownsTask(t, "bizOwner") ? `
              <div class="alert alert-warning" style="margin:0;"><div><strong>只读保护（职责分离）：</strong>当前身份「${esc(role.name)}」无权代填，请切换为「${esc(t.bizOwnerName)}·业务负责人」。</div></div>
            ` : (!hasSnapshot(t) ? `
              <div class="alert alert-warning" style="margin:0;"><div><strong>当前暂无可验收的已发布快照：</strong>请先在第⑤步完成运行并发布新快照后，再由「${esc(t.bizOwnerName)}·业务负责人」提交验收决定。</div></div>
            ` : `
              <div class="form-grid">
                <div class="form-field">
                  <label for="acc-decision">验收决定（不改写上方客观结论）</label>
                  <select id="acc-decision">
                    ${step6Verdict === "通过" ? `<option value="接受" ${t.acceptanceDecision === "接受" ? "selected" : ""}>接受</option>` : `<option value="接受" disabled>接受（当前客观结论非「通过」，禁止直接接受）</option>`}
                    <option value="附条件接受" ${t.acceptanceDecision === "附条件接受" || (step6Verdict !== "通过" && !t.acceptanceDecision) ? "selected" : ""}>附条件接受</option>
                    <option value="退回整改" ${t.acceptanceDecision === "退回整改" ? "selected" : ""}>退回整改</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="acc-note">验收说明／附条件范围</label>
                  <input type="text" id="acc-note" value="${esc(t.acceptanceNote)}" placeholder="写明适用范围或整改要求" />
                </div>
              </div>
              ${step6Verdict !== "通过" ? `
                <div class="alert alert-warning" style="margin:8px 0 10px;">
                  <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;">
                    <input type="checkbox" id="acc-ack-nonpass" />
                    <span>我已知悉当前客观质量结论为「${esc(step6Verdict)}」（非通过状态），仅允许「附条件接受」或「退回整改」，且不改写上方客观结论。</span>
                  </label>
                </div>
              ` : ""}
              <button class="btn btn-primary" id="btn-save-acceptance">以 ${esc(role.name)}（业务负责人）身份保存验收决定</button>
            `))}
          </div>
        ` : ""}
      `;
    }
    if (step === 2 && !canEditTask && !isFrozen) stepBody = '<div class="alert alert-info">当前身份仅可查看方案</div>' + stepBody;
    const { dsItemCnt: wizDsCnt, csItemCnt: wizCsCnt, overlapCnt: wizOverlapCnt, estExecCnt: wizTotalCnt } = scopeCounts;
    const isExpTier = t.tier === "explore";
    const step1Done = Boolean(t.name?.trim() && t.objectId && !dupReqTask && !objVerRetired && (pathOf(t) === paths[0] || t.preparation?.trim()));
    const step2RawValid = Boolean((t.datasetId || t.caseSetId) && t.metricIds?.length && !problem && !blockedRefs);
    const step2PendingConfirm = !isFrozen && t.step2Confirmed === false && step2RawValid;
    const step2Done = step2RawValid && !step2PendingConfirm;
    const step3Done = isExpTier ? true : trialValidForCurrent;
    const step4Done = isExpTier ? true : isFrozen;
    const step5Done = t.runStatus === "已完成" || hasSnapshot(t);
    const step6Done = hasSnapshot(t) && Boolean(t.acceptanceDecision);
    const stepMeta = [
      { done: step1Done, pending: false, locked: false, exempt: false, tip: "填写任务名称、档位、被测对象与执行路径" },
      { done: step2Done, pending: step2PendingConfirm, locked: !step1Done, exempt: false, tip: !step1Done ? "请先在第①步补齐任务名称、被测对象与执行路径" : step2PendingConfirm ? "已预填推荐数据/用例，请进入第②步核对确认（未确认不打绿勾）" : "选择数据集/用例集（至少其一）与评测指标" },
      { done: !isExpTier && step3Done, pending: false, locked: !isExpTier && !step2Done, exempt: isExpTier, tip: isExpTier ? "探索档免此步，可直接前往第⑤步运行" : !step2Done ? "需先在第②步确认有效资产与指标配置" : "执行只读预检与本地试评（不占设备不扣费）" },
      { done: !isExpTier && step4Done, pending: false, locked: !isExpTier && !step3Done, exempt: isExpTier, tip: isExpTier ? "探索档免此步，无需双签冻结" : !step3Done ? "需先在第③步完成有效本地试评" : "由绑定责任人本人确认并冻结方案" },
      { done: step5Done, pending: false, locked: !isExpTier && !isFrozen, exempt: false, tip: !isExpTier && !isFrozen ? "需先在第④步完成方案冻结后才可启动正式运行" : "执行评测并生成结果快照" },
      { done: step6Done, pending: false, locked: !hasSnapshot(t) && !(isExpTier && t.runStatus === "已完成"), exempt: false, tip: !hasSnapshot(t) ? "需先在第⑤步运行完成并生成结果快照" : "查看快照报告并提交业务验收决定" },
    ];
    let nextBlockedReason = "";
    if (step === 1 && !step1Done) nextBlockedReason = !t.objectId ? "请先登记并选择被测对象" : dupReqTask ? "存在同源需求冲突，请先修改需求号" : objVerRetired ? "对象版本已停用，请切换版本" : "请先填写任务名称（及非自动路径准备说明）";
    else if (step === 2 && !step2RawValid) nextBlockedReason = problem || (blockedRefs ? "存在不可用依赖资产，请更换版本" : "数据集与用例集至少选择一项，并勾选指标");
    else if (step === 3 && !isExpTier && !trialValidForCurrent) nextBlockedReason = "正式／专项评测须先完成有效本地试评才可进入第④步";
    else if (step === 4 && !isExpTier && !isFrozen) nextBlockedReason = "正式／专项评测须先完成双签并冻结方案才可进入第⑤步";
    else if (step === 5 && !hasSnapshot(t) && !(isExpTier && t.runStatus === "已完成")) nextBlockedReason = "须先完成运行并生成结果快照才可进入第⑥步";
    const planStateText = isExpTier ? "探索免冻结" : (isFrozen ? "已冻结" : (t.bizConfirmed && t.techConfirmed && (!special(t) || t.qaConfirmed) ? "已双签·待冻结" : trialValidForCurrent ? "已试评·待确认" : "草稿"));
    const runStateText = t.runStatus === "运行中" ? `运行中（${Math.max(1, Math.floor(Math.max(1, wizTotalCnt) * 0.6))}/${Math.max(1, wizTotalCnt)}）` : displayRunStatus(t.runStatus);
    const nextStepTarget = (isExpTier && step === 2) ? 5 : step + 1;
    const activePathText = `${execModeSimple(t).label} · ${scoringSummaryOf(t).label}`;
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">评测中心 / 评测任务 / ${esc(t.name || "新建任务")}（${esc(t.revision)}）</div>
          <h1 class="page-title">${esc(t.name || "新建评测任务")}</h1>
        </div>
        <div class="header-actions">
          ${!state.isCreatingDraft ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-copy-deeplink" title="复制指向当前已保存任务与步骤的深链（打开时仍需重新鉴权）">🔗 复制深链</button>` : ""}
          <button class="btn btn-workflow-back" id="btn-back-task-list">← 返回任务列表</button>
        </div>
      </div>
      <div class="usage" id="wiz-usage-summary">
        ${step2PendingConfirm ? "<strong>预估（基于默认推荐，待第②步确认）</strong>" : "合成演练"}
        · 数据条目 ${wizDsCnt} 条 ｜ 用例数 ${wizCsCnt} 条 ｜ 预计执行 ${wizTotalCnt ? `${wizTotalCnt} 次${wizOverlapCnt ? `（已按编号去重 ${wizOverlapCnt} 条）` : ""}` : "待核实"}
        · 当前执行路径：<span id="wiz-top-mode-badge">${badgeHtml(activePathText, "primary")}</span>
        · 估算费用未定价 · 实际 ${esc(state.usageRecords.find((x) => x.taskId === t.id)?.amount || "待核实")}
      </div>
      <div class="state-strip">
        <div class="state-cell"><div class="state-cell-label">方案状态</div>${badgeHtml(planStateText, isFrozen ? "success" : (planStateText.includes("待冻结") || isExpTier) ? "info" : "neutral")}</div>
        <div class="state-cell"><div class="state-cell-label">运行状态</div>${badgeHtml(runStateText, verdictTone(displayRunStatus(t.runStatus)))}</div>
        <div class="state-cell"><div class="state-cell-label">环境清理</div>${badgeHtml(t.cleanStatus, "neutral")}</div>
        <div class="state-cell"><div class="state-cell-label">质量结论</div>${badgeHtml(t.verdict, verdictTone(t.verdict))}</div>
      </div>
      <div class="stepper">
        ${STEP_NAMES.map((name, i) => {
          const sm = stepMeta[i];
          const cls = step === i + 1 ? "active" : sm.exempt ? "exempt" : sm.done ? "done" : sm.pending ? "pending-confirm" : sm.locked ? "locked" : "";
          const prefix = sm.done ? "✓ " : sm.exempt ? "免 · " : sm.pending ? "待确认 · " : sm.locked ? "🔒 " : "";
          return `<button class="step-item ${cls}" data-goto-step="${i + 1}" title="${esc(sm.tip)}"><span class="step-num">${prefix}第 ${i + 1} 步${sm.exempt ? "（探索免）" : sm.pending ? "（推荐）" : ""}</span><span class="step-name">${esc(name)}</span></button>`;
        }).join("")}
      </div>
      ${blockedRefs ? `<div class="alert alert-warning">${unavailable(t).map((v) => esc(v.name)).join("、")} 不可新绑定。请在第 1/2 步更换套件或可用版本。</div>` : ""}
      ${!isFrozen && planProblem(t) ? `<p class="reason">${esc(planProblem(t))}</p>` : ""}
      ${step === 5 && (isFrozen || t.tier === "explore") ? button("上传离线结果包", "newRecord", canImportFor(t) ? "" : "仅当前绑定的评测负责人可上传") : ""}
      ${stepBody}
      <div class="wizard-footer">
        <button class="btn btn-workflow-back" id="btn-wiz-prev" ${step <= 1 ? "disabled" : ""}>← 上一步</button>
        <div class="wizard-next-wrap">
          ${nextBlockedReason ? `<span class="wizard-gate-hint" id="wiz-next-gate-hint">${esc(nextBlockedReason)}</span>` : ""}
          <button class="btn btn-workflow-save" id="btn-wiz-save" ${!canEditTask ? "disabled" : ""}>💾 保存草稿</button>
          ${step < 6 ? `<button class="btn btn-primary" id="btn-wiz-next" data-next-step="${nextStepTarget}" ${nextBlockedReason ? `disabled title="${esc(nextBlockedReason)}"` : ""}>下一步：${esc(STEP_NAMES[nextStepTarget - 1])} →</button>` : `<button class="btn btn-workflow-back" id="btn-wiz-done">← 返回任务列表</button>`}
        </div>
      </div>
    `;
  }
  function suiteOverview(t, editable) {
    const suite = getSuite(t.suiteId);
    const items = suite ? [
      ["数据集", suite.datasetId === t.datasetId],
      ["用例集", suite.caseSetId === t.caseSetId],
      ["指标", JSON.stringify([...suite.metricIds].sort()) === JSON.stringify([...t.metricIds].sort())],
      ["标准", suite.acceptanceRule === t.acceptanceRule]
    ] : [];
    const gap = items.filter(([,match]) => !match).map(([name]) => name);
    if (!t.bizInheritedFromSuite) gap.push(...reviewChanges(t).map(v=>v.split("（")[0]));
    return `${suite ? `<details class="usage" id="inherited">
      <summary>继承自 ${esc(suite.name)} · ${esc(suite.version)} · ${items.filter(([,ok])=>ok).length} 项一致</summary>
      <p>${items.filter(([,ok])=>ok).map(([label])=>label).join("、")} · 来源摘要 ${esc(suite.hash || computeConfigHash(suite))}</p>
      <p>${esc(suite.acceptanceRule)}</p></details>` : ""}
      ${gap.length ? `<p class="alert alert-warning">需核对的调整 · ${esc([...new Set(gap)].join("、"))}</p>` : ""}
      ${editable && t.metricIds.length ? button("批量调整评分方式","batch-score") : ""}`;
  }
  function previewScoring(t) {
    const original = computeFullConfigDigest(t);
    let pending;
    dialog("批量调整评分方式", select("batch-mode","目标方式",["混合","人工","自动"]) +
      "<p>人工部分采用双盲 v1 · 页码与依据。自动部分保留各指标的评分器。</p><div id='score-impact' role='status'></div>",
      "确认应用", () => {
        if (!taskWriter(t) || t.planStatus === "已冻结" || original !== computeFullConfigDigest(t) || !pending)
          return warn("当前配置或授权已变化，请关闭后重新预览。");
        dirty(t);
        t.scoring = pending;
        clearConfirmations(t);
        trackPlanChanges(t);
        done(trialMatchesPlan(t) && !planProblem(t) && !p02Problem(t)
          ? "已恢复原试评配置，请核对依赖并重新签认。" : "已应用评分调整，请重新检查与试评。");
      });
    function preview() {
      const mode = val("batch-mode");
      const scores = {...t.scoring};
      const changed = [];
      const invalid = [];
      for (const id of t.metricIds) {
        const old = scores[id] || {mode:"自动",scorer:"默认"};
        const name = currentAsset(id)?.name || id;
        const proposed = mode === old.mode ? old :
          {...old, mode, protocol:mode === "自动" ? "" : "双盲 v1 · 页码与依据"};
        if (scoringProblem({metricIds:[id], scoring:{[id]:proposed}})) invalid.push(name);
        if (mode === old.mode) continue;
        scores[id] = proposed;
        changed.push(name + " · " + old.mode + " → " + mode);
      }
      pending = changed.length && !invalid.length ? scores : null;
      by("review-submit").disabled = !pending;
      by("score-impact").innerHTML = changed.map(x=>"<p>"+esc(x)+"</p>").join("") +
        (invalid.length ? "评分器不适用，请先调整 · "+esc(invalid.join("、")) : changed.length ?
          "配置摘要会更新，旧试评不可用，清除套件业务确认继承及现有签认。" +
          (isOfflineImportMode(t) ? "须重新提交材料核验。" : "还原原配置且授权有效可复用原试评，仍须重新签认。")
          : "未改变评分方式。");
    }
    on("batch-mode",preview,"onchange");
    preview();
  }

  function dependencies(obj) {
    const pairs = obj.category === "rag" ? [["知识库快照",obj.dependencies],["索引","向量索引 v3"],["嵌入与重排",obj.modelVersion]]
      : obj.category === "model" ? [["基座",obj.modelVersion],["微调与量化",obj.dependencies],["芯片与工具链",obj.hwConfig || obj.vehiclePlatform || "待登记"]]
      : [["模型",obj.modelVersion],["提示词与工具依赖",obj.dependencies],["工具集",obj.access],["目标环境",obj.vehiclePlatform || "企业内网"]];
    return `<details class="usage"><summary>结构化依赖 · 合成示例 · 第 ${obj.dependencyVersion || 1} 版</summary>
      ${pairs.map(([k,v])=>`<p>${k} · ${esc(v || "待登记")}</p>`).join("")}
      ${writer() ? `<button class="text-btn" data-upgrade-deps="${esc(obj.id)}">演练依赖升级并要求重检</button>` : ""}</details>`;
  }
  function environmentProblem(t) {
    if (t.planStatus === "已冻结") return "";
    const obj = getObject(t.objectId);
    if (obj?.dependencyVersion && t.checkedDependencies !== obj.dependencyVersion) return "对象依赖已升级，请在第②步重新核对";
    for (const id of t.environments || []) {
      const env = state.opsLeases.find(e => e.id === id);
      if (!env || env.isolated || env.cleanStatus !== "已清理") return "环境 " + id + " 尚未复位，请联系运维核验初态";
    }
    return "";
  }
  function environmentPanel(t, editable) {
    const obj = getObject(t.objectId);
    const connected = !state.demoFlags.sourceLost;
    const adapter = Boolean(obj && state.executors.some(x => selectable(x) && x.category === obj.category && (!t.executorId || t.executorId === x.id)));
    return `<div class="usage"><strong>来源与环境计划</strong> · ${connected ? "来源可用" : "来源未连接"} · ${adapter ? "适配器可用" : "缺少适配器（离线评测路径不强迫配置自动适配器）"}
      ${editable ? bar(button("检查来源连接","jump-source"),button("配置适配器","jump-adapter"),button("查看环境与复位","jump-env")) : ""}
      <p>按环境编号保存独立计划，跨环境联合汇总在第二阶段提供。</p>
      ${state.opsLeases.map(e=>`<label><input type="checkbox" data-env-plan="${esc(e.id)}" ${t.environments?.includes(e.id)?"checked":""} ${editable?"":"disabled"}>
        ${esc(e.name)} · ${esc(e.id)} · ${esc(e.cleanStatus)}</label>`).join("<br>")}
      ${environmentProblem(t) ? `<p role="alert">${esc(environmentProblem(t))}</p>` : ""}
      ${editable && obj?.dependencyVersion && t.checkedDependencies !== obj.dependencyVersion ? button("核对依赖第 "+obj.dependencyVersion+" 版并重检","recheck-deps") : ""}
      </div>`;
  }
  function runResponsibilities(t) {
    const ops = roleIs("admin"), cost = roleIs("cost");
    return `<div class="usage"><strong>本轮处置 · ${taskWriter(t) ? "评测负责人可控制运行" : ops ? "运维核清" : cost ? "成本核查" : "只读进度"}</strong>
      <p>清理 · ${esc(t.cleanStatus)}　费用 · 首期仅记录用量，不拦截运行。</p>
      ${ops ? bar(button("按试次核清","ops-attempt"),button("环境复位","ops-env")) : ""}
      ${cost ? bar(button("用量明细","check-usage"),button("预算耗尽核查","check-limit"),button("待核清费用","check-bill")) : ""}</div>`;
  }
  function planTools(t) {
    const jump = (tab, sub) => {
      state.topModule="admin"; state.adminOpen=true; state.adminTab=tab; state.adminSub[tab]=sub; render();
    };
    const assets = sub => {
      state.topModule="assets"; state.assetCat="suites"; state.assetSub=sub; render();
    };
    on("batch-score", () => previewScoring(t));
    for (const el of all("[data-env-plan]")) el.onchange = () => {
      if (!taskWriter(t) || t.planStatus === "已冻结") return;
      t.environments = all("[data-env-plan]:checked").map(e=>e.dataset.envPlan).sort();
      render();
    };
    on("recheck-deps", () => {
      if (!taskWriter(t) || t.planStatus === "已冻结") return;
      t.checkedDependencies = getObject(t.objectId).dependencyVersion;
      render();
    });
    for (const [id,label,route] of [
      ["jump-source","来源连接",()=>jump("ops","P15-UI-01")],
      ["jump-adapter","执行器与适配器",()=>assets("executors")],
      ["jump-env","环境计划",()=>assets("envs")]
    ]) on(id, () => {
      if (!taskWriter(t) || !saveDraftTaskIfNeeded(true)) return;
      state.returnToTaskDraft = {taskId:t.id,label};
      route();
    });
    on("ops-attempt",()=>jump("ops","P15-UI-06"));
    on("ops-env",()=>assets("envs"));
    on("check-usage",()=>jump("usage","P14-UI-03"));
    on("check-limit",()=>jump("usage","P14-UI-05"));
    on("check-bill",()=>jump("usage","P14-UI-06"));
  }

  function globalRunLedger() {
    const tasks = state.tasks.filter(t => !isTaskRevoked(t.id));
    const version = t => t.objectVersion || getObject(t.objectId).swVersion;
    const filters = [
      ["status", "运行状态", t => displayRunStatus(t)],
      ["cleanup", "清理状态", t => t.cleanStatus],
      ["version", "对象版本", version]
    ];
    const active = state.runFilters ||= {};
    const controls = filters.map(([key,label,read]) => {
      const values = [...new Set(tasks.map(read).filter(Boolean))];
      if (!values.includes(active[key])) delete active[key];
      return select("runs-" + key, label, [["","全部"], ...values], active[key]);
    });
    const rows = tasks.filter(t => filters.every(([key,,read]) => !active[key] || read(t) === active[key]));
    return panel("平台运行记录", grid(...controls) + (rows.length ?
      `<div id="global-runs">${table("任务与版本|运行状态|清理状态|试评与试次|操作", rows.map(t => [
        esc(t.name) + "<br>" + esc(t.id + " · " + version(t)),
        badgeHtml(displayRunStatus(t), verdictTone(displayRunStatus(t))), esc(t.cleanStatus),
        `<details><summary>试评与试次（${t.attempts?.length || 0}）</summary>
          <p>${esc(t.trialReceipt?.inputSummary || (t.trialPassed ? "已有试评" : "尚无试评"))}</p>
          ${(t.attempts || []).map(a => `<p>${esc(a.id)} · ${esc(a.note)}</p>`).join("") ||
          (isOfflineImportMode(t) ? "外部已有记录，无平台试次" : "暂无试次记录")}</details>`,
        `<button class="text-btn" data-open-task="${esc(t.id)}" data-open-step="5">进入第⑤步</button>`
      ]))}</div>` : "<p>当前筛选没有匹配的任务。</p>"));
  }

  function repairSummary(im) {
    if (!im.records || !im.records.some(r => r.quarantined || r.repaired)) return "";
    const missing = im.records.filter(r => r.quarantined);
    const task = getTask(im.taskId);
    const editable = canImportFor(task) && currentMaterials(task, im) && !im.pending && !im.bad;
    return `<div class="usage" data-row-counts>有效 ${im.records.length - missing.length} · 隔离 ${missing.length} ·
      包内总数 ${im.records.length} · 去重 ${im.duplicates || 0} · 任务必测 ${(task.frozenSamplesManifest || importScope(task)).length}</div>
      ${missing.map(r => `<div>${esc(r.itemId)} 缺产物文件
        ${editable ? `<button class="text-btn" data-repair="${esc(im.id)}" data-item="${esc(r.itemId)}">原位补传</button>` : ""}</div>`).join("")}`;
  }
  function repairRecord(buttonEl) {
    const im = state.evidenceImports.find(x => x.id === buttonEl.dataset.repair);
    const row = im?.records?.find(x => x.itemId === buttonEl.dataset.item);
    const task = im && getTask(im.taskId);
    const allowed = () => row?.quarantined && !state.demoFlags.sourceLost && canImportFor(task) && currentMaterials(task, im) &&
      !im.pending && !im.bad && !task.supersededImportMap?.[im.id] && !task.consumedImportIds?.includes(im.id);
    if (!allowed()) return toast("当前行不可编辑，请刷新后核对权限和材料。");
    const fields = [["pkg","回传包",im.id],["flow","流水号",im.flowId],
      ["check","核验号",im.precheckId],["item","条目",row.itemId]];
    dialog("仅补传本条缺失产物", grid(...fields.map(([k,l,v]) => input("fix-"+k,l,v,"text",true))) +
      '<label class="field">补传文件（仅本地核验）<input id="fix-file" type="file" required></label>' +
      '<p>须与原清单的 SHA-256 完全一致。保留原条目与必测分母。</p>', "核验并合并", async () => {
        const matches = () => allowed() && fields.every(([k,,v]) => by("fix-"+k).value === v);
        if (!matches()) return warn("包、流水、核验号或条目不一致，仍保留隔离。");
        const control = by("fix-file");
        const file = control.files[0];
        if (!file?.size) return warn("请选择非空文件。");
        const digest = WalkthroughContracts.sha256(await file.arrayBuffer());
        if (!control.isConnected || control.files[0] !== file) return;
        if (!matches())
          return warn("包、流水、核验号或条目不一致，仍保留隔离。");
        if (digest !== row.output_sha256) return warn("文件摘要不符，仍保留隔离。");
        row.output_ref = "本地已核实文件 · " + digest;
        row.quarantined = false;
        row.repaired = true;
        im.verified = !im.records.some(r => r.quarantined);
        if (im.verified) invalidateChangedMaterial(task);
        im.status = im.verified ? materialStatus(task) : "仍有隔离行待补传";
        audit("原位补传 " + im.id + " · " + row.itemId, digest);
        done("条目已原位合并，必测分母不变。");
      });
  }

  function reusableMaterial(t) {
    const src = getTask(t.materialParent);
    if (!src || !canImportFor(src) || !canImportFor(t) || t.planStatus === "已冻结" ||
        !isOfflineImportMode(t) || hasVerifiedImportForTask(t) || t.materialGeneration) return null;
    const im = planMaterial(src);
    if (!im || src.supersededImportMap?.[im.id] || im.bad || im.attempt || im.attemptId || im.sourceSystem === "平台派单回传") return null;
    const comparable = {...t, revision:src.revision, name:src.name};
    return computeFullConfigDigest(comparable) === computeFullConfigDigest(src) ? im : null;
  }
  function reuseMaterial(t) {
    const src = reusableMaterial(t);
    if (!src || state.evidenceImports.some(im => im.taskId === t.id && im.pending))
      return toast("材料不可复用或已有核验待处理。");
    const copy = structuredClone(src);
    Object.assign(copy, {id:uid("IMP"), flowId:availableFlows(t).find(f => f.available).flow,
      key:uid("REUSE"), taskId:t.id, revision:t.revision, reusedFrom:src.id,
      verified:false, pending:true, preSeeded:false, scored:false, status:"复用材料 · 待独立核验", importedAt:clock()});
    bindMaterials(t, copy);
    state.evidenceImports.unshift(copy);
    openAcceptedImport(copy, "已生成本修订的独立核验。");
  }
  function renderRunsInner() {
    const subTabs = [
      { k: "global", label: "平台运行记录" },
      { k: "ledger", label: "离线结果包核验" },
      { k: "scorejobs", label: "自动评分作业" },
      { k: "cleanup", label: "环境清理状态" },
    ];
    if (!subTabs.some((s) => s.k === state.runsSub)) state.runsSub = "global";
    let body = "";
    if (state.runsSub === "global") {
      body = globalRunLedger();
    } else if (state.runsSub === "scorejobs") {
      body = window.AI_EVAL_EXT_MODULE.renderPage("P06-UI-04", extCtx());
    } else if (state.runsSub === "cleanup") {
      body = window.AI_EVAL_EXT_MODULE.renderPage("P04-UI-07", extCtx());
    } else {
      const visImports = state.evidenceImports.filter((im) => !isTaskRevoked(im.taskId));
      const visTasks = state.tasks.filter((t) => !isTaskRevoked(t.id));
      const canImport = visTasks.some(x=>x.tier!=="explore" && x.verdictRuleVersion!=="V1.3");
      body = `
        ${!canImport ? '<div class="alert alert-info">暂无可访问的正式任务，请联系平台管理员核对授权。</div>' : !visTasks.some(canImportFor) ? '<div class="alert alert-info">当前身份仅可查看离线结果包核验记录，上传与核验仅限任务评测负责人。</div>' : ""}
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">离线评测结果包核验 · 核验通过后方可评分（${visImports.length}）</h2>
              <div class="muted">支持已有结果包与线下人工操作录入产物的统一核验与单次采信；同名防重与错包归属严格拦截。点击右上角「+ 上传离线结果包」提交。</div>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>回传批次</th><th>关联任务与流程</th><th>来源系统、版本与解析映射</th><th>样本与大参考</th><th>摘要</th><th>核验与消费状态</th></tr></thead>
              <tbody>
                ${visImports.map((im) => {
                  const tk = getTask(im.taskId);
                  const disp = tk ? getImportPackageDisposition(tk, im) : null;
                  const canSupersede = Boolean(tk && im.verified && disp && disp.status === "PENDING_ADOPTION" && canImportFor(tk) && findUnconsumedVerifiedImportsForTask(tk).includes(im));
                  return `
                  <tr>
                    <td class="mono">${esc(im.id)}</td>
                    <td class="mono">${esc(im.taskId)}<div class="muted">${esc(im.flowId || "归属不明")}</div></td>
                    <td>${esc(im.sourceSystem)}<div class="muted mono">${esc(im.objectVersion)} · ${esc(im.schemaVersion || "版本缺失")} · ${esc(im.mappingVersion || "缺映射版本")}</div></td>
                    <td>${im.sampleCount} 条<div class="muted">${esc(im.largeRef)}</div>${repairSummary(im)}</td>
                    <td class="mono">${esc(im.digest)}</td>
                    <td${im.errorCode ? ` data-error-code="${esc(im.errorCode)}"` : ""}>
                      ${!im.flowId || !im.mappingVersion ? badgeHtml("拒收 · 缺少唯一归属或映射版本", "danger") :
                        disp?.status === "STALE" ? badgeHtml(disp.label, "warning") :
                        im.pending ? badgeHtml(im.status, "warning") + ` <button class="text-btn" data-verify-import="${esc(im.id)}" ${!canImportFor(tk)?'disabled title="仅当前绑定的评测负责人可核验回传包。"':""}>完成核验</button>` :
                        disp?.status === "PRECHECKED" ? badgeHtml(disp.label,"success") + ` <button class="text-btn" data-open-task="${esc(tk.id)}" data-open-step="3">去检查与试评</button>` :
                        badgeHtml(im.verified && canSupersede ? materialStatus(tk) : im.status, im.verified === false ? "danger" : "success") +
                        (im.verified && disp ? ` ${badgeHtml(disp.label, disp.status==="ADOPTED"?"success":"neutral")}` : "") +
                        (canSupersede ? (tk.selectedImportId===im.id ? " · 已进入评分" : ` ${button("进入评分", "score" + im.id)}`) : "") +
                        (canSupersede ? ` <button class="text-btn" data-supersede-import="${esc(im.id)}">作废弃用</button>` : "")}
                    </td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2 class="card-title">运行台账与失败回收</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>任务</th><th>运行状态</th><th>清理状态</th><th>质量结论</th><th>操作</th></tr></thead>
              <tbody>
                ${visTasks.map((t) => `
                  <tr>
                    <td><strong>${esc(t.name)}</strong><div class="muted mono">${esc(t.id)}</div></td>
                    <td>${badgeHtml(displayRunStatus(t.runStatus), verdictTone(displayRunStatus(t.runStatus)))}</td>
                    <td>${badgeHtml(t.cleanStatus, "neutral")}</td>
                    <td>${badgeHtml(t.verdict, verdictTone(t.verdict))}</td>
                    <td class="col-nowrap">
                      <button class="text-btn" data-open-task="${t.id}" data-open-step="6">查看报告</button>
                      ${t.samples.some((s) => s.currScore.includes("不通过")) ? `<button class="text-btn" data-recycle-from-run="${t.id}">回收失败到用例集</button>` : ""}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
    return `
      <div class="sub-pills">
        ${subTabs.map((s) => `<button class="sub-pill ${state.runsSub === s.k ? "active" : ""}" data-runs-sub="${s.k}">${esc(s.label)}</button>`).join("")}
      </div>
      ${body}
    `;
  }
  function renderAdminModule() {
    const role = getRoleObj();
    const tabs = [
      { k: "permissions", label: "权限与隔离" },
      { k: "usage", label: "预算与用量" },
      { k: "ops", label: "运行与审计" },
    ];
    const subPages = {
      permissions: [
        { k: "P13-UI-04", label: "任务绑定与迁移" },
        { k: "P13-UI-01", label: "账号与目录同步" },
        { k: "P13-UI-02", label: "权限包编辑与发布" },
        { k: "P13-UI-03", label: "适用规则与匹配测试" },
        { k: "P13-UI-05", label: "授权诊断" },
        { k: "P13-UI-06", label: "共享与撤权" },
      ],
      usage: [
        { k: "P14-UI-03", label: "用量明细与价格" },
        { k: "P14-UI-01", label: "预算总览" },
        { k: "P14-UI-02", label: "价格规则" },
        { k: "P14-UI-04", label: "预检与预留" },
        { k: "P14-UI-05", label: "到顶与阻塞" },
        { k: "P14-UI-06", label: "结算与对账" },
      ],
      ops: [
        { k: "P15-UI-06", label: "异常对账与节点网关" },
        { k: "P15-UI-01", label: "资源与接入总览" },
        { k: "P15-UI-02", label: "动作与运行状态" },
        { k: "P15-UI-04", label: "沙箱与租约" },
        { k: "P15-UI-05", label: "监控与告警" },
        { k: "P15-UI-07", label: "备份恢复演练" },
        ...(role.id === "admin" ? [{ k: "P15-EGRESS", label: "安全出口策略（SECURITY_ADMIN）" }] : []),
      ],
    };
    let curSub = (state.adminSub && state.adminSub[state.adminTab]) || subPages[state.adminTab][0].k;
    if (state.adminTab === "ops" && curSub === "P15-EGRESS" && role.id !== "admin") {
      curSub = "P15-UI-06";
      if (state.adminSub) state.adminSub.ops = "P15-UI-06";
      if (window.AI_EVAL_SELF_SERVICE) {
        window.AI_EVAL_SELF_SERVICE.setOpsForbiddenNotice("403 PERMISSION_DENIED：安全出口策略（SECURITY_ADMIN 专属）对当前角色已隐藏并回退至无敏视图。");
      }
    }
    let inner = "";
    if (state.adminTab === "permissions" && curSub === "P13-UI-04") {
      const migMsg = window.AI_EVAL_EXT_MODULE?.getState()?.p13MigPreview;
      const migratableTasks = state.tasks.filter(isTaskMigratable);
      const blockedMigTasks = state.tasks.filter((x) => !isTaskMigratable(x));
      const selMigTask = state.p13MigTargetTask && migratableTasks.some((x) => x.id === state.p13MigTargetTask)
        ? state.p13MigTargetTask
        : (migratableTasks[0]?.id || "");
      const selMigTaskObj = selMigTask ? getTask(selMigTask) : null;
      const selMigBind = selMigTaskObj ? (state.taskBindings.find((b) => b.taskId === selMigTaskObj.id) || null) : null;
      const liveMigFp = selMigTaskObj && selMigBind ? computeMigPreviewFingerprint(selMigTaskObj, selMigBind) : "";
      const pm = state.p13MigPreviewMeta;
      const previewMatchedTarget = Boolean(pm && pm.taskId === selMigTask && pm.toPack === state.p13MigTargetPack);
      const previewStale = Boolean(previewMatchedTarget && pm.fingerprint && pm.fingerprint !== liveMigFp);
      const previewValid = Boolean(previewMatchedTarget && !previewStale);
      const isAdminRole = role.id === "admin";
      const scopedBindings = state.taskBindings.map((b, idx) => ({ b, idx, tk: getTask(b.taskId) })).filter(({ b, tk }) => {
        if (isAdminRole) return true;
        return b.bizOwner === role.name || b.evalOwner === role.name || b.qaOwner === role.name || (tk && (ownsTask(tk, "evalOwner") || ownsTask(tk, "bizOwner")));
      });
      const hiddenBindingsCount = state.taskBindings.length - scopedBindings.length;
      inner = `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">任务权限绑定、人员变更与实时撤权</h2>
              <div class="muted">全档位纳管说明（UX-09 · 2A）：探索评测仅免双签冻结，仍纳入统一权限域隔离与任务绑定；非管理员仅展示本人参与或有权访问的任务行。</div>
            </div>
            ${isAdminRole
              ? `<button class="btn btn-primary btn-sm" id="btn-open-bind-new">+ 绑定／变更任务人员</button>`
              : `<button class="btn btn-primary btn-sm" id="btn-request-perm-change">申请权限变更／催办管理员</button>`}
          </div>
          ${!isAdminRole ? `
            <div class="alert alert-info" id="p13-nonadmin-readonly-banner">
              <div><strong>只读授权视图（防跨域暴露）：</strong>当前身份「${esc(role.name)}（${esc(role.title)}）」仅可查看本人参与或获授权的 ${scopedBindings.length} 项任务绑定${hiddenBindingsCount > 0 ? `（已按最小权限隐藏 ${hiddenBindingsCount} 项无关任务）` : ""}。如需调整绑定人员、开通访问或催办审批，请点击「申请权限变更／催办管理员」，系统将发送至当前${esc(roleTitleById("admin"))}（${esc(roleNameById("admin"))}）并记入审计。</div>
            </div>
          ` : ""}
          ${(() => {
            const visReqs = (state.permChangeRequests || []).filter((r) => isAdminRole || r.actorRoleId === role.id);
            return visReqs.length ? `
            <div class="alert alert-success" style="margin-bottom:10px;">
              <div><strong>近期权限变更／催办申请（${visReqs.length}）：</strong>${esc(visReqs[0].id)} · 申请人 ${esc(visReqs[0].actor)} · 目标 ${esc(visReqs[0].taskId)}（${esc(visReqs[0].reason)}）· 状态：${esc(visReqs[0].status)}</div>
            </div>
          ` : "";
          })()}
          ${isAdminRole ? `
            <div class="fieldset-box">
              <div class="fieldset-title">未冻结且未在途任务权限包迁移（已冻结及在途运行中任务 ${blockedMigTasks.length} 个禁止换包；须先预览差异再提交）</div>
              <div class="grid-3">
                <div class="form-field">
                  <label for="p13-mig-task">选择未冻结且未运行任务</label>
                  <select id="p13-mig-task">
                    ${migratableTasks.map((x) => `<option value="${esc(x.id)}" ${x.id === selMigTask ? "selected" : ""}>${esc(x.id)} · ${esc(x.planStatus)} · ${esc(displayRunStatus(x.runStatus))} · ${esc(x.name)}</option>`).join("")}
                    ${blockedMigTasks.map((x) => `<option value="${esc(x.id)}" disabled>${esc(x.id)}（${x.planStatus === "已冻结" ? "已冻结" : "在途运行中：" + esc(displayRunStatus(x.runStatus))} · 禁止迁移）</option>`).join("")}
                  </select>
                </div>
                <div class="form-field">
                  <label for="p13-mig-pack">目标已发布权限包</label>
                  <select id="p13-mig-pack">
                    <option value="PACK-ENT-STD v2.1" ${state.p13MigTargetPack === "PACK-ENT-STD v2.1" ? "selected" : ""}>PACK-ENT-STD v2.1（企业标准包）</option>
                    <option value="PACK-HIGH-SEC v1.0" ${state.p13MigTargetPack === "PACK-HIGH-SEC v1.0" ? "selected" : ""}>PACK-HIGH-SEC v1.0（高安全专项包）</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="p13-mig-reason">迁移原因（审计必填）</label>
                  <input type="text" id="p13-mig-reason" value="${esc(state.p13MigReason || "")}" placeholder="如：升级权限包版本以收紧盲测访问" />
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
                <button class="btn btn-secondary btn-sm" id="btn-p13-mig-preview" ${!selMigTask ? "disabled" : ""}>预览迁移影响差异（权限／节点／待办／确认）</button>
                <button class="btn btn-primary btn-sm" id="btn-p13-mig-apply" ${!previewValid ? 'disabled title="须先针对当前任务与目标包完成最新预览且状态未变化后方可提交"' : ""}>确认执行权限包迁移</button>
              </div>
              ${state.lastMigration ? `<p role="status">迁移已生效 · ${esc(state.lastMigration.tid)} → ${esc(state.lastMigration.toPack)}</p>` : ""}
              ${previewStale ? `<div class="alert alert-danger" style="margin-top:8px;margin-bottom:0;"><div><strong>迁移预览已过期（目标任务状态已变化）：</strong>自上次预览以来，任务 ${esc(selMigTask)} 的确认状态、方案或绑定已发生变更，原预览结果自动失效且禁止提交。请重新点击「预览迁移影响差异」后再执行迁移。</div></div>` : ""}
              ${previewValid && migMsg ? `<div class="alert alert-warning" style="margin-top:8px;margin-bottom:0;"><div>${migMsg}</div></div>` : ""}
            </div>
          ` : ""}
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>任务名称 / 编号 / 档位</th><th>权限包</th><th>业务／评测／质审</th><th>状态</th><th class="col-actions">操作</th></tr></thead>
              <tbody>
                ${scopedBindings.length ? scopedBindings.map(({ b, idx, tk }) => {
                  const tierBadge = !tk ? badgeHtml("历史任务", "neutral")
                    : tk.tier === "explore" ? badgeHtml("探索评测（免双签·纳入域隔离）", "info")
                    : tk.tier === "special" ? badgeHtml("专项验证", "warning")
                    : badgeHtml("正式评测", "primary");
                  return `
                  <tr>
                    <td>
                      <strong>${esc(tk ? tk.name : b.taskId)}</strong>
                      <div class="badge-group" style="margin-top:3px;"><span class="mono muted">${esc(b.taskId)}</span>${tierBadge}</div>
                    </td>
                    <td>${esc(b.pack)}</td>
                    <td>${esc(b.bizOwner)} / ${esc(b.evalOwner)} / ${esc(b.qaOwner)}</td>
                    <td class="col-nowrap">${badgeHtml(b.active ? "生效中" : "已撤权（即时阻断）", b.active ? "success" : "danger")}</td>
                    <td class="col-actions col-nowrap">
                      ${isAdminRole ? `
                        <button class="btn btn-secondary btn-sm" data-edit-bind="${idx}">变更人员</button>
                        <button class="btn btn-sm ${b.active ? "btn-danger-outline" : "btn-secondary"}" data-toggle-bind="${idx}">${b.active ? "立即撤权" : "恢复绑定"}</button>
                      ` : `<button type="button" class="text-btn" data-req-bind-task="${esc(b.taskId)}">申请变更 / 催办${esc(roleTitleById("admin"))}</button>`}
                    </td>
                  </tr>
                `;
                }).join("") : `<tr><td colspan="5"><div class="empty-state" data-empty-kind="no_permission" style="padding:16px;"><h4>当前身份暂无获授权可见的任务权限绑定</h4><p>与您无关的任务权限绑定已按最小权限原则隐藏；如需开通任务访问，请点击上方「申请权限变更／催办管理员」。</p></div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (state.adminTab === "usage" && curSub === "P14-UI-03") {
      const latestPrice=window.AI_EVAL_EXT_MODULE.getState().p14PriceRules.find(r=>r.registered);
      const allU = (state.usageRecords || []).filter((u) => !isTaskRevoked(u.taskId));
      const pricedTotal = allU.reduce((sum, u) => {
        const m = String(u.amount || "").match(/([\d.]+)/);
        return sum + (u.status === "已计价" && m ? Number(m[1]) : 0);
      }, 0);
      const unpricedCnt = allU.filter((u) => u.status !== "已计价" || String(u.amount).includes("未定价")).length;
      const taskSet = [...new Set(allU.map((u) => u.taskId).filter((tid) => /^TASK-/i.test(String(tid || ""))))];
      const catSet = [...new Set(allU.map((u) => u.cat).filter(Boolean))];
      const pf = state.p14UsageFilter || { cat: "ALL" };
      const effectiveTask = state.usageFilterTask;
      const filteredU = allU.filter((u) => {
        if (effectiveTask && u.taskId !== effectiveTask) return false;
        if (state.usageFilterStatus && u.status !== state.usageFilterStatus) return false;
        if (pf.cat && pf.cat !== "ALL" && u.cat !== pf.cat) return false;
        return true;
      });
      inner = `
        <div class="grid-3" style="margin-bottom:14px;">
          <div class="kpi-card"><div class="kpi-label">已计价总额</div><div class="kpi-value">¥ ${pricedTotal.toFixed(2)}</div><div class="kpi-sub">仅统计已定价快照费用</div></div>
          <div class="kpi-card"><div class="kpi-label">未定价项数 ${helpTip("当某项算力或模型尚无生效价格版本时，系统如实标「未定价」而绝不置零，防止把未知成本误报为 0 元")}</div><div class="kpi-value" style="color:${unpricedCnt ? "var(--warning)" : "var(--success)"};">${unpricedCnt} 项</div><div class="kpi-sub">未知价格绝不置零</div></div>
          <div class="kpi-card"><div class="kpi-label">统计任务数</div><div class="kpi-value">${taskSet.length}</div><div class="kpi-sub">历史快照价格版本不可篡改</div></div>
        </div>
        <div class="card">
          <div class="card-header">
            ${latestPrice?`<div class="muted">最新价格版本 ${esc(latestPrice.id)} · ${esc(latestPrice.item)} · ${esc(latestPrice.price)}（历史用量保留原价）</div>`:""}
            <h2 class="card-title">资源用量与价格版本台账（${filteredU.length} / ${allU.length}）</h2>
            <div class="tools" style="margin:0;">
              <select id="p14-usage-cat" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;">
                <option value="ALL" ${pf.cat === "ALL" ? "selected" : ""}>全部分类</option>
                ${catSet.map((c) => `<option value="${esc(c)}" ${pf.cat === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
              </select>
              <select id="usage-filter-task" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;">
                <option value="">全部任务</option>
                ${taskSet.map((tid) => `<option value="${esc(tid)}" ${effectiveTask === tid ? "selected" : ""}>${esc(tid)}</option>`).join("")}
              </select>
              <select id="usage-filter-status" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;">
                <option value="">全部状态</option>
                <option value="已计价" ${state.usageFilterStatus === "已计价" ? "selected" : ""}>已计价</option>
                <option value="未定价" ${state.usageFilterStatus === "未定价" ? "selected" : ""}>未定价</option>
              </select>
              ${role.id === "admin" ? `<button type="button" class="btn btn-primary btn-sm" id="btn-reg-price-ver">+ 登记新价格版本</button>` : ""}
            </div>
          </div>
          ${filteredU.length === 0 ? `
            <div class="empty-state">
              <h4>当前筛选条件下无匹配用量记录</h4>
              <p>可调整资源分类、任务编号或计价状态筛选条件，或一键重置恢复全部 ${allU.length} 条记录。</p>
              <button type="button" class="btn btn-secondary btn-sm" id="p14-usage-empty-reset">重置筛选</button>
            </div>
          ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>记录号</th><th>任务</th><th>分类</th><th>资源项</th><th>用量</th><th>价格版本</th><th>金额</th><th>状态</th></tr></thead>
              <tbody>
                ${filteredU.map((u) => `
                  <tr>
                    <td class="mono">${esc(u.id)}</td>
                    <td class="mono">${esc(u.taskId)}</td>
                    <td>${badgeHtml(u.cat || "综合", "neutral")}</td>
                    <td>${esc(u.item)}</td>
                    <td>${esc(u.qty)}</td>
                    <td class="mono">${esc(u.priceVer)}</td>
                    <td><strong>${esc(u.amount)}</strong></td>
                    <td>${badgeHtml(u.status, u.status === "已计价" ? "success" : "warning")}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>`}
        </div>
      `;
    } else if (state.adminTab === "ops" && curSub === "P15-UI-06") {
      const actors = [...new Set(state.auditLogs.map((a) => a.actor))];
      const filteredAudit = state.auditLogs.filter((a) => {
        if (state.auditFilterActor && a.actor !== state.auditFilterActor) return false;
        if (state.auditFilterOutcome === "阻断" && !(a.outcome.includes("阻断") || a.outcome.includes("拦截") || a.outcome.includes("拒绝"))) return false;
        if (state.auditFilterOutcome === "成功" && (a.outcome.includes("阻断") || a.outcome.includes("拦截") || a.outcome.includes("拒绝"))) return false;
        return true;
      });
      inner = `
        <div class="grid-2">
          <div class="card">
            <div class="card-header"><h2 class="card-title">异常对账台（未决外部动作人工核清）</h2></div>
            <div class="table-wrap">
              <table class="data-table" style="min-width:440px;">
                <thead><tr><th>运行号</th><th>待核实动作</th><th>状态</th><th>操作</th></tr></thead>
                <tbody>
                  ${state.opsReconcile.map((r, idx) => `
                    <tr>
                      <td class="mono">${esc(r.runId)}</td>
                      <td><strong>${esc(r.action)}</strong><div class="muted">${esc(r.note)}</div></td>
                      <td>${badgeHtml(r.state, r.state === "已核清" ? "success" : "warning")}</td>
                      <td>${r.state === "待人工核实" ? `<button class="btn btn-primary btn-sm" data-resolve-rec="${idx}">登记核清</button>` : `<span class="muted">已处理</span>`}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2 class="card-title" data-fr="FR-P15-03">受控环境清理与隔离（含占用状态）</h2></div>
            <div class="table-wrap">
              <table class="data-table" style="min-width:440px;">
                <thead><tr><th>环境</th><th>占用状态</th><th>清理状态</th><th>操作</th></tr></thead>
                <tbody>
                  ${state.opsLeases.map((l, idx) => `
                    <tr>
                      <td><strong>${esc(l.name)}</strong></td>
                      <td>${esc(l.owner)}</td>
                      <td>${badgeHtml(l.cleanStatus, l.isolated ? "danger" : "success")}</td>
                      <td>${l.isolated ? (role.id === "admin" ? `<button class="btn btn-primary btn-sm" data-release-lease="${idx}">核验初态并释放</button>` : `<span class="muted">需张工释放</span>`) : `${button("隔离", "isolate" + idx, roleIs("admin") ? "" : "需运维职责")}`}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div class="grid-2">
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title" data-fr="FR-P15-03">已纳管执行节点 / 台架池（${state.managedNodes.length}）</h2>
                <div class="muted">由平台运维统一纳管，供「资产与对象 → 环境与台架」登记环境规格时直接对接选择。</div>
              </div>
            </div>
            ${table("节点与类型|内网地址与复位能力|状态与操作", state.managedNodes.map((n, ni) => [
              `<strong>${esc(n.name)}</strong><div class="badge-group" style="margin-top:3px;">${badgeHtml(n.type, "info")}<span class="muted mono">${esc(n.id)}</span></div>`,
              `<div class="mono">${esc(n.addr)}</div><div class="muted">${esc(n.capacity)} · ${esc(n.resetCap)}</div>`,
              `<div class="tools" style="margin:0;">${badgeHtml(n.status, n.status.includes("在线") ? "success" : "neutral")}<button type="button" class="btn btn-secondary btn-sm" data-probe-node="${ni}">连通自检</button></div>`
            ]))}
          </div>
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title" data-fr="FR-P12-03">外部通知通道配置（飞书机器人 / 院内消息网关）</h2>
                <div class="muted">纯内网走院内统一消息网关；严禁在飞书卡片携带数据/用例/参考/打分明细，且不提供飞书端直接签字入口。</div>
              </div>
              <button type="button" class="btn btn-workflow-save btn-sm" id="btn-test-lark-gw">测试网关连通</button>
            </div>
            <div class="switch-row" style="margin-bottom:8px;">
              <div><label for="chk-lark-enabled">启用跨角色节点飞书提醒</label><div class="muted">网关不可达时自动静默降级为站内通知，绝不阻塞主流程</div></div>
              <input type="checkbox" id="chk-lark-enabled" ${state.larkConfig.enabled ? "checked" : ""} />
            </div>
            <div class="fieldset-box" style="margin-bottom:0;font-size:12.5px;">
              <div><strong>院内消息网关：</strong><span class="mono">${esc(state.larkConfig.gateway)}</span></div>
              <div style="margin-top:4px;"><strong>脱敏安全红线：</strong>${esc(state.larkConfig.maskLevel)}</div>
              <div style="margin-top:4px;"><strong>频控冷却：</strong>单节点 ${state.larkConfig.cooldownSec} 秒防刷屏 · <strong>最近检测：</strong>${esc(state.larkConfig.lastCheck)}</div>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h2 class="card-title" data-fr="FR-P15-01/02">只追加审计日志与内网外发阻断（${filteredAudit.length}）</h2>
            <div class="tools" style="margin:0;">
              <select id="audit-filter-actor" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;">
                <option value="">全部主体</option>
                ${actors.map((ac) => `<option value="${esc(ac)}" ${state.auditFilterActor === ac ? "selected" : ""}>${esc(ac)}</option>`).join("")}
              </select>
              <select id="audit-filter-outcome" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;">
                <option value="">全部结果</option>
                <option value="成功" ${state.auditFilterOutcome === "成功" ? "selected" : ""}>正常／成功</option>
                <option value="阻断" ${state.auditFilterOutcome === "阻断" ? "selected" : ""}>阻断／拦截</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>时间</th><th>主体</th><th>动作</th><th>结果</th></tr></thead>
              <tbody>${filteredAudit.map((a) => `<tr data-audit-record="${esc(a.action+" "+a.outcome)}"><td class="mono">${esc(a.time)}</td><td>${esc(a.actor)}</td><td>${esc(auditLabel(a.action))}</td><td>${badgeHtml(auditLabel(a.outcome), a.outcome.includes("阻断") || a.outcome.includes("拦截") ? "danger" : "success")}</td></tr>`).join("")}</tbody>
            </table>
          </div>
        </div>
      `;
    } else if (state.adminTab === "ops" && curSub === "P15-EGRESS" && window.AI_EVAL_SELF_SERVICE) {
      inner = window.AI_EVAL_SELF_SERVICE.renderAdminEgressTab(selfServiceHost());
    } else {
      inner = window.AI_EVAL_EXT_MODULE.renderPage(curSub, extCtx());
    }
    const opsNotice = state.adminTab === "ops" && window.AI_EVAL_SELF_SERVICE ? window.AI_EVAL_SELF_SERVICE.getOpsForbiddenNotice() : "";
    const curAdminLabel = tabs.find((t) => t.k === state.adminTab)?.label || "权限与隔离";
    return `
      <div class="page-header" data-admin-tab="${esc(state.adminTab)}">
        <div>
          <div class="breadcrumb">平台管理 / ${esc(curAdminLabel)}</div>
          <h1 class="page-title">${esc(curAdminLabel)}</h1>
        </div>
      </div>
      <div class="sub-pills">${subPages[state.adminTab].map((p) => `<button class="sub-pill ${curSub === p.k ? "active" : ""}" data-admin-sub="${p.k}">${esc(p.label)}</button>`).join("")}</div>
      ${opsNotice ? `<div class="alert alert-danger" id="v14-ops-egress-403" style="margin-bottom:10px;"><div><strong>${esc(opsNotice)}</strong></div></div>` : ""}
      ${inner}
    `;
  }
  function renderRoadmap() {
    const items58 = window.AI_EVAL_ROADMAP || [];
    const all89 = window.AI_EVAL_ALL_89 || [];
    const showAll89 = state.roadmapScope === "all89";
    const source = showAll89 ? all89 : items58;
    const moduleNames = new Map(items58.map((i) => [i.mod, i.modName]));
    all89.forEach((i) => { if (!moduleNames.has(i.mod)) moduleNames.set(i.mod, i.modName || i.mod); });
    const mods = ["ALL", ...Array.from(new Set(source.map((i) => i.mod))).sort()];
    const filtered = source.filter((it) => {
      if (state.roadmapFilterMod !== "ALL" && it.mod !== state.roadmapFilterMod) return false;
      if (!showAll89 && state.roadmapFilterStatus !== "ALL" && it.status !== state.roadmapFilterStatus) return false;
      return true;
    });
    const b1DoneCount = items58.filter((i) => i.status === "completed").length;
    const wireCount = all89.filter((i) => String(i.status || "").includes("待下游") || String(i.status || "").includes("线框")).length;
    const core31 = all89.filter((x) => !items58.some((r) => r.ref === x.ref));
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">全平台 89 页高保真总览</div>
          <h1 class="page-title">完整平台 89 页高保真索引与一键直达（线框页：${wireCount} / 89）</h1>
          <p class="page-desc">全平台 89 页均已实现高保真可交互页面（<strong>89 / 89 高保真 · 0 线框</strong>）：含核心工作台 31 页与原规划清单 58 页（早期已补齐 ${b1DoneCount} 页 + 全量扩展补齐 ${items58.length - b1DoneCount} 页）。点击任意行直达对应高保真交互页。</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary btn-sm" id="btn-rm-toggle-scope">${showAll89 ? "切换：扩展补齐清单（58 页）" : "查看全部 89 页完整索引（89 页）"}</button>
        </div>
      </div>
      <div class="grid-4" style="margin-bottom:14px;">
        <div class="kpi-card"><div class="kpi-label">全平台总页面</div><div class="kpi-value">${all89.length}</div><div class="kpi-sub">覆盖全部功能模块</div></div>
        <div class="kpi-card"><div class="kpi-label">已实现高保真页</div><div class="kpi-value" style="color:var(--success);">${all89.length - wireCount} / 89</div><div class="kpi-sub">每页均绑定真实交互入口</div></div>
        <div class="kpi-card"><div class="kpi-label">剩余线框页</div><div class="kpi-value" style="color:var(--success);">${wireCount}</div><div class="kpi-sub">全平台零线框达成</div></div>
        <div class="kpi-card"><div class="kpi-label">当前视图筛选</div><div class="kpi-value" style="font-size:16px;color:var(--primary);">${filtered.length} / ${source.length}</div><div class="kpi-sub">${showAll89 ? "全部 89 页视图" : "58 页扩展补齐核销清单"}</div></div>
      </div>
      ${!showAll89 ? `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-header"><h2 class="card-title">核心工作台直达入口（${core31.length} 页 · 均已高保真实现）</h2><span class="muted">点击任意卡片直达对应交互页</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${core31.map((p) => `<button type="button" class="btn btn-secondary btn-sm" data-rm-open="${esc(p.ref)}">${esc(String(p.title || "").replace(/（[A-Z0-9–-]+）|\([A-Z0-9–-]+\)/g, ""))}</button>`).join("")}
        </div>
      </div>` : ""}
      <div class="card">
        <div style="display:flex;gap:12px;margin-bottom:12px;flex-wrap:wrap;">
          <select id="rm-mod" style="padding:6px 10px;border:1px solid var(--border-strong);border-radius:6px;">
            ${mods.map((m) => `<option value="${m}" ${state.roadmapFilterMod === m ? "selected" : ""}>${m === "ALL" ? "全部模块（" + source.length + "）" : esc(moduleNames.get(m) || m)}</option>`).join("")}
          </select>
          ${showAll89 ? "" : `<select id="rm-status" style="padding:6px 10px;border:1px solid var(--border-strong);border-radius:6px;">
            <option value="ALL" ${state.roadmapFilterStatus === "ALL" ? "selected" : ""}>全部状态（${items58.length}）</option>
            <option value="completed" ${state.roadmapFilterStatus === "completed" ? "selected" : ""}>首期已高保真（${b1DoneCount}）</option>
            <option value="pending" ${state.roadmapFilterStatus === "pending" ? "selected" : ""}>扩展已补齐（${items58.length - b1DoneCount}）</option>
          </select>`}
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>工作域</th><th>入口</th><th>页面名称</th><th>核心业务动作</th><th>门槛日期</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              ${filtered.map((p) => `<tr>
                <td class="mono">${esc(p.domain || p.modName || p.mod)}</td>
                <td><strong>${esc(p.entry || p.modName || p.mod)}</strong></td>
                <td><strong>${esc(p.title)}</strong><div class="muted">${esc(p.info || "")}</div></td>
                <td>${esc(p.primaryAction || "进入高保真工作台")}</td>
                <td class="col-nowrap">${esc(p.gateDate || "已交付")}</td>
                <td class="col-nowrap">${badgeHtml("高保真已实现", "success")}</td>
                <td class="col-actions col-nowrap">${p.route ? `<button class="btn btn-secondary btn-sm" data-rm-open="${esc(p.ref)}">进入高保真页 →</button>` : `<span class="muted">—</span>`}</td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
  // ================= MODALS =================
  let modalOpener;
  function openModal(html) {
    if (by("modal-root").classList.contains("hidden")) modalOpener = document.activeElement;
    by("modal-card").onkeydown = event => {
      if (event.key === "Escape") { event.preventDefault(); closeModal(); return; }
      if (event.key !== "Tab") return;
      const controls = all("button,input,textarea,select,summary,a[href],[tabindex]", by("modal-card"))
        .filter(el => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (first && (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.getElementById("modal-card").innerHTML = html;
    document.getElementById("modal-root").classList.remove("hidden");
  }
  function closeModal(keepTarget = false) {
    by("modal-root").classList.add("hidden");
    by("modal-card").replaceChildren();
    modalOpener?.focus({preventScroll:true});
    modalOpener = null;
    if (!keepTarget && state.activeAssetDetail && !(state.activeAssetDetail.cat === "cases" && state.activeAssetDetail.sub === "casesets")) {
      state.activeAssetDetail = null;
      syncHashFromState(true);
    }
  }
  // FIX GAP 2: New Independent Human Eval Batch + Blind Scoring / Independent Arbitration Modals
  function openNewHumanBatchModal() {
    const visibleTasks = state.tasks.filter(t => !isTaskRevoked(t.id));
    openModal(`
      <div class="modal-header"><h3>新建独立专家评审批次（无需自动评分作业）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="muted" style="margin-bottom:10px;">盲评仅隐匿被测对象身份/版本与同侪意见，列表保留批次名称以便查找；独立批次不强绑演示任务，不会受其他任务撤权影响。</div>
      <div class="form-grid">
        <div class="form-field"><label for="hb-title">${reqLabel("批次名称",true)}</label><input type="text" id="hb-title" aria-required="true" value="知行对标报告独立双盲专家评审" placeholder="例如：知行对标报告独立双盲专家评审" /></div>
        <div class="form-field">
          <label for="hb-mode">${reqLabel("评测协议档位",true)}</label>
          <select id="hb-mode" aria-required="true">
            <option value="正式双盲＋独立仲裁＋质审锁定">正式双盲＋独立仲裁＋质审锁定</option>
            <option value="探索单人快评（非正式）">探索单人快评（非正式）</option>
          </select>
        </div>
        <div class="form-field">
          <label for="hb-source">材料来源（支持纯人工／离线结果包，不强求来源运行）</label>
          <select id="hb-source">
            <option value="外部已有记录材料（无需来源运行）">外部已有记录材料（无需来源运行）</option>
            <option value="人工执行采集材料">人工执行采集材料</option>
          </select>
        </div>
        <div class="form-field">
          <label for="hb-task">关联评测任务（选填，默认独立批次）</label>
          <select id="hb-task">
            <option value="">不关联评测任务（独立批次，默认）</option>
            ${visibleTasks.map(t => `<option value="${esc(t.id)}">${esc(t.id)} · ${esc(t.name)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="form-grid">
        <div class="form-field">
          <label for="hb-material-pick">待评材料选择（已有样本或下方本地上传）</label>
          <select id="hb-material-pick">
            <option value="对标策划原始素材包.rar｜要求：输出竞品智能化配置对比 Markdown 报告">合成素材包：对标策划原始素材包.rar</option>
            <option value="合同副本.pdf｜要求：核对第 4 页补充协议违约金上限">合成材料：合同副本.pdf（第 4 页）</option>
            <option value="季度汇总.pptx｜要求：核对第二页环比计算与图表">合成材料：季度汇总.pptx（第 2 页）</option>
          </select>
        </div>
        <div class="form-field">
          <label for="hb-material-file">上传本地待评材料（选填，仅内存合成演示）</label>
          <input type="file" id="hb-material-file" />
        </div>
      </div>
      <div id="review-warning" class="reason" role="alert"></div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-save">创建独立人工批次</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = () => {
      const title = document.getElementById("hb-title").value.trim();
      if (!title) return fieldErr("hb-title", "请填写批次名称（必填），盲评列表将展示批次名称以便识别");
      clearFieldErr("hb-title");
      const pickedFile = document.getElementById("hb-material-file")?.files?.[0];
      const matText = pickedFile ? `本地上传材料：${pickedFile.name}（${Math.max(1, Math.round(pickedFile.size/1024))} KB）` : document.getElementById("hb-material-pick").value;
      const linkedTask = document.getElementById("hb-task").value || null;
      state.humanBatches.forEach(x => { x.isNew = false; });
      state.humanBatches.unshift({
        id: `HB-2026-${String(state.humanBatches.length + 1).padStart(3, "0")}`, batchKey: nextHumanBatchKey(), round: 1, historyRounds: [],
        taskId: linkedTask, anon: state.humanBatches.length + 1, ratings: {}, isNew: true,
        caseCode: "MANUAL-IND-01",
        batchKind: "independent",
        title,
        mode: document.getElementById("hb-mode").value,
        sourceType: document.getElementById("hb-source").value,
        assignedRater1Id: "reviewer",
        assignedRater2Id: "reviewer2",
        sampleInput: matText,
        sampleOutput: "已生成待评产物（含结构矩阵与来源标注，匿名盲评隔离）。",
        sampleEvidence: "材料指纹已校验；原文参照已独立封存供专家核对。",
        rater1Id: null, rater1Verdict: null, rater1: "待一评（指派：陈工）",
        rater2Id: null, rater2Verdict: null, rater2: "待二评（指派：李工）",
        arbiterId: null, arbiterName: null, arbiterVerdict: null, needArbitration: false,
        spotCheckStatus: "待抽检",
        state: "盲评中（待一评）", lockedBy: null,
      });
      closeModal(); render();
      toast(`已创建独立人工批次「${title}」（已置顶高亮，未创建任何自动评分作业）。`);
    };
  }
  // V-03 FIX: Strict blind rater identity check + separate Rater 1 / Rater 2 / QA-only Arbitration + show evaluated material!
  // N-01 & N-05 FIX: New Suite Modal with Multi-Select CaseSets + R11 Cross-Object Block + Saves as DRAFT (NEVER fabricates bizApprovedBy!)
  function openNewSuiteModal() {
    const pubCaseSets = state.caseSets.filter((c) => c.status === "已发布");
    openModal(`
      <div class="modal-header"><h3>新建评测套件草稿（支持多选用例集 · 跨对象禁发）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-info"><div>新建套件仅生成草稿（未发布不可被任务选用），须经「套件试评 → 林工技术确认 → 赵经理本人业务签认」后方可正式发布。</div></div>
      <div class="form-grid">
        <div class="form-field"><label for="ns-name">${reqLabel("套件名称",true)}</label><input type="text" id="ns-name" value="OfficeAgent 专项回归套件" aria-required="true" /></div>
        <div class="form-field">
          <label for="ns-obj">${reqLabel("被测对象",true)}</label>
          <select id="ns-obj" aria-required="true">
            ${getVisibleObjects().map((o) => `<option value="${o.id}">${esc(o.name)}（${esc(frontLabelOf(o))}）</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="ns-ds">${reqLabel("引用已发布数据集",true)}</label>
          <select id="ns-ds" aria-required="true">
            ${state.datasets.map(d => datasetOption(d)).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="ns-rule">${reqLabel("业务验收标准（待赵经理本人签认）",true)}</label>
          <input type="text" id="ns-rule" value="准确率严格 >70%，致命/严重缺陷=0，一般关闭率≥95%" aria-required="true" />
        </div>
      </div>
      <div class="form-field">
        <label>${reqLabel("引用已发布用例集（支持兼容用例集多选）",true)}</label>
        <div style="display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface-subtle);">
          ${pubCaseSets.map((c, i) => `
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;">
              <input type="checkbox" data-ns-cs="${c.id}" ${retired(c) ? "disabled" : c === pubCaseSets.find(selectable) ? "checked" : ""} />
              <span><strong>${esc(c.name)} ${esc(c.version)}${availabilityLabel(c)}</strong>（${esc(frontLabelOf(c))} · ${c.members.length} 条）</span>
            </label>
          `).join("")}
        </div>
      </div>
      <div id="ns-check-box"></div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="m-cancel">取消</button>
        <button class="btn btn-primary" id="m-ns-save">保存为待双人确认草稿</button>
      </div>
    `);
    const selObj = document.getElementById("ns-obj");
    const selDs = document.getElementById("ns-ds");
    const csChecks = Array.from(document.querySelectorAll("[data-ns-cs]"));
    const checkBox = document.getElementById("ns-check-box");
    const saveBtn = document.getElementById("m-ns-save");
    function getCheckedCsIds() {
      return csChecks.filter((cb) => cb.checked).map((cb) => cb.dataset.nsCs);
    }
    function validateCrossObj() {
      const obj = getObject(selObj.value);
      const ds = getDataset(selDs.value);
      const csIds = getCheckedCsIds();
      const badCs = csIds.map((id) => getCaseSet(id)).find((c) => c && !assetCompatibleWithObject(c, obj));
      if (!selectable(ds) || csIds.some(id => !selectable(getCaseSet(id))) || !state.metrics.some(m => selectable(m) && m.category === obj.category)) {
        checkBox.textContent = "数据集、用例集或指标不可用，请选择可引用版本。";
        saveBtn.disabled = true;
      } else if (!csIds.length) {
        checkBox.innerHTML = `<div class="alert alert-warning"><div>请至少选择 1 个兼容的已发布用例集。</div></div>`;
        saveBtn.disabled = true;
      } else if ((ds && !assetCompatibleWithObject(ds, obj)) || badCs) {
        checkBox.innerHTML = `<div class="alert alert-danger"><div><strong>跨被测对象／类型不兼容禁止发布（422）：</strong>套件被测对象为「${esc(obj.name)}（${esc(frontLabelOf(obj))}）」，所选数据集（${esc(frontLabelOf(ds))}）或用例集（${esc(badCs?.name || "")}）不兼容，禁止保存/发布！</div></div>`;
        saveBtn.disabled = true;
      } else {
        checkBox.innerHTML = `<div class="alert alert-success"><div><strong>依赖检查通过：</strong>已选 ${csIds.length} 个兼容的已发布用例集，保存后将进入「待双人确认」草稿，须试评并经林工与赵经理本人双签后方可发布。</div></div>`;
        saveBtn.disabled = false;
      }
    }
    selObj.onchange = validateCrossObj;
    selDs.onchange = validateCrossObj;
    csChecks.forEach((cb) => { cb.onchange = validateCrossObj; });
    validateCrossObj();
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    saveBtn.onclick = () => {
      if (saveBtn.disabled) return;
      const nameVal = document.getElementById("ns-name").value.trim();
      const ruleVal = document.getElementById("ns-rule").value.trim();
      if (!nameVal) { fieldErr("ns-name", "请填写套件名称"); return; }
      fieldErr("ns-name", "");
      if (!ruleVal) { fieldErr("ns-rule", "请填写业务验收标准"); return; }
      fieldErr("ns-rule", "");
      const obj = getObject(selObj.value);
      const csIds = getCheckedCsIds();
      const id = `ST-CUSTOM-${state.suites.length + 1}`;
      state.suites.unshift({
        id,
        name: nameVal,
        version: "v1.0",
        category: obj.category,
        objectId: obj.id,
        datasetId: selDs.value,
        caseSetId: csIds[0],
        caseSetIds: csIds,
        metricIds: state.metrics.filter((m) => m.category === obj.category && selectable(m)).slice(0, 3).map((m) => m.id),
        acceptanceRule: ruleVal,
        trialPassed: false,
        techConfirmedBy: null,
        bizConfirmedBy: null,
        bizApprovedBy: null,
        bizApprovedAt: null,
        status: "草稿",
      });
      closeModal(); render();
      toast("新套件已保存为「待双人确认」草稿（任务尚不可引用，请完成试评与林工/赵经理本人双签）！");
    };
  }
  // N-01 FIX: Suite Trial + Real Dual Sign-off Publish Modal (Zero Fabricated Approvals!)
  function openSuiteConfirmModal(suiteId) {
    const s = getSuite(suiteId);
    if (!s) return;
    const role = getRoleObj();
    const canTech = role.id === "eval_owner";
    const canBiz = role.id === "biz_owner";
    openModal(`
      <div class="modal-header"><h3>套件试评与双人确认发布· ${esc(s.name)}</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-info"><div>必须依次完成：① 套件预检试评；② 评测负责人（林工）技术确认；③ 业务负责人（赵经理）本人业务签认。<strong>严禁代签或自动填充业务签认。</strong></div></div>
      <div class="switch-row" style="margin-bottom:8px;">
        <div><label>1. 套件预检试评</label><div class="muted">${s.trialPassed ? "已通过试评校验" : "尚未运行试评（未试评禁止发布）"}</div></div>
        ${s.trialPassed ? badgeHtml("试评通过", "success") : `<button class="btn btn-secondary btn-sm" id="m-st-trial">运行套件试评</button>`}
      </div>
      <div class="switch-row" style="margin-bottom:8px;">
        <div><label>2. 技术与依赖确认（评测负责人）</label><div class="muted">${s.techConfirmedBy ? "已由 " + esc(s.techConfirmedBy) + " 本人确认" : "待林工本人确认"}</div></div>
        ${s.techConfirmedBy ? badgeHtml(esc(signatures.eval_owner?.actor || c.techConfirmedBy || "林工")+"已确认", "success") : (canTech ? `<button class="btn btn-primary btn-sm" id="m-st-tech">以林工身份确认</button>` : badgeHtml("仅林工可确认", "neutral"))}
      </div>
      <div class="switch-row" style="margin-bottom:8px;">
        <div><label>3. 业务验收标准签认（业务负责人）</label><div class="muted">${s.bizConfirmedBy ? "已由 " + esc(s.bizApprovedBy) + " 本人签认（" + esc(s.bizApprovedAt) + "）" : "待赵经理本人签认（林工不可代签）"}</div></div>
        <div class="tools" style="margin:0;">
          ${s.bizConfirmedBy ? badgeHtml("赵经理已签认", "success") : (canBiz ? `<button class="btn btn-primary btn-sm" id="m-st-biz">以赵经理身份本人签认</button>` : badgeHtml("待赵经理本人签认", "warning") + larkNudgeBtn("suite-biz-"+s.id,"赵经理",`${s.id} 套件业务标准签认`,"内部"))}
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="m-cancel">关闭</button>
        <button class="btn btn-primary" id="m-st-pub" ${(!s.trialPassed || !s.techConfirmedBy || !s.bizConfirmedBy) ? "disabled" : ""}>正式发布套件（发布后可供任务复用）</button>
      </div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    const bt = document.getElementById("m-st-trial");
    if (bt) bt.onclick = () => {
      const sObj = getObject(s.objectId);
      if (!suiteCompatibleWithObject(s, sObj)) return toast("套件所引数据集或用例集与目标被测对象不兼容，禁止试评");
      s.trialPassed = true; openSuiteConfirmModal(suiteId); toast("套件预检试评通过！");
    };
    const btech = document.getElementById("m-st-tech");
    if (btech) btech.onclick = () => { s.techConfirmedBy = role.name; openSuiteConfirmModal(suiteId); toast("已记录林工技术确认！"); };
    const bbiz = document.getElementById("m-st-biz");
    if (bbiz) bbiz.onclick = () => {
      s.bizConfirmedBy = role.name; s.bizApprovedBy = role.name; s.bizApprovedAt = "2026-12-13（本人实时签认）";
      openSuiteConfirmModal(suiteId); toast("已记录赵经理本人业务签认！");
    };
    const bpub = document.getElementById("m-st-pub");
    if (bpub) bpub.onclick = () => {
      if (!canBind(s) || !s.trialPassed || !s.techConfirmedBy || !s.bizConfirmedBy || !suiteCompatibleWithObject(s, getObject(s.objectId))) return;
      s.status = "已发布";
      state.auditLogs.unshift({ time: "刚刚", actor: role.name, action: `正式发布套件 ${s.id}（技术:${s.techConfirmedBy} / 业务:${s.bizApprovedBy}）`, outcome: "成功" });
      closeModal(); render(); toast(`套件「${s.name}」已正式发布，现可在新建任务中复用！`);
    };
  }
  function openNewMetricModal() {
    openModal(`
      <div class="modal-header"><h3>新建指标／检查包（须独立审核后发布）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-grid">
        <div class="form-field"><label for="nm-name">${reqLabel("指标名称",true)}</label><input type="text" id="nm-name" aria-required="true" placeholder="例如：DOCX↔PDF 跨格式条款对齐准确率" /></div>
        <div class="form-field">
          <label for="nm-cat">${reqLabel("适用领域",true)}</label>
          <select id="nm-cat" aria-required="true"><option value="office">OFFICE（办公 Agent）</option><option value="rag">RAG（企业问答）</option><option value="car">CAR（车载座舱）</option></select>
        </div>
        <div class="form-field">
          <label for="nm-level">${reqLabel("门槛级别",true)}</label>
          <select id="nm-level" aria-required="true"><option value="必测门槛">必测门槛</option><option value="强制 BLOCK 红线">强制 BLOCK 红线</option></select>
        </div>
        <div class="form-field"><label for="nm-scorer">${reqLabel("默认权威评分实现",true)}</label><input type="text" id="nm-scorer" aria-required="true" value="内网大模型事实与引用裁判 v2.0（定位失败转人工）" /></div>
      </div>
      <div class="form-field"><label for="nm-desc">${reqLabel("计算公式、分母与缺失处理说明",true)}</label><input type="text" id="nm-desc" aria-required="true" value="分母=冻结有效样本数；跨格式定位失败标待核查并自动转人工，不猜测给分" /></div>
      <div id="review-warning" class="reason" role="alert"></div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-nm-save">保存并提交独立审核</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-nm-save").onclick = () => {
      const name = document.getElementById("nm-name").value.trim();
      if (!name) return fieldErr("nm-name", "请输入指标名称（必填）");
      if (!val("nm-scorer")) return fieldErr("nm-scorer", "请填写默认权威评分实现");
      if (!val("nm-desc")) return fieldErr("nm-desc", "请填写计算公式与缺失处理说明");
      state.metrics.unshift({
        id: `M-CUSTOM-${state.metrics.length + 1}`,
        name,
        category: document.getElementById("nm-cat").value,
        scorer: document.getElementById("nm-scorer").value.trim(),
        level: document.getElementById("nm-level").value,
        desc: document.getElementById("nm-desc").value.trim(),
        status: "待独立审核",
        createdBy: getRoleObj().name,
      });
      closeModal(); render(); toast(`指标「${name}」已保存为「待独立审核」（审核通过前任务不可选）！`);
    };
  }
  function openNewScorerModal() {
    openModal(`
      <div class="modal-header"><h3>新建评分器（独立审核／正式校准门禁）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-info"><div>说明：评分器只定义指标计算实现与输入/参考契约，<strong>通过阈值由门禁资产承载</strong>；确定性评分器新建后须经周经理独立审核发布，模型裁判须经 正式校准签发资格后方可用于正式评分。</div></div>
      <div class="form-grid">
        <div class="form-field"><label for="sc-name">${reqLabel("评分器名称",true)}</label><input type="text" id="sc-name" aria-required="true" placeholder="例如：Markdown 结构与链接检查包 v1.0" /></div>
        <div class="form-field">
          <label for="sc-type">${reqLabel("实现类型",true)}</label>
          <select id="sc-type" aria-required="true">
            <option value="确定性规则">确定性规则（须独立审核发布）</option>
            <option value="检查包">检查包（须独立审核发布）</option>
            <option value="模型裁判">模型裁判（须 200 题正式校准）</option>
          </select>
        </div>
        <div class="form-field"><label for="sc-impl">${reqLabel("实现引用标识",true)}</label><input type="text" id="sc-impl" aria-required="true" value="pkg://md-structure-checker-v1.0" /></div>
        <div class="form-field">
          <label for="sc-metric">${reqLabel("绑定指标版本",true)}</label>
          <select id="sc-metric" aria-required="true">
            ${state.metrics.map((m) => `<option value="${m.id}">${esc(m.id)} · ${esc(m.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field"><label for="sc-in">必需评测输入字段</label><input type="text" id="sc-in" value="产物文件引用、输入问题" /></div>
        <div class="form-field"><label for="sc-ref">必需独立参考字段（执行侧不可见）</label><input type="text" id="sc-ref" value="受控封存参考关键点" /></div>
      </div>
      <div id="review-warning" class="reason" role="alert"></div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-sc-save">保存并提交独立审核／校准</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-sc-save").onclick = () => {
      const name = document.getElementById("sc-name").value.trim();
      if (!name) return fieldErr("sc-name", "请输入评分器名称（必填）");
      if (!val("sc-impl")) return fieldErr("sc-impl", "请填写实现引用标识");
      const type = document.getElementById("sc-type").value;
      const id = `SCR-NEW-${state.scorers.length + 1}`;
      state.scorers.unshift({
        id, name, type, category: "office",
        metricIds: [document.getElementById("sc-metric").value],
        implRef: document.getElementById("sc-impl").value.trim(),
        inputContract: document.getElementById("sc-in").value.trim(),
        refContract: document.getElementById("sc-ref").value.trim(),
        calibSet: type === "模型裁判" ? "CALIB-GOLD-200（独立校准金标集）" : "不适用",
        qualStatus: type === "模型裁判" ? "待正式校准（不可用于正式评分）" : "待独立审核（不可用于正式评分）",
        status: type === "模型裁判" ? "草稿（待校准）" : "待独立审核",
        createdBy: getRoleObj().name,
      });
      if (type === "模型裁判") {
        state.calibrationJobs.unshift({
          id: `CAL-2026-00${state.calibrationJobs.length + 1}`,
          scorerId: id, scorerName: name,
          calibDataset: "CALIB-GOLD-200（200 题独立校准金标集）",
          kappa: null, agreeRate: "待运行正式校准", severeFalsePass: null,
          status: "待运行校准", approvedBy: null,
        });
      }
      closeModal(); render();
      toast(type === "模型裁判" ? `评分器「${name}」已保存草稿并加入 正式校准队列！` : `评分器「${name}」已保存为「待独立审核」，待周经理审核通过后发布！`);
    };
  }
  function openNewExecutorModal() {
    openModal(`
      <div class="modal-header"><h3>新建执行器／适配器（自检后须独立审核发布）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-field">
        <label for="ex-cap-type">${reqLabel("能力类型",true)} ${helpTip("对象适配器用于连接被测模型/Agent；受控执行器用于运行自动化测试脚本或框架")}</label>
        <select id="ex-cap-type" aria-required="true">
          <option value="对象适配器（连接被测对象）">对象适配器（连接被测对象）</option>
          <option value="受控执行器（运行自动化脚本/框架）">受控执行器（运行自动化脚本/框架）</option>
        </select>
      </div>
      <div class="form-grid">
        <div class="form-field"><label for="ex-name">${reqLabel("名称",true)}</label><input type="text" id="ex-name" aria-required="true" placeholder="例如：知行文档受控适配器 v1.0" /></div>
        <div class="form-field">
          <label for="ex-type">${reqLabel("接入方式",true)}</label>
          <select id="ex-type" aria-required="true"><option value="API">API</option><option value="网页">网页</option><option value="容器">容器</option><option value="程序包">可执行程序包</option><option value="SDK">SDK</option></select>
        </div>
        <div class="form-field"><label for="ex-impl">${reqLabel("内网服务地址（仅限内网白名单）",true)}</label><input type="text" id="ex-impl" aria-required="true" value="https://intranet-eval.baic.local/adapters/zhixing-md-v1" /></div>
        <div class="form-field"><label for="ex-cancel">取消运行与异常核查说明</label><input type="text" id="ex-cancel" value="支持请求取消；外部生成动作不支持自动回滚，中止后自动转入异常核查" /></div>
        <div class="form-field"><label for="ex-in">允许传入的数据（仅限输入材料与提问，严禁传参考答案）</label><input type="text" id="ex-in" value="输入文件引用、用户提问与上下文" /></div>
        <div class="form-field"><label for="ex-out">执行返回的产物说明（供评分读取）</label><input type="text" id="ex-out" value="生成的文档产物引用、执行轨迹摘要" /></div>
      </div>
      <div id="ex-err-box"></div>
      <div id="review-warning" class="reason" role="alert"></div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-ex-save">完成自检并提交独立审核</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-ex-save").onclick = () => {
      const name = document.getElementById("ex-name").value.trim();
      const impl = document.getElementById("ex-impl").value.trim();
      const inSch = document.getElementById("ex-in").value.trim();
      const box = document.getElementById("ex-err-box");
      if (!name) return fieldErr("ex-name", "请输入执行器或适配器名称（必填）");
      if (!impl) return fieldErr("ex-impl", "请输入内网服务地址（必填）");
      if (!impl.includes(".baic.local") && !impl.includes("10.")) {
        fieldErr("ex-impl", "仅允许登记院内白名单地址（含 .baic.local 或 10. 网段）");
        box.innerHTML = `<div class="alert alert-danger"><div><strong>内网白名单阻断（403）：</strong>地址「${esc(impl)}」非内网受控地址，禁止登记！</div></div>`;
        return;
      }
      if (inSch.includes("outputs.") || inSch.includes("reference") || inSch.includes("gold") || inSch.includes("封存参考") || inSch.includes("标准答案")) {
        fieldErr("ex-in", "严禁将输出或独立封存参考传入执行侧");
        box.innerHTML = `<div class="alert alert-danger"><div><strong>安全契约阻断（422）：</strong>严禁将返回产物或独立参考映射为执行传入数据！</div></div>`;
        return;
      }
      state.executors.unshift({
        id: `EXE-NEW-${state.executors.length + 1}`,
        capabilityType: val("ex-cap-type"),
        name, accessType: document.getElementById("ex-type").value, category: "office",
        implRef: impl, inputSchema: inSch, outputSchema: document.getElementById("ex-out").value.trim(),
        cancelSupport: document.getElementById("ex-cancel").value.trim(),
        sideEffect: "已声明外部写副作用边界", verified: true, status: "待独立审核",
        createdBy: getRoleObj().name,
      });
      closeModal(); render(); toast(`「${name}」已完成契约与冒烟自检，进入「待独立审核」（审核前任务不可选用）！`);
    };
  }
  function openRevokeModal(bindIdx) {
    const b = state.taskBindings[bindIdx];
    if (!b) return;
    openModal(`
      <div class="modal-header"><h3>确认撤权（即时生效 · 须填写撤权原因并记审计）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-danger"><div><strong>高风险权限操作：</strong>撤销任务 <span class="mono">${esc(b.taskId)}</span> 的绑定权限后，原绑定人员（${esc(b.bizOwner)} / ${esc(b.evalOwner)}）下次访问将立即收到 <code>403</code> 拦截。</div></div>
      <div class="form-field">
        <label for="rv-reason">${reqLabel("撤权原因（将写入只追加审计日志）",true)}</label>
        <input type="text" id="rv-reason" aria-required="true" placeholder="例如：项目结束或人员职责调整，即时收回任务访问权限" />
      </div>
      <div id="review-warning" class="reason" role="alert"></div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="m-cancel">取消</button>
        <button class="btn btn-danger-outline" id="m-rv-confirm">确认立即撤权并记入审计</button>
      </div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-rv-confirm").onclick = () => {
      const reason = document.getElementById("rv-reason").value.trim();
      if (!reason) return fieldErr("rv-reason", "请填写撤权原因（必填），将记入只追加审计日志");
      b.active = false;
      state.auditLogs.unshift({
        time: "刚刚", actor: getRoleObj().name,
        action: `撤销任务 ${b.taskId} 访问权限（原因：${reason}）`,
        outcome: "已阻断（即时生效 403）",
      });
      closeModal(); render(); toast(`撤权已生效（原因已写入审计日志）：任务 ${b.taskId} 现已 403 阻断访问！`);
    };
  }
  // V-08 FIX: P13 Bind / Change Task Members with Pre-Change Impact Preview!
  function openBindMembersModal(bindIdx) {
    const isRowEdit = bindIdx !== null && bindIdx !== undefined;
    const existing = isRowEdit ? state.taskBindings[bindIdx] : null;
    const unboundFirst = state.tasks.find(tk => !state.taskBindings.some(x => x.taskId === tk.id));
    const initTaskId = existing ? existing.taskId : (unboundFirst?.id || state.tasks[0]?.id || "");
    const initPack = existing ? existing.pack : "企业研发正式评测包";
    const initBiz = existing ? existing.bizOwner : "赵经理";
    const initEval = existing ? existing.evalOwner : "林工";
    const initQa = existing ? (existing.qaOwner || "周经理") : "周经理";
    openModal(`
      <div class="modal-header"><h3>${isRowEdit ? "变更任务人员绑定" : "新增／变更任务人员绑定"}（变更前影响预览）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-grid">
        <div class="form-field">
          <label for="bm-task">${reqLabel("目标任务",true)}</label>
          <select id="bm-task" aria-required="true" ${isRowEdit ? "disabled" : ""}>
            <option value="">请选择目标评测任务</option>
            ${state.tasks.map(tk => {
              const hasB = state.taskBindings.some(x => x.taskId === tk.id);
              return `<option value="${esc(tk.id)}" ${tk.id === initTaskId ? "selected" : ""}>${esc(tk.id)} · ${esc(tk.name)}（${hasB ? "已绑定·可变更" : "未绑定·可新增"}）</option>`;
            }).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="bm-pack">${reqLabel("权限包",true)}</label>
          <small>已有绑定只能通过权限包迁移更换，须预览并说明原因。冻结及在途任务不可换包。</small><select id="bm-pack" aria-required="true">
            ${[...new Set(["基础评测权限包 v1.0","企业研发正式评测包","车载座舱受控专项包","企业知识库 RAG 评测包","探索快跑基础包",initPack].filter(Boolean))].map(p => `<option value="${esc(p)}" ${p === initPack ? "selected" : ""}>${esc(p)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="bm-biz">${reqLabel("绑定业务负责人",true)}</label>
          <select id="bm-biz" aria-required="true">
            <option value="">请选择业务负责人</option>
            <option value="赵经理" ${initBiz === "赵经理" ? "selected" : ""}>赵经理（业务负责人）</option>
            <option value="孙经理" ${initBiz === "孙经理" ? "selected" : ""}>孙经理（业务负责人·接替）</option>
          </select>
        </div>
        <div class="form-field">
          <label for="bm-eval">${reqLabel("绑定评测负责人",true)}</label>
          <select id="bm-eval" aria-required="true">
            <option value="">请选择评测负责人</option>
            <option value="林工" ${initEval === "林工" ? "selected" : ""}>林工（评测负责人）</option>
            <option value="马工" ${initEval === "马工" ? "selected" : ""}>马工（评测负责人·接替）</option>
          </select>
        </div>
        <div class="form-field">
          <label for="bm-qa">质量审核人（专项验证与仲裁强制独立）</label>
          <select id="bm-qa">
            <option value="周经理" ${initQa === "周经理" ? "selected" : ""}>周经理（质量审核人）</option>
            <option value="吴经理" ${initQa === "吴经理" ? "selected" : ""}>吴经理（质量审核人·备选）</option>
          </select>
        </div>
      </div>
      <div id="bm-impact-preview" class="alert alert-warning"></div>
      <div id="review-warning" class="reason" role="alert"></div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-bm-save">确认绑定／变更并写入审计日志</button></div>
    `);
    const updatePreview = () => {
      const tid = val("bm-task");
      const tk = getTask(tid);
      const curB = state.taskBindings.find(x => x.taskId === tid);
      const isFrz = tk && tk.planStatus === "已冻结";
      by("bm-pack").disabled = Boolean(curB) || !isTaskMigratable(tk);
      if (curB) by("bm-pack").value = curB.pack;
      const box = by("bm-impact-preview");
      if (!box) return;
      if (!tid) {
        box.innerHTML = `<div>请选择目标任务以预览权限与待办影响。</div>`;
        return;
      }
      box.innerHTML = `<div><strong>变更前影响预览（${esc(tid)} · ${curB ? "更新已有绑定" : "新增任务绑定"}）：</strong>
        <ul style="margin:6px 0 0 18px;padding:0;">
          <li>${isFrz ? "目标任务已冻结：禁止热切换原冻结快照责任人；本次变更将记入审计并仅作用于后续新修订及未来待办。" : "目标任务未冻结：变更业务/评测负责人将<strong>自动作废第④步已有确认</strong>，须由新绑定人重新本人确认。"}</li>
          ${curB && !curB.active ? "<li>此任务已撤权。变更人员后仍保持撤权，须另行恢复绑定。</li>" : ""}
          <li>工作台待办与权限校验将即时按新绑定生效，旧人员自动丧失该任务写权限。</li>
        </ul></div>`;
    };
    on("bm-task", () => {
      const curB = state.taskBindings.find(x => x.taskId === val("bm-task"));
      if (curB && !isRowEdit) {
        const packEl = by("bm-pack");
        if (packEl && curB.pack) {
          if (!Array.from(packEl.options).some(o => o.value === curB.pack)) packEl.add(new Option(curB.pack, curB.pack));
          packEl.value = curB.pack;
        }
        if (by("bm-biz")) by("bm-biz").value = curB.bizOwner || "赵经理";
        if (by("bm-eval")) by("bm-eval").value = curB.evalOwner || "林工";
        if (by("bm-qa")) by("bm-qa").value = curB.qaOwner || "周经理";
      }
      updatePreview();
    }, "onchange");
    updatePreview();
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-bm-save").onclick = () => {
      const tid = val("bm-task");
      const pack = val("bm-pack");
      const newBiz = val("bm-biz");
      const newEval = val("bm-eval");
      const newQa = val("bm-qa") || "周经理";
      if (!tid) return fieldErr("bm-task", "请选择目标评测任务");
      if (!pack) return fieldErr("bm-pack", "请选择权限包");
      if (!newBiz) return fieldErr("bm-biz", "请选择绑定业务负责人");
      if (!newEval) return fieldErr("bm-eval", "请选择绑定评测负责人");
      const tk = getTask(tid);
      const isFrz = tk && tk.planStatus === "已冻结";
      if (!tk || !roleIs("admin") || (existing && existing.taskId !== tid)) return warn(denied);
      const targetBind = state.taskBindings.find(x => x.taskId === tid);
      if (!targetBind && !isTaskMigratable(tk)) return warn("冻结或在途任务不能新增或更换权限包。");
      if (targetBind && targetBind.pack !== pack) return warn("请通过权限包迁移预览并填写原因。");
      const changedOwners = !targetBind || targetBind.bizOwner !== newBiz || targetBind.evalOwner !== newEval || targetBind.qaOwner !== newQa;
      if (targetBind) {
        Object.assign(targetBind, { bizOwner: newBiz, evalOwner: newEval, qaOwner: newQa });
      } else {
        state.taskBindings.unshift({ taskId: tid, pack, bizOwner: newBiz, evalOwner: newEval, qaOwner: newQa, active: true });
      }
      if (!isFrz && changedOwners) {
        assignPlanOwners(tk, { bizOwner: newBiz, evalOwner: newEval });
        clearConfirmations(tk);
      }
      state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `${existing ? "变更" : "绑定"}任务 ${tid} 人员为 业务:${newBiz} / 评测:${newEval} / 质审:${newQa}`, outcome: targetBind?.active === false ? "已保存人员，仍为已撤权" : "成功（已同步权限与待办）" });
      closeModal(); render(); toast(`已更新任务 ${tid} 绑定人员（业务:${newBiz} / 评测:${newEval} / 质审:${newQa}）并记入审计日志！`);
    };
  }
  function openEvidenceModal(sample) {
    openModal(`
      <div class="modal-header"><h3>逐例判定证据下钻 · ${esc(sample.id)}</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-field"><label>标题</label><strong>${esc(sample.title)}</strong></div>
      <div class="grid-2" style="margin-bottom:10px;">
        <div class="kpi-card"><div class="kpi-label">单项判定</div>${badgeHtml(sample.currScore, verdictTone(sample.currScore))}</div>
        <div class="kpi-card"><div class="kpi-label">结果有效性</div>${badgeHtml(sample.validity, sTone(sample.validity))}</div>
      </div>
      <div class="form-field"><label>评分理由</label><div class="card" style="margin:0;background:var(--surface-subtle);">${esc(sample.reason)}</div></div>
      <div class="form-field"><label>原始证据（只读）</label><div class="card mono" style="margin:0;background:var(--surface-subtle);">${esc(sample.evidence)}</div></div>
      <div class="modal-footer"><button class="btn btn-primary" id="m-cancel">关闭</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
  }
  function sTone(v) { return v && v.includes("有效") ? "success" : "warning"; }
  function bindViewEvents() {
    const main = document.getElementById("main-content");
    for (const el of all("[data-upgrade-deps]")) el.onclick = () => {
      if (!writer()) return;
      const obj = getObject(el.dataset.upgradeDeps);
      obj.dependencyVersion = (obj.dependencyVersion || 1) + 1;
      for (const t of state.tasks.filter(t=>t.objectId === obj.id && t.planStatus !== "已冻结")) {
        clearConfirmations(t);
      }
      render();
      toast("依赖已升级，相关草稿须核对并重检。已冻结快照保持不变。");
    };
    for (const key of ["status","cleanup","version"]) on("runs-"+key, () => {
      state.runFilters[key] = val("runs-"+key);
      render();
    }, "onchange");
    for (const el of main.querySelectorAll("[data-repair]")) el.onclick = () => repairRecord(el);
    on("reuse-material", () => reuseMaterial(getActiveTaskObj()));
    main.querySelectorAll("[data-copy]").forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); toast(`已复制短指纹：${b.dataset.copy}`); };
    });
    main.querySelectorAll("[data-open-task]").forEach((el) => {
      el.onclick = () => openTaskAtStep(el.dataset.openTask, Number(el.dataset.openStep || 1));
    });
    // Module tabs & sub-tabs
    main.querySelectorAll("[data-ov-tab]").forEach((b) => {
      b.onclick = () => { state.overviewTab = b.dataset.ovTab; render(); };
    });
    main.querySelectorAll("[data-p12-sub]").forEach((b) => {
      b.onclick = () => { state.p12Sub = b.dataset.p12Sub; render(); };
    });
    main.querySelectorAll("[data-asset-cat]").forEach((b) => {
      b.onclick = () => { state.assetCat = b.dataset.assetCat; state.caseSetView = "list"; state.batchImportState = null; state.autoAssocState = null; render(); };
    });
    main.querySelectorAll("[data-asset-sub]").forEach((b) => {
      b.onclick = () => { state.assetSub = b.dataset.assetSub; state.caseSetView = "list"; state.batchImportState = null; state.autoAssocState = null; render(); };
    });
    main.querySelectorAll("[data-eval-tab]").forEach((b) => {
      b.onclick = () => { state.evalTab = b.dataset.evalTab; state.activeTaskId = null; state.isCreatingDraft = false; render(); };
    });
    main.querySelectorAll("[data-runs-sub]").forEach((b) => {
      b.onclick = () => { state.runsSub = b.dataset.runsSub; render(); };
    });
    main.querySelectorAll("[data-spec-group]").forEach((b) => {
      b.onclick = () => {
        state.specGroup = b.dataset.specGroup;
        state.specSub = state.specGroup === "p03" ? "P03-UI-01" : state.specGroup === "p04" ? "P04-UI-02" : "P05-UI-01";
        render();
      };
    });
    main.querySelectorAll("[data-spec-sub]").forEach((b) => {
      b.onclick = () => { state.specSub = b.dataset.specSub; render(); };
    });
    main.querySelectorAll("[data-quality-tab]").forEach((b) => {
      b.onclick = () => { state.qualityTab = b.dataset.qualityTab; state.qualitySub[state.qualityTab] = QUALITY_HOME[state.qualityTab]; render(); };
    });
    main.querySelectorAll("[data-quality-sub]").forEach((b) => {
      b.onclick = () => { state.qualitySub[state.qualityTab] = b.dataset.qualitySub; render(); };
    });
    main.querySelectorAll("[data-admin-tab]").forEach((b) => {
      b.onclick = () => { state.adminTab = b.dataset.adminTab; render(); };
    });
    main.querySelectorAll("[data-admin-sub]").forEach((b) => {
      b.onclick = () => { state.adminSub[state.adminTab] = b.dataset.adminSub; render(); };
    });
    // Return to task draft banner (lossless Step 1 / Step 2 return + auto-bind newly created object + preserve manual task name)
    const btnRetDraft = document.getElementById("btn-return-task-draft");
    if (btnRetDraft) btnRetDraft.onclick = () => {
      const id = state.returnToTaskDraft?.taskId;
      const targetStep = state.returnToTaskDraft?.step || 2;
      const saved = getTask(id);
      const draft = saved || (state.draftForm?.id === id ? state.draftForm : null);
      if (!draft || !taskWriter(draft) || draft.planStatus === "已冻结")
        return toast("无法返回可编辑草稿，请核对任务号、负责人和冻结状态。");
      if (!draft.objectId && getVisibleObjects().length) {
        const newest = getVisibleObjects()[getVisibleObjects().length - 1];
        draft.objectId = newest.id;
        draft.objectVersion = newest.versions?.[0]?.ver || newest.swVersion;
        if (!draft.nameManuallyEdited && !draft.name?.trim()) {
          draft.name = `${newest.name} - ${draft.tier === "explore" ? "探索快跑" : "正式评测"}`;
        }
      }
      state.topModule = "eval"; state.evalTab = "tasks";
      state.isCreatingDraft = !saved;
      state.activeTaskId = saved ? id : null;
      state.wizardStep = targetStep;
      render();
      if (getActiveTaskObj()?.id !== id || state.wizardStep !== targetStep)
        return toast("尚未打开目标草稿，请从任务台账继续处理。");
      state.returnToTaskDraft = null;
      toast(`已无损返回任务第${targetStep === 1 ? "①" : "②"}步（${id}），原草稿与手填值已完整保留。`);
    };
    // Overview
    const openExploreEntry = () => {
      const role = getRoleObj();
      if (role.id === "reviewer" || role.id === "reviewer2") {
        audit(`越权新建探索快跑任务（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("独立评审员仅负责盲评工作，无法发起评测任务。");
      }
      if (window.AI_EVAL_SELF_SERVICE) return window.AI_EVAL_SELF_SERVICE.openTwoStepExploreModal(selfServiceHost());
      return startNewTask("explore");
    };
    const ovNew = document.getElementById("ov-new-task"); if (ovNew) ovNew.onclick = () => startNewTask("formal");
    const ovExp = document.getElementById("ov-go-explore"); if (ovExp) ovExp.onclick = openExploreEntry;
    const ovAll = document.getElementById("ov-all-tasks") || document.getElementById("ov-jump-tasks");
    if (ovAll) ovAll.onclick = () => { state.topModule = "eval"; state.evalTab = "tasks"; render(); };
    const ovSwBiz = document.getElementById("ov-switch-biz"); if (ovSwBiz) ovSwBiz.onclick = () => { state.currentRole = "biz_owner"; render(); };
    const ovJC = document.getElementById("ov-jump-cases"); if (ovJC) ovJC.onclick = () => { state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets"; render(); };
    const ovJO = document.getElementById("ov-jump-objects"); if (ovJO) ovJO.onclick = () => { state.topModule = "assets"; state.assetCat = "objects"; render(); };
    const ovJA = document.getElementById("ov-jump-ai"); if (ovJA) ovJA.onclick = () => { state.aiSidebarOpen = true; state.topModule = "assets"; state.assetCat = "cases"; render(); };
    const ovJH = document.getElementById("ov-jump-human"); if (ovJH) ovJH.onclick = () => { state.topModule = "eval"; state.evalTab = "human_eval"; render(); };
    const ovJI = document.getElementById("ov-jump-imports"); if (ovJI) ovJI.onclick = () => { state.topModule = "eval"; state.evalTab = "runs"; state.runsSub = "ledger"; render(); };
    const todos = getPendingTodosForRole(state.currentRole);
    main.querySelectorAll("[data-ov-todo]").forEach((b) => { b.onclick = () => todos[Number(b.dataset.ovTodo)].onClick(); });
    // Objects verify & versions (AIEV-104 + main)
    main.querySelectorAll("[data-verify-obj]").forEach((b) => { b.onclick = () => openObjectVerifyModal(b.dataset.verifyObj); });
    main.querySelectorAll("[data-obj-versions]").forEach((b) => { b.onclick = () => openObjectVersionsModal(b.dataset.objVersions); });
    // Assets metrics/scorers/suites/executors
    const btnNewMetric = document.getElementById("btn-new-metric"); if (btnNewMetric) btnNewMetric.onclick = openNewMetricModal;
    main.querySelectorAll("[data-approve-metric]").forEach((b) => {
      b.onclick = () => {
        const m = state.metrics[Number(b.dataset.approveMetric)];
        m.status = "已发布";
        state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `独立审核发布指标 ${m.id}（${m.name}）`, outcome: "成功" });
        render(); toast(`指标「${m.name}」已通过独立审核并发布！`);
      };
    });
    const btnUploadRefDict = document.getElementById("btn-upload-ref-dict"); if (btnUploadRefDict) btnUploadRefDict.onclick = openRefDictUploadModal;
    main.querySelectorAll("[data-toggle-refdict-retire]").forEach((b) => {
      b.onclick = () => {
        if (!writer()) return toast(denied);
        const rd = state.referenceDicts[Number(b.dataset.toggleRefdictRetire)];
        if (!rd) return;
        rd.availability = rd.availability === "RETIRED" ? "ACTIVE" : "RETIRED";
        state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `${rd.availability === "RETIRED" ? "停用" : "恢复"}参考字典新引用 ${rd.id}（${rd.name} ${rd.version}）`, outcome: "成功" });
        render(); toast(`参考字典「${rd.name} ${rd.version}」已${rd.availability === "RETIRED" ? "停用新引用（历史已冻结任务不变）" : "恢复新引用"}`);
      };
    });
    const btnNewScorer = document.getElementById("btn-new-scorer"); if (btnNewScorer) btnNewScorer.onclick = openNewScorerModal;
    main.querySelectorAll("[data-scorer-ref-dict]").forEach((sel) => {
      sel.onchange = (e) => {
        if (!writer()) return toast(denied);
        const sc = state.scorers[Number(sel.dataset.scorerRefDict)];
        if (!sc) return;
        sc.boundReferenceDictId = e.target.value;
        const rd = (state.referenceDicts || []).find(x => x.id === e.target.value);
        state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `更新评分器 ${sc.id} 参考字典精确引用为 ${rd ? `${rd.id}@${rd.version}` : "未绑定"}`, outcome: "成功" });
        render(); toast(rd ? `已将「${sc.name}」绑定至精确版本参考字典「${rd.name} ${rd.version}」` : `已解除「${sc.name}」参考字典绑定`);
      };
    });
    main.querySelectorAll("[data-approve-scorer]").forEach((b) => {
      b.onclick = () => {
        const sc = state.scorers[Number(b.dataset.approveScorer)];
        sc.status = "已发布"; sc.qualStatus = "已获正式资格";
        state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `独立审核发布评分器 ${sc.id}（${sc.name}）`, outcome: "成功" });
        render(); toast(`评分器「${sc.name}」已通过独立审核并发布！`);
      };
    });
    main.querySelectorAll("[data-go-calib]").forEach((b) => { b.onclick = () => { state.assetSub = "calibration"; render(); }; });
    const btnNewSuite = document.getElementById("btn-new-suite"); if (btnNewSuite) btnNewSuite.onclick = openNewSuiteModal;
    main.querySelectorAll("[data-confirm-suite]").forEach((b) => { b.onclick = () => openSuiteConfirmModal(b.dataset.confirmSuite); });
    const btnNewExec = document.getElementById("btn-new-executor"); if (btnNewExec) btnNewExec.onclick = openNewExecutorModal;
    main.querySelectorAll("[data-approve-exec]").forEach((b) => {
      b.onclick = () => {
        const ex = state.executors[Number(b.dataset.approveExec)];
        ex.status = "已发布";
        state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `独立审核发布执行器 ${ex.id}（${ex.name}）`, outcome: "成功" });
        render(); toast(`执行器「${ex.name}」已通过独立审核并发布，现可供任务选用！`);
      };
    });
    main.querySelectorAll("[data-use-suite]").forEach((b) => { b.onclick = () => startNewTask("formal", b.dataset.useSuite); });
    // Eval Center Actions & Task list filters/clone/delete
    const btnNF = document.getElementById("btn-new-formal"); if (btnNF) btnNF.onclick = () => startNewTask("formal");
    const btnNE = document.getElementById("btn-new-explore"); if (btnNE) btnNE.onclick = openExploreEntry;
    const tfObjType = document.getElementById("task-filter-objtype"); if (tfObjType) tfObjType.onchange = (e) => { state.taskFilters.objType = e.target.value; state.taskFilters.page = 1; render(); };
    const tfExec = document.getElementById("task-filter-exec"); if (tfExec) tfExec.onchange = (e) => { state.taskFilters.exec = e.target.value; state.taskFilters.page = 1; render(); };
    const tfTier = document.getElementById("task-filter-tier"); if (tfTier) tfTier.onchange = (e) => { state.taskFilters.tier = e.target.value; state.taskFilters.page = 1; render(); };
    const tfPlan = document.getElementById("task-filter-plan"); if (tfPlan) tfPlan.onchange = (e) => { state.taskFilters.planStatus = e.target.value; state.taskFilters.page = 1; render(); };
    const tfVerdict = document.getElementById("task-filter-verdict"); if (tfVerdict) tfVerdict.onchange = (e) => { state.taskFilters.verdict = e.target.value; state.taskFilters.page = 1; render(); };
    const tfStat = document.getElementById("task-filter-status"); if (tfStat) tfStat.onchange = (e) => { state.taskFilters.status = e.target.value; state.taskFilters.page = 1; render(); };
    const tfQ = document.getElementById("task-filter-q"); if (tfQ) tfQ.oninput = (e) => { state.taskFilters.q = e.target.value; state.taskFilters.page = 1; render(); };
    const resetTaskFilters = () => { state.taskFilters = { tier: "ALL", objType: "ALL", exec: "ALL", planStatus: "ALL", verdict: "ALL", status: "ALL", q: "", page: 1 }; render(); };
    const tfReset = document.getElementById("btn-task-filter-reset"); if (tfReset) tfReset.onclick = resetTaskFilters;
    const emptyReset = document.getElementById("empty-reset-task-filter"); if (emptyReset) emptyReset.onclick = resetTaskFilters;
    const emptyFormal = document.getElementById("empty-new-formal"); if (emptyFormal) emptyFormal.onclick = () => startNewTask("formal");
    const emptyExplore = document.getElementById("empty-new-explore"); if (emptyExplore) emptyExplore.onclick = openExploreEntry;
    const pagePrev = document.getElementById("task-page-prev"); if (pagePrev) pagePrev.onclick = () => { state.taskFilters.page = Math.max(1, (state.taskFilters.page || 1) - 1); render(); };
    const pageNext = document.getElementById("task-page-next"); if (pageNext) pageNext.onclick = () => { state.taskFilters.page = (state.taskFilters.page || 1) + 1; render(); };
    main.querySelectorAll("[data-delete-task]").forEach((b) => {
      b.onclick = () => {
        const tk = getTask(b.dataset.deleteTask);
        if (!tk || tk.planStatus === "已冻结" || tk.runStatus !== "未开始" || !ownsTask(tk, "evalOwner")) {
          audit(`越权或非法删除任务 ${b.dataset.deleteTask}`, "PERMISSION_DENIED / 403 阻断");
          return toast("仅当前任务评测负责人可删除未冻结且未开始的草稿任务。");
        }
        state.tasks = state.tasks.filter((x) => x.id !== tk.id);
        render(); toast("已删除草稿。");
      };
    });
    main.querySelectorAll("[data-clone-task]").forEach((b) => {
      b.onclick = () => {
        if (getRoleObj().id !== "eval_owner") {
          audit(`越权克隆任务 ${b.dataset.cloneTask}`, "PERMISSION_DENIED / 403 阻断");
          return toast("仅评测负责人（林工）可以克隆任务。");
        }
        const orig = getTask(b.dataset.cloneTask);
        if (!orig || isTaskRevoked(orig.id)) return;
        const cloned = JSON.parse(JSON.stringify(orig));
        cloned.id = nextTaskId();
        delete cloned.materialParent;
        delete cloned.signingHistory;
        delete cloned.changedFields;
        delete cloned.observedPlan;
        delete cloned.trialPrecheckId;
        delete cloned.trialReceipt;
        delete cloned.frozenMaterial;
        delete cloned.materialChanged;
        cloned.revision = "r1";
        cloned.name = `${orig.name.split("（克隆")[0]}（克隆副本）`;
        cloned.reqCode = orig.reqCode ? `${orig.reqCode}-CLONE-${cloned.id.slice(-3)}` : "";
        cloned.planStatus = cloned.tier === "explore" ? "探索免冻结" : "草稿";
        cloned.runStatus = "未开始";
        cloned.cleanStatus = "未开始";
        cloned.verdict = "待运行";
        cloned.samples = []; cloned.snapshots = []; cloned.historySnapshots = []; cloned.snapshotId = null;
        cloned.rescores = []; cloned.attempts = []; cloned.importVerifyRecords = []; cloned.deliveryReceipt = null;
        delete cloned.regression;
        cloned.autoScoreAttempt = 0; cloned.lastRescoredSnapId = null; cloned.runSeq = 0; cloned.activeRunId = null; cloned.lastCompletedRunId = null; cloned.frozenSamplesManifest = null;
        cloned.evidenceImportId = null; cloned.consumedImportIds = []; cloned.supersededImportMap = {};
        cloned.selectedImportId = null; cloned.runWaitReason = null; cloned.exploreRunAccessSnapshot = null; cloned.exploreActiveRunStartAccess = null;
        cloned.trialPassed = false; cloned.trialPassedHash = null; cloned.trialPassedFullDigest = null;
        cloned.verdictRuleVersion = null; cloned.manualCaseDone = false;
        clearConfirmations(cloned); clearSpecialAcceptance(cloned); cloned.externalDispatches=[]; resetAcceptance(cloned);
        const cleared = sanitizeDraftAssetRefs(cloned);
        state.tasks.unshift(cloned);
        ensureTaskBinding(cloned);
        state.activeTaskId = cloned.id; state.isCreatingDraft = false; state.wizardStep = cleared.length ? 2 : 1;
        render(); toast(`已克隆任务 ${cloned.id}（已清空历史运行与确认态）。`);
      };
    });
    // Runs & Imports & Recycle
    main.querySelectorAll("[data-verify-import]").forEach((b) => {
      b.onclick = () => verifyOp011RecordImport(b.dataset.verifyImport);
    });
    main.querySelectorAll("[data-supersede-import]").forEach((b) => {
      b.onclick = () => {
        const im = state.evidenceImports.find((x) => x.id === b.dataset.supersedeImport);
        const tk = im ? getTask(im.taskId) : null;
        if (!im || !tk || !ownsTask(tk, "evalOwner")) return toast("仅当前任务评测负责人可作废未消费回传包。");
        if(!canImportFor(tk)||!findUnconsumedVerifiedImportsForTask(tk).includes(im))return toast(denied);
        if(tk.selectedImportId===im.id)tk.selectedImportId=null;
        tk.supersededImportMap ||= {};
        tk.supersededImportMap[im.id] = { by: getRoleObj().name, at: clock(), reason: "评测负责人主动标记作废弃用" };
        invalidateChangedMaterial(tk);
        im.status = "已作废弃用";
        audit("作废未消费离线回传包", `${im.id}（任务 ${tk.id}）`);
        render(); toast(`已作废回传包 ${im.id}，该包不再供本次评分采信。`);
      };
    });
    main.querySelectorAll("[data-recycle-from-run]").forEach((b) => {
      b.onclick = () => {
        const tk = getTask(b.dataset.recycleFromRun);
        const failSample = tk.samples.find((s) => s.currScore.includes("不通过"));
        if (failSample) openRecycleModal(tk.id, failSample.title);
      };
    });
    // Task Wizard Events
    const t = getActiveTaskObj();
    if (t && state.topModule === "eval" && state.evalTab === "tasks" && (state.activeTaskId || state.isCreatingDraft)) {
      planTools(t);
      const backBtn = document.getElementById("btn-back-task-list"); if (backBtn) backBtn.onclick = () => { delete t._editingReqCode; state.activeTaskId = null; state.isCreatingDraft = false; render(); };
      const revBtn = document.getElementById("btn-new-plan-rev");
      if (revBtn) revBtn.disabled = !taskWriter(t) || isReconciling(t);
      if (revBtn) revBtn.onclick = () => {
        if (revBtn.disabled || isTaskRevoked(t.id)) return;
        const cloned = JSON.parse(JSON.stringify(t));
        const root = t.id.replace(/-R\d+$/, "");
        let number = Number(t.revision.slice(1)) + 1;
        while (getTask(root + "-R" + number)) number++;
        cloned.id = root + "-R" + number;
        cloned.materialParent = t.id;
        delete cloned.signingHistory;
        delete cloned.frozenMaterial;
        delete cloned.materialChanged;
        cloned.materialGeneration = 0;
        delete cloned.observedPlan;
        delete cloned.trialReceipt;
        delete cloned.trialPrecheckId;
        delete cloned.changedFields;
        cloned.revision = "r" + number;
        cloned.name = `${t.name.split("（新修订")[0]}（新修订 ${cloned.revision}）`;
        cloned.historySnapshots = [...(t.historySnapshots || []), ...(t.snapshots || [])];
        cloned.samples = []; cloned.snapshots = []; cloned.snapshotId = null;
        delete cloned.observation; delete cloned.attempts;
        cloned.rescores = []; cloned.importVerifyRecords = []; cloned.deliveryReceipt = null;
        delete cloned.regression;
        cloned.autoScoreAttempt = 0; cloned.lastRescoredSnapId = null; cloned.runSeq = 0; cloned.activeRunId = null; cloned.lastCompletedRunId = null; cloned.frozenSamplesManifest = null;
        cloned.evidenceImportId = null; cloned.consumedImportIds = []; cloned.supersededImportMap = {};
        cloned.selectedImportId = null; cloned.runWaitReason = null; cloned.exploreRunAccessSnapshot = null; cloned.exploreActiveRunStartAccess = null;
        cloned.manualCaseDone = false;
        cloned.cleanStatus = "未开始"; cloned.trialPassed = false; cloned.trialPassedHash = null; cloned.trialPassedFullDigest = null;
        clearConfirmations(cloned); clearSpecialAcceptance(cloned); cloned.externalDispatches=[];
        cloned.verdictRuleVersion = null;
        resetAcceptance(cloned);
        if (cloned.caseSetId && isCaseSetQaSuspended(getCaseSet(cloned.caseSetId))) {
          sanitizeDraftAssetRefs(cloned);
        }
        const binding = state.taskBindings.find((b) => b.taskId === t.id);
        if (binding) {
          assignPlanOwners(cloned, binding);
          state.taskBindings.push({ ...binding, taskId: cloned.id });
        }
        else ensureTaskBinding(cloned);
        cloned.planStatus = "草稿";
        cloned.runStatus = "未开始";
        cloned.verdict = "待运行";
        cloned.bizConfirmed = false;
        cloned.techConfirmed = false;
        cloned.acceptanceDecision = null;
        backup = null; state.tasks.unshift(cloned);
        state.activeTaskId = cloned.id;
        state.wizardStep = 2;
        render();
        toast("已基于已冻结方案创建新修订（原冻结版本与历史快照只读保留）！");
      };
      on("btn-retry-missing", () => { state.wizardStep = 5; render(); });
      main.querySelectorAll("[data-goto-step]").forEach((b) => { b.onclick = () => { state.wizardStep = Number(b.dataset.gotoStep); render(); }; });
      const prevBtn = document.getElementById("btn-wiz-prev"); if (prevBtn) prevBtn.onclick = () => { if (state.wizardStep > 1) { state.wizardStep = (t.tier === "explore" && state.wizardStep === 5) ? 2 : state.wizardStep - 1; render(); } };
      const nextBtn = document.getElementById("btn-wiz-next"); if (nextBtn) nextBtn.onclick = () => {
        if (nextBtn.disabled) return;
        if (state.wizardStep === 2) t.step2Confirmed = true;
        const target = Number(nextBtn.dataset.nextStep || (state.wizardStep + 1));
        if (target <= 6) { state.wizardStep = target; render(); }
      };
      const copyDl = document.getElementById("btn-copy-deeplink");
      if (copyDl) copyDl.onclick = () => {
        const hashUrl = buildCurrentHash();
        const fullUrl = `${location.href.split("#")[0]}${hashUrl}`;
        try { navigator.clipboard?.writeText(fullUrl); } catch {}
        toast(`已复制深链：${hashUrl}（打开时将重新鉴权；本地演示草稿仅限当前浏览器会话）`);
      };
      const s1FillObj = document.getElementById("btn-step1-fill-object");
      if (s1FillObj) s1FillObj.onclick = () => {
        backup = null;
        state.returnToTaskDraft = { taskId: t.id, step: 1, label: "被测对象" };
        state.topModule = "assets"; state.assetCat = "objects";
        render(); toast("已暂存任务第①步草稿（含手填任务名），登记对象后点顶部返回条即可无损回填。");
      };
      const s1NudgeObj = document.getElementById("btn-step1-nudge-obj");
      if (s1NudgeObj) s1NudgeObj.onclick = () => {
        audit(`发起补齐被测对象协助提醒（${t.id}）`, `已通知${roleDisplayById("sys_tech")}与${roleDisplayById("eval_owner")}`);
        toast(`已向${roleDisplayById("sys_tech")}及${roleDisplayById("eval_owner")}发送补齐被测对象协助提醒。`);
      };
      const s1FillTpl = document.getElementById("btn-step1-fill-template");
      if (s1FillTpl) s1FillTpl.onclick = () => {
        backup = null;
        state.returnToTaskDraft = { taskId: t.id, step: 1, label: "场景模板" };
        state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "templates";
        render(); toast("已暂存任务第①步草稿，新建模板后点顶部返回条即可无损返回。");
      };
      const wizP13 = document.getElementById("btn-wiz-goto-p13");
      if (wizP13) wizP13.onclick = () => {
        state.returnToTaskDraft = { taskId: t.id, step: state.wizardStep, label: "责任人绑定核查" };
        state.topModule = "admin"; state.adminOpen = true; state.adminTab = "permissions"; state.adminSub.permissions = "P13-UI-04";
        render();
      };
      const s2Confirm = document.getElementById("btn-step2-confirm");
      if (s2Confirm) s2Confirm.onclick = () => {
        t.step2Confirmed = true;
        render(); toast("已确认第②步数据与评价配置。");
      };
      const s2FillTpl = document.getElementById("btn-step2-fill-tpl") || document.getElementById("btn-step2-jump-tpl");
      if (s2FillTpl) s2FillTpl.onclick = () => {
        backup = null;
        state.returnToTaskDraft = { taskId: t.id, step: 2, label: "场景模板" };
        state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "templates";
        render(); toast("已暂存任务第②步草稿，补建模板后点顶部返回条无损返回。");
      };
      const s2JumpDs = document.getElementById("btn-step2-jump-ds");
      if (s2JumpDs) s2JumpDs.onclick = () => {
        backup = null;
        state.returnToTaskDraft = { taskId: t.id, step: 2, label: "数据集" };
        state.topModule = "assets"; state.assetCat = "data"; state.assetSub = "datasets";
        render(); toast("已暂存任务第②步草稿，导入并发布数据集后点顶部返回条无损返回。");
      };
      const s2JumpCs = document.getElementById("btn-step2-jump-cs");
      if (s2JumpCs) s2JumpCs.onclick = () => {
        backup = null;
        state.returnToTaskDraft = { taskId: t.id, step: 2, label: "用例集" };
        state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
        render(); toast("已暂存任务第②步草稿，新建并发布用例集后点顶部返回条无损返回。");
      };
      const wizCalibBtn = document.getElementById("btn-wiz-goto-calib");
      if (wizCalibBtn) wizCalibBtn.onclick = () => {
        backup = null;
        state.returnToTaskDraft = { taskId: t.id, step: state.wizardStep || 2, label: "裁判校准（路径 B）" };
        state.topModule = "assets"; state.assetCat = "scoring"; state.assetSub = "calibration";
        render(); toast("已暂存任务草稿，完成独立金标、预先标准与五阶段裁判校准签发后点顶部返回条无损返回。");
      };
      const wizObjAccessBtn = document.getElementById("btn-wiz-goto-obj-access");
      if (wizObjAccessBtn) wizObjAccessBtn.onclick = () => {
        backup = null;
        state.returnToTaskDraft = { taskId: t.id, step: 3, label: "人工执行入口接入登记" };
        state.topModule = "assets"; state.assetCat = "objects"; state.assetSub = "objects";
        render(); toast("已暂存任务草稿，请在对象接入诊断完成「人工执行入口」登记验证后返回第③步。");
      };
      const saveBtn = document.getElementById("btn-wiz-save"); if (saveBtn) saveBtn.onclick = () => { saveDraftTaskIfNeeded(false); render(); };
      const doneBtn = document.getElementById("btn-wiz-done"); if (doneBtn) doneBtn.onclick = () => { state.activeTaskId = null; state.isCreatingDraft = false; render(); };
      const aiApply = document.getElementById("btn-step1-ai-apply");
      if (aiApply) aiApply.onclick = () => {
        const recId = aiApply.dataset.recSuite;
        const curObj = getObject(t.objectId);
        const s = (recId ? getSuite(recId) : null) || state.suites.find((x) => x.status === "已发布" && canBind(x) && suiteCompatibleWithObject(x, curObj));
        if (!s || !canBind(s)) { render(); return; }
        if (applySuite(t, s)) { render(); toast("已采纳 AI 推荐套件。"); }
      };
      const aiMan = document.getElementById("btn-step1-ai-manual");
      if (aiMan) aiMan.onclick = () => { t.suiteId = ""; clearConfirmations(t); state.wizardStep = 2; render(); };
      main.querySelectorAll("[data-set-tier]").forEach((c) => {
        c.onclick = () => selectTier(t, c.dataset.setTier);
      });
      const wName = document.getElementById("wiz-name"); if (wName) wName.oninput = (e) => {
        t.name = e.target.value;
        t.nameManuallyEdited = Boolean(t.name.trim());
        trackPlanChanges(t);
        const dup = findDuplicateReqTask(t, t._editingReqCode !== undefined ? t._editingReqCode : t.reqCode);
        const ok = Boolean(t.name?.trim() && t.objectId && !dup && !isObjVersionRetired(t.objectId, t.objectVersion || getObject(t.objectId)?.swVersion) && (pathOf(t) === paths[0] || t.preparation?.trim()));
        const nb = by("btn-wiz-next");
        if (nb && state.wizardStep === 1) { nb.disabled = !ok; nb.title = ok ? "" : "请先填写任务名称（及非自动路径准备说明）"; }
        const gh = by("wiz-next-gate-hint");
        if (gh && state.wizardStep === 1) gh.hidden = ok;
      };
      const wReq = document.getElementById("wiz-req-code");
      if (wReq) wReq.oninput = (e) => {
        t._editingReqCode = e.target.value;
        const dup = findDuplicateReqTask(t, e.target.value);
        const slot = document.getElementById("wiz-req-conflict-slot");
        if (slot) slot.innerHTML = dup ? renderDupReqAlertHtml(t, dup) : "";
        const openDup = document.getElementById("btn-open-dup-req-task");
        if (openDup && dup) openDup.onclick = () => openTaskAtStep(dup.id, 1);
      };
      const openDupInit = document.getElementById("btn-open-dup-req-task");
      if (openDupInit) openDupInit.onclick = () => {
        const dup = findDuplicateReqTask(t, t._editingReqCode !== undefined ? t._editingReqCode : t.reqCode);
        if (dup) openTaskAtStep(dup.id, 1);
      };
      const wObjVer = document.getElementById("wiz-obj-ver");
      if (wObjVer) wObjVer.onchange = (e) => {
        if (t.objectVersion === e.target.value) return;
        t.objectVersion = e.target.value;
        clearConfirmations(t);
        render();
      };
      const wExecMode = document.getElementById("wiz-exec-mode");
      if (wExecMode) wExecMode.onchange = (e) => {
        if (!taskWriter(t) || t.planStatus === "已冻结" || t.executionMode === e.target.value) return;
        t.executionMode = e.target.value;
        if (t.executionMode.includes("离线") || t.executionMode.includes("已有记录")) t.path = "已有记录接收";
        else if (t.executionMode.includes("纯人工")) t.path = "人工执行";
        else t.path = "自动执行";
        clearConfirmations(t);
        render();
      };
      const wTpl = document.getElementById("wiz-template"); if (wTpl) wTpl.onchange = (e) => {
        t.template = e.target.value;
        if (!t.nameManuallyEdited && t.template) {
          const curO = t.objectId ? getObject(t.objectId) : null;
          t.name = `${curO ? curO.name : "评测任务"} · ${t.template}`;
          t.recommendedName = t.name;
        }
        if (t.template.includes("Office 文件生成")) {
          const s = getSuite("ST-OFFICE-GEN"); if (s && canBind(s)) applySuite(t, s);
        }
        render();
      };
      const wEntry = document.getElementById("wiz-access-entry");
      if (wEntry) wEntry.onchange = (e) => { t.accessEntryId = e.target.value; render(); };
      const wCompToggle = document.getElementById("wiz-companion-toggle");
      if (wCompToggle) wCompToggle.onchange = (e) => { t.companionEnvEnabled = e.target.checked; if (!e.target.checked) t.companionEnvId = ""; dirty(t); render(); };
      const wCompSel = document.getElementById("wiz-companion-select");
      if (wCompSel) wCompSel.onchange = (e) => { t.companionEnvId = e.target.value; if (e.target.value) t.companionEnvEnabled = true; dirty(t); render(); };
      const wCompReset = document.getElementById("wiz-companion-reset");
      if (wCompReset) wCompReset.onchange = (e) => { t.companionResetPolicy = e.target.value; dirty(t); render(); };
      const btnP05Obs = document.getElementById("btn-open-p05-obs");
      if (btnP05Obs) btnP05Obs.onclick = () => {
        state.returnToTaskDraft = { taskId: t.id, step: 1, label: "工作流 Agent 可观测范围核验" };
        navigateToPage("P05-UI-01");
      };
      const wObj = document.getElementById("wiz-object"); if (wObj) wObj.onchange = (e) => {
        if (t.objectId === e.target.value) return;
        const prevObj = t.objectId ? getObject(t.objectId) : null;
        t.scoring = {}; t.objectId = e.target.value; const no = getObject(t.objectId);
        if (!no) return;
        const catChanged = !prevObj || prevObj.category !== no.category;
        t.objectVersion = (no.versions || []).find((v) => v.status !== "RETIRED")?.ver || no.swVersion;
        if (!t.nameManuallyEdited) {
          t.name = `${no.name} - ${t.tier === "explore" ? "探索快跑" : "正式评测"}`;
          t.recommendedName = t.name;
        }
        t.template = shape(no); t.executorId = "";
        t.suiteId = ""; t.datasetId = state.datasets.find((d) => assetCompatibleWithObject(d, no) && selectable(d))?.id || "";
        t.caseSetId = state.caseSets.find((c) => assetCompatibleWithObject(c, no) && selectable(c))?.id || "";
        t.metricIds = state.metrics.filter((m) => m.category === no.category && selectable(m)).slice(0, 3).map((m) => m.id);
        if (catChanged) t.step2Confirmed = false;
        t.bizInheritedFromSuite = false; t.bizConfirmed = false; render();
      };
      main.querySelectorAll("[data-pick-suite]").forEach((el) => {
        el.onclick = () => {
          const s = getSuite(el.dataset.pickSuite); if (!canBind(s)) { render(); return; }
          if (applySuite(t, s)) t.step2Confirmed = true;
          render();
        };
      });
      const manBtn = document.getElementById("btn-manual-assemble"); if (manBtn) manBtn.onclick = () => { t.suiteId = ""; clearConfirmations(t); t.acceptanceRuleModified = true; state.wizardStep = 2; render(); };
      const s2Pick = document.getElementById("btn-step2-pick-suite"); if (s2Pick) s2Pick.onclick = () => { state.wizardStep = 1; render(); };
      const s2Fill = document.getElementById("btn-step2-fill-asset"); if (s2Fill) s2Fill.onclick = () => {
        state.returnToTaskDraft = { taskId: t.id, step: 2, label: "用例集／数据集资产" };
        state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
        render(); toast("已暂存任务第②步草稿，补齐资产后点击顶部蓝色横幅即可无损返回。");
      };
      const wDs = document.getElementById("wiz-dataset");
      if (wDs) wDs.onchange = (e) => {
        if (wDs.disabled) return;
        const valId = e.target.value;
        if (!valId) { t.datasetId = ""; t.step2Confirmed = true; syncSuiteInheritance(t); render(); return; }
        const dataset = getDataset(valId);
        if (!selectable(dataset) || !assetCompatibleWithObject(dataset, getObject(t.objectId))) {
          wDs.value = t.datasetId; return toast("请选择已发布、未停用且兼容当前被测对象的数据集");
        }
        t.datasetId = dataset.id; t.step2Confirmed = true; syncSuiteInheritance(t); render();
      };
      const wCs = document.getElementById("wiz-caseset"); if (wCs) wCs.onchange = (e) => {
        if (wCs.disabled) return;
        const valId = e.target.value;
        if (!valId) { t.caseSetId = ""; t.step2Confirmed = true; syncSuiteInheritance(t); render(); return; }
        const csObj = getCaseSet(valId);
        if ((t.tier !== "explore" && !selectable(csObj)) || retired(csObj) || isCaseSetQaSuspended(csObj) || !assetCompatibleWithObject(csObj, getObject(t.objectId))) {
          wCs.value = t.caseSetId; return toast("请选择已发布、未停用且兼容当前被测对象的用例集");
        }
        t.step2Confirmed = true;
        t.caseSetId = valId;
        const addedRec = applyCaseSetRecommendedMetrics(t, csObj);
        syncSuiteInheritance(t); render();
        if (addedRec > 0) toast(`已自动带出用例集预挂的 ${addedRec} 项推荐指标（已校验发布状态与资格）`);
      };
      main.querySelectorAll("[data-toggle-metric]").forEach((cb) => {
        cb.onchange = () => {
          const mid = cb.dataset.toggleMetric;
          t.metricIds = cb.checked ? [...new Set([...t.metricIds, mid])] : t.metricIds.filter((x) => x !== mid);
          syncSuiteInheritance(t); render();
        };
      });
      const executor = document.getElementById("wiz-executor");
      if (executor) executor.onchange = () => { t.executorId = executor.value; render(); };
      const wRule = document.getElementById("wiz-rule");
      if (wRule) wRule.onchange = (e) => { t.acceptanceRule = e.target.value; syncSuiteInheritance(t); render(); };
      const btnGoImp = document.getElementById("btn-go-import-for-task");
      if (btnGoImp) btnGoImp.onclick = () => {
        if (!canImportFor(t)) return toast("仅当前绑定的评测负责人可导入与核验回传包。", "ERR_SCOPE_403");
        const sv = saveDraftTaskIfNeeded(true);
        state.topModule = "eval"; state.evalTab = "runs"; state.runsSub = "ledger"; state.activeTaskId = null; state.isCreatingDraft = false;
        render();
        if (sv) openManifest(sv);
      };
      const btnSkip = document.getElementById("btn-explore-skip-run"); if (btnSkip) btnSkip.onclick = () => { if (saveDraftTaskIfNeeded(true)) { state.wizardStep = 5; render(); } };
      const btnTrial = document.getElementById("btn-run-trial"); if (btnTrial) btnTrial.onclick = () => {
        if (!canBind(t)) return;
        if (p02Problem(t) || planProblem(t) || !taskWriter(t)) return toast(planProblem(t) || "请先完成依赖核验");
        const sv = saveDraftTaskIfNeeded(true);
        if (!sv) return;
        recordLocalTrial(sv);
        render();
        toast("本地试评通过（已生成试评明细回执卡并绑定完整配置摘要）！");
      };
      function confirmPlan(owner, field) {
        if (p02Problem(t) || planProblem(t) || !trialMatchesPlan(t) || t.planStatus === "已冻结" || !ownsTask(t, owner) || !canBind(t)) return;
        syncSuiteInheritance(t);
        t.confirmationDigest = computeFullConfigDigest(t);
        const signer = getRoleObj();
        if (signer.id !== t[owner + "Id"] || signer.name !== t[owner + "Name"]) return toast("绑定已变更，请重新载入当前修订。");
        stampPlan(t, owner, signer, "本人确认");
        t[field] = true;
        if (t.bizConfirmed && t.techConfirmed && validPlanSignatures(t)) {
          t.changedFields = [];
        }
        audit(`${t.id} · ${t.revision} ${owner === "bizOwner" ? "业务" : "技术"}确认`, signer.name + " · " + computeConfigHash(t));
        render();
      }
      const btnCB = document.getElementById("btn-confirm-biz");
      if (btnCB) btnCB.onclick = () => confirmPlan("bizOwner", "bizConfirmed");
      const btnCT = document.getElementById("btn-confirm-tech");
      if (btnCT) btnCT.onclick = () => confirmPlan("evalOwner", "techConfirmed");
      const btnCQA = document.getElementById("confirmQA") || document.getElementById("btn-confirm-qa");
      if (btnCQA) btnCQA.onclick = () => {
        if (!qualityRole() || !independent(t) || t.planStatus === "已冻结" || !trialMatchesPlan(t)) return;
        t.qaConfirmed = true;
        t.confirmationDigest = computeFullConfigDigest(t);
        t.qaStamp = { name: getRoleObj().name, actor: getRoleObj().name, time: clock(), revision: t.revision, hash: t.confirmationDigest };
        audit("专项质量审核确认", `${t.id} · ${getRoleObj().name}`);
        render(); toast("质量审核人已完成专项确认。");
      };
      const btnGotoSpecP07 = document.getElementById("btn-goto-special-p07");
      if (btnGotoSpecP07) btnGotoSpecP07.onclick = () => {
        const sv = saveDraftTaskIfNeeded(true);
        if (!sv) return;
        ensureSpecialHumanBatch(sv);
        state.topModule = "eval"; state.evalTab = "human_eval"; state.humanSubTab = "batches"; state.activeTaskId = null; state.isCreatingDraft = false;
        render(); toast("已派生并跳转至专项双盲专家评审批次。");
      };
      const btnSignCross = document.getElementById("btn-sign-special-cross-env");
      if (btnSignCross) btnSignCross.onclick = () => {
        if (!(getRoleObj().id === "admin" || qualityRole())) return toast("仅平台管理员或质量审核人可签认跨环境联合验收。");
        t.specialCrossEnvDone = true;
        t.specialCrossEnvTaskId = t.id;
        t.specialCrossEnvRevision = t.revision || "r1";
        t.specialCrossEnvBy = getRoleObj().name;
        t.specialCrossEnvAt = clock();
        t.specialCrossEnvDigest = computeFullConfigDigest(t);
        audit("专项跨环境联合验收签认", `${t.id} · ${getRoleObj().name}`);
        render(); toast("已完成跨环境联合验收签认。");
      };
      const btnFrz = document.getElementById("btn-freeze-plan");
      if (btnFrz) btnFrz.onclick = () => {
        syncSuiteInheritance(t);
        if (!taskWriter(t) || !readyToFreeze(t)) return;
        const sv = saveDraftTaskIfNeeded(true);
        if (!sv) return;
        if (sv.tier === "special") ensureSpecialHumanBatch(sv);
        freezePlan(sv);
        render(); toast("方案已冻结（配置已只读保护）！");
      };
      const btnGoRec = document.getElementById("btn-goto-reconcile");
      if (btnGoRec) btnGoRec.onclick = () => { state.topModule = "admin"; state.adminOpen = true; state.adminTab = "ops"; state.adminSub.ops = "P15-UI-06"; render(); };
      const guardRunOwner = (actionLabel) => {
        if (!ownsTask(t, "evalOwner")) {
          audit(`越权${actionLabel}任务 ${t.id}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
          toast(`您当前登录的身份「${getRoleObj().name}」无权${actionLabel}，请由该任务的评测负责人（${t.evalOwnerName}）操作。`);
          return false;
        }
        return true;
      };
      const btnPause = document.getElementById("btn-pause-run");
      if (btnPause) btnPause.onclick = () => { if (!guardRunOwner("暂停运行")) return; t.runStatus = "已暂停"; t.runWaitReason = "USER_PAUSED"; audit(`暂停任务 ${t.id} 新派发`, "WAITING (wait_reason=USER_PAUSED) · 前端展示已暂停"); render(); toast("已暂停新派发（保留在途状态）。"); };
      const btnResume = document.getElementById("btn-resume-run");
      if (btnResume) btnResume.onclick = () => { if (!guardRunOwner("恢复运行")) return; t.runStatus = "运行中"; t.runWaitReason = null; audit(`恢复任务 ${t.id} 运行`, "RUNNING · 运行中"); render(); toast("已恢复运行。"); };
      on("register-dispatch",()=>{
        if(!taskWriter(t) || !guardRunOwner("登记受派执行号") || t.planStatus!=="已冻结" || t.externalDispatches?.length || hasSnapshot(t)) return;
        const flow = availableFlows(t).filter(c => c.available).at(-1).flow;
        t.externalDispatches=[{flow,attempt:"ATT-"+flow,revision:t.revision}];
        audit("登记外部执行派单",t.id+" · "+flow);
        render();
      });
      const selStep5Imp = document.getElementById("step5-import-select");
      if (selStep5Imp) selStep5Imp.onchange = (e) => { t.selectedImportId = e.target.value; render(); };
      main.querySelectorAll("[data-supersede-import]").forEach((b) => {
        b.onclick = () => {
          if (!guardRunOwner("标记回传包已替代")) return;
          const impId = b.dataset.supersedeImport;
          if (!impId || !hasSnapshot(t)) return;
          t.supersededImportMap ||= {};
          t.supersededImportMap[impId] = {
            byImportId: t.evidenceImportId || t.snapshots.at(-1)?.importPackageId || "当前快照",
            snapshotId: t.snapshotId,
            reason: "评测负责人显式确认已由当前快照替代，跳过入评",
          };
          if (t.selectedImportId === impId) t.selectedImportId = null;
          audit(`标记外部回传包 ${impId} 已替代（未入评）`, `归属任务 ${t.id} · 由 ${t.supersededImportMap[impId].byImportId}（${t.snapshotId}）替代`);
          render(); toast(`已将回传包 ${impId} 标记为已被 ${t.snapshotId} 替代（未入评，保留去向可查）。`);
        };
      });
      const btnRetryAtt = document.getElementById("btn-retry-attempt");
      if (btnRetryAtt) btnRetryAtt.onclick = () => {
        if (!guardRunOwner("发起重试")) return;
        t.attempts ||= [];
        const n = t.attempts.length + 1;
        t.attempts.push({ id: `ATT-${t.id}-#${n}`, note: "网络超时试次技术重试（原失败 attempt 保留，不增加独立样本数）", status: "重试成功" });
        audit(`任务 ${t.id} 追加技术重试 ATT-#${n}`, "不覆写旧记录");
        render(); toast(`已追加执行尝试 #${n}（原尝试保留）。`);
      };
      const btnEntRun = document.getElementById("btn-enter-running");
      if (btnEntRun) btnEntRun.onclick = () => {
        if (!guardRunOwner("启动运行")) return;
        if (t.verdictRuleVersion === "V1.3") {
          audit(`阻断历史 V1.3 归档任务 ${t.id} 再次启动运行`, "LEGACY_ARCHIVE_READONLY / 409 阻断");
          return toast("历史 V1.3 归档冻结任务为只读，严禁再次启动或覆盖历史结论。");
        }
        if (t.tier !== "explore" && isOfflineImportMode(t)) {
          const code = hasSnapshot(t) ? "NO_NEW_IMPORT_PACKAGE / 409 阻断" : "IMPORT_MODE_NO_DIRECT_EXECUTION / 409 阻断";
          audit(`阻断外部已有记录任务 ${t.id} 虚构独立运行（已有回传包 ${t.evidenceImportId || "无"}）`, code);
          render();
          return toast(hasSnapshot(t)
            ? `外部已有记录模式禁止虚构新运行：已核验回传包 ${t.evidenceImportId} 已用于快照 ${t.snapshotId}，如需新出报请先导入并核验新的合规回传包。`
            : "外部已有记录接收模式不直接驱动被测对象执行，请完成回传包核验后直接生成评分快照。");
        }
        const dup = findDuplicateReqTask(t, t._editingReqCode !== undefined ? t._editingReqCode : t.reqCode);
        if (dup) { render(); return toast(`该需求编号与已有任务 ${dup.id} 重复，请先修改需求编号后再启动运行。`); }
        if (isReconciling(t)) return toast("上次取消运行仍有待核实的外部操作，请先完成异常对账后再启动新运行。");
        const scoreError = t.tier !== "explore" && scoringProblem(t);
        if (scoreError) return toast(scoreError);
        if (t.tier !== "explore" && isOfflineImportMode(t) && !hasVerifiedImportForTask(t)) return toast("请先导入并核验匹配本任务的外部回传记录包，再启动运行。");
        if (t.tier === "special" && !t.qaConfirmed) return toast("专项验证任务还需质量审核人（周经理）完成冻结前复核确认，暂不能启动运行。");
        if (!taskWriter(t) || (t.tier === "explore" && (!canBind(t) || planProblem(t)))) return;
        const sv = saveDraftTaskIfNeeded(true);
        if (!sv) { render(); return; }
        const nextSeq = beginRun(sv);
        if (sv.tier === "special") ensureSpecialHumanBatch(sv);
        audit(`启动任务 ${sv.id} 运行（${sv.activeRunId}）`, "运行中");
        render(); toast(nextSeq > 1 ? `已发起新一轮独立运行（${sv.activeRunId}），完成后将按冻结清单核对全部样本。` : "任务已进入运行中。");
      };
      const btnCancRun = document.getElementById("btn-cancel-run");
      if (btnCancRun) btnCancRun.onclick = () => {
        if (!guardRunOwner("取消运行")) return;
        const cancellingRunId = t.activeRunId || `RUN-${t.id}-${t.runSeq || 1}`;
        t.cancelledRunId = cancellingRunId;
        (t.attempts || []).forEach((a) => {
          if (a.id === cancellingRunId || a.status === "运行中") {
            a.status = "已取消（待异常对账核清）";
          }
        });
        t.runWaitReason = null;
        t.exploreActiveRunStartAccess = null;
        t.runStatus = "异常核查（RECONCILING）"; t.verdict = "待核查";
        state.opsReconcile.unshift({ id: `REC-0${state.opsReconcile.length + 1}`, taskId: t.id, runId: cancellingRunId, action: `任务 ${t.id} 运行中取消后的待核对外部操作`, state: "待人工核实", owner: "林工 / 运维", note: "已停止安排新任务，请核对此前操作是否生效" });
        audit(`任务 ${t.id} 取消运行（${cancellingRunId}）`, "RECONCILING · 已停止新派发，待异常对账核清");
        render(); toast("已停止安排新任务。请到异常对账台确认此前的操作是否生效，核对完成前不能重跑。");
      };
      const completeRun = () => {
        if (!guardRunOwner("完成运行并生成快照")) return;
        if (t.verdictRuleVersion === "V1.3") {
          audit(`阻断历史 V1.3 归档任务 ${t.id} 重复完成`, "LEGACY_ARCHIVE_READONLY / 409 阻断");
          render();
          return toast("历史 V1.3 归档冻结任务为只读，严禁重复完成或覆盖历史快照。");
        }
        if (t.tier !== "explore" && (t.runStatus === "已核清（可重跑）" || (t.cancelledRunId && t.activeRunId === t.cancelledRunId))) {
          const termId = t.lastReconciledRunId || t.cancelledRunId || t.activeRunId || "已取消运行";
          audit(`阻断已完成核清的已取消运行 ${t.id} 直接完成（${termId}）`, "CANCELLED_RUN_TERMINATED / 409 阻断");
          render();
          return toast(`已取消的运行（${termId}）已完成对账并终止，禁止直接完成原运行，请先点击「发起新一轮独立运行」。`);
        }
        const isImportModeEarly = isOfflineImportMode(t);
        const unconsumedImpEarly = isImportModeEarly ? findUnconsumedVerifiedImportForTask(t) : null;
        if (t.tier !== "explore" && isImportModeEarly && hasSnapshot(t) && !unconsumedImpEarly) {
          audit(`阻断外部已有记录任务 ${t.id} 凭旧回传包 ${t.evidenceImportId} 重复发版或虚构运行`, "NO_NEW_IMPORT_PACKAGE / 409 阻断");
          render();
          return toast(`外部已有记录模式禁止虚构新运行：已核验回传包 ${t.evidenceImportId} 已用于快照 ${t.snapshotId}，请先导入并核验新的合规回传包。`);
        }
        const isSameCompletedRun = t.tier !== "explore" && t.runStatus === "已完成" && hasSnapshot(t) && !(isImportModeEarly && unconsumedImpEarly) && (!t.activeRunId || t.activeRunId === t.lastCompletedRunId);
        if (isSameCompletedRun) {
          audit(`阻断已完成任务 ${t.id} 重复点击完成（保持 ${t.snapshotId} 与冻结样本不变）`, "DUPLICATE_RUN_COMPLETION / 409 阻断");
          render();
          return toast(`本次运行（${t.lastCompletedRunId || t.snapshotId}）已完成并已发布快照，重复点击不会生成新快照或改写冻结样本。`);
        }
        const dup = findDuplicateReqTask(t, t._editingReqCode !== undefined ? t._editingReqCode : t.reqCode);
        if (dup) { render(); return toast(`该需求编号与已有任务 ${dup.id} 重复，请先修改需求编号后再完成运行。`); }
        if (isReconciling(t)) return toast("上次取消运行仍有待核实的外部操作，请先完成异常对账后再完成运行。");
        const scoreError = t.tier !== "explore" && scoringProblem(t);
        if (scoreError) return toast(scoreError);
        if (t.tier !== "explore" && isImportModeEarly && !hasVerifiedImportForTask(t)) return toast("请先导入并核验匹配本任务的外部回传记录包，再完成运行并生成报告。");
        if (t.tier === "special") {
          const gaps = getSpecialAcceptanceGaps(t);
          if (gaps.length) {
            audit(`阻断专项任务 ${t.id} 缺项完成放行`, `SPECIAL_ACCEPTANCE_INCOMPLETE · ${gaps.join("；")}`);
            return toast(`专项验收条件尚未齐备，暂不能完成放行：${gaps[0]}`);
          }
        }
        if (!taskWriter(t) || (t.tier === "explore" && (!canBind(t) || planProblem(t)))) return;
        const sv = saveDraftTaskIfNeeded(true);
        if (!sv || (sv.tier !== "explore" && sv.planStatus !== "已冻结")) return;
        const isImportMode = isOfflineImportMode(sv);
        const isLegitRerun = sv.tier !== "explore" && sv.snapshots.length > 0;
        if (sv.tier !== "explore" && !sv.frozenSamplesManifest?.length)
          return toast("冻结清单缺失，不能生成报告。请重新核对方案。");
        if (isImportMode && isLegitRerun) {
          const newImp = findUnconsumedVerifiedImportForTask(sv);
          if (!newImp) {
            audit(`阻断外部已有记录任务 ${sv.id} 无新包增版`, "NO_NEW_IMPORT_PACKAGE / 409 阻断");
            render();
            return toast(`无新增已核验外部回传包，禁止对 ${sv.id} 重复发版。`);
          }
          const verifyId = `IMP-VERIFY-${newImp.id}`;
          sv.evidenceImportId = newImp.id;
          sv.selectedImportId = null;
          sv.consumedImportIds = Array.from(new Set([...(sv.consumedImportIds || []), newImp.id]));
          sv.runStatus = "已完成";
          sv.runWaitReason = null;
          sv.cleanStatus = "不适用（外部已有记录）";
          sv.activeRunId = null;
          sv.lastCompletedRunId = null;
          const prevSnapSamples = sv.snapshots.at(-1)?.samples || sv.samples || [];
          sv.samples = buildSamplesFromImportPackage(sv, newImp, prevSnapSamples);
          recomputeTaskVerdict(sv);
          publishSnapshot(sv, `新外部回传包核验入评（${newImp.id} · ${newImp.flowId} · 摘要 ${newImp.digest}）`, {
            triggerType: "import_package_verify",
            incrementAutoAttempt: true,
            importFlowId: newImp.flowId,
            importVerifyId: verifyId,
            importDigest: newImp.digest,
          });
          (sv.importVerifyRecords ||= []).push({
            id: verifyId,
            importId: newImp.id,
            flowId: newImp.flowId,
            digest: newImp.digest,
            outcome: newImp.recordOutcome || "pass",
            snapshotId: sv.snapshotId,
            note: `新外部回传包 ${newImp.id}（${newImp.flowId} · 摘要 ${newImp.digest}）核验入评（不虚构平台执行）`,
            status: "已采信入评",
          });
          audit(`任务 ${sv.id} 新外部回传包 ${newImp.id} 核验入评完成`, `发布新快照 ${sv.snapshotId}（流水号 ${newImp.flowId} · 摘要 ${newImp.digest} · ${sv.verdict}）`);
          state.wizardStep = 6; render();
          return toast(`已基于新核验外部回传包 ${newImp.id} 发布新快照 ${sv.snapshotId}。`);
        }
        let curRunId = isImportMode ? null : (sv.activeRunId || `RUN-${sv.id}-${sv.runSeq || (isLegitRerun ? 2 : 1)}`);
        if (!isImportMode) {
          if (sv.tier === "explore" && sv.runStatus === "已完成" && (!sv.exploreActiveRunStartAccess || sv.exploreActiveRunStartAccess.runId !== sv.activeRunId)) {
            sv.runSeq = (sv.runSeq || 1) + 1;
            curRunId = `RUN-${sv.id}-${sv.runSeq}`;
            sv.activeRunId = curRunId;
            (sv.attempts ||= []).push({ id: curRunId, note: "发起新一轮探索运行并完成", status: "运行中" });
          } else {
            sv.runSeq = sv.runSeq || (isLegitRerun ? 2 : 1);
            sv.activeRunId = curRunId;
          }
        } else {
          sv.activeRunId = null;
          sv.lastCompletedRunId = null;
        }
        syncExploreMidRunTransitions(sv);
        sv.runStatus = "已完成";
        sv.runWaitReason = null;
        sv.cleanStatus = isImportMode ? "不适用（外部已有记录）" : "已清理";
        // Historical readback runs use the seeded evidence rules below.
        const frozenRun = sv.tier !== "explore" && !isImportMode && !sv.seededEvidence;
        if (isLegitRerun && !frozenRun) {
          // Real rerun on an already-frozen task MUST preserve frozen sample scope & denominator AND require fresh per-run independent readback evidence (never reuse prior round's evidence)!
          const latestFrozen = sv.snapshots.at(-1)?.samples || sv.frozenSamplesManifest || sv.samples || [];
          const manifestById = new Map((sv.frozenSamplesManifest || []).map((m) => [m.id, m]));
          sv.samples = structuredClone(latestFrozen).map((s) => {
            const mf = manifestById.get(s.id);
            const needsPerRunEvidence = Boolean(
              s.requiresIndependentReadback ||
              mf?.requiresIndependentReadback ||
              s.id === "OBS-004" ||
              (mf && mf.validity === "UNKNOWN" && !(mf.source || "").includes("人工") && !(s.source || "").includes("人工"))
            );
            if (needsPerRunEvidence && s.evidenceRunId !== curRunId) {
              return {
                ...s,
                prevScore: s.currScore,
                currScore: "UNKNOWN",
                validity: "UNKNOWN",
                diffType: "missing",
                requiresIndependentReadback: true,
                evidenceRunId: null,
                reason: `本次独立运行（${curRunId}）尚未取得独立归档回读证据，暂不能放行（历史运行证据不可跨运行复用）。请补录本次运行的归档记录后重新评分。`,
                evidence: `仅收到本次运行（${curRunId}）生成端回执，待归档服务针对本次运行独立回读（历史轮次证据不可复用）`,
              };
            }
            return s;
          });
          sv.lastCompletedRunId = curRunId;
          const runRec = (sv.attempts || []).find((a) => a.id === curRunId);
          if (runRec) runRec.status = "已完成（按冻结清单逐项核对）";
          recomputeTaskVerdict(sv);
          publishSnapshot(sv, `独立重跑完成（${curRunId} · 沿用冻结清单核对，独立回读项按本次运行逐项核验）`, { triggerType: "rerun", incrementAutoAttempt: true });
          audit(`任务 ${sv.id} 独立重跑完成（${curRunId}）`, `发布新快照 ${sv.snapshotId}（自动执行 #${sv.autoScoreAttempt} · ${sv.verdict}）`);
          state.wizardStep = 6; render();
          return toast(`独立重跑（${curRunId}）已完成并发布新快照 ${sv.snapshotId}（严格保留原冻结样本与分母，历史回读证据未跨运行复用）。`);
        }
        let firstMatchedImp = null;
        let firstVerifyId = null;
        if (sv.tier !== "explore") sv.samples = [];
        if (isImportMode) {
          const matchedImp = findUnconsumedVerifiedImportForTask(sv) || findVerifiedImportForTask(sv);
          if (!matchedImp) {
            sv.runStatus = "未开始";
            audit(`运行拦截 ${sv.id} 缺匹配回传包`, "IMPORT_MISSING");
            return toast("未找到匹配当前任务配置与对象版本的已核验外部回传包，请先完成导入和核验。");
          }
          firstMatchedImp = matchedImp;
          firstVerifyId = `IMP-VERIFY-${matchedImp.id}`;
          sv.evidenceImportId = matchedImp.id;
          sv.selectedImportId = null;
          sv.consumedImportIds = Array.from(new Set([...(sv.consumedImportIds || []), matchedImp.id]));
          sv.activeRunId = null;
          sv.lastCompletedRunId = null;
          sv.samples = buildSamplesFromImportPackage(sv, matchedImp, []);
        } else if (frozenRun) {
          sv.samples = scoreFrozenRun(sv, curRunId, by("omit-rag-receipt")?.checked);
        }
        if (sv.tier === "explore" && !sv.samples.length) {
          if (sv.datasetId) sv.samples.push({ id: "SMP-NEW-01", source: "数据集样本", title: "常规样本主链路验证", prevScore: "不通过", currScore: "通过", diffType: "fixed", validity: "有效", reason: "全部必测指标达标。", evidence: `运行回执 #${curRunId || "RUN-NEW-01"}` });
          if (sv.caseSetId) sv.samples.push({ id: "CASE-NEW-01", source: "用例集成员（自动）", title: "固定用例集回归检查", prevScore: "通过", currScore: "通过", diffType: "unchanged", validity: "有效", reason: "结构与事实全部通过。", evidence: `检查包回执 #CHK-${curRunId || "01"}` });
        }
        if (sv.tier === "special") {
          const specHb = findSpecialHumanBatch(sv);
          const roundNum = specHb?.round || 1;
          const specVerdict = specHb ? (specHb.arbiterVerdict || specHb.rater1Verdict || "通过") : "通过";
          const specFail = specVerdict.includes("不通过");
          sv.samples.push({
            id: "SPEC-BLIND-01",
            source: "用例集成员（专项全量双盲）",
            title: "专项全量双盲与跨环境联合验收核验",
            prevScore: "无",
            currScore: specFail ? `不通过（第 ${roundNum} 轮专项双盲${specHb?.arbiterName ? "仲裁" : ""}锁定）` : `通过（第 ${roundNum} 轮专项双盲＋跨环境联合验收通过）`,
            diffType: specFail ? "regressed" : "unchanged",
            validity: "有效",
            reason: `P07 专项双盲批次 ${specHb?.id || "—"}（第 ${roundNum} 轮）锁定结论「${specVerdict}」${specFail ? "，计入强制失败" : ""}，跨环境联合验收签认人：${sv.specialCrossEnvBy || "—"}。`,
            evidence: `P07 ${specHb?.id || "—"}（第 ${roundNum} 轮｜一评 ${specHb?.rater1Verdict} / 二评 ${specHb?.rater2Verdict} / 仲裁 ${specHb?.arbiterVerdict || "一致"} / 锁定 ${specHb?.lockedBy}）＋ 跨环境验收（${sv.specialCrossEnvBy}）`,
          });
        }
        if (sv.tier === "explore") {
          sv.samples.forEach(sample => { sample.validity = "有效（非正式）"; });
          const finalRunId = sv.activeRunId || curRunId;
          const completedSnap = captureExploreAccessState(sv, finalRunId);
          const startSnap = (sv.exploreActiveRunStartAccess && sv.exploreActiveRunStartAccess.runId === finalRunId)
            ? sv.exploreActiveRunStartAccess
            : completedSnap;
          const transitions = startSnap.transitions || [];
          const changedDuringRun = (startSnap.hadAccessGap !== completedSnap.hadAccessGap) ||
            (startSnap.verifiedModes.join("|") !== completedSnap.verifiedModes.join("|"));
          sv.exploreRunAccessSnapshot = {
            runId: finalRunId,
            objectId: startSnap.objectId,
            objectVersion: startSnap.objectVersion,
            reqMode: startSnap.reqMode,
            executorId: startSnap.executorId,
            startedAtHadAccessGap: startSnap.hadAccessGap,
            startedAtVerifiedModes: [...startSnap.verifiedModes],
            startedAtGapKind: startSnap.gapKind,
            startedAtGapSummary: startSnap.gapSummary,
            completedAtHadAccessGap: completedSnap.hadAccessGap,
            completedAtVerifiedModes: [...completedSnap.verifiedModes],
            completedAtGapKind: completedSnap.gapKind,
            completedAtGapSummary: completedSnap.gapSummary,
            changedDuringRun,
            midRunTransitions: transitions,
            hadMidRunRoundTrip: transitions.length >= 3 && startSnap.hadAccessGap === completedSnap.hadAccessGap,
            startHadAccessGap: startSnap.hadAccessGap,
            completedHadAccessGap: completedSnap.hadAccessGap,
            midRunAccessChanged: startSnap.hadAccessGap !== completedSnap.hadAccessGap,
            midRunChangeType: startSnap.hadAccessGap && !completedSnap.hadAccessGap
              ? "VERIFIED_MID_RUN"
              : (!startSnap.hadAccessGap && completedSnap.hadAccessGap ? "REGRESSED_MID_RUN" : (changedDuringRun ? "MODES_CHANGED_MID_RUN" : null)),
            verifiedModesAtRun: [...startSnap.verifiedModes],
            hadAccessGap: startSnap.hadAccessGap,
            gapKind: startSnap.gapKind,
            gapSummary: startSnap.gapSummary,
          };
          sv.exploreActiveRunStartAccess = null;
        }
        if (!isImportMode) {
          sv.lastCompletedRunId = sv.activeRunId || curRunId;
          const firstRunRec = (sv.attempts || []).find((a) => a.id === sv.lastCompletedRunId);
          if (firstRunRec) firstRunRec.status = "已完成";
        }
        recomputeTaskVerdict(sv);
        publishSnapshot(sv, isImportMode && firstMatchedImp ? `外部回传包核验入评（${firstMatchedImp.id} · ${firstMatchedImp.flowId} · 摘要 ${firstMatchedImp.digest}）` : "运行完成", {
          triggerType: isImportMode ? "import_package_verify" : isLegitRerun ? "rerun" : "initial_run",
          incrementAutoAttempt: isLegitRerun,
          importFlowId: firstMatchedImp?.flowId || null,
          importVerifyId: firstVerifyId,
          importDigest: firstMatchedImp?.digest || null,
        });
        if (frozenRun) audit("按冻结清单完成运行 " + curRunId, sv.snapshotId + " · " + sv.verdict);
        if (isImportMode && firstMatchedImp) {
          // Only mark pre-seeded earlier fixture packages (e.g. IMP-ZX-20261213-01) as explicitly superseded when a newer round is adopted on first publish; never silently consume user-imported packages!
          findVerifiedImportsForTask(sv).forEach((other) => {
            if (other.id !== firstMatchedImp.id && other.preSeeded && !(sv.consumedImportIds || []).includes(other.id)) {
              sv.supersededImportMap ||= {};
              sv.supersededImportMap[other.id] = {
                byImportId: firstMatchedImp.id,
                snapshotId: sv.snapshotId,
                reason: "首次入评已采信更新的核验回传包（原预置旧包未入评）",
              };
            }
          });
          (sv.importVerifyRecords ||= []).push({
            id: firstVerifyId,
            importId: firstMatchedImp.id,
            flowId: firstMatchedImp.flowId,
            digest: firstMatchedImp.digest,
            outcome: firstMatchedImp.recordOutcome || "pass",
            snapshotId: sv.snapshotId,
            note: `外部回传包 ${firstMatchedImp.id}（${firstMatchedImp.flowId} · 摘要 ${firstMatchedImp.digest}）首次核验入评（不虚构平台执行）`,
            status: "已采信入评",
          });
        }
        state.wizardStep = 6; render(); toast(sv.tier === "explore" ? "探索完成，仅供非正式参考。" : "运行与评分完成，已生成不可变结果快照！");
      };
      const btnSR = document.getElementById("btn-start-run"); if (btnSR) btnSR.onclick = completeRun;
      const btnFR = document.getElementById("btn-finish-run"); if (btnFR) btnFR.onclick = completeRun;
      const btnGoMan = document.getElementById("btn-go-manual-todo"); if (btnGoMan) btnGoMan.onclick = () => { state.evalTab = "human_eval"; state.activeTaskId = null; render(); };
      const btnProm = document.getElementById("btn-promote-formal"); if (btnProm) btnProm.onclick = () => selectTier(t, "formal");
      const btnGoCi = document.getElementById("btn-goto-ci-gate");
      if (btnGoCi) btnGoCi.onclick = () => { window.AI_EVAL_EXT_MODULE.getState().p08SelectedTaskId = t.id; navigateToPage("P08-UI-07"); };
      const btnDelSim = document.getElementById("btn-delivery-sim");
      if (btnDelSim) btnDelSim.onclick = () => {
        t.deliveryReceipt = "外部回调超时 → 已核实对端未收到 → 按原幂等键重推成功（质量快照未回滚）";
        audit(`核查并幂等重推报告交付 ${t.snapshotId}`, "已送达（质量结论未变）");
        render(); toast("已按 §9.3 核实回执并幂等重推，质量快照保持不变！");
      };
      main.querySelectorAll("[data-view-evidence]").forEach((b) => { b.onclick = () => openEvidenceModal(t.samples[Number(b.dataset.viewEvidence)]); });
      main.querySelectorAll("[data-recycle-sample]").forEach((b) => { b.onclick = () => openRecycleModal(t.id, t.samples[Number(b.dataset.recycleSample)].title); });
      const boundId = t.snapshotId;
      const exportBtn = document.getElementById("snapshot-export");
      if (exportBtn) exportBtn.onclick = () => exportSnapshot(t, boundId);
      main.querySelectorAll("[data-supplement]").forEach((b) => {
        b.onclick = () => supplementEvidence(t, Number(b.dataset.supplement));
      });
      const btnAcc = document.getElementById("btn-save-acceptance");
      if (btnAcc) btnAcc.onclick = () => {
        if (!hasSnapshot(t) || isTaskRevoked(t.id) || boundId !== t.snapshotId || !ownsTask(t, "bizOwner") || getTaskActiveRunRestriction(t))
          return toast("快照、运行或验收权限已变化，不能保存。");
        const dec = document.getElementById("acc-decision").value;
        if (t.verdict !== "通过") {
          if (dec === "接受") return toast("当前客观质量结论非「通过」，禁止直接选「接受」！");
          const ack = document.getElementById("acc-ack-nonpass");
          if (!ack?.checked) return toast("请先勾选「已知悉当前客观质量结论为非通过状态」后再保存验收决定！");
        }
        t.acceptanceDecision = dec;
        t.acceptanceNote = document.getElementById("acc-note").value.trim();
        t.acceptanceBy = getRoleObj().name;
        t.acceptanceSnapshotId = boundId;
        (t.acceptances ||= []).push({ snapshotId: boundId, actor: t.acceptanceBy, decision: dec, note: t.acceptanceNote });
        audit("业务验收 " + boundId, dec);
        render(); toast(`已以 ${t.acceptanceBy} 身份保存验收：${t.acceptanceDecision}`);
      };
    }
    // Admin P13-04 Migration & Bindings, P14-03 Filters, Ops Reconcile, Roadmap
    const btnJumpRM = document.getElementById("btn-jump-rm"); if (btnJumpRM) btnJumpRM.onclick = () => { state.topModule = "roadmap"; render(); };
    const btnRmScope = document.getElementById("btn-rm-toggle-scope");
    if (btnRmScope) btnRmScope.onclick = () => {
      state.roadmapScope = state.roadmapScope === "all89" ? "58" : "all89";
      state.roadmapFilterMod = state.roadmapFilterStatus = "ALL";
      render();
    };
    main.querySelectorAll("[data-rm-open]").forEach((b) => { b.onclick = () => navigateToPage(b.dataset.rmOpen); });
    const btnBindNew = document.getElementById("btn-open-bind-new"); if (btnBindNew) btnBindNew.onclick = () => openBindMembersModal(null);
    main.querySelectorAll("[data-edit-bind]").forEach((b) => { b.onclick = () => openBindMembersModal(Number(b.dataset.editBind)); });
    main.querySelectorAll("[data-toggle-bind]").forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.toggleBind);
        const bind = state.taskBindings[idx];
        if (bind.active) {
          openRevokeModal(idx);
        } else {
          bind.active = true;
          state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `恢复任务 ${bind.taskId} 访问绑定`, outcome: "已生效" });
          render(); toast("已恢复绑定并记入审计日志。");
        }
      };
    });
    const p13Task = document.getElementById("p13-mig-task");
    if (p13Task) p13Task.onchange = (e) => { state.p13MigTargetTask = e.target.value; state.p13MigPreviewMeta = null; render(); };
    const p13Pack = document.getElementById("p13-mig-pack");
    if (p13Pack) p13Pack.onchange = (e) => { state.p13MigTargetPack = e.target.value; state.p13MigPreviewMeta = null; render(); };
    const p13Reason = document.getElementById("p13-mig-reason");
    if (p13Reason) p13Reason.oninput = (e) => { state.p13MigReason = e.target.value; };
    const p13PrevBtn = document.getElementById("btn-p13-mig-preview");
    if (p13PrevBtn) p13PrevBtn.onclick = () => {
      const tid = document.getElementById("p13-mig-task")?.value;
      const toPack = document.getElementById("p13-mig-pack")?.value || state.p13MigTargetPack;
      const tk = getTask(tid);
      const bd = tk ? state.taskBindings.find((b) => b.taskId === tk.id) : null;
      if (!tk || !isTaskMigratable(tk) || !bd) return toast("仅支持对未冻结且未在途任务预览迁移。");
      state.p13MigTargetTask = tid;
      state.p13MigTargetPack = toPack;
      state.p13MigPreviewMeta = { taskId: tid, toPack, fingerprint: computeMigPreviewFingerprint(tk, bd), at: clock() };
      const msg = `<strong>迁移影响预览（${esc(tid)} → ${esc(toPack)}）：</strong>权限条款变化：${esc(bd.pack)} → ${esc(toPack)}；受影响流程节点：保持内网受控节点隔离；待办影响：当前待办保持可追踪；确认状态差异：业务确认（${tk.bizConfirmed ? "已确认·迁移后需复核" : "待确认"}）／技术确认（${tk.techConfirmed ? "已确认·迁移后需复核" : "待确认"}）。`;
      if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.getState().p13MigPreview = msg;
      render(); toast("已生成迁移影响差异预览。");
    };
    const p13ApplyBtn = document.getElementById("btn-p13-mig-apply");
    if (p13ApplyBtn) p13ApplyBtn.onclick = () => {
      if (!roleIs("admin")) return toast(denied);
      const tid = state.p13MigTargetTask || document.getElementById("p13-mig-task")?.value;
      const toPack = state.p13MigTargetPack;
      const reason = (document.getElementById("p13-mig-reason")?.value || state.p13MigReason || "").trim();
      if (!reason) return toast("请先填写迁移原因（审计必填）！");
      const tk = getTask(tid);
      const bd = tk ? state.taskBindings.find((b) => b.taskId === tk.id) : null;
      if (!tk || !bd || !isTaskMigratable(tk)) return toast("目标任务已不可迁移。");
      const liveFp = computeMigPreviewFingerprint(tk, bd);
      if (!state.p13MigPreviewMeta || state.p13MigPreviewMeta.taskId !== tid || state.p13MigPreviewMeta.toPack !== toPack || state.p13MigPreviewMeta.fingerprint !== liveFp) {
        audit(`权限包迁移预览过期拦截 ${tid}`, "PREVIEW_STALE");
        render(); return toast("目标任务状态自预览后已变化，请重新预览后再提交迁移。");
      }
      const oldPack = bd.pack;
      bd.pack = toPack;
      clearConfirmations(tk);
      state.p13MigPreviewMeta = null;
      state.p13MigReason = "";
      state.lastMigration = {tid,toPack};
      audit(`任务权限包迁移 ${tid}`, `${oldPack} → ${toPack}（原因：${reason}）`);
      render(); toast(`已完成 ${tid} 权限包迁移至 ${toPack} 并记入审计。`);
    };
    const p14Cat = document.getElementById("p14-usage-cat");
    if (p14Cat) p14Cat.onchange = (e) => { state.p14UsageFilter.cat = e.target.value; render(); };
    const p14Reset = document.getElementById("p14-usage-empty-reset");
    if (p14Reset) p14Reset.onclick = () => {
      state.p14UsageFilter = { cat: "ALL" };
      state.usageFilterTask = ""; state.usageFilterStatus = "";
      render();
    };
    main.querySelectorAll("[data-resolve-rec]").forEach((b) => {
      b.onclick = () => {
        const rec = state.opsReconcile[Number(b.dataset.resolveRec)];
        rec.state = "已核清";
        if (rec.taskId) {
          const tk = getTask(rec.taskId);
          if (tk && tk.activeRunId === rec.runId && isReconciling(tk)) {
            (tk.attempts || []).forEach((a) => {
              if (a.id === rec.runId || a.status === "运行中" || (a.status || "").includes("待异常对账")) {
                a.status = "已取消并核清（已终止，不可继续完成）";
              }
            });
            tk.activeRunId = null;
            tk.lastReconciledRunId = rec.runId;
            if (tk.runStatus === "异常核查（RECONCILING）") {
              tk.runStatus = "已核清（可重跑）";
            }
          }
        }
        state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `完成异常对账 ${rec.id}（${rec.runId}）`, outcome: "已核清（原运行已终止，需重新发起新运行）" });
        render(); toast("异常对账已核清，原已取消运行已终止，请发起新一轮独立运行！");
      };
    });
    const openPermRequestModal = (presetTaskId = "") => {
      dialog("申请权限变更／催办平台管理员（UX-09）", `
        <div class="alert alert-info" style="margin-bottom:8px;"><div>提交后将通知当前${esc(roleTitleById("admin"))}（${esc(roleNameById("admin"))}）处理并写入只追加审计日志，不会绕过权限门禁直接改权。</div></div>
        <label class="field"><span>关联任务编号（选填）</span><input id="pr-task" type="text" value="${esc(presetTaskId || "")}" placeholder="选填，如本人参与的任务编号；留空表示全局域申请" /></label>
        ${select("pr-type", "申请类型", ["变更任务责任人", "申请任务只读/评测访问权限", "催办管理员处理待审权限变更"], "变更任务责任人", true)}
        ${input("pr-reason", "申请说明与交接依据", "", "text", true)}
      `, "提交申请并写审计", () => {
        const reason = val("pr-reason").trim();
        if (!reason) return fieldErr("pr-reason", "请填写申请说明与交接依据");
        const req = {
          id: uid("PRM"),
          actorRoleId: getRoleObj().id,
          actor: `${getRoleObj().name}（${getRoleObj().title}）`,
          taskId: val("pr-task").trim() || "全局域",
          type: val("pr-type"),
          reason,
          status: `待${roleNameById("admin")}（${roleTitleById("admin")}）处理`,
          time: clock(),
        };
        (state.permChangeRequests ||= []).unshift(req);
        audit(`发起权限变更/催办申请 ${req.id}`, `${req.taskId} · ${req.type} · ${reason}`);
        done(`已提交申请 ${req.id} 并通知${roleNameById("admin")}（${roleTitleById("admin")}）处理。`);
      });
    };
    const btnReqPerm = document.getElementById("btn-request-perm-change");
    if (btnReqPerm) btnReqPerm.onclick = () => openPermRequestModal("");
    main.querySelectorAll("[data-req-bind-task]").forEach((b) => { b.onclick = () => openPermRequestModal(b.dataset.reqBindTask); });
    const rmMod = document.getElementById("rm-mod"); if (rmMod) rmMod.onchange = (e) => { state.roadmapFilterMod = e.target.value; render(); };
    const rmStatus = document.getElementById("rm-status"); if (rmStatus) rmStatus.onchange = (e) => { state.roadmapFilterStatus = e.target.value; render(); };
    // Bind AIEV-104 extended 89-page interactive module events
    if (window.AI_EVAL_EXT_MODULE && typeof window.AI_EVAL_EXT_MODULE.bindEvents === "function") {
      window.AI_EVAL_EXT_MODULE.bindEvents(main, extCtx());
    }
  }
  let _suppressHashSync = false;
  let _lastValidHash = "";
  function buildCurrentHash() {
    if (state.topModule === "eval" && state.evalTab === "tasks" && window.AI_EVAL_SELF_SERVICE && window.AI_EVAL_SELF_SERVICE.getActiveExploreRunId()) {
      return `#/eval/explore-runs/${encodeURIComponent(window.AI_EVAL_SELF_SERVICE.getActiveExploreRunId())}`;
    }
    if (state.topModule === "eval" && state.evalTab === "tasks" && state.isCreatingDraft && state.draftForm) {
      return `#/eval/tasks/new/step/${state.wizardStep || 1}`;
    }
    if (state.topModule === "eval" && state.evalTab === "tasks" && !state.isCreatingDraft && state.activeTaskId) {
      const tk = getTask(state.activeTaskId);
      if (tk && state.wizardStep === 6 && tk.snapshotId) {
        return `#/eval/tasks/${encodeURIComponent(tk.id)}/snapshot/${encodeURIComponent(tk.snapshotId)}`;
      }
      return `#/eval/tasks/${encodeURIComponent(state.activeTaskId)}/step/${state.wizardStep || 1}`;
    }
    if (state.topModule === "eval") {
      if (state.evalTab === "runs") return `#/eval/runs/${state.runsSub || "global"}`;
      return `#/eval/${state.evalTab || "tasks"}`;
    }
    if (state.topModule === "objects" || (state.topModule === "assets" && state.assetCat === "objects")) {
      const base = (window.AI_EVAL_SELF_SERVICE && window.AI_EVAL_SELF_SERVICE.isQuickConnectOpen())
        ? "#/assets/objects/connect"
        : "#/objects";
      if (state.activeAssetDetail && state.activeAssetDetail.cat === "objects" && state.activeAssetDetail.id) {
        const qs = new URLSearchParams({ assetId: state.activeAssetDetail.id, ...(state.activeAssetDetail.version ? { ver: state.activeAssetDetail.version } : {}) });
        return `${base}?${qs.toString()}`;
      }
      return base;
    }
    if (state.topModule === "assets") {
      const cat = state.assetCat || "cases";
      const sub = state.assetSub || "casesets";
      const base = `#/assets/${cat}/${sub}`;
      if (state.activeAssetDetail && state.activeAssetDetail.cat === cat && state.activeAssetDetail.sub === sub && state.activeAssetDetail.id) {
        const qs = new URLSearchParams({ assetId: state.activeAssetDetail.id, ...(state.activeAssetDetail.version ? { ver: state.activeAssetDetail.version } : {}) });
        return `${base}?${qs.toString()}`;
      }
      return base;
    }
    if (state.topModule === "quality") {
      if (state.qualityTab === "specialists") return `#/quality/specialists/${state.specSub || "P03-UI-01"}`;
      return `#/quality/${state.qualityTab || "compare"}/${state.qualitySub?.[state.qualityTab || "compare"] || ""}`;
    }
    if (state.topModule === "admin") {
      if (state.adminTab === "ops" && state.adminSub && state.adminSub.ops === "P15-EGRESS") return "#/admin/ops/egress";
      return `#/admin/${state.adminTab || "permissions"}/${state.adminSub?.[state.adminTab || "permissions"] || ""}`;
    }
    if (state.topModule === "roadmap") return "#/roadmap";
    return state.overviewTab === "collab" ? "#/overview/collab" : "#/overview";
  }
  function syncHashFromState(replace = false) {
    if (_suppressHashSync) return;
    const nextHash = buildCurrentHash();
    if (!nextHash || location.hash === nextHash) {
      _lastValidHash = nextHash;
      return;
    }
    _lastValidHash = nextHash;
    try {
      if (replace) history.replaceState({ hash: nextHash }, "", nextHash);
      else history.pushState({ hash: nextHash }, "", nextHash);
    } catch {
      try { location.hash = nextHash; } catch {}
    }
  }
  function applyRouteFromHash(rawHash) {
    const clean = String(rawHash || location.hash || "").replace(/^#\/?/, "");
    if (!clean) return false;
    const [pathPart, queryPart = ""] = clean.split("?");
    const queryParams = new URLSearchParams(queryPart);
    const qAssetId = queryParams.get("assetId") || "";
    const qAssetVer = queryParams.get("ver") || "";
    const parts = pathPart.split("/").map((p) => decodeURIComponent(p));
    state.deepLinkError = null;
    state.pendingAssetTarget = null;
    state.activeAssetDetail = null;
    state.caseSetVersionMismatch = null;
    if (parts[0] === "cold-start") {
      state = createColdStartState();
      if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.reset();
      return true;
    }
    if (parts[0] === "overview") {
      state.topModule = "overview";
      state.overviewTab = parts[1] === "collab" ? "collab" : "summary";
      return true;
    }
    if (parts[0] === "roadmap") {
      state.topModule = "roadmap";
      return true;
    }
    if (parts[0] === "eval") {
      state.topModule = "eval";
      if (parts[1] === "explore-runs" && parts[2] && window.AI_EVAL_SELF_SERVICE) {
        state.evalTab = "tasks";
        state.activeTaskId = null;
        state.isCreatingDraft = false;
        window.AI_EVAL_SELF_SERVICE.setActiveExploreRunId(parts[2]);
        return true;
      }
      if (window.AI_EVAL_SELF_SERVICE) window.AI_EVAL_SELF_SERVICE.setActiveExploreRunId(null);
      if (parts[1] === "tasks" && parts[2]) {
        const tid = parts[2];
        if (tid === "new") {
          state.evalTab = "tasks";
          if (state.draftForm) {
            state.isCreatingDraft = true;
            state.activeTaskId = null;
            state.wizardStep = parts[3] === "step" ? Math.min(6, Math.max(1, Number(parts[4]) || 1)) : 1;
          } else {
            state.isCreatingDraft = false;
            state.activeTaskId = null;
          }
          return true;
        }
        const tk = getTask(tid);
        if (!tk) {
          state.evalTab = "tasks";
          state.activeTaskId = null;
          state.isCreatingDraft = false;
          state.deepLinkError = { code: "NOT_FOUND_404", title: "深链目标不存在或已失效", detail: `未找到编号为 ${tid} 的已保存评测任务（仅在浏览器内存中的未保存草稿不支持跨会话直达）。` };
          return true;
        }
        if (!canViewTask(tk, getRoleObj())) {
          state.evalTab = "tasks";
          state.activeTaskId = null;
          state.isCreatingDraft = false;
          audit(`深链重鉴权拦截（${getRoleObj().name}）`, "PERMISSION_DENIED / 403（未暴露任务名与内容）");
          state.deepLinkError = { code: "PERMISSION_DENIED", title: "深链访问被拒绝（403）", detail: "您当前身份无权访问该链接对应的记录，受限任务名称、快照编号与样本内容均已严格隐藏。请联系平台管理员核查授权。" };
          return true;
        }
        if (parts[3] === "snapshot" && parts[4]) {
          const snapId = parts[4];
          const hasSnap = (tk.snapshots || []).some((s) => s.id === snapId) || tk.snapshotId === snapId;
          if (!hasSnap) {
            state.evalTab = "tasks";
            state.activeTaskId = null;
            state.isCreatingDraft = false;
            state.deepLinkError = { code: "SNAPSHOT_NOT_FOUND", title: "报告快照链接已失效", detail: `任务 ${tid} 中未找到快照 ${snapId}，请从任务列表核对最新已发布快照。` };
            return true;
          }
          state.evalTab = "tasks";
          state.activeTaskId = tk.id;
          state.isCreatingDraft = false;
          state.wizardStep = 6;
          return true;
        }
        const stNum = parts[3] === "step" ? Math.min(6, Math.max(1, Number(parts[4]) || 1)) : resumeStep(tk);
        state.evalTab = "tasks";
        state.activeTaskId = tk.id;
        state.isCreatingDraft = false;
        state.wizardStep = stNum;
        return true;
      }
      if (parts[1] === "specialists") {
        state.topModule = "quality";
        state.qualityTab = "specialists";
        state.activeTaskId = null;
        state.isCreatingDraft = false;
        return true;
      }
      state.evalTab = ["tasks", "runs", "human_eval"].includes(parts[1]) ? parts[1] : "tasks";
      if (state.evalTab === "runs" && parts[2] && ["global", "ledger", "scorejobs", "cleanup"].includes(parts[2])) {
        state.runsSub = parts[2];
      }
      state.activeTaskId = null;
      state.isCreatingDraft = false;
      return true;
    }
    if (parts[0] === "objects") {
      state.topModule = "objects";
      state.assetCat = "objects";
      if (parts[1] === "connect" && window.AI_EVAL_SELF_SERVICE) {
        window.AI_EVAL_SELF_SERVICE.setQuickConnectOpen(true);
      } else if (window.AI_EVAL_SELF_SERVICE) {
        window.AI_EVAL_SELF_SERVICE.setQuickConnectOpen(false);
      }
      if (qAssetId) {
        state.pendingAssetTarget = { cat: "objects", sub: "connect", id: qAssetId, version: qAssetVer };
        state.activeAssetDetail = { cat: "objects", sub: "connect", id: qAssetId, version: qAssetVer };
      }
      return true;
    }
    if (parts[0] === "calibrations") {
      state.topModule = "assets";
      state.assetCat = "scoring";
      state.assetSub = "calibration";
      return true;
    }
    if (parts[0] === "assets") {
      if (parts[1] === "objects") {
        state.topModule = "objects";
        state.assetCat = "objects";
        if (parts[2] === "connect" && window.AI_EVAL_SELF_SERVICE) {
          window.AI_EVAL_SELF_SERVICE.setQuickConnectOpen(true);
        } else if (window.AI_EVAL_SELF_SERVICE) {
          window.AI_EVAL_SELF_SERVICE.setQuickConnectOpen(false);
        }
        if (qAssetId) {
          state.pendingAssetTarget = { cat: "objects", sub: "connect", id: qAssetId, version: qAssetVer };
          state.activeAssetDetail = { cat: "objects", sub: "connect", id: qAssetId, version: qAssetVer };
        }
        return true;
      }
      state.topModule = "assets";
      if (parts[1]) state.assetCat = parts[1];
      if (window.AI_EVAL_SELF_SERVICE) window.AI_EVAL_SELF_SERVICE.setQuickConnectOpen(false);
      if (parts[2]) state.assetSub = parts[2];
      if (qAssetId) {
        state.pendingAssetTarget = { cat: state.assetCat, sub: state.assetSub, id: qAssetId, version: qAssetVer };
        state.activeAssetDetail = { cat: state.assetCat, sub: state.assetSub, id: qAssetId, version: qAssetVer };
        if (state.assetCat === "cases" && state.assetSub === "casesets") {
          const targetCs = findAssetByIdAndVersion(state.caseSets, qAssetId, qAssetVer);
          if (targetCs) {
            state.selectedCaseSetId = targetCs.id;
            state.caseSetVersionMismatch = null;
          } else {
            state.selectedCaseSetId = null;
            state.caseSetVersionMismatch = { id: qAssetId, version: qAssetVer };
          }
        }
      }
      return true;
    }
    if (parts[0] === "quality") {
      state.topModule = "quality";
      if (parts[1]) state.qualityTab = parts[1];
      if (state.qualityTab === "specialists" && parts[2]) {
        state.specSub = parts[2];
        state.specGroup = parts[2].startsWith("P04") ? "p04" : parts[2].startsWith("P05") ? "p05" : "p03";
      } else if (parts[2] && state.qualitySub) {
        state.qualitySub[state.qualityTab] = parts[2];
      }
      return true;
    }
    if (parts[0] === "admin") {
      state.topModule = "admin";
      state.adminOpen = true;
      if (parts[1]) state.adminTab = parts[1];
      if (parts[1] === "ops" && (parts[2] === "egress" || parts[2] === "P15-EGRESS")) {
        if (state.adminSub) state.adminSub.ops = "P15-EGRESS";
      } else if (parts[2] && state.adminSub) {
        state.adminSub[state.adminTab] = parts[2];
      }
      return true;
    }
    state.deepLinkError = { code: "INVALID_ROUTE", title: "深链地址无效", detail: `无法识别路径 #/${clean}，请返回工作台或任务台账。` };
    return true;
  }
  function updateTableScrollIndicators() {
    document.querySelectorAll(".table-wrap").forEach((wrap) => {
      const check = () => {
        const overflow = wrap.scrollWidth > wrap.clientWidth + 4;
        const atEnd = wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - 4;
        wrap.classList.toggle("is-scrollable", overflow && !atEnd);
      };
      check();
      wrap.onscroll = check;
    });
  }
  function render() {
    seed(state);
    if (window.AI_EVAL_EXT_MODULE && typeof window.AI_EVAL_EXT_MODULE.reconcileDrafts === "function") {
      window.AI_EVAL_EXT_MODULE.reconcileDrafts(extCtx());
    }
    (state.tasks || []).forEach((tk) => syncExploreMidRunTransitions(tk));
    renderSidebar();
    renderTopbar();
    renderAiSidebar();
    renderDemoDrawer();
    const main = document.getElementById("main-content");
    // This node survives view changes. A retired wizard must never mark another form dirty.
    main.onbeforeinput=null;
    const coldBanner = state.coldStartMode ? `<div class="alert alert-info cold-start-banner" style="margin-bottom:10px;"><div><strong>零预置资产冷启动模式（空库演练）：</strong>当前无预置被测对象、数据集、用例集、场景模板、独立金标或预先批准标准，支持从 0 到 1 完整验证路径 A 与路径 B。</div><button type="button" class="btn btn-secondary btn-sm" id="btn-banner-exit-cold">恢复默认演示数据</button></div>` : "";
    if (state.deepLinkError) {
      const de = state.deepLinkError;
      main.innerHTML = `${coldBanner}<div class="card" id="deeplink-error-card" data-error-code="${esc(de.code)}"><div class="alert alert-danger" style="margin-bottom:10px;"><div><strong>${esc(de.title)}：</strong>${esc(de.detail)}</div></div><button type="button" class="btn btn-primary btn-sm" id="btn-deeplink-home">返回评测任务台账</button></div>`;
      on("btn-deeplink-home", () => { state.deepLinkError = null; state.topModule = "eval"; state.evalTab = "tasks"; state.activeTaskId = null; render(); });
      on("btn-banner-exit-cold", () => { state = createInitialState(); if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.reset(); render(); });
      return;
    }
    switch (state.topModule) {
      case "overview": main.innerHTML = coldBanner + renderOverview(); break;
      case "objects": main.innerHTML = coldBanner + renderAssetsModule(); break;
      case "eval":
        main.innerHTML = coldBanner + (
          state.evalTab === "tasks" && window.AI_EVAL_SELF_SERVICE && window.AI_EVAL_SELF_SERVICE.getActiveExploreRunId()
            ? window.AI_EVAL_SELF_SERVICE.renderExploreRunResultPage(selfServiceHost())
            : renderEvalModule()
        );
        break;
      case "assets": main.innerHTML = coldBanner + renderAssetsModule(); break;
      case "quality": main.innerHTML = coldBanner + renderQualityModule(); break;
      case "admin": main.innerHTML = coldBanner + draftReturnBanner() + renderAdminModule(); break;
      case "roadmap": main.innerHTML = coldBanner + renderRoadmap(); break;
      default: main.innerHTML = coldBanner + renderOverview();
    }
    if(!readable()&&state.topModule!=="admin"){
      main.innerHTML=panel("权限拒绝",denied);
      by("notif-list").replaceChildren();by("notif-badge").textContent="";by("ai-sidebar-body").replaceChildren();return;
    }
    on("btn-banner-exit-cold", () => { backup = null; materials.clear(); closeModal(); state = createInitialState(); if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.reset(); render(); toast("已恢复默认演示数据。"); });
    bindViewEvents();bindWorkspace();
    if (window.AI_EVAL_SELF_SERVICE) {
      const ssHost = selfServiceHost();
      const btnQC = document.getElementById("btn-v14-open-quick-connect");
      if (btnQC) btnQC.onclick = () => { window.AI_EVAL_SELF_SERVICE.setQuickConnectOpen(true, "EXPLORE"); render(); };
      if ((state.topModule === "objects" || (state.topModule === "assets" && state.assetCat === "objects")) && window.AI_EVAL_SELF_SERVICE.isQuickConnectOpen()) {
        window.AI_EVAL_SELF_SERVICE.bindQuickConnectEvents(ssHost);
      }
      const btnQD = document.getElementById("btn-v14-quick-dataset");
      if (btnQD) btnQD.onclick = () => window.AI_EVAL_SELF_SERVICE.openQuickDatasetModal(ssHost);
      main.querySelectorAll("[data-v14-promote-ds]").forEach((b) => {
        b.onclick = () => toast("送审发布为正式版（PUBLISHED）须进入双人确认流程，不绕过双签门禁。");
      });
      main.querySelectorAll("[data-ss-open-run]").forEach((b) => {
        b.onclick = () => {
          window.AI_EVAL_SELF_SERVICE.setActiveExploreRunId(b.getAttribute("data-ss-open-run"));
          render();
        };
      });
      if (state.topModule === "eval" && state.evalTab === "tasks" && window.AI_EVAL_SELF_SERVICE.getActiveExploreRunId()) {
        window.AI_EVAL_SELF_SERVICE.bindExploreRunEvents(ssHost);
      }
      if (state.topModule === "eval" && state.evalTab === "tasks" && (state.isCreatingDraft || state.activeTaskId) && state.wizardStep === 2) {
        const activeT = getActiveTaskObj();
        if (activeT) window.AI_EVAL_SELF_SERVICE.bindPlanSourcesEvents(ssHost, activeT);
      }
      if (state.topModule === "admin" && state.adminTab === "ops" && state.adminSub && state.adminSub.ops === "P15-EGRESS") {
        window.AI_EVAL_SELF_SERVICE.bindAdminEgressEvents(ssHost);
      }
    }
    main.querySelectorAll("[data-impact]").forEach(btn => {
      btn.onclick = event => { event.stopPropagation(); showImpact(btn.dataset.impact); };
    });
    syncHashFromState();
    requestAnimationFrame(updateTableScrollIndicators);
  }
  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-backdrop").classList.add("hidden");
  }
  function init() {
    protect();
    // The version tabs scroll away while the toolbar sticks and can wrap.
    const toolbar=document.querySelector(".topbar");
    const positionDrawers=()=>{
      by("app").style.setProperty("--toolbar-bottom",Math.ceil(toolbar.getBoundingClientRect().bottom)+"px");
    };
    new ResizeObserver(positionDrawers).observe(toolbar);
    window.addEventListener("scroll",positionDrawers,{passive:true});
    window.addEventListener("resize", () => { renderSidebar(); updateTableScrollIndicators(); });
    positionDrawers();
    // UX-08: URL Hash routing & browser back/forward with unsaved-draft interception
    const handleHashNav = () => {
      if (_suppressHashSync) return;
      const targetHash = location.hash;
      if (targetHash === _lastValidHash) return;
      if (backup) {
        _suppressHashSync = true;
        try { if (_lastValidHash) history.replaceState({ hash: _lastValidHash }, "", _lastValidHash); } catch {}
        _suppressHashSync = false;
        leave(() => {
          _suppressHashSync = true;
          closeModal(true);
          applyRouteFromHash(targetHash);
          _lastValidHash = targetHash;
          render();
          _suppressHashSync = false;
        });
        return;
      }
      _suppressHashSync = true;
      closeModal(true);
      applyRouteFromHash(targetHash);
      _lastValidHash = targetHash;
      render();
      _suppressHashSync = false;
    };
    window.addEventListener("hashchange", handleHashNav);
    window.addEventListener("popstate", handleHashNav);
    if (location.search.includes("coldStart=1")) {
      state = createColdStartState();
      if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.reset();
    } else if (location.hash) {
      _suppressHashSync = true;
      seed(state);
      applyRouteFromHash(location.hash);
      _lastValidHash = location.hash;
      _suppressHashSync = false;
    }
    // UX-16 (3A): Mobile overflow menu
    const btnMobileMore = document.getElementById("btn-mobile-more");
    const mobileMoreMenu = document.getElementById("mobile-more-menu");
    if (btnMobileMore && mobileMoreMenu) {
      btnMobileMore.addEventListener("click", (e) => {
        e.stopPropagation();
        const isHidden = mobileMoreMenu.classList.toggle("hidden");
        btnMobileMore.setAttribute("aria-expanded", String(!isHidden));
      });
      mobileMoreMenu.querySelectorAll("[data-mobile-proxy]").forEach((btn) => {
        btn.addEventListener("click", () => {
          mobileMoreMenu.classList.add("hidden");
          btnMobileMore.setAttribute("aria-expanded", "false");
          document.getElementById(btn.dataset.mobileProxy)?.click();
        });
      });
      document.addEventListener("click", (e) => {
        if (!mobileMoreMenu.classList.contains("hidden") && !mobileMoreMenu.contains(e.target) && e.target !== btnMobileMore) {
          mobileMoreMenu.classList.add("hidden");
          btnMobileMore.setAttribute("aria-expanded", "false");
        }
      });
    }
    const navFlyout = document.getElementById("nav-rail-flyout");
    if (navFlyout) {
      navFlyout.addEventListener("mouseenter", () => {
        if (_flyoutHideTimer) { clearTimeout(_flyoutHideTimer); _flyoutHideTimer = null; }
      });
      navFlyout.addEventListener("mouseleave", () => scheduleHideRailFlyout());
    }
    const btnProj = document.getElementById("btn-project-switcher");
    const projMenu = document.getElementById("project-menu");
    if (btnProj && projMenu) {
      btnProj.addEventListener("click", (e) => {
        e.stopPropagation();
        const isHidden = projMenu.classList.toggle("hidden");
        btnProj.setAttribute("aria-expanded", String(!isHidden));
        document.getElementById("user-menu-popover")?.classList.add("hidden");
        document.getElementById("btn-user-menu")?.setAttribute("aria-expanded", "false");
      });
    }
    const btnUserMenu = document.getElementById("btn-user-menu");
    const userPopover = document.getElementById("user-menu-popover");
    if (btnUserMenu && userPopover) {
      btnUserMenu.addEventListener("click", (e) => {
        e.stopPropagation();
        const isHidden = userPopover.classList.toggle("hidden");
        btnUserMenu.setAttribute("aria-expanded", String(!isHidden));
        projMenu?.classList.add("hidden");
        btnProj?.setAttribute("aria-expanded", "false");
      });
      document.getElementById("btn-logout-demo")?.addEventListener("click", () => {
        userPopover.classList.add("hidden");
        btnUserMenu.setAttribute("aria-expanded", "false");
        backup = null; materials.clear(); closeModal();
        state = createInitialState();
        if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.reset();
        render();
        toast("已退出并重置演示会话，返回工作台。");
      });
    }
    document.addEventListener("click", (e) => {
      if (projMenu && !projMenu.classList.contains("hidden") && !projMenu.contains(e.target) && !btnProj?.contains(e.target)) {
        projMenu.classList.add("hidden");
        btnProj?.setAttribute("aria-expanded", "false");
      }
      if (userPopover && !userPopover.classList.contains("hidden") && !userPopover.contains(e.target) && !btnUserMenu?.contains(e.target)) {
        userPopover.classList.add("hidden");
        btnUserMenu?.setAttribute("aria-expanded", "false");
      }
      if (navFlyout && !navFlyout.classList.contains("hidden") && !navFlyout.contains(e.target) && !e.target.closest?.(".nav-primary-item")) {
        closeRailFlyout();
      }
    });
    state.aiSidebarWidth = loadAiSidebarWidth();
    document.getElementById("btn-notifs").addEventListener("click", () => { document.getElementById("notif-panel").classList.toggle("hidden"); });
    document.getElementById("btn-ai-toggle").addEventListener("click", () => { setAiSidebarOpen(!state.aiSidebarOpen); });
    document.getElementById("btn-close-ai").addEventListener("click", () => { setAiSidebarOpen(false); });
    const aiResizer = document.getElementById("ai-sidebar-resizer");
    if (aiResizer) {
      aiResizer.addEventListener("dblclick", () => {
        state.aiSidebarWidth = AI_SIDEBAR_DEFAULT;
        saveAiSidebarWidth(AI_SIDEBAR_DEFAULT);
        applyAiSidebarLayout();
      });
      aiResizer.addEventListener("keydown", (e) => {
        const bounds = computeAiSidebarWidthBounds();
        if (bounds.isDrawer) return;
        let next = null;
        if (e.key === "ArrowLeft") next = (state.aiSidebarWidth || AI_SIDEBAR_DEFAULT) + 16;
        else if (e.key === "ArrowRight") next = (state.aiSidebarWidth || AI_SIDEBAR_DEFAULT) - 16;
        else if (e.key === "Home") next = bounds.min;
        else if (e.key === "End") next = bounds.max;
        if (next === null) return;
        e.preventDefault();
        state.aiSidebarWidth = Math.min(bounds.max, Math.max(bounds.min, Math.round(next)));
        saveAiSidebarWidth(state.aiSidebarWidth);
        applyAiSidebarLayout();
      });
      aiResizer.addEventListener("mousedown", (e) => {
        const bounds = computeAiSidebarWidthBounds();
        if (bounds.isDrawer) return;
        e.preventDefault();
        const startX = e.clientX;
        const startW = Math.min(bounds.max, Math.max(bounds.min, state.aiSidebarWidth || AI_SIDEBAR_DEFAULT));
        aiResizer.classList.add("dragging");
        const onMove = (ev) => {
          const curBounds = computeAiSidebarWidthBounds();
          const candidate = startW + (startX - ev.clientX);
          const clamped = Math.min(curBounds.max, Math.max(curBounds.min, Math.round(candidate)));
          state.aiSidebarWidth = clamped;
          applyAiSidebarLayout();
        };
        const onUp = () => {
          aiResizer.classList.remove("dragging");
          saveAiSidebarWidth(Math.min(AI_SIDEBAR_MAX, Math.max(AI_SIDEBAR_MIN, Math.round(state.aiSidebarWidth || AI_SIDEBAR_DEFAULT))));
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });
    }
    window.addEventListener("resize", () => {
      if (state.aiSidebarOpen) {
        renderSidebar();
        applyAiSidebarLayout();
      }
    });
    document.addEventListener("click", (e) => {
      if (!state.aiSidebarOpen || window.innerWidth >= AI_SIDEBAR_DESKTOP_MIN) return;
      const sb = document.getElementById("ai-sidebar");
      const toggleBtn = document.getElementById("btn-ai-toggle");
      if (sb && sb.contains(e.target)) return;
      if (toggleBtn && toggleBtn.contains(e.target)) return;
      if (e.target.closest && e.target.closest("[data-ask-ai]")) return;
      setAiSidebarOpen(false);
    });
    document.getElementById("chk-ai-enabled").addEventListener("change", (e) => { state.aiEnabled = e.target.checked; render(); toast(state.aiEnabled ? "已启用 资产 AI 辅助" : "已关闭 AI 辅助（手动降级模式）"); });
    document.getElementById("btn-demo-drawer").addEventListener("click", () => {
      document.getElementById("user-menu-popover")?.classList.add("hidden");
      document.getElementById("btn-user-menu")?.setAttribute("aria-expanded", "false");
      renderDemoDrawer();
      document.getElementById("demo-drawer").classList.remove("hidden");
    });
    document.getElementById("btn-reset-demo").addEventListener("click", () => { backup=null;materials.clear();closeModal();state = createInitialState(); if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.reset(); render(); toast("已恢复默认演示数据。"); });
    document.getElementById("btn-nav-roadmap").addEventListener("click", () => { state.deepLinkError = null; state.topModule = "roadmap"; closeMobileSidebar(); render(); });
    document.querySelectorAll("[data-close]").forEach((el) => { el.addEventListener("click", () => { document.getElementById(el.dataset.close).classList.add("hidden"); }); });
    document.getElementById("modal-backdrop").addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeRailFlyout();
        const pm = document.getElementById("project-menu");
        if (pm && !pm.classList.contains("hidden")) {
          pm.classList.add("hidden");
          document.getElementById("btn-project-switcher")?.setAttribute("aria-expanded", "false");
        }
        const um = document.getElementById("user-menu-popover");
        if (um && !um.classList.contains("hidden")) {
          um.classList.add("hidden");
          document.getElementById("btn-user-menu")?.setAttribute("aria-expanded", "false");
        }
      }
      if (e.key === "Escape" && !by("modal-root").classList.contains("hidden")) {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key === "Escape" && state.aiSidebarOpen) {
        const sb = document.getElementById("ai-sidebar");
        const focusInside = sb && sb.contains(document.activeElement);
        if (focusInside || window.innerWidth < AI_SIDEBAR_DESKTOP_MIN) {
          e.preventDefault();
          setAiSidebarOpen(false);
          document.getElementById("btn-ai-toggle")?.focus();
        }
      }
    });
    document.getElementById("btn-mobile-nav").addEventListener("click", () => {
      const sb = document.getElementById("sidebar");
      const bd = document.getElementById("sidebar-backdrop");
      bd.classList.toggle("hidden", !sb.classList.toggle("open"));
    });
    document.getElementById("sidebar-backdrop").addEventListener("click", closeMobileSidebar);
    document.addEventListener("click", (e) => {
      const larkBtn = e.target.closest("[data-lark-key]");
      if (larkBtn) {
        e.stopPropagation();
        const k = larkBtn.dataset.larkKey;
        sendLarkNudge(k, larkBtn.dataset.larkTo, larkBtn.dataset.larkSum, larkBtn.dataset.larkLvl);
        if (larkBtn.isConnected && state.larkNudges[k]) {
          const span = document.createElement("span");
          span.className = "lark-sent-tag";
          span.textContent = state.larkNudges[k].label;
          span.title = state.larkNudges[k].detail || "";
          larkBtn.replaceWith(span);
        }
        return;
      }
      const askBtn = e.target.closest("[data-ask-ai]");
      if (askBtn) {
        e.stopPropagation();
        openCopilotWithQuestion(askBtn.dataset.askAi);
      }
    });
    render();
  }
  window.addEventListener("DOMContentLoaded", init);
})();
