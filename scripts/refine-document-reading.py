"""Apply the reading structure after canonical diagrams, contracts and task views render.

Business specifications remain in their canonical sources. This pass manages introductions,
navigation, duplicated explanations and reference lookup; every existing anchor is retained.
"""
from collections import Counter
import html
import json
from pathlib import Path
import re

from bs4 import BeautifulSoup, Comment, Tag
import markdown

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'dist/design'
SOURCE = ROOT / 'docs/document-refinement'
E = html.escape

def fragment(value):
    return list(BeautifulSoup(value, 'html.parser').contents)

def after(node, value):
    for child in reversed(fragment(value)):
        node.insert_after(child)

def replace_body(soup, identifier, value):
    heading = soup.find(id=identifier)
    assert heading is not None, identifier
    for child in list(heading.next_siblings):
        if isinstance(child, Comment) and re.search(r':(?:start|end)\s*$', str(child)):
            break
        if isinstance(child, Tag) and (child.name in ('h1', 'h2', 'h3', 'footer', 'script', 'section') or child.get('id') == 'section-74'):
            break
        child.extract()
    after(heading, value)

pages = {p.name: BeautifulSoup(p.read_text(), 'html.parser') for p in SITE.glob('*.html')}
overrides = re.split(r'<!-- page:([^ ]+) section:([^ ]+) -->', (SOURCE / 'reading-overrides.md').read_text())
for i in range(1, len(overrides), 3):
    value = markdown.markdown(overrides[i + 2], extensions=['tables', 'fenced_code'])
    value = value.replace('<table>', '<div class="table-wrap"><table>').replace('</table>', '</table></div>')
    replace_body(pages[overrides[i]], overrides[i + 1], value)

guides = {
    'development.html': ('从这里了解项目', '建设范围、团队责任、研发步骤和项目验收。', [
        ('overview.html#full-stack-architecture', '看系统如何组成'), ('tasks.html', '查看工作包'), ('engineering.html#eng-16', '准备开发环境')]),
    'overview.html': ('先看图，再查职责', '先沿全栈图和请求路由理解一次评测，再查模块、Worker 与仓库结构。', [
        ('#full-stack-architecture', '前后端全栈图'), ('#request-execution-routing', '请求执行路由'), ('#section-15', '模块与数据责任'), ('#section-58', 'Worker 实现'), ('#section-65', '四个仓库结构'), ('#term-example', '完整业务例子')]),
    'index.html': ('按实现问题查阅', '正文定义业务规则与异常处理；附录提供接口、字段、状态和事件的精确规格。', [
        ('#s16', '资产与对象'), ('#s21', '方案与调度'), ('#s27', '评分与结果'), ('#s70', '关键流程实现'), ('#interface-directory', '接口检索'), ('#s212', '字段与状态'), ('#s299', '数据库')]),
    'engineering.html': ('从环境到交付', '先准备工具和依赖，再按代码规范开发；验证与发布按对应章节执行。', [
        ('#eng-2', '技术栈'), ('#eng-16', '环境搭建'), ('#eng-4', '代码边界'), ('#eng-9', '启动应用'), ('#eng-10', 'CI 检查'), ('#eng-12', '发布与恢复')]),
    'tasks.html': ('按工作包组织交付', '搜索模块、需求或接口，展开工作包查看范围、依赖、交付物和验收条件。', [
        ('development.html', '项目范围'), ('#task-traceability', '需求与工作包'), ('engineering.html#eng-16', '开发环境')]),
    'review.html': ('查设计依据与实施条件', '当前结论和来源裁定在前，逐项矩阵与历史记录按需展开。', [
        ('#source-coverage', '来源范围'), ('#prd-source-decisions', '差异裁定'), ('#implementation-inputs', '实施输入'), ('#prd-fr-matrix', '88 项 FR'), ('#prd-general-matrix', '其他条款'), ('#historical-review', '历史记录')]),
}
css = '''.reading-guide{margin:20px 0;padding:18px 22px;background:#eaf2f7;border:1px solid #d2e1ec;border-radius:10px;line-height:1.7}.reading-guide p{margin:5px 0 12px}.reading-guide nav{display:flex;gap:8px 18px;flex-wrap:wrap;border:0;padding:0}.reading-guide a{font-size:14px}.reference-search{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:16px 0;padding:14px;background:#eff4f8;border-radius:8px}.reference-search input{font:inherit;max-width:100%;padding:7px 10px;min-width:220px}.reference-search button{font:inherit;padding:7px 12px}.reference-search output{font-size:14px}[data-reference-group][hidden]{display:none!important}.source-note{font-size:14px;color:#526878}.doc-site-nav{gap:8px 18px}.reading-paths ol{padding-left:24px}.reading-paths li{margin:12px 0}@media print{.reading-guide,.reference-search{display:none}}'''

