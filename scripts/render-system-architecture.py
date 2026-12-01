"""Render frontend/backend, request routing, Worker and repository structures.

The existing 24-component logical architecture remains the capability index.
This supplement explains actual process boundaries and implementation ownership.
"""
import html
import json
from pathlib import Path
from bs4 import BeautifulSoup

R=Path(__file__).resolve().parents[1]; D=R/'docs/development-baseline'; SITE=R/'dist/design'
E=html.escape
read=lambda p: json.loads(p.read_text())
front=read(D/'frontend-architecture.json'); worker=read(D/'worker-architecture.json')
modules=read(D/'code-framework/modules.json'); mapping=read(D/'architecture-mapping.json')

def nodes(s): return list(BeautifulSoup(s,'html.parser').contents)
def after(n,s):
    for c in reversed(nodes(s)):n.insert_after(c)
def body(soup,id,value):
    h=soup.find(id=id); assert h is not None,id
    for n in list(h.next_siblings):
        if getattr(n,'name',None) in ('h1','h2','h3','footer','script'):break
        n.extract()
    after(h,value)
def supplement(soup,anchor,id,value):
    old=soup.find(id=id)
    if old:old.decompose()
    after(soup.find(id=anchor),'<section id="'+id+'">'+value+'</section>')
def table(heads,rows):
    return '<div class="table-wrap"><table><thead><tr>'+''.join('<th scope="col">'+E(x)+'</th>' for x in heads)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+x+'</td>' for x in row)+'</tr>' for row in rows)+'</tbody></table></div>'
def figure(id,title,svg):
    return '<figure id="'+id+'"><figcaption>'+E(title)+'<span class="fig-tools"><button class="zoom" data-figure="'+id+'" aria-label="放大'+E(title)+'">放大</button></span></figcaption><div class="figure-scroll">'+svg+'</div></figure>'
def join(xs):return E('、'.join(xs))
def api_links(xs):return ' · '.join('<a href="index.html#http-'+x+'">'+x+'</a>' for x in dict.fromkeys(xs))
def wp_links(xs):return '、'.join('<a href="tasks.html#'+x+'">'+x+'</a>' for x in xs)

class SVG:
    def __init__(self,w,h,title):
        self.w=w;self.h=h;self.parts=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="{E(title)}"><title>{E(title)}</title><defs><marker id="arrow-{w}-{h}" markerWidth="9" markerHeight="9" refX="8" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="#527387"/></marker></defs><rect width="{w}" height="{h}" fill="#fff"/><g font-family="PingFang SC,Microsoft YaHei,Arial,sans-serif">']
    def text(self,x,y,s,size=16,color='#19384e',bold=False):
        self.parts.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" font-weight="{600 if bold else 400}">{E(s)}</text>')
    def rect(self,x,y,w,h,fill='#f4f8fb',stroke='#bdd0dc'):
        self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="9" fill="{fill}" stroke="{stroke}"/>')
    def box(self,x,y,w,h,title,lines=(),fill='#f4f8fb'):
        self.rect(x,y,w,h,fill);self.text(x+14,y+27,title,17,bold=True)
        for i,line in enumerate(lines):self.text(x+14,y+53+i*22,line,14,'#405f74')
    def arrow(self,x1,y1,x2,y2,label='',dashed=False):
        self.parts.append(f'<path d="M{x1},{y1} L{x2},{y2}" stroke="#527387" stroke-width="2" fill="none" marker-end="url(#arrow-{self.w}-{self.h})"'+(' stroke-dasharray="6 4"' if dashed else '')+'/>')
        if label:self.text((x1+x2)/2+9,(y1+y2)/2-8,label,13)
    def path(self,d,dashed=False):
        self.parts.append(f'<path d="{d}" fill="none" stroke="#527387" stroke-width="2"'+(' stroke-dasharray="6 4"' if dashed else '')+'/>')
    def finish(self):return ''.join(self.parts)+'</g></svg>'

