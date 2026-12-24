# V1.3 开发设计基线

本版面向 AI 评测平台建设项目。当前主 PRD §1—14 已完整阅读，三方在不超过三轮内完成逐条对齐和修订；范围、责任、研发流程与验收见 `development.md`，签核与验证边界见 `review.md`。46 个工作包承接实施，实际平台运行验收仍须交付证据。

在线入口为 `dist/design/documents.html`。概要 §10.1 为平台、基础设施、设计原型四个仓库各提供一份代码结构图；生产仓库的目标结构与当前设计仓库的实际结构明确区分。

## 维护源

- `rules.md` 定义业务规则；`development.md` 定义平台项目交付；每条规则在所属章节集中维护。
- `architecture-mapping.json`、`frontend-architecture.json`、`worker-architecture.json` 生成组件、模块、页面、Worker 和工作包映射。
- `contracts/openapi.json`、事件和插件 Schema 是当前合同快照；`api-catalog.json`、状态、命令注册、工作路由和唯一主责包同步维护。
- `database/catalog.json` 与 `schema.sql` 定义字段和约束；`fields.csv` 从实际 DDL 元数据生成，`id-mapping.json` 指明公开 ID 与物理主键的关系。
- `tasks/tasks.json`、`traceability.json`、两份 `prd-alignment-*.json` 保存需求、设计、前后端实现及验收责任；原工时估算需按本版增量由负责人复核。
- `../interface-directory/inventory.json` 是统一交互目录；本目录中的同名接口文件为生成镜像，不独立编辑。
- `release-decision.json` 保存三方签核；验证记录和 `manifest.json` 保存同一版的检查结果与内容摘要。远端发布状态单列在 `../design-publication.json`。
- AIEV-220 的跨模块派生事实合同见 `AIEV-220-派生事实合同增量.md`，发布页同步保留其关键条款。

## 生成与核验

Python 验证环境安装 `scripts/requirements-development-docs.txt` 与 `code-framework/validation-requirements.txt`。同源增量应用顺序固定为前端读取、前端投影、FR 修补；随后生成目录和正文：

```sh
python scripts/add-frontend-read-contracts.py
python scripts/extend-frontend-projections.py
python scripts/close-fr-contract-gaps.py
python scripts/update-interface-products.py
python scripts/render-development-baseline.py
python scripts/finalize-development-baseline.py
python scripts/validate-development-baseline.py
python scripts/validate-prd-alignment.py --release
```

修改 DDL 后，使用安装了 PGlite 的 Node 环境执行 `scripts/sync-database-fields.mjs` 生成字段镜像，并执行 `code-framework/ddl_smoke.mjs`。可通过 `PGLITE_MODULE` 指向已安装模块；这些脚本只创建隔离数据库。公开 ID 映射同时依据实际 DTO 更新，不能仅按表名推造接口字段。

合同验证包括 `validate_convergence.py`、`test_full_prd_contracts.py`、`test_frontend_read_contracts.py`、`test_frontend_write_contracts.py`、`test_worker_contracts.py`、`test_device_measurement_contract.py` 和 `test_reference_rules.py`。网页保留导航、筛选、锚点与图形放大；不新增附件下载入口。

修改已签核的规范源须重新核对受影响条款、合同、工作包和验证记录，再更新签核摘要。生产迁移、业务身份、并发恢复、真实设备与性能在目标环境按工作包验收；隔离数据库约束和设计检查不替代这些结果。
