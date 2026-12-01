# Agent A · 第 3 轮最终交叉复核

日期：2026-12-01。本轮直接核对合并后的开发指南、详细正文、OpenAPI、operation/work 注册表、数据库目录与 DDL、接口目录和任务源。未把源读取限制或实际环境待配置项列为技术开发阻塞。本轮内的最后修正仍属于第 3 轮，不增加第 4 轮。

## 结论与关闭状态

**通过。本评审范围内没有剩余技术开发阻塞。** 主体合同已达到按模块开发、联调和逐项验收的细度。A-01—A-06 已实际修复；本轮发现的参考准备无对象条件 A-07 和未启动人工批次取消 A-08 也已在同轮修改、重新生成并复核关闭。工时写入—刷新读取—业务核实—更正链形成闭环。

| 编号 | 复核结论 | 实际证据 |
| --- | --- | --- |
| A-01 | 关闭 | op018 使用 `PlanDraftConfig`；PlanPage.draft 可缺项；effective 仅完整解析后返回；草稿已去掉完整对象/材料证明守卫，预检/冻结继续使用正式 PlanConfig。 |
| A-02 | 关闭 | `operation-registry.json` 覆盖全部 202 入口，并区分 command_type、owner、完成条件和查询主体。review.batch、review.audit_decision、trigger_receipt、proposal、无 flow 的 task cancel 均有合法归属。op025/op083 的 SUCCEEDED 仅代表命令持久化；集成查询只看自身订阅。 |
| A-03 | 关闭 | `traceability.json` 的 32 项场景主责、支持、验收包和章节已落实；B1 的 WP-03/45/46 及 WP-24、B3 的模型/端侧/Factory 各包关联正确；WP-02 不等待全部外部条件，WP-41 显式依赖 WP-24。 |
| A-04 | 关闭 | `work-routing.json` 固定七类工作及唯一消费者，AUTO_SCORE 节点映射 SCORE；CT22 入队返回 work，CT25.2/25.3 只读候选/锁定结果，聚合仍由结果与报告负责。VALIDATION 的目录归属由 registry 控制端管理，执行器只提交实际验证事实，不影响唯一写入权。 |
| A-05 | 关闭 | 在线附录 C 显示 PlanState、ReviewBatchState、RunState、CleanupState、OperationState 的完整枚举与 Schema；无需附件下载补足规格。 |
| A-06 | 关闭 | op112/113 为用户工时录入和业务核实；新增 op114 以当前权限分页返回精确 revision、确认历史、更正链、有效条目和允许动作。WP-45 已加入 op114 主实现及刷新/越权/确认验收。WP-24/41/44 各承担基线、复测、最终确认。在线附录已显示 op114 及工时视图，接口总数已更新为 114。 |

## A-06 本轮发现并修复：工时缺少读取入口

**级别：P1；影响 B1 工时核实，不阻断无关模块。** 最初只有 POST op112/113；op112 回执没有工时明细，op043 仅有 accounts/unknown_usage，TaskView 也无相应投影。业务负责人无法刷新后查待核实条目或取得正确 confirmation revision，因此不能完成真实多人核实闭环。

主代理接受后，B 已补：

- `GET /api/v1/tasks/{id}/effort-entries`，operationId=op114。
- `view=self/pending_confirmation/all_authorized`；默认本人，核实/管理范围由当前授权决定，先鉴权再分页，不泄露无权计数；游标绑定查询、主体与权限版本。
- `EffortEntryView` 包含原始条目、latest_decision、confirmation_revision、confirmation_history、correction_chain、effective_entry_id、effective_duration_minutes、allowed_actions。
- WP-45 已加入唯一主实现和验收：刷新后读取本人记录或获准待核实范围，跨任务拒绝，以返回的精确 revision 调用 op113。

**关闭验证：** 已直接读取最终 DTO 与路由字段，并核对任务源主实现归属。最后生成结果的 `#api-op114`、`#schema-EffortEntryView`、`#schema-EffortConfirmationView` 和 `#schema-op114Response` 已在线可读；全站接口计数已更新为 114。

## A-07 · P1 · 参考无对象条件已统一并关闭

**影响：** 纯参考整理进入 READY/冻结的规则。当前正式 Schema 已有可执行分支：`purpose=REFERENCE_LOCK`、`acquisition_mode=EXISTING_RECORDS`、`reference_material_origin=REFERENCE_PREPARATION` 时，可不提供 object_version_id/object_strategy；其他适用分支仍需精确对象。该分支不创建对象质量快照。

**本轮首次读取时的矛盾定位：**

- 详细设计 `#s20` §4.4 首段仍写“object_version_id 在准备阶段允许为空，冻结前必须明确”。
- `#s22` §5.1 写“有效配置内固定对象”，没有条件。
- `#s71` §18.1 无条件“验证 ObjectStrategy 判别联合”。
- `#s23` §5.2 的发布状态检查没有区分本次待锁定的 reference_candidate_ref 与其他已发布输入；如果实现统一要求所有引用先发布，会阻断要通过本流程才能发布的参考候选。
- `workflow.task.object_version_id` 的字段说明原为“冻结前固定对象”；B 已改成与 PlanConfig 一致的条件文字。

