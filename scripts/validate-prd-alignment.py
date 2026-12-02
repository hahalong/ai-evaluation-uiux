"""Check source traceability and final review gates. Use --release to require closure."""
import hashlib,json,re,sys
from pathlib import Path
from collections import Counter
from bs4 import BeautifulSoup
R=Path(__file__).resolve().parents[1];D=R/'docs/development-baseline';SITE=R/'dist/design'
read=lambda p:json.loads(p.read_text())
fr=read(D/'prd-alignment-fr.json');g=read(D/'prd-alignment-general.json')
api=read(D/'contracts/api-catalog.json');ops={x['id'] for x in api}
inv={x['id'] for x in read(R/'docs/interface-directory/inventory.json')['rows']}
db={x['name']:x['owner'] for x in read(D/'database/catalog.json')}
tasks={x['id']:x for x in read(D/'tasks/tasks.json')}
front=read(D/'frontend-architecture.json');worker=read(D/'worker-architecture.json')
source=D/'source-reading-20261202.md';sha=hashlib.sha256(source.read_bytes()).hexdigest()
assert fr['source']['capture_sha256']==sha==g['source']['reading_record_sha256']
assert fr['source']['enumeration_complete'] and g['source']['full_prd_verified']
expected={f'FR-P{p:02}-{n:02}' for p,count in enumerate([8,8,7,7,7,6,6,7,4,4,4,4,6,4,6],1) for n in range(1,count+1)}
assert len(fr['requirements'])==88 and {x['id'] for x in fr['requirements']}==expected
assert {x['section'] for x in g['chapters']}==set(map(str,[1,2,3,4,5,7,8,9,10,11,12,13,14]))
pages={p.name:BeautifulSoup(p.read_text(),'html.parser') for p in SITE.glob('*.html')}
anchors={name:{n['id'] for n in s.select('[id]')} for name,s in pages.items()}
for row in fr['requirements']:
    assert row['checks'] and row['summary'] and row['acceptance']['criteria'],row['id']
    assert len(row['work_packages']['primary'])==1,row['id']
    assert set(row['work_packages']['primary'])<=set(tasks)
    for item in row['interfaces']:assert item['id'] in inv,(row['id'],item)
    for item in row['tables']:assert db[item['name']]==item['unique_writer'],(row['id'],item)
    for item in row['design']:assert item['anchor'] in anchors[Path(item['file']).name],(row['id'],item)
    assert 'prd-'+row['id'] in anchors['review.html']
labels={r['source']['rule_label'].replace('-','') for r in g['rules']}
for prefix,count in [('M',8),('AC',20),('F',32)]:
    for n in range(1,count+1):assert any(re.match(prefix+f'{n:02}'+r'(\b|\s|$)',x) for x in labels),(prefix,n)
for row in g['rules']:
    assert row['source']['summary'] and row['acceptance']['criteria']
    assert set(row['api_ids'])<=inv,(row['id'],set(row['api_ids'])-inv)
    assert set(row['work_packages'])<=set(tasks),row['id']
    assert set(row['record_tables'])<=set(db),row['id']
    assert 'prd-'+row['id'] in anchors['review.html']
assert len(front['features'])==19 and len(front['shared_components'])==12
assert len(front['task_steps'])==6 and len(front['result_regions'])==7 and len(front['domain_components'])==3
for item in front['features']+front['secondary_views']+front['domain_components']:
    assert item['path'].startswith('web/src/') and item['acceptance'] and item['work_packages']
    assert set(item.get('read_api_ids',[])+item.get('command_api_ids',[]))<=ops,item['id']
assert len(front['read_contract_gaps'])==16
assert all(x['operation_id'] in ops and x['status']=='CONTRACT_DEFINED' for x in front['read_contract_gaps'])
assert len(worker['worker_profiles'])==10 and len(worker['placement_profiles'])==5 and len(worker['work_routes'])==7
for x in worker['worker_profiles']:assert not x['database_access'] and not x['message_broker_access'] and not x['inbound_listener']
for x in worker['work_routes']:assert x['consumer_runtime']=='apps/control' and '不是Worker' in x['queue_purpose']
for fig in ['fig-full-stack','fig-request-routing']:
    n=pages['overview.html'].find(id=fig)
    assert n and n.find('svg') and n.find('button')
for identifier in ['fig-repo-platform','fig-repo-platform-infra','fig-repo-infra','fig-repo-uiux']:
    n=pages['overview.html'].find(id=identifier)
    code=n.select_one('pre > code')
    assert code and '├── ' in code.get_text()
    assert all(tag.name=='span' and set(tag.get('class',[]))<=
               {'repo-layer-infrastructure','repo-layer-shared','repo-layer-adapter'}
               for tag in code.find_all())
    assert not n.select('figure, svg, button')
assert 'op043' in tasks['WP-45']['api_ids'] and 'op043' not in tasks['WP-26']['api_ids']
findings=fr['findings']+g['findings']
pending=[x['id'] for x in findings if any(token in x['status'].upper() for token in ['PENDING','GAP','MISSING','CONFLICT'])]
if '--release' in sys.argv:
    assert fr['full_prd_alignment_passed'] is True
    assert g['completion_gate']['closed'] is True
    assert all(x['assessment']=='covered' for x in fr['requirements'])
    assert not pending,pending
    assert not any('PENDING' in x['status'].upper() for x in g['rules'])
    if (D/'release-decision.json').exists():
        decision=read(D/'release-decision.json')
        assert decision['release_ready'] and decision['completed_review_rounds']==3
        editorial=read(D/'editorial-revision.json') if (D/'editorial-revision.json').exists() else {'files':{}}
        editorial_files={'docs/development-baseline/rules.md','docs/development-baseline/development.md','docs/development-baseline/review.md'}
        package_revision=read(D/'code-organization-revision.json') if (D/'code-organization-revision.json').exists() else {'files':{}}
        for path,expected_sha in decision['reviewed_sources'].items():
            actual=hashlib.sha256((R/path).read_bytes()).hexdigest()
            if actual!=expected_sha:
                if path in package_revision['files']:
                    from package_layout import verify_revision
                    verify_revision(R,path,expected_sha)
                    continue
                assert path in editorial_files and path in editorial['files'],'reviewed source changed: '+path
                change=editorial['files'][path]
                assert change['approved_source_sha256']==expected_sha and change['edited_source_sha256']==actual,'unrecorded editorial source: '+path
                assert editorial['scope']=='narrative and reading structure only' and editorial['new_review_rounds']==0
        if editorial.get('protected_rule_sections'):
            import re
            parts=re.split(r'<!-- section:([^ ]+) -->',(D/'rules.md').read_text())
            rules={parts[i]:parts[i+1] for i in range(1,len(parts),2)}
            for identifier,expected in editorial['protected_rule_sections'].items():
                normalized=re.sub(r'\s+','',rules[identifier])
                assert hashlib.sha256(normalized.encode()).hexdigest()==expected,'business rule changed during editorial refinement: '+identifier
result={'date':'2026-12-02','source_sha256':sha,'prd_chapters_read':14,'product_modules':15,
    'FR':88,'F':32,'M':8,'AC':20,'source_index_rows':len(g['rules']),
    'frontend_entries':19,'frontend_shared_components':12,'worker_roles':10,'worker_placements':5,
    'repository_code_blocks':4,'unclosed_design_findings':pending,
    'release_gate_checked':'--release' in sys.argv,'runtime_acceptance':'not claimed'}
(D/'prd-alignment-validation.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result,ensure_ascii=False))
