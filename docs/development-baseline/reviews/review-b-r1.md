# 设计收敛独立评审 B · 第 1 轮

评审日期：2026-12-01。评审对象为当前在线设计中心及仓库 `github-design-publish-20261126`，基线提交 `ebce0756e3c5cc9d30fdb61db5c7d87fdda1b1b7`。本轮未阅读主代理或 Agent A 的设计评审意见；只共享当前主 PRD 阅读证据。

当前设计可以支持领域划分、原型和工程骨架建设，但还不能作为相关业务模块无需再作设计裁定的开发基线。发现 6 项 P1 合同缺口和 2 项 P2 一致性问题。P1 阻塞对应模块的实现与联调定稿，不意味着所有工程工作都要停止；本轮未发现应按已上线事故处理的 P0。

已通读六个设计页面的业务正文、详设附录、表字段、接口和图中语义，以及接口目录和工程基线。重点复核了 108 个 HTTP 接口、异步回执、Worker 和事件接口、100 张表字典与 46 个工作包。没有运行平台业务，因为该仓库是设计站而不是平台实现。

主 PRD 核对边界：当前页面为 V1.3 整合评审稿，正文日期 2026-11-21；本轮通过 A 和主代理共享的实际浏览器阅读证据核对 §1、§2.1 首段、§5、§6.7—§6.11 的已读条目。B 自己未成功直接读取第 7—14 章，未将旧快照当作当前全文；完整边界见文末源记录。以下问题均有当前设计自身的确定性证据，不依赖猜测未读章节。

| ID | 级别 | 影响 | 定稿责任 |
| --- | --- | --- | --- |
| B-01 | P1 | 不同正式启动的材料、评分、人工结果和快照可能混用，趋势不能可靠选取某次运行 | 流程编排、证据、评分、人评、结果共同定稿，流程负责人牵头 |
| B-02 | P1 | 方案草稿不能按正文承诺保存不完整字段 | 方案管理、API、前端 |
| B-03 | P1 | 部分 202 回执没有合法领域归属，取消和恢复的完成条件不明确 | API、各异步命令所属模块 |
| B-04 | P1 | 参考暂存的请求不能满足表约束，跨服务关联缺少可恢复协议 | 数据处理、资产、参考数据 |
| B-05 | P1 | 人工资源使用无法按合同续租，部分 Worker 无法取得实际资源租约信息 | 调度、流程、Worker 网关、前端 |
| B-06 | P1 | 事件字段和工作类型存在多套定义，部分完成事件没有明确责任处理器 | 集成、调度、合同负责人 |
| B-07 | P2 | 快照的发布状态缺少落库和转换定义，基线与趋势读取条件无法统一 | 结果与报告 |
| B-08 | P2 | 功能追踪指向错误或不完整工作包，仍引用旧工程目录 | 方案负责人、项目负责人 |

## B-01 · 同一冻结方案的不同正式启动缺少贯穿结果链的归属键

**原文与位置。** 详设 op022（`#s125`）按 `manifest_id + start_key` 创建 flow；`workflow.flow_instance`（`#s325`）唯一键是 `task_id,start_key`，因此同一 manifest 可以有多次正式启动。概要 §7.4 又明确“正式快照固定所选 run/材料集合，不从多个重跑里挑最高分拼接”。但当前字典和 Schema 中：

- `EvidenceContext.FORMAL` 只有 `unit_id,item_key`，`evidence.context`（`#s376`）没有 flow；已有记录没有 attempt，无法经 attempt 反查运行。
- `assessment.score_job`（`#s346`）仅以 `manifest_id,unit_id,metric_version_id,round_no,material_hash,config_hash` 去重，没有 flow。
- `review.batch`（`#s351`）没有 flow；`results.snapshot`（`#s355`）只有 manifest、采用摘要和更正关系，没有 flow/run。
- op011 接收已有记录同样只指定 task/manifest。§5.5 动作键的正式归属只明确包含 manifest/unit；不同 start_key 是否生成新动作键未定义。
- §18.10 和 op096 要按“该运行在截止时最新已发布快照”选取趋势，现有结果模型却不能直接且唯一地查询这条关系。

