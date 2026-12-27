# 《AI 评测平台 · P02 对象接入与任务管理》详细产品需求文档（PRD · R4 唯一主文档）

> **文档编号**：`PRD-P02-BL-1.1-R4`｜**基线版本**：`P02-BL-1.1`（**R4 唯一主文档**，完整吸收 R1 总包状态迁移矩阵与 §E.3 往返提醒，**正式取代 R1 总包与 R2 成为本基线唯一主 PRD**）
> **文档状态**：**R4 修订送复审（PM R3 已通过且 P0/P1/P2=0；本版已 100% 闭环 Architect V2 全部 3 组意见并经真实 Chrome ＋ jsonschema 双重验证，送 Architect 复审并同步请 PM 增量复核）**｜批准前不称为已确认全局基线，不覆盖历史快照 `P02-BL-1.0`，不扩大 `AIEV-4 / AIEV-5` 既有 B1 开发豁免。
> **阅读配套**：本 PRD 与同批次交付的《离线审阅 HTML 版（11 张更新矢量图）》、《P02 模块独立可交互 UI/UX 原型（R4 HTML）》、《统一验收追溯矩阵 R4（260 条，新增 FE 目标页列 CSV）》、《任务挂载与接口操作映射表 R4（54+7 CSV）》及《PM＋Architect 评审意见逐条闭环矩阵》共同构成完整送复审包。

---

## 目录

