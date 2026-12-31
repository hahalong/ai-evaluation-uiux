# AI 评测平台｜「3 分钟自助开测」高保真 UI/UX 交互规格与自查记录（V1.2 · AIEV-432）

- **关联议题**：`AIEV-429`（V1.2 批准方案）、`AIEV-432`（原型增量同步 PR）、`AIEV-423 / AIEV-424`（飞书登录、全局项目作用域与只读协看）
- **主 UI/UX 融合原型入口（首选预览）**：`dist/aiev94-v1.4/index.html`（及根目录 `dist/index.html`），融合增量模块 `dist/aiev94-v1.4/explore-self-service.{css,js}`：
  - `资产与对象 → 被测对象`（`#/assets/objects/connect`）：保留原对象台账，新增「⚡ 快速接入被测对象（左配右测）」页内工作台；
  - `资产与对象 → 数据与参考 → 数据集与列映射`（`#/assets/data/datasets`）：保留原正式数据集列表与双签发布流，新增「+ 1 分钟快捷建集（`EXPLORE_READY`）」**居中模态框（`#modal-root`）**与「送审转正式」动作；
  - `评测中心 → 任务创建向导 第②步`（`#/eval/tasks/.../step/2`）：归位 **`PlanSources` 可视化资产搜索选择器（替代 36 位 UUID 手填）**，不再塞入 P01 评测资产页；
  - `评测中心 → 评测任务`（`#/eval/tasks` 与 `#/eval/explore-runs/FLOW-EXP-001`）：新增「⚡ 2 步极简发起探索」**居中模态框（`#modal-root`）**及页内探索结果直显视图（单条样本完整输入/回复与受控证据采用**主工作区行内展开 + 居中弹窗**，彻底取消与右侧 `340px` `✦ AI 助手`（`#ai-sidebar`）冲突的右侧滑出抽屉）；
  - `平台管理 → 运行保障与审计 → 安全出口策略（SECURITY_ADMIN）`（`#/admin/ops/egress`）：仅平台管理员可见/可配，非管理员隐藏入口并支持 0ms 切角清理回退。
- **独立聚焦参照页（已同步改为居中弹窗，零右侧抽屉）**：`dist/explore-self-service-v1.2/index.html`（`tokens.css` + 零 `#hex` `app.css` + `app.js`）
- **主 PRD 增量差异草案**：`docs/explore-self-service-v1.2/主PRD-V1.4-R1-AIEV-429-V1.2增量差异草案.md`（飞书主 PRD 保持只读）
- **质量门禁与右侧 AI 助手共存合规声明**：
  1. 严格维持 V1.8 左栏 `4+3` 一级导航、P01 5 大资产目录与既有 `dist/aiev94-v1.4/` 89 页骨架不变；
  2. 右侧 `340px` 专属分配给可停靠的 `✦ 评测 AI 助手`（`#ai-sidebar`），桌面端（`>=1121px`）开启 `#ai-sidebar` 时居中模态框自动在 `#ai-sidebar` 左侧居中（`right: 340px`），实测 `1440px` 与 `1280px` 下「1 分钟快捷建集」「2 步极简探索」「样本行内展开/居中证据弹窗」与 `#ai-sidebar` **0px 遮挡、0px 横向溢出、可并行操作**；
  3. 组件样式严守语义变量与零 `#hex` 硬编码约束；
  4. 公开副本严格脱敏：零机构名称、零个人姓名、零真实内网测试 IP（示例地址统一中性化为 `http://10.0.10.25:8080/v1/chat/stream`）。

---

## 一、端到端追溯矩阵（详细方案 V1.2 → 主 PRD 差异 → 整体 UI/UX 原型 → 验收标准）

