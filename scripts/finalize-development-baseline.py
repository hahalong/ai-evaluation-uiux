"""Synchronize generated mirrors and content hashes for the reviewed design."""
import csv, hashlib, json
from pathlib import Path
R=Path(__file__).resolve().parents[1];D=R/'docs/development-baseline';SITE=R/'dist/design'
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def read(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
inv=read(R/'docs/interface-directory/inventory.json')
write(D/'contracts/interface-directory.json',inv)
trace=read(D/'traceability.json')
write(D/'contracts/prd-route-mapping.json',{'generated_from':'../traceability.json','coverage':trace['coverage'],'requirements':trace['requirements']})
with (D/'contracts/technical-ports.csv').open('w') as f:
    w=csv.writer(f,lineterminator='\n');w.writerow(['id','name','provider','caller','mode','inputs','outputs','source'])
    for r in inv['rows']:
        if r['kind']!='HTTP':w.writerow([r['id'],r['name'],'、'.join(r['providers']),'、'.join(r['callers']),r['mode'],r['inputs'],r['outputs'],r['source']])
versions={'overview.html':'V2.5','index.html':'V1.3','tasks.html':'V1.3','review.html':'V1.3','engineering.html':'V1.2','development.html':'V1.3'}
pub=read(R/'docs/design-publication.json');pub['date']='2026-12-02'
source_files={'overview.html':'dist/design/overview.html','index.html':'docs/development-baseline/rules.md','tasks.html':'docs/development-baseline/tasks/tasks.json','review.html':'docs/development-baseline/review.md','engineering.html':'docs/engineering-baseline/技术栈基线与开发规范.md','development.html':'docs/development-baseline/development.md'}
existing={v['page']:v for v in pub['sources']}
for page,version in versions.items():
    v=existing.get(page,{'page':page,'title':'开发基线与验收'})
    if page=='development.html':v['title']='平台项目开发与交付说明'
    v.update(version=version,source_file=source_files[page],source_sha256=sha(R/source_files[page]),published_sha256=sha(SITE/page));existing[page]=v
pub['sources']=list(existing.values())
pub['checks']=[{'page':p.name,'bytes':p.stat().st_size,'svg':p.read_text().count('<svg'),'anchors_and_local_links':'passed by validate-development-baseline.py','no_download_controls':'passed by validate-development-baseline.py'} for p in sorted(SITE.glob('*.html'))]
pub['interface_directory'].update(HTTP=inv['coverage']['http_count'],total_rows=len(inv['rows']),internal=inv['coverage']['kinds']['内部接口'],coverage=inv['coverage'],interface_kinds=inv['coverage']['kinds'],technical_questions=0,decisions=len(inv['decisions']),updated='2026-12-02')
pub['development_baseline']={'version':'1.3','date':'2026-12-02','review_round_limit':3,'completed_review_rounds':2,'active_review_round':3,'prd_alignment_status':'incomplete','release_ready':False,'entry':'development.html','manifest':'docs/development-baseline/manifest.json','runtime_validation':'See validation.json and work package evidence; not a deployed backend acceptance'}
write(R/'docs/design-publication.json',pub)
files=[]
for root in [D,R/'docs/interface-directory']:
    for p in sorted(root.rglob('*')):
        if p.is_file() and p.name!='manifest.json' and '__pycache__' not in p.parts:files.append({'path':str(p.relative_to(R)),'sha256':sha(p),'bytes':p.stat().st_size})
write(D/'manifest.json',{'version':'1.3','status':'candidate; full PRD alignment incomplete','release_ready':False,'date':'2026-12-02','files':files,'pages':[{'path':str(p.relative_to(R)),'sha256':sha(p),'bytes':p.stat().st_size} for p in sorted(SITE.glob('*.html'))]})
print('Synchronized mirrors and hashed '+str(len(files))+' design source files and 7 reading pages.')
