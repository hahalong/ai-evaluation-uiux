# 前端架构与页面开发说明（规划）

本说明把主 PRD §8 的 18 个业务入口和帮助示例落实为前端功能模块。页面与 P01—P15 多对多；既有 16 个技术模块是后端模块。以下目录属于 ai-evaluation-platform/web 的开发目标，当前文档仓库原型不代表 React 应用已经实现。

页面、组件和合同映射以 [frontend-architecture.json](frontend-architecture.json) 为单一索引。各业务工作包负责其页面、查询适配及验收；WP-04 提供壳层和公共组件，不能替代全部前端功能交付。读取合同以 FE-READ 标记，op115—130 与既有投影扩展已完成设计复核，生成正文与机器映射一致；所属工作包交付生产实现和端到端验证。

| 入口 | 角色与主要工作 | 路由 / 前端模块 | 产品 / 批次 | 工作包 |
| --- | --- | --- | --- | --- |
| FE01 工作概览 | 全角色本人；本人待办、继续草稿、下一责任人、从对象或套件发起 | `/overview`；`web/src/features/workbench` | P02/P12；B1；B2协作 | WP-04、WP-14、WP-20、WP-32 |
| FE02 人机协作 | 业务负责人、评测负责人及显式获准参与人；目标讨论、建议差异、采纳退回、交接；批准返回业务页 | `/collaboration`、`/collaboration/:id`；`web/src/features/collaboration` | P12；B2 | WP-32 |
| FE03 Agent/模型广场 | 评测负责人、对象技术负责人；对象类型列表、固定版本、接入能力与验证、发起评测 | `/objects`、`/objects/:id`；`web/src/features/objects` | P02；B1基础；五接入按批 | WP-09、WP-11、WP-12、WP-33 |
| FE04 资产中心 | 业务负责人、评测负责人及获准维护人；分类列表、草稿导入、逐行错误、版本验证、两人确认和发布 | `/assets`、`/assets/:id`、`/imports/:id`；`web/src/features/assets` | P01；B1基础；B2治理 | WP-06、WP-07、WP-08、WP-13 |
| FE05 评测套件 | 评测负责人、业务负责人；先对象与适用范围，再固定材料/逐项规则/执行、人评；保存试跑、确认发布及回任务复用 | `/suites`、`/suites/:id`；`web/src/features/suites` | P01；B1 | WP-06、WP-14、WP-15 |
| FE06 执行与评分能力 | 能力维护人、质量审核人；按执行器/适配器/动作程序/评分器列实现、协议、环境、记录与恢复能力；另维护接入组合 | `/capabilities`、`/capabilities/:id`、`/connection-profiles`；`web/src/features/capabilities` | P01/P02/P06/P15；B1基础；随B2/B3扩展 | WP-06、WP-09、WP-11、WP-18、WP-19 |
| FE07 独立指标目录 | 评测负责人、领域专家；项目指标创建批导、固定口径；自动绑定实现试算，人工绑定标准/依据/协议试评；口径参考只读 | `/metrics`、`/metrics/:id`、`/metric-definitions`；`web/src/features/metrics` | P01/P03/P05/P06；B1按业务补齐 | WP-06、WP-15、WP-18、WP-29、WP-34 |
| FE08 评测任务 | 评测负责人、业务负责人；统一台账六步、任务头部独立状态、原任务接人评/套件/分环境准备 | `/tasks`、`/tasks/:id/plan`、`/environment-plans/:id`；`web/src/features/tasks` | P02/P03/P04/P05；B1主线；B2/B3扩展 | WP-14、WP-15、WP-16、WP-17 |
| FE09 运行与证据 | 评测负责人、对象技术负责人、获准操作员与运维；真实run/trial/attempt、节点与动作、人工采集、原始记录、取消/核查/清理 | `/runs`、`/tasks/:id/runtime`、`/manual-executions/:id`；`web/src/features/runtime` | P02/P08/P15；B1 | WP-10、WP-13、WP-16、WP-17 |
| FE10 实验与版本对比 | 评测负责人、模型/应用负责人；精确参照/候选快照、声明变量、可比性、配对差异与退化、基线申请 | `/comparisons`、`/comparisons/:id`；`web/src/features/comparisons` | P09；B2 | WP-30 |
| FE11 评分与复核 | 评测负责人、质量审核人；自动评分进度、未知/无效/待复核/失败、来源追溯和问题关联 | `/scoring`、`/scoring/:id`、`/diagnoses/:id`；`web/src/features/scoring` | P06/P08/P10；B1评分；B2诊断 | WP-18、WP-20、WP-21、WP-31 |
| FE12 裁判校准 | 评测负责人、评分能力负责人、质量审核人；校准计划列表、新建复用、样本参考规约统计、真实运行、资格决定、漂移影响 | `/calibrations`、`/calibrations/:id`；`web/src/features/calibration` | P06；B1基础；B2扩展 | WP-19 |
| FE13 独立人工评测 | 评测负责人、评审员、独立仲裁人、质量审核人；独建或承接同task；材料与标准、分派、双盲、仲裁、抽检审核、锁定及新轮次 | `/review-batches`、`/review-batches/:id`、`/review-tasks/:id`；`web/src/features/review` | P07；B1；B2策略和材料辅助 | WP-20、WP-15、WP-13 |
| FE14 持续评测与回归 | 评测负责人、业务负责人；订阅列表、精确对象/套件/事件/预算、接入验证启用、触发回执、反馈复核与回归候选 | `/subscriptions`、`/subscriptions/:id`、`/feedback`、`/feedback/:id`；`web/src/features/regression` | P11；B2 | WP-31 |
| FE15 质量趋势 | 评测负责人、业务负责人；固定窗口、对象/套件/切片、纳入快照、分子分母缺失与不可比理由 | `/quality-trends`、`/quality-trends/:id`；`web/src/features/trends` | P08/P11；B2 | WP-30 |
| FE16 权限管理 | 获准权限管理员；普通用户仅相关生效投影；包/规则/人员/共享、发布、匹配冲突、迁移影响和撤权验证 | `/permissions/packs`、`/permissions/rules`、`/permissions/grants`；`web/src/features/permissions` | P13；B1基础；B2多包规则迁移 | WP-03、WP-25 |
| FE17 预算与成本 | 预算批准人、成本核实人、评测负责人、任务参与人；用量与价格版本、未知费用、工时提交更正业务核实、预算上限与告警 | `/budgets`、`/usage`、`/tasks/:id/effort`；`web/src/features/cost` | P14；B1用量工时；B2预算 | WP-45、WP-26 |
| FE18 资源与接入 | 管理员、运维、设备负责人；来源连接、执行池、环境设备、身份引用、占用、告警、隔离与恢复审计 | `/resources`、`/resources/:id`、`/operations`、`/audit`；`web/src/features/resources` | P02/P13/P15；B1基础；B3恢复演练 | WP-05、WP-09、WP-10、WP-23、WP-40 |
| FE19 示例中心 | 全角色；只读案例和交互说明，显式采用才生成带来源的独立草稿，可返回项目 | `/examples`、`/examples/:id`；`web/src/features/examples` | 配套；随所属能力批次 | WP-04、WP-06、WP-14 |

