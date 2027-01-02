# AI 评测平台｜Wave 2 P0 体验原型增量交互规格与自查记录（V1.3 · AIEV-439 / AIEV-430 融合版 · R4）

- **关联议题**：`AIEV-439`（Wave 2 P0 体验原型增量：`UX-01/02/05/07`）、`AIEV-430`（融合归口项：场景卡建集、换版一键回归、Delta 对比卡与 4 Tab 一屏排障）、`AIEV-440`（Wave 1 `V1.1.1` 契约与 `Q-1`～`Q-5` 对齐）、`AIEV-432`（`V1.4-R1` 融合主框基线）、`AIEV-464`（右侧可调宽停靠 `#ai-sidebar`）
- **融合主 UI/UX 入口**：`dist/aiev94-v1.4/index.html` 与 `dist/index.html`（增量模块 `dist/aiev94-v1.4/wave2-ux.css`、`dist/aiev94-v1.4/wave2-ux.js`）
- **主 PRD 增量差异草案**：`docs/wave2-p0-ux/主PRD-V1.4-R1-AIEV-439-Wave2-P0增量差异草案.md`（飞书主 PRD 保持只读）
- **整体 UI 影响范围**：对象台账（`#/assets/objects`）、对象快速接入与通道重验（`#/assets/objects/connect`）、快捷建集居中弹窗（`#/assets/data/datasets`）、P01 用例集成员编辑弹窗（`#/assets/cases`）、评测任务台账执行卡与结果页（`#/eval/tasks`、`#/eval/explore-runs/:flowId`）及右侧停靠式 AI 助手栏（`#ai-sidebar`）。

---

## 一、端到端追溯矩阵（需求 → 主 PRD 差异 → 原型控件 → AIEV-440 契约 → QA TDD 验收）

