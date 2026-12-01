# Agent A：第 3 轮架构映射及 EX09 合同复核

日期：2026-12-02。本次延续尚未结束的第 3 轮，仅核对架构映射和设备测量合同；没有新增评审轮次，也不代表主 PRD 全文对齐通过。设计仍为候选稿，完整来源复核待办保留。

已检查的架构映射将 15 个产品模块、24 个架构组件、16 个技术模块和三类对象的 12 个场景分别列出。模型、Agent 和非 Agent 应用已展开到规划、执行、评分与结果处理。P10 的诊断记录由 aggregation 写入 `results.diagnosis`，外部缺陷链接由 integration 写入；P11 的订阅/触发、反馈/趋势、方案、任务和候选资产分别由 integration、aggregation、plan_compiler、workflow、registry 写入，没有新增跨模块直写权。

本次负责关闭 R3-ARCH-3：新增内部插件 Port `EX09 DeviceMeasurementCollector.collect(ctx, input)`，归 P03/执行器，目标实现为 `plugins/tools`，由 `packages/worker_runtime` 调用。`EX07 TerminalObserver.observe` 保留 P04 的 Agent 独立终态观察职责。EX09 不增加设备侧网络服务、HTTP 接口或数据表，Worker 不获得主库或 MQ 凭据。

测量参数有明确冻结链路：`ModelPlanner` 生成 `PlanIR.device_measurement_plans`，`FreezeService` 将其纳入 `planning.manifest.control_bundle` 和冻结内容摘要；调度只将当前评测单元适用的计划投影为 `ExecutionBundle.device_measurement_plans`。计划包含精确采集器/运行时/负载规则版本、对象与设备、测量种类、预热次数、窗口、采样间隔、样本上限和时钟来源。变更这些参数须重新预检、确认并冻结新修订。

新增三个 Schema：`DeviceMeasurementPlan`、`DeviceMeasurementCollectInput`、`DeviceMeasurementCollection`。EX09 按 `plan_key` 选择冻结计划，使用同一执行包内的 `ResourceGrant` 和 `FORMAL` 材料上下文。当前合同适用于正式 `EXECUTE` 路径，不将独立试评、验证或校准伪装为正式执行。测量回传实际样本、环境、可用状态和原始产物；不可用时保存原因，不补零或生成评分结论。

现有 `op053` 暂存与 `op054` 提交承担材料登记。`op054` 的 `source_kind=DEVICE_MEASUREMENT` 分支要求 `upload_id`、`attempt_id`、`context`、`content_hash` 等既有字段，并将 `actual` 约束到 `DeviceMeasurement`；服务端复核计划、当前工作授权、资源租约和上下文后写 `evidence.record.actual`。`raw_file_id` 由证据服务核验上传文件后补齐并与 `evidence.record.file_id` 一致，客户端不得传入。其他 `source_kind` 保持原有合同。

[验证脚本](../code-framework/test_device_measurement_contract.py)使用仓库相对位置定位合同，不依赖临时目录。在已安装 `jsonschema` 的 Python 环境，从仓库根目录运行：

```sh
python docs/development-baseline/code-framework/test_device_measurement_contract.py
```

已通过 23 项检查，包括合法测量提交；测量种类与单位冲突；零采样间隔；缺少上传、attempt、摘要或上下文；客户端伪造文件 ID；AVAILABLE 空样本；UNAVAILABLE 缺少原因；将 FORMAL 改为 PILOT；缺少冻结计划或资源授权；原非测量材料分支兼容。全部 303 个 Schema 的语法和本地引用校验通过，HTTP 操作仍为 114 项。

以上是设计合同及负例验证。设备采样、当前权限、跨字段一致性、租约窗口、落库事务和真实环境联调仍须由对应工作包实现并验收；本报告不将这些运行验证或主 PRD 全文审阅记为已完成。页面、接口目录、全站锚点及整体验证由主线程统一生成和复核，本 Agent 未运行页面生成脚本。
