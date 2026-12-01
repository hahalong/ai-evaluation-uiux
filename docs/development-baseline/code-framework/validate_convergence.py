"""Validate design contracts and SQL syntax; does not claim platform acceptance."""
from __future__ import annotations
import copy
import json
import re
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker
from referencing import Registry, Resource
from referencing.jsonschema import DRAFT202012
from pglast import parse_sql

ROOT = Path(__file__).resolve().parents[1]
CONTRACTS = ROOT / "contracts"
def read(name): return json.loads((ROOT / name).read_text())
api = read("contracts/openapi.json")
events = read("contracts/events.schema.json")
schemas = api["components"]["schemas"]
registry = Registry().with_resources([
    ((CONTRACTS / "openapi.json").as_uri(), Resource.from_contents(api, default_specification=DRAFT202012)),
    ((CONTRACTS / "events.schema.json").as_uri(), Resource.from_contents(events)),
])
checks = []
def expect(name, value=True):
    assert value, name
    checks.append(name)
def valid(name, instance):
    validator = Draft202012Validator({"$ref": (CONTRACTS / "openapi.json").as_uri()+"#/components/schemas/"+name}, registry=registry, format_checker=FormatChecker())
    return validator.is_valid(instance)
uid = "00000000-0000-4000-8000-000000000001"
hash_value = "a" * 64
for schema in schemas.values(): Draft202012Validator.check_schema(schema)
expect("all OpenAPI schemas conform to JSON Schema 2020-12")
operations = {op["operationId"]: op for methods in api["paths"].values() for op in methods.values() if isinstance(op, dict) and "operationId" in op}
expect("stable base and explicitly owned extension operation IDs", set(operations) == {"op"+str(n).zfill(3) for n in range(1,115)} | set(read('contracts/extension-ownership.json')))
for op in operations.values():
    expect(op["operationId"]+" security scheme exists", all(k in api["components"]["securitySchemes"] for sec in op.get("security",[]) for k in sec))
api_catalog = read("contracts/api-catalog.json")
async_ops = {x["id"] for x in api_catalog if x["async_"]}
commands = read("contracts/operation-registry.json")["commands"]
registered = [op for x in commands for op in x["operation_ids"]]
expect("every 202 has one command owner", set(registered) == async_ops and len(registered) == len(set(registered)))
tables = read("database/catalog.json")
table_names = {t["name"] for t in tables}
expect("all operation owners exist", all(x["owner_kind"] in table_names for x in commands))
expect("integration may only query own subscription trigger", "integration" in operations["op045"]["security"][1] and operations["op045"]["x-query-authorization"]["integration"] == {"command_type":"TRIGGER_ACCEPT","subscription":"token.subscription_id","requested_by":"token.service_id"})

expect("empty draft accepted", valid("PlanDraftConfig", {}))
expect("incomplete automatic draft accepted", valid("PlanDraftConfig", {"acquisition_mode":"AUTO"}))
expect("draft rejects invalid enum", not valid("PlanDraftConfig", {"acquisition_mode":"GUESS"}))
expect("draft rejects unknown field", not valid("PlanDraftConfig", {"fabricated_object":uid}))
examples = read("contracts/plan-examples.json")
for example in examples:
    expect(example["name"]+" PlanConfig", valid("PlanConfig", example["input"]))
    expect(example["name"]+" PlanIR", valid("PlanIR", example["output"]))
