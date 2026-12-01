# Worker、执行路由与代码边界

2026-12-02，第3轮。主线程已正常浏览完成主PRD §1—14正文、表格与关键配图，来源为仓库内 `source-reading-20261202.md` 的逐章实读转述。本文的Worker形态、请求路由、专用Bundle、唯一写入者、取消与报告回传及三仓库代码边界已完成本轮设计复核；机器可读映射为 `worker-architecture.json`。文中代码路径是开发目标，生产Worker实现与正式环境验收仍待工作包交付。

平台采用模块化Python控制端、独立计算Worker、PostgreSQL持久状态及RabbitMQ可靠事件。Worker通过HTTPS领取和回传；七条完成队列由control内的语义处理器消费。一个产品模块可以使用多个Worker，一个Worker也可以执行多种获准技术作业。

## 请求到结果

1. **Web/API/CI/Factory → gateway → api**（HTTPS）：可信身份、项目/用途、幂等键、版本与DTO校验；调用所属应用Port。
2. **api/所属应用服务 → PostgreSQL本模块记录 + access.operation_job + integration.outbox**（同一数据库事务）：需要异步时先保存明确owner与命令；202返回operation_id。同步查询直接投影，不进Worker。
3. **control/workflow/领域owner → dispatch.work_item**（同进程公开Port/本地UoW）：读取冻结计划或独立技术规格；通过依赖/授权/资格/预算屏障后创建七种kind之一。人工节点不派Worker。
4. **Worker → worker-gateway → dispatch**（op049 HTTPS拉取）：核对服务身份与批准池/build/能力；原子领取work_attempt/资源租约；无匹配204，返回专用Bundle和短期grant。
5. **packages/worker_runtime → 插件 → 获准对象/沙箱/设备/引擎**（同进程插件Port＋批准目标协议）：校验Bundle与当前grant；每子任务唯一主执行器；副作用先op051，真实回执op052；op050续租。
6. **Worker → worker-gateway/参考专用服务**（现有op053—064/089/106等HTTPS）：上传及核验材料、保存类型化结果/真实完成事实；执行身份不得读取参考；独立验证和试评使用op088的类型化结果。
7. **Worker → dispatch → 领域owner**（op088 + 同库公开Port）：锁work/work_attempt并核对结果引用/摘要/身份/代次；同事务保存工作/operation完成投影与Outbox；不是再次评分。
8. **control OutboxPublisher → eval.events.v2 → 已登记完成队列 → owner handler**（AMQP至少一次）：消费者Inbox去重后读已提交事实，刷新投影或推进材料屏障；业务提交后ACK。
9. **aggregation/review/assessment等owner → 用户查询/SSE/报告/CI**（公开HTTP/SSE投影）：固定快照统一展示；operation成功、报告成功、质量结论与业务验收分别呈现。

用户查询、普通同步命令和人工评审不经过计算Worker。op022受理完成不表示运行完成；op025批次创建与op083审核记录持久化也不表示人工结果已经锁定。建议生成、外部同步和运维命令由所属control应用服务执行，不能伪装为EXECUTE或新增任意work.kind。

## 进程、插件和环境

| 对象 | 明确职责 |
| --- | --- |
| service | 有独立身份/进程/网络边界的装配单元；api/control/worker-gateway/reference-api分别承担入口、控制和授权。 |
| worker | 出站领取技术作业并回传事实的计算进程；不是业务模块、消息消费者或被测Agent。 |
| executor | 被Worker加载的三类对象执行插件，落实冻结计划和六动作生命周期；不调度全局资源、不正式评分。 |
| adapter | 把六动作协议翻译为API/Web/Container/SDK/Executable或设备调用；实际业务系统仍维护内部执行事实。 |
| sandbox | 不可信代码的受限环境，由批准VM/环境服务提供；不等于Worker主进程，不得继承Worker密钥。 |
| device | 调度登记的独占/受控资源；只有持租约的获准执行才能操作，独立回读和复位决定可否释放。 |
| engine | OpenCompass/AgentCompass/Ragas等可选实现依赖；固定binding/digest，分执行与评分身份，不是新增总调度器。 |

