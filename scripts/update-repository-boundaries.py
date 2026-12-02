"""Publish repository/process ownership decisions without changing interface IDs."""
from pathlib import Path
import re
from html import escape
R=Path(__file__).resolve().parents[1]
O=R/'dist/design'

def block(text,key,value,before):
    a=f'<!-- {key}:start -->';b=f'<!-- {key}:end -->';v=a+value+b
    if a in text:return re.sub(re.escape(a)+'.*?'+re.escape(b),lambda _:v,text,flags=re.S)
    assert before in text,before
    return text.replace(before,v+before,1)

def section(text,id,value):
    pattern=r'(<h[23] id="'+id+r'">.*?</h[23]>).*?(?=<h[23] )'
    assert re.search(pattern,text,re.S),id
    return re.sub(pattern,lambda m:m[1]+value,text,count=1,flags=re.S)

# Inline SVG remains readable without a diagram runtime and does not add downloads.
svg='<style>#fig-repository-architecture svg{width:100%;max-width:1040px;height:auto}#diagram-dialog svg.repo-architecture{width:1200px;min-width:1040px;max-width:none;height:auto}</style><figure id="fig-repository-architecture" aria-label="四个仓库的制品交付关系"><figcaption>图 30｜仓库与制品交付<span class="fig-tools"><button class="zoom" data-figure="fig-repository-architecture" aria-label="放大四仓库交付图">放大</button></span></figcaption><div class="figure-scroll"><svg class="repo-architecture" viewBox="0 0 1040 505" role="img" aria-labelledby="repo-architecture-title" style="display:block;margin:16px auto"><title id="repo-architecture-title">四仓库：基础运行库双包、平台应用、环境部署、设计原型</title><defs><marker id="repo-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#54758b"/></marker></defs><g fill="#eff6fa" stroke="#a5bfce"><rect x="20" y="20" width="440" height="184" rx="10"/><rect x="580" y="20" width="440" height="184" rx="10"/><rect x="20" y="310" width="440" height="170" rx="10"/><rect x="580" y="310" width="440" height="170" rx="10"/></g><g fill="#193b50" font-family="sans-serif" font-size="15"><text x="38" y="50" font-weight="bold">ai-evaluation-platform-infra · 基础运行库</text><text x="38" y="80">platform_infra/：权限、调度、运维、传输适配</text><text x="38" y="108">worker_runtime/：领取、续租、取消、回传与恢复</text><text x="38" y="136">同仓维护；分别构建和安装两个 wheel</text><text x="38" y="164">仓库独立锁文件、双包版本/hash 与兼容清单</text><text x="598" y="50" font-weight="bold">ai-evaluation-platform · 平台应用</text><text x="598" y="80">web、API/control/gateway/reference 入口</text><text x="598" y="108">backend、Worker 角色入口、插件、数据库迁移</text><text x="598" y="136">合同唯一源 → contracts/mapping 轻量包</text><text x="598" y="164">按固定库版本构建服务、Worker 与迁移镜像</text><text x="38" y="340" font-weight="bold">ai-evaluation-uiux · 设计与原型</text><text x="38" y="371">概要、详设、工作包、工程规范与原型</text><text x="38" y="401">发布带版本的设计、接口与实现位置快照</text><text x="38" y="431">GitHub Pages；无生产运行依赖</text><text x="598" y="340" font-weight="bold">ai-evaluation-infra · 环境部署</text><text x="598" y="371">Compose / PG / MQ / S3 / 网络 / 监控</text><text x="598" y="401">固定镜像、库包、合同、迁移、配置版本组合</text><text x="598" y="431">供应环境、执行迁移、部署、备份与恢复</text></g><g stroke="#54758b" fill="none" stroke-width="1.5" marker-end="url(#repo-arrow)"><path d="M460 80 H578"/><path d="M580 164 H462"/><path d="M800 204 V308"/><path d="M670 204 V248 H240 V308"/></g><g fill="#4d6474" font-size="12" font-family="sans-serif"><text x="474" y="70">两个 wheel</text><text x="470" y="184">合同 / 映射包</text><text x="814" y="260">镜像 / 迁移制品</text><text x="270" y="240">设计与合同快照</text></g></svg></div><p>箭头表示制品交接。先独立发布合同/映射包，再构建基础运行库双包，最后构建平台镜像；包依赖无环。仓库分工与进程、身份边界分别定义，Worker 仍只经 HTTPS 网关领取和回传。</p></figure>'