**主 PRD 依据。** 当前 §5.1 区分“修复重跑新运行”与“更正人工意见新轮次、新快照”；§5.2 技术恢复增加 attempt、终态重跑创建 run；§6.8 禁止重试/多来源重复计数；§6.11 固定窗口选择最新正式运行及该运行最新发布快照，不能挑最好结果。无 run 的已有材料路径仍必须成立。

**可直接应用的修订文本（集中放详设 §3.1，其他章节引用）。**

> 每次正式启动由 `flow_id` 标识。相同 task/start_key 返回原 flow；新的 start_key 创建新的 flow。flow 固定一个 manifest，实际执行才创建属于该 flow 的 run；已有记录和独立材料评审不得为获得归属键而伪造 run 或 attempt。
>
> 正式材料上下文、记录接收批次、自动评分作业、进入 READY 的正式人工批次及结果快照均必须保存 flow_id，并由服务端核验 project、flow、manifest、unit 的一致归属。未启动的人工草稿可暂不绑定 flow，进入正式分派前必须完成绑定。`EvidenceContext.FORMAL` 增加 flow_id；唯一上下文为 `(flow_id,unit_id,item_key)`。评分去重键增加 flow_id；快照去重键改为 `(flow_id,selection_hash)`。快照及其 API 必须返回 flow_id，存在实际运行时同时返回 run_id。正式采用只能选取当前 flow 中的候选结果；不得只按 manifest/unit 取最近结果。
>
> 新评测确需复用旧材料时，由有权人明确选择精确材料版本，在新 flow 创建关联记录并保留原始来源；不得自动复用上次评分或锁定意见。纯人工更正轮次留在原 flow，新建结果和快照；重新执行则创建新 flow/run。正式动作键由 flow_id、unit_id、逻辑 trial 序号、步骤及逻辑动作序号确定，技术 attempt 改变时保持稳定，新 flow 必须得到新动作键。
>
> 趋势先按冻结选择规则选定 flow/实际 run，再读取该归属内截止时已发布的快照。最新评测无快照时保存缺失，不回退到旧评测。无 run 路径按 flow 的正式启动时点选择，并在选择记录中注明取得方式。

**同步落点。** op011/022/025、FORMAL EvidenceContext、ScoringBundle、SnapshotView、相关事件结果引用、score/review/snapshot 字典与 ER、唯一约束及同项目复合归属检查。不得只在正文增加一句“禁止混用”而保持原键不变。

**验证。** 同一 manifest 连续及并发启动两次：首轮通过、次轮缺材料时，次轮必须 INCONCLUSIVE，趋势不得采用首轮分数；相同内容的两个正式启动分别保留结果归属；同一启动的技术重试不新增统计单元、不重复外部动作，新启动能产生新的合法动作；已有记录全程不造 run/attempt；人工新轮次只替代同一 flow 的适用结果。

## B-02 · 草稿保存与读取错误地使用正式 PlanConfig

**原文与位置。** 详设 §3.2、§4.4、§10.2 允许草稿不完整、准备阶段对象为空，op072 也写“配置按草稿 Schema 验证”。但 op018（`#s121`）的 `config` 引用 PlanConfig（`#s216`），后者必填 object_version_id、acquisition_mode、asset_refs、scoring_rules、statistics 等；PlanPage（`#s286`）的 draft 同样引用 PlanConfig。`planning.plan_revision` 的 acquisition_mode、scoring_mode 为不可空，也没有草稿未定的规则。

**主 PRD 依据。** 当前 §5.1 明确需求草稿允许缺项，准备产生草稿，试评/预检后才确认冻结；§1.5 规定冻结时固定精确对象和所选路径配置。这不允许保存草稿时替用户补造对象版本、执行方式或评分方式。

**可直接应用的修订文本（集中放详设 §3.2）。**

> 方案保存分为草稿校验和正式校验。op018.config、PlanPage.draft 使用 PlanDraftConfig；各业务配置字段可省略，已提供字段仍校验类型、长度、枚举、用途和权限，拒绝未知字段。PUT 为完整替换草稿，省略字段表示未配置，不以当前最新版本补齐。正式 PlanConfig 保留冻结所需的完整约束，只用于完成解析的 effective、预检 READY 和 manifest。
>
> plan_revision 允许草稿的 acquisition_mode、scoring_mode 为空；评分方式只在逐指标配置可解析时由服务端推导。草稿摘要按实际保存的规范化内容计算，相同内容不增加修订。必要字段缺失时仍可保存和读取，PlanPage 返回具体 gaps，effective 不伪装成可执行完整方案。预检返回 BLOCKED 和缺项；冻结必须重新通过正式 Schema 与选定分支检查。

