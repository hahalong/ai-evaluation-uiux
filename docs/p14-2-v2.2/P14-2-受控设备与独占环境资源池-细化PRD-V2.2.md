# P14-2 受控设备与独占环境资源池｜细化 PRD（V2.2-slim · 4.30 减法终版）

## 1. 模块定位与核心设计概览

### 1.1 本模块主要解决什么问题

在 AI 评测平台接入**共享物理台架（如车机域控真机）、独占网页账号及单机仿真环境**后，多项目与多评测任务并发执行面临四类核心风险，本模块专门解决这些问题：

1. **多项目并发争抢撞车**：不同项目通过各自别名同时派发任务到同一台物理设备或独占账号，导致测试互相覆盖、结果作废。
2. **脏环境跨任务污染**：新接入设备未核验、或上一任务未彻底复位/注销（尤其是网页账号浏览器缓存与服务端会话残留），直接回池给下一任务造成评测失真。
3. **清理自验与迟到失败误伤**：原执行持有人自行宣称“已清理”、或旧租约的迟到失败回调把已经合法分配给新持有人的设备错误隔离。
4. **旧 Worker 失联重连脑裂**：执行器断网超时被换代收回设备后又重新上线，携旧凭证继续写入结果或操作设备，破坏当前租约。

### 1.2 在整个系统中的位置与跨模块关系

P14-2 位于评测平台的**「任务编排派发（P02）↔ 底层受控物理/沙箱环境」之间**，沿用 `P14 / dispatch` 作为受控资源状态的唯一底层写入归属：

- **上游承接 P02（编排）与 P14-1（预算与成本）**：`FE08⑤` 派发时先经 P14-1 三模式预检与权限校验，再向 P14-2 申请单资源租约，最后经 P02 `A8-07` 提交点原子确认 `0→1`；V1 严格遵循设备零计费，绝不把预算管控与物理隔离混为一谈。
- **下游协同 P15-1/P15-2（运维与告警）、P01（环境资产）与 P08（证据）**：受控台架绑定 P01 固定版本环境资产，独立复位与双侧清理依赖 P08 不可变证据，运维复位与单台隔离复用 P15-1 `op044/op045`，仅在实际复位或双侧清理失败时向 P15-2 发射 `RESOURCE_RESET_FAILED`（属高危 3 类强举证告警）且严格分离“关闭告警”与“资源复位”。

> **图 1｜P14-2（AIEV-163）受控设备与独占环境资源池全景关系与跨模块边界图**（离线图文版内嵌高清矢量 SVG）：展示本模块在前端治理（FE18 / FE08⑤）、应用仓 dispatch 唯一写核与 P02 编排、P14-1 三模式预算、P15 运维告警、P01 资产、P08 证据及外部受控实体之间的职责边界。

### 1.3 核心设计简要介绍（4.30 极简必留底座）

1. **登记先隔离 + 三态八移状态机（`D1.2` 代次规则）**：资源仅有 `QUARANTINED / AVAILABLE / LEASED` 三态；新登记必先落 `QUARANTINED(epoch=1)`，经独立核验复位（`T8`）才可入池。物理 `epoch` **仅在 `T2` 授租与 `T8` 复位放行时 `+1`**，`T5 / T6 / T7` 保原代次（并发 CAS 用 `row_version`，空窗期靠当前占用指针 + 租约态拒旧）。
2. **两级归属 + 受管物理规范行跨项目互斥 + `LEASED_OTHER` 脱敏**：保留 `PROJECT_PRIVATE`（评测负责人/成员自助登记自用，严格隔离于本项目）与 `SHARED_POOL`（运维统一纳管跨项目共享）；物理设备不分归属一律做全局物理规范键唯一性查重（冲突 `409`）；自动 `op049` 与人工 `op085` 共用物理行锁与唯一活动占用（恒 `≤1`），跨项目占用仅经受限 Port 投影 `LEASED_OTHER`。
3. **单资源（0/1）三步派发门控（4.30 去重排期与独立队列）**：单次工作最多占 1 项独占资源（多台预检直阻）；4.30 用外部共享日历 + 平台硬互斥替代重排期与独立 FIFO 队列表（覆写原 `D1.1` 延至 V1.1），**保留 P02 既有作业队列使自动化 Worker 仍可自动轮询 `op049`（`204` 退避重试）**，人工 `op085` 冲突返 `409`；派发提交点经 `A8-07` `dispatch_fence_version` 原子确认 `0→1`。
4. **双入口统一 `dispatch` 结算事务 + 网页双侧清理**：正式 `op108`（严禁原持有人/提交者/Worker 核验）与内部 `op064`（验证/试评及正式签票兼容）共用唯一 `dispatch` 结算事务，锁内原子核验 7 项，错代/旧修订仅拒写审计绝不触发 `T6` 误伤新持有人；独占网页账号必须同时核验 `browser_closed` 与 `session_cleared`，全链路零 Cookie/口令/原文落盘。
5. **全写 Fencing 防脑裂 + 复用租约表零计费**：所有 Worker 写接口核验当前绑定与代次并分状态码断言（`401/403/409`）；人工 `op085` 单次 TTL 放宽至 **2–4h**（砍 `op111` 延签与人工 `T4`），失权、到期或本人提前终止（`op087 FAILED/CANCELLED`）均直走 `T6` 隔离；直接复用 `dispatch.resource_lease` 记录原始 UTC 时段（砍独立 `resource_usage_log` 表延至 V2，失联隔离 `ended_at` 留 `null` 且 `T8` 不回填），设备 `EVT-01 / 账单 / EV13` 恒为 `0`。

---

## 2. 受控设备分类登记规则、角色权限与跨模块衔接

### 2.1 受控设备分类与分类型详细登记要求及规则

#### 1. 两级归属模型（2026-12-29 最终裁决保留 · 3 份 OpenAPI 合同增量明列）

为兼顾“评测团队自备台架免运维自助登记”的灵活性与“多项目共享台架绝对隔离安全”的底线，4.30 明确保留受控资源两级归属，并将需同步给后端的 **3 份 OpenAPI 合同增量** 集中声明如下：
- **合同增量 #1（`op066`）**：在现行封闭 4 字段请求体基础上扩展 **`ownership_scope`（`PROJECT_PRIVATE | SHARED_POOL`）**，放开本项目 `EVALUATOR` 登记 `PROJECT_PRIVATE`；
- **合同增量 #2（`op044 kind=RESET`）**：对本项目 `PROJECT_PRIVATE` 的首放（`T1→T8`）与隔离后复位（`T6/T7→T8`）放开给本项目 `EVALUATOR` 调用（触发 `eval_control` 自动脚本产出 `platform.reset` 证据）；
- **合同增量 #3（`op045`）**：允许发起 `PROJECT_PRIVATE` 复位的本项目 `EVALUATOR` 查询本人发起的操作作业状态（他人作业与异项目统一 `404`）。

| 归属级别 | 允许登记主体 | 可见与调度范围 | 首次放行与隔离后复位可执行契约（唯一入口 `op044 RESET`） |
|---|---|---|---|
| **项目私有 / 自用设备**（`PROJECT_PRIVATE`） | **评测负责人 / 获项目授权的评测成员（`EVALUATOR`）**、`TECHNICAL` | **严格限于本项目内部可见与使用**，绝不进入跨项目共享池，不会影响其他项目（异项目列表不可见、直调返 `404`）；仍须做全局物理规范键唯一性查重防与共享池撞机 | 登记后落 `QUARANTINED(epoch=1)`。**首次放行（`T1→T8`）与隔离后复位（`T6/T7→T8`）唯一入口为 `op044(kind=RESET)`**：服务端从已绑定的 P01 `environment` 与受控 `connector` 解析复位脚本与 `initial_state_hash`，由 `eval_control` 独立资源分支在事务外运行自动连通与初态核验脚本并写入 `platform.reset` 独立证据（`COMPLETE`）后执行 `CT28.2 T8(epoch+1)`。试评/内部自测任务清理可接受自动脚本产出的 `platform.reset`；**正式对外签认任务清理仍严格走 `op108` 严禁原执行持有人/提交者自验** |
| **跨项目共享设备**（`SHARED_POOL`） | **仅 `TECHNICAL`（技术运维 / 平台管理员）** | 经受管物理规范键映射，按授权别名跨项目互斥共享（他项目仅见 `LEASED_OTHER` 且不可写） | 必须校验全局物理规范键与完整三证，首次放行与隔离后复位**仅允许 `TECHNICAL` / 可选兜底 `SECURITY_ADMIN` 调 `op044(kind=RESET)`** 并经独立复位证据 `CT28.2 T8(epoch+1)` 放行 |

#### 2. 三类受控设备 / 独占环境详细登记要求与专属规则（收口为 3 类登记、2 套后端行为）

> **4.30 精简裁决（`CUT-P142-06`）**：取消独立的第 4 类 `SNAPSHOT_DATASTORE`（独占测试数据源/快照库必依附宿主机，数据回灌/快照重载校验直接并入宿主 `environment` 资产的 `reset_checks` 复位检查项）；4.30 登记分类收口为 **3 类**，后端运行时收口为 **2 套行为（通用独占设备 + 独占浏览器沙箱）**。
>
> **三类设备公共登记硬规则（`op066` 必检）**：
> - 请求体 `environment_ref` 必须指向 P01 `registry.asset` 中状态为 **`PUBLISHED`** 且 `kind = "environment"` 的精确版本（`id + version + content_hash`），严禁引用草稿或“始终取最新”；若下拉框暂无已发布版本，引导用户**新标签页跳转 P01 资产库（`/assets?asset_kind=environment`）新建并发布**，回来点「刷新环境列表」即可选中（不内嵌 P01 写链路，`CUT-P142-05`）。
> - **严禁在 `capabilities` 中塞入自证声明**（如自称 `"reset_verified": true`），亦**严禁提交明文密码、Token、私钥或 Cookie**；隔离能力、旧指令阻断与初态复位三证必须由服务端从受管库存、连接器配置与固定 `environment` 资产版本解析核验。
> - `resource_key` 在项目内唯一；**所有可识别物理身份的设备（至少 `PHYSICAL_BENCH`，不分 `PROJECT_PRIVATE` 或 `SHARED_POOL`）一律在服务端执行全局物理规范键唯一性校验**，严禁将同一台物理设备同时登记为项目私有与跨项目共享，或在两个项目分别私有登记（冲突返 `409 RESOURCE_CONFLICT`）；同键同内容重放幂等返原资源，同键异内容返 `409 RESOURCE_CONFLICT`。
> - 所有类型登记 `201` 后均强制落 **`QUARANTINED（epoch=1）`** 并仅写入登记事件（不提前生成隔离号 `isolation_id`），未经首次 `op044(kind=RESET)` → `T8` 核验绝不可领取。

##### ① 物理硬件台架 / 车机域控真机（`PHYSICAL_BENCH` · 通用独占设备行为）
| 规格维度 | 详细登记要求与运行规则 |
|---|---|
| **适用对象与默认归属** | 车机域控台架、HIL 硬件在环台架、实车采集终端、专用物理工装；**跨项目共用默认 `SHARED_POOL`（仅 `TECHNICAL` 可登记）**，实验室单项目专属桌面台架可按 `PROJECT_PRIVATE` 由评测负责人/授权成员自助登记 |
| **必填登记与受管解析项** | 物理唯一序列号/资产编号（`resource_key` → 共享池映射受管物理规范键）、固定 `environment` `VersionRef`（含 `isolation_policy / lease_policy / reset_checks`，如需绑定基准快照库则将快照重载校验写入 `reset_checks`）、受管接入网关与 `connector` ID、硬件断电/刷机/恢复出厂复位脚本引用、基准初态校验哈希（`initial_state_hash`）、能力标签（如 `npu_int4 / can_bus / thermal_probe`） |
| **接入与协议链** | Worker 经固定版本 `adapter`（gRPC / ADB / CAN / 串口网关协议）通过受控 `connector` 触达台架网关；网关负责在数据库事务外阻断旧控制指令并转发新 `(lease_id, epoch, generation)` |
| **首次放行（`T1→T8`）准入检查** | ① 网关接管在线且旧控制指令阻断生效；② 执行一次完整断电/刷机或出厂复位脚本；③ 实测健康探活通过且重算 `initial_state_hash` 与登记值一致，写入晚于 `T1` 的 `platform.reset` 独立证据后 `T8(epoch: 1→2)` 放行 |
| **并发互斥与租约参数** | 4.30 统一采用**跨项目物理硬互斥（活跃占用恒 `≤1`）+ 外部共享日历协调**（不建排期校验与独立 FIFO 队列）；自动化 Worker 通过 P02 既有作业队列轮询 `op049`（占用期返 `204` 退避重试），人工 `op085` 冲突返 `409`；人工单次 TTL 放宽至 **2–4h**，自动任务按 `heartbeat_interval_ms`（`T/3`）续租、停新默认清理截止 `60s` |
| **清理判据与异常兜底** | 归还须经独立复位重算 `initial_state_hash` 匹配并写入 `platform.reset`（正式任务经 `op108` 独立核验禁自验）；心跳超时、复位失败、哈希失配或断连一律直走 `T6` 隔离（保原 `epoch`、落 `isolation_id`、`ended_at` 留 `null`），绝不自动回空闲 |

