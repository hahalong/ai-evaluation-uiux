# 三个仓库的代码结构

平台和基础设施为目标结构，设计仓库为当前实际结构。图中连线表示目录包含；跨仓库交付为固定版本的镜像、合同快照和部署组合。


## ai-evaluation-platform

```mermaid
flowchart LR
  r0["ai-evaluation-platform"]
  r0 --> n0_0["web/<br/>生产前端"]
  n0_0 --> c0_0["src/app → 路由、项目/身份上下文、导航和错误边界<br/>src/features → 19入口（工作台、资产、对象任务、结果、管理）<br/>src/shared → api / forms / directory / evidence / states / a11y<br/>src/generated → 同源DTO；package.json / pnpm-lock.yaml / Dockerfile"]
  r0 --> n0_1["apps/<br/>进程装配；不存领域规则"]
  n0_1 --> c0_1["api / control / worker_gateway / reference_api<br/>workers/importing / execution / browser / scoring / reporting<br/>入口装配身份、网络、配置、依赖与健康检查"]
  r0 --> n0_2["packages/backend/<br/>16个领域技术模块"]
  n0_2 --> c0_2["src/eval_platform/{各领域} → domain / application / ports / infrastructure<br/>API接口、权限、资产、方案；数据处理、编排、任务调度、执行器<br/>证据、参考、自动评分、人评；结果、集成、AI助手、运维监控<br/>domain规则纯计算；application事务；ports公开合同；infrastructure数据适配"]
  r0 --> n0_3["packages/<br/>共用运行包"]
  n0_3 --> c0_3["contracts → HTTP / 事件 / 插件DTO与校验；mapping → 解析与字段映射<br/>worker_runtime → work_loop / gateway_client / heartbeat<br/>worker_runtime → plugin_loader / artifacts / executor_lifecycle / recovery"]
  r0 --> n0_4["plugins/<br/>受控插件实现"]
  n0_4 --> c0_4["executors → Model / Agent / Application；adapters → API/Web/SDK/容器/程序<br/>simulators / tools → 仿真、设备调用、EX09测量；scorers → 规则/裁判<br/>engines → opencompass / agentcompass / ragas（独立依赖锁与digest）"]
  r0 --> n0_5["contracts/<br/>生产机器合同唯一源"]
  n0_5 --> c0_5["http / events / schemas / plugins / interfaces<br/>生成web与Python DTO；设计仓库保存带版本快照"]
  r0 --> n0_6["migrations/<br/>各领域数据库变更"]
  n0_6 --> c0_6["expand → backfill → contract；表owner、角色和回滚条件随迁移交付"]
  r0 --> n0_7["tests/<br/>实现验收"]
  n0_7 --> c0_7["unit / contracts / integration / e2e / security / recovery<br/>覆盖前后端流程、授权、并发事务、设备与故障恢复"]
  r0 --> n0_8["build/ · deploy/local/<br/>构建与单机开发"]
  n0_8 --> c0_8["pyproject.toml / uv.lock；各API/Worker镜像构建<br/>local只供开发；docs/decisions保留技术裁定与迁移说明"]
```

## ai-evaluation-infra

```mermaid
flowchart LR
  r1["ai-evaluation-infra"]
  r1 --> n1_0["compose/<br/>环境装配"]
  n1_0 --> c1_0["infrastructure.yaml → 中间件<br/>platform.yaml → 引用平台镜像digest<br/>observability.yaml → 指标、日志与追踪"]
  r1 --> n1_1["environments/<br/>环境差异"]
  n1_1 --> c1_1["dev / test / prod → 端点、配额、资源池、网络与身份引用<br/>仅保存secret引用；凭据由环境供应"]
  r1 --> n1_2["services/<br/>基础设施配置"]
  n1_2 --> c1_2["postgres / rabbitmq / object-storage / gateway<br/>数据库角色、交换机/队列/DLQ、存储保留与受控出口"]
  r1 --> n1_3["provisioning/<br/>主机、网络与身份"]
  n1_3 --> c1_3["CPU / GPU / browser / 设备桥接池<br/>批准主机、独立身份、网络策略与资源登记"]
  r1 --> n1_4["monitoring/<br/>可观测性"]
  n1_4 --> c1_4["仪表盘、采集器、告警规则与追踪配置"]
  r1 --> n1_5["backup/ · recovery/<br/>备份和恢复"]
  n1_5 --> c1_5["持久卷、数据备份、演练、迁移恢复及证据"]
  r1 --> n1_6["scripts/ · tests/<br/>部署和验证"]
  n1_6 --> c1_6["安装 / 升级 / 回滚 / 网络与权限探测 / 就绪检查"]
  r1 --> n1_7["releases/ · runbooks/<br/>发布组合与运行手册"]
  n1_7 --> c1_7["镜像、合同、迁移、配置摘要及发布记录<br/>交接、故障核查、资源隔离与复位流程"]
```

## ai-evaluation-uiux

```mermaid
flowchart LR
  r2["ai-evaluation-uiux"]
  r2 --> n2_0["docs/development-baseline/<br/>本次设计基线与合同快照"]
  n2_0 --> c2_0["rules.md / development.md / review.md<br/>contracts / database / tasks / code-framework / reviews<br/>架构、前端、Worker与PRD逐条对齐机器源"]
  r2 --> n2_1["docs/engineering-baseline/<br/>工程规范"]
  n2_1 --> c2_1["技术栈基线与开发规范；templates → 项目配置模板"]
  r2 --> n2_2["docs/interface-directory/<br/>统一接口索引"]
  n2_2 --> c2_2["base / inventory / coverage / http-dto-index<br/>plugin-contracts.schema → 插件合同快照"]
  r2 --> n2_3["dist/design/<br/>在线阅读文档站"]
  n2_3 --> c2_3["documents / development / overview / index<br/>tasks / review / engineering；导航、筛选和图形放大"]
  r2 --> n2_4["dist/<br/>现有演示原型"]
  n2_4 --> c2_4["根目录HTML/JavaScript与示例数据<br/>asset-workspace / e03-prep → 原型页面<br/>演示状态不作为生产数据库或正式评测记录"]
  r2 --> n2_5["scripts/<br/>生成与静态校验"]
  n2_5 --> c2_5["同源合同、目录、架构图及页面生成<br/>链接、锚点、状态、数据归属与PRD覆盖检查"]
  r2 --> n2_6["tests/ · migration/<br/>原型和文档验证"]
  n2_6 --> c2_6["现有Node测试与流程迁移记录；不冒充后端集成验收"]
  r2 --> n2_7[".github/<br/>设计站发布"]
  n2_7 --> c2_7["Pages构建与发布工作流；无平台生产服务运行依赖"]
```
