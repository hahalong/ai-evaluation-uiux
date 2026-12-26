// V1.4-R1 §4.4, §6 and module specifications. Collaborators describe the
// normal evidence / hand-off path, not access rights or joint ownership.
(function () {
  "use strict";
  const modules = {
    P01: "评测资产", P02: "对象接入与任务管理", P03: "模型评测", P04: "Agent 评测",
    P05: "工作流 Agent 评测", P06: "自动评分", P07: "专家评审", P08: "报告与结果追溯",
    P09: "实验对比", P10: "问题诊断", P11: "持续评测与反馈", P12: "AI 辅助协作",
    P13: "权限与业务隔离", P14: "预算与资源", P15: "运行保障与审计",
  };
  // Each array follows the FR numbering in annex 3, starting at 01.
  const titles = {
    P01: ["资产目录与检索", "资产导入与映射", "候选验证与试评", "双人确认与发布", "版本管理", "套件装配与兼容性", "数据治理标签", "任务类型注册"],
    P02: ["对象登记", "接入验证", "需求受理", "方案与任务", "预检", "确认并冻结", "调度与执行保障", "样本与记录规则"],
    P03: ["版本与来源关系", "模型效果评测", "微调评测", "量化评测", "目标设备部署评测", "指标口径", "结论边界"],
    P04: ["场景用例模型", "车载 Agent 分层判定", "多轮与模拟用户", "多 Agent 整体与成员过程", "OfficeAgent 文件处理与生成", "AI Factory 两层评测", "环境复位与恢复"],
    P05: ["对象类型判定与登记", "可观测范围声明", "知识与权限准备", "RAG 评测", "摘要评测", "结构化抽取评测", "结果归因"],
    P06: ["评分组合", "确定性规则与检查包", "模型裁判与资格校准", "评分作业", "漂移监测与重校准", "需复核项分流"],
    P07: ["任务分派", "独立评审界面", "分歧仲裁", "抽检复核", "补充与更正", "结果与参考锁定"],
    P08: ["三层结论汇总", "有效覆盖率", "结果快照", "报告与导出", "判定依据追溯", "业务验收记录", "API 与 CI 结论"],
    P09: ["声明变量与固定条件", "可比性判定", "配对差异与切片", "基线管理"],
    P10: ["问题分类", "追溯定位", "外部缺陷关联", "修复验证与回归候选"],
    P11: ["反馈导入与复核", "订阅与变更触发", "固定套件回归", "质量趋势"],
    P12: ["资产推荐", "候选生成与采纳", "协作与待办", "讨论与引导"],
    P13: ["统一登录对接", "角色权限包", "适用规则与绑定", "服务端鉴权", "车载与企业隔离及共享", "变更、停用与撤权"],
    P14: ["价格与用量记录", "预算预检与预留", "到顶策略与告警", "结算与释放"],
    P15: ["审计日志", "内网出口与外发拦截", "受控执行环境", "监控与告警", "备份与恢复演练", "异常对账"],
  };
  const partners = {
    P01: "P02", P02: "P01", P03: "P02 P06", P04: "P02 P06",
    P05: "P02 P06", P06: "P01 P02", P07: "P02 P08", P08: "P02 P06 P07",
    P09: "P08", P10: "P08", P11: "P02 P08", P12: "P01 P02",
    P13: "P02 P15", P14: "P02", P15: "P02",
  };
  const byPage = {
    "P01-UI-06": "P01", "P01-UI-07": "P01", "P03-UI-05": "P02 P15",
    "P04-UI-07": "P02 P15", "P05-UI-02": "P01 P02 P13", "P05-UI-03": "P01 P02 P06",
    "P05-UI-04": "P01 P06 P07", "P05-UI-05": "P01 P06", "P05-UI-06": "P08 P10",
    "P06-UI-07": "P07", "P08-UI-07": "P13 P15", "P10-UI-06": "P01 P11",
    "P11-UI-01": "P01 P10", "P12-UI-06": "P13", "P13-UI-01": "P15",
  };
  function describe(req, collaboration, ref) {
    // Expand the roadmap's FR-P05-01/02 shorthand without confusing UI and FR numbers.
    const [first, ...more] = req.split("/");
    const owner = first.slice(3, 6);
    const ids = [first, ...more.map(n => "FR-" + owner + "-" + n)];
    const peers = (collaboration ?? partners[owner]).split(" ").filter(Boolean);
    return { owner, peers, ids, ref };
  }
  const pages = new Map(window.AI_EVAL_ALL_89.map(p => [p.ref, describe(p.reqRef, byPage[p.ref], p.ref)]));
  const steps = [
    null,
    describe("FR-P02-03/01", "P13"),
    describe("FR-P02-04", "P01 P06 P07"),
    describe("FR-P02-05", "P06 P13 P14"),
    describe("FR-P02-06", "P01 P13"),
    describe("FR-P02-07/08", "P06 P07 P15"),
    describe("FR-P08-01/03/04/06", "P02 P06 P07"),
  ];
  const assets = {
    objects: describe("FR-P02-01/02", "P13 P15"),
    datasets: describe("FR-P01-01/02/07", "P02 P05"),
    references: describe("FR-P01-05/07", "P06 P07 P13"),
    ref_dicts: describe("FR-P01-01/05/07", "P02 P06"),
    casesets: describe("FR-P01-01/05", "P02 P04 P12"),
    templates: pages.get("P04-UI-01"), metrics: describe("FR-P06-01/02", "P01"),
    scorers: pages.get("P06-UI-01"), calibration: pages.get("P06-UI-03"),
    judge: describe("FR-P06-03", "P01 P14"), checkpack: pages.get("P06-UI-02"),
    scorejobs: pages.get("P06-UI-04"), drift: pages.get("P06-UI-06"),
    suite_list: describe("FR-P01-06", "P02 P06"), executors: describe("FR-P02-02", "P15"),
    envs: describe("FR-P15-03", "P02 P04"),
  };
  const tabs = {
    ovTab: { summary: pages.get("P12-UI-01"), collab: pages.get("P12-UI-02") },
    evalTab: {
      tasks: describe("FR-P02-03/04", "P01 P13"), runs: describe("FR-P02-07/08", "P15"),
      human_eval: pages.get("P07-UI-01"),
    },
    runsSub: {
      ledger: describe("FR-P02-08", "P06 P08"), global: describe("FR-P02-07", "P15"),
      scorejobs: pages.get("P06-UI-04"), cleanup: pages.get("P04-UI-07"),
    },
    humanSub: { batches: pages.get("P07-UI-01"), assign: pages.get("P07-UI-02"), spotcheck: pages.get("P07-UI-05") },
    assetCat: { objects: assets.objects, cases: assets.casesets, data: assets.datasets, scoring: assets.metrics, suites: assets.suite_list },
    assetSub: assets,
    specGroup: { p03: pages.get("P03-UI-01"), p04: pages.get("P04-UI-02"), p05: pages.get("P05-UI-01") },
    qualityTab: {
      compare: pages.get("P09-UI-01"),
      specialists: describe("FR-P03-01", "P04 P05"),
      diagnosis: pages.get("P10-UI-01"),
      continuous: pages.get("P11-UI-02"),
    },
    adminTab: { permissions: pages.get("P13-UI-04"), usage: pages.get("P14-UI-03"), ops: pages.get("P15-UI-06") },
  };
  window.ModuleMap = { modules, titles, describe, pages, steps, tabs };
})();
