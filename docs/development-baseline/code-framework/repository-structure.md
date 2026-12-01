# 三个仓库的代码结构

仓库、一级目录和子目录分别成节点，节点内以目录树展开更深层内容。平台与基础设施是目标结构，设计与原型仓库按实际主干目录绘制。


## ai-evaluation-platform

```mermaid
flowchart LR
  r0["ai-evaluation-platform/<br/>├── pyproject.toml<br/>└── uv.lock"]
  r0 --> g0_0["web/<br/>生产前端<br/>├── package.json<br/>├── pnpm-lock.yaml<br/>└── Dockerfile"]
  g0_0 --> c0_0_0["src/features/<br/>业务页面与专项组件<br/>├── workbench/<br/>├── collaboration/<br/>├── objects/<br/>├── assets/<br/>├── suites/<br/>├── capabilities/<br/>├── metrics/<br/>├── tasks/<br/>│   ├── requirements/<br/>│   └── strategies/<br/>│       ├── model/<br/>│       ├── agent/<br/>│       └── application/<br/>├── runtime/<br/>├── comparisons/<br/>├── results/<br/>├── scoring/<br/>├── calibration/<br/>├── review/<br/>├── regression/<br/>├── trends/<br/>├── permissions/<br/>├── cost/<br/>├── resources/<br/>└── examples/"]
  g0_0 --> c0_0_1["src/shared/<br/>公共交互与查询组件<br/>├── api/<br/>├── directory/<br/>├── forms/<br/>├── authorization/<br/>├── status/<br/>├── evidence/<br/>├── progress/<br/>├── metrics/<br/>├── review/<br/>├── results/<br/>└── usage/"]
  g0_0 --> c0_0_2["src/app/<br/>路由、布局、身份上下文与错误边界"]
  g0_0 --> c0_0_3["src/generated/<br/>从同源接口生成 TypeScript 类型"]
  r0 --> g0_1["apps/<br/>进程启动与依赖装配"]
  g0_1 --> c0_1_0["api/<br/>用户 HTTP / SSE 入口"]
  g0_1 --> c0_1_1["control/<br/>编排、调度与完成事件消费者"]
  g0_1 --> c0_1_2["worker_gateway/<br/>Worker 领取、续租与回传入口"]
  g0_1 --> c0_1_3["reference_api/<br/>独立身份下的参考材料访问"]
  g0_1 --> c0_1_4["workers/<br/>按计算角色装配工作进程<br/>├── importing/<br/>├── execution/<br/>├── browser/<br/>├── scoring/<br/>└── reporting/"]
  r0 --> g0_2["packages/<br/>领域代码与共用运行包"]
  g0_2 --> c0_2_0["backend/<br/>16 个后端技术模块<br/>└── src/<br/>    └── eval_platform/<br/>        ├── access_api/<br/>        ├── policy/<br/>        ├── registry/<br/>        ├── ingestion/<br/>        ├── plan_compiler/<br/>        ├── workflow/<br/>        ├── dispatch/<br/>        ├── execution/<br/>        ├── evidence/<br/>        ├── assessment/<br/>        ├── review/<br/>        ├── aggregation/<br/>        ├── integration/<br/>        ├── assistance/<br/>        ├── operations/<br/>        └── reference/<br/>各领域共用：<br/>├── domain/<br/>├── application/<br/>├── ports/<br/>└── infrastructure/"]
  g0_2 --> c0_2_1["worker_runtime/<br/>Worker 共用领取与恢复逻辑<br/>├── work_loop.py<br/>├── gateway_client.py<br/>├── heartbeat.py<br/>├── plugin_loader.py<br/>├── artifacts.py<br/>├── executor_lifecycle.py<br/>└── recovery.py"]
  g0_2 --> c0_2_2["contracts/<br/>生成的 Python DTO 与合同校验"]
  g0_2 --> c0_2_3["mapping/<br/>纯解析与字段映射"]
  r0 --> g0_3["plugins/<br/>受控插件实现"]
  g0_3 --> c0_3_0["engines/<br/>独立依赖、镜像与资格验证<br/>├── opencompass/<br/>├── agentcompass/<br/>└── ragas/"]
  g0_3 --> c0_3_1["adapters/<br/>对象接入协议适配<br/>├── api/<br/>├── web/<br/>├── sdk/<br/>├── container/<br/>└── executable/"]
  g0_3 --> c0_3_2["executors/<br/>模型、Agent 与应用执行策略"]
  g0_3 --> c0_3_3["tools/<br/>设备调用与实际测量采集"]
  g0_3 --> c0_3_4["scorers/<br/>规则与裁判评分实现"]
  g0_3 --> c0_3_5["simulators/<br/>仿真与环境交互"]
  r0 --> g0_4["contracts/<br/>生产机器合同唯一源"]
  g0_4 --> c0_4_0["http/<br/>HTTP 请求、响应与错误合同"]
  g0_4 --> c0_4_1["events/<br/>事件信封、分支与路由合同"]
  g0_4 --> c0_4_2["schemas/<br/>数据、状态及工作包 Schema"]
  g0_4 --> c0_4_3["plugins/<br/>执行与评分插件协议"]
  g0_4 --> c0_4_4["interfaces/<br/>模块 Port 与接口索引"]
  r0 --> g0_5["tests/<br/>平台实现验证"]
  g0_5 --> c0_5_0["unit/<br/>领域与纯策略单元验证"]
  g0_5 --> c0_5_1["contracts/<br/>接口、DTO 与事件兼容性"]
  g0_5 --> c0_5_2["integration/<br/>数据库、消息与模块联调"]
  g0_5 --> c0_5_3["e2e/<br/>前后端完整业务流程"]
  g0_5 --> c0_5_4["security/<br/>权限、用途与网络隔离"]
  g0_5 --> c0_5_5["recovery/<br/>重放、取消与故障恢复"]
  r0 --> g0_6["migrations/<br/>领域数据库迁移、回填与约束变更"]
  r0 --> g0_7["build/<br/>前端、API、Worker 与插件镜像构建"]
  r0 --> g0_8["deploy/<br/>开发部署"]
  g0_8 --> c0_8_0["local/<br/>单机开发环境编排"]
  r0 --> g0_9["docs/<br/>工程决定"]
  g0_9 --> c0_9_0["decisions/<br/>技术裁定与迁移说明"]
```

