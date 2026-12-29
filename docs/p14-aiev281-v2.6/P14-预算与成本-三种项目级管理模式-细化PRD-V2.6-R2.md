# P14 预算与成本 · 三种项目级管理模式细化 PRD（V2.6-R2）

已通过 R2 复验 · 2026-12-28 龙海燕批准确认　｜　前置基线：`AIEV-16`（P14 V2.5-R4 裁决落实版 · 实际集成基线 `integration/aiev41-v0.1-baseline@34f8422`，原合入提交 `34ac3c38`）及 `AIEV-259`（V1.19-draft）　｜　最终验收：龙海燕 · 模块登记负责人：P14 模块服务 · 编写人：Product Manager　｜　2026-12-27

上位依据为《主 PRD V1.4-R1》（只读基线）、龙海燕 2026-12-23 **方案 B 分期裁定**（V1 零设备计费，设备计费转 V2）、2026-12-26 `AIEV-254` **D-01 / D-02 确认裁决**、`AIEV-16` P14 V2.5-R4 裁决落实版与实际三仓集成基线（应用仓 `ai-evaluation-platform` `integration/aiev41-v0.1-baseline@34f8422`、基础库 `7d89a91f`、部署 `0f1c2dbd`），以及 2026-12-27 龙海燕关于「按三种项目级预算与成本管理方式细化现有需求与 UI/UX 并重新提交评审」的指令。本次基于 `PRD-UIUX-Reviewer` 主审报告（`REV-P14-01`～`08`）与 `Product Owner` 协同评审意见完成 R2 全套修订，保留 `V2.5-R4` 及 `V2.6-R1-draft` 原件不覆盖，配套同版离线可检索全量 HTML PRD（`P14_预算与成本_三种项目级管理模式_细化PRD_V2.6-R2.html`）、高保真可交互原型（`P14_预算与成本_三种项目级管理模式_高保真原型_V2.6-R2.html`）、UI/UX 交互规格与浏览器走查记录、操作映射表（16 条）与验收追溯矩阵（22 条）。

一句话定位：**在项目级作用域（`AIEV-259` ③④⑤）将预算与成本管控显式拆分为「不管控 / 仅统计成本 / 强制预算管控」三种模式，通过 `TRACKING_ACCOUNT` 与 `FORMAL_BUDGET` 语义分离闭环无正式账户核算落账，在「项目设置 → 预算与成本」提供统一受控配置入口，同时守住历史账本不可变、存量耗尽停派零绕过、归档只读、并发防超支、零设备计费与三维度撤权底线。**

---

## 1　用户要完成什么

### 1.1　为什么做与作用域边界

在已集成的 `AIEV-16`（V2.5-R4 / 当前集成分支 `integration/aiev41-v0.1-baseline@34f8422`）中，系统通过**后台是否已为项目建立预算账户与成本策略**来隐式决定是否纳入预算管控，前台不存在项目级的启停或模式配置入口，导致三类实际业务阻塞：

1. **常规研发与试评缺少“核算成本但不阻断测试”的中间态**：无预算账户的旧项目只能“沿用旧流程记用量”但无法核算成本；一旦在后台开户即立刻进入硬拦截强控，缺少平滑演进路径。
2. **模式边界不可见、不可审计**：测试人员在任务页看到“预算未核验”或“余额不足”时，无法直观知晓本项目当前究竟处于不管控、仅核算还是强控模式；管理员也无法通过标准化受控界面按项目阶段安全切换。
3. **明确与 `AIEV-259`（V1.19-draft）的作用域边界与替代关系**：
   - **严格作用域边界**：本项目级枚举 `budget_control_mode`（`UNMANAGED` / `COST_TRACKING_ONLY` / `STRICT_BUDGET_CONTROL`）**仅适用于具备 `project_id` 的项目级作用域**，即 `AIEV-259 §1.3 / §6.2` 定义的 **③ 已关联项目、④ 待关联独立项目、⑤ 企业评测中心选型项目**。
   - **严禁越界改变探索池**：`AIEV-259` 中无 `project_id` 的 **① 个人探索（12 元探索池）** 与 **② 部门未立项探索（38 元探索池）** 继续受 `AIEV-259 BLK-01` 阻塞并遵循 `DEC-01/P-DEC-01` 独立探索池限额计费机制，**绝非本项目级 `UNMANAGED`（不管控不计价）**，本案不改变也不静默放宽 ①② 探索池计费底线。
   - **替代条款声明**：2026-12-28 龙海燕已批准确认本案与 `DEC-P14-04～07`（全按推荐执行），，在项目级作用域（③④⑤）同步替代 `AIEV-259 V1.19-draft` 的四处冲突条款：`P-DEC-02`、`SW-05`、`SW-07` 与 `EX-17`（详见附录 B）。

**完成标志与交付对象**：交付完整修订的 `V2.6-R2` 全套 6 份交付物，提交 `PRD-UIUX-Reviewer` 按 `REV-P14-01`～`08` 复验判据独立复验；已通过 R2 独立复验并经龙海燕 2026-12-28 批准确认 `DEC-P14-04`～`07` 全按推荐执行及 `AIEV-259` 四条款同步替代，PR #28 已合并上线。

### 1.2　首批场景与成功条件

| 场景 ID | 人物与触发时机 | 已有材料与版本 | 操作与交接 | 成功标志 | 失败后去向 |
|---|---|---|---|---|---|
| `SC-01` | 项目负责人为探索期项目 `PRJ-EXP` 启用「不管控」模式并开展评测 | `PRJ-EXP` 处于 `UNMANAGED`（无正式预算账户）；`TASK-301` 含模型调用 | 进入「项目设置 → 预算与成本」确认模式为「不管控」→ 在 `FE08` 发起预检与启动 → 产生模型 Token 用量 `USG-EXP-01` | 预检提示「不管控·仅记用量不计价不拦截」；启动零预留、零冻结；原始用量入库；费用流水与 P08 标记「不管控·未计价」、零计费凭证、零计费 `EV13`、绝不捏造 `¥0` | 若无启动权或已被撤成员/派发权，服务端 `403` 拦截，零写入；占用 `HIL-03` 仍走单资源租约 |
| `SC-02` | 项目成员在「仅统计成本」项目 `PRJ-CAR` 执行评测，验证“两级参考预警但不拦截” | `PRJ-CAR` 处于 `COST_TRACKING_ONLY`（已开正式户 `L=¥10,000`，累计 `C=¥6,200`，参考预算上限 **`¥8,000`**，预警线 **`80%`**）；`TASK-109` 预估 `[420, 580]` 元 | 在 `FE08` 预检看到估价区间（无余额硬阻断）→ 启动（零预留 `R=0`）→ `USG-TOK-25`（`125k Token`）入账 `¥250`（`LED-2026-901`，累计 `C=¥6,450` 达 `80.6%`）→ 再推高累计超 `¥8,000`（`100%+`） | 达 `80%` 即刻触发橙色一级参考预警；达 `100%` 触发超参考上限二级告警，**两级均不拦截启动且永不发 `EVT-03a`**；按 `occurred_at` 写凭证并发四字段 UUID `EV13` 至 P08 | 缺有效单价按 `DEC-P14-06` 推荐口径不阻断启动，入账落 `UNPRICED`（禁显 `¥0`，超时告警定价员）待补价自动补计 |
| `SC-03` | 项目负责人将项目向上收紧模式，验证无账户落账、未开户/耗尽拦截与 CAS 并发 | 情形 A：`PRJ-EXP`（未开正式户）切入 `COST_TRACKING_ONLY`（带参考上限 `¥5,000` / 预警线 `75%`）及拟直切强控；情形 B：`PRJ-CAR`（已开正式户 `L=¥10,000, A=¥3,800`）升强控；情形 C：正式户 `A <= 0` 或项目已归档 | 在「项目设置 → 预算与成本」选目标模式 → 同页填写参考上限与预警线 → 二次确认提交（带 `X-Project-Id`、`expected_version` 与 `Idempotency-Key`） | 情形 A 切仅统计自动建 `TRACKING_ACCOUNT` 并精确落盘 `refLimit=5000, warn=75%`，直切强控 `422 BUDGET_ACCOUNT_REQUIRED`；情形 B 升级成功写审计；情形 C 返回 `422 BUDGET_BALANCE_EXHAUSTED` 或 `409 PROJECT_ARCHIVED` | 并发旧版本 `409 VERSION_CONFLICT`（`API-03` 与 `API-10` 共享锁版本），保留草稿并写拒绝审计 |
| `SC-04` | 全授权平台管理员评估将 `PRJ-ENT` 从「强制预算管控」降级为「仅统计成本」或「不管控」 | 情形 A：`PRJ-ENT` 存在活跃预留 `R=600, P=200`；情形 B：在途核清 `R=0, P=0` 且填原因 ≥5 字 | 项目负责人尝试降级 → 全授权平台管理员在 `R>0` 尝试降级 → 核清后再填原因提交降级；验证局部授权平台管理员（仅 `PRJ-CAR` 权）与 `OPS`/`VIEWER`/审计员隔离 | 负责人/`OPS`/`VIEWER`/审计员均 `403`；`R>0` 返回 `409 ACTIVE_RESERVATIONS_EXIST`；核清填因降级成功且历史凭证 `LED-2026-888` 永久只读保留；每次成功与拒绝均写入审计历史 | 原因不足 5 字 `422 CHANGE_REASON_REQUIRED`；历史 `UNPRICED`/`PENDING_AUDIT` 仍按原 `occurred_at` 模式收口 |
| `SC-05` | 跨模式下的 `FE08⑤` 物理单资源隔离（`HIL-03`）、取消核清（700/820）与三维度撤权回归 | `PRJ-EXP` / `PRJ-CAR` / `PRJ-ENT` 三项目并存；项目成员/项目负责人/全授权平台管理员/局部授权平台管理员/只读审计员五身份 | 在 `PRJ-EXP` 获租 `HIL-03` 派发后切至 `PRJ-ENT` 核验门控不串状态；撤财务读权后仅改 `PRJ-CAR` 预警线；测试 `503` 拦截启动、切换与单价发布 | `PRJ-EXP` 占 `HIL-03` 时 `PRJ-ENT` 见 `LEASED_OTHER` 且派发计数独立为 `0`；撤财务读权改预警线**绝不清空既有参考上限 `¥8,000`**；`503` 全视图阻断 | 任一撤权维度生效立即清提示、阻断新派发并隐藏受限金额（刷新持久） |