def full_stack():
    s=SVG(1320,1190,'前后端一体架构：页面、控制端、Worker、外部对象及数据责任')
    s.text(28,35,'AI 评测平台：从用户页面到事实回传',24,bold=True)
    s.box(30,65,1260,80,'用户与业务角色', ['业务负责人 · 评测负责人 · 资产维护者 · 自动/人工评测与质量审核者 · 管理与运维'])
    s.arrow(650,145,650,175,'HTTPS')
    s.box(30,175,1260,137,'前端 web / React + TypeScript',[
        '19 个入口：工作台｜资产｜对象与任务｜结果分析｜平台管理（含独立示例入口）',
        '12 个公共组件：目录、版本化草稿、材料/状态/待办、权限动作、异步进度、证据、结果、可访问交互',
        '页面持 UI 状态和草稿；服务端查询恢复业务状态。SSE 只使查询失效后重读，不作为业务事实。'],'#eaf5ef')
    s.arrow(350,312,350,360,'命令 / 查询 HTTPS')
    s.arrow(1020,360,1020,312,'SSE 状态通知 op067',True)
    s.box(30,360,1260,90,'api / 身份与用户入口',[
        'SSO / 项目范围 / 用途权限 / 幂等与CAS → 领域应用服务；前端不持 Worker 凭据，不直连数据库或消息队列'])
    s.arrow(650,450,650,480)
    s.rect(30,480,1260,210,'#eef3fb');s.text(46,508,'控制端：16 个后端技术模块（模块化单体，领域独占写入）',18,bold=True)
    groups=[('入口、授权与配置',['API接口 · 权限管理 · 资产管理 · 方案管理']),
            ('准备与执行控制',['数据处理 · 流程编排 · 任务调度 · 执行器']),
            ('证据与判定',['证据管理 · 参考数据管理 · 自动评分 · 人工评测']),
            ('结果与支撑',['结果与报告 · 消息与集成 · AI助手 · 运维监控'])]
    for i,(title,ls) in enumerate(groups):s.box(48+i*310,525,298,145,title,[ls[0].split(' · ')[0]+' · '+ls[0].split(' · ')[1],ls[0].split(' · ')[2]+' · '+ls[0].split(' · ')[3],'domain / application','ports / infrastructure'],'#fff')
    s.arrow(345,690,345,725,'领域事务 / Outbox')
    s.arrow(970,690,970,725,'作业与资源调度')
    s.box(30,725,600,128,'唯一数据责任与控制消息',[
        'PostgreSQL：各领域 Repository 写所属表；对象存储：文件和证据',
        'RabbitMQ：Outbox → 已登记 Inbox 消费者（apps/control）',
        '7 条 work.completed 队列只通知控制端完成事实，不向 Worker 派单'])
    s.box(660,725,630,128,'worker-gateway / reference-api',[
        '网关：op049领取、op050续租/控制指令、材料与op088完成',
        '参考：仅合格评分/复核用途可读；执行Worker不可读',
        '按身份、kind、阶段、能力、资格、资源和网络联合匹配'])
    s.arrow(970,890,970,853,'Worker 主动出站 HTTPS')
    s.box(30,890,1260,125,'执行面：5 个基础 Worker 角色 + 5 个可选引擎角色',[
        'asset-worker｜exec-worker｜browser-worker｜score-worker｜report-worker',
        '可选：OpenCompass 执行/评分｜AgentCompass 执行/评分｜Ragas 评分；均复用同一工作协议',
        'worker_runtime → executor / adapter / simulator / tool / scorer / engine；无主库或 MQ 访问，无入站监听'],'#fff5e8')
    s.arrow(650,1015,650,1055,'冻结输入 / 获准动作；实际记录和清理证据返回')
    s.box(30,1055,1260,96,'平台外部边界',[
        '被测模型 / Agent / 非Agent应用 · API / Web / SDK / 程序包 · 独立沙箱 / GPU池 / 设备台架',
        '对象内部业务与多Agent编排由对象负责；平台负责调用、采集、评价与追溯'])
    return s.finish()

