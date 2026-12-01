# Agent B 第 2 轮修订与第 3 轮残余修复

日期：2026-12-01。修改范围严格限于仓库 `docs/development-baseline/contracts`、`database`、`code-framework`；未修改 dist/design、docs/interface-directory、站点生成脚本，未提交或发布。接口目录与 PRD 路由镜像由主代理从最终同源目录同步。

## 已完成的机器合同与数据库修订

| 问题 | 实际修订 | 主要可读/机器入口 |
| --- | --- | --- |
| B-01 正式归属 | FORMAL EvidenceContext、ExecutionBundle、ScoringBundle、SnapshotView、记录接收及正式人工分派增加 flow_id；score_job/context/review.batch/snapshot/import_job 增加归属；flow/manifest/unit 复合外键；同 flow 最多一个真实 run；快照采用和评分证据有跨 flow SQL 守卫 | openapi.json、catalog.json、schema.sql；相关事件 payload |
| B-02 不完整草稿 | 新建 PlanDraftConfig，递归允许未填业务配置，保留已填值类型/枚举/未知字段限制；PlanPage.draft 与 op018 引用草稿 Schema；plan_revision 的未定采集/评分方式可空，READY/FROZEN 要求完整 | PlanDraftConfig、PlanPage、PlanConfig、planning.plan_revision |
| B-03 异步回执 | 16 种 command_type，与 Worker kind 分型；覆盖全部 16 个异步 HTTP 入口及内部 SCORE。op045 区分用户领域授权与绑定订阅集成主体的自身触发回执；operation 幂等键含 project/主体/command_type/intent_key | operation-registry.json、op045、Receipt、access.operation_job |
| B-04 参考关联 | op056 改为 import_id,row_key 暂存；op109 关联已提交候选/sample；op110 关联已锁定人工参考。主库待关联意图、reference 服务独立回执分别持久化；未 ATTACHED 不发布；无跨进程 UoW | op056/109/110；ingestion.reference_attachment、reference.link_receipt；ReferenceClient |
| B-05 资源租约 | 公共领取响应和适用 Bundle 携带 ResourceGrant，含 generation；人工 start 返回 attempt 与 grants；op111 真实用户心跳，不造 work_attempt；人工执行保存心跳序号与摘要 | op049/085/111、ResourceGrant、workflow.manual_execution |
| B-06 消息与路由 | 统一 EventEnvelope/2.0；correlation_id 为主字段，trace_id 仅可选追踪；七种 kind 精确对应 owner/Port/消费者/队列。review.completed 支持 FORMAL_SCORE/REFERENCE_LOCK；参考用途不进入对象质量聚合 | events.schema.json、event-examples.json、event-contracts.json、work-routing.json、states.json |
| B-07 快照发布 | 创建事务提交即发布；published_at 与 publication_state=PUBLISHED 不可变；正式 SnapshotView 质量必填三态；非质量预览/参考不创建正式对象质量快照 | SnapshotView、results.snapshot、snapshot.published |
| B-08 追踪与目录 | 机器示例路径 orchestration 改 workflow；CT22 改 SCORE，CT26 只读 SnapshotReader，CT29 为 UsageService；完整 FR/工作包与目录投影由 A、主代理同步 | modules.json、ports.py、technical-ports.csv；A 的任务文件 |
| A-06 人工工时 | op112 追加本人有效工时，op113 业务核实，op114 当前授权范围读取及刷新；明确六类有效活动、不含等待；更正线性追加，只统计已接受且未被已接受后继替代的条目；未定价不填金额零 | EffortEntryView、op112—114、dispatch.effort_entry/confirmation/effective_effort |

当前总计为 **114 个 HTTP 接口、105 张表、17 种事件、7 种 Worker kind**。保留 op001—108；新增 op109—114。新增表只有五张：ingestion.reference_attachment、reference.link_receipt、dispatch.effort_entry、dispatch.effort_confirmation、dispatch.engine_receipt。engine_receipt 由 dispatch 唯一维护，op061 根据已绑定 invocation 用途路由事实，Worker 不指定 owner。

## 新增路由与精确语义

| 编号/路由 | 提供者、输入与结果 | 权限、幂等与异常 |
| --- | --- | --- |
| op109 POST /internal/v1/references/stages/{id}/attach | reference；import_id,row_key,sample_id,reference_version_id,content_hash,expected_stage_version → item_id,ATTACHED,hash,版本 | IMPORT 服务用途；同项目目录引用；稳定暂存/行键；错摘要、过期、错项目、版本冲突拒绝；失联重放原回执 |
| op110 POST /internal/v1/references/link-candidate | reference；locked_result_id、精确候选/sample、封存引用、source_hash/content_hash、purpose_grant_id → receipt/item | REFERENCE_LOCK 当前服务授权与锁定材料投影；同 locked_result/version/sample 幂等；跨服务不共享事务 |
| op111 POST /api/v1/manual-executions/{id}/heartbeat | dispatch；sequence,generation,lease_id/resource_epoch 集合 → 续租 grants | 当前指派操作员；数据库时钟；旧代次/到期/撤权拒绝，异内容同序号冲突，资源隔离待核查 |
| op112 POST /api/v1/tasks/{id}/effort-entries | dispatch；活动、有效分钟、日期、来源及说明，可选 flow/supersedes → PENDING entry | 真实用户本人；服务端写主体；Idempotency-Key 持久化 source_entry_key；更正用新键，不能分叉或改他人条目 |
| op113 POST /api/v1/effort-entries/{id}/confirmations | dispatch；expected_revision,ACCEPTED/RETURNED,reason → 确认修订和有效分钟 | 当前业务负责人/明确核实授权；锁条目与更正链；追加决定，不改历史，CAS 冲突重读 |
| op114 GET /api/v1/tasks/{id}/effort-entries | dispatch；cursor/limit/view、可选 activity/status → 条目、确认历史/版本、更正链、最新决定、有效值、allowed_actions | 默认 self；pending_confirmation/all_authorized 需对应权限；先鉴权后分页，游标绑定主体/条件/权限；不默认泄露他人记录 |

