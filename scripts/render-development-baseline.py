"""Render the reviewed rules and canonical contracts into the existing reading site.
Run with requirements-development-docs.txt. Existing diagrams, anchors and search remain.
"""
import hashlib, html, json, re
from pathlib import Path
from bs4 import BeautifulSoup
import markdown
R=Path(__file__).resolve().parents[1];D=R/'docs/development-baseline';SITE=R/'dist/design'
E=html.escape
RELEASED=(D/'release-decision.json').exists() and json.loads((D/'release-decision.json').read_text()).get('release_ready') is True
LABEL='开发基线' if RELEASED else '第三轮复核中'
STATUS='主PRD全文对齐与三方评审完成' if RELEASED else '主PRD已全文读取，逐条修订正在交叉复核'
def read(p):return json.loads(p.read_text())
def md(s):return markdown.markdown(s,extensions=['tables','fenced_code'])
def dump(x):return '<pre><code>'+E(json.dumps(x,ensure_ascii=False,indent=2))+'</code></pre>'
def table(headers,rows):
    return '<div class="table-wrap"><table><thead><tr>'+''.join('<th scope="col">'+E(h)+'</th>' for h in headers)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+c+'</td>' for c in row)+'</tr>' for row in rows)+'</tbody></table></div>'
def textval(x):return E(x if isinstance(x,str) else json.dumps(x,ensure_ascii=False))
def details(id,title,content):return '<details id="'+E(id)+'"><summary>'+E(title)+'</summary>'+content+'</details>'
def nodes(s):return list(BeautifulSoup(s,'html.parser').contents)
def insert_after(node,content):
    for x in reversed(nodes(content)):node.insert_after(x)
def replace_body(soup,id,body):
    h=soup.find(id=id)
    if h is None:raise ValueError('Missing heading '+id)
    for c in list(h.next_siblings):
        if getattr(c,'name',None) in ('h1','h2','h3','footer','script'):break
        c.extract()
    insert_after(h,body)
def typ(s):
    if '$ref' in s:return s['$ref'].split('/')[-1]
    if 'const' in s:return 'const '+str(s['const'])
    if 'enum' in s:return ' | '.join(map(str,s['enum']))
    if 'oneOf' in s:return 'oneOf('+', '.join(typ(x) for x in s['oneOf'])+')'
    if 'anyOf' in s:return 'anyOf('+', '.join(typ(x) for x in s['anyOf'])+')'
    t=s.get('type','结构约束')
    if t=='array':return typ(s.get('items',{}))+'[]'
    return str(t)
def schema_fields(schema):
    out='<p>'+E(schema.get('description','完整约束如下；条件必填及联合分支以完整Schema为准。'))+'</p>'
    if 'enum' in schema:out+='<p><strong>允许值：</strong>'+E('、'.join(map(str,schema['enum'])))+'</p>'
    if 'const' in schema:out+='<p><strong>固定值：</strong>'+E(str(schema['const']))+'</p>'
    props=schema.get('properties',{})
    if props:
        out+=table(['字段','类型','必填','约束/说明'],[[E(k),E(typ(v)),'是' if k in schema.get('required',[]) else '否',E(v.get('description',''))+'<br>'+E(json.dumps({a:b for a,b in v.items() if a not in ('description','type')},ensure_ascii=False))] for k,v in props.items()])
    out+='<details><summary>完整 JSON Schema</summary>'+dump(schema)+'</details>'
    return out

