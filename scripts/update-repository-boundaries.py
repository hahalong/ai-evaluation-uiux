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
svg='''<figure aria-label="三个仓库的交付关系"><svg viewBox="0 0 900 352" role="img" aria-labelledby="repo-architecture-title" style="width:100%;max-width:900px;height:auto;display:block;margin:16px auto"><title id="repo-architecture-title">三仓库与平台运行边界</title><defs><marker id="repo-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#54758b"/></marker></defs><g fill="#eff6fa" stroke="#a5bfce"><rect x="10" y="10" width="430" height="154" rx="10"/><rect x="460" y="10" width="430" height="154" rx="10"/><rect x="10" y="219" width="430" height="120" rx="10"/><rect x="460" y="219" width="430" height="120" rx="10"/></g><g fill="#193b50" font-family="sans-serif" font-size="15"><text x="28" y="38" font-weight="bold">ai-evaluation-platform · 平台研发</text><text x="28" y="66">web：独立前端构建 / HTTP、SSE</text><text x="28" y="92">api、control、worker_gateway、reference_api</text><text x="28" y="118">独立 Worker / 插件镜像 / 业务迁移</text><text x="28" y="144">contracts：HTTP、事件、PlanIR、工作与插件协议</text><text x="478" y="38" font-weight="bold">ai-evaluation-infra · 环境运维</text><text x="478" y="66">Compose 引用已验证镜像与合同版本</text><text x="478" y="92">自建 PostgreSQL / RabbitMQ / S3 兼容存储</text><text x="478" y="118">网关、监控、网络、卷、secret 引用</text><text x="478" y="144">发布组合、迁移执行、备份与恢复</text><text x="28" y="247" font-weight="bold">ai-evaluation-uiux · 设计与原型</text><text x="28" y="275">概要 / 详设 / 规范 / 任务 / UI 原型</text><text x="28" y="303">发布可读合同快照，保留编号和版本</text><text x="28" y="327">独立 GitHub Pages，无生产运行依赖</text><text x="478" y="247" font-weight="bold">运行环境 · Docker Compose</text><text x="478" y="275">前端、控制服务、参考服务、计算池分进程</text><text x="478" y="303">Worker 只经 HTTPS 网关领取 / 回传</text><text x="478" y="327">业务守卫在平台；资源与恢复执行由运维承担</text></g><g stroke="#54758b" fill="none" stroke-width="1.5" marker-end="url(#repo-arrow)"><path d="M440 80 H458"/><path d="M675 165 V217"/><path d="M220 165 V217"/></g><g fill="#4d6474" font-size="13" font-family="sans-serif"><text x="694" y="194">按固定版本部署</text><text x="18" y="194">合同快照与设计追踪</text></g></svg><figcaption>平台 → infra：镜像、迁移制品、配置 Schema 与健康/权限合同；平台 → 文档：带版本的接口快照。箭头表示交付关系，不代表新增业务接口。仓库数量不等于进程数量。</figcaption></figure>'''