每个评测子任务只有一个主执行器，调用prepare、submit、query、cancel、artifacts、cleanup。模型、Agent、应用执行器只处理冻结要求；被测Agent内部成员调用、分支和业务重试仍归对象系统。评分插件只生成候选结果，控制端assessment校验保存，aggregation决定正式采用及总体结论。

## 全部Worker形态

| Worker | 作业kind | 代码装配与内部实现 | 运行边界 |
| --- | --- | --- |
| asset-worker | IMPORT | `apps/workers/importing`；packages/mapping: ParserRegistry、MappingEngine、RowValidator；packages/worker_runtime: ImportRunner | importing；不可读封存参考；基础进程。只读当前获准源文件；逐行解析/受限映射；参考正文只能写当前IMPORT暂存。完成不自动发布资产。 |
| exec-worker | EXECUTE, VALIDATION, PILOT | `apps/workers/execution`；packages/worker_runtime: ExecutorLifecycle、WorkLoop、ArtifactCollector；plugins/executors: ModelExecutor、AgentExecutor、ApplicationExecutor；plugins/adapters: API/SDK/RemoteContainer/Executable；plugins/simulators、plugins/tools（含EX09） | execution；不可读封存参考；基础进程。正式执行先提交真实attempt完成事实；VALIDATION/PILOT保持独立上下文，不造正式run/attempt。独立验证/试评经op088提交类型化结果；PILOT执行段不含参考。 |
| browser-worker | EXECUTE, VALIDATION, PILOT | `apps/workers/browser`；Playwright受控浏览器进程；plugins/adapters: WebAdapter；packages/worker_runtime: ExecutorLifecycle、ArtifactCollector | execution；不可读封存参考；基础进程。每个工作独立browser context/profile与临时目录；固定脚本/浏览器组合；关闭浏览器不证明业务副作用撤销。独立作业经op088提交类型化结果。 |
| score-worker | SCORE, CALIBRATION, PILOT(SCORE) | `apps/workers/scoring`；plugins/scorers: RuleScorer、ModelJudge、MetricNormalizer；packages/worker_runtime: ScoreRunner | scoring；按工作用途可读参考；基础进程。只评价获准实际材料；SCORE提交候选，CALIBRATION提交固定规格的逐样本结果；不调用对象重跑、不写总体结论。PILOT评分段使用PilotScoringBundle并独立领取工作。 |
| report-worker | REPORT | `apps/workers/reporting`；packages/worker_runtime: ReportRunner；固定模板渲染器与受限文件处理 | reporting；不可读封存参考；基础进程。只渲染固定snapshot/template与允许披露字段；报告失败重试不重跑对象、评分或改质量。 报告经op053上传及op060登记，不编造FORMAL unit。 |
| exec-opencompass | EXECUTE | `plugins/engines/opencompass`；OC01—OC06执行桥接；apps/workers/execution装配 | execution；不可读封存参考；OpenCompass执行组合资格通过后启用opencompass profile。推理输入不含参考；固定镜像/依赖/版本映射。 |
| score-opencompass | SCORE, CALIBRATION | `plugins/engines/opencompass`；OS01评分桥接；apps/workers/scoring装配 | scoring；按工作用途可读参考；OpenCompass评分组合资格通过后启用opencompass profile。Evaluator与模型推理分身份；评分原值经平台规范化。 |
| exec-agentcompass | EXECUTE | `plugins/engines/agentcompass`；AC01—AC06执行桥接；apps/workers/execution装配 | execution；不可读封存参考；AgentCompass确切版本/环境/工具资格通过后启用agentcompass profile。不接管被测多Agent内部编排；Docker Environment另需批准隔离环境，不挂宿主socket。 |
| score-agentcompass | SCORE, CALIBRATION | `plugins/engines/agentcompass`；GS01评分桥接；apps/workers/scoring装配 | scoring；按工作用途可读参考；AgentCompass评分资格通过后启用agentcompass profile。只使用通过资格的Benchmark评分合同，不能直接采信框架总体通过。 |
| score-ragas | SCORE, CALIBRATION | `plugins/engines/ragas`；RS01评分桥接；apps/workers/scoring装配 | scoring；按工作用途可读参考；Ragas指标与模型组合资格通过后启用ragas profile。仅评分，不执行应用；指标/裁判/embedding显式绑定，无映射或NaN不能补零。 |