def render_index():
    p=SITE/'index.html';s=BeautifulSoup(p.read_text(),'html.parser')
    old={d.summary.get_text(' ',strip=True):d.get('id') for d in s.select('main > details[id]') if d.summary}
    interface_nodes=[]
    # The filter initializes immediately; its table must already exist in the DOM.
    for identifier in ['iface-product-style','interface-directory','iface-script']:
        node=s.find(id=identifier)
        if node:interface_nodes.append(node.extract())
    parts=re.split(r'<!-- section:([^ ]+) -->', (D/'rules.md').read_text())
    for i in range(1,len(parts),2):replace_body(s,parts[i],md(parts[i+1]))
    for n in interface_nodes:s.find(id='s16').insert_before(n)
    for n in s.select('#scope-convergence'):n.decompose()
    insert_after(s.find(id='s4'),'<p id="scope-convergence">本期交付 S1：由用户或授权集成受理，平台编排所选路径，AI 在获准范围提供建议。S2 自主编排须在 S1 验收后另行立项。对象自身业务流程、训练/构建/量化/编译、车端工程验收、缺陷关闭和外部发布批准由原系统责任人执行，平台保存关联证据与评测结论。批次 B1/B2/B3 与优先级 P0/P1/P2 分别记录。</p>')
    ops=read(D/'contracts/api-catalog.json');api=read(D/'contracts/openapi.json')
    out='<p>以下合同与版本控制的 OpenAPI 同源，含真实响应码、身份、请求、查询及响应结构。认证/幂等总规则见 §3；每个异步命令的完成条件见 §18.5。</p>'
    for op in ops:
        id=old.get(op['id']+' '+op['title'],'s'+str(103+int(op['id'][2:])) if int(op['id'][2:])<=108 else 'api-'+op['id'])
        operation=api['paths'][op['path']][op['method'].lower()]
        b='<span id="http-'+op['id']+'"></span><p><code>'+E(op['method']+' '+op['path'])+'</code> · 责任：'+E(op['module'])+' · 身份：'+E(op['auth'])+' · 异步：'+('是' if op['async_'] else '否')+'</p><p>'+E(op['behavior'])+'</p>'
        for label,key in [('请求','request'),('响应','response')]:
            name=op.get(key)
            if name:b+='<p>'+label+'：<a href="#schema-'+E(name)+'">'+E(name)+'</a></p>'
        b+=details('operation-spec-'+op['id'],'完整 OpenAPI 操作合同',dump(operation))
        out+=details(id,op['id']+' '+op['title'],b)
    replace_body(s,'s103',out)
    schemas=api['components']['schemas'];out='<p>全部 '+str(len(schemas))+' 个 Schema 与 HTTP 合同同源；下列可读表保留完整 JSON 条件约束。字段缺省不等于零；草稿与正式配置分型。</p>'
    states=read(D/'contracts/states.json')
    out+='<section id="state-dictionary"><h4>同源状态字典</h4>'+table(['状态线','持久或派生字段','允许值','规则'],[[E(k),E(v.get('public_field',v['table']+'.'+v['column'])),E('、'.join(v['values'])),E(v.get('rule','由所属领域允许命令和材料屏障推进；不以其他状态线替代。'))] for k,v in states.items()])+'</section>'
    for name,schema in schemas.items():
        id=old.get(name,'definition-'+name)
        out+=details(id,name,'<span id="schema-'+E(name)+'"></span>'+schema_fields(schema))
    replace_body(s,'s212',out)
    db=read(D/'database/catalog.json')
    out='<p>'+str(len(db))+' 张表。通用字段及精确约束见末尾完整 DDL；下面逐表列所属模块、业务字段、唯一及检查约束。不可变事实以追加更正处理，执行 Worker 无主库角色。</p>'
    for t in db:
        b='<span id="db-'+t['name'].replace('.','-')+'"></span><p>责任：'+E(t['owner'])+'。'+E(t['description'])+'</p><p>'+('不可变；只追加修订。' if t['immutable'] else '可变投影；按CAS/允许状态转换更新。')+'</p>'
        b+='<p>唯一约束：'+textval(t['unique'])+'；检查：'+textval(t['checks'])+'</p>'
        b+=table(['字段','SQL类型','可空','关联','含义'],[[E(c['name']),E(c['type']),'是' if c['nullable'] else '否',textval(c.get('ref') or '—'),E(c['description'])] for c in t['columns']])
        out+=details(old.get(t['name'],'table-'+t['name'].replace('.','-')),t['name'],b)
    out+=details('database-ddl','完整目标 DDL（待目标库迁移验证）','<pre><code>'+E((D/'database/schema.sql').read_text())+'</code></pre>')
    replace_body(s,'s299',out)
    registry=read(D/'contracts/operation-registry.json');routes=read(D/'contracts/work-routing.json')
    h=s.find(id='s75');last=h
    for c in h.next_siblings:
        if getattr(c,'name',None) in ('h2','h3'):break
        last=c
    insert_after(last,'<h4 id="operation-owner-registry">异步命令注册表</h4>'+table(['命令/入口','唯一领域 owner','SUCCEEDED 条件','查询主体'],[[E(c['command_type'])+'<br>'+E('、'.join(c['operation_ids']) or '内部评分命令'),E(c['owner_kind']),E(c['completion_condition']),E(c['query_subject'])] for c in registry['commands']])+'<h4 id="work-completion-routing">Worker 完成路由</h4>'+table(['kind','责任/owner','完成 Port','唯一消费者/队列'],[[E(r['kind']),E(r['module'])+'<br>'+E(r['owner_kind']),E(r['completion_port']),E(r['consumer_name'])+'<br>'+E(r['queue'])] for r in routes['routes']]))
    events=read(D/'contracts/event-contracts.json');event_schema=read(D/'contracts/events.schema.json')
    out='<p>直接 Port 的提供方、输入输出及调用链见<a href="#interface-directory">统一接口目录</a>；事件信封与所有分支由以下 EventEnvelope/2.0 唯一定义。每个语义消费者独立队列和 Inbox。参考事务见 §4.3/§18.6，工作完成表见 §18.5。</p>'
    for ev in events:
        title=ev['routing_group']+' '+ev['type']; key=next((k for k in old if k.startswith(ev['routing_group']+' ')),None)
        out+=details(old.get(key,'event-'+ev['routing_group']),title,'<p>生产：'+E(ev['producer'])+'；消费：'+E(ev['consumers'])+'。'+E(ev['semantics'])+'</p>'+dump(ev))
    out+=details('event-schema','完整事件信封及 payload Schema',dump(event_schema))
    out+=details('plugin-protocol','平台插件封装协议（执行/评分）','<p>平台方法是封装合同，不宣称第三方具有同名 SDK。所有实现必须通过资格后固定 build_digest；未支持的动作显式返回能力缺口，取消 ACK 不是清理完成，未知副作用先核查。</p>'+dump(read(R/'docs/interface-directory/plugin-contracts.schema.json')))
    replace_body(s,'s400',out)
    trace=read(D/'traceability.json')
    out='<p>'+E(trace['coverage']['fine_grained_fr_status'])+'</p>'
    out+=table(['总览需求/批次','场景主责','基础支持','阶段验收','规则与验收判据'],[[E(t['id']+' '+t['name'])+'<br>'+E(t['phase']),E('、'.join(t['primary_work_packages'])),E('、'.join(t['supporting_work_packages'])),E('、'.join(t['acceptance_work_packages']))+'<br>'+E('、'.join(t['acceptance_ids'])),''.join('<a href="#'+E(a)+'">'+E(a)+'</a> ' for a in t['design_anchors'])+'<br>'+E('；'.join(t['acceptance_criteria']))+'<br><small>'+E(t['evidence_status'])+'</small>'] for t in trace['requirements']])
    replace_body(s,'s416',out)
    s.h1.string='AI评测平台详细设计说明书 V1.3 '+LABEL
    s.title.string='AI评测平台详细设计说明书 V1.3 '+LABEL
    for id,new in [('s68','16. 同源合同与验证边界'),('s69','17. 本轮修订及历史追踪'),('s84','18.14 试评、人工作业和核查入口')]:
        if s.find(id=id):s.find(id=id).string=new
    replace_body(s,'s69',md('本版以 2026-12-01 三方评审形成的缺陷清单修订，正文、机器合同、数据库和工作包一起验证。当前意见关闭与验证边界见[评审记录](review.html#convergence-review)；2026-11-24 的两轮修订作为历史记录，不作为本轮验证结论。'))
    replace_body(s,'s67',md('12 组真实输入就绪项及其责任、阻断节点保留在[澄清与评审](review.html)。本轮原 IF-Q01—08 已由技术设计裁定，见[接口裁定表](#interface-open-questions)。真实对象、人员、批准阈值、设备窗口、企业端点和费率只阻断依赖它们的正式节点；合同与基础能力可先实现。'))
    for x in s.find_all(string=True):
        if x.parent.name in ('script','style','code'):continue
        v=str(x)
        for a,b in [('AI评测平台 · 两轮评审修订','AI评测平台 · V1.3 候选稿'),('离线阅读','在线阅读'),('文档状态：评审稿｜日期：2026-11-24','文档状态：候选稿；主PRD全量对齐待完成｜日期：2026-12-01'),('本说明书承接概要设计 V2.4','本说明书承接概要设计 V2.5'),('manifest/unit/metric/round/material_hash/config_hash','flow/manifest/unit/metric/round/material_hash/config_hash'),('(manifest_id,selection_hash)','(flow_id,selection_hash)'),('最新正式运行','最新正式流程'),('该运行在截止时','该流程在截止时')]:v=v.replace(a,b)
        v=v.replace('文档状态：候选稿；主PRD全量对齐待完成｜日期：2026-12-01','文档状态：'+LABEL+'；'+STATUS+'｜日期：2026-12-02').replace('AI评测平台 · V1.3 候选稿','AI评测平台 · V1.3 '+LABEL)
        v=re.sub(r'文档状态：[^｜]*｜日期：2026-12-0[12]', '文档状态：'+LABEL+'；'+STATUS+'｜日期：2026-12-02', v)
        for previous_label in ['候选稿','第三轮复核中','开发基线']:
            v=v.replace('AI评测平台 · V1.3 '+previous_label,'AI评测平台 · V1.3 '+LABEL)
        if '主PRD文字规则已续读核对' in v:v='接口、数据、事务、前端、代码框架及部署的一体化设计。三方评审来源覆盖、已定合同及实际环境进入条件分别记录。'
        v=v.replace('新需求可以先保存目标，object_version_id在准备阶段允许为空，冻结前必须明确。','新需求可先保存目标，对象在准备阶段允许为空。FORMAL_SCORE、AUTO/MANUAL实际采集、或REFERENCE_LOCK且reference_material_origin=OBJECT_EXECUTION时，冻结前必须固定对象与策略。纯REFERENCE_PREPARATION加EXISTING_RECORDS按精确参考候选、样本及人评协议冻结，不虚构对象。')
        v=v.replace('有效配置内固定对象、材料、资产、逐指标评分、统计、资源与参数','有效配置内固定所选用途适用的材料、资产、评分、统计、资源与参数；对象及ObjectStrategy按§4.4条件必填，纯参考准备不强制对象')
        v=v.replace('验证ObjectStrategy判别联合、19类引用Schema','按§4.4适用条件验证ObjectStrategy判别联合及19类引用Schema')
        v=v.replace('预检只读检查：字段、精确版本、发布状态、对象接入资格','预检只读检查：字段、精确版本、适用发布状态（REFERENCE_LOCK的reference_candidate_ref是本次待发布目标，允许候选状态；其他输入仍按适用规则验证）、对象接入资格')
        if v!=str(x):x.replace_with(v)
    p.write_text(str(s))