### 1.3　贯穿示例

以三项目并存的合成基线贯穿全文与原型：

1. **语音探索项目 `PRJ-EXP`（不管控 `UNMANAGED`）**：无正式预算账户（`has_active_account=false`）；项目成员在 `FE08` 启动 `TASK-301`（零预留、不查单价），产生 `40,000 Token` 原始用量 `USG-EXP-01`，流水与 P08 标记「不管控·仅记用量（未计价）」、零计费凭证、零计费 `EV13`、绝不渲染 `¥0`；若需用独占台架 `HIL-03`，仍须严格走 P02 权限校验与 `AIEV-163` 单资源租约。若项目负责人将其切入 `COST_TRACKING_ONLY` 并同时设置参考上限 `¥5,000`、预警线 `75%`，系统自动为其初始化独立 `TRACKING_ACCOUNT` 挂载后续核算凭证，且同步落盘参考上限与预警线；后续若补开正式立项账户（`FORMAL_BUDGET`, `L=¥3,000`），历史 `TRACKING_ACCOUNT` 成本不冲减新正式账户额度 `L`。
2. **车载语音大模型评测 `PRJ-CAR`（仅统计成本 `COST_TRACKING_ONLY`·推荐默认）**：已开立正式预算账户 `L=¥10,000`（当前累计 `C=¥6,200`），设置参考预算上限 **`¥8,000`** 与预警线 **`80%`**；项目成员对 `TASK-109` 预检看到非设备估价 `[420, 580]` 元，启动零预留 `R=0`；模型 Token `USG-TOK-25`（`125,000 tokens × ¥2.00/千Token`）经 Outbox 自动入账 `¥250`（凭证 `LED-2026-901`）并发四字段 UUID `EV13` 至 P08；入账后 `C=¥6,450` 占参考线 `80.6%`（≥ 80% 预警线），卡片与预检立刻进入**橙色一级预警**；继续推高至 `¥8,600`（超 100% 参考上限）进入**二级超线告警**，两级均**不拦截新启动、不发 `EVT-03a`**；随后项目负责人可凭 `A = ¥10,000 - C > 0` 将其平滑升级为 `STRICT_BUDGET_CONTROL`。
3. **企业智能体可靠性评测 `PRJ-ENT`（强制预算管控 `STRICT_BUDGET_CONTROL`）**：沿用 V2.5-R4 全量硬规则（`L=¥5,000`、`C=¥4,200`、`P=¥200`、`R=¥600`、`A=¥0` 处于 `PAUSED_BUDGET` 耗尽停派态、并发锁序冻结、缺价阻断、单次 `EVT-03a`、取消核清 `700/820`）；在途预留 `R > 0` 时管理员尝试降级被 `409 ACTIVE_RESERVATIONS_EXIST` 拦截并写拒绝审计，核清 `R=0, P=0` 后填原因成功降级，历史凭证 `LED-2026-888` 永久只读保留。

---

## 2　目标、角色与交付范围

### 2.1　业务目标与衡量口径

| 目标 | 衡量口径与样本条件 | 阈值与来源 | 测量方式 | 关联 AC |
|---|---|---|---|---|
| 消除“隐式开户管控”黑盒 | 100% 活跃项目（`AIEV-259` ③④⑤）具备显式 `budget_control_mode` 并在项目设置与 `/budgets` 同源可见 | 100%（本版基线要求） | 双入口接口与页面核对 | `AC-V2-16`、`AC-V2-21` |
| 三种模式执行与落账零冲突 | 不管控零计费凭证、仅统计成本（含无正式户 `TRACKING_ACCOUNT`）零预留零 `EVT-03a`、强控 100% 并发防超支 | 0 串扰、0 Schema 冲突 | 三模式对照用例 + 并发压测 | `AC-V2-03`、`AC-V2-17`、`AC-V2-18` |
| 模式切换财务守恒与存量零绕过 | 历史 `LED-*` 变更数 = `0`；`R>0/P>0` 降级放行数 = `0`；存量耗尽/到期账户 100% 回填强控；归档项目写入放行数 = `0` | 0 脏账、0 绕过 | 6 条切换边 + 归档/耗尽/迁移验证 | `AC-V2-19`、`AC-V2-20`、`AC-V2-22` |
| 兼容既有 V2.5-R4 与方案 B 底线 | 既有 `AC-V2-01`～`15` 零回退；三模式下设备 `EVT-01=0 / 设备账单=0 / 设备 EV13=0` | 100% 回归通过 | 原型 Playwright + 后端回归 | `AC-V2-01`～`15`、`AC-V2-22` |

### 2.2　角色权限矩阵、三阶段映射与职责分离（继承 D-01 / D-02 与 `AIEV-259 §2.2.1`）

> **角色与 `AIEV-259 §2.2.1` 三阶段及 `D-02` 职责分离映射**：
> - 本文所述「**获该项目授权的平台管理员**」对应 `AIEV-259 §2.2.1`：阶段一（S1 极简试点）为 **`SECURITY_ADMIN`**，阶段三（S3 规模化治理）为独立拆分的 **`BUDGET_APPROVER`**。
> - 严格遵守 **`D-02` 职责分离**：在生产及 S3 治理体系中，**`BUDGET_APPROVER`（预算审批/模式降级权）**、**`PRICE_APPROVER`（全局单价发布权）** 与 **`AUDITOR`（只读审计员）** 三者**互不兼授**（不得由同一自然人兼持）。
> - **原型身份说明**：高保真原型中「演示组合平台管理员」为降低评审切换成本而设置为**合成演示组合身份**（同时持有三项目降级权与定价权），仅用于离线原型演示，生产与 S3 须按 `D-02` 拆分至不同自然人；「局部授权平台管理员」则专用于直测 D-02「仅获单项目授权且无独立定价权」的隔离红线。

| 角色 / 身份（含三阶段映射） | 可见范围（`INTERNAL`） | 查看模式 | 向上收紧模式 | 向下放宽/降级模式 | 改预警线/参考上限（`API-03`） | 单价配置台（`API-08`） | 启动运行 / 改范围 | 撤权与归档处理 |
|---|---|---|---|---|---|---|---|---|
| **项目成员**（项目成员，仅属 `PRJ-EXP`、`PRJ-CAR`） | 仅所属项目（未加入项目完全不可见，日志与事件零透出） | 允许（无财务读权时仅见模式名，金额全脱敏） | 禁止（`403`） | 禁止（`403`） | 禁止（`403`） | 禁止（`403`） | 需具备本项目启动权 | 撤成员即清缓存隐藏项目；撤财务读权遮蔽金额且不破坏原配置；撤派发权三模式均拦启动 |
| **项目负责人**（项目负责人，属 `PRJ-EXP/CAR/ENT`） | 仅所属项目 | 允许 | 允许（本项目；升强控须已开正式户且 `A > 0`） | **受控禁止（推荐 `DEC-P14-07`：`403 MODE_DOWNGRADE_FORBIDDEN`）** | 允许（本项目；归档态 `409`） | 禁止（`403`） | 允许（本项目） | 撤权后不可再切模式或改配置；撤财务读权仅改预警线时**不得传/不得清空**原参考上限 |
| **获全授权平台管理员**（原型组合演示身份；生产对应 S1 `SECURITY_ADMIN` / S3 `BUDGET_APPROVER` + 独立 `PRICE_APPROVER` 分持） | 仅显式授权项目 | 允许 | 允许（授权项目） | **允许（授权项目，强制填原因 ≥5 字且 `R=0, P=0`；归档态 `409`）** | 允许（授权项目；归档态 `409`） | **仅独立 `PRICE_APPROVER` 允许**（D-02 互不兼授） | 非项目启动人禁改范围 | 撤项目授权即隐匿该项目；撤定价权即隐匿配置台并 `403` 拒发 |
| **局部授权平台管理员**（**仅获 `PRJ-CAR` 财务与预算配置权、无独立定价权** · 核验 D-02） | **仅 `PRJ-CAR`**（对 `PRJ-EXP`、`PRJ-ENT` 零可见、直访 `403/404`） | 仅 `PRJ-CAR` | 仅 `PRJ-CAR` | 仅 `PRJ-CAR`（填因 + `R=0,P=0`） | 仅 `PRJ-CAR` | **禁止访问且发布 `403`**（遵循 D-02） | 禁止（`403`） | 同上；对非授权项目零泄露 |
| **只读审计员**（`AUDITOR`） | 授权审计范围内模式、账单、流水、审计历史与异常日志 | 只读查阅与导出 | **禁止（`403`）** | **禁止（`403`）** | **禁止（`403`）** | **禁止访问（`403`）** | **禁止（`403`）** | 始终零写权（遵循 D-02 不兼授） |
| **运维角色**（`OPS` · 对齐 `AIEV-259 §2.2.1`） | 仅运维视图，无项目预算配置权 | 按授权只读状态 | **禁止（`403`）** | **禁止（`403`）** | **禁止（`403`）** | **禁止（`403`）** | **禁止（`403`）** | 严禁代改预算模式、单价、任务或结算 |
| **只读访客**（`VIEWER` · 对齐 `AIEV-259 §2.2.1`） | 仅授权只读视图（无财务读权时金额脱敏） | 仅授权项目只读 | **禁止（`403`）** | **禁止（`403`）** | **禁止（`403`）** | **禁止（`403`）** | **禁止（`403`）** | 始终零写权 |

### 2.3　交付批次、依赖与非目标

