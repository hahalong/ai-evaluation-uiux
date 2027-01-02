# P03 模型评测（AIEV-6 · V1.0）细化 PRD

> 配套交付：高保真交互原型 `dist/p03-v1.0/index.html` · 离线可检索图文 PRD `dist/p03-v1.0/prd-v1.0.html` · 操作与验收单一真源 CSV `docs/p03-v1.0/P03_V1.0_operations.csv` 与 `P03_V1.0_acceptance.csv`

## 1. 模块定位与核心设计概览

### 1.1 本模块主要解决什么问题

在大模型与车载/企业垂类模型迭代过程中，研发与业务团队常常陷入四类典型误区：把“接口能调通”当成“模型适合当前任务”，把“在训练集或校准集上刷出的高分”当成“真实独立效果”，把“量化提速”用来掩盖“核心业务正确率崩溃”，或者用“云端模拟器跑出的延迟”替代“车端实机部署达标”。

P03 模型评测模块将 **模型接入自测（F029**）、**首期领域指标与测试套件（F031**）、**七类专业套件扩展门控（F032**）、**批量评测执行与恢复对账（F030**） 以及 **版本/微调/量化与端侧实机对照（F033**） 串成一条可追溯、可复现的闭环主链，确保每一份对外结论都能明确回答三个业务问题：

1. **能不能测、靠不靠谱**：真实交付产物的构建摘要（`build_digest`）、运行参数、适配器和协议是否冻结且经已知样本实证匹配当前任务，杜绝只填一个服务 URL 就盲跑评测。
2. **效果真不真实、账目平不平**：大批量同步、批量与 SSE 流式推理执行中，封存参考真值（`expected`）绝不外发给模型；技术重试只增加尝试次数（`attempt`）绝不篡改计划试验单位（`trial`）或统计样本数 `n`；漏样本、冲突回传、上游用量缺失全部明账暴露，评分完成前绝不提前亮绿通过。
3. **迭代划不划算、端侧跑不跑得动**：微调版本必须同时展示目标任务收益与既有能力退化；量化提速绝不抵消质量强制失败；量化与硬件同时变化必标部分可比（`PARTIAL`）；目标实机采集发生中断或复原失败时，必须标未验证（`UNVERIFIED`）并隔离设备（`QUARANTINED`），绝不用云端仿真数据顶替实机验收。

### 1.2 在整个系统中的位置与跨模块关系

P03 处于 AI 评测平台的 **核心评测对象执行层**，向上复用公共资产与身份治理，向下衔接调度执行器与受控设备，向右向评分、对比与报告输出不可变事实，不越界改写任何他模块主表：

- **上游依赖（P01 / P13 / P14**）：从 P01 资产管理读取已发布精确版本的数据集、用例、指标定义、评分资格和对象版本（`op003/012/013/068/069/148`），不在 P03 内复制上游写表单；遵循 P13 身份会话与权限包边界（`op001`），车载与企业项目默认隔离；在启动冻结前调用 P14 配额预算与受控设备资源池守卫（`op063/op064`）。
- **核心编排与执行（P02 / P03 执行内核**）：通过 P02 编排受理需求、保存方案、预检和冻结启动（`op015/018/019/022/072`），由 `PL02 ModelPlanner` 展开冻结计划，经签名 Worker 调起 `EX01 ModelExecutor`、`OC01–OC06 OpenCompassExecutionAdapter` 及 `EX09 DeviceMeasurementCollector` 完成推理和端侧性能采样。
- **下游消费与运维协同（P06 / P08 / P09 / P15**）：原始输出与设备测量证据经 `op053/054` 落入 P08 不可变证据区，由 P06 经 `op055` 独立读取封存参考后完成自动评分；最终只读 `result_snapshot` 移交 P09 实验对比和 P08 报告门禁；分片恢复与设备隔离告警协同 P15 `op044/045/144` 闭环处置。

```mermaid
flowchart LR
  subgraph UI["前端工作台（4 大页签 · 角色与项目隔离）"]
    T1["F029 接入验证与任务匹配"]
    T2["F031/F032 领域套件与扩展"]
    T3["F030 批量评测与恢复对账"]
    T4["F033 版本量化与端侧实机"]
  end
  subgraph UP["上游底座（只读引用与配额守卫）"]
    P01["P01 资产与对象注册 op003/012/013/148"]
    P13["P13 身份会话与权限包 op001"]
    P14["P14 预算用量 op063 与受控设备 op064"]
  end
  subgraph CORE["P03 核心编排与执行引擎（AIEV-6）"]
    PLAN["PL02 ModelPlanner / 分级准入 / 冻结清单"]
    EXEC["EX01 ModelExecutor / OC01-06 / EX09"]
  end
  subgraph DOWN["下游消费与运维协同"]
    P06["P06 评分引擎（独读封存参考）"]
    P09["P09 实验对比 & P08 报告快照"]
    P15["P15 运维处置 op044/045 & 告警 op144"]
  end
  UI --> CORE
  UP --> CORE
  CORE --> DOWN
```

> 图 1｜P03 系统位置、角色职责与跨模块装配图（离线 HTML 版见内嵌高清矢量 SVG，支持点击与键盘放大查看）

### 1.3 核心设计简要介绍

本模块围绕真实模型评测全链路设计了六条核心机制，既保证工程严谨，又贴合日常评测工作流：

1. **分级准入与产物指纹强绑定**：将待测模型清晰划分为 自托管模型（`SELF_HOSTED`） 与 受控托管黑盒模型（`MANAGED_BLACKBOX`） 两档。自托管模型必须提供权重或容器的 `build_digest` 及产物清单（`ARTIFACT_BUNDLE_MANIFEST`），黑盒接口必须绑定经批准的受控端点与供应商出网准入证明。只填服务地址而缺构建摘要时允许保存草稿继续补材料，但点击正式冻结时系统直接拦截并报错，从源头杜绝“漂移端点”混入正式报告。
2. **套件先跑三类夹具，再走异账号双人签认**：首期领域套件通过精确版本号绑定 P01 已发布数据集、参考与指标，不复制上游资产表单。发布前必须跑通已知正确、已知错误和缺少必要记录三类夹具，确认该过则过、该错则错、缺记录保未知，事件类任务还必须核验无事件暴露量分母。随后由评测负责人提交技术确认、业务负责人使用不同账号批准业务口径，形成不可变套件版本；七类专业扩展目录中未完成验证的子范围始终显示“待建设 / 未验证”。
3. **封存参考硬隔离与流式规范化解析**：进入批量评测后，发往被测模型的载荷严格剥离封存参考真值（`expected`），任何试图注入真值的调用直接拒绝；所有凭据仅以引用形式在安全执行器内存解封，零明文落盘。模型响应统一经规范化内核提取 `text`、`finish_reason`、`structured`，剔除 `provider_debug` 等冗余字段，分离 `reasoning` 思维链与正文，采集 `ttft_ms` 与流式总时延；上游返回 `usage=0` 或缺失时显式标记 `UPSTREAM_USAGE_UNAVAILABLE`，绝不虚报为 0 元。
4. **试验单位与技术重试彻底分离**：一次冻结运行生成固定数量的计划试验单位（`trial`）并按 `independent_group` 绑定统计单位（如相邻帧或同一行程）。网络抖动或分片超时引发的技术恢复只会在原 `trial` 下追加新 `attempt`，绝不改动计划 `trial` 数或独立样本数 `n`；而模型自身答错属于有效质量结果，绝不自动重试，更严禁挑最优 `attempt` 拉高通过率。
5. **版本对比讲归因，端侧实机守红线**：微调对照必须同时列出目标任务收益与既有能力退化，没有合格基准版本时禁止生成“微调提升”结论；量化版本哪怕提速显著，也绝不能抵消质量指标的强制失败；当量化产物与目标硬件同时变化时自动标注部分可比（`PARTIAL`）并声明归因限制。车端“实机 / 台架 / 云端模拟”标签只读独立存储，实机采集发生中断或复原失败时立即标 `UNVERIFIED` 并由设备池转入隔离态，云端仿真数据绝不可替代实机通过。
6. **异步状态诚实与前端全链路防呆**：接入自测、分片恢复和任务取消收到 `202 ACK` 时先呈现琥珀色中间态，查询失败后外部动作事实保留 `UNKNOWN` 绝不误判通过或释放；切换角色或项目时首帧清空全部 Toast、弹窗、筛选条件和无权视图；全部写弹窗共用同一套 `expected_version` 校验，非法输入与过期版本分别返回唯一 `422` 和 `409`；轮询状态条明确区分正常轮询、503 故障暂停和真正终态停轮询。

### 1.4 术语、代号与平台简称速查表

