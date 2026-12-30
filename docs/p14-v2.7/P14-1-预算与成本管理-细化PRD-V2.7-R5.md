# P14-1 预算与成本管理｜完整记账规则、三模式与多维定价细化 PRD（V2.7-R5）

> **阅读导览**：首次阅读本文档时，建议先看 **§1.3 核心设计简要介绍** 快速建立全局认知；如遇到任何公式字母（如 `A = L - C - P - R`）、平台模块编号（如 `P01`/`P02`/`FE08⑤`/`EV13`）或专业缩写，可随时查阅紧随其后的 **§1.4 术语、公式代号与平台简称速查表**（共 46 条）。本版基于已合入 `main`（`9fee758`）的 PR #34（`V2.7-R3`）演进，逐条闭环 `AIEV-353` R2 与 R3 独立复验检出的全部遗留与新增缺陷（含 R3 全部 **8 项 P0、5 项 P1、1 项 P2**），并与已 `done` 交接的 `AIEV-350 TD-V2.0` 逐项对齐增量边界。

## 1. 模块定位与核心设计概览

### 1.1 本模块主要解决什么问题

在 AI 评测平台进入多项目、多模型常态化运行后，模型调用 Token 与人工评测工时会持续产生真实财务成本。随着项目级三模式管理与多模型差异化费率同时进入本期主线，本模块集中解决四类核心痛点：

1. **不同阶段项目缺少分级预算策略**：早期探索项目、常态研发项目与正式立项项目对成本统计和预算拦截的诉求不同，必须显式提供「不管控 / 仅统计成本 / 强制预算管控」三种项目级受控模式，消除“后台隐式建户管控”黑盒。
2. **多模型、分向 Token 定价失真**：不同厂商、不同模型以及输入（`INPUT`）与输出（`OUTPUT`）Token 之间单价差异可达数十倍，全平台单一费率无法准确核算真实评测成本，且缺少规范的厂商/模型元数据获取与分计费项缺价兜底闭环。
3. **财务记账链条分散、存在并发超支与重复扣费风险**：项目正式开户（含半开有效周期）、预算额度、并发冻结预留、按启动快照核算、签名计量、缺价留存与单侧分项确认、逐 run 实耗复算、暂估下修与四类释放、不可变原始用量事实与四类只追加账本分录、冻结快照补计、实耗跨零停派事实与 6 次退避单次重投必须在同一套可验证的财务守恒公式下运行，杜绝负余额、双重扣费、估算混入实耗、补计 Token 翻倍、静默清数或捏造 `¥0`。
4. **权限边界与 4.30 角色体系待统一**：需与全平台 4.30 精简角色体系对齐（独立只读审计员延至 V1.1），同时守住职责分离（项目降级审批与全局单价发布互不兼授）、逐动作主体鉴权（只读访客与无权审批员零改账）、按主体 `principal_id` 隔离（防止同角色双人越权或跨主体通知泄漏）与三维度实时撤权底线。

### 1.2 在整个系统中的位置与跨模块关系（图 1）

P14-1 位于评测平台的**项目级财务核算、多维定价与预算门控层**，严格作用于具备明确项目归属（`project_id`）的项目级作用域（即 `AIEV-259` 定义的 ③ 已关联项目、④ 待关联独立项目、⑤ 企业评测中心选型项目，绝不改变 ① 个人探索 12 元与 ② 部门探索 38 元独立探索池）：

- **上游衔接资产库（P01）与项目设置域**：从 P01 已发布的模型资产只读同步规范的「厂商 + 模型标识」清单（`API-08b`），不在本模块重复建设资产维护表单；在「项目设置 → 预算与成本」与「平台管理 → 预算与用量」提供双入口同源配置，已归档项目（`ARCHIVED`）所有写入接口（含正式开户 `API-01a`、配置 `API-03`、切换 `API-10`、启动 `API-05`）统一返回 `409 PROJECT_ARCHIVED` 只读拦截。
- **横向协同任务编排（P02 · `FE08⑤`）与受控设备资源池（P14-2 · `AIEV-163`）**：任务派发前，P02 先按项目模式调用本模块预检（`API-04`）与放行/冻结预留（`API-05`），再向 P14-2 申请独占物理设备租约（如座舱台架 `HIL-03`）；两个模块后端互不直接查表，且按「12-23 方案 B」**V1 阶段严守零设备计费**（设备计费事件 `EVT-01 = 0`、设备账单 `= 0`、设备费用事件 `EV13 = 0`）。
- **下游输出至评测报告（P08）与审计告警（P15-1 / P15-2）**：仅在实耗确认写入只追加账本的同一个事务里，经本地发件箱（Outbox）向 P08 推送封闭四字段费用确认事件 `EV13`（`usage.recorded`）；所有配置变更与 `403 / 409 / 422` 拒绝均落只追加审计记录；Outbox 第 3 次投递失败触发 `delivery_alert`、第 6 次失败转 `EXHAUSTED/DEAD`，P15-2 保持双告警键（`dlq` 按事件与 `meter > 5m` 按项目每 60 秒采样、冷却 10 分钟）相互独立；缺价滞留超 24 小时自动告警独立单价管理员。

> **图 1｜P14-1 系统位置与跨模块总装配图**：高清可放大矢量 SVG 见同版离线 HTML PRD（`prd-v2.7-r5.html#fig-1`）。

### 1.3 核心设计简要介绍

本模块围绕**「三种项目级管控模式与双户物理隔离、按启动快照与资金守恒的四类只追加记账闭环、多维分项定价与诚实补计体系、逐动作按主体鉴权与故障保守底线」**展开设计，既覆盖完整财务与并发边界，又避免过度建设：

1. **三种项目级预算管理模式、启动快照固化与双户物理隔离**：平台让每个项目显式选择一种管理模式，且**每次运行启动时立即固化 `mode_at_start` 与绑定 `account_id`，后续结算始终读取启动快照而绝不按项目当前模式追收或错挂户**。**不管控模式（`UNMANAGED`）**启动时 `account_id = null`、`reservation_id = null`，估算绝不写入用量事实，仅于完结时留存一次实耗原始用量且金额留空（禁显 `¥0.00`）、零凭证、零 `EV13`；即便项目在运行期间升级为仅统计，旧不管控运行仍零计费，仅升级后新启运行按新模式计费。**仅统计成本模式（`COST_TRACKING_ONLY`，新建项目默认）**固定将新运行与新用量记入成本跟踪账户（`TRACKING_ACCOUNT`），既确保从强控降级（`E4`）后历史正式户永久只读，又保证双户并存时新正式户（`A = L`）不被跟踪消耗冲减；参考上限 80%/100% 两级提醒严格按**原始精确值**比较（仅展示时舍入，如 `6200/7790 = 79.59%` 绝不提前触发 80% 预警）。**强制预算管控模式（`STRICT_BUDGET_CONTROL`）**要求绑定当前生效周期 `[cycle_start, cycle_end)` 内的正式预算账户（`FORMAL_BUDGET`，预开未来户处于 `PENDING_EFFECTIVE` 不可提前花用）且 `A > 0`；脱离强控时按项目全账户汇总检查 `ΣR = 0 && ΣP = 0`，预开新户绝不绕过旧户在途责任。
2. **唯一可用额公式、四类只追加账本分录、实耗跨零停派与四类释放**：所有项目的资金账务严格遵循守恒公式——**当前可用额（`A`）= 核定预算总额（`L`）− 已确认消耗（`C`）− 暂计消耗（`P`）− 冻结预留额（`R`）**，币种 `CNY`、字段与累计上界统一严守 `DECIMAL(14,2)` 可存最大值 **`999,999,999,999.99`**（超上界一分即拒 `409 AMOUNT_RANGE`）。系统将不可变原始用量事实（物理表 `dispatch.usage_entry`，逻辑称 `usage_fact`）与只追加账本分录（`RESERVE / PROVISION / CONFIRM / RELEASE`）彻底分离：项目 Token 总量与分模型排行按唯一 `usage_id` 聚合且不含启动估算；暂估下修先全额冲回 `P`、确认实耗并同步核销对应预留 `R`；四类释放（零调用失败全释、已耗释余、待核 `hold` 分阶段释放、未决不明释 0）与超预占溢出扣 `A` 均以 `(project_id, run_id, reservation_id, release_seq)` 可回查防重；仅强控有效正式户真实 `CONFIRM` 使 `A` 首次从 `> 0` 跨至 `<= 0` 时，同事务置 `stopped = true`、递增 `account_version`、写入 `dispatch.crossing` 并单次发出 `EVT-03a`（回正不擅自解除）。
3. **多维模型单价体系、分计费项事实优先留存与诚实补计（`DEC-P14-04`）**：单价表按「计费项 + 厂商 + 模型标识 + 半开 UTC 生效区间 `[valid_from, valid_until)`」维护；**`pricing_type`（`PAID | FREE_INCLUDED`）与 `price_match_level`（`EXACT | PROVIDER_FALLBACK | NONE`）正交分离**（精确免费命中级仍为 `EXACT`）。单发、模板与批量导入（RFC-4180 CSV / JSON，上限 200 条）统一先验字段类型与完整时间格式（拒 JSON `null` 免费说明、拒 `"2026-12-01oops"`、拒超 6 位小数单价或折扣 `0.0000004`）、再按任意精度十进制 `ROUND_HALF_EVEN` 计算，批内与库内交叠原子回滚 `409 PRICE_CONFLICT`。演练与正常启动完结共用「先落不可变事实、再分项查价」路径：输入有价当场确认 `¥8.00`、缺失侧保留 `UNPRICED`（全缺留存 2 条 `UNPRICED`，绝不丢弃事实或提示确认 `¥0.00`）。补计（`API-11`）由 `PRICE_APPROVER`（全局/脱敏模型维度，零 `project_id` 透出；安全管理员直调全局/按模型入口拒 `403`）与获权 `SECURITY_ADMIN`（单条 `usage_id` / 授权项目级）双入口触发，跨项目全局作业对局部安全管理员仅投影授权项目子集明细与小计且禁止整单重试（`403`）；受理校验动态实版本，原时点 0 条有价即返 `422 PRICE_MISSING` 零建单，推进时按三可达态诚实区分 `CONFIRMED / PARTIAL_UNRESOLVED / FAILED_AMOUNT_RANGE` 并支持重试未解决项且绝不重复确认已入账项。
4. **逐动作按主体鉴权、职责分离与全写/异步推进 503 保守底线**：本模块对齐 4.30 统一 6 类系统角色（独立只读审计员延至 V1.1）并给出原 4 个前台视角到 6 类职责、独立权限与原型 8 身份样例的显式映射；**启动、缓存排除、完成与取消结算逐动作校验主体、项目、运行与写权限**（只读访客 `VIEWER`、技术运维 `TECHNICAL`、纯安全管理员均禁写且零改账）；`TECHNICAL` 默认仅只读状态（金额脱敏，显式授 `BUDGET_READ` 才见金额）；`EVALUATOR` 视图 1 依赖独立 `BUDGET_READ` 可见项目余额、视图 3 `FE08` 始终隐藏可用额 `A` 防余额反推；全部列表、详情、回执、冲突响应与推进通知严格按 `principal_id + project_scope` 隔离（双主体 `PRICE_APPROVER` 零跨主体通知泄漏）；取消态任务启动前重检阻断（`409 TASK_CANCELLED`）；人工重投（`API-12`）强验 `replay_reason >= 5` 非空白字与在途锁定（`409 REPLAY_IN_PROGRESS` 不递增版本）；`503` 期间全写入口及前端异步终态推进一律拦截并保留最后可验证状态。

### 1.4 术语、公式代号与平台简称速查表（共 46 条）

> 下表覆盖本文档出现的全部公式字母、预算模式、计费状态、跨模块简称、事件编号与底层工程机制。在配套离线 HTML PRD 中支持按分类筛选与关键词秒查。

