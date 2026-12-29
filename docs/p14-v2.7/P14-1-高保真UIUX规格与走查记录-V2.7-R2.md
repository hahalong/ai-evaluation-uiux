# P14-1 预算与成本管理｜配套高保真 UI/UX 交互规格与真实 Chrome 走查记录（V2.7-R2）

- **关联细化 PRD**：`P14-1_Budget_Cost_PRD_V2.7-R2.md` / `P14-1_Budget_Cost_PRD_V2.7-R2.html`
- **高保真可交互原型（必交）**：`P14-1_Budget_Cost_Prototype_V2.7-R2.html`（离线即开，内置 3 个合成项目 `PRJ-EXP`/`PRJ-CAR`/`PRJ-ENT`、7 种 4.30 统一身份视角、底部折叠 `<details>` 评审演练台支持重置与全部边界注入，顶栏提供 PRD ↔ 原型双向直达链接及 `#pricing` / `#v1`～`#v4` URL Hash 同步）。
- **相对 `V2.7-R1` 修订闭环（4 项 P1 + 2 项 P2 全部清零）**：
  - **`P1-1` SVG 零溢框零重叠**：5 张矢量 SVG 全面加宽 `viewBox` 与卡片间距并重构折行，Playwright 自动化新增全部 5 张 SVG `getBBox()` 断言（文本严格居于所属 `<rect>` 与 `viewBox` 内且两两零重叠），5 张实拍 PNG 同步入证据包。
  - **`P1-2` `PRICE_APPROVER` 严格 D-02 隔离与视图 4 同源过滤**：`PRICE_APPROVER` 在视图 1/2/3 不再加载任何业务项目 `L/C/P/R/A` 与流水明细（`projects: []`，显式说明 `GET /api/v2/budgets/projects` 返 `403` 且视图 4 全局发价不依赖其 200，闭环 `CR-R1 阻塞-2`）；视图 4 异常表经 `canViewAnomalyRow()` 同源过滤，向 `PRICE_APPROVER` 完全隐藏 `CP-901`（`EV13/LED-2026-801`）与 `ANM-01`，仅展示 `UNPRICED` 与 `PRICE_OVERLAP_409`，并提供演练台探针核验越权直查 `CP-901` 回执返 `404 NOT_FOUND` 零泄漏。
  - **`P1-3` 全 6 个写入口统一防呆 #1/#5/#6 与 `API-11` 异步中间态**：`API-03/10/08/参考价目导入/API-11/API-12` 全部纳入统一 `503` 硬阻断 + `validateExpectedVersion()`（空/`-99`/非正整数返 `422`，旧版本返 `409`）+ 只追加审计；`API-11` 补价改为弹窗确认 → 返回琥珀态 `202 REPRICING` 启动轮询 → 查询失败保持 `UNKNOWN`（维持 `UNPRICED`、严禁写 `¥0`、可重算重试）→ 终态 `CONFIRMED` 停止轮询。
  - **`P1-4` `X-Project-Id` 作用域口径统一**：PRD §5、`operations.csv`（`P14-ACT-06/17`）与原型视图 4 一致明确——仅项目级接口强带 `X-Project-Id`，平台全局单价接口 `API-08` / `API-08b` 不强制 `X-Project-Id`（`POST /prices` 保留 `Idempotency-Key`）。
  - **`P2-1` 标签与窄列防竖排换行**：`.tag` 与窄列（`版本`/`时间`/`结果`/`操作`/`单价`）强制 `white-space: nowrap`，实测 `版本` 列头高度 `36px`。
  - **`P2-2` `#pricing` 路由别名与无权直达重定向**：`resolveHashToTab()` 支持 `#pricing` 映射 `v4`，`VIEWER` / `EVALUATOR` / `PROJECT_OWNER` / `TECHNICAL` 直接打开 `#pricing` 或 `#v4` 自动重定向回 `#v1` 并弹 `403` 提示，零泄漏视图 4 DOM。
