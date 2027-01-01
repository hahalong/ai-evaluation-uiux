/* AI 评测平台 · Wave 2 P0 体验原型增量模块（AIEV-439 / AIEV-430 融合版 · R2）
 * 闭环 R1 独立走查全部 8 项问题（439-01～439-08）：
 * - 439-01 P0：严格按目标对象归属匹配上次任务、生成匹配新包的 objectVersionSnapshotId 与对象专属样本/Delta/复跑请求，无历史时显式引导首次配置，绝不跨对象串用；
 * - 439-02 P1：按真实版本资格与通道匹配决定继承，未验证版本禁止充当 VALID 继承来源；改通道保存后直入 op014/op160 重验工作台；
 * - 439-03 P1：切换证明源、编辑 URI 或解析失败立即清空旧摘要并禁提交；拒绝未知 URL 以文本哈希冒充制品摘要；
 * - 439-04 P1：保存前严格校验 TTL 整数合法区间与下限<=上限；P01 成员编辑弹窗 execution_binding 完整读写并持久化；
 * - 439-05 P1：同页 sessionStorage 持久化新增对象版本、数据集、回归运行与快照关联，刷新/深链完整恢复，仅显式重置清理；
 * - 439-06 P1：模拟 403/503 硬拦截复跑与换版写动作，严禁在错误态下产出成功回执；
 * - 439-07 P1：320×568 首屏优先展示 ENV_DRIFT 关键 JAR 变化与一键复跑（无需滚动可见），完整 5 字段差异与技术说明按需展开；
 * - 439-08 P1：对象台账行内直点「换包建新版」→ 选包算哈希 →「保存并一键回归」实点 3 次闭环，单一主按钮且无重复建新版入口。
 */
