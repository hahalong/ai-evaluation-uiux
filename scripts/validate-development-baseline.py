"""Validate the published development design, not a running evaluation backend."""
import csv, json, re, subprocess, tempfile
from pathlib import Path
from collections import Counter
from urllib.parse import urlsplit, unquote
from bs4 import BeautifulSoup
from jsonschema import Draft202012Validator
from pglast import parse_sql
R=Path(__file__).resolve().parents[1];D=R/'docs/development-baseline';SITE=R/'dist/design'
def read(p):return json.loads(p.read_text())
api=read(D/'contracts/openapi.json');ops=read(D/'contracts/api-catalog.json')
expected_ops={f'op{n:03}' for n in range(1,115)}|set(read(D/'contracts/extension-ownership.json'))
assert len(ops)==len(expected_ops) and {x['id'] for x in ops}==expected_ops
for op in ops:
    o=api['paths'][op['path']][op['method'].lower()]
    assert o['operationId']==op['id'],op['id']
    assert op['behavior'],op['id']+' lacks business semantics'
def refs(node,root):
    if isinstance(node,dict):
        if '$ref' in node and node['$ref'].startswith('#/'):
            value=root
            for part in node['$ref'][2:].split('/'):value=value[part.replace('~1','/').replace('~0','~')]
        for v in node.values():refs(v,root)
    elif isinstance(node,list):
        for v in node:refs(v,root)
refs(api,api)
for schema in api['components']['schemas'].values():Draft202012Validator.check_schema(schema)
for name in ['events.schema.json']:
    schema=read(D/'contracts'/name);refs(schema,schema);Draft202012Validator.check_schema(schema)
plugin=read(R/'docs/interface-directory/plugin-contracts.schema.json');refs(plugin,plugin);Draft202012Validator.check_schema(plugin)
parse_sql((D/'database/schema.sql').read_text())
catalog=read(D/'database/catalog.json')
field_rows=list(csv.DictReader((D/'database/fields.csv').open(encoding='utf-8-sig')))
assert {r['表'] for r in field_rows}=={t['name'] for t in catalog},'field mirror table coverage'
assert len({(r['表'],r['字段']) for r in field_rows})==len(field_rows),'duplicate mirrored fields'
for t in catalog:
    mirrored={r['字段']:r for r in field_rows if r['表']==t['name']}
    expected={c['name'] for c in t['columns']}|{'id','created_at','row_version'}
    if t['name']!='policy.project':expected.add('project_id')
    assert set(mirrored)==expected,t['name']+' field mirror coverage'
    assert all(r['写入模块']==t['owner'] for r in mirrored.values())
    for c in t['columns']:
        assert mirrored[c['name']]['可空']==str(c['nullable']),(t['name'],c['name'],'nullable mirror')
id_mappings=read(D/'database/id-mapping.json')
assert Counter(x['table'] for x in id_mappings)==Counter(t['name'] for t in catalog),'public ID mirror coverage'
registry=read(D/'contracts/operation-registry.json')['commands']
registered=[x for c in registry for x in c['operation_ids']]
assert Counter(registered)==Counter(x['id'] for x in ops if x['async_'])
for c in registry:assert c['owner_kind'] and c['completion_condition'] and c['query_subject']
work=read(D/'contracts/work-routing.json')
assert set(work['kinds'])=={'IMPORT','VALIDATION','PILOT','CALIBRATION','SCORE','REPORT','EXECUTE'}
assert Counter(work['kinds'])==Counter(r['kind'] for r in work['routes'])
assert len({r['queue'] for r in work['routes']})==7
assert len({r['consumer_name'] for r in work['routes']})==7
tasks=read(D/'tasks/tasks.json');by={t['id']:t for t in tasks};assert len(by)==46
assigned=[id for t in tasks for id in t['api_ids']];assert Counter(assigned)==Counter(x['id'] for x in ops)
done=set()
while len(done)<len(by):
    ready={id for id,t in by.items() if id not in done and set(t['dependencies'])<=done}
    assert ready,'work package dependency cycle or missing dependency'
    done|=ready
trace=read(D/'traceability.json');assert len(trace['requirements'])==32
inv=read(R/'docs/interface-directory/inventory.json');rows={r['id']:r for r in inv['rows']}
assert len(rows)==len(inv['rows']) and not inv['questions'] and len(inv['decisions'])==8
for op in ops:assert rows[op['id']]['operation']==op['method']+' '+op['path']
assert read(D/'contracts/interface-directory.json')==inv
pages={p.name:BeautifulSoup(p.read_text(),'html.parser') for p in SITE.glob('*.html')}
ids={name:Counter(x['id'] for x in s.select('[id]')) for name,s in pages.items()}
index_source=(SITE/'index.html').read_text()
assert index_source.index('id="interface-directory"')<index_source.index('id="iface-script"'),'filter script must follow its DOM'
scripts=0
for name,s in pages.items():
    assert all(v==1 for v in ids[name].values()),name+' duplicate ids'
    assert not s.select('a[download]'),name+' download control'
    for a in s.select('a[href]'):
        u=urlsplit(a['href'])
        if u.scheme or u.netloc:continue
        target=(SITE/name).parent / unquote(u.path) if u.path else SITE/name
        assert target.exists(),name+' missing file '+a['href']
        if u.fragment and target.name in pages:assert unquote(u.fragment) in ids[target.name],name+' missing anchor '+a['href']
        assert not re.search(r'\.(zip|csv|svg|sql|json|py|md)$',u.path),name+' forbidden attachment link '+a['href']
    for script in s.find_all('script'):
        if script.get('src') or script.get('type') in ('application/json','application/ld+json'):continue
        with tempfile.NamedTemporaryFile(suffix='.js',mode='w') as f:
            f.write(script.get_text());f.flush();subprocess.run(['node','--check',f.name],check=True,capture_output=True)
        scripts+=1
for t in trace['requirements']:
    for id in t['primary_work_packages']+t['supporting_work_packages']+t['acceptance_work_packages']:assert id in by
    for a in t['design_anchors']:assert a in ids['index.html']
for name in api['components']['schemas']:assert 'schema-'+name in ids['index.html']
text=pages['index.html'].get_text(' ',strip=True)
for state in read(D/'contracts/states.json').values():
    for value in state['values']:assert value in text
import runpy
architecture_validation=runpy.run_path(str(R/'scripts/validate-architecture-mapping.py'),run_name='__main__')['result']
result={'schema':'design-validation/1.0','date':'2026-12-02','http':len(ops),'schemas':len(api['components']['schemas']),'tables':len(catalog),'mirrored_database_fields':len(field_rows),'work_packages':46,'traceability_rows':32,'async_http':len(registered),'work_kinds':7,'pages':len(pages),'inline_scripts':scripts,'checks':['JSON Schema syntax/local refs','PostgreSQL DDL parse','database field and public ID mirrors','all async command owners','work completion uniqueness','API work package ownership','dependency DAG','generated catalog mirror','HTML local links and anchors','all schemas/states readable online','inline JavaScript syntax','no attachment downloads'],'runtime_integration':'not executed; work package acceptance required'}
result['architecture_mapping']=architecture_validation
(D/'validation.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result,ensure_ascii=False))