- **验证边界声明**：本走查基于无头 Chrome + Playwright 离线合成原型、PRD HTML `getBBox()` 校验与 CSV 结构校验，覆盖 UI 布局、交互状态机、6 项前端防呆与多维查价逻辑；真实后端 PG17 并发锁序、CAS 竞态、Outbox 跨服务投递、P02/P08/P14-2 联调与 `INIT-01`～`08` 迁移均属未验证项，留待 `TD-V2.0` 开发与独立 QA 实测。

## 1. 信息架构与四视图路由映射

| 视图与路由 | 核心用户任务 | 4.30 允许角色与隔离边界 | 对应动作与验收 ID |
|---|---|---|---|
| **视图 1** `/budgets`（`FE17`） | 三模式分布 KPI、项目卡片与参考预警条（80% 橙 / 100% 红不拦截）、统一非设备多维费用流水（`provider/model/INPUT-OUTPUT`、`price_match_level`；全站禁显 `¥0`） | 仅见所属/授权项目；独立 `PRICE_APPROVER` 依 `D-02` 显示隔离说明卡（`/budgets/projects` 返 `403`、零业务账单暴露）并直跳视图 4；撤 `BUDGET_READ` 仍保留模式名并全量脱敏金额 | `P14-ACT-01/02`；`AC-V2-01/04/16/17/18/21` |
| **视图 2** `/projects/{id}/settings/budget`（`FE-PRJ-BUDGET`） | 三模式单选切换、参考上限（仅 `COST_TRACKING_ONLY`；强控传非空拒 `422`）与预警线保存（共享 `mode_version` CAS）、仅当前项目审计历史表 | `PROJECT_OWNER` 可升禁降（`403 MODE_DOWNGRADE_FORBIDDEN`）；获授权 `SECURITY_ADMIN` 唯一可降级；独立 `PRICE_APPROVER` 显示 D-02 隔离卡；非编辑升模式 `403 PERMISSION_DENIED`；撤财务读权禁传禁清参考上限 | `P14-ACT-03/13/14/15`；`AC-V2-11/19/20/21/26` |
| **视图 3** `/tasks/{taskId}`（`FE08` / `FE08⑤`） | 模式感知多维预检、差异化启动 CTA（非强控「确认启动·零预留」 vs 强控「冻结预留并启动」）、`FE08⑤` 预算/单资源 `HIL-03` 分列门控、取消核清 700/820 异步状态机 | 三模式均强制查权限/未取消/归档/503 与物理台架隔离（他项 `LEASED_OTHER`）；独立 `PRICE_APPROVER` 依 D-02 隔离；撤派发权/取消步骤 1 即时与刷新均显真实阻断原因并去掉「允许进入步骤 2」 | `P14-ACT-04/05/10`；`AC-V2-02/09/13/17/18` |
| **视图 4** `/budgets#pricing`（`FE17-ADMIN`） | `DEC-P14-04` 多维单价工作台（平台全局作用域免 `X-Project-Id`，P01 模型目录下拉 `API-08b`、按 `provider/model_code/INPUT-OUTPUT` 筛选与发布、L2 `*` 厂级兜底、受版本与 503 护栏保护的参考价目 JSON 预览导入、L1/L2/L3 查价演练）+ 异常对账、`UNPRICED` 异步补计（`202 REPRICING`）与 Outbox 失败人工重投 | 严格落实 `D-02` 与同源过滤：仅独立 `PRICE_APPROVER` 可见可写单价台与触发 `API-11` 补计（异常表隐藏 `CP-901`/`ANM-01`，仅见 `UNPRICED` 与 `PRICE_OVERLAP_409`）；`SECURITY_ADMIN` 隐藏写单价台，仅见授权项目异常队列与执行 `API-12` 单次重投；非授权角色直达 `#pricing`/`#v4` 重定向回 `#v1` 弹 `403`；无权查他人回执统一 `404` 零泄漏 | `P14-ACT-06/17/18/19`；`AC-V2-05/06/14/23/24/25/26` |

## 2. 六种页面状态、4 项 P1 / 2 项 P2 与 6 项防呆核验结果（证据：`walkthrough_report_v27_r2.json`）

