# P01 模块基线记录 · P01-BL-1.0（细化子 PRD R16 送审版）

建立日期：2026-12-17。依据：龙海燕 2026-12-16 在 [AIEV-2](https://multica.ai/ai-eval/issues/AIEV-2) 评论「参照 `https://hahalong.github.io/ai-evaluation-uiux/p02-bl-1.1/`，作为样例，整理生成 P01 完整的细化子 PRD，过程中针对原 PRD 进行查漏补缺」。责任角色：Product Owner 编制 R16 与查漏补缺清单；Product Manager／PRD-UIUX-Reviewer 承担专业评审；Architect 承担技术口径复核；龙海燕终审批准。

本记录在已终审批准的 **P01 R15 正式需求基线**（`docs/p01-aiev2-r15/`）之上生成 BL-1.0，**不覆盖、不删改 R15 归档**。R16 按 Part A（内容资产）、Part B（能力、治理与公共设置）、Part C（跨模块消费契约）分层重组，并对 R15 完成 27 项查漏补缺。

## 1. 基线构成与校验值

| 基线项 | 文件 | SHA-256 | 处理 |
| --- | --- | --- | --- |
| P01 细化子 PRD R16（Markdown 源） | `docs/p01-bl-1.0/P01模块细化PRD_R16.md` | `1ec60ec9db5c3ef9176b69b53221a5e9097f9db493464cae4c8ea0993d317651` | 本次生成 |
| P01 细化子 PRD R16（离线审阅版 HTML） | `dist/p01-bl-1.0/prd-r16.html` | `bb8f52914df2ae75d058d19935a4285b4d4020c49defb9f2773b7f86ee1b95e6` | 由 Markdown 源渲染，P02 风格目录、表格与 11 张 SVG 图示，零外部依赖 |
| 查漏补缺清单 R15→R16（27 项） | `docs/p01-bl-1.0/P01查漏补缺清单_R15到R16.csv` | `c73ed0b00345bb2411ef82cc6227c5a7511242b2a825b24af01b30d127da7eee` | 本次生成 |
| 统一验收追溯矩阵 R16（99 条） | `docs/p01-bl-1.0/统一验收追溯矩阵_R16.csv` | `04f8c80131d38a5539d0487637383cc09b45c0a9d08c85b774cce0c08793c737` | 由脚本从 R15 原文抽取 |
| 接口与事件映射表 R16（20 `opXXX` ＋ 10 事件） | `docs/p01-bl-1.0/接口与事件映射表_R16.csv` | `d0b0ca9a2b6ffc1bdedd8a90161283f71870401c3daf6ed22236056a92fd661f` | 由权威接口目录与事件 Schema 抽取 |
| 基线入口页 | `dist/p01-bl-1.0/index.html` | `dce13caa7d5ebb25ac53a35c52bb00217246f0231b6f2b42706add67f54f69fd` | 本次生成 |
| 矩阵生成脚本（可复核） | `scripts/build-p01-bl-1.0-matrix.py` | `db51550a8bb714e895c68abda471a78c48060cbccb5306b7dc0176b47853d977` | 本次生成 |
| HTML 渲染脚本（可复核） | `scripts/render-p01-bl-1.0-html.py` | `f4aa3763ccb819cf29f549ea8b9f554b161dfc9a4141a9d9bbc4fa0259d429f9` | 本次生成，含 SVG 图示与目录放大交互 |

整体 UI/UX：唯一交互基线仍为 `dist/aiev94-v1.4/`（`main` `d430f51`）。**本分支未改动 `dist/aiev94-v1.4/`、`dist/p02-bl-1.1/`、`docs/p01-aiev2-r15/` 任何文件**；`dist/design/documents.html` 仅新增 1 张 P01 基线入口卡片。

## 2. 核对依据（本版引用的权威基线）

| 依据 | 版本与位置 | 本版用途 |
| --- | --- | --- |
| 主 PRD V1.4-R1 ＋ 三份附册 | 飞书 `Jz3aw70WNiTvnukC7HocEUQXnee` rev 50；仓库 `docs/aiev94-v1.4/` | 上位需求、`F-xx`／`FR-Pxx`／`AC-xx` 追溯 |
| P01 R15 正式需求基线 | `docs/p01-aiev2-r15/P01-评测资产模块-细化PRD-R15.md` | 需求条款与 70 条局部验收来源（原样抽取，零改写） |
| 接口目录 | `docs/interface-directory/inventory.json` | P01 提供方 20 项 `opXXX`，据此废止 R15 §13.1 旧端点表述 |
| 事件 Schema | `docs/development-baseline/contracts/events.schema.json` | 10 项事件的必填载荷（`additionalProperties: false`） |
| 状态字典 | `docs/development-baseline/contracts/states.json` | `lifecycle`／`availability` 派生投影、导入与参考暂存、AI 建议状态线 |
| 前端架构 | `docs/development-baseline/frontend-architecture.md` | FE04／FE05／FE06／FE07／FE12 页面、路由与工作包口径 |

## 3. 基线范围

- Part A／B／C 分层的 P01 细化子 PRD R16（8 章、6 张 Mermaid 图、4 条状态线完整迁移矩阵、3 张时序图）。
- 27 项查漏补缺（P0 3 ／ P1 15 ／ P2 9），其中 24 项本版已补齐，3 项转入共同评审。
- 99 条统一验收追溯矩阵与 20 项新增验收（`AC-R16-01～20`）。
- R15 全部已批准需求条款与 19 类资产字段字典**无损承继**（R16 §4 开头明示承继声明）。

## 4. 不在基线内的内容

- 99 条产品用例未执行；未接真实后端、生产鉴权、PG/MQ/S3 与真实被测对象；200 题模型裁判校准、P13 撤权实测、OfficeAgent／RAG 真实链路联调均未执行。
- 本版图示以 Mermaid 源码提供，**未生成逐图 PNG 截图**（与 P02-BL-1.1 R4.1 的已知差异，待批准后补）。
- 未进行浏览器六档视口实测（R16 §7.1 的指标为规格要求，非本版实测结论）。
- 4 项待共同评审项（R16 §8.3）未决：跨对象拦截错误码登记、大附件内网直传通道归属、资产 payload 与基线写入方归属差异、AIEV-138 三项实现衔接差异最终口径。
- 本基线不构成开发授权、业务仓合入、生产发布或最终验收；`AIEV-23`／`AIEV-24` 既有开发授权不扩大。

## 5. 批准记录

2026-12-16 龙海燕在 AIEV-2 指示编制本版。入库方式：独立分支 ＋ Pull Request，**不直推、不自行合并 `main`**；合并前不称已发布，合并须龙海燕指明 PR 编号批准。

## 6. 后续更新规则

更新以本基线为起点生成 `P01-BL-1.x` 增量；实质变更须原评审角色增量复评并重跑矩阵生成脚本；不覆盖本版本文件；走独立分支与 Pull Request。

## 7. 版本历史

| 版本 | 日期 | 变更 | 状态 |
| --- | --- | --- | --- |
| R15 | 2026-12-16 | V1.4-R1 对齐正式版 | 龙海燕已终审批准为正式需求基线（归档只读） |
| P01-BL-1.0（R16） | 2026-12-17 | 参照 P02-BL-1.1 样例重组 ＋ 27 项查漏补缺 ＋ 99 条验收矩阵 | 送共同评审，PR 待合并 |

## 8. 本版自检记录（如实登记）

| 自检项 | 方法 | 结果 |
| --- | --- | --- |
| 验收矩阵编号唯一性 | `python3 scripts/build-p01-bl-1.0-matrix.py`（内置断言） | 通过，99 条零重复 |
| 局部验收抽取完整性 | 与 R15 §10 的 21 项功能逐项比对 | 70 条全部抽取（`F020` 7 条、`F092`／`F094`／`F098` 各 4 条、其余各 3 条） |
| 接口清单与权威目录一致 | 由 `inventory.json` 过滤 `product_providers` 含 `P01` 生成 | 20 项 `opXXX` 一致 |
| 事件载荷与 Schema 一致 | 由 `events.schema.json` 的 `payload.required` 生成 | 10 项事件一致 |
| HTML 审阅版渲染 | `python3 scripts/render-p01-bl-1.0-html.py` | 生成 103KB 单文件，19 张表格、24 处可折叠图示源码，零外部依赖 |
| 浏览器六档视口实测 | — | **未执行**（待批准后补） |
| 逐图 PNG 截图 | — | **未执行**（待批准后补） |

## 9. 回滚

删除 `docs/p01-bl-1.0/`、`dist/p01-bl-1.0/`、两个 `scripts/*-p01-bl-1.0-*.py` 与 `dist/design/documents.html` 中新增的 1 张卡片即可回到 R15 归档状态；R15 与 P02 基线文件及校验值未改动，回滚成本为零。