| 批次 | 本期交付（V2.6-R2） | 依赖与启用条件 | 延期项、非目标 | 未开放入口表现 |
|---|---|---|---|---|
| **V2.6 主范围（本轮复验）** | ① 项目级作用域（`AIEV-259` ③④⑤）三模式枚举与 `project_budget_policy` / `account_kind`（`FORMAL_BUDGET` vs `TRACKING_ACCOUNT`）扩展；②「项目设置 → 预算与成本」主配置页与 `/budgets` 同源联动；③ 6 条切换边守卫、已归档 `409`、耗尽升级 `422`、共享 CAS 乐观锁与只追加审计；④ `API-04/05`/Outbox/`FE08⑤`/P08 按三模式差异化执行；⑤ 存量全量（含 `EXHAUSTED`/到期态）无损迁移规则 | 依赖 `ai-evaluation-platform@34f8422` 与 `AIEV-166` 审计；对接 `AIEV-259` 项目设置域与 `UI-WS-04`；须经 R2 独立复验通过并获龙海燕终审裁决 | ① `AIEV-259` ①② 个人/部门探索池计费机制（保持原探索池限额，不在本案范围）；② 预算增额与 OA/飞书审批流（`API-06/07/09`、`EVT-03b` V1 留空）；③ 设备计费与 `EVT-01`（12-23 方案 B 转 V2，待 `D-03`）；④ 历史账本重算/冲正（`reverses_id`）；⑤ 跨部门成本分摊 | 增额审批无入口；设备单价标「V2 预留·方案 B 不计费」；候选多维定价仅标「候选待决 `DEC-P14-04`」，无写入口 |
| **关联候选扩展（`DEC-P14-04`）** | 单价维度由「计费项 + 时段」扩展为「供应商 + 模型 + 输入/输出 Token」（人工工时保持统一费率、设备仍不收费） | 待龙海燕裁决：拆为 V2.6.1 独立交付（推荐），还是与 V2.6 同批合并 | 未批准前不得混入必选开发范围 | 配置台以只读折叠说明展示候选方案，不改动现行 `API-08` 必填契约 |

### 2.4　业务术语与枚举定义

| 业务术语或枚举 | 权威定义与出处 | 前台中文 | 容易混淆的区别 |
|---|---|---|---|
| `budget_control_mode` | 项目级（`AIEV-259` ③④⑤）预算与成本管理模式枚举：`UNMANAGED` / `COST_TRACKING_ONLY` / `STRICT_BUDGET_CONTROL` | 不管控 / 仅统计成本 / 强制预算管控 | 仅作用于有 `project_id` 的项目，不覆盖 ①② 探索池；只控制计价与预算拦截，**不替代成员权限、任务取消态、归档态或独占设备租约检查** |
| `account_kind` | `dispatch.budget_account` 新增账户类型枚举：`FORMAL_BUDGET`（正式立项预算账户） \| `TRACKING_ACCOUNT`（仅统计成本跟踪账户） | 正式预算账户 / 成本跟踪账户 | `TRACKING_ACCOUNT` 仅为满足现行账本/收据/Outbox `account_id NOT NULL` 外键与 `confirmed_charge()` 契约而自动建立的项目级核算挂载户；**绝不视作 `has_active_account=true`**，不能用于启用强控，也不允许冻结预留或发 `EVT-03a` |
| `UNMANAGED` | 仅记录原始用量，不调用单价引擎、不写计费凭证、不预留、不拦截 | 不管控 | 不等于“不记用量”或“免除权限/设备租约”；绝不等同于 `¥0` |
| `COST_TRACKING_ONLY` | 记录原始用量 + 按发生时单价计价入账写凭证、发 `EV13`；零预留 `R=0`；支持两级参考预警（达 `warning_percent` 橙色预警 / 达 `100%` 超参考上限告警），**永不拦截、永不发 `EVT-03a`** | 仅统计成本 | 参考预算上限不是硬预算上限，不会触发停派；未开正式户时挂 `TRACKING_ACCOUNT` 落账 |
| `STRICT_BUDGET_CONTROL` | 记录用量 + 计价入账 + 强制要求有效正式账户（`FORMAL_BUDGET`, `L > 0`, 有效周期, `A > 0`）+ 固定锁序冻结 `R` + 耗尽单次 `EVT-03a` 停新 | 强制预算管控 | 沿用 `AIEV-16` V2.5-R4 全部财务不变量（`A=L-C-P-R`、并发锁序、取消核清 700/820） |
| `UNMANAGED_USAGE_ONLY` | 不管控模式下的用量计费状态枚举（区别于 `CONFIRMED` / `UNPRICED` / `PENDING_AUDIT`） | 仅记用量（不管控） | 与 `UNPRICED`（应计价但缺单价，需补价补计）严格区分：不管控用量升模式后**永不追溯补计** |

---

## 3　对象关系与操作流程

### 3.1　核心图示索引（矢量 SVG 全图见同版 HTML PRD）

| 图位 | 图中必须能读出的信息 | 对应规则 |
|---|---|---|
| **图 3-1 信息架构与双入口联动图** | 业务侧主入口「项目设置 → 预算与成本」（`/projects/{id}/settings/budget`）与平台治理入口「平台管理 → 预算与用量」（`/budgets`）、任务内嵌「`FE08` 预检与 `FE08⑤` 门控」、单一后端真源 `P14`（共享 `mode_version` 与 `X-Project-Id` 头） | §4.1、§4.2、§6 |
| **图 3-2 对象关系与账户语义隔离图** | `Project (1)` ↔ `ProjectBudgetPolicy (1, mode_version)` → `BudgetAccount (account_kind: FORMAL_BUDGET \| TRACKING_ACCOUNT)` → `Reservation (仅 FORMAL_BUDGET + STRICT)` / `UsageEntry (三模式皆有)` → `BudgetLedgerEntry (仅统计/强控写 CONFIRM，永久不可变)` | §3.2、§4.3 |
| **图 3-3 三模式状态迁移图（6 条有向边）** | `UNMANAGED` ↔ `COST_TRACKING_ONLY` ↔ `STRICT_BUDGET_CONTROL` 全部 6 条切换边，标明角色守卫、正式开户且 `A > 0` 前置（`422`）、活跃预留阻断（`409`）、已归档只读（`409`）、不追溯历史与只追加审计 | §3.2 状态迁移表 |
| **图 3-4 三模式跨模块执行与 `FE08⑤` 门控时序图** | P02 读项目模式 → 分支执行预检/启动/独立物理台架 `HIL-03` 租约/入账/P08 `EV13` 与 `EVT-03a`；标明 P02/P14/P15/P08 四方职责色标与 V1 零设备计费边界 | §4.2、§5、§6 |

### 3.2　项目级模式状态迁移矩阵（6 条有向边逐边对应图 3-3）

> **全局前置守卫（全部 6 条边均强制校验）**：
> - 若项目状态为 `ARCHIVED`（已归档，对齐 `AIEV-259 E-SP-04a/04b & EX-12`），前台全部禁用只读，服务端一律返回 **`409 PROJECT_ARCHIVED`**（零写入，写 `AIEV-166` 拒绝审计）。
> - 所有写请求必须携带 `X-Project-Id`、`Idempotency-Key` 与 `expected_version`（与 `API-03` 共享同一 `mode_version` CAS 乐观锁），版本不符返回 **`409 VERSION_CONFLICT`** 并写拒绝审计。
> - 若依赖预算服务不可用（`503 BUDGET_SERVICE_UNAVAILABLE`），全模式 fail-closed 拦截，严禁静默降级为不管控继续付费。