##### ② 独占网页账号 + 浏览器沙箱（`BROWSER_SANDBOX` · 独占浏览器沙箱行为）
| 规格维度 | 详细登记要求与运行规则 |
|---|---|
| **适用对象与默认归属** | 需要独立登录态的第三方/竞品 Web 应用账号、带租户会话状态的浏览器评测环境；支持 `PROJECT_PRIVATE`（评测负责人/授权成员自助登记）与 `SHARED_POOL`（运维统一纳管） |
| **必填登记与受管解析项** | 账号逻辑别名（`resource_key`，**严禁包含真实用户名/明文密码/Cookie**）、受管密钥库凭据引用 ID（仅在受控 `connector` 运行时注入，查询接口零回显）、固定浏览器镜像 `environment` `VersionRef`、**双侧清理钩子**（① 浏览器上下文/缓存销毁脚本；② 服务端租户会话注销 Webhook/API 端点）、初态未登录页洁净特征哈希 |
| **接入与协议链** | Worker 装载固定版本 WebDriver/Playwright `adapter` 驱动隔离浏览器容器，并通过受控 `connector` 注入凭据或调用租户注销接口；全链路禁止明文日志打印 Cookie、Session ID 或认证头 |
| **首次放行（`T1→T8`）准入检查** | ① 浏览器沙箱镜像可启动且出网符合 `egress_policy`；② 实测调用一次“浏览器销毁 + 租户服务端注销”双侧钩子均返回成功；③ 启动洁净页确认无残留登录态并匹配初态特征后，写入 `platform.reset` 证据经 `T8` 放行（私有自用支持自动脚本首放） |
| **并发互斥与租约参数** | 与物理台架共用跨项目硬互斥（`≤1`）与 P02 作业队列自动轮询（`op049`）；支持单任务 `0/1` 独占与有界心跳续租 |
| **清理判据与隐私红线** | 复用 `verified_reset` 强检同轮 **`browser_closed = true` + `session_cleared = true` 双侧均清**：持租归还缺任一侧、残留或超时直接 `T6` 隔离并按 `resource:{id}:iso:{iso_id}` 发一次 `RESOURCE_RESET_FAILED`；已隔离复位须双侧通过走 `T8(epoch+1)`；**严禁采集、落盘或展示 Cookie、口令及网页原文** |

##### ③ 单机独占仿真环境 / 专用容器实例（`SIMULATION_ENV` · 通用独占设备行为）
| 规格维度 | 详细登记要求与运行规则 |
|---|---|
| **适用对象与默认归属** | 不可并发写状态的车端闭环仿真器（对接 P01 `simulator` 资产）、独占 GPU 推理容器、独占中间件沙箱及自带独占快照库的打包仿真实例；支持 `PROJECT_PRIVATE` 与 `SHARED_POOL` |
| **必填登记与受管解析项** | 实例唯一标识（`resource_key`）、固定镜像/环境 `environment` `VersionRef`（可关联固定版本 `simulator / replay` 资产并将数据快照重载校验写入 `reset_checks`）、受控 `connector` 端点、快照回滚或容器销毁重建脚本引用、初态校验哈希、并发槽位上限（**强制锁定为 `1`**） |
| **接入与协议链** | Worker 经固定版本仿真 `adapter` 通过 `connector` 驱动仿真控制面；容器编排/重建动作一律在数据库事务外异步执行，取租前重验在线快照 |
| **首次放行（`T1→T8`）准入检查** | ① 容器/仿真进程健康探活通过；② 验证一次快照回滚/数据重载或干净重建脚本可在超时阈值内恢复到基准快照；③ 初态校验哈希匹配并落 `platform.reset` 证据后 `T8` 放行 |
| **并发互斥与租约参数** | 共用物理硬互斥（`≤1`）与 P02 作业队列自动轮询（`op049`）；自动任务沿用 `T/3` 心跳与 `T4` 固定清理截止（默认 `60s`），人工任务单次 TTL `2–4h` |
| **清理判据与异常兜底** | 任务正常结束或异常/取消退出必须触发快照回滚/数据还原或容器重建并重算初态哈希；若进程僵死、显存未释放或回滚失败，直接 `T6` 隔离并触发 `RESOURCE_RESET_FAILED`，待复位验证通过后再 `T8` 放行 |

### 2.2 角色权限矩阵（4.30 精简角色体系 · 独立 `AUDITOR` 延至 V1.1）

> **角色精简与最小权限原则（2026-12-29 最终裁决）**：
> 1. **`SECURITY_ADMIN`（安全管理员）为可选的平台兜底治理角色**：在 P14-2 中仅承担应急隔离/复位兜底与隔离审计查看，**并非必须单独配岗**——早期可由平台/项目管理员兼任；4.30 不在 `op076` 上为其额外扩展自定义只读投影。
> 2. **独立只读审计员 `AUDITOR` 按 `CUT-P15-02` 裁决整体延至 V1.1**：4.30 全平台通过 `SECURITY_ADMIN` + 数据库层 `P15-AC-PURGE-LOCK`（`REVOKE DELETE/TRUNCATE`）保障合规底线。
> 3. **独立核验底线**：角色名本身**不足以**自动获得 `op108` 清理核验权；`op108` 必须先核项目与对象可见性（越域保留隐藏语义 `404`），再于首调与重放一律排除原持有人、执行提交者、自证者与 Worker（即便兼任管理员亦拒 `403`），仅显式获得本次独立核验授权的主体可执行。

| 系统角色 | 登记 `op066` | 查询 `op076` | 运维处置 `op044` & `op045` | 正式清理核验 `op108` | 内部释放 `op064` | 派发门控 `FE08⑤` |
|---|---|---|---|---|---|---|
| **技术运维**（`TECHNICAL`） | **允许（共享池 `SHARED_POOL` 唯一允许** + 私有设备） | 允许（本授权项目脱敏视图；他项占显 `LEASED_OTHER`） | 允许单台 `ISOLATE` / `RESET`（`op045` 仅仍具授权的原请求人可见，他人 `404`） | 仅在显式获本次独立核验授权且非原持有人/提交者时允许 | 禁止（仅签名 Worker） | 协助处置设备隔离 |
| **安全管理员**（`SECURITY_ADMIN` · **可选平台兜底角色，非必配专岗**） | 禁止（`403`；兼任运维时按 `TECHNICAL` 执行） | 4.30 不扩展 `op076` 独立只读（兼任运维时按 `TECHNICAL`） | 允许兜底复位/隔离（且 `op045` 可见本项目他人作业） | 仅在显式获本次独立核验授权且非原持有人/提交者时允许（**勿默认放开全部**） | 禁止 | 查看隔离审计 |
| **评测负责人 / 授权成员**（`EVALUATOR`） | **允许自助登记本项目私有设备 `PROJECT_PRIVATE`**（登记共享池 `SHARED_POOL` 返 `403`） | 允许（本授权项目脱敏视图；他项占显 `LEASED_OTHER`；他项目私有设备不可见） | `SHARED_POOL` 调 `op044` 禁写 `403`；**合同增量 #2/#3：仅对本项目 `PROJECT_PRIVATE` 允许调 `op044(kind=RESET)` 触发自动连通/初态脚本首放与隔离后复位（且 `op045` 仅可见本人发起的作业，他人与异项目 `404`）** | 仅独立第三方且获本次核验授权者（**原持有人/人工受派人/提交者自验必 `403`**，勿默认放开全部） | 禁止 | **主责**三步门控派发与人工启动 `op085` |
| **执行器 Worker**（签名 `X-Work-Grant`） | 禁止 | 禁止（走 `op049` 领取） | 禁止 | **严格禁止调用 `op108`（`403`）** | **允许**（验证/试评及达标正式签票兼容） | 无界面 |

### 2.3 跨模块依赖、P01 资产、P08 证据与 Worker/执行器/适配器精确关系（图 2）

> **图 2｜P14-2 与 P01 资产、P08 证据及 Worker / Executor / Adapter / Connector 精确协作关系图**（离线图文版内嵌高清矢量 SVG）：逐一厘清 P14-2 具体依赖哪些 P01 资产（environment/executor/adapter/connector）、具体读写哪些 P08 证据（platform.reset/platform.vacant/cleanup_evidence_ids/resolution_evidence_refs，不生 EV13），以及 Worker、执行器、适配器、连接器的四层运行时分工。

#### 1. 与 P01 资产库（`registry.asset`）的精确引用关系（到底用到哪些资产？）

| P01 具体资产类型 | 现行 Schema 关键字段 | 与 P14-2 的精确关系与强制校验 | 明确不耦合的边界 |
|---|---|---|---|
| **`environment`（环境资产 · 强绑定）** | `resource_kind`、`isolation_policy`、`egress_policy`、`lease_policy`、`reset_checks` | **`op066` 登记必绑已发布（`PUBLISHED`）固定 `VersionRef`**；受控设备是该环境资产下的具体独占实例；单次 `ttl_seconds`、清理截止与复位/快照重载检查项均从该固定版本读取；缺已发布版本时新标签跳转 P01 `/assets` 新建发布并返回刷新（不内嵌写链路） | 严禁引用草稿或“始终取最新”；修改环境资产需发布新版本，不静默改在途租约 |
| **`executor`（执行器资产 · 决定是否要设备）** | `implementation_ref`、`lifecycle_capabilities`、`supported_access`、`environment_ref`、`qualification_ref` | 任务冻结时 P02 依据 **`executor.environment_ref`** 判定是否需要受控资源及需要哪一版环境；`dispatch` 据此在 `AVAILABLE` 池中匹配同 `environment_version_id` 的受控设备 | 执行器只编排任务生命周期（准备/执行/取消/触发清理钩子），**不直接写 `dispatch` 资源表** |
| **`adapter`（协议适配器资产 · 翻译设备协议）** | `protocol`、`request_mapping`、`result_mapping`、`state_mapping`、`capabilities`、`implementation_ref` | Worker 领取工作（`op049`）时，`worker_work.py` **强校验 Worker 声明的 `adapter` 版本与工作绑定的不可变 `adapter VersionRef` 完全一致**（失配 `409 WORK_SCOPE`）；运行期由适配器把评测请求翻译为具体设备协议（gRPC/HTTP/WebDriver/ADB/CAN） | `dispatch` 控制面完全不感知具体设备协议；适配器严禁采集落盘 Cookie/口令/网页原文 |
| **`connector`（受控接入连接器 · 端点与脱敏凭据）** | `protocol`、`destination_ref`、`readiness`、`validation_refs` | 承载受控设备的逻辑接入端点与受管密钥库凭据引用，供 Worker/Adapter 触达台架网关、浏览器沙箱或租户注销接口，并承担事务外健康探活与旧指令阻断 | `op076` 查询严格脱敏，**零明文密码/Token/私钥返回** |
| **`simulator` / `replay`（仿真器/回放源）** | 固定版本镜像或快照引用 | 若需独占运行或会被写脏状态，直接通过宿主 `environment` 打包为 `SIMULATION_ENV` / `PHYSICAL_BENCH` 并在 `reset_checks` 配置数据快照还原校验（4.30 不单设第 4 类设备） | 纯无状态只读 `dataset / metric / scorer / baseline` 不进入 P14-2 资源池，仅由 Worker 在 `bundle` 中只读消费 |

#### 2. 与 P08 证据库（`evidence.record`）的精确读写关系（到底用到哪些证据？）

