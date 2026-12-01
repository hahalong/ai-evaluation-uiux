"""Validate the EX09 design contract without regenerating published artifacts.

Run from any directory with Python and jsonschema installed:
    python docs/development-baseline/code-framework/test_device_measurement_contract.py

Checks Schema shape, references, and positive/negative payload examples. Runtime
permissions, equality, lease-window checks, and sampling are specified server
rules, not an assertion that the evaluation backend has been implemented.
"""
import ast, copy, json
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker
R=Path(__file__).resolve().parents[3]
p=json.loads((R/'docs/development-baseline/contracts/openapi.json').read_text())
s=p['components']['schemas']
for schema in s.values(): Draft202012Validator.check_schema(schema)
def refs(v):
 if isinstance(v,dict):
  if '$ref' in v and v['$ref'].startswith('#/'):
   x=p
   for k in v['$ref'][2:].split('/'):x=x[k.replace('~1','/').replace('~0','~')]
  for x in v.values():refs(x)
 elif isinstance(v,list):
  for x in v:refs(x)
refs(p)
checks=[]
def check(name,typ,data,expected=True):
 schema={'$ref':'#/components/schemas/'+typ,'components':p['components']}
 errors=list(Draft202012Validator(schema,format_checker=FormatChecker()).iter_errors(data))
 assert bool(errors)!=expected,(name,[e.message for e in errors])
 checks.append(name)
uid='11111111-1111-4111-8111-111111111111'; h='a'*64
version={'id':uid,'version':'1.0','content_hash':h}
context={'kind':'FORMAL','unit_id':uid,'item_key':'sample-1','flow_id':uid}
grant={'lease_id':uid,'resource_id':uid,'resource_epoch':1,'expires_at':'2026-12-02T03:01:00Z','generation':uid}
plan={'plan_key':'edge-hot-latency','collector_ref':version,'object_version_id':uid,'device_id':'approved-device-1','runtime_ref':version,'collection_mode':'REAL_DEVICE','measurement_kind':'HOT_LATENCY','metric':'LATENCY_MS','warmup_count':3,'load_rule_ref':version,'window_duration_ms':1000,'sampling_interval_ms':100,'max_samples':10,'clock_source':'device-monotonic-v1'}
check('approved measurement plan','DeviceMeasurementPlan',plan)
bad=copy.deepcopy(plan);bad['metric']='MEMORY_BYTES';check('metric/kind mismatch rejected','DeviceMeasurementPlan',bad,False)
bad=copy.deepcopy(plan);bad['sampling_interval_ms']=0;check('zero sample interval rejected','DeviceMeasurementPlan',bad,False)
measurement={'device_id':plan['device_id'],'runtime_version':'1.0','object_version_id':uid,'warmup_count':3,'window_start':'2026-12-02T03:00:00Z','window_end':'2026-12-02T03:00:01Z','clock_source':plan['clock_source'],'metric':'LATENCY_MS','samples':[{'offset_ms':0,'value':10},{'offset_ms':100,'value':12}],'plan_key':plan['plan_key'],'measurement_kind':'HOT_LATENCY','collection_mode':'REAL_DEVICE','availability':'AVAILABLE'}
check('collector measurement without server file id','DeviceMeasurement',measurement)
request={'upload_id':uid,'attempt_id':uid,'source_namespace':'EX09','source_record_id':uid+':edge-hot-latency:2026-12-02T03:00:00Z','source_version':'device-measurement/1.0','source_kind':'DEVICE_MEASUREMENT','actual':measurement,'context':context,'content_hash':h}
check('measurement via existing op054','op054Request',request)
for field in ['upload_id','attempt_id','content_hash','context']:
 bad=copy.deepcopy(request);del bad[field];check('measurement requires '+field,'op054Request',bad,False)