| 能力项 | 对应需求 / 卡点 | 主 PRD 差异 | 原型落位与核心 `data-testid` | `AIEV-440 V1.1.1` 契约对齐 | QA 自动化 TDD |
|---|---|---|---|---|---|
| **`UX-01` + `UX-03`** 同对象继承配置建新版、严格同对象归属 & 3 步一键回归 | `AIEV-439` `UX-01`、`AIEV-430` `UX-03`、`Q-1` | `DIFF-439-01` | `#/assets/objects` 页头唯一主按钮 `+ 接入被测对象`，每行统一单入口 `换包建新版`（`btn-new-version-inherit`）+ `创建任务`（均为次按钮，更多内无重复建新版）→ 实点 3 次（行内建新版 → 选包算哈希 → `ux01-submit-and-regress`）直达同对象回归；未验版本禁继承并显 `ux01-unverified-source-alert`；改通道后直入 `#/assets/objects/connect`（`ux01-pending-reverify-banner`）；无历史任务显 `ux01-no-prior-task-notice` 并引导首次配置 | `driver_name="generic_http"`、`schema_version="external-http-executor/v2"`、`concurrency_mode="SHARED_SESSION"`、`package_deploy_supported=false` | `TDD-UX-01` |
| **`UX-02`** 选包/制品 URI 自动算 64 位 `package_sha256` | `AIEV-439` `UX-02`、`Q-2` | `DIFF-439-02` | `ux02-proof-box`：本地 `.jar` 分片流式 SHA-256（`ux02-file-input`、`ux02-hash-progress`、`ux02-hash-cancel`、0 字节上传包体）；不可变 URI 仅接受已知制品库条目或 `@sha256:<64位>` 引用，拒收 `latest` 与未知地址文本哈希；编辑、失败、切源立即清空旧证明并禁提交；空文件与 `crypto.subtle` 不可用降级展示 `ux02-fallback-notice` + `shasum -a 256` | 64 位小写 hex `package_sha256` 不可变构件证明 | `TDD-UX-02` |
| **`UX-05` + `UX-06`** 双处 `ENV_DRIFT` 反馈、三态隔离、320 首屏可见、排队可视、Delta 与 4 Tab 排障 | `AIEV-439` `UX-05`、`AIEV-430` `UX-06`、`Q-1`、`Q-4` | `DIFF-439-03` | 任务台账执行行（`ux05-task-card-drift`）与结果页首屏（`ux05-drift-banner`）双处展示琥珀色 `INVALID · ENV_DRIFT`；结果页标题下优先展示关键 JAR 变更（`ux05-drift-key-change`）与锁定快照一键复跑（`ux05-btn-rerun-locked`），`320×568` 首屏无需滚动可见，5 项对照表（`ux05-drift-diff-details`）按需展开；`403`/`503` 硬拦截复跑与换版写操作；`EXCLUSIVE` 排队态势卡（`ux05-exclusive-queue-card`）；同对象 Delta 对比卡（`ux06-delta-card`）与 4 Tab 一屏排障（`ux06-four-tab-panel`） | `drift_check`、`execution_validity`、`invalidation_reason`、`rendered_artifact`、`trace_timeline`、`raw_logs`、`state_snapshots`、`M24` 真值表优先级 1～5 | `TDD-UX-05` |
| **`UX-07` + AI 回填** 2 张场景卡、多轮事件/终态与 TTL 校验、`execution_binding` 读写及 AI 回填 | `AIEV-439` `UX-07`、`AIEV-430`、`Q-3` | `DIFF-439-04` | `#/assets/data/datasets` 居中弹窗 `ux07-quick-dataset-modal`：顶部 2 张场景卡 `ux07-card-qa`（默认折叠 `execution_binding`、≤ 1 必填）vs `ux07-card-multiturn`（前置车况 + 多轮触发 + 独立终态 + TTL 整数与上下界校验 + 红线 + 冻结 YAML 模板变量预检 / 附件）；P01 成员编辑弹窗 `ux07-member-exec-binding` 完整读写模板与附件并持久留存；右侧 `#ai-sidebar` 读 PRD 直接回填左侧居中弹窗（0px 遮挡） | `PayloadCompiler`（`yaml_template` + `vars.uid` 隔离 + `yaml_sha256`）、`redis_readonly` / `http_jsonpath_readonly` | `TDD-UX-07` |
| **同页会话恢复、多视口、键盘与离线多文件原型边界** | `Q-5`、`REG-09`、`AIEV-402/403/432/464` | 全部条款 | 同标签页 `sessionStorage` 按稳定 `caseSetId::member.code` 恢复对象版本、数据集、运行、快照与成员绑定及本地附件元数据（刷新后明示「刷新后需重新选择本地文件」），仅显式重置清理；`1440/1280/390/320` 0px 横向溢出、纯键盘 `Tab`/`Esc` 与静态原型既有离线核验路径零退化（`AIEV-403` 原型覆盖边界见第四节） | `AIEV-424` 只读协看脱敏与 `AIEV-464` 右侧可调宽 AI 侧栏共存 | `TDD-A11Y-320` |

---

## 二、R1 独立走查问题闭环台账（`439-01`～`439-08` 全量清零）