- **执行环境**：Playwright + 本地 Chrome（Headless），2026-12-29；**Console Errors = 0，Page Errors = 0，18/18 全部断言通过**。

| 走查项 | 对应评审项 / 验收 ID | 实测关键结果 | 结论 |
|---|---|---|---|
| **CSV 单一真源与 `P1-4` 头作用域** | `P1-4` / `P14-ACT-06/17` | `operations.csv`（19×20）与 `acceptance.csv`（26×21）0 缺列 0 重复；`P14-ACT-06/17` 明确标示平台全局作用域「不强制 `X-Project-Id`」 | **通过** |
| **`P1-1` PRD HTML 5 张 SVG `getBBox()` 断言** | `P1-1` / `AC-V2-22` | 全部 5 张 SVG 逐节点 `getBBox()` 实测：`vb=0, box=0, ov=0`（零越界、零溢框、零重叠），并输出 `svg_1.png`～`svg_5.png` 实拍图核验 | **通过** |
| **PRD HTML 交互、检索与 6 视口** | `AC-V2-22` / 升级版规范 | 5 张 SVG 点击放大 + `Esc` 精确回焦；26 条 AC（`AC-V2-01`～`26`）逐条检索 `zero_hits: []`；表格最小列宽 `88px >= 70px`；6 视口（`320`～`1440px`）`0px` 溢出 | **通过** |
| **`P1-2` `PRICE_APPROVER` D-02 隔离与视图 4 过滤** | `P1-2` / `CR-R1 阻塞-2` / `AC-V2-24` | 切换 `PRICE_APPROVER` 自动落视图 4；视图 1/2/3 零暴露任何项目金额/流水/任务（显 `403` 隔离卡）；视图 4 彻底隐藏 `CP-901`/`ANM-01`，仅见 `UNPRICED`/`PRICE_OVERLAP_409`；探针直查 `CP-901` 返 `404` 零泄漏 | **通过** |
| **`P1-3` 全 6 写入口统一护栏与 `API-11` 异步态** | `P1-3` / 防呆 #1/#5/#6 / `AC-V2-23/26` | `API-03/10/08/导入/11/12` 均经 `503` 硬阻断（`503` 下导入新增 `0` 条）+ `validateExpectedVersion()`（空/`-99`→`422`、旧版→`409`）；`API-11` 返 `202 REPRICING` 启轮询 → `UNKNOWN` 保持 `UNPRICED` 零 `¥0` 可重算重试 → 终态 `CONFIRMED` 自停 | **通过** |
| **`P2-1` 标签与窄列防换行 & `P2-2` `#pricing` 路由** | `P2-1` / `P2-2` | `.tag` `white-space: nowrap`，`版本` 列头高度 `36px`；`PRICE_APPROVER` 访问 `#pricing` 落视图 4，`VIEWER`/`PROJECT_OWNER` 访问 `#pricing`/`#v4` 重定向回 `#v1` 并弹 `403` | **通过** |
| **防呆 1/2/3/4/5/6 与三模式/`CR-R1` 全回归** | `AC-V2-09/10/11/13/21/25/26` | 取消核清 `202 RECONCILING` → `UNKNOWN` 保 `R=¥400` → 终态 `700`/`820`；切角色 0ms 清 Toast/弹窗/筛选；`HIL-03` 跨项 `LEASED_OTHER`；`SECURITY_ADMIN` 查 `CP-901` 回执并 `API-12` 重投；`503` 暂停轮询且手动刷新不推 `lastSyncedAt`；`403` 拆分与 `STRICT` 拒非空 `refLimit`（`422`）全通 | **通过** |
| **原型 6 视口 × 4 视图（双角色）零溢出** | `AC-V2-15` / `AC-V2-22` | `SECURITY_ADMIN` 与 `PRICE_APPROVER` 均在 `320/375/768/1024/1280/1440 px` 全 4 视图 `0 px` 水平溢出，0 console/page error | **通过** |
