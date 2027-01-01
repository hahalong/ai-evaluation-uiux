# AI 评测平台｜Wave 2 P0 体验原型增量交互规格与自查记录（V1.0 · AIEV-439 / AIEV-430 融合版）

- **关联议题**：`AIEV-439`（Wave 2 P0 体验原型增量：`UX-01/02/05/07`）、`AIEV-430`（融合归口项：场景卡建集、换版一键回归、Delta 对比卡与 4 Tab 一屏排障）、`AIEV-440`（Wave 1 `V1.1.1` 契约与 `Q-1`～`Q-5` 对齐）、`AIEV-432`（`V1.4-R1` 融合主框基线）、`AIEV-464`（右侧可调宽停靠 `#ai-sidebar`）
- **融合主 UI/UX 入口**：`dist/aiev94-v1.4/index.html` 与 `dist/index.html`（新增独立增量模块 `dist/aiev94-v1.4/wave2-ux.css` 与 `dist/aiev94-v1.4/wave2-ux.js`）
- **主 PRD 增量差异草案**：`docs/wave2-p0-ux/主PRD-V1.4-R1-AIEV-439-Wave2-P0增量差异草案.md`（飞书主 PRD 保持只读）
- **核心设计约束合规声明**：
  1. **严守入口减法与防选择瘫痪原则**：保持 `#/assets/objects` 外层仅 1 主按钮且每行仅 2 个直显按钮、`#/assets/data/datasets` 仅 1 主 1 次线框、`#/eval/tasks` 仅 1 探索 + 1 正式按钮；所有新建弹窗底部严格遵循「单屏唯一主行动按钮（1 Primary CTA）+ 强默认推荐 + 低频/专家选项折叠收口」；所有演练/故障模拟开关均收纳进底部折叠 `<details>`，绝不污染业务主屏；
  2. **100% 对齐 `AIEV-440 V1.1.1` 契约**：`builtin-external-http-runner` 映射 `driver_name="generic_http"`（`external-http-executor/v2` · `async_job`）；结果页与四卡排障严格消费 `drift_check`（`{status, before, after, diff_fields}`）、`execution_validity`、`invalidation_reason` 与 4 个可空扩展槽（`rendered_artifact` / `trace_timeline` / `raw_logs` / `state_snapshots`）；
  3. **零 `#hex` 硬编码与严格脱敏**：`wave2-ux.js` 与 `wave2-ux.css` 组件规则 100% 使用 CSS 语义变量；公开副本零机构名称、零个人姓名、零真实内网 IP。

---

## 一、端到端追溯矩阵（需求 → 主 PRD 差异 → 原型控件 → AIEV-440 契约 → QA TDD 验收）

