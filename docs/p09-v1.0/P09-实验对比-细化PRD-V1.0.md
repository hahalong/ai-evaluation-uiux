# P09 实验对比｜细化 PRD（V1.0 · AIEV-11）

## 1. 模块定位与核心设计概览

### 1.1 本模块主要解决什么问题

在 AI 评测平台中，研发与评测团队每天都在迭代模型权重、提示词、检索策略、工具链或端侧量化产物。没有严谨的实验对比机制时，版本选型与发布决策往往陷入四类典型失真，P09 实验对比模块专门解决这些问题：

1. **变量混杂导致无法归因**：评测人员在切换新模型的同时，无意间换了评测集版本、裁判模型或推理硬件，结果分数上升却无法判断提升究竟来自被测模型还是评判口径放宽，甚至错误地把不可比结果直接晋升为新基线。
2. **同例失配与样本量虚高**：仅看汇总百分比会掩盖「新版本修好了 10 道简单题、却把 10 道高危必过题改坏」的结构性退化；而把重复配对键任取首条、把重叠业务切片直接相加，或把同一行程与同一文档的关联帧各自计为独立样本，会人为放大有效样本量与通过率。
3. **相对提升掩盖绝对不合格与基线历史漂移**：候选版本虽然比旧版本高出几个百分点，但仍存在强制质量红线 `FAIL`、关键项 `UNKNOWN` 或未锁定的人工复核；更危险的是，批准基线版本与切换未来默认基线若混为一步，或切换默认时追溯改写了历史实验引用，会导致整条审计与复盘链路失效。
4. **托管黑盒静默漂移与多容器版本不透明**：针对外部托管黑盒对象，跨时间窗对比时底层模型可能已被供应商静默升级；针对自托管多容器对象，仅看单一构建标签无法看出具体哪个推理容器镜像发生了增删改。

### 1.2 在整个系统中的位置与跨模块关系

P09 实验对比位于评测平台 **结果消费与质量运营层**，承接上游 P08 不可变结果快照与 P01/P02 冻结清单资产，向下游 P10 问题诊断输出退化与未知样本，并通过 P01 公开 Port 将合格候选纳入版本化基线治理。P09 严禁原地改写任何历史运行、评分事实、结果快照或预算账本。

- **只读消费上游快照与清单** （P08 / P02 / P01 / P03）：通过 `op033` 读取 P08 不可变 `result_snapshot` 与七区汇总，通过 `op068` 与 `op069` 读取 P01 精确资产版本，读取 P02 冻结清单中的 `hosting_tier`（托管分层）、`proof_mode`（制品证明形态）与多容器 `RepoDigests`；当项目尚无可用固定快照时，前端不复制上游运行写表单，仅提供空态引导、新标签跳转上游结果页与手动刷新按钮。
- **只读叠加成本投影** （P14）：在多模型与多版本选型对比模板中，只读投影 P14 `dispatch.usage_entry` 折算的每千次调用费用 `cost_per_1k_calls`（受 `BUDGET_READ` 权限独立裁剪，缺失用量显式标 `UPSTREAM_USAGE_UNAVAILABLE`），P09 绝不写入预算预留或修改账单。
- **受控交接下游诊断与基线发布** （P10 / P01）：退化与未知样本经 `op037` 携带固定 `snapshot_id`、`comparison_id` 与证据引用转入 P10 问题诊断；合格候选经 `op095` 联动 P01 `RG01` Port 仅创建待审基线候选，严格沿用 P01 发布门禁与职责分离审批，严禁跨模块直写 `registry` 物理表。
- **共享身份、隔离与不可篡改审计** （P13 / P15）：复用 P13 `op001` OIDC 会话与项目角色围栏，所有对比表与基线审批表强制启用 PostgreSQL `FORCE RLS`；基线晋升、审批与未来默认切换的写操作与 P15 只追加审计强绑在同一本地事务内，审计失败整事务原子回滚。

```mermaid
flowchart TB
  subgraph UP["上游只读真源（不原地改写）"]
    P01["P01 资产管理\n精确版本 op068/069 · RG01 候选 Port"]
    P02["P02 评测编排\n冻结清单 manifest · hosting_tier · RepoDigests"]
    P08["P08 结果与报告\n不可变 result_snapshot op033"]
    P14["P14 预算与用量\n只读投影 cost_per_1k_calls"]
  end

  subgraph P09["P09 实验对比核心（aggregation.comparison · 唯一写归属）"]
    F59["F059 条件固定与可比性引擎\nop036 · 选型对比模板 · 黑盒跨窗与多容器差异"]
    F60["F060 同例配对与切片聚合\nop120 · 冲突键阻断 · 独立单位去重 · 零覆盖 Fail-Closed"]
    F61["F061 基线晋升审批与默认切换\nop095 · 独立审批 Δ4 · 未来默认切换 Δ5"]
    F62["F062/F063 统计守卫与分期围栏\nB1 必要统计 · P1 高级推断降级 · P2 批量禁用 503"]
  end

  subgraph DOWN["下游协作与治理底座"]
    P10["P10 问题诊断\nop037 退化与未知样本交接"]
    P13["P13 身份与权限\nop001 会话 · 多源撤权围栏 · FORCE RLS"]
    P15["P15 审计与稳定\n只追加审计（失败原子回滚）"]
  end

  P08 -->|只读固定 snapshot_id| F59
  P02 -->|只读冻结清单与容器摘要| F59
  P01 -->|只读版本核验| F59
  P14 -->|只读费用投影| F59
  F59 --> F60
  F60 -->|退化/未知样本转诊 op037| P10
  F60 --> F61
  F61 -->|创建候选 RG01 Port| P01
  P13 -->|全程鉴权与多源可见性核验| P09
  F61 -->|同事务只追加审计| P15
```

> 图 1｜P09 系统位置、角色职责与跨模块装配图（离线 HTML PRD 内嵌同名高清矢量 SVG，支持点击与键盘放大查看）。

### 1.3 核心设计简要介绍

1. **先定变量与规则，再算可比与配对** （Fail-Closed 优先）：发起正式实验对比前必须声明唯一预期变化变量与受控条件集合。声明的变化变量本身永远不会被判定为不可比；一旦系统检测到未声明的受控条件同时变化（例如模型与评分器一起改），立即判定为多变量不可归因，给出逐项差异原因清单并强制禁用直接晋升基线。
2. **托管黑盒跨窗告警与多容器制品清单透明对比**：对 `MANAGED_BLACKBOX` 对象执行跨时间窗对比时，系统在顶部与摘要区强制展示不可关闭警示横幅，提醒底层可能存在供应商静默变更，不可直接等同可复现回归；对 `SELF_HOSTED` 采用多容器制品清单锁版的对象，显式标注未源码重建证明形态，并支持折叠核验整体 `manifest_sha256` 与逐容器 `RepoDigests` 的新增、移除与变更明细。
3. **同例配对全状态保真与独立单位去重**：配对键模板严格排除对象版本、`run_id` 与 `attempt_id`，确保跨版本精准对齐同一样本。面对重复配对键直接阻断该键有效配对并列出全部冲突成员，绝不任取第一条；缺失一侧标为 `UNPAIRED`；原始失败来源、`UNKNOWN` 与零值百分之百保留。重叠业务切片与同一行程或同一文档的相关帧绝不重复累加有效独立样本量 `n`；零共同覆盖时差异估计严格为 `null`，绝不误报 `100%`。
4. **绝对门槛高于相对改善，批准基线与切换未来默认严格分步**：任何存在强制红线 `FAIL`、关键项 `UNKNOWN`、未锁定人工复核、适用范围越界、多变量不可归因或零共同覆盖的快照，即使相对旧基线得分更高也一律硬阻断晋升。审批环节严格执行职责分离，禁止申请人自批且禁止平台管理员借权限包配置权隐式代批，审计落库失败整事务原子回滚。审批通过仅发布新基线版本；是否切换未来默认基线须独立确认生效时间 `effective_from`，且永远不改写历史实验与历史报告的旧基线绑定。
5. **前后端一致的异步防呆与多源权限围栏**：任一来源快照在查询或回执阶段被撤销访问权限时立即拦截并零泄露指标明细；所有异步作业遵循 `202 ACK` 琥珀中间态、查询失败外部事实保留 `UNKNOWN` 绝不误放行、轮询区分正常与 `503` 故障暂停与真正终态、角色切换首帧彻底清空瞬态 UI 与全部写弹窗共用统一版本校验函数。

### 1.4 术语、代号与统计符号速查表

为避免评审、研发与业务团队对同一代号产生歧义，下表用白话逐条定义本模块涉及的核心对象、枚举值与统计口径（共 32 条）：

| 编号 | 术语 / 代号 | 白话解释与在本模块中的精确语义 |
|---|---|---|
| 1 | `snapshot_id` | P08 生成的不可变评测结果快照唯一编号；P09 一切对比只绑定固定快照，绝不随上游新运行自动漂移。 |
| 2 | `manifest_id` | P02 启动运行时生成的冻结清单编号，记录对象精确版本、数据集、评分器、环境与规则指纹，是可比性检查的底层真值。 |
| 3 | `comparison_id` | P09 创建的一次实验对比记录唯一编号；所有同例配对、切片汇总与冲突核清均严格绑定该编号，禁止跨对比串单。 |
| 4 | `COMPARABLE` | 完全可比：除用户显式声明的变化变量外，其余全部受控条件完全一致且存在有效共同覆盖，可输出同口径配对差异并进入基线候选门禁。 |
| 5 | `PARTIAL` | 部分可比：核心受控条件一致，但存在局部样本未对齐或特定受限条件（例如量化模型同时更换推理硬件），仅对明确界定的共同有效子集计算描述性配对差异，并标注限制说明。 |
| 6 | `INCOMPARABLE` | 不可比：存在未声明的多变量混杂、评分器或数据集版本不一致或零共同覆盖；界面仅并列展示两侧原始结果与差异原因，禁止混算单一排行、禁止直接晋升基线。 |
| 7 | `declared_variable` | 实验前显式声明的唯一预期变化因素（如 `object_version` 或 `prompt_version`）；该变量本身在两快照间的不同是实验目的所在，永远不会触发不可比判定。 |
| 8 | `controlled_variables` | 除声明变化变量外要求保持冻结一致的条件集合（数据集版本、用例版本、评分器版本、执行环境、推理参数、切片字典版本等）。 |
| 9 | `difference_reasons` | 可比性引擎输出的结构化差异原因数组，逐项指出哪个受控条件发生变化、两侧精确版本是什么以及受影响的指标范围。 |
| 10 | `analysis_policy` | 实验前冻结的分析规则版本，包含配对键模板、切片字典版本、独立单位定义、重复纳入规则、缺配对处理、指标聚合及可选统计方法。 |
| 11 | `trial` | 按实验计划主动安排的独立重复轮次（例如计划重复跑 3 次以观察稳定性）；全部合格 `trial` 必须按冻结规则纳入，严禁事后只挑得分最高的一次。 |
| 12 | `attempt` | 单次 `trial` 内部因网络超时或容器重启等技术故障产生的重试尝试；技术 `attempt` 按冻结规则唯一选取有效结果，绝不计入独立样本量或计划重复数。 |
| 13 | `pair_key_schema` | 定义两条跨版本样本如何认定为同一道题的冻结键模板（例如 `dataset_version + sample_id + input_variant + trial_index`）；严禁把对象版本、`run_id` 或 `attempt_id` 放进配对键。 |
| 14 | `UNPAIRED` | 未配对状态：某个配对键只在对照侧或只在候选侧出现，缺少另一侧有效结果；系统必须保留缺失哪一侧及执行或评分失败原因，绝不静默删掉。 |
| 15 | `PAIR_KEY_CONFLICT` | 配对键冲突状态：同一侧快照内出现两条及以上共享相同 `pair_key` 的记录；系统强制阻断该键进入有效配对，并展示全部冲突成员与来源，绝不任取第一条。 |
| 16 | `independent_unit` | 统计意义上相互独立的最小抽样单位（如单次行程 `trip_id`、单份文档 `doc_id` 或单通对话 `session_id`），用于防止高度相关的多帧或多分片被误算为独立样本。 |
| 17 | `effective_independent_n` | 按 `independent_unit` 去重后的有效独立样本量 `n`；即使样本同时命中多个重叠业务切片或包含同一行程的多帧，也绝不重复累加 `n`。 |
| 18 | `slice_dictionary_version` | 业务切片标签字典的固定版本号；字典升级后须重新执行可比性检查，禁止静默重算历史对比。 |
| 19 | `slice_definition_hash` | 某条业务切片过滤条件的规范化哈希指纹，用来证明不同对比或不同批次使用的切片口径完全一致。 |
| 20 | `missing_pair_policy` | 缺失配对处理策略（如 `KEEP_DISCLOSED_EXCLUDE_FROM_DELTA` 显式披露且不计入配对差值分子），须在实验分析前冻结声明。 |
| 21 | `zero_common_coverage` | 零共同覆盖：两份快照的有效配对交集数为 `0`；系统按 Fail-Closed 原则将差异估计值严格输出为 `null`，绝不显示 `100%`，并禁用基线晋升。 |
| 22 | `baseline_spec` | 版本化的对比基线规格资产（经 P01 资产治理维护），固化基线对应的结果快照、对象版本、指标门槛与获准适用范围。 |
| 23 | `comparison_scope` | 对比基线获准使用的精确边界声明（涵盖适用项目、数据集、环境、评分器与门禁范围）；越出该范围的对比不得自动套用或跨项目推定适用。 |
| 24 | `effective_from` | 未来默认基线切换的计划生效 UTC 时间戳；仅影响该时点之后新建的评测任务与实验，永远不会追溯修改历史实验或历史报告。 |
| 25 | `MANAGED_BLACKBOX` | SaaS 或第三方托管黑盒评测对象分层（无法校验底层源码构建指纹）；跨时间窗对比时强制触发供应商静默变更警示横幅。 |
| 26 | `SELF_HOSTED` | 自研可控部署评测对象分层（系统默认分层），要求完整构建证明或合规的多容器制品清单摘要锁版。 |
| 27 | `ARTIFACT_BUNDLE_MANIFEST` | `SELF_HOSTED` 下的多容器制品清单摘要子模式（对接 AIEV-208），通过锁定多容器镜像摘要集合而非单一源码重建包完成版本固化。 |
| 28 | `manifest_sha256` | 多容器制品清单锁文件（如 `compose-digests.lock.json`）的整体 SHA-256 哈希，用于一眼判定多容器组合是否完全一致。 |
| 29 | `RepoDigests` | 每个容器镜像的不可变内容寻址摘要（`image@sha256:...`）；P09 展开逐容器对比并高亮新增、移除与变更的容器镜像。 |
| 30 | `cost_per_1k_calls` | 每千次模型或接口调用的折算成本，由 P09 只读消费 P14 `dispatch.usage_entry` 投影计算；缺上游用量时为 `null` 并标 `UPSTREAM_USAGE_UNAVAILABLE`。 |
| 31 | `expected_version` | 乐观并发控制版本号（正整数），页面所有写弹窗统一经 `validateExpectedVersion` 校验：空值、负数或非整数返唯一 `422`，过期版本返唯一 `409`。 |
| 32 | `batch_id` 与 `FORCE RLS` | `batch_id` 为冲突核清中用于双侧强绑定的批次标识（冲突记录与核清证据均非空且严格相等，缺或异返 `422`）；`FORCE RLS` 为 PostgreSQL 强制行级安全策略，从数据库层阻断跨项目串读。 |

