# 主 PRD（V1.4-R1）AIEV-429 V1.2「3 分钟自助开测」增量差异草案（只读留痕）

- **状态声明**：飞书主 PRD（`V1.4-R1`）全程保持只读不直接改写；本草案记录依据 `AIEV-429` 方案 **V1.2（`rev 4`）**（已通过 Architect 安全架构复核、PRD-UIUX-Reviewer R2 独立复验及总产品经理批准立项）所需同步的 4 项增量条款，作为合并送审包一部分留痕归档，未经最终批准不标记为已生效主 PRD 正式正文。
- **关联议题**：`AIEV-429`（总体方案 V1.2）、`AIEV-432`（高保真 UI/UX 原型增量同步与主 PRD 差异草案）、`AIEV-423 / AIEV-424`（飞书登录、全局项目视图与只读协看）、`AIEV-249`（外部执行器最小打通与零重试红线）。

---

## 一、相对主 PRD V1.4-R1 的四项增量差异条款

| 差异编号 | 主 PRD 影响章节 | V1.4-R1 原口径 | AIEV-429 V1.2 增量口径（待终审生效） | 关联原型与验收编号 |
|---|---|---|---|---|
| **`DIFF-429-01`** | §3 评测分级、§4.1 资产治理、§4.2 对象接入与任务执行 | 新项目初始工程资产与授权全为 `0`；探索评测仍共用 6 步正式向导，受制于 `QUALITY_REVIEWER` 资格签发、`BUSINESS` 负责人与需求确认、`policy.task_binding`、已发布 `suite` 及双签 `PUBLISHED` 资产门禁 | **确立「探索快轨 vs 正式认证轨」硬隔离与 6 项单人探索豁免**：<br>1. 新项目及 `AIEV-424`「未归属项目」个人槽位幂等注入 `SYSTEM_BUILTIN` 完整默认底座（执行器/适配器映射/隔离环境/`builtin-quick-probe-suite`/`engine_binding`/默认连通采集 `metric+scorer`/3 条冒烟示例集，随应用代码分发、严禁入 Alembic 迁移，严守 `INIT-04`/`INIT-06`）；<br>2. 明确标准研发/测试成员默认同持 `TECHNICAL + EVALUATOR`，单人完成探索闭环的 **6 道门禁分流**（自动绑定内置验证套件、试问成功事实放行 `ACCESS`、免 `business_owner_id` 标 `EXPLORE_SELF_INITIATED` 且豁免需求确认、本人 `EXPLORE_ONLY` 对象与本人托管凭据探索自放行且**零写 `policy` schema**、预置底座与 `RuntimeLedger` 同源读鉴权）；<br>3. 探索快捷对象标 `EXPLORE_ONLY`（免 `build_sha256` 与黑盒 5 项声明），1 分钟快捷建集锁不可变 `content_hash` 落独立状态 `EXPLORE_READY`；**`PUBLISHED` 严格独占于双签正式资产（DB `CHECK` 强验双签非空），`FORMAL` 门禁 100% 零放宽**（误用探索对象或测试集返 `409 FORMAL_ADMISSION_REQUIRED`）；探索样本硬限通用 ≤50 条、生产受限 ≤10 条且支持按固定序号升序确定性抽样（越界返 `422 EXPLORE_SCOPE_LIMIT_EXCEEDED`）。 | `/objects/connect`、P01 快捷建集抽屉、2 步探索抽屉；`AC-CS-01a/b/c`、`AC-GOV-01` |
| **`DIFF-429-02`** | §4.2 对象接入网络边界、§4.5 安全出口治理（P15） | 对象地址栏硬锁 `https://` 且缺少受控内网白名单治理机制；`/operations` 既有条件存在 `SECURITY_ADMIN \|\| TECHNICAL` 宽口径 | **建立 `SECURITY_ADMIN` 专属出口白名单与反 SSRF 三层纵深防御**：<br>1. 业务出站网络仅挂 `adapter-gateway`（**零直连 PG**）；白名单作为容器网络子集落库 `ops.egress_allowlist`（**仅支持逻辑吊销、严禁物理 `DELETE`**，不触碰 `policy` schema），经 `worker-api` 内部 HTTPS 签发下发；<br>2. **权限严格隔离**：白名单增删改查、全量规则清单及 `/operations`「安全出口策略」子 Tab 与「一键补齐默认底座」**严格锁定 `SECURITY_ADMIN` 专属权限**（绝不复用 `SECURITY_ADMIN \|\| TECHNICAL`）；普通 `TECHNICAL` 在 `/objects/connect` 仅可调单 URL 只读字符串/CIDR 匹配接口（零外连、不返回全量网段）；非 `SECURITY_ADMIN` 深链访问或 0ms 切低权角色立即隐藏入口、清空残影并回退无敏视图；<br>3. 反 SSRF 五铁律：**DNS 解析即钉死 IP**（防 Rebinding）、强制 `follow_redirects=False` 与 `trust_env=False`、不可覆盖硬黑名单（`169.254.169.254`/`127.0.0.1`/平台内部服务）、明文 `http://` 窄授权、与透明句柄双轨共存；**彻底禁止后端拉取任意 `OpenAPI URL`**，`curl` 导入仅限浏览器纯本地静态解析。 | `/operations?tab=egress`、`/objects/connect` 单 URL 校验；`AC-SEC-01`、`AC-UX-02` |
| **`DIFF-429-03`** | §4.2 凭据管理、§4.5 数据安全与 PG 权限分层 | 接入凭据仅支持手写 `secret://project/<id>/<name>`，需线下人工挂载服务器 secret 文件，前端无受控密文录入与吊销/替换闭环 | **新增非对称信封加密凭据托管与 PG Tier 1 列级物理隔离**：<br>1. 密钥物理分离：`api` 仅持封装公钥（只写不解），`adapter-gateway` 仅持解封私钥（内存解封并加入脱敏清单），`worker`/`worker-api` 零密钥；新表 `registry.managed_credential_version` 走 `INIT-07` 不可逆审计迁移，PG Tier 1 列级授权物理剥夺 `eval_api` 对密文列的 `SELECT` 权限；<br>2. **严格脱敏回显**：前端与 API 仅回显「句柄 + 更新时间 + `sha256` 摘要指纹前 8 位」，**严禁回显末 4 位明文**、永不提供「查看明文」按钮；<br>3. **吊销与替换不可变闭环**：吊销须二次确认引用版本数，生效后实时拦截返 `403 CREDENTIAL_REVOKED`；替换写入新版本并**自动派生新不可变 `access_profile` 版本**且重置右侧试问态；从「未归属项目」移交正式项目时服务端**强制剥离个人托管凭据**；<br>4. 一键试问复用 `op014`/`VALIDATION`（`max_attempts=1` + 独立轻量消费槽，严禁 `api` 同步直连外部目标），执行 R-01 四层零自动重试与双维度频控（单用户 ≤6/分、单配置 ≤3/分、并发=1）。 | `/objects/connect` 密文托管与试问台；`AC-SEC-02`、`AC-SEC-03` |
| **`DIFF-429-04`** | §4.3 运行监控与结果查看（P04 / P08）、`AIEV-424` 协看边界 | `EXPLORE` 运行受 `snapshots.py:157` 禁止写入 `results.snapshot`，缺少独立探索结果路由；结果页证据仅给 UUID 看不到正文回复；`op014` 与运行台账缺少受控轮询 | **新增独立探索结果页、受控只读证据摘要投影与轮询 `502/503` 三态**：<br>1. 独立路由 `/tasks/:taskId/explore-runs/:flowId`（顶层直出 `<PageHeader>`，顶部常驻「探索评测 · 永久非正式 · 不生成正式快照」语义徽章），保持 `results.snapshot` 零写入探索记录，并在存量任务/执行页补齐直达入口；<br>2. 新增后端受控只读证据摘要投影 API，首屏直显问句 + 脱敏正文回复（≤4096 字符）+ 耗时与终态，**严禁返回 `BLIND`/`HOLDOUT` 隐藏样本及任何密封参考列（`independent_ref`/`gold_answer_page`）**；<br>3. 严格对齐 `AIEV-424` 只读协看：被分享人可查阅首屏指标与脱敏正文，但**强制隐藏全部写操作按钮与技术证据抽屉中的凭据句柄/摘要指纹**；撤销分享后即时返 `403` 并清空数据；无权第三人统一返 `404`；<br>4. 统一沉淀 `useControlledPolling` 三态契约（活跃轮询 / 平台 `502/503` 同步暂停不推进刷新时间戳 / 业务真实终态），并拆离全站 `422 SCHEMA_INVALID` 字段级人话报错与 `DevLogin` 非敏感会话恢复。 | `/tasks`、`/tasks/:taskId/explore-runs/:flowId`；`AC-SEC-04`、`AC-UX-01`、`AC-UX-02` |

---

## 二、未变更基线声明

1. **左栏导航与 89 页整体骨架不变**：严格维持 V1.8 左栏 `4+3` 一级导航结构（工作空间 4 项 + 平台管理 3 项）与既有 89 页路由映射，不新增左栏一级入口。
2. **正式认证（`FORMAL`）治理底盘零放宽**：既有 6 步正式向导、双签冻结、`PUBLISHED` 双确认校验、`results.snapshot` 不可变快照、P14 预算与定价体系、`AIEV-249` 已冻结的 `officeagent_sse` 驱动均保持 100% 不变。
3. **主 PRD 写权限边界**：飞书主 PRD 保持只读，不直接覆盖或回写；待人类负责人批准合并送审包后，统一登记为全局基线增量依据。