各Worker均无入站业务端口、业务数据库或MQ凭据。五个引擎Worker是批准组合后的可选镜像；Ragas只有评分形态。VALIDATION/PILOT经op088提交类型化结果，PILOT执行与评分使用不同工作身份和投影；report-worker经op053/op060登记制品。审查及修复记录见文末WA-02/03/06。

| 部署形态 | 资源与代码关系 |
| --- | --- |
| 常规Linux CPU池 | Compose受限容器；不同用途分网络/身份；CPU/内存/并发slots/临时空间；原Worker应用与插件，无新增业务服务 |
| 浏览器隔离池 | 独立浏览器容器或专用VM，单工作上下文；浏览器版本、会话、下载、CPU/内存/并发；apps/workers/browser + WebAdapter |
| GPU/本地模型池 | 同Worker入口的批准GPU镜像/专用主机；执行和评分仍分身份；GPU型号/驱动/CUDA/显存/框架组合；对应plugins/engines或executor独立lock/digest；不是新work.kind |
| 设备/Windows/台架桥接池 | 现场专用受控Worker或受限节点代理，经明确内网网关地址调用；不依赖跨机Compose DNS；设备resource_id、lease/resource_epoch、窗口、初态与复位证据；plugins/tools（EX07/EX09）+批准设备Adapter；工程安全责任归设备现场 |
| 容器/SDK/程序包隔离环境 | 可信Worker通过批准RemoteContainerAdapter/受限节点代理控制专用VM/沙箱；不可信程序不持平台服务令牌；镜像/包摘要、只读输入、输出目录、进程/时间/网络额度；plugins/adapters + 隔离环境供应方协议适配；环境能力未通过资格时不可派工 |

## 派工与完成事件

dispatch根据当前项目、版本、资格、预算、能力、资源租约和服务端并发限额决定领取。op049上报的能力只是声明；不能由容器名称或客户端请求获得额外权限。无匹配返回204并退避。资源占用、work_attempt与技术重试由调度记录；纯人工没有自动Worker工作。

| kind / 专用Bundle | 唯一owner / 完成Port | 完成事件routing_key | control消费队列 |
| --- | --- | --- | --- |
| IMPORT / ImportBundle | `ingestion.import_job` / `ingestion.complete_work` | `work.completed.import` | `eval.work.import.ingestion.v2` |
| VALIDATION / ValidationBundle | `registry.validation` / `registry.complete_work` | `work.completed.validation` | `eval.work.validation.registry.v2` |
| PILOT / PilotBundle | `planning.pilot` / `plan_compiler.complete_work` | `work.completed.pilot` | `eval.work.pilot.plan_compiler.v2` |
| CALIBRATION / CalibrationBundle | `assessment.calibration` / `assessment.complete_work` | `work.completed.calibration` | `eval.work.calibration.assessment.v2` |
| SCORE / ScoringBundle | `assessment.score_job` / `assessment.complete_work` | `work.completed.score` | `eval.work.score.assessment.v2` |
| REPORT / ReportBundle | `results.report` / `aggregation.complete_work` | `work.completed.report` | `eval.work.report.aggregation.v2` |
| EXECUTE / ExecutionBundle | `workflow.run` / `workflow.complete_work` | `work.completed.execute` | `eval.work.execute.workflow.v2` |

以上全部队列来自现有 `work-routing.json`，exchange为`eval.events.v2`。不新增Worker专属MQ队列。其他kind先按类型持久化；VALIDATION/PILOT在op088同事务保存类型化结果，再提交工作/owner/operation/Outbox；事件处理器只刷新事实投影和屏障，不再次创建结果。消费者Inbox与业务事务提交后ACK；各队列的既有`.dlq`保留原event_id重放。

## 启动登记、执行与异常

