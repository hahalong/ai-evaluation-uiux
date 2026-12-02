# 四个仓库的代码结构

每个仓库用一份等宽目录树展开层级，右侧 # 注释说明职责。平台、基础运行库及环境仓库是目标结构，设计与原型仓库按实际主干目录列出。


## ai-evaluation-platform

16 个后端责任模块分为 backend 下的 13 个业务与控制模块，以及 platform_infra 下的 policy、dispatch、operations；后者与 worker_runtime 共同位于下方基础运行库仓库。messaging 是消息与集成模块使用的传输适配代码，不新增数据写入模块。【基础设施层】按总体架构 §2.2 的 L5 标注。Worker 标记指进程承载与通用运行机制，具体执行和评分算法仍归所属业务层；各模块的 infrastructure/ 另标为【模块内适配层】。

```text
ai-evaluation-platform/                   # 目标生产应用代码结构
├── web/                                  # 生产前端
│   ├── src/
│   │   ├── features/                     # 业务页面与专项组件
│   │   │   ├── workbench/                # 工作概览
│   │   │   ├── collaboration/            # 人机协作
│   │   │   ├── objects/                  # Agent/模型广场
│   │   │   ├── assets/                   # 资产中心
│   │   │   ├── suites/                   # 评测套件
│   │   │   ├── capabilities/             # 执行与评分能力
│   │   │   ├── metrics/                  # 独立指标目录
│   │   │   ├── tasks/                    # 评测任务
│   │   │   │   ├── requirements/         # 需求来源与修订
│   │   │   │   └── strategies/
│   │   │   │       ├── model/            # 模型评测配置与结果
│   │   │   │       ├── agent/            # Agent专项配置与轨迹
│   │   │   │       └── application/      # 非Agent应用专项判据
│   │   │   ├── runtime/                  # 运行与证据
│   │   │   ├── comparisons/              # 实验与版本对比
│   │   │   ├── results/                  # 结果与报告详情
│   │   │   ├── scoring/                  # 评分与复核
│   │   │   ├── calibration/              # 裁判校准
│   │   │   ├── review/                   # 独立人工评测
│   │   │   ├── regression/               # 持续评测与回归
│   │   │   ├── trends/                   # 质量趋势
│   │   │   ├── permissions/              # 权限管理
│   │   │   ├── cost/                     # 预算与成本
│   │   │   ├── resources/                # 资源与接入
│   │   │   └── examples/                 # 示例中心
│   │   ├── shared/                       # 公共交互与查询组件
│   │   │   ├── api/                      # AuthorizedQuery
│   │   │   ├── directory/                # DirectoryTable
│   │   │   ├── forms/                    # VersionedDraftForm
│   │   │   ├── authorization/            # AllowedActionPanel
│   │   │   ├── status/                   # BusinessStateStrip
│   │   │   ├── evidence/                 # UploadAndEvidenceViewer
│   │   │   ├── progress/                 # OperationProgress
│   │   │   ├── metrics/                  # MetricConfiguration
│   │   │   ├── review/                   # BlindOpinionEditor
│   │   │   ├── results/                  # SnapshotAndStatistics
│   │   │   └── usage/                    # UsageAndAmount
│   │   ├── app/                          # 路由、布局、身份上下文与错误边界
│   │   └── generated/                    # 从同源接口生成 TypeScript 类型
│   ├── package.json
│   ├── pnpm-lock.yaml
│   └── Dockerfile
├── apps/                                 # 进程启动与依赖装配
│   ├── api/                              # 用户 HTTP / SSE 入口
│   ├── control/                          # 编排、调度与完成事件消费者
│   ├── worker_gateway/                   # Worker 领取、续租与回传入口
│   ├── reference_api/                    # 独立身份下的参考材料访问
│   └── workers/                          # 【基础设施层 A24】按计算角色装配工作进程
│       ├── importing/
│       ├── execution/
│       ├── browser/
│       ├── scoring/
│       └── reporting/
├── packages/                             # 业务、合同与纯映射包；基础运行包从独立仓库安装
│   ├── backend/                          # 13 个业务与控制模块；模块四层目录在下方 access_api/ 展开
│   │   ├── src/
│   │   │   └── eval_platform/
│   │   │       ├── access_api/           # API接口（四层子目录在此展开）
│   │   │       │   ├── domain/           # 领域模型与规则
│   │   │       │   ├── application/      # 用例与流程
│   │   │       │   ├── ports/            # 依赖接口
│   │   │       │   └── infrastructure/   # 【模块内适配层】存储、消息与 HTTP 实现
│   │   │       ├── registry/             # 资产管理
│   │   │       ├── ingestion/            # 数据处理
│   │   │       ├── plan_compiler/        # 方案管理
│   │   │       ├── workflow/             # 流程编排
│   │   │       ├── execution/            # 执行器
│   │   │       ├── evidence/             # 证据管理
│   │   │       ├── assessment/           # 自动评分
│   │   │       ├── review/               # 人工评测
│   │   │       ├── aggregation/          # 结果与报告
│   │   │       ├── integration/          # 【含基础设施层 A22】消息与集成；回归策略属核心层
│   │   │       ├── assistance/           # AI助手
│   │   │       └── reference/            # 参考数据管理
│   │   └── pyproject.toml
│   ├── contracts/                        # 生成类型与合同校验；发布 eval-contracts
│   │   ├── src/
│   │   │   └── eval_contracts/
│   │   └── pyproject.toml
│   └── mapping/                          # 纯解析与字段映射；发布 eval-mapping
│       ├── src/
│       │   └── eval_mapping/
│       └── pyproject.toml
├── plugins/                              # 受控插件实现
│   ├── engines/                          # 独立依赖、镜像与资格验证
│   │   ├── opencompass/
│   │   ├── agentcompass/
│   │   └── ragas/
│   ├── adapters/                         # 对象接入协议适配
│   │   ├── api/
│   │   ├── web/
│   │   ├── sdk/
│   │   ├── container/
│   │   └── executable/
│   ├── executors/                        # 模型、Agent 与应用执行策略
│   ├── tools/                            # 设备调用与实际测量采集
│   ├── scorers/                          # 规则与裁判评分实现
│   └── simulators/                       # 仿真与环境交互
├── contracts/                            # 生产机器合同唯一源
│   ├── http/                             # HTTP 请求、响应与错误合同
│   ├── events/                           # 事件信封、分支与路由合同
│   ├── schemas/                          # 数据、状态及工作包 Schema
│   ├── plugins/                          # 执行与评分插件协议
│   └── interfaces/                       # 模块 Port 与接口索引
├── tests/                                # 平台实现验证
│   ├── unit/                             # 领域与纯策略单元验证
│   ├── contracts/                        # 接口、DTO 与事件兼容性
│   ├── integration/                      # 数据库、消息与模块联调
│   ├── e2e/                              # 前后端完整业务流程
│   ├── security/                         # 权限、用途与网络隔离
│   └── recovery/                         # 重放、取消与故障恢复
├── migrations/                           # 领域数据库迁移、回填与约束变更
├── build/                                # 前端、API、Worker 与插件镜像构建
├── deploy/                               # 开发部署
│   └── local/                            # 单机开发环境编排
├── docs/                                 # 工程决定
│   └── decisions/                        # 技术裁定与迁移说明
├── pyproject.toml
└── uv.lock
```

