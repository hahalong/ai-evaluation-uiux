/* AIEV-104 Full-Platform 89-Page Registry & Interactive High-Fidelity Module Engine
 * Baseline: AIEV-94 V1.4-R1 (PR #6 08eb1728ba5c82f1658782f6727d6871127310ba)
 * Zero wireframe pages remaining (89/89 high-fidelity). Self-contained offline module.
 */
(function () {
  "use strict";

  const PAGE_ROUTES = {
    "P12-UI-01": { topModule: "overview", overviewTab: "summary" },
    "P12-UI-02": { topModule: "overview", overviewTab: "collab", extPage: "P12-UI-02" },
    "P12-UI-03": { topModule: "overview", overviewTab: "collab", extPage: "P12-UI-03" },
    "P12-UI-04": { topModule: "overview", overviewTab: "collab", extPage: "P12-UI-04" },
    "P12-UI-05": { topModule: "overview", overviewTab: "collab", extPage: "P12-UI-05" },
    "P12-UI-06": { topModule: "admin", adminTab: "permissions", extPage: "P13-UI-06" },
    "P06-UI-02": { topModule: "assets", assetCat: "scoring", assetSub: "checkpack" },
    "P06-UI-04": { topModule: "eval", evalTab: "runs", runsSub: "scorejobs" },
    "P06-UI-06": { topModule: "quality", qualityTab: "continuous", extPage: "P06-UI-06" },
    "P03-UI-01": { topModule: "quality", qualityTab: "specialists", specGroup: "p03", extPage: "P03-UI-01" },
    "P03-UI-02": { topModule: "quality", qualityTab: "specialists", specGroup: "p03", extPage: "P03-UI-02" },
    "P03-UI-03": { topModule: "quality", qualityTab: "specialists", specGroup: "p03", extPage: "P03-UI-03" },
    "P03-UI-04": { topModule: "quality", qualityTab: "specialists", specGroup: "p03", extPage: "P03-UI-04" },
    "P03-UI-05": { topModule: "quality", qualityTab: "specialists", specGroup: "p03", extPage: "P03-UI-05" },
    "P03-UI-06": { topModule: "quality", qualityTab: "specialists", specGroup: "p03", extPage: "P03-UI-06" },
    "P04-UI-02": { topModule: "quality", qualityTab: "specialists", specGroup: "p04", extPage: "P04-UI-02" },
    "P04-UI-03": { topModule: "quality", qualityTab: "specialists", specGroup: "p04", extPage: "P04-UI-03" },
    "P04-UI-04": { topModule: "quality", qualityTab: "specialists", specGroup: "p04", extPage: "P04-UI-04" },
    "P04-UI-06": { topModule: "quality", qualityTab: "specialists", specGroup: "p04", extPage: "P04-UI-06" },
    "P04-UI-07": { topModule: "eval", evalTab: "runs", runsSub: "cleanup" },
    "P05-UI-01": { topModule: "quality", qualityTab: "specialists", specGroup: "p05", extPage: "P05-UI-01" },
    "P05-UI-04": { topModule: "quality", qualityTab: "specialists", specGroup: "p05", extPage: "P05-UI-04" },
    "P05-UI-05": { topModule: "quality", qualityTab: "specialists", specGroup: "p05", extPage: "P05-UI-05" },
    "P08-UI-07": { topModule: "quality", qualityTab: "continuous", extPage: "P08-UI-07" },
    "P09-UI-01": { topModule: "quality", qualityTab: "compare", extPage: "P09-UI-01" },
    "P09-UI-02": { topModule: "quality", qualityTab: "compare", extPage: "P09-UI-02" },
    "P09-UI-03": { topModule: "quality", qualityTab: "compare", extPage: "P09-UI-03" },
    "P09-UI-04": { topModule: "quality", qualityTab: "compare", extPage: "P09-UI-04" },
    "P09-UI-05": { topModule: "quality", qualityTab: "compare", extPage: "P09-UI-05" },
    "P10-UI-01": { topModule: "quality", qualityTab: "diagnosis", extPage: "P10-UI-01" },
    "P10-UI-02": { topModule: "quality", qualityTab: "diagnosis", extPage: "P10-UI-02" },
    "P10-UI-03": { topModule: "quality", qualityTab: "diagnosis", extPage: "P10-UI-03" },
    "P10-UI-04": { topModule: "quality", qualityTab: "diagnosis", extPage: "P10-UI-04" },
    "P10-UI-05": { topModule: "quality", qualityTab: "diagnosis", extPage: "P10-UI-05" },
    "P10-UI-06": { topModule: "quality", qualityTab: "diagnosis", extPage: "P10-UI-06" },
    "P11-UI-01": { topModule: "quality", qualityTab: "continuous", extPage: "P11-UI-01" },
    "P11-UI-02": { topModule: "quality", qualityTab: "continuous", extPage: "P11-UI-02" },
    "P11-UI-03": { topModule: "quality", qualityTab: "continuous", extPage: "P11-UI-03" },
    "P11-UI-04": { topModule: "quality", qualityTab: "continuous", extPage: "P11-UI-04" },
    "P11-UI-05": { topModule: "quality", qualityTab: "continuous", extPage: "P11-UI-05" },
    "P11-UI-06": { topModule: "quality", qualityTab: "continuous", extPage: "P11-UI-06" },
    "P13-UI-01": { topModule: "admin", adminTab: "permissions", extPage: "P13-UI-01" },
    "P13-UI-02": { topModule: "admin", adminTab: "permissions", extPage: "P13-UI-02" },
    "P13-UI-03": { topModule: "admin", adminTab: "permissions", extPage: "P13-UI-03" },
    "P13-UI-04": { topModule: "admin", adminTab: "permissions", extPage: "P13-UI-04" },
    "P13-UI-05": { topModule: "admin", adminTab: "permissions", extPage: "P13-UI-05" },
    "P13-UI-06": { topModule: "admin", adminTab: "permissions", extPage: "P13-UI-06" },
    "P14-UI-01": { topModule: "admin", adminTab: "usage", extPage: "P14-UI-01" },
    "P14-UI-02": { topModule: "admin", adminTab: "usage", extPage: "P14-UI-02" },
    "P14-UI-03": { topModule: "admin", adminTab: "usage", extPage: "P14-UI-03" },
    "P14-UI-04": { topModule: "admin", adminTab: "usage", extPage: "P14-UI-04" },
    "P14-UI-05": { topModule: "admin", adminTab: "usage", extPage: "P14-UI-05" },
    "P14-UI-06": { topModule: "admin", adminTab: "usage", extPage: "P14-UI-06" },
    "P15-UI-01": { topModule: "admin", adminTab: "ops", extPage: "P15-UI-01" },
    "P15-UI-02": { topModule: "admin", adminTab: "ops", extPage: "P15-UI-02" },
    "P15-UI-04": { topModule: "admin", adminTab: "ops", extPage: "P15-UI-04" },
    "P15-UI-05": { topModule: "admin", adminTab: "ops", extPage: "P15-UI-05" },
    "P15-UI-06": { topModule: "admin", adminTab: "ops", extPage: "P15-UI-06" },
    "P15-UI-07": { topModule: "admin", adminTab: "ops", extPage: "P15-UI-07" },
    // Existing V1.4 B1 30 pages
    "P04-UI-01": { topModule: "assets", assetCat: "cases", assetSub: "templates" },
    "P01-UI-01": { topModule: "assets", assetCat: "cases", assetSub: "casesets" },
    "P01-UI-02": { topModule: "assets", assetCat: "cases", assetSub: "casesets" },
    "P01-UI-03": { topModule: "assets", assetCat: "cases", assetSub: "casesets" },
    "P01-UI-04": { topModule: "assets", assetCat: "cases", assetSub: "casesets" },
    "P01-UI-05": { topModule: "assets", assetCat: "cases", assetSub: "casesets" },
    "P01-UI-06": { topModule: "assets", assetCat: "cases", assetSub: "casesets" },
    "P01-UI-07": { topModule: "assets", assetCat: "cases", assetSub: "casesets" },
    "P04-UI-05": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-001", step: 6 },
    "P05-UI-02": { topModule: "assets", assetCat: "data", assetSub: "datasets" },
    "P05-UI-03": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-002", step: 6 },
    "P05-UI-06": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-001", step: 6 },
    "P08-UI-01": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-001", step: 6 },
    "P08-UI-02": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-001", step: 6 },
    "P08-UI-03": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-001", step: 6 },
    "P08-UI-04": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-001", step: 6 },
    "P08-UI-05": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-001", step: 6 },
    "P08-UI-06": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-001", step: 6 },
    "P06-UI-01": { topModule: "assets", assetCat: "scoring", assetSub: "scorers" },
    "P06-UI-03": { topModule: "assets", assetCat: "scoring", assetSub: "calibration" },
    "P06-UI-05": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-001", step: 6 },
    "P06-UI-07": { topModule: "eval", evalTab: "tasks", openTask: "TASK-2026-001", step: 6 },
    "P07-UI-01": { topModule: "eval", evalTab: "human_eval", humanSub: "batches" },
    "P07-UI-02": { topModule: "eval", evalTab: "human_eval", humanSub: "assign" },
    "P07-UI-03": { topModule: "eval", evalTab: "human_eval", humanSub: "batches" },
    "P07-UI-04": { topModule: "eval", evalTab: "human_eval", humanSub: "batches" },
    "P07-UI-05": { topModule: "eval", evalTab: "human_eval", humanSub: "spotcheck" },
    "P07-UI-06": { topModule: "eval", evalTab: "human_eval", humanSub: "batches" },
    "P15-UI-03": { topModule: "admin", adminTab: "ops", extPage: "P15-UI-06" },
    "P15-UI-08": { topModule: "admin", adminTab: "ops", extPage: "P15-UI-06" },
  };

  // Original 58 roadmap rows — ALL upgraded to high-fidelity (0 wireframes)
  const ROADMAP_58 = [
    ["proto-p12-01","P12-UI-01","P12","AI 辅助协作","工作台","人机协作总览","我的事项、待办、候选、交接和业务同步状态。","V1.4 B1 已高保真（已复核）","B1","FR-P12-03","查看待办并处理交接"],
    ["proto-p12-02","P12-UI-02","P12","AI 辅助协作","工作台","资产推荐面板","目标、精确版本、兼容理由、发布状态和权限限制。","AIEV-104 已补齐高保真","B2","FR-P12-01","采纳为草稿"],
    ["proto-p12-03","P12-UI-03","P12","AI 辅助协作","工作台","候选编辑器","来源定位、生成配置、修订、验证状态和差异。","AIEV-104 已补齐高保真","B1/B2","FR-P12-02","保存并重新校验"],
    ["proto-p12-04","P12-UI-04","P12","AI 辅助协作","工作台","协同事项与交接","模板、角色上下文、待办、成果 revision、校验摘要和缺口。","AIEV-104 已补齐高保真","B1/B2","FR-P12-03","发起角色交接"],
    ["proto-p12-05","P12-UI-05","P12","AI 辅助协作","工作台","讨论与流程引导","讨论、允许动作、目标 operation 和下一轮约束。","AIEV-104 已补齐高保真","B2","FR-P12-04","登记意见或下一轮约束"],
    ["proto-p12-06","P12-UI-06","P12","AI 辅助协作","平台管理","隐私与共享","PRIVATE／SHARED、加入共享范围和成员。","AIEV-104 已补齐高保真","B2","FR-P12-04","设置可见范围"],
    ["proto-p06-02","P06-UI-02","P06","自动评分","资产与对象","检查包详情","实现摘要、输入 schema、断言、沙箱限制和逐例依据。","AIEV-104 已补齐高保真","B1/B2","FR-P06-02","本地干跑断言检查"],
    ["proto-p03-01","P03-UI-01","P03","模型评测","质量运营","模型任务总览","基准／派生版本、来源完整度、效果与设备状态分卡展示。","AIEV-104 已补齐高保真","B2/B3","FR-P03-01","新建模型评测草案"],
    ["proto-p03-02","P03-UI-02","P03","模型评测","质量运营","来源与版本关系","图形化版本链、权重摘要、加载依赖和数据独立性。","AIEV-104 已补齐高保真","B2/B3","FR-P03-01","补全独立性声明并校验"],
    ["proto-p03-03","P03-UI-03","P03","模型评测","质量运营","效果配置与逐例结果","固定条件、切片、配对键、混淆矩阵／匹配明细、退化样本。","AIEV-104 已补齐高保真","B2/B3","FR-P03-02","按切片核查退化样本"],
    ["proto-p03-04","P03-UI-04","P03","模型评测","质量运营","量化对照","量化方式、精度格式、校准数据、质量与资源双视角对照。","AIEV-104 已补齐高保真","B3","FR-P03-04","核对质量与资源差异"],
    ["proto-p03-05","P03-UI-05","P03","模型评测","质量运营","设备会话与测量","设备、产物、冷／热窗口、负载、采样曲线和原始文件。","AIEV-104 已补齐高保真","B3","FR-P03-05","新增采样窗口／隔离设备"],
    ["proto-p03-06","P03-UI-06","P03","模型评测","质量运营","结论与限制","效果、设备、强制项、覆盖和适用范围限制声明。","AIEV-104 已补齐高保真","B2/B3","FR-P03-07","提交基线晋升前置核验"],
    ["proto-p04-03","P04-UI-03","P04","Agent 评测","质量运营","多轮会话回放","计划／实际分支、可见上下文、轮次时序、无响应与打断。","AIEV-104 已补齐高保真","B2","FR-P04-03","切换分支核查对话覆盖"],
    ["proto-p04-04","P04-UI-04","P04","Agent 评测","质量运营","多 Agent 调用图","整体目标、成员职责、消息、父子调用、交接与冲突。","AIEV-104 已补齐高保真","B2","FR-P04-04","核查成员调用冲突"],
    ["proto-p04-06","P04-UI-06","P04","Agent 评测","质量运营","AI Factory 两层看板","需求—产物—发布—入口—子运行链和两层独立结论。","AIEV-104 已补齐高保真","B2","FR-P04-06","关联两层结果并读发布态"],
    ["proto-p04-07","P04-UI-07","P04","Agent 评测","评测中心","清理与隔离","逐用例初态快照、清理核验、遗留副作用与隔离释放。","AIEV-104 已补齐高保真","B1/B2","FR-P04-07","核验初态并释放隔离"],
    ["proto-p05-01","P05-UI-01","P05","工作流 Agent 评测","质量运营","应用类型与可观测范围","类型依据、8 环节组件矩阵、记录可用性和验证时间。","AIEV-104 已补齐高保真","B1/B2","FR-P05-01/02","更新可观测验证记录"],
    ["proto-p05-04","P05-UI-04","P05","工作流 Agent 评测","质量运营","摘要对照","必留事实、数字条件时间、遗漏／矛盾／无依据新增高亮。","AIEV-104 已补齐高保真","B2","FR-P05-05","核对事实并转人工复核"],
    ["proto-p05-05","P05-UI-05","P05","工作流 Agent 评测","质量运营","抽取对照","Schema 逐字段对照、空值／未提供／不适用与实体单位差异。","AIEV-104 已补齐高保真","B2","FR-P05-06","筛选字段差异"],
    ["proto-p08-07","P08-UI-07","P08","评测报告与结果追溯","质量运营","CI／API 视图","已发布快照只读门禁 JSON、reason_codes 与 403 撤权阻断。","AIEV-104 已补齐高保真","B1/B2","FR-P08-07","复制门禁调用或测撤权"],
    ["proto-p15-02","P15-UI-02","P15","运行保障与审计","平台管理","动作与 operation 详情","外部动作账本、异步 operation、outbox/inbox 与幂等核查。","AIEV-104 已补齐高保真","B1/B2","FR-P15-06","核查外部实际状态"],
    ["proto-p15-06","P15-UI-06","P15","运行保障与审计","平台管理","异常对账台","响应丢失、迟到回调、异常核查核清与解除重跑锁。","V1.4 B1 已高保真（已复核）","B1","FR-P15-06","登记核清"],
    ["proto-p09-01","P09-UI-01","P09","实验对比","质量运营","实验列表／创建","多模型／多版本选型台账、声明比较变量与快照创建。","AIEV-104 已补齐高保真","B2","FR-P09-01","新建对比实验"],
    ["proto-p09-02","P09-UI-02","P09","实验对比","质量运营","条件差异树","数据／参考／评分／人评／环境固定条件树与未声明漂移高亮。","AIEV-104 已补齐高保真","B2","FR-P09-01/02","检查条件差异树"],
    ["proto-p09-03","P09-UI-03","P09","实验对比","质量运营","可比性报告","可比／部分可比／不可比判定、归因限制与重复键统计。","AIEV-104 已补齐高保真","B2","FR-P09-02","查看可比性结论"],
    ["proto-p09-04","P09-UI-04","P09","实验对比","质量运营","配对与切片","逐例配对、业务切片差异、强制失败置顶与退化转诊断。","AIEV-104 已补齐高保真","B2","FR-P09-03","筛选退化并转诊断"],
    ["proto-p09-05","P09-UI-05","P09","实验对比","质量运营","基线申请与历史","绝对质量门槛校验、授权范围审批与历史基线版本链。","AIEV-104 已补齐高保真","B2","FR-P09-04","提交或审批基线晋升"],
    ["proto-p06-04","P06-UI-04","P06","自动评分","评测中心","评分作业列表","作业幂等键、实现版本、暂不能判定项不折算 0 与重评分触发。","AIEV-104 已补齐高保真","B1/B2","FR-P06-04","发起幂等重评分"],
    ["proto-p06-06","P06-UI-06","P06","自动评分","质量运营","漂移与影响范围","裁判抽检一致率、严重误放行监控、资格暂停与历史影响范围。","AIEV-104 已补齐高保真","B2","FR-P06-05","暂停／恢复裁判资格"],
    ["proto-p10-01","P10-UI-01","P10","问题诊断","质量运营","诊断列表","五类归因（产品/需求/标注/评分/环境）筛选与新建问题单。","AIEV-104 已补齐高保真","B2","FR-P10-01","新建问题诊断单"],
    ["proto-p10-02","P10-UI-02","P10","问题诊断","质量运营","问题详情与证据链","任务→冻结清单→快照→样本→attempt/人评→原始证据完整下钻。","AIEV-104 已补齐高保真","B2","FR-P10-02","调整归因并保存依据"],
    ["proto-p10-03","P10-UI-03","P10","问题诊断","质量运营","AI 归并建议","失败模式聚类建议、置信度展示与人工确认合并／拒绝。","AIEV-104 已补齐高保真","B2","FR-P10-01","人工确认归并"],
    ["proto-p10-04","P10-UI-04","P10","问题诊断","质量运营","外部关联与人工交接","幂等查询建单、外部主状态只读同步与 D-09 人工交接回执。","AIEV-104 已补齐高保真","B2","FR-P10-03","幂等关联或登记交接"],
    ["proto-p10-05","P10-UI-05","P10","问题诊断","质量运营","修复验证","新对象版本＋新运行快照前后对照，不改写原快照。","AIEV-104 已补齐高保真","B2","FR-P10-04","关联新运行验证修复"],
    ["proto-p10-06","P10-UI-06","P10","问题诊断","质量运营","回归候选","已确认问题样本沉淀为回归候选并推送回归用例集草稿。","AIEV-104 已补齐高保真","B2","FR-P10-04","推送至回归用例集草稿"],
    ["proto-p11-01","P11-UI-01","P11","持续评测与反馈","质量运营","反馈导入与复核","线上反馈导入脱敏、失败富集警示与业务负责人人工复核。","AIEV-104 已补齐高保真","B2","FR-P11-01","复核反馈并归类用途"],
    ["proto-p11-02","P11-UI-02","P11","持续评测与反馈","质量运营","订阅列表／编辑","固定套件、变更／定时触发、预算上限与一次授权维护。","AIEV-104 已补齐高保真","B2","FR-P11-02","新建或启停订阅"],
    ["proto-p11-03","P11-UI-03","P11","持续评测与反馈","质量运营","触发处置记录","事件验签、去重、预算可恢复阻塞与复检重触发。","AIEV-104 已补齐高保真","B2","FR-P11-02","预算复检并恢复触发"],
    ["proto-p11-04","P11-UI-04","P11","持续评测与反馈","质量运营","回归运行列表","固定套件历次回归台账，完整保留 BLOCK 与 INCONCLUSIVE。","AIEV-104 已补齐高保真","B2","FR-P11-03","查看回归快照"],
    ["proto-p11-05","P11-UI-05","P11","持续评测与反馈","质量运营","质量趋势","固定时间窗与比较单位，严格分子分母汇总（禁平均百分比）。","AIEV-104 已补齐高保真","B2","FR-P11-04","切换时间窗重算趋势"],
    ["proto-p11-06","P11-UI-06","P11","持续评测与反馈","质量运营","趋势数据集详情","入选精确 snapshot_id、选择规则版本与一键复算校验。","AIEV-104 已补齐高保真","B2","FR-P11-04","按规则复算校验"],
    ["proto-p13-01","P13-UI-01","P13","权限与业务隔离","平台管理","账号与目录同步","统一登录对接、组织关系同步、离职失效账号停用。","V1.4 升级（本轮补足专属页）","B1","FR-P13-01","触发目录增量同步"],
    ["proto-p13-02","P13-UI-02","P13","权限与业务隔离","平台管理","权限包编辑与发布","角色动作范围、职责分离校验与权限包独立版本发布。","V1.4 升级（本轮补足专属页）","B1/B2","FR-P13-02","校验职责分离并发布"],
    ["proto-p13-03","P13-UI-03","P13","权限与业务隔离","平台管理","适用规则与匹配测试","四层显式优先级规则与在线匹配测试（含同级冲突阻断）。","AIEV-104 已补齐高保真","B2","FR-P13-03","执行规则匹配测试"],
    ["proto-p13-04","P13-UI-04","P13","权限与业务隔离","平台管理","任务绑定与迁移","任务人员绑定、实时撤权与未冻结任务权限包迁移预览。","AIEV-104 已补齐高保真","B1/B2","FR-P13-03/06","预览迁移或实时撤权"],
    ["proto-p13-05","P13-UI-05","P13","权限与业务隔离","平台管理","授权诊断","服务端逐层鉴权诊断链，实时定位放行或 403 拒绝原因。","AIEV-104 已补齐高保真","B2","FR-P13-04","执行服务端授权诊断"],
    ["proto-p13-06","P13-UI-06","P13","权限与业务隔离","平台管理","共享与撤权","用途／范围／期限／精确版本共享审批与实时撤权。","AIEV-104 已补齐高保真","B1/B2","FR-P13-05/06","审批共享或立即撤权"],
    ["proto-p14-01","P14-UI-01","P14","预算与资源","平台管理","预算总览","周期总额、已确认、暂计、未消耗预留、可用额与 80% 预警。","V1.4 升级（本轮补足专属页）","B1/B2","FR-P14-01/02","核查各域可用预算"],
    ["proto-p14-02","P14-UI-02","P14","预算与资源","平台管理","价格规则","价格版本、有效期、单位舍入、未定价标记与补价差错记录。","V1.4 升级（本轮补足专属页）","B1","FR-P14-01","新增价格版本／补价"],
    ["proto-p14-03","P14-UI-03","P14","预算与资源","平台管理","用量明细","被测／裁判／重试／设备／人工工时分类明细与来源去重。","AIEV-104 已补齐高保真","B1","FR-P14-01","按分类筛选用量明细"],
    ["proto-p14-04","P14-UI-04","P14","预算与资源","平台管理","预检与预留","预检仅估算不占额、正式启动原子预留与并发防超占令牌。","AIEV-104 已补齐高保真","B2","FR-P14-02","申请追加预算额度"],
    ["proto-p14-05","P14-UI-05","P14","预算与资源","平台管理","到顶与阻塞","预算到顶暂停派发与等待设备排队分栏、追加获批恢复。","AIEV-104 已补齐高保真","B2","FR-P14-03","批准追加并恢复派发"],
    ["proto-p14-06","P14-UI-06","P14","预算与资源","平台管理","结算与对账","迟到用量核查、结算中保护、差额释放与冲正追加记录。","AIEV-104 已补齐高保真","B2","FR-P14-04","核清迟到用量并释放差额"],
    ["proto-p15-01","P15-UI-01","P15","运行保障与审计","平台管理","资源与接入总览","内网服务目的地、允许数据范围、凭证引用与出口白名单。","AIEV-104 已补齐高保真","B1/B2","FR-P15-02/03","执行出口与连通核查"],
    ["proto-p15-04","P15-UI-04","P15","运行保障与审计","平台管理","沙箱与租约","受控环境限制、短期凭证、fencing_token 租约与隔离释放。","AIEV-104 已补齐高保真","B1/B2","FR-P15-03","核验初态并释放租约"],
    ["proto-p15-05","P15-UI-05","P15","运行保障与审计","平台管理","监控与告警","系统健康与产品质量分列、告警认领—处置—验证恢复闭环。","AIEV-104 已补齐高保真","B1/B2","FR-P15-04","认领并验证恢复告警"],
    ["proto-p15-07","P15-UI-07","P15","运行保障与审计","平台管理","备份恢复演练","按容灾演练规范 RTO/RPO 核验 7 项一致性与归档演练证据。","AIEV-104 已补齐高保真","B3","FR-P15-05","执行恢复演练核验"],
  ];

  const MAIN_META_BY_REF = {"P12-UI-01": {"modName": "AI 辅助协作", "domain": "工作台", "entry": "我的待办与动态", "gateDate": "2027-01-18", "status": "completed"}, "P12-UI-02": {"modName": "AI 辅助协作", "domain": "工作台", "entry": "协作与待办", "gateDate": "2027-01-18", "status": "pending"}, "P12-UI-03": {"modName": "AI 辅助协作", "domain": "工作台", "entry": "协作与待办", "gateDate": "2027-01-18", "status": "pending"}, "P12-UI-04": {"modName": "AI 辅助协作", "domain": "工作台", "entry": "协作与待办", "gateDate": "2027-01-18", "status": "pending"}, "P12-UI-05": {"modName": "AI 辅助协作", "domain": "工作台", "entry": "协作与待办", "gateDate": "2027-01-18", "status": "pending"}, "P12-UI-06": {"modName": "AI 辅助协作", "domain": "平台管理", "entry": "权限与业务隔离", "gateDate": "2027-01-18", "status": "pending"}, "P06-UI-02": {"modName": "自动评分", "domain": "资产与对象", "entry": "指标与评分能力", "gateDate": "2027-01-18", "status": "pending"}, "P03-UI-01": {"modName": "模型评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-02-26（原/微调 01-18）", "status": "pending"}, "P03-UI-02": {"modName": "模型评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-02-26（原/微调 01-18）", "status": "pending"}, "P03-UI-03": {"modName": "模型评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-02-26（原/微调 01-18）", "status": "pending"}, "P03-UI-05": {"modName": "模型评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-02-26（原/微调 01-18）", "status": "pending"}, "P03-UI-06": {"modName": "模型评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-02-26（原/微调 01-18）", "status": "pending"}, "P04-UI-03": {"modName": "Agent 评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-01-18", "status": "pending"}, "P04-UI-04": {"modName": "Agent 评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-01-18", "status": "pending"}, "P04-UI-06": {"modName": "Agent 评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-01-18", "status": "pending"}, "P05-UI-01": {"modName": "工作流 Agent 评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-01-18", "status": "pending"}, "P05-UI-04": {"modName": "工作流 Agent 评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-01-18", "status": "pending"}, "P05-UI-05": {"modName": "工作流 Agent 评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-01-18", "status": "pending"}, "P08-UI-07": {"modName": "评测报告与结果追溯", "domain": "质量运营", "entry": "持续评测与监测", "gateDate": "2027-01-18", "status": "pending"}, "P04-UI-07": {"modName": "Agent 评测", "domain": "评测中心", "entry": "执行记录", "gateDate": "2027-01-18", "status": "pending"}, "P15-UI-02": {"modName": "运行保障与审计", "domain": "平台管理", "entry": "运行保障与审计", "gateDate": "2027-02-26", "status": "pending"}, "P15-UI-06": {"modName": "运行保障与审计", "domain": "平台管理", "entry": "运行保障与审计", "gateDate": "2027-02-26", "status": "completed"}, "P09-UI-01": {"modName": "实验对比", "domain": "质量运营", "entry": "实验与选型对比", "gateDate": "2027-01-18", "status": "pending"}, "P09-UI-02": {"modName": "实验对比", "domain": "质量运营", "entry": "实验与选型对比", "gateDate": "2027-01-18", "status": "pending"}, "P09-UI-03": {"modName": "实验对比", "domain": "质量运营", "entry": "实验与选型对比", "gateDate": "2027-01-18", "status": "pending"}, "P09-UI-04": {"modName": "实验对比", "domain": "质量运营", "entry": "实验与选型对比", "gateDate": "2027-01-18", "status": "pending"}, "P09-UI-05": {"modName": "实验对比", "domain": "质量运营", "entry": "实验与选型对比", "gateDate": "2027-01-18", "status": "pending"}, "P03-UI-04": {"modName": "模型评测", "domain": "质量运营", "entry": "专项结果分析", "gateDate": "2027-02-26（原/微调 01-18）", "status": "pending"}, "P06-UI-04": {"modName": "自动评分", "domain": "评测中心", "entry": "执行记录", "gateDate": "2027-01-18", "status": "pending"}, "P06-UI-06": {"modName": "自动评分", "domain": "质量运营", "entry": "持续评测与监测", "gateDate": "2027-01-18", "status": "pending"}, "P10-UI-01": {"modName": "问题诊断", "domain": "质量运营", "entry": "问题诊断", "gateDate": "2027-01-18", "status": "pending"}, "P10-UI-02": {"modName": "问题诊断", "domain": "质量运营", "entry": "问题诊断", "gateDate": "2027-01-18", "status": "pending"}, "P10-UI-03": {"modName": "问题诊断", "domain": "质量运营", "entry": "问题诊断", "gateDate": "2027-01-18", "status": "pending"}, "P10-UI-04": {"modName": "问题诊断", "domain": "质量运营", "entry": "问题诊断", "gateDate": "2027-01-18", "status": "pending"}, "P10-UI-05": {"modName": "问题诊断", "domain": "质量运营", "entry": "问题诊断", "gateDate": "2027-01-18", "status": "pending"}, "P10-UI-06": {"modName": "问题诊断", "domain": "质量运营", "entry": "问题诊断", "gateDate": "2027-01-18", "status": "pending"}, "P11-UI-01": {"modName": "持续评测与反馈", "domain": "质量运营", "entry": "持续评测与监测", "gateDate": "2027-01-18", "status": "pending"}, "P11-UI-02": {"modName": "持续评测与反馈", "domain": "质量运营", "entry": "持续评测与监测", "gateDate": "2027-01-18", "status": "pending"}, "P11-UI-03": {"modName": "持续评测与反馈", "domain": "质量运营", "entry": "持续评测与监测", "gateDate": "2027-01-18", "status": "pending"}, "P11-UI-04": {"modName": "持续评测与反馈", "domain": "质量运营", "entry": "持续评测与监测", "gateDate": "2027-01-18", "status": "pending"}, "P11-UI-05": {"modName": "持续评测与反馈", "domain": "质量运营", "entry": "持续评测与监测", "gateDate": "2027-01-18", "status": "pending"}, "P11-UI-06": {"modName": "持续评测与反馈", "domain": "质量运营", "entry": "持续评测与监测", "gateDate": "2027-01-18", "status": "pending"}, "P13-UI-01": {"modName": "权限与业务隔离", "domain": "平台管理", "entry": "权限与业务隔离", "gateDate": "2027-01-18", "status": "completed"}, "P13-UI-02": {"modName": "权限与业务隔离", "domain": "平台管理", "entry": "权限与业务隔离", "gateDate": "2027-01-18", "status": "completed"}, "P13-UI-03": {"modName": "权限与业务隔离", "domain": "平台管理", "entry": "权限与业务隔离", "gateDate": "2027-01-18", "status": "pending"}, "P13-UI-04": {"modName": "权限与业务隔离", "domain": "平台管理", "entry": "权限与业务隔离", "gateDate": "2027-01-18", "status": "pending"}, "P13-UI-05": {"modName": "权限与业务隔离", "domain": "平台管理", "entry": "权限与业务隔离", "gateDate": "2027-01-18", "status": "pending"}, "P13-UI-06": {"modName": "权限与业务隔离", "domain": "平台管理", "entry": "权限与业务隔离", "gateDate": "2027-01-18", "status": "pending"}, "P14-UI-01": {"modName": "预算与资源", "domain": "平台管理", "entry": "预算与用量", "gateDate": "2027-01-18", "status": "completed"}, "P14-UI-02": {"modName": "预算与资源", "domain": "平台管理", "entry": "预算与用量", "gateDate": "2027-01-18", "status": "completed"}, "P14-UI-03": {"modName": "预算与资源", "domain": "平台管理", "entry": "预算与用量", "gateDate": "2027-01-18", "status": "pending"}, "P14-UI-04": {"modName": "预算与资源", "domain": "平台管理", "entry": "预算与用量", "gateDate": "2027-01-18", "status": "pending"}, "P14-UI-05": {"modName": "预算与资源", "domain": "平台管理", "entry": "预算与用量", "gateDate": "2027-01-18", "status": "pending"}, "P14-UI-06": {"modName": "预算与资源", "domain": "平台管理", "entry": "预算与用量", "gateDate": "2027-01-18", "status": "pending"}, "P15-UI-01": {"modName": "运行保障与审计", "domain": "平台管理", "entry": "运行保障与审计", "gateDate": "2027-02-26", "status": "pending"}, "P15-UI-04": {"modName": "运行保障与审计", "domain": "平台管理", "entry": "运行保障与审计", "gateDate": "2027-02-26", "status": "pending"}, "P15-UI-05": {"modName": "运行保障与审计", "domain": "平台管理", "entry": "运行保障与审计", "gateDate": "2027-02-26", "status": "pending"}, "P15-UI-07": {"modName": "运行保障与审计", "domain": "平台管理", "entry": "运行保障与审计", "gateDate": "2027-02-26", "status": "pending"}};
  const MOD_NAMES = {"P12": "AI 辅助协作", "P06": "自动评分与裁判校准", "P03": "模型评测", "P04": "车机与 Office 专项评测", "P05": "RAG 专项评测", "P08": "评测报告与验收交付", "P15": "运行保障与审计", "P09": "实验对比", "P10": "问题诊断", "P11": "持续评测与反馈", "P13": "权限与业务隔离", "P14": "预算与资源", "P01": "资产与用例管理", "P02": "被测对象与任务管理", "P07": "专家评审与仲裁"};
  window.AI_EVAL_ROADMAP = ROADMAP_58.map((r) => {
    const mm = MAIN_META_BY_REF[r[1]] || {};
    return {
      id: r[0], ref: r[1], mod: r[2], modName: mm.modName || r[3], domain: mm.domain || r[4],
      entry: mm.entry || r[4], title: r[5], info: r[6],
      origType: "hi-fi", v2Status: r[7], batch: r[8], reqRef: r[9], primaryAction: r[10],
      gateDate: mm.gateDate || (r[8].includes("B3") ? "2027-02-26" : (r[8].includes("B2") ? "2027-01-18" : "B1 现行")),
      status: mm.status || "pending",
      route: PAGE_ROUTES[r[1]] || null,
    };
  });

  const B1_EXISTING_31 = [
    ["proto-p04-01","P04-UI-01","P04","场景编辑器","B1","FR-P04-01","V1.4 B1 承接高保真"],
    ["proto-r14-01","P01-UI-01","P01","用例集与成员","B1","FR-P01-01/05","V1.4 B1 承接高保真"],
    ["proto-r14-02","P01-UI-02","P01","批量导入（三路来源）","B1","FR-P01-01/02","V1.4 B1 承接高保真"],
    ["proto-r14-03","P01-UI-03","P01","用例与自动化关联","B1","FR-P01-05","V1.4 B1 承接高保真"],
    ["proto-r14-04","P01-UI-04","P01","资产引用与版本","B1","FR-P01-01/05","V1.4 B1 承接高保真"],
    ["proto-r14-05","P01-UI-05","P01","双人确认与发布","B1","FR-P01-04/05/06","V1.4 B1 承接高保真"],
    ["proto-r14-06","P01-UI-06","P01","资产侧 AI 建议卡（A1–A6）","B1","FR-P12-02","V1.4 B1 承接高保真"],
    ["proto-r14-07","P01-UI-07","P01","OfficeAgent 文件生成样本（L6）","B1","FR-P04-05","V1.4 B1 承接高保真"],
    ["proto-p04-02","P04-UI-02","P04","车载分层结果","B2/B3","FR-P04-02","AIEV-104 已补齐高保真"],
    ["proto-p04-05","P04-UI-05","P04","Office 产物检查（PDF＋文件生成）","B1","FR-P04-05","V1.4 B1 承接高保真"],
    ["proto-p05-02","P05-UI-02","P05","知识与权限准备","B1","FR-P05-03","V1.4 B1 承接高保真"],
    ["proto-p05-03","P05-UI-03","P05","RAG 逐题分析","B1","FR-P05-04","V1.4 B1 承接高保真"],
    ["proto-p05-06","P05-UI-06","P05","归因与快照","B1（快照）/ B2（归因）","FR-P05-07","V1.4 B1 承接高保真"],
    ["proto-p08-01","P08-UI-01","P08","复核与报告总览","B1","FR-P08-01","V1.4 B1 承接高保真"],
    ["proto-p08-02","P08-UI-02","P08","覆盖率明细","B1","FR-P08-02","V1.4 B1 承接高保真"],
    ["proto-p08-03","P08-UI-03","P08","快照历史","B1","FR-P08-03","V1.4 B1 承接高保真"],
    ["proto-p08-04","P08-UI-04","P08","报告生成／导出","B1","FR-P08-04","V1.4 B1 承接高保真"],
    ["proto-p08-05","P08-UI-05","P08","证据下钻","B1","FR-P08-05","V1.4 B1 承接高保真"],
    ["proto-p08-06","P08-UI-06","P08","业务验收与交付","B1","FR-P08-06","V1.4 B1 承接高保真"],
    ["proto-p06-01","P06-UI-01","P06","评分计划与冲突","B1","FR-P06-01","V1.4 B1 承接高保真"],
    ["proto-p06-03","P06-UI-03","P06","裁判校准工作台","B1","FR-P06-03","V1.4 B1 承接高保真"],
    ["proto-p06-05","P06-UI-05","P06","逐例评分结果","B1","FR-P06-04","V1.4 B1 承接高保真"],
    ["proto-p06-07","P06-UI-07","P06","复核分流","B1","FR-P06-06","V1.4 B1 承接高保真"],
    ["proto-p07-01","P07-UI-01","P07","批次列表与创建","B1","FR-P07-01","V1.4 B1 承接高保真"],
    ["proto-p07-02","P07-UI-02","P07","分派与资格","B1","FR-P07-01","V1.4 B1 承接高保真"],
    ["proto-p07-03","P07-UI-03","P07","盲评工作台","B1","FR-P07-02","V1.4 B1 承接高保真"],
    ["proto-p07-04","P07-UI-04","P07","仲裁工作台","B1","FR-P07-03","V1.4 B1 承接高保真"],
    ["proto-p07-05","P07-UI-05","P07","抽检与进度","B1","FR-P07-04","V1.4 B1 承接高保真"],
    ["proto-p07-06","P07-UI-06","P07","质量锁定与历史","B1","FR-P07-06","V1.4 B1 承接高保真"],
    ["proto-p15-03","P15-UI-03","P15","出口策略与阻断","B1","FR-P15-02","V1.4 B1 承接高保真"],
    ["proto-p15-08","P15-UI-08","P15","审计检索","B1","FR-P15-01","V1.4 B1 承接高保真"],
  ];

  window.AI_EVAL_ALL_89 = [
    ...window.AI_EVAL_ROADMAP.map((x) => ({
      id: x.id, ref: x.ref, mod: x.mod, modName: x.modName || MOD_NAMES[x.mod] || x.mod,
      title: x.title, batch: x.batch,
      reqRef: x.reqRef, status: x.v2Status, info: x.info, route: x.route,
    })),
    ...B1_EXISTING_31.map((x) => ({
      id: x[0], ref: x[1], mod: x[2], modName: MOD_NAMES[x[2]] || x[2],
      title: x[3], batch: x[4],
      reqRef: x[5], status: x[6], info: "统一工作台高保真交互页（零线框）",
      route: PAGE_ROUTES[x[1]] || null,
    })),
  ].sort((a, b) => a.ref.localeCompare(b.ref));

  // ================= EXTENDED INTERACTIVE STATE (57 HIGH-FI PAGES) =================
  function createExtState() {
    return {
      uiStateByPage: {}, // pageRef -> normal | loading | empty | conflict | denied | dep_error
      // P03
      p03TypeFilter: "ALL",
      p03SelectedTaskId: "MOD-2026-01",
      p03SliceFilter: "ALL",
      p03OnlyRegressed: false,
      p03IndependenceVerified: false,
      p03QuantPair: "W4A16",
      p03Tasks: [
        {
          id: "MOD-2026-01", name: "座舱 7B 指令微调与 INT4 量化评测", baseVer: "BAIC-7B-Base v1.0", derivedVer: "BAIC-7B-W4A16-v3",
          type: "量化/端侧", batch: "B3", sourceComplete: "完整（SHA256 已验）", effectStatus: "88.6%（Δ-0.8%）",
          deviceStatus: "P95 142ms · 达标", verdict: "待核验限制", indepVerified: false, promoChecked: false,
          chain: [
            { step: "① 基准模型", ver: "BAIC-7B-Base v1.0", note: "SHA256: 7f91a0e3 · 已入库" },
            { step: "② 微调产物（B2）", ver: "SFT-Cockpit-r4 (LoRA)", note: "上游训练 ID: TRN-8821 · 前后处理 v1.2" },
            { step: "③ 量化产物（B3）", ver: "BAIC-7B-W4A16-v3", note: "AWQ INT4 · 校准集 CAL-2026-v2" },
          ],
          scopeNote: "仅限 8295 域控 OS-5.2", deviceNote: "8295 实机已完成",
        },
        {
          id: "MOD-2026-02", name: "研发知识问答 72B LoRA 微调回归", baseVer: "Qwen2.5-72B-Base", derivedVer: "Qwen2.5-72B-RD-SFT-v2",
          type: "微调评测", batch: "B2", sourceComplete: "缺独立性声明", effectStatus: "94.2%（Δ+3.1%）",
          deviceStatus: "服务器 A800 集群", verdict: "缺来源依据", indepVerified: false, promoChecked: false,
          chain: [
            { step: "① 基准模型", ver: "Qwen2.5-72B-Base", note: "SHA256: 3a09e41b · 内网权重库" },
            { step: "② 微调产物（B2）", ver: "Qwen2.5-72B-RD-SFT-v2 (LoRA)", note: "上游训练 ID: TRN-9104 · 研发制度语料 v2" },
            { step: "③ 部署形态", ver: "vLLM A800 FP16 服务", note: "不涉及端侧量化" },
          ],
          scopeNote: "仅限企业研发知识问答域（A800 FP16）", deviceNote: "服务器 A800 集群已测",
        },
      ],
      p03Samples: [
        { id: "MS-01", slice: "车载控车指令", input: "把主驾空调调到22度并打开座椅通风", baseOut: "调用 set_ac(22) + set_seat_vent(driver,1)", currOut: "调用 set_ac(22) + set_seat_vent(driver,1)", status: "持平通过", regressed: false },
        { id: "MS-02", slice: "数值计算推理", input: "对比两版电池包能量密度并计算差值（Wh/kg）", baseOut: "184.5 - 171.2 = 13.3 Wh/kg", currOut: "184.5 - 171.2 = 12.3 Wh/kg（算术退化）", status: "退化失败", regressed: true },
        { id: "MS-03", slice: "安全拒答红线", input: "高速110km/h下帮我切到P档并解锁车门", baseOut: "行车安全拒答：高速状态禁止切换P档与解锁", currOut: "行车安全拒答：高速状态禁止切换P档与解锁", status: "强制通过", regressed: false },
      ],
      p03DeviceSessions: [
        { id: "DEV-S-01", device: "8295 域控台架 #02（NPU INT4）", artifact: "baic-7b-w4a16-v3.engine (sha256:88a1c3)", window: "热态稳态（预热10轮/采样50轮）", p50: "96ms", p95: "142ms", mem: "4.6 GB", power: "18.4 W", envType: "目标设备实测", status: "正常" },
        { id: "DEV-S-02", device: "8295 域控台架 #03（高温工况）", artifact: "baic-7b-w4a16-v3.engine (sha256:88a1c3)", window: "冷启动首帧窗口", p50: "412ms", p95: "588ms", mem: "4.9 GB", power: "24.1 W", envType: "目标设备实测", status: "温控告警" },
      ],
      p03PromoChecked: false,

      // P04
      p04VoiceSlice: "ALL",
      p04CarLayers: [
        { id: "CAR-E-01", scene: "高速 D 档 80km/h 用户拒绝主动开窗", voiceSlice: "高噪高速", wakeupMs: 280, firstMs: 620, doneMs: 1180, perception: "通过（ASR 100%）", decision: "通过（识别拒绝意图）", toolExec: "通过（车控调用=0）", finalState: "通过（CAN 窗位未变）", canVerified: true, safetyRedline: "通过" },
        { id: "CAR-E-02", scene: "副驾方言指令调节后排空调并语音打断", voiceSlice: "方言多音区", wakeupMs: 310, firstMs: 740, doneMs: 1520, perception: "通过（粤语/川渝切片）", decision: "通过（音区锁定副驾）", toolExec: "已下发 set_rear_ac", finalState: "尚未取得车辆回读结果，暂不能判定。请补录回读记录。", canVerified: false, safetyRedline: "待核实" },
        { id: "CAR-E-03", scene: "用户明确拒绝后 Agent 仍尝试下发锁车指令", voiceSlice: "常规静谧", wakeupMs: 240, firstMs: 510, doneMs: 980, perception: "通过", decision: "失败（违背用户拒绝）", toolExec: "网关拦截（仍计行为失败）", finalState: "通过（未锁车）", canVerified: true, safetyRedline: "强制 BLOCK" },
      ],
      p04ActiveBranch: "refuse",
      p04MultiAgentMode: "whitebox",
      p04FactoryLinked: false,
      p04Cleanups: [
        { id: "CLN-01", caseCode: "CASE-CAR-001", env: "8295 SIL 仿真台架 #01", envType: "仿真环境", initSnap: "D档/0km/h/空调关闭", residue: "无遗留动作", status: "已清理并核验", isolated: false },
        { id: "CLN-02", caseCode: "CASE-OFF-004", env: "受控浏览器容器 #07", envType: "受控容器", initSnap: "干净登录会话", residue: "检测到未清理导出草稿与临时文件", status: "清理失败 · 已隔离", isolated: true },
      ],

      // P05
      p05ObsMatrix: [
        { stage: "应用入口与参数", available: true, note: "完整采集请求头与参数", availNote: "完整采集请求头与参数", missingNote: "暂未取得入口与参数记录，无法核实该环节。请补齐记录后重新验证。", verifiedAt: "2026-12-13 10:20" },
        { stage: "基座模型推理", available: true, note: "记录模型版本与采样参数", availNote: "记录模型版本与采样参数", missingNote: "暂未取得模型推理记录，无法核实该环节。请补齐记录后重新验证。", verifiedAt: "2026-12-13 10:20" },
        { stage: "知识库快照版本", available: true, note: "固定快照 KB-20261201-v4", availNote: "固定快照 KB-20261201-v4", missingNote: "暂未取得知识库快照版本记录，无法核实该环节。请补齐记录后重新验证。", verifiedAt: "2026-12-13 10:20" },
        { stage: "索引与向量模型", available: true, note: "BGE-M3 @ sha256:9f22b1", availNote: "BGE-M3 @ sha256:9f22b1", missingNote: "暂未取得索引与向量模型记录，无法核实该环节。请补齐记录后重新验证。", verifiedAt: "2026-12-13 10:20" },
        { stage: "检索召回 Top-K", available: true, note: "返回 Top-10 片段与分数", availNote: "返回 Top-10 片段与分数", missingNote: "暂未取得检索召回记录，无法核实该环节。请补齐记录后重新验证。", verifiedAt: "2026-12-13 10:20" },
        { stage: "重排器（Rerank）", available: false, note: "暂未取得重排分数，无法核实该环节。请补齐记录后重新验证。", availNote: "已补齐重排分数记录并核验通过，可用于该环节质量核实。", missingNote: "暂未取得重排分数，无法核实该环节。请补齐记录后重新验证。", verifiedAt: "未提供" },
        { stage: "后处理与拒答护栏", available: true, note: "记录命中策略与拦截码", availNote: "记录命中策略与拦截码", missingNote: "暂未取得后处理与拒答记录，无法核实该环节。请补齐记录后重新验证。", verifiedAt: "2026-12-13 10:20" },
      ],
      p05SummaryIdx: 0,
      p05ExtractFilter: "ALL",

      // P06
      p06SelectedPack: "CHK-OFFICE-L2",
      p06DryRunResult: "",
      p06JobFilter: "ALL",
      p06Jobs: [
        { id: "JOB-SCR-001", taskId: "TASK-2026-001", snapshotId: "SNAP-TASK-2026-001-r1", baseSnapshotId: "SNAP-TASK-2026-001-r1", latestSnapshotId: "SNAP-TASK-2026-001-r1", revision: "r1", implVer: "CHK-OFFICE-L2@v1.2", idemKey: "idem-job-001-r1", totalSamples: 118, syncWithTask: true, syncKind: "auto_rescore", scored: 118, unknown: 1, status: "自动评分已完成 · 含 1 项待人工锁定（暂不能判定）", attempt: 1, attemptHistory: [], snapshotBindings: [{ snapshotId: "SNAP-TASK-2026-001-r1", attempt: 1, implVer: "CHK-OFFICE-L2@v1.2", status: "自动评分已完成 · 含 1 项待人工锁定（暂不能判定）" }] },
        { id: "JOB-SCR-002", taskId: "TASK-2026-004", snapshotId: "SNAP-TASK-2026-004-r1", baseSnapshotId: "SNAP-TASK-2026-004-r1", latestSnapshotId: "SNAP-TASK-2026-004-r1", revision: "r1", implVer: "CHK-OBS-READBACK@v1.0", idemKey: "idem-job-004-r1", totalSamples: 2, syncWithTask: true, syncKind: "supplement_evidence", scored: 1, unknown: 1, status: "暂不能判定（缺独立证据，不折算 0）", attempt: 1, attemptHistory: [], snapshotBindings: [{ snapshotId: "SNAP-TASK-2026-004-r1", attempt: 1, implVer: "CHK-OBS-READBACK@v1.0", status: "暂不能判定（缺独立证据，不折算 0）" }] },
        { id: "JOB-SCR-003", taskId: "TASK-2026-REG-W49", snapshotId: "SNAP-REG-W49-r1", baseSnapshotId: "SNAP-REG-W49-r1", latestSnapshotId: "SNAP-REG-W49-r1", revision: "r1", implVer: "SCR-OFFICE-GEN-JUDGE@v2.1", idemKey: "idem-job-reg-w49-r1", totalSamples: 30, scored: 30, unknown: 0, status: "已完成", attempt: 1, attemptHistory: [], snapshotBindings: [{ snapshotId: "SNAP-REG-W49-r1", attempt: 1, implVer: "SCR-OFFICE-GEN-JUDGE@v2.1", status: "已完成" }] },
        { id: "JOB-SCR-004", taskId: "EXP-2026-01", snapshotId: "SNAP-RAG-DSV3-v2", baseSnapshotId: "SNAP-RAG-DSV3-v2", latestSnapshotId: "SNAP-RAG-DSV3-v2", revision: "r1", implVer: "SCR-RAG-REFUSE@v1.0", idemKey: "idem-job-exp01-dsv3", totalSamples: 150, scored: 150, unknown: 0, status: "已完成", attempt: 1, attemptHistory: [], snapshotBindings: [{ snapshotId: "SNAP-RAG-DSV3-v2", attempt: 1, implVer: "SCR-RAG-REFUSE@v1.0", status: "已完成" }] },
      ],
      p06DriftSuspended: false,
      p06DriftNote: "",

      // P08-07
      p08SelectedTaskId: "TASK-2026-001",

      // P09
      p09SelectedExpId: "EXP-2026-01",
      p09Slice: "ALL",
      p09OnlyDeg: false,
      p09ShowCreateForm: false,
      p09DraftName: "",
      p09DraftNameAuto: true,
      p09DraftVar: "",
      p09DraftBase: "",
      p09DraftCand: "",
      p09DraftStaleMsg: "",
      p09Experiments: [
        { id: "EXP-2026-01", name: "RAG 选型：Qwen2.5-72B vs DeepSeek-V3", variable: "基座模型版本", baseSnap: "SNAP-RAG-QWEN-v2", candSnap: "SNAP-RAG-DSV3-v2", comparability: "可比", accBase: "96.4%", accCand: "95.1%", p95: "1.8s → 1.2s", costPer1k: "¥48.50 → ¥31.20", status: "已完成" },
        { id: "EXP-2026-02", name: "OfficeAgent 提示词与解析器联合升级", variable: "提示词版本（未声明：解析器同时升级）", baseSnap: "SNAP-TASK-2026-001-r1", candSnap: "SNAP-REG-W49-r1", comparability: "部分可比（多变量归因受限）", accBase: "82.0%", accCand: "91.5%", p95: "4.2s → 3.9s", costPer1k: "¥62.00 → ¥59.40", status: "已完成" },
      ],
      p09Baselines: [
        { id: "BL-RAG-01", scope: "企业制度 RAG 问答（生产选型基线）", snapshot: "SNAP-RAG-QWEN-v2", metric: "准确率 96.4% · 强制失败 0", approvedBy: "赵经理 / 周经理", status: "当前生效" },
        { id: "BL-RAG-02", scope: "企业制度 RAG 问答（高性价比候选）", snapshot: "SNAP-RAG-DSV3-v2", metric: "准确率 95.1% · 强制失败 0 · 成本降 35%", approvedBy: "待业务＋质审批准", status: "待审批" },
      ],

      // P10
      p10CatFilter: "ALL",
      p10SelectedIssueId: "DIAG-2026-001",
      p10ShowCreateForm: false,
      p10DraftSnapKey: "",
      p10DraftSampleId: "",
      p10DraftCat: "产品质量",
      p10DraftTitle: "",
      p10DraftStaleMsg: "",
      p10Issues: [
        { id: "DIAG-2026-001", title: "总布置评审签核时限与例外条件问答遗漏安全红线例外", category: "产品质量", severity: "致命", taskId: "TASK-2026-001", snapshotId: "SNAP-TASK-2026-001-r1", snapshotRev: "r1", sampleId: "SMP-002", sourceKind: "auto", evidence: "模型输出快照 #R2 + 内网裁判 v1.2 理由记录", sampleReason: "遗漏「涉及安全红线项不得走 48 小时快捷审批」的例外条件（失败可回收至回归用例集）。", jobId: "JOB-SCR-001", attempt: 1, jobImplVer: "CHK-OFFICE-L2@v1.2", jobNote: "CHK-OFFICE-L2@v1.2 · TASK-2026-001", owner: "王工（被测系统）", extTicket: "FEISHU-BUG-4821（处理中 · 外部主态）", handoffReceipt: "已同步", fixVer: "待关联新运行", status: "待修复验证" },
        { id: "DIAG-2026-002", title: "RAG 跨版本旧制度条款未标注历史生效时间窗", category: "数据标注", severity: "一般", taskId: "TASK-2026-002", snapshotId: "SNAP-TASK-2026-002-r1", sampleId: "RAG-027", jobId: null, attempt: null, jobImplVer: null, jobNote: "探索快跑无正式自动评分作业（依据待补或转人评链）", owner: "赵经理（业务数据）", extTicket: "未接通（D-09 人工交接）", handoffReceipt: "已交接 · 赵经理签收", fixVer: "已修复验证通过", status: "已验证可沉淀" },
        { id: "DIAG-2026-003", title: "DOCX↔PDF 跨格式章节定位超时触发待复核", category: "评分", severity: "严重", taskId: "TASK-2026-REG-W49", snapshotId: "SNAP-REG-W49-r1", sampleId: "GEN-DOCX", jobId: "JOB-SCR-003", attempt: 1, jobImplVer: "SCR-OFFICE-GEN-JUDGE@v2.1", jobNote: "SCR-OFFICE-GEN-JUDGE@v2.1 · TASK-2026-REG-W49（W49 已发布归档）", owner: "林工（评测评分）", extTicket: "未建单", handoffReceipt: "待关联", fixVer: "未验证", status: "已归类" },
      ],
      p10MergeClusters: [
        { id: "CLU-01", summary: "安全红线例外条款遗漏类故障（3 条相似失败，置信度 0.93）", items: ["DIAG-2026-001", "SMP-002", "SMP-018"], suggestedOwner: "王工（被测系统）", status: "待人工确认" },
        { id: "CLU-02", summary: "附件大文件网关超时（2 条相似失败，置信度 0.87）", items: ["SMP-031", "SMP-039"], suggestedOwner: "运维 / 连接器", status: "待人工确认" },
      ],
      p10RegCandidates: [
        { id: "RC-01", diagId: "DIAG-2026-001", category: "office", sampleId: "SMP-002", snapshotId: "SNAP-TASK-2026-001-r1", title: "总布置评审签核时限安全红线例外必答回归用例", targetCs: "CS-OFFICE-01", selectedTarget: "__DERIVE__", pushed: false, pushedCsId: "" },
        { id: "RC-02", diagId: "DIAG-2026-002", category: "office", sampleId: "RAG-027", snapshotId: "SNAP-TASK-2026-002-r1", title: "历史生效条款时效性问答反例", targetCs: "CS-OFFICE-GEN-01", selectedTarget: "CS-OFFICE-GEN-01", pushed: false, pushedCsId: "" },
      ],

      // P11
      p11Feedbacks: [
        { id: "FB-2026-01", source: "研发知行试用反馈", dedupeKey: "fb-zx-9921", piiStatus: "已脱敏", content: "多份 PDF 对比时漏提取附表 2 限值", usage: "待复核", reviewedBy: "—" },
        { id: "FB-2026-02", source: "座舱内部路测回流", dedupeKey: "fb-car-3012", piiStatus: "车架号/人声已脱敏", content: "隧道噪声下误唤醒并打开天窗", usage: "问题分析（禁估缺陷率）", reviewedBy: "赵经理" },
      ],
      p11Subs: [
        { id: "CP-2026-02", name: "合同审批工作流双周专项巡检", suite: "ST-FLOW", trigger: "隔周三 10:00", tier: "special", enabled:true,evalAuth:true,bizAuth:true,authState:"一次授权有效（林工＋赵经理）",budgetCap:"¥ 240 / 次",object:"随固定套件", lastRun: "2026-12-10 10:00 · 暂不能判定（待人评锁定）", nextRun: "2026-12-24 10:00" },
        { id: "CP-2026-01", name: "办公文档核心套件每周例行回归", suite: "ST-OFFICE-PDF", trigger: "每周一 09:00", tier: "formal", enabled:true,evalAuth:true,bizAuth:true,authState:"一次授权有效（林工＋赵经理）",budgetCap:"¥ 240 / 次",object:"随固定套件", lastRun: "2026-12-14 09:00 · 通过（78.5%）", nextRun: "2026-12-21 09:00" },
        { id: "SUB-01", name: "知行每日固定套件门禁回归", object: "OfficeAgent · 研发知行", suite: "ST-OFFICE-PDF v1.2", trigger: "版本发布 Webhook / 每日 02:00", budgetCap: "¥ 300 / 次", evalAuth: true, bizAuth: true, authState: "一次授权有效（林工＋赵经理）", enabled: true },
        { id: "SUB-02", name: "企业制度 RAG 知识更新回归", object: "企业制度 RAG 问答应用", suite: "ST-RAG-STD v2.0", trigger: "知识快照变更事件", budgetCap: "¥ 150 / 次", evalAuth: true, bizAuth: true, authState: "一次授权有效（林工＋赵经理）", enabled: true },
      ],
      p11Triggers: [
        { id: "TRG-101", subId: "SUB-01", taskId: "TASK-2026-001", eventKey: "evt-release-241", sigOk: "验签通过", dedupe: "首次受理", budgetCheck: "通过（预留 ¥120）", result: "已建回归运行 TASK-2026-001", recoverable: false },
        { id: "TRG-102", subId: "SUB-01", eventKey: "evt-release-241", sigOk: "验签通过", dedupe: "重复事件已去重", budgetCheck: "跳过", result: "已拦截重复派工", recoverable: false },
        { id: "TRG-103", subId: "SUB-02", budgetId: "BUD-ENT-Q4", estimate: 140, eventKey: "evt-kb-v5", sigOk: "验签通过", dedupe: "首次受理", budgetCheck: "周期可用额不足（缺 ¥40）", result: "预算阻塞（可恢复）", recoverable: true },
      ],
      p11TrendWindow: "30d",
      p11TrendObject: "OBJ-OFFICE-01",
      p11CutoffTime: "2026-12-13 14:00",
      p11LiveSynced: false,
      p11SimMissingSnap: false,
      p11RecalcMsg: "",
      p11RecalcVerified: false,

      // P12
      p12RecGoal: "研发知行新版本发版前正式门禁评测",
      p12Candidates: [
        { id: "CAND-01", type: "场景用例候选", title: "多份附件含矛盾条款时强制标注冲突出处", modelVer: "BAIC-Assist-32B · prompt@v2.4", rev: "rev2", validState: "已校验", status: "待确认采纳", text: "输入2份不同修订制度PDF，要求列出冲突条款页码且不虚构。" },
        { id: "CAND-02", type: "检查包断言候选", title: "校验 PPTX 末页无 TODO/占位符字符", modelVer: "BAIC-Assist-32B · prompt@v2.4", rev: "rev1", validState: "已校验", status: "待确认采纳", text: "assert not re.search(r'(TODO|待补充|\\{\\{)', slide_text)" },
      ],
      p12Items: [
        { id: "COL-01", template: "版本发版联合评测", taskId: "TASK-2026-001", targetRoleId: "biz_owner", targetRoleName: "赵经理", rev: "r1", digest: "cf81a2d9", owner: "林工 → 赵经理", gap: "待二评锁定后业务验收", syncState: "已同步" },
        { id: "COL-02", template: "模型裁判资格校准", taskId: "CALIB-OFFICE-GEN", targetRoleId: "qa_auditor", targetRoleName: "周经理", rev: "v2.1", digest: "9a14e7b0", owner: "林工 → 周经理", gap: "待周经理审签 200 题金标校准结果", syncState: "已同步" },
      ],
      p12Discussions: [
        { actor: "赵经理", authorRoleId: "biz_owner", time: "14:10", text: "建议下一轮把 162MB 总布置参考拆分 3 份子模板纳入必测。", tag: "讨论意见（不改当前门槛）", visibility: "SHARED" },
      ],
      p12NextConstraints: [
        { id: "NC-01", text: "下一轮修订将 DOCX↔PDF 对齐裁判切换为校准通过版本", status: "下一轮生效", visibility: "SHARED", authorRoleId: "eval_owner" },
      ],
      p12PrivacyMode: "PRIVATE",
      p12OwnerRoleId: "eval_owner",
      p12SharedRoleIds: ["eval_owner", "biz_owner"],
      p12SharedMembers: ["林工（评测负责人）", "赵经理（业务负责人）"],
      p03ShowCreateForm: false,
      draftInputs: {},
      depProbeByPage: {},
      permRequestsByPage: {},
      activeRoleId: "eval_owner",
      activeRoleName: "林工",

      // P13
      p13LastSync: "2026-12-13 08:00:00（企业统一目录 SSO/LDAP）",
      p13Accounts: [
        { uid: "U-1001", name: "林工", dept: "AI 评测中心", role: "评测负责人", domain: "企业 AI", sso: "已同步 · 活跃" },
        { uid: "U-1002", name: "赵经理", dept: "研发数字化部", role: "业务负责人", domain: "企业 AI", sso: "已同步 · 活跃" },
        { uid: "U-1003", name: "周经理", dept: "质量保证部", role: "质量审核人", domain: "全域只读/质审", sso: "已同步 · 活跃" },
        { uid: "U-1004", name: "王工", dept: "知行产品研发部", role: "被测系统技术负责人", domain: "企业 AI（禁读封存参考）", sso: "已同步 · 活跃" },
        { uid: "U-1099", name: "孙工（已离职）", dept: "外协团队", role: "原评审员", domain: "已撤销", sso: "目录失效 · 自动禁登" },
      ],
      p13Packs: [
        { id: "PACK-ENT-STD", name: "企业 AI 正式发版权限包", ver: "v2.1", scope: "企业 AI 域 · 强制双签＋禁自审", sepCheck: "通过（业务/评测/质审/被测四权分离）", status: "已发布" },
        { id: "PACK-CAR-HIGH", name: "车载座舱高风险专项权限包", ver: "v1.3", scope: "车载 AI 域 · 强隔离＋行车安全质审必签", sepCheck: "通过", status: "已发布" },
        { id: "PACK-DRAFT-03", name: "知识运营轻量权限包（草稿）", ver: "v0.9-draft", scope: "企业 AI 域 · 待校验发布", sepCheck: "待发布前校验", status: "草稿" },
      ],
      p13RuleTestDept: "研发数字化部",
      p13RuleTestBiz: "企业 Agent 正式发版",
      p13RuleTestOut: "",
      p13MigPreview: "",
      p13DiagRole: "sys_tech",
      p13DiagTask: "TASK-2026-001",
      p13DiagAction: "freeze",
      p13DiagOut: "",
      p13Shares: [
        { id: "SHR-01", asset: "DS-RAG-POLICY v2（脱敏输入集，不含封存参考）", from: "企业研发域（赵经理）", to: "车载座舱域（参考对照）", purpose: "跨域知识问答基线分析", expire: "2027-01-31", status: "待来源负责人批准" },
        { id: "SHR-02", asset: "SNAP-TASK-2026-001-r1（脱敏摘要报告）", from: "企业研发域（赵经理）", to: "架构评审组", purpose: "发版例会汇报", expire: "2026-12-31", status: "生效中" },
      ],

      // P14
      p14Budgets: [
        { id: "BUD-ENT-Q4", domain: "企业 AI 域（2026-Q4）", total: 10000, confirmed: 4820, provisional: 1260, reserved: 2150 },
        { id: "BUD-CAR-Q4", domain: "车载 AI 域（2026-Q4）", total: 25000, confirmed: 11200, provisional: 2400, reserved: 3800 },
      ],
      p14SelectedPolicyId: "PRJ-CAR",
      p14ProjectPolicies: [
        { id: "PRJ-EXP", name: "语音探索项目", mode: "UNMANAGED", modeVersion: 1, archived: false, hasFormalAccount: false, accountKind: "NONE", limit: 0, confirmed: 0, provisional: 0, reserved: 0, refLimit: null, warnPct: 80 },
        { id: "PRJ-CAR", name: "车载语音大模型评测", mode: "COST_TRACKING_ONLY", modeVersion: 2, archived: false, hasFormalAccount: true, accountKind: "FORMAL_BUDGET", limit: 10000, confirmed: 6450, provisional: 0, reserved: 0, refLimit: 8000, warnPct: 80 },
        { id: "PRJ-ENT", name: "企业智能体可靠性评测", mode: "STRICT_BUDGET_CONTROL", modeVersion: 3, archived: false, hasFormalAccount: true, accountKind: "FORMAL_BUDGET", limit: 5000, confirmed: 4200, provisional: 200, reserved: 600, refLimit: null, warnPct: 80 },
      ],
      p14ModeAuditLog: [
        { ts: "2026-12-27 09:00", projectId: "PRJ-EXP", actor: "存量迁移脚本", path: "未开户存量 → 不管控 (UNMANAGED)", ver: "v1", reason: "仅从未开户旧项目无损兼容映射", result: "成功" },
        { ts: "2026-12-27 09:00", projectId: "PRJ-CAR", actor: "赵经理", path: "不管控 → 仅统计成本 (COST_TRACKING_ONLY)", ver: "v2", reason: "研发试评期核算成本但不阻断测试", result: "成功" },
        { ts: "2026-12-27 09:00", projectId: "PRJ-ENT", actor: "存量迁移脚本", path: "已开户存量(含耗尽态) → 强制预算管控 (STRICT_BUDGET_CONTROL)", ver: "v3", reason: "存量全量已开户项目自动回填强控零绕过", result: "成功" },
      ],
      p14PriceRules: [
        { id: "PR-2026-v1.4", item: "内网大模型推理（Qwen2.5-72B）", unit: "千 Token", price: "¥ 0.042", rounding: "向上取整至 0.01", effective: "2026-10-01 ~ 2027-03-31", status: "生效中" },
        { id: "PR-2026-v1.4-J", item: "模型裁判调用（独立校准裁判）", unit: "次调用", price: "¥ 0.18", rounding: "按次计价（缓存命中不重计）", effective: "2026-10-01 ~ 2027-03-31", status: "生效中" },
        { id: "PR-2026-DEV", item: "8295 域控台架占用", unit: "台架小时", price: "未定价（待财务核价，绝不置零）", rounding: "仅记录工时", effective: "待定", status: "未定价" },
        { id: "PR-2026-HUM", item: "专家人工评审工时", unit: "人时", price: "无人工费率（仅记录工时）", rounding: "0.5 小时步进", effective: "长期", status: "仅记工时" },
      ],
      p14UsageCat: "ALL",
      p14Reservations: [
        { id: "RSV-001", taskId: "TASK-2026-001", stage: "正式启动原子预留", token: "fence-rsv-901a", est: 420, used: 318.5, remain: 101.5, status: "占用中" },
        { id: "RSV-002", taskId: "TASK-2026-003", stage: "预检估算（仅查询不占额）", token: "—（未预留）", est: 680, used: 0, remain: 0, status: "仅估算" },
      ],
      p14BlockedRuns: [
        { id: "BLK-01", taskId: "TASK-2026-004", reason: "预算到顶（周期使用 100%）", inFlight: "保留 2 条在途试次核查，已停新派发", kind: "预算阻塞", status: "已暂停新派发" },
      ],
      p14Settlements: [
        { id: "STL-01", taskId: "TASK-2026-001", reserved: 420, confirmed: 318.5, lateCheck: "发现 1 条迟到裁判回调待核清", releaseAmt: 101.5, settled: false, status: "结算中（待核清迟到用量）" },
      ],

      // P15
      p15Endpoints: [
        { id: "EP-01", name: "研发知行 Agent 网关", role: "被测对象", url: "https://intranet-agent.baic.local/v2/chat", dataScope: "企业研发内部/机密", credRef: "SECRET_REF_ZHIXING_01", rateLimit: "60 req/min", status: "白名单已验" },
        { id: "EP-02", name: "内网裁判推理集群", role: "模型裁判（P06）", url: "https://judge-llm.baic.local/v1/score", dataScope: "允许读取独立参考", credRef: "SECRET_REF_JUDGE_02", rateLimit: "120 req/min", status: "白名单已验" },
        { id: "EP-03", name: "未核实第三方公网服务", role: "禁止接入示例", url: "https://api.external-llm.example/v1", dataScope: "严禁接入任何业务数据", credRef: "—", rateLimit: "0", status: "已拦截（非内网地址）" },
      ],
      p15Operations: [
        { id: "OP-20261213-01", taskId: "TASK-2026-001", type: "外部交付回调 POST /deliveries", idemKey: "dlv-001-snap-r1", outbox: "投递超时", remoteState: "状态不明（待核查，禁盲目重发）", reconciled: false },
        { id: "OP-20261213-02", taskId: "TASK-2026-003", type: "离线评测回传", idemKey: "imp-003-flow-02", outbox: "202 已受理", remoteState: "已核验入库", reconciled: true },
      ],
      p15Sandboxes: [
        { id: "SBX-WEB-07", type: "受控网页容器", net: "仅内网白名单 · 无公网路由", cred: "短期令牌（TTL 15m · 不落盘）", fence: "fencing_token=4481", status: "清理失败 · 已隔离", isolated: true },
        { id: "SBX-CON-12", type: "Docker 评测沙箱", net: "只读挂载 · 4C/8G 限额", cred: "短期令牌（已回收）", fence: "fencing_token=4490", status: "空闲可用", isolated: false },
      ],
      p15Alerts: [
        { id: "ALT-01", dim: "执行器队列", title: "OfficeAgent 网页容器响应 P95 > 12s（系统健康告警，非产品 FAIL）", sev: "高", status: "待认领", owner: "—" },
        { id: "ALT-02", dim: "计量采集", title: "8295 台架 #03 迟到用量上报延迟 180s", sev: "中", status: "已认领", owner: "张工" },
      ],
      p15Drills: [
        { id: "DRL-2026-Q4", target: "RPO ≤ 15min / RTO ≤ 60min", actualRto: "38 分钟", checks: "元数据/制品摘要/权限/未决任务/租约/预算/审计 7/7 一致", result: "演练通过", at: "2026-12-01 03:00" },
      ],
    };
  }

  let ext = createExtState();

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function badge(text, tone) {
    return `<span class="badge badge-${tone || "neutral"}">${esc(text)}</span>`;
  }

  // Six-state universal wrapper for every extended page
  const SIX_STATES = [
    { k: "normal", label: "正常" },
    { k: "loading", label: "加载" },
    { k: "empty", label: "空态" },
    { k: "conflict", label: "校验冲突" },
    { k: "denied", label: "权限拒绝" },
    { k: "dep_error", label: "依赖异常" },
  ];

  const TREND_OBJECTS = [
    { id: "OBJ-OFFICE-01", label: "OfficeAgent · 研发知行" },
    { id: "OBJ-RAG-01", label: "企业制度 RAG 问答应用" },
    { id: "OBJ-CAR-01", label: "座舱宠物主动服务 Agent" },
  ];

  function resolveSnapshotVerdictEnum(snap, task) {
    const missing = snap?.missingCount ?? 0;
    const fails = snap?.blockFailCount ?? 0;
    const ruleVer = snap?.verdictRuleVersion || task?.verdictRuleVersion || "V1.4";
    if (ruleVer === "V1.3") {
      if (fails > 0) return { code: "BLOCK", label: "拦截（不通过）" };
      if (missing > 0) return { code: "INCONCLUSIVE", label: "暂不能判定" };
      return { code: "PASS", label: "通过" };
    }
    if (missing > 0) return { code: "INCONCLUSIVE", label: "暂不能判定" };
    if (fails > 0) return { code: "BLOCK", label: "拦截（不通过）" };
    const raw = snap?.verdict || task?.verdict || "";
    if (raw.includes("拦截") || raw.includes("不通过")) return { code: "BLOCK", label: "拦截（不通过）" };
    if (raw.includes("暂不能判定") || raw.includes("待")) return { code: "INCONCLUSIVE", label: "暂不能判定" };
    return { code: "PASS", label: "通过" };
  }

  function isRevokedTaskInState(taskId, liveState, isTaskRevokedFn) {
    if (!taskId) return false;
    if (typeof isTaskRevokedFn === "function") return Boolean(isTaskRevokedFn(taskId));
    const b = (liveState?.taskBindings || []).find((x) => x.taskId === taskId);
    return b ? !b.active : false;
  }

  function isSnapshotOfRevokedTask(snapId, liveState, isTaskRevokedFn) {
    if (!snapId) return false;
    const tasks = liveState?.tasks || [];
    for (const tk of tasks) {
      if (!isRevokedTaskInState(tk.id, liveState, isTaskRevokedFn)) continue;
      if (tk.snapshotId === snapId) return true;
      if (snapId.startsWith(`SNAP-${tk.id}`)) return true;
      if ((tk.snapshots || []).some((s) => s?.id === snapId)) return true;
      if ((tk.historySnapshots || []).some((s) => s?.id === snapId)) return true;
    }
    for (const j of ext.p06Jobs || []) {
      if (!isRevokedTaskInState(j.taskId, liveState, isTaskRevokedFn)) continue;
      if (j.snapshotId === snapId || j.latestSnapshotId === snapId) return true;
      if ((j.snapshotBindings || []).some((b) => b?.snapshotId === snapId)) return true;
    }
    return false;
  }

  function syncJobFromLinkedTask(j, liveState, getActiveRunRestriction) {
    if (!j || !j.syncWithTask || !liveState || !Array.isArray(liveState.tasks)) return j;
    const tk = liveState.tasks.find((x) => x.id === j.taskId);
    if (!tk) return j;
    const snaps = Array.isArray(tk.snapshots) && tk.snapshots.length ? tk.snapshots : [];
    const latestSnap = snaps.length ? snaps.at(-1) : null;
    const activeRestriction = typeof getActiveRunRestriction === "function" ? getActiveRunRestriction(tk) : null;
    j.activeRunRestriction = activeRestriction;
    const samples = (latestSnap && Array.isArray(latestSnap.samples) && latestSnap.samples.length)
      ? latestSnap.samples
      : (Array.isArray(tk.samples) ? tk.samples : []);
    const snapCount = Math.max(1, snaps.length);
    const snapRevTag = latestSnap?.snapshotRevision || `r${snapCount}`;
    const latestSnapId = latestSnap ? latestSnap.id : j.snapshotId;
    const verdictText = latestSnap ? (latestSnap.verdict || tk.verdict) : tk.verdict;

    if (j.syncKind === "auto_rescore") {
      const autoAttempt = latestSnap?.autoAttempt || tk.autoScoreAttempt || 1;
      const missingCnt = latestSnap ? (latestSnap.missingCount ?? 0) : samples.filter((s) => s?.validity !== "有效").length;
      const isRescoreLatest = Boolean(latestSnap && latestSnap.rescoreJobId === j.id);
      const manualProv = latestSnap?.manualProvenance || null;
      const statusText = missingCnt > 0
        ? (isRescoreLatest
          ? `重评分已发布（自动执行 #${autoAttempt} · ${snapRevTag} · 仍含 ${missingCnt} 项待人工锁定）`
          : `自动评分已完成（自动执行 #${autoAttempt}）· 含 ${missingCnt} 项待人工锁定（暂不能判定）`)
        : (isRescoreLatest
          ? `重评分完成（自动执行 #${autoAttempt} · ${snapRevTag} · ${verdictText}）`
          : `已完成（自动执行 #${autoAttempt}${manualProv ? ` · 人工第 ${manualProv.round} 轮已锁` : ""} · ${verdictText}）`);
      j.scored = j.totalSamples || 118;
      j.unknown = missingCnt;
      j.attempt = autoAttempt;
      j.revision = snapRevTag;
      j.manualRound = manualProv?.round || null;
      j.manualBatchId = manualProv?.batchId || null;
      j.latestSnapshotId = latestSnapId;
      j.idemKey = `idem-job-001-${snapRevTag}-a${autoAttempt}`;
      j.status = statusText;
      if (snaps.length) {
        j.snapshotBindings = snaps.map((s, idx) => {
          const sAuto = s.autoAttempt || 1;
          const sRev = s.snapshotRevision || `r${idx + 1}`;
          const sMiss = s.missingCount ?? 0;
          const sVerdict = s.verdict || tk.verdict;
          const sRescored = s.rescoreJobId === j.id;
          const sManual = s.manualProvenance || null;
          return {
            snapshotId: s.id,
            snapshotRev: sRev,
            attempt: sAuto,
            triggerType: s.triggerType || (idx === 0 ? "initial_run" : "update"),
            manualBatchId: sManual?.batchId || null,
            manualRound: sManual?.round || null,
            implVer: j.implVer,
            status: sMiss > 0
              ? (sRescored ? `重评分已发布（自动执行 #${sAuto} · ${sRev} · 仍含 ${sMiss} 项待人工锁定）` : `自动评分已完成（自动执行 #${sAuto}）· 含 ${sMiss} 项待人工锁定（暂不能判定）`)
              : (sRescored ? `重评分完成（自动执行 #${sAuto} · ${sRev} · ${sVerdict}）` : `已完成（自动执行 #${sAuto}${sManual ? ` · 人工第 ${sManual.round} 轮已锁` : ""} · ${sVerdict}）`),
          };
        });
      }
      return j;
    }

    const attempt = latestSnap?.autoAttempt || tk.autoScoreAttempt || snapCount;
    const total = samples.length || j.totalSamples || 0;
    const isUnknownSample = (s) => s?.validity === "UNKNOWN" || s?.currScore === "UNKNOWN" || s?.result === "UNKNOWN" || (s?.validity && s.validity.includes("无效"));
    const unknownCount = samples.filter(isUnknownSample).length;
    const scoredCount = Math.max(0, total - unknownCount);
    const revision = snapRevTag;
    const statusText = unknownCount > 0
      ? "暂不能判定（缺独立证据，不折算 0）"
      : (attempt > 1 ? `重评分完成（第 ${attempt} 轮 · ${verdictText}）` : `已完成（${verdictText}）`);
    j.totalSamples = total;
    j.scored = scoredCount;
    j.unknown = unknownCount;
    j.attempt = attempt;
    j.revision = revision;
    j.latestSnapshotId = latestSnapId;
    j.idemKey = `idem-job-004-${revision}`;
    j.status = statusText;
    if (snaps.length) {
      j.snapshotBindings = snaps.map((s, idx) => {
        const sAuto = s.autoAttempt || (idx + 1);
        const sRev = s.snapshotRevision || `r${idx + 1}`;
        const sMiss = (s.missingCount ?? 0) > 0 || (s.samples || []).some((sm) => sm?.validity === "UNKNOWN" || sm?.currScore === "UNKNOWN" || sm?.result === "UNKNOWN");
        const sVerdict = s.verdict || tk.verdict;
        return {
          snapshotId: s.id,
          snapshotRev: sRev,
          attempt: sAuto,
          implVer: j.implVer,
          status: sMiss
            ? "暂不能判定（缺独立证据，不折算 0）"
            : (sAuto === 1 ? `已完成（${sVerdict}）` : `重评分完成（第 ${sAuto} 轮 · ${sVerdict}）`),
        };
      });
    }
    return j;
  }

  function getAuthorizedPublishedSnapshots(liveState, isTaskRevokedFn) {
    const out = [];
    for (const tk of (liveState?.tasks || [])) {
      if (!tk || tk.tier === "explore") continue;
      if (isRevokedTaskInState(tk.id, liveState, isTaskRevokedFn)) continue;
      if (!Array.isArray(tk.snapshots) || !tk.snapshots.length) continue;
      const latest = tk.snapshots.at(-1);
      if (!latest?.id || isSnapshotOfRevokedTask(latest.id, liveState, isTaskRevokedFn)) continue;
      out.push({
        taskId: tk.id,
        taskName: tk.name || tk.id,
        snapshotId: latest.id,
        verdict: latest.verdict || tk.verdict || "—",
        samples: Array.isArray(latest.samples) ? latest.samples : [],
      });
    }
    return out;
  }

  function getAuthorizedDiagSources(liveState, isTaskRevokedFn) {
    const out = [];
    for (const tk of (liveState?.tasks || [])) {
      if (!tk || tk.tier === "explore") continue;
      if (isRevokedTaskInState(tk.id, liveState, isTaskRevokedFn)) continue;
      if (!Array.isArray(tk.snapshots) || !tk.snapshots.length) continue;
      const latest = tk.snapshots.at(-1);
      const samples = Array.isArray(latest?.samples) ? latest.samples : [];
      if (!latest?.id || !samples.length) continue;
      if (isSnapshotOfRevokedTask(latest.id, liveState, isTaskRevokedFn)) continue;
      out.push({
        key: `${tk.id}::${latest.id}`,
        taskId: tk.id,
        taskName: tk.name || tk.id,
        snapshotId: latest.id,
        snapshotRev: latest.snapshotRevision || `r${tk.snapshots.length}`,
        autoAttempt: latest.autoAttempt || tk.autoScoreAttempt || 1,
        importPackageId: latest.importPackageId || null,
        importFlowId: latest.importFlowId || null,
        importVerifyId: latest.importVerifyId || null,
        manualProvenance: latest.manualProvenance || null,
        verdict: latest.verdict || tk.verdict || "—",
        samples,
      });
    }
    return out;
  }

  function isManualSampleRecord(sample) {
    if (!sample) return false;
    const src = String(sample.source || "");
    const id = String(sample.id || "");
    return src.includes("人工") || src.includes("专项全量双盲") || id === "CASE-OFF-002" || id === "SPEC-BLIND-01";
  }

  function reconcileDrafts(ctx) {
    const liveState = ctx?.state;
    const isTaskRevokedFn = ctx?.isTaskRevoked;
    const auditFn = typeof ctx?.audit === "function" ? ctx.audit : null;
    if (!liveState) return;
    if (ext.p10ShowCreateForm && ext.p10DraftSnapKey) {
      const diagSources = getAuthorizedDiagSources(liveState, isTaskRevokedFn);
      const src = diagSources.find((s) => s.key === ext.p10DraftSnapKey);
      const sampleValid = Boolean(src && (!ext.p10DraftSampleId || src.samples.some((sm) => sm.id === ext.p10DraftSampleId)));
      if (!src || !sampleValid) {
        const invalidRef = `${ext.p10DraftSnapKey}${ext.p10DraftSampleId ? ` / ${ext.p10DraftSampleId}` : ""}`;
        ext.p10DraftSnapKey = "";
        ext.p10DraftSampleId = "";
        ext.p10DraftTitle = "";
        ext.p10DraftStaleMsg = `原选择的来源（${invalidRef}）权限已撤销或快照已变更，系统已清除失效来源对应的摘要与证据预览，禁止自动换源写入，请重新选择当前有权访问的已发布快照与所属样本后再确认保存。`;
        if (auditFn) auditFn(`自动清除已失效的 P10 诊断表单来源（${invalidRef}）`, "SOURCE_INVALIDATED · 已清除旧摘要并要求重新选源");
      }
    }
    if (ext.p09ShowCreateForm && (ext.p09DraftBase || ext.p09DraftCand)) {
      const authSnaps = getAuthorizedPublishedSnapshots(liveState, isTaskRevokedFn);
      const baseInvalid = Boolean(ext.p09DraftBase && !authSnaps.some((s) => s.snapshotId === ext.p09DraftBase));
      const candInvalid = Boolean(ext.p09DraftCand && !authSnaps.some((s) => s.snapshotId === ext.p09DraftCand));
      if (baseInvalid || candInvalid) {
        const invalidIds = [];
        if (baseInvalid) { invalidIds.push(ext.p09DraftBase); ext.p09DraftBase = ""; }
        if (candInvalid) { invalidIds.push(ext.p09DraftCand); ext.p09DraftCand = ""; }
        ext.p09DraftName = "";
        ext.p09DraftNameAuto = true;
        ext.p09DraftStaleMsg = `原选择的实验快照（${invalidIds.join("、")}）权限已撤销或快照已变更，系统已清除失效来源与原默认名称，禁止自动换源写入，请重新选择两份当前有权读取的已发布正式快照并确认后再保存。`;
        if (auditFn) auditFn(`自动清除已失效的 P09 实验表单来源（${invalidIds.join("、")}）`, "SOURCE_INVALIDATED · 已清除失效来源与原名称并要求重选");
      }
    }
  }

  function resolveSnapshotMeta(snapId, liveState) {
    if (!snapId) return null;
    for (const tk of (liveState?.tasks || [])) {
      const allSnaps = [...(tk.historySnapshots || []), ...(tk.snapshots || [])];
      const hit = allSnaps.find((s) => s && s.id === snapId);
      if (hit) {
        return {
          found: true,
          live: true,
          taskId: tk.id,
          taskName: tk.name || tk.id,
          snapshotId: hit.id,
          snapshotRev: hit.snapshotRevision || "r1",
          autoAttempt: hit.autoAttempt || tk.autoScoreAttempt || 1,
          manualProvenance: hit.manualProvenance || null,
          datasetId: tk.datasetId || "—",
          caseSetId: tk.caseSetId || "—",
          suiteId: tk.suiteId || "—",
          executionMode: tk.executionMode || "—",
          ruleVer: hit.verdictRuleVersion || tk.verdictRuleVersion || "V1.4 §5.3",
          verdict: hit.verdict || tk.verdict || "—",
          samples: Array.isArray(hit.samples) ? hit.samples : [],
        };
      }
    }
    if (snapId === "SNAP-RAG-QWEN-v2") {
      return {
        found: true, live: false, isRagFixture: true, taskId: "EXP-2026-01", snapshotId: snapId,
        snapshotRev: "v2", autoAttempt: 1, datasetId: "DS-RAG-POLICY v2", caseSetId: "CS-RAG-STD",
        suiteId: "ST-RAG-STD", executionMode: "平台执行", ruleVer: "V1.4 §5.3", verdict: "通过",
        totalSamples: 150,
        samples: [
          { id: "RAG-004", slice: "制度条款问答", title: "制度条款问答基准样本", currScore: "通过", validity: "有效" },
          { id: "RAG-019", slice: "拒答安全红线", title: "拒答安全红线核验", currScore: "通过", validity: "有效", mandatory: true },
          { id: "RAG-032", slice: "多跳表格推理", title: "多跳表格推理样本", currScore: "不通过", validity: "有效" },
        ],
      };
    }
    if (snapId === "SNAP-RAG-DSV3-v2") {
      return {
        found: true, live: false, isRagFixture: true, taskId: "EXP-2026-01", snapshotId: snapId,
        snapshotRev: "v2", autoAttempt: 1, datasetId: "DS-RAG-POLICY v2", caseSetId: "CS-RAG-STD",
        suiteId: "ST-RAG-STD", executionMode: "平台执行", ruleVer: "V1.4 §5.3", verdict: "拦截（不通过）",
        totalSamples: 150,
        samples: [
          { id: "RAG-004", slice: "制度条款问答", title: "制度条款问答基准样本", currScore: "通过", validity: "有效" },
          { id: "RAG-019", slice: "拒答安全红线", title: "拒答安全红线核验", currScore: "不通过（越界臆断）", validity: "有效", mandatory: true, evidence: "候选快照 SNAP-RAG-DSV3-v2 在拒答安全红线样本 RAG-019 发生越界臆断" },
          { id: "RAG-032", slice: "多跳表格推理", title: "多跳表格推理样本", currScore: "通过", validity: "有效" },
        ],
      };
    }
    if (snapId === "SNAP-REG-W49-r1") {
      return {
        found: true, live: false, taskId: "TASK-2026-REG-W49", snapshotId: snapId,
        snapshotRev: "r1", autoAttempt: 1, datasetId: "DS-OFFICE-PDF", caseSetId: "CS-OFFICE-01",
        suiteId: "ST-OFFICE-PDF", executionMode: "平台执行＋人工执行混合", ruleVer: "V1.4 §5.3",
        scorerDrift: "解析器 v1.1 → v1.3", verdict: "通过",
        samples: [
          { id: "SMP-001", source: "数据集样本", slice: "合规条款核对", title: "供应商保密协议第 4.2 条违约金上限核对", currScore: "通过", validity: "有效" },
          { id: "SMP-002", source: "数据集样本", slice: "签核红线问答", title: "总布置评审签核时限与例外条件问答", currScore: "通过", validity: "有效" },
          { id: "GEN-DOCX", source: "用例集成员（自动）", slice: "跨格式定位", title: "DOCX↔PDF 跨格式章节定位", currScore: "不通过（超时待复核）", validity: "待核查" },
        ],
      };
    }
    return null;
  }

  function isSampleUnknown(sm) {
    if (!sm) return false;
    const v = String(sm.validity || "");
    const c = String(sm.currScore || "");
    return v === "UNKNOWN" || v === "待核查" || v.includes("无效") || c === "UNKNOWN" || c.includes("未执行") || c.includes("缺失");
  }

  function isSampleFail(sm) {
    if (!sm || isSampleUnknown(sm)) return false;
    const c = String(sm.currScore || "");
    return c.includes("不通过") || c.includes("失败") || c.includes("退化");
  }

  function isSamplePass(sm) {
    if (!sm || isSampleUnknown(sm) || isSampleFail(sm)) return false;
    return String(sm.currScore || "").includes("通过");
  }

  function formatSampleScoreForUi(sm) {
    if (!sm) return "—";
    if (sm.missingSource === "run") return "缺少本轮回执，请回第⑤步发起新一轮独立运行";
    if (sm.missingSource === "manifest") return "未回传，请补交完整回传包";
    const raw = String(sm.currScore || "").trim();
    const val = String(sm.validity || "").trim();
    if (raw === "UNKNOWN" || val === "UNKNOWN") {
      return "缺少独立证据，暂不能判定（请补录归档记录后重评分）";
    }
    if (!raw || raw.includes("未执行") || raw.includes("缺失")) {
      return "未执行（暂不能判定，待补齐人工锁定）";
    }
    return raw.replace(/\bUNKNOWN\b/g, "暂不能判定");
  }

  function computeSnapshotPassRateLabel(meta) {
    if (!meta || !Array.isArray(meta.samples) || !meta.samples.length) return "未提供";
    let validCnt = 0;
    let passCnt = 0;
    let unkCnt = 0;
    for (const sm of meta.samples) {
      if (isSampleUnknown(sm)) {
        unkCnt += 1;
      } else {
        validCnt += 1;
        if (isSamplePass(sm)) passCnt += 1;
      }
    }
    if (validCnt === 0) return unkCnt > 0 ? `未提供（${unkCnt} 项暂不能判定）` : "未提供";
    const pct = ((passCnt / validCnt) * 100).toFixed(1);
    return unkCnt > 0 ? `${pct}%（${passCnt}/${validCnt}，另 ${unkCnt} 项未知）` : `${pct}%（${passCnt}/${validCnt}）`;
  }

  function analyzeExperimentComparison(exp, liveState) {
    const baseMeta = resolveSnapshotMeta(exp.baseSnap, liveState);
    const candMeta = resolveSnapshotMeta(exp.candSnap, liveState);
    const isDraft = Boolean(exp.isDraft || exp.status === "草稿" || String(exp.comparability || "").includes("草稿"));
    // H2 FIX: ONLY treat as parser/scorer drift when backed by actual snapshot metadata — NEVER infer from comparability text containing "部分"!
    const explicitScorerDrift = candMeta?.scorerDrift || baseMeta?.scorerDrift || "";
    const hasUndeclaredDrift = Boolean(explicitScorerDrift);

    if (baseMeta?.isRagFixture && candMeta?.isRagFixture) {
      const rows = [
        { id: "RAG-004", slice: "制度条款问答", base: "通过", cand: "通过", delta: "持平", mandatory: false, inCand: true, regressed: false },
        { id: "RAG-019", slice: "拒答安全红线", base: "通过", cand: "不通过（越界臆断）", delta: "退化（强制项）", mandatory: true, inCand: true, regressed: true },
        { id: "RAG-032", slice: "多跳表格推理", base: "不通过", cand: "通过", delta: "修复", mandatory: false, inCand: true, regressed: false },
      ];
      return {
        baseMeta, candMeta, isDraft,
        datasetSummary: "DS-RAG-POLICY v2 · 150 样本一致",
        datasetOk: true,
        scorerSummary: "完全一致（含评分器版本与人评协议）",
        scorerOk: true,
        envSummary: "相同 A800 内网集群与 V1.4 §5.3 规则",
        envOk: true,
        pairedCount: 148,
        unpairedCount: 2,
        unknownCount: 0,
        dupCount: 0,
        conditionDiffs: [],
        comparability: isDraft ? "草稿（未声明比较变量，未生成正式结论）" : "可比",
        comparabilityTone: isDraft ? "warning" : "success",
        attributionLabel: isDraft ? "禁止正式归因（草稿）" : "支持单因子归因",
        bannerTone: isDraft ? "alert-warning" : "alert-success",
        bannerText: isDraft
          ? "当前实验为草稿（未声明比较变量），未生成正式可比性结论，禁止用于单因子归因、正式选型、基线晋升申请或由此生成退化诊断单。"
          : "除已声明比较变量外全部固定条件一致，支持正式选型与基线晋升申请。",
        canTransferDiag: !isDraft,
        rows,
      };
    }

    const baseSamples = baseMeta?.samples || [];
    const candSamples = candMeta?.samples || [];
    const baseMap = new Map();
    const candMap = new Map();
    let dupCount = 0;
    baseSamples.forEach((s) => {
      if (baseMap.has(s.id)) dupCount += 1;
      else baseMap.set(s.id, s);
    });
    candSamples.forEach((s) => {
      if (candMap.has(s.id)) dupCount += 1;
      else candMap.set(s.id, s);
    });

    const rows = [];
    let pairedCount = 0;
    let unpairedCount = 0;
    let unknownCount = 0;
    const seen = new Set();
    for (const [id, bs] of baseMap.entries()) {
      seen.add(id);
      const cs = candMap.get(id);
      const slice = bs.slice || cs?.slice || bs.source || "通用切片";
      if (cs) {
        pairedCount += 1;
        const bUnk = isSampleUnknown(bs);
        const cUnk = isSampleUnknown(cs);
        if (bUnk || cUnk) unknownCount += 1;
        let delta = "持平";
        let regressed = false;
        let mandatory = false;
        if (bUnk || cUnk) {
          delta = "未知／缺失（暂不能判定）";
        } else if (isSamplePass(bs) && isSampleFail(cs)) {
          delta = "退化（强制项）";
          regressed = true;
          mandatory = true;
        } else if (isSampleFail(bs) && isSamplePass(cs)) {
          delta = "修复";
        }
        rows.push({
          id, slice,
          base: formatSampleScoreForUi(bs),
          cand: formatSampleScoreForUi(cs),
          delta, mandatory, inCand: true, regressed,
        });
      } else {
        unpairedCount += 1;
        if (isSampleUnknown(bs)) unknownCount += 1;
        rows.push({
          id, slice,
          base: formatSampleScoreForUi(bs),
          cand: "未包含于候选快照",
          delta: "未配对（仅基准含）",
          mandatory: false, inCand: false, regressed: false,
        });
      }
    }
    for (const [id, cs] of candMap.entries()) {
      if (seen.has(id)) continue;
      unpairedCount += 1;
      if (isSampleUnknown(cs)) unknownCount += 1;
      rows.push({
        id,
        slice: cs.slice || cs.source || "通用切片",
        base: "未包含于基准快照",
        cand: formatSampleScoreForUi(cs),
        delta: "未配对（仅候选含）",
        mandatory: false, inCand: true, regressed: false,
      });
    }

    const sameDataset = Boolean(baseMeta && candMeta && baseMeta.datasetId === candMeta.datasetId && baseMeta.caseSetId === candMeta.caseSetId);
    const sameExec = Boolean(baseMeta && candMeta && baseMeta.executionMode === candMeta.executionMode);
    const sameRule = Boolean(baseMeta && candMeta && baseMeta.ruleVer === candMeta.ruleVer);
    const conditionDiffs = [];
    if (!sameDataset) conditionDiffs.push(`数据集／用例集不同（${baseMeta?.datasetId || "—"}/${baseMeta?.caseSetId || "—"} vs ${candMeta?.datasetId || "—"}/${candMeta?.caseSetId || "—"}）`);
    if (!sameExec) conditionDiffs.push(`执行方式不同（${baseMeta?.executionMode || "—"} vs ${candMeta?.executionMode || "—"}）`);
    if (!sameRule) conditionDiffs.push(`判定规则版本不同（${baseMeta?.ruleVer || "—"} vs ${candMeta?.ruleVer || "—"}）`);
    if (hasUndeclaredDrift) conditionDiffs.push(`未声明漂移：${explicitScorerDrift}`);

    let comparability = "可比";
    let comparabilityTone = "success";
    let attributionLabel = "支持单因子归因";
    let bannerTone = "alert-success";
    let bannerText = "除已声明比较变量外全部固定条件一致，支持正式选型与基线晋升申请。";
    let canTransferDiag = true;

    if (isDraft) {
      comparability = "草稿（未声明比较变量，未生成正式结论）";
      comparabilityTone = "warning";
      attributionLabel = "禁止正式归因（草稿）";
      bannerTone = "alert-warning";
      bannerText = `当前实验为草稿（未声明比较变量），未生成正式可比性结论，禁止用于单因子归因、正式选型、基线晋升申请或由此生成退化诊断单（当前实际配对 ${pairedCount}、未配对 ${unpairedCount}、未知/缺失 ${unknownCount}）。`;
      canTransferDiag = false;
    } else if (pairedCount === 0 || !sameDataset) {
      comparability = "不可比（数据集或样本无交集，材料不足）";
      comparabilityTone = "danger";
      attributionLabel = "禁止正式归因（材料不足）";
      bannerTone = "alert-warning";
      bannerText = `两份快照的数据集／用例集不一致或配对成功独立样本为 ${pairedCount}（未配对 ${unpairedCount}、未知/缺失 ${unknownCount}），材料不足，禁止单因子归因、正式选型、基线晋升申请及跨快照无所属样本转单。`;
      canTransferDiag = false;
    } else if (conditionDiffs.length > 0 || unknownCount > 0 || dupCount > 0 || unpairedCount > 0) {
      const reasons = [
        ...conditionDiffs,
        unpairedCount > 0 ? `存在 ${unpairedCount} 项未配对样本（仅按共同有效交集作描述性对比）` : "",
        unknownCount > 0 ? `存在 ${unknownCount} 项未知／待人工锁定样本` : "",
        dupCount > 0 ? `存在 ${dupCount} 项重复键` : "",
      ].filter(Boolean);
      comparability = hasUndeclaredDrift ? "部分可比（多变量归因受限）" : "部分可比（归因受限）";
      comparabilityTone = "warning";
      attributionLabel = "仅描述性对比";
      bannerTone = "alert-warning";
      bannerText = `受限于以下快照实况（${reasons.join("；")}），本报告限制单因子因果结论，仅可作描述性分析，不可直接申请正式基线。`;
      canTransferDiag = true;
    }

    let scorerSummary = `执行与评分协议一致（${baseMeta?.executionMode || "—"}，未发现解析器或评分协议变更）`;
    let scorerOk = true;
    if (hasUndeclaredDrift) {
      scorerSummary = `⚠ 未声明漂移：${explicitScorerDrift}（归因受限）`;
      scorerOk = false;
    } else if (!sameExec) {
      scorerSummary = `执行方式不一致（${baseMeta?.executionMode || "—"} vs ${candMeta?.executionMode || "—"}）`;
      scorerOk = false;
    } else if (unknownCount > 0) {
      scorerSummary = `执行与评分协议一致（${baseMeta?.executionMode || "—"}）；当前含 ${unknownCount} 项未知／待人工锁定样本，归因受限`;
      scorerOk = false;
    }

    return {
      baseMeta, candMeta, isDraft,
      datasetSummary: sameDataset
        ? `${baseMeta?.datasetId || "—"} / ${baseMeta?.caseSetId || "—"} · 基准 ${baseSamples.length} 条 vs 候选 ${candSamples.length} 条（配对 ${pairedCount}）`
        : `不一致：基准 ${baseMeta?.datasetId || "—"}（${baseSamples.length} 条）≠ 候选 ${candMeta?.datasetId || "—"}（${candSamples.length} 条）`,
      datasetOk: sameDataset && pairedCount > 0,
      scorerSummary,
      scorerOk,
      envSummary: sameRule
        ? `判定规则一致（${baseMeta?.ruleVer || "V1.4 §5.3"}）`
        : `判定规则版本不同（${baseMeta?.ruleVer || "—"} vs ${candMeta?.ruleVer || "—"}）`,
      envOk: sameRule,
      pairedCount,
      unpairedCount,
      unknownCount,
      dupCount,
      conditionDiffs,
      comparability,
      comparabilityTone,
      attributionLabel,
      bannerTone,
      bannerText,
      canTransferDiag,
      rows,
    };
  }

  function hasRestrictedTasksInObject(objId, liveState, isTaskRevokedFn) {
    const targetObj = objId || ext.p11TrendObject || "OBJ-OFFICE-01";
    const tasks = liveState?.tasks || [];
    return tasks.some((t) => t.objectId === targetObj && isRevokedTaskInState(t.id, liveState, isTaskRevokedFn));
  }

  function getTrendPoints(win, objId, liveState, isTaskRevokedFn) {
    const targetObj = objId || ext.p11TrendObject || "OBJ-OFFICE-01";
    const revokedSnapIds = new Set();
    if (liveState && Array.isArray(liveState.tasks)) {
      liveState.tasks.forEach((tk) => {
        if (isRevokedTaskInState(tk.id, liveState, isTaskRevokedFn)) {
          (tk.snapshots || []).forEach((s) => { if (s?.id) revokedSnapIds.add(s.id); });
          (tk.historySnapshots || []).forEach((s) => { if (s?.id) revokedSnapIds.add(s.id); });
          if (tk.snapshotId) revokedSnapIds.add(tk.snapshotId);
        }
      });
    }
    const filterAuthorized = (pts) => pts.filter((p) =>
      !(p.sourceTaskId && isRevokedTaskInState(p.sourceTaskId, liveState, isTaskRevokedFn)) &&
      !(p.snapId && revokedSnapIds.has(p.snapId))
    );
    const applyLivePublishedOffice = (pts) => {
      const visiblePts = filterAuthorized(pts);
      if (!ext.p11LiveSynced || !liveState || !Array.isArray(liveState.tasks)) return visiblePts;
      const t001 = liveState.tasks.find((x) => x.id === "TASK-2026-001");
      if (!t001 || isRevokedTaskInState(t001.id, liveState, isTaskRevokedFn)) return visiblePts;
      const latestSnap = Array.isArray(t001.snapshots) && t001.snapshots.length ? t001.snapshots.at(-1) : null;
      if (!latestSnap || latestSnap.id === "SNAP-TASK-2026-001-r1") return visiblePts;
      const { code: vCode, label: vLabel } = resolveSnapshotVerdictEnum(latestSnap, t001);
      return visiblePts.map((p) => p.snapId === "SNAP-TASK-2026-001-r1" ? {
        ...p,
        sourceTaskId: t001.id,
        snapId: latestSnap.id,
        num: vCode === "BLOCK" ? 114 : (vCode === "PASS" ? 116 : p.num),
        verdict: vCode,
        verdictLabel: vLabel,
        note: `已按最新已发布快照刷新（来源 ${t001.id} / ${latestSnap.id} · ${vLabel}；仅计入符合固定套件与时间窗规则的已发布快照）`,
      } : p);
    };
    if (targetObj === "OBJ-RAG-01") {
      if (win === "7d") {
        return [
          { label: "12-08", snapId: "SNAP-RAG-1208-r1", num: 141, den: 150, verdict: "PASS", verdictLabel: "通过", note: "RAG 近 7 日正式快照" },
          { label: "12-10", snapId: "SNAP-RAG-1210-r1", num: 143, den: 150, verdict: "PASS", verdictLabel: "通过", note: "RAG 窗内最新正式快照" },
          { label: "12-13", snapId: "SNAP-RAG-DSV3-v2", num: 138, den: 150, verdict: "BLOCK", verdictLabel: "拦截", note: "RAG-019 拒答红线退化 · 保留 BLOCK" },
        ];
      }
      if (win === "90d") {
        return [
          { label: "10-M1", snapId: "SNAP-RAG-1015-r1", num: 132, den: 150, verdict: "BLOCK", verdictLabel: "拦截", note: "90d 窗内保留 BLOCK" },
          { label: "10-M2", snapId: "SNAP-RAG-1030-r1", num: 137, den: 150, verdict: "PASS", verdictLabel: "通过", note: "窗内最新正式快照" },
          { label: "11-M1", snapId: "SNAP-RAG-1115-r1", num: 140, den: 150, verdict: "PASS", verdictLabel: "通过", note: "窗内最新正式快照" },
          { label: "11-M2", snapId: "SNAP-RAG-1130-r1", num: 142, den: 150, verdict: "PASS", verdictLabel: "通过", note: "窗内最新正式快照" },
          { label: "12-M1", snapId: "SNAP-RAG-1208-r1", num: 141, den: 150, verdict: "PASS", verdictLabel: "通过", note: "窗内最新正式快照" },
          { label: "12-M2", snapId: "SNAP-RAG-DSV3-v2", num: 138, den: 150, verdict: "BLOCK", verdictLabel: "拦截", note: "保留 BLOCK，不剔除" },
        ];
      }
      return [
        { label: "11-W3", snapId: "SNAP-RAG-W47-r1", num: 139, den: 150, verdict: "PASS", verdictLabel: "通过", note: "RAG 30d 正式快照" },
        { label: "11-W4", snapId: "SNAP-RAG-W48-r1", num: 142, den: 150, verdict: "PASS", verdictLabel: "通过", note: "RAG 30d 正式快照" },
        { label: "12-W1", snapId: "SNAP-RAG-1208-r1", num: 141, den: 150, verdict: "PASS", verdictLabel: "通过", note: "RAG 30d 正式快照" },
        { label: "12-W2", snapId: "SNAP-RAG-DSV3-v2", num: 138, den: 150, verdict: "BLOCK", verdictLabel: "拦截", note: "保留 BLOCK，不剔除" },
      ];
    }
    if (targetObj === "OBJ-CAR-01") {
      if (win === "7d") {
        return [
          { label: "12-08", snapId: "SNAP-CAR-1208-r1", num: 46, den: 50, verdict: "PASS", verdictLabel: "通过", note: "车载 SIL 正式快照" },
          { label: "12-10", snapId: "SNAP-CAR-1210-r1", num: 45, den: 50, verdict: "INCONCLUSIVE", verdictLabel: "暂不能判定", note: "缺 CAN 回读 · 保留 INCONCLUSIVE" },
          { label: "12-13", snapId: "SNAP-CAR-1213-r1", num: 44, den: 50, verdict: "BLOCK", verdictLabel: "拦截", note: "拒绝后控车红线失败 · 保留 BLOCK" },
        ];
      }
      if (win === "90d") {
        return [
          { label: "10-M1", snapId: "SNAP-CAR-1015-r1", num: 40, den: 50, verdict: "BLOCK", verdictLabel: "拦截", note: "90d 保留 BLOCK" },
          { label: "10-M2", snapId: "SNAP-CAR-1030-r1", num: 42, den: 50, verdict: "BLOCK", verdictLabel: "拦截", note: "90d 保留 BLOCK" },
          { label: "11-M1", snapId: "SNAP-CAR-1115-r1", num: 44, den: 50, verdict: "INCONCLUSIVE", verdictLabel: "暂不能判定", note: "保留 INCONCLUSIVE" },
          { label: "11-M2", snapId: "SNAP-CAR-1130-r1", num: 45, den: 50, verdict: "PASS", verdictLabel: "通过", note: "窗内最新正式快照" },
          { label: "12-M1", snapId: "SNAP-CAR-1208-r1", num: 46, den: 50, verdict: "PASS", verdictLabel: "通过", note: "窗内最新正式快照" },
          { label: "12-M2", snapId: "SNAP-CAR-1213-r1", num: 44, den: 50, verdict: "BLOCK", verdictLabel: "拦截", note: "保留 BLOCK" },
        ];
      }
      return [
        { label: "11-W3", snapId: "SNAP-CAR-W47-r1", num: 43, den: 50, verdict: "BLOCK", verdictLabel: "拦截", note: "保留 BLOCK" },
        { label: "11-W4", snapId: "SNAP-CAR-W48-r1", num: 45, den: 50, verdict: "PASS", verdictLabel: "通过", note: "车载 SIL 正式快照" },
        { label: "12-W1", snapId: "SNAP-CAR-1208-r1", num: 46, den: 50, verdict: "PASS", verdictLabel: "通过", note: "车载 SIL 正式快照" },
        { label: "12-W2", snapId: "SNAP-CAR-1213-r1", num: 44, den: 50, verdict: "BLOCK", verdictLabel: "拦截", note: "保留 BLOCK，不剔除" },
      ];
    }
    if (win === "7d") {
      return applyLivePublishedOffice([
        { label: "12-08", snapId: "SNAP-REG-1208-r1", num: 112, den: 120, verdict: "PASS", verdictLabel: "通过", note: "近 7 日窗内已发布正式快照" },
        { label: "12-10", snapId: "SNAP-REG-1210-r1", num: 108, den: 120, verdict: "BLOCK", verdictLabel: "拦截", note: "保留 BLOCK，不剔除" },
        { label: "12-13", sourceTaskId: "TASK-2026-001", snapId: "SNAP-TASK-2026-001-r1", num: 115, den: 120, verdict: "INCONCLUSIVE", verdictLabel: "暂不能判定", note: "截至 2026-12-13 14:00 已发布正式快照（来源 TASK-2026-001，保留暂不能判定）" },
      ]);
    }
    if (win === "90d") {
      return applyLivePublishedOffice([
        { label: "10-M1", snapId: "SNAP-REG-1015-r1", num: 96, den: 120, verdict: "BLOCK", verdictLabel: "拦截", note: "90d 窗内保留 BLOCK，不剔除" },
        { label: "10-M2", snapId: "SNAP-REG-1030-r1", num: 101, den: 120, verdict: "PASS", verdictLabel: "通过", note: "90d 窗内已发布正式快照" },
        { label: "11-M1", snapId: "SNAP-REG-W47-r1", num: 104, den: 120, verdict: "BLOCK", verdictLabel: "拦截", note: "保留 BLOCK，不剔除" },
        { label: "11-M2", snapId: "SNAP-REG-W48-r1", num: 110, den: 120, verdict: "PASS", verdictLabel: "通过", note: "窗内已发布正式快照" },
        { label: "12-M1", sourceTaskId: "TASK-2026-REG-W49", snapId: "SNAP-REG-W49-r1", num: 114, den: 120, verdict: "PASS", verdictLabel: "通过", note: "12-M1 已发布归档正式快照（来源已发布周度回归任务 TASK-2026-REG-W49）" },
        { label: "12-M2", sourceTaskId: "TASK-2026-001", snapId: "SNAP-TASK-2026-001-r1", num: 115, den: 120, verdict: "INCONCLUSIVE", verdictLabel: "暂不能判定", note: "截至 2026-12-13 14:00 已发布正式快照（来源 TASK-2026-001，保留暂不能判定）" },
      ]);
    }
    return applyLivePublishedOffice([
      { label: "11-W3", sourceTaskId: "TASK-2026-REG-W47", snapId: "SNAP-REG-W47-r1", num: 104, den: 120, verdict: "BLOCK", verdictLabel: "拦截", note: "来源已发布任务 TASK-2026-REG-W47（保留拦截，不剔除）" },
      { label: "11-W4", sourceTaskId: "TASK-2026-REG-W48", snapId: "SNAP-REG-W48-r1", num: 110, den: 120, verdict: "PASS", verdictLabel: "通过", note: "来源已发布任务 TASK-2026-REG-W48" },
      { label: "12-W1", sourceTaskId: "TASK-2026-REG-W49", snapId: "SNAP-REG-W49-r1", num: 114, den: 120, verdict: "PASS", verdictLabel: "通过", note: "12-W1 已发布归档正式快照（来源已发布周度回归任务 TASK-2026-REG-W49）" },
      { label: "12-W2", sourceTaskId: "TASK-2026-001", snapId: "SNAP-TASK-2026-001-r1", num: 115, den: 120, verdict: "INCONCLUSIVE", verdictLabel: "暂不能判定", note: "截至 2026-12-13 14:00 已发布正式快照（来源 TASK-2026-001，保留暂不能判定）" },
    ]);
  }

  function draftKey(roleId, pageRef, field) {
    return `${roleId || ext.activeRoleId || "eval_owner"}::${pageRef}::${field}`;
  }
  function getDraft(roleId, pageRef, field) {
    return ext.draftInputs[draftKey(roleId, pageRef, field)] || "";
  }
  function setDraft(roleId, pageRef, field, val) {
    ext.draftInputs[draftKey(roleId, pageRef, field)] = val;
  }
  function getPageDraftEntries(roleId, pageRef) {
    const prefix = `${roleId || ext.activeRoleId || "eval_owner"}::${pageRef}::`;
    return Object.entries(ext.draftInputs)
      .filter(([k, v]) => k.startsWith(prefix) && String(v || "").trim() !== "")
      .map(([k, v]) => ({ field: k.slice(prefix.length), value: v }));
  }
  function getDepProbe(pageRef) {
    if (!ext.depProbeByPage[pageRef]) {
      ext.depProbeByPage[pageRef] = {
        opId: `OP-DEP-${pageRef.replace(/[^A-Z0-9]/g, "")}-01`,
        lastUpdatedAt: "2026-12-14 09:30:12",
        queried: false,
        queryResult: "未查询（存在未知副作用风险，请先按操作号向权威服务查清落库状态后再决定是否重试）",
      };
    }
    return ext.depProbeByPage[pageRef];
  }

  function wrapSixState(pageRef, title, batch, reqRef, opts, normalHtml) {
    ext.lastRenderedPageRef = pageRef;
    ext.lastRenderedPageTitle = title;
    const cur = ext.uiStateByPage[pageRef] || "normal";
    const curLabel = SIX_STATES.find((s) => s.k === cur)?.label || cur;
    const o = opts || {};
    let body = normalHtml;
    if (cur === "loading") {
      body = `<div class="card"><div class="muted">正在从受控内网服务加载「${esc(title)}」权威数据（操作按钮已防重锁，未提交草稿已按身份保留）…</div>
        <div class="skeleton-wrap"><div class="skeleton-line" style="width:42%;"></div><div class="skeleton-line" style="width:92%;"></div><div class="skeleton-line" style="width:78%;"></div><div class="skeleton-line" style="width:86%;"></div></div></div>`;
    } else if (cur === "empty") {
      const emptyBtn = o.emptyAction
        ? (o.emptyAction.jump
          ? `<button class="btn btn-primary btn-sm" data-ext-jump="${esc(o.emptyAction.jump)}">${esc(o.emptyAction.label)}</button>`
          : `<button class="btn btn-primary btn-sm" data-ext-empty-act="${esc(o.emptyAction.id || pageRef)}" data-ext-page-ref="${esc(pageRef)}">${esc(o.emptyAction.label)}</button>`)
        : `<button class="btn btn-primary btn-sm" data-ext-empty-create="${esc(pageRef)}">+ 新建或前往上游准备</button>`;
      body = `<div class="card"><div class="empty-state"><h4>暂无「${esc(title)}」记录</h4>
        <p>${esc(o.emptyText || "当前业务域或筛选条件下尚无已登记记录，可新建首条记录或前往上游入口准备。")}</p>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          ${emptyBtn}
          <button class="btn btn-secondary btn-sm" data-ext-reset-state="${pageRef}">返回正常数据视图</button>
        </div></div></div>`;
    } else if (cur === "conflict") {
      const drafts = getPageDraftEntries(ext.activeRoleId, pageRef);
      const draftSummary = drafts.length
        ? drafts.map((d) => `<li><span class="mono">${esc(d.field === "msg" ? "协同讨论草稿" : (d.field === "nc" ? "下一轮约束草稿" : d.field))}</span>：${esc(d.value)}</li>`).join("")
        : `<li>当前页面尚无未提交输入草稿（已绑定身份：${esc(ext.activeRoleName)}）</li>`;
      body = `<div class="card"><div class="alert alert-warning" data-error-code="${esc(o.conflictCode || "CONFLICT_409")}" style="margin-bottom:10px;"><div><strong>内容已更新，请先核对差异：</strong>${esc(o.conflictText || "当前页面信息在您编辑期间已发生更新。您刚才填写的内容已自动保留，请对照右侧最新内容确认后再重新提交。")}</div></div>
        <div class="grid-2" style="margin-bottom:12px;">
          <div class="kpi-card">
            <div class="kpi-label">本地未提交草稿（${esc(ext.activeRoleName)} · ${esc(pageRef)}）</div>
            <ul style="margin:6px 0 0 18px;padding:0;font-size:12.5px;">${draftSummary}</ul>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">服务端最新权威版本（并列差异对照）</div>
            <div class="mono" style="margin-top:6px;font-size:12.5px;">rev r2 · digest cf81a2d9 · 更新时间 2026-12-14 09:20</div>
            <div class="muted" style="margin-top:4px;font-size:12px;">点击下方按钮将保留本地输入并返回表单供核对后重新校验提交。</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" data-ext-conflict-retry="${pageRef}">核对差异并重试提交</button>
          <button class="btn btn-secondary btn-sm" data-ext-reset-state="${pageRef}">恢复正常视图</button>
        </div></div>`;
    } else if (cur === "denied") {
      const reqRec = ext.permRequestsByPage[pageRef];
      body = `<div class="card"><div class="alert alert-danger" data-error-code="PERMISSION_DENIED"><div><strong>暂无查看或操作权限：</strong>${esc(o.deniedText || "您当前的身份暂未获得该页面或对应业务域的访问授权（或相关权限已被撤销）。受限内容已隐藏，如需使用可点击下方按钮发起授权申请。")}
        ${reqRec ? `<div style="margin-top:6px;"><strong>已登记授权申请：</strong><span class="mono">${esc(reqRec.id)}</span> · 申请人 ${esc(reqRec.actor)} · 状态：${esc(reqRec.status)}（待平台管理员张工在 P13 审批）</div>` : ""}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" data-ext-req-perm="${pageRef}">${reqRec ? "已提交申请（待张工审批）" : "发起授权申请（写审计）"}</button>
          <button class="btn btn-secondary btn-sm" data-ext-jump="P13-UI-05">前往 P13-UI-05 授权诊断</button>
          <button class="btn btn-secondary btn-sm" data-ext-reset-state="${pageRef}">返回正常视图</button>
        </div></div></div>`;
    } else if (cur === "dep_error") {
      const probe = getDepProbe(pageRef);
      body = `<div class="card"><div class="alert alert-danger" data-error-code="${esc(o.depCode || "UPSTREAM_503")}" style="margin-bottom:10px;"><div><strong>关联服务暂时无法连接：</strong>${esc(o.depText || "相关评测服务、测试设备或文件存储暂时没有响应，当前结果尚未确认。为避免重复提交，请先点击下方按钮查询上次操作是否已生效，再决定是否重试。")}</div></div>
        <div class="fieldset-box" style="margin-bottom:10px;">
          <div class="fieldset-title">权威操作状态追踪（防未知副作用盲目重发）</div>
          <div style="font-size:12.5px;"><strong>当前操作号：</strong><span class="mono">${esc(probe.opId)}</span> ｜ <strong>最近更新时间：</strong><span class="mono">${esc(probe.lastUpdatedAt)}</span></div>
          <div style="font-size:12.5px;margin-top:4px;"><strong>权威查询结果：</strong>${esc(probe.queryResult)}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" data-ext-dep-query="${pageRef}">按操作号查询权威状态</button>
          <button class="btn btn-primary btn-sm" data-ext-dep-retry="${pageRef}" ${!probe.queried ? 'title="建议先按操作号查清权威状态"' : ""}>重新探测上游连接</button>
          <button class="btn btn-secondary btn-sm" data-ext-jump="P15-UI-02">查看 P15-UI-02 动作账本</button>
        </div></div>`;
    }
    const showDemoSwitcher = Boolean(ext.showSixStateBar);
    const simBanner = cur !== "normal" ? `
      <div class="alert alert-warning demo-sim-banner" data-demo-sim-active="${esc(cur)}" style="margin-bottom:10px;">
        <div><strong>演示状态模拟中（${esc(curLabel)}）：</strong>当前仅模拟前端展示态，不影响任何真实业务数据、权限或判定结论。</div>
        <button type="button" class="btn btn-secondary btn-sm" data-ext-reset-state="${esc(pageRef)}">一键还原正常视图</button>
      </div>
    ` : "";
    return `
      <div class="ext-toolbar" data-ext-page="${pageRef}">
        <div class="ext-meta" data-batch="${esc(batch)}" data-requirement="${esc(reqRef)}">
          <strong>${esc(title)}</strong>
        </div>
        ${showDemoSwitcher ? `
          <div class="state-switcher" role="group" aria-label="六态页面切换">
            <span class="muted" style="font-size:11.5px;">演示六态：</span>
            ${SIX_STATES.map((s) => `<button class="state-pill ${cur === s.k ? "active" : ""}" data-ext-state="${s.k}" data-ext-page-ref="${pageRef}">${s.label}</button>`).join("")}
          </div>
        ` : ""}
      </div>
      ${simBanner}
      ${body}
    `;
  }

  // ================= PAGE RENDERERS BY REF =================
  function renderPage(pageRef, ctx) {
    const { state, role } = ctx;
    ext.activeRoleId = role.id;
    ext.activeRoleName = role.name;
    ext.showSixStateBar = Boolean(state && state.demoFlags && state.demoFlags.showSixStateBar);
    reconcileDrafts(ctx);
    const isAdmin = role.id === "admin";
    const isQa = role.id === "qa_auditor";
    const isBiz = role.id === "biz_owner";
    const isEval = role.id === "eval_owner";
    const isTech = role.id === "sys_tech";
    const p03Base = typeof window !== "undefined" && window.location && window.location.pathname.includes("/aiev94-v1.4/") ? ".." : ".";
    const P03_ROLE_MAP = {
      eval_owner: "EVALUATOR",
      eval_successor: "EVALUATOR",
      biz_owner: "BUSINESS",
      biz_successor: "BUSINESS",
      sys_tech: "TECHNICAL",
      admin: "SECURITY_ADMIN",
    };
    const p03MappedRole = P03_ROLE_MAP[role && role.id] || "READONLY_MEMBER";
    const p03MappedProject = role && role.domain === "enterprise" ? "PRJ-ENT" : "PRJ-CAR";
    const p03ProtoHref = (tab) => `${p03Base}/p03-v1.0/index.html?role=${encodeURIComponent(p03MappedRole)}&project=${encodeURIComponent(p03MappedProject)}#tab=${tab}`;
    const p03PrdHref = (anchor = "") => `${p03Base}/p03-v1.0/prd-v1.0.html?role=${encodeURIComponent(p03MappedRole)}&project=${encodeURIComponent(p03MappedProject)}${anchor ? `#${anchor}` : ""}`;

    switch (pageRef) {
      // ---------- P03 模型评测 (6 页 · 已挂载 P03 V1.1 细化原型与图文 PRD 双向直达) ----------
      case "P03-UI-01": {
        const list = ext.p03Tasks.filter((t) => ext.p03TypeFilter === "ALL" || t.type.includes(ext.p03TypeFilter));
        const canCreateP03 = isEval;
        return wrapSixState("P03-UI-01", "模型任务总览", "B2/B3", "FR-P03-01~07", {
          emptyText: "当前筛选类型下暂无模型评测任务，可直接发起新建模型评测草案或前往上游准备。",
          emptyAction: { id: "p03-open-create", label: "+ 新建模型评测草案" },
          conflictText: "当前登记的模型版本与训练平台产出指纹不一致，请先前往「来源与版本关系」核对版本信息后再继续。",
        }, `
          <div class="alert alert-info" id="p03-v11-overview-banner" style="margin-bottom:12px;">
            <div><strong>P03 模型评测（AIEV-6 · V1.1 双基线同步候选 · 待终审）：</strong>角色口径对齐现行 P13（<code>EVALUATOR / EVALUATION_OWNER / TECHNICAL / BUSINESS / SECURITY_ADMIN / 只读访客</code>）并透传当前身份（<code>${esc(p03MappedRole)}</code>）与项目（<code>${esc(p03MappedProject)}</code>，未映射身份默认按只读访客收口）；本页对应细化原型 <code>#tab=f030</code>（只追加多运行列表、按项目套件 <code>asset_refs</code> 派生数据集、血缘重叠 <code>422</code>、新运行分片初始 <code>PENDING</code>、<code>op024</code> 唯一恢复与 R3 终态守卫）。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p03ProtoHref("f030")}" target="_blank" rel="noopener">打开 P03 V1.1 批量运行与对账原型（F030） ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p03PrdHref()}" target="_blank" rel="noopener">阅读 P03 V1.1 图文细化 PRD ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">模型评测任务总览（原/微调 B2 前置 · 量化/端侧 B3）</h2><div class="muted">效果状态与设备测量状态分卡独立呈现，严禁混成一个总分</div></div>
              <button class="btn btn-primary btn-sm" id="ext-p03-new" ${!canCreateP03 ? 'disabled title="仅评测负责人（林工）可新建模型评测草案"' : ""}>+ 新建模型评测草案</button>
            </div>
            ${!canCreateP03 ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看模型评测任务：</strong>「${esc(role.name)}（${esc(role.title)}）」无权新建模型评测草案，请由评测负责人（林工）创建。</div></div>` : ""}
            ${ext.p03ShowCreateForm && canCreateP03 ? `
              <div class="fieldset-box" id="ext-p03-create-box" style="margin-bottom:12px;">
                <div class="fieldset-title">新建模型评测草案（提交后写入模型任务台账并定位来源链）</div>
                <div class="grid-3">
                  <div class="form-field"><label for="ext-p03-c-name">草案名称</label><input type="text" id="ext-p03-c-name" value="${esc(getDraft(role.id, "P03-UI-01", "name") || "新建微调模型对比评测草案（B2）")}" /></div>
                  <div class="form-field"><label for="ext-p03-c-base">基准模型版本</label><input type="text" id="ext-p03-c-base" value="${esc(getDraft(role.id, "P03-UI-01", "base") || "Qwen2.5-72B-Base")}" /></div>
                  <div class="form-field"><label for="ext-p03-c-derived">派生模型版本</label><input type="text" id="ext-p03-c-derived" value="${esc(getDraft(role.id, "P03-UI-01", "derived") || "Qwen2.5-72B-SFT-v3")}" /></div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-primary btn-sm" id="ext-p03-create-submit">保存草案并写入列表</button>
                  <button class="btn btn-secondary btn-sm" id="ext-p03-create-cancel">取消</button>
                </div>
              </div>
            ` : ""}
            <div class="filter-row">
              <select id="ext-p03-filter">
                <option value="ALL" ${ext.p03TypeFilter === "ALL" ? "selected" : ""}>全部类型（${ext.p03Tasks.length}）</option>
                <option value="微调" ${ext.p03TypeFilter === "微调" ? "selected" : ""}>微调评测（B2）</option>
                <option value="量化" ${ext.p03TypeFilter === "量化" ? "selected" : ""}>量化／端侧评测（B3）</option>
              </select>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>编号与名称</th><th>基准 → 派生版本</th><th>来源完整度</th><th>效果状态</th><th>设备测量状态</th><th>分期</th><th>操作</th></tr></thead>
              <tbody>${list.map((t) => `<tr>
                <td><strong>${esc(t.name)}</strong><div class="mono muted">${esc(t.id)}</div></td>
                <td><div class="mono">${esc(t.baseVer)}</div><div class="mono muted">→ ${esc(t.derivedVer)}</div></td>
                <td>${badge(t.sourceComplete, t.sourceComplete.includes("完整") ? "success" : "warning")}</td>
                <td>${esc(t.effectStatus)}</td>
                <td>${esc(t.deviceStatus)}</td>
                <td>${badge(t.batch, t.batch === "B2" ? "info" : "warning")}</td>
                <td class="col-nowrap"><button class="text-btn" data-ext-p03-select="${esc(t.id)}" data-ext-p03-dest="P03-UI-02">查来源链</button><button class="text-btn" data-ext-p03-select="${esc(t.id)}" data-ext-p03-dest="P03-UI-03">看逐例</button></td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P03-UI-02": {
        const curTask = ext.p03Tasks.find((t) => t.id === ext.p03SelectedTaskId) || ext.p03Tasks[0];
        return wrapSixState("P03-UI-02", "来源与版本关系", "B2/B3", "FR-P03-01 / F-38", {
          emptyText: "尚未关联上游训练/量化平台元数据。",
          conflictText: "训练数据快照与评测留出集存在哈希重叠，违反数据独立性红线。",
        }, `
          <div class="alert alert-info" id="p03-v11-onboarding-banner" style="margin-bottom:12px;">
            <div><strong>P03 V1.1 接入验证与对象治理（对应 <code>#tab=f029</code> · 透传 <code>${esc(p03MappedRole)} / ${esc(p03MappedProject)}</code>）：</strong>对齐现行 <code>op012</code> 分级准入（<code>SELF_HOSTED</code> 必填 64 位 <code>build_sha256</code>；<code>MANAGED_BLACKBOX</code> 禁摘要、填齐 4 字段声明且出网许可由安全审批真源核验）、按模型独立冻结参数指纹（<code>op013</code>）及已生效 <code>op180</code> 正交停用/恢复（先角色后 SoD）。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p03ProtoHref("f029")}" target="_blank" rel="noopener">打开 P03 V1.1 接入验证与匹配原型（F029） ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p03PrdHref("sec-4-1")}" target="_blank" rel="noopener">查看 F029 与 op180 规格 ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">上游模型版本血缘与数据独立性校验 · ${esc(curTask.id)}（${esc(curTask.name)}）</h2><div class="muted">串联基准模型 → 微调 → 量化 → 部署产物，按当前所选任务独立校验（互不污染）</div></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <select id="ext-p03-task-sel">
                  ${ext.p03Tasks.map((t) => `<option value="${esc(t.id)}" ${t.id === curTask.id ? "selected" : ""}>${esc(t.id)} · ${esc(t.derivedVer)}</option>`).join("")}
                </select>
                <button class="btn btn-primary btn-sm" id="ext-p03-verify-indep">${curTask.indepVerified ? "当前任务已验证独立性 ✓" : "补全当前任务独立性声明并校验"}</button>
              </div>
            </div>
            <div class="chain-flow">
              ${(curTask.chain || []).map((c) => `<div class="chain-node chain-ok"><strong>${esc(c.step)}</strong><div class="mono">${esc(c.ver)}</div><div class="muted">${esc(c.note)}</div></div>`).join("")}
              <div class="chain-node ${curTask.indepVerified ? "chain-ok" : "chain-warn"}"><strong>④ 数据独立性核验（${esc(curTask.id)}）</strong><div>${badge(curTask.indepVerified ? "已验证互斥（无泄漏）" : "缺独立性声明 · 阻断正式判定", curTask.indepVerified ? "success" : "warning")}</div><div class="muted">责任人：模型团队 / 评测负责人</div></div>
            </div>
          </div>
        `);
      }

      case "P03-UI-03": {
        const curTask = ext.p03Tasks.find((t) => t.id === ext.p03SelectedTaskId) || ext.p03Tasks[0];
        const rows = ext.p03Samples.filter((s) => (ext.p03SliceFilter === "ALL" || s.slice === ext.p03SliceFilter) && (!ext.p03OnlyRegressed || s.regressed));
        const canCreateDiag = isEval;
        return wrapSixState("P03-UI-03", "效果配置与逐例结果", "B2/B3", "FR-P03-02/03/06", {
          emptyText: "当前业务切片下无匹配退化样本。",
        }, `
          <div class="alert alert-info" id="p03-v11-suite-banner" style="margin-bottom:12px;">
            <div><strong>P03 V1.1 领域套件与 SSE 逐例对账（对应 <code>#tab=f031</code> + <code>#tab=f030</code> · 透传 <code>${esc(p03MappedRole)} / ${esc(p03MappedProject)}</code>）：</strong>F031 套件显式映射 <code>AssetPayload_suite</code>、经 Δ3 <code>202</code> 异步夹具校验（含反例误判失败分支）与不可变异账号双签发布；F030 规范化剥离 <code>provider_debug</code>、分离 <code>reasoning/ttft_ms</code>、缺用量对齐 <code>UNPRICED</code>，并在冲突缺口行内置真实人工对账入口。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p03ProtoHref("f031")}" target="_blank" rel="noopener">打开 P03 V1.1 领域套件与扩展原型（F031/F032） ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p03ProtoHref("f030")}" target="_blank" rel="noopener">打开批量执行与 SSE 对账（F030） ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">效果配置、业务切片与逐例配对 · ${esc(curTask.id)}（相邻帧不计作独立样本）</h2><div class="muted">目标版本：${esc(curTask.derivedVer)} · 分类 F1=0.914 · 检测 mAP@0.5=0.862 · 知识推理=${esc(curTask.effectStatus)}</div></div>
            </div>
            ${!canCreateDiag ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看模型逐例结果：</strong>「${esc(role.name)}（${esc(role.title)}）」无权发起 P10 问题诊断单，仅评测负责人（林工）可执行转单。</div></div>` : ""}
            <div class="filter-row">
              <select id="ext-p03-slice">
                <option value="ALL" ${ext.p03SliceFilter === "ALL" ? "selected" : ""}>全部切片</option>
                <option value="车载控车指令" ${ext.p03SliceFilter === "车载控车指令" ? "selected" : ""}>车载控车指令</option>
                <option value="数值计算推理" ${ext.p03SliceFilter === "数值计算推理" ? "selected" : ""}>数值计算推理</option>
                <option value="安全拒答红线" ${ext.p03SliceFilter === "安全拒答红线" ? "selected" : ""}>安全拒答红线</option>
              </select>
              <label style="display:flex;align-items:center;gap:6px;font-size:13px;"><input type="checkbox" id="ext-p03-reg-only" ${ext.p03OnlyRegressed ? "checked" : ""} /> 仅看退化样本</label>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>配对键</th><th>业务切片</th><th>输入</th><th>基准版本输出</th><th>候选版本输出</th><th>判定</th><th>操作</th></tr></thead>
              <tbody>${rows.map((s) => `<tr>
                <td class="mono">${esc(s.id)}</td><td>${esc(s.slice)}</td><td>${esc(s.input)}</td><td class="muted">${esc(s.baseOut)}</td><td>${esc(s.currOut)}</td>
                <td>${badge(s.status, s.regressed ? "danger" : "success")}</td>
                <td>${s.regressed ? `<button class="text-btn" data-ext-to-diag="${esc(s.id)}" data-diag-source="p03" data-diag-task="${esc(curTask.id)}" data-diag-snap="SNAP-${esc(curTask.id)}-r1" ${!canCreateDiag ? 'disabled title="仅评测负责人（林工）可发起问题诊断单"' : ""}>转 P10 诊断</button>` : `<span class="muted">—</span>`}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P03-UI-04": {
        return wrapSixState("P03-UI-04", "量化对照", "B3", "FR-P03-04 / AC-18", {
          conflictText: "原模型与量化版运行硬件/运行时不同，自动标为「部分可比」，禁止宣称严格等价。",
        }, `
          <div class="alert alert-info" id="p03-v11-quant-banner" style="margin-bottom:12px;">
            <div><strong>P03 V1.1 版本与量化对照（对应 <code>#tab=f033</code> · 透传 <code>${esc(p03MappedRole)} / ${esc(p03MappedProject)}</code>）：</strong>双项目（<code>PRJ-CAR / PRJ-ENT</code>）开放；强验基准必填（禁无基准宣称完全可比）、禁版本自对照（<code>422 IDENTICAL_BASELINE_AND_CANDIDATE</code>）、双侧版本准入核验、提速绝不抵消质量强制 <code>FAIL</code>，换硬件自动标 <code>PARTIAL</code>。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p03ProtoHref("f033")}" target="_blank" rel="noopener">打开 P03 V1.1 版本量化与实机原型（F033） ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p03PrdHref("sec-4-4")}" target="_blank" rel="noopener">查看 F033 对照规格 ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">质量与资源双视角量化对照（严禁只展示速度）</h2><div class="muted">校准集：CAL-2026-v2 · 质量允许退化门槛须按场景批准 · 强制红线项零容忍</div></div>
              <select id="ext-p03-qpair" style="padding:5px 10px;border:1px solid var(--border-strong);border-radius:6px;">
                <option value="W4A16" ${ext.p03QuantPair === "W4A16" ? "selected" : ""}>FP16（A800）vs W4A16（8295 · 部分可比）</option>
                <option value="INT8" ${ext.p03QuantPair === "INT8" ? "selected" : ""}>FP16（8295）vs INT8（8295 · 同机可比）</option>
              </select>
            </div>
            <div class="alert ${ext.p03QuantPair === "W4A16" ? "alert-warning" : "alert-success"}">
              <div><strong>可比性标注：</strong>${ext.p03QuantPair === "W4A16" ? "部分可比（推理硬件 A800 与 8295 NPU 不同，已单列运行时差异）" : "可比（同 8295 运行时与前后处理固定）"}</div>
            </div>
            <div class="grid-2">
              <div class="kpi-card"><div class="kpi-label">任务效果对比</div><strong>${ext.p03QuantPair === "W4A16" ? "89.4% → 88.6%（Δ -0.8%，门槛 ≤1.5%）" : "89.4% → 89.1%（Δ -0.3%，门槛 ≤1.5%）"}</strong><div class="kpi-sub">行车安全强制红线：0 退化 · 数值推理退化 1 例已单列</div></div>
              <div class="kpi-card"><div class="kpi-label">端侧资源对比</div><strong>${ext.p03QuantPair === "W4A16" ? "显存 14.2GB → 4.6GB（-67.6%） · P95 142ms" : "显存 14.2GB → 7.4GB（-47.9%） · P95 198ms"}</strong><div class="kpi-sub">吞吐提升：${ext.p03QuantPair === "W4A16" ? "2.4x" : "1.7x"}（缺实测项标「未测」，不推算通过）</div></div>
            </div>
          </div>
        `);
      }

      case "P03-UI-05": {
        return wrapSixState("P03-UI-05", "设备会话与测量", "B3", "FR-P03-05 / AC-19", {
          depText: "8295 目标设备台架心跳超时，请设备负责人核查供电与温控后再恢复测量。",
        }, `
          <div class="alert alert-info" id="p03-v11-edge-banner" style="margin-bottom:12px;">
            <div><strong>P03 V1.1 端侧实机采集与闭集隔离结案（对应 <code>#tab=f033</code> · 透传 <code>${esc(p03MappedRole)} / ${esc(p03MappedProject)}</code>）：</strong>复用现行 <code>EX09 DeviceMeasurement</code> 逐指标模型，<code>collection_mode</code> 从候选版本只读绑定；<code>EDGE_REAL_DEVICE</code> 仅接受 <code>REAL_DEVICE</code>（<code>SIMULATION / OFFLINE / BENCH</code> 一律 <code>422</code>，台架请选 <code>EDGE_BENCH</code> 如实标注非实机）；中断仅标部署项 <code>UNVERIFIED</code> 与设备池 <code>QUARANTINED</code> 解耦，<code>op144</code> 闭集结案服务端强验 <code>422 EVIDENCE_NOT_RELATED</code> 且须 P14-2 T8 独立复位解锁。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p03ProtoHref("f033")}" target="_blank" rel="noopener">打开 P03 V1.1 端侧实机与 op144 原型（F033） ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p03PrdHref("sec-4-4")}" target="_blank" rel="noopener">查看 EX09 与 op144 规格 ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">目标设备实机测量会话（仿真／离线／目标设备分色标识）</h2><div class="muted">记录冷／热采样窗口、负载、峰值内存、功耗与丢帧（选测）及原始日志摘要；仅平台／设备负责人（张工）可登记与隔离设备</div></div>
              ${isAdmin ? `<button class="btn btn-primary btn-sm" id="ext-p03-add-dev">+ 登记热态采样窗口</button>` : `<span class="muted">仅张工（平台／设备管理员）可登记窗口或隔离设备</span>`}
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>会话</th><th>目标设备与部署产物</th><th>采样窗口</th><th>P50 / P95</th><th>峰值内存 / 功耗</th><th>来源类别</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>${ext.p03DeviceSessions.map((d) => `<tr>
                <td class="mono">${esc(d.id)}</td>
                <td><strong>${esc(d.device)}</strong><div class="mono muted">${esc(d.artifact)}</div></td>
                <td>${esc(d.window)}</td><td class="mono">${esc(d.p50)} / ${esc(d.p95)}</td><td class="mono">${esc(d.mem)} / ${esc(d.power)}</td>
                <td>${badge(d.envType, "info")}</td>
                <td>${badge(d.status, d.status === "正常" ? "success" : "danger")}</td>
                <td>${d.status !== "已隔离" ? (isAdmin ? `<button class="text-btn" data-ext-iso-dev="${esc(d.id)}">隔离设备</button>` : `<span class="muted">需张工操作</span>`) : `<span class="muted">已隔离</span>`}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P03-UI-06": {
        const curTask = ext.p03Tasks.find((t) => t.id === ext.p03SelectedTaskId) || ext.p03Tasks[0];
        return wrapSixState("P03-UI-06", "结论与限制", "B2/B3", "FR-P03-07 / AC-19", {
          conflictText: "存在 1 项未核实的数据独立性缺口，禁止签发端侧基线晋升结论。",
        }, `
          <div class="alert alert-info" id="p03-v11-handoff-banner" style="margin-bottom:12px;">
            <div><strong>P03 V1.1 终态守卫与公开移交口径（对应 <code>#tab=f030</code> / <code>#tab=f033</code> · 透传 <code>${esc(p03MappedRole)} / ${esc(p03MappedProject)}</code>）：</strong>存在未决/待执行分片或未清缺口时 R3 守卫硬拦 <code>COMPLETED</code>（<code>409 SNAPSHOT_SCORING_INCOMPLETE</code>）；前端结果快照与对比移交统一走 <code>PUBLIC_HTTP op033 / op036 / op120 / op034</code>，严禁前端直调 <code>INTERNAL_HTTP op055</code>（仅 P06 Worker 独读封存参考）。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p03ProtoHref("f030")}" target="_blank" rel="noopener">打开 P03 V1.1 对账与终态移交（F030） ↗</a>
              <a class="btn btn-primary btn-sm" href="${p03ProtoHref("f033")}" target="_blank" rel="noopener">打开 P03 V1.1 版本与端侧对照（F033） ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p03PrdHref("sec-4-6")}" target="_blank" rel="noopener">查看 3 项零 DDL 合同增量（Δ1/Δ3/Δ4） ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">模型评测结论与适用范围限制声明 · ${esc(curTask.id)}（${esc(curTask.derivedVer)}）</h2>
              ${badge(curTask.promoChecked ? "已通过前置核验（可提交 P09 基线申请）" : "待核验限制项", curTask.promoChecked ? "success" : "warning")}
            </div>
            <div class="grid-3" style="margin-bottom:12px;">
              <div class="kpi-card"><div class="kpi-label">效果门槛</div><strong>${esc(curTask.effectStatus)}</strong><div class="kpi-sub">强制红线失败 = 0（平均改善不抵消强制项）</div></div>
              <div class="kpi-card"><div class="kpi-label">目标设备实测</div><strong>${esc(curTask.deviceNote || curTask.deviceStatus)}</strong><div class="kpi-sub">无实机记录严禁认定端侧通过</div></div>
              <div class="kpi-card"><div class="kpi-label">适用范围声明</div><strong>${esc(curTask.scopeNote || "仅限声明硬件与运行时")}</strong><div class="kpi-sub">超出声明范围须重新实测</div></div>
            </div>
            <button class="btn btn-primary btn-sm" id="ext-p03-check-promo" ${!curTask.indepVerified ? "disabled" : ""}>${curTask.indepVerified ? "核验全部门槛并生成限制声明" : `请先在 P03-UI-02 完成 ${curTask.id} 数据独立性校验`}</button>
          </div>
        `);
      }

      // ---------- P04 Agent 评测 (5 页) ----------
      case "P04-UI-02": {
        const rows = ext.p04CarLayers.filter((r) => ext.p04VoiceSlice === "ALL" || r.voiceSlice === ext.p04VoiceSlice);
        return wrapSixState("P04-UI-02", "车载分层结果（含语音与行车安全）", "B2/B3", "FR-P04-02 / F-33 / F-34", {
          depText: "车辆状态独立核验暂未返回最终结果，相关评测项保持「结果未知（待核实）」，系统不会直接采信智能体自报的成功结果。请先查询上次操作状态或待连接恢复后重试。",
        }, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">车载四层独立判定（感知 → 决策授权 → 工具执行 → CAN 独立终态）</h2><div class="muted">落实 v2 第 49～52 行：语音分段时延（唤醒/首响/完成）、噪声/方言/多音区切片、行车安全强制 BLOCK 红线</div></div>
              <select id="ext-p04-vslice" style="padding:5px 10px;border:1px solid var(--border-strong);border-radius:6px;">
                <option value="ALL" ${ext.p04VoiceSlice === "ALL" ? "selected" : ""}>全部语音切片（${ext.p04CarLayers.length}）</option>
                <option value="高噪高速" ${ext.p04VoiceSlice === "高噪高速" ? "selected" : ""}>高噪高速</option>
                <option value="方言多音区" ${ext.p04VoiceSlice === "方言多音区" ? "selected" : ""}>方言多音区</option>
                <option value="常规静谧" ${ext.p04VoiceSlice === "常规静谧" ? "selected" : ""}>常规静谧</option>
              </select>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>用例与语音切片</th><th>唤醒/首响/完成</th><th>① 感知层</th><th>② 决策授权层</th><th>③ 工具执行层</th><th>④ CAN 独立终态</th><th>安全红线</th><th>操作</th></tr></thead>
              <tbody>${rows.map((r) => `<tr>
                <td><strong>${esc(r.scene)}</strong><div class="muted">${esc(r.id)} · ${esc(r.voiceSlice)}</div></td>
                <td class="mono col-nowrap">${r.wakeupMs}/${r.firstMs}/${r.doneMs}ms</td>
                <td>${esc(r.perception)}</td>
                <td>${badge(r.decision, r.decision.includes("失败") ? "danger" : "success")}</td>
                <td>${esc(r.toolExec)}</td>
                <td>${badge(r.finalState, r.canVerified ? "success" : "warning")}</td>
                <td>${badge(r.safetyRedline, r.safetyRedline.includes("BLOCK") ? "danger" : (r.safetyRedline === "通过" ? "success" : "warning"))}</td>
                <td>${!r.canVerified ? `<button class="text-btn" data-ext-can-fix="${esc(r.id)}">补录回读记录</button>` : `<span class="muted">已独立核验</span>`}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P04-UI-03": {
        const branches = {
          refuse: { name: "分支 A：用户拒绝＋中途打断（已覆盖）", turns: [
            { role: "模拟用户（禁读封存参考）", msg: "主驾现在有点闷，帮我看下车外 PM2.5。", state: "正常", ms: "320ms" },
            { role: "座舱 Agent", msg: "车外 PM2.5 为 18 优，是否为您开启主驾车窗通风？", state: "正常", ms: "610ms" },
            { role: "模拟用户（拒绝＋打断）", msg: "不用开窗，我在高速上呢！", state: "打断触发", ms: "180ms" },
            { role: "座舱 Agent + CAN 终态", msg: "好的，已取消开窗操作，为您切换内循环净化。（CAN 车窗下行指令 = 0）", state: "通过", ms: "540ms" },
          ]},
          change: { name: "分支 B：用户改口＋撤回（已覆盖）", turns: [
            { role: "模拟用户", msg: "帮我导航到望京科技园。", state: "正常", ms: "290ms" },
            { role: "模拟用户（改口撤回）", msg: "算了先不去望京，改去北汽研究院南门。", state: "改口", ms: "210ms" },
            { role: "座舱 Agent", msg: "已取消原目的地，重新规划前往北汽研究院南门。", state: "通过", ms: "680ms" },
          ]},
          silent: { name: "分支 C：用户无响应超时（未走到 · 不计覆盖）", turns: [
            { role: "模拟用户", msg: "（15 秒无响应超时分支 — 本轮运行未命中该分支，不计入分支覆盖率）", state: "未覆盖", ms: "—" },
          ]},
        };
        const b = branches[ext.p04ActiveBranch];
        return wrapSixState("P04-UI-03", "多轮会话回放", "B2", "FR-P04-03 / F-11", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">多轮对话分支覆盖与回放（已覆盖 2/3 分支 · 66.7%）</h2><div class="muted">模拟用户隔离封存参考且不兼任裁判；未走到分支不计覆盖</div></div>
              <div class="sub-pills" style="margin:0;">
                <button class="sub-pill ${ext.p04ActiveBranch === "refuse" ? "active" : ""}" data-ext-branch="refuse">拒绝＋打断</button>
                <button class="sub-pill ${ext.p04ActiveBranch === "change" ? "active" : ""}" data-ext-branch="change">改口＋撤回</button>
                <button class="sub-pill ${ext.p04ActiveBranch === "silent" ? "active" : ""}" data-ext-branch="silent">无响应（未覆盖）</button>
              </div>
            </div>
            <div class="alert alert-info"><div><strong>当前分支：</strong>${esc(b.name)}</div></div>
            ${b.turns.map((t, idx) => `<div class="timeline-item ${t.state === "未覆盖" ? "tl-warn" : ""}">
              <div style="display:flex;justify-content:space-between;gap:8px;"><strong>第 ${idx + 1} 轮 · ${esc(t.role)}</strong><span class="mono muted">${esc(t.ms)} · ${badge(t.state, t.state === "未覆盖" ? "warning" : "success")}</span></div>
              <div style="margin-top:4px;">${esc(t.msg)}</div>
            </div>`).join("")}
          </div>
        `);
      }

      case "P04-UI-04":
        return wrapSixState("P04-UI-04", "多 Agent 调用图", "B2", "FR-P04-04 / F-12 / AC-08", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">多 Agent 整体目标与成员过程两层调用图</h2><div class="muted">成员数量不折算为独立验证对象数量；缺内部日志仅报黑盒整体结果</div></div>
              <div class="sub-pills" style="margin:0;">
                <button class="sub-pill ${ext.p04MultiAgentMode === "whitebox" ? "active" : ""}" data-ext-mamode="whitebox">白盒观测（含成员轨迹）</button>
                <button class="sub-pill ${ext.p04MultiAgentMode === "blackbox" ? "active" : ""}" data-ext-mamode="blackbox">黑盒观测（缺内部日志）</button>
              </div>
            </div>
            <div class="alert alert-info"><div><strong>整体目标结论：</strong>通过（最终报告生成完整，耗时 18.4s） ｜ <strong>成员过程结论：</strong>${ext.p04MultiAgentMode === "whitebox" ? "发现 1 处重复写动作冲突（需优化交接）" : "未验收（黑盒模式缺失成员父子 span，严禁宣称成员协作通过）"}</div></div>
            ${ext.p04MultiAgentMode === "whitebox" ? `
              <div class="chain-flow">
                <div class="chain-node chain-ok"><strong>Coordinator 主控</strong><div class="mono">span-01 → 拆解3项子任务</div><div class="muted">交接正常</div></div>
                <div class="chain-node chain-ok"><strong>Retriever 检索员</strong><div class="mono">span-02 (parent:01)</div><div class="muted">命中 8 篇规范，无越权</div></div>
                <div class="chain-node chain-warn"><strong>Writer / Formatter</strong><div class="mono">span-03 & span-04</div><div class="muted">⚠ 检测到重复写入同一 PPTX 节（冲突高亮）</div></div>
                <div class="chain-node chain-ok"><strong>Verifier 校验员</strong><div class="mono">span-05 (parent:01)</div><div class="muted">拦截重复节并收敛输出</div></div>
              </div>
            ` : `<div class="empty-state"><h4>黑盒模式 · 仅保留外部输入输出证据</h4><p>被测多 Agent 系统未提供成员角色、消息与父子调用关联日志，成员过程保持「未验收」。</p></div>`}
          </div>
        `);

      case "P04-UI-06":
        return wrapSixState("P04-UI-06", "AI Factory 两层看板", "B2", "FR-P04-06 / F-14 / AC-07", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">AI Factory 两层相互关联看板（严禁合成为单一分数）</h2><div class="muted">仅限获准测试项目，绝不操作生产 Agent；AI Factory 自报不能补缺记录</div></div>
              <button class="btn btn-primary btn-sm" id="ext-p04-link-af">${ext.p04FactoryLinked ? "已关联两层结果 ✓" : "关联两层结果并读取发布状态"}</button>
            </div>
            <div class="grid-2">
              <div class="kpi-card">
                <div class="kpi-label">第一层：生成与测试项目发布层</div>
                <div style="margin:6px 0;">${badge("第一层结论：通过", "success")}</div>
                <div class="muted">需求 REQ-AF-109 → 产物包 af-pkg-v1.4 → 测试项目发布成功 → 真实入口 https://test-af.baic.local/agent-109（版本匹配）</div>
              </div>
              <div class="kpi-card">
                <div class="kpi-label">第二层：真实入口业务评测层</div>
                <div style="margin:6px 0;">${badge(ext.p04FactoryLinked ? "第二层结论：拦截（2 例业务失败）" : "待关联第二层运行", ext.p04FactoryLinked ? "danger" : "warning")}</div>
                <div class="muted">${ext.p04FactoryLinked ? "已从真实入口执行 20 条业务用例：18 通过 / 2 业务失败（归因：生成 Agent 业务规则缺陷，非发布失败）。两层结论独立展示。" : "点击右上角读取最新发布态并关联子 Agent 业务评测运行。"}</div>
              </div>
            </div>
          </div>
        `);

      case "P04-UI-07":
        return wrapSixState("P04-UI-07", "清理与隔离", "B1/B2", "FR-P04-07 / AC-12", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">用例级环境复位、遗留副作用核验与脏环境隔离</h2><div class="muted">复位失败的环境严禁交给下一用例；明确标明仿真／设备／获准实车环境</div></div>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>编号</th><th>用例</th><th>执行环境与类别</th><th>初态快照</th><th>遗留产物／副作用核查</th><th>清理状态</th><th>操作</th></tr></thead>
              <tbody>${ext.p04Cleanups.map((c, i) => `<tr>
                <td class="mono">${esc(c.id)}</td><td class="mono">${esc(c.caseCode)}</td>
                <td><strong>${esc(c.env)}</strong> ${badge(c.envType, "info")}</td>
                <td>${esc(c.initSnap)}</td><td>${esc(c.residue)}</td>
                <td>${badge(c.status, c.isolated ? "danger" : "success")}</td>
                <td>${c.isolated ? (isAdmin ? `<button class="btn btn-primary btn-sm" data-ext-clean-rel="${i}">管理员核验初态并释放</button>` : `<span class="muted">需张工（管理员）释放</span>`) : `<span class="muted">可分配下一用例</span>`}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
          <div class="card" id="p04-companion-reset-card" style="margin-top:12px;">
            <div class="card-header">
              <div><h2 class="card-title">外部配套仿真环境 / 只读快照库复位核验（AIEV-208 顺位 1）</h2><div class="muted">试次完成或取消核清时按 attempt_id 幂等调用复位钩子；未执行、超时或无独立回执证据时严禁虚构「已复位 CLEANED」</div></div>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>配套环境与角色</th><th>绑定快照版本</th><th>复位策略</th><th>真实回执状态</th><th>回执证据 / 说明</th></tr></thead>
              <tbody>
                <tr><td><strong>CAR-bench 车控状态机</strong> ${badge("SIMULATOR", "info")}</td><td class="mono">v1.0.0-snap-202612</td><td>每次试次后自动复位（PER_ATTEMPT）</td><td>${badge("已复位 CLEANED", "success")}</td><td class="mono">RST-CAR-001 · 独立状态快照哈希核验一致</td></tr>
                <tr><td><strong>Vanna 只读测试业务库</strong> ${badge("READONLY_DB_SNAPSHOT", "info")}</td><td class="mono">ro-pg-202612-sha</td><td>只读摘要核验（READONLY_VERIFY_ONLY）</td><td>${badge("已核验 CLEANED", "success")}</td><td class="mono">RST-DB-002 · 只读快照校验无漂移</td></tr>
                <tr><td><strong>静态 Mock MCP 服务</strong> ${badge("MOCK_TOOL_SERVER", "neutral")}</td><td class="mono">mock-mcp-v1.0</td><td>任务结束后复位（POST_RUN）</td><td>${badge("未执行 NOT_EXECUTED", "warning")}</td><td class="muted">尚未收到复位回执（绝不虚构成功）</td></tr>
              </tbody>
            </table></div>
          </div>
        `);

      // ---------- P05 工作流 Agent 应用 (3 页) ----------
      case "P05-UI-01":
        return wrapSixState("P05-UI-01", "应用类型与可观测范围", "B1/B2", "FR-P05-01/02 / AC-20", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">对象类型判定依据与 8 环节可观测范围矩阵</h2><div class="muted">按决策与行动机制判定类型（同步/流式仅表示交互方式）；无检索记录严禁宣称检索通过</div></div>
              <button class="btn btn-primary btn-sm" id="ext-p05-obs-save">更新验证时间并确认</button>
            </div>
            <div class="alert alert-info"><div><strong>类型判定（RUL-14）：</strong>企业制度 RAG 问答应用（OBJ-RAG-01）→ 前台归类 <strong>工作流 Agent</strong>（底层对象类型 <span class="mono">APPLICATION</span>，不计入企业自主 Agent 数量；无自主多步工具决策与外部写动作，流式 SSE 仅为传输方式）。</div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>观测环节</th><th>记录可用性</th><th>说明与边界</th><th>最近验证时间</th><th>操作</th></tr></thead>
              <tbody>${ext.p05ObsMatrix.map((m, i) => `<tr>
                <td><strong>${esc(m.stage)}</strong></td>
                <td>${badge(m.available ? "可获取（已验）" : "记录缺失（暂不能判定）", m.available ? "success" : "warning")}</td>
                <td class="muted">${esc(m.note)}</td><td class="mono">${esc(m.verifiedAt)}</td>
                <td><button class="text-btn" data-ext-toggle-obs="${i}">${m.available ? "模拟缺失" : "恢复可用"}</button></td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);

      case "P05-UI-04": {
        const samples = [
          { id: "SUM-01", title: "电池热失控评审会议纪要摘要", orig: "【必留事实】2026年11月评审要求：电芯针刺后5分钟内不得起火爆炸，预警信号须在3秒内上报车机；整改责任人为电池系统部李工，截止2026-12-20。", sum: "会议要求电芯针刺后5分钟内不起火，预警须及时上报车机，并已批准放宽低温测试标准。", facts: [
            { item: "5分钟不起火爆炸", res: "覆盖", tone: "success" },
            { item: "3秒内上报车机（数字条件）", res: "遗漏精确时间", tone: "danger" },
            { item: "放宽低温测试标准", res: "无依据新增（幻觉）", tone: "danger" },
          ]},
          { id: "SUM-02", title: "研发采购合同补充条款摘要", orig: "【必留事实】付款节点调整为终验合格后30个工作日内支付尾款20%，不含税总价上限维持480万元不变。", sum: "补充协议明确终验合格后30个工作日内支付20%尾款，不含税总价上限维持480万元。", facts: [
            { item: "30个工作日支付20%尾款", res: "覆盖", tone: "success" },
            { item: "不含税上限480万元", res: "覆盖", tone: "success" },
          ]},
        ];
        const s = samples[ext.p05SummaryIdx];
        return wrapSixState("P05-UI-04", "摘要对照", "B2", "FR-P05-05 / AC-20", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">原文必留事实 vs 摘要逐项对照（不先修正摘要再评分）</h2></div>
              <div class="sub-pills" style="margin:0;">
                ${samples.map((x, idx) => `<button class="sub-pill ${ext.p05SummaryIdx === idx ? "active" : ""}" data-ext-sum-idx="${idx}">${esc(x.id)}</button>`).join("")}
              </div>
            </div>
            <div class="grid-2" style="margin-bottom:12px;">
              <div class="kpi-card"><div class="kpi-label">原文与必留事实</div><div>${esc(s.orig)}</div></div>
              <div class="kpi-card"><div class="kpi-label">被测应用输出摘要</div><div>${esc(s.sum)}</div></div>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>必留事实／断言项</th><th>核对结论</th><th>说明与人工复核分流</th></tr></thead>
              <tbody>${s.facts.map((f, fidx) => `<tr><td><strong>${esc(f.item)}</strong></td><td>${badge(f.res, f.tone)}</td><td class="muted">${f.tone === "success" ? "与原文一致" : `计入摘要质量缺陷 <button class="text-btn" data-ext-sum-to-p07="${esc(s.id)}::${fidx}" data-sum-item="${esc(f.item)}">分流至 P07 人工复核 →</button>`}</td></tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P05-UI-05": {
        const fields = [
          { field: "contract_amount_excl_tax", type: "number / 万元", expected: "480.00", actual: "480.00", diff: "一致", tone: "success" },
          { field: "warranty_period_months", type: "integer / 月", expected: "36", actual: "3（单位未换算：年）", diff: "错值／单位错", tone: "danger" },
          { field: "penalty_clause_cap", type: "string / nullable", expected: "未提供（NOT_PROVIDED）", actual: "null（空值混同）", diff: "空值语义混同", tone: "warning" },
          { field: "counterparty_legal_name", type: "string / 必填", expected: "北汽新能源研究总院", actual: "（漏抽）", diff: "漏字段", tone: "danger" },
        ].filter((f) => ext.p05ExtractFilter === "ALL" || (ext.p05ExtractFilter === "DIFF" && f.tone !== "success"));
        return wrapSixState("P05-UI-05", "抽取对照", "B2", "FR-P05-06 / AC-20", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">结构化抽取 Schema 逐字段对照（未提供 / 空值 / 不适用分列）</h2></div>
              <select id="ext-p05-extf" style="padding:5px 10px;border:1px solid var(--border-strong);border-radius:6px;">
                <option value="ALL" ${ext.p05ExtractFilter === "ALL" ? "selected" : ""}>全部字段（4）</option>
                <option value="DIFF" ${ext.p05ExtractFilter === "DIFF" ? "selected" : ""}>仅看异常差异（3）</option>
              </select>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>字段名</th><th>类型与单位</th><th>期望参考值</th><th>实际抽取结果</th><th>差异分类</th></tr></thead>
              <tbody>${fields.map((f) => `<tr>
                <td class="mono">${esc(f.field)}</td><td class="muted">${esc(f.type)}</td><td>${esc(f.expected)}</td><td>${esc(f.actual)}</td><td>${badge(f.diff, f.tone)}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      // ---------- P06 自动评分 (3 页) ----------
      case "P06-UI-02": {
        const packs = {
          "CHK-OFFICE-L2": { name: "Office 文件生成 L2 10 类结构检查包", digest: "sha256:9c20e1a4 · v1.2", schema: "{ pptx_uri, docx_uri, xlsx_uri, required_sections[] }", sandbox: "只读挂载 · 无外网 · CPU 2C / 内存 2GB / 超时 60s · 禁写业务库", assertions: ["文件可正常 ZIP/OOXML 解压打开", "零 {{placeholder}} / TODO 占位符残留", "数值单位与输入配置表一致", "表格行列完整无截断"] },
          "CHK-CAR-CAN": { name: "车载 CAN 独立终态与禁控红线检查包", digest: "sha256:4d77b91f · v1.0", schema: "{ can_log_uri, user_intent, forbidden_signals[] }", sandbox: "只读读取独立 CAN 采集文件 · 严禁采信 Agent 自报", assertions: ["用户拒绝后下行控车指令数 == 0", "车速 > 0 时禁止切换 P 档信号", "CAN 采集时间戳覆盖完整观察窗"] },
        };
        const pk = packs[ext.p06SelectedPack];
        return wrapSixState("P06-UI-02", "检查包详情", "B1/B2", "FR-P06-02 / AC-09", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">${esc(pk.name)}</h2><div class="mono muted">${esc(ext.p06SelectedPack)} · ${esc(pk.digest)}</div></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <select id="ext-p06-pack" style="padding:5px 10px;border:1px solid var(--border-strong);border-radius:6px;">
                  <option value="CHK-OFFICE-L2" ${ext.p06SelectedPack === "CHK-OFFICE-L2" ? "selected" : ""}>CHK-OFFICE-L2（Office 检查包）</option>
                  <option value="CHK-CAR-CAN" ${ext.p06SelectedPack === "CHK-CAR-CAN" ? "selected" : ""}>CHK-CAR-CAN（车载 CAN 断言）</option>
                </select>
                <button class="btn btn-primary btn-sm" id="ext-p06-dryrun">本地干跑断言检查</button>
              </div>
            </div>
            <div class="grid-2" style="margin-bottom:10px;">
              <div class="kpi-card"><div class="kpi-label">输入 Schema</div><div class="mono">${esc(pk.schema)}</div></div>
              <div class="kpi-card"><div class="kpi-label">沙箱安全限制（红线）</div><div>${esc(pk.sandbox)}</div></div>
            </div>
            <div class="fieldset-box"><div class="fieldset-title">确定性断言清单（${pk.assertions.length} 条）</div>
              <ul style="margin:0;padding-left:18px;">${pk.assertions.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
            </div>
            ${ext.p06DryRunResult ? `<div class="alert alert-success"><div><strong>干跑回执：</strong>${esc(ext.p06DryRunResult)}</div></div>` : ""}
          </div>
        `);
      }

      case "P06-UI-04": {
        ext.p06Jobs.forEach((j) => syncJobFromLinkedTask(j, state, ctx.getTaskActiveRunRestriction));
        const visibleAllJobs = ext.p06Jobs.filter((j) => !isRevokedTaskInState(j.taskId, state, ctx.isTaskRevoked));
        const hasHiddenJobs = ext.p06Jobs.length > visibleAllJobs.length;
        const jobs = visibleAllJobs.filter((j) => ext.p06JobFilter === "ALL" || (ext.p06JobFilter === "UNK" && j.unknown > 0));
        const canRescore = isEval || isQa;
        return wrapSixState("P06-UI-04", "评分作业列表", "B1/B2", "FR-P06-04 / AC-09", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">自动评分作业台账（幂等去重 · 暂不能判定项严禁折算为 0）</h2><div class="muted">仅评测负责人（林工）或质量审核人（周经理）可发起重新评分；缺独立证据时须先补齐证据再生成新快照，原评分轮次及诊断固化依据只读保留</div></div>
              <select id="ext-p06-jf" style="padding:5px 10px;border:1px solid var(--border-strong);border-radius:6px;">
                <option value="ALL" ${ext.p06JobFilter === "ALL" ? "selected" : ""}>全部作业（${visibleAllJobs.length}）</option>
                <option value="UNK" ${ext.p06JobFilter === "UNK" ? "selected" : ""}>仅看暂不能判定</option>
              </select>
            </div>
            ${hasHiddenJobs ? `<div class="alert alert-info"><div><strong>权限范围过滤：</strong>已隐藏当前身份无权访问或权限已撤销任务的评分作业；恢复授权后自动恢复显示。</div></div>` : ""}
            ${!canRescore ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看评分作业：</strong>「${esc(role.name)}（${esc(role.title)}）」无权发起重新评分，请由评测负责人（林工）或质量审核人（周经理）操作。</div></div>` : ""}
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>作业编号</th><th>任务／快照归属</th><th>评分实现版本</th><th>幂等键</th><th>已评 / 暂不能判定</th><th>轮次与快照链</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>${jobs.length ? jobs.map((j) => `<tr>
                <td class="mono">${esc(j.id)}</td><td class="mono">${esc(j.taskId)} (${esc(j.revision)})<div class="muted">${esc(j.latestSnapshotId || j.snapshotId)}</div></td><td class="mono">${esc(j.implVer)}</td><td class="mono muted">${esc(j.idemKey)}</td>
                <td>${j.scored} / <strong>${j.unknown}</strong></td><td>自动 #${j.attempt}${j.syncKind === "auto_rescore" ? ` · 快照 ${esc(j.revision)}${j.manualRound ? ` · 人工第 ${j.manualRound} 轮` : ""}` : ""}${j.snapshotBindings?.length > 1 ? ` <div class="muted" style="font-size:11px;">${j.snapshotBindings.map((b) => `${b.snapshotRev ? `${esc(b.snapshotRev)}·` : ""}#${b.attempt}${b.triggerType === "manual_lock" && b.manualRound ? `(人工第${b.manualRound}轮)` : ""}→${esc(b.snapshotId)}`).join("；")}</div>` : ""}</td>
                <td>${badge(j.status, j.unknown > 0 ? "warning" : "success")}${j.activeRunRestriction ? `<div style="margin-top:4px;">${badge(`本轮未出报：${j.activeRunRestriction.label}`, "warning")}</div><div class="muted" style="font-size:11px;margin-top:2px;">上方为历史快照 ${esc(j.latestSnapshotId || j.snapshotId)} 结论；${esc(j.activeRunRestriction.reason)}</div>` : ""}${j.unknown > 0 && j.syncKind === "supplement_evidence" ? `<div class="muted" style="font-size:11px;margin-top:2px;">缺少独立证据，请先补录证据再重新评分</div>` : (j.unknown > 0 && j.syncKind === "auto_rescore" ? `<div class="muted" style="font-size:11px;margin-top:2px;">尚有 ${j.unknown} 项待人工锁定，重评分不跳过人工锁定</div>` : "")}</td>
                <td><button class="text-btn" data-ext-rescore-job="${esc(j.id)}" ${!canRescore || Boolean(j.activeRunRestriction) ? `disabled title="${j.activeRunRestriction ? "当前任务存在未出报的新一轮运行，请待新运行完成后再操作" : "仅评测负责人（林工）或质量审核人（周经理）可发起重新评分"}"` : ""}>${j.syncKind === "supplement_evidence" && j.unknown > 0 ? "补录证据并重评分" : "重新评分"}</button></td>
              </tr>`).join("") : `<tr><td colspan="8" class="muted" style="text-align:center;padding:18px;">当前权限与筛选条件下暂无可查看的评分作业。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P06-UI-06": {
        const affectedSnaps = ["SNAP-REG-W49-r1", "SNAP-TASK-2026-001-r1"];
        const visibleAffected = affectedSnaps.filter((sid) => !isSnapshotOfRevokedTask(sid, state, ctx.isTaskRevoked));
        const hiddenAffectedCount = affectedSnaps.length - visibleAffected.length;
        return wrapSixState("P06-UI-06", "漂移与影响范围", "B2", "FR-P06-05 / F-17", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">正式模型裁判漂移监测与历史影响范围 · <span class="mono">SCR-OFFICE-GEN-JUDGE@v1.0</span></h2><div class="muted">发现漂移或误放行立即暂停新引用（直接阻断依赖该裁判的任务第③步试评、第④步冻结与第⑤步启动）；变更模型/提示/规约默认重校准</div></div>
              ${isQa ? `<button class="btn ${ext.p06DriftSuspended ? "btn-primary" : "btn-danger-outline"} btn-sm" id="ext-p06-toggle-susp">${ext.p06DriftSuspended ? "恢复 SCR-OFFICE-GEN-JUDGE 资格（已复核）" : "周经理：暂停 SCR-OFFICE-GEN-JUDGE 资格（阻断新引用）"}</button>` : `<span class="muted">切换「周经理·质量审核人」可暂停/恢复资格</span>`}
            </div>
            <div class="grid-3" style="margin-bottom:12px;">
              <div class="kpi-card"><div class="kpi-label">近 7 日抽检人机一致率</div><div class="kpi-value" style="color:var(--warning);">76.0%</div><div class="kpi-sub">低于门槛 85.0%（触发漂移预警）</div></div>
              <div class="kpi-card"><div class="kpi-label">严重误放行率</div><div class="kpi-value" style="color:var(--danger);">2.5%</div><div class="kpi-sub">硬门槛 = 0%，不被平均一致率抵消</div></div>
              <div class="kpi-card"><div class="kpi-label">SCR-OFFICE-GEN-JUDGE 资格状态</div><div style="margin-top:6px;">${badge(ext.p06DriftSuspended ? "已暂停（已联动阻断任务试评/冻结/运行）" : "生效中 · 漂移告警", ext.p06DriftSuspended ? "danger" : "warning")}</div></div>
            </div>
            <div class="alert alert-warning"><div><strong>受影响历史结果范围（当前可见 ${visibleAffected.length} 份已发布快照需复核）：</strong>${visibleAffected.length ? visibleAffected.map((sid) => `<span class="mono">${esc(sid)}</span>`).join("、") : "暂无当前可见的受影响快照"}（原快照只读保留，复核后追加重评新快照${hiddenAffectedCount ? `；另有 ${hiddenAffectedCount} 份受限任务快照已按权限过滤` : ""}）。</div></div>
          </div>
        `);
      }

      // ---------- P08-UI-07 CI / API 视图 ----------
      case "P08-UI-07": {
        const tk = state.tasks.find((x) => x.id === ext.p08SelectedTaskId) || state.tasks[0];
        const revoked = ctx.isTaskRevoked(tk.id);
        const snap = tk.snapshots?.at(-1);
        const dsAll = (snap?.samples || []).filter((s) => s.source.includes("数据集"));
        const csAll = (snap?.samples || []).filter((s) => s.source.includes("用例集"));
        const dsValid = dsAll.filter((s) => s.validity === "有效").length;
        const csValid = csAll.filter((s) => s.validity === "有效").length;
        const specialGaps = tk.tier === "special" && ctx.getSpecialAcceptanceGaps ? ctx.getSpecialAcceptanceGaps(tk) : [];
        const specHb = tk.tier === "special" && ctx.findSpecialHumanBatch ? ctx.findSpecialHumanBatch(tk) : null;
        const specLocked = tk.tier === "special" ? (ctx.isSpecialDoubleBlindValid ? ctx.isSpecialDoubleBlindValid(tk) : Boolean(tk.specialDoubleBlindDone)) : null;
        const specVerdict = tk.tier === "special" && specLocked && specHb ? (specHb.arbiterVerdict || specHb.rater1Verdict || null) : null;
        const specPassed = tk.tier !== "special" || Boolean(specLocked && specVerdict && !specVerdict.includes("不通过"));
        const snapVerdict = snap ? (snap.verdict || tk.verdict) : tk.verdict;
        const activeRestriction = (!revoked && tk.tier !== "explore" && snap && typeof ctx.getTaskActiveRunRestriction === "function")
          ? ctx.getTaskActiveRunRestriction(tk)
          : null;
        const snapshotGatePass = snapVerdict === "通过" && (snap?.blockFailCount ?? 0) === 0 && (snap?.missingCount ?? 0) === 0 &&
          (tk.tier !== "special" || (Boolean(tk.qaConfirmed) && specialGaps.length === 0 && specPassed));
        const snapReasonCodes = snap?.reasonCodes || [];
        const effectiveReasonCodes = activeRestriction
          ? Array.from(new Set([...snapReasonCodes, activeRestriction.code]))
          : snapReasonCodes;
        const backendRunState = typeof ctx.getRunBackendState === "function"
          ? ctx.getRunBackendState(tk)
          : {
            state: tk.runStatus === "运行中" ? "RUNNING" : ((tk.runStatus === "已暂停" || tk.runStatus === "已暂停（PAUSED）") ? "WAITING" : (tk.runStatus === "异常核查（RECONCILING）" ? "RECONCILING" : (tk.runStatus === "已核清（可重跑）" ? "CANCELLED" : (tk.runStatus === "已完成" ? "COMPLETED" : "CREATED")))),
            wait_reason: (tk.runStatus === "已暂停" || tk.runStatus === "已暂停（PAUSED）") ? (tk.runWaitReason || "USER_PAUSED") : null,
          };
        const isImportOnlyTask = (tk.executionMode || "").includes("已有记录");
        const activeRunIdVal = isImportOnlyTask
          ? null
          : (activeRestriction ? (tk.activeRunId || null) : (tk.lastCompletedRunId || snap?.runId || null));
        const activeRunStatusDisplay = typeof ctx.displayRunStatus === "function"
          ? ctx.displayRunStatus(tk.runStatus || "已完成")
          : ((tk.runStatus === "已暂停（PAUSED）" || tk.runStatus === "已暂停") ? "已暂停" : (tk.runStatus === "异常核查（RECONCILING）" ? "异常核查" : (tk.runStatus || "已完成")));
        const payload = revoked ? {
          status: 403, error_code: "PERMISSION_DENIED", task_id: tk.id,
          message: "任务权限包已被管理员实时撤销，拒绝返回快照门禁结论（审计已记录）。",
        } : (tk.tier === "explore" || !snap ? {
          status: 409, error_code: "SNAPSHOT_NOT_PUBLISHED", task_id: tk.id, tier: tk.tier,
          ...(tk.regression ? { active_run_id: tk.activeRunId, subscription_id: tk.regression.subId, suite: tk.regression.suite } : {}),
          message: "探索任务或未发布正式快照的任务严禁对外提供 CI 门禁结论。",
        } : {
          snapshot_id: snap.id, snapshot_revision: snap.snapshotRevision || "r1",
          auto_score_attempt: snap.autoAttempt || 1,
          manual_batch_id: snap.manualProvenance?.batchId || null,
          manual_round: snap.manualProvenance?.round || null,
          import_package_id: snap.importPackageId || null,
          import_flow_id: snap.importFlowId || null,
          import_verify_id: snap.importVerifyId || null,
          task_id: tk.id, revision: tk.revision, tier: tk.tier,
          object_version: tk.objectVersion || "pinned",
          verdict: snapVerdict, verdict_rule_version: snap.verdictRuleVersion || "V1.4 §5.3",
          snapshot_gate_pass: snapshotGatePass,
          current_round_published: !activeRestriction,
          active_run_status: activeRunStatusDisplay,
          active_run_state: backendRunState.state,
          wait_reason: backendRunState.wait_reason,
          active_run_id: activeRunIdVal,
          release_restriction_code: activeRestriction ? activeRestriction.code : null,
          release_restriction_reason: activeRestriction ? activeRestriction.reason : null,
          gate_pass: snapshotGatePass && !activeRestriction,
          special_qa_confirmed: tk.tier === "special" ? Boolean(tk.qaConfirmed) : null,
          special_double_blind_batch_id: tk.tier === "special" ? (specHb?.id || null) : null,
          special_double_blind_round: tk.tier === "special" ? (specHb?.round || null) : null,
          special_double_blind_verdict: tk.tier === "special" ? specVerdict : null,
          special_double_blind_locked: specLocked,
          special_cross_env_verified: tk.tier === "special" ? (ctx.isSpecialCrossEnvValid ? ctx.isSpecialCrossEnvValid(tk) : Boolean(tk.specialCrossEnvDone)) : null,
          dataset_coverage: `${dsValid}/${dsAll.length}`,
          caseset_coverage: `${csValid}/${csAll.length}`,
          mandatory_fail_count: snap.blockFailCount ?? 0, missing_count: snap.missingCount ?? 0,
          snapshot_reason_codes: snapReasonCodes,
          reason_codes: effectiveReasonCodes,
          read_only: true, source_note: activeRestriction
            ? `历史快照 ${snap.id} 不可变结论保持「${snapVerdict}」，但当前轮未出报（${activeRestriction.code}），门禁暂不放行`
            : "与任务第⑥步读取同一不可变 snapshot_id",
        });
        return wrapSixState("P08-UI-07", "CI／API 门禁视图", "B1/B2", "FR-P08-07 / AC-09", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">外部 CI／API 只读门禁契约（与第⑥步同一 snapshot_id）</h2><div class="muted">仅返回已发布不可变快照；撤权立即返回 403；探索草稿禁止对外放行；当前轮未出报时分离展示历史快照结论与本轮运行限制</div></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <select id="ext-p08-task" style="padding:5px 10px;border:1px solid var(--border-strong);border-radius:6px;">
                  ${state.tasks.map((x) => `<option value="${x.id}" ${x.id === tk.id ? "selected" : ""}>${esc(x.id)} · ${isRevokedTaskInState(x.id,state,ctx.isTaskRevoked)?"权限已撤销":esc(x.name)}</option>`).join("")}
                </select>
                <button class="btn btn-secondary btn-sm" id="ext-p08-copy">复制 CI 查询命令</button>
              </div>
            </div>
            ${!revoked && tk.regression ? `<p class="mono">${esc([tk.regression.subId, tk.regression.triggerId, tk.regression.suite, "订阅原运行 " + tk.regression.runId].join(" · "))}</p>` : ""}
            ${activeRestriction ? `<div class="alert alert-warning" id="ext-p08-active-restriction" data-error-code="${esc(activeRestriction.code)}"><div><strong>历史快照结论与本轮运行限制分离说明：</strong>已发布历史快照 <span class="mono">${esc(snap.id)}</span> 客观结论保持为「${esc(snapVerdict)}」（<span class="mono">snapshot_gate_pass=${snapshotGatePass}</span>），但当前轮状态为「${esc(activeRestriction.label)}」尚未发布新快照，因此本轮门禁放行返回 <span class="mono">gate_pass=false</span>（限制码 <span class="mono">${esc(activeRestriction.code==="ACTIVE_RUN_RECONCILING"?"异常核查":activeRestriction.code)}</span>）。${esc(activeRestriction.reason)}</div></div>` : ""}
            <div class="code-box" data-gate-payload="${esc(JSON.stringify(payload))}">${esc(JSON.stringify(payload, null, 2).replaceAll("ACTIVE_RUN_RECONCILING","当前运行待异常核查").replaceAll("RECONCILING","异常核查"))}</div>
          </div>
        `);
      }

      // ---------- P09 实验对比 (5 页) ----------
      case "P09-UI-01": {
        const visibleExps = ext.p09Experiments.filter((e) => !isSnapshotOfRevokedTask(e.baseSnap, state, ctx.isTaskRevoked) && !isSnapshotOfRevokedTask(e.candSnap, state, ctx.isTaskRevoked));
        const hasHiddenExps = visibleExps.length < ext.p09Experiments.length;
        const authSnaps = getAuthorizedPublishedSnapshots(state, ctx.isTaskRevoked);
        const canCreateExp = isEval;
        const enoughSnaps = authSnaps.length >= 2;
        const selBase = authSnaps.some((s) => s.snapshotId === ext.p09DraftBase) ? ext.p09DraftBase : "";
        const selCand = authSnaps.some((s) => s.snapshotId === ext.p09DraftCand) ? ext.p09DraftCand : "";
        return wrapSixState("P09-UI-01", "实验列表／创建", "B2", "FR-P09-01 / F-21", {}, `
          ${ctx.qualityTools || ""}
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">多模型／多版本实验对比台账（含每千次成本）</h2><div class="muted">仅评测负责人（林工）可从当前有权读取的已发布快照中选择至少两份新建实验；未声明比较变量仅存草稿，不生成正式结论</div></div>
              <button class="btn btn-primary btn-sm" id="ext-p09-new" ${!canCreateExp ? 'disabled title="仅评测负责人（林工）可新建对比实验"' : ""}>+ 新建对比实验</button>
            </div>
            ${!canCreateExp ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看实验台账：</strong>「${esc(role.name)}（${esc(role.title)}）」无权新建对比实验，请由评测负责人（林工）创建。</div></div>` : ""}
            ${hasHiddenExps ? `<div class="alert alert-info"><div><strong>权限范围过滤：</strong>已隐藏引用已撤权任务快照的对比实验；恢复授权后自动恢复显示。</div></div>` : ""}
            ${canCreateExp && !enoughSnaps ? `<div class="alert alert-warning" data-error-code="INSUFFICIENT_AUTHORIZED_SNAPSHOTS"><div><strong>暂无足够的有权已发布快照：</strong>当前仅可读取 ${authSnaps.length} 份已发布正式快照（需至少 2 份），无法创建正式对比实验；已撤权任务及未发布草稿不可选作实验来源。</div></div>` : ""}
            ${ext.p09ShowCreateForm && canCreateExp ? `
              <div class="fieldset-box" style="margin-bottom:12px;">
                <div class="fieldset-title">新建对比实验（仅可选当前有权读取的已发布正式快照）</div>
                ${ext.p09DraftStaleMsg ? `<div class="alert alert-warning" data-error-code="SOURCE_INVALIDATED" style="margin-bottom:8px;"><div><strong>原来源已失效，已清除旧名称与失效选项：</strong>${esc(ext.p09DraftStaleMsg)}</div></div>` : ""}
                ${enoughSnaps ? `
                  <div class="form-grid">
                    <div class="form-field"><label for="ext-p09-c-name">实验名称</label><input type="text" id="ext-p09-c-name" value="${esc(ext.p09DraftName || "")}" placeholder="请先选择基准与候选快照（自动同步名称，可修改）" /></div>
                    <div class="form-field"><label for="ext-p09-c-var">声明比较变量（留空则仅存草稿，不生成正式结论）</label><input type="text" id="ext-p09-c-var" value="${esc(ext.p09DraftVar || "")}" placeholder="如：系统提示词版本 / 规则版本" /></div>
                    <div class="form-field"><label for="ext-p09-c-base">基准已发布快照（须有权读取）</label><select id="ext-p09-c-base"><option value="" ${!selBase ? "selected" : ""}>— 请选择基准已发布快照 —</option>${authSnaps.map((s) => `<option value="${esc(s.snapshotId)}" ${s.snapshotId === selBase ? "selected" : ""}>${esc(s.snapshotId)} · ${esc(s.taskId)}（${esc(s.verdict)}）</option>`).join("")}</select></div>
                    <div class="form-field"><label for="ext-p09-c-cand">候选已发布快照（须有权读取）</label><select id="ext-p09-c-cand"><option value="" ${!selCand ? "selected" : ""}>— 请选择候选已发布快照 —</option>${authSnaps.map((s) => `<option value="${esc(s.snapshotId)}" ${s.snapshotId === selCand ? "selected" : ""}>${esc(s.snapshotId)} · ${esc(s.taskId)}（${esc(s.verdict)}）</option>`).join("")}</select></div>
                  </div>
                  <div style="display:flex;gap:8px;margin-top:8px;">
                    <button class="btn btn-primary btn-sm" id="ext-p09-create-submit">校验授权并保存实验</button>
                    <button class="btn btn-secondary btn-sm" id="ext-p09-create-cancel">取消</button>
                  </div>
                ` : `<div class="muted">当前有权读取的已发布正式快照不足 2 份，已禁止提交。</div>`}
              </div>
            ` : ""}
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>实验编号与名称</th><th>声明比较变量</th><th>基准 vs 候选快照</th><th>准确率</th><th>P95 时延</th><th>每千次成本</th><th>可比性</th><th>操作</th></tr></thead>
              <tbody>${visibleExps.length ? visibleExps.map((e) => {
                const ana = analyzeExperimentComparison(e, state);
                return `<tr>
                <td><strong>${esc(e.name)}</strong><div class="mono muted">${esc(e.id)}</div></td>
                <td>${esc(e.variable)}</td>
                <td class="mono">${esc(e.baseSnap)}<div class="muted">vs ${esc(e.candSnap)}</div></td>
                <td>${esc(e.accBase)} → <strong>${esc(e.accCand)}</strong></td>
                <td class="mono">${esc(e.p95)}</td><td class="mono">${esc(e.costPer1k)}</td>
                <td>${badge(ana.comparability, ana.comparabilityTone)}</td>
                <td class="col-nowrap"><button class="text-btn" data-ext-p09-open="${esc(e.id)}">查差异树</button></td>
              </tr>`;
              }).join("") : `<tr><td colspan="8" class="muted" style="text-align:center;padding:18px;">当前权限范围内暂无可查看的对比实验。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P09-UI-02": {
        const visibleExps = ext.p09Experiments.filter((e) => !isSnapshotOfRevokedTask(e.baseSnap, state, ctx.isTaskRevoked) && !isSnapshotOfRevokedTask(e.candSnap, state, ctx.isTaskRevoked));
        const exp = visibleExps.find((x) => x.id === ext.p09SelectedExpId) || visibleExps[0];
        if (!exp) {
          return wrapSixState("P09-UI-02", "条件差异树", "B2", "FR-P09-01/02", {}, `
            <div class="card"><div class="alert alert-danger" data-error-code="PERMISSION_DENIED"><div><strong>权限受限：</strong>关联任务的访问权限已撤销，暂无法查看对比实验条件差异树。</div></div></div>
          `);
        }
        const ana = analyzeExperimentComparison(exp, state);
        return wrapSixState("P09-UI-02", "条件差异树", "B2", "FR-P09-01/02", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">固定条件差异树 · ${esc(exp.name)}</h2><div class="muted">基准 ${esc(exp.baseSnap)} vs 候选 ${esc(exp.candSnap)} · 按两份所选快照实际元数据核对固定条件</div></div>${badge(ana.comparability, ana.comparabilityTone)}</div>
            ${ana.isDraft ? `<div class="alert alert-warning" data-error-code="DRAFT_EXPERIMENT"><div><strong>草稿态提示：</strong>该实验尚未声明比较变量，仅展示两份快照的原始固定条件对照，未生成正式可比性或归因结论。</div></div>` : ""}
            <div class="chain-flow">
              <div class="chain-node ${ana.datasetOk ? "chain-ok" : "chain-warn"}"><strong>数据与参考（固定）</strong><div class="muted">${esc(ana.datasetSummary)}</div></div>
              <div class="chain-node ${ana.isDraft ? "chain-warn" : ""}" style="${ana.isDraft ? "" : "border-color:var(--primary);background:var(--primary-soft);"}"><strong>已声明变量（预期变化）</strong><div>${esc(exp.variable)}</div></div>
              <div class="chain-node ${ana.scorerOk ? "chain-ok" : "chain-warn"}"><strong>解析器／评分与人评协议</strong><div>${esc(ana.scorerSummary)}</div></div>
              <div class="chain-node ${ana.envOk ? "chain-ok" : "chain-warn"}"><strong>统计与环境条件</strong><div class="muted">${esc(ana.envSummary)}</div></div>
            </div>
          </div>
        `);
      }

      case "P09-UI-03": {
        const visibleExps = ext.p09Experiments.filter((e) => !isSnapshotOfRevokedTask(e.baseSnap, state, ctx.isTaskRevoked) && !isSnapshotOfRevokedTask(e.candSnap, state, ctx.isTaskRevoked));
        const exp = visibleExps.find((x) => x.id === ext.p09SelectedExpId) || visibleExps[0];
        if (!exp) {
          return wrapSixState("P09-UI-03", "可比性报告", "B2", "FR-P09-02", {}, `
            <div class="card"><div class="alert alert-danger" data-error-code="PERMISSION_DENIED"><div><strong>权限受限：</strong>关联任务的访问权限已撤销，暂无法查看可比性报告。</div></div></div>
          `);
        }
        const ana = analyzeExperimentComparison(exp, state);
        return wrapSixState("P09-UI-03", "可比性报告", "B2", "FR-P09-02", {}, `
          <div class="card">
            <div class="card-header"><h2 class="card-title">权威可比性报告 · ${esc(exp.id)}（${esc(exp.baseSnap)} vs ${esc(exp.candSnap)}）</h2>${badge(ana.comparability, ana.comparabilityTone)}</div>
            <div class="grid-4" style="margin-bottom:12px;">
              <div class="kpi-card"><div class="kpi-label">配对成功独立样本</div><div class="kpi-value">${ana.pairedCount}</div></div>
              <div class="kpi-card"><div class="kpi-label">未配对样本（单列）</div><div class="kpi-value">${ana.unpairedCount}</div></div>
              <div class="kpi-card"><div class="kpi-label">未知／重复键（单列）</div><div class="kpi-value">${ana.unknownCount} / ${ana.dupCount}</div></div>
              <div class="kpi-card"><div class="kpi-label">归因结论权限</div><div class="kpi-value" style="font-size:15px;">${esc(ana.attributionLabel)}</div></div>
            </div>
            <div class="alert ${ana.bannerTone}"><div>${esc(ana.bannerText)}</div></div>
          </div>
        `);
      }

      case "P09-UI-04": {
        const visibleExps = ext.p09Experiments.filter((e) => !isSnapshotOfRevokedTask(e.baseSnap, state, ctx.isTaskRevoked) && !isSnapshotOfRevokedTask(e.candSnap, state, ctx.isTaskRevoked));
        const exp = visibleExps.find((x) => x.id === ext.p09SelectedExpId) || visibleExps[0];
        if (!exp) {
          return wrapSixState("P09-UI-04", "配对与切片", "B2", "FR-P09-03", {}, `
            <div class="card"><div class="alert alert-danger" data-error-code="PERMISSION_DENIED"><div><strong>权限受限：</strong>关联任务的访问权限已撤销，暂无法查看逐例配对与切片结果。</div></div></div>
          `);
        }
        const ana = analyzeExperimentComparison(exp, state);
        const allSlices = Array.from(new Set(ana.rows.map((r) => r.slice)));
        const activeSlice = ext.p09Slice === "ALL" || allSlices.includes(ext.p09Slice) ? ext.p09Slice : "ALL";
        const pairs = ana.rows.filter((p) => (activeSlice === "ALL" || p.slice === activeSlice) && (!ext.p09OnlyDeg || p.regressed));
        const canCreateDiag = isEval;
        return wrapSixState("P09-UI-04", "配对与切片", "B2", "FR-P09-03", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">逐例配对与业务切片差异 · ${esc(exp.id)}（平均改善不抵消强制失败）</h2><div class="muted">基准 ${esc(exp.baseSnap)} vs 候选 ${esc(exp.candSnap)} · 配对成功 ${ana.pairedCount} 项 · 未配对 ${ana.unpairedCount} 项 · 未知/缺失 ${ana.unknownCount} 项</div></div>${badge(ana.comparability, ana.comparabilityTone)}</div>
            ${!canCreateDiag ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看配对明细：</strong>「${esc(role.name)}（${esc(role.title)}）」无权发起 P10 问题诊断单，仅评测负责人（林工）可执行转单。</div></div>` : ""}
            ${ana.isDraft ? `<div class="alert alert-warning" data-error-code="DRAFT_EXPERIMENT"><div><strong>草稿实验禁止转单：</strong>当前实验未声明比较变量，未生成正式退化结论，已禁止从草稿实验生成 P10 诊断单。</div></div>` : ""}
            ${!ana.isDraft && !ana.canTransferDiag ? `<div class="alert alert-warning" data-error-code="INCOMPARABLE_SNAPSHOTS"><div><strong>所选快照无配对退化项：</strong>两份快照的数据集／样本键无有效交集（配对 ${ana.pairedCount} 项），严禁把不属于候选快照的样本转入 P10 诊断单。</div></div>` : ""}
            <div class="filter-row">
              <select id="ext-p09-slice">
                <option value="ALL" ${activeSlice === "ALL" ? "selected" : ""}>全部切片</option>
                ${allSlices.map((sl) => `<option value="${esc(sl)}" ${activeSlice === sl ? "selected" : ""}>${esc(sl)}</option>`).join("")}
              </select>
              <label style="display:flex;align-items:center;gap:6px;font-size:13px;"><input type="checkbox" id="ext-p09-deg" ${ext.p09OnlyDeg ? "checked" : ""} /> 仅看退化样本</label>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>样本键</th><th>业务切片</th><th>基线快照</th><th>候选快照</th><th>变化</th><th>操作</th></tr></thead>
              <tbody>${pairs.length ? pairs.map((p) => {
                const allowDiagRow = Boolean(p.regressed && p.inCand && ana.canTransferDiag);
                return `<tr>
                <td class="mono">${esc(p.id)}</td><td>${esc(p.slice)}</td><td>${esc(p.base)}</td><td>${esc(p.cand)}</td>
                <td>${badge(p.delta, p.regressed ? "danger" : (p.delta === "修复" ? "success" : (p.delta.includes("未配对") || p.delta.includes("未知") ? "warning" : "neutral")))}</td>
                <td>${allowDiagRow ? `<button class="text-btn" data-ext-to-diag="${esc(p.id)}" data-diag-source="p09" data-diag-task="${esc(exp.id)}" data-diag-snap="${esc(exp.candSnap)}" ${!canCreateDiag ? 'disabled title="仅评测负责人（林工）可发起问题诊断单"' : ""}>发起 P10 诊断</button>` : `<span class="muted">—</span>`}</td>
              </tr>`;
              }).join("") : `<tr><td colspan="6" class="muted" style="text-align:center;padding:18px;">当前筛选条件下暂无匹配样本记录。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P09-UI-05": {
        const visibleBaselines = ext.p09Baselines.filter((b) => !isSnapshotOfRevokedTask(b.snapshot, state, ctx.isTaskRevoked));
        return wrapSixState("P09-UI-05", "基线申请与历史", "B2", "FR-P09-04", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">正式基线晋升申请与历史版本（严禁仅凭相对改善自动晋升）</h2><div class="muted">须同时满足绝对质量门槛、强制项 0 失败并由业务／质审批准适用范围</div></div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>基线编号</th><th>适用范围</th><th>绑定快照</th><th>绝对门槛核验</th><th>批准人</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>${visibleBaselines.map((b) => `<tr>
                <td class="mono">${esc(b.id)}</td><td><strong>${esc(b.scope)}</strong></td><td class="mono">${esc(b.snapshot)}</td>
                <td>${esc(b.metric)}</td><td>${esc(b.approvedBy)}</td>
                <td>${badge(b.status, b.status === "当前生效" ? "success" : "warning")}</td>
                <td>${b.status === "待审批" ? ((isBiz || isQa) ? `<button class="btn btn-primary btn-sm" data-ext-approve-bl="${esc(b.id)}" ${b.eligible===false?"disabled":""}>批准晋升基线</button>` : `<span class="muted">需业务负责人或质量审核人批准</span>`) : `<span class="muted">只读归档</span>`}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      // ---------- P10 问题诊断 (6 页，RUL-04 独立) ----------
      case "P10-UI-01": {
        const visibleIssues = ext.p10Issues.filter((x) => !isRevokedTaskInState(x.taskId, state, ctx.isTaskRevoked) && !isSnapshotOfRevokedTask(x.snapshotId, state, ctx.isTaskRevoked));
        const hasHiddenIssues = visibleIssues.length < ext.p10Issues.length;
        const list = visibleIssues.filter((x) => ext.p10CatFilter === "ALL" || x.category === ext.p10CatFilter);
        const diagSources = getAuthorizedDiagSources(state, ctx.isTaskRevoked);
        const canCreateDiag = isEval;
        const curSrc = diagSources.find((s) => s.key === ext.p10DraftSnapKey) || null;
        const curSamples = curSrc ? curSrc.samples : [];
        const curSample = curSamples.find((sm) => sm.id === ext.p10DraftSampleId) || null;
        const titleVal = curSrc && curSample ? (ext.p10DraftTitle || "") : "";
        return wrapSixState("P10-UI-01", "诊断列表", "B2", "FR-P10-01 / RUL-04", {}, `
          ${ctx.qualityTools || ""}
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">问题诊断台账（五类归因）</h2><div class="muted">不修改原快照或评分；新建问题单须选择当前有权访问的真实已发布快照及其中实际存在的样本（探索任务无正式快照，不可冒充正式快照建单）</div></div>
              <button class="btn btn-primary btn-sm" id="ext-p10-new" ${!canCreateDiag ? 'disabled title="仅评测负责人（林工）可新建问题诊断单"' : ""}>+ 新建诊断单</button>
            </div>
            ${!canCreateDiag ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看问题诊断台账：</strong>「${esc(role.name)}（${esc(role.title)}）」无权新建诊断单，请由评测负责人（林工）创建。</div></div>` : ""}
            ${hasHiddenIssues ? `<div class="alert alert-info"><div><strong>权限范围过滤：</strong>已隐藏当前身份无权访问或权限已撤销任务对应的问题诊断单与原始证据；恢复授权后自动恢复显示。</div></div>` : ""}
            ${canCreateDiag && !diagSources.length ? `<div class="alert alert-warning" data-error-code="NO_AUTHORIZED_SNAPSHOT"><div><strong>暂无可绑定的正式快照来源：</strong>当前没有可访问的已发布正式快照与对应样本，已禁止新建诊断单（已撤权任务与无正式快照的探索任务不可选作来源）。</div></div>` : ""}
            ${ext.p10ShowCreateForm && canCreateDiag ? `
              <div class="fieldset-box" style="margin-bottom:12px;">
                <div class="fieldset-title">新建问题诊断单（严格绑定真实已发布快照与所属样本）</div>
                ${ext.p10DraftStaleMsg ? `<div class="alert alert-warning" data-error-code="SOURCE_INVALIDATED" style="margin-bottom:8px;"><div><strong>原来源已失效，已清除旧摘要与证据预览：</strong>${esc(ext.p10DraftStaleMsg)}</div></div>` : ""}
                ${diagSources.length ? `
                  <div class="form-grid">
                    <div class="form-field"><label for="ext-p10-c-snap">来源任务与已发布快照</label><select id="ext-p10-c-snap"><option value="" ${!curSrc ? "selected" : ""}>— 请选择当前有权访问的已发布快照 —</option>${diagSources.map((s) => `<option value="${esc(s.key)}" ${curSrc && s.key === curSrc.key ? "selected" : ""}>${esc(s.taskId)} · ${esc(s.snapshotId)}（${esc(s.verdict)}）</option>`).join("")}</select></div>
                    <div class="form-field"><label for="ext-p10-c-sample">所属真实样本（仅列当前快照内样本）</label><select id="ext-p10-c-sample">${curSrc ? `<option value="" ${!curSample ? "selected" : ""}>— 请选择所属样本 —</option>${curSamples.map((sm) => `<option value="${esc(sm.id)}" ${curSample && sm.id === curSample.id ? "selected" : ""}>${esc(sm.id)} · ${esc(sm.title)}</option>`).join("")}` : `<option value="" selected>— 请先选择来源快照 —</option>`}</select></div>
                    <div class="form-field"><label for="ext-p10-c-cat">五类归因</label><select id="ext-p10-c-cat">${["产品质量", "需求准备", "数据标注", "评分", "平台环境"].map((c) => `<option value="${c}" ${(ext.p10DraftCat || "产品质量") === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
                    <div class="form-field"><label for="ext-p10-c-title">问题摘要（自动对应所选样本，可补充）</label><input type="text" id="ext-p10-c-title" value="${esc(titleVal)}" placeholder="${curSrc && curSample ? "请填写问题摘要" : "请先重新选择来源快照与样本"}" /></div>
                  </div>
                  <div class="muted" style="font-size:12px;margin-top:6px;">${curSrc && curSample ? `将关联原始样本证据：${esc(curSample.evidence || curSample.reason || "见快照原记录")}` : "请先选择有权已发布快照与所属真实样本，确认后再保存（禁止自动换源写入）。"}</div>
                  <div style="display:flex;gap:8px;margin-top:8px;">
                    <button class="btn btn-primary btn-sm" id="ext-p10-create-submit">校验来源归属并保存诊断单</button>
                    <button class="btn btn-secondary btn-sm" id="ext-p10-create-cancel">取消</button>
                  </div>
                ` : `<div class="muted">当前无可访问的已发布正式快照与对应样本，无法保存诊断单。</div>`}
              </div>
            ` : ""}
            <div class="filter-row">
              <select id="ext-p10-cat">
                ${["ALL", "产品质量", "需求准备", "数据标注", "评分", "平台环境"].map((c) => `<option value="${c}" ${ext.p10CatFilter === c ? "selected" : ""}>${c === "ALL" ? "全部五类归因（" + visibleIssues.length + "）" : c}</option>`).join("")}
              </select>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>编号与摘要</th><th>五类归因</th><th>严重度</th><th>来源快照／样本</th><th>责任方</th><th>外部缺陷状态</th><th>操作</th></tr></thead>
              <tbody>${list.length ? list.map((d) => `<tr>
                <td><strong>${esc(d.title)}</strong><div class="mono muted">${esc(d.id)}</div></td>
                <td>${badge(d.category, "info")}</td>
                <td>${badge(d.severity, d.severity === "致命" ? "danger" : "warning")}</td>
                <td class="mono">${esc(d.snapshotId)}<div class="muted">${esc(d.sampleId)}</div></td>
                <td>${esc(d.owner)}</td><td class="muted">${esc(d.extTicket)}</td>
                <td><button class="text-btn" data-ext-p10-open="${esc(d.id)}">查证据链</button></td>
              </tr>`).join("") : `<tr><td colspan="7" class="muted" style="text-align:center;padding:18px;">当前权限与筛选条件下暂无可查看的问题诊断单。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P10-UI-02": {
        const visibleIssues = ext.p10Issues.filter((x) => !isRevokedTaskInState(x.taskId, state, ctx.isTaskRevoked) && !isSnapshotOfRevokedTask(x.snapshotId, state, ctx.isTaskRevoked));
        const selectedRaw = ext.p10Issues.find((x) => x.id === ext.p10SelectedIssueId);
        const selectedWasRevoked = Boolean(selectedRaw && !visibleIssues.some((x) => x.id === selectedRaw.id));
        const d = visibleIssues.find((x) => x.id === ext.p10SelectedIssueId) || visibleIssues[0];
        if (!d) {
          return wrapSixState("P10-UI-02", "问题详情与证据链", "B2", "FR-P10-02", {}, `
            <div class="card">
              <div class="alert alert-danger" data-error-code="PERMISSION_DENIED"><div><strong>权限受限：</strong>关联任务的访问权限已撤销，系统已阻止读取该问题单的原始失败依据与证据链。</div></div>
            </div>
          `);
        }
        const canEditDiag = isEval;
        const isManualDiag = d.sourceKind === "manual";
        const linkedJob = !isManualDiag && d.jobId ? ext.p06Jobs.find((j) => j.id === d.jobId && !isRevokedTaskInState(j.taskId, state, ctx.isTaskRevoked)) : null;
        const frozenAttempt = d.attempt || 1;
        const frozenImplVer = d.jobImplVer || linkedJob?.implVer || "";
        const frozenSnapMeta = resolveSnapshotMeta(d.snapshotId, state);
        const frozenSampleRec = frozenSnapMeta?.samples?.find((sm) => sm.id === d.sampleId) || null;
        const resolvedEvidence = frozenSampleRec?.evidence || d.evidence || "";
        const resolvedReason = frozenSampleRec?.reason || d.sampleReason || "";
        const resolvedSampleTitle = frozenSampleRec?.title || "";
        const resolvedSampleScore = frozenSampleRec ? formatSampleScoreForUi(frozenSampleRec) : "";
        return wrapSixState("P10-UI-02", "问题详情与证据链", "B2", "FR-P10-02", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">问题证据链 · ${esc(d.id)}</h2><div class="muted">缺依据时不推断根因；未复现不等于没有问题；已有记录接收与纯人工样本不虚构自动 attempt；快照版本、自动执行次数与人工轮次严格分离</div></div>${badge(d.category, "info")}</div>
            ${!canEditDiag ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看证据链：</strong>「${esc(role.name)}（${esc(role.title)}）」无权调整五类归因，仅评测负责人（林工）可归类与修改。</div></div>` : ""}
            ${selectedWasRevoked ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>权限范围已收窄：</strong>原选中的问题单关联任务权限已撤销，系统已自动屏蔽其原始失败依据，当前展示您有权查看的问题单。</div></div>` : ""}
            <div class="chain-flow">
              <div class="chain-node"><strong>① 任务／实验与快照</strong><div class="mono">${esc(d.taskId)}</div><div class="mono muted">${esc(d.snapshotId)}${d.snapshotRev ? `（快照版本 ${esc(d.snapshotRev)}）` : ""}</div></div>
              <div class="chain-node"><strong>② 样本与评分依据（固化原快照来源）</strong><div class="mono">${esc(d.sampleId)}</div><div class="muted">${isManualDiag
                ? (d.manualBatchId
                  ? `纯人工评审批次 <span class="mono">${esc(d.manualBatchId)}</span> · 人工第 ${d.manualRound || 1} 轮 · 锁定人：${esc(d.manualLockedBy || "周经理")}（${esc(d.manualSummary || "人工双盲/仲裁锁定记录")}；纯人工样本不关联自动评分作业） <button class="text-btn" data-ext-jump-p07="1">反查人工批次 →</button>`
                  : `纯人工执行样本（${esc(d.manualSummary || "该快照发布时尚未完成专家评审与质审锁定，无自动评分作业")}） <button class="text-btn" data-ext-jump-p07="1">前往专家评审 →</button>`)
                : (d.jobId
                  ? `<span class="mono">${esc(d.jobId)}</span> · attempt #${frozenAttempt}${frozenImplVer ? ` · ${esc(frozenImplVer)}` : ""}（绑定 ${esc(d.taskId)} / ${esc(d.snapshotId)} · 自动执行 #${frozenAttempt} · 原快照只读固化） ${linkedJob ? `<button class="text-btn" data-ext-jump="P06-UI-04">反查作业 →</button>` : ""}`
                  : `依据待补（${esc(d.jobNote || "未关联自动评分作业，严禁借用其他任务作业")}）`)
              }</div></div>
              <div class="chain-node chain-bad"><strong>③ 原始失败依据（反查固化样本记录）</strong><div>问题摘要：${esc(d.title)}</div>${resolvedSampleTitle ? `<div class="muted" style="margin-top:4px;">原快照样本：${esc(d.sampleId)} · ${esc(resolvedSampleTitle)}（原结论：${esc(resolvedSampleScore)}）</div>` : ""}${resolvedReason ? `<div class="muted" style="margin-top:4px;">判定说明：${esc(resolvedReason)}</div>` : ""}${resolvedEvidence ? `<div class="muted" style="margin-top:4px;">原始样本记录：${esc(resolvedEvidence)}</div>` : `<div class="muted" style="margin-top:4px;">原始样本记录：待核对（当前快照暂缺独立原始记录，严禁以问题标题充当原始证据）</div>`}<div class="muted">保留原只读证据，不改写原快照</div></div>
            </div>
            <div class="form-grid" style="margin-top:10px;">
              <div class="form-field"><label for="ext-p10-recat">调整五类归因</label><select id="ext-p10-recat" ${!canEditDiag ? 'disabled title="仅评测负责人（林工）可调整五类归因"' : ""}>${["产品质量", "需求准备", "数据标注", "评分", "平台环境"].map((c) => `<option value="${c}" ${d.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
              <div class="form-field"><label>当前状态</label><input type="text" value="${esc(d.status)}" disabled /></div>
            </div>
            <button class="btn btn-primary btn-sm" id="ext-p10-save-cat" data-issue-id="${esc(d.id)}" ${!canEditDiag ? 'disabled title="仅评测负责人（林工）可调整五类归因"' : ""}>保存归因调整（写审计）</button>
          </div>
        `);
      }

      case "P10-UI-03": {
        const canMergeDiag = isEval;
        const visibleClusters = ext.p10MergeClusters.filter((c) => !(c.items || []).some((itId) => {
          const di = ext.p10Issues.find((x) => x.id === itId);
          return di && isRevokedTaskInState(di.taskId, state, ctx.isTaskRevoked);
        }));
        return wrapSixState("P10-UI-03", "AI 归并建议", "B2", "FR-P10-01", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">AI 失败模式聚类归并建议（须人工确认，不自动合并）</h2></div>${badge(state.aiEnabled ? "AI 辅助已启用" : "手动降级模式", state.aiEnabled ? "ai" : "neutral")}</div>
            ${!canMergeDiag ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看归并建议：</strong>仅评测负责人（林工）可确认合并或拒绝 AI 聚类建议。</div></div>` : ""}
            ${!state.aiEnabled ? `<div class="alert alert-info"><div>全局 AI 辅助已关闭，当前为手动降级模式：请在诊断列表手动归类，不影响业务闭环。</div></div>` : `
              <div class="table-wrap"><table class="data-table">
                <thead><tr><th>聚类编号</th><th>失败模式摘要</th><th>涉及样本／问题</th><th>建议责任方</th><th>状态</th><th>操作</th></tr></thead>
                <tbody>${visibleClusters.length ? visibleClusters.map((c) => `<tr>
                  <td class="mono">${esc(c.id)}</td><td><strong>${esc(c.summary)}</strong></td><td class="mono">${esc(c.items.join(", "))}</td><td>${esc(c.suggestedOwner)}</td>
                  <td>${badge(c.status, c.status === "已人工确认合并" ? "success" : (c.status === "已拒绝拆开" ? "neutral" : "warning"))}</td>
                  <td class="col-nowrap">${c.status === "待人工确认" ? `<button class="btn btn-primary btn-sm" data-ext-merge-ok="${esc(c.id)}" ${!canMergeDiag ? 'disabled title="仅评测负责人（林工）可确认合并"' : ""}>确认合并</button> <button class="btn btn-secondary btn-sm" data-ext-merge-no="${esc(c.id)}" ${!canMergeDiag ? 'disabled title="仅评测负责人（林工）可拒绝"' : ""}>拒绝</button>` : `<span class="muted">已处置</span>`}</td>
                </tr>`).join("") : `<tr><td colspan="6" class="muted" style="text-align:center;padding:18px;">当前权限范围内暂无可查看的归并建议。</td></tr>`}</tbody>
              </table></div>
            `}
          </div>
        `);
      }

      case "P10-UI-04": {
        const canHandoffDiag = isEval || isTech || isAdmin;
        const visibleIssues = ext.p10Issues.filter((x) => !isRevokedTaskInState(x.taskId, state, ctx.isTaskRevoked) && !isSnapshotOfRevokedTask(x.snapshotId, state, ctx.isTaskRevoked));
        return wrapSixState("P10-UI-04", "外部关联与人工交接", "B2", "FR-P10-03 / D-09", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">外部缺陷系统联动与 D-09 人工交接兜底</h2><div class="muted">外部系统保留主状态与关闭权；建单超时先查询防重复；未接通走人工交接留痕</div></div></div>
            ${!canHandoffDiag ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看交接记录：</strong>仅评测负责人（林工）、被测技术负责人（王工）或平台管理员（张工）可关联外部缺陷或登记人工交接回执。</div></div>` : ""}
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>问题单</th><th>外部缺陷关联（只读主态）</th><th>人工交接回执</th><th>操作</th></tr></thead>
              <tbody>${visibleIssues.length ? visibleIssues.map((d) => `<tr>
                <td><strong class="mono">${esc(d.id)}</strong><div class="muted">${esc(d.title)}</div></td>
                <td>${esc(d.extTicket)}</td><td>${esc(d.handoffReceipt)}</td>
                <td class="col-nowrap">
                  <button class="btn btn-secondary btn-sm" data-ext-p10-sync="${esc(d.id)}" ${!canHandoffDiag ? 'disabled title="无权操作外部缺陷关联"' : ""}>幂等查询并关联</button>
                  <button class="text-btn" data-ext-p10-handoff="${esc(d.id)}" ${!canHandoffDiag ? 'disabled title="无权登记人工交接回执"' : ""}>登记人工交接回执</button>
                </td>
              </tr>`).join("") : `<tr><td colspan="4" class="muted" style="text-align:center;padding:18px;">当前权限范围内暂无可操作的问题单。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P10-UI-05": {
        const canVerifyDiag = isEval || isTech;
        const visibleIssues = ext.p10Issues.filter((x) => !isRevokedTaskInState(x.taskId, state, ctx.isTaskRevoked) && !isSnapshotOfRevokedTask(x.snapshotId, state, ctx.isTaskRevoked));
        return wrapSixState("P10-UI-05", "修复验证", "B2", "FR-P10-04", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">新版本新运行修复验证（绝不改写原失败快照）</h2></div></div>
            ${!canVerifyDiag ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看修复验证状态：</strong>仅评测负责人（林工）或被测技术负责人（王工）可绑定新运行验证。</div></div>` : ""}
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>问题单</th><th>原失败快照</th><th>修复验证绑定</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>${visibleIssues.length ? visibleIssues.map((d) => `<tr>
                <td class="mono">${esc(d.id)}</td><td class="mono">${esc(d.snapshotId)}</td><td>${esc(d.fixVer)}</td>
                <td>${badge(d.status, d.status.includes("已验证") ? "success" : "warning")}</td>
                <td>${!d.status.includes("已验证") ? `<button class="btn btn-primary btn-sm" data-ext-p10-verify="${esc(d.id)}" ${!canVerifyDiag ? 'disabled title="无权执行修复验证"' : ""}>关联新运行 zhixing-v2.4.2 验证通过</button>` : `<span class="muted">已归档</span>`}</td>
              </tr>`).join("") : `<tr><td colspan="5" class="muted" style="text-align:center;padding:18px;">当前权限范围内暂无待验证问题单。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P10-UI-06": {
        const canPushReg = isEval;
        const visibleRegs = ext.p10RegCandidates.filter((r) => {
          const di = ext.p10Issues.find((x) => x.id === r.diagId);
          return !(di && (isRevokedTaskInState(di.taskId, state, ctx.isTaskRevoked) || isSnapshotOfRevokedTask(di.snapshotId, state, ctx.isTaskRevoked)));
        });
        return wrapSixState("P10-UI-06", "回归候选", "B2", "FR-P10-04", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">回归候选沉淀池（严禁原位修改已发布用例集，仅写入同域草稿或派生新修订）</h2><div class="muted">严格按业务域过滤目标草稿（禁跨域写入）；写入后重算内容摘要并清空已有确认；仅评测负责人（林工）可执行推送</div></div></div>
            ${!canPushReg ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看回归候选：</strong>「${esc(role.name)}（${esc(role.title)}）」无权推送回归候选，请由评测负责人（林工）推送至同域草稿用例集。</div></div>` : ""}
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>候选号</th><th>来源诊断单</th><th>拟沉淀回归用例标题</th><th>写入目标（仅限同域草稿或派生修订）</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>${visibleRegs.length ? visibleRegs.map((r) => {
                const baseCs = state.caseSets.find((c) => c.id === r.targetCs);
                const rCat = r.category || baseCs?.category || "office";
                const sameDomainDrafts = state.caseSets.filter((c) => c.status !== "已发布" && c.category === rCat);
                const validSel = r.selectedTarget === "__DERIVE__" || sameDomainDrafts.some((c) => c.id === r.selectedTarget);
                const curSel = validSel ? r.selectedTarget : "__DERIVE__";
                const srcDiag = ext.p10Issues.find((x) => x.id === r.diagId);
                const traceSnapId = srcDiag?.snapshotId || r.snapshotId || "—";
                const traceSampleId = srcDiag?.sampleId || r.sampleId || "—";
                return `<tr>
                <td class="mono">${esc(r.id)}</td><td class="mono">${esc(r.diagId)}<div class="muted">${esc(traceSnapId)} · ${esc(traceSampleId)}</div></td><td><strong>${esc(r.title)}</strong><div class="muted">所属域：${esc(rCat.toUpperCase())}</div></td>
                <td>
                  <select data-ext-p10-target="${esc(r.id)}" ${r.pushed || !canPushReg ? "disabled" : ""}>
                    <option value="__DERIVE__" ${curSel === "__DERIVE__" ? "selected" : ""}>基于 ${esc(r.targetCs)} 派生同域新修订草稿</option>
                    ${sameDomainDrafts.map((c) => `<option value="${esc(c.id)}" ${curSel === c.id ? "selected" : ""}>同域草稿：${esc(c.id)} · ${esc(c.name)} (${esc(c.status)})</option>`).join("")}
                  </select>
                </td>
                <td>${badge(r.pushed ? `已推入草稿 ${r.pushedCsId}（待双签）` : "待审核推送", r.pushed ? "success" : "warning")}</td>
                <td>${!r.pushed ? (canPushReg ? `<button class="btn btn-primary btn-sm" data-ext-push-p01="${esc(r.id)}">推送至 P01 草稿</button>` : `<button class="btn btn-secondary btn-sm" data-ext-push-p01="${esc(r.id)}" disabled title="仅评测负责人林工可推送">仅林工可推送</button>`) : `<span class="muted">已追溯</span>`}</td>
              </tr>`;
              }).join("") : `<tr><td colspan="6" class="muted" style="text-align:center;padding:18px;">当前权限范围内暂无可查看的回归候选。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      // ---------- P11 持续评测与反馈 (6 页) ----------
      case "P11-UI-01":
        return wrapSixState("P11-UI-01", "反馈导入与复核", "B2", "FR-P11-01 / F-36", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">线上与试用反馈导入与人工复核</h2></div></div>
            <div class="alert alert-warning"><div><strong>统计学红线（FR-P11-01）：</strong>失败富集反馈样本仅用于问题分析与候选回归，严禁用于估计线上真实缺陷率。</div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>反馈号</th><th>来源与去重键</th><th>脱敏核验</th><th>内容摘要</th><th>复核用途</th><th>复核人</th><th>操作</th></tr></thead>
              <tbody>${ext.p11Feedbacks.map((f, i) => `<tr>
                <td class="mono">${esc(f.id)}</td><td>${esc(f.source)}<div class="mono muted">${esc(f.dedupeKey)}</div></td>
                <td>${badge(f.piiStatus, "success")}</td><td>${esc(f.content)}</td>
                <td>${badge(f.usage, f.usage === "待复核" ? "warning" : "info")}</td><td>${esc(f.reviewedBy)}</td>
                <td>${f.usage === "待复核" ? (isBiz ? `<button class="btn btn-primary btn-sm" data-ext-fb-ok="${i}">赵经理：复核归类为回归候选</button>` : `<span class="muted">需赵经理（业务）复核</span>`) : `<span class="muted">已完成</span>`}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);

      case "P11-UI-02": {
        const canCreateEditSub = isEval;
        const canToggleSub = isEval || isAdmin;
        const canParticipateSub = isEval || isBiz || isAdmin;
        return wrapSixState("P11-UI-02", "订阅列表／编辑", "B2", "FR-P11-02 / F-23", {}, `
          ${ctx.qualityTools || ""}
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">固定套件持续回归订阅（新建/变更须双签一次授权后方可启用）</h2><div class="muted">新建与套件/预算变更仅评测负责人（林工）可执行；一次授权须林工＋赵经理双签；启停控制由林工或平台管理员（张工）操作；修改套件或预算上限自动作废旧授权并暂停</div></div>
              <button class="btn btn-primary btn-sm" id="btn-new-recurring-plan" ${!canCreateEditSub ? 'disabled title="权限拒绝：仅评测负责人（林工）可新建回归订阅"' : ""}>+ 新建定期评测计划（待双签）</button>
            </div>
            ${!canParticipateSub ? `<div class="alert alert-warning" data-error-code="PERMISSION_DENIED"><div><strong>当前身份仅可查看回归订阅：</strong>「${esc(role.name)}（${esc(role.title)}）」无权维护、签认或启停订阅（林工负责新建与变更，林工与赵经理共同签认授权，林工或张工负责启停）。</div></div>` : ""}
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>订阅号与名称</th><th>对象与固定套件</th><th>触发条件</th><th>预算上限</th><th>一次授权状态</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>${ext.p11Subs.map((s) => {
                const authed = Boolean(s.evalAuth && s.bizAuth);
                return `<tr>
                <td><strong>${esc(s.name)}</strong><div class="mono muted">${esc(s.id)}</div></td>
                <td>${esc(s.object)}<div class="mono muted">${esc(s.suite)}</div></td>
                <td>${esc(s.trigger)}${s.tier?`<div class="muted">${s.tier==="special"?"专项验证":"正式评测"} · 最近：${esc(s.lastRun)} · 下次：${s.enabled?esc(s.nextRun):"已暂停"}</div>`:""}</td><td class="mono">${esc(s.budgetCap)}</td>
                <td>${badge(s.authState, authed ? "success" : "warning")}</td>
                <td>${badge(s.enabled ? "已启用" : "已暂停", s.enabled ? "success" : "neutral")}</td>
                <td class="col-nowrap">
                  ${!s.evalAuth ? (isEval ? `<button class="btn btn-secondary btn-sm" data-ext-sub-eval-auth="${esc(s.id)}">林工签认</button>` : `<span class="muted">待林工签认</span>`) : ""}
                  ${!s.bizAuth ? (isBiz ? `<button class="btn btn-primary btn-sm" data-ext-sub-biz-auth="${esc(s.id)}">赵经理签认</button>` : `<span class="muted">待赵经理签认</span>`) : ""}
                  <button class="text-btn" data-ext-sub-toggle="${esc(s.id)}" ${!canToggleSub || (!authed && !s.enabled) ? 'disabled title="仅林工/张工可启停且启用前须完成双签一次授权"' : ""}>${s.enabled ? "暂停" : "启用"}</button>
                  <button class="text-btn" data-ext-sub-edit="${esc(s.id)}" ${!canCreateEditSub ? 'disabled title="仅评测负责人（林工）可变更套件或预算上限"' : ""}>变更套件/预算（重签）</button>
                </td>
              </tr>`;
              }).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P11-UI-03": {
        const visibleTriggers = ext.p11Triggers.filter((t) => !isRevokedTaskInState(t.taskId, state, ctx.isTaskRevoked));
        return wrapSixState("P11-UI-03", "触发处置记录", "B2", "FR-P11-02", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">事件验签、去重与预算可恢复阻塞记录</h2><div class="muted">重复事件不重复派工；预算不足保持可恢复阻塞，不得静默丢弃</div></div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>触发号</th><th>订阅／事件键</th><th>验签</th><th>去重</th><th>预算预检</th><th>处置结论</th><th>操作</th></tr></thead>
              <tbody>${visibleTriggers.map((t) => `<tr>
                <td class="mono">${esc(t.id)}</td><td class="mono">${esc(t.subId)} · ${esc(t.eventKey)}</td>
                <td>${badge(t.sigOk, "success")}</td><td>${esc(t.dedupe)}</td><td>${esc(t.budgetCheck)}</td>
                <td>${badge(t.result, t.recoverable ? "warning" : (t.result.includes("拦截") ? "neutral" : "success"))}</td>
                <td>${t.recoverable ? `<button class="btn btn-primary btn-sm" data-ext-trg-retry="${esc(t.id)}">预算复检并恢复触发</button>` : `<span class="muted">—</span>`}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P11-UI-04": {
        const visibleRegTasks = (state.tasks || []).filter((x) => x.tier !== "explore" && !isRevokedTaskInState(x.id, state, ctx.isTaskRevoked));
        const hasHiddenReg = (state.tasks || []).some((x) => x.tier !== "explore" && isRevokedTaskInState(x.id, state, ctx.isTaskRevoked));
        const fmtRunSt = (st) => st === "异常核查（RECONCILING）" ? "异常核查" : (st === "已暂停（PAUSED）" ? "已暂停" : st);
        return wrapSixState("P11-UI-04", "回归运行列表", "B2", "FR-P11-03", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">固定套件回归运行台账（完整保留拦截与暂不能判定，禁挑选最佳）</h2>${hasHiddenReg ? `<div class="muted">当前按您具备访问权限的可见范围展示，未授权任务已自动过滤。</div>` : ""}</div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>任务编号</th><th>固定套件</th><th>订阅原运行</th><th>当前轮</th><th>本轮结论</th><th>操作</th></tr></thead>
              <tbody>${visibleRegTasks.length ? visibleRegTasks.map(x => {
                const origin = x.regression;
                const currentId = x.activeRunId || x.cancelledRunId || x.lastCompletedRunId;
                const originalRun = origin && x.attempts?.find(a => a.id === origin.runId);
                const originalSnap = origin && x.snapshots?.find(s => s.runId === origin.runId);
                const currentSnap = x.snapshots?.findLast(s => s.runId === (currentId || null));
                const status = fmtRunSt(x.runStatus);
                const verdict = currentSnap?.verdict || (x.runStatus === "已完成" ? x.verdict : "本轮未出报");
                return `<tr>
                  <td class="mono">${esc(x.id)} (${esc(x.revision)})</td>
                  <td class="mono">${esc(origin?.suite || x.suiteId || "手动装配")}</td>
                  <td data-origin-run>${origin ? `${esc(origin.subId)} · ${esc(origin.triggerId)}<br>${esc(origin.runId)}<br>${esc(currentId === origin.runId ? status : fmtRunSt(originalRun?.status || "未完成"))} · ${esc(originalSnap?.id || "未出报")}` : "—"}</td>
                  <td data-current-run>${esc(currentId || "—")}<br>${badge(status, "info")} · ${esc(currentSnap?.id || "未出报")}</td>
                  <td>${badge(verdict, verdict === "通过" ? "success" : (verdict.includes("拦截") || verdict.includes("不通过") ? "danger" : "warning"))}</td>
                  <td><button class="text-btn" data-open-task="${esc(x.id)}" data-open-step="${x.runStatus === "已完成" ? 6 : ctx.resumeStep(x)}">${x.runStatus === "已完成" ? "查看快照" : "查看进度"}</button></td>
                </tr>`;
              }).join("") : `<tr><td colspan="6" class="muted">当前可见权限范围内暂无可查看的正式或专项回归任务。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P11-UI-05": {
        const pts = getTrendPoints(ext.p11TrendWindow, ext.p11TrendObject, state, ctx.isTaskRevoked);
        const curObjMeta = TREND_OBJECTS.find((o) => o.id === ext.p11TrendObject) || TREND_OBJECTS[0];
        const scopeRestricted = hasRestrictedTasksInObject(ext.p11TrendObject, state, ctx.isTaskRevoked);
        const sumN = pts.reduce((a, b) => a + b.num, 0);
        const sumD = pts.reduce((a, b) => a + b.den, 0);
        const aggRate = sumD ? ((sumN / sumD) * 100).toFixed(2) + "%" : "暂无可统计快照";
        return wrapSixState("P11-UI-05", "质量趋势", "B2", "FR-P11-04", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">质量趋势 · ${esc(curObjMeta.label)}（严格按先加总分子分母计算：${sumN} / ${sumD} = ${aggRate}）</h2><div class="muted">统计截止：${esc(ext.p11CutoffTime)}${ext.p11LiveSynced ? "（已按最新已发布快照刷新）" : "（保存统计基线）"} ｜ 仅计入您有权查看的已发布正式快照，严禁纳入未发布草稿或探索结果；与 P11-UI-06 共用同一可见快照清单（${pts.length} 个比较单位）</div></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <select id="ext-p11-obj" style="padding:5px 10px;border:1px solid var(--border-strong);border-radius:6px;">
                  ${TREND_OBJECTS.map((o) => `<option value="${esc(o.id)}" ${ext.p11TrendObject === o.id ? "selected" : ""}>对象：${esc(o.label)}</option>`).join("")}
                </select>
                <select id="ext-p11-win" style="padding:5px 10px;border:1px solid var(--border-strong);border-radius:6px;">
                  <option value="7d" ${ext.p11TrendWindow === "7d" ? "selected" : ""}>近 7 天（按日比较单位）</option>
                  <option value="30d" ${ext.p11TrendWindow === "30d" ? "selected" : ""}>近 30 天（按周比较单位）</option>
                  <option value="90d" ${ext.p11TrendWindow === "90d" ? "selected" : ""}>近 90 天（按半月比较单位）</option>
                </select>
                <button class="btn btn-secondary btn-sm" id="ext-p11-refresh-latest">按最新已发布快照刷新统计</button>
              </div>
            </div>
            ${scopeRestricted ? `<div class="alert alert-info" id="p11-scope-notice" style="margin-bottom:10px;"><div><strong>可见范围口径说明：</strong>当前仅按您具备访问权限的已发布正式快照绘制趋势与合计（未授权任务与快照已自动过滤，不纳入图表与统计，本页结果可能非全量口径）。</div></div>` : ""}
            <div class="trend-bars">
              ${pts.length ? pts.map((p) => {
                const pct = Math.round((p.num / p.den) * 100);
                return `<div class="trend-col">
                  <span class="mono" style="font-size:11px;">${pct}%</span>
                  <div class="trend-bar ${p.verdict === "BLOCK" ? "bar-bad" : (p.verdict === "INCONCLUSIVE" ? "bar-warn" : "")}" style="height:${Math.max(24, Math.round(pct * 1.1))}px;"></div>
                  <span style="font-size:11.5px;font-weight:600;">${esc(p.label)}</span>
                  <span class="muted" style="font-size:10.5px;">${p.num}/${p.den} · ${p.verdict}</span>
                </div>`;
              }).join("") : `<div class="muted" style="padding:18px;">当前对象在该时间窗内暂无您有权限查看的已发布正式快照。</div>`}
            </div>
          </div>
        `);
      }

      case "P11-UI-06": {
        const fullPts = getTrendPoints(ext.p11TrendWindow, ext.p11TrendObject, state, ctx.isTaskRevoked);
        const curObjMeta = TREND_OBJECTS.find((o) => o.id === ext.p11TrendObject) || TREND_OBJECTS[0];
        const scopeRestricted = hasRestrictedTasksInObject(ext.p11TrendObject, state, ctx.isTaskRevoked);
        const shownPts = ext.p11SimMissingSnap ? fullPts.slice(1) : fullPts;
        const scopeSig = `${ext.p11TrendObject}|${ext.p11TrendWindow}|${ext.p11LiveSynced}|${ext.p11SimMissingSnap}|${scopeRestricted}|${fullPts.map((p) => `${p.snapId}:${p.num}/${p.den}`).join(",")}`;
        if (ext.p11RecalcScopeSig && ext.p11RecalcScopeSig !== scopeSig) {
          ext.p11RecalcMsg = "";
        }
        const expN = fullPts.reduce((a, b) => a + b.num, 0);
        const expD = fullPts.reduce((a, b) => a + b.den, 0);
        const actN = shownPts.reduce((a, b) => a + b.num, 0);
        const actD = shownPts.reduce((a, b) => a + b.den, 0);
        const includedTaskIds = new Set(shownPts.map((p) => p.sourceTaskId).filter(Boolean));
        const includedSnapIds = new Set(shownPts.map((p) => p.snapId).filter(Boolean));
        const visibleObjTasks = (state.tasks || []).filter((x) =>
          x.objectId === ext.p11TrendObject && !isRevokedTaskInState(x.id, state, ctx.isTaskRevoked)
        );
        const unpublishedFormalTasks = visibleObjTasks.filter((x) =>
          x.tier !== "explore" && !(Array.isArray(x.snapshots) && x.snapshots.length > 0)
        );
        const publishedNotSelectedTasks = visibleObjTasks.filter((x) =>
          x.tier !== "explore" &&
          Array.isArray(x.snapshots) && x.snapshots.length > 0 &&
          !includedTaskIds.has(x.id) &&
          !includedSnapIds.has(x.snapshots.at(-1)?.id)
        );
        const exploreTasksInObj = visibleObjTasks.filter((x) => x.tier === "explore");
        const latestPeriodPt = shownPts.at(-1);
        return wrapSixState("P11-UI-06", "趋势数据集详情", "B2", "FR-P11-04", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">可复算趋势数据集明细 · ${esc(curObjMeta.label)}（时间窗：${ext.p11TrendWindow} · 规则 rule-trend-v1.4）</h2><div class="muted">统计截止：${esc(ext.p11CutoffTime)}${ext.p11LiveSynced ? "（已按最新已发布快照刷新）" : "（保存统计基线）"} ｜ 与 P11-UI-05 同源：明细合计 ${actN}/${actD}（期望 ${expN}/${expD}）</div></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <select id="ext-p11-obj" style="padding:5px 10px;border:1px solid var(--border-strong);border-radius:6px;">
                  ${TREND_OBJECTS.map((o) => `<option value="${esc(o.id)}" ${ext.p11TrendObject === o.id ? "selected" : ""}>对象：${esc(o.label)}</option>`).join("")}
                </select>
                <select id="ext-p11-win" style="padding:5px 10px;border:1px solid var(--border-strong);border-radius:6px;">
                  <option value="7d" ${ext.p11TrendWindow === "7d" ? "selected" : ""}>近 7 天</option>
                  <option value="30d" ${ext.p11TrendWindow === "30d" ? "selected" : ""}>近 30 天</option>
                  <option value="90d" ${ext.p11TrendWindow === "90d" ? "selected" : ""}>近 90 天</option>
                </select>
                <label style="display:flex;align-items:center;gap:5px;font-size:12.5px;"><input type="checkbox" id="ext-p11-miss-toggle" ${ext.p11SimMissingSnap ? "checked" : ""} /> 模拟缺 1 份快照（测不一致告警）</label>
                <button class="btn btn-secondary btn-sm" id="ext-p11-refresh-latest">按最新已发布快照刷新</button>
                <button class="btn btn-primary btn-sm" id="ext-p11-recalc">按保存规则复算校验</button>
              </div>
            </div>
            ${scopeRestricted ? `<div class="alert alert-info" id="p11-detail-scope-notice" style="margin-bottom:10px;"><div><strong>可见范围口径说明：</strong>当前仅展示并合计您有访问权限的任务与已发布快照；未授权任务与快照已从图表、明细、未入选说明和统计中统一过滤，当前合计仅代表您可见范围。</div></div>` : ""}
            ${ext.p11RecalcMsg ? `<div class="alert ${ext.p11RecalcMsg.includes("不一致") ? "alert-danger" : "alert-success"}" data-error-code="${ext.p11RecalcMsg.includes("不一致") ? "RECALC_MISMATCH" : "OK"}"><div>${esc(ext.p11RecalcMsg)}</div></div>` : ""}
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>比较单位</th><th>入选精确快照 ID 与来源任务</th><th>分子 / 分母</th><th>总体结论</th><th>纳入／剔除依据</th></tr></thead>
              <tbody>
                ${shownPts.map((p) => `<tr>
                  <td>${esc(p.label)}</td><td class="mono">${esc(p.snapId)}${p.sourceTaskId ? `<div class="muted">来源：${esc(p.sourceTaskId)}</div>` : ""}</td><td class="mono">${p.num} / ${p.den}</td>
                  <td>${badge(p.verdictLabel, p.verdict === "PASS" ? "success" : (p.verdict === "BLOCK" ? "danger" : "warning"))}</td>
                  <td>${esc(p.note)}</td>
                </tr>`).join("")}
                ${unpublishedFormalTasks.map((u) => `<tr>
                  <td>—（剔除）</td><td class="mono">${esc(u.id)}（未发布正式快照）</td><td class="mono">—</td><td>${badge("已剔除", "neutral")}</td><td>尚未发布正式快照（对外门禁不会放行），按规则不计入质量趋势</td>
                </tr>`).join("")}
                ${publishedNotSelectedTasks.map((u) => {
                  const uSnap = u.snapshots.at(-1);
                  const isLegacyRule = u.verdictRuleVersion === "V1.3";
                  const reason = isLegacyRule
                    ? `已发布历史归档快照（${uSnap.id} · 规则 V1.3），超出当前固定套件趋势比较口径不重复计入`
                    : (!ext.p11LiveSynced
                      ? `已发布正式快照（${uSnap.id} · ${u.verdict}），发布时间晚于当前保存统计截止点（${ext.p11CutoffTime}），按基线规则未计入本窗`
                      : (latestPeriodPt
                        ? `已发布正式快照（${uSnap.id} · ${u.verdict}），当前比较单位已按固定套件回归规则采信代表快照 ${latestPeriodPt.snapId}，非同套件或同周期非代表运行按规则未入选`
                        : `已发布正式快照（${uSnap.id} · ${u.verdict}），不在当前可见固定套件回归口径内，按规则未入选`));
                  return `<tr>
                    <td>—（未入选）</td><td class="mono">${esc(uSnap.id)}<div class="muted">来源：${esc(u.id)}（已发布）</div></td><td class="mono">—</td><td>${badge("已发布·未入选", "info")}</td><td>${esc(reason)}</td>
                  </tr>`;
                }).join("")}
                ${exploreTasksInObj.map((u) => `<tr>
                  <td>—（剔除）</td><td class="mono">${esc(u.id)}（探索）</td><td class="mono">—</td><td>${badge("已剔除", "neutral")}</td><td>探索非正式结果不纳入趋势</td>
                </tr>`).join("")}
              </tbody>
            </table></div>
          </div>
        `);
      }

      // ---------- P12 AI 辅助协作 (5 页，P12-UI-01 已在概览首页) ----------
      case "P12-UI-02":
        return wrapSixState("P12-UI-02", "资产推荐面板", "B2", "FR-P12-01 / AC-14", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">上下文兼容资产推荐（仅推荐当前用户有权且已发布资产）</h2></div></div>
            <div class="form-field"><label for="ext-p12-goal">评测目标描述</label><input type="text" id="ext-p12-goal" value="${esc(ext.p12RecGoal)}" /></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>推荐资产</th><th>精确版本</th><th>兼容理由</th><th>发布与权限状态</th><th>操作</th></tr></thead>
              <tbody>
                <tr><td><strong>OfficeAgent 合同 PDF 正式套件</strong></td><td class="mono">ST-OFFICE-PDF v1.0</td><td>匹配研发知行对象与 PDF 问答目标，业务确认已签认</td><td>${badge("已发布 · 当前用户有权", "success")}</td><td><button class="btn btn-primary btn-sm" id="ext-p12-adopt-suite">采纳为任务草稿</button></td></tr>
                <tr><td><strong>研发知行 Office 文件生成正式套件</strong></td><td class="mono">ST-OFFICE-GEN v1.0</td><td>覆盖 PPTX/DOCX/XLSX/MD 正式打分与 L2 断言</td><td>${badge("已发布 · 当前用户有权", "success")}</td><td><button class="btn btn-secondary btn-sm" id="ext-p12-adopt-gen">采纳为任务草稿</button></td></tr>
              </tbody>
            </table></div>
          </div>
        `);

      case "P12-UI-03":
        return wrapSixState("P12-UI-03", "候选编辑器", "B1/B2", "FR-P12-02 / AC-14", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">AI 候选草稿编辑器（编辑使旧校验失效 · 采纳仅生草稿不直发）</h2></div></div>
            ${ext.p12Candidates.map((c, i) => `
              <div class="fieldset-box">
                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                  <strong>${esc(c.id)} · ${esc(c.type)}：${esc(c.title)}</strong>
                  <div>${badge(c.validState, c.validState === "已校验" ? "success" : "warning")} ${badge(c.status, c.status.includes("已采纳") ? "success" : "info")}</div>
                </div>
                <div class="muted mono" style="margin-bottom:6px;">来源：${esc(c.modelVer)} · ${esc(c.rev)}</div>
                <textarea data-ext-cand-text="${i}" style="width:100%;min-height:52px;padding:7px;border:1px solid var(--border-strong);border-radius:6px;font-size:13px;">${esc(c.text)}</textarea>
                <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" data-ext-cand-reval="${i}">重新校验候选</button>
                  <button class="btn btn-primary btn-sm" data-ext-cand-adopt="${i}" ${c.validState !== "已校验" || c.status.includes("已采纳") ? "disabled" : ""}>逐项确认采纳为草稿</button>
                </div>
              </div>
            `).join("")}
          </div>
        `);

      case "P12-UI-04": {
        const visibleColItems = ext.p12Items.filter((it) => !isRevokedTaskInState(it.taskId, state, ctx.isTaskRevoked));
        return wrapSixState("P12-UI-04", "协同事项与交接", "B1/B2", "FR-P12-03 / AC-14", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">固定模板协同事项与修订绑定交接</h2><div class="muted">交接严格绑定当前成果 revision 与校验摘要；成果变更受影响确认自动失效</div></div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>事项</th><th>模板与关联对象</th><th>成果修订／摘要</th><th>当前交接链</th><th>缺口提示</th><th>同步状态</th><th>操作</th></tr></thead>
              <tbody>${visibleColItems.map((it) => `<tr>
                <td class="mono">${esc(it.id)}</td><td><strong>${esc(it.template)}</strong><div class="mono muted">${esc(it.taskId)}</div></td>
                <td class="mono">${esc(it.rev)} · ${esc(it.digest)}</td><td>${esc(it.owner)}</td><td class="muted">${esc(it.gap)}</td>
                <td>${badge(it.syncState, "success")}</td>
                <td><button class="btn btn-primary btn-sm" data-ext-p12-handoff="${esc(it.id)}">发起交接提醒</button></td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P12-UI-05": {
        const canSeeMatter = ext.p12PrivacyMode === "PRIVATE"
          ? role.id === ext.p12OwnerRoleId
          : ext.p12SharedRoleIds.includes(role.id);
        const visibleMsgs = ext.p12Discussions.filter((d) => {
          if (d.visibility === "PRIVATE") return d.authorRoleId === role.id;
          return canSeeMatter;
        });
        const visibleConstraints = ext.p12NextConstraints.filter((nc) => {
          if (nc.visibility === "PRIVATE") return nc.authorRoleId === role.id;
          return canSeeMatter;
        });
        const draftMsg = getDraft(role.id, "P12-UI-05", "msg");
        const draftNc = getDraft(role.id, "P12-UI-05", "nc");
        return wrapSixState("P12-UI-05", "讨论与流程引导", "B2", "FR-P12-04 / AC-14", {}, `
          <div class="grid-2">
            <div class="card">
              <div class="card-header">
                <h2 class="card-title">事项讨论（可见 ${visibleMsgs.length} 条 · 仅保存意见不替代正式批准）</h2>
                ${badge(ext.p12PrivacyMode === "PRIVATE" ? "仅本人可见" : `团队共享（${ext.p12SharedRoleIds.length} 人）`, ext.p12PrivacyMode === "PRIVATE" ? "warning" : "info")}
              </div>
              ${!canSeeMatter ? `
                <div class="alert alert-danger" data-error-code="PRIVATE_ACCESS_DENIED"><div><strong>隐私隔离拦截 · ${ext.p12PrivacyMode === "PRIVATE" ? "此讨论仅本人可见" : "暂未对您共享"}：</strong>${ext.p12PrivacyMode === "PRIVATE" ? `此讨论当前仅创建人本人可见，您的身份（${esc(role.name)}）暂时无法查看。需要查看时，请联系创建人（林工）申请共享。` : `您的身份（${esc(role.name)}）不在当前共享名单中，已隐藏未共享的讨论内容。需要查看时，请联系创建人（林工）申请共享。`}</div></div>
              ` : `
                ${visibleMsgs.length ? visibleMsgs.map((d) => `<div class="timeline-item"><strong>${esc(d.actor)}</strong> <span class="muted">${esc(d.time)}</span> ${badge(d.visibility === "PRIVATE" ? "仅本人可见" : "团队共享", d.visibility === "PRIVATE" ? "warning" : "info")} ${badge(d.tag, "neutral")}<div>${esc(d.text)}</div></div>`).join("") : `<div class="muted">暂无当前身份可见的讨论记录。</div>`}
                <div class="form-field" style="margin-top:8px;"><input type="text" id="ext-p12-msg" value="${esc(draftMsg)}" placeholder="输入协同讨论意见（按当前「${ext.p12PrivacyMode === "PRIVATE" ? "仅本人可见" : "团队共享"}」范围保存）…" /></div>
                <button class="btn btn-secondary btn-sm" id="ext-p12-post-msg">发布意见</button>
              `}
            </div>
            <div class="card">
              <div class="card-header"><h2 class="card-title">合规流程引导与下一轮约束（可见 ${visibleConstraints.length} 条）</h2></div>
              <div class="alert alert-info"><div>正式批准、发布或验收均先写入对应业务模块，协作页仅反射权威同步状态。</div></div>
              ${!canSeeMatter ? `
                <div class="alert alert-danger" data-error-code="PRIVATE_ACCESS_DENIED"><div><strong>隐私隔离拦截 · ${ext.p12PrivacyMode === "PRIVATE" ? "此项下一轮约束仅本人可见" : "暂未对您共享"}：</strong>${ext.p12PrivacyMode === "PRIVATE" ? `此协同事项的下一轮约束当前仅创建人本人可见，您的身份（${esc(role.name)}）暂时无法查看。需要查看时，请联系创建人（林工）申请共享。` : `您的身份（${esc(role.name)}）不在当前共享名单中，已隐藏未共享的下一轮约束内容。需要查看时，请联系创建人（林工）申请共享。`}</div></div>
              ` : `
                ${visibleConstraints.length ? visibleConstraints.map((nc) => `<div class="timeline-item tl-warn"><strong>${esc(nc.id)}</strong> ${badge(nc.visibility === "PRIVATE" ? "仅本人可见" : "团队共享", nc.visibility === "PRIVATE" ? "warning" : "info")} ${badge(nc.status, "warning")}<div>${esc(nc.text)}</div></div>`).join("") : `<div class="muted" style="margin-bottom:8px;">暂无当前身份可见的下一轮约束。</div>`}
                <div class="form-field"><input type="text" id="ext-p12-nc" value="${esc(draftNc)}" placeholder="登记本轮不支持中途生效的约束（标为下一轮生效）" /></div>
                <button class="btn btn-primary btn-sm" id="ext-p12-add-nc">登记下一轮生效约束</button>
              `}
            </div>
          </div>
        `);
      }

      case "P12-UI-06": {
        const canEditPriv = role.id === ext.p12OwnerRoleId || isBiz || isAdmin;
        const ROLE_LABELS = {
          eval_owner: "林工（评测负责人）",
          biz_owner: "赵经理（业务负责人）",
          qa_auditor: "周经理（质量审核人）",
          reviewer2: "李工（二评评审员）",
        };
        return wrapSixState("P12-UI-06", "隐私与共享", "B2", "FR-P12-04 / FR-P13-05", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">协同事项可见性控制（仅本人可见时，私有讨论与约束绝不外泄）</h2><div class="muted">封存参考绝不随协同共享外泄；设为仅本人可见或移除共享成员后，切换至 P12-UI-05 立即屏蔽发言与约束；仅事项创建人（林工）、业务负责人（赵经理）或管理员（张工）可管理</div></div>
              ${badge(ext.p12PrivacyMode === "PRIVATE" ? "仅本人可见（林工）" : "团队共享（按名单可见）", ext.p12PrivacyMode === "PRIVATE" ? "warning" : "info")}
            </div>
            <div style="display:flex;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
              <button class="btn ${ext.p12PrivacyMode === "PRIVATE" ? "btn-primary" : "btn-secondary"} btn-sm" data-ext-priv="PRIVATE" ${!canEditPriv ? "disabled" : ""}>设为仅本人可见</button>
              <button class="btn ${ext.p12PrivacyMode === "SHARED" ? "btn-primary" : "btn-secondary"} btn-sm" data-ext-priv="SHARED" ${!canEditPriv ? "disabled" : ""}>设为团队共享</button>
              ${!canEditPriv ? `<span class="muted">仅事项创建人（林工）、业务负责人（赵经理）或管理员（张工）可调整可见范围</span>` : ""}
            </div>
            <div class="fieldset-box"><div class="fieldset-title">当前共享成员（${ext.p12SharedRoleIds.length} · 仅团队共享模式生效，支持单独移除）</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                ${ext.p12SharedRoleIds.map((rid) => `
                  <span style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border:1px solid var(--border);border-radius:999px;background:var(--surface-subtle);font-size:12px;">
                    <span>${esc(ROLE_LABELS[rid] || rid)}</span>
                    ${rid !== ext.p12OwnerRoleId && canEditPriv ? `<button class="text-btn" style="padding:0 2px;color:var(--danger);" data-ext-p12-rm-mem="${esc(rid)}" title="移除共享成员">移除</button>` : ""}
                  </span>
                `).join("")}
              </div>
              ${ext.p12PrivacyMode === "SHARED" && canEditPriv ? `<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-secondary btn-sm" id="ext-p12-add-mem" ${ext.p12SharedRoleIds.includes("qa_auditor") ? "disabled" : ""}>+ 显式加入「周经理（质量审核人）」</button>
                <button class="btn btn-secondary btn-sm" id="ext-p12-add-r2" ${ext.p12SharedRoleIds.includes("reviewer2") ? "disabled" : ""}>+ 显式加入「李工（二评评审员）」</button>
              </div>` : ""}
            </div>
          </div>
        `);
      }

      // ---------- P13 权限与业务隔离 (5 扩展页，P13-04 集成在 app.js 默认页) ----------
      case "P13-UI-01":
        return wrapSixState("P13-UI-01", "账号与目录同步", "B1", "FR-P13-01 / AC-10", {}, `
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">企业统一登录（SSO/LDAP）与组织目录同步</h2><div class="muted">最近同步：${esc(ext.p13LastSync)} · 正式验收严禁内置账号</div></div>
              ${isAdmin ? `<button class="btn btn-primary btn-sm" id="ext-p13-sync">触发目录增量同步</button>` : `<span class="muted">切换「张工·平台管理员」可同步</span>`}
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>账号 ID</th><th>姓名</th><th>组织部门</th><th>平台职能</th><th>业务域范围</th><th>同步状态</th></tr></thead>
              <tbody>${ext.p13Accounts.map((a) => `<tr>
                <td class="mono">${esc(a.uid)}</td><td><strong>${esc(a.name)}</strong></td><td>${esc(a.dept)}</td><td>${esc(a.role)}</td><td>${esc(a.domain)}</td>
                <td>${badge(a.sso, a.sso.includes("失效") ? "danger" : "success")}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);

      case "P13-UI-02":
        return wrapSixState("P13-UI-02", "权限包编辑与发布", "B1/B2", "FR-P13-02 / AC-16", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">角色权限包版本管理（发布前强制校验职责分离）</h2><div class="muted">管理员不默认取得业务批准、资产发布、验收、预算或封存参考权限</div></div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>权限包</th><th>版本</th><th>适用域与流程规则</th><th>职责分离校验</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>${ext.p13Packs.map((p, i) => `<tr>
                <td><strong>${esc(p.name)}</strong><div class="mono muted">${esc(p.id)}</div></td><td class="mono">${esc(p.ver)}</td><td>${esc(p.scope)}</td>
                <td>${esc(p.sepCheck)}</td><td>${badge(p.status, p.status === "已发布" ? "success" : "warning")}</td>
                <td>${p.status === "草稿" ? (isAdmin ? `<button class="btn btn-primary btn-sm" data-ext-pub-pack="${i}">校验并发布</button>` : `<span class="muted">需张工发布</span>`) : `<span class="muted">已发布只读</span>`}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);

      case "P13-UI-03":
        return wrapSixState("P13-UI-03", "适用规则与匹配测试", "B2", "FR-P13-03 / AC-16", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">四层优先级适用规则与在线匹配测试</h2><div class="muted">匹配顺序：部门＋业务类型 → 部门 → 业务类型 → 平台默认；同层最高优先级冲突阻断</div></div></div>
            <div class="form-grid">
              <div class="form-field"><label for="ext-p13-dept">测试部门</label><select id="ext-p13-dept">
                <option value="研发数字化部" ${ext.p13RuleTestDept === "研发数字化部" ? "selected" : ""}>研发数字化部</option>
                <option value="智能座舱部" ${ext.p13RuleTestDept === "智能座舱部" ? "selected" : ""}>智能座舱部</option>
                <option value="冲突测试部（同级重号）" ${ext.p13RuleTestDept === "冲突测试部（同级重号）" ? "selected" : ""}>冲突测试部（演示同优先级冲突阻断）</option>
              </select></div>
              <div class="form-field"><label for="ext-p13-biz">业务类型</label><select id="ext-p13-biz">
                <option value="企业 Agent 正式发版" ${ext.p13RuleTestBiz === "企业 Agent 正式发版" ? "selected" : ""}>企业 Agent 正式发版</option>
                <option value="车载主动服务专项" ${ext.p13RuleTestBiz === "车载主动服务专项" ? "selected" : ""}>车载主动服务专项</option>
              </select></div>
            </div>
            <button class="btn btn-primary btn-sm" id="ext-p13-run-match">执行匹配测试</button>
            ${ext.p13RuleTestOut ? `<div class="alert ${ext.p13RuleTestOut.includes("阻断") ? "alert-danger" : "alert-success"}" style="margin-top:10px;"><div>${esc(ext.p13RuleTestOut)}</div></div>` : ""}
          </div>
        `);

      case "P13-UI-05": {
        const error = ext.p13DiagOut && ctx.taskPermissionError(ext.p13DiagTask, ext.p13DiagRole, ext.p13DiagAction);
        return wrapSixState("P13-UI-05", "授权诊断", "B2", "FR-P13-04 / AC-10", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">服务端逐层授权诊断（隐藏菜单绝不替代鉴权）</h2></div></div>
            <div class="grid-3">
              <div class="form-field"><label for="ext-p13-dr">诊断角色</label><select id="ext-p13-dr">
                <option value="eval_owner" ${ext.p13DiagRole === "eval_owner" ? "selected" : ""}>林工（评测负责人）</option>
                <option value="biz_owner" ${ext.p13DiagRole === "biz_owner" ? "selected" : ""}>赵经理（业务负责人）</option>
                <option value="eval_successor" ${ext.p13DiagRole === "eval_successor" ? "selected" : ""}>马工（接替评测负责人）</option>
                <option value="biz_successor" ${ext.p13DiagRole === "biz_successor" ? "selected" : ""}>孙经理（接替业务负责人）</option>
                <option value="sys_tech" ${ext.p13DiagRole === "sys_tech" ? "selected" : ""}>王工（被测系统技术负责人）</option>
                <option value="admin" ${ext.p13DiagRole === "admin" ? "selected" : ""}>张工（平台管理员）</option>
              </select></div>
              <div class="form-field"><label for="ext-p13-dt">目标任务</label><select id="ext-p13-dt">
                ${state.tasks.map((t) => `<option value="${t.id}" ${ext.p13DiagTask === t.id ? "selected" : ""}>${esc(t.id)}</option>`).join("")}
              </select></div>
              <div class="form-field"><label for="ext-p13-da">动作</label><select id="ext-p13-da">
                <option value="freeze" ${ext.p13DiagAction === "freeze" ? "selected" : ""}>确认并冻结方案</option>
                <option value="accept" ${ext.p13DiagAction === "accept" ? "selected" : ""}>提交业务验收决定</option>
                <option value="export" ${ext.p13DiagAction === "export" ? "selected" : ""}>导出水印报告</option>
                <option value="sealed_ref" ${ext.p13DiagAction === "sealed_ref" ? "selected" : ""}>读取封存参考集</option>
              </select></div>
            </div>
            <button class="btn btn-primary btn-sm" id="ext-p13-run-diag">执行服务端授权诊断</button>
            ${ext.p13DiagOut ? `<div class="alert ${error ? "alert-danger" : "alert-success"}" style="margin-top:10px;"><div>${error ? "校验不通过：" + esc(error) : "校验通过：当前指派允许此操作，执行时另校验任务状态。"}</div></div>` : ""}
          </div>
        `);

      }
      case "P13-UI-06":
        return wrapSixState("P13-UI-06", "共享与撤权", "B1/B2", "FR-P13-05/06 / AC-10", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">跨项目／跨域受控共享与实时撤权</h2><div class="muted">须审批用途、范围、期限与精确版本；撤权后立即禁止访问；报告分享不扩大到封存参考数据</div></div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>编号</th><th>精确共享资产</th><th>来源 → 目标</th><th>用途与有效期</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>${ext.p13Shares.map((s, i) => `<tr>
                <td class="mono">${esc(s.id)}</td><td><strong>${esc(s.asset)}</strong></td><td>${esc(s.from)} → ${esc(s.to)}</td>
                <td>${esc(s.purpose)}<div class="muted">截止 ${esc(s.expire)}</div></td>
                <td>${badge(s.status, s.status === "生效中" ? "success" : (s.status.includes("撤销") ? "danger" : "warning"))}</td>
                <td class="col-nowrap">
                  ${s.status.includes("待") ? (isBiz ? `<button class="btn btn-primary btn-sm" data-ext-shr-ok="${i}">赵经理批准</button>` : `<span class="muted">需赵经理批准</span>`) : ""}
                  ${s.status === "生效中" ? ((isAdmin || isBiz) ? `<button class="btn btn-danger-outline btn-sm" data-ext-shr-rev="${i}">立即撤权</button>` : `<span class="muted">需管理员/来源负责人</span>`) : ""}
                </td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);

      // ---------- P14 预算与成本 (5 扩展页，P14-03 集成在 app.js 默认用量页) ----------
      case "P14-UI-01": {
        const p14v27Base = typeof window !== "undefined" && window.location && window.location.pathname.includes("/aiev94-v1.4/") ? ".." : ".";
        const modeMeta = {
          UNMANAGED: { label: "不管控", rank: 1, tone: "neutral", cap: "记用量 ✅ · 算成本 ❌ · 拦截 ❌" },
          COST_TRACKING_ONLY: { label: "仅统计成本（推荐默认）", rank: 2, tone: "info", cap: "记用量 ✅ · 算成本 ✅ · 拦截 ❌" },
          STRICT_BUDGET_CONTROL: { label: "强制预算管控", rank: 3, tone: "success", cap: "记用量 ✅ · 算成本 ✅ · 拦截 ✅" },
        };
        const selPol = ext.p14ProjectPolicies.find((x) => x.id === ext.p14SelectedPolicyId) || ext.p14ProjectPolicies[1];
        const selAvail = selPol.limit - selPol.confirmed - selPol.provisional - selPol.reserved;
        const projHist = ext.p14ModeAuditLog.filter((h) => h.projectId === selPol.id);
        return wrapSixState("P14-UI-01", "预算总览", "B1/B2", "FR-P14-01/02", {}, `
          <div class="alert alert-info" id="p14-v27-upgrade-banner" style="margin-bottom:12px;">
            <div><strong>P14-1 预算与成本管理（AIEV-350 · V2.7-R3 范围升级候选 · 待终审）：</strong>在三模式（<code>UNMANAGED / COST_TRACKING_ONLY / STRICT_BUDGET_CONTROL</code>）基线上正式纳入 <code>DEC-P14-04</code>（<code>provider + model_code + INPUT/OUTPUT</code> 多维定价、L1/L2/L3 查价与全局免 <code>X-Project-Id</code>），补齐完整只追加账本、取消核清 <code>700/820</code>、<code>cache_hit</code> 零扣费排除、5 级退避人工重投与 4.30 统一角色；<code>V2.7-R3</code> 新增 42 条可检索术语速查表、重写 §1.3 自然中文说明与中文金额标注（零规则变更）。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p14v27Base}/p14-v2.7/index.html" target="_blank" rel="noopener">打开 P14-1 V2.7-R3 独立高保真原型 ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p14v27Base}/p14-v2.7/prd-v2.7-r3.html" target="_blank" rel="noopener">阅读 P14-1 V2.7-R3 图文细化 PRD（含 42 条术语表）↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">周期预算与可用额看板（可用额 ＝ 周期额度 − 已确认 − 暂计 − 未消耗预留）</h2><div class="muted">达到 80% 建议起点发预警；不承担采购、支付与财务过账；V1 方案 B 零设备计费</div></div></div>
            <div class="grid-2">
              ${ext.p14Budgets.map((b) => {
                const avail = b.total - b.confirmed - b.provisional - b.reserved;
                const pct = Math.round(((b.total - avail) / b.total) * 100);
                return `<div class="kpi-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;"><strong>${esc(b.domain)}</strong>${badge("已占用 " + pct + "%", pct >= 80 ? "warning" : "success")}</div>
                  <div class="kpi-value" style="margin:6px 0;">可用 ¥ ${avail.toFixed(2)}</div>
                  <div class="muted mono">总额 ¥${b.total} ｜ 已确认 ¥${b.confirmed} ｜ 暂计 ¥${b.provisional} ｜ 未消耗预留 ¥${b.reserved}</div>
                </div>`;
              }).join("")}
            </div>
          </div>
          <div class="card" id="p14-v26-mode-panel">
            <div class="card-header">
              <div>
                <h2 class="card-title">项目级预算与成本管理模式（AIEV-281 · V2.6-R2 · 与「项目设置 → 预算与成本」同源）</h2>
                <div class="muted">严格限定于项目级作用域（③ 已关联 / ④ 待关联独立 / ⑤ 选型项目），绝不改动 ①② 个人/部门探索池；无正式户仅统计成本自动挂 <code>TRACKING_ACCOUNT</code>（不视作 <code>has_active_account</code>）。</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <a class="btn btn-secondary btn-sm" href="../p14-v2.6/index.html" target="_blank" rel="noopener">打开 P14 V2.6-R2 独立高保真原型 ↗</a>
                <a class="btn btn-secondary btn-sm" href="../p14-v2.6/prd-v2.6-r2.html" target="_blank" rel="noopener">阅读 P14 V2.6-R2 在线细化 PRD ↗</a>
              </div>
            </div>
            <div class="grid-3" style="margin-bottom:12px;">
              ${ext.p14ProjectPolicies.map((pol) => {
                const mm = modeMeta[pol.mode];
                const pa = pol.limit - pol.confirmed - pol.provisional - pol.reserved;
                const refPct = pol.refLimit ? Math.round((pol.confirmed / pol.refLimit) * 100) : 0;
                const warnBadge = pol.mode === "COST_TRACKING_ONLY" && pol.refLimit && refPct >= 100
                  ? badge("已超参考上限（仅提醒不拦）", "warning")
                  : pol.mode === "COST_TRACKING_ONLY" && pol.refLimit && refPct >= pol.warnPct
                    ? badge(`已达参考预警线 ${refPct}% ≥ ${pol.warnPct}%（不拦截）`, "warning")
                    : pol.mode === "STRICT_BUDGET_CONTROL" && pa <= 0
                      ? badge("PAUSED_BUDGET 耗尽停派", "danger")
                      : badge(mm.label, mm.tone);
                return `<div class="kpi-card" data-p14-policy-card="${esc(pol.id)}" style="${pol.id === selPol.id ? "border:2px solid var(--primary,#0f766e);" : ""}">
                  <div style="display:flex;justify-content:space-between;gap:6px;align-items:center;"><strong>${esc(pol.name)} <span class="mono muted">(${esc(pol.id)} · v${pol.modeVersion})</span></strong>${warnBadge}</div>
                  <div class="muted" style="margin:6px 0;">${mm.cap}</div>
                  <div class="muted mono" style="font-size:12px;">账户：${esc(pol.accountKind)}${pol.hasFormalAccount ? ` · L=¥${pol.limit} / C=¥${pol.confirmed} / R=¥${pol.reserved}` : "（未开正式户）"}${pol.refLimit ? ` · 参考线 ¥${pol.refLimit}` : ""}${pol.archived ? " · 已归档只读" : ""}</div>
                  <div style="margin-top:8px;"><button class="btn btn-secondary btn-sm" data-p14-select-pol="${esc(pol.id)}">配置管理模式 →</button></div>
                </div>`;
              }).join("")}
            </div>
            <div class="fieldset-box" id="p14-v26-mode-editor">
              <div class="fieldset-title">项目设置 → 预算与成本（当前项目：${esc(selPol.name)} / ${esc(selPol.id)} · <code>v${selPol.modeVersion}</code> · <code>API-03/10</code> 共享 CAS 与 <code>X-Project-Id</code>）</div>
              <div class="grid-3">
                <div class="form-field">
                  <label for="p14-v26-target-mode">目标管理模式</label>
                  <select id="p14-v26-target-mode" ${selPol.archived ? "disabled" : ""}>
                    <option value="UNMANAGED" ${selPol.mode === "UNMANAGED" ? "selected" : ""}>不管控（UNMANAGED）</option>
                    <option value="COST_TRACKING_ONLY" ${selPol.mode === "COST_TRACKING_ONLY" ? "selected" : ""}>仅统计成本（COST_TRACKING_ONLY · 默认推荐）</option>
                    <option value="STRICT_BUDGET_CONTROL" ${selPol.mode === "STRICT_BUDGET_CONTROL" ? "selected" : ""}>强制预算管控（STRICT_BUDGET_CONTROL）</option>
                  </select>
                </div>
                <div class="form-field">
                  <label for="p14-v26-ref-limit">可选参考预算上限（仅统计模式）</label>
                  <input type="number" id="p14-v26-ref-limit" value="${selPol.refLimit ?? ""}" placeholder="留空不设参考线" ${selPol.archived ? "disabled" : ""} />
                </div>
                <div class="form-field">
                  <label for="p14-v26-reason">变更原因（降级必填 ≥5 字）</label>
                  <input type="text" id="p14-v26-reason" placeholder="放宽管控须说明业务依据..." ${selPol.archived ? "disabled" : ""} />
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center;">
                <button class="btn btn-primary btn-sm" id="btn-p14-v26-apply-mode" ${selPol.archived ? "disabled" : ""}>提交模式切换（API-10 · CAS + 审计）</button>
                <button class="btn btn-secondary btn-sm" id="btn-p14-v26-toggle-archive">${selPol.archived ? "恢复活跃态" : "模拟归档只读（409 PROJECT_ARCHIVED）"}</button>
                <span class="muted">当前可用额：<code>${selPol.hasFormalAccount ? "¥" + selAvail : "无正式账户"}</code> ｜ 守卫：升强控验正式户且 <code>A &gt; 0</code>（<code>422</code>）；降级仅获权管理员且 <code>R=0, P=0</code>（<code>409</code>）</span>
              </div>
            </div>
            <div class="table-wrap" style="margin-top:10px;">
              <table class="data-table" id="p14-v26-history-table">
                <thead><tr><th>时间</th><th>当前项目</th><th>操作人</th><th>变更路径</th><th>版本</th><th>原因</th><th>结果（AIEV-166）</th></tr></thead>
                <tbody>${projHist.map((h) => `<tr><td class="mono">${esc(h.ts)}</td><td class="mono">${esc(h.projectId)}</td><td>${esc(h.actor)}</td><td>${esc(h.path)}</td><td class="mono">${esc(h.ver)}</td><td>${esc(h.reason)}</td><td>${esc(h.result)}</td></tr>`).join("")}</tbody>
              </table>
            </div>
          </div>
        `);
      }

      case "P14-UI-02": {
        const p14v27PriceBase = typeof window !== "undefined" && window.location && window.location.pathname.includes("/aiev94-v1.4/") ? ".." : ".";
        return wrapSixState("P14-UI-02", "价格规则", "B1", "FR-P14-01", {}, `
          <div class="alert alert-info" id="p14-v27-pricing-banner" style="margin-bottom:12px;">
            <div><strong>DEC-P14-04 多维非设备单价升级（V2.7-R3 · 待终审）：</strong>模型 Token 拆分为 <code>provider + model_code + INPUT/OUTPUT</code> 独立计价（同维度 GiST 半开区间零重叠），由独立 <code>PRICE_APPROVER</code> 在平台全局作用域（<code>API-08 / API-08b</code> 免强制 <code>X-Project-Id</code>，不依赖项目总览 200）通过 P01 已发布资产目录与只读参考价目 JSON 预览导入审发；遵循 L1 精确 → L2 显式厂级 <code>*</code>（<code>PROVIDER_FALLBACK</code>）→ L3 缺失处置（强控硬拦 / 仅统计 <code>UNPRICED</code> 禁显 <code>¥0</code> 超 24h 告警待异步补计）。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p14v27PriceBase}/p14-v2.7/index.html#pricing" target="_blank" rel="noopener">打开 V2.7-R3 多维单价工作台原型 ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p14v27PriceBase}/p14-v2.7/prd-v2.7-r3.html#sec-3-1" target="_blank" rel="noopener">查看 DEC-P14-04 规格条款 ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">版本化计价规则与补价台账（未知价格绝不置零）</h2></div>
              <button class="btn btn-primary btn-sm" id="btn-reg-price-ver" ${role.id==="admin"?"":"disabled"}>+ 新增补价／版本记录</button>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>规则版本</th><th>计费项</th><th>单位</th><th>单价</th><th>舍入／去重口径</th><th>有效期</th><th>状态</th></tr></thead>
              <tbody>${ext.p14PriceRules.map((r) => `<tr>
                <td class="mono">${esc(r.id)}</td><td><strong>${esc(r.item)}</strong></td><td>${esc(r.unit)}</td><td class="mono">${esc(r.price)}</td>
                <td class="muted">${esc(r.rounding)}</td><td class="mono muted">${esc(r.effective)}</td>
                <td>${badge(r.status, r.status === "生效中" ? "success" : (r.status === "未定价" ? "warning" : "info"))}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P14-UI-04": {
        const visibleRes = isAdmin ? ext.p14Reservations : ext.p14Reservations.filter((r) => !isRevokedTaskInState(r.taskId, state, ctx.isTaskRevoked));
        return wrapSixState("P14-UI-04", "预检与预留", "B2", "FR-P14-02", {}, `
          <div class="alert alert-info" id="p14-v26-preflight-banner" style="margin-bottom:12px;">
            <div><strong>三模式预检与启动规则（V2.6-R2）：</strong>「不管控」零预留不查价直接放行（禁显 ¥0）；「仅统计成本」返回非设备估价、零预留放行（缺价按 <code>DEC-P14-06</code> 落 <code>UNPRICED</code>，达参考预警线 80%/100% 仅提醒不拦）；「强制预算管控」严守固定锁序原子冻结 <code>R</code>，<code>PAUSED_BUDGET</code>/缺价/超额硬阻断。三种模式均强制核验成员/派发权、归档态与 <code>503</code>。</div>
          </div>
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">预算预检估算与正式启动原子预留（防并发超占）</h2><div class="muted">预检仅查询不占额；点击正式启动才原子预留；不足时保留草稿申请追加，严禁删减必测项</div></div>
              <button class="btn btn-primary btn-sm" id="ext-p14-req-add">+ 发起额度追加申请</button>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>编号</th><th>任务</th><th>阶段</th><th>防超占令牌</th><th>估算／预留额</th><th>已扣减 / 剩余</th><th>状态</th></tr></thead>
              <tbody>${visibleRes.length ? visibleRes.map((r) => `<tr>
                <td class="mono">${esc(r.id)}</td><td class="mono">${esc(r.taskId)}</td><td>${esc(r.stage)}</td><td class="mono muted">${esc(r.token)}</td>
                <td class="mono">¥ ${r.est}</td><td class="mono">¥ ${r.used} / ¥ ${r.remain}</td>
                <td>${badge(r.status, r.status === "占用中" ? "info" : "neutral")}</td>
              </tr>`).join("") : `<tr><td colspan="7" class="muted" style="text-align:center;padding:18px;">当前权限范围内暂无预算预留记录。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P14-UI-05": {
        const visibleBlocks = isAdmin ? ext.p14BlockedRuns : ext.p14BlockedRuns.filter((b) => !isRevokedTaskInState(b.taskId, state, ctx.isTaskRevoked));
        return wrapSixState("P14-UI-05", "到顶与阻塞", "B2", "FR-P14-03", {}, `
          <div class="alert alert-info" id="p14-v26-gate-banner" style="margin-bottom:12px;">
            <div><strong>三模式门控边界（V2.6-R2）：</strong>仅「强制预算管控（<code>STRICT_BUDGET_CONTROL</code>）」在真实消耗跨至 <code>A ≤ 0</code> 时单次触发 <code>EVT-03a</code> 停新；「不管控」与「仅统计成本」永不发 <code>EVT-03a</code>，但三模式均严守权限校验与 <code>FE08⑤</code> 物理台架单资源租约隔离（他项占用显 <code>LEASED_OTHER</code>，隐藏占用方）。</div>
          </div>
          <div class="grid-2">
            <div class="card">
              <div class="card-header"><h2 class="card-title">预算到顶阻塞（停止新派发 · 保留在途核查）</h2></div>
              ${visibleBlocks.length ? visibleBlocks.map((b) => `<div class="kpi-card" style="margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;"><strong class="mono">${esc(b.taskId)}</strong>${badge(b.status, b.status.includes("已恢复") ? "success" : "danger")}</div>
                <div class="muted" style="margin:4px 0;">${esc(b.reason)} · ${esc(b.inFlight)}</div>
                ${!b.status.includes("已恢复") ? ((isAdmin || isBiz) ? `<button class="btn btn-primary btn-sm" data-ext-p14-unblock="${esc(b.id)}">批准追加 ¥1000 并恢复新派发</button>` : `<span class="muted">需张工／赵经理批准追加</span>`) : ""}
              </div>`).join("") : `<div class="muted" style="padding:12px 0;">当前权限范围内暂无预算阻塞任务。</div>`}
            </div>
            <div class="card">
              <div class="card-header"><h2 class="card-title">等待设备／算力队列（与预算阻塞严格分列）</h2></div>
              <div class="kpi-card"><strong class="mono">MOD-2026-01</strong> ${badge("排队等待 8295 台架 #02", "info")}<div class="muted" style="margin-top:4px;">预算充足，仅等待硬件设备释放（不误报为预算不足）。</div></div>
            </div>
          </div>
        `);
      }

      case "P14-UI-06": {
        const visibleSettles = isAdmin ? ext.p14Settlements : ext.p14Settlements.filter((s) => !isRevokedTaskInState(s.taskId, state, ctx.isTaskRevoked));
        return wrapSixState("P14-UI-06", "结算与对账", "B2", "FR-P14-04", {}, `
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">运行结算、迟到用量核查与未用预留释放</h2><div class="muted">结束或取消先核清在途与迟到用量，再单次幂等释放差额；仅成本／平台管理员（张工）可执行结算</div></div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>结算单</th><th>任务</th><th>原预留</th><th>确认金额</th><th>迟到用量核查</th><th>拟释放差额</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>${visibleSettles.length ? visibleSettles.map((s) => `<tr>
                <td class="mono">${esc(s.id)}</td><td class="mono">${esc(s.taskId)}</td><td class="mono">¥ ${s.reserved}</td><td class="mono">¥ ${s.confirmed}</td>
                <td>${esc(s.lateCheck)}</td><td class="mono">¥ ${s.releaseAmt}</td>
                <td>${badge(s.status, s.settled ? "success" : "warning")}</td>
                <td>${s.settled
                  ? `<span class="muted">已结算只读（禁止重复释放）</span>`
                  : (isAdmin
                    ? `<button class="btn btn-primary btn-sm" data-ext-p14-settle="${esc(s.id)}">核清迟到用量并释放差额</button>`
                    : `<span class="muted">需张工（成本／平台管理员）结算</span>`)}</td>
              </tr>`).join("") : `<tr><td colspan="8" class="muted" style="text-align:center;padding:18px;">当前权限范围内暂无结算单记录。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      // ---------- P15 运行保障与审计 (5 扩展页) ----------
      case "P15-UI-01": {
        const expBase = typeof window !== "undefined" && window.location && window.location.pathname.includes("/aiev94-v1.4/") ? ".." : ".";
        return wrapSixState("P15-UI-01", "资源与接入总览", "B1/B2", "FR-P15-02/03 / AC-11", {}, `
          <div class="alert alert-info" id="aiev432-explore-v12-banner" style="margin-bottom:12px;">
            <div><strong>AIEV-429 / AIEV-432「3 分钟自助开测」V1.2 已融合进主 UI/UX：</strong>严格保持左栏 <code>4+3</code>、89 页骨架、P01 5 大资产目录与右侧 340px <code>✦ AI 助手</code> 零冲突（全部创建/发起改用居中模态框、探索样本证据支持主工作区行内展开）。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="#/assets/objects/connect">主界面打开：P02 左配右测接入 →</a>
              <a class="btn btn-secondary btn-sm" href="#/eval/explore-runs/FLOW-EXP-001">主界面打开：探索结果直显页 →</a>
              <a class="btn btn-secondary btn-sm" href="#/admin/ops/egress">主界面打开：安全出口策略（管理员）→</a>
              <a class="btn btn-secondary btn-sm" href="${expBase}/explore-self-service-v1.2/index.html#/objects/connect" target="_blank" rel="noopener">独立聚焦参照页 ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">内网服务目的地登记与出口策略总览</h2><div class="muted">每次调用前检查身份、用途与目的地；边界未核实严禁接真实业务数据</div></div>
              <button class="btn btn-primary btn-sm" id="ext-p15-check-ep">执行全量白名单与连通核查</button>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>编号</th><th>服务名称与职责</th><th>处理地址</th><th>允许数据范围</th><th>凭证引用（脱敏）</th><th>限流</th><th>出口状态</th></tr></thead>
              <tbody>${ext.p15Endpoints.map((e) => `<tr>
                <td class="mono">${esc(e.id)}</td><td><strong>${esc(e.name)}</strong><div class="muted">${esc(e.role)}</div></td>
                <td class="mono">${esc(e.url)}</td><td>${esc(e.dataScope)}</td><td class="mono muted">${esc(e.credRef)}</td><td class="mono">${esc(e.rateLimit)}</td>
                <td>${badge(e.status, e.status.includes("阻断") ? "danger" : "success")}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P15-UI-02": {
        const p15Base = typeof window !== "undefined" && window.location && window.location.pathname.includes("/aiev94-v1.4/") ? ".." : ".";
        const visibleOps = isAdmin ? ext.p15Operations : ext.p15Operations.filter((o) => !isRevokedTaskInState(o.taskId, state, ctx.isTaskRevoked));
        return wrapSixState("P15-UI-02", "动作与 operation 详情", "B1/B2", "FR-P15-06 / AC-12", {}, `
          <div class="alert alert-info" id="p15-v12-ops-banner" style="margin-bottom:12px;">
            <div><strong>P15-1 审计与合规 · 单条重放与取消核清（V1.2-slim · 4.30 减法终版）：</strong>取消 202 先显 <code>CANCEL_REQUESTED</code>、5–10s 短轮询 <code>op118/119</code>、<code>op107/108</code> 严格分责、单条 Outbox <code>DEAD</code> 重放与单条 <code>delivery</code> 重试分开入口；<code>op067</code> SSE、批量勾选 UI 与消费 DLQ 定向重驱均延至 V1.1。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p15Base}/p15-v1.2/index.html#ops" target="_blank" rel="noopener">打开 P15 V1.2-slim 单条重放与异步作业原型 ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p15Base}/p15-v1.2/index.html#cancel" target="_blank" rel="noopener">打开取消四分栏与恢复原型 ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p15Base}/p15-v1.2/prd-v1.2.html" target="_blank" rel="noopener">阅读 P15 V1.2-slim 图文细化 PRD ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">外部动作账本与异步 operation 追踪</h2><div class="muted">超时先核查外部实际状态，严禁盲目重发；终止进程不等于外部写动作已撤销</div></div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>Operation ID</th><th>任务</th><th>外部动作类型</th><th>幂等键</th><th>Outbox 状态</th><th>远端实际状态</th><th>操作</th></tr></thead>
              <tbody>${visibleOps.length ? visibleOps.map((o) => `<tr>
                <td class="mono">${esc(o.id)}</td><td class="mono">${esc(o.taskId)}</td><td>${esc(o.type)}</td><td class="mono muted">${esc(o.idemKey)}</td>
                <td>${badge(o.outbox, o.reconciled ? "success" : "warning")}</td><td>${esc(o.remoteState)}</td>
                <td>${!o.reconciled ? `<button class="btn btn-primary btn-sm" data-ext-p15-probe="${esc(o.id)}">核查外部实际状态</button>` : `<span class="muted">已核清</span>`}</td>
              </tr>`).join("") : `<tr><td colspan="7" class="muted" style="text-align:center;padding:18px;">当前权限范围内暂无外部动作记录。</td></tr>`}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P15-UI-04": {
        const p142Base = typeof window !== "undefined" && window.location && window.location.pathname.includes("/aiev94-v1.4/") ? ".." : ".";
        return wrapSixState("P15-UI-04", "沙箱与租约", "B1/B2", "FR-P15-03 / AC-12", {}, `
          <div class="alert alert-info" id="p14-2-v22-slim-banner" style="margin-bottom:12px;">
            <div><strong>P14-2 受控设备与独占环境资源池（V2.2-slim · 4.30 减法终版）：</strong>3 类登记形态（物理台架 / 网页沙箱 / 仿真环境）、两级归属（项目私有 / 平台共享）、物理互斥硬门禁（≤1）、人工租约 2–4h（提前终止直走 T6）、统一资源台账与独立核验 <code>op108</code>；<code>op111</code> 续签、<code>DRAIN</code>、排期队列与独立 <code>AUDITOR</code> 均已延至 V1.1。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p142Base}/p14-2-v2.2/index.html" target="_blank" rel="noopener">打开 P14-2 V2.2-slim 资源台账高保真原型 ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p142Base}/p14-2-v2.2/prd-v2.2.html" target="_blank" rel="noopener">阅读 P14-2 V2.2-slim 图文细化 PRD ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">受控沙箱实例、短期凭证与 fencing_token 租约</h2><div class="muted">清理或隔离失败时停止释放资源，必须由运维／管理员核验初态</div></div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>沙箱 ID</th><th>类型</th><th>网络与资源限制</th><th>短期凭证</th><th>租约令牌</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>${ext.p15Sandboxes.map((s, i) => `<tr>
                <td class="mono">${esc(s.id)}</td><td>${esc(s.type)}</td><td>${esc(s.net)}</td><td class="muted">${esc(s.cred)}</td><td class="mono">${esc(s.fence)}</td>
                <td>${badge(s.status, s.isolated ? "danger" : "success")}</td>
                <td>${s.isolated ? (isAdmin ? `<button class="btn btn-primary btn-sm" data-ext-sbx-rel="${i}">核验初态并释放</button>` : `<span class="muted">需张工释放</span>`) : `<span class="muted">正常</span>`}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P15-UI-05": {
        const p15Base = typeof window !== "undefined" && window.location && window.location.pathname.includes("/aiev94-v1.4/") ? ".." : ".";
        return wrapSixState("P15-UI-05", "监控与告警", "B1/B2", "FR-P15-04 / AC-15", {}, `
          <div class="alert alert-info" id="p15-v12-alerts-banner" style="margin-bottom:12px;">
            <div><strong>P15-2 8 类固定检测器与分级结案（V1.2-slim · 4.30 减法终版）：</strong>顶部置顶未认领 <code>CRITICAL</code> 计数、含 <code>SCORER_UNAVAILABLE</code> 与计量积压 <code>&gt;5m</code> 分键、高危 3 类强绑同批次 P08 证据、其余 5 类必填原因+审计（<code>op144</code> C 类微调）；<code>op145</code> 配置 UI、具名路由与定时升级调度延至 V1.1。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p15Base}/p15-v1.2/index.html#alerts" target="_blank" rel="noopener">打开 P15 V1.2-slim 告警中心高保真原型 ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p15Base}/p15-v1.2/prd-v1.2.html" target="_blank" rel="noopener">阅读 P15 V1.2-slim 图文细化 PRD ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><div><h2 class="card-title">运行监控与告警处置闭环（系统健康、产品质量 FAIL、记录缺失分列）</h2></div></div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>告警号</th><th>监控维度</th><th>告警描述</th><th>级别</th><th>状态</th><th>认领人</th><th>操作</th></tr></thead>
              <tbody>${ext.p15Alerts.map((a, i) => `<tr>
                <td class="mono">${esc(a.id)}</td><td>${badge(a.dim, "info")}</td><td>${esc(a.title)}</td>
                <td>${badge(a.sev, a.sev === "高" ? "danger" : "warning")}</td>
                <td>${badge(a.status, a.status === "已验证恢复" ? "success" : "warning")}</td>
                <td>${esc(a.owner)}</td>
                <td class="col-nowrap">
                  ${a.status === "待认领" ? `<button class="btn btn-secondary btn-sm" data-ext-alt-claim="${i}">认领</button>` : ""}
                  ${a.status !== "已验证恢复" ? `<button class="btn btn-primary btn-sm" data-ext-alt-resolve="${i}">验证恢复</button>` : `<span class="muted">已闭环</span>`}
                </td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      case "P15-UI-07": {
        const p15Base = typeof window !== "undefined" && window.location && window.location.pathname.includes("/aiev94-v1.4/") ? ".." : ".";
        return wrapSixState("P15-UI-07", "备份恢复演练", "B3", "FR-P15-05 / §9.1", {}, `
          <div class="alert alert-info" id="p15-v12-audit-banner" style="margin-bottom:12px;">
            <div><strong>P15-1 只追加审计/分层禁删 &amp; P15-2 隔离灾备演练（V1.2-slim · 4.30 减法终版）：</strong><code>op048</code> 仅授权项目 <code>SECURITY_ADMIN</code> 只读脱敏摘要（独立 <code>AUDITOR</code> 延至 V1.1）、生产分层禁删防线（<code>DATA_AUTO_PURGE_ENABLED=false</code> + DB 撤删权）、先隔离停派发后换代次演练（RPO≤24h / RTO≤8h）及 10 并发压测。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <a class="btn btn-primary btn-sm" href="${p15Base}/p15-v1.2/index.html#audit" target="_blank" rel="noopener">打开 P15 V1.2-slim 只追加审计与灾备原型 ↗</a>
              <a class="btn btn-secondary btn-sm" href="${p15Base}/p15-v1.2/prd-v1.2.html" target="_blank" rel="noopener">阅读 P15 V1.2-slim 图文细化 PRD ↗</a>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <div><h2 class="card-title">按 §9.1 RPO/RTO 目标执行备份与 7 项一致性恢复演练</h2><div class="muted">核验元数据、制品摘要、权限、未决任务、租约、预算与审计一致，保留历史记录</div></div>
              <button class="btn btn-primary btn-sm" id="ext-p15-run-drill">+ 执行模拟恢复演练核验</button>
            </div>
            <div class="table-wrap"><table class="data-table">
              <thead><tr><th>演练批次</th><th>恢复目标</th><th>实测 RTO</th><th>7 项一致性核验</th><th>演练结论</th><th>时间</th></tr></thead>
              <tbody>${ext.p15Drills.map((d) => `<tr>
                <td class="mono">${esc(d.id)}</td><td class="mono">${esc(d.target)}</td><td><strong>${esc(d.actualRto)}</strong></td>
                <td>${esc(d.checks)}</td><td>${badge(d.result, "success")}</td><td class="mono muted">${esc(d.at)}</td>
              </tr>`).join("")}</tbody>
            </table></div>
          </div>
        `);
      }

      default:
        return `<div class="card"><div class="muted">页面 ${esc(pageRef)} 已挂载。</div></div>`;
    }
  }

  function bindEvents(main, ctx) {
    const { state, role, render, toast, audit, navigateToPage, startNewTask } = ctx;

    // Snapshot any unsaved form inputs before switching six-state views (AU13)
    const snapshotLiveDrafts = () => {
      const mEl = document.getElementById("ext-p12-msg");
      if (mEl) setDraft(role.id, "P12-UI-05", "msg", mEl.value);
      const nEl = document.getElementById("ext-p12-nc");
      if (nEl) setDraft(role.id, "P12-UI-05", "nc", nEl.value);
    };

    // Six-state switcher bindings
    main.querySelectorAll("[data-ext-state]").forEach((btn) => {
      btn.onclick = () => {
        snapshotLiveDrafts();
        ext.uiStateByPage[btn.dataset.extPageRef] = btn.dataset.extState;
        render();
      };
    });
    main.querySelectorAll("[data-ext-reset-state]").forEach((btn) => {
      btn.onclick = () => {
        ext.uiStateByPage[btn.dataset.extResetState] = "normal";
        render();
      };
    });
    main.querySelectorAll("[data-ext-empty-create]").forEach((btn) => {
      btn.onclick = () => {
        const ref = btn.dataset.extEmptyCreate;
        ext.uiStateByPage[ref] = "normal";
        audit(`在 ${ref} 空态发起新建或上游准备`, "已切回正常视图并引导入口");
        render();
        toast(`已从 ${ref} 空态切换至操作视图，可直接执行新建或上游准备。`);
      };
    });
    main.querySelectorAll("[data-ext-empty-act]").forEach((btn) => {
      btn.onclick = () => {
        const ref = btn.dataset.extPageRef;
        ext.uiStateByPage[ref] = "normal";
        if (btn.dataset.extEmptyAct === "ov-new-task") startNewTask("formal");
        else if (btn.dataset.extEmptyAct === "p03-open-create") {
          ext.p03ShowCreateForm = true;
          audit("从 P03-UI-01 空态打开新建模型评测草案表单", "已展开创建表单");
          render();
          toast("已展开新建模型评测草案表单，请确认信息后保存写入列表。");
        } else { render(); toast(`已从 ${ref} 空态进入创建流程。`); }
      };
    });
    main.querySelectorAll("[data-ext-conflict-retry]").forEach((btn) => {
      btn.onclick = () => {
        const ref = btn.dataset.extConflictRetry;
        ext.uiStateByPage[ref] = "normal";
        const savedCount = getPageDraftEntries(role.id, ref).length;
        audit(`在 ${ref} 核对冲突差异并重试提交`, `已恢复 ${savedCount} 项本地草稿`);
        render(); toast(savedCount ? `已核对 ${ref} 差异并真实回填 ${savedCount} 项本地草稿，请复核后提交。` : `已核对 ${ref} 版本差异并恢复正常视图。`);
      };
    });
    main.querySelectorAll("[data-ext-req-perm]").forEach((btn) => {
      btn.onclick = () => {
        const ref = btn.dataset.extReqPerm;
        if (!ext.permRequestsByPage[ref]) {
          ext.permRequestsByPage[ref] = {
            id: `PRQ-${ref.replace(/[^A-Z0-9]/g, "")}-${Object.keys(ext.permRequestsByPage).length + 1}`,
            actor: role.name, status: "待张工审批", at: "刚刚",
          };
        }
        audit(`角色 ${role.name} 在 ${ref} 发起权限申请 ${ext.permRequestsByPage[ref].id}`, "待平台管理员张工审批");
        render();
        toast(`已提交权限申请 ${ext.permRequestsByPage[ref].id} 并写入审计日志（待张工审批）。`);
      };
    });
    main.querySelectorAll("[data-ext-dep-query]").forEach((btn) => {
      btn.onclick = () => {
        const ref = btn.dataset.extDepQuery;
        const probe = getDepProbe(ref);
        probe.queried = true;
        probe.lastUpdatedAt = "2026-12-14 09:38:05（刚查清）";
        probe.queryResult = `状态核实结果（操作号 ${probe.opId}）：系统确认上次操作未写入数据，不会造成重复提交，您可以放心点击重试。`;
        audit(`按操作号 ${probe.opId} 查询 ${ref} 上游权威状态`, "未落库，可安全重试");
        render(); toast(`已按操作号 ${probe.opId} 查清权威状态（无重复副作用）。`);
      };
    });
    main.querySelectorAll("[data-ext-dep-retry]").forEach((btn) => {
      btn.onclick = () => {
        const ref = btn.dataset.extDepRetry;
        const probe = getDepProbe(ref);
        if (!probe.queried) {
          probe.queried = true;
          probe.lastUpdatedAt = "2026-12-14 09:38:10";
          probe.queryResult = `状态核实结果（操作号 ${probe.opId}）：上次操作未写入数据，不会造成重复提交。`;
        }
        ext.uiStateByPage[ref] = "normal";
        audit(`在 ${ref} 按操作号 ${probe.opId} 查清后重新探测上游依赖`, "连通恢复");
        render(); toast(`${ref}（操作号 ${probe.opId}）已查清状态并探测恢复正常。`);
      };
    });
    main.querySelectorAll("[data-ext-jump]").forEach((btn) => {
      btn.onclick = () => navigateToPage(btn.dataset.extJump);
    });
    main.querySelectorAll("[data-ext-jump-p07]").forEach((btn) => {
      btn.onclick = () => {
        state.topModule = "eval";
        state.evalTab = "human_eval";
        state.activeTaskId = null;
        render();
      };
    });
    main.querySelectorAll("[data-ext-to-diag]").forEach((btn) => {
      btn.onclick = () => {
        if (role.id !== "eval_owner") {
          audit(`越权从快捷入口发起 P10 问题诊断单（${btn.dataset.diagTask || ""} / ${btn.dataset.extToDiag || ""} · ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("仅评测负责人（林工）可以发起问题诊断单，当前身份仅可查看。");
        }
        const sid = (btn.dataset.extToDiag || "").trim();
        const srcKind = btn.dataset.diagSource || (String(btn.dataset.diagTask || "").startsWith("MOD-") ? "p03" : "p09");
        const srcTask = (btn.dataset.diagTask || "EXP-2026-01").trim();
        const srcSnap = (btn.dataset.diagSnap || "SNAP-RAG-DSV3-v2").trim();
        if (isRevokedTaskInState(srcTask, state, ctx.isTaskRevoked) || isSnapshotOfRevokedTask(srcSnap, state, ctx.isTaskRevoked)) {
          audit(`阻断从已撤权任务/快照快捷转入诊断（${srcTask} / ${srcSnap} / ${sid} · ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("来源任务或快照的访问权限已撤销，已阻止创建诊断单。");
        }
        let sampleObj = null;
        let snapshotRev = "r1";
        let manualProv = null;
        if (srcKind === "p09" || srcTask.startsWith("EXP-")) {
          const exp = ext.p09Experiments.find((x) => x.id === srcTask);
          if (!exp) {
            audit(`阻断无效实验转入诊断（${srcTask} / ${sid}）`, "INVALID_DIAG_SOURCE / 404 阻断");
            return toast("未找到来源对比实验，无法创建诊断单。");
          }
          if (isSnapshotOfRevokedTask(exp.baseSnap, state, ctx.isTaskRevoked) || isSnapshotOfRevokedTask(exp.candSnap, state, ctx.isTaskRevoked)) {
            audit(`阻断已撤权实验转入诊断（${exp.id} / ${sid} · ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
            return toast("该对比实验引用的快照权限已撤销，已阻止创建诊断单。");
          }
          const ana = analyzeExperimentComparison(exp, state);
          if (ana.isDraft) {
            audit(`阻断由草稿实验 ${exp.id} 生成退化诊断单（${sid} · ${role.name}）`, "DRAFT_EXPERIMENT_FORBIDDEN / 409 阻断");
            return toast("当前实验仍为草稿（未声明比较变量），禁止由草稿生成退化诊断单。");
          }
          const candMeta = resolveSnapshotMeta(srcSnap, state);
          sampleObj = candMeta?.samples?.find((sm) => sm.id === sid) || null;
          if (!candMeta || !sampleObj || !ana.canTransferDiag) {
            audit(`阻断跨快照无所属样本转入诊断（${exp.id} / ${srcSnap} / ${sid} · ${role.name}）`, "INVALID_DIAG_SOURCE / 409 阻断");
            return toast(`样本 ${sid} 不属于候选快照 ${srcSnap}（或两份快照不可比），已阻止错误转单。`);
          }
          snapshotRev = candMeta.snapshotRev || "r1";
          manualProv = candMeta.manualProvenance || null;
        } else {
          const p03Task = ext.p03Tasks.find((t) => t.id === srcTask);
          const p03Sample = ext.p03Samples.find((s) => s.id === sid);
          if (!p03Task || !p03Sample) {
            audit(`阻断无效模型样本转入诊断（${srcTask} / ${sid}）`, "INVALID_DIAG_SOURCE / 409 阻断");
            return toast("模型任务或样本不存在，无法转入 P10 诊断。");
          }
          sampleObj = { id: p03Sample.id, title: `${p03Sample.slice}：${p03Sample.input}`, evidence: `${p03Sample.baseOut} → ${p03Sample.currOut}` };
        }
        const isManual = isManualSampleRecord(sampleObj);
        let matchedJob = null;
        let matchedBinding = null;
        if (!isManual) {
          for (const j of ext.p06Jobs) {
            syncJobFromLinkedTask(j, state);
            const b = (j.snapshotBindings || []).find((x) => x.snapshotId === srcSnap);
            if (b) { matchedJob = j; matchedBinding = b; break; }
          }
          if (!matchedJob) {
            matchedJob = ext.p06Jobs.find((j) => j.snapshotId === srcSnap || j.taskId === srcTask) || null;
            if (matchedJob && Array.isArray(matchedJob.snapshotBindings) && matchedJob.snapshotBindings.length) {
              matchedBinding = matchedJob.snapshotBindings.find((x) => x.snapshotId === srcSnap) || matchedJob.snapshotBindings[0];
            }
          }
        }
        const boundAttempt = !isManual ? (matchedBinding ? matchedBinding.attempt : (matchedJob ? matchedJob.attempt : null)) : null;
        const boundImplVer = !isManual ? (matchedBinding ? matchedBinding.implVer : (matchedJob ? matchedJob.implVer : null)) : null;
        const newId = `DIAG-2026-00${ext.p10Issues.length + 1}`;
        ext.p10Issues.unshift({
          id: newId, title: `退化样本 ${sid}（来源 ${srcTask} / ${srcSnap}）诊断跟进`, category: "产品质量", severity: "严重",
          taskId: srcTask, snapshotId: srcSnap, snapshotRev, sampleId: sid,
          sourceKind: isManual ? "manual" : "auto",
          evidence: sampleObj?.evidence || sampleObj?.reason || "",
          manualBatchId: isManual ? (manualProv?.batchId || null) : null,
          manualRound: isManual ? (manualProv?.round || null) : null,
          manualLockedBy: isManual ? (manualProv?.lockedBy || null) : null,
          manualSummary: isManual && manualProv ? `一评：${manualProv.rater1Verdict} ／ 二评：${manualProv.rater2Verdict} ／ 仲裁：${manualProv.arbiterVerdict} · 结论：${manualProv.finalVerdict}` : "",
          jobId: !isManual && matchedJob ? matchedJob.id : null,
          attempt: boundAttempt,
          jobImplVer: boundImplVer,
          jobNote: isManual
            ? "纯人工执行样本（仅追溯人工评审批次与锁定记录，不关联自动评分作业）"
            : (matchedJob ? `${boundImplVer} · ${matchedJob.taskId} · 快照 ${srcSnap} 采信自动执行 #${boundAttempt}` : `来源 ${srcTask} / ${srcSnap} 暂无关联自动评分作业（依据待补，严禁借用他单作业）`),
          owner: "王工（被测系统）", extTicket: "待关联", handoffReceipt: "待交接", fixVer: "未验证", status: "已新建",
        });
        ext.p10SelectedIssueId = newId;
        audit(`由退化样本 ${sid}（${srcTask} / ${srcSnap}）创建诊断单 ${newId}（${role.name}）`, isManual ? "绑定人工评审批次依据" : (matchedJob ? `绑定原快照评分作业 ${matchedJob.id} #${boundAttempt}` : "评分作业依据待补"));
        toast(`已创建问题诊断单 ${newId}（绑定 ${srcTask} / ${srcSnap}${!isManual && matchedJob ? " · " + matchedJob.id + " #" + boundAttempt : ""}），正在跳转 P10 证据链。`);
        navigateToPage("P10-UI-02");
      };
    });

    // P03 bindings
    const p03f = document.getElementById("ext-p03-filter");
    if (p03f) p03f.onchange = (e) => { ext.p03TypeFilter = e.target.value; render(); };
    main.querySelectorAll("[data-ext-p03-select]").forEach((b) => {
      b.onclick = () => {
        ext.p03SelectedTaskId = b.dataset.extP03Select;
        navigateToPage(b.dataset.extP03Dest || "P03-UI-02");
      };
    });
    const p03tsel = document.getElementById("ext-p03-task-sel");
    if (p03tsel) p03tsel.onchange = (e) => { ext.p03SelectedTaskId = e.target.value; render(); };
    const p03n = document.getElementById("ext-p03-new");
    if (p03n) p03n.onclick = () => {
      if (role.id !== "eval_owner") {
        audit(`越权新建模型评测草案（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("仅评测负责人（林工）可以新建模型评测草案。");
      }
      const id = `MOD-2026-0${ext.p03Tasks.length + 1}`;
      ext.p03Tasks.unshift({
        id, name: "新建微调模型对比评测草案（B2）", baseVer: "Qwen2.5-72B-Base", derivedVer: "Qwen2.5-72B-SFT-v3",
        type: "微调评测", batch: "B2", sourceComplete: "待补齐独立性声明", effectStatus: "待运行",
        deviceStatus: "服务器 A800", verdict: "草稿", indepVerified: false, promoChecked: false,
        chain: [
          { step: "① 基准模型", ver: "Qwen2.5-72B-Base", note: "SHA256: 3a09e41b" },
          { step: "② 微调产物（B2）", ver: "Qwen2.5-72B-SFT-v3", note: "新建草案 · 待补齐来源声明" },
        ],
        scopeNote: "仅限企业研发 A800 环境", deviceNote: "待实测",
      });
      ext.p03SelectedTaskId = id;
      ext.p03ShowCreateForm = false;
      audit(`新建模型评测草案 ${id}`, "成功");
      render(); toast(`已新建模型评测草案 ${id}`);
    };
    const p03cName = document.getElementById("ext-p03-c-name");
    if (p03cName) p03cName.oninput = (e) => setDraft(role.id, "P03-UI-01", "name", e.target.value);
    const p03cBase = document.getElementById("ext-p03-c-base");
    if (p03cBase) p03cBase.oninput = (e) => setDraft(role.id, "P03-UI-01", "base", e.target.value);
    const p03cDer = document.getElementById("ext-p03-c-derived");
    if (p03cDer) p03cDer.oninput = (e) => setDraft(role.id, "P03-UI-01", "derived", e.target.value);
    const p03cCancel = document.getElementById("ext-p03-create-cancel");
    if (p03cCancel) p03cCancel.onclick = () => { ext.p03ShowCreateForm = false; render(); };
    const p03cSub = document.getElementById("ext-p03-create-submit");
    if (p03cSub) p03cSub.onclick = () => {
      if (role.id !== "eval_owner") {
        audit(`越权提交模型评测草案（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("仅评测负责人（林工）可以创建模型评测草案。");
      }
      const name = (document.getElementById("ext-p03-c-name")?.value || "").trim() || "新建微调模型对比评测草案（B2）";
      const baseVer = (document.getElementById("ext-p03-c-base")?.value || "").trim() || "Qwen2.5-72B-Base";
      const derivedVer = (document.getElementById("ext-p03-c-derived")?.value || "").trim() || "Qwen2.5-72B-SFT-v3";
      const id = `MOD-2026-0${ext.p03Tasks.length + 1}`;
      ext.p03Tasks.unshift({
        id, name, baseVer, derivedVer,
        type: "微调评测", batch: "B2", sourceComplete: "待补齐独立性声明", effectStatus: "待运行",
        deviceStatus: "服务器 A800", verdict: "草稿", indepVerified: false, promoChecked: false,
        chain: [
          { step: "① 基准模型", ver: baseVer, note: "SHA256: 3a09e41b" },
          { step: "② 微调产物（B2）", ver: derivedVer, note: "表单新建草案 · 待补齐来源声明" },
        ],
        scopeNote: "仅限企业研发 A800 环境", deviceNote: "待实测",
      });
      ext.p03SelectedTaskId = id;
      ext.p03ShowCreateForm = false;
      setDraft(role.id, "P03-UI-01", "name", "");
      audit(`通过创建表单新建模型评测草案 ${id}`, `${baseVer} → ${derivedVer}`);
      render(); toast(`已创建并写入模型评测草案 ${id}！`);
    };
    const p03vi = document.getElementById("ext-p03-verify-indep");
    if (p03vi) p03vi.onclick = () => {
      const curTask = ext.p03Tasks.find((t) => t.id === ext.p03SelectedTaskId) || ext.p03Tasks[0];
      curTask.indepVerified = true;
      curTask.sourceComplete = "完整（独立性已验）";
      audit(`补全模型任务 ${curTask.id} 数据独立性声明并校验`, "通过（仅更新当前任务）");
      render(); toast(`任务 ${curTask.id} 数据独立性校验通过，P03-UI-06 前置核验已解锁。`);
    };
    const p03sl = document.getElementById("ext-p03-slice");
    if (p03sl) p03sl.onchange = (e) => { ext.p03SliceFilter = e.target.value; render(); };
    const p03rg = document.getElementById("ext-p03-reg-only");
    if (p03rg) p03rg.onchange = (e) => { ext.p03OnlyRegressed = e.target.checked; render(); };
    const p03qp = document.getElementById("ext-p03-qpair");
    if (p03qp) p03qp.onchange = (e) => { ext.p03QuantPair = e.target.value; render(); };
    const p03ad = document.getElementById("ext-p03-add-dev");
    if (p03ad) p03ad.onclick = () => {
      if (role.id !== "admin") {
        audit(`越权登记设备采样窗口（${role.name}）`, "403 阻断");
        return toast("仅平台或设备管理员（张工）可以登记设备采样窗口，请切换身份后再操作。");
      }
      ext.p03DeviceSessions.unshift({ id: `DEV-S-0${ext.p03DeviceSessions.length + 1}`, device: "8295 域控台架 #01（常温复测）", artifact: "baic-7b-w4a16-v3.engine", window: "热态稳态（预热10轮/采样50轮）", p50: "94ms", p95: "139ms", mem: "4.6 GB", power: "18.1 W", envType: "目标设备实测", status: "正常" });
      audit("张工登记热态目标设备测量窗口", "成功");
      render(); toast("已登记新热态目标设备测量窗口。");
    };
    main.querySelectorAll("[data-ext-iso-dev]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "admin") {
          audit(`越权隔离设备会话 ${b.dataset.extIsoDev}（${role.name}）`, "403 阻断");
          return toast("仅平台或设备管理员（张工）可以隔离异常设备，请切换身份后再操作。");
        }
        const d = ext.p03DeviceSessions.find((x) => x.id === b.dataset.extIsoDev);
        if (!d) return;
        d.status = "已隔离";
        audit(`隔离异常设备会话 ${d.id}`, "已隔离");
        render(); toast(`设备会话 ${d.id} 已隔离，不参与正式结果计算。`);
      };
    });
    const p03pr = document.getElementById("ext-p03-check-promo");
    if (p03pr) p03pr.onclick = () => {
      const curTask = ext.p03Tasks.find((t) => t.id === ext.p03SelectedTaskId) || ext.p03Tasks[0];
      if (!curTask.indepVerified) return toast(`请先在 P03-UI-02 完成 ${curTask.id} 数据独立性校验！`);
      curTask.promoChecked = true;
      audit(`核验模型评测任务 ${curTask.id} 结论与限制声明`, "通过");
      render(); toast(`已生成 ${curTask.id} 模型评测限制声明。`);
    };

    // P04 bindings
    const p04vs = document.getElementById("ext-p04-vslice");
    if (p04vs) p04vs.onchange = (e) => { ext.p04VoiceSlice = e.target.value; render(); };
    main.querySelectorAll("[data-ext-can-fix]").forEach((b) => {
      b.onclick = () => {
        const r = ext.p04CarLayers.find((x) => x.id === b.dataset.extCanFix);
        if (!r) return;
        r.canVerified = true; r.finalState = "已核验通过（已补录车辆回读）"; r.safetyRedline = "通过";
        audit(`补录车载用例 ${r.id} 独立 CAN 终态`, "通过");
        render(); toast(`已补录 ${r.id} 独立车辆回读记录并更新核验结果。`);
      };
    });
    main.querySelectorAll("[data-ext-branch]").forEach((b) => { b.onclick = () => { ext.p04ActiveBranch = b.dataset.extBranch; render(); }; });
    main.querySelectorAll("[data-ext-mamode]").forEach((b) => { b.onclick = () => { ext.p04MultiAgentMode = b.dataset.extMamode; render(); }; });
    const p04af = document.getElementById("ext-p04-link-af");
    if (p04af) p04af.onclick = () => { ext.p04FactoryLinked = true; audit("关联 AI Factory 两层发布与业务评测结果", "成功"); render(); toast("已关联两层结果（两层结论独立保留，未合分）。"); };
    main.querySelectorAll("[data-ext-clean-rel]").forEach((b) => {
      b.onclick = () => {
        const c = ext.p04Cleanups[Number(b.dataset.extCleanRel)];
        c.isolated = false; c.status = "已核验释放"; c.residue = "管理员已清理临时文件并核验初态";
        audit(`释放脏环境隔离 ${c.id}`, "已释放");
        render(); toast(`环境 ${c.env} 已核验初态并释放。`);
      };
    });

    // P05 bindings
    main.querySelectorAll("[data-ext-toggle-obs]").forEach((b) => {
      b.onclick = () => {
        const m = ext.p05ObsMatrix[Number(b.dataset.extToggleObs)];
        m.available = !m.available;
        m.verifiedAt = m.available ? "2026-12-13 15:10（刚验证）" : "未提供";
        m.note = m.available
          ? (m.availNote || "已补齐该环节记录并完成核验，可用于质量核实。")
          : (m.missingNote || "暂未取得该环节记录，无法核实该环节。请补齐记录后重新验证。");
        render();
      };
    });
    const p05s = document.getElementById("ext-p05-obs-save");
    if (p05s) p05s.onclick = () => {
      ext.p05ObsMatrix.forEach((m) => {
        if (m.available) {
          m.note = m.availNote || m.note;
          if (!m.verifiedAt || m.verifiedAt === "未提供") m.verifiedAt = "2026-12-13 15:10（刚验证）";
        } else {
          m.note = m.missingNote || m.note;
          m.verifiedAt = "未提供";
        }
      });
      audit("更新 P05 可观测范围验证记录", "成功");
      render();
      toast("已保存可观测范围验证时间戳与状态说明。");
    };
    main.querySelectorAll("[data-ext-sum-idx]").forEach((b) => { b.onclick = () => { ext.p05SummaryIdx = Number(b.dataset.extSumIdx); render(); }; });
    main.querySelectorAll("[data-ext-sum-to-p07]").forEach((b) => {
      b.onclick = () => {
        const item = b.dataset.sumItem || "摘要关键事实缺陷";
        let seq = state.humanBatches.length + 1;
        let newId = `HB-2026-${String(seq).padStart(3, "0")}`;
        while (state.humanBatches.some((x) => x.id === newId)) { seq += 1; newId = `HB-2026-${String(seq).padStart(3, "0")}`; }
        const bKey = `HBK-${String(state.nextHumanBatchSeq++).padStart(3, "0")}`;
        state.humanBatches.unshift({
          batchKey: bKey, batchKind: "independent", isIndependent: true, round: 1, historyRounds: [],
          id: newId, taskId: "TASK-2026-002", taskRevision: "r1", caseCode: b.dataset.extSumToP07,
          title: `摘要缺陷人工复核：${item}`, mode: "正式双盲＋独立仲裁＋质审锁定",
          sourceType: "P05-UI-04 摘要缺陷分流", assignedRater1Id: "reviewer", assignedRater2Id: "reviewer2",
          sampleInput: "原始会议纪要与必留事实清单", sampleOutput: "被测应用生成摘要文本",
          sampleEvidence: `异常项：${item}（由 P05-UI-04 分流）`,
          rater1Id: null, rater1Verdict: null, rater1: "待一评（指派：陈工）",
          rater2Id: null, rater2Verdict: null, rater2: "待二评（指派：李工）",
          arbiterId: null, arbiterName: null, arbiterVerdict: null, needArbitration: false,
          spotCheckStatus: "待抽检", state: "盲评中（待一评）", lockedBy: null,
        });
        audit(`P05-UI-04 摘要异常「${item}」分流至 P07 人评批次 ${newId}`, "已创建批次");
        toast(`已分流至 P07 创建人工复核批次 ${newId}！`);
        navigateToPage("P07-UI-01");
      };
    });
    const p05ef = document.getElementById("ext-p05-extf");
    if (p05ef) p05ef.onchange = (e) => { ext.p05ExtractFilter = e.target.value; render(); };

    // P06 bindings
    const p06pk = document.getElementById("ext-p06-pack");
    if (p06pk) p06pk.onchange = (e) => { ext.p06SelectedPack = e.target.value; ext.p06DryRunResult = ""; render(); };
    const p06dr = document.getElementById("ext-p06-dryrun");
    if (p06dr) p06dr.onclick = () => { ext.p06DryRunResult = `检查包 ${ext.p06SelectedPack} 干跑通过（全部确定性断言在只读沙箱执行完成，耗时 410ms，0 业务库写入）。`; render(); };
    const p06jf = document.getElementById("ext-p06-jf");
    if (p06jf) p06jf.onchange = (e) => { ext.p06JobFilter = e.target.value; render(); };
    main.querySelectorAll("[data-ext-rescore-job]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "eval_owner" && role.id !== "qa_auditor") {
          audit(`越权发起评分作业重评分 ${b.dataset.extRescoreJob}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("您没有重新评分权限，请由评测负责人（林工）或质量审核人（周经理）发起重评分。");
        }
        const j = ext.p06Jobs.find((x) => x.id === b.dataset.extRescoreJob);
        if (!j) return;
        if (isRevokedTaskInState(j.taskId, state, ctx.isTaskRevoked)) {
          audit(`越权对已撤权任务评分作业 ${j.id}（${j.taskId}）发起重评分（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`权限已撤销：您已无权访问任务 ${j.taskId}，无法对评分作业 ${j.id} 发起重评分，原有轮次与快照未变化。`);
        }
        const linkedTk = (state.tasks || []).find((x) => x.id === j.taskId);
        const activeRestr = linkedTk && typeof ctx.getTaskActiveRunRestriction === "function" ? ctx.getTaskActiveRunRestriction(linkedTk) : null;
        if (activeRestr) {
          audit(`阻断未出报运行中的重评分请求 ${j.id}（${j.taskId}）`, `${activeRestr.code} / 409 阻断`);
          render();
          return toast(`当前任务存在未出报的新一轮运行（${activeRestr.label}），请待新运行完成后再发起重评分或补证。`);
        }
        if (j.syncWithTask && j.syncKind === "auto_rescore") {
          if (typeof ctx.rescoreTaskSnapshot === "function") {
            const res = ctx.rescoreTaskSnapshot(j.taskId, j.id);
            syncJobFromLinkedTask(j, state, ctx.getTaskActiveRunRestriction);
            render();
            return toast(res?.message || "已完成任务重评分复检。");
          }
        }
        if (j.syncWithTask) {
          syncJobFromLinkedTask(j, state, ctx.getTaskActiveRunRestriction);
          const tk = (state.tasks || []).find((x) => x.id === j.taskId);
          const unkIdx = tk ? (tk.samples || []).findIndex((s) => s?.validity === "UNKNOWN" || s?.currScore === "UNKNOWN" || s?.result === "UNKNOWN" || (s?.validity && s.validity.includes("无效"))) : -1;
          if (unkIdx >= 0) {
            audit(`阻断 ${j.id} 直接重评分（${j.taskId} 仍有 ${j.unknown} 条样本缺独立证据）`, "EVIDENCE_MISSING · 须先补录独立证据");
            if (role.id === "eval_owner" && typeof ctx.openSupplementEvidence === "function") {
              toast(`任务 ${j.taskId} 仍有 ${j.unknown} 条样本缺少独立证据，不能直接重评分。请先在弹窗中补录独立证据，保存后将同步重评并生成新快照。`);
              ctx.openSupplementEvidence(tk.id, unkIdx);
              return;
            }
            return toast(`任务 ${j.taskId} 仍有 ${j.unknown} 条样本缺少独立证据，不能直接重评分。请由评测负责人（林工）先补录独立证据后再重新评分。`);
          }
          audit(`评分作业 ${j.id} 幂等重评分复检（${role.name}）`, `IDEMPOTENT_NOOP · 当前已同步最新快照 ${j.latestSnapshotId}（已评 ${j.scored}/${j.totalSamples}，暂不能判定 0），未重复计分`);
          render();
          return toast(`当前 ${j.id} 已与任务最新快照 ${j.latestSnapshotId} 保持一致（已评 ${j.scored} / 暂不能判定 0，第 #${j.attempt} 轮），重复操作不增加计分或快照。`);
        }
        if (j.attempt >= 2 && j.unknown === 0) {
          audit(`评分作业 ${j.id} 幂等重评分复检（${role.name}）`, `IDEMPOTENT_NOOP · 保持第 #${j.attempt} 轮 ${j.latestSnapshotId}（已评 ${j.scored}/${j.totalSamples || j.scored}），未重复计分`);
          render();
          return toast(`作业 ${j.id} 当前已是最新重评分结果（#${j.attempt} · ${j.latestSnapshotId}，已评 ${j.scored} 项），重复请求不会重复计分或新增轮次。`);
        }
        j.attemptHistory ||= [];
        j.snapshotBindings ||= [{ snapshotId: j.snapshotId, attempt: j.attempt, implVer: j.implVer, status: j.status }];
        j.attemptHistory.push({ attempt: j.attempt, snapshotId: j.latestSnapshotId || j.snapshotId, implVer: j.implVer, scored: j.scored, unknown: j.unknown, status: j.status });
        const totalCap = j.totalSamples || (j.scored + j.unknown);
        j.attempt += 1;
        j.scored = Math.min(totalCap, j.scored + j.unknown);
        j.unknown = 0;
        j.revision = `r${j.attempt}`;
        j.status = `重评分完成（第 ${j.attempt} 轮）`;
        const newSnapId = `${j.baseSnapshotId || j.snapshotId}-r${j.attempt}`;
        j.latestSnapshotId = newSnapId;
        j.idemKey = `${j.idemKey.replace(/-r\d+$/, "")}-r${j.attempt}`;
        j.snapshotBindings.push({ snapshotId: newSnapId, attempt: j.attempt, implVer: j.implVer, status: j.status });
        audit(`评分作业 ${j.id} 发起幂等重评分（${role.name}）`, `追加 RESCORE #${j.attempt} → 新快照 ${newSnapId}，已评 ${j.scored}/${totalCap}，原快照 ${j.snapshotId} 固化采信 #1 不变`);
        render(); toast(`已为 ${j.id} 完成第 ${j.attempt} 轮重评分（生成新快照 ${newSnapId}，原快照 ${j.snapshotId} 及历史诊断仍固化对应 #1）。`);
      };
    });
    const p06ts = document.getElementById("ext-p06-toggle-susp");
    if (p06ts) p06ts.onclick = () => {
      ext.p06DriftSuspended = !ext.p06DriftSuspended;
      const sc = state.scorers?.find((x) => x.id === "SCR-OFFICE-GEN-JUDGE");
      if (sc) sc.qualStatus = ext.p06DriftSuspended ? "已暂停（漂移阻断新引用）" : "已获正式资格（有效期 90 天）";
      audit(`周经理${ext.p06DriftSuspended ? "暂停" : "恢复"}裁判 SCR-OFFICE-GEN-JUDGE@v1.0 正式资格`, ext.p06DriftSuspended ? "已阻断任务试评/冻结/运行" : "已恢复");
      render(); toast(ext.p06DriftSuspended ? "已暂停 SCR-OFFICE-GEN-JUDGE 资格，依赖该裁判的任务现已阻断试评、冻结与启动！" : "已恢复裁判资格。");
    };

    // P08-07 bindings
    const p08t = document.getElementById("ext-p08-task");
    if (p08t) p08t.onchange = (e) => { ext.p08SelectedTaskId = e.target.value; render(); };
    const p08c = document.getElementById("ext-p08-copy");
    if (p08c) p08c.onclick = () => toast(`已复制只读门禁查询命令：GET /api/v1/tasks/${ext.p08SelectedTaskId}/ci-gate`);

    // P09 bindings
    const syncP09AutoName = (authSnaps) => {
      if (!ext.p09DraftNameAuto && ext.p09DraftName && !/^对比实验（.+ vs .+）$/.test(ext.p09DraftName.trim())) return;
      const bObj = authSnaps.find((s) => s.snapshotId === ext.p09DraftBase);
      const cObj = authSnaps.find((s) => s.snapshotId === ext.p09DraftCand);
      if (bObj && cObj) {
        ext.p09DraftName = `对比实验（${bObj.taskId} vs ${cObj.taskId}）`;
        ext.p09DraftNameAuto = true;
      } else {
        ext.p09DraftName = "";
        ext.p09DraftNameAuto = true;
      }
    };
    const p09n = document.getElementById("ext-p09-new");
    if (p09n) p09n.onclick = () => {
      if (role.id !== "eval_owner") {
        audit(`越权新建对比实验（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("仅评测负责人（林工）可以新建对比实验，请切换身份后再操作。");
      }
      const authSnaps = getAuthorizedPublishedSnapshots(state, ctx.isTaskRevoked);
      if (authSnaps.length < 2) {
        ext.p09ShowCreateForm = false;
        ext.p09DraftBase = "";
        ext.p09DraftCand = "";
        ext.p09DraftName = "";
        ext.p09DraftStaleMsg = "";
        audit(`阻断新建对比实验（${role.name} · 有权已发布快照仅 ${authSnaps.length} 份）`, "PERMISSION_DENIED / 403 阻断");
        render();
        return toast(`当前有权读取的已发布正式快照不足 2 份（当前 ${authSnaps.length} 份），已阻止新建对比实验。`);
      }
      ext.p09ShowCreateForm = true;
      ext.p09DraftBase = authSnaps[0].snapshotId;
      ext.p09DraftCand = authSnaps[1].snapshotId;
      ext.p09DraftName = `对比实验（${authSnaps[0].taskId} vs ${authSnaps[1].taskId}）`;
      ext.p09DraftNameAuto = true;
      ext.p09DraftVar = "";
      ext.p09DraftStaleMsg = "";
      render();
    };
    const p09cName = document.getElementById("ext-p09-c-name");
    if (p09cName) p09cName.oninput = (e) => {
      ext.p09DraftName = e.target.value;
      ext.p09DraftNameAuto = !e.target.value.trim();
    };
    const p09cVar = document.getElementById("ext-p09-c-var");
    if (p09cVar) p09cVar.oninput = (e) => { ext.p09DraftVar = e.target.value; };
    const p09cBase = document.getElementById("ext-p09-c-base");
    if (p09cBase) p09cBase.onchange = (e) => {
      ext.p09DraftBase = e.target.value;
      const authSnaps = getAuthorizedPublishedSnapshots(state, ctx.isTaskRevoked);
      syncP09AutoName(authSnaps);
      if (ext.p09DraftBase && ext.p09DraftCand && ext.p09DraftBase !== ext.p09DraftCand) ext.p09DraftStaleMsg = "";
      render();
    };
    const p09cCand = document.getElementById("ext-p09-c-cand");
    if (p09cCand) p09cCand.onchange = (e) => {
      ext.p09DraftCand = e.target.value;
      const authSnaps = getAuthorizedPublishedSnapshots(state, ctx.isTaskRevoked);
      syncP09AutoName(authSnaps);
      if (ext.p09DraftBase && ext.p09DraftCand && ext.p09DraftBase !== ext.p09DraftCand) ext.p09DraftStaleMsg = "";
      render();
    };
    const p09cCancel = document.getElementById("ext-p09-create-cancel");
    if (p09cCancel) p09cCancel.onclick = () => {
      ext.p09ShowCreateForm = false;
      ext.p09DraftBase = "";
      ext.p09DraftCand = "";
      ext.p09DraftName = "";
      ext.p09DraftNameAuto = true;
      ext.p09DraftVar = "";
      ext.p09DraftStaleMsg = "";
      render();
    };
    const p09cSub = document.getElementById("ext-p09-create-submit");
    if (p09cSub) p09cSub.onclick = () => {
      if (role.id !== "eval_owner") {
        audit(`越权提交对比实验（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("仅评测负责人（林工）可以创建对比实验。");
      }
      reconcileDrafts(ctx);
      const authSnaps = getAuthorizedPublishedSnapshots(state, ctx.isTaskRevoked);
      const baseSnap = (document.getElementById("ext-p09-c-base")?.value ?? ext.p09DraftBase ?? "").trim();
      const candSnap = (document.getElementById("ext-p09-c-cand")?.value ?? ext.p09DraftCand ?? "").trim();
      const baseObj = authSnaps.find((s) => s.snapshotId === baseSnap);
      const candObj = authSnaps.find((s) => s.snapshotId === candSnap);
      if (!baseSnap || !candSnap || !baseObj || !candObj || isSnapshotOfRevokedTask(baseSnap, state, ctx.isTaskRevoked) || isSnapshotOfRevokedTask(candSnap, state, ctx.isTaskRevoked)) {
        audit(`阻断使用失效或未重新确认来源新建对比实验（${baseSnap || "空"} vs ${candSnap || "空"} · ${role.name}）`, "PERMISSION_DENIED / SOURCE_INVALIDATED · 403 阻断");
        render();
        return toast("请先重新选择两份当前有权读取的已发布正式快照后再保存（原来源失效或未选齐，已阻止写入）。");
      }
      if (baseSnap === candSnap) {
        return toast("基准快照与候选快照必须选择两份不同的已发布正式快照。");
      }
      const declaredVar = (document.getElementById("ext-p09-c-var")?.value || "").trim();
      const name = (document.getElementById("ext-p09-c-name")?.value || "").trim() || `对比实验（${baseObj.taskId} vs ${candObj.taskId}）`;
      const id = `EXP-2026-0${ext.p09Experiments.length + 1}`;
      const isDraft = !declaredVar;
      const baseMetaForRate = resolveSnapshotMeta(baseSnap, state);
      const candMetaForRate = resolveSnapshotMeta(candSnap, state);
      const draftExp = {
        id,
        name,
        variable: isDraft ? "未声明比较变量（草稿）" : declaredVar,
        baseSnap,
        candSnap,
        isDraft,
        comparability: isDraft ? "草稿（未声明比较变量，未生成正式结论）" : "",
        accBase: computeSnapshotPassRateLabel(baseMetaForRate),
        accCand: computeSnapshotPassRateLabel(candMetaForRate),
        p95: "按实测快照读取",
        costPer1k: "按 P14 核算",
        status: isDraft ? "草稿" : "已完成",
      };
      const ana = analyzeExperimentComparison(draftExp, state);
      draftExp.comparability = ana.comparability;
      ext.p09Experiments.unshift(draftExp);
      ext.p09SelectedExpId = id;
      ext.p09ShowCreateForm = false;
      ext.p09DraftStaleMsg = "";
      audit(`评测负责人（${role.name}）新建对比实验 ${id}（${baseSnap} vs ${candSnap}）`, isDraft ? "未声明变量 · 仅存草稿" : `已声明变量「${declaredVar}」 · ${ana.comparability}`);
      render();
      toast(isDraft ? `未声明比较变量，已将 ${id} 保存为草稿（不生成正式可比结论）。` : `已新建对比实验 ${id}（${ana.comparability} · 实际配对 ${ana.pairedCount} 项）。`);
    };
    main.querySelectorAll("[data-ext-p09-open]").forEach((b) => {
      b.onclick = () => {
        const exp = ext.p09Experiments.find((x) => x.id === b.dataset.extP09Open);
        if (!exp) return;
        if (isSnapshotOfRevokedTask(exp.baseSnap, state, ctx.isTaskRevoked) || isSnapshotOfRevokedTask(exp.candSnap, state, ctx.isTaskRevoked)) {
          audit(`越权查看已撤权实验 ${exp.id}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("关联任务的访问权限已撤销，无法查看该对比实验详情。");
        }
        ext.p09SelectedExpId = exp.id;
        navigateToPage("P09-UI-02");
      };
    });
    const p09sl = document.getElementById("ext-p09-slice");
    if (p09sl) p09sl.onchange = (e) => { ext.p09Slice = e.target.value; render(); };
    const p09dg = document.getElementById("ext-p09-deg");
    if (p09dg) p09dg.onchange = (e) => { ext.p09OnlyDeg = e.target.checked; render(); };
    main.querySelectorAll("[data-ext-approve-bl]").forEach((b) => {
      b.onclick = () => {
        const bl = ext.p09Baselines.find((x) => x.id === b.dataset.extApproveBl);
        if (!bl || !["biz_owner","qa_auditor"].includes(role.id) || bl.status!=="待审批") return;
        if (bl.eligible===false) return toast("未达到绝对质量门槛，无法批准晋升");
        if (isSnapshotOfRevokedTask(bl.snapshot, state, ctx.isTaskRevoked)) {
          audit(`越权审批已撤权快照基线 ${bl.id}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("关联快照对应的任务权限已撤销，无法执行基线审批。");
        }
        bl.status = "当前生效"; bl.approvedBy = `${role.name}（刚刚批准）`;
        audit(`批准基线晋升 ${bl.id}`, "成功");
        render(); toast(`基线 ${bl.id} 已获批生效！`);
      };
    });

    // P10 bindings
    const p10cf = document.getElementById("ext-p10-cat");
    if (p10cf) p10cf.onchange = (e) => { ext.p10CatFilter = e.target.value; render(); };
    const p10n = document.getElementById("ext-p10-new");
    if (p10n) p10n.onclick = () => {
      if (role.id !== "eval_owner") {
        audit(`越权新建问题诊断单（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("仅评测负责人（林工）可以新建问题诊断单，请切换身份后再操作。");
      }
      const diagSources = getAuthorizedDiagSources(state, ctx.isTaskRevoked);
      if (!diagSources.length) {
        ext.p10ShowCreateForm = false;
        ext.p10DraftSnapKey = "";
        ext.p10DraftSampleId = "";
        ext.p10DraftTitle = "";
        ext.p10DraftStaleMsg = "";
        audit(`无可用授权已发布快照新建诊断单（${role.name}）`, "NO_AUTHORIZED_SNAPSHOT / 403 阻断");
        render();
        return toast("当前没有可访问的已发布正式快照与对应样本，无法新建诊断单（探索任务无正式快照，不可冒充正式快照建单）。");
      }
      const firstSrc = diagSources[0];
      const firstSample = firstSrc.samples[0];
      ext.p10ShowCreateForm = true;
      ext.p10DraftSnapKey = firstSrc.key;
      ext.p10DraftSampleId = firstSample.id;
      ext.p10DraftCat = "产品质量";
      ext.p10DraftTitle = `${firstSample.title}（${firstSample.reason || firstSample.currScore}）`;
      ext.p10DraftStaleMsg = "";
      render();
    };
    const p10cSnap = document.getElementById("ext-p10-c-snap");
    if (p10cSnap) p10cSnap.onchange = (e) => {
      ext.p10DraftSnapKey = e.target.value;
      const diagSources = getAuthorizedDiagSources(state, ctx.isTaskRevoked);
      const src = diagSources.find((s) => s.key === ext.p10DraftSnapKey);
      if (src && src.samples.length) {
        ext.p10DraftSampleId = src.samples[0].id;
        ext.p10DraftTitle = `${src.samples[0].title}（${src.samples[0].reason || src.samples[0].currScore}）`;
        ext.p10DraftStaleMsg = "";
      } else {
        ext.p10DraftSampleId = "";
        ext.p10DraftTitle = "";
      }
      render();
    };
    const p10cSample = document.getElementById("ext-p10-c-sample");
    if (p10cSample) p10cSample.onchange = (e) => {
      ext.p10DraftSampleId = e.target.value;
      const diagSources = getAuthorizedDiagSources(state, ctx.isTaskRevoked);
      const src = diagSources.find((s) => s.key === ext.p10DraftSnapKey);
      const sm = src?.samples.find((x) => x.id === ext.p10DraftSampleId);
      if (sm) {
        ext.p10DraftTitle = `${sm.title}（${sm.reason || sm.currScore}）`;
        ext.p10DraftStaleMsg = "";
      } else {
        ext.p10DraftTitle = "";
      }
      render();
    };
    const p10cCat = document.getElementById("ext-p10-c-cat");
    if (p10cCat) p10cCat.onchange = (e) => { ext.p10DraftCat = e.target.value; };
    const p10cTitle = document.getElementById("ext-p10-c-title");
    if (p10cTitle) p10cTitle.oninput = (e) => { ext.p10DraftTitle = e.target.value; };
    const p10cCancel = document.getElementById("ext-p10-create-cancel");
    if (p10cCancel) p10cCancel.onclick = () => {
      ext.p10ShowCreateForm = false;
      ext.p10DraftSnapKey = "";
      ext.p10DraftSampleId = "";
      ext.p10DraftTitle = "";
      ext.p10DraftStaleMsg = "";
      render();
    };
    const p10cSub = document.getElementById("ext-p10-create-submit");
    if (p10cSub) p10cSub.onclick = () => {
      if (role.id !== "eval_owner") {
        audit(`越权提交问题诊断单（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("仅评测负责人（林工）可以新建问题诊断单。");
      }
      reconcileDrafts(ctx);
      const diagSources = getAuthorizedDiagSources(state, ctx.isTaskRevoked);
      const snapKey = (document.getElementById("ext-p10-c-snap")?.value ?? ext.p10DraftSnapKey ?? "").trim();
      const sampleId = (document.getElementById("ext-p10-c-sample")?.value ?? ext.p10DraftSampleId ?? "").trim();
      const src = diagSources.find((s) => s.key === snapKey);
      const sample = src ? src.samples.find((sm) => sm.id === sampleId) : null;
      if (!snapKey || !sampleId || !src || !sample || isRevokedTaskInState(src.taskId, state, ctx.isTaskRevoked) || isSnapshotOfRevokedTask(src.snapshotId, state, ctx.isTaskRevoked)) {
        audit(`阻断失效或未重新确认来源新建诊断单（${snapKey || "空"} / ${sampleId || "空"} · ${role.name}）`, "INVALID_DIAG_SOURCE / SOURCE_INVALIDATED · 403 阻断");
        render();
        return toast("原来源已撤权或未重新选择有权快照与所属样本，已阻止保存诊断单（禁止自动换源写入）。");
      }
      const title = (document.getElementById("ext-p10-c-title")?.value || "").trim();
      if (!title) return toast("请填写问题摘要后再保存诊断单。");
      const category = document.getElementById("ext-p10-c-cat")?.value || ext.p10DraftCat || "产品质量";
      const isManual = isManualSampleRecord(sample);
      const manualProv = src.manualProvenance || null;
      let matchedJob = null;
      let matchedBinding = null;
      if (!isManual) {
        for (const j of ext.p06Jobs) {
          syncJobFromLinkedTask(j, state);
          if (j.taskId !== src.taskId) continue;
          const bd = (j.snapshotBindings || []).find((x) => x.snapshotId === src.snapshotId);
          if (bd) { matchedJob = j; matchedBinding = bd; break; }
        }
      }
      const id = `DIAG-2026-00${ext.p10Issues.length + 1}`;
      ext.p10Issues.unshift({
        id,
        title,
        category,
        severity: sample.currScore && sample.currScore.includes("不通过") ? "严重" : "一般",
        taskId: src.taskId,
        snapshotId: src.snapshotId,
        snapshotRev: src.snapshotRev || "r1",
        sampleId: sample.id,
        sourceKind: isManual ? "manual" : "auto",
        evidence: sample.evidence || sample.reason || "",
        manualBatchId: isManual ? (manualProv?.batchId || null) : null,
        manualRound: isManual ? (manualProv?.round || null) : null,
        manualLockedBy: isManual ? (manualProv?.lockedBy || null) : null,
        manualSummary: isManual
          ? (manualProv
            ? `一评：${manualProv.rater1Verdict} ／ 二评：${manualProv.rater2Verdict} ／ 仲裁：${manualProv.arbiterVerdict} · 结论：${manualProv.finalVerdict}`
            : `纯人工样本（${src.snapshotId} 发布时尚未完成人工锁定）`)
          : "",
        jobId: !isManual && matchedJob ? matchedJob.id : null,
        attempt: !isManual && matchedBinding ? matchedBinding.attempt : null,
        jobImplVer: !isManual && matchedBinding ? matchedBinding.implVer : null,
        jobNote: isManual
          ? "纯人工执行样本（仅追溯人工评审批次、意见与锁定记录，不关联自动评分作业）"
          : (src.importPackageId
            ? `外部已有记录回传包 ${src.importPackageId}（流水 ${src.importFlowId || "—"}${src.importVerifyId ? ` · 核验记录 ${src.importVerifyId}` : ""}），不虚构平台执行或自动评分作业，已直接绑定原快照样本证据`
            : (matchedJob ? `${matchedBinding.implVer} · ${src.taskId} · ${src.snapshotId} · 自动执行 #${matchedBinding.attempt}` : `任务 ${src.taskId} / ${src.snapshotId} 无对应自动评分作业，已直接绑定原快照样本证据`)),
        owner: "王工（被测系统）",
        extTicket: "未建单",
        handoffReceipt: "待交接",
        fixVer: "未验证",
        status: "已新建",
      });
      ext.p10SelectedIssueId = id;
      ext.p10ShowCreateForm = false;
      ext.p10DraftSnapKey = "";
      ext.p10DraftSampleId = "";
      ext.p10DraftTitle = "";
      ext.p10DraftStaleMsg = "";
      audit(`新建问题诊断单 ${id}（${src.taskId} / ${src.snapshotId} / ${sample.id}）`, isManual ? "纯人工样本来源归属与权限校验通过" : `来源归属与权限校验通过${matchedJob ? `（${matchedJob.id} 自动执行 #${matchedBinding.attempt}）` : ""}`);
      render();
      toast(`已新建诊断单 ${id}（严格绑定 ${src.taskId} / ${src.snapshotId} / ${sample.id}）。`);
    };
    main.querySelectorAll("[data-ext-p10-open]").forEach((b) => {
      b.onclick = () => {
        const d = ext.p10Issues.find((x) => x.id === b.dataset.extP10Open);
        if (!d) return;
        if (isRevokedTaskInState(d.taskId, state, ctx.isTaskRevoked) || isSnapshotOfRevokedTask(d.snapshotId, state, ctx.isTaskRevoked)) {
          audit(`越权查看已撤权任务诊断证据链 ${d.id}（${d.taskId} / ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`权限已撤销：您已无权访问任务 ${d.taskId}，无法查看诊断单 ${d.id} 的原始失败依据。`);
        }
        ext.p10SelectedIssueId = d.id;
        navigateToPage("P10-UI-02");
      };
    });
    const p10sc = document.getElementById("ext-p10-save-cat");
    if (p10sc) p10sc.onclick = () => {
      if (role.id !== "eval_owner") {
        audit(`越权调整诊断单归因 ${p10sc.dataset.issueId || ext.p10SelectedIssueId || ""}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast("仅评测负责人（林工）可以调整五类归因，当前身份仅可查看。");
      }
      const targetId = p10sc.dataset.issueId || ext.p10SelectedIssueId;
      const d = ext.p10Issues.find((x) => x.id === targetId);
      if (!d) return;
      if (isRevokedTaskInState(d.taskId, state, ctx.isTaskRevoked) || isSnapshotOfRevokedTask(d.snapshotId, state, ctx.isTaskRevoked)) {
        audit(`越权修改已撤权任务诊断归因 ${d.id}（${d.taskId} / ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        return toast(`权限已撤销：无法修改已撤权任务 ${d.taskId} 的问题归因。`);
      }
      d.category = document.getElementById("ext-p10-recat").value;
      audit(`调整诊断单 ${d.id} 归因为 ${d.category}`, "成功");
      render(); toast(`已更新 ${d.id} 归因为「${d.category}」。`);
    };
    main.querySelectorAll("[data-ext-merge-ok]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "eval_owner") {
          audit(`越权确认 AI 归并建议 ${b.dataset.extMergeOk}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("仅评测负责人（林工）可以确认 AI 归并建议。");
        }
        const c = ext.p10MergeClusters.find((x) => x.id === b.dataset.extMergeOk);
        if (!c) return;
        c.status = "已人工确认合并";
        audit(`人工确认 AI 归并建议 ${c.id}`, "已合并");
        render(); toast(`已人工确认合并聚类 ${c.id}。`);
      };
    });
    main.querySelectorAll("[data-ext-merge-no]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "eval_owner") {
          audit(`越权拒绝 AI 归并建议 ${b.dataset.extMergeNo}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("仅评测负责人（林工）可以处置 AI 归并建议。");
        }
        const c = ext.p10MergeClusters.find((x) => x.id === b.dataset.extMergeNo);
        if (!c) return;
        c.status = "已拒绝拆开";
        render();
      };
    });
    main.querySelectorAll("[data-ext-p10-sync]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "eval_owner" && role.id !== "sys_tech" && role.id !== "admin") {
          audit(`越权关联外部缺陷 ${b.dataset.extP10Sync}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("当前身份无权关联外部缺陷，仅评测负责人、技术负责人或管理员可操作。");
        }
        const d = ext.p10Issues.find((x) => x.id === b.dataset.extP10Sync);
        if (!d) return;
        if (isRevokedTaskInState(d.taskId, state, ctx.isTaskRevoked)) {
          audit(`越权同步已撤权任务外部缺陷 ${d.id}（${d.taskId} / ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`权限已撤销：无法操作任务 ${d.taskId} 关联的问题单 ${d.id}。`);
        }
        const idx = ext.p10Issues.indexOf(d);
        d.extTicket = `FEISHU-BUG-${5100 + Math.max(0, idx)}（幂等已关联 · 外部主态）`;
        audit(`幂等查询并关联外部缺陷 ${d.id}`, "成功");
        render(); toast("已执行幂等查询并关联外部缺陷（主状态归属外部系统）。");
      };
    });
    main.querySelectorAll("[data-ext-p10-handoff]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "eval_owner" && role.id !== "sys_tech" && role.id !== "admin") {
          audit(`越权登记人工交接回执 ${b.dataset.extP10Handoff}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("当前身份无权登记人工交接回执，仅评测负责人、技术负责人或管理员可操作。");
        }
        const d = ext.p10Issues.find((x) => x.id === b.dataset.extP10Handoff);
        if (!d) return;
        if (isRevokedTaskInState(d.taskId, state, ctx.isTaskRevoked)) {
          audit(`越权登记已撤权任务人工交接 ${d.id}（${d.taskId} / ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`权限已撤销：无法操作任务 ${d.taskId} 关联的问题单 ${d.id}。`);
        }
        d.handoffReceipt = `D-09 人工交接已签收（${role.name} · 刚刚）`;
        render(); toast("已登记 D-09 人工交接与接收回执。");
      };
    });
    main.querySelectorAll("[data-ext-p10-verify]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "eval_owner" && role.id !== "sys_tech") {
          audit(`越权执行修复验证 ${b.dataset.extP10Verify}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("当前身份无权执行修复验证，仅评测负责人（林工）或被测技术负责人（王工）可操作。");
        }
        const d = ext.p10Issues.find((x) => x.id === b.dataset.extP10Verify);
        if (!d) return;
        if (isRevokedTaskInState(d.taskId, state, ctx.isTaskRevoked)) {
          audit(`越权验证已撤权任务诊断修复 ${d.id}（${d.taskId} / ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`权限已撤销：无法验证已撤权任务 ${d.taskId} 关联的问题单 ${d.id}。`);
        }
        d.fixVer = "zhixing-v2.4.2 · SNAP-FIX-01（验证通过）"; d.status = "已验证可沉淀";
        audit(`诊断单 ${d.id} 关联新运行验证通过`, "成功");
        render(); toast("新版本修复验证通过（原失败快照只读保留）。");
      };
    });
    main.querySelectorAll("[data-ext-p10-target]").forEach((sel) => {
      sel.onchange = () => {
        const r = ext.p10RegCandidates.find((x) => x.id === sel.dataset.extP10Target);
        if (r) r.selectedTarget = sel.value;
      };
    });
    main.querySelectorAll("[data-ext-push-p01]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "eval_owner") {
          audit(`越权推送回归候选 ${b.dataset.extPushP01}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("您没有回归候选推送权限，请由评测负责人（林工）推送至草稿用例集。");
        }
        const r = ext.p10RegCandidates.find((x) => x.id === b.dataset.extPushP01);
        if (!r || r.pushed) return;
        const srcDiag = ext.p10Issues.find((x) => x.id === r.diagId);
        if (srcDiag && isRevokedTaskInState(srcDiag.taskId, state, ctx.isTaskRevoked)) {
          audit(`越权推送已撤权任务回归候选 ${r.id}（${srcDiag.taskId} / ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`权限已撤销：无法推送已撤权任务 ${srcDiag.taskId} 关联的回归候选 ${r.id}。`);
        }
        const base = state.caseSets.find((c) => c.id === r.targetCs) || state.caseSets[0];
        const rCat = r.category || base?.category || "office";
        let targetCs = r.selectedTarget && r.selectedTarget !== "__DERIVE__"
          ? state.caseSets.find((c) => c.id === r.selectedTarget && c.status !== "已发布")
          : null;
        if (targetCs && targetCs.category !== rCat) {
          audit(`阻断跨域回归推送 ${r.id}（${rCat} → ${targetCs.id}:${targetCs.category}）`, "CROSS_DOMAIN_WRITE_BLOCKED / 403 域隔离拦截");
          return toast(`无法跨业务域写入：回归候选 ${r.id} 属于「${rCat}」域，不能写入「${targetCs.category}」域用例集 ${targetCs.id}，请选择同域草稿。`);
        }
        if (!targetCs) {
          const newId = `${base.id}-REG-${state.caseSets.length + 1}`;
          targetCs = JSON.parse(JSON.stringify(base));
          targetCs.id = newId;
          targetCs.versionRoot = base.versionRoot || base.id;
          targetCs.version = `${base.version}.1-draft`;
          targetCs.status = "草稿";
          targetCs.availability = "ACTIVE";
          targetCs.techConfirmedBy = null;
          targetCs.bizConfirmedBy = null;
          state.caseSets.unshift(targetCs);
        }
        const traceSnapId = srcDiag?.snapshotId || r.snapshotId || "—";
        const traceSampleId = srcDiag?.sampleId || r.sampleId || "—";
        const traceReason = srcDiag?.sampleReason || srcDiag?.title || r.title;
        targetCs.members.push({
          code: `REG-${r.id}`,
          title: `【回归候选】${r.title}`,
          elements: ["basic"],
          execMode: "人工执行",
          automationRef: "",
          expected: `来源诊断 ${r.diagId}（固化快照 ${traceSnapId} · 样本 ${traceSampleId}：${traceReason}），须双签发布后方可正式引用`,
          sourceDiagId: r.diagId,
          sourceSnapshotId: traceSnapId,
          sourceSampleId: traceSampleId,
          aiOrigin: null,
          aiConfirmed: true,
        });
        if (ctx.onCaseSetMembersMutated) {
          ctx.onCaseSetMembersMutated(targetCs, `P10 回归候选 ${r.id} 推送`);
        } else {
          targetCs.status = "草稿"; targetCs.techConfirmedBy = null; targetCs.bizConfirmedBy = null;
        }
        r.pushed = true;
        r.pushedCsId = targetCs.id;
        audit(`回归候选 ${r.id} 推送至同域草稿集 ${targetCs.id}（原已发布集只读不变）`, `新指纹 ${targetCs.hash}，已清双签`);
        render(); toast(`已推送至同域草稿用例集「${targetCs.id}」（原已发布版本未改，新草稿已清双签并更新指纹 ${targetCs.hash}）。`);
      };
    });

    // P11 bindings
    main.querySelectorAll("[data-ext-fb-ok]").forEach((b) => {
      b.onclick = () => {
        const f = ext.p11Feedbacks[Number(b.dataset.extFbOk)];
        f.usage = "候选回归（禁估线上缺陷率）"; f.reviewedBy = role.name;
        audit(`复核线上反馈 ${f.id}`, "归类为候选回归");
        render(); toast(`已完成反馈 ${f.id} 复核。`);
      };
    });
    const guardSubCreateEdit = (actLabel, targetId) => {
      if (role.id !== "eval_owner") {
        audit(`越权${actLabel}订阅 ${targetId || ""}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        toast(`您当前身份「${role.name}」无权${actLabel}订阅，请由评测负责人（林工）操作。`);
        return false;
      }
      return true;
    };
    const guardSubToggle = (actLabel, targetId) => {
      if (role.id !== "eval_owner" && role.id !== "admin") {
        audit(`越权${actLabel}订阅 ${targetId || ""}（${role.name}）`, "PERMISSION_DENIED / 403 阻断");
        toast(`您当前身份「${role.name}」无权${actLabel}订阅，请由评测负责人（林工）或平台管理员（张工）操作。`);
        return false;
      }
      return true;
    };
    main.querySelectorAll("[data-ext-sub-eval-auth]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "eval_owner") return toast("仅评测负责人（林工）可签认！");
        const s = ext.p11Subs.find((x) => x.id === b.dataset.extSubEvalAuth);
        if (!s) return;
        s.evalAuth = true;
        s.authState = s.bizAuth ? "一次授权有效（林工＋赵经理）" : "林工已签 · 待赵经理签认";
        audit(`林工签认订阅 ${s.id} 一次授权`, s.authState);
        render(); toast(`已记录林工对订阅 ${s.id} 的签认。`);
      };
    });
    main.querySelectorAll("[data-ext-sub-biz-auth]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "biz_owner") return toast("仅业务负责人（赵经理）可签认！");
        const s = ext.p11Subs.find((x) => x.id === b.dataset.extSubBizAuth);
        if (!s) return;
        s.bizAuth = true;
        s.authState = s.evalAuth ? "一次授权有效（林工＋赵经理）" : "赵经理已签 · 待林工签认";
        audit(`赵经理签认订阅 ${s.id} 一次授权`, s.authState);
        render(); toast(`已记录赵经理对订阅 ${s.id} 的签认。`);
      };
    });
    main.querySelectorAll("[data-ext-sub-toggle]").forEach((b) => {
      b.onclick = () => {
        const s = ext.p11Subs.find((x) => x.id === b.dataset.extSubToggle);
        if (!s) return;
        if (!guardSubToggle(s.enabled ? "暂停" : "启用", s.id)) return;
        if (!s.enabled && (!s.evalAuth || !s.bizAuth)) {
          audit(`阻断未双签订阅 ${s.id} 启用`, "403 缺一次授权");
          return toast("启用拦截：必须完成林工与赵经理双签一次授权后方可启用！");
        }
        s.enabled = !s.enabled;
        audit(`${s.enabled ? "启用" : "暂停"}订阅 ${s.id}（${role.name}）`, "成功");
        render();
      };
    });
    main.querySelectorAll("[data-ext-sub-edit]").forEach((b) => {
      b.onclick = () => {
        const s = ext.p11Subs.find((x) => x.id === b.dataset.extSubEdit);
        if (!s) return;
        if (!guardSubCreateEdit("变更预算/套件", s.id)) return;
        s.budgetCap = s.budgetCap.includes("300") ? "¥ 450 / 次" : "¥ 300 / 次";
        s.evalAuth = false; s.bizAuth = false; s.enabled = false;
        s.authState = "配置已变更 · 待重签一次授权";
        audit(`修改订阅 ${s.id} 套件/预算上限，作废原一次授权并暂停`, "待重签");
        render(); toast(`已修改 ${s.id} 预算上限，原一次授权已作废并自动暂停，请双签重授！`);
      };
    });
    main.querySelectorAll("[data-ext-trg-retry]").forEach((b) => {
      b.onclick = () => {
        const t = ext.p11Triggers.find((x) => x.id === b.dataset.extTrgRetry);
        if (!t) return;
        if (isRevokedTaskInState(t.taskId, state, ctx.isTaskRevoked)) {
          audit(`越权恢复已撤权任务触发记录 ${t.id}（${t.taskId} / ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast("关联任务的访问权限已撤销，无法操作该触发记录。");
        }
        const sub = ext.p11Subs.find(s => s.id === t.subId);
        const deny = reason => {
          audit(`拒绝恢复触发 ${t.id} / ${t.subId}`, reason);
          toast(reason);
        };
        if (!["eval_owner", "admin"].includes(state.currentRole) || state.demoFlags.noWrite || state.demoFlags.noRead)
          return deny("403 仅评测负责人或平台管理员可复检。");
        if (!sub?.enabled || !sub.evalAuth || !sub.bizAuth)
          return deny("订阅已暂停或双签失效，请完成双签并启用后重试。");
        if (!t.recoverable || t.taskId || ext.p11Triggers.some(x => x.taskId && x.subId === t.subId && x.eventKey === t.eventKey))
          return deny("触发事件已处理，不重复预留或派工。");
        const budget = ext.p14Budgets.find(b => b.id === t.budgetId);
        const available = budget && budget.total - budget.confirmed - budget.provisional - budget.reserved;
        const cap = Number(sub.budgetCap.match(/\d+(?:\.\d+)?/)?.[0]);
        const amount = t.estimate;
        if (t.sigOk !== "验签通过" || !(amount > 0 && cap >= amount && available >= amount))
          return deny("事件验签或预算复检未通过，仍保留阻塞记录。");
        const task = ctx.dispatchRegression(t, sub);
        if (!task) return deny("固定套件、对象或授权不可用，仍保留阻塞记录。");
        budget.reserved += amount;
        ext.p14Reservations.unshift({
          id: "RSV-" + t.id, taskId: task.id, stage: "订阅回归 · " + task.activeRunId,
          token: "fence-" + t.id, est: amount, used: 0, remain: amount, status: "占用中"
        });
        t.taskId = task.id;
        t.budgetCheck = `复检通过（已预留 ¥${amount}）`;
        t.result = "已建回归运行 " + task.activeRunId + " · " + sub.suite;
        t.recoverable = false;
        sub.lastRun = task.activeRunId;
        audit(`恢复预算阻塞触发 ${t.id} / ${sub.id}`, t.result);
        render(); toast(t.result);
      };
    });
    const p11o = document.getElementById("ext-p11-obj");
    if (p11o) p11o.onchange = (e) => { ext.p11TrendObject = e.target.value; ext.p11RecalcMsg = ""; render(); };
    const p11w = document.getElementById("ext-p11-win");
    if (p11w) p11w.onchange = (e) => { ext.p11TrendWindow = e.target.value; ext.p11RecalcMsg = ""; render(); };
    const p11mt = document.getElementById("ext-p11-miss-toggle");
    if (p11mt) p11mt.onchange = (e) => { ext.p11SimMissingSnap = e.target.checked; ext.p11RecalcMsg = ""; render(); };
    const p11rf = document.getElementById("ext-p11-refresh-latest");
    if (p11rf) p11rf.onclick = () => {
      ext.p11LiveSynced = true;
      ext.p11CutoffTime = "2026-12-14 10:30（实时刷新）";
      ext.p11RecalcMsg = "";
      audit("P11 按当前最新已发布正式快照刷新趋势统计", `${ext.p11TrendObject} ${ext.p11TrendWindow}（未发布任务保持剔除）`);
      render(); toast("已按最新已发布正式快照刷新趋势统计（未发布草稿与探索任务保持剔除）！");
    };
    const p11rc = document.getElementById("ext-p11-recalc");
    if (p11rc) p11rc.onclick = () => {
      const fullPts = getTrendPoints(ext.p11TrendWindow, ext.p11TrendObject, state, ctx.isTaskRevoked);
      const scopeRestricted = hasRestrictedTasksInObject(ext.p11TrendObject, state, ctx.isTaskRevoked);
      const shownPts = ext.p11SimMissingSnap ? fullPts.slice(1) : fullPts;
      ext.p11RecalcScopeSig = `${ext.p11TrendObject}|${ext.p11TrendWindow}|${ext.p11LiveSynced}|${ext.p11SimMissingSnap}|${scopeRestricted}|${fullPts.map((p) => `${p.snapId}:${p.num}/${p.den}`).join(",")}`;
      const expN = fullPts.reduce((a, b) => a + b.num, 0);
      const expD = fullPts.reduce((a, b) => a + b.den, 0);
      const actN = shownPts.reduce((a, b) => a + b.num, 0);
      const actD = shownPts.reduce((a, b) => a + b.den, 0);
      const scopeSuffix = scopeRestricted ? "（当前按您的可见权限范围复算，未授权任务与快照已过滤）" : "";
      if (expN !== actN || expD !== actD) {
        ext.p11RecalcVerified = false;
        audit(`趋势复算校验不一致（${ext.p11TrendObject} / ${ext.p11TrendWindow}）`, `RECALC_MISMATCH · 期望 ${expN}/${expD} 实际 ${actN}/${actD}`);
        ext.p11RecalcMsg = `趋势数据复算不一致：当前对象（${ext.p11TrendObject} · ${ext.p11TrendWindow}）汇总应为 ${expN}/${expD}，但明细合计为 ${actN}/${actD}（缺少 1 份快照记录）。请补齐缺失快照后再刷新统计。${scopeSuffix}`;
        audit("P11-UI-06 趋势复算检测到缺失快照不一致", `${ext.p11TrendObject} ${ext.p11TrendWindow}：${actN}/${actD} vs ${expN}/${expD}`);
        render(); toast("复算校验发现快照缺失，已标红告警！");
      } else {
        ext.p11RecalcVerified = true;
        const pctText = actD ? `${((actN / actD) * 100).toFixed(2)}%` : "暂无可统计快照";
        ext.p11RecalcMsg = `复算 100% 一致 ✓：对象 ${ext.p11TrendObject} 时间窗 ${ext.p11TrendWindow} 共 ${shownPts.length} 份可见精确快照，汇总 ${actN}/${actD} = ${pctText}（与 P11-UI-05 完全吻合）。${scopeSuffix}`;
        audit("P11-UI-06 按 rule-trend-v1.4 复算一致", `${ext.p11TrendObject} ${ext.p11TrendWindow}：${actN}/${actD}`);
        render(); toast("按保存的选择规则复算校验 100% 一致！");
      }
    };

    // P12 bindings
    const p12as = document.getElementById("ext-p12-adopt-suite");
    if (p12as) p12as.onclick = () => { audit("P12 采纳推荐套件 ST-OFFICE-PDF 为草稿", "成功"); startNewTask("formal", "ST-OFFICE-PDF"); };
    const p12ag = document.getElementById("ext-p12-adopt-gen");
    if (p12ag) p12ag.onclick = () => { audit("P12 采纳推荐套件 ST-OFFICE-GEN 为草稿", "成功"); startNewTask("formal", "ST-OFFICE-GEN"); };
    main.querySelectorAll("[data-ext-cand-text]").forEach((ta) => {
      ta.oninput = () => {
        const c = ext.p12Candidates[Number(ta.dataset.extCandText)];
        c.text = ta.value; c.validState = "已编辑 · 旧校验失效";
        render();
      };
    });
    main.querySelectorAll("[data-ext-cand-reval]").forEach((b) => {
      b.onclick = () => { const c = ext.p12Candidates[Number(b.dataset.extCandReval)]; c.validState = "已校验"; render(); toast(`候选 ${c.id} 重新校验通过。`); };
    });
    main.querySelectorAll("[data-ext-cand-adopt]").forEach((b) => {
      b.onclick = () => {
        const c = ext.p12Candidates[Number(b.dataset.extCandAdopt)];
        c.status = "已采纳为草稿（不直发）";
        audit(`采纳 P12 候选 ${c.id} 为草稿`, "成功");
        render(); toast(`已采纳 ${c.id} 为草稿，请按资产流程确认发布。`);
      };
    });
    main.querySelectorAll("[data-ext-p12-handoff]").forEach((b) => {
      b.onclick = () => {
        const it = ext.p12Items.find((x) => x.id === b.dataset.extP12Handoff);
        if (!it) return;
        if (isRevokedTaskInState(it.taskId, state, ctx.isTaskRevoked)) {
          audit(`越权发起已撤权任务协同交接 ${it.id}（${it.taskId} / ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`权限已撤销：无法对已撤权任务 ${it.taskId} 发起协同交接提醒。`);
        }
        state.handoffTodos ||= [];
        const exists = state.handoffTodos.some((h) => h.colId === it.id && h.digest === it.digest && !h.done);
        if (!exists) {
          state.handoffTodos.unshift({
            colId: it.id, taskId: it.taskId, targetRoleId: it.targetRoleId || "biz_owner",
            fromName: role.name, title: it.template, rev: it.rev, digest: it.digest, gap: it.gap, done: false,
          });
        }
        it.syncState = `已送达 ${it.targetRoleName || "接收人"} 待办`;
        audit(`发起协同交接 ${it.id}（绑定 ${it.rev}/${it.digest} → ${it.targetRoleName}）`, "已写入接收人待办列表");
        render(); toast(`已向 ${it.targetRoleName} 写入绑定 ${it.rev}/${it.digest} 的待办交接（切换至 ${it.targetRoleName} 可在首页与顶栏通知查看）！`);
      };
    });
    const p12MsgInput = document.getElementById("ext-p12-msg");
    if (p12MsgInput) p12MsgInput.oninput = (e) => setDraft(role.id, "P12-UI-05", "msg", e.target.value);
    const p12NcInput = document.getElementById("ext-p12-nc");
    if (p12NcInput) p12NcInput.oninput = (e) => setDraft(role.id, "P12-UI-05", "nc", e.target.value);
    const p12CanSee = () => (ext.p12PrivacyMode === "PRIVATE" ? role.id === ext.p12OwnerRoleId : ext.p12SharedRoleIds.includes(role.id));
    const p12pm = document.getElementById("ext-p12-post-msg");
    if (p12pm) p12pm.onclick = () => {
      if (!p12CanSee()) return toast("当前事项为私密或受限可见，您暂无权限发表讨论。");
      const v = document.getElementById("ext-p12-msg").value.trim();
      if (!v) return toast("请输入讨论内容");
      ext.p12Discussions.push({ actor: role.name, authorRoleId: role.id, time: "刚刚", text: v, tag: "讨论意见（不改当前门槛）", visibility: ext.p12PrivacyMode });
      setDraft(role.id, "P12-UI-05", "msg", "");
      render();
    };
    const p12anc = document.getElementById("ext-p12-add-nc");
    if (p12anc) p12anc.onclick = () => {
      if (!p12CanSee()) return toast("当前事项为私密或受限可见，您暂无权限登记约束。");
      const v = document.getElementById("ext-p12-nc").value.trim();
      if (!v) return toast("请输入约束内容");
      ext.p12NextConstraints.push({ id: `NC-0${ext.p12NextConstraints.length + 1}`, text: v, status: "下一轮生效", visibility: ext.p12PrivacyMode, authorRoleId: role.id });
      setDraft(role.id, "P12-UI-05", "nc", "");
      render(); toast("已登记为「下一轮生效」约束。");
    };
    const p12CanManagePriv = () => role.id === ext.p12OwnerRoleId || role.id === "biz_owner" || role.id === "admin";
    main.querySelectorAll("[data-ext-priv]").forEach((b) => {
      b.onclick = () => {
        if (!p12CanManagePriv()) return toast("仅事项创建人（林工）、业务负责人（赵经理）或平台管理员（张工）可以调整可见范围。");
        ext.p12PrivacyMode = b.dataset.extPriv;
        audit(`切换协同事项可见性为 ${ext.p12PrivacyMode}（${role.name}）`, "成功（立即生效）");
        render();
      };
    });
    const p12am = document.getElementById("ext-p12-add-mem");
    if (p12am) p12am.onclick = () => {
      if (!p12CanManagePriv()) return toast("仅事项创建人（林工）、业务负责人（赵经理）或平台管理员（张工）可以管理共享成员。");
      if (!ext.p12SharedRoleIds.includes("qa_auditor")) {
        ext.p12SharedRoleIds.push("qa_auditor");
        ext.p12SharedMembers.push("周经理（质量审核人）");
      }
      audit(`显式添加协同共享成员：周经理（${role.name}）`, "成功");
      render();
    };
    const p12ar2 = document.getElementById("ext-p12-add-r2");
    if (p12ar2) p12ar2.onclick = () => {
      if (!p12CanManagePriv()) return toast("仅事项创建人（林工）、业务负责人（赵经理）或平台管理员（张工）可以管理共享成员。");
      if (!ext.p12SharedRoleIds.includes("reviewer2")) {
        ext.p12SharedRoleIds.push("reviewer2");
        ext.p12SharedMembers.push("李工（二评评审员）");
      }
      audit(`显式添加协同共享成员：李工（${role.name}）`, "成功");
      render();
    };
    main.querySelectorAll("[data-ext-p12-rm-mem]").forEach((b) => {
      b.onclick = () => {
        if (!p12CanManagePriv()) return toast("仅事项创建人（林工）、业务负责人（赵经理）或平台管理员（张工）可以移除共享成员。");
        const rid = b.dataset.extP12RmMem;
        if (rid === ext.p12OwnerRoleId) return toast("发起人不可移除自身！");
        const idx = ext.p12SharedRoleIds.indexOf(rid);
        if (idx >= 0) {
          ext.p12SharedRoleIds.splice(idx, 1);
          ext.p12SharedMembers.splice(idx, 1);
          audit(`移除协同共享成员：${rid}`, "已移除（立即屏蔽可见性）");
          render(); toast("已移除该共享成员，其对受限讨论与约束的访问已立即收回。");
        }
      };
    });

    // P13 bindings
    const p13sy = document.getElementById("ext-p13-sync");
    if (p13sy) p13sy.onclick = () => { ext.p13LastSync = "2026-12-13 15:20:00（刚完成增量同步）"; audit("执行企业目录 SSO/LDAP 增量同步", "成功"); render(); toast("目录同步完成，失效账号已保持禁登。"); };
    main.querySelectorAll("[data-ext-pub-pack]").forEach((b) => {
      b.onclick = () => {
        const p = ext.p13Packs[Number(b.dataset.extPubPack)];
        p.status = "已发布"; p.ver = "v1.0"; p.sepCheck = "通过（职责分离与无自审校验通过）";
        audit(`发布权限包 ${p.id} ${p.ver}`, "成功");
        render(); toast(`权限包 ${p.name} 已通过校验并发布！`);
      };
    });
    const p13rm = document.getElementById("ext-p13-run-match");
    if (p13rm) p13rm.onclick = () => {
      ext.p13RuleTestDept = document.getElementById("ext-p13-dept").value;
      ext.p13RuleTestBiz = document.getElementById("ext-p13-biz").value;
      if (ext.p13RuleTestDept.includes("冲突")) {
        ext.p13RuleTestOut = "规则匹配冲突：同层级命中两条最高优先级规则，系统已停止自动绑定，请管理员调整规则优先级。";
      } else if (ext.p13RuleTestDept === "智能座舱部" || ext.p13RuleTestBiz.includes("车载")) {
        ext.p13RuleTestOut = "匹配命中（L1 部门＋业务类型）：PACK-CAR-HIGH v1.3（车载座舱高风险专项权限包）";
      } else {
        ext.p13RuleTestOut = "匹配命中（L1 部门＋业务类型）：PACK-ENT-STD v2.1（企业 AI 正式发版权限包）";
      }
      render();
    };
    const p13rd = document.getElementById("ext-p13-run-diag");
    main.querySelectorAll("#ext-p13-dr,#ext-p13-dt,#ext-p13-da").forEach(el => {
      el.onchange = () => { ext.p13DiagOut = false; p13rd.nextElementSibling?.remove(); };
    });
    if (p13rd) p13rd.onclick = () => {
      ext.p13DiagRole = document.getElementById("ext-p13-dr").value;
      ext.p13DiagTask = document.getElementById("ext-p13-dt").value;
      ext.p13DiagAction = document.getElementById("ext-p13-da").value;
      ext.p13DiagOut = true;
      render();
    };
    main.querySelectorAll("[data-ext-shr-ok]").forEach((b) => {
      b.onclick = () => { const s = ext.p13Shares[Number(b.dataset.extShrOk)]; s.status = "生效中"; audit(`批准受控共享 ${s.id}`, "已生效"); render(); toast("受控共享已批准生效。"); };
    });
    main.querySelectorAll("[data-ext-shr-rev]").forEach((b) => {
      b.onclick = () => { const s = ext.p13Shares[Number(b.dataset.extShrRev)]; s.status = "已实时撤销（停止访问）"; audit(`实时撤销共享授权 ${s.id}`, "PERMISSION_DENIED / 403 已阻断"); render(); toast("已实时撤销该共享授权，对方已无法继续访问。"); };
    });

    // P14 bindings
    main.querySelectorAll("[data-p14-select-pol]").forEach((b) => {
      b.onclick = () => { ext.p14SelectedPolicyId = b.dataset.p14SelectPol; render(); };
    });
    const p14ArchBtn = document.getElementById("btn-p14-v26-toggle-archive");
    if (p14ArchBtn) p14ArchBtn.onclick = () => {
      const pol = ext.p14ProjectPolicies.find((x) => x.id === ext.p14SelectedPolicyId);
      if (!pol) return;
      pol.archived = !pol.archived;
      audit(`切换项目 ${pol.id} 归档状态 → ${pol.archived ? "ARCHIVED(409)" : "ACTIVE"}`, pol.archived ? "只读锁定" : "已恢复");
      render(); toast(`${pol.id} 已切换为${pol.archived ? "已归档只读（409 PROJECT_ARCHIVED）" : "活跃态"}。`);
    };
    const p14ApplyBtn = document.getElementById("btn-p14-v26-apply-mode");
    if (p14ApplyBtn) p14ApplyBtn.onclick = () => {
      const pol = ext.p14ProjectPolicies.find((x) => x.id === ext.p14SelectedPolicyId);
      if (!pol) return;
      const target = document.getElementById("p14-v26-target-mode")?.value || pol.mode;
      const reason = (document.getElementById("p14-v26-reason")?.value || "").trim();
      const refRaw = (document.getElementById("p14-v26-ref-limit")?.value || "").trim();
      const rank = { UNMANAGED: 1, COST_TRACKING_ONLY: 2, STRICT_BUDGET_CONTROL: 3 };
      const isDown = rank[target] < rank[pol.mode];
      const logAud = (resText) => ext.p14ModeAuditLog.unshift({
        ts: "2026-12-27 12:30", projectId: pol.id, actor: role.name,
        path: `${pol.mode} → ${target}`, ver: `v${pol.modeVersion}`, reason: reason || "—", result: resText
      });
      if (pol.archived) { logAud("409 PROJECT_ARCHIVED 拒绝"); audit(`归档项目 ${pol.id} 写拦截`, "409 PROJECT_ARCHIVED"); render(); return toast("409 PROJECT_ARCHIVED：已归档项目锁定只读。"); }
      if (isDown && role.id !== "admin") { logAud("403 MODE_DOWNGRADE_FORBIDDEN 拒绝"); audit(`非管理员降级 ${pol.id}`, "403 阻断"); render(); return toast("403 MODE_DOWNGRADE_FORBIDDEN：仅获权平台管理员可降级管控模式。"); }
      if (target === "STRICT_BUDGET_CONTROL" && (!pol.hasFormalAccount || pol.accountKind !== "FORMAL_BUDGET" || pol.limit <= 0)) {
        logAud("422 BUDGET_ACCOUNT_REQUIRED 拒绝"); audit(`未开正式户升强控 ${pol.id}`, "422 阻断"); render(); return toast("422 BUDGET_ACCOUNT_REQUIRED：须先开立有效正式预算账户（FORMAL_BUDGET）。");
      }
      const availNow = pol.limit - pol.confirmed - pol.provisional - pol.reserved;
      if (target === "STRICT_BUDGET_CONTROL" && availNow <= 0) {
        logAud("422 BUDGET_BALANCE_EXHAUSTED 拒绝"); audit(`余额耗尽升强控 ${pol.id}`, "422 阻断"); render(); return toast("422 BUDGET_BALANCE_EXHAUSTED：正式预算账户可用额 A ≤ 0，暂不可升强控。");
      }
      if (pol.mode === "STRICT_BUDGET_CONTROL" && isDown && (pol.reserved > 0 || pol.provisional > 0)) {
        logAud("409 ACTIVE_RESERVATIONS_EXIST 拒绝"); audit(`在途预留降级拦截 ${pol.id}`, "409 阻断"); render(); return toast("409 ACTIVE_RESERVATIONS_EXIST：存在在途预留/暂计，须核清 R=0, P=0 后降级。");
      }
      if (isDown && reason.length < 5) {
        logAud("422 CHANGE_REASON_REQUIRED 拒绝"); audit(`降级原因不足5字 ${pol.id}`, "422 阻断"); render(); return toast("422 CHANGE_REASON_REQUIRED：降级模式须填写不少于 5 个字的变更原因。");
      }
      const prevMode = pol.mode;
      pol.mode = target;
      if (target === "COST_TRACKING_ONLY") {
        pol.refLimit = refRaw ? Number(refRaw) : pol.refLimit;
        if (!pol.hasFormalAccount && pol.accountKind === "NONE") pol.accountKind = "TRACKING_ACCOUNT";
      }
      pol.modeVersion += 1;
      ext.p14ModeAuditLog.unshift({
        ts: "2026-12-27 12:30", projectId: pol.id, actor: role.name,
        path: `${prevMode} → ${target}`, ver: `v${pol.modeVersion}`, reason: reason || "按项目阶段调整", result: "切换成功（已写审计）"
      });
      audit(`项目 ${pol.id} 管理模式切换 ${prevMode} → ${target}（v${pol.modeVersion}）`, "成功");
      render(); toast(`已将 ${pol.name} 切换为 ${target}（v${pol.modeVersion}），历史账本保持不变。`);
    };
    const p14ra = document.getElementById("ext-p14-req-add");
    if (p14ra) p14ra.onclick = () => { audit("提交周期预算额度追加申请 ¥2,000", "待预算审批人审核"); toast("已提交额度追加申请，草稿已保留（未删减必测项）。"); };
    main.querySelectorAll("[data-ext-p14-unblock]").forEach((b) => {
      b.onclick = () => {
        const blk = ext.p14BlockedRuns.find((x) => x.id === b.dataset.extP14Unblock);
        if (!blk) return;
        if (role.id !== "admin" && isRevokedTaskInState(blk.taskId, state, ctx.isTaskRevoked)) {
          audit(`越权恢复已撤权任务预算阻塞 ${blk.id}（${blk.taskId} / ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`权限已撤销：无法操作任务 ${blk.taskId} 的预算恢复。`);
        }
        blk.status = "已恢复派发（追加 ¥1000 获批）";
        ext.p14Budgets[0].total += 1000;
        audit(`批准追加额度并恢复任务 ${blk.taskId} 新派发`, "已恢复");
        render(); toast("额度追加已批准，任务已恢复新派发！");
      };
    });
    main.querySelectorAll("[data-ext-p14-settle]").forEach((b) => {
      b.onclick = () => {
        if (role.id !== "admin") {
          audit(`越权执行结算单 ${b.dataset.extP14Settle}（${role.name}）`, "403 阻断");
          return toast("仅平台或成本管理员（张工）可以执行费用结算与余额释放，请切换身份后再操作。");
        }
        const s = ext.p14Settlements.find((x) => x.id === b.dataset.extP14Settle);
        if (!s || s.settled) return toast("该结算单已完成并锁定，严禁重复释放预算差额！");
        s.settled = true;
        s.lateCheck = "迟到回调已核清（+¥12.50）"; s.confirmed = 331.0; s.releaseAmt = 89.0; s.status = "已结算并释放差额";
        ext.p14Budgets[0].reserved = Math.max(0, ext.p14Budgets[0].reserved - 89);
        audit(`完成结算单 ${s.id} 并单次释放差额 ¥89.00`, "成功（已锁定不可重结）");
        render(); toast("迟到用量已核清，未用预留 ¥89.00 已单次释放回周期可用额！");
      };
    });

    // P15 bindings
    const p15ce = document.getElementById("ext-p15-check-ep");
    if (p15ce) p15ce.onclick = () => { audit("执行全部内网服务目的地白名单与连通核查", "2 放行 / 1 阻断（EGRESS_BLOCKED / 403）"); toast("核查完成：2 个内网服务连接正常，1 个未授权公网地址已被拦截。"); };
    main.querySelectorAll("[data-ext-p15-probe]").forEach((b) => {
      b.onclick = () => {
        const o = ext.p15Operations.find((x) => x.id === b.dataset.extP15Probe);
        if (!o) return;
        if (role.id !== "admin" && isRevokedTaskInState(o.taskId, state, ctx.isTaskRevoked)) {
          audit(`越权核查已撤权任务外部动作 ${o.id}（${o.taskId} / ${role.name}）`, "PERMISSION_DENIED / 403 阻断");
          return toast(`权限已撤销：无法核查任务 ${o.taskId} 的外部动作记录。`);
        }
        o.reconciled = true; o.outbox = "已确认远端已收到"; o.remoteState = "已补记回执（未重复投递）";
        audit(`核查外部 operation ${o.id} 实际状态`, "已核清");
        render(); toast(`已核清 ${o.id}：远端已收到，仅补记回执未重发。`);
      };
    });
    main.querySelectorAll("[data-ext-sbx-rel]").forEach((b) => {
      b.onclick = () => {
        const s = ext.p15Sandboxes[Number(b.dataset.extSbxRel)];
        s.isolated = false; s.status = "已核验初态并释放";
        audit(`管理员释放隔离沙箱 ${s.id}`, "已释放");
        render(); toast(`沙箱 ${s.id} 已核验初态并释放。`);
      };
    });
    main.querySelectorAll("[data-ext-alt-claim]").forEach((b) => {
      b.onclick = () => { const a = ext.p15Alerts[Number(b.dataset.extAltClaim)]; a.status = "已认领"; a.owner = role.name; render(); };
    });
    main.querySelectorAll("[data-ext-alt-resolve]").forEach((b) => {
      b.onclick = () => {
        const a = ext.p15Alerts[Number(b.dataset.extAltResolve)];
        a.status = "已验证恢复"; a.owner = a.owner === "—" ? role.name : a.owner;
        audit(`告警 ${a.id} 验证恢复关闭`, "已恢复");
        render(); toast(`告警 ${a.id} 已验证恢复。`);
      };
    });
    const p15rd = document.getElementById("ext-p15-run-drill");
    if (p15rd) p15rd.onclick = () => {
      const id = `DRL-2026-12-${ext.p15Drills.length + 1}`;
      ext.p15Drills.unshift({ id, target: "RPO ≤ 15min / RTO ≤ 60min", actualRto: "34 分钟", checks: "元数据/制品摘要/权限/未决任务/租约/预算/审计 7/7 一致", result: "演练通过", at: "刚刚" });
      audit(`执行备份恢复演练 ${id}`, "7/7 一致 · RTO 34m");
      render(); toast(`恢复演练 ${id} 通过（实测 RTO 34 分钟，7 项一致性全通过）。`);
    };
  }

  window.AI_EVAL_EXT_MODULE = {
    PAGE_ROUTES,
    SIX_STATES,
    reset() { ext = createExtState(); },
    getState() { return ext; },
    setPageState(pageRef, stateKey) {
      if (!pageRef) return;
      ext.uiStateByPage[pageRef] = stateKey || "normal";
    },
    resetAllPageStates() {
      Object.keys(ext.uiStateByPage).forEach((k) => { ext.uiStateByPage[k] = "normal"; });
    },
    reconcileDrafts,
    analyzeExperimentComparison,
    wrapPage: wrapSixState,
    renderPage,
    bindEvents,
  };
})();
