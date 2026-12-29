# P14-1 预算与成本管理｜完整记账规则、三模式与多维定价细化 PRD（V2.7-R3）

> **阅读导览**：首次阅读本文档时，建议先看 **§1.3 核心设计简要介绍** 快速建立全局认知；如遇到任何公式字母（如 `A = L - C - P - R`）、平台模块编号（如 `P01`/`P02`/`FE08⑤`/`EV13`）或专业缩写，可随时查阅紧随其后的 **§1.4 术语、公式代号与平台简称速查表**（共 42 条）。

## 1. 模块定位与核心设计概览

### 1.1 本模块主要解决什么问题

在 AI 评测平台进入多项目、多模型常态化运行后，模型调用 Token 与人工评测工时会持续产生真实财务成本。随着项目级三模式管理与多模型差异化费率同时进入本期主线，本模块集中解决四类核心痛点：

1. **不同阶段项目缺少分级预算策略**：早期探索项目、常态研发项目与正式立项项目对成本统计和预算拦截的诉求不同，必须显式提供「不管控 / 仅统计成本 / 强制预算管控」三种项目级受控模式，消除“后台隐式建户管控”黑盒。
2. **多模型、分向 Token 定价失真**：不同厂商、不同模型以及输入（`INPUT`）与输出（`OUTPUT`）Token 之间单价差异可达数十倍，全平台单一费率无法准确核算真实评测成本，且缺少规范的厂商/模型元数据获取与缺价兜底闭环。
3. **财务记账链条分散、存在并发超支与重复扣费风险**：项目开户、预算额度、并发冻结预留、签名计量、实耗确认、取消释放回冲、只追加账本、耗尽停新与失败重投必须在同一套可验证的财务守恒公式下运行，杜绝负余额、双重扣费、静默清数或捏造 `¥0`。
4. **权限边界与 4.30 角色体系待统一**：需与全平台 4.30 精简角色体系对齐（独立只读审计员延至 V1.1），同时守住职责分离（项目降级审批与全局单价发布互不兼授）与三维度实时撤权底线。

### 1.2 在整个系统中的位置与跨模块关系（图 1）

P14-1 位于评测平台的**项目级财务核算、多维定价与预算门控层**，严格作用于具备明确项目归属（`project_id`）的项目级作用域（即 `AIEV-259` 定义的 ③ 已关联项目、④ 待关联独立项目、⑤ 企业评测中心选型项目，绝不改变 ① 个人探索 12 元与 ② 部门探索 38 元独立探索池）：

- **上游衔接资产库（P01）与项目设置域**：从 P01 已发布的模型资产只读同步规范的「厂商 + 模型标识」清单（`API-08b`），不在本模块重复建设资产维护表单；在「项目设置 → 预算与成本」与「平台管理 → 预算与用量」提供双入口同源配置，已归档项目（`ARCHIVED`）所有写入接口统一返回 `409` 只读拦截。
- **横向协同任务编排（P02 · `FE08⑤`）与受控设备资源池（P14-2 · `AIEV-163`）**：任务派发前，P02 先按项目模式调用本模块预检（`API-04`）与放行/冻结预留（`API-05`），再向 P14-2 申请独占物理设备租约（如座舱台架 `HIL-03`）；两个模块后端互不直接查表，且按「12-23 方案 B」**V1 阶段严守零设备计费**（设备计费事件 `EVT-01 = 0`、设备账单 `= 0`、设备费用事件 `EV13 = 0`）。
- **下游输出至评测报告（P08）与审计告警（P15-1 / P15-2）**：仅在实耗确认写入只追加账本的同一个事务里，经本地发件箱（Outbox）向 P08 推送封闭四字段费用确认事件 `EV13`（`usage.recorded`）；所有配置变更与 `403 / 409 / 422` 拒绝均落只追加审计记录；投递连续失败或缺价滞留超 24 小时自动向 P15-2 发出告警。

> **图 1｜P14-1 系统位置与跨模块总装配图**：高清可放大矢量 SVG 见同版离线 HTML PRD（`P14-1_Budget_Cost_PRD_V2.7-R3.html#fig-1`）。

### 1.3 核心设计简要介绍

本模块围绕**「三种项目级管控模式、一条资金守恒记账闭环、一套多维模型定价体系、一道权限与故障硬底线」**展开设计，既覆盖完整财务边界，又避免过度建设：

1. **三种项目级预算管理模式与双账户隔离**：平台不再用“后台有没有开户”暗中决定是否拦预算，而是让每个项目显式选择一种管理模式。**不管控模式（`UNMANAGED`）**面向早期探索项目，系统只如实记录模型和工时的原始用量，不查单价、不出账单、也不拦预算。**仅统计成本模式（`COST_TRACKING_ONLY`，新建项目默认）**面向常态研发迭代项目，系统会按多维单价算清每一笔成本并生成正式费用流水与报告事件，但启动任务时**不做资金冻结、不拦截启动、也不触发耗尽停派**；如果项目还没开立正式预算账户，系统会自动建一个专用的成本跟踪账户（`TRACKING_ACCOUNT`）用来挂账，团队还可以选填参考预算上限，达到预警线或超过 100% 时仅作两级提醒。**强制预算管控模式（`STRICT_BUDGET_CONTROL`）**面向有严格成本红线的正式立项项目，必须绑定有效的正式预算账户（`FORMAL_BUDGET`）且当前可用额大于 0，每次启动前先按预估上限冻结预留资金，余额不足或缺单价直接拦截；当真实消耗首次把可用额扣到 0 及以下时，系统单次发出停派事件暂停新任务，但绝不打断已经在运行的任务。
2. **唯一可用额公式与只追加财务记账闭环**：所有项目的资金账务都严格遵循一条核心守恒公式——**当前可用额（`A`）= 核定预算总额（`L`）− 已确认消耗（`C`）− 暂计消耗（`P`）− 冻结预留额（`R`）**，全链路精确到分（单笔计算使用 60 位高精度运算并以银行家舍入法 `ROUND_HALF_EVEN` 舍入一次）。一笔评测任务的资金按「启动前冻结预留 → 运行中上报签名用量 → 确认实耗先抵扣预留再扣可用额 → 正常结束或取消后核清释放多余预留」的顺序流转。为了防止重复扣费或事后改账，系统在数据库层建立了完整的防重与不可变护栏：命中缓存的调用记入零扣费排除清单，同一笔合法用量全生命周期只允许确认入账一次，所有历史账本和审计记录都执行“只追加、禁止删除或修改”的数据库硬锁；向下游推送费用事件通过本地发件箱（Outbox）随账本同事务落库，失败时按 5 级退避自动重试，耗尽后由授权管理员单次人工重投。
3. **多维模型单价体系与三级查价兜底（`DEC-P14-04`）**：不同厂商、不同模型，以及同一模型的输入（`INPUT`）与输出（`OUTPUT`）Token 之间单价差异很大。本期将单价表升级为按「计费项 + 厂商 + 模型标识 + 生效时间区间」独立维护，同一维度的生效时段在数据库层严禁重叠，但不同模型或输入/输出方向之间互不冲突；受控物理设备在 V1 阶段仍按既有方案 B 保持零计费。为兼顾内网安全与操作效率，平台不建设无审批自动抓取外网改价的爬虫，而是直接同步上游资产库（P01）已发布的模型清单，并支持只读参考价目 JSON 的预览导入，全部由独立单价管理员确认发布。系统计价时严格执行三级确定性查价：**第一级（L1）**精确匹配具体厂商与模型；未命中时进入**第二级（L2）**查找该厂商是否显式配置了通配兜底价（`model_code = '*'`），命中时会永久打标留痕以便事后补配精确价；仍无有效单价则进入**第三级（L3）缺价处置**——强控项目硬拦截启动，仅统计项目放行启动但把流水标为「待补价（`UNPRICED`）」，绝不捏造 `¥0`，滞留超 24 小时自动告警管理员补价并按原发生时间重算入账。
4. **权限分级、职责分离与故障保守拦截**：本模块完全对齐全平台 4.30 精简角色体系（使用项目成员、项目负责人、安全管理员、独立单价管理员、技术运维、只读访客 6 类角色，独立只读审计员延至 V1.1）。系统严格落实**职责分离（`D-02`）**：项目负责人可以把管控模式向上收紧，但无权自行放宽或降级；降级与失败重投只能由获该项目授权的安全管理员操作，且安全管理员与全局单价管理员互不兼授，独立单价管理员也无权查看业务项目账单。当预算服务出现异常（`503` 不可用）时，三种管理模式统一执行**故障保守拦截（fail-closed）**，暂停新配置与新任务启动，绝不静默放行导致无控扣费。

### 1.4 术语、公式代号与平台简称速查表（共 42 条）

> 下表覆盖本文档出现的全部公式字母、预算模式、计费状态、跨模块简称、事件编号与底层工程机制。在配套离线 HTML PRD 中支持按分类筛选与关键词秒查。