**同步落点。** op018/op072 DTO、PlanDraftConfig、PlanPage、plan_revision 可空约束、前端草稿表单和冻结校验。资产已有 Draft Schema，不需要把该问题扩大为所有资产草稿都不可保存。

**验证。** 创建不指定对象的任务后，只保存部分方案字段能成功并原样读回；再次保存同内容不增修订；并发旧 row_version 返回冲突；预检列出缺项，冻结拒绝；补齐后可冻结，冻结结果不含隐式 latest。

## B-03 · 202 统一回执注册表不能覆盖实际异步接口

**原文与位置。** 详设 §18.5（`#s75`）规定所有 202 同事务创建 operation 和领域 owner，且注册表“仅允许” IMPORT、VALIDATION、PILOT、CALIBRATION、SCORE、REPORT、RUN、OPS 八类；`access.operation_job`（`#s380`）沿用这八种 kind。但 op025 人评批次、op038 问题同步、op040 Webhook、op041 助手建议、op083 抽检审核均返回 202，没有对应 owner；op023 取消 run、op024 恢复 checkpoint、op079 取消任务也不能仅以原 flow 的状态表示命令是否完成。前端即使拿到合法 operation_id，也没有唯一可实现的完成投影。

**主 PRD 依据。** 当前 §5.1 的统一流程和独立人工路径要求各步骤可追踪；§5.2 取消须核查动作与清理；§6.10 外部问题同步超时须先查避免重复；§6.7 审核追加不等于直接锁定正式结果。接口的命令状态不能冒充这些领域结果。

**可直接应用的修订文本（替换详设 §18.5 首段及注册表）。**

> 所有异步命令均由服务端登记 `command_type、owner_kind、owner_id、completion_condition`。command_type 与 Worker kind 分开，客户端不得传入任意表名或完成条件。operation 的幂等键为 `(project_id,requested_by,command_type,intent_key)`；同键异请求摘要拒绝。命令完成状态与领域对象状态分别返回，operation 不替代 run、review 或质量状态。

| 接口 | command_type / 领域归属 | SUCCEEDED 的可观察条件 |
| --- | --- | --- |
| op009、op011 | IMPORT / ingestion.import_job | 导入处理完成，逐行结果与成功/失败数持久化；部分拒绝在结果中明确披露 |
| op014、op080、op031、op034 | VALIDATION、PILOT、CALIBRATION、REPORT / 各现有领域 owner | 对应作业完成屏障已持久化；校准完成不等于资格批准，报告完成不改变质量 |
| op022 | FLOW_START / workflow.flow_instance | flow、适用 run 和初始节点/工作已在事务中受理；后续运行状态通过 flow/run 查询 |
| op023、op079 | RUN_CANCEL 或 TASK_CANCEL / workflow.run 或 workflow.task | 目标范围禁止新动作；在途已核查，资源已清理或明确隔离，取消终态持久化；核查未知保持处理中 |
| op024 | CHECKPOINT_RESUME / workflow.runtime_checkpoint | 当前版本和权限校验通过，恢复决定及继续节点已持久化；不代表对象执行成功 |
| op025 | REVIEW_BATCH_CREATE / review.batch | 同任务批次及草稿/就绪状态持久化；不等待评审锁定才表示创建完成 |
| op083 | REVIEW_AUDIT_APPEND / review.audit_decision | 审核意见及摘要持久化；不直接更改锁定结果 |
| op038 | ISSUE_SYNC / integration.delivery | 外部确认或查询确认已经持久化；未知外部结果保持待核查 |
| op040 | TRIGGER_ACCEPT / integration.trigger | 验签及去重通过，触发记录和后续任务关联持久化；不表示新评测完成 |
| op041 | PROPOSAL_GENERATE / assistance.proposal | 建议及所用上下文摘要持久化；不表示建议已采纳或获批准 |
| op044 | OPS / ops.operation | 该运维命令规定的完成证据持久化 |

