"""Render product → architecture component → implementation/data ownership views.

The mapping describes implementation targets, not existing backend implementation.
The database catalog remains the sole authority for physical table ownership.
"""
import html
import json
import re
from collections import defaultdict
from pathlib import Path

from bs4 import BeautifulSoup

R = Path(__file__).resolve().parents[1]
D = R / 'docs/development-baseline'
SITE = R / 'dist/design'
E = html.escape


def read(p):
    return json.loads(p.read_text())


def fragment(text):
    return list(BeautifulSoup(text, 'html.parser').contents)


def after(node, text):
    for child in reversed(fragment(text)):
        node.insert_after(child)


def body(soup, anchor, text):
    heading = soup.find(id=anchor)
    assert heading is not None, anchor
    for child in list(heading.next_siblings):
        if getattr(child, 'name', None) in ('h1', 'h2', 'h3', 'footer', 'script'):
            break
        child.extract()
    after(heading, text)


def table(heads, rows, attrs=None):
    attrs = attrs or [{} for _ in rows]
    return '<div class="table-wrap"><table class="wide"><thead><tr>' + ''.join(
        '<th scope="col">' + E(h) + '</th>' for h in heads
    ) + '</tr></thead><tbody>' + ''.join(
        '<tr ' + ' '.join(E(k) + '="' + E(v) + '"' for k, v in a.items()) + '>'
        + ''.join('<td>' + cell + '</td>' for cell in row) + '</tr>'
        for row, a in zip(rows, attrs)
    ) + '</tbody></table></div>'


mapping = read(D / 'architecture-mapping.json')
components = mapping['components']
by_id = {c['id']: c for c in components}
modules = read(D / 'code-framework/modules.json')
module_by = {m['module']: m for m in modules}
db = read(D / 'database/catalog.json')
db_by = {t['name']: t for t in db}
owned = defaultdict(list)
for t in db:
    owned[t['owner']].append(t)
inv = read(R / 'docs/interface-directory/inventory.json')
interfaces = {x['id']: x for x in inv['rows']}
tasks = {t['id']: t for t in read(D / 'tasks/tasks.json')}


def component_link(c, prefix=''):
    return '<a href="' + prefix + '#arch-' + c['id'] + '">' + E(c['id'] + ' ' + c['label']) + '</a>'


def module_link(name):
    return '<a href="#module-code-' + module_by[name]['path'].split('/')[-1] + '">' + E(name) + '</a>'


def product_links(ids):
    return '、'.join('<a href="#architecture-product-' + p + '">' + E(p) + '</a>' for p in ids)


def contract_links(ids):
    return ' · '.join('<a href="index.html#' + ('http-'+i if interfaces[i]['kind']=='HTTP' else 'iface-'+re.sub(r'[^a-zA-Z0-9_-]','-',i)) + '">' + E(i) + '</a>' for i in ids)


def wp_links(ids):
    return '、'.join('<a href="tasks.html#' + i + '">' + E(i) + '</a>（' + E(tasks[i]['phase']) + '）' for i in ids)


def table_links(names):
    return '、'.join('<a href="index.html#db-' + n.replace('.', '-') + '"><code>' + E(n) + '</code></a>' for n in names)


def record_responsibility(names):
    groups = defaultdict(list)
    for name in names:
        groups[db_by[name]['owner']].append(name)
    return '<br>'.join(module_link(owner) + ' → ' + table_links(tables) for owner, tables in groups.items()) or '无独立业务表；基础设施承载不改变业务数据 owner。'


def figure(id, title, svg):
    return '<figure id="' + id + '"><figcaption>' + E(title) + '<span class="fig-tools"><button class="zoom" data-figure="' + id + '" aria-label="放大' + E(title) + '">放大</button></span></figcaption><div class="figure-scroll">' + svg + '</div></figure>'