结果与报告通过二级路由 `/results/:snapshotId`、`/reports/:reportId` 进入独立 `web/src/features/results` 模块；它由任务、运行、人评、评分、对比和趋势复用，并提供七区、验收、分享撤回和交付回执。需求来源与修订使用 `/requirements/:id` 及任务内入口，保留业务确认和精确需求修订链。FV01/FV02 为独立开发合同，不能只把结果放在人评页面内。

模型、Agent、非 Agent 应用另有 FD01—FD03 专项配置组件。模型包含推理/基准、微调、量化与端侧测量；Agent 包含单轮、多轮、多 Agent、Office 和 Factory 双层流程；应用包含 RAG、摘要、抽取及分层故障。每类组件明确表单、轨迹/结果、使用 Schema、API、批次和专项工作包，不新造与统一任务重复的台账。

公共组件分别负责项目导航、授权查询、目录分页、版本草稿、允许动作、独立状态、上传证据、异步进度、指标配置、盲评编辑、固定快照统计和用量金额。组件不得直连数据库或计算正式质量；职责、路径和复用规则见索引中的 FC01—FC12。

**FRONT-C01 目录与明确创建。** 列表/总览显示已有事项、编号、版本、状态和继续入口。仅打开目录、示例或切换页面不创建任务、运行或批次。

**FRONT-C02 来源与示例隔离。** 按record_origin区分PROJECT、SYSTEM_EXAMPLE、USER_FROM_EXAMPLE，项目列表、搜索和待办一致过滤；不能靠名称或ID前缀隐藏用户记录。显式采用示例才生成可追溯草稿。

**FRONT-C03 复用与缺口优先。** 任务先对象和目标；复用固定版本预填逐指标配置、来源及差异，批量/个别修改先预览影响；未选分支不强制填字段，模板不代替当前授权资格检查。

**FRONT-C04 补齐后回原位置。** 缺口同时给原因、影响、责任人和修复入口。保留task_id、plan_revision、步骤、筛选及已填内容；补齐后回原任务并重新查依赖，不暗换已冻结版本。

**FRONT-C05 独立状态。** 配置、运行、清理、质量分别显示；人评、报告交付、业务验收与费用另列。步骤是导航，不是业务状态；已有记录没有真实执行时显示不适用及原因。

**FRONT-C06 草稿和并发。** 保存缺项草稿并可刷新恢复；无变化保存不增修订。409保留本地草稿和当前服务端差异，由用户合并；真实变更显示受影响的试评、预检和确认。

**FRONT-C07 本人待办。** 只展示当前用户获准的具体动作、下一责任人、关联修订及交接记录；审批按钮按server allowed_actions，不代签其他人确认。

**FRONT-C08 权限与缓存。** 后端按主体、项目、任务、用途和字段授权。前端不预取再隐藏盲态内容；登出、切项目和撤权撤销请求并清理相关缓存。无权时仅给可披露原因及申请入口。

