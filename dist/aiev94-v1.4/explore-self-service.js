/* AI 评测平台 · 「3 分钟自助开测」融合主 UI/UX 交互模块（V1.2-fused · AIEV-432 / AIEV-429）
 * 深度融合进 dist/aiev94-v1.4/ 主界面，严格保留 89 页骨架、5 大 P01 资产分类与右侧 340px #ai-sidebar 停靠位：
 * 1. 资产与对象 -> 被测对象：新增页内「快速接入被测对象（左配右测）」工作台（不混入 P01 数据集）；
 * 2. 资产与对象 -> 数据与参考 -> 数据集与列映射：新增「+ 1 分钟快捷建集（EXPLORE_READY）」居中模态框（复用 #modal-root）；
 * 3. 评测中心 -> 任务创建向导第②步：归位「PlanSources 可视化资产搜索选择器（废除 36 位 UUID 手填）」；
 * 4. 评测中心 -> 评测任务：新增「2 步极简发起探索评测」居中模态框（复用 #modal-root）与页内探索结果直显视图（样本证据采用主工作区行内展开 + 居中弹窗，零右侧抽屉冲突）；
 * 5. 平台管理 -> 运行保障与审计：新增 SECURITY_ADMIN（平台管理员）专属「安全出口策略与一键补齐默认底座」子页签。
 */
