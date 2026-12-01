# 主 PRD 全文对齐 · Agent B（第 3 轮续审）

主线程于2026-12-02正常浏览完成主PRD §1—14、全部正文表格、32 F、88 FR、8 M、20 AC和配图。B依据稳定转述记录逐条对照§1—5、§7—14，A独立对照§6 FR细项并交叉映射；未把外链附册当成本次已通读材料。

已记录 **506 条来源分句、页面、验收及功能交叉索引**，覆盖13章；每条记录来源行、摘要、动作责任结果/例外、设计锚点、相关合同/表/WP及验收。这些是追踪条目，不是506个独立验收测试；M01—M08、AC01—AC20另标具体角色、适用批次、主实现与汇总包、可观察结果和证据。**本轮 B 负责范围的设计对齐已闭合，11项缺口均完成修订和最终合同/正文复核。** 总体开发基线由主评审汇总签核；本报告不替代真实平台验收。

| 编号 | 级别 | 缺口与修复引用 | 状态 |
| --- | --- | --- | --- |
| B-FULL-001 | P1 | 批次及C01/C02来源差异：分别呈现B0至11/20和G0安排11/30；B1按三对象，计划不视为批准。 修复：rules.md#section:s5；development.md文末C01/C02 | CLOSED_DESIGN_VERIFIED |
| B-FULL-002 | P1 | 收益质量护栏遗漏：同可比范围测周期工时复用；质量审核固定验收集护栏，不以降低质量确认收益。 修复：rules.md#section:s35；development.md§5.3 | CLOSED_DESIGN_VERIFIED |
| B-FULL-003 | P2 | 对象分类与需求角色：业务主提交、评测协助；按实际机制分类，评测与技术共同定争议。 修复：rules.md#section:s20；development.md§6 | CLOSED_DESIGN_VERIFIED |
| B-FULL-004 | P1 | 分页契约矛盾：现有和新增统一cursor20/100，授权过滤后分页，超限拒绝。 修复：rules.md#section:s15；scripts/add-frontend-read-contracts.py；scripts/extend-frontend-projections.py | CLOSED_DESIGN_VERIFIED |
| B-FULL-005 | P1 | NFR默认目标留空：补100/20/10混合起点、2000文本/10min、99%、RPO24h/RTO8h及12月；D03量化交互，真实验证留限度。 修复：rules.md#section:s48/s61/s73；development.md§5.2 | CLOSED_DESIGN_VERIFIED |
| B-FULL-006 | P1 | 需求修订缺实体和命令：稳定来源、不可变修订、追加确认，task/plan固定revision，新修订不改历史。 修复：rules.md#section:s20；op131—134；database/catalog.json workflow.requirement* | CLOSED_DESIGN_VERIFIED |
| B-FULL-007 | P1 | 业务写操作与刷新缺闭环：补严格DTO、权限、同步/异步、幂等、CAS、唯一owner及回读；B1价格用量/告警不拖B3。 修复：scripts/extend-frontend-projections.py op135—145及既有投影；rules.md#section:s29/s33/s41/s44 | CLOSED_DESIGN_VERIFIED |
| B-FULL-008 | P1 | 前端全栈分解和读取缺口：19入口、12公用组件、2二级模块、3对象专项，六步七区九交互11规则映API/SSE/角色/权限/状态/WP/验收。 修复：frontend-architecture.json；op115—130；FE-EXT01—06；s81生成 | CLOSED_DESIGN_VERIFIED |
| B-FULL-009 | P1 | 出口/告警事件缺失：补统一信封和消费者、真实持久告警与审计；事件只通知，关闭不改业务。 修复：contracts/events.schema.json；contracts/event-contracts.json；rules.md#section:s44/s82 | CLOSED_DESIGN_VERIFIED |
| B-FULL-010 | P1 | 公开资产状态兼容未定义：有release生命周期保持PUBLISHED；DISABLED/ARCHIVED映SUSPENDED/RETIRED，未发布按当前hash拒绝/处理/审核事实优先投影。 修复：scripts/extend-frontend-projections.py公开状态字段；rules.md资产发布规则；states/catalog | CLOSED_DESIGN_VERIFIED |

