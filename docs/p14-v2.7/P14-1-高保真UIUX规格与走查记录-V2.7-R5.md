# P14-1 预算与成本管理｜配套高保真 UI/UX 交互规格与真实 Chrome 走查记录（V2.7-R5）

- **关联细化 PRD**：`docs/p14-v2.7/P14-1-预算与成本管理-细化PRD-V2.7-R5.md` / `dist/p14-v2.7/prd-v2.7-r5.html`
- **高保真可交互产品原型**：`dist/p14-v2.7/index.html`（离线即开，基于已合入 `main` `9fee758` 的 `V2.7-R3` 演进，内置 3 个合成项目、4.30 统一 6 类角色对应的 8 个身份样例、真实多账户与多 run 状态机、四类只追加分录、RFC-4180 CSV/JSON 批量导入、双角色补计入口与底部折叠 `<details>` 演练台，顶栏双向直链 `./prd-v2.7-r5.html` 并支持 `#v1`～`#v4` / `#pricing` 路由同步）。
- **相对 `V2.7-R4` 修订闭环（逐条清零 `AIEV-353` R3 全部 8 P0 + 5 P1 + 1 P2）**：
  - **P0-01**：新增统一逐动作运行鉴权 `canOperateRun()`，前端禁用且提交端 `403` 拦截 `VIEWER`、`TECHNICAL`、纯 `SECURITY_ADMIN` 及撤派发权者执行完成结算、取消结算与缓存排除（零改账、零写入 `exclusions`），同时保留 `PROJECT_OWNER` 及 `EVALUATOR` 本人运行的正常结算。
  - **P0-02**：`TECHNICAL` 默认 `canReadFin=false`（总览与流水默认只读状态、金额全脱敏）；`simAdvanceReprice()` 与 `simAdvanceReplayDone()` 严格按 `canViewJobRow()` 过滤当前主体，杜绝演练台向 `PRICE_APPROVER_B` 弹出含主体 A 作业号的通知；PRD §2.2 明确 `EVALUATOR` 视图 1（依独立 `BUDGET_READ`）与视图 3 `FE08`（始终隐余额防反推）的差异以及 4 前台视角 ↔ 6 角色 ↔ 8 身份样例映射。
  - **P0-04**：`renderV3()`、`runFe08Preflight()` 与 `launchSelectedTask()` 统一重检任务取消态（取消后刷新预检仍禁用启动并返 `409 TASK_CANCELLED`，`R` 零增加）；`simAdvanceReprice()` 与 `simAdvanceReplayDone()` 在 `503` 下严格阻断推进并保留最后可验证状态（零改 `C`、绝不报 `CONFIRMED`/`DONE`）。
  - **P0-06**：`validatePriceCandidate()` 先验类型与完整日期/UTC 时间格式（拒 JSON `null` 免费说明、拒 `"2026-12-01oops"`、拒超 6 位小数折扣 `0.0000004`）；`roundHalfEvenCents()` 改为任意精度十进制 `BigInt` 运算（杜绝乘法前 6 位截断，直接复算 `1M×100万×0.0000004` 精确得 `¥0.40`）；全链路统一 `DECIMAL(14,2)` 上界 `999,999,999,999.99`（开户、参考上限、预检、计量、结算与补计整组累计超一分即拒 `409 AMOUNT_RANGE` 且零写入）。
  - **P0-09**：`settleSelectedRun()` 与演练共用「先落不可变事实、再分项查价」路径并统一遵循 `missingNonDevicePrice` 开关；在 `2026-11-30` 无有效价完成仅统计运行留存 2 条 `UNPRICED` 事实（零凭证、零 `EV13`，禁提示「确认 `¥0.00`」）。
  - **P0-10**：新增 `recordCrossingIfNeeded()`、`accountVersion`、`state.crossings[]` 与 `state.evt03aEvents[]`——强控有效正式户真实 `CONFIRM` 使 `A` 由 `>0` 跨至 `<=0`（如 `200 → -120`）时同步置 `stopped=true`、递增 `accountVersion`、记录 `crossing`（前后值/版本/用量）并发单次 `EVT-03a`；冻结恰满、非强控与回正均不误触发或擅自解除。
  - **P0-11 & P1-04**：启动时绝不把估算写入 `usageFacts`（`EXP` 连启两次仅于完结第 2 笔后记录 `32.5 万入 / 12 万出`，彻底消除估算混入）；`settleSelectedRun()` 始终按 `run.modeAtStart` 与 `run.accountId` 核算（旧不管控运行在项目升级仅统计后仍零计费、金额留空、零凭证、零 `EV13`）；参考上限 80%/100% 比较改为精确 `BigInt` 原始值比较（`6200/7790 = 79.59%` 不再提前触发 `80%` 预警，`6200/7750 = 80.00%` 恰线触发）。
  - **P0-12**：`openReplayModal()` 与 `confirmReplay()` 强验 `replay_reason` 去空白 `>= 5` 字（空/纯空白/短因拒 `422 REPLAY_REASON_REQUIRED`，版本不变），并在 `REPLAY_QUEUED` 在途期间锁定拒 `409 REPLAY_IN_PROGRESS`（不递增版本，仅租约过期后允许合法接管）。
  - **P1-02**：PRD §4.5 / §5.3 完整对齐已 `done` 的 `AIEV-350 TD-V2.0`（`0028` 基线 + `0029 / TD-V2.1` 增量，物理复用 `dispatch.usage_entry`，正交 `pricing_type` 与 `price_match_level`，`E4` 降级后历史正式户只读且新仅统计固定入 `TRACKING_ACCOUNT`，`PRICE_APPROVER` 脱敏模型补计零 `project_id` 暴露 + `SECURITY_ADMIN` 视图 4 补计按钮 + 动态实版本 + 原时点无价 `422` 零建单，`API-12` 三路由与 `ACT-08/09` 对齐）。
  - **P1-03**：`simProvisionalDownwardRevision()` 同步核销 `RUN-201-01` 与账户预留 `R`（`600→570`）并追加 `PROVISION/PROVISION_REVERSAL/CONFIRM` 分录且重放幂等；启动与结算完整追加 `RESERVE/CONFIRM/RELEASE` 分录；新增 `R=120` 四类释放与超预占核验夹具；独立 `700`（取消）与 `820`（正常）终态互不覆写；自然键异值拒 `409 USAGE_CONFLICT`。
  - **P1-06 & P2-05**：补计推进统一收口为三可达态 `CONFIRMED / PARTIAL_UNRESOLVED / FAILED_AMOUNT_RANGE`（移除不可达的 `PARTIAL_FAILED` 口径，任一超限均按整批原子阻断 `FAILED_AMOUNT_RANGE` 零写入），部分缺价绝不误报 `CONFIRMED` 并保留「重试未解决项」入口；同时补齐 `confirmOpenAccount` / `confirmModeSwitch` / `applyCatalogImport` / `confirmTemplatePublish` / `confirmRepriceScope` / `confirmReplay` 提交重绘后调用 `restoreFocusAfterRender()` 稳定 ID 回焦原触发按钮（绝不落回 `BODY`）。
  - **P1-10（R4 闭环）**：收紧跨项目全局补计与作用域隔离——全局/按模型脱敏补计（`global`/`model`）在打开与提交两端均强校验仅 `PRICE_APPROVER` 可调用，安全管理员直调一律拒 `403` 且零建作业零加锁；全局作业设置 `projectId: null, isGlobalJob: true`，对仅管部分项目的局部 `SECURITY_ADMIN` 经 `getScopedJobView()` 严格按授权项目过滤列表小计与回执项（零泄漏未授权项目号、用量号、金额与凭证），并经 `canOperateJob()` 隐藏且在 `retryRepriceJob()` 拒 `403` 禁止整单重试混合全局作业。
  - **P2-03（R4 闭环）**：移除视图 4 生产单价工作台内嵌的 3 个「测 L1/L2/L3」业务账本写入按钮并统一收口至底部折叠 `<details id="qaPanel">` 演练台（标注 `[模拟网关事件]`），确保零业务项目权限的 `PRICE_APPROVER` 生产主工作台无任何跨项目业务写账入口。
  - **P2-04（R4 闭环）**：升级视图 3 `R=120` 四类释放与超预占夹具为真实只追加分录流水（同步写入 `state.releaseDrill.entries` 与 `state.ledgerEntries`，展示 `#v3ReleaseLedgerTbl`），补齐 `hold=20` 二阶段清余 `release_seq=2`（`#simReleaseHold20Clear`）与 `intent_key` 幂等重放零新增分录核验。
  - **P1-09 & P2-02**：CSV 扩至 102 对 100% 双向对称（补挂 `AC-V2-10 ↔ P14-ACT-18` 与 `AC-V2-22 ↔ 全部 10 项写/门控/迁移动作`）；`openAppModal()` 记录稳定 `modalTriggerId`，确保被拒绝模式弹窗重绘后按 `Esc` 仍精确回焦 `#btnSubmitMode` 不落 `BODY`；同步修正 320/375 宽表滚容器访问、按主体草稿隔离与渲染零转义污染表述。