| 分类 | 术语 / 代号 | 中文全称 | 通俗解释 | 关键边界或示例 |
| --- | --- | --- | --- | --- |
| 财务公式 | `A (Available)` | 当前可用预算额 | 当前还能用来为新任务冻结预留或支付实际消耗的剩余预算余额。 | 按唯一可用额公式计算：A = L - C - P - R；仅强控模式正式账户有效。 |
| 财务公式 | `L (Limit / limit_amount)` | 核定预算总额 | 本项目当前预算周期内经立项批复的总预算上限（人民币，精确到分）。 | 正式预算账户要求 L > 0；仅统计成本跟踪账户恒为 L = 0。 |
| 财务公式 | `C (Confirmed / settled_amount)` | 已确认消耗 | 已经完成签名计量核实、按生效单价算清金额并正式写入只追加账本的累计花费。 | 每笔确认对应唯一正式凭证 LED-*，落账后不可删除或修改。 |
| 财务公式 | `P (Provisional / provisional_amount)` | 暂计消耗 | 已收到中间计量但尚未最终核实结清的临时估算花费，用来先占住对应预算避免误判余额。 | 待最终确认时，系统会先全额冲回 P，再按实际金额写入已确认消耗 C。 |
| 财务公式 | `R (Reserved / reserved_amount)` | 冻结预留额 | 在强制预算管控模式下，任务启动前按预估花费上限预先锁定的资金，用来防止多个任务并发启动时超支。 | 实耗确认时优先抵扣 R；任务正常结束或取消核清后，未用完的 R 会释放回可用额 A。 |
| 财务公式 | `A = L - C - P - R` | 唯一可用额守恒公式 | 全模块最核心的资金守恒规则：当前可用额 = 核定总额 − 已确认消耗 − 暂计消耗 − 冻结预留额。 | 例：总额 L=1000、已确认 C=180、暂计 P=0、预留 R=400，则当前可用额 A = 420 元。 |
| 财务公式 | `ROUND_HALF_EVEN` | 银行家舍入法（四舍六入五成双） | 财务精确到分（0.01 元）时采用的舍入规则：逢 5 看前一位，奇进偶舍。 | 先以 60 位高精度完成数量乘单价运算，最后统一舍入一次，减少批量计费的累计偏差。 |
| 模式与账户 | `UNMANAGED` | 不管控模式 | 三种项目级预算管理模式之一：仅记录原始模型/工时用量，不查询单价、不生成财务账单、不因预算拦截任务启动。 | 适用于早期探索类项目；流水与报告标「不管控·未计价」，严禁显示虚假 ¥0。 |
| 模式与账户 | `COST_TRACKING_ONLY` | 仅统计成本模式（新建项目默认） | 三种项目级预算管理模式之一：按多维单价计算费用并写账本、发报告事件，但零预留、不拦截任务启动、不触发耗尽停派。 | 可设可选参考预算上限，达预警线橙色提醒、超 100% 红色告警但不阻断；缺单价也不阻断。 |
| 模式与账户 | `STRICT_BUDGET_CONTROL` | 强制预算管控模式 | 三种项目级预算管理模式之一：要求绑定有效正式预算账户且 A > 0，启动前锁序冻结预留 R，缺价或余额不足直接拦截。 | 真实消耗首次使可用额 A 降至 0 及以下时，单次触发停派事件暂停新任务，不中断在途任务。 |
| 模式与账户 | `FORMAL_BUDGET` | 正式立项预算账户 | 具有核定预算总额（L > 0）和明确起止周期的正式预算户，可支持强制预算管控与余额冻结。 | 在接口返回中使 has_active_account = true；是项目升级到强制预算管控的必要前提。 |
| 模式与账户 | `TRACKING_ACCOUNT` | 成本跟踪账户 | 未开立正式预算户的项目切入「仅统计成本」模式时，系统自动创建的记账挂靠账户，仅用来承接费用流水。 | 数据库强约束 L = 0、R = 0、永不触发停派，且后续补开正式户时历史跟踪费用不冲减新正式额度。 |
| 定价与计量 | `DEC-P14-04` | 多维模型单价与元数据兜底决策 | 2026-12-29 纳入本期 P14-1 的核心范围升级：将模型 Token 定价从全平台单一费率升级为按厂商、模型与输入/输出方向分别定价。 | 配套包含 P01 模型元数据目录发现、参考价目 JSON 预览导入与 L1/L2/L3 三级查价兜底。 |
| 定价与计量 | `provider / model_code` | 模型厂商 / 具体模型标识 | 定位模型单价的两个核心维度：provider 为小写英文厂商名（如 openai、deepseek），model_code 为具体模型 ID（如 gpt-4o）。 | 当单价管理者显式把 model_code 配为 '*' 时，代表该厂商的 L2 通配兜底价。 |
| 定价与计量 | `charge_item` | 计费项 | 区分不同费用来源的计费条目：model.tokens.input（模型输入 Token）、model.tokens.output（模型输出 Token）、p07.seconds（人工评测工时）。 | 输入与输出 Token 拆开维护各自生效时间轴；受控设备在 V1 零计费，不进入计费项。 |
| 定价与计量 | `L1 / L2(*) / L3` | 三级确定性查价链 | 计算费用时的固定匹配顺序：先查 L1 精确模型价 → 未命中再查 L2 厂商通配 '*' 价 → 仍无有效单价则进入 L3 缺价处置。 | 对应命中标记 price_match_level：EXACT（L1）、PROVIDER_FALLBACK（L2）、NONE（L3）。 |
| 定价与计量 | `UNMANAGED_USAGE_ONLY` | 不管控原始用量态 | 项目处于不管控模式时上报的用量记录状态：只留存用量数据，永不计价、不生成账本凭证、不发费用事件。 | 与 UNPRICED 严格区分，界面与评测报告中均严禁渲染为 ¥0。 |
| 定价与计量 | `UNPRICED` | 缺价待补价态 | 项目需要统计成本但当时缺少对应生效单价时的流水状态：先留存用量并标「待补价」，绝不按 ¥0 结清。 | 滞留超过 24 小时自动告警独立单价管理员；补发单价后通过 API-11 按原发生时间一次补算入账。 |
| 定价与计量 | `PENDING_AUDIT` | 待核实工时态 | 人工评测工时（P07）上报时数量为空（quantity = null）的挂起状态：不按 0 元结清、不释放预留、不发报告事件。 | 等待经授权的审核补证明确真实工时后，再一次性转正入账。 |
| 定价与计量 | `LED-* / LEDGER_POSTED` | 财务账本凭证编号 / 已入账态 | 只追加财务账本（budget_ledger）中每笔正式确认扣费的唯一凭证号前缀（如 LED-2026-801）。 | 只追加不可删改，历史凭证即使在项目切换模式或修改单价后也永久保持原样。 |
| 模块与事件 | `P01 / P02 / P07 / P08 / P12` | 上下游协作模块编号 | P01=资产库与模型管理；P02=评测任务编排调度；P07=人工评测工时；P08=评测报告与统计；P12=智能助手。 | P14-1 从 P01 读模型清单，与 P02 协同任务门控，接收网关/P07/P12 签名计量，向 P08 推送确认费用。 |
| 模块与事件 | `P14-1 / P14-2` | 预算成本模块 / 受控设备资源池模块 | P14-1 是本模块（预算与成本管理）；P14-2（AIEV-163）管理需独占使用的物理设备与专用环境（如座舱硬件台架）。 | 两模块后端零同步互查；按「12-23 方案 B」，P14-2 在 V1 阶段完全不产生设备计费。 |
| 模块与事件 | `P15-1 / P15-2` | 审计合规模块 / 监控告警模块 | P15-1（AIEV-166）承接只追加安全审计与合规留痕；P15-2（AIEV-167）承接运行监控与失败告警通知。 | 所有预算配置修改、越权拒绝、连续投递失败与缺价超 24 小时均对接 P15-1 / P15-2。 |
| 模块与事件 | `FE08 / FE08⑤` | 评测任务详情页与第 5 步派发门控 | FE08 为任务详情与启动页面；FE08⑤ 指任务派发前把「预算与权限原因」和「物理设备租约原因」分栏展示的三步无环门控。 | 避免把预算不足和设备被占用混成一句报错，确保排障清晰且最多派发一次。 |
| 模块与事件 | `HIL-03 & LEASED_SELF / LEASED_OTHER` | 物理台架示例编号与设备租约状态 | HIL-03 为硬件在环座舱台架示例；LEASED_SELF 表示当前任务已拿到租约，LEASED_OTHER 表示正被其他项目占用。 | 跨项目查看时只显示 LEASED_OTHER 并隐藏占用方名称；另有 AVAILABLE（空闲）与 QUARANTINED（隔离）。 |
| 模块与事件 | `EV13 (EVT-02: usage.recorded)` | 费用入账确认事件 | 实耗确认写入财务账本后，在同一个数据库事务里通过发件箱推送给 P08 评测报告的封闭四字段事件。 | 包含唯一 UUID（usage_id）、来源键、数量与单位；不管控与待补价状态均不发送。 |
| 模块与事件 | `EVT-03a (budget.exhausted)` | 预算耗尽暂停新派发事件 | 仅在强制预算管控的正式账户可用额 A 首次从正数降至 0 及以下时发出一次，通知 P02 暂停派发新任务。 | 绝不中断已经在运行中的任务；不管控、仅统计成本模式及冻结恰满时均永不触发。 |
| 模块与事件 | `EVT-01` | 受控设备计费事件（V1 停用） | 原规划用于设备占用计费的下游事件；按「12-23 方案 B」裁决，V1 阶段彻底断开，全链路设备 EVT-01 恒为 0。 | 待 V2 阶段若启动设备计费（议题 D-03）时再行评估启用。 |
| 角色与机制 | `4.30 统一 6 角色 & CUT-P15-02` | 全平台精简角色体系 | 包含项目成员（EVALUATOR）、项目负责人（PROJECT_OWNER）、安全管理员（SECURITY_ADMIN）、独立单价管理员（PRICE_APPROVER）、技术运维（TECHNICAL）、只读访客（VIEWER）。 | 按裁决 CUT-P15-02，独立只读审计员角色延至 V1.1，4.30 通过安全管理员只读视图加数据库防删改锁保障审计。 |
| 角色与机制 | `D-02` | 降级审批与全局定价职责分离原则 | 安全管理员（负责项目预算降级与失败重投）与独立单价管理员（负责全局模型单价发布）互不兼授。 | 同时独立单价管理员不具备查看业务项目财务账单的权限，全局定价接口也不依赖项目列表接口。 |
| 角色与机制 | `AIEV-259 ③④⑤` | 项目级作用域边界 | 指具备明确项目归属（project_id）的三类项目：③ 已关联项目、④ 待关联独立项目、⑤ 企业评测中心选型项目。 | 本模块三模式仅覆盖 ③④⑤，绝不改变 ① 个人探索（12 元）与 ② 部门探索（38 元）独立探索池。 |
| 角色与机制 | `DEC-P14-05 / 06 / 07` | 三项前置产品规则裁决 | DEC-P14-05：新建项目默认「仅统计成本」；DEC-P14-06：仅统计模式下缺单价不拦启动；DEC-P14-07：放宽/降级管控仅安全管理员可执行。 | 均已由总产品负责人拍板定案，作为 V2.7 不可回退基线。 |
| 角色与机制 | `12-23 方案 B` | V1 零设备计费基线方案 | 2026-12-23 确立的架构裁决：V1 阶段仅对模型 Token 与人工评测工时计费，受控物理设备只管独占租约、不计费。 | 核心验证指标：设备 EVT-01 = 0、设备账单 = 0、设备 EV13 = 0。 |
| 角色与机制 | `CAS (expected_version / mode_version)` | 乐观锁并发版本校验 | 修改配置、单价或触发重投时必须携带当前读取到的版本号；若期间已被他人改过则拒绝覆盖并返回 409。 | 空值、负数或非整数版本号一律返回唯一 422 错误码，防止误写或并发脏覆盖。 |
| 角色与机制 | `Idempotency-Key` | 防重提交幂等键 | 调用方为每次写请求附带的唯一业务标识；当网络抖动重试或重复点击按钮时，服务端直接返回首次处理结果而不重复扣费或重复冻结。 | 所有资金与配置写入接口（POST/PATCH）均强制要求携带。 |
| 角色与机制 | `X-Project-Id` | 项目作用域请求头 | 用于声明本次接口调用归属哪一个具体项目的 HTTP 请求头（UUID），同时驱动数据库行级安全隔离（RLS）。 | 项目级接口强制携带；平台全局定价接口（API-08 / API-08b）不强制携带此头。 |
| 角色与机制 | `GiST 半开区间 [valid_from, valid_until)` | 单价生效时间防重叠约束 | 数据库利用区间排斥索引确保同一计费维度下任意两版单价的生效时段左闭右开且绝不重叠。 | 例如旧版 [12-01, 01-01) 与新版 [01-01, ∞) 在 1 月 1 日零点无缝衔接，保证任何时刻只命中唯一单价。 |
| 角色与机制 | `Outbox & 5 级退避 / EXHAUSTED` | 本地事务发件箱与分级重试机制 | 账本确认落库时把待发事件同事务写入本地发件箱表，后台按 5s → 30s → 120s → 600s → 1800s 依次重试投递。 | 第 3 次失败触发 delivery_alert 告警；5 次全失败落入 EXHAUSTED 队列，需安全管理员单次人工重投。 |
| 角色与机制 | `202 RECONCILING / REPRICING / REPLAY_QUEUED & UNKNOWN` | 异步作业中间态与查询失败保留态 | 取消核清、缺价补计、人工重投受理后先返回 HTTP 202 琥珀色处理中状态并轮询结果，而不是伪装成瞬间成功。 | 若外部查询失败或超时则保持 UNKNOWN 态，严禁提前把预留 R 置零或把缺价记录写成 ¥0。 |
| 角色与机制 | `fail-closed（故障保守拦截）` | 503 服务异常保守策略 | 当预算依赖服务不可用（HTTP 503）时，三种管理模式全部暂停新配置与新任务启动，并暂停后台轮询。 | 绝不允许静默降级为“不管控”继续产生无控模型费用；手动刷新报错且不推进上次同步时间。 |
| 角色与机制 | `P15-AC-PURGE-LOCK` | 账本与审计只追加防删改硬锁 | 在数据库权限层直接撤销业务运行账号对历史账本表和审计表的删除（DELETE/TRUNCATE）与修改（UPDATE）权限。 | 确保每一笔历史费用与审计记录只追加、不可事后擦除或篡改。 |
| 角色与机制 | `budget_confirm_once / meter_exclusion 等五重防重索引` | 底层账务防重扣与零扣费保护集合 | 一组数据库级唯一约束与记录表：budget_confirm_once 确保一笔用量全生命周期只确认一次；intent_key 防重复记账；meter_exclusion 记录命中缓存（cache_hit）或已包含项并保证零扣费；reconcile_intent 保证结束/取消只释放一次预留；finance_binding 绑定下游事件防止重复推送；crossing 确保耗尽停派只触发一次。 | 全部落在数据库事务与唯一索引层，即使并发或消息重放也不会产生重复扣款。 |

---

## 2. 用户场景与 4.30 统一角色权限矩阵

### 2.1 端到端核心业务场景（`SC-01`～`SC-07`）

