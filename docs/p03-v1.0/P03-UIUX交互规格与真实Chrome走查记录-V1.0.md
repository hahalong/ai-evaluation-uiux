# P03 模型评测（AIEV-6 · V1.0）｜UI/UX 交互规格与真实 Chrome 走查记录

> 文档版本：V1.0（对应议题 `AIEV-6`） · 对齐基线：主 PRD `V1.4-R1`、`P02 C.8`、`AIEV-194/208/385` 及批次 2 测试用例总表 `TC-P03-01` ~ `TC-P03-07`  
> 配套原型：`dist/p03-v1.0/index.html` · 配套离线 HTML PRD：`dist/p03-v1.0/prd-v1.0.html`  
> 诚实证据边界声明：本走查记录仅证实离线高保真交互原型与图文 PRD 的信息架构、响应式零溢出、矢量图交互及前端 6 项防呆状态机逻辑，不替代真实 PostgreSQL 17 持久化、FORCE RLS、RabbitMQ 并发重试、X25519 密钥解封、内网 vLLM 流式压测或车端实机 L3 窗口验收，亦不代替独立专业评审与最终批准。

---

## 1. 页面信息架构与业务 / 演练分层

P03 高保真原型采用顶部角色与项目双切换器（5 类角色 `EVALUATOR / MODEL_TECH / BUSINESS_OWNER / DEVICE_OPS / VIEWER` × 2 个隔离项目 `PRJ-CAR / PRJ-ENT`）+ 4 大 URL Hash 同步业务页签（`#tab=f029|f031|f030|f033`）+ 顶部直达 `prd-v1.0.html` 双向入口。业务主屏仅展示真实产品界面；503 故障注入、CAS 过期提示、202 异步作业推进、跨任务告警注入、异常批次证据注入与演示重置全部收敛至底部折叠 `<details id="drillConsole">` 演练台。

| 页签 Hash | 业务视图 | 核心契约 | 关键用户任务与交互红线 |
|---|---|---|---|
| `#tab=f029` | 接入验证与任务匹配 | `op001 / op012 / op013 / op014 / op045 / op148` + AIEV-385 停用恢复 | 区分 `SELF_HOSTED` 与 `MANAGED_BLACKBOX`；仅 URL 缺 `build_digest` 允许存草稿但冻结硬阻断 `422 BUILD_DIGEST_REQUIRED`；未获准供应商 API 拒调 `403 VENDOR_EGRESS_DENIED`；未绑定参数覆盖返 `422 UNBOUND_PARAMETER_OVERRIDE`；停用/恢复弹窗共用 `validateExpectedVersion()`；自测 `202` 先显琥珀中间态 |
| `#tab=f031` | 领域套件与专业扩展 | `op002–007 / op068 / op069 / op148` + 套件夹具资格增量 | 上游 P01 仅加载 `PUBLISHED` 精确版本，空态提供新标签跳转 P01 + 刷新按钮（不复制 P01 写表单）；跑通正例/反例/缺记录三类夹具；事件缺无事件暴露量返 `422 EXPOSURE_DENOMINATOR_REQUIRED`；双人异账号确认发布（同号自签 `403 SELF_APPROVAL_FORBIDDEN`、仅查看权 `403 SUITE_PUBLISH_DENIED`）；F032 七类未验证恒显「待建设 / 未验证」 |
| `#tab=f030` | 批量评测与恢复对账 | `op015 / 018 / 019 / 022 / 023 / 044 / 045 / 049–067 / 088 / 106` + `PL02 / EX01 / OC01–06` | 并列计划 `trial`（与独立组 `n`）和实际 `attempt`；SSE 规范化抽屉分离 `reasoning` / `text` / `ttft_ms` 并剔除 `provider_debug`，缺用量显式标 `UPSTREAM_USAGE_UNAVAILABLE`；分片恢复仅增 `attempt` 不改 `trial`，错答返 `409 QUALITY_ERROR_NOT_RECOVERABLE`；摘要按 `run_id` 强绑定；本地三态轮询条与 `canViewJob()` 同源回执鉴权 |
| `#tab=f033` | 版本量化与端侧实机 | `op018 / 019 / 053–055 / 064 / 144` + `EX09` 端侧采集增量 | 并列微调目标收益与既有能力退化（无基准宣称提升返 `422`）；量化提速绝不抵消质量 `FAIL`；量化兼换硬件标 `PARTIAL`；形态标签（实机/台架/云端模拟）只读独立；缺窗口返 `409`；中断标 `UNVERIFIED` 并隔离 `QUARANTINED`（禁仿真替代）；告警结案强检双侧 `isolation_id` 非空且严格相等（`422 ISOLATION_BATCH_MISMATCH`） |

---

## 2. 六项原型防呆红线与实机验收映射

