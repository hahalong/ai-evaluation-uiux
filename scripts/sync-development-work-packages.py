"""Attach the reviewed contract/frontend/FR scope to its implementation work package."""
import html,json
from pathlib import Path
from bs4 import BeautifulSoup
R=Path(__file__).resolve().parents[1];D=R/'docs/development-baseline'
read=lambda p:json.loads(p.read_text());E=html.escape
tasks=read(D/'tasks/tasks.json');by={x['id']:x for x in tasks}
extras={
 'WP-05':['B0建立监控骨架；B1完成告警规则、产生、认领、处置关闭与审计；未提供处置依据不能标已恢复。',
          'egress.blocked和alert.raised沿独立事实事件进入已登记审计消费者，重放不重复告警或审计。'],
 'WP-06':['B1保留材料用途、同源组与披露历史；复制或改标签不能恢复已披露材料的盲态，封存留出不能作为调参输入。',
          'B2任务类型目录使用pipeline的TASK_TYPE子型，发布描述≠路径就绪；缺执行/记录/指标/环境能力时返回明确缺口，不伪装可执行。'],
 'WP-07':['文件、工作簿或粘贴先预览；确认sheet、表头与映射后才提交候选导入，预览不创建资产或正式评测记录。',
          '已有RECORD导入保持独立来源与mapping合同，不被资产预览字段阻塞；重复提交不重复行，坏行隔离并给原始位置。'],
 'WP-14':['需求来源与精确修订可回读；同来源修订异内容冲突；业务负责人确认目标标准，评测代录不能代签。',
          '需求变更形成新修订并使适用确认失效；已冻结方案、历史运行和验收保留原引用。'],
 'WP-18':['重评分固定已有材料和新评分规格，新增结果轮次与快照；不得重跑对象、覆盖历史快照或改变原报告。'],
 'WP-19':['格式变化替代完整校准须保存前后评分器版本、原资格、独立质量审核与等价验证证据；语义/模型/判据变更不可豁免。'],
 'WP-20':['正式首轮保持双盲；转派更换获准处理人但不转移他人草稿，旧主体不得提交。',
          '锁定后更正建立前轮引用及原因；并发更正不能形成两个后继或覆盖旧意见、快照和报告。'],
 'WP-22':['分享绑定固定报告/快照与接收范围，过期或撤回后再次读取拒绝；分享不授予原项目广泛权限。'],
 'WP-23':['交付和收讫回执分别留痕，网络超时先查询原交付；外部收讫、报告生成和业务验收不能互相替代。'],
 'WP-31':['订阅先验证依赖、授权和预算再显式启用；停用停止新触发，在途任务按原规则核查，不能把配置创建当已启用。',
          '诊断由有权人按产品、需求、数据、评分、平台五类确认事实依据和责任；外部缺陷状态独立同步。'],
 'WP-32':['建议可拒绝或取消并留原因与版本；迟到生成结果不复活取消建议，建议决定不能取消或批准正式run。'],
 'WP-45':['B1用量/费用读取、固定价格版本有效期/精度/舍入及补价由本包交付；无费率金额为空，保留原始数量和用途。',
          '补价追加计价修订、不改原用量；历史金额可追溯价格版本，供应商结算/预算预留扩展由B2 WP-26交付。'],
}
for id,criteria in extras.items():
    for criterion in criteria:
        if criterion not in by[id]['acceptance']:by[id]['acceptance'].append(criterion)
by['WP-05']['delivery_slices']=[{'phase':'B0','scope':'日志、指标、追踪与告警基础框架','status':'未开始'},
    {'phase':'B1','scope':'基础告警规则、认领、处置关闭与审计闭环（op142–145）','status':'未开始'}]
