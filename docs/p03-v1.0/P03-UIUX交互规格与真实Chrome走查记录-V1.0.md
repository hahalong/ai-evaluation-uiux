# P03 模型评测（AIEV-6 · V1.1）｜UI/UX 交互规格与真实 Chrome 走查记录

> 文档版本：`V1.1`（R2 闭环修订版，归属议题 `AIEV-6`，保持 `docs/p03-v1.0/` 与 `dist/p03-v1.0/` 稳定路径）  
> 对齐基线：主 PRD `V1.4-R1`、`P02 C.8`、`P13` 现行角色真源、`P14-2 V2.2`、`P15 V1.2`、`AIEV-194/208/385`（PR #162 `op180`）、OpenAPI 3.1.0（`3675b9cb`）及批次 2 测试用例总表 `TC-P03-01` ~ `TC-P03-07`  
> 配套原型：`dist/p03-v1.0/index.html`（`V1.1`） · 配套离线 HTML PRD：`dist/p03-v1.0/prd-v1.0.html`（`V1.1`）  
> 诚实证据边界声明：本走查记录仅证实离线高保真交互原型与图文 PRD 的信息架构、响应式零溢出、矢量图交互及前端状态机与防呆逻辑，不替代真实 PostgreSQL 17 持久化、FORCE RLS、RabbitMQ 并发重试、X25519 密钥解封、内网 vLLM 流式压测或车端实机 L3 窗口验收，亦不代替独立专业评审与最终批准。

---

## 1. 页面信息架构与 5 大真实业务入口（主屏零演示按钮）

P03 `V1.1` 高保真原型采用顶部角色与项目双切换器（6 类现行 P13 身份：`EVALUATOR` / `EVALUATION_OWNER` / `TECHNICAL` / `BUSINESS` / `SECURITY_ADMIN` / `只读访客（项目只读范围）` × 2 个隔离项目 `PRJ-CAR` / `PRJ-ENT`）+ 4 大 URL Hash 同步业务页签（`#tab=f029|f031|f030|f033`，双项目均开放 `F033` 版本对照）+ 顶部直达 `prd-v1.0.html` 双向入口。

业务主屏彻底消除任何“尝试 / 注入 / (4xx)”类演示按钮，补齐全部 5 大真实端到端业务表单与弹窗；故障注入与异步 202 作业推进统一收口至底部折叠 `<details id="drillConsole">` 演练台：

