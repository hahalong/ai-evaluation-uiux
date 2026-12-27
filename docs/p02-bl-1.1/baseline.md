# P02 模块基线记录 · P02-BL-1.1（唯一分层基线）

建立日期：2026-12-16。依据：龙海燕在 AIEV-131 评审线程回复“可以，先按照这一版本推送github，作为P02 的细化PRD和交互的基线版本”，对象为 Product Owner 同日交付的详细 PRD 审阅版 R4.1（仅修订图示）。责任角色：Product Manager 执行入库与追溯维护；Product Owner 提供 R4.1／R6 原件；Architect 与 PRD-UIUX-Reviewer 提供技术与体验复验。

本记录在 [P02-BL-1.0](../p02-aiev40-r3/baseline.md) 之上生成 BL-1.1，不覆盖 1.0 快照。BL-1.1 取代 AIEV-40 R3 中与 V1.4 冲突的旧条款，按 Part A（L1 入口与评测控制，AIEV-5）、Part B（L3 执行适配，AIEV-4）、Part C（L4／L5 外部消费契约）分层。

## 1. 基线构成与校验值

“来源 SHA-256”为 Issue 附件原件；“中性措辞”表示公开仓库副本仅把机构名称改为中性表述（如“AI 评测平台”“intranet.example.local”），需求、接口、状态、验收与图示结构不变。

| 基线项 | 文件 | SHA-256 | 来源 SHA-256 | 处理 |
| --- | --- | --- | --- | --- |
| P02 模块详细 PRD 审阅版 R4.1（在线阅读） | `dist/p02-bl-1.1/prd-r4.1.html` | `cb9024e88f5e92525fa1ee54d60757a0c5465625f001aa139f567f97de05f74f` | `f6dae61f82d1f5ed5484272bbb26c0dca43441379e4c572298512bcf4f66c118` | 中性措辞＋AIEV-194＋AIEV-208 顺位 1–4 增补 |
| P02 模块详细 PRD R4.1（Markdown 源） | `docs/p02-bl-1.1/P02模块详细PRD_R4.1.md` | `bcb895569c53c4028dfd214337c06ec287e313b220d0dd46e6b7f12e52daaa09` | `58bbefd3ab3da3c1aaae723ce40d5c9746d1a7dab78d9b8cd1e5c89576e80737` | 中性措辞＋AIEV-194＋AIEV-208 顺位 1–4 增补 |
| P02 模块独立可交互 UI/UX 原型 R6 | `dist/p02-bl-1.1/prototype-r6.html` | `3a6c86a4ae99596b53b111b5f040f86c33405cb5cc9a7549e26fed09f0e7ec3a` | `f5d0cbcdb37b92ef91c69f63e85460d1f945a5dedab1467a86be31f12efe06b1` | 中性措辞 |
| 统一验收追溯矩阵 R4 | `docs/p02-bl-1.1/统一验收追溯矩阵_R4.csv` | `8174e0ad6efd74f4324e4f2fae3eeea487bfe39c40c209a5221512b4974821e3` | `8174e0ad6efd74f4324e4f2fae3eeea487bfe39c40c209a5221512b4974821e3` | 原样 |
| 任务挂载与接口操作映射表 R4 | `docs/p02-bl-1.1/任务挂载与接口操作映射表_R4.csv` | `fe68f59e4b1b96b0933726218bdf8e525d57a8a85de6984c6477411c31f2fd8c` | `fe68f59e4b1b96b0933726218bdf8e525d57a8a85de6984c6477411c31f2fd8c` | 原样 |
| R4 PM 增量复核记录 | `docs/p02-bl-1.1/reviews/R4_PM增量复核记录.md` | `d75e9514b3ab47c17e79329603c72353b2aa738869c65cdd6f6a460cbc4175f6` | `d75e9514b3ab47c17e79329603c72353b2aa738869c65cdd6f6a460cbc4175f6` | 原样 |
| R6 Architect V5 复核结论 | `docs/p02-bl-1.1/reviews/R6_Architect_V5复核.md` | `a547d5caeb46fbdba86f4511ac1be5a4901ac17f44eb2325bf60e2d786f10a1b` | `a547d5caeb46fbdba86f4511ac1be5a4901ac17f44eb2325bf60e2d786f10a1b` | 原样 |
| R6 Architect V4 意见闭环矩阵 | `docs/p02-bl-1.1/reviews/R6_ArchitectV4意见闭环矩阵.md` | `343de84119ab677ea28faea8930cc512ae50b08df1bf0ddcffa2b28ce20f3086` | `343de84119ab677ea28faea8930cc512ae50b08df1bf0ddcffa2b28ce20f3086` | 原样 |
| R6 交付校验与 SHA256 清单 | `docs/p02-bl-1.1/reviews/R6交付校验与SHA256清单.md` | `4ba3156eb9547658632c25d07e1a36a2a36488dfaae080ff9a92db6404cf39c6` | `4ba3156eb9547658632c25d07e1a36a2a36488dfaae080ff9a92db6404cf39c6` | 原样 |
| 主 PRD V1.4-R1 增量草案（未写回） | `docs/p02-bl-1.1/主PRD-V1.4-R1-增量草案-未写回.patch` | `71fc3709ea1eb16a9d3bcf0e38bb483be80b20ac3081faa5d846c5eeb3cb234c` | `71fc3709ea1eb16a9d3bcf0e38bb483be80b20ac3081faa5d846c5eeb3cb234c` | 原样 |
| 浏览器走查结果（1440／320） | `docs/p02-bl-1.1/walkthrough-results.json` | `4b7fc3e75ce4b205c916ad675c3857333c9cf5f0ff21fd757e0da65be0c9b6af` | `—` | 本次生成 |
| AIEV-194 分级准入双基线同步记录 | `docs/p02-bl-1.1/AIEV-194-分级准入双基线同步记录.md` | `af1ec336abbb55257b758cddd3c75df1536de2c0091fa1bfaa963f21826d916a` | `—` | 2026-12-22 增补 |
| AIEV-208 顺位 1–4 双基线同步记录 | `docs/p02-bl-1.1/AIEV-208-顺位1至4双基线同步记录.md` | `f2421aa094b6913079aa8c992cd5732a49c119aad3deba2427f485793038665c` | `—` | 2026-12-23 增补 |