| 边号与当前模式 | 触发动作 | 允许角色 | 守卫条件（服务端强校验） | 目标模式 | 写入、副作用与事件 | 拒绝或重放结果 | AC |
|---|---|---|---|---|---|---|---|
| `E1` `UNMANAGED` | 升级为仅统计成本 | 本项目负责人 / 获该项目授权的平台管理员 | 未归档；`expected_version` 匹配；操作人未撤权 | `COST_TRACKING_ONLY` | 更新 `budget_control_mode`、`mode_version+1`、`effective_at`，同事务持久化表单透传的 `reference_budget_limit`（有财务读权时）与 `warning_percent`；若无 `FORMAL_BUDGET` 则幂等初始化 1 条 `TRACKING_ACCOUNT`；写 `AIEV-166` 审计；**不追溯补计历史不管控用量** | 归档 `409`；版本冲突 `409`；无权 `403`；同幂等键重放返原结果 | `AC-V2-19` |
| `E2` `UNMANAGED` | 直升强制预算管控 | 本项目负责人 / 获该项目授权的平台管理员 | 未归档；`expected_version` 匹配；**存在有效正式账户 `FORMAL_BUDGET`（`L > 0`、有效计费周期）**；**未停派且可用额 `A = L - C - P - R > 0`** | `STRICT_BUDGET_CONTROL` | 更新模式、`mode_version+1` 与可选 `warning_percent`；写审计；对 `effective_at` 之后的新启动任务立即启用预检/强预留/耗尽停新；不追溯历史不管控用量 | 无正式账户或到期返回 `422 BUDGET_ACCOUNT_REQUIRED`；正式账户已耗尽（`A <= 0` 或 `stopped=true`）返回 `422 BUDGET_BALANCE_EXHAUSTED`；原模式不变 | `AC-V2-19` |
| `E3` `COST_TRACKING_ONLY` | 升级为强制预算管控 | 本项目负责人 / 获该项目授权的平台管理员 | 未归档；`expected_version` 匹配；**存在有效正式账户 `FORMAL_BUDGET`（`L > 0`、有效计费周期）**；**未停派且 `A = L - C - P - R > 0`** | `STRICT_BUDGET_CONTROL` | 更新模式、`mode_version+1` 与 `warning_percent`；写审计；历史已入账凭证保留；新启动即刻强预留；升级前已启零预留（`R=0`）在途运行按 §4.3 规则收口（不中断） | 无正式户 `422 BUDGET_ACCOUNT_REQUIRED`；`A <= 0` 或已停派 `422 BUDGET_BALANCE_EXHAUSTED`；绝不静默切入死锁态或误发增量 `EVT-03a` | `AC-V2-19` |
| `E4` `STRICT_BUDGET_CONTROL` | 降级为仅统计成本 | **仅获该项目授权的平台管理员**（S1 `SECURITY_ADMIN` / S3 `BUDGET_APPROVER`，推荐 `DEC-P14-07`） | 未归档；`expected_version` 匹配；**必填变更原因（去空白 ≥5 字）**；**活跃预留 `R == 0` 且未决暂计 `P == 0`** | `COST_TRACKING_ONLY` | 更新模式、`mode_version+1` 及透传的 `reference_budget_limit`（有财务读权时）/`warning_percent`；保留原 `FORMAL_BUDGET` 与历史 `LED-*` 凭证永久只读；写高风险降级审计；后续新任务零预留、永不发 `EVT-03a` | 存在 `R>0/P>0` 返回 `409 ACTIVE_RESERVATIONS_EXIST`；缺原因 `422 CHANGE_REASON_REQUIRED`；无权 `403 MODE_DOWNGRADE_FORBIDDEN`（全写拒绝审计） | `AC-V2-20` |
| `E5` `STRICT_BUDGET_CONTROL` | 直降不管控 | **仅获该项目授权的平台管理员**（同上） | 未归档；`expected_version` 匹配；**必填原因 ≥5 字**；**`R == 0` 且 `P == 0`** | `UNMANAGED` | 更新模式与 `mode_version+1`；保留历史账户与 `LED-*` 凭证只读；历史已存在的 **`UNPRICED` 与 `PENDING_AUDIT` 仍按原 `occurred_at` 模式补计/补证收口**；后续新用量落 `UNMANAGED_USAGE_ONLY` | 同 `E4`（`409` / `422` / `403`，全写拒绝审计） | `AC-V2-20` |
| `E6` `COST_TRACKING_ONLY` | 降级为不管控 | **仅获该项目授权的平台管理员**（同上） | 未归档；`expected_version` 匹配；**必填原因 ≥5 字** | `UNMANAGED` | 更新模式与 `mode_version+1`；历史已入账凭证永久只读；**历史已存在的 `UNPRICED`（缺单价待补计）与 `PENDING_AUDIT`（回执缺口待补证）仍按其原 `occurred_at` 所属模式完成补价入账、写 `LED-*` 并发 `EV13`**；后续新用量不计价 | 缺原因 `422`；无权 `403`；版本冲突/归档 `409`（全写拒绝审计） | `AC-V2-20` |

---

## 4　项目级预算与成本管理模式（核心业务功能域）

### 4.1　配置与切换项目级管理模式 · `F109-V26-01`

**用户与入口**：项目负责人或获该项目授权的平台管理员，从**「项目设置 → 预算与成本」**（`/projects/{projectId}/settings/budget`，主配置入口）进入，也可从**「平台管理 → 预算与用量」**（`/budgets`）对应项目卡片点击「配置管理模式 →」深链跳转并无损返回。单项目设置页底部审计历史表**严格仅展示当前选中项目（`projectId`）**的变更与拒绝记录，绝不混显其他项目历史。

- **批次 / 优先级 / 责任方**：V2.6 / P0 / 应用服务 P14+ 前端 governance / project-settings；图号：图 3-1、图 3-3；验收：`AC-V2-16`、`AC-V2-19`、`AC-V2-20`、`AC-V2-21`。

#### 字段契约

| 中文字段 | 契约字段、类型与来源 | 必填时机、默认与可编辑态 | 约束、联动与服务端校验 | 显示、保存位置和保密 | 失败提示与留值 |
|---|---|---|---|---|---|
| 项目级管理模式 | `budget_control_mode`（Enum：`UNMANAGED` \| `COST_TRACKING_ONLY` \| `STRICT_BUDGET_CONTROL`） | 必填；新建项目默认推荐 `COST_TRACKING_ONLY`（`DEC-P14-05`，在 `AIEV-259 UI-WS-04` 明示「默认仅统计成本、未开户不拦截预算」并在 `op065` 开户完成时引导切强控） | 升强控验 `FORMAL_BUDGET` 且 `A > 0`；脱强控验 `R=0 && P=0`；归档项目禁止修改（`409 PROJECT_ARCHIVED`） | 保存于 P14 `project_budget_policy`；模式名非敏感，金额项受财务读权控制 | 失败保留当前选态与已填原因，不覆写原生效模式 |
| 预期配置版本号 | `expected_version`（Positive Int，来自读接口 `mode_version`） | **`API-03` 与 `API-10` 提交均必传**（共享同一 `mode_version`） | 服务端 CAS 校验，不符返回 `409 VERSION_CONFLICT` 并写拒绝审计 | P14 `project_budget_policy.mode_version` | 提示「配置已被他人更新，请刷新最新状态后再确认」，保留草稿 |
| 变更原因 | `change_reason`（String，长度 5～300） | 向上收紧选填；**向下放宽/降级必填** | 降级时服务端强校验去空白后 `len >= 5` | 写入 P14 模式变更历史与 `AIEV-166` 只追加审计 | 提示「放宽管控级别须填写不少于 5 个字的变更原因」，焦点定位至输入框 |
| 参考预算上限（可选） | `reference_budget_limit`（Decimal String，精确到分，可空） | 仅 `COST_TRACKING_ONLY` 选填；`API-10` 切入该模式与 `API-03` 同模式保存**均支持原子透传持久化** | `> 0` 且最多两位小数；**关键安全规则：当操作者无财务读权时，前端禁编且提交载荷严禁携带该字段（服务端按未传保留原值，绝不静默清空为 `null`）** | P14；撤财务读权全量遮蔽 | 越界 `422` 留值修正；撤财务读权改预警线时既有参考上限 100% 保留 |
| 预警线（%） | `warning_percent`（Int `1..100`） | `COST_TRACKING_ONLY`（设参考上限时默认 `80%`）与 `STRICT_BUDGET_CONTROL`（默认 `80%`）可配；`API-10` 切换与 `API-03` 保存均原子透传；`UNMANAGED` 禁用 | `COST_TRACKING_ONLY` 达 `warning_percent` 触发**橙色一级预警**、达 `100%` 触发**超参考上限二级告警**（两级均不拦、不发 `EVT-03a`）；强控改预警线不改 `L`、不解除停派 | P14；共享 `mode_version` CAS | 越界提示「预警线须为 1 至 100 的整数」 |

#### 判定与原子边界

| 条件与优先顺序 | 可操作性与原因 | 系统动作与写入边界 | 结果与恢复 | 验收 |
|---|---|---|---|---|
| 1. 预算服务 `503` 不可用 | 页顶红条提示；阻断 `API-03`/`API-05`/`API-08`/`API-10` 与 P02 确认派发 | 零写入、**严禁静默降级为不管控继续付费** | 保留草稿稍后重试 | `AC-V2-22` |
| 2. 项目已归档（`ARCHIVED`） | 前台只读禁用并显示归档提示；服务端 `API-03`/`API-10` 一律返回 `409 PROJECT_ARCHIVED` | 写 `AIEV-166` 拒绝审计，零业务写入 | 仅允许只读查阅历史账本与审计 | `AC-V2-19`、`AC-V2-20` |
| 3. 身份未授权 / 撤成员 / 审计员 / `OPS` / `VIEWER` / 项目负责人尝试降级 | 前台禁用提交并显示可读原因；服务端复核返回 `403` | 写 `AIEV-166` 拒绝审计，零业务写入 | 提示无权原因；撤成员即清空缓存 | `AC-V2-10`、`AC-V2-20` |
| 4. 拟升 `STRICT_BUDGET_CONTROL` 但无有效正式账户或 `A <= 0` | 弹窗标红禁用确认；服务端分别返回 `422 BUDGET_ACCOUNT_REQUIRED`（无 `FORMAL_BUDGET`/周期无效）或 `422 BUDGET_BALANCE_EXHAUSTED`（`A <= 0` 或 `stopped=true`） | 写拒绝审计；不更新模式、不建虚假 0 元账户、不误发 `EVT-03a` | 引导先开立正式户或补充额度/新周期账户后再升级 | `AC-V2-19` |
| 5. 拟脱离 `STRICT_BUDGET_CONTROL` 但 `R > 0` 或 `P > 0` | 弹窗标红并禁用确认（撤财务读权隐藏金额）；服务端返回 `409 ACTIVE_RESERVATIONS_EXIST` | 写拒绝审计；绝不强行清零预留 | 引导待在途运行结束或取消核清（`R=0, P=0`）后重试 | `AC-V2-20` |
| 6. 并发更新导致 `expected_version` 过期（`API-03` 与 `API-10` 通用） | 服务端返回 `409 VERSION_CONFLICT` | 写拒绝审计，零业务写入 | 提示点击「刷新最新配置」后重核，不覆写他人改动 | `AC-V2-19` |
| 7. 全部校验通过 | `API-03` 或弹窗确认 `API-10` 提交 | 单事务更新 `project_budget_policy`（含透传的 `reference_budget_limit`/`warning_percent`）、`mode_version+1`、按需幂等建 `TRACKING_ACCOUNT`、写当前项目变更历史与 `AIEV-166` 审计 Outbox | 页面刷新展示新模式与新版本；同幂等键重试返回同一成功回执 | `AC-V2-19`、`AC-V2-20` |

### 4.2　三模式差异化预检、启动与 `FE08⑤` 门控 · `F109-V26-02`