## ai-evaluation-platform-infra

platform_infra/ 与 worker_runtime/ 放在同一个独立仓库；根 uv.lock 锁定仓库开发环境，两个子目录各有 pyproject.toml，分别产出 wheel。平台服务和 Worker 角色入口仍在 ai-evaluation-platform，按固定版本安装所需包。版本与发布规则见工程规范 §4.2—4.5。

```text
ai-evaluation-platform-infra/           # 目标基础运行库；两个包同仓维护、分别构建和安装
├── platform_infra/                     # 【基础设施层 A21–A23】服务端基础设施；发布 eval-platform-infra；模块四层目录在下方 policy/ 展开
│   ├── src/
│   │   └── eval_platform_infra/
│   │       ├── policy/                 # 【基础设施层 A23】权限管理（四层子目录在此展开）
│   │       │   ├── domain/             # 领域模型与规则
│   │       │   ├── application/        # 用例与流程
│   │       │   ├── ports/              # 依赖接口
│   │       │   └── infrastructure/     # 【模块内适配层】存储、消息与 HTTP 实现
│   │       ├── dispatch/               # 【基础设施层 A21】任务调度
│   │       ├── operations/             # 【基础设施层 A23】运维监控
│   │       └── messaging/              # 【基础设施层 A22】消息传输适配；不读写 Outbox/Inbox
│   │           ├── rabbitmq.py         # 连接、发布确认与投递；幂等由调用模块处理
│   │           └── webhook_http.py     # HTTP 发送与响应；结果未知由 integration 核查
│   └── pyproject.toml
├── worker_runtime/                     # 【基础设施层 A24】Worker 通用运行库；发布 eval-worker-runtime
│   ├── src/
│   │   └── eval_worker_runtime/
│   │       ├── work_loop.py            # 领取、退避、并发与进程生命周期
│   │       ├── gateway_client.py       # HTTP 合同、授权与请求重试
│   │       ├── heartbeat.py            # 续租、控制指令与授权轮换
│   │       ├── plugin_loader.py        # 按固定版本及能力装配插件
│   │       ├── artifacts.py            # 产物校验、上传与断点补交
│   │       ├── executor_lifecycle.py   # 执行、取消、清理与副作用核查
│   │       └── recovery.py             # 检查点、迟到事实与恢复
│   └── pyproject.toml
├── tests/                              # 两个包分别测试，并验证跨仓库合同
│   ├── unit/
│   ├── contracts/
│   ├── integration/
│   ├── security/
│   └── recovery/
├── scripts/                            # 包依赖与最小安装检查
│   ├── check_boundaries.py
│   └── check_worker_install.py
├── .github/                            # 代码与制品流水线
│   └── workflows/                      # 双包验证与发布
│       ├── ci.yml
│       └── release.yml
├── pyproject.toml
├── uv.lock
├── compatibility.json
├── CHANGELOG.md
└── README.md
```