| 分类 | 术语 / 代号 | 中文全称 | 通俗解释 | 关键边界或示例 |
| --- | --- | --- | --- | --- |
| 财务公式 | `A (Available)` | 当前可用预算额 | 当前还能用来为新任务冻结预留或支付实际消耗的剩余预算余额。 | 按唯一可用额公式计算：A = L - C - P - R；仅强控模式正式账户有效。 |
| 财务公式 | `L (Limit / limit_amount)` | 核定预算总额 | 本项目当前预算周期内经立项批复的总预算上限（人民币，精确到分）。 | 正式预算账户要求 0 < L <= 999,999,999,999.99；仅统计成本跟踪账户恒为 L = 0。 |
| 财务公式 | `C (Confirmed / settled_amount)` | 已确认消耗 | 已经完成签名计量核实、按生效单价算清金额并正式写入只追加账本的累计花费。 | 每笔确认对应唯一正式凭证 LED-*，单笔与累计上限严守 DECIMAL(14,2) 999,999,999,999.99。 |
| 财务公式 | `P (Provisional / provisional_amount)` | 暂计消耗 | 已收到中间计量但尚未最终核实结清的临时估算花费，用来先占住对应预算避免误判余额。 | 待最终确认时，系统先全额冲回 P，再按实耗写入 C 并同步核销对应预留 R。 |
| 财务公式 | `R (Reserved / reserved_amount)` | 冻结预留额 | 在强制预算管控模式下，任务启动前按预估花费上限预先锁定的资金，用来防止多个任务并发启动时超支。 | 实耗确认时优先抵扣 R；任务正常结束、取消核清或待核分阶段释放后，未用完的 R 写 RELEASE 分录释放回 A。 |
| 财务公式 | `A = L - C - P - R` | 唯一可用额守恒公式 | 全模块最核心的资金守恒规则：当前可用额 = 核定总额 − 已确认消耗 − 暂计消耗 − 冻结预留额。 | 例：总额 L=1000、已确认 C=180、暂计 P=0、预留 R=400，则当前可用额 A = 420 元。 |
| 财务公式 | `ROUND_HALF_EVEN` | 银行家舍入法（四舍六入五成双） | 财务精确到分（0.01 元）时采用的舍入规则：逢 5 看前一位，奇进偶舍。 | 以精确十进制完成数量×单价×折扣运算（严禁乘法前静默截断精度），最后统一舍入一次。 |
| 模式与账户 | `UNMANAGED` | 不管控模式 | 三种项目级预算管理模式之一：仅于运行完结时记录实际原始用量，不查单价、不生成账单、不拦预算。 | 启动时 account_id=null、reservation_id=null；流水与报告标「不管控·未计价」，严禁显示虚假 ¥0。 |
| 模式与账户 | `COST_TRACKING_ONLY` | 仅统计成本模式（新建项目默认） | 三种项目级预算管理模式之一：按多维单价算费写账本发报告事件，但零预留、不拦启动、不触发耗尽停派。 | 新运行固定挂 TRACKING_ACCOUNT（保护历史正式户只读）；参考上限 80%/100% 按原始精确值比较提醒。 |
| 模式与账户 | `STRICT_BUDGET_CONTROL` | 强制预算管控模式 | 三种项目级预算管理模式之一：要求绑定当期有效正式预算户且 A > 0，启动前锁序冻结预留 R，缺价或余额不足直接拦截。 | 真实 CONFIRM 消耗首次使 A 由 >0 降至 <=0 时，置 stopped=true、落 crossing 并发单次 EVT-03a。 |
| 模式与账户 | `FORMAL_BUDGET` | 正式立项预算账户 | 具有核定预算总额（L > 0）和明确半开起止周期 [cycle_start, cycle_end) 的正式预算户，支持强控与余额冻结。 | 在接口返回中使 has_active_account = true；降级 E4 后保持永久只读，新仅统计用量不写入正式户。 |
| 模式与账户 | `TRACKING_ACCOUNT` | 成本跟踪账户 | 承接「仅统计成本」模式全部新运行与新用量费用流水的记账挂靠账户，与正式户物理隔离。 | 数据库强约束 L = 0、R = 0、永不触发停派，且新开正式户时历史跟踪费用绝不冲减新正式户额度。 |
| 定价与计量 | `DEC-P14-04` | 多维模型单价与元数据兜底决策 | 2026-12-29 纳入本期 P14-1 的核心范围升级：将模型 Token 定价从全平台单一费率升级为按厂商、模型与输入/输出方向分别定价。 | 配套包含 P01 模型元数据目录发现、RFC-4180 CSV/JSON 预览导入与 L1/L2/L3 三级查价兜底。 |
| 定价与计量 | `provider / model_code` | 模型厂商 / 具体模型标识 | 定位模型单价的两个核心维度：provider 为小写英文厂商名（如 openai、deepseek），model_code 为具体模型 ID（支持斜杠如 qwen-max/trial）。 | 当单价管理者显式把 model_code 配为 '*' 时，代表该厂商的 L2 正价通配兜底价。 |
| 定价与计量 | `charge_item` | 计费项 | 区分不同费用来源的计费条目：model.tokens.input（输入 Token）、model.tokens.output（输出 Token）、p07.seconds（人工工时）。 | 输入与输出拆开维护各自 UTC 生效时间轴；受控设备在 V1 零计费，不进入计费项。 |
| 定价与计量 | `L1 / L2(*) / L3` | 三级确定性查价链与正交定价类型 | 查价命中级 price_match_level 严守三值枚举：L1 精确（EXACT）→ L2 厂商通配 '*'（PROVIDER_FALLBACK）→ L3 缺失（NONE）；pricing_type 独立标记 PAID / FREE_INCLUDED。 | 精确免费项命中级仍为 EXACT、pricing_type 为 FREE_INCLUDED，绝不混为第四种命中级。 |
| 定价与计量 | `UNMANAGED_USAGE_ONLY` | 不管控原始用量态 | 项目启动快照为不管控模式时上报的实际用量记录状态：只留存原始用量，永不计价、零凭证、零 EV13。 | 即便项目在运行期间升级为仅统计，旧不管控运行仍保持本态不被追收，禁显 ¥0。 |
| 定价与计量 | `UNPRICED` | 缺价待补价态 | 需要统计成本但原发生日缺少有效单价时的流水状态：先留存不可变事实并标「待补价」，绝不丢弃或按 ¥0 结清。 | 正常启动完结与演练共用先落事实再计价路径；滞留 >24h 告警独立单价管理员，待 API-11 补计。 |
| 定价与计量 | `PENDING_AUDIT` | 待核实工时态 | 人工评测工时（P07）上报时数量为空（quantity = null）的挂起状态：不按 0 元结清、不释放预留、不发报告事件。 | 等待经授权的审核补证明确真实工时或豁免后，再一次性转正入账。 |
| 定价与计量 | `LED-* / LEDGER_POSTED` | 财务账本凭证编号 / 已入账态 | 只追加财务账本（budget_ledger）中每笔正式确认扣费的唯一凭证号前缀（如 LED-2026-801），另含 RESERVE / PROVISION / RELEASE 分录。 | 只追加不可删改，历史凭证即使在项目切换模式或修改单价后也永久保持原样。 |
| 模块与事件 | `P01 / P02 / P07 / P08 / P12` | 上下游协作模块编号 | P01=资产库与模型管理；P02=评测任务编排调度；P07=人工评测工时；P08=评测报告与统计；P12=智能助手。 | P14-1 从 P01 读模型清单，与 P02 协同任务门控，接收网关/P07/P12 签名计量，向 P08 推送确认费用。 |
| 模块与事件 | `P14-1 / P14-2` | 预算成本模块 / 受控设备资源池模块 | P14-1 是本模块（预算与成本管理）；P14-2（AIEV-163）管理需独占使用的物理设备与专用环境（如座舱硬件台架）。 | 两模块后端零同步互查；按「12-23 方案 B」，P14-2 在 V1 阶段完全不产生设备计费。 |
| 模块与事件 | `P15-1 / P15-2` | 审计合规模块 / 监控告警模块 | P15-1（AIEV-166）承接只追加安全审计与合规留痕；P15-2（AIEV-167）承接运行监控与失败告警通知。 | 所有预算配置修改、越权拒绝、连续投递失败与缺价超 24 小时均对接 P15-1 / P15-2。 |
| 模块与事件 | `FE08 / FE08⑤` | 评测任务详情页与第 5 步派发门控 | FE08 为任务详情与启动页面；FE08⑤ 指任务派发前把「预算与权限原因」和「物理设备租约原因」分栏展示的三步无环门控。 | 任务取消或撤派发权后，刷新预检仍硬阻断启动与冻结预留（409 TASK_CANCELLED / 403）。 |
| 模块与事件 | `HIL-03 & LEASED_SELF / LEASED_OTHER` | 物理台架示例编号与设备租约状态 | HIL-03 为硬件在环座舱台架示例；LEASED_SELF 表示当前任务已拿到租约，LEASED_OTHER 表示正被其他项目占用。 | 跨项目查看时只显示 LEASED_OTHER 并隐藏占用方名称；另有 AVAILABLE（空闲）与 QUARANTINED（隔离）。 |
| 模块与事件 | `EV13 (EVT-02: usage.recorded)` | 费用入账确认事件 | 实耗确认写入财务账本后，在同一个数据库事务里通过发件箱推送给 P08 评测报告的封闭四字段事件。 | 包含唯一 UUID（usage_id）、来源键、数量与单位；复用 D1 2.0 账本聚合与历史 model.tokens 兼读。 |
| 模块与事件 | `EVT-03a (budget.exhausted)` | 预算耗尽暂停新派发事件 | 仅在强制预算管控的正式账户真实 CONFIRM 消耗首次使 A 由 >0 降至 <=0 时落 crossing 并发出一次。 | 生产侧含 usage_id、account_id 及可空 work_id（消费侧按 D1 §3 允许省略）；冻结恰满与非强控永不触发。 |
| 模块与事件 | `EVT-01` | 受控设备计费事件（V1 停用） | 原规划用于设备占用计费的下游事件；按「12-23 方案 B」裁决，V1 阶段彻底断开，全链路设备 EVT-01 恒为 0。 | 待 V2 阶段若启动设备计费（议题 D-03）时再行评估启用。 |
| 角色与机制 | `4.30 统一 6 角色 & CUT-P15-02` | 全平台精简角色体系 | 包含项目成员（EVALUATOR）、项目负责人（PROJECT_OWNER）、安全管理员（SECURITY_ADMIN）、独立单价管理员（PRICE_APPROVER）、技术运维（TECHNICAL）、只读访客（VIEWER）。 | 按 CUT-P15-02 独立审计员延至 V1.1；原型 8 个身份样例是对 6 角色加作用域/双主体/独立权限的测试实例化。 |
| 角色与机制 | `D-02` | 降级审批与全局定价职责分离原则 | 安全管理员（负责项目预算降级与失败重投）与独立单价管理员（负责全局模型单价发布）互不兼授。 | 独立单价管理员零业务项目账单权与零 project_id 暴露；全局定价接口不依赖项目列表接口。 |
| 角色与机制 | `AIEV-259 ③④⑤` | 项目级作用域边界 | 指具备明确项目归属（project_id）的三类项目：③ 已关联项目、④ 待关联独立项目、⑤ 企业评测中心选型项目。 | 本模块三模式仅覆盖 ③④⑤，绝不改变 ① 个人探索（12 元）与 ② 部门探索（38 元）独立探索池。 |
| 角色与机制 | `DEC-P14-05 / 06 / 07` | 三项前置产品规则裁决 | DEC-P14-05：新建项目默认「仅统计成本」；DEC-P14-06：仅统计模式下缺单价不拦启动；DEC-P14-07：放宽/降级管控仅安全管理员可执行。 | 均已由总产品负责人拍板定案，作为 V2.7 不可回退基线。 |
| 角色与机制 | `12-23 方案 B` | V1 零设备计费基线方案 | 2026-12-23 确立的架构裁决：V1 阶段仅对模型 Token 与人工评测工时计费，受控物理设备只管独占租约、不计费。 | 核心验证指标：设备 EVT-01 = 0、设备账单 = 0、设备 EV13 = 0。 |
| 角色与机制 | `CAS (expected_version / mode_version)` | 乐观锁并发版本校验 | 修改配置、单价、补计或触发重投时必须携带当前实读版本号（禁止写死 1）；期间已被改动则拒绝并返回 409。 | 空值、负数或非整数版本号一律返回唯一 422 错误码，防止误写或并发脏覆盖。 |
| 角色与机制 | `Idempotency-Key` | 防重提交幂等键 | 调用方为每次写请求附带的唯一业务标识；当网络抖动重试或重复点击按钮时，服务端直接返回首次处理结果而不重复扣费或重复递增版本。 | 所有资金、配置、单价、补计与重投写接口（POST/PATCH）均强制要求携带。 |
| 角色与机制 | `X-Project-Id` | 项目作用域请求头 | 用于声明本次接口调用归属哪一个具体项目的 HTTP 请求头（UUID），同时驱动数据库行级安全隔离（RLS）。 | 项目级接口强制携带；平台全局定价与全局脱敏补计接口不强制携带此头。 |
| 角色与机制 | `GiST 半开区间 [valid_from, valid_until)` | 单价生效时间防重叠约束 | 数据库利用区间排斥索引确保同一计费维度下任意两版单价的 UTC 生效时段左闭右开且绝不重叠。 | 日期型 YYYY-MM-DD 规范映射到 UTC 00:00:00Z；严格拒绝非法日期后缀（如 2026-12-01oops）。 |
| 角色与机制 | `Outbox & 5 级退避 / EXHAUSTED` | 本地事务发件箱与分级重试机制 | 账本确认落库时把待发事件同事务写入本地发件箱表，后台按 5s → 30s → 120s → 600s → 1800s 依次重试投递。 | 第 3 次失败写 delivery_alert 告警 P15-2，第 6 次失败转 EXHAUSTED/DEAD 由授权安全管理员填 >=5 字原因单次人工重投。 |
| 角色与机制 | `202 RECONCILING / REPRICING / REPLAY_QUEUED & UNKNOWN` | 异步作业中间态与查询失败保留态 | 取消核清、缺价补计、人工重投受理后先返回 HTTP 202 琥珀色中间态；查询超时保留 UNKNOWN 且绝不提前释放 R 或写 ¥0。 | 部分补计严禁误报 CONFIRMED，须按三可达态区分 CONFIRMED / PARTIAL_UNRESOLVED / FAILED_AMOUNT_RANGE 并支持重试未解决项。 |
| 角色与机制 | `fail-closed（故障保守拦截）` | 503 服务异常保守策略 | 当预算依赖服务不可用（HTTP 503）时，三种管理模式全部暂停新配置、新启动、结算、发价与异步终态推进，并暂停后台轮询。 | 故障期间保留最后可验证状态，绝不在无法查询时宣布异步成功；手动刷新报错且不推进同步时间。 |
| 角色与机制 | `P15-AC-PURGE-LOCK` | 账本与审计只追加防删改硬锁 | 在数据库权限层直接撤销业务运行账号对历史账本表、原始用量事实表和审计表的 DELETE / TRUNCATE / UPDATE 权限。 | 确保每一笔历史费用与审计记录只追加、不可事后擦除或篡改。 |
| 角色与机制 | `budget_confirm_once / meter_exclusion 等五重防重索引` | 底层账务防重扣与分阶段释放保护集合 | 一组数据库级唯一约束与记录表：budget_confirm_once 单笔唯一确认；自然键同值幂等异值 409 USAGE_CONFLICT；meter_exclusion 缓存零扣费；(project_id,run_id,reservation_id,release_seq) 支持分阶段释放防重；crossing 保证跨零停派单次。 | 全部落在数据库事务与唯一索引层，即使并发或消息重放也不会产生重复扣款。 |
| 模式与账户 | `PENDING_EFFECTIVE / [cycle_start, cycle_end)` | 预开未生效态与半开有效周期 | 正式预算户按左闭右开区间判断有效：到达 cycle_start 当日生效，到达 cycle_end 当日失效；提前预开的未来户处于待生效态，不可提前花用。 | 预开未来户不替换当前有效户，也绝不能用来绕过旧户尚未核清的在途预留 R 或暂计 P。 |
| 定价与计量 | `usage_fact (物理 dispatch.usage_entry) vs budget_ledger` | 不可变原始用量事实 vs 只追加账本分录 | 逻辑概念 usage_fact 直接映射物理不可变表 dispatch.usage_entry（由 0022 immutable_record 锁死禁止改写）；Token 总量与模型排行按唯一 usage_id 统计且不含启动估算。 | 彻底杜绝估算混入实耗、补计 Token 翻倍、排行归零或原地覆写旧事实行。 |
| 定价与计量 | `reprice_job_snapshot` | 补计作业冻结快照 | API-11 返 202 受理补计时冻结目标 usage_id、原账户 account_id、原启动模式 mode_at_start 与原发生时间 occurred_at（归属 TD-V2.1 / 0029 增量）。 | 原时点 0 条有价直接返 422 零建单；受理后新增不混入；原追踪户补计只落原追踪户不扣新正式户。 |
| 角色与机制 | `queryState (UNKNOWN) vs execState` | 查询可见态与真实执行锁解耦 | 外部查询超时仅把前端可见态置为 UNKNOWN，后台真实执行锁保持有效，防止同范围重复提交形成双在途作业。 | UNKNOWN 期间同范围重提返回 409 JOB_IN_PROGRESS（无权者不回显他人作业号），且演练/后台通知严禁跨主体泄露。 |

---

## 2. 用户场景与 4.30 统一角色权限矩阵

### 2.1 端到端核心业务场景（`SC-01`～`SC-07`）

| 场景 ID | 触发角色与前提 | 核心动作路径 | 成功标志 | 异常与兜底去向 |
|---|---|---|---|---|
| `SC-01` | 项目成员/负责人在不管控（`UNMANAGED`）项目 `PRJ-EXP` 连启两次并跨模式升级 | 预检 `API-04` → 连启两笔独立 `run_id`（核启动不写估算入用量事实）→ 完结第 2 笔 → 升级项目至仅统计后再完结第 1 笔旧 run → 再启新 run | 估算与实耗彻底分离（仅累计实耗 Token）；旧不管控 run 仍按启动快照零计费、金额留空、零凭证、零 `EV13`；仅升级后新 run 按仅统计计费 | 撤派发权/取消/归档均硬拦；`503` 全阻断 |
| `SC-02` | 项目成员/负责人在仅统计成本（`COST_TRACKING_ONLY`）项目 `PRJ-CAR` 跑测（含边界参考线与缺价完结） | 改上限 `7790`（`79.59%`）与 `7750`（`80.00%`）验精确阈值比较 → 业务日设 `2026-11-30` 无价启动完结 → 演练单侧输入有价/输出缺价 | `79.59%` 不提前触发 `80%`；正常无价完结留存 2 条 `UNPRICED` 事实且禁报 `¥0.00`；单侧输入即刻确认 `¥8.00`、仅输出落 `UNPRICED`；双户仅统计新用量固定入跟踪户 | 缺价按 `DEC-P14-06` 不拦启动；滞留 >24h 告警定价员；允许单侧补发输出价 |
| `SC-03` | 项目负责人开立正式预算户（`API-01a`）并向上收紧模式（含 `DECIMAL(14,2)` 上界与半开周期边界） | 测上界 `999999999999.99` 与 `10^12` → 预开 `2027 Q1` 未来户 → 测 `12-31 / 01-01 / 04-01` 三日边界与升强控 | `999999999999.99` 通过、`10^12` 拒 `409 AMOUNT_RANGE`；未生效未来户拒升强控 `422`；当期有效且 `A>0` 升强控成功；新正式户 `A=L` 不被旧跟踪户冲减 | 归档开户/改配置均 `409 PROJECT_ARCHIVED`；旧版本 `409`；`refLimit=0` 拒 `422` |
| `SC-04` | 获本项目授权安全管理员（`SECURITY_ADMIN`）评估降级强控项目 `PRJ-ENT` 并验证实耗跨零停派 | 负责人尝试降级 → 预开未来户后安全管理员尝试降级 → 测强控实耗 7000 万 Token 跨零（`A: 200 → -120`）→ 核清全项目 `ΣR=0, ΣP=0` 后填 `>=5` 字降级 | 负责人 `403 MODE_DOWNGRADE_FORBIDDEN`；预开新户仍返 `409`；实耗跨零置 `stopped=true`、写 `crossing` 发单次 `EVT-03a`（冻结恰满不触发）；`E4` 降级后原正式户只读、新仅统计运行入跟踪户 | 原因 `<5` 字 `422`；撤 `BUDGET_READ` 时 `409` 文案脱敏；纯安全管理员无任务启动/结算/缓存排除权 |
| `SC-05` | 同户双在途 run 精准结算、只读身份拦截、取消态防冻结与 `TECHNICAL` 状态只读 | `VIEWER` / 撤派发权纯审批员试取消结算与登记缓存 → `PRJ-ENT` 切取消后刷新预检试启动 → `PROJECT_OWNER` 选旧 run 报缓存并精确结算 → 切 `TECHNICAL` 核总览 | `VIEWER` 与无权审批员零改账零写缓存（`403`）；取消态刷新预检后仍禁启 `409 TASK_CANCELLED`；同户旧 run 确认 `¥10.56`、写 `RELEASE` 分录、未选 run `¥64` 差额恒 `0`；`TECHNICAL` 默认金额全脱敏 | 切角色首帧清空隐藏 DOM/弹窗/Toast；被拒与允许弹窗 `Esc` 均精准回焦触发钮 |
| `SC-06` | 独立单价管理员（`PRICE_APPROVER` A/B 双主体）与安全管理员双入口多维发价、批导与补计（`API-11`） | 测 JSON `null` 免费说明 / `2026-12-01oops` / 7 位小数折扣 `0.0000004` / 累计 `1.2` 万亿超限 → 测无价直提 `422` → 测部分有价 `PARTIAL_UNRESOLVED` 与补余价重试 → 换主体 B 点超时/查队列 | 非法类型、日期后缀、超精度折扣均 `422` 拒收；累计超 `999999999999.99` 拒 `409` 零写入；`PRICE_APPROVER` 零 `project_id` 暴露且换主体 B 通知/列表/409 零泄漏 A 单号；部分补计不误报 `CONFIRMED` 且重试不重扣原 2 元 | `503` 期间阻断补计受理与推进；`UNKNOWN` 保留防重锁 |
| `SC-07` | 暂估下修核销预留、四类释放与超预占、自然键冲突与 `API-12` 人工重投防连提闭环 | 暂估 `45.25 → 30.00` 下修与重放 → 验 `R=120` 四类释放与超预占 `150` → 验独立 `700`/`820` 终态不可互改 → `CP-901` 空因/纯空白/在途连提与租约过期接管 | 暂估下修后 `C+30` 且同步核销 `R 30`（`600→570`）、原 `P=200` 未误冲且重放零新增；四类释放与 `RESERVE/CONFIRM/RELEASE` 可回查；`700`/`820` 互不覆写；`CP-901` 空因 `422`、在途连提 `409` 版本不变、`503` 禁报 `DONE` | 他人直查回执返 `404` 零泄漏；终态禁重发；DB 层 `P15-AC-PURGE-LOCK` 禁删改 |

### 2.2 4.30 统一角色权限矩阵与视角映射（按主体 `principal_id` 鉴权，坚守 D-02）

> **4.30 精简角色、视角映射与独立权限硬约束**：
> 1. **原 4 个前台视角 ↔ 6 类系统职责 ↔ 独立权限 ↔ 原型 8 身份样例映射（澄清无新增全局角色）**：
>    - **视角 A（业务发起与任务执行视角）** → `EVALUATOR`（项目成员，默认带 `BUDGET_START` 与 `BUDGET_READ`；视图 1 依独立 `BUDGET_READ` 展示本项目余额并在撤读时全脱敏；视图 3 `FE08` 始终隐藏可用额 `A` 与扣后余额防余额反推）＋ `PROJECT_OWNER`（项目负责人，含本项目配置与开户权，禁降级）。
>    - **视角 B（合规审批与异常治理视角）** → `SECURITY_ADMIN`（安全管理员，原型拆分为「全授权样例」与「仅 `PRJ-CAR` 局部授权样例」两项测试实例；无固有任务启动/结算/缓存排除权，须持独立 `BUDGET_REPLAY` 才可重投，严守 `D-02` 禁止兼授单价发布）。
>    - **视角 C（平台全局多维定价视角）** → `PRICE_APPROVER`（独立单价管理员，原型拆分为「主体 A」与「主体 B」两项同角色双主体测试实例，验证按 `principal_id` 隔离与通知零泄漏；零业务项目账单与 `project_id` 暴露）。
>    - **视角 D（只读与运维观察视角）** → `TECHNICAL`（技术运维，**默认仅只读状态、无 `BUDGET_READ` 金额全脱敏**，仅在 IAM 显式附加独立 `BUDGET_READ` 后才可见项目金额）＋ `VIEWER`（只读访客，依独立 `BUDGET_READ` 仅只读查看，**全部写入口含完成/取消结算与缓存排除一律禁用并拒 `403`**）。
>    - **独立只读审计员整体延至 V1.1**（对齐 `CUT-P15-02`、`P14-2 V2.2-slim`、`P15 V1.2-slim`），全平台不新增任何第 7 类全局角色。
> 2. **逐动作校验与跨主体零泄漏**：所有写操作（开户、设置、模式切换、启动、缓存排除、完成/取消结算、单价发布/导入、补计与重投）均在前端与提交端按「主体 + 项目 + 运行 + 写权限」同判；演练台或后台推进异步作业同样严格过滤当前主体授权范围，**绝不向无权前台弹出含他人作业号的通知**。