p=O/'overview.html';s=p.read_text().replace('orchestration','workflow').replace('输入强类型配置，输出同一PlanIR','输入强类型配置，输出 PlanFragment；PlanCompiler 合成并校验 PlanIR')
s=s.replace('apps/gateway、api、control、worker_gateway、reference_api','apps/api、apps/control、apps/worker_gateway、apps/reference_api').replace('deploy/compose、migrations、docs/decisions、tests','deploy/local、migrations、docs/decisions、tests').replace('Compose、分域迁移、ADR、契约/故障测试','本地 Compose、业务迁移、ADR、契约/故障测试；环境部署在 infra 仓库').replace('；adapters 实现 ports','；infrastructure 实现 ports').replace('型别规划器','类型规划器')
s=block(s,'repo-overview','''<h3 id="repository-architecture">10.6 仓库划分与交付架构</h3><p>2026-12-01 修订：采用 ai-evaluation-platform、ai-evaluation-infra、ai-evaluation-uiux 三仓库。平台中前后端独立工程与构建；环境运维单独管理部署；文档/原型单独发布。业务功能与主 PRD 的技术分层、16 个模块及其写入责任不变。</p>'''+svg+'''<p>图中代码为目标工程结构；历史 scaffold 的 plugins/scorers/ragas 统一迁至平台 plugins/engines/ragas，评分身份与隔离要求不变。代码路径与各仓库完整目录见<a href="engineering.html#eng-4-1">开发规范 §4.1—4.3</a>。主机、中间件、环境编排和监控平台归 infra；模块内 infrastructure 是访问适配代码，仍归 platform。任务调度、预算、权限、审计、Outbox/Inbox 均包含业务规则，保留在平台。</p><h3 id="module-boundary-review">10.7 模块、进程与部署边界复核</h3><p>类型规划器是方案管理中的纯策略，PlanIR 是跨模块数据合同，插件运行时装配在计算 Worker；它们不对应三个新服务。参考数据独立进程/身份，代码仍归平台；引擎以独立依赖和镜像隔离。生产前端与演示原型分开；统一合同源在平台，文档发布带版本快照。</p><p>完整 16 模块职责、运行位置和运维边界见<a href="engineering.html#eng-4-4">§4.4 边界复核表</a>；跨仓库数据/接口一致性见<a href="engineering.html#eng-4-5">§4.5</a>；安装、迁移和恢复分工见<a href="index.html#s60">详设 §12.3—12.4</a>。此次纠正目录和工程边界，不更改既定模块接口编号或业务状态。</p>''','<h2 id="section-69">')
p.write_text(s)

