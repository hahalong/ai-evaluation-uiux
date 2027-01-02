# P03 模型评测（AIEV-6 · V1.1）细化 PRD

> 文档版本：`V1.1`（R2 闭环修订版 · 保持 `docs/p03-v1.0/` 与 `dist/p03-v1.0/` 稳定路径）  
> 配套交付：高保真交互原型 `dist/p03-v1.0/index.html` · 离线可检索图文 PRD `dist/p03-v1.0/prd-v1.0.html` · 操作与验收单一真源 CSV `docs/p03-v1.0/P03_V1.0_operations.csv` 与 `P03_V1.0_acceptance.csv`

## 1. 模块定位与核心设计概览

### 1.1 本模块主要解决什么问题

在大模型与车载/企业垂类模型迭代过程中，研发与业务团队常常陷入四类典型误区：把“接口能调通”当成“模型适合当前任务”，把“在训练集或校准集上刷出的高分”当成“真实独立效果”，把“量化提速”用来掩盖“核心业务正确率崩溃”，或者用“云端模拟器跑出的延迟”替代“车端实机部署达标”。

P03 模型评测模块将 **模型接入自测** （F029）、**首期领域指标与测试套件** （F031）、**七类专业套件扩展门控** （F032）、**批量评测执行与恢复对账** （F030）以及 **版本/微调/量化与端侧实机对照** （F033）串成一条可追溯、可复现的闭环主链，确保每一份对外结论都能明确回答三个业务问题：

1. **能不能测、靠不靠谱**：真实交付产物的构建摘要（`dependencies.build_sha256`）或受控黑盒声明（`blackbox_declaration`）、运行参数、适配器和协议是否冻结且经已知样本实证匹配当前任务，杜绝只填一个服务 URL 就盲跑评测。
2. **效果真不真实、账目平不平**：大批量同步、批量与 SSE 流式推理执行中，封存参考真值（`reference.item`）绝不外发给模型；技术重试按失败 `trial` 数增加尝试次数（`attempt`），绝不篡改计划试验单位（`trial`）或统计样本数 `n`；漏样本、冲突回传、上游用量缺失全部明账暴露，存在未决分片或未清缺口时绝不允许进入终态 `COMPLETED` 或提前亮绿通过。
3. **迭代划不划算、端侧跑不跑得动**：微调版本必须同时展示目标任务收益与既有能力退化；量化提速绝不抵消质量强制失败；量化与硬件同时变化必标部分可比（`PARTIAL`）；目标实机采集发生中断或复原失败时，运行态将部署必测项标未验证（`UNVERIFIED`），设备池独立转入隔离态（`QUARANTINED`），绝不用云端仿真数据顶替实机验收。

### 1.2 在整个系统中的位置与跨模块关系

P03 处于 AI 评测平台的 **核心评测对象执行层**，全面复用现行 PG17 物理表与 OpenAPI 3.1.0 公共合同（零新增 DDL），向上复用公共资产与身份治理，向下衔接调度执行器与受控设备，向右向评分、对比与报告输出不可变事实，不越界改写任何他模块主表：

- **上游依赖** （P01 / P13 / P14）：从 P01 资产管理只读引用已发布精确版本的数据集、用例、指标定义、评分资格和对象版本（`op003/012/013/068/069/071/148/180`），不在 P03 内复制上游写表单；严格遵循 P13 现行角色真源（`TECHNICAL`、`EVALUATOR`、`EVALUATION_OWNER`、`BUSINESS`、`SECURITY_ADMIN` 及仅持项目只读范围的无写访客）与人员级职责分离（SoD），车载与企业项目默认隔离；启动冻结前调用 P14 预算用量（`op063`）与受控设备资源池守卫（`op064`）。
- **核心编排与执行** （P02 / P03 执行内核）：通过 P02 编排受理需求、保存方案、预检、冻结启动、取消与检查点恢复（`op015/018/019/022/023/024/072`），由 `PL02 ModelPlanner` 展开冻结计划，经签名 Worker 调起 `EX01 ModelExecutor`、`OC01–OC06 OpenCompassExecutionAdapter` 及 `EX09 DeviceMeasurementCollector` 完成推理和端侧 `DeviceMeasurement` 采样。
- **下游消费与运维协同** （P06 / P08 / P09 / P15）：原始输出与设备测量证据经 `op053/054` 落入 `evidence.record` / `evidence.file_object`，由 P06 Worker 经严格 `INTERNAL_HTTP`（`WORKER_ONLY`）的 `op055` 独读 `reference.item` 封存参考完成独立评分；前端与 P09/P08 结果移交一律通过 `PUBLIC_HTTP` 的 `op033` / `op036` / `op120` / `op034` 只读消费 `results.snapshot` / `results.comparison` / `results.report`；运维工单申请走 `op044`（`kind=RECOVERY_REQUEST`，不直接执行恢复），高危隔离告警结案走 `op144` 闭集契约。

```mermaid
flowchart LR
  subgraph UI["前端工作台（4 大页签 · 现行 P13 角色真源与项目隔离）"]
    T1["F029 接入验证与任务匹配"]
    T2["F031/F032 领域套件与扩展"]
    T3["F030 批量评测与恢复对账"]
    T4["F033 版本量化与端侧实机"]
  end
  subgraph UP["上游底座（只读引用与配额守卫）"]
    P01["P01 资产与对象注册 op003/012/013/071/148/180"]
    P13["P13 身份会话与现行角色包 op001"]
    P14["P14 预算用量 op063 与受控设备 op064"]
  end
  subgraph CORE["P03 核心编排与执行引擎（AIEV-6 · V1.1）"]
    PLAN["PL02 ModelPlanner / hosting_tier / 冻结清单"]
    EXEC["EX01 ModelExecutor / OC01-06 / EX09 DeviceMeasurement"]
  end
  subgraph DOWN["下游消费与运维协同"]
    P06["P06 评分 Worker（INTERNAL_HTTP op055 独读参考）"]
    P09["P09 实验对比 & P08 报告（PUBLIC_HTTP op033/036/120/034）"]
    P15["P15 运维工单 op044 & 高危告警 op144"]
  end
  UI --> CORE
  UP --> CORE
  CORE --> DOWN
```

> 图 1｜P03 系统位置、P13 角色职责与跨模块装配图（离线 HTML 版见内嵌高清矢量 SVG，支持点击与键盘放大查看）

### 1.3 核心设计简要介绍

本模块围绕真实模型评测全链路设计了六条核心机制，既零新增 DDL，又确保业务红线与现行公共合同严丝合缝：

1. **分级准入与不可变产物指纹强绑定**：对齐现行 `op012Request` 闭集，按 `hosting_tier` 清晰划分 **自托管模型** （`SELF_HOSTED`，必填 `dependencies.build_sha256` 64 位十六进制摘要及 `dependencies` 内的 `artifact_bundle_manifest` / `lineage`）与 **受控托管黑盒模型** （`MANAGED_BLACKBOX`，必填含 4 个子字段的 `blackbox_declaration`，且严禁传入 `build_sha256` 违例返 `422 BLACKBOX_BUILD_DIGEST_FORBIDDEN`）。因 `registry.object_version` 挂 `immutable_record` 触发器，仅 URL 缺摘要草稿暂存在前端或方案草稿态（或作为缺摘要不可变版本在 `op019` 预检硬拦冻结返 `422 BUILD_DIGEST_REQUIRED`），补齐摘要后必须经 `op012` 登记新 `object_version_id`。
2. **套件映射 `AssetPayload_suite`、三类夹具校验与不可变双签**：F031 套件归口 P01 `asset`（`kind="suite"`），显式映射 `suite_spec` / `metric_bindings` / `denominator_rule` 至现行 `AssetPayload_suite`，并通过归口路径 `POST /api/v1/asset-versions/{id}/fixture-validations`（复用 `access.operation_job` + `evidence.record`，零新表）跑通正例、反例、缺必要记录三类夹具及事件无事件暴露量分母校验。由 `EVALUATOR` 技术确认与 `BUSINESS` 异账号业务批准共同发布；已发布 `PUBLISHED` 套件在全角色下隐藏所有写按钮，仅保留「基于此版本创建新草稿」，直调写接口返 `409 SUITE_ALREADY_PUBLISHED`。
3. **封存参考硬隔离、内部/公开边界分离与 SSE 规范化解析**：发往被测模型的载荷严格剥离封存参考真值（`reference.item`），探测注入返 `403 SEALED_REFERENCE_FORBIDDEN`；`op055` 严格限定为 `INTERNAL_HTTP`（`WORKER_ONLY`）仅由 P06 评分 Worker 调用，前端结果与对比移交一律使用 `PUBLIC_HTTP` 的 `op033` / `op036` / `op120` / `op034`。SSE 流式输出提取 `text`、`finish_reason`、`structured`，100% 剔除 `provider_debug`，以向后兼容可选扩展字段分离 `reasoning` 与记录 `ttft_ms` / `stream_total_latency_ms`；上游 `usage=0` 或缺失显式标 `UPSTREAM_USAGE_UNAVAILABLE` 并与 P14 `op063` 的 `pricing_state: UNPRICED` 对齐语义，绝不虚报 ¥0。
4. **试验单位与技术重试彻底分离、单一恢复入口与 R3 终态守卫**：计划 `trial` 之和严格等于冻结数（如 S1=60 + S2=60 = 120，错答样例 Q3 作为 S1 内样本行不额外膨胀分片数）。技术失败分片统一通过 `op024`（`POST /api/v1/runtime-checkpoints/{id}:resume`）恢复（`op044` 仅用于向 P15 提交运维待办工单 `RECOVERY_REQUEST`，不直接执行恢复），成功恢复按失败 `trial` 数追加 `attempt` 并清零对应漏样本缺口，计划 `trial` 与 `n` 绝对不变。存在未决分片或未清缺口时，推进 `COMPLETED` 必被 R3 守卫拦截返 `409 SNAPSHOT_SCORING_INCOMPLETE`；进入终态 `COMPLETED` / `CANCELLED` 后所有写入口禁用。
5. **双项目版本对照、端侧 `DeviceMeasurement` 与闭集 `op144` 结案**：车载与企业项目均开放 F033 版本/微调/量化对照，无受控物理设备的项目（如 `PRJ-ENT`）仅将端侧设备区显示为空态且按项目隔离存储绝不残留他项目 DOM。端侧实机复用现行 `DeviceMeasurement` 逐指标模型（Δ4 仅评估向 `collection_mode` 追加可选值 `BENCH`）；测量中断时运行态仅标部署项 `UNVERIFIED`，设备池独立转入 `QUARANTINED`。高危告警结案严格遵循闭集 `op144Request`（`expected_version` + 必填 `reason` + `resolution_evidence_refs`），服务端凭据链核验双侧批次不匹配返 `422 EVIDENCE_NOT_RELATED`，结案后界面明确指引须经 P14-2 T8 独立复位核验解锁设备。
6. **正交双维度状态机与全链路真实交互防呆**：状态机 A 明确拆为正交的 `availability`（`ACTIVE` / `RETIRED`，仅由已生效 `op180` 控制且 `VALIDATING` 期间禁止停用）与 `match_status`（`DRAFT` / `VALIDATING` / `MATCHED` / `FAILED` / `UNKNOWN`），停用再恢复绝不篡改 `match_status`；业务主屏彻底去除全部演示性“尝试 / 注入 / (4xx)”按钮并补齐 5 大真实业务表单/弹窗；`canViewJob()` 在列表渲染阶段同步执行确保无权角色 DOM 零 `op_job_` 残留；全写弹窗共用严格无规范化正则 `/^[1-9]\d*$/` 校验 `expected_version` 并满足焦点管理与 `Esc` 回焦；`503` 期间全部 4 页签所有写操作统一 Fail-Closed。

### 1.4 术语、代号与平台简称速查表