| 需求环节 | AIEV-429 V1.2 条款 | 主 PRD 差异编号 | 原型路由与交互控件 | 对应 QA 验收项 |
|---|---|---|---|---|
| **P02 被测对象单页左配右测** | §3.2、§4 `AR-02`/`AR-03`/`AR-05`、`REV-429-03/05` | `DIFF-429-01`、`DIFF-429-02`、`DIFF-429-03` | `#/objects/connect`：4 类声明式模板、纯本地 `curl` 解析弹窗（含 `@file`/非法参数黄框告警，无 OpenAPI URL 拉取）、受限静态 JSONPath 校验、折叠 5 组 `VersionRef`、非对称密文框（仅句柄/时间/`sha256` 前 8 位，零末 4 位明文）、替换派生新版与吊销二次确认（`403 CREDENTIAL_REVOKED`）、右侧硬锁零重试试问台（`202` 清旧错）、左改右脏降级置灰 CTA、探索/正式两档切换（`409 FORMAL_ADMISSION_REQUIRED`） | `AC-CS-01b`、`AC-SEC-01`、`AC-SEC-02`、`AC-SEC-03`、`AC-GOV-01` |
| **P01 1 分钟快捷建集抽屉与可视化选源** | §3.3.C/D、`REV-429-01` | `DIFF-429-01` | `#/assets` + 全局上下文抽屉：3 Tab（粘贴多行问题 15s / 极简行内表格 30s / 拖入 GBK CSV 自动转码与 `protectedColumn` 一键移槽 45s）、一键落 `EXPLORE_READY`（区分 `PUBLISHED`、`has_ground_truth=false` 防呆）、可视化搜索资产选择器（替代 36 位 UUID）、`422 SCHEMA_INVALID` 字段级人话报错定位 | `AC-CS-01c`、`AC-GOV-01`、`AC-UX-01` |
| **P04 / P08 2 步探索与正文直显结果页** | §3.4.A/C/E、`REV-429-03/04/05` | `DIFF-429-01`、`DIFF-429-04` | `#/tasks` 双轨入口卡 + 存量结果直达 + 2 步极简探索抽屉（超限按固定序号升序确定性抽样与 `422 EXPLORE_SCOPE_LIMIT_EXCEEDED` 拦截）；`#/tasks/:taskId/explore-runs/:flowId`（永久非正式徽章、6 阶段进度条、`useControlledPolling` 含 `502/503` 同步暂停冻结刷新时间三态、问答脱敏正文直显、受控证据抽屉禁盲评/密封参考、`AIEV-424` 只读协看隐藏写按钮与凭据句柄/指纹、撤销即 `403`、无权统一 `404`） | `AC-CS-01c`、`AC-SEC-04`、`AC-GOV-01`、`AC-UX-01` |
| **P15 安全出口策略与一键补齐默认底座** | §3.2.2、§3.3.A、`AR-01`/`AR-04`、`REV-429-02` | `DIFF-429-01`、`DIFF-429-02` | `#/operations?tab=egress`（挂入左栏「平台管理 → 运行保障与审计」子 Tab）：严格锁定 `SECURITY_ADMIN` 专属渲染与操作，低权隐藏、越权深链拦截回退 `403`、`DevLogin` 0ms 切低权清理残影；白名单新增全量校验（拦截 `127.*`/`169.254.*`/高危端口/明文 `http` 根路径/空用途）与逻辑吊销（禁 `DELETE`）实时联动 `/objects/connect`；「一键补齐默认底座」幂等注入 **7 大类 / 9 项 `SYSTEM_BUILTIN` 内置资产稳定键**（对齐 `AIEV-433` §3.1） | `AC-CS-01a`、`AC-SEC-01`、`AC-UX-02` |

---

## 二、R1 复验缺陷闭环台账（`REV-432-01`～`06` 全量闭环）

| 问题单 | 级别 | 闭环改动摘要 | 对应回归断言 |
|---|---|---|---|
| **`REV-432-01`** | P1 | 全站跨路由同源角色守卫（`UNAUTHORIZED` 全业务路由统一 `404`；`READONLY_VIEWER` 阻断 `/objects/connect` 与 `/assets`、`/tasks` 仅展示有效「分享给我的」且零凭据句柄/指纹/写按钮）；单项目与未归属项目作用域强过滤数据集与运行台账；`UNASSIGNED` 刷新动态初始化凭据命名空间 | `aiev432-explore-self-service-browser.py` R2-01 |
| **`REV-432-02`** | P1 | 提炼统一就绪判定 `evaluateConnectReadiness()`：移交剥离凭据（`NONE`）与 0 底座空项目（`PRJ-EMPTY-01`）前置阻断试问；`#/tasks` 打开的 2 步探索抽屉强制核验底座、白名单、有效凭据与 `G3` 试问通过事实，未就绪原地阻断并提供直达修复按钮 | `aiev432-explore-self-service-browser.py` R2-02 |
| **`REV-432-03`** | P1 | P02 `#probe-receipt` 独立渲染 `SYNC_PAUSED` 非终态提示卡（消除空白红卡）；试问入队锁存 `inflightScopeHash`，恢复同步比对当前 `scope_hash` 若暂停期改配置必降级 `DIRTY`；结果页 `RUNNING` 暂停恢复重挂 `scheduleRunCompletion()` 平滑推进至 `COMPLETED`；急停先显 `202 CANCEL_REQUESTED` 中间态再落 `CANCELLED` | `aiev432-explore-self-service-browser.py` R2-03 |
| **`REV-432-04`** | P1 | 白名单弹窗补齐完整硬黑名单（`127.*`/`169.254.*`/`0.*`/`::1`/平台组件）、`1..65535` 与高危端口拦截、明文 `http` 禁 `/` 与空用途拦截；快捷建集表格实时联动 `syncQuickDsSaveBtn()` 禁 0 条空集且删行再加行可存；补齐对象名/版本号/透明句柄/Header 名必填守卫与 `curl -u/--user` Basic 凭据剥离 | `aiev432-explore-self-service-browser.py` R2-04 |
| **`REV-432-05`** | P1 | 消除 `#inp-endpoint-url` 的 `change -> renderMain()` 整页重绘，改为局部就地更新 `syncConnectControlsInPlace()`，修改地址后首次点击即触发试问；超限确定性抽样生成完整 `1..N` 条升序记录，进度条 `(50/50)`、KPI `50/50` 与样本总数 `50 条` 100% 一致（支持展开全部/收起） | `aiev432-explore-self-service-browser.py` R2-05 |
| **`REV-432-06`** | P2 | 统一标注「7 大类 / 9 项 `SYSTEM_BUILTIN` 内置资产稳定键（对齐 `AIEV-433` §3.1）」，消除粒度字面歧义 | `aiev432-explore-self-service-sync.test.cjs` |