| P08 具体证据类型 / 命名空间 | 关键结构与校验口径 | 生产方 | P14-2 消费环节与硬守卫 |
|---|---|---|---|
| **`platform.reset`（复位与初态健康证据）** | `source_namespace = "platform.reset"`、`completeness = COMPLETE`、`occurred_at`、`actual`（实测 `initial_state_hash`、健康状态；网页类必含同轮 `browser_closed=true` 与 `session_cleared=true`） | 受管网关 / 独立复位脚本 / 独立核验人 | **3 处强消费**：① 首次放行 `T1→T8`（必须晚于登记事件）；② 持租归还 `T5`（`op108` / `op087` / `op064`）；③ 隔离后复位 `T8`（必须晚于本次 `isolation_id`，旧证一律拒收） |
| **`platform.vacant`（无占用空载证据）** | `source_namespace = "platform.vacant"`、`actual.occupied = false` | 平台空载探活核验 | 仅在**无活跃租约**且附该证据时，`op108` 才允许提交 `NOT_APPLICABLE` 免清理（仍占环境返 `409`） |
| **验证/试评清理证据（`VALIDATION / PILOT`）** | `evidence.record` 须 `completeness = COMPLETE` 且 `evidence.context` 严格归属同一 `validation_id / pilot_id`（保留 `VersionRef` 与清单 ID） | 独立验证/试评 Worker | 由 `op064` 消费结算 `T5/T6`，杜绝跨单借证洗白 |
| **人工执行双证据组（`op087`）** | `evidence_ids`（评测业务采集产物）与 `cleanup_evidence_ids`（设备复位清理证据）两字段严格分开 | 人工操作员 + 独立复位/核验 | `evidence_ids` 供 P08 评判；**仅 `cleanup_evidence_ids` 供 P14-2 放租核验**，严禁拿业务采集产物冒充设备已复位 |
| **告警结案证据（`op144` `resolution_evidence_refs`）** | 指向同项目、同故障且有效 `availability` 的**本次 `T8` 复位成功 `evidence.record`（`ProjectionRef`）** | `T8` 独立复位成功后落盘 | `RESOURCE_RESET_FAILED` 属 P15-2 高危 3 类强举证告警，供 `op144` 独立结案（缺本次 `T8` 证据拒关，`op144` 结案不改资源态与 `epoch`） |
| **计费成本证据 `EV13`（明确零生成）** | — | 仅由 P14-1 针对非设备用量生成 | **V1 方案 B 红线**：P14-2 受控设备绝不触发 `EVT-01`、绝不生成 `EV13` 计费证据 |

#### 3. 与实际执行的 `Worker`、执行器（`Executor`）、适配器（`Adapter`）、连接器（`Connector`）的四层职责关系

| 运行层级 | 唯一核心职责 | 持有与校验的关键凭证 | 与 P14-2（`dispatch`）的接口边界 |
|---|---|---|---|
| **① P14-2 `dispatch` 控制面** | 管“谁在何时独占哪台设备”、三态八移、物理互斥锁、代次 Fencing 与租约时段 | 物理行锁、`epoch`、`row_version`、`isolation_id` | **唯一可修改资源与租约表**；不连硬件、不跑用例、不解析设备协议 |
| **② `Worker` 托管进程** | 按 `pool + build_digest + capabilities` 领活、守护租约心跳、执行控制指令与上报回执 | 签名 `X-Work-Grant`、`lease_token`、`generation`、`work_epoch`、`resource_grants(≤1)` | 调 `op049` 领 `bundle + resource_grants`（占用期返 `204` 退避轮询）；按 `T/3` 调 `op050` 同事务续租并听 `control.action(CANCEL/ISOLATE)`；调 `op061/062/064/088/106` 上报结果（旧代次全写返 `401/403/409`） |
| **③ `Executor` 执行器** | 按 `bundle.executor_ref` 装载，编排单次评测的执行生命周期（准备 → 跑用例 → 采样 → 取消中断 → 调清理钩子） | 固定 `executor` 与 `environment_ref` 版本上下文 | 只通过 Worker 与受控通道工作，收停新指令立即停发新用例并触发清理钩子，**绝不直写数据库资源态** |
| **④ `Adapter` 适配器 & `Connector` 连接器** | `Adapter` 按不可变版本翻译业务协议（HTTP/gRPC/WebDriver/ADB/CAN）；`Connector` 持有受控端点与脱敏凭据引用、执行事务外探活与网关阻旧 | 不可变 `adapter VersionRef`、受管密钥库凭据引用（内存注入不落盘） | 直接调起并驱动底层三类受控设备，把设备原始返回与初态哈希/双侧注销结果映射为结构化观测与 P08 证据 |

#### 4. 与上游编排/预算及下游告警/分期的五大衔接硬契约

1. **与 P14-1（V2.6-R2 三模式预算）**：
   - `API-04` 预检、`API-05` 启动。`UNMANAGED` 不计价、`COST_TRACKING_ONLY` 只计非设备成本且参考超线不拦截——**两者均不锁预算账户、不写预留**；`STRICT_BUDGET_CONTROL` 复核有效账户、价格、周期、余额与预留，沿用 `幂等键 → 账户 → 流程` 锁序。
   - 三模式均须核验现权、取消、归档和依赖可用性（`503` 一律不放行）；已覆盖的预留不重复占额。
   - **零设备计费红线（对齐 `AC-V2-22`）**：按设备来源断言，设备触发的 `usage.recorded / EVT-01 / 账单 / EV13` 与预算增量恒为 `0`；模型与人工合法用量照常核算。
2. **与 P15-1（V1.2-slim `op044 / op045 / op107 / op108`）**：
   - 保留 `op044` 项目与幂等头、封闭 4 字段请求体（`kind / scope / reason / expected_version`，无 `request_id`）及服务端 `202 Receipt`。因 P15 的 `REPLAY / RECONCILE` 领取白名单不含 `RESET / ISOLATE`，须在 `eval_control` **显式装配独立资源处理分支**，按原键恢复，先落独立完成证据再报 `SUCCEEDED`（`DRAIN` 延至 V1.1）。
   - `op045` 按 `P15-ACT-04` 仅仍获授权的原请求人（含 `PROJECT_PRIVATE` 发起 `RESET` 的本项目 `EVALUATOR`）或本项目 `SECURITY_ADMIN` 可见，其余 `404`。`op107` 只追加外部真实终态，`op108` 独立验清理；`UNKNOWN` 不重发、未清不放租、不改历史结果。
3. **与 P15-2（V1.2-slim `F121 / op144` 告警协同）**：
   - **严禁把所有 `T6 / T7` 一律映射为 `RESOURCE_RESET_FAILED`**。每次隔离均留 `isolation_id` 与审计；计划 `ISOLATE` 成功不报复位失败；Worker 失联按 `WORKER_HEARTBEAT_LOST` 独立判定；**仅实际复位失败或网页双侧清理失败首次有效事实**发射 `RESOURCE_RESET_FAILED`（`CRITICAL`，属 P15-2 高危 3 类强举证告警），去重键 `resource:{resource_id}:iso:{iso_id}`（重投复用 `source_event_id` 对齐 `SQL:5656–5675`，复发新建关联 `OPEN`）。
   - `op144` 核现权、CAS、原因和同项目同故障有效 `ProjectionRef`，旧单 `RESOLVED` 不变。**严格对齐 `D1.2` 顺序**：缺本次 `T8` 证据调用 `op144` 不能结案；`T8` 成功放行**不改变告警态**（未认领样本保持 `OPEN`，已由 `op143` 认领的保持 `ACKNOWLEDGED`，绝不退回 `OPEN` 亦不自动关警）；另调 `op144` 核权举证结案后资源状态与 `epoch` 均保持不变；旧结案重放不能影响下一次隔离。
4. **与 `AIEV-36`（人工租约与真机分期）**：
   - 4.30 裁剪 `op111` 人工延签与独立提前交权命令（`op111` 维持 `DISABLED` 延至 V1.1），以放宽 `op085` 单次 TTL 至 **2–4h** + 15 分钟到期提醒 + 提前终止直走 `op087(FAILED/CANCELLED) → T6 → T8` 满足人工执行闭环；`op050` 严禁代人工续租。
   - 完整真机断网重连、普通重启保代与恢复切主换代的联合取证归 **V2**（`AC-N08b / AC-N10c / AC-FIX-B06a`），不阻断 V1；P15 自身 4.30 恢复演练仍保留。
5. **与 P02 `A8-07`（`P142-AC23` = 父单 `AC25`）**：
   - P02 经 Port 透传绑定本轮的不透明 `dispatch_fence_version`（预算占额版本、工作 `epoch`、检查点恢复 `op024` 均不能替代）。
   - 顺序：权限预算预检 → 取租但未授权执行 → 派发提交点重读暂停、取消、权限、预算、当前租约与 `dispatch_fence_version`，**原子确认 `0→1`**。失配零派发，未提交回滚，已持租立即 `T4`。暂停使旧确认失效，恢复用新版本重新预检；真实 Port 与时序证据仅阻断本项联调。

---

## 3. 核心业务场景（S1～S7）、详细五泳道流程图与三态八移状态机

### 3.1 详细五泳道全生命周期流程图（图 3 上篇 + 图 4 下篇）

为把从「设备登记 → 首次放行 → 派发门控 → Worker/Executor/Adapter 调起受控设备与续租 → 结束/异常清理与双侧注销 → 统一结算 → 隔离复放与告警独立结案」的每一个环节讲透，将端到端流程拆为**上下两张五泳道细粒度流程图**（均支持点击放大查看）：

- **上篇（图 3）**：聚焦 **人 → 前端/P14-1/P02 → P14-2 `dispatch` → `Worker/Executor/Adapter/Connector` → 受控设备本体**，展示 3 类设备两级归属登记（含跳 P01 刷新）、首次放行、三步门控、物理硬互斥与自动化轮询/人工 2–4h TTL、真实调起设备与自动心跳续租。
- **下篇（图 4）**：聚焦 **人 → `Worker/Executor`/清理脚本 → 受控设备+P08 证据 → P14-2 统一结算核 → P15-2 告警**，展示自动 `T4` vs 人工提前终止/失权直走 `T6`、双侧清理写证、`op108/op064` 锁内 7 项裁决、隔离复放 `T8` 与 `op144` 独立结案。

> **图 3｜详细五泳道流程图（上篇）：设备分类登记 → 首次放行 → 三步门控 → Worker/Executor/Adapter 调起受控设备与续租**（离线图文版内嵌高清矢量 SVG）：逐跳展开从登记（共享池 vs 项目私有）、首次探活放行（T1→T8）、FE08⑤ 三步门控（含 P14-1 预算预检与 P02 A8-07 原子确认），到 Worker 经 Executor/Adapter/Connector 真实调起受控设备并持续心跳续租的完整流程。

> **图 4｜详细五泳道流程图（下篇）：结束/取消/失联 → 受控设备清理与双侧注销 → 统一结算（op108/op064）→ 隔离复放与告警结案**（离线图文版内嵌高清矢量 SVG）：逐跳展开自动任务结束/取消（T4）、人工提前终止（op087）/失权/超时直走 T6 后，设备如何执行复位/网页双侧清理、如何写入 P08 证据、如何在统一 dispatch 结算事务中原子裁决 T5/T6/拒旧，以及隔离后的 T8 放行与 P15 op144 独立结案顺序。

### 3.2 7 大端到端核心业务场景