| 编号 | 术语 / 代号 / 简称 | 中文释义与白话说明 |
|---|---|---|
| 1 | `trial` | **计划试验单位**：任务冻结时按“样本 × 变体 × 计划重复次数”锁定好的正式评测槽位；技术故障重试绝不改变计划 `trial` 总数。 |
| 2 | `attempt` | **技术执行尝试**：某个 `trial` 在后台真正跑起来的一次执行记录；分片超时恢复按失败 `trial` 数在原 `trial` 下追加新 `attempt`。 |
| 3 | `object_version_id` | **模型对象精确版本 ID**：标识某一次交付的具体模型版本；因 `registry.object_version` 挂 `immutable_record` 触发器不可原地改写，补摘要或改依赖必须生成新版本。 |
| 4 | `dependencies.build_sha256` | **自托管构建/权重 64 位十六进制摘要**：`SELF_HOSTED` 模型冻结前必填指纹；`MANAGED_BLACKBOX` 严禁传入（违例返 `422 BLACKBOX_BUILD_DIGEST_FORBIDDEN`）。 |
| 5 | `hosting_tier` | **模型分级准入档位**：对齐现行 `op012` 的 `SELF_HOSTED`（自托管）与 `MANAGED_BLACKBOX`（受控托管黑盒）二选一枚举。 |
| 6 | `blackbox_declaration` | **黑盒模型声明对象**：`MANAGED_BLACKBOX` 必填的 4 子字段结构（`version_or_window`、`non_reproducible_reason`、`approval_ref`、`observation_level`）。 |
| 7 | `artifact_bundle_manifest` | **产物包清单**：在 `op012Request.dependencies` 内声明的版本化清单（Δ1 最小增量，零 DDL），固定权重、词表、前后处理与运行时哈希。 |
| 8 | `op180` / `op071` | **已生效对象版本停用与恢复接口**：`POST /api/v1/objects/{id}/availability`（`RETIRE`/`RESTORE`、`ACTIVE`/`RETIRED`、`impact_hash`、`confirmed: true`、SoD 禁自审）与 `GET /api/v1/objects/{id}?view=impact`。 |
| 9 | `AssetPayload_suite` | **套件资产载荷闭集**：P01 `asset`（`kind="suite"`）标准结构，含 `asset_refs`、`applicable_objects`、`default_scoring_rules`、`override_policy`、`business_scope`。 |
| 10 | `TTFT`（`ttft_ms`） | **首字延迟**：SSE 流式推理从发出请求到收到首个有效分片的毫秒耗时（向后兼容证据载荷可选扩展字段）。 |
| 11 | `reasoning` | **推理思维链内容**：推理模型输出最终答案前的思考过程，规范化内核以向后兼容可选扩展字段将其与正文 `text` 分离保存。 |
| 12 | `UPSTREAM_USAGE_UNAVAILABLE` | **上游用量不可用标记**：上游未返回 Token 用量或返回无效 `0` 时写入的显式状态，语义对齐 P14 `op063` 的 `pricing_state: UNPRICED`，防止虚报 ¥0 费用。 |
| 13 | `independent_group` | **统计独立组**：把高度相关的样本（如相邻帧或同一行程）归为一个统计单位，防止重复计数虚高显著性。 |
| 14 | `Fencing`（`fencing_epoch`） | **防脑裂围栏代次**：Worker 租约的单调递增代数凭证，过期凭证被后端 `409 STALE_FENCING_EPOCH` 拒写。 |
| 15 | `provider_debug` | **厂商调试冗余字段**：上游非标准调试追踪字段；规范化解析时 100% 剔除，不得污染标准输出。 |
| 16 | `evidence.file_object` | **大产物有界落盘物理表**：超大流式日志、报告或设备测量原始文件的对象存储索引与 SHA-256 校验记录。 |
| 17 | `PARTIAL` | **部分可比结论**：对比时除模型算法外还同时更换硬件、运行时或解析器时自动标注的可比等级与归因限制。 |
| 18 | `UNVERIFIED` | **部署必测项未验证状态**：端侧实机测量中断或复原失败时的运行态部署结论（与设备池隔离态解耦），绝不用仿真替代通过。 |
| 19 | `QUARANTINED` | **受控设备隔离态**：P14-2 受控设备池独立维护的冻结态；高危告警结案不自动解锁，须经 P14-2 T8 独立复位核验解锁。 |
| 20 | `isolation_id` | **隔离批次号**：设备每次进入隔离态生成的唯一批次标识（服务端按 `alert.source_event_id == record.actual.event_id == audit.payload.event_id` 强验，不匹配返 `422 EVIDENCE_NOT_RELATED`）。 |
| 21 | `reference.item` | **封存参考真值密区**：标准答案或真值标注物理表，仅允许 P06 Worker 经 `INTERNAL_HTTP op055` 独读，严禁外发模型或暴露前端。 |
| 22 | `EX01` | **ModelExecutor 模型执行器**：平台统一模型推理执行组件，覆盖同步、批量与 SSE 流式调用及输出规范化。 |
| 23 | `EX09` / `DeviceMeasurement` | **端侧采集器与现行逐指标测量模型**：按 `measurement_kind`（`COLD_LATENCY`/`HOT_LATENCY`/`THROUGHPUT`/`MEMORY`/`POWER`/`DROPPED_FRAMES`/`FPS`）、`availability`、`collection_mode`（`REAL_DEVICE`/`SIMULATION`/`OFFLINE` + Δ4 可选 `BENCH`）与只读 `raw_file_id` 采集实机指标。 |
| 24 | `PL02` | **ModelPlanner 模型方案编排器**：在 `op019` 预检与 `op022` 冻结阶段核验停用态、摘要、训练重叠、配额与对照可比性。 |
| 25 | `OC01–OC06` | **OpenCompass 执行适配器**：对接 OpenCompass 评测框架的六段式标准接口（准备、提交、查询、取消、取产物、清理）。 |
| 26 | `op024` vs `op044` | **分片检查点恢复 vs 运维工单**：分片/检查点恢复统一由 `EVALUATOR` 调用 `op024`（`/api/v1/runtime-checkpoints/{id}:resume`）；`op044`（`kind=RECOVERY_REQUEST`）仅创建 P15 运维待办，不直接执行恢复。 |
| 27 | `op033/036/120/034` | **公开结果与对比移交接口** （`PUBLIC_HTTP`）：分别读取 `results.snapshot`、创建/查询 `results.comparison`、生成 `results.report`，严格与 `INTERNAL_HTTP op055` 隔离。 |
| 28 | `canViewJob()` | **异步作业同源鉴权函数**：列表渲染与回执详情共同调用；无权角色 DOM 零输出 `op_job_`，直接查回执返 `404 OPERATION_NOT_FOUND` 零泄漏。 |
| 29 | `expected_version` | **乐观锁期望版本号**：全写弹窗共用原始串严格正则 `/^[1-9]\d*$/`（不做前后空白或前导零规范化，`"03"`、`" 3 "`、`"+3"`、`"0"`、`"-99"`、`"1.5"` 均返 `422 INVALID_EXPECTED_VERSION`；过期正整数返 `409 VERSION_CONFLICT`）。 |
| 30 | `results.snapshot` | **只读结果快照物理表**：P06 评分与对账完成后产出的不可变结果视图，经 `PUBLIC_HTTP` 移交 P09 实验对比和 P08 报告。 |

---

## 2. 角色职责、权限边界与对象准入规范

### 2.1 现行 P13 角色真源权限矩阵

车载项目（`PRJ-CAR`）与企业项目（`PRJ-ENT`）的数据、模型对象、套件、设备与报告默认严格隔离。本模块完全对齐平台 P13 `policy.membership` 现行角色词汇（零自造角色编码），所有业务岗位职责均映射至真实系统角色，并遵守人员级 SoD 约束：

| 业务动作 / 页面能力 | `EVALUATOR` 评测负责人 | `EVALUATION_OWNER` 评测归口负责人 | `TECHNICAL` 技术/设备运维负责人 | `BUSINESS` 业务负责人 | `SECURITY_ADMIN` 安全管理员 | 只读访客（项目只读范围，无写角色） |
|---|---|---|---|---|---|---|
| 登记模型版本、摘要、血缘与接入配置（`op012/013`） | 允许（授权项目） | 只读查看 | **主责允许** （提交不可变版本与产物清单） | 只读查看 | 只读查看 | 只读查看（禁写 `403`） |
| 发起已知样本自测与查看本人作业回执（`op014/045`） | **主责允许** （他人回执 `404`） | 只读审阅（他人回执 `404`） | 可配接入，不可自报正式匹配通过（他人回执 `404`） | 只读查看（他人回执 `404`） | 只读审计（他人回执 `404`） | 只读查看（禁测 `403` · 回执 `404` · DOM 零 `op_job_`） |
| 对象版本停用与恢复（`op180` + `op071?view=impact`） | 禁止（`403`） | **主责允许** （需 `object.retire/restore` grant + 人员级 SoD 禁自审） | **严格禁止自审** （对象技术负责人调用返 `403 INDEPENDENCE_REQUIRED`） | 禁止（`403`） | **主责允许** （需显式 grant + SoD） | 禁止（`403`） |
| 装配领域套件与运行夹具校验（`F031` / Δ3） | **主责允许** | 只读审阅 | 只读查看 | 审阅业务口径 | 只读查看 | 只读查看（禁写 `403`） |
| 套件双人确认与发布（`op006/007`） | 提交 **技术确认** （不可兼做同版业务批准） | 只读查看 | 禁止发布（`403`） | 提交 **业务批准** 并发布（强制异账号 `role=BUSINESS`） | 禁止发布（`403`） | 禁止发布（`403`） |
| 新建批量评测、预检、冻结、恢复与取消（`F030` / `op015-024`） | **主责允许** （`op024` 恢复 · `op023` 取消 · 错答禁恢复） | 只读督导 | 协助排障（可查设备关联事件） | 授权结果范围只读审阅 | 审计只读 | 只读查看（禁写 `403`） |
| 版本/设备对照装配（`F033` · 双项目均开放） | **主责允许** （CAR 含实机 · ENT 含版本对照与空设备区） | 只读审阅 | 提供量化/端侧产物与实机窗口 | 确认容差与验收门槛 | 只读审阅 | 只读查看（禁写 `403`） |
| 受控设备复位与高危隔离告警结案（`op044(RESET)` / `op144`） | 只读查看（不结案隔离告警） | 只读查看 | **主责允许** （按 P14-2/P15-2 现行授权，提交闭集 `op144Request`） | 只读查看 | **主责允许** （与 `TECHNICAL` 同享 `op144` 授权） | 只读查看（禁写 `403`） |

> 业务岗位映射说明：原草案中的“模型技术负责人”与“设备运维负责人”作为业务岗位职责标签均归口现行 P13 角色 `TECHNICAL`（对象版本停用恢复的独立审批归口 `EVALUATION_OWNER` / `SECURITY_ADMIN`）；“业务负责人”归口 `BUSINESS`；“只读访客”表示仅持项目只读范围授权、无任何写角色的成员。

### 2.2 模型分级准入与不可变版本规范（对齐现行 `op012` / 迁移 `0021`）

`op012Request` 为闭集（`additionalProperties: false`），且物理表 `registry.object_version` 挂 `immutable_record BEFORE UPDATE OR DELETE` 触发器（不存在原地修改草稿行）。P03 严格按 `hosting_tier` 执行两档准入：

| `hosting_tier` 档位 | 适用模型形态 | 现行 `op012` 必填与扩展字段 | 缺项与违例阻断规则 |
|---|---|---|---|
| `SELF_HOSTED`（自托管模型） | 容器镜像、权重文件包、可执行程序包、端侧 SDK / 车机量化包 | ① `dependencies.build_sha256`（64 位十六进制 SHA-256）；② Δ1 可选扩展 `dependencies.artifact_bundle_manifest` 与 `dependencies.lineage`（零 DDL）；③ 端侧形态通过 `DeviceMeasurement.collection_mode` 独立记录 | 仅填推理服务 URL 缺 `build_sha256` 时，可在前端/方案草稿态暂存或登记无摘要不可变版本，但进入 `op019` 预检与冻结严格阻断返 `422 BUILD_DIGEST_REQUIRED`；补齐摘要后必须经 `op012` 登记新 `object_version_id` |
| `MANAGED_BLACKBOX`（受控托管黑盒） | 经安全审批的外部供应商 API、平台受控网关模型服务 | ① 必填 `blackbox_declaration`（4 必填子字段：`version_or_window`、`non_reproducible_reason`、`approval_ref`、`observation_level`）；② 受控端点引用 `endpoint_ref` 与密钥库引用 `credential_ref`（零明文） | **严禁**传入 `dependencies.build_sha256`（违例返 `422 BLACKBOX_BUILD_DIGEST_FORBIDDEN`）；未获准供应商 API 或无出网授权调用自测立即拒绝返 `403 VENDOR_EGRESS_DENIED`，零降级放行 |

### 2.3 核心对象正交双状态机与唯一合法迁移矩阵

P03 彻底分离对象版本层的 **状态机 A** （拆为两个正交维度：A1 可用性 `availability` × A2 匹配资格 `match_status`）与运行任务层的 **状态机 B** （运行态与设备池 `QUARANTINED` 隔离态解耦），避免停用恢复绕过自测或把设备状态混入运行态。

```mermaid
stateDiagram-v2
  state "状态机 A1：可用性（仅 op180 控制，与 A2 正交）" as A1 {
    [*] --> ACTIVE
    ACTIVE --> RETIRED : A1-1 op180 RETIRE（VALIDATING 禁停 409 · SoD 403）
    RETIRED --> ACTIVE : A1-2 op180 RESTORE（严格保持原 match_status）
  }
  state "状态机 A2：任务匹配资格（op014 控制）" as A2 {
    [*] --> DRAFT
    DRAFT --> VALIDATING : M1 op014(202 ACK)
    VALIDATING --> MATCHED : M2 连通/Schema/任务三项通过
    VALIDATING --> FAILED : M3a Schema 失配或 504 超时
    VALIDATING --> UNKNOWN : M3b 查询失败（禁误判通过）
    FAILED --> DRAFT : M6 修订配置追加新自测
    UNKNOWN --> DRAFT : M6 核查后追加新自测
    MATCHED --> DRAFT : M7 合法参数指纹变更重置重测
  }
  state "状态机 B：批量评测运行态（与设备 QUARANTINED 解耦）" as B {
    [*] --> FROZEN
    FROZEN --> RUNNING : R1 op022 冻结启动
    RUNNING --> SCORING : R2 产出入库
    SCORING --> COMPLETED : R3 全量归账终态（有缺口 409）
    RUNNING --> FAILED_RUN : R7a 执行层致命失败
    RUNNING --> UNVERIFIED_DEPLOY : R7b EX09 中断仅标部署项未验证
    RUNNING --> RECOVERY_QUEUED : R4 op024 分片恢复(202)
    RECOVERY_QUEUED --> RUNNING : R5 按失败数增 attempt 续跑
    RUNNING --> CANCEL_REQUESTED : R6a op023 取消(202)
    CANCEL_REQUESTED --> CANCELLED : R6b 外部核清终态
    CANCEL_REQUESTED --> CANCEL_UNKNOWN : R6c 查询失败保 UNKNOWN
    CANCEL_UNKNOWN --> CANCEL_REQUESTED : R6d 重新核清或重新取消（禁恢复/派发新 attempt）
  }
```

> 图 2｜P03 核心对象正交状态机 A1/A2 与运行状态机 B（离线 HTML 版见高清矢量 SVG）

