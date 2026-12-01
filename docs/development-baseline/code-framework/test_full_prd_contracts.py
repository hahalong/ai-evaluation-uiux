"""Schema/DDL-source checks for the 2026-12-02 full-PRD closure.

Runs the pending Agent A patch in memory, so root can test before applying it.
These tests do not claim that business transactions or PostgreSQL were executed.
"""
import copy
import importlib.util
import json
from pathlib import Path
from jsonschema import Draft202012Validator
from referencing import Registry, Resource
from referencing.jsonschema import DRAFT202012
from pglast import parse_sql

ROOT=Path(__file__).resolve().parents[3]
D=ROOT/'docs/development-baseline'
spec=importlib.util.spec_from_file_location('fr_patch',ROOT/'scripts/close-fr-contract-gaps.py')
patch=importlib.util.module_from_spec(spec);spec.loader.exec_module(patch)
paths=[D/'contracts/openapi.json',D/'contracts/api-catalog.json',D/'contracts/operation-registry.json']
api,catalog,operations=patch.apply(*(json.loads(p.read_text()) for p in paths))
schemas=api['components']['schemas']
registry=Registry().with_resource('urn:full-prd-openapi',Resource.from_contents(api,default_specification=DRAFT202012))
passed=[]
def check(name,condition):
    assert condition,name
    passed.append(name)
def valid(name,value,accept,label):
    v=Draft202012Validator({'$ref':'urn:full-prd-openapi#/components/schemas/'+name},registry=registry)
    errors=list(v.iter_errors(value));check(label,(not errors)==accept)

uid='11111111-1111-4111-8111-111111111111';hash_='a'*64
vr={'id':uid,'version':'1','content_hash':hash_}
# VersionRef is generated from the existing schema, not assumed to be a string version.
vr={k:({'id':uid,'version':1,'hash':hash_,'content_hash':hash_}.get(k,'v1')) for k in schemas['VersionRef']['required']}
for k,v in schemas['VersionRef']['properties'].items():
    if k in vr and v.get('type')=='string' and not isinstance(vr[k],str):vr[k]=str(vr[k])