| 4.30 系统角色 | 所属前台视角与原型样例 | 视图 1（总览/流水）与 `BUDGET_READ` 规则 | 视图 2（开户 `API-01a` / 设置 `API-03` / 模式 `API-10`） | 视图 3（预检/启动/结算/缓存 `API-04/05`） | 视图 4（单价 `API-08/08b` / 补计 `API-11` / 重投 `API-12`） |
|---|---|---|---|---|---|
| **项目成员**（`EVALUATOR`） | 视角 A（1 样例） | 仅所属项目与本人 run；**持独立 `BUDGET_READ` 视图 1 可见项目金额，撤读全脱敏** | 仅只读查看（升模式 `403 PERMISSION_DENIED`；降级 `403 MODE_DOWNGRADE_FORBIDDEN`） | **允许启动与结算本人运行**（须未撤派发权；**`FE08` 始终隐藏可用额 `A` 防反推**） | 禁止访问（`403`，深链自动收口回视图 1） |
| **项目负责人**（`PROJECT_OWNER`） | 视角 A（1 样例） | 所属项目（持 `BUDGET_READ` 可见，撤读脱敏不清空参考上限） | **允许开户、改预警/参考线与向上收紧**；**禁降级**（`403 MODE_DOWNGRADE_FORBIDDEN`） | **允许启动、缓存排除与结算本项目运行** | 禁止访问（`403`） |
| **安全管理员**（`SECURITY_ADMIN`） | 视角 B（全授权 / 局部仅 `PRJ-CAR` 2 样例） | **仅显式授权项目**（含单项目只追加审计历史） | **唯一允许降级**（授权项目，原因 `>=5` 字且全项目 `ΣR=0, ΣP=0`）；可开户与改配置 | **禁止启动、禁止结算、禁止登记缓存排除（`403`，纯审批员无固有启动权）** | **禁止单价台 `403`（D-02）**；**允许视图 4 授权项目 `API-11` 补计与 `API-12` 单次重投** |
| **独立单价管理员**（`PRICE_APPROVER`） | 视角 C（主体 A / 主体 B 2 样例） | **禁止访问业务项目 `403`**（D-02 零业务账单与零 `project_id` 暴露） | 禁止访问（`403`） | 禁止访问（`403`） | **唯一允许全局多维单价台**（免 `X-Project-Id`）与**脱敏模型维度 `API-11` 补计**（按主体 A/B 严格隔离）；禁 `API-12` 重投（直查回执 `404`） |
| **技术运维**（`TECHNICAL`） | 视角 D（1 样例） | **默认只读状态（金额全脱敏）**；仅显式附加 `BUDGET_READ` 后可见金额 | 仅只读状态，全部写动作 `403` | 仅只读状态，禁启动/结算/缓存排除 `403` | 禁止访问（`403`） |
| **只读访客**（`VIEWER`） | 视角 D（1 样例） | 仅授权项目只读查看（撤读仍见模式名，金额脱敏） | 仅只读查看，全部写动作 `403` | **严格只读：禁用并后端拒 `403` 启动、完成/取消结算与缓存排除** | 禁止访问（`403`） |

---

## 3. `DEC-P14-04` 多维定价体系、对象关系与多泳道流程

### 3.1 模型 Token 多维定价、统一校验与分计费项三级兜底（本期正式纳入）

#### 1. 计费维度升级、正交定价类型与统一强校验规则（单发 / 模板 / 批量导入 100% 复用）

> **与 `TD-V2.0` 的正交对齐**：`pricing_type`（`PAID | FREE_INCLUDED`）表示定价类型，`price_match_level`（`EXACT | PROVIDER_FALLBACK | NONE`）表示查价命中层级，二者**严格正交分离**（精确免费项的 `price_match_level` 恒为 `EXACT`、`pricing_type` 为 `FREE_INCLUDED`，不引入第四种命中级）。生效区间 `[valid_from, valid_until)` 统一采用 **UTC 时区半开边界**：纯日期 `YYYY-MM-DD` 规范映射至当日 `T00:00:00Z`，也接受完整 ISO-8601 UTC 时间戳 `YYYY-MM-DDTHH:MM:SSZ`（严禁截断非法后缀如 `"2026-12-01oops"`）。版本号明确分层：单发 `API-08` 校验维度版本 `(charge_item, provider, model_code, version_no)`，批导与模板校验目录版本 `catalog_version`。

| 计费项 | 现行基线（`0022`） | V2.7-R5 升级维度（`DEC-P14-04`） | 类型、精度与上界硬规则 | 区间互斥与原子回滚 |
|---|---|---|---|---|
| **模型输入 Token** | 统一 `model.tokens` | `charge_item='model.tokens.input'` + `provider` + `model_code` + UTC `[valid_from, valid_until)` | 结构化键支持斜杠模型（`qwen-max/trial`）；**先验字段类型**：`free_reason` 必须为字符串（拒 JSON `null`/非字符串）、`FREE_INCLUDED` 仅限精确模型（禁 `*`）且单价 `=0`、用户手填去空白 `>=2` 字说明（禁自动填）；`unit_price` 最多 6 位小数且 `<= 999,999,999,999.99`；**`discount_rate` 须 `(0, 2]` 且最多 6 位小数（超精度如 `0.0000004` 提交时直接拒 `422`，同时计价函数采用任意精度十进制运算杜绝静默截断）** | 同维度库内与同批内半开 UTC 区间零重叠（允许首尾相接）；任一行非法或重叠定位行号并整批原子回滚 `409 PRICE_CONFLICT` / `422` |
| **模型输出 Token** | 统一 `model.tokens` | `charge_item='model.tokens.output'` + `provider` + `model_code` + UTC `[valid_from, valid_until)` | 同上；输入与输出互为独立时间轴，**允许仅补发缺失一侧**，绝不与另一侧已有单价冲突 | 同上；严格校验合法日期/UTC 时间戳（拒 `"1"` / `"2026-02-30"` / `"2026-12-01oops"`）且 `valid_from < valid_until` |
| **人工评测工时（P07）** | 统一 `p07.seconds` | `provider='platform'`, `model_code='p07-human'` | `per_units` 为 `1..10^9` 正整数（如 `3600`）；任意精度十进制乘法 + `ROUND_HALF_EVEN` 到分；单项、整组与账户累计均不得超 `DECIMAL(14,2)` 最大值 **`999,999,999,999.99`**（超一分即拒 `409 AMOUNT_RANGE`） | 同维度 GiST 半开区间零重叠 |
| **独占设备（台架/沙箱）** | V1 零计费（方案 B） | **保持 V1 零计费**（留 V2 裁决 `D-03`） | 提交设备计费项一律拒 `422 DEVICE_BILLING_DISABLED_V1` | V1 禁止启用 |

#### 2. `provider / model_code` 价格元数据发现与批量/模板导入治理（`API-08b`）

1. **上游权威元数据绑定（P01 → P02 → P14-1）**：评测模型厂商与标识由 P01 已发布资产固化（`provider` 为小写 ASCII `[a-z0-9_-]{1,64}`；`model_code` 支持 `[A-Za-z0-9._:/-]{1,128}` 含斜杠模型），冻结入任务 `cost_policy`；模型网关按 `model.tokens.input` 与 `model.tokens.output` 独立上报签名计量。
2. **定价配置台与安全导入**：支持从 P01 目录只读选择（缺失时引导跳转 P01 + 刷新），以及**标准 RFC-4180 CSV（完整支持引号内嵌逗号如 `"合同,续订"` 与转义双引号）与 JSON 数组批量导入**（单批上限 `200` 条，全部校验失败精准定位行号并整批零写入）；模板提交前清晰列出可发与已存在冲突项、保留勾选态，**若可新增条数为 0 则拒绝冒充发布且版本号不变**；严禁无审批外网自动爬虫改价。

#### 3. 分计费项确定性三级查价与「先落事实再计价」共用路径（`L1 → L2 → L3`）

| 查价层级 | 匹配条件（以各计费项原 `occurred_at` 或预检时刻落入 UTC `[valid_from, valid_until)` 为准） | 命中标记（`price_match_level` + `pricing_type`）与账务行为 | 约束与禁止事项 |
|---|---|---|---|
| **L1 精确匹配（最高优先级）** | `charge_item` + `provider` + 精确 `model_code` 唯一命中 | `price_match_level='EXACT'`、`pricing_type='PAID'` 或 `'FREE_INCLUDED'`（与缓存 `cache_hit` 分列）；写入不可变 `price_id + price_hash` | 逐项执行精确十进制 `ROUND_HALF_EVEN` 到分（例：输入输出均 `¥1/1M` 时 `5,000/20,000` Token 得 `¥0.00 + ¥0.02 = ¥0.02`；`1M × ¥1,000,000 × 0.0000004` 函数精确得 `¥0.40`） |
| **L2 厂商级通配兜底（仅正价）** | L1 未命中时，查询同 `charge_item` + 同 `provider` + `model_code='*'`（仅 `PAID`） | `price_match_level='PROVIDER_FALLBACK'`、`pricing_type='PAID'`；正常计价入账并永久留痕兜底标记 | 必须显式配置 `model_code='*'` 且仅许正价；绝不跨厂商兜底，严禁通配 `*` 设 `FREE_INCLUDED` |
| **L3 缺失处置（演练与正常完结共用先落事实再计价！）** | 该计费项未命中 L1/L2 或报文缺规范元数据 | ① **强制预算管控**：预检/启动任一必需计费项缺价即硬阻断（`PRICE_MISSING` / `PRICE_METADATA_MISSING`）；② **仅统计成本（`DEC-P14-06`）**：**正常启动→完结与演练共用按计费项独立落事实再计价路径**——输入有价输出缺价时输入当场确认 `¥8.00` 写凭证发 `EV13`、仅输出落 `UNPRICED`；双侧均无有效价（如业务日早于生效期）时完整留存 2 条 `UNPRICED` 事实（零凭证、零 `EV13`，严禁丢弃或提示「确认 `¥0.00`」）；③ **不管控**：不查价，落 `UNMANAGED_USAGE_ONLY` | **严禁丢弃缺价事实或捏造 `¥0` 结清**；允许仅补发缺失一侧单价；补计后仅对原 `UNPRICED` 侧追加确认，绝不二次确认已入账侧 |

### 3.2 对象关系与全链路多泳道流程图（图 2～图 5）

- **图 2｜对象关系、双账户物理隔离、不可变事实表与补计快照数据模型图**：展示 `dispatch.project_budget_policy`、`dispatch.budget_account`（`FORMAL_BUDGET` 半开有效周期 vs `TRACKING_ACCOUNT`）、不可变原始用量事实（物理 `dispatch.usage_entry`，逻辑 `usage_fact`）、`dispatch.reprice_job_snapshot`（冻结原户/原模式/原时间，归属 `TD-V2.1/0029`）、`dispatch.budget_ledger`（四类只追加分录）、`dispatch.global_price`、`dispatch.meter_exclusion`、`dispatch.crossing` 与 Outbox 关系（详见 HTML PRD `#fig-2`）。
- **图 3｜项目级三模式 6 条有向边状态迁移图**：明确 `E2/E3` 须校验 `[cycle_start, cycle_end)` 当期有效正式户且 `A>0`、`E4/E5` 须校验全项目 `ΣR=0 && ΣP=0` 且 `E4` 降级后历史正式户永久只读、新仅统计运行固定入 `TRACKING_ACCOUNT`（详见 HTML PRD `#fig-3`）。
- **图 4｜五泳道细粒度流程图（上篇：启动多维预检、取消态/权限/锁序同事务重检与 `FE08⑤` 门控）**：明确取消态重检 `409 TASK_CANCELLED`、估算不入用量事实、固化 `mode_at_start` 与 `account_id`、写 `RESERVE` 分录与 `FE08⑤` 隔离（详见 HTML PRD `#fig-4`）。
- **图 5｜五泳道细粒度流程图（下篇：分项计量、暂估下修核销预留、四类释放、跨零停派与 6 次退避重投）**：明确 `PENDING_AUDIT` 转换、`PROVISIONAL 45.25 → CONFIRMED 30.00` 核销预留、四类释放 `release_seq`、`dispatch.crossing` 跨零单次 `EVT-03a`、补计部分完成与 `API-12` 单次锁定重投（详见 HTML PRD `#fig-5`）。

### 3.3 项目级模式状态迁移矩阵（6 条有向边）

> **全局守卫**：归档项目一律 `409 PROJECT_ARCHIVED`；非法 `expected_version`（空/负/非整数）返 `422 INVALID_EXPECTED_VERSION`；过期返 `409 VERSION_CONFLICT`；`503` 全阻断；全部成功与拒绝均写只追加审计；**在途旧运行永远按启动快照 `mode_at_start` 与原 `account_id` 结算，绝不受项目后续模式切换影响**。

| 边号与起点 | 触发与目标 | 允许角色 | 守卫条件 | 写入与副作用 | 拒绝与重放 |
|---|---|---|---|---|---|
| `E1` 不管控 | 升级 → 仅统计成本 | 项目负责人 / 授权安全管理员 | 未归档；CAS 匹配；`refLimit`（若传）须 `0 < v <= 999999999999.99`（传 `0` 拒 `422`、超限 `409`） | `mode_version+1`；幂等建 `TRACKING_ACCOUNT`；**在途旧不管控运行仍按 `UNMANAGED` 零计费不追收**，仅新运行按仅统计计费 | 非编辑 `403 PERMISSION_DENIED`；冲突 `409` |
| `E2` 不管控 | 直升 → 强制预算管控 | 同上 | 存在**当期有效** `[cycle_start, cycle_end)` 的 `FORMAL_BUDGET`（非 `PENDING_EFFECTIVE`/非 `EXPIRED`）且 `A>0` 未停派；禁传非空参考上限（`422`） | `mode_version+1`；新启动立即启用强预留与停新；旧在途运行按启动快照结算不追收 | 无有效当期正式户 `422 BUDGET_ACCOUNT_REQUIRED`；周期外 `422 BUDGET_PERIOD`；耗尽 `422 BUDGET_BALANCE_EXHAUSTED` |
| `E3` 仅统计成本 | 升级 → 强制预算管控 | 同上 | 同 `E2` | `mode_version+1`；保留历史凭证与跟踪户只读；不冲减正式户 | 同 `E2`；绝不误发增量 `EVT-03a` |
| `E4` 强制预算管控 | 降级 → 仅统计成本 | **仅获本项目授权安全管理员**（`DEC-P14-07`） | 必填原因（去空白 `>=5` 字）；**按项目全部账户汇总检查 `ΣR == 0` 且 `ΣP == 0`**（预开新户绝不绕过旧户在途责任） | `mode_version+1`；**历史正式户与凭证永久只读**；幂等确保 `TRACKING_ACCOUNT` 存在，**降级后全部新仅统计运行与新用量固定写入 `TRACKING_ACCOUNT`**；透传参考上限/预警线；高风险审计 | 负责人等 `403 MODE_DOWNGRADE_FORBIDDEN`；任一户 `R>0/P>0` 返 `409 ACTIVE_RESERVATIONS_EXIST`（无读权隐金额）；短因 `422` |
| `E5` 强制预算管控 | 直降 → 不管控 | 同 `E4` | 同 `E4`；禁传非空参考上限（`422`） | `mode_version+1`；历史正式户与凭证永久只读；旧 `UNPRICED/PENDING_AUDIT` 仍按原快照收口；新运行 `account_id=null` 不计价 | 同 `E4` |
| `E6` 仅统计成本 | 降级 → 不管控 | 同 `E4` | 必填原因 `>=5` 字；禁传非空参考上限（`422`） | 同 `E5`（旧 `UNPRICED/PENDING_AUDIT` 仍按原快照收口） | 同 `E4` |

---

## 4. 完整预算管理与财务记账规则（核心规格）

### 4.1 预算账户、半开有效周期、精确阈值与双户物理隔离规则（`F109-V27-01`）

1. **预算核心恒等式与统一 `DECIMAL(14,2)` 上界（全生命周期不可突破）**：
   - **当前可用预算额（`A`）= 核定预算总额（`L`）− 已确认消耗（`C`）− 暂计消耗（`P`）− 冻结预留额（`R`）**（`A = L - C - P - R`）。
   - 币种统一为 `CNY`，库表存储 `DECIMAL(14,2)`，**统一字段与账户累计上界为 `999,999,999,999.99`（精确到分，`< 10^12`）**；开户（`API-01a`）、参考上限（`API-03`）、预检（`API-04`）、计量（`ACT-07`）、结算（`API-05`）与补计（`API-11`）在落账前一律检验单项、整组增量与账户累计结果，**超上界一分（如 `1,000,000,000,000.00` 或 `1.2` 万亿）即返 `409 AMOUNT_RANGE` 且整组零写入**。
