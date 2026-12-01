# 工程框架 · 2026-12-01 开发设计基线
这是设计骨架与可执行参考算法，不是业务平台实现。16模块保持概要名称和归属；各模块domain/application/ports/infrastructure。apps只装配，workers只持有HTTP合同和用途令牌，禁止导入数据库Repository。

| 目录 | 责任 |
| --- | --- |
| apps/api、apps/control | 用户入口、应用事务、状态查询、调度/事件消费装配 |
| apps/worker_gateway、apps/reference_api | 工作回传鉴权、独立参考授权 |
| packages/backend/src/eval_platform/{module} | 领域规则、应用服务、Port及基础设施实现 |
| packages/contracts | 从OpenAPI/事件Schema生成DTO；版本随合同 |
| web/src/features/{assets,objects,plans,manual-execution,review,results,...} | 按页面与业务流组织，不按op编号建组件 |
| apps/workers/{importing,execution,browser,scoring,reporting} | 导入、执行、浏览器、评分与报告进程装配；受控调用和材料提交，不能直写DB或总体结论 |
| plugins/{executors,adapters,simulators,tools,scorers,engines}、packages/worker_runtime | 运行实现及受控插件加载；引擎依赖位于plugins/engines，按执行或评分用途装配 |
| migrations | 每个领域变更一组迁移，expand→backfill→contract |
| tests/{contracts,integration,security,e2e,recovery} | 合同、事务、授权与真实场景 |

冻结命令示例见 freeze_service.py；参考算法见 reference_rules.py；配置 Schema 见 config.schema.json。真实实现须提供 serve/health/migrate/reconcile 入口。正式结果只产生 PASS/BLOCK/INCONCLUSIVE；探索预览或参考锁定不产生正式质量，不能将正式运行后的缺口返回 null。

验证规则示例：`python3 code-framework/test_reference_rules.py`。安装 `code-framework/validation-requirements.txt` 中的验证依赖后运行 `python3 code-framework/validate_convergence.py`，会核验 114 个 HTTP 接口、类型化事件、正反例、路由、DDL 语法和字典一致性，结果保存在 `contracts/validation-results.json`。这些是设计和参考算法验证，不代表授权服务、并发事务或真实设备已验收。

ReferenceClient 是跨进程 HTTPS 客户端，不接收调用方 UoW；待关联意图先提交，再调用参考服务，最后持久化精确回执。UsageService 和 SnapshotReader 是同进程公开 Port；前者向 dispatch 追加真实用量，后者只读快照，不授予业务验收权。

后续工程由 WP-02 提供 pyproject、前端依赖锁、DTO 生成、格式/类型检查及模块边界 CI；本目录不是已锁依赖的业务平台源码。SQL 是完整新建基线，已有数据库采用具名迁移和回填策略，不直接重跑 CREATE TABLE。

产品、架构组件与技术模块映射的唯一源为上级目录的 `architecture-mapping.json`；`modules.json` 的组件、产品及表归属由渲染脚本同步。概要图、组件说明、产品反向索引与附录A同时生成，`scripts/validate-architecture-mapping.py` 校验覆盖、接口/工作包引用和105张表的唯一写入责任。

设备测量合同的23项正反例保存在 `test_device_measurement_contract.py`，使用安装了验证依赖的Python执行即可；脚本按自身位置定位合同，不依赖当前工作目录。它检查EX09冻结投影、设备测量类型和op054材料提交分支，运行端的设备授权、采样时间和文件校验仍须实现后验证。
