# 工程框架 · 2026-12-02 开发设计基线
这是设计骨架与可执行参考算法，不是业务平台实现。16 个责任模块按 package-layout.json 分为 backend 中的 13 个模块，以及 platform_infra 中的 policy、dispatch、operations；每个模块使用 domain/application/ports/infrastructure。messaging 仅提供消息传输适配，不新增业务写入模块。apps 负责装配；Worker 只安装轻量合同、运行库与插件，不安装 backend 或 platform_infra。

每个代码仓库分别提供一份[文本代码结构](repository-structure.md)，包括平台前后端/Worker、基础设施和设计原型。在线版本在概要设计 §10.1；包依赖和适配边界在工程规范 §4。此次包组织决定记录在 [ADR-01](package-organization.md)。

冻结命令示例见 freeze_service.py；参考算法见 reference_rules.py；配置 Schema 见 config.schema.json。真实实现须提供 serve/health/migrate/reconcile 入口。正式结果只产生 PASS/BLOCK/INCONCLUSIVE；探索预览或参考锁定不产生正式质量，不能将正式运行后的缺口返回 null。

验证规则示例：`python3 code-framework/test_reference_rules.py`。安装 `code-framework/validation-requirements.txt` 中的验证依赖后运行 `python3 code-framework/validate_convergence.py`，会核验 全部已登记 HTTP 接口、类型化事件、正反例、路由、DDL 语法和字典一致性，结果保存在 `contracts/validation-results.json`。这些是设计和参考算法验证，不代表授权服务、并发事务或真实设备已验收。

ReferenceClient 是跨进程 HTTPS 客户端，不接收调用方 UoW；待关联意图先提交，再调用参考服务，最后持久化精确回执。UsageService 和 SnapshotReader 是同进程公开 Port；前者向 dispatch 追加真实用量，后者只读快照，不授予业务验收权。

后续工程由 WP-02 提供 pyproject、前端依赖锁、DTO 生成、格式/类型检查及模块边界 CI；本目录不是已锁依赖的业务平台源码。SQL 是完整新建基线，已有数据库采用具名迁移和回填策略，不直接重跑 CREATE TABLE。

产品、架构组件与技术模块映射的唯一源为上级目录的 `architecture-mapping.json`；`modules.json` 的组件、产品及表归属由渲染脚本同步。概要图、组件说明、产品反向索引与附录A同时生成，`scripts/validate-architecture-mapping.py` 校验覆盖、接口/工作包引用和数据库目录中全部表的唯一写入责任。

设备测量合同的23项正反例保存在 `test_device_measurement_contract.py`，使用安装了验证依赖的Python执行即可；脚本按自身位置定位合同，不依赖当前工作目录。它检查EX09冻结投影、设备测量类型和op054材料提交分支，运行端的设备授权、采样时间和文件校验仍须实现后验证。

全文对齐补充的验证入口包括 `test_full_prd_contracts.py`（新增业务合同）、`test_frontend_read_contracts.py`（查询与刷新恢复）、`test_worker_contracts.py`（分用途Bundle、回传、取消和配置）。`ddl_smoke.mjs`在隔离PostgreSQL/WASM中实际建表并执行约束场景；结果不替代目标PostgreSQL 17、应用鉴权或真实并发验收。

站点生成顺序：应用前端读取、前端投影和FR修补脚本，更新接口目录，再运行 `render-development-baseline.py` 与 `finalize-development-baseline.py`。`validate-development-baseline.py`检查合同、归属和页面；`validate-prd-alignment.py --release`要求全文追踪与评审意见全部闭合。生产代码结构见前述三张图，本目录中的参考算法不冒充平台业务实现。