| 迁移 ID | 所属维度 | 源状态 → 目标状态 | 触发接口与现行角色 | 前置守卫条件 | 唯一错误码（违规拒收） | 原子写入与副作用 |
|---|---|---|---|---|---|---|
| `A1-1` | 状态机 A1 可用性 | `ACTIVE` → `RETIRED` | `op180`（`EVALUATION_OWNER` / `SECURITY_ADMIN` + `object.retire` grant） | 先判角色授权（非授权角色返 `403 ROLE_FORBIDDEN`），再判人员级 SoD 禁自审、`match_status != VALIDATING`、闭集含 `impact_hash` + `confirmed: true` + `reason` + 严格 `expected_version` | `403 ROLE_FORBIDDEN` / `403 INDEPENDENCE_REQUIRED` / `409 OBJECT_VERSION_VALIDATING` / `422 INVALID_EXPECTED_VERSION` / `409 VERSION_CONFLICT` | 写 `registry.object_version_availability`，新预检返 `409 OBJECT_VERSION_RETIRED`，不改 `match_status` |
| `A1-2` | 状态机 A1 可用性 | `RETIRED` → `ACTIVE` | `op180`（`EVALUATION_OWNER` / `SECURITY_ADMIN` + `object.restore` grant） | 先判角色授权再判人员级 SoD、`impact_hash` + `confirmed: true` + `reason` + 严格 `expected_version` | `403 ROLE_FORBIDDEN` / `403 INDEPENDENCE_REQUIRED` / `422 INVALID_EXPECTED_VERSION` / `409 VERSION_CONFLICT` | 仅将 `availability` 恢复为 `ACTIVE`，**严格保留原 `match_status` 不变** （如 `DRAFT` 仍为 `DRAFT`，绝不绕过自测） |
| `M1` | 状态机 A2 匹配态 | `DRAFT` → `VALIDATING` | `op014`（`EVALUATOR`） | 供应商出网获批、无未绑定参数覆盖、未停用 | `403 VENDOR_EGRESS_DENIED` / `422 UNBOUND_PARAMETER_OVERRIDE` | 返回 `202 ACK` 琥珀中间态，经 `execution` 调 `registry` Port 写 `registry.validation` |
| `M2` | 状态机 A2 匹配态 | `VALIDATING` → `MATCHED` | Worker 自测回执 | 连通性、Schema、任务能力三项各自独立通过 | `504 SELF_TEST_TIMEOUT` | 绑定当前 `param_fingerprint` 与 `task_type_code` 通过结论 |
| `M3a/M3b` | 状态机 A2 匹配态 | `VALIDATING` → `FAILED` / `UNKNOWN` | Schema 失败、504 超时或查询失败 | 异常回执或查询失败 | `504 SELF_TEST_TIMEOUT` / `503 DEPENDENCY_UNAVAILABLE` | 追加历史记录不覆盖前次失败；查询失败保 `UNKNOWN` 绝不误判通过 |
| `M6/M7` | 状态机 A2 匹配态 | `FAILED/UNKNOWN/MATCHED` → `DRAFT` | `op013`（`TECHNICAL` / `EVALUATOR`） | 修订适配或变更合法参数（`param_fingerprint` 改变） | `422 UNBOUND_PARAMETER_OVERRIDE` | 合法参数变更自动失效旧 `MATCHED` 状态，要求按新指纹重新自测 |
| `R1` | 状态机 B 运行态 | `FROZEN` → `RUNNING` | `op022`（`EVALUATOR`） | `op019` 预检零阻塞（非 `RETIRED`、有 `build_sha256`、无训练重叠、已 `MATCHED`、配额与窗口就绪） | `409 OBJECT_VERSION_RETIRED` / `422 BUILD_DIGEST_REQUIRED` / `422 DATA_LEAKAGE_OVERLAP` | 原子写 `workflow.run` 与 `workflow.trial`，开启 5–10s 轮询 |
| `R2` | 状态机 B 运行态 | `RUNNING` → `SCORING` | `op088/op106`（签名 Worker） | 分片规范化输出落 `evidence.record` 与 `dispatch.attempt_completion` | `409 STALE_FENCING_EPOCH` / `409 DUPLICATE_OUTPUT_CONFLICT` | 触发 P06 Worker 独读 `op055(INTERNAL_HTTP)` 评分；未评完禁判 `PASS` |
| `R3` | 状态机 B 运行态 | `SCORING` → `COMPLETED` | P06 评分回执 + 对账闭环 | **全部分片非超时/非恢复中且漏样本与冲突缺口全清零** | `409 SNAPSHOT_SCORING_INCOMPLETE`（附缺口清单） | 产出 `results.snapshot`，自动停轮询并禁用恢复/取消入口 |
| `R4/R5` | 状态机 B 运行态 | `RUNNING` ↔ `RECOVERY_QUEUED` | `op024`（`EVALUATOR` / 任务 Owner） | 仅限技术失败分片（错答拒收）、非终态且非 `CANCEL_REQUESTED`/`CANCEL_UNKNOWN`、严格 `expected_version` | `409 QUALITY_ERROR_NOT_RECOVERABLE` / `409 RUN_ALREADY_TERMINAL` / `409 RUN_CANCEL_IN_PROGRESS_OR_UNKNOWN` / `422 INVALID_EXPECTED_VERSION` | 返 `202 ACK` 琥珀态；按失败 `trial` 数追加 `attempt` 并清对应漏样，计划 `trial` 与 `n` 不变 |
| `R6a/b/c/d` | 状态机 B 运行态 | `RUNNING` → `CANCEL_REQUESTED` → `CANCELLED` / `CANCEL_UNKNOWN` → `CANCEL_REQUESTED` | `op023`（`EVALUATOR`） | 非终态、严格 `expected_version`；`CANCEL_UNKNOWN` 下仅允许重新核清或重新取消，严禁恢复与派发新 `attempt` | `409 VERSION_CONFLICT` / `409 RUN_ALREADY_TERMINAL` / `409 RUN_CANCEL_IN_PROGRESS_OR_UNKNOWN` | `202` 必先显 `CANCEL_REQUESTED`；核清成功入终态 `CANCELLED` 停轮询禁写，查询失败入 `CANCEL_UNKNOWN` 暂停轮询并禁恢复，可重新调用 `op023` 复查直到终态 |
| `R7a/b` | 状态机 B 运行态 | `RUNNING` → `FAILED` / 部署项 `UNVERIFIED` | `EX01` 致命失败或 `EX09` 实机中断 | 执行崩溃或端侧采集中断/复原失败 | `503 DEVICE_MEASUREMENT_INTERRUPTED` | 运行态仅标 `FAILED` 或部署必测项 `UNVERIFIED`；设备池经 `op064` **独立**将设备置 `QUARANTINED`（二者解耦） |

---

## 3. 端到端核心业务场景与五泳道细粒度流程图（S1–S4）

### 3.1 S1 / S2：模型接入验证、血缘核验与领域套件双人确认发布

典型用户旅程：当模型团队交付新版本时，`TECHNICAL` 通过真实登记表单调用 `op012` 注册不可变 `object_version_id`（按 `hosting_tier` 填写 `dependencies.build_sha256` 或 `blackbox_declaration`）并配置接入参数；`EVALUATOR` 发起已知样本自测（`op014`），在回执中逐项核对连通性、Schema 与任务能力三项独立结论及可展开原始输出，且多次自测追加保留历史失败记录。随后在 F031 通过真实装配表单映射 `AssetPayload_suite`，经 `/api/v1/asset-versions/{id}/fixture-validations` 跑通正/反/缺记录三类夹具，再由 `EVALUATOR` 技术确认与 `BUSINESS` 异账号业务批准发布为不可变 `PUBLISHED` 版本。

```mermaid
sequenceDiagram
  autonumber
  participant TB as TECHNICAL/BUSINESS
  participant EV as EVALUATOR/前端
  participant API as API编排与鉴权
  participant EX as 执行器/校验器
  participant DB as PG17/外部模型
  TB->>API: op012 提交不可变模型版本（hosting_tier / build_sha256 / blackbox_declaration）
  API->>DB: 黑盒禁摘要(422) / 缺摘要预检拦冻结(422)，写 registry.object_version
  EV->>API: op014 发起已知样本自测（返 202 琥珀态 VALIDATING）
  API->>EX: 出网白名单(403)与冻结参数(422)校验通过后下发 EX01
  EX->>DB: 实调受控端点（零 reference.item），写 registry.validation 追加历史
  EV->>API: 装配 F031 套件草稿（映射 AssetPayload_suite，仅选 P01 PUBLISHED）
  API->>EX: 核验事件暴露量分母(422)并走 /asset-versions/{id}/fixture-validations
  EV->>API: op006 账号 A 提交技术确认
  TB->>API: op006 异账号 B（BUSINESS）提交业务批准（同号 403 / PUBLISHED 409）
  API->>DB: op007 发布不可变版本（registry.asset_release）
```

> 图 3｜五泳道细粒度流程图（上篇）— F029 接入验证与 F031 套件双人确认发布（离线 HTML 版见五泳道矢量 SVG）

### 3.2 S3：模型批量评测冻结启动、SSE 流式规范化解析与恢复对账

典型用户旅程：`EVALUATOR` 通过真实「新建批量评测与预检」弹窗选定模型版本、已发布套件、用途与数据集，点击 `op019` 预检拦截停用版本（`409 OBJECT_VERSION_RETIRED`）、缺摘要（`422 BUILD_DIGEST_REQUIRED`）或训练重叠（`422 DATA_LEAKAGE_OVERLAP`），全部通过后经 `op022` 冻结启动。后台 Worker 通过 `EX01` / `OC01–OC06` 推理落盘 `evidence.record` 与 `dispatch.attempt_completion`；超时分片统一由 `EVALUATOR` 调 `op024` 恢复（仅按失败 `trial` 数追加 `attempt` 并清漏样），取消任务走 `op023`（`202 → CANCEL_REQUESTED → CANCELLED/UNKNOWN`）；P06 Worker 经 `INTERNAL_HTTP op055` 独读封存参考评分，全量归账满足 R3 后产出 `results.snapshot`，前端经 `PUBLIC_HTTP op033/036/120/034` 移交 P09/P08。

```mermaid
sequenceDiagram
  autonumber
  participant EV as EVALUATOR/前端
  participant API as API与PL02编排
  participant WK as Worker/EX01/OC
  participant MD as 模型端点/P06评分
  participant DB as PG17/证据账本
  EV->>API: op015/018/019 新建批量评测并预检
  API->>DB: PL02 拦 RETIRED(409)/缺摘要(422)/重叠(422)，op022 写 workflow.run/trial
  WK->>MD: op049/050 领租，EX01/OC01-06 推理（零 reference.item 外发）
  MD->>DB: 写 evidence.record（剔 provider_debug、拆 reasoning、TTFT、usage=0→UNPRICED）
  EV->>API: 分片超时调 op024 恢复（错答 409）或 op023 取消，收 202 琥珀态
  API->>WK: 按失败 trial 数追加 dispatch.work_attempt（计划 trial 与 n 不变）
  WK->>MD: P06 Worker 经 INTERNAL_HTTP op055 独读 reference.item 评分（有缺口 R3 拦 409）
  MD->>DB: 写 results.snapshot；前端经 PUBLIC_HTTP op033/036/120/034 移交并停轮询
```

> 图 4｜五泳道细粒度流程图（中篇）— F030 批量评测、SSE 解析与恢复对账（离线 HTML 版见五泳道矢量 SVG）

### 3.3 S4：模型版本微调/量化与端侧实机采集及中断隔离闭环

典型用户旅程：在车载项目（`PRJ-CAR`）与企业项目（`PRJ-ENT`）中，`EVALUATOR` 均可通过真实「新建版本/设备对照方案」弹窗装配基准与候选版本对照（`PRJ-ENT` 端侧物理设备区显空态且零残留跨项目 DOM）。`EX09` 复用现行 `DeviceMeasurement` 逐指标模型在目标实机采集冷/热时延、吞吐、内存与适用功耗/丢帧；若测量中断或复原失败，运行态仅标部署必测项 `UNVERIFIED`，P14-2 设备池独立将设备转入 `QUARANTINED` 并生成 `isolation_id`。随后由 `TECHNICAL` 或 `SECURITY_ADMIN` 提交闭集 `op144Request`（`expected_version` + 必填 `reason` + `resolution_evidence_refs`），服务端严格核验凭据链（不匹配返 `422 EVIDENCE_NOT_RELATED`），结案后界面明确提示设备仍处于 `QUARANTINED` 须经 P14-2 T8 独立复位核验解锁。

```mermaid
sequenceDiagram
  autonumber
  participant OP as EVALUATOR/TECHNICAL
  participant PL as 方案与可比预检
  participant EX9 as EX09 DeviceMeasurement
  participant ISO as P14-2隔离/P15告警
  participant RPT as P09/P08(PUBLIC)
  OP->>PL: 新建对照方案（选基准/候选、collection_mode、设备窗口）
  PL->>EX9: 缺窗409 / 无基准422 / 仿真替实机422 / 量化兼换硬件标 PARTIAL
  EX9->>RPT: 正常路径：逐指标写 evidence.record + op053/054，经 op036 移交 P09（提速不抵消质量 FAIL）
  EX9->>ISO: 异常路径：中断仅令运行部署项标 UNVERIFIED，设备池独立 T6 隔离生成 isolation_id
  OP->>ISO: TECHNICAL/SECURITY_ADMIN 交闭集 op144Request（expected_version/reason/resolution_evidence_refs）
  ISO->>RPT: 服务端强验凭据链（不符 422 EVIDENCE_NOT_RELATED）；结案后提示须 P14-2 T8 复位解锁
```

> 图 5｜五泳道细粒度流程图（下篇）— F033 版本量化、端侧实机采集与中断隔离（离线 HTML 版见五泳道矢量 SVG）

---

## 4. 功能详细规格、公共合同基线与最小契约增量清单

### 4.1 F029 模型接入验证与任务匹配（含已生效 `op180` 停用恢复）