2. **开户（`API-01a`）与半开生效周期（`[cycle_start, cycle_end)`）**：
   - **`PENDING_EFFECTIVE`（`today < cycle_start`）**：仅登记下一周期额度，绝不替换当前有效户，`has_active_account = false`，不可升强控（`422 BUDGET_ACCOUNT_REQUIRED`），不可启动预占（`422 BUDGET_PERIOD`）；
   - **`ACTIVE`（`cycle_start <= today < cycle_end`）**：到达 `cycle_start` 当日起生效，`has_active_account = true`，允许升强控与预占（需 `A > 0` 且 `!stopped`）；
   - **`EXPIRED`（`today >= cycle_end`）**：到达 `cycle_end` 当日失效，`has_active_account = false`，禁止新预占（`422 BUDGET_PERIOD`），既有在途运行与待补价仍按原绑定 `account_id` 核清。
   - **多户并存与双户物理隔离**：同项目正式户周期 `[cycle_start, cycle_end)` 严禁交叠（`409 OPENING_CONFLICT`）；同键同口径重开幂等返回原户且绝不解除 `stopped = true`；新开正式户独立初始化 `A = L`（绝不被旧 `TRACKING_ACCOUNT` 消耗冲减）；**处于 `COST_TRACKING_ONLY` 时（含 `E4` 降级后或双户并存时），所有新运行固定绑定 `TRACKING_ACCOUNT`，历史正式户保持只读**；脱离强控按全项目汇总检查 `ΣR = 0 && ΣP = 0`。
3. **参考上限精确阈值比较与配置守卫（`API-03`）**：
   - 参考预算上限提醒严格按**原始精确值**比较：`confirmed_cents * 100 >= ref_limit_cents * warning_percent` 触发一级橙色提醒，`confirmed_cents >= ref_limit_cents` 触发二级红色告警（仅展示百分比时截断/舍入，如 `6200 / 7790 = 79.59%` 绝不提前触发 `80%` 预警，`6200 / 7750 = 80.00%` 恰线触发）；
   - `reference_budget_limit` 仅允许在 `COST_TRACKING_ONLY` 设置且 `0 < v <= 999,999,999,999.99`（`0` 或负数拒 `422`，超上界拒 `409 AMOUNT_RANGE`）；`STRICT/UNMANAGED` 传非空拒 `422`；`UNMANAGED` 改预警拒 `422`；撤 `BUDGET_READ` 时前端禁传、服务端按未传 100% 保留原值。

### 4.2 启动前预检、取消态防冻结、启动快照隔离与逐 run 精准结算（`F109-V27-02`）

| 环节 | 不管控（`UNMANAGED`） | 仅统计成本（`COST_TRACKING_ONLY`） | 强制预算管控（`STRICT_BUDGET_CONTROL`） |
|---|---|---|---|
| **`API-04` 只读预检** | 校验未取消（取消返 `409 TASK_CANCELLED`）、正整数数量、权限与非 `503`；不查单价，估算绝不入用量事实 | 校验未取消、正整数数量；分项估价并校验合并 `<= 999,999,999,999.99`；单/双侧缺价返 `PRICE_MISSING_NON_BLOCKING`；精确值比较 80%/100% 两级提醒 | 校验未取消、正整数数量、当期有效正式户、单/双侧单价、未停派与可用额；任一不满足硬阻断并禁用启动；`EVALUATOR` FE08 隐藏可用额 `A` |
| **`API-05` 同事务启动与快照固化** | 逐动作验启动权/未撤派发权/未取消/未归档/非 `503`；生成独立 `run_id`，**固化 `mode_at_start='UNMANAGED'`, `account_id=null`, `reservation_id=null`, `frozen_amount=null`**；**启动估算绝不写入用量事实** | 同左；生成独立 `run_id`，**固化 `mode_at_start='COST_TRACKING_ONLY'` 并固定绑定 `TRACKING_ACCOUNT`**（保护历史正式户只读），`reservation_id=null, R=0` | 同左；按固定锁序同事务重检，原子冻结 `R`、**写 `budget_ledger(kind='RESERVE')` 分录**，固化 `mode_at_start='STRICT_BUDGET_CONTROL'` 与当期正式户 `account_id`；冻结恰满 `A=0` 绝不触发 `crossing`/`EVT-03a` |
| **逐 run 缓存排除与完成/取消结算** | **逐动作鉴权**（只读访客/纯安全管理员/撤派发权一律拒 `403`）；**始终按 `run.mode_at_start` 核算**——即便项目已升级，旧不管控 run 仍仅记一次实耗原始用量、金额留空、零凭证、零 `EV13` | 逐动作鉴权；按 `run.mode_at_start` 与 `run.account_id` 走「先落事实再计价」路径：有价侧确认入账发 `EV13`，**缺价侧必须留存 `UNPRICED` 事实（禁报确认 `¥0.00`）** | 逐动作鉴权；按所选 `(project_id, account_id, run_id, reservation_id)` 实耗×单价精确复算，全额冲回该 run 暂估 `P`、核销预留并**写 `RELEASE` 分录**（未选 run 差额恒 `0`）；若真实 `CONFIRM` 使 `A` 由 `>0` 跨至 `<=0`，同事务置 `stopped=true` 落 `crossing` 发单次 `EVT-03a`；`503` 阻断结算零改账 |
| **`FE08⑤` 三步门控** | ① 权限/未取消/非 `503` → ② `HIL-03` 单资源租约 → ③ 终检最多派一次 | 同左 + 精确阈值两级提醒 | ① 强控预算（含 `stopped=true`）+ 权限/未取消/非 `503` → ② `HIL-03` 租约 → ③ 终检最多派一次 |

### 4.3 计量回执转换、四类释放与超预占、不可变事实、跨零停派与补计规则（`F109-V27-03`）

#### 1. 不可变原始用量事实（物理 `dispatch.usage_entry`）与四类只追加账本（`budget_ledger`）分离
- **估算与实耗分离 + Token/排行守恒**：启动估算仅存于 `run` 对象，绝不写入 `usage_entry`；所有项目总输入/输出 Token 与分模型用量排行严格按 `usage_entry` 唯一 `usage_id` 去重汇总；账本表只追加 `RESERVE / PROVISION / PROVISION_REVERSAL / CONFIRM / RELEASE` 分录，补计绝不回写旧事实行，彻底杜绝估算混入、补计 Token 翻倍或排行归零。
- **双入口冻结快照补计（`API-11`）**：
  - `PRICE_APPROVER` 经全局脱敏入口（`/api/v2/budgets/reprice-jobs`，按模型维度聚合，**零 `project_id` 暴露**）触发；`SECURITY_ADMIN` 经项目授权入口（`/api/v2/budgets/usage/{usage_id}/reprice` 或授权项目批次，强带 `X-Project-Id`）触发；均校验**动态实版本**（`row_version` / `scope_version`，禁写死 `1`）；
  - **受理前单价预检**：若选定范围内 0 条在原 `occurred_at` 有有效 L1/L2 单价，立即返 **`422 PRICE_MISSING`** 且零建作业；
  - **诚实逐项终态**：`202 REPRICING` 冻结原户/原模式/原时间快照（受理后新增不混入、原追踪户补计不扣新正式户）；推进时整组校验 `DECIMAL(14,2) <= 999,999,999,999.99`（超限原子拒写报 `FAILED_AMOUNT_RANGE` + `409 AMOUNT_RANGE`）；仅全项确认报 `CONFIRMED`，部分缺价报 `PARTIAL_UNRESOLVED` 并保留「重试未解决项」入口（重试绝不重复确认已入账项）；`503` 期间禁止推进或宣告终态。

#### 2. 计量回执状态转换、自然键冲突与四类释放模型（闭环 `P1-03`）

> **自然键同值幂等 vs 异值冲突**：业务自然唯一键 `(project_id, source_system, source_event_id, charge_item, provider, model_code)` 收到同值重投恒幂等跳过（零新增）；收到异值（如数量变更）一律拒收返 **`409 USAGE_CONFLICT`** 绝不静默跳过或覆写。

| 起始态 / 场景 | 触发事件与条件 | 目标态 | 资金与预留守卫（`L/C/P/R/A`）及只追加分录 | 禁止与重放行为 |
|---|---|---|---|---|
| 初始计量 | `mode_at_start == UNMANAGED` | `UNMANAGED_USAGE_ONLY` | 仅写不可变实耗用量，`account_id=null`，不查价、零凭证、零 `EV13` | 禁显 `¥0`；项目升级后不追收 |
| 初始计量 | 签名 `cache_hit=true` 或 `included=true` | `EXCLUDED` | 写 `dispatch.meter_exclusion` 零扣费（与 `FREE_INCLUDED` 分列）；不写 `CONFIRM`、不发 `EV13` | 按自然键去重；须具运行操作权限 |
| 初始计量 | `p07.seconds` 且 `quantity == null` | `PENDING_AUDIT` | 挂起等待审核补证，不按 `¥0` 结清、不释放预留、不发 `EV13` | 禁提前释放预留或写 `¥0` |
| `PENDING_AUDIT` | 审核补证提交有效数量或豁免 | `PROVISIONAL / CONFIRMED / UNPRICED / EXCLUDED` | 豁免转 `EXCLUDED`；缺价转 `UNPRICED`；暂估入 `P`；确认查价并校验 `<= 999,999,999,999.99` 入 `C` 发 `EV13` | 同值幂等、异值 `409 USAGE_CONFLICT` |
| 正常完结 / 计量 | 某计费项无 L1/L2 有效单价（`COST_TRACKING_ONLY` 或在途晚到） | `UNPRICED` | **先落不可变事实再分项查价**：有价侧当场 `CONFIRMED`，缺价侧留存 `UNPRICED`（双侧均缺留 2 条，禁显 `¥0.00`） | 严禁丢弃缺价事实或漏记已定价侧 |
| `PROVISIONAL` | **暂估下修转实耗**（如暂估 `45.25` 转实耗 `30.00`） | `CONFIRMED` | **先全额冲回本项暂估 `P`（不误冲他项 `P`）**，再按实耗 `30.00` 入 `C` 并**同步核销对应预留 `used_res = min(remaining_R, 30.00)` 使 `R` 扣减**，同事务写 `PROVISION / PROVISION_REVERSAL / CONFIRM` 分录发 `EV13` | 重复投递幂等零新增；异值 `409 USAGE_CONFLICT` |
| **四类释放①②③④ 与超预占（`R=120` 基线）** | ① 零调用失败；② 已耗 `12` 正常/取消结束；③ 明确 `hold=20` 待核；④ 未决不明（`hold IS NULL / outstanding>0 / pending_meter`）；⑤ 超预占实耗 `150` | `RELEASED` / `PARTIAL_RELEASE` / `HELD` / `OVER_CONSUMED` | ① 全释 `120`（`release_seq=1, R→0`）；② 确认 `12` + 释余 `108`（`release_seq=1, R→0`）；③ 先释 `100`（`release_seq=1, R→20`），待核清后 `release_seq=2` 清余 `20`；④ **释 `0` 完整保 `R=120`**；⑤ 核销全部 `R=120` + 溢出 `30` 自然扣 `A`，释 `0` | 释放防重按 `(project_id, run_id, reservation_id, release_seq)` + `intent_key`；独立 `700`（取消）与 `820`（正常）终态不可互改 |

#### 3. 耗尽单次停新（`dispatch.crossing` → `EVT-03a`，闭环 `P0-10` & `P1-02`）
- **唯一触发条件**：仅 `STRICT_BUDGET_CONTROL` 下当期有效 `FORMAL_BUDGET` 的真实 `CONFIRM` 消耗使可用额 `A` 由 `> 0` 首次跨至 `<= 0`（例：`L=5000, C=4000, P=200, R=600, A=200` → 实耗确认 `1120` 后 `A=-120`）时，同事务置 `stopped = true`、递增 `account_version`、写入 `dispatch.crossing`（记录 `before_avail`、`after_avail`、`account_version`、`usage_id`）并单次发 `EVT-03a: budget.exhausted`。
- **生产与消费口径分离**：生产侧输出必填 `usage_id`、`account_id` 与可空 `work_id`（任务归属存在时填入、项目级晚到无任务归属时为 `null`）；消费侧依 `AIEV-16 D1 §3` 兼读规则允许省略可空 `work_id`。
- **负向底线**：冻结恰满 `A=0`、超预留但 `A>0`、重复确认、非强控与跟踪户永不触发；余额回正绝不擅自解除 `stopped = true`；在途运行绝不中断。

### 4.4 五重防重扣、只追加不可变账本与 `API-12` 人工单次重投规则（`F109-V27-03`）

1. **五重防重扣唯一索引（数据库层硬底线）**：
   - 确认防重：`budget_confirm_once(project_id, usage_id) WHERE kind='CONFIRM'` + `UNIQUE(project_id, account_id, intent_key)`；
   - 计量业务防重：`UNIQUE(project_id, source_system, source_event_id, charge_item, provider, model_code)`（同值幂等，异值 `409 USAGE_CONFLICT`）；
   - 启动冻结防重：`UNIQUE(project_id, principal, task_id, client_request_id)` + `UNIQUE(project_id, run_id)`；
   - 事件绑定防重：`finance_first_intent(project_id, event_type, aggregate_type, aggregate_id, aggregate_version) WHERE intent_id=event_id`；
   - **分阶段释放防重**：`UNIQUE(project_id, run_id, reservation_id, release_seq)` + `UNIQUE(project_id, account_id, intent_key)`（同时支持先部分释放再清余及幂等防重）。
2. **只追加防删改（`P15-AC-PURGE-LOCK`）**：撤销全部运行时账号对历史账本表、不可变用量事实表（`dispatch.usage_entry`）与审计表的 `DELETE / TRUNCATE / UPDATE` 权限。
3. **Outbox 首次 + 5 级退避（第 6 次转 `EXHAUSTED/DEAD`）与 `API-12` 严格单次锁定重投（闭环 `P0-12`）**：
   - 首次失败后按 `5s → 30s → 120s → 600s → 1800s` 自动重试 5 次；第 3 次失败写 `delivery_alert` 告警 P15-2；第 6 次失败转 `EXHAUSTED/DEAD`；P15-2 双告警键（`dlq` 按事件、`meter > 5m` 按项目每 60s 采样冷却 10m）独立。
   - **三接口对齐 `TD-V2.0`**：`GET /api/v2/budgets/deliveries`（列表）、`POST /api/v2/budgets/deliveries/{checkpoint_id}/replay`（提交 `202`）、`GET /api/v2/budgets/deliveries/{checkpoint_id}/receipt`（回执查询，无权直查 `404`）。
   - **提交强守卫**：必填 `replay_reason`（去空白 `>= 5` 字，空/纯空白/短因一律拒 **`422 REPLAY_REASON_REQUIRED`**，版本不变）；仅 `EXHAUSTED` 可提交（非耗尽拒 `409 REPLAY_NOT_ELIGIBLE`，终态 `DONE` 拒 `409 DELIVERY_ALREADY_DONE`）；**在途 `REPLAY_QUEUED/REPLAYING` 期间同键返回原 `202` 回执且不递增版本，新提交拒 `409 REPLAY_IN_PROGRESS` 且不递增版本**；仅原请求租约超时过期后允许获权安全管理员合法接管；`503` 期间禁止提交与推进终态；严禁 `op044` 重放财务计量。

### 4.5 存量无损迁移与 `0028`（已合入）→ `0029`（`TD-V2.1` 增量）迁移联动（闭环 `P1-02`）

- **现状对齐**：`AIEV-350` 已基于 `V2.7-R3` 与 `TD-V2.0` 完成开发/CR/QA/集成合入并置为 **`done`**，其中 `0028_p14_budget_modes` 已交付三模式策略表、双户 `account_kind`、`budget_start` 三态形状、`global_price` 多维排斥、`meter_receipt/usage_entry/meter_exclusion` 维度扩展、全局定价只读函数及部署仓列权/守卫。
- **遵循 `INIT-02`（已发布迁移只增不改）**：严禁修改已发布的 `0022_p14_finance.sql` 与已合入的 `0028_p14_budget_modes.sql`；`V2.7-R5` 相对 `TD-V2.0` 的全部增量统一收口为后续增量技术设计 **`TD-V2.1`** 与新迁移 **`0029_p14_v27_r5_delta`**（同批联动部署仓 `sql/0029_*/{grants.sql, check.sql, verify.py, assembly.json}` 与 `INIT-01～08` 双路径验证，严守 `P15-AC-PURGE-LOCK` 与 `op022` 隔离，保留条件安全 `downgrade()` 仅在零增量业务数据时回退 `0029 → 0028`）：
  1. **不可变事实表物理复用**：PRD 逻辑概念 `usage_fact` 直接复用现有 `0022/0028` 不可变表 **`dispatch.usage_entry`**（已由 `immutable_record` 锁死禁改写），不另建重复事实表；
  2. **正式户周期互斥与开户契约**：`dispatch.budget_account` 新增同项目 `FORMAL_BUDGET` 半开区间 `[cycle_start, cycle_end)` 排斥索引，显式暴露 `API-01a`（`POST /api/v2/budgets/projects/{id}/accounts`），`eval_api` 仅经受控服务层/列权开立并遵循 `FORCE RLS`；
  3. **多维定价扩展**：`dispatch.global_price` 新增 `pricing_type`（`PAID | FREE_INCLUDED`，默认 `PAID`）、`discount_rate`（`DECIMAL(8,6) CHECK (>0 AND <=2)`，默认 `1`）、`free_reason`（`FREE_INCLUDED` 非空 `>=2` 字 CHECK），允许精确模型 `FREE_INCLUDED` 写 `unit_price = 0`；保留 `price_match_level` 三值枚举不变；
  4. **冻结快照补计与分阶段释放**：新增 `dispatch.reprice_job` / `dispatch.reprice_job_snapshot`（`FORCE RLS` + 全局脱敏 `SECURITY DEFINER` 触发视图，`eval_api` 建单/`eval_finance` 写单项结果）承接 `PRICE_APPROVER` 全局脱敏批次与部分完成重试；`dispatch.budget_ledger` / 释放记录扩展 `release_seq` 支持四类分阶段释放防重。

---

## 5. 公开接口契约增量、纯 JSON 样例与 `TD-V2.0` 对照

所有接口属公开业务接口（`PUBLIC_HTTP`），Pydantic 2 封闭模型均设为 `extra="forbid"`：
- **项目级接口**（`API-01/01a/01b/02/03/04/05/10`、`API-11` 项目单条/批次、`API-12`）：强带 `X-Project-Id`（UUID），写接口强带 `Idempotency-Key`。
- **平台全局接口**（`API-08`、`API-08b`、`API-11` 全局脱敏批次 `/api/v2/budgets/reprice-jobs`）：属平台全局作用域，**不强制 `X-Project-Id`**（写接口保留 `Idempotency-Key`），视图 4 单价台不依赖 `/budgets/projects` 返回 `200`。