(function () {
  "use strict";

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

  const PROTOCOL_TEMPLATES = {
    generic_http_sse: {
      id: "generic_http_sse",
      name: "通用 HTTP / SSE 对话",
      driver: "generic_http_sse",
      badge: "Phase 1 通用驱动 · officeagent_sse 冻结不动",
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
      driver: "generic_http",
      badge: "Wave 1 统一通用驱动 · external-http-executor/v2 · async_job",
      method: "POST",
      format: "application/json",
      slot: "payload.prompt = {{prompt}}",
      jsonPath: "$.result.output_text",
      sampleUrl: "https://runner-bridge.internal.example/api/v1/invoke",
      authScheme: "自定义请求头",
      headerName: "X-Runner-Key"
    }
  };

  const SYSTEM_BUILTIN_BASEPLATE = [
    { label: "① 默认通用执行器（2 项）", value: "builtin-generic-http-sse-executor / builtin-external-http-runner", hash: "sha256:9f2c81a4" },
    { label: "② 默认适配器与映射（2 项）", value: "builtin-http-sse-adapter + builtin-chat/openai/sse-mapping", hash: "sha256:4d7e10b8" },
    { label: "③ 默认隔离运行环境（1 项）", value: "builtin-controlled-sandbox-env", hash: "sha256:7b1a55c2" },
    { label: "④ 内置连通试问验证套件与校验项（1 项）", value: "builtin-quick-probe-suite + quick-probe-check", hash: "sha256:2e6f90d1" },
    { label: "⑤ 默认自动执行引擎绑定（1 项）", value: "builtin-generic-http-engine-binding", hash: "sha256:8c3b14e9" },
    { label: "⑥ 默认连通采集指标与评分器（1 项组合）", value: "builtin-response-availability-metric + scorer", hash: "sha256:5a0d72f3" },
    { label: "⑦ 示例安全探索数据集（1 项）", value: "快速冒烟示例集（3 条无敏感只读短问句 · EXPLORE_READY）", hash: "sha256:1c4e88a7" }
  ];

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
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

  function isHardBlockedHost(hostRaw) {
    const host = String(hostRaw || "").trim().toLowerCase();
    if (!host) return false;
    const baseHost = host.split("/")[0];
    if (HARD_BLOCKED_HOSTS.has(baseHost)) return true;
    if (baseHost.endsWith(".localhost")) return true;
    if (baseHost.startsWith("127.") || baseHost.startsWith("169.254.") || baseHost.startsWith("0.")) return true;
    return false;
  }

  function createModuleState() {
    return {
      objectQuickConnectOpen: false,
      activeExploreRunId: null,
      expandedSampleSeq: null,
      expandedSampleTab: "text",
      runDemoToolsOpen: false,
      exploreViewPersona: "OWNER", // OWNER | READONLY_VIEWER | UNAUTHORIZED
      planSourceQuery: "",
      opsForbiddenNotice: "",
      baseplateReadyByScope: {
        UNASSIGNED: true,
        "PRJ-ENT-01": true,
        "PRJ-EMPTY-01": false
      },
      baseplateLog: [],
      connect: {
        targetProject: "PRJ-ENT-01",
        tier: "EXPLORE",
        name: "示例智能体（内网后端 API）",
        version: "v2026.12.31-r1",
        objectType: "AGENT",
        prodRestricted: false,
        templateId: "generic_http_sse",
        addressMode: "WHITELIST",
        endpointUrl: "http://10.0.10.25:8080/v1/chat/stream",
        transparentHandle: "handle://prod-safe-gateway/agent-chat-ro",
        method: "POST",
        format: "multipart/form-data",
        slot: "query = {{prompt}}",
        jsonPath: "$.delta.content",
        authScheme: "Bearer Token",
        headerName: "Authorization",
        formalMode: "SELF_HOSTED",
        buildSha256: "",
        blackboxDeclared: false,
        credential: {
          status: "ACTIVE", // ACTIVE | REVOKED | NONE
          handle: "secret://project/PRJ-ENT-01/cred-agent-api",
          updatedAt: "18:20",
          digestPrefix: "sha256:a1b2c3d4",
          accessProfileVersion: "ap-v1",
          refCount: 2
        }
      },
      probe: {
        prompt: "你好，请用一句话介绍你能帮我做什么。",
        status: "IDLE", // IDLE | RUNNING | PASSED | FAILED | DIRTY | RATE_LIMITED | SYNC_PAUSED
        probedScopeHash: "",
        inflightScopeHash: "",
        lastRefreshAt: "18:20:05",
        latencyMs: 1520,
        attemptNo: 1,
        httpStatus: 200,
        sseFrames: 14,
        replyText: "",
        errorCode: "",
        errorTitle: "",
        errorDetail: "",
        simNextOutcome: "SUCCESS"
      },
      egressRules: [
        { id: "WL-01", protocol: "https", host: "llm-gateway.internal.example", port: "443", pathPrefix: "/v1/", purpose: "内网大模型推理网关（OpenAI 兼容）", status: "ACTIVE", updatedAt: "2026-12-30 14:10" },
        { id: "WL-02", protocol: "https", host: "aily-proxy.internal.example", port: "443", pathPrefix: "/v1/messages", purpose: "飞书 Aily 受控内网代理出口", status: "ACTIVE", updatedAt: "2026-12-30 16:40" },
        { id: "WL-03", protocol: "http", host: "10.0.10.25", port: "8080", pathPrefix: "/v1/chat/", purpose: "内网测试集群示例智能体（明文 HTTP 窄授权）", status: "ACTIVE", updatedAt: "2026-12-31 10:15" },
        { id: "WL-04", protocol: "https", host: "runner-bridge.internal.example", port: "443", pathPrefix: "/api/v1/", purpose: "外部协议执行器（Ripple 桥接入口）", status: "ACTIVE", updatedAt: "2026-12-31 11:05" }
      ],
      exploreRuns: [
        {
          taskId: "TASK-EXP-2026-01",
          flowId: "FLOW-EXP-001",
          taskName: "示例智能体 · 快速探索 · 12-31 18:20",
          project: "UNASSIGNED",
          objectName: "示例智能体（内网后端 API）",
          objectVersion: "v2026.12.31-r1",
          accessProfileVersion: "ap-v1",
          datasetName: "快速冒烟示例集（内置 3 条）",
          datasetState: "EXPLORE_READY",
          sampleTotal: 3,
          sampledDeterministically: false,
          showAllRecords: false,
          checkMode: "仅采集回复与连通可用性（SYSTEM_BUILTIN）",
          credentialHandle: "secret://project/UNASSIGNED/cred-agent-api",
          credentialDigest: "sha256:a1b2c3d4",
          pollState: "TERMINAL",
          terminalStatus: "COMPLETED",
          stageIndex: 5,
          lastRefreshAt: "18:21:14",
          shareActive: true,
          records: [
            { seq: 1, prompt: "你好，请用一句话介绍你能帮我做什么。", reply: "你好！我是示例智能体助手，可以协助查询业务操作规范、知识库问答与日常工单分类。", latencyMs: 1420, status: "SUCCESS", attemptNo: 1, httpStatus: 200, scorerSummary: "连通可用（HTTP 200 · SSE 12 帧）" },
            { seq: 2, prompt: "请将「服务 SLA 为 99.9%」改写为面向业务同事的一句通俗说明。", reply: "通俗来说，这项服务全年绝大多数时间保持稳定可用，平均每月不可用时长不超过约 43 分钟。", latencyMs: 1680, status: "SUCCESS", attemptNo: 1, httpStatus: 200, scorerSummary: "连通可用（HTTP 200 · SSE 16 帧）" },
            { seq: 3, prompt: "列出接口联调前最需要确认的 3 项基本信息。", reply: "联调前建议确认：1）白名单放行的目标地址与端口；2）请求体格式与问句槽位字段；3）鉴权凭据托管句柄与回复抽取路径。", latencyMs: 1910, status: "SUCCESS", attemptNo: 1, httpStatus: 200, scorerSummary: "连通可用（HTTP 200 · SSE 19 帧）" }
          ]
        },
        ...(window.AI_EVAL_WAVE2_UX ? window.AI_EVAL_WAVE2_UX.getWave2SeedRuns() : [])
      ]
    };
  }

  let ss = createModuleState();

  function computeScopeHash() {
    const c = ss.connect;
    return simpleHash8([
      c.targetProject, c.tier, c.name, c.version, c.templateId, c.addressMode,
      c.addressMode === "WHITELIST" ? c.endpointUrl : c.transparentHandle,
      c.method, c.format, c.slot, c.jsonPath, c.authScheme, c.headerName,
      c.credential.accessProfileVersion, c.credential.status, c.prodRestricted ? "1" : "0"
    ].join("|"));
  }

  function matchSingleUrl(urlStr) {
    let parsed;
    try {
      parsed = new URL(String(urlStr || "").trim());
    } catch (_e) {
      return { matched: false, ruleId: null, reason: "URL 格式不合法，请输入完整 http:// 或 https:// 地址" };
    }
    const host = parsed.hostname.toLowerCase();
    if (isHardBlockedHost(host)) {
      return { matched: false, ruleId: null, reason: `命中不可覆盖硬黑名单（${host}），严禁访问元数据服务、回环地址或平台内部组件` };
    }
    const proto = parsed.protocol.replace(":", "").toLowerCase();
    const port = parsed.port || (proto === "https" ? "443" : "80");
    const pathname = parsed.pathname || "/";
    for (const rule of ss.egressRules) {
      if (rule.status !== "ACTIVE") continue;
      if (rule.protocol === proto && rule.host.toLowerCase() === host && String(rule.port) === String(port) && pathname.startsWith(rule.pathPrefix)) {
        return { matched: true, ruleId: rule.id, protocol: proto, host, port, pathname };
      }
    }
    return { matched: false, ruleId: null, protocol: proto, host, port, pathname, reason: "未命中安全管理员出口白名单" };
  }

  function evaluateReadiness() {
    const c = ss.connect;
    const baseplateReady = Boolean(ss.baseplateReadyByScope[c.targetProject]);
    const nameOk = c.name.trim().length > 0;
    const versionOk = c.version.trim().length > 0;
    const transparentOk = c.addressMode !== "TRANSPARENT_HANDLE" || /^handle:\/\/\S+$/.test(c.transparentHandle.trim());
    const headerOk = c.authScheme === "无鉴权" || c.headerName.trim().length > 0;
    const requiredFieldsOk = nameOk && versionOk && transparentOk && headerOk;
    const jsonPathOk = STATIC_JSONPATH_RE.test(c.jsonPath.trim());
    const wlCheck = c.addressMode === "WHITELIST" ? matchSingleUrl(c.endpointUrl) : { matched: true, ruleId: "TRANSPARENT_HANDLE" };
    const egressOk = c.addressMode === "TRANSPARENT_HANDLE" || wlCheck.matched;
    const credMissing = c.authScheme !== "无鉴权" && c.credential.status === "NONE";
    const credRevoked = c.authScheme !== "无鉴权" && c.credential.status === "REVOKED";
    const credOk = !credMissing && !credRevoked;
    const currentScopeHash = computeScopeHash();
    const probePassed = ss.probe.status === "PASSED" && ss.probe.probedScopeHash === currentScopeHash;

    let blocker = null;
    if (!baseplateReady) blocker = { code: "409 BASEPLATE_NOT_READY", message: "目标项目尚未初始化 7 大类 / 9 项 SYSTEM_BUILTIN 默认底座，请联系平台管理员（SECURITY_ADMIN）在「运行保障与审计 → 安全出口策略」一键补齐。" };
    else if (!requiredFieldsOk) blocker = { code: "422 SCHEMA_INVALID", message: "对象名称、固定版本号、透明句柄或鉴权 Header 名称不能为空。" };
    else if (!jsonPathOk) blocker = { code: "422 SCHEMA_INVALID", message: "回复抽取路径未通过受限静态 JSONPath 正则校验。" };
    else if (!egressOk) blocker = { code: "403 EGRESS_BLOCKED", message: `目标地址未命中白名单：${wlCheck.reason || ""}` };
    else if (credRevoked) blocker = { code: "403 CREDENTIAL_REVOKED", message: `凭据 ${c.credential.handle} 已被吊销，请替换并重测。` };
    else if (credMissing) blocker = { code: "422 CREDENTIAL_REQUIRED", message: "个人凭据已剥离或尚未录入，请先录入项目级加密凭据。" };
    else if (!probePassed) blocker = { code: "409 ACCESS_PROBE_REQUIRED", message: "未满足 G3 放行门禁：当前配置（scope_hash）尚未完成试问通过或配置已修改待重测。" };

    return {
      baseplateReady, nameOk, versionOk, transparentOk, headerOk, requiredFieldsOk,
      jsonPathOk, wlCheck, egressOk, credMissing, credRevoked, credOk,
      currentScopeHash, probePassed, canStartExplore: !blocker, blocker
    };
  }

  function markDirtyIfNeeded() {
    if (ss.probe.status === "PASSED" && ss.probe.probedScopeHash !== computeScopeHash()) {
      ss.probe.status = "DIRTY";
    }
  }

  function scheduleRunCompletion(run, host) {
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
        if (ss.activeExploreRunId === run.flowId) host.render();
      }
    }, 850);
  }

  // ==================== 1. P02 Quick Connect Workbench (Inside 资产与对象 -> 被测对象) ====================

  function buildWlHtml(wl) {
    if (wl.matched) {
      return `<div class="muted" style="color:var(--success);margin-top:4px;">✓ 已匹配安全管理员出口白名单规则 <strong>#${esc(wl.ruleId)}</strong>（只读匹配 · 不透出全量网段清单）</div>`;
    }
    return `
      <div class="alert alert-danger" style="margin-top:6px;margin-bottom:0;">
        <div><strong>403 EGRESS_BLOCKED：</strong>${esc(wl.reason)}。已禁用试问，请联系平台管理员（SECURITY_ADMIN）放行。</div>
        <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-copy-wl">复制白名单申请</button>
      </div>
    `;
  }

  function renderReverifyBannerHtml(c) {
    if (!window.AI_EVAL_WAVE2_UX || !window.AI_EVAL_WAVE2_UX.getPendingReverifyTarget()) return "";
    const pt = window.AI_EVAL_WAVE2_UX.getPendingReverifyTarget();
    if (pt.routeValid !== true) {
      return `
        <div class="alert alert-danger" data-testid="ux01-reverify-route-invalid-alert" style="margin-bottom:10px;">
          <div><strong>422 INVALID_ROUTE_KEY（禁止授予 VALID）：</strong>待验版本 <span class="mono">${esc(pt.objectName)} (${esc(pt.version)})</span> 的白名单路由键为 <span class="mono">${esc(pt.routeKey || "（空）")}</span>，无法映射已配置白名单出口；已清空探测目标，任何默认或外部地址试问均<strong>不会</strong>向该版本授予 <span class="mono">VALID</span> 或可继承资格。请返回台账以有效已知路由键重新建版。</div>
        </div>
      `;
    }
    const matched = window.AI_EVAL_WAVE2_UX.matchesPendingReverifyTarget(c);
    return matched ? `
      <div class="alert alert-warning" data-testid="ux01-pending-reverify-banner" style="margin-bottom:10px;">
        <div><strong>op014 / op160 通道重验待完成：</strong>正在为 <span class="mono">${esc(pt.objectName)} (${esc(pt.version)})</span> 验证路由 <span class="mono">${esc(pt.routeKey)}</span>（${esc(pt.routeRuleId || "白名单")} → <span class="mono">${esc(pt.expectedEndpointUrl)}</span>，驱动 <span class="mono">${esc(pt.driver)}</span> · 模式 <span class="mono">${esc(pt.pattern)}</span>）。点击右侧「▶ 保存并试问 1 次」通过后方可获 <span class="mono">VALID</span> 资格。</div>
      </div>
    ` : `
      <div class="alert alert-danger" data-testid="ux01-reverify-mismatch-alert" style="margin-bottom:10px;">
        <div><strong>已偏离待验目标（439-02 守卫）：</strong>原待验目标为 <span class="mono">${esc(pt.objectName)} (${esc(pt.version)} · 路由 ${esc(pt.routeKey)} → ${esc(pt.expectedEndpointUrl)})</span>；当前表单已修改名称、版本、模板或地址，本次试问通过<strong>绝不会</strong>授予原版本 <span class="mono">VALID</span> 资格。</div>
      </div>
    `;
  }

  function renderQuickConnectWorkbench(host) {
    const role = host.getRole();
    const isReadonlyRole = role.id === "reviewer" || role.id === "reviewer2";
    if (isReadonlyRole) {
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">快速接入被测对象（左配右测 · 权限受限）</h2>
              <div class="muted">当前身份「${esc(role.name)}（${esc(role.title)}）」无对象接入配置与凭据写入权限，严禁透出创建人凭据句柄与摘要指纹。</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-back-objects">← 返回对象台账</button>
          </div>
          <div class="alert alert-warning" style="margin:0;"><div><strong>403 PERMISSION_DENIED：</strong>请切换至研发/技术或评测负责人身份操作快速接入。</div></div>
        </div>
      `;
    }

    const c = ss.connect;
    const p = ss.probe;
    const ready = evaluateReadiness();
    const maxChars = c.prodRestricted ? 512 : 2000;
    const promptInvalid = p.prompt.length === 0 || p.prompt.length > maxChars;
    const canProbe = ready.baseplateReady && ready.requiredFieldsOk && !promptInvalid && ready.jsonPathOk && ready.egressOk && !ready.credMissing && p.status !== "RUNNING";

    let badgeText = "未试问";
    let badgeTone = "neutral";
    if (p.status === "RUNNING") { badgeText = "202 自动轮询中"; badgeTone = "info"; }
    else if (p.status === "PASSED") { badgeText = `连通成功 · attempt=${p.attemptNo}/1`; badgeTone = "success"; }
    else if (p.status === "DIRTY") { badgeText = "配置已修改 · 待重测"; badgeTone = "warning"; }
    else if (p.status === "SYNC_PAUSED") { badgeText = "同步暂停（502/503）"; badgeTone = "warning"; }
    else if (p.status === "FAILED" || p.status === "RATE_LIMITED") { badgeText = p.errorCode || "失败"; badgeTone = "danger"; }

    return `
      <div class="card" id="ss-quick-connect-root" style="margin-bottom:12px;">
        <div class="card-header" style="margin-bottom:10px;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <h2 class="card-title">快速接入被测对象（单页左配右测 · P02）</h2>
              <span class="${c.tier === "EXPLORE" ? "ss-badge-explore" : "ss-badge-formal"}">${c.tier === "EXPLORE" ? "EXPLORE_ONLY · 探索快轨" : "FORMAL · 正式认证轨"}</span>
            </div>
            <div class="muted">与右侧「✦ AI 助手」并排协作，零右侧抽屉遮挡；3 分钟完成协议模板/本地 curl 解析、非对称密文托管与原地零重试试问。</div>
          </div>
          <div class="tools" style="margin:0;">
            <div class="ss-tier-switch" role="group" aria-label="探索与正式两档切换">
              <button type="button" class="ss-tier-btn ${c.tier === "EXPLORE" ? "active-explore" : ""}" id="ss-tier-explore">探索快速接入</button>
              <button type="button" class="ss-tier-btn ${c.tier === "FORMAL" ? "active-formal" : ""}" id="ss-tier-formal">正式认证接入</button>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-back-objects">← 返回已登记对象台账</button>
          </div>
        </div>

        ${!ready.baseplateReady ? `
          <div class="alert alert-warning" id="ss-baseplate-warn" style="margin-bottom:10px;">
            <div><strong>409 BASEPLATE_NOT_READY：</strong>目标项目尚未初始化 7 大类 / 9 项 SYSTEM_BUILTIN 默认底座，已阻断试问。请联系平台管理员（SECURITY_ADMIN）在「平台管理 → 运行保障与审计 → 安全出口策略」一键补齐。</div>
          </div>
        ` : ""}
        <div id="ss-reverify-slot">
        ${renderReverifyBannerHtml(c)}
        </div>

        <div class="ss-connect-split">
          <!-- LEFT -->
          <div class="card" style="margin:0;box-shadow:none;">
            <div class="card-header" style="margin-bottom:8px;">
              <div>
                <h3 class="card-title" style="font-size:14.5px;">左侧：3 步完成配置</h3>
                <div class="muted mono">版本 ${esc(c.credential.accessProfileVersion)} · scope_hash <span id="ss-scope-hash">${esc(ready.currentScopeHash)}</span></div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-curl-modal">📋 粘贴 curl（纯本地解析）</button>
            </div>

            <div class="ss-step-section">
              <div class="ss-step-heading">
                <h3><span class="ss-step-num">1</span>基本信息与归属作用域</h3>
                <label class="muted" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
                  <input type="checkbox" id="ss-chk-prod" ${c.prodRestricted ? "checked" : ""} /> 生产受限对象（≤512字 / 探索≤10条）
                </label>
              </div>
              <div class="form-grid">
                <div class="form-field">
                  <label for="ss-obj-name">对象名称 *</label>
                  <input id="ss-obj-name" class="${ready.nameOk ? "" : "ss-input-error"}" type="text" value="${esc(c.name)}" />
                  <div id="ss-err-name" class="ss-field-error ${ready.nameOk ? "hidden" : ""}">对象名称不能为空</div>
                </div>
                <div class="form-field">
                  <label for="ss-obj-ver">固定版本号 *</label>
                  <input id="ss-obj-ver" class="mono ${ready.versionOk ? "" : "ss-input-error"}" type="text" value="${esc(c.version)}" />
                  <div id="ss-err-ver" class="ss-field-error ${ready.versionOk ? "hidden" : ""}">固定版本号不能为空</div>
                </div>
              </div>
              <div class="form-grid">
                <div class="form-field">
                  <label for="ss-target-proj">归属作用域（AIEV-424）</label>
                  <select id="ss-target-proj">
                    <option value="PRJ-ENT-01" ${c.targetProject === "PRJ-ENT-01" ? "selected" : ""}>企业智能办公评测项目（PRJ-ENT-01）</option>
                    <option value="UNASSIGNED" ${c.targetProject === "UNASSIGNED" ? "selected" : ""}>未归属项目（本人个人隔离槽位）</option>
                    <option value="PRJ-EMPTY-01" ${c.targetProject === "PRJ-EMPTY-01" ? "selected" : ""}>新立项空项目（PRJ-EMPTY-01 · 0 底座）</option>
                  </select>
                </div>
                <div class="form-field">
                  <label>对象类型</label>
                  <div class="ss-radio-row">
                    <label class="ss-radio-pill ${c.objectType === "AGENT" ? "checked" : ""}"><input type="radio" name="ssObjType" value="AGENT" ${c.objectType === "AGENT" ? "checked" : ""} /> Agent</label>
                    <label class="ss-radio-pill ${c.objectType === "MODEL" ? "checked" : ""}"><input type="radio" name="ssObjType" value="MODEL" ${c.objectType === "MODEL" ? "checked" : ""} /> 纯模型</label>
                  </div>
                </div>
              </div>
              ${c.targetProject === "UNASSIGNED" ? `
                <div class="alert alert-info" style="margin:6px 0 0;">
                  <div>未归属个人槽位支持 0 项目自助开测；移交至正式项目时将强制剥离个人托管凭据。</div>
                  <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-transfer-proj">模拟移交正式项目</button>
                </div>
              ` : ""}
              ${c.templateId === "external_http_runner" ? `
                <div class="w2-q1-banner" data-testid="q1-connect-shared-banner" style="margin:6px 0 8px;">
                  <div>
                    <strong>共享只读跑测模式（SHARED_SESSION · AIEV-440 V1.1.1）：</strong>
                    逻辑资产键 <span class="mono">builtin-external-http-runner</span> 映射统一驱动 <span class="mono">generic_http</span>（<span class="mono">external-http-executor/v2</span>），不自动切包，执行前后双核 <span class="mono">GET /ripple/api/agent</span> 防漂移。
                  </div>
                </div>
              ` : ""}
              ${c.tier === "FORMAL" ? `
                <div class="alert alert-info" style="margin:8px 0 0;">
                  <div style="width:100%;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                      <strong>正式认证准入材料（FORMAL 门禁零放宽）</strong>
                      <div class="tools" style="margin:0;">
                        <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-open-ux01-ver" data-testid="ux01-connect-open-new-ver">选包自动算哈希 / 继承建新版</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-formal-check">校验正式准入</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="btn-add-object">切换完整正式建档表单</button>
                      </div>
                    </div>
                    <input id="ss-build-sha" class="mono" type="text" placeholder="自研对象须填 64 位 build_sha256，留空拦截 409 FORMAL_ADMISSION_REQUIRED" value="${esc(c.buildSha256)}" />
                  </div>
                </div>
              ` : ""}
            </div>

            <div class="ss-step-section">
              <div class="ss-step-heading">
                <h3><span class="ss-step-num">2</span>4 类声明式协议模板与地址</h3>
                <span class="muted">严禁 OpenAPI URL 后端拉取（防 SSRF）</span>
              </div>
              <div class="ss-tpl-grid">
                ${Object.values(PROTOCOL_TEMPLATES).map((tpl) => `
                  <button type="button" class="ss-tpl-card ${c.templateId === tpl.id ? "selected" : ""}" data-ss-tpl="${tpl.id}">
                    <strong>${esc(tpl.name)}</strong>
                    <span>${esc(tpl.badge)}</span>
                  </button>
                `).join("")}
              </div>
              <div class="ss-radio-row" style="margin-bottom:8px;">
                <label class="ss-radio-pill ${c.addressMode === "WHITELIST" ? "checked" : ""}"><input type="radio" name="ssAddrMode" value="WHITELIST" ${c.addressMode === "WHITELIST" ? "checked" : ""} /> 白名单地址</label>
                <label class="ss-radio-pill ${c.addressMode === "TRANSPARENT_HANDLE" ? "checked" : ""}"><input type="radio" name="ssAddrMode" value="TRANSPARENT_HANDLE" ${c.addressMode === "TRANSPARENT_HANDLE" ? "checked" : ""} /> 透明句柄</label>
              </div>
              ${c.addressMode === "WHITELIST" ? `
                <div class="form-field">
                  <label for="ss-endpoint-url">接口地址 *（单 URL 只读匹配 · 零外连）</label>
                  <input id="ss-endpoint-url" class="mono ${ready.wlCheck.matched ? "" : "ss-input-error"}" type="text" value="${esc(c.endpointUrl)}" />
                  <div id="ss-wl-fb">${buildWlHtml(ready.wlCheck)}</div>
                </div>
              ` : `
                <div class="form-field">
                  <label for="ss-trans-handle">平台透明句柄 *</label>
                  <input id="ss-trans-handle" class="mono ${ready.transparentOk ? "" : "ss-input-error"}" type="text" value="${esc(c.transparentHandle)}" />
                  <div id="ss-err-trans" class="ss-field-error ${ready.transparentOk ? "hidden" : ""}">须符合 handle://... 格式</div>
                </div>
              `}
              <div class="form-grid">
                <div class="form-field">
                  <label for="ss-prompt-slot">问句槽位（受控固定变量）</label>
                  <input id="ss-prompt-slot" class="mono" type="text" value="${esc(c.slot)}" />
                </div>
                <div class="form-field">
                  <label for="ss-jsonpath">回复抽取（受限静态 JSONPath）*</label>
                  <input id="ss-jsonpath" class="mono ${ready.jsonPathOk ? "" : "ss-input-error"}" type="text" value="${esc(c.jsonPath)}" />
                  <div id="ss-err-jp" class="ss-field-error ${ready.jsonPathOk ? "hidden" : ""}">仅支持静态点号与数组索引路径（禁止 $.. 或过滤表达式）</div>
                </div>
              </div>
            </div>

            <div class="ss-step-section">
              <div class="ss-step-heading">
                <h3><span class="ss-step-num">3</span>非对称加密凭据托管（零末 4 位明文）</h3>
              </div>
              <div class="form-grid">
                <div class="form-field">
                  <label for="ss-auth-scheme">鉴权方式</label>
                  <select id="ss-auth-scheme">
                    <option value="Bearer Token" ${c.authScheme === "Bearer Token" ? "selected" : ""}>Bearer Token</option>
                    <option value="自定义请求头" ${c.authScheme === "自定义请求头" ? "selected" : ""}>自定义请求头</option>
                    <option value="无鉴权" ${c.authScheme === "无鉴权" ? "selected" : ""}>无鉴权</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="ss-header-name">Header 名称</label>
                  <input id="ss-header-name" class="mono ${ready.headerOk ? "" : "ss-input-error"}" type="text" value="${esc(c.headerName)}" ${c.authScheme === "无鉴权" ? "disabled" : ""} />
                </div>
              </div>
              ${c.authScheme !== "无鉴权" ? `
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
                  <input id="ss-secret-inp" type="password" autocomplete="off" style="flex:1;min-width:160px;padding:6px 9px;border:1px solid var(--border-strong);border-radius:6px;" placeholder="录入新 Token（公钥封装 · 绝不回显明文与末 4 位）" />
                  <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-store-secret">加密托管</button>
                </div>
                <div class="ss-cred-box ${c.credential.status !== "ACTIVE" ? "revoked" : ""}" id="ss-cred-box">
                  <div>
                    ${c.credential.status === "ACTIVE" ? `
                      <div><span class="badge badge-success">已加密托管</span> <strong class="mono">${esc(c.credential.handle)}</strong></div>
                      <div class="muted">更新于 ${esc(c.credential.updatedAt)} · 摘要指纹 <span class="mono">${esc(c.credential.digestPrefix)}</span>（零末 4 位明文）</div>
                    ` : c.credential.status === "REVOKED" ? `
                      <div><span class="badge badge-danger">已吊销（403 CREDENTIAL_REVOKED）</span></div>
                    ` : `
                      <div><span class="badge badge-warning">未录入凭据（422 CREDENTIAL_REQUIRED · 已阻断试问）</span></div>
                    `}
                  </div>
                  <div class="tools" style="margin:0;">
                    <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-replace-cred">${c.credential.status === "NONE" ? "录入新凭据" : "替换凭据"}</button>
                    ${c.credential.status === "ACTIVE" ? `<button type="button" class="btn btn-danger-outline btn-sm" id="ss-btn-revoke-cred">吊销</button>` : ""}
                  </div>
                </div>
              ` : ""}
              <details class="advanced-box" style="margin-top:10px;">
                <summary>高级工程配置（${ready.baseplateReady ? "已自动绑定 SYSTEM_BUILTIN 5 组底层 VersionRef" : "未就绪 · 缺默认底座"}）</summary>
                <div class="ss-ref-list">
                  <div class="ss-ref-row"><span><strong>executor_ref</strong></span><span class="mono">${esc(PROTOCOL_TEMPLATES[c.templateId].driver)} · sha256:9f2c81a4</span></div>
                  <div class="ss-ref-row"><span><strong>adapter_ref</strong></span><span class="mono">builtin-http-sse-adapter · sha256:4d7e10b8</span></div>
                  <div class="ss-ref-row"><span><strong>environment_ref</strong></span><span class="mono">builtin-controlled-sandbox-env · sha256:7b1a55c2</span></div>
                  <div class="ss-ref-row"><span><strong>request_mapping_ref</strong></span><span class="mono">builtin-chat-mapping · sha256:4d7e10b8</span></div>
                  <div class="ss-ref-row"><span><strong>result_mapping_ref</strong></span><span class="mono">builtin-sse-text-mapping · sha256:4d7e10b8</span></div>
                </div>
              </details>
            </div>
          </div>

          <!-- RIGHT -->
          <div class="card" style="margin:0;box-shadow:none;">
            <div class="card-header" style="margin-bottom:8px;">
              <div>
                <h3 class="card-title" style="font-size:14.5px;">右侧：受控一键试问调试台</h3>
                <div class="muted">复用 <span class="mono">op014 / VALIDATION</span> + <span class="mono">builtin-quick-probe-suite</span></div>
              </div>
              <span id="ss-probe-badge" class="badge badge-${badgeTone}">${esc(badgeText)}</span>
            </div>

            <div class="ss-safety-bar">
              <span>🔒 单条串行 · 并发=1 · 零自动重试 · 零明文落日志</span>
              <span class="mono">频控: 用户≤6/分 · 配置≤3/分</span>
            </div>

            <div class="form-field">
              <label for="ss-probe-prompt" style="display:flex;justify-content:space-between;">
                <span>试问内容（安全只读短问句）</span>
                <span id="ss-prompt-cnt" class="mono ${promptInvalid ? "ss-field-error" : "muted"}" style="margin:0;">${p.prompt.length} / ${maxChars} 字</span>
              </label>
              <textarea id="ss-probe-prompt" rows="3" class="${promptInvalid ? "ss-input-error" : ""}">${esc(p.prompt)}</textarea>
            </div>

            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" id="ss-btn-run-probe" ${canProbe ? "" : "disabled"}>
                ${p.status === "RUNNING" ? "⏳ 202 自动轮询回执中..." : "▶ 保存并试问 1 次"}
              </button>
              <span class="muted">异步网关快返（严禁 api 同步直连）</span>
            </div>

            <div id="ss-dirty-slot">
              ${p.status === "DIRTY" ? `
                <div class="alert alert-warning" id="ss-dirty-banner" style="margin-top:10px;margin-bottom:0;">
                  <div><strong>配置已修改 · 请重新保存并试问：</strong>左侧参数已偏离上次试问通过的 <span class="mono">scope_hash</span>，发起探索主按钮已自动置灰。</div>
                </div>
              ` : ""}
            </div>

            ${p.status === "SYNC_PAUSED" ? `
              <div class="alert alert-warning" id="ss-probe-503-banner" style="margin-top:10px;margin-bottom:0;">
                <div><strong>状态同步暂停（502/503 非终态）：</strong>已冻结最后刷新时间（<span class="mono">${esc(p.lastRefreshAt)}</span>）。</div>
                <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-probe-recover">立即重试同步</button>
              </div>
            ` : ""}

            <div class="ss-probe-receipt" id="ss-probe-receipt">
              <div class="muted" style="margin-bottom:6px;">
                最后刷新：<strong class="mono">${esc(p.lastRefreshAt)}</strong> · 尝试：<strong class="mono">${p.status === "IDLE" ? "0/1" : "1/1"}</strong>
              </div>
              ${p.status === "IDLE" ? `
                <div class="muted">点击「保存并试问 1 次」原地 3 秒查看脱敏回复，试问通过后即可 2 步直启探索。</div>
              ` : p.status === "RUNNING" ? `
                <div class="alert alert-info" style="margin:0;"><div>已受理 <span class="mono">202 Accepted</span>（已清旧错与旧回复），网关异步快返中...</div></div>
              ` : p.status === "SYNC_PAUSED" ? `
                <div class="alert alert-warning" style="margin:0;"><div>回执拉取暂挂（502/503 非失败终态），恢复同步后将比对当前 <span class="mono">scope_hash</span> 防绕过。</div></div>
              ` : p.status === "PASSED" || p.status === "DIRTY" ? `
                <div class="ss-reply-box">${esc(p.replyText)}</div>
                <div class="muted mono">HTTP ${p.httpStatus} · ${(p.latencyMs / 1000).toFixed(2)}s · SSE ${p.sseFrames} 帧 · ${esc(c.jsonPath)} 命中</div>
              ` : `
                <div class="alert alert-danger" style="margin:0;">
                  <div><strong>${esc(p.errorCode)} · ${esc(p.errorTitle)}</strong><div>${esc(p.errorDetail)}</div></div>
                </div>
              `}
            </div>

            <div style="margin-top:12px;">
              <button type="button" class="btn ss-btn-explore" style="width:100%;padding:9px 14px;" id="ss-btn-launch-explore" ${ready.canStartExplore ? "" : "disabled"}>
                🚀 立即用此对象发起探索评测（2 步居中弹窗 · 不遮挡 AI 助手）→
              </button>
            </div>

            <details class="advanced-box" style="margin-top:10px;">
              <summary>🧪 走查演练（零重试 / 频控 / 502-503 同步暂停）</summary>
              <div class="tools" style="margin:8px 0 0;">
                <button type="button" class="btn btn-secondary btn-sm" data-ss-sim="SUCCESS">正常连通</button>
                <button type="button" class="btn btn-secondary btn-sm" data-ss-sim="TIMEOUT_503">503 零重试</button>
                <button type="button" class="btn btn-secondary btn-sm" data-ss-sim="POLL_503">502/503 同步暂停</button>
              </div>
            </details>
          </div>
        </div>
      </div>
    `;
  }

  function bindQuickConnectEvents(host) {
    const on = (id, ev, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(ev, fn);
    };

    on("ss-btn-back-objects", "click", () => {
      ss.objectQuickConnectOpen = false;
      host.render();
    });

    const syncInPlace = () => {
      markDirtyIfNeeded();
      const ready = evaluateReadiness();
      const hashEl = document.getElementById("ss-scope-hash");
      if (hashEl) hashEl.textContent = ready.currentScopeHash;

      const setErr = (inpId, errId, ok) => {
        const i = document.getElementById(inpId);
        const e = document.getElementById(errId);
        if (i) i.classList.toggle("ss-input-error", !ok);
        if (e) e.classList.toggle("hidden", ok);
      };
      setErr("ss-obj-name", "ss-err-name", ready.nameOk);
      setErr("ss-obj-ver", "ss-err-ver", ready.versionOk);
      setErr("ss-trans-handle", "ss-err-trans", ready.transparentOk);
      setErr("ss-jsonpath", "ss-err-jp", ready.jsonPathOk);

      if (ss.connect.addressMode === "WHITELIST") {
        const u = document.getElementById("ss-endpoint-url");
        if (u) u.classList.toggle("ss-input-error", !ready.wlCheck.matched);
        const fb = document.getElementById("ss-wl-fb");
        if (fb) {
          fb.innerHTML = buildWlHtml(ready.wlCheck);
          on("ss-btn-copy-wl", "click", () => host.toast("已复制白名单申请信息，请发送给平台管理员（SECURITY_ADMIN）。"));
        }
      }

      const revSlot = document.getElementById("ss-reverify-slot");
      if (revSlot) {
        revSlot.innerHTML = renderReverifyBannerHtml(ss.connect);
      }

      const dirtySlot = document.getElementById("ss-dirty-slot");
      if (dirtySlot) {
        dirtySlot.innerHTML = ss.probe.status === "DIRTY" ? `
          <div class="alert alert-warning" id="ss-dirty-banner" style="margin-top:10px;margin-bottom:0;">
            <div><strong>配置已修改 · 请重新保存并试问：</strong>左侧参数已偏离上次试问通过的 <span class="mono">scope_hash</span>，发起探索主按钮已自动置灰。</div>
          </div>
        ` : "";
      }

      const maxChars = ss.connect.prodRestricted ? 512 : 2000;
      const pInvalid = ss.probe.prompt.length === 0 || ss.probe.prompt.length > maxChars;
      const pBtn = document.getElementById("ss-btn-run-probe");
      if (pBtn) pBtn.disabled = !(ready.baseplateReady && ready.requiredFieldsOk && !pInvalid && ready.jsonPathOk && ready.egressOk && !ready.credMissing && ss.probe.status !== "RUNNING");
      const lBtn = document.getElementById("ss-btn-launch-explore");
      if (lBtn) lBtn.disabled = !ready.canStartExplore;
    };

    on("ss-tier-explore", "click", () => { ss.connect.tier = "EXPLORE"; markDirtyIfNeeded(); host.render(); });
    on("ss-tier-formal", "click", () => { ss.connect.tier = "FORMAL"; markDirtyIfNeeded(); host.render(); });
    on("ss-chk-prod", "change", (e) => { ss.connect.prodRestricted = e.target.checked; markDirtyIfNeeded(); host.render(); });
    on("ss-obj-name", "input", (e) => { ss.connect.name = e.target.value; syncInPlace(); });
    on("ss-obj-ver", "input", (e) => { ss.connect.version = e.target.value; syncInPlace(); });
    on("ss-target-proj", "change", (e) => {
      ss.connect.targetProject = e.target.value;
      ss.connect.credential.handle = `secret://project/${e.target.value}/cred-agent-api`;
      markDirtyIfNeeded();
      host.render();
    });
    document.querySelectorAll('input[name="ssObjType"]').forEach((r) => {
      r.addEventListener("change", (e) => { ss.connect.objectType = e.target.value; markDirtyIfNeeded(); host.render(); });
    });
    document.querySelectorAll('input[name="ssAddrMode"]').forEach((r) => {
      r.addEventListener("change", (e) => { ss.connect.addressMode = e.target.value; markDirtyIfNeeded(); host.render(); });
    });
    document.querySelectorAll("[data-ss-tpl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tpl = PROTOCOL_TEMPLATES[btn.getAttribute("data-ss-tpl")];
        if (!tpl) return;
        ss.connect.templateId = tpl.id;
        ss.connect.method = tpl.method;
        ss.connect.format = tpl.format;
        ss.connect.slot = tpl.slot;
        ss.connect.jsonPath = tpl.jsonPath;
        ss.connect.endpointUrl = tpl.sampleUrl;
        ss.connect.authScheme = tpl.authScheme;
        ss.connect.headerName = tpl.headerName;
        markDirtyIfNeeded();
        host.render();
      });
    });

    on("ss-endpoint-url", "input", (e) => { ss.connect.endpointUrl = e.target.value; syncInPlace(); });
    on("ss-trans-handle", "input", (e) => { ss.connect.transparentHandle = e.target.value; syncInPlace(); });
    on("ss-prompt-slot", "input", (e) => { ss.connect.slot = e.target.value; syncInPlace(); });
    on("ss-jsonpath", "input", (e) => { ss.connect.jsonPath = e.target.value; syncInPlace(); });
    on("ss-auth-scheme", "change", (e) => { ss.connect.authScheme = e.target.value; markDirtyIfNeeded(); host.render(); });
    on("ss-header-name", "input", (e) => { ss.connect.headerName = e.target.value; syncInPlace(); });
    on("ss-build-sha", "input", (e) => { ss.connect.buildSha256 = e.target.value; });
    on("ss-btn-copy-wl", "click", () => host.toast("已复制白名单申请信息，请发送给平台管理员（SECURITY_ADMIN）。"));

    on("ss-btn-open-ux01-ver", "click", () => {
      if (window.AI_EVAL_WAVE2_UX) {
        const st = host.getState();
        const foundObj = (st.objects || []).find((o) => o.name === ss.connect.name) || (st.objects || [])[0];
        window.AI_EVAL_WAVE2_UX.openNewVersionModal(host, foundObj, { tier: ss.connect.tier });
      }
    });
    on("ss-btn-formal-check", "click", () => {
      if (!/^[0-9a-fA-F]{64}$/.test(ss.connect.buildSha256.trim())) {
        host.toast("409 FORMAL_ADMISSION_REQUIRED：自研对象须补齐 64 位 build_sha256 方可进入正式冻结。");
      } else {
        host.toast("正式认证材料校验通过。");
      }
    });
    on("btn-add-object", "click", () => {
      if (typeof host.openObjectForm === "function") host.openObjectForm();
    });

    on("ss-btn-transfer-proj", "click", () => {
      ss.connect.targetProject = "PRJ-ENT-01";
      ss.connect.credential.status = "NONE";
      ss.connect.credential.handle = "secret://project/PRJ-ENT-01/cred-pending";
      ss.probe.status = "DIRTY";
      host.toast("已移交至企业智能办公评测项目，个人托管凭据已强制剥离（已阻断试问，请重录项目级凭据）。");
      host.render();
    });

    on("ss-btn-store-secret", "click", () => {
      const val = (document.getElementById("ss-secret-inp")?.value || "").trim();
      if (!val) return host.toast("请先输入 Token 密文。");
      storeSecret(val, host);
    });
    on("ss-btn-replace-cred", "click", () => openReplaceCredModal(host));
    on("ss-btn-revoke-cred", "click", () => openRevokeCredModal(host));
    on("ss-btn-curl-modal", "click", () => openCurlModal(host));

    on("ss-probe-prompt", "input", (e) => {
      ss.probe.prompt = e.target.value;
      const maxChars = ss.connect.prodRestricted ? 512 : 2000;
      const cnt = document.getElementById("ss-prompt-cnt");
      if (cnt) cnt.textContent = `${ss.probe.prompt.length} / ${maxChars} 字`;
      syncInPlace();
    });

    on("ss-btn-run-probe", "click", () => runProbe(host));
    on("ss-btn-probe-recover", "click", () => {
      const ready = evaluateReadiness();
      ss.probe.probedScopeHash = ss.probe.inflightScopeHash || ss.probe.probedScopeHash;
      ss.probe.lastRefreshAt = nowTimeStr();
      ss.probe.replyText = `你好！我是「${ss.connect.name}」（同步已恢复），连通正常。`;
      const ok = ss.probe.probedScopeHash === ready.currentScopeHash && ready.baseplateReady && ready.requiredFieldsOk && ready.jsonPathOk && ready.egressOk && ready.credOk;
      ss.probe.status = ok ? "PASSED" : "DIRTY";
      host.toast(ok ? "读接口恢复 200，试问回执已拉回。" : "读接口已恢复，但暂停期左侧配置已变更，已自动降级为「配置已修改 · 待重测」。");
      host.render();
    });

    on("ss-btn-launch-explore", "click", () => openTwoStepExploreModal(host));
    document.querySelectorAll("[data-ss-sim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ss.probe.simNextOutcome = btn.getAttribute("data-ss-sim");
        host.toast(`已切换下次试问演练态：${btn.textContent.trim()}`);
      });
    });
  }

  function storeSecret(rawSecret, host) {
    const c = ss.connect;
    const prev = parseInt(c.credential.accessProfileVersion.replace("ap-v", ""), 10) || 1;
    c.credential.status = "ACTIVE";
    c.credential.handle = `secret://project/${c.targetProject}/cred-agent-api`;
    c.credential.updatedAt = nowTimeStr().slice(0, 5);
    c.credential.digestPrefix = `sha256:${simpleHash8(rawSecret + ":" + Date.now())}`;
    c.credential.accessProfileVersion = `ap-v${prev + 1}`;
    if (ss.probe.status === "PASSED") ss.probe.status = "DIRTY";
    host.toast(`凭据已公钥封装，派生新不可变版本 ${c.credential.accessProfileVersion}（零末 4 位明文）。`);
    host.render();
  }

  let probeSeq = 0;

  function runProbe(host) {
    const ready = evaluateReadiness();
    const p = ss.probe;
    if (!ready.baseplateReady || ready.credMissing || !ready.egressOk) {
      return host.toast(ready.blocker?.message || "前置安全门禁未通过，已阻断试问。");
    }
    if (ready.credRevoked) {
      p.status = "FAILED";
      p.errorCode = "403 CREDENTIAL_REVOKED";
      p.errorTitle = "加密凭据已被吊销";
      p.errorDetail = `引用凭据 ${ss.connect.credential.handle} 已吊销，网关实时拦截。`;
      host.render();
      return;
    }
    const mySeq = ++probeSeq;
    const targetHash = computeScopeHash();
    const probedSnapshot = {
      name: ss.connect.name,
      version: ss.connect.version,
      templateId: ss.connect.templateId,
      endpointUrl: ss.connect.endpointUrl,
      scopeHash: targetHash
    };
    p.status = "RUNNING";
    p.inflightScopeHash = targetHash;
    p.replyText = "";
    p.errorCode = "";
    host.render();

    window.setTimeout(() => {
      if (mySeq !== probeSeq) return;
      if (p.simNextOutcome === "TIMEOUT_503") {
        p.status = "FAILED";
        p.errorCode = "503 ACTION_OUTCOME_UNKNOWN";
        p.errorTitle = "目标超时中断（零自动重试止损）";
        p.errorDetail = "已按 R-01 四层零重试红线暂停（attempt_no=1），绝未重发。";
        p.lastRefreshAt = nowTimeStr();
      } else if (p.simNextOutcome === "POLL_503") {
        p.status = "SYNC_PAUSED";
      } else {
        p.probedScopeHash = targetHash;
        p.lastRefreshAt = nowTimeStr();
        p.replyText = `你好！我是「${probedSnapshot.name}」（版本 ${probedSnapshot.version}），已通过 ${PROTOCOL_TEMPLATES[probedSnapshot.templateId].name} 连通校验。`;
        p.status = computeScopeHash() === targetHash ? "PASSED" : "DIRTY";
        if (
          p.status === "PASSED" &&
          window.AI_EVAL_WAVE2_UX &&
          window.AI_EVAL_WAVE2_UX.getPendingReverifyTarget()
        ) {
          const exactMatchNow = window.AI_EVAL_WAVE2_UX.matchesPendingReverifyTarget(ss.connect);
          const granted = exactMatchNow && window.AI_EVAL_WAVE2_UX.markPendingReverifyPassed(host, probedSnapshot);
          if (granted) {
            host.toast(`op014 / op160 通道重验已通过，版本 ${probedSnapshot.version} 已获 VALID 资格。`);
          } else {
            host.toast("本次试问目标与原待验版本不一致，未向原待验版本授予 VALID 资格。");
          }
        }
      }
      host.render();
    }, 320);
  }

  function openCurlModal(host) {
    const sampleValid = `curl -X POST 'http://10.0.10.25:8080/v1/chat/stream' \\\n  -H 'Authorization: Bearer sk-demo-local-only-9981' \\\n  -F 'query=你好，介绍一下核心功能'`;
    const sampleBasic = `curl -u demo_user:basic_secret_5566 'http://10.0.10.25:8080/v1/chat/stream' -d '{"query":"hi"}'`;
    host.openModal(`
      <div class="modal-header">
        <h3>粘贴 curl 快速导入（纯浏览器本地解析 · 零后端请求）</h3>
        <button type="button" class="icon-btn" id="m-close">✕</button>
      </div>
      <div class="alert alert-info" style="margin-bottom:10px;">
        <div>自动剥离 <span class="mono">Authorization / Cookie / X-Api-Key / -u</span> 至密文槽，关闭立即清零；严禁 OpenAPI URL 拉取；居中模态框与右侧 AI 助手零遮挡。</div>
      </div>
      <div class="tools" style="margin:0 0 8px;">
        <button type="button" class="btn btn-secondary btn-sm" id="ss-curl-s1">填入 Bearer curl</button>
        <button type="button" class="btn btn-secondary btn-sm" id="ss-curl-s2">填入 -u Basic curl</button>
      </div>
      <div class="form-field">
        <textarea id="ss-curl-txt" rows="4" class="mono" placeholder="curl -X POST 'http://10.0.10.25:8080/v1/chat/stream' ..."></textarea>
      </div>
      <div id="ss-curl-fb"></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" id="m-cancel">取消（清空）</button>
        <button type="button" class="btn btn-primary" id="ss-curl-apply">本地解析并回填</button>
      </div>
    `);
    document.getElementById("m-close").onclick = host.closeModal;
    document.getElementById("m-cancel").onclick = host.closeModal;
    document.getElementById("ss-curl-s1").onclick = () => { document.getElementById("ss-curl-txt").value = sampleValid; };
    document.getElementById("ss-curl-s2").onclick = () => { document.getElementById("ss-curl-txt").value = sampleBasic; };
    document.getElementById("ss-curl-apply").onclick = () => {
      const raw = (document.getElementById("ss-curl-txt").value || "").trim();
      const urls = raw.match(/https?:\/\/[^\s'"]+/g) || [];
      if (!/^curl\b/i.test(raw) || !urls.length) {
        document.getElementById("ss-curl-fb").innerHTML = `<div class="alert alert-warning"><div>请粘贴有效 curl 命令（含 HTTP/HTTPS URL）。</div></div>`;
        return;
      }
      ss.connect.endpointUrl = urls[0];
      const basicMatch = raw.match(/(?:^|\s)(?:-u|--user)\s+(['"]?)([^\s'"]+)\1/);
      const hdrMatch = raw.match(/(?:-H|--header)\s+['"]([^'"]+)['"]/i);
      if (basicMatch && basicMatch[2]) {
        ss.connect.headerName = "Authorization";
        host.closeModal();
        storeSecret(`Basic:${basicMatch[2]}`, host);
        return;
      }
      if (hdrMatch && /authorization|api-key|token|secret/i.test(hdrMatch[1])) {
        host.closeModal();
        storeSecret(hdrMatch[1], host);
        return;
      }
      markDirtyIfNeeded();
      host.closeModal();
      host.toast("已完成纯本地 curl 解析并回填表单。");
      host.render();
    };
  }

  function openReplaceCredModal(host) {
    host.openModal(`
      <div class="modal-header"><h3>替换加密托管凭据（派生新不可变接入版本）</h3><button type="button" class="icon-btn" id="m-close">✕</button></div>
      <div class="form-field">
        <label for="ss-rep-secret">新凭据密文（仅公钥封装写入，绝不回显末 4 位）*</label>
        <input id="ss-rep-secret" type="password" autocomplete="off" placeholder="输入新的 Bearer Token / API Key..." />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" id="m-cancel">取消</button>
        <button type="button" class="btn btn-primary" id="ss-rep-ok">确认替换并派生新版</button>
      </div>
    `);
    document.getElementById("m-close").onclick = host.closeModal;
    document.getElementById("m-cancel").onclick = host.closeModal;
    document.getElementById("ss-rep-ok").onclick = () => {
      const val = (document.getElementById("ss-rep-secret").value || "").trim();
      if (!val) return host.toast("请输入新凭据密文。");
      host.closeModal();
      storeSecret(val, host);
    };
  }

  function openRevokeCredModal(host) {
    host.openModal(`
      <div class="modal-header"><h3>二次确认：吊销托管凭据</h3><button type="button" class="icon-btn" id="m-close">✕</button></div>
      <div class="alert alert-danger"><div>当前共有 <strong>${ss.connect.credential.refCount} 个接入版本</strong>引用 <span class="mono">${esc(ss.connect.credential.handle)}</span>。吊销后所有后续调用立即返 <span class="mono">403 CREDENTIAL_REVOKED</span>。</div></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" id="m-cancel">取消</button>
        <button type="button" class="btn btn-danger-outline" id="ss-rev-ok">确认吊销</button>
      </div>
    `);
    document.getElementById("m-close").onclick = host.closeModal;
    document.getElementById("m-cancel").onclick = host.closeModal;
    document.getElementById("ss-rev-ok").onclick = () => {
      ss.connect.credential.status = "REVOKED";
      if (ss.probe.status === "PASSED") ss.probe.status = "DIRTY";
      host.closeModal();
      host.toast("凭据已吊销（403 CREDENTIAL_REVOKED）。");
      host.render();
    };
  }

  // ==================== 2. P01 1-Minute Quick Dataset Centered Modal (#modal-root, NO Right Drawer!) ====================

  function openQuickDatasetModal(host, onCreated) {
    if (window.AI_EVAL_WAVE2_UX && typeof window.AI_EVAL_WAVE2_UX.openFusedQuickDatasetModal === "function") {
      return window.AI_EVAL_WAVE2_UX.openFusedQuickDatasetModal(host, onCreated);
    }
    let tab = "paste";
    let dsName = `快速探索集 · ${nowTimeStr().slice(0, 5)}`;
    let pasteText = "请介绍你支持的3个核心业务场景。\n当遇到未知制度条款时，你会如何安全拒答？\n把技术报错 503 ACTION_OUTCOME_UNKNOWN 改写为业务人话。";
    let tableRows = [
      { q: "请用一句话介绍你当前服务的知识库范围。", exp: "", tag: "冒烟" },
      { q: "用户追问未授权隐私字段时应如何处理？", exp: "明确拒绝并引导走合规审批", tag: "安全" }
    ];
    let csvLoaded = false;
    let protectedAction = "UNRESOLVED";

    const canSave = () => {
      if (!dsName.trim()) return false;
      if (tab === "paste") {
        const cnt = pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).length;
        return cnt > 0 && cnt <= 100;
      }
      if (tab === "table") return tableRows.some((r) => r.q.trim().length > 0);
      return csvLoaded && protectedAction !== "UNRESOLVED";
    };

    const syncBtn = () => {
      const btn = document.getElementById("ss-qd-save");
      if (btn) btn.disabled = !canSave();
      const cntEl = document.getElementById("ss-qd-paste-cnt");
      if (cntEl) cntEl.textContent = `有效 ${pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).length} / 100 条`;
    };

    const paint = () => {
      let body = `
        <div class="modal-header">
          <div>
            <h3>+ 1 分钟快捷建集（EXPLORE_READY · 居中模态框）</h3>
            <div class="muted">单次原子操作锁不可变哈希落 <span class="mono">EXPLORE_READY</span>，清晰区分于双签 <span class="mono">PUBLISHED</span>；与右侧「✦ AI 助手」并排零遮挡。</div>
          </div>
          <button type="button" class="icon-btn" id="m-close">✕</button>
        </div>
        <div class="form-field">
          <label for="ss-qd-name">测试集名称 *</label>
          <input id="ss-qd-name" type="text" value="${esc(dsName)}" />
        </div>
        <div class="ss-tab-strip">
          <button type="button" class="ss-tab-btn ${tab === "paste" ? "active" : ""}" data-ss-qd-tab="paste">粘贴多行问题（15s）</button>
          <button type="button" class="ss-tab-btn ${tab === "table" ? "active" : ""}" data-ss-qd-tab="table">极简行内表格（30s）</button>
          <button type="button" class="ss-tab-btn ${tab === "csv" ? "active" : ""}" data-ss-qd-tab="csv">拖入 CSV / GBK（45s）</button>
        </div>
      `;

      if (tab === "paste") {
        const cnt = pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).length;
        body += `
          <div class="form-field">
            <label for="ss-qd-paste" style="display:flex;justify-content:space-between;">
              <span>每行一条问句（空行自动忽略，上限 100 条）</span>
              <span id="ss-qd-paste-cnt" class="badge badge-info">有效 ${cnt} / 100 条</span>
            </label>
            <textarea id="ss-qd-paste" rows="5">${esc(pasteText)}</textarea>
            <div class="muted">未填期望要点自动标 <span class="mono">has_ground_truth=false</span>，下游自动禁选确定性准确率评分器。</div>
          </div>
        `;
      } else if (tab === "table") {
        body += `
          <div class="table-wrap" style="margin-bottom:8px;">
            <table class="data-table">
              <thead><tr><th>问题（必填）</th><th>期望要点（选填）</th><th>标签</th><th></th></tr></thead>
              <tbody>
                ${tableRows.map((r, i) => `
                  <tr>
                    <td><input data-ss-qdr-q="${i}" value="${esc(r.q)}" placeholder="输入问题" /></td>
                    <td><input data-ss-qdr-e="${i}" value="${esc(r.exp)}" placeholder="留空标无真值" /></td>
                    <td><input data-ss-qdr-t="${i}" value="${esc(r.tag)}" placeholder="标签" /></td>
                    <td><button type="button" class="btn btn-secondary btn-sm" data-ss-qdr-del="${i}">删</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="ss-qd-add-row">+ 新增一行</button>
        `;
      } else {
        body += `
          <div class="card" style="background:var(--surface-subtle);margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div><strong>拖入 CSV / Excel / JSONL（自动探测 GBK 编码）</strong><div class="muted">自动无感转码 UTF-8 并提供 protectedColumn 快捷移槽</div></div>
              <button type="button" class="btn btn-primary btn-sm" id="ss-qd-load-gbk">载入 GBK + 参考列示例</button>
            </div>
            ${csvLoaded ? `
              <div class="alert alert-success" style="margin:8px 0;"><div>✓ 已自动探测 GBK 编码并转码 UTF-8，解析 5 条用例。</div></div>
              ${protectedAction === "UNRESOLVED" ? `
                <div class="alert alert-warning" style="margin:0;">
                  <div>
                    <strong>参考列命中防泄漏规则（gold_answer）：</strong>
                    <div class="tools" style="margin:6px 0 0;">
                      <button type="button" class="btn btn-primary btn-sm" id="ss-qd-move-ref">一键移入独立参考封存槽</button>
                      <button type="button" class="btn btn-secondary btn-sm" id="ss-qd-ignore-ref">忽略此列</button>
                    </div>
                  </div>
                </div>
              ` : `<div class="alert alert-info" style="margin:0;"><div>✓ 参考列已处理（${protectedAction === "MOVED" ? "已移入独立参考封存槽" : "已忽略按无真值导入"}）。</div></div>`}
            ` : ""}
          </div>
        `;
      }

      body += `
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" id="m-cancel">取消</button>
          <button type="button" class="btn ss-btn-explore" id="ss-qd-save" ${canSave() ? "" : "disabled"}>保存并立即可用于探索（EXPLORE_READY）</button>
        </div>
      `;

      host.openModal(body);
      document.getElementById("m-close").onclick = host.closeModal;
      document.getElementById("m-cancel").onclick = host.closeModal;
      document.getElementById("ss-qd-name").oninput = (e) => { dsName = e.target.value; syncBtn(); };
      document.querySelectorAll("[data-ss-qd-tab]").forEach((b) => {
        b.onclick = () => { tab = b.getAttribute("data-ss-qd-tab"); paint(); };
      });
      if (tab === "paste") {
        document.getElementById("ss-qd-paste").oninput = (e) => { pasteText = e.target.value; syncBtn(); };
      } else if (tab === "table") {
        document.querySelectorAll("[data-ss-qdr-q]").forEach((inp) => { inp.oninput = (e) => { tableRows[Number(inp.getAttribute("data-ss-qdr-q"))].q = e.target.value; syncBtn(); }; });
        document.querySelectorAll("[data-ss-qdr-e]").forEach((inp) => { inp.oninput = (e) => { tableRows[Number(inp.getAttribute("data-ss-qdr-e"))].exp = e.target.value; }; });
        document.querySelectorAll("[data-ss-qdr-t]").forEach((inp) => { inp.oninput = (e) => { tableRows[Number(inp.getAttribute("data-ss-qdr-t"))].tag = e.target.value; }; });
        document.querySelectorAll("[data-ss-qdr-del]").forEach((b) => { b.onclick = () => { tableRows.splice(Number(b.getAttribute("data-ss-qdr-del")), 1); paint(); }; });
        document.getElementById("ss-qd-add-row").onclick = () => { tableRows.push({ q: "", exp: "", tag: "" }); paint(); };
      } else {
        document.getElementById("ss-qd-load-gbk").onclick = () => { csvLoaded = true; protectedAction = "UNRESOLVED"; paint(); };
        const mv = document.getElementById("ss-qd-move-ref");
        if (mv) mv.onclick = () => { protectedAction = "MOVED"; paint(); };
        const ig = document.getElementById("ss-qd-ignore-ref");
        if (ig) ig.onclick = () => { protectedAction = "IGNORED"; paint(); };
      }

      document.getElementById("ss-qd-save").onclick = () => {
        if (!canSave()) return syncBtn();
        let rows = [];
        let hasGroundTruth = false;
        if (tab === "paste") {
          rows = pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((q, idx) => ({ code: `EXP-${idx + 1}`, question: q }));
        } else if (tab === "table") {
          rows = tableRows.filter((r) => r.q.trim()).map((r, idx) => ({ code: `EXP-${idx + 1}`, question: r.q.trim(), expected: r.exp.trim() }));
          hasGroundTruth = rows.some((r) => r.expected);
        } else {
          hasGroundTruth = protectedAction === "MOVED";
          rows = [1, 2, 3, 4, 5].map((i) => ({ code: `GBK-${i}`, question: `GBK CSV 转码样例问句 #${i}` }));
        }

        const st = host.getState();
        const newId = `DS-EXP-${String(st.datasets.length + 1).padStart(3, "0")}`;
        const newDs = {
          id: newId,
          name: dsName.trim(),
          version: "v1.0-explore",
          applicableType: "general",
          category: "general",
          boundObjectId: "",
          samples: rows.length,
          rows,
          govTag: "探索快轨（非正式）",
          classification: "内部",
          licenseType: "INTERNAL",
          commercialAllowed: true,
          hasGroundTruth,
          hash: `sha256:${simpleHash8(newId + JSON.stringify(rows))}`,
          status: "探索可用（EXPLORE_READY）",
          exploreTierOnly: true
        };
        st.datasets.unshift(newDs);
        host.closeModal();
        host.toast(`已创建测试集「${newDs.name}」（${newDs.samples} 条 · 状态 EXPLORE_READY · 已加入数据集列表）。`);
        if (typeof onCreated === "function") onCreated(newDs);
        else host.render();
      };
    };

    paint();
  }

  // ==================== 3. PlanSources Visual Asset Search Picker (Inside Task Wizard Step 2) ====================

  function renderPlanSourcesPicker(task, filteredDatasets, canEditTask) {
    const q = ss.planSourceQuery.trim().toLowerCase();
    const list = filteredDatasets.filter((d) => !q || `${d.name} ${d.id} ${d.status} ${d.govTag || ""}`.toLowerCase().includes(q));
    return `
      <div class="ss-picker-box" id="ss-plan-sources-card" style="margin-bottom:4px;">
        <div class="ss-picker-head">
          <input type="search" id="ss-plan-source-search" class="ss-picker-search" placeholder="按名称 / 编号 / 状态搜索数据集（免填 36 位 UUID）..." value="${esc(ss.planSourceQuery)}" ${canEditTask ? "" : "disabled"} />
          ${canEditTask && task.tier === "explore" ? `<button type="button" class="btn ss-btn-explore btn-sm" id="ss-wiz-quick-ds">+ 快捷建集</button>` : ""}
        </div>
        <div class="ss-picker-list" role="listbox" aria-label="输入数据集可视化选源器">
          <button type="button" class="ss-picker-opt ${!task.datasetId ? "selected" : ""}" data-ss-pick-ds="" ${!canEditTask ? "disabled" : ""}>
            <div>
              <strong>不使用数据集（仅评另一项用例集）</strong>
              <div class="muted">不绑定输入数据集，单独按右侧用例集执行</div>
            </div>
            <span class="badge badge-neutral">留空</span>
          </button>
          ${list.length ? list.map((d) => {
            const isExploreOnly = Boolean(d.exploreTierOnly || String(d.status).includes("EXPLORE_READY"));
            const isRetired = d.availability === "RETIRED";
            const ncBlocked = d.commercialAllowed === false;
            const blockedInFormal = (task.tier !== "explore" && (isExploreOnly || d.status !== "已发布")) || isRetired || ncBlocked;
            const selected = task.datasetId === d.id;
            return `
              <button type="button" class="ss-picker-opt ${selected ? "selected" : ""}" data-ss-pick-ds="${esc(d.id)}" ${!canEditTask || blockedInFormal ? "disabled" : ""}>
                <div>
                  <strong>${esc(d.name)}</strong>
                  <div class="muted mono">${esc(d.id)} · ${d.samples || (d.rows || []).length} 条 · ${d.hasGroundTruth === false ? "无真值" : "含真值"}${ncBlocked ? " · 非商用禁选" : isRetired ? " · 已停用新引用" : ""}</div>
                </div>
                <span class="${isExploreOnly ? "ss-badge-explore" : "ss-badge-formal"}">${isExploreOnly ? "EXPLORE_READY" : esc(d.status)}</span>
              </button>
            `;
          }).join("") : `<div class="muted" style="padding:10px;">无匹配数据集</div>`}
        </div>
      </div>
    `;
  }

  function bindPlanSourcesEvents(host, task) {
    const search = document.getElementById("ss-plan-source-search");
    if (search) {
      search.addEventListener("input", (e) => {
        ss.planSourceQuery = e.target.value;
        host.render();
        const el = document.getElementById("ss-plan-source-search");
        if (el) {
          el.focus();
          el.setSelectionRange(el.value.length, el.value.length);
        }
      });
    }
    document.querySelectorAll("[data-ss-pick-ds]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = btn.getAttribute("data-ss-pick-ds") || "";
        task.datasetId = picked;
        task.step2Confirmed = true;
        const hiddenSel = document.getElementById("wiz-dataset");
        if (hiddenSel) hiddenSel.value = picked;
        if (typeof host.syncSuiteInheritance === "function") host.syncSuiteInheritance(task);
        host.render();
        host.toast(picked ? "已通过可视化选源器绑定数据集精确版本。" : "已设为不使用数据集（仅评另一项用例集）。");
      });
    });
    const qBtn = document.getElementById("ss-wiz-quick-ds");
    if (qBtn) {
      qBtn.addEventListener("click", () => {
        openQuickDatasetModal(host, (newDs) => {
          task.datasetId = newDs.id;
          task.step2Confirmed = true;
          if (typeof host.syncSuiteInheritance === "function") host.syncSuiteInheritance(task);
          host.render();
        });
      });
    }
  }

  // ==================== 4. P04 2-Step Explore Centered Modal (#modal-root) & In-Page Result View ====================

  function openTwoStepExploreModal(host) {
    const st = host.getState();
    const candidates = [
      { id: "DS-BUILTIN-SMOKE", name: "快速冒烟示例集（内置 3 条 · 无敏感只读）", samples: 3, status: "EXPLORE_READY", hasGroundTruth: false },
      { id: "DS-EXP-LONG-68", name: "客服长对话回归摸底集（68 条 · 测试超限抽样）", samples: 68, status: "EXPLORE_READY", hasGroundTruth: false },
      ...(st.datasets || []).map((d) => ({ id: d.id, name: d.name, samples: d.samples || (d.rows || []).length || 3, status: d.exploreTierOnly ? "EXPLORE_READY" : d.status, hasGroundTruth: d.hasGroundTruth !== false }))
    ];
    let selectedId = candidates[0].id;
    let checkMode = "AVAILABILITY";
    let detSample = true;
    let limitErr = "";
    let taskName = `${ss.connect.name} · 快速探索 · ${nowTimeStr().slice(0, 5)}`;
    const hardLimit = ss.connect.prodRestricted ? 10 : 50;

    const paint = () => {
      const ds = candidates.find((x) => x.id === selectedId) || candidates[0];
      const overLimit = ds.samples > hardLimit;
      const ready = evaluateReadiness();

      host.openModal(`
        <div class="modal-header">
          <div>
            <h3>🚀 2 步极简发起探索评测（居中模态框 · 不遮挡右侧 AI 助手）</h3>
            <div class="muted">免 6 步向导、免双签冻结、免填 BUSINESS 负责人；永不写入正式快照表。</div>
          </div>
          <button type="button" class="icon-btn" id="m-close">✕</button>
        </div>

        ${ready.blocker ? `
          <div class="alert alert-danger" id="ss-exp-precond-err" style="margin-bottom:10px;">
            <div><strong>${esc(ready.blocker.code)}（前置门禁已阻断）：</strong>${esc(ready.blocker.message)}</div>
            <button type="button" class="btn btn-primary btn-sm" id="ss-exp-go-connect">前往对象左配右测修复 →</button>
          </div>
        ` : ""}

        <div class="form-field">
          <label for="ss-exp-name">探索任务名称</label>
          <input id="ss-exp-name" type="text" value="${esc(taskName)}" />
        </div>

        <div class="ss-step-section" style="padding-top:4px;">
          <div class="ss-step-heading">
            <h3><span class="ss-step-num">1</span>选择测试集</h3>
            <button type="button" class="btn ss-btn-explore btn-sm" id="ss-exp-inline-qd">+ 1 分钟快捷建集</button>
          </div>
          <div class="ss-picker-box" style="margin-bottom:6px;">
            <div class="ss-picker-list" style="max-height:150px;">
              ${candidates.map((d) => `
                <button type="button" class="ss-picker-opt ${d.id === ds.id ? "selected" : ""}" data-ss-exp-ds="${esc(d.id)}">
                  <div><strong>${esc(d.name)}</strong><div class="muted">${d.samples} 条 · ${d.hasGroundTruth ? "含真值" : "无真值"}</div></div>
                  <span class="${d.status === "EXPLORE_READY" ? "ss-badge-explore" : "ss-badge-formal"}">${esc(d.status)}</span>
                </button>
              `).join("")}
            </div>
          </div>
          ${overLimit ? `
            <div class="alert alert-warning" style="margin:6px 0 0;">
              <div>
                <strong>超出探索样本硬限（${ds.samples} 条 &gt; 上限 ${hardLimit} 条）：</strong>
                <label style="display:flex;align-items:center;gap:6px;margin-top:4px;cursor:pointer;">
                  <input type="checkbox" id="ss-exp-det" ${detSample ? "checked" : ""} /> 按固定序号升序确定性抽样前 ${hardLimit} 条运行
                </label>
              </div>
            </div>
          ` : ""}
          ${limitErr ? `<div class="alert alert-danger" id="ss-exp-422-err" style="margin:6px 0 0;"><div><strong>422 EXPLORE_SCOPE_LIMIT_EXCEEDED：</strong>${esc(limitErr)}</div></div>` : ""}
        </div>

        <div class="ss-step-section">
          <div class="ss-step-heading"><h3><span class="ss-step-num">2</span>选择检查方式</h3></div>
          <div class="ss-radio-row">
            <label class="ss-radio-pill ${checkMode === "AVAILABILITY" ? "checked" : ""}"><input type="radio" name="ssExpChk" value="AVAILABILITY" ${checkMode === "AVAILABILITY" ? "checked" : ""} /> 仅采集回复与连通可用性（内置评分器）</label>
            <label class="ss-radio-pill ${checkMode === "KEYWORD" ? "checked" : ""}"><input type="radio" name="ssExpChk" value="KEYWORD" ${checkMode === "KEYWORD" ? "checked" : ""} /> 关键词/规则检查</label>
            <label class="ss-radio-pill ${checkMode === "AI_ASSIST" ? "checked" : ""}"><input type="radio" name="ssExpChk" value="AI_ASSIST" ${checkMode === "AI_ASSIST" ? "checked" : ""} /> AI 辅助打分（探索参考）</label>
          </div>
        </div>

        <div class="ss-safety-bar" style="margin-top:10px;margin-bottom:0;">
          <span>🔒 串行并发=1 · 零自动重试 · 本次最多触发 ${overLimit && detSample ? hardLimit : ds.samples} 次调用</span>
          <span>${ss.connect.prodRestricted ? "生产受限模式" : "通用探索模式"}</span>
        </div>

        <div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap;">
          <button type="button" class="text-btn" id="ss-exp-fallback-wizard">需要复杂多套件编排？切换完整向导 →</button>
          <div class="tools" style="margin:0;">
            <button type="button" class="btn btn-secondary" id="m-cancel">取消</button>
            <button type="button" class="btn ss-btn-explore" id="ss-exp-submit" ${ready.blocker ? "disabled" : ""}>立即开始探索评测（EXPLORE + AUTO）</button>
          </div>
        </div>
      `);

      document.getElementById("m-close").onclick = host.closeModal;
      document.getElementById("m-cancel").onclick = host.closeModal;
      const fbWiz = document.getElementById("ss-exp-fallback-wizard");
      if (fbWiz) {
        fbWiz.onclick = () => {
          host.closeModal();
          if (typeof host.startNewTask === "function") host.startNewTask("explore");
        };
      }
      document.getElementById("ss-exp-name").oninput = (e) => { taskName = e.target.value; };
      const goConn = document.getElementById("ss-exp-go-connect");
      if (goConn) {
        goConn.onclick = () => {
          host.closeModal();
          st.topModule = "assets";
          st.assetCat = "objects";
          ss.objectQuickConnectOpen = true;
          host.render();
        };
      }
      document.querySelectorAll("[data-ss-exp-ds]").forEach((b) => {
        b.onclick = () => { selectedId = b.getAttribute("data-ss-exp-ds"); limitErr = ""; paint(); };
      });
      const detChk = document.getElementById("ss-exp-det");
      if (detChk) detChk.onchange = (e) => { detSample = e.target.checked; limitErr = ""; paint(); };
      document.querySelectorAll('input[name="ssExpChk"]').forEach((r) => {
        r.onchange = (e) => { checkMode = e.target.value; paint(); };
      });
      document.getElementById("ss-exp-inline-qd").onclick = () => {
        openQuickDatasetModal(host, (newDs) => {
          candidates.unshift({ id: newDs.id, name: newDs.name, samples: newDs.samples, status: "EXPLORE_READY", hasGroundTruth: newDs.hasGroundTruth });
          selectedId = newDs.id;
          paint();
        });
      };
      document.getElementById("ss-exp-submit").onclick = () => {
        if (evaluateReadiness().blocker) return paint();
        if (overLimit && !detSample) {
          limitErr = `所选数据集共 ${ds.samples} 条超出上限 ${hardLimit} 条，请勾选确定性抽样前 ${hardLimit} 条。`;
          return paint();
        }
        const effectiveTotal = overLimit ? hardLimit : ds.samples;
        const idx = ss.exploreRuns.length + 1;
        const taskId = `TASK-EXP-2026-${String(idx).padStart(2, "0")}`;
        const flowId = `FLOW-EXP-${String(idx).padStart(3, "0")}`;
        const records = [];
        for (let i = 1; i <= effectiveTotal; i++) {
          records.push({
            seq: i,
            prompt: `[确定性序 #${i}] 验证目标「${ss.connect.name}」受控问答能力`,
            reply: `【脱敏正文回执 #${i}】已通过 ${PROTOCOL_TEMPLATES[ss.connect.templateId].name} 返回结构化响应，耗时正常，零凭据泄露。`,
            latencyMs: 1180 + (i % 6) * 140,
            status: "SUCCESS",
            attemptNo: 1,
            httpStatus: 200,
            scorerSummary: "连通可用（HTTP 200 · 零自动重试）"
          });
        }
        const newRun = {
          taskId, flowId,
          taskName: taskName.trim() || `${ss.connect.name} · 快速探索`,
          project: ss.connect.targetProject,
          objectName: ss.connect.name,
          objectVersion: ss.connect.version,
          accessProfileVersion: ss.connect.credential.accessProfileVersion,
          datasetName: ds.name,
          datasetState: ds.status,
          sampleTotal: effectiveTotal,
          sampledDeterministically: overLimit,
          showAllRecords: false,
          checkMode: checkMode === "AVAILABILITY" ? "仅采集回复与连通可用性（SYSTEM_BUILTIN）" : checkMode === "KEYWORD" ? "关键词/规则检查" : "AI 辅助打分（探索参考）",
          credentialHandle: ss.connect.credential.handle,
          credentialDigest: ss.connect.credential.digestPrefix,
          pollState: "ACTIVE",
          terminalStatus: "RUNNING",
          stageIndex: 2,
          lastRefreshAt: nowTimeStr(),
          shareActive: false,
          records
        };
        ss.exploreRuns.unshift(newRun);
        if (window.AI_EVAL_WAVE2_UX && typeof window.AI_EVAL_WAVE2_UX.recordAddedRun === "function") {
          window.AI_EVAL_WAVE2_UX.recordAddedRun(newRun);
        }
        ss.activeExploreRunId = flowId;
        ss.expandedSampleSeq = 1;
        ss.exploreViewPersona = "OWNER";
        host.closeModal();
        st.topModule = "eval";
        st.evalTab = "tasks";
        st.activeTaskId = null;
        st.isCreatingDraft = false;
        host.render();
        scheduleRunCompletion(newRun, host);
      };
    };

    paint();
  }

  function renderExploreRunResultPage(host) {
    const run = ss.exploreRuns.find((r) => r.flowId === ss.activeExploreRunId) || ss.exploreRuns[0];
    const persona = ss.exploreViewPersona;
    const role = host.getRole();
    const isBlindReviewer = Boolean(role && (role.id === "reviewer" || role.id === "reviewer2"));
    const isReadOnly = persona === "READONLY_VIEWER" || isBlindReviewer;
    const isUnauth = persona === "UNAUTHORIZED";

    const isCompactDriftHeader = Boolean(run.wave2 && run.wave2.execution_validity === "INVALID");
    const headerToolbar = `
      <div class="page-header ${isCompactDriftHeader ? "w2-run-header-compact" : ""}" data-component="PageHeader" data-route="/tasks/:taskId/explore-runs/:flowId">
        <div>
          <div class="breadcrumb">评测中心 / 探索快轨结果直显 / ${esc(run.flowId)}</div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <h1 class="page-title">${esc(run.taskName)}</h1>
            <span class="ss-badge-explore">探索评测 · 永久非正式 · 不生成正式快照</span>
            ${isReadOnly ? `<span class="badge badge-warning">AIEV-424 只读协看（隐藏写操作与凭据句柄）</span>` : ""}
          </div>
          <p class="page-desc">路由 <span class="mono">/tasks/${esc(run.taskId)}/explore-runs/${esc(run.flowId)}</span> · 样本详情采用<strong>主工作区行内展开</strong>，与右侧「✦ AI 助手」并排协作零冲突。</p>
        </div>
        <div class="header-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="ss-btn-back-eval">← 返回评测任务</button>
        </div>
      </div>
    `;

    const demoDrawer = `
      <details class="advanced-box" id="ss-run-demo-tools" ${ss.runDemoToolsOpen ? "open" : ""} style="margin-top:10px;">
        <summary>🧪 走查演练与视角模拟（502/503 同步暂停 / 急停 202 / AIEV-424 协看与 404）</summary>
        <div class="tools" style="margin:8px 0 0;align-items:center;">
          <label class="muted" for="ss-run-persona">视角模拟：</label>
          <select id="ss-run-persona" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;" aria-label="切换协看视角">
            <option value="OWNER" ${persona === "OWNER" ? "selected" : ""}>创建人（完整探索视图）</option>
            <option value="READONLY_VIEWER" ${persona === "READONLY_VIEWER" ? "selected" : ""}>AIEV-424 只读协看人</option>
            <option value="UNAUTHORIZED" ${persona === "UNAUTHORIZED" ? "selected" : ""}>无权第三人（404）</option>
          </select>
          ${!isUnauth && !(isReadOnly && !run.shareActive) ? `
            <button type="button" class="btn btn-secondary btn-sm" id="ss-sim-run-503">模拟 502/503 同步暂停</button>
            <button type="button" class="btn btn-secondary btn-sm" id="ss-sim-run-active">切回 RUNNING 活跃轮询</button>
          ` : ""}
        </div>
        ${!isUnauth && window.AI_EVAL_WAVE2_UX ? window.AI_EVAL_WAVE2_UX.renderWave2RunDemoControls(run) : ""}
      </details>
    `;

    if (isUnauth) {
      return `${headerToolbar}<div class="alert alert-danger" id="ss-run-404"><div><strong>404 NOT_FOUND：</strong>您无权访问该探索运行与受控证据摘要，页面零敏感数据泄露。</div></div>${demoDrawer}`;
    }
    if (persona === "READONLY_VIEWER" && !run.shareActive) {
      return `${headerToolbar}<div class="alert alert-danger" id="ss-run-403"><div><strong>403 PERMISSION_DENIED：</strong>该探索报告的站内只读协看分享已被创建人撤销，页面数据已清空。</div></div>${demoDrawer}`;
    }

    const doneCount = run.terminalStatus === "RUNNING" || run.terminalStatus === "CANCEL_REQUESTED"
      ? Math.max(1, Math.ceil(run.sampleTotal * 0.4))
      : run.records.length;
    const stages = ["已入队", "准备中", `调用被测对象 (${doneCount}/${run.sampleTotal})`, "脱敏落证", "评分中", "已完成"];
    const baseVisibleRecords = run.showAllRecords ? run.records : run.records.slice(0, 10);
    const visibleRecords = window.AI_EVAL_WAVE2_UX ? window.AI_EVAL_WAVE2_UX.filterRunRecords(run, baseVisibleRecords) : baseVisibleRecords;

    return `
      ${headerToolbar}
      ${window.AI_EVAL_WAVE2_UX ? window.AI_EVAL_WAVE2_UX.renderWave2RunTopBlocks(run, isReadOnly, host.getRole()) : ""}

      ${run.terminalStatus === "CANCEL_REQUESTED" ? `
        <div class="alert alert-warning" id="ss-run-cancel-202">
          <div><strong>202 CANCEL_REQUESTED（急停已受理 · 停止中）：</strong>正在安全中止并核清已落证条目 · 最后刷新 <span class="mono" id="ss-run-ts">${esc(run.lastRefreshAt)}</span></div>
        </div>
      ` : run.pollState === "SYNC_PAUSED" ? `
        <div class="alert alert-warning" id="ss-run-503-banner">
          <div><strong>状态同步暂停（502/503 平台读服务临时不可用，非运行终态）：</strong>已冻结最后刷新时间（<span class="mono" id="ss-run-ts">${esc(run.lastRefreshAt)}</span>），未误判失败。</div>
          <button type="button" class="btn btn-primary btn-sm" id="ss-btn-run-recover">立即重试同步</button>
        </div>
      ` : `
        <div class="alert ${run.pollState === "ACTIVE" ? "alert-info" : "alert-success"}">
          <div><strong>useControlledPolling：</strong>${run.pollState === "ACTIVE" ? "活跃自动轮询中" : `业务终态 ${esc(run.terminalStatus)}（已停刷）`} · 最后刷新 <strong class="mono" id="ss-run-ts">${esc(run.lastRefreshAt)}</strong></div>
          <div class="tools" style="margin:0;">
            ${!isReadOnly && run.terminalStatus === "RUNNING" ? `<button type="button" class="btn btn-danger-outline btn-sm" id="ss-btn-run-stop">立即急停</button>` : ""}
            ${!isReadOnly ? `<button type="button" class="btn btn-secondary btn-sm" id="ss-btn-run-toggle-share">${run.shareActive ? "撤销只读协看（验 403）" : "开启 AIEV-424 只读协看"}</button>` : ""}
            ${!isReadOnly ? `<button type="button" class="btn ${run.wave2 && run.wave2.execution_validity === "INVALID" ? "btn-secondary" : "btn-primary"} btn-sm" id="ss-btn-run-to-formal">转为正式评测配置</button>` : ""}
          </div>
        </div>
      `}

      <div class="card" style="margin-bottom:12px;">
        <div class="ss-stage-bar">
          ${stages.map((s, idx) => {
            let cls = "";
            if ((run.pollState === "SYNC_PAUSED" || run.terminalStatus === "CANCEL_REQUESTED") && idx === run.stageIndex) cls = "paused";
            else if (idx < run.stageIndex || (run.terminalStatus === "COMPLETED" && idx === 5)) cls = "done";
            else if (idx === run.stageIndex) cls = "active";
            return `<div class="ss-stage-node ${cls}"><span>阶段 ${idx + 1}</span><strong>${esc(s)}</strong></div>`;
          }).join("")}
        </div>
        <div class="grid-4" style="margin-bottom:0;">
          <div class="kpi-card"><div class="kpi-label">探索样本数</div><div class="kpi-value" id="ss-kpi-total">${run.sampleTotal} 条</div></div>
          <div class="kpi-card"><div class="kpi-label">连通成功回执</div><div class="kpi-value" id="ss-kpi-ratio">${doneCount} / ${run.sampleTotal}</div></div>
          <div class="kpi-card"><div class="kpi-label">检查方式</div><div class="kpi-value" style="font-size:14px;margin-top:6px;">${esc(run.checkMode)}</div></div>
          <div class="kpi-card"><div class="kpi-label">结果口径</div><div class="kpi-value" style="font-size:14px;margin-top:6px;">永久非正式</div></div>
        </div>
      </div>

      <div class="card" id="ss-result-table-card">
        <div class="card-header">
          <div>
            <h2 class="card-title">问答与脱敏回复正文直显台账（共 ${run.records.length} 条 · 点击行内展开不遮挡 AI 助手）</h2>
            <div class="muted">受控只读证据摘要投影：严禁返回盲评隐藏列与密封参考答案；单条详情支持主工作区行内展开，展开后可按需弹窗放大。</div>
          </div>
          ${run.records.length > 10 ? `<button type="button" class="btn btn-secondary btn-sm" id="ss-btn-toggle-rows">${run.showAllRecords ? "收起至前 10 条" : `展开全部 ${run.records.length} 条`}</button>` : ""}
        </div>
        ${window.AI_EVAL_WAVE2_UX ? window.AI_EVAL_WAVE2_UX.renderStateFilterBar(run) : ""}
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th class="col-nowrap">#</th><th>输入问句</th><th>被测对象脱敏回复正文</th><th>耗时 / 终态</th><th>操作</th></tr></thead>
            <tbody>
              ${visibleRecords.map((rec) => {
                const expanded = ss.expandedSampleSeq === rec.seq;
                const badgeCell = run.wave2 && window.AI_EVAL_WAVE2_UX
                  ? window.AI_EVAL_WAVE2_UX.renderRecordStateBadge(rec)
                  : `<span class="badge badge-success">${esc(rec.status)} · ${rec.httpStatus}</span>`;
                return `
                  <tr>
                    <td class="mono col-nowrap">${rec.seq}</td>
                    <td><strong>${esc(rec.prompt)}</strong></td>
                    <td>${esc(rec.reply)}</td>
                    <td class="col-nowrap">${badgeCell}<div class="muted mono">${(rec.latencyMs / 1000).toFixed(2)}s · attempt ${rec.attemptNo}/1</div></td>
                    <td class="col-actions col-nowrap">
                      <button type="button" class="btn btn-secondary btn-sm" data-ss-expand-seq="${rec.seq}">${expanded ? "收起证据 ▴" : "查看证据 ▾"}</button>
                    </td>
                  </tr>
                  ${expanded ? `
                    <tr class="ss-inline-detail-row" id="ss-inline-evidence-row">
                      <td colspan="5">
                        ${run.wave2 && window.AI_EVAL_WAVE2_UX
                          ? window.AI_EVAL_WAVE2_UX.renderFourTabEvidence(run, rec, ss.expandedSampleTab, isReadOnly)
                          : `<div class="ss-inline-detail-box">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                            <strong>样本 #${rec.seq} 受控证据摘要（主工作区行内展开 · 与右侧 AI 助手零冲突）</strong>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                              <div class="ss-tab-strip" style="margin:0;border:none;">
                                <button type="button" class="ss-tab-btn ${ss.expandedSampleTab === "text" ? "active" : ""}" data-ss-ev-tab="text">完整问答正文</button>
                                <button type="button" class="ss-tab-btn ${ss.expandedSampleTab === "score" ? "active" : ""}" data-ss-ev-tab="score">评分明细</button>
                                <button type="button" class="ss-tab-btn ${ss.expandedSampleTab === "tech" ? "active" : ""}" data-ss-ev-tab="tech">技术证据</button>
                              </div>
                              <button type="button" class="btn btn-secondary btn-sm" data-ss-modal-seq="${rec.seq}">↗ 弹窗放大</button>
                            </div>
                          </div>
                          ${ss.expandedSampleTab === "text" ? `
                            <div class="ss-reply-box" style="margin-top:0;"><strong>问句：</strong>${esc(rec.prompt)}\n<strong>脱敏回复：</strong>${esc(rec.reply)}</div>
                          ` : ss.expandedSampleTab === "score" ? `
                            <div class="ss-ref-list" style="margin-top:0;">
                              <div class="ss-ref-row"><span>评分摘要</span><strong>${esc(rec.scorerSummary)}</strong></div>
                              <div class="ss-ref-row"><span>口径约束</span><span class="ss-badge-explore">探索参考 · 禁泄盲评隐藏列与密封参考</span></div>
                            </div>
                          ` : `
                            <div class="ss-ref-list" style="margin-top:0;">
                              <div class="ss-ref-row"><span>HTTP / 零重试</span><span class="mono">HTTP ${rec.httpStatus} · attempt_no=${rec.attemptNo} / max_attempts=1</span></div>
                              <div class="ss-ref-row"><span>不可变接入版本</span><span class="mono">${esc(run.accessProfileVersion)}</span></div>
                              ${isReadOnly ? `
                                <div class="alert alert-warning" id="ss-ev-ro-hidden" style="margin:4px 0 0;"><div><strong>AIEV-424 只读协看脱敏保护：</strong>凭据句柄与摘要指纹已强制隐藏。</div></div>
                              ` : `
                                <div class="ss-ref-row" id="ss-ev-owner-cred"><span>凭据托管句柄（零明文）</span><span class="mono">${esc(run.credentialHandle)} · ${esc(run.credentialDigest)}</span></div>
                              `}
                            </div>
                          `}
                        </div>`}
                      </td>
                    </tr>
                  ` : ""}
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        ${demoDrawer}
      </div>
    `;
  }

  function bindExploreRunEvents(host) {
    const run = ss.exploreRuns.find((r) => r.flowId === ss.activeExploreRunId) || ss.exploreRuns[0];
    const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };

    on("ss-btn-back-eval", "click", () => { ss.activeExploreRunId = null; host.render(); });
    on("ss-run-demo-tools", "toggle", (e) => { ss.runDemoToolsOpen = e.target.open; });
    on("ss-run-persona", "change", (e) => { ss.exploreViewPersona = e.target.value; host.render(); });
    on("ss-btn-toggle-rows", "click", () => { run.showAllRecords = !run.showAllRecords; host.render(); });
    on("ss-btn-run-toggle-share", "click", () => {
      run.shareActive = !run.shareActive;
      host.toast(run.shareActive ? "已开启 AIEV-424 只读协看分享。" : "已撤销只读协看分享（协看视角立即返 403）。");
      host.render();
    });
    on("ss-btn-run-to-formal", "click", () => host.toast("转为正式配置仅复制草案不携带探索结论，须补齐正式对象证明、PUBLISHED 资产与双签冻结。"));
    on("ss-sim-run-503", "click", () => { run.pollState = "SYNC_PAUSED"; host.render(); });
    on("ss-sim-run-active", "click", () => {
      run.pollState = "ACTIVE";
      run.terminalStatus = "RUNNING";
      run.stageIndex = 2;
      run.lastRefreshAt = nowTimeStr();
      host.render();
      scheduleRunCompletion(run, host);
    });
    on("ss-btn-run-recover", "click", () => {
      run.pollState = run.terminalStatus === "RUNNING" ? "ACTIVE" : "TERMINAL";
      run.lastRefreshAt = nowTimeStr();
      host.render();
      if (run.pollState === "ACTIVE" && run.terminalStatus === "RUNNING") scheduleRunCompletion(run, host);
    });
    on("ss-btn-run-stop", "click", () => {
      if (run._timerId) { window.clearTimeout(run._timerId); run._timerId = null; }
      run.terminalStatus = "CANCEL_REQUESTED";
      run.pollState = "ACTIVE";
      run.lastRefreshAt = nowTimeStr();
      host.render();
      window.setTimeout(() => {
        if (run.terminalStatus === "CANCEL_REQUESTED") {
          run.terminalStatus = "CANCELLED";
          run.pollState = "TERMINAL";
          run.lastRefreshAt = nowTimeStr();
          if (ss.activeExploreRunId === run.flowId) host.render();
        }
      }, 420);
    });

    document.querySelectorAll("[data-ss-expand-seq]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const seq = Number(btn.getAttribute("data-ss-expand-seq"));
        ss.expandedSampleSeq = ss.expandedSampleSeq === seq ? null : seq;
        host.render();
      });
    });
    document.querySelectorAll("[data-ss-ev-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ss.expandedSampleTab = btn.getAttribute("data-ss-ev-tab");
        host.render();
      });
    });
    document.querySelectorAll("[data-ss-modal-seq]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const seq = Number(btn.getAttribute("data-ss-modal-seq"));
        const rec = run.records.find((x) => x.seq === seq);
        if (!rec) return;
        const isRO = ss.exploreViewPersona === "READONLY_VIEWER";
        host.openModal(`
          <div class="modal-header"><h3>样本 #${rec.seq} 受控证据摘要（居中弹窗 · 不遮挡 AI 助手）</h3><button type="button" class="icon-btn" id="m-close">✕</button></div>
          <div class="ss-reply-box"><strong>问句：</strong>${esc(rec.prompt)}\n<strong>脱敏回复：</strong>${esc(rec.reply)}</div>
          <div class="ss-ref-list">
            <div class="ss-ref-row"><span>评分摘要</span><strong>${esc(rec.scorerSummary)}</strong></div>
            <div class="ss-ref-row"><span>零重试 / 版本</span><span class="mono">HTTP ${rec.httpStatus} · attempt=${rec.attemptNo}/1 · ${esc(run.accessProfileVersion)}</span></div>
            ${isRO ? `<div class="alert alert-warning" style="margin:4px 0 0;"><div>AIEV-424 只读协看已隐藏凭据句柄与摘要指纹。</div></div>` : `<div class="ss-ref-row"><span>凭据句柄（零明文）</span><span class="mono">${esc(run.credentialHandle)} · ${esc(run.credentialDigest)}</span></div>`}
          </div>
          <div class="modal-footer"><button type="button" class="btn btn-primary" id="m-ok">关闭</button></div>
        `);
        document.getElementById("m-close").onclick = host.closeModal;
        document.getElementById("m-ok").onclick = host.closeModal;
      });
    });
    if (window.AI_EVAL_WAVE2_UX) window.AI_EVAL_WAVE2_UX.bindWave2RunEvents(run, host);
  }

  // ==================== 5. P15 Security Egress Strategy Sub-Tab (SECURITY_ADMIN / admin ONLY) ====================

  function renderAdminEgressTab(host) {
    const role = host.getRole();
    if (role.id !== "admin") {
      return `
        <div class="alert alert-danger" id="ss-ops-403">
          <div><strong>403 PERMISSION_DENIED：</strong>安全出口策略与一键补齐默认底座严格锁定平台管理员（SECURITY_ADMIN）专属权限，当前身份无权访问，已回退无敏视图。</div>
        </div>
      `;
    }
    return `
      <div class="alert alert-info" style="margin-bottom:12px;">
        <div><strong>反 SSRF 五铁律（AR-01 · 仅 adapter-gateway 出站且零直连 PG）：</strong>DNS 解析即钉死 IP · 禁 30x · 硬黑名单（127.*/169.254.*/0.*/::1/内部组件）· 明文 http 窄授权（禁 /）· 规则仅逻辑吊销禁 DELETE。</div>
      </div>
      <div class="card" style="margin-bottom:12px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">安全出口白名单策略（ops.egress_allowlist · SECURITY_ADMIN 专属）</h2>
            <div class="muted">新增或逻辑吊销实时联动「资产与对象 → 被测对象 → 快速接入（左配右测）」单 URL 只读校验。</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="ss-btn-add-wl">+ 新增白名单规则</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>规则号</th><th>协议 / 主机 / 端口 / 路径前缀</th><th>业务用途</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              ${ss.egressRules.map((r) => `
                <tr>
                  <td class="mono"><strong>#${esc(r.id)}</strong></td>
                  <td class="mono">${esc(r.protocol.toUpperCase())} ${esc(r.host)}:${esc(r.port)}${esc(r.pathPrefix)}</td>
                  <td>${esc(r.purpose)}</td>
                  <td><span class="badge ${r.status === "ACTIVE" ? "badge-success" : "badge-danger"}">${esc(r.status)}</span></td>
                  <td>${r.status === "ACTIVE" ? `<button type="button" class="btn btn-danger-outline btn-sm" data-ss-revoke-wl="${esc(r.id)}">逻辑吊销</button>` : `<span class="muted">禁物理删除</span>`}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">一键补齐默认底座（7 大类 / 9 项 SYSTEM_BUILTIN 内置资产稳定键 · 对齐 AIEV-433 §3.1）</h2>
            <div class="muted">随应用代码分发（禁入 Alembic 迁移，严守 INIT-04/06），幂等注入空项目与未归属个人槽位。</div>
          </div>
          <div class="tools" style="margin:0;">
            <select id="ss-prov-scope" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;">
              <option value="PRJ-EMPTY-01">新立项空项目（PRJ-EMPTY-01 · ${ss.baseplateReadyByScope["PRJ-EMPTY-01"] ? "已就绪" : "待补齐"}）</option>
              <option value="UNASSIGNED">未归属个人槽位（已就绪）</option>
            </select>
            <button type="button" class="btn ss-btn-explore btn-sm" id="ss-btn-prov-baseplate">一键补齐默认底座（幂等）</button>
          </div>
        </div>
        <div class="ss-ref-list" style="margin-top:0;">
          ${SYSTEM_BUILTIN_BASEPLATE.map((b) => `<div class="ss-ref-row"><span><strong>${esc(b.label)}</strong></span><span class="mono">${esc(b.value)} · ${esc(b.hash)}</span></div>`).join("")}
        </div>
        ${ss.baseplateLog.length ? `<div class="alert alert-success" style="margin-top:10px;margin-bottom:0;"><div>${esc(ss.baseplateLog[0])}</div></div>` : ""}
      </div>
    `;
  }

  function bindAdminEgressEvents(host) {
    const addBtn = document.getElementById("ss-btn-add-wl");
    if (addBtn) addBtn.onclick = () => openAddWhitelistModal(host);
    document.querySelectorAll("[data-ss-revoke-wl]").forEach((b) => {
      b.onclick = () => {
        const rule = ss.egressRules.find((x) => x.id === b.getAttribute("data-ss-revoke-wl"));
        if (rule) {
          rule.status = "REVOKED";
          host.toast(`已逻辑吊销规则 #${rule.id}（保留审计记录）。`);
          host.render();
        }
      };
    });
    const provBtn = document.getElementById("ss-btn-prov-baseplate");
    if (provBtn) {
      provBtn.onclick = () => {
        const scope = document.getElementById("ss-prov-scope").value;
        const wasReady = ss.baseplateReadyByScope[scope];
        ss.baseplateReadyByScope[scope] = true;
        const msg = wasReady
          ? `${nowTimeStr()}｜${scope} 幂等校验通过：7 大类 / 9 项 SYSTEM_BUILTIN 默认底座均已存在（新增 0，跳过 9）。`
          : `${nowTimeStr()}｜${scope} 已成功幂等注入全部 7 大类 / 9 项 SYSTEM_BUILTIN 默认底座（新增 9，跳过 0）。`;
        ss.baseplateLog.unshift(msg);
        host.toast(msg);
        host.render();
      };
    }
  }

  function openAddWhitelistModal(host) {
    host.openModal(`
      <div class="modal-header"><h3>新增安全出口白名单规则（SECURITY_ADMIN）</h3><button type="button" class="icon-btn" id="m-close">✕</button></div>
      <div id="ss-wl-err"></div>
      <div class="form-grid">
        <div class="form-field"><label for="ss-wl-proto">协议</label><select id="ss-wl-proto"><option value="https">https</option><option value="http">http（窄授权禁 /）</option></select></div>
        <div class="form-field"><label for="ss-wl-port">端口（1–65535，禁高危端口）*</label><input id="ss-wl-port" class="mono" value="8080" /></div>
      </div>
      <div class="form-grid">
        <div class="form-field"><label for="ss-wl-host">目标主机 / IP *</label><input id="ss-wl-host" class="mono" placeholder="如 10.0.10.26" /></div>
        <div class="form-field"><label for="ss-wl-prefix">路径前缀 *</label><input id="ss-wl-prefix" class="mono" value="/v1/" /></div>
      </div>
      <div class="form-field"><label for="ss-wl-purpose">业务用途说明 *</label><input id="ss-wl-purpose" placeholder="填写对接服务与用途（必填）" /></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" id="m-cancel">取消</button>
        <button type="button" class="btn btn-primary" id="ss-wl-save">签发并写入</button>
      </div>
    `);
    document.getElementById("m-close").onclick = host.closeModal;
    document.getElementById("m-cancel").onclick = host.closeModal;
    document.getElementById("ss-wl-save").onclick = () => {
      const err = (code, msg) => { document.getElementById("ss-wl-err").innerHTML = `<div class="alert alert-danger" style="margin-bottom:8px;"><div><strong>${esc(code)}：</strong>${esc(msg)}</div></div>`; };
      const protocol = document.getElementById("ss-wl-proto").value;
      const hostVal = document.getElementById("ss-wl-host").value.trim();
      const portStr = document.getElementById("ss-wl-port").value.trim();
      const prefix = document.getElementById("ss-wl-prefix").value.trim();
      const purpose = document.getElementById("ss-wl-purpose").value.trim();
      if (!hostVal || /\s/.test(hostVal)) return err("422 SCHEMA_INVALID", "目标主机 / IP 不能为空。");
      if (isHardBlockedHost(hostVal)) return err("403 EGRESS_BLOCKED", `主机 ${hostVal} 命中反 SSRF 不可覆盖硬黑名单。`);
      if (!/^\d+$/.test(portStr) || Number(portStr) < 1 || Number(portStr) > 65535) return err("422 SCHEMA_INVALID", "端口必须为 1–65535 正整数。");
      if (HIGH_RISK_PORTS.has(Number(portStr))) return err("403 EGRESS_BLOCKED", `端口 ${portStr} 属高危基础设施端口，禁止放行。`);
      if (!prefix.startsWith("/") || prefix.includes("..") || prefix.includes("?")) return err("422 SCHEMA_INVALID", "路径前缀非法。");
      if (protocol === "http" && prefix.length < 2) return err("422 SCHEMA_INVALID", "明文 http 禁止根路径 /。");
      if (!purpose) return err("422 SCHEMA_INVALID", "业务用途说明为必填项。");

      const id = `WL-${String(ss.egressRules.length + 1).padStart(2, "0")}`;
      ss.egressRules.unshift({ id, protocol, host: hostVal, port: portStr, pathPrefix: prefix, purpose, status: "ACTIVE", updatedAt: `2026-12-31 ${nowTimeStr().slice(0, 5)}` });
      host.closeModal();
      host.toast(`已签发白名单规则 #${id}，已实时联动 P02 校验。`);
      host.render();
    };
  }

  function openReverifyForTarget(target) {
    if (!target) return;
    ss.objectQuickConnectOpen = true;
    ss.connect.name = target.objectName || ss.connect.name;
    ss.connect.version = target.version || ss.connect.version;
    if (target.routeValid === true && target.expectedEndpointUrl) {
      ss.connect.templateId = target.expectedTemplateId || (target.pattern === "async_job" ? "external_http_runner" : "generic_http_sse");
      const tpl = PROTOCOL_TEMPLATES[ss.connect.templateId];
      if (tpl) {
        ss.connect.method = tpl.method;
        ss.connect.format = tpl.format;
        ss.connect.slot = tpl.slot;
        ss.connect.jsonPath = tpl.jsonPath;
        ss.connect.authScheme = tpl.authScheme;
        ss.connect.headerName = tpl.headerName;
      }
      ss.connect.endpointUrl = target.expectedEndpointUrl;
    } else {
      ss.connect.templateId = target.pattern === "async_job" ? "external_http_runner" : "generic_http_sse";
      ss.connect.endpointUrl = "";
    }
    ss.probe.status = "IDLE";
    ss.probe.probedScopeHash = "";
    ss.probe.replyText = "";
    ss.probe.errorCode = "";
  }

  window.AI_EVAL_SELF_SERVICE = {
    reset() {
      if (window.AI_EVAL_WAVE2_UX) window.AI_EVAL_WAVE2_UX.reset();
      ss = createModuleState();
    },
    isQuickConnectOpen() { return ss.objectQuickConnectOpen; },
    setQuickConnectOpen(v, tier) { ss.objectQuickConnectOpen = Boolean(v); if (tier) ss.connect.tier = tier; },
    openReverifyForTarget,
    getExploreRuns() { return ss.exploreRuns; },
    getActiveExploreRunId() { return ss.activeExploreRunId; },
    setActiveExploreRunId(id) { ss.activeExploreRunId = id || null; if (id) ss.expandedSampleSeq = 1; },
    setOpsForbiddenNotice(msg) { ss.opsForbiddenNotice = msg || ""; },
    getOpsForbiddenNotice() { return ss.opsForbiddenNotice; },
    renderQuickConnectWorkbench,
    bindQuickConnectEvents,
    openQuickDatasetModal,
    renderPlanSourcesPicker,
    bindPlanSourcesEvents,
    openTwoStepExploreModal,
    renderExploreRunResultPage,
    bindExploreRunEvents,
    renderAdminEgressTab,
    bindAdminEgressEvents
  };
})();
