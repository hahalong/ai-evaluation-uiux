# 主 PRD（V1.4-R1）P14-1 预算与成本管理 V2.7-R5 增量差异清单（只读留痕草案）

- **状态声明**：主 PRD（飞书 `V1.4-R1`）全程保持只读不直接改写；本清单在既有 `V2.7-R2/R3` 增量差异（`DIFF-P14-01`～`05`）基础上叠加 `V2.7-R5`（逐条闭环 `AIEV-353` R2/R3 全部缺陷并与已 `done` 的 `AIEV-350 TD-V2.0` 对齐）的精确条款，待 R4 独立复验通过后随合并 review 包提请人类负责人终审批准。

## 相对主 PRD V1.4-R1 与 V2.7-R3 的增量汇总

| 编号 | 主 PRD 影响位置 | V2.7-R5 统一收敛口径（待独立复验与终审生效） | 对应详细 PRD 与验收 ID |
|---|---|---|---|
| `DIFF-P14-01` | §4.4 计价规则与 `DEC-P14-04` | 多维定价按 `provider + model_code + charge_item` 与 UTC 半开区间维护；**`pricing_type (PAID/FREE_INCLUDED)` 与 `price_match_level (EXACT/PROVIDER_FALLBACK/NONE)` 正交分离**；拒 JSON `null` 免费说明、非法日期后缀与 >6 位小数折扣；精确十进制 `ROUND_HALF_EVEN`；全链路统一 `DECIMAL(14,2)` 最大值 **`999,999,999,999.99`**（超限拒 `409 AMOUNT_RANGE`） | §3.1、`P14-ACT-06`、`AC-V2-01/06/23` |
| `DIFF-P14-02` | §4.4 分项事实留存与双入口补计 | 正常启动完结与演练共用「先落不可变事实（物理 `dispatch.usage_entry`）再分项查价」，缺价留存 `UNPRICED` 禁丢事实或报 `¥0.00`；`API-11` 双入口（`PRICE_APPROVER` 全局脱敏零 `project_id` + `SECURITY_ADMIN` 项目级单条/批次）校验动态版本、原时点 0 条有价直返 `422`、推进按项区分 `CONFIRMED / PARTIAL_UNRESOLVED / FAILED_AMOUNT_RANGE` 且重试不重扣 | §3.1、§4.3、`P14-ACT-07/18`、`AC-V2-05/14/24/27/28` |
| `DIFF-P14-03` | §4.4–4.5 启动快照、四类释放与跨零停派 | 运行启动固化 `mode_at_start` 与 `account_id`（估算不入用量事实、不管控双空且升级后不追收、`E4` 降级后正式户永久只读且新仅统计固定入 `TRACKING_ACCOUNT`）；账本只追加 `RESERVE/PROVISION/CONFIRM/RELEASE` 四类分录，暂估下修同步核销预留 `R`，支持 `release_seq` 四类分阶段释放与自然键异值 `409`；强控真实 `CONFIRM` 跨零置 `stopped=true` 落 `crossing` 发单次 `EVT-03a`（区分生产/消费可空 `work_id`） | §4.1–4.4、`P14-ACT-05/07/09/15/20`、`AC-V2-07/13/17/20/25/27` |
| `DIFF-P14-04` | §4.5 逐动作主体鉴权与 D-02 | 对齐 4.30 统一 6 角色（补齐 4 前台视角↔6 角色↔8 身份样例映射，独立审计员延 V1.1）；启动/结算/缓存排除逐动作校验主体+项目+运行+写权限（`VIEWER`/纯 `SECURITY_ADMIN` 禁写）；`TECHNICAL` 默认仅只读状态金额脱敏；`EVALUATOR` 视图 1 依独立 `BUDGET_READ`、FE08 隐余额防反推；列表/回执/409/推进通知按 `principal_id` 全隔离 | §2.2、§5.1、`P14-ACT-01/05/06/17/18/19`、`AC-V2-10/16/21/26` |
| `DIFF-P14-05` | §4.5 精确阈值、503 全阻断与 `0028→0029` | 仅作用于 `AIEV-259` ③④⑤；参考上限按原始精确值比较（`79.59%` 不提前触发 `80%`）；取消态重检 `409 TASK_CANCELLED`；`API-12` 强验 `replay_reason >= 5` 与在途锁定 `409`；`503` 阻断全写及前端异步终态推进；相对已 `done` 的 `AIEV-350 TD-V2.0 (0028)` 增量归入 `TD-V2.1 / 0029`（严守 `INIT-02`） | §4.1、§4.5、§5.3、§7、`P14-ACT-03/14/16/19/20`、`AC-V2-02/11/14/18/22` |