## ai-evaluation-infra

```mermaid
flowchart LR
  r1["ai-evaluation-infra/"]
  r1 --> g1_0["compose/<br/>引用平台制品并组装环境<br/>├── infrastructure.yaml<br/>├── platform.yaml<br/>└── observability.yaml"]
  r1 --> g1_1["environments/<br/>环境差异与配置引用"]
  g1_1 --> c1_1_0["dev/<br/>开发环境"]
  g1_1 --> c1_1_1["test/<br/>集成与验收环境"]
  g1_1 --> c1_1_2["prod/<br/>生产环境"]
  r1 --> g1_2["services/<br/>基础设施配置"]
  g1_2 --> c1_2_0["postgres/<br/>数据库实例、角色与连接配置"]
  g1_2 --> c1_2_1["rabbitmq/<br/>交换机、队列、重试与死信配置"]
  g1_2 --> c1_2_2["object-storage/<br/>对象存储与保留配置"]
  g1_2 --> c1_2_3["gateway/<br/>入口代理与受控出口配置"]
  r1 --> g1_3["provisioning/<br/>供应主机、网络、身份与计算资源池"]
  r1 --> g1_4["monitoring/<br/>指标、日志、追踪、仪表盘与告警配置"]
  r1 --> g1_5["backup/<br/>持久数据与卷的备份作业"]
  r1 --> g1_6["recovery/<br/>恢复、演练及资源核查流程"]
  r1 --> g1_7["scripts/<br/>安装、升级、回滚与就绪操作"]
  r1 --> g1_8["tests/<br/>环境、网络、权限与恢复验证"]
  r1 --> g1_9["releases/<br/>固定镜像、合同、迁移和配置版本组合"]
  r1 --> g1_10["runbooks/<br/>运维交接、故障处理和资源复位手册"]
```

## ai-evaluation-uiux

```mermaid
flowchart LR
  r2["ai-evaluation-uiux/<br/>├── README.md<br/>└── AGENTS.md"]
  r2 --> g2_0["docs/<br/>设计来源与开发规格"]
  g2_0 --> c2_0_0["development-baseline/<br/>需求对齐、合同与开发基线<br/>├── development.md<br/>├── rules.md<br/>├── review.md<br/>├── contracts/<br/>├── database/<br/>├── tasks/<br/>├── code-framework/<br/>├── reviews/<br/>├── frontend-architecture.json<br/>└── worker-architecture.json"]
  g2_0 --> c2_0_1["engineering-baseline/<br/>环境搭建与工程规范<br/>├── 技术栈基线与开发规范.md<br/>├── 开发环境清单与搭建.md<br/>├── templates/<br/>└── development-environment/<br/>    ├── compose.dev.yaml<br/>    ├── prepare.py<br/>    ├── postgres/<br/>    └── rabbitmq/"]
  g2_0 --> c2_0_2["interface-directory/<br/>统一接口索引与合同快照<br/>├── inventory.json<br/>├── coverage.json<br/>├── http-dto-index.json<br/>└── plugin-contracts.schema.json"]
  g2_0 --> c2_0_3["architecture-terms/<br/>架构术语与实现例子<br/>├── terms.json<br/>└── readability.json"]
  g2_0 --> c2_0_4["document-refinement/<br/>文档阅读结构与验证记录<br/>├── reading-overrides.md<br/>├── review.md<br/>└── validation.json"]
  r2 --> g2_1["dist/<br/>浏览器可读产物与交互原型<br/>├── index.html<br/>├── *.js<br/>└── *.css"]
  g2_1 --> c2_1_0["design/<br/>七份设计阅读页面<br/>├── documents.html<br/>├── development.html<br/>├── overview.html<br/>├── index.html<br/>├── tasks.html<br/>├── review.html<br/>└── engineering.html"]
  g2_1 --> c2_1_1["asset-workspace/<br/>资产工作区原型<br/>├── index.html<br/>├── model.js<br/>├── ui.js<br/>├── catalog.js<br/>└── case-workbench.js"]
  g2_1 --> c2_1_2["e03-prep/<br/>评测准备与执行原型<br/>├── README.md<br/>├── contract.js<br/>├── workbench.js<br/>├── executor.js<br/>└── scorer.js"]
  r2 --> g2_2["scripts/<br/>文档生成与校验<br/>├── render-*.py<br/>├── validate-*.py<br/>├── repository_diagrams.py<br/>├── refine-document-reading.py<br/>├── document-reader.js<br/>└── interface-filter.js"]
  r2 --> g2_3["tests/<br/>原型与文档验证<br/>└── *.test.cjs"]
  g2_3 --> c2_3_0["helpers/<br/>测试场景装配<br/>└── prd-harness.cjs"]
  r2 --> g2_4["migration/<br/>原型流程迁移记录<br/>└── flow-r1-manifest.json"]
  r2 --> g2_5[".github/<br/>文档站发布"]
  g2_5 --> c2_5_0["workflows/<br/>GitHub Pages 工作流<br/>└── pages.yml"]
```