| 编号 | 术语 / 代号 / 简称 | 中文释义与白话说明 |
|---|---|---|
| 1 | `trial` | **计划试验单位**：任务冻结时按“样本 × 变体 × 计划重复次数”锁定好的正式评测槽位；技术故障重试绝不改变计划 `trial` 总数。 |
| 2 | `attempt` | **技术执行尝试**：某个 `trial` 在后台真正跑起来的一次执行记录；分片超时恢复只会在原 `trial` 下追加新的 `attempt`，方便区分故障与业务样本。 |
| 3 | `object_version_id` | **模型对象精确版本 ID**：标识某一次交付的具体模型版本；权重、配置或依赖一旦变化就必须生成新版本号，旧版本永不原地覆盖。 |
| 4 | `build_digest` | **构建/权重校验摘要**：模型权重包、镜像或构建产物的加密指纹（如 SHA-256）；只有服务 URL 没有它时只能存草稿，绝不能正式冻结。 |
| 5 | `SELF_HOSTED` | **自托管模型准入档位**：部署在自有算力或受控私有环境内的模型，准入时必须提供 `build_digest` 与完整产物清单。 |
| 6 | `MANAGED_BLACKBOX` | **受控托管黑盒模型档位**：通过受批准外部或平台托管 API 访问的模型，准入时必须提供受控端点引用与供应商出网准入证明。 |
| 7 | `ARTIFACT_BUNDLE_MANIFEST` | **产物包清单**：对齐 AIEV-208 的版本化交付清单，记录权重、前后处理脚本、词表、运行时镜像与对应校验哈希，用于可复现核验。 |
| 8 | `TTFT`（`ttft_ms`） | **首字延迟（Time To First Token**）：流式推理从发出请求到收到第一个有效内容分片所耗毫秒数，用来衡量模型响应速度。 |
| 9 | `reasoning` | **推理思维链内容**：推理型模型在最终回答前输出的思考过程；规范化内核会把它与正文 `text` 分离保存，避免污染答案解析。 |
| 10 | `UPSTREAM_USAGE_UNAVAILABLE` | **上游用量不可用标记**：当上游模型接口未返回 Token 用量或返回无效 `0` 时写入的显式状态，用来防止账本把未知费用误记成“0 元”。 |
| 11 | `independent_group` | **统计独立组**：把高度相关的样本（例如连续相邻视频帧或同一车次行程）归为一个统计单位，防止重复计数虚高显著性。 |
| 12 | `suite_spec` | **测试套件规格**：记录本套件引用的精确数据集或用例版本清单以及必测需求覆盖映射（`coverage_map`）。 |
| 13 | `metric_bindings` | **指标与权威评分绑定**：将业务指标精确绑定到有资格的权威评分实现与门禁版本，防止多个实现重复算分。 |
| 14 | `Fencing`（`fencing_epoch`） | **防脑裂围栏代次**：给 Worker 租约颁发的单调递增代数凭证；旧 Worker 失联换代后若迟到重连，旧凭证会被后端 `409` 直接挡掉。 |
| 15 | `provider_debug` | **厂商调试冗余字段**：上游接口附带的非标准调试或内部追踪字段；规范化解析时必须彻底剔除，不得污染标准输出。 |
| 16 | `RAW_ARTIFACT_BLOB` | **大产物有界落盘对象**：对超大流式日志、报告或测量文件按大小上限落入对象存储并附带 SHA-256 指纹的不可变引用。 |
| 17 | `PARTIAL` | **部分可比结论**：对比时发现除模型算法外还同时更换了硬件、运行时或解析器，系统自动标部分可比并提醒归因受限。 |
| 18 | `UNVERIFIED` | **未验证状态**：端侧实机测量中途断开、缺采样或复原失败时的部署结论，绝不填 0 也不允许用云端仿真数据改成通过。 |
| 19 | `QUARANTINED` | **受控设备隔离态**：设备复位失败或测量异常后的冻结状态，在完成独立复位核验前禁止再分配给任何新评测任务。 |
| 20 | `isolation_id` | **隔离批次号**：每次设备进入隔离态时生成的唯一批次标识；高危告警结案必须校验告警与复位证据双侧批次号均非空且完全相等。 |
| 21 | `expected` | **封存参考真值**：数据集中用于评分的标准答案或真值标注；只允许 P06 评分阶段读取，严禁出现在发给被测模型的请求体中。 |
| 22 | `EX01` | **ModelExecutor 模型执行器**：平台统一模型推理执行组件，负责同步、批量与 SSE 流式调用及输出规范化。 |
| 23 | `EX09` | **DeviceMeasurementCollector 端侧采集器**：面向车端实机或台架的性能测量插件，采集冷/热时延、吞吐、内存及适用功耗与丢帧。 |
| 24 | `PL02` | **ModelPlanner 模型方案编排器**：在预检与冻结阶段校验任务匹配、数据独立性、配额与对照组规则，生成冻结计划。 |
| 25 | `OC01–OC06` | **OpenCompass 执行适配器**：对接 OpenCompass 评测框架的六段式标准接口（准备、提交、查询、取消、取产物、清理）。 |
| 26 | `op148` | **版本化任务类型目录接口**：`GET /api/v1/task-types`，提供平台已登记任务类型的能力边界、输入模态与专业套件验证状态。 |
| 27 | `canViewJob()` | **异步作业同源鉴权函数**：列表与回执详情共用的权限判断逻辑，无权角色查看他人回执一律返回 `404` 且零泄漏作业号与证据。 |
| 28 | `expected_version` | **乐观锁期望版本号**：写弹窗提交时附带的当前行版本号，用于防止多人并发覆盖（格式非法返 `422`，版本过期返 `409`）。 |
| 29 | `env_form_tag` | **端侧环境形态标签**：区分“实机 / 台架 / 云端模拟”的只读独立字段，确保三类环境结果严禁混算排行或互相替代。 |
| 30 | `result_snapshot` | **只读结果快照**：经 P06 评分与对账确认后的不可变结果视图，统一供 P09 实验对比和 P08 报告读取，页面不另造评分事实。 |

---

## 2. 角色职责、权限边界与对象准入规范

### 2.1 五类系统角色权限矩阵

车载项目（如 `PRJ-CAR`）与企业项目（如 `PRJ-ENT`）的数据、模型对象、套件与报告默认严格隔离。所有界面与接口均按登录主体角色及当前授权项目实时裁剪，无权操作一律拦截：

| 业务动作 / 页面能力 | `EVALUATOR` 评测负责人 | `MODEL_TECH` 模型技术负责人 | `BUSINESS_OWNER` 业务负责人 | `DEVICE_OPS` 设备运维负责人 | `VIEWER` 只读访客 |
|---|---|---|---|---|---|
| 登记模型版本、摘要、血缘与停用恢复（`op012` / AIEV-385） | 允许（本授权项目） | **主责允许** （提交产物、补齐摘要与停用恢复） | 只读查看 | 只读查看 | 只读查看（禁写 `403`） |
| 配置接入协议与发起已知样本自测（`op013/014`） | **主责允许** | 允许配置接入，不可自报正式匹配通过 | 只读查看 | 只读查看 | 只读查看（禁测 `403`） |
| 装配领域套件与运行三类夹具（`F031`） | **主责允许** | 只读查看 | 审阅口径 | 只读查看 | 只读查看 |
| 套件双人确认与正式发布（`op006/007`） | 提交 **技术确认** （不可兼做同版业务批准） | 禁止发布（`403`） | 提交 **业务批准** 并确认使用范围（强制异账号） | 禁止发布（`403`） | 禁止发布（`403`） |
| 创建批量评测、冻结启动、分片恢复与取消（`F030`） | **主责允许** （错答禁恢复） | 只读查看 | 授权结果范围只读审阅 | 协助排查设备异常 | 只读查看 |
| 查看异步作业完成回执（`op045`） | 仅见本人发起或授权项目任务回执（他人 `404`） | 仅见本人发起作业（他人 `404`） | 仅见授权结果摘要（他人作业 `404`） | 可见设备复位/隔离相关作业（其余 `404`） | 禁止查看他人私有回执（`404`） |
| 端侧实机窗口授权、EX09 采集与隔离告警结案（`F033/op144`） | 发起对照任务与审阅结果 | 提供端侧量化/编译产物 | 确认允许损失与验收门槛 | **主责允许** （提供窗口、执行复位与双侧批次结案） | 只读查看 |

### 2.2 模型分级准入与产物清单规范（对齐 AIEV-194 / AIEV-208）

为避免“开源自部署模型”与“外部受控托管 API”混用同一套粗糙校验，P03 在对象注册与接入阶段强制执行两档分级准入：

| 准入档位 | 适用模型形态 | 正式冻结必填证明 | 缺项行为与阻断规则 |
|---|---|---|---|
| `SELF_HOSTED`（自托管模型） | 容器镜像、权重文件包、可执行程序包、端侧 SDK / 车机量化包 | ① 非空 `build_digest`（权重/镜像 SHA-256）；② `ARTIFACT_BUNDLE_MANIFEST`（固定前后处理、词表与运行时版本）；③ 上游基座/微调/量化血缘元数据；④ 端侧形态标签 `env_form_tag`（实机/台架/云端模拟） | 仅填推理服务 URL 而缺 `build_digest` 时，允许保存 `DRAFT` 草稿并在页面列明缺项，但正式冻结严格阻断返回 `422 BUILD_DIGEST_REQUIRED` |
| `MANAGED_BLACKBOX`（受控托管黑盒） | 经安全审批的外部供应商 API、平台受控网关模型服务 | ① 受控端点引用 `endpoint_ref` 与密钥库引用 `credential_ref`（零明文）；② 供应商出网准入审批单号与固定模型快照标识（`build_digest` 记厂商快照哈希或版本锚点）；③ 受控出网策略校验 | 未获准供应商 API 或无端点出网权限时，启用与自测立即拒绝并返回 `403 VENDOR_EGRESS_DENIED`，绝不自动降级到其他端点 |

### 2.3 核心对象双状态机与唯一合法迁移矩阵

P03 明确分离“**状态机 A：模型对象版本与任务匹配资格态**”与“**状态机 B：批量评测与端侧采集任务态**”，杜绝将“对象可连通”与“任务已通过”混为一谈。

```mermaid
stateDiagram-v2
  state "状态机 A：模型对象与匹配资格" as A {
    [*] --> DRAFT
    DRAFT --> VALIDATING : M1 op014(202 ACK)
    VALIDATING --> MATCHED : M2 连通/Schema/任务三项通过
    VALIDATING --> UNKNOWN_OR_FAILED : M3 超时/失配/查询失败
    UNKNOWN_OR_FAILED --> DRAFT : M6 修订适配追加自测
    MATCHED --> DISABLED : M4 停用(AIEV-385 CAS)
    DISABLED --> MATCHED : M5 恢复(AIEV-385 CAS)
  }
  state "状态机 B：批量评测与端侧任务" as B {
    [*] --> FROZEN
    FROZEN --> RUNNING : R1 op022 冻结启动
    RUNNING --> SCORING : R2 执行产出入库
    SCORING --> COMPLETED : R3 P06 评分完成停轮询
    RUNNING --> RECOVERY_QUEUED : R4 分片超时恢复(202)
    RECOVERY_QUEUED --> RUNNING : R5 新增 attempt 续跑
    RUNNING --> CANCEL_REQUESTED : R6 op023 请求取消(202)
    CANCEL_REQUESTED --> CANCELLED : R6b 外部核清完成
    RUNNING --> UNVERIFIED_QUARANTINED : R7 EX09 中断隔离
  }
```

> 图 2｜P03 核心对象双状态机（离线 HTML 版见高清双泳道矢量 SVG）