| 问题编号 | 级别 | R2 闭环改动摘要 | 对应自动化回归断言 |
| :---: | :---: | :--- | :--- |
| **`439-01`** | **P0** | 消除换版回归硬编码克隆携宠运行的问题：按目标 `objectId` 匹配同对象上次任务并生成绑定新包 SHA-256 的 `objectVersionSnapshotId`、对象专属样本与 Delta 对比；无同对象历史任务时显式披露并引导首次配置，绝不跨对象借用快照 | `aiev439-wave2-p0-browser.py` R2-01（两对象同版本号不同包 + 无历史对象） |
| **`439-02`** | **P1** | 建新版严格核对目标对象当前版本真实 `verified` 资格与通道，未验版禁止勾选继承并提示 `409 UNVERIFIED_SOURCE_VERSION`；改通道点击「保存并前往 `op014/op160` 重验」直入该版本快速接入重验台，通过后方可恢复 `VALID` 继承 | `aiev439-wave2-p0-browser.py` R2-02 |
| **`439-03`** | **P1** | 切换证明源、编辑 URI 或解析失败时立即清空 `packageSha256` 并禁用提交；`resolveUri()` 严拒 `latest` 与未知地址文本哈希冒充，仅接受已知制品库注册项或显式 `@sha256:<64位小写hex>` 不可变引用 | `aiev439-wave2-p0-browser.py` R2-03 |
| **`439-04`** | **P1** | 多轮用例保存前严格校验 TTL 为非负整数且 `0 ≤ 下限 ≤ 上限 ≤ 86400`，倒置或负数即时报错阻断保存；P01 成员编辑弹窗 `execution_binding` 补齐模板与定制 YAML 附件读写保存，重开及刷新后一致 | `aiev439-wave2-p0-browser.py` R2-04 |
| **`439-05`** | **P1** | 新增同标签页 `sessionStorage` 增量持久化（覆盖对象版本、数据集、回归运行、快照关联与成员绑定），F5 刷新与深链重开完整恢复，仅显式重置清理；同步修正双入口页头文案为「同页会话保持（可重置）」 | `aiev439-wave2-p0-browser.py` R2-05 |
| **`439-06`** | **P1** | 结果页模拟 `403`/`503` 时禁用并硬拦截复跑与换版写动作，不新增回执且不报成功；清除错误后单次复跑严格新增一条锁定快照请求 | `aiev439-wave2-p0-browser.py` R2-06 |
| **`439-07`** | **P1** | 调整结果页信息层级与窄屏头部紧凑样式：`320×568` 全新会话首屏无需滚动即清晰可见 `INVALID · ENV_DRIFT`、关键 JAR 变更与一键复跑主按钮，完整 5 字段对照表与技术说明折叠按需展开 | `aiev439-wave2-p0-browser.py` R2-07 |
| **`439-08`** | **P1** | 对象台账页头保持唯一主按钮，行内统一为单入口「换包建新版」+「创建任务」（均为次按钮），移除「更多 ▾」内重复「新增版本」（例外完整建档表单内收于弹窗高级区）；从台账直点「换包建新版」→ 选包 →「保存并一键回归」实点 3 次闭环 | `aiev439-wave2-p0-browser.py` R2-08 |

---

## 三、R2 独立复验阻塞项闭环台账（`439-01 / 02 / 05 / 09 / 10` 全量清零）