def routing():
    s=SVG(1320,1470,'请求执行路由图：同步查询、业务节点、工作领取与完成回流')
    s.text(28,35,'请求执行路由图',24,bold=True)
    s.box(30,60,1260,82,'用户页面 / 获准集成请求',['统一用户API：鉴权、项目/用途、幂等键、版本检查；按业务命令选择领域owner'])
    s.arrow(335,142,335,185,'查询 / 短事务');s.arrow(980,142,980,185,'长时动作 / 正式流程')
    s.box(30,185,590,115,'同步路径',['查询 → 已授权投影；CRUD → 领域事务提交',
        '返回数据、版本、allowed_actions；不创建无关任务或运行',
        '刷新深链按精确ID重读，分页20/100'])
    s.box(660,185,630,115,'控制路径',['领域owner受理并保存操作/固定规格；202回执可查询',
        '正式流程按材料屏障推进；试评/验证/校准独立上下文',
        '配置、运行、清理、质量、报告、验收分别记录'])
    s.arrow(980,300,980,340)
    s.box(30,340,1260,135,'材料来源 × 逐指标评分策略 → 选择业务节点',[
        'AUTO：获准对象采集 → EXECUTE；MANUAL：人工采集与租约 → 人工作业；EXISTING_RECORDS：先核验已登记材料，需要导入时走IMPORT',
        '自动评分 → SCORE；人工评分 → P07人评；混合 → 各自材料齐备后汇合。纯人工评价不强制经过P06或创建run/attempt。',
        '资产验证 VALIDATION / 试评 PILOT / 裁判校准 CALIBRATION / 固定快照报告 REPORT：各自独立固定规格',
        '许可、冻结规格或材料不足：返回缺口与责任人；不会把缺口伪装成成功或零分'])
    s.arrow(650,475,650,515)
    s.box(30,515,1260,108,'dispatch：工作领取的匹配条件',[
        'work.kind + purpose + PILOT阶段 + 已批准worker身份/能力/镜像 + 插件组合资格 + 资源/网络/slots',
        'Worker主动 op049 → 原子占用 work_attempt 与 resource_epoch → 返回专属Bundle及短期授权',
        '不按“模型/Agent”一个标签直接路由；人工待办由用户处理，不进入技术Worker池'])
    s.arrow(650,623,650,665)
    for x,w,title,lines in [(30,240,'IMPORT',['asset-worker','ImportBundle']),
        (290,310,'EXECUTE / VALIDATION',['exec / browser Worker','Execution / Validation Bundle']),
        (620,330,'PILOT / SCORE / CALIBRATION',['PILOT执行：exec/browser','PILOT评分：score；按阶段分包']),
        (970,320,'REPORT',['report-worker','ReportBundle'])]:s.box(x,665,w,110,title,lines,'#fff5e8')
    s.text(40,803,'可选引擎只替换已获资格的执行/评分实现；7个kind不因引擎或GPU/设备池新增。',16)
    s.arrow(650,818,650,850)
    s.box(30,850,1260,130,'执行与回传协议',[
        'op050续租 / 接收取消、核查、清理指令 → 受控插件六动作 / 独立评分 / 导入 / 渲染',
        '正式EXECUTE先op106保存真实attempt；VALIDATION/PILOT保独立上下文事实；上传成功不等于证据登记',
        'op088完成 → 当前grant/epoch/固定规格验证 → 对应owner完成Port → 业务事实与工作完成同事务',
        'VALIDATION和PILOT用类型化result_payload；报告op060提交upload_id由服务端登记file_id'])
    s.arrow(650,980,650,1020)
    s.box(30,1020,1260,112,'完成事件：Outbox → RabbitMQ → apps/control 领域消费者',[
        'work.completed.{import,validation,pilot,calibration,score,report,execute} → 7条独立语义队列 / Inbox',
        '只处理已提交事实、刷新投影、重查材料屏障；不得再次执行对象或重复创建评分/结果',
        '重复按event_id去重；乱序按版本重读；失败退避后进入对应DLQ，修复后沿原event_id重放'])
    s.arrow(650,1132,650,1170)
    s.box(30,1170,1260,105,'业务汇合 → 快照 / 人评 / 报告 → 用户可见结果',[
        '流程owner重查P06/P07及证据屏障；结果owner按固定选择发布快照，报告单独生成，业务验收单独留痕',
        'SSE op067通知页面失效 → 页面重新GET当前有权投影，保留用户未提交草稿'])
    s.box(30,1320,1260,112,'失败与取消的共同出口',[
        '受理未知先查原操作；外部副作用未知先核查，禁止盲目重发；技术重试不增加独立样本',
        '租约过期/撤权立即停止新动作；只保留获准核查和清理。清理未知或失败 → 资源隔离，不能标可用',
        '取消ACK不等于业务停止，进程重启不等于成功；最终页面保留事实、缺口、责任人及恢复入口'],'#fff1ed')
    return s.finish()

def repo_tree(name, groups, planned):
    # Chinese and Latin directory names have different widths; wrap before sizing boxes.
    wrapped=[]
    for folder,role,lines in groups:
        out=[]
        for line in lines:
            part='';units=0
            for ch in line:
                n=2 if ord(ch)>255 else 1
                if units+n>76:out.append(part);part='  ';units=2
                part+=ch;units+=n
            if part:out.append(part)
        wrapped.append((folder,role,out))
    groups=wrapped
    heights=[max(92,60+len(lines)*23) for _,_,lines in groups]
    h=150+sum(heights)+18*(len(groups)-1)
    s=SVG(1320,h,name+'代码结构图')
    s.text(30,36,name,24,bold=True);s.text(30,65,planned,15,'#466378')
    s.box(30,100,260,85,name,['仓库根目录'],'#eaf5ef')
    y=100
    s.path(f'M290,143 L322,143 L322,{y+sum(heights[:-1])+18*(len(groups)-1)+heights[-1]/2}')
    for (folder,role,lines),height in zip(groups,heights):
        cy=y+height/2;s.path(f'M322,{cy} L355,{cy}')
        s.box(355,y,300,height,folder,[role])
        s.path(f'M655,{cy} L695,{cy}')
        s.rect(695,y,595,height,'#fff');s.text(710,y+28,'子目录 / 实现职责',14,'#466378',True)
        for i,line in enumerate(lines):s.text(710,y+54+i*23,line,14)
        y+=height+18
    return s.finish()

