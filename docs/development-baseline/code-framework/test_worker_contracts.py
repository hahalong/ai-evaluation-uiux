"""Check Worker routing/projection contracts; no backend or document generation.

Requires jsonschema. Run this file with Python from any current directory.
"""
import ast
import copy
import json
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker
from referencing import Registry, Resource
from referencing.jsonschema import DRAFT202012

ROOT = Path(__file__).resolve().parents[3]
BASE = ROOT / 'docs/development-baseline'
spec = json.loads((BASE / 'contracts/openapi.json').read_text())
schemas = spec['components']['schemas']
config = json.loads((BASE / 'code-framework/config.schema.json').read_text())
plugin_path = ROOT / 'docs/interface-directory/plugin-contracts.schema.json'
plugin = json.loads(plugin_path.read_text())
checks = []
for schema in [*schemas.values(), config, plugin]:
    Draft202012Validator.check_schema(schema)
def check(label, schema, value, valid=True, registry=None):
    options = {"registry": registry} if registry is not None else {}
    errors = list(Draft202012Validator(schema, format_checker=FormatChecker(), **options).iter_errors(value))
    assert bool(errors) != valid, (label, [e.message for e in errors])
    checks.append(label)
def api(label, name, value, valid=True):
    check(label, {'$ref': '#/components/schemas/' + name, 'components': spec['components']}, value, valid)