- 平台构建Worker/插件镜像和能力manifest；通过相关资格用例。
- infra发布清单固定镜像/合同/配置摘要、独立服务密钥及允许池；控制端使用同版批准记录。
- Worker启动验证本地镜像/合同版本、网关证书/出口、插件与临时目录；readiness通过后调用op049。
- dispatch将身份、批准记录与请求worker_id/pool/build_digest/capabilities交叉校验，再按服务端slots和当前工作统计限流。
- 变更先DRAIN，核清在途及资源后更新批准记录；新实例不复用仍活跃实例身份。

登记最少包含：worker_id/服务主体、pool、build_digest、component_versions、protocol_version、capabilities、allowed_work_kinds、allowed_purposes、slots、network_zone、worker_gateway_endpoint、reference_endpoint按需、egress_policy_version、generation。这些字段及批准清单已写入config.schema.json，具体合同见WA-04；不新增自注册HTTP或Worker表。

| 运行库目标文件 | 职责 |
| --- | --- |
| `packages/worker_runtime/work_loop.py` | 领取/退避/并发槽/生命周期与信号组织；不实现业务结果规则。 |
| `packages/worker_runtime/gateway_client.py` | HTTP DTO、短期授权、幂等键、请求关联与重试；无DB/MQ。 |
| `packages/worker_runtime/heartbeat.py` | generation/work epoch/严格sequence续租；取消指令由op050.control传达，并更新work_grant。 |
| `packages/worker_runtime/plugin_loader.py` | 按精确manifest/digest/能力装配插件，禁止任意名称动态加载或运行时装依赖。 |
| `packages/worker_runtime/artifacts.py` | 允许目录、大小/媒体、摘要、op053上传/op054提交与断点补交。 |
| `packages/worker_runtime/executor_lifecycle.py` | prepare/submit/query/cancel/artifacts/cleanup及动作账本引用；未知副作用先核查。 |
| `packages/worker_runtime/recovery.py` | 持久checkpoint引用、迟到事实与恢复；不自行复活终态业务流程。 |

| 条件 | 责任动作与结果 |
| --- | --- |
| 传输超时，命令受理情况未知 | 保持同幂等键读取/重试原请求；不重新执行外部动作。 |
| 可重试技术失败且无未知副作用 | control在max_attempts内建新work_attempt；逻辑action_id保持，技术重试不增加独立样本。 |
| 租约过期/撤权/代次变化 | 停止新动作；旧回执只经当前获准核查路径保留事实，不取得推进权。 |
| 取消 | 停止新动作，查询在途并执行支持的cancel，收集必要材料后核验cleanup；op050传达控制指令和受限work_grant，服务端从取消提交起拒绝新动作。 |
| 清理/独立终态未知 | 资源QUARANTINED，保留核查待办；没有证据不标CLEANED/AVAILABLE。 |
| S3已上传、登记事务失败 | 保留暂存，同键补交；正式材料只在服务端核验并提交后可用。 |
| 完成消息重复/乱序/消费者失败 | 按既有Inbox和aggregate_version处理；5/30/120/600/1800秒后进各已登记DLQ，修复重放沿原event_id。 |
| 进程/宿主机重启 | 由infra恢复容器/存储，控制端按持久工作与租约核查；重启本身不推断业务成功、取消或清理完成。 |

## 权限和隔离

- Worker与不可信插件无业务DB/RabbitMQ凭据；只有control消费完成事件。
- 执行网络没有reference-api或data网络；评分凭工作用途grant读取最小参考。
- 被测代码/SDK/容器不继承Worker service_key；只接收输入和受限输出目录。
- 浏览器与脚本不因能够访问内网网关而获得服务身份；秘密在可信运行库，不注入被测页面/环境。
- 所有对象/模型/依赖/遥测通过批准出口；默认拒绝任意公网与内部管理地址。
- 当前项目、任务、work、用途、generation、work epoch、resource epoch由服务端核验；客户端声明不授予权限。

## 三仓库代码交付

### ai-evaluation-platform

生产前端、控制服务、Worker/插件、唯一机器合同及业务迁移。

