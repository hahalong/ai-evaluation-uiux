"""Publish the architecture-driver glossary from its single editable source."""
from pathlib import Path
import hashlib,html,json,re
R=Path(__file__).resolve().parents[1]
source=R/'docs/architecture-terms/terms.json'
data=json.loads(source.read_text())
wording_source=R/'docs/architecture-terms/readability.json'
wording=json.loads(wording_source.read_text())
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
 '可恢复的流程节点把步骤状态存入数据库；评测材料获取方式决定“怎样得到输入、实际输出和执行记录”，评分方式决定“由谁、按什么规则判断”。材料来源则记录来自哪个系统、文件或历史任务。',
 '资产用版本管理；不可变清单固定本次依据；精确引用定位材料；快照保留当时采用的结果。',
 '外部操作记录保存准备做什么、实际返回什么；租约限定执行授权的期限，授权序号用于拒绝旧授权继续修改状态；结果未知的动作先查询核实。',
 'DTO（Data Transfer Object，数据传输对象）规定传递字段；执行包与评分包分开，参考服务只向获准用途提供参考材料。',
 '资格检查确认人员或裁判可用于当前场景；按固定规则选取并汇总结果；证据不足时记录 INCONCLUSIVE（暂无法判定）。',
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
app='<section id="architecture-terms"><h2>'+E(data['title'])+'</h2><p>补充日期：'+E(data['date'])+'。本附录按 §1.2 的七类技术响应解释名词，具体实施遵循本说明书及详细设计的接口、状态和数据合同。关键术语在正文中解释，并在本附录补充具体做法与例子。</p><p><a href="#section-5">返回 §1.2 架构驱动因素</a> · <a href="#term-example">看一个完整例子</a> · <a href="#term-references">参考资料与阅读路线</a></p>'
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
app+='<h3 id="term-other">A.10 正文中的其他技术术语</h3><p>以下保留行业通用名称，并说明在本平台中的具体含义。可结合正文中的简短解释查阅；这些名称不代表新增业务模块。</p><div class="table-wrap"><table><thead><tr><th>术语</th><th>含义与本项目用法</th></tr></thead><tbody>'
for item in wording['additional_terms']:
 app+='<tr><td>'+E(item['term'])+'</td><td>'+E(item['meaning'])+'</td></tr>'
app+='</tbody></table></div><p><a href="#section-5">返回 §1.2 架构驱动因素</a></p></section>'
s=block(s,'architecture-terms-appendix',app,'<footer>')

def readable_html(value):
 # Change visible wording only, never identifiers, attributes, code or scripts.
 # Diagram labels use short alternatives to preserve their fixed geometry.
 parts=re.split(r'(<!--.*?-->|<[^>]+>)',value,flags=re.S)
 stack=[]
 for i,part in enumerate(parts):
  if part.startswith('<'):
   # Accessible names are reader-facing text too; IDs and URLs stay untouched.
   def readable_attribute(match):
    value=match[2]
    for old,new in wording['diagram_replacements']:value=value.replace(old,new)
    return match[1]+value+match[3]
   parts[i]=re.sub(r'((?:aria-label|title)=")([^"]*)(")',readable_attribute,part)
   match=re.match(r'<(/?)([a-zA-Z][\w:-]*)',part)
   if match:
    closing,tag=match.groups();tag=tag.lower()
    if closing:
     if tag in stack:stack=stack[:len(stack)-1-stack[::-1].index(tag)]
    elif tag not in {'br','hr','img','input','meta','link','wbr','source','area','base','embed','param','col'} and not part.endswith('/>'):
     stack.append(tag)
   continue
  if any(tag in stack for tag in ('script','style','code','pre')):continue
  replacements=wording['diagram_replacements'] if 'svg' in stack else wording['replacements']
  for old,new in replacements:part=part.replace(old,new)
  parts[i]=part
 return ''.join(parts)

s=readable_html(s)
# Keep first-use help outside figures and code; links retain existing section IDs.
first_use=[
 ('数据流与契约','数据流与接口契约（输入、返回、错误和调用规则）'),
 ('RPO≤24 小时、RTO≤8 小时','RPO（可接受的数据丢失时间）≤24 小时、RTO（服务恢复目标时间）≤8 小时'),
 ('具体 p95 响应阈值','具体 p95（95% 请求能达到的响应时长）阈值'),
 ('模型 RPM/TPM','模型 RPM（每分钟请求数）/TPM（每分钟 token 数）'),
 ('公开 Port 调用','公开 Port（模块对外的代码接口，不是网络端口）调用'),
 ('持久状态变更以Outbox事件通知订阅模块','持久状态变更通过 Outbox（与业务状态一起保存的待发事件）通知订阅模块'),
 ('生成评测单元、DAG 与统计计划','生成评测单元、DAG（无循环依赖的步骤关系图）与统计计划'),
 ('业务幂等键与技术重试次数分离','业务幂等键（重复请求的识别标识，用于避免重复操作）与技术重试次数分离'),
 ('每个消费者有独立 Inbox 唯一键','每个消费者使用 Inbox（已处理事件的去重记录），并设置独立唯一键'),
 ('之后进入 DLQ；','之后进入 DLQ（死信队列，保留待排查的失败消息）；'),
 ('使用一个 UnitOfWork，由','使用一个 UnitOfWork（协调多项数据库修改的事务工作单元），由'),
]
for old,new in first_use:
 s=s.replace(old,new,1)
help_text='<p id="technical-reading-help">阅读说明：文中的“冻结”指确认并固定本次方案及版本；“封存参考”指限制访问的参考答案或标签。其他必要技术术语见<a href="#term-other">附录 A.10</a>，包括接口、事务、消息、版本校验和部署术语。</p>'
if 'id="technical-reading-help"' not in s:
 s=s.replace('<h2 id="section-3">',help_text+'<h2 id="section-3">',1)
p.write_text(s)
mp=R/'docs/design-publication.json';m=json.loads(mp.read_text())
for item in m['sources']:
 if item['page']=='overview.html':item['generated_sha256']=hashlib.sha256(p.read_bytes()).hexdigest()
for item in m['checks']:
 if item['page']=='overview.html':item['bytes']=p.stat().st_size
m['architecture_terms']={'date':data['date'],'page':'overview.html','source_file':str(source.relative_to(R)),'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'groups':len(data['groups']),'terms':sum(len(g['items'])for g in data['groups']),'references':len(data['references']),'sections':['section-5','architecture-terms','term-example','term-references']}
m['architecture_terms']['readability']={'source_file':str(wording_source.relative_to(R)),'source_sha256':hashlib.sha256(wording_source.read_bytes()).hexdigest(),'additional_terms':len(wording['additional_terms']),'section':'term-other'}
mp.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
print('Rendered architecture-driver glossary: 7 groups / 24 terms / 7 references.')