### 5.1 核心接口增量一览

| 接口 ID | Method & Path | 作用域与请求头 | V2.7-R5 契约要点与错误码 |
|---|---|---|---|
| `API-01` / `API-01b` | `GET /api/v2/budgets/projects` & `.../projects/{id}/policy` | 项目级（强带 `X-Project-Id`） | 返回三模式、`mode_version`、`project_status`、`has_active_account`、`accounts[]`、`project_active_R/P`、按唯一 `usage_id` 汇总的实耗 Token 总量与模型排行（不含估算）、`crossings_count` 与单项目只追加审计历史；`TECHNICAL` 默认金额脱敏；撤 `BUDGET_READ` 仍返模式名、金额全 `null` |
| `API-01a` | `POST /api/v2/budgets/projects/{id}/accounts` | 项目级（`X-Project-Id` + `Idempotency-Key`） | 正式开户/预开下一周期正式户；`0 < limit_amount <= 999999999999.99`（空/`<=0` 返 `422`、超上界 `409 AMOUNT_RANGE`）；同项目正式户周期交叠或异基返 `409 OPENING_CONFLICT`；归档 `409 PROJECT_ARCHIVED`；同口径重开幂等不解 `stopped` |
| `API-03` | `PATCH /api/v2/budgets/projects/{id}/settings` | 项目级（`X-Project-Id` + `Idempotency-Key`） | 同模式保存预警线与参考上限（仅 `COST_TRACKING_ONLY` 可选且 `0 < v <= 999999999999.99`，传 `0` 拒 `422`、超限 `409`；`STRICT/UNMANAGED` 传非空拒 `422`；`UNMANAGED` 改预警拒 `422`；无 `BUDGET_READ` 禁传并保留原值）；共享 `expected_version` CAS |
| `API-10` | `PATCH /api/v2/budgets/projects/{id}/mode` | 项目级（`X-Project-Id` + `Idempotency-Key`） | 跨模式切换；非编辑升模式 `403 PERMISSION_DENIED`；无降级权 `403 MODE_DOWNGRADE_FORBIDDEN`；无有效当期正式户 `422 BUDGET_ACCOUNT_REQUIRED`；周期外 `422 BUDGET_PERIOD`；耗尽 `422 BUDGET_BALANCE_EXHAUSTED`；全项目 `ΣR>0/ΣP>0` 返 `409 ACTIVE_RESERVATIONS_EXIST`；`E4` 后历史正式户只读、新用量入 `TRACKING_ACCOUNT` |
| `API-04` / `API-05` | `POST /api/v2/budgets/preflight` & `.../reservations` | 项目级（强带 `X-Project-Id`；写带 `Idempotency-Key`） | 逐动作验权限与未取消（`409 TASK_CANCELLED`）；`UNMANAGED` 启动返回 `account_id=null, reservation_id=null, frozen_amount=null`；估算不入用量事实；结算始终读启动快照 `mode_at_start` 与 `account_id`，缺价留存 `UNPRICED` 事实，强控写 `RESERVE/CONFIRM/RELEASE` 与跨零 `crossing`/`EVT-03a` |
| `API-08` / `API-08b` | `GET/POST /api/v2/budgets/prices` & `GET .../price-models` | **平台全局（不强制 `X-Project-Id`；写带 `Idempotency-Key`）** | 仅独立 `PRICE_APPROVER` 可写；正交 `pricing_type (PAID/FREE_INCLUDED)` 与 `price_match_level (EXACT/PROVIDER_FALLBACK/NONE)`；拒 JSON `null` 说明、非法日期后缀、>6 位小数单价或折扣；批内与库内 UTC 半开交叠原子回滚 `409`；`API-08b` 脱敏清单零 `project_id` 暴露 |
| `API-11` | `POST/GET .../usage/{usage_id}/reprice`（项目级）& `POST/GET .../reprice-jobs`（全局脱敏） | 授权 `SECURITY_ADMIN`（仅限项目级/单条，带 `X-Project-Id`，直调全局/模型入口拒 `403`） / 独立 `PRICE_APPROVER`（仅限全局脱敏免项目头） | 校验动态实版本（禁写死 `1`）；原时点 0 条有价即返 `422 PRICE_MISSING` 零建单；通过返 `202 REPRICING` 冻结快照；推进按三可达态诚实返回 `CONFIRMED / PARTIAL_UNRESOLVED / FAILED_AMOUNT_RANGE`（超 `999999999999.99` 原子阻断 `409` 零写入）；跨项目全局作业对局部 `SECURITY_ADMIN` 仅投影授权项目明细与小计、隐藏未授权项且禁止整单重试（`403`）；支持重试未解决项不重扣已确认项；双主体通知/列表/409 全隔离 |
| `API-12` | `GET .../deliveries` & `POST .../deliveries/{id}/replay` & `GET .../deliveries/{id}/receipt` | 项目级（`X-Project-Id`；写带 `Idempotency-Key`） | 仅获权 `USER` 身份 `SECURITY_ADMIN + BUDGET_REPLAY`；`replay_reason` 去空白 `<5` 字拒 `422 REPLAY_REASON_REQUIRED`；在途连提拒 `409 REPLAY_IN_PROGRESS` 不递增版本（租约过期可合法接管）；终态 `DONE` 拒 `409`；无权列表隐藏且直查回执 `404`；`503` 禁提交与推进 |

### 5.2 纯 JSON 样例（含 UTC 时间边界与 `403/409/422` 精确分离）

**样例 1｜`API-08` 斜杠模型多维输出单价（UTC 半开区间与正交 `pricing_type`）**

```json
{
  "charge_item": "model.tokens.output",
  "provider": "self-hosted-vllm",
  "model_code": "qwen-max/trial",
  "pricing_type": "PAID",
  "unit_price": "20.000000",
  "per_units": 1000000,
  "discount_rate": "0.850000",
  "valid_from": "2027-01-01T00:00:00Z",
  "valid_until": "2027-04-01T00:00:00Z",
  "expected_version": 1
}
```

**样例 2A｜`API-11` 部分完成回执（区分未解决项而非误报 `CONFIRMED`）**

```json
{
  "job_id": "RPR-21",
  "status": "PARTIAL_UNRESOLVED",
  "row_version": 3,
  "summary": { "confirmed": 1, "unresolved_price_missing": 2, "failed_amount_range": 0 },
  "retryable": true,
  "items": [
    { "usage_id": "USG-55", "outcome": "CONFIRMED", "amount": "2.00", "ledger_entry_id": "LED-2026-R953" },
    { "usage_id": "USG-UNP-01", "outcome": "UNRESOLVED_PRICE_MISSING", "error_code": "PRICE_MISSING" },
    { "usage_id": "USG-UNP-02", "outcome": "UNRESOLVED_PRICE_MISSING", "error_code": "PRICE_MISSING" }
  ]
}
```

**样例 2B｜安全管理员带在途责任降级拒绝（`409 ACTIVE_RESERVATIONS_EXIST`，无 `BUDGET_READ` 脱敏）**

```json
{
  "error": {
    "code": "ACTIVE_RESERVATIONS_EXIST",
    "message": "该项目存在尚未核清的在途预留或暂计（含历史账户），请核清后再降级",
    "project_id": "0194b8c0-0000-7000-8000-000000000003",
    "active_reserved_amount": null,
    "active_provisional_amount": null,
    "amounts_redacted": true
  }
}
```

**样例 3｜`EVT-02: usage.recorded`（现行四字段封闭 UUID `EV13`，`additionalProperties: false`）**

```json
{
  "usage_id": "0194b8c0-7a10-7000-8000-000000000042",
  "source_event_key": "LLM-GW:RUN-109-01:ATT-1:CALL-42:input",
  "quantity": "500000",
  "unit": "token"
}
```

### 5.3 相对 `V2.6-R2` 与已交接 `AIEV-350 TD-V2.0`（`V2.7-R3` 已 `done`）的增量对照表（闭环 `P1-02`）

| 对齐维度 | `AIEV-350 TD-V2.0`（基于 `V2.7-R3` · `0028` 已合入 `done`） | `V2.7-R5` 细化增量与统一口径 | 迁移归属、写入方与兼容处置（`TD-V2.1 / 0029`） |
|---|---|---|---|
| **开户与物理事实表** | `0028` 覆盖 `project_budget_policy`、`budget_account.account_kind`、`budget_start`、`meter_receipt`、`usage_entry`、`meter_exclusion`；无独立 `API-01a` HTTP 路由 | 新增显式 `API-01a` 开户契约、同项目 `FORMAL_BUDGET` 周期排斥索引；**逻辑 `usage_fact` 物理复用不可变 `dispatch.usage_entry`**；明确 `UNMANAGED` `account_id=null, reservation_id=null`；明确 `E4` 降级后历史正式户只读、新仅统计固定入 `TRACKING_ACCOUNT` | `0028` 保持只读不改（`INIT-02`）；周期排斥索引与 `API-01a` 归入 `0029 / TD-V2.1`，`eval_api` 仅经受控服务+`FORCE RLS` 写入，零删改权限 |
| **多维定价维度与精度** | `TD-V2.0` `global_price` 仅正价（`unit_price > 0`），`price_match_level IN ('EXACT','PROVIDER_FALLBACK','NONE')`，时间戳 `timestamptz` | **`pricing_type (PAID/FREE_INCLUDED)` 与 `price_match_level` 三值枚举正交分离**；新增 `discount_rate (0,2]`（`<=6` 位小数）、`free_reason`（精确免费必填 `>=2` 字字符串）、整批原子回滚、统一 UTC 边界与 `DECIMAL(14,2)` 最大值 `999,999,999,999.99` | `global_price` 增列（带元数据 `DEFAULT` 零改历史行）归入 `0029 / TD-V2.1`；维度版本 `version_no` 与目录版本 `catalog_version` 分层对齐 |
| **补计入口与受理前提（`API-11`）** | `TD-V2.0` 仅定义项目级单条 `POST /usage/{usage_id}/reprice`（动态 `row_version`，原时点无价返 `422`）与脱敏摘要 | **双入口对齐**：保留 `SECURITY_ADMIN` 项目级单条/项目入口（动态 `row_version`），补齐 `PRICE_APPROVER` 全局脱敏批次入口 `/reprice-jobs`（零 `project_id` 暴露）；两者均在原时点 0 条有价时直返 `422 PRICE_MISSING` 零建单，并区分 `CONFIRMED / PARTIAL_UNRESOLVED / FAILED_AMOUNT_RANGE` | 新增 `dispatch.reprice_job` + `dispatch.reprice_job_snapshot`（`FORCE RLS` + 脱敏视图）归入 `0029 / TD-V2.1`；单条接口与 `TD-V2.0` 100% 向后兼容 |
| **重投、事件与四类释放（`API-12` / `ACT-08/09`）** | `TD-V2.0` 已定义 `GET /deliveries`、`POST .../replay`、`GET .../receipt` 与 `D1` 2.0 聚合 / `EVT-03a` 消费兼读 | §5.1 与 `ACT-19` 对齐全部 3 条路由，补齐空因 `422`、在途锁 `409`、租约过期接管与 `503` 禁推；`ACT-08` 显式引用 D1 2.0 账本聚合/历史兼读/跨零聚合；`ACT-09` 区分生产可空 `work_id` 与消费省略兼读；释放增 `release_seq` 支持分阶段防重 | `release_seq` 归入 `0029 / TD-V2.1`；`API-12`、`EV13` 与 `EVT-03a` 公共信封 100% 兼容既有 `0022/0028` |

---

## 6. 高保真交互设计、无障碍与 6 项前端防呆约束

配套高保真可交互原型 `dist/p14-v2.7/index.html` 覆盖四业务主视图与完整状态机引擎，全部演练控件收入底部折叠 `<details>` 演练台，并强制落实以下约束：

1. **异步中间态、部分完成与 `UNKNOWN` 防重锁解耦**：取消核清（独立 `700`）、正常结束（独立 `820`）、缺价补计（`202 REPRICING`）与失败重投（`202 REPLAY_QUEUED`）先显琥珀中间态；`UNKNOWN` 保留防重锁不误释 `R` 不写 `¥0`；补计部分缺价报 `PARTIAL_UNRESOLVED`、累计超限报 `FAILED_AMOUNT_RANGE`，绝不误报 `CONFIRMED`；`503` 期间拦截受理与异步终态推进且手动刷新不推同步时间。
2. **角色切换首帧彻底清零与按主体草稿隔离（`clearTransientUi()`）**：切角色 0ms 清空全部 Toast、关闭并清空全部弹窗 DOM、**清空全部隐藏视图 DOM**、重置筛选并按主体裁剪导航与项目；FE08 草稿按 `(principal_id, project_id)` 隔离（切至他主体首帧不可见，原主体切回按本人键恢复未提交草稿）；无权深链 `#pricing`/`#v4` 自动收口回 `#v1` 弹 `403`。
3. **跨任务、跨 run 与按主体强绑定**：同户多 run 严格保留当前所选 `run_id`；逐 run 写按钮按 `canOperateRun()` 同源禁用与提交校验；缺价提供浏览器剪贴板接口复制与失败手选降级（仅验证浏览器接口与降级，不声称系统剪贴板已验）。
4. **同源按主体鉴权与通知零泄漏**：列表、详情、回执、`409` 冲突与演练台推进通知均按 `principal_id + project_scope` 严格过滤（双主体 `PRICE_APPROVER` A/B 通知与作业零泄漏、`TECHNICAL` 默认金额全脱敏、无权直查回执返 `404`）。
5. **全 7 类写入口共用严格版本、类型与上界校验**：开户、设置、模式切换、单价单发、批导/模板、补计（动态版本）、重投（原因 `>=5` 字 + 在途锁）全部共用 `guardWriteAction` 与 `validateExpectedVersion`。
6. **无障碍焦点陷阱、稳定 ID 回焦与 6 视口可访问性**：全部 6 类弹窗实现双向 `Tab / Shift+Tab` 焦点陷阱，并记录稳定触发器 ID（确保**被拒绝分支触发 `renderV2()` 重绘后按 `Esc` 仍精确回焦原触发按钮而不落至 `BODY`**）；主区在 `320/375/768/1024/1280/1440px` 均 `0px` 水平溢出，宽表操作按钮位于 `.table-scroll` 横滚容器内可滚动访问且实点可达。

---

## 7. 安全与异常错误码精确对照表（逐码单行，绝不混写）

| HTTP 状态 | 唯一错误码 | 精确触发条件 | 业务处理、脱敏与恢复 |
|---|---|---|---|
| `403` | `PERMISSION_DENIED` | 非编辑角色升级、纯安全管理员/只读访客/技术运维尝试启动、结算或登记缓存排除、无单价权调 `API-08`、无重投权调 `API-12` | 零写入、零改账，写只追加拒绝审计 |
| `403` | `MODE_DOWNGRADE_FORBIDDEN` | 非获本项目授权安全管理员（含项目负责人）尝试放宽/降级模式 | 零写入，写拒绝审计，**零金额回显** |
| `404` | `NOT_FOUND` | 跨项目越权查询、他人查询补计/重投回执或不存在对象 | 隐藏对象存在性，零泄漏作业号/金额/凭证 |
| `409` | `PROJECT_ARCHIVED` | 对已归档项目调用开户、改预警、切模式、启动或结算 | 零写入，写拒绝审计 |
| `409` | `TASK_CANCELLED` | 对已取消任务刷新预检或尝试启动冻结预留 | 零写账、零改 `R`，前端同步禁用启动按钮 |
| `409` | `VERSION_CONFLICT` | 写请求 `expected_version` 与服务端现行实版本不一致 | 零覆写，保留草稿，提示刷新最新配置 |
| `409` | `ACTIVE_RESERVATIONS_EXIST` | 脱离 `STRICT` 时项目全部账户汇总存在 `ΣR > 0` 或 `ΣP > 0`（含旧户未核清） | 拒绝降级；无 `BUDGET_READ` 时金额脱敏为 `null` |
| `409` | `OPENING_CONFLICT` | 正式开户同键异额度/异周期/异来源，或与同项目已有正式户周期 `[cycle_start, cycle_end)` 交叠 | 拒绝建户，原账户不受影响 |
| `409` | `PRICE_CONFLICT` | 单发或批导与库内或同批内同 `(charge_item, provider, model_code)` UTC 区间 `[valid_from, valid_until)` 重叠 | 定位行号，整批原子回滚零新增 |
| `409` | `USAGE_CONFLICT` | 同业务自然键收到数量不一致的异值报文 | 拒覆写原事实与 P08，零修改 |
| `409` | `JOB_IN_PROGRESS` / `REPLAY_IN_PROGRESS` | 对同一补计范围在途/`UNKNOWN` 期间重复提交，或对同一检查点在途排队期间重复提交人工重投（非过期接管） | 拒建第二在途单且**不递增版本**；无权者不回显他人作业号 |
| `409` | `DELIVERY_ALREADY_DONE` / `REPLAY_NOT_ELIGIBLE` | 对已终态 `DONE` 或非 `EXHAUSTED` 检查点提交人工重投 | 拒绝重投，版本号不变 |
| `409` | `ALREADY_SETTLED` | 对已达不可变终态的取消/正常核清场景重复提交或跨场景改写 | 拒绝覆写终态 |
| `409` | `AMOUNT_RANGE` | 开户、参考上限、预检、计量、结算或补计单项/整组增量/账户累计结果超过 `DECIMAL(14,2)` 最大值 **`999,999,999,999.99`** | 落账前原子拦截，零写入，补计绝不报 `CONFIRMED` |
| `422` | `INVALID_EXPECTED_VERSION` | `expected_version` 为空、负数（`-99`）或非正整数 | 零建作业或回执 |
| `422` | `INVALID_LIMIT` / `INVALID_CYCLE` | 正式开户额度为空/`<=0`，或 `cycle_start >= cycle_end`/非法日期 | 零建户 |
| `422` | `INVALID_REFERENCE_LIMIT` | 参考上限 `<= 0`（含 `0`），或在 `STRICT`/`UNMANAGED` 传入非空参考上限 | 零写入，严禁将 `0` 静默置空 |
| `422` | `WARNING_NOT_APPLICABLE_IN_UNMANAGED` | 对 `UNMANAGED` 项目修改预警阈值 | 零写入 |
| `422` | `BUDGET_ACCOUNT_REQUIRED` / `BUDGET_PERIOD` | 升强控无当期有效正式户（含未生效未来户），或业务日不在 `[cycle_start, cycle_end)` 内 | 拒升/拒启，零写账 |
| `422` | `BUDGET_BALANCE_EXHAUSTED` / `BUDGET_BLOCKED` / `BUDGET_INSUFFICIENT` | 升强控时 `A <= 0` 或 `stopped=true`；强控启动时已停派或可用额不足预估上限 | 拒升/拒启并保留草稿 |
| `422` | `CHANGE_REASON_REQUIRED` / `REPLAY_REASON_REQUIRED` | 降级原因或重投原因去空白后少于 5 个字符（含空串、纯空白） | 拒降级/拒重投，版本号不变 |
| `422` | `INVALID_TOKEN_QUANTITY` | 预检/启动估算非正整数，或实耗为负数/小数 | 拒预检/拒启/拒结算 |
| `422` | `PRICE_MISSING` / `PRICE_METADATA_MISSING` | 强控缺单价/元数据；或 `API-11` 受理时原发生日 0 条有有效单价 | 强控硬拦；`API-11` 零建单；仅统计实耗留存 `UNPRICED` |
| `422` | `INVALID_PRICE_ROW` / `DEVICE_BILLING_DISABLED_V1` | JSON `null`/空免费说明、通配 `*` 免费、折扣越界 `(0,2]` 或超 6 位小数、单价超 6 位小数、超 200 条、非法日期后缀或设备计费项 | 定位行号，整批原子零新增 |
| `503` | `BUDGET_SERVICE_UNAVAILABLE` | 预算依赖不可用 | 全部写入口与前端异步终态推进 fail-closed 拦截，保留最后可验证状态，暂停轮询且手动刷新不推同步时间 |

