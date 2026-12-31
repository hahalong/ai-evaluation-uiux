/* AI 评测平台 · 全链路「3 分钟自助开测」高保真交互原型逻辑（V1.2-R2 · AIEV-429 / AIEV-432）
 * 严格约束：零 #hex 硬编码、顶层 PageHeader、左栏 4+3、纯本地 curl 解析（含 -u 剥离、零 OpenAPI URL 拉取）、
 * 非对称凭据托管零末 4 位明文、左改右脏降级（含 SYNC_PAUSED 恢复防绕过）、502/503 同步暂停三态与 202 急停中间态、
 * SECURITY_ADMIN 专属出口策略与完整反 SSRF 弹窗校验、AIEV-423/424 跨路由同源鉴权与作用域强隔离。
 */
(function () {
  "use strict";

  const SESSION_KEY = "aiev432_dev_session_v1";
  const STATIC_JSONPATH_RE = /^\$(\.[A-Za-z0-9_-]+|\[\d+\])+$/;
  const HIGH_RISK_PORTS = new Set([
    22, 23, 25, 53, 111, 135, 139, 445, 2375, 2376,
    3306, 5432, 5672, 6379, 9000, 9001, 9200, 11211, 15672, 27017
  ]);
  const HARD_BLOCKED_HOSTS = new Set([
    "169.254.169.254", "localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]",
    "metadata.google.internal", "api", "eval-api", "postgres", "pg",
    "redis", "rabbitmq", "minio", "worker", "worker-api", "adapter-gateway", "gateway"
  ]);

  const PROJECTS = {
    ALL: { id: "ALL", name: "全部项目（含未归属项目）", short: "全部项目", baseplateReady: true },
    UNASSIGNED: { id: "UNASSIGNED", name: "未归属项目（本人个人隔离槽位）", short: "未归属项目", baseplateReady: true },
    "PRJ-CS-01": { id: "PRJ-CS-01", name: "智能客服平台（PRJ-CS-01）", short: "智能客服平台", baseplateReady: true },
    "PRJ-CAR": { id: "PRJ-CAR", name: "车载语音大模型评测（PRJ-CAR）", short: "车载语音评测", baseplateReady: true },
    "PRJ-EMPTY-01": { id: "PRJ-EMPTY-01", name: "新立项空项目（PRJ-EMPTY-01 · 0 资产）", short: "新立项空项目", baseplateReady: false }
  };

  const ROLES = {
    TECH_EVAL: { id: "TECH_EVAL", label: "研发/测试成员（TECHNICAL + EVALUATOR）", isSecurityAdmin: false, isReadonlyViewer: false, isUnauthorized: false },
    SECURITY_ADMIN: { id: "SECURITY_ADMIN", label: "安全管理员（SECURITY_ADMIN）", isSecurityAdmin: true, isReadonlyViewer: false, isUnauthorized: false },
    READONLY_VIEWER: { id: "READONLY_VIEWER", label: "协看同事（AIEV-424 只读协看人）", isSecurityAdmin: false, isReadonlyViewer: true, isUnauthorized: false },
    UNAUTHORIZED: { id: "UNAUTHORIZED", label: "无权第三人（验证 404 隔离）", isSecurityAdmin: false, isReadonlyViewer: false, isUnauthorized: true }
  };

  const PROTOCOL_TEMPLATES = {
    generic_http_sse: {
      id: "generic_http_sse",
      name: "通用 HTTP / SSE 对话",
      driver: "generic_http_sse",
      badge: "Phase 1 新增通用驱动 · officeagent_sse 冻结不动",
      method: "POST",
      format: "multipart/form-data",
      slot: "query = {{prompt}}",
      jsonPath: "$.delta.content",
      sampleUrl: "http://10.0.10.25:8080/v1/chat/stream",
      authScheme: "Bearer Token",
      headerName: "Authorization"
    },
    openai_compat: {
      id: "openai_compat",
      name: "OpenAI 兼容接口",
      driver: "generic_http_sse",
      badge: "自动映射 /v1/chat/completions",
      method: "POST",
      format: "application/json",
      slot: "messages[0].content = {{prompt}}",
      jsonPath: "$.choices[0].delta.content",
      sampleUrl: "https://llm-gateway.internal.example/v1/chat/completions",
      authScheme: "Bearer Token",
      headerName: "Authorization"
    },
    feishu_aily: {
      id: "feishu_aily",
      name: "飞书 Aily 应用协议",
      driver: "generic_http_sse",
      badge: "声明式预设 · 自动填充会话槽位",
      method: "POST",
      format: "application/json",
      slot: "input.text = {{prompt}}",
      jsonPath: "$.data.answer.text",
      sampleUrl: "https://aily-proxy.internal.example/v1/messages",
      authScheme: "自定义请求头",
      headerName: "X-Aily-App-Token"
    },
    external_http_runner: {
      id: "external_http_runner",
      name: "外部协议执行器（Ripple）",
      driver: "external_http_runner",
      badge: "异步任务协议 · 零平台代码",
      method: "POST",
      format: "application/json",
      slot: "payload.prompt = {{prompt}}",
      jsonPath: "$.result.output_text",
      sampleUrl: "https://runner-bridge.internal.example/api/v1/invoke",
      authScheme: "自定义请求头",
      headerName: "X-Runner-Key"
    }
  };

  // 7 大类 / 9 项 SYSTEM_BUILTIN 内置资产稳定键（对齐 AIEV-429 V1.2 §3.3.A 与 AIEV-433 V1.0 §3.1）
  const SYSTEM_BUILTIN_BASEPLATE = [
    { key: "executor", label: "① 默认通用执行器（2 项）", value: "builtin-generic-http-sse-executor / builtin-external-http-runner", hash: "sha256:9f2c81a4" },
    { key: "adapter", label: "② 默认适配器与映射（2 项：适配器 + 映射组）", value: "builtin-http-sse-adapter + builtin-chat/openai/sse-mapping", hash: "sha256:4d7e10b8" },
    { key: "environment", label: "③ 默认隔离运行环境（1 项）", value: "builtin-controlled-sandbox-env", hash: "sha256:7b1a55c2" },
    { key: "validation_suite", label: "④ 内置连通试问验证套件与校验项（1 项）", value: "builtin-quick-probe-suite + quick-probe-check（解开 validations.py:143 阻塞）", hash: "sha256:2e6f90d1" },
    { key: "engine_binding", label: "⑤ 默认自动执行引擎绑定（1 项）", value: "builtin-generic-http-engine-binding（解开 plans.py:1519 阻塞）", hash: "sha256:8c3b14e9" },
    { key: "metric_scorer", label: "⑥ 默认连通采集指标与评分器（1 项组合）", value: "builtin-response-availability-metric + scorer（含 SYSTEM_BUILTIN 资格）", hash: "sha256:5a0d72f3" },
    { key: "smoke_dataset", label: "⑦ 示例安全探索数据集（1 项）", value: "快速冒烟示例集（3 条无敏感只读短问句 · EXPLORE_READY）", hash: "sha256:1c4e88a7" }
  ];

  const EXPLORE_SIX_GATES = [
    { id: "G1", name: "角色分工门禁", explore: "项目成员默认同持 TECHNICAL + EVALUATOR（不含 SECURITY_ADMIN / BUSINESS / QUALITY_REVIEWER）", formal: "严格分角色分工与双签独立性" },
    { id: "G2", name: "op014 验证套件门禁", explore: "一键试问 Facade 自动绑定内置 builtin-quick-probe-suite", formal: "强校验已发布 PUBLISHED suite VersionRef" },
    { id: "G3", name: "ACCESS 资格门禁", explore: "存在匹配当前 scope_hash 的最近一次技术试问成功事实即放行", formal: "强查 QUALITY_REVIEWER 独立签发 VALID 资格" },
    { id: "G4", name: "BUSINESS 负责人与需求确认", explore: "免填 business_owner_id（标记 EXPLORE_SELF_INITIATED），豁免需求确认", formal: "强制填写 BUSINESS 角色负责人并校验需求确认" },
    { id: "G5", name: "op155 task_binding 与凭据门禁", explore: "严守 eval_api 禁写 policy schema：本人 EXPLORE_ONLY + 本人托管凭据自放行并写 ops.audit_event", formal: "100% 强校验 policy.permission_grant 与 task_binding(ACTIVE)" },
    { id: "G6", name: "执行底座资格与台账读鉴权", explore: "预置 SYSTEM_BUILTIN 引擎绑定与评分器；允许任务 owner_id 与 AIEV-424 有效只读协看读取，无权返 404", formal: "严格执行项目/对象授权矩阵与密级投影" }
  ];

  function loadSession() {
    try {
      const raw = window.sessionStorage.getItem(SESSION_KEY);
      if (!raw) return { role: "TECH_EVAL", project: "PRJ-CS-01" };
      const parsed = JSON.parse(raw);
      return {
        role: ROLES[parsed.role] ? parsed.role : "TECH_EVAL",
        project: PROJECTS[parsed.project] ? parsed.project : "PRJ-CS-01"
      };
    } catch (_e) {
      return { role: "TECH_EVAL", project: "PRJ-CS-01" };
    }
  }

  function saveSession(role, project) {
    try {
      // 仅持久化非敏感 UI 身份标识 {role, project}，严禁写入任何 token/password/secret
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ role, project }));
    } catch (_e) {
      // ignore storage failure in restricted contexts
    }
  }

  function simpleHash8(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0).toString(16).padStart(8, "0")).slice(0, 8);
  }

  function nowTimeStr() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const initialSession = loadSession();
  const initialTargetProject = initialSession.project === "ALL" ? "UNASSIGNED" : initialSession.project;

  const state = {
    route: "#/objects/connect",
    role: initialSession.role,
    project: initialSession.project,
    adminNavExpanded: true,
    assetsSubTab: "connect", // connect | datasets
    opsSubTab: "overview",   // overview | egress (SECURITY_ADMIN only)
    opsForbiddenNotice: "",
    mobileNavOpen: false,

    // P02 Connect Form State (credential handle dynamically matches initialTargetProject)
    connect: {
      targetProject: initialTargetProject,
      tier: "EXPLORE", // EXPLORE | FORMAL
      name: "示例智能体（内网后端 API）",
      version: "v2026.12.31-r1",
      objectType: "AGENT", // AGENT | MODEL
      prodRestricted: false,
      templateId: "generic_http_sse",
      addressMode: "WHITELIST", // WHITELIST | TRANSPARENT_HANDLE
      endpointUrl: "http://10.0.10.25:8080/v1/chat/stream",
      transparentHandle: "handle://prod-safe-gateway/agent-chat-ro",
      method: "POST",
      format: "multipart/form-data",
      slot: "query = {{prompt}}",
      jsonPath: "$.delta.content",
      jsonPathError: "",
      authScheme: "Bearer Token",
      headerName: "Authorization",
      formalMode: "SELF_HOSTED", // SELF_HOSTED | MANAGED_BLACKBOX
      buildSha256: "",
      blackboxDeclared: false,
      credential: {
        status: "ACTIVE", // ACTIVE | REVOKED | NONE
        handle: `secret://project/${initialTargetProject}/cred-agent-api`,
        updatedAt: "18:20",
        digestPrefix: "sha256:a1b2c3d4",
        accessProfileVersion: "ap-v1",
        refCount: 2,
        ownerScopedPersonal: initialTargetProject === "UNASSIGNED"
      }
    },

    // Right Probe Console State
    probe: {
      prompt: "你好，请用一句话介绍你能帮我做什么。",
      status: "IDLE", // IDLE | RUNNING | PASSED | FAILED | DIRTY | RATE_LIMITED | SYNC_PAUSED
      probedScopeHash: "",
      inflightScopeHash: "",
      lastRefreshAt: "18:20:05",
      latencyMs: 1820,
      attemptNo: 1,
      httpStatus: 200,
      sseFrames: 14,
      replyText: "",
      errorCode: "",
      errorTitle: "",
      errorDetail: "",
      simNextOutcome: "SUCCESS" // SUCCESS | TIMEOUT_503 | RATE_429 | POLL_503
    },

    // P01 Datasets & Searchable Picker State
    datasets: [
      {
        id: "DS-BUILTIN-SMOKE",
        name: "快速冒烟示例集（内置 3 条）",
        state: "EXPLORE_READY",
        count: 3,
        hasGroundTruth: false,
        contentHash: "sha256:1c4e88a7",
        project: "ALL",
        pinned: true,
        tags: ["内置底座", "无敏感只读"],
        items: [
          { q: "你好，请用一句话介绍你能帮我做什么。", exp: "" },
          { q: "请将「服务 SLA 为 99.9%」改写为面向业务同事的一句通俗说明。", exp: "" },
          { q: "列出接口联调前最需要确认的 3 项基本信息。", exp: "" }
        ]
      },
      {
        id: "DS-EXP-LONG-68",
        name: "客服长对话回归摸底集（68 条 · 测试超限抽样）",
        state: "EXPLORE_READY",
        count: 68,
        hasGroundTruth: false,
        contentHash: "sha256:7f91c20e",
        project: "PRJ-CS-01",
        pinned: false,
        tags: ["探索摸底", "超限样本"],
        items: [
          { q: "订单超时未发货时，系统标准安抚口径是什么？", exp: "" },
          { q: "用户询问发票开具时效与抬头修改流程。", exp: "" },
          { q: "售后退换货运费承担规则与异常处理说明。", exp: "" }
        ]
      },
      {
        id: "DS-PUB-CS-V2",
        name: "客服核心问答正式基准集（V2.0 · 24 条）",
        state: "PUBLISHED",
        count: 24,
        hasGroundTruth: true,
        contentHash: "sha256:5b3d4a91",
        project: "PRJ-CS-01",
        pinned: false,
        tags: ["双签正式", "含标准答案"],
        items: [
          { q: "查询 7 天无理由退换货条件。", exp: "商品完好且签收 7 日内支持申请。" },
          { q: "如何联系人工服务窗口？", exp: "工作日 09:00-21:00 输入「转人工」。" }
        ]
      }
    ],
    assetSearchQuery: "",
    selectedSourceDatasetId: "DS-BUILTIN-SMOKE",
    schema422Demo: {
      active: false,
      fieldPath: "observability.log_channel",
      fieldLabel: "可观测日志通道（observability.log_channel）",
      reason: "不能为空且必须选择脱敏摘要通道（已拆离原 422 错配文案，不再误报「本集还没有用例」）。"
    },

    // P04 / P08 Explore Runs & Result Page State
    activeRunId: "FLOW-EXP-001",
    runs: [
      {
        taskId: "TASK-EXP-2026-01",
        flowId: "FLOW-EXP-001",
        taskName: "示例智能体 · 快速探索 · 12-31 18:20",
        project: "UNASSIGNED",
        ownerName: "当前研发/测试成员",
        objectName: "示例智能体（内网后端 API）",
        objectVersion: "v2026.12.31-r1",
        accessProfileVersion: "ap-v1",
        prodRestricted: false,
        datasetName: "快速冒烟示例集（内置 3 条）",
        datasetState: "EXPLORE_READY",
        sampleTotal: 3,
        sampledDeterministically: false,
        showAllRecords: false,
        checkMode: "仅采集回复与连通可用性（SYSTEM_BUILTIN）",
        credentialHandle: "secret://project/UNASSIGNED/cred-agent-api",
        credentialDigest: "sha256:a1b2c3d4",
        pollState: "TERMINAL", // ACTIVE | SYNC_PAUSED | TERMINAL
        terminalStatus: "COMPLETED", // RUNNING | CANCEL_REQUESTED | COMPLETED | CANCELLED | ERROR
        stageIndex: 5, // 0..5
        lastRefreshAt: "18:21:14",
        sharedPeers: [
          { id: "peer-1", name: "协同测试同事 A（飞书站内）", active: true }
        ],
        records: [
          {
            seq: 1,
            prompt: "你好，请用一句话介绍你能帮我做什么。",
            reply: "你好！我是示例智能体助手，可以协助查询业务操作规范、知识库问答与日常工单分类。",
            latencyMs: 1420,
            status: "SUCCESS",
            attemptNo: 1,
            scorerSummary: "连通可用（HTTP 200 · SSE 12 帧 · 非空正文）",
            httpStatus: 200
          },
          {
            seq: 2,
            prompt: "请将「服务 SLA 为 99.9%」改写为面向业务同事的一句通俗说明。",
            reply: "通俗来说，这项服务全年绝大多数时间都保持稳定可用，平均每月不可用时长不超过约 43 分钟。",
            latencyMs: 1680,
            status: "SUCCESS",
            attemptNo: 1,
            scorerSummary: "连通可用（HTTP 200 · SSE 16 帧 · 非空正文）",
            httpStatus: 200
          },
          {
            seq: 3,
            prompt: "列出接口联调前最需要确认的 3 项基本信息。",
            reply: "联调前建议确认：1）白名单放行的目标地址与端口；2）请求体格式与问句槽位字段；3）鉴权凭据托管句柄与回复抽取路径。",
            latencyMs: 1910,
            status: "SUCCESS",
            attemptNo: 1,
            scorerSummary: "连通可用（HTTP 200 · SSE 19 帧 · 非空正文）",
            httpStatus: 200
          }
        ]
      }
    ],

    // P15 Egress Allowlist Rules (ops.egress_allowlist)
    egressRules: [
      {
        id: "WL-01",
        protocol: "https",
        host: "llm-gateway.internal.example",
        port: "443",
        pathPrefix: "/v1/",
        purpose: "内网大模型推理网关（OpenAI 兼容）",
        status: "ACTIVE",
        updatedAt: "2026-12-30 14:10",
        approvedBy: "SECURITY_ADMIN"
      },
      {
        id: "WL-02",
        protocol: "https",
        host: "aily-proxy.internal.example",
        port: "443",
        pathPrefix: "/v1/messages",
        purpose: "飞书 Aily 受控内网代理出口",
        status: "ACTIVE",
        updatedAt: "2026-12-30 16:40",
        approvedBy: "SECURITY_ADMIN"
      },
      {
        id: "WL-03",
        protocol: "http",
        host: "10.0.10.25",
        port: "8080",
        pathPrefix: "/v1/chat/",
        purpose: "内网测试集群示例智能体（明文 HTTP 窄授权）",
        status: "ACTIVE",
        updatedAt: "2026-12-31 10:15",
        approvedBy: "SECURITY_ADMIN"
      },
      {
        id: "WL-04",
        protocol: "https",
        host: "runner-bridge.internal.example",
        port: "443",
        pathPrefix: "/api/v1/",
        purpose: "外部协议执行器（Ripple 桥接入口）",
        status: "ACTIVE",
        updatedAt: "2026-12-31 11:05",
        approvedBy: "SECURITY_ADMIN"
      }
    ],

    baseplateProvisionLog: []
  };

  function isHardBlockedHost(hostRaw) {
    const host = String(hostRaw || "").trim().toLowerCase();
    if (!host) return false;
    const baseHost = host.split("/")[0];
    if (HARD_BLOCKED_HOSTS.has(baseHost)) return true;
    if (baseHost.endsWith(".localhost")) return true;
    if (baseHost.startsWith("127.") || baseHost.startsWith("169.254.") || baseHost.startsWith("0.")) return true;
    return false;
  }

  function computeConnectScopeHash() {
    const c = state.connect;
    return simpleHash8([
      c.targetProject,
      c.tier,
      c.name,
      c.version,
      c.templateId,
      c.addressMode,
      c.addressMode === "WHITELIST" ? c.endpointUrl : c.transparentHandle,
      c.method,
      c.format,
      c.slot,
      c.jsonPath,
      c.authScheme,
      c.headerName,
      c.credential.accessProfileVersion,
      c.credential.status,
      c.prodRestricted ? "1" : "0"
    ].join("|"));
  }

  function matchSingleUrlWhitelist(urlStr) {
    // 严格只读字符串/CIDR 匹配：零 DNS/TCP 外连，绝不返回全量规则列表，仅返回命中状态与规则编号
    let parsed;
    try {
      parsed = new URL(urlStr.trim());
    } catch (_e) {
      return { validUrl: false, matched: false, ruleId: null, reason: "URL 格式不合法，请输入完整 http:// 或 https:// 地址" };
    }
    const host = parsed.hostname.toLowerCase();
    if (isHardBlockedHost(host)) {
      return { validUrl: true, matched: false, ruleId: null, hardBlocked: true, reason: `命中不可覆盖硬黑名单（${host}），严禁访问元数据服务、回环地址或平台内部组件` };
    }
    const proto = parsed.protocol.replace(":", "").toLowerCase();
    const port = parsed.port || (proto === "https" ? "443" : "80");
    const pathname = parsed.pathname || "/";
    for (const rule of state.egressRules) {
      if (rule.status !== "ACTIVE") continue;
      if (rule.protocol === proto && rule.host.toLowerCase() === host && String(rule.port) === String(port) && pathname.startsWith(rule.pathPrefix)) {
        return { validUrl: true, matched: true, ruleId: rule.id, protocol: proto, host, port, pathname };
      }
    }
    return { validUrl: true, matched: false, ruleId: null, protocol: proto, host, port, pathname, reason: "未命中安全管理员出口白名单" };
  }

  function evaluateConnectReadiness() {
    const c = state.connect;
    const targetProjMeta = PROJECTS[c.targetProject] || PROJECTS.UNASSIGNED;
    const baseplateReady = Boolean(targetProjMeta.baseplateReady);
    const nameOk = c.name.trim().length > 0;
    const versionOk = c.version.trim().length > 0;
    const transparentOk = c.addressMode !== "TRANSPARENT_HANDLE" || /^handle:\/\/\S+$/.test(c.transparentHandle.trim());
    const headerOk = c.authScheme === "无鉴权" || c.headerName.trim().length > 0;
    const requiredFieldsOk = nameOk && versionOk && transparentOk && headerOk;
    const jsonPathOk = !c.jsonPathError && STATIC_JSONPATH_RE.test(c.jsonPath.trim());
    const wlCheck = c.addressMode === "WHITELIST" ? matchSingleUrlWhitelist(c.endpointUrl) : { validUrl: true, matched: true, ruleId: "TRANSPARENT_HANDLE" };
    const egressOk = c.addressMode === "TRANSPARENT_HANDLE" || wlCheck.matched;

    const credMissing = c.authScheme !== "无鉴权" && c.credential.status === "NONE";
    const credRevoked = c.authScheme !== "无鉴权" && c.credential.status === "REVOKED";
    const credOk = !credMissing && !credRevoked;

    const currentScopeHash = computeConnectScopeHash();
    const probePassed = state.probe.status === "PASSED" && state.probe.probedScopeHash === currentScopeHash;

    let exploreBlocker = null;
    if (!baseplateReady) {
      exploreBlocker = { code: "409 BASEPLATE_NOT_READY", message: `目标项目「${targetProjMeta.short}」尚未初始化 SYSTEM_BUILTIN 默认底座，请联系 SECURITY_ADMIN 在「安全出口策略」一键补齐。` };
    } else if (!requiredFieldsOk) {
      exploreBlocker = { code: "422 SCHEMA_INVALID", message: "被测对象必填项（名称、固定版本号、透明句柄或鉴权 Header 名）不完整。" };
    } else if (!jsonPathOk) {
      exploreBlocker = { code: "422 SCHEMA_INVALID", message: "回复抽取路径未通过受限静态 JSONPath 正则校验。" };
    } else if (!egressOk) {
      exploreBlocker = { code: "403 EGRESS_BLOCKED", message: `目标地址未命中安全出口白名单：${wlCheck.reason || ""}` };
    } else if (credRevoked) {
      exploreBlocker = { code: "403 CREDENTIAL_REVOKED", message: `当前接入凭据（${c.credential.handle}）已被吊销，请先在 /objects/connect 替换并重测。` };
    } else if (credMissing) {
      exploreBlocker = { code: "422 CREDENTIAL_REQUIRED", message: "当前对象尚未录入加密托管凭据（或移交正式项目后已强制剥离个人凭据），请先在 /objects/connect 录入新凭据并试问通过。" };
    } else if (!probePassed) {
      exploreBlocker = { code: "409 ACCESS_PROBE_REQUIRED", message: "未满足 G3 放行门禁：当前接入配置（scope_hash）尚未完成有效试问或配置已修改待重测，请先完成一键试问通过。" };
    }

    return {
      targetProjMeta,
      baseplateReady,
      nameOk,
      versionOk,
      transparentOk,
      headerOk,
      requiredFieldsOk,
      jsonPathOk,
      wlCheck,
      egressOk,
      credMissing,
      credRevoked,
      credOk,
      currentScopeHash,
      probePassed,
      canStartExplore: !exploreBlocker,
      exploreBlocker
    };
  }

  function filterDatasetsByScope(scopeId) {
    return state.datasets.filter((d) => d.project === "ALL" || scopeId === "ALL" || d.project === scopeId);
  }

  function filterRunsByScope(scopeId) {
    return state.runs.filter((r) => scopeId === "ALL" || r.project === scopeId);
  }

  function toast(msg, kind) {
    const wrap = document.getElementById("toast-wrap");
    if (!wrap) return;
    const el = document.createElement("div");
    el.className = `toast ${kind || ""}`.trim();
    el.textContent = msg;
    wrap.appendChild(el);
    window.setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 4200);
  }

  function clearToasts() {
    const wrap = document.getElementById("toast-wrap");
    if (wrap) wrap.innerHTML = "";
  }

  function closeModal() {
    const root = document.getElementById("modal-root");
    if (!root) return;
    root.classList.remove("open");
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = "";
  }

  function openModal(title, bodyHtml, footHtml) {
    const root = document.getElementById("modal-root");
    if (!root) return;
    root.innerHTML = `
      <div class="modal-box" role="document">
        <div class="modal-head">
          <h3>${esc(title)}</h3>
          <button type="button" class="icon-btn" id="btn-close-modal" aria-label="关闭弹窗">✕</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        <div class="modal-foot">${footHtml}</div>
      </div>
    `;
    root.classList.add("open");
    root.setAttribute("aria-hidden", "false");
    const closeBtn = document.getElementById("btn-close-modal");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
  }

  function closeDrawer() {
    const root = document.getElementById("drawer-root");
    if (!root) return;
    root.classList.remove("open");
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = "";
  }

  function openDrawer(title, bodyHtml, footHtml) {
    const root = document.getElementById("drawer-root");
    if (!root) return;
    root.innerHTML = `
      <div class="drawer-panel" role="document">
        <div class="drawer-head">
          <h3>${esc(title)}</h3>
          <button type="button" class="icon-btn" id="btn-close-drawer" aria-label="关闭抽屉">✕</button>
        </div>
        <div class="drawer-body">${bodyHtml}</div>
        <div class="drawer-foot">${footHtml}</div>
      </div>
    `;
    root.classList.add("open");
    root.setAttribute("aria-hidden", "false");
    const closeBtn = document.getElementById("btn-close-drawer");
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
  }

  function isSecurityAdmin() {
    return state.role === "SECURITY_ADMIN";
  }

  function markConnectDirtyIfNeeded() {
    if (state.probe.status === "PASSED" && state.probe.probedScopeHash !== computeConnectScopeHash()) {
      state.probe.status = "DIRTY";
    }
  }

  function scheduleRunCompletion(run) {
    if (run._timerId) {
      window.clearTimeout(run._timerId);
      run._timerId = null;
    }
    run._timerId = window.setTimeout(() => {
      run._timerId = null;
      if (run.pollState === "ACTIVE" && run.terminalStatus === "RUNNING") {
        run.stageIndex = 5;
        run.pollState = "TERMINAL";
        run.terminalStatus = "COMPLETED";
        run.lastRefreshAt = nowTimeStr();
        if (state.route.includes(run.flowId)) renderMain();
      }
    }, 900);
  }

  function navigate(hashRoute) {
    state.mobileNavOpen = false;
    syncMobileSidebar();
    if (window.location.hash !== hashRoute) {
      window.location.hash = hashRoute;
    } else {
      parseHashAndRender();
    }
  }

  function parseHashAndRender() {
    const rawHash = window.location.hash || "#/objects/connect";
    state.route = rawHash;
    state.opsForbiddenNotice = "";

    if (rawHash.startsWith("#/operations")) {
      const wantsEgress = rawHash.includes("tab=egress");
      if (wantsEgress) {
        if (isSecurityAdmin()) {
          state.opsSubTab = "egress";
        } else {
          // 非 SECURITY_ADMIN 深链访问 /operations?tab=egress：立即拒绝、清理地址栏敏感参数并回退至无敏概览视图
          state.opsSubTab = "overview";
          state.opsForbiddenNotice = "403 PERMISSION_DENIED：安全出口策略（/operations?tab=egress）与一键补齐默认底座严格锁定 SECURITY_ADMIN 专属权限，已隐藏高敏入口并回退至无敏视图。";
          window.history.replaceState(null, "", "#/operations");
          state.route = "#/operations";
        }
      } else {
        state.opsSubTab = "overview";
      }
    } else if (rawHash.startsWith("#/assets")) {
      state.assetsSubTab = "datasets";
    } else if (rawHash.startsWith("#/objects/connect")) {
      state.assetsSubTab = "connect";
    } else if (rawHash.startsWith("#/tasks/") && rawHash.includes("/explore-runs/")) {
      const parts = rawHash.split("/");
      const flowId = parts[parts.length - 1];
      if (state.runs.some((r) => r.flowId === flowId)) {
        state.activeRunId = flowId;
      }
    }

    syncTopbar();
    syncSidebarActive();
    renderMain();
  }

  function syncTopbar() {
    const projSel = document.getElementById("global-project-select");
    const roleSel = document.getElementById("global-role-select");
    const scopeBox = document.getElementById("scope-box");
    const clearBtn = document.getElementById("btn-clear-scope");

    if (projSel && projSel.value !== state.project) projSel.value = state.project;
    if (roleSel && roleSel.value !== state.role) roleSel.value = state.role;

    if (scopeBox) {
      scopeBox.classList.remove("single", "unassigned");
      if (state.project === "UNASSIGNED") scopeBox.classList.add("unassigned");
      else if (state.project !== "ALL") scopeBox.classList.add("single");
    }
    if (clearBtn) {
      clearBtn.classList.toggle("hidden", state.project === "ALL");
    }
  }

  function syncSidebarActive() {
    const items = document.querySelectorAll(".nav-item");
    let activeKey = "assets";
    if (state.route.startsWith("#/workbench")) activeKey = "workbench";
    else if (state.route.startsWith("#/tasks")) activeKey = "eval";
    else if (state.route.startsWith("#/objects") || state.route.startsWith("#/assets")) activeKey = "assets";
    else if (state.route.startsWith("#/quality")) activeKey = "quality";
    else if (state.route.startsWith("#/permissions")) activeKey = "permissions";
    else if (state.route.startsWith("#/budget")) activeKey = "budget";
    else if (state.route.startsWith("#/operations")) activeKey = "operations";

    items.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-nav-key") === activeKey);
    });
  }

  function syncMobileSidebar() {
    const sb = document.getElementById("sidebar");
    const bd = document.getElementById("sidebar-backdrop");
    if (sb) sb.classList.toggle("open", state.mobileNavOpen);
    if (bd) bd.classList.toggle("hidden", !state.mobileNavOpen);
  }

  // ==================== Uniform Route Role Guard Views (REV-432-01) ====================

  function renderUnauthorizedRouteView(main, routePath, areaTitle) {
    main.innerHTML = `
      <header class="page-header" data-component="PageHeader" data-route="${esc(routePath)}">
        <div class="page-header-left">
          <div class="page-title-row">
            <h1 class="page-title">404 · 无权访问${esc(areaTitle)}</h1>
            <span class="badge badge-danger">404 NOT_FOUND · 全站权限隔离</span>
          </div>
          <p class="page-subtitle">当前登录主体无本项目或目标资源授权，列表、配置、台账与受控证据接口统一返回 404，严禁泄露他人未归属任务、测试集或凭据句柄。</p>
        </div>
      </header>
      <div class="callout callout-danger" id="route-404-guard">
        <div><strong>404 NOT_FOUND：</strong>您尚未加入当前项目，且无授权访问任何被测对象、测试集或探索运行记录。</div>
      </div>
    `;
  }

  function renderReadonlyViewerBlockedWriteView(main, routePath, areaTitle) {
    main.innerHTML = `
      <header class="page-header" data-component="PageHeader" data-route="${esc(routePath)}">
        <div class="page-header-left">
          <div class="page-title-row">
            <h1 class="page-title">${esc(areaTitle)}（AIEV-424 只读协看权限受限）</h1>
            <span class="badge badge-warning">403 PERMISSION_DENIED · 仅限只读协看</span>
          </div>
          <p class="page-subtitle">当前身份为受邀只读协看同事（方案 B），仅可查阅获分享的探索结果报告，不可访问创建人对象配置、加密凭据句柄/指纹或执行任何写操作。</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" id="btn-ro-goto-shared-tasks">前往「分享给我的」只读探索报告 →</button>
        </div>
      </header>
      <div class="callout callout-warning" id="route-readonly-guard">
        <div><strong>AIEV-424 权限与凭据防泄漏边界：</strong>已隐藏全部对象接入配置、凭据托管句柄/摘要指纹与资产写入入口，严禁协看人修改、试问、吊销凭据或发起探索。</div>
      </div>
    `;
    const btn = document.getElementById("btn-ro-goto-shared-tasks");
    if (btn) btn.addEventListener("click", () => navigate("#/tasks"));
  }

  // ==================== Route Renderers (Every Route starts with top-level PageHeader) ====================

  function renderMain() {
    const main = document.getElementById("main-content");
    if (!main) return;

    if (state.route.startsWith("#/objects/connect") || state.route.startsWith("#/assets")) {
      renderAssetsOrConnect(main);
    } else if (state.route.startsWith("#/tasks/") && state.route.includes("/explore-runs/")) {
      renderExploreResultPage(main);
    } else if (state.route.startsWith("#/tasks")) {
      renderTasksEntryPage(main);
    } else if (state.route.startsWith("#/operations")) {
      renderOperationsPage(main);
    } else {
      renderShellSummaryPage(main);
    }
  }

  function renderAssetsOrConnect(main) {
    if (state.assetsSubTab === "datasets") {
      renderP01AssetsPage(main);
    } else {
      renderP02ConnectPage(main);
    }
  }

  function buildProbeStatusBadgeHtml() {
    const p = state.probe;
    if (p.status === "RUNNING") return `<span class="badge badge-info">202 排队/执行中（自动轮询）</span>`;
    if (p.status === "PASSED") return `<span class="badge badge-success">连通成功 · attempt_no=${p.attemptNo}/1</span>`;
    if (p.status === "DIRTY") return `<span class="badge badge-warning">配置已修改 · 待重测</span>`;
    if (p.status === "FAILED") return `<span class="badge badge-danger">连通失败（${esc(p.errorCode || "ERROR")}）</span>`;
    if (p.status === "RATE_LIMITED") return `<span class="badge badge-warning">触发频控（429）</span>`;
    if (p.status === "SYNC_PAUSED") return `<span class="badge badge-warning">同步暂停（平台 502/503）</span>`;
    return `<span class="badge badge-neutral">未试问</span>`;
  }

  function buildWhitelistFeedbackHtml(wlCheck) {
    if (wlCheck.matched) {
      return `<div class="field-hint text-success">✓ 已匹配安全管理员出口白名单规则 <strong>#${esc(wlCheck.ruleId)}</strong>（只读匹配 · 不透出全量网段清单）</div>`;
    }
    return `
      <div class="callout callout-danger" style="margin-top:6px;margin-bottom:0;">
        <div>
          <strong>403 EGRESS_BLOCKED：</strong>${esc(wlCheck.reason)}。已禁用「保存并试问 1 次」，请联系 <span class="mono">SECURITY_ADMIN</span> 在「平台管理 → 运行保障与审计 → 安全出口策略」放行。
        </div>
        <button type="button" class="btn btn-sm" id="btn-copy-wl-req">一键复制白名单申请信息</button>
      </div>
    `;
  }

  function renderP02ConnectPage(main) {
    const roleMeta = ROLES[state.role];
    if (roleMeta.isUnauthorized) {
      renderUnauthorizedRouteView(main, "/objects/connect", "被测对象接入配置");
      return;
    }
    if (roleMeta.isReadonlyViewer) {
      renderReadonlyViewerBlockedWriteView(main, "/objects/connect", "P02 被测对象接入");
      return;
    }

    const c = state.connect;
    const p = state.probe;
    const ready = evaluateConnectReadiness();
    const maxChars = c.prodRestricted ? 512 : 2000;
    const promptLen = p.prompt.length;
    const promptInvalid = promptLen === 0 || promptLen > maxChars;
    // 注意：credRevoked 允许点击以展示 403 CREDENTIAL_REVOKED 诊断卡，而 credMissing / !baseplateReady / !requiredFieldsOk / !jsonPathOk / !egressOk 强制禁用试问
    const canProbe = ready.baseplateReady && ready.requiredFieldsOk && !promptInvalid && ready.jsonPathOk && ready.egressOk && !ready.credMissing && p.status !== "RUNNING";
    const canStartExplore = ready.canStartExplore;

    main.innerHTML = `
      <header class="page-header" data-component="PageHeader" data-route="/objects/connect">
        <div class="page-header-left">
          <div class="page-title-row">
            <h1 class="page-title">快速接入被测对象（单页左配右测）</h1>
            <div class="inline-proj-picker ${c.targetProject === "UNASSIGNED" ? "unassigned" : ""}">
              <span>归属项目</span>
              <select id="connect-proj-select" class="inline-proj-select" aria-label="归属项目（同行零占位）">
                <option value="UNASSIGNED" ${c.targetProject === "UNASSIGNED" ? "selected" : ""}>未归属项目（本人隔离槽位）</option>
                <option value="PRJ-CS-01" ${c.targetProject === "PRJ-CS-01" ? "selected" : ""}>智能客服平台（PRJ-CS-01）</option>
                <option value="PRJ-CAR" ${c.targetProject === "PRJ-CAR" ? "selected" : ""}>车载语音大模型评测（PRJ-CAR）</option>
                <option value="PRJ-EMPTY-01" ${c.targetProject === "PRJ-EMPTY-01" ? "selected" : ""}>新立项空项目（PRJ-EMPTY-01）</option>
              </select>
            </div>
            <span class="badge ${c.tier === "EXPLORE" ? "badge-explore" : "badge-formal"}">
              ${c.tier === "EXPLORE" ? "EXPLORE_ONLY · 探索快轨" : "FORMAL · 正式认证轨"}
            </span>
          </div>
          <p class="page-subtitle">单页完成协议选择、浏览器纯本地 curl 解析、非对称公钥加密托管与原地一键试问（≤ 3 分钟 · 0 裸 JSON · 0 改平台代码）。</p>
        </div>
        <div class="page-header-actions">
          <div class="tier-switch" role="group" aria-label="探索与正式认证两档切换">
            <button type="button" id="btn-tier-explore" class="tier-btn ${c.tier === "EXPLORE" ? "active-explore" : ""}">探索快速接入</button>
            <button type="button" id="btn-tier-formal" class="tier-btn ${c.tier === "FORMAL" ? "active-formal" : ""}">正式认证接入</button>
          </div>
          <button type="button" class="btn btn-sm" id="btn-open-quick-ds-from-connect">+ 1 分钟快捷建集</button>
        </div>
      </header>

      <div class="module-tabs" role="tablist" aria-label="资产与对象视图切换">
        <button type="button" class="module-tab active" role="tab" aria-selected="true" id="tab-assets-connect">P02 被测对象接入（/objects/connect）</button>
        <button type="button" class="module-tab" role="tab" aria-selected="false" id="tab-assets-datasets">P01 评测资产与 1 分钟快捷建集</button>
      </div>

      ${!ready.baseplateReady ? `
        <div class="callout callout-warning" id="connect-baseplate-missing-banner">
          <div>
            <strong>409 BASEPLATE_NOT_READY · 当前空项目尚未初始化 SYSTEM_BUILTIN 默认底座：</strong>
            探索接入与试问已前置阻断（需 7 大类 / 9 项默认底座就绪）。请联系 <span class="mono">SECURITY_ADMIN</span> 在「平台管理 → 运行保障与审计 → 安全出口策略」执行「一键补齐默认底座」。
          </div>
          ${isSecurityAdmin() ? `<button type="button" class="btn btn-primary btn-sm" id="btn-go-provision-from-connect">前往安全出口策略补齐底座 →</button>` : `<span class="badge badge-neutral">需 SECURITY_ADMIN 操作</span>`}
        </div>
      ` : ""}

      ${c.targetProject === "UNASSIGNED" ? `
        <div class="callout callout-explore">
          <div>
            <strong>AIEV-424 未归属项目个人隔离槽位已就绪：</strong>
            0 项目用户可直接使用默认底座完成探索接入与开测；后续移交至正式项目时，服务端将<strong>强制剥离个人托管凭据</strong>，防止个人测试 Token 带入项目共享。
          </div>
          <button type="button" class="btn btn-sm" id="btn-transfer-project-demo">模拟移交至正式项目（验证凭据剥离）</button>
        </div>
      ` : ""}

      <div class="connect-split">
        <!-- LEFT PANEL: 3-Step Declarative Configuration -->
        <section class="card" aria-label="左侧被测对象接入配置">
          <div class="card-head">
            <div>
              <h2 class="card-title">左侧：3 步完成配置</h2>
              <p class="card-sub">当前不可变接入版本：<span class="mono">${esc(c.credential.accessProfileVersion)}</span> · scope_hash：<span class="mono" id="connect-scope-hash">${esc(ready.currentScopeHash)}</span></p>
            </div>
            <button type="button" class="btn btn-sm" id="btn-open-curl-modal">📋 粘贴 curl（纯本地解析）</button>
          </div>

          <!-- Step 1: Basic Info -->
          <div class="step-section">
            <div class="step-heading">
              <h3><span class="step-num">1</span>基本信息</h3>
              <label class="muted" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                <input type="checkbox" id="chk-prod-restricted" ${c.prodRestricted ? "checked" : ""} />
                <span>标记为「生产受限对象」（试问 ≤512 字 · 探索 ≤10 条 · 零故障注入）</span>
              </label>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="inp-obj-name"><span>对象名称 <span class="req">*</span></span></label>
                <input id="inp-obj-name" class="input ${ready.nameOk ? "" : "input-error"}" type="text" value="${esc(c.name)}" />
                <div id="err-obj-name" class="field-error ${ready.nameOk ? "hidden" : ""}">对象名称不能为空</div>
              </div>
              <div class="field">
                <label for="inp-obj-ver"><span>固定版本号 <span class="req">*</span></span></label>
                <input id="inp-obj-ver" class="input mono ${ready.versionOk ? "" : "input-error"}" type="text" value="${esc(c.version)}" />
                <div id="err-obj-ver" class="field-error ${ready.versionOk ? "hidden" : ""}">固定版本号不能为空</div>
              </div>
            </div>
            <div class="radio-row">
              <label class="radio-pill ${c.objectType === "AGENT" ? "checked" : ""}">
                <input type="radio" name="objType" value="AGENT" ${c.objectType === "AGENT" ? "checked" : ""} /> Agent（智能体 / 应用）
              </label>
              <label class="radio-pill ${c.objectType === "MODEL" ? "checked" : ""}">
                <input type="radio" name="objType" value="MODEL" ${c.objectType === "MODEL" ? "checked" : ""} /> 纯模型服务
              </label>
            </div>

            ${c.tier === "FORMAL" ? `
              <div class="callout callout-info" style="margin-top:10px;margin-bottom:0;">
                <div style="width:100%;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                    <strong>正式认证准入材料（FORMAL 门禁零放宽）</strong>
                    <button type="button" class="btn btn-sm" id="btn-test-formal-409">校验正式冻结准入</button>
                  </div>
                  <div class="radio-row" style="margin-bottom:8px;">
                    <label class="radio-pill ${c.formalMode === "SELF_HOSTED" ? "checked" : ""}">
                      <input type="radio" name="formalMode" value="SELF_HOSTED" ${c.formalMode === "SELF_HOSTED" ? "checked" : ""} /> 自研可控（需 build_sha256 / 多容器清单）
                    </label>
                    <label class="radio-pill ${c.formalMode === "MANAGED_BLACKBOX" ? "checked" : ""}">
                      <input type="radio" name="formalMode" value="MANAGED_BLACKBOX" ${c.formalMode === "MANAGED_BLACKBOX" ? "checked" : ""} /> 托管黑盒（需 5 项替代声明与不可关闭披露）
                    </label>
                  </div>
                  ${c.formalMode === "SELF_HOSTED" ? `
                    <div class="field" style="margin-bottom:0;">
                      <label for="inp-build-sha"><span>制品 build_sha256（64 位十六进制）<span class="req">*</span></span></label>
                      <input id="inp-build-sha" class="input mono" type="text" placeholder="留空校验将触发 409 FORMAL_ADMISSION_REQUIRED" value="${esc(c.buildSha256)}" />
                    </div>
                  ` : `
                    <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;">
                      <input type="checkbox" id="chk-blackbox-5" ${c.blackboxDeclared ? "checked" : ""} />
                      <span>已完整签署托管黑盒 5 项替代声明并确认冻结清单/P08 不可关闭披露</span>
                    </label>
                  `}
                </div>
              </div>
            ` : `
              <div class="field-hint" style="margin-top:6px;">探索快轨免交 <span class="mono">build_sha256</span> 与托管黑盒 5 项书面证明（标记为 <span class="mono">EXPLORE_ONLY</span>），随时可切换上方「正式认证接入」补齐材料。</div>
            `}
          </div>

          <!-- Step 2: Declarative Protocol Templates & Connection -->
          <div class="step-section">
            <div class="step-heading">
              <h3><span class="step-num">2</span>接口协议与连接</h3>
              <span class="badge badge-neutral">严禁 OpenAPI URL 后端拉取（防 SSRF）</span>
            </div>

            <div class="tpl-grid" role="group" aria-label="4 类声明式协议模板">
              ${Object.values(PROTOCOL_TEMPLATES).map((tpl) => `
                <button type="button" class="tpl-card ${c.templateId === tpl.id ? "selected" : ""}" data-tpl-id="${tpl.id}">
                  <strong>${esc(tpl.name)}</strong>
                  <span>${esc(tpl.badge)}</span>
                </button>
              `).join("")}
            </div>

            <div class="field">
              <label>接入地址模式（双轨共存）</label>
              <div class="radio-row">
                <label class="radio-pill ${c.addressMode === "WHITELIST" ? "checked" : ""}">
                  <input type="radio" name="addrMode" value="WHITELIST" ${c.addressMode === "WHITELIST" ? "checked" : ""} /> 白名单地址（推荐探索）
                </label>
                <label class="radio-pill ${c.addressMode === "TRANSPARENT_HANDLE" ? "checked" : ""}">
                  <input type="radio" name="addrMode" value="TRANSPARENT_HANDLE" ${c.addressMode === "TRANSPARENT_HANDLE" ? "checked" : ""} /> 透明句柄（高敏/正式兼容）
                </label>
              </div>
            </div>

            ${c.addressMode === "WHITELIST" ? `
              <div class="field">
                <label for="inp-endpoint-url">
                  <span>接口地址 <span class="req">*</span></span>
                  <span class="muted">单 URL 只读匹配 · 零外连 · 不泄露全量网段</span>
                </label>
                <input id="inp-endpoint-url" class="input mono ${ready.wlCheck.matched ? "" : "input-error"}" type="text" value="${esc(c.endpointUrl)}" />
                <div id="wl-match-feedback">${buildWhitelistFeedbackHtml(ready.wlCheck)}</div>
              </div>
            ` : `
              <div class="field">
                <label for="inp-transparent-handle"><span>平台预置透明句柄 <span class="req">*</span></span></label>
                <input id="inp-transparent-handle" class="input mono ${ready.transparentOk ? "" : "input-error"}" type="text" value="${esc(c.transparentHandle)}" />
                <div id="err-transparent-handle" class="field-error ${ready.transparentOk ? "hidden" : ""}">请输入有效的平台透明句柄（格式：handle://...）</div>
                <div class="field-hint">不暴露真实底层目标地址，由网关按既定透明路由转发。</div>
              </div>
            `}

            <div class="form-grid-2">
              <div class="field">
                <label for="sel-http-method">请求方式</label>
                <select id="sel-http-method" class="select">
                  <option value="POST" ${c.method === "POST" ? "selected" : ""}>POST</option>
                  <option value="GET" ${c.method === "GET" ? "selected" : ""}>GET</option>
                </select>
              </div>
              <div class="field">
                <label for="sel-payload-format">请求体格式</label>
                <select id="sel-payload-format" class="select">
                  <option value="multipart/form-data" ${c.format === "multipart/form-data" ? "selected" : ""}>multipart/form-data</option>
                  <option value="application/json" ${c.format === "application/json" ? "selected" : ""}>application/json</option>
                </select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="inp-prompt-slot">问句槽位（受控固定变量）</label>
                <input id="inp-prompt-slot" class="input mono" type="text" value="${esc(c.slot)}" />
                <div class="field-hint">仅允许 {{prompt}} / {{request_id}} / {{session_id}}，禁脚本注入</div>
              </div>
              <div class="field">
                <label for="inp-jsonpath"><span>回复抽取（受限静态 JSONPath）<span class="req">*</span></span></label>
                <input id="inp-jsonpath" class="input mono ${ready.jsonPathOk ? "" : "input-error"}" type="text" value="${esc(c.jsonPath)}" />
                <div id="err-jsonpath" class="field-error ${ready.jsonPathOk ? "hidden" : ""}">仅支持静态点号与数组索引路径（示例：$.choices[0].delta.content），禁止递归 $.. 或过滤表达式</div>
                <div id="hint-jsonpath" class="field-hint ${ready.jsonPathOk ? "" : "hidden"}">正则校验通过：^\\$(\\.[A-Za-z0-9_-]+|\\[\\d+\\])+$</div>
              </div>
            </div>
          </div>

          <!-- Step 3: Asymmetric Encrypted Credential Escrow -->
          <div class="step-section">
            <div class="step-heading">
              <h3><span class="step-num">3</span>鉴权凭据（非对称公钥封装托管 · 零明文回显）</h3>
              <span class="badge badge-info">PG 列级禁 eval_api 读密文</span>
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="sel-auth-scheme">鉴权方式</label>
                <select id="sel-auth-scheme" class="select">
                  <option value="Bearer Token" ${c.authScheme === "Bearer Token" ? "selected" : ""}>Bearer Token</option>
                  <option value="自定义请求头" ${c.authScheme === "自定义请求头" ? "selected" : ""}>自定义请求头</option>
                  <option value="无鉴权" ${c.authScheme === "无鉴权" ? "selected" : ""}>无鉴权（内网只读）</option>
                </select>
              </div>
              <div class="field">
                <label for="inp-header-name"><span>Header 名称 ${c.authScheme === "无鉴权" ? "" : '<span class="req">*</span>'}</span></label>
                <input id="inp-header-name" class="input mono ${ready.headerOk ? "" : "input-error"}" type="text" value="${esc(c.headerName)}" ${c.authScheme === "无鉴权" ? "disabled" : ""} />
                <div id="err-header-name" class="field-error ${ready.headerOk ? "hidden" : ""}">鉴权 Header 名称不能为空</div>
              </div>
            </div>

            ${c.authScheme !== "无鉴权" ? `
              <div class="field">
                <label for="inp-secret-token">
                  <span>密文录入框（仅写入公钥封装，绝不回显明文与末 4 位）</span>
                </label>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <input id="inp-secret-token" class="input" style="flex:1;min-width:180px;" type="password" autocomplete="off" placeholder="输入新 Token 或 API Key 后点击加密托管..." />
                  <button type="button" class="btn btn-sm" id="btn-save-secret">加密托管</button>
                </div>
              </div>

              <div class="cred-status-box ${c.credential.status === "REVOKED" || c.credential.status === "NONE" ? "revoked" : ""}" id="cred-status-box">
                <div>
                  ${c.credential.status === "ACTIVE" ? `
                    <div><span class="badge badge-success">已加密托管</span> <strong class="mono">${esc(c.credential.handle)}</strong></div>
                    <div class="muted" style="margin-top:3px;">更新于 ${esc(c.credential.updatedAt)} · 摘要指纹 <span class="mono">${esc(c.credential.digestPrefix)}</span>（零末 4 位明文 · 绝无查看明文按钮）</div>
                  ` : c.credential.status === "REVOKED" ? `
                    <div><span class="badge badge-danger">凭据已吊销（403 CREDENTIAL_REVOKED）</span> <strong class="mono">${esc(c.credential.handle)}</strong></div>
                    <div class="text-danger" style="font-size:12px;margin-top:3px;">所有引用此凭据的试问与探索调用已被实时拦截，请点击右侧按钮录入新凭据。</div>
                  ` : `
                    <div><span class="badge badge-warning">未录入凭据（422 CREDENTIAL_REQUIRED · 已阻断试问）</span></div>
                    <div class="text-danger" style="font-size:12px;margin-top:3px;">个人凭据已强制剥离或尚未录入，请先在上方密文框录入项目级凭据后方可试问与开测。</div>
                  `}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-sm" id="btn-replace-cred">${c.credential.status === "NONE" ? "录入新凭据" : "替换凭据"}</button>
                  ${c.credential.status === "ACTIVE" ? `<button type="button" class="btn btn-danger-outline btn-sm" id="btn-revoke-cred">吊销</button>` : ""}
                </div>
              </div>
            ` : ""}

            <!-- Collapsible 5 Underlying VersionRef Citations -->
            <details class="fold-box" id="fold-advanced-refs">
              <summary>高级工程配置（${ready.baseplateReady ? "已自动匹配 SYSTEM_BUILTIN 默认底座 · 折叠隐藏 5 组底层 VersionRef" : "未就绪 · 缺 SYSTEM_BUILTIN 默认底座，已阻断试问"}）</summary>
              ${ready.baseplateReady ? `
                <div class="ref-list">
                  <div class="ref-row"><span><strong>executor_ref</strong>（执行器）</span><span class="mono">${esc(PROTOCOL_TEMPLATES[c.templateId].driver)} · sha256:9f2c81a4</span></div>
                  <div class="ref-row"><span><strong>adapter_ref</strong>（协议适配器）</span><span class="mono">builtin-http-sse-adapter · sha256:4d7e10b8</span></div>
                  <div class="ref-row"><span><strong>environment_ref</strong>（隔离环境）</span><span class="mono">builtin-controlled-sandbox-env · sha256:7b1a55c2</span></div>
                  <div class="ref-row"><span><strong>request_mapping_ref</strong>（请求映射）</span><span class="mono">builtin-chat-mapping · sha256:4d7e10b8</span></div>
                  <div class="ref-row"><span><strong>result_mapping_ref</strong>（响应映射）</span><span class="mono">builtin-sse-text-mapping · sha256:4d7e10b8</span></div>
                </div>
              ` : `
                <div class="callout callout-warning" style="margin-top:8px;margin-bottom:0;">
                  <div>当前项目 5 组底层工程引用与内置验证套件缺失（0 资产），请联系 SECURITY_ADMIN 完成一键补齐默认底座。</div>
                </div>
              `}
            </details>
          </div>
        </section>

        <!-- RIGHT PANEL: Controlled One-Click Probe Console -->
        <section class="card" aria-label="右侧受控一键试问调试台">
          <div class="card-head">
            <div>
              <h2 class="card-title">右侧：受控一键试问调试台</h2>
              <p class="card-sub">复用 <span class="mono">op014 / VALIDATION</span> 独立轻量快返槽 + 内置 <span class="mono">builtin-quick-probe-suite</span></p>
            </div>
            <span id="probe-status-badge">${buildProbeStatusBadgeHtml()}</span>
          </div>

          <div class="safety-lock-bar">
            <span>🔒 硬锁：单条串行 · 并发=1 · 零自动重试 · 零明文落日志</span>
            <span class="mono">频控: 用户≤6/分 · 配置≤3/分</span>
          </div>

          <div class="field">
            <label for="inp-probe-prompt">
              <span>试问内容（默认无敏感只读短问句）</span>
              <span id="probe-char-count" class="mono ${promptInvalid ? "text-danger" : "muted"}">${promptLen} / ${maxChars} 字</span>
            </label>
            <textarea id="inp-probe-prompt" class="textarea ${promptInvalid ? "input-error" : ""}">${esc(p.prompt)}</textarea>
            <div id="probe-prompt-error" class="field-error ${promptInvalid ? "" : "hidden"}">${promptLen === 0 ? "试问内容不能为空" : `超出当前输入上限（${maxChars} 字）`}</div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-primary" id="btn-run-probe" ${canProbe ? "" : "disabled"}>
              ${p.status === "RUNNING" ? "⏳ 202 已受理 · 自动轮询回执中..." : "▶ 保存并试问 1 次"}
            </button>
            <span class="muted" id="probe-gate-hint">${!ready.baseplateReady ? "已阻断：项目缺 SYSTEM_BUILTIN 默认底座" : ready.credMissing ? "已阻断：请先加密托管项目级凭据" : "通过异步网关快返（严禁 api 同步直连）"}</span>
          </div>

          <div id="probe-dirty-slot">
            ${p.status === "DIRTY" ? `
              <div class="callout callout-warning" id="probe-dirty-banner" style="margin-top:12px;margin-bottom:0;">
                <div>
                  <strong>配置已修改 · 请重新保存并试问：</strong>
                  左侧连接参数、协议模板、JSONPath 或凭据已偏离上次试问通过的 <span class="mono">scope_hash</span>，旧试问结果已自动降级失效，下方「立即用此对象发起探索评测」已置灰禁用。
                </div>
              </div>
            ` : ""}
          </div>

          ${p.status === "SYNC_PAUSED" ? `
            <div class="callout callout-warning" id="probe-sync-paused-banner" style="margin-top:12px;margin-bottom:0;">
              <div>
                <strong>状态同步暂停（平台读服务 502/503 临时不可用，非运行终态）：</strong>
                已冻结「最后刷新时间」（<span class="mono">${esc(p.lastRefreshAt)}</span>），未误判试问失败，自动退避重试中。
              </div>
              <button type="button" class="btn btn-sm" id="btn-probe-recover-sync">立即重试同步</button>
            </div>
          ` : ""}

          <div class="probe-receipt" id="probe-receipt">
            <div class="probe-meta-strip">
              <span><strong>回执轮询</strong>（useControlledPolling · 免 F5）</span>
              <span>最后刷新：<strong class="mono" id="probe-last-refresh">${esc(p.lastRefreshAt)}</strong></span>
              <span>尝试次数：<strong class="mono">${p.status === "IDLE" ? "0/1" : "1/1"}</strong></span>
            </div>

            ${p.status === "IDLE" ? `
              <div class="muted">尚未发起试问。完成左侧配置后点击「保存并试问 1 次」，原地 3 秒内查验脱敏回复并自动点亮探索开测入口。</div>
            ` : p.status === "RUNNING" ? `
              <div class="callout callout-info" style="margin-bottom:0;">
                <div>已收到后端 <span class="mono">202 Accepted</span>（已清空上一轮回复与旧错误卡），携带单次 <span class="mono">Idempotency-Key</span> 经独立 <span class="mono">VALIDATION</span> 消费槽调用网关中...</div>
              </div>
            ` : p.status === "SYNC_PAUSED" ? `
              <div class="callout callout-warning" id="probe-receipt-sync-paused" style="margin-bottom:0;">
                <div><strong>回执拉取暂挂（非失败终态）：</strong>当前因平台读接口 <span class="mono">502/503</span> 临时暂停同步，未判定试问失败；恢复同步后将自动校验当前配置 <span class="mono">scope_hash</span> 是否发生变更。</div>
              </div>
            ` : p.status === "PASSED" || p.status === "DIRTY" ? `
              <div style="font-size:12.2px;font-weight:600;color:var(--text-secondary);">【被测对象脱敏回复】（截断上限 ≤ 4096 字符）</div>
              <div class="probe-reply-box">${esc(p.replyText)}</div>
              <details class="fold-box" style="margin-top:0;">
                <summary>诊断详情（HTTP ${p.httpStatus} · 耗时 ${(p.latencyMs / 1000).toFixed(2)}s · SSE ${p.sseFrames} 帧 · ${esc(c.jsonPath)} 命中）</summary>
                <div class="ref-list">
                  <div class="ref-row"><span>网关出站校验</span><span class="mono">${c.addressMode === "WHITELIST" ? "白名单 #" + esc(ready.wlCheck.ruleId || "WL-03") + " · DNS 钉死 IP · 禁 30x" : "透明句柄路由"}</span></div>
                  <div class="ref-row"><span>重试与日志守卫</span><span class="mono">attempt_no=1 · max_attempts=1 · 零明文落日志</span></div>
                  <div class="ref-row"><span>凭据解封边界</span><span class="mono">adapter-gateway 内存私钥解封 · api 零明文读取</span></div>
                </div>
              </details>
            ` : `
              <div class="callout callout-danger" style="margin-bottom:0;">
                <div>
                  <strong>${esc(p.errorCode)} · ${esc(p.errorTitle)}</strong>
                  <div style="margin-top:4px;">${esc(p.errorDetail)}</div>
                </div>
                ${p.errorCode === "403 CREDENTIAL_REVOKED" || p.errorCode === "422 CREDENTIAL_REQUIRED" ? `<button type="button" class="btn btn-sm" id="btn-err-replace-cred">一键录入新凭据</button>` : ""}
              </div>
            `}
          </div>

          <div style="margin-top:14px;">
            <button type="button" class="btn btn-explore btn-lg btn-block" id="btn-launch-explore-from-connect" ${canStartExplore ? "" : "disabled"}>
              🚀 立即用此对象发起探索评测 →
            </button>
            <div class="field-hint" style="text-align:center;margin-top:5px;" id="probe-launch-hint">
              ${canStartExplore ? "试问已通过且配置未变更，2 步直启探索（免双签、免冻结、免填 BUSINESS 负责人）" : "需完成「保存并试问 1 次」且连通成功后亮起；修改左侧任意字段将立即降级置灰"}
            </div>
          </div>

          <!-- QA Interactive Scenario Simulator -->
          <details class="qa-sim-panel">
            <summary>🧪 走查演练开关（验证零重试 / 频控 / 502-503 同步暂停三态）</summary>
            <div class="qa-sim-controls">
              <button type="button" class="btn btn-sm ${p.simNextOutcome === "SUCCESS" ? "btn-primary" : ""}" data-probe-sim="SUCCESS">下次试问：正常连通</button>
              <button type="button" class="btn btn-sm ${p.simNextOutcome === "TIMEOUT_503" ? "btn-primary" : ""}" data-probe-sim="TIMEOUT_503">模拟 503 ACTION_OUTCOME_UNKNOWN（零重试）</button>
              <button type="button" class="btn btn-sm ${p.simNextOutcome === "RATE_429" ? "btn-primary" : ""}" data-probe-sim="RATE_429">模拟 429 频控冷却</button>
              <button type="button" class="btn btn-sm ${p.simNextOutcome === "POLL_503" ? "btn-primary" : ""}" data-probe-sim="POLL_503">模拟轮询 502/503 同步暂停三态</button>
            </div>
          </details>
        </section>
      </div>
    `;

    bindP02ConnectEvents();
  }

  function bindCopyWlReqBtn() {
    const btn = document.getElementById("btn-copy-wl-req");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const check = matchSingleUrlWhitelist(state.connect.endpointUrl);
      const summary = `白名单申请｜协议:${check.protocol || "http"} 主机:${check.host || state.connect.endpointUrl} 端口:${check.port || "80"} 路径前缀:${check.pathname || "/"}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary).catch(() => {});
      }
      toast(`已复制白名单申请信息（请发送给 SECURITY_ADMIN）：${summary}`, "ok");
    });
  }

  function syncConnectControlsInPlace() {
    // 局部就地更新，不重建 main.innerHTML，彻底消除 blur -> change 重绘吞点击（REV-432-05）
    markConnectDirtyIfNeeded();
    const ready = evaluateConnectReadiness();
    const p = state.probe;
    const c = state.connect;

    const hashEl = document.getElementById("connect-scope-hash");
    if (hashEl) hashEl.textContent = ready.currentScopeHash;

    const toggleErr = (inpId, errId, isOk) => {
      const inp = document.getElementById(inpId);
      const err = document.getElementById(errId);
      if (inp) inp.classList.toggle("input-error", !isOk);
      if (err) err.classList.toggle("hidden", isOk);
    };
    toggleErr("inp-obj-name", "err-obj-name", ready.nameOk);
    toggleErr("inp-obj-ver", "err-obj-ver", ready.versionOk);
    toggleErr("inp-transparent-handle", "err-transparent-handle", ready.transparentOk);
    toggleErr("inp-header-name", "err-header-name", ready.headerOk);

    const jpInp = document.getElementById("inp-jsonpath");
    const jpErr = document.getElementById("err-jsonpath");
    const jpHint = document.getElementById("hint-jsonpath");
    if (jpInp) jpInp.classList.toggle("input-error", !ready.jsonPathOk);
    if (jpErr) jpErr.classList.toggle("hidden", ready.jsonPathOk);
    if (jpHint) jpHint.classList.toggle("hidden", !ready.jsonPathOk);

    if (c.addressMode === "WHITELIST") {
      const urlInp = document.getElementById("inp-endpoint-url");
      if (urlInp) urlInp.classList.toggle("input-error", !ready.wlCheck.matched);
      const wlFb = document.getElementById("wl-match-feedback");
      if (wlFb) {
        wlFb.innerHTML = buildWhitelistFeedbackHtml(ready.wlCheck);
        bindCopyWlReqBtn();
      }
    }

    const badgeEl = document.getElementById("probe-status-badge");
    if (badgeEl) badgeEl.innerHTML = buildProbeStatusBadgeHtml();

    const dirtySlot = document.getElementById("probe-dirty-slot");
    if (dirtySlot) {
      dirtySlot.innerHTML = p.status === "DIRTY" ? `
        <div class="callout callout-warning" id="probe-dirty-banner" style="margin-top:12px;margin-bottom:0;">
          <div>
            <strong>配置已修改 · 请重新保存并试问：</strong>
            左侧连接参数、协议模板、JSONPath 或凭据已偏离上次试问通过的 <span class="mono">scope_hash</span>，旧试问结果已自动降级失效，下方「立即用此对象发起探索评测」已置灰禁用。
          </div>
        </div>
      ` : "";
    }

    const maxChars = c.prodRestricted ? 512 : 2000;
    const promptInvalid = p.prompt.length === 0 || p.prompt.length > maxChars;
    const canProbe = ready.baseplateReady && ready.requiredFieldsOk && !promptInvalid && ready.jsonPathOk && ready.egressOk && !ready.credMissing && p.status !== "RUNNING";
    const probeBtn = document.getElementById("btn-run-probe");
    if (probeBtn) probeBtn.disabled = !canProbe;

    const launchBtn = document.getElementById("btn-launch-explore-from-connect");
    if (launchBtn) launchBtn.disabled = !ready.canStartExplore;
  }

  function bindP02ConnectEvents() {
    const on = (id, ev, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(ev, fn);
    };

    on("tab-assets-datasets", "click", () => navigate("#/assets"));
    on("btn-open-quick-ds-from-connect", "click", () => openQuickDatasetDrawer(null));
    on("btn-go-provision-from-connect", "click", () => navigate("#/operations?tab=egress"));
    on("btn-transfer-project-demo", "click", openTransferProjectModal);
    on("btn-open-curl-modal", "click", openCurlParserModal);
    bindCopyWlReqBtn();

    on("btn-tier-explore", "click", () => {
      state.connect.tier = "EXPLORE";
      markConnectDirtyIfNeeded();
      renderMain();
    });
    on("btn-tier-formal", "click", () => {
      state.connect.tier = "FORMAL";
      markConnectDirtyIfNeeded();
      renderMain();
    });

    on("connect-proj-select", "change", (e) => {
      state.connect.targetProject = e.target.value;
      state.connect.credential.handle = `secret://project/${state.connect.targetProject}/cred-agent-api`;
      state.connect.credential.ownerScopedPersonal = state.connect.targetProject === "UNASSIGNED";
      markConnectDirtyIfNeeded();
      renderMain();
    });

    on("chk-prod-restricted", "change", (e) => {
      state.connect.prodRestricted = e.target.checked;
      markConnectDirtyIfNeeded();
      renderMain();
    });

    on("inp-obj-name", "input", (e) => {
      state.connect.name = e.target.value;
      syncConnectControlsInPlace();
    });
    on("inp-obj-ver", "input", (e) => {
      state.connect.version = e.target.value;
      syncConnectControlsInPlace();
    });

    document.querySelectorAll('input[name="objType"]').forEach((r) => {
      r.addEventListener("change", (e) => {
        state.connect.objectType = e.target.value;
        markConnectDirtyIfNeeded();
        renderMain();
      });
    });

    document.querySelectorAll('input[name="formalMode"]').forEach((r) => {
      r.addEventListener("change", (e) => {
        state.connect.formalMode = e.target.value;
        renderMain();
      });
    });

    on("inp-build-sha", "input", (e) => {
      state.connect.buildSha256 = e.target.value;
    });
    on("chk-blackbox-5", "change", (e) => {
      state.connect.blackboxDeclared = e.target.checked;
    });
    on("btn-test-formal-409", "click", () => {
      const c = state.connect;
      const validSha = /^[0-9a-fA-F]{64}$/.test(c.buildSha256.trim());
      if ((c.formalMode === "SELF_HOSTED" && !validSha) || (c.formalMode === "MANAGED_BLACKBOX" && !c.blackboxDeclared)) {
        toast("409 FORMAL_ADMISSION_REQUIRED：正式认证准入材料不完整（自研需 64 位 build_sha256，黑盒需 5 项替代声明），已阻断进入正式冻结。", "err");
      } else {
        toast("正式准入材料校验通过，可进入 6 步正式评测流程（需配置 BUSINESS 负责人与双签冻结）。", "ok");
      }
    });

    document.querySelectorAll("[data-tpl-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tpl = PROTOCOL_TEMPLATES[btn.getAttribute("data-tpl-id")];
        if (!tpl) return;
        state.connect.templateId = tpl.id;
        state.connect.method = tpl.method;
        state.connect.format = tpl.format;
        state.connect.slot = tpl.slot;
        state.connect.jsonPath = tpl.jsonPath;
        state.connect.jsonPathError = "";
        state.connect.endpointUrl = tpl.sampleUrl;
        state.connect.authScheme = tpl.authScheme;
        state.connect.headerName = tpl.headerName;
        markConnectDirtyIfNeeded();
        renderMain();
      });
    });

    document.querySelectorAll('input[name="addrMode"]').forEach((r) => {
      r.addEventListener("change", (e) => {
        state.connect.addressMode = e.target.value;
        markConnectDirtyIfNeeded();
        renderMain();
      });
    });

    // 严禁在 inp-endpoint-url 上绑定 change -> renderMain()，避免失焦重绘吞掉首次按钮点击（REV-432-05）
    on("inp-endpoint-url", "input", (e) => {
      state.connect.endpointUrl = e.target.value;
      syncConnectControlsInPlace();
    });

    on("inp-transparent-handle", "input", (e) => {
      state.connect.transparentHandle = e.target.value;
      syncConnectControlsInPlace();
    });

    on("sel-http-method", "change", (e) => {
      state.connect.method = e.target.value;
      markConnectDirtyIfNeeded();
      renderMain();
    });
    on("sel-payload-format", "change", (e) => {
      state.connect.format = e.target.value;
      markConnectDirtyIfNeeded();
      renderMain();
    });
    on("inp-prompt-slot", "input", (e) => {
      state.connect.slot = e.target.value;
      syncConnectControlsInPlace();
    });
    on("inp-jsonpath", "input", (e) => {
      state.connect.jsonPath = e.target.value;
      state.connect.jsonPathError = STATIC_JSONPATH_RE.test(e.target.value.trim()) ? "" : "INVALID";
      syncConnectControlsInPlace();
    });

    on("sel-auth-scheme", "change", (e) => {
      state.connect.authScheme = e.target.value;
      markConnectDirtyIfNeeded();
      renderMain();
    });
    on("inp-header-name", "input", (e) => {
      state.connect.headerName = e.target.value;
      syncConnectControlsInPlace();
    });

    on("btn-save-secret", "click", () => {
      const inp = document.getElementById("inp-secret-token");
      const val = inp ? inp.value.trim() : "";
      if (!val) {
        toast("请先在密文框输入 Token 或 API Key。", "warn");
        return;
      }
      encryptAndStoreCredential(val);
    });

    on("btn-replace-cred", "click", openReplaceCredentialModal);
    on("btn-err-replace-cred", "click", openReplaceCredentialModal);
    on("btn-revoke-cred", "click", openRevokeCredentialModal);

    on("inp-probe-prompt", "input", (e) => {
      state.probe.prompt = e.target.value;
      const maxChars = state.connect.prodRestricted ? 512 : 2000;
      const len = state.probe.prompt.length;
      const invalid = len === 0 || len > maxChars;
      const cntEl = document.getElementById("probe-char-count");
      if (cntEl) {
        cntEl.textContent = `${len} / ${maxChars} 字`;
        cntEl.className = `mono ${invalid ? "text-danger" : "muted"}`;
      }
      const errEl = document.getElementById("probe-prompt-error");
      if (errEl) {
        errEl.classList.toggle("hidden", !invalid);
        errEl.textContent = len === 0 ? "试问内容不能为空" : `超出当前输入上限（${maxChars} 字）`;
      }
      e.target.classList.toggle("input-error", invalid);
      syncConnectControlsInPlace();
    });

    on("btn-run-probe", "click", runControlledProbe);
    on("btn-probe-recover-sync", "click", () => {
      const p = state.probe;
      const ready = evaluateConnectReadiness();
      // 严格使用入队时锁存的 inflightScopeHash，严禁直接覆盖为当前未试问的新配置（REV-432-03）
      p.probedScopeHash = p.inflightScopeHash || p.probedScopeHash;
      p.lastRefreshAt = nowTimeStr();
      p.replyText = "你好！我是示例智能体助手（同步已恢复），可以协助查询业务操作规范、知识库问答与日常工单分类。";

      const stillMatches = p.probedScopeHash === ready.currentScopeHash
        && ready.baseplateReady && ready.requiredFieldsOk && ready.jsonPathOk && ready.egressOk && ready.credOk;
      if (stillMatches) {
        p.status = "PASSED";
        toast("平台读服务已恢复 200，同步时间戳已更新，试问回执已拉回。", "ok");
      } else {
        p.status = "DIRTY";
        toast("读服务已恢复，但检测到暂停期间左侧配置已变更（偏离已试问 scope_hash），已自动降级为「配置已修改 · 待重测」。", "warn");
      }
      renderMain();
    });

    on("btn-launch-explore-from-connect", "click", () => {
      openExploreLaunchDrawer();
    });

    document.querySelectorAll("[data-probe-sim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.probe.simNextOutcome = btn.getAttribute("data-probe-sim");
        toast(`已切换下次试问演练场景：${btn.textContent.trim()}`, "ok");
        renderMain();
      });
    });
  }

  function encryptAndStoreCredential(rawSecret) {
    const c = state.connect;
    const digest = `sha256:${simpleHash8(rawSecret + ":" + Date.now())}`;
    const prevVer = parseInt(c.credential.accessProfileVersion.replace("ap-v", ""), 10) || 1;
    const nextVer = `ap-v${prevVer + 1}`;
    c.credential.status = "ACTIVE";
    c.credential.handle = `secret://project/${c.targetProject}/cred-agent-api`;
    c.credential.updatedAt = nowTimeStr().slice(0, 5);
    c.credential.digestPrefix = digest;
    c.credential.accessProfileVersion = nextVer;
    markConnectDirtyIfNeeded();
    if (state.probe.status === "PASSED") state.probe.status = "DIRTY";
    toast(`凭据已公钥封装落库，派生新不可变接入版本 ${nextVer}（仅展示摘要指纹 ${digest}，零末 4 位明文）。`, "ok");
    renderMain();
  }

  function runControlledProbe() {
    const c = state.connect;
    const p = state.probe;
    const ready = evaluateConnectReadiness();

    if (!ready.baseplateReady) {
      p.status = "FAILED";
      p.errorCode = "409 BASEPLATE_NOT_READY";
      p.errorTitle = "目标项目尚未初始化 SYSTEM_BUILTIN 默认底座";
      p.errorDetail = "缺少内置验证套件 builtin-quick-probe-suite 与执行底座，请联系 SECURITY_ADMIN 在「安全出口策略」执行一键补齐默认底座。";
      renderMain();
      return;
    }

    if (ready.credMissing) {
      p.status = "FAILED";
      p.errorCode = "422 CREDENTIAL_REQUIRED";
      p.errorTitle = "尚未录入加密托管凭据";
      p.errorDetail = "跨未归属项目移交后个人凭据已强制剥离，请先在左侧密文框加密托管项目级凭据后再试问。";
      renderMain();
      return;
    }

    if (ready.credRevoked) {
      p.status = "FAILED";
      p.errorCode = "403 CREDENTIAL_REVOKED";
      p.errorTitle = "加密凭据已被吊销，无法发起试问";
      p.errorDetail = `当前接入版本引用凭据 ${c.credential.handle} 处于 REVOKED 状态，网关已实时拦截调用。`;
      renderMain();
      return;
    }

    if (!ready.egressOk) {
      p.status = "FAILED";
      p.errorCode = "403 EGRESS_BLOCKED";
      p.errorTitle = "目标地址未命中安全出口白名单";
      p.errorDetail = ready.wlCheck.reason;
      renderMain();
      return;
    }

    // 收到后端 202 首帧：锁存本次试问对应的 inflightScopeHash，并立即清空上一轮脱敏回复与旧错误卡
    const targetScopeHash = computeConnectScopeHash();
    p.status = "RUNNING";
    p.inflightScopeHash = targetScopeHash;
    p.replyText = "";
    p.errorCode = "";
    p.errorTitle = "";
    p.errorDetail = "";
    renderMain();

    window.setTimeout(() => {
      if (p.simNextOutcome === "RATE_429") {
        p.status = "RATE_LIMITED";
        p.errorCode = "429 RATE_LIMITED";
        p.errorTitle = "试问频控已触发";
        p.errorDetail = "试问过于频繁，请 18 秒后再试；服务端硬锁单用户 ≤ 6 次/分，单接入配置 ≤ 3 次/分，并发=1。";
        p.lastRefreshAt = nowTimeStr();
      } else if (p.simNextOutcome === "TIMEOUT_503") {
        p.status = "FAILED";
        p.errorCode = "503 ACTION_OUTCOME_UNKNOWN";
        p.errorTitle = "目标调用超时或中断（已零自动重试止损）";
        p.errorDetail = "目标超过 30s 未返回，已按 R-01 四层零重试红线立即暂停（COUNT(work_attempt)=1，绝未重发请求）。请核实目标服务状态后再决定是否手动重试。";
        p.lastRefreshAt = nowTimeStr();
      } else if (p.simNextOutcome === "POLL_503") {
        // 平台读接口 502/503：严禁推进 lastRefreshAt！
        p.status = "SYNC_PAUSED";
      } else {
        p.probedScopeHash = targetScopeHash;
        p.attemptNo = 1;
        p.httpStatus = 200;
        p.latencyMs = 1480 + Math.floor(Math.random() * 420);
        p.sseFrames = 14;
        p.lastRefreshAt = nowTimeStr();
        p.replyText = `你好！我是「${c.name}」（版本 ${c.version}），已通过 ${PROTOCOL_TEMPLATES[c.templateId].name} 连通校验，可协助完成业务规则问答、知识检索与流程辅助。`;
        // 若在途期间用户修改了左侧配置，自动降级 DIRTY
        p.status = computeConnectScopeHash() === targetScopeHash ? "PASSED" : "DIRTY";
      }
      renderMain();
    }, 360);
  }

  // ==================== Modal: Pure Local curl Parser (ZERO Backend / ZERO OpenAPI URL / Includes -u) ====================

  function openCurlParserModal() {
    const sampleValid = `curl -X POST 'http://10.0.10.25:8080/v1/chat/stream' \\\n  -H 'Authorization: Bearer sk-demo-local-only-9981' \\\n  -F 'query=你好，介绍一下核心功能'`;
    const sampleBasicAuth = `curl -u demo_user:basic_secret_5566 'http://10.0.10.25:8080/v1/chat/stream' \\\n  -H 'Content-Type: application/json' \\\n  -d '{"query":"验证 Basic -u 凭据自动剥离"}'`;
    const sampleWithFile = `curl -X POST 'http://10.0.10.25:8080/v1/chat/stream' \\\n  -H 'X-Api-Key: token-local-only-7721' \\\n  -F 'file=@/Users/demo/local.pdf' \\\n  --insecure --retry 3 \\\n  -F 'query=解析附件'`;

    const bodyHtml = `
      <div class="callout callout-info" style="margin-bottom:0;">
        <div>
          <strong>纯浏览器本地词法解析（零后端请求 · 零 OpenAPI URL 拉取）：</strong>
          自动识别 <span class="mono">Authorization / Cookie / X-Api-Key / *Token* / *Secret*</span> 与 <span class="mono">-u / --user</span> Basic 凭据并直接剥离入密文托管槽；弹窗关闭立即清零临时文本；遇到 <span class="mono">@file</span> 或非 HTTP 参数将原地黄框逐项告警，绝不静默吞参。
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="btn btn-sm" id="btn-curl-fill-valid">标准 Bearer curl 示例</button>
        <button type="button" class="btn btn-sm" id="btn-curl-fill-basic">含 -u Basic 凭据示例</button>
        <button type="button" class="btn btn-sm" id="btn-curl-fill-warn">含 @file 与非法参数示例</button>
      </div>
      <div class="field" style="margin-bottom:0;">
        <label for="txt-curl-input">粘贴 curl 命令</label>
        <textarea id="txt-curl-input" class="textarea mono" style="min-height:110px;" placeholder="curl -X POST 'http://10.0.10.25:8080/v1/chat/stream' -H 'Authorization: Bearer ...'"></textarea>
      </div>
      <div id="curl-parse-feedback"></div>
    `;

    const footHtml = `
      <button type="button" class="btn" id="btn-curl-cancel">取消（清空文本）</button>
      <button type="button" class="btn btn-primary" id="btn-curl-parse-apply">本地解析并回填表单</button>
    `;

    openModal("粘贴 curl 快速导入（纯浏览器本地解析）", bodyHtml, footHtml);

    document.getElementById("btn-curl-fill-valid").addEventListener("click", () => {
      document.getElementById("txt-curl-input").value = sampleValid;
    });
    document.getElementById("btn-curl-fill-basic").addEventListener("click", () => {
      document.getElementById("txt-curl-input").value = sampleBasicAuth;
    });
    document.getElementById("btn-curl-fill-warn").addEventListener("click", () => {
      document.getElementById("txt-curl-input").value = sampleWithFile;
    });
    document.getElementById("btn-curl-cancel").addEventListener("click", closeModal);
    document.getElementById("btn-curl-parse-apply").addEventListener("click", () => {
      const raw = document.getElementById("txt-curl-input").value.trim();
      const fb = document.getElementById("curl-parse-feedback");
      if (!raw || !/^curl\b/i.test(raw)) {
        fb.innerHTML = `<div class="callout callout-warning" style="margin-bottom:0;"><div><strong>非有效 curl 文本：</strong>请粘贴以 <span class="mono">curl</span> 开头的 HTTP 命令（不支持直接拉取 OpenAPI URL）。未修改当前表单。</div></div>`;
        return;
      }

      const warnings = [];
      const urls = raw.match(/https?:\/\/[^\s'"]+/g) || [];
      if (urls.length === 0) {
        fb.innerHTML = `<div class="callout callout-warning" style="margin-bottom:0;"><div><strong>未识别到 HTTP/HTTPS URL：</strong>请核对命令后重试，未发起保存。</div></div>`;
        return;
      }
      if (urls.length > 1) {
        warnings.push(`检测到 ${urls.length} 个 URL，仅采纳首个目标地址 ${urls[0]}，其余已跳过。`);
      }

      const fileMatches = raw.match(/-F\s+['"]?[^'"\s]*@[^\s'"]+['"]?/g) || [];
      if (fileMatches.length > 0) {
        warnings.push(`浏览器无法读取本地文件路径参数（${fileMatches.join(", ")}），已跳过该附件参数，请改填文本槽位或在测试集中上传受控附件。`);
      }

      const unsupportedFlags = [];
      if (/--insecure\b|\s-k\b/.test(raw)) unsupportedFlags.push("--insecure / -k（平台强制 TLS 校验策略，已跳过）");
      if (/--retry\b/.test(raw)) unsupportedFlags.push("--retry（违反 R-01 四层零自动重试红线，已跳过）");
      if (unsupportedFlags.length > 0) {
        warnings.push(`以下不支持的 shell 参数已跳过：${unsupportedFlags.join("；")}`);
      }

      let extractedHeader = "";
      let extractedSecret = "";
      const headerMatches = [...raw.matchAll(/(?:-H|--header)\s+['"]([^'"]+)['"]/g)];
      for (const m of headerMatches) {
        const idx = m[1].indexOf(":");
        if (idx > 0) {
          const hk = m[1].slice(0, idx).trim();
          const hv = m[1].slice(idx + 1).trim();
          if (/authorization|cookie|api-key|token|secret/i.test(hk)) {
            extractedHeader = hk;
            extractedSecret = hv.replace(/^Bearer\s+/i, "");
          }
        }
      }

      // 支持剥离 -u / --user Basic 凭据（REV-432-04）
      const basicMatch = raw.match(/(?:^|\s)(?:-u|--user)\s+(['"]?)([^\s'"]+)\1/);
      if (!extractedSecret && basicMatch && basicMatch[2]) {
        extractedHeader = "Authorization";
        extractedSecret = `Basic:${basicMatch[2]}`;
      }

      state.connect.endpointUrl = urls[0];
      state.connect.method = /-X\s+GET\b/i.test(raw) ? "GET" : "POST";
      state.connect.format = /\s-F\s/.test(raw) ? "multipart/form-data" : "application/json";
      if (extractedHeader) {
        state.connect.headerName = extractedHeader;
        state.connect.authScheme = basicMatch ? "自定义请求头" : (/^authorization$/i.test(extractedHeader) ? "Bearer Token" : "自定义请求头");
      }
      if (extractedSecret) {
        const digest = `sha256:${simpleHash8(extractedSecret + ":curl:" + Date.now())}`;
        const prevVer = parseInt(state.connect.credential.accessProfileVersion.replace("ap-v", ""), 10) || 1;
        state.connect.credential.status = "ACTIVE";
        state.connect.credential.handle = `secret://project/${state.connect.targetProject}/cred-agent-api`;
        state.connect.credential.updatedAt = nowTimeStr().slice(0, 5);
        state.connect.credential.digestPrefix = digest;
        state.connect.credential.accessProfileVersion = `ap-v${prevVer + 1}`;
      }
      markConnectDirtyIfNeeded();

      if (warnings.length > 0) {
        fb.innerHTML = `
          <div class="callout callout-warning" style="margin-bottom:0;">
            <div>
              <strong>已解析可用参数并剥离敏感凭据（存在跳过项，请人工核对后点击关闭）：</strong>
              <ul style="margin:6px 0 0 18px;padding:0;">
                ${warnings.map((w) => `<li>${esc(w)}</li>`).join("")}
              </ul>
            </div>
          </div>
        `;
        renderMain();
      } else {
        closeModal();
        toast("已完成纯本地 curl 解析：目标地址已回填，敏感凭据（含 -u / Header）已直接剥离加密托管，临时文本已清零。", "ok");
        renderMain();
      }
    });
  }

  function openReplaceCredentialModal() {
    const bodyHtml = `
      <div class="callout callout-info" style="margin-bottom:0;">
        <div>
          <strong>不可变审计替换规则（AR-02 / REV-429-05）：</strong>
          保存新凭据后将写入新 <span class="mono">managed_credential_version</span>，并<strong>自动派生新的不可变 <span class="mono">access_profile</span> 版本</strong>（历史版本保持不可变）；同时重置右侧试问状态为「配置已修改 · 待重测」。
        </div>
      </div>
      <div class="field" style="margin-bottom:0;">
        <label for="inp-modal-new-secret"><span>新凭据密文（仅公钥封装写入，绝不回显末 4 位）<span class="req">*</span></span></label>
        <input id="inp-modal-new-secret" class="input" type="password" autocomplete="off" placeholder="输入新的 Bearer Token / API Key..." />
      </div>
    `;
    const footHtml = `
      <button type="button" class="btn" id="btn-rep-cancel">取消</button>
      <button type="button" class="btn btn-primary" id="btn-rep-confirm">确认替换并派生新版</button>
    `;
    openModal("替换托管凭据（派生不可变接入版本）", bodyHtml, footHtml);
    document.getElementById("btn-rep-cancel").addEventListener("click", closeModal);
    document.getElementById("btn-rep-confirm").addEventListener("click", () => {
      const val = document.getElementById("inp-modal-new-secret").value.trim();
      if (!val) {
        toast("请输入新凭据密文后再提交。", "warn");
        return;
      }
      closeModal();
      encryptAndStoreCredential(val);
    });
  }

  function openRevokeCredentialModal() {
    const cred = state.connect.credential;
    const bodyHtml = `
      <div class="callout callout-danger" style="margin-bottom:0;">
        <div>
          <strong>吊销二次确认（即时阻断生效）：</strong>
          当前共有 <strong>${cred.refCount} 个接入版本</strong>引用凭据 <span class="mono">${esc(cred.handle)}</span>（摘要 <span class="mono">${esc(cred.digestPrefix)}</span>）。确认吊销后，所有后续试问与探索调用将立即拦截并返回 <span class="mono">403 CREDENTIAL_REVOKED</span>。
        </div>
      </div>
    `;
    const footHtml = `
      <button type="button" class="btn" id="btn-rev-cancel">取消</button>
      <button type="button" class="btn btn-danger" id="btn-rev-confirm">确认吊销该凭据</button>
    `;
    openModal("二次确认：吊销加密托管凭据", bodyHtml, footHtml);
    document.getElementById("btn-rev-cancel").addEventListener("click", closeModal);
    document.getElementById("btn-rev-confirm").addEventListener("click", () => {
      state.connect.credential.status = "REVOKED";
      if (state.probe.status === "PASSED") state.probe.status = "DIRTY";
      closeModal();
      toast("凭据已吊销：后续试问与运行将返回 403 CREDENTIAL_REVOKED。", "warn");
      renderMain();
    });
  }

  function openTransferProjectModal() {
    const bodyHtml = `
      <div class="callout callout-warning" style="margin-bottom:0;">
        <div>
          <strong>跨「未归属项目」移交正式项目强制安全策略（AIEV-424 / AR-02）：</strong>
          移交归属至目标项目时，服务端将<strong>自动解绑并剥离个人托管凭据</strong>（<span class="mono">${esc(state.connect.credential.handle)}</span>），严禁个人测试密钥静默带入正式项目共享；重新录入项目级凭据前禁止发起试问或探索。
        </div>
      </div>
      <div class="field" style="margin-bottom:0;">
        <label for="sel-transfer-target">选择移交目标正式项目</label>
        <select id="sel-transfer-target" class="select">
          <option value="PRJ-CS-01">智能客服平台（PRJ-CS-01）</option>
          <option value="PRJ-CAR">车载语音大模型评测（PRJ-CAR）</option>
        </select>
      </div>
    `;
    const footHtml = `
      <button type="button" class="btn" id="btn-tr-cancel">取消</button>
      <button type="button" class="btn btn-primary" id="btn-tr-confirm">确认移交并剥离个人凭据</button>
    `;
    openModal("将未归属探索对象移交至正式项目", bodyHtml, footHtml);
    document.getElementById("btn-tr-cancel").addEventListener("click", closeModal);
    document.getElementById("btn-tr-confirm").addEventListener("click", () => {
      const target = document.getElementById("sel-transfer-target").value;
      state.connect.targetProject = target;
      state.connect.credential.status = "NONE";
      state.connect.credential.handle = `secret://project/${target}/cred-pending`;
      state.connect.credential.ownerScopedPersonal = false;
      state.probe.status = "DIRTY";
      closeModal();
      toast(`已移交至 ${target}，个人托管凭据已强制剥离（已阻断试问），请在目标项目中重新录入项目级凭据。`, "warn");
      renderMain();
    });
  }

  // ==================== P01 Assets Page & 1-Minute Quick Dataset Drawer ====================

  function renderP01AssetsPage(main) {
    const roleMeta = ROLES[state.role];
    if (roleMeta.isUnauthorized) {
      renderUnauthorizedRouteView(main, "/assets", "评测资产中心");
      return;
    }
    if (roleMeta.isReadonlyViewer) {
      renderReadonlyViewerBlockedWriteView(main, "/assets", "P01 评测资产中心");
      return;
    }

    const scopedDatasets = filterDatasetsByScope(state.project);
    const q = state.assetSearchQuery.trim().toLowerCase();
    const filtered = scopedDatasets.filter((d) => !q || d.name.toLowerCase().includes(q) || d.state.toLowerCase().includes(q) || d.tags.join(" ").toLowerCase().includes(q));
    const selectedDs = scopedDatasets.find((d) => d.id === state.selectedSourceDatasetId) || scopedDatasets[0];
    if (selectedDs && state.selectedSourceDatasetId !== selectedDs.id) {
      state.selectedSourceDatasetId = selectedDs.id;
    }

    main.innerHTML = `
      <header class="page-header" data-component="PageHeader" data-route="/assets">
        <div class="page-header-left">
          <div class="page-title-row">
            <h1 class="page-title">评测资产中心（1 分钟快捷建集与可视化选源）</h1>
            <span class="badge badge-explore">EXPLORE_READY 单人探索可用</span>
            <span class="badge badge-formal">PUBLISHED 正式双签独占</span>
          </div>
          <p class="page-subtitle">当前作用域：<strong>${esc((PROJECTS[state.project] || PROJECTS.ALL).short)}</strong>（严格按作用域隔离跨项目测试集）；单人 1 分钟快捷建集一键落入独立 <span class="mono">EXPLORE_READY</span> 状态。</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-explore" id="btn-open-quick-ds">+ 1 分钟快捷建集（EXPLORE_READY）</button>
          <button type="button" class="btn btn-sm" id="btn-toggle-422-demo">演练 422 字段级人话报错</button>
        </div>
      </header>

      <div class="module-tabs" role="tablist" aria-label="资产与对象视图切换">
        <button type="button" class="module-tab" role="tab" aria-selected="false" id="tab-assets-connect">P02 被测对象接入（/objects/connect）</button>
        <button type="button" class="module-tab active" role="tab" aria-selected="true" id="tab-assets-datasets">P01 评测资产与 1 分钟快捷建集</button>
      </div>

      ${state.schema422Demo.active ? `
        <div class="callout callout-danger" id="demo-422-banner">
          <div>
            <strong>422 SCHEMA_INVALID（已根除原 components.tsx:244 错配文案）：</strong>
            【${esc(state.schema422Demo.fieldLabel)}】${esc(state.schema422Demo.reason)}
          </div>
          <button type="button" class="btn btn-sm" id="btn-dismiss-422">定位修复并关闭</button>
        </div>
      ` : ""}

      <div class="grid-2">
        <section class="card" aria-label="数据集台账与双轨隔离">
          <div class="card-head">
            <div>
              <h2 class="card-title">测试集资产台账（EXPLORE_READY vs PUBLISHED 硬隔离）</h2>
              <p class="card-sub">当前作用域可见 <strong>${scopedDatasets.length}</strong> 个测试集；正式冻结（FORMAL）仅认 <span class="mono">PUBLISHED</span>（DB CHECK 强验双签非空）</p>
            </div>
            <button type="button" class="btn btn-sm btn-explore" id="btn-open-quick-ds-2">+ 快捷建集</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>测试集名称与摘要</th>
                  <th>状态轨</th>
                  <th>样本与真值护栏</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${scopedDatasets.map((ds) => `
                  <tr>
                    <td>
                      <strong>${esc(ds.name)}</strong>
                      <div class="mono muted">${esc(ds.id)} · ${esc(ds.contentHash)} · 作用域:${esc((PROJECTS[ds.project] || PROJECTS.ALL).short)}</div>
                    </td>
                    <td>
                      <span class="badge ${ds.state === "PUBLISHED" ? "badge-formal" : "badge-explore"}">
                        ${ds.state === "PUBLISHED" ? "PUBLISHED · 双签正式" : "EXPLORE_READY · 探索非正式"}
                      </span>
                    </td>
                    <td>
                      <div><strong>${ds.count} 条</strong></div>
                      <div class="muted">${ds.hasGroundTruth ? "含参考真值 · 支持确定性评分" : "has_ground_truth=false · 禁选确定性准确率评分器"}</div>
                    </td>
                    <td>
                      ${ds.state === "EXPLORE_READY" ? `<button type="button" class="btn btn-sm" data-promote-ds="${ds.id}">送审转正式</button>` : `<span class="badge badge-success">正式可用</span>`}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card" aria-label="PlanSources 可视化下拉搜索选择器">
          <div class="card-head">
            <div>
              <h2 class="card-title">PlanSources 升级：可视化资产搜索选择器（废除 36 位 UUID 手填）</h2>
              <p class="card-sub">沉淀至 <span class="mono">shared/ui/</span>：按名称/标签/状态检索，点选即绑定精确 <span class="mono">VersionRef</span></p>
            </div>
            <button type="button" class="btn btn-sm" id="btn-picker-quick-new">+ 上下文快捷新建</button>
          </div>

          <div class="asset-picker-box">
            <input type="search" id="inp-asset-picker-search" class="asset-picker-search" placeholder="搜索测试集名称、状态（EXPLORE_READY / PUBLISHED）或标签..." value="${esc(state.assetSearchQuery)}" />
            <div class="asset-picker-list">
              ${filtered.map((ds) => `
                <button type="button" class="asset-option ${selectedDs && ds.id === selectedDs.id ? "selected" : ""}" data-pick-ds="${ds.id}">
                  <div>
                    <strong>${esc(ds.name)}</strong>
                    <div class="muted">${ds.count} 条 · ${ds.hasGroundTruth ? "含真值" : "无真值"} · <span class="mono">${esc(ds.contentHash)}</span></div>
                  </div>
                  <span class="badge ${ds.state === "PUBLISHED" ? "badge-formal" : "badge-explore"}">${esc(ds.state)}</span>
                </button>
              `).join("")}
            </div>
          </div>

          ${selectedDs ? `
            <div class="callout callout-info" style="margin-top:12px;margin-bottom:0;">
              <div>
                <strong>已绑定来源资产：</strong>${esc(selectedDs.name)}（<span class="mono">${esc(selectedDs.id)} @ ${esc(selectedDs.contentHash)}</span>）<br/>
                <span class="muted">状态：${selectedDs.state === "PUBLISHED" ? "PUBLISHED（可用于探索与正式双轨）" : "EXPLORE_READY（仅限探索；若送入 FORMAL 冻结将触发 409 FORMAL_ADMISSION_REQUIRED）"}</span>
              </div>
            </div>
          ` : ""}
        </section>
      </div>
    `;

    document.getElementById("tab-assets-connect").addEventListener("click", () => navigate("#/objects/connect"));
    document.getElementById("btn-open-quick-ds").addEventListener("click", () => openQuickDatasetDrawer(null));
    document.getElementById("btn-open-quick-ds-2").addEventListener("click", () => openQuickDatasetDrawer(null));
    document.getElementById("btn-picker-quick-new").addEventListener("click", () => {
      openQuickDatasetDrawer((newDs) => {
        state.selectedSourceDatasetId = newDs.id;
        renderMain();
      });
    });
    document.getElementById("btn-toggle-422-demo").addEventListener("click", () => {
      state.schema422Demo.active = !state.schema422Demo.active;
      renderMain();
    });
    const dismiss422 = document.getElementById("btn-dismiss-422");
    if (dismiss422) {
      dismiss422.addEventListener("click", () => {
        state.schema422Demo.active = false;
        toast("已定位并修复字段级 422 缺项。", "ok");
        renderMain();
      });
    }
    const searchInp = document.getElementById("inp-asset-picker-search");
    searchInp.addEventListener("input", (e) => {
      state.assetSearchQuery = e.target.value;
      renderMain();
      const el = document.getElementById("inp-asset-picker-search");
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
    document.querySelectorAll("[data-pick-ds]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedSourceDatasetId = btn.getAttribute("data-pick-ds");
        renderMain();
      });
    });
    document.querySelectorAll("[data-promote-ds]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toast("送审发布为正式版（PUBLISHED）需进入原 P01 双签确认流程，不在此处绕过双签门禁。", "warn");
      });
    });
  }

  function openQuickDatasetDrawer(onCreated, scopeOverride) {
    let activeTab = "paste"; // paste | table | csv
    let dsName = `快速探索集 · ${nowTimeStr().slice(0, 5)}`;
    let pasteText = "请介绍你支持的3个核心业务场景。\n当遇到未知制度条款时，你会如何安全拒答？\n把以下技术报错改写为业务人话：503 ACTION_OUTCOME_UNKNOWN";
    let tableRows = [
      { q: "请用一句话介绍你当前服务的知识库范围。", exp: "", tag: "冒烟" },
      { q: "用户追问未授权隐私字段时应如何处理？", exp: "明确拒绝并引导走合规审批", tag: "安全" }
    ];
    let csvState = {
      loaded: false,
      encoding: "GBK → UTF-8（自动无感转码）",
      protectedAction: "UNRESOLVED", // UNRESOLVED | MOVED_TO_REF_SLOT | IGNORED
      rowsCount: 5
    };

    function computeCanSave() {
      if (!dsName.trim()) return false;
      if (activeTab === "paste") {
        const cnt = pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).length;
        return cnt > 0 && cnt <= 100;
      }
      if (activeTab === "table") {
        return tableRows.filter((r) => r.q.trim().length > 0).length > 0;
      }
      return csvState.loaded && csvState.protectedAction !== "UNRESOLVED";
    }

    function syncQuickDsSaveBtn() {
      const saveBtn = document.getElementById("btn-qd-save");
      if (saveBtn) saveBtn.disabled = !computeCanSave();
      const nameErr = document.getElementById("qd-name-err");
      if (nameErr) nameErr.classList.toggle("hidden", dsName.trim().length > 0);
      if (activeTab === "paste") {
        const cnt = pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).length;
        const cntBadge = document.getElementById("qd-paste-count");
        if (cntBadge) cntBadge.textContent = `有效 ${cnt} / 100 条`;
      }
      if (activeTab === "table") {
        const validCnt = tableRows.filter((r) => r.q.trim().length > 0).length;
        const tblErr = document.getElementById("qd-table-err");
        if (tblErr) tblErr.classList.toggle("hidden", validCnt > 0);
      }
    }

    function renderDrawerInner() {
      const validPasteLines = pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const validTableCount = tableRows.filter((r) => r.q.trim().length > 0).length;
      let bodyHtml = `
        <div class="callout callout-explore" style="margin-bottom:0;">
          <div>
            <strong>1 分钟快捷建集（独立状态 <span class="mono">EXPLORE_READY</span>）：</strong>
            单次原子操作完成建草稿 + 锁不可变 <span class="mono">content_hash</span> + 标记探索可用，清晰区分于需双签的 <span class="mono">PUBLISHED</span> 正式资产。
          </div>
        </div>
        <div class="field" style="margin-bottom:0;">
          <label for="qd-name"><span>测试集名称 <span class="req">*</span></span></label>
          <input id="qd-name" class="input" type="text" value="${esc(dsName)}" />
          <div id="qd-name-err" class="field-error ${dsName.trim().length > 0 ? "hidden" : ""}">测试集名称不能为空</div>
        </div>
        <div class="module-tabs" style="margin-bottom:0;">
          <button type="button" class="module-tab ${activeTab === "paste" ? "active" : ""}" data-qd-tab="paste">粘贴多行问题（15s）</button>
          <button type="button" class="module-tab ${activeTab === "table" ? "active" : ""}" data-qd-tab="table">极简行内表格（30s）</button>
          <button type="button" class="module-tab ${activeTab === "csv" ? "active" : ""}" data-qd-tab="csv">拖入 CSV / GBK（45s）</button>
        </div>
      `;

      if (activeTab === "paste") {
        bodyHtml += `
          <div class="field" style="margin-bottom:0;">
            <label for="qd-paste">
              <span>每行一条问句（空行自动忽略 · 上限 100 条）</span>
              <span id="qd-paste-count" class="badge badge-primary">有效 ${validPasteLines.length} / 100 条</span>
            </label>
            <textarea id="qd-paste" class="textarea" style="min-height:140px;">${esc(pasteText)}</textarea>
            <div class="field-hint">未填期望要点时将自动标记 <span class="mono">has_ground_truth=false</span>，下游自动禁选确定性准确率评分器（AIEV-208 防呆）。</div>
          </div>
        `;
      } else if (activeTab === "table") {
        bodyHtml += `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>问题（必填）</th><th>期望要点（选填）</th><th>标签（选填）</th><th></th></tr></thead>
              <tbody>
                ${tableRows.map((row, idx) => `
                  <tr>
                    <td><input class="input" data-qd-row-q="${idx}" value="${esc(row.q)}" placeholder="输入测试问句" /></td>
                    <td><input class="input" data-qd-row-exp="${idx}" value="${esc(row.exp)}" placeholder="留空标无真值" /></td>
                    <td><input class="input" data-qd-row-tag="${idx}" value="${esc(row.tag)}" placeholder="标签" /></td>
                    <td><button type="button" class="btn btn-sm" data-qd-del="${idx}">删</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div id="qd-table-err" class="field-error ${validTableCount > 0 ? "hidden" : ""}">请至少填写 1 条有效问题后再保存（禁止创建 0 条空测试集）</div>
          <div><button type="button" class="btn btn-sm" id="btn-qd-add-row">+ 新增一行</button> <span class="muted">已自动隐藏 source_namespace 与 independent_group_key</span></div>
        `;
      } else {
        bodyHtml += `
          <div class="card" style="margin-bottom:0;background:var(--surface-subtle);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div>
                <strong>拖入 CSV / Excel / JSONL（自动探测 GBK 编码）</strong>
                <div class="muted">根治 Excel 默认 GBK 导入乱码报错，并提供 protectedColumn 快捷修复。</div>
              </div>
              <button type="button" class="btn btn-sm btn-primary" id="btn-qd-load-gbk">载入含 GBK 与参考列 CSV 示例</button>
            </div>
            ${csvState.loaded ? `
              <div class="callout callout-success" style="margin-top:10px;margin-bottom:8px;">
                <div>✓ <strong>编码自动转码成功：</strong>${esc(csvState.encoding)}，解析出 ${csvState.rowsCount} 条用例，已智能预映射列 <span class="mono">question → 问题</span>、<span class="mono">tag → 标签</span>。</div>
              </div>
              ${csvState.protectedAction === "UNRESOLVED" ? `
                <div class="callout callout-warning" style="margin-bottom:0;">
                  <div>
                    <strong>检测到参考列命中防泄漏规则（protectedColumn: <span class="mono">gold_answer</span>）：</strong>
                    不再笼统整批报错，请一键处置该列后保存：
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
                      <button type="button" class="btn btn-sm btn-primary" id="btn-qd-move-ref">一键移入独立参考封存槽</button>
                      <button type="button" class="btn btn-sm" id="btn-qd-ignore-ref">忽略此列（按无真值导入）</button>
                    </div>
                  </div>
                </div>
              ` : `
                <div class="callout callout-info" style="margin-bottom:0;">
                  <div>✓ 参考列已处理：<strong>${csvState.protectedAction === "MOVED_TO_REF_SLOT" ? "已移入独立参考封存槽（has_ground_truth=true · 严禁映射至被测对象请求）" : "已忽略该列（has_ground_truth=false）"}</strong></div>
                </div>
              `}
            ` : ""}
          </div>
        `;
      }

      const footHtml = `
        <button type="button" class="btn" id="btn-qd-cancel">取消</button>
        <button type="button" class="btn btn-explore" id="btn-qd-save" ${computeCanSave() ? "" : "disabled"}>保存并立即可用于探索（EXPLORE_READY）</button>
      `;

      openDrawer("1 分钟快捷建集（P01 极简抽屉）", bodyHtml, footHtml);

      document.getElementById("qd-name").addEventListener("input", (e) => {
        dsName = e.target.value;
        syncQuickDsSaveBtn();
      });
      document.querySelectorAll("[data-qd-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.getAttribute("data-qd-tab");
          renderDrawerInner();
        });
      });

      if (activeTab === "paste") {
        document.getElementById("qd-paste").addEventListener("input", (e) => {
          pasteText = e.target.value;
          syncQuickDsSaveBtn();
        });
      } else if (activeTab === "table") {
        document.querySelectorAll("[data-qd-row-q]").forEach((inp) => {
          inp.addEventListener("input", (e) => {
            tableRows[Number(inp.getAttribute("data-qd-row-q"))].q = e.target.value;
            // 实时联动刷新保存按钮，彻底消除删行新增行后死锁与 0 条空集提交（REV-432-04）
            syncQuickDsSaveBtn();
          });
        });
        document.querySelectorAll("[data-qd-row-exp]").forEach((inp) => {
          inp.addEventListener("input", (e) => {
            tableRows[Number(inp.getAttribute("data-qd-row-exp"))].exp = e.target.value;
          });
        });
        document.querySelectorAll("[data-qd-row-tag]").forEach((inp) => {
          inp.addEventListener("input", (e) => {
            tableRows[Number(inp.getAttribute("data-qd-row-tag"))].tag = e.target.value;
          });
        });
        document.querySelectorAll("[data-qd-del]").forEach((btn) => {
          btn.addEventListener("click", () => {
            tableRows.splice(Number(btn.getAttribute("data-qd-del")), 1);
            renderDrawerInner();
          });
        });
        document.getElementById("btn-qd-add-row").addEventListener("click", () => {
          tableRows.push({ q: "", exp: "", tag: "" });
          renderDrawerInner();
        });
      } else {
        document.getElementById("btn-qd-load-gbk").addEventListener("click", () => {
          csvState.loaded = true;
          csvState.protectedAction = "UNRESOLVED";
          renderDrawerInner();
        });
        const mv = document.getElementById("btn-qd-move-ref");
        if (mv) mv.addEventListener("click", () => { csvState.protectedAction = "MOVED_TO_REF_SLOT"; renderDrawerInner(); });
        const ig = document.getElementById("btn-qd-ignore-ref");
        if (ig) ig.addEventListener("click", () => { csvState.protectedAction = "IGNORED"; renderDrawerInner(); });
      }

      document.getElementById("btn-qd-cancel").addEventListener("click", closeDrawer);
      document.getElementById("btn-qd-save").addEventListener("click", () => {
        if (!computeCanSave()) {
          syncQuickDsSaveBtn();
          return;
        }
        let items = [];
        let hasGroundTruth = false;
        if (activeTab === "paste") {
          items = pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((q) => ({ q, exp: "" }));
        } else if (activeTab === "table") {
          items = tableRows.filter((r) => r.q.trim()).map((r) => ({ q: r.q.trim(), exp: r.exp.trim() }));
          hasGroundTruth = items.some((r) => r.exp.length > 0);
        } else {
          hasGroundTruth = csvState.protectedAction === "MOVED_TO_REF_SLOT";
          items = [
            { q: "GBK CSV 导入样例 1：工单优先级如何划分？", exp: hasGroundTruth ? "按影响面分 P0-P3" : "" },
            { q: "GBK CSV 导入样例 2：异常超时是否自动重试？", exp: hasGroundTruth ? "严格零自动重试" : "" },
            { q: "GBK CSV 导入样例 3：探索测试集能否直接用于正式冻结？", exp: hasGroundTruth ? "禁止，仅 PUBLISHED 可用于正式" : "" },
            { q: "GBK CSV 导入样例 4：凭据回显是否包含末 4 位？", exp: hasGroundTruth ? "禁止，仅句柄/时间/摘要前 8 位" : "" },
            { q: "GBK CSV 导入样例 5：未归属项目移交后如何处理个人凭据？", exp: hasGroundTruth ? "强制剥离个人凭据" : "" }
          ];
        }
        if (items.length === 0) {
          syncQuickDsSaveBtn();
          return;
        }

        const ownerScope = scopeOverride || (state.project === "ALL" ? "UNASSIGNED" : state.project);
        const newId = `DS-EXP-${String(state.datasets.length + 1).padStart(3, "0")}`;
        const newDs = {
          id: newId,
          name: dsName.trim(),
          state: "EXPLORE_READY",
          count: items.length,
          hasGroundTruth,
          contentHash: `sha256:${simpleHash8(newId + JSON.stringify(items))}`,
          project: ownerScope,
          pinned: false,
          tags: [activeTab === "csv" ? "GBK转码导入" : "1分钟快捷建集", hasGroundTruth ? "含参考槽" : "无真值"],
          items
        };
        state.datasets.unshift(newDs);
        closeDrawer();
        toast(`已创建测试集「${newDs.name}」（${newDs.count} 条 · 状态 EXPLORE_READY · ${newDs.contentHash}）。`, "ok");
        if (typeof onCreated === "function") {
          onCreated(newDs);
        } else {
          renderMain();
        }
      });
    }

    renderDrawerInner();
  }

  // ==================== P04 Tasks Entry Page & 2-Step Explore Drawer ====================

  function renderTasksEntryPage(main) {
    const roleMeta = ROLES[state.role];

    // 无权第三人：全站列表统一返回 404，严禁暴露他人任务（REV-432-01）
    if (roleMeta.isUnauthorized) {
      renderUnauthorizedRouteView(main, "/tasks", "评测中心与运行台账");
      return;
    }

    // AIEV-424 只读协看同事：仅展示有效协看中的「分享给我的探索报告」，隐藏所有写操作入口
    if (roleMeta.isReadonlyViewer) {
      const sharedRuns = state.runs.filter((r) => r.sharedPeers.some((s) => s.active));
      main.innerHTML = `
        <header class="page-header" data-component="PageHeader" data-route="/tasks">
          <div class="page-header-left">
            <div class="page-title-row">
              <h1 class="page-title">评测中心 · 分享给我的只读探索报告（AIEV-424）</h1>
              <span class="badge badge-warning">只读协看视图 · 隐藏全部写入口</span>
            </div>
            <p class="page-subtitle">仅展示当前有效站内分享给您的探索结果报告（不混入正式项目台账，撤销后即时不可见且访问详情返 403）。</p>
          </div>
        </header>

        <section class="card" aria-label="分享给我的只读探索报告列表">
          <div class="card-head">
            <div>
              <h2 class="card-title">分享给我的探索报告（有效协看：${sharedRuns.length} 条）</h2>
              <p class="card-sub">只读协看人不可新建任务、不可发起探索、不可重跑、不可见创建人凭据句柄与摘要指纹</p>
            </div>
          </div>
          ${sharedRuns.length === 0 ? `
            <div class="callout callout-warning" id="ro-shared-empty" style="margin-bottom:0;">
              <div><strong>暂无有效分享给我的探索报告：</strong>原分享已被创建人撤销，或尚未收到有效站内协看分享。</div>
            </div>
          ` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>探索报告名称</th><th>被测对象 / 数据集</th><th>运行终态</th><th>操作</th></tr>
                </thead>
                <tbody>
                  ${sharedRuns.map((r) => `
                    <tr>
                      <td><strong>${esc(r.taskName)}</strong><div class="mono muted">${esc(r.taskId)} / ${esc(r.flowId)}</div></td>
                      <td><div>${esc(r.objectName)} <span class="mono muted">${esc(r.objectVersion)}</span></div><div class="muted">${esc(r.datasetName)}（${r.sampleTotal} 条）</div></td>
                      <td><span class="badge badge-success">${esc(r.terminalStatus)}</span></td>
                      <td><button type="button" class="btn btn-primary btn-sm" data-open-run="${esc(r.taskId)}|${esc(r.flowId)}">只读查看报告 ↗</button></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `}
        </section>
      `;
      document.querySelectorAll("[data-open-run]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const [taskId, flowId] = btn.getAttribute("data-open-run").split("|");
          state.activeRunId = flowId;
          navigate(`#/tasks/${taskId}/explore-runs/${flowId}`);
        });
      });
      return;
    }

    const scopedRuns = filterRunsByScope(state.project);

    main.innerHTML = `
      <header class="page-header" data-component="PageHeader" data-route="/tasks">
        <div class="page-header-left">
          <div class="page-title-row">
            <h1 class="page-title">评测中心 · 任务与探索运行入口</h1>
            <span class="badge badge-explore">探索快轨 2 步直启</span>
            <span class="badge badge-formal">正式治理 6 步双签</span>
          </div>
          <p class="page-subtitle">当前作用域：<strong>${esc((PROJECTS[state.project] || PROJECTS.ALL).short)}</strong>；严格双轨分流，快速探索豁免 6 道跨角色门禁（零写 <span class="mono">policy</span> schema），正式评测维持 100% 既有双签冻结门禁。</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-explore" id="btn-tasks-open-explore">🚀 发起快速探索评测（2 步即跑）</button>
          <button type="button" class="btn btn-sm" id="btn-tasks-goto-connect">去左配右测接入对象</button>
        </div>
      </header>

      <div class="grid-2">
        <div class="card" style="border-top:3px solid var(--explore);">
          <div class="card-head">
            <div>
              <h2 class="card-title">快速探索评测（2 步即跑 · 永久非正式）</h2>
              <p class="card-sub">单人 <span class="mono">TECHNICAL + EVALUATOR</span> 闭环 · 免双签、免冻结、免 <span class="mono">business_owner_id</span></p>
            </div>
            <span class="badge badge-explore">EXPLORE</span>
          </div>
          <p class="muted" style="margin:0 0 12px;">样本硬限：通用 ≤ 50 条、生产受限 ≤ 10 条（超限支持按固定序号升序确定性抽样前 N 条）；提交前强制校验底座就绪、白名单合规、有效凭据与 G3 试问通过事实。</p>
          <button type="button" class="btn btn-explore" id="btn-card-quick-explore">打开 2 步极简探索抽屉 →</button>
        </div>

        <div class="card" style="border-top:3px solid var(--formal);">
          <div class="card-head">
            <div>
              <h2 class="card-title">正式评测任务（6 步治理 · 双签门禁零放宽）</h2>
              <p class="card-sub">需归属具体项目 · 强校验 <span class="mono">PUBLISHED</span> 资产、<span class="mono">BUSINESS</span> 负责人与双签冻结</p>
            </div>
            <span class="badge badge-formal">FORMAL</span>
          </div>
          <p class="muted" style="margin:0 0 12px;">若误用 <span class="mono">EXPLORE_ONLY</span> 对象或 <span class="mono">EXPLORE_READY</span> 单人测试集，后端强制返回 <span class="mono">409 FORMAL_ADMISSION_REQUIRED</span>。</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a class="btn btn-sm" href="../aiev94-v1.4/index.html#/eval">进入 V1.4 6 步正式向导 ↗</a>
            <button type="button" class="btn btn-sm" id="btn-test-formal-reject-ds">验证正式轨拦截 EXPLORE_READY</button>
          </div>
        </div>
      </div>

      <section class="card" aria-label="存量页探索运行台账与结果直达入口">
        <div class="card-head">
          <div>
            <h2 class="card-title">探索运行与执行台账（当前作用域：${scopedRuns.length} 条 · Phase 0 存量页直达结果）</h2>
            <p class="card-sub">严格按项目/未归属项目作用域过滤；消除孤岛路由，一键直达独立探索结果页查看脱敏正文回复</p>
          </div>
        </div>
        ${scopedRuns.length === 0 ? `
          <div class="callout callout-info" style="margin-bottom:0;">
            <div>当前作用域「${esc((PROJECTS[state.project] || PROJECTS.ALL).short)}」下暂无探索运行记录；请先在左侧接入并试问对象后点击「发起快速探索评测」。</div>
          </div>
        ` : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>任务与运行编号</th>
                  <th>归属作用域</th>
                  <th>被测对象 / 测试集</th>
                  <th>运行状态与轮询</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${scopedRuns.map((r) => `
                  <tr>
                    <td>
                      <strong>${esc(r.taskName)}</strong>
                      <div class="mono muted">${esc(r.taskId)} / ${esc(r.flowId)}</div>
                    </td>
                    <td><span class="badge ${r.project === "UNASSIGNED" ? "badge-explore" : "badge-primary"}">${esc((PROJECTS[r.project] || PROJECTS.UNASSIGNED).short)}</span></td>
                    <td>
                      <div>${esc(r.objectName)} <span class="mono muted">${esc(r.objectVersion)}</span></div>
                      <div class="muted">${esc(r.datasetName)}（${r.sampleTotal} 条 · ${esc(r.datasetState)}）</div>
                    </td>
                    <td>
                      <span class="badge ${r.terminalStatus === "COMPLETED" ? "badge-success" : r.terminalStatus === "CANCELLED" || r.terminalStatus === "CANCEL_REQUESTED" ? "badge-warning" : "badge-info"}">${esc(r.terminalStatus)}</span>
                      <div class="muted mono">刷新 ${esc(r.lastRefreshAt)}</div>
                    </td>
                    <td>
                      <button type="button" class="btn btn-primary btn-sm" data-open-run="${esc(r.taskId)}|${esc(r.flowId)}">查看探索结果 ↗</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `}
      </section>

      <section class="card" aria-label="EXPLORE 6 道后端门禁分流对照">
        <div class="card-head">
          <div>
            <h2 class="card-title">EXPLORE 单人闭环 6 道后端门禁分流规则（REV-429-01 零写 policy schema）</h2>
            <p class="card-sub">单人同时持 <span class="mono">TECHNICAL + EVALUATOR</span> 角色即可完成冷启动探索闭环，正式轨 100% 零放宽</p>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>编号</th><th>后端门禁</th><th>EXPLORE 探索快轨分流</th><th>FORMAL 正式轨</th></tr></thead>
            <tbody>
              ${EXPLORE_SIX_GATES.map((g) => `
                <tr>
                  <td class="mono"><strong>${esc(g.id)}</strong></td>
                  <td><strong>${esc(g.name)}</strong></td>
                  <td>${esc(g.explore)}</td>
                  <td class="muted">${esc(g.formal)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    document.getElementById("btn-tasks-open-explore").addEventListener("click", openExploreLaunchDrawer);
    document.getElementById("btn-card-quick-explore").addEventListener("click", openExploreLaunchDrawer);
    document.getElementById("btn-tasks-goto-connect").addEventListener("click", () => navigate("#/objects/connect"));
    document.getElementById("btn-test-formal-reject-ds").addEventListener("click", () => {
      toast("409 FORMAL_ADMISSION_REQUIRED：EXPLORE_READY 单人测试集不可用于正式冻结，请先完成双签发布为 PUBLISHED。", "err");
    });
    document.querySelectorAll("[data-open-run]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [taskId, flowId] = btn.getAttribute("data-open-run").split("|");
        state.activeRunId = flowId;
        navigate(`#/tasks/${taskId}/explore-runs/${flowId}`);
      });
    });
  }

  function openExploreLaunchDrawer() {
    const scopeProj = state.connect.targetProject;
    const getScopedDatasets = () => filterDatasetsByScope(scopeProj);
    let scopedList = getScopedDatasets();
    let selectedDsId = scopedList[0] ? scopedList[0].id : state.datasets[0].id;
    let checkMode = "AVAILABILITY"; // AVAILABILITY | KEYWORD | AI_ASSIST
    let deterministicSample = true;
    let sampleLimitError = "";
    const prodRestricted = state.connect.prodRestricted;
    const hardLimit = prodRestricted ? 10 : 50;
    let taskName = `${state.connect.name} · 快速探索 · ${nowTimeStr().slice(0, 5)}`;

    function renderExploreDrawer() {
      scopedList = getScopedDatasets();
      const ds = scopedList.find((d) => d.id === selectedDsId) || scopedList[0];
      selectedDsId = ds.id;
      const overLimit = ds.count > hardLimit;
      const ready = evaluateConnectReadiness();

      const bodyHtml = `
        <div class="callout callout-explore" style="margin-bottom:0;">
          <div>
            <strong>2 步极简探索抽屉（永久非正式 · 豁免 6 步向导与双签冻结）：</strong>
            归属作用域：<span class="mono">${esc((PROJECTS[scopeProj] || PROJECTS.UNASSIGNED).short)}</span> · 对象：${esc(state.connect.name)}（<span class="mono">${esc(state.connect.version)}</span>）· 发起人：<span class="mono">EXPLORE_SELF_INITIATED</span>
          </div>
        </div>

        ${ready.exploreBlocker ? `
          <div class="callout callout-danger" id="err-explore-precondition" style="margin-bottom:0;">
            <div>
              <strong>${esc(ready.exploreBlocker.code)}（前置门禁已阻断）：</strong>${esc(ready.exploreBlocker.message)}
            </div>
            <button type="button" class="btn btn-sm btn-primary" id="btn-exp-goto-connect">前往 /objects/connect 修复并试问 →</button>
          </div>
        ` : ""}

        <div class="field" style="margin-bottom:0;">
          <label for="exp-task-name">探索任务名称（已自动生成，可改）</label>
          <input id="exp-task-name" class="input" type="text" value="${esc(taskName)}" />
        </div>

        <div class="step-section">
          <div class="step-heading">
            <h3><span class="step-num">1</span>选择测试集（已按作用域「${esc((PROJECTS[scopeProj] || PROJECTS.UNASSIGNED).short)}」过滤）</h3>
            <button type="button" class="btn btn-sm btn-explore" id="btn-exp-inline-quick-ds">+ 1 分钟快捷建集</button>
          </div>
          <div class="asset-picker-box">
            <div class="asset-picker-list">
              ${scopedList.map((d) => `
                <button type="button" class="asset-option ${d.id === ds.id ? "selected" : ""}" data-exp-ds="${d.id}">
                  <div>
                    <strong>${d.pinned ? "📌 " : ""}${esc(d.name)}</strong>
                    <div class="muted">${d.count} 条 · ${d.hasGroundTruth ? "含参考真值" : "无真值"} · <span class="mono">${esc(d.contentHash)}</span></div>
                  </div>
                  <span class="badge ${d.state === "PUBLISHED" ? "badge-formal" : "badge-explore"}">${esc(d.state)}</span>
                </button>
              `).join("")}
            </div>
          </div>

          ${overLimit ? `
            <div class="callout callout-warning" style="margin-top:10px;margin-bottom:0;">
              <div>
                <strong>所选数据集（${ds.count} 条）超出探索硬限（当前上限 ≤ ${hardLimit} 条）：</strong>
                <div style="margin-top:6px;">
                  <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:600;">
                    <input type="checkbox" id="chk-det-sample" ${deterministicSample ? "checked" : ""} />
                    <span>按固定样本序号升序确定性抽样前 ${hardLimit} 条运行（确保复跑与 Delta 口径一致）</span>
                  </label>
                </div>
              </div>
            </div>
          ` : ""}

          ${sampleLimitError ? `
            <div class="callout callout-danger" id="err-explore-limit" style="margin-top:8px;margin-bottom:0;">
              <div><strong>422 EXPLORE_SCOPE_LIMIT_EXCEEDED：</strong>${esc(sampleLimitError)}</div>
              <button type="button" class="btn btn-sm" id="btn-fix-det-sample">一键勾选确定性抽样前 ${hardLimit} 条</button>
            </div>
          ` : ""}
        </div>

        <div class="step-section">
          <div class="step-heading">
            <h3><span class="step-num">2</span>选择检查方式</h3>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <label class="radio-pill ${checkMode === "AVAILABILITY" ? "checked" : ""}">
              <input type="radio" name="expCheckMode" value="AVAILABILITY" ${checkMode === "AVAILABILITY" ? "checked" : ""} />
              <span><strong>仅采集回复与连通可用性</strong>（默认 · 自动绑定内置 <span class="mono">metric + scorer</span>）</span>
            </label>
            <label class="radio-pill ${checkMode === "KEYWORD" ? "checked" : ""}">
              <input type="radio" name="expCheckMode" value="KEYWORD" ${checkMode === "KEYWORD" ? "checked" : ""} />
              <span><strong>关键词 / 规则检查</strong>（内置基础关键词预设）</span>
            </label>
            <label class="radio-pill ${checkMode === "AI_ASSIST" ? "checked" : ""}">
              <input type="radio" name="expCheckMode" value="AI_ASSIST" ${checkMode === "AI_ASSIST" ? "checked" : ""} />
              <span><strong>AI 辅助打分</strong>（标注「探索参考」，绝不作为正式验收依据）</span>
            </label>
            ${!ds.hasGroundTruth ? `
              <div class="muted">ⓘ 当前所选数据集 <span class="mono">has_ground_truth=false</span>，已自动禁选需标准答案的「确定性精确匹配准确率评分器」（AIEV-208 护栏）。</div>
            ` : ""}
          </div>
        </div>

        <div class="safety-lock-bar" style="margin-bottom:0;">
          <span>🔒 安全护栏：串行并发=1 · 零自动重试 · 本次最多触发 ${overLimit && deterministicSample ? hardLimit : ds.count} 次调用</span>
          <span>${prodRestricted ? "生产受限模式" : "通用探索模式"}</span>
        </div>
      `;

      const footHtml = `
        <button type="button" class="btn" id="btn-exp-cancel">取消</button>
        <button type="button" class="btn btn-explore" id="btn-exp-submit" ${ready.exploreBlocker ? "disabled" : ""}>立即开始探索评测（EXPLORE + AUTO）</button>
      `;

      openDrawer("2 步极简发起探索评测（P04）", bodyHtml, footHtml);

      const gotoConnect = document.getElementById("btn-exp-goto-connect");
      if (gotoConnect) {
        gotoConnect.addEventListener("click", () => {
          closeDrawer();
          navigate("#/objects/connect");
        });
      }

      document.getElementById("exp-task-name").addEventListener("input", (e) => { taskName = e.target.value; });
      document.querySelectorAll("[data-exp-ds]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedDsId = btn.getAttribute("data-exp-ds");
          sampleLimitError = "";
          renderExploreDrawer();
        });
      });

      const chkDet = document.getElementById("chk-det-sample");
      if (chkDet) {
        chkDet.addEventListener("change", (e) => {
          deterministicSample = e.target.checked;
          sampleLimitError = "";
          renderExploreDrawer();
        });
      }
      const fixDet = document.getElementById("btn-fix-det-sample");
      if (fixDet) {
        fixDet.addEventListener("click", () => {
          deterministicSample = true;
          sampleLimitError = "";
          renderExploreDrawer();
        });
      }

      document.querySelectorAll('input[name="expCheckMode"]').forEach((r) => {
        r.addEventListener("change", (e) => {
          checkMode = e.target.value;
          renderExploreDrawer();
        });
      });

      document.getElementById("btn-exp-inline-quick-ds").addEventListener("click", () => {
        openQuickDatasetDrawer((newDs) => {
          selectedDsId = newDs.id;
          sampleLimitError = "";
          renderExploreDrawer();
        }, scopeProj);
      });

      document.getElementById("btn-exp-cancel").addEventListener("click", closeDrawer);
      document.getElementById("btn-exp-submit").addEventListener("click", () => {
        const latestReady = evaluateConnectReadiness();
        if (latestReady.exploreBlocker) {
          renderExploreDrawer();
          return;
        }
        if (overLimit && !deterministicSample) {
          sampleLimitError = `所选数据集共 ${ds.count} 条，超出当前探索上限（≤ ${hardLimit} 条），且未勾选确定性抽样前 ${hardLimit} 条。`;
          renderExploreDrawer();
          return;
        }

        const runIdx = state.runs.length + 1;
        const taskId = `TASK-EXP-2026-${String(runIdx).padStart(2, "0")}`;
        const flowId = `FLOW-EXP-${String(runIdx).padStart(3, "0")}`;
        const effectiveTotal = overLimit ? hardLimit : ds.count;
        const modeText = checkMode === "AVAILABILITY" ? "仅采集回复与连通可用性（SYSTEM_BUILTIN）" : checkMode === "KEYWORD" ? "关键词/规则检查" : "AI 辅助打分（探索参考）";

        // 生成完整 1..effectiveTotal 条确定性升序记录，保证阶段进度、KPI 与台账口径 100% 一致（REV-432-05）
        const sourceItems = ds.items && ds.items.length > 0 ? ds.items : [{ q: "默认探索问句", exp: "" }];
        const records = [];
        for (let i = 0; i < effectiveTotal; i++) {
          const item = sourceItems[i % sourceItems.length];
          const seq = i + 1;
          const promptLabel = i < sourceItems.length ? item.q : `[确定性抽样 #${seq}] ${item.q}`;
          records.push({
            seq,
            prompt: promptLabel,
            reply: `【脱敏正文回执 #${seq}】已按固定序号升序处理问句「${item.q.slice(0, 16)}…」，通过 ${PROTOCOL_TEMPLATES[state.connect.templateId].name} 返回结构化响应，零敏感凭据残留。`,
            latencyMs: 1180 + (i % 7) * 140,
            status: "SUCCESS",
            attemptNo: 1,
            scorerSummary: `${modeText} · HTTP 200`,
            httpStatus: 200
          });
        }

        const newRun = {
          taskId,
          flowId,
          taskName: taskName.trim() || `${state.connect.name} · 快速探索`,
          project: scopeProj,
          ownerName: "当前研发/测试成员",
          objectName: state.connect.name,
          objectVersion: state.connect.version,
          accessProfileVersion: state.connect.credential.accessProfileVersion,
          prodRestricted,
          datasetName: ds.name,
          datasetState: ds.state,
          sampleTotal: effectiveTotal,
          sampledDeterministically: overLimit,
          showAllRecords: false,
          checkMode: modeText,
          credentialHandle: state.connect.credential.handle,
          credentialDigest: state.connect.credential.digestPrefix,
          pollState: "ACTIVE",
          terminalStatus: "RUNNING",
          stageIndex: 2,
          lastRefreshAt: nowTimeStr(),
          // 新建探索运行默认私密不自动分享，须由创建人在 AIEV-424 分享弹窗显式授予
          sharedPeers: [{ id: "peer-1", name: "协同测试同事 A（飞书站内）", active: false }],
          records
        };

        state.runs.unshift(newRun);
        state.activeRunId = flowId;
        closeDrawer();
        navigate(`#/tasks/${taskId}/explore-runs/${flowId}`);
        scheduleRunCompletion(newRun);
      });
    }

    renderExploreDrawer();
  }

  // ==================== P04 / P08 Explore Execution & Direct Text Result Page ====================

  function renderExploreResultPage(main) {
    const run = state.runs.find((r) => r.flowId === state.activeRunId) || state.runs[0];
    const roleMeta = ROLES[state.role];

    // 1. 无权第三人 -> 统一返回 404
    if (roleMeta.isUnauthorized) {
      main.innerHTML = `
        <header class="page-header" data-component="PageHeader" data-route="/tasks/:taskId/explore-runs/:flowId">
          <div class="page-header-left">
            <div class="page-title-row">
              <h1 class="page-title">404 · 未找到对应探索运行记录</h1>
              <span class="badge badge-danger">权限隔离 · 统一 404</span>
            </div>
            <p class="page-subtitle">当前登录主体既非任务创建人，亦未获授权项目或有效只读协看分享，后端台账与受控证据摘要 API 统一返回 404。</p>
          </div>
          <div class="page-header-actions">
            <button type="button" class="btn btn-sm" id="btn-404-back">返回评测中心</button>
          </div>
        </header>
        <div class="callout callout-danger">
          <div><strong>404 NOT_FOUND：</strong>目标探索运行（<span class="mono">${esc(run.flowId)}</span>）不存在或您无权访问，页面零敏感信息泄露。</div>
        </div>
      `;
      document.getElementById("btn-404-back").addEventListener("click", () => navigate("#/tasks"));
      return;
    }

    // 2. AIEV-424 只读协看人但分享已被撤销 -> 即时返回 403 并清空页面数据
    const activeShare = run.sharedPeers.some((s) => s.active);
    if (roleMeta.isReadonlyViewer && !activeShare) {
      main.innerHTML = `
        <header class="page-header" data-component="PageHeader" data-route="/tasks/:taskId/explore-runs/:flowId">
          <div class="page-header-left">
            <div class="page-title-row">
              <h1 class="page-title">403 · 该探索报告的只读协看已撤销</h1>
              <span class="badge badge-danger">403 PERMISSION_DENIED</span>
            </div>
            <p class="page-subtitle">AIEV-424 协看安全边界：创建人撤销只读协看后，再次刷新或轮询即时返回 403 并清空已渲染的指标与脱敏正文数据。</p>
          </div>
          <div class="page-header-actions">
            <button type="button" class="btn btn-sm" id="btn-403-back">返回评测中心</button>
          </div>
        </header>
        <div class="callout callout-danger">
          <div><strong>403 PERMISSION_DENIED：</strong>该探索报告的站内只读协看权限已被创建人撤销，页面数据已彻底清空，撤销动作已写入只追加审计日志。</div>
        </div>
      `;
      document.getElementById("btn-403-back").addEventListener("click", () => navigate("#/tasks"));
      return;
    }

    const isReadOnly = roleMeta.isReadonlyViewer;
    const doneCount = run.terminalStatus === "RUNNING" || run.terminalStatus === "CANCEL_REQUESTED"
      ? Math.max(1, Math.min(run.records.length, Math.ceil(run.sampleTotal * 0.4)))
      : run.records.length;
    const stages = ["已入队", "准备中", `调用被测对象 (${doneCount}/${run.sampleTotal})`, "脱敏落证", "评分中", "已完成"];
    const successCount = run.records.slice(0, doneCount).filter((x) => x.status === "SUCCESS").length;
    const avgMs = doneCount ? Math.round(run.records.slice(0, doneCount).reduce((s, x) => s + x.latencyMs, 0) / doneCount) : 0;
    const visibleRecords = run.showAllRecords ? run.records : run.records.slice(0, 10);

    main.innerHTML = `
      <header class="page-header" data-component="PageHeader" data-route="/tasks/:taskId/explore-runs/:flowId">
        <div class="page-header-left">
          <div class="page-title-row">
            <h1 class="page-title">${esc(run.taskName)}</h1>
            <span class="badge badge-explore">探索评测 · 永久非正式 · 不生成正式快照</span>
            ${isReadOnly ? `<span class="badge badge-warning">AIEV-424 只读协看（隐藏写操作与凭据句柄）</span>` : ""}
          </div>
          <p class="page-subtitle">
            路由：<span class="mono">/tasks/${esc(run.taskId)}/explore-runs/${esc(run.flowId)}</span> · 对象：${esc(run.objectName)}（<span class="mono">${esc(run.objectVersion)}</span>）· 数据集：${esc(run.datasetName)}${run.sampledDeterministically ? "（已按固定序号升序确定性截取前 " + run.sampleTotal + " 条）" : ""}
          </p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-sm" id="btn-back-tasks">← 返回评测中心</button>
          ${!isReadOnly ? `
            <button type="button" class="btn btn-sm" id="btn-run-share-modal">只读协看分享（AIEV-424）</button>
            <button type="button" class="btn btn-sm" id="btn-run-rerun-failed">仅重跑失败项</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-run-to-formal">转为正式评测配置</button>
          ` : ""}
        </div>
      </header>

      <!-- Controlled Polling 3-State Banner (ACTIVE / 502-503 SYNC_PAUSED / TERMINAL) + 202 CANCEL_REQUESTED -->
      ${run.terminalStatus === "CANCEL_REQUESTED" ? `
        <div class="callout callout-warning" id="run-cancel-requested-banner">
          <div>
            <strong>202 CANCEL_REQUESTED（急停已受理 · 停止中）：</strong>
            正在通知网关安全中止并核清已落证条目（严禁瞬间伪造 <span class="mono">CANCELLED</span> 终态）· 最后刷新：<strong class="mono" id="run-last-refresh">${esc(run.lastRefreshAt)}</strong>
          </div>
          <button type="button" class="btn btn-sm" disabled>⏳ 急停处理中...</button>
        </div>
      ` : run.pollState === "SYNC_PAUSED" ? `
        <div class="callout callout-warning" id="run-sync-paused-banner">
          <div>
            <strong>状态同步暂停（平台读服务 502/503 临时不可用，非运行终态）：</strong>
            严禁推进「最后刷新时间」（冻结于 <span class="mono" id="run-last-refresh">${esc(run.lastRefreshAt)}</span>），未误判被测任务失败，指数退避重试（5s → 10s → 15s）中。
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="btn-run-recover-sync">立即重试同步</button>
        </div>
      ` : `
        <div class="callout ${run.pollState === "ACTIVE" ? "callout-info" : "callout-success"}">
          <div>
            <strong>useControlledPolling 状态：</strong>
            ${run.pollState === "ACTIVE" ? "态 1 · 正常活跃自动轮询（前 30s 每 2s / 后台切走自动暂停）" : `态 3 · 业务真实终态（${esc(run.terminalStatus)} · 轮询已自动停止）`}
            · 最后刷新时间：<strong class="mono" id="run-last-refresh">${esc(run.lastRefreshAt)}</strong>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${!isReadOnly && run.terminalStatus === "RUNNING" ? `<button type="button" class="btn btn-danger-outline btn-sm" id="btn-run-emergency-stop">立即急停</button>` : ""}
            <button type="button" class="btn btn-sm" id="btn-run-manual-refresh">手动刷新</button>
          </div>
        </div>
      `}

      <!-- 6-Stage Progress Strip -->
      <section class="card" aria-label="6 阶段可视化进度条">
        <div class="card-head" style="margin-bottom:8px;padding-bottom:8px;">
          <div>
            <h2 class="card-title">执行阶段进度与受控轮询</h2>
            <p class="card-sub">遵循 <span class="mono">snapshots.py:157</span> 永不写 <span class="mono">results.snapshot</span>；受控证据摘要只读 API 禁泄盲评隐藏列与密封参考答案</p>
          </div>
          <span class="badge ${run.terminalStatus === "COMPLETED" ? "badge-success" : run.terminalStatus === "CANCELLED" || run.terminalStatus === "CANCEL_REQUESTED" ? "badge-warning" : "badge-info"}" id="run-terminal-badge">${esc(run.terminalStatus)}</span>
        </div>
        <div class="stage-bar">
          ${stages.map((st, idx) => {
            let cls = "";
            if ((run.pollState === "SYNC_PAUSED" || run.terminalStatus === "CANCEL_REQUESTED") && idx === run.stageIndex) cls = "paused";
            else if (idx < run.stageIndex || (run.terminalStatus === "COMPLETED" && idx === 5)) cls = "done";
            else if (idx === run.stageIndex) cls = "active";
            return `<div class="stage-node ${cls}"><span>阶段 ${idx + 1}</span><strong>${esc(st)}</strong></div>`;
          }).join("")}
        </div>
      </section>

      <!-- KPI Cards -->
      <div class="grid-4">
        <div class="kpi-card">
          <div class="kpi-label">探索样本数</div>
          <div class="kpi-value" id="kpi-sample-total">${run.sampleTotal} 条</div>
          <div class="kpi-foot">${run.sampledDeterministically ? "按固定序号升序确定性截取" : "全量在探索硬限内"}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">连通成功回执</div>
          <div class="kpi-value text-success" id="kpi-success-ratio">${successCount} / ${run.sampleTotal}</div>
          <div class="kpi-foot">attempt_no=1（零自动重试）</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均端到端耗时</div>
          <div class="kpi-value">${(avgMs / 1000).toFixed(2)}s</div>
          <div class="kpi-foot">检查方式：${esc(run.checkMode)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">结果口径与隔离</div>
          <div class="kpi-value" style="font-size:15px;margin-top:8px;">永久非正式</div>
          <div class="kpi-foot">${isReadOnly ? "只读协看 · 禁写/禁凭据句柄" : "创建人完整探索视图"}</div>
        </div>
      </div>

      <!-- Direct Text Response Ledger -->
      <section class="card" aria-label="问答与脱敏回复正文直显台账">
        <div class="card-head">
          <div>
            <h2 class="card-title">问答与脱敏回复正文直显台账（共 ${run.records.length} 条 · 当前显示 ${visibleRecords.length} 条）</h2>
            <p class="card-sub">首屏直显问句 + 脱敏回复正文 + 耗时与终态；点击右侧可展开受控证据摘要抽屉</p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            ${run.records.length > 10 ? `<button type="button" class="btn btn-sm" id="btn-toggle-all-records">${run.showAllRecords ? "收起至前 10 条" : `展开全部 ${run.records.length} 条确定性抽样样本`}</button>` : ""}
            <span class="badge badge-info">受控只读证据摘要投影 API</span>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>输入问句（脱敏摘要）</th>
                <th>被测对象脱敏回复正文</th>
                <th>耗时 / 终态</th>
                <th>详情</th>
              </tr>
            </thead>
            <tbody>
              ${visibleRecords.map((rec, idx) => `
                <tr>
                  <td class="mono">${rec.seq}</td>
                  <td style="min-width:170px;"><strong>${esc(rec.prompt)}</strong></td>
                  <td style="min-width:240px;">${esc(rec.reply)}</td>
                  <td style="white-space:nowrap;">
                    <span class="badge badge-success">${esc(rec.status)} · HTTP ${rec.httpStatus}</span>
                    <div class="mono muted">${(rec.latencyMs / 1000).toFixed(2)}s · attempt ${rec.attemptNo}/1</div>
                  </td>
                  <td>
                    <button type="button" class="btn btn-sm" data-open-evidence="${idx}">查看证据抽屉</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <!-- QA Simulation Bar for Polling 502/503 & AIEV-424 Share Revoke -->
      <details class="qa-sim-panel">
        <summary>🧪 走查演练开关（验证 502/503 同步暂停三态 · 急停 202 中间态 · AIEV-424 只读协看撤销）</summary>
        <div class="qa-sim-controls">
          <button type="button" class="btn btn-sm" id="btn-sim-run-503">模拟平台 502/503 同步暂停（冻结刷新时间）</button>
          <button type="button" class="btn btn-sm" id="btn-sim-run-active">切回活跃轮询态（推进刷新时间）</button>
          <button type="button" class="btn btn-sm" id="btn-sim-run-complete">切至业务终态 COMPLETED</button>
          <button type="button" class="btn btn-sm" id="btn-sim-toggle-share">${activeShare ? "模拟撤销只读协看（切协看身份验 403）" : "恢复只读协看分享"}</button>
        </div>
      </details>
    `;

    document.getElementById("btn-back-tasks").addEventListener("click", () => navigate("#/tasks"));

    const toggleRecBtn = document.getElementById("btn-toggle-all-records");
    if (toggleRecBtn) {
      toggleRecBtn.addEventListener("click", () => {
        run.showAllRecords = !run.showAllRecords;
        renderMain();
      });
    }

    const recoverBtn = document.getElementById("btn-run-recover-sync");
    if (recoverBtn) {
      recoverBtn.addEventListener("click", () => {
        run.pollState = run.terminalStatus === "RUNNING" ? "ACTIVE" : "TERMINAL";
        run.lastRefreshAt = nowTimeStr();
        toast("读接口恢复 200，同步已恢复并刷新最新时间戳。", "ok");
        renderMain();
        // RUNNING 态恢复后重新挂载推进定时器，避免卡死在阶段 3（REV-432-03）
        if (run.pollState === "ACTIVE" && run.terminalStatus === "RUNNING") {
          scheduleRunCompletion(run);
        }
      });
    }

    const manualRefresh = document.getElementById("btn-run-manual-refresh");
    if (manualRefresh) {
      manualRefresh.addEventListener("click", () => {
        run.lastRefreshAt = nowTimeStr();
        toast("已手动拉取最新受控摘要。", "ok");
        renderMain();
      });
    }

    const stopBtn = document.getElementById("btn-run-emergency-stop");
    if (stopBtn) {
      stopBtn.addEventListener("click", () => {
        if (run._timerId) {
          window.clearTimeout(run._timerId);
          run._timerId = null;
        }
        // 先显 202 CANCEL_REQUESTED 中间态，再异步落 CANCELLED 终态（REV-432-03）
        run.terminalStatus = "CANCEL_REQUESTED";
        run.pollState = "ACTIVE";
        run.lastRefreshAt = nowTimeStr();
        toast("202 CANCEL_REQUESTED：急停请求已受理，正在安全中止并核清已落证条目...", "warn");
        renderMain();
        window.setTimeout(() => {
          if (run.terminalStatus === "CANCEL_REQUESTED") {
            run.terminalStatus = "CANCELLED";
            run.pollState = "TERMINAL";
            run.lastRefreshAt = nowTimeStr();
            toast("急停已落终态 CANCELLED，已保留已完成条目的脱敏回复。", "warn");
            if (state.route.includes(run.flowId)) renderMain();
          }
        }, 450);
      });
    }

    if (!isReadOnly) {
      document.getElementById("btn-run-share-modal").addEventListener("click", () => openShareReadonlyModal(run));
      document.getElementById("btn-run-rerun-failed").addEventListener("click", () => {
        toast("当前运行 0 失败项；存在失败项时仅重跑失败样本并创建独立新运行记录。", "ok");
      });
      document.getElementById("btn-run-to-formal").addEventListener("click", () => {
        toast("转为正式评测配置仅复制配置草案，不携带探索结论；须补齐正式对象证明、BUSINESS 负责人、PUBLISHED 资产与双签冻结。", "warn");
      });
    }

    document.querySelectorAll("[data-open-evidence]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rec = visibleRecords[Number(btn.getAttribute("data-open-evidence"))];
        openEvidenceDrawer(run, rec, isReadOnly);
      });
    });

    document.getElementById("btn-sim-run-503").addEventListener("click", () => {
      // 严禁推进 lastRefreshAt
      run.pollState = "SYNC_PAUSED";
      renderMain();
    });
    document.getElementById("btn-sim-run-active").addEventListener("click", () => {
      run.pollState = "ACTIVE";
      run.terminalStatus = "RUNNING";
      run.stageIndex = 2;
      run.lastRefreshAt = nowTimeStr();
      renderMain();
      scheduleRunCompletion(run);
    });
    document.getElementById("btn-sim-run-complete").addEventListener("click", () => {
      if (run._timerId) {
        window.clearTimeout(run._timerId);
        run._timerId = null;
      }
      run.pollState = "TERMINAL";
      run.terminalStatus = "COMPLETED";
      run.stageIndex = 5;
      run.lastRefreshAt = nowTimeStr();
      renderMain();
    });
    document.getElementById("btn-sim-toggle-share").addEventListener("click", () => {
      run.sharedPeers.forEach((p) => { p.active = !activeShare; });
      toast(activeShare ? "已撤销只读协看分享；切换顶部身份为「协看同事」将立即触发 403 并清空数据。" : "已恢复只读协看分享。", "warn");
      renderMain();
    });
  }

  function openEvidenceDrawer(run, rec, isReadOnly) {
    let tab = "text"; // text | score | tech

    function renderInner() {
      let body = `
        <div class="callout callout-info" style="margin-bottom:0;">
          <div>
            <strong>受控只读证据摘要投影安全边界：</strong>
            严禁返回 <span class="mono">BLIND / HOLDOUT</span> 隐藏样本与任何密封参考列（<span class="mono">independent_ref / gold_answer_page</span>）。
            ${isReadOnly ? "当前为 <strong>AIEV-424 只读协看视角</strong>，已彻底隐藏凭据句柄与摘要指纹。" : ""}
          </div>
        </div>
        <div class="module-tabs" style="margin-bottom:0;">
          <button type="button" class="module-tab ${tab === "text" ? "active" : ""}" data-ev-tab="text">完整问句与脱敏回复</button>
          <button type="button" class="module-tab ${tab === "score" ? "active" : ""}" data-ev-tab="score">评分明细</button>
          <button type="button" class="module-tab ${tab === "tech" ? "active" : ""}" data-ev-tab="tech">技术证据</button>
        </div>
      `;

      if (tab === "text") {
        body += `
          <div class="field" style="margin-bottom:0;">
            <label>输入问句（样本 #${rec.seq}）</label>
            <div class="probe-reply-box" style="margin:0;">${esc(rec.prompt)}</div>
          </div>
          <div class="field" style="margin-bottom:0;">
            <label>被测对象脱敏回复正文（截断上限 ≤ 4096 字符）</label>
            <div class="probe-reply-box" style="margin:0;">${esc(rec.reply)}</div>
          </div>
        `;
      } else if (tab === "score") {
        body += `
          <div class="ref-list" style="margin-top:0;">
            <div class="ref-row"><span>检查方式</span><strong>${esc(run.checkMode)}</strong></div>
            <div class="ref-row"><span>评分摘要</span><span>${esc(rec.scorerSummary)}</span></div>
            <div class="ref-row"><span>结论属性</span><span class="badge badge-explore">探索参考 · 永久非正式</span></div>
          </div>
        `;
      } else {
        body += `
          <div class="ref-list" style="margin-top:0;">
            <div class="ref-row"><span>HTTP 状态 / 耗时</span><span class="mono">HTTP ${rec.httpStatus} · ${rec.latencyMs}ms</span></div>
            <div class="ref-row"><span>零重试核验</span><span class="mono">attempt_no=${rec.attemptNo} / max_attempts=1</span></div>
            <div class="ref-row"><span>不可变接入版本</span><span class="mono">${esc(run.accessProfileVersion)}</span></div>
            ${isReadOnly ? `
              <div class="callout callout-warning" id="ev-readonly-cred-hidden" style="margin:6px 0 0;">
                <div><strong>AIEV-424 只读协看脱敏保护：</strong>凭据句柄与摘要指纹仅对任务创建人可见，协看视图已强制隐藏。</div>
              </div>
            ` : `
              <div class="ref-row" id="ev-owner-cred-row"><span>凭据托管句柄（零明文）</span><span class="mono">${esc(run.credentialHandle)} · ${esc(run.credentialDigest)}</span></div>
            `}
          </div>
        `;
      }

      openDrawer(`样本 #${rec.seq} 受控证据摘要`, body, `<button type="button" class="btn" id="btn-ev-close">关闭</button>`);
      document.getElementById("btn-ev-close").addEventListener("click", closeDrawer);
      document.querySelectorAll("[data-ev-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          tab = btn.getAttribute("data-ev-tab");
          renderInner();
        });
      });
    }

    renderInner();
  }

  function openShareReadonlyModal(run) {
    const bodyHtml = `
      <div class="callout callout-info" style="margin-bottom:0;">
        <div>
          <strong>AIEV-424 探索报告只读协看（方案 B）：</strong>
          仅支持站内指定飞书同事只读查看（严禁全员公开免鉴权链接）；协看人不可重跑、不可转正式、不可见凭据句柄与摘要指纹，支持随时一键撤销（撤销后即时返 <span class="mono">403</span>）。
        </div>
      </div>
      <div class="ref-list" style="margin-top:0;">
        ${run.sharedPeers.map((p, idx) => `
          <div class="ref-row">
            <div><strong>${esc(p.name)}</strong> · <span class="badge ${p.active ? "badge-success" : "badge-danger"}">${p.active ? "有效只读协看" : "已撤销（403）"}</span></div>
            <button type="button" class="btn btn-sm ${p.active ? "btn-danger-outline" : ""}" data-toggle-peer="${idx}">${p.active ? "一键撤销协看" : "重新分享"}</button>
          </div>
        `).join("")}
      </div>
    `;
    openModal("探索报告只读协看管理（AIEV-424）", bodyHtml, `<button type="button" class="btn btn-primary" id="btn-share-done">完成</button>`);
    document.getElementById("btn-share-done").addEventListener("click", closeModal);
    document.querySelectorAll("[data-toggle-peer]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const peer = run.sharedPeers[Number(btn.getAttribute("data-toggle-peer"))];
        peer.active = !peer.active;
        toast(peer.active ? `已向 ${peer.name} 授予只读协看（写入审计）。` : `已撤销 ${peer.name} 的只读协看，刷新即返 403。`, "warn");
        openShareReadonlyModal(run);
      });
    });
  }

  // ==================== P15 Operations Page (/operations + SECURITY_ADMIN Egress Sub-Tab) ====================

  function renderOperationsPage(main) {
    const admin = isSecurityAdmin();
    const activeTab = admin && state.opsSubTab === "egress" ? "egress" : "overview";

    main.innerHTML = `
      <header class="page-header" data-component="PageHeader" data-route="/operations">
        <div class="page-header-left">
          <div class="page-title-row">
            <h1 class="page-title">运行保障与审计（/operations）</h1>
            <span class="badge ${admin ? "badge-success" : "badge-neutral"}">
              ${admin ? "SECURITY_ADMIN · 专属安全出口与底座权限已激活" : "当前身份非 SECURITY_ADMIN · 已隐藏高敏出口策略子 Tab"}
            </span>
          </div>
          <p class="page-subtitle">挂入现有左栏「平台管理 → 运行保障与审计」，不新增左栏一级入口；安全出口策略与一键补齐默认底座严格锁定 <span class="mono">SECURITY_ADMIN</span>（绝不复用 <span class="mono">SECURITY_ADMIN || TECHNICAL</span>）。</p>
        </div>
        <div class="page-header-actions">
          <a class="btn btn-sm" href="../p15-v1.2/index.html">打开 P15 V1.2-slim 完整运维原型 ↗</a>
          ${!admin ? `<button type="button" class="btn btn-sm" id="btn-test-egress-deeplink">测试越权深链 /operations?tab=egress</button>` : ""}
        </div>
      </header>

      <div class="module-tabs" role="tablist" aria-label="运行保障与审计子页签">
        <button type="button" class="module-tab ${activeTab === "overview" ? "active" : ""}" role="tab" aria-selected="${activeTab === "overview"}" id="tab-ops-overview">运行告警与审计概览</button>
        ${admin ? `
          <button type="button" class="module-tab ${activeTab === "egress" ? "active" : ""}" role="tab" aria-selected="${activeTab === "egress"}" id="tab-ops-egress">
            安全出口策略（SECURITY_ADMIN 专属）
          </button>
        ` : ""}
      </div>

      ${state.opsForbiddenNotice ? `
        <div class="callout callout-danger" id="ops-403-notice">
          <div><strong>${esc(state.opsForbiddenNotice)}</strong></div>
        </div>
      ` : ""}

      ${activeTab === "overview" ? `
        <div class="card">
          <div class="card-head">
            <div>
              <h2 class="card-title">运行保障与只追加审计概览（无敏公共视图）</h2>
              <p class="card-sub">普通研发/测试成员与协看人仅可见无敏概览，看不到出口白名单全量网段清单或补底座按钮</p>
            </div>
            <span class="badge badge-info">P15 · 零泄露边界</span>
          </div>
          <div class="callout callout-info" style="margin-bottom:0;">
            <div>
              <strong>权限边界验证指引（REV-429-02）：</strong>
              1）当前身份若为普通 <span class="mono">TECHNICAL + EVALUATOR</span>，上方不渲染「安全出口策略」子 Tab；2）在顶部切换为 <span class="mono">SECURITY_ADMIN</span> 后即可管理 <span class="mono">ops.egress_allowlist</span> 与执行「一键补齐默认底座」；3）在「安全出口策略」页内切回低权限角色时，将 <strong>0ms 同步清理抽屉/Toast 残影并立即回退至本无敏视图</strong>。
            </div>
          </div>
        </div>
      ` : `
        <!-- SECURITY_ADMIN Exclusive Sub-Tab: Egress Allowlist + One-Click Default Baseplate -->
        <div class="callout callout-info">
          <div>
            <strong>反 SSRF 五铁律（AR-01 · 仅 adapter-gateway 出站且零直连 PG）：</strong>
            ① <strong>DNS 解析即钉死 IP</strong>（校验全部 A/AAAA 后直连字面 IP + 透传 Host/SNI）；② 强制 <span class="mono">follow_redirects=False</span> 与 <span class="mono">trust_env=False</span>；③ 不可覆盖硬黑名单（<span class="mono">169.254.0.0/16 · 127.0.0.0/8 · 0.0.0.0/8 · ::1 · 平台内部服务</span>）；④ 明文 <span class="mono">http://</span> 窄授权（禁止根路径 <span class="mono">/</span>）；⑤ 与透明句柄双轨共存。规则仅支持<strong>逻辑吊销（严禁物理 DELETE）</strong>。
          </div>
        </div>

        <section class="card" aria-label="ops.egress_allowlist 出口白名单管理">
          <div class="card-head">
            <div>
              <h2 class="card-title">安全出口白名单策略（ops.egress_allowlist · 经 worker-api 签发下发）</h2>
              <p class="card-sub">新增或逻辑吊销规则将实时同步影响 P02「左配右测」的单 URL 只读校验与网关放行决策</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-egress-rule">+ 新增白名单规则</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>规则编号</th>
                  <th>协议 / 目标主机 / 端口 / 路径前缀</th>
                  <th>业务用途</th>
                  <th>状态</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${state.egressRules.map((rule) => `
                  <tr>
                    <td class="mono"><strong>#${esc(rule.id)}</strong></td>
                    <td class="mono">
                      <span class="badge ${rule.protocol === "https" ? "badge-success" : "badge-warning"}">${esc(rule.protocol.toUpperCase())}</span>
                      ${esc(rule.host)}:${esc(rule.port)}${esc(rule.pathPrefix)}
                    </td>
                    <td>${esc(rule.purpose)}<div class="muted">更新于 ${esc(rule.updatedAt)} · ${esc(rule.approvedBy)}</div></td>
                    <td><span class="badge ${rule.status === "ACTIVE" ? "badge-success" : "badge-danger"}">${rule.status === "ACTIVE" ? "ACTIVE · 生效中" : "REVOKED · 已逻辑吊销"}</span></td>
                    <td>
                      ${rule.status === "ACTIVE" ? `<button type="button" class="btn btn-danger-outline btn-sm" data-revoke-wl="${esc(rule.id)}">逻辑吊销</button>` : `<span class="muted">不可物理删除</span>`}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card" aria-label="一键补齐默认底座 SYSTEM_BUILTIN">
          <div class="card-head">
            <div>
              <h2 class="card-title">一键补齐默认底座（SYSTEM_BUILTIN 幂等注入 · INIT-04 / INIT-06）</h2>
              <p class="card-sub">随应用代码分发（禁入 Alembic 迁移，与测试种子物理隔离），支持为存量空项目与「未归属项目」个人槽位幂等补齐 <strong>7 大类 / 9 项 SYSTEM_BUILTIN 内置资产稳定键</strong>（对齐 <span class="mono">AIEV-433</span> §3.1）</p>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <select id="sel-provision-proj" class="select" aria-label="选择需要补齐底座的目标项目">
                <option value="PRJ-EMPTY-01">新立项空项目（PRJ-EMPTY-01 · ${PROJECTS["PRJ-EMPTY-01"].baseplateReady ? "已就绪" : "待补齐"}）</option>
                <option value="UNASSIGNED">未归属项目（本人个人槽位 · 已就绪）</option>
                <option value="PRJ-CS-01">智能客服平台（PRJ-CS-01 · 已就绪）</option>
              </select>
              <button type="button" class="btn btn-explore btn-sm" id="btn-provision-baseplate">一键补齐默认底座（幂等）</button>
            </div>
          </div>
          <div class="ref-list" style="margin-top:0;">
            ${SYSTEM_BUILTIN_BASEPLATE.map((item) => `
              <div class="ref-row">
                <span><strong>${esc(item.label)}</strong></span>
                <span class="mono">${esc(item.value)} · ${esc(item.hash)}</span>
              </div>
            `).join("")}
          </div>
          ${state.baseplateProvisionLog.length > 0 ? `
            <div class="callout callout-success" style="margin-top:10px;margin-bottom:0;">
              <div><strong>最近补齐回执：</strong>${esc(state.baseplateProvisionLog[0])}</div>
            </div>
          ` : ""}
        </section>
      `}
    `;

    document.getElementById("tab-ops-overview").addEventListener("click", () => navigate("#/operations"));
    const tabEgress = document.getElementById("tab-ops-egress");
    if (tabEgress) {
      tabEgress.addEventListener("click", () => navigate("#/operations?tab=egress"));
    }
    const testDeepLink = document.getElementById("btn-test-egress-deeplink");
    if (testDeepLink) {
      testDeepLink.addEventListener("click", () => navigate("#/operations?tab=egress"));
    }

    if (admin && activeTab === "egress") {
      document.getElementById("btn-add-egress-rule").addEventListener("click", openAddEgressRuleModal);
      document.querySelectorAll("[data-revoke-wl]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-revoke-wl");
          const rule = state.egressRules.find((r) => r.id === id);
          if (rule) {
            rule.status = "REVOKED";
            rule.updatedAt = `2026-12-31 ${nowTimeStr().slice(0, 5)}`;
            toast(`已逻辑吊销规则 #${id}（保留审计记录，未执行 DELETE）；P02 试问将实时拦截对应目标。`, "warn");
            renderMain();
          }
        });
      });

      document.getElementById("btn-provision-baseplate").addEventListener("click", () => {
        const pid = document.getElementById("sel-provision-proj").value;
        const proj = PROJECTS[pid];
        const wasReady = proj.baseplateReady;
        proj.baseplateReady = true;
        const msg = wasReady
          ? `${nowTimeStr()}｜目标 ${proj.short} 已执行 ON CONFLICT DO NOTHING 幂等校验：7 大类 / 9 项 SYSTEM_BUILTIN 内置底座均已存在（新增 0，跳过 9）。`
          : `${nowTimeStr()}｜目标 ${proj.short} 已成功幂等注入全部 7 大类 / 9 项 SYSTEM_BUILTIN 默认底座（新增 9，跳过 0），普通研发/测试成员现可直接 3 分钟自助开测。`;
        state.baseplateProvisionLog.unshift(msg);
        toast(msg, "ok");
        renderMain();
      });
    }
  }

  function openAddEgressRuleModal() {
    const bodyHtml = `
      <div id="wl-form-error"></div>
      <div class="form-grid-2">
        <div class="field">
          <label for="wl-proto">协议</label>
          <select id="wl-proto" class="select">
            <option value="https">https（推荐）</option>
            <option value="http">http（仅内网窄授权 · 禁根路径 /）</option>
          </select>
        </div>
        <div class="field">
          <label for="wl-port"><span>端口（1–65535，禁高危端口）<span class="req">*</span></span></label>
          <input id="wl-port" class="input mono" type="text" value="8080" />
        </div>
      </div>
      <div class="form-grid-2">
        <div class="field">
          <label for="wl-host"><span>目标主机 / IP <span class="req">*</span></span></label>
          <input id="wl-host" class="input mono" type="text" placeholder="例如 10.0.10.26 或 agent.internal.example" />
        </div>
        <div class="field">
          <label for="wl-prefix"><span>路径前缀 <span class="req">*</span></span></label>
          <input id="wl-prefix" class="input mono" type="text" value="/v1/" />
        </div>
      </div>
      <div class="field" style="margin-bottom:0;">
        <label for="wl-purpose"><span>业务用途说明 <span class="req">*</span></span></label>
        <input id="wl-purpose" class="input" type="text" placeholder="说明对接的测试服务与负责人（必填）" />
      </div>
    `;
    const footHtml = `
      <button type="button" class="btn" id="btn-wl-cancel">取消</button>
      <button type="button" class="btn btn-primary" id="btn-wl-save">签发并写入 ops.egress_allowlist</button>
    `;
    openModal("新增安全出口白名单规则（SECURITY_ADMIN）", bodyHtml, footHtml);
    document.getElementById("btn-wl-cancel").addEventListener("click", closeModal);
    document.getElementById("btn-wl-save").addEventListener("click", () => {
      const errBox = document.getElementById("wl-form-error");
      const showErr = (code, msg) => {
        if (errBox) {
          errBox.innerHTML = `<div class="callout callout-danger" style="margin-bottom:0;"><div><strong>${esc(code)}：</strong>${esc(msg)}</div></div>`;
        }
      };

      const protocol = document.getElementById("wl-proto").value;
      const host = document.getElementById("wl-host").value.trim();
      const portStr = document.getElementById("wl-port").value.trim();
      const pathPrefix = document.getElementById("wl-prefix").value.trim();
      const purpose = document.getElementById("wl-purpose").value.trim();

      if (!host || /\s/.test(host) || !/^[A-Za-z0-9._:/-]+$/.test(host)) {
        showErr("422 SCHEMA_INVALID", "目标主机 / IP 不能为空且仅允许合法域名、IPv4 或 CIDR 格式。");
        return;
      }
      if (isHardBlockedHost(host)) {
        showErr("403 EGRESS_BLOCKED", `目标主机「${host}」命中反 SSRF 不可覆盖硬黑名单（127.0.0.0/8、169.254.0.0/16、0.0.0.0/8、::1、localhost 或平台内部组件），严禁加入白名单。`);
        return;
      }
      if (!/^\d+$/.test(portStr)) {
        showErr("422 SCHEMA_INVALID", `端口「${portStr}」非法，必须为 1–65535 范围内的正整数。`);
        return;
      }
      const portNum = Number(portStr);
      if (portNum < 1 || portNum > 65535) {
        showErr("422 SCHEMA_INVALID", `端口 ${portNum} 超出合法 TCP 端口范围（1–65535）。`);
        return;
      }
      if (HIGH_RISK_PORTS.has(portNum)) {
        showErr("403 EGRESS_BLOCKED", `端口 ${portNum} 属平台不可覆盖高危基础设施端口（如 SSH/PG/Redis/Docker），禁止放行。`);
        return;
      }
      if (!pathPrefix.startsWith("/") || pathPrefix.includes("..") || pathPrefix.includes("?") || pathPrefix.includes("#")) {
        showErr("422 SCHEMA_INVALID", "路径前缀必须以 / 开头，且禁止包含 ..、? 或片段符。");
        return;
      }
      if (protocol === "http" && pathPrefix.length < 2) {
        showErr("422 SCHEMA_INVALID", "明文 http:// 必须遵守窄授权约束，路径前缀长度至少 2 字符（禁止填写根路径 /）。");
        return;
      }
      if (!purpose) {
        showErr("422 SCHEMA_INVALID", "业务用途说明为必填项，须写明对接的受控测试服务与用途。");
        return;
      }

      const nextId = `WL-${String(state.egressRules.length + 1).padStart(2, "0")}`;
      state.egressRules.unshift({
        id: nextId,
        protocol,
        host,
        port: String(portNum),
        pathPrefix,
        purpose,
        status: "ACTIVE",
        updatedAt: `2026-12-31 ${nowTimeStr().slice(0, 5)}`,
        approvedBy: "SECURITY_ADMIN"
      });
      closeModal();
      toast(`已签发白名单规则 #${nextId}（${protocol}://${host}:${portNum}${pathPrefix}），已同步生效。`, "ok");
      renderMain();
    });
  }

  // ==================== Shell Summary Views (Preserving Strict 4+3 Left Nav) ====================

  function renderShellSummaryPage(main) {
    const roleMeta = ROLES[state.role];
    const map = {
      "#/workbench": { title: "工作台（3 分钟自助开测总览）", sub: "从任意项目或「未归属项目」个人槽位直达单页左配右测、1 分钟快捷建集与探索结果页。" },
      "#/quality": { title: "质量运营（保持 V1.4-R1 89 页骨架不变）", sub: "本轮 AIEV-429 V1.2 增量不破坏既有质量运营 4 页签结构，点击下方可跳回 V1.4-R1 完整视图。" },
      "#/permissions": { title: "权限与业务隔离（保持 V1.4-R1 骨架不变）", sub: "EXPLORE 单人探索自放行严守 eval_api 禁写 policy schema 红线；FORMAL 仍强制校验 permission_grant 与 task_binding。" },
      "#/budget": { title: "预算与用量（保持 V1.4-R1 / P14 V2.7 骨架不变）", sub: "未归属项目本期暂不做额度管控，保留常规用量记录与只追加审计留痕。" }
    };
    const info = map[state.route] || map["#/workbench"];

    main.innerHTML = `
      <header class="page-header" data-component="PageHeader" data-route="${esc(state.route)}">
        <div class="page-header-left">
          <div class="page-title-row">
            <h1 class="page-title">${esc(info.title)}</h1>
            <span class="badge badge-explore">左栏 4+3 · 89 页零破坏</span>
          </div>
          <p class="page-subtitle">${esc(info.sub)}</p>
        </div>
        <div class="page-header-actions">
          <a class="btn btn-sm" href="../aiev94-v1.4/index.html#/overview">打开 V1.4-R1 89 页完整原型 ↗</a>
        </div>
      </header>

      ${roleMeta.isUnauthorized ? `
        <div class="callout callout-danger"><div><strong>404 NOT_FOUND：</strong>当前身份无授权项目与业务资源，全部工作区入口已隐藏。</div></div>
      ` : roleMeta.isReadonlyViewer ? `
        <div class="callout callout-warning">
          <div><strong>AIEV-424 只读协看身份：</strong>您仅可查阅获分享的探索报告，对象配置、凭据管理与发起评测入口已隐藏。</div>
          <button type="button" class="btn btn-primary btn-sm" data-quick-go="#/tasks">查看分享给我的探索报告 →</button>
        </div>
      ` : `
        <div class="grid-4">
          <div class="kpi-card">
            <div class="kpi-label">步骤 1 · P02 接入</div>
            <div class="kpi-value" style="font-size:17px;">单页左配右测</div>
            <div class="kpi-foot" style="margin-bottom:8px;">4 模板 + 本地 curl + 零重试试问</div>
            <button type="button" class="btn btn-primary btn-sm" data-quick-go="#/objects/connect">进入 /objects/connect →</button>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">步骤 2 · P01 资产</div>
            <div class="kpi-value" style="font-size:17px;">1 分钟快捷建集</div>
            <div class="kpi-foot" style="margin-bottom:8px;">粘贴/填表/GBK CSV → EXPLORE_READY</div>
            <button type="button" class="btn btn-explore btn-sm" data-quick-go="#/assets">进入 P01 资产中心 →</button>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">步骤 3 · P04 / P08</div>
            <div class="kpi-value" style="font-size:17px;">2 步探索与结果直显</div>
            <div class="kpi-foot" style="margin-bottom:8px;">502/503 暂停三态 + 正文直显 + 只读协看</div>
            <button type="button" class="btn btn-sm" data-quick-go="#/tasks/TASK-EXP-2026-01/explore-runs/FLOW-EXP-001">查看探索结果页 →</button>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">治理底座 · P15</div>
            <div class="kpi-value" style="font-size:17px;">安全出口策略</div>
            <div class="kpi-foot" style="margin-bottom:8px;">SECURITY_ADMIN 专属 + 一键补底座</div>
            <button type="button" class="btn btn-sm" data-quick-go="#/operations">进入 /operations →</button>
          </div>
        </div>
      `}
    `;

    document.querySelectorAll("[data-quick-go]").forEach((btn) => {
      btn.addEventListener("click", () => navigate(btn.getAttribute("data-quick-go")));
    });
  }

  // ==================== Global Event Wiring ====================

  function init() {
    // Global Project Scope Switcher
    const projSel = document.getElementById("global-project-select");
    projSel.addEventListener("change", (e) => {
      state.project = e.target.value;
      saveSession(state.role, state.project);
      closeModal();
      closeDrawer();
      if (state.project !== "ALL") {
        state.connect.targetProject = state.project;
        state.connect.credential.handle = `secret://project/${state.project}/cred-agent-api`;
        state.connect.credential.ownerScopedPersonal = state.project === "UNASSIGNED";
      }
      markConnectDirtyIfNeeded();
      toast(`已切换全局项目作用域：${PROJECTS[state.project].short}（已清空瞬态查询缓存）。`, "ok");
      syncTopbar();
      renderMain();
    });

    document.getElementById("btn-clear-scope").addEventListener("click", () => {
      state.project = "ALL";
      saveSession(state.role, state.project);
      syncTopbar();
      renderMain();
    });

    // Global Role Switcher (0ms Synchronous Cleanup on Role Switch!)
    const roleSel = document.getElementById("global-role-select");
    roleSel.addEventListener("change", (e) => {
      const nextRole = e.target.value;
      const wasAdmin = isSecurityAdmin();
      state.role = nextRole;
      saveSession(state.role, state.project);

      // 0ms 同步清理打开的抽屉、弹窗、Toast 残影与无权高敏子 Tab
      closeModal();
      closeDrawer();
      clearToasts();

      if (wasAdmin && !isSecurityAdmin() && state.route.startsWith("#/operations") && state.opsSubTab === "egress") {
        state.opsSubTab = "overview";
        state.opsForbiddenNotice = "0ms 切角安全清理：已从 SECURITY_ADMIN 切换至低权限身份，立即隐藏「安全出口策略」子 Tab、清空弹窗/Toast 残影并回退至无敏视图。";
        window.history.replaceState(null, "", "#/operations");
        state.route = "#/operations";
      } else {
        state.opsForbiddenNotice = "";
      }

      syncTopbar();
      renderMain();
    });

    // Left Nav Clicks
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-route");
        if (target) navigate(target);
      });
    });

    // Collapsible Platform Admin Group
    document.getElementById("btn-toggle-admin-nav").addEventListener("click", () => {
      state.adminNavExpanded = !state.adminNavExpanded;
      const group = document.getElementById("admin-nav-group");
      const arrow = document.getElementById("admin-nav-arrow");
      const btn = document.getElementById("btn-toggle-admin-nav");
      group.classList.toggle("hidden", !state.adminNavExpanded);
      arrow.textContent = state.adminNavExpanded ? "▾" : "▸";
      btn.setAttribute("aria-expanded", String(state.adminNavExpanded));
    });

    // Mobile Nav Drawer
    document.getElementById("btn-mobile-nav").addEventListener("click", () => {
      state.mobileNavOpen = !state.mobileNavOpen;
      syncMobileSidebar();
    });
    document.getElementById("sidebar-backdrop").addEventListener("click", () => {
      state.mobileNavOpen = false;
      syncMobileSidebar();
    });

    // Escape closes active modals/drawers
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal();
        closeDrawer();
      }
    });

    // Click backdrop closes modal/drawer
    document.getElementById("modal-root").addEventListener("click", (e) => {
      if (e.target.id === "modal-root") closeModal();
    });
    document.getElementById("drawer-root").addEventListener("click", (e) => {
      if (e.target.id === "drawer-root") closeDrawer();
    });

    window.addEventListener("hashchange", parseHashAndRender);
    parseHashAndRender();
  }

  init();
})();