by['WP-06']['delivery_slices'][1]['scope']='五类治理主标签、用途/披露历史、同源组隔离、任务类型目录与适用性检查；不改变B1材料隔离要求'
by['WP-01']['acceptance']=[x for x in by['WP-01']['acceptance'] if '细化 FR 的待核实来源' not in x]
criterion='接收已核验的主PRD §1–14、32项F、88项FR、8项M和20项AC设计追踪；实施时逐项补真实验收证据，设计覆盖不等于功能已通过。'
if criterion not in by['WP-01']['acceptance']:by['WP-01']['acceptance'].append(criterion)
for t in tasks:t['api_ids']=[i for i in t['api_ids'] if i!='op043']
by['WP-45']['api_ids'].append('op043')
if 'op043' not in by['WP-26']['uses_api_ids']:by['WP-26']['uses_api_ids'].append('op043')
front=read(D/'frontend-architecture.json');fr=read(D/'prd-alignment-fr.json')
for t in tasks:
    t['api_ids'].sort()
    t['frontend_deliverables']=[{'id':x['id'],'name':x['name'],'path':x['path']} for x in front['features']+front.get('secondary_views',[])+front.get('domain_components',[]) if t['id'] in x['work_packages']]
    t['primary_fr_ids']=[x['id'] for x in fr['requirements'] if t['id'] in x['work_packages']['primary']]
    t['effort_assumption']='原工时仅作估算参考；本轮新增合同、前端与验收切片已明确交付范围，开工排期前由具名负责人更新实现和验证工时，不以旧数承诺日期。'
(D/'tasks/tasks.json').write_text(json.dumps(tasks,ensure_ascii=False,indent=2)+'\n')

soup=BeautifulSoup((R/'dist/design/tasks.html').read_text(),'html.parser')
for t in tasks:
    row=soup.find(id=t['id']);assert row is not None,t['id']
    row['data-phase']=t['phase'];row['data-module']=t['module']
    cells=row.find_all('td',recursive=False);detail=cells[-1].find('details');assert detail
    value='<summary>范围、验收及交付</summary><p><b>范围：</b>'+E(t['scope'])+'</p>'
    value+='<ol>'+''.join('<li>'+E(x)+'</li>' for x in t['acceptance'])+'</ol>'
    if t.get('delivery_slices'):value+='<p><b>分批交付：</b></p><ul>'+''.join('<li>'+E(x['phase']+'：'+x['scope']+'（'+x['status']+'）')+'</li>' for x in t['delivery_slices'])+'</ul>'
    for label,ids in [('主实现接口',t['api_ids']),('调用合同',t['uses_api_ids'])]:
        value+='<p><b>'+label+'：</b>'+(' · '.join('<a href="index.html#http-'+id+'">'+id+'</a>' for id in ids) or '按本包公开Port依赖')+'</p>'
    value+='<p><b>前端交付：</b>'+('、'.join(E(x['id']+' '+x['name']) for x in t['frontend_deliverables']) or '无独立业务页面；按调用合同交付支撑能力')+'</p>'
    value+='<p><b>细化需求：</b>'+('、'.join('<a href="review.html#prd-'+x+'">'+x+'</a>' for x in t['primary_fr_ids']) or '公共基础支撑，见F/AC追踪')+'</p>'
    for label,key in [('主责需求','primary_requirement_ids'),('支持需求','supporting_requirement_ids'),('开发进入条件','entry_conditions'),('正式节点条件','formal_gates')]:value+='<p><b>'+label+'：</b>'+E('；'.join(t[key]))+'</p>'
    value+='<p><b>验收依据：</b>'+E(t['basis'])+'</p><p><b>验证：</b>'+E(t['verification'])+'</p>'
    value+='<p><b>交付仓库：</b>'+E('、'.join(t['target_repositories']))+'；结构见<a href="overview.html#section-65">每仓库文本目录树</a></p>'
    if t.get('repository_deliverables'):
        value+='<ul>'+''.join('<li>'+E(repo+'：'+'；'.join(items))+'</li>'
                             for repo,items in t['repository_deliverables'].items())+'</ul>'
    value+='<p><b>实现位置：</b></p><ul>'+''.join('<li><code>'+E(path)+'</code></li>' for path in t['files'])+'</ul>'
    detail.clear()
    for n in list(BeautifulSoup(value,'html.parser').contents):detail.append(n)
(R/'dist/design/tasks.html').write_text(str(soup))
print('Synchronized 46 work packages with frontend, FR, additional contract ownership and acceptance slices.')