for name, soup in pages.items():
    for node in soup.select('#reading-guide, #doc-reading-style, #doc-reader-script, .baseline-banner'):
        node.decompose()
    style = soup.new_tag('style', id='doc-reading-style'); style.string = css; soup.head.append(style)
    for link in soup.select('.doc-site-nav a'):
        if link.get('href') == 'review.html': link.string = '评审与追踪'
        if link.get('href') == 'engineering.html': link.string = '开发环境与规范'
    if name in guides:
        title, purpose, links = guides[name]
        value = '<div class="reading-guide" id="reading-guide" role="region" aria-label="阅读导航"><strong>' + E(title) + '</strong><p>' + E(purpose) + '</p><nav aria-label="本页快捷入口">'
        value += ''.join('<a href="' + E(url) + '">' + E(label) + '</a>' for url, label in links) + '</nav></div>'
        after(soup.main.find('h1'), value)
    # Historical phase badges were carried over by the old page shell.
    for node in soup.select('.eyebrow'):
        node.string = '设计文档 · 2026-12-02'
    for node in soup.select('header > .meta'):
        node.string = '2026-12-02'
    for node in soup.select('aside > .meta'):
        node.string = ('V2.5' if name == 'overview.html' else 'V1.3') + ' · 2026-12-02'
    for node in soup.select('header > .notice, header > .badge'):
        node.decompose()
    for node in soup.find_all(['span', 'small']):
        if not node.get('id') and node.get_text(strip=True) in ['保持五层与16模块', '离线阅读', '在线阅读']:
            node.decompose()

portal = pages['documents.html']
for node in portal.select('#document-reading-path'): node.decompose()
portal.header.p.string = '按工作选择文档：了解范围、理解架构、实现功能、搭建环境、安排交付。'
for card in portal.select('.card'):
    target = card.get('href')
    descriptions = {
        'development.html': ('平台项目与交付', '交付哪些能力、团队如何分工、平台怎样验收。'),
        'overview.html': ('系统架构', '全栈调用、请求路由、模块与数据责任、Worker 和四个仓库。'),
        'index.html': ('详细设计与接口参考', '业务规则、状态和异常处理；可检索的接口、Schema、数据表。'),
        'engineering.html': ('开发环境与工程规范', '依赖搭建、工具版本、代码规范、CI、部署和恢复。'),
        'tasks.html': ('开发工作包', '按阶段与模块查范围、依赖、责任、交付物和验收。'),
        'review.html': ('评审与需求追踪', '来源范围、设计裁定、验证记录、需求矩阵和历史意见。'),
    }
    if target in descriptions:
        title, description = descriptions[target]; card.h2.string = title; card.p.string = description
paths = '<section class="reading-guide reading-paths" id="document-reading-path"><strong>第一次阅读</strong><ol><li><a href="development.html">平台项目与交付</a>：先确认要建什么、由谁交付。</li><li><a href="overview.html#full-stack-architecture">全栈架构与请求路由</a>：沿一次请求理解前端、后端、Worker 和数据。</li><li><a href="tasks.html">找到负责的工作包</a>，再进入<a href="index.html">详细设计</a>查规则和合同，按<a href="engineering.html#eng-16">环境清单</a>开始开发。</li></ol><p class="source-note">设计签核与运行验证状态集中见<a href="review.html">评审记录</a>。</p></section>'
portal.select_one('.grid').insert_before(fragment(paths)[0])

overview = pages['overview.html']
overview.find(id='section-2').name = 'p'
overview.find(id='section-2')['class'] = ['source-note']
overview.find(id='section-2').string = 'V2.5 · 2026-12-02'
for node in list(overview.find(id='section-2').next_siblings):
    if isinstance(node, Tag) and node.get('id') == 'section-3': break
    if isinstance(node, Tag) and node.name == 'p': node.decompose()