所有新命令沿用项目校验、身份、错误结构；完整 request/response、Header、幂等及 401/403/404/409/410/422/503 按适用情况在 OpenAPI 中定义。工时核实是业务有效工时验证，不扩展财务支付或过账。

## 第 3 轮直接修复的边界

- 正式质量：必要人评先判，之后有效强制失败，再判门槛/资格/材料/统计缺口；正式缺口为 INCONCLUSIVE。探索预览或 REFERENCE_LOCK 才不生成正式质量。reference_rules.py 及 8 个测试同步。
- 参考准备：纯 REFERENCE_PREPARATION + EXISTING_RECORDS 不要求对象或接入；FORMAL_SCORE、实际 AUTO/MANUAL 或 OBJECT_EXECUTION 来源仍要求对象。参考目的必须有精确候选、样本、协议、用途和来源；服务端核实来源，不能由自报字段绕过。正式完整性守卫只在预检 READY/冻结适用，草稿可缺项。
- 未启动人工批次：DRAFT/CANCELLED 可缺 manifest/flow；其他正式状态必须绑定。已绑定正式批次取消也不得清空或更换 flow/manifest/task，SQL 触发器拒绝。
- 工时更正：UNIQUE(project_id,supersedes_id) 允许多个根，但每条最多一个后继；禁止自指，核同任务/同人/同日期。待确认或退回的后继不抹去旧确认；已接受后继替换整个祖先链一次，不累计多份。
- PILOT operation 只有完成屏障通过且状态 COMPLETED 才是 SUCCEEDED；FAILED/CANCELLED 映射对应 operation 终态。

## 给正文的集中定义文本

1. **正式结果归属（详设 §3.1/§6.2）**：每次正式启动以 flow_id 区分；技术恢复留在原 flow，终态重跑新 flow。跨流程只显式复用获准的精确材料，当前流程重新建立候选评分或锁定结果；adoption 不直接指向其他流程结果。flow 的实际 run 可缺，已有记录不得伪造 run/attempt。
2. **参考事务（§4.3/§18.6）**：先暂存，主库提交样本/候选及待关联意图，参考服务本地关联并回执，主库保存精确回执后才开放发布。失败保持待关联；同键补交不重复引用，未关联暂存不可读。人工参考使用 REFERENCE_LOCK 授权的 op110，不与 IMPORT 身份混用。
3. **人工资源（§5.4/§18.4）**：资源授予含恢复 generation、资源 epoch 和期限；人工按当前指派以 op111 续租。失败停止新动作、隔离并核查，不把到期当清理成功。
4. **工时（§8.1）**：op112 仅收六类有效工时；等待通过任务/阶段记录单列。稳定提交键从 Idempotency-Key 持久化；更正用新键并沿链尾追加。只有已接受且未被已接受后继替代的条目计有效工时。op114 按当前权限可回读核实和更正历史。
5. **快照（§6.5/§6.6）**：正式对象结果创建事务提交即 PUBLISHED，始终为三态之一；参考锁定的终点是锁定参考及候选关联发布，不进入正式对象质量快照。

以上业务规则集中定义后，其他章节只引用对应编号。机器字段与状态以同一 baseline 源生成页面，不另写第二套定义。

## 验证证据与边界

- `code-framework/validate_convergence.py`：519 项合同/样例/路由/字段/SQL 语法检查通过，覆盖 114 个接口、105 张表和 17 个事件；输出 `contracts/validation-results.json`。
- `code-framework/test_reference_rules.py`：8 个规则测试通过，含正式缺门槛、必要人评优先及参考/预览不产正式质量。
- `code-framework/ddl_smoke.mjs`：105 张表完整 DDL 在临时 PGlite 0.6.1、PostgreSQL 19 WASM 中执行成功，15 项实际 SQL 约束场景通过，含跨 flow 采用拒绝、同 flow 采用成功、不可变快照、未启动人评取消、取消不清归属、工时分叉拒绝、退回更正保留原值及已接受后继只计一次。输出 `database/ddl-smoke-result.json`。
- 该 WASM 验证不是目标 PostgreSQL 17 部署验收；未声称已运行真实授权服务、Worker、浏览器、设备、消息系统或真实并发。对应工作包仍须执行这些联调和验收。

源入口：[R1 独立问题清单](</Users/heyrain/Documents/ChatGPT/New project/output/design-convergence-20261201/review-b-r1.md>)；机器源位于 `github-design-publish-20261126/docs/development-baseline/`，当前主 PRD 证据范围见同目录上级评审输出的 `source/prd-*-notes.md`。
