# AIEV-6｜P03 模型评测（V1.1）双基线同步与端到端追溯记录

- **工单与版本**：`AIEV-6`（P03 模型评测）｜细化基线版本：`V1.1`（R3 评审通过历史修订号为 Multica Docs `rev 3`；当前送审 Multica Docs 为 `rev 5`，已精确回退与 `rev 3` 正文一致 · GitHub `hahalong/ai-evaluation-uiux` PR #40 独立分支 `feature/aiev-6-11-p03-p09-v1.0`，未合入 `main`）
- **独立专业评审结论** （双评审均已通过，0 P0 / 0 P1）：
  - **Architect 架构与公共合同评审**：R1 检出 6 P1 + 4 P2 修订后，**R2 复验结论为通过** （PASS · 0 P0 / 0 P1，确认零新增 DDL，全部对齐现行 OpenAPI 3.1.0、15 Schema PG17 物理表与 P13 现行角色真源；4 条实施期 P2 工程校准注记留待编码期按 OpenAPI 机器合同落实）。
  - **PRD-UIUX-Reviewer 产品与交互评审**：R1（7 P1 + 12 P2）与 R2（3 P1 + 7 P2）全部修清后，**R3 定向复验结论为通过** （PASS · 0 P0 / 0 P1，PR #40 `e09a1ec` + Docs `rev 3`），并出具双基线影响清单（主 PRD `A1` ~ `A7`、整体 UI/UX `B1` ~ `B4`）及 4 条不阻塞 P2 建议（`P2-R3-01` ~ `P2-R3-04`，已在本轮双基线同步中顺手修清，无需再复验）。
- **终审边界声明**：专业评审通过与双基线同步 PR 提交**不等于人类负责人最终批准**，不构成业务代码开发、主分支合并或生产发布授权；待人类负责人审阅合并评审包并明确批准后，方可标记为已确认全局基线。

---

## 一、双基线影响核对与同步清单

### 1.1 基线 A：主 PRD（`V1.4-R1` §6.3）— 涉及，已完成增量差异归档（原文保持只读）

- 飞书主 PRD `V1.4-R1` 与仓库基准件 `docs/aiev94-v1.4/` 全程保持只读不覆盖。
- 已逐条核对主 PRD `V1.4-R1` §6.3（`F-09 / F-27 / F-28 / F-29 / F-38`、`AC-05 / AC-17 / AC-18 / AC-19`）与附册 3（`FR-P03-01` ~ `FR-P03-07`），输出全部 7 项增量差异（`DIFF-P03-01` ~ `DIFF-P03-07`，覆盖 `A1` ~ `A7`）至 `docs/p03-v1.0/主PRD-V1.4-R1-P03-V1.1增量差异清单.md`。

### 1.2 基线 B：GitHub 整体 UI/UX（`hahalong/ai-evaluation-uiux`）— 涉及，已完成独立分支同步