| 场景 ID | 触发角色与前提 | 核心动作路径 | 成功标志 | 异常与兜底去向 |
|---|---|---|---|---|
| `SC-01` | 项目成员在不管控（`UNMANAGED`）探索项目 `PRJ-EXP` 启动评测 | 预检 `API-04` → 零预留启动 `API-05` → 上报 `openai/gpt-4o` 分向 Token → 申请座舱台架 `HIL-03` 单资源派发 | 预检/启动零预留且缺价不拦；流水与 P08 标「不管控·未计价」、零凭证、零 `EV13`、不显 `¥0`；`HIL-03` 跨项目隔离正常 | 撤派发权/归档仍强拦 `403 / 409`；`503` 全阻断 |
| `SC-02` | 项目成员在仅统计成本（`COST_TRACKING_ONLY`）项目 `PRJ-CAR` 跑测（参考上限 `¥8,000`、预警 `80%`） | 预检看到分向估价 → 零预留启动 → `openai/gpt-4o` 分向入账使累计达 `80.6%` → 再推高超 `100%` | 80% 橙色一级提醒、100% 二级告警均不拦截启动且停派事件 `EVT-03a = 0`；写 `LED-*` 凭证并发四字段 UUID `EV13` | 缺价按 `DEC-P14-06` 不拦启动，入账落 `UNPRICED`（禁显 `¥0`、超 24h 告警定价员） |
| `SC-03` | 项目负责人向上收紧模式（`PRJ-EXP` 切仅统计 / `PRJ-CAR` 升强控） | 在「项目设置 → 预算与成本」填参考上限 `5000`、预警 `75%` 切换；测未开户/耗尽升强控与并发版本校验（CAS） | 未开户切仅统计自动建跟踪户 `TRACKING_ACCOUNT` 并落盘 `5000/75%`；未开户升强控 `422 BUDGET_ACCOUNT_REQUIRED`；可用额 `A<=0` 升强控 `422 BUDGET_BALANCE_EXHAUSTED` | 归档 `409 PROJECT_ARCHIVED`；旧版本 `409 VERSION_CONFLICT`；非法版本 `422` |
| `SC-04` | 获本项目授权安全管理员（`SECURITY_ADMIN`）评估降级强控项目 `PRJ-ENT`（初始预留 `R=600`、暂计 `P=200`） | 负责人尝试降级 → 安全管理员带在途预留降级 → 核清 `R=0, P=0` 后填原因 `>=5` 字降级 | 负责人返 `403 MODE_DOWNGRADE_FORBIDDEN`；在途预留返 `409 ACTIVE_RESERVATIONS_EXIST`；核清填因降级成功且历史凭证 `LED-2026-888` 只读不变 | 原因不足 5 字 `422`；旧 `UNPRICED/PENDING_AUDIT` 仍按原发生时间收口 |
| `SC-05` | 跨模式 `FE08⑤` 物理单资源隔离、取消核清（700/820）与三维度实时撤权 | `PRJ-EXP` 占 `HIL-03` 后切 `PRJ-ENT`；撤财务读权改 `PRJ-CAR` 预警线；测撤派发权/取消后步骤 1 提示；测 `503` | `PRJ-ENT` 显 `LEASED_OTHER` 计数 0；撤财务读权保留原参考上限 `8000` 且非配置成员仍见模式名；步骤 1 阻断去掉“允许进入步骤 2” | 切角色 0ms 清空 Toast/弹窗/筛选；`503` 阻断全视图且不推进同步时间 |
| `SC-06` | 独立单价管理员（`PRICE_APPROVER`）在视图 4 配置多维单价并验证 L1/L2/L3 查价与补价 | 从 P01 目录选 `openai/gpt-4o` 发布输入/输出独立单价 → 配置 `deepseek/*` 厂级兜底 → 上报 `anthropic/claude-3-7-sonnet` 触发 L3 `UNPRICED` → 补价执行异步重算（`API-11`） | L1 精确命中、L2 标 `PROVIDER_FALLBACK`、L3 仅统计落 `UNPRICED`（强控阻断 `PRICE_MISSING`）；补价按原发生时间一次入账；同维度区间重叠 `409` | 异方向/异模型同日互不冲突；新版本不追溯历史已确认账本 |
| `SC-07` | 账务防重扣、缓存零扣费与 5 级退避失败重投闭环 | 送签名缓存命中（`cache_hit`）报文 → 同 `usage_id` 重放 → 触发 3 次发件箱投递失败生成告警 → 授权安全管理员单次重投 | 缓存写 `meter_exclusion` 零扣费；重放零重复扣款；重投经 `202 REPLAY_QUEUED → DONE` 且只追加绑定 | 他人查看回执返 `404` 零泄漏；终态禁重发；数据库层禁 `DELETE/UPDATE` |

### 2.2 4.30 统一角色权限矩阵（移除独立只读审计员，坚守 D-02 职责分离）

> **4.30 精简角色对齐声明（对齐 `CUT-P15-02`、`P14-2 V2.2-slim` 与 `P15 V1.2-slim`）**：
> 1. **独立只读审计员角色整体延至 V1.1**：4.30 全平台移除独立只读审计员，审计只读查阅与防篡改底线由安全管理员（`SECURITY_ADMIN`）只读视图 + 数据库层 `P15-AC-PURGE-LOCK`（撤销删除/修改权限）共同保障。
> 2. **严格执行 `D-02` 职责分离**：安全管理员（授权项目模式降级、审计查阅与授权重投）与独立单价管理员（`PRICE_APPROVER`，全局非设备多维单价发布与补价）**互不兼授**，且系统按显式项目授权严格隔离局部授权安全管理员的可见范围。
> 3. **精确 403 错误码语义（吸收 CR-R1 建议）**：非编辑角色尝试**升级模式**返回 `403 PERMISSION_DENIED`；无降级权限角色（如项目负责人 `PROJECT_OWNER`）尝试**降级模式**返回 `403 MODE_DOWNGRADE_FORBIDDEN`。

| 4.30 系统角色 | 可见范围（`INTERNAL`） | 查看模式与流水 | 向上收紧模式 | 向下放宽/降级 | 改预警/参考线 (`API-03`) | 多维单价台 (`API-08/08b`) | 启动与改范围 (`API-04/05`) | 失败重投 (`API-12`) |
|---|---|---|---|---|---|---|---|---|
| **项目成员**（`EVALUATOR`） | 仅所属项目（未加入零透出） | 允许（撤财务读权 `BUDGET_READ` 仍见模式名，金额全脱敏） | 禁止（`403 PERMISSION_DENIED`） | 禁止（`403 MODE_DOWNGRADE_FORBIDDEN`） | 禁止（`403`） | 禁止（`403`） | 需具备启动权与未撤派发权 | 禁止（`403`） |
| **项目负责人**（`PROJECT_OWNER`） | 仅所属项目 | 允许（同上） | **允许**（本项目；升强控需正式户且 `A>0`） | **禁止**（`DEC-P14-07`，`403 MODE_DOWNGRADE_FORBIDDEN`） | **允许**（本项目；撤财务读权禁传禁清参考上限） | 禁止（`403`） | **允许**（本项目） | 禁止（`403`） |
| **安全管理员**（`SECURITY_ADMIN` · 含全授权与局部授权两视角） | **仅显式授权项目**（未授权项目 `403/404` 零泄露） | 允许（含单项目审计历史与异常队列只读） | 允许（授权项目） | **唯一允许**（授权项目，强制填因 `>=5` 字且 `R=0,P=0`） | 允许（授权项目） | **禁止访问且发布 `403`**（严格遵守 D-02 互不兼授） | 禁止（`403`） | **允许**（须 `USER` 身份且持 `BUDGET_REPLAY`） |
| **独立单价管理员**（`PRICE_APPROVER` · D-02 独立岗） | 全局多维单价台与缺价告警队列（无业务项目账单越权） | 仅看单价与待补价元数据 | 禁止（`403 PERMISSION_DENIED`） | 禁止（`403 MODE_DOWNGRADE_FORBIDDEN`） | 禁止（`403`） | **唯一允许**（发布/导入预览/触发 `UNPRICED` 补计） | 禁止（`403`） | 禁止（`403`） |
| **技术运维**（`TECHNICAL` · 原 `OPS`） | 运维与设备视图，无项目预算写权 | 按授权只读状态 | 禁止（`403 PERMISSION_DENIED`） | 禁止（`403 MODE_DOWNGRADE_FORBIDDEN`） | 禁止（`403`） | 禁止（`403`） | 禁止（`403`） | 禁止（`403`） |
| **只读访客**（`VIEWER`） | 仅授权项目只读视图 | 仅只读（撤财务读权仍见模式名，金额脱敏） | 禁止（`403 PERMISSION_DENIED`） | 禁止（`403 MODE_DOWNGRADE_FORBIDDEN`） | 禁止（`403`） | 禁止（`403`） | 禁止（`403`） | 禁止（`403`） |

---

## 3. `DEC-P14-04` 多维定价体系、对象关系与多泳道流程

### 3.1 模型 Token 多维定价维度与元数据获取/兜底机制（本期正式纳入）

#### 1. 计费维度升级（对齐 `dispatch.global_price` 扩展）

| 计费项 | 现行基线（`0022_p14_finance.sql`） | V2.7-R3 升级维度（`DEC-P14-04`） | 单位与计价精度 | 区间互斥约束 |
|---|---|---|---|---|
| **模型输入 Token** | 统一 `model.tokens` | `charge_item='model.tokens.input'` + 厂商 `provider` + 模型 `model_code` + 生效区间 `[valid_from, valid_until)` | `token`（支持每千或每百万 Token；60 位精度银行家舍入到分） | 同 `(计费项, 厂商, 模型)` 维度 GiST 半开区间零重叠；不同模型或输入/输出方向互不冲突 |
| **模型输出 Token** | 统一 `model.tokens` | `charge_item='model.tokens.output'` + 厂商 `provider` + 模型 `model_code` + 生效区间 `[valid_from, valid_until)` | 同上（支持输出单价高于输入单价的真实厂商阶梯） | 同上 |
| **人工评测工时（P07）** | 统一 `p07.seconds` | 保持统一费率（`provider='platform'`, `model_code='p07-human'` 规范占位） | `second`（如按小时 `per_units=3600`） | 同维度 GiST 半开区间零重叠 |
| **独占设备（台架/沙箱）** | V1 零计费（12-23 方案 B） | **保持 V1 零计费**（留 V2 裁决 `D-03`） | — | V1 禁止启用 |

#### 2. `provider / model_code` 价格元数据获取链路（零外网无审批爬虫）

1. **上游权威元数据绑定（P01 → P02 → P14-1）**：
   - 评测运行引用的模型供应商与模型标识由 P01 已发布 `adapter / connector / scorer` 资产版本固化（规范化规则：`provider` 为小写 ASCII `[a-z0-9_-]{1,64}`，如 `openai`、`anthropic`、`deepseek`、`qwen`、`volcengine`、`internal-vllm`；`model_code` 为去首尾空白精确模型 ID `[A-Za-z0-9._:/-]{1,128}`，如 `gpt-4o`、`deepseek-v3`、`qwen-max`）。
   - 任务编译冻结 `cost_policy` 时，将本任务涉及的 `(provider, model_code)` 与预估输入/输出 Token 区间固化写入不可变 `cost_policy` 哈希快照；`API-04` 预检直接读取该快照，不信任前端临时传入的任意单价或模型名。
   - 运行期模型网关 / Worker 适配器向 P14-1 上报签名计量报文时，必须携带真实执行的 `provider`、`model_code` 并拆分为输入（`model.tokens.input`）与输出（`model.tokens.output`）两条独立计量（自然键扩展为 `(project_id, source_system, source_event_id, charge_item, provider, model_code)`，确保同一调用的输入与输出 Token 各自独立幂等且永不碰撞）。
2. **定价配置台元数据发现与治理导入（`API-08b`）**：
   - 独立单价管理员（`PRICE_APPROVER`）在视图 4 单价配置台通过只读下拉框自动拉取平台 P01 已发布资产中出现过的 `(provider, model_code)` 清单及其当前 L1/L2 覆盖状态（缺已发布资产时提供新标签跳转 P01 入口 + 刷新按钮，不在 P14 内复制 P01 写表单），同时允许预登记即将上线的新厂商/模型组合。
   - 支持**只读参考价目 JSON 导入预览**（上传或粘贴官方价目清单 JSON → 校验格式、区间与冲突预览 → 由独立单价管理员显式逐条/整批确认发布写审计），**严禁建设无审批自动抓取外部公网 API 实时改价的爬虫**（既违反内网安全隔离，又会导致评测成本无审计漂移）。

#### 3. 确定性三级查价与缺价兜底策略（`L1 → L2 → L3`）

| 查价层级 | 匹配条件（以发生时间 `occurred_at` 或预检时刻 `now` 落入 `[valid_from, valid_until)` 为准） | 命中标记与账务行为 | 约束与禁止事项 |
|---|---|---|---|
| **L1 精确匹配（最高优先级）** | `charge_item` + `provider` + 精确 `model_code` 唯一命中 | `price_match_level='EXACT'`；按该行单价计算并写入 `price_id + price_hash` 不可变引用 | 若同维度出现多条命中（数据库 GiST 兜底防护）报 `409 PRICE_CONFLICT` |
| **L2 厂商级通配兜底（可选显式配置）** | L1 未命中时，查询同 `charge_item` + 同 `provider` + `model_code='*'` | `price_match_level='PROVIDER_FALLBACK'`；正常计价入账并永久留痕兜底标记，供管理员事后补配精确价（不追溯改已入账） | **必须由独立单价管理员显式发布 `model_code='*'` 才会生效**；绝不跨厂商兜底（如用 `openai` 价套算 `anthropic`） |
| **L3 缺失处置（无 L1/L2 或报文缺厂商/模型元数据）** | 均未命中，或签名报文缺失规范元数据 | ① **强制预算管控**：预检/启动硬拦截（`PRICE_MISSING` 或 `PRICE_METADATA_MISSING`）；在途晚到计量落 `UNPRICED`、保留预留并告警；② **仅统计成本**（`DEC-P14-06`）：预检放行（`warning_code='PRICE_MISSING_NON_BLOCKING'`），计量落 `UNPRICED`（流水与 P08 标「待补价」，禁显 `¥0`），滞留 **> 24 小时** 自动告警独立单价管理员；③ **不管控**：不查价，落 `UNMANAGED_USAGE_ONLY` | **严禁静默按 `¥0` 结清**；补发有效单价后经 `API-11` 异步补计按原不可变 `occurred_at` 一次补计入账发 `EV13` |

### 3.2 对象关系与全链路多泳道流程图（图 2～图 5）