- [1. 文档综述与版本基线](#1-文档综述与版本基线)
- [2. 业务背景、产品目标与模块边界](#2-业务背景产品目标与模块边界)
- [3. 全局信息架构与核心设计图谱（11 张图 ＋ 4 张完整状态迁移矩阵）](#3-全局信息架构与核心设计图谱11-张图--4-张完整状态迁移矩阵)
- [4. Part A（L1 入口与评测控制层 · AIEV-5）功能详细设计](#4-part-al1-入口与评测控制层--aiev-5功能详细设计)
- [5. Part B（L3 执行适配层含 WP-09 · AIEV-4）功能详细设计](#5-part-bl3-执行适配层含-wp-09--aiev-4功能详细设计)
- [6. Part C（L4 / L5 外部消费契约与上下游对接设计）](#6-part-cl4--l5-外部消费契约与上下游对接设计)
- [7. 非功能性需求、安全合规、后台事件与白话化报错规范](#7-非功能性需求安全合规后台事件与白话化报错规范)
- [8. 验收标准、追溯矩阵、待裁定项与风险回滚](#8-验收标准追溯矩阵待裁定项与风险回滚)

---

## 1. 文档综述与版本基线

### 1.1 文档基础信息

| 字段 | 精确内容 |
| --- | --- |
| **产品名称** | AI 评测平台（`bjev-ai-eval`） |
| **模块名称** | **P02 对象接入与任务管理**（横跨 L1 入口与评测控制层、L3 执行适配层，消费 L4/L5 外部契约） |
| **任务挂载与人类负责人** | 编制跟踪：[AIEV-131](mention://issue/01a275c6-e4b8-75dd-89bd-40f4d584c5a1)；Part A 入口与评测控制 → [AIEV-5](mention://issue/01a2356a-48dc-789b-83c7-ba682b549e6e)（Owner：龙海燕）；Part B 执行适配（含 WP-09）→ [AIEV-4](mention://issue/01a2356a-4336-7432-977f-0c4292189933)（Owner：王健）；终审批准人：龙海燕（总产品经理） |
| **权威主 PRD 基线** | AIEV-94 主 PRD V1.4-R1 定稿（`PR #6 · 08eb1728ba5c82f1658782f6727d6871127310ba`，含主稿及子文档 1/2/3） |
| **权威平台 UI/UX 基线** | `ai-evaluation-uiux` PR #9 通过 R16 独立复核精确提交 `8ba3de3a0d4d5d0e12781584721a7909701c2ee7`（89/89 页零线框高保真；PRD-UIUX-Auditor 复核评论 `01a27885-6262-7396-909e-3868023d1f49`） |
| **权威工程与接口基线** | `contracts/http/openapi.json`（OpenAPI `1.3.0-design.20261202`，154 operations，`/api/v1` + `/internal/v1`）、`docs/development-baseline/worker-architecture.md`（WA-01～WA-06）、`contracts/work-routing.json`、`contracts/states.json` |
| **数据安全级别** | 内部需求与设计规格（`INTERNAL`），不含任何生产密钥、凭据明文或真实业务数据 |

### 1.2 版本修订记录

| 版本号 | 修订日期 | 修订人 | 核心变更说明 | 评审与批准状态 |
| --- | --- | --- | --- | --- |
| `P02-BL-1.0` | 2026-12-09 | Fullstack-P02 / PM | `AIEV-40` R3 历史冻结快照（13 项需求 / 232 条原子用例），保留只读不动 | 历史快照（保留只读） |
| `P02-BL-1.1 R1` | 2026-12-15 | Product Owner | 承接 `AIEV-104` R16 完成双稿冲突清零、Part A/B/C 分层与 260 条 CSV（已由 R3 吸收取代） | 已被 R3 取代 |
| `P02-BL-1.1 R2` | 2026-12-15 | Product Owner | 升级为标准 PRD 模板并新增离线独立交互原型；经 PM 与 Architect 联合评审提出 P0/P1/P2 修订项 | 已被 R3 取代 |
| **`P02-BL-1.1 R3`** | **2026-12-15** | **Product Owner** | **合并闭环 PM（1 P0 + 4 P1 + 2 P2）与 Architect（三大组阻塞项 + 追溯/事件/授权边界）全部意见**：① `DEC-104-07` 划回 P01 资产确认，P02 第④步改为只读前置合规校验；② 逐字对齐 V1.4 §1.5 六步名与 §8.1 四大一级域导航；③ 修正独立验证清理走 `op064`（禁用用户接口 `op108`）、`EvidenceContext` 改 `FORMAL/PILOT/VALIDATION/CALIBRATION`（报告另走 `op060`）、取消即时服务端拒新与 `control.action / control.allowed_actions / epoch / raw_state`；④ 补齐 `op022` 202 异步 Receipt、`op024` 仅真实检查点＋`A8-07` 暂停/等待差异评审、`op107` 三分支核清、冻结前外部回传预核验方案及交互图 4 评分分流闭环；⑤ 补齐探索往返提醒、第⑥步三态验收与回收/Diff、业务事件机器载荷与类型化 Port 约束、PRD↔CSV 100% 真实 ID 命中、R1 四张完整状态迁移矩阵并入；⑥ 根治原型全部绕过缺陷与 320px 溢出（经真无头 Chrome 16×5 实测 0 溢出） | 已被 R4 取代（PM 已通过；Architect V2 指出 3 组残留） |
| **`P02-BL-1.1 R4`** | **2026-12-16** | **Product Owner** | **100% 闭环 Architect V2 复审全部意见（零回退 PM 已通过项）**：① 原型与正文统一实质换配重算 `configFullDigest` 失效旧试评/确认、外部回传缺有效预核验一律禁试评与冻结、启动/另起运行前实时复核对象接入就绪；② AC-09 拆分精确全等校验包/流水/核验/条目与可信示例 SHA-256、跨运行补证另起新轮清空表单＋持久化已用号台账阻断跨轮复用 `A-0012`；③ `op064Request` 严格对齐 `openapi.json`（必填 `lease_id/resource_epoch/expected_cleanup_revision/reset_evidence_refs/cleanup_evidence_ids`，删除非 Schema 字段）、`op050` 统一 `control.action + control.allowed_actions`；④ §7.2 12 项事件拆行严格对齐 `events.schema.json`（`additionalProperties: false`，零漏列/零未声明字段）并统一由 Part A 消费 `evidence.recorded` 派发；⑤ 补齐第 4 条状态线完整迁移矩阵表、修正 CSV 3 条 `op011` 用例去除 `AIEV-28` 挂载 | **当前送 Architect 复审 & PM 增量复核** |
| **`P02-BL-1.1 R4.1`** | **2026-12-16** | **Product Owner** | **仅图示可读性修订**：11 张图逐元素标注 Part A/B/C 归属；4 张时序交互图重绘放大（HTML 审阅版）；需求条款、接口、状态、事件与验收不变 | 已确认全局基线（PR #16） |
| **`P02-BL-1.1 R4.1（增补 V1.0）`** | **2026-12-22** | **Product Manager（AIEV-194）** | **正式评测对象准入门槛分级补充条款（V1.0 · 2026-12-22 20:16 龙海燕确认生效）**：在 §5.1（对象登记与治理）与 §4.5（预检与冻结）补入 `SELF_HOSTED`（默认）与 `MANAGED_BLACKBOX`（SaaS/第三方托管黑盒 5 项替代条件、防绕过审批审计、高安全红线专项逐任务特批豁免、冻结清单/P08 强制不可关闭披露及 P09 跨时间窗静默变更提示）及研发知行（OfficeAgent）多入口并存口径说明；不改既有章节编号，不修改原型与既有 CSV 结构 | **已确认全局基线（PR #22 `d6aa635`）** |
| **`P02-BL-1.1 R4.1（增补 V1.1）`** | **2026-12-23** | **Product Manager（AIEV-208）** | **外部项目接入全链路顺位 1–4 增量补充（顺位 5–6 明确暂缓未纳入）**：① §5.1 与 §4.5 在 `SELF_HOSTED` 下增补多容器制品清单摘要子模式（`ARTIFACT_BUNDLE_MANIFEST`，衔接 `AIEV-194` ②/③项、漂移重验 `REVERIFY_REQUIRED` 与 P08/P09「未源码重建」披露）；② §4.4 与 §4.5 增补外部配套仿真环境/只读快照库/模拟用户动态绑定、第②步即时横幅、第③步 100% 只读探活（含 `env_role` 匹配与在线探索阻断）及 `P04-UI-07` 真实复位留痕；③ §4.4 增补商用标准项目非商用资产硬阻断（`403`）、逐指标无真值护栏（`422`）及规则评分器参考字典任务锁版层引用；不改既有章节编号、11 张图示与 260 条旧验收 | **待龙海燕确认合并 PR** |

### 1.3 已由龙海燕批准锁定的 5 项核心裁定（直接生效）

| 裁定编号 | 主题 | 锁定口径与精确职责边界 |
| --- | --- | --- |
| **RUL-P02-01** | 两阶段收敛顺序 | 先由 `AIEV-104` 闭环 R11–R16 并通过独立复核（已完成于 `8ba3de3a`），再收敛生成 P02 唯一分层执行基线 `P02-BL-1.1`。 |
| **RUL-P02-02** | 技术分层与任务挂载 | **Part A（L1 入口与评测控制）→ `AIEV-5`（龙海燕）**；**Part B（L3 执行适配，保留 WP-09 `AIEV-25/35`）→ `AIEV-4`（王健）**；**Part C（L4/L5 外部消费契约）→ 仅定义接口边界与 `blocked_by`，实现归属 P01/P08/P13/P14/P15**，不挂入 P02 开发任务。 |
| **RUL-P02-03** | 运行暂停状态字典 | 后端 `run.state` 严格保持 V1.4 §12.3 的 **12 态**，暂停操作映射为 **`WAITING` ＋ `wait_reason=USER_PAUSED`**，前端业务态展示中文 **「已暂停」**，禁止新增冲突后端状态枚举。 |
| **DEC-104-01** | 对象接入「需重验」策略（方案 A） | 对象新版本涉及网页 DOM 变更或 API 字段变更而置为「需重验」时：**探索模式允许带警告快跑并在报告固化启动当时「接入未重验」标记（另列运行期变化与当前就绪态）；正式/专项模式强制阻断**；人工入口验证严禁替代网页/API 自动执行器验证。 |
| **DEC-104-02** | B2 持续订阅双签延续（方案 A） | B2 持续回归订阅一次双签在**同版本族补丁小版本**（如 `v2.4.1 → v2.4.2`）内延续有效；**套件、指标、预算上限、跨大版本或接入面任一变更强制重新双签**。 |
| **DEC-104-07** | 普通用例集确认利益披露（方案 A · **归属 P01 资产确认**） | **严格职责划界（闭环 `PM-P0-01`）**：该例外仅适用于 **P01 资产中心（Part C 上游）的普通用例集确认**（允许被测系统技术负责人显式披露利益关联后参与确认并自动推送质量审核人抽检复核；高安全红线专项仍强制完全回避）；**P02 任务第④步（`FE08④ / op020`）严禁王工提交确认或冻结**（与主 PRD §2.2 及 `TC-P02-03` 403 阻断 100% 一致），P02 第④步仅对引用用例集在 P01 侧的利益披露与质审抽检状态执行**只读前置合规校验**。 |
| **2026-12-22 补充条款 V1.0** | 正式评测对象准入门槛分级（`SELF_HOSTED` / `MANAGED_BLACKBOX`） | **2026-12-22 20:16 龙海燕确认生效（`AIEV-194` 双基线同步）**：仅调整正式评测的构建证明准入门槛；自研可控部署对象（`SELF_HOSTED`，默认）完整保留 ①～⑤；SaaS/第三方托管黑盒对象（`MANAGED_BLACKBOX`）不强求发布包与 `build_sha256`，改须同时满足 5 项替代条件并经审批留痕方可进入托管准入就绪态执行常规正式评测；高安全红线专项不默认放宽（须逐任务特批豁免）；冻结清单与 P08 报告强制不可关闭披露、P09 跨时间窗对比自动提示；多入口对象按入口或版本分别声明分级。详述见 §5.1 与 §4.5。 |

### 1.4 废止旧稿冲突条款对照表（零残留声明）

| 冲突项 | 已废止的 `AIEV-40 R3` / 旧 S1 表述 | `P02-BL-1.1 R3` 唯一执行口径 |
| --- | --- | --- |
| **已有记录执行容器** | 旧 S1 `§12.1` 写“已有记录建带 `run_id` 实例”；旧原型有“发起独立运行” | **严禁创建 `workflow.run` 与 `dispatch.work_attempt`**；`active_run_id=null`，以 `task_id + manifest_id + flow_id + import_verify_id` 追溯；前端隐藏运行启动按钮，后端拦截 `IMPORT_MODE_NO_DIRECT_EXECUTION / 409`。 |
| **外部回传公开接口** | 曾讨论新建 `POST /tasks/{id}/evidence-imports` | **遵循 `RUL-12`**：唯一扩展既有 **`op011 POST /api/v1/record-imports`**（保留 6 顶层字段、请求头 `Idempotency-Key`、`202` 异步受理，`record-manifest/v2`）。 |
| **私有接口路径** | 旧 S1 `§14.1` 保留 `/p02/*`；R2 误标 `POST /leases/reset` | **彻底废止 `/p02/*` 与未立项自造路径**；公开接口唯一以 `/api/v1`（154 ops）为准，内部 Worker 唯一 `/internal/v1`；受控资源复位/释放走内部 `op064` 与待差异评审确认的运维复位端点。 |
| **私有状态枚举** | R3 `§09.1` 使用 7 态方案、10 态执行、`NOT_REQUIRED`；早期原型用 `PAUSED` | **统一 V1.4 §12.3**：方案 4 态（`DRAFT/BLOCKED/READY/FROZEN`）、运行 12 态（含 `WAITING(USER_PAUSED)`）、清理 4 态（`PENDING/CLEANED/FAILED_ISOLATED/NOT_APPLICABLE`）。 |
| **B1 协作交接抽屉** | 旧 S1 `§19.12.1` 写 B1 增加完整交接抽屉 | **废止 B1 交接抽屉**：B1 仅提供基础本人待办与步骤直达；完整交接属 B2 `P12`（`FR-P12-03`）。 |
| **六步名称与导航骨架** | R3 拆出 `UI-04`；R2 偏离 V1.4 六步名称 | **逐字对齐主 PRD V1.4 §1.5 & §8.1**：四大一级域（工作概览 / 评测中心 / 资产与对象 / 平台管理）＋ 唯一六步名（**① 需求与对象 → ② 数据与评价方式 → ③ 检查与试评 → ④ 确认冻结 → ⑤ 运行与评分 → ⑥ 复核、报告与验收**）。 |
| **总体结论判定规则** | V1.3 未划界“强制失败与缺项并存” | **遵循 `RUL-13` / V1.4 §5.3**：冻结清单绑定 `verdict_rule_version`；强制失败与缺项并存先判 **`INCONCLUSIVE`（暂不能判定）** 并并列明细，补齐缺项后强制失败仍在才转 `BLOCK`；历史 V1.3 快照不回溯重算。 |

### 1.5 核心术语、统一状态字典与 A8 契约映射口径

| 术语 / 状态线 | 权威定义 / 后端枚举（严禁另造私有枚举） | 前端默认业务态中文展示 |
| --- | --- | --- |
| **完整配置摘要（`configFullDigest`）** | 规范化 JSON 计算的完整 SHA-256 哈希；前端 8 位 `configHash` 仅作展示，后台一致性/试评复用必须比对 `configFullDigest` | 页面按需展示短指纹（业务态不露底层枚举） |
| **方案状态 `plan_revision.status`** | `DRAFT` / `BLOCKED` / `READY` / `FROZEN` | 草稿 / 预检阻断 / 预检就绪 / 已冻结 |
| **运行状态 `run.state`（12 态）** | `QUEUED` / `PREPARING` / `RUNNING` / `COLLECTING` / `SCORING` / `WAITING_REVIEW` / `WAITING`（含 `wait_reason=USER_PAUSED` / 人工等待 / `BUDGET_EXHAUSTED`）/ `CANCELLING` / `RECONCILING` / `COMPLETED` / `CANCELLED` / `ERROR` | 排队中 / 准备中 / 运行中 / 采集中 / 自动评分中 / 待人工评审 / **已暂停**（或等待条件）/ 取消中 / 异常待核对 / 已完成 / 已取消 / 运行异常 |
| **清理状态 `cleanup_status`（4 态）** | `PENDING` / `CLEANED` / `FAILED_ISOLATED` / `NOT_APPLICABLE` | 待清理 / 已清理就绪 / 清理失败已隔离 / 不适用（须留无设备占用依据） |
| **证据上下文 `EvidenceContext`（4 类）** | **`FORMAL` / `PILOT` / `VALIDATION` / `CALIBRATION`**（详设 Schema 精确 4 类；报告制品另走 **`op060`**，严禁将 `REPORT` 混入本枚举） | 正式执行 / 试评 / 接入验证 / 校准 |
| **A8 待补能力映射（7 项，详见接口映射表 R4）** | `A8-01` 对象新版本（`op012+op013`）；`A8-02` 评审领取（`reassign`）；`A8-03` 导出（`op075`）；`A8-04` 成本明细（`GET /budgets`）；`A8-05` 价格规则查询（P14 B2）；`A8-06` 动作详情（`operations/{id}+op119`）；**`A8-07`（新增待差异评审）无在途尝试用户暂停命令与三类 `WAITING` 恢复**（不篡改 `op024` 仅真实检查点语义） | — |

---

## 2. 业务背景、产品目标与模块边界

### 2.1 业务背景与产品目标

P02 作为AI 评测平台的核心入口与执行编排枢纽，旨在解决四大痛点：① 对象多入口变更失控与凭据泄露；② 评测方案配置冗长与审跑口径漂移；③ 外部副作用不可核查与取消/清理终态不清；④ 平台执行、人工现场采集与外部已有记录证据混杂。

| 目标维度 | 核心产品目标 | 可量化验收指标 |
| --- | --- | --- |
| **全链路不可变追溯** | 需求 → 方案修订 → 6 维预检 → 原子冻结 → 运行/回传 → 评分/人评锁定 → 不可变快照 100% 链式可查 | 0 例跳过预检冻结；0 例冻结后原位篡改；100% 快照绑定精确 `manifest_id / configFullDigest / verdict_rule_version` |
| **标准体验与白话红线** | 逐字对齐 V1.4 六步流程与四大一级域；继承折叠、批量影响预览、无损跳配回跳、全业务前台纯中文白话 | 16 视图 × 5 档视口（320/768/820/1024/1440px）0 整页横向溢出；默认业务态 0 处暴露英文技术枚举或 `opXXX` |
| **执行与数据强隔离** | `inputs`、`expected(reference)`、`credential_ref` 三流物理/策略隔离；独立验证无正式尝试释放走 `op064` | 执行 Worker 0 次访问 `reference-api`/DB/MQ；清理失败 100% 阻断后续领取；取消事务服务端即时拒新 |
| **分层解耦交付** | 精准拆分 Part A（`AIEV-5`）与 Part B（`AIEV-4`），清晰划定 Part C 外部契约与增量授权边界 | 54 项 `opXXX` + 7 项 `A8` 与 260 条验收用例 100% 映射且正文↔CSV 100% 真实 ID 命中 |

### 2.2 目标用户画像与角色权限矩阵（RBAC ＋ 职责分离红线）

| 角色（典型人物） | 核心操作权限（P02 范围） | 严禁越权与职责分离红线 |
| --- | --- | --- |
| **评测负责人（林工）** | 新建/克隆/修订正式与专项任务；配置方案；预检/试评/本人技术确认/原子冻结（`op021`）；**唯一运行控制权**（启动 `op022`/暂停/恢复/取消 `op023`/另起新运行）；提交与采信 `op011` 回传包；审核对象新版本生效与停用 | 不可替业务负责人代签业务确认；不可替质量审核人代签专项复核；不可越权核清运维异常对账 |
| **业务负责人（赵经理）** | 第①步绑定 `biz_owner_id`；第④步提交业务确认（或合法继承已发布套件）；第⑥步查看快照并执行三态业务验收（接受 / 附条件接受 / 退回） | 不可新建/修改方案配置；不可代做技术确认；**不可控制运行（暂停/恢复/取消一律 403 只读）**；缺项或强制失败未解决时禁点「接受」 |
| **质量审核人（周经理）** | 第④步专项复核；**在 P01 侧接收 `DEC-104-07` 普通用例集利益披露抽检复核**；P07 专项双盲仲裁锁定与打回重评；专项跨环境签认 | 不可代建或修改任务配置；不可绕过盲评隔离 |
| **被测系统技术负责人（王工）** | 在 `FE03` 提交 `PENDING_APPROVAL` 对象新版本候选资料与依赖清单；**在 P01 侧按 `DEC-104-07` 显式披露利益关联确认普通用例集（高安全专项强制回避）**；查看已授权任务与诊断报告 | **严禁自审对象生效/停用**；**严禁在 P02 任务第④步（`FE08④ / op020`）执行任何确认或冻结（403 阻断，`TC-P02-03`）**；不可控制运行 |
| **平台管理员 / 运维（张工）** | 对象审核生效/停用；异常对账台按 `attempt` 追加核查事实（`op107`）；受控环境隔离复位核验回池；专项跨环境签认 | 不可擅自改写已冻结方案或已发布快照结论 |
| **独立评审员（陈工 / 李工）** | 仅在 P07 盲评任务与授权人工现场采集（WP-17）内操作 | **严禁新建/克隆任务（全入口 403）**；严禁查看盲评对方意见或封存参考 |
| **成本管理员（`COST` · B2 视图）** | 查看预算用量（`A8-04`）；B2 预算耗尽/未核清费用核查处置（B1 仅展示用量只读视图，不拦运行） | 不可干预评测结果或删除必测项 |

### 2.3 分层架构边界与 B1 / B2 / B3 迭代节奏

- **Part A · L1 入口与评测控制层（挂载 `AIEV-5`，龙海燕）**：统一前端工作台（四大一级域下 `FE01 / FE03壳 / FE08六步 / FE09五子页签 / FE19`）、`access_api`、`plan_compiler`、`workflow` 与 `op011` 回传编排。**跨模块调用须通过显式注入的类型化 Port 并在启动时校验依赖**。
- **Part B · L3 执行适配层含 WP-09（挂载 `AIEV-4`，王健）**：保留 WP-09（唯一写入方为 L4 `registry` Port）、`op014` 独立验证受理、隔离 Worker 释放受控资源走内部 `op064`、`op088` 类型化完成、`ExecutorLifecycle` 六动作、五类自动适配器（B1 API/网页双侧隔离、B2 无宿主 socket 容器/SDK、B3 `argv` 程序包）、两类非自动入口与 `FE06`。
- **Part C · L4 / L5 外部消费契约（不挂入 P02 开发任务）**：消费 P01（含 `DEC-104-07` 普通用例集确认与 `reference-api`）、L4 `evidence`（4 类上下文 `FORMAL/PILOT/VALIDATION/CALIBRATION`，报告另走 `op060`）、L5 `dispatch`（P14/infra）、L5 `policy`（P13）、L5 `operations`（P15）与下游 P06/P07/P08/P09–P12。
- **分批范围**：B1 聚焦企业 Agent（Office）＋ RAG，不含车载实车、不含 B2 批量多对象（`F-37`）、不含 P12 完整交接抽屉、不含 B2 预算强拦截。

---

## 3. 全局信息架构与核心设计图谱（11 张图 ＋ 4 张完整状态迁移矩阵）

### 3.1 P02 信息架构与导航树（严格对齐主 PRD V1.4 §8.1 四大一级域 & §1.5 六步名）

```mermaid
flowchart TD
  ROOT["AI 评测平台 · P02 导航全景（对齐主 PRD V1.4 §8.1）"]
  ROOT --> D1["一级域 1：工作概览"]
  ROOT --> D2["一级域 2：评测中心"]
  ROOT --> D3["一级域 3：资产与对象"]
  ROOT --> D4["一级域 4：平台管理"]

  D1 --> FE01["FE01 工作概览<br/>本人待办直达 / 继续草稿 / 一键发起"]
  D1 --> FE19["FE19 示例中心抽屉<br/>只读不建单 / 显式采用清审批"]

  D2 --> FE08["FE08 统一评测任务（Part A · AIEV-5）"]
  D2 --> FE09["FE09 运行与回传证据（Part A + P08/P15）"]
  FE08 --> S1["① 需求与对象（内嵌受理+AU16查重）"]
  FE08 --> S2["② 数据与评价方式（继承折叠+影响预览）"]
  FE08 --> S3["③ 检查与试评（6维只读预检+试评复用）"]
  FE08 --> S4["④ 确认冻结（P01合规只读校验+双签+原子冻结）"]
  FE08 --> S5["⑤ 运行与评分（12态控运/取消核清/WP-17/隔离补证）"]
  FE08 --> S6["⑥ 复核、报告与验收（双区解耦/三态验收/回收Diff）"]
  FE09 --> T1["全局运行台账 op118 · 外部回传 op011(AC-09) · 动作详情 · 清理隔离 · CI/API视图"]

  D3 --> FE03["FE03 被测对象与接入（Part B WP-09 · 写L4 registry）"]
  D3 --> FE06["FE06 执行与评分能力（Part B · 唯一主执行器+5类适配器）"]

  D4 --> FE18["FE18 资源与接入总览（Part C 衔接 · 蓝色无损返回条+隔离复位）"]
```

> **归属标注（R4.1）**：Part A 7 个元素、Part B 3 个元素、Part C 3 个元素。评测中心（FE08/FE09）属 Part A；资产与对象页面内容（FE03 WP-09、FE06）属 Part B，其外壳导航属 Part A；平台管理 FE18 为 Part C 衔接。

### 3.2 跨角色端到端业务泳道流程图

```mermaid
flowchart TD
  subgraph R1["被测系统技术负责人（王工 · 职责分离）"]
    U1["FE03 提交对象新版本候选<br/>PENDING_APPROVAL + 依赖清单"]
    U2["P01 资产中心（非P02任务④步）<br/>普通用例集披露利益关联并推质审<br/>高安全红线专项强制完全回避"]
  end

  subgraph R2["评测负责人（林工 · 唯一控运）"]
    E1["FE03 审效+配安全凭据 op013<br/>发起独立验证 op014"]
    E2["① 需求与对象（AU16查重）<br/>② 数据与评价方式（折叠/影响预览）"]
    E3["③ 检查与试评（op019只读预检+试评）<br/>④ 确认冻结（只读核P01合规+本人技签+op021）"]
    E4["⑤ 运行与评分（op022 202回执→查投影）<br/>暂停/取消/op011外部回传AC-09补传"]
    E5["⑥ 复核、报告与验收<br/>双区解耦快照 / 失败回收P01 / Diff"]
  end

  subgraph R3["业务负责人（赵经理）& 质量审核人（周经理）"]
    B1["④ 业务确认 op020（或合法继承套件）<br/>质审专项复核 / P01利益披露抽检"]
    B2["⑥ 三态业务验收<br/>接受 / 附条件接受 / 退回"]
  end

  subgraph R4["隔离 Worker & 控制端 & 运维（张工）"]
    W1["Worker op049 拉取→六动作→op051/052<br/>验证资源释放走内部 op064→op088"]
    W2["取消事务服务端即时拒新<br/>op050 control.action+收缩work_grant"]
    W3["运维 op107 按attempt核清→全部收齐置CANCELLED<br/>受控环境复位核验回池"]
    W4["P06 自动评分 / P07 人工锁定<br/>→ P08 发布不可变 snapshot_id"]
  end

  U1 --> E1
  U2 -.->|只读合规校验| E3
  E1 --> E2 --> E3 --> E4 --> W1 --> W4 --> E5 --> B2
  B1 --> E3
  E4 --> W2 --> W3
```

> **归属标注（R4.1）**：Part A 8 个元素、Part B 3 个元素、Part C 3 个元素。泳道表示业务角色，节点胶囊表示承载该步骤的模块归属；P01 与 P06–P08 为 Part C 上下游。

### 3.3 跨 L1 / L3 / L4 / L5 端到端数据流与三条安全隔离边界图

```mermaid
flowchart LR
  subgraph L1["Part A · L1 入口与评测控制层 (AIEV-5)"]
    UI["统一前端工作台（四大一级域）<br/>FE01/19 · FE08六步/09五页签 · FE03壳"]
    API["access_api<br/>实时鉴权 / 幂等键 / 白话错误投影"]
    PLAN["plan_compiler<br/>继承 / 6维预检op019 / 试评 / 冻结op021"]
    WF["workflow<br/>run/trial / 动作账本 / op107聚合核清 / WP-17"]
    IMP["op011 回传编排<br/>record-manifest/v2 (无run/attempt)"]
  end

  subgraph L4["Part C · L4 统一资产与证据层"]
    REG["registry (WP-09唯一写入方)<br/>object_version / access_profile / validation"]
    EVID["evidence (WP-13)<br/>4类上下文: FORMAL/PILOT/VALIDATION/CALIBRATION<br/>(报告制品另走 op060)"]
    REF["reference-api (P01)<br/>独立封存参考 (执行网物理隔离)"]
  end

  subgraph L5["Part C · L5 基础设施层 (platform-infra)"]
    DISP["dispatch (P14/infra)<br/>work_item / 租约op064 / epoch / 预算"]
    POL["policy(P13) & ops(P15)<br/>实时鉴权 / pack.revoked / 审计 / Outbox"]
  end

  subgraph L3["Part B · L3 执行适配层 (AIEV-4)"]
    WG["worker-gateway<br/>op049 / op050(epoch,control.action) / op088"]
    WK["隔离 Worker (exec / browser)<br/>无入站 · 无DB/MQ/参考凭据<br/>六动作 + 5类Adapter"]
    SUT["被测对象 / 沙箱 / 受控设备"]
  end

  subgraph DOWN["下游业务层 (P06 / P07 / P08)"]
    P06["P06 自动评分"]
    P07["P07 人工评测"]
    P08["P08 不可变快照 & 报告(op060)"]
  end

  UI --> API --> PLAN
  API -->|WP-09 读写 / op014验证| REG
  PLAN -->|冻结 run_manifest| WF
  PLAN -.->|只读估算| DISP
  API -.->|每次请求实时鉴权| POL
  WF -->|自动执行 / 试评执行段| DISP
  API -->|op011已有记录| IMP -->|经证据Port固化(无attempt)| EVID
  DISP -->|op049 Bundle仅inputs| WG --> WK
  WG -.->|op050 control.action + control.allowed_actions| WK
  WK -->|六动作+内网白名单+瞬时解引用| SUT
  WK -->|op051/052(raw_state)| WF
  WK -->|op053/054 传证| EVID
  WK -->|op064 内部租约释放 / op106(正式attempt)| DISP
  WK -->|op088 类型化完成| WG --> DISP -->|Outbox→Inbox| WF
  EVID -->|evidence.recorded 发布事实| WF
  WF -->|Part A 按冻结计划派发自动评分| P06
  WF -->|Part A 派发人工批次,不等P06| P07
  REF -.->|按grant仅评分/仲裁读| P06
  REF -.->|按授权仅仲裁读| P07
  P06 --> P08
  P07 --> P08
  P08 -->|snapshot.published 同源snapshot_id| UI
```

> **归属标注（R4.1）**：Part A 1 个元素、Part B 1 个元素、Part C 3 个元素。按技术分层分组：L1 = Part A，L3 = Part B，L4/L5 与下游 P06–P08 = Part C；被测对象为外部资源，经 Part B 适配器访问。

### 3.4 四张核心状态流转图与完整状态迁移矩阵（吸收合并 R1 总包）

#### 状态图 1：方案修订状态机 `plan_revision.status`（4 态）

```mermaid
stateDiagram-v2
  [*] --> DRAFT: 新建任务 / 新建修订r(n+1) / 克隆 / 探索转正式 (op015/op018)
  DRAFT --> READY: 6维只读预检全部通过 (op019, 绑定configFullDigest)
  DRAFT --> BLOCKED: 6维预检存在阻断缺口 (op019)
  BLOCKED --> DRAFT: 实质修改配置 / 补齐资产 / 恢复接入 (op018)
  BLOCKED --> READY: 补齐后重新预检全通过 (op019)
  READY --> DRAFT: 实质修改配置(重算configFullDigest, 旧preflight失效)
  READY --> BLOCKED: 收到 pack.revoked 或所选资产/对象版本被停用
  READY --> READY: 业务/技术/质审确认 op020 或 AssetPublished 提示
  READY --> FROZEN: 原子冻结 op021(有效预检+P01合规只读通过+签认齐备+生成run_manifest)
  FROZEN --> [*]: 严禁原位修改; 任何配置变更必须派生新修订 r(n+1) 进入 DRAFT
```

> **归属标注（R4.1）**：Part A 4 个元素。方案修订状态全部由 Part A plan_compiler 持有；pack.revoked / 停用信号来自 Part C（P13 policy）。

| 当前状态 | 触发动作 / 事件 | 守卫条件（Guard） | 目标状态 | 副作用与发出事件 | 允许角色 |
| --- | --- | --- | --- | --- | --- |
| `—` | 新建/修订/探索转正式/克隆（`op015/018`） | AU16 同源唯一性通过；无停用/质审暂停资产混入；探索转正式/克隆已清零试评与签认 | `DRAFT` | 计算初始 `configFullDigest`；写审计 | 评测负责人（林工） |
| `DRAFT/BLOCKED/READY` | 实质修改配置（`op018`） | `status != FROZEN`（冻结态严禁原位写，`409`）；`row_version` 匹配 | `DRAFT` | 重算 `configFullDigest`；旧 `preflight_id` 失效；扩大范围/换集/改标准清套件业务确认继承；回退至原摘要 B→A 且依赖授权有效可复用试评 | 评测负责人 |
| `DRAFT/BLOCKED/READY` | 发起 6 维只读预检（`op019`） | 仅只读查询，不占设备/不预留预算；6 维按档位（含 `DEC-104-01`）校验 | `READY` 或 `BLOCKED` | 绑定 `configFullDigest` 生成 `preflight_id` 与结构化 `gaps[]` | 评测负责人 |
| `READY` | 收到 `AssetPublished` | 新版本不自动替换已选版本 | `READY`（不变） | 提示「存在新版本可手动升级」 | 系统事件（P01） |
| `READY` | 收到 `pack.revoked` 或所选版本停用 | 命中撤权或停用版本 | `BLOCKED` | 旧 `preflight_id` 失效；清除失效继承 | 系统事件（P13/P01/WP-09） |
| `READY` | 业务/技术/质审确认（`op020`） | 绑定当前 `revision + configFullDigest`；**仅限绑定业务/评测/专项质审本人，王工 403 拦截** | `READY` | 落库 `plan_confirmation`；推送下游待办；写审计 | 赵经理 / 林工 / 周经理（专项） |
| `READY` | 原子冻结（`op021`） | **必须存在有效且未过期 `preflight_id`**（缺预检或摘要不符报 `PRECHECK_STALE / 409`）；P01 用例集利益披露只读合规通过；双签/三签与试评齐备；动态复检权限与裁判资格 | `FROZEN` | 同事务生成不可变 `run_manifest`（固定 `verdict_rule_version = V1.4 §5.3`）；发 **`plan.frozen`**；专项派生 `HB-SPEC-*` | 评测负责人（林工） |
| `FROZEN` | 尝试修改配置 | 冻结态原位写直接拦截 `409` | 原版保持 `FROZEN`；派生 `r(n+1) → DRAFT` | 原 `manifest` 与历史快照永久只读；新修订重置预检/试评/签认/运行计数 | 评测负责人 |

#### 状态图 2：运行状态机 `run.state`（12 态，含暂停映射、多分支核清与不可逆终态）

```mermaid
stateDiagram-v2
  [*] --> QUEUED: 显式启动 op022(202 Receipt → 查权威投影确认run_id)
  QUEUED --> PREPARING: Worker op049 领取 ExecutionBundle
  PREPARING --> RUNNING: prepare 通过且首条 submit 先落账 op051
  RUNNING --> WAITING: 用户暂停(USER_PAUSED→「已暂停」/ A8-07) · 人工等待 · B2预算耗尽
  WAITING --> RUNNING: 真实检查点恢复(op024) 或 无尝试等待恢复(A8-07)
  RUNNING --> COLLECTING: 全部 trial 执行完毕
  COLLECTING --> SCORING: 存在自动评分指标 (分流 P06)
  COLLECTING --> WAITING_REVIEW: 纯人工或人工分支直达 (不等待 P06)
  SCORING --> WAITING_REVIEW: 存在人工复核或专项双盲未锁定
  SCORING --> COMPLETED: 全部自动评分完成且放行条件齐备
  WAITING_REVIEW --> COMPLETED: P07 质审锁定且专项签认齐备
  QUEUED --> CANCELLING: 仅林工发起取消 op023/079(排队无attempt可直清)
  PREPARING --> CANCELLING: 仅林工发起取消 op023/079(服务端取消事务即时拒新)
  RUNNING --> CANCELLING: 仅林工发起取消 op023/079(服务端即时拒新+op050 control.action=CANCEL)
  WAITING --> CANCELLING: 仅林工发起取消 op023/079
  COLLECTING --> CANCELLING: 仅林工发起取消 op023/079
  SCORING --> CANCELLING: 仅林工发起取消 op023/079
  WAITING_REVIEW --> CANCELLING: 仅林工发起取消 op023/079
  CANCELLING --> RECONCILING: 存在在途attempt进入核查(无attempt排队取消核清后直转CANCELLED)
  RUNNING --> RECONCILING: 租约失联 LEASE_FENCED 或未知外部副作用
  RECONCILING --> CANCELLED: op107按attempt收齐全部待核事实→workflow原子置CANCELLED并清精确active_run_id
  RECONCILING --> ERROR: 核清确认为不可恢复异常
  COMPLETED --> [*]: 不可逆终态(重复完成409)
  CANCELLED --> [*]: 不可逆终态(迟到回执仅记审计,绝不改回COMPLETED或清掉新轮指针)
  ERROR --> [*]: 不可逆终态
```

> **归属标注（R4.1）**：Part A 8 个元素、Part B 3 个元素、Part C 3 个元素。运行状态机由 Part A workflow 持有；胶囊标注“推进到该状态的责任方”（Worker = Part B，P06/P07 = Part C）。

| 当前状态 | 触发动作 / 事件 | 守卫条件（Guard） | 目标状态 | 副作用与发出事件 | 允许角色 / 来源 |
| --- | --- | --- | --- | --- | --- |
| `—` | 启动运行（`op022`） | `plan_revision.status == FROZEN`；非已有记录模式（否则 `409`）；动态复检权限/裁判/预算；无未核清 `RECONCILING` | `QUEUED` | **返回 `202` 异步 `Receipt{operation_id}`（不保证顶层 `run_id`）**；前端经 `operations/{id}` 与 `op119` 查询权威运行投影；探索固化启动接入态 | **仅绑定评测负责人（林工）** |
| `QUEUED` | Worker `op049` 领取 | 核验 `ApprovedWorkerRegistration` 与租约 | `PREPARING` | 分配 `work_attempt`、租约与 `fencing_token`；发 `run.started` | Part B Worker / L5 `dispatch` |
| `PREPARING` | `prepare` 通过且首条 `submit` 落账 | `work_grant` 有效且服务端未取消 | `RUNNING` | 写 `op051` 动作账本并执行六动作 | Part B Worker |
| `RUNNING` | 用户暂停（`A8-07` 待差异评审） | 仅林工有权；`run.state == RUNNING` | `WAITING`（`wait_reason=USER_PAUSED`） | 停派新试次；业务前端展示「已暂停」；写审计 | **仅绑定评测负责人（林工）** |
| `WAITING` | 恢复（真实检查点 `op024` / 无尝试等待 `A8-07`） | 仅林工/授权角色；动态复核权限与预算；真实检查点必校 `checkpoint_id/resume_key/expected_version/input_evidence_refs` | `RUNNING` | 恢复原尝试或后续试次派发 | **仅绑定评测负责人（林工）** |
| `RUNNING` | 全部 `trial` 执行结束 | 已有尝试结果或达重试上限 | `COLLECTING` | 核验并提交全部证据（`op053/054`）＋ `op106`（正式 attempt）＋ `op088`（工作完成） | Part B Worker / `workflow` |
| `COLLECTING` | 收到 `evidence.recorded` | 自动指标→`SCORING`；纯人工/人工分支直达→`WAITING_REVIEW` | `SCORING` 或 `WAITING_REVIEW` | 分流 P06 或发 `review.required` 至 P07（人工分支不等 P06） | Part A `workflow` |
| `SCORING / WAITING_REVIEW` | P06/P07 全部必测评分与专项双盲/跨环境齐备 | 缺锁定/缺签认禁进 `COMPLETED` | `COMPLETED` | 发 `run.ended` → P08 发布不可变快照；B2 触发费用结算 | P06 / P07 / `workflow` |
| 任一非终态 | 发起取消（`op023 / op079`） | **仅绑定林工（运维应急按授权）**；非终态（终态报 `409`） | `CANCELLING` → `RECONCILING`（排队尚无 attempt 且无派发残留时核清直转 `CANCELLED`） | **取消提交时服务端同事务立即拒绝一切新副作用，绝不等下一次心跳**；下次心跳下发 `control.action=CANCEL` 与收缩 `control.allowed_actions` | **仅绑定评测负责人（林工）** |
| `RECONCILING` | 运维按 `attempt` 登记核清（`op107`） | 三分支：① 多尝试仅部分核清→保持 `RECONCILING`；② 全部待核事实收齐→原子终结；③ 迟到回执仅记审计 | `CANCELLED` 或 `ERROR` | 仅当全部待核事实收齐，由 `workflow` 对**同一精确 `run_id`** 原子置 `CANCELLED` 并清除对应 `active_run_id`（旧回执绝不清掉新一轮指针） | 平台管理员 / 运维（张工） |
| 不可逆终态 | 迟到回调 / 重复完成 | 终态单调守卫 | **保持原终态不变** | 重复完成报 `409`；迟到成功仅记只读审计与补偿事实，绝不改回 `COMPLETED` | 系统守护 |

#### 状态图 3：环境清理与隔离状态机 `cleanup_status`（4 态，独立于运行终态）

```mermaid
stateDiagram-v2
  [*] --> NOT_APPLICABLE: 确无受控设备/浏览器/沙箱占用且留存免清理依据（人工占设备仍须核验）
  [*] --> PENDING: 分配受控浏览器 / 容器 / 实体设备租约（含验证/试评/正式/人工占设备）
  PENDING --> CLEANED: 独立验证走内部 op064(核lease/resource_epoch/复位证据)回池; 正式尝试获准用户可追加 op108
  PENDING --> FAILED_ISOLATED: 缺证据 / 旧代次 / 清理失败 / Worker失联 (资源置 QUARANTINED 拒领)
  FAILED_ISOLATED --> CLEANED: 运维提交独立复位核验证据经受控释放(op064/运维复位Port)回池并回刷预检
  CLEANED --> [*]
  NOT_APPLICABLE --> [*]
```

> **归属标注（R4.1）**：Part A 1 个元素、Part B 3 个元素、Part C 2 个元素。清理态由 Part B Worker（内部 op064）与 Part C dispatch 共同推进；免清理依据由 Part A plan_compiler 记录；运维复位属平台运维。

| 当前状态 | 触发动作 / 事件 | 守卫条件（Guard） | 目标状态 | 副作用与调用身份红线 | 允许角色 / 来源 |
| --- | --- | --- | --- | --- | --- |
| `—` | 无任何受控环境/设备占用（如已有记录回传或纯无设备人工） | 必须留存免清理依据；**人工现场若占用实车/受控设备严禁标 `NOT_APPLICABLE`** | `NOT_APPLICABLE` | 记免清理依据；未知清理态禁标不适用 | Part A `plan_compiler` |
| `—` | 分配受控浏览器/容器/设备租约 | 租约与 `resource_epoch` 创建成功 | `PENDING` | 绑定 `resource_lease` 独立跟踪 | L5 `dispatch` / Part B |
| `PENDING` | 清理完成并提交核验 | **独立验证（无正式 attempt）走内部 `op064`** 校验 `lease_id / resource_epoch / expected_cleanup_revision / reset_evidence_refs / cleanup_evidence_ids`（可选核对 `work_attempt_id / attempt_id`）；**`op108` 仅限获准用户对真实正式 `attempt` 追加清理核验** | `CLEANED` | 仅核验通过且代次一致才允许回池；缺证据/旧代次/失败均不得回池 | Worker（`op064`）/ 获准用户（`op108`） |
| `PENDING` | 缺证据 / 旧代次 / 清理失败 / 失联 | 无法独立证实复位终态 | `FAILED_ISOLATED` | 资源标 `QUARANTINED` 隔离并告警 P15，后续任务 100% 拒领 | Worker / L5 `dispatch` |
| `FAILED_ISOLATED` | 运维现场复位核验 | 具备独立复位证据与运维权限（走受控资源管理/租约释放 Port，不自造未立项路径） | `CLEANED` | 解除 `QUARANTINED`，回刷环境就绪与第③步预检，写审计 | 平台运维（张工） |

#### 状态图 4：外部已有记录接收与 AC-09 行级核验流转（无 `run / attempt`）

```mermaid
stateDiagram-v2
  state "包级流转 (active_run_id = null · 严禁建 run/attempt)" as PKG {
    [*] --> PRECHECKED_DRAFT: 冻结前材料预核验(绑定revision+configFullDigest, 换配即失效)
    PRECHECKED_DRAFT --> SUBMITTED_202: 冻结生成manifest_id后 op011 提交(同步拒收或202异步受理)
    SUBMITTED_202 --> VERIFYING: 异步完整性/摘要/白名单/归属核验(可查失败原因)
    VERIFYING --> REJECTED: 缺flow_id / 摘要错422 / 公网URL 403 / 换配不匹配
    VERIFYING --> VERIFIED_PENDING_CONSUME: 核验通过生成 import_verify_id (未消费)
    VERIFIED_PENDING_CONSUME --> SCORING_OR_REVIEW: 仅选中包采信入评→证据Port固化→按冻结指标分流P06/P07
    SCORING_OR_REVIEW --> CONSUMED_SNAPSHOT: 适用评分与人工锁定齐备→P08发布不可变快照(同包禁再入评)
  }
  state "AC-09 行级流转 (必测分母恒定不变)" as ROW {
    [*] --> VALID: 附件/摘要/定位文件齐备
    [*] --> DEDUPED: 重复 source_record_id (自动去重不计分母)
    [*] --> QUARANTINED: 缺原文定位文件或局部摘要错 (单行隔离)
    QUARANTINED --> MERGED_FIXED: 仅当所选包×流水×核验×目标条目全匹配且摘要正确才原位合并(分母不变)
  }
```

> **归属标注（R4.1）**：Part A 5 个元素、Part C 5 个元素。外部已有记录回传不经过 Part B（无 run/attempt）：Part A 负责 op011 编排与补传，Part C 负责 evidence 核验落库与 P06/P07/P08。

| 层级 | 当前状态 | 触发动作 / 事件 | 守卫条件（Guard） | 目标状态 | 副作用、事件与重放条件 | 允许角色 / 来源 |
| --- | --- | --- | --- | --- | --- | --- |
| **预核验（冻结前）** | `—` / `PRECHECK_INVALID` | 上传外部材料并执行冻结前预核验（`op073/074`＋预核验，两阶段方案待共同评审） | 绑定当前 `(task_id, plan_revision_id, configFullDigest, file_sha256_list)`；校验格式、内网白名单、64 位摘要与行级完整性；**缺少当前有效预核验一律禁止试评与冻结** | `PRECHECKED_DRAFT`（不通过则 `PRECHECK_INVALID`） | 生成 `precheck_id`；任何对象/版本/模式/指标换配重算 `configFullDigest` 时**立即将原预核验置失效** | 绑定评测负责人（林工） |
| **包级（冻结后）** | `PRECHECKED_DRAFT` | 第④步冻结生成 `manifest_id` 后提交 `op011 POST /api/v1/record-imports` | 仅林工有权（非绑定 403）；头体 `Idempotency-Key` 一致（同键同包幂等返原单，同键异包 409）；`precheck_id` 与文件摘要匹配当前 `(manifest_id, flow_id)`；受派执行分支必验真实 `attempt_id` | 同步通过→`SUBMITTED_202`；同步违规→`REJECTED` | 返 `202 + operation_id`（`active_run_id=null`，严禁造 `run/attempt`）；同步拒收直返 `400/403/409/422` 并写审计 | 绑定评测负责人（林工） |
| **包级** | `SUBMITTED_202` | 异步完整性与归属核验 | 复核 `parser_ref / mapping_ref`、64 位文件摘要（错 422）、内网 URL（公网 403）、与当前 `manifest_id` 匹配（换配拒收） | `VERIFIED_PENDING_CONSUME` 或 `REJECTED`（异步失败经 `operations/{id}` 可查） | 通过生成 `import_verify_id`，标「已核验·待入评（未消费）」；绝不将 202 当已入评 | 数据处理 / L4 `evidence` |
| **行级（AC-09）** | `IMPORTED_ROW` | 逐行校验附件/摘要与重复键 | 完整有效→`VALID`；缺原文定位文件或摘要不符→`QUARANTINED`；重复 `source_record_id`→`DEDUPED`（不计分母） | `VALID` / `QUARANTINED` / `DEDUPED` | 展示必测分母（恒定 `N`）、有效数、隔离数与去重数；存在隔离行时禁启用整包采信 | 系统核验 |
| **行级（AC-09）** | `QUARANTINED` | 在选中包隔离行提交补传文件 | **精确全等校验**：`pkg_id == 选中包` 且 `flow_id == 选中流水` 且 `verify_id == 选中核验` 且 `item_id == 目标条目` 且 `file_sha256 == 材料可信摘要`（同前缀如 `FLOW-EXT-030`、错摘要、空值、错项一律 409/422 拦截并保持隔离） | `MERGED_FIXED`（计入有效） | 原位合并恢复原隔离行，**必测分母保持 `N` 不变**；重放同一合法补传幂等不增行 | 绑定评测负责人（林工） |
| **包级** | `VERIFIED_PENDING_CONSUME` | 显式选中单包「采信入评」 | 目标包无隔离行且尚未被消费；**并发重放按 `(manifest_id, import_verify_id)` 乐观锁/幂等键拦截**；仅消费本次选中包，其他待入评包维持 `VERIFIED_PENDING_CONSUME` | `SCORING_OR_REVIEW` | 经证据 Port 固化事实由 L4 `evidence` 发 `evidence.recorded`，**由 Part A `workflow` 按冻结计划统一派发 P06 自动评分与 P07 人工评测**（支持评分失败重试） | 绑定评测负责人（林工） |
| **包级** | `SCORING_OR_REVIEW` | 收到 `score.completed` 与 `review.completed` | 混合路径必须等待全部适用自动评分完成且 P07 质审 `LOCKED`（缺任一禁发快照） | `CONSUMED_SNAPSHOT` | 触发 P08 发布不可变 `snapshot_id`（发 `snapshot.published`）；同包永久禁二次入评，重放幂等返原快照 | P06 / P07 / P08 |

### 3.5 四张核心系统时序交互图（全面对齐 Architect 合同修订）

#### 交互图 1：六步配置 → 6 维预检 → 试评 → 多角色确认 → 原子冻结 → 异步启动投影

```mermaid
sequenceDiagram
  autonumber
  actor Eval as 评测负责人(林工)
  actor Biz as 业务/质审(赵/周)
  participant UI as FE08 六步前端
  participant API as access_api / plan_compiler
  participant P01 as P01 资产合规(只读)
  participant WF as workflow / dispatch

  Eval->>UI: ① 需求与对象(AU16同源查重+对象/档位) & ② 数据与评价方式(折叠+批量影响预览)
  UI->>API: op015 / op018 (冻结态严禁原位写409; 变更须派新修订r(n+1))
  API-->>UI: 重算 configFullDigest, 返回继承与缺口详情

  Eval->>UI: ③ 检查与试评: 点击「执行6维只读预检」+ 发起/复用试评
  UI->>API: op019 (绑定configFullDigest生成preflight_id) + op080~082
  API-->>UI: 返回 READY / BLOCKED (未预检或旧预检严禁冻结)

  Biz->>UI: ④ 确认冻结: 业务确认(或套件合法继承) + 专项质审复核 op020
  Note over UI,P01: DEC-104-07 在 P01 执行; P02第④步仅只读校验P01披露与质审抽检态, 王工禁签op020(403)
  Eval->>API: 林工本人技术确认 op020 + 原子冻结 op021
  API->>P01: 只读核验用例集利益披露/高安全回避合规
  API-->>UI: 校验preflight_id与当前摘要一致(缺/旧报409), 生成run_manifest, 发plan.frozen

  Eval->>UI: ⑤ 运行与评分: 显式点击「启动运行」(仅林工有权)
  UI->>API: op022 POST /api/v1/tasks/{id}/starts
  API->>WF: 动态复检权限/裁判/预算, 异步受理入队
  API-->>UI: 返回 202 Receipt{operation_id}(不保证顶层run_id, 受理态非运行中)
  UI->>WF: 轮询 operations/{id} + op119 获取权威 run_id 与真实状态投影
```

> **归属标注（R4.1）**：Part A 3 个参与方、Part C 2 个参与方。Part A 主导六步配置、冻结与启动受理；Part C 仅提供 P01 只读合规与 dispatch 入队；本图无 Part B。

#### 交互图 2：WP-09 接入配置 → `op014` 独立验证 → Worker 六动作与内部 `op064` 租约释放 → `op088`（彻底移除 Worker 调 `op108`）

```mermaid
sequenceDiagram
  autonumber
  actor User as 林工 / 张工 / 王工
  participant UI as FE03 / FE06 前端
  participant EXEC as execution 控制端
  participant REG as L4 registry (唯一写入方)
  participant DISP as L5 dispatch / Gateway
  participant WK as 隔离 Worker (技术work_attempt)
  participant SUT as 被测对象 / 受控资源

  User->>UI: op012 登记对象版本 + op013 脱敏配置 credential_ref
  UI->>REG: 写入 object_version / access_profile
  User->>UI: 点击「发起独立接入验证」
  UI->>EXEC: op014 POST /api/v1/access-profiles/{id}/validate
  EXEC->>REG: 调 registry 公开 Port 创建 registry.validation
  EXEC->>DISP: 生成 kind=VALIDATION 工作项(仅有技术work_attempt, 无正式attempt)

  WK->>DISP: op049 出站拉取(核 ApprovedWorkerRegistration)
  DISP-->>WK: 下发 ValidationBundle(仅inputs) + work_grant
  WK->>EXEC: op051 落账 → 调用 SUT → op052 回写 external_task_id + raw_state
  WK->>DISP: op050 心跳(带 epoch/generation/递增seq) → 返回 control.action + control.allowed_actions
  WK->>DISP: op053/054 上传验证证据(EvidenceContext=VALIDATION)

  opt Worker 持有受控资源租约
    WK->>SUT: 执行 cleanup 并采集独立复位证据
    WK->>DISP: 内部 op064 释放租约(核 lease_id/resource_epoch/expected_cleanup_revision/reset_evidence_refs/cleanup_evidence_ids)
    Note over DISP: 缺证据/旧代次/失败均拒回池并置 FAILED_ISOLATED; 严禁调用户接口 op108
  end

  WK->>DISP: op088 提交 VALIDATION 分支类型化完成载荷
  DISP->>REG: 同事务写 Outbox → eval.work.validation.registry.v2 刷新接入检查态
  Note over REG,UI: 接入检查通过与资格批准分开展示, 严禁以 Worker 完成替代 approved_by
```

> **归属标注（R4.1）**：Part B 4 个参与方、Part C 2 个参与方。Part B 主导 WP-09 独立验证全过程（前端内容、execution、Worker）；registry 与 dispatch 属 Part C；本图无 Part A。

#### 交互图 3：取消即时服务端拒新 → `op050` 收缩 → `op107` 多尝试聚合核清 → 不可逆 `CANCELLED`

```mermaid
sequenceDiagram
  autonumber
  actor Eval as 评测负责人(林工)
  actor Ops as 平台运维(张工)
  participant WF as workflow 控制端
  participant DISP as L5 dispatch
  participant WK as 隔离 Worker

  Eval->>WF: ⑤ 点击「取消运行」op023 (仅林工有权; 其他角色403)
  WF->>DISP: 取消事务同瞬间在服务端立即拒绝新 prepare/submit(不等下一次心跳)
  alt 排队中尚无 attempt 且无派发残留
    WF->>WF: 校验无残留后直接原子终结为 CANCELLED
  else 存在在途 attempt
    WF->>WF: 置 CANCELLING → RECONCILING
    WK->>DISP: 下一次 op050 心跳上报(带 epoch/seq)
    DISP-->>WK: 返回 control.action=CANCEL + control.allowed_actions=[query,cancel,artifacts,cleanup] + 收缩work_grant
    WK->>WF: 完成收口查询与内部资源清理 op064
    loop 逐条 attempt 核查
      Ops->>WF: op107 按 attempt 追加核查事实(部分核清仍保持 RECONCILING)
    end
    WF->>WF: 确认同一 run 全部待核事实收齐→原子置不可逆 CANCELLED, 仅清该 run_id 的 active_run_id
    Note over WF: 迟到回执仅记只读审计与补偿事实, 绝不改回 COMPLETED 亦不清掉新一轮 active_run_id
  end
```

> **归属标注（R4.1）**：Part A 1 个参与方、Part B 1 个参与方、Part C 1 个参与方。Part A workflow 主导取消与核清；Part B Worker 收口与内部 op064 释放；Part C dispatch 下发控制指令。

#### 交互图 4：外部已有记录回传 `op011`（无 `run/attempt`）→ 异步核验 & AC-09 合并 → 按冻结指标分流 P06/P07 → P08 发布快照

```mermaid
sequenceDiagram
  autonumber
  actor Eval as 绑定评测负责人(林工)
  participant UI as FE09 外部回传核验
  participant IMP as 数据处理 / op011 编排
  participant EVID as L4 evidence Port
  participant P06 as P06 自动评分
  participant P07 as P07 人工评测
  participant P08 as P08 不可变快照

  Note over Eval,IMP: 强制门禁：换配后缺当前有效材料预核验一律禁止试评与冻结; 冻结得manifest_id后经op011终态绑定
  Eval->>UI: 上传 record-manifest/v2(大文件S3直传+64位SHA-256+一致Idempotency-Key)
  UI->>IMP: op011 POST /api/v1/record-imports (已有记录无attempt; 受派执行必验真实attempt_id)
  alt 同步参数/鉴权/幂等冲突
    IMP-->>UI: 同步拒收(400/403/409/422)
  else 受理成功
    IMP-->>UI: 返回 202 + operation_id (active_run_id=null, 可查异步失败原因)
    IMP->>EVID: 异步核验摘要/白名单/版本与逐行校验(VALID / QUARANTINED / DEDUPED)
    opt AC-09 隔离行原位补传
      Eval->>UI: 在选中包隔离行提交缺失定位文件
      UI->>IMP: 精确全等校验所选包×流水×核验×目标条目×可信SHA-256(同前缀/错摘要409/422保持隔离)
      IMP->>EVID: 原位合并置 MERGED_FIXED (必测分母保持N不变)
    end
    Eval->>UI: 仅选中一个已核验包点击「采信入评」(未选包维持待入评, 并发重放幂等拦截)
    IMP->>EVID: 经证据 Port 固化事实并由 L4 evidence 发布 evidence.recorded
    EVID->>IMP: Part A workflow 消费 evidence.recorded 按冻结逐指标计划统一派发
    IMP->>P06: 派发自动评分(支持评分中状态与失败重试)
    IMP->>P07: 派发人工/混合批次(纯人工不等P06)
    Note over P06,P08: 混合路径必须等待全部适用自动评分完成且P07人工质审锁定, 严禁未评分即发布快照
    P06-->>P08: score.completed
    P07-->>P08: review.completed (LOCKED)
    P08-->>UI: snapshot.published (发布不可变 snapshot_id; 同包永久禁再入评)
  end
```

> **归属标注（R4.1）**：Part A 2 个参与方、Part C 4 个参与方。Part A 负责 FE09 与 op011 编排、派发评分；Part C 负责 evidence、P06/P07/P08；本图无 Part B。

---
## 4. Part A（L1 入口与评测控制层 · `AIEV-5`）功能详细设计

> **任务归属**：[AIEV-5](mention://issue/01a2356a-48dc-789b-83c7-ba682b549e6e)（Owner：龙海燕）｜**代码域**：`web/src/features/{workbench,objects,tasks,runtime}` + `packages/backend/src/eval_platform/{access_api,plan_compiler,workflow}`｜**跨模块约束**：访问 `registry / evidence / dispatch / policy / P01 / P06 / P07 / P08` 必须通过显式注入的类型化 Port，并在服务启动时校验依赖完整性。

---

### 4.1 一级域「工作概览」：待办直达与示例中心（`FE01` / `FE19`）

#### 4.1.1 业务场景、入口与权限
- **入口**：一级域「工作概览」→ `FE01 工作概览` 及顶部轻量抽屉 `FE19 示例中心`。
- **权限**：所有已登录用户可见本人权限内待办；「一键发起评测任务」全平台所有入口统一执行服务端同口径鉴权——仅**评测负责人（林工）**可新建正式/专项任务，**独立评审员（陈工/李工）**等无权角色置灰或点击返回 `403` 白话提示。

#### 4.1.2 页面字段与交互规范

| 区块 | 核心展示要素 | 详细交互与边界规则 |
| --- | --- | --- |
| **本人待办列表** | 待办标题、任务编号、当前步骤、责任动作 | 点击直达精确步骤（如「④ 确认冻结」「⑤ 运行与评分」「⑥ 复核、报告与验收」）；B1 **不提供完整交接抽屉**（留 B2 P12） |
| **草稿续编区** | 任务名、对象版本、档位、缺口数、更新时间 | 展示当前 `DRAFT / BLOCKED` 任务，点击继续回到离开步骤 |
| **示例中心抽屉（`FE19`）** | 示例名称、适用对象类型、系统示例徽标 | **只读浏览绝不建单**；显式点击「采用此示例创建草稿」生成归属当前项目的新草稿，自动清空原试评/签认/快照；任务台账默认过滤隐藏系统示例 |

- **默认业务态白话红线**：界面严禁裸露 `SYSTEM_EXAMPLE`、`WAITING`、`op016` 等技术标识；320px 窄屏采用单列卡片流＋局部表格横向滚动，0 整页横向溢出。
- **后台能力**：消费 `op016 GET /api/v1/tasks`（默认 `exclude_system_example=true`），实时调用 P13 `PolicyService` 过滤业务域与撤权任务。
- **关联验收用例（100% 命中 CSV）**：`AC-N01c`、`AC-P02-45a`、`AC-P02-45b`、`AC-FIX-A10a-320`、`TC-P02-01`。

---

### 4.2 一级域「评测中心」→ `FE08` 第①步「需求与对象」（内嵌需求受理 ＋ `AU16` 同源查重）

#### 4.2.1 页面字段定义表

| 字段名 | 后端字段 | 类型 | 必填 | 默认值 | 校验规则与业务约束 |
| --- | --- | --- | --- | --- | --- |
| **需求来源系统** | `source_system` | 单选枚举 | 是 | `MANUAL` | 可选：手工录入 / 研发项目 / 飞书需求 |
| **来源需求编号** | `source_id` | 文本 | 非手工必填 | 空 | 2–64 字符，参与 `(source_system, source_id, source_revision)` 同源查重 |
| **需求修订号** | `source_revision` | 文本 | 非手工必填 | `v1` | 与来源系统、编号构成唯一键 |
| **评测用途说明** | `purpose` | 多行文本 | 是 | 空 | 5–500 字 |
| **绑定业务负责人** | `biz_owner_id` | 成员选择器 | 正式/专项必填 | 项目默认业务负责人 | 作为第④步业务确认与第⑥步业务验收的唯一事实源 |
| **任务编号** | `task_code` | 系统生成只读 | 自动 | `TASK-YYYY-NNN` | 全局单调递增，删除草稿绝不回退复用 |

#### 4.2.2 详细用户交互与后台规则
1. **同源唯一性跨节点拦截（`AU16`）**：新建（`op015`）、需求编辑（`op133`）、试评（`op080`）、确认（`op020`）、冻结（`op021`）五节点共用同一服务端查重守卫。命中其他独立任务冲突时，弹出左右对比弹窗展示已有任务 ID 与完整配置差异（对象/版本、档位、模板、套件、数据集、用例集、指标、执行器、执行方式、验收条件与准出门禁）并阻断操作；编辑已有草稿采用临时编辑态隔离，冲突取消直接还原原值、不覆写原需求号。
2. **同根修订谱系豁免**：从已冻结任务派生 `r(n+1)`（如 `TASK-2026-001-R2`）及探索转正式修订携带 `root_task_id`，不受父单判重阻断。
3. **后台接口**：`op131 POST /api/v1/requirements`、`op132 GET`、`op133 PATCH`（强校 `row_version` 乐观锁）、`op134 POST /confirmations`、`op015 POST /api/v1/tasks`。
- **关联验收用例（100% 命中 CSV）**：`AC-N03a`、`AC-N03b`、`AC-N03c`、`AC-P02-13a`、`AC-P02-14a`、`AC-P02-15a`、`TC-P02-01`。

---

### 4.3 三档分级、探索转正式、克隆修订与专项闭环（`FE08` ①/④/⑤）

#### 4.3.1 三档准入与隔离差异矩阵

| 维度 | 探索评测（`EXPLORE`） | 正式评测（`FORMAL`） | 专项验证（`SPECIAL`） |
| --- | --- | --- | --- |
| **资产与版本** | 允许草稿资产、允许「版本未固定·仅限探索」（缺构建材料标 `LIMITED`、告警运行并打报告水印） | 仅允许已发布未停用资产与固定版本；对象构建证明准入按 §5.1 与 §4.5 分级条款区分 `SELF_HOSTED`（默认，保留 ①～⑤）与 `MANAGED_BLACKBOX`（满足 5 项替代条件进入托管准入就绪态后放行常规正式评测，并在冻结清单与报告强制不可关闭披露） | 同正式，且须校验引用用例集在 P01 侧满足高安全红线完全回避（`DEC-104-07`）；**高安全红线专项不默认放宽 `MANAGED_BLACKBOX`，确需对托管对象执行专项评测时须由人类负责人逐任务特批豁免并随冻结清单留痕** |
| **对象「需重验」（`DEC-104-01`）** | **允许带警告快跑**；启动时固化 `exploreActiveRunStartAccess → exploreRunAccessSnapshot`，报告永久标注启动当时「接入未重验」并另列运行期变化与当前就绪态 | **强制阻断**冻结与启动，引导前往 `FE03` 原地重验 | **强制阻断**，人工入口验证严禁替代网页/API 自动执行器重验 |
| **签认与闭环** | 简化预检、免双签 | 6 维预检全过 + 试评 + 业务确认（或套件继承）+ 林工本人技术确认 + 原子冻结 | 正式全部 + 周经理质审复核 + 冻结后派生唯一双盲批次 `HB-SPEC-*` + 跨环境签认（缺项禁完成放行） |
| **探索运行期往返变更说明（承接 R1 §E.3）** | 同一探索运行 `-1` 内若发生「已验→失败→补验恢复」往返变化，当前对比起止态并在第⑤/⑥步显式提示「完整运行期验证变更详见 P15 审计」；研发落地按 `run_id` 记录验证变更事件数组 | — | — |

- **探索转正式（`R-04`）**：保留原探索修订及历史探索证据永久只读，复制配置派生正式修订 `r(n+1)` 并清零试评/确认/继承/专项签认/快照。
- **克隆与修订复检**：写入草稿前强制复检直接资产与套件依赖，已停用或质审暂停新引用资产自动清空且绝不登记为新引用，提示在第②步重选；清零运行计数（从 `#1` 起算）与上次重评快照标识。
- **B2 持续订阅双签（`DEC-104-02`）**：同版本族补丁小版本内免重签；套件/指标/预算上限/跨大版本/接入面任一变更强制重新双签。
- **关联验收用例（100% 命中 CSV）**：`AC-R2-12a-office`、`AC-R2-12a-rag`、`AC-R2-12a-vehicle`、`TC-P02-06`、`BL11-R16-05`、`BL11-R16-06`、`BL11-R16-07`、`BL11-R16-08`。

---

### 4.4 `FE08` 第②步「数据与评价方式」：继承折叠、批量影响预览与跳配无损回跳（`UX-P1-02` / `UX-P1-05`）

#### 4.4.1 页面字段与冻结只读锁
- **核心字段**：执行与评分方式（4 选 1：平台自动+自动评分 / 平台自动+混合评分 / 纯人工 / 外部已有记录回传 `op011`）、按当前 `object_id` 过滤的推荐套件（绝不跨对象覆盖）、数据集/用例集版本、逐指标评分计划（自动/人工/混合 + 门槛 + 必测标记）、复合准出门禁 `composite_gate_expr`（严格不等号 `>` / `>=` ＋ 分级缺陷关闭率）、对象类型扩展槽位（RAG/模型/Agent）、分环境计划预留字段（`env_kind` / `env_aggregation_key`）。
- **冻结态不可原位修改锁（闭环 Architect-2）**：一旦当前修订已冻结（`plan_revision.status == FROZEN`），第①/②步全部配置字段与批量操作按钮**强制锁定只读**（后端 `op018` 同步拦截 `409`）；任何配置修改必须显式点击「派生新修订 `r(n+1)`」进入 `DRAFT`（自动清空冻结清单、预检与技术确认并重算 `configFullDigest`），原已冻结清单只能按原配置运行。

#### 4.4.2 详细用户交互设计
1. **继承折叠与缺口高亮（`UX-P1-02`）**：复用已发布套件时，无缺口继承项默认折叠收纳于只读摘要条（可展开查来源版本与摘要），主视区仅红色高亮待补齐缺口与手动覆盖项。
2. **批量修改影响预览确认条（`UX-P1-02`）**：批量调整指标门槛/评分方式前弹出影响预览，实时列明：① 受影响指标清单；② 是否重算 `configFullDigest` 使既有试评失效（若后续改回原摘要 `B→A` 且依赖授权有效，按 `R-03` 自动复用试评）；③ 是否清除 `biz_confirm_inherited_from_suite_id` 套件业务确认继承（扩大范围/换集/改数据集/增删指标/改标准/切手配任一命中即需赵经理重签）。确认后才提交 `op018`。
3. **禁止静默降级**：自动评分器不适或裁判资格暂停时，行内仅提供「更换已获资格的自动评分器」或「显式切换人工评分并补齐 P07 评审协议」，严禁系统静默降级。
4. **跳配无损回跳（`UX-P1-05`）**：点击「去资产中心补齐」或「去 FE18 补齐受控环境」自动暂存草稿并带顶部常驻蓝色返回条，补齐后一键无损返回第②步。
5. **外部配套环境即时提示、合规护栏与参考字典锁版（`AIEV-208` 顺位 1/3/4 增量 · 2026-12-23）**：
   - **配套环境即时绑定提示（顺位 1）**：在线评测中，若第①步未绑定配套环境而第②步勾选了声明外部环境依赖的数据集/用例集（如车控状态机或只读业务库），第②步顶部即时展示提示横幅支持就地绑定或跳回第①步补齐；切换「离线评测」自动收起且免校验；
   - **非商用隔离与逐指标无真值硬护栏（顺位 3）**：商用标准项目（默认 `COMMERCIAL_STANDARD`，本期关闭非商研隔离项目入口）在第②步与服务端 `op018`/`op021` 双端拦截 `commercial_allowed = false` 非商用资产（`403 NON_COMMERCIAL_ASSET_FORBIDDEN`）；严格按**逐指标绑定数据集粒度**校验 `has_ground_truth`，绑定无真值盲评池的数据集指标自动禁选 `requires_ground_truth = true` 的确定性自动评分器（`422 GROUND_TRUTH_REQUIRED_BY_SCORER`），引导改选「人工评分」或无真值护栏指标，混选有/无真值数据集互不误伤并实时汇总为「混合评分」；
   - **规则评分器参考字典任务锁版层引用（顺位 4）**：对声明 `accepts_reference_dict = true` 的规则评分器，第②步自动带出定义层默认字典精确版本并支持覆写为同项目 `PUBLISHED + ACTIVE` 精确版本（禁「始终取最新」），冻结时将 `bound_reference_dict_version_id` 与 `content_hash` 写入不可变 `run_manifest`。
- **关联验收用例（100% 命中 CSV）**：`AC-N04a`、`AC-N04b`、`AC-N04c-delete`、`AC-N04c-omit`、`AC-P02-17a`、`AC-P02-18a`、`TC-P02-05`、`BL11-UX-02`、`BL11-UX-05`。

---

### 4.5 `FE08` 第③步「检查与试评」与第④步「确认冻结」（闭环 `PM-P0-01` & `Arch-2`）

#### 4.5.1 第③步「检查与试评」（`op019` / `op080–082`）
- **6 维只读预检矩阵（100% 只读，不占设备、不预留预算）**：
  1. 对象版本与接入就绪（四维独立记录 `AU10`；按 `DEC-104-01` 区分探索告警 vs 正式/专项阻断；并按 **2026-12-22 正式评测对象准入门槛分级补充条款 V1.0** 分级校验构建/替代证明）：
     - **一类自研可控部署对象（`SELF_HOSTED`，默认）**：完整校验 ① 固定发布版本、② 发布包或可重建输入、③ `build_sha256` 构建摘要、④ 非空依赖清单（禁 `latest/main`）、⑤ 观测声明；缺任一项或摘要无效时维持 `LIMITED` 并保留补证待办——探索评测告警可跑并打报告水印，**正式与专项阻断冻结和启动**；
     - **二类 SaaS / 第三方托管黑盒对象（`MANAGED_BLACKBOX`）**：不强求 ② 发布包/可重建输入与 ③ `build_sha256`，改须逐项校验 §5.1 规定的全部 5 项替代条件（固定版本标识或锁定**评测时间窗**＋可导出配置快照、`MANAGED_BLACKBOX` 声明与不可重建原因且禁止以平台/适配器镜像摘要顶替对象 `build_sha256`、非空已知依赖声明允许未知项标注 `UNKNOWN_MANAGED` 禁 `{}` 或虚构、观测声明明确 `BLACKBOX` 或受限 `TRACE` 且所选指标与该观测级别匹配、`op014` 独立连通验证＋`op013` 受控凭据引用＋最小权限＋公网出站/数据合规审批齐备）及 `SELF_HOSTED → MANAGED_BLACKBOX` 审批留痕；满足后进入**托管准入就绪态**，**常规正式评测放行**；
     - **高安全红线专项不默认放宽**：预检默认阻断 `MANAGED_BLACKBOX` 对象执行专项评测；确需对托管对象执行专项评测时，须校验存在**人类负责人逐任务特批豁免留痕**后方可放行；
     - **不降级底线**：探索评测（`LIMITED` 告警＋水印）、独立连通验证（`op014`）、凭据受控引用（`op013`）、权限隔离、公网出站/数据合规审批及业务与技术双签规则均维持不变，不因分级而降级。
  2. 执行器/适配器与受控环境（纯无设备占用任务标「不适用·免检」；**人工现场若占受控设备仍须核验环境非隔离态**）；
  3. 依赖资产状态（已发布、未停用、无质审暂停新引用）；
  4. P13 权限包与业务域隔离（同级冲突/缺分类报 `PACK_UNRESOLVED / 422`）；
  5. P06/P07 评分与评审资格（纯人工不要求自动裁判）；
  6. P14 预算估算（B1 仅记用量不拦；B2 仅估算可用额、绝不预留）。
- **有效预检强绑定（闭环 Architect-2）**：每次预检生成绑定当前 `configFullDigest` 的 `preflight_id`；未执行预检（`preflight_id == null`）或配置变更后旧预检（摘要不匹配）均视为无效，严禁进入冻结。
- **实质变更摘要重算与试评复用（`R-03`）**：变更对象、对象版本、档位、执行方式或指标配置均必须实时重算 `configFullDigest`，立即失效旧预检、旧试评与不再适用的业务/技术/质审确认；仅当全部依赖仍有效且精确回到原完整配置时方可复用原试评；技术确认始终绑定当前修订与完整摘要。
- **小样本试评（`op080–082`、`WA-03`）**：拆为 `PILOT(EXECUTE)`（零参考）与 `PILOT(SCORE)` 两段；外部已有记录模式缺少匹配当前配置的有效材料预核验时一律禁止试评与冻结。

#### 4.5.2 第④步「确认冻结」（`op020` / `op021` · 职责分离零冲突）
1. **P01 用例集利益披露只读前置合规校验（闭环 `PM-P0-01`）**：
   - `DEC-104-07`（被测技术负责人王工显式披露利益关联确认普通用例集并自动推送质审抽检）**归属 P01 资产中心（Part C 上游）执行**；
   - 本步仅展示**只读合规校验卡片**（读取 P01 所引用用例集的披露与周经理抽检复核状态；若高安全红线专项命中王工未完全回避，则阻断冻结并引导回 P01 处置）；
   - **彻底移除王工在 `FE08④ / op020` 的任何确认提交入口**；王工登录时本步所有确认与冻结按钮均置灰只读（服务端接口同步返回 `403` 并记审计，与 `TC-P02-03` 100% 一致）。
2. **多角色确认轨与只读态优化（`UX-P1-04` + `PM-P2-01`）**：
   - 失效确认卡展示「失效原因字段级差异对比」；
   - **业务确认（赵经理）**：支持套件合法继承或赵经理本人签署，完成后推送林工第④步待办通知；
   - **技术确认（林工）**：任何情况下不可继承，必须林工本人签署；
   - **专项质审复核（周经理）**：专项档位必选；
   - **非当前登录人负责的确认按钮默认置灰只读并提示「待 `<姓名>` 本人处理」**（服务端仍强制执行逐次角色鉴权与 403 审计）。
3. **原子冻结强门禁（`op021`）**：
   - 服务端同事务强检：① 存在有效且未过期 `preflight_id` 且匹配当前 `configFullDigest`（缺预检或旧预检返回 `PRECHECK_STALE / 409`）；② 6 维预检全通过；③ P01 用例集合规只读校验通过；④ 对应档位试评与全部签认齐全；⑤ 若为外部已有记录模式，**强制校验存在与当前 `(plan_revision_id, configFullDigest)` 精确匹配的有效材料预核验（缺少或换配失效一律禁止试评与冻结）**；⑥ 动态复检实时权限与裁判资格。
   - 通过后置 `plan_revision.status = FROZEN`、生成不可变 `run_manifest`（固定 `verdict_rule_version = V1.4 §5.3`；若对象为 `MANAGED_BLACKBOX`，同步固化 `hosting_tier`、固定版本标识或评测时间窗起止时间、可导出配置快照引用［如有］、不可重建原因与审批留痕，高安全红线专项一并固化人类负责人逐任务特批豁免留痕）、发 `plan.frozen`（专项派生唯一双盲批次 `HB-SPEC-*`）；**冻结绝不自动启动运行**。
4. **托管黑盒对象冻结确认与下游强制披露（2026-12-22 补充条款 V1.0）**：
   - 当被测对象为 `MANAGED_BLACKBOX` 时，`FE08④` 确认冻结页、冻结清单（`run_manifest`）及评测报告（P08）必须强制展示**不可关闭披露**：“本对象为 SaaS/第三方托管黑盒对象，未校验底层制品指纹（`build_sha256`），评测结论仅对应记录的版本标识/评测时间窗”；
   - 下游 P09 执行跨时间窗对比时，系统必须自动提示：“底层可能存在供应商静默变更，不可直接等同可复现回归”；
   - 启动运行（`op022`）及另起新运行复核对象就绪态时沿用同一分级准入守卫（`SELF_HOSTED` 缺证阻断、`MANAGED_BLACKBOX` 校验托管准入就绪态及专项逐任务特批豁免、探索按既定告警与水印规则放行）。
5. **外部配套环境探活/复位、多容器制品清单重验与停用字典精准校验（`AIEV-208` 顺位 1/2/4 增量 · 2026-12-23）**：
   - **配套仿真/只读库只读探活与在线探索阻断（顺位 1）**：第③步 `op019` 对已绑定配套环境执行 100% 只读探活（单环境 ≤5s，不占锁不扣预算），校验必需绑定、`env_role`（`SIMULATOR`/`READONLY_DB_SNAPSHOT`/`MOCK_TOOL_SERVER`/`SIMULATED_USER`）精确匹配、探针健康与快照版本一致及非只读类型复位钩子存在；缺绑定、角色错配或探针不可达时，在线正式、专项及物理依赖外部环境的在线探索评测均阻断启动（`422 COMPANION_ENV_REQUIRED / ROLE_MISMATCH / PROBE_FAILED`）并引导「去补齐」或切换「离线评测」；第⑤步完成后自动按 `attempt_id` 幂等触发复位钩子并将真实回执写入 `P04-UI-07`（优先核验复用 `op066/op076/op108`），超时/报错/无证据标 `FAILED_ISOLATED` 并告警，绝不虚构 `CLEANED`；
   - **多容器制品清单摘要预检与漂移重验（顺位 2）**：`SELF_HOSTED` 采用 `proof_mode = ARTIFACT_BUNDLE_MANIFEST` 时，凭合法 `compose-digests.lock.json` 与重算 `manifest_sha256` 通过第③步正式预检（不被误拦为 `LIMITED`）；未冻结候选版本任一容器摘要变更自动置 `REVERIFY_REQUIRED` 并阻断新正式/专项冻结（`409 MANIFEST_DRIFT_REVERIFY_REQUIRED`）；P08 冻结清单与报告快照披露「`SELF_HOSTED`（多容器制品清单锁版 · 未源码重建）」并支持折叠查验逐容器 `RepoDigests`，P09 跨版本对比高亮容器清单差异；
   - **停用参考字典精准校验（顺位 4）**：第③步仅对当前任务实际绑定的评分器所引用的参考字典校验可用性（不误伤无关任务）；引用已停用字典的未冻结草稿阻断冻结并提供直达 `P06-UI-01` 的补齐跳链，已冻结历史任务永久只读不变。
- **关联验收用例（100% 命中 CSV）**：`AC-N05a`、`AC-N05b`、`AC-N06a`、`AC-N06b`、`AC-N07a`、`AC-N07b`、`AC-N07c`、`AC-P02-24a`、`AC-P02-28a`、`TC-P02-03`、`TC-P02-05`、`BL11-R16-07`、`BL11-UX-04`。

---

### 4.6 `FE08` 第⑤步「运行与评分」：运行控制、暂停与恢复契约、三分支核清与证据隔离（闭环 `Arch-2` & `Arch-3`）

#### 4.6.1 唯一控运权限与分角色处置区（`UX-P1-04`）
- **运行控制唯一授权（闭环 Architect-2）**：启动（`op022`）、暂停、恢复、取消（`op023`）、另起新一轮独立运行**仅限绑定评测负责人（林工）**；业务负责人（赵经理）、质量审核人（周经理）、被测技术负责人（王工）等非授权角色在控件层全部隐藏或置灰只读，且前端处理器与服务端接口双重校验（越权返回 `403` 且绝不改变任何运行状态）。
- **分角色处置区**：
  - `EVAL`（林工）：运行控制主操作组 ＋ 只读查看运维核清/成本状态；
  - `OPS`（张工）：直达异常对账台按 `attempt` 追加核清事实（`op107`）与 `FE18` 隔离环境复位；
  - `COST`（成本管理员 · B2 视图）：展示预算用量查询入口（`A8-04`）与 B2 预算耗尽/未核清费用核查面板（B1 标明仅记录用量、不拦运行）。

#### 4.6.2 核心后台契约精确补齐（闭环 Architect-2 & `PM-P1-03`）
1. **启动运行（`op022 POST /api/v1/tasks/{id}/starts`）**：
   - **启动与另起运行前实时复核（闭环 Architect V2 · `DEC-104-01`）**：无论首次启动还是取消后另起新运行，受理前均必须通过 `AIEV-5 → AIEV-4/registry` 就绪查询 Port 实时复核所需接入面就绪态与资格——**正式/专项若对象已变为「需重验」或停用，在 202 受理前直接拒绝（不改变已冻结清单，禁止改写旧版）**；探索模式按 `DEC-104-01` 允许带警告快跑并固化启动当时接入态；
   - 复核通过后返回 **`202 Accepted` ＋ 异步受理回执 `Receipt{operation_id}`**（不保证顶层直接含 `run_id`）；
   - 前端受理后展示「启动受理中」，通过轮询 `GET /api/v1/operations/{id}` 与 `op119 GET /api/v1/tasks/{id}/runtime-records`（或 `op118`）获取权威 `run_id` 与真实状态投影，**绝不在 202 受理瞬间直接显示「运行中」**。
2. **用户暂停与三类 `WAITING` 恢复归口（`RUL-P02-03` + `A8-07`）**：
   - 保留后端 12 态及 `WAITING(wait_reason=USER_PAUSED)` 映射，默认业务前端仅展示纯中文 **「已暂停」**；
   - **明确区分既有 `op024` 与新增差异评审契约 `A8-07`**：
     - 既有 **`op024 POST /api/v1/runtime-checkpoints/{id}:resume`** **仅用于存在真实检查点的原尝试恢复**，必传 `checkpoint_id / resume_key / expected_version / input_evidence_refs`；
     - **无在途尝试时的用户暂停命令、持久化状态字段（`run.wait_reason + paused_by + pause_version`）以及三类 `WAITING`（`USER_PAUSED` / 人工等待 / B2 `BUDGET_EXHAUSTED`）的恢复授权、乐观版本与幂等重放**，登记为 **`A8-07`**，由 `AIEV-5` 与流程编排 Owner 先提交 OpenAPI 差异评审后再扩展公开合同，不私自篡改 `op024` 契约。
3. **取消即时拒新与 `op107` 三分支聚合核清**：
   - 发起取消（`op023/op079`）时，**服务端在取消事务提交瞬间立即拒绝该运行的一切新 `prepare/submit` 动作，绝不等待 Worker 下一次心跳**；下次心跳同时下发 `control.action=CANCEL` 与收缩后的 `control.allowed_actions=[query,cancel,artifacts,cleanup]`；
   - **`op107 POST /api/v1/attempts/{id}/reconciliations`** 是按 `attempt` 追加核查事实，区分三条分支：
     1. **多尝试仅部分核清**：仍有未核清 `attempt` 时运行继续保持 `RECONCILING`，严禁提前终结；
     2. **排队尚无 `attempt` 取消**：由 `workflow` 核实无已派发尝试残留后，直接原子置为 `CANCELLED`；
     3. **迟到回执**：原运行进入不可逆终态 `CANCELLED` 后收到外部迟到成功回调，仅写只读审计与补偿事实，**绝不改回 `COMPLETED`，亦绝不清掉已新启动的下一轮 `active_run_id`**；
   - 仅当同一运行全部待核事实收齐，才由 `workflow` 对**精确 `run_id`** 原子置 `CANCELLED` 并清除对应的 `active_run_id` 活动指针；清理状态 `cleanup_status` 与运行终态保持独立。
4. **跨运行独立证据补证强校验（R16 B1 / `BL11-R16-01`）**：
   - 「来源系统」「外部独立记录号」「补证依据」**三字段全部必填非空**（任一为空立即 `422` 拒绝）；
   - 词边界精确匹配：拦截平台内部号（`OBS-004 / JOB-SCR-002 / op011`）、纯版本号（`v2`）、上一轮旧号（`A-001`）及他项条目回执（`CHK-004 / IMP-CASE-01`），**但精确放行首次使用的合法新号 `A-0012`**；另起新一轮独立运行时必须按冻结样本重新初始化缺项并清空当前补证表单与成功提示（历史轮记录保持只读），按 `(source, record_id)` 查询真实持久化归属台账——**首轮已用过的 `A-0012` 在新轮再次提交必须按跨轮复用 409 拒绝且不增版**，冲突时保留表单输入、`gate_pass=false`、业务「接受」保持禁用。
- **关联验收用例（100% 命中 CSV）**：`AC-N08a`、`AC-N08b`、`AC-N08c`、`AC-N09a`、`AC-N09b`、`AC-N09c`、`AC-P02-32a`、`BL11-R16-01`、`BL11-R16-04`、`BL11-UX-04`。

---

### 4.7 人工现场采集（WP-17）与外部回传双分支 / AC-09 行级合并（闭环 `Arch-3` & `PM-P1-03`）

#### 4.7.1 人工现场采集（WP-17 `op084–087`）
- 仅 `op084–087` 属 `AIEV-28` 既有授权范围；心跳续租消费 Part C `op111`；不派发自动计算 Worker；**若人工现场采集占用受控实车/设备，同样必须绑定租约并完成清理核验，严禁仅因“纯人工”一概标 `NOT_APPLICABLE` 免检**。

#### 4.7.2 外部回传双分支、冻结前预核验顺序与评分闭环（`op011` / R16 H5 / `UX-P1-03`）
1. **待共同确认的两阶段回传核验顺序（闭环 Architect-3 关键疑问）**：
   - 针对「`AIEV-104` 要求换配后新包核验通过才能试评与冻结」与「`op011` 正式回传须带 `manifest_id + flow_id`（冻结才生成 `manifest_id`）」的时序衔接，R3 给出**推荐两阶段方案（待 `AIEV-5`、数据处理与方案管理 Owner 共同评审确认，不自行新开公开入口或伪造 `run`）**：
     - **统一强制门禁（消除歧义）**：外部已有记录模式下，**换配后缺少与当前 `(plan_revision_id, configFullDigest)` 匹配的有效材料预核验，一律禁止试评与冻结**。
     - **阶段 A（冻结前材料预核验，两阶段方案待共同评审）**：草稿态经 `op073/074` 上传并生成预核验记录 `precheck_id`，精确绑定 `(task_id, plan_revision_id, configFullDigest, file_sha256_list)`；一旦更换对象、版本、执行方式或指标重算 `configFullDigest`，原 `precheck_id` 立即失效，须重传匹配新配置的新材料；
     - **阶段 B（冻结后终态绑定与采信）**：第④步冻结生成不可变 `manifest_id` 后，经 **`op011 POST /api/v1/record-imports`** 将同一 `precheck_id + file_sha256_list` 终态绑定至 `(manifest_id, flow_id)` 完成正式受理（同步拒收或返回 `202` 可查异步失败原因），通过后生成 `import_verify_id`；
     - **补传精确全等与摘要核实**：AC-09 行级补传必须独立解析并精确全等比对 `pkg_id`、`flow_id`、`verify_id`、`item_id`（严禁子串前缀匹配导致 `FLOW-EXT-030 / VFY-030` 放行），并由服务端核验实际上传文件的 64 位 SHA-256 完整性（未核实不得宣称全维度通过）。
2. **多包并存、AC-09 行级补传与评分后出快照闭环**：
   - **接口归口明确标注**：大附件上传走 `op073/074`；整包提交、行级补传与显式采信在遵循 `RUL-12` 前提下优先作为 `op011`（`record-manifest/v2`）动作参数或 `op105` 行级补证提交，**明确列为待与数据处理/证据 Owner 共同评审的 `A-NEW-05` 增量（绝不沿用 `AIEV-28` 原授权）**；
   - **AC-09 强校验**：支持多包切换选择；行内补传必须校验**所选包号 × 流水号 × 核验记录 × 目标条目 × 非空 64 位摘要**全部匹配——任一错配（如给 `GEN-PPTX-01` 填入 `IMP-CASE-01`、`GEN-MD-02`、空值或错包号）一律拦截并保持 `QUARANTINED`；核验通过原位转为 `MERGED_FIXED`，**必测分母恒定为 `N` 不变**，重复键自动 `DEDUPED`；
   - **采信入评→评分/人评锁定→出快照（修正交互图 4）**：仅选中包消费一次（未选包维持待入评、并发重放幂等防重）→ 经证据 Port 固化事实并由 L4 `evidence` 发 `evidence.recorded` → **由 Part A `workflow` 统一消费并根据冻结逐指标计划派发 P06 自动评分（展示评分中、支持失败重试）与 P07 人工评测 → 混合路径必须等全部适用自动评分完成且 P07 质审锁定 → 才由 P08 发布不可变快照**，严禁未评分即发布快照；受派外部执行分支仍必验真实 `attempt_id`。
- **关联验收用例（100% 命中 CSV）**：`AC-N10a`、`AC-N10b`、`AC-N10c`、`TC-P02-06`、`BL11-R16-02`、`BL11-UX-03`。

---

### 4.8 `FE09` 全局运行台账（`op118`）与 `FE08` 第⑥步「复核、报告与验收」（闭环 `PM-P1-03` & `R16 H6`）

#### 4.8.1 `FE09` 五大平级子页签（`UX-P1-01`）
- 子页签：① **全局运行台账（`op118`）**、② **外部回传核验（`op011` & AC-09）**、③ **动作与 operation 详情（`P15-UI-02`）**、④ **清理与隔离（`P04-UI-07`）**、⑤ **CI / API 契约视图（`P08-UI-07`，唯一面向工程人员展示技术错误码与 JSON 契约）**。
- 业务前台①~④默认状态全中文白话筛选与展示，实时按 P13 撤权过滤，点击行展开 `op119` 试次明细或直达第⑤步。

#### 4.8.2 `FE08` 第⑥步「复核、报告与验收」
1. **历史不可变快照与当前轮次双区解耦（R16 H6）**：左侧「历史已发布不可变快照」（`snapshot_id / verdict / gate_pass / verdict_rule_version` 及探索启动接入态永久不变），右侧「当前最新轮次运行态与放行限制」（含探索运行期往返变更审计提示），严禁新轮次篡改旧快照 `gate_pass`。
2. **V1.4 §5.3 总体结论划界（`RUL-13`）**：强制失败与缺项并存先判「暂不能判定（需补齐缺项）」并并列两类明细；缺项补齐后强制失败仍在才转「拦截不通过」；历史 V1.3 快照不回溯重算。
3. **三态业务验收与下游衔接（闭环 `PM-P1-03`）**：
   - 业务负责人（赵经理）可执行三态验收决定：**① 接受（`ACCEPTED`）**（仅全部必测通过、无阻断失败、人评锁定时启用）、**② 附条件接受（`CONDITIONAL`）**（必填附带条件与复查期限，写入验收审计）、**③ 退回（`RETURNED`）**（必填退回原因，引导新建修订或整改）；
   - **失败样本回收至 P01 草稿**：对失败样本提供「回收到 P01 回归用例草稿」入口，严格携带固化 `snapshot_id + sample_ref`（对齐 R16 H3）；
   - **同对象轻量 Diff 衔接（P09）**：提供「与历史基线快照对比（P09 Diff）」直达入口，消费同一 `snapshot_id`；报告导出走 `op075` 实时鉴权下载票据。
- **关联验收用例（100% 命中 CSV）**：`AC-N12a`、`AC-N12b`、`AC-N12c`、`AC-P02-43a`、`AC-P02-43b`、`AC-P02-44a`、`BL11-R16-03`、`BL11-R16-08`、`BL11-UX-01`。

---

### 4.9 `AIEV-5`（Part A）研发子任务拆分与授权边界（闭环 Architect-T2）

| 类别 | Issue / 规划编号 | 对应 WP / 核心接口（`opXXX`） | 批次 | 精准授权边界与达标要求 |
| --- | --- | --- | --- | --- |
| **保留现有** | `AIEV-26` ＋ `AIEV-34` | WP-14/15：`op015–019/021/022/072/132` | B1 | AU16、三档/探索转正式、冻结只读锁与派生修订、`configFullDigest`、有效预检强绑定、`op022` 202 Receipt 查投影 |
| **保留现有** | `AIEV-29` | WP-15：`op080–082` | B1 | `WA-03` 试评执行/评分分段、`R-03` 完整摘要与 B→A 复用 |
| **保留现有** | `AIEV-27` | WP-16：`op023/024/051/052/062/079/106/107` ＋ **`op108`（用户侧真实 attempt 核验）** | B1 | 仅真实检查点用 `op024`；取消服务端即时拒新；`op107` 三分支核清；`op108` 仅限获准用户对真实 attempt 追加清理核验；跨运行证据隔离 |
| **保留现有** | `AIEV-28` | WP-17：**仅限既有授权 `op084–087`**（人工现场采集） | B1 | **严格守原授权范围，不把 `op011` 混入 `AIEV-28`**；人工占受控设备须核验清理 |
| **新增增量 A-NEW-05** | 外部回传编排与 AC-09 行级合并 | **`op011` 扩展**（待与数据处理/方案管理 Owner 共同评审承接） | B1 | 两阶段预核验/终态绑定、双分支分流、H5 同包同条目隔离、AC-09 原位合并与采信后 P06/P07 评分分流 |
| **历史不挪** | `AIEV-30` | WP-13/21/23：`op033/075/105/130` | B1 | 保持联调；后续证据增量单一归口 P08（`AIEV-10`） |
| **建议改挂** | `AIEV-36`（`backlog`） | WP-10：`op066/op111` | B1 | 建议由 P14（`AIEV-16`）归口，P02 仅记 `blocked_by` 依赖 |
| **新增 A-NEW-01** | 需求修订、确认与 `A8-07` 差异评审 | `op131/133/134/020`（含 P01 合规只读校验）＋ `A8-07` 暂停/等待恢复 | B1 | 严禁王工在 `op020` 签认；`A8-07` 先过 OpenAPI 差异评审 |
| **新增 A-NEW-02** | 全局运行台账与记录查询 | `op118/119` ＋ `op073/074` | B1 | `FE09` 全局运行台账 `UX-P1-01`、游标分页、撤权实时过滤 |
| **新增 A-NEW-03** | 控制层前端与 P1 体验优化 | 四大一级域导航、`FE01/08/09/19`、三态验收与回收/Diff | B1/B2 | V1.4 六步逐字对齐、5 档 0 溢出、默认业务态 0 英文枚举/技术码 |
| **新增 A-NEW-04** | 业务事件与 Outbox/Inbox 接线 | 10 项业务事件（含机器载荷）＋ 3 条完成队列 | B1/B2 | 显式类型化 Port、启动依赖校验、幂等与 DLQ 重放安全 |

---
## 5. Part B（L3 执行适配层含 WP-09 · `AIEV-4`）功能详细设计

> **任务归属**：[AIEV-4](mention://issue/01a2356a-4336-7432-977f-0c4292189933)（Owner：王健）｜**代码域**：`packages/backend/src/eval_platform/{registry(WP-09写入Port),execution}` + `plugins/{executors,adapters,tools}` + `apps/workers/{execution,browser}` + `web/src/features/capabilities(FE06)`｜**物理写入红线**：WP-09 保留在 `AIEV-4` 以闭合“对象登记→接入验证→执行适配”，但其数据库持久化**唯一写入方为 L4 `registry` 公开 Port**，严禁在 `execution` 域建平行对象表。

---

### 5.1 一级域「资产与对象」→ `FE03` WP-09 被测对象目录、多版本台账与停用反查（`op012 / op070 / op071`）

#### 5.1.1 核心字段定义表

| 字段名 | 后端字段 | 必填 | 校验与业务规则 |
| --- | --- | --- | --- |
| **对象唯一键与多版本** | `object_key` / `version_label` / `is_pinned` | 是 | 同 `object_key` 下登记多版本与多交互入口不重复计对象；`SELF_HOSTED`（默认）缺 ①～⑤ 任一项或 `build_sha256` 无效、`MANAGED_BLACKBOX` 未满足 5 项替代条件或未获准入审批时，自动标 `LIMITED`（「版本未固定·仅限探索」）并保留补证待办，正式/专项禁选 |
| **准入分级（部署可控性）** | `hosting_tier` | 是（默认 `SELF_HOSTED`） | 枚举：`SELF_HOSTED`（自研可控部署，默认） / `MANAGED_BLACKBOX`（SaaS/第三方托管黑盒）。向后兼容：未传或历史存量对象默认 `SELF_HOSTED`。**禁止自研对象降级绕过**：变更为 `MANAGED_BLACKBOX` 须提供方书面说明不可重建原因并经人类负责人或质量审核人审批留痕，写入不可篡改审计日志；多入口并存对象按入口或版本分别声明对应分级，不混用证明口径 |
| **托管黑盒替代声明** | `blackbox_declaration`（含 `version_or_window` / `non_reproducible_reason` / `approval_ref` / `config_snapshot_ref`） | `MANAGED_BLACKBOX` 必填 | 仅 `MANAGED_BLACKBOX` 启用，用于替代发布包/可重建输入与 `build_sha256`：① 固定版本标识或锁定评测时间窗（起止时间）及可导出配置快照（如有）；② 不可重建原因书面说明与审批留痕；③ 严禁用平台或适配器镜像摘要顶替对象 `build_sha256`；④ 搭配非空已知依赖声明（未知项显式标注 `UNKNOWN_MANAGED`，禁 `{}` 或虚构）及观测声明（`BLACKBOX` 或受限 `TRACE` 级别，仅绑定匹配指标） |
| **交付形态与交互入口** | `delivery_form` / `access_modes[]` | 是 | 交付形态与交互入口解耦（如同一容器同时暴露 API 与网页入口） |
| **三维预留与结构化依赖** | `vehicle_platform / sw_version / hw_config / model_lineage_meta` ＋ `dependency_manifest` | 正式必填 | 企业域默认 `"ENTERPRISE"`；按对象类型展示 RAG（知识库快照/索引/embedding/rerank）、模型（基座/微调/量化/芯片/工具链）、Agent（模型/提示词/工具集/目标环境）结构化依赖卡（`UX-P1-05`） |
| **变更面声明** | `affected_access_modes[]` | 登记新版本必填 | 仅精准标脏受影响接入面（如网页 DOM / API 字段）为「需重验」，旧版本与未受影响接入面保持就绪 |
| **职责分离控制** | `version_status` | 自动 | 被测技术负责人（王工）可提交 `PENDING_APPROVAL` 候选资料；**审核生效、停用与恢复仅限评测负责人（林工）或平台管理员（张工）** |

#### 5.1.2 交互与停用影响反查
- 停用版本前强制调用 `op071` 弹出影响反查弹窗：分列「历史已冻结任务（永久只读可追溯）」与「在建草稿（阻断并引导换版）」；停用与恢复均写审计。
- 任一有效就绪版本提供「以此对象新建评测任务 →」直达第①步「需求与对象」（全入口统一 403 角色校验）。
- **关联验收用例（100% 命中 CSV）**：`AC-N01a`、`AC-N01b`、`AC-P02-01a`、`AC-P02-02a`、`AC-P02-02b`、`TC-P02-04`、`BL11-UX-05`。
- **正式评测对象准入门槛分级补充条款（V1.0 · 2026-12-22 20:16 龙海燕确认生效）**：
  1. **适用原则**：本条款仅调整正式评测的构建证明准入门槛；探索性评测（缺材料标 `LIMITED`、告警运行并打报告水印）、接入连通验证（`op014`）、凭据受控引用（`op013`）、权限隔离、公网出站/数据合规审批及业务与技术双签规则均维持不变，不因分级而降级。
  2. **一类：自研可控部署对象（`SELF_HOSTED`，默认）**：公司自研、内网自建部署或可控容器/程序包交付的对象，完整保留 ① 固定发布版本、② 发布包或可重建输入、③ `build_sha256` 构建摘要、④ 非空依赖清单（禁 `latest/main`）、⑤ 观测声明。缺任一项或摘要无效时仍维持 `LIMITED` 并保留补证待办（探索告警可跑，正式与专项阻断冻结启动）。
  3. **二类：SaaS / 第三方托管黑盒对象（`MANAGED_BLACKBOX`）**：由外部平台/供应商/SaaS 托管且客观无法获取源码/镜像/发布包的对象，不强求 ② 发布包/可重建输入与 ③ `build_sha256`，改须同时满足 5 项替代条件方可进入**托管准入就绪态**并执行常规正式评测：
     - ① 提供方确认的固定版本标识，或无不可变版本 ID 时锁定**评测时间窗（起止时间）**并附可导出配置快照（如有）；
     - ② 显式声明 `MANAGED_BLACKBOX` 及不可重建原因（严禁用平台或适配器镜像摘要顶替对象 `build_sha256`）；
     - ③ 已知依赖声明（底层模型/知识库/工具/接入端，未知项显式标注 `UNKNOWN_MANAGED`，不得留空 `{}` 或虚构）；
     - ④ 观测声明（明确 `BLACKBOX` 或受限 `TRACE` 级别，仅绑定匹配该级别的指标）；
     - ⑤ 独立连通验证（`op014`）、受控凭据引用（`op013`）、最小权限及公网出站/数据合规审批齐备。
  4. **防绕过红线与强制披露**：
     - 禁止自研对象降级绕过：默认 `SELF_HOSTED`，变更为 `MANAGED_BLACKBOX` 须由提供方书面说明不可重建原因并经人类负责人或质量审核人审批留痕，写入不可篡改审计日志；
     - 高安全红线专项不默认放宽：确需对托管对象执行专项评测时，须由人类负责人逐任务特批豁免并随冻结清单留痕；
     - 冻结清单与评测报告（P08）强制不可关闭披露“本对象为 SaaS/第三方托管黑盒对象，未校验底层制品指纹（`build_sha256`），评测结论仅对应记录的版本标识/评测时间窗”；P09 跨时间窗对比自动提示“底层可能存在供应商静默变更，不可直接等同可复现回归”；
     - 多入口独立建档：同一对象若同时存在自研内网入口与 SaaS 托管入口，须按入口或版本分别声明对应分级，不混用证明口径。
- **研发知行（OfficeAgent）多入口并存口径说明**：
  - 研发知行（个人研发助手 / OfficeAgent）存在并行接入方式（内网后端 API、内网 Web 端以及外部开放平台飞书 Aily REST 端），在平台内按同一对象下独立版本/接入配置分别建档，**按入口分别声明 `hosting_tier`，不得混用证明口径**；
  - 内网可控部署的后端 API 与 Web 入口默认按 `SELF_HOSTED` 核验（完整保留 ①～⑤，缺材料维持 `LIMITED` 并保留补证待办）；
  - 飞书 Aily REST 托管入口（及经提供方书面说明客观不可重建并获人类负责人或质量审核人审批留痕确认属第三方托管黑盒交付的入口）可按 `MANAGED_BLACKBOX` 口径建档核验：须同时满足 5 项替代条件（含固定版本标识或评测时间窗、已知依赖与 `UNKNOWN_MANAGED` 声明、观测声明、`op014`/`op013` 及公网出站/数据合规审批），严禁用平台或适配器镜像摘要顶替对象 `build_sha256`；
  - 本口径说明仅界定准入与建档分级规则，**不改变研发知行当前作为生产环境的调用范围限制，亦不新增生产业务评测、公网外发或计费授权**（敏感接入标识与凭据引用仅存受控索引与凭据库，不入公开文档）。
- **多容器外部开源黑盒栈「制品清单摘要」子模式补充条款（`AIEV-208` 顺位 2 · 2026-12-23 批准增补）**：
  - 维持 `SELF_HOSTED`（默认）与 `MANAGED_BLACKBOX` 二级准入分级不变；在 **`SELF_HOSTED`** 下新增 `proof_mode` 子模式：`SINGLE_BUILD_DIGEST`（默认，沿用单条 `build_sha256`）与 **`ARTIFACT_BUNDLE_MANIFEST`**（多容器制品清单摘要）；
  - 当内网靶标机部署的多容器外部开源黑盒栈（如含强传染许可依赖、不能合入平台代码仓源码重建的开源编排或知识问答系统）选用 `ARTIFACT_BUNDLE_MANIFEST` 时，以「离线锁版镜像包 + `compose-digests.lock.json`（含 `schema_version`、`compose_file_sha256`、`containers[]` 至少 1 项且每条 `repo_digest` 匹配 `^sha256:[0-9a-f]{64}$`，严禁 `:latest` 或疑似明文密钥键名 `API_KEY`/`PASSWORD`/`SECRET`/`TOKEN`）+ 服务端重算整体 `manifest_sha256`」联合承接 `SELF_HOSTED` 第 ②（发布包/可重建输入）与第 ③（构建摘要）项证明；第 ①、④、⑤项、`op013`/`op014` 及双签规则均保持不变，严禁用平台或适配器镜像摘要顶替被测栈摘要；
  - 仅未被正式任务冻结引用的候选/草稿版本允许更新清单并自动触发 `proof_verification_state = REVERIFY_REQUIRED`；已被正式任务冻结引用的对象版本永久只读不可原位修改，容器升级必须新建修订版本。

---

### 5.2 `FE03` 接入配置登记与凭据安全引用（`op013` · `AIEV-35`）

- **凭据安全红线**：`op013 POST /api/v1/objects/{id}/access-profiles` 仅接受获准的非秘密引用标识（`SECRET_REF_*`），持久化前校验当前项目、对象 Owner 与凭据使用权；保存后前端与 `op071` **仅回读 `credential_configured` 布尔态与脱敏标识，绝不回显明文或可兑换引用**，绝不落入日志、审计或冻结清单导出。
- **内网出口校验**：目标端点强制走内网白名单，公网或内部管理地址立即拦截并记 `EGRESS_BLOCKED / 403` 审计。
- **跳配无损回跳（`UX-P1-05`）**：来源连接器未连接跳转 `FE18`、缺适配器跳转 `FE06`，均携带顶部蓝色返回条，补齐后无损回跳原表单。
- **关联验收用例（100% 命中 CSV）**：`AC-N02a`、`AC-N02b`、`AC-P02-05a`、`AC-P02-06a`、`TC-P02-02`。

---

### 5.3 独立接入验证、内部租约释放 `op064` 与 `PILOT(EXECUTE)` 隔离（闭环 Architect-1）

#### 5.3.1 独立验证调用身份与租约释放红线（彻底修正 R2 误用 `op108`）
1. **受理与建单（`op014`）**：`op014 POST /api/v1/access-profiles/{id}/validate` 由 `execution` 受理，通过显式注入的 `registry` 公开 Port 创建 `registry.validation` 记录，交 L5 `dispatch` 派发 `kind=VALIDATION` 工作项（**仅有技术 `work_attempt`，严禁创建正式 `run / attempt`**）。
2. **证据提交与受控资源释放（内部 `op064`）**：
   - Worker 领取 `ValidationBundle` 执行检查，先经 `op053/054` 上传证据（`EvidenceContext = VALIDATION`）；
   - **当独立验证 Worker 持有受控资源（如浏览器池/受控环境）时，必须调用内部 `op064 POST /internal/v1/resources/{id}/release`**，携带 `lease_id / resource_epoch / expected_cleanup_revision / reset_evidence_refs / cleanup_evidence_ids`（可选核对 `work_attempt_id / attempt_id`） 核对技术 `work_attempt`——**核验通过才回池；缺证据、旧代次或核验失败均严禁回池并置 `FAILED_ISOLATED / QUARANTINED`**；
   - **严禁独立验证 Worker 借用用户身份或调用用户接口 `op108`**（`op108` 仅保留给获准用户对真实正式 `attempt` 追加清理核验）。
3. **完成提交与批准分离（`op088`）**：
   - 释放/核验完成后，Worker 经 `op088 POST /internal/v1/work/{id}/complete` 提交 `VALIDATION` 分支类型化载荷 `ValidationCompletionPayload{validation_id, config_hash, material_hash, checks[], cleanup_evidence_ids}`（`result_ref = validation_id`）；
   - `op088` 同事务落库并写 Outbox（routing key `work.completed.validation` → 队列 `eval.work.validation.registry.v2`）；
   - **界面严格分开展示「接入检查通过」与「所需资格批准（`approved_by`）」**，严禁以 Worker 检查完成替代人工/治理批准。
4. **四维独立就绪（`AU10`）**：按 `object_version_id × access_mode × adapter_or_executor_ref × env_id` 独立落库；人工入口验证严禁替代网页/API 自动执行器重验。
5. **试评执行段隔离（`WA-03`）**：Part B 仅执行 `PilotExecutionBundle`（`allowed_purposes=[PILOT_EXECUTE]`，绝不含 `expected / reference / rubric / 评分令牌`），完成后经 `op088` 提交 `PilotExecutionCompletionPayload`（`EvidenceContext = PILOT`），不造正式 `run / manifest / score_job`。
- **关联验收用例（100% 命中 CSV）**：`AC-P02-06b`、`AC-P02-06c`、`TC-P02-02`、`BL11-R16-05`、`BL11-WA-02`、`BL11-WA-03`。

---

### 5.4 一级域「资产与对象」→ `FE06` 主执行器统一六动作与五类自动适配器

#### 5.4.1 唯一主执行器与统一六动作契约（`ExecutorLifecycle`）
- 模型（`ModelExecutor`）、Agent（`AgentExecutor`）、应用（`ApplicationExecutor`）各自实现唯一主执行器，严禁同一子任务叠层多执行器。
- 正式自动执行中明确区分 **`op106`（提交执行尝试 `attempt` 完成事实）** 与 **`op088`（提交工作完成事实）**。

| 动作 | 前置守卫与语义 | 动作账本与字段精准契约（闭环 Architect-1） |
| --- | --- | --- |
| **`1. prepare`** | 校验 `Bundle`、`work_grant`、租约与初态快照 | 写 `op051`；若服务端已取消（即时生效）或收到 `control.action=CANCEL/ISOLATE` 立即拒绝 |
| **`2. submit`** | 唯一幂等外部调用（仅传 `inputs`，绝不带 `expected/reference`） | **先调 `op051` 落账，再发外部副作用**；回执调 `op052` 保存精确接口字段 **`raw_state`**（领域展示名另做映射，绝不混淆）；取消事务提交后服务端立即拒新 `submit` |
| **`3. query`** | 查询外部真实状态与独立终态观测（`TerminalObserver`） | 保存 `raw_state` 后再映射规范态；HTTP 200 ≠ 业务成功；超时先 `query` 核查 |
| **`4. cancel`** | 显式声明 `SUPPORTED / UNSUPPORTED`；幂等下发并核实外部状态 | 取消 ACK ≠ 副作用已撤销；`UNSUPPORTED` 进 `RECONCILING` 等待结束或核清 |
| **`5. artifacts`** | 收集原始产出、SSE/工具轨迹、下载文件、独立回读截图/总线日志 | 校验目录/大小/类型，算 64 位 SHA-256 经 `op053/054` 上传，支持断点补交 |
| **`6. cleanup`** | 清理浏览器/临时目录/容器/子进程或复位设备并采独立核验证据 | Worker 持受控资源释放统一走内部 **`op064`**（核 `lease_id / resource_epoch / expected_cleanup_revision / reset_evidence_refs / cleanup_evidence_ids`）；缺证据/旧代次/失败置 **`FAILED_ISOLATED`**、资源 `QUARANTINED` 拒领 |

#### 5.4.2 五类自动适配器分批达标与两类非自动入口

| 类型 | 批次 / WP | 核心后台能力与安全隔离要求 |
| --- | --- | --- |
| **1. API 适配器** | **B1** / WP-11 | 同步/SSE/异步轮询回调、大附件引用、幂等键、`raw_state` 映射；凭据仅可信库解引用；内网白名单拦截公网（`403`） |
| **2. 网页适配器** | **B1** / WP-12 | 独立 `browser-worker`（Playwright）；**双侧隔离**：每工作独立 `browser context/profile` ＋ 服务端租户/测试账号/会话记忆隔离（F082）；DOM 漂移标脏「需重验」阻断正式/专项 |
| **3. 容器适配器** | **B2** / WP-27 | 固定镜像 SHA-256 `digest`、受限网与配额、专用 VM/沙箱，**严禁挂载宿主机 Docker socket** |
| **4. SDK 适配器** | **B2** / WP-27 | 固定 wheel 与受限子进程沙箱、防泄漏清理；不可信 SDK 不继承 Worker `service_key` |
| **5. 可执行程序包适配器** | **B3** / WP-33 | 固定摘要与架构（x86_64/ARM64/8295）；**必须采用 `argv` 数组传参严禁 shell 拼接**；进程组超时强杀与清理钩子 |
| **非自动：人工 / 已有记录** | **B1** / WP-09 | 免自动调用端点与凭证；不派计算 Worker；人工入口验证不替代自动适配器；人工若占受控设备仍须清理核验 |

- **关联验收用例（100% 命中 CSV）**：`BL11-WA-04`、`BL11-WA-06`、`BL11-WA-07`、`BL11-WA-08`。

---

### 5.5 隔离 Worker 后台运行契约与安全六红线（`op049 / op050 / op064 / op088`）

1. **纯出站拉取与批准清单校验（`op049`）**：无入站业务端口、无业务 DB 凭据、无 MQ 凭据；`dispatch` 将服务身份与 `ApprovedWorkerRegistration` 交叉核验，不符即拒、无匹配返 `204` 退避；升级先 `DRAIN` 核清再切换。
2. **心跳续租、即时拒新与 `work_grant` 收缩（`op050`）**：
   - Worker 携精确字段 **`epoch`、`generation`、严格递增 `sequence`** 心跳；
   - **取消提交时服务端同事务立即拒绝新 `prepare/submit` 动作，绝不等下一次心跳**；下次心跳响应同步返回精确控制结构 **`control.action`（`CONTINUE | CANCEL | ISOLATE`）与 `control.allowed_actions`（收缩为 `[query, cancel, artifacts, cleanup]`）** 及轮换收缩票据 `work_grant`。
3. **安全隔离六红线**：① 执行网与 `reference-api`/业务 DB 物理隔离；② 不可信代码不继承 `service_key`；③ 秘密仅驻可信库 `eval_worker_runtime`；④ 全出口走内网白名单；⑤ 插件按 `manifest/digest` 静态加载；⑥ 清理失败/旧代次/缺证强制 `QUARANTINED` 拒领。
- **关联验收用例（100% 命中 CSV）**：`BL11-WA-01`、`BL11-WA-03`、`BL11-WA-04`、`BL11-WA-05`、`BL11-WA-06`、`BL11-WA-07`、`BL11-WA-09`（AIEV-4 与 P14 对照 `BL11-WA-03/04/06` 重点验证无正式尝试释放、隔离拒领、旧票拒绝与重复完成只落一次）。

---

### 5.6 `AIEV-4`（Part B）研发子任务拆分与接口汇总

| 类别 | Issue / 规划编号 | 对应 WP / 核心接口 | 批次 | 核心达标验收点 |
| --- | --- | --- | --- | --- |
| **保留现有** | `AIEV-25` ＋ `AIEV-35` | WP-09：`op012/013/070/071` | B1 | 唯一写 L4 `registry` Port；多版本候选与停用反查；`AIEV-35` `credential_ref` 脱敏保存与安全回读 |
| **新增 B-NEW-01** | 接入验证控制受理与内部释放闭环 | `op014` ＋ 内部 `op064` ＋ `op088`（`VALIDATION / PILOT(EXECUTE)`） | B1 | 严禁验证 Worker 调 `op108`；按 `op064Request` Schema 核 `lease_id/resource_epoch/expected_cleanup_revision/reset_evidence_refs/cleanup_evidence_ids`；检查通过与 `approved_by` 分离 |
| **新增 B-NEW-02** | API 适配器与六动作账本 | WP-11：`exec-worker` + `APIAdapter` + `op050(epoch, control.action)` + `op051/052(raw_state)/053/054/064/106` | B1 | 同步/流式/异步/大附件/出口拦截/取消即时拒新 |
| **新增 B-NEW-03** | 网页适配器与双侧隔离 | WP-12：`browser-worker` + Playwright 独立 context + F082 + DOM 漂移标脏 | B1 | 双侧隔离与 `DEC-104-01` 精准标脏 |
| **新增 B-NEW-04** | 容器与 SDK 适配器 | WP-27：`RemoteContainerAdapter`（无宿主 socket）＋ `SDKAdapter` | B2 | 依赖隔离沙箱资格通过 |
| **新增 B-NEW-05** | 可执行程序包适配器 | WP-33：`ExecutableAdapter`（`argv` 防注入与进程组清理） | B3 | 架构与参数 Schema 校验 |
| **新增 B-NEW-06** | 执行器/适配器前端视图 | `FE06` 执行与评分能力（320px 0 溢出）＋ `FE18` 跳配回跳衔接 | B1/B2 | 与 `AIEV-5` 共用前端组件与白话报错体系 |

---

## 6. Part C（L4 / L5 外部消费契约与上下游对接设计）

> **治理红线**：Part C 能力**不挂入 P02（`AIEV-4/5`）业务开发任务**，P02 仅定义消费契约并登记 `blocked_by` 联调依赖；跨模块访问必须经显式注入的类型化 Port，启动时校验依赖，沿用既有 OpenAPI/事件 Schema 先补映射再评审必要增量，复核旧调用兼容、生成无漂移与幂等重放。

### 6.1 外部依赖矩阵与精确归属（闭环 `PM-P0-01` & `Arch-1/T2`）

| Part C 子域 | 层级 | 架构组件 / 仓库 | 核心接口 | 归属模块 / Issue | P02 消费契约与精确边界说明 |
| --- | --- | --- | --- | --- | --- |
| **C1. 资产、用例集确认与封存参考** | L4 | `registry`、`reference-api` | WP-06/08 | **P01（龙海燕，`AIEV-2`）** | 消费固定发布版本与 `AssetPublished`；**`DEC-104-07` 普通用例集利益披露与推质审归 P01 执行**，P02 第④步仅只读合规校验；执行 Worker 零访问 `reference-api` |
| **C2. 对象持久化底座** | L4 | `registry` 表 | `op012/013/070/071` | 保留在 `AIEV-4`（王健） | 物理唯一写入 L4 `registry` 公开 Port，禁双写 |
| **C3. 证据存储与四类上下文** | L4 | `evidence` | `op053–055/073–075/105/130`（报告另走 **`op060`**） | `AIEV-30` 保留；增量归 **P08（`AIEV-10`）** | 64 位 SHA-256 核验；**`EvidenceContext` 精确四类：`FORMAL / PILOT / VALIDATION / CALIBRATION`**（报告制品走 `op060`，不混入四类上下文） |
| **C4. 调度、租约、Epoch 与预算** | L5 | `dispatch` + `eval_worker_runtime` | `op049/050/061/062/064/066/076/088/106/108/111` | **P14（姜都，`AIEV-16`）**＋ infra（`AIEV-122/64`）；建议 `AIEV-36` 由 P14 归口 | 公平派工、租约/fencing/epoch、内部 `op064` 释放、`op050` 控制指令、B2 预算；**明确声明：`AIEV-125` 仅应用网关交付，不代表 `AIEV-122` 三仓联调完成** |
| **C5. 实时鉴权与业务域隔离** | L5 | `policy` | `op001/046/047/090–094/127/129` | **P13（王健，`AIEV-15`）** | 每次读写实时鉴权、消费 `pack.revoked` |
| **C6. 审计、Outbox 与运维复位** | L5 | `integration / operations` | `op040/048/067/138/139` ＋ 受控资源管理/复位 Port | **P15**（看板治理待设顶层 Issue 与 Owner） | 只追加 `audit_event`、Outbox/Inbox、`FE18` 隔离复位回刷预检（不自造未立项 `POST /leases/reset`） |
| **C7. 下游业务消费** | L1/L2 | P06/P07/P08/P09–P12 | 事件 + `manifest_id / snapshot_id` | `AIEV-6～14`（P08 增量见 `AIEV-165`） | 按冻结逐指标计划分流 P06/P07；混合路径等待评分完成与人工锁定后再由 P08 发快照；第⑥步支持回收到 P01 草稿与 P09 轻量 Diff；**凡冻结清单标记 `hosting_tier=MANAGED_BLACKBOX` 时，P08 报告快照须强制不可关闭披露未校验 `build_sha256` 及版本/时间窗边界，P09 跨时间窗对比须自动提示供应商静默变更风险** |

---

## 7. 非功能性需求、安全合规、后台事件与白话化报错规范

### 7.1 非功能性指标与响应式无障碍要求

| 维度 | 达标指标 |
| --- | --- |
| **接口响应与大附件** | 列表/详情查询 P95 ≤ 500ms；6 维只读预检 P95 ≤ 1.5s；冻结/启动受理 P95 ≤ 800ms（`op022` 异步返 202 Receipt）；大附件（≥162MB）内网 S3 直传与断点补交 |
| **幂等与并发控制** | 写接口支持 `Idempotency-Key`（同键同包幂等，同键异包 409）；方案/需求采用 `row_version` 乐观锁；冻结态严禁原位写；运行终态单调不可逆 |
| **5 档响应式与无障碍** | 全部 P02 页面（含 `FE01 / FE03 / FE06 / FE08①~⑥ / FE09①~⑤ / FE18`）在 **320 / 768 / 820 / 1024 / 1440px** 五档视口 **0 整页横向溢出**（窄屏表格局部滚动），支持语义化 `aria-label` |
| **实时鉴权与审计** | 控件层与服务端双重鉴权，撤权瞬间 403；全部关键操作、越权拦截、停用恢复、核清复位均写只追加 `audit_event` |

### 7.2 后台业务事件（12 项严格对齐 `events.schema.json`，`additionalProperties: false`）与 Worker 完成队列

> **机器源强制约束（闭环 Architect V2）**：下表「权威机器载荷」列**严格按 `docs/development-baseline/contracts/events.schema.json` 各事件 `properties.payload` 展开（`additionalProperties: false`，零漏列、零未声明额外字段）**；任何业务展示信息均放在「业务语义与关联投影查询」列中，不得擅自写入事件 payload。跨模块调用须坚持显式注入的类型化 Port 并在启动时校验依赖；先按当前 Schema 验证生产者示例与消费者重放，确需扩展时单列兼容差异共同评审，严禁私自放宽 Schema。

| 事件名称 | 生产者 → 消费者 | 权威机器载荷（严格对齐 `events.schema.json` 必填字段，`additionalProperties: false`） | 业务语义与关联投影查询 | 消费幂等与重放规则 |
| --- | --- | --- | --- | --- |
| `AssetPublished` | P01 → Part A / P12 | `asset_version_id, content_hash` | 资产新版本发布通知（展示用资产名/版本标签经 `registry` 投影查询） | 仅提示草稿可手动升级，**绝不自动替换已选/已冻结版本**；按 `event_id` 去重 |
| `plan.frozen` | Part A → 执行层 / P15 | `manifest_id, content_hash` | 不可变方案冻结完成（档位、`plan_revision_id`、`verdict_rule_version` 经 `manifest_id` 投影查询） | 不自动启动运行；按 `manifest_id` 幂等 |
| `run.started` | Part A `workflow` → P06 / P14 / 投影 | `run_id, execution_status, flow_id` | 运行启动事实（关联 `manifest_id`、起止时间经运行投影查询） | 按 `(run_id, aggregate_version)` 忽略乱序旧事件 |
| `run.ended` | Part A `workflow` → P06 / P14 / P08 | `run_id, execution_status, cleanup_status, ended_at, flow_id` | 运行终结事实，触发 B2 用量结算与汇总检查（关联 `manifest_id` 经投影查询） | 终态单调不可逆；按 `event_id` 与终态守卫幂等 |
| `evidence.recorded` | **L4 `evidence`（证据模块）** → **Part A `workflow`** | `evidence_id, context, content_hash`（其中 `context` 为 `EvidenceContext` 严格对象：`{kind: FORMAL, unit_id, item_key, flow_id}` / `{kind: PILOT, pilot_id, item_key}` / `{kind: VALIDATION, validation_id, item_key}` / `{kind: CALIBRATION, calibration_id, item_key}`） | 证据模块发布落盘事实；**由 Part A `workflow` 统一消费并根据冻结计划派发 P06/P07**（不设两处派发；关联任务/对象/回传号经投影查询） | 按 `evidence_id` 幂等防重复派评；人工分支不等 P06 |
| `score.completed` | P06 → Part A / P07 / P08 | `score_job_id, score_result_id, validity, flow_id` | 自动评分作业完成事实（具体分项判断经 `score_result_id` 查询） | 触发复核或混合汇总屏障检查，不覆写旧快照 |
| `review.required` | Part A / P06 → P07 | `manifest_id, unit_id, review_rule_ref, flow_id` | 触发纯人工/混合人工/专项双盲评审单元（任务与批次元数据经 `manifest_id / flow_id` 投影查询） | 按 `(flow_id, unit_id)` 幂等防重 |
| `review.completed` | P07 → Part A / P08 | `task_id, manifest_id, batch_id, round, locked_result_id, purpose, flow_id` | 人工评审批次满足仲裁/抽检并锁定完成（仲裁明细经 `locked_result_id` 查询） | 仅锁定后放行 P08 汇总；按 `(batch_id, round)` 幂等 |
| `snapshot.published` | P08 → P09–P12 / Part A | `snapshot_id, manifest_id, selection_hash, flow_id, published_at` | 不可变结果快照发布（`verdict / gate_pass / task_id / supersedes_id` 统一经 `op033` 读取不可变快照实体） | 全视图同源读取；按 `snapshot_id` 幂等，严禁被新轮篡改 |
| `pack.revoked` | P13 → 全受影响模块 | `grant_id, policy_version, revoked_at` | 权限授予实时撤销（受影响任务绑定列表由 `policy` 投影计算） | 撤权瞬间同步接口即 403，消息仅刷新缓存与前端视图 |
| `usage.recorded` | 执行层 / P14 → P14 / Part A | `usage_id, source_event_key, quantity, unit` | 资源/调用计量记账（金额与任务归属经 P14 预算账本投影查询） | 按 `source_event_key` 幂等去重 |
| `budget.exhausted` | P14 → Part A | `usage_id, account_id, work_id` | B2 预算到顶告警与停派信号（关联 `run_id / task_id` 经 `work_id` 投影反查） | 立即停派新试次、在途继续核查结算；按 `usage_id` 幂等 |
| **Worker 完成队列**（AMQP `eval.events.v2`） | `dispatch` Outbox → Control Inbox | `work.completed`（必填：`work_id, work_attempt_id, owner_kind, owner_id, status, result_kind, result_hash, kind`；可选：`result_ref, node_id, flow_id`），路由 `work.completed.{validation,pilot,execute}` → `eval.work.{validation.registry,pilot.plan_compiler,execute.workflow}.v2` | 异步驱动接入验证、试评与正式执行完成投影 | Inbox 按 `event_id` 去重、业务提交后 ACK；退避 `5s/30s/120s/600s/1800s` 进 `.dlq`，按原 `event_id` 幂等重放 |

### 7.3 中文白话化报错与技术错误码映射字典（前端默认业务态零技术码红线）

> **前端红线**：业务界面（默认业务态）与导出业务报告**严禁展示左侧英文技术错误码、底层状态枚举（如 `WAITING / USER_PAUSED / RECONCILING`）及 `opXXX` 编号**，必须展示右侧中文白话与下一步建议；英文技术码与 `opXXX` 仅写入 `audit_event`、DOM `data-error-code`、原型「研发分层标尺：开」注解及 `FE09 · P08-UI-07` CI/API 契约视图。

| 技术错误码 | HTTP | 前端默认业务态中文白话文案 | 界面引导下一步动作 |
| --- | --- | --- | --- |
| `IMPORT_MODE_NO_DIRECT_EXECUTION` | `409` | 「当前任务为“外部已有记录回传”模式，不需要在平台发起执行运行。」 | 隐藏启动按钮，引导使用外部回传核验 |
| `PRECHECK_STALE` | `409` | 「请先完成最新配置的 6 维检查，或配置变更后需重新执行检查后再冻结。」 | 展示变更字段差异，引导回到「③ 检查与试评」 |
| `PLAN_FROZEN_IMMUTABLE` | `409` | 「当前方案版本已冻结，不能原位修改。如需调整配置，请派生新修订版本。」 | 提供「派生新修订」按钮 |
| `CANCELLED_RUN_TERMINATED` | `409` | 「该轮运行已取消核清并永久终止，不能继续复用原运行号完成。」 | 提供「另起新一轮独立运行」 |
| `DUPLICATE_RUN_COMPLETION` | `409` | 「该轮运行已完成并生成不可变快照，无法重复提交完成。」 | 引导查看第⑥步已发布快照 |
| `EVIDENCE_SAMPLE_CONFLICT` | `409` | 「您提交的补证记录属于上一轮运行或其他样本条目，不能用于当前缺项放行。」 | 保留表单输入，引导核对后提交本轮目标条目记录 |
| `EVIDENCE_FIELD_REQUIRED` | `422` | 「请完整填写来源系统、外部独立记录号与补证依据后再提交。」 | 高亮缺失输入框 |
| `EVIDENCE_INVALID_INTERNAL_ID` | `422` | 「请填写外部归档系统的独立记录编号，不能使用平台内部样本号、接口号或纯版本号。」 | 聚焦记录号并展示合法示例 |
| `EVIDENCE_DIGEST_MISMATCH` | `422` | 「回传文件完整性校验未通过（文件摘要与清单不一致），已拦截入库。」 | 引导核对源文件后重传 |
| `EGRESS_BLOCKED` | `403` | 「目标地址不在平台批准的内网出口白名单范围内，已被安全策略拦截。」 | 引导更换内网地址或联系运维 |
| `PACK_UNRESOLVED` | `422` | 「当前任务的权限包配置存在冲突或缺失分类，暂无法放行检查。」 | 联系管理员修正权限绑定 |
| `PERMISSION_DENIED` | `403` | 「当前账号角色或授权范围不支持执行此操作，系统已记录访问日志。」 | 提示正确责任角色并保持状态不变 |

---

## 8. 验收标准、追溯矩阵、待共同评审与治理清单

### 8.1 统一可追溯验收矩阵概览（260 条全量，详见 R4 CSV）

- 配套 `P02-BL-1.1_统一验收追溯矩阵_R4.csv` 保留全部 **260 条唯一 ID**（原 R3 232 条 + 新增 28 条；Part A `180` + Part B `33` + Part C/跨层 `47`，其中 `BL11-R16-07` 已修正为 `P01 资产确认＋P02 第④步只读校验`），**新增「目标页面（FE口径）」列**对齐四大一级域与六步名称，并将 `BL11-WA-01~07` 执行状态据实标为「待核（需指向原平台仓候选提交与单测记录）」。
- 配套 `P02-BL-1.1_任务挂载与接口操作映射表_R4.csv` 共 **61 项（54 项 `opXXX` ＋ 7 项 `A8`）**，已同步修正 `op011 / op022 / op024 / op049 / op050 / op052 / op064 / op106 / op107 / op108` 与新增 `A8-07`。

### 8.2 待共同评审确认的合同细项与看板治理项（不代替人类或相关 Owner 裁定）

1. **须与相关 Owner 共同评审确认的 3 项合同细项**：
   - ① **`A8-07` 暂停与三类 `WAITING` 恢复契约**（`AIEV-5` + 流程编排 Owner）：明确无在途尝试的用户暂停命令、持久化位置及恢复授权/版本/幂等（保留 `op024` 仅用于真实检查点）；
   - ② **外部回传两阶段预核验/终态绑定时点与 `op011`（`A-NEW-05`）承接范围**（`AIEV-5` + 数据处理 Owner + 方案管理 Owner）：确认冻结前材料预核验如何衔接冻结后 `manifest_id + flow_id` 绑定，以及多包采信与 AC-09 行级补传归入 `op011` 扩展参数还是 `op105`；
   - ③ **受控资源运维复位端点与现有 `op064/066` 衔接**（`AIEV-4/5` + P14/P15 Owner）：沿用既有 OpenAPI 先补映射，不自造未立项 `POST /leases/reset`。
2. **待龙海燕终审拍板的看板治理与非 B1 阻断项**：
   - ① `AIEV-36`（`op066/op111`）由 P14（`AIEV-16`）归口、P02 仅记依赖；② `AIEV-1` 下补建 P15 顶层 Issue 及 Owner，WP-13 后续证据增量单一归口 P08（`AIEV-10`）；③ `DEC-104-03/04/05/06` 沿用原节点裁定。

### 8.3 真实验证边界与零成本回滚声明

- **验证边界**：R4 独立原型已在本地**真实无头 Chrome + Playwright** 通过 **16 视图 × 5 档视口（320/768/820/1024/1440px）0 整页横向溢出、0 控制台报错、默认业务态 0 技术码外露**，以及全部 PM R3 与 Architect V1/V2 复现场景回归测试，并经 `jsonschema.Draft202012Validator` 校验 `op064Request` 与 12 项事件载荷全通过；**真实后端、生产鉴权、PG/MQ/S3、车机硬件与 260 条产品用例均尚未执行**，不代表产品验收通过，亦不扩大 `AIEV-4 / AIEV-5` 既有 B1 开发豁免。
- **权限与回滚**：未修改 `main`、未改动业务代码仓、未覆盖 `P02-BL-1.0` 快照、未变更 `AIEV-40 / AIEV-104` 状态，零回滚成本。