## ai-evaluation-infra

```text
ai-evaluation-infra/          # 目标环境部署与运维结构
├── compose/                  # 引用平台制品并组装环境
│   ├── infrastructure.yaml
│   ├── platform.yaml
│   └── observability.yaml
├── environments/             # 环境差异与配置引用
│   ├── dev/                  # 开发环境
│   ├── test/                 # 集成与验收环境
│   └── prod/                 # 生产环境
├── services/                 # 基础设施配置
│   ├── postgres/             # 数据库实例、角色与连接配置
│   ├── rabbitmq/             # 交换机、队列、重试与死信配置
│   ├── object-storage/       # 对象存储与保留配置
│   └── gateway/              # 入口代理与受控出口配置
├── provisioning/             # 供应主机、网络、身份与计算资源池
├── monitoring/               # 指标、日志、追踪、仪表盘与告警配置
├── backup/                   # 持久数据与卷的备份作业
├── recovery/                 # 恢复、演练及资源核查流程
├── scripts/                  # 安装、升级、回滚与就绪操作
├── tests/                    # 环境、网络、权限与恢复验证
├── releases/                 # 固定镜像、合同、迁移和配置版本组合
└── runbooks/                 # 运维交接、故障处理和资源复位手册
```

## ai-evaluation-uiux

```text
ai-evaluation-uiux/                        # 当前设计与原型主干目录
├── docs/                                  # 设计来源与开发规格
│   ├── development-baseline/              # 需求对齐、合同与开发基线
│   │   ├── contracts/
│   │   ├── database/
│   │   ├── tasks/
│   │   ├── code-framework/
│   │   ├── reviews/
│   │   ├── development.md
│   │   ├── rules.md
│   │   ├── review.md
│   │   ├── frontend-architecture.json
│   │   └── worker-architecture.json
│   ├── engineering-baseline/              # 环境搭建与工程规范
│   │   ├── templates/
│   │   ├── development-environment/
│   │   │   ├── postgres/
│   │   │   ├── rabbitmq/
│   │   │   ├── compose.dev.yaml
│   │   │   └── prepare.py
│   │   ├── 技术栈基线与开发规范.md
│   │   └── 开发环境清单与搭建.md
│   ├── interface-directory/               # 统一接口索引与合同快照
│   │   ├── inventory.json
│   │   ├── coverage.json
│   │   ├── http-dto-index.json
│   │   └── plugin-contracts.schema.json
│   ├── architecture-terms/                # 架构术语与实现例子
│   │   ├── terms.json
│   │   └── readability.json
│   └── document-refinement/               # 文档阅读结构与验证记录
│       ├── reading-overrides.md
│       ├── review.md
│       └── validation.json
├── dist/                                  # 浏览器可读产物与交互原型
│   ├── design/                            # 七份设计阅读页面
│   │   ├── documents.html
│   │   ├── development.html
│   │   ├── overview.html
│   │   ├── index.html
│   │   ├── tasks.html
│   │   ├── review.html
│   │   └── engineering.html
│   ├── asset-workspace/                   # 资产工作区原型
│   │   ├── index.html
│   │   ├── model.js
│   │   ├── ui.js
│   │   ├── catalog.js
│   │   └── case-workbench.js
│   ├── e03-prep/                          # 评测准备与执行原型
│   │   ├── README.md
│   │   ├── contract.js
│   │   ├── workbench.js
│   │   ├── executor.js
│   │   └── scorer.js
│   ├── index.html
│   ├── *.js
│   └── *.css
├── scripts/                               # 文档生成与校验
│   ├── render-*.py
│   ├── validate-*.py
│   ├── repository_diagrams.py
│   ├── refine-document-reading.py
│   ├── document-reader.js
│   └── interface-filter.js
├── tests/                                 # 原型与文档验证
│   ├── helpers/                           # 测试场景装配
│   │   └── prd-harness.cjs
│   └── *.test.cjs
├── migration/                             # 原型流程迁移记录
│   └── flow-r1-manifest.json
├── .github/                               # 文档站发布
│   └── workflows/                         # GitHub Pages 工作流
│       └── pages.yml
├── README.md
└── AGENTS.md
```