def standalone(title,body,current):
    style='body{margin:0;background:#f3f6fa;color:#19354c;font:16px/1.8 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}main{max-width:1200px;margin:auto;padding:28px 24px 70px}h1{font-size:32px}h2{font-size:25px;margin-top:42px}a{color:#126298}table{border-collapse:collapse;width:100%;background:white}th,td{border:1px solid #d7e3eb;padding:12px;text-align:left;vertical-align:top}pre{overflow:auto;background:#eef3f7;padding:16px}code{overflow-wrap:anywhere}nav{display:flex;gap:16px;flex-wrap:wrap;border-bottom:1px solid #d7e3eb;padding-bottom:16px}.table-wrap{overflow:auto}details{margin:16px 0;padding:16px;background:white;border:1px solid #d7e3eb;border-radius:8px}summary{cursor:pointer;font-weight:600}.baseline-banner{padding:14px 18px;border-left:4px solid #277ba8;background:#e5f0f7}a:focus-visible,summary:focus-visible{outline:3px solid #277ba8;outline-offset:4px}@media(max-width:650px){main{padding:16px}h1{font-size:27px}table{min-width:680px}}'
    return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+E(title)+'</title><style>'+style+'</style></head><body><main>'+nav(current)+body+'</main></body></html>'
def nav(current):
    pages=[('documents.html','文档中心'),('development.html','平台开发说明'),('overview.html','概要设计'),('index.html','详细设计'),('tasks.html','开发工作包'),('review.html','澄清与评审'),('engineering.html','工程规范')]
    return '<nav class="doc-site-nav" aria-label="设计文档导航">'+''.join('<a href="'+p+'"'+(' aria-current="page"' if p==current else '')+'>'+label+'</a>' for p,label in pages)+'</nav>'
