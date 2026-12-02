"""Check architecture coverage against contracts, table owners and rendered views."""
import json
from collections import Counter
from pathlib import Path

from bs4 import BeautifulSoup

R=Path(__file__).resolve().parents[1]
D=R/'docs/development-baseline'


def read(p):
    return json.loads(p.read_text())


mapping=read(D/'architecture-mapping.json')
inv=read(R/'docs/interface-directory/inventory.json')
interfaces={x['id']:x for x in inv['rows']}
db={t['name']:t for t in read(D/'database/catalog.json')}
modules=read(D/'code-framework/modules.json')
module_by={m['module']:m for m in modules}
tasks={t['id']:t for t in read(D/'tasks/tasks.json')}
components={c['id']:c for c in mapping['components']}
assert len(components)==len(mapping['components'])
assert mapping['products']==inv['products']
assert set(mapping['products'])=={f'P{i:02}' for i in range(1,16)}
assert mapping['source']['full_prd_verified'] is True
assert (D/'source-reading-20261202.md').is_file()
assert {c['label'] for c in components.values() if c['layer']=='L2'}=={
    '数据、用例与场景管理','模型评测','Agent评测','非Agent应用评测',
    '自动评分与人工复核','实验与版本对比','问题诊断','持续评测',
}
assert {p for c in components.values() for p in c['products']}==set(mapping['products'])
assert {m for c in components.values() for m in c['modules']}==set(module_by)

for c in components.values():
    assert c['lead_module'] in c['modules'],c['id']
    assert set(c['modules'])<=set(module_by),c['id']
    assert c['layer'] in mapping['layers']
    assert c['inputs'] and c['outputs'] and c['responsibility'] and c['acceptance']
    assert c['contracts'] and set(c['contracts'])<=set(interfaces),c['id']
    for interface in c['contracts']:
        assert set(interfaces[interface]['providers'])<=set(c['modules'])|{'API接口'},(c['id'],interface,'provider missing from component')
    assert c['work_packages'] and set(c['work_packages'])<=set(tasks),c['id']
    for t in c['record_tables']:
        assert t in db and db[t]['owner'] in c['modules'],(c['id'],t)
    for x in c['implementations']:
        assert x['module'] in c['modules'] and x['runtime'],(c['id'],x)
        path=x['path']
        if path == 'platform-infra:platform_infra/src/eval_platform_infra/messaging':
            assert c['id']=='A22' and x['module']=='消息与集成' and not x['direct_database_write']
        elif path.startswith(('packages/backend/','platform-infra:platform_infra/')):
            assert path.startswith(module_by[x['module']]['path']+'/'),(c['id'],path)
        else:
            assert path.startswith(('plugins/','packages/mapping','platform-infra:worker_runtime/src/eval_worker_runtime','apps/','infra:')),(c['id'],path)
        if '/domain' in path or path.startswith(('plugins/','platform-infra:worker_runtime/src/eval_worker_runtime','packages/mapping','apps/','infra:')):
            assert not x['direct_database_write'],(c['id'],path,'pure/worker code writes database')
        if 'reference-api' in x['runtime'] and x['module']!='参考数据管理':
            assert not x['direct_database_write'],(c['id'],x,'reference role writes another domain')

assert {t for c in components.values() for t in c['record_tables']}==set(db),'tables missing from component responsibilities'

# Physical ownership must remain complete and unique even when many capabilities reuse it.
assert Counter(t for m in modules for t in m['owned_tables'])==Counter(db.keys())
for m in modules:
    assert all(db[t]['owner']==m['module'] for t in m['owned_tables'])
    assert set(m['architecture_components'])=={c['id'] for c in components.values() if m['module'] in c['modules']}
    assert set(m['product_modules'])=={p for c in components.values() if m['module'] in c['modules'] for p in c['products']}