for value in schemas.values():Draft202012Validator.check_schema(value)
check('all OpenAPI schemas syntactically valid',True)
valid('AssetClassification',{'business_line':'CAR','task_type_refs':[vr]},True,'formal asset classification has a stored source')
valid('AssetClassification',{'task_type_refs':[]},False,'publication cannot default a missing business line')
valid('AssetClassificationDraft',{},True,'asset classification may remain empty in draft')
valid('op004Request',{'expected_version':1,'classification':{'business_line':'CAR','task_type_refs':[]}},True,'classification-only draft edit is supported')
valid('op004Request',{'expected_version':1,'changes':{'classification':{}}},False,'nested duplicate classification edit rejected')
example_asset={'kind':'pipeline','name':'copied example','schema_version':'1','payload':{},'source_example_ref':vr}
valid('AssetCreate',example_asset,True,'example copy accepts an exact source without inheriting approval')
valid('AssetCreate',{**example_asset,'record_origin':'SYSTEM_EXAMPLE'},False,'asset client cannot designate a system example')
example_task={'title':'copied task','business_owner_id':'owner','goal':'test example','source_system':'UI','source_key':'copy-1','source_example_ref':vr}
valid('op015Request',example_task,True,'task copy identifies the exact example source')
valid('op015Request',{**example_task,'record_origin':'SYSTEM_EXAMPLE'},False,'task client cannot designate a system example')
check('object copy source is explicit and origin is assigned by server','source_example_ref' in schemas['op012Request']['properties'] and 'record_origin' not in schemas['op012Request']['properties'])
check('example provenance survives every relevant read projection',all('source_example_ref' in schemas[n]['properties'] for n in ['AssetDirectoryItem','op068Response','ObjectDirectoryItem','ObjectVersionProjection','TaskListItem','TaskView']))
cost_ref={'kind':'COST_REQUEST','id':uid,'version':1,'hash':hash_}
budget={'account_key':'project-quarter','currency':'CNY','limit_amount':'100.000000000001','pricing_ref':vr,'cycle_start':'2026-12-01T00:00:00Z','cycle_end':'2027-01-01T00:00:00Z','expected_version':0,'request_ref':cost_ref,'approval_ref':{**cost_ref,'kind':'COST_APPROVAL'},'reason':'approved limit'}
valid('op065Request',budget,True,'new budget is version zero with fixed decimal and exact approval evidence')
bad=copy.deepcopy(budget);bad['limit_amount']=100.1
valid('op065Request',bad,False,'budget amount cannot use binary floating JSON number')
bad=copy.deepcopy(budget);del bad['approval_ref']['hash']
valid('op065Request',bad,False,'budget approval cannot omit the source hash')
bad=copy.deepcopy(budget);bad['approval_ref']['kind']=''
valid('op065Request',bad,False,'budget approval cannot name an empty authority kind')
bad=copy.deepcopy(budget);del bad['expected_version']
valid('op065Request',bad,False,'budget update cannot bypass compare-and-swap')
check('asset filter parameters have explicit persisted sources',{'business_line','governance_label','task_type_version_id'}<={p['name'] for p in api['paths']['/api/v1/assets']['get']['parameters']})
lease={'lease_id':uid,'resource_id':uid,'resource_epoch':2,'expires_at':'2026-12-03T00:00:00Z','state':'ACTIVE','generation':uid}
valid('ProjectionLease',lease,True,'refresh returns generation for manual heartbeat')
bad=copy.deepcopy(lease);del bad['generation']
valid('ProjectionLease',bad,False,'manual heartbeat refresh cannot omit generation')
valid('ProjectionLease',{**lease,'worker_token':'forbidden'},False,'manual lease projection does not leak a worker token')
check('all manual leases are returned and single legacy lease is optional','my_leases' in schemas['RuntimeManualExecutionProjection']['required'] and 'my_lease' not in schemas['RuntimeManualExecutionProjection']['required'])
v= {'source':{'kind':'FILE','file_ref':vr,'source_revision':'sheet-r2'},'parser_ref':vr}
valid('ImportPreviewRequest',v,True,'file preview before mapping')
v2={'source':{'kind':'PASTE','text':'a,b\n1,2','media_type':'text/csv','source_revision':'paste-r1'},'parser_ref':vr}
valid('ImportPreviewRequest',v2,True,'paste is explicit versioned source')
bad=copy.deepcopy(v2);bad['source']['file_ref']=vr
valid('ImportPreviewRequest',bad,False,'source cannot mix paste and file')
bad=copy.deepcopy(v);del bad['source']['source_revision']
valid('ImportPreviewRequest',bad,False,'source revision cannot disappear')
valid('op009Request',{'file_ref':vr,'parser_ref':vr,'mapping_ref':vr,'target_asset_id':uid},False,'direct import cannot bypass confirmed preview')
valid('op058Request',{'preview_result':{'sheets':[{'sheet_key':'Sheet1','columns':['id'],'suggested_header_row':0,'rows':[],'errors':[]}],'source_hash':hash_,'parser_ref':vr,'source_revision':'r1','truncated':False},'chunk_hash':hash_},True,'preview result has a typed worker return')
valid('op058Request',{'rows':[],'chunk_hash':hash_},True,'existing commit row branch preserved')
ib={'kind':'IMPORT','import_id':uid,'work_id':uid,'work_attempt_id':uid,'generation':uid,'epoch':1,
    'source_ref':vr,'parser_ref':vr,'mapping_ref':vr,'config_hash':hash_,'material_hash':hash_,'mode':'COMMIT','import_kind':'RECORD'}
