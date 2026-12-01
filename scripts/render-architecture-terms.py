"""Publish the architecture-driver glossary from its single editable source."""
from pathlib import Path
import hashlib,html,json,re
R=Path(__file__).resolve().parents[1]
source=R/'docs/architecture-terms/terms.json'
data=json.loads(source.read_text())
p=R/'dist/design/overview.html'
s=p.read_text()
E=html.escape

def block(text,key,content,before):
 a=f'<!-- {key}:start -->';b=f'<!-- {key}:end -->';v=a+content+b
 if a in text:return re.sub(re.escape(a)+'.*?'+re.escape(b),lambda _:v,text,flags=re.S)
 assert before in text,before
 return text.replace(before,v+before,1)

briefs=[
 '类型规划器把对象配置转换成计划；PlanIR（IR：Intermediate Representation，中间表示）统一描述要做的步骤；插件运行时在 Worker 中执行获准插件。',
 '持久流程节点把步骤状态存入数据库；材料取得决定“数据从哪里来”，评分决定“由谁、按什么规则判断”。',
 '资产用版本管理；不可变清单固定本次依据；精确引用定位材料；快照保留当时采用的结果。',
 '动作账本记录意图与实际回执；租约限定执行授权的期限，代次拒绝旧授权推进；未知动作先查询核查。',
 'DTO（Data Transfer Object，数据传输对象）规定传递字段；执行包与评分包分开，参考服务只向获准用途提供参考材料。',
 '资格检查确认人员或裁判可用于当前场景；确定性聚合按固定规则采用与汇总；证据不足时记录 INCONCLUSIVE（暂无法判定）。',
 '模块化后端按职责组织代码；Worker 是独立工作进程；Docker Compose 管理多个容器的启动、网络、卷和配置。']
intro='<section id="architecture-terms-quick"><h4>技术响应名词速览</h4><p>下列释义与上表七行对应。完整“是什么、怎么做、例子”见<a href="#architecture-terms">文末附录 A</a>；参考资料附有建议阅读范围。</p>'
for i,(g,brief) in enumerate(zip(data['groups'],briefs),1):
 intro+=f'<p><strong>{i}. {E(g["title"])}</strong>：{E(brief)} <a href="#term-{g["id"]}">查看实现与例子</a></p>'
intro+='</section>'
s=block(s,'architecture-terms-quick',intro,'<h3 id="section-6">')
# Expand the two English-heavy labels at their first architecture-driver occurrence.
start=s.index('<h3 id="section-5">');end=s.index('<!-- architecture-terms-quick:start -->',start)
part=s[start:end].replace('类型规划器＋统一计划 IR＋插件运行时','类型规划器＋统一评测执行计划（PlanIR）＋插件运行时').replace('持久流程节点按 material acquisition / scoring 两维生成','持久流程节点按材料取得（material acquisition）/评分（scoring）两维生成')
s=s[:start]+part+s[end:]
app='<section id="architecture-terms"><h2>'+E(data['title'])+'</h2><p>补充日期：'+E(data['date'])+'。本附录按 §1.2 的七类技术响应解释名词，具体实施遵循本说明书及详细设计的接口、状态和数据合同。英文简称第一次出现时给出中文含义；全文阅读无需先学习编译器或分布式系统教材。</p><p><a href="#section-5">返回 §1.2 架构驱动因素</a> · <a href="#term-example">看一个完整例子</a> · <a href="#term-references">参考资料与阅读路线</a></p>'
for i,g in enumerate(data['groups'],1):
 app+=f'<h3 id="term-{g["id"]}">A.{i} {E(g["title"])}</h3>'
 for j,item in enumerate(g['items'],1):
  app+=f'<h4 id="term-{g["id"]}-{j}">A.{i}.{j} {E(item["term"])}</h4>'
  for key,label in [('what','是什么'),('how','平台怎么做'),('example','例子与边界')]:app+='<p><strong>'+label+'：</strong>'+E(item[key])+'</p>'
 related=[ref for ref in data['references']if g['id']in ref['groups']]
 app+='<p><strong>继续阅读：</strong><a href="'+g['design_link']+'">本设计对应章节</a>'
 for ref in related:app+=' · <a href="#term-ref-'+ref['id']+'">'+E(ref['title'])+'</a>'
 app+=' · <a href="#architecture-terms-quick">返回名词速览</a></p>'
app+='<h3 id="term-example">A.8 一个 Agent 评测的完整例子</h3><p>以下例子说明组件如何协作，实际节点和必需材料由所选用例、能力与评分规则确定。</p><div class="table-wrap"><table><thead><tr><th>阶段</th><th>怎么做</th><th>检查重点</th></tr></thead><tbody>'
for row in data['example']:app+='<tr>'+''.join('<td>'+E(x)+'</td>'for x in row)+'</tr>'
app+='</tbody></table></div><p>若改为“已有记录＋纯人工评分”，从材料核验开始，保留人评、资格及结果采用规则，不创建本次并未发生的对象执行记录，也不要求先跑自动评分。</p>'
app+='<h3 id="term-references">A.9 容易上手的参考资料</h3><p>先读本附录的中文解释和 A.8 例子；需要编写合同时看 JSON Schema / DTO，需要写插件时看 PyPA，需要处理故障时看重试与行锁，需要搭环境时看 Compose。链接均为原作者或官方文档，已于 '+E(data['date'])+' 核对。平台特有的 PlanIR、状态口径和责任划分以本设计为准。</p>'
for i,ref in enumerate(data['references'],1):
 app+=f'<h4 id="term-ref-{ref["id"]}">R{i}. <a href="{E(ref["url"],quote=True)}" target="_blank" rel="noopener">{E(ref["title"])}</a></h4><p>{E(ref["level"])}</p><p><strong>建议读哪里：</strong>{E(ref["read"])}</p><p><strong>读后应掌握：</strong>{E(ref["learn"])}</p>'
app+='<p><a href="#section-5">返回 §1.2 架构驱动因素</a></p></section>'
s=block(s,'architecture-terms-appendix',app,'<footer>')
p.write_text(s)
mp=R/'docs/design-publication.json';m=json.loads(mp.read_text())
for item in m['sources']:
 if item['page']=='overview.html':item['published_sha256']=hashlib.sha256(p.read_bytes()).hexdigest()
for item in m['checks']:
 if item['page']=='overview.html':item['bytes']=p.stat().st_size
m['architecture_terms']={'date':data['date'],'page':'overview.html','source_file':str(source.relative_to(R)),'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'groups':len(data['groups']),'terms':sum(len(g['items'])for g in data['groups']),'references':len(data['references']),'sections':['section-5','architecture-terms','term-example','term-references']}
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
print('Rendered architecture-driver glossary: 7 groups / 24 terms / 7 references.')