uid = '11111111-1111-4111-8111-111111111111'
hash_value = 'a' * 64
version = {'id': uid, 'version': '1.0', 'content_hash': hash_value}
epoch = {'work_id': uid, 'work_attempt_id': uid, 'generation': uid, 'epoch': 1, 'config_hash': hash_value, 'material_hash': hash_value}
common = {**epoch, 'pilot_id': uid, 'kind': 'PILOT', 'phase_result_key': 'pilot-1/config/phase/group-1'}
execute = {**common, 'phase': 'EXECUTE', 'allowed_purposes': ['PILOT_EXECUTE'], 'object_ref': version, 'access_profile_ref': version, 'executor_ref': version, 'execution_cases': [{'case_ref': version, 'input_refs': [], 'inputs': {'query': 'approved input'}, 'steps': []}], 'resource_grants': []}
api('independent pilot execute has no formal identifiers', 'PilotBundle', execute)
bad = copy.deepcopy(execute); bad['reference_grant_id'] = uid
api('pilot execute cannot receive reference grant', 'PilotBundle', bad, False)
bad = copy.deepcopy(execute); bad['spec'] = {'expected_observation': 'secret'}
api('pilot execute cannot receive full control spec', 'PilotBundle', bad, False)
bad = copy.deepcopy(execute); bad['allowed_purposes'] = ['PILOT_EXECUTE', 'PILOT_SCORE']
api('pilot mixed-purpose identity rejected', 'PilotBundle', bad, False)
cases = [{'case_ref': version, 'category': k, 'expected_observation': 'control-only expected result'} for k in ['POSITIVE', 'NEGATIVE', 'MISSING_EVIDENCE', 'FAULT']]
start = {'plan_id': uid, 'config_hash': hash_value, 'expected_version': 1, 'cases': cases, 'acquisition_mode': 'AUTO', 'scoring_mode': 'AUTO', 'limits_ref': version}
score = {**common, 'phase': 'SCORE', 'allowed_purposes': ['PILOT_SCORE'], 'spec': start, 'evidence_refs': [version], 'scorer_ref': version, 'metric_refs': [version], 'reference_grant_id': uid, 'resource_grants': []}
api('independent pilot scoring has no formal score job', 'PilotBundle', score)
bad = copy.deepcopy(score); bad['object_ref'] = version
api('pilot scoring cannot receive object execution config', 'PilotBundle', bad, False)
api('unknown pilot phase rejected', 'PilotBundle', {**score, 'phase': 'REVIEW'}, False)
validation_payload = {'validation_id': uid, 'config_hash': hash_value, 'material_hash': hash_value, 'checks': [{'check_ref': version, 'outcome': 'PASS', 'validity': 'VALID', 'evidence_ids': [uid], 'reason': 'observed expected behavior'}], 'cleanup_evidence_ids': []}
work = {'work_attempt_id': uid, 'generation': uid, 'epoch': 1, 'status': 'SUCCEEDED', 'retryable': False, 'config_hash': hash_value, 'material_hash': hash_value, 'result_kind': 'VALIDATION', 'result_ref': uid, 'result_hash': hash_value, 'result_payload': validation_payload}
api('validation result commits inside existing completion', 'WorkCompletion', work)
bad = copy.deepcopy(work); del bad['result_payload']
api('validation success without typed result rejected', 'WorkCompletion', bad, False)
bad = copy.deepcopy(work); bad['result_payload']['approved_by'] = 'worker'
api('worker cannot approve qualification', 'WorkCompletion', bad, False)
execute_result = {'pilot_id': uid, 'config_hash': hash_value, 'material_hash': hash_value, 'phase': 'EXECUTE', 'case_results': [{'case_ref': version, 'material_status': 'READY', 'evidence_ids': [uid], 'reason': 'material collected'}], 'cleanup_evidence_ids': []}
pilot_work = {**work, 'result_kind': 'PILOT', 'result_payload': execute_result}
api('pilot execute phase typed completion', 'WorkCompletion', pilot_work)
metric = {'metric_version_id': uid, 'raw_unit': 'boolean', 'unit': 'boolean', 'validity': 'VALID', 'judgment': 'PASS', 'evidence_ids': [uid], 'mapping_version': '1'}
score_result = {'pilot_id': uid, 'config_hash': hash_value, 'material_hash': hash_value, 'phase': 'SCORE', 'case_results': [{'case_ref': version, 'metric_results': [metric], 'evidence_ids': [uid]}]}
api('pilot score phase typed completion', 'WorkCompletion', {**pilot_work, 'result_payload': score_result})
api('pilot wrong owner payload rejected', 'WorkCompletion', {**pilot_work, 'result_payload': validation_payload}, False)
api('formal score cannot submit independent result inline', 'WorkCompletion', {**work, 'result_kind': 'SCORE'}, False)
legacy = {k: v for k, v in work.items() if k != 'result_payload'}; legacy['result_kind'] = 'SCORE'
api('existing formal completion remains valid', 'WorkCompletion', legacy)
heartbeat = {'expires_at': '2026-12-02T04:00:00Z', 'work_grant': 'signed-purpose-scoped-token', 'control': {'action': 'CONTINUE', 'allowed_actions': ['prepare', 'submit', 'query', 'artifacts', 'cleanup']}}
api('continue heartbeat', 'op050Response', heartbeat)
cancel = {'action': 'CANCEL', 'command_id': uid, 'reason_code': 'USER_CANCEL', 'requested_at': '2026-12-02T03:00:00Z', 'deadline_at': '2026-12-02T03:01:00Z', 'allowed_actions': ['query', 'cancel', 'artifacts', 'cleanup']}
api('cancel heartbeat preserves restricted cleanup', 'op050Response', {**heartbeat, 'control': cancel})
bad = copy.deepcopy(cancel); bad['allowed_actions'].append('submit')
api('cancel cannot authorize new submit', 'op050Response', {**heartbeat, 'control': bad}, False)
bad = copy.deepcopy(cancel); del bad['command_id']
api('cancel requires traceable command', 'op050Response', {**heartbeat, 'control': bad}, False)
report = {'report_id': uid, 'snapshot_id': uid, 'disclosure_scope_hash': hash_value, 'upload_id': uid, 'content_hash': hash_value}
api('report upload commits without unit context', 'op060Request', report)
api('legacy registered report file remains valid', 'op060Request', {'report_id': uid, 'snapshot_id': uid, 'disclosure_scope_hash': hash_value, 'file_id': uid})
api('report cannot give conflicting artifact references', 'op060Request', {**report, 'file_id': uid}, False)
bad = copy.deepcopy(report); del bad['content_hash']
api('report upload requires content digest', 'op060Request', bad, False)
worker = {'role': 'worker', 'generation': uid, 'service_key_file': '/run/secrets/worker', 'egress_policy_version': '1', 'worker_id': 'exec-1', 'pool': 'api', 'build_digest': 'sha256:' + hash_value, 'protocol_version': '1', 'component_versions': {'executor': '1'}, 'capabilities': ['api'], 'allowed_work_kinds': ['EXECUTE'], 'allowed_purposes': ['EXECUTION'], 'slots': 1, 'worker_gateway_endpoint': 'https://worker-gateway:8001', 'network_zone': 'execution', 'heartbeat_interval_ms': 5000, 'request_timeout_ms': 2000, 'max_missed_heartbeats': 2}
check('worker configuration contains explicit registration claims', config, worker)
check('worker cannot self-set approved registry', config, {**worker, 'approved_workers': []}, False)
check('worker cannot have database secret', config, {**worker, 'database_secret_file': '/run/secrets/db'}, False)
check('execution worker cannot configure reference endpoint', config, {**worker, 'reference_endpoint': 'https://reference-api:8002'}, False)
check('zero worker slots rejected', config, {**worker, 'slots': 0}, False)
context = {'invocation_id': uid, 'project_id': uid, 'binding': {'binding_id': uid, 'version': '1', 'build_digest': hash_value, 'protocol_version': '1.0', 'capabilities': ['prepare', 'submit', 'query', 'cancel', 'artifacts', 'cleanup', 'score'], 'qualification_ref': uid}, 'purpose': 'EXECUTION', 'epoch': 1, 'deadline_at': '2026-12-02T04:00:00Z', 'limit': {'parallelism': 1, 'max_items': 4}}
registry = Registry().with_resource((BASE/'contracts/openapi.json').as_uri(), Resource.from_contents(spec, default_specification=DRAFT202012)).with_resource(plugin_path.as_uri(), Resource.from_contents({**plugin, '$id': plugin_path.as_uri()}, default_specification=DRAFT202012))
check('plugin prepare accepts real pilot execute context', {'$ref': plugin_path.as_uri() + '#/$defs/PrepareRequest'}, {'context': context, 'bundle': execute}, registry=registry)
check('plugin score accepts real pilot score context', {'$ref': plugin_path.as_uri() + '#/$defs/ScoreRequest'}, {'context': {**context, 'purpose': 'SCORING'}, 'bundle': score, 'metric_mapping_version': '1'}, registry=registry)
check('plugin prepare cannot accept pilot scoring projection', {'$ref': plugin_path.as_uri() + '#/$defs/PrepareRequest'}, {'context': context, 'bundle': score}, False, registry=registry)
routing = json.loads((BASE/'contracts/work-routing.json').read_text())
expected = {'IMPORT': 'ingestion', 'VALIDATION': 'registry', 'PILOT': 'plan_compiler', 'CALIBRATION': 'assessment', 'SCORE': 'assessment', 'REPORT': 'aggregation', 'EXECUTE': 'workflow'}
assert len(routing['routes']) == len(expected)
for row in routing['routes']:
    assert row['queue'] == 'eval.work.' + row['kind'].lower() + '.' + expected[row['kind']] + '.v2'
    assert row['routing_key'] == 'work.completed.' + row['kind'].lower()
    assert row['consumer_runtime'] == 'apps/control'
checks.append('seven original completion queues retained; control is consumer')
operation_ids = {op['operationId'] for methods in spec['paths'].values() for op in methods.values() if isinstance(op, dict) and 'operationId' in op}
assert operation_ids == {op['id'] for op in json.loads((BASE/'contracts/api-catalog.json').read_text())}
assert {f'op{i:03d}' for i in range(1, 115)} <= operation_ids
compile((ROOT/'scripts/complete-interface-inventory.py').read_text(), 'interface-source', 'exec')
print(json.dumps({'checks': len(checks), 'passed': checks, 'schemas': len(schemas), 'http_operations': len(operation_ids), 'work_queues': 7, 'runtime_implementation': 'not executed; cross-field authorization and transactions remain implementation acceptance'}, ensure_ascii=False, indent=2))