| 影响项 | 核对问题 | 本轮同步裁定与落地改动 |
|---|---|---|
| `B1` 信息架构映射（整体 6 页 ↔ P03 V1.1 4 页签） | 整体 `V1.4-R1` 原型保留全平台 89 页骨架，P03 归属「质量运营 → 模型评测」6 个子页（`P03-UI-01` ~ `P03-UI-06`）；P03 `V1.1` 细化交互原型采用 4 个业务主链页签（`#tab=f029|f031|f030|f033`）。 | **保留全平台 89 页骨架零删改作为整体导航壳层，将 P03 4 页签高保真原型与图文 PRD 按语义映射挂载到全部 6 个 `P03-UI-*` 页面**：① `P03-UI-01`（模型任务总览）↔ `#tab=f030`（只追加运行列表与预检冻结）；② `P03-UI-02`（来源与版本关系）↔ `#tab=f029`（`hosting_tier` 分级准入、`op180` 与按模型参数指纹）；③ `P03-UI-03`（效果配置与逐例结果）↔ `#tab=f031` + `#tab=f030`（`AssetPayload_suite` 套件、Δ3 `202` 夹具、`op024` 恢复与冲突人工对账）；④ `P03-UI-04`（量化对照）↔ `#tab=f033`（双项目版本对照、提速不抵消质量 `FAIL`、`PARTIAL` 与禁自对照）；⑤ `P03-UI-05`（设备会话与测量）↔ `#tab=f033`（`EX09 DeviceMeasurement`、`REAL_DEVICE`/`EDGE_BENCH` 区分、中断解耦与闭集 `op144`）；⑥ `P03-UI-06`（结论与限制）↔ `#tab=f030` + `#tab=f033`（R3 终态守卫与 `PUBLIC_HTTP op033/036/120/034` 移交）。 |
| `B2` 角色口径与项目隔离 | 整体原型中 P03 页面需与 P13 现行角色码及 `AIEV-423/424` 全局项目隔离保持一致，且跨页跳转严禁提权。 | 在 `dist/aiev94-v1.4/roadmap-data.js` 的 `P03-UI-01` ~ `06` 全部 8 个原型直达链接与 5 个图文 PRD 链接中均透传当前壳层角色映射（`eval_owner/eval_successor → EVALUATOR`、`biz_owner/biz_successor → BUSINESS`、`sys_tech → TECHNICAL`、`admin → SECURITY_ADMIN`，其余未映射角色如 `qa_auditor/reviewer/cost` 一律默认收口为 `READONLY_MEMBER`）与当前项目作用域（`enterprise → PRJ-ENT`，其余 `PRJ-CAR`）；`dist/p03-v1.0/prd-v1.0.html` 返回原型的链接同步透传或 Fail-Closed 回退 `READONLY_MEMBER`；`dist/p03-v1.0/index.html` 启动要求 `role` 与 `project` 均有效（任一缺失、为空或非法均 Fail-Closed 默认落至 `READONLY_MEMBER`），切换角色/项目或触发浏览器前进/后退（`hashchange`/`popstate`）均用 `replaceState` 立即以当前实时角色与项目覆写 URL 查询串并同步顶部 PRD 链接，杜绝经 PRD 往返、缺失参数冷开或后退+刷新复活旧写角色。 |
| `B3` 路由与跨页入口 | 核对 `/models` 与 `#tab=` 深链、结论页 `P03-UI-06` F033 直达及 P01 资产库路由。 | ① 在 `dist/aiev94-v1.4/app.js` 的 `parseHash` 中补齐 `#/models`（及 `#/models/P03-UI-01..06`）路由别名，冷开直达 `P03-UI-01` 模型任务总览零「深链地址无效」；② `P03-UI-06` 结论与限制页同步补齐 F030 与 F033 两个直达按钮；③ 确认 `assets/data/datasets` 为 P01 正式路由并兼容 `dist/index.html` 与 `dist/aiev94-v1.4/index.html` 双入口。 |
| `B4` 跨模块页面（无需变更） | 核对 P14-2、P15、P09 是否因 P03 V1.1 产生页面改动。 | **无需变更**。核对依据：`P14-2 V2.2` §2.2（`op064` 隔离与 T8 独立复位解锁）、`P15 V1.2` `P15-ACT-14`（闭集 `op144Request` + `422 EVIDENCE_NOT_RELATED` + 必填 `reason`）与 `P09`（`op036` 只读对比移交），三者已定稿口径与 P03 V1.1 完全一致。 |

---

## 二、端到端追溯矩阵（详细 PRD → 主 PRD → 整体 UI/UX → 操作与验收）

| 能力域 | P03 详细 PRD（`V1.1`） | 主 PRD `V1.4-R1` 差异项 | 整体 UI/UX（89 页壳层） | P03 独立高保真原型页签 | 操作映射 ID | 验收标准 ID |
|---|---|---|---|---|---|---|
| 模型接入、分级准入、参数指纹与 `op180` | §2.1–2.3、§3.1、§4.1 | `DIFF-P03-01` / `02` / `03` | `P03-UI-02`（来源与版本关系） | `#tab=f029` | `P03-ACT-01` ~ `05` | `P03-AC01` ~ `05`、`21` ~ `23` |
| 首期领域套件（`AssetPayload_suite`）、Δ3 夹具与 F032 门控 | §3.1、§4.2、§6.1 | `DIFF-P03-06` / `07` | `P03-UI-03`（效果配置与逐例结果） | `#tab=f031` | `P03-ACT-06` ~ `09` | `P03-AC06` ~ `10` |
| 批量运行只追加列表、SSE 解析、`op024` 恢复、`op023` 取消与冲突对账 | §2.3、§3.2、§4.3 | `DIFF-P03-04` / `07` | `P03-UI-01` / `P03-UI-03` / `P03-UI-06` | `#tab=f030` | `P03-ACT-10` ~ `14`、`18` | `P03-AC11` ~ `16`、`21` ~ `24` |
| 微调/量化对照、`EX09 DeviceMeasurement` 与闭集 `op144` 结案 | §3.3、§4.4 | `DIFF-P03-05` / `07` | `P03-UI-04` / `P03-UI-05` / `P03-UI-06` | `#tab=f033` | `P03-ACT-15` ~ `18` | `P03-AC17` ~ `20`、`23` |
| 零 DDL PG17 物理表归属、封存参考硬隔离与 3 项合同增量 | §4.5、§4.6、图 6 | `DIFF-P03-07` | `P03-UI-06` + 图文 PRD §4.5–4.6 | 全站防呆与演练台 | `P03-ACT-02/07/13/16/18` | `P03-AC13/18/19` |