| 页签 Hash | 业务视图 | 核心契约（对齐 OpenAPI 3.1.0） | 真实业务入口与交互红线 |
|---|---|---|---|
| `#tab=f029` | 接入验证与任务匹配 | `op001 / op012 / op013 / op014 / op045 / op071 / op148 / op180` | ① **登记模型版本弹窗** （`op012`）：按当前项目动态生成默认值（`PRJ-ENT` 零出现 `obj_car_`），`hosting_tier` 切换 `SELF_HOSTED`（`dependencies.build_sha256` + 血缘训练集提取）与 `MANAGED_BLACKBOX`（4 字段 `blackbox_declaration`，黑盒填摘要返 `422 BLACKBOX_BUILD_DIGEST_FORBIDDEN`，出网许可从安全审批真源读取不轻信自由文本 `approval_ref`）；② **按模型独立配置冻结参数弹窗** （`op013`）：未绑定覆盖返 `422`，合法变更仅重算所选模型 `param_fingerprint` 并仅重置该模型 `MATCHED` 为 `DRAFT`；③ 真实自测按钮（`op014`）：未获准或未核验供应商返 `403 VENDOR_EGRESS_DENIED`，回执分列三项独立结论与可展开原始输出，追加保留全部历史；④ 已生效 `op180` 停用/恢复弹窗（先判角色 `403 ROLE_FORBIDDEN` 再判人员级 SoD `403 INDEPENDENCE_REQUIRED`、`VALIDATING` 禁停 `409`、恢复严格保持原 `match_status`）。 |
| `#tab=f031` | 领域套件与专业扩展 | `op002–007 / op068 / op069 / op148` + Δ3 `asset-versions/{id}/fixture-validations` | ① 上游 P01 只读引用（空态指向占位路由 `../aiev94-v1.4/index.html#/assets/data/datasets` + 刷新按钮）；② **装配领域套件弹窗**：映射 `AssetPayload_suite` 保存新草稿 → Δ3 `202` 异步夹具试评（琥珀态 `VALIDATING` + 反例误判 `PASS` 资格不通过分支 + `canViewJob()` 回执鉴权，事件缺暴露量返 `422 EXPOSURE_DENOMINATOR_REQUIRED`）→ 先判角色（`403 ROLE_FORBIDDEN`）再判同号 SoD（`403 SELF_APPROVAL_FORBIDDEN`）的异账号双签发布；③ `PUBLISHED` 不可变套件全角色隐藏签认/发布按钮仅留「基于此版本创建新草稿」，直调写返 `409 SUITE_ALREADY_PUBLISHED`；④ F032 统一真实 **提交扩展草稿弹窗** （无证据发布 `422`、安全无书面授权 `403`）。 |
| `#tab=f030` | 批量评测与恢复对账 | `op015 / 018 / 019 / 022 / 023 / 024 / 033 / 034 / 036 / 045 / 067 / 120` | ① **只追加运行选择器 + 新建批量评测与预检弹窗** （`op015/019/022`）：数据集列表按当前项目与所选已发布套件 `asset_refs` 动态派生（`PRJ-ENT` 零出现 `ds_car_`），重叠判定读取模型血缘训练集（`422 DATA_LEAKAGE_OVERLAP`），冻结启动只追加不覆盖既有运行且新运行分片初始 `PENDING`；② **取消运行按钮与弹窗** （`op023`）：`202 ACK` → 琥珀态 `CANCEL_REQUESTED` → 查询失败保 `CANCEL_UNKNOWN`（暂停轮询 `PAUSED_UNKNOWN` 并禁止恢复返 `409 RUN_CANCEL_IN_PROGRESS_OR_UNKNOWN`，允许重新核清/取消直到 `CANCELLED`）；③ 单一恢复入口 `op024`（`S1=60` 含样本行 Q3 + `S2=60` = `120`，恢复按失败 `trial` 数 `+12` 追加 `attempt` 并清零 `sample_089`）；④ 重复冲突缺口行提供真实 **人工对账归账弹窗** （`EVALUATOR` 归责协同 P15）；⑤ R3 终态守卫拦未决/待执行分片或缺口（`409`），前端移交走 `PUBLIC_HTTP op033/036/120/034`。 |
| `#tab=f033` | 版本量化与端侧实机 | `op018 / 019 / 053 / 054 / 064 / 144` + `EX09 DeviceMeasurement` | ① 双项目（`PRJ-CAR` 与 `PRJ-ENT`）均可见版本对照区，配置真实 **新建版本/设备对照方案弹窗** （基准下拉默认「无合格基准」，`collection_mode` 从候选版本只读派生，禁自对照 `422 IDENTICAL_BASELINE_AND_CANDIDATE`，基准与候选双侧准入校验，`EDGE_REAL_DEVICE` 仅接受 `REAL_DEVICE`、`SIMULATION`/`OFFLINE`/`BENCH` 一律 `422`、台架改选 `EDGE_BENCH` 如实标非实机结论、缺窗口 `409`、量化兼换硬件自动 `PARTIAL`）；② `edgeDevices` 按项目独立存储，`PRJ-ENT` 清空显无受控设备空态且零残留 `PRJ-CAR` DOM；③ 闭集 `op144Request` 结案弹窗（只读核对双侧 `isolation_id` + 必填 `reason` + `422 EVIDENCE_NOT_RELATED` + P14-2 T8 复位解锁指引）。 |

---

## 2. 前端状态机、无障碍与防呆红线（R2 定向复验全项闭环）