platform_groups=[
    ('web/','生产前端',[
        'src/app → 路由、项目/身份上下文、导航和错误边界',
        'src/features → 19入口（工作台、资产、对象任务、结果、管理）',
        'src/shared → api / forms / directory / evidence / states / a11y',
        'src/generated → 同源DTO；package.json / pnpm-lock.yaml / Dockerfile']),
    ('apps/','进程装配；不存领域规则',[
        'api / control / worker_gateway / reference_api',
        'workers/importing / execution / browser / scoring / reporting',
        '入口装配身份、网络、配置、依赖与健康检查']),
    ('packages/backend/','16个领域技术模块',[
        'src/eval_platform/{各领域} → domain / application / ports / infrastructure',
        'API接口、权限、资产、方案；数据处理、编排、任务调度、执行器',
        '证据、参考、自动评分、人评；结果、集成、AI助手、运维监控',
        'domain规则纯计算；application事务；ports公开合同；infrastructure数据适配']),
    ('packages/','共用运行包',[
        'contracts → HTTP / 事件 / 插件DTO与校验；mapping → 解析与字段映射',
        'worker_runtime → work_loop / gateway_client / heartbeat',
        'worker_runtime → plugin_loader / artifacts / executor_lifecycle / recovery']),
    ('plugins/','受控插件实现',[
        'executors → Model / Agent / Application；adapters → API/Web/SDK/容器/程序',
        'simulators / tools → 仿真、设备调用、EX09测量；scorers → 规则/裁判',
        'engines → opencompass / agentcompass / ragas（独立依赖锁与digest）']),
    ('contracts/','生产机器合同唯一源',[
        'http / events / schemas / plugins / interfaces',
        '生成web与Python DTO；设计仓库保存带版本快照']),
    ('migrations/','各领域数据库变更',[
        'expand → backfill → contract；表owner、角色和回滚条件随迁移交付']),
    ('tests/','实现验收',[
        'unit / contracts / integration / e2e / security / recovery',
        '覆盖前后端流程、授权、并发事务、设备与故障恢复']),
    ('build/ · deploy/local/','构建与单机开发',[
        'pyproject.toml / uv.lock；各API/Worker镜像构建',
        'local只供开发；docs/decisions保留技术裁定与迁移说明'])]
infra_groups=[
    ('compose/','环境装配', ['infrastructure.yaml → 中间件','platform.yaml → 引用平台镜像digest','observability.yaml → 指标、日志与追踪']),
    ('environments/','环境差异',['dev / test / prod → 端点、配额、资源池、网络与身份引用','仅保存secret引用；凭据由环境供应']),
    ('services/','基础设施配置',['postgres / rabbitmq / object-storage / gateway','数据库角色、交换机/队列/DLQ、存储保留与受控出口']),
    ('provisioning/','主机、网络与身份',['CPU / GPU / browser / 设备桥接池','批准主机、独立身份、网络策略与资源登记']),
    ('monitoring/','可观测性',['仪表盘、采集器、告警规则与追踪配置']),
    ('backup/ · recovery/','备份和恢复',['持久卷、数据备份、演练、迁移恢复及证据']),
    ('scripts/ · tests/','部署和验证',['安装 / 升级 / 回滚 / 网络与权限探测 / 就绪检查']),
    ('releases/ · runbooks/','发布组合与运行手册',['镜像、合同、迁移、配置摘要及发布记录','交接、故障核查、资源隔离与复位流程'])]
uiux_groups=[
    ('docs/development-baseline/','本次设计基线与合同快照',['rules.md / development.md / review.md','contracts / database / tasks / code-framework / reviews','架构、前端、Worker与PRD逐条对齐机器源']),
    ('docs/engineering-baseline/','工程规范',['技术栈基线与开发规范；templates → 项目配置模板']),
    ('docs/interface-directory/','统一接口索引',['base / inventory / coverage / http-dto-index','plugin-contracts.schema → 插件合同快照']),
    ('dist/design/','在线阅读文档站',['documents / development / overview / index','tasks / review / engineering；导航、筛选和图形放大']),
    ('dist/','现有演示原型',['根目录HTML/JavaScript与示例数据','asset-workspace / e03-prep → 原型页面','演示状态不作为生产数据库或正式评测记录']),
    ('scripts/','生成与静态校验',['同源合同、目录、架构图及页面生成','链接、锚点、状态、数据归属与PRD覆盖检查']),
    ('tests/ · migration/','原型和文档验证',['现有Node测试与流程迁移记录；不冒充后端集成验收']),
    ('.github/','设计站发布',['Pages构建与发布工作流；无平台生产服务运行依赖'])]