| 流程节点 | 不管控（`UNMANAGED`） | 仅统计成本（`COST_TRACKING_ONLY`） | 强制预算管控（`STRICT_BUDGET_CONTROL`） |
|---|---|---|---|
| **① 启动前只读预检 `API-04`** | 返回 `allowed=true, mode=UNMANAGED, estimate=null, reservation_required=false`。展示蓝灰条：「当前项目为不管控模式：记录原始用量，不计价、不拦截。」不查单价、不查余额。 | 返回 `allowed=true`（`DEC-P14-06` 推荐）、非设备估价 `[min, max]`、`reservation_required=false`。缺单价返回 `PRICE_MISSING_NON_BLOCKING`；达参考预警线（`≥ warning_percent`）返回 `REFERENCE_WARNING_REACHED`（橙色一级预警）；超参考上限（`≥ 100%`）返回 `REFERENCE_THRESHOLD_EXCEEDED`（二级告警），**均不阻断**。无财务读权遮蔽金额。 | 严格沿用 V2.5-R4：必需非设备项缺价返回 `PRICE_MISSING` 阻断；`PAUSED_BUDGET` 或 `A <= 0` 直接标红耗尽阻断并禁用启动按钮；`A < max` 返回 `BUDGET_INSUFFICIENT` 阻断；周期外返回 `BUDGET_PERIOD` 阻断。设备不参与报价。 |
| **② 正式启动 `API-05`** | 校验成员权、启动/派发权、未取消、未归档、非 503 后直接放行（`reservation_id=null`），`R=0`，不锁账户。 | 校验权限、未取消、未归档、非 503 后直接放行（`reservation_id=null`），`R=0`，记录任务运行快照（绑定当时 `mode` 与 `account_id`，即 `FORMAL_BUDGET` 或 `TRACKING_ACCOUNT`）。 | 固定锁序 `idempotency_key → account_id → flow` 原子校验 `A ≥ max` 并冻结 `R`；同键连点恒回首次回执；并发双请求仅一笔成功；多运行按 `(project_id, run_id)` 隔离。 |
| **③ `FE08⑤` 三步无环门控与物理单资源隔离** | 步骤 1：预算子项自动放行，**权限与未取消检查强制执行**；步骤 2–3：独占台架 `HIL-03` 单资源租约与最终复检**完全照常执行**。**物理台架按项目严格隔离**：若 `PRJ-EXP` 持有 `HIL-03`，其他项目查看时呈现 **`LEASED_OTHER`**（隐藏占用项目名与 `activeRunId`），各项目派发计数完全独立。 | 步骤 1：预算子项自动放行（达预警线/超参考线仅橙色提示），权限与未取消强制执行；步骤 2–3：物理单资源 `HIL-03` 租约隔离与最终复检完全照常执行。 | 完整执行 V2.5-R4 三步门控：① 预算（含 `PAUSED_BUDGET`/`EVT-03a`）与权限 → ② 单资源 `HIL-03` 租约 → ③ 最终复检最多派一次（0→1）；`FE08⑤` 分列预算与设备原因。 |
| **④ 取消与结束核清** | 无预留需释放；停止新派发，晚到原始用量仍记原始用量表，不计价。 | 无预留需释放；停止新派发，晚到非设备回执按启动快照账户与 `occurred_at` 单价正常入账并通知 P08。 | 完整执行 `AC-V2-13` 精确核清（取消 700 / 正常 820；重复结束零释放）。 |

### 4.3　无正式账户落账模型、计量分支、存量迁移与跨模式在途收口 · `F109-V26-03`

#### 1. 无正式账户「仅统计成本」落账模型（与 `ai-evaluation-platform@34f8422` Schema 严格对齐）

核对现行集成库 `migrations/sql/0001_design.sql:2829-2853` 与 `migrations/sql/0022_p14_finance.sql:78-100,174-182,285-305`：`dispatch.budget_ledger.account_id`、`dispatch.meter_receipt.account_id`、`dispatch.meter_input.account_id` 均为 `NOT NULL` 并外键指向 `dispatch.budget_account(project_id, id)`，且 `dispatch.confirmed_charge()` 通过 `INNER JOIN dispatch.budget_account` 校验并投递 Outbox `EV13`。为在不破坏 `budget_confirm_once`、`verify_finance()` 与 `confirmed_charge()` 财务不变量的前提下闭环未开正式户项目的成本核算，本版明确采用 **双类型账户模型（`account_kind`）**：

- **账户类型扩展**：`dispatch.budget_account` 新增不可空枚举列 `account_kind`（`FORMAL_BUDGET` \| `TRACKING_ACCOUNT`；存量已有行全部回填 `FORMAL_BUDGET`）。
- **自动初始化与强语义分离**：
  - 当未开立 `FORMAL_BUDGET` 的项目进入 `COST_TRACKING_ONLY` 时，系统同事务幂等创建 1 条 `account_kind = 'TRACKING_ACCOUNT'`（`limit_amount = 0`, `stopped = false`, `currency = 'CNY'`）的成本跟踪账户，供 `usage_entry`、`meter_input`、`meter_receipt`、`budget_ledger(kind='CONFIRM')` 与 `confirmed_charge()` 无缝挂账并投递四字段 UUID `EV13`。
  - 数据库约束与业务守卫强制禁止向 `TRACKING_ACCOUNT` 写入 `RESERVE`/`RELEASE`/`ADJUST_LIMIT`、禁止 `API-05` 锁定冻结、禁止触发 `EVT-03a`。
  - **`has_active_account` 严守正式账户语义**：仅当项目存在 `account_kind = 'FORMAL_BUDGET'` 且 `limit_amount > 0` 且当前在有效周期内时才为 `true`；仅持有 `TRACKING_ACCOUNT` 时 `has_active_account` 恒为 `false`，尝试切入 `STRICT_BUDGET_CONTROL` 一律返回 `422 BUDGET_ACCOUNT_REQUIRED`。
- **新建正式 `FORMAL_BUDGET` 时历史仅统计成本的归属口径**：
  - 若项目先在 `TRACKING_ACCOUNT` 期间产生历史成本凭证，后经外部立项批复新开立 `FORMAL_BUDGET`（`L > 0`），则**历史 `TRACKING_ACCOUNT` 凭证永久只读保留于项目历史费用明细中，不迁移、不冲减新开 `FORMAL_BUDGET` 的可用额 `A`（新正式账户起步 `C_formal = 0, A = L`）**；开立正式账户后新启动的运行切换挂载至该 `FORMAL_BUDGET`。
  - 若项目本身已存在 `FORMAL_BUDGET`（如 `PRJ-CAR` 或由强控降级后的 `PRJ-ENT`），在 `COST_TRACKING_ONLY` 期间直接复用该 `FORMAL_BUDGET` 记录 `CONFIRM` 凭证并累计 `C`，后续升级回强控时按该账户真实剩余额度 `A = L - C - P - R` 校验准入（须 `A > 0`）。

#### 2. 三模式计量入账、P08 报告展示与 `UNPRICED` 收口

1. **原始用量采集（三模式统一）**：模型网关 Token、P07 人工工时、P12 助手计量（按原始源去重）在全部三模式下均落 `dispatch.usage_entry`，以 `(source_system, source_event_id, charge_item)` 幂等；受控设备按 12-23 方案 B 在全部三模式下 V1 零 `EVT-01`、零设备账单、零设备 `EV13`。
2. **`UNMANAGED`**：消费侧识别为不管控后直接标 `state="UNMANAGED_USAGE_ONLY", amount=null`，不查单价、不写 `budget_ledger`、不发计费 `EV13`；费用流水与 **P08 评测报告** 均显式展示「不管控·未计价」，**严禁渲染 `¥0` 或 `¥0.00`**。
3. **`COST_TRACKING_ONLY`**：按 `occurred_at` 有效非设备单价入账写 `LED-*` 并发四字段 UUID `EV13` 至 P08；`R` 恒为 `0`，永不发 `EVT-03a`。
   - **缺单价 `UNPRICED` 处置（`DEC-P14-06` 推荐口径）**：落 `UNPRICED` 待补价队列，在流水与 P08 报告均显式标「待补价」（**严禁显示 `¥0`**）；若单笔 `UNPRICED` 滞留超过 **24 小时** 未补价，自动向 `PRICE_APPROVER` 发送超时补价告警；补发对应时段单价后按 `occurred_at` 自动补计入账并发 `EV13`。
   - **降级后历史未完结收口**：即使项目后续降级为 `UNMANAGED`，此前在 `COST_TRACKING_ONLY` 或 `STRICT_BUDGET_CONTROL` 期间产生的历史 `UNPRICED` 与 `PENDING_AUDIT` 仍按原 `occurred_at` 所属模式完成补价/补证入账与 `EV13` 投递；仅降级生效后的新用量落 `UNMANAGED_USAGE_ONLY`。
4. **`STRICT_BUDGET_CONTROL`**：完整沿用 V2.5-R4 Outbox 自动计价入账、核销 `R`、四字段 `EV13`、真实消耗使 `A` 由 `> 0` 首次跨至 `<= 0` 单次触发 `EVT-03a: budget.exhausted`、`PENDING_AUDIT` 补证转正与已确认异值 `409 CONFLICT`。

#### 3. 存量项目无损迁移与升级前零预留在途收口

- **存量项目迁移规则（修复耗尽/到期账户绕过风险）**：
  - **规则 M1（全量已开户 → 强制预算管控）**：凡历史上已存在 `dispatch.budget_account` 记录的项目——**包括 `ACTIVE` 正常态、`stopped = true`（已耗尽停派 `EXHAUSTED`）态、以及 `cycle_end <= now()`（计费周期到期）态**——其原账户统一标 `account_kind = 'FORMAL_BUDGET'`，项目策略**一律回填 `STRICT_BUDGET_CONTROL`**，保持原 `stopped` / `PAUSED_BUDGET` 状态不变且**不补发增量 `EVT-03a`**，彻底杜绝历史耗尽停派项目升级后误落不管控而绕过停派。
  - **规则 M2（从未开户旧项目 → 不管控）**：仅历史上从未开立过任何 `budget_account` 的存量旧项目，回填 `UNMANAGED`。
  - **规则 M3（新建项目默认值）**：新创建项目按 `DEC-P14-05` 裁决赋值（推荐 `COST_TRACKING_ONLY`，无正式户时随策略幂等初始化 `TRACKING_ACCOUNT`）。
  - 迁移脚本须严格遵守 `INIT-01`～`INIT-08`（应用仓 Alembic 迁移 + 部署仓权限/列授权 SQL 与 `assembly.json`/`verify.py` 联动 + 幂等可重入 + 空库首装与上版升级双路径验证）。