```text
web/{src/app,src/features,src/shared,src/generated,package.json,pnpm-lock.yaml,Dockerfile}
apps/{api,control,worker_gateway,reference_api}
apps/workers/{importing,execution,browser,scoring,reporting}
packages/backend/src/eval_platform/{16模块}/{domain,application,ports,infrastructure}
packages/{contracts,mapping,worker_runtime}
plugins/{executors,adapters,simulators,tools,scorers,engines/{opencompass,agentcompass,ragas}}
contracts/{http,events,schemas,plugins,interfaces}
migrations/
build/；pyproject.toml；uv.lock
deploy/local/；docs/decisions/
tests/{unit,contracts,integration,e2e,security,recovery}
```

交付：独立前端/API/Worker镜像digest；合同和配置Schema/生成DTO；业务迁移制品；权限网络健康检查合同。

### ai-evaluation-infra

部署、主机/网络/身份供应、中间件、备份恢复与发布组合。

```text
compose/{infrastructure.yaml,platform.yaml,observability.yaml}
environments/{dev,test,prod}
services/{postgres,rabbitmq,object-storage,gateway}
monitoring/
provisioning/；backup/；recovery/
scripts/；tests/；runbooks/
releases/
```

交付：引用平台已构建镜像的环境编排；发布组合/合同/迁移/配置摘要；环境就绪、备份恢复和出口验证记录。

### ai-evaluation-uiux

设计、PRD追踪、开发工作包、演示原型及只读文档站。

```text
docs/{development-baseline,engineering-baseline,interface-directory}
dist/design/
src或现有原型页面及示例数据目录（沿本仓库结构）
scripts/（设计生成和校验）
tests/（原型与文档验证）
```

交付：带来源/版本的设计与接口快照；图示和开发追踪；独立GitHub Pages；无生产运行依赖。

平台提供业务镜像、唯一合同、配置Schema和迁移制品；infra只引用已验证版本部署并执行备份恢复；uiux发布带版本设计快照，不成为生产运行依赖。各仓库结构图应保持此方向。

## 验收与合同修复记录

| 编号 | 可观察验收 | 主责工作包 |
| --- | --- | --- |
| WA-AC01 | 分别提交七种kind；仅匹配批准Worker可领取，错误kind/目的/镜像/epoch/权限拒绝 | WP-02, WP-10 |
| WA-AC02 | 无工作204；并发领取不双领、不中途超slots；项目公平、资源不足保持QUEUED | WP-10 |
| WA-AC03 | 执行到真实对象/设备/沙箱，再到文件核验、领域结果、op088、完成事件/SSE全链关联 | WP-11, WP-12, WP-13, WP-16, WP-24, WP-41 |
| WA-AC04 | 纯人工或已有记录不创建虚构EXECUTE/work_attempt；技术验证/试评/校准不伪造正式run | WP-15, WP-17, WP-19, WP-20, WP-24 |
| WA-AC05 | 杀Worker、丢完成回执、重复消息、乱序、租约过期均不重复副作用或推进旧流程 | WP-10, WP-16, WP-23, WP-41 |
| WA-AC06 | 取消有实际传达界限；未知副作用经query核查；清理失败隔离且设备不能重新领取 | WP-10, WP-11, WP-12, WP-17, WP-35, WP-41 |
| WA-AC07 | 执行器/对象/浏览器不能读参考、DB/MQ或偷取Worker凭据；评分只读本任务授权投影 | WP-03, WP-05, WP-08, WP-27, WP-41 |
| WA-AC08 | 每种获准接入真实代表完成成功/拒绝/超时/取消/采集/清理，框架按锁定组合独立资格 | WP-09, WP-11, WP-12, WP-27, WP-33, WP-37, WP-38, WP-39 |
| WA-AC09 | 三仓库交付匹配合同/config/migration/digest；目标平台全新环境可起、停、升级与恢复 | WP-02, WP-05, WP-40, WP-41 |

以下审查问题已完成合同修复与本轮复核；32项Worker正反例已通过，统一目录/页面由主线程同源生成。真实设备型号、端点、窗口等作为相应正式节点配置，不阻断无关技术开发。

### WA-01 · closed_design_contract_verified