| 迁移 ID | 所属状态机 | 源状态 → 目标状态 | 触发接口与角色 | 前置守卫条件 | 唯一错误码（违规拒收） | 原子写入与副作用 |
|---|---|---|---|---|---|---|
| `M1` | 状态机 A | `DRAFT` → `VALIDATING` | `op014`（`EVALUATOR`） | 端点出网获批、参数无未绑定覆盖、存在有效 `expected_version` | `403 VENDOR_EGRESS_DENIED` / `422 UNBOUND_PARAMETER_OVERRIDE` | 返回 `202 ACK`，界面先显琥珀色中间态，写入 `validation_run` |
| `M2` | 状态机 A | `VALIDATING` → `MATCHED` | 后台自测回执（签名 Worker） | 连通、Schema、任务能力三项均独立通过且证据完整 | `504 SELF_TEST_TIMEOUT`（技术超时不判答错） | 绑定本次 `task_type_code` 匹配结论，允许进入 `op019` 预检 |
| `M3` | 状态机 A | `VALIDATING` → `UNKNOWN / FAILED` | 后台异常 / 轮询查询失败 | 超时、Schema 失配或异步查询失败 | `503 DEPENDENCY_UNAVAILABLE` | 保留失败或 `UNKNOWN` 事实，绝不误判为通过；不覆盖前次记录 |
| `M4` | 状态机 A | `MATCHED` → `DISABLED` | `op012-ext`（`MODEL_TECH` / `EVALUATOR`） | 共用 `validateExpectedVersion()` 通过且填写停用原因 | `422 INVALID_EXPECTED_VERSION` / `409 VERSION_CONFLICT` | 更新 `availability_status=DISABLED`，新预检返 `409`，历史报告只读 |
| `M5` | 状态机 A | `DISABLED` → `MATCHED` | `op012-ext`（`MODEL_TECH` / `EVALUATOR`） | `expected_version` 匹配且历史匹配资格未失效 | `422 INVALID_EXPECTED_VERSION` / `409 VERSION_CONFLICT` | 恢复可用性并记只追加审计，允许重新参与新方案预检 |
| `M6` | 状态机 A | `UNKNOWN / FAILED` → `DRAFT` | `op013`（`MODEL_TECH` / `EVALUATOR`） | 修订适配版本或参数后重新准备 | `422 UNBOUND_PARAMETER_OVERRIDE` | 生成新配置草稿，历史失败自测完整保留供追溯 |
| `R1` | 状态机 B | `FROZEN` → `RUNNING` | `op022`（`EVALUATOR`） | 预检全通过（非停用、有 `build_digest`、无训练重叠、配额/窗口就绪） | `409 OBJECT_VERSION_DISABLED` / `422 BUILD_DIGEST_REQUIRED` / `422 DATA_LEAKAGE_OVERLAP` | 原子锁定冻结清单与计划 `trial` 清单，开启 5–10s 本地轮询 |
| `R2` | 状态机 B | `RUNNING` → `SCORING` | `op088/op106`（签名 Worker） | 分片规范化输出落盘（含 `RAW_ARTIFACT_BLOB` 与 `usage_status`） | `409 STALE_FENCING_EPOCH` / `409 DUPLICATE_OUTPUT_CONFLICT` | 触发 P06 独立评分；评分完成前界面严禁展示总体 `PASS` |
| `R3` | 状态机 B | `SCORING` → `COMPLETED` | P06 评分回执 + 对账闭环 | 全量有效评分完成且漏样本/冲突已显式归账 | `409 SNAPSHOT_SCORING_INCOMPLETE` | 生成只读 `result_snapshot` 供 P09/P08 读取，自动停止轮询 |
| `R4/R5` | 状态机 B | `RUNNING` ↔ `RECOVERY_QUEUED` | `op044`（`EVALUATOR`） | 仅限技术失败分片（模型错答拒绝）且通过 `validateExpectedVersion()` | `409 QUALITY_ERROR_NOT_RECOVERABLE` / `422 INVALID_EXPECTED_VERSION` | 返 `202 ACK` 琥珀态；复用原 `trial` 仅增 `attempt`，计划 `trial` 与 `n` 不变 |
| `R6` | 状态机 B | `RUNNING` → `CANCEL_REQUESTED` → `CANCELLED` | `op023`（`EVALUATOR`） | `expected_version` 有效，停止新分派并对账在途外部动作 | `409 VERSION_CONFLICT` | `202` 必先显 `CANCEL_REQUESTED`；外部查询失败保 `UNKNOWN` 禁误宣告核清 |
| `R7` | 状态机 B | `RUNNING` → `UNVERIFIED + QUARANTINED` | `EX09` + `op064`（签名 Worker） | 目标设备测量中断、采样缺失或复位失败 | `503 DEVICE_MEASUREMENT_INTERRUPTED` | 部署必测项标 `UNVERIFIED`，设备转 `QUARANTINED` 落 `isolation_id`，禁仿真补通过 |

---

## 3. 端到端核心业务场景与五泳道细粒度流程图（S1–S4）

### 3.1 S1 / S2：模型接入验证、血缘核验与领域套件双人确认发布

典型用户旅程：当模型团队交付一个新的车机或企业模型版本时，`MODEL_TECH` 先登记对象版本、构建摘要、血缘关系和接入配置；`EVALUATOR` 选择目标任务类型发起已知样本自测，验证连通、Schema 和任务能力三项各自独立通过；随后在领域套件工作台引用 P01 已发布资产，跑通正例、反例、缺少必要记录三类夹具，最终由 `EVALUATOR` 技术确认与 `BUSINESS_OWNER` 异账号业务批准共同发布不可变套件版本。

```mermaid
sequenceDiagram
  autonumber
  participant MT as 模型技术/业务方
  participant EV as 评测负责人/前端
  participant API as API编排与鉴权
  participant EX as 执行器/校验器
  participant DB as PG17/外部模型
  MT->>API: op012/013 提交模型版本、build_digest 与血缘
  API->>DB: 分级准入校验（缺摘要仅存草稿禁冻结 422）并落库
  EV->>API: op014 发起已知样本自测（返回 202 琥珀中间态）
  API->>EX: 出网白名单(403)与冻结参数(422)校验通过后下发 EX01
  EX->>DB: 调用受控模型端点（零封存参考）分别核验连通/Schema/任务能力
  EV->>API: 装配 F031 套件（仅选 P01 已发布版本 + 空态新标签跳转）
  API->>EX: 核验事件暴露量分母(422)并运行正/反/缺记录三类夹具
  EV->>API: op006 账号 A 提交技术确认
  MT->>API: op006 异账号 B 提交业务批准（同号/仅看权 403 拒发）
  API->>DB: op007 发布不可变套件版本（F032 未验证项恒显待建设）
```

> 图 3｜五泳道细粒度流程图（上篇）— F029 接入验证与 F031 套件双人确认发布（离线 HTML 版见五泳道矢量 SVG）

### 3.2 S3：模型批量评测冻结启动、SSE 流式规范化解析与恢复对账

典型用户旅程：`EVALUATOR` 选定已匹配且未停用的模型版本与已发布套件，确认本次用途（诊断、回归或独立验证）。系统通过 `PL02` 核验数据集是否曾参与该模型训练、微调或量化校准，校验 `independent_group` 与预算配额后经 `op022` 冻结生成计划 `trial` 清单。后台签名 Worker 通过 `EX01` 或 `OC01–OC06` 执行同步、批量或 SSE 流式推理，将输出规范化落盘，并对分片超时提供不改动 `trial` 数量的受控恢复，同时按 `run_id` 严格隔离任务观测摘要。

```mermaid
sequenceDiagram
  autonumber
  participant EV as 评测负责人/前端
  participant API as API与PL02编排
  participant WK as Worker/EX01/OC
  participant MD as 模型端点/P06评分
  participant DB as PG17/证据账本
  EV->>API: op015/018/019 选套件/版本发起预检
  API->>DB: PL02 拦截停用(409)/训练重叠(422)/超配额，op022 冻结 trial 清单
  WK->>MD: op049/050 领租，EX01/OC01-06 发同步或 SSE 推理（零封存参考）
  MD->>DB: 规范化落盘 op054/063/106（剔 provider_debug、拆 reasoning、记 TTFT、usage=0 标 UNAVAILABLE）
  EV->>API: 分片超时发起 op044 恢复（错答 409 拒绝），收 202 琥珀态
  API->>WK: 复用原 trial 新增 attempt（计划 trial 与 n 不变），重跑并显露漏样本/冲突
  WK->>MD: 触发 P06 经 op055 独读封存参考独立评分（评分完前禁判 PASS）
  MD->>DB: 生成只读 result_snapshot；前端 op067 按 run_id 轮询并在终态停轮询
```

> 图 4｜五泳道细粒度流程图（中篇）— F030 批量评测、SSE 解析与恢复对账（离线 HTML 版见五泳道矢量 SVG）

### 3.3 S4：模型版本微调/量化与端侧实机采集及中断隔离闭环

典型用户旅程：当团队需要判断微调是否带来净收益、量化是否在允许精度损失内提升吞吐，或者端侧模型能否在车机实机达标时，`EVALUATOR` 与 `DEVICE_OPS` 共同锁定基准与候选版本、环境形态标签与设备占用窗口。`EX09` 在目标实机采集冷/热时延、吞吐、内存与适用功耗/丢帧；若测量中途中断或设备复原失败，系统立刻标 `UNVERIFIED` 并由设备池转入 `QUARANTINED` 生成唯一 `isolation_id`，后续高危告警结案必须校验告警与独立复位证据双侧批次号均非空且严格相等。

```mermaid
sequenceDiagram
  autonumber
  participant OP as 评测人/设备运维
  participant PL as 方案与可比预检
  participant EX9 as EX09/受控连接器
  participant ISO as P14-2隔离/P15告警
  participant RPT as P09对比/P08报告
  OP->>PL: 选择基准与候选版本、只读形态标签与目标设备窗口
  PL->>EX9: 缺窗阻断(409)/无基准禁言提升(422)/量化兼换硬件标 PARTIAL
  EX9->>RPT: 正常路径：实机采集冷热时延/吞吐/内存/功耗，移交 P09（提速不抵消质量 FAIL）
  EX9->>ISO: 异常路径：测量中断或复原失败 → 部署标 UNVERIFIED，op064 T6 隔离生成 isolation_id
  OP->>ISO: 运维提交本次 T8 复位证据调用 op144 结案告警
  ISO->>RPT: 强检 alert.isolation_id === evidence.isolation_id（缺/异批 422），禁仿真补实机通过
```

> 图 5｜五泳道细粒度流程图（下篇）— F033 版本量化、端侧实机采集与中断隔离（离线 HTML 版见五泳道矢量 SVG）

---

## 4. 功能详细规格、公共合同基线与契约增量清单

### 4.1 F029 模型接入验证与任务匹配（含 AIEV-385 停用恢复）

1. **对象版本与血缘登记（`op012` + 合同增量**）：支持模型技术负责人录入精确版本、分级准入档位（`SELF_HOSTED` / `MANAGED_BLACKBOX`）、构建摘要（`build_digest`）、产物清单（`ARTIFACT_BUNDLE_MANIFEST`）、端侧环境形态标签（`实机 / 台架 / 云端模拟`）以及上游训练/微调/量化/编译血缘引用。产物任何变化必须登记新 `object_version_id`，严禁原地覆写。
2. 接入配置与冻结参数守卫（`op013` / `op148`）：按实际交付形态（API、网页、容器、可执行程序包、SDK 或设备模型包）绑定适配版本、`endpoint_ref` 和 `credential_ref`（界面仅显授权状态，绝不呈现明文密钥）；结合 `op148` 版本化任务类型目录校验支持模态与输入输出 Schema。冻结参数快照（`temperature`、`top_p`、`max_tokens`、`seed` 等）100% 优先生效，未绑定参数覆盖一律拒收返回 `422 UNBOUND_PARAMETER_OVERRIDE`。
3. 未获准供应商出网拒绝与已知样本自测（`op014` / `op045`）：外部或未获批供应商 API、黑名单内网 CIDR、IPv4-mapped IPv6 或 DNS Rebinding 目标在建连前 100% 阻断返回 `403 VENDOR_EGRESS_DENIED`。合法自测收到 `202 ACK` 后展示琥珀色中间态，分别反馈“连通性”、“Schema 校验”、“任务能力匹配”三项独立结论，支持下钻原始请求与脱敏输出；自测超时记技术异常（`504 SELF_TEST_TIMEOUT`）不计模型答错，重测追加记录不覆盖前次失败。
4. **对象版本停用与恢复（AIEV-385**）：提供停用与恢复写弹窗，统一调用 `validateExpectedVersion()`：空串、负数（如 `-99`）或非整数返回唯一 `422 INVALID_EXPECTED_VERSION`，过期版本返回唯一 `409 VERSION_CONFLICT`。停用后历史运行与报告完整只读保留，新方案预检强制返回 `409 OBJECT_VERSION_DISABLED`。

