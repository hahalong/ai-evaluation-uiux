"""详细设计协议示例；仅描述合同，没有可运行业务实现。"""
from dataclasses import dataclass
from typing import Protocol, Mapping, Any, Sequence

@dataclass(frozen=True)
class RequestContext:
    project_id: str
    principal_id: str
    purpose: str
    correlation_id: str
    policy_version: int
    trace_id: str | None = None

@dataclass(frozen=True)
class VersionRef:
    id: str
    version: str
    content_hash: str

class UnitOfWork(Protocol):
    def commit(self) -> None: ...
    def rollback(self) -> None: ...

class RegistryPort(Protocol):
    def resolve_exact(self, ctx: RequestContext, refs: Sequence[VersionRef]) -> Sequence[Mapping[str, Any]]: ...

class FreezePort(Protocol):
    def freeze(self, ctx: RequestContext, plan_id: str, expected_version: int,
               config_hash: str, preflight_id: str, confirmations: Sequence[str],
               uow: UnitOfWork) -> VersionRef: ...

class DispatchPort(Protocol):
    def enqueue(self, ctx: RequestContext, owner_kind: str, owner_id: str,
                node_id: str | None, kind: str, logical_intent: str,
                spec_ref: VersionRef, uow: UnitOfWork) -> str: ...
    def claim(self, ctx: RequestContext, worker_id: str,
              capabilities: Mapping[str, Any], uow: UnitOfWork) -> Mapping[str, Any] | None: ...

class ExecutionAdapter(Protocol):
    def prepare(self, execution_bundle: Mapping[str, Any]) -> Mapping[str, Any]: ...
    def submit(self, action_id: str, action_token: str) -> Mapping[str, Any]: ...
    def query(self, external_job_id: str) -> Mapping[str, Any]: ...
    def cancel(self, external_job_id: str) -> Mapping[str, Any]: ...
    def artifacts(self, external_job_id: str) -> Sequence[VersionRef]: ...
    def cleanup(self, external_job_id: str) -> Mapping[str, Any]: ...

class ScoringAdapter(Protocol):
    def score(self, scoring_bundle: Mapping[str, Any]) -> Sequence[Mapping[str, Any]]: ...

class EvidencePort(Protocol):
    def read_projection(self, ctx: RequestContext, refs: Sequence[VersionRef]) -> Mapping[str, Any]: ...

class AggregationPort(Protocol):
    def refresh(self, ctx: RequestContext, flow_id: str,
                selection_ref: VersionRef, uow: UnitOfWork) -> str: ...

class SnapshotReader(Protocol):
    """CT26/RG03: same-process read-only projection; cannot grant acceptance."""
    def get_projection(self, ctx: RequestContext, snapshot_id: str) -> Mapping[str, Any]: ...

@dataclass(frozen=True)
class UsageRecord:
    source_system: str
    source_event_id: str
    category: str
    quantity: float
    unit: str
    charge_item: str
    pricing_state: str
    task_id: str | None = None
    work_attempt_id: str | None = None
    review_batch_id: str | None = None

class UsageService(Protocol):
    """CT29: trusted control callers use this Port, not a fabricated Worker identity."""
    def record(self, ctx: RequestContext, usage: UsageRecord, uow: UnitOfWork) -> str: ...

class ReferenceClient(Protocol):
    """Separate HTTPS process. Calls occur AFTER the caller's DB transaction commits.

    Reference-local transactions produce idempotent receipts. Never pass a UoW
    across this boundary. Candidate publication checks the stored attach receipt.
    """
    def attach_stage(self, ctx: RequestContext, stage_id: str,
                     command: Mapping[str, Any], idempotency_key: str) -> Mapping[str, Any]: ...
    def link_candidate(self, ctx: RequestContext, command: Mapping[str, Any],
                       idempotency_key: str) -> Mapping[str, Any]: ...

class ManualLeaseService(Protocol):
    def heartbeat(self, ctx: RequestContext, manual_execution_id: str,
                  command: Mapping[str, Any], uow: UnitOfWork) -> Mapping[str, Any]: ...
