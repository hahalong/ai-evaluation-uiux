"""Contract regressions for refresh/read safety; not a running UI acceptance test."""
import copy
import json
from pathlib import Path
from jsonschema import Draft202012Validator
from referencing import Registry, Resource
from referencing.jsonschema import DRAFT202012

P=Path(__file__).resolve().parents[1]/'contracts/openapi.json'
api=json.loads(P.read_text()); root=P.as_uri()
registry=Registry().with_resource(root,Resource.from_contents(api,default_specification=DRAFT202012))
checks=[]
def valid(name,value):
    return Draft202012Validator({'$ref':root+'#/components/schemas/'+name},registry=registry).is_valid(value)
def check(name,result):
    assert result,name
    checks.append(name)
uid='00000000-0000-4000-8000-000000000001';h='a'*64
version={'id':uid,'version':1,'kind':'metric'}
# Exact VersionRef fields are inherited from the canonical source.
version={k:(1 if p.get('type')=='integer' else h if 'hash' in k else uid if p.get('format')=='uuid' else 'metric')
         for k,p in api['components']['schemas']['VersionRef']['properties'].items()
         if k in api['components']['schemas']['VersionRef'].get('required',[])}
score={'id':uid,'task_id':uid,'flow_id':uid,'unit_id':uid,'round':0,'state':'QUEUED',
       'metric_ref':version,'scorer_ref':version,'material_hash':h,
       'progress':{'total':1,'completed':0,'failed':0,'pending':1},'validity':None,
       'judgment':None,'result_refs':[],'qualification_ref':None,'gaps':[],'allowed_actions':[]}
check('unstarted score has no fabricated judgment',valid('ScoreJobProjection',score))
bad=copy.deepcopy(score);bad['judgment']='PASS_GUESSED'
check('unknown invented judgment rejected',not valid('ScoreJobProjection',bad))
attempt={'kind':'attempt','id':uid,'task_id':uid,'flow_id':uid,'parent_refs':[],'state':'WAITING',
         'occurred_at':None,'evidence_refs':[],'source_refs':[],'row_version':0,'allowed_actions':[],
         'trial_id':uid,'actual_started_at':None,'actual_finished_at':None,'cleanup_state':'NOT_APPLICABLE',
         'cleanup_evidence_refs':[],'reconciliation_required':False}
check('manual actual attempt requires no technical work attempt',valid('RuntimeRecordProjection',attempt))
bad=copy.deepcopy(attempt);bad['kind']='trial'
check('runtime kind cannot relabel an attempt as trial',not valid('RuntimeRecordProjection',bad))
bad=copy.deepcopy(attempt);bad['worker_token']='secret'
check('read projection rejects worker credential leakage',not valid('RuntimeRecordProjection',bad))
lease={'lease_id':uid,'resource_id':uid,'resource_epoch':2,'generation':uid,
       'expires_at':'2026-12-02T12:00:00Z','state':'ACTIVE'}
check('human heartbeat recovery retains generation',valid('ProjectionLease',lease))
bad=copy.deepcopy(lease);bad.pop('generation')
check('human heartbeat cannot guess missing generation',not valid('ProjectionLease',bad))
manual={k:attempt[k] for k in ['id','task_id','flow_id','parent_refs','state','occurred_at','evidence_refs','source_refs','row_version','allowed_actions']}
manual.update(kind='manual_execution',trial_id=uid,assignee_id='operator',my_leases=[lease,dict(lease,resource_id='00000000-0000-4000-8000-000000000002')],started_at=None,finished_at=None,step_count=0,material_gaps=[])
check('human execution can recover every resource lease',valid('RuntimeRecordProjection',manual))
bad=copy.deepcopy(manual);bad.pop('my_leases')
check('human refresh cannot silently omit lease set',not valid('RuntimeRecordProjection',bad))
upload={'upload_id':uid,'state':'UPLOADED','expected_length':5,'content_hash':h,'received_length':5,
        'expires_at':'2026-12-02T12:00:00Z','file_id':None,'validation_state':'PENDING','errors':[],'allowed_actions':[]}
check('uploaded object is not yet committed evidence',valid('UploadStatus',upload))
bad=copy.deepcopy(upload);bad['state']='COMMITTED'
check('commit requires verified file identity',not valid('UploadStatus',bad))
bad['file_id']=uid;bad['validation_state']='VALID'
check('verified upload can expose committed file identity',valid('UploadStatus',bad))
ops={o['operationId']:o for p in api['paths'].values() for o in p.values() if isinstance(o,dict) and 'operationId' in o}
for n in range(115,131):
    op=ops[f'op{n:03}']
    check(f'op{n} project header required',any(x['name']=='X-Project-Id' and x.get('required') for x in op['parameters']))
    check(f'op{n} invisible IDs do not disclose existence','404' in op['responses'])
for path in api['paths'].values():
    for op in path.values():
        if isinstance(op,dict):
            for p in op.get('parameters',[]):
                if p.get('in')=='query' and p.get('name')=='limit':check('pagination20/100 '+op['operationId'],p['schema'].get('default')==20 and p['schema'].get('maximum')==100)
print(json.dumps({'checks':len(checks),'status':'passed'},ensure_ascii=False))
