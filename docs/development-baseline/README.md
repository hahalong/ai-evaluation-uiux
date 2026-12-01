# V1.3 开发设计候选稿

**状态：主 PRD 全量对齐待完成，尚未封版。** 已完成合同内部一致性验证，不构成需求完整性证明。第三轮需按 review.md 补齐完整条款映射后再形成正式基线。

在线入口：`dist/design/development.html`。主 PRD 已核实条款、技术裁定、未重新读取范围与运行验证边界见 `review.md`。历史来源是已发布设计及 V1.2 原合同，本版按当前线上接口扩展与工程规范合入，没有宣称平台后端已实现。

## 唯一源

- `rules.md`：按详细设计章节锚点替换的规范正文；只在所属业务规则处定义一次。
- `contracts/openapi.json`：HTTP 与 DTO；`api-catalog.json`：编号/归属/行为；`states.json`：允许状态；`operation-registry.json`、`work-routing.json`：命令完成与工作路由。
- `contracts/events.schema.json`：EventEnvelope/2.0；事件表与示例使用同一版本。
- `database/catalog.json`、`database/schema.sql`：字段与约束；SQL 为目标合同，须在工程工作包实际迁移验证。
- `tasks/tasks.json`、`traceability.json`：46 个工作包和 F32 场景映射；估算增量待负责人复核，状态不代表已实现。
- `../interface-directory/inventory.json`：全模块交互目录；`contracts/interface-directory.json` 仅为生成镜像，不独立编辑。`plugin-contracts.schema.json` 是平台封装协议，不是第三方 SDK 声明。
- `development.md`：面向平台建设项目的范围、团队、研发流程和交付验收说明；对象评测流程作为待开发的系统行为单独说明。`review.md` 记录当轮评审；`validation.json`、`manifest.json` 保存检查结果与版本内容摘要。

## 更新与生成

用隔离 Python 环境安装 `scripts/requirements-development-docs.txt`，验证工具另需 jsonschema、pglast。修改源后按顺序执行：

```sh
python scripts/render-engineering-baseline.py
python docs/development-baseline/tasks/render.py
python scripts/render-development-baseline.py
python scripts/update-interface-products.py
python scripts/finalize-development-baseline.py
python scripts/validate-development-baseline.py
node --test tests/*.test.cjs
```

正文生成保留既有站点导航、搜索、原图放大与历史锚点；在线不新增附件或源码下载入口。改正式合同须同步对应任务验收和可读附录；不能只改变接口计数或评审状态。

## 验证解释

JSON Schema、DDL 语法、幂等示例、路由/任务映射与网页检查只证明设计材料内部一致。真实迁移、RLS、事务并发、SSO、对象/设备、性能和引擎资格的通过证据仍由对应工作包交付。第一次部署前在目标环境完成这些检查，并按工程规范记录失败处理与回滚。