整体 UI/UX：89 页全平台原型在 [PR #15](https://github.com/hahalong/ai-evaluation-uiux/pull/15) 精确提交 `b7a8f5b379e63de1fc992451fc672da44b37bd19`（`dist/aiev94-v1.4/`）。本基线分支以该提交为起点，未改动其中任何文件。

图示截图（由中性措辞 R4.1 页面在 1440px 重新截取，归属标签与 R4.1 一致）：

| 文件 | SHA-256 |
| --- | --- |
| `docs/p02-bl-1.1/figures/图3-1.png` | `3cd59a677a90facd89759e1430c078210542eb425ea3f4085cb299cb45ed820d` |
| `docs/p02-bl-1.1/figures/图3-2.png` | `16dd8934771cb282b174683c4632b86695d0705ef8de3247c5696b7ddeef645e` |
| `docs/p02-bl-1.1/figures/图3-3.png` | `49c263451ed332c9b8be8a185646b5b49a264121ee5d80f9719d7d6580e95bfa` |
| `docs/p02-bl-1.1/figures/图3-4.png` | `f3432ed74b8b6e3b4a22c5cf63db92ec80b090b59871b09d055fd6d23598512e` |
| `docs/p02-bl-1.1/figures/图3-5.png` | `4460cd843aea8a15751398fb3ba308a3a7e7eee2991b2fe2ce710a561eb26dc8` |
| `docs/p02-bl-1.1/figures/图3-6.png` | `ca87cd17c28781b81e94ff600ae7f82104284334c457400264309ec919aa3dc0` |
| `docs/p02-bl-1.1/figures/图3-7.png` | `6426ef5da7626884a8423ca5b437bd6b0e33f9383defb7e652963bf4ed1461d8` |
| `docs/p02-bl-1.1/figures/图3-8.png` | `4eeb1b1be7ffa010ee1eb204c54c9a32eb3225e1c8091b24ed9e5044ab6e83fd` |
| `docs/p02-bl-1.1/figures/图3-9.png` | `62256d4cb5f81b047281a7e4a162b6c1cba36571a13178e6d1f1a8df48f3593e` |
| `docs/p02-bl-1.1/figures/图3-10.png` | `c903b5a7edd9e73ff368c079a817ee03227fc8198c74e9de998a450b86629e01` |
| `docs/p02-bl-1.1/figures/图3-11.png` | `3b65d473106423625b86c632405478b8285f793d4141e702b9b827207f532177` |
| `docs/p02-bl-1.1/figures/放大查看示例.png` | `276df3f351018ed34ab113acb196ccbcab365ce472222f93c328fec3c6437a9f` |

## 2. 评审与复验依据

| 依据 | 结论 |
| --- | --- |
| R4 PM 增量复核 | 通过，未解决 P0 0／P1 0，R3 已通过项 7/7 零回退 |
| R6 Architect V5 技术复验 | 通过，V4-1 关闭，未解决 P0 0／P1 0；原型来源 SHA-256 `f5d0cbcdb37b92ef91c69f63e85460d1f945a5dedab1467a86be31f12efe06b1` |
| AIEV-140 同版双复验（PR #15 `b7a8f5b`） | 产品与 UI/UX 均 P0 0／P1 0 |
| R4.1 图示修订 | 11 张图标注 Part A／B／C，4 张时序图重画；正文、Mermaid 源码、接口、状态、验收用例与 R4 一致 |
| 龙海燕 2026-12-16 | 同意以 R4.1 推送 GitHub，作为 P02 细化 PRD 与交互基线版本 |

## 3. 基线范围

- Part A／B／C 分层的 P02 细化 PRD（R4.1）、R6 独立可交互原型、260 行统一验收追溯矩阵、任务挂载与接口操作映射。
- 后端 `run.state` 保持 V1.4 12 态；暂停映射 `WAITING(wait_reason=USER_PAUSED)`，前端显示“已暂停”。
- 已批准裁定 DEC-104-01／02／07（方案 A）。

## 4. 不在基线内的内容

- 260 条产品用例未全部执行；证据仅为离线原型与合成数据，未接真实后端、生产鉴权与真实人评服务。
- 飞书主 PRD V1.4-R1 已按 AIEV-131（修订 58）及 AIEV-194 同步增量写回至 `revision_id: 93`；仓库内 `docs/p02-bl-1.1/主PRD-V1.4-R1-增量草案-未写回.patch` 保留为历史送审草案归档，未应用到仓库内旧主 PRD 副本。
- 两项非阻断 P2 待后续修正：320×740 从⑤进入⑥沿用滚动位置；自动执行缺 S120 回执时快照摘要误写为“未锁定”。R4.1 在 320px 宽度下有少量代码行横向溢出（R4 既有）。
- 本基线不构成开发授权、生产发布或最终验收；AIEV-4／AIEV-5 开发门禁不变，既有 B1 豁免不扩大。

## 5. 批准记录

2026-12-16，龙海燕在 AIEV-131 回复“可以，先按照这一版本推送github，作为P02 的细化PRD和交互的基线版本”。PR #16（`c8b1440`）已获批合并至 `main` 并发布上线。

2026-12-22 20:16，龙海燕确认《P02 正式评测对象准入门槛分级补充条款（V1.0）》（`SELF_HOSTED` / `MANAGED_BLACKBOX`）生效，并于 2026-12-22 21:08 终审批准通过 `AIEV-194` 落地双基线同步。PR #22（`d6aa635`）已合并至 `main` 并发布上线，飞书主 PRD V1.4-R1 已同步增量写回至 `revision_id: 93`。

## 6. 后续更新规则

沿用 BL-1.0 第 5 节：更新以本基线为起点生成 BL-1.x 增量，实质变更须原评审角色增量复评并重跑追溯；不覆盖本版本文件；走独立分支与 Pull Request，不直推 main。

## 7. 版本历史

| 版本 | 日期 | 变更 | 状态 |
| --- | --- | --- | --- |
| P02-BL-1.0 | 2026-12-09 | AIEV-40 R3 送审版本冻结 | 已确认全局基线（2026-12-09） |
| P02-BL-1.1 | 2026-12-16 | AIEV-131 唯一分层基线：R4.1 细化 PRD＋R6 原型＋PR #15 整体原型 `b7a8f5b` | 已确认全局基线（PR #16 合并） |
| P02-BL-1.1（AIEV-194 增补） | 2026-12-22 | 按龙海燕 2026-12-22 20:16 确认条款，在 R4.1 §5.1 与 §4.5 补入正式评测对象准入门槛分级（`SELF_HOSTED` / `MANAGED_BLACKBOX`）及研发知行多入口并存口径；不改章节编号与 R6/整体原型 | 已确认全局基线（PR #22 `d6aa635` 已合并上线，飞书主 PRD 同步至 revision 93） |
| P02-BL-1.1（AIEV-208 顺位 1–4 增补） | 2026-12-23 | 按龙海燕 2026-12-23 批准的 `DEC-01`～`DEC-04` 与双基线同步授权，在 R4.1 §4.4/§4.5/§5.1、P01 R15 与 V1.4-R1 整体 UI/UX 同步顺位 1–4 增量（配套仿真/只读库绑定探活复位、`SELF_HOSTED` 多容器制品清单摘要、开源许可/非商研隔离/无真值护栏与参考字典精确引用）；顺位 5–6 明确暂缓裁剪未入本批 PR | 待龙海燕确认合并 PR |

## 8. 走查记录

本地 Google Chrome 无头模式、离线加载：prd-r4.1 1440px：控制台错误 0、整页横溢 无、机构名 无；prd-r4.1 320px：控制台错误 0、整页横溢 有、机构名 无；prototype-r6 1440px：控制台错误 0、整页横溢 无、机构名 无；prototype-r6 320px：控制台错误 0、整页横溢 无、机构名 无。R4.1 320px 横溢为既有代码行溢出。

## 9. 回滚

删除 `docs/p02-bl-1.1/`、`dist/p02-bl-1.1/` 及本次新增的入口与记录行即可回到 BL-1.0；BL-1.0 文件与校验值未改动。