原问题：完成事件队列易被误当Worker作业队列。

已定义修复：Worker只用op049领取；七队列由control处理器消费，结果先提交再通知。

验收：路由图区分HTTP派工与AMQP完成事件；Worker镜像/网络没有MQ凭据。

### WA-02 · closed_design_contract_verified

原问题：op014由execution控制服务受理、registry持久化的Port链未明确；独立验证报告缺类型化提交与result_ref形成方式。

已定义修复：保留op014执行器所属；execution应用控制服务调用registry公开Port创建/保存验证owner。Worker只提交验证事实，registry唯一写validation/validation_spec。

```json
{
  "target": "openapi.WorkCompletion的VALIDATION分支；execution→registry Port",
  "fields": {
    "result_ref": "等于ValidationBundle.validation_id",
    "result_payload": "ValidationCompletionPayload{validation_id,config_hash,material_hash,checks:[{check_ref,outcome,validity,evidence_ids,reason}],cleanup_evidence_ids}"
  },
  "transaction": "op088锁work/work_attempt后调用registry Port校验固定check集合与材料，保存registry.validation.evidence_set并计算结果hash；与工作完成同事务。证据仍由evidence模块提前提交。",
  "restrictions": "不允许Worker写approved_by/资格决定；技术验证完成与所需专业批准分开，不造正式run/attempt。"
}
```

验收：验证完成/失败/重复/迟到可提交，归registry且不生成正式run/attempt。

### WA-03 · closed_design_contract_verified

原问题：自动试评的执行与评分用途未分段；结果引用写入路径不完整，不能给同一执行身份发参考。

已定义修复：保留PILOT owner和既有队列，补独立执行/评分投影与阶段回传；人工试评继续用户review路径，owner检查阶段屏障后完成。

```json
{
  "target": "PilotBundle、WorkCompletion的PILOT分支、dispatch.work_item.spec_ref/logical_intent",
  "fields": {
    "phase": "EXECUTE | SCORE；控制端按固定spec分段，MANUAL评审不创建Worker",
    "execution_projection": "PilotExecutionBundle{pilot_id,phase=EXECUTE,phase_result_key,config_hash,material_hash,object_ref,access_profile_ref,executor_ref,execution_cases,resource_grants,allowed_purposes=[PILOT_EXECUTE]}；不带PilotStart或expected_observation",
    "scoring_projection": "PilotScoringBundle{pilot_id,phase=SCORE,phase_result_key,config_hash,material_hash,spec,evidence_refs,scorer_ref,metric_refs,reference_grant_id(按需),resource_grants,allowed_purposes=[PILOT_SCORE]}",
    "result_ref": "等于pilot_id",
    "result_payload": "PilotPhaseCompletionPayload=PilotExecutionCompletionPayload|PilotScoringCompletionPayload；op088中result_ref=pilot_id"
  },
  "transaction": "同PILOT kind，不同logical_intent=pilot_id/config_hash/phase/case_group；owner逐阶段追加planning.pilot.result并守卫不可变已收录摘要。完成一子段仅完成该work，所有必需子段+人工试评/分歧屏障满足才完成pilot/operation。",
  "restrictions": "执行段永不含reference/rubric/评分令牌；评分段不能调用对象；独立上下文沿EvidenceContext.PILOT，不生成正式score_job/manifest。"
}
```

验收：自动/人工/混合试评各可完成；执行子段无参考，评分子段无对象调用；不得伪造正式manifest/score_job。

### WA-04 · closed_design_contract_verified

原问题：Worker身份/池/build/capabilities/slots/网关地址的可信配置与登记字段未落可验证合同。

已定义修复：先采用发布配置中的批准Worker清单，不新增自注册HTTP/表；服务身份与批准记录匹配，客户端capabilities只作声明。