1. **不可变对象版本登记** （`op012` + Δ1 最小扩展）：通过真实「登记模型版本」弹窗录入 `object_id`、`version_label`、`hosting_tier`（`SELF_HOSTED` / `MANAGED_BLACKBOX`），弹窗默认值严格按当前项目上下文生成（严禁在企业项目预填车载项目对象号）。自托管填写 `dependencies.build_sha256`（64 位十六进制）与 `dependencies` 内可选 `artifact_bundle_manifest` / `lineage`；托管黑盒填写 4 个必填子字段的 `blackbox_declaration` 且严禁填 `build_sha256`（违例返 `422 BLACKBOX_BUILD_DIGEST_FORBIDDEN`），**出网许可状态从安全审批真源读取，绝不因表单填写任意自由文本 `approval_ref` 即视为已获准**。因 `registry.object_version` 不可原地改写，仅 URL 缺摘要版本在 `op019` 预检拦冻结返 `422 BUILD_DIGEST_REQUIRED`，补齐摘要通过「补齐摘要登记新版本」生成新 `object_version_id`。
2. **接入配置、按模型独立冻结参数指纹与失效联动** （`op013` / `op148`）：按 `op013` 归属，冻结参数快照（`temperature`、`top_p`、`max_tokens`）与 `param_fingerprint` **按单个模型版本的接入配置独立保存**。未绑定覆盖参数一律拒收返 `422 UNBOUND_PARAMETER_OVERRIDE`；合法参数变更仅重算所选模型的 `param_fingerprint` 并仅将该模型的 `MATCHED` 重置为 `DRAFT` 要求重测，绝不影响同项目内其他模型的匹配状态。
3. **出网白名单拒绝、三项独立结论与追加历史** （`op014` / `op045`）：未获准或安全审批未核验的外部供应商 API 点击真实自测入口建连前即拒 `403 VENDOR_EGRESS_DENIED`。合法自测返 `202 ACK` 呈琥珀态 `VALIDATING`；回执拆分为 **连通性 / Schema 校验 / 任务能力** 三项独立结论并支持展开原始请求与脱敏输出，支持 Schema 失败与 `504 SELF_TEST_TIMEOUT` 分支；每次自测追加写入历史数组不覆盖前次失败记录。列表与回执详情共同调用 `canViewJob()`，无权角色页面 DOM 零出现 `op_job_`，直接访问回执返 `404 OPERATION_NOT_FOUND` 零泄漏。
4. **对象版本停用与恢复** （已生效 `op180` + `op071?view=impact`）：路由为 `POST /api/v1/objects/{id}/availability`（`{id}` = `object_version_id`），闭集 `AvailabilityChange` 必填 `action`（`RETIRE` / `RESTORE`）、`expected_version >= 1`、`impact_hash`、`reason`、`confirmed: true`。权限校验严格采用 **先角色后 SoD** 顺序：非 `EVALUATION_OWNER` / `SECURITY_ADMIN` 角色先返 `403 ROLE_FORBIDDEN`；具备角色授权但调用者本人即对象技术负责人时触发人员级 SoD 返 `403 INDEPENDENCE_REQUIRED`；`VALIDATING` 期间禁止停用返 `409 OBJECT_VERSION_VALIDATING`。停用后变为 `RETIRED` 且 `op019` 预检返 `409 OBJECT_VERSION_RETIRED`；恢复后仅将 `availability` 还原为 `ACTIVE`，`match_status` 保持原值不变。
5. **严格 `expected_version` 校验规范**：全平台写弹窗对原始未裁剪字符串统一执行 `/^[1-9]\d*$/` 校验（不做前导零或前后空白规范化），空串、`"0"`、`"03"`、`" 3 "`、`"+3"`、`"-99"`、`"1.5"`、`"abc"` 一律返唯一 `422 INVALID_EXPECTED_VERSION`，过期正整数返唯一 `409 VERSION_CONFLICT`。

### 4.2 F031 首期领域套件（映射 `AssetPayload_suite`）与 F032 专业扩展

1. **上游 P01 资产只读引用**：仅列出 `status = PUBLISHED` 的精确资产版本（`op003/068/069`）。空态提供「新标签页前往 P01 资产库（占位路由） ↗」（指向 `../aiev94-v1.4/index.html#/assets/data/datasets`）与「刷新上游资产列表」按钮，绝不复制上游写表单。
2. **套件业务概念 → `AssetPayload_suite` 显式字段映射**：

| P03 业务配置概念 | 现行 `AssetPayload_suite` 闭集字段 | 存储物理表与约束说明 |
|---|---|---|
| `suite_spec`（精确数据集/用例版本 + `coverage_map`） | `asset_refs` + `applicable_objects` | 落 `registry.asset_version`（`kind="suite"`），仅允许引用 `PUBLISHED` 精确版本哈希 |
| `metric_bindings`（指标与权威评分实现绑定） | `default_scoring_rules` | 绑定有资格评分器，多实现不重复计多个指标，缺资格返 `422 SCORER_QUALIFICATION_MISSING` |
| `denominator_rule` / `missing_policy`（事件暴露量分母与缺口策略） | `override_policy` + `default_scoring_rules` | 事件套件缺无事件暴露量分母在发布或冻结引用运行时返 `422 EXPOSURE_DENOMINATOR_REQUIRED`，分母为零显不可计算绝不填 0 |
| 业务适用范围与双签使用域 | `business_scope` | 配合 `op006/op007` 落 `registry.confirmation` 与 `registry.asset_release`，不自动授予跨域数据权限 |

3. **Δ3 异步夹具资格验证与不可变双签发布**：套件发布前经 `POST /api/v1/asset-versions/{id}/fixture-validations` 发起 `202 ACK` 异步作业（呈琥珀态 `VALIDATING`，复用 `access.operation_job` + `evidence.record`，回执同源鉴权 `canViewJob()`，零新表）跑通正例 `PASS`、反例 `FAIL`、缺必要记录 `UNKNOWN` 三类夹具；若反例被误判为 `PASS` 则资格校验不通过并阻断后续签认与发布。随后 `EVALUATOR` 提交技术确认、`BUSINESS` 异账号提交业务批准发布——业务批准先按角色校验（非 `BUSINESS` 返 `403 ROLE_FORBIDDEN`），再校验同账号 SoD（同号自签返 `403 SELF_APPROVAL_FORBIDDEN`）。**已发布 `PUBLISHED` 套件在全角色下隐藏所有签认/发布按钮，仅留「基于此版本创建新草稿」，直调写接口返 `409 SUITE_ALREADY_PUBLISHED` 且绝不篡改签认人**。
4. **F032 七类专业套件扩展门控**：七类未验证子范围恒显「待建设 / 未验证」，通过统一真实「提交扩展草稿」弹窗登记（主屏零演示按钮）。无验证材料申请发布支持状态返 `422 QUALIFICATION_EVIDENCE_REQUIRED`；安全攻击范围未填专项书面授权单返 `403 SECURITY_SCOPE_UNAUTHORIZED`（首批必需边界安全反例留 B3 交付）。

### 4.3 F030 模型批量评测、SSE 规范化、单一恢复与 R3 终态守卫

1. **新建批量评测、项目隔离数据集派生与只追加运行列表** （`op015/018/019/022` + `PL02`）：通过真实「新建批量评测与预检」弹窗选模型版本、已发布套件、用途（`DIAGNOSTIC` / `REGRESSION` / `INDEPENDENT_HOLDOUT`）与数据集。**数据集列表严格按当前项目与所选已发布套件的 `asset_refs` 动态派生，绝不跨项目暴露他项目数据集；独立验证重叠校验基于所选模型血缘记录的训练/校准数据集（`422 DATA_LEAKAGE_OVERLAP`），不硬编码特定数据集名**。预检同步拦截 `409 OBJECT_VERSION_RETIRED`、`403 VENDOR_EGRESS_DENIED`、`422 BUILD_DIGEST_REQUIRED`、`422 MODEL_NOT_MATCHED`。冻结启动采用 **按项目只追加运行列表** （F030 提供运行选择器，默认展示最新运行，绝不覆盖正在运行的旧批次或抹除其未决分片与缺口），且新运行分片初始状态为 `PENDING`（待执行，绝不预置 `SUCCEEDED`）。
2. **封存参考隔离与 SSE 规范化** （`EX01` / `OC01–OC06` / `op051–063` / `op106`）：模型载荷零 `reference.item` 封存参考（注入返 `403 SEALED_REFERENCE_FORBIDDEN`）。规范化内核提取 `text` / `finish_reason` / `structured`，100% 剔除 `provider_debug`，以向后兼容可选扩展字段保留 `reasoning`、`ttft_ms`、`stream_total_latency_ms`；上游 `usage=0` 或缺失标 `UPSTREAM_USAGE_UNAVAILABLE` 并对齐 P14 `op063` 的 `pricing_state: UNPRICED`。P06 评分阶段由签名 Worker 经 `INTERNAL_HTTP`（`WORKER_ONLY`）的 `op055` 独读封存参考，绝不暴露给前端。
3. **单一恢复入口 `op024`、任务取消 `op023`、冲突人工对账与 R3 终态守卫**：
   - 计划 `trial` 严格守恒（例如 S1=60 含错答样本行 Q3，S2=60 含 12 个超时 `trial`，合计 `120`）。
   - 分片/检查点恢复统一调用 `op024`（`POST /api/v1/runtime-checkpoints/{id}:resume`，`EVALUATOR` 执行），成功恢复按失败 `trial` 数累加 `attempt`（如 `+12`）并自动清除已恢复的漏样本缺口，计划 `trial` 与独立组 `n` 绝对不变；模型错答拒收恢复返 `409 QUALITY_ERROR_NOT_RECOVERABLE`。另注：`op044`（`kind=RECOVERY_REQUEST`）仅用于创建 P15 运维待办工单，不直接执行恢复。
   - 取消运行通过主屏真实「取消运行（`op023`）」按钮触发，返回 `202 ACK` 进入琥珀态 `CANCEL_REQUESTED`；若外部核清查询失败则进入 `CANCEL_UNKNOWN`（`UNKNOWN`），此时 **暂停轮询并禁止分片恢复与派发新尝试** （轮询态 `PAUSED_UNKNOWN`，违例返 `409 RUN_CANCEL_IN_PROGRESS_OR_UNKNOWN`），仅允许重新核清或重新调用 `op023` 取消直至核清入终态 `CANCELLED`。
   - 重复回传哈希冲突（`DUPLICATE_CONFLICT`）缺口行直接提供 **人工对账归账入口** （归责 `EVALUATOR` / 任务 Owner，协同 P15 运维核查证据链后输入对账说明与 `expected_version` 裁定归账，严禁自动任取一条）。
   - 推进至 `COMPLETED` 前强制执行 R3 守卫：存在任一非 `SUCCEEDED` 分片（含 `PENDING`/`TIMEOUT`/`RECOVERY_QUEUED`）或未清漏样/冲突缺口时，拒绝推进并返 `409 SNAPSHOT_SCORING_INCOMPLETE` 与缺口清单；进入终态 `COMPLETED` / `CANCELLED` 后所有恢复与取消入口禁用，自动停止轮询。
   - 结果移交 P09/P08 一律通过 `PUBLIC_HTTP` 的 `op033` / `op036` / `op120` / `op034`，绝不直调 `op055`。

### 4.4 F033 模型版本对照、端侧 `DeviceMeasurement` 与 `op144` 闭集结案

1. **双项目开放版本对照、严格准入校验与按项目设备隔离**：`PRJ-CAR` 与 `PRJ-ENT` 均可见 F033 页签并支持真实「新建版本/设备对照方案」弹窗。弹窗中基准下拉默认选中「无合格基准版本」，`collection_mode` **从候选版本只读派生且不可手工篡改**。装配校验严格执行：① 无合格基准申请微调提升结论返 `422 BASELINE_REQUIRED_FOR_GAIN_CLAIM`；② **禁止版本与自身对照** （基准等于候选返 `422 IDENTICAL_BASELINE_AND_CANDIDATE`）；③ **基准与候选版本双侧准入核验** （均须为 `ACTIVE`、已通过 `MATCHED` 自测、满足 `build_sha256` 摘要要求且托管黑盒已获安全出网审批，不满足分别返 `409 OBJECT_VERSION_RETIRED` / `403 VENDOR_EGRESS_DENIED` / `422 BUILD_DIGEST_REQUIRED` / `422 MODEL_NOT_MATCHED`）；④ `EDGE_REAL_DEVICE` 端侧实机对照 **仅接受实机采集形态** （`REAL_DEVICE`；`SIMULATION` 返 `422 SIMULATION_CANNOT_SUBSTITUTE_DEVICE`、`OFFLINE` 返 `422 OFFLINE_CANNOT_SUBSTITUTE_DEVICE`、`BENCH` 返 `422 BENCH_CANNOT_SUBSTITUTE_REAL_DEVICE`，台架数据须通过 `EDGE_BENCH` 类型如实标注为台架参考，绝不冒充实机结论）；⑤ 量化提速绝不抵消质量强制 `FAIL`，量化兼换硬件自动标 `PARTIAL`。物理设备状态按项目独立存放，切换至 `PRJ-ENT` 时清空重渲染端侧设备区为空态（「本项目无受控物理设备」），确保 DOM 零残留 `PRJ-CAR` 设备号或隔离批次号。
2. **端侧 `DeviceMeasurement` 采集** （`EX09` + `op053/054` + Δ4）：复用现行 `DeviceMeasurement` 逐指标模型（`measurement_kind` 覆盖 `COLD_LATENCY` / `HOT_LATENCY` / `THROUGHPUT` / `MEMORY` / `POWER` / `DROPPED_FRAMES` / `FPS`，`availability: AVAILABLE | UNAVAILABLE` + `reason_code`，`collection_mode: REAL_DEVICE | SIMULATION | OFFLINE` + Δ4 评估追加 `BENCH`，`raw_file_id` 只读）。端侧任务缺获批设备窗口返 `409 DEVICE_WINDOW_UNAVAILABLE`；以 `SIMULATION` 替代 `REAL_DEVICE` 通过返 `422 SIMULATION_CANNOT_SUBSTITUTE_DEVICE`。
3. **中断解耦与闭集 `op144` 结案**：实机采集中断或复原失败时，运行态仅将部署必测项标 `UNVERIFIED`，设备池经 `op064` 独立将设备置 `QUARANTINED`。高危告警结案仅允许 `TECHNICAL` 或 `SECURITY_ADMIN` 执行，提交闭集 `op144Request`（`{expected_version, reason, resolution_evidence_refs}`，不传客户端伪造的 `isolation_id` 字段），前端只读展示告警侧与证据侧 `isolation_id` 供人工核对并强制校验 `reason` 非空；服务端核验 `alert.source_event_id == record.actual.event_id == audit.payload.event_id`，不匹配返 `422 EVIDENCE_NOT_RELATED`。结案后界面明确提示「设备仍处于 `QUARANTINED`，须经 P14-2 T8 独立复位核验解锁」。

### 4.5 真实 PG17 物理表归属、封存参考隔离与单写边界（零新增 DDL）

本模块零新增业务表，全部复用现行 15 个 Schema 下的真实 PG17 物理表并受 `FORCE RLS` 保护：