- **图 2｜对象关系、双账户隔离与多维单价数据模型图**：展示 `policy.project`、`dispatch.project_budget_policy`、`dispatch.global_price`（多维 GiST）、`dispatch.budget_account`（正式户 vs 跟踪户）、`dispatch.reservation`、`dispatch.budget_start`、`dispatch.meter_receipt`、`dispatch.usage_entry`、`dispatch.budget_ledger`、`dispatch.crossing`、`integration.outbox` 与 `integration.finance_binding` 的主外键与唯一索引（详见 HTML PRD `#fig-2`）。
- **图 3｜项目级三模式 6 条有向边状态迁移图**：完整覆盖 `E1`～`E6` 六条迁移边（详见 HTML PRD `#fig-3` 与 §3.3 迁移矩阵）。
- **图 4｜五泳道细粒度流程图（上篇：启动多维预检、锁序冻结与 `FE08⑤` 门控）**：逐跳呈现「用户与前端 / Access API / P14 策略与多维定价 / P02 编排与 P14-2 / PostgreSQL+审计」五泳道动作与回执（详见 HTML PRD `#fig-4`）。
- **图 5｜五泳道细粒度流程图（下篇：签名计量、三级查价、实耗确认、取消核清与 5 级退避重投）**：逐跳呈现「模型网关与 P07 / P14 计量与多维定价 / 只追加账本与核清 / Outbox 与 5 级退避 / P08+P02+管理员」五泳道闭环（详见 HTML PRD `#fig-5`）。

### 3.3 项目级模式状态迁移矩阵（6 条有向边）

> **全局守卫**：归档项目一律 `409 PROJECT_ARCHIVED`；非法 `expected_version`（空/负/非整数）返唯一 `422`；过期 `expected_version` 返 `409 VERSION_CONFLICT`（`API-03` 与 `API-10` 共享 `mode_version` 乐观锁）；`503` 全阻断；全部成功与拒绝均写只追加审计。

| 边号与起点 | 触发与目标 | 允许角色 | 守卫条件 | 写入与副作用 | 拒绝与重放 |
|---|---|---|---|---|---|
| `E1` 不管控（`UNMANAGED`） | 升级 → 仅统计成本（`COST_TRACKING_ONLY`） | 项目负责人 / 授权安全管理员 | 未归档；CAS 版本匹配；未撤权 | `mode_version+1`；透传落盘参考上限（有财务读权时）与预警线；无正式户则幂等建跟踪户；不追溯历史 | 非编辑角色 `403 PERMISSION_DENIED`；冲突 `409`；同幂等键返原回执 |
| `E2` 不管控（`UNMANAGED`） | 直升 → 强制预算管控（`STRICT_BUDGET_CONTROL`） | 同上 | 存在有效正式预算户（`L>0`、有效周期）且可用额 `A>0` 未停派；禁传非空参考上限（`422`） | `mode_version+1`；新启动立即启用强预留与停新；不追溯历史 | 无正式户 `422 BUDGET_ACCOUNT_REQUIRED`；耗尽 `422 BUDGET_BALANCE_EXHAUSTED` |
| `E3` 仅统计成本（`COST_TRACKING_ONLY`） | 升级 → 强制预算管控（`STRICT_BUDGET_CONTROL`） | 同上 | 同 `E2` | `mode_version+1`；保留历史凭证；升级前已启零预留在途按 §4.3 规则收口 | 同 `E2`；绝不误发增量 `EVT-03a` |
| `E4` 强制预算管控（`STRICT_BUDGET_CONTROL`） | 降级 → 仅统计成本（`COST_TRACKING_ONLY`） | **仅获本项目授权安全管理员**（`DEC-P14-07`） | 必填原因（去空白 `>=5` 字）；**预留 `R == 0` 且暂计 `P == 0`** | `mode_version+1`；保留正式户与历史 `LED-*` 永久只读；透传参考上限/预警线；高风险审计 | 负责人等无降级权 `403 MODE_DOWNGRADE_FORBIDDEN`；`R>0/P>0` 返 `409 ACTIVE_RESERVATIONS_EXIST`；短因 `422` |
| `E5` 强制预算管控（`STRICT_BUDGET_CONTROL`） | 直降 → 不管控（`UNMANAGED`） | 同 `E4` | 同 `E4` | `mode_version+1`；历史 `LED-*` 永久只读；历史 `UNPRICED / PENDING_AUDIT` 仍按原 `occurred_at` 收口；新用量不计价 | 同 `E4` |
| `E6` 仅统计成本（`COST_TRACKING_ONLY`） | 降级 → 不管控（`UNMANAGED`） | 同 `E4` | 必填原因 `>=5` 字 | 同 `E5`（旧 `UNPRICED / PENDING_AUDIT` 仍收口） | 同 `E4` |

---

## 4. 完整预算管理与财务记账规则（核心规格）

### 4.1 预算账户、初始额度与项目策略配置规则（`F109-V27-01`）

1. **预算核心恒等式（全生命周期不可突破）**：
   - **当前可用预算额（`A`）= 核定预算总额（`L`）− 已确认消耗（`C`）− 暂计消耗（`P`）− 冻结预留额（`R`）**（即 `A = L - C - P - R`；各代号详释见 §1.4 术语表）。
   - **直观示例**：若某项目本周期核定总额 `L = ¥1,000`，已确认消耗 `C = ¥180`，暂计消耗 `P = ¥0`，在途冻结预留 `R = ¥400`，则当前可用预算额 `A = 1000 - 180 - 0 - 400 = ¥420`。
   - 币种统一为 `CNY`，库表存储 `DECIMAL(14,2)`；单笔计价采用 60 位高精度中间计算并执行一次银行家舍入法（`ROUND_HALF_EVEN`）精确到分（超 `10^12` 返 `409 AMOUNT_RANGE`）。
2. **双账户语义隔离（正式预算户 `FORMAL_BUDGET` vs 成本跟踪户 `TRACKING_ACCOUNT`）**：
   - **正式开户（`FORMAL_BUDGET`）**：以 `(project_id, account_key, cycle_start)` 幂等开立（要求 `cycle_start < cycle_end`、核定总额 `L > 0`），同键异额度/异周期/异来源返 `409 OPENING_CONFLICT`。仅有效周期内 `L > 0` 的正式户使 `has_active_account = true`。
   - **成本跟踪户（`TRACKING_ACCOUNT`）**：未开正式户的项目切入「仅统计成本」模式时同事务幂等创建（每项目部分唯一索引至多 1 条），数据库约束强锁 `L = 0、R = 0、stopped = false`，数据库触发器禁止向其写入冻结/释放/调额分录、预留记录或耗尽记录（永不发 `EVT-03a`），且 `has_active_account` 恒为 `false`。
   - **后续补开正式户口径**：项目先挂成本跟踪户产生历史凭证，后补开正式预算户时，历史跟踪户凭证永久留存于项目历史流水，**绝不冲减新开正式户的可用额 `A`**（新正式户起步已确认消耗为 0、可用额 `A = L`）。
3. **额度调整与 V1 边界**：V1 不提供预算增额与 OA/飞书审批流（`API-06/07/09`、`EVT-03b` 留空）；数据库层保留 `ADJUST_LIMIT` 审批人 `!=` 申请人的防自批 `CHECK` 约束为后续版本预留。
4. **项目设置页配置约束（吸收 CR-R1 全部契约规范）**：
   - `API-03`（同模式保存）与 `API-10`（跨模式切换）共享 `project_budget_policy.row_version`（即 `mode_version`）CAS 乐观锁；
   - 参考预算上限（`reference_budget_limit`）**仅允许在「仅统计成本」模式传入**；在「不管控」或「强制预算管控」传入非空值时服务端显式返回 `422`；
   - 无财务读权（`BUDGET_READ`）主体保存预警线时，前端禁用参考上限且提交载荷**绝不携带 `reference_budget_limit`**，服务端按未传 100% 保留库中原值；同时非配置项目成员/访客在撤财务读权时仍可查看 `budget_control_mode` 模式名（金额全返回 `null` 脱敏）。

### 4.2 启动前预检、原子冻结预留与 `FE08⑤` 三步无环门控（`F109-V27-02`）

| 环节 | 不管控（`UNMANAGED`） | 仅统计成本（`COST_TRACKING_ONLY`） | 强制预算管控（`STRICT_BUDGET_CONTROL`） |
|---|---|---|---|
| **`API-04` 只读预检** | `allowed=true, reservation_required=false`，不查价，提示「不管控·仅记用量不计价不拦截」 | `allowed=true, reservation_required=false`；按 P01 绑定 `(provider, model_code)` 分向估价 `[min, max]`；缺价返 `PRICE_MISSING_NON_BLOCKING`（禁误显「金额已隐藏」）；达预警线返 `REFERENCE_WARNING_REACHED`（橙色一级）、超 100% 返 `REFERENCE_THRESHOLD_EXHAUSTED` / `EXCEEDED`（二级告警），均不阻断 | 按 P01 绑定 `(provider, model_code)` 分向估价；缺价 `PRICE_MISSING`、缺元数据 `PRICE_METADATA_MISSING`、周期外 `BUDGET_PERIOD`、耗尽/停派 `BUDGET_BLOCKED`、可用额不足 `BUDGET_INSUFFICIENT` 一律硬阻断并禁用启动按钮 |
| **前端启动按钮文案** | 「确认启动（不管控 · 零预留）」 | 「确认启动（仅统计成本 · 零预留）」 | 「冻结预留并启动」 |
| **`API-05` 正式启动与冻结** | 校验权限/未取消/未归档/非 503 后放行，`R=0, reservation_id=null`，写 `budget_start` 快照 | 校验权限/未取消/未归档/非 503 后放行，`R=0, reservation_id=null`，写 `budget_start`（绑定当时模式与正式/跟踪账户） | 按固定锁序 `幂等键 → 账户 ID 升序 → 流程` 校验 `A >= max` 原子冻结预留 `R` 并写 `reservation(remaining=max)` + `budget_ledger(RESERVE)`；同键连点或缩减范围后重放旧键恒返首次冻结回执；并发双请求仅一笔成功；多运行按 `(project_id, run_id)` 隔离；`eval_api` 受 `reserve_only` 策略约束不可伪造确认/释放 |
| **`FE08⑤` 三步门控** | ① 权限/未取消/非 503 强制查 → ② 物理单资源 `HIL-03` 租约（跨项目显 `LEASED_OTHER`）→ ③ 终检最多派一次 | ① 权限/未取消/非 503 + 参考预警提示 → ② 单资源 `HIL-03` 租约 → ③ 终检最多派一次 | ① 预算（含停派态 `PAUSED_BUDGET`）+ 权限/未取消/非 503（撤派发权/取消即时、重试与刷新均显真实阻断原因，绝不显示「允许进入步骤 2」）→ ② 单资源 `HIL-03` 租约 → ③ 终检最多派一次 |

### 4.3 计量采集、实耗确认、取消核清（700/820）与耗尽停新规则（`F109-V27-03`）

1. **签名计量采集与零扣费排除（`meter_input` / `meter_exclusion`）**：
   - 仅接受经签名验证的内部计量源（模型网关 `model` 与人工工时 `p07`）；智能助手（P12）计量必须保留原签名身份不得二次造单；签名标记缓存命中（`cache_hit=true`）或已包含项（`included=true`）写入 `dispatch.meter_exclusion` 闭环零扣费。
   - 计量状态机覆盖五态：`UNMANAGED_USAGE_ONLY`（不管控，零凭证）、`PENDING_AUDIT`（工时为空，不按 0 结清、不释预留、不发 `EV13`）、`UNPRICED`（缺有效单价，不按 0 结清、>24h 告警）、`PROVISIONAL`（暂计入 `P`）、`CONFIRMED`（确认入 `C`，写唯一凭证 `LED-*` 发 `EV13`）。
2. **实耗确认扣账公式（先核销预留、溢出扣可用额）**：
   - 确认金额 `cost = round_half_even(quantity * unit_price / per_units, 0.01)`；
   - 若关联暂计消耗 `p_prev`，先全额冲回 `delta_provisional = -p_prev`；
   - 若关联预留且剩余未用预留 `remaining > 0`，先核销预留 `used_res = min(remaining, cost)`，记 `delta_reserved = -used_res`，`reservation.remaining -= used_res`；
   - 确认记账 `delta_confirmed = +cost`，账户同步更新 `C += cost、P += delta_provisional、R += delta_reserved`（超出预留部分自然扣减可用额 `A`）；
   - 同事务追加不可变账本分录 `dispatch.budget_ledger(kind='CONFIRM', price_id, price_hash)` + `integration.finance_binding` + 本地发件箱 `integration.outbox(usage.recorded 四字段 UUID EV13)`。
3. **取消核清与正常结束双路径精确数值（`AC-V2-13`）**：
   - **取消路径（总额 `L=1000`、初始预留 `R=600`）**：暂计 `200`（`R=400, P=200, A=400`）→ 转确认 `180`（`P=0, C=180, R=400, A=420`）→ 触发取消进入 `202 RECONCILING` 中间态，存在估计 `100` 未决（`hold=100`）→ 仅释放 `300`（`R=100, C=180, A=720`）→ 晚到实际 `120` 确认扣尽 `R=100` 并实记超出 `20` → **终态：已确认 `C=300`、预留 `R=0`、可用额 `A=700`**。
   - **正常结束路径（总额 `L=1000`、初始预留 `R=600`）**：确认 `180`（`C=180, R=420`）→ 正常结束无未决 → 经释放幂等记录 `reconcile_intent` 一次性释放 `420` → **终态：已确认 `C=180`、预留 `R=0`、可用额 `A=820`**；重复结束幂等零释放。
   - **异常保护**：核清查询失败或超期保留 `UNKNOWN` 态，**严禁伴随释放预留或将 `R` 置零**。