p=O/'overview.html';s=p.read_text().replace('orchestration','workflow').replace('29 幅图','30 幅图').replace('输入强类型配置，输出同一PlanIR','输入强类型配置，输出 PlanFragment；PlanCompiler 合成并校验 PlanIR')
s=s.replace('apps/gateway、api、control、worker_gateway、reference_api','apps/api、apps/control、apps/worker_gateway、apps/reference_api').replace('deploy/compose、migrations、docs/decisions、tests','deploy/local、migrations、docs/decisions、tests').replace('Compose、分域迁移、ADR、契约/故障测试','本地 Compose、业务迁移、ADR、契约/故障测试；环境部署在 infra 仓库').replace('；adapters 实现 ports','；infrastructure 实现 ports').replace('型别规划器','类型规划器')
s=block(s,'repo-overview','''<h3 id="repository-architecture">10.6 仓库划分与交付架构</h3><p>四个仓库分别负责平台应用、基础运行库、环境部署和设计原型。platform_infra 与 worker_runtime 在 ai-evaluation-platform-infra 同仓维护，按两个独立包交付。</p>'''+svg+'''<p>平台交付应用与迁移镜像；基础运行库交付两个 wheel；环境仓库固定兼容组合并执行部署；设计仓库发布可读快照。各仓库完整目录见<a href="#section-65">§10.1</a>，锁文件、包依赖和版本发布见<a href="engineering.html#eng-4-2">工程规范 §4.2—4.5</a>。</p><h3 id="module-boundary-review">10.7 模块、进程与部署边界复核</h3><p>类型规划器是方案管理中的纯策略，PlanIR 是跨模块数据合同，插件运行时装配在计算 Worker；它们不对应三个新服务。参考数据独立进程/身份，代码仍归平台；引擎以独立依赖和镜像隔离。生产前端与演示原型分开；统一合同源在平台，文档发布带版本快照。</p><p>完整 16 模块职责、运行位置和运维边界见<a href="engineering.html#eng-4-4">§4.4 边界复核表</a>；跨仓库数据/接口一致性见<a href="engineering.html#eng-4-5">§4.5</a>；安装、迁移和恢复分工见<a href="index.html#s60">详设 §12.3—12.4</a>。此次纠正目录和工程边界，不更改既定模块接口编号或业务状态。</p>''','<h2 id="section-69">')
p.write_text(s)

p=O/'index.html';s=p.read_text().replace('packages/backend/src/eval_platform/orchestration/', 'packages/backend/src/eval_platform/workflow/').replace('infrastructure实现SQL、HTTP、S3、消息和框架适配。','infrastructure实现控制侧SQL、HTTP、S3和消息适配；评测引擎框架适配位于plugins，由隔离Worker装配。')
s=section(s,'s54','<p>采用四个仓库：ai-evaluation-platform 保存前后端、Worker角色入口、插件、合同和迁移；ai-evaluation-platform-infra 同仓维护 platform_infra 与 worker_runtime 两个包；ai-evaluation-infra 负责环境部署；ai-evaluation-uiux 负责设计与原型。各仓库文本结构见<a href="overview.html#section-65">概要 §10.1</a>。</p><p>各库包分别构建，平台组合根装配；同仓不要求同进程或全量安装。模块四层目录、依赖方向、数据库迁移与制品兼容统一见<a href="engineering.html#eng-4-2">工程规范 §4.2—4.5</a>。</p>')