---

## 2. 角色权限矩阵、公共契约清单与纯 JSON 协议示例

### 2.1 系统角色权限矩阵

P09 严格复用平台既有角色体系，不新增冗余独立角色，并贯彻 **职责分离** 与 **最小权限** 原则：

| 系统角色 | 权限边界说明 | 发起对比与查看明细 | 冲突核清与转 P10 诊断 | 提交基线晋升申请 | 独立审批基线候选 | 切换未来默认基线 | 查看费用投影列 | 查看他人异步作业回执 |
|---|---|---|---|---|---|---|---|---|
| **EVALUATOR** （评测负责人） | 本项目实验设计与分析执行主体 | 允许（须具全部源快照读权） | 允许（需具 P10 创建权方可转诊） | 允许（受绝对门槛与可比硬门禁约束） | **禁止自批** （本人提交候选返 `403`） | 禁止（返 `403`） | 视 `BUDGET_READ` 授权 | 仅本人发起作业（他人返 `404`） |
| **QUALITY_REVIEWER** （质量审核人） | 本项目质量门槛与基线准入独立审核主体 | 允许（本项目授权范围） | 允许核清冲突 / 视权转诊 | 禁止（非实验发起人） | **允许** （核验覆盖、退化与绝对门槛，严禁自批） | 仅在权限包显式授予默认切换权时允许 | 视 `BUDGET_READ` 授权 | 仅本人发起作业（他人返 `404`） |
| **BUSINESS_OWNER** （业务负责人） | 业务目标确认、适用范围确认与默认切换决策主体 | 允许（本项目授权范围） | 仅只读查看 | 禁止 | **允许** （业务范围与影响确认） | **允许** （需独立确认 `effective_from`） | 视 `BUDGET_READ` 授权 | 仅本人发起作业（他人返 `404`） |
| **SECURITY_ADMIN** （平台管理员） | 权限包、合规审计与作业排障兜底主体 | 允许（仅受控元数据与审计视图） | 禁止业务核清与转诊 | 禁止 | **严禁隐式代批** （返 `403`，不因配置权限包获得审批权） | 禁止（返 `403`） | 视 `BUDGET_READ` 授权 | 允许查本项目全部作业回执（同源 `canViewJob`） |
| **VIEWER** （只读访客） | 仅获准查看已公开或授权对比结果的主体 | 允许（仅已授权快照；缺源权即拦截） | 禁止（前端隐藏写入口，后端 `403`） | 禁止（返 `403`） | 禁止（返 `403`） | 禁止（返 `403`） | 禁止（默认隐藏费用列） | 禁止（直查返 `404` 零泄漏） |

> 权限红线说明：① 多来源对比中只要任意一侧快照的读取权限被撤销，对该对比的读取、复算或同键回执重放必须立即拦截（`403` 或 `404`），绝不返回无权侧的指标值；② 仅具对比结果查看权并不自动授予评测记录原文或封存金标读取权，也不自动授予修改配对规则的权限。

### 2.2 已生效现行公共合同 vs 待同步公共合同增量清单

为确保架构师与研发清晰区分可直接调用的现行接口与本轮需评审同步的 OpenAPI 增量，下表严格分离两类契约，并为每条规则锁定 **单一唯一错误码** （严禁混写 `422/409` 双码）：

#### A. 已生效现行公共合同（直接复用，零破坏性变更）

| 合同编号 | 协议与路径 | 归属模块 / Port | 在 P09 中的职责与唯一错误码契约 |
|---|---|---|---|
| `op001` | `GET /api/v1/session` | P13 / `AP001` | 获取当前 OIDC 身份、项目与真实权限集；未认证 `401`，项目无权 `403`。 |
| `op033` | `GET /api/v1/results/{snapshot_id}` | P08 / `AP033` | 只读加载固定不可变结果快照、七区汇总、强制门禁结论与托管/证明元信息；不可见统一 `404`。 |
| `op068` / `op069` | `GET /api/v1/assets/{id}` 与 `/asset-versions/{id}` | P01 / `AP068/069` | 只读查验基线、环境、数据集与制品清单精确版本，不读取封存参考正文；不可见 `404`。 |
| `op036` | `POST /api/v1/comparisons` | P09 / `AP036` | 创建实验对比并执行可比性核验；同键异体冲突 `409`，参数或规则缺失 `422`，任一源无权 `403`。 |
| `op120` | `GET /api/v1/comparisons` | P09 / `AP120` | 查询对比汇总与分页配对明细（`view=summary/pairs/samples`）；`pairs/samples` 缺精确 `id` 返 `422`，不可见 `404`。 |
| `op095` | `POST /api/v1/baselines/promote` | P09 / `AP095` + `RG01` | 校验绝对门禁与可比性后经 `RG01` 创建唯一待审基线候选；重复待审或版本过期 `409`，绝对 `FAIL`/`UNKNOWN`/多变量/零覆盖/非法 `expected_version` 返 `422`，范围越权 `403`。 |
| `op037` | `POST /api/v1/diagnoses` | P10 / `AP037` | 将退化或未知样本携带固定 `snapshot_id`、`comparison_id` 与证据引用交接至 P10 问题诊断；无 P10 写权 `403`。 |

#### B. 待同步公共合同增量清单（需架构师评审后同步 OpenAPI）

| 增量编号 | 建议方法与路径 | 变更原因与业务必要性 | 唯一错误码契约 |
|---|---|---|---|
| **合同增量 Δ1** | 扩展 `op036` / `op120` 响应投影字段 `hosting_disclosures` 与 `artifact_bundle_diff` | 落实 AIEV-194（`MANAGED_BLACKBOX` 跨时间窗静默变更强制警示）与 AIEV-208（`SELF_HOSTED` 多容器 `ARTIFACT_BUNDLE_MANIFEST` 逐容器 `RepoDigests` 差异高亮）。 | `403`（源撤权）、`404`（对比不可见）、`422`（缺精确 `id`） |
| **合同增量 Δ2** | 扩展 `op120?view=samples` 响应字段 `slice_definition_hash`、`independent_unit`、`effective_independent_n` 与 `zero_common_coverage` | 落实 `F060-AC3` 与 `TC-P09-01/02`：从后端投影层固化重叠切片与相关帧去重独立样本量 `n`，零共同覆盖显式标记 `delta=null`，杜绝前端自行累加失真。 | `404`（不可见）、`422`（缺精确 `id` 或切片字典未冻结） |
| **合同增量 Δ3** | 新增 `POST /api/v1/comparisons/{id}/pair-conflicts/{conflict_id}/resolve` | 落实 `F060` 重复配对键显式核清与防呆守则 #3/#5：要求冲突记录与核清证据双侧 `batch_id` 均非空且严格相等，并触发异步 `202` 修订复算，绝不静默丢弃冲突。 | `403`（无核清权）、`404`（跨对比或不存在）、`409`（版本过期或已终态）、`422`（`expected_version` 非法或双侧 `batch_id` 缺失/失配） |
| **合同增量 Δ4** | 新增 `POST /api/v1/baselines/candidates/{id}/decisions` | 落实 `F061` 独立审核与 `TC-P09-03`：将「提交基线候选（`op095`）」与「独立审核人批准/退回候选」彻底解耦，强制校验非自批、非管理员隐式代批、撤权即时失效与审计失败整事务回滚。 | `403`（自批/管理员代批/撤权重放）、`404`（候选不可见）、`409`（已终态或版本过期）、`422`（退回缺理由或 `expected_version` 非法）、`503`（审计写失败已回滚） |
| **合同增量 Δ5** | 新增 `POST /api/v1/baselines/{id}/default-switch` | 落实 `F061-AC3`：将「批准发布基线版本」与「切换未来默认基线（`effective_from`）」分离为独立决策动作，确保历史实验与历史报告引用永不漂移。 | `403`（无默认切换权）、`404`（基线不可见）、`409`（并发默认冲突或版本过期）、`422`（`effective_from` 非未来时间或 `expected_version` 非法） |
| **合同增量 Δ6** | 新增 `GET /api/v1/comparisons/{id}/jobs/{job_id}` | 落实防呆守则 #1/#4/#6：为冲突复算、大快照配对与基线核验提供统一的异步作业查询与回执接口，复用统一 `canViewJob` 鉴权并区分 `503` 故障暂停与真正终态。 | `404`（非本人且无管理员权或跨项目，零泄漏）、`503`（依赖暂不可用，非终态） |
| **预留围栏 F063** | 预留 `POST /api/v1/experiment-batches`（V1 维持 `DISABLED`） | 对齐批次 2 测试总表 §6.2：明确 P2 规模化批量实验在 V1 未开放，合法认证请求直达派发层精确返回不可用错码且零写入。 | `401`（未认证）、`503 CAPABILITY_UNAVAILABLE`（V1 禁用，禁以 `422` 替代） |

### 2.3 关键接口纯 JSON 请求与响应示例

#### 示例 1：`op036` 创建实验对比并输出可比性、黑盒提示与多容器 `RepoDigests` 差异

```json
{
  "purpose": "REGRESSION",
  "title": "座舱语音模型 v2.4 相对 v2.3 回归对比",
  "snapshot_ids": ["snap-car-v23-001", "snap-car-v24-002"],
  "declared_variable": "object_version",
  "controlled_variables": {
    "dataset_version": "ds-car-voice@v3.1",
    "scorer_version": "scorer-asr-rubric@v1.8",
    "environment_version": "env-orin-bench@v2.0",
    "slice_dictionary_version": "slice-dict-car@v1.2"
  },
  "analysis_policy": {
    "pair_key_schema": ["dataset_version", "sample_id", "input_variant", "trial_index"],
    "independent_unit": "trip_id",
    "missing_pair_policy": "KEEP_DISCLOSED_EXCLUDE_FROM_DELTA",
    "interval_method": "WILSON_PAIRED_B1",
    "test_method": null
  }
}
```

```json
{
  "comparison_id": "cmp-20270102-001",
  "row_version": 1,
  "comparability_status": "COMPARABLE",
  "difference_reasons": [],
  "warnings": [],
  "can_promote_baseline": true,
  "hosting_disclosures": {
    "cross_window_blackbox_warning": false,
    "proof_mode": "ARTIFACT_BUNDLE_MANIFEST",
    "proof_label": "SELF_HOSTED（多容器制品清单锁版 · 未源码重建）"
  },
  "artifact_bundle_diff": {
    "base_manifest_sha256": "sha256:9f82a1c4...e102",
    "candidate_manifest_sha256": "sha256:4b71d0e8...a930",
    "containers": [
      { "name": "asr-runtime", "change_type": "CHANGED", "base_digest": "asr@sha256:11aa...01", "candidate_digest": "asr@sha256:22bb...09" },
      { "name": "vad-filter", "change_type": "ADDED", "base_digest": null, "candidate_digest": "vad@sha256:77cc...42" },
      { "name": "legacy-postproc", "change_type": "REMOVED", "base_digest": "post@sha256:99dd...18", "candidate_digest": null }
    ]
  },
  "summary": {
    "planned_trials": 3,
    "common_paired_samples": 120,
    "effective_independent_n": 42,
    "unpaired_count": 3,
    "conflict_key_count": 1,
    "unknown_count": 2,
    "delta_pass_rate": 0.0417,
    "p_value": null,
    "cost_per_1k_calls": { "base_cny": 12.40, "candidate_cny": 11.85, "usage_status": "AVAILABLE" }
  }
}
```