### 4.2 F031 首期领域套件与 F032 七类专业套件扩展

1. **上游 P01 资产只读引用规范**：套件装配页通过 `op003/op068/op069` 仅列出 `status = PUBLISHED` 的精确数据集、用例、指标与评分器版本，绝不混入草稿或 `latest`。当当前项目尚无已发布上游资产时，空态提供“新标签页前往 P01 资产库创建并发布”直达链接和“刷新上游资产列表”按钮，严禁在 P03 内复制 P01 资产写表单。
2. **套件结构、夹具资格试评与分母红线**：`suite_spec` 至少包含 `case_versions` 或 `dataset_versions` 之一并建立 `coverage_map` 覆盖映射；`metric_bindings` 将指标精确绑定至有资格的权威评分实现，多实现不重复计多个指标。事件类任务强制配置匹配窗、去重规则和获批无事件暴露量分母，缺失暴露量尝试冻结返回 `422 EXPOSURE_DENOMINATOR_REQUIRED`，分母为零展示“不可计算”绝不填 0。正式发布前必须运行已知正例、反例、缺少必要记录三类夹具，验证通过/失败/未知三态准确无误。
3. 双人异账号确认发布（`op006/op007`）：评测负责人提交技术确认后，必须由不同真实账号的业务负责人批准业务口径与使用范围；同账号尝试自签返回 `403 SELF_APPROVAL_FORBIDDEN`，仅目录查看权（`VIEWER`）尝试发布返回 `403 SUITE_PUBLISH_DENIED`。发布不自动授予跨域数据权限。
4. **F032 七类专业套件扩展边界（P1 延后，门控 B3 生效**）：知识、推理、代码、多模态、鲁棒、安全、车载部署七类专业目录中，未完成独立执行与评分资格验证的子范围始终标注“**待建设 / 未验证**”；仅填写候选框架名称而无验证材料尝试发布返回 `422 QUALIFICATION_EVIDENCE_REQUIRED`。代码评价须保留隔离编译/运行实证，不可由纯文本裁判替代全部执行；专业安全攻击仅限专项书面授权范围（未授权返回 `403 SECURITY_SCOPE_UNAUTHORIZED`），首批必需边界安全反例仍随 B3 交付，不因 F032 延后至 P1 而搁置。

### 4.3 F030 模型批量评测、SSE 规范化与恢复对账

1. 数据独立性与统计单位冻结（`op015/018/019/022` + `PL02`）：创建批量评测时显式声明用途（诊断 / 回归 / 独立验证）。用途为“独立验证”时，若数据血缘显示该数据集曾参与被测模型的训练、微调、量化校准或候选选择，预检立即阻断返回 `422 DATA_LEAKAGE_OVERLAP`。相邻帧、同一行程相关样本强制绑定清单中的 `independent_group` 统计单位，使用人数不用于自动填并发。
2. 封存参考硬隔离与流式规范化解析（`EX01` / `OC01–OC06` / `op051–063`）：模型请求载荷严禁携带 `expected` 封存参考，探测违例即拒 `403 SEALED_REFERENCE_FORBIDDEN`。规范化内核对同步、批量及 SSE 流式响应执行统一清洗：
   - 精确提取 `text`、`finish_reason`、`structured`，100% 剔除 `provider_debug` 等未声明字段；
   - 分离 `reasoning`（思维链）与 `text`（最终正文），记录 `ttft_ms`（首字延迟）与 `stream_total_latency_ms`；
   - SSE 半程断流一律记为技术失败（`504 STREAM_INTERRUPTED`），绝不伪判成功；
   - 上游返回 `usage=0` 或缺失 `usage` 字段时，显式写入 `usage_status = "UPSTREAM_USAGE_UNAVAILABLE"`，绝不虚报 `¥0` 费用。
3. 分片恢复、错答零重试与对账显露（`op023/024/044/045` / `op106`）：分片超时等技术故障经 `op044` 恢复时，复用原 `trial` 追加新 `attempt`，计划 `trial` 与独立样本数 `n` 保持绝对不变。单例模型错答直接计入有效质量结果，尝试对错答发起恢复返回 `409 QUALITY_ERROR_NOT_RECOVERABLE`，且绝不挑选最优 `attempt` 扩大通过率。重复回传按内容哈希去重，内容冲突标 `CONFLICT` 送人工对账而不任取一条；漏样本显式列出缺口，评分未完成前总体严禁显示 `PASS`。
4. 任务级强绑定摘要与三态轮询（`op067`）：任务详情的受影响摘要严格按 `run_id` 精确匹配过滤，跨任务告警与关系不明告警零展示；本地 5–10s 周期轮询清晰区分“正常轮询”、“503 故障暂停（非终态，手动刷新报错且绝不推进 `lastSyncAt`）”和“真正终态自动停轮询”三态。

### 4.4 F033 模型版本与目标设备实机对照

1. **版本血缘与微调退化核验**：支持按本次目标灵活选择原模型、微调、量化/编译与端侧部署版本对照，页面绝不内置模型训练或量化生产按钮。微调对照同时呈现目标任务收益与既有能力退化项；若缺少合格基准版本，仅可出具当前单版本效果报告，尝试生成“微调提升”结论返回 `422 BASELINE_REQUIRED_FOR_GAIN_CLAIM`。
2. **量化质量硬红线与部分可比标注**：量化对照并列呈现质量指标变化与资源/延迟收益；更快的推理速度绝不能抵消核心质量指标的强制 `FAIL`。当量化产物与目标硬件、运行时或解析器同时发生变化时，系统自动标注 `comparability_grade = "PARTIAL"`（部分可比）并显式说明归因限制，随只读快照一并移交 P09。
3. **端侧环境形态隔离与 EX09 实机必测性能**：车端“实机 / 台架 / 云端模拟”形态标签独立存储、前端只读显示，严禁互相替代或混算排行榜分母。端侧任务冻结前必须绑定获批设备占用窗口（缺窗返回 `409 DEVICE_WINDOW_UNAVAILABLE`），由 `EX09 DeviceMeasurementCollector` 固定设备初态、运行时、前后处理、预热轮次与采样窗口，强制采集冷/热时延、吞吐、峰值内存及按场景适用的功耗与丢帧指标，缺采样保持缺失绝不填 0。
4. 测量中断隔离与双侧批次严格结案（`op064` / `op144`）：目标设备测量中断或复原失败时，本次任务部署必测项标 `UNVERIFIED`，同时经 P14-2 立即执行 `T6` 隔离（`QUARANTINED`）并生成唯一 `isolation_id`，云端仿真数据绝不可替代实机通过。高危设备隔离告警结案（`op144`）强制校验告警侧与独立复位证据侧的 `isolation_id` **均非空且严格相等** （缺批次或旧批次证据统一返回 `422 ISOLATION_BATCH_MISMATCH` 并禁用绕过），且结案告警绝不自动解锁隔离设备。

### 4.5 物理表归属、封存参考硬隔离与单写边界架构

P03 严格遵循全平台单写归属与 PostgreSQL FORCE RLS 项目级隔离：对象与套件主表归 `registry`（P01 单写），方案、运行与尝试账本归 `planning / orchestration / dispatch`（P02/P14-2 单写），规范化输出与端侧原始测量归 `evidence`（P08 单写），封存参考真值独立落于 `sealed_reference` 密区仅由 P06 经 `op055(purpose=SCORE)` 单向读取。

```mermaid
flowchart TB
  subgraph S1["registry（P01 单写 · FORCE RLS）"]
    T1["object_version + lineage"]
    T2["access_profile + task_type"]
    T3["suite_version（不可变双签）"]
  end
  subgraph S2["planning & orchestration（P02 单写）"]
    T4["eval_plan / comparison_plan"]
    T5["eval_run + planned_trial"]
    T6["work_attempt（仅追加不覆旧）"]
  end
  subgraph S3["evidence（P08 单写）"]
    T7["canonical_output + reasoning"]
    T8["RAW_ARTIFACT_BLOB (SHA-256)"]
    T9["device_measurement (EX09)"]
  end
  subgraph S4["sealed_reference 封存密区"]
    T10["expected 真值（仅 P06 op055 独读）"]
    T11["EX01 / 模型端点 零访问（403）"]
  end
  S1 --> X["跨模块单写边界：dispatch.resource_lease(P14-2) / ops.alert(P15-2) / reporting.result_snapshot(P08/P09)"]
  S2 --> X
  S3 --> X
  S4 -.-> X
```

> 图 6｜P03 物理表归属、封存参考硬隔离与单写边界架构图（离线 HTML 版见高清矢量 SVG）

### 4.6 已生效现行合同 vs 待同步公共合同增量清单

为保持与代码仓现行 OpenAPI 严格诚实对齐，下表明确区分 **已生效现行合同** 与 **待同步公共合同增量** （增量项须经架构评审合入公共 OpenAPI 后生效，本文档不伪称公共合同已变更）：

| 类别 | 操作 / 契约标识 | 现状与需同步增量说明 |
|---|---|---|
| **已生效现行合同（直接复用**） | `op001/003/006/007/012/013/014/015/018/019/022/023/024/044/045/049/050/051/052/053/054/055/061/062/063/064/067/068/069/072/088/106/144/148`、`PL02`、`EX01`、`EX09`、`OC01–OC06` | 均已在现行接口目录或工程基线登记，P03 直接按现行方法、路径与鉴权头调用 |
| **待同步合同增量 #1（对象血缘与分级准入**） | `op012`（`POST /api/v1/objects` 请求体扩展） | 在现行 `op012` 上新增 `admission_tier`（`SELF_HOSTED / MANAGED_BLACKBOX`）、`artifact_bundle_manifest`、`env_form_tag`（`REAL_DEVICE / BENCH / CLOUD_SIM`）及上游 `lineage`（基座版本、微调数据集/校准集血缘、量化精度） |
| **待同步合同增量 #2（对象版本停用/恢复 · AIEV-385**） | `POST /api/v1/objects/{id}/versions/{vid}/availability` | 后端迁移 `0036_aiev385_object_version_availability.py` 已入仓，需在公开 OpenAPI 同步该路径、共用 `expected_version` CAS 校验与唯一错误码 `422 INVALID_EXPECTED_VERSION` / `409 VERSION_CONFLICT` |
| **待同步合同增量 #3（套件夹具资格验证作业**） | `POST /api/v1/suites/{id}/fixture-validations` | 承接 F031 发布前已知正例/反例/缺必要记录三类夹具试评，返回 `202` 异步作业与不可变 `qualification_evidence_id` |
| **待同步合同增量 #4（EX09 端侧实机采集标准回执**） | `EX09 DeviceMeasurementCollector.collect` 回执 Schema | 标准化 `cold_latency_ms`、`hot_latency_ms`、`throughput_tps`、`peak_memory_mb`、`power_watt`、`frame_drop_rate`、`env_form_tag`、`measurement_status`（`COMPLETE / UNVERIFIED`）及硬件原始 CSV `SHA-256` 字段 |