valid('ImportBundle',ib,True,'existing-record import does not require asset preview selection')
bad=copy.deepcopy(ib);bad['import_kind']='ASSET'
valid('ImportBundle',bad,False,'asset commit requires confirmed selection')
bad=copy.deepcopy(ib);bad['mode']='PREVIEW'
valid('ImportBundle',bad,False,'record import cannot impersonate asset preview')
task_type={'role':'TASK_TYPE','definition':{'key':'rag','display_name':'RAG','object_types':['APPLICATION'],'input_schema':{'type':'object'},'protocol_refs':[vr],'required_record_kinds':['actual_context'],'metric_refs':[vr],'environment_requirements':[],'allowed_acquisition_modes':['EXISTING_RECORDS']}}
valid('AssetPayload_pipeline',task_type,True,'task type may publish without executable DAG')
bad=copy.deepcopy(task_type);del bad['definition']['required_record_kinds']
valid('AssetPayload_pipeline',bad,False,'formal task type requires material contract')
valid('AssetPayload_pipeline_Draft',{'role':'TASK_TYPE','definition':{'key':'rag'}},True,'incomplete task type draft allowed')
gov={'primary_label':'HOLDOUT','source_namespace':'approved-data','independent_group_key':'trip-7','equivalent_group_keys':['near-trip-7'],'usage_purposes':['BLIND_EVALUATION','QUALIFICATION_HOLDOUT']}
valid('SampleGovernance',gov,True,'blind holdout keeps both constraints')
bad=copy.deepcopy(gov);bad['primary_label']='BLIND'
valid('SampleGovernance',bad,False,'holdout cannot be relabeled as merely blind')
bad=copy.deepcopy(gov);bad['disclosed']=False
valid('SampleGovernance',bad,False,'client cannot erase disclosure history')
valid('SampleGovernanceDraft',{'primary_label':'DEV'},True,'incomplete governance draft is editable')
model={'kind':'Model','variant':'BASE','artifact':vr,'data_independence_ref':'independent-groups',
       'preprocess':vr,'postprocess':vr,'inference_parameters':{},'comparison_conditions':vr}
# StrategyModel's embedded immutable reference predates VersionRef naming.
for key in ['artifact','preprocess','postprocess','comparison_conditions']:
 model[key]={'id':uid,'version':'1','content_hash':hash_}
valid('StrategyModel',model,True,'base model remains a valid strategy')
bad=copy.deepcopy(model);bad['variant']='EDGE'
valid('StrategyModel',bad,False,'edge cannot bypass required device strategy')
bad['variant']='QUANTIZED'
valid('StrategyModel',bad,False,'quantized cannot bypass required quantization strategy')
bad['variant']='FINETUNED'
valid('StrategyModel',bad,False,'finetuned model must identify its source model')
bad['source_model']={'id':uid,'version':'1','content_hash':hash_}
valid('StrategyModel',bad,True,'finetuned strategy retains source lineage')
qual={'decision':'APPROVE','scope_hash':hash_,'reason':'format verification','basis':'FORMAT_ONLY_VALIDATION','change_validation_id':uid,'previous_qualification_id':uid}
valid('op032Request',qual,True,'format exception references evidence and old qualification')
bad=copy.deepcopy(qual);del bad['change_validation_id']
valid('op032Request',bad,False,'format exception without independent record rejected')
bad=copy.deepcopy(qual);bad['decision']='REVOKE'
valid('op032Request',bad,False,'exception cannot disguise a revocation command')
batch={'task_id':uid,'purpose':'FORMAL_SCORE','protocol_ref':vr,'material_refs':[vr],'previous_batch_id':uid,'correction_reason':'correct factual error'}
valid('op025Request',batch,True,'correction batch names previous round')
bad=copy.deepcopy(batch);del bad['correction_reason']
valid('op025Request',bad,False,'correction requires explicit reason')
protocol={'reviewers_per_unit':2,'blind_object':True,'blind_auto_score':True,'conflict_rule_ref':vr,'arbitration_required':True,'audit_sample_rule_ref':vr,'independence_rule_ref':vr,'lock_roles':['QUALITY_REVIEWER']}
valid('ReviewProtocol',protocol,True,'formal first-round double blind protocol')
for key in ['blind_object','blind_auto_score']:
 bad=copy.deepcopy(protocol);bad[key]=False
 valid('ReviewProtocol',bad,False,'formal review cannot disable '+key)