| 场景 | 触发角色与入口 | 核心流程 | 兜底与不可违背红线 |
|---|---|---|---|
| **S1 · 登记准入** | 共享池：`TECHNICAL`；自用设备：评测负责人/授权成员（`FE18`） | 按 3 类受控设备填规格，下拉选择 P01 已发布 `environment` 版本（缺版本时新标签跳 P01 新建发布并返回刷新），经服务端解析准入项 | 禁在 `capabilities` 塞自证、网页禁明文口令/Cookie；物理规范键全局查重（私有+共享均拦截 `409`）；`201` 仅返 `resource_id/state` 并**必落 `QUARANTINED(epoch=1)`**，共享池经运维 `T8` 放行、自用设备经自动连通+初态脚本 `T8` 放行 |
| **S2 · 跨项目物理互斥** | 项目甲、乙通过不同别名竞争同一共享物理台架 `HIL-03` | 自动 `op049` 与人工 `op085` 共用受管物理行锁与唯一活动占用；4.30 用外部日历协调，自动化 Worker 沿用 P02 作业队列 `op049` 退避轮询（`204`），人工冲突返 `409` | 全平台物理活跃占用恒 `≤1`；项目乙授权别名仅经受限 Port 投影 `LEASED_OTHER` 并清空对方租约引用，零泄露主体/任务/证据；`PROJECT_PRIVATE` 设备绝不跨项目可见 |
| **S3 · 三步门控与去状态机跳配** | 评测负责人在 `FE08⑤` 派发带台架任务 | ① 权限+P14-1 三模式预检 → ② 取单资源租约（未授权执行） → ③ 提交点 `A8-07` 原子确认 `0→1` | `FE08③/⑤` 多设备直阻；预算受限与设备隔离分列；普通保存草稿 + 新标签打开资源台账 + 回来点「重新校验」（无需跨页状态机，`A8-07` 兜底） |
| **S4 · 自动续租与人工 2–4h 租期** | 自动 Worker（`op050`）与人工指派人（`op085 / op087`） | 自动经绑定核物理 `epoch` 同事务有界续期；人工经 `op085` 领 **2–4h** 单次租约，工作台提示倒计时与剩余 15 分钟提醒 | 自动 `T4` 固定清理截止（`min(原到期, 停新+默认60s)`）续期不后移、停新不等心跳；到期无宽限直转隔离；人工砍 `op111` 与人工 `T4`，失权/到期/提前终止（`op087 FAILED/CANCELLED`）均直走 `T6` |
| **S5 · 统一单次清理结算** | 归还/结束/取消后由独立核验或兼容入口结算 | 正式 `op108`（编排只记事实刷屏障）与 `op064`（验证/试评及达标正式签票）共调唯一 `dispatch` 结算事务 | 严禁原持有人/提交者核验；Worker 严禁自验或调用 `op108`（仍可按 §2.2 调用 `op064`）；错代、旧修订、未授权仅拒写审计**绝不触发 `T6` 误伤新持有人**；每份租约至多结算一次 |
| **S6 · 独占网页双侧清理与复位** | 持租归还或已隔离复位 `WEB-07` | 复用 `verified_reset` 同轮核验 `browser_closed` + `session_cleared`；持租清理走 `T5/T6`（保原 `epoch`），已隔离由 `op044 RESET` 走 `T8`（`epoch+1`）或保隔离 | 持租任一侧缺失/残留/超时直走 `T6` 隔离按本次隔离编号去重发一次告警；已隔离复位失败保持 `QUARANTINED` 与原代次且不重复结算旧租约；严禁存网页原文与会话秘密/Cookie |
| **S7 · 失联换代与 Fencing** | 旧 Worker A 失联隔离复位换代授 B 后重连 | 按 `1→2→3→3→4→5` 换代；空窗期靠当前占用指针+租约态拒旧；全写覆盖 `op049/050/061/062/064/088/106` | 按合同分测 `401/403/409` 并入审计；零资源不虚构租约；迟到材料仅核查留痕，零影响新租约 |

### 3.3 三态八移状态机（图 5）与唯一合法迁移矩阵（对齐 D1.2 · `C-02`）

> **图 5｜P14-2（AIEV-163）受控资源三态八移状态机与 D1.2 代次规则（仅 T2/T8 递增 epoch）**（离线图文版内嵌高清矢量 SVG）：严格对齐 D1.2 图 2：登记 1 → 初放 2 → 授甲 3 → 隔离 3 → 复位 4 → 授乙 5；正常释放 T5 保留授租代次，版本 CAS 仍用 row_version。

> **代次不变量（`C-02` 明确收口）**：物理 `epoch` 在 `T1` 初始化为 `1`，**仅 `T2`（授租）与 `T8`（复位放行）各加 `1`**；`T5 / T6 / T7` 保持原 `epoch` 不变（并发乐观锁 CAS 统一使用 `row_version`）。标准验算序列：`登记(T1)=1 → 初放(T8)=2 → 授甲(T2)=3 → 隔离(T6)=3 → 复位(T8)=4 → 授乙(T2)=5`；正常释放 `T5` 亦保留授租代次。空窗期通过**当前占用指针 + 租约状态**拒绝旧调用，绝不只比 `epoch`。

| 迁移 | 来源 → 结果 | 物理 `epoch` 变化 | 触发入口与强制守卫 | 同事务原子生效 |
|---|---|---|---|---|
| `T1` | 未建 → **`QUARANTINED`** | 初值 **`1`** | `op066`（合同增量 #1：`SHARED_POOL` 仅 `TECHNICAL`，`PROJECT_PRIVATE` 允许本项目 `EVALUATOR` 自助登记）；**跨私有/共享全局校验物理规范键唯一性（冲突 `409`）**、固定 `environment` 版本与服务端解析准入项（禁自证/禁明文口令） | 建物理映射/别名行、`epoch=1`、`row_version=1`、写登记事件与审计（不提前生成 `isolation_id`）；不可领取 |
| `T2` | `AVAILABLE` → **`LEASED`** | **`epoch + 1`** | 自动 `op049` / 人工 `op085`，共用物理行锁与唯一活动占用（活跃占用恒 `≤1`） | 建 `dispatch.resource_lease`（写 `started_at`）、设 `PENDING` 首修订与下一次 CAS |
| `T3` | `LEASED` → `LEASED` | 不变 | 自动 Worker 到期前经 `op050` 映射核物理代次有界续期（4.30 人工延签 `op111` 已延至 V1.1） | 仅延 `expires_at`（不超过授权截止或既定 `T4` 截止）并写审计 |
| `T4` | `LEASED` → `LEASED` | 不变 | **自动任务**完成、取消或 `A8-07` 失配（4.30 不造人工 `T4`，人工提前终止/失权/到期均直走 `T6`） | 立即收权停新（不等下次心跳），固定清理截止 `min(原到期, 停新+默认60s)` 且续期不后移；待验期间保持独占不可转租 |
| `T5` | `LEASED` → **`AVAILABLE`** | **不变**（保授租代次） | 统一 `dispatch` 结算锁内验 7 项通过（`op108` 独立授权 / `op064` 验证或达标签票；网页持租双侧均清） | 追加 `CLEANED`、租约 `RELEASED`、清当前占用指针、`row_version+1`、按 UTC 写 `resource_lease.ended_at` |
| `T6` | `LEASED` → **`QUARANTINED`** | **不变**（`row_version+1`） | **人工提前终止（`op087 FAILED/CANCELLED`）、人工失权、租约到期失联**、可信本轮清理/网页双侧失败、主动 `ISOLATE` 或灾备存疑（**错代/旧修订/越权绝不触发**） | 撤权、清占用指针、追加 `FAILED_ISOLATED`、租约 `QUARANTINED`、落唯一 `isolation_id`、`resource_lease.ended_at` 严格留 `null`；仅实际复位/双侧失败按本次隔离编号去重发 `RESOURCE_RESET_FAILED` |
| `T7` | `AVAILABLE` → **`QUARANTINED`** | **不变**（`row_version+1`） | 运维 `op044(ISOLATE)`（受理事务经 `CT34.2` 禁新）或周期自检失败 | 转 `QUARANTINED`、落唯一 `isolation_id` 与审计；计划隔离成功不发 `RESOURCE_RESET_FAILED` |
| `T8` | `QUARANTINED` → **`AVAILABLE`** | **`epoch + 1`** | **唯一入口 `op044(kind=RESET)`**（`SHARED_POOL` 仅 `TECHNICAL`/可选 `SECURITY_ADMIN`；合同增量 #2：`PROJECT_PRIVATE` 放开本项目 `EVALUATOR` 触发 `eval_control` 自动脚本首放与隔离后复位）；带租约或无租约 `T1/T7` 唯一绑定；双复核权/版本、旧控已阻断、无活动占用、晚于本次登记/隔离事件的独立 `platform.reset` 与健康证据（网页含双侧）通过 | 经 `CT28.2` 单次 `T8` 转 `AVAILABLE`、`epoch+1`、写独立完成证据与审计；失败保持 `QUARANTINED` 与原代次且不重复结算旧租约；**不改变告警态（OPEN/ACKNOWLEDGED 原样保持）、不回填旧租约 `ended_at`** |

---

## 4. 详细功能与工程契约规格（R1～R6）

### 4.1 R1～R2｜登记准入、统一台账分页脱敏与三步门控

1. **登记准入（`op066` `POST /api/v1/resources`）**：
   - **合同增量 #1**：扩展 `ownership_scope`（`PROJECT_PRIVATE | SHARED_POOL`）并放开 `PROJECT_PRIVATE` 给本项目 `EVALUATOR`；所有可识别物理身份设备（至少 `PHYSICAL_BENCH`）**不分私有或共享一律执行全局物理规范键唯一性校验**（冲突返 `409 RESOURCE_CONFLICT`）；服务端从受管库存、受控 `connector` 与固定 `environment` `VersionRef` 解析「隔离能力、旧指令阻断、初态复位」三证，**严禁在 `capabilities` 字段或前端勾选框中自证**。
   - **前端环境下拉与跳转 P01 引导（`CUT-P142-05`）**：`FE18` 登记抽屉中 `environment_ref` 渲染为**已发布环境版本下拉框**（调用 P01 `op003` 按设备类型筛选 `PUBLISHED` 版本，绝不让用户手填 UUID/SHA-256）；**当所选类型无已发布版本或需新版本时，不内嵌 P01 写表单，直接提供「新标签页前往 P01 资产库新建并发布（`/assets?asset_kind=environment`）↗」链接与「刷新已发布环境列表」按钮**（保留已填表单内容，不绕过 P01 发布治理）。
   - `201` 仅返回 `resource_id / state`；`T1` 落 `QUARANTINED(epoch=1)` 并仅写登记事件（不提前生成 `isolation_id`），首次 `T8` 须经 `op044(kind=RESET)` 核验晚于该登记事件的独立 `platform.reset` 与健康证据。
2. **统一资源台账与标准分页脱敏（`op076` `GET /api/v1/resources`）**：
   - **前端精简（`CUT-P142-07`）**：FE18 取消 4 个独立子页签，合并为 **1 张统一资源台账** + 状态/归属筛选 + 行内展开查看当前租约、受控连接器详情与操作入口；后端保留 `view` 参数兼容不动。
   - **分页与角色精简（`CUT-PO-03`）**：4.30 沿用 `TECHNICAL / EVALUATOR` 权限，按单项目 5–50 台设备采用**标准 `limit / offset` 分页**（砍定制鉴权快照 `limit+1` 游标与只读角色扩展）；补齐 `ResourceInstanceProjection` 的物理 `epoch / isolation_id`。
   - 跨项目占用仅通过受限 `dispatch` Port 对当前项目已授权别名投影 `LEASED_OTHER`，清空对方租约引用，**严禁把他项目占用误显为空闲**，响应零凭据/零令牌。
3. **跨项目硬互斥、自动化轮询与三步门控（`FE08⑤` & `op049`）**：
   - **去重排期与独立队列（`CUT-P142-02`）**：4.30 覆写原 `D1.1`，不建排期预约校验与独立持久 FIFO 队列表（延至 V1.1）；以外部共享日历 + 平台物理硬互斥（活跃占用恒 `≤1`）兜底，**保留 P02 既有作业队列，自动化 Worker 调 `op049` 无空闲返 `204` 后退避轮询直至释放自动续跑**；内部资源不可用冲突返 `409`（必补外层分支测试防吞冲突）；人工 `op085` 冲突返 `409 RESOURCE_BUSY`；`op049 / op085` V1 服务端强限 `grants 0 / 1`；重放必重核当前身份与绑定。
   - **去跨页返回状态机（`CUT-P142-04`）**：`FE08⑤` 预算与设备原因分列，仅保留普通草稿保存 + 新标签页打开资源台账 + 返回点「重新校验」（由 `A8-07` 提交点强重验兜底）。

### 4.2 R3｜自动续租、人工 2–4h 租期与 Fencing 防脑裂