#### 纯 JSON 请求/响应示例 1：对象分级准入与血缘登记（`op012` 增量示意）

```json
{
  "request": {
    "object_id": "obj_car_llm_v3",
    "version_label": "v3.2.0-int4-orin",
    "admission_tier": "SELF_HOSTED",
    "build_digest": "sha256:9f84c2b7e10a44d1a90e7f3c6a128b0f4e2d8c7a913b5c4d6e7f8091a2b3c4d5",
    "env_form_tag": "REAL_DEVICE",
    "artifact_bundle_manifest": {
      "manifest_version": "1.0",
      "runtime_image_digest": "sha256:1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809",
      "tokenizer_hash": "sha256:7c8d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5"
    },
    "lineage": {
      "stage": "QUANTIZED",
      "base_object_version_id": "objv_car_llm_v3_fp16",
      "quantization_method": "AWQ_INT4",
      "calibration_dataset_version_id": "ds_car_calib_v2"
    }
  },
  "response_201": {
    "object_version_id": "objv_car_llm_v3_int4_001",
    "availability_status": "ACTIVE",
    "match_status": "DRAFT",
    "row_version": 1
  },
  "response_422_missing_digest_on_freeze": {
    "error_code": "BUILD_DIGEST_REQUIRED",
    "message": "仅填写服务 URL 缺少有效 build_digest，允许存草稿但禁止正式冻结",
    "missing_fields": ["build_digest", "artifact_bundle_manifest"]
  }
}
```

#### 纯 JSON 请求/响应示例 2：SSE 流式规范化输出与 `usage=0` 兼容（`EX01` → `op106`）

```json
{
  "attempt_completion_payload": {
    "run_id": "run_p03_20270102_01",
    "trial_id": "trial_0042",
    "attempt_id": "att_0042_02",
    "independent_group": "trip_20270101_seg_07",
    "canonical_output": {
      "text": "当前前方 45 米处出现横向非机动车穿行风险，建议平稳减速至 30km/h。",
      "reasoning": "步骤1：解析目标距离45m与横向速度；步骤2：结合雨雾摩擦系数判断制动安全裕度。",
      "finish_reason": "stop",
      "structured": {
        "risk_level": "HIGH",
        "recommended_speed_kph": 30
      }
    },
    "stream_metrics": {
      "invocation_mode": "SSE_STREAM",
      "ttft_ms": 218,
      "stream_total_latency_ms": 1462
    },
    "usage_report": {
      "usage_status": "UPSTREAM_USAGE_UNAVAILABLE",
      "prompt_tokens": null,
      "completion_tokens": null,
      "fabricated_zero_cost": false
    },
    "dropped_undeclared_fields": ["provider_debug"],
    "sealed_reference_present_in_request": false
  }
}
```

#### 纯 JSON 请求/响应示例 3：端侧采集回执与高危隔离告警双侧批次结案（`EX09` / `op144`）

```json
{
  "ex09_measurement_receipt": {
    "run_id": "run_edge_20270102_03",
    "device_instance_id": "dev_orin_bench_02",
    "env_form_tag": "REAL_DEVICE",
    "measurement_status": "UNVERIFIED",
    "cold_latency_ms": 842.5,
    "hot_latency_ms": 116.2,
    "throughput_tps": 34.8,
    "peak_memory_mb": 6140,
    "power_watt": null,
    "frame_drop_rate": null,
    "interrupt_reason": "THERMAL_PROBE_DISCONNECTED",
    "device_quarantined": true,
    "isolation_id": "ISO-20270102-02"
  },
  "op144_resolve_request": {
    "alert_id": "alt_res_reset_09",
    "alert_isolation_id": "ISO-20270102-02",
    "reset_evidence_id": "ev_reset_t8_009",
    "evidence_isolation_id": "ISO-20270102-02",
    "reason": "已更换温控探头并完成 T8 独立复位校验",
    "expected_version": 3
  },
  "op144_error_422_mismatch": {
    "error_code": "ISOLATION_BATCH_MISMATCH",
    "message": "告警隔离批次与复位证据批次缺失或不相等，禁止绕过结案"
  }
}
```

---

## 5. UI/UX 页面信息架构与 6 项前端防呆不变量

高保真可交互产品原型交付于 `dist/p03-v1.0/index.html`（与 `prd-v1.0.html` 顶部双向直达，支持 `#tab=f029|f031|f030|f033` URL Hash 同步）。主屏严格仅展示真实产品界面，故障注入、推进异步作业、验证边界守卫等评审辅助控件统一收入页面底部可折叠 `<details id="drillConsole">` 演练台。

### 5.1 4 大业务页签与核心交互映射

| 页签 Hash | 业务视图名称 | 核心交互与必填校验 |
|---|---|---|
| `#tab=f029` | **接入验证与任务匹配** | 展示模型版本列表（`SELF_HOSTED`/`MANAGED_BLACKBOX` 徽标、`build_digest` 状态、血缘链与可用性态）；支持仅 URL 存草稿与冻结 `422` 阻断、发起已知样本自测（`202 ACK` 琥珀中间态）、未获准供应商 API `403` 拒调、未绑定参数覆盖 `422` 拒收，以及对象停用/恢复写弹窗（共用 `validateExpectedVersion()`）。 |
| `#tab=f031` | **领域套件与专业扩展** | 展示已发布与草稿套件；上游 P01 资产采用“已发布版本下拉框 + 空态新标签跳转 P01 + 刷新按钮”；支持三类夹具试评、事件暴露量分母校验、双人异账号确认发布（拦截同账号自签 `403` 与 `VIEWER` 发布 `403`）；F032 七类目录清晰展示“待建设 / 未验证”状态并阻断无验证材料发布。 |
| `#tab=f030` | **批量评测与恢复对账** | 展示计划 `trial` 与实际 `attempt` 对照计数、SSE 流式规范化抽屉（分离 `reasoning` / `text` / `ttft_ms` / `UPSTREAM_USAGE_UNAVAILABLE` 且零 `provider_debug`）、分片超时受控恢复（增 `attempt` 不改 `trial`、错答 `409` 拦截）、严格按 `run_id` 过滤的受影响摘要、本地三态轮询状态条（正常 / `503` 暂停刷新不推进时间 / 终态停轮询），以及同源鉴权私有回执查看（无权返 `404` 零泄漏）。 |
| `#tab=f033` | **版本量化与端侧实机对照** | 展示原模型 / 微调 / 量化 / 端侧对照视图；并列微调收益与退化、量化提速不抵消质量 `FAIL`、量化兼换硬件 `PARTIAL` 归因提示；只读展示“实机 / 台架 / 云端模拟”形态标签与冷热时延/吞吐/内存/功耗/丢帧必测区；端侧中断自动标 `UNVERIFIED` 与设备 `QUARANTINED`（禁仿真替代），隔离结案弹窗强检双侧 `isolation_id` 非空且严格相等，并留出移交 P09 只读入口。 |

### 5.2 前端状态机与权限隔离 6 项强制防呆红线

1. **异步中间态与外部事实解耦**：`op014` 自测、`op044` 分片恢复、`op023` 取消收到 `202 ACK` 时先渲染琥珀色中间态；异步查询 `FAILED` 仅结束查询，外部动作事实严格保留 `UNKNOWN`（严禁出现“已全部核清 / 已通过 / 已释放”文案）；终态已确证对象禁用并拦截重复无效提交。
2. **角色与项目切换首帧清空瞬态 UI**：切换角色或项目时首帧同步执行 `clearTransientUi()`，立即清空全部 Toast、关闭并置空弹窗 DOM（`title / body / foot` 置空）、重置全部筛选输入框、按新角色与项目裁剪导航页签/徽标/KPI；无权 Hash 深链零数据自动收口到授权视图。
3. **跨任务与跨批次显式强绑定**：任务受影响摘要严格按 `item.run_id === currentRun.run_id` 过滤，跨任务及缺 `run_id` 条目零渲染；设备隔离告警结案严格要求 `alert.isolation_id && evidence.isolation_id && alert.isolation_id === evidence.isolation_id`，缺批次或旧批次统一返 `422 ISOLATION_BATCH_MISMATCH` 且禁用绕过。
4. **同页多入口同源鉴权**：列表与完成回执查看弹窗复用同一 `canViewJob(job, role, project)` 函数，无权主体访问他人作业回执统一返回 `404` 且零回显作业号与证据 ID。
5. **全写弹窗共用严格版本校验**：对象停用/恢复、分片恢复、设备隔离结案三大写弹窗全部调用共用 `validateExpectedVersion(raw, currentVersion)`，空串/`-99`/非整数返回唯一 `422 INVALID_EXPECTED_VERSION`，过期版本返回唯一 `409 VERSION_CONFLICT`，合法前零创建作业与回执。
6. **轮询、503 故障与终态三态诚实**：本地周期轮询定时器在 `503` 注入后立即切换为“503 故障暂停（非终态）”，此时点击手动刷新必须报错且绝不推进 `lastSyncAt`；当运行进入真正终态后自动清除定时器并停轮询。

---

## 6. 范围边界、取舍与分期台账、最小实施切分与版本声明

### 6.1 范围边界与《取舍与分期台账》

依据“考虑周全且不过度设计”原则，我们对 P03 内每一项关键扩展点都以“如果没有会怎么样？”做真实业务风险与投入产出权衡，形成如下台账：