> SCORE 继续作为受控内部异步评分命令。GET /operations 按 owner 的当前权限读取，仅返回该命令的进度和类型化结果引用；命令失败、取消与 owner 的已有历史事实分别保留。受理后服务重启必须能从持久化状态恢复 operation 投影，不能只依靠进程内回调。

**验证。** 枚举全部 16 个异步 HTTP 接口，每个均能在受理事务后立即查询合法 owner；模拟响应丢失和进程重启仍返回同 operation；同幂等键分别用于启动/取消不会相互碰撞；创建人评批次完成不意味着已锁定，取消 ACK 不意味着设备已停止。

## B-04 · 参考暂存与关联的请求、事务和恢复协议不闭合

**原文与位置。** 详设 §4.3（`#s19`）要求先暂存，再提交候选和 sample，最后按 `(import_id,row_key)` 关联参考并转 ATTACHED；`reference.stage`（`#s344`）要求 row_key 非空并以 import_id,row_key 唯一。op056（`#s159`）却没有 row_key，反而必填尚待主库事务生成的 sample_id/reference_version_id。接口目录 RF01 只描述锁定人工参考的 `link_candidate`，仍为“路径待明确”；导入关联的跨进程 HTTPS 命令、查询及失败补交没有可直接实现的合同。ENG/IF 的待明确项不能代替这一协议。

**主 PRD 依据。** 当前 §1.5 将金标定义为审核锁定的独立参考，§1.3 要求资产版本复用与受控内网使用。设计自身 §3.3、§4.3、工程基线 §4.4 已选定参考服务独立身份/进程，禁止跨进程 UoW；必须把这项已选架构落实为字段和事务。

**可直接应用的修订文本（集中放详设 §4.3）。**

> op056 暂存请求改为 import_id、row_key、sealed_object_ref、content_hash；sample_id/reference_version_id 不属于暂存阶段。参考服务验证调用服务的 IMPORT 用途与当前导入范围，只返回 stage_id、content_hash、state、expires_at。同 import_id/row_key 同摘要返回原暂存，异摘要返回冲突；暂存内容不可读取为正式参考。
>
> 增加受控命令 `POST /internal/v1/references/stages/{id}/attach`，请求为 import_id、row_key、sample_id、reference_version_id、content_hash、expected_stage_version；响应为 item_id、state=ATTACHED、content_hash、row_version。主库提交候选和 sample 时同时记录待关联意图；提交成功后，参考服务核验同项目目录关联及当前用途授权，在自身事务中创建不可变 reference.item 并把 stage 从 STAGED 改为 ATTACHED。响应丢失时按同键补交或查询原回执，不重复创建。
>
> 主库保存与候选版本及摘要一致的关联回执后才允许发布。目录事务、参考服务事务分别提交；失败保留可重试的待关联状态，不假定跨库原子提交。过期未关联暂存拒绝 attach，调用方重新暂存并重新建立明确关联；清理仅处理已确认无正式引用的对象。人工参考锁定经 RF01 调用同一受控关联能力，但使用独立的 REFERENCE_LOCK 用途与锁定结果依据。

**验证。** 暂存成功/主库失败、主库成功/参考服务不可用、attach 成功/回执丢失三类故障均可恢复且不重复；跨项目、错误摘要、过期 stage、执行身份读取均拒绝；候选未 ATTACHED 时不能发布；重放不得把已有正式参考改为另一 sample。

## B-05 · 人工资源租约没有续租合同，非正式资源工作没有完整租约投影

**原文与位置。** §18.4（`#s74`）和 op085（`#s188`）为人工执行签发 resource_lease，明确不创建 work_attempt；步骤与完成又要校验当前设备租约。当前唯一续租接口 op050（`#s153`）要求 Worker 身份及 work_attempt_id，人工用户不能使用，op085 也只返回 id/row_version。另有 ValidationBundle、PilotBundle 未携带 ResourceGrant，op049 外层也未返回；但 §18.15 允许这些工作占用设备，op064（`#s167`）释放却必填 lease_id/resource_epoch。

**主 PRD 依据。** 当前 §1.3、§5.1 要求真实人工执行为可用路径，不得依赖假 Worker；§5.2 清理核清前不能供下一任务使用。现有设计已经采用有期限且带 fencing 的设备租约，人工与自动路径必须能完整使用这项机制。

**可直接应用的修订文本（集中放详设 §5.4，人工步骤引用）。**