p=O/'index.html';s=p.read_text().replace('packages/backend/src/eval_platform/orchestration/', 'packages/backend/src/eval_platform/workflow/')
s=section(s,'s54','''<p>采用三个仓库：ai-evaluation-platform 保存生产前端、后端、Worker、插件、机器合同、业务迁移及构建；ai-evaluation-infra 保存自建中间件与环境部署/运维；现有 ai-evaluation-uiux 保存设计、原型和 Pages。前后端在平台仓库中独立依赖、构建和镜像，经 HTTP/SSE 交互。仓库划分见<a href="overview.html#repository-architecture">概要 §10.6 架构图</a>。</p><p>平台 apps/api、apps/control、apps/worker_gateway、apps/reference_api、apps/workers 是组合根；packages/backend/src/eval_platform 下保留原 16 模块。模块 domain 放纯规则，application 放用例/事务，ports 放公开协议，infrastructure 放数据库和外部访问实现。统一使用 workflow，不再与 orchestration 混用。</p><p>contracts/ 是机器合同唯一源；packages/contracts 与 web/src/generated 是生成产物；packages/mapping 和 packages/worker_runtime 为不含后端 Repository 的纯映射及运行库；plugins 存具体实现与独立锁文件。migrations/ 留在平台，deploy/local/ 仅本地开发；测试/生产 Compose 在 infra/compose。完整目录及导入边界见<a href="engineering.html#eng-4-2">开发规范 §4.2—4.5</a>。上述为待实施工程结构，当前站点不是可运行业务平台。</p>''')
s=block(s,'repo-detail','''<h3 id="repository-boundaries">11.7 各模块工程归属与代码交互边界</h3><p>16 个技术模块的层次和数据写入责任沿用 §3 与附录 A；工程归属按<a href="engineering.html#eng-4-4">逐模块复核表</a>实施。技术基础层中的业务能力不因名称含“基础”而迁出平台：权限决策、租约/预算、动作账本、Outbox/Inbox、业务审计仍由相应模块维护；PG/MQ/S3 安装与可用性由 infra 维护。</p><p>HTTP 路由在 apps 的入口中装配，调用所属模块应用 Port；消息经 integration 路由到业务模块处理器。规划器是 domain 内纯策略；Worker 运行时与插件不导入后端 Repository；参考数据通过独立 HTTPS 身份边界协作，不跨进程传 UnitOfWork。§3.5 逐接口清单的代码位置按这些类型区分，不再把所有提供方统一映射到后端 ports/application。</p><p>合同变更、DTO 生成、模块表结构迁移与文档快照以平台版本为依据；infra 通过 releases 固定兼容镜像、合同、迁移、中间件和配置组合。详见<a href="engineering.html#eng-4-5">§4.5 一致性规则</a>。</p>''','<h2 id="s57">')
s=block(s,'repo-deploy','''<p><strong>部署定义归属：</strong>测试/生产 Compose 统一位于 ai-evaluation-infra/compose；应用镜像由平台 CI 提供，infra 不在服务器重建业务代码。自建 PG、RabbitMQ、S3 兼容存储及监控栈由 infra 管理；下图的存储依赖可以连接获准企业服务，也可连接自建服务，自建资源应计入独立容量清单。仓库划分不改变既定进程/网络隔离，初期继续使用 Docker Compose。</p>''','<h3 id="s59">')
s=block(s,'repo-release','''<p><strong>研发/运维交接：</strong>平台研发先交付应用及迁移镜像 digest、合同版本/hash、配置 Schema、端口/健康/最小授权要求和兼容范围；运维在 infra/releases 固定 frontend/API/Worker 版本组合、infra commit、中间件与配置版本、恢复点。先在测试环境验证合同兼容、迁移、参考隔离和业务闭环，再将同一组制品提升到生产。</p><p>以下安装步骤由运维执行；第 3 步调用平台版本化迁移制品，禁止另写业务 DDL。平台负责迁移正确性、RLS/业务约束及功能验收，运维负责宿主、持久卷、备份可恢复与环境授权供应。开发本地模板不作为生产部署依据。</p>''','<h3 id="s61">')
# Put recovery ownership after the recovery heading to avoid attaching it to a different chapter.
needle='<h3 id="s61">12.4 备份、恢复与回滚</h3>'
s=block(s,'repo-recovery','''<p>运维负责备份调度、介质、PG/S3 恢复及镜像切换；平台负责恢复代次、旧租约撤销、UNKNOWN 动作核查、业务不变量与 Outbox 重放工具。恢复工具源码留在 platform，infra 运行手册引用其固定版本；恢复完成由双方验证，基础设施“健康”不能代替业务恢复。</p>''','<h3 id="s62">') if '<h3 id="s62">' in s else s
p.write_text(s)

p=O/'review.html';s=p.read_text()
s=block(s,'repo-review','''<section id="repository-boundary-review"><h2>工程边界复核 · 2026-12-01</h2><p>复核范围：原 16 个技术模块、入口/Worker/插件、接口清单代码位置及部署交接。已纠正：单仓库总述与三仓库方案冲突；生产 Compose 与本地模板混放；workflow/orchestration 路径不一致；所有接口统一指向后端 Port 导致插件、纯规划器、事件和 HTTP 入口位置失真。已补齐：业务基础能力与环境运维分工、参考服务进程隔离与源码归属、合同/迁移唯一源、恢复责任。</p><p>三仓库与边界决定已明确，无需重新确认。尚待落地的环境问题仍归 ENG-Q01—Q07，接口语义未决项仍归 IF-Q01—Q08；本次不将它们标记关闭。仓库创建、CI 实现、镜像和联调由 WP-02/04/05/44 交付；部署运维具体负责人及仓库权限在 WP-01 明确，不影响现有设计职责。</p><p>详见<a href="engineering.html#eng-4-4">16 模块复核与修订规则</a>。本次为设计一致性检查，不代表业务代码、安全隔离或恢复目标已通过实测。</p></section>''','</main>');p.write_text(s)
print('Updated repository and module boundaries in overview/detail/review.')