---

## 8. 验收标准与全量追溯（20 项操作 ↔ 28 条验收，102 对 100% 对称）

完整操作映射（20 条 `P14-ACT-01`～`20`）与完整验收追溯（28 条 `AC-V2-01`～`28`）由唯一 CSV 真源 `P14-1_V2.7-R5_operations.csv` 与 `P14-1_V2.7-R5_acceptance.csv` 自动同步生成，详见附录 A 与附录 B。

---

## 9. 范围边界、取舍台账、验证边界与版本声明

### 9.1 《取舍与分期台账》（「考虑周全且不过度设计」必要性校验）

| 审视项 | 如果没有会怎么样？ | 本期裁定（V2.7-R5） | 保留或分期理由 |
|---|---|---|---|
| **分计费项（input/output）独立落事实与查价** | 单侧或双侧缺价时丢弃事实或漏记已定价成本，导致账务永久失真 | **本期坚定保留** | 演练与正常启动完结共用同一路径，彻底杜绝丢事实与误报 `¥0.00` |
| **不可变 `usage_entry` 复用 + 冻结快照补计（`TD-V2.1/0029`）** | 补计会重复累加 Token 或冲减后开正式户，或建冗余表破坏 `0022/0028` | **复用物理表 + 增量快照表** | 兼顾账务不可变性与 `INIT-02` 零改动既有迁移 |
| **外网实时价格自动爬虫同步器** | 破坏内网隔离、引入无审批漂移 | **明确不做（以 P01 目录 + RFC-4180 CSV/JSON 预览导入替代）** | 满足金融级变更可审计底线 |
| **独立只读审计员角色** | 4.30 已有安全管理员只读审计 + `P15-AC-PURGE-LOCK` 防删改硬锁 | **延至 V1.1（`CUT-P15-02`）** | 对齐全平台 4.30 精简角色 |
| **预算增额/直接调额与 OA 审批流（`API-06/07/09`）** | 初期可通过线下立项批复 + 新周期开户替代 | **V1 留空，延至后续版本** | 避免引入外部审批回调复杂度 |
| **受控设备计费与 `EVT-01`（`D-03`）** | 12-23 方案 B 已明确 V1 零设备计费 | **保持转 V2** | 保证 P14-1 与 P14-2 后端零同步互查 |

### 9.2 范围边界与验证诚实声明（分列界面模拟、静态核对与待联调）

- **严格作用域边界**：本项目级三模式仅适用于 `AIEV-259` ③④⑤ 项目级作用域，**绝不改变** ① 个人探索（12 元）与 ② 部门探索（38 元）独立探索池。
- **三层证据边界（闭环 `P1-09`）**：
  - **界面模拟已验（离线合成原型 + Headless Chrome Playwright）**：6 视口（`320～1440px`）主区 `0px` 水平溢出、宽表控件横滚实点可达、5 张 SVG `getBBox()` 零越界与点击/Enter/Esc 回焦、全部 6 弹窗双向焦点陷阱与拒绝/允许两路 `Esc` 稳定 ID 回焦、全部 R3 **8 P0 + 5 P1 + 1 P2** 逐反例自动化验证、浏览器剪贴板接口调用与失败手选降级；
  - **静态核对已通过**：PRD 规则与 `AIEV-350 TD-V2.0` 增量对照、20↔28 CSV **102 对 100% 双向对称**、零人名/机构名/渲染转义污染、仓库全量 Node 测试通过；
  - **待联调 / 未验证（留待 `TD-V2.1 / 0029` 后端开发与独立 QA 实测）**：真实 PostgreSQL 并发锁序与 CAS 竞态、`0028 → 0029` `INIT-01～08` 实库迁移与 `FORCE RLS` 正反、数据库触发器与 `P15-AC-PURGE-LOCK` 权限撤销、真实签名验证、Outbox 跨服务 6 次退避投递、P02/P08/P14-2/P15 跨模块联调、系统剪贴板与浏览器刷新后端持久化。

### 9.3 版本声明与同版交付物清单

- **版本**：`V2.7-R5`（2026-12-30，基于已合入 `main` `9fee758` 的 PR #34 `V2.7-R3` 演进，逐条闭环 `AIEV-353` R3 全部 **8 P0 + 5 P1 + 1 P2**，保留 `V2.7-R2` / `V2.7-R3` 与 `dist/p14-v2.6/` 历史原件不覆盖）。
- **同版交付物**：
  1. `dist/p14-v2.7/prd-v2.7-r5.html`（离线图文可检索全量 PRD，46 条术语表、5 张零越界 SVG、CSV 同步交互表）
  2. `dist/p14-v2.7/index.html`（高保真可交互产品原型 `V2.7-R5`，逐反例闭环全部 14 项 R3 缺陷）
  3. `docs/p14-v2.7/P14-1-预算与成本管理-细化PRD-V2.7-R5.md`（本可编辑 Markdown 真源稿）
  4. `docs/p14-v2.7/P14-1-高保真UIUX规格与走查记录-V2.7-R5.md`（配套交互规格与真实 Chrome 走查记录）
  5. `docs/p14-v2.7/P14-1_V2.7-R5_operations.csv`（20 项操作映射唯一真源）
  6. `docs/p14-v2.7/P14-1_V2.7-R5_acceptance.csv`（28 条验收追溯唯一真源，102 对 100% 双向对称）


## 附录 A：操作映射表（20 项 · 由 `P14-1_V2.7-R5_operations.csv` 自动同步）