| 能力项 | 对应需求 / 卡点 | 主 PRD 差异 | 原型落位与核心 `data-testid` | `AIEV-440 V1.1.1` 契约对齐 | QA 自动化 TDD |
|---|---|---|---|---|---|
| **`UX-01` + `UX-03`** 同对象继承配置建新版 & 探索/正式分流 & 3 步一键回归 | `AIEV-439` `UX-01`、`AIEV-430` `UX-03`、`Q-1` | `DIFF-439-01` | `#/assets/objects` 行内「更多 ▾ → 换包建新版（继承配置）」（`btn-new-version-inherit`）与 `#/assets/objects/connect` 正式区入口 → 居中弹窗 `ux01-new-version-modal`：默认勾选 `ux01-inherit-toggle`、高级区改通道自动失活并弹 `ux01-reverify-alert`、探索水印 `ux01-explore-watermark` + 一键转正式草稿 `ux01-promote-formal-draft`、正式双签阻断 `ux01-dual-sign-blocker`、`Q-1` 共享只读防错觉条 `q1-shared-readonly-banner`、唯一主按钮 `ux01-submit-and-regress`（≤ 3 次核心点击直达回归结果） | `driver_name="generic_http"`、`schema_version="external-http-executor/v2"`、`concurrency_mode="SHARED_SESSION"`、`package_deploy_supported=false` | `TDD-UX-01` |
| **`UX-02`** 选包/制品 URI 自动算 64 位 `package_sha256` | `AIEV-439` `UX-02`、`Q-2` | `DIFF-439-02` | `ux02-proof-box`：本地 `.jar` 分片流式 SHA-256（`ux02-file-input`、`ux02-hash-progress`、`ux02-hash-cancel`、0 字节上传包体）与不可变制品库 URI 自动取摘要（`ux02-uri-input`、`ux02-btn-resolve-uri`），回填只读徽章 `ux02-sha256-badge`；空文件与非安全上下文 `crypto.subtle` 不可用降级展示 `ux02-fallback-notice` 与一键复制 `shasum -a 256` 命令 | 64 位小写 hex `package_sha256` 不可变构件证明 | `TDD-UX-02` |
| **`UX-05` + `UX-06`** `ENV_DRIFT` 漂移直观反馈、三态隔离、排队可视、Delta 对比卡与 4 Tab 一屏排障 | `AIEV-439` `UX-05`、`AIEV-430` `UX-06`、`Q-1`、`Q-4` | `DIFF-439-03` | `#/eval/explore-runs/FLOW-W2-RIPPLE-01`：首屏琥珀色 `ux05-drift-banner` 与前后 JAR 元数据对照表 `ux05-drift-diff-table`（`selectedJar`/`runningJar`/`jarSize`/`jarModifiedAt`/`pid`）、锁定原冻结快照一键复跑 `ux05-btn-rerun-locked`（回执 `ux05-rerun-snapshot-receipt`）；`EXCLUSIVE` 排队态势卡 `ux05-exclusive-queue-card`；`ux06-delta-card`（新退化/P0 红线/新修复 + 换版一键复跑 `ux06-btn-swap-version-rerun`）；三态视觉与筛选隔离 `ux05-state-filters`（`PASS` 绿 / `FAIL` 红 / `INVALID` 琥珀不入分母 / `UNKNOWN` 灰蓝不入分母）；行内展开 4 Tab 一屏排障 `ux06-four-tab-panel` | `drift_check`、`execution_validity`、`invalidation_reason`、`rendered_artifact`、`trace_timeline`、`raw_logs`、`state_snapshots`、`M24` 真值表优先级 1～5 | `TDD-UX-05` |
| **`UX-07` + AI 回填** 2 张场景卡、多轮事件/独立终态结构化表单、`execution_binding` 与右侧 AI 读 PRD 回填 | `AIEV-439` `UX-07`、`AIEV-430` 场景卡与 AI 回填、`Q-3` | `DIFF-439-04` | `#/assets/data/datasets` 快捷建集居中弹窗 `ux07-quick-dataset-modal`：顶部 2 张场景卡 `ux07-card-qa`（默认推荐、首屏 ≤ 1 必填、`execution_binding` 折叠）vs `ux07-card-multiturn`（前置车况 `ux07-preconditions` + 多轮触发 `ux07-turns-list` + 独立终态 `ux07-expected-state` + 红线 `ux07-redlines` + `execution_binding` 冻结 YAML 模板变量保存前预检 `ux07-precheck-errors` & 脱敏渲染预览 `ux07-render-preview` / 单条 YAML 附件）；P01 用例集成员弹窗同步内嵌折叠槽 `ux07-member-exec-binding`；右侧 `#ai-sidebar` 新增 `ai-backfill-panel` 支持读需求/PRD 一键回填左侧居中弹窗（0px 遮挡） | `PayloadCompiler`（`yaml_template` + `vars.uid` 隔离 + `yaml_sha256`）、`redis_readonly` / `http_jsonpath_readonly` | `TDD-UX-07` |
| **多视口、键盘与容错** | `Q-5`、`REG-09`、`AIEV-402/403/432/464` 零退化 | 全部条款 | 覆盖 `1440×900`、`1280×800`、`390×844`、`320×568` 四视口 `0px` 横向溢出、纯键盘 `Tab`/`Enter`/`Esc` 无焦点陷阱、会话状态 `sessionStorage` 持久化、以及全部新弹窗/结果页的 `403`/`503` 人话错误态 | `AIEV-424` 只读协看脱敏与 `AIEV-464` 右侧可调宽 AI 侧栏共存 | `TDD-A11Y-320` |

---

## 二、自动化校验与自查证据

- **静态洁净度与契约回归**：`tests/aiev439-wave2-p0-sync.test.cjs`（脱敏洁净度、零 `#hex` 硬编码、双入口 `index.html` 同步、纯前端流式 SHA-256 NIST 标准向量验证、`AIEV-440 V1.1.1` 字段与主 PRD 差异条款齐备）。
- **Playwright 无头浏览器 5 组 TDD 断言**：`tests/aiev439-wave2-p0-browser.py`（实测 `TDD-UX-01`、`TDD-UX-02`、`TDD-UX-05`、`TDD-UX-07`、`TDD-A11Y-320` 与右侧 `#ai-sidebar` 读 PRD 回填左侧弹窗零遮挡，0 console error、0 page error）。
- **既有基线零退化**：全量执行 `node --test tests/*.test.cjs`、`tests/aiev432-explore-self-service-browser.py` 与 `tests/aiev464-copilot-browser.py`。
