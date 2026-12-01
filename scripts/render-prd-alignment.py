"""Publish reviewable source/FR/general-rule traceability without source downloads."""
import html,json
from pathlib import Path
from bs4 import BeautifulSoup
R=Path(__file__).resolve().parents[1];D=R/'docs/development-baseline';SITE=R/'dist/design'
E=html.escape;read=lambda p:json.loads(p.read_text())
fr=read(D/'prd-alignment-fr.json');general=read(D/'prd-alignment-general.json')
def table(heads,rows):
    return '<div class="table-wrap"><table><thead><tr>'+''.join('<th scope="col">'+E(x)+'</th>' for x in heads)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+x+'</td>' for x in row)+'</tr>' for row in rows)+'</tbody></table></div>'
def link(ids,prefix):
    return ' · '.join('<a href="'+('index.html#iface-'+E(x.replace('.','-')) if prefix=='index.html#http-' and not x.startswith('op') else prefix+E(x))+'">'+E(x)+'</a>' for x in ids)
def design_links(xs,anchor_key='anchor'):
    return ' · '.join('<a href="'+E(Path(x['file']).name)+'#'+E(x[anchor_key])+'">'+E(Path(x['file']).name+' #'+x[anchor_key])+'</a>' for x in xs if x['file'].endswith('.html'))
body='<section id="prd-full-alignment"><h2>主PRD全文覆盖与逐条对齐</h2>'
body+='<p>本次读取的是当前主PRD V1.3（正文日期2026-11-21）：§1—14正文和表格全部读完，并实看§4、§5、§8、§12关键流程与架构图。主代理保存逐章实读转述，两位原评审者基于同一记录独立核对设计，第三轮内修改并交叉复核。记录是阅读证据，不是原文全文导出；外链专项分册没有被冒称本次全部重读。</p>'
body+='<p>需求编号采用主PRD当前的15个产品模块、32项F总览、88项FR、8项M和20项AC。正文之外的'+str(len(general['rules']))+'条来源分句索引用于定位规则与设计，不另造'+str(len(general['rules']))+'项独立验收需求。这里的覆盖结论只针对开发设计；正式运行验收由工作包提交真实证据。</p>'
body+='<h3 id="prd-source-coverage">逐章来源覆盖</h3>'
chapters=[]
for c in general['chapters']:
    chapters.append([E('§'+c['section']+' '+(c.get('title') or '').split(' ',1)[-1]),E(c['source_status']),str(len(c['rule_ids']))+'条索引',E(c['review_status'])])
chapters.insert(5,['§6 P01—P15详细功能','全部88条FR逐行实读','88项FR',E(fr['status'])])
body+=table(['章节','读取证据','追踪粒度','复核状态'],chapters)
body+='<h3 id="prd-source-decisions">源内差异与适用口径</h3>'+table(['差异','本设计采用的可执行规则'],[
    ['C01：§3.2末句两个对象与同章/§10.2三个对象不一致','G1按§3.1、§3.2主体、§3.4及M01一致的三个独立对象验收：车载Agent、OfficeAgent PDF、RAG；另包含不依赖P06的独立人评。不同版本或内部成员不重复计对象。'],
    ['C02：B0准备窗口与G0评审日期','B0准备窗口至2026-11-20；§11.5列G0评审11月30日。窗口与评审日分别记录，日期已到不证明G0通过；各未就绪项仅阻断依赖它的正式节点。'],
    ['历史变更记录与现行条款','现行32项F总览、六步任务配置、88项FR与本版验收条款优先；§14中的旧29项/五步作为历史说明。原始来源集中在本页统一入口。']])
body+='<h3 id="prd-fr-matrix">88项FR：规则—合同—数据责任—工作包—验收</h3>'
for p in range(1,16):
    pid=f'P{p:02}';rows=[r for r in fr['requirements'] if r['product']==pid]
    body+='<details><summary>'+pid+' · '+str(len(rows))+'项FR</summary>'
    for r in rows:
        body+='<article id="prd-'+E(r['id'])+'"><h4>'+E(r['id'])+' · '+E(r['delivery_phase'])+'</h4><p>'+E(r['summary'])+'</p>'
        body+=table(['设计与合同','数据与唯一写入责任','实现 / 验收','覆盖结论'],[[
            design_links(r['design'])+'<br>'+link([x['id'] for x in r['interfaces']],'index.html#http-'),
            '<br>'.join(E(x['name']+' → '+x['unique_writer']) for x in r['tables']),
            link(r['work_packages']['primary'],'tasks.html#')+'<br>'+E(r['acceptance']['criteria'])+'<br>'+E('、'.join(r['acceptance']['ids'])),
            E(r['assessment'])+'<br>'+E('、'.join(r['findings']) or '本轮未发现开发设计阻塞')]])
        body+='<p><small>来源：'+E(r['source']['section'])+'，实读记录第'+str(r['source']['line'])+'行；实现验收尚须执行。</small></p></article>'
    body+='</details>'
body+='<h3 id="prd-general-matrix">范围、角色、流程、交互与验收的逐项索引</h3>'
for c in general['chapters']:
    ids=set(c['rule_ids']);rows=[r for r in general['rules'] if r['id'] in ids]
    body+='<details><summary>§'+E(c['section'])+' · '+E(c['title'] or '')+' · '+str(len(rows))+'条索引</summary>'
    body+=table(['来源及适用规则','设计 / 接口','工作包 / 验收','状态'],[[
        '<span id="prd-'+E(r['id'])+'"></span>'+E(r['id']+' · '+r['source']['rule_label'])+'<br>'+E(r['source']['summary']),
        design_links(r['design_refs'],'anchor_or_lines')+'<br>'+link(r['api_ids'],'index.html#http-'),
        link(r['work_packages'],'tasks.html#')+'<br>'+E('；'.join(r['acceptance']['criteria'])),
        E(r['status'])+'<br>'+E('、'.join(r['finding_ids']))] for r in rows])
    body+='</details>'
body+='<h3 id="prd-repair-log">全文核对新增缺口与关闭证据</h3>'
body+=table(['意见','问题 / 修订','关闭状态'],[[E(x['id']),E(x.get('title',''))+'<br>'+E(str(x.get('repair',x.get('resolution',x.get('repair_refs',''))))),E(x['status'])] for x in fr['findings']+general['findings']])
body+='<h3 id="prd-source-links">统一来源入口</h3><p>主依据：<a href="https://baic.feishu.cn/wiki/OArywTAxRijN7HkSBPwcjmAmnYd">北汽研究院AI评测平台主PRD V1.3</a>。阅读记录、两份逐项矩阵、两位评审者报告和机器合同随本版仓库保留；网页提供直接阅读的规则、完整合同与追踪表。</p></section>'
soup=BeautifulSoup((SITE/'review.html').read_text(),'html.parser')
old=soup.find(id='prd-full-alignment')
if old:old.decompose()
target=soup.find(id='historical-review')
fragment=BeautifulSoup(body,'html.parser').section
if target:target.insert_before(fragment)
else:soup.main.append(fragment)
(SITE/'review.html').write_text(str(soup))
print('Rendered 88 FR and '+str(len(general['rules']))+' source-rule index rows, source decisions and closure evidence.')
