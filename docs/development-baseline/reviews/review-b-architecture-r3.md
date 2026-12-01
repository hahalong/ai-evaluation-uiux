# Agent B 架构修订复核（第 3 轮续审）

2026-12-02。本次只复核已提出的架构映射残余，不扩展为全文 PRD 评审。仅写入本报告；未运行生成器、未修改其他源文件、未使用浏览器。

当前源文件已修正接口分配、控制端与 Worker 边界、组件记录覆盖和专项工作包索引。最终 HTML 尚待主线程整合 EX09 后重新生成，因此本报告确认的是源修正，不认定页面交付完成或整体设计封版。

| 复核项 | 已确认的修正与依据 |
| --- | --- |
| 接口归属 | architecture-mapping.json 将 op104 移至 A10、op105 移至 A20；A14/A18 不再误列。已存在接口的 provider 均在组件协作模块中，API 公共入口除外。 |
| 接入验证 | A15 明确 execution/application 的 ValidationService 在 api/control 受理 op014/AP014，隔离 Worker 执行检查，结果通过 Registry Port 保存；执行器无直接业务库写入。A17 不再列 op014，module_runtimes 区分控制端与 Worker。 |
| 数据责任 | components.record_tables 联集与 catalog 的 105 张物理表完全一致；补齐校准结果/配置、审核决定及三张试评表。每张被引用表的 owner 均属于相应组件协作模块。 |
| 专项反向索引 | 12 个场景的工作包均包含在所属产品的 product_work_packages 中；P03/P04 原漏项已补。 |
| 参考服务权限 | A23 将 api/control 可写策略实例和 reference-api 只读策略实例拆开；所有非参考模块在 reference-api 下均禁止直接写库。 |
| 工程路径 | README 已统一 importing/execution/browser/scoring/reporting，并将引擎实现放入 plugins/engines。renderer 的 §8.6 修订按平台 deploy/local 与 infra/compose、environments 划分。 |
| 旧实体名称 | renderer 的 §7.7 表格改从 catalog 生成真实表及字段，纳入 dispatch.engine_receipt，替换旧同义表，并明确 DDL 已定义。指标映射与引擎身份分别由 manifest_binding 的 asset_version_id、engine_binding_id 两类绑定行固定，与每行恰有一种引用的约束一致。 |
| 回归校验 | validator 已增加接口 provider、组件记录全集、场景→产品工作包和 reference-api 写权限检查。生成器和校验器均通过 Python AST 语法检查。 |

本次独立执行的 11 项纯源断言全部通过，包括上述责任边界与候选状态。EX09 当时已进入 A07/A16 映射、尚未进入 interface inventory；这是 Agent A 正在完成的集成项，本次未重复评审，也未将缺失接口排除后的检查说成全量合同校验通过。

本报告形成期间，主线程已修正指标映射版本绑定文案；本代理随后读取确认。此次指定残余的源修正已具备一致的实现说明。

本轮仍需主线程整合 EX09 后生成 overview.html、index.html 和 modules.json，执行完整架构校验及重复生成哈希检查。前一次生成稿的 24 组件图、105 表与 114 HTTP 附录已经独立核对，但不能代替这次变更后的验证。本代理未执行生成器幂等性测试。

全文 PRD 对齐仍未完成，候选状态保持不变。实际来源范围以统一来源覆盖记录为准。

复核入口：[架构映射](../architecture-mapping.json)、[数据库目录](../database/catalog.json)、[模块反向索引](../code-framework/modules.json)、[工程框架说明](../code-framework/README.md)、[接口目录](../../interface-directory/inventory.json)、[生成器](../../../scripts/render-architecture-mapping.py)、[架构校验](../../../scripts/validate-architecture-mapping.py)。