- **自动续租（`op050`）**：`op050Request.epoch` 为工作代次，服务端经活跃绑定核对物理 `resource_epoch`，工作与设备在**同一事务**内有界续期；按 `heartbeat_interval_ms` 轮询（`T/3` 作配置指导），按 `control.action` 与 `allowed_actions` 收缩权限。首次 `T4` 立即固定清理截止为 `min(原到期, 停新时间 + 清理期限默认 60s)`，续期与重放绝不后移，停新不等下一次心跳，到点即 `T6` 隔离。
- **人工领租与提前终止（`op085 / op087` · `CUT-P142-01`）**：
  - `op085` 仅传 `expected_version`，单次 `ttl_seconds` 从环境策略放宽至 **2–4h**（可配上限 `14400s`），人工工作台实时显示剩余时间倒计时并在剩余 `≤15` 分钟时强提示；**4.30 裁剪 `op111` 人工延签（维持 `DISABLED`，延至 V1.1）**，`op050` 严禁代人工续租。
  - `op087` 必含 `status / ended_at / evidence_ids / cleanup_evidence_ids / cleanup_status / expected_version`，只报真实终态，缺独立证据不放租、不改历史结果快照；**4.30 取消独立提前交权命令与人工 `T4`**：人工现持有人失权、租约到期或本人提前终止（`op087 FAILED / CANCELLED`）**一律直走 `T6` 隔离（`QUARANTINED`）→ 经 `op044(RESET)` 走 `T8` 复位校验放行**（零 `op087` 合同改造、零 `T4→T6` 吊销竞态）。
- **全写 Fencing 断言（`S7`）**：覆盖 `op049` 重放及 `op050 / 061 / 062 / 064 / 088 / 106`，区分 `op061/062`（项目+工作授权头）与 `op088/106`（各自鉴权头）；按合同分别断言 `401`（身份失效）、`403`（越权）、`409`（有效身份旧租约）；零资源工作不虚构租约，迟到材料仅经核查留痕。

### 4.3 R4～R5｜双入口统一结算事务、网页双侧清理与 `op044` 独立分支（图 6）

> **图 6｜双入口统一 dispatch 结算事务（op108 独立核验 / op064 兼容与验证）与网页双侧清理决策流**（离线图文版内嵌高清矢量 SVG）：明确 op108（编排只追加事实与刷新屏障）与 op064（含验证/试评及正式签票兼容入口）共用同一 dispatch 结算事务，按当前绑定、ACTIVE、物理代次与修订号原子裁决。

1. **统一 `dispatch` 结算事务（`op108` & `op064` · 必堵父单 `P0-1`）**：
   - `op108`（`Orchestration.verify_cleanup`）先核项目及对象可见性（越域保持隐藏 `404`），再对首调与重放排除原持有人、执行提交者、自证者与 Worker（兼任管理员亦拒 `403`）；编排层仅追加清理事实与刷新屏障，资源态变更统一交由 `dispatch` 结算事务执行。
   - `op064`（`Resources.release`）同时承接验证/试评（须 `COMPLETE` 且 `evidence.context` 归属同 `validation_id / pilot_id`）及正式签票兼容入口；因现行 `op064Response.state` 仅允许 `AVAILABLE` 或 `QUARANTINED`，正式签票缺独立核验资格时把材料留在既有证据通道，`op064` 拒绝释放（按状态冲突 `409`），保留 `T4` 待 `op108` 或清理截止，不写成功或隔离终态（独立核验已证实本轮清理失败仍走 `T6`）。
   - **锁内 7 项原子校验**：当前绑定、执行归属、持有人、`ACTIVE` 租约态、物理 `epoch`、`runtime_generation`、数据库截止时间与最新清理修订号。错代、旧修订、未授权仅拒绝并审计，**严禁触发 `T6` 隔离误伤新持有人**；仅可信的本轮清理失败才执行 `T6`。每份租约至多结算一次。
2. **网页双侧清理、隔离复位与 `NOT_APPLICABLE`**：
   - 复用 `verified_reset`（`R:460–478`）并按起始状态区分：**持租清理（`LEASED` 经 `op108/op064`）**按同轮绑定核验 `browser_closed` 与 `session_cleared`，双侧均清走 `T5`（保原 `epoch`），缺任一侧/残留/超时走 `T6`（保原 `epoch`，按本次隔离编号去重发一次 `RESOURCE_RESET_FAILED`）；**已隔离复位（`QUARANTINED` 经 `op044 RESET`）**双侧与初态健康通过只走 `T8` 且 `epoch+1`，失败保持 `QUARANTINED` 与原代次，不重复结算旧租约，旧证拒绝不另造失败事实。无租约才可凭 `platform.vacant (occupied=false)` 免清理。严禁存网页原文及会话秘密/Cookie。
3. **`op044(RESET / ISOLATE)` 独立资源分支（必补父单 `P0-3` · `DRAIN` 延 V1.1）**：
   - 对齐 `op044Request.x-server-guards`：`RESET` 单租约/无租约资源、`ISOLATE` 单资源（封闭 `OpsScope` 不含 `isolation_id`）；按 `CUT-P142-03`，`DRAIN` 按池排空延至 V1.1。
   - 保留带租约 `RESET`，并增审 `T1/T7` 无租约分支：服务端以 `resource_id + expected_version + 证据` 唯一绑定当前登记或隔离事件及代次，歧义直接拒绝，禁造虚构租约。
   - 受理与执行均复核权限与版本；`ISOLATE` 在受理事务经 `CT34.2` 禁新撤权并落 `isolation_id`。

### 4.4 R6｜物理规范行锁序、FORCE RLS 与复用租约表零计费（图 7）

> **图 7｜受管物理规范行全局 4 步锁序、FORCE RLS 跨项目脱敏与复用租约表零计费架构**（离线图文版内嵌高清矢量 SVG）：通过受管物理规范行与唯一活动占用约束解决双项目别名互斥，统一旧路径 4 步锁序消除死锁，并直接复用 dispatch.resource_lease 记录原始时段（CUT-PO-01）。

- **固定锁序与并发隔离**：遵循既有任务与预算锁序后，所有新旧路径（含修正 `O:204–221`、`O:1398`、`R:397–417`）统一按**「1. 受管物理规范行 → 2. 项目别名（`dispatch.resource`） → 3. 执行记录（`work_attempt / manual_execution`） → 4. 租约与清理（`dispatch.resource_lease / cleanup_record`）」**加锁并重读提交；探活与远端复位一律在事务外，取租重验快照。项目表保留 `FORCE RLS` 与事务级可信项目上下文，严禁绕过 RLS 读他项目业务行。
- **最小增量迁移（仅在应用仓追加，零多余新表）**：
  - 保留 `cleanup_record` 只追加及 `attempt_id / work_attempt_id` 恰一约束（`T1/T7` 无租约处置另记操作证据）。
  - 仅增：受管物理规范行映射与唯一活动占用约束、`ownership_scope` 列、当前隔离编号 `isolation_id`、首次清理截止 `cleanup_deadline_at`（不建独立 FIFO 队列表、不建池 `draining`、不建 `renewal_cap_at`、不建独立 `dispatch.resource_usage_log`）。
  - **复用 `dispatch.resource_lease` 原始时段规则（`CUT-PO-01`）**：`T2` 写 `started_at`，`T5` 按 UTC 写 `ended_at` 与 `outcome = RELEASED`（`09:00:00→09:01:10` 即 `70s`）；`T6` 另记隔离时间与原因，`ended_at` 严格留 `null` 并保留最后可信观测（`09:00:30`），`T8` 绝不回填；用租约终态（`QUARANTINED` vs `ACTIVE`）区分未知终点与仍在用；独立用量计费表延至 V2。

---

## 5. 4.30 范围边界、减法裁决清单、实施切分与版本声明

### 5.1 4.30 减法裁决落地台账（2026-12-29 龙海燕拍板生效）

| 裁决编号 | 裁决结论 | 4.30 生效口径（已同步写入正文、图表、矩阵与原型） | 延期目标 |
|---|---|---|---|
| **CUT-P142-01** | **砍**（采纳 PO 彻底方案） | 砍 `op111` 延签与独立提前交权命令，**4.30 不造人工 `T4`**；`op085` 单次 TTL 放宽至 **2–4h** + 15 分钟到期提醒；人工提前终止直走 `op087(FAILED/CANCELLED) → T6 → T8` | V1.1 |
| **CUT-P142-02** | **砍**（覆写原 `D1.1`） | 砍稀缺排期预约校验与独立持久 FIFO 队列表；4.30 用外部共享日历 + 平台物理硬互斥（`≤1`），**保留 P02 既有作业队列使自动化 Worker 自动轮询 `op049`（`204` 退避重试）**，人工 `op085` 冲突返 `409` | V1.1 |
| **CUT-P142-03** | **砍** | 砍按池排空 `op044(DRAIN)`；维护前群内通知暂停新领，等在途结束单台 `ISOLATE` | V1.1 |
| **CUT-P142-04** | **砍** | 砍 `FE08⑤ ↔ FE18` 跳去复位再无损返回草稿的跨页状态机；留普通草稿 + 新标签页打开资源台账 + 重新校验 | 不再复建 |
| **CUT-P142-05** | **选项 A（砍内嵌写）** | `op066` 固定环境版本保留已发布下拉框；无可选版本时新标签页跳 P01 资产库（`/assets?asset_kind=environment`）新建发布，回来点刷新，不内嵌 `op002/005` | 不再复建 |
| **CUT-P142-06** | **砍** | 砍独立第 4 类设备 `SNAPSHOT_DATASTORE`，数据/快照重载校验并入宿主 `environment.reset_checks`；登记收口为 3 类，后端行为收口为 2 类 | 不再复建 |
| **CUT-P142-07** | **简** | FE18 前端 4 页签合并为 1 张统一资源台账 + 状态/归属筛选 + 行内展开租约/连接器详情；后端保留 `op076 view` 兼容 | — |
| **CUT-PO-01** | **选项 A（砍新表）** | 砍独立新表 `dispatch.resource_usage_log`；V1 零计费直接复用 `dispatch.resource_lease` 的 `started_at / ended_at / outcome`（`T6` 留 `null`） | V2 |
| **CUT-PO-02** | **选项 B（保留！）** | **4.30 明确保留 `PROJECT_PRIVATE / SHARED_POOL` 两级归属**与评测人自登记，单列 3 份 OpenAPI 合同增量（`op066 / op044 / op045`） | 4.30 保留 |
| **CUT-PO-03** | **选项 A（简分页）** | 砍 `op076` 定制鉴权快照 `limit+1` 游标与 4.30 `SECURITY_ADMIN / AUDITOR` 只读扩展，改标准 `limit / offset` 分页 | V1.1 |
| **CUT-P15-02** | **选项 A（跨模块同步）** | 4.30 全平台暂不引入独立 `AUDITOR` 角色，由 `SECURITY_ADMIN` + `P15-AC-PURGE-LOCK` 兜底合规 | V1.1 |

### 5.2 4.30 必留底座与 `@2a6a8a7` 现行代码差距

| 能力域 | 4.30 V1 极简必交付范围 | `@2a6a8a7` 现行基线事实 | 4.30 必补开发缺口（父单 `P0-1～P0-4`） |
|---|---|---|---|
| **登记与统一台账查询**（`F106 / R1`） | `op066` 扩展 `ownership_scope`（合同增量 #1）+ 全局物理规范键跨私有/共享查重 + 3 类设备准入解析，必落 `QUARANTINED(epoch=1)`；`op076` 标准分页 + `LEASED_OTHER` 脱敏 + `epoch/isolation_id` | 局部实现：`op066` 已校验 `TECHNICAL`、固定 `environment` 版本、查重并落隔离；`op076` 缺 `epoch/isolation_id` 与脱敏投影 | 补两级归属、全局物理键跨私/共查重与 3 类准入解析；补 `op076` `epoch/isolation_id` 与受限 `dispatch` Port `LEASED_OTHER` 脱敏 |
| **物理互斥、续租与 Fencing**（`F107 / R2～R3`） | 跨项目单物理行锁+唯一活动占用（自动/人工共享）；`op049` 退避轮询与外层 `409`；`op050` 同事务有界续期与自动 `T4` 固定截止；`op085` 2–4h TTL 与 `op087` 提前终止直走 `T6`；全写分码断言（`401/403/409`） | 局部实现：`SQL` 唯一键仅项目内；`R/M` 分锁自动与人工行；`O:204/1398`、`R:397` 锁序未统一 | ① 建受管物理规范行映射与全局统一 4 步锁序（父单 `P0-2`）；② 补 `op049` 外层 `409`、`op085` 2–4h TTL 策略与 `op087` 提前终止直走 `T6`；③ 补工作/物理代次映射与 `A8-07` `dispatch_fence_version`（父单 `P0-4`） |
| **双入口统一清理与运维处置**（`F108 / R4～R5`） | `op108` 与 `op064` 共用唯一 `dispatch` 结算事务；堵住原持有人自验与旧失败误隔离；网页双侧清理（`browser_closed+session_cleared`）；`eval_control` 装配 `op044(RESET/ISOLATE)` 独立资源分支 + 合同增量 #2/#3 | 局部实现：`O:1064–1098` 存在自验口子；`O:1380–1538` 枚举历史租约可误隔离新持有人；`R:479–511` 成败均加 `epoch`；`op044` 仅有排队壳 | ① **堵父单 `P0-1`**：收紧 `op108` 独立授权，统一 `op108/064` 走单一 `dispatch` 结算事务并按 `C-02` 对齐 `D1.2` 代次；② 复用 `verified_reset` 补齐网页双侧核验；③ 装配 `op044(RESET/ISOLATE)` 独立分支（含无租约 `T1/T7 RESET` 与私有自用放开，父单 `P0-3`） |
| **租约时段留痕**（`R6`） | 直接复用 `dispatch.resource_lease`（`started_at / ended_at / outcome`），`T6` 留 `null` 且 `T8` 不回填；设备 `EVT-01 / 账单 / EV13 = 0` | 已有 `dispatch.resource_lease` 表 | 补齐 `T5` 写 `ended_at` 与 `T6` 留 `null` 及 `last_observed_at`，零新表、零跨表同步 |