def worker_body():
    value='<p>Worker是主动领取技术作业的计算进程。基础角色5种；可选引擎按执行和评分分成5种部署角色；部署位置另有5种形态。它们复用7个work.kind，不能将角色、部署形态或被测对象类型互相替代。</p>'
    value+=table(['概念','作用与边界'],[[E(x['term']),E(x['meaning'])] for x in worker['concepts']])
    value+='<h4 id="worker-profiles">Worker角色、职责与代码实现</h4>'
    value+=table(['角色 / 批次','承担作业','实现 / 说明','工作包'],[[E(x['id']+' '+x['service'])+'<br>'+E(x['phase']),join(x['work_kinds'])+'<br>'+('可按授权读取参考' if x['reference_access'] else '无参考正文访问'),'<code>'+E(x['application_path'])+'</code><br>'+join(x['components'])+'<br>'+E(x['notes']),wp_links(x['work_packages'])] for x in worker['worker_profiles']])
    value+='<h4 id="worker-placement">Worker部署形态</h4>'+table(['形态','具体实现','资源与准入'],[[E(x['id']+' '+x['name'])+'<br>'+join(x['worker_forms']),E(x['shape'])+'<br>'+E(x['code']),E(x['resources'])] for x in worker['placement_profiles']])
    value+='<h4 id="worker-runtime">共同运行时实现</h4>'+table(['运行时单元','实现责任'],[[E(x['path'].split('/')[-1]),E(x['responsibility'])] for x in worker['runtime_components']])
    value+='<h4 id="worker-work-routing">七类工作与完成消费者</h4><p>Worker经HTTP op049领取工作；下面的队列由apps/control消费已提交的work.completed事实。PILOT的EXECUTE和SCORE阶段使用不同身份及专属Bundle。</p>'
    value+=table(['kind / Bundle','Worker角色','唯一owner / 完成Port','控制端完成队列'],[[E(x['kind'])+'<br>'+E(x['bundle']),join(x['worker_forms']),E(x['owner_kind'])+'<br>'+E(x['completion_port']),'<code>'+E(x['queue'])+'</code>'] for x in worker['work_routes']])
    value+='<h4 id="worker-recovery">取消、失败与恢复</h4>'+table(['触发条件','执行动作与结果'],[[E(x['condition']),E(x['action'])] for x in worker['failure_rules']])
    return value