after(overview.find(id='section-2'), '<p>用户在前端准备方案，后端校验并冻结计划；控制服务组织执行、评分和人工节点，Worker 完成计算并回传事实，结果服务生成可追溯快照。下文按边界、模块、数据流和部署说明各环节。</p>')
heading_titles = {'section-20':'3.8 分层、模块与部署的关系','section-67':'10.3 从结构找到实现规格','section-68':'10.4 插件交付','engineering-overview':'10.5 环境与质量检查','module-boundary-review':'10.7 运行身份与源码边界','section-70':'12. 实施条件与设计依据','section-73':'12.3 设计依据','section-75':'12.4 专项运行验证','section-76':'12.5 来源与技术参考'}
for identifier, title in heading_titles.items(): overview.find(id=identifier).string = title
# Remove superseded revision chatter; the old anchor remains usable.
old = overview.find(id='section-74'); old.name = 'span'; old.clear()
for node in list(old.next_siblings):
    if isinstance(node, Tag) and node.name in ('h2','h3','section','footer'): break
    if isinstance(node, Tag): node.decompose()
first_source = overview.find(id='section-4').find_next_sibling('p')
if first_source and '主依据' in first_source.get_text():
    first_source.clear();first_source.append('需求依据为主 PRD V1.3；以下列出影响架构的业务约束。完整来源与差异裁定见 ')
    a = overview.new_tag('a', href='review.html#source-coverage');a.string='评审记录';first_source.append(a)
for node in overview.find_all('p'):
    text = node.get_text(' ', strip=True)
    if text.startswith(('2026-12-02主PRD全文实读已完成', '2026-11-23：新增三框架', '未运行真实框架/对象调用', 'Compose config、Python骨架')):
        node.decompose()
    elif text.startswith('主依据为主PRD'):
        node.clear();node.extend(fragment('需求依据为主 PRD V1.3，来源与适用口径集中见<a href="review.html#source-coverage">评审记录</a>。'))
    elif '本稿定义开发合同与验收条件' in text:
        node.string = '第三方框架以独立版本和镜像接入，具体协议由适配器实现；对应工作包验证输入输出和运行资格。'
    elif '不代表已有实现或专项FR已完成全文复核' in text:
        node.clear();node.append('以下列出 12 个对象专项场景；实现规则和错误分支统一见详细设计 §6.7、§18.8。')
    elif text.startswith('2026-12-01 修订：采用'):
        node.string = '四个仓库分别交付平台应用、基础运行库、运行环境、设计原型；下图显示制品如何交接。'
    elif text.startswith('图中代码为目标工程结构；历史 scaffold'):
        node.string = '基础运行库交付两个 wheel，平台交付应用、迁移和配置合同，infra 组合部署并执行恢复，uiux 发布设计与合同快照。'
    elif text.startswith('技术栈已由配套'):
        node.clear(); node.extend(fragment('技术栈与版本锁定见<a href="engineering.html#eng-2">工程规范 §2</a>。运行机制的官方参考集中在文末。'))
for alias, target in [('architecture-source-evidence', 'section-4'), ('technical-reading-help', 'section-67')]:
    node = overview.find(id=alias)
    if node is None:node = overview.new_tag('span', id=alias)
    else:node.extract()
    overview.find(id=target).insert_before(node)

detail = pages['index.html']
detail.title.string = 'AI评测平台 · 详细设计与接口参考 V1.3'
detail.h1.string = '详细设计与接口参考 V1.3'
for node in detail.find_all('p'):
    text = node.get_text(' ', strip=True)
    if text.startswith('文档状态：') or text.startswith('本说明书承接概要设计'):
        node.decompose()
    elif text.startswith('接口、数据、事务、前端、代码框架及部署的一体化设计'):
        node.string = '按业务流程实现平台，按接口和数据合同完成前后端联调。'
detail.find(id='s3').string = '1.1 设计依据'
detail.find(id='s68').string = '16. 合同维护与验证入口'
detail.find(id='s69').string = '17. 版本与变更记录'
for node in detail.select('#interface-guide, #interface-guide-text'): node.decompose()
detail.find(id='s16').insert_before(fragment('<h3 id="interface-guide">3.5 接口查询入口</h3><p id="interface-guide-text">按模块、产品或接口类型查找调用关系，使用<a href="#interface-directory">附录 B 接口目录</a>；请求响应见逐接口合同，字段与枚举见<a href="#s212">附录 C</a>。</p>')[0])
after(detail.find(id='interface-guide'), '<p id="interface-guide-text">按模块、产品或接口类型查找调用关系，使用<a href="#interface-directory">附录 B 接口目录</a>；请求响应见逐接口合同，字段与枚举见<a href="#s212">附录 C</a>。</p>')
directory = detail.find(id='interface-directory')
directory.find('h3').string = '接口目录与依赖索引'
intro = directory.find_all('p', recursive=False)
for node in intro:
    if node.get('id') not in ['iface-empty','iface-product-help','interface-coverage-summary']:node.decompose()