#### 示例 2：`op095` 阻断含绝对 `FAIL` 快照晋升（唯一 `422`）与独立审批（Δ4）及未来默认切换（Δ5）

```json
{
  "error": {
    "code": "BASELINE_ABSOLUTE_GATE_FAILED",
    "http_status": 422,
    "message": "相对旧基线得分提升不能覆写绝对强制质量门禁 FAIL，候选快照 snap-car-v24-fail 已被阻断晋升。",
    "details": {
      "result_snapshot_id": "snap-car-v24-fail",
      "mandatory_fail_count": 2,
      "unknown_count": 1,
      "human_review_locked": false
    },
    "correlation_id": "corr-p09-984102"
  }
}
```

```json
{
  "candidate_id": "bl-cand-20270102-01",
  "decision": "APPROVE",
  "review_comment": "已核对 42 个独立行程单位、零强制 FAIL 与退化切片可接受范围，批准发布为正式对比基线版本。",
  "expected_version": 2
}
```

```json
{
  "baseline_version_id": "bl-ver-car-voice-v2.4",
  "comparison_scope": "PRJ-CAR / ds-car-voice@v3.1 / env-orin-bench@v2.0",
  "effective_from": "2027-01-03T00:00:00Z",
  "switch_reason": "经质量与业务联合确认，新基线自次日零点起作为后续回归默认对照，不影响已冻结历史实验。",
  "expected_version": 1
}
```

---

## 3. 核心状态机与端到端业务场景

### 3.1 P09 核心对象双状态机与唯一合法迁移矩阵

P09 管辖两类相互独立但可追溯关联的持久化状态对象：**实验对比对象** （Comparison） 与 **对比基线候选及默认切换对象** （Baseline Candidate & Default Schedule）。严禁将对比通过直接等同于基线批准，更严禁将基线批准等同于历史默认替换。

```mermaid
stateDiagram-v2
  state "实验对比生命周期 (Comparison)" as CMP {
    [*] --> DRAFT : C1 保存草稿
    DRAFT --> CHECKING : C2 提交可比性检查 op036
    CHECKING --> COMPARABLE : C3 仅声明变量变化且交集>0
    CHECKING --> PARTIAL : C4 受限条件一致且有共同子集
    CHECKING --> INCOMPARABLE : C5 多变量混杂/零交集/口径不符
    COMPARABLE --> RECOMPUTING : C6 冲突键核清触发异步复算 Δ3
    PARTIAL --> RECOMPUTING : C6 冲突键核清触发异步复算 Δ3
    RECOMPUTING --> COMPARABLE : C7 复算完成且证据齐备
    RECOMPUTING --> PARTIAL : C8 复算完成仍存受限差异
    COMPARABLE --> ARCHIVED : C9 归档只读
    PARTIAL --> ARCHIVED : C9 归档只读
    INCOMPARABLE --> ARCHIVED : C9 归档只读
  }

  state "基线晋升与默认切换生命周期 (Baseline)" as BL {
    [*] --> CANDIDATE_PENDING : B1 合格快照提交晋升 op095+RG01
    CANDIDATE_PENDING --> REJECTED : B2 独立审核退回 Δ4
    CANDIDATE_PENDING --> INVALIDATED : B3 范围变更或源撤权作废
    CANDIDATE_PENDING --> APPROVED_BASELINE : B4 独立审核通过并过 P01 门禁 Δ4
    APPROVED_BASELINE --> FUTURE_DEFAULT_ACTIVE : B5 独立审批切换未来默认 Δ5
    FUTURE_DEFAULT_ACTIVE --> SUPERSEDED_DEFAULT : B6 被新未来默认替代（历史绑定不变）
  }
```

> 图 2｜P09 核心对象双状态机（每条迁移边在下表均有精确角色、前置守卫、唯一错码与禁止副作用约束）。

| 迁移编号 | 源状态 → 目标状态 | 触发接口与角色 | 前置守卫条件 | 持久化写入与禁止副作用 |
|---|---|---|---|---|
| `C1` | `[*] → DRAFT` | 前端草稿保存 / `EVALUATOR` | 具备当前项目访问权 | 允许待补齐快照或规则；不生成正式对比结论或基线候选。 |
| `C2` | `DRAFT → CHECKING` | `op036` / `EVALUATOR` | 至少 2 份本项目已授权固定 `snapshot_id`、`declared_variable` 非空、分析策略合法 | 逐一复核双侧源快照可见性；任一源无权立即 `403` 阻断。 |
| `C3` | `CHECKING → COMPARABLE` | 对比引擎内部迁移 | 除声明变化变量外受控条件 100% 一致、共同覆盖 `>0`、复杂统计未违例 | 写不可变快照引用与配对摘要；允许进入 `op095` 门禁检查。 |
| `C4` | `CHECKING → PARTIAL` | 对比引擎内部迁移 | 存在局部样本未对齐或量化兼换硬件等明示受限条件，但有明确共同子集 | 仅对共同有效子集计算配对差；限制说明强制随结果持久化。 |
| `C5` | `CHECKING → INCOMPARABLE` | 对比引擎内部迁移 | 存在未声明多变量变更、评分器/数据集不一致或零共同覆盖（交集 `=0`） | 零覆盖时 `delta=null`（禁报 `100%`）；强制 `can_promote_baseline=false`，禁混算排行。 |
| `C6` | `COMPARABLE/PARTIAL → RECOMPUTING` | 合同增量 Δ3 / `EVALUATOR` 或 `QUALITY_REVIEWER` | 校验 `expected_version`（空/负/非整 `422`，过期 `409`）且双侧 `batch_id` 均非空严格相等（不符 `422`） | 返回 `202 ACK` 琥珀中间态并建异步作业；不直接标已核清。 |
| `C7/C8` | `RECOMPUTING → COMPARABLE/PARTIAL` | 异步复算 Worker 完成回调 | 仅当独立复算完成并落新修订行时迁移；查询失败保留 `UNKNOWN` 且原冲突保持阻断 | 生成新修订版本号，不原地覆写历史修订日志。 |
| `C9` | `三终态 → ARCHIVED` | 归档动作 / `EVALUATOR` 或 `BUSINESS_OWNER` | 对比已稳定终态 | 只读归档，不可重新打开写。 |
| `B1` | `[*] → CANDIDATE_PENDING` | `op095` + `RG01` / `EVALUATOR` | 快照 `PUBLISHED`、绝对强制 `FAIL=0`、`UNKNOWN` 不遮蔽、人工复核已锁、`COMPARABLE` 且交集 `>0`、无重复待审候选 | 同快照同范围待审严格去重（重复 `409`）；审计写失败整事务回滚候选与回执。 |
| `B2` | `CANDIDATE_PENDING → REJECTED` | 合同增量 Δ4 / 独立 `QUALITY_REVIEWER` 或 `BUSINESS_OWNER` | 严禁申请人自批与 `SECURITY_ADMIN` 代批（`403`）；必填退回原因（缺 `422`）与 `expected_version` | 保留原申请与退回意见供修订重提，不删除原基线。 |
| `B3` | `CANDIDATE_PENDING → INVALIDATED` | 系统资格复核钩子 | 审批前候选范围被修改、快照被撤销或依赖失效 | 原审批依据立即失效，阻断基于旧依据的批准重放（`409`）。 |
| `B4` | `CANDIDATE_PENDING → APPROVED_BASELINE` | 合同增量 Δ4 / 独立 `QUALITY_REVIEWER` 或 `BUSINESS_OWNER` | 实时复核当前权限未撤销（撤权 `403`）、非自批非管理员、过 P01 发布门禁、防通用基线伪造 | 发布不可变新 `baseline_version_id` 与 `comparison_scope`；**不自动切换未来默认**；审计失败全回滚。 |
| `B5` | `APPROVED_BASELINE → FUTURE_DEFAULT_ACTIVE` | 合同增量 Δ5 / 获准 `BUSINESS_OWNER` 或 `QUALITY_REVIEWER` | 基线已发布、`effective_from` 为合法未来 UTC 时点、`expected_version` 匹配（并发冲突 `409`） | 更新未来默认指针；**零修改任何历史实验与历史报告绑定** （`F061-AC3`）。 |
| `B6` | `FUTURE_DEFAULT_ACTIVE → SUPERSEDED_DEFAULT` | 后续新默认生效触发 | 新未来默认完成 `B5` 审批并到达生效时点 | 原默认基线转历史生效记录，持续可供追溯查询。 |

### 3.2 场景 S1～S2：F059 条件固定、可比性核验与黑盒/多容器差异（五泳道·上篇）

- **S1 单变量可比与多变量混杂阻断**：评测负责人从「质量运营 → 实验对比」进入，先勾选至少两份本项目已发布的固定结果快照，声明预期变化变量（例如 `object_version`）并固定受控条件与分析策略，提交 `op036`。系统在服务端校验全部源快照当前可读权限，逐项比对 `manifest` 指纹：仅声明变量变化且共同覆盖 `>0` 时返回 `COMPARABLE` 并保留全部计划 `trial`（技术 `attempt` 不计独立重复）；若检测到评分器或数据集同时变动，立即判定多变量不可归因、输出 `difference_reasons` 并硬禁用晋升基线。
- **S2 托管黑盒跨窗警示、多容器 `RepoDigests` 对比与选型模板**：当双侧快照为 `MANAGED_BLACKBOX` 且评测时间窗不同，系统强制置顶不可关闭横幅；当快照为 `SELF_HOSTED` 多容器制品清单锁版，页面显式披露证明形态并展开逐容器 `RepoDigests` 增删改差异；在多模型选型对比模板中，并行读取 P14 `dispatch.usage_entry` 投影展示每千次调用费用（按 `BUDGET_READ` 裁剪）。

```mermaid
sequenceDiagram
  autonumber
  participant U as 评测负责人 (EVALUATOR)
  participant FE as FE11 实验对比前端
  participant API as P09 对比 API (op036/op120)
  participant UP as P08/P02/P01/P14 只读服务
  participant DB as PG17 (results.* · FORCE RLS)

  U->>FE: 选固定快照、声明唯一变化变量与 analysis_policy
  FE->>API: POST /api/v1/comparisons (op036 + Idempotency-Key)
  API->>UP: 逐一核验源快照读权(op033)与资产版本(op068/069)
  alt 任一源快照无权或已撤权
    UP-->>API: 403 / 404 源权限拒绝
    API-->>FE: 拦截阻断（零泄露无权侧指标）
  else 双源均合法可见
    UP-->>API: 返回不可变 SnapshotView + manifest + RepoDigests + P14 usage
    API->>API: 比对受控变量（声明变量自身永不判不可比）
    API->>API: 识别多变量混杂 / MANAGED_BLACKBOX 跨窗 / 多容器摘要增删改
    API->>DB: 本地事务幂等写入 results.comparison（同键同体返原行）
    DB-->>API: 提交成功（comparison_id, row_version=1）
    API-->>FE: 201 返回可比状态、difference_reasons、黑盒横幅与容器差异
    FE-->>U: 渲染首屏条件矩阵、不可关闭警示或可折叠 RepoDigests 对比表
  end
```

> 图 3｜五泳道细粒度流程图（上篇）— F059 声明变量、读取固定快照、可比性检查（含黑盒时间窗与多容器 `RepoDigests` 对比）。

### 3.3 场景 S3：F060 同例配对、冲突键阻断、重叠切片去重与转 P10 诊断（五泳道·中篇）

可比性检查完成后，评测负责人切入「同例配对与业务切片」视图（`op120?view=pairs` 与 `view=samples`）：系统严格按冻结 `pair_key_schema`（不含对象版本/`run_id`/`attempt_id`）对齐双侧样本，将结果划分为改善、退化、持续通过、持续失败、`UNKNOWN`、`UNPAIRED` 与 `PAIR_KEY_CONFLICT` 七类状态，原失败来源与零值百分之百保留。对重复键直接阻断有效配对并列出全部冲突成员，若需核清冲突则弹出强校验弹窗（必须校验 `expected_version` 与双侧非空且相等的 `batch_id`，否则返 `422`）。切换重叠业务切片时展示 `slice_definition_hash`，汇总区按 `independent_unit`（如 `trip_id`）去重计算有效独立样本量 `effective_independent_n`，绝不重复累加总分母；若交集为 `0`，差异估计严格为 `null` 且绝不报 `100%`。对于确认退化或未知样本，授权用户可一键转入 P10 问题诊断（`op037`），保持原对比快照与纳入规则不可变。