| 业务领域 | 现行 PG17 真实物理表（零新增 DDL） | 唯一写入模块（单写归属） |
|---|---|---|
| 对象版本与停用可用性 | `registry.object_version`（不可变） + `registry.object_version_availability`（`0036`） | `registry`（P01/P02） |
| 接入自测验证记录 | `registry.validation` + `registry.validation_spec` | `registry`（经 `execution` 调公开 Port） |
| 领域套件与扩展草稿 | `registry.asset` / `registry.asset_draft` / `registry.asset_version` / `registry.asset_release` / `registry.confirmation`（`kind="suite"`） | `registry`（P01） |
| 方案、预检、清单与评估单元 | `planning.plan_revision` / `planning.preflight` / `planning.manifest` / `planning.evaluation_unit` | `plan_compiler`（P02） |
| 任务、运行、试验与检查点 | `workflow.task` / `workflow.run` / `workflow.trial` / `workflow.runtime_checkpoint` | `execution/workflow`（P02） |
| 执行尝试与完成事实 | `dispatch.attempt` / `dispatch.work_attempt` / `dispatch.attempt_completion` | `dispatch`（P02） |
| 异步作业、恢复工单与告警 | `access.operation_job` + `ops.operation` + `ops.alert` | `access_api` / `ops`（P15） |
| 输出证据、夹具证据与设备测量 | `evidence.record` + `evidence.file_object` + `evidence.upload` + `evidence.availability` | `evidence`（P08） |
| 封存参考真值密区 | `reference.item` / `reference.stage` / `reference.access_log` | `reference`（仅 P06 Worker 经 `INTERNAL_HTTP op055` 独读） |
| 公开只读结果、对比与报告 | `results.snapshot` / `results.comparison` / `results.report` | `results`（P08/P09 · 前端仅走 `PUBLIC_HTTP op033/036/120/034`） |

```mermaid
flowchart TB
  subgraph S1["registry（P01/P02 单写 · FORCE RLS）"]
    T1["registry.object_version + object_version_availability"]
    T2["registry.validation + validation_spec（经 Port）"]
    T3["registry.asset / asset_draft / asset_version / asset_release / confirmation"]
  end
  subgraph S2["planning / workflow / dispatch（P02 单写）"]
    T4["planning.plan_revision / preflight / manifest / evaluation_unit"]
    T5["workflow.task / run / trial / runtime_checkpoint"]
    T6["dispatch.attempt / work_attempt / attempt_completion"]
  end
  subgraph S3["evidence（P08 单写）"]
    T7["evidence.record（规范化输出 / 夹具 / DeviceMeasurement）"]
    T8["evidence.file_object / upload / availability"]
  end
  subgraph S4["reference 封存密区"]
    T10["reference.item / stage / access_log（仅 P06 op055 INTERNAL 独读）"]
    T11["EX01 / 前端 / 模型端点 零访问（403）"]
  end
  S1 --> X["跨模块单写：access.operation_job + ops.operation/alert + dispatch.resource_lease + results.snapshot/comparison/report"]
  S2 --> X
  S3 --> X
  S4 -.-> X
```

> 图 6｜P03 真实 PG17 物理表归属、封存参考硬隔离与单写边界架构图（离线 HTML 版见高清矢量 SVG）

### 4.6 已生效现行合同 vs 最小待同步公共合同增量（仅 3 项 · 零新增 DDL）

原草案中的 Δ2 已由 `op180`（PR #162 迁移 `0036`）正式生效并移除；收敛后全模块仅保留 **3 项极简公共合同增量，零新增物理表、零新增 DDL**：

| 类别 | 操作 / 契约标识 | 现状与最小增量说明（零 DDL） |
|---|---|---|
| **已生效现行合同** （直接复用） | `op001/003/006/007/012–015/018/019/022–024/033/034/036/044/045/049–055/061–064/067–072/088/106/120/144/148/180`、`PL02`、`EX01`、`EX09`、`OC01–06`、`DeviceMeasurement`、`AssetPayload_suite` | 直接复用；明确 `op180` + `op071?view=impact` 已生效，`op055` 限 `INTERNAL_HTTP`，前端结果移交走 `op033/036/120/034`，分片恢复统一走 `op024` |
| **最小增量 Δ1** （`op012Request.dependencies`） | `POST /api/v1/objects`（`op012`） | 复用现行 `hosting_tier`、`blackbox_declaration`、`dependencies.build_sha256`；仅在 `dependencies` 扩展点内声明版本化可选子字段 `lineage` 与 `artifact_bundle_manifest`（零 DDL） |
| **最小增量 Δ3** （套件夹具资格作业） | `POST /api/v1/asset-versions/{id}/fixture-validations` | 归口 `asset-versions` 路径，复用 `access.operation_job`（`202`）与 `evidence.record` 存储正/反/缺记录三类夹具验证证据供 `op006/007` 前置守卫（零新增业务表） |
| **最小增量 Δ4** （`DeviceMeasurement.collection_mode`） | `EX09` + `DeviceMeasurement`（`op053/054`） | 直接复用现行 `DeviceMeasurement` 逐指标模型与只读 `raw_file_id`；仅评估在 `collection_mode`（`REAL_DEVICE`/`SIMULATION`/`OFFLINE`）向后兼容追加可选单值 `BENCH`（零 DDL） |

#### 纯 JSON 示例 1：模型分级准入与不可变版本登记（现行 `op012` + Δ1）

```json
{
  "self_hosted_request": {
    "object_id": "obj_car_llm_v3",
    "version_label": "v3.2.0-int4-orin",
    "hosting_tier": "SELF_HOSTED",
    "dependencies": {
      "build_sha256": "9f84c2b7e10a44d1a90e7f3c6a128b0f4e2d8c7a913b5c4d6e7f8091a2b3c4d5",
      "artifact_bundle_manifest": {
        "manifest_version": "1.0",
        "runtime_image_digest": "sha256:1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809"
      },
      "lineage": {
        "stage": "QUANTIZED",
        "base_object_version_id": "objv_car_llm_v3_fp16",
        "quantization_method": "AWQ_INT4",
        "calibration_dataset_version_id": "ds_car_calib_v2"
      }
    }
  },
  "managed_blackbox_request": {
    "object_id": "obj_ext_vendor_pro",
    "version_label": "vendor-2027-01",
    "hosting_tier": "MANAGED_BLACKBOX",
    "blackbox_declaration": {
      "version_or_window": "2027-01-01/2027-01-31",
      "non_reproducible_reason": "托管闭源权重由供应商按时间窗维护",
      "approval_ref": "SEC-EGRESS-2027-0018",
      "observation_level": "RESPONSE_AND_LATENCY_ONLY"
    }
  },
  "op180_retire_request": {
    "action": "RETIRE",
    "expected_version": 3,
    "impact_hash": "sha256:imp_8821c0f4",
    "reason": "发现量化精度退化，暂停参与新评测方案预检",
    "confirmed": true
  },
  "error_422_blackbox_digest_forbidden": {
    "error_code": "BLACKBOX_BUILD_DIGEST_FORBIDDEN",
    "message": "MANAGED_BLACKBOX 禁止提交 dependencies.build_sha256，请通过 blackbox_declaration 锚定版本窗口"
  }
}
```

#### 纯 JSON 示例 2：SSE 流式规范化输出与 P14 `op063` `UNPRICED` 对齐（`EX01` → `op106`）

```json
{
  "attempt_completion_payload": {
    "run_id": "run_car_20270102_01",
    "trial_id": "trial_0042",
    "attempt_id": "att_0042_02",
    "independent_group": "trip_20270101_seg_07",
    "canonical_output": {
      "text": "当前前方 45 米处出现横向非机动车穿行风险，建议平稳减速至 30km/h。",
      "finish_reason": "stop",
      "structured": {
        "risk_level": "HIGH",
        "recommended_speed_kph": 30
      },
      "reasoning": "步骤1：解析目标距离45m与横向速度；步骤2：结合雨雾摩擦系数判断制动安全裕度。"
    },
    "stream_metrics_ext": {
      "invocation_mode": "SSE_STREAM",
      "ttft_ms": 218,
      "stream_total_latency_ms": 1462
    },
    "usage_report": {
      "usage_status": "UPSTREAM_USAGE_UNAVAILABLE",
      "pricing_state": "UNPRICED",
      "prompt_tokens": null,
      "completion_tokens": null,
      "fabricated_zero_cost": false
    },
    "dropped_undeclared_fields": ["provider_debug"],
    "sealed_reference_present_in_request": false
  }
}
```

#### 纯 JSON 示例 3：现行 `DeviceMeasurement` 采集与闭集 `op144Request` 结案（`EX09` / `op144`）

```json
{
  "device_measurement_collection": {
    "run_id": "run_edge_20270102_03",
    "device_instance_id": "dev_orin_bench_02",
    "collection_mode": "REAL_DEVICE",
    "deployment_verdict": "UNVERIFIED",
    "measurements": [
      {"measurement_kind": "COLD_LATENCY", "availability": "AVAILABLE", "value": 842.5, "unit": "ms", "raw_file_id": "file_ex09_cold_001"},
      {"measurement_kind": "HOT_LATENCY", "availability": "AVAILABLE", "value": 116.2, "unit": "ms", "raw_file_id": "file_ex09_hot_001"},
      {"measurement_kind": "THROUGHPUT", "availability": "AVAILABLE", "value": 34.8, "unit": "tok/s", "raw_file_id": "file_ex09_tps_001"},
      {"measurement_kind": "MEMORY", "availability": "AVAILABLE", "value": 6140, "unit": "MB", "raw_file_id": "file_ex09_mem_001"},
      {"measurement_kind": "POWER", "availability": "UNAVAILABLE", "reason_code": "THERMAL_PROBE_DISCONNECTED", "raw_file_id": null},
      {"measurement_kind": "DROPPED_FRAMES", "availability": "UNAVAILABLE", "reason_code": "MEASUREMENT_INTERRUPTED", "raw_file_id": null}
    ]
  },
  "op144_resolve_request_closed_schema": {
    "expected_version": 3,
    "reason": "已更换温控探头并完成本次隔离批次对应复位留证",
    "resolution_evidence_refs": ["ev_reset_t8_009"]
  },
  "op144_error_422_evidence_not_related": {
    "error_code": "EVIDENCE_NOT_RELATED",
    "message": "服务端核验 alert.source_event_id 与复位证据/审计链 event_id 不匹配，拒绝结案"
  }
}
```

---

## 5. UI/UX 页面信息架构与全链路防呆不变量

高保真可交互产品原型交付于 `dist/p03-v1.0/index.html`（`V1.1` · 顶部双向直达 `prd-v1.0.html`，支持 `#tab=f029|f031|f030|f033` URL Hash 同步）。**业务主屏彻底杜绝任何“尝试 / 注入 / (4xx)”类演示按钮**，全部 5 大核心业务动作均以真实表单与弹窗完成端到端交互；故障注入与异步推进统一收口至页面底部可折叠 `<details id="drillConsole">` 演练台。

### 5.1 4 大业务页签与 5 大真实业务入口映射

| 页签 Hash | 业务视图名称 | 真实业务入口与核心校验 |
|---|---|---|
| `#tab=f029` | **接入验证与任务匹配** | ① **登记模型版本弹窗** （`op012`，按项目生成默认值、安全审批真源核验黑盒出网、黑盒禁填摘要 `422`、缺摘要卡提供「补齐摘要登记新版本」）；② **按模型独立配置冻结参数弹窗** （`op013`，未绑定覆盖 `422`，合法变更仅重算所选模型指纹并仅重置该模型 `MATCHED` 为 `DRAFT`）；③ 真实自测按钮（`op014`，未获准供应商 `403`、三项独立结论 + 可展开原始输出 + 追加历史）；④ `op180` 停用/恢复弹窗（先判角色 `403 ROLE_FORBIDDEN` 再判人员级 SoD `403 INDEPENDENCE_REQUIRED`、`VALIDATING` 禁停 `409`）。 |
| `#tab=f031` | **领域套件与专业扩展** | ① 上游 P01 只读引用（空态指向占位路由 `../aiev94-v1.4/index.html#/assets/data/datasets` + 刷新按钮）；② **装配领域套件弹窗** （映射 `AssetPayload_suite` 创建草稿 → Δ3 `202` 异步夹具试评含反例误判失败分支 → 先判角色再判 SoD 的异账号双签发布）；③ 已发布 `PUBLISHED` 套件全角色隐藏签认/发布按钮，仅留「基于此版本创建新草稿」，直调返 `409`；④ F032 统一真实 **提交扩展草稿弹窗** （缺验证材料 `422`、安全无书面授权 `403`）。 |
| `#tab=f030` | **批量评测与恢复对账** | ① **只追加运行选择器 + 新建批量评测与预检弹窗** （`op015/019/022`，按项目与套件 `asset_refs` 动态派生数据集、按模型血缘判定重叠 `422`、新运行只追加不覆盖旧运行且新分片初始 `PENDING`）；② **取消运行按钮与弹窗** （`op023`，`202 → CANCEL_REQUESTED → CANCELLED/CANCEL_UNKNOWN`，`UNKNOWN` 下暂停轮询并禁止恢复）；③ 分片恢复统一走 `op024`（`S1=60` 含样本行 Q3 + `S2=60` 合计 `120`，恢复按失败 `trial` 数 `+12` 追加 `attempt` 并清除 `sample_089`）；④ 重复冲突缺口行提供真实 **人工对账归账弹窗** （`EVALUATOR` 归责协同 P15）；⑤ R3 终态守卫（未决/待执行分片或缺口拦 `COMPLETED` 返 `409`）。 |
| `#tab=f033` | **版本量化与端侧实机对照** | ① 双项目（`PRJ-CAR` 与 `PRJ-ENT`）均可见版本对照区，配置真实 **新建版本/设备对照方案弹窗** （基准默认空、`collection_mode` 只读绑定候选、禁自对照 `422`、基准与候选全准入校验、`EDGE_REAL_DEVICE` 仅接受 `REAL_DEVICE`、`OFFLINE`/`BENCH`/`SIMULATION` 均 `422`、量化兼换硬件自动 `PARTIAL`）；② `edgeDevices` 按项目独立存储，切至 `PRJ-ENT` 零残留 `PRJ-CAR` 数据；③ 闭集 `op144` 结案弹窗（只读核对双侧 `isolation_id` + 必填 `reason` + `422 EVIDENCE_NOT_RELATED` + P14-2 T8 解锁指引）。 |

