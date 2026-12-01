# 全模块接口与交互依赖清单 V1.3

修订日期：2026-12-01。在线入口为 `dist/design/index.html#interface-directory`，开发入口为 `dist/design/development.html`。

当前414条交互记录：114 HTTP、188内部Port、12外部适配、17事件、1 Worker协议、18插件接口、23基础设施接口、41按模块列示的消息处理接口。计数不代表已实现能力；同一能力可以有HTTP与应用Port两层。work.completed按kind细分的7个语义消费者及独立队列见 `docs/development-baseline/contracts/work-routing.json`。

原HTTP编号和路径保留，新增op109—114补齐参考关联、人工续租和工时提交/确认/查询。CT01—46保持追踪组编号，组合签名已拆为单一方法和写入责任。IF-Q01—08转为IF-D01—08设计裁定；真实端点、引擎版本、build_digest和资格在对应工作包完成后启用。

## 来源与生成

- `base.json` 是原180条历史索引，只用作编号/路径追踪输入，不是当前完整合同。
- `http-dto-index.json` 从当前OpenAPI重建；`inventory.json`、`coverage.json` 是完整生成台账。
- `scripts/update-interface-products.py` 保留P01—P15映射；`complete-interface-inventory.py` 补齐Port、插件和基础设施；`converge-interface-decisions.py` 最后应用本轮明确裁定。
- `plugin-contracts.schema.json` 固定平台生命周期与评分封装；不宣称第三方原生SDK有相同方法。
- 开发基线中的 `contracts/interface-directory.json` 只是同源镜像，不独立维护。HTTP字段、事件和状态由开发基线机器源生成在线附录B—E。

## 边界

P03模型、P04 Agent、P05应用策略与执行分别提供类型能力，公共EngineExecution只定义通用协议。自动评分P06统一计算候选；P08独立采用结果；同进程查询Port无业务验收写权。计算Worker无数据库/MQ凭据，参考数据跨独立服务使用HTTPS、本地事务及稳定键恢复。

每个语义事件消费者独立队列/Inbox；work完成消息只读取已提交owner事实，不再次终结owner。缓存撤权订阅者已登记，实时权威鉴权不依赖消息必达。

## 检查

接口、产品、模块、调用方向及关键词六条件取交集；重置恢复414条。测试覆盖编号、单一归属、114 HTTP应用Port、模块双向依赖、消息处理、产品过滤、关联导航及无下载入口。生成与版本摘要流程见 `docs/development-baseline/README.md`。