```json
{
  "target": "code-framework/config.schema.json及平台配置合同",
  "fields": {
    "WorkerConfig": "worker_id,pool,build_digest,protocol_version,component_versions,capabilities,allowed_work_kinds,allowed_purposes,slots,worker_gateway_endpoint,service_key_file,generation,egress_policy_version",
    "ApprovedWorkerRegistration": "service_subject,worker_id,pool,build_digest,allowed_capabilities,allowed_work_kinds,allowed_purposes,max_slots,network_zone,config_hash,enabled",
    "secret_scope": "配置只存secret路径/引用；批准清单位于control/worker-gateway的部署配置，Worker不能通过claim请求改写。"
  },
  "restrictions": "沿op049字段核验服务端批准记录；不新增HTTP注册、自签权限或worker数据库表。"
}
```

验收：未批准worker、冒用pool、错误digest、能力越权/超slots均拒绝领取；合法扩容使用新实例身份。

### WA-05 · closed_design_contract_verified

原问题：运行中取消/隔离指令到Worker的可执行通道以及后续query/cancel/cleanup许可未明确。

已定义修复：沿现有heartbeat明确控制指令或既定拒绝原因与后续核查授权；不新增Worker入站服务或队列。

```json
{
  "target": "op050Response与WorkClaim当前授权语义",
  "fields": {
    "control": "{action:CONTINUE|CANCEL|ISOLATE,command_id,reason_code,requested_at,deadline_at,allowed_actions:[query,cancel,artifacts,cleanup]}",
    "worker_config": "heartbeat_interval_ms/request_timeout_ms/max_missed_heartbeats，以配置与验收共同固定",
    "work_grant": "op050每次返回轮换签名票据；CANCEL/ISOLATE时仅允许原工作query/cancel/artifacts/cleanup及必要完成事实，不准prepare/submit"
  },
  "restrictions": "不建立Worker入站/MQ通道；检测界限=冻结心跳间隔+请求超时。服务端从取消事务起即拒绝新副作用；Worker获指令后幂等query/cancel/收集/cleanup，未知或失败保持隔离。现有op064/核查接口承担释放。"
}
```

验收：长任务在规定心跳界限内停止新动作；未知副作用核查、清理失败隔离；取消ACK不直接释放资源。

### WA-06 · closed_design_contract_verified

原问题：报告Worker只有snapshot上下文，op053仅返回upload_id；op054需要证据unit上下文而op060要求file_id，报告制品登记链不闭合。

已定义修复：复用op060接受upload_id；aggregation调用evidence公开文件提交Port核验并取得file_id，不制造FORMAL unit。

```json
{
  "target": "op060Request及ReportService→evidence文件Port",
  "fields": {
    "artifact_reference": "file_id与upload_id二选一；upload_id路径另带content_hash",
    "file_commit_port": "EvidenceFile.commit_report_artifact(ctx,upload_id,report_id,snapshot_id,content_hash,uow)→file_id"
  },
  "transaction": "evidence唯一写file_object，aggregation写results.report；若同库公开Port可共用UoW，S3核验在提交前；同报告同摘要幂等。",
  "restrictions": "只接受当前REPORT work授权的上传；已登记file_id仍校验当前项目/用途/报告绑定；不新增HTTP、表或EvidenceContext类型。"
}
```

验收：只凭ReportBundle/op053/op060即可登记制品并完成REPORT；缺hash、跨报告上传和伪造unit拒绝。

## 来源入口

- 当次主PRD读取：[逐章实读记录](source-reading-20261202.md)，本专项直接使用§4.2—4.6、§5、相关FR及§12。
- [Worker机器映射](worker-architecture.json)；[工作路由](contracts/work-routing.json)；[异步命令](contracts/operation-registry.json)。
- [OpenAPI与Bundle](contracts/openapi.json)；[事件合同](contracts/event-contracts.json)。
- [代码框架](code-framework/README.md)；[工程选型与三仓库规范](../engineering-baseline/技术栈基线与开发规范.md)。

合同验证：`python docs/development-baseline/code-framework/test_worker_contracts.py` 的 32 项检查通过；EX09 为 23 项，完整 FR 合同为 74 项。当前合同含 154 个 HTTP、449 个 Schema、119 张表；54 项 PG19/PGlite WASM 数据库约束检查通过。WA-01—06 已在本轮关闭，生产 Worker 实现、目标 PG17 迁移和真实环境运行验收仍按工作包交付。