def render_review():
    p=SITE/'review.html';s=BeautifulSoup(p.read_text(),'html.parser')
    current=s.find(id='convergence-review')
    if current:current.decompose()
    if not s.find(id='historical-review'):
        old=s.new_tag('details',id='historical-review');summary=s.new_tag('summary');summary.string='历史：2026-11-24 评审与仍适用的环境就绪项';old.append(summary)
        for c in list(s.main.contents):
            if getattr(c,'name',None) in ('nav','header','script'):continue
            old.append(c.extract())
        s.main.append(old)
    fragment='<section id="convergence-review">'+md((D/'review.md').read_text())+'</section>'
    old=s.find(id='historical-review');old.insert_before(nodes(fragment)[0])
    s.title.string='AI评测平台 V1.3 三方评审与澄清'
    if s.h1:s.h1.string='AI评测平台 V1.3 三方评审与澄清'
    p.write_text(str(s))
def integrate_pages():
    for page in ['index.html','overview.html','tasks.html','review.html','engineering.html','documents.html']:
        p=SITE/page;s=BeautifulSoup(p.read_text(),'html.parser')
        for n in s.select('.doc-site-nav'):n.replace_with(nodes(nav(page))[0])
        for n in s.select('.baseline-banner'):n.decompose()
        if page!='documents.html':
            h=s.main.find('nav') or s.main.find('h1')
            insert_after(h,'<p class="baseline-banner"><strong>V1.3 '+LABEL+'：'+STATUS+'</strong> · <a href="development.html">平台项目范围、研发流程与验收</a> · <a href="review.html#convergence-review">三方评审记录</a></p>')
        else:
            s.header.p.string='V1.3 '+LABEL+' · '+STATUS+' · 2026-12-02'
            grid=s.select_one('.grid');old=grid.find('a',href='development.html')
            if old:old.decompose()
            grid.insert(0,nodes('<a class="card" href="development.html"><span>V1.3 '+LABEL+' · 平台建设入口</span><h2>平台项目开发与交付</h2><p>平台建设范围、团队分工、研发交付流程和平台验收；附平台需支持的对象评测业务流程。</p><b>打开文档 →</b></a>')[0])
            for a in grid.find_all('a',class_='card'):
                versions={'overview.html':'V2.5','index.html':'V1.3','tasks.html':'V1.3','review.html':'V1.3','engineering.html':'V1.3'}
                if a.get('href') in versions:a.span.string=versions[a['href']]+' · 2026-12-02'
                if a.get('href')=='review.html':a.p.string='本轮三方意见、修订和交叉复核，以及真实环境就绪条件。'
                if a.get('href')=='tasks.html':
                    a.h2.string='平台开发工作包';a.p.string='平台建设批次、研发责任、实施依赖、交付物与平台功能验收要求。'
        if page=='tasks.html':
            for n in s.select('#task-project-scope'):n.decompose()
            insert_after(s.main.find('h1'),'<p id="task-project-scope">本页 WP 表示建设 AI 评测平台的研发工作包。各包的验收条目检查平台功能与交付物；条目中的对象评测任务、方案冻结和报告验收是待验证的系统业务行为。被测对象的质量结论不代表平台项目验收结论。</p>')
        if page in ['overview.html','engineering.html']:
            for x in s.find_all(string=True):
                if x.parent.name in ('script','style','code'):continue
                v=str(x).replace('V2.4','V2.5').replace('详细设计 V1.2','详细设计 V1.3').replace('开发任务 V1.2','开发任务 V1.3')
                if page=='engineering.html':v=v.replace('V1.1 · 2026-12-01','V1.3 · 2026-12-02').replace('V1.2 · 2026-12-01','V1.3 · 2026-12-02')
                if '2026-11-23 · 评测框架' in v:v='2026-12-01 · 三方评审修订 · 开发架构基线'
                v=v.replace('AUTO_SCORE、REPORT','SCORE、REPORT').replace('enqueue(AUTO_SCORE)','enqueue(SCORE)').replace('IMPORT / VALIDATION / CALIBRATION / EXECUTE / AUTO_SCORE / REPORT','IMPORT / VALIDATION / PILOT / CALIBRATION / SCORE / REPORT / EXECUTE')
                if v!=str(x):x.replace_with(v)
        if page=='overview.html':
            inventory=read(R/'docs/interface-directory/inventory.json')
            fixed={'CT09','CT22','CT25','CT26','CT29','CT31','CT34','CT35','CT45'}
            for tr in s.find_all('tr'):
                cells=tr.find_all(['td','th'],recursive=False)
                if len(cells)<6 or cells[0].get_text(strip=True) not in fixed:continue
                group=cells[0].get_text(strip=True)
                items=[r for r in inventory['rows'] if r['id'].startswith(group+'.')]
                values=[None,'；'.join('、'.join(r['callers'])+' → '+'、'.join(r['providers']) for r in items),'；'.join(dict.fromkeys(r['mode'] for r in items)),'；'.join(r['operation'] for r in items),'；'.join(r['inputs']+' → '+r['outputs'] for r in items),'单一方法/提供方逐项明确；当前授权、精确版本与用途校验。以详细设计接口裁定及逐字段合同实施。']
                for i in range(1,6):cells[i].clear();cells[i].append(values[i])
        p.write_text(str(s))
    guide=md((D/'development.md').read_text())
    guide=re.sub(r'<table>', '<div class="table-wrap"><table>',guide).replace('</table>','</table></div>')
    (SITE/'development.html').write_text(standalone('AI评测平台项目开发与交付说明 V1.3（'+LABEL+'）',guide,'development.html'))

if __name__=='__main__':
    import runpy
    runpy.run_path(str(R/'scripts/sync-development-work-packages.py'), run_name='__main__')
    render_index();render_review();integrate_pages()
    runpy.run_path(str(R/'scripts/render-architecture-mapping.py'), run_name='__main__')
    runpy.run_path(str(R/'scripts/render-system-architecture.py'), run_name='__main__')
    runpy.run_path(str(R/'scripts/render-prd-alignment.py'), run_name='__main__')
    runpy.run_path(str(R/'scripts/refine-document-reading.py'), run_name='__main__')
    print('Rendered reviewed rules, HTTP, schemas, states, database, events, traceability and development entry.')