def install_zoom(soup):
    for tag in list(soup.find_all('script')):
        if 'showModal()' in tag.get_text():tag.decompose()
    for tag in soup.select('#architecture-zoom-style'):tag.decompose()
    dialog=soup.find('dialog')
    if not dialog:return
    dialog.clear();dialog['aria-label']='架构图查看器'
    for n in nodes('<div class="diagram-toolbar"><button type="button" data-zoom="out" aria-label="缩小架构图">−</button><button type="button" data-zoom="in" aria-label="放大架构图">＋</button><button type="button" data-zoom="fit">适应宽度</button><button type="button" data-zoom="actual">原始尺寸</button><output aria-live="polite"></output><button type="button" data-zoom="close">关闭</button></div><div class="diagram-viewport" tabindex="0" aria-label="可滚动的架构图"></div>'):dialog.append(n)
    css='<style id="architecture-zoom-style">dialog[open]{width:94vw;max-width:1500px;height:92vh;max-height:95vh;padding:14px;box-sizing:border-box;overflow:hidden}.diagram-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}.diagram-toolbar button{float:none;padding:6px 10px;position:static}.diagram-toolbar output{min-width:48px}.diagram-viewport{overflow:auto;height:calc(100% - 80px);outline-offset:-3px}.diagram-viewport svg{display:block;min-width:0!important;max-width:none!important;max-height:none!important;flex-shrink:0}#fig-repo-platform .figure-scroll,#fig-repo-infra .figure-scroll,#fig-repo-uiux .figure-scroll{display:block;overflow:auto}#fig-repo-platform svg,#fig-repo-infra svg,#fig-repo-uiux svg{width:100%;max-height:none;min-width:680px}button:focus-visible,.diagram-viewport:focus-visible{outline:3px solid #227ba5;outline-offset:2px}</style>'
    soup.head.append(nodes(css)[0])
    script='''<script id="architecture-zoom-script">(()=>{
const dialog=document.querySelector('dialog'),viewport=dialog.querySelector('.diagram-viewport');
let svg,originalWidth=1,originalHeight=1,scale=1,trigger;
function render(){svg.style.width=(originalWidth*scale)+'px';svg.style.height=(originalHeight*scale)+'px';dialog.querySelector('output').textContent=Math.round(scale*100)+'%';}
function fit(){scale=Math.min(1,Math.max(.1,(viewport.clientWidth-12)/originalWidth));render();}
document.addEventListener('click',event=>{const button=event.target.closest('button[data-figure],button[data-fig]');if(!button)return;
 const source=document.getElementById(button.dataset.figure||button.dataset.fig)?.querySelector('svg');if(!source)return;
 trigger=button;svg=source.cloneNode(true);svg.removeAttribute('id');originalWidth=source.viewBox.baseVal.width||source.width.baseVal.value;originalHeight=source.viewBox.baseVal.height||source.height.baseVal.value;
 viewport.replaceChildren(svg);dialog.showModal();fit();dialog.querySelector('[data-zoom="close"]').focus();});
dialog.addEventListener('click',event=>{const button=event.target.closest('[data-zoom]');if(!button)return;switch(button.dataset.zoom){case'close':dialog.close();break;case'fit':fit();break;case'actual':scale=1;render();break;case'in':scale=Math.min(3,scale*1.4);render();break;case'out':scale=Math.max(.1,scale/1.4);render();break;}});
dialog.addEventListener('close',()=>trigger?.focus());
document.querySelector('#expand')?.addEventListener('click',()=>document.querySelectorAll('main details').forEach(d=>d.open=true));
document.querySelector('#collapse')?.addEventListener('click',()=>document.querySelectorAll('main details').forEach(d=>d.open=false));
})();</script>'''
    soup.body.append(nodes(script)[0])

def frontend_body():
    value='<p>生产前端属于ai-evaluation-platform的web目录。18个业务入口加1个独立示例入口，由对应领域工作包同时交付页面、查询适配及端到端验收；WP-04交付公共壳层和组件。以下是实现合同，当前设计站和演示原型不等同于生产前端已实现。</p>'
    value+='<h4 id="frontend-common-rules">页面共同规则</h4>'+table(['规则','可执行要求'],[[E(x['id']+' '+x['name']),E(x['rule'])] for x in front['common_rules']])
    value+='<h4 id="frontend-features">前端业务模块与产品、接口、工作包</h4>'
    reads={x['id']:x.get('operation_id') for x in front['read_contract_gaps']}
    value+=table(['前端入口 / 路由','产品 / 工作包','实现与状态责任','查询 / 命令','验收判据'],[
        [E(x['id']+' '+x['name'])+'<br>'+join(x['routes']),join(x['product_ids'])+'<br>'+wp_links(x['work_packages']),
         '<code>'+E(x['path'])+'</code><br>'+E(x['scope'])+'<br>'+join(x['state_policy_refs']),
         api_links(x['read_api_ids']+[reads[g] for g in x.get('read_contract_gaps',[]) if reads.get(g)])+'<br>'+api_links(x['command_api_ids']),
         '<br>'.join(E(t) for t in x['acceptance'])] for x in front['features']])
    value+='<h4 id="frontend-shared">前端公共组件</h4>'+table(['组件','实现位置','责任与共同规则'],[[E(x['id']+' '+x['name']),'<code>'+E(x['path'])+'</code>',E(x['responsibility'])+'<br>'+join(x['rule_ids'])] for x in front['shared_components']])
    value+='<h4 id="frontend-secondary">详情与二级页面模块</h4>'+table(['模块 / 路由','实现与归属','接口 / 工作包','验收'],[[E(x['id']+' '+x['name'])+'<br>'+join(x['routes']),'<code>'+E(x['path'])+'</code><br>'+join(x['product_ids']),api_links(x['read_api_ids']+x['command_api_ids'])+'<br>'+wp_links(x['work_packages']),'<br>'.join(E(t) for t in x['acceptance'])] for x in front.get('secondary_views',[])])
    value+='<h4 id="frontend-domain-components">模型、Agent与应用的前端专项组件</h4>'+table(['专项 / 批次','组件与合同','接口 / 工作包','验收'],[[E(x['id']+' '+x['name'])+'<br>'+E(x['phase']),'<code>'+E(x['path'])+'</code><br>'+join(x['components'])+'<br>'+join(x['schema_refs']),api_links(x['read_api_ids']+x['command_api_ids'])+'<br>'+wp_links(x['work_packages']),'<br>'.join(E(t) for t in x['acceptance'])] for x in front.get('domain_components',[])])
    value+='<h4 id="frontend-task-steps">六步任务配置</h4>'+table(['步骤','用户动作','读取与命令','验收'],[[E(x['id']+' '+x['name']),E(x['actions']),api_links(x['read_api_ids']+x['command_api_ids']),E(x['acceptance'])] for x in front['task_steps']])
    value+='<h4 id="frontend-result-regions">结果页七个信息区</h4>'+table(['信息区','必须展示','查询'],[[E(x['id']+' '+x['name']),E(x['required']),api_links(x.get('read_api_ids',[])+[reads[g] for g in x.get('read_contract_gaps',[]) if reads.get(g)])] for x in front['result_regions']])
    value+='<h4 id="frontend-interactions">关键交互</h4>'+table(['交互 / 入口','执行规则'],[[E(x['id'])+'<br>'+join(x['features']),E(x['rule'])] for x in front['interactions']])
    value+='<h4 id="frontend-read-contracts">刷新、深链与查询合同</h4>'+table(['读取合同','提供方 / 工作包','投影与权限'],[[api_links([x['operation_id']])+'<br>'+E(x['method']+' '+x['path']),E(x['provider_module'])+'<br>'+wp_links([x['primary_work_package']]),E(x['response_dto'])+'<br>'+E(x['authorization'])] for x in front['read_contract_gaps']])
    return value

