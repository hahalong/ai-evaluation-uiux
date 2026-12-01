# Agent A：88 条 FR 与 Worker 终审签核

2026-12-02，继续并完成原第 3 轮。**A 负责的 88/88 条 FR 已覆盖，FA-01—11、R-FINAL-01 及 WA-01—06 已关闭，当前无剩余开发合同阻断。** `prd-alignment-fr.json` 已置 `full_prd_alignment_passed=true`，覆盖为 88/0/0/0；这是本专项设计签核，整份基线还需主线程合并 B 的独立结论并通过统一生成和 release 门槛。

主线程已正常浏览主 PRD §1—14 全文、表格和关键配图；A 逐条依据 §6.1—6.15 的当次实读记录核对 88 条 FR（8/8/7/7/7/6/6/7/4/4/4/4/6/4/6）。[来源记录](../source-reading-20261202.md)是逐章实读转述，非原文导出；外链专项分册不冒称重新通读。每项来源行、条款检查、设计锚点、真实接口、物理表唯一写入者、单一主责工作包及验收保存在 [FR 对照表](../prd-alignment-fr.json)。

| 已关闭 ID | 原缺口 | 最终修订 |
| --- | --- | --- |
| FA-01 | 导入缺预览、sheet/表头及映射确认合同 | op146/147预览→op009确认；ImportBundle.mode PREVIEW/COMMIT及op058类型化预览回传；ingestion.import_job固定源修订/selection；PREVIEW不建候选。 |
| FA-02 | 任务类型目录只有自由字符串 | pipeline新增TASK_TYPE显式子型，沿两确认发布，op148投影目录；PlanConfig.task_type_ref精确引用，目录发布不等执行就绪。 AssetClassification在草稿/版本持久化并入内容hash；业务线/精确任务类型筛选有实际写入来源，发布校验精确TASK_TYPE依赖，治理标签来自对应版本样本。 |
| FA-03 | 五类治理与披露历史未类型化 | SampleGovernance约束五主标签/用途/独立组；来源组披露append-only，复制/近重复追同历史，op149仅追加不提供恢复盲态。 |
| FA-04 | 正式基础模型被提前承诺到B1 | A07明确B1共用底座；M01正式模型由WP34/B3，P03七FR按B3，设备WP35。 StrategyModel只允许BASE/FINETUNED，微调必需source_model；量化与端侧必须专用策略，不用variant别名绕过必填字段。 |
| FA-05 | 格式变更豁免只有文字 | op150独立QA确认精确变更验证；op032 FORMAT_ONLY_VALIDATION必须前资格+验证，关键语义变更仍完整校准；记录assessment.scorer_change_validation。 |
| FA-06 | 人评新轮/转派与正式双盲约束缺链 | op025 previous_batch/correction_reason，DB锁前轮并唯一后继/根轮次；op151转派独立盲键不转草稿；正式协议blind字段const true，草稿可不完整。 |
| FA-07 | 订阅配置可被当成已启用 | op039停用草稿；op152 CAS精确hash ENABLE/DISABLE，ENABLE须当前验证；决定append-only，每触发重查预检预算，人评仍待分派。 |
| FA-08 | 建议无法拒绝或取消 | op153 REJECT/CANCEL独立于正式任务，状态与adopt共锁，迟到不复活；assistance.proposal_decision记录原因，空采纳拒绝。 |
| FA-09 | 诊断缺人工确认五类归责动作 | op154人确认/驳回分类及事实，追加results.diagnosis_decision，AI只假设；外部缺陷关闭权外部。 |
| FA-10 | 对象责任人与逐层可观测能力无字段 | op012及registry.object_version显式display_name/owner_id/observability；每层可用性记录，缺必测仍UNKNOWN，登记不是豁免。 |
| FA-11 | B1用量读取归属B2导致倒置 | op043原始用量读取主实现WP45/B1；预算视图WP26/B2扩展，价规/补价按批准分期；已有费用未知保留。 补价按pricing_job_id+usage_id唯一追加，保留原价事实；B2追加预算持久权威批准事实且不能自批。 |
| R-FINAL-01 | 示例复制来源在刷新后缺持久承载 | registry.asset/object_version/workflow.task保存record_origin默认PROJECT及source_example_ref；USER_FROM_EXAMPLE必含精确VersionRef，其他来源无伪引用；创建后来源不可改。op012补来源输入，六个读取投影返回源引用；普通DTO不接受record_origin，SYSTEM_EXAMPLE仅受控初始化。 |

B-FULL-006 的需求修订/确认、B-FULL-007 的重评分/分享/交付/价格/告警、B-FULL-008 的人工租约刷新及 B-FULL-011 的预算批准，由 B 定义接口与正文，A 校对并落入相应数据约束。预算 `BudgetApprovalRef` 固定 kind、id、非负整数 version、hash，全部必填且 kind 非空；`ADJUST_LIMIT` 追加权威申请/批准主体与前后额度，拒绝自批，和账户 CAS 同事务。补价通过 `pricing_job_id + usage_id` 唯一项键防止崩溃重放重复追加。原始示例来源使用 `VersionRef` 的字符串 version 与 content_hash，两类引用没有混用。

Worker 设计已明确 10 个角色、5 种部署位置、7 种工作路由以及三仓库目标代码边界：七条消息队列是 control 的完成事件消费者，Worker 只通过 HTTPS 领取和回传；VALIDATION/PILOT 结果类型化，PILOT 执行与评分权限隔离；取消沿心跳下发并阻止新副作用；报告按上传、校验、提交、完成闭合。EX09 采集设备测量，经现有证据入口保存，EX07 仍承担 Agent 终态观察。新增交付/补价控制命令未增加 Worker kind 或消息派单队列。

验证已通过：

- **74 项 FR 合同正反例**：导入预览、分类与治理、模型策略、资格豁免、人评更正、启停/拒绝/诊断、示例来源、人工租约刷新及精确预算批准。
- **32 项 Worker 合同检查、23 项 EX09 检查**；当前 154 个 HTTP、449 个 Schema、119 张物理表，所有 FR 的接口、表责任、工作包和正文锚点可解析。
- **54 项 PostgreSQL/WASM DDL 与真实约束检查**：119 表建库、人评更正链与转派、精确价格、披露不可变、示例来源刷新与拒改、预算非自批/精确依据、补价重放唯一及工时更正链。结果见 [数据库验证记录](../database/ddl-smoke-result.json)。
- ID 字典保留原 105 项，并按真实 DTO 补齐 14 项；119 表主键映射与当前目录一致。字段 CSV 由主线程从最终 DDL 实际列生成，避免手写默认值。

上述结果验证设计与合同。数据库测试环境为 PostgreSQL 19/PGlite WASM；目标 PostgreSQL 17 迁移、生产服务、真实权限/设备/并发/压测与正式平台验收仍由原工作包交付，未记为已运行通过。

统一入口：[FR 追踪](../prd-alignment-fr.json)、[Worker 映射](../worker-architecture.json)、[合同验证脚本](../code-framework/test_full_prd_contracts.py)、[数据库约束脚本](../code-framework/ddl_smoke.mjs)。