B-FULL-011：对象详情原要求不存在的稳定对象UUID；已按根线程裁定改为选中版本UUID入口→稳定object_key聚合，补类型化版本/接入/验证、显式责任人与可观察声明。修复在B投影脚本、rules s20及A对象字段；最终op071公开字段、版本查询兼容语义和生成正文已核，状态为 CLOSED_DESIGN_VERIFIED。

前端映射包含19入口（18业务及示例）、12公共组件、结果/需求2二级模块和模型/Agent/应用3专项域，覆盖六步任务、七区结果、九组交互和11通用规则。生产目录均标规划；领域WP交付业务前端和后端，WP-04只提供壳层公共组件。

合同修复顺序为root新增op115—130读取，B脚本补FE-EXT01—06与op131—145，A补物理表/DDL/状态/事件及其FR合同。创建、读取、版本、来源、盲态、未知和清理不能依赖本地演示数据；价格基础与告警闭环为B1，预算和生产演练按后续批次扩展。

最终合同含154个HTTP操作、449个Schema及119张表。B独立复核506条来源索引的API/表/WP引用、19入口及2个二级视图与3个专项域的合同映射；30个分页参数统一默认20/上限100。稳定来源SHA一致，生成正文已包含生命周期、对象身份、预算依据、领取/空草稿、NFR与s81完整前端规则，并确认全栈、请求路由和三仓库结构图入口。

最后使用隔离验证环境运行 `code-framework/test_frontend_write_contracts.py`，**9个测试方法通过**：预算周期/CAS/审批引用必填、固定精度金额、禁止客户端指定审批人、精确引用四键及类型、领取不产生意见、空草稿可存、正式提交须非空。A覆盖脚本曾移除预算引用kind的非空约束，最终合并后该负例已修复并复测通过。Schema正反例验证运输合同；真实授权、并发事务、生产迁移、SSO/对象/设备、恢复压测与平台验收仍由相应工作包执行。

`completion_gate.closed`、`all_contract_repairs_verified`、`generated_body_reviewed` 已置 true，表示B负责范围闭合；`runtime_implementation_or_acceptance_verified` 与 `overall_baseline_approved` 保持 false，后者由主评审决定。B的规则、开发说明、前端文件、对照矩阵和补丁脚本已冻结并交回主评审管理。

C01由§10.2 M01确认三对象；C02分别保留B0建议窗口11/20与G0计划11/30，均不推定批准；历史附录编号和“五步”按当前§14入口与§8六步正文定位。

统一来源与执行入口：

- [当次来源阅读记录](../source-reading-20261202.md)，SHA-256 `343dd45c3aeb729697649a30679013fe72c1ba83d591ad9cebf7bdc8a01ac4ee`，是转述摘记而非原文导出。
- [通用逐条对照](../prd-alignment-general.json)、[FR对照](../prd-alignment-fr.json)、[主PRD](https://baic.feishu.cn/wiki/OArywTAxRijN7HkSBPwcjmAmnYd)。
- [业务规则](../rules.md)、[开发说明](../development.md)、[前端映射](../frontend-architecture.json)与[前端说明](../frontend-architecture.md)。
- [HTTP合同](../contracts/openapi.json)、[数据库目录](../database/catalog.json)、[工作包](../tasks/tasks.json)。
- [预算与领取合同正反例](../code-framework/test_frontend_write_contracts.py)；最终受核源哈希与验证边界见 [通用对照 verification_status](../prd-alignment-general.json)。

章节 section_excerpt_sha256 只哈希该章转述行；source.reading_record_sha256 是稳定全文文件SHA。两者范围不同，不能互作全文hash。F32新增独立交叉索引映原FR与主责/支持/阶段验收包；AC01的B3能力汇总为WP-41，B4上线决定另由WP-42—44，不混为同一阶段。