- **升级强控前已启零预留（`R=0`）在途运行的晚到入账归属**：
  - 若在途运行启动快照挂在 `TRACKING_ACCOUNT`（项目先无正式户核算、后补开正式户再升强控）：晚到回执仍归属原 `TRACKING_ACCOUNT` 入账并发 `EV13`，**不冲减**新 `FORMAL_BUDGET` 的可用额 `A`，**不触发** `EVT-03a`。
  - 若在途运行启动快照已挂在同一个 `FORMAL_BUDGET`（项目先有正式户处于仅统计模式、运行在途期间升级为强控）：晚到回执直接记入该 `FORMAL_BUDGET` 的 `settled_amount`（`C`）（因 `R=0` 无需释放预留）；若该笔入账使已处于强控态的正式账户可用额 `A` **由 `> 0` 首次跨至 `<= 0`**，则按强控不变量标记 `stopped = true` 并**单次触发 `EVT-03a: budget.exhausted`** 阻断后续新派发（在途运行不中断）。

---

## 5　关联增强候选：单价维度扩展（`DEC-P14-04` · 已批准按推荐执行）

> **状态声明**：本节为关联候选提案，**当前未批准**，与第 4 章项目级三模式完全解耦。

| 计费项 | V1 现行单价维度（`34f8422` 已集成） | `DEC-P14-04` 候选升级维度 | 兼容性与兜底规则 |
|---|---|---|---|
| **模型调用（Token）** | 全平台统一 `model.tokens` + 生效时段 | `provider`（供应商） + `model_code`（模型标识） + `token_direction`（`INPUT` / `OUTPUT` 分价） + 生效时段 | 未配专项价时可选显式兜底价，或缺价按项目模式处置（强控拦截、仅统计入 `UNPRICED`） |
| **人工评测工时（P07）** | 统一 `p07.seconds` + 生效时段 | 保持统一费率 | 完全兼容现行 `p07.seconds` |
| **独占设备（台架/沙箱）** | V1 不计费（12-23 方案 B） | V1 保持不计费（仍转 V2 待 `D-03`） | 零变更 |

**需龙海燕裁决**：推荐选 **方案 1（拆至 V2.6.1 独立交付）**，本轮 V2.6 专注落地三模式与无账户落账迁移，降低 `INIT-08` 回归面。

---

## 6　模块交接与接口契约（对齐现行 `openapi.json@34f8422`）

> **OpenAPI 3.1 基线对齐规则（强制）**：
> 1. 核对 `ai-evaluation-platform@34f8422` `contracts/http/openapi.json`，**全部 `/api/v2/budgets/*` 端点（含既有 `budgetProjects`/`budgetLedger`/`budgetSettings`/`budgetEstimate`/`budgetStart`/`budgetPrices`/`budgetPublish` 及新增 `API-01b`/`API-10`）均强制携带请求头 `X-Project-Id`（UUID）**，写接口同时强制携带 `Idempotency-Key`。
> 2. **`API-03`（`PATCH /api/v2/budgets/projects/{id}/settings` · `opId=budgetSettings`）与 `API-10`（`PATCH /api/v2/budgets/projects/{id}/mode` · 拟 `opId=budgetMode`）职责与锁版本关系**：
>    - 两接口**共享同一项目级 `project_budget_policy.mode_version`（CAS 乐观锁 `expected_version`）**，任意一方更新成功后 `mode_version` 自增 `+1`，防并发覆写。
>    - `API-03` 专用于**同模式下修改 `warning_percent` 与 `reference_budget_limit`**（无财务读权时客户端禁传 `reference_budget_limit`，服务端保留原值不清空）；
>    - `API-10` 专用于**跨模式切换 `budget_control_mode`**，并在同事务中原子接收并持久化表单透传的 `reference_budget_limit`（有财务读权时）与 `warning_percent`。
> 3. 开发阶段由 FastAPI + Pydantic 2 自动生成 `/openapi.json`，不手工维护重复接口清单。

| 业务动作 | 提供方与唯一写入方 | 消费方与允许用途 | 操作 ID、方法、路径与现行 `operationId` | 强制头、关键入参、产出与版本 | 禁止事项与失败处理 |
|---|---|---|---|---|---|
| 查询项目预算与模式概览 | P14 应用服务 | 前端 `/budgets`、项目设置页、P02 | `API-01` `GET /api/v2/budgets/projects`（`budgetProjects`） & `API-01b` `GET /api/v2/budgets/projects/{id}/policy` | 强制头：`X-Project-Id`；出：`budget_control_mode`、`mode_version`、`project_status`（`ACTIVE`/`ARCHIVED`）、`has_active_account`（仅 `FORMAL_BUDGET`）、`account_kind`、`active_reservation_count`、`reference_budget_limit`、`warning_percent` 及受财务读权控制的 `L/C/P/R/A` | 撤财务读权仅保留模式名与非金额状态，全量隐藏金额；未授权项目 `403/404` 不泄露存在性 |
| 同模式修改预警/参考配置 | P14 应用服务 | 项目设置页 | `API-03` `PATCH /api/v2/budgets/projects/{id}/settings`（`budgetSettings`） | 强制头：`X-Project-Id`, `Idempotency-Key`；入：`expected_version`（共享 `mode_version`）、`warning_percent`、`reference_budget_limit`（可选，无财务读权禁传） | 归档 `409 PROJECT_ARCHIVED`；版本冲突 `409 VERSION_CONFLICT`；无财务读权禁清空既有 `reference_budget_limit`；无权 `403`（全写审计） |
| 切换项目级管理模式 | P14 应用服务 | 项目设置页（主入口）、`/budgets` 深链 | `API-10`（**V2.6 新增**）`PATCH /api/v2/budgets/projects/{id}/mode` | 强制头：`X-Project-Id`, `Idempotency-Key`；入：`budget_control_mode`、`expected_version`、`change_reason`（降级必填 ≥5 字）、`reference_budget_limit`（可选透传，无财务读权禁传）、`warning_percent`（可选透传）；出：新策略快照与 `mode_version+1` | 归档 `409`；无正式户升强控 `422 BUDGET_ACCOUNT_REQUIRED`；正式户 `A<=0` 升强控 `422 BUDGET_BALANCE_EXHAUSTED`；`R>0/P>0` 降级 `409 ACTIVE_RESERVATIONS_EXIST`；越权/`OPS`/`VIEWER`/审计员 `403`；全写 `AIEV-166` 审计 |
| 模式感知启动前预检 | P14 应用服务 | P02 `FE08` | `API-04` `POST /api/v2/budgets/preflight`（`budgetEstimate`） | 强制头：`X-Project-Id`；出新增：`budget_control_mode`、`reservation_required`、`warning_code`（`PRICE_MISSING_NON_BLOCKING` / `REFERENCE_WARNING_REACHED` / `REFERENCE_THRESHOLD_EXCEEDED`） | `UNMANAGED` 不查价不阻断；`COST_TRACKING_ONLY` 不因额度阻断；`STRICT_BUDGET_CONTROL` 严守 V2.5 阻断（含 `PAUSED_BUDGET`） |
| 模式感知正式启动 | P14 应用服务 | P02 任务编排 | `API-05` `POST /api/v2/budgets/reservations`（`budgetStart`） | 强制头：`X-Project-Id`, `Idempotency-Key`；出：`run_id`、`budget_control_mode`、`account_id`、`reservation_id`（非强控 `null`）、`amount`（非强控 `null`） | 非强控禁冻结 `R`、禁锁账户；强控严守固定锁序与同键回执不变；503 全模式阻断 |
| 模式感知计量入账、P08 与停派 | P14 Worker / Outbox | P08 报告、P02 停派 | `EVT-02 usage.recorded`（EV13）与 `EVT-03a budget.exhausted` | `COST_TRACKING_ONLY`（挂 `TRACKING_ACCOUNT` 或 `FORMAL_BUDGET`）与 `STRICT_BUDGET_CONTROL` 确认入账后发四字段 UUID `EV13`；仅强控 `FORMAL_BUDGET` 首次跨 `A<=0` 发 `EVT-03a` | `UNMANAGED` 禁写凭证/禁发计费 `EV13`、P08 标「不管控·未计价」禁显 `¥0`；`UNPRICED` P08 标「待补价」禁显 `¥0`；`COST_TRACKING_ONLY` 永不发 `EVT-03a`；三模式零设备 `EVT-01`/`EV13` |

### 6.1　`API-10` 模式切换合法 JSON 样例（纯 JSON）

**请求样例（含 `X-Project-Id` + `Idempotency-Key` 头，降级并同步设置参考上限与预警线）**

```json
{
  "budget_control_mode": "COST_TRACKING_ONLY",
  "expected_version": 3,
  "change_reason": "项目已转入常规回归阶段，经预算负责人同意改按仅统计成本执行",
  "reference_budget_limit": "5000.00",
  "warning_percent": 80
}
```

**冲突拒绝样例（`409 ACTIVE_RESERVATIONS_EXIST`）**

```json
{
  "code": "ACTIVE_RESERVATIONS_EXIST",
  "message": "当前项目存在 1 笔在途预留（未用预留 ¥600.00），请等待运行结束或取消核清后再降级管控模式。",
  "details": {
    "project_id": "PRJ-ENT",
    "current_mode": "STRICT_BUDGET_CONTROL",
    "active_reservation_count": 1
  }
}
```

> 注：当调用者无财务读权时，`message` 与 `details` 中绝不返回任何金额数字（仅返回在途运行数量与非金额阻断原因）。

---

## 7　性能、安全与异常处理