4. **耗尽单次停新（`dispatch.crossing` → `EVT-03a`）**：
   - 冻结恰满（`A=0`）不发；超预留但可用额 `A > 0` 不发；非强控与跟踪户永不发；
   - 仅强控模式下正式预算户的真实消耗（含升级强控前挂同正式户的零预留在途晚到入账）使可用额 `A` 由 `> 0` **首次**跨至 `<= 0` 时，同事务写入跨零记录 `dispatch.crossing`（`UNIQUE(project_id, account_id, account_version)` 与 `UNIQUE(project_id, usage_id)`）置 `stopped=true`，经校验后单次发出 `EVT-03a: budget.exhausted` 通知 P02 暂停新派发，在途运行绝不中断。

### 4.4 幂等防重扣、只追加不可变账本与 5 级退避重投规则（`F109-V27-03`）

1. **五重防重扣唯一索引（数据库层硬底线）**：
   - 确认防重：`dispatch.budget_ledger` 上 `budget_confirm_once(project_id, usage_id) WHERE kind='CONFIRM'` + `UNIQUE(project_id, account_id, intent_key)`；
   - 计量防重：`dispatch.meter_receipt` / `dispatch.usage_entry` 上 `UNIQUE(project_id, source_system, source_event_id, charge_item, provider, model_code)`；
   - 启动冻结防重：`dispatch.budget_start` 上 `UNIQUE(project_id, principal, task_id, client_request_id)` + `UNIQUE(project_id, run_id)`；
   - 事件绑定防重：`integration.finance_binding` 上 `finance_first_intent(project_id, event_type, aggregate_type, aggregate_id, aggregate_version) WHERE intent_id=event_id`；
   - 释放防重：`dispatch.reconcile_intent` 上 `UNIQUE(project_id, run_id, reservation_id)`。
2. **异值冲突与只追加不可变（`P15-AC-PURGE-LOCK`）**：
   - 收到已确认计量同源同值重放直接幂等返回原凭证；收到异值立即返回 `409 USAGE_CONFLICT` 入异常核查队列，绝不覆写原凭证与 P08；
   - 全部运行时数据库角色撤销对历史账本表、用量表、审计表的删除和修改权限（`REVOKE DELETE, TRUNCATE, UPDATE`），杜绝任何物理删除或原地篡改；后续财务冲正（`reverses_id`）留待 V2 以追加红字分录实现。
3. **发件箱 5 级退避与授权单次人工重投（`delivery_checkpoint` + `verify_finance()`）**：
   - 投递 `EV13` 失败按 `5s → 30s → 120s → 600s → 1800s` 自动退避重试；第 3 次失败写入 `dispatch.delivery_alert` 向 P15-2 发告警；耗尽后置 `owner='EXHAUSTED'`；
   - 仅获本项目授权的 `USER` 身份安全管理员（`SECURITY_ADMIN`）且持有 `BUDGET_REPLAY` 权限者可调用 `API-12` 发起单次人工重投（`202 REPLAY_QUEUED`），数据库函数 `integration.verify_finance()` 强核原绑定与授权有效期，重投成功置 `DONE` 后禁止再次重发；无权者查询他人重投回执一律返 `404` 零泄漏。

### 4.5 存量无损迁移与历史未完结收口规则

- **M1（全量历史已开户 → 强控）**：凡在 `dispatch.budget_account` 中存在任意历史记录的项目（含正常、耗尽停派与周期到期态），既有户标为正式预算户 `FORMAL_BUDGET`，回填 `STRICT_BUDGET_CONTROL`，保持停派态不变且不补发 `EVT-03a`。
- **M2（从未开户存量项目 → 不管控）**：仅从未建过预算户的存量项目回填 `UNMANAGED`。
- **M3（新建项目默认 → 仅统计成本）**：按 `DEC-P14-05` 默认初始化为 `COST_TRACKING_ONLY` 并幂等建成本跟踪户 `TRACKING_ACCOUNT`。
- **历史单价表兼容迁移**：既有 `model.tokens` 记录保留历史只读查询（供历史账本外键完整回查），V2.7 启用后新增模型单价统一使用 `model.tokens.input` / `model.tokens.output` + `provider` + `model_code`。
- **B1 受限 `eval_api` 兼容（吸收 CR-R1 阻塞-1）**：默认五角色与 `op022` 路径在未启用预算策略的项目/环境中须先经 `governed(ctx)` 守卫，严禁在零权限配置下无条件查 `dispatch.project_budget_policy` 引发 `503`。

---

## 5. 公开接口契约增量与纯 JSON 样例（FastAPI + Pydantic 2 + OpenAPI 3.1）

所有接口均属公开业务接口（`PUBLIC_HTTP`），Pydantic 2 封闭模型均设为 `extra="forbid"`，OpenAPI 说明须与本规格 100% 同步（通过 `sync_contracts.py --check` 无漂移校验）。按作用域严格区分请求头契约（闭环 `D-02` 与 `CR-R1 阻塞-2`）：

- **项目级接口**（`API-01`、`API-01b`、`API-02`、`API-03`、`API-04`、`API-05`、`API-10`、`API-11`、`API-12`）：**强制携带项目作用域请求头 `X-Project-Id`（UUID）**，写接口同时强制携带防重幂等键 `Idempotency-Key`。
- **平台全局定价接口**（`API-08` `GET/POST /api/v2/budgets/prices`、`API-08b` `GET /api/v2/budgets/price-models`）：属于平台全局作用域，**不强制携带业务项目头 `X-Project-Id`**（基于全局 `PRICE_APPROVER` 角色鉴权，`POST /api/v2/budgets/prices` 保留强制 `Idempotency-Key`）。
- **前端解耦硬约束（闭环 `CR-R1 阻塞-2`）**：视图 4 单价配置台与发布按钮**绝不得强依赖 `GET /api/v2/budgets/projects` 返回 `200`**；即使独立单价管理员访问项目列表返回 `403`，仍可免项目头正常读取 P01 模型目录、预览导入参考价目并发布全局多维单价。

### 5.1 核心接口增量一览

| 接口 ID | Method & Path | 作用域与请求头 | V2.7-R3 契约要点与错误码 |
|---|---|---|---|
| `API-01` / `API-01b` | `GET /api/v2/budgets/projects` & `.../projects/{id}/policy` | 项目级（强带 `X-Project-Id`） | 返回三模式、`mode_version`、`project_status`、`has_active_account`(仅正式户)、账户类型、`amounts_redacted` 及当前项目专属审计历史；独立单价管理员返 `403`；撤财务读权仍返模式名、金额全 `null` |
| `API-03` | `PATCH /api/v2/budgets/projects/{id}/settings` | 项目级（`X-Project-Id` + `Idempotency-Key`） | 同模式改预警线与参考上限（仅「仅统计成本」允许非空，强控/不管控传非空返 `422`；无财务读权禁传且保留原值）；与 `API-10` 共享 `expected_version` 乐观锁（非法 `422`、过期 `409`） |
| `API-10` | `PATCH /api/v2/budgets/projects/{id}/mode` | 项目级（`X-Project-Id` + `Idempotency-Key`） | 跨模式切换，原子透传参考线/预警线；非编辑升模式 `403 PERMISSION_DENIED`；无降级权 `403 MODE_DOWNGRADE_FORBIDDEN`；未开户 `422 BUDGET_ACCOUNT_REQUIRED`；耗尽 `422 BUDGET_BALANCE_EXHAUSTED`；在途预留 `409 ACTIVE_RESERVATIONS_EXIST`；归档 `409 PROJECT_ARCHIVED` |
| `API-04` / `API-05` | `POST /api/v2/budgets/preflight` & `.../reservations` | 项目级（强带 `X-Project-Id`；写带 `Idempotency-Key`） | 模式感知 + 多维分向估价（厂商 + 模型 + 输入/输出）；非强控 `reservation_id=null, R=0`；强控固定锁序冻结；`503` 全模式故障保守拦截 |
| `API-08` / `API-08b` | `GET/POST /api/v2/budgets/prices` & `GET .../price-models` | **平台全局（不强制 `X-Project-Id`；写带 `Idempotency-Key`）** | 仅独立单价管理员可写，不依赖 `/budgets/projects` 200；发布多维单价（参考价目导入复用同校验、503 阻断与审计）；`API-08b` 返回 P01 已发布模型覆盖状态与脱敏缺价元数据清单 |
| `API-11` / `API-12` | `POST .../usage/{usage_id}/reprice` & `POST/GET .../deliveries/{id}/replay` | 项目级（`X-Project-Id` + `Idempotency-Key`） | `API-11` 经确认弹窗校验版本先返 `202 REPRICING` 中间态再按原发生时间重算（`UNKNOWN` 保留原状不写 `¥0`）；`API-12` 仅授权安全管理员单次重投耗尽投递并返回 `202 REPLAY_QUEUED`，无权列表隐藏且直查回执返 `404` |

### 5.2 `DEC-P14-04` 与记账契约纯 JSON 样例

**样例 1｜`API-08` 发布多维模型输出 Token 单价（`openai / gpt-4o / OUTPUT`）**

```json
{
  "charge_item": "model.tokens.output",
  "provider": "openai",
  "model_code": "gpt-4o",
  "unit_price": "72.000000000000",
  "per_units": 1000000,
  "valid_from": "2027-01-01T00:00:00Z",
  "valid_until": "2099-12-31T23:59:59Z",
  "expected_version": 1
}
```

**样例 2｜签名模型网关分向计量输入（输入与输出独立上报，保留原签名身份）**

```json
{
  "project_id": "0194b8c0-0000-7000-8000-000000000002",
  "account_id": "0194b8c0-0000-7000-8000-000000000102",
  "run_id": "0194b8c0-0000-7000-8000-000000001091",
  "source_system": "model",
  "source_event_id": "LLM-GW:RUN-109-01:ATT-1:CALL-42",
  "charge_item": "model.tokens.output",
  "provider": "openai",
  "model_code": "gpt-4o",
  "unit": "token",
  "occurred_at": "2026-12-29T11:10:00Z",
  "quantity": 25000,
  "state": "CONFIRMED",
  "cache_hit": false,
  "included": false
}
```

**样例 3｜`EVT-02: usage.recorded`（现行四字段封闭 UUID `EV13`，`additionalProperties: false`）**

```json
{
  "usage_id": "0194b8c0-7a10-7000-8000-000000000042",
  "source_event_key": "LLM-GW:RUN-109-01:ATT-1:CALL-42:output",
  "quantity": "25000",
  "unit": "token"
}
```

---

## 6. 高保真交互设计与 6 项前端防呆约束

配套高保真可交互原型 `P14-1_Budget_Cost_Prototype_V2.7-R3.html` 覆盖四业务主视图（`/budgets` 总览、`/projects/{id}/settings/budget` 三模式配置、`FE08` 多维预检与 `FE08⑤` 门控、`视图 4` `DEC-P14-04` 多维单价工作台与异常/重投队列），并将全部演练与故障注入控件收入底部折叠 `<details>` 评审演练台；顶部提供 PRD ↔ 原型双向直达链接及 URL hash 同步，强制落实 6 项前端防呆：

1. **异步中间态与外部事实解耦**：取消核清、缺价补计与失败重投 `202` 受理后先显琥珀色中间态（`RECONCILING` / `REPRICING` / `REPLAY_QUEUED`）；查询失败/超期保留 `UNKNOWN` 态且**绝不清零预留 `R` 或写 `¥0`**；已确证对象禁重复提交。
2. **角色切换首帧清零瞬态 UI（`clearTransientUi()`）**：切身份 0ms 清空全部 Toast、关闭并清空弹窗 DOM、重置筛选框与游标、按新角色裁剪导航/KPI/可见项目；无权深链自动重定向回 `#v1` 弹 `403`。
3. **跨任务与跨批次显式强绑定**：单项目审计历史严格按 `project_id` 过滤；任务门控按 `(project_id, run_id)` 独立计数；缺价补计与重投强核双侧非空编号。
4. **同页多入口同源鉴权**：列表过滤与「查看回执」入口复用同源权限校验，无权统一隐藏列表项且直查返 `404` 零泄漏；终态禁用重发。
5. **全弹窗共用严格版本校验（`validateExpectedVersion()`）**：模式切换、预警保存、单价发布、参考价目导入、补价、人工重投全部 6 个写入口共用校验——空串/负值 `-99`/非整数返唯一 `422`，过期版本返 `409`，不合法输入零写入。
6. **轮询、503 故障与终态三态诚实**：活动异步作业启用本地定时器轮询并在终态自动停止；`503` 暂停轮询（非终态）且手动刷新报错并**绝不推进上次成功同步时间**。

---

## 7. 安全、异常错误码与性能合规