| 评估项 | 自问：如果没有会怎么样？ | 裁决结论与分期 | 留档理由与替代路径 |
|---|---|---|---|
| **B2 原模型与微调对照提前启动** | 若等所有量化与端侧台架齐备才开跑原模型与微调评测，会阻塞模型迭代前期的质量回归验证。 | **支持按批次提前启动（B2/B3 渐进**） | F033 允许按当前目标仅选已交付的基准与微调版本先行对照，不强制每次凑齐全部四种变体；无基准时仅出当前效果报告。 |
| **B3 量化与端侧实机验收** | 若用云端模拟或离线量化精度代替目标车机实机评测，上线后会出现时延超标、内存溢出或热降频却无人知晓。 | **坚定保留为 B3 必选（G2 预验、B3 验收，L3 依赖实机窗口**） | 必保 `env_form_tag` 只读隔离、`EX09` 必测性能项与中断 `UNVERIFIED + QUARANTINED` 守卫，绝不以仿真冒充实机通过。 |
| **F032 七类专业套件全面扩展** | 首批强行自研七大专业全模态执行环境会严重拖垮 B3 主链路交付；但若目录不加门控又容易被误认为已支持。 | **专业全量扩展延后 P1；目录门控与首批安全反例留 B3** | B3 即上线七类目录“待建设 / 未验证”强制标识与无证据禁发守卫，并保留首批必需边界安全反例；完整代码/多模态/安全攻击插件按 P1 专项立项分批发布。 |
| **目标设备占用窗口与独立排期器** | 缺设备窗口会导致多任务撞机或半途断电；但在 P03 内部重造一套排期日历与资源锁会与 P14-2 重复建设。 | **保留窗口缺失预检阻断；底层互斥与排期复用 P14-2** | P03 仅在冻结前校验 `device_window_ref` 可用性（缺窗 `409`），设备互斥、租约与隔离复位全部复用 P14-2 受控资源池与外部共享日历。 |
| **P03 内嵌 P01 资产创建表单** | 没有内嵌表单时用户新建数据集需切页，但复制写表单会造成两套校验口径漂移与权限漏洞。 | **不复制上游写表单（保留空态新标签跳转 + 刷新**） | 仅通过 `op003/068/069` 引用已发布版本，空态提供新标签跳 P01 与一键刷新按钮，成本最低且单写归属最清晰。 |
| **P03 内置模型训练或量化触发按钮** | 在评测平台直接启动训练或量化作业会混淆生产与评测职责，引入算力抢占与版本漂移风险。 | **明确不做（页面零训练/量化生产入口**） | 产物生产由模型团队在训练平台完成，交付固定 `build_digest` 后再入 P03 登记评测。 |

### 6.2 最小实施切分包与测试矩阵对齐

P03 后端与前端实施建议按 4 个独立可验证增量包推进，直接对齐平台《批次 2 测试用例总表》中的 `TC-P03-01` ~ `TC-P03-07`（跨模块双版本模型对比→错例下钻→缺陷推送串联已归口批次 1 `E2E-05`，零双计）：

| 实施包 | 覆盖功能与合同 | 对应平台测试用例与分层 | 核心验收焦点 |
|---|---|---|---|
| **包 1：接入准入与版本可用性** | `F029`（`op012/013/014/148` + AIEV-385 停用恢复 + 血缘增量） | `TC-P03-01`（L0）、`TC-P03-03`（L1）、`TC-P03-05`（L1） | 缺 `build_digest` 禁冻结、未获准供应商 API 建连前 `403`、冻结参数覆盖 `422`、停用版本预检 `409`、X25519 解封零落盘 |
| **包 2：首期套件与专业目录门控** | `F031` / `F032`（`op003/006/007/068/069` + 夹具资格增量） | `TC-P03-03`（L1）、`TC-P03-04`（L1） | P01 已发布版本引用、正/反/缺记录三类夹具、事件无事件暴露量分母 `422`、双人异账号发布、`VIEWER` 发布 `403`、七类未验证恒显待建设 |
| **包 3：批量执行、SSE 解析与恢复** | `F030`（`op015/018/019/022/044/045/049–067/088/106` + `PL02/EX01/OC01-06`） | `TC-P03-02`（L0）、`TC-P03-04`（L1）、`TC-P03-06`（L2-Staging） | `provider_debug` 零残留、`reasoning` 分离、`TTFT` 落盘、`usage=0` 标 `UPSTREAM_USAGE_UNAVAILABLE`、SSE 断流禁伪判通过、`trial` vs `attempt` 隔离、错答零重试、漏样本与冲突显露 |
| **包 4：版本对照与端侧实机闭环** | `F033`（`EX09` + `op053/054/064/144` + 端侧回执增量） | `TC-P03-03`（L1）、`TC-P03-07`（L3） | 微调收益与退化并列、量化提速不抵消质量 `FAIL`、量化兼换硬件 `PARTIAL`、形态标签只读隔离、中断标 `UNVERIFIED` 并隔离、双侧 `isolation_id` 严检结案 |

### 6.3 版本声明、上位基线对齐与诚实证据边界

- **文档版本**：`P03 模型评测细化 PRD · V1.0`（归属议题 `AIEV-6`，对应原 P03 基线 `V1.3` 升级重构版）。
- **上位对齐基线**：主 PRD `V1.4-R1`（§6.3、`F-09/F-27/F-28/F-29/F-38`、`AC-05/AC-17/AC-18/AC-19`）、`P02 C.8`（`AC-FIX-B13a`、`AC-FIX-B12b`）、`AIEV-194`（模型分级准入）、`AIEV-208`（`ARTIFACT_BUNDLE_MANIFEST` 与 `op148`）、`AIEV-385`（对象版本停用/恢复）及批次 2 测试用例总表 `TC-P03-01` ~ `TC-P03-07`。
- **诚实证据边界声明**：本轮同步完成的 Node 契约校验与 Headless Chrome（Playwright）多视口、SVG 放大及 6 项防呆自动化自检，仅证实 **静态文档一致性、离线高保真交互原型信息架构、响应式布局零溢出与前端状态机防呆逻辑**；真实的 PostgreSQL 17 持久化与 FORCE RLS、RabbitMQ 并发重试、X25519 密钥解封、内网 `vLLM` SSE 断流压测以及车端实机/台架 `L3` 采集，均须待对应后端实施包合入后按 `TC-P03-01` ~ `TC-P03-07` 在 `ENV-0 / ENV-2A / 实机窗口` 完成真实后端与环境验收。作者自检不代替独立专业评审与最终批准。

---

## 附录 A｜操作映射与接口契约表（18 项 · 单一 CSV 真源自动同步）