overview=BeautifulSoup((SITE/'overview.html').read_text(),'html.parser')
body(overview,'section-4','<p>本说明书指导AI评测平台项目的前端、后端、执行面和部署实现。模型、Agent和非Agent应用是平台要支持的被测对象；对象本身的开发、训练和生产发布仍由其责任团队完成。</p><p>主依据为主PRD V1.3（2026-11-21正文）；2026-12-02已全文核对§1—14正文、表格及关键流程图。规则、接口、数据、工作包与验收的逐项追踪见<a href="review.html#prd-full-alignment">全文对齐记录</a>；原始来源统一见<a href="review.html#prd-source-links">来源入口</a>。历史已读专项材料保留适用补充，冲突时按现行主PRD；不将本次主PRD全文读取扩大为所有外链分册重新全文核对。</p><p>第三方框架采用受控插件绑定，具体发行版、镜像与组合资格由对应工作包实现和测试后登记；平台协议不冒称第三方原生SDK。本稿定义开发合同与验收条件，不代表生产服务已部署。</p>')
if overview.find(id='section-75'):overview.find(id='section-75').string='12.4 专项实现与真实环境验收条件'
evidence=overview.find(id='architecture-source-evidence')
if evidence:evidence.replace_with(nodes('<p id="architecture-source-evidence">2026-12-02主PRD全文实读已完成，当前为15个产品模块、24个逻辑组件、16个后端技术模块、19个前端入口及12个对象专项场景。前后端、Worker路由和三仓库结构同步修订；完整条款与修复记录见<a href="review.html#prd-full-alignment">本轮全文对齐表</a>。</p>')[0])
for t in list(overview.find_all(string=True)):
    if t.parent.name in ['script','style','code']:continue
    v=str(t).replace('主PRD最新在线内容及自动评分专项后续修订未重新读到，不宣称已穷尽这些未取得版本中的变更。','主PRD当前版本已全文核实；外链专项后续修订和真实运行资格按各自工作包落实。')
    v=v.replace('当前不能关闭的主要事项：','正式环境启用前由工作包落实的主要事项：').replace('V2.5 / 2026-11-23','V2.5 / 2026-12-02')
    v=v.replace('2026-12-01 · 三方评审修订 · 开发架构基线','2026-12-02 · 三方评审修订 · 开发架构基线')
    if v.startswith('设计评审稿。正文、图源'):v='开发设计文件。正文、合同、代码结构与验收要求一并交付；来源与设计复核见本轮评审记录，实际实现验收按工作包执行。'
    if v!=str(t):t.replace_with(v)