1. **异步 `202 ACK` 中间态与 `UNKNOWN` 事实解耦**：发起自测与分片恢复先呈现琥珀色 `VALIDATING` / `RECOVERY_QUEUED`；经演练台推进查询 `FAILED` 后，外部事实严格保持 `UNKNOWN` 且绝不伴随「已通过 / 已释放 / 已核清」文案；已确证终态禁用并阻止重复提交。
2. **角色与项目切换首帧全清瞬态 UI**：切换角色或项目时同步执行 `clearTransientUi()`，首帧清空全部 Toast、关闭并置空弹窗 DOM（`title / body / foot`）、重置全部筛选输入框、按权限裁剪导航与 KPI；`PRJ-ENT` 访问无权 `#tab=f033` 时零数据收口至 `#tab=f029`。
3. **跨任务与跨批次显式强绑定**：任务受影响摘要严格按 `item.run_id === currentRun.run_id` 过滤，注入 `run_foreign_999` 与无 `run_id` 告警零串单；高危设备隔离结案严格校验 `alert.isolation_id && evidence.isolation_id && alert.isolation_id === evidence.isolation_id`，缺批次与旧批次均返 `422 ISOLATION_BATCH_MISMATCH`。
4. **同页多入口同源鉴权**：列表与「查看完成回执」复用同一 `canViewJob()`，`VIEWER` 访问他人回执返回 `404 OPERATION_NOT_FOUND` 且响应体零回显他人 `operation_id` 与 `evidence_id`。
5. **全写弹窗共用严格 `validateExpectedVersion()` 校验**：停用恢复、分片恢复、隔离结案三大写弹窗全部实测空串、`-99`、`abc` 返回唯一 `422 INVALID_EXPECTED_VERSION`，过期版本返回唯一 `409 VERSION_CONFLICT`，非法输入新建作业数为 `0`。
6. **三态诚实周期轮询**：本地 5s 定时器在 `503` 注入后立即切为 `PAUSED_503`，此时点击手动刷新报错且 `lastSyncAt` 保持原值不动；推进任务至 `COMPLETED` 终态后自动停轮询（`STOPPED_TERMINAL`）。

---

## 3. 真实自动化测试执行结果（2027-01-02 实跑记录）

### 3.1 Node 单一真源同步与洁净度校验

- 命令：`node --test tests/aiev6-p03-v10-sync.test.cjs`
- 结果：**PASS** （`tests: 1, pass: 1, fail: 0, skipped: 0`）
- 覆盖断言：CSV 20/21 列结构、18 项操作与 24 条验收 100% 双向对称零悬空、零混写 `422/409`、全文件零禁用姓名与内部机构名、零 HTML 换行标签字面露出、零双重实体转义、零 Markdown 加粗转义残留与 ProseMirror 紧贴标点加粗风险、6 张内嵌矢量 SVG 及 `#opTable td:nth-child(5)` `min-width:280px` 宽列规则。

### 3.2 Playwright 无头 Chrome 全量交互走查

- 命令：`python3 tests/aiev6-p03-v10-browser.py`
- 实际输出 JSON：

```json
{
  "prd_html_6vp_zero_overflow": true,
  "prd_6_svg_zoom_esc_focus": true,
  "prd_op_col5_width_px": 280,
  "proto_4tabs_6vp_zero_overflow": true,
  "guardrail_1_202_and_unknown": true,
  "guardrail_2_and_4_role_switch_and_404": true,
  "f031_f032_domain_flows": true,
  "guardrail_3a_5_6_f030_flows": true,
  "guardrail_3b_f033_isolation_strict_match": true,
  "console_errors": 0,
  "page_errors": 0,
  "status": "PASS"
}
```

| 实测维度 | 覆盖范围 | 实测结果 |
|---|---|---|
| 多视口零溢出（PRD + 原型 4 页签） | `320 / 375 / 768 / 1024 / 1280 / 1440 px` | 全档 `0 px` 水平溢出 |
| 6 张矢量 SVG 放大与无障碍回焦 | `fig-1` ~ `fig-6` 放大弹窗 + `Esc` 键关闭 | 6/6 正确渲染放大 SVG 且 `Esc` 焦点精确回落原触发按钮 |
| 宽列可读性 | `#opTable td:nth-child(5)`（路径/契约列） | 实测渲染宽度 `280.0 px`（零 `< 70 px` 挤压列） |
| 6 项原型防呆与 P03 领域流 | F029/F031/F032/F030/F033 全链路与全部 6 条护栏 | 全部断言通过，`console_errors = 0`，`page_errors = 0` |

---

## 4. 未验证后端与环境边界（待后续实测补齐）

下列事项超出离线前端原型走查能力范围，须随实施包合入后在目标测试环境按 `TC-P03-01` ~ `TC-P03-07` 完成真实集成验收：

1. PostgreSQL 17 持久化、对象版本停用迁移（`0036_aiev385_object_version_availability.py`）与 `FORCE RLS` 跨项目隔离真实并发压测；
2. 通用 HTTP/SSE 外部执行器出站 CIDR 黑名单、DNS Rebinding 拦截与 X25519 密钥内存解封零落盘复测（`TC-P03-05`）；
3. 内网 `vLLM` / T1 流式桩在 `ENV-2A Staging` 的真实 SSE 半程断流重试、TTFT 落库与 `reasoning` 分离回读（`TC-P03-06`）；
4. 车端实机 / 台架专批窗口下的 `EX09` 真实硬件性能采集、中断隔离复原及 F032 P1 专业沙箱扩展验收（`TC-P03-07`）。