def architecture_svg(link_prefix=''):
    out = ['<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="885" viewBox="0 0 1100 885" role="img" aria-label="五层架构的24个组件，点击可查产品、实现和数据责任"><title>五层架构与具名能力组件</title><rect width="1100" height="885" fill="white"/><g font-family="PingFang SC,Microsoft YaHei,Arial,sans-serif">']

    def text(x, y, value, size=16, color='#173650', weight='400'):
        return f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" font-weight="{weight}">{E(value)}</text>'

    def box(c, x, y, w, subtitle):
        out.append('<a href="' + link_prefix + '#arch-' + c['id'] + '" data-architecture-node="' + c['id'] + '">')
        out.append(f'<rect x="{x}" y="{y}" width="{w}" height="78" rx="7" fill="#fff" stroke="#b9cbdc"/>')
        out.append(text(x + 10, y + 18, c['id'] + ' · ' + ' / '.join(c['products']), 11, '#576f84'))
        out.append(text(x + 10, y + 42, c['label'], 16, weight='600'))
        out.append(text(x + 10, y + 64, subtitle, 12, '#4d657a'))
        out.append('</a>')

    out.append('<rect x="8" y="8" width="864" height="126" rx="8" fill="#eef4fc"/>')
    out.append(text(22, 34, mapping['layers']['L1'], 18, weight='600'))
    for i, (id, sub) in enumerate([('A01','用户与Worker API'), ('A02','预检、确认、冻结'), ('A03','任务、待办与运行控制'), ('A04','总体结论、报告与验收')]):
        box(by_id[id], 20 + 213 * i, 45, 202, sub)
    out.append('<rect x="880" y="8" width="212" height="126" rx="8" fill="#fff4df"/>')
    out.append(text(890, 33, '入口配套 · 不计入核心八项', 12))
    box(by_id['A05'], 888, 45, 196, '建议、采纳与协作待办')
    layers = [
        ('L2', 146, 238, [('A06','解析、校验与资产准备'),('A07','模型规划、执行与效果评价'),('A08','交互、工具、成员与独立终态'),('A09','RAG、摘要与结构化抽取'),('A10','评分、校准、盲评与仲裁'),('A11','可比性、统计与基线'),('A12','诊断、证据与外部缺陷关联'),('A13','反馈、变更触发与趋势')]),
        ('L3', 396, 126, [('A14','三类执行器与六动作生命周期'),('A15','API、网页、容器、SDK与引擎'),('A16','环境准备、独立状态与清理')]),
        ('L4', 534, 126, [('A17','资产 / 对象版本与依赖'),('A18','冻结清单、业务运行与技术尝试'),('A19','正式结果、采用记录与快照'),('A20','文件索引 / 独立参考管理')]),
        ('L5', 672, 126, [('A21','队列、租约、用量与预算'),('A22','Outbox / Inbox可靠交接'),('A23','SSO、用途授权、审计与恢复'),('A24','隔离进程、PostgreSQL / MQ / S3')]),
    ]
    colors = {'L2':'#eaf7f2', 'L3':'#edf5fc', 'L4':'#f3effb', 'L5':'#edf1f5'}
    for layer, y, height, nodes in layers:
        out.append(f'<rect x="8" y="{y}" width="1084" height="{height}" rx="8" fill="{colors[layer]}"/>')
        out.append(text(22, y + 27, mapping['layers'][layer], 18, weight='600'))
        cols = 3 if layer == 'L3' else 4
        width = 346 if cols == 3 else 257
        gap = width + 10
        for i, (id, sub) in enumerate(nodes):
            box(by_id[id], 20 + gap * (i % cols), y + 37 + 105 * (i // cols), width, sub)
    out.append(text(20, 826, '图中是逻辑职责；一个能力可跨多个代码包，一个代码包也可承接多个组件。', 14))
    out.append(text(20, 851, '模型、Agent、应用共用运行、证据、评分与快照；可选引擎是实现绑定，不能代替产品能力。', 14))
    out.append(text(20, 875, 'score-worker运行核心层逻辑，exec-worker运行执行适配；外部系统复用关系见§2.3。', 13))
    return ''.join(out) + '</g></svg>'


def implementation_svg():
    # A small readable example of the many-to-many mapping, using catalog names.
    s = ['<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="420" viewBox="0 0 1100 420" role="img" aria-label="三类评测能力分解为规划、执行、评分与记录"><title>模型、Agent与应用的实现链</title><rect width="1100" height="420" fill="#f5f8fc"/><g font-family="PingFang SC,Microsoft YaHei,Arial,sans-serif" fill="#193a54">']
    def text(x, y, v, size=15):
        return f'<text x="{x}" y="{y}" font-size="{size}">{E(v)}</text>'
    s.append(text(20, 28, '同一产品能力的职责分到不同实现组件，Planner仅生成计划', 19))
    for x, title in [(20,'产品能力'),(210,'核心层：纯规划'),(495,'执行适配：运行和采集'),(805,'核心层：正式评价')]:
        s.append(text(x, 58, title, 16))
    for i, (cid, planner, executor, extra) in enumerate([
        ('A07','ModelPlanner','ModelExecutor','模型指标 / 配对 / 资源测量'),
        ('A08','AgentPlanner','AgentExecutor','行为 / 成员过程 / 独立终态'),
        ('A09','ApplicationPlanner','ApplicationExecutor','RAG / 摘要 / 抽取指标'),
    ]):
        y=76+i*80
        s.append(f'<rect x="10" y="{y}" width="1080" height="70" rx="6" fill="white" stroke="#cfdae6"/>')
        s.append(text(20,y+27,cid+' '+by_id[cid]['label']))
        s.append(text(210,y+27,planner))
        s.append(text(210,y+51,'plan_compiler/domain/planners',12))
        s.append(text(470,y+30,'→',20))
        s.append(text(495,y+27,executor))
        s.append(text(495,y+51,'plugins + worker_runtime',13))
        s.append(text(778,y+30,'→',20))
        s.append(text(805,y+27,'assessment / review'))
        s.append(text(805,y+51,extra,12))
    s.append(text(20,340,'记录与事务：plan_compiler保存清单；workflow保存业务运行；dispatch保存attempt。',15))
    s.append(text(20,368,'evidence保存实际记录；assessment/review保存正式评价；aggregation保存采用集合与快照。',15))
    s.append(text(20,399,'Worker与纯算法无直库权限。代码包完整路径、全部表和反向组件清单见下表。',14))
    return ''.join(s)+'</g></svg>'


def component_cards():
    out = '<h4 id="architecture-component-details">组件实施说明</h4>'
    out += '<p>每张卡说明输入、输出、实现位置、控制端记录责任与验收结果。路径无前缀时相对 ai-evaluation-platform；platform-infra: 表示 ai-evaluation-platform-infra；infra: 表示 ai-evaluation-infra。纯 Planner、计算插件和 Worker 只提交数据，由控制端所属模块校验和写入。</p>'
    for c in components:
        out += '<details id="arch-' + c['id'] + '" data-architecture-component="' + c['id'] + '"><summary>' + E(c['id']+' '+c['label']+' · '+' / '.join(c['products'])) + '</summary>'
        out += '<p><strong>职责：</strong>'+E(c['responsibility'])+'</p><p><strong>输入：</strong>'+E(c['inputs'])+'<br><strong>输出：</strong>'+E(c['outputs'])+'</p>'
        out += table(['责任模块与组件','目标路径','运行位置 / 写入限制'], [
            [module_link(x['module'])+'<br>'+E(x['components']),'<code>'+E(x['path'])+'</code>',E(x['runtime'])+'<br>'+('只经本模块事务入口写入所属数据' if x['direct_database_write'] else '无直接业务数据库写入')]
            for x in c['implementations']
        ])
        out += '<p><strong>需形成的记录 → 唯一写入模块：</strong><br>'+record_responsibility(c['record_tables'])+'</p>'
        out += '<p><strong>实现合同：</strong>'+contract_links(c['contracts'])+'<br><strong>工作包：</strong>'+wp_links(c['work_packages'])+'</p>'
        out += '<p><strong>验收结果：</strong>'+E(c['acceptance'])+'</p></details>'
    out += '<h4 id="architecture-object-scenarios">三类对象的专项实现分解</h4><p>下表把类型能力继续分解到12个具体实现场景。专项规则集中定义在<a href="index.html#s34">详细设计§6.7</a>和<a href="index.html#s78">§18.8</a>；对应合同描述开发要求，不代表已有实现或专项FR已完成全文复核。</p>'
    out += table(['所属能力 / 场景','内部实现与职责交接','保存记录的模块','合同与工作包','应看到的结果'],[
        [component_link(by_id[s['component']])+'<br>'+E(s['id']+' '+s['name']),E('；'.join(s['implementations'])),record_responsibility(s['record_tables']),contract_links(s['contracts'])+'<br>'+wp_links(s['work_packages']),E(s['expected_result'])]
        for s in mapping['capability_scenarios']
    ],[{'data-architecture-scenario':s['id']} for s in mapping['capability_scenarios']])
    return out


def overview():
    p=SITE/'overview.html';s=BeautifulSoup(p.read_text(),'html.parser')
    title_updates={
        'section-12':'3. 产品能力、技术组件与数据责任',
        'section-13':'3.1 主PRD产品模块与总体架构组件映射',
        'section-15':'3.3 技术模块、实现位置与唯一数据写入责任',
        'section-25':'4.1 产品模块到技术组件与工作包的反向索引',
    }
    for id,title in title_updates.items():
        s.find(id=id).string=title
        for a in s.select('a[href="#'+id+'"]'):a.string=title
    body(s,'section-9',figure('fig-overall_architecture','图 2｜五层架构与24个具名组件',architecture_svg())+'<p>本图保留主PRD的五层及核心八项能力，给每个具名框分配A01—A24编号。点击组件可查产品归属、实现类、代码位置、接口和数据写入责任。架构层表示逻辑职责，代码模块和部署进程分别见§3.3与第8章。</p><p>模型、Agent和非Agent应用的评测能力分别由类型规划、对象执行、评分、人评和结果组件协作完成。OpenCompass、AgentCompass与Ragas是通过资格后可选的实现绑定。基础设施供各层使用，图层顺序不表示请求必须沿五层串行经过。</p>')
    body(s,'section-12','<p>本章面向AI评测平台开发团队，说明要实现哪些能力、代码归谁、记录由谁写。当前主PRD列出<strong>15个产品模块（P01—P15）</strong>；本设计采用<strong>16个后端技术模块</strong>，在§2.2展示<strong>24个架构组件</strong>。三者是不同分解视角，按下面的映射协作实现。</p>')
    intro='<p>先按产品能力查组件，再按组件查技术模块与数据责任。主PRD模块名保持不变；模型评测、Agent评测、非Agent应用评测均作为独立能力展开。层内组件不要求单独部署为微服务。</p>'
    intro+=table(['职责层','本设计组件','边界'],[
        [E(mapping['layers'][l]),'、'.join(component_link(c) for c in components if c['layer']==l),E(boundary)] for l,boundary in [
            ('L1','受理、确认、业务流程控制、总体结论与交付'),('L2','八项核心能力：决定评什么、如何判定和如何分析'),('L3','执行冻结要求、采集事实、观察终态并核验清理'),('L4','保存所属模块的唯一版本、事实与正式记录'),('L5','提供授权、调度、可靠交接、计量、承载和运行保障'),('AUX','入口旁的建议与协作，不计入核心八项')]])
    intro+='<h4 id="architecture-component-matrix">总体架构中的每个组件怎样实现</h4>'
    intro+=table(['§2.2组件','产品模块','主责 / 协作技术模块','具名实现子组件','输入 → 交付结果'],[
        [component_link(c),product_links(c['products']),module_link(c['lead_module'])+'<br>协作：'+'、'.join(module_link(m) for m in c['modules'] if m!=c['lead_module']),'<br>'.join(E(x['components']) for x in c['implementations']),E(c['inputs'])+' → '+E(c['outputs'])] for c in components
    ],[{'data-architecture-mapping':c['id']} for c in components])
    intro+='<p>“主责”表示该架构组件的实现协调责任，不授予跨模块数据写入权。每项记录的写入模块取自同一数据库目录；技术包跨层时，domain规则、application事务入口及infrastructure持久化职责分别归层。</p>'+component_cards()
    body(s,'section-13',intro)
    rows=[]
    for m in modules:
        name=m['module'];cs=[c for c in components if name in c['modules']]
        own=owned[name]
        rows.append([module_link(name)+'<br><code>'+E(m['path'])+'</code>','、'.join(component_link(c) for c in cs),E(m['classes']),E(mapping['module_runtimes'][name]),('<details><summary>'+str(len(own))+'张表（唯一写入）</summary>'+table_links([t['name'] for t in own])+'</details>' if own else '无业务主库表。运行实现位于plugins及worker_runtime，经网关提交记录。')])
    text='<p>下面16项是代码和数据责任边界：13个业务与控制模块位于<code>packages/backend/src/eval_platform/</code>；policy、dispatch、operations位于基础运行库仓库的<code>platform-infra:platform_infra/src/eval_platform_infra/</code>。各责任模块内部使用domain、application、ports、infrastructure。messaging只提供无业务状态的传输实现，由integration调用。Worker实现位于<code>plugins/</code>、<code>platform-infra:worker_runtime/src/eval_worker_runtime/</code>及<code>apps/workers/</code>；Worker镜像不安装backend或platform_infra。无前缀路径相对平台仓库；<code>platform-infra:</code>表示<code>ai-evaluation-platform-infra</code>仓库，<code>infra:</code>表示环境仓库。包归属与依赖见<a href="#package-management">代码包统一管理</a>。</p>'
    text+=figure('fig-module_code_layers','图 6｜三类评测能力的实现链与记录责任',implementation_svg())
    text+=table(['技术模块 / 代码包','承接的架构组件','内部组件','控制端运行位置','拥有的物理表'],rows,[{'id':'module-code-'+m['path'].split('/')[-1], 'data-architecture-module':m['module']} for m in modules])
    text+='<p>表名与详细设计附录D的'+str(len(db))+'张物理表同源。导入行校验写入ingestion.import_row，接入与资产验证写入registry.validation；业务运行写入workflow，实际attempt和技术work_attempt写入dispatch。模型和Agent共用这些记录，不另外建立同义表。跨模块事务和访问规则集中见第7章。</p>'
    body(s,'section-15',text)
    body(s,'section-19','<p>主PRD五层定义逻辑职责；16个代码模块定义实现与数据边界；api、control、各Worker定义部署单元。一个能力由多个模块协作，一个模块也可承接不同层的组件。跨模块只能调用公开Port，不能直接使用对方仓储。</p><p>类型规则位于domain，命令与事务协调位于application，协议位于ports，数据库/HTTP/存储适配位于infrastructure。方案清单、评分、人评和快照由所属模块的application入口校验，再由infrastructure仓储保存。这里的“记录子组件”是职责划分，不是另建records目录或第二份记录库。</p><p>Worker只装配轻量合同、运行库与插件。score-worker的算法属于核心层，exec-worker的对象调用属于执行适配层；控制端验证回传结果后写所属表。完整位置和写入责任见<a href="#section-15">§3.3</a>。</p>')
    text='<p>此索引与§2.2、§3.1使用同一份组件映射。产品模块定义用户可完成的工作；共享鉴权、API、调度和审计能力按各组件的协作模块提供。工作包按实际产品场景列出，不把通用适配器涉及的所有专项都重复计入。</p>'
    text+=table(['主PRD产品模块','对应架构组件','实现技术模块','开发工作包'],[
        [E(pid+' '+name),'、'.join(component_link(c) for c in components if pid in c['products']),'、'.join(module_link(n) for n in dict.fromkeys(m for c in components if pid in c['products'] for m in c['modules'])),wp_links(mapping['product_work_packages'][pid])]
        for pid,name in mapping['products'].items()
    ],[{'id':'architecture-product-'+pid,'data-architecture-product':pid} for pid in mapping['products']])
    body(s,'section-25',text)
    h=s.find(id='section-65')
    for n in h.next_siblings:
        if getattr(n,'name',None) in ('h1','h2','h3'):break
        if getattr(n,'name',None)=='p' and '附件已经将上一版' in n.get_text():
            n.clear();n.append('本节定义平台代码的目标组织方式。完整组件映射见第3章；合同、物理DDL及参考算法已在详细设计在线列出，实际业务服务、镜像与环境部署仍由对应工作包实现和验证。')
    # Remove another obsolete shorthand ownership table; the detailed table is the authority.
    old=s.find(id='section-45')
    tail=[]
    for n in old.next_siblings:
        if getattr(n,'name',None) in ('h1','h2','h3'):break
        if getattr(n,'name',None)=='p' and '共享 PostgreSQL' in n.get_text():tail.append(str(n))
    body(s,'section-45','<p>'+str(len(db))+'张表按唯一写入技术模块分域，完整清单见<a href="#section-15">§3.3</a>。下表只列域和公开读取边界。</p>'+table(['数据域','唯一写入模块','职责组件'],[
        [E(' / '.join(sorted({t['name'].split('.')[0] for t in owned[m['module']]}))),module_link(m['module']),'、'.join(component_link(c) for c in components if m['module'] in c['modules'] and c['layer']=='L4') or '所属模块的公开Port']
        for m in modules if owned[m['module']]
    ])+''.join(tail))
    # Use physical catalog names for the supplemental engine model as well.
    old_figure=str(s.find(id='section-51').find_next('figure'))
    old_figure=old_figure.replace('manifest_engine_binding','manifest_binding')
    engine_tables=['registry.engine_binding','planning.manifest_binding','dispatch.engine_invocation','dispatch.engine_unit_map','dispatch.engine_receipt','assessment.score_result','workflow.runtime_checkpoint','ingestion.import_row','evidence.record','evidence.injection_observation','planning.mandatory_scope']
    engine_text=old_figure+'<p>以下记录已在详细设计附录D定义物理表、字段和约束。每项写入仍通过所属模块公开命令，执行或评分插件只回传事实。</p>'
    engine_text+=table(['物理记录 / 唯一写入模块','已定义业务字段','含义与约束入口'],[
        [table_links([name])+'<br>'+module_link(db_by[name]['owner']),E('、'.join(col['name'] for col in db_by[name]['columns'])),E(db_by[name]['description'])+'；完整类型、关联和约束见该表链接。'] for name in engine_tables
    ])
    engine_text+='<p>冻结的引擎与组件引用由planning.manifest_binding承载。指标映射保存为registry.asset_version中COMPONENT_VERSION的版本化配置，由清单绑定行的asset_version_id固定；引擎身份由另一绑定行的engine_binding_id固定。每行只设置一种引用，不存在独立的metric_mapping_version业务表。已有记录导入进度由ingestion.import_row保存，正式材料由evidence.record保存。</p><p>引擎回执使用dispatch.engine_receipt，精确关联调用、样本映射及证据。文件正文保存于企业S3，控制端登记不可变索引与来源；重复同hash返回原回执，异hash隔离核查，不能覆盖原始材料或业务运行记录。</p>'
    body(s,'section-51',engine_text)
    # Local development and environment deployment follow the engineering repository boundary.
    h=s.find(id='section-58')
    for n in list(h.next_siblings):
        if getattr(n,'name',None) in ('h1','h2','h3'):break
        if getattr(n,'name',None)=='p' and n.get_text().startswith('新增deployment/'):
            n.clear();n.append('可选框架Worker的镜像、能力、网络及最小权限由平台工程交付。本地开发定义放在平台deploy/local/；测试和生产环境由ai-evaluation-infra的compose/platform.yaml按获准profile装配，环境参数与secret引用放在environments/{dev,test,prod}。复用已有数据库、队列和调度，不为引擎另建基础服务。OpenCompass和AgentCompass各含执行/评分两个Worker，Ragas仅含评分Worker；普通评测用户不操作部署profile。')
        elif getattr(n,'name',None)=='p' and n.get_text().startswith('示例配置检查命令'):
            n.clear();n.append('平台本地开发与环境部署使用各自已交付的Compose文件执行config检查。下面仅为平台本地开发配置检查；可选引擎profile在infra仓库生成并通过环境CI验证后启用。配置检查不代表镜像已构建或平台已部署。')
        elif getattr(n,'name',None)=='pre' and 'deployment/' in n.get_text():
            n.clear();code=s.new_tag('code');code.string='docker compose --env-file .env.local -f deploy/local/compose.dev.yaml config';n.append(code)
    # Source evidence is kept together at the existing source entry.
    for n in s.select('#architecture-source-evidence'):n.decompose()
    after(s.find(id='section-76'),'<p id="architecture-source-evidence">2026-12-01重新核对<a href="'+mapping['source']['url']+'#doxcnMsL5W9IsR4RGTpQu2CUGEh">主PRD§4.4模块表</a>：P01—P15共15项；§4.2保留五层和八项核心能力。当前架构组件、技术包与物理表的映射已补齐。专项场景沿用详细设计§6.7/§18.8，本次核对范围和全量PRD待办见<a href="review.html#source-coverage">来源覆盖记录</a>。</p>')
    # Existing prose must not imply a made-up records directory or deployed scaffolding.
    for n in s.find_all(string=True):
        if n.parent.name in ('script','style'):continue
        v=str(n).replace('各所属包 / records','所属模块 application / infrastructure').replace('scaffold/packages/eval_platform/components/','packages/backend/src/eval_platform/').replace('eval_platform/planners/','eval_platform/plan_compiler/domain/planners/')
        v=v.replace('records子组件','记录持久化子组件（所属模块application入口与infrastructure仓储）')
        if v!=str(n):n.replace_with(v)
    p.write_text(str(s))


def detailed():
    p=SITE/'index.html';s=BeautifulSoup(p.read_text(),'html.parser')
    old=s.find(id='s8').find_next('figure');figure_id=old.get('id','architecture-detail-layers')
    body(s,'s8',figure(figure_id,'系统分层与24个架构组件',architecture_svg('overview.html'))+'<p>主PRD的15个产品模块通过24个架构组件落到16个后端技术模块。模型、Agent和非Agent应用的规划、执行、评价及记录分别由具名子组件实现。完整映射、12个专项场景及所有代码位置见<a href="overview.html#section-13">概要设计§3.1</a>；16个技术模块与'+str(len(db))+'张表的唯一写入责任见<a href="overview.html#section-15">§3.3</a>。</p>')
    for n in s.select('.architecture-module-reference'):n.decompose()
    details=s.select('main > details')
    for m in modules:
        card=next((n for n in details if n.summary and n.summary.get_text(' ',strip=True).endswith(' '+m['module'])),None)
        assert card is not None, m['module']
        ps=card.find_all('p',recursive=False)
        replacements={
            '拥有的表：':'<p><strong>拥有的表：</strong>'+table_links([t['name'] for t in owned[m['module']]]).replace('index.html#','#')+'</p>' if owned[m['module']] else '<p><strong>拥有的表：</strong>无。执行插件与Worker运行库不直接写业务主库。</p>',
            '直接HTTP：':'<p><strong>直接HTTP：</strong>'+'；'.join('<a href="#'+x['target']+'">'+E(x['id']+' '+x['name'])+'</a>' for x in inv['rows'] if x['kind']=='HTTP' and m['module'] in x['providers'])+'</p>',
            '内部类/方法：':'<p><strong>内部类/方法：</strong>'+E(m['classes'])+'</p>',
            '代码：':'<p><strong>代码：</strong><code>'+E(m['path'])+'</code>；运行插件和纯计算包见组件映射。</p>',
        }
        for pnode in ps:
            t=pnode.get_text(' ',strip=True)
            if t.startswith('职责与进程：'):
                responsibility=pnode.get('data-module-responsibility') or t.split('承载于')[0].removeprefix('职责与进程：').rstrip('；。 ')
                if m['module']=='执行器':responsibility='控制端受理接入验证，隔离运行端实现生命周期、对象协议、采集与清理；验证记录经资产管理公开Port保存'
                pnode.replace_with(fragment('<p data-module-responsibility="'+E(responsibility)+'"><strong>职责与进程：</strong>'+E(responsibility)+'；'+E(mapping['module_runtimes'][m['module']])+'。计算插件、Worker和纯函数库的独立运行位置见组件说明。</p>')[0])
                continue
            for prefix,replacement in replacements.items():
                if t.startswith(prefix):pnode.replace_with(fragment(replacement)[0]);break
        after(card.summary,'<p class="architecture-module-reference"><strong>承接组件：</strong>'+'、'.join(component_link(c,'overview.html') for c in components if m['module'] in c['modules'])+'</p>')
    # The old appendices must not promise an unregistered asynchronous compiler job.
    for n in s.find_all(string=True):
        if n.parent.name in ('script','style'):continue
        v=str(n).replace('control 可运行异步编译作业','control按已有命令调用纯编译规则').replace('control可运行异步编译作业','control按已有命令调用纯编译规则')
        if v!=str(n):n.replace_with(v)
    p.write_text(str(s))


def sync_module_references():
    for m in modules:
        cs=[c for c in components if m['module'] in c['modules']]
        m['architecture_components']=[c['id'] for c in cs]
        m['product_modules']=sorted({p for c in cs for p in c['products']})
        m['owned_tables']=[t['name'] for t in owned[m['module']]]
    (D/'code-framework/modules.json').write_text(json.dumps(modules,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    overview();detailed();sync_module_references()
    print('Rendered 24 architecture components, 15 product routes, 16 module owners and 12 object scenarios.')