### 5.3 最小 3 包实施切分与迁移回退方案

1. **包 1 · 登记、两级归属与首次放行**：定稿 `D1.2` 代次（`C-02`）、受管物理映射与唯一占用约束、3 份合同增量（`op066 / op044 / op045`）、`op076` 统一台账投影与无租约 `RESET`，验证双项目可见性与旧证拒绝。
2. **包 2 · 单资源占用到统一清理**：同批实现自动/人工物理互斥、自动 `op050` 有界续期与 `T4` 固定截止、人工 `op085` 2–4h TTL 与提前终止直走 `T6`、统一 `dispatch` 结算事务、网页双侧清理与复用租约表时段；**关闭迟到写和重复释放后才开放授租**。
3. **包 3 · 处置与派发联调**：接入 P15 告警独立结案（`AC18`）、`FE18 / FE08⑤` 页面联调与 `A8-07`（`AC23 / AC25`）。核心互斥可先用合成 Port 验证，真实 `AC25` 联调单列。

**迁移、回填与回退边界**：
- 验 `INIT-01～08` 首装重跑、升级、RLS 正反与回退。
- 存量数据回填沿用可信历史最大 `epoch`；发现跨项目物理映射冲突的设备先置 `QUARANTINED` 等待运维核验。
- 回退先停授租与续权，保留查询、受限清理和历史证据；若旧版不识别全局物理互斥，则禁用跨项目共享设备。

### 5.4 版本声明、生效上位裁决与代码基线对齐

- **适用工单与评审收敛**：`AIEV-163`（从 `AIEV-16` P14 拆出）｜评审单 `AIEV-338`（历经 3 轮 Fullstack-A 架构评审、R1～R3 `PRD-UIUX-Reviewer` 独立评审通过，并于 2026-12-29 完成 `PO ↔ PRD-UIUX-Reviewer` 必要性减法互问及龙海燕拍板定版）。
- **对齐代码基线（只读核查）**：`ai-evaluation-platform` 指定对象 `2a6a8a755dd08b2e67f39aec9a944f4d196ddded`。
- **已生效上位裁决（严格继承）**：
  - **方案 B（V1 轻量互斥 · 零设备计费）**：V1 每次工作依赖 0 或 1 项独占环境；复用租约表记原始时段，设备 `usage.recorded / EVT-01 / 账单 / EV13` 恒为 `0`。
  - **D-01（2026-12-26）**：沿用既有 `P14/dispatch` 对 `op066 / op076 / op106` 及 `resources.py / manual_leases.py` 的唯一底层写归属；资源状态只能由 `dispatch` 变更。
  - **D1.1 & D1.2（含 2026-12-29 减法修订）**：登记先隔离（`op066` 必落 `QUARANTINED` 初值 `epoch=1`）；仅 `T2` 授租与 `T8` 放行递增 `epoch`，`T5/T6/T7` 保代次（`C-02`）；**2026-12-29 龙海燕裁决覆写 `D1.1` 中排期预约与独立 FIFO 队列延至 V1.1**，4.30 仅守物理硬互斥（`≤1`）+ P02 作业队列自动轮询。
  - **2026-12-29 最终减法裁决**：保留两级归属（`PROJECT_PRIVATE / SHARED_POOL`，选项 B）与全局物理规范键查重；砍 `op111` 延签与人工 `T4`、砍 `DRAIN`、砍 `FE08↔FE18` 跨页状态机、砍 `op066` 内嵌 P01 写链路、砍 `SNAPSHOT_DATASTORE` 独立类型、合并 FE18 四页签、砍独立 `resource_usage_log` 新表、砍 `op076` 定制游标、全平台 `AUDITOR` 延至 V1.1。


## 附录 A｜操作映射与接口契约表（共 16 项 · 含 1 项 V1.1 延期保留编号）