after(directory.find('h3'), '<p>按提供方、调用方、产品、类型和关键词组合筛选。每行给出方法、调用关系及输入输出；HTTP 行可跳转到完整合同。</p>')
coverage = directory.find(id='interface-coverage-summary')
if coverage is None:
    coverage = detail.new_tag('p', id='interface-coverage-summary');directory.append(coverage)
coverage.string = '维护公开方法时同步目录、合同及模块测试；覆盖情况见模块与产品对应表。'
help_node = directory.find(id='iface-product-help')
if help_node:help_node.string = '提供方按方法职责归属，调用方列直接依赖；事件按生产与消费展示。筛选条件取交集，产品编号精确匹配，关键词可搜索方法、路径、输入输出和场景。'
notes = Counter(d.get_text(' ', strip=True).removeprefix('产品归属说明').strip() for d in directory.find_all('details') if d.summary and d.summary.get_text(strip=True)=='产品归属说明')
retained = directory.find(id='iface-shared-notes')
retained_notes = [p.get_text(' ',strip=True) for p in retained.find_all('p')] if retained else []
common_notes = sorted({text for text, count in notes.items() if count > 2} | set(retained_notes))
for d in list(directory.find_all('details')):
    if d.summary and d.summary.get_text(strip=True)=='产品归属说明' and d.get_text(' ',strip=True).removeprefix('产品归属说明').strip() in common_notes:d.decompose()
for node in directory.select('#iface-shared-notes'):node.decompose()
if common_notes:
    directory.append(fragment('<details id="iface-shared-notes"><summary>共同的产品归属规则</summary>'+''.join('<p>'+E(t)+'</p>' for t in common_notes)+'</details>')[0])
for row in directory.select('tr[data-iface]'):
    # The scenario is already printed in its cell, so retain only inputs/outputs and unique notes inside.
    for p in row.find_all('p'):
        if p.get_text(strip=True).startswith('约束：'): p.decompose()
    for tag in row.select('.iface-status'):
        if tag.get_text(strip=True)=='V1.3 已裁定设计':tag.decompose()
for d in directory.find_all('details', recursive=False):d.attrs.pop('open', None)
# Keep the immediate initializer after its table when moving the index out of the narrative.
elements = [detail.find(id=x).extract() for x in ['iface-product-style','interface-directory','iface-script']]
for node in reversed(elements):detail.find(id='s103').insert_after(node)
detail.find(id='s103').string = '附录 B. 接口索引与 HTTP 合同'

for identifier, group, label in [('s103','http','搜索 HTTP 编号、方法、路径或行为'),('s212','schema','搜索 Schema 名称、字段或说明'),('s299','database','搜索表名、字段或数据责任'),('s400','event','搜索事件、生产方或消费方')]:
    for node in detail.select('[data-search-bar="'+group+'"]'):node.decompose()
    heading = detail.find(id=identifier);items=[]
    for node in heading.next_siblings:
        if isinstance(node,Tag) and node.name=='h2':break
        if isinstance(node,Tag) and node.name=='details':node['data-reference-group']=group;items.append(node)
    bar='<div class="reference-search" data-search-bar="'+group+'"><label>'+label+'<br><input type="search" data-reference-search="'+group+'" aria-label="'+label+'"></label><button type="button" data-reference-reset="'+group+'">清除</button><output data-reference-count="'+group+'" aria-live="polite">'+str(len(items))+' / '+str(len(items))+' 项</output></div>'
    # HTTP's broad interface index has its own controls; this search is for the operation entries.
    before = items[0] if items else heading
    before.insert_before(fragment(bar)[0])