### 5.2 前端状态机、无障碍与权限隔离强制红线

1. **异步中间态与 `UNKNOWN` 事实保护**：`op014` 自测、Δ3 夹具校验、`op024` 恢复、`op023` 取消收到 `202 ACK` 呈琥珀态；查询 `FAILED` 外部事实保 `UNKNOWN`（`CANCEL_UNKNOWN` 暂停轮询且禁止恢复与派发新 `attempt`，允许重新取消）；终态禁用写入口。
2. **首帧瞬态清理、跨项目 DOM 零残留与 `replaceState` 路由**：切换角色/项目首帧执行 `clearTransientUi()` 清空 Toast、弹窗 DOM 与筛选框并重渲染全部页签；企业项目全页及所有写弹窗零出现车载数据集/对象/设备号；非法 Hash 重定向使用 `history.replaceState` 绝不困住浏览器后退键。
3. **同源鉴权零 DOM 泄漏**：列表渲染与回执弹窗均调用 `canViewJob()`，无权角色页面 DOM 中 `op_job_` 出现次数为 `0`，直接调用回执仍返 `404 OPERATION_NOT_FOUND`。
4. **严格 `expected_version` 与完整弹窗无障碍焦点陷阱**：全部写弹窗共用原始串正则 `/^[1-9]\d*$/`（拒绝 `"03"`、`" 3 "`、`"+3"`、`"0"`、`"-99"`、`"1.5"`、`"abc"` 返 `422`，过期返 `409`）；弹窗打开聚焦入内，通过 `Tab` / `Shift+Tab` 焦点陷阱将焦点锁定在弹窗首尾可聚焦元素间循环，按 `Esc` 关闭并将焦点精确归还触发按钮。
5. **全页签 `503` Fail-Closed 与四态诚实轮询**：`503` 开启时全部 4 大页签所有写操作均返回 `503 DEPENDENCY_UNAVAILABLE`，轮询切为 `PAUSED_503` 且手动刷新绝不推进 `lastSyncAt`；`CANCEL_UNKNOWN` 切为 `PAUSED_UNKNOWN`；真正终态自动停止轮询（`STOPPED_TERMINAL`）。

---

## 6. 范围边界、取舍与分期台账、最小实施切分与版本声明

### 6.1 范围边界与取舍分期台账

| 评估项 | 自问：如果没有会怎么样？ | 裁决结论与分期 | 留档理由与替代路径 |
|---|---|---|---|
| **零新增 DDL 最小合同收敛** | 若新建 12 张平行业务表会导致大量迁移、`INIT-01～08` 授权膨胀与维护漂移。 | **坚定采用零新增 DDL 路径** | 复用 `op180`（`0036`）、`dependencies` 扩展、`asset-versions` + `evidence.record`、`DeviceMeasurement` 与现有 15 个 Schema 物理表。 |
| **B2 原模型与微调对照提前启动** | 等端侧台架齐备才跑回归会阻塞模型前期迭代质量验证。 | **支持 B2/B3 渐进启动** （双项目均开放 F033） | `PRJ-ENT` 与 `PRJ-CAR` 均开放 F033 版本对照，无物理设备项目仅将端侧设备区显示为空态。 |
| **B3 量化与端侧实机验收** | 云端模拟会掩盖车端真实时延、显存与热降频风险。 | **保留为 B3 必选** （L3 依赖实机窗口） | 复用 `DeviceMeasurement` 逐指标采集与中断 `UNVERIFIED` / 独立 `QUARANTINED` 解耦。 |
| **F032 七类专业套件全量扩展** | 首期自研全模态沙箱会拖慢 B3 主链，但无门控易被误判已支持。 | **专业全量扩展延后 P1；目录门控与首批安全反例留 B3** | 未验证恒显「待建设 / 未验证」，统一经扩展草稿弹窗拦截无证据发布（`422`）与未授权安全范围（`403`）。 |
| **P03 内嵌 P01 写表单与训练按钮** | 会破坏单写归属与评测/训练职责隔离。 | **明确不做** | 仅引用 P01 已发布版本（空态跳占位路由 + 刷新）；产物在外部生产完成后入 P03 登记。 |

### 6.2 最小实施切分包与测试矩阵对齐

P03 实施按 4 个独立增量包推进，对齐平台《批次 2 测试用例总表》`TC-P03-01` ~ `TC-P03-07`（跨模块双版本模型对比串联归口批次 1 `E2E-05` 零双计）：

| 实施包 | 覆盖功能与合同 | 对应平台测试用例与分层 | 核心验收焦点 |
|---|---|---|---|
| 包 1：接入准入与已生效 `op180` | `F029`（`op012/013/014/071/148/180` + Δ1 `dependencies`） | `TC-P03-01`（L0）、`TC-P03-03`（L1）、`TC-P03-05`（L1） | `hosting_tier` / `blackbox_declaration` / 黑盒禁摘要 `422`、缺摘要预检 `422`、出网 `403`、参数指纹变更重置 `MATCHED`、`op180` SoD `403` 与 `RETIRED` 预检 `409` |
| **包 2：套件 `AssetPayload_suite` 与目录门控** | `F031` / `F032`（`op002–007/068/069/148` + Δ3 夹具作业） | `TC-P03-03`（L1）、`TC-P03-04`（L1） | `AssetPayload_suite` 映射、三类夹具落 `evidence.record`、事件缺暴露量 `422`、异账号双签、`PUBLISHED` 不可变 `409`、七类未验证门控 |
| **包 3：批量执行、SSE 解析、单一恢复与 R3** | `F030`（`op015/018/019/022–024/033–036/045/049–067/088/106/120` + `PL02/EX01/OC01-06`） | `TC-P03-02`（L0）、`TC-P03-04`（L1）、`TC-P03-06`（L2-Staging） | `provider_debug` 零残留、`reasoning`/`TTFT`、`usage=0` 对齐 `UNPRICED`、`op024` 恢复按失败数增 `attempt`、`op023` 取消 `UNKNOWN`、R3 终态守卫 `409`、`op055` 严格限 `INTERNAL_HTTP` |
| 包 4：版本对照与端侧 `DeviceMeasurement` | `F033`（`EX09` + `op053/054/064/144` + Δ4 `BENCH`） | `TC-P03-03`（L1）、`TC-P03-07`（L3） | 双项目版本对照、量化 `FAIL` 不可抵消、`PARTIAL`、实机逐指标采集、中断解耦、闭集 `op144Request` 返 `422 EVIDENCE_NOT_RELATED` 与 T8 解锁指引 |

### 6.3 版本声明、上位基线对齐与诚实证据边界

- **文档版本**：`P03 模型评测细化 PRD · V1.1`（R2 闭环修订版，归属议题 `AIEV-6`，保持 `docs/p03-v1.0/` 与 `dist/p03-v1.0/` 稳定路径）。
- **上位对齐基线**：主 PRD `V1.4-R1`（§6.3）、`P02 C.8`、`P13` 现行角色真源、`P14-2 V2.2`、`P15 V1.2`、`AIEV-194/208/385`（PR #162 `op180`）、OpenAPI 3.1.0（`3675b9cb`）与批次 2 测试总表 `TC-P03-01` ~ `TC-P03-07`。
- **诚实证据边界声明**：离线 Node 契约校验与 Headless Chrome（Playwright）全量交互走查仅证实文档一致性、原型信息架构、响应式零溢出与前端状态机逻辑；真实 PG17 + `FORCE RLS`、RabbitMQ、X25519 解封、内网 `vLLM` 流式压测与车端实机 `L3` 窗口验收须待后端合入后在目标环境实测。作者自检不代替独立专业评审与最终批准。

---

## 附录 A｜操作映射与接口契约表（18 项 · 单一 CSV 真源自动同步）