```mermaid
sequenceDiagram
  autonumber
  participant U as 评测负责人 (EVALUATOR)
  participant FE as FE11 配对与切片页
  participant API as P09 配对与切片服务 (op120/Δ3)
  participant P10 as P10 问题诊断服务 (op037)
  participant DB as PG17 (comparison_pair / job)

  U->>FE: 进入同例配对与重叠切片视图
  FE->>API: GET /api/v1/comparisons?id=cmp&view=pairs/samples
  API->>DB: 按 comparison_id + FORCE RLS 查询配对行与切片哈希
  DB-->>API: 返回 7 类配对状态、冲突成员、trip_id 独立单位集合
  API->>API: 去重计算 effective_independent_n（重叠切片/相关帧不重加）
  API->>API: 交集=0 则 delta=null（禁报 100%）；复杂统计缺失则 p_value=null
  API-->>FE: 200 返回配对明细、冲突列表与独立单位统计
  FE-->>U: 并列展示输入/输出/评分/证据（无原文权裁剪原文）
  opt 存在重复 pair_key 冲突需核清
    U->>FE: 提交核清证据与 expected_version（强检双侧 batch_id）
    FE->>API: POST /comparisons/{id}/pair-conflicts/{cid}/resolve (Δ3)
    API-->>FE: 合法返 202 ACK（琥珀中间态 QUEUED）；缺/异 batch_id 返 422
  end
  opt 将退化或未知样本转入问题诊断
    U->>FE: 勾选退化样本点击「转入 P10 诊断」
    FE->>P10: POST /api/v1/diagnoses (op037 携固定 snapshot_id + comparison_id)
    P10-->>FE: 201 返回 diagnosis_id（不改变原对比纳入规则）
  end
```

> 图 4｜五泳道细粒度流程图（中篇）— F060 同例配对、冲突键阻断、重叠切片与独立单位去重、退化转 P10 诊断（`op037`）。

### 3.4 场景 S4：F061 基线晋升申请、独立审批、审计回滚与未来默认切换（五泳道·下篇）

当候选版本在可比条件下表现达标且拟沉淀为对比基线时，评测负责人填写 `comparison_scope` 与 `promotion_reason` 发起 `op095`。服务端首先执行绝对门禁硬检查（快照 `PUBLISHED`、零强制 `FAIL`、零 `UNKNOWN` 遮蔽、人工复核已锁、非多变量、交集 `>0`、待审候选去重），通过后经 P01 `RG01` Port 建待审候选并同事务写入 P15 只追加审计（审计失败整事务原子回滚）。随后由独立的质量审核人或业务负责人调用 Δ4 决策端点审批：系统严禁申请人自批与 `SECURITY_ADMIN` 隐式代批，并实时复核审核人权限包未被撤销。审批通过仅发布新的不可变基线版本；若需将其设为后续任务的默认对照基线，须由获准角色另行发起 Δ5 默认切换并指定未来 `effective_from`，历史已冻结实验的基线引用永远保持不变。

```mermaid
sequenceDiagram
  autonumber
  participant E as 评测负责人 (EVALUATOR)
  participant R as 独立审核人 / 业务负责人
  participant API as P09 基线服务 (op095/Δ4/Δ5)
  participant P01 as P01 资产与门禁 (RG01)
  participant DBA as PG17 + P15 只追加审计

  E->>API: POST /api/v1/baselines/promote (op095 + expected_version)
  API->>API: 硬检 PUBLISHED / 绝对 FAIL=0 / 复核已锁 / 非多变量 / 交集>0 / 去重
  alt 存在绝对 FAIL 或多变量或零覆盖
    API-->>E: 422 硬阻断（相对提升绝不覆写绝对 FAIL）
  else 门禁全部通过
    API->>P01: 调用 RG01 Port 创建待审基线候选（不直写 registry 表）
    API->>DBA: 本地事务写 baseline_candidate + P15 审计行
    alt 审计写入失败
      DBA-->>API: 事务原子回滚（候选与回执残留=0）
      API-->>E: 503 审计故障已回滚
    else 事务提交成功
      DBA-->>API: 提交成功
      API-->>E: 202 ACK（PENDING_APPROVAL）
    end
  end
  R->>API: POST /api/v1/baselines/candidates/{id}/decisions (Δ4)
  API->>API: 核职责分离（禁自批/禁管理员代批/禁撤权重放/防通用伪造）
  API->>DBA: 同事务发布 baseline_version_id + P15 审计（不自动切默认）
  DBA-->>R: 200 发布新基线版本
  opt 需切换未来默认基线（独立第二步）
    R->>API: POST /api/v1/baselines/{id}/default-switch (Δ5 + effective_from)
    API->>DBA: CAS 更新未来默认指针 + P15 审计（历史实验引用零修改）
    DBA-->>R: 200 生效计划已确认（冲突返 409 并列展示当前值）
  end
```

> 图 5｜五泳道细粒度流程图（下篇）— F061 基线晋升申请、独立审批、审计原子回滚与未来默认切换（历史不变）。

### 3.5 场景 S5～S6：异步防呆、多源撤权隔离与分期边界

- **S5 异步核验与角色切换防呆演练**：用户提交冲突核清或异步基线预检收到 `202 ACK` 后，界面先显示琥珀色中间态；当异步查询失败时，外部事实严格保持 `UNKNOWN` 且严禁渲染已核清或已晋升；当后端进入 `503` 依赖故障，短轮询自动切为「503 故障暂停（非终态）」，手动刷新报错且绝不推进 `lastSyncAt`；当操作者快速切换为低权限角色或切换项目时，首帧 `clearTransientUi()` 彻底清除旧 Toast、关闭并置空弹窗 DOM、重置所有筛选输入并收敛未授权页签与无权深链。
- **S6 统计降级与 P1/P2 分期边界**：在 B1/B2 首批交付中，描述统计、计数型指标配对差与获批简单分层口径完整可用；当遇到复杂来源统计量、方法未配置或独立单位数不足时，系统自动 Fail-Closed 保持置信区间与 `p_value` 为 `null` 并提示原因；未开放的 F063 规模化批量实验入口维持 `DISABLED`，认证调用精确返 `503 CAPABILITY_UNAVAILABLE`。

---

## 4. 详细功能与工程契约规格

### 4.1 F059｜实验条件固定、可比性检查与选型对比模板

1. **快照只读引用与空态引导**：快照选择器只加载当前项目下状态为 `PUBLISHED` 且调用者具备读取权限的固定 `snapshot_id`，严禁自动切换为最新运行结果。当项目尚无可用快照时，显示空态说明、新标签页跳转上游结果页的链接以及手动刷新快照列表按钮，不在 P09 复制上游运行写表单。
2. **单变量可比与多变量混杂判定**：
   - 用户显式声明的 `declared_variable`（例如 `object_version`）在两侧快照不同属于实验本身目的，**永远不判定为不可比**；
   - 系统逐项比对 `controlled_variables`（数据集版本、用例版本、评分器版本、执行环境、核心参数、切片字典版本）：任一未声明因素发生变化，即产出 `difference_reasons` 列表，弹出多变量不可归因警告横幅，并强制锁定 `can_promote_baseline = false`；
   - 计划重复 `trial` 与技术故障重试 `attempt` 严格分离：所有符合预声明规则的合格 `trial` 全量纳入，绝不允许事后挑最高分 `run` 或把重试 `attempt` 计入独立样本数。
3. **托管黑盒跨时间窗强制提示** （对齐 AIEV-194）：若参与对比的任意快照 `hosting_tier = MANAGED_BLACKBOX` 且两侧评测时间窗存在跨越，系统必须在页面顶部与导出摘要区强制展示不可关闭警示横幅：「底层可能存在供应商静默变更，不可直接等同可复现回归」，并列呈现两侧评测时间窗与不可重建原因。
4. 多容器制品清单锁版披露与 `RepoDigests` 对比（对齐 AIEV-208）：当 `SELF_HOSTED` 对象采用 `proof_mode = ARTIFACT_BUNDLE_MANIFEST` 时，页面显式披露「`SELF_HOSTED`（多容器制品清单锁版 · 未源码重建）」，提供折叠查验面板展示两侧整体 `manifest_sha256` 及逐容器 `RepoDigests` 差异表，清晰高亮 `ADDED`（新增）、`REMOVED`（移除）、`CHANGED`（摘要变更）与 `UNCHANGED`（未变）容器。
5. **多模型/多版本选型对比模板** （对接 P14 只读投影）：支持并行呈现 2 至 5 个同数据集候选版本的质量总分、强制红线结果、P95 时延与每千次调用费用 `cost_per_1k_calls`。费用数据只读来源于 P14 `dispatch.usage_entry`：若上游未上报用量则显式标注 `UPSTREAM_USAGE_UNAVAILABLE`（严禁伪报 `¥0`）；若当前主体无 `BUDGET_READ` 权限则仅隐藏费用列，不影响质量与时延对比。

### 4.2 F060｜同例配对、冲突阻断、重叠切片去重与 P10 诊断交接

1. **冻结配对键规范**：`pair_key_schema` 在正式分析前冻结，必须包含样本身份与计划重复序号（如 `dataset_version + sample_id + input_variant + trial_index`），**严禁包含对象版本、`run_id`、`attempt_id` 或本次实验变化变量**。
2. **七态全保真配对与重复键阻断**：
   - 正常配对产出 `IMPROVED`（改善）、`REGRESSED`（退化）、`BOTH_PASS`（持续通过）、`BOTH_FAIL`（持续失败）与 `UNKNOWN`（任一侧未知）；
   - 仅一侧存在的样本标记为 `UNPAIRED`（未配对），明确披露缺失哪一侧以及对应的执行或评分失败原因；
   - 同一侧快照出现重复 `pair_key` 时，强制标记为 `PAIR_KEY_CONFLICT`（键冲突阻断），展示全部冲突成员与来源标识，**阻断该键进入有效配对分子与分母，绝不任取第一条**；
   - 所有原始失败来源、`UNKNOWN` 与零值样本百分之百保留在明细与统计分母披露中，前端筛选仅改变当前视图，绝不修改后端冻结纳入规则。
3. 冲突核清的双侧 `batch_id` 显式强绑定（防呆守则 #3/#5）：核清某条重复键冲突调用 Δ3 时，服务端与前端必须同时校验：① 共用 `validateExpectedVersion`（空值、`-99`、非整数返唯一 `422`，过期版本返唯一 `409`）；② 冲突记录与核清证据双方均存在非空 `batch_id` 且 `record.batch_id === evidence.batch_id`（任一侧缺失或批次失配一律返唯一 `422` 并禁用绕过按钮，严禁编写宽松空回退逻辑）。对比摘要区的所有受影响计数严格按当前 `comparison_id` 显式过滤，绝不混入其他对比记录。
4. **重叠业务切片与独立单位去重**：业务切片按冻结 `slice_dictionary_version` 与 `slice_definition_hash` 展示每个切片自身的匹配数、未配对数与排除数。总体汇总严格按 `independent_unit`（如同一行程 `trip_id` 或同一文档 `doc_id`）去重统计 `effective_independent_n`，确保重叠切片的公共样本与同一行程内的多帧相关样本绝不被重复累加。
5. **零共同覆盖 Fail-Closed**：当两份快照交集为 `0` 时，系统明确展示共同覆盖为 `0` 与双侧各自差集数量，所有差异估计字段严格输出 `null`（前端呈现 `—（无共同覆盖）`），绝不计算或显示 `100%`，并强制禁用基线晋升入口。
6. **退化与未知样本交接 P10 诊断**：授权用户可在明细行勾选退化或未知样本点击「转入 P10 问题诊断」，调用 `op037` 透传固定 `snapshot_id`、`comparison_id`、`sample_ids` 与证据引用。只读角色隐藏该写入口，无原文读取权主体不可借并列抽屉下载或查阅封存原件。

### 4.3 F061｜基线晋升硬门禁、独立审批与未来默认切换

1. **绝对质量门禁高于相对改善**：调用 `op095` 提交候选前，服务端必须逐项核验：① 快照状态为 `PUBLISHED`；② 强制质量红线 `FAIL` 数为 `0`；③ 无遮蔽关键结论的 `UNKNOWN`；④ 必要人工复核已锁定；⑤ 对比状态为 `COMPARABLE`（非多变量不可归因、非零共同覆盖）；⑥ `comparison_scope` 与当前项目授权匹配。任一不满足直接硬阻断（业务门禁不满足返唯一 `422`，范围越权返唯一 `403`），绝不允许以相对得分更高覆盖绝对 `FAIL`。
2. **候选去重、复用 P01 发布门禁与防伪造**：同一快照在相同 `comparison_scope` 下仅允许存在一条待审基线候选（重复申请返 `409`）。P09 通过同进程公开 Port `RG01` 创建待审资产候选，后续发布必须经过 P01 发布门禁校验，严禁直接跨模块写 `registry` 物理表，亦严禁通过通用基线发布接口绕过 P09 对比记录伪造审批。
3. **职责分离、禁止管理员代批与撤权防重放**：审批决策（Δ4）严格校验当前审批人与候选申请人不是同一主体，且平台管理员 `SECURITY_ADMIN` 不因权限包管理权限获得隐式基线审批权（一律返唯一 `403`）。首调与同键重放均实时复核当前权限包有效状态，一旦审批人权限被撤销，立即阻断重放并返回 `403`。
4. **审计写入失败整事务原子回滚**：晋升申请（`op095`）、审批决策（Δ4）与默认切换（Δ5）均把业务行写入与 P15 只追加审计日志绑定在同一 PostgreSQL 本地事务内。若审计落库失败，候选记录、决策状态与操作回执全部原子回滚（残留数严格为 `0`），返回 `503` 提示重试。
5. **批准基线版本与切换未来默认分离** （`F061-AC3`）：审批通过仅生成不可变新基线版本 `baseline_version_id`，不自动变更默认对照。需要切换未来默认基线时，由获准角色另行发起 Δ5，指定未来生效时间 `effective_from` 与理由，并校验 `expected_version`（并发冲突返 `409` 且并列展示当前默认与拟切换值）。切换生效后仅作用于新发起的任务与实验，所有已冻结的历史实验与历史报告仍精确指向其当时绑定的旧基线版本。