> 资源租约归属恰为 WORK_ATTEMPT 或 MANUAL_EXECUTION。所有占用资源的领取/开始响应返回 `ResourceGrant[]`：lease_id、resource_id、resource_epoch、generation、expires_at；没有占用资源时返回空数组。op049 将该字段放在公共领取响应，适用于 EXECUTE、VALIDATION、PILOT 及其他实际占用资源的工作，不能只放 ExecutionBundle。
>
> 人工开始 op085 返回真实 attempt_id 与人工 resource_grants，并提供 `POST /api/v1/manual-executions/{id}/heartbeat`。请求包含递增 sequence、generation、所续租的 lease_id/resource_epoch；响应返回续租后的期限。只有当前指派且仍具授权的真实操作员可以续租；服务端锁定 manual_execution 与当前租约，用数据库时间续租。同序号同内容返回原回执，异内容冲突，旧代次、过期或已撤权拒绝续租。人工路径不创建 work_attempt，也不发放 Worker 权限。
>
> 人工页面展示租约状态；续租失败后停止新增受控操作并进入核查。已发生事实仍通过受控补录/核查记录，不能丢弃或伪装未执行。租约超时不等于设备已清理；资源进入隔离，独立复位证据核验后才能释放。续租周期、最长使用时长和超时阈值由环境策略配置，存在何种续租协议不是部署阶段再决定的事项。

**验证。** 人工操作时长超过初始 TTL，持续合法心跳能完成；断网、撤权、过期代次不能继续受控操作且设备被隔离；旧页面不能续租新持有者的资源。VALIDATION/PILOT 实际领取与释放可仅使用其合法响应完成，不借用正式 run/attempt 或伪造 ResourceGrant。

## B-06 · 事件信封、工作类型和完成路由存在互相矛盾的定义

**原文与位置。** 概要 §5.4 使用 aggregate_type/id/version、correlation_id、payload_ref/hash；详设 EventEnvelope（`#s221`）使用 aggregate_id/version、trace_id、payload；接口目录全部 37 个 SUB 行又使用 sequence、payload_ref。消费者无法按同一 Schema 编码。概要 §3.4 的工作类型为 IMPORT/EXECUTE/AUTO_SCORE/REPORT/RECONCILE/CLEANUP 六类；详设 §18.5 为 IMPORT/VALIDATION/PILOT/CALIBRATION/SCORE/REPORT/EXECUTE 七类；CT22 仍写 AUTO_SCORE，WP-10 仍验收“六类”。work.completed 目录只列 workflow/ingestion/assessment/aggregation，缺少 VALIDATION 的 registry 与 PILOT 的 plan_compiler 责任路由，IF-Q06 仍把分支留待明确。事件表按 event 写一条队列，正文又要求按消费者独立队列，名称未解释。

**主 PRD 依据。** 当前 §1.1 共用一套执行、评分和结果系统；§5.1 人工和自动分支独立；§5.2 技术工作、实际运行、质量分开。确定消息字段与内部技术工作枚举属于设计责任，不需要等待业务侧提供真实设备或并发参数。

**可直接应用的修订文本（集中放详设 §3.4 和 §18.5 的唯一字典）。**

> 本期唯一 WorkKind 为 IMPORT、VALIDATION、PILOT、CALIBRATION、SCORE、REPORT、EXECUTE。AUTO_SCORE 仅可作为方案节点类型，编译后映射 SCORE；RECONCILE/CLEANUP 是受控核查与清理动作，不冒充已定义的独立 Worker kind。概要、CT、工作包、HTTP union、事件和 DDL 从这份字典同步。
>
> EventEnvelope 统一使用 event_id、event_type、schema_version、project_id、aggregate_type、aggregate_id、aggregate_version、occurred_at、trace_id、causation_id，以及经过事件类型 Schema 校验的 payload。payload 只允许白名单元数据和受控结果引用，不携带参考正文、凭据或完整敏感输入；需要外置载荷时在该事件的 payload 中明确 payload_ref/content_hash，不再存在第二套公共 Envelope。删除 SUB 目录的 sequence 别名，统一 aggregate_version；旧信封若需要兼容，由入口适配后再交领域处理器。
>
> work 完成的领域责任对应为 IMPORT→ingestion.import_job、VALIDATION→registry.validation、PILOT→planning.pilot、CALIBRATION→assessment.calibration、SCORE→assessment.score_job、REPORT→results.report、EXECUTE→workflow 的实际执行上下文。网关完成事务调用相应 owner Port 校验与提交；work.completed 只通知后续投影/材料屏障，不再次创建结果或重复提交领域终态。有 node_id 才触发对应 flow 节点检查；无 node_id 的技术作业不虚构正式节点。
>
> 事件类型用于路由，不等于队列名。每个独立语义消费者使用稳定 consumer_name、独立队列和 `(consumer_name,event_id)` Inbox；同一消费者的多个副本才共享其队列。目录必须列清 routing key、consumer_name、queue、DLQ 和适用 work kind，VALIDATION/PILOT 不得无处理器。重复消息和旧 aggregate_version 不倒退状态；缺版本时查询已授权的源事实。