| 动作 ID | 需求 ID | 页面/入口 | 操作与路径 | 生效批次 | 唯一写入方（PG17 真源） | 核心守卫与业务约束 | 唯一错误码与恢复 | 关联验收 |
|---|---|---|---|---|---|---|---|---|
| `P03-ACT-01` | `F029` | 模型评测顶栏与工作区入口 (/models) | `GET /api/v1/session`（op001） | B0/B3 | 只读(policy.membership) | 有效登录态；支持现行P13角色TECHNICAL/EVALUATOR/EVALUATION_OWNER/BUSINESS/SECURITY_ADMIN及只读访客(项目只读范围无写角色)；切换角色与项目首帧清空瞬态UI与旧筛选并按新权限裁剪导航与KPI | 401未登录跳转认证；403无权项目零数据收口 | `P03-AC01, P03-AC21` |
| `P03-ACT-02` | `F029/F033` | 接入与任务匹配页 (/models/onboarding) | `POST /api/v1/objects（现行合同 + Δ1 dependencies内lineage与artifact_bundle_manifest可选子字段）`（op012） | B0/B3 | registry.object_version（registry单写） | TECHNICAL或EVALUATOR(授权项目)；对齐现行hosting_tier(SELF_HOSTED/MANAGED_BLACKBOX)与blackbox_declaration(4必填子字段)及dependencies.build_sha256(64位hex)；MANAGED_BLACKBOX禁传build_sha256(422)且出网许可从安全审批真源读取(不轻信自由文本approval_ref)；registry.object_version挂immutable_record不可原地改草稿，补摘要须经op012登记新object_version_id；登记弹窗默认值按当前项目生成零跨项目预填 | 422 BUILD_DIGEST_REQUIRED(缺build_sha256在op019拦冻结)；422 BLACKBOX_BUILD_DIGEST_FORBIDDEN(黑盒误填build_sha256)；409 OBJECT_VERSION_CONFLICT(同版本异摘要) | `P03-AC01, P03-AC02, P03-AC19` |
| `P03-ACT-03` | `F029` | 接入与任务匹配页 (/models/onboarding) | `POST/GET /api/v1/objects/{id}/access-profiles 与 /api/v1/task-types`（op013/op148） | B0/B3 | registry.asset / registry.object_version（registry单写） | TECHNICAL或EVALUATOR；未获准供应商API或安全出网审批未核验拒绝启用(403 VENDOR_EGRESS_DENIED)；按op148版本化任务类型目录校验输入模态与Schema能力；冻结参数指纹按单个模型接入配置独立维护，合法参数变化仅重算该模型param_fingerprint并仅失效该模型MATCHED状态要求重测 | 403 VENDOR_EGRESS_DENIED(未获准供应商API或安全审批未核验)；422 UNBOUND_PARAMETER_OVERRIDE(未绑定参数覆盖) | `P03-AC02, P03-AC03, P03-AC04` |
| `P03-ACT-04` | `F029` | 接入自测抽屉与异步回执查询 (/models/onboarding) | `POST/GET /api/v1/access-profiles/{id}/validate 与 /api/v1/operations/{id}`（op014/op045） | B0/B3 | registry.validation + registry.validation_spec（registry经execution调Port单写） | EVALUATOR发起自测(只读访客返403)；op014返202 ACK呈琥珀色VALIDATING中间态；列表渲染与回执弹窗均调用canViewJob()同源鉴权，无权角色DOM零出现op_job_且直接查回执返404零泄漏 | 403 VENDOR_EGRESS_DENIED；404 OPERATION_NOT_FOUND(越权查回执零泄漏)；504 SELF_TEST_TIMEOUT(技术超时不计模型答错) | `P03-AC01, P03-AC03, P03-AC04, P03-AC22` |
| `P03-ACT-05` | `F029` | 对象版本停用与恢复弹窗 (/models/onboarding) | `POST/GET /api/v1/objects/{id}/availability 与 /api/v1/objects/{id}?view=impact（AIEV-385已生效合同）`（op180/op071） | B3 | registry.object_version_availability（registry单写） | 先判角色授权(仅EVALUATION_OWNER或SECURITY_ADMIN且持object.retire/object.restore显式授权，其他角色先返403 ROLE_FORBIDDEN)，再判人员级SoD禁止对象技术负责人自审(403 INDEPENDENCE_REQUIRED)；VALIDATING期间禁停用(409)；强校验共用validateExpectedVersion()，停用/恢复仅改变availability(ACTIVE/RETIRED)不篡改match_status，停用后新预检返409 OBJECT_VERSION_RETIRED且历史报告只读保留 | 403 ROLE_FORBIDDEN(无op180角色授权)；403 INDEPENDENCE_REQUIRED(对象负责人自审拒绝)；409 OBJECT_VERSION_VALIDATING(自测中禁停用)；422 INVALID_EXPECTED_VERSION(非规范正整数如空串/03/空格/-99)；409 VERSION_CONFLICT(过期版本) | `P03-AC05, P03-AC23` |
| `P03-ACT-06` | `F031` | 首期领域套件工作台 (/models/suites) | `GET /api/v1/assets 与 /api/v1/assets/{id} 与 /api/v1/asset-versions/{id}`（op003/op068/op069） | B3 | 只读(registry.asset / registry.asset_version) | EVALUATOR/BUSINESS/TECHNICAL按项目授权只读可见已发布资产；仅展示PUBLISHED精确版本(禁引用draft或latest)；空态提供新标签跳转P01占位路由+刷新按钮，不在P03复制上游写表单 | 403 ASSET_SCOPE_DENIED；404 ASSET_NOT_FOUND(越项目隐藏) | `P03-AC06, P03-AC07` |
| `P03-ACT-07` | `F031` | 领域套件装配与夹具资格试评 (/models/suites) | `POST/PATCH /api/v1/assets + /api/v1/asset-versions/{id}/fixture-validations（Δ3归口asset-versions，复用access.operation_job与evidence.record，零新业务表）`（op002/004/005 + Δ3） | B3 | registry.asset / asset_draft / asset_version（registry单写）+ access.operation_job + evidence.record | EVALUATOR通过真实装配表单创建套件草稿(映射到AssetPayload_suite)并发起Δ3 202异步夹具作业(琥珀态VALIDATING，回执同源鉴权canViewJob())，覆盖正例PASS/反例FAIL/缺记录UNKNOWN及反例误判PASS导致资格不通过分支；事件套件发布或冻结引用运行前强检无事件暴露量分母 | 422 EXPOSURE_DENOMINATOR_REQUIRED(事件套件缺无事件暴露量分母)；422 SCORER_QUALIFICATION_MISSING(缺评分资格或反例误判PASS) | `P03-AC06, P03-AC07, P03-AC08` |
| `P03-ACT-08` | `F031` | 领域套件双人确认与发布弹窗 (/models/suites) | `POST /api/v1/asset-versions/{id}/confirmations 与 /api/v1/asset-versions/{id}/publish`（op006/op007） | B3 | registry.confirmation + registry.asset_release（registry单写） | 双人确认：EVALUATOR技术确认 + BUSINESS业务批准(role=BUSINESS)；业务批准先判角色授权(非BUSINESS返403 ROLE_FORBIDDEN)再判同账号SoD(同账号自签返403 SELF_APPROVAL_FORBIDDEN)；发布前必通过Δ3夹具资格校验；已发布(PUBLISHED)不可变版本在全角色下隐藏全部签认与发布按钮仅留「基于此版本创建新草稿」，直接调写接口返409 SUITE_ALREADY_PUBLISHED且不改签认人 | 403 ROLE_FORBIDDEN(非BUSINESS角色无业务批准权)；403 SELF_APPROVAL_FORBIDDEN(同账号自签拒绝)；409 SUITE_ALREADY_PUBLISHED(已发布不可变禁再签)；422 QUALIFICATION_EVIDENCE_REQUIRED(缺夹具资格) | `P03-AC08, P03-AC09` |
| `P03-ACT-09` | `F032` | 七类专业套件扩展目录与草稿 (/models/suites#extensions) | `POST/GET /api/v1/assets(kind=suite草稿) 与 /api/v1/task-types(目录状态)`（op002/004/148） | 后续(P1扩展·草稿与目录标签B3即生效) | registry.asset / registry.asset_draft（registry单写，kind=suite） | EVALUATOR经真实「提交扩展草稿」表单登记P1扩展草稿；七类目录中未验证项恒显待建设/未验证；仅凭候选框架名无真实执行与评分资格证据尝试发布支持状态返422；安全攻击仅限专项书面授权范围(无书面授权返403)且首批边界反例留B3不延后P1 | 422 QUALIFICATION_EVIDENCE_REQUIRED(仅有框架名无验证材料)；403 SECURITY_SCOPE_UNAUTHORIZED(未授权安全测试范围) | `P03-AC09, P03-AC10` |
| `P03-ACT-10` | `F030` | 新建批量评测与冻结预检 (/models/runs/new) | `POST/PUT/GET /api/v1/tasks + /api/v1/tasks/{task_id}/plan + /api/v1/plans/{id}/preflight + ModelPlanner.plan`（op015/018/019/072 + PL02） | B3 | planning.plan_revision / planning.preflight / planning.manifest / planning.evaluation_unit（plan_compiler单写） | EVALUATOR经真实新建弹窗配置并预检；数据集列表按当前项目与所选已发布套件asset_refs动态派生(零跨项目串入)；重叠判定基于所选模型血缘记录的训练/校准数据集(422 DATA_LEAKAGE_OVERLAP)；同步校验对象非RETIRED(409)、SELF_HOSTED已备build_sha256(422)、已通过MATCHED自测(422)、黑盒已获安全出网审批(403)与配额达标 | 409 OBJECT_VERSION_RETIRED(对象已停用)；403 VENDOR_EGRESS_DENIED(黑盒未获安全审批)；422 BUILD_DIGEST_REQUIRED(缺构建摘要)；422 DATA_LEAKAGE_OVERLAP(模型血缘训练/校准重叠禁作独立验证)；422 UNBOUND_PARAMETER_OVERRIDE；422 QUOTA_EXCEEDED | `P03-AC04, P03-AC05, P03-AC11, P03-AC12` |
| `P03-ACT-11` | `F030` | 批量评测冻结启动与增量观测 (/models/runs/{id}) | `POST/GET /api/v1/tasks/{id}/starts 与 /api/v1/tasks/{id}/events`（op022/op067） | B3 | workflow.task / workflow.run / workflow.trial（execution/workflow单写） | EVALUATOR仅在op019预检零阻塞后冻结启动；项目运行列表采用只追加数组与运行选择器(新建运行绝不覆盖既有运行或抹除未决缺口，新运行分片初始为PENDING待执行)；op067按5–10s周期轮询并严格按run_id过滤任务受影响摘要(零跨任务串单)，清晰区分正常轮询/503暂停/CANCEL_UNKNOWN暂停/真正终态停轮询 | 409 PLAN_NOT_PREFLIGHT_PASSED；409 VERSION_CONFLICT；503 DEPENDENCY_UNAVAILABLE(轮询暂停禁推进同步时间) | `P03-AC11, P03-AC12, P03-AC24` |
| `P03-ACT-12` | `F030` | 后台Worker执行与OpenCompass适配 (EX01/OC01-OC06) | `POST /internal/v1/work/claim + /heartbeat + /actions/prepare + /receipts + ModelExecutor/OpenCompassAdapter`（op049/050/051/052 + EX01 + OC01-06） | B3 | dispatch.attempt / dispatch.work_attempt（dispatch单写） | 签名Worker携项目/工作/物理Fencing凭证领取与续租；通过EX01或OC01-OC06调用受控模型端点(同步/批量/SSE流式)；通用HTTP/SSE执行器严格校验出站白名单/CIDR黑名单/DNS Rebinding与X25519内存解封零落盘 | 403 SEALED_REFERENCE_FORBIDDEN(探测封存参考入载荷)；403 VENDOR_EGRESS_DENIED；409 STALE_FENCING_EPOCH；504 STREAM_INTERRUPTED(SSE断流记技术失败禁伪判成功) | `P03-AC13, P03-AC14, P03-AC15` |
| `P03-ACT-13` | `F030` | 后台规范化输出落盘、用量计量与P06评分读投影 | `POST /internal/v1/uploads + /evidence/commit + /internal/v1/evidence/projections(WORKER_ONLY) + /engine-invocations/{id}/receipts + /runtime-checkpoints + /usage + /attempts/{id}/completions + /work/{id}/complete`（op053/054/055(INTERNAL_HTTP)/061/062/063/088/106） | B3 | evidence.record / file_object / upload / availability（evidence单写）+ dispatch.attempt_completion（dispatch单写） | 仅签名Worker携X-Work-Grant与有效Fencing调用(op055严格限INTERNAL_HTTP供P06 Worker独读reference.item封存参考，绝不暴露前端)；大产物有界落盘为evidence.file_object(SHA-256)；上游usage=0或缺失显式标UPSTREAM_USAGE_UNAVAILABLE并对齐P14 op063 pricing_state=UNPRICED绝不虚报0费用 | 409 STALE_FENCING_EPOCH；409 DUPLICATE_OUTPUT_CONFLICT(重复回传内容冲突送对账)；422 UNDECLARED_FIELD_REJECTED | `P03-AC13, P03-AC14, P03-AC15, P03-AC16` |
| `P03-ACT-14` | `F030` | 分片检查点恢复、任务取消与回执对账 (/models/runs/{id}) | `POST/GET /api/v1/runtime-checkpoints/{id}:resume(唯一分片恢复入口) + /api/v1/runs/{id}/cancel + /api/v1/operations/{id}`（op024/op023/op045（另注op044仅提交P15运维工单）） | B3 | workflow.runtime_checkpoint（execution/workflow单写）+ access.operation_job / ops.operation（access_api/ops单写） | EVALUATOR/任务Owner仅可对技术失败分片调op024恢复(模型错答禁恢复返409；若需提交P15运维工单另走op044 RECOVERY_REQUEST)；op023取消与op024恢复均返202 ACK先显琥珀态；CANCEL_UNKNOWN下允许重新核清或取消，但暂停轮询且严禁恢复与派发新attempt(409 RUN_CANCEL_IN_PROGRESS_OR_UNKNOWN)；重复冲突缺口行内置真实人工对账归账入口(EVALUATOR归责并协同P15核查)；全写弹窗共用严格validateExpectedVersion()；终态禁用全部写入口 | 422 INVALID_EXPECTED_VERSION；409 VERSION_CONFLICT；409 QUALITY_ERROR_NOT_RECOVERABLE(错答禁恢复)；409 RUN_CANCEL_IN_PROGRESS_OR_UNKNOWN(取消中或UNKNOWN禁恢复)；409 SNAPSHOT_SCORING_INCOMPLETE(未决分片或缺口禁入终态)；404 OPERATION_NOT_FOUND(越权404零泄漏) | `P03-AC15, P03-AC16, P03-AC22, P03-AC23` |
| `P03-ACT-15` | `F033` | 版本与目标设备对照装配 (/models/compare-edge) | `PUT/POST /api/v1/tasks/{task_id}/plan + /api/v1/plans/{id}/preflight + ModelPlanner.plan(对照组配置)`（op018/019 + PL02） | B3 | planning.plan_revision / planning.preflight（plan_compiler单写） | EVALUATOR在PRJ-CAR与PRJ-ENT经真实「新建对照方案」弹窗装配对照：collection_mode从候选版本只读派生不可篡改；基准默认「无合格基准」，严禁基准等于候选(422 IDENTICAL_BASELINE_AND_CANDIDATE)；基准与候选均须ACTIVE、已匹配(MATCHED)、备摘要且已获安全出网审批；EDGE_REAL_DEVICE仅接受REAL_DEVICE(SIMULATION/OFFLINE/BENCH一律422，台架请选EDGE_BENCH如实标注非实机结论)；微调提升无基准返422；量化兼换硬件标PARTIAL；缺设备窗口返409 | 409 DEVICE_WINDOW_UNAVAILABLE(目标设备窗口缺失阻断)；409 OBJECT_VERSION_RETIRED；403 VENDOR_EGRESS_DENIED；422 BASELINE_REQUIRED_FOR_GAIN_CLAIM；422 IDENTICAL_BASELINE_AND_CANDIDATE；422 SIMULATION_CANNOT_SUBSTITUTE_DEVICE；422 OFFLINE_CANNOT_SUBSTITUTE_DEVICE；422 BENCH_CANNOT_SUBSTITUTE_REAL_DEVICE；422 BUILD_DIGEST_REQUIRED；422 MODEL_NOT_MATCHED | `P03-AC17, P03-AC18, P03-AC19` |
| `P03-ACT-16` | `F033` | 目标设备实机性能采集 (EX09) | `INTERNAL/POST DeviceMeasurementCollector.collect + /internal/v1/uploads + /internal/v1/evidence/commit（复用现行DeviceMeasurement，Δ4仅评估向collection_mode追加可选值BENCH）`（EX09 + op053/054 + Δ4） | B3(G2预验/B3验收) | evidence.record + evidence.file_object + evidence.upload（evidence单写） | TECHNICAL提供获批可占用窗口与初态核验，签名Worker经受控连接器在目标实机运行真实产物；复用现行DeviceMeasurement逐指标采集measurement_kind(COLD_LATENCY/HOT_LATENCY/THROUGHPUT/MEMORY/POWER/DROPPED_FRAMES/FPS)、availability(AVAILABLE/UNAVAILABLE)+reason_code、collection_mode(REAL_DEVICE/SIMULATION/OFFLINE及Δ4可选BENCH)与只读raw_file_id | 409 STALE_FENCING_EPOCH；503 DEVICE_MEASUREMENT_INTERRUPTED(采集失败仅令运行部署项标UNVERIFIED并由设备池独立转QUARANTINED) | `P03-AC19, P03-AC20` |
| `P03-ACT-17` | `F033` | 设备测量中断隔离与复发告警结案 (/models/compare-edge & /operations) | `POST /internal/v1/resources/{id}/release 与 /api/v1/ops/alerts/{id}/resolve（对齐现行闭集op144Request）`（op064/op144） | B3 | dispatch.resource_lease（P14-2单写）+ ops.alert（P15-2单写） | 测量中断或复原失败由dispatch独立执行T6隔离(QUARANTINED)生成isolation_id并发射RESOURCE_RESET_FAILED告警(运行态仅标部署项UNVERIFIED，与设备隔离态解耦)；仅TECHNICAL或SECURITY_ADMIN可调op144结案，请求体严格对齐闭集{expected_version/reason必填/resolution_evidence_refs}，前端只读展示双侧isolation_id核对，服务端强验alert.source_event_id==record.actual.event_id==audit.payload.event_id不符返422 EVIDENCE_NOT_RELATED | 422 EVIDENCE_NOT_RELATED(缺isolation_id或双侧批次不匹配)；422 INVALID_EXPECTED_VERSION；422 REASON_REQUIRED；409 VERSION_CONFLICT；403 ROLE_FORBIDDEN | `P03-AC20, P03-AC23` |
| `P03-ACT-18` | `F030/F033` | 结果快照移交P09对比与P08报告 (/models/runs/{id}#handoff) | `GET/POST /api/v1/results/{snapshot_id} + /api/v1/comparisons + /api/v1/results/{snapshot_id}/reports（严禁前端直调INTERNAL_HTTP op055）`（op033/op036/op120/op034（PUBLIC_HTTP）） | B3 | 只读消费（results.snapshot / results.comparison / results.report 由results域单写） | EVALUATOR/BUSINESS/EVALUATION_OWNER在授权结果范围通过PUBLIC_HTTP只读审阅并移交；必须保留全部原始分母、排除依据、未完成/UNKNOWN项、量化质量硬失败与部分可比归因限制；下载原始输入另验独立数据权限 | 403 RAW_INPUT_DOWNLOAD_DENIED(无原始输入下载权)；409 SNAPSHOT_SCORING_INCOMPLETE(评分未完或存在未决分片/缺口禁生成终态通过结论) | `P03-AC16, P03-AC18, P03-AC21` |

---

## 附录 B｜可追溯验收矩阵（24 条 · 单一 CSV 真源自动同步）

| 验收 ID | 需求 ID | 优先级 | 批次 | 来源与章节 | 关联动作 | 预期通过条件与禁止副作用 | 执行状态 |
|---|---|---|---|---|---|---|---|
| `P03-AC01` | `F029` | `P0` | B0/B3 | F029-AC1/V1.4-R1 §6.3（图1/图3/§3.1） | `P03-ACT-01, P03-ACT-02, P03-ACT-04` | 回执分别展示连通性/Schema/任务能力三项独立结论并支持展开原始输出；重测追加历史记录不覆盖前次失败，绝不混为单一连通标签；写入registry.validation与registry.validation_spec(registry经execution调Port单写)；禁止未校验任务能力即放行预检，禁止发封存参考给模型 | 原型已自检·后端待实测 |
| `P03-AC02` | `F029` | `P0` | B3 | F029-AC2/AIEV-194/AIEV-208（图2/图3/§4.1） | `P03-ACT-02, P03-ACT-03` | 缺摘要版本在op019预检硬阻断返422 BUILD_DIGEST_REQUIRED；黑盒填build_sha256返422 BLACKBOX_BUILD_DIGEST_FORBIDDEN；补摘要生成新不可变object_version_id不原地覆写旧行；写registry.object_version(immutable_record不可原地改写)；禁止仅凭服务URL冻结，禁止黑盒接受build_sha256 | 原型已自检·后端待实测 |
| `P03-AC03` | `F029` | `P0` | B3 | F029-AC3/TC-P03-03/05（图3/§4.1） | `P03-ACT-03, P03-ACT-04` | 安全审批真源未核验(含任意自由文本approval_ref)均拒调返403 VENDOR_EGRESS_DENIED并保留拒调原因，建连前外连数为0；仅记录拒绝审计；禁止把任意自由文本approval_ref当成已获准，禁止自动降级至未授权备选端点 | 原型已自检·L1待复跑 |
| `P03-AC04` | `F029/F030` | `P0` | B3 | TC-P03-01/V1.4-R1（图3/图4/§4.1） | `P03-ACT-03, P03-ACT-04, P03-ACT-10` | 未绑定覆盖参数100%拒收返422 UNBOUND_PARAMETER_OVERRIDE；合法参数变动按模型接入配置独立更新param_fingerprint且仅重置该模型为DRAFT不影响其他模型；仅合法冻结参数透传适配器；禁止静默忽略非法覆盖，禁止旧指纹MATCHED结论自动继承新参数 | 原型已自检·L0待复跑 |
| `P03-AC05` | `F029` | `P0` | B3 | AIEV-385/TC-P03-03（图2/§4.1） | `P03-ACT-05, P03-ACT-10` | 无op180角色先返403 ROLE_FORBIDDEN；对象负责人自审返403 INDEPENDENCE_REQUIRED；VALIDATING停用返409 OBJECT_VERSION_VALIDATING；停用后op019返409 OBJECT_VERSION_RETIRED；恢复后availability回ACTIVE且DRAFT仍为DRAFT；写registry.object_version_availability并记审计；禁止删除或篡改历史运行与快照，禁止恢复篡改match_status | 原型已自检·L1待复跑 |
| `P03-AC06` | `F031` | `P0` | B3 | F031/标准规范§5（图1/图3/§4.2） | `P03-ACT-06, P03-ACT-07` | 下拉框零草稿与latest混入；空态提供P01占位路由跳转与刷新同步；真实装配表单保存的新草稿进入列表并可继续夹具与双签流程；写入registry.asset/asset_draft/asset_version；禁止在P03内复制P01上游写表单，禁止多评分实现重复计多个指标 | 原型已自检·后端待实测 |
| `P03-AC07` | `F031` | `P0` | B3 | F031-AC1/AC2/TC-P03-04（图3/§4.2） | `P03-ACT-06, P03-ACT-07` | Δ3先返202琥珀态；反例误判PASS导致资格不通过并阻断op006签认(422)；三类达标后落evidence.record放行签认；事件套件缺暴露量返422 EXPOSURE_DENOMINATOR_REQUIRED阻断且零虚构数值；写入access.operation_job与evidence.record(零新增业务表)；禁止分母为零填0，禁止删去无事件区间伪降误报率 | 原型已自检·后端待实测 |
| `P03-AC08` | `F031` | `P0` | B3 | F031-AC3/P01双人治理（图3/§4.2） | `P03-ACT-07, P03-ACT-08` | 非BUSINESS先返403 ROLE_FORBIDDEN；同账号自签返403 SELF_APPROVAL_FORBIDDEN；异账号发布后变PUBLISHED，全角色隐藏所有签认/发布按钮仅留「基于此版本创建新草稿」，直调写接口返409 SUITE_ALREADY_PUBLISHED且不改签认人；写registry.confirmation与registry.asset_release；禁止原地改写PUBLISHED版本，禁止发布自动授予跨域数据权限 | 原型已自检·后端待实测 |
| `P03-AC09` | `F031/F032` | `P0` | B3/后续 | F031-AC3/F032-AC2/TC-P03-03（图3/§4.2） | `P03-ACT-08, P03-ACT-09` | 未验证项恒显「待建设 / 未验证」徽标且不可正式选用；无验证材料申请发布返422 QUALIFICATION_EVIDENCE_REQUIRED并列出资格缺口；仅写registry.asset_draft与缺口清单；禁止把候选框架名或56项候选目录当成已支持承诺 | 原型已自检·后端待实测 |
| `P03-AC10` | `F032` | `P1` | 后续(P1扩展) | F032-AC1/AC3（§4.2/§6.1） | `P03-ACT-09` | 未授权安全范围返403 SECURITY_SCOPE_UNAUTHORIZED；首批安全反例保持B3交付不标等待P1；代码扩展须保留实际执行与资源限制证据；仅写授权草稿与拒绝审计；禁止通用发布权限自动授予攻击范围，禁止纯文本裁判替代代码隔离执行 | 原型展示口径·实机延P1 |
| `P03-AC11` | `F030` | `P0` | B3 | F030/V1.4-R1 §6.3（图4/§4.3） | `P03-ACT-10, P03-ACT-11` | 双项目数据集严格隔离零跨项目混入；按模型血缘判定重叠阻断返422 DATA_LEAKAGE_OVERLAP；冻结启动只追加不覆盖既有运行，新运行分片初始PENDING(绝不预置SUCCEEDED)且旧运行可随时切回；写入planning.plan_revision/preflight/manifest及workflow.run/trial；禁止将重叠数据包装为独立留出依据，禁止新建运行覆盖活动运行或预置SUCCEEDED分片 | 原型已自检·后端待实测 |
| `P03-AC12` | `F030` | `P0` | B3 | F030/护栏#3（图4/§4.3） | `P03-ACT-10, P03-ACT-11` | RUN-A仅渲染显式匹配run_id=RUN-A的关联摘要，RUN-B告警与关系不明告警零展示(串单数=0)；只读过滤展示；禁止基于模块名或时间窗宽松回退拼凑跨任务摘要 | 原型已自检·后端待实测 |
| `P03-AC13` | `F029/F030` | `P0` | B3 | F029/F030/TC-P03-05（图4/图6/§4.4） | `P03-ACT-12, P03-ACT-13` | 合法载荷expected字段出现次数=0、明文凭据落盘=0；探测注入封存参考返403 SEALED_REFERENCE_FORBIDDEN；封存参考仅经INTERNAL_HTTP op055交P06评分Worker；仅写脱敏请求摘要与evidence.file_object；禁止任何路径向被测模型泄露封存参考，禁止前端暴露op055 | 待后端联调实测 |
| `P03-AC14` | `F030` | `P0` | B3 | TC-P03-02/TC-P03-06（图4/§4.3） | `P03-ACT-12, P03-ACT-13` | provider_debug残留=0；reasoning与text分离、ttft_ms准确展示；usage=0/缺失显式标UPSTREAM_USAGE_UNAVAILABLE并对齐UNPRICED(虚报¥0次数=0)；SSE断流记技术失败绝不伪判成功；写入evidence.record与dispatch.attempt_completion；禁止静默吞掉SSE断流或把缺用量记为0元 | 原型已自检·L0/L2待补测 |
| `P03-AC15` | `F030` | `P0` | B3 | F030-AC2/TC-P03-04（图4/§4.3） | `P03-ACT-12, P03-ACT-13, P03-ACT-14` | 新建运行不覆盖旧运行；恢复后planned_trials保持120、n保持48不变，actual_attempts增至132且sample_089缺口自动清零；错答Q3返409 QUALITY_ERROR_NOT_RECOVERABLE；CANCEL_UNKNOWN下恢复按钮禁用且直调返409 RUN_CANCEL_IN_PROGRESS_OR_UNKNOWN；写workflow.runtime_checkpoint与dispatch.work_attempt；禁止覆盖前次失败或静默替换运行，禁止挑最优attempt扩大通过率 | 原型已自检·L1待补强 |
| `P03-AC16` | `F030` | `P0` | B3 | F030-AC1/AC3/TC-P03-04（图4/§4.3） | `P03-ACT-13, P03-ACT-14, P03-ACT-18` | 未决分片(含新建PENDING分片)或缺口存在时推进COMPLETED硬阻断返409 SNAPSHOT_SCORING_INCOMPLETE(提前判PASS数=0)；冲突行真实人工对账入口(归责EVALUATOR协同P15)归账后才放行COMPLETED且终态禁用写入口；只读读取results.snapshot与对账表；禁止把未完成/UNKNOWN样本静默踢出分母，禁止通过新建运行绕过R3或终态后继续写入 | 原型已自检·后端待实测 |
| `P03-AC17` | `F033` | `P0` | B3 | F033-AC1（图5/§4.4） | `P03-ACT-15` | 基准默认空；无基准微调提升返422 BASELINE_REQUIRED_FOR_GAIN_CLAIM；自对照返422 IDENTICAL_BASELINE_AND_CANDIDATE；未获准黑盒/缺摘要/未匹配/已停用分别返403/422/409阻断；合法双版本正常保存并列收益与退化；仅保存planning.plan_revision对照方案；禁止版本与自身对照，禁止放行未获准/缺摘要/未匹配版本，页面不提供训练或微调生产操作 | 原型已自检·后端待实测 |
| `P03-AC18` | `F033` | `P0` | B3 | F033-AC2/TC-P03-03（图5/§4.4） | `P03-ACT-15, P03-ACT-18` | 量化提速绝不抵消质量强制FAIL(总体仍判FAIL)；量化兼换硬件自动标PARTIAL(部分可比)并单列归因限制随results.comparison移交P09；移交P09只读results.snapshot/comparison带comparability_grade=PARTIAL与归因限制；禁止自动覆盖质量硬失败，禁止前端直调op055 | 原型已自检·后端待实测 |
| `P03-AC19` | `F033` | `P0` | B3/L3 | F033/TC-P03-03/07（图5/§4.4） | `P03-ACT-02, P03-ACT-15, P03-ACT-16` | collection_mode严格只读派生；EDGE_REAL_DEVICE对SIMULATION/OFFLINE/BENCH一律422拦截(台架改选EDGE_BENCH如实标非实机结论)；缺窗口返409；合法REAL_DEVICE对照保存成功且PARTIAL不受影响；PRJ-ENT零残留CAR数据；原始性能指标写evidence.record与evidence.file_object；禁止用SIMULATION/OFFLINE/BENCH冒充实机结论，禁止实机与云端模拟混算分母 | 原型已自检·L3受环境阻塞 |
| `P03-AC20` | `F033` | `P0` | B3/L3 | F033-AC3/TC-P03-07/护栏#3（图2/图5/§4.4） | `P03-ACT-16, P03-ACT-17` | 仿真补实机通过数=0；空reason拒收；缺批次与旧批次返422 EVIDENCE_NOT_RELATED；仅服务端核验同批次证据且填reason后结案为RESOLVED，页面明确提示设备仍处于QUARANTINED须经P14-2 T8独立复位核验解锁；仅提交闭集op144Request(expected_version/reason/resolution_evidence_refs)；隔离与告警结案状态分离，绝不自动解锁设备 | 原型已自检·后端待实测 |
| `P03-AC21` | `F029/F030/F033` | `P0` | B3 | 标准规范护栏#2（§5.1） | `P03-ACT-01, P03-ACT-18` | 首帧clearTransientUi()清空全部Toast、关闭并置空弹窗DOM、重置筛选输入、隐藏无权写按钮；弹窗具备完整Tab/Shift+Tab焦点陷阱；PRJ-ENT全页及全部弹窗DOM中ds_car_/obj_car_/CAR设备与批次号均出现0次；非法Hash用replaceState收口且后退正常；纯前端瞬态清理与项目隔离；禁止残留旧角色Toast、弹窗残片、筛选词或跨项目数据集/对象/设备数据 | 原型已实测通过 |
| `P03-AC22` | `F029/F030` | `P0` | B3 | 标准规范护栏#1/#4（§5.1） | `P03-ACT-04, P03-ACT-14` | 202必显琥珀态；查询FAILED后外部事实恒保UNKNOWN(CANCEL_UNKNOWN禁恢复与派发新attempt，允许重新取消)；无权角色列表与DOM零出现op_job_且直调回执返404零泄漏；终态禁重复提交；不篡改外部事实态；禁止404或DOM泄露他人operation_id或evidence_id，禁止在CANCEL_UNKNOWN下派发恢复 | 原型已实测通过 |
| `P03-AC23` | `F029/F030/F033` | `P0` | B3 | 标准规范护栏#5（§5.1） | `P03-ACT-05, P03-ACT-14, P03-ACT-17` | 非规范正整数(空串/03/空格3/+3/0/-99/1.5/abc)100%返唯一422 INVALID_EXPECTED_VERSION；过期正整数返唯一409 VERSION_CONFLICT；不合法输入新建作业数=0；共用严格正则/^[1-9]\d*$/原始串validateExpectedVersion()单点拦截；禁止混写422/409双码，禁止非法输入建幽灵作业 | 原型已实测通过 |
| `P03-AC24` | `F030` | `P0` | B3 | 标准规范护栏#6（§5.1） | `P03-ACT-11` | 清晰区分正常轮询/PAUSED_503/STOPPED_TERMINAL三态；503下手动刷新报错且lastSyncAt不变，4大页签全部写操作均返503；进入终态后轮询自动停止；仅变更本地轮询态；禁止503伪报终态，禁止503刷新推进同步时间，禁止503期间任何写操作成功 | 原型已实测通过 |