tasks = pages['tasks.html']
tasks.h1.string = '平台开发工作包 V1.3';tasks.title.string='AI评测平台 · 开发工作包 V1.3'
scope = tasks.find(id='task-project-scope')
if scope:scope.string='WP-01—WP-46 用于建设平台。每个工作包交付对应前后端行为、合同和验证材料，按依赖安排实施。'
for p in list(tasks.find_all('p')):
    if p.get_text(strip=True).startswith('工时依据：'):p.decompose()
convergence = tasks.find(id='task-convergence')
if convergence:
    convergence.clear();convergence.extend(fragment('<h2>依赖与估算</h2><p>实现依赖用于安排开发和集成；正式节点条件用于检查真实账号、对象、设备及批准参数。按工作包的分批交付项分别验收。</p><p>46 个工作包当前均未开始。原估算合计 3616—6040 人时，包含 3 个条件引擎包 160—280 人时；排期前按实际人员和细化范围复核。</p>'))
supplement = tasks.find(id='engineering-task-supplement')
if supplement:
    supplement.clear();supplement.extend(fragment('<p>工程产物和责任对应关系见<a href="engineering.html#eng-15">工程规范 §15</a>。</p>'))
trace = tasks.find(id='task-traceability')
if trace and trace.find('p'):trace.find('p').string='32 项功能总览对应场景主责、支撑能力和组织验收包；88 项 FR 的逐项合同与判据见评审页。'

review = pages['review.html']
review.h1.string='评审结论与需求追踪 V1.3';review.title.string='AI评测平台 · 评审与需求追踪 V1.3'
inner_title = review.select_one('#convergence-review h1')
if inner_title:inner_title.decompose()
for node in review.select('header > p'):
    node.string='设计签核、来源裁定、验证证据与实施输入集中在本页。'
for node in review.select('#implementation-inputs'):node.decompose()
inputs='<section id="implementation-inputs"><h2>实施前需要提供的输入</h2><p>各责任人在对应正式节点前提供以下输入；具体场景按工作包 formal_gates 检查。</p><div class="table-wrap"><table><thead><tr><th>输入</th><th>责任与交付</th><th>使用节点</th></tr></thead><tbody><tr><td>人员、对象和设备</td><td>项目与对象负责人提供具名人员、授权材料、接入及设备窗口</td><td>排期、真实场景联调</td></tr><tr><td>判据与质量要求</td><td>业务与质量负责人确认阈值、参考集合、人评协议及裁判资格</td><td>正式方案冻结、资格审批</td></tr><tr><td>成本与容量</td><td>业务与运维负责人确认费率、资源额度、负载及恢复指标</td><td>预算控制、容量与恢复验收</td></tr><tr><td>企业环境</td><td>IT、身份、存储及运维交付端点、CA、账号与权限</td><td>身份、S3、模型与 CI 联调</td></tr></tbody></table></div><p>企业环境配置与负责人清单见<a href="engineering.html#eng-14">ENG-Q01—Q07</a>，场景条件见<a href="tasks.html">开发工作包</a>。</p></section>'
review.find(id='prd-full-alignment').insert_before(fragment(inputs)[0])
for identifier in ['engineering-questions','repository-boundary-review']:
    node=review.find(id=identifier)
    if node:
        node.clear();node.extend(fragment('<p>当前工程条件和职责见<a href="engineering.html#eng-14">工程规范</a>。</p>'))
        if identifier == 'engineering-questions':
            node.insert(0, review.new_tag('span', id='eng-14'))
historical=review.find(id='historical-review')
if historical:
    historical.attrs.pop('open',None);historical.summary.string='历史评审与原问题记录（供追溯）'

for name, soup in pages.items():
    # Match TOC text to the retained heading IDs after editorial renames.
    for link in soup.select('aside a[href^="#"], nav.toc a[href^="#"]'):
        if name == 'index.html' and link['href'] == '#interface-directory':link['href'] = '#interface-guide'
        if name == 'overview.html' and link['href'] == '#section-74':
            link.decompose();continue
        target=soup.find(id=link['href'][1:])
        if target and target.name in ('h2','h3'):
            link.string=target.get_text(' ',strip=True)
    script=soup.new_tag('script',id='doc-reader-script');script.string=(ROOT/'scripts/document-reader.js').read_text();soup.body.append(script)
    rendered = re.sub(r'^(<!DOCTYPE html>)\s*(<html)', r'\1\n\2', str(soup), flags=re.I)
    (SITE/name).write_text(rendered)
print('Refined seven reading pages: task routes, single-topic ownership, current headings and searchable references.')