s=block(s,'repo-detail','''<h3 id="repository-boundaries">11.7 各模块工程归属与代码交互边界</h3><p>16 个技术模块的层次和数据写入责任沿用 §3 与附录 A；工程归属按<a href="engineering.html#eng-4-4">逐模块复核表</a>实施。服务端基础模块与Worker运行库位于 platform-infra；权限决策、租约/预算、动作账本、Outbox/Inbox、业务审计仍由各自责任模块维护。PG/MQ/S3安装与可用性由 infra 维护。</p><p>HTTP 路由在 apps 的入口中装配，调用所属模块应用 Port；消息经 integration 路由到业务模块处理器。规划器是 domain 内纯策略；Worker 运行时与插件不导入后端 Repository；参考数据通过独立 HTTPS 身份边界协作，不跨进程传 UnitOfWork。§3.5 逐接口清单的代码位置按这些类型区分，不再把所有提供方统一映射到后端 ports/application。</p><p>合同变更、DTO 生成、模块表结构迁移与文档快照以平台版本为依据；infra 通过 releases 固定兼容镜像、合同、迁移、中间件和配置组合。详见<a href="engineering.html#eng-4-5">§4.5 一致性规则</a>。</p>''','<h2 id="s57">')
s=block(s,'repo-deploy','''<p><strong>部署定义归属：</strong>测试/生产 Compose 统一位于 ai-evaluation-infra/compose；应用镜像由平台 CI 提供，infra 不在服务器重建业务代码。自建 PG、RabbitMQ、S3 兼容存储及监控栈由 infra 管理；下图的存储依赖可以连接获准企业服务，也可连接自建服务，自建资源应计入独立容量清单。仓库划分不改变既定进程/网络隔离，初期继续使用 Docker Compose。</p>''','<h3 id="s59">')
s=block(s,'repo-release','''<p><strong>研发/运维交接：</strong>基础运行库先交付双包版本/hash与兼容清单；平台研发据此交付应用及迁移镜像 digest、合同版本/hash、配置 Schema、端口/健康/最小授权要求和兼容范围；运维在 infra/releases 固定 frontend/API/Worker 镜像与基础运行库双包版本组合、infra commit、中间件与配置版本、恢复点。先在测试环境验证合同兼容、迁移、参考隔离和业务闭环，再将同一组制品提升到生产。</p><p>以下安装步骤由运维执行；第 3 步调用平台版本化迁移制品，禁止另写业务 DDL。平台负责迁移正确性、RLS/业务约束及功能验收，运维负责宿主、持久卷、备份可恢复与环境授权供应。开发本地模板不作为生产部署依据。</p>''','<h3 id="s61">')
# Put recovery ownership after the recovery heading to avoid attaching it to a different chapter.
needle='<h3 id="s61">12.4 备份、恢复与回滚</h3>'
s=block(s,'repo-recovery','''<p>运维负责备份调度、介质、PG/S3 恢复及镜像切换；平台负责恢复代次、旧租约撤销、UNKNOWN 动作核查、业务不变量与 Outbox 重放工具。业务核查工具在 platform，通用运行恢复机制在 platform-infra，infra 运行手册引用其固定版本；恢复完成由双方验证，基础设施“健康”不能代替业务恢复。</p>''','<h3 id="s62">') if '<h3 id="s62">' in s else s
p.write_text(s)

p=O/'review.html';s=p.read_text()
s=block(s,'repo-review','''<section id="repository-boundary-review"><h2>工程边界复核 · 2026-12-01</h2><p>复核范围：原 16 个技术模块、入口/Worker/插件、接口清单代码位置及部署交接。已纠正：单仓库总述与三仓库方案冲突；生产 Compose 与本地模板混放；workflow/orchestration 路径不一致；所有接口统一指向后端 Port 导致插件、纯规划器、事件和 HTTP 入口位置失真。已补齐：业务基础能力与环境运维分工、参考服务进程隔离与源码归属、合同/迁移唯一源、恢复责任。</p><p>该次三仓库决定已由 2026-12-02 的四仓库划分更新，见当前工程规范 §4。尚待落地的环境问题仍归 ENG-Q01—Q07，接口语义未决项仍归 IF-Q01—Q08；本次不将它们标记关闭。仓库创建、CI 实现、镜像和联调由 WP-02/04/05/44 交付；部署运维具体负责人及仓库权限在 WP-01 明确，不影响现有设计职责。</p><p>详见<a href="engineering.html#eng-4-4">16 模块复核与修订规则</a>。本次为设计一致性检查，不代表业务代码、安全隔离或恢复目标已通过实测。</p></section>''','</main>');p.write_text(s)
print('Updated repository and module boundaries in overview/detail/review.')