| 动作ID | 页面或后台入口 | 操作ID或事件 | HTTP方法 | 路径或契约来源 | 生效批次 | 调用身份与守卫 | 输入输出与版本 | 错误与恢复 | 验收ID |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P14-ACT-01 | 视图1 /budgets | API-01 (budgetProjects) | GET | /api/v2/budgets/projects (项目级 · 强制头 X-Project-Id) | B2/V2.7-R5 | 当前登录主体+项目成员；SECURITY_ADMIN 仅读显式授权项目；独立 PRICE_APPROVER 按 D-02 返 403；TECHNICAL 默认只读状态（金额脱敏，显式授 BUDGET_READ 后才见金额）；EVALUATOR 持 BUDGET_READ 视图1可见项目金额但 FE08 隐藏可用额；撤 BUDGET_READ 仍返模式名但金额返 null | 出: budget_control_mode, mode_version, project_status, has_active_account(仅周期内有效 FORMAL_BUDGET), active_account_id, accounts[], project_active_R/P, reference_budget_limit, warning_percent, amounts_redacted, L/C/P/R/A, unique_token_totals, model_ranking, crossings_count | 撤成员即时清缓存返回空态；503 阻断；撤读与 TECHNICAL 默认零金额泄漏 | AC-V2-01;AC-V2-10;AC-V2-16;AC-V2-21;AC-V2-26;AC-V2-28 |
| P14-ACT-02 | 视图1 费用流水 | API-02 (budgetLedger) | GET | /api/v2/budgets/projects/{id}/ledger (项目级 · 强制头 X-Project-Id) | B1/B2/V2.7-R5 | 项目成员/负责人/获本项目授权 SECURITY_ADMIN/VIEWER（独立 PRICE_APPROVER 无业务账单权返 403；TECHNICAL 默认金额脱敏；撤 BUDGET_READ 遮蔽金额；按主体+项目裁剪） | 出: 非设备不可变用量事实(物理 dispatch.usage_entry)与只追加分录(RESERVE/PROVISION/CONFIRM/RELEASE)+account_id+run_id+mode_at_start+state(UNMANAGED_USAGE_ONLY/UNPRICED/PENDING_AUDIT/PROVISIONAL/CONFIRMED/EXCLUDED)+provider+model_code+charge_item+price_match_level(EXACT/PROVIDER_FALLBACK/NONE)+pricing_type(PAID/FREE_INCLUDED)+ledger_entry_id+UUID usage_id+row_version | 无权返回 403/404 隐藏存在性；503 阻断 | AC-V2-04;AC-V2-10;AC-V2-17;AC-V2-23;AC-V2-27;AC-V2-28 |
| P14-ACT-03 | 视图2 项目设置预警/参考线 | API-03 (budgetSettings) | PATCH | /api/v2/budgets/projects/{id}/settings (项目级 · 强制头 X-Project-Id + Idempotency-Key) | B2/V2.7-R5 | 本项目 PROJECT_OWNER 或获本项目授权 SECURITY_ADMIN（禁 EVALUATOR/PRICE_APPROVER/TECHNICAL/VIEWER）；归档 409；503 阻断；UNMANAGED 禁改预警线 422 | 入: expected_version(共享 mode_version), warning_percent(1..100), reference_budget_limit(仅 COST_TRACKING_ONLY 可选且严格 >0 且 <=999999999999.99；传 0 拒 422；超 DECIMAL(14,2) 拒 409 AMOUNT_RANGE；无 BUDGET_READ 严禁回传) | 缺/负/非整数版本 422；版本冲突 409；参考上限 <=0 拒 422；超 DECIMAL(14,2) 拒 409 AMOUNT_RANGE；UNMANAGED 改预警拒 422；归档 409；503 阻断；无权 403（全写拒绝审计） | AC-V2-11;AC-V2-15;AC-V2-18;AC-V2-19;AC-V2-21;AC-V2-22;AC-V2-26 |
| P14-ACT-04 | 视图3 任务预检 FE08 | API-04 (budgetEstimate) | POST | /api/v2/budgets/preflight (项目级 · 强制头 X-Project-Id) | B2/V2.7-R5 | 项目启动权主体（EVALUATOR/PROJECT_OWNER；纯 SECURITY_ADMIN/TECHNICAL/VIEWER/PRICE_APPROVER 不可启动）；校验未取消、正整数 Token 数量（<=0/空/小数拒 422）；503 全阻断 | 入: 冻结 cost_policy(P01 绑定 provider+model_code+正整数估算 input/output tokens 与 p07 工时)；出: quote_id, allowed, budget_control_mode, reservation_required, [min,max], missing_items[], price_match_level(EXACT/PROVIDER_FALLBACK/NONE), warning_code（EVALUATOR FE08 隐藏可用额防反推） | 已取消 409 TASK_CANCELLED；STRICT 缺价 PRICE_MISSING、缺元数据 PRICE_METADATA_MISSING、周期外 BUDGET_PERIOD、耗尽 BUDGET_BLOCKED；超限 409 AMOUNT_RANGE；503 fail-closed | AC-V2-02;AC-V2-17;AC-V2-18;AC-V2-23;AC-V2-24;AC-V2-27 |
| P14-ACT-05 | 视图3 启动冻结/放行与逐 run 结算/排除 | API-05 (budgetStart / settle / exclude) | POST | /api/v2/budgets/reservations (项目级 · 强制头 X-Project-Id + Idempotency-Key) | B2/V2.7-R5 | 启动、缓存排除、完成与取消结算逐动作校验主体+项目+运行+写权限（仅持启动权且未撤派发权者可操作，EVALUATOR 限本人运行；VIEWER/TECHNICAL/纯 SECURITY_ADMIN 一律禁写返 403）；三模式同事务重检未取消/未归档/非 503/正整数数量；拒绝零写账 | 入: client_request_id, task_id, manifest_id, quote_id；出: run_id, budget_control_mode(固化为 mode_at_start), account_id(UNMANAGED 恒 null；COST_TRACKING_ONLY 固定绑定 TRACKING_ACCOUNT；STRICT 绑定当期有效 FORMAL_BUDGET), reservation_id(非强控恒 null), frozen_amount(非强控恒 null), price_refs | 无权/只读访客/纯审批员 403；任务已取消 409 TASK_CANCELLED；余额不足 BUDGET_INSUFFICIENT 保草稿；周期外 BUDGET_PERIOD；超限 409 AMOUNT_RANGE；归档 409；503 阻断禁静默降级 | AC-V2-02;AC-V2-03;AC-V2-13;AC-V2-17;AC-V2-18;AC-V2-22;AC-V2-25;AC-V2-27 |
| P14-ACT-06 | 视图4 多维单价版本配置台 | API-08 (budgetPrices / budgetPublish) | GET/POST | /api/v2/budgets/prices (平台全局作用域 · 不强制 X-Project-Id；写强制 Idempotency-Key) | B1/V2.7-R5 | 仅独立全局 PRICE_APPROVER（遵 D-02 与 SECURITY_ADMIN 互不兼授，无需业务项目权限，不依赖 /budgets/projects 200）；503 禁单发与批量/模板导入 | 入: charge_item(model.tokens.input/output/p07.seconds), provider(小写ASCII), model_code(支持斜杠精确ID或*正价兜底), pricing_type(PAID/FREE_INCLUDED，独立于 price_match_level), unit_price(<=6位小数且 <=999999999999.99), discount_rate((0,2] 且 <=6位小数，超精度显式拒 422), free_reason(FREE_INCLUDED 必填去空白>=2字字符串，拒 null/空串禁自动填), [valid_from,valid_until) 严格 YYYY-MM-DD 或 UTC ISO-8601 时间戳（禁截断非法后缀）, expected_version(单发按维度 version_no、批导/模板按 catalog_version)；支持 RFC-4180 CSV 与 JSON 数组批量导入(<=200条) | 无权 403；null/空说明、通配免费、非法日期后缀、>6位小数单价或折扣、>200条、非法版本 422；版本过期或库内/批内交叠 409 PRICE_CONFLICT；超 DECIMAL(14,2) 409 AMOUNT_RANGE；503 阻断 | AC-V2-05;AC-V2-06;AC-V2-10;AC-V2-22;AC-V2-23;AC-V2-24;AC-V2-26;AC-V2-27;AC-V2-28 |
| P14-ACT-07 | 后台计量消费(非设备分项多维入账) | model/p07.usage.reported | EVENT | 签名计量 Outbox → P14 Settlement Inbox | B1/B2/V2.7-R5 | 受控内部源+验签（V1 严禁消费设备 EVT-01；P12 保留原签名身份不二次造单）；始终按运行启动快照 mode_at_start 与 account_id 归集；分计费项（input/output/p07）独立落事实、查价、确认与待价 | 入: usage_id(UUID), source_system, source_event_id, charge_item(input/output/p07), provider, model_code, quantity, unit, occurred_at, state, cache_hit, included | L1(EXACT)→L2(PROVIDER_FALLBACK)→L3(NONE) 分项查价无匹配落 UNPRICED 禁显 ¥0 且超 24h 告警 PRICE_APPROVER；同自然键异值 409 USAGE_CONFLICT；超 DECIMAL(14,2) 409 AMOUNT_RANGE | AC-V2-04;AC-V2-05;AC-V2-14;AC-V2-17;AC-V2-18;AC-V2-23;AC-V2-24;AC-V2-25;AC-V2-27 |
| P14-ACT-08 | 后台出站 P08(非设备 EV13) | EVT-02 usage.recorded (EV13) | EVENT | events.schema.json:1491-1575 (封闭四字段 UUID · 复用 D1 2.0 账本聚合) | B1/B2/V2.7-R5 | 仅 COST_TRACKING_ONLY(TRACKING_ACCOUNT) 与 STRICT_BUDGET_CONTROL(FORMAL_BUDGET) 确认写 budget_ledger(CONFIRM) 后同事务写 Outbox + finance_binding；引用 D1 2.0 账本聚合、历史 model.tokens 兼读与账户跨零聚合校验 | 四字段封闭载荷: usage_id(UUID), source_event_key, quantity(str), unit（凭证/单价/provider/pricing_type 经 usage_id 投影回查） | 第 3 次失败按项目+意图+投递段写 delivery_alert 告警 P15-2；P15-2 双告警键（dlq 与 meter > 5m）独立 | AC-V2-04;AC-V2-15;AC-V2-17;AC-V2-18;AC-V2-25;AC-V2-27 |
| P14-ACT-09 | 后台耗尽停新 | EVT-03a budget.exhausted | EVENT | events.schema.json:1591 (现行复用 · 区分生产/消费口径) | B2/V2.7-R5 | 仅 STRICT_BUDGET_CONTROL 下当前有效 FORMAL_BUDGET 真实 CONFIRM 消耗使可用额 A 由 >0 首次跨至 <=0 时，同事务置 stopped=true、递增 account_version、写入 dispatch.crossing（记录 before_avail/after_avail/account_version/usage_id）并单次发 EVT-03a；回正不擅自解除 stopped | 生产侧字段: usage_id(必填), account_id(必填), work_id(可空，任务级归属存在时填入、项目级晚到无任务归属时置 null)；消费侧按 D1 §3 兼读规则允许省略可空 work_id；经 dispatch.checked_stop() 校验 | 存量耗尽迁移与同口径重开均保持原 stopped 不清零且不补发增量 EVT-03a | AC-V2-07;AC-V2-18;AC-V2-19;AC-V2-25 |
| P14-ACT-10 | FE08⑤ 联合派发门控 | P02 三步门控聚合 | INTERNAL | P02(AIEV-5) 调用 P14-1 + P14-2(AIEV-163) | B2/V2.7-R5 | 步骤1 查权限/未取消/非503(三模式必查)+强控预算→步骤2 取物理台架 HIL-03 单资源租约(三模式必查)→步骤3 终检最多派一次 | 按 (project_id,run_id,attempt_id,pause_version) 幂等；各项目计数独立；他项占机显 LEASED_OTHER 隐占用方 | 503 阻断确认；无权/取消/归档 403/409 | AC-V2-09;AC-V2-17;AC-V2-18;AC-V2-22 |
| P14-ACT-11 | V1 留空(增额审批) | API-06/07/09 & EVT-03b | N/A | V1 留空至后续版本（DB 保留 ADJUST_LIMIT 审批人≠申请人防自批 CHECK） | V2/后续 | V1 不开放任何预算增额、直接调额或 OA/飞书审批入口 | 留空占位 | V1 无入口不触发 | AC-V2-08 |
| P14-ACT-12 | V2 预留(设备计费) | EVT-01 resource.usage.reported | EVENT | 方案 B 转 V2（V1 禁用） | V2 | V1 禁用：资源池不投递、P14-1 不消费，设备 EVT-01/账单/EV13 恒为 0 | 留待 V2 裁决 D-03 | V1 不触发 | AC-V2-12 |
| P14-ACT-13 | 视图2 项目设置→预算与成本(查询) | API-01b (budgetPolicy) | GET | /api/v2/budgets/projects/{id}/policy (项目级 · 强制头 X-Project-Id) | V2.7-R5 | 项目成员/负责人/获本项目授权 SECURITY_ADMIN/VIEWER/TECHNICAL（仅 AIEV-259 ③④⑤ 项目级；独立 PRICE_APPROVER 返 403；TECHNICAL 默认金额脱敏） | 出: budget_control_mode, mode_version, project_status, has_active_account(仅周期内有效 FORMAL), accounts[](含 PENDING_EFFECTIVE/ACTIVE/EXPIRED/TRACKING), project_active_R/P, reference_budget_limit, warning_percent + 仅当前项目审计历史 | 未授权项目 403/404 隐藏存在性；503 阻断 | AC-V2-16;AC-V2-21;AC-V2-26 |
| P14-ACT-14 | 视图2 项目设置→预算与成本(向上收紧) | API-10 (budgetMode · 升级) | PATCH | /api/v2/budgets/projects/{id}/mode (项目级 · 强制头 X-Project-Id + Idempotency-Key) | V2.7-R5 | 本项目 PROJECT_OWNER 或获本项目授权 SECURITY_ADMIN（非编辑角色返 403 PERMISSION_DENIED）；归档 409；503 阻断 | 入: budget_control_mode, expected_version(共享 CAS), change_reason(选填), 透传 reference_budget_limit(仅 COST_TRACKING_ONLY 且有 BUDGET_READ 且 >0 且 <=999999999999.99) & warning_percent | 无有效当前正式户 422 BUDGET_ACCOUNT_REQUIRED；周期外 422 BUDGET_PERIOD；A<=0 或已停派 422 BUDGET_BALANCE_EXHAUSTED；超限 409 AMOUNT_RANGE；归档/版本冲突 409；503 阻断；非法版本 422 | AC-V2-19;AC-V2-21;AC-V2-22;AC-V2-26 |
| P14-ACT-15 | 视图2 项目设置→预算与成本(向下放宽/降级) | API-10 (budgetMode · 降级) | PATCH | /api/v2/budgets/projects/{id}/mode (项目级 · 强制头 X-Project-Id + Idempotency-Key) | V2.7-R5 | 仅获本项目授权 SECURITY_ADMIN（遵 D-02 与 PRICE_APPROVER 互不兼授；PROJECT_OWNER 返 403 MODE_DOWNGRADE_FORBIDDEN）；归档 409；503 阻断 | 入: budget_control_mode, expected_version(共享 CAS), change_reason(去空白>=5字必填), 透传参考线/预警线；按项目全账户强校验 ΣR=0 且 ΣP=0（预开新户绝不绕过旧户在途责任） | 全项目任一账户在途 R>0 或 P>0 返 409 ACTIVE_RESERVATIONS_EXIST(无 BUDGET_READ 严禁回显金额)；缺因 422；越权 403；归档/并发 409；503 阻断 | AC-V2-20;AC-V2-21;AC-V2-22;AC-V2-26 |
| P14-ACT-16 | 后台初始化迁移(0028 基线 + 0029 V2.7-R5 增量) | MIGRATION-V27 (0028/0029) | SQL | 应用仓 Alembic 0028(AIEV-350 已合入) + 0029(TD-V2.1 增量) + 部署仓 grants/check/verify/assembly (INIT-01~08) | V2.7-R5 | 严格遵循 INIT-01~08 空库首装+幂等重跑+上版升级+RLS 正反双路径；严禁修改已发布 0022_p14_finance.sql 与已合入 0028_p14_budget_modes.sql（INIT-02） | 0028 已交付 project_budget_policy、account_kind、budget_start、global_price 多维排斥与 meter_receipt/usage_entry/meter_exclusion 扩展；0029 增量补齐 FORMAL_BUDGET 同项目半开周期排斥、global_price(pricing_type/discount_rate/free_reason)、reprice_job_snapshot 与 release_seq 分阶段释放防重 | 升级失败可安全回滚不破坏既有 0022/0028 账本、旧签名与停派状态；503 不影响只读核验 | AC-V2-22;AC-V2-23;AC-V2-25 |
| P14-ACT-17 | 视图4 模型价格元数据目录与缺价待补清单 | API-08b (budgetPriceModels) | GET | /api/v2/budgets/price-models (平台全局作用域 · 不强制 X-Project-Id；只读目录) | V2.7-R5 | 独立全局 PRICE_APPROVER（不依赖业务项目权限与 /budgets/projects 200）及受控内部预检/计量查询；不开放外网直连爬虫 | 出: 已登记 P01 adapter/connector/scorer 绑定的规范 (provider, model_code) 列表 + 分项(input/output) L1/L2 覆盖状态 + 脱敏 UNPRICED 元数据清单(按 provider/model_code 聚合，零 project_id/余额/他人作业号透出)；支持 RFC-4180 CSV 与 JSON 预览导入 | 503 阻断刷新且不推进同步时间 | AC-V2-23;AC-V2-24;AC-V2-26 |
| P14-ACT-18 | 视图4 缺价补计与待核转正(单条/脱敏批次冻结快照) | API-11 (budgetReprice & RepriceJobs) | POST/GET | /api/v2/budgets/usage/{usage_id}/reprice (项目级 · SECURITY_ADMIN) & /api/v2/budgets/reprice-jobs (全局脱敏批次 · PRICE_APPROVER；写强制 Idempotency-Key) | V2.7-R5 | 双入口同源鉴权：① 获项目授权 SECURITY_ADMIN 在视图 4 仅可按单条 usage_id 或授权项目发起（强带 X-Project-Id + 动态 row_version，直接调用全局/按模型入口一律拒 403 且零建作业零加锁）；② 独立 PRICE_APPROVER 仅可按全局/脱敏模型范围触发（零 project_id 透出）；跨项目全局作业对局部 SECURITY_ADMIN 仅投影授权项目子集明细与小计、隐藏未授权项且禁止整单重试（403）；列表/详情/回执/冲突/通知严格按主体 principal_id + 项目范围隔离；503 阻断受理与推进 | 入: usage_id 或 anonymized_scope, expected_version(动态实版本，禁写死 1)；受理前预检原发生日有效单价（0 条有价即返 422 PRICE_MISSING 零建作业）；通过返 202 ACK(REPRICING 冻结快照)→推进逐项反馈(CONFIRMED / PARTIAL_UNRESOLVED / FAILED_AMOUNT_RANGE 三可达态)，只追加新 CONFIRM 绝不改旧事实 | 非法版本 422；过期版本 409；原时点无价 422 PRICE_MISSING；在途/UNKNOWN 同范围重提 409 JOB_IN_PROGRESS；整组或累计超限 409 AMOUNT_RANGE；异值冲突 409 USAGE_CONFLICT；503 阻断受理与推进；无权或跨项目整单重试 404/403 | AC-V2-05;AC-V2-10;AC-V2-14;AC-V2-22;AC-V2-24;AC-V2-25;AC-V2-26;AC-V2-28 |
| P14-ACT-19 | 视图4 失败投递列表、人工重投与回执查询 | API-12 (budgetDeliveries / budgetReplay / budgetReplayReceipt) | GET/POST | /api/v2/budgets/deliveries & /api/v2/budgets/deliveries/{checkpoint_id}/replay & /receipt (项目级 · 强制头 X-Project-Id；写强制 Idempotency-Key) | B2/V2.7-R5 | 仅获本项目授权 USER 身份 SECURITY_ADMIN 且持 BUDGET_REPLAY（经 verify_finance() 核验）；列表、详情、冲突、推进通知与回执按 principal_id + 项目范围同源鉴权，无权者隐藏且直查回执 404；503 阻断提交与终态推进 | 入: expected_version, replay_reason(必填去空白>=5字，空/空白/短因拒 422)；出: 202 ACK(REPLAY_QUEUED) + 新绑定 event_id(intent_id 指向首笔)；在途排队期间锁定禁止反复受理递增版本（仅租约过期后允许合法接管）；终态 DONE 禁重发 | 空/短原因 422 REPLAY_REASON_REQUIRED；非法版本 422；过期版本 409；在途重复提交 409 REPLAY_IN_PROGRESS；终态 409 DELIVERY_ALREADY_DONE；非耗尽态 409 REPLAY_NOT_ELIGIBLE；无权直查回执 404；503 阻断且不推同步时间 | AC-V2-14;AC-V2-15;AC-V2-22;AC-V2-25;AC-V2-26 |
| P14-ACT-20 | 视图2 正式预算户开立与预开周期管理 | API-01a (budgetAccountOpen) | POST | /api/v2/budgets/projects/{id}/accounts (项目级 · 强制头 X-Project-Id + Idempotency-Key) | B2/V2.7-R5 | 本项目 PROJECT_OWNER 或获本项目授权 SECURITY_ADMIN（禁 EVALUATOR/PRICE_APPROVER/TECHNICAL/VIEWER）；归档项目一律 409 PROJECT_ARCHIVED；503 阻断 | 入: account_key, source, limit_amount(>0 且 <= DECIMAL(14,2) 最大值 999999999999.99；空/<=0 拒 422；超上界拒 409 AMOUNT_RANGE), cycle_start, cycle_end(合法日期且 cycle_start < cycle_end), warning_percent, expected_version；出: account_id, account_kind=FORMAL_BUDGET, effective_status(PENDING_EFFECTIVE/ACTIVE/EXPIRED), account_version, L/C/P/R/A | 空额/非正额/非法周期 422；超 DECIMAL(14,2) 409 AMOUNT_RANGE；异基或周期重叠 409 OPENING_CONFLICT；归档 409 PROJECT_ARCHIVED；非法版本 422；过期版本 409；503 阻断 | AC-V2-01;AC-V2-19;AC-V2-20;AC-V2-22;AC-V2-26 |

## 附录 B：验收追溯矩阵（28 条 · 由 `P14-1_V2.7-R5_acceptance.csv` 自动同步）