| 错误码与 HTTP 状态 | 触发条件 | 业务处理与恢复 |
|---|---|---|
| `403 PERMISSION_DENIED` | 非编辑角色升级模式、无单价权调用 `API-08`、无重投权调用 `API-12` | 零写入，写只追加拒绝审计（区分降级 `403`） |
| `403 MODE_DOWNGRADE_FORBIDDEN` | 非获本项目授权安全管理员（含项目负责人）尝试降级 | 零写入，写拒绝审计 |
| `404 NOT_FOUND` | 跨项目越权查询或他人查询重投回执 | 隐藏对象存在性，零泄漏 ID/金额/凭证 |
| `409 PROJECT_ARCHIVED` / `VERSION_CONFLICT` / `ACTIVE_RESERVATIONS_EXIST` / `PRICE_CONFLICT` / `USAGE_CONFLICT` / `OPENING_CONFLICT` | 归档只读 / 乐观锁版本过期 / 在途 `R>0,P>0` 降级 / 同维度区间重叠 / 确认后异值 / 开户异基 | 零覆写、保留草稿、写拒绝审计；无财务读权时 `409` 消息隐藏金额 |
| `422 BUDGET_ACCOUNT_REQUIRED` / `BUDGET_BALANCE_EXHAUSTED` / `CHANGE_REASON_REQUIRED` / `INVALID_EXPECTED_VERSION` / `PRICE_MISSING` / `PRICE_METADATA_MISSING` | 未开正式户 / 余额耗尽 / 降级原因 `<5` 字 / 空或负版本 / 强控缺价或强控传非空参考上限 / 缺厂商或模型元数据 | 精准字段聚焦修正，零创建作业或回执 |
| `503 BUDGET_SERVICE_UNAVAILABLE` | 预算依赖不可用 | 全三模式 fail-closed 拦截，暂停轮询且手动刷新不推进同步时间，**严禁静默降级为不管控继续付费** |

---

## 8. 验收标准与全量追溯（26 条独立可检 `AC-V2-01`～`AC-V2-26`）

完整操作映射（19 条 `P14-ACT-01`～`19`）与完整验收追溯（26 条 `AC-V2-01`～`26`）由唯一 CSV 真源自动同步生成，详见附录 A 与附录 B，及离线 HTML PRD 可筛选交互表。

---

## 9. 范围边界、取舍与分期台账、双基线影响与版本声明

### 9.1 《取舍与分期台账》（「考虑周全且不过度设计」必要性校验）

| 审视项 | 如果没有会怎么样？ | 本期裁定（V2.7-R3） | 保留或分期理由 |
|---|---|---|---|
| **`provider + model_code + INPUT/OUTPUT` 分向定价** | 强/弱模型与输入/输出 10x–30x 价差全部失真，评测成本账本失去决策价值 | **本期坚定纳入（`DEC-P14-04`）** | 属于核心财务准确性底线，且可复用于既有 `global_price` 与结算骨架 |
| **L2 厂商通配 `*` 可选兜底 + L3 `UNPRICED` 待补价** | 新接入微调/快照模型未及时配价时，强控会误拦或仅统计会静默记 `¥0` | **本期保留（显式治理）** | L2 必须由独立单价管理员显式配置并打标 `PROVIDER_FALLBACK`；L3 杜绝静默 `¥0` |
| **外网实时价格自动爬虫同步器** | 仅减少低频手工改价动作，但破坏内网隔离、引入无审批漂移与供应商页面脆弱依赖 | **明确不做（以 P01 目录发现 + 只读参考价目 JSON 预览导入替代）** | 替代成本极低且满足金融级变更可审计底线 |
| **独立只读审计员角色** | 4.30 已有安全管理员只读审计视图 + 数据库层 `P15-AC-PURGE-LOCK` 防删改 | **对齐 4.30 整体延至 V1.1（`CUT-P15-02`）** | 与 `P14-2 V2.2-slim` / `P15 V1.2-slim` 全平台统一角色口径 |
| **预算增额与 OA/飞书审批流（`API-06/07/09`）** | 初期可通过线下立项批复 + 新周期开户替代 | **保持 V1 留空，延至后续版本** | 避免引入外部审批回调复杂度，数据库保留防自批约束 |
| **受控设备计费与 `EVT-01`（`D-03`）** | 12-23 方案 B 已明确 V1 资源池仅记本地时段，不影响设备互斥隔离 | **保持转 V2（V1 零设备计费）** | 保证 P14-1 与 P14-2 后端零同步互查 |
| **财务红字冲正（`reverses_id`）与跨部门分摊** | V1 可通过 `PENDING_AUDIT` 审核前确认与只追加账本控制 | **延至 V2** | 避免首期引入复杂跨期红字重算链 |

### 9.2 范围边界与 `AIEV-259` 替代声明

- **严格作用域边界**：本项目级 `budget_control_mode` 仅适用于 `AIEV-259` ③ 已关联项目、④ 待关联独立项目、⑤ 企业评测中心选型项目；**绝不改变** ① 个人探索（12 元）与 ② 部门未立项探索（38 元）独立探索池。
- **替代清单**：获终审批准后，在项目级作用域（③④⑤）继续替代 `AIEV-259` 的 `P-DEC-02`、`SW-05`、`SW-07`、`EX-17`，并同步补充 `DEC-P14-04` 多维单价缺价规则。

### 9.3 上位基线与工程交接影响（本轮不改代码、不解除 `AIEV-350` 阻塞）

- **相对 `V2.7-R2` 变更范围声明**：`V2.7-R3` 为**纯文档可读性增强修订**（新增 §1.4 42 条分类可检索术语速查表、重写 §1.3 核心设计介绍为自然通顺的简明表述、正文与原型金额栏补充代号中文全称），**零业务规则变更、零接口契约变更、零验收条目漂移**。
- **主 PRD（只读）与整体 UI/UX 仓**：飞书主 PRD 保持只读；本轮仅产出离线修订交付包，交由 Product Manager 增量复核后按双基线同步门禁更新 `ai-evaluation-uiux` 预览分支 PR。
- **工程交接（`AIEV-350`）**：保持 `AIEV-350` 为 `blocked`，应用仓 PR #118 与部署仓 PR #49 仅留存参考、不推 QA/integration；待人类负责人终审批准后，再交 Architect 升级 `TD-V2.0`。

### 9.4 版本声明与同版交付物清单

- **版本**：`V2.7-R3`（2026-12-29，在 `V2.7-R2` 基础上按总产品负责人审阅意见增补术语表与核心设计流畅度，保留 `V2.5-R4` / `V2.6-R2` / `V2.7-R1` / `V2.7-R2` 全部历史原件不覆盖）。
- **同版交付物**：
  1. `P14-1_Budget_Cost_PRD_V2.7-R3.html`（离线图文可检索全量 PRD，含 §1.4 可筛选 42 条术语表、5 张可放大矢量 SVG 与 CSV 同步交互表）
  2. `P14-1_Budget_Cost_Prototype_V2.7-R3.html`（离线高保真交互原型，同步 V2.7-R3 双向链接与金额代号中文标注）
  3. `P14-1_Budget_Cost_PRD_V2.7-R3.md`（本可编辑 Markdown 真源稿）
  4. `P14-1_Budget_Cost_UIUX_Spec_V2.7-R3.md`（配套交互规格与无头 Chrome 走查记录）
  5. `csv/P14-1_V2.7-R3_operations.csv`（19 项操作映射唯一真源）
  6. `csv/P14-1_V2.7-R3_acceptance.csv`（26 条验收追溯唯一真源）

---

## 附录 A：操作映射表（19 项 · 由 `P14-1_V2.7-R3_operations.csv` 自动同步）