**本轮给出的精确替换文本：**

§4.4 首段替换为：

> 新需求可以先保存目标，对象版本在准备阶段允许缺省。正式对象评分、AUTO/MANUAL 实际对象采集，或参考材料来源为 OBJECT_EXECUTION 时，进入 READY/冻结前必须固定精确对象版本及对象策略。纯参考准备使用 REFERENCE_LOCK + EXISTING_RECORDS + REFERENCE_PREPARATION，可不指定对象版本；须固定参考候选、样本、材料来源和人评协议，不补造对象、run 或 attempt。

§5.1 的有效配置说明替换为：

> 有效配置固定材料、资产、逐指标评分、统计、资源与参数；对象版本和对象策略按 §4.4 的适用条件固定。纯参考准备固定本次参考候选及样本，不生成对象总体质量。

§5.2 预检段补充：

> REFERENCE_LOCK 的 reference_candidate_ref 是本次待锁定/待发布目标，允许尚未发布；其他输入仍按其适用发布及资格规则校验。对象、接入和对象策略检查仅在 §4.4 的对象必需条件成立时执行；纯参考准备仍需材料、样本、协议、人员和用途授权完整。

§18.1 第二步改为：

> 按 purpose、取得方式及 reference_material_origin 确定对象是否必需；必需时验证 ObjectStrategy 判别联合，否则验证参考候选、样本及协议分支。其余资产引用、逐指标输入映射和用途校验保持适用规则，scoring_mode 仍由规则集合派生。

**关闭验证：** 最终在线 `#s20/#s22/#s23/#s71` 已分别按上述条件更新；PlanConfig 与 workflow.task 字段说明一致。合法纯参考准备分支不需虚构对象，末节点为 REFERENCE_PUBLISH；将来源改为 OBJECT_EXECUTION 或取得方式改为 AUTO/MANUAL 后，Schema 与预检规则要求对象/策略。FORMAL_SCORE 同样必须有对象。目标候选允许尚未发布，其他输入继续受适用发布及资格校验。此处核验的是可执行合同，实际链路按 WP-08/15/20 的开发验收执行。

## A-08 · P1 · 未启动人工批次取消的 DDL 例外已关闭

原 `review.batch` 约束为 `state='DRAFT' OR manifest_id IS NOT NULL` 和 `state='DRAFT' OR (manifest_id IS NOT NULL AND flow_id IS NOT NULL)`。因此草稿批次在 task 无 flow 时转 CANCELLED 会失败，与无 flow 的任务取消不一致。

B 已改成 `state IN ('DRAFT','CANCELLED') OR ...`。READY、IN_REVIEW、ARBITRATION、PENDING_AUDIT、LOCKED 仍必须绑定 manifest/flow；`review.guard_batch_binding()` 在旧 flow 已非空后禁止改写或清空 task/manifest/flow。允许取消草稿，没有允许正式绑定被解除。

**关闭验证：** 无 manifest/flow 的 DRAFT 可转 CANCELLED；相同记录不能转 READY/IN_REVIEW/LOCKED。已绑定正式批次可取消，但清空或更换绑定被拒绝。已核对最终目录约束与 DDL 触发器。

## 更正链及其他一致性核对

检查工时更正时曾按目录和汇总视图提出并列 B/C 更正可能重复计时的疑点；继续核对完整 DDL 后确认，已有 `guard_effort_correction()` 锁 prior、校验同任务/同人/日期并拒绝已有后继，且有唯一索引。该疑点不列为未关闭阻塞。最终 catalog.unique 已列 supersedes_id 唯一约束，并增加禁止自指 CHECK；来源键也有 recorded_by/source_entry_key 唯一约束。有效工时按已接受且没有已接受后继的当前事实计算；待确认或退回的更正不抹掉旧已确认事实。

两个发布整理项也已随最后生成完成：

1. overview CT29 已按当前裁定的计量 Port 重新生成，不再写“冲正追加”，与本期交付范围一致。
2. 接口目录 CT25.2/25.3/CT26.1/CT29.1 的 `component` 已同步裁定名称，不再含“待明确”；全站计数随 op114 更新。

## 允许进入开发的边界

最终闭合检查完成：草稿读写分型、16 个异步入口的唯一注册和合法 owner、7 类 work 路由、5 组原空白状态枚举、114 个接口唯一主实现包及 B1/B3 依赖等 16 项针对性检查全部通过。工作包验证记录已更新为第 3 轮和 114 个接口。在线参考条件、op114/工时视图及目录名称也已逐项回读。

研发可以按已经明确的分型、唯一写入权、正式流程归属、追加事实和任务依赖开展实现；运行验收按工作包记录实际证据。本结论确认设计可执行性，不把静态检查替代实现测试。