# Type-specific strategies must include execution and evaluation, not merely a Planner.
for id,pid,planner,executor in [('A07','P03','PL02','EX01'),('A08','P04','PL03','EX02'),('A09','P05','PL04','EX03')]:
    c=components[id]
    assert c['products']==[pid]
    assert {planner,executor}<=set(c['contracts'])
    assert '方案管理' in interfaces[planner]['providers']
    assert '执行器' in interfaces[executor]['providers']
    assert {'方案管理','执行器','证据管理','自动评分','结果与报告'}<=set(c['modules'])
    assert {'planning.manifest','evidence.record','assessment.score_result','results.snapshot'}<=set(c['record_tables'])
    assert any(x['path'].startswith('plugins/') for x in c['implementations'])
assert components['A12']['lead_module']=='结果与报告'
assert db['results.diagnosis']['owner']=='结果与报告'
assert db['integration.issue_link']['owner']=='消息与集成'
assert {'results.feedback','results.trend_selection','integration.subscription','planning.plan_revision','workflow.task'}<=set(components['A13']['record_tables'])

scenarios=mapping['capability_scenarios']
assert len({s['id'] for s in scenarios})==len(scenarios)
assert Counter(s['component'] for s in scenarios)==Counter({'A07':4,'A08':5,'A09':3})
for s in scenarios:
    assert s['implementations'] and s['expected_result'] and s['source_status']
    assert set(s['contracts'])<=set(interfaces)
    assert set(s['work_packages'])<=set(tasks)
    assert all(db[t]['owner'] in components[s['component']]['modules'] for t in s['record_tables'])
    for pid in components[s['component']]['products']:
        assert set(s['work_packages'])<=set(mapping['product_work_packages'][pid]),(s['id'],pid,'specialist work missing from product index')
for p,wps in mapping['product_work_packages'].items():
    assert p in mapping['products'] and set(wps)<=set(tasks)

overview=BeautifulSoup((R/'dist/design/overview.html').read_text(),'html.parser')
detailed=BeautifulSoup((R/'dist/design/index.html').read_text(),'html.parser')
expected=set(components)
for page in [overview,detailed]:
    assert Counter(x['data-architecture-node'] for x in page.select('svg [data-architecture-node]'))==Counter(expected)
assert {x['data-architecture-mapping'] for x in overview.select('[data-architecture-mapping]')}==expected
assert {x['data-architecture-component'] for x in overview.select('[data-architecture-component]')}==expected
assert {x['data-architecture-product'] for x in overview.select('[data-architecture-product]')}==set(mapping['products'])
assert {x['data-architecture-module'] for x in overview.select('[data-architecture-module]')}==set(module_by)
assert {x['data-architecture-scenario'] for x in overview.select('[data-architecture-scenario]')}=={s['id'] for s in scenarios}
for m in modules:
    card=next(n for n in detailed.select('main > details') if n.summary and n.summary.get_text(' ',strip=True).endswith(' '+m['module']))
    owns=next(p for p in card.find_all('p',recursive=False) if p.get_text(' ',strip=True).startswith('拥有的表：'))
    actual={a['href'].removeprefix('#db-').replace('-', '.',1) for a in owns.select('a[href]')}
    assert actual==set(m['owned_tables']),(m['module'],actual,set(m['owned_tables']))
    direct=next(p for p in card.find_all('p',recursive=False) if p.get_text(' ',strip=True).startswith('直接HTTP：'))
    assert {a.get_text().split()[0] for a in direct.select('a')}=={x['id'] for x in inv['rows'] if x['kind']=='HTTP' and m['module'] in x['providers']}
for obsolete in ['scaffold/packages/eval_platform/components/','eval_platform/planners/','各所属包 / records','异步编译作业']:
    assert obsolete not in overview.get_text() and obsolete not in detailed.get_text(),obsolete
assert not any('deployment/' in code.get_text() for code in overview.select('pre code')),'obsolete deployment command'

result={'products':len(mapping['products']),'architecture_components':len(components),'core_capabilities':8,'technical_modules':len(modules),'owned_tables':len(db),'object_scenarios':len(scenarios),'checks':['product/component/module coverage','pure strategy and Worker write boundaries','contract and work-package references','unique physical table ownership','type-specific end-to-end components','specialist scenario mapping','both diagrams and tables use the same component set','appendix A table and HTTP completeness'],'full_prd_read':True,'alignment_evidence':['prd-alignment-fr.json','prd-alignment-general.json']}
print(json.dumps(result,ensure_ascii=False))