| 动作ID | 页面或后台入口 | 操作ID或事件 | HTTP方法 | 路径或契约来源 | 生效批次 | 调用身份与守卫 | 输入输出与版本 | 错误与恢复 | 验收ID |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P14-ACT-01 | 视图1 /budgets | API-01 (budgetProjects) | GET | /api/v2/budgets/projects (项目级 · 强制头 X-Project-Id) | B2/V2.7扩展 | 当前登录主体+项目成员；SECURITY_ADMIN 仅读显式授权项目；独立 PRICE_APPROVER 按 D-02 无业务项目权限返 403；撤 BUDGET_READ 仍返模式名但金额返 null | 出: budget_control_mode, mode_version, project_status, has_active_account(仅 FORMAL_BUDGET), account_kind, active_reservation_count, reference_budget_limit, warning_percent, amounts_redacted, L/C/P/R/A | 撤成员即时清空缓存返回空态；503 阻断 | AC-V2-01;AC-V2-10;AC-V2-16;AC-V2-26 |
| P14-ACT-02 | 视图1 费用流水 | API-02 (budgetLedger) | GET | /api/v2/budgets/projects/{id}/ledger (项目级 · 强制头 X-Project-Id) | B1/B2/V2.7扩展 | 项目成员/负责人/获本项目授权 SECURITY_ADMIN/VIEWER（独立 PRICE_APPROVER 无业务账单权限；撤 BUDGET_READ 遮蔽金额） | 出: 非设备流水+mode+state(UNMANAGED_USAGE_ONLY/UNPRICED/PENDING_AUDIT/PROVISIONAL/CONFIRMED)+provider+model_code+token_direction+price_match_level+ledger_entry_id+UUID usage_id | 无权返回 403/404 并隐藏存在性 | AC-V2-04;AC-V2-10;AC-V2-17;AC-V2-23 |
| P14-ACT-03 | 视图2 项目设置预警/参考线 | API-03 (budgetSettings) | PATCH | /api/v2/budgets/projects/{id}/settings (项目级 · 强制头 X-Project-Id + Idempotency-Key) | B2/V2.7扩展 | 绑定 PROJECT_OWNER 或获本项目授权 SECURITY_ADMIN（禁 EVALUATOR/PRICE_APPROVER/TECHNICAL/VIEWER）；归档 409 | 入: expected_version(与 API-10 共享 mode_version), warning_percent(1..100), reference_budget_limit(仅 COST_TRACKING_ONLY 可选；无 BUDGET_READ 严禁回传) | 缺/负/非整数版本 422；版本冲突 409；归档 409；无权 403（全写拒绝审计） | AC-V2-11;AC-V2-15;AC-V2-18;AC-V2-19;AC-V2-21;AC-V2-26 |
| P14-ACT-04 | 视图3 任务预检 FE08 | API-04 (budgetEstimate) | POST | /api/v2/budgets/preflight (项目级 · 强制头 X-Project-Id) | B2/V2.7扩展 | 项目启动权主体（EVALUATOR/PROJECT_OWNER；禁 TECHNICAL/VIEWER/PRICE_APPROVER 改范围） | 入: 冻结 cost_policy(含 P01 绑定 provider+model_code+估算 input/output tokens 与 p07 工时)；出: allowed, budget_control_mode, reservation_required, [min,max], price_match_level, warning_code | STRICT 缺价 PRICE_MISSING 或缺元数据 PRICE_METADATA_MISSING；503 全模式 fail-closed | AC-V2-02;AC-V2-17;AC-V2-18;AC-V2-23;AC-V2-24 |
| P14-ACT-05 | 视图3 启动冻结/放行与取消核清 | API-05 (budgetStart) | POST | /api/v2/budgets/reservations (项目级 · 强制头 X-Project-Id + Idempotency-Key) | B2/V2.7扩展 | 项目启动权+未撤派发权+未取消+未归档+非 503（三模式均强制校验） | 入: client_request_id, task_id, manifest_id；出: run_id, budget_control_mode, account_id(FORMAL/TRACKING), reservation_id(非强控 null), frozen_amount(非强控 null), price_refs | 余额不足 BUDGET_INSUFFICIENT 保草稿；归档 409；503 阻断禁静默降级 | AC-V2-02;AC-V2-03;AC-V2-13;AC-V2-17;AC-V2-18;AC-V2-25 |
| P14-ACT-06 | 视图4 多维单价版本配置台 | API-08 (budgetPrices / budgetPublish) | GET/POST | /api/v2/budgets/prices (平台全局作用域 · 不强制 X-Project-Id；写强制 Idempotency-Key) | B1/V2.7-R2升级 | 仅独立全局 PRICE_APPROVER（遵 D-02 与 SECURITY_ADMIN 互不兼授，无需业务项目权限，不依赖 /budgets/projects 200）；503 禁发布 | 入: charge_item(model.tokens.input/model.tokens.output/p07.seconds), provider(小写ASCII), model_code(精确模型ID或*兜底), unit_price, per_units, [valid_from,valid_until), expected_version（参考价目导入复用同校验与审计） | 无权 403；版本非法 422；版本过期或区间重叠 409 PRICE_CONFLICT；503 阻断（含参考价目导入） | AC-V2-05;AC-V2-06;AC-V2-10;AC-V2-23;AC-V2-24;AC-V2-26 |
| P14-ACT-07 | 后台计量消费(非设备多维入账) | model/p07.usage.reported | EVENT | 签名计量 Outbox → P14 Settlement Inbox | B1/B2/V2.7升级 | 受控内部源+验签（V1 严禁消费设备 EVT-01；P12 保留原签名身份不二次造单） | 入: usage_id(UUID), source_event_id, charge_item(input/output/p07), provider, model_code, quantity, unit, occurred_at, state, cache_hit, included | L1→L2→L3 查价无匹配落 UNPRICED 禁显 ¥0 且超 24h 告警 PRICE_APPROVER；已确认异值 409 USAGE_CONFLICT | AC-V2-04;AC-V2-05;AC-V2-14;AC-V2-17;AC-V2-18;AC-V2-23;AC-V2-24;AC-V2-25 |
| P14-ACT-08 | 后台出站 P08(非设备 EV13) | EVT-02 usage.recorded (EV13) | EVENT | events.schema.json:1491-1575 (封闭四字段 UUID) | B1/B2/V2.7扩展 | 仅 COST_TRACKING_ONLY(TRACKING/FORMAL) 与 STRICT_BUDGET_CONTROL 确认写 budget_ledger(CONFIRM) 后同事务写 Outbox + finance_binding | 四字段封闭载荷: usage_id(UUID), source_event_key, quantity(str), unit（凭证/单价/provider 经 usage_id 投影回查） | 5 级指数退避(5/30/120/600/1800s)；第 3 次失败写 delivery_alert 告警 | AC-V2-04;AC-V2-15;AC-V2-17;AC-V2-18;AC-V2-25 |
| P14-ACT-09 | 后台耗尽停新 | EVT-03a budget.exhausted | EVENT | events.schema.json:1591 (现行复用) | B2/V2.7约束 | 仅 STRICT_BUDGET_CONTROL 下 FORMAL_BUDGET 真实消耗使 A 由 >0 首次跨至 <=0 时单次写入 dispatch.crossing 并触发 | 必填: usage_id, account_id, work_id(可空)；经 dispatch.checked_stop() 校验 | 存量耗尽迁移保持原 stopped 不补发增量 EVT-03a | AC-V2-07;AC-V2-18;AC-V2-19;AC-V2-25 |
| P14-ACT-10 | FE08⑤ 联合派发门控 | P02 三步门控聚合 | INTERNAL | P02(AIEV-5) 调用 P14-1 + P14-2(AIEV-163) | B2/V2.7扩展 | 步骤1 查权限/未取消/非503(三模式必查)+强控预算→步骤2 取物理台架 HIL-03 单资源租约(三模式必查)→步骤3 终检最多派一次 | 按 (project_id,run_id,attempt_id,pause_version) 幂等；各项目计数独立；他项占机显 LEASED_OTHER 隐占用方 | 503 阻断确认；无权/归档 403/409 | AC-V2-09;AC-V2-17;AC-V2-18;AC-V2-22 |
| P14-ACT-11 | V1 留空(增额审批) | API-06/07/09 & EVT-03b | N/A | V1 留空至后续版本（DB 保留 ADJUST_LIMIT 审批人≠申请人防自批 CHECK） | V2/后续 | V1 不开放任何预算增额或 OA/飞书审批入口 | 留空占位 | V1 无入口不触发 | AC-V2-08 |
| P14-ACT-12 | V2 预留(设备计费) | EVT-01 resource.usage.reported | EVENT | 方案 B 转 V2（V1 禁用） | V2 | V1 禁用：资源池不投递、P14-1 不消费，设备 EVT-01/账单/EV13 恒为 0 | 留待 V2 裁决 D-03 | V1 不触发 | AC-V2-12 |
| P14-ACT-13 | 视图2 项目设置→预算与成本(查询) | API-01b (budgetPolicy) | GET | /api/v2/budgets/projects/{id}/policy (项目级 · 强制头 X-Project-Id) | V2.7 | 项目成员/负责人/获本项目授权 SECURITY_ADMIN/VIEWER（仅 AIEV-259 ③④⑤ 项目级；独立 PRICE_APPROVER 返 403） | 出: budget_control_mode, mode_version, project_status, has_active_account(仅 FORMAL), account_kind, active_reservation_count, reference_budget_limit, warning_percent + 仅当前项目审计历史 | 未授权项目 403/404 隐藏存在性；503 阻断 | AC-V2-16;AC-V2-21;AC-V2-26 |
| P14-ACT-14 | 视图2 项目设置→预算与成本(向上收紧) | API-10 (budgetMode · 升级) | PATCH | /api/v2/budgets/projects/{id}/mode (项目级 · 强制头 X-Project-Id + Idempotency-Key) | V2.7 | 本项目 PROJECT_OWNER 或获本项目授权 SECURITY_ADMIN（非编辑角色返 403 PERMISSION_DENIED）；归档 409；503 阻断 | 入: budget_control_mode, expected_version(共享 CAS), change_reason(选填), 透传 reference_budget_limit(仅 COST_TRACKING_ONLY 且有 BUDGET_READ) & warning_percent | 无正式户 422 BUDGET_ACCOUNT_REQUIRED；A<=0 返 422 BUDGET_BALANCE_EXHAUSTED；归档/版本冲突 409；非法版本 422 | AC-V2-19;AC-V2-21;AC-V2-26 |
| P14-ACT-15 | 视图2 项目设置→预算与成本(向下放宽/降级) | API-10 (budgetMode · 降级) | PATCH | /api/v2/budgets/projects/{id}/mode (项目级 · 强制头 X-Project-Id + Idempotency-Key) | V2.7 | 仅获本项目授权 SECURITY_ADMIN（S3 为 BUDGET_APPROVER，遵 D-02 与 PRICE_APPROVER 互不兼授；PROJECT_OWNER 返 403 MODE_DOWNGRADE_FORBIDDEN）；归档 409；503 阻断 | 入: budget_control_mode, expected_version(共享 CAS), change_reason(去空白>=5字必填), 透传参考线/预警线；强校验 R=0 且 P=0 | 在途预留 409 ACTIVE_RESERVATIONS_EXIST(无 BUDGET_READ 隐金额)；缺因 422；越权 403；归档/并发 409 | AC-V2-20;AC-V2-21;AC-V2-26 |
| P14-ACT-16 | 后台初始化迁移(三模式+多维单价+双账户) | MIGRATION-V27 (0028) | SQL | 应用仓 Alembic 0028 + 部署仓 grants/check/verify/assembly (INIT-01~08) | V2.7 | 严格遵循 INIT-01~08 空库首装+幂等重跑+上版升级+RLS 正反双路径；严禁修改已发 0022_p14_finance.sql | 新建 project_budget_policy；扩 budget_account.account_kind；扩 budget_start 兼容 NULL reservation；扩 global_price(provider,model_code,direction) 维与排除索引；全量已开户回填 STRICT | 升级失败可安全回滚不破坏既有 0022 账本与停派状态 | AC-V2-22;AC-V2-23;AC-V2-25 |
| P14-ACT-17 | 视图4 模型价格元数据目录与缺价待补清单 | API-08b (budgetPriceModels) | GET | /api/v2/budgets/price-models (平台全局作用域 · 不强制 X-Project-Id；只读目录) | V2.7-R2升级 | 独立全局 PRICE_APPROVER（不依赖业务项目权限与 /budgets/projects 200）及受控内部预检/计量查询；不开放外网直连爬虫 | 出: 已登记 P01 adapter/connector/scorer 绑定的规范 (provider, model_code) 列表 + 现行 L1/L2 覆盖状态 + 脱敏 UNPRICED 元数据清单；支持只读参考价目 JSON 导入预览后人工审发 | 503 阻断刷新且不推进同步时间 | AC-V2-23;AC-V2-24;AC-V2-26 |
| P14-ACT-18 | 视图4 缺价补计与待核转正 | API-11 (budgetReprice / Backfill) | POST | /api/v2/budgets/usage/{usage_id}/reprice (项目级 · 强制头 X-Project-Id + Idempotency-Key；全局 UNPRICED 补计可由单价台按项脱敏引用触发) | V2.7-R2加固 | UNPRICED 补计可由单价发布后自动触发或 PRICE_APPROVER / 获项目授权 SECURITY_ADMIN 经确认弹窗触发；PENDING_AUDIT 仅授权项目角色触发 | 入: usage_id(UUID), expected_version(共享 validateExpectedVersion 校验)；出: 202 ACK(REPRICING 琥珀中间态)→轮询终态(CONFIRMED+LED-*+EV13 或 UNKNOWN 保留原状) | 非法版本 422；过期版本 409；仍缺单价 422 PRICE_MISSING；异值冲突 409 USAGE_CONFLICT；503 阻断；无权 404/403 | AC-V2-05;AC-V2-14;AC-V2-24;AC-V2-25;AC-V2-26 |
| P14-ACT-19 | 视图4 失败投递人工重投与回执查询 | API-12 (budgetReplay & Receipt) | POST/GET | /api/v2/budgets/deliveries/{checkpoint_id}/replay & /receipt (项目级 · 强制头 X-Project-Id + Idempotency-Key) | B2/V2.7-R2加固 | 仅获本项目授权 USER 身份 SECURITY_ADMIN 且持 BUDGET_REPLAY（经 verify_finance() 核验）；列表与回执查询同源鉴权，PRICE_APPROVER 等无权者列表隐藏且直查 404 | 入: expected_version, replay_reason；出: 202 ACK(REPLAY_QUEUED) + 新绑定 event_id(intent_id 指向首笔)；终态 DONE 后禁重发 | 非法版本 422；过期版本 409；无权列表隐藏且直查回执 404 零泄漏；503 暂停轮询不推进同步时间 | AC-V2-14;AC-V2-15;AC-V2-25;AC-V2-26 |

## 附录 B：验收追溯矩阵（26 条 · 由 `P14-1_V2.7-R3_acceptance.csv` 自动同步）

