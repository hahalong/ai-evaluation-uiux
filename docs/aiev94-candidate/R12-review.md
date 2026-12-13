# R12 批量代表资格复验｜待 Product Specialist 独立复核

AIEV-94 · 2026-12-13。依据 R11 00180c1 退回意见，主 PRD §3.2、§8.2 与 P02 批量评测同步。入口为 dist/aiev94-candidate/full.html → 评测任务 → 批量评测（候选）。

| 验收 | 离线结果 | 截图与日志 |
| --- | --- | --- |
| 正常 B 代表 | 两个任务引用同一有效编号，双签冻结 2 | validB |
| 已知撤权、页面错配、预算不足、资格失败 | 选择 B 点人工试评，说明原因，无新证据，无预检或冻结入口。改选 A 试评后只有 A 引用证据。资格失败需显式沿用 R4 的 suite@4 并复验 | permission、mismatch、budget、qualification 的 -denied 和 -afterA，old-rechecked |
| 正常 B 双签后模拟撤权并重新预检 | 当前证据与两方确认清除，历史审计保留失效编号。改选 A 试评，R6-T1 改为 R6-T2。重新预检后，零签、单签不能冻结，双签仅冻结 A | retry-signed、revoked、single、after |
| 同样撤权后选择跳过 | 未勾选知悉时拒绝。明示跳过后无证据，重新预检、重新双签，仅冻结 A | skip-signed、revoked、single、after |
| 其他回归 | 七对旧入口、跨对象禁发、旧套件容错、两集换序与换版、批量试评与跳过、无旧配方 | routes、mixed、legacy、exact、reverse、batch、none 各自日志 |

以上代表场景见 representative.log。证据解压得到 proof12，离线包解压至同级 unpack12。在 unpack12 运行 python3 ../proof12/inspect94.py representative，其他场景以表末日志名替换 representative。使用 Python Playwright，CHROME 可指定浏览器。脚本沿用并扩展 Specialist 的复跑步骤。tests.log 来自候选分支 node --test tests/*.test.cjs，215 项通过，含 8 项新增测试。

预算不足同时模拟试评与运行预算不足。仅离线合成数据及模拟身份，未验证真实权限、服务签署或批量页直接使用资产中心新发布的多集套件。R12 存储隔离，关闭并重开 R11 可回退。正式基线不变。