1. **异步 `202 ACK` 中间态与 `UNKNOWN` 事实保护**：自测（`op014`）、Δ3 夹具校验、分片恢复（`op024`）与任务取消（`op023`）收到 `202` 均呈琥珀中间态；查询 `FAILED` 外部事实严格保持 `UNKNOWN`（`CANCEL_UNKNOWN` 暂停轮询 `PAUSED_UNKNOWN` 并禁止恢复与派发新 `attempt`，允许重新取消）；终态禁用全部写入口。
2. **角色与项目切换首帧清空瞬态 UI + 全项目/全弹窗零串数据 + `replaceState`**：切换角色或项目首帧执行 `clearTransientUi()`，同步重渲染 4 页签确保 `PRJ-CAR → PRJ-ENT` 在全页及全部写弹窗（新建运行、登记模型、版本对照）零残留 `ds_car_`、`obj_car_`、CAR 设备号与隔离批次号；非法 Hash 重定向使用 `history.replaceState`，浏览器后退键绝不被困。
3. **同源鉴权 `canViewJob()` 列表零渲染与 `404` 零泄漏**：自测历史、夹具回执与分片恢复回执在列表渲染阶段即调用 `canViewJob()`，全部 5 类无权角色页面 DOM 中 `op_job_` 出现次数严格为 `0`；直接调用 `openReceiptModal()` 仍返回 `404 OPERATION_NOT_FOUND` 且零回显作业号与证据 ID。
4. **严格无规范化 `expected_version` 与完整弹窗焦点陷阱**：全写弹窗共用原始串正则 `/^[1-9]\d*$/`（拒绝 `""`、`"03"`、`" 3 "`、`"+3"`、`"0"`、`"-99"`、`"1.5"`、`"abc"` 返 `422 INVALID_EXPECTED_VERSION`，过期正整数返 `409 VERSION_CONFLICT`）；弹窗打开焦点进入弹窗，`Tab` / `Shift+Tab` 焦点陷阱在弹窗首尾可聚焦元素间循环（连按 30 次 Tab 不逸出），按 `Esc` 关闭并精确归还焦点至触发按钮。
5. **全页签 `503` Fail-Closed 与四态诚实轮询**：`503` 故障注入后，4 大页签所有写操作均返回 `503 DEPENDENCY_UNAVAILABLE`，轮询切为 `PAUSED_503` 且手动刷新报错绝不推进 `lastSyncAt`；`CANCEL_UNKNOWN` 切为 `PAUSED_UNKNOWN`；进入真正终态（`COMPLETED` / `CANCELLED`）自动停止轮询（`STOPPED_TERMINAL`）。

---

## 3. 真实自动化测试执行结果（V1.1 R2 定向修清实跑记录）

### 3.1 Node 单一真源同步与洁净度校验

- 命令：`node --test tests/*.test.cjs`
- 结果：**250/250 PASS** （含 `tests/aiev6-p03-v10-sync.test.cjs` 全量通过）
- 覆盖断言：CSV 每行严格 20/21 列与合法优先级、18×24 100% 双向对称零悬空、零混写 `422/409`、全文件零禁用姓名与机构名、零非现网角色编码及已废弃合同代号、零括号加粗错配与 ProseMirror 加粗陷阱、主屏零“尝试/注入/(4xx)”演示按钮、6 张矢量 SVG 与宽列 `min-width:280px` 规则、R2-01~03 与 P2-N1~N7 关键标识符与错误码齐备。

### 3.2 Playwright 无头 Chrome 全量交互走查（6 视口 + R1 + R2-01..03 + P2-N1..N7 全探针）

- 命令：`python3 tests/aiev6-p03-v10-browser.py`
- 实际输出 JSON：

