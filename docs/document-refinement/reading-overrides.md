<!-- page:overview.html section:section-20 -->
主 PRD 的五层描述逻辑职责，模块划分代码与数据责任，进程划分运行和权限边界。评分和报告可运行在 Worker 中，仍归各自业务职责所在层。初期采用 Compose 部署，扩容条件见第 11 章。

<!-- page:overview.html section:section-67 -->
开发者按下表找到实现规格；接口、字段和迁移有变更时同步更新对应合同。

| 要实现的内容 | 规格入口 | 实施验证 |
| --- | --- | --- |
| 前后端调用 | 详细设计的接口目录、HTTP 与 Schema | 请求响应、权限、错误和刷新恢复 |
| 模块协作 | 本文 §3、§5；详设附录 A/E | 唯一写入者、事务与事件重放 |
| 数据库 | 详设 §9、附录 D | PostgreSQL 17 迁移、RLS、并发和恢复 |
| Worker 与插件 | 本文 §8.6；详设 §7、§18 | 生命周期、租约、取消、输出与隔离 |
| 环境与发布 | 工程规范的环境、CI 和发布章节 | 依赖连接、业务闭环与恢复演练 |

<!-- page:overview.html section:section-68 -->
平台在 plugins/engines 下分别交付 OpenCompass、AgentCompass、Ragas 的适配实现、锁文件、镜像与资格用例；执行和评分使用独立身份。对象适配器放在 plugins/adapters，具体目录见上方文本目录树。

执行插件统一实现 prepare、submit、query、cancel、artifacts、cleanup 六个动作；不支持的能力显式返回缺口。字段和失败处理按[详细设计 §7](index.html#s36)与[Worker 运行协议](#section-58)实现。

<!-- page:overview.html section:engineering-overview -->
环境搭建、工具版本和代码检查统一见[工程规范](engineering.html)。开发者从[环境清单](engineering.html#eng-16)选择依赖，按第 9 节启动应用，按第 10—12 节完成验证与发布。

<!-- page:overview.html section:module-boundary-review -->
规划器是方案管理内的纯策略；Worker 运行库与插件在计算进程中装配；参考服务使用独立进程和身份。组件到代码、数据和运行位置的对应关系见[§3.3](#section-15)，导入和制品交接规则见[工程规范 §4](engineering.html#eng-4)。

<!-- page:overview.html section:section-71 -->
联调前由对应负责人提供身份、S3/模型端点、真实对象/设备窗口、业务阈值及费率。各项只阻断依赖它的正式节点；开发包的具体条件见[工作包清单](tasks.html)，企业环境交接见[工程规范](engineering.html#eng-14)。

<!-- page:overview.html section:section-72 -->
| 验证对象 | 必须观察到的结果 |
| --- | --- |
| 幂等与并发 | 同键返回原回执，异内容冲突；版本与租约冲突被拒绝 |
| 权限与参考隔离 | 跨项目、越用途及执行身份读取参考被拒绝 |
| 故障恢复 | 先核查未知副作用；消息重放不重复推进；清理未知的资源保持隔离 |
| 结果一致性 | 页面、报告、API 引用同一快照，原材料与历史结果可追溯 |
| 部署运行 | 依赖故障可定位，备份可恢复，混合负载满足批准指标 |

测试输入、操作、预期和实测结果由对应工作包保存；总体项目验收见[平台开发说明](development.html)。

<!-- page:overview.html section:section-73 -->
架构决定、来源差异和历次问题的处理统一保存在[评审与追踪](review.html)。日常开发使用本页当前图表和详细设计合同。

<!-- page:overview.html section:section-74 -->
本节的旧修订记录已并入[历史评审记录](review.html#historical-review)。

<!-- page:overview.html section:section-75 -->
| 专项 | 启用前交付 |
| --- | --- |
| 三类评测引擎 | 精确版本与镜像、输入输出映射、有效值与异常值用例、取消与隔离证据 |
| 五种对象接入 | 对应真实对象、协议能力、六动作及成功/超时/取消/记录采集验证 |
| 设备、故障注入与回放 | 批准窗口和点位、独立观察、时钟基准、实际命中与复位证据 |
| 自动、人工和混合评分 | 适用材料、独立评审人、判定阈值、裁判资格、覆盖与结果采用验证 |
| CI、模型与企业服务 | 调用方身份、端点、权限、用量与配额、签名及重复回传验证 |

各场景的业务规则和错误分支见[详细设计 §6.7](index.html#s34)及[§18](index.html#s70)，工作包负责提交真实运行证据。

<!-- page:index.html section:s54 -->
四个仓库的完整结构见[概要设计 §10.1](overview.html#section-65)。平台仓库包含前后端、Worker 角色入口、插件、机器合同和业务迁移；platform-infra 同仓维护 platform_infra 与 worker_runtime 两个包；infra 负责环境编排；uiux 负责设计与原型。

应用入口调用所属模块的 application，后者组织 domain、ports 和事务；infrastructure 实现外部访问。跨模块通过公开 Port 协作，Worker 只依赖轻量合同、运行库与插件。目录和导入检查按[工程规范 §4](engineering.html#eng-4)执行。

<!-- page:index.html section:repository-boundaries -->
接口的提供方、调用方和代码位置见[接口目录](#interface-directory)，数据写入责任见[附录 A](#s86)。合同、DTO、迁移及文档随同一平台版本更新；跨仓库兼容性和发布交接按[工程规范 §4.5](engineering.html#eng-4-5)执行。

<!-- page:index.html section:engineering-baseline -->
平台采用 React/TypeScript 前端、Python/FastAPI 后端、PostgreSQL、RabbitMQ、S3 和 Compose。版本线、锁定方式及责任人统一见[工程规范 §2](engineering.html#eng-2)。

<!-- page:index.html section:engineering-standards -->
代码提交按[工程规范第 5—11 节](engineering.html#eng-5)执行类型、格式、合同、单元和集成检查；发布前执行[第 12 节](engineering.html#eng-12)的迁移、恢复与业务闭环验证。

<!-- page:index.html section:engineering-delivery -->
实现范围、依赖、交付物和验收条件统一维护在[开发工作包](tasks.html)。企业环境尚需提供的输入见[工程规范 §14](engineering.html#eng-14)。

<!-- page:index.html section:s69 -->
当前版本的来源、差异裁定和验证记录见[评审与追踪](review.html)。接口及数据结构变更由所属工作包同步正文、机器合同、迁移和验证材料。