---

## 三、R3 顺手关闭的非阻塞 P2 明细（零实质变更细化 PRD 规则）

| 编号 | 原建议问题 | 本轮落实改动 | 验证结果 |
|---|---|---|---|
| `P2-R3-01` | 新建运行 `attempt=0` 时 SSE 面板仍显示上一运行的 `sample_042` | 新建运行初始 `sseSample = null`，`renderF030()` 在 `attempt === 0` 或无样本时渲染「暂无已完成样本」空态，已完成样本显式绑定 `run_id` | 无头 Chrome 实测通过 |
| `P2-R3-02` | `QUANT_COMPARE` 无基准可保存并标 `FULL 完全可比` | `QUANT_COMPARE` 无基准返 `422 BASELINE_REQUIRED_FOR_QUANT_COMPARE`；端侧无基准保存标「单版本实机/台架效果评估（无对照基准）」，绝不标 `FULL` | 无头 Chrome 实测通过 |
| `P2-R3-03` | 血缘自由文本可在 `PRJ-ENT` 手工填入 `ds_car_train_v2` | 登记弹窗新增当前项目作用域的训练/校准数据集下拉框，并拦截任何手工输入他项目 `ds_*` 标识返 `422 CROSS_PROJECT_DATASET_FORBIDDEN` | 无头 Chrome 实测通过 |
| `P2-R3-04` | 新建运行的 `PENDING` 分片在演练台无推进入口 | 演练台新增「推进当前运行 PENDING 分片执行 → SUCCEEDED」，按当前项目生成归属本 `run_id` 的样本并支持完整演示 `PENDING → SUCCEEDED → COMPLETED` | 无头 Chrome 实测通过 |

---

## 四、未决项、风险边界与合入说明

1. **未验证后端与实机项** （明确留待后续开发/CR/QA 实施包验收）：PostgreSQL 17 + `FORCE RLS` 真实持久化与并发锁序、RabbitMQ 幂等重试、X25519 密钥内存解封与出站 CIDR/DNS Rebinding 拦截（`TC-P03-05`）、内网 `vLLM` SSE 半程断流与 `op063 UNPRICED` 对账（`TC-P03-06`）、车端实机/台架 L3 窗口 `EX09` 采集与 P14-2 T8 复位联动（`TC-P03-07`）。
2. **实施期工程注记**：Architect R2 留存的 4 条非阻塞 P2 注记（`op012Request` 精确键名与 `observation_level` 枚举、`op013` 写 `registry.access_profile`、`op006Request.role` 枚举、`op024Request` 闭集与开发前拉取 Gitea 远端最新尖端复核）须在 P03 技术设计与编码期严格按 OpenAPI 机器合同落实；Δ1 / Δ3 / Δ4 三项合同增量合入 OpenAPI 前维持「待同步」标注。
3. **PR #40 分支内容提示**：当前 PR #40（`feature/aiev-6-11-p03-p09-v1.0`）同批承载了 **P03 V1.1** （已通过双评审并完成双基线同步）与 `AIEV-11` 的 **P09 V1.0-draft** （初始草案），建议由人类负责人决定：等待 `AIEV-11` 评审收口后合并 PR #40，或指令将 P03 `V1.1` 拆出独立 PR 提前合入 `main` 并发布 GitHub Pages。