**验证。** 同一个事件样例通过所有生产者/消费者的同一 Schema；七种工作各有合法 owner、结果类型和完成用例；双消费者均收到一份可处理通知，重复投递不增业务效果；乱序、缺版本、DLQ 重放按同一事件 ID 验证；无正式节点的验证/试评能完整结束。

## B-07 · SnapshotView 的发布状态没有对应持久事实或转换规则

**原文与位置。** SnapshotView（`#s223`）必填 DRAFT/PUBLISHED/REVOKED，op095/op096 读取 PUBLISHED；`results.snapshot`（`#s355`）是禁止 UPDATE/DELETE 的表，但既无 publication_state，也无发布/撤销记录。§6.6 描述生成快照和事件，却没有说明“生成即发布”还是另经命令批准。不同开发者可以实现出互不兼容的基线/趋势行为。

**主 PRD 依据。** 当前 §1.5、§6.8 要求快照发布不可覆盖，各出口同 ID；§6.11 按统计时点的最新已发布快照选择。业务验收和外部发布审批另存，不能无依据地增加一道快照业务审批。

**可直接应用的修订文本（建议本期采用最小明确语义，集中放 §6.6）。**

> 本期 results.snapshot 只存放已发布的不可变快照。结果模块完成固定采用集合及结论计算后，在一个事务中插入快照、采用记录、published_at 和 snapshot.published Outbox；事务提交即发布。发布不要求结论为 PASS，必要条件不足时可发布带缺口的 INCONCLUSIVE。SnapshotView.publication_state 固定为 PUBLISHED；未完成构建的状态保存在构建作业，不暴露成正式 snapshot，删除本期未实现的 DRAFT/REVOKED 枚举。
>
> 发布后新增有效性判定或人工更正产生新快照并保留旧快照；权限撤销控制访问，不改写历史质量。趋势使用持久化 published_at 判定统计时点，不用最近访问时间、报告生成时间或当前页面状态。业务验收及外部发布批准仍写各自记录。

**验证。** 快照/采用/事件同事务；报告失败不影响发布和质量；INCONCLUSIVE 可被准确追溯；截止时间两侧发布两份快照，选择结果可重放；各出口相同 ID 的内容摘要一致。

## B-08 · 功能追踪遗漏专项工作包，开发落点仍混用旧目录

**原文与位置。** 详设附录 F（`#s416`）把 F-12 多 Agent 仅映射到 WP-13 证据，把 F-13 PDF 仅映射到 WP-01 基线，把 F-14 AI Factory 映射到 WP-01/14/16；F-09/27/28 漏 WP-34 模型微调量化，F-29 漏 WP-35 端侧，F-31 漏 WP-45 B1 用量。当前工作包已有 WP-28/34/35/36/45 的明确交付。WP-36 仍给 `orchestration/factory.py`，而工程基线已经指定唯一模块名 workflow；其他 planning 等旧目录也没有就地迁移说明。

**主 PRD 依据。** 当前 §1.3 明确模型、微调量化、端侧、已有多 Agent、PDF 和 AI Factory 是本期验证范围；§1.4 改变上线范围须有业务决定。追踪表不能让已有工作包在范围核对时消失，也不能以基线记录替代能力交付。

**可直接应用的修订文本。**