## 真实 Headless Chrome 自动化复验结果（证据：`walkthrough_report_v27_r5.json`）

- **执行环境**：Playwright + Headless Chrome，2026-12-30；**Console Errors = 0，Page Errors = 0**。
- **PRD HTML（`prd-v2.7-r5.html`）**：6 视口（`320×640`～`1440×900`）主区 `0px` 水平溢出、全表最小列宽 `>= 76px`、无残缺表头或字面管道分隔行、5 张矢量 SVG `getBBox()` 零越界且全部 5 图点击/Enter 放大与 `Esc` 回焦通过、46 条术语表与 20 操作 / 28 验收逐条检索全命中。
- **高保真原型（`index.html`）**：30 组角色×视图×视口主区 `0px` 水平溢出、宽表控件在 `.table-scroll` 容器内横滚实点可达；全部 R3 **8 P0 + 5 P1 + 1 P2** 及 R4 **1 P1 + 3 P2** 复现反例自动化脚本 100% 通过。

## 三层证据边界声明（诚实区分界面模拟、静态核对与待联调）

- **界面模拟已验（离线合成原型 + Headless Chrome）**：UI 排版、6 视口主区与宽表滚容器可达性、5 张 SVG `getBBox()`、六弹窗双向焦点陷阱及拒绝/允许两路 `Esc` 稳定 ID 回焦、全部 14 项 R3 缺陷的合成状态机行为、以及浏览器剪贴板接口调用与失败手选降级。
- **静态核对已通过**：PRD 规则与 `AIEV-350 TD-V2.0` 增量对照、20↔28 CSV 102 对双向对称（零差集）、零人名/机构名/渲染转义污染、仓库全量 Node 回归测试。
- **待联调 / 未验证（留待 `TD-V2.1 / 0029` 后端开发与独立 QA 实测）**：真实 PostgreSQL 并发锁序与 CAS 竞态、`0028 → 0029` `INIT-01～08` 实库迁移与 `FORCE RLS` 正反、数据库触发器与 `P15-AC-PURGE-LOCK` 权限撤销、真实签名校验、Outbox 跨服务 6 次退避投递、P02/P08/P14-2/P15 跨模块联调、系统剪贴板与浏览器刷新后端持久化。