formal = copy.deepcopy(examples[0]["input"]); formal.pop("object_version_id")
expect("formal freeze rejects missing object", not valid("PlanConfig", formal))
reference = copy.deepcopy(next(x for x in examples if x["name"] == "reference-lock")["input"])
expect("reference preparation has no fake object", "object_version_id" not in reference and valid("PlanConfig", reference))
reference["reference_material_origin"] = "OBJECT_EXECUTION"
expect("reference with executed materials requires real object", not valid("PlanConfig", reference))
formal_context = {"kind":"FORMAL","flow_id":uid,"unit_id":uid,"item_key":"sample-1"}
expect("formal context includes flow", valid("EvidenceContext", formal_context))
formal_context.pop("flow_id")
expect("formal context rejects missing flow", not valid("EvidenceContext", formal_context))
expect("pilot cannot pretend formal ownership", not valid("EvidenceContext", {"kind":"PILOT","pilot_id":uid,"item_key":"p1","flow_id":uid}))
stage = {"import_id":uid,"row_key":"row-1","sealed_object_ref":"sealed/key","content_hash":hash_value}
expect("reference staging precedes sample creation", valid("op056Request", stage))
stage.pop("row_key")
expect("reference stage needs stable row key", not valid("op056Request", stage))
attach = {"import_id":uid,"row_key":"row-1","sample_id":uid,"reference_version_id":uid,"content_hash":hash_value,"expected_stage_version":1}
expect("reference attach exact tuple accepted", valid("op109Request", attach))
attach.pop("reference_version_id")
expect("reference attach rejects incomplete tuple", not valid("op109Request", attach))
grant = {"lease_id":uid,"resource_id":uid,"resource_epoch":1,"generation":uid,"expires_at":"2026-12-01T00:00:00Z"}
expect("grant includes recovery generation", valid("ResourceGrant",grant))
grant.pop("generation")
expect("grant without generation rejected",not valid("ResourceGrant",grant))
heartbeat = {"sequence":0,"generation":uid,"resource_grants":[{"lease_id":uid,"resource_epoch":1}]}
expect("manual heartbeat without work attempt", valid("op111Request", heartbeat))
heartbeat["work_attempt_id"] = uid
expect("manual heartbeat rejects invented work attempt", not valid("op111Request",heartbeat))
effort = {"activity":"REVIEW","duration_minutes":30,"activity_date":"2026-12-01","source":"MANUAL","notes":"有效评审工时，不含等待"}
expect("manual effort has no price prerequisite", valid("op112Request", effort))
effort["duration_minutes"] = 0
expect("zero duration rejected", not valid("op112Request",effort))
effort["duration_minutes"] = 30; effort["recorded_by"] = "someone_else"
expect("caller cannot choose recorded actor",not valid("op112Request",effort))
expect("effort confirmation uses explicit revision",valid("op113Request",{"expected_revision":0,"decision":"ACCEPTED","reason":"已核实"}))
effort_query = {x["name"]:x for x in operations["op114"]["parameters"] if x["in"] == "query"}
expect("effort read defaults self with bounded pagination",effort_query["view"]["schema"]["default"] == "self" and effort_query["limit"]["schema"]["maximum"] == 100)
expect("effort read returns decisions and correction history",set(["confirmation_revision","confirmation_history","correction_chain","latest_decision","allowed_actions"]) <= set(schemas["EffortEntryView"]["required"]))
expect("formal quality is required even when gate is missing","quality_conclusion" in schemas["SnapshotView"]["required"] and not schemas["SnapshotView"].get("allOf"))
expect("snapshot state is publication fact",schemas["SnapshotView"]["properties"]["publication_state"] == {"type":"string","const":"PUBLISHED"})

event_examples = read("contracts/event-examples.json")
for sample in event_examples:
    expect(sample["type"]+" canonical envelope", valid("EventEnvelope",sample["valid"]))
    expect(sample["type"]+" incompatible major rejected",not valid("EventEnvelope",sample["invalid"]))
work = copy.deepcopy(next(x["valid"] for x in event_examples if x["type"] == "work.completed"))
routes = read("contracts/work-routing.json")
expect("seven unique kinds/handlers", len(routes["routes"]) == 7 and {r["kind"] for r in routes["routes"]} == set(routes["kinds"]))
for route in routes["routes"]:
    work["payload"].update(kind=route["kind"],result_kind=route["kind"],owner_kind=route["owner_kind"])
    expect(route["kind"]+" completion contract", valid("EventEnvelope",work))
work["payload"]["owner_kind"] = "assistance.proposal"
expect("worker cannot choose arbitrary owner",not valid("EventEnvelope",work))
review = copy.deepcopy(next(x["valid"] for x in event_examples if x["type"] == "review.completed"))
review["payload"]["purpose"] = "REFERENCE_LOCK"
expect("reference lock completion has explicit purpose",valid("EventEnvelope",review))
pack = next(x for x in read("contracts/event-contracts.json") if x["type"] == "pack.revoked")
expect("revocation has four cache consumers plus workflow",{r["consumer_name"] for r in pack["consumer_routes"]} == {"access_api.authorization_cache","policy.authorization_cache","dispatch.authorization_cache","reference.authorization_cache","workflow.stop_new_actions"})

sql = (ROOT / "database/schema.sql").read_text()
statement_count = len(parse_sql(sql))
expect("fresh DDL parses",statement_count > 1000)
expect("one transaction covers entire DDL",len(re.findall(r"^COMMIT;",sql,re.M))==1 and sql.rstrip().endswith("COMMIT;"))
for t in tables:
    match = re.search(r"CREATE TABLE "+re.escape(t["name"])+r" \(\n(.*?)\n\);",sql,re.S)
    expect(t["name"]+" DDL/catalog present",match is not None)
    body = match.group(1)
    expect(t["name"]+" fields match catalog",all(re.search(r"\b"+re.escape(c["name"])+r"\s+"+re.escape(c["type"]),body) for c in t["columns"]))
    expect(t["name"]+" foreign targets exist", all(c["ref"] is None or c["ref"] in table_names for c in t["columns"]))
expect("cross-flow adoption and score evidence have SQL guards","CROSS_FLOW_ADOPTION" in sql and "CROSS_FLOW_SCORE_EVIDENCE" in sql)
expect("effort view only accepted unsuperseded records","CREATE VIEW dispatch.effective_effort" in sql and "accepted descendants" in sql)
result = {"status":"PASS","scope":"design contract schemas, positive/negative examples, route ownership, catalog/DDL consistency and SQL syntax; not production authorization/transaction acceptance",
          "checks_passed":len(checks),"operations":len(operations),"tables":len(tables),"event_types":len(event_examples),"sql_statements":statement_count,"checks":checks}
(CONTRACTS / "validation-results.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:v for k,v in result.items() if k!="checks"},ensure_ascii=False))
