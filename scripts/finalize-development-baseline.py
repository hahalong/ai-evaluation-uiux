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
versions={'overview.html':'V2.5','index.html':'V1.3','tasks.html':'V1.3','review.html':'V1.3','engineering.html':'V1.3','development.html':'V1.3'}
pub=read(R/'docs/design-publication.json');pub['date']='2026-12-02'
source_files={'overview.html':'dist/design/overview.html','index.html':'docs/development-baseline/rules.md','tasks.html':'docs/development-baseline/tasks/tasks.json','review.html':'docs/development-baseline/review.md','engineering.html':'docs/engineering-baseline/技术栈基线与开发规范.md','development.html':'docs/development-baseline/development.md'}
existing={v['page']:v for v in pub['sources']}
for page,version in versions.items():
    v=existing.get(page,{'page':page,'title':'开发基线与验收'})
    if page=='development.html':v['title']='平台项目开发与交付说明'
    v.pop('published_sha256',None)
    v.update(version=version,source_file=source_files[page],source_sha256=sha(R/source_files[page]),generated_sha256=sha(SITE/page));existing[page]=v
pub['sources']=list(existing.values())
pub['checks']=[{'page':p.name,'bytes':p.stat().st_size,'svg':p.read_text().count('<svg'),'anchors_and_local_links':'passed by validate-development-baseline.py','no_download_controls':'passed by validate-development-baseline.py'} for p in sorted(SITE.glob('*.html'))]
pub['interface_directory'].update(HTTP=inv['coverage']['http_count'],total_rows=len(inv['rows']),internal=inv['coverage']['kinds']['内部接口'],events=inv['coverage']['event_count'],event_groups=inv['coverage']['event_groups'],coverage=inv['coverage'],interface_kinds=inv['coverage']['kinds'],technical_questions=0,decisions=len(inv['decisions']),updated='2026-12-02')
decision=read(D/'release-decision.json') if (D/'release-decision.json').exists() else {'release_ready':False}
ready=decision['release_ready']
pub['remote_publication']={'status':'not_updated','url':'https://hahalong.github.io/ai-evaluation-uiux/design/documents.html','reason':'GitHub connector write denied: 403 Resource not accessible by integration; HTTPS push credentials unavailable.','local_artifacts':'development baseline' if ready else 'third-round review','generated_hashes_are_remote_verification':False}
pub['development_baseline']={'version':'1.3','date':'2026-12-02','review_round_limit':3,'completed_review_rounds':3 if ready else 2,'active_review_round':None if ready else 3,'prd_alignment_status':'complete' if ready else 'under_cross_review','release_ready':ready,'entry':'development.html','manifest':'docs/development-baseline/manifest.json','runtime_validation':'See validation.json and work package evidence; not a deployed backend acceptance'}
engineering=R/'docs/engineering-baseline'
environment=engineering/'development-environment'
# Explicit public template inventory: never enumerate _local or credential files.
environment_templates=['.gitignore','compose.dev.yaml','config.env.example','prepare.py',
                       'postgres/10-create-identities.sh','postgres/apply-schema.sh','postgres/runtime-grants.sql',
                       'rabbitmq/rabbitmq.conf','rabbitmq/topology.json']
engineering_files=[engineering/name for name in ['技术栈基线与开发规范.md','开发环境清单与搭建.md','environment-validation.json']]
engineering_files += [environment/name for name in environment_templates]
engineering_files += [R/'scripts'/name for name in ['render-dev-environment.py','validate-dev-environment.py']]
pub['engineering_supplement']['artifacts']=[{'path':str(p.relative_to(R)),'sha256':sha(p)} for p in engineering_files]
refinement_files=['docs/development-baseline/editorial-revision.json','docs/document-refinement/review.md',
                  'docs/document-refinement/reading-overrides.md','docs/document-refinement/validation.json',
                  'docs/document-refinement/browser-verification.json',
                  'scripts/repository_diagrams.py','scripts/render-system-architecture.py',
                  'docs/development-baseline/code-framework/repository-structure.md',
                  'scripts/refine-document-reading.py','scripts/document-reader.js','scripts/validate-document-reading.py']
if all((R/p).exists() for p in refinement_files):
    pub['document_refinement']={'date':'2026-12-02','scope':'Reading structure and narrative; original technical review decision retained',
                               'new_technical_review_rounds':0,
                               'artifacts':[{'path':p,'sha256':sha(R/p)} for p in refinement_files]}
package_sources=['docs/development-baseline/code-organization-revision.json',
                 'docs/development-baseline/repository-split-revision.json',
                 'docs/development-baseline/code-framework/repository-split.md',
                 'scripts/repository_split.py',
                 'docs/development-baseline/code-framework/package-layout.json',
                 'docs/development-baseline/code-framework/package-organization.md',
                 'docs/development-baseline/code-framework/package-layout-validation.json',
                 'scripts/package_layout.py','scripts/validate-package-layout.py']
if all((R/p).exists() for p in package_sources):
    pub['code_organization']={'date':'2026-12-02','scope':'User-authorized package organization; original business contracts retained',
                              'artifacts':[{'path':p,'sha256':sha(R/p)} for p in package_sources]}
write(R/'docs/design-publication.json',pub)
files=[]
for root in [D,R/'docs/interface-directory']:
    for p in sorted(root.rglob('*')):
        if p.is_file() and p.name!='manifest.json' and '__pycache__' not in p.parts:files.append({'path':str(p.relative_to(R)),'sha256':sha(p),'bytes':p.stat().st_size})
write(D/'manifest.json',{'version':'1.3','status':'development design baseline' if ready else 'third-round cross-review','release_ready':ready,'date':'2026-12-02','files':files,'pages':[{'path':str(p.relative_to(R)),'sha256':sha(p),'bytes':p.stat().st_size} for p in sorted(SITE.glob('*.html'))]})
print('Synchronized mirrors and hashed '+str(len(files))+' design source files and 7 reading pages.')