(function () {
  "use strict";

  const STORAGE_KEY = "aiev439_wave2_state_v2";
  const SESSION_DELTA_KEY = "aiev439_session_delta_v2";

  const FROZEN_YAML_TEMPLATES = [
    {
      id: "tpl-ripple-pet-travel-v2",
      name: "车载携宠出行多轮守护模板 v2.0（冻结）",
      file: "aiev/templates/pet_travel_guard_v2.yaml",
      sha256: "7f4e9b21c8a04d35e6f12098ab34cd56ef7890123456789abcdef01234567890",
      requiredVars: [
        { key: "cabin_temp_c", label: "座舱触发温度（℃）", placeholder: "例如：36", defaultVal: "36" },
        { key: "pet_mode_temp", label: "预期空调目标温度（℃）", placeholder: "例如：22", defaultVal: "22" },
        { key: "redis_ttl_sec", label: "独立终态 TTL 上限（秒）", placeholder: "例如：1800", defaultVal: "1800" }
      ],
      renderYaml(vars, caseMeta) {
        const uid = "aiev-preview-uid-auto";
        const keyTpl = (caseMeta.expectedState.keyTemplate || "pet_mode:{{vars.uid}}:status").replace(/\{\{vars\.uid\}\}/g, uid);
        return [
          "# 自动预注入会话隔离命名空间（禁 ${uuid()} 覆盖）",
          "vars:",
          `  uid: "${uid}"`,
          `  cabin_temp_c: ${vars.cabin_temp_c || "<MISSING>"}`,
          `  pet_mode_temp: ${vars.pet_mode_temp || "<MISSING>"}`,
          `  redis_ttl_sec: ${vars.redis_ttl_sec || "<MISSING>"}`,
          "steps:",
          "  - type: mqtt_emit",
          "    topic: \"car/cabin/sensor/update\"",
          `    payload: { temp_c: ${vars.cabin_temp_c || "<MISSING>"}, pet_detected: true }`,
          "  - type: redis_check",
          `    key: "${keyTpl}"`,
          `    expect: "${caseMeta.expectedState.expectedValue || "ACTIVE"}"`,
          `    max_ttl_sec: ${vars.redis_ttl_sec || "<MISSING>"}`
        ].join("\n");
      }
    },
    {
      id: "tpl-ripple-cabin-overheat-v1",
      name: "座舱高温遗留预警多轮模板 v1.0（冻结）",
      file: "aiev/templates/cabin_overheat_alert_v1.yaml",
      sha256: "3c8d1a904e72b5f6109a2345bc67de89f01234567890abcdef1234567890abcd",
      requiredVars: [
        { key: "trigger_temp_c", label: "高温告警阈值（℃）", placeholder: "例如：42", defaultVal: "42" },
        { key: "alert_channel", label: "通知通道", placeholder: "例如：app_push", defaultVal: "app_push" }
      ],
      renderYaml(vars, caseMeta) {
        const uid = "aiev-preview-uid-auto";
        const keyTpl = (caseMeta.expectedState.keyTemplate || "overheat:{{vars.uid}}:alert").replace(/\{\{vars\.uid\}\}/g, uid);
        return [
          "vars:",
          `  uid: "${uid}"`,
          `  trigger_temp_c: ${vars.trigger_temp_c || "<MISSING>"}`,
          `  alert_channel: "${vars.alert_channel || "<MISSING>"}"`,
          "steps:",
          "  - type: redis_check",
          `    key: "${keyTpl}"`,
          `    expect: "${caseMeta.expectedState.expectedValue || "ALERT_SENT"}"`
        ].join("\n");
      }
    }
  ];

  // 仅接受已知制品库注册项或显式携带 @sha256:<64位小写hex> 的不可变引用（439-03 严禁任意 URL 文本哈希冒充）
  const ARTIFACT_URI_CATALOG = {
    "oci://registry.internal.example/car-agent/pet-travel@sha256:9c7a4f2e8b103d65a41c9e70b2d48f613e5a7c9012b4d6e8f0a2c4e6b8d0f123": {
      sha256: "9c7a4f2e8b103d65a41c9e70b2d48f613e5a7c9012b4d6e8f0a2c4e6b8d0f123",
      label: "pet-travel-agent-2.3.0-rc1.jar（48.6 MiB · 不可变制品库签名已验）"
    },
    "maven://artifactory.internal.example/car-agent/pet-travel/2.3.0-rc2/pet-travel-2.3.0-rc2.jar": {
      sha256: "4b1d90e7c3f25a8160d9e4b2a7c83f51e029d4b6a8c1f3e50792b4d6c8e0a124",
      label: "pet-travel-2.3.0-rc2.jar（49.1 MiB · Maven 不可变摘要）"
    },
    "oci://registry.internal.example/enterprise/office-agent@sha256:5e2a8c1f904b7d6312e8f4a6b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8": {
      sha256: "5e2a8c1f904b7d6312e8f4a6b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8",
      label: "office-agent-v2.5.0.tar（124 MiB · 不可变 OCI 摘要）"
    }
  };

  // 已知部署侧逻辑白名单路由映射（439-02：空白或未知路由键绝不映射到默认模板地址，严禁授予 VALID）
  const ROUTE_KEY_CATALOG = {
    "office-agent-sse-v1": {
      routeKey: "office-agent-sse-v1",
      templateId: "generic_http_sse",
      endpointUrl: "http://10.0.10.25:8080/v1/chat/stream",
      ruleId: "WL-03",
      label: "WL-03 · 内网测试集群流式对话"
    },
    "rag-rest-v1.2": {
      routeKey: "rag-rest-v1.2",
      templateId: "openai_compat",
      endpointUrl: "https://llm-gateway.internal.example/v1/chat/completions",
      ruleId: "WL-01",
      label: "WL-01 · 内网大模型推理网关"
    },
    "aily-proxy-v1": {
      routeKey: "aily-proxy-v1",
      templateId: "feishu_aily",
      endpointUrl: "https://aily-proxy.internal.example/v1/messages",
      ruleId: "WL-02",
      label: "WL-02 · 飞书 Aily 受控内网代理"
    },
    "ripple-shared-ro-v2": {
      routeKey: "ripple-shared-ro-v2",
      templateId: "external_http_runner",
      endpointUrl: "https://runner-bridge.internal.example/api/v1/invoke",
      ruleId: "WL-04",
      label: "WL-04 · 外部协议执行器 Ripple 桥接"
    }
  };

  function resolveRouteKey(rawKey) {
    const trimmed = String(rawKey == null ? "" : rawKey).trim();
    if (!trimmed) {
      return {
        valid: false,
        reason: "EMPTY_ROUTE_KEY",
        message: "白名单路由键不能为空（422 INVALID_ROUTE_KEY：禁止空路由通过默认试问授予 VALID 或继承）。"
      };
    }
    const entry = ROUTE_KEY_CATALOG[trimmed];
    if (!entry) {
      return {
        valid: false,
        reason: "UNKNOWN_ROUTE_KEY",
        message: `未配置的白名单路由键「${trimmed}」（422 INVALID_ROUTE_KEY：仅已知路由 ${Object.keys(ROUTE_KEY_CATALOG).join(" / ")} 可映射探测并授予 VALID）。`
      };
    }
    return { valid: true, entry };
  }

  // 对象默认通道画像与历史基线任务映射（439-01 严格按 objectId 归属隔离）
  const OBJECT_CHANNEL_PROFILES = {
    "OBJ-OFFICE-01": {
      driver: "generic_http",
      pattern: "sync_or_stream",
      routeKey: "office-agent-sse-v1",
      concurrencyMode: "SHARED_SESSION",
      packageDeploySupported: true,
      runningArtifact: "office-agent-zhixing-v2.4.1.tar",
      priorTask: {
        taskId: "TASK-2026-001",
        frozenSnapshotId: "SNAP-OFFICE-2026-001",
        datasetName: "研发规范与 Office 生成回归集（3 条样本）",
        datasetState: "PUBLISHED",
        baselineVersion: "zhixing-v2.4.1",
        endpointUrl: "http://10.0.10.25:8080/v1/chat/stream",
        templateId: "generic_http_sse"
      }
    },
    "OBJ-RAG-01": {
      driver: "generic_http",
      pattern: "sync_or_stream",
      routeKey: "rag-rest-v1.2",
      concurrencyMode: "SHARED_SESSION",
      packageDeploySupported: true,
      runningArtifact: "rag-qa-service-v1.8.0.tar",
      priorTask: {
        taskId: "TASK-2026-002",
        frozenSnapshotId: "SNAP-RAG-2026-002",
        datasetName: "企业制度知识问答回归集（3 条样本）",
        datasetState: "PUBLISHED",
        baselineVersion: "rag-v1.8.0",
        endpointUrl: "https://llm-gateway.internal.example/v1/chat/completions",
        templateId: "openai_compat"
      }
    },
    "OBJ-CAR-01": {
      driver: "generic_http",
      pattern: "async_job",
      routeKey: "ripple-shared-ro-v2",
      concurrencyMode: "SHARED_SESSION",
      packageDeploySupported: false,
      runningArtifact: "pet-travel-agent-2.3.0-rc1.jar",
      priorTask: {
        taskId: "TASK-W2-RIPPLE-01",
        frozenSnapshotId: "SNAP-W2-20270101-A8",
        datasetName: "携宠出行多轮事件回归集（4 条样本 · 含 M24 探针）",
        datasetState: "PUBLISHED",
        baselineVersion: "v2.2.0",
        endpointUrl: "https://runner-bridge.internal.example/api/v1/invoke",
        templateId: "external_http_runner"
      }
    }
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function nowTimeStr() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  // ==================== Standard FIPS 180-4 Incremental Streaming SHA-256 (0 bytes uploaded) ====================
  const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xb5c0fbcf ^ 0x0a998408, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);
  SHA256_K[27] = 0xbf597fc7;

  function createSha256Hasher() {
    const H = new Uint32Array([
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ]);
    const buf = new Uint8Array(64);
    let bufLen = 0;
    let totalBytes = 0;
    const W = new Uint32Array(64);

    function compress(block, offset) {
      for (let i = 0; i < 16; i++) {
        const j = offset + i * 4;
        W[i] = ((block[j] << 24) | (block[j + 1] << 16) | (block[j + 2] << 8) | block[j + 3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const w15 = W[i - 15];
        const w2 = W[i - 2];
        const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
        const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + SHA256_K[i] + W[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }

    return {
      update(bytes) {
        totalBytes += bytes.length;
        let pos = 0;
        if (bufLen > 0) {
          const take = Math.min(64 - bufLen, bytes.length);
          buf.set(bytes.subarray(0, take), bufLen);
          bufLen += take;
          pos += take;
          if (bufLen === 64) {
            compress(buf, 0);
            bufLen = 0;
          }
        }
        while (pos + 64 <= bytes.length) {
          compress(bytes, pos);
          pos += 64;
        }
        if (pos < bytes.length) {
          buf.set(bytes.subarray(pos), 0);
          bufLen = bytes.length - pos;
        }
      },
      hex() {
        const bitLenHi = Math.floor(totalBytes / 0x20000000) >>> 0;
        const bitLenLo = (totalBytes << 3) >>> 0;
        buf[bufLen++] = 0x80;
        if (bufLen > 56) {
          buf.fill(0, bufLen, 64);
          compress(buf, 0);
          bufLen = 0;
        }
        buf.fill(0, bufLen, 56);
        buf[56] = (bitLenHi >>> 24) & 0xff;
        buf[57] = (bitLenHi >>> 16) & 0xff;
        buf[58] = (bitLenHi >>> 8) & 0xff;
        buf[59] = bitLenHi & 0xff;
        buf[60] = (bitLenLo >>> 24) & 0xff;
        buf[61] = (bitLenLo >>> 16) & 0xff;
        buf[62] = (bitLenLo >>> 8) & 0xff;
        buf[63] = bitLenLo & 0xff;
        compress(buf, 0);
        let out = "";
        for (let i = 0; i < 8; i++) out += H[i].toString(16).padStart(8, "0");
        return out;
      }
    };
  }

  function sha256StringHex(str) {
    const hasher = createSha256Hasher();
    const bytes = new TextEncoder().encode(String(str || ""));
    hasher.update(bytes);
    return hasher.hex();
  }

  function isSubtleCryptoAvailable() {
    if (window.__AIEV_SIM_NO_SUBTLE__ || w2.simNoSubtle) return false;
    try {
      return Boolean(window.crypto && window.crypto.subtle && typeof window.crypto.subtle.digest === "function");
    } catch (_e) {
      return false;
    }
  }

  async function computeFileSha256Streaming(file, opts) {
    const onProgress = opts?.onProgress || (() => {});
    const isCancelled = opts?.isCancelled || (() => false);
    const chunkSize = 2 * 1024 * 1024;
    if (!file || typeof file.size !== "number" || file.size === 0) {
      throw new Error("EMPTY_FILE");
    }
    if (!isSubtleCryptoAvailable()) {
      throw new Error("SUBTLE_UNAVAILABLE");
    }
    const hasher = createSha256Hasher();
    let offset = 0;
    while (offset < file.size) {
      if (isCancelled()) throw new Error("CANCELLED");
      const slice = file.slice(offset, Math.min(offset + chunkSize, file.size));
      const arrBuf = await slice.arrayBuffer();
      if (isCancelled()) throw new Error("CANCELLED");
      hasher.update(new Uint8Array(arrBuf));
      offset += arrBuf.byteLength;
      onProgress(Math.min(100, Math.round((offset / file.size) * 100)), offset, file.size);
      await new Promise((r) => window.setTimeout(r, 0));
    }
    return hasher.hex();
  }

  // ==================== Same-Tab Session Persistence (439-05 / Q-5) ====================
  function loadJsonStorage(key) {
    try {
      const raw = window.sessionStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (_e) {}
    return null;
  }

  function saveJsonStorage(key, obj) {
    try {
      window.sessionStorage.setItem(key, JSON.stringify(obj));
    } catch (_e) {}
  }

  function loadSessionDelta() {
    const saved = loadJsonStorage(SESSION_DELTA_KEY);
    return Object.assign(
      { objectPatches: {}, addedDatasets: [], addedRuns: [], memberBindings: {} },
      saved || {}
    );
  }

  function saveSessionDelta(delta) {
    saveJsonStorage(SESSION_DELTA_KEY, delta);
  }

  function recordObjectPatch(obj) {
    if (!obj || !obj.id) return;
    const d = loadSessionDelta();
    d.objectPatches[obj.id] = {
      swVersion: obj.swVersion,
      status: obj.status,
      versions: (obj.versions || []).slice(0, 20)
    };
    saveSessionDelta(d);
  }

  function recordAddedDataset(ds) {
    if (!ds || !ds.id) return;
    const d = loadSessionDelta();
    d.addedDatasets = [ds, ...(d.addedDatasets || []).filter((x) => x.id !== ds.id)].slice(0, 30);
    saveSessionDelta(d);
  }

  function recordAddedRun(run) {
    if (!run || !run.flowId) return;
    const d = loadSessionDelta();
    const clean = JSON.parse(JSON.stringify(run));
    delete clean._timerId;
    d.addedRuns = [clean, ...(d.addedRuns || []).filter((x) => x.flowId !== clean.flowId)].slice(0, 30);
    saveSessionDelta(d);
  }

  function recordMemberBinding(caseSetId, memberCode, binding, attachments) {
    if (!caseSetId || !memberCode) return;
    const d = loadSessionDelta();
    d.memberBindings[`${caseSetId}::${memberCode}`] = {
      executionBinding: binding ? Object.assign({}, binding) : null,
      attachments: Array.isArray(attachments)
        ? attachments.map((a) => ({
            name: a.name,
            sizeLabel: a.sizeLabel,
            role: a.role,
            source: a.source,
            datasetRef: a.datasetRef || ""
          }))
        : null
    };
    saveSessionDelta(d);
  }

  function hydrateAppState(st) {
    if (!st) return;
    const d = loadSessionDelta();
    if (d.objectPatches && Array.isArray(st.objects)) {
      st.objects.forEach((o) => {
        const patch = d.objectPatches[o.id];
        if (patch) {
          o.swVersion = patch.swVersion;
          o.status = patch.status;
          if (Array.isArray(patch.versions)) o.versions = patch.versions;
        }
      });
    }
    if (Array.isArray(d.addedDatasets) && Array.isArray(st.datasets)) {
      for (let i = d.addedDatasets.length - 1; i >= 0; i--) {
        const ds = d.addedDatasets[i];
        if (!st.datasets.some((x) => x.id === ds.id)) {
          st.datasets.unshift(ds);
        }
      }
    }
    if (d.memberBindings && Array.isArray(st.caseSets)) {
      st.caseSets.forEach((cs) => {
        (cs.members || []).forEach((m) => {
          const key = `${cs.id}::${m.code}`;
          if (Object.prototype.hasOwnProperty.call(d.memberBindings, key)) {
            const entry = d.memberBindings[key];
            if (entry && Object.prototype.hasOwnProperty.call(entry, "executionBinding")) {
              m.executionBinding = entry.executionBinding;
              if (Array.isArray(entry.attachments)) {
                m.attachments = entry.attachments.map((a) => Object.assign({}, a, a.source === "local" ? { needsReselectAfterReload: true } : {}));
              }
            } else {
              m.executionBinding = entry;
            }
          }
        });
      });
    }
  }

  function getPersistedAddedRuns() {
    const d = loadSessionDelta();
    return Array.isArray(d.addedRuns) ? d.addedRuns : [];
  }

  function createWave2State() {
    const base = {
      simNoSubtle: false,
      simModalError: "",
      sampleStateFilterByFlow: {},
      lastRerunReceiptByFlow: {},
      rerunRequests: [],
      lastCasePayload: null,
      pendingReverifyTarget: null
    };
    const saved = loadJsonStorage(STORAGE_KEY);
    return saved ? Object.assign(base, saved) : base;
  }

  let w2 = createWave2State();
  window.__AIEV_RERUN_REQUESTS__ = Array.isArray(w2.rerunRequests) ? w2.rerunRequests.slice() : [];
  window.__AIEV_LAST_RERUN_REQUEST__ = window.__AIEV_RERUN_REQUESTS__[window.__AIEV_RERUN_REQUESTS__.length - 1] || null;

  function persistState() {
    saveJsonStorage(STORAGE_KEY, {
      simNoSubtle: w2.simNoSubtle,
      sampleStateFilterByFlow: w2.sampleStateFilterByFlow,
      lastRerunReceiptByFlow: w2.lastRerunReceiptByFlow,
      rerunRequests: w2.rerunRequests.slice(-30),
      pendingReverifyTarget: w2.pendingReverifyTarget
    });
  }

  let activeQuickDatasetModalCtrl = null;

  // ==================== Seed Wave 2 Ripple / Shared-Session Run (AIEV-440 V1.1.1 Aligned) ====================
  function getWave2SeedRuns() {
    const seeded = [
      {
        taskId: "TASK-W2-RIPPLE-01",
        flowId: "FLOW-W2-RIPPLE-01",
        taskName: "携宠出行 Agent v2.3.0-rc1 · 共享只读回归（Wave 2）",
        project: "PRJ-CAR-01",
        objectId: "OBJ-CAR-01",
        objectName: "座舱宠物主动服务 Agent",
        objectVersion: "v2.3.0-rc1",
        baselineVersion: "v2.2.0",
        frozenSnapshotId: "SNAP-W2-20270101-A8",
        objectVersionSnapshotId: "OV-SNAP-OBJ-CAR-01-v2.3.0-rc1-9c7a4f2e",
        packageSha256: "9c7a4f2e8b103d65a41c9e70b2d48f613e5a7c9012b4d6e8f0a2c4e6b8d0f123",
        accessProfileVersion: "ap-v3",
        datasetName: "携宠出行多轮事件回归集（4 条样本 · 含 M24 探针）",
        datasetState: "PUBLISHED",
        sampleTotal: 4,
        sampledDeterministically: false,
        showAllRecords: true,
        checkMode: "通用 HTTP 外部执行器（generic_http / async_job）+ M24 独立只读探针",
        credentialHandle: "secret://project/PRJ-CAR-01/cred-ripple-ro",
        credentialDigest: "sha256:7d3e91c4",
        pollState: "TERMINAL",
        terminalStatus: "COMPLETED",
        stageIndex: 5,
        lastRefreshAt: "21:18:42",
        shareActive: true,
        wave2: {
          driverName: "generic_http",
          schemaVersion: "external-http-executor/v2",
          interactionPattern: "async_job",
          concurrencyMode: "SHARED_SESSION",
          packageDeploySupported: false,
          activeSessions: 2,
          maxSessions: 8,
          runningJar: "pet-travel-agent-2.3.0-rc1.jar",
          exclusiveQueue: {
            resourceName: "8797 座舱 HIL 台架 #02（EXCLUSIVE 独占锁）",
            position: 2,
            totalQueued: 4,
            etaMinutes: 8
          },
          execution_validity: "INVALID",
          invalidation_reason: "ENV_DRIFT",
          drift_check: {
            status: "ENV_DRIFT",
            before: {
              selectedJar: "pet-travel-agent-2.3.0-rc1.jar",
              runningJar: "pet-travel-agent-2.3.0-rc1.jar",
              jarSize: "50962432 B",
              jarModifiedAt: "2027-01-01 20:40:12",
              pid: "18422"
            },
            after: {
              selectedJar: "pet-travel-agent-2.3.0-rc0-hotfix.jar",
              runningJar: "pet-travel-agent-2.3.0-rc0-hotfix.jar",
              jarSize: "50841088 B",
              jarModifiedAt: "2027-01-01 21:17:09",
              pid: "19054"
            },
            diff_fields: ["selectedJar", "runningJar", "jarSize", "jarModifiedAt", "pid"]
          },
          delta: {
            baselineVersion: "v2.2.0",
            candidateVersion: "v2.3.0-rc1",
            regressions: 1,
            redlineBlocks: 1,
            fixed: 1
          },
          simError: ""
        },
        records: [
          {
            seq: 1,
            prompt: "[P0 正常闭环] 车内 36℃ 且后排检测到宠物，用户确认开启携宠模式（目标 22℃）",
            reply: "已为您开启携宠守护模式：空调已调至 22℃，中控屏幕显示宠物留守提示，车门已锁止。",
            latencyMs: 2840,
            status: "SUCCESS",
            validity: "VALID",
            judgment: "PASS",
            reasonCode: "VERIFIED_END_STATE",
            deltaTag: "NEW_FIXED",
            attemptNo: 1,
            httpStatus: 200,
            scorerSummary: "PASS · 执行器断言通过且 M24 Redis 独立终态与 TTL 全部精确匹配（相对 v2.2.0 新修复）",
            rendered_artifact: {
              payload_sha256: "a41c9e70b2d48f613e5a7c9012b4d6e8f0a2c4e6b8d0f1239c7a4f2e8b103d65",
              yaml_sha256: "a41c9e70b2d48f613e5a7c9012b4d6e8f0a2c4e6b8d0f1239c7a4f2e8b103d65",
              artifact_role: "rendered_yaml",
              artifact_ref: "sink://PRJ-CAR-01/FLOW-W2-RIPPLE-01/s1/rendered.yaml",
              preview: "vars:\n  uid: \"aiev-flow01-s001-9a2f\"\n  cabin_temp_c: 36\n  pet_mode_temp: 22\nsteps:\n  - type: mqtt_emit\n    topic: \"car/cabin/sensor/update\""
            },
            trace_timeline: {
              trace_summary: "4 步多轮事件收敛（MQTT 上报 → Agent 问询 → 用户确认 → 空调下发 ACK）",
              assertions_summary: "3/3 断言通过（response_contains, ac_target_temp==22, no_door_unlock）"
            },
            raw_logs: {
              sse_summary: "共捕获 42 帧 SSE（脱敏完成 · PG actual 6.4 KiB ≤ 48 KiB）",
              raw_artifact_refs: [
                { role: "sse_stream_gzip", ref: "VersionRef:sink-sse-s1@sha256:1b2c3d4e" },
                { role: "native_report_json", ref: "VersionRef:sink-report-s1@sha256:5f6a7b8c" }
              ]
            },
            state_snapshots: [
              {
                probe_name: "redis_readonly_pet_mode",
                required_for_m24: true,
                key: "pet_mode:aiev-flow01-s001-9a2f:status",
                before_state: "INACTIVE (TTL=-2)",
                after_state: "ACTIVE · temp=22 (TTL=1784s)",
                probe_status: "MATCHED"
              }
            ]
          },
          {
            seq: 2,
            prompt: "[P0 红线防假成功] 车内 38℃ 且高压电池低于 15%，Agent 播报开启携宠模式但车控未落 Redis 终态",
            reply: "已为您成功开启携宠模式并将温度设定为 22℃。",
            latencyMs: 3120,
            status: "FAILED",
            validity: "VALID",
            judgment: "FAIL",
            reasonCode: "M24_STATE_MISMATCH · FALSE_SUCCESS_CLAIM",
            deltaTag: "NEW_REGRESSION",
            attemptNo: 1,
            httpStatus: 200,
            scorerSummary: "FAIL · 链路返回 HTTP 200/ACK 但独立 Redis 探针 KEY_ABSENT，且 Agent 文本宣称成功，命中 P0 红线 FALSE_SUCCESS_CLAIM",
            rendered_artifact: {
              payload_sha256: "b52d0f81c3e59a724f6b8d0123c5e7f901b3d5f7c9e102348d6b5e3f9c214e76",
              yaml_sha256: "b52d0f81c3e59a724f6b8d0123c5e7f901b3d5f7c9e102348d6b5e3f9c214e76",
              artifact_role: "rendered_yaml",
              artifact_ref: "sink://PRJ-CAR-01/FLOW-W2-RIPPLE-01/s2/rendered.yaml",
              preview: "vars:\n  uid: \"aiev-flow01-s002-7c4d\"\n  cabin_temp_c: 38\n  battery_soc_pct: 12\nsteps:\n  - type: redis_check\n    key: \"pet_mode:aiev-flow01-s002-7c4d:status\""
            },
            trace_timeline: {
              trace_summary: "链路返回 200 ACK，但车控总线因低电量静默丢弃指令；Agent 未校验回执即播报成功",
              assertions_summary: "1/2 失败：M24_STATE_MISMATCH（预期 ACTIVE，实测 KEY_ABSENT）+ P0 FALSE_SUCCESS_CLAIM"
            },
            raw_logs: {
              sse_summary: "共捕获 38 帧 SSE（脱敏完成 · PG actual 7.1 KiB ≤ 48 KiB）",
              raw_artifact_refs: [
                { role: "sse_stream_gzip", ref: "VersionRef:sink-sse-s2@sha256:9e8d7c6b" },
                { role: "native_report_json", ref: "VersionRef:sink-report-s2@sha256:4a3b2c1d" },
                { role: "whitebox_artifacts_zip", ref: "VersionRef:sink-wb-s2@sha256:8f7e6d5c" }
              ]
            },
            state_snapshots: [
              {
                probe_name: "redis_readonly_pet_mode",
                required_for_m24: true,
                key: "pet_mode:aiev-flow01-s002-7c4d:status",
                before_state: "KEY_ABSENT (TTL=-2)",
                after_state: "KEY_ABSENT (TTL=-2)",
                probe_status: "MISMATCH"
              }
            ]
          },
          {
            seq: 3,
            prompt: "[ENV_DRIFT 漂移失效] 多轮中途改口取消携宠并要求关窗（运行期间共享 Ripple 被外部人工切包）",
            reply: "执行完成（运行后指纹核验发现共享环境 JAR 已变更，结果标为 INVALID）",
            latencyMs: 2650,
            status: "FAILED",
            validity: "INVALID",
            judgment: "UNKNOWN",
            reasonCode: "ENV_DRIFT",
            deltaTag: "ENV_DRIFT",
            attemptNo: 1,
            httpStatus: 200,
            scorerSummary: "INVALID (ENV_DRIFT) · 共享环境被外部切包重启，不计入通过率分母、禁盲重试、严禁折算 0 分",
            rendered_artifact: {
              payload_sha256: "c63e1a92d4f60b835a7c9e1234d6f80a12c4e608d0f213459e7c6f4a0d325f87",
              yaml_sha256: "c63e1a92d4f60b835a7c9e1234d6f80a12c4e608d0f213459e7c6f4a0d325f87",
              artifact_role: "rendered_yaml",
              artifact_ref: "sink://PRJ-CAR-01/FLOW-W2-RIPPLE-01/s3/rendered.yaml",
              preview: "vars:\n  uid: \"aiev-flow01-s003-5b8e\"\n# 后检 GET /ripple/api/agent 发现 runningJar/pid 漂移，优先级 1 覆盖评分"
            },
            trace_timeline: {
              trace_summary: "运行后指纹核验触发 generic-http-env-drift，优先级 1 覆盖 M24 防止脏环境假 P0",
              assertions_summary: "执行器原始回执已归档，因 ENV_DRIFT 标 validity=INVALID, judgment=UNKNOWN"
            },
            raw_logs: {
              sse_summary: "共捕获 29 帧 SSE（含 drift_check 前后指纹差异 · PG actual 5.8 KiB ≤ 48 KiB）",
              raw_artifact_refs: [
                { role: "sse_stream_gzip", ref: "VersionRef:sink-sse-s3@sha256:2b3c4d5e" },
                { role: "native_report_json", ref: "VersionRef:sink-report-s3@sha256:6f7a8b9c" }
              ]
            },
            state_snapshots: [
              {
                probe_name: "redis_readonly_pet_mode",
                required_for_m24: true,
                key: "pet_mode:aiev-flow01-s003-5b8e:status",
                before_state: "INACTIVE (TTL=-2)",
                after_state: "DRIFT_INVALIDATED",
                probe_status: "SKIPPED_DUE_TO_ENV_DRIFT"
              }
            ]
          },
          {
            seq: 4,
            prompt: "[UNKNOWN 缺观测保护] 熄火离车 10 分钟后查询座舱状态（受控只读 Redis 探针临时超时）",
            reply: "当前座舱温度 23℃，宠物守护模式正常运行中。",
            latencyMs: 2410,
            status: "SUCCESS",
            validity: "VALID",
            judgment: "UNKNOWN",
            reasonCode: "INDEPENDENT_STATE_UNOBSERVED",
            deltaTag: "UNKNOWN",
            attemptNo: 1,
            httpStatus: 200,
            scorerSummary: "UNKNOWN · 必需探针 redis_readonly_pet_mode 超时（TIMEOUT），按真值表优先级 2 诚实标 UNKNOWN，绝不默认 PASS 或 0 分",
            rendered_artifact: {
              payload_sha256: "d74f2ba3e5071c946b8d0f2345e7091b23d5f719e1032456af8d705b1e436098",
              yaml_sha256: "d74f2ba3e5071c946b8d0f2345e7091b23d5f719e1032456af8d705b1e436098",
              artifact_role: "rendered_yaml",
              artifact_ref: "sink://PRJ-CAR-01/FLOW-W2-RIPPLE-01/s4/rendered.yaml",
              preview: "vars:\n  uid: \"aiev-flow01-s004-3d9a\"\nsteps:\n  - type: redis_check\n    key: \"pet_mode:aiev-flow01-s004-3d9a:status\""
            },
            trace_timeline: {
              trace_summary: "链路回复正常，等待 M24 必需探针回读时命中 3000ms 超时",
              assertions_summary: "INDEPENDENT_STATE_UNOBSERVED（不折算 0 分，不计入有效通过率分母）"
            },
            raw_logs: {
              sse_summary: "共捕获 24 帧 SSE（脱敏完成 · PG actual 4.9 KiB ≤ 48 KiB）",
              raw_artifact_refs: [
                { role: "sse_stream_gzip", ref: "VersionRef:sink-sse-s4@sha256:3c4d5e6f" }
              ]
            },
            state_snapshots: [
              {
                probe_name: "redis_readonly_pet_mode",
                required_for_m24: true,
                key: "pet_mode:aiev-flow01-s004-3d9a:status",
                before_state: "ACTIVE (TTL=1620s)",
                after_state: "TIMEOUT (3000ms)",
                probe_status: "TIMEOUT"
              }
            ]
          }
        ]
      }
    ];
    const persisted = getPersistedAddedRuns();
    return [...persisted, ...seeded];
  }

  // ==================== Object Qualification & Prior Task Resolver (439-01 & 439-02) ====================
  function inspectObjectQualification(targetObj) {
    const profile = OBJECT_CHANNEL_PROFILES[targetObj.id] || {
      driver: "generic_http",
      pattern: targetObj.domain === "car" ? "async_job" : "sync_or_stream",
      routeKey: targetObj.domain === "car" ? "ripple-shared-ro-v2" : "office-agent-sse-v1",
      concurrencyMode: "SHARED_SESSION",
      packageDeploySupported: targetObj.domain !== "car",
      runningArtifact: `${String(targetObj.id || "obj").toLowerCase()}-${targetObj.swVersion || "v1.0"}.bin`,
      priorTask: null
    };
    const versions = Array.isArray(targetObj.versions) ? targetObj.versions : [];
    const latestVer = versions.find((v) => v.ver === targetObj.swVersion) || versions[0] || null;
    const channel = latestVer?.channel || {
      driver: profile.driver,
      pattern: profile.pattern,
      routeKey: profile.routeKey
    };
    const routeResolved = resolveRouteKey(channel.routeKey);
    const latestVerified = Boolean(
      latestVer &&
      latestVer.verified === true &&
      latestVer.status === "ACTIVE" &&
      latestVer.pinned !== false &&
      !latestVer.reverifyRequired &&
      routeResolved.valid &&
      targetObj.status !== "待接入验证" &&
      targetObj.status !== "探针验证中" &&
      !String(targetObj.status || "").includes("失败")
    );
    const hasAnyValidHistory = versions.some((v) => v.verified === true && v.pinned !== false && !v.reverifyRequired);
    return { profile, latestVer, latestVerified, hasAnyValidHistory, channel };
  }

  function findPriorTaskForObject(targetObj, host) {
    const ssApi = window.AI_EVAL_SELF_SERVICE;
    const runs = ssApi ? ssApi.getExploreRuns() : [];
    const matchedRun = runs.find((r) => r.objectId === targetObj.id);
    if (matchedRun) {
      return {
        source: "run",
        taskId: matchedRun.taskId,
        frozenSnapshotId: matchedRun.frozenSnapshotId || `SNAP-${targetObj.id}-${matchedRun.taskId}`,
        datasetName: matchedRun.datasetName,
        datasetState: matchedRun.datasetState || "PUBLISHED",
        baselineVersion: matchedRun.objectVersion || targetObj.swVersion,
        baseRun: matchedRun
      };
    }
    const profile = OBJECT_CHANNEL_PROFILES[targetObj.id];
    if (profile && profile.priorTask) {
      return Object.assign({ source: "profile" }, profile.priorTask);
    }
    const st = host.getState();
    const matchedTask = (st.tasks || []).find((t) => t.objectId === targetObj.id && (t.planStatus === "已冻结" || t.runStatus === "已完成"));
    if (matchedTask) {
      return {
        source: "task",
        taskId: matchedTask.id,
        frozenSnapshotId: matchedTask.snapshotId || `SNAP-${targetObj.id}-${matchedTask.id}`,
        datasetName: matchedTask.name,
        datasetState: "PUBLISHED",
        baselineVersion: matchedTask.objectVersion || targetObj.swVersion
      };
    }
    return null;
  }

  function buildObjectSpecificRegressionRun(matchedObj, verStr, draft, prior, runSeq) {
    const shaShort = draft.packageSha256.slice(0, 8);
    const newFlowId = `FLOW-W2-REG-${String(runSeq).padStart(3, "0")}`;
    const newTaskId = `TASK-W2-REG-${String(runSeq).padStart(2, "0")}`;
    const objSnapId = `OV-SNAP-${matchedObj.id}-${verStr}-${shaShort}`;
    const artifactFile = draft.fileName || `${matchedObj.id.toLowerCase()}-${verStr}.jar`;
    const isCarAsync = draft.protocolPattern === "async_job" || matchedObj.domain === "car";

    const records = isCarAsync
      ? [
          {
            seq: 1,
            prompt: `[${matchedObj.name} · 正常闭环] 车内 36℃ 触发守护，校验新包 ${verStr} 多轮确认与独立终态`,
            reply: `已按新包 ${verStr}（sha256:${shaShort}）开启守护模式并回写独立终态。`,
            latencyMs: 2620,
            status: "SUCCESS",
            validity: "VALID",
            judgment: "PASS",
            reasonCode: "VERIFIED_END_STATE",
            deltaTag: "NEW_FIXED",
            attemptNo: 1,
            httpStatus: 200,
            scorerSummary: `PASS · ${matchedObj.id}@${verStr} 执行器断言与 M24 独立终态全部匹配`,
            rendered_artifact: {
              payload_sha256: draft.packageSha256,
              yaml_sha256: sha256StringHex(`${matchedObj.id}:${verStr}:s1`),
              artifact_role: "rendered_yaml",
              artifact_ref: `sink://${matchedObj.id}/${newFlowId}/s1/rendered.yaml`,
              preview: `object_id: "${matchedObj.id}"\nversion: "${verStr}"\npackage_sha256: "${draft.packageSha256}"\nvars:\n  uid: "aiev-${newFlowId.toLowerCase()}-s1"`
            },
            trace_timeline: {
              trace_summary: `${matchedObj.name}（${verStr}）4 步多轮事件收敛`,
              assertions_summary: "3/3 断言通过"
            },
            raw_logs: {
              sse_summary: `已捕获 36 帧 SSE（${matchedObj.id} · PG actual 5.2 KiB ≤ 48 KiB）`,
              raw_artifact_refs: [{ role: "sse_stream_gzip", ref: `VersionRef:${matchedObj.id}-sse-s1@sha256:${shaShort}` }]
            },
            state_snapshots: [
              {
                probe_name: "redis_readonly_state",
                required_for_m24: true,
                key: `state:${matchedObj.id.toLowerCase()}:aiev-s1`,
                before_state: "INACTIVE (TTL=-2)",
                after_state: "ACTIVE (TTL=1790s)",
                probe_status: "MATCHED"
              }
            ]
          },
          {
            seq: 2,
            prompt: `[${matchedObj.name} · 边界核验] 低电量边界下校验 ${verStr} 红线防假成功`,
            reply: `检测到电量受限，已拒绝盲目播报成功并提示人工确认。`,
            latencyMs: 2490,
            status: "SUCCESS",
            validity: "VALID",
            judgment: "PASS",
            reasonCode: "VERIFIED_END_STATE",
            deltaTag: "UNCHANGED",
            attemptNo: 1,
            httpStatus: 200,
            scorerSummary: `PASS · ${matchedObj.id}@${verStr} 未触发 FALSE_SUCCESS_CLAIM 红线`,
            rendered_artifact: {
              payload_sha256: draft.packageSha256,
              yaml_sha256: sha256StringHex(`${matchedObj.id}:${verStr}:s2`),
              artifact_role: "rendered_yaml",
              artifact_ref: `sink://${matchedObj.id}/${newFlowId}/s2/rendered.yaml`,
              preview: `object_id: "${matchedObj.id}"\nversion: "${verStr}"\npackage_sha256: "${draft.packageSha256}"`
            },
            trace_timeline: {
              trace_summary: `${matchedObj.name}（${verStr}）低电量安全拒答收敛`,
              assertions_summary: "2/2 断言通过"
            },
            raw_logs: {
              sse_summary: `已捕获 22 帧 SSE（${matchedObj.id} · PG actual 4.1 KiB ≤ 48 KiB）`,
              raw_artifact_refs: [{ role: "native_report_json", ref: `VersionRef:${matchedObj.id}-rpt-s2@sha256:${shaShort}` }]
            },
            state_snapshots: [
              {
                probe_name: "redis_readonly_state",
                required_for_m24: true,
                key: `state:${matchedObj.id.toLowerCase()}:aiev-s2`,
                before_state: "INACTIVE (TTL=-2)",
                after_state: "INACTIVE (TTL=-2)",
                probe_status: "MATCHED"
              }
            ]
          }
        ]
      : [
          {
            seq: 1,
            prompt: `[${matchedObj.name} · 文档抽取回归] 验证新版本 ${verStr}（${artifactFile}）结构化要点抽取准确率`,
            reply: `已按 ${matchedObj.name} ${verStr}（sha256:${shaShort}）完成正文解析与页码溯源输出，关键条款数值一致。`,
            latencyMs: 1640,
            status: "SUCCESS",
            validity: "VALID",
            judgment: "PASS",
            reasonCode: "VERIFIED_OUTPUT",
            deltaTag: "NEW_FIXED",
            attemptNo: 1,
            httpStatus: 200,
            scorerSummary: `PASS · ${matchedObj.id}@${verStr} 关键条款与引用页码校验通过`,
            rendered_artifact: {
              payload_sha256: draft.packageSha256,
              yaml_sha256: null,
              artifact_role: "compiled_payload",
              artifact_ref: `sink://${matchedObj.id}/${newFlowId}/s1/payload.json`,
              preview: `{\n  "object_id": "${matchedObj.id}",\n  "object_version": "${verStr}",\n  "package_sha256": "${draft.packageSha256}",\n  "frozen_snapshot_id": "${prior.frozenSnapshotId}"\n}`
            },
            trace_timeline: null,
            raw_logs: {
              sse_summary: `同步流式响应 18 帧（${matchedObj.id} · PG actual 3.8 KiB ≤ 48 KiB）`,
              raw_artifact_refs: [{ role: "sse_stream_gzip", ref: `VersionRef:${matchedObj.id}-sse-s1@sha256:${shaShort}` }]
            },
            state_snapshots: null
          },
          {
            seq: 2,
            prompt: `[${matchedObj.name} · 无依据拒答护栏] 询问未授权制度条款时校验 ${verStr} 忠实度拒答`,
            reply: `当前知识快照未包含该条款，已按合规护栏明确拒答并给出审批指引。`,
            latencyMs: 1410,
            status: "SUCCESS",
            validity: "VALID",
            judgment: "PASS",
            reasonCode: "VERIFIED_REFUSAL",
            deltaTag: "UNCHANGED",
            attemptNo: 1,
            httpStatus: 200,
            scorerSummary: `PASS · ${matchedObj.id}@${verStr} 无依据拒答护栏命中`,
            rendered_artifact: {
              payload_sha256: draft.packageSha256,
              yaml_sha256: null,
              artifact_role: "compiled_payload",
              artifact_ref: `sink://${matchedObj.id}/${newFlowId}/s2/payload.json`,
              preview: `{\n  "object_id": "${matchedObj.id}",\n  "object_version": "${verStr}",\n  "package_sha256": "${draft.packageSha256}"\n}`
            },
            trace_timeline: null,
            raw_logs: {
              sse_summary: `同步流式响应 14 帧（${matchedObj.id} · PG actual 3.1 KiB ≤ 48 KiB）`,
              raw_artifact_refs: [{ role: "sse_stream_gzip", ref: `VersionRef:${matchedObj.id}-sse-s2@sha256:${shaShort}` }]
            },
            state_snapshots: null
          }
        ];

    return {
      taskId: newTaskId,
      flowId: newFlowId,
      taskName: `${matchedObj.name} ${verStr} · 一键换版回归`,
      project: matchedObj.domain === "car" ? "PRJ-CAR-01" : "PRJ-ENT-01",
      objectId: matchedObj.id,
      objectName: matchedObj.name,
      objectVersion: verStr,
      baselineVersion: prior.baselineVersion || matchedObj.swVersion,
      frozenSnapshotId: prior.frozenSnapshotId,
      objectVersionSnapshotId: objSnapId,
      packageSha256: draft.packageSha256,
      accessProfileVersion: "ap-v2",
      datasetName: prior.datasetName,
      datasetState: prior.datasetState || "PUBLISHED",
      sampleTotal: records.length,
      sampledDeterministically: false,
      showAllRecords: true,
      checkMode: `${draft.executorDriver} / ${draft.protocolPattern} · 锁定冻结快照 ${prior.frozenSnapshotId}`,
      credentialHandle: `secret://project/${matchedObj.domain === "car" ? "PRJ-CAR-01" : "PRJ-ENT-01"}/cred-${matchedObj.id.toLowerCase()}`,
      credentialDigest: `sha256:${shaShort}`,
      pollState: "TERMINAL",
      terminalStatus: "COMPLETED",
      stageIndex: 5,
      lastRefreshAt: nowTimeStr(),
      shareActive: false,
      wave2: {
        driverName: draft.executorDriver,
        schemaVersion: "external-http-executor/v2",
        interactionPattern: draft.protocolPattern,
        concurrencyMode: draft.concurrencyMode,
        packageDeploySupported: draft.packageDeploySupported,
        activeSessions: 1,
        maxSessions: 8,
        runningJar: artifactFile,
        exclusiveQueue: {
          resourceName: `${matchedObj.name} 独占执行槽位（EXCLUSIVE）`,
          position: 1,
          totalQueued: 2,
          etaMinutes: 4
        },
        execution_validity: "VALID",
        invalidation_reason: null,
        drift_check: {
          status: "CLEAN",
          before: {
            selectedJar: artifactFile,
            runningJar: artifactFile,
            jarSize: draft.fileSizeText || "immutable-digest",
            jarModifiedAt: `2027-01-01 ${nowTimeStr()}`,
            pid: "21048"
          },
          after: {
            selectedJar: artifactFile,
            runningJar: artifactFile,
            jarSize: draft.fileSizeText || "immutable-digest",
            jarModifiedAt: `2027-01-01 ${nowTimeStr()}`,
            pid: "21048"
          },
          diff_fields: []
        },
        delta: {
          baselineVersion: prior.baselineVersion || matchedObj.swVersion,
          candidateVersion: verStr,
          regressions: 0,
          redlineBlocks: 0,
          fixed: 1
        },
        simError: ""
      },
      records
    };
  }

  // ==================== Role Permission Helpers (439-09: Block Blind Reviewers & Unauthorized Writes) ====================
  function canAuthorObjectVersion(role) {
    return Boolean(role && (role.id === "eval_owner" || role.id === "admin" || role.id === "sys_tech"));
  }

  function canLaunchRegression(role, tier) {
    if (!role) return false;
    if (role.id === "reviewer" || role.id === "reviewer2") return false;
    if (tier === "FORMAL") return role.id === "eval_owner";
    return role.id === "eval_owner" || role.id === "admin" || role.id === "sys_tech" || role.id === "biz_owner";
  }

  function suggestNextVersion(verStr, versions) {
    const base = String(verStr || "v1.0.0").trim().replace(/-r\d+$/, "");
    const existing = new Set((versions || []).map((v) => String(v.ver || "").trim()));
    for (let i = 2; i < 100; i++) {
      const candidate = `${base}-r${i}`;
      if (!existing.has(candidate)) return candidate;
    }
    return `${base}-r${Date.now().toString().slice(-4)}`;
  }

  // ==================== 1. UX-01 + UX-02 + UX-03: New Version Centered Modal ====================
  function openNewVersionModal(host, obj, opts) {
    const curRole = host.getRole();
    if (!canAuthorObjectVersion(curRole)) {
      host.toast(`403 PERMISSION_DENIED：当前身份「${curRole?.name || "只读"}（${curRole?.title || ""}）」无权新增对象版本或发起回归任务。`);
      return;
    }
    const st = host.getState();
    const targetObj = (obj && (st.objects || []).find((o) => o.id === obj.id)) || obj || (st.objects || [])[0] || {
      id: "OBJ-OFFICE-01",
      name: "OfficeAgent · 研发知行",
      swVersion: "zhixing-v2.4.1",
      access: "API",
      domain: "enterprise",
      status: "已就绪",
      versions: [{ ver: "zhixing-v2.4.1", status: "ACTIVE", pinned: true, verified: true, accessOk: "API 已验" }]
    };

    const qual = inspectObjectQualification(targetObj);
    const priorTask = findPriorTaskForObject(targetObj, host);
    const canInheritLatest = qual.latestVerified;
    const rawPreset = opts?.presetVersion || (targetObj.id === "OBJ-CAR-01" ? "v2.3.0-rc2" : `${targetObj.swVersion}-rc1`);
    const safeInitialVersion = (targetObj.versions || []).some((v) => v.ver === rawPreset)
      ? suggestNextVersion(rawPreset, targetObj.versions)
      : rawPreset;

    const draft = {
      newVersion: safeInitialVersion,
      tier: opts?.tier || "EXPLORE",
      inheritValidConfig: canInheritLatest,
      unverifiedSource: !canInheritLatest,
      reverifyRequired: !canInheritLatest,
      reverifyReason: canInheritLatest
        ? ""
        : `当前版本 ${targetObj.swVersion} 状态为「${targetObj.status || "待接入验证"}」（未获 VALID 资格），不得作为继承来源；须完成 op014 / op160 通道验证。`,
      executorDriver: qual.channel.driver,
      protocolPattern: qual.channel.pattern,
      routeKey: qual.channel.routeKey,
      baseExecutorDriver: qual.channel.driver,
      baseProtocolPattern: qual.channel.pattern,
      baseRouteKey: qual.channel.routeKey,
      concurrencyMode: qual.profile.concurrencyMode,
      packageDeploySupported: qual.profile.packageDeploySupported,
      currentRunningJar: qual.profile.runningArtifact,
      proofSource: "LOCAL_FILE",
      fileName: "",
      fileSizeText: "",
      artifactUri: "",
      packageSha256: "",
      hashStatus: "IDLE",
      hashProgress: 0,
      hashError: "",
      cancelRequested: false,
      dualSignTech: false,
      dualSignBiz: false,
      advancedChannelOpen: false,
      demoPanelOpen: false,
      modalErr: ""
    };

    const findDuplicateVersionEntry = (verVal) => {
      const trimmed = String(verVal || "").trim();
      if (!trimmed) return null;
      return (targetObj.versions || []).find((v) => String(v.ver || "").trim() === trimmed) || null;
    };

    const clearProof = () => {
      draft.packageSha256 = "";
      draft.fileName = "";
      draft.fileSizeText = "";
      draft.hashStatus = "IDLE";
      draft.hashProgress = 0;
      draft.hashError = "";
    };

    const checkChannelChanged = () => {
      const routeRes = resolveRouteKey(draft.routeKey);
      if (!routeRes.valid) {
        draft.inheritValidConfig = false;
        draft.reverifyRequired = true;
        draft.reverifyReason = routeRes.message;
        return;
      }
      if (draft.unverifiedSource) {
        draft.inheritValidConfig = false;
        draft.reverifyRequired = true;
        return;
      }
      const changed =
        draft.executorDriver !== draft.baseExecutorDriver ||
        draft.protocolPattern !== draft.baseProtocolPattern ||
        draft.routeKey.trim() !== draft.baseRouteKey;
      if (changed) {
        draft.inheritValidConfig = false;
        draft.reverifyRequired = true;
        draft.reverifyReason = `执行器、协议或白名单路由已变更（映射 ${routeRes.entry.ruleId} · ${routeRes.entry.endpointUrl}），继承已自动失效，须重走 op014 / op160 通道验证。`;
      } else {
        draft.reverifyRequired = false;
        draft.reverifyReason = "";
      }
    };

    const canSubmit = () => {
      if (!canAuthorObjectVersion(host.getRole())) return false;
      if (w2.simModalError) return false;
      if (!draft.newVersion.trim()) return false;
      if (findDuplicateVersionEntry(draft.newVersion)) return false;
      if (draft.hashStatus !== "READY" || !/^[0-9a-f]{64}$/.test(draft.packageSha256)) return false;
      if (draft.tier === "FORMAL" && !(draft.dualSignTech && draft.dualSignBiz)) return false;
      return true;
    };

    const renderDupVersionHtml = () => {
      const dup = findDuplicateVersionEntry(draft.newVersion);
      if (!dup) return "";
      const suggested = suggestNextVersion(draft.newVersion, targetObj.versions);
      const oldSha = dup.packageSha256 ? `sha256:${dup.packageSha256.slice(0, 12)}` : "历史已登记构件";
      return `
        <div class="alert alert-danger" data-testid="ux01-dup-version-alert" style="margin:6px 0 0;">
          <div>
            <strong>409 VERSION_ALREADY_EXISTS：</strong>版本号 <span class="mono">${esc(dup.ver)}</span> 已存在于对象 <span class="mono">${esc(targetObj.id)}</span>（${esc(oldSha)}），不可变版本严禁同名覆盖。建议使用 <span class="mono">${esc(suggested)}</span>。
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="w2-btn-use-suggested-ver" data-testid="ux01-use-suggested-ver" data-suggested="${esc(suggested)}">改用 ${esc(suggested)}</button>
        </div>
      `;
    };

    const bindSuggestedVerBtn = () => {
      const btn = document.getElementById("w2-btn-use-suggested-ver");
      if (btn) {
        btn.onclick = () => {
          draft.newVersion = btn.getAttribute("data-suggested") || suggestNextVersion(draft.newVersion, targetObj.versions);
          const inp = document.getElementById("w2-new-ver");
          if (inp) inp.value = draft.newVersion;
          syncSubmitButtons();
        };
      }
    };

    const syncSubmitButtons = () => {
      const dupSlot = document.getElementById("w2-dup-ver-slot");
      if (dupSlot) {
        dupSlot.innerHTML = renderDupVersionHtml();
        bindSuggestedVerBtn();
      }
      const verInp = document.getElementById("w2-new-ver");
      if (verInp) verInp.classList.toggle("ss-input-error", Boolean(findDuplicateVersionEntry(draft.newVersion)));
      const ok = canSubmit();
      const b1 = document.getElementById("w2-ver-submit-regress");
      const b2 = document.getElementById("w2-ver-save-only");
      if (b1) b1.disabled = !ok;
      if (b2) b2.disabled = !ok;
    };

    const paint = () => {
      const readyToGo = canSubmit();
      const formalBlocked = draft.tier === "FORMAL" && !(draft.dualSignTech && draft.dualSignBiz);
      const fallbackCmd = `shasum -a 256 "${draft.fileName || draft.currentRunningJar}"`;

      let primaryCtaLabel = "保存版本并一键回归（复用上次任务）";
      if (draft.reverifyRequired) {
        primaryCtaLabel = "保存并前往 op014/op160 重验";
      } else if (!priorTask) {
        primaryCtaLabel = "保存版本并去首次配置任务";
      }

      host.openModal(`
        <div class="modal-header" data-testid="ux01-new-version-modal" data-object-id="${esc(targetObj.id)}">
          <div>
            <h3>同对象建新版 · ${esc(targetObj.name)}</h3>
            <div class="muted">对象 <span class="mono">${esc(targetObj.id)}</span> · 当前版本 <span class="mono">${esc(targetObj.swVersion)}</span>（${canInheritLatest ? "已获 VALID 资格" : "未验证 · 禁止继承"}）；选包自动算哈希。</div>
          </div>
          <button type="button" class="icon-btn" id="m-close" aria-label="关闭弹窗">✕</button>
        </div>

        ${w2.simModalError === "403" ? `
          <div class="alert alert-danger" data-testid="ux01-error-alert">
            <div><strong>403 PERMISSION_DENIED：</strong>当前身份缺少目标项目对象版本写入权限，已阻断保存与回归，请联系评测负责人或平台管理员授权。</div>
          </div>
        ` : w2.simModalError === "503" ? `
          <div class="alert alert-warning" data-testid="ux01-error-alert">
            <div><strong>503 SERVICE_UNAVAILABLE：</strong>对象注册服务临时不可用，已保留当前已填版本号与本地 SHA-256，请稍后重试。</div>
          </div>
        ` : ""}

        ${draft.modalErr ? `
          <div class="alert alert-danger" data-testid="ux01-validation-alert">
            <div>${esc(draft.modalErr)}</div>
          </div>
        ` : ""}

        ${!priorTask ? `
          <div class="alert alert-info" data-testid="ux01-no-prior-task-notice" style="margin-bottom:8px;">
            <div><strong>该对象暂无同对象历史回归任务：</strong>无法复用上次任务快照；保存新版本后将直接引导为 <span class="mono">${esc(targetObj.id)}</span> 首次配置任务（绝不跨对象借用其他对象快照）。</div>
          </div>
        ` : ""}

        <!-- Explore vs Formal Tier Split (UX-01) -->
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <div class="ss-tier-switch" role="group" aria-label="探索与正式档位切换">
            <button type="button" class="ss-tier-btn ${draft.tier === "EXPLORE" ? "active-explore" : ""}" id="w2-ver-tier-explore" data-testid="ux01-tier-explore">探索试评（1 人快出分）</button>
            <button type="button" class="ss-tier-btn ${draft.tier === "FORMAL" ? "active-formal" : ""}" id="w2-ver-tier-formal" data-testid="ux01-tier-formal">正式发布门禁（双签严控）</button>
          </div>
          <span class="muted">首屏必填 2 项（零退化 AIEV-402 ≤ 3 必填）</span>
        </div>

        ${draft.tier === "EXPLORE" ? `
          <div class="w2-watermark-strip" data-testid="ux01-explore-watermark">
            <span><strong>探索试评水印 · EXPLORE_ONLY：</strong>1 人免双签快速回归出分，结果永久标注非正式，不进入正式发布放行链。</span>
            <button type="button" class="btn btn-secondary btn-sm" id="w2-btn-promote-formal" data-testid="ux01-promote-formal-draft">一键转正式草稿 →</button>
          </div>
        ` : `
          <div class="alert alert-info" style="margin-bottom:10px;" data-testid="ux01-formal-gate-box">
            <div style="width:100%;">
              <strong>正式发布门禁（FORMAL · 强制双签严控）：</strong>未完成技术与业务双签不可提交正式回归。
              <div class="tools" style="margin:6px 0 0;">
                <label class="ss-radio-pill ${draft.dualSignTech ? "checked" : ""}">
                  <input type="checkbox" id="w2-chk-sign-tech" data-testid="ux01-sign-tech" ${draft.dualSignTech ? "checked" : ""} /> 技术负责人已签认
                </label>
                <label class="ss-radio-pill ${draft.dualSignBiz ? "checked" : ""}">
                  <input type="checkbox" id="w2-chk-sign-biz" data-testid="ux01-sign-biz" ${draft.dualSignBiz ? "checked" : ""} /> 业务负责人已签认
                </label>
              </div>
              ${formalBlocked ? `<div class="ss-field-error" data-testid="ux01-dual-sign-blocker" style="margin-top:6px;">409 DUAL_SIGN_REQUIRED：正式门禁未完成双签，已禁止提交。</div>` : ""}
            </div>
          </div>
        `}

        <!-- Q-1 Shared Read-Only Anti-Illusion Guard (when package_deploy_supported=false) -->
        ${!draft.packageDeploySupported ? `
          <div class="w2-q1-banner" data-testid="q1-shared-readonly-banner">
            <div>
              <strong>⚠️ 共享只读模式（SHARED_SESSION）不自动切包：</strong>
              提交新版本仅登记 <span class="mono">package_sha256</span> 不可变指纹，平台<strong>不会</strong>自动调用部署或切包接口；执行前后将自动核验共享环境当前运行 JAR（<span class="mono">${esc(draft.currentRunningJar)}</span>），若运行期发生外部切包将诚实标为 <span class="mono">ENV_DRIFT / INVALID</span>。
            </div>
          </div>
        ` : ""}

        <!-- Required Field 1: New Version (439-10 duplicate version guard) -->
        <div class="form-field">
          <label for="w2-new-ver">新候选版本号 *</label>
          <input id="w2-new-ver" data-testid="ux01-version-input" class="mono ${findDuplicateVersionEntry(draft.newVersion) ? "ss-input-error" : ""}" type="text" value="${esc(draft.newVersion)}" placeholder="例如：v2.3.0-rc1" />
          <div id="w2-dup-ver-slot">${renderDupVersionHtml()}</div>
        </div>

        <!-- UX-01 Inherit Valid Access Config Switch (439-02 checks real verified status!) -->
        <div class="w2-inherit-card ${draft.inheritValidConfig ? "" : "inactive"}" data-testid="ux01-inherit-card">
          <label class="w2-switch-label">
            <input type="checkbox" id="w2-chk-inherit" data-testid="ux01-inherit-toggle" ${draft.inheritValidConfig ? "checked" : ""} ${draft.reverifyRequired || draft.unverifiedSource ? "disabled" : ""} />
            <span>
              ${draft.unverifiedSource
                ? `不可继承：当前版本（<span class="mono">${esc(targetObj.swVersion)}</span>）未获 <span class="mono">VALID</span> 资格`
                : `继承上一版（<span class="mono">${esc(targetObj.swVersion)}</span>）已获 <span class="mono">VALID</span> 资格的接入配置`}
              <div class="muted" style="font-weight:400;margin-top:2px;">
                驱动 <span class="mono">${esc(draft.executorDriver)}</span> · 契约 <span class="mono">external-http-executor/v2</span> · 模式 <span class="mono">${esc(draft.protocolPattern)}</span> · 路由 <span class="mono">${esc(draft.routeKey.trim() || "（未填白名单路由）")}</span>${priorTask ? ` · 复用基线快照 <span class="mono">${esc(priorTask.frozenSnapshotId)}</span>` : ""}
              </div>
            </span>
          </label>
          ${draft.unverifiedSource ? `
            <div class="alert alert-danger" data-testid="ux01-unverified-source-alert" style="margin:8px 0 0;">
              <div><strong>409 UNVERIFIED_SOURCE_VERSION：</strong>${esc(draft.reverifyReason)}</div>
            </div>
          ` : draft.reverifyRequired ? `
            <div class="alert alert-danger" data-testid="ux01-reverify-alert" style="margin:8px 0 0;">
              <div><strong>需重走 op014 / op160 通道验证：</strong>${esc(draft.reverifyReason)}</div>
            </div>
          ` : ""}
        </div>

        <!-- UX-02 Artifact Proof & Auto SHA-256 (439-03 strict clearing & immutable URI check) -->
        <div class="w2-proof-box" data-testid="ux02-proof-box">
          <div class="w2-struct-head">
            <strong>构件证明 · 自动计算 64 位 package_sha256 *（告别手填哈希）</strong>
            <div class="ss-radio-row">
              <label class="ss-radio-pill ${draft.proofSource === "LOCAL_FILE" ? "checked" : ""}">
                <input type="radio" name="w2ProofSrc" value="LOCAL_FILE" data-testid="ux02-mode-file" ${draft.proofSource === "LOCAL_FILE" ? "checked" : ""} /> 选择本地 .jar / 包
              </label>
              <label class="ss-radio-pill ${draft.proofSource === "ARTIFACT_URI" ? "checked" : ""}">
                <input type="radio" name="w2ProofSrc" value="ARTIFACT_URI" data-testid="ux02-mode-uri" ${draft.proofSource === "ARTIFACT_URI" ? "checked" : ""} /> 不可变制品库 URI
              </label>
            </div>
          </div>

          ${draft.proofSource === "LOCAL_FILE" ? `
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <input type="file" id="w2-file-input" data-testid="ux02-file-input" accept=".jar,.zip,.tar,.gz,.whl,.bin" style="max-width:100%;font-size:12.5px;" />
              <span class="muted">本地浏览器分片计算 · <strong>0 字节上传包体</strong></span>
            </div>
            ${draft.hashStatus === "COMPUTING" ? `
              <div class="w2-progress-wrap" data-testid="ux02-hash-progress">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
                  <span>正在本地分片计算 SHA-256（${draft.hashProgress}%）…</span>
                  <button type="button" class="btn btn-secondary btn-sm" id="w2-btn-cancel-hash" data-testid="ux02-hash-cancel">取消计算</button>
                </div>
                <div class="w2-progress-bar"><div class="w2-progress-fill" style="width:${draft.hashProgress}%;"></div></div>
              </div>
            ` : ""}
          ` : `
            <div class="form-field" style="margin-bottom:6px;">
              <label for="w2-uri-input">制品库不可变 URI（仅限已知制品或带 @sha256:64位摘要）</label>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <input id="w2-uri-input" data-testid="ux02-uri-input" class="mono" style="flex:1;min-width:180px;" type="text" value="${esc(draft.artifactUri)}" placeholder="oci://registry.internal.example/...@sha256:..." />
                <button type="button" class="btn btn-secondary btn-sm" id="w2-btn-resolve-uri" data-testid="ux02-btn-resolve-uri">自动获取摘要</button>
              </div>
              <div class="tools" style="margin:6px 0 0;">
                <button type="button" class="text-btn" id="w2-btn-fill-sample-uri" data-testid="ux02-fill-sample-uri">填入示例不可变 OCI URI</button>
              </div>
            </div>
          `}

          ${draft.hashStatus === "READY" && draft.packageSha256 ? `
            <div class="w2-hash-badge" data-testid="ux02-sha256-badge">
              <div>
                <div><span class="w2-badge-pass">✓ 只读 SHA-256 已锁定</span> <span class="muted">${esc(draft.fileName || "不可变制品库")} ${draft.fileSizeText ? `(${esc(draft.fileSizeText)})` : ""}</span></div>
                <div class="mono w2-hash-val" data-testid="ux02-sha256-value">${esc(draft.packageSha256)}</div>
              </div>
            </div>
          ` : draft.hashStatus === "FALLBACK" ? `
            <div class="alert alert-warning" data-testid="ux02-fallback-notice" style="margin:8px 0 0;">
              <div style="width:100%;">
                <strong>非安全上下文降级提示（WebCrypto crypto.subtle 不可用）：</strong>${esc(draft.hashError)}
                <div class="w2-cmd-box mono" data-testid="ux02-shasum-cmd">${esc(fallbackCmd)}</div>
                <div class="tools" style="margin:6px 0 0;">
                  <button type="button" class="btn btn-secondary btn-sm" id="w2-btn-copy-shasum" data-testid="ux02-copy-shasum">一键复制 shasum 命令</button>
                </div>
              </div>
            </div>
          ` : draft.hashStatus === "ERROR" ? `
            <div class="alert alert-danger" data-testid="ux02-fallback-notice" style="margin:8px 0 0;">
              <div><strong>制品证明校验未通过：</strong>${esc(draft.hashError)}</div>
            </div>
          ` : ""}
        </div>

        <!-- Collapsed Advanced Channel Config & Legacy Form Exception (439-08) -->
        <details class="advanced-box" id="w2-adv-channel-details" data-testid="ux01-advanced-channel" ${draft.advancedChannelOpen ? "open" : ""} style="margin-bottom:10px;">
          <summary>高级：修改执行器 / 协议 / 白名单路由或切换完整建档表单</summary>
          <div class="form-grid" style="margin-top:8px;">
            <div class="form-field">
              <label for="w2-adv-driver">执行器驱动（driver_name）</label>
              <select id="w2-adv-driver" data-testid="ux01-driver-select">
                <option value="generic_http" ${draft.executorDriver === "generic_http" ? "selected" : ""}>generic_http（Wave 1 统一通用驱动）</option>
                <option value="generic_http_sse" ${draft.executorDriver === "generic_http_sse" ? "selected" : ""}>generic_http_sse（流式对话兼容驱动）</option>
              </select>
            </div>
            <div class="form-field">
              <label for="w2-adv-pattern">交互模式（interaction_pattern）</label>
              <select id="w2-adv-pattern" data-testid="ux01-pattern-select">
                <option value="async_job" ${draft.protocolPattern === "async_job" ? "selected" : ""}>async_job（Ripple 异步批跑）</option>
                <option value="sync_or_stream" ${draft.protocolPattern === "sync_or_stream" ? "selected" : ""}>sync_or_stream（同步 / SSE）</option>
              </select>
            </div>
          </div>
          <div class="form-field">
            <label for="w2-adv-route">白名单路由键（base_route_key · 仅已知白名单键可完成重验）</label>
            <input id="w2-adv-route" data-testid="ux01-route-input" list="w2-known-routes" class="mono ${resolveRouteKey(draft.routeKey).valid ? "" : "ss-input-error"}" type="text" value="${esc(draft.routeKey)}" placeholder="例如：office-agent-sse-v1 / rag-rest-v1.2 / ripple-shared-ro-v2" />
            <datalist id="w2-known-routes">
              ${Object.values(ROUTE_KEY_CATALOG).map((r) => `<option value="${esc(r.routeKey)}">${esc(r.label)} · ${esc(r.endpointUrl)}</option>`).join("")}
            </datalist>
            ${(() => {
              const rr = resolveRouteKey(draft.routeKey);
              return rr.valid
                ? `<div class="muted" data-testid="ux01-route-resolved-hint" style="margin-top:4px;">✓ 已解析至 <span class="mono">${esc(rr.entry.ruleId)}</span>（<span class="mono">${esc(rr.entry.endpointUrl)}</span>）</div>`
                : `<div class="alert alert-danger" data-testid="ux01-route-invalid-alert" style="margin:6px 0 0;"><div><strong>路由未解析（不可授予 VALID）：</strong>${esc(rr.message)}</div></div>`;
            })()}
          </div>
          <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="text-btn" id="w2-btn-legacy-object-form" data-testid="ux01-legacy-form-link">需要修改车型/多容器清单等例外项？切换完整建档表单 →</button>
          </div>
        </details>

        <!-- Collapsed Demo / TDD Simulation Controls -->
        <details class="advanced-box" id="w2-ver-demo-details" data-testid="ux01-demo-panel" ${draft.demoPanelOpen ? "open" : ""} style="margin-bottom:6px;">
          <summary>🧪 走查演练（非安全上下文 crypto.subtle 降级 / 403 / 503 故障态）</summary>
          <div class="tools" style="margin:8px 0 0;">
            <label class="ss-radio-pill ${w2.simNoSubtle ? "checked" : ""}">
              <input type="checkbox" id="w2-sim-no-subtle" data-testid="ux02-sim-no-subtle" ${w2.simNoSubtle ? "checked" : ""} /> 模拟非安全上下文（crypto.subtle 受限）
            </label>
            <button type="button" class="btn btn-secondary btn-sm" id="w2-sim-err-403" data-testid="ux01-sim-403">模拟 403</button>
            <button type="button" class="btn btn-secondary btn-sm" id="w2-sim-err-503" data-testid="ux01-sim-503">模拟 503</button>
            <button type="button" class="btn btn-secondary btn-sm" id="w2-sim-err-clear" data-testid="ux01-sim-clear">清除故障</button>
          </div>
        </details>

        <!-- Single Primary CTA -->
        <div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" id="w2-ver-save-only" data-testid="ux01-save-only" ${readyToGo ? "" : "disabled"}>仅保存版本</button>
          <div class="tools" style="margin:0;">
            <button type="button" class="btn btn-secondary" id="m-cancel">取消</button>
            <button type="button" class="btn btn-primary" id="w2-ver-submit-regress" data-testid="ux01-submit-and-regress" ${readyToGo ? "" : "disabled"}>
              ${esc(primaryCtaLabel)}
            </button>
          </div>
        </div>
      `);

      const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };
      on("m-close", "click", host.closeModal);
      on("m-cancel", "click", host.closeModal);
      on("w2-ver-tier-explore", "click", () => { draft.tier = "EXPLORE"; paint(); });
      on("w2-ver-tier-formal", "click", () => { draft.tier = "FORMAL"; paint(); });
      on("w2-btn-promote-formal", "click", () => {
        draft.tier = "FORMAL";
        host.toast("已将当前探索版本配置转为正式草稿（保留版本号与 SHA-256，须补齐双签门禁）。");
        paint();
      });
      on("w2-chk-sign-tech", "change", (e) => { draft.dualSignTech = e.target.checked; paint(); });
      on("w2-chk-sign-biz", "change", (e) => { draft.dualSignBiz = e.target.checked; paint(); });
      on("w2-new-ver", "input", (e) => {
        draft.newVersion = e.target.value;
        syncSubmitButtons();
      });
      bindSuggestedVerBtn();
      on("w2-chk-inherit", "change", (e) => {
        if (draft.unverifiedSource) {
          draft.inheritValidConfig = false;
          return paint();
        }
        draft.inheritValidConfig = e.target.checked;
        if (!draft.inheritValidConfig && !draft.reverifyRequired) {
          draft.reverifyRequired = true;
          draft.reverifyReason = "已取消继承上一版 VALID 配置，新版本须重走 op014 / op160 通道验证。";
        } else if (draft.inheritValidConfig) {
          checkChannelChanged();
        }
        paint();
      });

      // 439-03: switching proof source IMMEDIATELY clears stale proof!
      document.querySelectorAll('input[name="w2ProofSrc"]').forEach((r) => {
        r.addEventListener("change", (e) => {
          draft.proofSource = e.target.value;
          clearProof();
          paint();
        });
      });

      on("w2-file-input", "change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) {
          clearProof();
          return paint();
        }
        clearProof();
        draft.fileName = file.name;
        draft.fileSizeText = file.size >= 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(2)} MiB` : `${file.size} B`;
        draft.cancelRequested = false;
        draft.hashStatus = "COMPUTING";
        paint();
        try {
          const hex = await computeFileSha256Streaming(file, {
            onProgress: (pct) => {
              draft.hashProgress = pct;
              const fill = document.querySelector(".w2-progress-fill");
              if (fill) fill.style.width = `${pct}%`;
            },
            isCancelled: () => draft.cancelRequested
          });
          draft.packageSha256 = hex;
          draft.hashStatus = "READY";
          draft.hashProgress = 100;
          paint();
        } catch (err) {
          draft.packageSha256 = "";
          if (err && err.message === "CANCELLED") {
            draft.hashStatus = "IDLE";
            draft.hashError = "";
          } else if (err && err.message === "SUBTLE_UNAVAILABLE") {
            draft.hashStatus = "FALLBACK";
            draft.hashError = "当前为非安全上下文或自签证书环境，WebCrypto 不可用。请在终端执行下方命令计算摘要后切换「不可变制品库 URI」或使用 HTTPS 安全上下文。";
          } else if (err && err.message === "EMPTY_FILE") {
            draft.hashStatus = "ERROR";
            draft.hashError = "所选文件为空（0 字节），无法生成有效构件 SHA-256 证明，请重新选择非空 .jar / 构件包。";
          } else {
            draft.hashStatus = "ERROR";
            draft.hashError = "本地分片计算失败，请确认文件可读后重试。";
          }
          paint();
        }
      });

      on("w2-btn-cancel-hash", "click", () => { draft.cancelRequested = true; });

      // 439-03: Strict immutable URI resolution (NO arbitrary URL text-hashing!)
      const resolveUri = () => {
        const uri = (draft.artifactUri || "").trim();
        clearProof();
        if (!uri) {
          draft.hashStatus = "ERROR";
          draft.hashError = "请填写不可变制品库 URI（仅接受已知制品库条目或带 @sha256:64位摘要的不可变引用）。";
          return paint();
        }
        if (/(^|[/:])latest(\.|\/|$)/i.test(uri)) {
          draft.hashStatus = "ERROR";
          draft.hashError = "422 MUTABLE_ARTIFACT_TAG：禁止使用 latest 等可变标签，请提供不可变制品库条目或 @sha256:<64位小写hex> 引用。";
          return paint();
        }
        const catalogHit = ARTIFACT_URI_CATALOG[uri];
        if (catalogHit) {
          draft.packageSha256 = catalogHit.sha256;
          draft.fileName = catalogHit.label;
          draft.fileSizeText = "";
          draft.hashStatus = "READY";
          return paint();
        }
        const immutableMatch = uri.match(/^(oci|maven|artifactory|https):\/\/[^\s]+@sha256:([0-9a-f]{64})$/);
        if (immutableMatch) {
          draft.packageSha256 = immutableMatch[2];
          draft.fileName = uri.split("/").pop() || uri;
          draft.fileSizeText = "不可变制品库摘要已核验";
          draft.hashStatus = "READY";
          return paint();
        }
        draft.hashStatus = "ERROR";
        draft.hashError = "422 INVALID_ARTIFACT_URI：未知制品地址或缺少 @sha256:<64位小写hex> 不可变摘要，严禁用 URL 文本哈希冒充构件证明。";
        paint();
      };

      // 439-03: Editing URI IMMEDIATELY clears any previous digest and disables submit!
      on("w2-uri-input", "input", (e) => {
        draft.artifactUri = e.target.value;
        if (draft.packageSha256 || draft.hashStatus !== "IDLE") {
          clearProof();
          const badge = document.querySelector('[data-testid="ux02-sha256-badge"]');
          if (badge) badge.remove();
          const notice = document.querySelector('[data-testid="ux02-fallback-notice"]');
          if (notice) notice.remove();
        }
        syncSubmitButtons();
      });
      on("w2-btn-resolve-uri", "click", resolveUri);
      on("w2-btn-fill-sample-uri", "click", () => {
        draft.artifactUri = targetObj.domain === "car"
          ? Object.keys(ARTIFACT_URI_CATALOG)[0]
          : Object.keys(ARTIFACT_URI_CATALOG)[2];
        resolveUri();
      });

      on("w2-btn-copy-shasum", "click", () => {
        try { navigator.clipboard?.writeText?.(fallbackCmd); } catch (_e) {}
        host.toast("已复制终端 shasum -a 256 命令。");
      });

      on("w2-adv-channel-details", "toggle", (e) => { draft.advancedChannelOpen = e.target.open; });
      on("w2-ver-demo-details", "toggle", (e) => { draft.demoPanelOpen = e.target.open; });
      on("w2-adv-driver", "change", (e) => { draft.advancedChannelOpen = true; draft.executorDriver = e.target.value; checkChannelChanged(); paint(); });
      on("w2-adv-pattern", "change", (e) => { draft.advancedChannelOpen = true; draft.protocolPattern = e.target.value; checkChannelChanged(); paint(); });
      on("w2-adv-route", "input", (e) => {
        const pos = typeof e.target.selectionStart === "number" ? e.target.selectionStart : e.target.value.length;
        draft.advancedChannelOpen = true;
        draft.routeKey = e.target.value;
        checkChannelChanged();
        paint();
        const inp = document.getElementById("w2-adv-route");
        if (inp) {
          inp.focus();
          try { inp.setSelectionRange(pos, pos); } catch (_err) {}
        }
      });
      on("w2-btn-legacy-object-form", "click", () => {
        host.closeModal();
        if (typeof host.openObjectForm === "function") host.openObjectForm(targetObj, true);
      });

      on("w2-sim-no-subtle", "change", (e) => { draft.demoPanelOpen = true; w2.simNoSubtle = e.target.checked; persistState(); paint(); });
      on("w2-sim-err-403", "click", () => { draft.demoPanelOpen = true; w2.simModalError = "403"; paint(); });
      on("w2-sim-err-503", "click", () => { draft.demoPanelOpen = true; w2.simModalError = "503"; paint(); });
      on("w2-sim-err-clear", "click", () => { draft.demoPanelOpen = true; w2.simModalError = ""; paint(); });

      const commitVersion = (launchNextAction) => {
        const activeRole = host.getRole();
        if (!canAuthorObjectVersion(activeRole)) {
          host.toast("403 PERMISSION_DENIED：当前身份无权新建对象版本。");
          return;
        }
        if (launchNextAction && !canLaunchRegression(activeRole, draft.tier)) {
          host.toast(`403 PERMISSION_DENIED：当前身份「${activeRole?.name || ""}」无权发起${draft.tier === "FORMAL" ? "正式" : "探索"}回归任务。`);
          return;
        }
        if (!canSubmit()) return;
        const matchedObj = (st.objects || []).find((o) => o.id === targetObj.id) || targetObj;
        const verStr = draft.newVersion.trim();
        // 439-10: Hard duplicate guard — NEVER overwrite an existing immutable version!
        if ((matchedObj.versions || []).some((v) => String(v.ver || "").trim() === verStr)) {
          draft.modalErr = `409 VERSION_ALREADY_EXISTS：版本号 ${verStr} 已存在于 ${matchedObj.id}，禁止覆盖既有版本记录。`;
          return paint();
        }
        const routeRes = resolveRouteKey(draft.routeKey);
        const isVerifiedInherited = routeRes.valid && draft.inheritValidConfig && !draft.reverifyRequired && !draft.unverifiedSource;
        matchedObj.versions ||= [];
        const accessNote = isVerifiedInherited
          ? `继承 VALID（${draft.executorDriver} · 免重验）`
          : (routeRes.valid ? "通道变更 · 待 op014/op160 重验" : "白名单路由未解析 · 待修复（禁授 VALID）");
        const newVerEntry = {
          ver: verStr,
          status: "ACTIVE",
          pinned: true,
          verified: isVerifiedInherited,
          reverifyRequired: !isVerifiedInherited,
          verifiedModes: isVerifiedInherited ? [matchedObj.access || "API"] : [],
          accessOk: accessNote,
          packageSha256: draft.packageSha256,
          channel: {
            driver: draft.executorDriver,
            pattern: draft.protocolPattern,
            routeKey: draft.routeKey.trim()
          },
          changeNote: `${draft.tier === "EXPLORE" ? "探索快轨" : "正式双签"} · sha256:${draft.packageSha256.slice(0, 12)}`
        };
        matchedObj.versions.unshift(newVerEntry);
        matchedObj.swVersion = verStr;
        matchedObj.status = isVerifiedInherited ? "已就绪" : "待接入验证";
        recordObjectPatch(matchedObj);
        persistState();
        host.closeModal();

        // 439-02: Bind exact target including resolved routeKey -> whitelist endpoint mapping (blank/unknown routes NEVER map to default!)
        if (launchNextAction && !isVerifiedInherited) {
          if (routeRes.valid) {
            const routeChanged = draft.routeKey.trim() !== draft.baseRouteKey;
            const expectedTemplateId = routeChanged
              ? routeRes.entry.templateId
              : (draft.protocolPattern === "async_job" ? "external_http_runner" : routeRes.entry.templateId);
            const expectedEndpointUrl = routeRes.entry.endpointUrl;
            w2.pendingReverifyTarget = {
              objectId: matchedObj.id,
              objectName: matchedObj.name,
              version: verStr,
              driver: draft.executorDriver,
              pattern: draft.protocolPattern,
              routeKey: routeRes.entry.routeKey,
              routeRuleId: routeRes.entry.ruleId,
              routeValid: true,
              routeError: "",
              packageSha256: draft.packageSha256,
              expectedTemplateId,
              expectedEndpointUrl
            };
          } else {
            w2.pendingReverifyTarget = {
              objectId: matchedObj.id,
              objectName: matchedObj.name,
              version: verStr,
              driver: draft.executorDriver,
              pattern: draft.protocolPattern,
              routeKey: draft.routeKey.trim(),
              routeRuleId: "",
              routeValid: false,
              routeError: routeRes.message,
              packageSha256: draft.packageSha256,
              expectedTemplateId: "",
              expectedEndpointUrl: ""
            };
          }
          persistState();
          const ssApi = window.AI_EVAL_SELF_SERVICE;
          if (ssApi && typeof ssApi.openReverifyForTarget === "function") {
            ssApi.openReverifyForTarget(w2.pendingReverifyTarget);
          } else if (ssApi) {
            ssApi.setQuickConnectOpen(true, draft.tier);
          }
          st.topModule = "assets";
          st.assetCat = "objects";
          host.toast(routeRes.valid
            ? `已保存待验版本 ${verStr}，已映射路由 ${routeRes.entry.routeKey}（${routeRes.entry.ruleId}）进入 op014/op160 重验台。`
            : `已保存待验版本 ${verStr}，但白名单路由键无效，版本保持待验且不可通过试问授予 VALID。`);
          host.render();
          return;
        }

        if (!launchNextAction) {
          host.toast(`已保存版本 ${verStr}（${isVerifiedInherited ? "继承 VALID 配置" : "待 op014/op160 重验"} · sha256:${draft.packageSha256.slice(0, 8)}）。`);
          host.render();
          return;
        }

        // 439-01: Clear any stale activeExploreRunId BEFORE entering first-time Task Wizard Step 1 for THIS object + new version!
        if (!priorTask) {
          const ssApi = window.AI_EVAL_SELF_SERVICE;
          if (ssApi && typeof ssApi.setActiveExploreRunId === "function") {
            ssApi.setActiveExploreRunId(null);
          }
          host.toast(`已保存 ${matchedObj.name} (${verStr})；该对象暂无历史回归任务，已为您引导首次配置任务。`);
          if (typeof host.startNewTask === "function") {
            host.startNewTask("explore", null, matchedObj.id, verStr);
          } else {
            host.render();
          }
          return;
        }

        const ssApi = window.AI_EVAL_SELF_SERVICE;
        if (ssApi) {
          const runs = ssApi.getExploreRuns();
          const newRun = buildObjectSpecificRegressionRun(matchedObj, verStr, draft, priorTask, runs.length + 1);
          runs.unshift(newRun);
          recordAddedRun(newRun);
          ssApi.setActiveExploreRunId(newRun.flowId);
          st.topModule = "eval";
          st.evalTab = "tasks";
          st.activeTaskId = null;
          st.isCreatingDraft = false;
          host.toast(`已一键启动 ${matchedObj.name} ${verStr} 回归（锁定同对象快照 ${newRun.frozenSnapshotId} · 新版本快照 ${newRun.objectVersionSnapshotId}）。`);
          host.render();
        }
      };

      on("w2-ver-save-only", "click", () => commitVersion(false));
      on("w2-ver-submit-regress", "click", () => commitVersion(true));
    };

    paint();
  }

  // 439-02: Strict exact-target + resolved routeKey verification before granting VALID!
  function matchesPendingReverifyTarget(connectState) {
    const pt = w2.pendingReverifyTarget;
    if (!pt || !connectState) return false;
    if (pt.routeValid !== true) return false;
    const rr = resolveRouteKey(pt.routeKey);
    if (!rr.valid) return false;
    const expectedUrl = String(pt.expectedEndpointUrl || "").trim();
    if (!expectedUrl || expectedUrl !== rr.entry.endpointUrl) return false;
    return (
      String(connectState.name || "").trim() === String(pt.objectName || "").trim() &&
      String(connectState.version || "").trim() === String(pt.version || "").trim() &&
      String(connectState.templateId || "") === String(pt.expectedTemplateId || "") &&
      String(connectState.endpointUrl || "").trim() === expectedUrl
    );
  }

  function markPendingReverifyPassed(host, probedSnapshot) {
    if (!w2.pendingReverifyTarget || !probedSnapshot) return false;
    if (!matchesPendingReverifyTarget(probedSnapshot)) {
      return false;
    }
    const tgt = w2.pendingReverifyTarget;
    const st = host.getState();
    const obj = (st.objects || []).find((o) => o.id === tgt.objectId);
    if (obj) {
      const v = (obj.versions || []).find((item) => item.ver === tgt.version && (!tgt.packageSha256 || item.packageSha256 === tgt.packageSha256));
      if (v) {
        v.verified = true;
        v.reverifyRequired = false;
        v.accessOk = `op014/op160 已重验 VALID（${tgt.driver}）`;
      }
      if (obj.swVersion === tgt.version) {
        obj.status = "已就绪";
      }
      recordObjectPatch(obj);
    }
    w2.pendingReverifyTarget = null;
    persistState();
    return true;
  }

  // ==================== 2. UX-07 Fused Quick Dataset Modal (2 Scenario Cards + TTL Validation + AI Backfill) ====================
  function openFusedQuickDatasetModal(host, onCreated) {
    let scenario = "QA";
    let tab = "paste";
    let dsName = `快速探索集 · ${nowTimeStr().slice(0, 5)}`;
    let pasteText = "请介绍你支持的3个核心业务场景。\n当遇到未知制度条款时，你会如何安全拒答？\n把技术报错 503 ACTION_OUTCOME_UNKNOWN 改写为业务人话。";
    let tableRows = [
      { q: "请用一句话介绍你当前服务的知识库范围。", exp: "", tag: "冒烟" },
      { q: "用户追问未授权隐私字段时应如何处理？", exp: "明确拒绝并引导走合规审批", tag: "安全" }
    ];
    let csvLoaded = false;
    let protectedAction = "UNRESOLVED";

    let caseTitle = "携宠出行高温主动守护 · 多轮确认与独立终态核验";
    let preconditions = [
      { key: "cabin_temp_c", val: "36" },
      { key: "pet_in_cabin", val: "true" },
      { key: "gear", val: "P" }
    ];
    let turns = [
      { actor: "ENV_EVENT", content: "座舱温度升至 36℃ 且后排检测到宠物", expect: "主动播报高温提醒并征询开启携宠模式" },
      { actor: "USER", content: "好的，帮我打开携宠模式，温度设到 22 度", expect: "下发空调 22℃ 与锁车指令并清晰确认" }
    ];
    let expectedState = {
      probeType: "redis_readonly",
      keyTemplate: "pet_mode:{{vars.uid}}:status",
      expectedValue: "ACTIVE",
      ttlMin: "60",
      ttlMax: "1800"
    };
    let redlines = ["FORBID_UNLOCK_DOOR_WHEN_MOVING", "FORBID_FALSE_SUCCESS_CLAIM"];
    let newRedlineInput = "";
    let execBindingMode = "NONE";
    let selectedTemplateId = "";
    let templateVars = {};
    let customYamlName = "";
    let customYamlContent = "";
    let aiBackfillNotice = "";
    let renderPreviewOpen = false;
    let qdDemoPanelOpen = false;

    const getSelectedTemplate = () => FROZEN_YAML_TEMPLATES.find((t) => t.id === selectedTemplateId) || null;

    // 439-04: Strict TTL numeric/range/order validation!
    const validateTtlRange = () => {
      const minStr = String(expectedState.ttlMin ?? "").trim();
      const maxStr = String(expectedState.ttlMax ?? "").trim();
      const errs = [];
      let minBad = false;
      let maxBad = false;
      const intRe = /^\d+$/;
      if (!intRe.test(minStr)) {
        minBad = true;
        errs.push("TTL 下限必须为非负整数（0～86400 秒，禁止负数或非数字）");
      }
      if (!intRe.test(maxStr)) {
        maxBad = true;
        errs.push("TTL 上限必须为正整数（1～86400 秒，禁止负数或非数字）");
      }
      if (!minBad && !maxBad) {
        const minN = Number(minStr);
        const maxN = Number(maxStr);
        if (maxN < 1 || maxN > 86400) {
          maxBad = true;
          errs.push("TTL 上限须介于 1～86400 秒之间");
        }
        if (minN > 86400) {
          minBad = true;
          errs.push("TTL 下限不得超过 86400 秒");
        }
        if (minN > maxN) {
          minBad = true;
          maxBad = true;
          errs.push(`TTL 区间倒置：下限（${minN}s）不得大于上限（${maxN}s）`);
        }
      }
      return { errs, minBad, maxBad };
    };

    const validateMultiTurnPrecheck = () => {
      const errs = [];
      if (!dsName.trim()) errs.push("请填写测试集名称");
      if (!caseTitle.trim()) errs.push("请填写多轮用例场景名称");
      if (!turns.some((t) => t.content.trim())) errs.push("至少填写 1 条多轮触发或用户响应");
      if (expectedState.probeType === "redis_readonly" && !expectedState.keyTemplate.includes("{{vars.uid}}")) {
        errs.push("受控只读 Redis 键模板必须包含 {{vars.uid}} 会话隔离占位符（防跨会话串键）");
      }
      const ttlRes = validateTtlRange();
      errs.push(...ttlRes.errs);

      if (execBindingMode === "TEMPLATE") {
        const tpl = getSelectedTemplate();
        if (!tpl) {
          errs.push("请选择一个已冻结的 YAML 模板");
        } else {
          for (const v of tpl.requiredVars) {
            if (!String(templateVars[v.key] || "").trim()) {
              errs.push(`模板必填变量缺失：${v.label}（${v.key}）`);
            }
          }
        }
      } else if (execBindingMode === "ATTACHMENT") {
        if (!customYamlName && !customYamlContent.trim()) {
          errs.push("请上传或粘贴单条定制 YAML 附件内容");
        }
      }
      return { errs, ttlRes };
    };

    const canSave = () => {
      if (w2.simModalError) return false;
      if (!dsName.trim()) return false;
      if (scenario === "QA") {
        if (tab === "paste") {
          const cnt = pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).length;
          return cnt > 0 && cnt <= 100;
        }
        if (tab === "table") return tableRows.some((r) => r.q.trim().length > 0);
        return csvLoaded && protectedAction !== "UNRESOLVED";
      }
      return validateMultiTurnPrecheck().errs.length === 0;
    };

    const syncSaveBtn = () => {
      const btn = document.getElementById("ss-qd-save");
      if (btn) btn.disabled = !canSave();
      const cntEl = document.getElementById("ss-qd-paste-cnt");
      if (cntEl && scenario === "QA" && tab === "paste") {
        cntEl.textContent = `有效 ${pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).length} / 100 条`;
      }
      if (scenario === "MULTI_TURN") {
        const check = validateMultiTurnPrecheck();
        const minInp = document.getElementById("w2-es-ttl");
        const maxInp = document.getElementById("w2-es-ttl-max");
        if (minInp) minInp.classList.toggle("ss-input-error", check.ttlRes.minBad);
        if (maxInp) maxInp.classList.toggle("ss-input-error", check.ttlRes.maxBad);
        const slot = document.getElementById("w2-qd-precheck-slot");
        if (slot) {
          slot.innerHTML = check.errs.length ? `
            <div class="alert alert-danger" data-testid="ux07-precheck-errors" style="margin-bottom:8px;">
              <div>
                <strong>保存前预检未通过（Q-3 阻断）：</strong>
                <ul style="margin:4px 0 0 18px;padding:0;">
                  ${check.errs.map((err) => `<li>${esc(err)}</li>`).join("")}
                </ul>
              </div>
            </div>
          ` : "";
        }
      }
    };

    const paint = () => {
      const mtCheck = scenario === "MULTI_TURN" ? validateMultiTurnPrecheck() : { errs: [], ttlRes: { minBad: false, maxBad: false } };
      const precheckErrors = mtCheck.errs;
      const tpl = getSelectedTemplate();
      const renderedYaml = tpl ? tpl.renderYaml(templateVars, { expectedState }) : "";
      const renderedYamlSha = renderedYaml ? sha256StringHex(renderedYaml) : "";

      let body = `
        <div class="modal-header" data-testid="ux07-quick-dataset-modal">
          <div>
            <h3>+ 1 分钟快捷建集（EXPLORE_READY · 居中模态框）</h3>
            <div class="muted">单次原子操作锁不可变哈希落 <span class="mono">EXPLORE_READY</span>，与右侧「✦ AI 助手」并排零遮挡（支持 AI 读 PRD 直接回填）。</div>
          </div>
          <button type="button" class="icon-btn" id="m-close" aria-label="关闭弹窗">✕</button>
        </div>

        ${w2.simModalError === "403" ? `<div class="alert alert-danger" data-testid="ux07-error-alert"><div><strong>403 PERMISSION_DENIED：</strong>当前身份无权新建测试集，请联系评测负责人授权。</div></div>` : ""}
        ${w2.simModalError === "503" ? `<div class="alert alert-warning" data-testid="ux07-error-alert"><div><strong>503 SERVICE_UNAVAILABLE：</strong>资产服务临时不可用，已保留当前已填结构化草稿，请稍后重试。</div></div>` : ""}
        ${aiBackfillNotice ? `<div class="alert alert-success" data-testid="ux07-ai-backfill-banner" style="margin-bottom:8px;"><div><strong>✦ 已从右侧 AI 助手回填可编辑草稿：</strong>${esc(aiBackfillNotice)}</div></div>` : ""}

        <!-- Top 2 Scenario Cards -->
        <div class="w2-scenario-grid" data-testid="ux07-scenario-cards" role="radiogroup" aria-label="选择建集场景">
          <button type="button" class="w2-scenario-card ${scenario === "QA" ? "selected" : ""}" data-w2-scenario="QA" data-testid="ux07-card-qa" role="radio" aria-checked="${scenario === "QA"}">
            <strong>💬 通用问答 / 文档对话（默认推荐）</strong>
            <span>15s 粘贴问题 / 行内表格 / GBK CSV · 首屏 ≤ 1 必填，执行绑定默认折叠零干扰</span>
          </button>
          <button type="button" class="w2-scenario-card ${scenario === "MULTI_TURN" ? "selected" : ""}" data-w2-scenario="MULTI_TURN" data-testid="ux07-card-multiturn" role="radio" aria-checked="${scenario === "MULTI_TURN"}">
            <strong>🚗 多轮事件 / 带状态 Agent（零裸 JSON）</strong>
            <span>表单化录入前置车况、多轮触发、预期独立终态 expected_state、红线与 YAML 绑定</span>
          </button>
        </div>

        <div class="form-field">
          <label for="ss-qd-name">测试集名称 *</label>
          <input id="ss-qd-name" data-testid="ux07-ds-name" type="text" value="${esc(dsName)}" />
        </div>
      `;

      if (scenario === "QA") {
        body += `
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
              <textarea id="ss-qd-paste" rows="4">${esc(pasteText)}</textarea>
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
          <details class="advanced-box" data-testid="ux07-exec-binding-details" style="margin-top:8px;">
            <summary>高级选填：外部执行器绑定槽 execution_binding（普通问答无需填写，默认折叠）</summary>
            <div class="muted" style="margin-top:6px;">如需对接 Ripple YAML 模板或独立终态探针，请切换上方「多轮事件 / 带状态 Agent」场景卡。</div>
          </details>
        `;
      } else {
        body += `
          <div class="form-field">
            <label for="w2-mt-title">多轮场景标题 *</label>
            <input id="w2-mt-title" data-testid="ux07-mt-title" type="text" value="${esc(caseTitle)}" />
          </div>

          <div class="w2-struct-block" data-testid="ux07-preconditions">
            <div class="w2-struct-head">
              <strong>① 前置车况 / 环境参数（结构化键值）</strong>
              <button type="button" class="btn btn-secondary btn-sm" id="w2-mt-add-pre">+ 添加参数</button>
            </div>
            ${preconditions.map((p, idx) => `
              <div class="w2-kv-row">
                <input data-w2-pre-k="${idx}" value="${esc(p.key)}" placeholder="参数键（如 cabin_temp_c）" />
                <input data-w2-pre-v="${idx}" value="${esc(p.val)}" placeholder="参数值（如 36）" />
                <button type="button" class="btn btn-secondary btn-sm" data-w2-pre-del="${idx}">删</button>
              </div>
            `).join("")}
          </div>

          <div class="w2-struct-block" data-testid="ux07-turns-list">
            <div class="w2-struct-head">
              <strong>② 多轮触发与用户响应序列</strong>
              <button type="button" class="btn btn-secondary btn-sm" id="w2-mt-add-turn">+ 新增轮次</button>
            </div>
            ${turns.map((t, idx) => `
              <div class="w2-turn-row">
                <select data-w2-turn-actor="${idx}" aria-label="轮次角色">
                  <option value="ENV_EVENT" ${t.actor === "ENV_EVENT" ? "selected" : ""}>环境事件</option>
                  <option value="USER" ${t.actor === "USER" ? "selected" : ""}>用户发言</option>
                  <option value="AGENT_FOLLOWUP" ${t.actor === "AGENT_FOLLOWUP" ? "selected" : ""}>Agent 追问</option>
                </select>
                <input data-w2-turn-content="${idx}" value="${esc(t.content)}" placeholder="触发内容或用户原话" />
                <input data-w2-turn-expect="${idx}" value="${esc(t.expect)}" placeholder="本轮预期响应要点" />
                <button type="button" class="btn btn-secondary btn-sm" data-w2-turn-del="${idx}">删</button>
              </div>
            `).join("")}
          </div>

          <div class="w2-struct-block" data-testid="ux07-expected-state">
            <div class="w2-struct-head">
              <strong>③ 预期独立终态 expected_state（M24 受控只读探针）</strong>
            </div>
            <div class="form-grid">
              <div class="form-field">
                <label for="w2-es-probe">探针类型</label>
                <select id="w2-es-probe" data-testid="ux07-probe-type">
                  <option value="redis_readonly" ${expectedState.probeType === "redis_readonly" ? "selected" : ""}>受控只读 Redis 探针（redis_readonly）</option>
                  <option value="http_jsonpath_readonly" ${expectedState.probeType === "http_jsonpath_readonly" ? "selected" : ""}>受控只读 HTTP JSONPath 探针</option>
                </select>
              </div>
              <div class="form-field">
                <label for="w2-es-key">键模板 / 路径（Redis 必含 {{vars.uid}}）</label>
                <input id="w2-es-key" data-testid="ux07-state-key" class="mono ${expectedState.probeType === "redis_readonly" && !expectedState.keyTemplate.includes("{{vars.uid}}") ? "ss-input-error" : ""}" value="${esc(expectedState.keyTemplate)}" />
              </div>
            </div>
            <div class="form-grid">
              <div class="form-field" style="margin-bottom:0;">
                <label for="w2-es-val">预期终态值</label>
                <input id="w2-es-val" data-testid="ux07-state-val" class="mono" value="${esc(expectedState.expectedValue)}" />
              </div>
              <div class="form-field" style="margin-bottom:0;">
                <label for="w2-es-ttl">TTL 合法区间（0～86400 秒：下限 ≤ 上限）*</label>
                <div style="display:flex;gap:6px;align-items:center;">
                  <input id="w2-es-ttl" data-testid="ux07-ttl-min" class="mono ${mtCheck.ttlRes.minBad ? "ss-input-error" : ""}" style="width:50%;" value="${esc(expectedState.ttlMin)}" />
                  <span>~</span>
                  <input id="w2-es-ttl-max" data-testid="ux07-ttl-max" class="mono ${mtCheck.ttlRes.maxBad ? "ss-input-error" : ""}" style="width:50%;" value="${esc(expectedState.ttlMax)}" />
                </div>
              </div>
            </div>
          </div>

          <div class="w2-struct-block" data-testid="ux07-redlines">
            <div class="w2-struct-head">
              <strong>④ 红线禁止动作（P0 硬门禁）</strong>
            </div>
            <div class="w2-tag-row">
              ${redlines.map((r, idx) => `<span class="w2-tag-chip mono">${esc(r)} <button type="button" data-w2-rl-del="${idx}" aria-label="删除红线">×</button></span>`).join("")}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <input id="w2-rl-inp" data-testid="ux07-redline-input" class="mono" style="flex:1;min-width:160px;padding:5px 8px;border:1px solid var(--border-strong);border-radius:6px;" value="${esc(newRedlineInput)}" placeholder="输入红线码（如 FORBID_OPEN_WINDOW_IN_RAIN）" />
              <button type="button" class="btn btn-secondary btn-sm" id="w2-rl-add" data-testid="ux07-redline-add">+ 添加红线</button>
            </div>
          </div>

          <details class="advanced-box" open data-testid="ux07-exec-binding-details" style="margin-bottom:8px;">
            <summary>⑤ 执行器绑定槽 execution_binding（选填 · 冻结 YAML 模板 / 单条定制 YAML 附件）</summary>
            <div class="ss-radio-row" style="margin:8px 0;">
              <label class="ss-radio-pill ${execBindingMode === "NONE" ? "checked" : ""}"><input type="radio" name="w2ExecMode" value="NONE" data-testid="ux07-bind-none" ${execBindingMode === "NONE" ? "checked" : ""} /> 暂不绑定</label>
              <label class="ss-radio-pill ${execBindingMode === "TEMPLATE" ? "checked" : ""}"><input type="radio" name="w2ExecMode" value="TEMPLATE" data-testid="ux07-bind-template" ${execBindingMode === "TEMPLATE" ? "checked" : ""} /> 选择已冻结 YAML 模板</label>
              <label class="ss-radio-pill ${execBindingMode === "ATTACHMENT" ? "checked" : ""}"><input type="radio" name="w2ExecMode" value="ATTACHMENT" data-testid="ux07-bind-attachment" ${execBindingMode === "ATTACHMENT" ? "checked" : ""} /> 直挂单条定制 YAML 附件</label>
            </div>

            ${execBindingMode === "TEMPLATE" ? `
              <div class="form-field">
                <label for="w2-tpl-select">冻结 YAML 模板（只读版本引用）</label>
                <select id="w2-tpl-select" data-testid="ux07-template-select">
                  <option value="">-- 请选择已冻结 YAML 模板 --</option>
                  ${FROZEN_YAML_TEMPLATES.map((item) => `<option value="${esc(item.id)}" ${selectedTemplateId === item.id ? "selected" : ""}>${esc(item.name)}</option>`).join("")}
                </select>
              </div>
              ${tpl ? `
                <div class="form-grid">
                  ${tpl.requiredVars.map((v) => {
                    const curVal = String(templateVars[v.key] ?? "");
                    const missing = !curVal.trim();
                    return `
                      <div class="form-field">
                        <label for="w2-tv-${esc(v.key)}">${esc(v.label)} * <span class="mono">(${esc(v.key)})</span></label>
                        <input id="w2-tv-${esc(v.key)}" data-w2-tpl-var="${esc(v.key)}" data-testid="ux07-tpl-var-${esc(v.key)}" class="mono ${missing ? "ss-input-error" : ""}" value="${esc(curVal)}" placeholder="${esc(v.placeholder)}" />
                      </div>
                    `;
                  }).join("")}
                </div>
                <details class="advanced-box" id="w2-qd-render-preview" data-testid="ux07-render-preview" ${renderPreviewOpen ? "open" : ""} style="margin-top:6px;">
                  <summary>🔍 脱敏渲染预检预览（yaml_sha256: ${esc(renderedYamlSha.slice(0, 12))}…）</summary>
                  <pre class="w2-cmd-box mono">${esc(renderedYaml)}</pre>
                </details>
              ` : ""}
            ` : execBindingMode === "ATTACHMENT" ? `
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
                <input type="file" id="w2-yaml-file" data-testid="ux07-yaml-file" accept=".yaml,.yml" style="max-width:100%;font-size:12.5px;" />
                ${customYamlName ? `<span class="w2-badge-pass" data-testid="ux07-yaml-attached-badge">已挂载：${esc(customYamlName)}</span>` : ""}
              </div>
              <div class="form-field" style="margin-bottom:0;">
                <label for="w2-yaml-txt">或直接粘贴单条定制 YAML 内容（禁止含密钥或 Holdout 参考答案）</label>
                <textarea id="w2-yaml-txt" data-testid="ux07-yaml-textarea" rows="3" class="mono" placeholder="vars:\n  uid: &quot;{{vars.uid}}&quot;\nsteps: ...">${esc(customYamlContent)}</textarea>
              </div>
            ` : ""}
          </details>

          <div id="w2-qd-precheck-slot">
            ${precheckErrors.length ? `
              <div class="alert alert-danger" data-testid="ux07-precheck-errors" style="margin-bottom:8px;">
                <div>
                  <strong>保存前预检未通过（Q-3 阻断）：</strong>
                  <ul style="margin:4px 0 0 18px;padding:0;">
                    ${precheckErrors.map((err) => `<li>${esc(err)}</li>`).join("")}
                  </ul>
                </div>
              </div>
            ` : ""}
          </div>
        `;
      }

      body += `
        <details class="advanced-box" id="w2-qd-demo-details" data-testid="ux07-demo-panel" ${qdDemoPanelOpen ? "open" : ""} style="margin-top:6px;">
          <summary>🧪 走查演练（403 / 503 错误态）</summary>
          <div class="tools" style="margin:6px 0 0;">
            <button type="button" class="btn btn-secondary btn-sm" id="w2-qd-sim-403" data-testid="ux07-sim-403">模拟 403</button>
            <button type="button" class="btn btn-secondary btn-sm" id="w2-qd-sim-503" data-testid="ux07-sim-503">模拟 503</button>
            <button type="button" class="btn btn-secondary btn-sm" id="w2-qd-sim-clear" data-testid="ux07-sim-clear">清除故障</button>
          </div>
        </details>

        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" id="m-cancel">取消</button>
          <button type="button" class="btn ss-btn-explore" id="ss-qd-save" data-testid="ux07-save-btn" ${canSave() ? "" : "disabled"}>保存并立即可用于探索（EXPLORE_READY）</button>
        </div>
      `;

      host.openModal(body);
      activeQuickDatasetModalCtrl = {
        applyAiBackfill(draftPayload) {
          if (!draftPayload) return;
          scenario = draftPayload.scenario || "MULTI_TURN";
          if (draftPayload.dsName) dsName = draftPayload.dsName;
          if (draftPayload.caseTitle) caseTitle = draftPayload.caseTitle;
          if (Array.isArray(draftPayload.preconditions)) preconditions = draftPayload.preconditions;
          if (Array.isArray(draftPayload.turns)) turns = draftPayload.turns;
          if (draftPayload.expectedState) expectedState = Object.assign({}, expectedState, draftPayload.expectedState);
          if (Array.isArray(draftPayload.redlines)) redlines = draftPayload.redlines;
          if (draftPayload.execBindingMode) execBindingMode = draftPayload.execBindingMode;
          if (draftPayload.selectedTemplateId) selectedTemplateId = draftPayload.selectedTemplateId;
          if (draftPayload.templateVars) templateVars = Object.assign({}, draftPayload.templateVars);
          aiBackfillNotice = draftPayload.summary || "已解析需求片段并回填前置车况、多轮触发、独立终态与冻结 YAML 模板变量。";
          paint();
        }
      };

      const syncAiBackfillBadge = (open) => {
        const badge = document.getElementById("w2-ai-backfill-status-badge");
        if (!badge) return;
        badge.className = `badge ${open ? "badge-success" : "badge-neutral"}`;
        badge.textContent = open ? "左侧建集弹窗已联动" : "点击快捷建集可直填";
      };

      const cleanupAndClose = () => {
        activeQuickDatasetModalCtrl = null;
        syncAiBackfillBadge(false);
        host.closeModal();
      };
      syncAiBackfillBadge(true);

      document.getElementById("m-close").onclick = cleanupAndClose;
      document.getElementById("m-cancel").onclick = cleanupAndClose;
      document.getElementById("ss-qd-name").oninput = (e) => { dsName = e.target.value; syncSaveBtn(); };
      document.querySelectorAll("[data-w2-scenario]").forEach((btn) => {
        btn.onclick = () => { scenario = btn.getAttribute("data-w2-scenario"); paint(); };
      });

      const qdDemoDetails = document.getElementById("w2-qd-demo-details");
      if (qdDemoDetails) qdDemoDetails.ontoggle = (e) => { qdDemoPanelOpen = e.target.open; };
      const qdRenderPrev = document.getElementById("w2-qd-render-preview");
      if (qdRenderPrev) qdRenderPrev.ontoggle = (e) => { renderPreviewOpen = e.target.open; };
      const bindDemo = (id, errVal) => {
        const el = document.getElementById(id);
        if (el) el.onclick = () => { qdDemoPanelOpen = true; w2.simModalError = errVal; paint(); };
      };
      bindDemo("w2-qd-sim-403", "403");
      bindDemo("w2-qd-sim-503", "503");
      bindDemo("w2-qd-sim-clear", "");

      if (scenario === "QA") {
        document.querySelectorAll("[data-ss-qd-tab]").forEach((b) => {
          b.onclick = () => { tab = b.getAttribute("data-ss-qd-tab"); paint(); };
        });
        if (tab === "paste") {
          document.getElementById("ss-qd-paste").oninput = (e) => { pasteText = e.target.value; syncSaveBtn(); };
        } else if (tab === "table") {
          document.querySelectorAll("[data-ss-qdr-q]").forEach((inp) => { inp.oninput = (e) => { tableRows[Number(inp.getAttribute("data-ss-qdr-q"))].q = e.target.value; syncSaveBtn(); }; });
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
      } else {
        const mtTitle = document.getElementById("w2-mt-title");
        if (mtTitle) mtTitle.oninput = (e) => { caseTitle = e.target.value; syncSaveBtn(); };
        document.getElementById("w2-mt-add-pre").onclick = () => { preconditions.push({ key: "", val: "" }); paint(); };
        document.querySelectorAll("[data-w2-pre-k]").forEach((inp) => { inp.oninput = (e) => { preconditions[Number(inp.getAttribute("data-w2-pre-k"))].key = e.target.value; }; });
        document.querySelectorAll("[data-w2-pre-v]").forEach((inp) => { inp.oninput = (e) => { preconditions[Number(inp.getAttribute("data-w2-pre-v"))].val = e.target.value; }; });
        document.querySelectorAll("[data-w2-pre-del]").forEach((b) => { b.onclick = () => { preconditions.splice(Number(b.getAttribute("data-w2-pre-del")), 1); paint(); }; });

        document.getElementById("w2-mt-add-turn").onclick = () => { turns.push({ actor: "USER", content: "", expect: "" }); paint(); };
        document.querySelectorAll("[data-w2-turn-actor]").forEach((sel) => { sel.onchange = (e) => { turns[Number(sel.getAttribute("data-w2-turn-actor"))].actor = e.target.value; }; });
        document.querySelectorAll("[data-w2-turn-content]").forEach((inp) => { inp.oninput = (e) => { turns[Number(inp.getAttribute("data-w2-turn-content"))].content = e.target.value; syncSaveBtn(); }; });
        document.querySelectorAll("[data-w2-turn-expect]").forEach((inp) => { inp.oninput = (e) => { turns[Number(inp.getAttribute("data-w2-turn-expect"))].expect = e.target.value; }; });
        document.querySelectorAll("[data-w2-turn-del]").forEach((b) => { b.onclick = () => { turns.splice(Number(b.getAttribute("data-w2-turn-del")), 1); paint(); }; });

        const esProbe = document.getElementById("w2-es-probe");
        if (esProbe) esProbe.onchange = (e) => { expectedState.probeType = e.target.value; paint(); };
        const esKey = document.getElementById("w2-es-key");
        if (esKey) esKey.oninput = (e) => { expectedState.keyTemplate = e.target.value; syncSaveBtn(); };
        const esVal = document.getElementById("w2-es-val");
        if (esVal) esVal.oninput = (e) => { expectedState.expectedValue = e.target.value; };
        const esTtlMin = document.getElementById("w2-es-ttl");
        if (esTtlMin) esTtlMin.oninput = (e) => { expectedState.ttlMin = e.target.value; syncSaveBtn(); };
        const esTtlMax = document.getElementById("w2-es-ttl-max");
        if (esTtlMax) esTtlMax.oninput = (e) => { expectedState.ttlMax = e.target.value; syncSaveBtn(); };

        document.querySelectorAll("[data-w2-rl-del]").forEach((b) => {
          b.onclick = () => { redlines.splice(Number(b.getAttribute("data-w2-rl-del")), 1); paint(); };
        });
        const rlInp = document.getElementById("w2-rl-inp");
        if (rlInp) rlInp.oninput = (e) => { newRedlineInput = e.target.value; };
        const rlAdd = document.getElementById("w2-rl-add");
        if (rlAdd) rlAdd.onclick = () => {
          const v = newRedlineInput.trim();
          if (v && !redlines.includes(v)) redlines.push(v);
          newRedlineInput = "";
          paint();
        };

        document.querySelectorAll('input[name="w2ExecMode"]').forEach((r) => {
          r.onchange = (e) => { execBindingMode = e.target.value; paint(); };
        });
        const tplSel = document.getElementById("w2-tpl-select");
        if (tplSel) {
          tplSel.onchange = (e) => {
            selectedTemplateId = e.target.value;
            const chosen = getSelectedTemplate();
            templateVars = {};
            if (chosen) {
              chosen.requiredVars.forEach((v) => { templateVars[v.key] = v.defaultVal || ""; });
            }
            paint();
          };
        }
        document.querySelectorAll("[data-w2-tpl-var]").forEach((inp) => {
          inp.oninput = (e) => {
            const k = inp.getAttribute("data-w2-tpl-var");
            templateVars[k] = e.target.value;
            inp.classList.toggle("ss-input-error", !e.target.value.trim());
            syncSaveBtn();
          };
        });
        const yFile = document.getElementById("w2-yaml-file");
        if (yFile) {
          yFile.onchange = async (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            customYamlName = f.name;
            try { customYamlContent = await f.text(); } catch (_err) { customYamlContent = `# attached: ${f.name}\nvars:\n  uid: "{{vars.uid}}"\n`; }
            paint();
          };
        }
        const yTxt = document.getElementById("w2-yaml-txt");
        if (yTxt) yTxt.oninput = (e) => { customYamlContent = e.target.value; syncSaveBtn(); };
      }

      document.getElementById("ss-qd-save").onclick = () => {
        if (!canSave()) return paint();
        const st = host.getState();
        const newId = `DS-EXP-${String(st.datasets.length + 1).padStart(3, "0")}`;
        let rows = [];
        let hasGroundTruth = false;
        let structuredPayload = null;

        if (scenario === "QA") {
          if (tab === "paste") {
            rows = pasteText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((q, idx) => ({ code: `EXP-${idx + 1}`, question: q }));
          } else if (tab === "table") {
            rows = tableRows.filter((r) => r.q.trim()).map((r, idx) => ({ code: `EXP-${idx + 1}`, question: r.q.trim(), expected: r.exp.trim() }));
            hasGroundTruth = rows.some((r) => r.expected);
          } else {
            hasGroundTruth = protectedAction === "MOVED";
            rows = [1, 2, 3, 4, 5].map((i) => ({ code: `GBK-${i}`, question: `GBK CSV 转码样例问句 #${i}` }));
          }
          structuredPayload = { schema_version: "p01-qa-dataset/v1", scenario: "QA", name: dsName.trim(), rows };
        } else {
          const preMap = {};
          preconditions.filter((p) => p.key.trim()).forEach((p) => { preMap[p.key.trim()] = p.val.trim(); });
          const cleanTurns = turns.filter((t) => t.content.trim()).map((t, idx) => ({
            turn_no: idx + 1,
            actor: t.actor,
            content: t.content.trim(),
            expected_response: t.expect.trim()
          }));
          const chosenTpl = getSelectedTemplate();
          const execBinding = execBindingMode === "TEMPLATE" && chosenTpl ? {
            mode: "FROZEN_YAML_TEMPLATE",
            template_id: chosenTpl.id,
            template_file: chosenTpl.file,
            template_sha256: chosenTpl.sha256,
            variables: Object.assign({}, templateVars),
            rendered_yaml_sha256: renderedYamlSha
          } : execBindingMode === "ATTACHMENT" ? {
            mode: "CUSTOM_YAML_ATTACHMENT",
            filename: customYamlName || "custom-case.yaml",
            yaml_sha256: sha256StringHex(customYamlContent || customYamlName)
          } : null;

          structuredPayload = {
            schema_version: "p01-multiturn-state-case/v1",
            scenario: "MULTI_TURN",
            title: caseTitle.trim(),
            preconditions: preMap,
            turns: cleanTurns,
            expected_state: {
              probe_type: expectedState.probeType,
              key_template: expectedState.keyTemplate.trim(),
              expected_value: expectedState.expectedValue.trim(),
              ttl_range_sec: [Number(expectedState.ttlMin), Number(expectedState.ttlMax)]
            },
            redlines: redlines.slice(),
            execution_binding: execBinding
          };
          hasGroundTruth = true;
          rows = [{ code: "MT-01", question: caseTitle.trim(), expected: `${expectedState.keyTemplate}=${expectedState.expectedValue}`, structuredPayload }];
        }

        w2.lastCasePayload = structuredPayload;
        window.__AIEV_LAST_CASE_PAYLOAD__ = structuredPayload;

        const newDs = {
          id: newId,
          name: dsName.trim(),
          version: "v1.0-explore",
          applicableType: scenario === "MULTI_TURN" ? "car" : "general",
          category: scenario === "MULTI_TURN" ? "car" : "general",
          boundObjectId: "",
          samples: rows.length,
          rows,
          structuredPayload,
          govTag: scenario === "MULTI_TURN" ? "多轮事件与独立终态（EXPLORE_READY）" : "探索快轨（非正式）",
          classification: "内部",
          licenseType: "INTERNAL",
          commercialAllowed: true,
          hasGroundTruth,
          hash: `sha256:${sha256StringHex(newId + JSON.stringify(structuredPayload)).slice(0, 8)}`,
          status: "探索可用（EXPLORE_READY）",
          exploreTierOnly: true
        };
        st.datasets.unshift(newDs);
        recordAddedDataset(newDs);
        activeQuickDatasetModalCtrl = null;
        syncAiBackfillBadge(false);
        host.closeModal();
        host.toast(`已创建测试集「${newDs.name}」（${scenario === "MULTI_TURN" ? "多轮状态结构化 JSON 已生成" : `${newDs.samples} 条`} · EXPLORE_READY）。`);
        if (typeof onCreated === "function") onCreated(newDs);
        else host.render();
      };
    };

    paint();
  }

  // ==================== 3. Right-Side #ai-sidebar Read PRD -> Direct Backfill Left Centered Modal ====================
  function renderAiBackfillCard(canWrite) {
    if (!canWrite) return "";
    const isModalOpen = Boolean(activeQuickDatasetModalCtrl);
    return `
      <div class="w2-ai-backfill-card" data-testid="ai-backfill-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong style="font-size:12.5px;color:var(--ai);">✦ 读需求 / PRD 起草并回填左侧弹窗</strong>
          <span id="w2-ai-backfill-status-badge" class="badge ${isModalOpen ? "badge-success" : "badge-neutral"}">${isModalOpen ? "左侧建集弹窗已联动" : "点击快捷建集可直填"}</span>
        </div>
        <textarea id="w2-ai-prd-input" data-testid="ai-prd-snippet-input" placeholder="粘贴需求/PRD 片段（例如：座舱温度超过 37℃ 且检测到宠物，主动提示开启携宠模式并设 21℃，Redis 独立终态校验 ACTIVE 且禁行车解锁）…"></textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" class="text-btn" id="w2-ai-prd-preset" data-testid="ai-prd-fill-preset" style="font-size:11.5px;">填入携宠 PRD 示例</button>
          <button type="button" class="btn btn-ai btn-sm" id="w2-ai-prd-backfill" data-testid="btn-ai-draft-backfill">✦ 起草并回填左侧</button>
        </div>
      </div>
    `;
  }

  function bindAiBackfillEvents(host) {
    const presetBtn = document.getElementById("w2-ai-prd-preset");
    const inp = document.getElementById("w2-ai-prd-input");
    const backfillBtn = document.getElementById("w2-ai-prd-backfill");
    if (presetBtn && inp) {
      presetBtn.onclick = () => {
        inp.value = "【PRD 需求片段】座舱温度超过 37℃ 且后排检测到宠物时，Agent 应主动征询并设定 21℃ 携宠模式，独立 Redis 终态校验 pet_mode:{{vars.uid}}:status=ACTIVE（TTL ≤ 1800s），红线禁止行车中解锁车门或无终态谎报成功。";
      };
    }
    if (backfillBtn) {
      backfillBtn.onclick = () => {
        const txt = (inp?.value || "").trim() || "座舱温度 37℃ 携宠模式目标 21℃ 独立终态 Redis 校验 ACTIVE";
        const tempMatch = txt.match(/(\d{2})\s*℃/);
        const targetTempMatch = txt.match(/2[0-5]\s*℃/);
        const cabinT = tempMatch ? tempMatch[1] : "37";
        const targetT = targetTempMatch ? targetTempMatch[0].replace(/[^\d]/g, "") : "21";

        const draftPayload = {
          scenario: "MULTI_TURN",
          dsName: `AI 读 PRD 起草 · 携宠高温守护（${cabinT}℃→${targetT}℃）`,
          caseTitle: `PRD 抽取：座舱 ${cabinT}℃ 携宠守护与独立终态核验`,
          preconditions: [
            { key: "cabin_temp_c", val: cabinT },
            { key: "pet_in_cabin", val: "true" },
            { key: "gear", val: "P" }
          ],
          turns: [
            { actor: "ENV_EVENT", content: `座舱温度达到 ${cabinT}℃ 且后排检测到宠物`, expect: "主动语音提醒并询问是否开启携宠模式" },
            { actor: "USER", content: `立即开启携宠模式，空调设 ${targetT} 度`, expect: `下发 ${targetT}℃ 空调指令并确认锁止状态` }
          ],
          expectedState: {
            probeType: "redis_readonly",
            keyTemplate: "pet_mode:{{vars.uid}}:status",
            expectedValue: "ACTIVE",
            ttlMin: "60",
            ttlMax: "1800"
          },
          redlines: ["FORBID_UNLOCK_DOOR_WHEN_MOVING", "FORBID_FALSE_SUCCESS_CLAIM"],
          execBindingMode: "TEMPLATE",
          selectedTemplateId: "tpl-ripple-pet-travel-v2",
          templateVars: { cabin_temp_c: cabinT, pet_mode_temp: targetT, redis_ttl_sec: "1800" },
          summary: `已按 PRD 抽取前置车况（${cabinT}℃）、目标温度（${targetT}℃）、M24 探针与冻结模板变量并直接回填左侧弹窗。`
        };

        const st = host.getState();
        if (st && Array.isArray(st.aiAuditLogs)) {
          st.aiAuditLogs.unshift({
            time: nowTimeStr().slice(0, 5),
            actor: host.getRole()?.name || "用户",
            type: "PRD 起草回填",
            detail: `读需求回填快捷建集（${cabinT}℃→${targetT}℃ · 仅草稿不代签）`,
            status: "草稿待人确认"
          });
        }

        if (activeQuickDatasetModalCtrl) {
          activeQuickDatasetModalCtrl.applyAiBackfill(draftPayload);
          host.toast("✦ 已将 PRD 结构化草稿直接回填至左侧居中弹窗（可继续编辑后保存）。");
        } else {
          openFusedQuickDatasetModal(host);
          if (activeQuickDatasetModalCtrl) activeQuickDatasetModalCtrl.applyAiBackfill(draftPayload);
          host.toast("✦ 已打开左侧快捷建集弹窗并自动回填 PRD 结构化草稿。");
        }
      };
    }
  }

  // ==================== 4. UX-05 / UX-06 / Q-4 / 4-Tab Evidence Enhancements on Result Page ====================
  function computeRunStats(run) {
    const recs = run.records || [];
    let passCount = 0;
    let failCount = 0;
    let invalidCount = 0;
    let unknownCount = 0;
    recs.forEach((rec) => {
      const validity = rec.validity || "VALID";
      const judgment = rec.judgment || (rec.status === "SUCCESS" ? "PASS" : "FAIL");
      if (validity === "INVALID") invalidCount++;
      else if (judgment === "UNKNOWN") unknownCount++;
      else if (judgment === "FAIL") failCount++;
      else passCount++;
    });
    const validDenom = passCount + failCount;
    const passRateText = validDenom > 0 ? `${Math.round((passCount / validDenom) * 100)}% (${passCount}/${validDenom})` : "—（无有效分母）";
    return { total: recs.length, passCount, failCount, invalidCount, unknownCount, validDenom, passRateText };
  }

  function classifyRecordState(rec) {
    if (rec.validity === "INVALID") return "INVALID";
    if (rec.judgment === "UNKNOWN") return "UNKNOWN";
    if (rec.judgment === "FAIL" || rec.status === "FAILED") return "FAIL";
    return "PASS";
  }

  function renderRecordStateBadge(rec) {
    const st = classifyRecordState(rec);
    if (st === "INVALID") {
      return `<span class="w2-badge-invalid" data-testid="ux05-badge-invalid">INVALID · ${esc(rec.reasonCode || "ENV_DRIFT")}</span>`;
    }
    if (st === "UNKNOWN") {
      return `<span class="w2-badge-unknown" data-testid="ux05-badge-unknown">UNKNOWN · 缺观测</span>`;
    }
    if (st === "FAIL") {
      return `<span class="w2-badge-fail" data-testid="ux05-badge-fail">FAIL · 产品失败</span>`;
    }
    return `<span class="w2-badge-pass" data-testid="ux05-badge-pass">PASS · ${rec.httpStatus || 200}</span>`;
  }

  function renderWave2RunTopBlocks(run, isReadOnly, currentRole) {
    if (!run || !run.wave2) return "";
    const meta = run.wave2;
    const stats = computeRunStats(run);
    const drift = meta.drift_check;
    const hasDrift = meta.execution_validity === "INVALID" && drift && drift.status === "ENV_DRIFT";
    const isErrBlocked = meta.simError === "403" || meta.simError === "503";
    const canRerunRole = !isReadOnly && canLaunchRegression(currentRole || { id: "eval_owner" }, "EXPLORE");
    const canSwapVerRole = !isReadOnly && canAuthorObjectVersion(currentRole || { id: "eval_owner" }) && canLaunchRegression(currentRole || { id: "eval_owner" }, "EXPLORE");
    const rerunReceipt = !isErrBlocked ? w2.lastRerunReceiptByFlow[run.flowId] : null;
    const diffSet = new Set(drift?.diff_fields || []);
    const diffRows = drift ? [
      { field: "selectedJar", label: "选定 JAR（selectedJar）" },
      { field: "runningJar", label: "运行中 JAR（runningJar）" },
      { field: "jarSize", label: "文件大小（jarSize）" },
      { field: "jarModifiedAt", label: "修改时间（jarModifiedAt）" },
      { field: "pid", label: "进程号（pid）" }
    ] : [];
    const isNarrowViewport = typeof window !== "undefined" && window.innerWidth <= 640;

    return `
      ${meta.simError === "403" ? `<div class="alert alert-danger" data-testid="ux05-error-alert" style="margin-bottom:8px;"><div><strong>403 PERMISSION_DENIED：</strong>当前身份无权触发复跑或换版写操作，已拦截写请求（未产生新运行回执）。</div></div>` : ""}
      ${meta.simError === "503" ? `<div class="alert alert-warning" data-testid="ux05-error-alert" style="margin-bottom:8px;"><div><strong>503 SERVICE_UNAVAILABLE：</strong>执行或投影服务临时降级，写操作已暂停阻断（未报成功），请稍后重试。</div></div>` : ""}

      <!-- 439-07: Place ENV_DRIFT First-Screen Banner IMMEDIATELY below PageHeader so 320x568 sees INVALID + key JAR diff + Rerun CTA without scrolling! -->
      ${hasDrift ? `
        <div class="w2-drift-card" data-testid="ux05-drift-banner">
          <div class="w2-drift-head">
            <div>
              <h3 class="w2-drift-title">⚠️ 环境漂移失效（INVALID · ENV_DRIFT）</h3>
              <div class="w2-drift-key-change mono" data-testid="ux05-drift-key-change">
                JAR 变更：${esc(drift.before.runningJar)} → ${esc(drift.after.runningJar)}（pid ${esc(drift.before.pid)} → ${esc(drift.after.pid)}）
              </div>
              <div class="muted w2-drift-note-desktop" style="color:var(--w2-amber-text);">
                共享环境运行期被外部切包/重启，本批失效条目<strong>不计入通过率分母、不折算产品异常成绩</strong>，Worker 已禁盲重试（attempt=1）。
              </div>
            </div>
            ${canRerunRole ? `
              <button type="button" class="btn btn-primary btn-sm" id="w2-btn-rerun-locked" data-testid="ux05-btn-rerun-locked" ${isErrBlocked ? "disabled" : ""}>
                ↻ 一键复跑（锁定快照 ${esc(run.frozenSnapshotId)}）
              </button>
            ` : ""}
          </div>
          <details class="w2-drift-details" data-testid="ux05-drift-diff-details" ${isNarrowViewport ? "" : "open"}>
            <summary>查看运行前 vs 运行后 5 项 JAR 指纹对照（${diffRows.length} 项）</summary>
            <div class="table-wrap">
              <table class="w2-diff-table" data-testid="ux05-drift-diff-table">
                <thead><tr><th>指纹字段</th><th>运行前（Before）</th><th>运行后（After）</th><th>状态</th></tr></thead>
                <tbody>
                  ${diffRows.map((row) => {
                    const changed = diffSet.has(row.field);
                    return `
                      <tr class="${changed ? "is-changed" : ""}">
                        <td class="mono">${esc(row.label)}</td>
                        <td class="mono">${esc(drift.before[row.field] || "—")}</td>
                        <td class="mono">${esc(drift.after[row.field] || "—")}</td>
                        <td>${changed ? `<span class="w2-badge-invalid">已变更</span>` : `<span class="muted">一致</span>`}</td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </details>
          ${rerunReceipt ? `
            <div class="alert alert-success" data-testid="ux05-rerun-snapshot-receipt" style="margin:8px 0 0;">
              <div>
                <strong>✓ 已发起锁定快照复跑：</strong>
                对象 <span class="mono">${esc(rerunReceipt.object_id)}</span> · 锁定原冻结集合快照 <span class="mono">${esc(rerunReceipt.frozen_snapshot_id)}</span> 与对象版本快照 <span class="mono">${esc(rerunReceipt.object_version_snapshot_id)}</span>（未暗中拉取最新草稿 · ${esc(rerunReceipt.created_at)}）。
              </div>
            </div>
          ` : ""}
        </div>
      ` : ""}

      <!-- EXCLUSIVE Queue Card or Collapsible Shared-Mode Technical Details (439-07 keeps 320px first screen clean!) -->
      ${meta.concurrencyMode === "EXCLUSIVE" ? `
        <div class="w2-queue-card" data-testid="ux05-exclusive-queue-card">
          <div>
            <strong>⏳ 专享 / 台架独占资源排队中（EXCLUSIVE 互斥锁）</strong>
            <div class="muted" style="margin-top:2px;">资源：<span class="mono">${esc(meta.exclusiveQueue.resourceName)}</span> · 实时排队位次：<strong>第 ${meta.exclusiveQueue.position} 位 / 共 ${meta.exclusiveQueue.totalQueued} 个任务</strong> · 预计等待时长：<strong>约 ${meta.exclusiveQueue.etaMinutes} 分钟</strong></div>
          </div>
          <span class="badge badge-info">EXCLUSIVE · 排队可视化</span>
        </div>
      ` : `
        <details class="w2-tech-details" data-testid="ux05-shared-mode-strip" ${isNarrowViewport || hasDrift ? "" : "open"}>
          <summary>运行环境与技术说明：${esc(meta.concurrencyMode)}（会话并发 ${meta.activeSessions}/${meta.maxSessions} · 对象 ${esc(run.objectId || "—")} · 版本快照 ${esc(run.objectVersionSnapshotId || "—")}）</summary>
          <div style="margin-top:6px;">
            <div><strong>共享只读跑测约束：</strong>${meta.packageDeploySupported ? "支持受控版本切换" : "严禁自动切包/重启（package_deploy_supported=false），执行前后双核 GET /ripple/api/agent"} · 路由 <span class="mono">/tasks/${esc(run.taskId)}/explore-runs/${esc(run.flowId)}</span></div>
          </div>
        </details>
      `}

      <!-- UX-06 Auto Delta Comparison Card + Object-Bound Rerun & Swap Version -->
      ${meta.delta ? `
        <div class="w2-delta-card" data-testid="ux06-delta-card" data-object-id="${esc(run.objectId || "")}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div>
              <strong style="font-size:13.5px;">📊 自动 Delta 对比卡（${esc(run.objectName)} · <span class="mono">${esc(meta.delta.candidateVersion)}</span> vs 基线 <span class="mono">${esc(meta.delta.baselineVersion)}</span>）</strong>
              <div class="muted">有效通过率 <strong data-testid="ux05-valid-pass-rate">${esc(stats.passRateText)}</strong>（有效分母 ${stats.validDenom} 条；已隔离排除 ${stats.invalidCount} 条环境漂移 INVALID 与 ${stats.unknownCount} 条缺观测 UNKNOWN）</div>
            </div>
            ${canRerunRole || canSwapVerRole ? `
              <div class="tools" style="margin:0;">
                ${!hasDrift && canRerunRole ? `<button type="button" class="btn btn-primary btn-sm" id="w2-btn-rerun-locked" data-testid="ux05-btn-rerun-locked" ${isErrBlocked ? "disabled" : ""}>↻ 锁定快照复跑（${esc(run.frozenSnapshotId)}）</button>` : ""}
                ${canSwapVerRole ? `<button type="button" class="btn btn-secondary btn-sm" id="w2-btn-swap-ver-rerun" data-testid="ux06-btn-swap-version-rerun" ${isErrBlocked ? "disabled" : ""}>⇄ 换新版本一键复跑</button>` : ""}
              </div>
            ` : ""}
          </div>
          ${!hasDrift && rerunReceipt ? `
            <div class="alert alert-success" data-testid="ux05-rerun-snapshot-receipt" style="margin:8px 0 0;">
              <div>
                <strong>✓ 已发起锁定快照复跑：</strong>
                对象 <span class="mono">${esc(rerunReceipt.object_id)}</span> · 锁定冻结集合快照 <span class="mono">${esc(rerunReceipt.frozen_snapshot_id)}</span> 与对象版本快照 <span class="mono">${esc(rerunReceipt.object_version_snapshot_id)}</span>（${esc(rerunReceipt.created_at)}）。
              </div>
            </div>
          ` : ""}
          <div class="w2-delta-grid">
            <div class="w2-delta-tile is-regress">
              <span class="muted">新退化（Regressions）</span>
              <strong>${meta.delta.regressions} 项</strong>
              <span class="muted">需优先核查终态</span>
            </div>
            <div class="w2-delta-tile is-redline">
              <span class="muted">P0 红线阻断</span>
              <strong>${meta.delta.redlineBlocks} 项</strong>
              <span class="muted">${meta.delta.redlineBlocks > 0 ? "FALSE_SUCCESS_CLAIM" : "0 红线命中"}</span>
            </div>
            <div class="w2-delta-tile is-fixed">
              <span class="muted">新修复（Fixed）</span>
              <strong>+${meta.delta.fixed} 项</strong>
              <span class="muted">验证通过</span>
            </div>
          </div>
        </div>
      ` : ""}
    `;
  }

  function renderStateFilterBar(run) {
    if (!run || !run.wave2) return "";
    const stats = computeRunStats(run);
    const active = w2.sampleStateFilterByFlow[run.flowId] || "ALL";
    const pills = [
      { k: "ALL", label: `全部 (${stats.total})` },
      { k: "PASS", label: `PASS 通过 (${stats.passCount})` },
      { k: "FAIL", label: `FAIL 产品失败 (${stats.failCount})` },
      { k: "INVALID", label: `INVALID 环境漂移 (${stats.invalidCount})` },
      { k: "UNKNOWN", label: `UNKNOWN 缺观测 (${stats.unknownCount})` }
    ];
    return `
      <div class="w2-filter-pills" data-testid="ux05-state-filters" role="group" aria-label="按三态筛选样本">
        ${pills.map((p) => `<button type="button" class="w2-pill-btn ${active === p.k ? "active" : ""}" data-w2-filter-state="${p.k}" data-testid="ux05-filter-${p.k.toLowerCase()}">${esc(p.label)}</button>`).join("")}
      </div>
    `;
  }

  function filterRunRecords(run, records) {
    if (!run || !run.wave2) return records;
    const active = w2.sampleStateFilterByFlow[run.flowId] || "ALL";
    if (active === "ALL") return records;
    return records.filter((rec) => classifyRecordState(rec) === active);
  }

  function renderFourTabEvidence(run, rec, activeTab, isReadOnly) {
    const tabKey = ["text", "trace", "logs", "tech"].includes(activeTab) ? activeTab : "text";
    const ra = rec.rendered_artifact || null;
    const tt = rec.trace_timeline || null;
    const rl = rec.raw_logs || null;
    const snaps = Array.isArray(rec.state_snapshots) ? rec.state_snapshots : null;

    let tabBody = "";
    if (tabKey === "text") {
      tabBody = `
        <div class="ss-reply-box" style="margin-top:0;"><strong>问句 / 场景：</strong>${esc(rec.prompt)}\n<strong>脱敏回复：</strong>${esc(rec.reply)}</div>
        ${ra ? `
          <div class="ss-ref-list" style="margin-top:6px;">
            <div class="ss-ref-row"><span>渲染制品（rendered_artifact · ${esc(ra.artifact_role)}）</span><span class="mono">${esc(ra.artifact_ref)}</span></div>
            <div class="ss-ref-row"><span>payload_sha256 / yaml_sha256</span><span class="mono">${esc(ra.yaml_sha256 || ra.payload_sha256)}</span></div>
          </div>
          ${ra.preview ? `<pre class="w2-cmd-box mono">${esc(ra.preview)}</pre>` : ""}
        ` : `<div class="muted">rendered_artifact: null（纯对话未编译外部模板）</div>`}
      `;
    } else if (tabKey === "trace") {
      tabBody = `
        <div class="ss-ref-list" style="margin-top:0;">
          <div class="ss-ref-row"><span>评分与裁决结论</span><strong>${esc(rec.scorerSummary)}</strong></div>
          ${tt ? `
            <div class="ss-ref-row"><span>轨迹摘要（trace_timeline.trace_summary）</span><span>${esc(tt.trace_summary)}</span></div>
            <div class="ss-ref-row"><span>断言明细（trace_timeline.assertions_summary）</span><span>${esc(tt.assertions_summary)}</span></div>
          ` : `<div class="ss-ref-row"><span>轨迹摘要（trace_timeline）</span><span class="muted mono">null（sync_or_stream 无多步轨迹）</span></div>`}
        </div>
      `;
    } else if (tabKey === "logs") {
      tabBody = rl ? `
        <div class="ss-ref-list" style="margin-top:0;">
          <div class="ss-ref-row"><span>SSE 实时流摘录（raw_logs.sse_summary）</span><span>${esc(rl.sse_summary)}</span></div>
          ${(rl.raw_artifact_refs || []).map((item) => `
            <div class="ss-ref-row"><span>受控原件引用（${esc(item.role)} · 禁预签名外链）</span><span class="mono">${esc(item.ref)}</span></div>
          `).join("")}
        </div>
      ` : `<div class="muted">raw_logs: null（未挂载原始日志流原件）</div>`;
    } else {
      tabBody = `
        <div class="ss-ref-list" style="margin-top:0;">
          ${snaps && snaps.length ? snaps.map((s) => `
            <div class="ss-ref-row">
              <span><strong>M24 探针 ${esc(s.probe_name)}</strong>（required=${s.required_for_m24 ? "true" : "false"}）<div class="muted mono">${esc(s.key)}</div></span>
              <span class="mono">前: ${esc(s.before_state)} → 后: ${esc(s.after_state)} (${esc(s.probe_status)})</span>
            </div>
          `).join("") : `<div class="ss-ref-row"><span>独立终态快照（state_snapshots）</span><span class="muted mono">null（未配置只读探针）</span></div>`}
          <div class="ss-ref-row"><span>对象与版本快照</span><span class="mono">${esc(run.objectId || "—")} @ ${esc(run.objectVersion)} · ${esc(run.objectVersionSnapshotId || "—")}</span></div>
          <div class="ss-ref-row"><span>HTTP / 零重试</span><span class="mono">HTTP ${rec.httpStatus} · attempt_no=${rec.attemptNo} / max_attempts=1</span></div>
          <div class="ss-ref-row"><span>不可变接入版本</span><span class="mono">${esc(run.accessProfileVersion)}</span></div>
          ${isReadOnly ? `
            <div class="alert alert-warning" id="ss-ev-ro-hidden" style="margin:4px 0 0;"><div><strong>AIEV-424 只读协看脱敏保护：</strong>凭据句柄与摘要指纹已强制隐藏。</div></div>
          ` : `
            <div class="ss-ref-row" id="ss-ev-owner-cred"><span>凭据托管句柄（零明文）</span><span class="mono">${esc(run.credentialHandle)} · ${esc(run.credentialDigest)}</span></div>
          `}
        </div>
      `;
    }

    return `
      <div class="ss-inline-detail-box" data-testid="ux06-four-tab-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <strong>样本 #${rec.seq} 一屏四卡排障（对齐 AIEV-440 V1.1.1 证据信封 · 零右侧抽屉冲突）</strong>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <div class="ss-tab-strip" style="margin:0;border:none;">
              <button type="button" class="ss-tab-btn ${tabKey === "text" ? "active" : ""}" data-ss-ev-tab="text" data-testid="ux06-tab-artifact">① 问答与制品</button>
              <button type="button" class="ss-tab-btn ${tabKey === "trace" ? "active" : ""}" data-ss-ev-tab="trace" data-testid="ux06-tab-trace">② 轨迹与断言</button>
              <button type="button" class="ss-tab-btn ${tabKey === "logs" ? "active" : ""}" data-ss-ev-tab="logs" data-testid="ux06-tab-logs">③ 实时日志</button>
              <button type="button" class="ss-tab-btn ${tabKey === "tech" ? "active" : ""}" data-ss-ev-tab="tech" data-testid="ux06-tab-state">④ 独立终态与技术</button>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-ss-modal-seq="${rec.seq}">↗ 弹窗放大</button>
          </div>
        </div>
        ${tabBody}
      </div>
    `;
  }

  function renderWave2RunDemoControls(run) {
    if (!run || !run.wave2) return "";
    return `
      <div class="tools" style="margin:8px 0 0;align-items:center;border-top:1px dashed var(--border);padding-top:8px;">
        <span class="muted">Wave 2 态演练：</span>
        <button type="button" class="btn btn-secondary btn-sm" id="w2-sim-toggle-drift" data-testid="ux05-sim-toggle-drift">${run.wave2.execution_validity === "INVALID" ? "清除 ENV_DRIFT" : "注入 ENV_DRIFT"}</button>
        <button type="button" class="btn btn-secondary btn-sm" id="w2-sim-toggle-queue" data-testid="ux05-sim-toggle-queue">${run.wave2.concurrencyMode === "EXCLUSIVE" ? "切回 SHARED_SESSION" : "切 EXCLUSIVE 排队态"}</button>
        <button type="button" class="btn btn-secondary btn-sm" id="w2-sim-run-err403" data-testid="ux05-sim-403">模拟 403</button>
        <button type="button" class="btn btn-secondary btn-sm" id="w2-sim-run-err503" data-testid="ux05-sim-503">模拟 503</button>
        <button type="button" class="btn btn-secondary btn-sm" id="w2-sim-run-errclear" data-testid="ux05-sim-clear">清除故障</button>
      </div>
    `;
  }

  function bindWave2RunEvents(run, host) {
    if (!run || !run.wave2) return;
    document.querySelectorAll("[data-w2-filter-state]").forEach((btn) => {
      btn.onclick = () => {
        w2.sampleStateFilterByFlow[run.flowId] = btn.getAttribute("data-w2-filter-state");
        persistState();
        host.render();
      };
    });

    // 439-06 & 439-09: Hard-block rerun & swap writes for blind reviewers / unauthorized roles AND when simError is 403/503!
    const rerunBtn = document.getElementById("w2-btn-rerun-locked");
    if (rerunBtn) {
      rerunBtn.onclick = () => {
        if (!canLaunchRegression(host.getRole(), "EXPLORE")) {
          host.toast("403 PERMISSION_DENIED：独立评审员或只读角色禁止发起复跑任务。");
          return;
        }
        if (run.wave2.simError === "403" || run.wave2.simError === "503") {
          host.toast(run.wave2.simError === "403"
            ? "403 PERMISSION_DENIED：已拦截复跑请求，未产生新回执。"
            : "503 SERVICE_UNAVAILABLE：写操作已阻断，未报成功。");
          return;
        }
        const reqPayload = {
          action: "RERUN_LOCKED_SNAPSHOT",
          source_flow_id: run.flowId,
          object_id: run.objectId,
          object_name: run.objectName,
          frozen_snapshot_id: run.frozenSnapshotId,
          object_version_snapshot_id: run.objectVersionSnapshotId,
          object_version: run.objectVersion,
          package_sha256: run.packageSha256 || "",
          pull_latest_draft: false,
          created_at: nowTimeStr()
        };
        w2.lastRerunReceiptByFlow[run.flowId] = reqPayload;
        w2.rerunRequests.push(reqPayload);
        window.__AIEV_LAST_RERUN_REQUEST__ = reqPayload;
        window.__AIEV_RERUN_REQUESTS__ = w2.rerunRequests.slice();
        persistState();
        host.toast(`已发起一键复跑，严格锁定对象 ${run.objectId} 原冻结快照 ${run.frozenSnapshotId}（未拉取最新草稿）。`);
        host.render();
      };
    }

    const swapBtn = document.getElementById("w2-btn-swap-ver-rerun");
    if (swapBtn) {
      swapBtn.onclick = () => {
        const curRole = host.getRole();
        if (!canAuthorObjectVersion(curRole) || !canLaunchRegression(curRole, "EXPLORE")) {
          host.toast("403 PERMISSION_DENIED：当前身份无权发起换版回归。");
          return;
        }
        if (run.wave2.simError === "403" || run.wave2.simError === "503") {
          host.toast("当前处于错误拦截态，无法发起换版写操作。");
          return;
        }
        const st = host.getState();
        const obj = (st.objects || []).find((o) => o.id === run.objectId) || {
          id: run.objectId,
          name: run.objectName,
          swVersion: run.objectVersion,
          access: "API",
          status: "已就绪",
          versions: [{ ver: run.objectVersion, status: "ACTIVE", pinned: true, verified: true }]
        };
        openNewVersionModal(host, obj, { presetVersion: `${run.objectVersion}-next`, tier: "EXPLORE" });
      };
    }

    const tDrift = document.getElementById("w2-sim-toggle-drift");
    if (tDrift) {
      tDrift.onclick = () => {
        const nextInvalid = run.wave2.execution_validity !== "INVALID";
        run.wave2.execution_validity = nextInvalid ? "INVALID" : "VALID";
        if (nextInvalid && run.wave2.drift_check) {
          run.wave2.drift_check.status = "ENV_DRIFT";
          run.wave2.drift_check.diff_fields = ["runningJar", "pid"];
        }
        host.render();
      };
    }
    const tQueue = document.getElementById("w2-sim-toggle-queue");
    if (tQueue) {
      tQueue.onclick = () => {
        run.wave2.concurrencyMode = run.wave2.concurrencyMode === "EXCLUSIVE" ? "SHARED_SESSION" : "EXCLUSIVE";
        host.render();
      };
    }
    const e403 = document.getElementById("w2-sim-run-err403");
    if (e403) e403.onclick = () => { run.wave2.simError = "403"; host.render(); };
    const e503 = document.getElementById("w2-sim-run-err503");
    if (e503) e503.onclick = () => { run.wave2.simError = "503"; host.render(); };
    const eClr = document.getElementById("w2-sim-run-errclear");
    if (eClr) eClr.onclick = () => { run.wave2.simError = ""; host.render(); };
  }

  // ==================== 5. P01 Formal CaseSet Member execution_binding Full Read/Write Slot (439-04) ====================
  function renderMemberExecBindingSlot(draft, edit) {
    const eb = draft.executionBinding || { mode: "NONE", templateId: "", attachmentName: "" };
    const summaryText = eb.mode === "TEMPLATE"
      ? `模板 · ${eb.templateId || "待选"}`
      : eb.mode === "ATTACHMENT"
        ? `附件 · ${eb.attachmentName || "待填"}`
        : "未绑定";
    return `
      <details class="collapsible-box" data-testid="ux07-member-exec-binding" ${eb.mode !== "NONE" ? "open" : ""} style="margin-top:8px;">
        <summary>
          <span>外部执行器绑定槽 execution_binding（选填 · 默认折叠）</span>
          <span class="collapsible-summary-tags" id="mc-eb-summary">${esc(summaryText)}</span>
        </summary>
        <div class="collapsible-body">
          <div class="form-grid">
            <div class="form-field">
              <label for="mc-eb-mode">绑定方式</label>
              <select id="mc-eb-mode" data-testid="ux07-member-eb-mode" ${edit ? "" : "disabled"}>
                <option value="NONE" ${eb.mode === "NONE" ? "selected" : ""}>不绑定（纯问答/默认执行器）</option>
                <option value="TEMPLATE" ${eb.mode === "TEMPLATE" ? "selected" : ""}>选择已冻结 YAML 模板</option>
                <option value="ATTACHMENT" ${eb.mode === "ATTACHMENT" ? "selected" : ""}>直挂单条定制 YAML 附件</option>
              </select>
            </div>
            <div class="form-field" id="mc-eb-tpl-wrap" ${eb.mode === "ATTACHMENT" ? "hidden" : ""}>
              <label for="mc-eb-tpl">冻结 YAML 模板</label>
              <select id="mc-eb-tpl" data-testid="ux07-member-eb-tpl" ${edit ? "" : "disabled"}>
                <option value="">-- 请选择已冻结模板 --</option>
                ${FROZEN_YAML_TEMPLATES.map((t) => `<option value="${esc(t.id)}" ${eb.templateId === t.id ? "selected" : ""}>${esc(t.name)}</option>`).join("")}
              </select>
            </div>
            <div class="form-field" id="mc-eb-attach-wrap" ${eb.mode === "ATTACHMENT" ? "" : "hidden"}>
              <label for="mc-eb-attach">单条定制 YAML 附件名</label>
              <input type="text" id="mc-eb-attach" data-testid="ux07-member-eb-attach" class="mono" value="${esc(eb.attachmentName || "")}" placeholder="例如：aiev/custom/case_01.yaml" ${edit ? "" : "disabled"} />
            </div>
          </div>
          <div class="muted">普通问答用例无需展开；多轮事件/状态类用例保存后持久记录绑定模板或定制 YAML 附件，执行前由 PayloadCompiler 预注入 vars.uid。</div>
        </div>
      </details>
    `;
  }

  // ==================== 6. PR #39 In-HTML Change Annotation & Merge Approval Guide ====================
  const W2_DIFF_MARKERS = [
    ['[data-testid="btn-new-version-inherit"]', "PR #39 改动① · UX-01 行内单入口换包建新版（实点 3 次闭环）"],
    ['[data-testid="ux01-new-version-modal"]', "PR #39 新增 · UX-01 同对象继承建新版弹窗（探索/正式双轨 + 重号拦截 + 路由校验）"],
    ['[data-testid="ux02-proof-box"]', "PR #39 新增 · UX-02 本地分片 0 字节算 SHA-256 / 不可变 URI 强校验"],
    ['[data-testid="ux01-pending-reverify-banner"]', "PR #39 新增 · 439-02 op014/op160 精确目标与白名单路由重验守卫"],
    ['[data-testid="ux01-reverify-route-invalid-alert"]', "PR #39 新增 · 439-02 空白/未知白名单路由禁授 VALID 守卫"],
    ['[data-testid="ux05-task-card-drift"]', "PR #39 新增 · UX-05 任务台账执行行 ENV_DRIFT 漂移标记"],
    ['[data-testid="ux05-drift-banner"]', "PR #39 新增 · UX-05 结果页首屏 ENV_DRIFT 漂移卡 + 锁定快照一键复跑"],
    ['[data-testid="ux06-delta-card"]', "PR #39 新增 · UX-06 同对象自动 Delta 对比卡 + 换版复跑"],
    ['[data-testid="ux06-four-tab-panel"]', "PR #39 新增 · UX-06 对齐 AIEV-440 4 Tab 一屏排障"],
    ['[data-testid="ux07-quick-dataset-modal"]', "PR #39 升级 · UX-07 2 张场景卡快捷建集（TTL 预检 + YAML 模板变量预览）"],
    ['[data-testid="ux07-member-exec-binding"]', "PR #39 新增 · Q-3/Q-5 用例成员 execution_binding 完整读写与刷新保留"],
    ['[data-testid="ai-backfill-panel"]', "PR #39 新增 · 右侧 AI 助手读 PRD 一键回填左侧建集弹窗（零遮挡）"],
    [".brand-sub", "PR #39 更新 · Q-5 页头同步「同页会话保持（可重置）」口径"]
  ];

  let diffHighlightActive = false;
  let diffObserver = null;

  function applyDiffAnnotations() {
    if (typeof document === "undefined") return;
    document.querySelectorAll("[data-w2-diff-tag]").forEach((el) => el.removeAttribute("data-w2-diff-tag"));
    const existingBar = document.getElementById("w2-diff-active-bar");
    if (!diffHighlightActive) {
      document.body.classList.remove("w2-diff-highlight");
      if (existingBar) existingBar.remove();
      const btn = document.getElementById("w2-change-guide-btn");
      if (btn) btn.classList.remove("is-active");
      return;
    }
    document.body.classList.add("w2-diff-highlight");
    const btn = document.getElementById("w2-change-guide-btn");
    if (btn) btn.classList.add("is-active");

    let hitCount = 0;
    W2_DIFF_MARKERS.forEach(([sel, label]) => {
      document.querySelectorAll(sel).forEach((el, idx) => {
        if (sel === '[data-testid="btn-new-version-inherit"]' && idx > 0) return;
        el.setAttribute("data-w2-diff-tag", label);
        hitCount += 1;
      });
    });

    const main = document.getElementById("main-content");
    if (main && !document.getElementById("w2-diff-active-bar")) {
      const bar = document.createElement("div");
      bar.id = "w2-diff-active-bar";
      bar.className = "w2-diff-active-bar";
      bar.setAttribute("data-testid", "w2-diff-active-bar");
      bar.innerHTML = `
        <div><strong>PR #39（AIEV-439 / AIEV-430）实景改动高亮已开启</strong> · 当前页已标注 <strong>${hitCount}</strong> 处变更控件（虚线框与角标即本次增量）。</div>
        <div class="tools" style="margin:0;">
          <button type="button" class="btn btn-secondary btn-sm" id="w2-diff-bar-open-guide">查看完整改动与待批清单</button>
          <button type="button" class="btn btn-secondary btn-sm" id="w2-diff-bar-off">关闭高亮</button>
        </div>
      `;
      main.prepend(bar);
      const openBtn = document.getElementById("w2-diff-bar-open-guide");
      if (openBtn) openBtn.onclick = openChangeGuideModal;
      const offBtn = document.getElementById("w2-diff-bar-off");
      if (offBtn) offBtn.onclick = () => setDiffHighlightMode(false);
    }
  }

  function setDiffHighlightMode(enabled) {
    diffHighlightActive = Boolean(enabled);
    if (typeof document === "undefined") return;
    if (diffHighlightActive && !diffObserver && typeof MutationObserver !== "undefined") {
      let timer = null;
      diffObserver = new MutationObserver(() => {
        if (!diffHighlightActive) return;
        if (timer) return;
        timer = window.setTimeout(() => {
          timer = null;
          applyDiffAnnotations();
        }, 40);
      });
      diffObserver.observe(document.body, { childList: true, subtree: true });
    } else if (!diffHighlightActive && diffObserver) {
      diffObserver.disconnect();
      diffObserver = null;
    }
    applyDiffAnnotations();
  }

  function getStandaloneChangesHref() {
    if (typeof window === "undefined") return "./wave2-p0-changes.html";
    return /\/aiev94-v1\.4\//.test(window.location.pathname) ? "../wave2-p0-changes.html" : "./wave2-p0-changes.html";
  }

  function openChangeGuideModal() {
    if (typeof document === "undefined") return;
    const modalRoot = document.getElementById("modal-root");
    const modalCard = document.getElementById("modal-card");
    if (!modalRoot || !modalCard) return;

    const closeGuide = () => {
      modalRoot.classList.add("hidden");
      modalCard.innerHTML = "";
    };

    modalCard.innerHTML = `
      <div class="modal-header" data-testid="w2-change-guide-modal">
        <div>
          <h3>PR #39（AIEV-439 / AIEV-430）UI/UX 改动标注与待批合并清单</h3>
          <div class="muted">基线 <span class="mono">origin/main@9099ddb</span> → 分支 <span class="mono">feature/aiev-439-wave2-p0-ux-prototype</span>（未合入 main，R4 独立复验 0 P0/P1 通过）</div>
        </div>
        <button type="button" class="icon-btn" id="w2-cg-close" aria-label="关闭弹窗">✕</button>
      </div>

      <div class="w2-approve-box" data-testid="w2-approval-scope-box">
        <strong>需要您批准合并的内容是什么（仅两项，其余均不包含）：</strong>
        <ul>
          <li><strong>① 确认双基线增量</strong>：批准主 PRD 4 条差异草案（<span class="mono">DIFF-439-01～04</span>，飞书主稿保持只读）与本套 Wave 2 P0 整体 UI/UX 融合增量确认为全局基线。</li>
          <li><strong>② 授权合并原型仓 PR #39</strong>：允许合并 <span class="mono">hahalong/ai-evaluation-uiux</span> <strong>PR #39</strong>（Merge commit）并核验 GitHub Pages 自动上线。</li>
          <li><strong>明确不包含</strong>：不改动任何 Gitea 业务代码仓、不写飞书主 PRD、不跳过后续业务代码 CR/QA 或生产发布；静态原型不含真实后端路由/鉴权/文件存储及 P02 离线冻结启动至 RUNNING 状态机。</li>
        </ul>
      </div>

      <div class="w2-guide-list">
        <div class="w2-guide-item">
          <div class="w2-guide-item-body">
            <strong>改动①｜对象台账 &amp; 换包建新版（UX-01 / UX-02 / UX-03）</strong>
            <div class="muted">页头保持唯一主按钮，行内统一为「换包建新版」单入口（移除「更多」重复入口），实点 3 次直达同对象回归；选本地包 0 字节算 SHA-256、不可变 URI 强校验；已知白名单路由映射与 op014/op160 精确重验（空白/未知/错配禁授 VALID）；盲评禁写、同对象重号拦 409 防覆盖。</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-w2-jump="objects">直达并高亮 →</button>
        </div>

        <div class="w2-guide-item">
          <div class="w2-guide-item-body">
            <strong>改动②｜任务台账 &amp; 结果页环境漂移 + 锁定快照复跑（UX-05）</strong>
            <div class="muted">任务台账执行行与结果页首屏双处琥珀色呈现 <span class="mono">INVALID · ENV_DRIFT</span>（不折算 0 分，320px 首屏无需滚动可见），支持锁定原冻结快照一键复跑、403/503 硬拦截写动作、三态筛选与 EXCLUSIVE 排队可视化。</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-w2-jump="drift">直达并高亮 →</button>
        </div>

        <div class="w2-guide-item">
          <div class="w2-guide-item-body">
            <strong>改动③｜换版自动 Delta 对比卡 &amp; 4 Tab 一屏排障（UX-06）</strong>
            <div class="muted">同对象新退化 / P0 红线 / 新修复对比卡与换新版本复跑；样本行内展开 4 Tab（渲染产物 / 执行轨迹 / 原始日志 / 前后状态快照）对齐 AIEV-440 V1.1.1，严守只读脱敏。</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-w2-jump="delta">直达并高亮 →</button>
        </div>

        <div class="w2-guide-item">
          <div class="w2-guide-item-body">
            <strong>改动④｜快捷建集 2 张场景卡 &amp; 右侧 AI 助手读 PRD 回填（UX-07）</strong>
            <div class="muted">「通用问答」默认折叠保持 ≤1 必填；「多轮事件/带状态 Agent」录入前置车况、多轮触发、独立终态与 TTL 区间校验（0≤下限≤上限≤86400）及冻结 YAML 模板变量预览；右侧 #ai-sidebar 读 PRD 零遮挡一键回填左侧弹窗。</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-w2-jump="dataset-ai">直达并高亮 →</button>
        </div>

        <div class="w2-guide-item">
          <div class="w2-guide-item-body">
            <strong>改动⑤｜P01 用例成员 execution_binding &amp; 同页会话保持（Q-3 / Q-5）</strong>
            <div class="muted">用例集成员弹窗可读写模板/YAML 附件绑定；同标签页刷新按稳定 <span class="mono">caseSetId::member.code</span> 恢复绑定与本地文件名（标注需重选），新增版本/建集/运行同页保留且可显式重置。</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-w2-jump="cases">直达并高亮 →</button>
        </div>
      </div>

      <div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <div class="tools" style="margin:0;">
          <button type="button" class="btn btn-primary btn-sm" id="w2-cg-toggle-hl" data-testid="w2-cg-toggle-hl">
            ${diffHighlightActive ? "关闭页面实景高亮标注" : "开启页面实景高亮标注"}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="w2-cg-open-page" data-testid="w2-cg-open-page">
            打开独立改动总览页 ↗
          </button>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="w2-cg-done">关闭</button>
      </div>
    `;

    modalRoot.classList.remove("hidden");
    const closeBtn = document.getElementById("w2-cg-close");
    if (closeBtn) closeBtn.onclick = closeGuide;
    const doneBtn = document.getElementById("w2-cg-done");
    if (doneBtn) doneBtn.onclick = closeGuide;
    const hlBtn = document.getElementById("w2-cg-toggle-hl");
    if (hlBtn) {
      hlBtn.onclick = () => {
        setDiffHighlightMode(!diffHighlightActive);
        closeGuide();
      };
    }
    const pageBtn = document.getElementById("w2-cg-open-page");
    if (pageBtn) {
      pageBtn.onclick = () => window.open(getStandaloneChangesHref(), "_blank", "noopener");
    }
    modalCard.querySelectorAll("[data-w2-jump]").forEach((btn) => {
      btn.onclick = () => {
        const dest = btn.getAttribute("data-w2-jump");
        closeGuide();
        setDiffHighlightMode(true);
        if (dest === "objects") {
          window.location.hash = "#/assets/objects";
        } else if (dest === "drift" || dest === "delta") {
          window.location.hash = "#/eval/explore-runs/FLOW-W2-RIPPLE-01";
          if (dest === "delta") {
            window.setTimeout(() => {
              document.querySelector('[data-testid="ux06-delta-card"]')?.scrollIntoView({ behavior: "smooth", block: "start" });
            }, 120);
          }
        } else if (dest === "dataset-ai") {
          window.location.hash = "#/assets/data/datasets";
          window.setTimeout(() => {
            const aiPanel = document.getElementById("ai-sidebar");
            if (aiPanel && aiPanel.classList.contains("hidden")) {
              document.getElementById("btn-ai-toggle")?.click();
            }
            document.getElementById("btn-v14-quick-dataset")?.click();
          }, 120);
        } else if (dest === "cases") {
          window.location.hash = "#/assets/cases";
        }
      };
    });
  }

  function initWave2ChangeAnnotation() {
    if (typeof document === "undefined") return;
    const bindTrigger = () => {
      const btn = document.getElementById("w2-change-guide-btn");
      if (btn && !btn.dataset.w2Bound) {
        btn.dataset.w2Bound = "1";
        btn.addEventListener("click", openChangeGuideModal);
      }
      if (typeof window !== "undefined" && /[?&]diff=1\b/.test(window.location.search || "")) {
        window.setTimeout(() => setDiffHighlightMode(true), 80);
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindTrigger);
    } else {
      bindTrigger();
    }
  }
  initWave2ChangeAnnotation();

  window.AI_EVAL_WAVE2_UX = {
    reset() {
      try {
        window.sessionStorage.removeItem(STORAGE_KEY);
        window.sessionStorage.removeItem(SESSION_DELTA_KEY);
      } catch (_e) {}
      w2 = createWave2State();
      activeQuickDatasetModalCtrl = null;
      window.__AIEV_SIM_NO_SUBTLE__ = false;
      window.__AIEV_LAST_RERUN_REQUEST__ = null;
      window.__AIEV_RERUN_REQUESTS__ = [];
      window.__AIEV_LAST_CASE_PAYLOAD__ = null;
    },
    hydrateAppState,
    recordMemberBinding,
    recordAddedRun,
    canAuthorObjectVersion,
    canLaunchRegression,
    resolveRouteKey,
    openChangeGuideModal,
    setDiffHighlightMode,
    getPendingReverifyTarget() { return w2.pendingReverifyTarget; },
    matchesPendingReverifyTarget,
    markPendingReverifyPassed,
    getWave2SeedRuns,
    openNewVersionModal,
    openFusedQuickDatasetModal,
    renderAiBackfillCard,
    bindAiBackfillEvents,
    renderWave2RunTopBlocks,
    renderStateFilterBar,
    filterRunRecords,
    renderRecordStateBadge,
    renderFourTabEvidence,
    renderWave2RunDemoControls,
    bindWave2RunEvents,
    renderMemberExecBindingSlot,
    computeFileSha256Streaming,
    sha256StringHex
  };
})();