| 维度 | 负载或前提 | 可验证要求与来源 | 失败处置 | 证据或 AC |
|---|---|---|---|---|
| **权限、职责分离与跨项目隔离** | 5 合成身份 + `OPS`/`VIEWER` + 三维度实时撤权 | 遵循 D-02 与 `AC-V2-10`；局部授权平台管理员仅见 `PRJ-CAR` 且禁见单价配置台；撤财务读权保留模式名但全量遮蔽金额且保存预警线**绝不清空既有参考上限**（刷新持久）；物理台架 `HIL-03` 跨项目显示 `LEASED_OTHER` 不泄露占用方 | 越权返回 `403` 或隐藏存在性 `404`；切身份/撤权即清提示与缓存 | `AC-V2-10`、`AC-V2-21` |
| **并发与防重** | 同项目同时提交 `API-03` / `API-10` | 共享 `mode_version` CAS 仅一次成功，另一请求返回 `409 VERSION_CONFLICT`；同 `Idempotency-Key` 重试返原快照 | 保留草稿提示刷新，写拒绝审计 | `AC-V2-19`、`AC-V2-20` |
| **审计可追溯（`AIEV-166`）** | 每次模式/预警写入成功及全部被拒（`403`/`409`/`422`） | 必须写入只追加 `ops.audit_event` 并在当前项目审计历史表按 `project_id` 独立展示 | 审计写入失败与主事务同回滚 | `AC-V2-15`、`AC-V2-20` |
| **响应式与无障碍** | `320 / 768 / 820 / 1024 / 1280 / 1440 px` 六视口 | 全视口横向溢出 `0 px`；桌面端视图 2 顶栏项目选择器单行紧凑对齐；键盘 Tab/Esc/Enter 可操作原型弹窗及 PRD HTML SVG 放大弹窗，且 `Esc` 关闭后焦点均精确回归原触发元素 | 窄屏卡片自动单列折叠 | `AC-V2-15`、`AC-V2-22` |

### 7.1　新增与复用错误码对照

| 错误码与 HTTP 状态 | 业务触发条件 | 默认中文提示 | 用户下一步 | 保留与清除 | 页面与 AC |
|---|---|---|---|---|---|
| `422 BUDGET_ACCOUNT_REQUIRED` | 拟切换至 `STRICT_BUDGET_CONTROL`，但项目尚无有效正式预算账户 `FORMAL_BUDGET`（仅 `TRACKING_ACCOUNT` 不算）或 `L <= 0` / 计费周期无效 | 「该项目尚未开通有效正式预算账户，无法启用强制预算管控。请先凭立项与预算批文完成项目开户。」 | 完成正式开户或暂选「仅统计成本」 | 保留原模式，写拒绝审计 | 项目设置页 / `AC-V2-19` |
| `422 BUDGET_BALANCE_EXHAUSTED` | 拟由非强控切入 `STRICT_BUDGET_CONTROL`，虽有正式账户但当前可用额 `A <= 0` 或已 `stopped=true` | 「当前正式预算账户可用额已耗尽或已停派，暂不可直接切入强制预算管控。请先补充额度或启用新周期账户。」 | 补充预算额度或启用新周期账户 | 保留原模式，不误发 `EVT-03a`，写拒绝审计 | 项目设置页 / `AC-V2-19` |
| `409 PROJECT_ARCHIVED` | 对已归档项目调用 `API-03` / `API-10` / `API-05` | 「该项目已归档，预算模式、预警配置与新任务启动均已锁定为只读。」 | 仅只读查阅历史账本与审计 | 零写入，写拒绝审计 | 全部写入口 / `AC-V2-19/20` |
| `409 ACTIVE_RESERVATIONS_EXIST` | 拟从 `STRICT_BUDGET_CONTROL` 降级，但当前存在活跃预留 `R > 0` 或未决暂计 `P > 0` | 「当前项目仍有在途运行占用预留，为防止账务悬空，暂不可降级。请待运行结束或取消核清后再操作。」 | 待运行结束或取消核清后再试 | 绝不清零预留，无财务读权隐金额，写拒绝审计 | 项目设置页 / `AC-V2-20` |
| `409 VERSION_CONFLICT` | `API-03` 或 `API-10` 传入的 `expected_version` 与服务端当前 `mode_version` 不一致 | 「项目预算配置刚刚被其他人更新，请刷新最新状态后再确认提交。」 | 点击「刷新最新配置」 | 保留草稿不覆写远端，写拒绝审计 | 项目设置页 / `AC-V2-19` |
| `422 CHANGE_REASON_REQUIRED` | 向下放宽/降级管控模式时变更原因为空或去空白后不足 5 字 | 「放宽管控级别属于敏感变更，请填写不少于 5 个字的变更原因。」 | 补全变更原因后重提 | 焦点定位输入框，写拒绝审计 | 项目设置页 / `AC-V2-20` |
| `403 MODE_DOWNGRADE_FORBIDDEN` | 非获权管理员（如项目负责人、成员、`OPS`、`VIEWER` 或只读审计员）尝试降级 | 「当前身份无权放宽该项目预算管控级别，请联系已获本项目授权的平台管理员处理。」 | 联系获权平台管理员 | 零写入，写拒绝审计 | 项目设置页 / `AC-V2-20` |
| `503 BUDGET_SERVICE_UNAVAILABLE` | 预算服务依赖暂时不可用（无法读取模式与余额） | 「预算服务暂时不可用，已暂停模式修改、单价发布与任务派发，请稍后重试。」 | 保留草稿稍后重试 | **全模式 fail-closed 拦截，严禁静默降级为不管控继续付费** | 全部视图 / `AC-V2-22` |

---

## 8　如何验收（完整保留 `AC-V2-01`～`15` 并新增 `AC-V2-16`～`22`）

1. **继承回归**：既有 `AC-V2-01`～`AC-V2-15`（含方案 B 零设备计费、`FE08⑤` 单资源三步门控、`AC-V2-13` 取消核清 700/820、D-01/D-02 权限与三维度撤权）全部保留原编号，并在离线 HTML PRD 与 CSV 矩阵中**逐条独立成行（共 22 行）**可精确检索。
2. **新增验收条款（`AC-V2-16`～`AC-V2-22`）**：

| 验收 ID、优先级、批次 | 给定角色与合成数据 | 当执行 | 则界面与状态 | 写入、禁止副作用和可查证据 |
|---|---|---|---|---|
| `AC-V2-16` · P0 · V2.6 | 项目负责人/项目成员/局部授权平台管理员/只读审计员/`OPS`/`VIEWER`；三项目 `PRJ-EXP`、`PRJ-CAR`、`PRJ-ENT` | 访问「项目设置 → 预算与成本」与「平台管理 → 预算与用量」，互跳并核查项目隔离与单项目审计历史 | 双入口模式与版本完全一致；局部授权平台管理员仅见 `PRJ-CAR`；项目成员不见 `PRJ-ENT`；视图 2 审计历史**仅显示当前项目** | 零跨项目泄露；`OPS`/`VIEWER`/无权深链 `403/404` |
| `AC-V2-17` · P0 · V2.6 | 项目成员；`PRJ-EXP`（`UNMANAGED`）；`TASK-301` 与物理台架 `HIL-03` | 预检、启动、缺价上报 `USG-EXP-01`；`PRJ-EXP` 获租 `HIL-03` 派发后切至 `PRJ-ENT` 核验门控 | 预检/启动零预留且缺价不拦；流水与 P08 标「不管控·未计价」；`PRJ-EXP` 占机时 `PRJ-ENT` 见 `LEASED_OTHER` 且派发计数独立为 `0` | 零计费凭证、零 `EV13`、零 `EVT-03a`、不显 `¥0`；跨项目零串状态 |
| `AC-V2-18` · P0 · V2.6 | 项目成员/项目负责人；`PRJ-CAR`（`COST_TRACKING_ONLY`，参考上限 `¥8,000`，预警线 `80%`，初始 `C=¥6,200`）与未开户 `PRJ-EXP` | ① `PRJ-CAR` 入账 `USG-TOK-25`（`¥250` → `C=¥6,450`，`80.6%`）；② 推高累计至 `¥8,600`（`107.5%`）；③ 测缺单价落 `UNPRICED`；④ 核验未开户 `PRJ-EXP` 切仅统计挂 `TRACKING_ACCOUNT` | ① 达 `80%` 立即变橙色一级预警；② 达 `100%` 变超参考上限二级告警，两次启动均放行；③ 缺价落 `UNPRICED` 不显 `¥0` 并超 24h 告警定价员；④ `TRACKING_ACCOUNT` 落账写 `LED-*` 并发 `EV13` | `R` 恒为 `0`、`EVT-03a` 恒为 `0`、设备费恒为 `0`；`TRACKING_ACCOUNT` 绝不满足 `has_active_account` |
| `AC-V2-19` · P0 · V2.6 | 项目负责人；`PRJ-EXP`（未开户）、`PRJ-CAR`（已开户 `L=10000`）、耗尽正式户（`A<=0`）与已归档项目 | ① `PRJ-EXP` 填参考上限 `5000`/预警 `75%` 切仅统计；② `PRJ-EXP` 拟升强控；③ 正式户 `A<=0` 拟升强控；④ `PRJ-CAR` 升强控；⑤ `API-03` 与 `API-10` 分别带旧 `expected_version` 提交；⑥ 归档项目尝试改配置/切模式 | ① 切换成功且精确落盘 `refLimit=5000, warn=75%`；② `422 BUDGET_ACCOUNT_REQUIRED`；③ `422 BUDGET_BALANCE_EXHAUSTED`；④ 升级成功且按 §4.3 规则收口在途运行；⑤ 两接口均返 `409 VERSION_CONFLICT`；⑥ `409 PROJECT_ARCHIVED` | 历史账本零改动；新正式户不被历史 `TRACKING_ACCOUNT` 成本冲减；每次成功与拒绝写审计 |
| `AC-V2-20` · P0 · V2.6 | 项目负责人、全授权平台管理员、局部授权平台管理员、只读审计员；`PRJ-ENT`（`R=600, P=200`） | ① 负责人/审计员尝试降级；② 全授权平台管理员在 `R=600` 降级；③ 核清 `R=0, P=0` 填 2 字原因；④ 填 ≥5 字原因降级为仅统计或不管控；⑤ 核验历史 `UNPRICED`/`PENDING_AUDIT` 收口 | ① `403`；② `409 ACTIVE_RESERVATIONS_EXIST`；③ `422`；④ 切换成功、历史 `LED-2026-888` 不变；⑤ 历史 `UNPRICED`/`PENDING_AUDIT` 仍按原 `occurred_at` 模式补计收口 | 绝不清零预留；历史 `LED-*` 零改动；全部 `403/409/422` 拒绝均写入审计历史表 |
| `AC-V2-21` · P0 · V2.6 | 项目负责人/项目成员；撤财务读权后修改 `PRJ-CAR`（初始 `refLimit=8000`）预警线 `80→85` 并刷新；撤成员与撤派发权 | 保存预警线、刷新页面、查看全视图/弹窗/流水/日志 | 撤财务读权保存预警线后 **`PRJ-CAR.refLimit` 恒保持 `8000`（零静默抹除）**，且金额全脱敏、刷新持久；撤成员清空项目；撤派发权三模式均拦启动 | 无金额泄露、无静默清数、无越权写入 |
| `AC-V2-22` · P1 · V2.6 | Chrome Playwright；6 视口（`320/768/820/1024/1280/1440px`）+ 六态（含 `503` 测启动/切模式/发单价/P02 确认）+ 键盘焦点 + 存量迁移夹具 | 核验六视口零溢出、1280px 视图 2 顶栏对齐、原型弹窗与 `prd.html` SVG 放大 `Esc` 焦点归位、`prd.html` 逐条搜 `AC-V2-01`～`22`、`503` 全阻断与存量耗尽/到期账户迁移 | 全视口 `0 px` 溢出；`prd.html` 任意单条 AC 命中 ≥1；`Esc` 关闭后焦点回原触发元素；`503` 禁发单价/禁启动/禁派发；存量含 `EXHAUSTED`/到期全部历史已开户项目均回填强控 | 严禁 `503` 静默降级；迁移须过 `INIT-01`～`08` 双路径验证 |

