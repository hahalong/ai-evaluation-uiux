# Agent B 第 3 轮交叉复核

日期：2026-12-01。结论：在本轮已核对的主 PRD 源规则及设计范围内，B-01—B-08 已关闭，未保留 P1 开发设计阻塞。当前材料可以作为实现和工作包验收的设计基线；没有把设计验证当作业务平台已实现或上线验收。总计三轮，本轮残余已在本轮内修订并复核。

## 已交叉复核的最终材料

- 主代理详设正文 §4.3、§5.3—§5.4、§6.2、§6.5—§6.6、§8.1、§18.3—§18.7、§18.12；其中跨 flow 采用、参考事务、工时/等待、人工恢复 generation 和 PILOT 完成语义已按合同修正。
- 开发基线导读的范围、责任、流程、进入条件、验收表和统一材料入口；REFERENCE_LOCK 明确以参考候选关联与资产发布为终点，不进入对象质量快照。
- 114 个 HTTP 接口及其 Schema，op061 的唯一 dispatch 归属，op109—114 新增能力，已裁定的 RF01/RG03 及无技术问题待定的接口目录。
- 附录 F 的全部 32 项总览映射：模型/微调/量化指向 WP-34，多 Agent 指向 WP-28，PDF 指向 WP-12，Factory 指向 WP-36，端侧指向 WP-35，用量/工时包含 WP-45；主交付、基础支持和阶段验收已分开。
- 机器合同、105 表字典与完整 DDL、事件路由、状态、参考算法和验证输出。

## 闭环结果

| 原问题 | 当前闭环证据 |
| --- | --- |
| B-01 | 同 manifest 的不同 flow 可产生独立同材料评分；跨 flow adoption 实际 SQL 拒绝，正文不再允许直接采用旧流程结论。无 run 路径仍有效。 |
| B-02 | 空/部分 PlanDraftConfig 正例通过，非法类型/未知字段反例拒绝；正式冻结与参考条件分支另行校验。草稿服务器守卫明确不执行正式必填检查。 |
| B-03 | 所有 202 均对应唯一 command_type/owner/完成条件与查询主体；PILOT 失败/取消不显示命令成功；集成主体仅能查自身订阅触发回执。 |
| B-04 | stage→主库候选及待关联意图→reference 本地 attach→主库回执后开放发布闭合；op109/op110 分别限定 IMPORT/REFERENCE_LOCK；不共享跨进程 UoW。 |
| B-05 | Worker 公共 grants 与人工 start/heartbeat 可表达完整资源使用权，包含 generation/epoch/期限；人工不需要 Worker 身份。 |
| B-06 | 单一 EventEnvelope/2.0 与七种 work kind；每 kind 唯一领域责任；多语义消费者有独立队列，reference-lock 完成不会进入对象质量采用。 |
| B-07 | 正式快照创建即发布，publication_state 固定 PUBLISHED，published_at 不可变；正式质量三态必填，报告/验收不改写。 |
| B-08 | 专项工作包和验收映射正确，当前工程路径为 workflow/plan_compiler，API 及场景使用关系由唯一来源同步。 |

第三轮附加闭环：未冻结人工批次可以无 flow 取消，已正式绑定后不允许取消时清空归属；工时 GET op114 提供刷新和核实历史；工时更正只能沿同任务/同人/同日期的链尾追加，唯一约束阻止分叉，待确认/退回更正不抹旧确认，已接受后继只计一次。

## 实际验证

| 验证 | 结果 | 结果文件 |
| --- | --- | --- |
| OpenAPI/JSON Schema、正反例、异步 owner、事件路由、DDL/字典及 SQL 语法 | 519 项通过；114 HTTP、105 表、17 事件、1881 条 SQL 语句 | `docs/development-baseline/contracts/validation-results.json` |
| 参考质量/覆盖/路径等规则 | 8 个测试通过 | `code-framework/test_reference_rules.py` 可重跑 |
| 完整 DDL 和实际 SQL 约束 | 15 项通过；跨 flow 拒绝、快照不可改、人评取消不造 flow、工时分叉与重复统计均有反例 | `docs/development-baseline/database/ddl-smoke-result.json` |

SQL 约束测试使用临时 PGlite 0.6.1 / PostgreSQL 19 WASM，不等于目标 PostgreSQL 17 的部署验收；未执行真实 SSO、设备、Worker、消息代理或生产并发验证。真实账号、端点、设备、资源规模及获批阈值继续作为适用路径启用和上线前的就绪条件，不回写成设计未定项。

本轮没有声称逐条复核当前主 PRD 全部 88 条 FR，也没有声称直接读完第 7—14 章。真实阅读范围已在共享源记录中披露；本次结论基于已核对的当前规则、当前设计内在一致性和已执行的合同/约束验证。

## 统一材料入口

- [R1 独立评审](</Users/heyrain/Documents/ChatGPT/New project/output/design-convergence-20261201/review-b-r1.md>)
- [R2 修订与第三轮残余明细](</Users/heyrain/Documents/ChatGPT/New project/output/design-convergence-20261201/review-b-r2-changes.md>)
- [合同验证结果](</Users/heyrain/Documents/ChatGPT/New project/github-design-publish-20261126/docs/development-baseline/contracts/validation-results.json>)
- [SQL 实测结果](</Users/heyrain/Documents/ChatGPT/New project/github-design-publish-20261126/docs/development-baseline/database/ddl-smoke-result.json>)
- [B 源边界记录](</Users/heyrain/Documents/ChatGPT/New project/output/design-convergence-20261201/source/prd-b-notes.md>)；同目录 A/root 源记录是当前主 PRD 证据入口。