> 功能追踪区分主交付包与依赖包。F-09/27/28 的主交付为 WP-34，F-12 为 WP-28，F-14 为 WP-36，F-29 为 WP-35；F-31 的 B1 用量主交付补 WP-45，B2 预算另列。F-13 明确关联 PDF 接入与证据定位的 WP-12、页面/端到端交付包以及其 PDF 验收用例，不再仅指向 WP-01。原有依赖可以保留，但不能代替主交付。每行列出责任角色、对应合同及可观察验收记录，32 项总览向细化 FR/AC 继续追踪。
>
> 工作包中的新工程落点统一为工程基线 §4.2 的 16 个模块目录，orchestration 迁到 workflow、planning 迁到 plan_compiler。历史模板仅放文末材料入口并标注旧版，不能继续作为当前交付路径。需求、工作包、接口编号、目录和验收映射只维护一份结构化源，文档页面生成可读投影。

**验证。** 每项本期 FR/AC 至少有主交付包及验收记录入口；所有工作包引用存在且阶段一致；专项能力不能只映射准备包；当前路径不得出现未声明的旧模块名。该问题阻塞排期/验收追踪定稿，不阻塞无关领域骨架。

## 部署阶段仍可配置的事项

以下不列为本轮设计缺陷，也不要求等待这些参数才能实现所有业务模块：真实 SSO issuer/audience 与账号/角色名单，获准模型和对象端点，设备清单及复位依据，真实负载下的资源池大小/并发上限，租约时间数值，证据保留期，预算价格及业务阈值，数据库/存储容量与恢复目标。每项应有责任者和就绪证据，在启用其适用路径或上线验收前完成。

对这些可配置事项，系统仍须提前定义配置字段、权限、缺省行为和阻断点：缺少关键配置时拒绝适用路径，不能猜默认成功。B-01—B-06 是归属键、Schema、状态及协议的设计裁定，不能混在真实环境参数清单里推迟。

## 后续两轮收敛与验收

第 2 轮检查修订后的唯一合同源、DDL、当前 HTML 和接口目录是否一致，并检查每项所列反例能否从字段和状态上表达。第 3 轮仅复核仍未关闭的实质问题和跨文件回归，不另起一套需求。建议将本轮八项逐条记录为“接受并修订 / 已有证据可关闭 / 有明确理由不采纳”；不能仅凭历史“两轮评审已闭环”标记本轮通过。

本轮建议的最小开发前出口为：B-01—B-06 的字段、键、状态、责任和错误行为已经写入可读合同及机器源；B-07 发布语义唯一；B-08 的主交付与依赖映射正确。设计校验通过只说明可指导实现，业务实现和真实环境验收仍由对应工作包产出证据。

## 来源与执行材料统一入口

- 当前 [设计文档中心](https://hahalong.github.io/ai-evaluation-uiux/design/documents.html)、[概要](https://hahalong.github.io/ai-evaluation-uiux/design/overview.html)、[详设](https://hahalong.github.io/ai-evaluation-uiux/design/index.html)、[工作包](https://hahalong.github.io/ai-evaluation-uiux/design/tasks.html)、[澄清记录](https://hahalong.github.io/ai-evaluation-uiux/design/review.html)、[工程基线](https://hahalong.github.io/ai-evaluation-uiux/design/engineering.html)。本报告 #s 编号均为详设稳定锚点。
- [当前主 PRD](https://baic.feishu.cn/wiki/OArywTAxRijN7HkSBPwcjmAmnYd)。本轮直接来源记录：[A 实际阅读范围](/Users/heyrain/Documents/ChatGPT/New%20project/output/design-convergence-20261201/source/prd-a-notes.md)、[主代理实际阅读范围](/Users/heyrain/Documents/ChatGPT/New%20project/output/design-convergence-20261201/source/prd-root-notes.md)、[B 来源边界](/Users/heyrain/Documents/ChatGPT/New%20project/output/design-convergence-20261201/source/prd-b-notes.md)。
- 当前接口源：`github-design-publish-20261126/docs/interface-directory/{base.json,inventory.json,http-dto-index.json,coverage.json}`；工程规范源：`docs/engineering-baseline/技术栈基线与开发规范.md`。以当前正文优先；原交付包不含后续接口和工程目录修订。
- 本报告仅为工作区评审材料，不在公开文档站新增下载、附件档、CSV、SVG 或源文件下载入口；保留线上导航、搜索、过滤和图形放大。