valid('ReviewProtocolDraft',{'blind_object':False},True,'draft can retain an unresolved blind setting')
sub={'expected_version':1,'decision':'ENABLE','config_hash':hash_,'validation_ref':vr,'reason':'approved scope'}
valid('SubscriptionDecision',sub,True,'subscription enable references validation')
bad=copy.deepcopy(sub);del bad['validation_ref']
valid('SubscriptionDecision',bad,False,'unvalidated enable rejected')
bad['decision']='DISABLE'
valid('SubscriptionDecision',bad,True,'disable does not wait on a new validation')
valid('ProposalDecision',{'expected_version':1,'decision':'CANCEL','reason':'no longer needed'},True,'suggestion cancel has own reason and CAS')
valid('ProposalDecision',{'expected_version':1,'decision':'CANCEL_TASK','reason':'wrong domain'},False,'suggestion decision cannot cancel formal task')
valid('op042Request',{'expected_version':1,'accepted_paths':[]},False,'empty adoption is not a hidden reject command')
valid('DiagnosisDecision',{'expected_version':1,'decision':'CONFIRM','category':'DATA','evidence_ids':[uid],'reason':'source conflict'},True,'human diagnosis confirms a controlled category')
bad={'expected_version':1,'decision':'CONFIRM','category':'DATA','evidence_ids':[],'reason':'guess'}
valid('DiagnosisDecision',bad,False,'diagnosis confirmation needs facts')
check('patch is idempotent',patch.apply(api,catalog,operations)==(api,catalog,operations))
check('nine new operation IDs are unique',len([x for x in catalog if 146<=int(x['id'][2:])<=154])==9)
check('preview uses existing IMPORT command',any(x['command_type']=='IMPORT' and 'op146' in x['operation_ids'] for x in operations['commands']))
db=json.loads((D/'database/catalog.json').read_text());tables={t['name']:t for t in db}
sql=(D/'database/schema.sql').read_text();parse_sql(sql)
check('119-table DDL parses',len(tables)==119)
check('one successor per correction round', 'previous_batch_id' in tables['review.batch']['unique'] and 'round_root_id,round_no' in tables['review.batch']['unique'])
check('correction locks prior scope and terminal state','SELECT * INTO STRICT prior FROM review.batch' in sql and "prior.state NOT IN ('LOCKED','CANCELLED')" in sql)
check('new source histories are immutable',all(tables[t]['immutable'] for t in ['registry.source_disclosure','workflow.requirement_revision','workflow.requirement_confirmation','assistance.proposal_decision','integration.subscription_decision','results.diagnosis_decision']))
check('all example-bearing records persist origin and its exact source',all({'record_origin','source_example_ref'}<={c['name'] for c in tables[t]['columns']} for t in ['registry.asset','registry.object_version','workflow.task']))
check('budget adjustment preserves immutable independent approval facts',tables['dispatch.budget_ledger']['immutable'] and {'request_ref','approval_ref','applicant_id','approved_by','limit_before','limit_after'}<={c['name'] for c in tables['dispatch.budget_ledger']['columns']})
check('all referenced DB tables exist',all(c['ref'] is None or c['ref'] in tables for t in db for c in t['columns']))
event=json.loads((D/'contracts/events.schema.json').read_text());Draft202012Validator.check_schema(event)
check('egress and alert events are explicit',{'egress.blocked','alert.raised'}<=event['$defs'].keys())
arch=json.loads((D/'architecture-mapping.json').read_text())
check('every physical table has a component owner',set(tables)<={t for c in arch['components'] for t in c['record_tables']})
check('formal base model delivery is B3',next(c for c in arch['capability_scenarios'] if c['id']=='M01')['work_packages']==['WP-34'])
print(json.dumps({'checks':len(passed),'passed':passed,'http_after_pending_patch':len(catalog),'schemas':len(schemas),
 'tables':len(tables),'execution_limit':'Schema positive/negative tests and PostgreSQL DDL parse only; business transactions and live runtime acceptance remain unexecuted.'},ensure_ascii=False,indent=2))