| 验收ID | 来源版本与条款 | 场景ID | 页面ID或后台观察点 | 动作ID | 接口或事件 | 操作步骤 | 预期界面与状态 | 写入与禁止副作用 | 优先级 | 执行状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AC-V2-01 | V2.5-R4 AC-V2-01 + R2/R3 P0-03/P0-06 | SC-04 | 视图1 /budgets & 视图2 开户弹窗 | P14-ACT-01;P14-ACT-20 | API-01 / API-01a | ①空额开户；②上界前一分/上界/超一分开户；③同口径幂等重开(含停派户)；④异额/交叠区间开户；⑤预开 2027 Q1 未来户并验边界日(12-31/01-01/04-01)；⑥核 A=L-C-P-R | ①空额 422；②999999999999.99 通过、10^12 拒 409 AMOUNT_RANGE；③同口径幂等不解 stopped；④异基/交叠 409 OPENING_CONFLICT；⑤未来户仅 [cycle_start,cycle_end) 内有效；⑥正式户 A=L 不被旧追踪户冲减 | 重复开户不建第二户；预开户绝不替换当前有效户；归档项目开户拒 409 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-02 | V2.5-R4 AC-V2-02 + R3 P0-04 | SC-04 | 视图3 FE08 预检与启动 | P14-ACT-04;P14-ACT-05 | API-04/05 | ①切已取消→点刷新预检→尝试启动；②改参数核旧报价失效；③测非法数量 422；④测缺价/周期外/超额/503 硬阻断；⑤测同键连点及多运行隔离 | 取消态刷新预检后仍禁用并拒启 409 TASK_CANCELLED（R 零增加）；非法数量 422、缺价/周期外/耗尽/503 拒启；同键恒回首次回执 | 拒绝时零写账零改 R；设备未定价不阻断；估算不写入用量事实 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-03 | V2.5-R4 AC-V2-03 | SC-04 | 后台 reservations | P14-ACT-05 | API-05 | 并发发起两笔冻结请求 | 固定锁序仅 1 笔成功，另一笔 BUDGET_INSUFFICIENT 保留草稿 | A 绝不为负，草稿不丢失 | P0 | 待联调(后端 PG 未验) |
| AC-V2-04 | V2.5-R4 AC-V2-04(方案B) | SC-02 | 视图1流水+P08 | P14-ACT-02;P14-ACT-07;P14-ACT-08 | 非设备多维计量→EVT-02 EV13 | 分向入账→同自然键同值重投幂等→同自然键异值拒 409 USAGE_CONFLICT→查四字段 UUID EV13→查设备计数 | 1 计量=1 凭证=1 次 P08 更新；异值 409 零覆写；设备 EVT-01/账单/EV13=0 | 严禁发设备 EV13；EV13 严守四字段封闭载荷 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-05 | V2.5-R4 AC-V2-05 + R3 P0-06/P1-02/P1-06 | SC-02 | 视图4异常队列+单价台 | P14-ACT-06;P14-ACT-07;P14-ACT-18 | API-08/11 | ①无有效价提 API-11 验 422 零建单；②补价后受理冻结快照(202)→新增第 3 条→推进终态；③部分有价推进验 PARTIAL_UNRESOLVED→补余价重试不重扣原项；④累计超 999999999999.99 验 409 AMOUNT_RANGE | ①无价立即 422；②仅补原冻结项且落原追踪户、旧事实零改写；③部分有价报 PARTIAL_UNRESOLVED 保留重试不重扣；④超限 409 零写入且禁报 CONFIRMED | 不重定价历史已入账记录；绝不回写旧事实字段；非法版本 422 零建作业 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-06 | V2.5-R4 AC-V2-06 + D-02 + R3 P0-06 | SC-05 | 视图4单价配置台 | P14-ACT-06 | API-08(全局免项目头) | ①免 X-Project-Id 单发与批导；②测 JSON null 免费说明/2026-12-01oops/7位小数折扣 0.0000004/通配免费/空说明拒 422；③测精确十进制计价函数 1M*100万*0.0000004 得 ¥0.40；④测批内交叠 409 回滚与 5000/20000 得 ¥0.02 | 所有非法类型、非法日期后缀与超精度折扣均在提交时拒 422；精确十进制函数无 6 位截断漂移；斜杠模型与首尾相接正常；混合批任一行非法全批零写入 | 严禁把 null 字符串化为 'null'；严禁截断日期后缀；严禁静默截断折扣精度 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-07 | V2.5-R4 AC-V2-07 + R3 P0-10 | SC-04 | 后台 crossing + EVT-03a + 账户 stopped | P14-ACT-09 | EVT-03a budget.exhausted | ①测冻结恰满 A=0 核 stopped=false 且 crossings=0；②测旧 run 实耗 7000 万入/0 出(确认 1120 元使 A 由 200 降至 -120)核 stopped=true、accountVersion 递增、crossing 记录 before/after/usage_id 与单次 EVT-03a；③测重复确认、非强控均不触发且回正不擅自解除 | 实耗跨零同步置 stopped=true、落 crossing 事实并单次发 EVT-03a；冻结恰满、非强控与跟踪户永不触发；在途不中断 | 非强控与 TRACKING_ACCOUNT 永不发 EVT-03a；回正不得擅自清除 stopped | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-08 | V2.5-R4 AC-V2-08(V1留空) | N/A | 全站无入口 | P14-ACT-11 | V1 留空 | 核查全站无预算增额/直接调额/OA 审批流按钮 | 全站无增额或直接调额入口；DB 保留 ADJUST_LIMIT 防自批约束 | 零增额副作用 | 留空 | 静态核对已通过(V1 留空) |
| AC-V2-09 | V2.5-R4 AC-V2-09(方案B单资源) | SC-05 | 视图3 FE08⑤ | P14-ACT-10 | 三步门控+物理 HIL-03 租约 | PRJ-EXP 获租派发后切 PRJ-ENT 核隔离；测撤派发权/取消后步骤 1 阻断提示与启动禁用 | 撤派发权/取消即时及刷新预检均显真实阻断原因并禁用启动；跨项目显 LEASED_OTHER 计数 0 | 回池不自动派发；跨项目零串状态；P14 与 P14-2 零互查 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-10 | V2.5-R4 AC-V2-10 + D-02 + R3/R4 P0-02/P1-09/P1-10/P2-03 | SC-05 | 全部4视图+隐藏DOM+弹窗+通知+日志 | P14-ACT-01;P14-ACT-02;P14-ACT-06;P14-ACT-18 | 全接口鉴权 + API-11 主体与项目投影隔离 | ①切角色首帧检隐藏视图 DOM、弹窗、Toast 清空（草稿按主体隔离）；②定价员 A 发起跨项目全局补计(含 EXP+CAR)→换 B 查列表/再提 409/点推进超时均零泄漏 A 作业号且视图 4 零 project_id；③换仅管 PRJ-CAR 的局部安全管理员核列表仅见 CAR 小计(¥4.20 非 ¥8.40)、回执仅见 CAR 明细(零 EXP 用量与凭证)、整单重试隐藏且直调返 403、直调全局/模型补计入口返 403 且零建作业零加锁；④全新会话选 TECHNICAL 核总览无金额；⑤核定价台无生产内嵌模拟写入按钮(模拟网关事件仅置底部演练台)与无权深链收口 | 全部视图、隐藏 DOM、冲突响应与通知均按 principal_id 与授权项目范围严格隔离；跨项目全局作业对局部安全管理员仅投影授权项目子集且禁整单重试；TECHNICAL 默认只读状态零金额泄露；定价员视图 4 零 project_id 与零业务账本直写按钮 | 切身份首帧清空隐藏 DOM 与跨主体瞬态 UI；演练台推进严禁向无权主体弹出含作业号通知；全局作业绝不归属单一项目导致未授权项泄漏 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-11 | V2.5-R4 AC-V2-11 + R2/R3 P1-02 | SC-02 | 视图2项目设置预警线 | P14-ACT-03 | API-03(共享CAS) | ①合法修改强控/仅统计预警线与参考上限(>0)；②传 refLimit=0；③传超 999999999999.99；④对 UNMANAGED 改预警线；⑤强控传非空参考上限；⑥空/-99/过期版本 | ①合法保存版本+1；②refLimit=0 拒 422；③超 DECIMAL(14,2) 拒 409 AMOUNT_RANGE；④UNMANAGED 改预警拒 422；⑤强控传参考上限拒 422；⑥空/-99 返 422、过期返 409 | 改预警线不改 L 不解停派；无财务读权不读不清空参考上限 | P1 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-12 | V2.5-R4 AC-V2-12(方案B转V2) | SC-05 | 零设备计费核验条 | P14-ACT-12 | EVT-01(V2) | 核验三种模式下设备计费计数 | 设备 EVT-01/账单/EV13 恒为 0 | 严禁 V1 自动追扣历史本地时段 | V2留存 | 静态与原型 V1 零副作用已验/V2 留存 |
| AC-V2-13 | V2.5-R4 AC-V2-13 + R3/R4 P0-04/P1-03/P2-04 | SC-05 | 视图3独立取消(700)/正常(820)/四类释放(120)只追加台账 | P14-ACT-05 | API-05 + reconcile_intent + release_seq | ①取消场景走 202 RECONCILING→UNKNOWN 保 R=400→SETTLED_700 后核终态不可被 820 改写；②独立正常场景走 SETTLED_820；③逐一执行 R=120 四类释放(零调用全释120/耗12释108/hold20 一阶段 seq=1 释100 + 二阶段 seq=2 清余20/未决不明释0)与超预占(耗150溢扣30)并核对真实只追加 RESERVE/CONFIRM/RELEASE 分录表，重复点击验 intent_key 幂等零新增；④503 下点击结算/核清 | 700 与 820 独立到达不可变终态互不覆写；四类释放与超预占均写入真实只追加 RESERVE/CONFIRM/RELEASE 分录与 release_seq=1/2，重放零重复分录；503 阻断零改账 | 重复结束不二次释放；202 必先琥珀中间态；503 零写入 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-14 | V2.5-R4 AC-V2-14 + R3 P0-04/P0-12/P1-06 | SC-02 | 视图4异常队列与重投/补计弹窗 | P14-ACT-07;P14-ACT-18;P14-ACT-19 | 非设备 Outbox + API-11/12 | ①CP-901 空因/纯空白/短因提交验 422 版本不变；②合法提交 202 后在途再提验 409 版本不变（租约过期后允许合法接管）；③503 下点推进补计/重投验阻断零改账；④部分补计推进验 PARTIAL_UNRESOLVED→补余价重试不重扣原 2 元；⑤无权直查 CP-901 返 404 | 空因拒 422、在途连提拒 409 版本不增、503 禁报终态、部分补计区分全成/未解决/失败且重试不重扣、无权直查 404 | 终态禁重发；503 禁改成功投影或推进终态；同范围绝不建双在途 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-15 | V2.5-R4 AC-V2-15 + R3/R4 P1-08/P2-02/P2-05 | SC-05 | PRD HTML + 原型全部视图与六弹窗 | P14-ACT-03;P14-ACT-08;P14-ACT-19 | 审计+EV13+无障碍 | ①核 PRD 全表列宽 >=76px、5 张 SVG getBBox 零越界、点击/Enter 放大与 Esc 回焦；②核原型 6 视口主区 0px 溢出且宽表控件在滚动容器内可横滚实点可达；③核六弹窗双向 Tab/Shift+Tab 焦点陷阱；④核负责人降级被拒模式弹窗 Esc 与升级确认提交后重绘均精准回焦 #btnSubmitMode 不落 BODY | PRD 与原型 6 视口主区 0px 溢出、宽表控件可横滚实点可达；5 张 SVG BBox 全过；允许、拒绝与提交确认全链路关窗重绘均精确回焦原触发钮不落 BODY | 禁静默写入无审计；P15-AC-PURGE-LOCK 禁删改 | P1 | 界面实测已验(UI)/后端待联调 |
| AC-V2-16 | V2.6-R2 AC-V2-16 | SC-01~05 | 视图1 /budgets & 视图2 项目设置 | P14-ACT-01;P14-ACT-13 | API-01/API-01b | 双入口查看并互跳；核验局部安全管理员隔离、PRICE_APPROVER 业务隔离、TECHNICAL 默认状态脱敏与视图 2 单项目审计历史过滤 | 双入口模式与版本一致；局部安全管理员仅见 PRJ-CAR；PRICE_APPROVER 视图 1/2/3 无业务数据；TECHNICAL 总览金额脱敏；视图 2 审计历史仅显当前项目 | 零跨项目泄露；不覆盖 AIEV-259 ①② 探索池 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-17 | V2.6-R2 AC-V2-17 + R3 P0-11/P1-04 | SC-01 | 视图1/2/3 PRJ-EXP TASK-301 | P14-ACT-02;P14-ACT-04;P14-ACT-05;P14-ACT-07;P14-ACT-08;P14-ACT-10 | API-04/05+计量上报 | ①不管控连续启动两次产生独立 run_id（核启动不写估算入用量事实）；②完成第 2 笔(30 万入/12 万出)核总览为 32.5 万入/12 万出（绝非 72.5 万/20 万）；③在途第 1 笔期间将项目升级为仅统计再完成旧 run，核旧 run 仍按 UNMANAGED 零计费、金额留空、零凭证、零 EV13；④再启新 run 按仅统计正常计费 | 估算与实耗彻底分离；旧不管控 run 在项目升级后仍按启动快照零计费；仅新 run 按新模式计费；跨项目 HIL-03 显 LEASED_OTHER | 零估算污染、零旧 run 追收、零计费凭证、零 EV13、零 EVT-03a | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-18 | V2.6-R2 AC-V2-18 + R3 P0-09/P1-04 | SC-02 | 视图1/2/3 PRJ-CAR TASK-109 | P14-ACT-03;P14-ACT-04;P14-ACT-05;P14-ACT-07;P14-ACT-08;P14-ACT-09;P14-ACT-10 | API-04/05+Outbox+EV13 | ①改上限 7790 验 6200/7790=79.59% 不触发 80% 预警；改 7750 验 80.00% 触发一级提醒；推超 100% 触发二级红警；②业务日设 2026-11-30 启动并完成(30 万入/12 万出)核新增 2 条 UNPRICED 事实、零凭证、零 EV13 且不报确认 ¥0.00；③切换 FE08 缺价开关完结同样落 UNPRICED | 阈值按原始精确值比较不提前触发；正常启动到完结全缺价留存 2 条 UNPRICED 事实待 API-11 补计；双户仅统计保留两级提醒且新用量固定入 TRACKING_ACCOUNT | R 恒 0；非强控 EVT-03a 恒 0；设备费恒 0；严禁丢弃缺价事实或报 ¥0.00 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-19 | V2.6-R2 AC-V2-19 + R2 P0-03 | SC-03 | 视图2 项目设置模式弹窗与开户弹窗 | P14-ACT-03;P14-ACT-09;P14-ACT-14;P14-ACT-20 | API-01a/03/10 | ①PRJ-EXP 填 5000/75% 切仅统计；②未开户或仅预开 2027 Q1 未来户升强控；③A<=0 或 stopped=true 升强控；④归档改配置/开户；⑤CAS 过期版本 | ①落盘 5000/75%；②未开户/未来未生效户拒 422 BUDGET_ACCOUNT_REQUIRED；③A<=0 或停派返 422 BUDGET_BALANCE_EXHAUSTED；④归档拒 409 PROJECT_ARCHIVED；⑤旧版返 409 VERSION_CONFLICT | 新正式户不被历史 TRACKING 冲减；全写与拒绝均写审计 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-20 | V2.6-R2 AC-V2-20 + R2/R3 P0-01/P1-02 | SC-04 | 视图2 项目设置模式弹窗与开户弹窗 | P14-ACT-15;P14-ACT-20 | API-01a/10 | ①负责人降级；②给 PRJ-ENT 预开 2027 Q1 新正式户后安全管理员填 >=5 字尝试降级；③单独 R>0 或单独 P>0 尝试降级；④核清全项目 ΣR=0,ΣP=0 填 4 字与 >=5 字降级；⑤降级至仅统计后核原正式户只读、新启动绑定 TRACKING_ACCOUNT | ①403 MODE_DOWNGRADE_FORBIDDEN；②换户/预开户绝不绕过旧户在途责任，仍返 409 ACTIVE_RESERVATIONS_EXIST；③单独 R>0 或 P>0 均拒 409；④4 字拒 422，>=5 字降级成功；⑤降级后原正式户保持只读，新用量入跟踪户 | 按项目全账户汇总检查 ΣR=0 && ΣP=0；绝不清零活跃预留；历史正式户与凭证零改动 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-21 | V2.6-R2 AC-V2-21 + R2 P0-02 | SC-05 | 全部4视图+弹窗+日志 | P14-ACT-01;P14-ACT-03;P14-ACT-13;P14-ACT-14;P14-ACT-15 | 全接口鉴权 | ①撤负责人 BUDGET_READ 后查看 B 横幅/弹窗并将预警从 80 改 85 再恢复读权；②撤安全管理员 BUDGET_READ 后对 A 试降级核 409 文案；③测非配置成员撤读仍见模式名 | ①撤读期间全部横幅/弹窗/输入框零暴露 ¥8000，保存预警后恢复读权原 8000 完整保留；②409 拒绝消息同样脱敏零回显 600/200；③撤读仍见模式名 | 无金额泄露、无静默清数、无越权写入 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-22 | V2.6-R2 AC-V2-22 + R3 P0-04/P1-08/P1-09 | SC-05 | PRD HTML+原型4视图+全写入口+迁移脚本 | P14-ACT-03;P14-ACT-05;P14-ACT-06;P14-ACT-10;P14-ACT-14;P14-ACT-15;P14-ACT-16;P14-ACT-18;P14-ACT-19;P14-ACT-20 | 全写 503 阻断 + MIGRATION-V27 + UI 六态 | ①核 6 视口 PRD 与原型主区 0px 溢出、宽表控件横滚可达、5 张 SVG BBox 零越界、28 条 AC 逐条可搜；②注入 503 逐一实测开户/设置/切换/启动/结算/单发批导/补计提交与推进/重投提交与推进均被拦截且手动刷新不推同步时间；③核对 0028 基线与 0029 增量迁移清单 | 6 视口主区 0px 溢出；5 张 SVG BBox 通过；503 拦截全部写动作及异步终态推进，手动刷新不推同步时间；0028/0029 边界清晰 | 严禁 503 静默降级、绕过导入或在故障中宣布补计/重投成功；迁移须过 INIT-01~08 双路径与 op022 实测 | P1 | 界面模拟已验(UI/503)/后端迁移待联调 |
| AC-V2-23 | V2.7 新增 · DEC-P14-04 多维分价与元数据发现 | SC-06 | 视图4 多维单价台 + API-08/08b | P14-ACT-02;P14-ACT-04;P14-ACT-06;P14-ACT-07;P14-ACT-16;P14-ACT-17 | API-08 / API-08b(全局免项目头) | ①免 X-Project-Id 从 P01 目录/CSV/JSON 导入发布 INPUT/OUTPUT 独立单价；②核 pricing_type(PAID/FREE_INCLUDED) 与 price_match_level(EXACT/PROVIDER_FALLBACK/NONE) 正交分离；③同维度区间重叠 409；④单侧已有 INPUT 时仅补发 OUTPUT；⑤验精确十进制 ROUND_HALF_EVEN 与超 DECIMAL(14,2) 拦截 | ①发布与导入成功且按 UTC 半开区间判定；②FREE_INCLUDED 保持 EXACT 命中级；③同维度库内/批内重叠 409；④单侧补发不冲突；⑤精确入账且超 999999999999.99 拒 409 AMOUNT_RANGE | 禁未审批外网自动改价；不强带 X-Project-Id；p07.seconds 保持统一费率；设备 V1 零计费 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-24 | V2.7 新增 · 三级查价、角色缺价出口与异步补价 | SC-06 | 视图3 FE08 缺价出口 + 视图4 查价与双角色补计入口 | P14-ACT-04;P14-ACT-06;P14-ACT-07;P14-ACT-17;P14-ACT-18 | API-04 / Settlement / API-11 | ①测 L1/L2(PROVIDER_FALLBACK)/L3 缺价与缺元数据；②无定价权发起人点复制缺价清单核浏览器剪贴板接口调用与失败手选降级；③授权配价后原发起人返回保留草稿并重检；④验 PRICE_APPROVER 脱敏补计零 project_id 与 SECURITY_ADMIN 视图 4 单条/项目补计按钮 | L1>L2>L3 确定性匹配；复制按接口真实结果反馈；草稿按主体隔离保留；双角色补计入口按职责分离正常触发 | 严禁缺价记 ¥0 或复制假成功；严禁向 PRICE_APPROVER 暴露 project_id | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-25 | V2.7 新增 · 完整只追加账本、防重扣与 6 次退避重投 | SC-07 | 后台 budget_ledger + Outbox + 视图4 重投 | P14-ACT-05;P14-ACT-07;P14-ACT-08;P14-ACT-09;P14-ACT-16;P14-ACT-18;P14-ACT-19 | Settlement / Outbox / API-12 | ①验 signed cache_hit 写 meter_exclusion 零扣费且按天然键去重；②验同自然键同值幂等、异值 409 USAGE_CONFLICT；③核 budget_ledger 完整记录 RESERVE/PROVISION/CONFIRM/RELEASE 四类只追加分录；④验 6 次失败转 EXHAUSTED 授权单次重投（空因拒 422、在途连提拒 409）；⑤核 DB 层 P15-AC-PURGE-LOCK | 每笔合法计量恒对应唯一 CONFIRM 与唯一 EV13；四类分录可回查；重投经 202→DONE 且单次锁定；账本/审计只追加 | 严禁 DELETE/TRUNCATE/UPDATE 已入账凭证；禁 op044 重放财务计量 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-26 | V2.7 新增 · 4.30 统一角色与全写入口 6 项防呆 | SC-05~07 | 全站4视图+全部写弹窗+逐 run 写入口 | P14-ACT-01;P14-ACT-03;P14-ACT-06;P14-ACT-13;P14-ACT-14;P14-ACT-15;P14-ACT-17;P14-ACT-18;P14-ACT-19;P14-ACT-20 | 全接口鉴权 + 前端状态机 | ①核零独立审计员、零人名/机构名、零渲染转义污染；②测 VIEWER 与纯 SECURITY_ADMIN 均无法启动、完成、取消结算或登记他人 run 缓存排除（按钮禁用且调用拒 403、零改账）；③测 403 精确拆分与无权深链收口；④全 7 类写入口测空/-99→422、过期→409、503 阻断；⑤实测 6 项防呆 | 零独立审计员与人名；只读访客与无权审批员零改账零缓存写入；全 7 类写入口护栏与 6 项防呆 100% 通过 | 严禁不合法版本入库或生成回执；严禁只读身份结算他人运行；严禁角色切换残留隐藏 DOM/弹窗/Toast | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-27 | V2.7-R5 · 逐 run 精确复算、暂估下修核销预留与单侧缺价独立确认 | SC-02;SC-04;SC-06 | 视图1/3/4 实耗结算与单侧缺价演练 | P14-ACT-02;P14-ACT-04;P14-ACT-05;P14-ACT-06;P14-ACT-07;P14-ACT-08 | API-04/05/08 + Settlement | ①同户双 run 选旧 run-1 报缓存再点完成(300k/120k)核确认 10.56、写 RELEASE 分录且另一 run 预留 64 不变；②测演练单侧缺价及真实启动全缺价完结；③测暂估 45.25 下修确认 30.00 及重放核 C+30、R 同步核销 30(600→570)、原 P=200 未误冲且重放零新增 | ①选 run 稳定、实耗精确复算、写 RESERVE/CONFIRM/RELEASE 分录；②演练与真实启动路径共用按项落事实再计价，单侧确 8 元仅缺侧 UNPRICED、全缺留 2 条 UNPRICED；③暂估下修同步核销预留 R 且重放幂等 | 绝不丢弃缺价事实或报 ¥0.00；绝不漏核销对应预留 R；绝不串改另一运行预留 | P0 | 界面模拟已验(合成数据)/后端待联调 |
| AC-V2-28 | V2.7-R5 · 补计 Token/排行守恒、RFC-4180 CSV 与模板零变更防呆 | SC-06 | 视图1 统计与分模型排行 + 视图4 批量/模板导入 | P14-ACT-01;P14-ACT-02;P14-ACT-06;P14-ACT-18 | API-01/02/08/11 | ①记录补计前项目 Token 总数与各模型排行→执行补计至 CONFIRMED→核对补计后 Token 与排行；②导入含引号逗号的 CSV；③对已存在模板重复点发布 | ①补计后项目 Token 总数恒等不翻倍、各模型排行不归零、仅新增精确确认金额；②引号内逗号完整保留为「合同,续订」；③模板零新增时拒绝冒充发布且版本号不变 | 原用量事实按唯一 usage_id 计数且永不回写旧行；零变更绝不推进版本号 | P0 | 界面模拟已验(合成数据)/后端待联调 |