| 动作 ID | 需求 ID | 页面/入口 | 操作与路径 | 生效批次 | 核心守卫与业务约束 | 唯一错误码与恢复 | 关联验收 |
|---|---|---|---|---|---|---|---|
| `P03-ACT-01` | `F029` | 模型评测顶栏与工作区入口 (/models) | `GET /api/v1/session` (op001) | B0/B3 | 有效登录态；切换角色与项目首帧清空瞬态UI与旧筛选并按新权限裁剪导航与KPI | 401未登录跳转认证；403无权项目零数据收口 | `P03-AC01, P03-AC21` |
| `P03-ACT-02` | `F029/F033` | 接入与任务匹配页 (/models/onboarding) | `POST /api/v1/objects（现行合同 + 待同步扩展血缘与分级准入元数据）` (op012) | B0/B3 | MODEL_TECH或EVALUATOR(授权项目)；仅填URL缺build_digest允许存草稿但禁正式冻结；SELF_HOSTED必带权重/构建摘要与ARTIFACT_BUNDLE_MANIFEST，MANAGED_BLACKBOX必带受控端点与供应商准入证明 | 422 BUILD_DIGEST_REQUIRED(缺摘要尝试冻结)；409 OBJECT_VERSION_CONFLICT(同版本异摘要) | `P03-AC01, P03-AC02, P03-AC19` |
| `P03-ACT-03` | `F029` | 接入与任务匹配页 (/models/onboarding) | `POST/GET /api/v1/objects/{id}/access-profiles 与 /api/v1/task-types` (op013/op148) | B0/B3 | MODEL_TECH或EVALUATOR；未获准供应商API或无出网授权拒绝启用(403)；按op148版本化任务类型目录校验输入模态与Schema能力；禁把同名/旧版验证自动继承新版本 | 403 VENDOR_EGRESS_DENIED(未获准供应商API)；422 UNBOUND_PARAMETER_OVERRIDE(未绑定参数覆盖) | `P03-AC02, P03-AC03, P03-AC04` |
| `P03-ACT-04` | `F029` | 接入自测抽屉与异步回执查询 (/models/onboarding) | `POST/GET /api/v1/access-profiles/{id}/validate 与 /api/v1/operations/{id}` (op014/op045) | B0/B3 | EVALUATOR发起自测(VIEWER返403)；op014返回202 ACK并呈琥珀色QUEUED/VALIDATING中间态；op045复用canViewJob()同源鉴权，非发起人且非授权管理员查他人回执统一404零泄漏 | 403 VENDOR_EGRESS_DENIED；404 OPERATION_NOT_FOUND(越权查回执零泄漏)；504 SELF_TEST_TIMEOUT(技术超时不计模型答错) | `P03-AC01, P03-AC03, P03-AC04, P03-AC22` |
| `P03-ACT-05` | `F029` | 对象版本停用与恢复弹窗 (/models/onboarding) | `POST /api/v1/objects/{id}/versions/{vid}/availability（AIEV-385待同步合同增量）` (op012-ext) | B3 | MODEL_TECH或EVALUATOR(授权项目)；强校验共用validateExpectedVersion()，空串/负数/非整数返唯一422，过期版本返唯一409，停用后不可被新冻结方案选用但历史报告只读保留 | 422 INVALID_EXPECTED_VERSION(缺失/负数/非整数)；409 VERSION_CONFLICT(过期版本)；403 ROLE_FORBIDDEN | `P03-AC05, P03-AC23` |
| `P03-ACT-06` | `F031` | 首期领域套件工作台 (/models/suites) | `GET /api/v1/assets 与 /api/v1/assets/{id} 与 /api/v1/asset-versions/{id}` (op003/op068/op069) | B3 | EVALUATOR/BUSINESS_OWNER/MODEL_TECH按项目授权只读可见已发布资产；仅展示PUBLISHED精确版本(禁引用draft或latest)；空态提供新标签跳转P01新建发布+刷新按钮，不在P03复制上游写表单 | 403 ASSET_SCOPE_DENIED；404 ASSET_NOT_FOUND(越项目隐藏) | `P03-AC06, P03-AC07` |
| `P03-ACT-07` | `F031` | 领域套件装配与夹具资格试评 (/models/suites) | `POST/PATCH /api/v1/assets + /api/v1/suites/{id}/fixture-validations（待同步夹具资格扩展）` (op002/004/005 + suite-fixture-ext) | B3 | EVALUATOR装配草稿并运行已知正例/反例/缺必要记录三类夹具；事件任务强制核验匹配窗/去重规则/获批无事件暴露量分母；缺少合格评分实现标缺评分资格禁临时改口径凑通 | 422 EXPOSURE_DENOMINATOR_REQUIRED(事件缺无事件暴露量)；422 SCORER_QUALIFICATION_MISSING(缺评分资格) | `P03-AC06, P03-AC07, P03-AC08` |
| `P03-ACT-08` | `F031` | 领域套件双人确认与发布弹窗 (/models/suites) | `POST /api/v1/asset-versions/{id}/confirmations 与 /api/v1/asset-versions/{id}/publish` (op006/op007) | B3 | 普通资产双人确认：EVALUATOR技术确认 + BUSINESS_OWNER业务批准，强制真实账号不同(同账号自签返403)；仅目录查看权VIEWER发布返403；发布前必通过夹具资格校验 | 403 SELF_APPROVAL_FORBIDDEN(同人双签拒绝)；403 SUITE_PUBLISH_DENIED(仅查看权禁发布)；422 QUALIFICATION_EVIDENCE_REQUIRED(缺夹具资格) | `P03-AC08, P03-AC09` |
| `P03-ACT-09` | `F032` | 七类专业套件扩展目录与草稿 (/models/suites#extensions) | `POST/GET /api/v1/assets(草稿) 与 /api/v1/task-types(目录状态)` (op002/004/148) | 后续(P1扩展·草稿与目录标签B3即生效) | EVALUATOR登记P1扩展草稿；七类目录中未验证项恒显待建设/未验证；仅凭候选框架名无真实执行与评分资格证据严禁发布支持状态；安全攻击仅限专项书面授权范围且首批边界反例不延后P1 | 422 QUALIFICATION_EVIDENCE_REQUIRED(仅有框架名无验证材料)；403 SECURITY_SCOPE_UNAUTHORIZED(未授权安全测试范围) | `P03-AC09, P03-AC10` |
| `P03-ACT-10` | `F030` | 新建批量评测与冻结预检 (/models/runs/new) | `POST/PUT/GET /api/v1/tasks + /api/v1/tasks/{task_id}/plan + /api/v1/plans/{id}/preflight + ModelPlanner.plan` (op015/018/019/072 + PL02) | B3 | EVALUATOR创建与预检；校验对象版本非停用、任务匹配已通过、冻结参数无未绑定覆盖、数据未参与该模型训练/微调/量化校准(用于独立验证时)、independent_group完整、预算与配额在批准限额内 | 409 OBJECT_VERSION_DISABLED(对象已停用)；422 DATA_LEAKAGE_OVERLAP(训练校准重叠禁作独立验证)；422 UNBOUND_PARAMETER_OVERRIDE；422 QUOTA_EXCEEDED | `P03-AC04, P03-AC05, P03-AC11, P03-AC12` |
| `P03-ACT-11` | `F030` | 批量评测冻结启动与增量观测 (/models/runs/{id}) | `POST/GET /api/v1/tasks/{id}/starts 与 /api/v1/tasks/{id}/events` (op022/op067) | B3 | EVALUATOR冻结并启动；op022经P02 A8-07提交点原子确认生成不可变run与计划trial清单；op067采用5–10s周期轮询，严格按run_id过滤任务受影响摘要(零跨任务串单)，明确区分正常轮询/503暂停(刷新不改同步时间)/真正终态停轮询 | 409 PLAN_NOT_PREFLIGHT_PASSED；409 VERSION_CONFLICT；503 DEPENDENCY_UNAVAILABLE(轮询暂停禁推进同步时间) | `P03-AC11, P03-AC12, P03-AC24` |
| `P03-ACT-12` | `F030` | 后台Worker执行与OpenCompass适配 (EX01/OC01-OC06) | `POST /internal/v1/work/claim + /heartbeat + /actions/prepare + /receipts + ModelExecutor/OpenCompassAdapter` (op049/050/051/052 + EX01 + OC01-06) | B3 | 签名Worker携项目/工作/物理Fencing凭证领取与续租；通过EX01或OC01-OC06调用受控模型端点(同步/批量/SSE流式)；通用HTTP/SSE执行器严格校验出站白名单/CIDR黑名单/DNS Rebinding与X25519内存解封零落盘 | 403 SEALED_REFERENCE_FORBIDDEN(探测封存参考入载荷)；403 VENDOR_EGRESS_DENIED；409 STALE_FENCING_EPOCH；504 STREAM_INTERRUPTED(SSE断流记技术失败禁伪判成功) | `P03-AC13, P03-AC14, P03-AC15` |
| `P03-ACT-13` | `F030` | 后台规范化输出落盘与用量计量 | `POST /internal/v1/uploads + /evidence/commit + /engine-invocations/{id}/receipts + /runtime-checkpoints + /usage + /attempts/{id}/completions + /work/{id}/complete` (op053/054/055/061/062/063/088/106) | B3 | 仅签名Worker携有效Fencing提交；自动执行尝试事实经op106落库，大产物有界落盘为RAW_ARTIFACT_BLOB(SHA-256)；上游usage=0或缺失显式上报UPSTREAM_USAGE_UNAVAILABLE绝不虚报0费用；知识/数值与判别/事件分别交P06评分器 | 409 STALE_FENCING_EPOCH；409 DUPLICATE_OUTPUT_CONFLICT(重复回传内容冲突送对账)；422 UNDECLARED_FIELD_REJECTED | `P03-AC13, P03-AC14, P03-AC15, P03-AC16` |
| `P03-ACT-14` | `F030` | 分片失败受控恢复、取消核清与对账 (/models/runs/{id}) | `POST/GET /api/v1/runs/{id}/cancel + /runtime-checkpoints/{id}:resume + /api/v1/operations + /api/v1/operations/{id}` (op023/024/044/045) | B3 | EVALUATOR仅可对技术失败分片发起恢复(模型错答禁恢复重试)；取消与恢复均返202 ACK先显琥珀色中间态；查询FAILED仅结束本次查询，外部事实保UNKNOWN绝不宣称已核清或放行；全写弹窗共用validateExpectedVersion() | 422 INVALID_EXPECTED_VERSION；409 VERSION_CONFLICT；409 QUALITY_ERROR_NOT_RECOVERABLE(模型错答禁恢复)；404 OPERATION_NOT_FOUND(越权查他人回执) | `P03-AC15, P03-AC16, P03-AC22, P03-AC23` |
| `P03-ACT-15` | `F033` | 版本与目标设备对照装配 (/models/compare-edge) | `PUT/POST /api/v1/tasks/{task_id}/plan + /api/v1/plans/{id}/preflight + ModelPlanner.plan(对照组扩展)` (op018/019 + PL02) | B3 | EVALUATOR装配基准与候选版本(原模型/微调/量化/端侧)；校验血缘与训练/校准数据独立性；微调必同时配置目标收益集与既有能力回归集；量化与硬件/运行时同时变化自动标PARTIAL(部分可比)；无合格基准仅允许单版本效果评估禁生成微调提升结论 | 409 DEVICE_WINDOW_UNAVAILABLE(目标设备窗口缺失阻断)；422 DATA_LEAKAGE_OVERLAP；422 BASELINE_REQUIRED_FOR_GAIN_CLAIM | `P03-AC17, P03-AC18, P03-AC19` |
| `P03-ACT-16` | `F033` | 目标设备实机性能采集 (EX09) | `INTERNAL/POST DeviceMeasurementCollector.collect + /internal/v1/uploads + /internal/v1/evidence/commit（待同步端侧回执字段扩展）` (EX09 + op053/054) | B3(G2预验/B3验收) | DEVICE_OPS提供获批可占用窗口与初态核验，签名Worker经受控连接器在目标实机运行真实产物；固定设备/运行时/前后处理/预热与采样窗口，强制采集冷/热时延、吞吐、内存及适用功耗与丢帧并落不可变原始测量证据 | 409 STALE_FENCING_EPOCH；503 DEVICE_MEASUREMENT_INTERRUPTED(采集失败标UNVERIFIED并触发设备隔离) | `P03-AC19, P03-AC20` |
| `P03-ACT-17` | `F033` | 设备测量中断隔离与复发告警结案 (/models/compare-edge & /operations) | `POST /internal/v1/resources/{id}/release 与 /api/v1/ops/alerts/{id}/resolve` (op064/op144) | B3 | 测量中断或复原失败由dispatch立即执行T6隔离(QUARANTINED)并生成唯一isolation_id，同时向P15-2发射RESOURCE_RESET_FAILED告警；DEVICE_OPS/运维结案高危隔离单时强制双侧(告警与独立复位证据)isolation_id均非空且严格相等，绝不写宽松回退，且共用validateExpectedVersion() | 422 ISOLATION_BATCH_MISMATCH(缺isolation_id或双侧批次不相等)；422 INVALID_EXPECTED_VERSION；409 VERSION_CONFLICT；403 ROLE_FORBIDDEN | `P03-AC20, P03-AC23` |
| `P03-ACT-18` | `F030/F033` | 结果快照移交P09对比与P08报告 (/models/runs/{id}#handoff) | `POST/GET /api/v1/evidence/projections 与只读result_snapshot移交P09/P08` (op055) | B3 | EVALUATOR/BUSINESS_OWNER在授权结果范围只读审阅并移交；必须保留全部原始分母、排除依据、未完成/UNKNOWN项、量化质量硬失败与部分可比归因限制；下载原始输入另验独立数据权限 | 403 RAW_INPUT_DOWNLOAD_DENIED(无原始输入下载权)；409 SNAPSHOT_SCORING_INCOMPLETE(评分未完禁生成终态通过结论) | `P03-AC16, P03-AC18, P03-AC21` |

---

## 附录 B｜可追溯验收矩阵（24 条 · 单一 CSV 真源自动同步）

| 验收 ID | 需求 ID | 优先级 | 批次 | 来源与章节 | 关联动作 | 预期通过条件与禁止副作用 | 执行状态 |
|---|---|---|---|---|---|---|---|
| `P03-AC01` | `F029` | `P0` | B0/B3 | F029-AC1/V1.4-R1 §6.3 (图1/图3/§3.1) | `P03-ACT-01, P03-ACT-02, P03-ACT-04` | 界面分别展示连通、Schema、任务能力三项独立通过状态，支持下钻原始输出且不混为单一连通标签；写入validation_run与不可变输出证据；禁止未校验任务能力即放行方案预检，禁止将封存参考发往模型 | 原型已自检·后端待实测 |
| `P03-AC02` | `F029` | `P0` | B3 | F029-AC2/AIEV-194/AIEV-208 (图2/图3/§4.1) | `P03-ACT-02, P03-ACT-03` | 草稿保存成功并列明待补构建证明；正式冻结硬阻断返422 BUILD_DIGEST_REQUIRED；分级准入标识与缺项清单清晰可见；草稿落库不污染已发布版本；禁止仅凭服务URL判定可复现，禁止缺摘要版本进入冻结态 | 原型已自检·后端待实测 |
| `P03-AC03` | `F029` | `P0` | B3 | F029-AC3/TC-P03-03/05 (图3/§4.1) | `P03-ACT-03, P03-ACT-04` | 接口立即拒绝调用返403 VENDOR_EGRESS_DENIED并保留拒调原因，建连前外连数为0；仅记录拒绝审计；禁止因模型声明支持而放行，禁止自动降级至未授权备选端点 | 原型已自检·L1待复跑 |
| `P03-AC04` | `F029/F030` | `P0` | B3 | TC-P03-01/V1.4-R1 (图3/图4/§4.1) | `P03-ACT-03, P03-ACT-04, P03-ACT-10` | 未绑定覆盖参数100%拒收返422 UNBOUND_PARAMETER_OVERRIDE；有效参数变动100%更新param_fingerprint且冻结快照优先；仅合法冻结参数透传适配器；禁止静默忽略非法覆盖或放行未绑定参数 | 原型已自检·L0待复跑 |
| `P03-AC05` | `F029` | `P0` | B3 | AIEV-385/TC-P03-03 (图2/§4.1) | `P03-ACT-05, P03-ACT-10` | 停用成功变更为DISABLED；op019预检100%阻断返409 OBJECT_VERSION_DISABLED；历史报告只读完整可见；恢复后预检恢复放行；更新availability_status并写审计；禁止删除或篡改历史运行与快照 | 原型已自检·L1待复跑 |
| `P03-AC06` | `F031` | `P0` | B3 | F031/标准规范§5 (图1/图3/§4.2) | `P03-ACT-06, P03-ACT-07` | 下拉框零草稿与latest混入；空态提供新标签跳P01并可点刷新同步；suite_spec与metric_bindings按精确版本绑定；仅保存P03套件引用；禁止在P03内复制P01资产写表单，禁止多评分实现重复计多个指标 | 原型已自检·后端待实测 |
| `P03-AC07` | `F031` | `P0` | B3 | F031-AC1/AC2/TC-P03-04 (图3/§4.2) | `P03-ACT-06, P03-ACT-07` | 知识夹具应过者PASS、应错者FAIL、缺记录者保UNKNOWN并生成资格证据；事件套件缺暴露量返422 EXPOSURE_DENOMINATOR_REQUIRED阻断冻结且零虚构数值；写入fixture_validation证据；禁止分母为零填0，禁止删去无事件区间伪降误报率 | 原型已自检·后端待实测 |
| `P03-AC08` | `F031` | `P0` | B3 | F031-AC3/P01双人治理 (图3/§4.2) | `P03-ACT-07, P03-ACT-08` | 同账号自签返403 SELF_APPROVAL_FORBIDDEN；VIEWER发布返403 SUITE_PUBLISH_DENIED；异账号双人确认后生成不可变PUBLISHED版本；写入不可变套件版本与双签审计；禁止原地改写已发布版本，禁止发布自动授予跨域数据权限 | 原型已自检·后端待实测 |
| `P03-AC09` | `F031/F032` | `P0` | B3/后续 | F031-AC3/F032-AC2/TC-P03-03 (图3/§4.2) | `P03-ACT-08, P03-ACT-09` | 未验证项恒显「待建设 / 未验证」徽标且不可正式选用；强行发布返422 QUALIFICATION_EVIDENCE_REQUIRED并列出资格缺口；仅保留草稿与缺口清单；禁止把候选框架名或56项候选目录当成已支持承诺 | 原型已自检·后端待实测 |
| `P03-AC10` | `F032` | `P1` | 后续(P1扩展) | F032-AC1/AC3 (§4.2/§6.1) | `P03-ACT-09` | 代码套件保留实际执行失败与资源限制证据(不以纯文本裁判代执行)；未授权安全范围返403 SECURITY_SCOPE_UNAUTHORIZED；首批安全反例保持B3交付不标等待P1；仅写授权草稿与拒绝审计；禁止通用发布权限自动授予攻击范围 | 原型展示口径·实机延P1 |
| `P03-AC11` | `F030` | `P0` | B3 | F030/V1.4-R1 §6.3 (图4/§4.3) | `P03-ACT-10, P03-ACT-11` | 重叠数据预检阻断返422 DATA_LEAKAGE_OVERLAP；独立数据集按independent_group冻结统计单位并准确展示计划trial数；冻结清单写入eval_plan与trial清单；禁止将重叠数据包装为独立留出依据，禁止使用人数自动填并发 | 原型已自检·后端待实测 |
| `P03-AC12` | `F030` | `P0` | B3 | F030/护栏#3 (图4/§4.3) | `P03-ACT-10, P03-ACT-11` | RUN-A仅渲染显式匹配run_id=RUN-A的关联摘要，RUN-B告警与关系不明告警零展示(串单数=0)；只读过滤展示；禁止基于模块名或时间窗宽松回退拼凑跨任务摘要 | 原型已自检·后端待实测 |
| `P03-AC13` | `F029/F030` | `P0` | B3 | F029/F030/TC-P03-05 (图4/图6/§4.4) | `P03-ACT-12, P03-ACT-13` | 合法载荷expected字段出现次数=0、明文凭据落盘=0；探测注入封存参考返403 SEALED_REFERENCE_FORBIDDEN；封存参考仅经op055交P06评分器；仅写脱敏请求摘要与RAW_ARTIFACT_BLOB；禁止任何路径向被测模型泄露封存参考 | 待后端联调实测 |
| `P03-AC14` | `F030` | `P0` | B3 | TC-P03-02/TC-P03-06 (图4/§4.3) | `P03-ACT-12, P03-ACT-13` | provider_debug残留=0；reasoning与text分离、ttft_ms准确展示；usage=0/缺失显式标UPSTREAM_USAGE_UNAVAILABLE(虚报¥0次数=0)；SSE断流记技术失败绝不伪判成功；规范化JSON与计量状态落库；禁止静默吞掉SSE断流或把缺用量记为0元 | 原型已自检·L0/L2待补测 |
| `P03-AC15` | `F030` | `P0` | B3 | F030-AC2/TC-P03-04 (图4/§4.3) | `P03-ACT-12, P03-ACT-13, P03-ACT-14` | 分片S2复用原trial新增attempt(attempt+1)，计划trial与独立样本数n保持绝对不变；对错答Q3发起恢复返409 QUALITY_ERROR_NOT_RECOVERABLE(错答触发重试数=0)；追加新attempt并保留原失败记录；禁止覆盖前次失败，禁止挑最优attempt扩大通过率 | 原型已自检·L1待补强 |
| `P03-AC16` | `F030` | `P0` | B3 | F030-AC1/AC3/TC-P03-04 (图4/§4.3) | `P03-ACT-13, P03-ACT-14, P03-ACT-18` | 执行与评分进度分列，评分未完成时总体保持待评分/未决(提前判PASS数=0)；漏样本与冲突样本100%显露明细(静默剔除数=0)；冲突送对账不任取一条；只读读取统一快照与对账表；禁止把未完成/UNKNOWN样本静默踢出分母 | 原型已自检·后端待实测 |
| `P03-AC17` | `F033` | `P0` | B3 | F033-AC1 (图5/§4.4) | `P03-ACT-15` | 有基准对照同时列出目标任务收益、既有能力退化项及逐例证据；无基准仅展示当前效果并阻断生成「微调提升」结论(422 BASELINE_REQUIRED_FOR_GAIN_CLAIM)；仅保存冻结对照方案；页面不提供训练或微调生产操作 | 原型已自检·后端待实测 |
| `P03-AC18` | `F033` | `P0` | B3 | F033-AC2/TC-P03-03 (图5/§4.4) | `P03-ACT-15, P03-ACT-18` | 量化提速绝不抵消质量强制FAIL(总体仍判FAIL)；量化兼换硬件自动标PARTIAL(部分可比)并单列归因限制，不将全部变化归因量化；移交P09只读快照带comparability_grade=PARTIAL与归因限制；禁止自动覆盖质量硬失败 | 原型已自检·后端待实测 |
| `P03-AC19` | `F033` | `P0` | B3/L3 | F033/TC-P03-03/07 (图5/§4.4) | `P03-ACT-02, P03-ACT-15, P03-ACT-16` | 形态标签严格独立只读显示；缺窗口返409 DEVICE_WINDOW_UNAVAILABLE阻断；实机采集完整记录必测性能项，缺采样标缺失绝不填0；原始性能指标写入不可变证据；禁止实机与云端模拟混算分母或排行 | 原型已自检·L3受环境阻塞 |
| `P03-AC20` | `F033` | `P0` | B3/L3 | F033-AC3/TC-P03-07/护栏#3 (图2/图5/§4.4) | `P03-ACT-16, P03-ACT-17` | 仿真补设备通过数=0；缺批次或异批次证据均返422 ISOLATION_BATCH_MISMATCH阻断并禁用绕过；仅双侧非空且严格相等的同批次证据允许结案为RESOLVED；隔离与告警结案状态分离；禁止写(!alert.isolation_id｜｜...)宽松回退，禁止结案自动解锁隔离设备 | 原型已自检·后端待实测 |
| `P03-AC21` | `F029/F030` | `P0` | B3 | 标准规范护栏#2 (§5.1) | `P03-ACT-01, P03-ACT-18` | 首帧clearTransientUi()清空全部Toast、关闭并置空弹窗DOM(title/body/foot为空)、重置筛选输入、隐藏无权写按钮与徽标，无权深链零数据收口至授权视图；纯前端瞬态清理；禁止残留旧角色Toast、弹窗残片、筛选词或跨项目数据 | 原型已实测通过 |
| `P03-AC22` | `F029/F030` | `P0` | B3 | 标准规范护栏#1/#4 (§5.1) | `P03-ACT-04, P03-ACT-14` | 202必显琥珀色中间态；查询FAILED仅结束查询，外部事实恒保UNKNOWN(绝无已通过/已释放文案)；跨角色查回执经canViewJob()返404零泄漏作业号与证据；已确证终态禁重复提交；不篡改外部事实态；禁止404响应回显他人operation_id或evidence_id | 原型已实测通过 |
| `P03-AC23` | `F029/F030/F033` | `P0` | B3 | 标准规范护栏#5 (§5.1) | `P03-ACT-05, P03-ACT-14, P03-ACT-17` | 空串/-99/非整数100%返唯一422 INVALID_EXPECTED_VERSION；过期版本100%返唯一409 VERSION_CONFLICT；不合法输入新建作业数=0、新建回执数=0；共用validateExpectedVersion()单点拦截；禁止混写422/409双码，禁止非法输入产生幽灵作业 | 原型已实测通过 |
| `P03-AC24` | `F030` | `P0` | B3 | 标准规范护栏#6 (§5.1) | `P03-ACT-11` | 清晰区分正常轮询/503故障暂停/真正终态停轮询三态；503下手动刷新报错且lastSyncAt保持原值不动；进入真正终态后轮询定时器自动清除停止；仅变更本地轮询态；禁止503伪报终态，禁止503刷新伪造推进同步时间 | 原型已实测通过 |