bad=copy.deepcopy(request);bad['actual']['raw_file_id']=uid;check('client file id rejected','op054Request',bad,False)
bad=copy.deepcopy(request);bad['actual']['samples']=[];check('AVAILABLE empty measurements rejected','op054Request',bad,False)
unavailable=copy.deepcopy(request);unavailable['actual'].update(samples=[],availability='UNAVAILABLE',reason_code='CLOCK_UNSYNCHRONIZED');check('unavailable material preserves cause','op054Request',unavailable)
bad=copy.deepcopy(unavailable);del bad['actual']['reason_code'];check('unavailable without cause rejected','op054Request',bad,False)
bad=copy.deepcopy(request);bad['context']={'kind':'PILOT','pilot_id':uid,'item_key':'sample-1'};check('formal collector cannot fabricate pilot context','op054Request',bad,False)
legacy={'upload_id':uid,'source_namespace':'legacy-engine','source_record_id':'record-1','source_version':'1','source_kind':'OUTPUT','actual':{'text':'result'},'context':{'kind':'PILOT','pilot_id':uid,'item_key':'sample-1'},'content_hash':h}
check('legacy nonmeasurement op054 unchanged','op054Request',legacy)
bundle={'manifest_id':uid,'unit_id':uid,'work_id':uid,'work_attempt_id':uid,'run_id':uid,'trial_id':uid,'attempt_id':uid,'inputs':{},'input_file_refs':[],'steps':[],'budget_limits':{},'epoch':1,'expires_at':grant['expires_at'],'resource_grants':[grant],'generation':uid,'kind':'EXECUTE','config_hash':h,'material_hash':h,'flow_id':uid,'device_measurement_plans':[plan]}
collect_input={'bundle':bundle,'plan_key':plan['plan_key'],'resource_grant':grant,'context':context}
check('collector existing work plus resource grant','DeviceMeasurementCollectInput',collect_input)
bad=copy.deepcopy(collect_input);del bad['bundle']['device_measurement_plans'];check('collector without frozen projection rejected','DeviceMeasurementCollectInput',bad,False)
bad=copy.deepcopy(collect_input);del bad['resource_grant'];check('collector without scoped resource grant rejected','DeviceMeasurementCollectInput',bad,False)
result={'measurement':measurement,'context':context,'raw_artifact_path':'measurements/window.json','raw_sha256':h,'raw_byte_size':1000}
check('collector result retains artifact and context','DeviceMeasurementCollection',result)
bad=copy.deepcopy(result);bad['measurement']['raw_file_id']=uid;check('collector cannot assign server file id','DeviceMeasurementCollection',bad,False)
persisted=copy.deepcopy(measurement);persisted['raw_file_id']=uid;check('persisted evidence can contain server file id','DeviceMeasurement',persisted)
for typ in ['PlanIR','ExecutionBundle']:
 assert s[typ]['properties']['device_measurement_plans']['items']['$ref']=='#/components/schemas/DeviceMeasurementPlan'
checks.append('frozen PlanIR and execution projection share exact typed measurement plan')
source=(R/'scripts/complete-interface-inventory.py').read_text();compile(source,'complete-interface-inventory.py','exec');tree=ast.parse(source)
fn=next(n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name=='complete')
specs=next(ast.literal_eval(n.value)for n in fn.body if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='specs'for t in n.targets))
port=next(x for x in specs if x[0]=='EX09');old=next(x for x in specs if x[0]=='EX07')
assert port[1]=='DeviceMeasurementCollector.collect' and port[2:6]==('执行器','执行器','3','3')
assert old[1]=='TerminalObserver.observe'and old[4:6]==('4','4')
code_fn=next(n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name=='code_boundary')
ns={'MODULE_PATHS':{'执行器':'execution'}};exec(compile(ast.Module(body=[code_fn],type_ignores=[]),'boundary','exec'),ns)
boundary=ns['code_boundary']({'id':'EX09','kind':'插件接口','providers':['执行器'],'callers':['执行器']})
assert 'plugins/tools' in boundary and '无DB/MQ凭据' in boundary
checks.append('EX09 P03 tools port; EX07 remains P04 terminal observer')
operation_ids={op['operationId'] for methods in p['paths'].values() for op in methods.values() if isinstance(op,dict) and 'operationId' in op}
assert operation_ids=={op['id'] for op in json.loads((R/'docs/development-baseline/contracts/api-catalog.json').read_text())}
assert {f'op{i:03d}' for i in range(1,115)}<=operation_ids
print(json.dumps({'schemas':len(s),'schema_syntax_and_local_refs':'pass','checks':len(checks),'passed':checks,'http_operations':len(operation_ids),'note':'Runtime equality/current grants/window checks are specified server guards; no backend implementation claimed.'},ensure_ascii=False,indent=2))