---

## 附录 A　已批准裁决结论汇总（2026-12-28 龙海燕已批准全按推荐执行）

| 编号 | 已批准按推荐执行问题 | 推荐方案（本版原型默认） | 备选方案 | 影响范围 | 决策人 | 当前状态 |
|---|---|---|---|---|---|---|
| **`DEC-P14-04`** | 模型 Token 单价是否升级为「供应商 + 模型 + 输入/输出 Token」分价 | **拆分至 V2.6.1 独立交付**，本轮 V2.6 先行落地三模式与无账户落账迁移 | 与三模式在 V2.6 同批合并交付 | `API-08`、单价表迁移、计价引擎、前端单价台 | 龙海燕 | 已批准按推荐执行（评审与 PO 均赞同拆 V2.6.1） |
| **`DEC-P14-05`** | 新建项目（`AIEV-259` ③④⑤）的默认管理模式 | **默认 `COST_TRACKING_ONLY`（仅统计成本）**，无正式户自动建 `TRACKING_ACCOUNT`，并在 `UI-WS-04` 明示“未开户不拦截”、`op065` 开户完成引导切强控 | 备选 A：默认 `UNMANAGED`；备选 B：按项目类型分层默认（正式立项即强控） | 项目创建默认值、`AIEV-259 UI-WS-04` 与 `P-DEC-02` 替代 | 龙海燕 | 已批准按推荐执行 |
| **`DEC-P14-06`** | 「仅统计成本」模式下必需非设备项缺有效单价是否拦截启动 | **启动不阻断**，入账落 `UNPRICED`（流水与 P08 禁显 `¥0`，超 24h 告警定价员），补价后按 `occurred_at` 自动补计（降级后历史 `UNPRICED` 亦收口） | 与强控一致硬拦截启动 | `API-04/05`、`AIEV-259 SW-05/EX-17` 替代 | 龙海燕 | 已批准按推荐执行（评审与 PO 均赞同推荐） |
| **`DEC-P14-07`** | 「向下放宽/降级模式」的权限边界 | **仅获该项目授权的平台管理员可执行**（S1 `SECURITY_ADMIN` / S3 `BUDGET_APPROVER`，遵 `D-02` 与定价/审计互不兼授，必填原因 ≥5 字且 `R=0, P=0`） | 允许本项目负责人直接降级 | `API-10` 鉴权、`AIEV-259 SW-07` 替代 | 龙海燕 | 已批准按推荐执行（评审与 PO 均赞同推荐） |

## 附录 B　上位基线与跨模块影响清单（含 `AIEV-259` 作用域与四条款替代清单）

| 受影响资产 | 精确影响与替代说明 | 当前状态 |
|---|---|---|
| **主 PRD（V1.4-R1 · 只读）** | 已于 2026-12-28 经龙海燕批准确认，主 PRD 增量差异已归档（飞书主 PRD 保持只读） | 已批准确认差异（飞书主稿只读） |
| **GitHub 整体 UI/UX（`hahalong/ai-evaluation-uiux@903d8c2`）** | 已于 PR #28 合并同步至 `main`：① 项目设置域新增「预算与成本」三模式配置页；② `/budgets`（FE17）与 `FE08` 预检/门控卡片补齐三模式差异态 | 已随 PR #28 合并上线 |
| **`AIEV-259`（空间、项目与评测对象 `V1.19-draft`）** | **1. 作用域硬边界**：`budget_control_mode` 仅覆盖项目级作用域（③ 已关联项目、④ 待关联独立项目、⑤ 企业评测中心选型项目）；**绝不改变** ① 个人探索（12 元）与 ② 部门未立项探索（38 元）独立探索池（受 `BLK-01`/`DEC-01/P-DEC-01` 管控）。<br>**2. 四条款同步替代清单（获龙海燕终审批准本案后生效）**：<br>- **`P-DEC-02`**：项目级 ③④⑤ 由“凡真实计费即强控”替代为三模式分级策略（`DEC-P14-05/07`）；<br>- **`SW-07`**：由“S1～S3 不可关闭”替代为项目级按模式生效（强控严守预留与停新，受控降级须管理员+填因+`R=0,P=0`+审计，且 `503` 全模式 fail-closed 禁降级继续付费）；<br>- **`SW-05`**：由“全量缺价阻断”替代为强控硬阻断、仅统计成本按 `DEC-P14-06` 落 `UNPRICED` 待补计（禁显 `¥0`、超 24h 告警）、不管控不查价；<br>- **`EX-17`**：同步明确 `503` 覆盖全部三模式（无法核验模式时统一阻断留草稿），缺单价阻断按模式区分。<br>**3. 界面衔接**：`UI-WS-04` 建项/外部登记页明示默认模式与未开户不拦截提示，`op065` 开户后引导升级强控；`E-SP-04a/04b` 归档项目统一触发 `409 PROJECT_ARCHIVED`。 | 待本案终审后交 PO 在 `AIEV-259` 下一修订同步更新 |
| **已集成业务代码（`ai-evaluation-platform@34f8422`）** | 当前集成分支已交付强控主体闭环（含 `0022_p14_finance.sql` 与全量 `X-Project-Id` 强制头 OpenAPI）。V2.6 需增量扩展 `project_budget_policy`、`budget_account.account_kind`、存量全量迁移（`INIT-01`～`08`）、`API-10`、`API-03` 共享锁版本及 `API-01/04/05`/Outbox 三模式分支 | 仅需求复验阶段，未启动开发 |

## 附录 C　修订记录与 R1→R2 缺陷闭环索引

- **操作映射表**：见同版 `P14_V2.6-R2_operations.csv`（保留 `P14-ACT-01`～`12`，更新 `P14-ACT-03` 与 `P14-ACT-13`～`16`）。
- **验收追溯矩阵**：见同版 `P14_V2.6-R2_acceptance.csv`（22 条全量独立展开 `AC-V2-01`～`22`）。
- **修订流水**：
  - `2026-12-26` · `V2.5-R4-Decisions`（`AIEV-16` / `AIEV-254`）：落实 12-23 方案 B 与 D-01/D-02 裁决，合入三仓集成分支。
  - `2026-12-27` · `V2.6-R1-draft`：初版细化三种项目级管理模式、双入口联动、6 条切换边与离线高保真原型。
  - `2026-12-27` · **`V2.6-R2`（本版）**：完整闭环主审 `REV-P14-01`～`08` 与 PO `P0-1/2`、`P1-1~4`、`P2-1`：① 定义 `TRACKING_ACCOUNT` vs `FORMAL_BUDGET` 落账模型、存量全量（含 `EXHAUSTED`/到期）迁移、升级强控 `A<=0`（`422 BUDGET_BALANCE_EXHAUSTED`）与零预留在途晚到收口；② 划清 `AIEV-259` ③④⑤ 作用域与 ①② 探索池边界并列明 `P-DEC-02`/`SW-05`/`SW-07`/`EX-17` 四条款替代清单；③ 修复原型撤财务读权误清参考上限、切换模式丢弃表单参数、`API-03` 缺 CAS 乐观锁、`403/409/422` 漏写审计、`503` 漏拦单价发布/P02 确认、`FE08⑤` 物理台架跨项目串状态与 `PRJ-ENT` 耗尽预检态、视图 2 审计历史跨项目混显、80% 参考预警未生效及桌面端选择器换行；④ 补全已归档 `409 PROJECT_ARCHIVED`、降级后 `UNPRICED` 收口与 24h 告警、`OPS`/`VIEWER`/三阶段角色与 `D-02` 映射、`ai-evaluation-platform@34f8422` 基线与 `X-Project-Id` OpenAPI 对齐；⑤ 全量展开离线 HTML PRD 缺失章节与全部 22 条独立 AC 行，并修复 SVG 放大 `Esc` 焦点归位。