| 验收ID | 来源版本与条款 | 场景ID | 页面ID或后台观察点 | 接口或事件 | 操作步骤 | 预期界面与状态 | 写入与禁止副作用 | 优先级 | 批次 | 执行状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AC-V2-01 | V2.5-R4 AC-V2-01 / TC-P14-09 | SC-04 | 视图1 /budgets | API-01/开户回调 | 核对开户幂等(account_key+cycle_start)、异基冲突409与 A=L-C-P-R(分) | 严格满足 A=L-C-P-R(精确到分，ROUND_HALF_EVEN) | 重复开户不建第二账户；异基返回 409 OPENING_CONFLICT | P0 | B2(继承) | 原型已验/真实后端待回归 |
| AC-V2-02 | V2.5-R4 AC-V2-02 | SC-04 | 视图3 FE08 预检 | API-04/05 | 测缺价与耗尽硬阻断、同键连点及缩减范围旧键重放 | 缺价/耗尽禁用启动；同键恒回首次冻结回执 | 设备未定价不阻断；禁覆写旧回执；多运行隔离 | P0 | B2(继承) | 原型已验/真实后端待回归 |
| AC-V2-03 | V2.5-R4 AC-V2-03 | SC-04 | 后台 reservations | API-05 | 并发发起两笔冻结请求 | 固定锁序仅 1 笔成功，另一笔 BUDGET_INSUFFICIENT 保留草稿 | A 绝不为负，草稿不丢失 | P0 | B2(继承) | 未验证(待开发实机) |
| AC-V2-04 | V2.5-R4 AC-V2-04(方案B) | SC-02 | 视图1流水+P08 | 非设备多维计量→EVT-02 EV13 | 入账→重投幂等→查四字段 UUID EV13→查设备计数 | 1 计量=1 凭证=1 次 P08 更新；设备 EVT-01/账单/EV13=0 | 严禁发设备 EV13；EV13 严守四字段封闭载荷 | P0 | B1/B2(继承+扩展) | 原型已验/真实后端未验证 |
| AC-V2-05 | V2.5-R4 AC-V2-05 | SC-02 | 视图4异常队列+单价台 | API-08/11 | 入账缺价落 UNPRICED→补发单价→经 API-11 确认弹窗(202 REPRICING)按 occurred_at 补计 | 缺价落 UNPRICED 禁显 ¥0 且超 24h 告警 PRICE_APPROVER；补价经 202→CONFIRMED 一次入账，UNKNOWN 不改原状 | 不重定价历史已入账记录；不合法版本 422 零建作业 | P0 | B1/B2(继承+扩展) | 原型已验/后端未验证 |
| AC-V2-06 | V2.5-R4 AC-V2-06 + D-02 + P1-4 | SC-05 | 视图4单价配置台 | API-08 / API-08b(全局免项目头) | 核验 PRICE_APPROVER 在 /budgets/projects 403 下仍可免 X-Project-Id 发布多维单价、未来价标待生效、刷新保持、同维度重叠 409 与参考价目导入 503/版本守卫 | 仅 PRICE_APPROVER 可见可发；未来单价标待生效、在用标当前生效；同维度重叠 409 拒发；503 阻断发布与参考价目导入 | 不追溯历史账本；不同模型/方向互不冲突；单价台不依赖 /budgets/projects 200 | P0 | B1(继承+扩展) | 原型已验/后端未验证 |
| AC-V2-07 | V2.5-R4 AC-V2-07 | SC-04 | 后台 crossing + EVT-03a | EVT-03a budget.exhausted | 依次验冻结恰满/超预留 A>0/真实消耗首次跨 A<=0 | 仅强控 FORMAL_BUDGET 真实消耗首次跨 <=0 单次写 crossing 发 EVT-03a；在途不中断 | 非强控与 TRACKING_ACCOUNT 永不发 EVT-03a | P0 | B2(继承) | 原型已验/联调未验证 |
| AC-V2-08 | V2.5-R4 AC-V2-08(V1留空) | N/A | 全站无入口 | V1 留空 | 核查全站无预算增额/OA 审批流按钮 | 全站无增额入口；DB 保留 ADJUST_LIMIT 防自批约束 | 零增额副作用 | 留空 | V2/后续 | 已核对 V1 留空 |
| AC-V2-09 | V2.5-R4 AC-V2-09(方案B单资源) | SC-05 | 视图3 FE08⑤ | 三步门控+物理 HIL-03 租约 | PRJ-EXP 获租派发后切 PRJ-ENT 核隔离；测撤派发权/取消后步骤 1 阻断提示 | 撤派发权/取消即时及重试/刷新均显真实阻断原因(无允许进入步骤2)；跨项目显 LEASED_OTHER 计数 0 | 回池不自动派发；跨项目零串状态；P14 与 P14-2 零互查 | P0 | B2(继承+扩展) | 原型已验/三模块联调未验证 |
| AC-V2-10 | V2.5-R4 AC-V2-10 + D-02 + 4.30 | SC-05 | 全部4视图+日志 | 全接口鉴权 | 跨项目隔离+D-02 独立单价员零业务账单暴露+无权深链 #v4/#pricing 收口+切身份 0ms 清瞬态 UI+刷新持久化 | PRICE_APPROVER 视图 1/2/3 无业务项目与金额，视图 4 隐藏他人重投/待核条目；无权访问 #v4/#pricing 收口至 #v1；切身份 0ms 清空 Toast/弹窗/筛选 | 切身份 0ms 清空瞬态 UI；零跨项目及他人作业泄露 | P0 | B1/B2(继承+升级) | 原型已验/后端未验证 |
| AC-V2-11 | V2.5-R4 AC-V2-11 | SC-02 | 视图2项目设置预警线 | API-03(共享CAS) | 修改强控预警线与仅统计参考上限/预警线(含空/负/过期版本与强控填参考线) | 合法保存版本+1；空/-99 返唯一 422；过期返 409；强控传参考上限返 422 | 改预警线不改 L 不解停派；无财务读权不清空参考上限 | P1 | B2(继承+扩展) | 原型已验/后端未验证 |
| AC-V2-12 | V2.5-R4 AC-V2-12(方案B转V2) | SC-05 | 零设备计费核验条 | EVT-01(V2) | 核验三种模式下设备计费计数 | 设备 EVT-01/账单/EV13 恒为 0 | 严禁 V1 自动追扣历史本地时段 | V2留存 | V2 | V1 零副作用已验/V2 留存 |
| AC-V2-13 | V2.5-R4 AC-V2-13 | SC-05 | 视图3取消核清夹具 | API-05 + reconcile_intent | 走取消路径(202 RECONCILING 中间态→确认 180 留 100 释 300→晚到 120)与正常路径(确 180 释 420)及 UNKNOWN 异常 | 取消终态确 300/预 0/可 700；正常终态确 180/预 0/可 820；UNKNOWN 绝不误释预留 | 重复结束不二次释放；202 必先琥珀中间态 | P0 | B2(继承+加固) | 原型已验/后端未验证 |
| AC-V2-14 | V2.5-R4 AC-V2-14 | SC-02 | 视图4异常队列 | 非设备 Outbox + API-11/12 | 送同源异值；补证转正；3 次投递失败触发告警后授权单次人工重投；非授权角色列表核查与越权探针直查 | 异值 409 拒覆写；失败告警后授权重投经 202→DONE 且原凭证/P08 不重计；无权者列表隐藏他人作业且直查回执 404 零泄漏 | 无权列表不露他人作业号且直查返 404；终态禁重发 | P0 | B1/B2(继承+加固) | 原型已验/联调未验证 |
| AC-V2-15 | V2.5-R4 AC-V2-15 | SC-05 | 全部视图+审计历史 | 审计+EV13 | 核查全部成功与 403/409/422 拒绝审计、只追加不可删、5 张 SVG 零溢框零重叠与 6 视口零溢出 | 全量写/拒写入审计；5 张 SVG getBBox 零越框/零跨框重叠；6 视口 0px 溢出；SVG 放大 Esc 回焦 | 禁静默写入无审计；P15-AC-PURGE-LOCK 禁删改 | P1 | B1/B2(继承) | Playwright 已验/联调未验证 |
| AC-V2-16 | V2.6-R2 AC-V2-16 | SC-01~05 | 视图1 /budgets & 视图2 项目设置 | API-01/API-01b | 双入口查看并互跳；核验局部授权安全管理员隔离、PRICE_APPROVER 业务隔离与视图 2 单项目审计历史过滤 | 双入口模式与版本一致；局部安全管理员仅见 PRJ-CAR；PRICE_APPROVER 视图 1/2/3 无业务数据；视图 2 审计历史仅显当前项目 | 零跨项目泄露；不覆盖 AIEV-259 ①② 探索池 | P0 | V2.7 | Playwright 已验/后端未验证 |
| AC-V2-17 | V2.6-R2 AC-V2-17 | SC-01 | 视图1/2/3 PRJ-EXP TASK-301 | API-04/05+计量上报 | 预检→启动(CTA 显示确认启动零预留)→上报分向 Token 用量→占 HIL-03 后切 PRJ-ENT | 预检/启动零预留且缺价不拦；流水与 P08 标不管控·未计价(禁显 ¥0)；PRJ-ENT 显 LEASED_OTHER 计数 0 | 零计费凭证、零 EV13、零 EVT-03a、跨项目零串状态 | P0 | V2.7 | Playwright 已验/后端未验证 |
| AC-V2-18 | V2.6-R2 AC-V2-18 | SC-02 | 视图1/2/3 PRJ-CAR TASK-109 | API-04/05+Outbox+EV13 | ①分向入账至 80.6%；②推高超 100%；③缺价落 UNPRICED(文案禁误显金额已隐藏)；④PRJ-EXP 切仅统计建 TRACKING_ACCOUNT | ①橙色一级预警；②二级超线告警均放行；③缺价落 UNPRICED 禁显 ¥0 超 24h 告警；④TRACKING_ACCOUNT 落账发 EV13 且 has_active_account=false | R 恒 0；非强控 EVT-03a 恒 0；设备费恒 0 | P0 | V2.7 | Playwright 已验/后端未验证 |
| AC-V2-19 | V2.6-R2 AC-V2-19 | SC-03 | 视图2 项目设置模式弹窗 | API-03/API-10 | ①PRJ-EXP 填 5000/75% 切仅统计；②未开户升强控；③A<=0 升强控；④归档改配置；⑤API-03/10 带旧版本并发 | ①落盘 5000/75%；②422 BUDGET_ACCOUNT_REQUIRED；③422 BUDGET_BALANCE_EXHAUSTED；④409 PROJECT_ARCHIVED；⑤409 VERSION_CONFLICT | 新正式户不被历史 TRACKING 冲减；零预留在途按 §4.3 收口；全写审计 | P0 | V2.7 | Playwright 已验/后端未验证 |
| AC-V2-20 | V2.6-R2 AC-V2-20 | SC-04 | 视图2 项目设置模式弹窗与历史表 | API-10 | ①非降级角色降级；②SECURITY_ADMIN R=600 降级；③核清填 2 字原因；④填 >=5 字降级；⑤验旧 UNPRICED 收口 | ①403 MODE_DOWNGRADE_FORBIDDEN；②409 ACTIVE_RESERVATIONS_EXIST；③422；④降级成功 LED-2026-888 不变；⑤旧 UNPRICED 按原 occurred_at 收口 | 绝不清零活跃预留；历史凭证零改动；全写拒绝审计 | P0 | V2.7 | Playwright 已验/后端未验证 |
| AC-V2-21 | V2.6-R2 AC-V2-21 | SC-05 | 全部4视图+弹窗+日志 | 全接口鉴权 | 保存预警线→刷新页面→核验 refLimit 原值与全站脱敏；测非配置成员撤财务读权仍见模式名 | PRJ-CAR.refLimit 恒保持 8000(零抹除)；非配置成员撤财务读权仍见模式名且金额脱敏；撤成员清项目；撤派发拦启动 | 无金额泄露、无静默清数、无越权写入 | P0 | V2.7 | Playwright 已验/后端未验证 |
| AC-V2-22 | V2.6-R2 AC-V2-22 | SC-05 | PRD HTML+原型4视图+迁移脚本 | MIGRATION-V27 + UI 六态 | 核 6 视口 0px 溢出、5 张 SVG BBox 零越界与放大 Esc 回焦、26 条 AC 逐条可搜、503 全写阻断(含参考价目导入/API-11)且手动刷新不改同步时间、存量迁移与 op022 B1 兼容 | 全视口 0px 溢出；5 张 SVG BBox 全部通过；26 条 AC 零漏命中；503 禁全写入口且不推进同步时间；存量全量已开户回填强控 | 严禁 503 静默降级或绕过导入；迁移须过 INIT-01~08 双路径与 op022 受限探针实测 | P1 | V2.7 | Playwright 全过/后端 INIT-08 待实测 |
| AC-V2-23 | V2.7 新增 · DEC-P14-04 多维分价与元数据发现 | SC-06 | 视图4 多维单价台 + API-08/08b | API-08 / API-08b(平台全局免 X-Project-Id) | ①免 X-Project-Id 从 P01 目录或参考价目导入(验版本/503/审计)发布 INPUT 与 OUTPUT 独立单价；②同 (provider,model,direction) 区间重叠 409；③不同 direction 或不同 model 同日发布；④算单笔 100k input + 20k output 费用 | ①发布与导入成功且动态区分当前/待生效；②同维度重叠 409 PRICE_CONFLICT；③异方向/异模型互不冲突；④分向按 60 位精度 ROUND_HALF_EVEN 精确入账 | 禁未审批外网自动改价；不强带 X-Project-Id；p07.seconds 保持统一费率；设备 V1 零计费 | P0 | V2.7新增 | 原型已验/后端未验证 |
| AC-V2-24 | V2.7 新增 · 多维三级查价兜底与异步补价收口 | SC-06 | 视图4 查价模拟器与异常队列 | API-04 / Settlement / API-11 | ①测 L1 精确命中；②测 L2 显式配置 provider 通配命中并标 PROVIDER_FALLBACK；③测 L3 缺价在仅统计落 UNPRICED(禁显 ¥0、超 24h 告警)而在强控硬阻断 PRICE_MISSING；④测缺元数据报 PRICE_METADATA_MISSING；⑤补发 L1 单价后经 API-11 弹窗(空/-99→422、过期→409、合法→202 REPRICING)测 UNKNOWN 保留与 CONFIRMED 一次入账 | L1>L2>L3 严格确定性匹配；L2 带显式 PROVIDER_FALLBACK 标记；API-11 经 202 REPRICING 琥珀中间态，UNKNOWN 禁改原状，CONFIRMED 一次生成 LED-* 与 EV13 | 严禁缺价时静默按 ¥0 结清或跳过 202 中间态；严禁回溯改价既有已确认账本 | P0 | V2.7新增 | 原型已验/后端未验证 |
| AC-V2-25 | V2.7 新增 · 完整只追加账本、防重扣与 5 级退避重投 | SC-07 | 后台 budget_ledger + Outbox + 视图4 重投 | Settlement / Outbox / API-12 | ①验 signed cache_hit/included 写 meter_exclusion 零扣费；②验同 usage_id / intent_key 重放零重复扣款；③验确认消耗先扣 reservation.remaining 溢出扣 A；④验 5 级退避第 3 次失败写 delivery_alert 且仅 SECURITY_ADMIN+BUDGET_REPLAY 授权单次重投；⑤核 DB 层 P15-AC-PURGE-LOCK 禁删改账本 | 每笔合法计量恒对应唯一 CONFIRM 凭证与唯一 EV13；缓存命中 0 扣费；重投经 202→DONE 且单次绑定；账本/审计只追加 | 严禁 DELETE/TRUNCATE/UPDATE 已入账凭证；严禁重投绕过 verify_finance() 或造成双重扣费 | P0 | V2.7新增 | 原型已验/后端未验证 |
| AC-V2-26 | V2.7 新增 · 4.30 统一角色(去独立审计员)与全写入口 6 项防呆 | SC-05~07 | 全站4视图+全部写弹窗 | 全接口鉴权 + 前端状态机 | ①核全文/原型无独立审计员与零人名/机构名；②测非编辑角色升模式 403 PERMISSION_DENIED vs 降级 403 MODE_DOWNGRADE_FORBIDDEN；③测无权深链 #v4/#pricing 安全收口 #v1；④全写弹窗(API-03/10/08/参考导入/11/12)实测空/-99→422、过期→409、503 阻断；⑤实测防呆 #1~#6 | 零独立审计员、零人名、零转义污染；PRICE_APPROVER 视图 1/2/3 隔离且视图 4 列表零泄漏他人作业；无权深链收口 #v1；6 项防呆 100% 通过 | 严禁不合法版本入库或生成回执；严禁角色切换残留旧弹窗/Toast/筛选 | P0 | V2.7新增 | Playwright 100% 通过/后端未验证 |