---

## 二（续）、R3 入口减法与防选择瘫痪专项收口台账（`REV-432-07`～`11` 全量闭环）

| 问题单 | 级别 | 闭环改动摘要 | 对应回归断言 |
|---|---|---|---|
| **`REV-432-07`** | P1 | 删去 `#/eval/tasks` 上方独立 `#ss-explore-runs-card` 与第 3 按钮；`#btn-new-explore`（及工作台 `#ov-go-explore`）直绑 2 步极简探索居中弹窗（弹窗内保留低打扰「切换完整向导」退路），首屏严格仅留 **1 探索 + 1 正式** 按钮；探索运行记录并入下方同一张「评测任务台账」表并支持全量筛选与正文结果直达 | `aiev432-explore-self-service-browser.py` R4-07 |
| **`REV-432-08`** | P1 | `#/assets/objects` 外层台账页头收口为**唯一主按钮** `[+ 接入被测对象]`（`#btn-v14-open-quick-connect`，默认直进探索档）；原完整建档表单 `#btn-add-object` 降级收纳进正式档内部辅助入口；每行仅保留 2 个高频操作，低频 3 项折叠入 `更多 ▾`（`details.ss-row-more`） | `aiev432-explore-self-service-browser.py` R4-08 |
| **`REV-432-09`** | P1 | `#/assets/data/datasets` 移除紫色 `.ai-card` 横幅内重复按钮 `#btn-open-ds-import`；页头严格收口为 **1 主（`+ 快捷建集（探索即用）`）+ 1 次线框（`导入正式数据集`）**，彻底消除 3 彩色按钮堆叠 | `aiev432-explore-self-service-browser.py` R4-09 |
| **`REV-432-10`** | P1 | 任务向导第②步删除 `#editData`，将 `PlanSources` 搜索选源器就地融合为**单一数据集选择区**（内置「不使用数据集」选项并双向同步 `.sr-only` `#wiz-dataset` 兼容钩子）；探索结果页每行仅留 1 个 `[查看证据 ▾]`（`↗ 弹窗放大` 收进展开区），原型视角下拉 `#ss-run-persona` 移出业务 `PageHeader` 收纳进底部折叠走查面板 | `aiev432-explore-self-service-browser.py` R4-10 |
| **`REV-432-11`** | P2 | 移除超宽不换行徽章与顶卡并在 `explore-self-service.css` 补齐小屏按钮/徽章换行约束，实测 `320px/375px/768px` 全路由（含 `#/eval/tasks`）横向溢出 **0px** | `aiev432-explore-self-service-browser.py` R4-11 |

---

## 三、6 视口与自动化自查验证清单

- **静态与合规测试**：`tests/aiev432-explore-self-service-sync.test.cjs`（验证脱敏洁净度、左栏 `4+3`、顶层 `<PageHeader>`、零 `#hex` 硬编码、无 OpenAPI URL 拉取、全部关键契约状态与 `CHANGELOG.md` 同步）。
- **无头浏览器 6 视口与交互走查**：`tests/aiev432-explore-self-service-browser.py`（Headless Chrome + Playwright 覆盖 `320px / 375px / 768px / 1024px / 1280px / 1440px` 全 6 视口 `0px` 横向溢出、0 console error、0 page error，并实机演练纯本地 `curl` 解析与 `@file` 告警、非法 JSONPath 拦截、试问通过与左改右脏降级、凭据吊销 `403` 与替换派生新版、1 分钟快捷建集 GBK/参考列修复、2 步探索确定性抽样与 `422` 拦截、探索结果页 `502/503` 冻结刷新时间、`AIEV-424` 只读协看隐藏写按钮与凭据句柄/撤销 `403`/无权 `404`、`SECURITY_ADMIN` 专属子 Tab 与 0ms 切低权清理回退）。