| 动作 ID | 能力域 | 需求 | 入口 / 观察点 | 接口 / 契约 | 工单 | 批次 | 守卫与边界 | 实现现状 | 关联验收 |
|---|---|---|---|---|---|---|---|---|---|
| P142-ACT-01 | 登记准入 | F106/R1 | FE18 统一资源台账 (/operations) | POST /api/v1/resources (op066 · 头 X-Project-Id+Idempotency-Key · 待同步合同扩展 ownership_scope) | AIEV-163 | 4.30底线 | 按 2026-12-29 裁决保留两级归属（待同步 OpenAPI 合同增量 #1：扩展 ownership_scope）：SHARED_POOL 仅 TECHNICAL 可登记；PROJECT_PRIVATE 允许本项目 EVALUATOR 自助登记且严格隔离不出本项目；所有可识别物理身份设备（至少 PHYSICAL_BENCH）不分私有/共享一律做全局物理规范键唯一性校验（冲突返 409）；按 3 类设备校验已发布 P01 environment VersionRef 与服务端解析准入项（禁 capabilities 自证/禁明文口令 Cookie；无可用环境时新标签跳 P01 新建发布并返回刷新）；201 仅返 resource_id/state 并落 QUARANTINED(epoch=1) 与登记事件（不提前生成 isolation_id）；同体幂等/异体 409 | 局部实现(待补两级归属、全局物理键查重与3类准入校验) | P142-AC01, P142-AC02, P142-AC05 |
| P142-ACT-02 | 资源查询 | F106/R1 | FE18 统一台账 & FE08⑤ | GET /api/v1/resources (op076 · 保留 view 兼容 · 标准 limit/offset 分页 · 头 X-Project-Id) | AIEV-163 | 4.30底线 | 沿用现行 TECHNICAL/EVALUATOR 权限（4.30 不扩展 SECURITY_ADMIN/AUDITOR 只读，不建定制鉴权快照 limit+1 游标，按单项目 5–50 台设备采用标准 limit/offset 分页）；前端 FE18 合并为统一资源台账+状态筛选+行内展开租约与连接器详情（后端保留 view 参数兼容）；补齐物理 epoch/isolation_id 投影；跨项目占用仅返 LEASED_OTHER 禁误显空闲；零凭据不授租 | 局部实现(待补脱敏投影与 epoch/isolation_id) | P142-AC03, P142-AC05, P142-AC22 |
| P142-ACT-03 | 独立复位放行 | F108/R5 | FE18 隔离复位 | POST /api/v1/operations (op044 · kind=RESET · 头 X-Project-Id+Idempotency-Key · 封闭4字段 · 202 Receipt) | AIEV-163 | 4.30底线(父单P0-3) | SHARED_POOL 仅 TECHNICAL/可选兜底 SECURITY_ADMIN；待同步合同增量 #2：PROJECT_PRIVATE 首放（T1→T8）与隔离后复位（T6/T7→T8）放开给本项目 EVALUATOR 调用 op044(kind=RESET)，由 eval_control 独立资源分支在事务外按已绑 P01 environment+connector 自动运行连通与复位脚本并产出 platform.reset 证据（异项目 404）；沿用带租约 RESET 并增审 T1/T7 无租约分支（服务端按 resource_id+expected_version+证据唯一绑定登记/隔离事件与代次，歧义拒绝、禁造租约）；受理与执行双复核权/版本；通过经 CT28.2 单次 T8(QUARANTINED→AVAILABLE、epoch+1)，失败保 QUARANTINED 与原代次且不重复结算旧租约；正式对外签认任务清理仍走 op108 严禁自验 | 合同存在 / 4.30必补独立资源分支、无租约核验与私有自用 op044 放开 | P142-AC02, P142-AC14, P142-AC17, P142-AC18 |
| P142-ACT-04 | 单台主动隔离 | F108/R5 | FE18 运维治理 | POST /api/v1/operations (op044 · kind=ISOLATE 单资源 · 封闭4字段 · 202 Receipt；DRAIN 延至 V1.1) | AIEV-163 | 4.30底线(父单P0-3) | ISOLATE 在受理事务经 CT34.2 禁新撤权并落唯一 isolation_id（T6/T7 保原 epoch 不递增，row_version+1；计划隔离成功不发 RESOURCE_RESET_FAILED），后续失败仍保持隔离；按 CUT-P142-03 裁决，op044(DRAIN) 按池排空延至 V1.1，4.30 维护前由运维在群内告知暂停新领，等在途任务结束后单台 ISOLATE | 合同存在 / 4.30必补独立资源分支 | P142-AC16, P142-AC17, P142-AC22 |
| P142-ACT-05 | 操作状态查询 | F108/R5 | /operations 操作状态 | GET /api/v1/operations/{id} (op045 · 头 X-Project-Id · 待同步合同增量 #3 支持私有自用发起人查本人作业) | AIEV-163 | 4.30底线 | 按 P15-ACT-04 仅仍具授权的原请求人（含 PROJECT_PRIVATE 发起 RESET 的本项目 EVALUATOR）或本项目 SECURITY_ADMIN 可见，其余统一 404；按原键恢复，仅独立完成证据落盘后报 SUCCEEDED | 局部实现(待联调验证) | P142-AC17 |
| P142-ACT-06 | 三步派发门控 | F106/R2 | FE08⑤ 任务派发 | P14-1 API-04/05 预算预检 + 物理互斥取单租约 + P02 A8-07 终检(dispatch_fence_version) | AIEV-163 | 4.30底线(父单P0-4) | 单次工作仅占 0/1 项资源(多台在 FE08③/⑤ 直阻)；先权限与三模式预检（仅 STRICT 锁账户预留，503 均阻）→ 再取租但未授权执行 → 派发提交点重读暂停/取消/权/预算/租约/fence 原子确认 0→1（失配零派发，未提交回滚、已持租立即 T4）；FE08⑤ 预算与设备原因分列；按 CUT-P142-04 砍跨页返回状态机，仅保留普通草稿保存 + 新标签页打开资源台账 + 重新校验按钮 | 待开发实测(AC23/AC25单列联调) | P142-AC04, P142-AC06, P142-AC07, P142-AC23 |
| P142-ACT-07 | 自动领取授租 | F107/R2 | Worker 内部通道 | POST /internal/v1/work/claim (op049 · 头 P/G/E+Idempotency-Key · grants V1服务端限0/1) | AIEV-163 | 4.30底线(父单P0-2) | 按受管物理行锁+唯一活动占用约束（与人工共享物理互斥，活跃占用恒 ≤1）执行 T2 AVAILABLE→LEASED(物理 epoch+1) 并写 dispatch.resource_lease.started_at；按 CUT-P142-02 砍独立 FIFO 队列表与排期校验（延至 V1.1），保留 P02 既有作业队列，自动化 Worker 无空闲返 204 后退避轮询，内部资源不可用冲突返 409（禁吞冲突）；重放须重核当前身份与绑定；探活在事务外，取租重验快照 | 局部实现(待补物理互斥与外层409测试) | P142-AC05, P142-AC06, P142-AC08, P142-AC22 |
| P142-ACT-08 | 自动续租与指令 | F107/R3 | Worker 内部通道 | POST /internal/v1/work/{id}/heartbeat (op050 · 头 P/W/G/E+Idempotency-Key) | AIEV-163 | 4.30底线 | op050Request.epoch 为工作代次，须经绑定核物理 resource_epoch；工作与设备同事务有界续期；按 heartbeat_interval_ms(T/3配置) 轮询，按 control.action 与 allowed_actions 收权；首次 T4 固定截止为 min(原到期, 停新+默认60s)，续期/重放绝不后移，停新不等下次心跳；到期即 T6 隔离无宽限；禁代人工续租 | 局部实现(待补同事务有界续期与T4固定截止) | P142-AC09, P142-AC15 |
| P142-ACT-09 | 人工启动领租 | F107/R3 | 人工执行工作台 | POST /api/v1/manual-executions/{id}/start (op085 · 仅传 expected_version · grants V1限0/1) | AIEV-163 | 4.30底线 | 与自动共用物理行锁与唯一活动占用（冲突返 409 RESOURCE_BUSY，按外部共享日历错峰重试）；校验操作员 OIDC 与 runtime_generation，绑定 manual_execution_id（不伪造 work_attempt）；按 CUT-P142-01 将单次 ttl_seconds 放宽至 2–4h（环境策略可配上限 4h），工作台展示剩余时间倒计时与剩余 15 分钟提醒；T2 写入 dispatch.resource_lease.started_at | 局部实现(待补物理互斥与2-4h TTL策略) | P142-AC05, P142-AC06, P142-AC10, P142-AC22 |
| P142-ACT-10 | 人工有界延签（4.30 已裁剪） | F107/R3 | V1.1 延期项 | POST /api/v1/manual-executions/{id}/heartbeat (op111 · 保留编号不复用 · 4.30 维持 DISABLED) | AIEV-163 | V1.1 延期(CUT-P142-01) | 按 2026-12-29 龙海燕裁决（CUT-P142-01），4.30 裁剪人工延签 op111 与独立提前交权命令，以放宽 op085 单次 TTL 至 2–4h + 工作台 15 分钟到期提醒替代；@2a6a8a7 中 op111 继续维持 DISABLED，待 V1.1 确有超长人工会话需求时再协同 AIEV-36 启用 | 4.30 不启用（延至 V1.1） | P142-AC10 |
| P142-ACT-11 | 人工完成与提前终止 | F107/R4 | 人工执行工作台 | POST /api/v1/manual-executions/{id}/complete (op087 · 零合同改造 · 4.30 不造人工 T4) | AIEV-163 | 4.30底线(父单P0-3) | op087 必含 status/ended_at/evidence_ids/cleanup_evidence_ids/cleanup_status/expected_version，只报真实终态，缺独立证据不放租、不把归还伪装为成功采集、不改历史结果快照；按 CUT-P142-01 裁决，4.30 取消独立提前交权命令与人工 T4——人工提前终止直走 op087(FAILED/CANCELLED) → T6 隔离（QUARANTINED）→ T8 复位校验（op044 RESET）；人工现持有人失权或到期同样直走 T6 | 局部实现(待补终态校验与直走T6) | P142-AC11, P142-AC12 |
| P142-ACT-12 | 正式独立清理核验 | F108/R4 | 独立核验台 / 任务详情 | POST /api/v1/attempts/{id}/cleanup-verifications (op108 · Orchestration→统一 dispatch 结算 Port) | AIEV-163 | 4.30底线(父单P0-1) | 堵住 O:1064-1098 口子：先核项目与对象可见性（越域保持隐藏 404），首调与重放均排除原持有人/执行提交者/自证者/Worker（兼管理员亦拒；可见自验 403、越域隐藏 404）；仅独立且获本次授权者可验（角色名本身不足）；经统一 dispatch 结算锁内验当前绑定/归属/持有人/ACTIVE/物理epoch/gen/DB截止/最新修订，错代旧修订仅拒写审计禁触 T6；网页持租清理复用 verified_reset 核 browser_closed+session_cleared，通过 T5 保 epoch、可信失败 T6 保 epoch | 存在自验与旧租误隔离缺口 / 4.30必堵 | P142-AC12, P142-AC13, P142-AC14, P142-AC22 |
| P142-ACT-13 | Worker与兼容释放 | F108/R4 | Worker 内部通道 | POST /internal/v1/resources/{id}/release (op064 · 头 P/W/G/E+Idempotency-Key · 统一 dispatch 结算 Port) | AIEV-163 | 4.30底线(父单P0-1) | 与 op108 共用唯一 dispatch 结算事务与固定锁序；验证/试评须 COMPLETE 且 evidence.context 匹配同 validation_id/pilot_id；因现行 op064Response.state 仅允 AVAILABLE 或 QUARANTINED，正式签票缺独立核验资格时材料留既有证据通道，op064 拒绝释放（按状态冲突 409），保留 T4 待 op108 或清理截止，不写成功或隔离终态（独立核验已证实本轮失败仍走 T6）；复用网页持租双侧核验，保留 VersionRef 与清单 ID、禁存网页原文与会话秘密；对齐 C-02(T5/T6 不递增 epoch)；错代旧修订仅拒写审计禁触 T6 | 局部实现(待按C-02对齐epoch并统一结算事务) | P142-AC12, P142-AC13, P142-AC14, P142-AC15, P142-AC22 |
| P142-ACT-14 | Worker全写防脑裂 | F107/R3 | Worker 内部通道 | op061/062(项目+工作授权头) · op088/106(各自鉴权头) + op049/050/064 重放 | AIEV-163 | 4.30底线 | 全写接口区分工作 epoch 与物理 resource_epoch 并核当前绑定与租约态（空窗期靠当前占用指针+租约态拒旧）；按合同分测 401(身份失效)/403(越权)/409(有效身份旧租约)；零资源工作不虚构租约；迟到材料仅经核查留痕，绝不推进状态、重复计量或影响新租约 | 局部实现(待补全错误断言与op106联测) | P142-AC15 |
| P142-ACT-15 | 隔离告警独立结案 | F108/R5 | /operations 告警中心 | INTERNAL 实际复位/双侧失败→ops.alert(RESOURCE_RESET_FAILED) & POST /api/v1/ops/alerts/{id}/resolve (op144) | AIEV-163 | 4.30底线 | 每次隔离均落 isolation_id 与审计；仅实际复位或网页双侧清理失败首次有效事实发 RESOURCE_RESET_FAILED(CRITICAL)，去重键 resource:{resource_id}:iso:{iso_id}（重投复用 source_event_id、复发新建关联 OPEN）；计划 ISOLATE 成功不发该告警，失联由 WORKER_HEARTBEAT_LOST 独立判定；T8 放行不改变告警态（未认领保持 OPEN，已由 op143 认领保持 ACKNOWLEDGED 不退回 OPEN）；op144 核现权/CAS/原因/同项目同故障 ProjectionRef（属高危 3 类告警必附本次 T8 证据），调 op144 后资源状态与 epoch 不变 | 协同P15-2 V1.2-slim / 待联调实测 | P142-AC16, P142-AC18 |
| P142-ACT-16 | 租约时段零计费 | F106/R6 | 后台 dispatch.resource_lease | DB dispatch.resource_lease (复用 started_at / ended_at / outcome · FORCE RLS · EVT-01=0；独立 usage_log 延至 V2) | AIEV-163 | 4.30底线(方案B+CUT-PO-01) | 按 CUT-PO-01 裁决，4.30 砍独立新表 dispatch.resource_usage_log，直接复用 dispatch.resource_lease 字段：T2 写 started_at，T5 按 UTC 写 ended_at 与 outcome=RELEASED；T6 另记隔离时间与原因、ended_at 严格留 null、保留末次可信观测且 T8 绝不回填；用租约终态区分未知终点与仍在用；V1 设备 usage.recorded/EVT-01/账单/EV13 与预算增量恒为 0 | 4.30直接复用既有租约表(零新时段表) | P142-AC19, P142-AC20, P142-AC21 |

## 附录 B｜可追溯验收矩阵（共 23 条逐条展开）

| 验收 ID | 能力域 | 优先级 | 批次 | 来源 | 前置与操作步骤 | 通过条件与禁止副作用 | 执行状态 |
|---|---|---|---|---|---|---|---|
| P142-AC01 | 登记准入 | P0 | 4.30底线 | S1/D1.1/CUT-P142-05·06 | 在 FE18 调 op066 分别测试：① TECHNICAL 登记 SHARED_POOL 物理台架（缺证/capabilities 塞自证/环境版本不符/合法提交）；② 评测负责人登记 PROJECT_PRIVATE 自用设备与尝试登记 SHARED_POOL；③ 同一物理台架跨 PROJECT_PRIVATE 与 SHARED_POOL 或双项目私有重复登记；④ 网页沙箱填明文口令/Cookie 拦截；⑤ 下拉框无已发布环境版本时新标签跳 P01 资产库新建发布后返回刷新选中 | 共享设备缺证、自证注入或环境版本不符拒绝；评测负责人登记 PROJECT_PRIVATE 成功且严禁进入跨项目共享池，尝试登记 SHARED_POOL 返 403；同一物理台架不论私有/共享全局物理规范键查重冲突返 409；网页沙箱禁明文口令/Cookie；无可用环境时不内嵌 P01 写表单，新标签跳 P01 新建发布后返回点刷新即可选中；合法提交 201 仅返 resource_id/state 并强制落 QUARANTINED(epoch=1) 与登记事件（不生成 isolation_id）；同体幂等、同键异体 409 | 未运行实测 |
| P142-AC02 | 独立复位放行 | P0 | 4.30底线 | S1/T8/P0-3 | 经唯一入口 op044(kind=RESET)（对应 P142-ACT-03）对新登记(T1)或已隔离(T6/T7)设备分测：① 无证/旧证/绑定歧义放行；② SHARED_POOL 由运维携独立证据调 op044(RESET)；③ PROJECT_PRIVATE 由本项目 EVALUATOR 调 op044(RESET) 触发自动连通+复位脚本产出 platform.reset 证据首放与隔离后复位（他项目 404） | 无证、旧证或绑定歧义一律拒绝且保持 QUARANTINED（禁造虚构租约）；SHARED_POOL 由运维/可选兜底安全管理员经 CT28.2 单次 T8 转 AVAILABLE(epoch+1)；PROJECT_PRIVATE 由本项目 EVALUATOR 经 op044(RESET) 触发 eval_control 自动脚本产出晚于登记/隔离事件的 platform.reset 证据并经 CT28.2 单次 T8 放行(epoch+1)；正式对外签认任务清理仍严格走 op108 禁原持有人/提交者自验 | 未运行实测 |
| P142-AC03 | 统一台账脱敏分页 | P0 | 4.30底线 | R1/op076/CUT-P142-07·PO-03 | 以 TECHNICAL、EVALUATOR 及越权角色调 op076 核查统一资源台账与标准 limit/offset 分页（5–50 台设备），检查行内展开租约与连接器详情及跨项目 LEASED_OTHER 脱敏 | 鉴权过滤后标准分页准确，前端统一台账支持按状态/归属筛选与行内展开租约/连接器详情（后端保留 view 参数兼容），响应零凭据/零令牌/零 Cookie，补齐物理 epoch/isolation_id，跨项目占用绝不误显为空闲，查看不授租 | 未运行实测 |
| P142-AC04 | 单资源与多台阻断 | P0 | 4.30底线 | 方案B/S3 | 分别提交无状态 API（0 资源）、单台架任务（1 资源）及需同时锁 2 台物理设备的任务 | 无状态任务不建虚构租约；单台架正常进入三步门控；需同时锁多台设备在 FE08③/⑤ 预检阶段直接阻断，禁止拆并行绕过 | 未运行实测 |
| P142-AC05 | 跨项目物理互斥与隐私 | P0 | 4.30底线 | S2/P0-2/CUT-PO-02B | ① 项目甲与项目乙通过不同项目别名映射同一受管物理台架 HIL-03，并发经自动 op049 与人工 op085 抢租；甲获租后乙查询 op076 与 FE08⑤；② 项目甲登记 PROJECT_PRIVATE 私有设备后切项目乙查询；③ 尝试将同一物理台架同时登记为私有和共享（或双项目私有） | ① 全平台物理活跃占用恒 ≤1，乙授权别名仅经受限 dispatch Port 投影 LEASED_OTHER 并清空对方租约引用，零泄露对方项目名/任务号/主体/证据且不可写；② PROJECT_PRIVATE 设备在项目乙严格不可见（零列表暴露、越域 404）；③ 同一物理台架跨私有/共享重复登记被全局物理规范键唯一性拦截返 409 | 未运行实测 |
| P142-AC06 | 硬互斥与自动轮询（覆写 D1.1） | P0 | 4.30底线 | S2/CUT-P142-02 | 对同一受控台架 HIL-03 并发触发自动 Worker(op049) 与人工(op085) 领取；核查台架被占用期间自动化 Worker 作业保留在 P02 队列中的轮询行为与人工 409 冲突反馈 | 全平台物理活跃占用恒 ≤1；4.30 不做排期预约校验与独立 FIFO 队列表（覆写原 D1.1 延至 V1.1）；台架占用期间自动化 Worker 调 op049 无空闲返 204 并在 P02 既有作业队列中退避重试直至释放自动续跑；人工 op085 冲突明确返 409 RESOURCE_BUSY，按外部共享日历错峰重试 | 未运行实测 |
| P142-AC07 | 三步门控与原因分列 | P0 | 4.30底线 | S3/P0-4/CUT-P142-04 | 在 FE08⑤ 分别构造「预算充足但台架隔离」「STRICT 预算耗尽但台架空闲」「双方均阻断」「503 依赖异常」，测试保存草稿、新标签打开资源台账复位后回到 FE08⑤ 点重新校验 | 预算受限与设备隔离原因严格分列不混淆，503 不放行；无需跨页无损返回状态机，普通保存草稿 + 新标签页跳转资源台账 + 回来点「重新校验」即可完成提交（A8-07 提交点强重验兜底） | 未运行实测 |
| P142-AC08 | op049幂等领取与409分支 | P0 | 4.30底线 | T2/op049/P0-3 | Worker 调 op049 获租 HIL-03 后分别测试有效身份同 Idempotency-Key 重放、撤权后同键重放，以及无匹配资源与内部资源不可用冲突分支 | 首次 T2 转 LEASED 且物理 epoch+1（如 2→3）、grants 限 0/1；有效重放返回原租约不耗新台架；撤权后重放明确拒绝且不回显旧授权；无匹配返 204，内部资源不可用冲突返 409（不吞为 204） | 未运行实测 |
| P142-AC09 | 自动续租与T4固定截止 | P0 | 4.30底线 | S4/T3/T4/P0-3 | Worker 携工作 epoch 调 op050 按 heartbeat_interval_ms 续租；触发 T4 停新后继续续期/重放并等待超过清理截止 | op050 经绑定核物理 epoch 并同事务有界续期（不改开始时间与 epoch）；首次 T4 固定截止为 min(原到期, 停新+默认60s)，续期与重放绝不后移且停新不等下次心跳；到点即 T6 隔离无宽限 | 未运行实测 |
| P142-AC10 | 人工 2-4h TTL 领租与到期提醒 | P0 | 4.30底线 | S4/op085/CUT-P142-01 | 经 op085 领租（只传 expected_version，策略配置单次 TTL 2–4h），核查工作台倒计时、剩余 15 分钟提醒、冲突返 409 及尝试调用 op050 代人工续租 | op085 正常授租并写入 dispatch.resource_lease.started_at，单次 TTL 支持 2–4h（上限 4h），工作台清晰展示剩余倒计时与剩余 15 分钟提醒；尝试通过 op050 代人工续租拒绝；op111 4.30 维持 DISABLED（延至 V1.1） | 未运行实测 |
| P142-AC11 | 人工撤权/到期与提前终止直走 T6 | P0 | 4.30底线 | S4/op087/CUT-P142-01 | 人工持租期间测试：① 现持有人失权或租约到期；② 本人提前终止调用 op087(FAILED/CANCELLED)；③ op087 传入完整 evidence_ids/cleanup_evidence_ids 正常完成与缺独立证据归还 | ① 现持有人失权或到期直接 T6 隔离（QUARANTINED）；② 本人提前终止直走 op087(FAILED/CANCELLED) → T6 隔离 → 待 op044(RESET) T8 复位放行（4.30 无人工 T4、零 op087 合同改造）；③ op087 只报真实终态，缺独立证据不放租且不改历史结果快照 | 未运行实测 |
| P142-AC12 | op108严禁自验与单次结算 | P0 | 4.30底线 | S5/P0-1/D1.2 | 正式 attempt 完成后分别由原持有人、执行提交者、Worker、未获本次授权角色、越域主体及获本次授权独立核验人调 op108；并发测 op108+op064、同键重放、甲迟到失败撞乙已领及 T6 隔离后迟到调 op108 | 非独立主体首调与重放一律 403（越域保持隐藏 404）；仅独立且获本次授权者附 platform.reset 与匹配初态哈希经统一 dispatch 结算 T5 释放且 epoch 不变；旧失败、错代或 T6 隔离后迟到 op108 一律返 409 拒写审计绝不改写隔离事实或误伤新持有人，每份租约至多结算一次 | 未运行实测 |
| P142-AC13 | NOT_APPLICABLE与op064兼容防洗白 | P0 | 4.30底线 | S5/op108/064/P0-1 | 占环境时调 op108 NOT_APPLICABLE；无租约附 platform.vacant(occupied=false) 调 NOT_APPLICABLE；调 op064 分别测跨单/未 COMPLETE 验证证据、缺独立核验资格的正式签票兼容请求及独立核验已证实本轮失败 | 占环境 NOT_APPLICABLE 返 409，仅无租约且 platform.vacant 才放行；op064 跨单或不完整证据落 FAILED_ISOLATED+T6(epoch不变)；正式签票缺独立核验资格时材料留既有证据通道，op064 拒绝释放(409)并保留 T4 待 op108 或截止，不写成功或隔离终态（独立证实本轮失败仍走 T6） | 未运行实测 |
| P142-AC14 | 独占网页账号双侧清理与隔离复位 | P0 | 4.30底线 | S6/WEB-07/P0-1 | 按起始状态分测 WEB-07：① 持租态(LEASED)经 op108/op064 分别测仅 browser_closed、仅 session_cleared、双侧均清同轮绑定；② 已隔离态(QUARANTINED)经 op044(RESET) 测双侧与健康核验通过、失败及旧证拒绝 | ① 持租态双侧均清走 T5(保原 epoch)，任一侧缺失/残留/超时走 T6(保原 epoch，按本次隔离编号去重发一次 RESOURCE_RESET_FAILED)；② 已隔离态复位成功只走 T8 且 epoch+1，失败保持 QUARANTINED 与原代次且不重复结算旧租约，旧证拒绝不另造失败事实；全链路零 Cookie/口令/网页原文落盘 | 未运行实测 |
| P142-AC15 | 失联换代Fencing与分状态码断言 | P0 | 4.30底线 | S7/Fencing/P1 | 按 1→2→3(授甲)→3(隔离)→4(复位)→5(授乙) 换代后，分别以失效身份、越权身份、有效身份携旧凭证（含空窗期）调 op049 重放、op050/061/062/064/088/106 | 空窗期靠当前占用指针+租约态拒旧；按合同分测 401/403/409 并逐条入审计；零资源工作不虚构租约；迟到材料仅经核查留痕，绝不推进状态、重复计量或影响乙租约 | 未运行实测 |
| P142-AC16 | 单台主动隔离与条件告警边界 | P0 | 4.30底线 | R5/T7/P15-2 | 运维调 op044(ISOLATE) 隔离空闲或占用中资源（计划隔离成功）；再测隔离后用旧证复位；另测 Worker 失联超时 | ISOLATE 在受理事务经 CT34.2 禁新撤权并落唯一 isolation_id（epoch 不变、row_version+1），旧复位证据一律拒绝；计划隔离成功留审计但不发 RESOURCE_RESET_FAILED，Worker 失联按 WORKER_HEARTBEAT_LOST 独立判定 | 未运行实测 |
| P142-AC17 | op045操作状态可见性（DRAIN 延 V1.1） | P1 | 4.30底线 | R5/op044/045/CUT-P142-03 | 由原授权请求人（含 PROJECT_PRIVATE 发起 RESET 的本项目 EVALUATOR）、项目 SECURITY_ADMIN 及其他角色/异项目主体查 op045 | op045 仅仍具授权的原请求人或本项目 SECURITY_ADMIN 可见，其余统一 404；仅独立完成证据落盘后报 SUCCEEDED（op044 DRAIN 按池排空延至 V1.1） | 未运行实测 |
| P142-AC18 | T8放行保原告警态与op144独立结案(对齐D1.2) | P0 | 4.30底线 | R5/D1.2/P15-2 | 因实际复位或双侧清理失败触发 RESOURCE_RESET_FAILED(去重键 resource:{id}:iso:{iso_id}) 后，分测未认领(OPEN)与已由 op143 认领(ACKNOWLEDGED)两样本：① 未完成本次 T8 调 op144；② 先完成 T8 放行核查告警态；③ 再附本次 T8 有效 ProjectionRef 调 op144 及重放旧结案 | ① 缺本次 T8 证据调 op144 明确拒绝不能结案（高危 3 类告警强绑证据）；② T8 成功放行(epoch+1)不改变告警态——未认领保持 OPEN、已由 op143 认领保持 ACKNOWLEDGED（绝不退回 OPEN、绝不自动关警）；③ 另调 op144 结案为 RESOLVED 后资源状态与 epoch 保持不变，且旧结案重放绝不影响下一次隔离 | 未运行实测 |
| P142-AC19 | 租约时段正常归还留痕（复用租约表） | P0 | 4.30底线 | R6/方案B/CUT-PO-01 | 租约 09:00:00 T2 获租、09:01:10 经有效清理 T5 正常归还，核查 dispatch.resource_lease 的 started_at / ended_at / outcome | 无需独立 usage_log 新表（延至 V2），直接复用 dispatch.resource_lease（项目隔离+RLS）：T2 写 started_at、T5 按 UTC 写 ended_at 与 outcome=RELEASED，起止差准确反映 70s | 未运行实测 |
| P142-AC20 | 失联隔离时段终点留空与终态区分 | P0 | 4.30底线 | R6/方案B/CUT-PO-01 | 租约 09:00:30 失联、09:02:00 T6 隔离、09:20:00 T8 复位放行，核查 dispatch.resource_lease 的 ended_at 与终态 | T6 另记隔离时间与原因，ended_at 严格保持 null，保留 last_observed_at=09:00:30，T8 绝不回填（禁填 0 或 1200s）；以租约终态（QUARANTINED vs ACTIVE）区分未知终点与仍在用 | 未运行实测 |
| P142-AC21 | 方案B零设备计费红线(对齐AC-V2-22) | P0 | 4.30底线 | 方案B/P14-1 | 在 P14-1 三模式下跑通台架领取、续租、归还与隔离全流程，核查预算账本、usage.recorded/EVT-01、账单与 EV13 | UNMANAGED 与 COST_TRACKING_ONLY 不锁预算账户不预留；按设备来源断言 usage.recorded/EVT-01=0、设备账单行=0、EV13=0、预算增量=0；模型与人工合法用量照常核算 | 未运行实测 |
| P142-AC22 | 并发锁序零死锁、RLS与INIT迁移 | P0 | 4.30底线 | P0-2/架构/RLS | 20 并发执行自动+人工混抢、跨项目别名竞争、清理释放与主动隔离；叠加 DB 连接复用、断事务与 INIT-01～08 首装重跑/升级/RLS 正反/回退演练 | 按统一 4 步锁序零死锁、物理活跃占用恒 ≤1；FORCE RLS 零跨项目泄露；INIT-01～08、历史最大代次回填与回退停授租演练通过 | 未运行实测 |
| P142-AC23 | A8-07暂停恢复原子确认(父单AC25) | P1 | 4.30联调(父单P0-4) | S3/P0-4/AC25 | 经 Port 透传不透明 dispatch_fence_version，依次测试无在途暂停、持租暂停、旧确认重放、续期竞态及恢复后新版本重新预检 | 派发提交点重读暂停/取消/权/预算/租约/fence 原子确认 0→1；失配零派发，未提交回滚、已持租立即 T4；暂停使旧确认失效，恢复后恰派一次不丢草稿；真实 Port 与时序证据仅阻断本项联调 | 仅阻断AC25联调 |