overview.find(id='section-15').string='3.3 前后端技术模块与数据责任'
supplement(overview,'section-15','frontend-module-overview','<h4>前端功能模块</h4><p>前端按业务页面和流程组织，承接相应产品模块；服务端保留唯一业务写入权。每个入口的查询、命令、状态与验收详见<a href="index.html#s81">详细设计前端合同</a>。</p>'+table(['工作域 / 前端模块','产品模块','目标实现','实施工作包'],[[E(x['domain']+' / '+x['id']+' '+x['name']),join(x['product_ids']),'<code>'+E(x['path'])+'</code>',wp_links(x['work_packages'])] for x in front['features']])+'<p>另含结果/报告和需求修订二级页面，以及模型、Agent、应用的专项配置与轨迹组件；见<a href="index.html#frontend-secondary">二级页面</a>与<a href="index.html#frontend-domain-components">专项组件</a>。</p><h4>后端技术模块与唯一数据责任</h4>')
supplement(overview,'section-9','full-stack-architecture', '<p>先看前后端与执行面的完整连接，再看下方24个能力组件。15个产品模块、16个后端模块和19个前端入口属于不同分解维度。</p>'+figure('fig-full-stack','图2-1A 前后端一体架构',full_stack()))
supplement(overview,'section-19','request-execution-routing','<p>本图称为“请求执行路由图”，表示请求按条件进入不同处理路径及完成后的回流。详细交互时间顺序沿用第6章时序图。</p>'+figure('fig-request-routing','图3-7A 请求执行路由与完成回流',routing()))
body(overview,'section-58',worker_body())
overview.find(id='section-58').string='8.6 Worker角色、部署形态与具体实现'
overview.find(id='section-65').string='10.1 每个仓库的代码结构图'
body(overview,'section-65','<p>平台仓库交付生产代码，基础设施仓库交付环境和发布组合，设计仓库交付设计、原型及追踪。前两个是待建设的目标代码结构；设计仓库按当前实际目录绘制。各图可放大查看，连线表示目录包含关系。</p>'+
    figure('fig-repo-platform','图10-1 ai-evaluation-platform：目标生产代码结构',repo_tree('ai-evaluation-platform',platform_groups,'目标结构 · 前后端、控制端和Worker同仓；按领域与运行边界组织'))+
    figure('fig-repo-infra','图10-2 ai-evaluation-infra：目标基础设施代码结构',repo_tree('ai-evaluation-infra',infra_groups,'目标结构 · 只引用平台构建制品，负责部署、环境和发布组合'))+
    figure('fig-repo-uiux','图10-3 ai-evaluation-uiux：当前设计与原型仓库结构',repo_tree('ai-evaluation-uiux',uiux_groups,'当前仓库实际结构 · 设计和演示原型，不是生产平台代码')))
supplement(overview,'section-25','product-frontend-mapping','<h4>产品模块对应的前端入口</h4>'+table(['产品模块','前端入口','实现说明'],[[E(p+' '+name),'、'.join('<a href="index.html#frontend-features">'+E(x['id']+' '+x['name'])+'</a>' for x in front['features'] if p in x['product_ids']),'前端通过授权API连接本节列出的后端模块；无独立业务数据库写入权。'] for p,name in mapping['products'].items()]))
install_zoom(overview)
(SITE/'overview.html').write_text(str(overview))
detail=BeautifulSoup((SITE/'index.html').read_text(),'html.parser')
body(detail,'s81',frontend_body())
supplement(detail,'s8','full-stack-reading','<p>前后端进程与数据连接见<a href="overview.html#full-stack-architecture">前后端一体架构</a>；不同请求怎样选择Worker见<a href="overview.html#request-execution-routing">请求执行路由图</a>；角色、部署形态和代码实现见<a href="overview.html#section-58">Worker架构</a>。</p>')
supplement(detail,'s53','repository-code-reading','<p>三个仓库分别有一张<a href="overview.html#section-65">代码结构图</a>。图中目录责任、前后端模块及Worker/插件边界与本节类接口共同构成开发交付约束。</p>')
install_zoom(detail)
(SITE/'index.html').write_text(str(detail))
trees=['# 三个仓库的代码结构\n\n平台和基础设施为目标结构，设计仓库为当前实际结构。图中连线表示目录包含；跨仓库交付为固定版本的镜像、合同快照和部署组合。\n']
for index,(name,groups) in enumerate([('ai-evaluation-platform',platform_groups),('ai-evaluation-infra',infra_groups),('ai-evaluation-uiux',uiux_groups)]):
    lines=['\n## '+name+'\n','```mermaid','flowchart LR',f'  r{index}["{name}"]']
    for j,(folder,role,children) in enumerate(groups):
        lines.extend([f'  r{index} --> n{index}_{j}["{folder}<br/>{role}"]',f'  n{index}_{j} --> c{index}_{j}["'+ '<br/>'.join(E(t) for t in children)+'"]'])
    lines.append('```');trees.append('\n'.join(lines))
(D/'code-framework/repository-structure.md').write_text('\n'.join(trees)+'\n')
print('Rendered full-stack/routing/three repository diagrams, 19 frontend entries and 10 Worker roles.')