### 4.4 F062 / F063｜统计推断降级与 P1/P2 分期边界

- **首批（B1/B2）必交付统计**：计数型指标增量、配对胜负表、按冻结 `independent_unit` 去重后的有效样本量 `n` 以及获批的简单分层描述统计，绝不以 F062 延后为由削减首批必需统计。
- **统计方法不足 Fail-Closed 降级**：遇到复杂来源统计量（如不可线性拆解的复合得分）、`interval_method` 或 `test_method` 未配置、或独立单位样本量低于最低门槛时，置信区间与 `p_value` 严格返回 `null`，页面显式呈现降级原因且仅展示描述性配对表，严禁伪造显著性结论或默认填充显著性阈值。
- **F062 高级推断与组件消融** （延至 P1）：多重比较校正、组件替换消融实验（如真实检索对固定上下文）与稳定性停止规则偏离审计在 P1 阶段独立实施。
- **F063 规模化批量实验** （延至 P2）：大规模参数网格展开、独立批量预算配额池与批量调度器在 P2 阶段实施；V1 阶段通过 F059/F060 受控小批对比与 P03 F030 基础批量满足业务需要，预留接口 `POST /api/v1/experiment-batches` 维持 `DISABLED` 并对合法认证请求精确返回 `503 CAPABILITY_UNAVAILABLE`。

### 4.5 异步作业生命周期、同源鉴权与轮询三态

针对大样本冲突重算（Δ3）与异步基线前置核验，统一沿用以下三项工程红线：

1. **中间态与外部事实解耦** （防呆守则 #1）：写接口返回 `202 ACK` 后前端必须先渲染琥珀色中间态（`QUEUED / PENDING_RECOMPUTE`），绝不提前显示绿色终态；当异步查询失败或超时时，仅标记本次查询失败，外部冲突或审批事实严格维持 `UNKNOWN`（绝不伴随「已全部核清」或「已晋升」文案）；已终态对象禁止重复无效提交；重试入队后立即清除上次失败提示。
2. **同页多入口同源鉴权** （防呆守则 #4）：作业列表与「查看完成回执」等衍生入口共用同一服务端与前端鉴权逻辑 `canViewJob(actor, job)`——仅仍具授权的原作业发起人或本项目 `SECURITY_ADMIN` 可见，其余角色与异项目统一返回 `404` 且零泄漏 `job_id` 与 `evidence_ref`。
3. **短轮询三态诚实** （防呆守则 #6）：前端轮询明确区分三种状态：① 正常轮询（按 5 秒间隔拉取并推进 `lastSyncAt`）；② `503` 依赖故障暂停（明确提示非终态，用户点击手动刷新必须报错且绝不推进 `lastSyncAt`）；③ 真正终态自动停止轮询。

### 4.6 数据归属、物理表结构与跨项目 `FORCE RLS` 隔离架构

P09 全部自有持久化表归属 `results` 逻辑 Schema（应用模块 `aggregation.comparison` 为唯一写入方），严禁跨模块直写 P01 `registry`、P08 `results.snapshot` 或 P14 `dispatch.usage_entry`。所有表均配置 `project_id` 租户列并开启 PostgreSQL `ENABLE ROW LEVEL SECURITY` 与 `FORCE ROW LEVEL SECURITY`，从数据库引擎层阻断跨项目数据串读。

```mermaid
flowchart LR
  subgraph RO["只读消费表（严禁 P09 写入）"]
    T_SNAP["results.snapshot\n(P08 唯一写 · 不可变结果快照)"]
    T_ASSET["registry.asset_version\n(P01 唯一写 · 经 RG01 建候选)"]
    T_USE["dispatch.usage_entry\n(P14 唯一写 · 只读成本投影)"]
  end

  subgraph OWN["P09 唯一写归属表（全部开启 FORCE RLS 按 project_id 隔离）"]
    T_CMP["results.comparison\nid, project_id, snapshot_ids, declared_variable,\ncomparability_status, row_version, hosting_disclosures"]
    T_PAIR["results.comparison_pair\ncomparison_id, pair_key, independent_unit,\ngroup_state, conflict_batch_id, source_failure_ref"]
    T_BLC["results.baseline_candidate\nid, project_id, comparison_id, snapshot_id,\nscope, status, applicant_id, row_version"]
    T_BLD["results.baseline_default_schedule\nid, project_id, scope, baseline_version_id,\neffective_from, superseded_at, row_version"]
    T_JOB["results.comparison_job\njob_id, comparison_id, owner_actor_id,\nstatus, external_fact_state, evidence_ref"]
  end

  subgraph AUD["同事务强绑定只追加账本"]
    T_AUD["audit.append_only_log\n(P15 · 禁 UPDATE/DELETE · 失败全回滚)"]
  end

  T_SNAP -.只读引用.-> T_CMP
  T_ASSET -.只读核验.-> T_CMP
  T_USE -.只读投影.-> T_CMP
  T_CMP --> T_PAIR
  T_CMP --> T_BLC
  T_BLC -->|经 RG01 Port| T_ASSET
  T_BLC --> T_BLD
  T_CMP --> T_JOB
  T_BLC -->|同事务写审计| T_AUD
  T_BLD -->|同事务写审计| T_AUD
```

> 图 6｜P09 物理表归属、只读快照消费与跨项目 `FORCE RLS` 隔离架构图。

| 物理表名 | 唯一写入方 | 核心约束与索引 | 跨项目隔离策略 |
|---|---|---|---|
| `results.comparison` | P09 `ComparisonService` | `(project_id, idempotency_key)` 唯一约束；快照集合与冻结策略写入后不可篡改 | `FORCE RLS` 校验 `current_setting('app.project_id')` |
| `results.comparison_pair` | P09 `ComparisonService` | `(comparison_id, pair_key)` 冲突检测索引；保留 `independent_unit` 与 `conflict_batch_id` | 继承 `project_id` 与 `FORCE RLS`，摘要严格按 `comparison_id` 过滤 |
| `results.baseline_candidate` | P09 `BaselineService` | 部分唯一索引 `WHERE status = 'CANDIDATE_PENDING'` 保证同快照同范围待审严格去重 | `FORCE RLS` + 审批人职责分离约束 |
| `results.baseline_default_schedule` | P09 `BaselineService` | `(project_id, comparison_scope, effective_from)` 唯一调度与 `row_version` CAS | `FORCE RLS`；历史实验仅存不可变 `baseline_version_id` 外键 |
| `results.comparison_job` | P09 异步作业执行器 | `(job_id, comparison_id)` 关联索引与 `owner_actor_id` 同源鉴权字段 | `FORCE RLS` + `canViewJob()` 统一 `404` 零泄漏 |

---

## 5. UI/UX 信息架构与原型 6 项防呆规格

### 5.1 业务主屏与演练分层设计

高保真可交互产品原型（`dist/p09-v1.0/index.html`）与本 PRD 互相直达（顶部双向跳转链接），严格区分 **真实产品业务区** 与 **底部折叠 `<details id="drillConsole">` 评审演练台**：

- **顶部导航栏**：产品标识 + 项目切换器（`PRJ-CAR 智驾座舱模型` / `PRJ-ENT 企业知识模型`）+ 角色切换器（`EVALUATOR` / `QUALITY_REVIEWER` / `BUSINESS_OWNER` / `SECURITY_ADMIN` / `VIEWER`）+ 「阅读 P09 图文 PRD」直达按钮。
- **4 个 URL Hash 同步业务页签** （`#tab=f059|f060|f061|f062`）：
  1. **页签 1** （`F059` 可比性检查与选型模板）：只读快照选择器（含空项目空态新标签跳转与刷新）、声明变量与受控条件差异矩阵、实时可比性引擎（`COMPARABLE / PARTIAL / INCOMPARABLE`）、不可关闭 `MANAGED_BLACKBOX` 跨窗警示横幅、可折叠 `ARTIFACT_BUNDLE_MANIFEST` `RepoDigests` 容器差异高亮表，以及多模型选型对比模板（质量分 + P95 时延 + P14 `cost_per_1k_calls`）。
  2. **页签 2** （`F060` 同例配对与业务切片）：七态配对明细表（改善/退化/持续通过/持续失败/未知/未配对/键冲突阻断）、重叠业务切片与 `slice_definition_hash` 面板（实时证明总有效独立样本量 `n` 不因重叠切片或同行程相关帧虚增）、零共同覆盖场景（显示 `null` 绝不报 `100%`）、双侧并列下钻抽屉与「转入 P10 问题诊断」入口。
  3. **页签 3** （`F061` 基线晋升审批与默认切换）：基线晋升申请（硬阻断绝对 `FAIL` / `UNKNOWN` / 未锁复核 / 多变量 / 零覆盖）、`202 ACK` 琥珀中间态候选队列、职责分离审批区（批准基线版本与切换未来默认严格分步）、历史实验绑定不可变实时核对表、审计回滚与撤权防重放反馈。
  4. **页签 4** （`F062/F063` 统计分期与异步作业监控）：B1 必要统计 vs P1（`F062`）与 P2（`F063`）分期边界卡、P2 未开放 `503` 围栏验证、异步作业三态轮询监控条（正常/`503` 暂停不改 `lastSyncAt`/真正终态停轮询）、按 `comparison_id` 严格过滤的冲突摘要与同源 `canViewJob` 回执抽屉。
- **底部折叠评审演练台** （`<details id="drillConsole">`）：集中收纳 `503` 故障注入、`409` 过期版本注入、审计失败回滚注入、权限撤销注入、异步作业状态推进（`SUCCEEDED` / `FAILED→UNKNOWN`）、跨对比冲突注入、缺/旧 `batch_id` 证据注入与一键重置，保持业务主屏纯粹干净。

### 5.2 前端状态机与权限隔离 6 项硬防呆规约

| 守则编号 | 防呆项 | P09 落地实现约束（均由 Playwright 无头 Chrome 自动逐项验证） |
|---|---|---|
| **防呆 #1** | 异步中间态与外部事实解耦 | `202 ACK` 首帧渲染琥珀色中间态；异步查询失败时外部冲突/核验事实严格保留 `UNKNOWN`（绝不渲染「已全部核清」或放行基线）；已终态记录禁止重复提交；重试入队即刻清空上次失败提示。 |
| **防呆 #2** | 角色/项目切换首帧彻底清零 | 切换角色或项目在首帧立即执行 `clearTransientUi()`：清空全部 Toast 通知、关闭并清空弹窗 `title/body/foot` DOM、清空全部搜索与筛选框、按新角色重算隐藏无权页签/计数徽标/KPI，并对无权深链 Hash 零数据收口。 |
| **防呆 #3** | 跨对比与跨批次显式强绑定 | 对比受影响摘要严格按 `item.comparison_id === currentComparisonId` 显式过滤；冲突核清强制检查 `record.batch_id && evidence.batch_id && record.batch_id === evidence.batch_id`，任一缺失或失配返唯一 `422` 并禁用绕过按钮。 |
| **防呆 #4** | 同页多入口同源鉴权 | 异步作业列表与「查看完成回执」衍生入口共用同一 `canViewJob(actor, job)` 鉴权，无权统一返 `404` 且零泄漏 `job_id` 与 `evidence_ref`。 |
| **防呆 #5** | 全写弹窗共用严格版本校验 | 晋升申请、独立审批、未来默认切换、冲突核清 4 个写弹窗统一调用共用函数 `validateExpectedVersion(raw, current)`：空值、`-99`、非整数返唯一 `422`，过期版本返唯一 `409`，校验失败零创建作业与回执。 |
| **防呆 #6** | 轮询三态诚实 | 本地定时器在进入真正终态后自动 `clearInterval` 停止；`503` 依赖故障明确呈现暂停标牌（非终态），点击手动刷新报错且绝不推进 `lastSyncAt`。 |

---

## 6. 范围边界、取舍与分期台账、最小实施切分与版本声明

### 6.1 范围边界与《取舍与分期台账》

依据「考虑周全且不过度设计」原则，我们对 P09 的每一项核心能力与扩展点逐一执行「如果没有会怎么样？」必要性检验，形成以下取舍与分期台账：

