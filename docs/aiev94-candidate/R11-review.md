# R11 候选版复验记录｜待 Product Specialist 独立复核

2026-12-13，基于 R10 592a069 和 AIEV-94 整版退回意见。离线包解压后打开 dist/aiev94-candidate/full.html。使用独立存储，回退时关闭 R11 并重新打开 R10。正式基线未动。

| 条款与入口 | 操作及期望 | Chromium 实测与证据 |
| --- | --- | --- |
| §6.1.4 评测套件 | Office PDF 修订同时选择新 Office 集、主动服务 v2 | mixed/02 标出 set-pet 车载与 Office 冲突，03 发布禁用，04 返回保留两项，05 移除冲突后发布 v2 |
| §6.1.4 任务准备 | 隔离存储中向历史版本注入错误引用，验证容错 | legacy-error 复用失败、原数据集未替换、第三步禁用。legacy-back 明确继续后恢复 |
| §8.2 单任务 | 甲 A1、A2 与乙 B1 发布，复用后核对准备、摘要、展开与快照 | 04、05b、06、07 和 exact.log 显示乙甲两集三条。08–11 乙新增 B2 后，旧任务及新任务复用旧套件仍为两集 v1。reverse-05b 交换顺序仍为三条 |
| §3.2、§6.2.1 批量评测 | 正常组试评，另四组明确跳过，逐次预检、保存、单方及双方确认 | ready 冻结两项。permission、budget、mismatch 分别拦截 B，单签冻结零，双签仅 A。跳过无试评证据 |
| §6.2.1 批量资格 | 第五次修订 B 资格失败，核对未沿用、沿用及无旧版 | qualification-pre 无当前配方。recheck 明确沿用 R4 的 suite@4 后重新预检，A 有 PREFLIGHT-R5-0-RECHECK，B 未提交。qualification-single、result 双签前后冻结 0、1。none-qualification-pre 首次失败无冻结入口 |
| AIEV-2 旧入口 | cases.html#0N 和 full.html?p=proto-r14-0N | routes.log 七对入口单品牌、无 iframe、单活动导航、单页签。仅核对落点及外框 |

复跑时将证据解压为 proof，离线包解压为 unpack，两者同级。在 unpack 下执行 python3 ../proof/inspect94.py exact，参数可换为 reverse、mixed、legacy、batch、none、routes。需 Python Playwright，CHROME 可指定 Chromium 可执行文件。脚本改编自 Specialist 的 R10 复核附件。截图和日志按场景命名。tests.log 为候选分支 node --test tests/*.test.cjs 结果，207 项通过。

旧版沿用是本次待复核的候选规则，仅适用于 B 单对象失格且 A 复验通过的模拟情形。批量页仍用模拟配方与角色按钮，未验证资产中心新发多集套件进入批量页、真实身份签署、服务端资格及运行。不得据此认定已实现或已批准。