```json
{
  "prd_html_6vp_zero_overflow": true,
  "prd_6_svg_zoom_esc_focus": true,
  "prd_op_col5_width_px": 280,
  "proto_4tabs_6vp_zero_overflow": true,
  "r1_02_zero_main_demo_buttons": true,
  "r1_06_zero_op_job_in_dom_and_404": true,
  "p2_06_n4_modal_focus_trap_30_tabs_and_esc": true,
  "p2_n2_blackbox_arbitrary_ref_denied_403": true,
  "p2_03_n5_per_model_param_reset": true,
  "p2_04_05_selftest_history_and_3_verdicts": true,
  "r1_05_p1_1_op180_orthogonal_and_sod": true,
  "p2_08_strict_expected_version_regex": true,
  "r1_03_published_suite_immutable": true,
  "p2_10_p01_placeholder_route": true,
  "p2_n3_async_202_fixture_and_fail_branch": true,
  "p2_n7_role_before_sod": true,
  "flow2_f031_f032_real_ui": true,
  "r2_01_append_only_runs_and_pending_shards": true,
  "flow3_f030_op019_preflight_blocks": true,
  "r2_02_ent_zero_car_leak_and_lineage_overlap": true,
  "p2_02_trial_120_attempt_plus_12_and_gap_clear": true,
  "p2_n6_real_conflict_reconcile_modal": true,
  "r1_04_r3_guard_and_terminal_lock": true,
  "flow4_p2_n1_cancel_unknown_guards_and_cancelled": true,
  "r1_07_per_project_f033_zero_dom_leak": true,
  "r2_03_f033_strict_compare_guards": true,
  "p1_4_p2_09_op144_evidence_not_related_and_t8_guidance": true,
  "p2_01_503_blocks_all_writes_4tabs": true,
  "p2_07_hash_replaceState_back_not_trapped": true,
  "console_errors": 0,
  "page_errors": 0,
  "status": "PASS"
}
```

| 实测维度 | 覆盖范围 | 实测结果 |
|---|---|---|
| 多视口零溢出（PRD + 原型 4 页签） | `320 / 375 / 768 / 1024 / 1280 / 1440 px` | 全档 `0 px` 水平溢出 |
| 6 张矢量 SVG 放大与无障碍回焦 | `fig-1` ~ `fig-6` 放大弹窗 + `Esc` 键关闭 | 6/6 正确渲染放大 SVG 且 `Esc` 焦点精确回落原触发按钮 |
| R2-01 只追加运行列表与 `PENDING` 分片 | 运行中 `run_car_20270102_01` 下新建运行 → 校验新分片 `PENDING` + R3 阻断 + 旧运行状态/分片/2 缺口完整可切回 | 全部断言通过 |
| R2-02 企业项目零串车载数据与血缘重叠 | `PRJ-ENT` 登记模型与新建运行弹窗 DOM 零 `ds_car_`/`obj_car_`；ENT 血缘训练集返 `422 DATA_LEAKAGE_OVERLAP`，独立数据集通过冻结 | 全部断言通过 |
| R2-03 F033 对照严格准入与形态防替代 | 基准默认空、`collection_mode` 只读、禁自对照 `422`、禁未获准黑盒 `403`/缺摘要 `422`、`EDGE_REAL_DEVICE` 拦 `SIMULATION`/`OFFLINE`/`BENCH`（`422`）及缺窗（`409`）、合法实机与 `PARTIAL` 保存正常 | 全部断言通过 |
| P2-N1 ~ P2-N7 全清验证 | `CANCEL_UNKNOWN` 禁恢复 + `PAUSED_UNKNOWN`；黑盒自由文本 `approval_ref` 拒 `403`；Δ3 `202` 异步夹具 + 反例误判失败分支；30 次 Tab + 10 次 Shift+Tab 焦点陷阱；按模型独立参数指纹重置；冲突缺口行真实人工对账弹窗；`op180`/`op006` 先判 `ROLE_FORBIDDEN` 再判 SoD | 全部断言通过，`console_errors = 0`，`page_errors = 0` |

---

## 4. 未验证后端与环境边界（待后续实测补齐）

1. PostgreSQL 17 持久化、已合入 `0036_aiev385_object_version_availability.sql` 与 `FORCE RLS` 跨项目隔离真实并发压测；
2. 通用 HTTP/SSE 外部执行器出站 CIDR 黑名单、DNS Rebinding 拦截与 X25519 密钥内存解封零落盘复测（`TC-P03-05`）；
3. 内网 `vLLM` / T1 流式桩在 `ENV-2A Staging` 的真实 SSE 半程断流重试、TTFT 落库、`reasoning` 分离与 `op063 pricing_state: UNPRICED` 对账（`TC-P03-06`）；
4. 车端实机 / 台架专批窗口下的 `EX09 DeviceMeasurement` 真实硬件采集、中断隔离复原、服务端 `op144` 审计链校验及 F032 P1 专业沙箱扩展验收（`TC-P03-07`）。
