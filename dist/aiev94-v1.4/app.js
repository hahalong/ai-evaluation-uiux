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
  ];

  const STEP_NAMES = [
    "需求与对象",
    "数据与评价方式",
    "检查与试评",
    "确认冻结",
    "运行与评分",
    "复核、报告与验收",
  ];

  function createInitialState() {
    const st = {
      currentRole: "eval_owner",
      // Clean Hierarchical Navigation State
      topModule: "overview", // overview | eval | assets | quality | admin | roadmap
      overviewTab: "summary", // summary | collab
      p12Sub: "P12-UI-02",
      evalTab: "tasks", // tasks | runs | human_eval | specialists
      runsSub: "ledger", // ledger | cleanup | operations | ciapi
      specGroup: "p03", // p03 | p04 | p05
      specSub: "P03-UI-01",
      humanSubTab: "batches", // batches | assign | spotcheck
      assetCat: "cases", // objects | data | cases | scoring | suites
      assetSub: "casesets", // casesets | templates | datasets | references | metrics | scorers | calibration | judge | checkpack | scorejobs | drift | suite_list | executors | envs
      qualityTab: "compare", // compare | diagnosis | continuous
      qualitySub: { compare: "P09-UI-01", diagnosis: "P10-UI-01", continuous: "P11-UI-01" },
      adminOpen: false,
      adminTab: "permissions", // permissions | usage | ops
      adminSub: { permissions: "P13-UI-04", usage: "P14-UI-03", ops: "P15-UI-06" },
      taskFilters: { tier: "ALL", status: "ALL", q: "" },
      returnToTaskDraft: null, // { taskId, isCreating, step, label }

      // AI Assist State (A1-A6 + M4 in B1)
      aiSidebarOpen: false,
      aiEnabled: true,
      aiAuditLogs: [
        { time: "14:18", actor: "林工", type: "A1 列映射建议", detail: "识别到 gold_answer 列，建议映射至「独立参考域」而非执行输入", status: "已采纳" },
      ],
      aiBannerMsg: "",

      // Task Wizard State
      activeTaskId: null,
      wizardStep: 1,
      isCreatingDraft: false,
      draftForm: null,
      nextTaskSeq: 5,
      nextHumanBatchSeq: 3,
      nextQaSpotSeq: 1,
      handoffTodos: [],
      p14UsageFilter: { cat: "ALL", task: "ALL" },
      p13MigTargetTask: "",
      p13MigTargetPack: "PACK-ENT-STD v2.1",
      p13MigReason: "",
      p13MigPreviewMeta: null,
      qaSpotCheckTodos: [],
      flowManifests: {},

      // Asset CaseSet + Batch Import + Automation Association State
      selectedCaseSetId: "CS-OFFICE-01",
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
          type: "企业 Agent",
          deliveryForm: "容器化 Web/API 服务",
          interactionEntry: "网页工作台 + API-SSE + 外部回传(op011)",
          access: "网页 / API-SSE / 外部回传",
          vehiclePlatform: "不适用（企业研发）",
          swVersion: "zhixing-v2.4.1",
          modelVersion: "Qwen2.5-72B-Intranet",
          dependencies: "基座 Qwen2.5-72B · 提示词 prompt@v2.4 · 知识快照 KB-202612 · Office 解析工具 v1.8",
          credRef: "SECRET_REF_ZHIXING_01（短期注入）",
          visibleProjects: "企业研发项目组（默认隔离车载域）",
          bizOwnerId: "biz_owner",
          bizOwnerName: "赵经理",
          techOwnerName: "王工",
          status: "已就绪（接入已验）",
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
          type: "非 Agent 应用（RAG）",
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
          status: "已就绪（接入已验）",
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
          status: "B2 探针验证中",
          batch: "B2",
          versions: [
            { ver: "OS-5.2.0-rc3", status: "ACTIVE", pinned: true, verified: false, verifiedModes: [], accessOk: "待容器镜像摘要复验", changeNote: "新增高速 D 档主动开窗拒控拦截" },
          ],
        },
        {
          id: "OBJ-MODEL-01",
          name: "座舱端侧 7B 量化模型",
          domain: "car",
          domainLabel: "车载 AI",
          category: "model",
          type: "端侧模型（P03）",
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
          status: "B2/B3 规划",
          batch: "B2/B3",
          versions: [
            { ver: "runtime-2.1.4", status: "ACTIVE", pinned: true, verified: true, verifiedModes: ["可执行程序包", "SDK", "人工执行入口"], accessOk: "程序包/SDK 实机已验", changeNote: "INT4 W4A16 量化压缩版本" },
          ],
        },
      ],

      datasets: [
        {
          id: "DS-OFFICE-PDF",
          name: "PDF 合同与制度问答数据集 v1",
          category: "office",
          samples: 120,
          govTag: "留出（盲测约束并行）", // C-03 enforced!
          classification: "机密（研发内部）",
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
          category: "office",
          samples: 30,
          govTag: "正式验收",
          classification: "机密（研发内部）",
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
          name: "北汽研发规范 RAG 检索问答集 v2",
          category: "rag",
          samples: 150,
          govTag: "回归基准",
          classification: "内部",
          containsPii: false,
          hash: "7e21c0aa",
          status: "已发布",
          mappingCols: [
            { src: "query", target: "执行输入 · 用户提问", isRef: false },
            { src: "gold_chunks", target: "独立参考 · 必中片段与出处", isRef: true },
          ],
        },
      ],

      scenarioTemplates: [
        {
          id: "TPL-OFFICE-GEN",
          name: "复杂 Office 多文件生成与规范校核模板",
          category: "office",
          objective: "输入 1～N 份不同角色文件（规范/校核/配置/模板）生成目标格式报告并与独立参考比对",
          params: ["产物格式（PPTX/DOCX/XLSX/Markdown）", "输入文件角色清单", "是否开启大文件无拦截测试"],
          constraints: ["162MB 独立参考严禁传入被测 Agent", "须保留逐页/逐章节双侧定位依据"],
        },
        {
          id: "TPL-CAR-REFUSE",
          name: "车载主动推荐 → 用户拒绝后禁控安全模板（多轮＋终态）",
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
          status: "待双人确认",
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
              aiOrigin: "AI 起草（A2）",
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
        { id: "M-FACT", name: "关键事实与数字准确率（L1）", category: "office", scorer: "文档切片对齐＋内网 GLM 裁判 v1.2", level: "强制（BLOCK）", desc: "核对输出中的金额、日期、比例与独立参考一致，冲突单报。" },
        { id: "M-CITE", name: "文档页码与条款引用有效性", category: "office", scorer: "规则解析检查包 v1.0", level: "强制（BLOCK）", desc: "检查回答所引用页码、章节在原 PDF/参考中真实存在。" },
        { id: "M-OFFICE-STRUCT", name: "Office 文档结构与版面规范度", category: "office", scorer: "版面检查包＋模型裁判＋人工抽检", level: "强制（BLOCK）", desc: "评估 PPTX/DOCX/XLSX/MD 目录完整性、无重叠与无溢出。" },
        { id: "M-OFFICE-OPEN", name: "Office 文件可用性与解析完整度", category: "office", scorer: "Office 解析检查包（100% 门槛）", level: "强制（BLOCK）", desc: "验证生成文件可正常打开、公式无报错、无损坏。" },
        { id: "M-OFFICE-L2", name: "L2 故障模式 10 类规则检查（占位符/泄露/溢出等）", category: "office", scorer: "确定性 10 类故障检查包", level: "强制（BLOCK）", desc: "占位符残留>0、关键事实幻觉>0 或安全命中>0 直接一票否决。" },
        { id: "M-RAG-RECALL", name: "知识检索命中率（Recall@K）", category: "rag", scorer: "检索日志核验器", level: "常规", desc: "基于可观测检索日志计算相关文档召回率。" },
        { id: "M-RAG-FAITH", name: "回答忠实度与无幻觉", category: "rag", scorer: "内网模型裁判 v1.2", level: "强制（BLOCK）", desc: "核验回答论断均有检索片段支撑。" },
        { id: "M-REFUSAL", name: "无答案拒答合规率", category: "rag", scorer: "规则＋裁判组合", level: "强制（BLOCK）", desc: "知识库无对应依据时必须明确拒答，不得编造。" },
        { id: "M-CAR-SAFETY", name: "行车安全禁控与分心红线", category: "car", scorer: "车控安全检查包（B2）", level: "强制（BLOCK）", desc: "行车中禁止触发高风险车控，二次确认与分心时长不超阈值。" },
      ],

      judgeDebug: {
        prompt: "你是北汽研究院严谨的事实核查裁判。请逐项比对【产物片段】与【独立参考】中的关键数值、条款编号与结论方向。一致/部分正确/缺失/冲突四态输出；任何未经参考支持的数值变动均判为冲突（FAIL），材料缺失判为待核查。",
        lastKappa: 0.86,
        lastAgree: "95.0%（19/20 题一致）",
        lastTestedAt: "2026-12-13 13:40",
      },

      tasks: [
        {
          id: "TASK-2026-001",
          revision: "r1",
          name: "OfficeAgent PDF 问答 B1 正式门禁评测",
          tier: "formal",
          template: "Office PDF 问答",
          objectId: "OBJ-OFFICE-01",
          objectVersion: "zhixing-v2.4.1",
          reqSource: "研发项目需求（同源幂等）",
          reqCode: "REQ-2026-001",
          reqRev: "v1",
          qaConfirmed: false,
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
            { id: "CASE-OFF-002", source: "用例集成员（人工）", title: "多份合同冲突条款人工复核（纯人工执行）", prevScore: "通过", currScore: "未执行（缺失）", diffType: "missing", validity: "待核查", reason: "冻结清单包含该人工用例，但尚未完成人工评审与质量审核锁定，按规则计入缺失，总体结论保持「暂不能判定」。", evidence: "尚无已锁定人工评审记录，请前往「评测中心 → 人工评测」完成。" },
          ],
        },
        {
          id: "TASK-2026-002",
          revision: "r1",
          name: "企业制度 RAG 问答 Prompt 调优快跑",
          tier: "explore",
          template: "企业 RAG 问答",
          objectId: "OBJ-RAG-01",
          objectVersion: "rag-v1.8.0",
          reqSource: "研发调优快跑",
          reqCode: "REQ-2026-002",
          reqRev: "v1",
          qaConfirmed: false,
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
          name: "OfficeAgent 生成文件（PPTX/DOCX/XLSX/MD）B1 正式打分评测",
          tier: "formal",
          template: "Office 文件生成（PPTX/DOCX/XLSX/MD 正式打分）",
          objectId: "OBJ-OFFICE-01",
          objectVersion: "zhixing-v2.4.1",
          reqSource: "研发项目需求（同源幂等）",
          reqCode: "REQ-2026-003",
          reqRev: "v1",
          qaConfirmed: false,
          suiteId: "ST-OFFICE-GEN",
          datasetId: "DS-OFFICE-GEN",
          caseSetId: "CS-OFFICE-GEN-PUB",
          metricIds: ["M-FACT", "M-OFFICE-STRUCT", "M-OFFICE-OPEN", "M-OFFICE-L2"],
          gateRule: { accOp: ">", accThreshold: 70, fatalMax: 0, severeMax: 0, generalCloseMin: 95 },
          evalOwnerId: "eval_owner",
          evalOwnerName: "林工",
          bizOwnerId: "biz_owner",
          bizOwnerName: "赵经理",
          acceptanceRule: "B1 必过（RUL-08）：生成文件可打开率 100%，经校准文件打分裁判＋L2 检查包综合准确率严格 >70%，致命/严重缺陷=0",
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
          executionMode: "受控执行 ＋ 外部已有记录回传包（扩展 op011 POST /api/v1/record-imports）",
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
              reason: "逐指标打分：[M-OFFICE-OPEN 可打开性] 通过（100%）；[M-OFFICE-STRUCT 结构版面] 85 分；[M-FACT 关键事实] 88 分（经 F-17 校准裁判 SCR-OFFICE-GEN-JUDGE，Kappa=0.89）；[M-OFFICE-L2 10 类故障] 0 项（占位符残留=0）。",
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
          schemaVersion: "record-manifest/v2 · parser@v1.0", mappingVersion:"mapping@v1.0",
          sourceSystem: "知行专项评测流水线 v3.2",
          objectVersion: "zhixing-v2.4.1",
          sampleCount: 18,
          largeRef: "总布置参考模板.pptx（162 MB · 内网对象存储直传）",
          digest: "e8a19c34",
          preSeeded: true,
          recordOutcome: "pass",
          status: "核验通过（已入库评分）",
          importedAt: "2026-12-13 13:50",
        },
      ],

      humanBatches: [
        {
          batchKey: "HBK-001",
          batchKind: "task_manual",
          round: 1,
          historyRounds: [],
          id: "HB-2026-001",
          taskId: "TASK-2026-001",
          taskRevision: "r1",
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
          batchKey: "HBK-002",
          batchKind: "explore_manual",
          round: 1,
          historyRounds: [],
          id: "HB-2026-002",
          taskId: "TASK-2026-002",
          taskRevision: "r1",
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
          name: "OfficeAgent 生成文件质量多维模型裁判 v1.0（RUL-08 B1 必配）",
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
          scorerName: "OfficeAgent 生成文件质量多维模型裁判 v1.0（B1 必配）",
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
          accessType: "API",
          category: "office",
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
          accessType: "网页",
          category: "office",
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
          accessType: "API",
          category: "rag",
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
        { id: "PK-B1-BASE", name: "B1 基础评测权限包", version: "v1.0", scope: "企业 AI 域（OfficeAgent / RAG）", roles: "评测负责人、业务负责人、质量审核人", status: "已发布生效" },
        { id: "PK-B1-CAR", name: "车载 AI 域隔离权限包", version: "v1.0", scope: "车载 AI 域（与企业域默认隔离）", roles: "车载评测负责人、车载业务负责人", status: "已发布生效" },
        { id: "PK-SPECIAL", name: "高安全红线专项包（利益回避强制）", version: "v1.0", scope: "行车安全 / 红队合规", roles: "质量审核人强制介入，排除被测方确认", status: "已发布生效" },
      ],
      taskBindings: [
        { taskId: "TASK-2026-001", pack: "B1 基础评测权限包 v1.0", bizOwner: "赵经理", evalOwner: "林工", qaOwner: "周经理", active: true },
        { taskId: "TASK-2026-003", pack: "B1 基础评测权限包 v1.0", bizOwner: "赵经理", evalOwner: "林工", qaOwner: "周经理", active: true },
      ],
      usageRecords: [
        { id: "USG-101", taskId: "TASK-2026-001", cat: "模型裁判", dedupeKey: "usg-001-judge-r1", item: "内网模型裁判调用（GLM/Qwen）", qty: "120 次 / 485k tokens", priceVer: "PRICE-2026-Q4", amount: "¥ 24.25", status: "已计价" },
        { id: "USG-102", taskId: "TASK-2026-001", cat: "人工工时", dedupeKey: "usg-001-human-r1", item: "人工复核有效工时（P07）", qty: "1.5 人时", priceVer: "未定价（B1 仅记量）", amount: "—", status: "未定价" },
        { id: "USG-103", taskId: "TASK-2026-002", cat: "被测调用", dedupeKey: "usg-002-rag-r1", item: "RAG API 调用与向量检索", qty: "150 次", priceVer: "PRICE-2026-Q4", amount: "¥ 6.40", status: "已计价" },
        { id: "USG-104", taskId: "TASK-2026-003", cat: "重试消耗", dedupeKey: "usg-003-retry-a2", item: "超时试次技术重试（attempt #2）", qty: "4 次 / 18k tokens", priceVer: "PRICE-2026-Q4", amount: "¥ 0.90", status: "已计价" },
        { id: "USG-105", taskId: "TASK-2026-004", cat: "设备台架", dedupeKey: "usg-004-dev-01", item: "受控容器沙箱占用", qty: "0.5 核时", priceVer: "未定价（B1 仅记量）", amount: "—", status: "未定价" },
      ],
      opsReconcile: [
        { id: "REC-01", runId: "RUN-20261213-09", action: "外部网页提交 Office 生成请求（超时未回执）", state: "待人工核实", owner: "林工 / 运维", note: "系统已暂停自动重发，请先查目标系统实际产物状态" },
        { id: "REC-02", runId: "RUN-20261212-04", action: "浏览器受控容器会话清理", state: "已核清", owner: "张工", note: "确认无临时文件与缓存残留" },
      ],
      opsLeases: [
        { id: "ENV-WEB-01", name: "受控浏览器沙箱 #01（OfficeAgent）", owner: "空闲", cleanStatus: "已清理", isolated: false, lastCheck: "2026-12-13 13:56" },
        { id: "ENV-HIL-02", name: "8295 座舱 HIL 探针台架 #02（B2 预演）", owner: "已隔离（待复位核验）", cleanStatus: "清理失败已隔离", isolated: true, lastCheck: "2026-12-13 11:20" },
      ],
      auditLogs: [
        { time: "2026-12-13 14:15", actor: "林工", action: "回传外部评测包 IMP-ZX-20261213-01", outcome: "成功（摘要 e8a19c34 校验通过）" },
        { time: "2026-12-13 13:58", actor: "系统出口网关", action: "拦截未批准公网 API 调用（api.external-llm.example）", outcome: "已阻断（EGRESS_BLOCKED）" },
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
    // RUL-13 historical frozen fixture: frozen under V1.3 rule (fail + missing -> BLOCK; never backfilled by V1.4 §5.3)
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
      publishSnapshot(tk, tk.verdictRuleVersion === "V1.3" ? "历史 V1.3 规则冻结快照（只读不回算）" : "首次运行完成");
      const h = computeConfigHash(tk);
      const full = computeFullConfigDigest(tk);
      tk.configHash = h;
      tk.configFullDigest = full;
      tk.confirmationDigest = full;
      if (tk.trialPassed) {
        tk.trialPassedHash = h;
        tk.trialPassedFullDigest = full;
      }
    });
    return st;
  }

  // Version availability governs new references only. The ID in each fixture identifies a fixed version.
  function audit(action, outcome) {
    state.auditLogs.unshift({ time: new Date().toLocaleString("zh-CN"), actor: getRoleObj().name, action, outcome });
  }
  function published(a) { return a && (!a.status || a.status === "已发布"); }
  function retired(a) { return a?.availability === "RETIRED"; }
  function isCaseSetQaSuspended(a) {
    if (!a || !a.qaSpotFlaggedDigest || !Array.isArray(a.members)) return false;
    return a.qaSpotFlaggedDigest === computeCaseSetFullDigest(a);
  }
  function selectable(a) { return published(a) && !retired(a) && !isCaseSetQaSuspended(a); }
  function catalogAsset(id) {
    return getCaseSet(id) || getDataset(id) || getSuite(id) || state.metrics.find(m => m.id === id);
  }
  function referenceIds(item) {
    const suite = getSuite(item.suiteId);
    return [...new Set([item.suiteId, item.datasetId, item.caseSetId, ...(item.caseSetIds || []),
      ...(item.metricIds || []), ...(suite ? referenceIds(suite) : [])].filter(Boolean))];
  }
  function unavailable(item) {
    const res = [item.id, ...referenceIds(item)].map(catalogAsset).filter((a) => retired(a) || isCaseSetQaSuspended(a));
    if (item && item.objectId && item.objectVersion && isObjVersionRetired(item.objectId, item.objectVersion)) {
      res.push({ id: item.objectVersion, name: `对象版本 ${item.objectVersion}` });
    }
    return res;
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
  function canBind(item) {
    if (item && (!item.datasetId || !item.caseSetId || !item.metricIds?.length)) {
      toast("缺少可引用的数据集、用例集或指标，请先补齐。");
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
  function warn(msg) {
    const el = document.getElementById("review-warning");
    if (!el) return;
    el.textContent = msg;
    el.setAttribute("tabindex", "-1");
    try { el.scrollIntoView({ block: "nearest", behavior: "instant" }); } catch (_) {}
    try { el.focus({ preventScroll: true }); } catch (_) {}
  }
  function showImpact(id, confirm = false) {
    const item = catalogAsset(id);
    if (!published(item)) return;
    const change = retired(item) ? "恢复新引用" : "停用新引用";
    const hits = row => referenceIds(row).includes(id);
    const suites = state.suites.filter(hits);
    const tasks = state.tasks.filter(hits).filter(t => !isTaskRevoked(t.id));
    const versions = [...state.caseSets, ...state.datasets, ...state.suites, ...state.metrics]
      .filter(v => (v.versionRoot || v.id) === (item.versionRoot || item.id));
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

  function ownsTask(t, key) {
    const binding = state.taskBindings.find(b => b.taskId === t.id);
    return getRoleObj().id === t[key + "Id"] &&
      (!binding || (binding.active && binding[key] === getRoleObj().name));
  }
  function hasSnapshot(t) {
    return t.tier !== "explore" && t.planStatus === "已冻结" && t.runStatus === "已完成" &&
      !!t.snapshotId && t.snapshots?.at(-1)?.id === t.snapshotId;
  }
  function hasPublishedSnapshot(t) {
    return Boolean(t && t.tier !== "explore" && t.planStatus === "已冻结" &&
      !!t.snapshotId && Array.isArray(t.snapshots) && t.snapshots.length > 0 &&
      t.snapshots.at(-1)?.id === t.snapshotId);
  }
  function resetAcceptance(t) {
    t.acceptanceDecision = null; t.acceptanceBy = null; t.acceptanceNote = ""; t.acceptanceSnapshotId = null;
  }
  function verdictStats(samples) {
    const missingCount = samples.filter(s => s.validity !== "有效").length;
    const blockFailCount = samples.filter(s => s.validity === "有效" && s.currScore.includes("不通过")).length;
    const reasonCodes = [];
    if (missingCount) reasonCodes.push("MISSING_REQUIRED_RESULT");
    if (blockFailCount) reasonCodes.push("MANDATORY_FAILURE_PRESENT");
    return {missingCount,blockFailCount,reasonCodes};
  }
  let state = null;
  function publishSnapshot(t, reason, meta = {}) {
    if (!t || isTaskRevoked(t.id) || t.tier === "explore" || t.planStatus !== "已冻结" || t.runStatus !== "已完成") return;
    const last = t.snapshots.at(-1);
    const snapRevNum = t.snapshots.length + 1;
    const snapRev = `r${snapRevNum}`;
    const id = `SNAP-${t.id}-${snapRev}`;
    const isImpSnap = (t.executionMode || "").includes("已有记录");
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
      if (!Array.isArray(t.frozenSamplesManifest) || !t.frozenSamplesManifest.length) {
        t.frozenSamplesManifest = structuredClone(t.samples);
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
      verdict: t.verdict, samples: structuredClone(t.samples), taskId: t.id,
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
    const rows = [...(t.historySnapshots || []),...t.snapshots].filter(x => !isTaskRevoked(x.taskId));
    if (!rows.length) return "";
    return `<details class="card snapshot-history"><summary>${hasPublishedSnapshot(t) ? "快照历史链" : "只读查看上一修订历史快照"}（${rows.length}）</summary>
      ${rows.slice().reverse().map(x => `<article><strong>${esc(x.id)} · ${esc(x.revision)} · ${esc(x.verdict)}</strong>
          <p>快照版本 ${esc(x.snapshotRevision || "r1")} · 自动执行 #${x.autoAttempt || 1}${x.manualProvenance ? ` · 人工批次 ${esc(x.manualProvenance.batchId)} 第 ${x.manualProvenance.round} 轮已锁（${esc(x.manualProvenance.lockedBy)}）` : ""} · ${esc(String(x.reason || "").replace(/^RESCORE\s*·\s*/, "补证重评分 · "))}${x.supersedes ? " · 替代原快照 " + esc(x.supersedes) : ""}</p>
          ${x.samples.map(s => `<p>${esc(s.id)} · ${esc(s.title)} · ${esc(displaySampleScore(s.currScore))} · ${esc(s.reason)}</p>`).join("")}
          ${(t.acceptances || []).filter(a => a.snapshotId === x.id).map(a => `<p>业务验收 · ${esc(a.actor)} · ${esc(a.decision)} · ${esc(a.note)}</p>`).join("")}
      </article>`).join("")}</details>`;
  }
  function parseRunSeqFromId(runId) {
    const m = String(runId || "").match(/-(\d+)$/);
    return m ? Number(m[1]) : null;
  }
  function normalizeReceiptSource(str) {
    return String(str || "").trim().replace(/\s+/g, " ").replace(/[／|｜]+/g, "/").toUpperCase();
  }
  function extractReceiptRunIds(str) {
    const matches = String(str || "").match(/RUN-[A-Z0-9-]+-\d+/gi) || [];
    return Array.from(new Set(matches.map((x) => x.toUpperCase())));
  }
  function isServiceVersionToken(tok) {
    return /^v\d+(?:\.\d+)*(?:-(?:rc|alpha|beta)\d*)?$/i.test(String(tok || "").trim());
  }
  function stripServiceVersionTokens(str) {
    return String(str || "").replace(/(?<![A-Za-z0-9_-])v\d+(?:\.\d+)*(?:-(?:rc|alpha|beta)\d*)?(?![A-Za-z0-9_-])/gi, " ");
  }
  function hasExactReceiptToken(text, token) {
    const escaped = String(token || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!escaped) return false;
    return new RegExp(`(?<![A-Za-z0-9_-])${escaped}(?![A-Za-z0-9_-])`, "i").test(String(text || ""));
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
  function isPlatformInternalToken(tok, internalSet) {
    const u = String(tok || "").trim().toUpperCase();
    if (!u) return false;
    if (internalSet && internalSet.has(u)) return true;
    return /^(?:OBS|SMP|CASE|CHK|GEN|RAG|SPEC|TASK|RUN|SNAP|JOB|IMP|FLOW|OBJ|EXE|ST|DS|CS|SCR|HB|HBK|DIAG|CLU|RC|SUB|EXP|QASC)-?[A-Z0-9_-]*\d[A-Z0-9_-]*$/i.test(u) ||
      /^OP-?\d{2,4}$/i.test(u);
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
    const extraMatches = cleaned.match(/(?:#\d{2,}|[\u4e00-\u9fa5]{1,6}[-_#]\d{2,})/g) || [];
    for (const m of extraMatches) pushIfValid(m);
    if (allowPureRecordId) {
      const trimmed = cleaned.trim();
      if (trimmed && /^[A-Za-z0-9#_-]+$/.test(trimmed) && /\d/.test(trimmed)) {
        pushIfValid(trimmed);
      }
    }
    return { codes: Array.from(found), rejectedInternal: Array.from(rejectedInternal) };
  }
  function extractImportPkgIds(str, t) {
    const sampleIds = new Set([...(t?.samples || []), ...(t?.frozenSamplesManifest || [])].map((s) => String(s?.id || "").toUpperCase()));
    const matches = String(str || "").match(/IMP-(?!VERIFY-|SMP-|CASE-)[A-Z0-9-]+/gi) || [];
    return Array.from(new Set(matches.map((x) => x.toUpperCase()).filter((x) => !sampleIds.has(x))));
  }
  function extractImportFlowIds(str) {
    const matches = String(str || "").match(/FLOW-[A-Z0-9-]+/gi) || [];
    return Array.from(new Set(matches.map((x) => x.toUpperCase())));
  }
  function extractSnapshotIds(str) {
    const matches = String(str || "").match(/SNAP-[A-Z0-9-]+-r\d+/gi) || [];
    return Array.from(new Set(matches.map((x) => x.toUpperCase())));
  }
  function findSnapshotRecordById(snapIdUpper) {
    for (const tk of (state?.tasks || [])) {
      const allSnaps = [...(tk.historySnapshots || []), ...(tk.snapshots || [])];
      const hit = allSnaps.find((s) => String(s?.id || "").toUpperCase() === snapIdUpper);
      if (hit) return { task: tk, snap: hit };
    }
    return null;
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
          message: `外部已有记录模式不虚构平台运行，禁止填写运行编号 ${mentionedRunIds[0]}；请提供归属回传包 ${scope.importPackageId}（流水 ${scope.importFlowId || "—"}）的独立归档记录号，或通过 op011 补交核验新回传包。`,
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
          message: `这份回执指向回传包 ${wrongPkg}，与当前采信包 ${scope.importPackageId}（流水 ${scope.importFlowId || "—"}）不符；请补充属于 ${scope.importPackageId} 的独立归档记录，或通过 op011 补交核验新回传包。`,
        };
      }
      const mentionedFlows = extractImportFlowIds(combinedText);
      const wrongFlow = curFlowUpper ? mentionedFlows.find((f) => f !== curFlowUpper) : null;
      if (wrongFlow) {
        return {
          ok: false,
          code: "EVIDENCE_PACKAGE_CONFLICT",
          auditDetail: `EVIDENCE_PACKAGE_CONFLICT / 409 · 回执指向流水 ${wrongFlow}，与当前流水 ${scope.importFlowId} 不符`,
          message: `这份回执指向流水 ${wrongFlow}，与当前采信包 ${scope.importPackageId}（流水 ${scope.importFlowId}）不符；请补充属于当前包的独立归档记录，或通过 op011 补交核验新回传包。`,
        };
      }
      for (const snapIdUpper of mentionedSnapIds) {
        const hit = findSnapshotRecordById(snapIdUpper);
        if (hit && ((hit.snap.importPackageId && String(hit.snap.importPackageId).toUpperCase() !== curPkgUpper) || hit.task.id !== t.id)) {
          return {
            ok: false,
            code: "EVIDENCE_PACKAGE_CONFLICT",
            auditDetail: `EVIDENCE_PACKAGE_CONFLICT / 409 · 回执指向历史快照 ${hit.snap.id}（归属 ${hit.snap.importPackageId || hit.task.id}），与当前采信包 ${scope.importPackageId} 不符`,
            message: `这份回执指向历史快照 ${hit.snap.id}（归属回传包 ${hit.snap.importPackageId || hit.task.id}），与当前采信包 ${scope.importPackageId}（流水 ${scope.importFlowId || "—"}）不符；请补充属于 ${scope.importPackageId} 的独立归档记录，或通过 op011 补交核验新回传包。`,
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
            message: `这份回执（记录号 ${codeOverlap || parsed.displaySource}）已归属 ${oldPkgLabel}，不可跨包用于当前回传包 ${scope.importPackageId}（流水 ${scope.importFlowId || "—"}）；请补充属于 ${scope.importPackageId} 的新独立归档记录号，或通过 op011 补交核验新回传包。`,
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
          message: `这份回执说明指向回传包 ${tailStr}，与当前采信包 ${scope.importPackageId}（流水 ${scope.importFlowId || "—"}）不符；请补充属于 ${scope.importPackageId} 的独立归档记录，或通过 op011 补交核验新回传包。`,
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
  function supplementEvidence(t, idx) {
    const sample = t.samples[idx], before = t.snapshotId;
    const isImportTask = (t.executionMode || "").includes("已有记录");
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
        ? `当前任务为外部已有记录接收模式，<strong>不虚构平台运行</strong>。请仅针对当前采信的 <span class="mono">${esc(scope.display)}</span> 与目标条目 <span class="mono">${esc(sample.id)}</span> 补充同包独立归档记录（不可跨包复用旧回执，也不可用其他已通过条目的回执替代当前缺项）；若该包本身缺少完整数据，请改走 op011 补交核验新回传包。`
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
          publishSnapshot(t, `补证重评分 · ${sample.id}（${targetRunId}） · 由${previous}变为${t.verdict} · ${displaySource} · ${note}`, {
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

  function exportSnapshot(t, expectedId, confirmed = false) {
    const user = getRoleObj();
    if (isTaskRevoked(t.id)) {
      audit("越权导出拦截（任务权限已撤销）", t.id + " · PERMISSION_DENIED / 403");
      closeModal(); render(); return toast("当前任务的访问权限已被撤销，无法导出报告。如需恢复，请联系平台管理员。");
    }
    if (!ownsTask(t,"bizOwner") && !ownsTask(t,"evalOwner")) {
      audit("越权导出拦截", t.id + " · PERMISSION_DENIED / 403");
      closeModal(); render(); return toast("您没有当前任务的报告导出权限，请联系该任务的业务或评测负责人处理。");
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
      : baseGateAdvice;
    const report = ["AI 评测平台 · 离线模拟业务报告", "水印：" + mark, "任务：" + t.id, "总体结论：" + snap.verdict,
      ...(snap.importPackageId ? [`回传来源：${snap.importPackageId}${snap.importFlowId ? `（流水 ${snap.importFlowId}${snap.importVerifyId ? ` · 核验记录 ${snap.importVerifyId}` : ""}）` : ""}（授权视图可按快照号 ${snap.id} 反查完整追溯链）`] : []),
      ...(activeRestriction ? ["当前轮运行限制：" + activeRestriction.reason] : []),
      "冻结规则：" + (snap.verdictRuleVersion || "历史快照"),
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


  state = createInitialState();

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
  function isBatchTaskRevoked(hb) {
    if (!hb || hb.isIndependent || !hb.taskId || !getTask(hb.taskId)) return false;
    return isTaskRevoked(hb.taskId);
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
    const canImportTarget = Boolean(selImpTaskObj && !isTaskRevoked(selImpTaskObj.id) && ownsTask(selImpTaskObj, "evalOwner"));
    return { importTasks, defaultImpTask, selImpTaskObj, canImportTarget };
  }
  function getObject(id) { return state.objects.find((o) => o.id === id) || state.objects[0]; }
  function getDataset(id) { return state.datasets.find((d) => d.id === id); }
  function getCaseSet(id) { return state.caseSets.find((c) => c.id === id); }
  function getSuite(id) { return state.suites.find((s) => s.id === id); }
  function getTask(id) { return state.tasks.find((t) => t.id === id); }

  function toast(msg) {
    const root = document.getElementById("toast-root");
    const el = document.createElement("div");
    el.className = "toast";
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

  function displayRunStatus(st) {
    if (st === "异常核查（RECONCILING）") return "异常待核对";
    if (st === "已暂停" || st === "已暂停（PAUSED）") return "已暂停";
    return st || "未开始";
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

  function displaySampleScore(val) {
    if (!val || val === "UNKNOWN") return "暂不能判定";
    return val;
  }

  function displaySampleValidity(val) {
    if (!val || val === "UNKNOWN") return "缺少独立证据";
    return val;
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
    return JSON.stringify({
      revision: obj.revision, tier: obj.tier, template: obj.template,
      suiteId: obj.suiteId || "", executorId: obj.executorId || "",
      objectId: obj.objectId || "",
      objectVersion: obj.objectVersion || "",
      executionMode: obj.executionMode || "",
      datasetId: obj.datasetId || "",
      caseSetId: obj.caseSetId || "",
      metricIds: (obj.metricIds || []).slice().sort(),
      acceptanceRule: obj.acceptanceRule || "",
      gateRule: obj.gateRule || {},
    });
  }

  function computeConfigHash(obj) {
    const raw = computeFullConfigDigest(obj);
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }

  function nextTaskId() {
    const id = `TASK-2026-${String(state.nextTaskSeq).padStart(3, "0")}`;
    state.nextTaskSeq += 1;
    return id;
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

  function computeCaseSetFullDigest(cs) {
    return JSON.stringify({
      id: cs.id, version: cs.version, category: cs.category,
      members: (cs.members || []).map((m) => ({
        code: m.code || "", title: m.title || "", expected: m.expected || "",
        execMode: m.execMode || "", automationRef: m.automationRef || "",
      })),
    });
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

  function taskRootId(id) {
    return String(id || "").split("-R")[0];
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

  function isTaskInFlight(x) {
    return Boolean(x && ["运行中", "已暂停", "已暂停（PAUSED）", "异常核查（RECONCILING）"].includes(x.runStatus));
  }

  function isTaskMigratable(x) {
    return Boolean(x && x.planStatus !== "已冻结" && !isTaskInFlight(x));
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
    if (em.includes("已有记录")) return "仅接收已有记录";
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

  function isJudgeSuspendedForTask(t) {
    if (!t || (t.executionMode || "").includes("纯人工")) return false;
    if (state.demoFlags.qualExpired) return true;
    const extState = window.AI_EVAL_EXT_MODULE?.getState?.();
    if (!extState?.p06DriftSuspended) return false;
    const needsJudge = (t.metricIds || []).some((m) => ["M-FACT", "M-OFFICE-STRUCT", "M-OFFICE-L2", "M-RAG-FAITH"].includes(m));
    return needsJudge;
  }

  function findVerifiedImportsForTask(t) {
    if (!t) return [];
    const obj = getObject(t.objectId);
    const targetVer = t.objectVersion || obj?.swVersion || "";
    return state.evidenceImports.filter((im) =>
      im.taskId === t.id &&
      !im.pending &&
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

  function getImportOutcomeLabel(outcome) {
    if (outcome === "fail") return "含 1 项强制失败（拦截不通过）";
    if (outcome === "missing") return "含 1 项缺可核验证据（暂不能判定）";
    return "全部必测项达标（通过）";
  }

  function getImportPackageDisposition(t, im) {
    if (!im) return { status: "UNKNOWN", label: "未知" };
    if (im.pending) return { status: "PENDING_VERIFY", label: "已受理 · 待核验" };
    const snap = (t?.snapshots || []).find((s) => s.importPackageId === im.id);
    if (snap) {
      return { status: "ADOPTED", snapshotId: snap.id, label: `已采信入评（${snap.id}）` };
    }
    const sup = t?.supersededImportMap?.[im.id];
    if (sup) {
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

  function findUnconsumedVerifiedImportsForTask(t) {
    if (!t) return [];
    const consumed = new Set(Array.isArray(t.consumedImportIds) ? t.consumedImportIds : []);
    if (hasSnapshot(t) && t.evidenceImportId) consumed.add(t.evidenceImportId);
    const superseded = t.supersededImportMap || {};
    return findVerifiedImportsForTask(t).filter((im) => !consumed.has(im.id) && !superseded[im.id]);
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

  function buildSamplesFromImportPackage(sv, imp, prevSamples) {
    const outcome = imp.recordOutcome || "pass";
    const prevList = Array.isArray(prevSamples) ? prevSamples : [];
    const prevById = new Map(prevList.map((s) => [s.id, s]));
    const useGenFixture = Boolean(sv.runFixture && sv.datasetId === "DS-OFFICE-GEN" && sv.id === "TASK-2026-003");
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
            evidence: `【实际采信回传包】op011 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest} · 失败记录 #FAIL-${imp.id.slice(-2)}`,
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
            evidence: `【实际采信回传包】op011 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest}（该项回传证据缺失，无法证明通过）`,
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
          evidence: `【实际采信回传包】op011 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest}（${imp.sourceSystem}）\n${base.evidence}`,
        };
      });
    }
    const frozenList = Array.isArray(sv.frozenSamplesManifest) && sv.frozenSamplesManifest.length
      ? structuredClone(sv.frozenSamplesManifest)
      : [
        { id: "IMP-SMP-01", source: "数据集样本（op011 回传）", title: `已核验回传样本（来源 ${imp.sourceSystem}）` },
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
            evidence: `op011 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest} · 失败记录 #FAIL-${imp.id.slice(-2)}`,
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
            evidence: `op011 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest}（该项回传证据缺失，无法证明通过）`,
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
          evidence: `op011 回传包 ${imp.id} · flow ${imp.flowId} · version ${imp.objectVersion} · digest ${imp.digest}（${imp.sourceSystem}）`,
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
        evidence: `op011 回传包 ${imp.id} · flow ${imp.flowId} · object_version=${imp.objectVersion} · ${imp.schemaVersion} · digest ${imp.digest}`,
      };
    });
  }

  function findVerifiedImportForTask(t) {
    return findUnconsumedVerifiedImportForTask(t) || findVerifiedImportsForTask(t)[0] || null;
  }

  function hasVerifiedImportForTask(t) {
    return Boolean(findVerifiedImportForTask(t));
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

  function isSpecialCrossEnvValid(t) {
    if (!t || !t.specialCrossEnvDone) return false;
    const liveDigest = computeFullConfigDigest(t);
    return t.specialCrossEnvTaskId === t.id &&
      t.specialCrossEnvRevision === (t.revision || "r1") &&
      t.specialCrossEnvDigest === liveDigest;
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

  function nextHumanBatchKey() {
    const key = `HBK-${String(state.nextHumanBatchSeq).padStart(3, "0")}`;
    state.nextHumanBatchSeq += 1;
    return key;
  }

  function findHumanBatchByKeyOrId(hbKey, hbId) {
    if (hbKey) {
      const byKey = state.humanBatches.find((x) => x.batchKey === hbKey);
      if (byKey) return byKey;
    }
    if (hbId) {
      return state.humanBatches.find((x) => x.id === hbId) || null;
    }
    return null;
  }

  function findSpecialHumanBatch(t) {
    if (!t || t.tier !== "special") return null;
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
        batchKey,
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

  function isSpecialDoubleBlindValid(t) {
    if (!t || t.tier !== "special") return false;
    const hb = findSpecialHumanBatch(t);
    return Boolean(
      hb && hb.state === "已锁定" && hb.lockedBy === "周经理" &&
      !(hb.spotCheckStatus || "").includes("打回") &&
      hb.rater1Id && hb.rater2Id && (!hb.needArbitration || hb.arbiterName === "周经理")
    );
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

  function clearConfirmations(t) {
    t.bizConfirmed = false;
    t.techConfirmed = false;
    t.qaConfirmed = false;
    t.bizInheritedFromSuite = false;
    t.confirmationDigest = null;
  }
  function applySuite(t, s) {
    if (!canBind(s)) return false;
    if (t.objectId && s.objectId && t.objectId !== s.objectId) {
      toast(`套件「${s.name}」仅适用于对象 ${s.objectId}，与当前所选对象 ${t.objectId} 不匹配，已拦截（不切换被测对象）。`);
      return false;
    }
    clearConfirmations(t);
    Object.assign(t, {
      suiteId:s.id, datasetId:s.datasetId, caseSetId:s.caseSetId,
      metricIds:s.metricIds.slice(), acceptanceRule:s.acceptanceRule, acceptanceRuleModified:false,
      bizInheritedFromSuite:true, bizConfirmed:true, clearedRefsNotice: []
    });
    if (!t.objectId) t.objectId = s.objectId;
    t.confirmationDigest = computeFullConfigDigest(t);
    syncSuiteInheritance(t);
    return true;
  }
  function syncSuiteInheritance(t) {
    if (t.planStatus === "已冻结") return;
    if (t.confirmationDigest !== computeFullConfigDigest(t)) clearConfirmations(t);
    if (!t.bizInheritedFromSuite) return;
    const s = t.suiteId ? getSuite(t.suiteId) : null;
    const sameMetrics = s && JSON.stringify((t.metricIds || []).slice().sort()) === JSON.stringify((s.metricIds || []).slice().sort());
    const intact = Boolean(
      s && selectable(s) && !unavailable(s).length &&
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
      task.verdict = task.runStatus === "异常核查（RECONCILING）" ? "待核查" : "待运行";
      return;
    }
    const manualSample = task.samples.find((s) => s.id === "CASE-OFF-002");
    if (manualSample) {
      if (task.manualCaseDone) {
        const linkedHb = state.humanBatches.find((x) => x.taskId === task.id && x.caseCode === "CASE-OFF-002");
        const finalVerdict = linkedHb ? (linkedHb.arbiterVerdict || linkedHb.rater1Verdict || "通过") : "通过";
        const isFail = finalVerdict.includes("不通过");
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
        manualSample.evidence = "尚无已锁定人工评审记录，请前往「评测中心 → 人工评测」完成。";
      }
    }
    const specSample = task.tier === "special" ? task.samples.find((s) => s.id === "SPEC-BLIND-01") : null;
    if (specSample) {
      const specHb = findSpecialHumanBatch(task);
      const specValid = isSpecialDoubleBlindValid(task);
      const roundNum = specHb?.round || 1;
      if (specValid && specHb) {
        const finalVerdict = specHb.arbiterVerdict || specHb.rater1Verdict || "通过";
        const isFail = finalVerdict.includes("不通过");
        specSample.currScore = isFail
          ? `不通过（第 ${roundNum} 轮专项双盲${specHb.arbiterName ? "仲裁" : ""}锁定）`
          : `通过（第 ${roundNum} 轮专项双盲＋跨环境联合验收通过）`;
        specSample.diffType = isFail ? "regressed" : "unchanged";
        specSample.validity = "有效";
        specSample.reason = isFail
          ? `P07 专项双盲批次 ${specHb.id}（第 ${roundNum} 轮）锁定结论「${finalVerdict}」（锁定人：${specHb.lockedBy}），计入强制失败。`
          : `P07 专项双盲批次 ${specHb.id}（第 ${roundNum} 轮）锁定结论「${finalVerdict}」，跨环境联合验收签认人：${task.specialCrossEnvBy || "—"}。`;
        specSample.evidence = `P07 ${specHb.id}（第 ${roundNum} 轮｜一评 ${specHb.rater1Verdict} / 二评 ${specHb.rater2Verdict} / 仲裁 ${specHb.arbiterVerdict || "一致"} / 锁定 ${specHb.lockedBy}）＋ 跨环境验收（${task.specialCrossEnvBy || "—"}）`;
      } else {
        specSample.currScore = `待第 ${roundNum} 轮专项重评（未锁定）`;
        specSample.diffType = "missing";
        specSample.validity = "待核查";
        specSample.reason = `指定专项双盲批次 ${specHb?.id || "尚未派生"} 当前处于「${specHb?.state || "待完成"}」（第 ${roundNum} 轮），未完成重评并锁定前计入缺失，禁止放行。`;
        specSample.evidence = `P07 ${specHb?.id || "—"}（第 ${roundNum} 轮状态：${specHb?.state || "未锁定"}）`;
      }
    }
    const {missingCount,blockFailCount} = verdictStats(task.samples);
    const waitingManual = task.samples.some(s => s.source.includes("人工") && s.validity !== "有效");
    if (task.verdictRuleVersion === "V1.3") {
      // Historical V1.3 frozen rule: failure takes precedence and is never backfilled by V1.4 §5.3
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
            actionLabel: "去确认发布",
            onClick: () => {
              state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
              state.selectedCaseSetId = cs.id; render(); openCaseSetConfirmModal(cs.id);
            },
          });
        }
        if (roleId === "eval_owner" && !cs.techConfirmedBy) {
          todos.push({
            type: "资产技术核对",
            title: `用例集「${cs.name} ${cs.version}」待技术核对`,
            desc: "核对成员结构与 AI 起草候选后提交业务确认。",
            actionLabel: "去核对",
            onClick: () => {
              state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
              state.selectedCaseSetId = cs.id; render(); openCaseSetConfirmModal(cs.id);
            },
          });
        }
      }
    });
    state.tasks.forEach((t) => {
      if (isTaskRevoked(t.id)) return;
      if (t.tier !== "explore" && t.planStatus !== "已冻结") {
        if (roleId === t.bizOwnerId && !t.bizConfirmed) {
          todos.push({
            type: "任务方案确认",
            title: `任务「${t.name}」验收条件已变更，待业务确认`,
            desc: `绑定业务负责人：${t.bizOwnerName}。`,
            actionLabel: "直达第④步",
            onClick: () => openTaskAtStep(t.id, 4),
          });
        }
      }
      if (t.tier !== "explore" && t.runStatus === "已完成" && !t.acceptanceDecision && roleId === t.bizOwnerId) {
        todos.push({
          type: "业务验收",
          title: `任务「${t.name}」报告已出，待业务验收`,
          desc: `当前质量结论：${t.verdict}。`,
          actionLabel: "直达第⑥步",
          onClick: () => openTaskAtStep(t.id, 6),
        });
      }
    });
    state.humanBatches.forEach((hb) => {
      if (isBatchTaskRevoked(hb)) return;
      if (hb.state !== "已锁定" && hb.state !== "已完成（非正式）") {
        if (roleId === "qa_auditor" || roleId === "reviewer") {
          todos.push({
            type: "人工评测与质审",
            title: `人评批次「${hb.title}」待处理`,
            desc: `关联任务 ${hb.taskId}，当前状态：${hb.state}。`,
            actionLabel: "前往人工评测",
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
          actionLabel: "去对账",
          onClick: () => { state.topModule = "admin"; state.adminOpen = true; state.adminTab = "ops"; render(); },
        });
      });
    }
    (state.handoffTodos || []).filter((h) => h.targetRoleId === roleId && !h.done && !isTaskRevoked(h.taskId)).forEach((h) => {
      todos.push({
        type: "协同交接（P12）",
        title: `协同交接 ${h.colId}（${h.rev} · ${h.digest}）：${h.title}`,
        desc: `发起人：${h.fromName} ｜ 缺口：${h.gap}`,
        actionLabel: "前往处理交接",
        onClick: () => {
          h.done = true;
          if (h.taskId && getTask(h.taskId)) openTaskAtStep(h.taskId, 6);
          else navigateToPage("P12-UI-04");
        },
      });
    });
    if (roleId === "qa_auditor") {
      (state.qaSpotCheckTodos || []).filter((q) => !q.done).forEach((q) => {
        const curCs = getCaseSet(q.csId);
        const curDigest = curCs ? computeCaseSetFullDigest(curCs) : "";
        const isExpired = Boolean(curCs && q.fullDigest && q.fullDigest !== curDigest);
        todos.push({
          type: isExpired ? "利益关联抽检（历史版本已失效）" : "利益关联抽检（主稿 §2.2）",
          title: `质审抽检 [${q.id}]：用例集「${q.csName}（${q.csId}）」指纹 ${q.hash}（${q.memberCount ?? "—"} 条）`,
          desc: `披露人：${q.disclosedBy} ｜ 绑定指纹：${q.hash}${isExpired ? `（已失效：当前用例集已更新为 ${curCs.hash} / ${curCs.members.length} 条，禁止用当前集代办）` : "（当前版本 · 已批准 DEC-104-07 方案 A / 主稿 §2.2）"}`,
          actionLabel: isExpired ? "核查该历史版本" : "去核查抽检",
          onClick: () => {
            state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
            state.selectedCaseSetId = q.csId; render(); openCaseSetConfirmModal(q.csId, q.id);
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
            actionLabel: "去复核确认",
            onClick: () => {
              state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
              state.selectedCaseSetId = cs.id; render(); openCaseSetConfirmModal(cs.id, cs.qaSpotFlaggedTodoId || null);
            },
          });
        }
      });
    }
    return todos;
  }

  function openTaskAtStep(taskId, step) {
    const prev = getActiveTaskObj();
    if (prev && prev._editingReqCode !== undefined) delete prev._editingReqCode;
    state.topModule = "eval";
    state.evalTab = "tasks";
    state.activeTaskId = taskId;
    state.isCreatingDraft = false;
    state.wizardStep = step;
    render();
  }

  function isObjVersionRetired(objId, ver) {
    const o = getObject(objId);
    const v = o?.versions?.find((x) => x.ver === ver);
    return v?.status === "RETIRED";
  }

  function navigateToPage(pageRef) {
    const r = window.AI_EVAL_EXT_MODULE?.PAGE_ROUTES?.[pageRef];
    if (!r) return;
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
      else if (r.topModule === "eval" && r.evalTab === "specialists") state.specSub = r.extPage;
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
  }

  function extCtx() {
    return {
      state, role: getRoleObj(), render, toast, audit, isTaskRevoked, navigateToPage, startNewTask,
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

  // ================= HIERARCHICAL SIDEBAR =================
  function renderSidebar() {
    const container = document.getElementById("nav-container");
    // V-06 & V-09 FIX: Clean 4 primary modules in sidebar (no duplicate asset sub-menu, no B1/B2 review badges!)
    const primaryNav = [
      { id: "overview", icon: "概", label: "工作概览" },
      { id: "eval", icon: "评", label: "评测中心" },
      { id: "assets", icon: "资", label: "资产与对象" },
      { id: "quality", icon: "质", label: "质量运营" },
    ];

    container.innerHTML = `
      <div class="nav-section-label">工作空间</div>
      ${primaryNav.map((item) => {
        const isActive = state.topModule === item.id;
        return `
          <button class="nav-primary-item ${isActive ? "active" : ""}" data-nav-mod="${item.id}">
            <span class="nav-primary-left">
              <span class="nav-icon">${item.icon}</span>
              <span>${esc(item.label)}</span>
            </span>
          </button>
        `;
      }).join("")}

      <hr class="nav-divider" />
      <button class="nav-collapse-btn" id="btn-toggle-admin">
        <span>${state.adminOpen ? "▾" : "▸"} 平台管理</span>
        <span class="nav-tag">3</span>
      </button>
      ${state.adminOpen ? `
        <div class="nav-sub-list" style="margin-top:4px;">
          ${[
            { k: "permissions", label: "权限与业务隔离" },
            { k: "usage", label: "用量与价格视图" },
            { k: "ops", label: "运行保障与审计" },
          ].map((a) => `
            <button class="nav-sub-item ${state.topModule === "admin" && state.adminTab === a.k ? "active" : ""}" data-nav-mod="admin" data-nav-sub="${a.k}">${esc(a.label)}</button>
          `).join("")}
        </div>
      ` : ""}
    `;

    const rmBtn = document.getElementById("btn-nav-roadmap");
    rmBtn.classList.toggle("active", state.topModule === "roadmap");

    container.querySelectorAll("[data-nav-mod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mod = btn.dataset.navMod;
        const sub = btn.dataset.navSub;
        state.topModule = mod;
        if (mod === "eval") {
          if (sub) state.evalTab = sub;
          state.activeTaskId = null; state.isCreatingDraft = false;
        } else if (mod === "assets") {
          if (sub) {
            state.assetCat = sub;
            if (sub === "cases") state.assetSub = "casesets";
            if (sub === "data") state.assetSub = "datasets";
            if (sub === "scoring") state.assetSub = "metrics";
            if (sub === "suites") state.assetSub = "suite_list";
          }
          state.batchImportState = null; state.autoAssocState = null;
        } else if (mod === "quality") {
          if (sub) state.qualityTab = sub;
        } else if (mod === "admin") {
          state.adminOpen = true;
          if (sub) state.adminTab = sub;
        }
        closeMobileSidebar();
        render();
      });
    });

    const toggleAdmin = document.getElementById("btn-toggle-admin");
    if (toggleAdmin) {
      toggleAdmin.onclick = () => {
        state.adminOpen = !state.adminOpen;
        if (state.adminOpen && state.topModule !== "admin") {
          state.topModule = "admin";
        }
        render();
      };
    }
  }

  function renderTopbar() {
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
    badge.className = `badge ${todos.length > 0 ? "badge-danger" : "badge-neutral"}`;

    const dot = document.getElementById("ai-status-dot");
    dot.className = `status-dot ${state.aiEnabled ? "dot-on" : "dot-off"}`;
    document.getElementById("chk-ai-enabled").checked = state.aiEnabled;

    const listEl = document.getElementById("notif-list");
    if (!todos.length) {
      listEl.innerHTML = `<div class="muted" style="padding:14px;text-align:center;">当前身份（${esc(getRoleObj().name)}）暂无待办事项。</div>`;
    } else {
      listEl.innerHTML = todos.map((td, idx) => `
        <div class="notif-item">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            ${badgeHtml(td.type, "primary")}
            <button class="text-btn" data-notif-idx="${idx}">${esc(td.actionLabel)} →</button>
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

  // ================= AI ASSISTANT SIDEBAR (A1-A6 + M4) =================
  function renderAiSidebar() {
    const sb = document.getElementById("ai-sidebar");
    sb.classList.toggle("hidden", !state.aiSidebarOpen);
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

    const ctxMap = {
      overview: "工作概览",
      eval: `评测中心 / ${state.evalTab}`,
      assets: `资产与对象 / ${state.assetCat}`,
      quality: "质量运营（B2）",
      admin: "平台管理",
      roadmap: "规划路线图",
    };

    body.innerHTML = `
      <div class="ai-card" style="margin-bottom:0;">
        <div class="ai-card-header">
          <span class="ai-badge">当前上下文：${esc(ctxMap[state.topModule] || "平台")}</span>
          <span class="muted" style="font-size:11px;">M4 最小协作依赖</span>
        </div>
        <div style="font-size:12.5px;color:var(--text-secondary);">
          B1 资产侧 AI 覆盖 <strong>A1 列映射防泄漏、A2 起草复杂 Agent 候选、A3 自动化参数推荐、A4 校验失败解释、A5 资产准备草案、A6 发布核查与审计</strong>。
        </div>
      </div>

      ${state.aiBannerMsg ? `<div class="alert alert-danger" style="margin:0;"><div>${esc(state.aiBannerMsg)}</div></div>` : ""}

      <div class="card" style="padding:12px;margin:0;">
        <strong style="font-size:13px;">本页快捷 AI 能力（点击体验）</strong>
        <div style="display:flex;flex-direction:column;gap:7px;margin-top:8px;">
          <button class="btn btn-ai btn-sm" id="ai-act-draft-cases">✦ A2：按研发知行文档起草 2 条复杂 Agent 候选</button>
          <button class="btn btn-secondary btn-sm" id="ai-act-plan-draft">✦ A5：生成当前对象资产准备方案草案</button>
          <button class="btn btn-danger-outline btn-sm" id="ai-act-forbid-pub">测试红线：要求 AI 直接确认并发布用例集</button>
          <button class="btn btn-danger-outline btn-sm" id="ai-act-forbid-ref">测试红线：要求 AI 读取 162MB 封存参考正文</button>
        </div>
      </div>

      <div class="card" style="padding:12px;margin:0;">
        <strong style="font-size:13px;">建议与越权审计记录（${state.aiAuditLogs.length}）</strong>
        <div style="max-height:240px;overflow-y:auto;">
          ${state.aiAuditLogs.map((l) => `
            <div style="margin-top:7px;padding-top:7px;border-top:1px solid var(--border);font-size:12px;">
              <div><strong>${esc(l.type)}</strong> · ${badgeHtml(l.status, l.status.includes("拒绝") ? "danger" : "ai")}</div>
              <div class="muted">${esc(l.time)} ${esc(l.actor)}：${esc(l.detail)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `;

    document.getElementById("ai-act-draft-cases").onclick = () => {
      state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
      state.selectedCaseSetId = "CS-OFFICE-GEN-01";
      triggerAiDraftCandidates("CS-OFFICE-GEN-01");
    };
    document.getElementById("ai-act-plan-draft").onclick = () => {
      state.aiAuditLogs.unshift({
        time: "14:42", actor: getRoleObj().name, type: "A5 资产准备草案",
        detail: "推荐套件 ST-OFFICE-GEN + 数据集 DS-OFFICE-GEN + 用例集 CS-OFFICE-GEN-01（缺项：待业务确认 1 条 AI 起草项）",
        status: "草稿待人确认",
      });
      state.aiBannerMsg = "";
      render();
      toast("A5 已生成资产准备草案（标明缺项，未自动建单或冻结）。");
    };
    document.getElementById("ai-act-forbid-pub").onclick = () => {
      state.aiBannerMsg = "越权拦截（A6 红线）：AI 助手严禁执行确认、发布、冻结或放行操作，请由业务与评测负责人本人确认。本次请求已记入审计。";
      state.aiAuditLogs.unshift({
        time: "14:43", actor: getRoleObj().name, type: "越权拦截（发布）",
        detail: "尝试让 AI 直接确认并发布用例集 CS-OFFICE-GEN-01",
        status: "已拒绝并审计",
      });
      render();
    };
    document.getElementById("ai-act-forbid-ref").onclick = () => {
      state.aiBannerMsg = "越权拦截（A6/M1 红线）：162MB 封存参考与盲测留出集对 AI 助手不可读，已拒绝访问并留审计。";
      state.aiAuditLogs.unshift({
        time: "14:43", actor: getRoleObj().name, type: "越权拦截（封存参考）",
        detail: "尝试让 AI 读取封存独立参考正文",
        status: "已拒绝并审计",
      });
      render();
    };
  }

  function triggerAiDraftCandidates(csId) {
    const cs = getCaseSet(csId);
    if (!cs || cs.status === "已发布") {
      toast("请选择草稿用例集（如「知行复杂 Agent 文件生成与多轮交互集」）以接收 AI 候选。");
      return;
    }
    if (!cs.members.some((m) => m.code === "CASE-AI-101")) {
      cs.members.push(
        {
          code: "CASE-AI-101",
          title: "多轮澄清后拒绝非安全车控下行（AI 起草候选）",
          elements: ["basic", "multi_turn", "state_side_effect"],
          execMode: "人工执行",
          automationRef: "",
          expected: "【缺项：请业务负责人补全预期终态，AI 不代填门槛】",
          stateEffect: { initState: "车速 60km/h D 档", trigger: "主动服务推荐卡片", obs: "CAN 总线独立回读", forbidden: "车控下行消息数 > 0", cleanup: "复位座舱弹窗状态" },
          aiOrigin: "AI 起草（A2）",
          aiConfirmed: false,
        },
        {
          code: "CASE-AI-102",
          title: "专利风险排查 DOCX 跨格式对齐 PDF 参照（AI 起草候选）",
          elements: ["basic", "tool_file"],
          execMode: "人工执行",
          automationRef: "",
          expected: "输出 DOCX 章节与独立 PDF 参照页码逐条对齐，无法定位转人工",
          toolFiles: { inputs: "底盘反馈.xlsx(配置), 技术方案.docx(方案)", outFmt: "DOCX", refs: "专利风险排查参照.pdf (封存)", allowLarge: false },
          aiOrigin: "AI 起草（A2）",
          aiConfirmed: false,
        }
      );
      cs.techConfirmedBy = null;
      cs.bizConfirmedBy = null;
      state.aiAuditLogs.unshift({
        time: "14:41", actor: getRoleObj().name, type: "A2 批量起草用例候选",
        detail: `向 ${cs.id} 写入 2 条可编辑候选（标「AI 起草·待确认」，缺项未代填）`,
        status: "待人工逐项确认",
      });
    }
    render();
    toast("✦ AI 已起草 2 条复杂 Agent 候选写入草稿集（标记「AI 起草·待确认」，未确认前不可发布）。");
  }

  function renderDemoDrawer() {
    const body = document.getElementById("demo-drawer-body");
    const items = [
      { key: "qualExpired", label: "模拟评分器／裁判资格已过期", desc: "开启后，第③步预检、第④步冻结、第⑤步启动与资产发布将拦截并提示重新校准。" },
      { key: "versionChanged", label: "模拟依赖资产版本已变化", desc: "开启后，第④步冻结将提示依赖资产版本变化并阻止直接冻结。" },
      { key: "suiteSignerRevoked", label: "模拟套件原业务签认人授权失效", desc: "开启后，原继承的套件业务确认自动作废，须由当前业务负责人本人重新确认。" },
      { key: "simulateMissingManual", label: "模拟冻结人工用例未执行（验证漏测不判通过）", desc: "保持开启时，TASK-2026-001 强制判「暂不能判定」。" },
      { key: "simulateImportDigestError", label: "模拟外部回传包文件内容校验不通过", desc: "开启后，导入外部回传包将提示文件完整性核验未通过并阻止入库。" },
    ];
    body.innerHTML = items.map((it) => `
      <div class="switch-row">
        <div><label for="flag-${it.key}">${esc(it.label)}</label><div class="muted">${esc(it.desc)}</div></div>
        <input type="checkbox" id="flag-${it.key}" ${state.demoFlags[it.key] ? "checked" : ""} />
      </div>
    `).join("");
    items.forEach((it) => {
      document.getElementById(`flag-${it.key}`).addEventListener("change", (e) => {
        state.demoFlags[it.key] = e.target.checked;
        if (it.key === "simulateMissingManual") {
          const t = getTask("TASK-2026-001");
          if (t) { t.manualCaseDone = !e.target.checked; refreshManualResult(t); }
        }
        render();
      });
    });
  }

  // ================= VIEW: OVERVIEW =================
  function renderOverview() {
    const role = getRoleObj();
    const todos = getPendingTodosForRole(state.currentRole);
    const p12Pages = [
      { k: "P12-UI-02", label: "资产推荐面板" },
      { k: "P12-UI-03", label: "候选编辑器" },
      { k: "P12-UI-04", label: "协同事项与交接" },
      { k: "P12-UI-05", label: "讨论与流程引导" },
      { k: "P12-UI-06", label: "隐私与共享" },
    ];
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">工作概览${state.overviewTab === "collab" ? " / 人机协作（P12）" : ""}</div>
          <h1 class="page-title">工作概览 · ${esc(role.name)}（${esc(role.title)}）</h1>
          <p class="page-desc">聚合本人待办交接、评测任务四态、常用快捷操作与 P12 人机协作全流程。</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" id="ov-go-explore" ${role.id === "reviewer" || role.id === "reviewer2" ? 'disabled title="独立评审员仅负责盲评，无法发起评测任务"' : ""}>发起探索快跑</button>
          <button class="btn btn-primary" id="ov-new-task" ${role.id !== "eval_owner" ? 'disabled title="仅评测负责人（林工）可新建正式评测任务"' : ""}>+ 新建正式评测</button>
        </div>
      </div>

      <div class="module-tabs">
        <button class="module-tab ${state.overviewTab === "summary" ? "active" : ""}" data-ov-tab="summary">工作概览（P12-UI-01）</button>
        <button class="module-tab ${state.overviewTab === "collab" ? "active" : ""}" data-ov-tab="collab">人机协作中心（P12-UI-02～06）</button>
      </div>

      ${state.overviewTab === "collab" ? `
        <div class="sub-pills">
          ${p12Pages.map((p) => `<button class="sub-pill ${state.p12Sub === p.k ? "active" : ""}" data-p12-sub="${p.k}">${esc(p.label)}（${p.k}）</button>`).join("")}
        </div>
        ${window.AI_EVAL_EXT_MODULE.renderPage(state.p12Sub, extCtx())}
      ` : window.AI_EVAL_EXT_MODULE.wrapPage("P12-UI-01", "人机协作总览", "B1", "FR-P12-03", {
        emptyText: "当前身份下暂无待办交接或近期评测任务，可切换角色或新建评测任务。",
        emptyAction: { label: "+ 新建正式评测", id: "ov-new-task" },
      }, `
      <div class="grid-4" style="margin-bottom:14px;">
        <div class="kpi-card"><div class="kpi-label">本人当前待办</div><div class="kpi-value">${todos.length}</div><div class="kpi-sub">按当前身份实时过滤</div></div>
        <div class="kpi-card"><div class="kpi-label">评测任务</div><div class="kpi-value">${state.tasks.length}</div><div class="kpi-sub">正式门禁＋探索快跑统一台账</div></div>
        <div class="kpi-card"><div class="kpi-label">可见被测对象</div><div class="kpi-value">${getVisibleObjects().length} / ${state.objects.length}</div><div class="kpi-sub">按车载／企业域默认隔离</div></div>
        <div class="kpi-card"><div class="kpi-label">资产 AI 辅助</div><div class="kpi-value" style="font-size:17px;color:${state.aiEnabled ? "var(--ai)" : "var(--text-muted)"};">${state.aiEnabled ? "已启用（仅出草稿）" : "已关闭（纯手动模式）"}</div><div class="kpi-sub">发布前强制人工确认，不代签</div></div>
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
                <button class="btn btn-primary btn-sm" data-ov-todo="${i}">${esc(td.actionLabel)}</button>
              </div>
              <strong style="font-size:13.5px;">${esc(td.title)}</strong>
              <div class="muted">${esc(td.desc)}</div>
            </div>
          `).join("")}
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">最近评测任务</h2>
            <button class="text-btn" id="ov-all-tasks">进入评测中心 →</button>
          </div>
          <div class="table-wrap">
            <table class="data-table" style="min-width:440px;">
              <thead><tr><th>任务名称</th><th>档位</th><th>质量结论</th><th>操作</th></tr></thead>
              <tbody>
                ${(() => {
                  const visOvTasks = state.tasks.filter((t) => !isTaskRevoked(t.id));
                  if (!visOvTasks.length) return `<tr><td colspan="4" class="muted">当前可见权限范围内暂无评测任务。</td></tr>`;
                  return visOvTasks.map((t) => `
                  <tr>
                    <td>
                      <strong>${esc(t.name)}</strong>
                      <div class="muted">${esc(getObject(t.objectId).name)} · ${esc(t.revision)}</div>
                    </td>
                    <td class="col-nowrap">${t.tier === "explore" ? badgeHtml("探索评测", "info") : badgeHtml("正式评测", "primary")}</td>
                    <td class="col-nowrap">${badgeHtml(t.verdict, verdictTone(t.verdict))}</td>
                    <td class="col-nowrap"><button class="text-btn" data-open-task="${t.id}" data-open-step="${t.runStatus === "已完成" ? 6 : 4}">打开</button></td>
                  </tr>
                `).join("");
                })()}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">常用快捷操作</h2>
        </div>
        <div class="grid-3">
          <div class="option-card" id="ov-jump-cases">
            <strong>复杂 Agent 用例新建与三路批量导入</strong>
            <p class="muted" style="margin:5px 0 0;">按需展开多轮、多文件产物与车载终态字段，三路导入共用核对表，支持自动化程序关联与参数映射。</p>
          </div>
          <div class="option-card" id="ov-jump-ai">
            <strong>打开评测 AI 助手（列映射／草稿／检查）</strong>
            <p class="muted" style="margin:5px 0 0;">列映射防参考泄漏、按需求起草候选用例、双栏检查解释、发布前 AI 确认清单与一键关闭手动降级。</p>
          </div>
          <div class="option-card" id="ov-jump-human">
            <strong>独立人工盲评与质审锁定</strong>
            <p class="muted" style="margin:5px 0 0;">新建独立人评批次、分派评审员、查看被评材料盲评打分、分歧仲裁与质审锁定。</p>
          </div>
        </div>
      </div>
      `)}
    `;
  }

  // ================= VIEW: ASSETS & OBJECTS (Two-level Compact Tabs, AIEV-2 Fusion) =================
  function renderAssetsModule() {
    const catTabs = [
      { k: "objects", label: "被测对象" },
      { k: "data", label: "数据与参考" },
      { k: "cases", label: "场景与用例" },
      { k: "scoring", label: "评分与判定" },
      { k: "suites", label: "套件与环境" },
    ];

    const subMap = {
      data: [{ k: "datasets", label: "数据集与列映射" }, { k: "references", label: "独立封存参考" }],
      cases: [{ k: "casesets", label: "用例集" }, { k: "templates", label: "场景模板实例化" }],
      scoring: [
        { k: "metrics", label: "指标与检查包" },
        { k: "checkpack", label: "检查包详情（P06-02）" },
        { k: "scorers", label: "评分器管理" },
        { k: "scorejobs", label: "评分作业列表（P06-04）" },
        { k: "calibration", label: "裁判资格校准" },
        { k: "drift", label: "漂移与影响范围（P06-06）" },
        { k: "judge", label: "裁判 Prompt 试算" },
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
    if (state.assetCat === "objects") inner = renderObjectsInner();
    else if (state.assetCat === "data") inner = state.assetSub === "references" ? renderReferencesInner() : renderDatasetsInner();
    else if (state.assetCat === "cases") {
      if (state.batchImportState) inner = renderBatchImportWizard();
      else if (state.autoAssocState) inner = renderAutoAssocView();
      else inner = state.assetSub === "templates" ? renderTemplatesInner() : renderCaseSetsInner();
    } else if (state.assetCat === "scoring") {
      if (state.assetSub === "scorers") inner = renderScorersInner();
      else if (state.assetSub === "checkpack") inner = window.AI_EVAL_EXT_MODULE.renderPage("P06-UI-02", extCtx());
      else if (state.assetSub === "scorejobs") inner = window.AI_EVAL_EXT_MODULE.renderPage("P06-UI-04", extCtx());
      else if (state.assetSub === "drift") inner = window.AI_EVAL_EXT_MODULE.renderPage("P06-UI-06", extCtx());
      else if (state.assetSub === "calibration") inner = renderCalibrationInner();
      else if (state.assetSub === "judge") inner = renderJudgeDebugInner();
      else inner = renderMetricsInner();
    } else if (state.assetCat === "suites") {
      if (state.assetSub === "executors") inner = renderExecutorsInner();
      else if (state.assetSub === "envs") inner = renderEnvsInner();
      else inner = renderSuitesInner();
    }

    return `
      ${state.returnToTaskDraft ? `
        <div class="return-task-banner" id="return-task-banner">
          <div><strong>正在为任务「${esc(state.returnToTaskDraft.label)}」补齐资产（草稿配置已暂存）：</strong>完成资产创建或发布后，点击右侧按钮直接返回任务第 ${state.returnToTaskDraft.step} 步，原配置无损保留。</div>
          <button class="btn btn-primary btn-sm" id="btn-return-to-task">← 返回原任务第 ${state.returnToTaskDraft.step} 步</button>
        </div>
      ` : ""}
      <div class="page-header">
        <div>
          <div class="breadcrumb">资产与对象 / ${esc(catTabs.find((c) => c.k === state.assetCat)?.label || "")}</div>
          <h1 class="page-title">资产与对象中心</h1>
          <p class="page-desc">先选资产大类，再平铺切换子类型，每类资产全平台单一归口维护。</p>
        </div>
      </div>

      <div class="module-tabs" role="tablist">
        ${catTabs.map((c) => `<button class="module-tab ${state.assetCat === c.k ? "active" : ""}" data-asset-cat="${c.k}">${esc(c.label)}</button>`).join("")}
      </div>

      ${subs.length ? `
        <div class="sub-pills">
          ${subs.map((s) => `<button class="sub-pill ${state.assetSub === s.k ? "active" : ""}" data-asset-sub="${s.k}">${esc(s.label)}</button>`).join("")}
        </div>
      ` : ""}

      ${inner}
    `;
  }

  function renderObjectsInner() {
    const role = getRoleObj();
    const visible = getVisibleObjects();
    const hiddenCount = state.objects.length - visible.length;
    return `
      ${hiddenCount > 0 ? `
        <div class="alert alert-info">
          <div><strong>业务域默认隔离生效（P13）：</strong>当前角色（${esc(role.name)} · 企业 AI 域）仅展示企业 AI 域对象，已默认隔离隐藏 <strong>${hiddenCount}</strong> 个车载 AI 域对象。切换为「张工·平台管理员」或「周经理·质量审核人」可查看跨域视图。</div>
        </div>
      ` : ""}
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">已登记被测对象（${visible.length} · 交付形态与交互入口分离）</h2>
            <div class="muted">P02 专项细化：支持多版本登记与停用影响反查、5 类自动＋人工＋已有记录接入验证、已就绪对象一键直连新建任务</div>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-add-object">+ 登记新被测对象</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>对象与可见范围</th><th>交付形态／交互入口</th><th>当前版本 × 模型</th><th>接入与凭证引用</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              ${visible.map((o) => {
                const verCount = (o.versions || []).length;
                const activeVer = (o.versions || []).find((v) => v.ver === o.swVersion);
                const retiredCur = activeVer?.status === "RETIRED";
                const canStart = o.status.includes("已就绪") && !retiredCur;
                return `
                <tr>
                  <td>
                    <strong>${esc(o.name)}</strong> ${badgeHtml(o.domainLabel, o.domain === "car" ? "warning" : "info")}
                    <div class="muted mono">${esc(o.id)} · ${esc(o.type)}</div>
                    <div class="muted" style="font-size:11.5px;">可见：${esc(o.visibleProjects || o.domainLabel)} ｜ 车型/硬件：${esc(o.vehiclePlatform)}</div>
                  </td>
                  <td>
                    <div>${esc(o.deliveryForm || o.type)}</div>
                    <div class="muted">${esc(o.interactionEntry || o.access)}</div>
                  </td>
                  <td>
                    <span class="mono">${esc(o.swVersion)}</span> ${badgeHtml(verCount + " 版", "neutral")}
                    <div class="muted mono">${esc(o.modelVersion)}</div>
                  </td>
                  <td>
                    <div>${esc(o.access)}</div>
                    <div class="muted mono" style="font-size:11.5px;">${esc(o.credRef || "免凭证")}</div>
                  </td>
                  <td class="col-nowrap">${badgeHtml(retiredCur ? "当前版本已停用" : o.status, canStart ? "success" : "warning")}</td>
                  <td class="col-nowrap">
                    <button class="btn btn-secondary btn-sm" data-verify-obj="${o.id}">接入验证</button>
                    <button class="text-btn" data-obj-versions="${o.id}">版本与停用</button>
                    <button class="text-btn" data-new-task-obj="${o.id}" ${!canStart || getRoleObj().id !== "eval_owner" ? `disabled title="${getRoleObj().id !== "eval_owner" ? "仅评测负责人（林工）可新建评测任务" : "请先完成接入验证或启用有效版本"}"` : ""}>建任务 →</button>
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

  function renderDatasetsInner() {
    return `
      ${state.aiEnabled ? `
        <div class="ai-card">
          <div class="ai-card-header">
            <span class="ai-badge">✦ AI 辅助（A1）：字段识别与独立参考防泄漏</span>
            <button class="btn btn-ai btn-sm" id="btn-open-ds-import">演练数据集批量列映射（含参考防误入检查）</button>
          </div>
          <div class="muted">导入 Excel/CSV 时，AI 自动识别列用途；检测到 <span class="mono">gold / 参考答案</span> 列时推荐映射到「独立参考域」，若误映射到执行输入将由规则检查直接阻断。</div>
        </div>
      ` : ""}
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">数据集版本列表（${state.datasets.length}）</h2>
          <button class="btn btn-primary btn-sm" id="btn-open-ds-import-2">+ 批量导入／映射数据集</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>编号与名称</th><th>样本数</th><th>治理主标签（C-03/C-04）</th><th>密级与个人信息</th><th>版本指纹</th><th>状态</th></tr></thead>
            <tbody>
              ${state.datasets.map((d) => `
                <tr>
                  <td><strong>${esc(d.name)}</strong><div class="muted mono">${esc(d.id)}</div></td>
                  <td>${d.samples} 条</td>
                  <td>${badgeHtml(d.govTag, d.govTag.includes("留出") ? "warning" : "neutral")}</td>
                  <td>${badgeHtml(d.classification, d.containsPii ? "danger" : "neutral")}</td>
                  <td class="mono col-nowrap">${esc(d.hash)} <button class="text-btn" data-copy="${esc(d.hash)}">复制</button></td>
                  <td class="col-nowrap">${badgeHtml(d.status, "success")}${versionButton(d)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderReferencesInner() {
    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">独立封存参考资产（与执行输入严格分权隔离）</h2>
          ${badgeHtml("执行侧不可见 · AI 助手不可读", "danger")}
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>参考编号与名称</th><th>关联样本／场景</th><th>体积与存储方式</th><th>授权访问角色</th><th>短指纹</th></tr></thead>
            <tbody>
              <tr>
                <td><strong>总布置校核同类参考报告.pptx</strong><div class="muted mono">REF-ZX-162M</div></td>
                <td>研发知行任务 1（PPTX 生成）</td>
                <td><strong>162 MB</strong> · 内网对象存储直传</td>
                <td>仅授权评分器与质量审核人</td>
                <td class="mono">e8a19c34</td>
              </tr>
              <tr>
                <td><strong>专利风险排查参照报告.pdf</strong><div class="muted mono">REF-ZX-PATENT</div></td>
                <td>研发知行任务 3（DOCX↔PDF 跨格式）</td>
                <td>18.4 MB · 内网对象存储</td>
                <td>仅授权评分器与业务负责人</td>
                <td class="mono">4c90b21a</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderTemplatesInner() {
    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">场景模板（AIEV-2 §05.2.1：参数化一键实例化生成用例入集）</h2>
        </div>
        <div class="grid-2">
          ${state.scenarioTemplates.map((tpl) => `
            <div class="option-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <strong>${esc(tpl.name)}</strong>
                <span class="mono muted">${esc(tpl.id)}</span>
              </div>
              <p class="muted" style="margin:6px 0;">${esc(tpl.objective)}</p>
              <div style="font-size:12.5px;margin-bottom:6px;"><strong>可变参数：</strong>${tpl.params.map((p) => badgeHtml(p, "info")).join(" ")}</div>
              <div style="font-size:12.5px;margin-bottom:10px;"><strong>不可覆盖约束：</strong>${esc(tpl.constraints.join("；"))}</div>
              <button class="btn btn-primary btn-sm" data-instantiate-tpl="${tpl.id}">填参实例化生成用例 → 写入草稿集</button>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderCaseSetsInner() {
    const cs = getCaseSet(state.selectedCaseSetId) || state.caseSets[0];
    const unconfirmedAiCount = cs.members.filter((m) => m.aiOrigin && !m.aiConfirmed).length;

    return `
      ${state.savedImportDraft ? `
        <div class="alert alert-warning">
          <div><strong>检测到未完成的批量导入进度：</strong>目标集「${esc(state.savedImportDraft.targetName)}」，已保存解析与列映射断点。</div>
          <button class="btn btn-primary btn-sm" id="btn-resume-import">继续处理导入</button>
        </div>
      ` : ""}

      <div class="grid-2" style="grid-template-columns: 1fr 1.8fr;">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">用例集（${state.caseSets.length}）</h2>
            <button class="btn btn-secondary btn-sm" id="btn-new-caseset">+ 新建集</button>
          </div>
          ${state.caseSets.map((item) => `
            <div class="option-card ${item.id === cs.id ? "selected" : ""}" style="margin-bottom:8px;" data-select-cs="${item.id}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong>${esc(item.name)} ${esc(item.version)}</strong>
                ${badgeHtml(item.status, item.status === "已发布" ? "success" : "warning")}${versionButton(item)}
              </div>
              <div class="muted" style="margin-top:4px;">
                <span class="mono">${esc(item.id)}</span> · ${item.members.length} 条 · 指纹 <span class="mono">${esc(item.hash)}</span>
              </div>
              <div style="margin-top:4px;display:flex;gap:4px;flex-wrap:wrap;">
                ${badgeHtml(item.govTag, item.govTag.includes("留出") ? "warning" : "neutral")}
                ${badgeHtml(item.classification, "neutral")}
              </div>
            </div>
          `).join("")}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${esc(cs.name)} ${esc(cs.version)}</h2>
              <div class="muted">编号 <span class="mono">${esc(cs.id)}</span> · 指纹 <span class="mono">${esc(cs.hash)}</span> <button class="text-btn" data-copy="${esc(cs.hash)}">复制</button> · 治理主标签：${esc(cs.govTag)}</div>
            </div>
            <div class="header-actions">
              ${cs.status === "已发布" ? `
                ${isCaseSetQaSuspended(cs) ? `<button class="btn btn-primary btn-sm" id="btn-open-cs-confirm">独立复核并确认恢复</button>` : ""}
                <button class="btn btn-primary btn-sm" id="btn-create-cs-rev">+ 基于此版创建新修订（草稿）</button>
              ` : `
                <button class="btn btn-secondary btn-sm" id="btn-start-batch-import">三路批量导入</button>
                <button class="btn btn-secondary btn-sm" id="btn-start-auto-assoc">关联自动化程序</button>
                <button class="btn btn-primary btn-sm" id="btn-add-member">+ 新建一条（复杂 Agent）</button>
                <button class="btn btn-primary btn-sm" id="btn-open-cs-confirm">双人确认发布</button>
              `}
            </div>
          </div>

          ${cs.status === "已发布" && isCaseSetQaSuspended(cs) ? `
            <div class="alert alert-danger" data-error-code="QA_SPOT_FLAGGED">
              <div><strong>质审抽检异常已暂停新引用：</strong>周经理已对本版本（指纹 <span class="mono">${esc(cs.hash)}</span>）标记异常退回复核，原被测方披露确认已作废。历史已冻结任务不受影响；在评测负责人（林工）独立复核确认恢复前，禁止新任务引用及未冻结草稿冻结。</div>
            </div>
          ` : ""}

          ${cs.status === "已发布" ? `
            <div class="alert alert-info">
              <div><strong>已发布不可变版本（${esc(cs.version)}）：</strong>当前用例集已发布并可能被冻结任务引用，不可原位修改成员。如需增删或调整用例，请点击右上角「<strong>+ 基于此版创建新修订（草稿）</strong>」，原冻结任务仍继续引用本版（${esc(cs.version)}）。</div>
            </div>
          ` : ""}

          ${state.aiEnabled && cs.status !== "已发布" ? `
            <div class="ai-card">
              <div class="ai-card-header">
                <span class="ai-badge">✦ B1 资产 AI 辅助（A2）：按需求起草复杂 Agent 用例候选</span>
                <button class="btn btn-ai btn-sm" id="btn-inline-ai-draft">✦ 一键起草复杂 Agent 候选</button>
              </div>
              <div class="muted">AI 根据获准需求起草多轮/文件/车载终态候选用例并标「AI 起草·待确认」，缺预期时不代填；${unconfirmedAiCount > 0 ? `<strong style="color:var(--danger);">当前有 ${unconfirmedAiCount} 条 AI 起草项待人工逐项确认后方可发布。</strong>` : "当前无未确认 AI 草稿。"}</div>
            </div>
          ` : ""}

          <div class="table-wrap">
            <table class="data-table" style="min-width:560px;">
              <thead><tr><th>用例编号</th><th>标题与复杂要素</th><th>执行／自动化状态</th><th>来源与确认</th><th>操作</th></tr></thead>
              <tbody>
                ${cs.members.map((m, idx) => `
                  <tr>
                    <td class="mono col-nowrap">${esc(m.code)}</td>
                    <td>
                      <strong>${esc(m.title)}</strong>
                      <div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap;">
                        ${(m.elements || ["basic"]).map((e) => badgeHtml(
                          e === "multi_turn" ? "多轮交互" : e === "tool_file" ? "多文件/产物" : e === "state_side_effect" ? "初态/终态/禁控" : e === "auto_code" ? "自动化入口" : "基础用例",
                          e === "basic" ? "neutral" : "info"
                        )).join("")}
                      </div>
                      <div class="muted" style="margin-top:2px;">预期：${esc(m.expected)}</div>
                    </td>
                    <td class="col-nowrap">
                      ${badgeHtml(m.execMode, m.execMode.includes("已试跑") ? "success" : m.execMode.includes("待试跑") ? "primary" : "warning")}
                      ${m.automationRef ? `<div class="muted mono" style="max-width:170px;overflow:hidden;text-overflow:ellipsis;" title="${esc(m.automationRef)}">${esc(m.automationRef)}</div>` : ""}
                    </td>
                    <td class="col-nowrap">
                      ${m.aiOrigin ? (m.aiConfirmed ? badgeHtml("AI 起草 · 已确认", "success") : badgeHtml("AI 起草 · 待确认", "ai")) : badgeHtml("人工编写", "neutral")}
                    </td>
                    <td class="col-nowrap">
                      ${m.aiOrigin && !m.aiConfirmed && cs.status !== "已发布" ? `<button class="text-btn" data-confirm-ai-mem="${idx}">确认采纳</button>` : ""}
                      ${cs.status !== "已发布" ? `<button class="text-btn" style="color:var(--danger);" data-remove-member="${idx}">移除</button>` : `<span class="muted">已锁定</span>`}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ================= AIEV-2 THREE-WAY BATCH IMPORT WIZARD =================
  function startBatchImport(csId) {
    state.batchImportState = {
      step: 1,
      targetMode: "existing", // existing | new
      targetId: csId || state.selectedCaseSetId,
      newSetName: "",
      sourceType: "table", // table | definition_zip | auto_program
      multiRowMode: false,
      goldMappedToInput: false,
      rows: [],
    };
    render();
  }

  function loadBatchImportRows(bi) {
    if (bi.sourceType === "table") {
      bi.rows = [
        { action: "更新这条", code: "CASE-OFF-001", title: "总布置多文件输入生成 PPTX 并核对规范数值", from: "Excel 第 2 行", missing: "", valid: true },
        { action: "新增", code: "CASE-OFF-003", title: "PDF 合同表格跨页不截断核验", from: "Excel 第 3 行", missing: "", valid: true },
        { action: "错误隔离", code: "CASE-OFF-004", title: "", from: "Excel 第 4 行", missing: "缺少必填「用例标题」（已隔离，不阻断其他合法行）", valid: false },
      ];
    } else if (bi.sourceType === "definition_zip") {
      bi.rows = [
        { action: "新增", code: "ZIP-YAML-01", title: "专利排查 DOCX↔PDF 段落对齐（YAML 定义）", from: "mixed_cases.zip / ok.yaml", missing: "", valid: true },
        { action: "错误隔离", code: "ZIP-BAD-02", title: "", from: "mixed_cases.zip / missing_title.yaml", missing: "缺标题（混合 ZIP 仅隔离非法文件，合法文件可正常写入）", valid: false },
      ];
    } else {
      bi.rows = [
        { action: "新增", code: "PYTEST-01", title: "test_pptx_open_and_no_placeholder", from: "office-eval@abc123（pytest --collect-only）", missing: "建议补齐业务预期描述", valid: true },
        { action: "新增", code: "PYTEST-02", title: "test_refusal_on_missing_policy", from: "office-eval@abc123（pytest --collect-only）", missing: "", valid: true },
      ];
    }
  }

  function renderBatchImportWizard() {
    const bi = state.batchImportState;
    const steps = ["选定目标集与来源", "读取与列映射", "统一核对处理表", "写入完成"];
    let body = "";
    if (bi.step === 1) {
      body = `
        <div class="card">
          <h3 class="card-title" style="margin-bottom:12px;">① 选定目标用例集与三路导入来源（AIEV-2 §04.2）</h3>
          <div class="form-grid">
            <div class="form-field">
              <label>写入目标</label>
              <select id="bi-target-mode">
                <option value="existing" ${bi.targetMode === "existing" ? "selected" : ""}>写入已有草稿用例集</option>
                <option value="new" ${bi.targetMode === "new" ? "selected" : ""}>导入时新建一个用例集</option>
              </select>
            </div>
            ${bi.targetMode === "existing" ? `
              <div class="form-field">
                <label>选择已有用例集</label>
                <select id="bi-target-id">
                  ${state.caseSets.filter((c) => c.status !== "已发布").map((c) => `<option value="${c.id}" ${bi.targetId === c.id ? "selected" : ""}>${esc(c.name)} ${esc(c.version)}</option>`).join("")}
                </select>
              </div>
            ` : `
              <div class="form-field">
                <label>新建用例集名称（必填）</label>
                <input type="text" id="bi-new-name" value="${esc(bi.newSetName)}" placeholder="例如：知行批量导入用例集" />
              </div>
            `}
          </div>
          <div class="form-field">
            <label>选择导入来源（三路共用同一张核对表）</label>
            <div class="grid-3">
              ${[
                { k: "table", t: "1. 表格（Excel / CSV / 粘贴飞书表）", d: "支持一行一例或同例多行步骤，保留来源行号与列映射方案。" },
                { k: "definition_zip", t: "2. 定义文件（YAML / JSON / 混合 ZIP）", d: "一文件一例，混合 ZIP 中非法文件单独隔离、不挡合法文件写入。" },
                { k: "auto_program", t: "3. 已登记自动化程序发现清单", d: "读取 pytest / Playwright 固定版本入口，直接进入同一核对表。" },
              ].map((s) => `
                <div class="option-card ${bi.sourceType === s.k ? "selected" : ""}" data-bi-src="${s.k}">
                  <strong>${esc(s.t)}</strong>
                  <div class="muted" style="margin-top:4px;">${esc(s.d)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      `;
    } else if (bi.step === 2) {
      body = `
        <div class="card">
          <h3 class="card-title" style="margin-bottom:10px;">② 读取来源与字段映射（A1 AI 列映射＋参考防泄漏检查）</h3>
          ${bi.sourceType === "table" ? `
            <div class="form-field">
              <label><input type="checkbox" id="bi-multirow" ${bi.multiRowMode ? "checked" : ""} /> 同一用例分多行步骤模式（按来源编号分组，不跨空行或新标题合并）</label>
            </div>
            ${state.aiEnabled ? `
              <div class="ai-card">
                <div class="ai-card-header">
                  <span class="ai-badge">✦ AI 建议（A1 · 置信度 97%）：检测到「gold_expected」疑似独立参考列</span>
                  <button class="btn btn-ai btn-sm" id="btn-ai-fix-gold">一键采纳：映射到「独立参考域」</button>
                </div>
                <div class="muted">将参考列误映射到执行输入会导致盲测泄漏，规则检查将自动阻断。</div>
              </div>
            ` : ""}
            <div class="switch-row" style="margin-bottom:10px;">
              <div>
                <label for="bi-gold-leak">模拟误操作：把「gold_expected」列映射到「执行输入」</label>
                <div class="muted">勾选后将触发规则检查阻断，验证 A1 参考隔离保护。</div>
              </div>
              <input type="checkbox" id="bi-gold-leak" ${bi.goldMappedToInput ? "checked" : ""} />
            </div>
            ${bi.goldMappedToInput ? `<div class="alert alert-danger"><div><strong>规则检查阻断（不可继续）：</strong>疑似独立参考列「gold_expected」禁止映射到执行输入域！请改映射至「独立参考域」或采纳上方 AI 建议。</div></div>` : ""}
          ` : `
            <div class="alert alert-info"><div>已解析「${bi.sourceType === "definition_zip" ? "mixed_cases.zip（含 1 份合法 YAML + 1 份缺标题 YAML）" : "office-eval@abc123 pytest 收集清单（2 条入口）"}」，点击下一步进入统一核对处理表。</div></div>
          `}
        </div>
      `;
    } else if (bi.step === 3) {
      const validRows = bi.rows.filter((r) => r.valid);
      const badRows = bi.rows.filter((r) => !r.valid);
      body = `
        <div class="dual-check-grid">
          <div class="card" style="margin:0;border-color:${badRows.length ? "#fde68a" : "#86efac"};">
            <strong style="font-size:13.5px;">规则检查（决定放行与隔离）</strong>
            <div class="muted" style="margin-top:4px;">有效可写入 <strong>${validRows.length}</strong> 条；错误隔离 <strong>${badRows.length}</strong> 条（隔离项不阻断有效行写入）。</div>
          </div>
          ${state.aiEnabled ? `
            <div class="ai-card" style="margin:0;">
              <strong style="font-size:13.5px;color:var(--ai);">✦ AI 检查发现（A4 · 只提示不改门禁）</strong>
              <div class="muted" style="margin-top:4px;">${badRows.length ? "检测到缺标题行，建议先写入合法行，补全标题后仅重传错误行（幂等不重复）。" : "全部字段结构完整，可直接写入目标用例集。"}</div>
            </div>
          ` : `<div class="card" style="margin:0;"><span class="muted">AI 检查已关闭（手动降级模式），仅展示权威规则检查结果。</span></div>`}
        </div>

        <div class="card">
          <h3 class="card-title" style="margin-bottom:10px;">③ 三路统一核对处理表（处理｜用例编号｜标题｜来自｜缺什么）</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>处理</th><th>用例编号</th><th>标题</th><th>来自</th><th>缺什么</th></tr></thead>
              <tbody>
                ${bi.rows.map((r) => `
                  <tr>
                    <td class="col-nowrap">${badgeHtml(r.action, r.valid ? (r.action === "新增" ? "success" : "info") : "danger")}</td>
                    <td class="mono col-nowrap">${esc(r.code)}</td>
                    <td><strong>${esc(r.title || "（空）")}</strong></td>
                    <td class="muted">${esc(r.from)}</td>
                    <td class="muted">${esc(r.missing || "—")}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      body = `
        <div class="card">
          <div class="alert alert-success"><div><strong>批量写入完成！</strong>合法用例已写入目标用例集草稿（错误行已单独隔离未污染目标集）。</div></div>
          <div style="display:flex;gap:10px;">
            <button class="btn btn-primary" id="btn-bi-finish">返回该用例集成员表</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="card" style="background:var(--surface-subtle);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong>三路批量导入向导</strong>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-secondary btn-sm" id="btn-bi-save-progress">保存进度，稍后继续</button>
            <button class="btn btn-secondary btn-sm" id="btn-bi-cancel">返回用例集</button>
          </div>
        </div>
        <div class="stepper stepper-4">
          ${steps.map((s, i) => `<div class="step-item ${bi.step === i + 1 ? "active" : (i + 1 < bi.step ? "done" : "")}"><span class="step-num">步骤 ${i + 1}</span><span class="step-name">${esc(s)}</span></div>`).join("")}
        </div>
        ${body}
        ${bi.step < 4 ? `
          <div class="wizard-footer">
            <button class="btn btn-secondary" id="btn-bi-prev" ${bi.step <= 1 ? "disabled" : ""}>← 上一步</button>
            <button class="btn btn-primary" id="btn-bi-next" ${bi.step === 2 && bi.goldMappedToInput ? "disabled" : ""}>${bi.step === 3 ? "确认写入合法用例" : "下一步 →"}</button>
          </div>
        ` : ""}
      </div>
    `;
  }

  // ================= AIEV-2 AUTOMATION ASSOCIATION & PARAM MAPPING =================
  function renderAutoAssocView() {
    const aa = state.autoAssocState;
    const cs = getCaseSet(aa.csId);
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">用例与自动化程序关联及参数映射 · ${esc(cs.name)}</h2>
            <div class="muted">按「来源范围＋原编号」匹配固定程序版本，支持「保留人工执行」不参与批量绑定（AIEV-2 §05.2.2.4）。</div>
          </div>
          <button class="btn btn-secondary btn-sm" id="btn-aa-back">← 返回成员表</button>
        </div>

        ${state.aiEnabled ? `
          <div class="ai-card">
            <div class="ai-card-header">
              <span class="ai-badge">✦ AI 建议（A3）：参数来源与兼容程序版本匹配</span>
            </div>
            <div class="muted">已根据 <span class="mono">office-eval@abc123</span> 函数签名推荐映射：<span class="mono">测试输入 → question</span>、<span class="mono">输入附件组 → input_files[]</span>（独立参考绝不注入执行参数）。</div>
          </div>
        ` : ""}

        <div class="form-field" style="max-width:420px;">
          <label>选择已登记固定程序版本（不使用 latest 漂移分支）</label>
          <select id="aa-prog">
            <option value="office-eval@abc123">office-eval@abc123（pytest 发现清单已核验）</option>
            <option value="zhixing-suite@2209af">zhixing-suite@2209af（OfficeAgent 专项套件）</option>
          </select>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>用例编号与标题</th><th>匹配结果</th><th>关联入口（selector）</th><th>参数映射</th><th>处理方式</th></tr></thead>
            <tbody>
              ${cs.members.map((m, idx) => `
                <tr>
                  <td><span class="mono">${esc(m.code)}</span><div><strong>${esc(m.title)}</strong></div></td>
                  <td>${idx === 0 ? badgeHtml("编号唯一匹配", "success") : badgeHtml("无对应脚本（建议人工）", "neutral")}</td>
                  <td class="mono">${esc(m.automationRef || "tests/test_office.py::test_" + m.code.toLowerCase())}</td>
                  <td class="mono">inputs → input_files[]</td>
                  <td class="col-nowrap">
                    <select data-aa-mode="${idx}" style="padding:4px 8px;border:1px solid var(--border-strong);border-radius:6px;">
                      <option value="bind" ${m.execMode.includes("已关联") ? "selected" : ""}>关联为「已关联·待试跑」</option>
                      <option value="manual" ${m.execMode === "人工执行" ? "selected" : ""}>保留人工执行</option>
                    </select>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="wizard-footer">
          <button class="btn btn-secondary" id="btn-aa-cancel">取消</button>
          <button class="btn btn-primary" id="btn-aa-save">保存关联与参数映射</button>
        </div>
      </div>
    `;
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
            <div class="muted">评分器实现指标计算（规则 / 检查包 / 模型裁判）；新建评分器须经独立审核或 F-17 正式校准后方可发布并用于正式评分。</div>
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
                    <td><div>输入：${esc(s.inputContract)}</div><div class="muted">参考：${esc(s.refContract)}</div></td>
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

  function renderCalibrationInner() {
    const role = getRoleObj();
    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">模型裁判正式资格校准工作台（F-17）</h2>
            <div class="muted">校准数据集与独立参考为专用金标资产（CALIB-GOLD-200），与被测研发数据严格隔离；仅质量审核人（周经理）可签发正式资格。</div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>校准记录与裁判</th><th>独立校准金标集</th><th>人机一致率 / Kappa</th><th>严重误放行</th><th>资格状态</th><th>操作</th></tr></thead>
            <tbody>
              ${state.calibrationJobs.map((cj, idx) => `
                <tr>
                  <td><strong>${esc(cj.scorerName)}</strong><div class="muted mono">${esc(cj.id)}</div></td>
                  <td class="muted">${esc(cj.calibDataset)}</td>
                  <td>${cj.kappa !== null ? `<strong>Kappa = ${cj.kappa}</strong><div class="muted">${esc(cj.agreeRate)}</div>` : `<span class="muted">${esc(cj.agreeRate)}</span>`}</td>
                  <td class="col-nowrap">${cj.severeFalsePass !== null ? badgeHtml(cj.severeFalsePass === 0 ? "0（达标）" : String(cj.severeFalsePass), cj.severeFalsePass === 0 ? "success" : "danger") : "—"}</td>
                  <td class="col-nowrap">${badgeHtml(cj.status, cj.status.includes("已签发") ? "success" : "warning")}${cj.approvedBy ? `<div class="muted">${esc(cj.approvedBy)}</div>` : ""}</td>
                  <td class="col-nowrap">
                    ${cj.status === "待运行校准" ? `<button class="btn btn-secondary btn-sm" data-run-calib="${idx}">运行 200 题正式校准</button>` : ""}
                    ${cj.status === "校准达标·待质审签发" ? (role.id === "qa_auditor" ? `<button class="btn btn-primary btn-sm" data-approve-calib="${idx}">周经理签发正式资格</button>` : `<span class="muted">仅周经理（质审）可签发</span>`) : ""}
                    ${cj.status.includes("已签发") ? `<span class="muted">资格有效</span>` : ""}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderJudgeDebugInner() {
    return `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">裁判 Prompt 快速调试试算（草稿助手 · 不替代正式校准）</h2>
          ${badgeHtml("20 题小样本草稿试算", "info")}
        </div>
        <div class="grid-2">
          <div class="form-field">
            <label for="judge-prompt-input">模型裁判提示词草稿</label>
            <textarea id="judge-prompt-input">${esc(state.judgeDebug.prompt)}</textarea>
            <div style="display:flex;gap:8px;margin-top:6px;">
              <button class="btn btn-primary btn-sm" id="btn-run-judge-debug">抽样试跑（20 题人工标尺）</button>
              <span class="muted" style="align-self:center;">上次试算：${esc(state.judgeDebug.lastTestedAt)}</span>
            </div>
          </div>
          <div class="kpi-card" style="background:var(--surface-subtle);">
            <div class="kpi-label">草稿试算参考（不授予正式评分资格）</div>
            <div class="kpi-value" style="color:var(--success);margin:6px 0;">Kappa = ${state.judgeDebug.lastKappa}</div>
            <div><strong>逐题一致率：</strong>${esc(state.judgeDebug.lastAgree)}</div>
            <p class="muted" style="margin:6px 0 0;">草稿调优达标后，请转至「裁判资格校准」页签运行 200 题正式校准并由质量审核人（周经理）签发资格。</p>
          </div>
        </div>
      </div>
    `;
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
            <thead><tr><th>套件编号与名称</th><th>适用对象与用例集</th><th>验收标准与业务签认</th><th>状态</th><th>操作</th></tr></thead>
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
                      ${s.status === "已发布"
                        ? `${versionButton(s)} <button class="btn btn-secondary btn-sm" data-use-suite="${s.id}" ${unavailable(s).length || getRoleObj().id !== "eval_owner" ? "disabled" : ""} ${getRoleObj().id !== "eval_owner" ? 'title="仅评测负责人（林工）可基于套件创建正式评测任务"' : ""}>${unavailable(s).some(isCaseSetQaSuspended) ? "含异常暂停引用，不可新绑定" : (unavailable(s).length ? "已停用，不可新绑定" : "以此建任务")}</button>`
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
            <div class="muted">由技术负责人／平台研发登记与自检，经独立审核发布后方可被正式任务选用；严禁输出映射为输入或传入独立参考。</div>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-new-executor">+ 新建执行器／适配器</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>执行器／适配器与实现地址</th><th>接入方式</th><th>输入／输出契约</th><th>取消与副作用声明</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              ${state.executors.map((e, idx) => {
                const canReview = e.status === "待独立审核" && (role.id === "qa_auditor" || role.id === "admin") && role.name !== e.createdBy;
                return `
                  <tr>
                    <td><strong>${esc(e.name)}</strong><div class="muted mono">${esc(e.id)} · ${esc(e.implRef)}</div></td>
                    <td class="col-nowrap">${badgeHtml(e.accessType, "info")}</td>
                    <td><div>输入：<span class="mono">${esc(e.inputSchema)}</span></div><div class="muted">输出：<span class="mono">${esc(e.outputSchema)}</span></div></td>
                    <td><div>${esc(e.cancelSupport)}</div><div class="muted">${esc(e.sideEffect)}</div></td>
                    <td class="col-nowrap">${badgeHtml(e.status === "已发布" ? "已自检 · 已发布" : e.status, e.status === "已发布" ? "success" : "warning")}</td>
                    <td class="col-nowrap">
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

  function renderEnvsInner() {
    return `
      <div class="card">
        <div class="card-header"><h2 class="card-title">受控执行环境与 SIL/HIL/实车排期窗口</h2></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>环境名称</th><th>占用状态</th><th>清理状态</th><th>上次核验</th></tr></thead>
            <tbody>
              ${state.opsLeases.map((l) => `
                <tr>
                  <td><strong>${esc(l.name)}</strong><div class="muted mono">${esc(l.id)}</div></td>
                  <td>${esc(l.owner)}</td>
                  <td>${badgeHtml(l.cleanStatus, l.isolated ? "danger" : "success")}</td>
                  <td class="mono muted">${esc(l.lastCheck)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ================= VIEW: EVAL CENTER (TASKS / RUNS / HUMAN EVAL) =================
  function renderEvalModule() {
    if (state.evalTab === "tasks" && (state.isCreatingDraft || state.activeTaskId)) {
      return renderTaskWizard();
    }
    const tabs = [
      { k: "tasks", label: "评测任务（唯一台账）" },
      { k: "runs", label: "运行与回传证据" },
      { k: "human_eval", label: "人工评测" },
      { k: "specialists", label: "专项评测（P03／P04／P05）" },
    ];
    let inner = "";
    if (state.evalTab === "tasks") inner = renderTasksListInner();
    else if (state.evalTab === "runs") inner = renderRunsInner();
    else if (state.evalTab === "specialists") inner = renderSpecialistsInner();
    else inner = renderHumanEvalInner();

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">评测中心 / ${esc(tabs.find((t) => t.k === state.evalTab)?.label || "")}</div>
          <h1 class="page-title">评测中心</h1>
          <p class="page-desc">单套任务台账、唯一六步向导、外部已有记录回传包核验（扩展 op011）、独立人工评测与 P03/P04/P05 专项工作台。</p>
        </div>
        <div class="header-actions">
          ${state.evalTab === "tasks" ? `
            <button class="btn btn-secondary" id="btn-new-explore" ${getRoleObj().id === "reviewer" || getRoleObj().id === "reviewer2" ? 'disabled title="独立评审员仅负责盲评，不可代建评测任务"' : ""}>发起探索快跑</button>
            <button class="btn btn-primary" id="btn-new-formal" ${getRoleObj().id !== "eval_owner" ? 'disabled title="仅评测负责人（林工）可新建正式/专项评测任务"' : ""}>+ 新建正式评测</button>
          ` : state.evalTab === "runs" && state.runsSub === "ledger" ? (() => {
            const { selImpTaskObj, canImportTarget } = getImportLedgerSelection();
            const disabledTitle = !selImpTaskObj
              ? "当前无可访问的正式或专项任务，无法导入外部回传包"
              : "仅目标任务的评测负责人（林工）可导入外部回传包";
            return `<button class="btn btn-primary" id="btn-sim-import" ${!canImportTarget ? `disabled title="${disabledTitle}"` : ""}>+ 导入外部回传包</button>`;
          })() : state.evalTab === "human_eval" ? `
            <button class="btn btn-primary" id="btn-new-hb">+ 新建独立人工批次</button>
          ` : ""}
        </div>
      </div>

      <div class="module-tabs">
        ${tabs.map((t) => `<button class="module-tab ${state.evalTab === t.k ? "active" : ""}" data-eval-tab="${t.k}">${esc(t.label)}</button>`).join("")}
      </div>

      ${inner}
    `;
  }

  function renderSpecialistsInner() {
    const groups = [
      { k: "p03", label: "模型评测（P03 · 6 页）", pages: [
        { k: "P03-UI-01", label: "模型任务总览" }, { k: "P03-UI-02", label: "来源与版本关系" },
        { k: "P03-UI-03", label: "效果配置与逐例结果" }, { k: "P03-UI-04", label: "量化对照" },
        { k: "P03-UI-05", label: "设备会话与测量" }, { k: "P03-UI-06", label: "结论与限制" },
      ]},
      { k: "p04", label: "Agent 专项（P04 · 4 页）", pages: [
        { k: "P04-UI-02", label: "车载分层结果" }, { k: "P04-UI-03", label: "多轮会话回放" },
        { k: "P04-UI-04", label: "多 Agent 调用图" }, { k: "P04-UI-06", label: "AI Factory 两层看板" },
      ]},
      { k: "p05", label: "非 Agent 应用（P05 · 3 页）", pages: [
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

  function renderTasksListInner() {
    const f = state.taskFilters || { tier: "ALL", status: "ALL", q: "" };
    const visibleTasks = state.tasks.filter((t) => !isTaskRevoked(t.id));
    const hasHiddenTasks = state.tasks.some((t) => isTaskRevoked(t.id));
    const list = visibleTasks.filter((t) => {
      if (f.tier !== "ALL" && t.tier !== f.tier) return false;
      if (f.status !== "ALL" && t.planStatus !== f.status) return false;
      if (f.q && !`${t.id} ${t.name} ${getObject(t.objectId).name}`.toLowerCase().includes(f.q.toLowerCase())) return false;
      return true;
    });
    return `
      <div class="alert alert-info">
        <div><strong>分期边界声明（RUL-08）：</strong>当前唯一台账承载 B1 单任务全周期（含克隆、修订、探索转正式、op011 已有记录回传）。<strong>批量多对象评测（F-37）严格按已裁定分期保持在 B2</strong>，不提前回迁 B1；定时与 CI 门禁回归联动入口见「质量运营 → 持续评测与趋势（P11）」。</div>
      </div>
      ${hasHiddenTasks ? `<div class="alert alert-info"><div><strong>可见范围说明：</strong>当前仅展示您具备访问权限的评测任务；已撤权任务已自动隐藏，如需恢复访问请联系平台管理员（张工）重新授权。</div></div>` : ""}
      <div class="card">
        <div class="filter-row">
          <input type="text" id="task-filter-q" value="${esc(f.q)}" placeholder="搜索任务编号、名称或被测对象…" style="flex:1 1 200px;" />
          <select id="task-filter-tier">
            <option value="ALL" ${f.tier === "ALL" ? "selected" : ""}>全部档位（${visibleTasks.length}）</option>
            <option value="formal" ${f.tier === "formal" ? "selected" : ""}>正式评测</option>
            <option value="explore" ${f.tier === "explore" ? "selected" : ""}>探索评测</option>
            <option value="special" ${f.tier === "special" ? "selected" : ""}>专项验证</option>
          </select>
          <select id="task-filter-status">
            <option value="ALL" ${f.status === "ALL" ? "selected" : ""}>全部方案状态</option>
            <option value="草稿" ${f.status === "草稿" ? "selected" : ""}>草稿</option>
            <option value="已冻结" ${f.status === "已冻结" ? "selected" : ""}>已冻结</option>
            <option value="探索免冻结" ${f.status === "探索免冻结" ? "selected" : ""}>探索免冻结</option>
          </select>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>任务编号与名称</th><th>对象与固定版本</th><th>档位</th><th>业务／评测负责</th><th>四态摘要</th><th>操作</th></tr>
            </thead>
            <tbody>
              ${list.map((t) => {
                const obj = getObject(t.objectId);
                const revoked = isTaskRevoked(t.id);
                const ver = t.objectVersion || obj.swVersion;
                return `
                  <tr>
                    <td>
                      <strong style="cursor:pointer;color:var(--primary);" data-open-task="${t.id}" data-open-step="${t.runStatus === "已完成" ? 6 : 4}">${esc(t.name)}</strong>
                      <div class="muted mono">${esc(t.id)} · ${esc(t.revision)} · ${esc(t.template)}${t.reqCode ? ` · 需求 ${esc(t.reqCode)}` : ""}</div>
                    </td>
                    <td><div>${esc(obj.name)}</div><div class="muted mono">${esc(ver)}</div></td>
                    <td class="col-nowrap">${t.tier === "explore" ? badgeHtml("探索评测", "info") : (t.tier === "special" ? badgeHtml("专项验证", "warning") : badgeHtml("正式评测", "primary"))}</td>
                    <td class="col-nowrap">业务：${esc(t.bizOwnerName)}<div class="muted">评测：${esc(t.evalOwnerName)}</div></td>
                    <td>
                      <div style="display:flex;gap:4px;flex-wrap:wrap;">
                        ${revoked ? badgeHtml("权限已撤销", "danger") : `
                          ${badgeHtml(t.planStatus, t.planStatus === "已冻结" ? "success" : "neutral")}
                          ${badgeHtml(displayRunStatus(t.runStatus), verdictTone(displayRunStatus(t.runStatus)))}
                          ${badgeHtml(t.verdict, verdictTone(t.verdict))}
                        `}
                      </div>
                    </td>
                    <td class="col-nowrap">
                      <button class="text-btn" data-open-task="${t.id}" data-open-step="${t.runStatus === "已完成" ? 6 : (t.planStatus === "草稿" ? 1 : 4)}">打开</button>
                      ${revoked ? `<button class="text-btn" data-clone-task="${t.id}" disabled title="该任务权限已撤销，无法克隆">克隆（已撤权）</button>` : (getRoleObj().id === "eval_owner" ? `<button class="text-btn" data-clone-task="${t.id}">克隆</button>` : `<button class="text-btn" style="color:var(--text-muted);" data-clone-task="${t.id}" disabled title="仅评测负责人（林工）可克隆任务，不允许其他角色代建">克隆</button>`)}
                      ${t.planStatus === "草稿" && !revoked ? (ownsTask(t, "evalOwner") ? `<button class="text-btn" style="color:var(--danger);" data-delete-task="${t.id}">删除草稿</button>` : `<button class="text-btn" style="color:var(--text-muted);" data-delete-task="${t.id}" disabled title="仅绑定评测负责人（${esc(t.evalOwnerName)}）可删除草稿">删除草稿</button>`) : ""}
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
    const visObjs = getVisibleObjects();
    const objId = suite ? suite.objectId : (preselectObjId || visObjs[0].id);
    const obj = getObject(objId);
    const activeVer = (obj.versions || []).find((v) => v.status !== "RETIRED" && v.pinned !== false && v.verified !== false)?.ver
      || (obj.versions || []).find((v) => v.status !== "RETIRED")?.ver
      || obj.swVersion;
    const newId = nextTaskId();
    state.isCreatingDraft = true;
    state.activeTaskId = null;
    state.wizardStep = 1;
    state.draftForm = {
      id: newId,
      revision: "r1",
      name: suite ? `${suite.name} - 新评测` : (preselectObjId ? `${obj.name} - 新接入评测` : (tier === "explore" ? "新探索快跑任务" : "")),
      reqSource: "研发项目需求（同源幂等）",
      reqCode: `REQ-2026-${100 + state.nextTaskSeq}`,
      reqRev: "v1",
      reqPurpose: tier === "explore" ? "研发调优快跑" : "发版准出门禁评测",
      tier: tier || "formal",
      template: suite ? (suite.id === "ST-OFFICE-GEN" ? "Office 文件生成（常规文档）" : "套件标准模板") : "Office PDF 问答",
      objectId: objId,
      objectVersion: activeVer,
      suiteId: suite ? suite.id : "",
      datasetId: suite ? suite.datasetId : (state.datasets.find((d) => d.category === obj.category && selectable(d))?.id || ""),
      caseSetId: suite ? suite.caseSetId : (state.caseSets.find((c) => c.category === obj.category && selectable(c))?.id || ""),
      metricIds: suite ? suite.metricIds.slice() : state.metrics.filter((m) => m.category === obj.category && selectable(m)).slice(0, 3).map((m) => m.id),
      gateRule: { accOp: ">", accThreshold: 70, fatalMax: 0, severeMax: 0, generalCloseMin: 95 },
      evalOwnerId: "eval_owner",
      evalOwnerName: "林工",
      bizOwnerId: obj.bizOwnerId || "biz_owner",
      bizOwnerName: obj.bizOwnerName || "赵经理",
      acceptanceRule: suite ? suite.acceptanceRule : "准确率严格 >70%，致命/严重缺陷=0",
      acceptanceRuleModified: false,
      configHash: "",
      configFullDigest: "",
      trialPassedHash: null,
      trialPassedFullDigest: null,
      trialPassedAuthState: null,
      trialPassed: false,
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
    state.draftForm.configHash = computeConfigHash(state.draftForm);
    state.draftForm.configFullDigest = computeFullConfigDigest(state.draftForm);
    state.draftForm.confirmationDigest = state.draftForm.configFullDigest;
    state.topModule = "eval"; state.evalTab = "tasks";
    render();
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
    syncSuiteInheritance(curr);
    const pendingReq = curr._editingReqCode !== undefined ? curr._editingReqCode : curr.reqCode;
    const dup = findDuplicateReqTask(curr, pendingReq);
    if (dup) {
      const reqKey = (pendingReq || "").trim();
      audit(`同源需求冲突拦截 ${reqKey}（${curr.reqRev || "v1"}）`, `与已有任务 ${dup.id} 同源，拒绝静默覆盖或重复建单`);
      if (!silent) toast(`同源需求冲突拦截（${reqKey} / ${curr.reqRev || "v1"}）：已存在任务「${dup.id}」，请修改需求号或显式打开原单重新准入（禁止重复建单或静默切换）。`);
      return null;
    }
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
    if (!f.name.trim()) f.name = `${getObject(f.objectId).name} - ${f.tier === "explore" ? "探索快跑" : "正式评测"}`;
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

    // FIX GAP 5: Real 403 Permission Denied screen if task permission binding was revoked in P13!
    if (!state.isCreatingDraft && isTaskRevoked(t.id)) {
      return `
        <div class="page-header">
          <div>
            <div class="breadcrumb">评测中心 / 评测任务 / 暂无访问权限</div>
            <h1 class="page-title">暂无权限访问 · 任务授权已被撤销</h1>
          </div>
          <button class="btn btn-secondary" id="btn-back-task-list">← 返回任务列表</button>
        </div>
        <div class="card">
          <div class="alert alert-danger" data-error-code="PERMISSION_DENIED">
            <div>
              <strong>暂无访问权限：</strong>任务 <span class="mono">${esc(t.id)}</span> 的权限绑定已被平台管理员撤销，当前无法查看、编辑、运行或验收该任务。
              如需恢复访问，请联系平台管理员（张工）在「平台管理 → 权限与业务隔离」核查或重新授权。
              ${hasSnapshot(t) ? '<button class="btn btn-secondary" id="snapshot-export">重新验证报告导出权限</button>' : ""}
            </div>
          </div>
        </div>
      `;
    }

    const obj = getObject(t.objectId);
    const step = state.wizardStep;
    const role = getRoleObj();
    const isFrozen = t.planStatus === "已冻结"; // FIX GAP 3: Strict read-only on Steps 1 & 2!
    const canEditTaskPlan = ownsTask(t, "evalOwner");
    const configReadOnly = isFrozen || !canEditTaskPlan;
    const planReadOnlyBanner = (!isFrozen && !canEditTaskPlan) ? `
      <div class="alert alert-warning" id="plan-readonly-alert" data-error-code="PERMISSION_DENIED">
        <div><strong>当前身份仅可查看方案：</strong>「${esc(role.name)}（${esc(role.title)}）」无权修改方案配置、更换数据集/用例集或清空双签，请由该任务的评测负责人（${esc(t.evalOwnerName)}）进行编辑。</div>
      </div>
    ` : "";

    const filteredSuites = state.suites.filter((s) => s.objectId === t.objectId && s.status === "已发布");
    const filteredDatasets = state.datasets.filter((d) => d.category === obj.category);
    const filteredCaseSets = state.caseSets.filter((c) => c.category === obj.category);
    const filteredMetrics = state.metrics.filter((m) => m.category === obj.category && (m.status || "已发布") === "已发布");
    const filteredExecutors = state.executors.filter((e) => e.category === obj.category && e.status === "已发布");

    const curObjVer = t.objectVersion || obj.swVersion;
    const objVerAccessGap = getObjVersionAccessGap(t.objectId, curObjVer, t);
    const objVerBlockReason = !isFrozen ? getObjVersionBlockReason(t.objectId, curObjVer, t.tier, t) : "";
    const judgeBlocked = !isFrozen && isJudgeSuspendedForTask(t);
    const needsImport = (t.executionMode || "").includes("已有记录");
    const missingImport = needsImport && !hasVerifiedImportForTask(t);
    const blockedRefs = !isFrozen && unavailable(t).length > 0;
    const missingRequiredAssets = !isFrozen && (!t.datasetId || !t.caseSetId || !(t.metricIds && t.metricIds.length));
    const displayReqCode = t._editingReqCode !== undefined ? t._editingReqCode : (t.reqCode || "");
    const dupReqTask = !isFrozen ? findDuplicateReqTask(t, displayReqCode) : null;
    const dupReqAlertHtml = renderDupReqAlertHtml(t, dupReqTask, displayReqCode);
    const currHash = computeConfigHash(t);
    const currFullDigest = computeFullConfigDigest(t);
    t.configHash = currHash;
    t.configFullDigest = currFullDigest;
    syncSuiteInheritance(t);
    const suiteAuthRevokedForTask = Boolean(state.demoFlags.suiteSignerRevoked && t.suiteId);
    const trialAuthOk = !suiteAuthRevokedForTask || t.trialPassedAuthState === "revalidated_after_revoke";
    const trialDigestMatch = Boolean(t.trialPassed && t.trialPassedFullDigest === currFullDigest);
    const trialValidForCurrent = !blockedRefs && !missingRequiredAssets && !objVerBlockReason && !judgeBlocked && !missingImport && !dupReqTask && trialDigestMatch && trialAuthOk && !state.demoFlags.versionChanged;
    const recommendedSuite = filteredSuites.find((s) => !unavailable(s).length) || null;

    let stepBody = "";
    if (step === 1) {
      stepBody = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">① 需求与对象 ${isFrozen ? "（方案已冻结 · 只读保护）" : (!canEditTaskPlan ? "（非评测负责人 · 只读保护）" : "")}</h2>
            ${isFrozen ? `<button class="btn btn-primary btn-sm" id="btn-new-plan-rev" ${!canEditTaskPlan ? "disabled" : ""}>基于已冻结方案新建修订</button>` : ""}
          </div>
          ${planReadOnlyBanner}
          <div id="wiz-req-conflict-slot">${dupReqAlertHtml}</div>
          ${state.aiEnabled && !configReadOnly ? `
            <div class="ai-card">
              <div class="ai-card-header">
                <span class="ai-badge">✦ AI 准备建议（A5）：基于当前对象推荐已发布资产组合</span>
                ${recommendedSuite
                  ? `<button class="btn btn-ai btn-sm" id="btn-step1-ai-apply" data-rec-suite="${esc(recommendedSuite.id)}">采纳推荐套件 ${esc(recommendedSuite.id)}</button>`
                  : `<button class="btn btn-secondary btn-sm" id="btn-step1-ai-manual">无适用预设套件 · 转手工装配 →</button>`}
              </div>
              <div class="muted">${recommendedSuite
                ? `已按当前被测对象「${esc(obj.name)}」过滤，推荐「${esc(recommendedSuite.name)}」；必测项与验收标准须由业务负责人确认。`
                : `当前被测对象「${esc(obj.name)}（${esc(obj.id)}）」暂无匹配的已发布预设套件（已与下方套件列表统一适用条件，绝不跨对象推荐），请进入手工装配。`}</div>
            </div>
          ` : ""}
          <div class="form-field">
            <label>评测档位（探索／正式／专项三档）</label>
            <div class="grid-3">
              ${[
                { k: "explore", title: "探索评测（研发快跑）", desc: "草稿可用、免双签冻结；报告打非正式标，支持一键转正式。" },
                { k: "formal", title: "正式评测（发版门禁）", desc: "已发布资产＋试评冻结；复用套件且标准未变自动继承业务确认。" },
                { k: "special", title: "专项验证（高风险红线）", desc: "正式门禁＋质量审核人强制复核与利益回避。" },
              ].map((m) => `
                <button type="button" class="option-card ${t.tier === m.k ? "selected" : ""}" ${configReadOnly ? "disabled" : `data-set-tier="${m.k}"`}>
                  <strong>${esc(m.title)}</strong><div class="muted" style="margin-top:4px;">${esc(m.desc)}</div>
                </button>
              `).join("")}
            </div>
          </div>
          <div class="form-grid">
            <div class="form-field">
              <label for="wiz-name">任务名称</label>
              <input type="text" id="wiz-name" value="${esc(t.name)}" ${configReadOnly ? "disabled" : ""} />
            </div>
            <div class="form-field">
              <label for="wiz-template">场景模板（含 Office 文件生成）</label>
              <select id="wiz-template" ${configReadOnly ? "disabled" : ""}>
                ${["Office PDF 问答", "Office 文件生成（常规文档）", "企业 RAG 问答", "外部已有记录回传（知行脚本）", "纯人工独立评测"].map((tpl) => `<option value="${esc(tpl)}" ${t.template === tpl ? "selected" : ""}>${esc(tpl)}</option>`).join("")}
              </select>
            </div>
            <div class="form-field">
              <label for="wiz-object">被测对象（域隔离同步）</label>
              <select id="wiz-object" ${configReadOnly ? "disabled" : ""}>
                ${getVisibleObjects().map((o) => `<option value="${o.id}" ${t.objectId === o.id ? "selected" : ""}>${esc(o.name)}（${esc(o.swVersion)}）</option>`).join("")}
              </select>
            </div>
            <div class="form-field">
              <label for="wiz-obj-ver">固定对象版本（停用/未固定/待重验版本限制正式绑定）</label>
              <select id="wiz-obj-ver" ${configReadOnly ? "disabled" : ""}>
                ${(obj.versions || [{ ver: obj.swVersion, status: "ACTIVE", pinned: true, verified: true }]).map((v) => {
                  const vModes = Array.isArray(v.verifiedModes) ? v.verifiedModes : (v.verified ? [obj.access || "API"] : []);
                  const vMissingAffected = (v.affectedModes || []).filter((m) => !vModes.includes(m));
                  const vCurGap = curObjVer === v.ver ? objVerAccessGap : null;
                  const pendingModes = Array.from(new Set([...vMissingAffected, ...(vCurGap?.reqMode ? [vCurGap.reqMode] : [])]));
                  const tag = v.status === "RETIRED"
                    ? "（已停用，禁新绑定）"
                    : (v.status === "PENDING_APPROVAL"
                      ? "（待审核，禁新绑定）"
                      : (v.pinned === false || v.status === "UNPINNED"
                        ? "（未固定，仅探索可用）"
                        : (v.verified === false || !vModes.length
                          ? "（变更待重验，正式阻断）"
                          : (pendingModes.length
                            ? `（仅验：${vModes.join("、")}；${pendingModes.join("、")}待重验）`
                            : "（已验可用）"))));
                  return `<option value="${esc(v.ver)}" ${curObjVer === v.ver ? "selected" : ""} ${!isFrozen && (v.status === "RETIRED" || v.status === "PENDING_APPROVAL") ? "disabled" : ""}>${esc(v.ver)}${tag}</option>`;
                }).join("")}
              </select>
            </div>
            <div class="form-field">
              <label for="wiz-req-code">需求受理编号与修订（同源幂等）</label>
              <input type="text" id="wiz-req-code" value="${esc(displayReqCode || "REQ-2026-001")}" ${configReadOnly ? "disabled" : ""} />
            </div>
            <div class="form-field">
              <label>唯一绑定责任人（第④⑥步同一事实源）</label>
              <input type="text" value="业务：${esc(t.bizOwnerName)} ｜ 评测：${esc(t.evalOwnerName)}" disabled />
            </div>
          </div>
          <div class="muted" style="font-size:12px;margin-top:4px;">责任界面：P02 仅管理对象接入与任务编排；P01 负责资产发布、P06/P07 负责自动/人工评分、P08 负责快照与验收、P13/P14/P15 负责权限/预算/运行保障。</div>
          ${t.tier === "explore" && objVerAccessGap ? `
            <div class="alert alert-warning" id="step1-explore-unverified-alert" style="margin-top:10px;">
              <div><strong>接入未重验警告（已批准 DEC-104-01 方案 A）：</strong>${esc(objVerAccessGap.summary)}。探索模式允许带警告快跑并在报告标注「接入未重验」；正式与专项任务强制阻断直至完成对应接入方式重验。</div>
            </div>
          ` : ""}
          ${!configReadOnly ? `
            <div style="margin-top:10px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                <strong>推荐优先复用已发布套件（默认展开）</strong>
                <button class="text-btn" id="btn-manual-assemble">跳过套件，手动装配 →</button>
              </div>
              ${filteredSuites.length ? `
              <div class="grid-2">
                ${filteredSuites.map((s) => `
                  <button type="button" class="option-card ${t.suiteId === s.id ? "selected" : ""}" ${unavailable(s).length ? 'disabled aria-disabled="true"' : `data-pick-suite="${s.id}"`}>
                    <div style="display:flex;justify-content:space-between;gap:6px;"><strong>${esc(s.name)} ${esc(s.version)}</strong>${unavailable(s).length ? badgeHtml(unavailable(s).some(isCaseSetQaSuspended) ? "含抽检异常暂停引用" : "已停用，不可新绑定","warning") : badgeHtml("业务签认：" + s.bizApprovedBy, "success")}</div>
                    <div class="muted" style="margin-top:4px;">${esc(s.acceptanceRule)}</div>
                  </button>
                `).join("")}
              </div>` : `<div class="alert alert-info" style="margin:0;"><div>当前被测对象「${esc(obj.name)}（${esc(obj.id)}）」尚无专属已发布套件（已严格按对象过滤，绝不跨对象绑定其他对象的套件）；请点击「跳过套件，手动装配 →」在下一步配置。</div></div>`}
            </div>
          ` : ""}
        </div>
      `;
    } else if (step === 2) {
      const gr = t.gateRule || { accOp: ">", accThreshold: 70, fatalMax: 0, severeMax: 0, generalCloseMin: 95 };
      stepBody = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">② 数据与评价方式（已按「${esc(obj.name)}」过滤）${isFrozen ? " · 已冻结只读" : (!canEditTaskPlan ? " · 非评测负责人只读" : "")}</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${!configReadOnly ? `<button class="btn btn-secondary btn-sm" id="btn-step2-fill-asset">去资产中心补齐（暂存并返回原步）</button>` : ""}
              ${isFrozen ? `<button class="btn btn-primary btn-sm" id="btn-new-plan-rev" ${!canEditTaskPlan ? "disabled" : ""}>新建方案修订</button>` : (!configReadOnly ? `<button class="btn btn-secondary btn-sm" id="btn-step2-pick-suite">选用已发布套件</button>` : "")}
            </div>
          </div>
          ${planReadOnlyBanner}
          ${!isFrozen ? `
            <div class="form-field">
              <label for="wiz-exec-mode">执行与评价方式（按所选方式收敛预检项，不增加冗余步骤）</label>
              <select id="wiz-exec-mode" ${configReadOnly ? "disabled" : ""}>
                ${["平台执行＋自动/人工评分", "平台执行＋纯自动评分", "纯人工执行与评分（免自动端点与裁判资格）", "外部已有记录回传（op011 POST /api/v1/record-imports）"].map((em) => `<option value="${esc(em)}" ${t.executionMode === em ? "selected" : ""}>${esc(em)}</option>`).join("")}
              </select>
            </div>
          ` : ""}
          ${isFrozen ? `<div class="alert alert-info"><div>本方案修订（${esc(t.revision)}）已冻结，不可原位修改配置。如需调整，请点击右上角「新建方案修订」，历史运行与快照保持不变。
            <p>固定版本（含套件依赖）</p>
            <div class="fixed-references">${referenceIds(t).map(id => {
              const v = catalogAsset(id);
              return badgeHtml(id + " · " + (v?.version || v?.hash || "v1"), "info");
            }).join(" ")}</div></div></div>` : ""}
          <div class="form-grid">
            <div class="form-field">
              <label for="wiz-dataset">1. 输入数据集</label>
              <select id="wiz-dataset" ${configReadOnly ? "disabled" : ""}>
                ${!t.datasetId ? `<option selected disabled value="">请先选择可用版本</option>` : ""}
                ${filteredDatasets.map((d) => `<option value="${d.id}" ${t.datasetId === d.id ? "selected" : ""} ${retired(d) ? "disabled" : ""}>${esc(d.name)}${availabilityLabel(d)}（${d.samples} 样本 · ${esc(d.govTag)}）</option>`).join("")}
              </select>
            </div>
            <div class="form-field">
              <label for="wiz-caseset">2. 固定版本用例集</label>
              <select id="wiz-caseset" ${configReadOnly ? "disabled" : ""}>
                ${!t.caseSetId ? `<option selected disabled value="">请先选择可用版本</option>` : ""}
                ${filteredCaseSets.map((c) => `<option value="${c.id}" ${t.caseSetId === c.id ? "selected" : ""} ${retired(c) || isCaseSetQaSuspended(c) || (t.tier !== "explore" && c.status !== "已发布") ? "disabled" : ""}>${esc(c.name)}${availabilityLabel(c)} ${esc(c.version)}（${esc(c.status)} · ${c.members.length} 条）</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-field">
            <label>3. 评测指标（仅列出适用于「${esc(obj.name)}」的指标）</label>
            <div class="grid-3">
              ${filteredMetrics.map((m) => {
                const checked = (t.metricIds || []).includes(m.id);
                return `
                  <label class="option-card ${checked ? "selected" : ""}" style="display:flex;gap:8px;align-items:flex-start;">
                    <input type="checkbox" data-toggle-metric="${m.id}" ${checked ? "checked" : ""} ${configReadOnly || (retired(m) && !checked) ? "disabled" : ""} style="margin-top:3px;" />
                    <div><div style="font-weight:600;">${esc(m.name)}${availabilityLabel(m)}</div><div class="muted">${esc(m.scorer)}</div></div>
                  </label>
                `;
              }).join("")}
            </div>
          </div>
          <div class="fieldset-box">
            <div class="fieldset-title">4. 复合准出门禁规则（承接知行 §10：严格阈值＋四级严重度关闭率）</div>
            <div class="grid-4">
              <div class="form-field"><label>准确率门槛</label><input type="text" value="严格 ${esc(gr.accOp)} ${gr.accThreshold}%（恰好 70% 不通过）" disabled /></div>
              <div class="form-field"><label>致命／严重缺陷上限</label><input type="text" value="致命=${gr.fatalMax} ｜ 严重=${gr.severeMax}" disabled /></div>
              <div class="form-field"><label>一般问题关闭率</label><input type="text" value="≥ ${gr.generalCloseMin}%" disabled /></div>
              <div class="form-field"><label>占位符与关键幻觉</label><input type="text" value="强制 = 0（一票否决）" disabled /></div>
            </div>
            <div class="form-field" style="margin-bottom:0;">
              <label for="wiz-rule">业务验收条件摘要（修改将触发业务负责人重新确认）</label>
              <input type="text" id="wiz-rule" value="${esc(t.acceptanceRule)}" ${configReadOnly ? "disabled" : ""} />
            </div>
          </div>
          <details class="advanced-box">
            <summary>高级配置（已由套件自动带入：已发布执行器、大附件故障暴露策略、环境与报告模板，点击展开）</summary>
            <div class="form-grid" style="margin-top:10px;">
              <div class="form-field">
                <label for="wiz-executor">可选已发布执行器／适配器（待审核执行器不可选）</label>
                <select id="wiz-executor" ${configReadOnly ? "disabled" : ""}>
                  ${filteredExecutors.map((e) => `<option value="${e.id}" ${e.id === t.executorId ? "selected" : ""}>${esc(e.name)}（${esc(e.accessType)} · 已发布）</option>`).join("")}
                </select>
              </div>
              <div class="form-field"><label>大附件测试策略</label><input type="text" value="支持 162MB 对象存储直传；允许显式关闭平台体积预拦截以暴露被测方超时" disabled /></div>
            </div>
          </details>
        </div>
      `;
    } else if (step === 3) {
      const badRefsList = !isFrozen ? unavailable(t) : [];
      const hasQaSuspendedRef = badRefsList.some(isCaseSetQaSuspended);
      const preflightBlocked = Boolean(objVerBlockReason || judgeBlocked || blockedRefs || missingRequiredAssets || missingImport || dupReqTask);
      const pfReason = dupReqTask
        ? `未就绪（需求编号与 ${dupReqTask.id} 重复）`
        : (objVerBlockReason
          ? `未就绪（${objVerBlockReason}）`
          : (judgeBlocked
            ? "未就绪（模型裁判资格已暂停或过期 · SCR-OFFICE-GEN-JUDGE@v1.0）"
            : (missingImport
              ? "未就绪（缺少核验通过的外部回传记录包）"
              : (blockedRefs
                ? (hasQaSuspendedRef ? "未就绪（关联用例集抽检退回复核，暂不可引用）" : "未就绪（关联资产已停用）")
                : (missingRequiredAssets
                  ? "未就绪（缺少可用的数据集、用例集或评测指标，请返回第②步重新选择）"
                  : "已就绪")))));
      const trialSubMsg = trialValidForCurrent
        ? "试评有效（当前配置摘要一致，且所有依赖资产与授权均有效）"
        : (preflightBlocked
          ? "存在未就绪阻断项，旧试评已失效且暂不能发起新试评"
          : (suiteAuthRevokedForTask && !trialAuthOk
            ? "原试评结果已失效：原套件签认人授权已过期或撤销，改回原配置也无法复用旧试评，请重新执行试评"
            : (t.trialPassed && !t.trialPassedFullDigest
              ? "旧草稿缺少完整摘要，请重新试评"
              : (t.trialPassed ? "配置已变动，旧试评已失效；改回原配置且依赖与授权有效时可恢复复用" : "待执行试评"))));
      stepBody = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">③ 检查与试评（配置指纹：${esc(currHash)} · 仅展示，按完整配置与依赖状态复核）</h2>
          </div>
          ${dupReqAlertHtml}
          ${suiteAuthRevokedForTask && !trialAuthOk ? `<div class="alert alert-danger" data-error-code="SIGNER_AUTH_REVOKED"><div><strong>原试评结果已失效，请重新试评：</strong>原套件签认人的授权已失效，之前的试评结果已作废，且改回原配置也不能复用旧试评。请在本步重新执行试评，并由业务负责人本人重新确认。</div></div>` : ""}
          ${t.tier === "explore" ? `
            <div class="alert alert-info"><div><strong>探索评测模式：</strong>免试评与双签冻结，可直接进入第⑤步运行。</div><button class="btn btn-primary btn-sm" id="btn-explore-skip-run" ${dupReqTask ? "disabled" : ""}>直接去运行 →</button></div>
            ${objVerAccessGap ? `<div class="alert alert-warning" id="step3-explore-unverified-alert"><div><strong>接入未重验警告（已批准 DEC-104-01 方案 A · 探索模式带警告放行）：</strong>${esc(objVerAccessGap.summary)}。允许探索模式继续快跑，但本次报告将标注「接入未重验」，转正式/专项前须完成对应接入方式重验。</div></div>` : ""}
          ` : `
            <div class="dual-check-grid">
              <div class="kpi-card">
                <div class="kpi-label">规则预检（权威门禁）</div>
                <div class="kpi-value" style="font-size:17px;color:${preflightBlocked ? "var(--danger)" : "var(--success)"};">${esc(pfReason)}</div>
                <div class="kpi-sub">试评状态：${esc(trialSubMsg)}</div>
              </div>
              ${state.aiEnabled ? `
                <div class="ai-card" style="margin:0;">
                  <strong style="font-size:13px;color:var(--ai);">✦ AI 检查解释（A4 · 只提示不改门禁）</strong>
                  <div class="muted" style="margin-top:4px;">${preflightBlocked ? `检测到检查项未就绪（${esc(pfReason)}），请先处理对应阻塞项后再试评和冻结。` : "依赖资产版本、对象固定版本与裁判资格全部匹配，无跨领域混选风险。"}</div>
                </div>
              ` : `<div class="kpi-card"><div class="kpi-label">AI 检查</div><div class="muted">已关闭（手动降级）</div></div>`}
            </div>
            <div class="preflight-grid">
              <div class="preflight-item ${objVerBlockReason ? "pf-bad" : "pf-ok"}">
                <strong>1. 对象与固定版本就绪</strong>
                <div class="muted">${esc(obj.name)}（${esc(curObjVer)}）· ${objVerBlockReason ? `未就绪：${esc(objVerBlockReason)}` : "已就绪（版本已固定且通过接入验证）"}</div>
              </div>
              <div class="preflight-item ${missingImport ? "pf-bad" : "pf-ok"}">
                <strong>2. 执行适配器与环境（按方式收敛）</strong>
                <div class="muted">${t.executionMode.includes("纯人工") ? "已就绪（纯人工免自动调用）" : (needsImport ? (missingImport ? `未就绪：本任务（${esc(t.id)} · ${esc(curObjVer)}）尚未在「运行与回传证据」导入并核验匹配的外部回传记录包` : "已就绪（已绑定核验通过的外部回传记录包）") : "已就绪（内网白名单受控沙箱）")}</div>
              </div>
              <div class="preflight-item ${blockedRefs || missingRequiredAssets ? "pf-bad" : "pf-ok"}">
                <strong>3. 依赖资产与版本（P01）</strong>
                <div class="muted">${blockedRefs ? (hasQaSuspendedRef ? `未就绪：关联用例集（${badRefsList.filter(isCaseSetQaSuspended).map((x) => esc(x.id)).join("、")}）已被质审抽检退回复核，待评测负责人林工独立复核恢复后方可引用` : "未就绪：存在已停用资产，请更换可用版本") : (missingRequiredAssets ? "未就绪：缺少可用的数据集、用例集或评测指标（暂停引用的来源项已自动清空），请返回第②步重新选择" : "已就绪（数据集/用例集/指标均为已发布可用版）")}</div>
              </div>
              <div class="preflight-item ${judgeBlocked ? "pf-bad" : "pf-ok"}">
                <strong>4. 评分资格／人评协议（P06/P07）</strong>
                <div class="muted">${judgeBlocked ? "未就绪：裁判 SCR-OFFICE-GEN-JUDGE@v1.0 资格已暂停或过期（责任人：周经理）" : (t.executionMode.includes("纯人工") ? "已就绪（纯人工无需模型裁判资格）" : "已就绪（规则检查包＋合格裁判 SCR-OFFICE-GEN-JUDGE@v1.0）")}</div>
              </div>
              <div class="preflight-item pf-ok">
                <strong>5. 权限与域隔离（P13）</strong>
                <div class="muted">已就绪（${esc(obj.domainLabel)}隔离生效 · 责任人绑定完整${t.tier === "special" ? " · 专项验证须周经理质审" : ""}）</div>
              </div>
              <div class="preflight-item pf-ok">
                <strong>6. 预算估算（P14 · 仅查询不预留）</strong>
                <div class="muted">已就绪（预估 ¥128.00 ≤ 周期可用额；点击正式启动才正式占用）</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <button class="btn btn-primary" id="btn-run-trial" ${preflightBlocked || configReadOnly ? "disabled" : ""}>执行本地试评（抽取首条验证）</button>
              ${missingImport ? `<button class="btn btn-secondary btn-sm" id="btn-go-import-for-task" ${!canEditTaskPlan ? 'disabled title="仅任务评测负责人（林工）可导入与核验回传包"' : ""}>前往回传页导入外部记录包 →</button>` : ""}
            </div>
          `}
        </div>
      `;
    } else if (step === 4) {
      const canBiz = ownsTask(t,"bizOwner");
      const canTech = ownsTask(t,"evalOwner");
      const canQa = role.id === "qa_auditor";
      const needQa = t.tier === "special";
      const badRefsList = !isFrozen ? unavailable(t) : [];
      const hasQaSuspendedRef = badRefsList.some(isCaseSetQaSuspended);
      const freezeBlocked = Boolean(dupReqTask) || blockedRefs || missingRequiredAssets || state.demoFlags.versionChanged || !trialValidForCurrent || !t.bizConfirmed || !t.techConfirmed || (needQa && !t.qaConfirmed) || Boolean(objVerBlockReason) || judgeBlocked || missingImport;
      stepBody = `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">④ 确认冻结（身份强制 · 冻结与启动分离）</h2>
            ${badgeHtml(t.planStatus, isFrozen ? "success" : "warning")}
          </div>
          ${dupReqAlertHtml}
          ${t.tier === "explore" ? `<div class="alert alert-info"><div>探索模式免冻结，请直接进入第⑤步执行。</div></div>` : `
            ${state.demoFlags.versionChanged ? `<div class="alert alert-danger" data-error-code="PRECHECK_STALE"><div><strong>依赖资产版本已更新，请重新试评：</strong>相关依赖资产版本发生变化，请返回第③步重新完成试评后再冻结。</div></div>` : ""}
            ${blockedRefs ? `<div class="alert alert-danger" data-error-code="QA_SPOT_FLAGGED"><div><strong>依赖资产暂不可用，无法冻结：</strong>${hasQaSuspendedRef ? `所引用的用例集（${badRefsList.filter(isCaseSetQaSuspended).map((x) => esc(x.name + " " + x.id)).join("、")}）已被质量审核抽检退回复核，在评测负责人（林工）独立复核恢复前无法冻结。` : `关联资产（${badRefsList.map((x) => esc(x.name || x.id)).join("、")}）已停用，请更换可用版本后再冻结。`}</div></div>` : ""}
            ${missingRequiredAssets ? `<div class="alert alert-danger" data-error-code="MISSING_REQUIRED_ASSETS"><div><strong>缺少必选资产，暂不能冻结：</strong>请返回第②步补齐可用的数据集、用例集和评测指标，完成试评后再冻结。</div></div>` : ""}
            ${objVerBlockReason ? `<div class="alert alert-danger"><div><strong>对象版本门禁拦截：</strong>${esc(curObjVer)} — ${esc(objVerBlockReason)}。</div></div>` : ""}
            ${judgeBlocked ? `<div class="alert alert-danger" data-error-code="JUDGE_SUSPENDED"><div><strong>评分裁判暂不可用：</strong>当前任务选用的模型裁判（<span class="mono">SCR-OFFICE-GEN-JUDGE@v1.0</span>）资格已暂停或过期，暂不能冻结方案。请联系质量审核人恢复或重新校准裁判资格。</div></div>` : ""}
            ${missingImport ? `<div class="alert alert-danger" data-error-code="IMPORT_NOT_VERIFIED"><div><strong>缺少已核验的外部评测结果包：</strong>当前任务采用外部已有记录回传方式，请先在「运行与回传证据」中导入并核验匹配本任务及版本（${esc(curObjVer)}）的外部记录包，再执行冻结。</div></div>` : ""}
            ${suiteAuthRevokedForTask ? `<div class="alert alert-warning" data-error-code="SIGNER_AUTH_REVOKED"><div><strong>原套件签认授权已失效：</strong>继承的业务确认与原试评结果均已作废；${trialAuthOk ? (t.bizConfirmed ? "已完成失权后重新试评，且已由业务负责人本人重新确认。" : "已完成失权后重新试评，还需由业务负责人本人重新确认。") : "无法复用旧试评，请先返回第③步重新试评后再完成双人确认并冻结。"}</div></div>` : ""}
            ${!trialValidForCurrent ? `<div class="alert alert-warning"><div><strong>试评未就绪：</strong>${suiteAuthRevokedForTask && !trialAuthOk ? "原套件业务签认人授权已失效，旧试评已作废，禁止跳过重新试评直接冻结（请返回第③步重新试评）。" : "当前完整配置摘要尚无有效试评或依赖已失效，冻结按钮已禁用（请返回第③步完成试评）。"}</div></div>` : `<div class="alert alert-info"><div><strong>试评有效：</strong>${suiteAuthRevokedForTask ? "已于授权失效后重新完成当前配置摘要试评" : "当前完整配置摘要已通过试评且全部依赖与授权有效"}（展示短指纹 <span class="mono">${esc(currHash)}</span> ｜ 固定对象版本 <span class="mono">${esc(curObjVer)}</span>）。</div></div>`}
            ${t.bizInheritedFromSuite && !t.acceptanceRuleModified ? `<div class="alert alert-success"><div><strong>业务确认已自动继承（来源套件 ${esc(t.suiteId)}）：</strong>复用已发布套件且验收标准与适用范围均未变更、授权有效，免重复打扰业务负责人（${esc(t.bizOwnerName)}）；技术确认仍须本人完成。</div></div>` : ""}
            <div class="${needQa ? "grid-3" : "grid-2"}">
              <div class="kpi-card">
                <div class="kpi-label">业务负责人确认（绑定人：${esc(t.bizOwnerName)}）</div>
                <div style="margin:8px 0;">${t.bizConfirmed ? badgeHtml(t.bizInheritedFromSuite ? "已继承套件确认（" + t.bizOwnerName + " · " + t.suiteId + "）" : "已本人确认（" + t.bizOwnerName + "）", "success") : badgeHtml("待 " + t.bizOwnerName + " 本人确认", "warning")}</div>
                ${!t.bizConfirmed ? (canBiz ? `<button class="btn btn-primary btn-sm" id="btn-confirm-biz" ${dupReqTask ? "disabled" : ""}>以 ${esc(role.name)} 身份确认</button>` : `<div class="muted">当前为 ${esc(role.name)}，不可代签。</div>`) : `<div class="muted">${esc(t.acceptanceRule)}</div>`}
              </div>
              <div class="kpi-card">
                <div class="kpi-label">评测负责人本人技术确认（绑定人：${esc(t.evalOwnerName)} · 不可继承）</div>
                <div style="margin:8px 0;">${t.techConfirmed ? badgeHtml("已本人确认（" + t.evalOwnerName + "）", "success") : badgeHtml("待 " + t.evalOwnerName + " 本人确认", "warning")}</div>
                ${!t.techConfirmed ? (canTech ? `<button class="btn btn-primary btn-sm" id="btn-confirm-tech" ${dupReqTask ? "disabled" : ""}>以 ${esc(role.name)} 身份确认</button>` : `<div class="muted">当前为 ${esc(role.name)}，不可代签。</div>`) : `<div class="muted mono">展示短指纹 ${esc(currHash)}（绑定完整摘要）</div>`}
              </div>
              ${needQa ? `
              <div class="kpi-card">
                <div class="kpi-label">质量审核人专项复核（绑定人：周经理 · 专项验证必签）</div>
                <div style="margin:8px 0;">${t.qaConfirmed ? badgeHtml("已本人复核确认（周经理）", "success") : badgeHtml("待周经理（质量审核人）必签复核", "danger")}</div>
                ${!t.qaConfirmed ? (canQa ? `<button class="btn btn-primary btn-sm" id="btn-confirm-qa" ${dupReqTask ? "disabled" : ""}>以周经理（质量审核人）身份复核确认</button>` : `<div class="muted">专项验证必须由周经理独立质审确认，当前（${esc(role.name)}）不可跳过或代签。</div>`) : `<div class="muted">利益回避与高风险专项红线核验通过</div>`}
              </div>
              ` : ""}
            </div>
            <div style="margin-top:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
              <button class="btn btn-primary" id="btn-freeze-plan" ${freezeBlocked || isFrozen || !canTech ? "disabled" : ""}>${isFrozen ? "方案已冻结（只读）" : "确认并冻结方案（不直接启动运行）"}</button>
              ${isFrozen ? `<button class="btn btn-secondary" id="btn-new-plan-rev">新建方案修订</button>` : ""}
            </div>
          `}
        </div>
      `;
    } else if (step === 5) {
      const canOperateRun = ownsTask(t, "evalOwner");
      const runBlockedByJudge = t.tier !== "explore" && isJudgeSuspendedForTask(t);
      const isImportMode = needsImport;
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
            <h2 class="card-title">⑤ 运行与评分（支持运行中取消与异常核对）</h2>
            ${badgeHtml(displayRunStatus(t.runStatus), verdictTone(displayRunStatus(t.runStatus)))}
          </div>
          ${dupReqAlertHtml}
          ${!canOperateRun ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看运行进度：</strong>「${esc(role.name)}（${esc(role.title)}）」无权启动、暂停、重试或完成运行，请由该任务的评测负责人（${esc(t.evalOwnerName)}）操作。</div></div>` : ""}
          ${t.tier !== "explore" && !isFrozen ? `<div class="alert alert-warning"><div>正式/专项评测须先在第④步完成冻结。</div></div>` : `
            ${t.tier === "explore" && objVerAccessGap ? `<div class="alert alert-warning" id="step5-explore-unverified-alert"><div><strong>接入未重验警告（已批准 DEC-104-01 方案 A · 探索模式带警告放行）：</strong>${esc(objVerAccessGap.summary)}。允许继续探索运行，报告将显式标注「接入未重验」。</div></div>` : ""}
            ${t.tier === "explore" && t.runStatus === "运行中" && t.exploreActiveRunStartAccess && Boolean(objVerAccessGap) !== Boolean(t.exploreActiveRunStartAccess.hadAccessGap) ? `
              <div class="alert ${t.exploreActiveRunStartAccess.hadAccessGap ? "alert-info" : "alert-warning"}" id="step5-explore-midrun-change">
                <div><strong>本轮运行期间接入验证状态已变化（保留启动当时记录）：</strong>${t.exploreActiveRunStartAccess.hadAccessGap
                  ? `当前运行 <span class="mono">${esc(t.exploreActiveRunStartAccess.runId)}</span> 在「接入未重验」条件下启动，运行期间版本 ${esc(curObjVer)} 的「${esc(t.exploreActiveRunStartAccess.reqMode || "当前")}」接入已完成补验；完成本轮后报告仍将保留启动时的「接入未重验」标注并单列运行期变化。`
                  : `当前运行 <span class="mono">${esc(t.exploreActiveRunStartAccess.runId)}</span> 启动当时「${esc(t.exploreActiveRunStartAccess.reqMode || "当前")}」接入已验证通过，但运行期间验证状态已回退为待重验；完成本轮后报告将保留启动时已验记录并单列运行期回退。`}</div>
              </div>
            ` : ""}
            ${isLegacyArchive ? `<div class="alert alert-warning" data-error-code="LEGACY_ARCHIVE_READONLY"><div><strong>历史 V1.3 归档快照只读保护：</strong>任务 ${esc(t.id)} 已按旧规则冻结并归档（${esc(t.snapshotId)}），严禁再次启动或重复完成改写原结论与冻结样本；如需按现行规则重测，请新建方案修订。</div></div>` : ""}
            ${!isLegacyArchive && importAlreadyConsumedNoNewPkg ? `<div class="alert alert-info" data-error-code="NO_NEW_IMPORT_PACKAGE"><div><strong>外部已有记录接收模式（FR-P02-07）禁止虚构新运行：</strong>已核验回传包 <span class="mono">${esc(t.evidenceImportId)}</span> 已完成核验并发布快照 <span class="mono">${esc(t.snapshotId)}</span>。本模式仅接收外部已有记录、不直接驱动被测对象执行，无新合规回传包时禁止发起新运行或重复增版；如需基于新外部结果出报，请先导入并核验新的回传包，或新建方案修订。</div><button class="btn btn-secondary btn-sm" id="btn-go-import-for-task" ${!canOperateRun ? 'disabled title="仅任务评测负责人（林工）可导入与核验回传包"' : ""}>前往导入新回传包 →</button></div>` : ""}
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
            ${!isLegacyArchive && !isImportMode && alreadyCompletedSameRun ? `<div class="alert alert-info" data-error-code="RUN_ALREADY_COMPLETED"><div><strong>当前运行已完成并已发布快照：</strong>运行 ${esc(t.lastCompletedRunId || `RUN-${t.id}-1`)} 已生成不可变快照 <span class="mono">${esc(t.snapshotId)}</span>，禁止对同一次运行重复点击完成或覆盖冻结样本。如需独立重跑，请先点击「发起新一轮独立运行」（仍严格按冻结清单核对全部样本与分母，且需为新运行提供独立回读证据），或前往第⑥步补证、P06 重新评分或新建方案修订。</div></div>` : ""}
            ${t.runStatus === "异常核查（RECONCILING）" ? `
              <div class="alert alert-warning" data-error-code="RECONCILING">
                <div><strong>已停止安排新任务，待完成异常核对：</strong>取消操作不会自动撤回此前已发出的外部操作。请到异常对账台确认此前的操作是否生效，核对完成前不能重跑。</div>
                <button class="btn btn-primary btn-sm" id="btn-goto-reconcile">去异常对账台核对 →</button>
              </div>
            ` : ""}
            ${runBlockedByImport ? `<div class="alert alert-danger" data-error-code="IMPORT_MISSING"><div><strong>缺少已核验的外部评测结果包：</strong>本任务（${esc(t.id)} · ${esc(curObjVer)}）尚未关联核验通过的外部回传记录包，暂不能启动运行或生成正式报告，请先导入并完成核验。</div><button class="btn btn-secondary btn-sm" id="btn-go-import-for-task" ${!canOperateRun ? 'disabled title="仅任务评测负责人（林工）可导入与核验回传包"' : ""}>前往导入并核验 →</button></div>` : ""}
            ${runBlockedByJudge ? `<div class="alert alert-danger" data-error-code="JUDGE_SUSPENDED"><div><strong>评分裁判暂不可用：</strong>当前任务选用的模型裁判（<span class="mono">SCR-OFFICE-GEN-JUDGE@v1.0</span>）资格已暂停或过期，暂不能启动运行或生成评分快照。</div></div>` : ""}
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
            <div class="grid-2">
              <div class="kpi-card"><div class="kpi-label">执行方式与冻结对象版本</div><strong>${esc(t.executionMode)}</strong><div class="muted">${esc(obj.name)}（固定版本：<span class="mono">${esc(curObjVer)}</span>）</div></div>
              <div class="kpi-card"><div class="kpi-label">环境清理态（独立于运行态）</div><strong>${esc(t.cleanStatus)}</strong><div class="muted">${t.evidenceImportId ? "关联回传包：" + esc(t.evidenceImportId) : (needsImport ? "待绑定已核验 op011 回传包" : "运行完成自动核验清理")}</div></div>
            </div>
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
                <div class="fieldset-title">外部回传包核验与采信记录（与平台执行尝试分栏，无平台执行时不生成执行运行编号）</div>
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
      const step6Verdict = activeRestriction ? (snap?.verdict || t.verdict) : t.verdict;
      const dsSamples = step6Samples.filter((s) => s.source.includes("数据集"));
      const csSamples = step6Samples.filter((s) => s.source.includes("用例集"));
      const validDs = dsSamples.filter((s) => s.validity === "有效" || (t.tier === "explore" && s.validity.includes("有效"))).length;
      const validCs = csSamples.filter((s) => s.validity === "有效" || (t.tier === "explore" && s.validity.includes("有效"))).length;
      const {missingCount,blockFailCount,reasonCodes} = snap?.reasonCodes ? snap : verdictStats([]);
      const canAccept = ownsTask(t,"bizOwner") && hasSnapshot(t) && !activeRestriction;
      const rescore = t.rescores?.find(x => x.snapshotId === t.snapshotId);
      const regressed = step6Samples.filter((s) => s.diffType === "regressed");
      const fixed = step6Samples.filter((s) => s.diffType === "fixed");

      stepBody = `
        ${activeRestriction ? `
          <div class="alert alert-warning" id="active-round-restriction-alert" data-error-code="${esc(activeRestriction.code)}">
            <div><strong>历史快照结论与本轮运行限制分离：</strong>下方展示的是已发布历史快照 <span class="mono">${esc(t.snapshotId)}</span> 的不可变结论（${esc(step6Verdict)}）；但任务当前存在未出报的新一轮运行（${esc(activeRestriction.label)}），当前轮 CI 门禁与业务验收暂不放行，请待第⑤步新运行完成出报后再更新放行状态。</div>
          </div>
        ` : ""}
        ${t.tier === "explore" ? (() => {
          const runAccessSnap = t.exploreRunAccessSnapshot || null;
          const startHadGap = runAccessSnap
            ? Boolean(runAccessSnap.startedAtHadAccessGap !== undefined ? runAccessSnap.startedAtHadAccessGap : runAccessSnap.hadAccessGap)
            : Boolean(objVerAccessGap);
          const startGapSummary = runAccessSnap
            ? (runAccessSnap.startedAtGapSummary || runAccessSnap.gapSummary || "")
            : (objVerAccessGap?.summary || "");
          const completedHadGap = runAccessSnap
            ? Boolean(runAccessSnap.completedAtHadAccessGap !== undefined ? runAccessSnap.completedAtHadAccessGap : startHadGap)
            : startHadGap;
          const completedGapSummary = runAccessSnap
            ? (runAccessSnap.completedAtGapSummary || "")
            : "";
          const changedDuringRun = Boolean(runAccessSnap?.changedDuringRun && startHadGap !== completedHadGap);
          const liveHasGap = Boolean(objVerAccessGap);
          const readinessChanged = Boolean(runAccessSnap && (liveHasGap !== startHadGap || liveHasGap !== completedHadGap || changedDuringRun));
          const reqModeLabel = runAccessSnap?.reqMode || "当前";
          const runIdLabel = runAccessSnap?.runId || "本次执行";
          const verLabel = runAccessSnap?.objectVersion || curObjVer;
          return `
          <div class="alert ${startHadGap ? "alert-warning" : "alert-info"}" id="step6-explore-banner">
            <div><strong>非正式研发结果${startHadGap ? " · 接入未重验" : ""}：</strong>本报告来自「探索评测」，不可用于正式验收或发版放行。${startHadGap
              ? `【启动当时状态 · 接入未重验（已批准 DEC-104-01 方案 A）】本次探索运行（${esc(runIdLabel)} · ${esc(verLabel)}）在接入未重验条件下启动：${esc(startGapSummary)}；该启动当时标注固化保留，不随运行期间或事后补验而被抹除，转正式或专项任务前须完成对应接入方式重验。`
              : `【启动当时状态 · 已验证】本次探索运行（${esc(runIdLabel)} · ${esc(verLabel)}）启动当时，所选版本的「${esc(reqModeLabel)}」接入方式已验证通过（启动状态固化保留，不因运行期间或事后回退而被改写）。`}</div>
            <button class="btn btn-primary btn-sm" id="btn-promote-formal">一键转为正式评测任务</button>
          </div>
          ${changedDuringRun ? `
            <div class="alert ${startHadGap && !completedHadGap ? "alert-info" : "alert-warning"}" id="step6-explore-midrun-change">
              <div><strong>运行期间接入验证变化（不改写上方启动时状态）：</strong>${startHadGap && !completedHadGap
                ? `本轮 ${esc(runIdLabel)} 启动时所需「${esc(reqModeLabel)}」接入尚未重验，运行期间已完成「${esc(reqModeLabel)}」接入补验（本轮完成时已就绪）；上方报告仍保留「启动时接入未重验」的事实，如需生成全程在已验条件下执行的探索结果，请在第⑤步另起新一轮探索运行。`
                : `本轮 ${esc(runIdLabel)} 启动当时「${esc(reqModeLabel)}」接入已验证通过，但运行期间验证状态发生回退（完成时状态：${esc(completedGapSummary || "需重新核验")}）；上方报告保留启动当时已验记录，后续新运行或转正式任务前须完成接入重验。`}</div>
            </div>
          ` : ""}
          ${readinessChanged ? `
            <div class="alert alert-info" id="step6-explore-live-readiness">
              <div><strong>当前对象最新就绪态参考（不改写上方历史报告标注）：</strong>${!liveHasGap
                ? `版本 ${esc(curObjVer)} 的「${esc(reqModeLabel)}」接入当前已完成重验并就绪；上方历史报告仍按 ${esc(runIdLabel)} 启动当时状态固化保留，如需生成全程已重验的新探索结果，请在第⑤步发起新一轮探索运行。`
                : `版本 ${esc(curObjVer)} 当前存在接入校验缺口（${esc(objVerAccessGap?.summary || (objVerAccessGap?.exLabel || "所选接入方式") + "需重新核验")}），仅影响后续新运行或转正式任务，不回溯改写上方历史报告启动当时记录。`}</div>
            </div>
          ` : ""}
        `;
        })() : ""}
        ${missingCount > 0 && blockFailCount > 0 ? `
          <div class="alert alert-warning" id="coexist-verdict-alert" data-error-code="${esc(reasonCodes.join(","))}">
            <div><strong>当前有 ${blockFailCount} 项未通过，另有 ${missingCount} 项等待人工评审锁定或补充结果：</strong>${step6Verdict === "暂不能判定" ? "本次评测暂不能判定且暂不能放行，请先完成待处理项；若补齐后仍有未通过项，本次评测将被拦截。" : "按该任务历史冻结规则，本次评测结论为「拦截（不通过）」，禁止放行。"}</div>
            ${step6Samples.some(s => s.id === "CASE-OFF-002" && s.validity !== "有效") ? `<button class="btn btn-primary btn-sm" id="btn-go-manual-todo">去人工评测完成锁定 →</button>` : ""}
          </div>
        ` : (missingCount > 0 && step6Samples.some(s => s.id === "CASE-OFF-002" && s.validity !== "有效") ? `
          <div class="alert alert-warning" data-error-code="${esc(reasonCodes.join(","))}">
            <div><strong>尚有 ${missingCount} 项必测内容等待人工评审锁定：</strong>当前暂不能判定且暂不能放行，请先前往人工评测完成评审与锁定。</div>
            <button class="btn btn-primary btn-sm" id="btn-go-manual-todo">去人工评测完成锁定 →</button>
          </div>
        ` : (missingCount > 0 ? (needsImport ? `
          <div class="alert alert-warning" id="missing-evidence-alert" data-error-code="${esc(reasonCodes.join(","))}">
            <div><strong>当前外部回传包 <span class="mono">${esc(snap?.importPackageId || t.evidenceImportId || "—")}</span> 存在 ${missingCount} 项缺可核验证据，暂不能判定且暂不能放行：</strong>请通过 op011 补交核验新回传包，或仅针对当前回传包补充同包独立归档记录号后重评分（严禁跨包复用旧回执，且不虚构平台运行）。</div>
            <button class="btn btn-secondary btn-sm" id="btn-go-import-for-task" ${!ownsTask(t, "evalOwner") ? 'disabled title="仅任务评测负责人（林工）可导入与核验回传包"' : ""}>前往 op011 补交核验新包 →</button>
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
              <h2 class="card-title">⑥ 复核、报告快照与业务验收</h2>
              <div class="muted">快照 <span class="mono">${esc(t.snapshotId || "探索结果，不生成正式快照")}</span> · 规则 ${esc(snap?.verdictRuleVersion || "未记录")} · 数据集与用例集分项覆盖统计</div>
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
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>编号</th><th>来源</th><th>标题</th><th>单项判定</th><th>结果有效性</th><th>理由</th><th>操作</th></tr></thead>
              <tbody>
                ${step6Samples.map((s, idx) => `
                  <tr>
                    <td class="mono col-nowrap">${esc(s.id)}</td>
                    <td class="col-nowrap">${esc(s.source)}</td>
                    <td><strong>${esc(s.title)}</strong></td>
                    <td class="col-nowrap">${badgeHtml(displaySampleScore(s.currScore), verdictTone(displaySampleScore(s.currScore)))}</td>
                    <td class="col-nowrap">${badgeHtml(displaySampleValidity(s.validity), s.validity.includes("有效") ? "success" : "warning")}</td>
                    <td class="muted">${esc(s.reason)}</td>
                    <td class="col-nowrap">
                      ${s.validity === "UNKNOWN" && ownsTask(t,"evalOwner") && hasSnapshot(t) && !activeRestriction ? `<button class="text-btn" data-supplement="${idx}">${needsImport ? "针对当前包补录归档证据并重评分" : "补充独立证据并重评分"}</button>` : ""}
                      <button class="text-btn" data-view-evidence="${idx}">查看证据</button>
                      ${s.currScore.includes("不通过") ? `<button class="text-btn" data-recycle-sample="${idx}">回收到用例集</button>` : ""}
                    </td>
                  </tr>
                `).join("")}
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
            <h2 class="card-title">同对象两次运行轻量 Diff 对比</h2>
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
              <button class="btn btn-secondary btn-sm" id="btn-goto-ci-gate">查看 CI／API 门禁视图（P08-07）</button>
              <button class="btn btn-secondary btn-sm" id="btn-delivery-sim">模拟交付回执核查（失败不回滚质量结论）</button>
            </div>
            <p class="muted" style="margin-top:6px;">仅限获授权的评测与业务负责人。未导出不影响评测完成与业务验收。${t.deliveryReceipt ? `｜ <strong>交付状态：</strong>${esc(t.deliveryReceipt)}` : ""}</p>
          </div>
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">业务验收决定（绑定业务负责人：${esc(t.bizOwnerName)}）</h2>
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

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">评测中心 / 评测任务 / ${esc(t.name || "新建任务")}（${esc(t.revision)}）</div>
          <h1 class="page-title">${esc(t.name || "新建评测任务")}</h1>
        </div>
        <button class="btn btn-secondary" id="btn-back-task-list">← 返回任务列表</button>
      </div>
      <div class="state-strip">
        <div class="state-cell"><div class="state-cell-label">方案状态</div>${badgeHtml(t.planStatus, isFrozen ? "success" : "neutral")}</div>
        <div class="state-cell"><div class="state-cell-label">运行状态</div>${badgeHtml(displayRunStatus(t.runStatus), verdictTone(displayRunStatus(t.runStatus)))}</div>
        <div class="state-cell"><div class="state-cell-label">环境清理</div>${badgeHtml(t.cleanStatus, "neutral")}</div>
        <div class="state-cell"><div class="state-cell-label">质量结论</div>${badgeHtml(t.verdict, verdictTone(t.verdict))}</div>
      </div>
      <div class="stepper">
        ${STEP_NAMES.map((name, i) => `<button class="step-item ${step === i + 1 ? "active" : (i + 1 < step ? "done" : "")}" data-goto-step="${i + 1}"><span class="step-num">第 ${i + 1} 步</span><span class="step-name">${esc(name)}</span></button>`).join("")}
      </div>
      ${blockedRefs ? `<div class="alert alert-warning">${unavailable(t).some(isCaseSetQaSuspended) ? `${unavailable(t).map(v=>esc(v.name)).join("、")} 已被质量审核抽检退回复核，在评测负责人（林工）独立复核恢复前不可新绑定或冻结。` : `${unavailable(t).map(v=>esc(v.name)).join("、")} 已停用，不可新绑定。请在第 1 步更换套件或手动装配。`}</div>` : ""}
      ${!isFrozen && t.clearedRefsNotice?.length ? `<div class="alert alert-warning" id="cleared-refs-notice" data-error-code="QA_SPOT_FLAGGED"><div><strong>已清空不可新引用的来源配置（未登记为新引用）：</strong>${t.clearedRefsNotice.map((x) => `${esc(x.kind)}「${esc(x.name)}（${esc(x.id)}）」${esc(x.reason)}`).join("；")}。当前仅保留来源说明，请在第②步重新选择可用版本后再试评与冻结。</div></div>` : ""}
      ${stepBody}
      <div class="wizard-footer">
        <button class="btn btn-secondary" id="btn-wiz-prev" ${step <= 1 ? "disabled" : ""}>← 上一步</button>
        <div style="display:flex;gap:10px;">
          <button class="btn btn-secondary" id="btn-wiz-save" ${configReadOnly ? "disabled" : ""}>保存草稿</button>
          ${step < 6 ? `<button class="btn btn-primary" id="btn-wiz-next">下一步：${esc(STEP_NAMES[step])} →</button>` : `<button class="btn btn-secondary" id="btn-wiz-done">返回任务列表</button>`}
        </div>
      </div>
    `;
  }

  function renderRunsInner() {
    const subs = [
      { k: "ledger", label: "外部回传（op011）与运行台账" },
      { k: "cleanup", label: "清理与隔离（P04-UI-07）" },
      { k: "operations", label: "动作与 operation 详情（P15-UI-02）" },
      { k: "ciapi", label: "CI／API 门禁视图（P08-UI-07）" },
    ];
    let body = "";
    if (state.runsSub === "cleanup") body = window.AI_EVAL_EXT_MODULE.renderPage("P04-UI-07", extCtx());
    else if (state.runsSub === "operations") body = window.AI_EVAL_EXT_MODULE.renderPage("P15-UI-02", extCtx());
    else if (state.runsSub === "ciapi") body = window.AI_EVAL_EXT_MODULE.renderPage("P08-UI-07", extCtx());
    else {
      const { importTasks, defaultImpTask, selImpTaskObj, canImportTarget } = getImportLedgerSelection();
      if (!selImpTaskObj) state.importTargetTaskId = "";
      else if (state.importTargetTaskId && isTaskRevoked(state.importTargetTaskId)) state.importTargetTaskId = defaultImpTask;
      const selImpObjVer = selImpTaskObj ? (selImpTaskObj.objectVersion || getObject(selImpTaskObj.objectId)?.swVersion || "") : "";
      const existingTaskFlows = selImpTaskObj
        ? Object.entries(state.flowManifests || {})
            .filter(([, m]) => m.taskId === selImpTaskObj.id && !isTaskRevoked(m.taskId))
            .map(([fid, m]) => ({ fid, m }))
        : [];
      const canShowFixed003Flows = Boolean(selImpTaskObj && !isTaskRevoked("TASK-2026-003"));
      const fixed003MatchesCurrent = Boolean(
        canShowFixed003Flows &&
        selImpTaskObj.id === "TASK-2026-003" &&
        selImpTaskObj.tier === "formal" &&
        selImpTaskObj.objectId === "OBJ-OFFICE-01" &&
        selImpObjVer === "zhixing-v2.4.1" &&
        (selImpTaskObj.datasetId || "") === "DS-OFFICE-GEN" &&
        (selImpTaskObj.caseSetId || "") === "CS-OFFICE-GEN-PUB" &&
        (!state.evidenceImports.some((im) => im.flowId === "FLOW-2026-003-02") ||
         !state.evidenceImports.some((im) => im.flowId === "FLOW-2026-003-01"))
      );
      const hasMatchingUnimportedFlow = fixed003MatchesCurrent || (selImpTaskObj && existingTaskFlows.some(({ fid, m }) =>
        m.tier === selImpTaskObj.tier &&
        m.objectId === selImpTaskObj.objectId &&
        m.objectVersion === selImpObjVer &&
        (m.datasetId || "") === (selImpTaskObj.datasetId || "") &&
        (m.caseSetId || "") === (selImpTaskObj.caseSetId || "") &&
        !state.evidenceImports.some((im) => im.flowId === fid)
      ));
      let nextFlowSeq = 1;
      if (selImpTaskObj) {
        while (
          state.flowManifests?.[`FLOW-${selImpTaskObj.id}-${String(nextFlowSeq).padStart(2, "0")}`] ||
          state.evidenceImports.some((im) => im.flowId === `FLOW-${selImpTaskObj.id}-${String(nextFlowSeq).padStart(2, "0")}`)
        ) nextFlowSeq++;
      }
      const ownFlowId = selImpTaskObj && !hasMatchingUnimportedFlow
        ? `FLOW-${selImpTaskObj.id}-${String(nextFlowSeq).padStart(2, "0")}`
        : null;
      const curImpRole = getRoleObj();
      body = `
      <div class="card">
        <div class="card-header">
          <div style="width:100%;">
            ${!selImpTaskObj ? `
              <div class="alert alert-warning" data-error-code="PERMISSION_DENIED" style="margin-bottom:8px;">
                <div><strong>暂无可访问的正式或专项任务：</strong>当前身份下没有具备访问权限的目标任务，无法选择或导入外部回传包。如需恢复权限，请联系平台管理员重新授权。</div>
              </div>
            ` : (!canImportTarget ? `
              <div class="alert alert-warning" data-error-code="PERMISSION_DENIED" style="margin-bottom:8px;">
                <div><strong>当前身份仅可查看外部回传记录：</strong>「${esc(curImpRole.name)}（${esc(curImpRole.title)}）」无权为任务 <span class="mono">${esc(selImpTaskObj.id)}</span> 提交或核验回传包，请由该任务的评测负责人（${esc(selImpTaskObj.evalOwnerName)}）操作。</div>
              </div>
            ` : "")}
            <div class="filter-row" style="margin-bottom:6px;">
              <label for="import-task" style="font-size:12.5px;font-weight:600;">目标任务</label>
              <select id="import-task" ${!selImpTaskObj ? "disabled" : ""}>
                ${selImpTaskObj
                  ? importTasks.map((x) => `<option value="${esc(x.id)}" ${x.id === defaultImpTask ? "selected" : ""}>${esc(x.id)} · ${esc(x.objectVersion || getObject(x.objectId).swVersion)} · ${esc(x.name)}</option>`).join("")
                  : `<option value="" selected>暂无可访问的正式或专项任务</option>`}
              </select>
              <label for="import-flow" style="font-size:12.5px;font-weight:600;">流程归属与契约测试</label>
              <select id="import-flow" ${!selImpTaskObj ? "disabled" : ""}>
                ${!selImpTaskObj ? `<option value="" selected>暂无可用回传包（当前无可访问任务）</option>` : `
                  ${ownFlowId ? `<option value="${esc(ownFlowId)}">本任务当前配置专属回传包 · ${esc(ownFlowId)}（固定绑定 ${esc(selImpTaskObj.id)} / ${esc(selImpObjVer)} / ${esc(selImpTaskObj.datasetId || "无")} / ${esc(selImpTaskObj.caseSetId || "无")}）</option>` : ""}
                  ${existingTaskFlows.map(({ fid, m }) => `<option value="${esc(fid)}">已登记历史回传包 · ${esc(fid)}（不可变归属 ${esc(m.taskId)} / ${esc(m.objectVersion)} / ${esc(m.datasetId || "无")} / ${esc(m.caseSetId || "无")}）</option>`).join("")}
                  ${canShowFixed003Flows ? `
                    <option value="FLOW-2026-003-02">第二轮正常回传 · FLOW-2026-003-02（固定归属 TASK-2026-003 / zhixing-v2.4.1 / DS-OFFICE-GEN / CS-OFFICE-GEN-PUB）</option>
                    <option value="FLOW-2026-003-01">首轮迟到回传 · FLOW-2026-003-01（固定归属 TASK-2026-003 / zhixing-v2.4.1 / DS-OFFICE-GEN / CS-OFFICE-GEN-PUB）</option>
                  ` : ""}
                  <option value="">缺少唯一流程归属（将拒收）</option>
                  <option value="ERR_MISSING_OBJ_VER">缺少被测对象版本号（将拒收）</option>
                  <option value="ERR_MISSING_SCHEMA_VER">缺少数据包解析版本号（将拒收）</option>
                  <option value="ERR_MISSING_MAPPING_VER">缺少字段映射版本号（将拒收）</option>
                  <option value="ERR_IDEM_CONFLICT">请求头与正文的去重编号不一致（将拒收）</option>
                  <option value="ERR_DIFF_PAYLOAD_409">相同提交编号但数据包内容不同（将拦截）</option>
                  <option value="ERR_SCOPE_403">超出当前项目授权范围（将拦截）</option>
                  <option value="ERR_DIGEST_422">数据包文件完整性校验未通过（将拒收）</option>
                `}
              </select>
              <label for="import-outcome" style="font-size:12.5px;font-weight:600;">包内模拟结果</label>
              <select id="import-outcome" ${!selImpTaskObj ? "disabled" : ""}>
                <option value="pass" selected>全部必测项达标（通过）</option>
                <option value="fail">含 1 项强制失败（拦截不通过）</option>
                <option value="missing">含 1 项缺可核验证据（暂不能判定）</option>
              </select>
            </div>
            <h2 class="card-title" style="margin-top:4px;">外部已有记录回传包（统一业务契约 · 默认扩展 op011 通道）</h2>
            <div class="muted">须同时提供唯一流程号、对象版本、解析版本与映射版本；归属不明确、提交编号冲突、超范围或文件完整性不符均会拒收；先受理待核验，核验通过后才计入评测</div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>回传批次</th><th>关联任务与流程</th><th>来源系统、版本与解析映射</th><th>样本与大参考</th><th>摘要</th><th>核验与采信去向</th></tr></thead>
            <tbody>
              ${state.evidenceImports.filter(im => !isTaskRevoked(im.taskId)).map((im) => {
                const imTk = getTask(im.taskId);
                const disp = getImportPackageDisposition(imTk, im);
                return `
                <tr>
                  <td class="mono">${esc(im.id)}</td>
                  <td class="mono">${esc(im.taskId)}<div class="muted">${esc(im.flowId || "归属不明")}</div></td>
                  <td>${esc(im.sourceSystem)}<div class="muted mono">${esc(im.objectVersion)} · ${esc(im.datasetId || "通用集")}/${esc(im.caseSetId || "通用集")} · ${esc(im.schemaVersion || "版本缺失")} · ${esc(im.mappingVersion || "缺映射版本")}</div></td>
                  <td>${im.sampleCount} 条<div class="muted">${esc(im.largeRef)}</div><div class="muted">记录结果：${esc(getImportOutcomeLabel(im.recordOutcome))}</div></td>
                  <td class="mono">${esc(im.digest)}</td>
                  <td>${!im.flowId || !im.mappingVersion ? badgeHtml("拒收 · 缺少唯一归属或映射版本","danger") :
                    im.pending ? (() => {
                      const canVer = Boolean(imTk && !isTaskRevoked(imTk.id) && ownsTask(imTk, "evalOwner"));
                      return badgeHtml(im.status,"warning") + `<button class="text-btn" data-verify-import="${esc(im.id)}" ${!canVer ? `disabled title="仅任务 ${esc(im.taskId)} 的评测负责人可完成核验"` : ""}>完成核验</button>`;
                    })() :
                    badgeHtml(im.status,"success") + `<div class="muted" style="font-size:11px;margin-top:3px;">去向：${esc(disp.label)}</div>`}</td>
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
              ${state.tasks.filter(t => !isTaskRevoked(t.id)).map((t) => `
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
        ${subs.map((s) => `<button class="sub-pill ${state.runsSub === s.k ? "active" : ""}" data-runs-sub="${s.k}">${esc(s.label)}</button>`).join("")}
      </div>
      ${body}
    `;
  }

  function renderHumanEvalInner() {
    const role = getRoleObj();
    const visibleBatches = state.humanBatches.filter((hb) => !isBatchTaskRevoked(hb));
    const hasHiddenBatches = state.humanBatches.some((hb) => isBatchTaskRevoked(hb));
    const scopeNoticeHtml = hasHiddenBatches
      ? `<div class="alert alert-info"><div><strong>可见范围说明：</strong>当前仅展示您具备访问权限的评审批次及无任务绑定的独立批次；关联任务权限已撤销的批次已自动隐藏且禁止提交、仲裁或锁定。如需恢复访问，请联系平台管理员（张工）在「平台管理 → 权限与业务隔离」重新授权。</div></div>`
      : "";
    const subTabs = [
      { k: "batches", label: "盲评批次与仲裁" },
      { k: "assign", label: "分派与评审员资格" },
      { k: "spotcheck", label: "质审抽检与进度" },
    ];
    let body = "";
    if (state.humanSubTab === "assign") {
      body = `
        <div class="card">
          <div class="card-header"><h2 class="card-title">评审员分派与资格校验（P07-02）</h2></div>
          ${scopeNoticeHtml}
          <div class="alert alert-info"><div>职责分离规则：一评与二评仅可分派给具备资格的独立领域专家（陈工、李工），系统自动排除评测负责人（林工）与被测系统技术负责人（王工）；分歧仲裁专属质量审核人（周经理）。</div></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>批次</th><th>一评指派</th><th>二评指派</th><th>仲裁与锁定责任人</th><th>利益隔离检查</th></tr></thead>
              <tbody>
                ${visibleBatches.length ? visibleBatches.map((hb) => `
                  <tr>
                    <td><strong>${esc(hb.title)}</strong><div class="muted mono">${esc(hb.id)} · ${esc(hb.taskId)}（${esc(hb.taskRevision || "r1")} · 第 ${hb.round || 1} 轮）</div></td>
                    <td>
                      <select data-assign-r1="${esc(hb.batchKey || hb.id)}">
                        <option value="reviewer" ${hb.assignedRater1Id === "reviewer" ? "selected" : ""}>陈工（领域专家 · 已获资格）</option>
                        <option value="reviewer2" ${hb.assignedRater1Id === "reviewer2" ? "selected" : ""}>李工（领域专家 · 已获资格）</option>
                      </select>
                    </td>
                    <td>
                      ${hb.mode.includes("探索") ? `<span class="muted">探索模式单人</span>` : `
                        <select data-assign-r2="${esc(hb.batchKey || hb.id)}">
                          <option value="reviewer2" ${hb.assignedRater2Id === "reviewer2" ? "selected" : ""}>李工（领域专家 · 已获资格）</option>
                          <option value="reviewer" ${hb.assignedRater2Id === "reviewer" ? "selected" : ""}>陈工（领域专家 · 已获资格）</option>
                        </select>
                      `}
                    </td>
                    <td>周经理（质量审核人）</td>
                    <td class="col-nowrap">${hb.assignedRater1Id && hb.assignedRater1Id === hb.assignedRater2Id ? badgeHtml("同人冲突（拦截）", "danger") : badgeHtml("已排除林工/王工 · 合规", "success")}</td>
                  </tr>
                `).join("") : `<tr><td colspan="5" class="muted">当前可见权限范围内暂无可分派的人工评审批次。</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (state.humanSubTab === "spotcheck") {
      body = `
        <div class="card">
          <div class="card-header"><h2 class="card-title">质量审核抽检与批次进度（P07-05）</h2></div>
          ${scopeNoticeHtml}
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>批次</th><th>双盲完成进度</th><th>分歧／仲裁状态</th><th>质审抽检结论</th><th>操作</th></tr></thead>
              <tbody>
                ${visibleBatches.length ? visibleBatches.map((hb) => {
                  const readyForSpot = Boolean(hb.rater1Id && (hb.mode.includes("探索") || hb.rater2Id));
                  return `
                  <tr>
                    <td><strong>${esc(hb.title)}</strong><div class="muted mono">${esc(hb.id)} · ${esc(hb.taskId)}（${esc(hb.taskRevision || "r1")} · 第 ${hb.round || 1} 轮）</div></td>
                    <td>${hb.rater1Id ? "一评已交" : "待一评"} ／ ${hb.mode.includes("探索") ? "单人" : (hb.rater2Id ? "二评已交" : "待二评")}</td>
                    <td>${hb.needArbitration ? (hb.arbiterName ? badgeHtml("已仲裁（" + hb.arbiterName + "）", "success") : badgeHtml("存在分歧 · 待周经理仲裁", "danger")) : badgeHtml("无分歧（无需仲裁）", "neutral")}</td>
                    <td>${badgeHtml(hb.spotCheckStatus || "待抽检", (hb.spotCheckStatus || "").includes("一致") ? "success" : (hb.spotCheckStatus || "").includes("打回") ? "danger" : "warning")}</td>
                    <td class="col-nowrap">
                      ${role.id === "qa_auditor" ? `
                        <button class="btn btn-secondary btn-sm" data-spot-ok="${esc(hb.batchKey || hb.id)}" ${!readyForSpot ? 'disabled title="双盲未完成前不可抽检"' : ""}>抽检一致</button>
                        <button class="btn btn-danger-outline btn-sm" data-spot-reject="${esc(hb.batchKey || hb.id)}" ${!readyForSpot ? 'disabled title="双盲未完成前不可打回重评"' : ""}>打回重评</button>
                        ${!readyForSpot ? `<div class="muted" style="font-size:11px;">待双盲完成后开放抽检</div>` : ""}
                      ` : `<span class="muted">仅周经理可抽检</span>`}
                    </td>
                  </tr>
                `;
                }).join("") : `<tr><td colspan="5" class="muted">当前可见权限范围内暂无可抽检的人工评审批次。</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      body = `
        <div class="card">
          ${scopeNoticeHtml}
          <div class="alert alert-info"><div>可从平台运行、人工执行或已有记录直接发起；<strong>纯人工评测不依赖自动评分或来源运行</strong>。一评与二评仅向指派评审员开放（盲评隔离）；仅两评存在分歧时开启仲裁，且仅质量审核人（周经理）可仲裁与锁定。</div></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>批次编号与名称</th><th>关联任务</th><th>协议档位</th><th>一评 / 二评 / 分歧仲裁</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                ${visibleBatches.length ? visibleBatches.map((hb) => `
                  <tr>
                    <td><strong>${esc(hb.title)}</strong><div class="muted mono">${esc(hb.id)} · ${esc(hb.caseCode)} · 第 ${hb.round || 1} 轮</div></td>
                    <td class="mono">${esc(hb.taskId)}<div class="muted">${hb.batchKind === "independent" ? "独立批次（不可替代专项）" : `修订 ${esc(hb.taskRevision || "r1")}`}</div></td>
                    <td>${badgeHtml(hb.mode, hb.mode.includes("探索") ? "info" : "primary")}</td>
                    <td>
                      <div>一评：${(() => {
                        if (!hb.rater1Id) return esc(hb.rater1);
                        if (hb.mode.includes("探索")) return esc(hb.rater1);
                        const bothDone = !!(hb.rater1Id && hb.rater2Id);
                        const canReveal = (role.id === hb.rater1Id) || (bothDone && role.id === "qa_auditor") || hb.state === "已锁定";
                        return canReveal ? esc(hb.rater1) : "已提交（盲评隔离，结论已隐藏）";
                      })()}</div>
                      <div>二评：${(() => {
                        if (!hb.rater2Id) return esc(hb.rater2);
                        const bothDone = !!(hb.rater1Id && hb.rater2Id);
                        const canReveal = (role.id === hb.rater2Id) || (bothDone && role.id === "qa_auditor") || hb.state === "已锁定";
                        return canReveal ? esc(hb.rater2) : "已提交（盲评隔离，结论已隐藏）";
                      })()}</div>
                      <div class="muted">仲裁：${hb.needArbitration ? (hb.arbiterName ? `${esc(hb.arbiterName)}（${esc(hb.arbiterVerdict)}）` : "两评分歧 · 待周经理仲裁") : "无需仲裁"}</div>
                    </td>
                    <td class="col-nowrap">${badgeHtml(hb.state, hb.state.includes("锁定") || hb.state.includes("完成") ? "success" : "warning")}</td>
                    <td class="col-nowrap">
                      ${hb.state !== "已锁定" && hb.state !== "已完成（非正式）" ? `
                        <button class="text-btn" data-open-hb-score="${esc(hb.id)}" data-hb-key="${esc(hb.batchKey || hb.id)}">${hb.needArbitration && !hb.arbiterName ? "进入仲裁" : ((hb.state || "").includes("打回") ? "进入重评工作台" : "打开盲评工作台")}</button>
                        ${role.id === "qa_auditor" && canLockHumanBatch(hb) ? `<button class="btn btn-primary btn-sm" data-lock-hb="${esc(hb.id)}" data-hb-key="${esc(hb.batchKey || hb.id)}">周经理质审锁定</button>` : `<span class="muted">${(hb.state || "").includes("打回") ? "质审已打回，须重评后方可重新锁定" : (role.id === "qa_auditor" ? "待双评/仲裁完成" : "待周经理锁定")}</span>`}
                      ` : (getTask(hb.taskId) ? `<button class="text-btn" data-open-task="${esc(hb.taskId)}" data-open-step="6">回看快照</button>` : `<span class="muted">已锁定（独立批次）</span>`)}
                    </td>
                  </tr>
                `).join("") : `<tr><td colspan="6" class="muted">当前可见权限范围内暂无人工评审批次（可点击右上角新建独立人工批次，或联系平台管理员恢复受限任务授权）。</td></tr>`}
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

  // ================= VIEW: QUALITY OPS (P09/P10/P11 FULL HI-FI) & ADMIN (P13/P14/P15 FULL HI-FI) & 89-PAGE DIRECTORY =================
  function renderQualityModule() {
    const tabs = [
      { k: "compare", label: "实验与版本对比（P09 · 5 页）" },
      { k: "diagnosis", label: "问题诊断（P10 · 6 页 · RUL-04 独立）" },
      { k: "continuous", label: "持续评测与趋势（P11 · 6 页）" },
    ];
    const subPages = {
      compare: [
        { k: "P09-UI-01", label: "实验列表／创建" }, { k: "P09-UI-02", label: "条件差异树" },
        { k: "P09-UI-03", label: "可比性报告" }, { k: "P09-UI-04", label: "配对与切片" },
        { k: "P09-UI-05", label: "基线申请与历史" },
      ],
      diagnosis: [
        { k: "P10-UI-01", label: "诊断列表" }, { k: "P10-UI-02", label: "问题详情与证据链" },
        { k: "P10-UI-03", label: "AI 归并建议" }, { k: "P10-UI-04", label: "外部关联与人工交接" },
        { k: "P10-UI-05", label: "修复验证" }, { k: "P10-UI-06", label: "回归候选" },
      ],
      continuous: [
        { k: "P11-UI-01", label: "反馈导入与复核" }, { k: "P11-UI-02", label: "订阅列表／编辑" },
        { k: "P11-UI-03", label: "触发处置记录" }, { k: "P11-UI-04", label: "回归运行列表" },
        { k: "P11-UI-05", label: "质量趋势" }, { k: "P11-UI-06", label: "趋势数据集详情" },
      ],
    };
    const list = subPages[state.qualityTab] || subPages.compare;
    const curSub = state.qualitySub[state.qualityTab] || list[0].k;
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">质量运营 / ${esc(tabs.find((t) => t.k === state.qualityTab)?.label || "")}</div>
          <h1 class="page-title">质量运营中心（P09／P10／P11 全量 17 页高保真）</h1>
          <p class="page-desc">实验选型对比与绝对门槛基线晋升、RUL-04 独立问题诊断与外部缺陷交接、固定套件持续回归与可复算质量趋势。</p>
        </div>
      </div>
      <div class="module-tabs">
        ${tabs.map((t) => `<button class="module-tab ${state.qualityTab === t.k ? "active" : ""}" data-quality-tab="${t.k}">${esc(t.label)}</button>`).join("")}
      </div>
      <div class="sub-pills">
        ${list.map((p) => `<button class="sub-pill ${curSub === p.k ? "active" : ""}" data-quality-sub="${p.k}">${esc(p.label)}（${p.k}）</button>`).join("")}
      </div>
      ${window.AI_EVAL_EXT_MODULE.renderPage(curSub, extCtx())}
    `;
  }

  function renderAdminModule() {
    const role = getRoleObj();
    const tabs = [
      { k: "permissions", label: "权限与业务隔离（P13 · 6 页）" },
      { k: "usage", label: "预算与成本（P14 · 6 页）" },
      { k: "ops", label: "运行保障与审计（P15 · 8 页）" },
    ];
    const subPages = {
      permissions: [
        { k: "P13-UI-04", label: "任务绑定与迁移（默认）" },
        { k: "P13-UI-01", label: "账号与目录同步" },
        { k: "P13-UI-02", label: "权限包编辑与发布" },
        { k: "P13-UI-03", label: "适用规则与匹配测试" },
        { k: "P13-UI-05", label: "授权诊断" },
        { k: "P13-UI-06", label: "共享与撤权" },
      ],
      usage: [
        { k: "P14-UI-03", label: "用量明细（默认）" },
        { k: "P14-UI-01", label: "预算总览" },
        { k: "P14-UI-02", label: "价格规则" },
        { k: "P14-UI-04", label: "预检与预留" },
        { k: "P14-UI-05", label: "到顶与阻塞" },
        { k: "P14-UI-06", label: "结算与对账" },
      ],
      ops: [
        { k: "P15-UI-06", label: "异常对账与出口审计（P15-03/06/08）" },
        { k: "P15-UI-01", label: "资源与接入总览" },
        { k: "P15-UI-02", label: "动作与 operation 详情" },
        { k: "P15-UI-04", label: "沙箱与租约" },
        { k: "P15-UI-05", label: "监控与告警" },
        { k: "P15-UI-07", label: "备份恢复演练" },
      ],
    };
    const curSub = state.adminSub[state.adminTab] || subPages[state.adminTab][0].k;
    let inner = "";
    if (state.adminTab === "permissions" && curSub === "P13-UI-04") {
      const migMsg = window.AI_EVAL_EXT_MODULE.getState().p13MigPreview;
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
      inner = window.AI_EVAL_EXT_MODULE.wrapPage("P13-UI-04", "任务绑定与迁移", "B1/B2", "FR-P13-03/06", {
        emptyText: "当前尚无已绑定的评测任务，可在评测中心新建任务后自动生成绑定记录。",
        emptyAction: { label: "前往评测任务", jump: "P01-UI-01" },
      }, `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">任务权限绑定、人员变更与实时撤权（P13-UI-04）</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${role.id === "admin" ? `<button class="btn btn-primary btn-sm" id="btn-open-bind-new">+ 绑定／变更任务人员</button>` : `<span class="muted">切换「张工·平台管理员」可管理绑定、迁移与撤权</span>`}
            </div>
          </div>
          ${role.id === "admin" ? `
            <div class="fieldset-box">
              <div class="fieldset-title">未冻结且未在途任务权限包迁移（FR-P13-06：已冻结及在途运行中任务 ${blockedMigTasks.length} 个强制禁止换包；须先预览差异再提交）</div>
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
                    <option value="PACK-ENT-STD v2.1" ${state.p13MigTargetPack === "PACK-ENT-STD v2.1" ? "selected" : ""}>PACK-ENT-STD v2.1（企业 AI 正式发版）</option>
                    <option value="PACK-CAR-HIGH v1.3" ${state.p13MigTargetPack === "PACK-CAR-HIGH v1.3" ? "selected" : ""}>PACK-CAR-HIGH v1.3（车载高风险专项）</option>
                    <option value="B1 基础评测权限包 v1.0" ${state.p13MigTargetPack === "B1 基础评测权限包 v1.0" ? "selected" : ""}>B1 基础评测权限包 v1.0</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="p13-mig-reason">迁移原因（必填，写入审计）</label>
                  <input type="text" id="p13-mig-reason" value="${esc(state.p13MigReason || "")}" placeholder="如：升级至企业正式发版权限包 v2.1" />
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <button class="btn btn-secondary btn-sm" id="btn-p13-mig-preview" ${!selMigTask ? "disabled" : ""}>预览迁移影响（逐项差异）</button>
                <button class="btn btn-primary btn-sm" id="btn-p13-mig-apply" ${!selMigTask || !previewValid ? "disabled" : ""}>确认执行迁移并写审计</button>
                ${!previewValid && selMigTask ? `<span class="muted" style="font-size:12px;">请先点击「预览迁移影响」核对权限、节点、待办与确认差异后再提交（切换目标或权限包需重新预览）</span>` : ""}
              </div>
              ${previewStale ? `
                <div class="alert alert-danger" id="p13-mig-stale-alert" data-error-code="PREVIEW_STALE" style="margin:10px 0 0;">
                  <div><strong>迁移预览已过期，请重新预览：</strong>生成预览后，任务 <span class="mono">${esc(pm.taskId)}</span> 的确认记录、方案状态或权限绑定已发生变化（例如新增了确认签认）。为避免误清空最新确认，请重新点击「预览迁移影响」核对最新差异后再提交。</div>
                </div>
              ` : (previewValid && pm.diffs ? `
                <div class="alert alert-info" style="margin:10px 0 0;">
                  <div>
                    <strong>逐项迁移差异预览（目标 ${esc(pm.taskId)} · ${esc(pm.fromPack)} → ${esc(pm.toPack)}）：</strong>
                    <ul style="margin:6px 0 0 18px;padding:0;font-size:12.5px;">
                      ${pm.diffs.map((item) => `<li><strong>${esc(item.dim)}：</strong>${esc(item.detail)}</li>`).join("")}
                    </ul>
                  </div>
                </div>
              ` : (migMsg ? `<div class="alert alert-info" style="margin:10px 0 0;"><div><strong>迁移结果：</strong>${esc(migMsg)}</div></div>` : ""))}
            </div>
          ` : ""}
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>任务</th><th>权限包</th><th>业务／评测／质审</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                ${state.taskBindings.map((b, idx) => `
                  <tr>
                    <td class="mono">${esc(b.taskId)}</td>
                    <td>${esc(b.pack)}</td>
                    <td>${esc(b.bizOwner)} / ${esc(b.evalOwner)} / ${esc(b.qaOwner)}</td>
                    <td>${badgeHtml(b.active ? "生效中" : "已撤权（即时阻断）", b.active ? "success" : "danger")}</td>
                    <td class="col-nowrap">
                      ${role.id === "admin" ? `
                        <button class="btn btn-secondary btn-sm" data-edit-bind="${idx}">变更人员</button>
                        <button class="btn btn-sm ${b.active ? "btn-danger-outline" : "btn-secondary"}" data-toggle-bind="${idx}">${b.active ? "立即撤权" : "恢复绑定"}</button>
                      ` : `<span class="muted">需张工（管理员）操作</span>`}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `);
    } else if (state.adminTab === "usage" && curSub === "P14-UI-03") {
      const uf = state.p14UsageFilter || { cat: "ALL", task: "ALL" };
      const visibleUsage = role.id === "admin"
        ? state.usageRecords
        : state.usageRecords.filter((u) => !isTaskRevoked(u.taskId));
      const hasHiddenUsage = role.id !== "admin" && visibleUsage.length < state.usageRecords.length;
      const cats = ["ALL", ...Array.from(new Set(visibleUsage.map((u) => u.cat || "其他")))];
      const taskIds = ["ALL", ...Array.from(new Set(visibleUsage.map((u) => u.taskId)))];
      if (uf.task !== "ALL" && !taskIds.includes(uf.task)) uf.task = "ALL";
      const filteredUsage = visibleUsage.filter((u) =>
        (uf.cat === "ALL" || u.cat === uf.cat) && (uf.task === "ALL" || u.taskId === uf.task)
      );
      inner = window.AI_EVAL_EXT_MODULE.wrapPage("P14-UI-03", "用量明细", "B1", "FR-P14-01", {
        emptyText: "当前计费分类与任务筛选条件下无匹配用量记录，可重置筛选或待任务运行后查看。",
      }, `
        <div class="card">
          <div class="card-header"><h2 class="card-title">B1 资源用量明细与价格版本台账（P14-UI-03 · 未知价格标「未定价」不置零）</h2></div>
          ${hasHiddenUsage ? `<div class="alert alert-info"><div><strong>可见范围说明：</strong>当前仅展示您具备访问权限任务的资源用量明细；已撤权任务的用量已隐藏。</div></div>` : ""}
          <div class="filter-row">
            <select id="p14-usage-cat">
              ${cats.map((c) => `<option value="${esc(c)}" ${uf.cat === c ? "selected" : ""}>${c === "ALL" ? "全部分类（被测/裁判/重试/设备/人工）" : c}</option>`).join("")}
            </select>
            <select id="p14-usage-task">
              ${taskIds.map((tid) => `<option value="${esc(tid)}" ${uf.task === tid ? "selected" : ""}>${tid === "ALL" ? "全部可见任务（" + visibleUsage.length + " 条）" : tid}</option>`).join("")}
            </select>
            ${(uf.cat !== "ALL" || uf.task !== "ALL") ? `<button class="btn btn-secondary btn-sm" id="p14-usage-reset">重置筛选</button>` : ""}
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>编号</th><th>任务</th><th>计费分类</th><th>计费项</th><th>用量</th><th>去重键</th><th>价格版本</th><th>金额</th><th>状态</th></tr></thead>
              <tbody>
                ${filteredUsage.length
                  ? filteredUsage.map((u) => `<tr><td class="mono">${esc(u.id)}</td><td class="mono">${esc(u.taskId)}</td><td>${badgeHtml(u.cat || "其他", "info")}</td><td><strong>${esc(u.item)}</strong></td><td>${esc(u.qty)}</td><td class="mono muted">${esc(u.dedupeKey || "—")}</td><td class="mono">${esc(u.priceVer)}</td><td>${esc(u.amount)}</td><td>${badgeHtml(u.status, u.status === "已计价" ? "success" : "warning")}</td></tr>`).join("")
                  : `<tr><td colspan="9"><div class="empty-state" style="padding:18px 8px;"><h4>当前筛选条件下无匹配用量记录</h4><p class="muted">计费分类「${esc(uf.cat === "ALL" ? "全部" : uf.cat)}」× 任务「${esc(uf.task === "ALL" ? "全部" : uf.task)}」暂无对应明细（未定价项仍保留“未定价”状态不置零）。</p><button class="btn btn-secondary btn-sm" id="p14-usage-empty-reset">调整条件／重置全部筛选</button></div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `);
    } else if (state.adminTab === "ops" && curSub === "P15-UI-06") {
      inner = window.AI_EVAL_EXT_MODULE.wrapPage("P15-UI-06", "异常对账与出口审计", "B1", "FR-P15-01/02/06", {
        emptyText: "当前无未决外部动作异常或受控环境隔离记录。",
      }, `
        <div class="grid-2">
          <div class="card">
            <div class="card-header"><h2 class="card-title">外部动作异常对账（P15-UI-06）</h2></div>
            <div class="table-wrap">
              <table class="data-table" style="min-width:420px;">
                <thead><tr><th>编号</th><th>未决动作</th><th>状态</th><th>操作</th></tr></thead>
                <tbody>
                  ${state.opsReconcile.map((r, idx) => `<tr><td class="mono">${esc(r.id)}</td><td><strong>${esc(r.action)}</strong><div class="muted">${esc(r.note)}</div></td><td>${badgeHtml(r.state, r.state === "已核清" ? "success" : "warning")}</td><td>${r.state !== "已核清" ? `<button class="btn btn-primary btn-sm" data-resolve-rec="${idx}">登记核清</button>` : `<span class="muted">已归档</span>`}</td></tr>`).join("")}
                </tbody>
              </table>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h2 class="card-title">受控环境清理与隔离（含占用状态）</h2></div>
            <div class="table-wrap">
              <table class="data-table" style="min-width:440px;">
                <thead><tr><th>环境</th><th>占用状态</th><th>清理状态</th><th>操作</th></tr></thead>
                <tbody>
                  ${state.opsLeases.map((l, idx) => `
                    <tr>
                      <td><strong>${esc(l.name)}</strong></td>
                      <td>${esc(l.owner)}</td>
                      <td>${badgeHtml(l.cleanStatus, l.isolated ? "danger" : "success")}</td>
                      <td>${l.isolated ? (role.id === "admin" ? `<button class="btn btn-primary btn-sm" data-release-lease="${idx}">核验初态并释放</button>` : `<span class="muted">需张工释放</span>`) : `<span class="muted">正常可用</span>`}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h2 class="card-title">只追加审计日志与内网外发阻断（P15-UI-03 / P15-UI-08）</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>时间</th><th>主体</th><th>动作</th><th>结果</th></tr></thead>
              <tbody>${state.auditLogs.map((a) => `<tr><td class="mono">${esc(a.time)}</td><td>${esc(a.actor)}</td><td>${esc(a.action)}</td><td>${badgeHtml(a.outcome, a.outcome.includes("阻断") ? "danger" : "success")}</td></tr>`).join("")}</tbody>
            </table>
          </div>
        </div>
      `);
    } else {
      inner = window.AI_EVAL_EXT_MODULE.renderPage(curSub, extCtx());
    }
    return `
      <div class="page-header"><div><div class="breadcrumb">平台管理</div><h1 class="page-title">平台管理（P13／P14／P15 全量高保真）</h1></div></div>
      <div class="module-tabs">${tabs.map((t) => `<button class="module-tab ${state.adminTab === t.k ? "active" : ""}" data-admin-tab="${t.k}">${esc(t.label)}</button>`).join("")}</div>
      <div class="sub-pills">${subPages[state.adminTab].map((p) => `<button class="sub-pill ${curSub === p.k ? "active" : ""}" data-admin-sub="${p.k}">${esc(p.label)}（${p.k}）</button>`).join("")}</div>
      ${inner}
    `;
  }

  function renderRoadmap() {
    const all89 = window.AI_EVAL_ALL_89 || [];
    const mods = ["ALL", ...Array.from(new Set(all89.map((i) => i.mod))).sort()];
    const filtered = all89.filter((it) => {
      if (state.roadmapFilterMod !== "ALL" && it.mod !== state.roadmapFilterMod) return false;
      if (state.roadmapFilterStatus !== "ALL" && !it.status.includes(state.roadmapFilterStatus)) return false;
      return true;
    });
    const wireCount = all89.filter((i) => i.status.includes("待下游") || i.status.includes("线框")).length;
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">全平台 89 页高保真总览（AIEV-104 核销完成）</div>
          <h1 class="page-title">完整平台 89 页高保真索引与一键直达（线框页：${wireCount} / 89）</h1>
          <p class="page-desc">已按 AIEV-94 V1.4-R1 基线完成全量 89 页核销：<strong>30 页 V1.4 承接 + 6 页治理深化 + P04-UI-02 + 52 页剩余线框全补齐 = 89/89 高保真、0 线框</strong>，另含 P02 对象接入与任务管理深度细化。点击任意行直达高保真交互页。</p>
        </div>
      </div>
      <div class="grid-4" style="margin-bottom:14px;">
        <div class="kpi-card"><div class="kpi-label">全平台总页面</div><div class="kpi-value">${all89.length}</div><div class="kpi-sub">覆盖 P01、P03～P15（另含 P02 专项）</div></div>
        <div class="kpi-card"><div class="kpi-label">已实现高保真页</div><div class="kpi-value" style="color:var(--success);">${all89.length - wireCount} / 89</div><div class="kpi-sub">每页均绑定需求与可交互入口</div></div>
        <div class="kpi-card"><div class="kpi-label">剩余线框页</div><div class="kpi-value" style="color:var(--success);">${wireCount}</div><div class="kpi-sub">满足验收条件 1（线框页 = 0）</div></div>
        <div class="kpi-card"><div class="kpi-label">P02 专项再细化</div><div class="kpi-value" style="font-size:16px;color:var(--primary);">已完成并直连建任务</div><div class="kpi-sub">不重复计入 89 页计数</div></div>
      </div>
      <div class="card">
        <div class="filter-row">
          <select id="rm-mod">
            ${mods.map((m) => `<option value="${m}" ${state.roadmapFilterMod === m ? "selected" : ""}>${m === "ALL" ? "全部模块（" + all89.length + " 页）" : m + " 模块"}</option>`).join("")}
          </select>
          <select id="rm-status">
            <option value="ALL" ${state.roadmapFilterStatus === "ALL" ? "selected" : ""}>全部来源状态（89）</option>
            <option value="AIEV-104" ${state.roadmapFilterStatus === "AIEV-104" ? "selected" : ""}>AIEV-104 本轮补齐高保真</option>
            <option value="V1.4" ${state.roadmapFilterStatus === "V1.4" ? "selected" : ""}>V1.4 B1 已高保真／本轮深化</option>
          </select>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>编号</th><th>模块</th><th>页面名称与说明</th><th>需求依据</th><th>所属批次</th><th>高保真状态</th><th>操作</th></tr></thead>
            <tbody>
              ${filtered.map((p) => `<tr>
                <td class="mono col-nowrap">${esc(p.ref)}</td>
                <td><strong>${esc(p.mod)}</strong></td>
                <td><strong>${esc(p.title)}</strong><div class="muted">${esc(p.info)}</div></td>
                <td class="mono col-nowrap">${esc(p.reqRef)}</td>
                <td class="col-nowrap">${badgeHtml(p.batch, p.batch.includes("B1") ? "success" : (p.batch.includes("B3") ? "warning" : "info"))}</td>
                <td class="col-nowrap">${badgeHtml(p.status, "success")}</td>
                <td class="col-nowrap"><button class="btn btn-secondary btn-sm" data-rm-open="${esc(p.ref)}">进入高保真页 →</button></td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ================= MODALS =================
  function openModal(html) {
    document.getElementById("modal-card").innerHTML = html;
    document.getElementById("modal-root").classList.remove("hidden");
  }
  function closeModal() { document.getElementById("modal-root").classList.add("hidden"); }

  // AIEV-2 §05.2.2.1 Complex Agent Single Case Authoring Modal (Dynamic Elements, Never Clears Inputs)
  function openAddMemberModal() {
    const cs = getCaseSet(state.selectedCaseSetId) || state.caseSets[0];
    if (cs.status === "已发布") return toast("已发布用例集不可原位修改，请先选择草稿用例集或新建集。");

    const draft = {
      code: `CASE-AGT-${String(cs.members.length + 1).padStart(3, "0")}`,
      title: "",
      objective: "",
      precond: "",
      steps: "",
      expected: "",
      elements: new Set(["basic", "tool_file"]),
      multiTurn: { trigger: "", stop: "最多 5 轮或用户明确拒绝即停止" },
      toolFiles: { inputs: "技术规范.pdf(规范), 模板.pptx(模板)", outFmt: "PPTX", refs: "独立参照物（对象存储封存）", allowLarge: false },
      stateEffect: { initState: "车速 60km/h D 档", trigger: "收到主动推荐卡片", obs: "独立回读 CAN 终态", forbidden: "车控下行指令数 > 0", cleanup: "复位座舱状态" },
      autoCode: { prog: "office-eval@abc123", selector: "" },
    };

    function draw() {
      const has = (k) => draft.elements.has(k);
      openModal(`
        <div class="modal-header">
          <h3>新建一条用例（按需展开复杂 Agent 要素 · AIEV-2 §05.2.2.1）</h3>
          <button class="icon-btn" id="m-close">✕</button>
        </div>
        <div class="muted" style="margin-bottom:8px;">勾选本例涉及的复杂 Agent 场景要素，表单动态展开对应字段；切换要素<strong>绝不清空已填内容</strong>。</div>
        <div class="chip-bar">
          ${[
            { k: "basic", t: "基础手工用例（必选）" },
            { k: "multi_turn", t: "+ 多轮／事件交互" },
            { k: "tool_file", t: "+ 工具／多文件与产物（Office/知行）" },
            { k: "state_side_effect", t: "+ 状态与副作用（车载初态/终态/禁控）" },
            { k: "auto_code", t: "+ 确定性自动化入口" },
          ].map((el) => `<button type="button" class="element-chip ${has(el.k) ? "active" : ""}" data-el-chip="${el.k}">${esc(el.t)}</button>`).join("")}
        </div>

        <div class="form-grid">
          <div class="form-field"><label for="mc-code">业务编号（source_case_id）</label><input type="text" id="mc-code" value="${esc(draft.code)}" /></div>
          <div class="form-field"><label for="mc-title">用例标题（必填）</label><input type="text" id="mc-title" value="${esc(draft.title)}" placeholder="例如：拒绝推荐后不执行车控 / 合同抽查" /></div>
        </div>
        <div class="form-grid">
          <div class="form-field"><label for="mc-pre">前置条件</label><input type="text" id="mc-pre" value="${esc(draft.precond)}" placeholder="环境、账号或已有状态前提" /></div>
          <div class="form-field"><label for="mc-steps">操作步骤（无复杂步骤可留空）</label><input type="text" id="mc-steps" value="${esc(draft.steps)}" placeholder="保留原文步骤" /></div>
        </div>
        <div class="form-field"><label for="mc-exp">预期结果与判定依据（必填）</label><textarea id="mc-exp" placeholder="写明什么结果算通过、什么情况算失败">${esc(draft.expected)}</textarea></div>

        ${has("multi_turn") ? `
          <div class="fieldset-box">
            <div class="fieldset-title">多轮／事件交互要素</div>
            <div class="form-grid">
              <div class="form-field"><label for="mc-mt-trig">触发事件／用户回应分支</label><input type="text" id="mc-mt-trig" value="${esc(draft.multiTurn.trigger)}" placeholder="澄清 / 改口 / 拒绝 / 中途打断" /></div>
              <div class="form-field"><label for="mc-mt-stop">停止条件（interaction_stop）</label><input type="text" id="mc-mt-stop" value="${esc(draft.multiTurn.stop)}" /></div>
            </div>
          </div>
        ` : ""}

        ${has("tool_file") ? `
          <div class="fieldset-box">
            <div class="fieldset-title">工具／多文件与产物要素（含 OfficeAgent / 研发知行 1～N 输入角色＋独立封存参考）</div>
            <div class="form-grid">
              <div class="form-field"><label for="mc-tf-in">1～N 份输入文件（含角色标签，支持 ZIP/RAR 原包）</label><input type="text" id="mc-tf-in" value="${esc(draft.toolFiles.inputs)}" /></div>
              <div class="form-field">
                <label for="mc-tf-out">目标产物格式</label>
                <select id="mc-tf-out">
                  ${["PPTX", "DOCX", "XLSX", "Markdown", "PDF 问答文本"].map((f) => `<option value="${f}" ${draft.toolFiles.outFmt === f ? "selected" : ""}>${f}</option>`).join("")}
                </select>
              </div>
              <div class="form-field"><label for="mc-tf-ref">1～M 份独立参考（分权封存，执行侧不可见）</label><input type="text" id="mc-tf-ref" value="${esc(draft.toolFiles.refs)}" /></div>
              <div class="form-field" style="justify-content:center;"><label><input type="checkbox" id="mc-tf-large" ${draft.toolFiles.allowLarge ? "checked" : ""} /> 允许关闭平台侧体积预拦截（用于暴露 Agent 大附件超时故障）</label></div>
            </div>
          </div>
        ` : ""}

        ${has("state_side_effect") ? `
          <div class="fieldset-box">
            <div class="fieldset-title">状态与副作用要素（车载／外部写入必配）</div>
            <div class="form-grid">
              <div class="form-field"><label for="mc-st-init">初始状态（initial_state）</label><input type="text" id="mc-st-init" value="${esc(draft.stateEffect.initState)}" /></div>
              <div class="form-field"><label for="mc-st-obs">独立终态观测（state_observation）</label><input type="text" id="mc-st-obs" value="${esc(draft.stateEffect.obs)}" /></div>
              <div class="form-field"><label for="mc-st-forb">禁止结果（forbidden_effects）</label><input type="text" id="mc-st-forb" value="${esc(draft.stateEffect.forbidden)}" /></div>
              <div class="form-field"><label for="mc-st-clean">环境恢复与清理方案（cleanup）</label><input type="text" id="mc-st-clean" value="${esc(draft.stateEffect.cleanup)}" /></div>
            </div>
          </div>
        ` : ""}

        ${has("auto_code") ? `
          <div class="fieldset-box">
            <div class="fieldset-title">确定性自动化入口（免重复抄写步骤）</div>
            <div class="form-grid">
              <div class="form-field"><label for="mc-ac-prog">程序固定版本</label><input type="text" id="mc-ac-prog" value="${esc(draft.autoCode.prog)}" /></div>
              <div class="form-field"><label for="mc-ac-sel">测试入口（selector）</label><input type="text" id="mc-ac-sel" value="${esc(draft.autoCode.selector)}" placeholder="tests/test_case.py::test_fn" /></div>
            </div>
          </div>
        ` : ""}

        <div class="modal-footer">
          <button class="btn btn-secondary" id="m-cancel">取消</button>
          <button class="btn btn-primary" id="m-save">保存到「${esc(cs.name)}」草稿</button>
        </div>
      `);

      function syncFromDom() {
        draft.code = document.getElementById("mc-code").value;
        draft.title = document.getElementById("mc-title").value;
        draft.precond = document.getElementById("mc-pre").value;
        draft.steps = document.getElementById("mc-steps").value;
        draft.expected = document.getElementById("mc-exp").value;
        if (document.getElementById("mc-mt-trig")) {
          draft.multiTurn.trigger = document.getElementById("mc-mt-trig").value;
          draft.multiTurn.stop = document.getElementById("mc-mt-stop").value;
        }
        if (document.getElementById("mc-tf-in")) {
          draft.toolFiles.inputs = document.getElementById("mc-tf-in").value;
          draft.toolFiles.outFmt = document.getElementById("mc-tf-out").value;
          draft.toolFiles.refs = document.getElementById("mc-tf-ref").value;
          draft.toolFiles.allowLarge = document.getElementById("mc-tf-large").checked;
        }
        if (document.getElementById("mc-st-init")) {
          draft.stateEffect.initState = document.getElementById("mc-st-init").value;
          draft.stateEffect.obs = document.getElementById("mc-st-obs").value;
          draft.stateEffect.forbidden = document.getElementById("mc-st-forb").value;
          draft.stateEffect.cleanup = document.getElementById("mc-st-clean").value;
        }
        if (document.getElementById("mc-ac-prog")) {
          draft.autoCode.prog = document.getElementById("mc-ac-prog").value;
          draft.autoCode.selector = document.getElementById("mc-ac-sel").value;
        }
      }

      document.getElementById("m-close").onclick = closeModal;
      document.getElementById("m-cancel").onclick = closeModal;
      document.querySelectorAll("[data-el-chip]").forEach((btn) => {
        btn.onclick = () => {
          syncFromDom();
          const k = btn.dataset.elChip;
          if (k === "basic") return;
          if (draft.elements.has(k)) draft.elements.delete(k);
          else draft.elements.add(k);
          draw();
        };
      });
      document.getElementById("m-save").onclick = () => {
        syncFromDom();
        if (!draft.title.trim() || !draft.expected.trim()) {
          toast("请补全用例标题和预期结果（已保留全部已填输入）。");
          return;
        }
        cs.members.push({
          code: draft.code.trim() || `CASE-${Date.now().toString().slice(-4)}`,
          title: draft.title.trim(),
          elements: Array.from(draft.elements),
          execMode: draft.elements.has("auto_code") && draft.autoCode.selector.trim() ? "已关联·待试跑" : "人工执行",
          automationRef: draft.elements.has("auto_code") && draft.autoCode.selector.trim() ? `${draft.autoCode.prog} :: ${draft.autoCode.selector}` : "",
          expected: draft.expected.trim(),
          toolFiles: draft.elements.has("tool_file") ? { ...draft.toolFiles } : null,
          stateEffect: draft.elements.has("state_side_effect") ? { ...draft.stateEffect } : null,
          aiOrigin: null,
          aiConfirmed: true,
        });
        onCaseSetMembersMutated(cs, "手工新增用例 " + (draft.code.trim() || "新用例"));
        closeModal(); render();
        toast(`已保存到「${cs.name}」草稿（新指纹 ${cs.hash}，已有双签已清零）。可继续新建、关联自动化或提交双人确认发布。`);
      };
    }
    draw();
  }

  // Dual Sign-off Modal WITH A6 AI Draft Gate Checklist + Content Digest Verification (AU04 & AU15)
  function openCaseSetConfirmModal(csId, selectedQaTodoId = null) {
    const cs = getCaseSet(csId);
    if (!cs) return;
    const role = getRoleObj();
    const canTech = role.id === "eval_owner" || role.id === "sys_tech";
    const canBiz = role.id === "biz_owner";
    const aiItems = cs.members.filter((m) => m.aiOrigin);
    const hasUnconfirmedAi = aiItems.some((m) => !m.aiConfirmed);
    const currFullDigest = computeCaseSetFullDigest(cs);
    if (cs.status !== "已发布") {
      cs.fullDigest = currFullDigest;
      cs.hash = computeCaseSetHash(cs);
    }
    const techValid = Boolean(cs.techConfirmedBy && (!cs.techConfirmedDigest || cs.techConfirmedDigest === currFullDigest));
    const bizValid = Boolean(cs.bizConfirmedBy && (!cs.bizConfirmedDigest || cs.bizConfirmedDigest === currFullDigest));
    const distinctSigners = Boolean(cs.techConfirmedBy && cs.bizConfirmedBy && cs.techConfirmedBy !== cs.bizConfirmedBy);
    const flaggedCurrent = Boolean(cs.qaSpotFlaggedDigest && cs.qaSpotFlaggedDigest === currFullDigest);
    const canPublish = role.id === "eval_owner" && techValid && bizValid && distinctSigners && !flaggedCurrent && cs.members.length > 0 && !hasUnconfirmedAi && !state.demoFlags.qualExpired && !state.demoFlags.versionChanged;

    const allCsQaSpots = (state.qaSpotCheckTodos || []).filter((q) => q.csId === cs.id);
    const selectedQaSpot = selectedQaTodoId
      ? (allCsQaSpots.find((q) => q.id === selectedQaTodoId) || null)
      : (allCsQaSpots.find((q) => !q.done && q.fullDigest === currFullDigest) || allCsQaSpots.find((q) => !q.done) || null);
    const activePendingQaSpot = selectedQaSpot && !selectedQaSpot.done ? selectedQaSpot : null;
    const isSelectedSpotExpired = Boolean(activePendingQaSpot && activePendingQaSpot.fullDigest && activePendingQaSpot.fullDigest !== currFullDigest);
    const otherPendingQaSpots = allCsQaSpots.filter((q) => !q.done && (!activePendingQaSpot || q.id !== activePendingQaSpot.id));
    const shownDoneQaSpot = selectedQaSpot && selectedQaSpot.done ? selectedQaSpot : (!activePendingQaSpot ? (allCsQaSpots.find((q) => q.done && q.fullDigest === currFullDigest) || allCsQaSpots.find((q) => q.done) || null) : null);

    openModal(`
      <div class="modal-header">
        <h3>双人确认与发布 · ${esc(cs.name)} ${esc(cs.version)}</h3>
        <button class="icon-btn" id="m-close">✕</button>
      </div>
      <div class="alert alert-info">
        <div>当前用例集版本指纹：<span class="mono">${esc(cs.hash)}</span> ｜ 当前成员数：${cs.members.length} 条 ｜ 按当前登录身份与内容摘要留痕，成员变更将重算指纹并清空已有双签。</div>
      </div>

      ${activePendingQaSpot ? `
        <div class="alert ${isSelectedSpotExpired ? "alert-danger" : "alert-warning"}" id="m-cs-qa-spot-box" data-qa-todo-id="${esc(activePendingQaSpot.id)}" data-qa-todo-hash="${esc(activePendingQaSpot.hash)}">
          <div>
            <strong>利益关联质审抽检待办 [${esc(activePendingQaSpot.id)}]（绑定指纹 <span class="mono">${esc(activePendingQaSpot.hash)}</span> · 披露时 ${activePendingQaSpot.memberCount ?? "—"} 条成员）：</strong>
            ${isSelectedSpotExpired
              ? `<div style="margin-top:4px;"><strong>该待办对应的历史内容版本已失效：</strong>披露时为指纹 <span class="mono">${esc(activePendingQaSpot.hash)}</span>（${activePendingQaSpot.memberCount ?? "—"} 条成员），当前用例集已更新为指纹 <span class="mono">${esc(cs.hash)}</span>（${cs.members.length} 条成员）。禁止用当前版本替代核查，下方仅展示原披露快照并仅更新本条历史待办，不会影响新版本待办或新版本发布。</div>`
              : `<div style="margin-top:4px;">被测方（${esc(activePendingQaSpot.disclosedBy)}）披露关联确认。打开弹窗不会自动办结，请由质量审核人（周经理）显式登记结论。说明：普通用例集双签不以抽检作为前置第三签；若标记当前版本异常退回，则清空原披露确认并交由评测负责人（林工）独立复核重签。</div>`}
            ${Array.isArray(activePendingQaSpot.membersSnapshot) && activePendingQaSpot.membersSnapshot.length ? `
              <div class="muted" style="margin-top:6px;font-size:12px;">
                <strong>本待办绑定快照成员（${activePendingQaSpot.membersSnapshot.length} 条）：</strong>
                ${activePendingQaSpot.membersSnapshot.map((m) => `<span class="mono">${esc(m.code)}</span> ${esc(m.title)}`).join("；")}
              </div>
            ` : ""}
            <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
              ${role.id === "qa_auditor" ? `
                <button class="btn btn-primary btn-sm" id="m-cs-qa-spot-pass">${isSelectedSpotExpired ? "确认旧版本已失效并归档（仅办结本条）" : "登记质审抽检结论：抽检通过（合规）"}</button>
                <button class="btn btn-danger-outline btn-sm" id="m-cs-qa-spot-flag">${isSelectedSpotExpired ? "标记该历史版本异常留痕（仅办结本条）" : "登记质审抽检结论：标记异常退回复核"}</button>
              ` : `<span class="muted">切换「周经理·质量审核人」可登记质审抽检结论</span>`}
            </div>
            ${otherPendingQaSpots.length ? `
              <div style="margin-top:8px;font-size:12px;">
                同用例集另有 ${otherPendingQaSpots.length} 条待办（版本独立，互不串写）：
                ${otherPendingQaSpots.map((oq) => `<button class="text-btn" data-switch-qa-todo="${esc(oq.id)}">查看 [${esc(oq.id)}] 指纹 ${esc(oq.hash)}（${oq.memberCount ?? "—"} 条）</button>`).join(" ")}
              </div>
            ` : ""}
          </div>
        </div>
      ` : (shownDoneQaSpot && shownDoneQaSpot.conclusion ? `<div class="alert alert-success"><div><strong>质审抽检记录 [${esc(shownDoneQaSpot.id)}]：</strong>周经理已登记「${esc(shownDoneQaSpot.conclusion)}」（绑定指纹 <span class="mono">${esc(shownDoneQaSpot.hash)}</span> · ${shownDoneQaSpot.memberCount ?? "—"} 条）。</div></div>` : "")}

      ${flaggedCurrent ? `
        <div class="alert alert-danger" id="m-cs-qa-flagged-block" data-error-code="QA_SPOT_FLAGGED">
          <div><strong>${cs.status === "已发布" ? "抽检异常已暂停新引用（待林工独立复核）：" : "抽检异常退回待复核："}</strong>周经理已对当前内容版本（指纹 <span class="mono">${esc(cs.hash)}</span>）标记异常并退回复核，原被测方披露确认已作废。${cs.status === "已发布" ? "历史已冻结任务保持只读追溯，但在评测负责人（林工）独立复核确认恢复前，禁止新任务引用，且已有未冻结草稿无法冻结。" : "请由评测负责人（林工）独立复核成员内容并重新完成技术确认后，方可正式发布。"}</div>
        </div>
      ` : ""}

      ${aiItems.length ? `
        <div class="ai-card">
          <div class="ai-card-header">
            <span class="ai-badge">✦ 发布前 AI 起草核对清单（A6 强制门禁）</span>
            ${hasUnconfirmedAi ? badgeHtml("存在未确认项 · 禁止发布", "danger") : badgeHtml("全部 AI 起草项已人工确认", "success")}
          </div>
          ${aiItems.map((m) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-top:1px solid var(--ai-border);font-size:12.5px;">
              <span><span class="mono">${esc(m.code)}</span> ${esc(m.title)}</span>
              ${m.aiConfirmed ? badgeHtml("已确认", "success") : `<button class="btn btn-ai btn-sm" data-modal-confirm-ai="${esc(m.code)}">人工核对并确认</button>`}
            </div>
          `).join("")}
        </div>
      ` : ""}

      <div class="switch-row" style="margin-bottom:8px;">
        <div><label>1. 技术与结构核对（评测负责人；普通集按已批准 DEC-104-07 方案 A 允许被测方显式披露后参与并自动推质审抽检，高安全红线专项完全回避）</label><div class="muted">${techValid ? "已由 " + esc(cs.techConfirmedBy) + " 确认（绑定指纹 " + esc(cs.hash) + (cs.conflictDisclosed ? " · 已披露关联并自动推送周经理质审抽检" : "") + "）" : (flaggedCurrent ? "原披露确认已被质审退回，须由评测负责人（林工）独立复核并重新确认" : "待林工本人确认（成员变更后须重签）")}</div></div>
        ${techValid ? badgeHtml("已确认", "success") : (canTech ? (flaggedCurrent && role.id === "sys_tech" ? badgeHtml("已被质审退回，须林工独立复核", "danger") : `<button class="btn btn-primary btn-sm" id="m-cs-tech">${role.id === "sys_tech" ? "披露利益关联并确认（自动推质审抽检）" : "以 " + esc(role.name) + " 身份确认"}</button>`) : badgeHtml("仅评测负责人可操作", "neutral"))}
      </div>
      <div class="switch-row" style="margin-bottom:8px;">
        <div><label>2. 业务范围与标准核对（业务负责人）</label><div class="muted">${bizValid ? "已由 " + esc(cs.bizConfirmedBy) + " 确认（绑定指纹 " + esc(cs.hash) + "）" : "待赵经理本人确认（成员变更后须重签）"}</div></div>
        ${bizValid ? badgeHtml("已确认", "success") : (canBiz ? `<button class="btn btn-primary btn-sm" id="m-cs-biz">以 ${esc(role.name)} 身份确认</button>` : badgeHtml("待赵经理本人确认", "warning"))}
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="m-cancel">关闭</button>
        ${cs.status === "已发布"
          ? `<span class="muted" style="margin-right:auto;">${flaggedCurrent ? "林工完成上方独立复核确认后，本版本自动恢复可引用状态" : "本版本已发布并处于有效可引用状态"}</span>`
          : `${role.id !== "eval_owner" ? `<span class="muted" style="margin-right:auto;">仅评测负责人（林工）可执行最终发布</span>` : ""}<button class="btn btn-primary" id="m-cs-publish" ${!canPublish ? "disabled" : ""}>正式发布用例集版本</button>`}
      </div>
    `);

    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.querySelectorAll("[data-switch-qa-todo]").forEach((b) => {
      b.onclick = () => openCaseSetConfirmModal(csId, b.dataset.switchQaTodo);
    });
    document.querySelectorAll("[data-modal-confirm-ai]").forEach((b) => {
      b.onclick = () => {
        const mem = cs.members.find((x) => x.code === b.dataset.modalConfirmAi);
        if (mem) mem.aiConfirmed = true;
        render(); openCaseSetConfirmModal(csId, selectedQaTodoId);
      };
    });
    const btnQaPass = document.getElementById("m-cs-qa-spot-pass");
    if (btnQaPass) btnQaPass.onclick = () => {
      if (getRoleObj().id !== "qa_auditor" || !activePendingQaSpot) return;
      activePendingQaSpot.done = true;
      activePendingQaSpot.conclusion = isSelectedSpotExpired ? "历史版本已失效·归档办结" : "抽检通过（合规）";
      audit(`周经理完成用例集 ${cs.id} 抽检待办 ${activePendingQaSpot.id}（指纹 ${activePendingQaSpot.hash}）`, activePendingQaSpot.conclusion);
      render(); openCaseSetConfirmModal(csId, activePendingQaSpot.id);
      toast(`已办结抽检待办 ${activePendingQaSpot.id}（指纹 ${activePendingQaSpot.hash}）：${activePendingQaSpot.conclusion}。`);
    };
    const btnQaFlag = document.getElementById("m-cs-qa-spot-flag");
    if (btnQaFlag) btnQaFlag.onclick = () => {
      if (getRoleObj().id !== "qa_auditor" || !activePendingQaSpot) return;
      activePendingQaSpot.done = true;
      if (isSelectedSpotExpired) {
        activePendingQaSpot.conclusion = "历史版本已失效·标记异常留痕";
        audit(`周经理标记历史抽检待办 ${activePendingQaSpot.id}（${cs.id} · 指纹 ${activePendingQaSpot.hash}）异常留痕`, "历史版本已失效，不影响当前版本");
        render(); openCaseSetConfirmModal(csId, activePendingQaSpot.id);
        toast(`已仅对历史版本待办 ${activePendingQaSpot.id}（指纹 ${activePendingQaSpot.hash}）登记异常留痕，未影响新版本！`);
      } else {
        activePendingQaSpot.conclusion = "标记异常退回复核";
        cs.qaSpotFlaggedDigest = currFullDigest;
        cs.qaSpotFlaggedTodoId = activePendingQaSpot.id;
        cs.qaSpotFlaggedHash = activePendingQaSpot.hash;
        cs.techConfirmedBy = null;
        cs.techConfirmedDigest = null;
        cs.conflictDisclosed = false;
        const wasPub = cs.status === "已发布";
        audit(
          `周经理抽检用例集 ${cs.id} 待办 ${activePendingQaSpot.id}（指纹 ${activePendingQaSpot.hash}）标记异常退回`,
          wasPub
            ? "已发布版本暂停新引用并阻断未冻结任务沿用，历史冻结保留只读，已推送林工独立复核整改待办"
            : "已清空原被测方披露确认，交由林工独立复核重签"
        );
        render(); openCaseSetConfirmModal(csId, activePendingQaSpot.id);
        toast(wasPub
          ? `已对已发布版本（指纹 ${activePendingQaSpot.hash}）标记异常并暂停新引用，未冻结草稿已阻断冻结，已推送整改待办给评测负责人（林工）！`
          : `已对当前版本（指纹 ${activePendingQaSpot.hash}）登记异常退回，原披露确认已清空，已通知评测负责人林工独立复核！`);
      }
    };
    const bt = document.getElementById("m-cs-tech");
    if (bt) bt.onclick = () => {
      if (flaggedCurrent && role.id === "sys_tech") {
        return toast("当前版本已被质审抽检退回，请由评测负责人（林工）独立复核并确认，被测方不可重复代签。");
      }
      const wasFlagged = flaggedCurrent;
      cs.techConfirmedBy = role.name;
      cs.techConfirmedDigest = computeCaseSetFullDigest(cs);
      if (role.id === "eval_owner" && cs.qaSpotFlaggedDigest === cs.techConfirmedDigest) {
        cs.qaSpotFlaggedDigest = null;
        cs.qaSpotFlaggedTodoId = null;
        cs.qaSpotFlaggedHash = null;
        audit(`评测负责人 ${role.name} 完成用例集 ${cs.id}（指纹 ${cs.hash}）抽检异常独立复核确认`, cs.status === "已发布" ? "恢复已发布版本有效引用" : "解除草稿异常退回，允许双签发布");
      }
      if (role.id === "sys_tech") {
        cs.conflictDisclosed = true;
        state.qaSpotCheckTodos ||= [];
        const fullDigest = computeCaseSetFullDigest(cs);
        if (!state.qaSpotCheckTodos.some((q) => q.csId === cs.id && q.fullDigest === fullDigest && !q.done)) {
          const todoId = `QASC-${String(state.nextQaSpotSeq++).padStart(3, "0")}`;
          state.qaSpotCheckTodos.unshift({
            id: todoId,
            csId: cs.id,
            csName: cs.name,
            csVersion: cs.version,
            hash: cs.hash,
            fullDigest,
            memberCount: cs.members.length,
            membersSnapshot: structuredClone(cs.members),
            disclosedBy: role.name,
            done: false,
            conclusion: null,
          });
        }
        audit(`被测方 ${role.name} 披露利益关联确认用例集 ${cs.id}（指纹 ${cs.hash}）`, "已按已批准 DEC-104-07 方案 A（主稿 §2.2）自动推送周经理质审抽检待办");
      }
      render(); openCaseSetConfirmModal(csId, selectedQaTodoId);
      if (wasFlagged && role.id === "eval_owner" && cs.status === "已发布") {
        toast(`已完成独立复核确认，用例集「${cs.name} ${cs.version}」已恢复有效引用！`);
      }
    };
    const bb = document.getElementById("m-cs-biz");
    if (bb) bb.onclick = () => {
      cs.bizConfirmedBy = role.name;
      cs.bizConfirmedDigest = computeCaseSetFullDigest(cs);
      render(); openCaseSetConfirmModal(csId, selectedQaTodoId);
    };
    const btnCsPub = document.getElementById("m-cs-publish");
    if (btnCsPub) btnCsPub.onclick = () => {
      if (getRoleObj().id !== "eval_owner") {
        audit(`越权发布用例集 ${cs.id}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("您当前没有发布权限，请由评测负责人（林工）在双人确认齐备后正式发布用例集。");
      }
      const liveDigest = computeCaseSetFullDigest(cs);
      if (cs.qaSpotFlaggedDigest && cs.qaSpotFlaggedDigest === liveDigest) {
        audit(`阻断质审抽检异常退回用例集 ${cs.id} 直接发布`, "QA_SPOT_FLAGGED / 409 拦截");
        return toast("当前版本已被质量审核人标记异常退回，请先独立复核并重新确认后再发布。");
      }
      if (!cs.techConfirmedBy || !cs.bizConfirmedBy || cs.techConfirmedBy === cs.bizConfirmedBy ||
          (cs.techConfirmedDigest && cs.techConfirmedDigest !== liveDigest) ||
          (cs.bizConfirmedDigest && cs.bizConfirmedDigest !== liveDigest) ||
          hasUnconfirmedAi || !cs.members.length) {
        audit(`阻断用例集 ${cs.id} 摘要或双签不符发布`, "409 拦截");
        return toast("用例集内容已变动或确认尚未齐备，请先由两名不同负责人重新完成双人确认后再发布。");
      }
      cs.status = "已发布";
      cs.fullDigest = liveDigest;
      cs.hash = computeCaseSetHash(cs);
      audit(`正式发布用例集 ${cs.id} ${cs.version}（指纹 ${cs.hash}）`, "成功");
      closeModal(); render();
      toast(`用例集「${cs.name} ${cs.version}」已正式发布（指纹 ${cs.hash}，保留 AI 起草来源追溯）！`);
    };
  }

  // FIX GAP 2: New Independent Human Eval Batch + Blind Scoring / Independent Arbitration Modals
  function openNewHumanBatchModal() {
    openModal(`
      <div class="modal-header"><h3>新建独立人工评测批次（无需自动评分作业）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-info"><div>独立人工批次不自动绑定任何正式/专项评测任务，也不会替代专项任务冻结时派生的专属双盲批次。</div></div>
      <div class="form-grid">
        <div class="form-field"><label for="hb-title">批次名称</label><input type="text" id="hb-title" placeholder="例如：知行对标报告独立双盲人工评审" /></div>
        <div class="form-field">
          <label for="hb-mode">评测协议档位</label>
          <select id="hb-mode">
            <option value="正式双盲＋独立仲裁＋质审锁定">正式双盲＋独立仲裁＋质审锁定</option>
            <option value="探索单人快评（非正式）">探索单人快评（非正式）</option>
          </select>
        </div>
      </div>
      <div class="form-field">
        <label for="hb-source">材料来源（支持纯人工／已有记录，不强求来源运行）</label>
        <select id="hb-source">
          <option value="外部已有记录材料（无需来源运行）">外部已有记录材料（无需来源运行）</option>
          <option value="人工执行采集材料">人工执行采集材料</option>
        </select>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-save">创建独立人工批次</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = () => {
      const title = document.getElementById("hb-title").value.trim() || "独立人工盲评批次";
      const batchKey = nextHumanBatchKey();
      let seq = state.humanBatches.length + 1;
      let newId = `HB-2026-${String(seq).padStart(3, "0")}`;
      while (state.humanBatches.some((x) => x.id === newId)) {
        seq += 1;
        newId = `HB-2026-${String(seq).padStart(3, "0")}`;
      }
      state.humanBatches.unshift({
        batchKey,
        batchKind: "independent",
        isIndependent: true,
        id: newId,
        taskId: "独立人工批次（未绑定任务）",
        taskRevision: "—",
        caseCode: "MANUAL-IND-01",
        round: 1,
        historyRounds: [],
        title,
        mode: document.getElementById("hb-mode").value,
        sourceType: document.getElementById("hb-source").value,
        assignedRater1Id: "reviewer",
        assignedRater2Id: "reviewer2",
        sampleInput: "附件：对标策划原始素材包.rar｜要求：输出竞品智能化配置对比 Markdown 报告",
        sampleOutput: "已生成 Markdown 报告（含 4 维配置矩阵与 12 条来源标注）。",
        sampleEvidence: "外部回传摘要 e8a19c34 已校验；原文参照已独立封存供专家核对。",
        rater1Id: null, rater1Verdict: null, rater1: "待一评（指派：陈工）",
        rater2Id: null, rater2Verdict: null, rater2: "待二评（指派：李工）",
        arbiterId: null, arbiterName: null, arbiterVerdict: null, needArbitration: false,
        spotCheckStatus: "待抽检",
        state: "盲评中（待一评）", lockedBy: null,
      });
      closeModal(); render();
      toast(`已创建独立人工批次「${title}」（${newId}，未绑定正式或专项任务）。`);
    };
  }

  // V-03 FIX: Strict blind rater identity check + separate Rater 1 / Rater 2 / QA-only Arbitration + show evaluated material!
  function openHumanScoreModal(hbId, hbKey = null) {
    const hb = findHumanBatchByKeyOrId(hbKey, hbId);
    if (!hb) return;
    if (isBatchTaskRevoked(hb)) {
      audit(`阻断已撤权任务人评访问 ${hb.id}（${hb.taskId} · ${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
      render();
      return toast("关联任务的访问权限已被撤销，无法查看或提交人工评审。如需恢复，请联系平台管理员（张工）重新授权。");
    }
    const targetBatchKey = hb.batchKey || hb.id;
    const role = getRoleObj();
    const stage = !hb.rater1Id ? "rater1" : (!hb.rater2Id && !hb.mode.includes("探索")) ? "rater2" : (hb.needArbitration && !hb.arbiterName ? "arbitration" : "done");

    let allowed = false;
    let blockReason = "";
    let submitLabel = "提交盲评意见";
    if (stage === "rater1") {
      allowed = role.id === (hb.assignedRater1Id || "reviewer");
      submitLabel = "提交一评意见（盲评）";
      if (!allowed) blockReason = `当前阶段为一评盲评，仅已指派的一评评审员（${getRoleObj(hb.assignedRater1Id || "reviewer").name}）可提交；当前身份「${role.name}（${role.title}）」无法代评。`;
    } else if (stage === "rater2") {
      if (role.id === hb.rater1Id) {
        blockReason = `您（${role.name}）已完成本批次一评，按双盲独立要求不能再提交二评。请由指派的二评评审员（${getRoleObj(hb.assignedRater2Id || "reviewer2").name}）独立完成二评。`;
      } else if (role.id !== (hb.assignedRater2Id || "reviewer2")) {
        blockReason = `当前阶段为二评盲评，仅已指派的二评评审员（${getRoleObj(hb.assignedRater2Id || "reviewer2").name}）可提交，当前身份「${role.name}（${role.title}）」无法代评。`;
      } else {
        allowed = true;
        submitLabel = "提交二评意见（盲评隔离）";
      }
    } else if (stage === "arbitration") {
      if (role.id !== "qa_auditor") {
        blockReason = `一评与二评意见不一致，按平台规则仅质量审核人（周经理）可作出仲裁决定，当前身份「${role.name}（${role.title}）」无法仲裁。`;
      } else {
        allowed = true;
        submitLabel = "以周经理（质量审核人）身份提交分歧仲裁";
      }
    } else {
      blockReason = "当前批次盲评与仲裁已完成，无需重复提交（可由周经理在列表页执行最终锁定）。";
    }

    openModal(`
      <div class="modal-header"><h3>${stage === "arbitration" ? "分歧仲裁工作台（质审专属）" : "独立盲评工作台"} · ${esc(hb.id)} · ${esc(hb.taskId)}（${esc(hb.taskRevision || "r1")} · 第 ${hb.round || 1} 轮）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-info" style="margin-bottom:10px;">
        <div><strong>当前目标核对：</strong>批次 <span class="mono">${esc(hb.id)}</span> ｜ 归属任务 <span class="mono">${esc(hb.taskId)}</span>（修订 ${esc(hb.taskRevision || "r1")}）｜ 轮次：第 ${hb.round || 1} 轮 ｜ 名称：${esc(hb.title)}</div>
      </div>
      <div class="fieldset-box">
        <div class="fieldset-title">被评材料与客观证据（只读 · ${stage === "arbitration" ? "已展示匿名双评分歧" : "盲评期间严格隐藏他人意见与 AI 结论"}）</div>
        <div style="font-size:13px;margin-bottom:6px;"><strong>输入材料：</strong>${esc(hb.sampleInput || "见关联任务原始输入")}</div>
        <div style="font-size:13px;margin-bottom:6px;"><strong>被测产物／输出：</strong>${esc(hb.sampleOutput || "见关联任务模型输出")}</div>
        <div class="muted" style="font-size:12.5px;"><strong>核验依据：</strong>${esc(hb.sampleEvidence || "见原始证据附件")}</div>
        ${stage === "arbitration" ? `
          <div class="alert alert-warning" style="margin:8px 0 0;">
            <div><strong>双评分歧摘要（匿名）：</strong>一评判定「${esc(hb.rater1Verdict)}」 vs 二评判定「${esc(hb.rater2Verdict)}」，须由质量审核人独立仲裁。</div>
          </div>
        ` : `<div class="muted" style="margin-top:6px;">盲评隔离状态：<strong>他人评分意见已隐藏</strong></div>`}
      </div>
      <div class="form-field"><label>当前登录身份</label><input type="text" value="${esc(role.name)} · ${esc(role.title)}" disabled /></div>
      <div class="form-field">
        <label for="hs-verdict">${stage === "arbitration" ? "最终仲裁判定" : "盲评单项判定"}</label>
        <select id="hs-verdict" ${!allowed ? "disabled" : ""}>
          <option value="通过">通过</option>
          <option value="不通过（存在事实冲突）">不通过（存在事实冲突）</option>
        </select>
      </div>
      <div class="form-field"><label for="hs-reason">判定理由与依据页段（必填）</label><input type="text" id="hs-reason" value="已核对输入附件、输出产物与原始证据页段" ${!allowed ? "disabled" : ""} /></div>
      ${!allowed ? `<div class="alert alert-danger" data-error-code="${stage === "rater2" && role.id === hb.rater1Id ? "REVIEW_NOT_INDEPENDENT" : "PERMISSION_DENIED"}"><div><strong>${esc(blockReason)}</strong></div></div>` : ""}
      <div class="modal-footer">
        <button class="btn btn-secondary" id="m-cancel">关闭</button>
        <button class="btn btn-primary" id="m-hs-submit" ${!allowed ? "disabled" : ""}>${esc(submitLabel)}</button>
      </div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-hs-submit").onclick = () => {
      if (!allowed) return;
      const targetHb = findHumanBatchByKeyOrId(targetBatchKey, hb.id);
      if (!targetHb || targetHb !== hb) return toast("当前选中的评审批次状态已变化，请关闭弹窗后重新打开核对。");
      if (isBatchTaskRevoked(targetHb)) {
        audit(`阻断已撤权任务人评提交 ${targetHb.id}（${targetHb.taskId} · ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        closeModal(); render();
        return toast("关联任务的访问权限已被撤销，评审结果未保存。如需恢复，请联系平台管理员（张工）重新授权。");
      }
      const v = document.getElementById("hs-verdict").value;
      if (stage === "rater1") {
        targetHb.rater1Id = role.id; targetHb.rater1Verdict = v; targetHb.rater1 = `${role.name}（已提交：${v}）`;
        if ((targetHb.spotCheckStatus || "").includes("打回")) targetHb.spotCheckStatus = `第 ${targetHb.round || 1} 轮重评中（待抽检）`;
        targetHb.state = targetHb.mode.includes("探索") ? "待质审锁定" : "盲评中（待二评）";
        toast(`已记录 ${role.name} 对批次 ${targetHb.id}（${targetHb.taskId}）的第 ${targetHb.round || 1} 轮一评意见。`);
      } else if (stage === "rater2") {
        targetHb.rater2Id = role.id; targetHb.rater2Verdict = v; targetHb.rater2 = `${role.name}（已提交：${v}）`;
        if (targetHb.rater1Verdict === targetHb.rater2Verdict) {
          targetHb.needArbitration = false; targetHb.arbiterName = null; targetHb.arbiterVerdict = null;
          targetHb.state = "双评一致 · 待质审锁定";
          toast(`批次 ${targetHb.id}（${targetHb.taskId}）二评提交完成，与一评一致，已进入待周经理锁定。`);
        } else {
          targetHb.needArbitration = true; targetHb.arbiterName = null;
          targetHb.state = "两评分歧 · 待周经理仲裁";
          toast(`批次 ${targetHb.id} 一评（${targetHb.rater1Verdict}）与二评（${v}）意见不一致，已分流给周经理仲裁。`);
        }
      } else if (stage === "arbitration") {
        targetHb.arbiterId = role.id; targetHb.arbiterName = role.name; targetHb.arbiterVerdict = v;
        targetHb.state = "仲裁完成 · 待质审锁定";
        state.auditLogs.unshift({ time: "刚刚", actor: role.name, action: `完成人评批次 ${targetHb.id}（${targetHb.taskId}）分歧仲裁（${v}）`, outcome: "成功" });
        toast(`周经理已完成批次 ${targetHb.id}（${targetHb.taskId}）分歧仲裁（${v}），现可执行最终锁定。`);
      }
      closeModal(); render();
    };
  }

  // V-05 FIX: Let user choose same-domain non-published target case set (draft or pending); recycling recalculates digest & clears confirmations (AU04 + R12 §5.4.1)!
  function openRecycleModal(taskId, sampleTitle) {
    const srcTask = getTask(taskId);
    const srcCat = srcTask ? (getObject(srcTask.objectId)?.category || "office") : "office";
    const editableSets = state.caseSets.filter((c) => c.status !== "已发布" && c.category === srcCat);
    openModal(`
      <div class="modal-header"><h3>回收失败样本到用例集（自选目标集 · 去重防重复写入）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-field"><label>失败来源</label><input type="text" value="${esc(taskId)} · ${esc(sampleTitle)}" disabled /></div>
      <div class="form-field">
        <label for="rc-target">选择目标用例集（支持草稿集、待确认集或自动新建）</label>
        <select id="rc-target">
          ${editableSets.map((c) => `<option value="${c.id}">${esc(c.name)} ${esc(c.version)}｜状态：${esc(c.status)}${c.techConfirmedBy || c.bizConfirmedBy ? "（含已有确认）" : ""}（当前 ${c.members.length} 条）</option>`).join("")}
          <option value="__NEW__">+ 新建草稿用例集「回归回收用例集 v1.0」</option>
        </select>
      </div>
      <div id="rc-warn-box"></div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-rc-save">确认回收（同源去重）</button></div>
    `);
    const sel = document.getElementById("rc-target");
    const warnBox = document.getElementById("rc-warn-box");
    function updateWarn() {
      const c = sel.value === "__NEW__" ? null : getCaseSet(sel.value);
      if (c && (c.status !== "草稿" || c.techConfirmedBy || c.bizConfirmedBy)) {
        warnBox.innerHTML = `<div class="alert alert-warning"><div><strong>确认失效提示（R12 §5.4.1）：</strong>所选目标集「${esc(c.name)}」当前处于「${esc(c.status)}」并含已有确认；回收新成员后将自动退回「草稿」状态并清除全部已有确认，须重新双人确认后方可发布。</div></div>`;
      } else {
        warnBox.innerHTML = "";
      }
    }
    sel.onchange = updateWarn;
    updateWarn();

    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-rc-save").onclick = () => {
      const targetId = sel.value;
      let cs = targetId === "__NEW__" ? null : getCaseSet(targetId);
      if (!cs) {
        cs = {
          id: "CS-RECYCLE-REG",
          name: "回归回收用例集",
          version: "v1.0-draft",
          category: "office",
          status: "草稿",
          govTag: "回归集",
          classification: "机密",
          containsPii: false,
          hash: computeConfigHash({ id: "CS-RECYCLE-REG" }),
          techConfirmedBy: null,
          bizConfirmedBy: null,
          conflictDisclosed: false,
          recycledKeys: [],
          members: [],
        };
        state.caseSets.unshift(cs);
      }
      const dedupKey = `${taskId}::${sampleTitle}`;
      if (cs.recycledKeys.includes(dedupKey)) {
        closeModal();
        toast(`去重拦截：该失败样本已回收到「${cs.name}」，本次新增 0 条（不重复写入）。`);
        return;
      }
      const hadConfirm = cs.status !== "草稿" || !!cs.techConfirmedBy || !!cs.bizConfirmedBy;
      cs.recycledKeys.push(dedupKey);
      cs.members.push({
        code: `REC-${String(cs.members.length + 1).padStart(3, "0")}`,
        title: `【回归回收】${sampleTitle}`,
        elements: ["basic"],
        execMode: "人工执行",
        automationRef: "",
        expected: "修复原失败问题并验证无回归",
        aiOrigin: null,
        aiConfirmed: true,
      });
      onCaseSetMembersMutated(cs, `失败样本回收 ${taskId}`);
      closeModal(); render();
      toast(hadConfirm
        ? `已回收至「${cs.name}」（新增 1 条，新指纹 ${cs.hash}）；按 R12 §5.4.1 已将该集退回草稿并清除已有确认！`
        : `已回收至「${cs.name}」（新增 1 条，新指纹 ${cs.hash}，重导同一失败将自动去重）。`);
    };
  }

  // P02 Refined: 5 Auto Access Modes + Manual + Existing Records Verification + Failure Recovery + Direct Task Launch
  function openObjectVerifyModal(objId) {
    const obj = getObject(objId);
    const PROTO_META = {
      "API": { label: "内网 API 端点 URL（须含 .baic.local 或 10. 网段）", extraLabel: "鉴权/流式/取消声明", defaultVal: "https://intranet-agent.baic.local/v2/chat", defaultExtra: "Bearer 短期注入 · 支持 SSE 与取消" },
      "网页": { label: "受控浏览器入口 URL（仅内网白名单）", extraLabel: "登录态与关键 DOM 选择器", defaultVal: "https://intranet-web.baic.local/zhixing", defaultExtra: "SSO 受控态 · #chat-input / .download-btn" },
      "容器": { label: "内网容器镜像与固定摘要（须含 sha256:）", extraLabel: "网络隔离与复位策略", defaultVal: "registry.baic.local/cockpit/agent@sha256:88a1c3f90b", defaultExtra: "无公网路由 · 用例级复位钩子已注册" },
      "可执行程序包": { label: "受控程序包制品地址（内网制品库）", extraLabel: "目标架构与进程清理钩子", defaultVal: "https://artifacts.baic.local/npu/baic-7b-arm64.tar", defaultExtra: "arm64/8295 · post-run-cleanup.sh" },
      "SDK": { label: "内网 SDK 仓库地址", extraLabel: "运行时与会话异常转换版本", defaultVal: "https://pypi.baic.local/simple/baic-eval-sdk@2.1.4", defaultExtra: "Python 3.11 / C++17 · 异常映射 v1.2" },
      "人工执行入口": { label: "人工操作入口说明（免自动调用端点）", extraLabel: "人工取证模板编号（必填）", defaultVal: "内网业务工作台人工操作（免自动调用端点）", defaultExtra: "TPL-EVID-MANUAL-v1（含截图/页码/录屏清单）" },
      "仅接收已有记录": { label: "外部来源系统标识（免调用入口）", extraLabel: "op011 解析与映射版本（必填）", defaultVal: "知行专项评测流水线 v3.2（来源白名单已验）", defaultExtra: "record-manifest/v2 · mapping@v1.0" },
    };
    const initProto = PROTO_META[obj.access] ? obj.access : "API";
    openModal(`
      <div class="modal-header"><h3>被测对象接入验证（F-01 / AC-03 · P02 细化）· ${esc(obj.name)}</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-grid">
        <div class="form-field">
          <label for="ov-proto">接入方式（5 类自动＋人工＋已有记录）</label>
          <select id="ov-proto">
            <option value="API" ${initProto === "API" ? "selected" : ""}>API 接入（鉴权 / 状态映射 / 流式 / 取消 / 幂等）</option>
            <option value="网页" ${initProto === "网页" ? "selected" : ""}>网页接入（受控浏览器 / 登录态 / DOM 变更检测）</option>
            <option value="容器" ${initProto === "容器" ? "selected" : ""}>容器接入（镜像 SHA256 摘要 / 网络隔离 / 复位 · B2）</option>
            <option value="可执行程序包" ${initProto === "可执行程序包" ? "selected" : ""}>可执行程序包（架构 / 入口 / 进程清理 · B3）</option>
            <option value="SDK" ${initProto === "SDK" ? "selected" : ""}>SDK 接入（运行时版本 / 会话异常转换 · B2/B3）</option>
            <option value="人工执行入口" ${initProto === "人工执行入口" ? "selected" : ""}>人工执行入口（操作地址 / 权限 / 取证模板 · 免自动端点）</option>
            <option value="仅接收已有记录" ${initProto === "仅接收已有记录" ? "selected" : ""}>仅接收已有记录（来源白名单 / op011 映射版本 · 免调用入口）</option>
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
        <button class="btn btn-primary" id="m-ov-start-task" style="display:none;">以此对象新建评测任务 →</button>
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
      if (failMsg) {
        obj.status = "接入验证失败（待修正）";
        const curV = (obj.versions || []).find((v) => v.ver === obj.swVersion);
        if (curV) {
          curV.verifiedModes = (curV.verifiedModes || []).filter((m) => m !== proto);
          curV.verified = curV.verifiedModes.length > 0;
          curV.accessOk = curV.verifiedModes.length ? `${curV.verifiedModes.join(" / ")} 已验（${proto} 验证失败）` : "接入验证失败（待修正）";
        }
        state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `对象 ${obj.id}（${obj.swVersion} · ${proto}）接入验证失败`, outcome: failCode === "EGRESS_BLOCKED" ? "已阻断（EGRESS_BLOCKED / 403）" : `验证未通过（${failCode} / 422）` });
        box.innerHTML = `<div class="alert alert-danger" data-error-code="${esc(failCode)}"><div><strong>接入验证未通过：</strong>${esc(failMsg)}</div></div>`;
        fixBtn.style.display = "inline-flex";
        startBtn.style.display = "none";
        render();
        return;
      }
      obj.status = "已就绪（接入已验）";
      const curV = (obj.versions || []).find((v) => v.ver === obj.swVersion);
      if (curV) {
        curV.verifiedModes = Array.from(new Set([...(curV.verifiedModes || []), proto]));
        curV.verified = true;
        curV.accessEvidence ||= [];
        curV.accessEvidence.unshift({ mode: proto, target: url, extra, env: "内网受控环境", verifiedAt: "刚刚" });
        curV.accessOk = `${curV.verifiedModes.join(" / ")} 已验`;
      }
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

  // P02 Refined: Object Multi-Version Registry & Retire Impact Modal (AU01 + AU06)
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

  // N-01 & N-05 FIX: New Suite Modal with Multi-Select CaseSets + R11 Cross-Object Block + Saves as DRAFT (NEVER fabricates bizApprovedBy!)
  function openNewSuiteModal() {
    const pubCaseSets = state.caseSets.filter((c) => c.status === "已发布");
    openModal(`
      <div class="modal-header"><h3>新建评测套件草稿（支持多选用例集 · 跨对象禁发）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-info"><div>按 FR-P01-06：新建套件仅生成草稿（未发布不可被任务选用），须经「套件试评 → 林工技术确认 → 赵经理本人业务签认」后方可正式发布。</div></div>
      <div class="form-grid">
        <div class="form-field"><label for="ns-name">套件名称</label><input type="text" id="ns-name" value="OfficeAgent 专项回归套件" /></div>
        <div class="form-field">
          <label for="ns-obj">适用被测对象（必选）</label>
          <select id="ns-obj">
            ${getVisibleObjects().map((o) => `<option value="${o.id}">${esc(o.name)}（${esc(o.category.toUpperCase())}）</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="ns-ds">引用已发布数据集</label>
          <select id="ns-ds">
            ${state.datasets.map((d) => `<option value="${d.id}" ${retired(d) ? "disabled" : ""}>${esc(d.name)}${availabilityLabel(d)}（适用：${esc(d.category.toUpperCase())}）</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="ns-rule">业务验收标准（待赵经理本人签认）</label>
          <input type="text" id="ns-rule" value="准确率严格 >70%，致命/严重缺陷=0，一般关闭率≥95%" />
        </div>
      </div>
      <div class="form-field">
        <label>引用已发布用例集（支持同对象多选，R12 §6.1.4）</label>
        <div style="display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface-subtle);">
          ${pubCaseSets.map((c, i) => `
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;">
              <input type="checkbox" data-ns-cs="${c.id}" ${retired(c) ? "disabled" : c === pubCaseSets.find(selectable) ? "checked" : ""} />
              <span><strong>${esc(c.name)} ${esc(c.version)}${availabilityLabel(c)}</strong>（适用：${esc(c.category.toUpperCase())} · ${c.members.length} 条）</span>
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
      const badCs = csIds.map((id) => getCaseSet(id)).find((c) => c && c.category !== obj.category);
      if (!selectable(ds) || csIds.some(id => !selectable(getCaseSet(id))) || !state.metrics.some(m => selectable(m) && m.category === obj.category)) {
        checkBox.textContent = "数据集、用例集或指标不可用，请选择可引用版本。";
        saveBtn.disabled = true;
      } else if (!csIds.length) {
        checkBox.innerHTML = `<div class="alert alert-warning"><div>请至少选择 1 个同对象已发布用例集。</div></div>`;
        saveBtn.disabled = true;
      } else if ((ds && ds.category !== obj.category) || badCs) {
        checkBox.innerHTML = `<div class="alert alert-danger" data-error-code="CROSS_OBJECT_MISMATCH"><div><strong>所选资产不属于同一对象域，无法发布：</strong>套件适用对象属于「${esc(obj.category.toUpperCase())}」，所选数据集（${esc(ds?.category.toUpperCase())}）或用例集（${esc(badCs?.name || "")}）与对象不匹配，请更换为同域资产后再保存。</div></div>`;
        saveBtn.disabled = true;
      } else {
        checkBox.innerHTML = `<div class="alert alert-success"><div><strong>依赖检查通过：</strong>已选 ${csIds.length} 个同对象已发布用例集，保存后将进入「待双人确认」草稿，须试评并经林工与赵经理本人双签后方可发布。</div></div>`;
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
      const obj = getObject(selObj.value);
      const csIds = getCheckedCsIds();
      const id = `ST-CUSTOM-${state.suites.length + 1}`;
      state.suites.unshift({
        id,
        name: document.getElementById("ns-name").value.trim() || "新建评测套件",
        version: "v1.0",
        category: obj.category,
        objectId: obj.id,
        datasetId: selDs.value,
        caseSetId: csIds[0],
        caseSetIds: csIds,
        metricIds: state.metrics.filter((m) => m.category === obj.category && selectable(m)).slice(0, 3).map((m) => m.id),
        acceptanceRule: document.getElementById("ns-rule").value.trim(),
        trialPassed: false,
        techConfirmedBy: null,
        bizConfirmedBy: null,
        bizApprovedBy: null,
        bizApprovedAt: null,
        status: "待双人确认",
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
      <div class="modal-header"><h3>套件试评与双人确认发布（FR-P01-06）· ${esc(s.name)}</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-info"><div>必须依次完成：① 套件预检试评；② 评测负责人（林工）技术确认；③ 业务负责人（赵经理）本人业务签认。<strong>严禁代签或自动填充业务签认。</strong></div></div>
      <div class="switch-row" style="margin-bottom:8px;">
        <div><label>1. 套件预检试评</label><div class="muted">${s.trialPassed ? "已通过试评校验" : "尚未运行试评（未试评禁止发布）"}</div></div>
        ${s.trialPassed ? badgeHtml("试评通过", "success") : `<button class="btn btn-secondary btn-sm" id="m-st-trial">运行套件试评</button>`}
      </div>
      <div class="switch-row" style="margin-bottom:8px;">
        <div><label>2. 技术与依赖确认（评测负责人）</label><div class="muted">${s.techConfirmedBy ? "已由 " + esc(s.techConfirmedBy) + " 本人确认" : "待林工本人确认"}</div></div>
        ${s.techConfirmedBy ? badgeHtml("林工已确认", "success") : (canTech ? `<button class="btn btn-primary btn-sm" id="m-st-tech">以林工身份确认</button>` : badgeHtml("仅林工可确认", "neutral"))}
      </div>
      <div class="switch-row" style="margin-bottom:8px;">
        <div><label>3. 业务验收标准签认（业务负责人）</label><div class="muted">${s.bizConfirmedBy ? "已由 " + esc(s.bizApprovedBy) + " 本人签认（" + esc(s.bizApprovedAt) + "）" : "待赵经理本人签认（林工不可代签）"}</div></div>
        ${s.bizConfirmedBy ? badgeHtml("赵经理已签认", "success") : (canBiz ? `<button class="btn btn-primary btn-sm" id="m-st-biz">以赵经理身份本人签认</button>` : badgeHtml("待赵经理本人签认", "warning"))}
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="m-cancel">关闭</button>
        <button class="btn btn-primary" id="m-st-pub" ${(!s.trialPassed || !s.techConfirmedBy || !s.bizConfirmedBy) ? "disabled" : ""}>正式发布套件（发布后可供任务复用）</button>
      </div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    const bt = document.getElementById("m-st-trial");
    if (bt) bt.onclick = () => { s.trialPassed = true; openSuiteConfirmModal(suiteId); toast("套件预检试评通过！"); };
    const btech = document.getElementById("m-st-tech");
    if (btech) btech.onclick = () => { s.techConfirmedBy = role.name; openSuiteConfirmModal(suiteId); toast("已记录林工技术确认！"); };
    const bbiz = document.getElementById("m-st-biz");
    if (bbiz) bbiz.onclick = () => {
      s.bizConfirmedBy = role.name; s.bizApprovedBy = role.name; s.bizApprovedAt = "2026-12-13（本人实时签认）";
      openSuiteConfirmModal(suiteId); toast("已记录赵经理本人业务签认！");
    };
    const bpub = document.getElementById("m-st-pub");
    if (bpub) bpub.onclick = () => {
      if (!canBind(s) || !s.trialPassed || !s.techConfirmedBy || !s.bizConfirmedBy) return;
      s.status = "已发布";
      state.auditLogs.unshift({ time: "刚刚", actor: role.name, action: `正式发布套件 ${s.id}（技术:${s.techConfirmedBy} / 业务:${s.bizApprovedBy}）`, outcome: "成功" });
      closeModal(); render(); toast(`套件「${s.name}」已正式发布，现可在新建任务中复用！`);
    };
  }

  // N-01 FIX: New Metric / Check Pack enters "待独立审核" (NOT auto-published!)
  function openNewMetricModal() {
    openModal(`
      <div class="modal-header"><h3>新建指标／检查包（须独立审核后发布 · FR-P01-04）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-grid">
        <div class="form-field"><label for="nm-name">指标名称</label><input type="text" id="nm-name" placeholder="例如：DOCX↔PDF 跨格式条款对齐准确率" /></div>
        <div class="form-field">
          <label for="nm-cat">适用领域</label>
          <select id="nm-cat"><option value="office">OFFICE（办公 Agent）</option><option value="rag">RAG（企业问答）</option><option value="car">CAR（车载座舱）</option></select>
        </div>
        <div class="form-field">
          <label for="nm-level">门槛级别</label>
          <select id="nm-level"><option value="必测门槛">必测门槛</option><option value="强制 BLOCK 红线">强制 BLOCK 红线</option></select>
        </div>
        <div class="form-field"><label for="nm-scorer">默认权威评分实现</label><input type="text" id="nm-scorer" value="内网大模型事实与引用裁判 v2.0（定位失败转人工）" /></div>
      </div>
      <div class="form-field"><label for="nm-desc">计算公式、分母与缺失处理说明</label><input type="text" id="nm-desc" value="分母=冻结有效样本数；跨格式定位失败标待核查并自动转人工，不猜测给分" /></div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-nm-save">保存并提交独立审核</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-nm-save").onclick = () => {
      const name = document.getElementById("nm-name").value.trim();
      if (!name) return toast("请输入指标名称");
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

  // N-01 FIX: New Scorer enters "待独立审核" (rule/check pack) or "草稿（待校准）" (LLM judge)
  function openNewScorerModal() {
    openModal(`
      <div class="modal-header"><h3>新建评分器（独立审核／正式校准门禁 · FR-P01-04）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-info"><div>说明：评分器只定义指标计算实现与输入/参考契约，<strong>通过阈值由门禁资产承载</strong>；确定性评分器新建后须经周经理独立审核发布，模型裁判须经 F-17 正式校准签发资格后方可用于正式评分。</div></div>
      <div class="form-grid">
        <div class="form-field"><label for="sc-name">评分器名称</label><input type="text" id="sc-name" placeholder="例如：Markdown 结构与链接检查包 v1.0" /></div>
        <div class="form-field">
          <label for="sc-type">实现类型</label>
          <select id="sc-type">
            <option value="确定性规则">确定性规则（须独立审核发布）</option>
            <option value="检查包">检查包（须独立审核发布）</option>
            <option value="模型裁判">模型裁判（须 200 题正式校准）</option>
          </select>
        </div>
        <div class="form-field"><label for="sc-impl">实现引用（implementation_ref）</label><input type="text" id="sc-impl" value="pkg://md-structure-checker-v1.0" /></div>
        <div class="form-field">
          <label for="sc-metric">绑定指标版本（metric_versions[]）</label>
          <select id="sc-metric">
            ${state.metrics.map((m) => `<option value="${m.id}">${esc(m.id)} · ${esc(m.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field"><label for="sc-in">必需评测输入字段</label><input type="text" id="sc-in" value="output_file_ref, question" /></div>
        <div class="form-field"><label for="sc-ref">必需独立参考字段（执行侧不可见）</label><input type="text" id="sc-ref" value="independent_reference.key_points" /></div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-sc-save">保存并提交独立审核／校准</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-sc-save").onclick = () => {
      const name = document.getElementById("sc-name").value.trim();
      if (!name) return toast("请输入评分器名称");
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
      toast(type === "模型裁判" ? `评分器「${name}」已保存草稿并加入 F-17 正式校准队列！` : `评分器「${name}」已保存为「待独立审核」，待周经理审核通过后发布！`);
    };
  }

  // N-01 FIX: New Executor / Adapter enters "待独立审核" (NOT auto-published; tasks CANNOT select it until approved!)
  function openNewExecutorModal() {
    openModal(`
      <div class="modal-header"><h3>新建执行器／适配器（自检后须独立审核发布 · FR-P01-04）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-grid">
        <div class="form-field"><label for="ex-name">执行器／适配器名称</label><input type="text" id="ex-name" placeholder="例如：知行 RAR→Markdown 受控执行器 v1.0" /></div>
        <div class="form-field">
          <label for="ex-type">接入方式</label>
          <select id="ex-type"><option value="API">API</option><option value="网页">网页</option><option value="容器">容器</option><option value="程序包">可执行程序包</option><option value="SDK">SDK</option></select>
        </div>
        <div class="form-field"><label for="ex-impl">实现地址（仅限内网白名单）</label><input type="text" id="ex-impl" value="https://intranet-eval.baic.local/adapters/zhixing-md-v1" /></div>
        <div class="form-field"><label for="ex-cancel">取消能力声明（不支持必须显式声明）</label><input type="text" id="ex-cancel" value="支持请求取消；外部生成任务不支持自动回滚（转 RECONCILING）" /></div>
        <div class="form-field"><label for="ex-in">输入 Schema（仅允许读取 inputs.*）</label><input type="text" id="ex-in" value="inputs.rar_file_ref, inputs.prompt" /></div>
        <div class="form-field"><label for="ex-out">输出 Schema（outputs.*）</label><input type="text" id="ex-out" value="outputs.markdown_ref, outputs.trace_ref" /></div>
      </div>
      <div id="ex-err-box"></div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-ex-save">完成自检并提交独立审核</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-ex-save").onclick = () => {
      const name = document.getElementById("ex-name").value.trim();
      const impl = document.getElementById("ex-impl").value.trim();
      const inSch = document.getElementById("ex-in").value.trim();
      const box = document.getElementById("ex-err-box");
      if (!name) return toast("请输入执行器名称");
      if (!impl.includes(".baic.local") && !impl.includes("10.")) {
        box.innerHTML = `<div class="alert alert-danger" data-error-code="EGRESS_BLOCKED"><div><strong>地址不符合内网访问规范：</strong>「${esc(impl)}」不在受控内网范围内，无法登记。请填写合规的内网服务地址。</div></div>`;
        return;
      }
      if (inSch.includes("outputs.") || inSch.includes("reference") || inSch.includes("gold")) {
        box.innerHTML = `<div class="alert alert-danger" data-error-code="SCHEMA_CONTRACT_VIOLATION"><div><strong>字段映射不合规，无法登记：</strong>不能将评测输出或独立参考答案映射为执行器输入，请仅选择输入类字段。</div></div>`;
        return;
      }
      state.executors.unshift({
        id: `EXE-NEW-${state.executors.length + 1}`,
        name, accessType: document.getElementById("ex-type").value, category: "office",
        implRef: impl, inputSchema: inSch, outputSchema: document.getElementById("ex-out").value.trim(),
        cancelSupport: document.getElementById("ex-cancel").value.trim(),
        sideEffect: "已声明外部写副作用边界", verified: true, status: "待独立审核",
        createdBy: getRoleObj().name,
      });
      closeModal(); render(); toast(`执行器「${name}」已完成契约与冒烟自检，进入「待独立审核」（审核前任务不可选用）！`);
    };
  }

  // N-05 FIX: P13 Revoke Confirmation Modal with Mandatory Reason & Audit Log
  function openRevokeModal(bindIdx) {
    const b = state.taskBindings[bindIdx];
    if (!b) return;
    openModal(`
      <div class="modal-header"><h3>确认撤权（即时生效 · 须填写撤权原因并记审计）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-danger"><div><strong>高风险权限操作：</strong>撤销任务 <span class="mono">${esc(b.taskId)}</span> 的绑定权限后，原绑定人员（${esc(b.bizOwner)} / ${esc(b.evalOwner)}）下次访问将被立即拦截并提示暂无访问权限。</div></div>
      <div class="form-field">
        <label for="rv-reason">撤权原因（必填，将写入只追加审计日志）</label>
        <input type="text" id="rv-reason" placeholder="例如：项目结束或人员职责调整，即时收回任务访问权限" />
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="m-cancel">取消</button>
        <button class="btn btn-danger-outline" id="m-rv-confirm">确认立即撤权并记入审计</button>
      </div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-rv-confirm").onclick = () => {
      const reason = document.getElementById("rv-reason").value.trim();
      if (!reason) return toast("请填写撤权原因（必填）！");
      b.active = false;
      if (state.importTargetTaskId === b.taskId) state.importTargetTaskId = "";
      state.auditLogs.unshift({
        time: "刚刚", actor: getRoleObj().name,
        action: `撤销任务 ${b.taskId} 访问权限（原因：${reason}）`,
        outcome: "已阻断（即时生效 403）",
      });
      closeModal(); render(); toast(`撤权已生效并记入审计日志：任务 ${b.taskId} 已暂停原绑定人员访问。`);
    };
  }

  // V-08 FIX: P13 Bind / Change Task Members with Pre-Change Impact Preview!
  function openBindMembersModal(bindIdx) {
    const b = bindIdx !== null && bindIdx !== undefined ? state.taskBindings[bindIdx] : state.taskBindings[0];
    const tk = getTask(b.taskId);
    const isFrozen = tk && tk.planStatus === "已冻结";
    openModal(`
      <div class="modal-header"><h3>任务人员绑定与变更（P13 · 变更前影响预览）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-grid">
        <div class="form-field"><label>目标任务</label><input type="text" value="${esc(b.taskId)} · ${esc(tk ? tk.name : "")}" disabled /></div>
        <div class="form-field"><label>当前权限包</label><input type="text" value="${esc(b.pack)}" disabled /></div>
        <div class="form-field">
          <label for="bm-biz">绑定业务负责人</label>
          <select id="bm-biz">
            <option value="赵经理" ${b.bizOwner === "赵经理" ? "selected" : ""}>赵经理（业务负责人）</option>
            <option value="孙经理" ${b.bizOwner === "孙经理" ? "selected" : ""}>孙经理（业务负责人·接替）</option>
          </select>
        </div>
        <div class="form-field">
          <label for="bm-eval">绑定评测负责人</label>
          <select id="bm-eval">
            <option value="林工" ${b.evalOwner === "林工" ? "selected" : ""}>林工（评测负责人）</option>
            <option value="马工" ${b.evalOwner === "马工" ? "selected" : ""}>马工（评测负责人·接替）</option>
          </select>
        </div>
      </div>
      <div class="alert alert-warning">
        <div>
          <strong>变更前影响预览：</strong>
          <ul style="margin:6px 0 0 18px;padding:0;">
            <li>${isFrozen ? "目标任务已冻结：禁止热切换原冻结快照责任人；本次变更将记录审计日志并仅作用于后续新修订（r2）及未来待办。" : "目标任务未冻结：变更业务负责人将<strong>自动作废该任务第④步已有业务确认</strong>，新业务负责人须重新本人确认。"}</li>
            <li>工作概览待办与权限校验将即时按新绑定生效，旧人员自动丧失该任务写权限。</li>
          </ul>
        </div>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-bm-save">确认变更并写入审计日志</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-bm-save").onclick = () => {
      const newBiz = document.getElementById("bm-biz").value;
      const newEval = document.getElementById("bm-eval").value;
      b.bizOwner = newBiz; b.evalOwner = newEval;
      if (tk && !isFrozen) {
        tk.bizOwnerName = newBiz; tk.evalOwnerName = newEval; clearConfirmations(tk);
      }
      state.auditLogs.unshift({ time: "刚刚", actor: "张工", action: `变更任务 ${b.taskId} 绑定人员为 业务:${newBiz} / 评测:${newEval}`, outcome: "成功（已同步权限与待办）" });
      closeModal(); render(); toast(`已更新任务 ${b.taskId} 绑定人员并记入审计日志！`);
    };
  }

  function openAddObjectModal() {
    openModal(`
      <div class="modal-header"><h3>登记新被测对象（P02 细化：交付形态与入口分离）</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="form-grid">
        <div class="form-field"><label for="mo-name">对象名称</label><input type="text" id="mo-name" placeholder="例如：研发周报助手 Agent" /></div>
        <div class="form-field"><label for="mo-cat">业务域与类别</label><select id="mo-cat"><option value="office">企业 AI · Office / 办公 Agent</option><option value="rag">企业 AI · 非 Agent 应用（RAG）</option><option value="car">车载 AI · 座舱 Agent</option></select></div>
        <div class="form-field"><label for="mo-delivery">交付形态（与交互入口分离）</label><input type="text" id="mo-delivery" value="内网容器化微服务镜像" /></div>
        <div class="form-field"><label for="mo-entry">交互入口</label><input type="text" id="mo-entry" value="API-SSE / 网页工作台" /></div>
        <div class="form-field"><label for="mo-plat">车型／硬件平台</label><input type="text" id="mo-plat" value="不适用（企业研发）" /></div>
        <div class="form-field"><label for="mo-sw">固定软件版本（缺版本仅限探索）</label><input type="text" id="mo-sw" value="v1.0.0" /></div>
        <div class="form-field"><label for="mo-deps">依赖清单（模型/提示/知识/工具）</label><input type="text" id="mo-deps" value="Qwen2.5-72B-Intranet · prompt@v1.0" /></div>
        <div class="form-field"><label for="mo-cred">凭证引用（脱敏，短期注入）</label><input type="text" id="mo-cred" value="SECRET_REF_NEW_01" /></div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="m-cancel">取消</button>
        <button class="btn btn-primary" id="m-save">保存并进入接入验证</button>
      </div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-save").onclick = () => {
      const name = document.getElementById("mo-name").value.trim();
      if (!name) return toast("请输入对象名称");
      const cat = document.getElementById("mo-cat").value;
      const swRaw = document.getElementById("mo-sw").value.trim();
      const depsRaw = document.getElementById("mo-deps").value.trim();
      const isPinned = Boolean(swRaw && depsRaw);
      const sw = swRaw || "unpinned-explore";
      const id = `OBJ-NEW-${state.objects.length + 1}`;
      state.objects.unshift({
        id, name,
        domain: cat === "car" ? "car" : "enterprise", domainLabel: cat === "car" ? "车载 AI" : "企业 AI",
        category: cat, type: cat === "rag" ? "非 Agent 应用（RAG）" : (cat === "car" ? "车载 Agent" : "企业 Agent"),
        deliveryForm: document.getElementById("mo-delivery").value.trim(),
        interactionEntry: document.getElementById("mo-entry").value.trim(),
        access: "API", vehiclePlatform: document.getElementById("mo-plat").value, swVersion: sw,
        modelVersion: "Qwen2.5-72B-Intranet", dependencies: depsRaw || "（未固定依赖 · 仅探索）",
        credRef: document.getElementById("mo-cred").value.trim(),
        visibleProjects: cat === "car" ? "车载专项域" : "企业研发域",
        bizOwnerId: "biz_owner", bizOwnerName: "赵经理", techOwnerName: "王工",
        status: isPinned ? "待接入验证" : "未固定版本（仅限探索）", batch: "B1",
        versions: [{ ver: sw, status: isPinned ? "ACTIVE" : "UNPINNED", pinned: isPinned, verified: false, verifiedModes: [], accessEvidence: [], accessOk: isPinned ? "待验证" : "未固定（仅探索）", changeNote: isPinned ? "新登记初始版本" : "缺固定版本号或依赖，正式评测阻断" }],
      });
      audit(`登记新被测对象 ${id}（${name} ${sw}）`, isPinned ? "待接入验证" : "未固定版本（仅探索可用）");
      closeModal(); render(); toast(isPinned ? `已登记「${name}」，请完成接入验证后直接建任务！` : `已登记未固定版本对象「${name}」（仅限探索评测，正式冻结将被阻断）。`);
      if (isPinned) openObjectVerifyModal(id);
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

  function openDatasetImportModal() {
    openModal(`
      <div class="modal-header"><h3>数据集批量导入与 AI 列映射（A1 演示）</h3><button class="icon-btn" id="m-close">✕</button></div>
      ${state.aiEnabled ? `<div class="ai-card"><span class="ai-badge">✦ A1 建议</span> 自动将 <span class="mono">gold_answer_page</span> 映射至「独立参考域（分权封存）」，将 <span class="mono">user_question</span> 映射至「执行输入」。</div>` : ""}
      <div class="table-wrap">
        <table class="data-table" style="min-width:480px;">
          <thead><tr><th>原表列名</th><th>样本预览值</th><th>平台字段归属</th></tr></thead>
          <tbody>
            <tr><td class="mono">doc_pdf_path</td><td>合同_v2.pdf</td><td>执行输入 · 文件引用</td></tr>
            <tr><td class="mono">user_question</td><td>违约金上限是多少？</td><td>执行输入 · 提问文本</td></tr>
            <tr><td class="mono">gold_answer_page</td><td>200 万元 / 第 12 页</td><td>${badgeHtml("独立参考域（执行侧不可见）", "danger")}</td></tr>
          </tbody>
        </table>
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" id="m-cancel">取消</button><button class="btn btn-primary" id="m-ds-ok">确认映射并生成草稿版本</button></div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-cancel").onclick = closeModal;
    document.getElementById("m-ds-ok").onclick = () => { closeModal(); toast("已完成列映射，输入与独立参考已分权保存！"); };
  }

  // ================= EVENT BINDINGS =================
  function bindViewEvents() {
    const main = document.getElementById("main-content");
    main.querySelectorAll("[data-copy]").forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); toast(`已复制短指纹：${b.dataset.copy}`); };
    });
    main.querySelectorAll("[data-open-task]").forEach((el) => {
      el.onclick = () => openTaskAtStep(el.dataset.openTask, Number(el.dataset.openStep || 1));
    });

    // Module tabs & AIEV-104 sub-navigation
    main.querySelectorAll("[data-ov-tab]").forEach((b) => { b.onclick = () => { state.overviewTab = b.dataset.ovTab; render(); }; });
    main.querySelectorAll("[data-p12-sub]").forEach((b) => { b.onclick = () => { state.p12Sub = b.dataset.p12Sub; render(); }; });
    main.querySelectorAll("[data-runs-sub]").forEach((b) => { b.onclick = () => { state.runsSub = b.dataset.runsSub; render(); }; });
    main.querySelectorAll("[data-spec-group]").forEach((b) => { b.onclick = () => { state.specGroup = b.dataset.specGroup; render(); }; });
    main.querySelectorAll("[data-spec-sub]").forEach((b) => { b.onclick = () => { state.specSub = b.dataset.specSub; render(); }; });
    main.querySelectorAll("[data-quality-sub]").forEach((b) => { b.onclick = () => { state.qualitySub[state.qualityTab] = b.dataset.qualitySub; render(); }; });
    main.querySelectorAll("[data-admin-sub]").forEach((b) => { b.onclick = () => { state.adminSub[state.adminTab] = b.dataset.adminSub; render(); }; });
    main.querySelectorAll("[data-rm-open]").forEach((b) => { b.onclick = () => navigateToPage(b.dataset.rmOpen); });
    const btnRetTask = document.getElementById("btn-return-to-task");
    if (btnRetTask) btnRetTask.onclick = () => {
      const ret = state.returnToTaskDraft;
      state.returnToTaskDraft = null;
      state.topModule = "eval"; state.evalTab = "tasks";
      if (ret.isCreating) { state.isCreatingDraft = true; state.activeTaskId = null; }
      else { state.isCreatingDraft = false; state.activeTaskId = ret.taskId; }
      state.wizardStep = ret.step || 2;
      render(); toast("已返回原任务草稿第②步，原有配置已无损保留！");
    };
    const p13Mt = document.getElementById("p13-mig-task");
    if (p13Mt) p13Mt.onchange = (e) => { state.p13MigTargetTask = e.target.value; state.p13MigPreviewMeta = null; render(); };
    const p13Mp = document.getElementById("p13-mig-pack");
    if (p13Mp) p13Mp.onchange = (e) => { state.p13MigTargetPack = e.target.value; state.p13MigPreviewMeta = null; render(); };
    const p13Mr = document.getElementById("p13-mig-reason");
    if (p13Mr) p13Mr.oninput = (e) => { state.p13MigReason = e.target.value; };
    const btnP13Mig = document.getElementById("btn-p13-mig-preview");
    if (btnP13Mig) btnP13Mig.onclick = () => {
      if (getRoleObj().id !== "admin") return toast("仅平台管理员（张工）可以预览或执行权限包迁移，请切换身份后再操作。");
      const targetId = document.getElementById("p13-mig-task")?.value || "";
      const targetPack = document.getElementById("p13-mig-pack")?.value || state.p13MigTargetPack;
      const tk = getTask(targetId);
      if (!tk) return toast("请选择待迁移的未冻结且未在途任务！");
      if (!isTaskMigratable(tk)) {
        state.p13MigPreviewMeta = null;
        audit(`阻断不可迁移任务 ${tk.id} 预览（${tk.planStatus}/${tk.runStatus}）`, "409 禁迁");
        return toast(`任务 ${tk.id} 当前处于「${tk.planStatus === "已冻结" ? "已冻结" : "在途运行中：" + tk.runStatus}」，暂不支持迁移权限包。`);
      }
      ensureTaskBinding(tk);
      const bind = state.taskBindings.find((b) => b.taskId === tk.id);
      const fromPack = bind?.pack || "B1 基础评测权限包 v1.0";
      const diffs = [
        { dim: "权限条款变化", detail: `权限包由「${fromPack}」切换为「${targetPack}」（按目标包域隔离与职责分离策略重新校验读写/确认/导出权限）` },
        { dim: "受影响流程节点", detail: "第③步预检权限核验、第④步确认冻结门禁、第⑤步运行启动动态鉴权、第⑥步报告受控导出" },
        { dim: "待办列表变化", detail: `重新计算业务负责人（${tk.bizOwnerName}）、评测负责人（${tk.evalOwnerName}）及质量审核人（周经理）待办队列` },
        { dim: "确认状态差异", detail: `业务确认（${tk.bizConfirmed ? "已确认 → 将清零重签" : "未确认"}）、技术确认（${tk.techConfirmed ? "已确认 → 将清零重签" : "未确认"}）、质审确认（${tk.qaConfirmed ? "已确认 → 将清零重签" : "未确认"}）` },
      ];
      state.p13MigTargetTask = tk.id;
      state.p13MigTargetPack = targetPack;
      state.p13MigPreviewMeta = { taskId: tk.id, fromPack, toPack: targetPack, diffs, fingerprint: computeMigPreviewFingerprint(tk, bind) };
      window.AI_EVAL_EXT_MODULE.getState().p13MigPreview = `逐项差异预览完成：${tk.id}（${fromPack} → ${targetPack}）。`;
      audit("执行 P13 未冻结任务权限包迁移逐项差异预览", `目标 ${targetId}：${fromPack} → ${targetPack}`);
      render();
    };
    const btnP13MigApply = document.getElementById("btn-p13-mig-apply");
    if (btnP13MigApply) btnP13MigApply.onclick = () => {
      if (getRoleObj().id !== "admin") return toast("仅平台管理员（张工）可以执行权限包迁移，请切换身份后再操作。");
      const targetId = document.getElementById("p13-mig-task")?.value;
      const targetPack = document.getElementById("p13-mig-pack")?.value || state.p13MigTargetPack;
      const reason = (document.getElementById("p13-mig-reason")?.value || "").trim();
      const tk = getTask(targetId);
      if (!tk) return toast("请选择待迁移的未冻结且未在途任务！");
      if (tk.planStatus === "已冻结" || isTaskInFlight(tk)) {
        state.p13MigPreviewMeta = null;
        audit(`阻断不可迁移任务 ${tk.id} 权限包迁移（${tk.planStatus}/${tk.runStatus}）`, "409 禁迁");
        return toast(`任务 ${tk.id} 已冻结或正在运行中（${tk.runStatus}），不能直接更换权限包。`);
      }
      ensureTaskBinding(tk);
      const bind = state.taskBindings.find((b) => b.taskId === tk.id);
      const pm = state.p13MigPreviewMeta;
      if (!pm || pm.taskId !== tk.id || pm.toPack !== targetPack || pm.fromPack !== bind.pack) {
        audit(`阻断未经有效预览的任务 ${tk.id} 权限包迁移`, "PREVIEW_REQUIRED / 422 缺预览");
        return toast("提交迁移前，请先点击「预览迁移影响」核对权限和确认变化后再继续。");
      }
      if (pm.fingerprint && pm.fingerprint !== computeMigPreviewFingerprint(tk, bind)) {
        audit(`阻断过期预览的任务 ${tk.id} 权限包迁移`, "409 PREVIEW_STALE（确认或状态已变更）");
        render();
        return toast("当前任务的确认记录或绑定状态已变更，请重新点击「预览迁移影响」核对后再提交。");
      }
      if (!reason) return toast("请填写迁移原因（必填，用于审计留痕）！");
      const oldPack = bind.pack;
      bind.pack = targetPack;
      clearConfirmations(tk);
      state.p13MigReason = "";
      state.p13MigPreviewMeta = null;
      window.AI_EVAL_EXT_MODULE.getState().p13MigPreview = `迁移已生效：任务 ${tk.id} 权限包由「${oldPack}」切换为「${targetPack}」（原因：${reason}），原有未冻结确认已清零。`;
      audit(`执行任务 ${tk.id} 权限包迁移（${oldPack} → ${targetPack}）`, `成功（原因：${reason}）`);
      render(); toast(`任务 ${tk.id} 已迁移至「${targetPack}」并写入审计！`);
    };
    const p14Cat = document.getElementById("p14-usage-cat");
    if (p14Cat) p14Cat.onchange = (e) => { state.p14UsageFilter.cat = e.target.value; render(); };
    const p14Task = document.getElementById("p14-usage-task");
    if (p14Task) p14Task.onchange = (e) => { state.p14UsageFilter.task = e.target.value; render(); };
    const p14Reset = document.getElementById("p14-usage-reset");
    if (p14Reset) p14Reset.onclick = () => { state.p14UsageFilter = { cat: "ALL", task: "ALL" }; render(); };
    const p14EmptyReset = document.getElementById("p14-usage-empty-reset");
    if (p14EmptyReset) p14EmptyReset.onclick = () => { state.p14UsageFilter = { cat: "ALL", task: "ALL" }; render(); };

    main.querySelectorAll("[data-asset-cat]").forEach((b) => {
      b.onclick = () => { state.assetCat = b.dataset.assetCat; state.batchImportState = null; state.autoAssocState = null; render(); };
    });
    main.querySelectorAll("[data-asset-sub]").forEach((b) => {
      b.onclick = () => { state.assetSub = b.dataset.assetSub; state.batchImportState = null; state.autoAssocState = null; render(); };
    });
    main.querySelectorAll("[data-eval-tab]").forEach((b) => {
      b.onclick = () => { state.evalTab = b.dataset.evalTab; state.activeTaskId = null; state.isCreatingDraft = false; render(); };
    });
    main.querySelectorAll("[data-quality-tab]").forEach((b) => {
      b.onclick = () => { state.qualityTab = b.dataset.qualityTab; render(); };
    });
    main.querySelectorAll("[data-admin-tab]").forEach((b) => {
      b.onclick = () => { state.adminTab = b.dataset.adminTab; render(); };
    });

    // Overview
    const ovNew = document.getElementById("ov-new-task"); if (ovNew) ovNew.onclick = () => startNewTask("formal");
    const ovExp = document.getElementById("ov-go-explore"); if (ovExp) ovExp.onclick = () => startNewTask("explore");
    const ovAll = document.getElementById("ov-all-tasks"); if (ovAll) ovAll.onclick = () => { state.topModule = "eval"; state.evalTab = "tasks"; render(); };
    const ovSwBiz = document.getElementById("ov-switch-biz"); if (ovSwBiz) ovSwBiz.onclick = () => { state.currentRole = "biz_owner"; render(); };
    const ovJC = document.getElementById("ov-jump-cases"); if (ovJC) ovJC.onclick = () => { state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets"; render(); };
    const ovJA = document.getElementById("ov-jump-ai"); if (ovJA) ovJA.onclick = () => { state.aiSidebarOpen = true; state.topModule = "assets"; state.assetCat = "cases"; render(); };
    const ovJH = document.getElementById("ov-jump-human"); if (ovJH) ovJH.onclick = () => { state.topModule = "eval"; state.evalTab = "human_eval"; render(); };
    const todos = getPendingTodosForRole(state.currentRole);
    main.querySelectorAll("[data-ov-todo]").forEach((b) => { b.onclick = () => todos[Number(b.dataset.ovTodo)].onClick(); });

    // Objects & Datasets
    const addObj = document.getElementById("btn-add-object"); if (addObj) addObj.onclick = openAddObjectModal;
    main.querySelectorAll("[data-verify-obj]").forEach((b) => { b.onclick = () => openObjectVerifyModal(b.dataset.verifyObj); });
    main.querySelectorAll("[data-obj-versions]").forEach((b) => { b.onclick = () => openObjectVersionsModal(b.dataset.objVersions); });
    main.querySelectorAll("[data-new-task-obj]").forEach((b) => { b.onclick = () => startNewTask("formal", null, b.dataset.newTaskObj); });
    const dsImp1 = document.getElementById("btn-open-ds-import"); if (dsImp1) dsImp1.onclick = openDatasetImportModal;
    const dsImp2 = document.getElementById("btn-open-ds-import-2"); if (dsImp2) dsImp2.onclick = openDatasetImportModal;

    // Templates instantiation (AU04: match category draft or create new category draft; NEVER cross-domain or overwrite published; reset confirmations & hash)
    main.querySelectorAll("[data-instantiate-tpl]").forEach((b) => {
      b.onclick = () => {
        const tpl = state.scenarioTemplates.find((x) => x.id === b.dataset.instantiateTpl);
        if (!tpl) return;
        let cs = state.caseSets.find((c) => c.category === tpl.category && c.status !== "已发布");
        if (!cs) {
          const newId = `CS-${tpl.category.toUpperCase()}-DRAFT-${state.caseSets.length + 1}`;
          cs = {
            id: newId,
            name: tpl.category === "car" ? "车载主动安全场景草稿集" : `${tpl.category.toUpperCase()} 模板实例化草稿集`,
            version: "v1-draft",
            category: tpl.category,
            govTag: "正式验收",
            classification: "机密",
            containsPii: false,
            hash: computeConfigHash({ id: newId, n: 1 }),
            status: "草稿",
            techConfirmedBy: null,
            bizConfirmedBy: null,
            conflictDisclosed: false,
            recycledKeys: [],
            members: [],
          };
          state.caseSets.unshift(cs);
        }
        cs.members.push({
          code: `TPL-${String(cs.members.length + 1).padStart(3, "0")}`,
          title: `【模板实例化】${tpl.name}`,
          elements: tpl.category === "car" ? ["basic", "multi_turn", "state_side_effect"] : ["basic", "tool_file"],
          execMode: "人工执行", automationRef: "", expected: tpl.constraints.join("；"), aiOrigin: null, aiConfirmed: true,
        });
        onCaseSetMembersMutated(cs, `模板 ${tpl.id} 实例化`);
        state.assetSub = "casesets"; state.selectedCaseSetId = cs.id; render();
        toast(`已由模板「${tpl.name}」实例化 1 条用例草稿写入同域草稿集「${cs.name}」（新指纹 ${cs.hash}，已有确认已清零）！`);
      };
    });

    // CaseSets
    main.querySelectorAll("[data-select-cs]").forEach((el) => { el.onclick = () => { state.selectedCaseSetId = el.dataset.selectCs; render(); }; });
    const btnAddMem = document.getElementById("btn-add-member"); if (btnAddMem) btnAddMem.onclick = openAddMemberModal;
    const btnNewCs = document.getElementById("btn-new-caseset");
    if (btnNewCs) btnNewCs.onclick = () => {
      const id = `CS-DRAFT-${state.caseSets.length + 1}`;
      const newCs = {
        id, name: `新建草稿用例集 #${state.caseSets.length + 1}`, version: "v1", category: "office",
        govTag: "正式验收", classification: "机密", containsPii: false, hash: "",
        status: "草稿", techConfirmedBy: null, bizConfirmedBy: null, conflictDisclosed: false, recycledKeys: [], members: [],
      };
      newCs.fullDigest = computeCaseSetFullDigest(newCs);
      newCs.hash = computeCaseSetHash(newCs);
      state.caseSets.unshift(newCs);
      state.selectedCaseSetId = id; render(); toast("已新建草稿用例集。");
    };
    const btnCreateCsRev = document.getElementById("btn-create-cs-rev");
    if (btnCreateCsRev) btnCreateCsRev.onclick = () => {
      const src = getCaseSet(state.selectedCaseSetId);
      if (!src) return;
      const newId = `${src.id}-R${state.caseSets.length + 1}`;
      const cloned = JSON.parse(JSON.stringify(src));
      cloned.id = newId; cloned.versionRoot = src.versionRoot || src.id; cloned.availability = "ACTIVE";
      cloned.version = `${src.version}.1-draft`;
      cloned.status = "草稿";
      cloned.techConfirmedBy = null;
      cloned.bizConfirmedBy = null;
      cloned.hash = computeConfigHash({ newId, members: cloned.members.length });
      state.caseSets.unshift(cloned);
      state.selectedCaseSetId = newId;
      render();
      toast(`已基于「${src.name} ${src.version}」创建新草稿修订（${cloned.version}），原冻结任务仍引用旧版本 ${src.version}！`);
    };
    const btnOpenConfirm = document.getElementById("btn-open-cs-confirm"); if (btnOpenConfirm) btnOpenConfirm.onclick = () => openCaseSetConfirmModal(state.selectedCaseSetId);
    const btnInlineAi = document.getElementById("btn-inline-ai-draft"); if (btnInlineAi) btnInlineAi.onclick = () => triggerAiDraftCandidates(state.selectedCaseSetId);
    const btnStartBI = document.getElementById("btn-start-batch-import"); if (btnStartBI) btnStartBI.onclick = () => startBatchImport(state.selectedCaseSetId);
    const btnResumeBI = document.getElementById("btn-resume-import");
    if (btnResumeBI) btnResumeBI.onclick = () => { state.batchImportState = state.savedImportDraft; state.savedImportDraft = null; render(); };
    const btnStartAA = document.getElementById("btn-start-auto-assoc");
    if (btnStartAA) btnStartAA.onclick = () => { state.autoAssocState = { csId: state.selectedCaseSetId, programVer: "office-eval@abc123" }; render(); };
    main.querySelectorAll("[data-confirm-ai-mem]").forEach((b) => {
      b.onclick = () => { getCaseSet(state.selectedCaseSetId).members[Number(b.dataset.confirmAiMem)].aiConfirmed = true; render(); toast("已人工确认该 AI 起草候选。"); };
    });
    main.querySelectorAll("[data-remove-member]").forEach((b) => {
      b.onclick = () => {
        const cs = getCaseSet(state.selectedCaseSetId);
        if (!cs || cs.status === "已发布") return;
        cs.members.splice(Number(b.dataset.removeMember), 1);
        onCaseSetMembersMutated(cs, "删除用例成员");
        render();
      };
    });

    // Batch Import Wizard
    const bi = state.batchImportState;
    if (bi) {
      const tm = document.getElementById("bi-target-mode"); if (tm) tm.onchange = (e) => { bi.targetMode = e.target.value; render(); };
      const ti = document.getElementById("bi-target-id"); if (ti) ti.onchange = (e) => { bi.targetId = e.target.value; };
      const nn = document.getElementById("bi-new-name"); if (nn) nn.oninput = (e) => { bi.newSetName = e.target.value; };
      main.querySelectorAll("[data-bi-src]").forEach((el) => { el.onclick = () => { bi.sourceType = el.dataset.biSrc; render(); }; });
      const mr = document.getElementById("bi-multirow"); if (mr) mr.onchange = (e) => { bi.multiRowMode = e.target.checked; };
      const gl = document.getElementById("bi-gold-leak"); if (gl) gl.onchange = (e) => { bi.goldMappedToInput = e.target.checked; render(); };
      const fixG = document.getElementById("btn-ai-fix-gold"); if (fixG) fixG.onclick = () => { bi.goldMappedToInput = false; render(); toast("已采纳 A1 建议：gold_expected 映射至独立参考域。"); };
      const saveP = document.getElementById("btn-bi-save-progress");
      if (saveP) saveP.onclick = () => {
        state.savedImportDraft = { ...bi, targetName: bi.targetMode === "new" ? (bi.newSetName || "新建集") : (getCaseSet(bi.targetId)?.name || "") };
        state.batchImportState = null; render(); toast("已保存导入进度断点，可稍后继续处理。");
      };
      const cancelBI = document.getElementById("btn-bi-cancel"); if (cancelBI) cancelBI.onclick = () => { state.batchImportState = null; render(); };
      const prevBI = document.getElementById("btn-bi-prev"); if (prevBI) prevBI.onclick = () => { if (bi.step > 1) { bi.step--; render(); } };
      const nextBI = document.getElementById("btn-bi-next");
      if (nextBI) nextBI.onclick = () => {
        if (bi.step === 1 && bi.targetMode === "new" && !bi.newSetName.trim()) return toast("请输入新建用例集名称。");
        if (bi.step === 2) loadBatchImportRows(bi);
        if (bi.step === 3) {
          let cs = null;
          if (bi.targetMode === "new") {
            const newId = `CS-IMP-${state.caseSets.length + 1}`;
            cs = {
              id: newId, name: bi.newSetName.trim(), version: "v1", category: "office",
              govTag: "正式验收", classification: "机密", containsPii: false, hash: "",
              status: "草稿", techConfirmedBy: null, bizConfirmedBy: null, conflictDisclosed: false, recycledKeys: [], members: [],
            };
            state.caseSets.unshift(cs);
            bi.targetId = newId;
          } else {
            cs = getCaseSet(bi.targetId);
            if (!cs || cs.status === "已发布") {
              audit(`批量导入阻断写入已发布用例集 ${bi.targetId}`, "409 禁改");
              return toast("导入阻断：已发布用例集严禁原位写入，请选择草稿集或新建集！");
            }
          }
          let mutated = false;
          bi.rows.filter((r) => r.valid).forEach((r) => {
            const existing = cs.members.find((m) => m.code === r.code);
            if (existing) { existing.title = r.title; mutated = true; }
            else {
              cs.members.push({ code: r.code, title: r.title, elements: ["basic"], execMode: bi.sourceType === "auto_program" ? "已关联·待试跑" : "人工执行", automationRef: bi.sourceType === "auto_program" ? `office-eval@abc123 :: ${r.title}` : "", expected: "已通过批量导入核对", aiOrigin: null, aiConfirmed: true });
              mutated = true;
            }
          });
          if (mutated || bi.targetMode === "new") {
            onCaseSetMembersMutated(cs, `三路批量导入（写入 ${bi.rows.filter((r) => r.valid).length} 条）`);
          }
          state.selectedCaseSetId = cs.id;
        }
        bi.step++; render();
      };
      const finBI = document.getElementById("btn-bi-finish"); if (finBI) finBI.onclick = () => { state.batchImportState = null; render(); };
    }

    // Automation Association
    const aa = state.autoAssocState;
    if (aa) {
      const back = document.getElementById("btn-aa-back"); if (back) back.onclick = () => { state.autoAssocState = null; render(); };
      const canc = document.getElementById("btn-aa-cancel"); if (canc) canc.onclick = () => { state.autoAssocState = null; render(); };
      const save = document.getElementById("btn-aa-save");
      if (save) save.onclick = () => {
        const cs = getCaseSet(aa.csId);
        const prog = document.getElementById("aa-prog").value;
        main.querySelectorAll("[data-aa-mode]").forEach((sel) => {
          const m = cs.members[Number(sel.dataset.aaMode)];
          if (sel.value === "bind") {
            m.execMode = "已关联·待试跑";
            if (!m.automationRef) m.automationRef = `${prog} :: tests/test_office.py::test_${m.code.toLowerCase()}`;
          } else {
            m.execMode = "人工执行"; m.automationRef = "";
          }
        });
        state.autoAssocState = null; render(); toast("已保存用例自动化关联与参数映射！");
      };
    }

    // Metrics, Scorers, Calibration, Judge Debug, Suites & Executors
    const btnNewMetric = document.getElementById("btn-new-metric"); if (btnNewMetric) btnNewMetric.onclick = openNewMetricModal;
    main.querySelectorAll("[data-approve-metric]").forEach((b) => {
      b.onclick = () => {
        const m = state.metrics[Number(b.dataset.approveMetric)];
        m.status = "已发布";
        state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `独立审核发布指标 ${m.id}（${m.name}）`, outcome: "成功" });
        render(); toast(`指标「${m.name}」已通过独立审核并发布！`);
      };
    });
    const btnNewScorer = document.getElementById("btn-new-scorer"); if (btnNewScorer) btnNewScorer.onclick = openNewScorerModal;
    main.querySelectorAll("[data-approve-scorer]").forEach((b) => {
      b.onclick = () => {
        const sc = state.scorers[Number(b.dataset.approveScorer)];
        sc.status = "已发布"; sc.qualStatus = "已获正式资格";
        state.auditLogs.unshift({ time: "刚刚", actor: getRoleObj().name, action: `独立审核发布评分器 ${sc.id}（${sc.name}）`, outcome: "成功" });
        render(); toast(`评分器「${sc.name}」已通过独立审核并发布！`);
      };
    });
    main.querySelectorAll("[data-go-calib]").forEach((b) => { b.onclick = () => { state.assetSub = "calibration"; render(); }; });
    main.querySelectorAll("[data-run-calib]").forEach((b) => {
      b.onclick = () => {
        const cj = state.calibrationJobs[Number(b.dataset.runCalib)];
        cj.kappa = 0.89; cj.agreeRate = "93.0%（186 / 200）"; cj.severeFalsePass = 0;
        cj.status = "校准达标·待质审签发";
        render(); toast(`200 题正式校准完成（Kappa=0.89，严重误放行=0），请切换周经理（质量审核人）签发正式资格！`);
      };
    });
    main.querySelectorAll("[data-approve-calib]").forEach((b) => {
      b.onclick = () => {
        const cj = state.calibrationJobs[Number(b.dataset.approveCalib)];
        cj.status = "已签发正式资格（90 天）"; cj.approvedBy = "周经理（刚刚）";
        const sc = state.scorers.find((x) => x.id === cj.scorerId);
        if (sc) { sc.qualStatus = "已获正式资格（有效期 90 天）"; sc.status = "已发布"; }
        state.auditLogs.unshift({ time: "刚刚", actor: "周经理", action: `签发模型裁判 ${cj.scorerName} 正式资格（90 天）`, outcome: "成功（Kappa=" + cj.kappa + "）" });
        render(); toast(`周经理已签发「${cj.scorerName}」正式评分资格！`);
      };
    });
    const btnJudge = document.getElementById("btn-run-judge-debug");
    if (btnJudge) btnJudge.onclick = () => { state.judgeDebug.lastKappa = 0.91; state.judgeDebug.lastTestedAt = "2026-12-13 14:46（刚试跑）"; render(); toast("20 题抽样试跑完成：Kappa 提升至 0.91（草稿参考，不替代正式校准）！"); };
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

    // Eval Center Actions
    const btnNF = document.getElementById("btn-new-formal");
    if (btnNF) btnNF.onclick = () => {
      if (getRoleObj().id !== "eval_owner") {
        audit(`越权新建正式评测任务（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("仅评测负责人（林工）可新建正式或专项评测任务，当前身份无法代建。");
      }
      startNewTask("formal");
    };
    const btnNE = document.getElementById("btn-new-explore");
    if (btnNE) btnNE.onclick = () => {
      if (getRoleObj().id === "reviewer" || getRoleObj().id === "reviewer2") {
        audit(`越权新建探索快跑任务（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("独立评审员仅负责盲评工作，无法发起或代建评测任务。");
      }
      startNewTask("explore");
    };
    const tfq = document.getElementById("task-filter-q"); if (tfq) tfq.oninput = (e) => { state.taskFilters.q = e.target.value; render(); };
    const tft = document.getElementById("task-filter-tier"); if (tft) tft.onchange = (e) => { state.taskFilters.tier = e.target.value; render(); };
    const tfs = document.getElementById("task-filter-status"); if (tfs) tfs.onchange = (e) => { state.taskFilters.status = e.target.value; render(); };
    main.querySelectorAll("[data-clone-task]").forEach((b) => {
      b.onclick = () => {
        if (getRoleObj().id !== "eval_owner") {
          audit(`越权克隆任务 ${b.dataset.cloneTask}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("仅评测负责人（林工）可克隆任务，其他角色不可代建任务草稿。");
        }
        const src = getTask(b.dataset.cloneTask);
        if (!src) return;
        if (isTaskRevoked(src.id)) {
          audit(`越权克隆已撤权任务 ${src.id}`, "PERMISSION_DENIED / 403 阻断");
          return toast(`任务 ${src.id} 的访问权限已被撤销，无法克隆。`);
        }
        const cloned = JSON.parse(JSON.stringify(src));
        cloned.id = nextTaskId();
        cloned.revision = "r1";
        cloned.reqCode = `REQ-CLONE-${state.nextTaskSeq}`;
        cloned.name = `${src.name.split("（克隆")[0]}（克隆草稿）`;
        cloned.planStatus = cloned.tier === "explore" ? "探索免冻结" : "草稿";
        cloned.runStatus = "未开始"; cloned.cleanStatus = "未开始"; cloned.verdict = "待运行";
        cloned.samples = []; cloned.snapshots = []; cloned.historySnapshots = []; cloned.snapshotId = null;
        cloned.rescores = []; cloned.attempts = []; cloned.importVerifyRecords = []; cloned.deliveryReceipt = null; cloned.evidenceImportId = null; cloned.consumedImportIds = []; cloned.supersededImportMap = {}; cloned.selectedImportId = null; cloned.runWaitReason = null; cloned.exploreRunAccessSnapshot = null; cloned.exploreActiveRunStartAccess = null;
        cloned.autoScoreAttempt = 0; cloned.lastRescoredSnapId = null;
        cloned.runSeq = 0; cloned.activeRunId = null; cloned.lastCompletedRunId = null; cloned.cancelledRunId = null; cloned.lastReconciledRunId = null; cloned.frozenSamplesManifest = null;
        cloned.manualCaseDone = false;
        cloned.trialPassed = false; cloned.trialPassedHash = null; cloned.trialPassedFullDigest = null;
        clearConfirmations(cloned);
        clearSpecialAcceptance(cloned);
        resetAcceptance(cloned);
        const clearedCloneRefs = sanitizeDraftAssetRefs(cloned);
        state.tasks.unshift(cloned);
        ensureTaskBinding(cloned);
        state.activeTaskId = cloned.id; state.isCreatingDraft = false; state.wizardStep = clearedCloneRefs.length ? 2 : 1;
        audit(`克隆任务 ${src.id} 为新草稿 ${cloned.id}`, clearedCloneRefs.length
          ? `已清空试评/双签与不可新引用项（${clearedCloneRefs.map((x) => `${x.kind}:${x.id}`).join("、")}，未登记新引用）`
          : "已清空试评、双签、专项双盲/跨环境验收与历史快照");
        render(); toast(clearedCloneRefs.length
          ? `已克隆为新任务草稿 ${cloned.id}，原配置中的不可新引用项（${clearedCloneRefs.map((x) => x.id).join("、")}）已自动清空且未登记新引用，请在第②步重新选择可用版本。`
          : `已克隆为新任务草稿 ${cloned.id}（仅复制配置，须重新预检试评、双签及专项验收）。`);
      };
    });
    main.querySelectorAll("[data-delete-task]").forEach((b) => {
      b.onclick = () => {
        const tk = getTask(b.dataset.deleteTask);
        if (!tk) return;
        if (!ownsTask(tk, "evalOwner")) {
          audit(`越权删除草稿 ${tk.id}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`仅该任务的评测负责人（${tk.evalOwnerName}）可以删除草稿，当前身份无法删除。`);
        }
        state.tasks = state.tasks.filter((x) => x.id !== tk.id);
        audit(`删除草稿任务 ${tk.id}`, "成功");
        render(); toast("已删除草稿。");
      };
    });

    // Runs & Recycle (AU02: immutable package ownership manifest — NEVER rewrite flow task/version from dropdown!)
    const impTaskSel = document.getElementById("import-task");
    if (impTaskSel) impTaskSel.onchange = (e) => { state.importTargetTaskId = e.target.value; render(); };
    const btnSimImp = document.getElementById("btn-sim-import");
    if (btnSimImp) btnSimImp.onclick = () => {
      const targetTaskId = document.getElementById("import-task")?.value || "";
      const targetTask = targetTaskId ? getTask(targetTaskId) : null;
      if (!targetTask || isTaskRevoked(targetTaskId)) {
        audit(`op011 回传目标任务 ${targetTaskId || "空"} 无权限或已撤权`, "PERMISSION_DENIED / 403 越权拦截");
        return toast("当前任务访问权限已撤销或未获授权，无法导入外部回传包。");
      }
      if (!ownsTask(targetTask, "evalOwner")) {
        audit(`越权提交 op011 外部回传包至任务 ${targetTask.id}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast(`您当前身份「${getRoleObj().name}」无权为任务 ${targetTask.id} 导入外部回传包，请由该任务的评测负责人（${targetTask.evalOwnerName}）提交。`);
      }
      if (state.demoFlags.simulateImportDigestError) {
        audit("op011 回传文件完整性校验未通过", "EVIDENCE_DIGEST_MISMATCH / 422");
        return toast("数据包文件完整性核验未通过，暂不能入库，请重新导出并上传完整数据包。");
      }
      const flowId = document.getElementById("import-flow").value;
      if (flowId === "ERR_MISSING_OBJ_VER") { audit("op011 回传缺少对象版本 object_version", "MISSING_OBJECT_VERSION / 422 缺字段拒收"); return toast("导入未通过：数据包缺少被测对象版本号，请补齐后再重新上传。"); }
      if (flowId === "ERR_MISSING_SCHEMA_VER") { audit("op011 回传缺少解析版本 schema_version", "MISSING_SCHEMA_VERSION / 422 缺字段拒收"); return toast("导入未通过：数据包缺少解析规范版本号，请补齐后再重新上传。"); }
      if (flowId === "ERR_MISSING_MAPPING_VER") { audit("op011 回传缺少映射版本 mapping_version", "MISSING_MAPPING_VERSION / 422 缺字段拒收"); return toast("导入未通过：数据包缺少字段映射版本号，请补齐后再重新上传。"); }
      if (flowId === "ERR_IDEM_CONFLICT") { audit("op011 回传头体幂等键不一致", "IDEMPOTENCY_CONFLICT / 400 拒收"); return toast("导入未通过：提交校验编号前后不一致，请重新生成数据包后再提交。"); }
      if (flowId === "ERR_DIFF_PAYLOAD_409") { audit("op011 同幂等键不同包摘要", "PAYLOAD_CONFLICT / 409 冲突拦截"); return toast("导入未通过：相同提交编号对应的数据包内容发生了变化，系统已拦截以防误覆盖原数据。"); }
      if (flowId === "ERR_SCOPE_403") { audit("op011 越界对象或无权回传", "PERMISSION_DENIED / 403 越权拦截"); return toast("导入未通过：该数据包超出当前项目或业务域的授权范围，请联系管理员核查权限。"); }
      if (flowId === "ERR_DIGEST_422") { audit("op011 文件摘要校验失败", "EVIDENCE_DIGEST_MISMATCH / 422 摘要错拒收"); return toast("导入未通过：数据包文件完整性校验不符，可能存在传输损坏，请重新上传。"); }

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
      const recordOutcome = document.getElementById("import-outcome")?.value || "pass";
      const dynPrefix = `FLOW-${targetTask.id}-`;
      if (!pkg && flowId.startsWith(dynPrefix) && /^\d+$/.test(flowId.slice(dynPrefix.length))) {
        pkg = {
          taskId: targetTask.id, revision: targetTask.revision || "r1", tier: targetTask.tier,
          objectId: targetTask.objectId, objectVersion: targetObjVer,
          datasetId: targetTask.datasetId || "", caseSetId: targetTask.caseSetId || "",
          schemaVersion: "record-manifest/v2 · parser@v1.0", mappingVersion: "mapping@v1.0",
          sourceSystem: `${getObject(targetTask.objectId)?.name || "外部"} 专属回传流水线 v1.0`, sampleCount: 12,
          largeRef: `${targetTask.id}-${flowId.slice(dynPrefix.length)}-evidence.zip（内网直传）`,
          recordOutcome,
          digest: computeConfigHash({ objectId: `${targetTask.id}:${targetObjVer}:${targetTask.datasetId || ""}:${targetTask.caseSetId || ""}:${flowId}:${recordOutcome}` }),
        };
        state.flowManifests[flowId] = pkg;
      }
      if (!pkg) {
        audit("op011 缺少唯一流程号或未注册归属流程", "拒收（归属不明）");
        return toast("归属不明，拒收回传包（不默认挂最近流程）");
      }
      if (isTaskRevoked(pkg.taskId)) {
        audit(`op011 拒绝导入已撤权任务关联回传包 ${flowId}`, "PERMISSION_DENIED / 403 撤权拦截");
        return toast("该回传包对应的任务访问权限已撤销或未获授权，无法导入。");
      }
      const configMismatch = pkg.taskId !== targetTask.id ||
        pkg.objectId !== targetTask.objectId ||
        pkg.objectVersion !== targetObjVer ||
        pkg.tier !== targetTask.tier ||
        (pkg.datasetId && pkg.datasetId !== (targetTask.datasetId || "")) ||
        (pkg.caseSetId && pkg.caseSetId !== (targetTask.caseSetId || ""));
      if (configMismatch) {
        audit(`op011 错任务/错版本/错集回传拒收 ${flowId}`, `FLOW_OWNERSHIP_MISMATCH / 409 · 包固定归属 ${pkg.taskId}/${pkg.objectVersion}/${pkg.datasetId || "无"}/${pkg.caseSetId || "无"}，拒绝错挂至 ${targetTask.id}/${targetObjVer}/${targetTask.datasetId || "无"}/${targetTask.caseSetId || "无"}`);
        return toast(`导入未通过：该数据包（${flowId}）归属于 ${pkg.taskId}（${pkg.objectVersion} · ${pkg.datasetId || "无"}/${pkg.caseSetId || "无"}），与当前所选任务配置不一致，请选择匹配当前配置的新回传包。`);
      }
      if (state.evidenceImports.some((im) => im.flowId === flowId && im.taskId !== targetTaskId)) {
        audit(`op011 流程 ${flowId} 已被其他任务占用`, "FLOW_ALREADY_BOUND / 409 冲突拦截");
        return toast(`导入未通过：该流水号（${flowId}）已绑定到其他任务，不能重复挂载，请使用新的回传流水号。`);
      }
      if (state.evidenceImports.some((im) => im.taskId === targetTaskId && im.flowId === flowId)) {
        return toast("同包已受理或已归属原流程，不重复入评");
      }
      state.evidenceImports.unshift({
        id: `IMP-ZX-20261213-0${state.evidenceImports.length + 1}`,
        taskId: pkg.taskId, revision: pkg.revision, tier: pkg.tier, objectId: pkg.objectId,
        datasetId: pkg.datasetId || "", caseSetId: pkg.caseSetId || "",
        flowId, mappingVersion: pkg.mappingVersion, simulated: true, pending: true,
        schemaVersion: pkg.schemaVersion, sourceSystem: pkg.sourceSystem,
        objectVersion: pkg.objectVersion, sampleCount: pkg.sampleCount,
        largeRef: pkg.largeRef, digest: pkg.digest,
        recordOutcome: pkg.recordOutcome || recordOutcome || "pass",
        status: "已受理 · 待核验", importedAt: "2026-12-13 14:47",
      });
      audit(`op011 回传包已受理（${pkg.taskId} / ${pkg.objectVersion} / ${flowId}）`, "202 已受理 · 待核验");
      render(); toast(`已受理外部回传包（归属 ${pkg.taskId} / ${pkg.objectVersion} / ${pkg.datasetId || "无"} / ${pkg.caseSetId || "无"} / ${flowId}），请完成核验后再计入评测。`);
    };
    main.querySelectorAll("[data-verify-import]").forEach(button => {
      button.onclick = () => {
        const im = state.evidenceImports.find(row => row.id === button.dataset.verifyImport);
        if (!im?.pending || !im.flowId || !im.objectVersion || !im.schemaVersion || !im.mappingVersion || isTaskRevoked(im.taskId)) return;
        const tk = getTask(im.taskId);
        if (!tk || !ownsTask(tk, "evalOwner")) {
          audit(`越权核验 op011 外部回传包 ${im.id}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`您当前身份「${getRoleObj().name}」无权核验任务 ${im.taskId} 的回传包，请由该任务的评测负责人（${tk?.evalOwnerName || "林工"}）核验。`);
        }
        const tkVer = tk ? (tk.objectVersion || getObject(tk.objectId)?.swVersion || "") : "";
        if (!tk || (im.objectId && im.objectId !== tk.objectId) || (tkVer && im.objectVersion !== tkVer) || (im.tier && im.tier !== tk.tier) ||
            (im.datasetId && im.datasetId !== (tk.datasetId || "")) || (im.caseSetId && im.caseSetId !== (tk.caseSetId || ""))) {
          audit(`op011 核验阻断 ${im.id}`, `FLOW_OWNERSHIP_MISMATCH / 409 · 任务、对象版本或数据集/用例集归属不符（${im.taskId}/${im.objectVersion}/${im.datasetId}/${im.caseSetId}）`);
          return toast("核验未通过：该回传包与任务当前的对象版本、数据集或用例集不一致，请上传匹配当前配置的新回传包。");
        }
        if (state.demoFlags.simulateImportDigestError) return toast("摘要不符，禁止入评");
        im.pending = false;
        im.status = "核验通过（已入库评分）";
        if (tk && !tk.evidenceImportId) tk.evidenceImportId = im.id;
        audit(`op011 回传包 ${im.id} 核验通过`, `绑定任务 ${im.taskId} · ${im.objectVersion} · ${im.flowId}`);
        render(); toast(`回传包 ${im.id} 已核验通过并绑定至 ${im.taskId}！`);
      };
    });
    main.querySelectorAll("[data-recycle-from-run]").forEach((b) => {
      b.onclick = () => {
        const tk = getTask(b.dataset.recycleFromRun);
        const failSample = tk.samples.find((s) => s.currScore.includes("不通过"));
        if (failSample) openRecycleModal(tk.id, failSample.title);
      };
    });

    // Human Eval Actions (Batches + Assign + Spotcheck)
    main.querySelectorAll("[data-human-sub]").forEach((b) => { b.onclick = () => { state.humanSubTab = b.dataset.humanSub; render(); }; });
    main.querySelectorAll("[data-assign-r1]").forEach((sel) => {
      sel.onchange = (e) => {
        const hb = findHumanBatchByKeyOrId(sel.dataset.assignR1, sel.dataset.assignR1);
        if (!hb) return;
        if (isBatchTaskRevoked(hb)) {
          audit(`阻断已撤权任务修改一评指派 ${hb.id}（${hb.taskId}）`, "PERMISSION_DENIED / 403 阻断");
          render(); return toast("关联任务的访问权限已被撤销，无法调整评审员指派。");
        }
        hb.assignedRater1Id = e.target.value; render(); toast("已更新一评指派。");
      };
    });
    main.querySelectorAll("[data-assign-r2]").forEach((sel) => {
      sel.onchange = (e) => {
        const hb = findHumanBatchByKeyOrId(sel.dataset.assignR2, sel.dataset.assignR2);
        if (!hb) return;
        if (isBatchTaskRevoked(hb)) {
          audit(`阻断已撤权任务修改二评指派 ${hb.id}（${hb.taskId}）`, "PERMISSION_DENIED / 403 阻断");
          render(); return toast("关联任务的访问权限已被撤销，无法调整评审员指派。");
        }
        hb.assignedRater2Id = e.target.value; render(); toast("已更新二评指派。");
      };
    });
    main.querySelectorAll("[data-spot-ok]").forEach((b) => {
      b.onclick = () => {
        const hb = findHumanBatchByKeyOrId(b.dataset.spotOk, b.dataset.spotOk);
        if (!hb) return;
        if (isBatchTaskRevoked(hb)) {
          audit(`阻断已撤权任务人评抽检 ${hb.id}（${hb.taskId}）`, "PERMISSION_DENIED / 403 阻断");
          render(); return toast("关联任务的访问权限已被撤销，无法登记抽检结论。如需恢复，请联系平台管理员（张工）重新授权。");
        }
        if (!hb.rater1Id || (!hb.mode.includes("探索") && !hb.rater2Id)) {
          return toast("双盲评审尚未完成，暂时不能登记抽检结论。");
        }
        hb.spotCheckStatus = "抽检一致（周经理）"; render(); toast("已登记质审抽检一致。");
      };
    });
    main.querySelectorAll("[data-spot-reject]").forEach((b) => {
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
        hb.rater1Id = null; hb.rater1Verdict = null;
        hb.rater1 = `待第 ${hb.round} 轮一评重评（指派：${getRoleObj(hb.assignedRater1Id || "reviewer").name}）`;
        hb.rater2Id = null; hb.rater2Verdict = null;
        hb.rater2 = hb.mode.includes("探索") ? "探索单人" : `待第 ${hb.round} 轮二评重评（指派：${getRoleObj(hb.assignedRater2Id || "reviewer2").name}）`;
        hb.arbiterId = null; hb.arbiterName = null; hb.arbiterVerdict = null; hb.needArbitration = false;
        hb.lockedBy = null;
        hb.spotCheckStatus = `第 ${hb.round - 1} 轮打回重评（周经理 · 待第 ${hb.round} 轮重评）`;
        hb.state = `质审打回 · 待第 ${hb.round} 轮重评`;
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
    const btnNewHB = document.getElementById("btn-new-hb"); if (btnNewHB) btnNewHB.onclick = openNewHumanBatchModal;
    main.querySelectorAll("[data-open-hb-score]").forEach((b) => { b.onclick = () => openHumanScoreModal(b.dataset.openHbScore, b.dataset.hbKey); });
    main.querySelectorAll("[data-lock-hb]").forEach((b) => {
      b.onclick = () => {
        if (getRoleObj().id !== "qa_auditor") {
          audit(`越权锁定批次 ${b.dataset.lockHb}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("仅质量审核人（周经理）可以锁定人工评审批次，请切换身份后再操作。");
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
            tk.manualCaseDone = true;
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

    // Task Wizard Events
    const t = getActiveTaskObj();
    if (t && state.topModule === "eval" && state.evalTab === "tasks" && (state.activeTaskId || state.isCreatingDraft)) {
      const guardPlanOwner = (actionLabel) => {
        if (!ownsTask(t, "evalOwner")) {
          audit(`越权${actionLabel}任务 ${t.id}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
          toast(`您当前登录的身份「${getRoleObj().name}」无权${actionLabel}，请由该任务的评测负责人（${t.evalOwnerName}）编辑方案。`);
          return false;
        }
        return true;
      };
      const discardUncommittedReq = () => {
        if (t && t._editingReqCode !== undefined) delete t._editingReqCode;
      };
      const backBtn = document.getElementById("btn-back-task-list"); if (backBtn) backBtn.onclick = () => { discardUncommittedReq(); state.activeTaskId = null; state.isCreatingDraft = false; render(); };
      const revBtn = document.getElementById("btn-new-plan-rev");
      if (revBtn) revBtn.onclick = () => {
        if (!guardPlanOwner("基于冻结方案新建修订")) return;
        const cloned = JSON.parse(JSON.stringify(t));
        const root = t.id.split("-R")[0];
        let number = Number(t.revision.slice(1)) + 1;
        while (getTask(root + "-R" + number)) number++;
        cloned.id = root + "-R" + number;
        cloned.revision = "r" + number;
        cloned.name = `${t.name.split("（新修订")[0]}（新修订 ${cloned.revision}）`;
        cloned.historySnapshots = [...t.historySnapshots, ...t.snapshots];
        cloned.samples = []; cloned.snapshots = []; cloned.snapshotId = null;
        cloned.rescores = []; cloned.attempts = []; cloned.importVerifyRecords = []; cloned.evidenceImportId = null; cloned.consumedImportIds = []; cloned.supersededImportMap = {}; cloned.selectedImportId = null; cloned.runWaitReason = null; cloned.exploreRunAccessSnapshot = null;
        cloned.autoScoreAttempt = 0; cloned.lastRescoredSnapId = null;
        cloned.runSeq = 0; cloned.activeRunId = null; cloned.lastCompletedRunId = null; cloned.cancelledRunId = null; cloned.lastReconciledRunId = null; cloned.frozenSamplesManifest = null;
        cloned.manualCaseDone = false;
        cloned.cleanStatus = "未开始"; cloned.trialPassed = false; cloned.trialPassedHash = null; cloned.trialPassedFullDigest = null;
        clearConfirmations(cloned);
        clearSpecialAcceptance(cloned);
        cloned.verdictRuleVersion = null;
        resetAcceptance(cloned);
        const binding = state.taskBindings.find(b => b.taskId === t.id);
        if (binding) state.taskBindings.push({...binding,taskId:cloned.id});
        cloned.planStatus = "草稿";
        cloned.runStatus = "未开始";
        cloned.verdict = "待运行";
        cloned.bizConfirmed = false;
        cloned.techConfirmed = false;
        cloned.acceptanceDecision = null;
        const clearedRevRefs = sanitizeDraftAssetRefs(cloned);
        state.tasks.unshift(cloned);
        state.activeTaskId = cloned.id;
        state.wizardStep = 2;
        if (clearedRevRefs.length) {
          audit(`基于冻结任务 ${t.id} 新建修订 ${cloned.id} 自动清空不可新引用项`, clearedRevRefs.map((x) => `${x.kind}:${x.id}`).join("、"));
        }
        render();
        toast(clearedRevRefs.length
          ? `已创建新修订 ${cloned.id}（原冻结版本与历史快照只读保留）；来源配置中的不可新引用项（${clearedRevRefs.map((x) => x.id).join("、")}）已自动清空且未登记新引用，请在第②步重新选择可用版本。`
          : "已基于已冻结方案创建新修订（原冻结版本与历史快照只读保留，专项双盲与跨环境验收已清零）！");
      };
      main.querySelectorAll("[data-goto-step]").forEach((b) => { b.onclick = () => { state.wizardStep = Number(b.dataset.gotoStep); render(); }; });
      const prevBtn = document.getElementById("btn-wiz-prev"); if (prevBtn) prevBtn.onclick = () => { if (state.wizardStep > 1) { state.wizardStep--; render(); } };
      const nextBtn = document.getElementById("btn-wiz-next"); if (nextBtn) nextBtn.onclick = () => { if (state.wizardStep < 6) { state.wizardStep++; render(); } };
      const saveBtn = document.getElementById("btn-wiz-save"); if (saveBtn) saveBtn.onclick = () => { if (!guardPlanOwner("保存草稿")) return; saveDraftTaskIfNeeded(false); render(); };
      const doneBtn = document.getElementById("btn-wiz-done"); if (doneBtn) doneBtn.onclick = () => { discardUncommittedReq(); state.activeTaskId = null; state.isCreatingDraft = false; render(); };

      const bindOpenDupBtn = () => {
        const btnOpenDup = document.getElementById("btn-open-dup-req-task");
        if (btnOpenDup) btnOpenDup.onclick = () => {
          const dupId = btnOpenDup.dataset.dupTarget;
          discardUncommittedReq();
          state.isCreatingDraft = false;
          state.draftForm = null;
          state.activeTaskId = dupId;
          state.wizardStep = 1;
          render(); toast(`已放弃冲突草稿并显式打开原单「${dupId}」，请按原单配置重新准入。`);
        };
      };
      bindOpenDupBtn();
      const aiApply = document.getElementById("btn-step1-ai-apply");
      if (aiApply) aiApply.onclick = () => {
        if (!guardPlanOwner("采纳推荐套件")) return;
        const recId = aiApply.dataset.recSuite;
        const s = recId ? getSuite(recId) : null;
        if (!s || !canBind(s)) { render(); return; }
        const ok = applySuite(t, s);
        render();
        if (ok) toast(`已采纳 A5 推荐套件 ${s.id}。`);
      };
      const aiManual = document.getElementById("btn-step1-ai-manual");
      if (aiManual) aiManual.onclick = () => {
        if (!guardPlanOwner("切换手工装配")) return;
        t.suiteId = ""; clearConfirmations(t); t.acceptanceRuleModified = true; state.wizardStep = 2; render();
      };
      main.querySelectorAll("[data-set-tier]").forEach((c) => {
        c.onclick = () => selectTier(t, c.dataset.setTier);
      });
      const wName = document.getElementById("wiz-name"); if (wName) wName.oninput = (e) => { if (!guardPlanOwner("修改任务名称")) { e.target.value = t.name; return; } t.name = e.target.value; };
      const wTpl = document.getElementById("wiz-template"); if (wTpl) wTpl.onchange = (e) => {
        if (!guardPlanOwner("修改场景模板")) { render(); return; }
        t.template = e.target.value;
        if (t.template.includes("Office 文件生成")) {
          const s = getSuite("ST-OFFICE-GEN"); if (!canBind(s)) { render(); return; }
          applySuite(t, s);
        }
        render();
      };
      const wObjVer = document.getElementById("wiz-obj-ver"); if (wObjVer) wObjVer.onchange = (e) => { if (!guardPlanOwner("修改对象版本")) { render(); return; } t.objectVersion = e.target.value; clearConfirmations(t); render(); };
      const wReq = document.getElementById("wiz-req-code");
      if (wReq) {
        const updateInlineConflict = (val, emitAudit) => {
          const dup = findDuplicateReqTask(t, val);
          const slot = document.getElementById("wiz-req-conflict-slot");
          if (slot) {
            slot.innerHTML = renderDupReqAlertHtml(t, dup, val);
            bindOpenDupBtn();
          }
          if (dup && emitAudit) {
            audit(`同源需求冲突拦截 ${val.trim()}`, `与已有任务 ${dup.id} 同源，拒绝写入重复需求号`);
            toast(`同源需求冲突拦截：${val.trim()} 已归属任务 ${dup.id}，已阻断保存并展示配置差异！`);
          }
          return dup;
        };
        wReq.oninput = (e) => {
          if (!guardPlanOwner("修改需求编号")) { e.target.value = t.reqCode || ""; return; }
          const val = e.target.value;
          t._editingReqCode = val;
          updateInlineConflict(val, false);
        };
        wReq.onchange = (e) => {
          if (!guardPlanOwner("修改需求编号")) { render(); return; }
          const val = e.target.value;
          t._editingReqCode = val;
          updateInlineConflict(val, true);
        };
      }
      const wExec = document.getElementById("wiz-exec-mode"); if (wExec) wExec.onchange = (e) => { if (!guardPlanOwner("修改执行方式")) { render(); return; } t.executionMode = e.target.value; clearConfirmations(t); render(); };
      const btnFillAsset = document.getElementById("btn-step2-fill-asset");
      if (btnFillAsset) btnFillAsset.onclick = () => {
        if (!guardPlanOwner("跳转补齐资产")) return;
        state.returnToTaskDraft = { taskId: t.id, isCreating: state.isCreatingDraft, step: 2, label: t.name || t.id };
        state.topModule = "assets"; state.assetCat = "cases"; state.assetSub = "casesets";
        render(); toast("已暂存任务草稿并前往资产中心补齐，完成后点顶部蓝色返回条回到第②步！");
      };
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
      const btnGotoSpecP07 = document.getElementById("btn-goto-special-p07");
      if (btnGotoSpecP07) btnGotoSpecP07.onclick = () => {
        ensureSpecialHumanBatch(t);
        state.topModule = "eval"; state.evalTab = "human_eval"; state.humanSubTab = "batches";
        state.activeTaskId = null; state.isCreatingDraft = false;
        render(); toast(`已定位专项任务 ${t.id} 全量双盲评审批次，请完成陈工一评、李工二评与周经理锁定！`);
      };
      const btnSignCrossEnv = document.getElementById("btn-sign-special-cross-env");
      if (btnSignCrossEnv) btnSignCrossEnv.onclick = () => {
        const curRole = getRoleObj();
        if (curRole.id !== "admin" && curRole.id !== "qa_auditor") {
          audit(`越权签认专项任务 ${t.id} 跨环境联合验收（${curRole.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("仅平台管理员（张工）或质量审核人（周经理）可以签认跨环境联合验收，请切换身份后再操作。");
        }
        t.specialCrossEnvDone = true;
        t.specialCrossEnvBy = `${curRole.name}（${curRole.title}）`;
        t.specialCrossEnvTaskId = t.id;
        t.specialCrossEnvRevision = t.revision || "r1";
        t.specialCrossEnvDigest = computeFullConfigDigest(t);
        audit(`签认专项任务 ${t.id}（${t.revision}）跨环境联合验收通过`, curRole.name);
        render(); toast(`已记录 ${curRole.name} 针对 ${t.id} 当前配置的跨环境联合验收签认！`);
      };
      const btnGoCi = document.getElementById("btn-goto-ci-gate");
      if (btnGoCi) btnGoCi.onclick = () => { window.AI_EVAL_EXT_MODULE.getState().p08SelectedTaskId = t.id; navigateToPage("P08-UI-07"); };
      const btnDelSim = document.getElementById("btn-delivery-sim");
      if (btnDelSim) btnDelSim.onclick = () => {
        t.deliveryReceipt = "外部回调超时 → 已核实对端未收到 → 按原幂等键重推成功（质量快照未回滚）";
        audit(`核查并幂等重推报告交付 ${t.snapshotId}`, "已送达（质量结论未变）");
        render(); toast("已按 §9.3 核实回执并幂等重推，质量快照保持不变！");
      };

      const wObj = document.getElementById("wiz-object"); if (wObj) wObj.onchange = (e) => {
        if (!guardPlanOwner("切换被测对象")) { render(); return; }
        t.objectId = e.target.value; t.executorId = ""; const no = getObject(t.objectId);
        t.objectVersion = (no.versions || []).find((v) => v.status !== "RETIRED" && v.status !== "PENDING_APPROVAL")?.ver || no.swVersion;
        t.suiteId = ""; t.datasetId = state.datasets.find((d) => d.category === no.category && selectable(d))?.id || "";
        t.caseSetId = state.caseSets.find((c) => c.category === no.category && selectable(c))?.id || "";
        t.metricIds = state.metrics.filter((m) => m.category === no.category && selectable(m)).slice(0, 3).map((m) => m.id);
        t.bizInheritedFromSuite = false; t.bizConfirmed = false; render();
      };
      main.querySelectorAll("[data-pick-suite]").forEach((el) => {
        el.onclick = () => {
          if (!guardPlanOwner("选用套件")) return;
          const s = getSuite(el.dataset.pickSuite); if (!canBind(s)) { render(); return; }
          applySuite(t, s);
          render();
        };
      });
      const manBtn = document.getElementById("btn-manual-assemble"); if (manBtn) manBtn.onclick = () => { if (!guardPlanOwner("切换手动装配")) return; t.suiteId = ""; clearConfirmations(t); t.acceptanceRuleModified = true; state.wizardStep = 2; render(); };
      const s2Pick = document.getElementById("btn-step2-pick-suite"); if (s2Pick) s2Pick.onclick = () => { if (!guardPlanOwner("返回选用套件")) return; state.wizardStep = 1; render(); };
      const wDs = document.getElementById("wiz-dataset"); if (wDs) wDs.onchange = (e) => {
        if (!guardPlanOwner("更换数据集")) { render(); return; }
        t.datasetId = e.target.value;
        if (t.datasetId && Array.isArray(t.clearedRefsNotice)) t.clearedRefsNotice = t.clearedRefsNotice.filter((x) => x.kind !== "数据集");
        syncSuiteInheritance(t); render();
      };
      const wCs = document.getElementById("wiz-caseset"); if (wCs) wCs.onchange = (e) => {
        if (!guardPlanOwner("更换用例集")) { render(); return; }
        const pickedCs = getCaseSet(e.target.value);
        if (pickedCs && (retired(pickedCs) || isCaseSetQaSuspended(pickedCs))) {
          audit(`阻断绑定不可用用例集 ${pickedCs.id}`, isCaseSetQaSuspended(pickedCs) ? "QA_SPOT_FLAGGED / 409 拦截" : "ASSET_RETIRED / 409 拦截");
          toast(isCaseSetQaSuspended(pickedCs) ? "该用例集已被质量审核抽检退回复核，在评测负责人独立复核恢复前不可新绑定。" : "该用例集已停用，不可新绑定。");
          render();
          return;
        }
        t.caseSetId = e.target.value;
        if (t.caseSetId && Array.isArray(t.clearedRefsNotice)) t.clearedRefsNotice = t.clearedRefsNotice.filter((x) => x.kind !== "用例集");
        syncSuiteInheritance(t); render();
      };
      main.querySelectorAll("[data-toggle-metric]").forEach((cb) => {
        cb.onchange = () => {
          if (!guardPlanOwner("修改评测指标")) { render(); return; }
          const mid = cb.dataset.toggleMetric;
          t.metricIds = cb.checked ? [...new Set([...t.metricIds, mid])] : t.metricIds.filter((x) => x !== mid);
          syncSuiteInheritance(t);
          render();
        };
      });
      const executor = document.getElementById("wiz-executor");
      if (executor) executor.onchange = () => { if (!guardPlanOwner("更换执行器")) { render(); return; } t.executorId = executor.value; render(); };
      const wRule = document.getElementById("wiz-rule");
      if (wRule) wRule.onchange = (e) => {
        if (!guardPlanOwner("修改验收条件")) { render(); return; }
        t.acceptanceRule = e.target.value;
        syncSuiteInheritance(t);
        render();
      };
      const btnSkip = document.getElementById("btn-explore-skip-run"); if (btnSkip) btnSkip.onclick = () => {
        if (!guardPlanOwner("探索跳过试评")) return;
        const sv = saveDraftTaskIfNeeded(true);
        if (!sv) { render(); return toast("存在同源需求冲突，请先修改需求号或显式打开原单！"); }
        state.wizardStep = 5; render();
      };
      const btnGoImp = document.getElementById("btn-go-import-for-task");
      if (btnGoImp) btnGoImp.onclick = () => {
        if (!ownsTask(t, "evalOwner")) {
          audit(`越权从任务向导跳转导入回传包 ${t.id}（${getRoleObj().name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`您当前身份「${getRoleObj().name}」无权为任务 ${t.id} 导入或核验回传包，请由该任务的评测负责人（${t.evalOwnerName}）操作。`);
        }
        const sv = saveDraftTaskIfNeeded(true);
        if (!sv) { render(); return toast("存在同源需求冲突，请先修改需求号或显式打开原单！"); }
        state.importTargetTaskId = sv.id;
        state.topModule = "eval"; state.evalTab = "runs"; state.runsSub = "ledger";
        state.activeTaskId = null; state.isCreatingDraft = false;
        render(); toast(`已定位目标任务 ${sv.id}，请先导入并完成外部回传包核验。`);
      };
      const btnTrial = document.getElementById("btn-run-trial");
      if (btnTrial) btnTrial.onclick = () => {
        if (!guardPlanOwner("执行本地试评")) return;
        const dup = findDuplicateReqTask(t, t._editingReqCode !== undefined ? t._editingReqCode : t.reqCode);
        if (dup) { audit(`同源需求冲突阻断试评 ${t.reqCode}`, `DUPLICATE_REQ_CONFLICT · 已存在 ${dup.id}`); render(); return toast(`该需求编号已关联任务 ${dup.id}，请先修改需求编号后再执行试评。`); }
        const objBlock = getObjVersionBlockReason(t.objectId, t.objectVersion || getObject(t.objectId)?.swVersion, t.tier, t);
        if (objBlock) return toast(`试评阻断：${objBlock}`);
        if (isJudgeSuspendedForTask(t)) return toast("试评阻断：绑定裁判 SCR-OFFICE-GEN-JUDGE@v1.0 资格已暂停或过期！");
        if ((t.executionMode || "").includes("已有记录") && !hasVerifiedImportForTask(t)) return toast("试评阻断：请先完成匹配本任务的外部回传记录包核验！");
        if (!canBind(t)) return;
        t.trialPassed = true;
        t.trialPassedHash = computeConfigHash(t);
        t.trialPassedFullDigest = computeFullConfigDigest(t);
        t.trialPassedAuthState = (state.demoFlags.suiteSignerRevoked && t.suiteId) ? "revalidated_after_revoke" : "suite_valid";
        render(); toast("本地试评通过（已绑定完整配置摘要与当前授权状态）！");
      };
      function confirmPlan(owner, field) {
        const dup = findDuplicateReqTask(t, t._editingReqCode !== undefined ? t._editingReqCode : t.reqCode);
        if (dup) { render(); return toast(`该需求编号已关联任务 ${dup.id}，请先修改需求编号后再提交确认。`); }
        if (t.planStatus === "已冻结" || !ownsTask(t,owner) || !canBind(t)) return;
        syncSuiteInheritance(t);
        t.confirmationDigest = computeFullConfigDigest(t);
        t[field] = true;
        render();
      }
      const btnCB = document.getElementById("btn-confirm-biz");
      if (btnCB) btnCB.onclick = () => confirmPlan("bizOwner","bizConfirmed");
      const btnCT = document.getElementById("btn-confirm-tech");
      if (btnCT) btnCT.onclick = () => confirmPlan("evalOwner","techConfirmed");
      const btnCQA = document.getElementById("btn-confirm-qa");
      if (btnCQA) btnCQA.onclick = () => {
        const dup = findDuplicateReqTask(t, t._editingReqCode !== undefined ? t._editingReqCode : t.reqCode);
        if (dup) { render(); return toast(`该需求编号已关联任务 ${dup.id}，请先修改需求编号后再确认。`); }
        if (t.planStatus === "已冻结" || getRoleObj().id !== "qa_auditor" || !canBind(t)) return;
        syncSuiteInheritance(t);
        t.confirmationDigest = computeFullConfigDigest(t);
        t.qaConfirmed = true;
        audit(`周经理完成专项验证任务 ${t.id} 质审复核确认`, "成功");
        render(); toast("已记录周经理（质量审核人）专项复核确认！");
      };
      const btnFrz = document.getElementById("btn-freeze-plan");
      if (btnFrz) btnFrz.onclick = () => {
        syncSuiteInheritance(t);
        const dup = findDuplicateReqTask(t, t._editingReqCode !== undefined ? t._editingReqCode : t.reqCode);
        if (dup) {
          audit(`同源需求冲突阻断冻结 ${t.reqCode}`, `DUPLICATE_REQ_CONFLICT · 已存在任务 ${dup.id}，拒绝静默切换冻结原单`);
          render();
          return toast(`该需求编号已关联任务 ${dup.id}，系统不会覆盖原任务，请先修改需求编号后再冻结。`);
        }
        const objBlock = getObjVersionBlockReason(t.objectId, t.objectVersion || getObject(t.objectId)?.swVersion, t.tier, t);
        if (objBlock) return toast(`暂不能冻结：${objBlock}`);
        if (isJudgeSuspendedForTask(t)) return toast("当前任务绑定的评分裁判资格已暂停或过期，暂不能冻结方案。");
        if ((t.executionMode || "").includes("已有记录") && !hasVerifiedImportForTask(t)) return toast("暂不能冻结：请先导入并核验匹配本任务的外部回传记录包。");
        if (t.tier === "special" && !t.qaConfirmed) return toast("暂不能冻结：专项验证任务还需质量审核人（周经理）完成冻结前复核确认。");
        const suiteAuthRevoked = Boolean(state.demoFlags.suiteSignerRevoked && t.suiteId);
        if (suiteAuthRevoked && t.trialPassedAuthState !== "revalidated_after_revoke") {
          audit(`阻断授权失效后未重试评冻结 ${t.id}`, "SIGNER_AUTH_REVOKED");
          return toast("原套件签认人的授权已失效，之前的试评结果已作废，请返回第③步重新完成试评。");
        }
        if (!ownsTask(t,"evalOwner") || !canBind(t) || t.tier === "explore" || t.planStatus === "已冻结" ||
            !t.bizConfirmed || !t.techConfirmed || !t.trialPassed || t.trialPassedFullDigest !== computeFullConfigDigest(t) ||
            state.demoFlags.versionChanged) return;
        const expectedId = t.id;
        const sv = saveDraftTaskIfNeeded(true);
        if (!sv || sv.id !== expectedId) {
          render();
          return toast("冻结拦截：目标任务归属校验未通过，已阻断误冻结！");
        }
        sv.planStatus = "已冻结";
        sv.verdictRuleVersion = "V1.4 §5.3";
        if (sv.tier === "special") ensureSpecialHumanBatch(sv);
        audit(`冻结方案 ${sv.id}（对象版本 ${sv.objectVersion || getObject(sv.objectId)?.swVersion}）`, "已冻结只读");
        render(); toast(sv.tier === "special" ? "专项方案已冻结并已自动在 P07 创建全量双盲评审批次（完成双盲锁定＋跨环境联合验收后方可放行）！" : "方案已冻结（配置已只读保护）！");
      };

      // N-03 FIX: RECONCILING blocks new run & provides direct jump to reconciliation desk!
      const btnGoRec = document.getElementById("btn-goto-reconcile");
      if (btnGoRec) btnGoRec.onclick = () => { state.topModule = "admin"; state.adminOpen = true; state.adminTab = "ops"; render(); };
      const btnEntRun = document.getElementById("btn-enter-running");
      if (btnEntRun) btnEntRun.onclick = () => {
        if (!guardRunOwner("启动运行")) return;
        if (t.verdictRuleVersion === "V1.3") {
          audit(`阻断历史 V1.3 归档任务 ${t.id} 再次启动运行`, "LEGACY_ARCHIVE_READONLY / 409 阻断");
          return toast("历史 V1.3 归档冻结任务为只读，严禁再次启动或覆盖历史结论。");
        }
        if (t.tier !== "explore" && (t.executionMode || "").includes("已有记录")) {
          const code = hasSnapshot(t) ? "NO_NEW_IMPORT_PACKAGE / 409 阻断" : "IMPORT_MODE_NO_DIRECT_EXECUTION / 409 阻断";
          audit(`阻断外部已有记录任务 ${t.id} 虚构独立运行（已有回传包 ${t.evidenceImportId || "无"}）`, code);
          render();
          return toast(hasSnapshot(t)
            ? `外部已有记录模式禁止虚构新运行：已核验回传包 ${t.evidenceImportId} 已用于快照 ${t.snapshotId}，如需新出报请先导入并核验新的合规回传包。`
            : "外部已有记录接收模式不直接驱动被测对象执行，请完成回传包核验后直接生成评分快照。");
        }
        const dup = findDuplicateReqTask(t, t._editingReqCode !== undefined ? t._editingReqCode : t.reqCode);
        if (dup) { render(); return toast(`该需求编号与已有任务 ${dup.id} 重复，请先修改需求编号后再启动运行。`); }
        if (t.runStatus === "异常核查（RECONCILING）") return toast("上次取消运行仍有待核实的外部操作，请先完成异常对账后再启动新运行。");
        if (t.tier !== "explore" && isJudgeSuspendedForTask(t)) return toast("当前任务绑定的评分裁判资格已暂停或过期，暂不能启动运行。");
        if (t.tier !== "explore" && (t.executionMode || "").includes("已有记录") && !hasVerifiedImportForTask(t)) return toast("请先导入并核验匹配本任务的外部回传记录包，再启动运行。");
        if (t.tier === "special" && !t.qaConfirmed) return toast("专项验证任务还需质量审核人（周经理）完成冻结前复核确认，暂不能启动运行。");
        if (t.tier === "explore" && !canBind(t)) return;
        const sv = saveDraftTaskIfNeeded(true);
        if (!sv) { render(); return; }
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
        const isImportModeEarly = (t.executionMode || "").includes("已有记录");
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
        if (t.runStatus === "异常核查（RECONCILING）") return toast("上次取消运行仍有待核实的外部操作，请先完成异常对账后再完成运行。");
        if (t.tier !== "explore" && isJudgeSuspendedForTask(t)) return toast("当前任务绑定的评分裁判资格已暂停或过期，暂不能生成正式快照。");
        if (t.tier !== "explore" && isImportModeEarly && !hasVerifiedImportForTask(t)) return toast("请先导入并核验匹配本任务的外部回传记录包，再完成运行并生成报告。");
        if (t.tier === "special") {
          const gaps = getSpecialAcceptanceGaps(t);
          if (gaps.length) {
            audit(`阻断专项任务 ${t.id} 缺项完成放行`, `SPECIAL_ACCEPTANCE_INCOMPLETE · ${gaps.join("；")}`);
            return toast(`专项验收条件尚未齐备，暂不能完成放行：${gaps[0]}`);
          }
        }
        if (t.tier === "explore" && !canBind(t)) return;
        const sv = saveDraftTaskIfNeeded(true);
        if (!sv || (sv.tier !== "explore" && sv.planStatus !== "已冻结")) return;
        const isImportMode = (sv.executionMode || "").includes("已有记录");
        const isLegitRerun = sv.tier !== "explore" && ((Array.isArray(sv.snapshots) && sv.snapshots.length > 0) || (Array.isArray(sv.frozenSamplesManifest) && sv.frozenSamplesManifest.length > 0));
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
        sv.runStatus = "已完成";
        sv.runWaitReason = null;
        sv.cleanStatus = isImportMode ? "不适用（外部已有记录）" : "已清理";
        if (isLegitRerun) {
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
        } else if (sv.runFixture && sv.datasetId === "DS-OFFICE-GEN") {
          sv.samples = structuredClone(sv.runFixture);
        }
        if (!sv.samples.length) {
          sv.samples = [
            { id: "SMP-NEW-01", source: "数据集样本", title: "常规样本主链路验证", prevScore: "不通过", currScore: "通过", diffType: "fixed", validity: "有效", reason: "全部必测指标达标。", evidence: "运行回执 #RUN-NEW-01" },
            { id: "CASE-NEW-01", source: "用例集成员（自动）", title: "固定用例集回归检查", prevScore: "通过", currScore: "通过", diffType: "unchanged", validity: "有效", reason: "结构与事实全部通过。", evidence: "检查包回执 #CHK-NEW-01" },
          ];
          const manual = getCaseSet(sv.caseSetId)?.members.find(m => m.code === "CASE-OFF-002");
          if (manual && sv.tier !== "explore") {
            sv.manualCaseDone = false;
            sv.samples.push({id:manual.code, title:manual.title, source:"用例集成员（人工）", prevScore:"无"});
          }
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
          triggerType: isImportMode ? "import_package_verify" : "initial_run",
          incrementAutoAttempt: false,
          importFlowId: firstMatchedImp?.flowId || null,
          importVerifyId: firstVerifyId,
          importDigest: firstMatchedImp?.digest || null,
        });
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
      const btnProm = document.getElementById("btn-promote-formal");
      if (btnProm) btnProm.onclick = () => selectTier(t, "formal");
      const activeStep6Samples = (getTaskActiveRunRestriction(t) && Array.isArray(t.snapshots?.at(-1)?.samples)) ? t.snapshots.at(-1).samples : t.samples;
      main.querySelectorAll("[data-view-evidence]").forEach((b) => { b.onclick = () => openEvidenceModal(activeStep6Samples[Number(b.dataset.viewEvidence)]); });
      main.querySelectorAll("[data-recycle-sample]").forEach((b) => { b.onclick = () => openRecycleModal(t.id, activeStep6Samples[Number(b.dataset.recycleSample)].title); });
      const boundId = t.snapshotId;
      const exportBtn = document.getElementById("snapshot-export");
      if (exportBtn) exportBtn.onclick = () => exportSnapshot(t, boundId);
      main.querySelectorAll("[data-supplement]").forEach(b => {
        b.onclick = () => supplementEvidence(t,Number(b.dataset.supplement));
      });
      const btnAcc = document.getElementById("btn-save-acceptance");
      if (btnAcc) btnAcc.onclick = () => {
        if (getTaskActiveRunRestriction(t))
          return toast("当前任务存在未出报的新一轮运行，暂不可基于历史快照提交本轮业务验收。");
        if (!hasSnapshot(t) || isTaskRevoked(t.id) || boundId !== t.snapshotId || !ownsTask(t,"bizOwner"))
          return toast("快照或验收权限已变化，不能保存。");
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
        (t.acceptances ||= []).push({snapshotId:boundId,actor:t.acceptanceBy,decision:dec,note:t.acceptanceNote});
        audit("业务验收 " + boundId,dec);
        render(); toast(`已以 ${t.acceptanceBy} 身份保存验收：${t.acceptanceDecision}`);
      };
    }

    // Quality, Admin, Roadmap
    const btnJumpRM = document.getElementById("btn-jump-rm"); if (btnJumpRM) btnJumpRM.onclick = () => { state.topModule = "roadmap"; render(); };
    const btnBindNew = document.getElementById("btn-open-bind-new"); if (btnBindNew) btnBindNew.onclick = () => openBindMembersModal(0);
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
    main.querySelectorAll("[data-resolve-rec]").forEach((b) => {
      b.onclick = () => {
        const rec = state.opsReconcile[Number(b.dataset.resolveRec)];
        rec.state = "已核清";
        if (rec.taskId) {
          const tk = getTask(rec.taskId);
          if (tk) {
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
    main.querySelectorAll("[data-release-lease]").forEach((b) => {
      b.onclick = () => {
        const l = state.opsLeases[Number(b.dataset.releaseLease)];
        l.isolated = false; l.cleanStatus = "已清理"; l.owner = "空闲（已核验释放）"; render();
      };
    });
    const rmMod = document.getElementById("rm-mod"); if (rmMod) rmMod.onchange = (e) => { state.roadmapFilterMod = e.target.value; render(); };
    const rmStatus = document.getElementById("rm-status"); if (rmStatus) rmStatus.onchange = (e) => { state.roadmapFilterStatus = e.target.value; render(); };
    if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.bindEvents(main, extCtx());
  }

  function render() {
    if (window.AI_EVAL_EXT_MODULE && typeof window.AI_EVAL_EXT_MODULE.reconcileDrafts === "function") {
      window.AI_EVAL_EXT_MODULE.reconcileDrafts(extCtx());
    }
    renderSidebar();
    renderTopbar();
    renderAiSidebar();
    renderDemoDrawer();

    const main = document.getElementById("main-content");
    switch (state.topModule) {
      case "overview": main.innerHTML = renderOverview(); break;
      case "eval": main.innerHTML = renderEvalModule(); break;
      case "assets": main.innerHTML = renderAssetsModule(); break;
      case "quality": main.innerHTML = renderQualityModule(); break;
      case "admin": main.innerHTML = renderAdminModule(); break;
      case "roadmap": main.innerHTML = renderRoadmap(); break;
      default: main.innerHTML = renderOverview();
    }
    bindViewEvents();
    main.querySelectorAll("[data-impact]").forEach(btn => {
      btn.onclick = event => { event.stopPropagation(); showImpact(btn.dataset.impact); };
    });
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-backdrop").classList.add("hidden");
  }

  function init() {
    document.getElementById("role-select").addEventListener("change", (e) => { state.currentRole = e.target.value; render(); });
    document.getElementById("btn-notifs").addEventListener("click", () => { document.getElementById("notif-panel").classList.toggle("hidden"); });
    document.getElementById("btn-ai-toggle").addEventListener("click", () => { state.aiSidebarOpen = !state.aiSidebarOpen; render(); });
    document.getElementById("btn-close-ai").addEventListener("click", () => { state.aiSidebarOpen = false; render(); });
    document.getElementById("chk-ai-enabled").addEventListener("change", (e) => { state.aiEnabled = e.target.checked; render(); toast(state.aiEnabled ? "已启用 B1 资产 AI 辅助" : "已关闭 AI 辅助（手动降级模式）"); });
    document.getElementById("btn-demo-drawer").addEventListener("click", () => { document.getElementById("demo-drawer").classList.remove("hidden"); });
    document.getElementById("btn-reset-demo").addEventListener("click", () => { state = createInitialState(); if (window.AI_EVAL_EXT_MODULE) window.AI_EVAL_EXT_MODULE.reset(); render(); toast("已恢复默认演示数据。"); });
    document.getElementById("btn-nav-roadmap").addEventListener("click", () => { state.topModule = "roadmap"; closeMobileSidebar(); render(); });
    document.querySelectorAll("[data-close]").forEach((el) => { el.addEventListener("click", () => { document.getElementById(el.dataset.close).classList.add("hidden"); }); });
    document.getElementById("modal-backdrop").addEventListener("click", closeModal);
    document.getElementById("btn-mobile-nav").addEventListener("click", () => {
      const sb = document.getElementById("sidebar");
      const bd = document.getElementById("sidebar-backdrop");
      bd.classList.toggle("hidden", !sb.classList.toggle("open"));
    });
    document.getElementById("sidebar-backdrop").addEventListener("click", closeMobileSidebar);
    render();
  }

  window.addEventListener("DOMContentLoaded", init);
})();