| 序号 | 能力项 | 本轮裁决 | 「如果没有会怎么样？」必要性分析与替代路径 | 生效批次 |
|---|---|---|---|---|
| 1 | B1 必要统计（计数增量、配对胜负、独立单位去重 `n`） | **坚定保留** | 没有则连最基础的双版本对比都会出现样本虚高与口径失真，且不能以 F062 延后为名削减首批必需统计。 | B1 / B2 |
| 2 | F059 条件固定、多变量禁直晋、托管黑盒跨窗告警与多容器 `RepoDigests` 对比 | **坚定保留** | 没有则混杂变量误判归因、第三方黑盒静默升级无从察觉、多容器锁版看不清变更容器，直接破坏平台公信力。 | B2 |
| 3 | F059 多模型/多版本选型对比模板（含 P14 只读 `cost_per_1k_calls`） | **保留只读投影** （不自建计费） | 选型决策需要质量、时延、成本同屏比对；仅只读消费 P14 `dispatch.usage_entry` 成本极低，绝不在 P09 另造预算写表。 | B2 |
| 4 | F060 同例配对、冲突键阻断、重叠切片与独立单位去重、零覆盖 `null` 与转 P10 诊断 | **坚定保留** | 没有同例下钻与冲突阻断会导致退化被平均数掩盖、重叠切片重复算分母或零覆盖误报 `100%`，是质量回归的核心防线。 | B2 |
| 5 | F061 基线晋升绝对门禁、独立审批（Δ4）、审计原子回滚与未来默认分离切换（Δ5） | **坚定保留** | 没有绝对门禁会放行含 `FAIL` 的危险版本；没有双步分离会改写历史实验引用破坏审计闭环；没有审计原子回滚会留下无痕脏基线。 | B2 |
| 6 | 在 P09 内嵌上游运行表单或原地重算快照 | **明确排除** （不建） | 复制上游表单会制造双写源与版本漂移；改用「只读固定快照下拉 + 空态新标签跳转上游 + 手动刷新」即可闭环。 | 永久排除 |
| 7 | F062 高级统计推断、多重比较校正与组件替换消融实验 | **分期延至 P1** | 首批核心回归与版本选型靠 B1 必要统计与同例配对即可支撑；高级消融与多重比较需配合真实被测系统组件替换入口，复杂度高且当期低频；条件不足时按 Fail-Closed 降级为描述表即可守住底线。 | P1 延期 |
| 8 | F063 规模化参数网格批量实验与独立批量预算编排 | **分期延至 P2** | V1 已有受控小批对比与 P03 F030 基础批量可满足阶段目标；重型参数网格与独立批量配额调度需大规模算力池支撑，V1 预留 `DISABLED` 围栏（`503 CAPABILITY_UNAVAILABLE`）即可避免过度设计。 | P2 延期 |

### 6.2 与现行测试基线（`TC-P09-01～05`）和代码仓差距清单

对照全平台测试用例总表批次 2（`TC-P09-01` 至 `TC-P09-05`），本轮梳理出 5 项待后端与前端补齐的清晰开发与测试缺口（已逐一映射至附录 B 验收编号）：

1. `TC-P09-01` / `P09-AC10`：后端 `test_comparisons.py` 已覆盖单变量增量与 `UNKNOWN`/重复/零值不隐藏，需补充 重叠业务切片与同行程/同文档相关帧不重复累加有效 `n` 的契约字段（Δ2）与专门断言。
2. `TC-P09-02` / `P09-AC11`：后端已覆盖复杂统计量与多变量限制，需补充 零共同覆盖（交集 `=0`）严格返回 `delta=null` 绝不报 `100%` 的专门后端与前端断言。
3. `TC-P09-03` / `P09-AC18`：后端已覆盖候选去重、错范围/`UNKNOWN`/假 `PASS` 拒收、审计回滚与撤权防重放，需固化 独立审批（Δ4）与切换未来默认基线（Δ5）后历史旧实验引用不变（`F061-AC3`） 的接口与专测。
4. `AIEV-194` & `AIEV-208` / `P09-AC05～AC06`：需同步合同增量 Δ1，在 `op036` 与 `op120` 透传 `MANAGED_BLACKBOX` 跨窗提示标记与 `ARTIFACT_BUNDLE_MANIFEST` 逐容器 `RepoDigests` 差异数组。
5. `TC-P09-05` / `P09-AC12` & `P09-AC24`：需补齐小样本独立单位不足时的置信区间降级标记边界断言与前端提示单测。

### 6.3 最小 3 包实施切分与回退边界

1. **包 1 · 可比性投影增强与选型模板**：落地合同增量 Δ1（黑盒跨窗警示 + 多容器 `RepoDigests` 差异）与 P14 `cost_per_1k_calls` 只读投影，验证 `P09-AC01～AC07`。
2. **包 2 · 同例配对、去重切片与冲突核清**：落地合同增量 Δ2（独立单位去重 `n` + 零覆盖 `null`）、Δ3（双侧 `batch_id` 冲突核清）与 Δ6（同源 `canViewJob` 异步作业回执），验证 `P09-AC08～AC13` 与 `P09-AC19～AC23`。
3. **包 3 · 基线双步审批与未来默认切换**：落地合同增量 Δ4（独立审批与职责分离）、Δ5（`effective_from` 未来默认切换且历史不变）及 P2 `F063` 禁用 `503` 围栏，验证 `P09-AC14～AC18` 与 `P09-AC24`。

> 回退边界：任一增量包回退时均只停用对应新增写接口并保留只读查询与历史对比快照；严禁回退或删除已发布的 `baseline_version_id`、历史实验基线绑定及只追加审计行。

### 6.4 版本声明与上位基线对齐

- **文档版本与适用工单**：`P09 实验对比 · 细化 PRD V1.0`｜归属工单 `AIEV-11`。
- **对齐上位基线**：主 PRD `V1.4-R1`（§6.9、`F-21`、`AC-13`）、`P02` 详细 PRD `C.8`（`AC-N12b`）、`AIEV-194`（托管黑盒分级准入与跨窗对比提示）、`AIEV-208`（`SELF_HOSTED` 多容器制品清单锁版对比）、全平台测试用例总表批次 2（`TC-P09-01` 至 `TC-P09-05`）。
- **审批与验证边界声明**：本交付物包含单一 CSV 真源、离线图文 PRD 与高保真交互原型，并通过 Node 同步校验与无头 Chrome 自动化自检；离线原型自检仅固化交互语义与界面信息架构，不可替代真实 PostgreSQL `FORCE RLS`、后端事务回滚、并发压力测试与独立专业评审，最终全局基线确认仍由指定人类负责人批准后生效。

---

## 附录 A｜操作映射与接口契约表（16 项 · 单一 CSV 真源自动同步）

| 动作 ID | 需求 | 入口 / 观察点 | 操作 ID / 方法与契约来源 | 所属模块 | 批次 | 调用身份与守卫 | 幂等并发与唯一错码 | 实现现状 | 关联验收 |
|---|---|---|---|---|---|---|---|---|---|
| `P09-ACT-01` | `F059` | FE11 实验对比顶栏与鉴权入口 | op001 / AP001 · GET /api/v1/session（已生效现行合同） | P13 身份与权限 | B1/B2 | 已认证 OIDC 主体；后端校验签名与项目授权，严禁信任前端传入角色 | 只读幂等；切换角色或项目时前端首帧清空全部瞬态 UI 与缓存；错误：401 未认证；403 项目无权；503 鉴权依赖不可用（不放行降级） | 已实现（需联调角色切换瞬态清零） | `P09-AC01, P09-AC20` |
| `P09-ACT-02` | `F059` | FE11 新建实验/快照选择器 | op033 / AP033 · GET /api/v1/results/{snapshot_id}（已生效现行合同） | P08 结果与报告 | B1/B2 | 须具备目标快照所属项目与用途读取权；越域或撤权统一返 404 不泄露存在性 | 只读幂等；空态提供新标签跳转上游结果页与手动刷新按钮，不内嵌上游写表单；错误：401 未认证；403 用途拒绝；404 不存在或不可见；503 依赖不可用 | 已实现（需补多容器清单与黑盒时间窗透传） | `P09-AC01, P09-AC02, P09-AC20` |
| `P09-ACT-03` | `F059` | FE11 条件核对面板/环境与资产查验 | op068 / op069 · GET /api/v1/assets/{id} 与 /api/v1/asset-versions/{id}（已生效现行合同） | P01 资产管理 | B2 | 按当前主体、项目与 purpose 裁剪可见资产版本；执行或对比查看权不能借目录读取封存答案 | 只读幂等；版本不可变，禁止引用 latest；错误：401 未认证；403 越权；404 不可见；503 依赖不可用 | 已实现（待对齐多容器制品摘要字段） | `P09-AC02, P09-AC05` |
| `P09-ACT-04` | `F059` | FE11 新建实验对比与可比性检查页 | op036 / AP036 · POST /api/v1/comparisons（已生效现行合同 + 合同增量 Δ1 扩展字段） | P09 实验对比 | B2 | EVALUATOR 或授权评测成员；须逐一核验全部输入快照与依赖的当前可读权限，任一源无权即阻断 | 同 Idempotency-Key 同体幂等返原对比不增脏行，同键异体返 409；技术 attempt 不计入独立 trial 重复数；错误：401 未认证；403 源权限拒绝；404 快照不可见；409 幂等体冲突；422 缺声明变量或非法配置；503 依赖不可用 | 局部实现（待补多容器 RepoDigests 差异、黑盒跨窗提示与多变量禁晋升联动） | `P09-AC02, P09-AC03, P09-AC04, P09-AC05, P09-AC06` |
| `P09-ACT-05` | `F059` | FE11 多模型/多版本选型对比模板页 | op120 / AP120 + P14 只读投影 · GET /api/v1/comparisons?view=summary（已生效现行合同 + P14 dispatch.usage_entry 只读投影） | P09 实验对比 / P14 预算与用量 | B2 | 须具备当前项目对比查看权；费用列叠加 BUDGET_READ 独立裁剪，无费用查看权时仅隐藏费用列不影响质量与时延对比 | 只读幂等；缺失上游用量时显式标 UPSTREAM_USAGE_UNAVAILABLE 绝不伪报 0 元；错误：401 未认证；403 无权；404 不可见；503 依赖不可用 | 待补强（需在对比摘要投影挂载 P14 只读千次调用单价） | `P09-AC07, P09-AC20` |
| `P09-ACT-06` | `F059/F060` | FE11 托管黑盒告警与多容器制品差异抽屉 | op120 / AP120（合同增量 Δ1） · GET /api/v1/comparisons?id={id}&view=summary（待同步公共合同增量 Δ1） | P09 实验对比 | B2 | 须具备该对比双侧全部源快照当前可读权；任一源撤权即时拦截 | 只读幂等；源快照不可变，容器摘要对比按规范镜像名确定性排序；错误：401 未认证；403 任一源撤权；404 不可见；422 缺少精确 id | 待同步 OpenAPI（AIEV-194/208 已在主 PRD 与 P02 生效） | `P09-AC05, P09-AC06` |
| `P09-ACT-07` | `F060` | FE11 同例配对明细与并列对比抽屉 | op120 / AP120 · GET /api/v1/comparisons?id={id}&view=pairs（已生效现行合同） | P09 实验对比 | B2 | 须具备双侧源快照与对应评测记录读取权；view=pairs 必须传精确 id 否则返 422；无原文权主体严禁经配对抽屉获取封存原件 | 游标绑定查询条件与主体，刷新无损恢复；重复 pair_key 阻断有效配对绝不任取首条；错误：401 未认证；403 任一源撤权或无原文权；404 对比不可见；422 缺精确 id 或非法游标 | 局部实现（待补冲突键明细显露与双侧并列视图） | `P09-AC08, P09-AC09, P09-AC10, P09-AC20` |
| `P09-ACT-08` | `F060` | FE11 重叠业务切片与独立单位汇总面板 | op120 / AP120（合同增量 Δ2） · GET /api/v1/comparisons?id={id}&view=samples（待同步公共合同增量 Δ2） | P09 实验对比 | B2 | 须具备对比及双侧快照访问权；切片字典版本升级后须重做可比性检查，禁止静默重算历史对比 | 只读幂等；界面局部筛选不改变后端冻结纳入规则与总分母；错误：401 未认证；403 源权限拒绝；404 不可见；422 缺精确 id 或未冻结切片字典版本 | 局部实现（待补重叠切片与相关帧去重 n 与零覆盖 null 专测） | `P09-AC10, P09-AC11, P09-AC12` |
| `P09-ACT-09` | `F060` | FE11 配对键冲突核清弹窗 | P09-DELTA-03（合同增量 Δ3） · POST /api/v1/comparisons/{id}/pair-conflicts/{conflict_id}/resolve（待同步公共合同增量 Δ3） | P09 实验对比 | B2 | 仅本项目 EVALUATOR 或质量审核人可提交冲突核清；强检 expected_version（共用 validateExpectedVersion）且强检冲突记录与核清证据双侧 batch_id 均非空且严格相等 | 同键幂等；并发 CAS 冲突返 409；异步复算失败保留原冲突阻断态与 UNKNOWN 外部事实，不误标已核清；错误：401 未认证；403 越权；404 跨对比或不可见；409 版本冲突或已终态；422 缺/负/非整 expected_version 或双侧 batch_id 缺失/失配 | 待开发（对齐防呆守则 #3 与 #5） | `P09-AC09, P09-AC22` |
| `P09-ACT-10` | `F060` | FE11 配对明细行转诊断按钮 | op037 / AP037 · POST /api/v1/diagnoses（已生效现行合同） | P10 问题诊断 | B2 | 须同时具备 P09 对比读权与 P10 问题诊断创建权；仅查看权主体不可触发转诊断 | 同 Idempotency-Key 幂等返回原诊断单；保留原对比快照不可变；错误：401 未认证；403 缺 P10 创建权；404 快照不可见；409 幂等冲突；422 越域证据或必填缺失 | 已实现（需联调从 P09 退化行携带 comparison_id 跳转） | `P09-AC13` |
| `P09-ACT-11` | `F061` | FE11 申请作为对比基线弹窗 | op095 / AP095 + RG01 · POST /api/v1/baselines/promote（已生效现行合同） | P09 实验对比 / P01 资产管理 | B2 | 仅本项目 EVALUATOR 可提交；前置硬检：快照 PUBLISHED、绝对强制项零 FAIL、零未锁人工复核、零 UNKNOWN 遮蔽、非多变量不可归因、交集>0、comparison_scope 合法；共用 validateExpectedVersion | 同快照同范围待审候选严格去重（防重复候选）；审计写入失败整事务原子回滚候选与回执；错误：401 未认证；403 越权或范围不符；409 重复候选或过期版本；422 绝对 FAIL/UNKNOWN/多变量/零覆盖/非法 expected_version | 局部实现（待补多变量/零覆盖硬阻断与 202 异步门禁联动） | `P09-AC14, P09-AC15, P09-AC16, P09-AC17, P09-AC21` |
| `P09-ACT-12` | `F061` | FE11 基线候选独立审批工作区 | P09-DELTA-04（合同增量 Δ4） · POST /api/v1/baselines/candidates/{id}/decisions（待同步公共合同增量 Δ4） | P09 实验对比 | B2 | 仅适用权限包指定且具备质量/业务授权的独立审核人（QUALITY_REVIEWER / BUSINESS_OWNER）可审批；严格职责分离：严禁申请人自批，严禁 SECURITY_ADMIN 因配置权隐式代批；实时复核当前权限包撤销态 | 同键幂等；撤权后重放立即 403 拦截；审计落库失败整事务回滚审批决策与回执零残留；内容/范围变更作废旧审；错误：401 未认证；403 自批/管理员代批/撤权重放；404 候选不可见；409 已终态或过期 expected_version；422 退回缺理由或非法 expected_version；503 审计写入失败回滚 | 后端单测已覆盖回滚/撤权/防伪造，待固化独立决策 HTTP 路径 | `P09-AC15, P09-AC16, P09-AC17, P09-AC21` |
| `P09-ACT-13` | `F061` | FE11 切换未来默认基线弹窗 | P09-DELTA-05（合同增量 Δ5） · POST /api/v1/baselines/{id}/default-switch（待同步公共合同增量 Δ5） | P09 实验对比 | B2 | 仅获准执行默认切换的 BUSINESS_OWNER / QUALITY_REVIEWER 可操作（与批准基线版本分步确认）；禁止无审批权角色切换；校验有效已发布基线与未来生效时间 effective_from | 并发切换 CAS 冲突返 409 并展示当前默认值与拟切换值待重确认；同键幂等；审计失败全回滚；错误：401 未认证；403 无默认切换权；404 基线不可见；409 并发默认冲突或过期 expected_version；422 effective_from 非法/范围不符/非法 expected_version | 待开发与补齐 F061-AC3 历史绑定不变专测 | `P09-AC18, P09-AC21` |
| `P09-ACT-14` | `F060/F061` | FE11 异步对比与核验作业监控条/回执抽屉 | P09-DELTA-06（合同增量 Δ6） · GET /api/v1/comparisons/{id}/jobs/{job_id}（待同步公共合同增量 Δ6） | P09 实验对比 | B2 | 复用统一 canViewJob()：仅仍具授权的原作业发起人或本项目 SECURITY_ADMIN 可查作业状态与完成回执，其余角色与异项目统一返 404 零泄漏作业号与证据引用 | 短轮询在真正终态自动停止；503 依赖故障时明确标「503 故障暂停（非终态）」，手动刷新报错且绝不推进 last_sync_at；错误：401 未认证；404 非发起人或越权访问（零泄漏）；503 后端暂时不可用（暂停轮询非终态） | 待开发（对齐防呆守则 #1/#4/#6） | `P09-AC19, P09-AC23` |
| `P09-ACT-15` | `F062` | FE11 统计摘要区与推断降级提示卡 | op036 / op120 · GET /api/v1/comparisons?id={id}&view=summary（已生效现行合同） | P09 实验对比 | B1/P1 | 首批（B1/B2）交付必要描述统计、配对计数差与获批简单分层口径；高级推断/多重比较/组件消融延至 P1，方法或独立单位不足时强制 Fail-Closed | 只读幂等；中途看结果改停止规则须建新方案并记偏离记录，禁覆写原预声明计划；错误：401 未认证；403 无权；404 不可见；422 非法统计策略声明 | 局部实现（待补小样本置信区间降级标记边界断言） | `P09-AC12, P09-AC24` |
| `P09-ACT-16` | `F063` | FE11 分期边界页签（规模化批量实验 P2 预留） | P09-RES-F063（P2 预留禁用） · POST /api/v1/experiment-batches（V1 未开放 · 预留 DISABLED） | P09 实验对比 | P2 延期 | V1 明确不开放规模化参数网格编排与独立批量预算配额引擎；受控小批对比直接复用 F059/F060 与 P03 F030 基础批量 | 零写入零副作用；不会扣减 P14 预算或申请 P14-2 资源租约；错误：401 未认证；503 CAPABILITY_UNAVAILABLE（V1 未开放精确错码，禁以 422 替代） | V1 按规划维持 DISABLED 围栏 | `P09-AC24` |