**FRONT-C09 幂等和恢复。** 同一业务意图的网络重发沿用Idempotency-Key和请求摘要；冲突不自动覆盖。取消先呈现请求受理，再查询动作、清理和未核用量；未知副作用不显示可盲目重试。

**FRONT-C10 真实来源和空态。** 正式、仿真、实机、开发回放明确区分；未开始、待确认、未验证、无结果、无权、加载失败分别呈现。证据暂不可访问标待修复，不改变历史质量。

**FRONT-C11 可访问与尺寸。** 在320/768/820/1024/1440宽度验证核心创建、编辑、切换、提交和返回；表格局部滚动，保存可达，标签/错误关联、键盘和对话框焦点可用。

同一任务沿六步导航：目标与对象、数据用例与指标、运行前检查与试评、确认冻结、运行或接收记录、评分复核与报告。步骤不代表状态；任务头部始终显示责任人、固定版本和独立状态。TS01—TS06 给出各步操作、API和验收。

结果页保持七个区：总体结论与范围、指标切片、原始依据、环境统计、人评过程、问题回归、验收交付。各区共享精确snapshot_id，证据返回保留原筛选；RR01—RR07定义必需投影。业务接受、报告生成、交付回执和外部发布不互相替代。

九组关键交互 IX01—IX09 覆盖用例、套件、能力、分环境、外部回传、补齐返回、并发取消、校准/人评/订阅和对比；必须同时验证正常、缺项、拒绝与恢复路径。页面统一覆盖 loading、empty、forbidden、error、stale、success，且按320/768/820/1024/1440宽度及键盘完成主要操作。

读取合同采用有界、按主体授权的领域投影，不能让前端直接请求任意表。集合查询可按精确id返回同一类型投影，支持cursor/limit；逐样本或配对明细需精确对象并分页。新读取接口按 FE-READ 顺序登记为 op115—op130，仍须完成合同与生成结果验证；现有op043/op076等的自由JSON结构须补类型，不能把一个空对象定义当作已完成页面读取合同。

| 缺口 | GET路径 | 后端提供方 / DTO | 主实现工作包 |
| --- | --- | --- | --- |
| FE-READ-01 | `/api/v1/review-batches` | 人工评测 / ReviewBatchListItem | WP-20 |
| FE-READ-02 | `/api/v1/calibrations` | 自动评分 / CalibrationProjection | WP-19 |
| FE-READ-03 | `/api/v1/score-jobs` | 自动评分 / ScoreJobProjection | WP-18 |
| FE-READ-04 | `/api/v1/runs` | 流程编排 / RunProjection | WP-16 |
| FE-READ-05 | `/api/v1/tasks/{id}/runtime-records` | 流程编排 / RuntimeRecordProjection | WP-16 |
| FE-READ-06 | `/api/v1/comparisons` | 结果与报告 / ComparisonProjection | WP-30 |
| FE-READ-07 | `/api/v1/quality-trends/selections` | 结果与报告 / TrendSelectionProjection | WP-30 |
| FE-READ-08 | `/api/v1/diagnoses` | 结果与报告 / DiagnosisProjection | WP-31 |
| FE-READ-09 | `/api/v1/subscriptions` | 消息与集成 / SubscriptionProjection | WP-31 |
| FE-READ-10 | `/api/v1/feedback` | 结果与报告 / FeedbackProjection | WP-31 |
| FE-READ-11 | `/api/v1/proposals` | AI助手 / ProposalProjection | WP-32 |
| FE-READ-12 | `/api/v1/collaboration-items` | AI助手 / CollaborationProjection | WP-32 |
| FE-READ-13 | `/api/v1/permission-packs` | 权限管理 / PermissionPackProjection | WP-03 |
| FE-READ-14 | `/api/v1/permission-rules` | 权限管理 / PermissionRuleProjection | WP-25 |
| FE-READ-15 | `/api/v1/permission-grants` | 权限管理 / PermissionGrantProjection | WP-03 |
| FE-READ-16 | `/api/v1/uploads/{id}` | 证据管理 / UploadStatus | WP-13 |

验收时，创建后刷新或直接打开获准链接应恢复同一对象与精确版本；跨项目、撤权、盲评和未共享讨论负例均由服务端拒绝。网络重试保留同一意图键，不能把创建响应、本地演示数据或页面按钮隐藏当成授权与持久化证据。

统一来源入口：主 PRD 当次实读记录 docs/development-baseline/source-reading-20261202.md（§1—14正文表格与配图已读；本文件负责范围的设计对齐及合同修复已闭合）；[工程规范](../engineering-baseline/技术栈基线与开发规范.md) §4/§6；[接口目录](../interface-directory/inventory.json)；[任务工作包](tasks/tasks.json)。原型仅作交互参考，所有生产实现与联调验收仍待交付。

新增写操作已经映入所属功能：需求修订/确认、用户重评分、分享撤回/交付收讫、价规/补价、告警认领关闭；FR补漏包括导入预览、任务类型目录、治理披露、资格格式验证、人评转派、订阅启停、建议拒绝取消及诊断确认。API和工作包编号以JSON索引及机器合同为准。