| 问题编号 | 级别 | R3 闭环改动摘要 | 对应自动化回归断言 |
| :---: | :---: | :--- | :--- |
| **`439-02`** | **P0 / P1** | 待验目标精确绑定 `{objectId, objectName, version, driver, pattern, routeKey, routeRuleId, routeValid, packageSha256, expectedTemplateId, expectedEndpointUrl}` 并复用白名单逻辑路由映射表（`office-agent-sse-v1`/`rag-rest-v1.2`/`aily-proxy-v1`/`ripple-shared-ro-v2` → `WL-01`～`WL-04`）；空白或未知路由键行内报 `422 INVALID_ROUTE_KEY`、不预填默认探测地址且在 `matchesPendingReverifyTarget` 与资格核验双层拦截，严禁通过默认试问授予 `VALID` 或继承；`runProbe` 引入单调 `probeSeq` 拦截晚到响应并在完成时双重核验当前表单与探测快照完全匹配 | `aiev439-wave2-p0-browser.py` R3/R4 `439-02`（改 `vOTHER`、改名、空白路由、未知路由 `missing-audit-route`、已知路由错配地址 5 反例均不授 `VALID`；已知有效路由 `rag-rest-v1.2` 精确匹配后恢复 `VALID` 与继承） |
| **`439-09`** | **P0** | 统一复用角色权限判断 `canAuthorObjectVersion` / `canLaunchRegression`：一评 `reviewer`、二评 `reviewer2` 在对象台账禁用「换包建新版」按钮并由弹窗/写入双层拦截，在结果页按只读视角隐藏并硬拦截「锁定快照复跑」与「换新版本一键复跑」写操作 | `aiev439-wave2-p0-browser.py` R3 `439-09`（`reviewer`、`reviewer2` 双角色台账与结果页全拦截，切回 `eval_owner` 恢复） |
| **`439-01`** | **P1** | `applyRouteFromHash` 离开 `#/eval/explore-runs/:id` 时立即清空 `activeExploreRunId`，`startNewTask` 同步清理旧活动运行并透传新版本号 `preselectObjVer`；从 `FLOW-W2-RIPPLE-01` 经地址栏切入 `#/assets/objects` 再对无历史对象 `OBJ-FLOW-01` 点击「保存版本并去首次配置任务」，准确落至 `#/eval/tasks/new/step/1` 且绑定 `OBJ-FLOW-01` 与新版本 | `aiev439-wave2-p0-browser.py` R3 `439-01`（结果页→地址栏台账→首次配置向导第 1 步 + 后退复核） |
| **`439-05`** | **P1** | P01 用例集成员持久化键由随机 `member_id` 修正为稳定 `caseSetId::member.code`，同步留存 `executionBinding` 与 `attachments` 元数据（并在加载时自动保留 `tool_file` 要素）；同页刷新后模板/附件绑定与文件名完整恢复，本地文件诚实标注「刷新后需重新选择本地文件」，跨用例集严格隔离且显式重置彻底清零 | `aiev439-wave2-p0-browser.py` R3 `439-05`（`CS-OFFICE-GEN-01` `CASE-GEN-001` 模板+双文件刷新保留、跨集隔离、显式重置清零） |
| **`439-10`** | **P1** | 同对象重复版本号实施输入即检与写入前硬拦截（`409 VERSION_ALREADY_EXISTS` · `ux01-dup-version-alert`），禁用提交并提供一键改用建议号按钮（`ux01-use-suggested-ver`），提交仅采用不可变追加 `unshift` 绝不覆盖既有版本与 `packageSha256` 追溯记录 | `aiev439-wave2-p0-browser.py` R3 `439-10`（同对象重复 `v9.9.9` 阻断→改用 `v9.9.9-r2`→刷新核验新旧两版摘要均 intact） |

---

## 四、自动化校验与 `AIEV-403` 原型覆盖边界诚实披露

- **静态洁净度与契约回归**：`tests/aiev439-wave2-p0-sync.test.cjs`（纳入 `node --test tests/*.test.cjs` 全量通过）。
- **Playwright 无头浏览器全量 TDD 与 R3 复验**：`tests/aiev439-wave2-p0-browser.py`（完整覆盖 `TDD-UX-01/02/05/07`、`TDD-A11Y-320`、`439-01`～`439-10` 逐条正反例）。
- **既有基线零退化**：同步全量通过 `tests/aiev432-explore-self-service-browser.py` 与 `tests/aiev464-copilot-browser.py`。
- **`AIEV-403` 覆盖边界（静态原型诚实声明）**：
  - **本静态原型已覆盖并同版实测验证**：① P01 用例集成员编辑弹窗多文件本地上传、角色标注、单项删除及同页刷新保留文件名与重选提示；② P02 离线结果包台账（`#/eval/runs/ledger`）合成清单核验入库（实测台账新增 1 条且状态为「核验通过」）及无权角色（`reviewer`）禁用导入零写入。
  - **既有 `V1.4-R1` 静态原型基线限制（非 PR #39 新增退化，不纳入本次原型修订）**：P02 离线回传弹窗的 `manifestFile` 与 `outputFile` 为既有单文件选择器，原型不含真实后端离线冻结方案启动至 `RUNNING` 状态机、真实多文件对象存储回传与真实服务端鉴权链路，相关能力归属业务代码仓实施与联调验收。