---

## 附录 B｜可追溯验收矩阵（24 条 · 单一 CSV 真源自动同步）

| 验收 ID | 需求 | 优先级 | 批次 | 来源条款 | 关联动作 | 前置数据与操作步骤 | 预期界面、状态与禁止副作用 | 执行状态 |
|---|---|---|---|---|---|---|---|---|
| `P09-AC01` | `F059` | P0 | B2 | V1.4-R1 §6.9 / P09 V1.3 | `P09-ACT-01, P09-ACT-02` | 前置：EVALUATOR；分别准备含已发布固定快照项目与零快照空项目；步骤：1. 登录进入 FE11 检查快照选择器仅加载本项目已发布固定快照；2. 切换至无快照项目查看空态引导；3. 点击新标签跳转上游结果页并在返回后点「刷新快照列表」 | 预期：有快照时清晰展示 snapshot_id、对象精确版本与结论；无快照时显示空态说明、新标签跳转上游按钮与手动刷新按钮，不内嵌上游运行写表单；禁副作用：不原地改写任何历史快照或评分事实；零上游写副作用 | 待实测（原型已验） |
| `P09-AC02` | `F059` | P0 | B2 | V1.4-R1 §6.9 / TC-P09-01 | `P09-ACT-02, P09-ACT-03, P09-ACT-04` | 前置：EVALUATOR；同数据集/同评分器/同环境、仅被测模型版本变化的两份固定快照（含计数型统计）；步骤：1. 选择两份固定快照并声明唯一变化变量为 object_version；2. 提交可比性检查（op036）并重复以同 Idempotency-Key 重放；3. 核对固定条件矩阵、共同样本数与指标增量 | 预期：返回 COMPARABLE（声明变化变量本身永不判不可比），首屏完整列出声明变量、固定条件、共同样本分母与精确指标增量（误差 0.00%）；同键重放幂等返原 comparison_id；禁副作用：落库 1 条不可变 results.comparison；重放零新增脏行；禁前端私自重算正式指标 | 待实测（原型已验） |
| `P09-AC03` | `F059` | P0 | B2 | V1.4-R1 §6.9 / TC-P09-02 | `P09-ACT-04` | 前置：EVALUATOR；模型版本与评分器版本（或数据集版本）同时变化的两份快照；步骤：1. 选择同时改变模型与评分器的两份快照；2. 仅声明 object_version 为变化变量并提交检查；3. 检查页面提示与「申请作为基线」按钮状态 | 预期：返回 INCOMPARABLE 或 PARTIAL 且 difference_reasons 逐项列明未声明混杂因素，强制展示多变量不可归因警告横幅，直接禁用「申请作为基线」按钮；禁副作用：严禁将差异归因为单变量；严禁放行直接晋升基线；不可比结果仅并列展示不混算单排名 | 待实测（原型已验） |
| `P09-AC04` | `F059` | P0 | B2 | V1.4-R1 §6.9 / F059-AC3 | `P09-ACT-04` | 前置：EVALUATOR；含 3 次计划重复 trial 及某 trial 内部含 2 次技术故障重试 attempt 的固定快照；步骤：1. 提交包含多 trial 与技术重试 attempt 的快照对比；2. 核对纳入规则明细、有效独立重复数与聚合结果 | 预期：按冻结规则纳入全部合格计划 trial（n=3），有效 attempt 按冻结策略唯一选取，绝不挑最佳 run 提高得分，技术 attempt 不计入独立重复数；禁副作用：严禁择优挑选最好 attempt/run；严禁把技术重试叠加为独立样本量 | 待实测（原型已验） |
| `P09-AC05` | `F059` | P0 | B2 | AIEV-208 / P02 C.8 / V1.4-R1 §6.9 | `P09-ACT-03, P09-ACT-04, P09-ACT-06` | 前置：EVALUATOR；两份采用 SELF_HOSTED 且 proof_mode=ARTIFACT_BUNDLE_MANIFEST 的多容器对象快照（含 1 个修改摘要、1 个新增、1 个移除容器）；步骤：1. 对比两份多容器制品清单锁版快照；2. 查验页面证明形态标识并展开 manifest_sha256 与逐容器 RepoDigests 对比表 | 预期：显著披露「SELF_HOSTED（多容器制品清单锁版 · 未源码重建）」，可折叠展开整体 manifest_sha256 及逐容器 RepoDigests 差异表并清晰高亮新增/移除/变更容器；禁副作用：不伪称已完成源码级重建；不丢失或静默隐藏任一容器摘要差异 | 待实测（原型已验） |
| `P09-AC06` | `F059` | P0 | B2 | AIEV-194 / P02 C.8 / V1.4-R1 §6.9 | `P09-ACT-04, P09-ACT-06` | 前置：EVALUATOR；两份 hosting_tier=MANAGED_BLACKBOX 且评测时间窗不同的托管对象快照；步骤：1. 选中两份跨时间窗的 MANAGED_BLACKBOX 快照并发起对比；2. 核查页面顶部与导出/摘要区横幅且确认无关闭按钮 | 预期：强制展示不可关闭警示横幅：「底层可能存在供应商静默变更，不可直接等同可复现回归」，并并列展示两侧评测时间窗与不可重建原因；禁副作用：严禁隐藏或允许用户永久关闭该横幅；严禁将跨窗黑盒结果等同为可复现回归结论 | 待实测（原型已验） |
| `P09-AC07` | `F059` | P1 | B2 | V1.4-R1 §6.9 / P14-1 V2.7 | `P09-ACT-05` | 前置：EVALUATOR（分测具备与不具备 BUDGET_READ 权）；3 个候选模型/版本快照及对应 P14 dispatch.usage_entry 记录（含 1 条上游缺失 usage）；步骤：1. 打开选型对比模板查看多模型并列卡片/矩阵（质量分、P95 时延、cost_per_1k_calls）；2. 检查缺失用量模型显示口径；3. 切换无 BUDGET_READ 角色复查 | 预期：同口径呈现质量分、P95 时延与每千次调用费用 cost_per_1k_calls；缺失上游用量显式标 UPSTREAM_USAGE_UNAVAILABLE（禁伪报 ¥0）；无 BUDGET_READ 角色隐藏费用列但保留质量与时延；禁副作用：严禁向 P14 写入任何预算预留、账单或用量补记；严禁将缺失用量算作 0 元拉低成本 | 待实测（原型已验） |
| `P09-AC08` | `F060` | P0 | B2 | V1.4-R1 §6.9 / TC-P09-01 | `P09-ACT-07` | 前置：EVALUATOR；含改善、退化、持续通过、持续失败、UNKNOWN、零值及原失败来源的双版本固定快照；步骤：1. 进入同例配对视图核查 pair_key_schema 构成；2. 逐组筛选并点击展开单条同例并列输入/输出/评分/证据抽屉 | 预期：pair_key_schema 严格不含对象版本/run_id/attempt_id；全部分组计数完整，原失败来源、UNKNOWN 与零值 100% 保留显露，并列抽屉按权限展示双侧摘要与证据引用；禁副作用：严禁掩盖原失败来源或隐藏 UNKNOWN/零值样本；界面筛选绝不修改总体纳入规则与分母 | 待实测（原型已验） |
| `P09-AC09` | `F060` | P0 | B2 | V1.4-R1 §6.9 / F060-AC2 / TC-P09-01 | `P09-ACT-07, P09-ACT-09` | 前置：EVALUATOR；构造含重复 pair_key（2 条冲突成员）及单侧缺失样本的对比集合；步骤：1. 触发配对检查观察重复键与缺一侧样本处理结果；2. 查看冲突成员来源列表并验证冲突键未进入有效改善/退化分子 | 预期：重复 pair_key 立即标「键冲突阻断」并列出全部冲突成员与来源（绝不任取第一条），缺一侧样本明确标 UNPAIRED 并披露缺少哪侧及执行/评分原因；禁副作用：严禁任取冲突键首条参与配对；严禁未经规则静默排除冲突键或未配对样本 | 待实测（原型已验） |
| `P09-AC10` | `F060` | P0 | B2 | V1.4-R1 §6.9 / F060-AC3 / TC-P09-01 | `P09-ACT-07, P09-ACT-08` | 前置：EVALUATOR；含 2 个重叠业务切片（如「夜间场景」与「雨雾场景」交叠 4 例）及同一行程/文档 5 帧相关样本的数据集；步骤：1. 选择重叠业务切片查看各切片独立明细与 slice_definition_hash；2. 核对汇总区有效独立样本量 effective_independent_n 与总分母 | 预期：各切片独立展示匹配/未配对/排除数与 slice_definition_hash；总体有效样本量 n 按独立单位（trip_id/doc_id）去重计算，重叠切片绝不重复累加总分母，同行程 5 帧仅计 1 个独立单位；禁副作用：严禁将重叠切片样本数或同行程/同文档相关帧直接相加虚增 n 或分母 | 待实测（原型已验） |
| `P09-AC11` | `F060` | 零共同覆盖时报 100% 次数严格为 0；严禁伪造非空 delta 或开放基线晋升 | P0 | V1.4-R1 §6.9 / F060-AC3 / TC-P09-02 | `P09-ACT-08` | 前置： Δ2)；步骤：EVALUATOR；两份样本集交集为 0（零共同覆盖）的固定快照 | 预期：1. 对两份零交集快照发起对比并切入配对与切片视图；2. 核对共同覆盖数、差异估计值、通过率占比展示及基线晋升入口；禁副作用：共同覆盖显示 0，差异估计值严格保持 null（页面显「—（无共同覆盖）」），绝不报 100%，清晰展示双侧差集样本数量，且强制禁用基线晋升按钮 | L1 PG17 + 原型 |
| `P09-AC12` | `F060/F062` | P0 | B1/B2 | TC-P09-02 / TC-P09-05 | `P09-ACT-08, P09-ACT-15` | 前置：EVALUATOR；分别准备含复杂来源统计量（如非线性复合分）、缺失 interval_method/test_method 配置及独立单位数不足（n<最小门槛）的对比样本；步骤：1. 分别触发三类不满足推断条件的对比；2. 核查响应体与界面统计推断栏 | 预期：三类场景一律 Fail-Closed：置信区间与 p_value 严格保持 null，界面显式呈现降级原因（仅提供描述性配对表），绝不输出「统计显著提升」标识；禁副作用：严禁伪造置信区间、p 值或默认填充显著性阈值；严禁在无依据条件下输出因果/显著结论 | 待实测（原型已验） |
| `P09-AC13` | `F060` | P0 | B2 | V1.4-R1 §6.9 / F060 步骤6 | `P09-ACT-10` | 前置：分别以具备 P10 创建权的 EVALUATOR 与仅具只读权的 VIEWER 操作退化/未知样本；步骤：1. 在退化/未知分组选中样本并点击「转入 P10 问题诊断」；2. 核验 op037 载荷携带固定 snapshot_id、comparison_id 与证据引用；3. 切只读角色核验入口状态 | 预期：授权角色成功创建诊断草稿并返回 diagnosis_id，原对比快照与纳入统计保持不变；只读角色隐藏/禁用转诊断写入口，越权直调返 403；禁副作用：严禁改变原对比总体纳入规则或原快照结论；严禁未经诊断确认直接建外部缺陷 | 待实测（原型已验） |
| `P09-AC14` | `F061` | P0 | B2 | V1.4-R1 §6.9 / F061-AC2 / TC-P09-03 | `P09-ACT-11` | 前置：EVALUATOR；依次准备相对旧基线得分更高但存在：① 绝对强制 FAIL；② 关键指标 UNKNOWN；③ 必要人工复核未锁定；④ comparison_scope 越界/缺项 的 4 份候选快照；步骤：1. 分别对 4 份不合格快照发起基线晋升申请（op095）；2. 核验界面阻断说明、HTTP 错误码与快照状态 | 预期：4 类不合格快照均被硬阻断（返回唯一 422 及精确阻断原因，scope 越权返 403），明确提示「相对改善不能覆写绝对质量门槛」，原快照 FAIL 状态丝毫不变；禁副作用：严禁将绝对 FAIL 改写为 PASS；严禁为不合格快照创建基线候选或发布记录 | 待实测（原型已验） |
| `P09-AC15` | `F061` | P0 | B2 | V1.4-R1 §6.9 / TC-P09-03 / RG01 | `P09-ACT-11, P09-ACT-12` | 前置：EVALUATOR 与 QUALITY_REVIEWER；合格候选快照 + 重复晋升请求 + 通用基线资产伪造 P09 审批请求；步骤：1. 对合格快照提交基线晋升并再次提交同范围重复申请；2. 尝试通过通用基线发布接口伪造 P09 对比基线审批；3. 由独立审核人核验并批准发布基线版本 | 预期：首次经 RG01 生成唯一待审候选，重复申请严格去重不产生第二条待审候选（409）；伪造通用基线审批被 100% 拒收（403）；独立审核通过后复用 P01 门禁生成新 baseline_version_id 与明确 comparison_scope；禁副作用：严禁跨模块直写 P01 registry 表；严禁通用基线绕过 P09 对比门禁伪造审批 | 待实测（原型已验） |
| `P09-AC16` | `F061` | P0 | B2 | V1.4-R1 §6.9 / F061 权限与交接 | `P09-ACT-11, P09-ACT-12` | 前置：同一申请人账号（EVALUATOR）、仅具权限包配置权的平台管理员（SECURITY_ADMIN）、无审批权 VIEWER、独立 QUALITY_REVIEWER；步骤：1. 申请人尝试自批自己提交的基线候选；2. 切换至 SECURITY_ADMIN 尝试代批基线候选；3. 切换至独立 QUALITY_REVIEWER 执行审批 | 预期：申请人自批与 SECURITY_ADMIN 隐式代批均被严格拒收返唯一 403（前端隐藏/禁用审批写按钮且后端兜底拦截），仅独立授权的 QUALITY_REVIEWER/BUSINESS_OWNER 可完成审批；禁副作用：自批与管理员代批放行数严格为 0；严禁在拒绝后留下部分批准状态 | 待实测（原型已验） |
| `P09-AC17` | `F061` | P0 | B2 | TC-P09-03 / 事务原子性 | `P09-ACT-11, P09-ACT-12` | 前置：QUALITY_REVIEWER；① 注入审计落库失败故障；② 审批重放前撤销审核人当前项目审批授权；步骤：1. 注入审计失败并提交晋升或审批，回查候选列表、回执与数据库行；2. 撤销审核人权限后重放原审批 Idempotency-Key | 预期：审计写入失败返 503，候选记录与审批回执整事务原子回滚（残留数 = 0）；撤权后重放立即返 403 阻断，绝不放行发布或回显旧成功回执；禁副作用：审计失败后零脏候选、零脏回执；撤权后重放成功数严格为 0 | 待实测（原型已验） |
| `P09-AC18` | `F061` | P0 | B2 | V1.4-R1 §6.9 / F061-AC3 / TC-P09-03 | `P09-ACT-13` | 前置：BUSINESS_OWNER（有切换权）、VIEWER（无切换权）；已发布新基线 v2.0 与绑定旧默认基线 v1.0 的历史实验 EXP-HIST-01；步骤：1. 批准基线 v2.0 后确认旧默认 v1.0 尚未自动切换；2. 由无权用户尝试切换默认核验 403；3. 由 BUSINESS_OWNER 填写未来 effective_from 与理由提交切换；4. 回查历史实验 EXP-HIST-01 所引用基线 | 预期：批准基线与切换未来默认严格分步；无权用户切换返 403；切换生效后新任务默认指向 v2.0，历史实验 EXP-HIST-01 仍 100% 精确绑定旧基线 v1.0（漂移数 = 0）；并发切换冲突返 409 并列展示当前值与拟切换值；禁副作用：严禁批准基线时静默即时切换默认；严禁追溯改写任何历史实验或历史报告的基线引用 | 待实测（原型已验） |
| `P09-AC19` | `F060/F061` | P0 | B2 | 防呆守则 #1 与 #6 | `P09-ACT-14` | 前置：EVALUATOR；在演练台分别触发：① 202 ACK 异步晋升/复算作业；② 异步查询返回 FAILED；③ 注入 503 依赖故障并点击手动刷新；④ 推进至真正终态 SUCCEEDED；步骤：1. 提交异步写请求核查首帧状态色；2. 推进查询失败核查外部事实与核清/晋升状态；3. 注入 503 观察轮询标牌并点手动刷新核对 lastSyncAt；4. 恢复并推进至终态观察定时器 | 预期：202 ACK 必先呈琥珀色中间态（PENDING/QUEUED）禁显绿；查询 FAILED 外部事实严格保 UNKNOWN（绝不伴随「已全部核清/已晋升」），已终态对象禁重复无效提交；503 下标「503 故障暂停（非终态）」且手动刷新报错绝不推进 lastSyncAt；真正终态自动停轮询；禁副作用：严禁 202 误渲染绿终态；严禁 UNKNOWN 误标已核清；严禁 503 手动刷新伪推进同步时间 | 待实测（原型已验） |
| `P09-AC20` | `F059/F060` | P0 | B2 | TC-P09-04 + 防呆守则 #2 + FORCE RLS | `P09-ACT-01, P09-ACT-02, P09-ACT-05, P09-ACT-07` | 前置：EVALUATOR、VIEWER、PRJ-CAR 与 PRJ-ENT 双项目；在 EVALUATOR 触发 Toast、打开写弹窗、输入筛选词后立即 0ms 切换至 VIEWER 或异项目，并测双源之一撤权；步骤：1. 触发 Toast、打开弹窗并填写筛选输入后立即切换为低权 VIEWER；2. 检查旧 Toast、弹窗 DOM（title/body/foot）、筛选框、无权徽标与 KPI；3. 模拟双源之一权限撤销后查对比与重放回执；4. 跨项目直访异项目对比 ID | 预期：切角首帧执行 clearTransientUi()：旧 Toast 清零、弹窗关闭且 DOM 内容彻底置空、筛选输入复位、无权写入口与徽标隐藏、无权深链零数据收口；任一源撤权后查询与重放 100% 返 403/404 零泄露指标值；FORCE RLS 阻断跨项目串读；禁副作用：严禁切角残留高权 Toast/弹窗/筛选缓存；严禁撤权后泄露任一源指标明细 | 待实测（原型已验） |
| `P09-AC21` | `F061` | P0 | B2 | 防呆守则 #5 | `P09-ACT-11, P09-ACT-12, P09-ACT-13` | 前置：授权操作角色；依次打开页面上全部写弹窗；步骤：在每个写弹窗中分别输入：① 空字符串；② 负数 -99；③ 非整数 1.5；④ 过期版本号（小于当前 row_version），点击提交并核查作业表与回执计数 | 预期：空串/-99/非整数一律由共用 validateExpectedVersion() 返唯一 422 阻断，过期版本返唯一 409 阻断（绝不混写 422/409 双码），零创建异步作业与回执；禁副作用：不合法输入与过期版本创建作业/回执数严格为 0 | 待实测（原型已验） |
| `P09-AC22` | `F060` | P0 | B2 | 防呆守则 #3 | `P09-ACT-09` | 前置：EVALUATOR；在演练台分别注入：① 归属其他 comparison_id 的冲突记录；② 缺失 batch_id 的证据；③ 旧批次 batch_id 不匹配的证据；步骤：1. 注入跨 comparison_id 冲突记录核查当前对比摘要计数；2. 打开冲突核清弹窗分别提交缺 batch_id 与旧 batch_id 证据 | 预期：对比摘要严格按 comparison_id 过滤（跨对比记录展示数 = 0）；冲突核清强制校验 record.batch_id && evidence.batch_id && 严格相等，缺失或失配直接返唯一 422 阻断并禁用绕过按钮；禁副作用：跨对比串单数严格为 0；缺/异 batch_id 放行核清数严格为 0（严禁宽松空回退） | 待实测（原型已验） |
| `P09-AC23` | `F060/F061` | P0 | B2 | 防呆守则 #4 | `P09-ACT-14` | 前置：由 EVALUATOR 发起异步作业后，切换至非发起人角色（如 VIEWER 或其他未授权角色）尝试通过衍生入口或直调查看该作业回执；步骤：1. 以发起人查看作业列表与完成回执；2. 切换为无权角色核查列表隐藏状态，并触发直查该 job_id 回执 | 预期：列表隐藏他人私有作业；衍生入口与接口复用同一 canViewJob() 鉴权，无权一律返唯一 404 且响应与界面零泄漏 job_id 与 evidence_ref，已终态作业禁重发；禁副作用：无权角色泄露他人作业号或证据引用数严格为 0 | 待实测（原型已验） |
| `P09-AC24` | `F062/F063` | P1 | B1/P1/P2 | V1.4-R1 §6.9 / 批次 2 测试总表 §6.2 | `P09-ACT-15, P09-ACT-16` | 前置：EVALUATOR；核查 B1/B2 首批必要统计、F062 P1 延期范围及 F063 P2 未开放入口；步骤：1. 查看 FE11 分期边界页签对 B1 必要统计、F062（P1）与 F063（P2）的职责界定；2. 模拟调用未开放的 F063 批量实验入口 | 预期：页面诚实区分首批已交付能力与 P1/P2 延后项并给出既有替代路径（受控小批/F030）；未开放 F063 入口直达派发层精确返 503 CAPABILITY_UNAVAILABLE（未认证先返 401，禁以 422 替代）；禁副作用：未开放 P2 入口产生业务落库、预算扣减或租约申请数严格为 0 | 待实测（原型已验） |
