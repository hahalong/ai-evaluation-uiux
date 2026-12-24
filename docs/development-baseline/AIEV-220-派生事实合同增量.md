# AIEV-220 派生事实接口合同增量

本增量对应架构决策 V1，作为概要设计 V2.5 和详细设计 V1.3 的正式技术设计补充。它只冻结合同、职责和实施边界，不代表函数、迁移、权限脚本或生产环境已经完成。

## Owner 与派生事实边界

| Owner | 权威事实 | 最小返回 |
| --- | --- | --- |
| ingestion | `ingestion.import_job` 的批次汇总、`ingestion.import_row` 的行状态和非正文关联判定 | `import_id`、`total`、`settled`、`accepted`、`rejected`、`linked`、`versions`、行匹配 verdict |
| registry | 候选与资产版本身份、`version_no`、`content_hash`、`previous` 链和候选关联判定 | `candidate_id`、`asset_version_id`、`version_no`、`content_hash`、`previous_version_id`、`previous_chain_verdict`、行匹配 verdict |
| integration | Outbox 的事件定位、聚合版本和 payload 等值判定 | `event_id`、`aggregate_type`、`aggregate_id`、`aggregate_version`、`payload_equal`、verdict |

三个 Owner 均禁止返回 `payload`，也禁止通过 JSON path、错误详情、日志或调试字段间接暴露正文。

## SQL function 与 Port

每个 Owner 提供一枚由本模块角色持有的 `SECURITY DEFINER` SQL function。函数固定 `search_path`，使用静态 SQL，校验事务级 `app.project_id` 与请求的 `project_id` 一致，并核对来源、版本、事件和聚合上下文。缺少上下文或上下文不匹配时拒绝。函数不返回正文，不执行动态 SQL，不接受表名或列名作为参数。

建议的函数合同如下：

- `ingestion.derive_import_batch_facts(project_id, import_id)` 返回 `ImportBatchFacts`
- `registry.derive_candidate_facts(project_id, candidate_id, import_id, row_key)` 返回 `CandidateFacts`
- `integration.check_outbox_payload(project_id, event_id, aggregate_type, aggregate_id, aggregate_version, expected_payload)` 返回 `OutboxPayloadVerdict`

`expected_payload` 仅用于服务端等值判断，函数不返回或持久化该输入。应用层通过同一 `MaterialImportFactsPort` 调用这三项能力，并使用同一组 `ImportBatchFacts`、`CandidateFacts` 和 `OutboxPayloadVerdict` 返回模型。Port 不允许直接访问三张表。

## 订阅复用

`registry.candidate/import.completed` 与 `workflow.material/import.completed` 共用同一 `MaterialImportFactsPort`、函数和返回模型。两个消费者只保留各自的业务动作、幂等键和屏障推进逻辑。消费方不得复制 SQL、读取三张正文列或扩大数据库读权限。

## 迁移与部署仓边界

应用仓新增只增不改的前向迁移，用于创建返回合同、函数及合同测试所需对象，不改表列，不改历史迁移，不改变既有生产者写路径。部署仓同版维护函数执行权限、装配清单和 `assembly.json` / `verify.py` 校验。本 Issue 不执行 `GRANT`、`REVOKE`、路由启用、消息注册或生产部署。

## 验收要点

- `eval_control` 对三张表的正文列直接读取失败，函数按合同返回最小事实。
- 跨项目、错误来源、错误版本、错误聚合版本、同事件异 payload 和缺失事务上下文均拒绝。
- 数据集、CASE、CASE SKIP／REJECTED、零行、PREVIEW、RECORD、人工复制版本、合法重导入及 previous 链断裂场景与现有判定保持一致。
- 函数 EXECUTE 权限或装配校验缺失时，服务启动拒绝装配。
- 合同、应用 Port、请求响应模型、错误、调用方、迁移和测试保持同版可追溯。
