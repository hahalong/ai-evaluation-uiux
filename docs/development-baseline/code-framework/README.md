# 工程框架 · 2026-12-01 开发设计基线
这是设计骨架与可执行参考算法，不是业务平台实现。16模块保持概要名称和归属；各模块domain/application/ports/infrastructure。apps只装配，workers只持有HTTP合同和用途令牌，禁止导入数据库Repository。

| 目录 | 责任 |
| --- | --- |
| apps/api、apps/control | 用户入口、应用事务、状态查询、调度/事件消费装配 |
| apps/worker_gateway、apps/reference_api | 工作回传鉴权、独立参考授权 |
| packages/backend/src/eval_platform/{module} | 领域规则、应用服务、Port及基础设施实现 |
| packages/contracts | 从OpenAPI/事件Schema生成DTO；版本随合同 |
| web/src/features/{assets,objects,plans,manual-execution,review,results,...} | 按页面与业务流组织，不按op编号建组件 |
| apps/workers/{execution,scoring,browser,engines} | 受控调用、材料提交，不能直写DB或总体结论 |
| migrations | 每个领域变更一组迁移，expand→backfill→contract |
| tests/{contracts,integration,security,e2e,recovery} | 合同、事务、授权与真实场景 |

冻结命令示例见 freeze_service.py；参考算法见 reference_rules.py；配置 Schema 见 config.schema.json。真实实现须提供 serve/health/migrate/reconcile 入口。正式结果只产生 PASS/BLOCK/INCONCLUSIVE；探索预览或参考锁定不产生正式质量，不能将正式运行后的缺口返回 null。

验证规则示例：`python3 code-framework/test_reference_rules.py`。安装 `code-framework/validation-requirements.txt` 中的验证依赖后运行 `python3 code-framework/validate_convergence.py`，会核验 114 个 HTTP 接口、类型化事件、正反例、路由、DDL 语法和字典一致性，结果保存在 `contracts/validation-results.json`。这些是设计和参考算法验证，不代表授权服务、并发事务或真实设备已验收。

ReferenceClient 是跨进程 HTTPS 客户端，不接收调用方 UoW；待关联意图先提交，再调用参考服务，最后持久化精确回执。UsageService 和 SnapshotReader 是同进程公开 Port；前者向 dispatch 追加真实用量，后者只读快照，不授予业务验收权。

后续工程由 WP-02 提供 pyproject、前端依赖锁、DTO 生成、格式/类型检查及模块边界 CI；本目录不是已锁依赖的业务平台源码。SQL 是完整新建基线，已有数据库采用具名迁移和回填策略，不直接重跑 CREATE TABLE。
