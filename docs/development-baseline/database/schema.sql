-- AI评测平台开发设计基线 2026-12-01；PostgreSQL 17目标。完整新建DDL；非生产增量迁移。

BEGIN;

CREATE SCHEMA IF NOT EXISTS access;

CREATE SCHEMA IF NOT EXISTS assessment;

CREATE SCHEMA IF NOT EXISTS assistance;

CREATE SCHEMA IF NOT EXISTS dispatch;

CREATE SCHEMA IF NOT EXISTS evidence;

CREATE SCHEMA IF NOT EXISTS ingestion;

CREATE SCHEMA IF NOT EXISTS integration;

CREATE SCHEMA IF NOT EXISTS ops;

CREATE SCHEMA IF NOT EXISTS planning;

CREATE SCHEMA IF NOT EXISTS policy;

CREATE SCHEMA IF NOT EXISTS reference;

CREATE SCHEMA IF NOT EXISTS registry;

CREATE SCHEMA IF NOT EXISTS results;

CREATE SCHEMA IF NOT EXISTS review;

CREATE SCHEMA IF NOT EXISTS workflow;

CREATE TABLE policy.project (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id)
);

COMMENT ON TABLE policy.project IS '项目边界';

COMMENT ON COLUMN policy.project.name IS '项目名称';

COMMENT ON COLUMN policy.project.status IS 'ACTIVE或DISABLED';

CREATE TABLE policy.membership (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  principal_id text NOT NULL,
  person_key text NOT NULL,
  role_code text NOT NULL,
  enabled boolean NOT NULL,
  policy_version bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,principal_id,role_code)
);

COMMENT ON TABLE policy.membership IS 'SSO主体的项目角色和独立性';

COMMENT ON COLUMN policy.membership.principal_id IS '不可变SSO主体标识';

COMMENT ON COLUMN policy.membership.person_key IS '同一真实人员的规范标识';

COMMENT ON COLUMN policy.membership.role_code IS '角色编码';

COMMENT ON COLUMN policy.membership.enabled IS '是否生效';

COMMENT ON COLUMN policy.membership.policy_version IS '授权版本';

CREATE TABLE policy.permission_grant (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  subject text NOT NULL,
  purpose text NOT NULL,
  resource_scope jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  policy_version bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE policy.permission_grant IS '按用途和资源范围授权';

COMMENT ON COLUMN policy.permission_grant.subject IS '服务或真实用户';

COMMENT ON COLUMN policy.permission_grant.purpose IS 'IMPORT、EXECUTE、SCORE、REVIEW等';

COMMENT ON COLUMN policy.permission_grant.resource_scope IS '固定资源范围';

COMMENT ON COLUMN policy.permission_grant.expires_at IS '到期时间';

COMMENT ON COLUMN policy.permission_grant.revoked_at IS '撤权时间';

COMMENT ON COLUMN policy.permission_grant.policy_version IS '授权版本';

CREATE TABLE access.idempotency_receipt (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  principal_id text NOT NULL,
  route text NOT NULL,
  intent_key text NOT NULL,
  request_hash char(64) NOT NULL,
  state text NOT NULL,
  status_code integer,
  response jsonb,
  retain_until timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,principal_id,route,intent_key)
);

COMMENT ON TABLE access.idempotency_receipt IS '命令受理与原响应回放';

COMMENT ON COLUMN access.idempotency_receipt.principal_id IS '调用者';

COMMENT ON COLUMN access.idempotency_receipt.route IS '命令路径';

COMMENT ON COLUMN access.idempotency_receipt.intent_key IS '客户端稳定幂等键';

COMMENT ON COLUMN access.idempotency_receipt.request_hash IS '规范化请求摘要';

COMMENT ON COLUMN access.idempotency_receipt.state IS 'PENDING或DONE';

COMMENT ON COLUMN access.idempotency_receipt.status_code IS '原HTTP状态';

COMMENT ON COLUMN access.idempotency_receipt.response IS '脱敏响应';

COMMENT ON COLUMN access.idempotency_receipt.retain_until IS '保留截止';

CREATE TABLE registry.asset (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  kind text NOT NULL,
  name text NOT NULL,
  owner_id text NOT NULL,
  status text NOT NULL,
  record_origin text NOT NULL DEFAULT 'PROJECT',
  source_example_ref jsonb,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (kind IN ('dataset','reference','replay','scenario','case','simulator','fault','metric','scorer','rubric','check','gate','executor','adapter','environment','tool','suite','pipeline','baseline')),
  CHECK (record_origin IN ('PROJECT','SYSTEM_EXAMPLE','USER_FROM_EXAMPLE')),
  CHECK (((record_origin='USER_FROM_EXAMPLE' AND source_example_ref IS NOT NULL AND COALESCE((jsonb_typeof(source_example_ref)='object' AND source_example_ref ?& ARRAY['id','version','content_hash'] AND (source_example_ref - 'id' - 'version' - 'content_hash')='{}'::jsonb AND jsonb_typeof(source_example_ref->'id')='string' AND (source_example_ref->>'id') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' AND jsonb_typeof(source_example_ref->'version')='string' AND length(btrim(source_example_ref->>'version'))>0 AND jsonb_typeof(source_example_ref->'content_hash')='string' AND (source_example_ref->>'content_hash') ~ '^[a-f0-9]{64}$'),false)) OR (record_origin IN ('PROJECT','SYSTEM_EXAMPLE') AND source_example_ref IS NULL)))
);

COMMENT ON TABLE registry.asset IS '19类资产统一身份';

COMMENT ON COLUMN registry.asset.kind IS '受控19类枚举';

COMMENT ON COLUMN registry.asset.name IS '显示名称';

COMMENT ON COLUMN registry.asset.owner_id IS '维护负责人';

COMMENT ON COLUMN registry.asset.status IS 'ACTIVE或ARCHIVED';

CREATE TABLE registry.asset_draft (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  asset_id uuid NOT NULL,
  schema_version text NOT NULL,
  payload jsonb NOT NULL,
  content_hash char(64) NOT NULL,
  classification jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,asset_id),
  CHECK (jsonb_typeof(classification)='object')
);

COMMENT ON TABLE registry.asset_draft IS '可修改草稿；发布不直接改草稿内容';

COMMENT ON COLUMN registry.asset_draft.asset_id IS '资产身份';

COMMENT ON COLUMN registry.asset_draft.schema_version IS '字段规范';

COMMENT ON COLUMN registry.asset_draft.payload IS '经类型Schema约束的内容';

COMMENT ON COLUMN registry.asset_draft.content_hash IS '内容摘要';

CREATE TABLE registry.asset_version (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  asset_id uuid NOT NULL,
  version_no integer NOT NULL,
  schema_version text NOT NULL,
  payload jsonb NOT NULL,
  content_hash char(64) NOT NULL,
  created_by text NOT NULL,
  classification jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,asset_id,version_no),
  CHECK (jsonb_typeof(classification)='object')
);

COMMENT ON TABLE registry.asset_version IS '不可变内容版本';

COMMENT ON COLUMN registry.asset_version.asset_id IS '所属资产';

COMMENT ON COLUMN registry.asset_version.version_no IS '递增版本';

COMMENT ON COLUMN registry.asset_version.schema_version IS '字段规范';

COMMENT ON COLUMN registry.asset_version.payload IS '固定类型内容';

COMMENT ON COLUMN registry.asset_version.content_hash IS '摘要';

COMMENT ON COLUMN registry.asset_version.created_by IS '创建者';

CREATE TABLE registry.asset_dependency (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  version_id uuid NOT NULL,
  dependency_id uuid NOT NULL,
  purpose text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,version_id,dependency_id,purpose),
  CHECK (version_id <> dependency_id)
);

COMMENT ON TABLE registry.asset_dependency IS '精确版本依赖';

COMMENT ON COLUMN registry.asset_dependency.version_id IS '引用方';

COMMENT ON COLUMN registry.asset_dependency.dependency_id IS '被引用版本';

COMMENT ON COLUMN registry.asset_dependency.purpose IS 'INPUT、REFERENCE、EXECUTOR等';

CREATE TABLE registry.confirmation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  version_id uuid NOT NULL,
  role text NOT NULL,
  principal_id text NOT NULL,
  person_key text NOT NULL,
  content_hash char(64) NOT NULL,
  decision text NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,version_id,role,principal_id)
);

COMMENT ON TABLE registry.confirmation IS '技术/业务两人确认';

COMMENT ON COLUMN registry.confirmation.version_id IS '目标固定版本';

COMMENT ON COLUMN registry.confirmation.role IS 'TECHNICAL或BUSINESS';

COMMENT ON COLUMN registry.confirmation.principal_id IS '账号';

COMMENT ON COLUMN registry.confirmation.person_key IS '真实人员';

COMMENT ON COLUMN registry.confirmation.content_hash IS '确认摘要';

COMMENT ON COLUMN registry.confirmation.decision IS 'APPROVE或REJECT';

COMMENT ON COLUMN registry.confirmation.reason IS '说明';

CREATE TABLE registry.asset_release (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  version_id uuid NOT NULL,
  state text NOT NULL,
  released_at timestamptz NOT NULL,
  technical_confirmation_id uuid NOT NULL,
  business_confirmation_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,version_id)
);

COMMENT ON TABLE registry.asset_release IS '版本发布/停用状态';

COMMENT ON COLUMN registry.asset_release.version_id IS '版本';

COMMENT ON COLUMN registry.asset_release.state IS 'PUBLISHED、DISABLED、ARCHIVED';

COMMENT ON COLUMN registry.asset_release.released_at IS '发布时间';

COMMENT ON COLUMN registry.asset_release.technical_confirmation_id IS '技术确认';

COMMENT ON COLUMN registry.asset_release.business_confirmation_id IS '业务确认';

CREATE TABLE registry.sample (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  dataset_version_id uuid NOT NULL,
  source_namespace text NOT NULL,
  source_sample_id text NOT NULL,
  group_key text,
  inputs jsonb NOT NULL,
  metadata jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,dataset_version_id,source_namespace,source_sample_id)
);

COMMENT ON TABLE registry.sample IS '系统样本身份与来源分组';

COMMENT ON COLUMN registry.sample.dataset_version_id IS '数据集版本';

COMMENT ON COLUMN registry.sample.source_namespace IS '来源命名空间';

COMMENT ON COLUMN registry.sample.source_sample_id IS '来源标识';

COMMENT ON COLUMN registry.sample.group_key IS '相关样本分组';

COMMENT ON COLUMN registry.sample.inputs IS '输入';

COMMENT ON COLUMN registry.sample.metadata IS '标签与来源；无参考正文';

CREATE TABLE registry.object_version (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  object_key text NOT NULL,
  version_label text NOT NULL,
  object_type text NOT NULL,
  delivery_form text NOT NULL,
  dependency_manifest jsonb NOT NULL,
  record_origin text NOT NULL DEFAULT 'PROJECT',
  display_name text NOT NULL,
  owner_id text NOT NULL,
  observability jsonb NOT NULL,
  source_example_ref jsonb,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,object_key,version_label),
  CHECK (record_origin IN ('PROJECT','SYSTEM_EXAMPLE','USER_FROM_EXAMPLE')),
  CHECK (((record_origin='USER_FROM_EXAMPLE' AND source_example_ref IS NOT NULL AND COALESCE((jsonb_typeof(source_example_ref)='object' AND source_example_ref ?& ARRAY['id','version','content_hash'] AND (source_example_ref - 'id' - 'version' - 'content_hash')='{}'::jsonb AND jsonb_typeof(source_example_ref->'id')='string' AND (source_example_ref->>'id') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' AND jsonb_typeof(source_example_ref->'version')='string' AND length(btrim(source_example_ref->>'version'))>0 AND jsonb_typeof(source_example_ref->'content_hash')='string' AND (source_example_ref->>'content_hash') ~ '^[a-f0-9]{64}$'),false)) OR (record_origin IN ('PROJECT','SYSTEM_EXAMPLE') AND source_example_ref IS NULL)))
);

COMMENT ON TABLE registry.object_version IS '被测对象固定身份与版本';

COMMENT ON COLUMN registry.object_version.object_key IS '对象身份';

COMMENT ON COLUMN registry.object_version.version_label IS '业务版本';

COMMENT ON COLUMN registry.object_version.object_type IS 'MODEL、AGENT或APPLICATION';

COMMENT ON COLUMN registry.object_version.delivery_form IS '交付形态';

COMMENT ON COLUMN registry.object_version.dependency_manifest IS '模型/知识库/提示词等版本';

COMMENT ON COLUMN registry.object_version.record_origin IS 'PROJECT、SYSTEM_EXAMPLE、USER_FROM_EXAMPLE';

CREATE TABLE registry.access_profile (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  object_version_id uuid NOT NULL,
  method text NOT NULL,
  version_no integer NOT NULL,
  endpoint_ref text NOT NULL,
  credential_ref text,
  request_mapping_id uuid NOT NULL,
  result_mapping_id uuid NOT NULL,
  capabilities jsonb NOT NULL,
  scope_hash char(64) NOT NULL,
  executor_version_id uuid NOT NULL,
  adapter_version_id uuid NOT NULL,
  environment_version_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,object_version_id,method,version_no),
  CHECK (method IN ('API','WEB','CONTAINER','EXECUTABLE','SDK'))
);

COMMENT ON TABLE registry.access_profile IS '接入方式固定配置';

COMMENT ON COLUMN registry.access_profile.object_version_id IS '对象版本';

COMMENT ON COLUMN registry.access_profile.method IS '五种自动接入方式';

COMMENT ON COLUMN registry.access_profile.version_no IS '配置版本';

COMMENT ON COLUMN registry.access_profile.endpoint_ref IS '获准端点引用';

COMMENT ON COLUMN registry.access_profile.credential_ref IS '凭据引用，非明文';

COMMENT ON COLUMN registry.access_profile.request_mapping_id IS '输入映射所在资产版本';

COMMENT ON COLUMN registry.access_profile.result_mapping_id IS '返回映射所在资产版本';

COMMENT ON COLUMN registry.access_profile.capabilities IS '六动作、流式、文件及可观测能力';

COMMENT ON COLUMN registry.access_profile.scope_hash IS '资格范围摘要';

COMMENT ON COLUMN registry.access_profile.executor_version_id IS 'executor固定版本';

COMMENT ON COLUMN registry.access_profile.adapter_version_id IS 'adapter固定版本';

COMMENT ON COLUMN registry.access_profile.environment_version_id IS 'environment固定版本';

CREATE TABLE registry.validation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  access_profile_id uuid,
  asset_version_id uuid,
  scope_hash char(64) NOT NULL,
  state text NOT NULL,
  evidence_set jsonb NOT NULL,
  valid_until timestamptz,
  approved_by text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (num_nonnulls(access_profile_id,asset_version_id) >= 1)
);

COMMENT ON TABLE registry.validation IS '执行/接入能力资格记录';

COMMENT ON COLUMN registry.validation.access_profile_id IS '接入版本';

COMMENT ON COLUMN registry.validation.asset_version_id IS '执行/评分能力版本';

COMMENT ON COLUMN registry.validation.scope_hash IS '验证范围';

COMMENT ON COLUMN registry.validation.state IS 'PENDING、VALID、REVOKED、EXPIRED';

COMMENT ON COLUMN registry.validation.evidence_set IS '验证报告和样例引用';

COMMENT ON COLUMN registry.validation.valid_until IS '有效期';

COMMENT ON COLUMN registry.validation.approved_by IS '审核人';

CREATE TABLE registry.engine_binding (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  engine_name text NOT NULL,
  release text NOT NULL,
  commit_sha char(40) NOT NULL,
  image_digest text NOT NULL,
  adapter_version text NOT NULL,
  lock_digest char(64) NOT NULL,
  qualification_id uuid NOT NULL,
  capability_set jsonb NOT NULL,
  enabled boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE registry.engine_binding IS '引擎接入系统登记';

COMMENT ON COLUMN registry.engine_binding.engine_name IS 'opencompass、agentcompass、ragas等';

COMMENT ON COLUMN registry.engine_binding.release IS '发行版';

COMMENT ON COLUMN registry.engine_binding.commit_sha IS '完整源码提交';

COMMENT ON COLUMN registry.engine_binding.image_digest IS '固定镜像摘要';

COMMENT ON COLUMN registry.engine_binding.adapter_version IS '桥接组件版本';

COMMENT ON COLUMN registry.engine_binding.lock_digest IS '依赖锁摘要';

COMMENT ON COLUMN registry.engine_binding.qualification_id IS '验证记录';

COMMENT ON COLUMN registry.engine_binding.capability_set IS '获准对象/任务/指标/环境组合';

COMMENT ON COLUMN registry.engine_binding.enabled IS '可否新采用';

CREATE TABLE ingestion.import_job (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  kind text NOT NULL,
  source_file_ref text NOT NULL,
  parser_version text NOT NULL,
  mapping_version text,
  state text NOT NULL,
  total_rows bigint NOT NULL,
  accepted_rows bigint NOT NULL,
  source_hash char(64) NOT NULL,
  flow_id uuid,
  mode text NOT NULL,
  preview_id uuid,
  source_revision text NOT NULL,
  source_config jsonb NOT NULL,
  selection jsonb,
  preview_result jsonb,
  preview_hash char(64),
  confirmed_by text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (kind <> 'RECORD' OR flow_id IS NOT NULL),
  CHECK (mode IN ('PREVIEW','COMMIT')),
  CHECK (mode <> 'PREVIEW' OR (preview_id IS NULL AND accepted_rows=0)),
  CHECK (mode <> 'COMMIT' OR kind='RECORD' OR (preview_id IS NOT NULL AND selection IS NOT NULL AND confirmed_by IS NOT NULL))
);

COMMENT ON TABLE ingestion.import_job IS '导入/已有记录接收作业';

COMMENT ON COLUMN ingestion.import_job.kind IS 'ASSET或RECORD';

COMMENT ON COLUMN ingestion.import_job.source_file_ref IS '已授权文件引用';

COMMENT ON COLUMN ingestion.import_job.parser_version IS '固定解析器';

COMMENT ON COLUMN ingestion.import_job.mapping_version IS '固定映射';

COMMENT ON COLUMN ingestion.import_job.state IS 'QUEUED、RUNNING、PARTIAL、COMPLETED、FAILED';

COMMENT ON COLUMN ingestion.import_job.total_rows IS '总行数';

COMMENT ON COLUMN ingestion.import_job.accepted_rows IS '接收行数';

COMMENT ON COLUMN ingestion.import_job.source_hash IS '文件摘要';

CREATE TABLE ingestion.import_row (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  job_id uuid NOT NULL,
  row_key text NOT NULL,
  payload_hash char(64) NOT NULL,
  state text NOT NULL,
  errors jsonb NOT NULL,
  sample_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,job_id,row_key)
);

COMMENT ON TABLE ingestion.import_row IS '逐行校验与可重试回执';

COMMENT ON COLUMN ingestion.import_row.job_id IS '导入作业';

COMMENT ON COLUMN ingestion.import_row.row_key IS '来源稳定行标识';

COMMENT ON COLUMN ingestion.import_row.payload_hash IS '该行摘要';

COMMENT ON COLUMN ingestion.import_row.state IS 'ACCEPTED或REJECTED';

COMMENT ON COLUMN ingestion.import_row.errors IS '字段路径/原因';

COMMENT ON COLUMN ingestion.import_row.sample_id IS '成功映射样本';

CREATE TABLE workflow.task (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  title text NOT NULL,
  goal text NOT NULL,
  owner_id text NOT NULL,
  business_owner_id text NOT NULL,
  object_version_id uuid,
  source_system text NOT NULL,
  source_key text NOT NULL,
  status text NOT NULL,
  record_origin text NOT NULL DEFAULT 'PROJECT',
  requirement_revision_id uuid,
  source_example_ref jsonb,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,source_system,source_key),
  CHECK (record_origin IN ('PROJECT','SYSTEM_EXAMPLE','USER_FROM_EXAMPLE')),
  CHECK (((record_origin='USER_FROM_EXAMPLE' AND source_example_ref IS NOT NULL AND COALESCE((jsonb_typeof(source_example_ref)='object' AND source_example_ref ?& ARRAY['id','version','content_hash'] AND (source_example_ref - 'id' - 'version' - 'content_hash')='{}'::jsonb AND jsonb_typeof(source_example_ref->'id')='string' AND (source_example_ref->>'id') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' AND jsonb_typeof(source_example_ref->'version')='string' AND length(btrim(source_example_ref->>'version'))>0 AND jsonb_typeof(source_example_ref->'content_hash')='string' AND (source_example_ref->>'content_hash') ~ '^[a-f0-9]{64}$'),false)) OR (record_origin IN ('PROJECT','SYSTEM_EXAMPLE') AND source_example_ref IS NULL)))
);

COMMENT ON TABLE workflow.task IS '统一评测任务台账';

COMMENT ON COLUMN workflow.task.title IS '任务名';

COMMENT ON COLUMN workflow.task.goal IS '评测目标与需求说明';

COMMENT ON COLUMN workflow.task.owner_id IS '评测负责人';

COMMENT ON COLUMN workflow.task.business_owner_id IS '业务负责人';

COMMENT ON COLUMN workflow.task.object_version_id IS 'FORMAL_SCORE、AUTO/MANUAL实际采集或REFERENCE_LOCK材料来源OBJECT_EXECUTION时固定；纯参考准备可空';

COMMENT ON COLUMN workflow.task.source_system IS 'UI、API、CI等';

COMMENT ON COLUMN workflow.task.source_key IS '原请求稳定标识';

COMMENT ON COLUMN workflow.task.status IS '工作流状态；与结论分离';

COMMENT ON COLUMN workflow.task.record_origin IS '项目或示例来源';

CREATE TABLE planning.plan_revision (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  task_id uuid NOT NULL,
  revision_no integer NOT NULL,
  acquisition_mode text,
  scoring_mode text,
  config jsonb NOT NULL,
  config_hash char(64) NOT NULL,
  recorded_by text NOT NULL,
  state text NOT NULL,
  requirement_revision_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,task_id,revision_no),
  CHECK (state IN ('DRAFT','BLOCKED','READY','FROZEN')),
  CHECK (state IN ('DRAFT','BLOCKED') OR (acquisition_mode IS NOT NULL AND scoring_mode IS NOT NULL))
);

COMMENT ON TABLE planning.plan_revision IS '可追溯的方案修订';

COMMENT ON COLUMN planning.plan_revision.task_id IS '任务';

COMMENT ON COLUMN planning.plan_revision.revision_no IS '修订号';

COMMENT ON COLUMN planning.plan_revision.acquisition_mode IS 'AUTO、MANUAL、EXISTING_RECORDS';

COMMENT ON COLUMN planning.plan_revision.scoring_mode IS 'AUTO、MANUAL、MIXED';

COMMENT ON COLUMN planning.plan_revision.config IS '引用与覆盖规则';

COMMENT ON COLUMN planning.plan_revision.config_hash IS '规范化配置摘要';

COMMENT ON COLUMN planning.plan_revision.recorded_by IS '保存人';

COMMENT ON COLUMN planning.plan_revision.state IS 'DRAFT/BLOCKED/READY/FROZEN';

CREATE TABLE planning.preflight (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  config_hash char(64) NOT NULL,
  dependency_hash char(64) NOT NULL,
  gaps jsonb NOT NULL,
  valid_until timestamptz NOT NULL,
  passed boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE planning.preflight IS '检查结果不执行对象';

COMMENT ON COLUMN planning.preflight.plan_id IS '方案';

COMMENT ON COLUMN planning.preflight.config_hash IS '检查配置';

COMMENT ON COLUMN planning.preflight.dependency_hash IS '当前资格/授权/依赖摘要';

COMMENT ON COLUMN planning.preflight.gaps IS '阻断与提示';

COMMENT ON COLUMN planning.preflight.valid_until IS '检查有效期';

COMMENT ON COLUMN planning.preflight.passed IS '是否可冻结';

CREATE TABLE planning.plan_confirmation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  principal_id text NOT NULL,
  person_key text NOT NULL,
  role text NOT NULL,
  config_hash char(64) NOT NULL,
  decision text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE planning.plan_confirmation IS '方案确认绑定摘要';

COMMENT ON COLUMN planning.plan_confirmation.plan_id IS '修订';

COMMENT ON COLUMN planning.plan_confirmation.principal_id IS '确认主体';

COMMENT ON COLUMN planning.plan_confirmation.person_key IS '真实人员';

COMMENT ON COLUMN planning.plan_confirmation.role IS '职责';

COMMENT ON COLUMN planning.plan_confirmation.config_hash IS '确认摘要';

COMMENT ON COLUMN planning.plan_confirmation.decision IS '决定';

CREATE TABLE planning.manifest (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  plan_id uuid NOT NULL,
  preflight_id uuid NOT NULL,
  content_hash char(64) NOT NULL,
  control_bundle jsonb NOT NULL,
  frozen_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,plan_id)
);

COMMENT ON TABLE planning.manifest IS '冻结清单唯一记录';

COMMENT ON COLUMN planning.manifest.plan_id IS '冻结修订';

COMMENT ON COLUMN planning.manifest.preflight_id IS '检查结果';

COMMENT ON COLUMN planning.manifest.content_hash IS '冻结摘要';

COMMENT ON COLUMN planning.manifest.control_bundle IS '仅控制角色可读；完整精确引用';

COMMENT ON COLUMN planning.manifest.frozen_by IS '冻结人';

CREATE TABLE planning.manifest_binding (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  manifest_id uuid NOT NULL,
  asset_version_id uuid,
  engine_binding_id uuid,
  purpose text NOT NULL,
  config_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (num_nonnulls(asset_version_id,engine_binding_id) = 1)
);

COMMENT ON TABLE planning.manifest_binding IS '固定资产与引擎绑定';

COMMENT ON COLUMN planning.manifest_binding.manifest_id IS '清单';

COMMENT ON COLUMN planning.manifest_binding.asset_version_id IS '精确资产';

COMMENT ON COLUMN planning.manifest_binding.engine_binding_id IS '精确引擎';

COMMENT ON COLUMN planning.manifest_binding.purpose IS '使用阶段';

COMMENT ON COLUMN planning.manifest_binding.config_hash IS '参数摘要';

CREATE TABLE planning.mandatory_scope (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  manifest_id uuid NOT NULL,
  original_set jsonb NOT NULL,
  exclusions jsonb NOT NULL,
  effective_set jsonb NOT NULL,
  scope_hash char(64) NOT NULL,
  approval_refs jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,manifest_id)
);

COMMENT ON TABLE planning.mandatory_scope IS '唯一适用集合与批准记录';

COMMENT ON COLUMN planning.mandatory_scope.manifest_id IS '清单';

COMMENT ON COLUMN planning.mandatory_scope.original_set IS '原必测集合';

COMMENT ON COLUMN planning.mandatory_scope.exclusions IS '事前批准排除项';

COMMENT ON COLUMN planning.mandatory_scope.effective_set IS '有效集合';

COMMENT ON COLUMN planning.mandatory_scope.scope_hash IS '对象/用途/规则/数据范围';

COMMENT ON COLUMN planning.mandatory_scope.approval_refs IS '批准记录引用';

CREATE TABLE planning.evaluation_unit (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  manifest_id uuid NOT NULL,
  sample_id uuid,
  case_version_id uuid,
  unit_key text NOT NULL,
  repeat_no integer NOT NULL,
  group_key text,
  required_metrics jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,manifest_id,unit_key,repeat_no)
);

COMMENT ON TABLE planning.evaluation_unit IS '统计/执行最小关联单元';

COMMENT ON COLUMN planning.evaluation_unit.manifest_id IS '清单';

COMMENT ON COLUMN planning.evaluation_unit.sample_id IS '样本';

COMMENT ON COLUMN planning.evaluation_unit.case_version_id IS '用例';

COMMENT ON COLUMN planning.evaluation_unit.unit_key IS '稳定组合键';

COMMENT ON COLUMN planning.evaluation_unit.repeat_no IS '计划重复编号';

COMMENT ON COLUMN planning.evaluation_unit.group_key IS '统计分组';

COMMENT ON COLUMN planning.evaluation_unit.required_metrics IS '固定适用指标';

CREATE TABLE workflow.flow_instance (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  task_id uuid NOT NULL,
  manifest_id uuid NOT NULL,
  start_key text NOT NULL,
  state text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,task_id,start_key)
);

COMMENT ON TABLE workflow.flow_instance IS '持久流程实例';

COMMENT ON COLUMN workflow.flow_instance.task_id IS '任务';

COMMENT ON COLUMN workflow.flow_instance.manifest_id IS '冻结清单';

COMMENT ON COLUMN workflow.flow_instance.start_key IS '稳定启动意图';

COMMENT ON COLUMN workflow.flow_instance.state IS 'READY、RUNNING、WAITING、CANCEL_REQUESTED、ENDED';

CREATE TABLE workflow.run (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  flow_id uuid NOT NULL,
  run_no integer NOT NULL,
  ended_at timestamptz,
  execution_status text NOT NULL,
  cleanup_status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,flow_id),
  UNIQUE (project_id,flow_id,run_no),
  CHECK (execution_status IN ('QUEUED','PREPARING','RUNNING','COLLECTING','SCORING','WAITING_REVIEW','WAITING','CANCELLING','RECONCILING','COMPLETED','CANCELLED','ERROR')),
  CHECK (cleanup_status IN ('PENDING','CLEANED','FAILED_ISOLATED','NOT_APPLICABLE'))
);

COMMENT ON TABLE workflow.run IS '只有真实对象执行才建立';

COMMENT ON COLUMN workflow.run.flow_id IS '流程';

COMMENT ON COLUMN workflow.run.run_no IS '运行编号';

COMMENT ON COLUMN workflow.run.ended_at IS '已核实结束时间';

COMMENT ON COLUMN workflow.run.execution_status IS 'QUEUED/PREPARING/RUNNING/COLLECTING/SCORING/WAITING_REVIEW/WAITING/CANCELLING/RECONCILING/COMPLETED/CANCELLED/ERROR';

COMMENT ON COLUMN workflow.run.cleanup_status IS 'PENDING/CLEANED/FAILED_ISOLATED/NOT_APPLICABLE';

CREATE TABLE workflow.node_instance (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  flow_id uuid NOT NULL,
  unit_id uuid,
  node_key text NOT NULL,
  kind text NOT NULL,
  state text NOT NULL,
  dependencies jsonb NOT NULL,
  required_materials jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,flow_id,node_key)
);

COMMENT ON TABLE workflow.node_instance IS '冻结DAG节点与材料屏障';

COMMENT ON COLUMN workflow.node_instance.flow_id IS '流程';

COMMENT ON COLUMN workflow.node_instance.unit_id IS '单元；整批节点可空';

COMMENT ON COLUMN workflow.node_instance.node_key IS '冻结节点唯一键';

COMMENT ON COLUMN workflow.node_instance.kind IS 'IMPORT、EXECUTE、SCORE、REVIEW、REPORT等';

COMMENT ON COLUMN workflow.node_instance.state IS 'WAITING、READY、RUNNING、SUCCEEDED、FAILED、CANCELLED';

COMMENT ON COLUMN workflow.node_instance.dependencies IS '前驱node_key';

COMMENT ON COLUMN workflow.node_instance.required_materials IS '材料屏障';

CREATE TABLE workflow.trial (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  run_id uuid NOT NULL,
  unit_id uuid NOT NULL,
  trial_no integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,run_id,unit_id,trial_no)
);

COMMENT ON TABLE workflow.trial IS '计划中的真实执行轮次';

COMMENT ON COLUMN workflow.trial.run_id IS '实际运行';

COMMENT ON COLUMN workflow.trial.unit_id IS '单元';

COMMENT ON COLUMN workflow.trial.trial_no IS '轮次';

CREATE TABLE dispatch.work_item (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  node_id uuid,
  owner_kind text NOT NULL,
  owner_id uuid NOT NULL,
  kind text NOT NULL,
  spec_ref jsonb NOT NULL,
  logical_intent text NOT NULL,
  capability_hash char(64) NOT NULL,
  priority integer NOT NULL,
  state text NOT NULL,
  available_at timestamptz NOT NULL,
  max_attempts integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,kind,logical_intent),
  CHECK (kind IN ('IMPORT','VALIDATION','PILOT','CALIBRATION','SCORE','REPORT','EXECUTE'))
);

COMMENT ON TABLE dispatch.work_item IS '可领取工作项';

COMMENT ON COLUMN dispatch.work_item.node_id IS '正式流程节点；独立导入/验证可空';

COMMENT ON COLUMN dispatch.work_item.owner_kind IS 'IMPORT、VALIDATION、PILOT、CALIBRATION或FLOW_NODE';

COMMENT ON COLUMN dispatch.work_item.owner_id IS '责任模块记录；由受控Port校验存在';

COMMENT ON COLUMN dispatch.work_item.kind IS '工作类型';

COMMENT ON COLUMN dispatch.work_item.spec_ref IS '冻结工作规格精确引用；由owner关联校验';

COMMENT ON COLUMN dispatch.work_item.logical_intent IS '逻辑工作键';

COMMENT ON COLUMN dispatch.work_item.capability_hash IS '所需版本/能力';

COMMENT ON COLUMN dispatch.work_item.priority IS '项目内优先级';

COMMENT ON COLUMN dispatch.work_item.state IS 'QUEUED、LEASED、SUCCEEDED、FAILED、CANCELLED';

COMMENT ON COLUMN dispatch.work_item.available_at IS '最早领取';

COMMENT ON COLUMN dispatch.work_item.max_attempts IS '技术尝试上限';

CREATE TABLE dispatch.work_attempt (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  work_id uuid NOT NULL,
  attempt_no integer NOT NULL,
  worker_id text NOT NULL,
  epoch bigint NOT NULL,
  expires_at timestamptz NOT NULL,
  state text NOT NULL,
  receipt_hash char(64),
  generation uuid NOT NULL,
  last_sequence bigint NOT NULL,
  heartbeat_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,work_id,attempt_no)
);

COMMENT ON TABLE dispatch.work_attempt IS '技术处理尝试；不是独立样本';

COMMENT ON COLUMN dispatch.work_attempt.work_id IS '工作';

COMMENT ON COLUMN dispatch.work_attempt.attempt_no IS '技术重试号';

COMMENT ON COLUMN dispatch.work_attempt.worker_id IS '进程身份';

COMMENT ON COLUMN dispatch.work_attempt.epoch IS '当前工作代次';

COMMENT ON COLUMN dispatch.work_attempt.expires_at IS '租约截止';

COMMENT ON COLUMN dispatch.work_attempt.state IS 'LEASED、RUNNING、COMPLETED、LOST';

COMMENT ON COLUMN dispatch.work_attempt.receipt_hash IS '终态回执摘要';

COMMENT ON COLUMN dispatch.work_attempt.generation IS '恢复代号';

COMMENT ON COLUMN dispatch.work_attempt.last_sequence IS '最大心跳序列';

COMMENT ON COLUMN dispatch.work_attempt.heartbeat_hash IS '同序列载荷摘要';

CREATE TABLE dispatch.attempt (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  trial_id uuid NOT NULL,
  work_attempt_id uuid,
  attempt_no integer NOT NULL,
  started_at timestamptz NOT NULL,
  manual_execution_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,trial_id,attempt_no),
  CHECK (num_nonnulls(work_attempt_id,manual_execution_id)=1)
);

COMMENT ON TABLE dispatch.attempt IS '真实对象调用尝试';

COMMENT ON COLUMN dispatch.attempt.trial_id IS '真实轮次';

COMMENT ON COLUMN dispatch.attempt.work_attempt_id IS '技术执行关联';

COMMENT ON COLUMN dispatch.attempt.attempt_no IS '实际尝试号';

COMMENT ON COLUMN dispatch.attempt.started_at IS '开始';

COMMENT ON COLUMN dispatch.attempt.manual_execution_id IS '人工来源';

CREATE TABLE dispatch.resource (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  resource_key text NOT NULL,
  environment_version_id uuid NOT NULL,
  kind text NOT NULL,
  state text NOT NULL,
  epoch bigint NOT NULL,
  capabilities jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,resource_key)
);

COMMENT ON TABLE dispatch.resource IS '设备/环境/并发槽位';

COMMENT ON COLUMN dispatch.resource.resource_key IS '资源唯一标识';

COMMENT ON COLUMN dispatch.resource.environment_version_id IS '固定环境资产版本';

COMMENT ON COLUMN dispatch.resource.kind IS 'DEVICE、BROWSER、MODEL等';

COMMENT ON COLUMN dispatch.resource.state IS 'AVAILABLE、LEASED、QUARANTINED';

COMMENT ON COLUMN dispatch.resource.epoch IS '只增代次';

COMMENT ON COLUMN dispatch.resource.capabilities IS '资源能力';

CREATE TABLE dispatch.resource_lease (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  resource_id uuid NOT NULL,
  holder text NOT NULL,
  work_attempt_id uuid,
  epoch bigint NOT NULL,
  expires_at timestamptz NOT NULL,
  token_hash char(64) NOT NULL,
  state text NOT NULL,
  manual_execution_id uuid,
  generation uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,resource_id,epoch),
  CHECK (num_nonnulls(work_attempt_id,manual_execution_id)=1)
);

COMMENT ON TABLE dispatch.resource_lease IS '由服务端签发的使用权';

COMMENT ON COLUMN dispatch.resource_lease.resource_id IS '资源';

COMMENT ON COLUMN dispatch.resource_lease.holder IS '持有者';

COMMENT ON COLUMN dispatch.resource_lease.work_attempt_id IS '工作尝试';

COMMENT ON COLUMN dispatch.resource_lease.epoch IS '资源代次';

COMMENT ON COLUMN dispatch.resource_lease.expires_at IS '到期';

COMMENT ON COLUMN dispatch.resource_lease.token_hash IS '令牌摘要';

COMMENT ON COLUMN dispatch.resource_lease.state IS 'ACTIVE、EXPIRED、RELEASED、QUARANTINED';

COMMENT ON COLUMN dispatch.resource_lease.manual_execution_id IS '人工使用者';

COMMENT ON COLUMN dispatch.resource_lease.generation IS '恢复代号';

CREATE TABLE workflow.external_action (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  attempt_id uuid,
  validation_id uuid,
  logical_action_key text NOT NULL,
  intent_hash char(64) NOT NULL,
  lease_id uuid,
  state text NOT NULL,
  external_job_id text,
  allowed_scope jsonb NOT NULL,
  pilot_id uuid,
  flow_id uuid,
  unit_id uuid,
  logical_trial_no integer,
  step_key text NOT NULL,
  logical_action_sequence bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,logical_action_key),
  CHECK (num_nonnulls(attempt_id,validation_id,pilot_id)=1),
  CHECK ((attempt_id IS NOT NULL) = (flow_id IS NOT NULL AND unit_id IS NOT NULL AND logical_trial_no IS NOT NULL)),
  CHECK (logical_action_sequence >= 0)
);

COMMENT ON TABLE workflow.external_action IS '先落意图再调用外部对象';

COMMENT ON COLUMN workflow.external_action.attempt_id IS '实际尝试';

COMMENT ON COLUMN workflow.external_action.validation_id IS '独立验证来源；与attempt二选一';

COMMENT ON COLUMN workflow.external_action.logical_action_key IS '副作用意图键';

COMMENT ON COLUMN workflow.external_action.intent_hash IS '内容摘要';

COMMENT ON COLUMN workflow.external_action.lease_id IS '涉及独占环境的授权';

COMMENT ON COLUMN workflow.external_action.state IS 'PREPARED、SUBMITTED、UNKNOWN、SUCCEEDED、FAILED、CANCEL_REQUESTED、CANCELLED';

COMMENT ON COLUMN workflow.external_action.external_job_id IS '外部作业';

COMMENT ON COLUMN workflow.external_action.allowed_scope IS '获准动作';

COMMENT ON COLUMN workflow.external_action.pilot_id IS '独立试评来源';

CREATE TABLE workflow.action_receipt (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  action_id uuid NOT NULL,
  source_event_id text NOT NULL,
  sequence bigint,
  occurred_at timestamptz NOT NULL,
  payload_hash char(64) NOT NULL,
  raw_state text NOT NULL,
  mapping_version text NOT NULL,
  accepted_for_progress boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,action_id,source_event_id)
);

COMMENT ON TABLE workflow.action_receipt IS '追加原始回执与迟到事实';

COMMENT ON COLUMN workflow.action_receipt.action_id IS '动作';

COMMENT ON COLUMN workflow.action_receipt.source_event_id IS '来源事件';

COMMENT ON COLUMN workflow.action_receipt.sequence IS '来源序号';

COMMENT ON COLUMN workflow.action_receipt.occurred_at IS '来源时间';

COMMENT ON COLUMN workflow.action_receipt.payload_hash IS '原始摘要';

COMMENT ON COLUMN workflow.action_receipt.raw_state IS '原始状态';

COMMENT ON COLUMN workflow.action_receipt.mapping_version IS '已批准语义映射';

COMMENT ON COLUMN workflow.action_receipt.accepted_for_progress IS '是否可推进当前流程';

CREATE TABLE workflow.runtime_checkpoint (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  node_id uuid NOT NULL,
  step_id text NOT NULL,
  checkpoint_version bigint NOT NULL,
  resume_key text,
  state text NOT NULL,
  state_ref jsonb NOT NULL,
  cleanup_required boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,node_id,step_id,checkpoint_version)
);

COMMENT ON TABLE workflow.runtime_checkpoint IS '执行事实保存与控制恢复';

COMMENT ON COLUMN workflow.runtime_checkpoint.node_id IS '节点';

COMMENT ON COLUMN workflow.runtime_checkpoint.step_id IS '冻结步骤';

COMMENT ON COLUMN workflow.runtime_checkpoint.checkpoint_version IS 'CAS版本';

COMMENT ON COLUMN workflow.runtime_checkpoint.resume_key IS '恢复幂等键';

COMMENT ON COLUMN workflow.runtime_checkpoint.state IS 'WAITING、RESUMING、RESUMED、BLOCKED';

COMMENT ON COLUMN workflow.runtime_checkpoint.state_ref IS '材料、环境状态和已完成动作';

COMMENT ON COLUMN workflow.runtime_checkpoint.cleanup_required IS '是否尚有清理项';

CREATE TABLE dispatch.engine_invocation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  work_attempt_id uuid NOT NULL,
  binding_id uuid NOT NULL,
  phase text NOT NULL,
  external_job_id text,
  raw_state text NOT NULL,
  mapping_version text NOT NULL,
  last_sequence bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE dispatch.engine_invocation IS '框架阶段调用账本';

COMMENT ON COLUMN dispatch.engine_invocation.work_attempt_id IS '技术尝试';

COMMENT ON COLUMN dispatch.engine_invocation.binding_id IS '固定引擎';

COMMENT ON COLUMN dispatch.engine_invocation.phase IS 'EXECUTION或SCORING';

COMMENT ON COLUMN dispatch.engine_invocation.external_job_id IS '引擎作业';

COMMENT ON COLUMN dispatch.engine_invocation.raw_state IS '原始状态';

COMMENT ON COLUMN dispatch.engine_invocation.mapping_version IS '状态映射';

COMMENT ON COLUMN dispatch.engine_invocation.last_sequence IS '最后接受序号';

CREATE TABLE dispatch.engine_unit_map (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  invocation_id uuid NOT NULL,
  engine_task_key text NOT NULL,
  unit_id uuid,
  sample_id uuid,
  attempt_id uuid,
  source_evidence_set jsonb,
  context_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,invocation_id,engine_task_key)
);

COMMENT ON TABLE dispatch.engine_unit_map IS '乱序结果按显式标识关联';

COMMENT ON COLUMN dispatch.engine_unit_map.invocation_id IS '调用';

COMMENT ON COLUMN dispatch.engine_unit_map.engine_task_key IS '框架任务键';

COMMENT ON COLUMN dispatch.engine_unit_map.unit_id IS '单元';

COMMENT ON COLUMN dispatch.engine_unit_map.sample_id IS '样本';

COMMENT ON COLUMN dispatch.engine_unit_map.attempt_id IS '真实尝试';

COMMENT ON COLUMN dispatch.engine_unit_map.source_evidence_set IS '已有材料关系';

COMMENT ON COLUMN dispatch.engine_unit_map.context_id IS '材料上下文';

CREATE TABLE evidence.upload (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  owner_scope text NOT NULL,
  object_key text NOT NULL,
  expected_sha256 char(64) NOT NULL,
  expected_bytes bigint NOT NULL,
  state text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE evidence.upload IS 'S3暂存与数据库提交协议';

COMMENT ON COLUMN evidence.upload.owner_scope IS '工作/用途';

COMMENT ON COLUMN evidence.upload.object_key IS '服务端分配存储键';

COMMENT ON COLUMN evidence.upload.expected_sha256 IS '声明摘要';

COMMENT ON COLUMN evidence.upload.expected_bytes IS '声明长度';

COMMENT ON COLUMN evidence.upload.state IS 'CREATED、UPLOADED、VERIFIED、COMMITTED、EXPIRED';

COMMENT ON COLUMN evidence.upload.expires_at IS '临时凭据截止';

CREATE TABLE evidence.file_object (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  object_key text NOT NULL,
  storage_version text NOT NULL,
  sha256 char(64) NOT NULL,
  byte_size bigint NOT NULL,
  media_type text NOT NULL,
  security_scan text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,object_key,storage_version)
);

COMMENT ON TABLE evidence.file_object IS '已验证的不可变字节索引';

COMMENT ON COLUMN evidence.file_object.object_key IS '存储键';

COMMENT ON COLUMN evidence.file_object.storage_version IS '存储版本';

COMMENT ON COLUMN evidence.file_object.sha256 IS '实测摘要';

COMMENT ON COLUMN evidence.file_object.byte_size IS '实测大小';

COMMENT ON COLUMN evidence.file_object.media_type IS '检验后类型';

COMMENT ON COLUMN evidence.file_object.security_scan IS '扫描状态';

CREATE TABLE evidence.record (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  unit_id uuid,
  attempt_id uuid,
  file_id uuid,
  source_namespace text NOT NULL,
  source_record_id text NOT NULL,
  source_version text NOT NULL,
  source_kind text NOT NULL,
  actual jsonb NOT NULL,
  completeness text NOT NULL,
  supersedes_id uuid,
  context_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,context_id,source_namespace,source_record_id,source_version)
);

COMMENT ON TABLE evidence.record IS '实际材料与来源证明';

COMMENT ON COLUMN evidence.record.unit_id IS '评测单元';

COMMENT ON COLUMN evidence.record.attempt_id IS '真实执行可空';

COMMENT ON COLUMN evidence.record.file_id IS '原文件';

COMMENT ON COLUMN evidence.record.source_namespace IS '来源系统';

COMMENT ON COLUMN evidence.record.source_record_id IS '来源记录';

COMMENT ON COLUMN evidence.record.source_version IS '来源版本';

COMMENT ON COLUMN evidence.record.source_kind IS 'REAL、REPLAY或SYNTHETIC；本设计建议枚举';

COMMENT ON COLUMN evidence.record.actual IS '实际输出及观测';

COMMENT ON COLUMN evidence.record.completeness IS 'COMPLETE、PARTIAL、INVALID';

COMMENT ON COLUMN evidence.record.supersedes_id IS '更正前记录';

COMMENT ON COLUMN evidence.record.context_id IS '材料上下文';

CREATE TABLE evidence.injection_observation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  record_id uuid NOT NULL,
  approval_ref text NOT NULL,
  point_ref text NOT NULL,
  rule_version_id uuid NOT NULL,
  replay_version_id uuid,
  time_window jsonb NOT NULL,
  hit_status text NOT NULL,
  before_state jsonb NOT NULL,
  after_state jsonb NOT NULL,
  reset_evidence_ref text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE evidence.injection_observation IS '注入有效性和独立前后状态';

COMMENT ON COLUMN evidence.injection_observation.record_id IS '结果记录';

COMMENT ON COLUMN evidence.injection_observation.approval_ref IS '批准';

COMMENT ON COLUMN evidence.injection_observation.point_ref IS '点位';

COMMENT ON COLUMN evidence.injection_observation.rule_version_id IS '规则';

COMMENT ON COLUMN evidence.injection_observation.replay_version_id IS '回放';

COMMENT ON COLUMN evidence.injection_observation.time_window IS '时钟基准和窗口';

COMMENT ON COLUMN evidence.injection_observation.hit_status IS 'HIT、MISS、UNKNOWN';

COMMENT ON COLUMN evidence.injection_observation.before_state IS '独立前态';

COMMENT ON COLUMN evidence.injection_observation.after_state IS '独立后态';

COMMENT ON COLUMN evidence.injection_observation.reset_evidence_ref IS '复位证据';

CREATE TABLE reference.item (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  version_id uuid NOT NULL,
  sample_id uuid NOT NULL,
  sealed_object_ref text NOT NULL,
  content_hash char(64) NOT NULL,
  disclosure_state text NOT NULL,
  source_ref text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,version_id,sample_id)
);

COMMENT ON TABLE reference.item IS '独立参考正文不进执行域';

COMMENT ON COLUMN reference.item.version_id IS '参考资产版本';

COMMENT ON COLUMN reference.item.sample_id IS '关联样本';

COMMENT ON COLUMN reference.item.sealed_object_ref IS '受控密文对象';

COMMENT ON COLUMN reference.item.content_hash IS '摘要';

COMMENT ON COLUMN reference.item.disclosure_state IS 'SEALED、DISCLOSED、RETIRED';

COMMENT ON COLUMN reference.item.source_ref IS '参考来源';

CREATE TABLE reference.stage (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  import_id uuid NOT NULL,
  row_key text NOT NULL,
  sealed_object_ref text NOT NULL,
  content_hash char(64) NOT NULL,
  state text NOT NULL,
  expires_at timestamptz NOT NULL,
  item_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,import_id,row_key),
  CHECK (state IN ('STAGED','ATTACHED','EXPIRED')),
  CHECK ((state='ATTACHED') = (item_id IS NOT NULL))
);

COMMENT ON TABLE reference.stage IS '导入参考暂存；未完成关联不可读取';

COMMENT ON COLUMN reference.stage.import_id IS '所属导入';

COMMENT ON COLUMN reference.stage.row_key IS '来源行标识';

COMMENT ON COLUMN reference.stage.sealed_object_ref IS '仅参考服务可读对象';

COMMENT ON COLUMN reference.stage.content_hash IS '字节摘要';

COMMENT ON COLUMN reference.stage.state IS 'STAGED、ATTACHED、EXPIRED';

COMMENT ON COLUMN reference.stage.expires_at IS '孤儿回收时刻';

COMMENT ON COLUMN reference.stage.item_id IS '完成关联的正式参考';

CREATE TABLE reference.access_log (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  item_id uuid NOT NULL,
  grant_id uuid NOT NULL,
  subject text NOT NULL,
  purpose text NOT NULL,
  decision text NOT NULL,
  trace_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE reference.access_log IS '按用途披露审计';

COMMENT ON COLUMN reference.access_log.item_id IS '参考';

COMMENT ON COLUMN reference.access_log.grant_id IS '用途授权';

COMMENT ON COLUMN reference.access_log.subject IS '访问身份';

COMMENT ON COLUMN reference.access_log.purpose IS '访问目的';

COMMENT ON COLUMN reference.access_log.decision IS 'ALLOW或DENY';

COMMENT ON COLUMN reference.access_log.trace_id IS '链路关联';

CREATE TABLE assessment.score_job (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  manifest_id uuid NOT NULL,
  unit_id uuid NOT NULL,
  metric_version_id uuid NOT NULL,
  scorer_version_id uuid NOT NULL,
  round_no integer NOT NULL,
  material_hash char(64) NOT NULL,
  config_hash char(64) NOT NULL,
  state text NOT NULL,
  flow_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,flow_id,unit_id,metric_version_id,round_no,material_hash,config_hash)
);

COMMENT ON TABLE assessment.score_job IS '明确评分来源和配置';

COMMENT ON COLUMN assessment.score_job.manifest_id IS '清单';

COMMENT ON COLUMN assessment.score_job.unit_id IS '单元';

COMMENT ON COLUMN assessment.score_job.metric_version_id IS '指标';

COMMENT ON COLUMN assessment.score_job.scorer_version_id IS '评分实现';

COMMENT ON COLUMN assessment.score_job.round_no IS '重评分轮次';

COMMENT ON COLUMN assessment.score_job.material_hash IS '材料集合摘要';

COMMENT ON COLUMN assessment.score_job.config_hash IS '评分配置';

COMMENT ON COLUMN assessment.score_job.state IS 'QUEUED、RUNNING、COMPLETED、FAILED';

CREATE TABLE assessment.score_result (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  job_id uuid NOT NULL,
  invocation_id uuid,
  raw_value numeric,
  raw_unit text NOT NULL,
  value numeric,
  value_bool boolean,
  raw_value_json jsonb,
  unit text NOT NULL,
  validity text NOT NULL,
  judgment text NOT NULL,
  reason_code text,
  mapping_version text NOT NULL,
  rationale jsonb NOT NULL,
  qualification_ref text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,job_id),
  CHECK ((validity='VALID' OR reason_code IS NOT NULL)),
  CHECK (num_nonnulls(value,value_bool) <= 1),
  CHECK (value IS NULL OR value NOT IN ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric))
);

COMMENT ON TABLE assessment.score_result IS '单项观察、有效性和判定分开';

COMMENT ON COLUMN assessment.score_result.job_id IS '评分作业';

COMMENT ON COLUMN assessment.score_result.invocation_id IS '框架调用';

COMMENT ON COLUMN assessment.score_result.raw_value IS '原值；无效可空';

COMMENT ON COLUMN assessment.score_result.raw_unit IS '原单位';

COMMENT ON COLUMN assessment.score_result.value IS '规范值';

COMMENT ON COLUMN assessment.score_result.value_bool IS '布尔指标规范值';

COMMENT ON COLUMN assessment.score_result.raw_value_json IS '非数值原始观察';

COMMENT ON COLUMN assessment.score_result.unit IS '规范单位';

COMMENT ON COLUMN assessment.score_result.validity IS 'VALID或INVALID';

COMMENT ON COLUMN assessment.score_result.judgment IS 'PASS、FAIL、NA、UNKNOWN';

COMMENT ON COLUMN assessment.score_result.reason_code IS '无效/不能判定原因';

COMMENT ON COLUMN assessment.score_result.mapping_version IS '单位映射版本';

COMMENT ON COLUMN assessment.score_result.rationale IS '可披露理由与依据';

COMMENT ON COLUMN assessment.score_result.qualification_ref IS '资格版本';

CREATE TABLE assessment.score_evidence (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  score_result_id uuid NOT NULL,
  record_id uuid NOT NULL,
  purpose text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,score_result_id,record_id,purpose)
);

COMMENT ON TABLE assessment.score_evidence IS '评分与实际证据多对多';

COMMENT ON COLUMN assessment.score_evidence.score_result_id IS '分数';

COMMENT ON COLUMN assessment.score_evidence.record_id IS '证据';

COMMENT ON COLUMN assessment.score_evidence.purpose IS 'ANSWER、TRACE、STATE等';

CREATE TABLE assessment.calibration (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  scorer_version_id uuid NOT NULL,
  reference_version_id uuid NOT NULL,
  purpose text NOT NULL,
  split_hash char(64) NOT NULL,
  statistics jsonb NOT NULL,
  state text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE assessment.calibration IS '开发/封存验收/漂移的分离';

COMMENT ON COLUMN assessment.calibration.scorer_version_id IS '裁判版本';

COMMENT ON COLUMN assessment.calibration.reference_version_id IS '参考版本';

COMMENT ON COLUMN assessment.calibration.purpose IS 'DEV、QUALIFICATION或DRIFT';

COMMENT ON COLUMN assessment.calibration.split_hash IS '独立划分摘要';

COMMENT ON COLUMN assessment.calibration.statistics IS '按冻结方法计算统计';

COMMENT ON COLUMN assessment.calibration.state IS 'DRAFT、RUNNING、REVIEW、LOCKED';

CREATE TABLE assessment.qualification (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  scorer_version_id uuid NOT NULL,
  calibration_id uuid NOT NULL,
  scope_hash char(64) NOT NULL,
  state text NOT NULL,
  valid_until timestamptz NOT NULL,
  approved_by text NOT NULL,
  basis text NOT NULL,
  change_validation_id uuid,
  previous_qualification_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (basis IN ('FULL_CALIBRATION','FORMAT_ONLY_VALIDATION')),
  CHECK (basis <> 'FORMAT_ONLY_VALIDATION' OR (change_validation_id IS NOT NULL AND previous_qualification_id IS NOT NULL))
);

COMMENT ON TABLE assessment.qualification IS '裁判资格按范围生效';

COMMENT ON COLUMN assessment.qualification.scorer_version_id IS '裁判';

COMMENT ON COLUMN assessment.qualification.calibration_id IS '资格依据';

COMMENT ON COLUMN assessment.qualification.scope_hash IS '对象/任务/指标适用范围';

COMMENT ON COLUMN assessment.qualification.state IS 'VALID、SUSPENDED、REVOKED、EXPIRED';

COMMENT ON COLUMN assessment.qualification.valid_until IS '截止';

COMMENT ON COLUMN assessment.qualification.approved_by IS '审核人';

CREATE TABLE review.batch (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  manifest_id uuid,
  task_id uuid NOT NULL,
  protocol_version_id uuid NOT NULL,
  round_no integer NOT NULL,
  material_refs jsonb NOT NULL,
  material_hash char(64) NOT NULL,
  purpose text NOT NULL,
  state text NOT NULL,
  flow_id uuid,
  round_root_id uuid NOT NULL,
  previous_batch_id uuid,
  correction_reason text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (purpose IN ('FORMAL_SCORE','REFERENCE_LOCK')),
  CHECK (state IN ('DRAFT','CANCELLED') OR manifest_id IS NOT NULL),
  CHECK (state IN ('DRAFT','READY','IN_REVIEW','ARBITRATION','PENDING_AUDIT','LOCKED','CANCELLED')),
  CHECK (state IN ('DRAFT','CANCELLED') OR (manifest_id IS NOT NULL AND flow_id IS NOT NULL)),
  UNIQUE (project_id,previous_batch_id),
  UNIQUE (project_id,round_root_id,round_no),
  CHECK (round_no>=1),
  CHECK ((previous_batch_id IS NULL AND round_no=1 AND round_root_id=id) OR (previous_batch_id IS NOT NULL AND round_no>1 AND length(btrim(correction_reason))>0)),
  CHECK (previous_batch_id IS DISTINCT FROM id)
);

COMMENT ON TABLE review.batch IS '评分/校准参考等用途严格区分';

COMMENT ON COLUMN review.batch.manifest_id IS '正式评分清单';

COMMENT ON COLUMN review.batch.task_id IS '统一任务';

COMMENT ON COLUMN review.batch.protocol_version_id IS '固定规约';

COMMENT ON COLUMN review.batch.round_no IS '轮次';

COMMENT ON COLUMN review.batch.material_refs IS '固定材料引用和用途授权范围';

COMMENT ON COLUMN review.batch.material_hash IS '材料摘要';

COMMENT ON COLUMN review.batch.purpose IS 'FORMAL_SCORE或REFERENCE_LOCK';

COMMENT ON COLUMN review.batch.state IS 'DRAFT/READY/IN_REVIEW/ARBITRATION/PENDING_AUDIT/LOCKED/CANCELLED';

CREATE TABLE review.assignment (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  batch_id uuid NOT NULL,
  reviewer_id text NOT NULL,
  person_key text NOT NULL,
  blind_key text NOT NULL,
  unit_id uuid NOT NULL,
  submitted_opinion_ids jsonb NOT NULL,
  state text NOT NULL,
  reassigned_from_id uuid,
  reassignment_reason text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,batch_id,unit_id,person_key),
  UNIQUE (project_id,reassigned_from_id),
  CHECK (state IN ('PENDING','IN_REVIEW','SUBMITTED','ARBITRATION','RESOLVED','REASSIGNED'))
);

COMMENT ON TABLE review.assignment IS '盲评人员分配与冲突检查';

COMMENT ON COLUMN review.assignment.batch_id IS '批次';

COMMENT ON COLUMN review.assignment.reviewer_id IS '账号';

COMMENT ON COLUMN review.assignment.person_key IS '真实人员';

COMMENT ON COLUMN review.assignment.blind_key IS '展示匿名键';

COMMENT ON COLUMN review.assignment.unit_id IS '正式评分及参考锁定均属于冻结单元';

COMMENT ON COLUMN review.assignment.submitted_opinion_ids IS '提交的逐指标精确修订id；草稿不进入此集合';

COMMENT ON COLUMN review.assignment.state IS 'PENDING/IN_REVIEW/SUBMITTED/ARBITRATION/RESOLVED';

CREATE TABLE review.opinion (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  assignment_id uuid NOT NULL,
  revision_no integer NOT NULL,
  metric_version_id uuid NOT NULL,
  value numeric,
  judgment text NOT NULL,
  reason text NOT NULL,
  material_hash char(64) NOT NULL,
  status text NOT NULL,
  metric_result jsonb NOT NULL,
  supersedes_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,assignment_id,revision_no,metric_version_id)
);

COMMENT ON TABLE review.opinion IS '追加意见修订';

COMMENT ON COLUMN review.opinion.assignment_id IS '分配';

COMMENT ON COLUMN review.opinion.revision_no IS '意见修订';

COMMENT ON COLUMN review.opinion.metric_version_id IS '指标';

COMMENT ON COLUMN review.opinion.value IS '数值';

COMMENT ON COLUMN review.opinion.judgment IS 'PASS、FAIL、NA、UNKNOWN';

COMMENT ON COLUMN review.opinion.reason IS '依据';

COMMENT ON COLUMN review.opinion.material_hash IS '所见材料摘要';

COMMENT ON COLUMN review.opinion.status IS 'DRAFT/SUBMITTED；追加新修订，旧记录不变';

COMMENT ON COLUMN review.opinion.metric_result IS '完整HumanMetricOpinion；不丢布尔/证据/原因/有效性';

COMMENT ON COLUMN review.opinion.supersedes_id IS '上一修订';

CREATE TABLE review.locked_result (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  batch_id uuid NOT NULL,
  round_no integer NOT NULL,
  result_hash char(64) NOT NULL,
  adopted_opinions jsonb NOT NULL,
  checks jsonb NOT NULL,
  locked_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,batch_id,round_no)
);

COMMENT ON TABLE review.locked_result IS '仲裁、抽检、审核后固定结果';

COMMENT ON COLUMN review.locked_result.batch_id IS '批次';

COMMENT ON COLUMN review.locked_result.round_no IS '锁定轮次';

COMMENT ON COLUMN review.locked_result.result_hash IS '固定意见集合';

COMMENT ON COLUMN review.locked_result.adopted_opinions IS '采用意见版本及仲裁依据';

COMMENT ON COLUMN review.locked_result.checks IS '独立性/抽检/审核检查';

COMMENT ON COLUMN review.locked_result.locked_by IS '锁定主体';

CREATE TABLE results.snapshot (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  manifest_id uuid NOT NULL,
  selection_hash char(64) NOT NULL,
  quality_conclusion text NOT NULL,
  gating_configured boolean NOT NULL,
  reason_codes jsonb NOT NULL,
  coverage jsonb NOT NULL,
  statistics jsonb NOT NULL,
  supersedes_id uuid,
  flow_id uuid NOT NULL,
  run_id uuid,
  published_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  publication_state text NOT NULL DEFAULT 'PUBLISHED',
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,flow_id,selection_hash),
  CHECK (quality_conclusion IN ('PASS','BLOCK','INCONCLUSIVE')),
  CHECK (publication_state = 'PUBLISHED')
);

COMMENT ON TABLE results.snapshot IS '不可变结果与分母';

COMMENT ON COLUMN results.snapshot.manifest_id IS '清单';

COMMENT ON COLUMN results.snapshot.selection_hash IS '精确采用集合';

COMMENT ON COLUMN results.snapshot.quality_conclusion IS '正式质量三态必填；非质量路径不创建正式快照';

COMMENT ON COLUMN results.snapshot.gating_configured IS '是否配置通过标准';

COMMENT ON COLUMN results.snapshot.reason_codes IS '结论依据';

COMMENT ON COLUMN results.snapshot.coverage IS '分子分母/独立组/排除依据';

COMMENT ON COLUMN results.snapshot.statistics IS '统计方法、区间及种子';

COMMENT ON COLUMN results.snapshot.supersedes_id IS '新快照更正关系';

CREATE TABLE results.adoption (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  snapshot_id uuid NOT NULL,
  unit_id uuid NOT NULL,
  metric_version_id uuid NOT NULL,
  score_result_id uuid,
  review_result_id uuid,
  adoption_rule_ref text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,snapshot_id,unit_id,metric_version_id),
  CHECK (num_nonnulls(score_result_id,review_result_id) = 1)
);

COMMENT ON TABLE results.adoption IS '自动/人评的明确采用关系';

COMMENT ON COLUMN results.adoption.snapshot_id IS '快照';

COMMENT ON COLUMN results.adoption.unit_id IS '单元';

COMMENT ON COLUMN results.adoption.metric_version_id IS '指标';

COMMENT ON COLUMN results.adoption.score_result_id IS '自动来源';

COMMENT ON COLUMN results.adoption.review_result_id IS '人工来源';

COMMENT ON COLUMN results.adoption.adoption_rule_ref IS '采用规则版本';

CREATE TABLE results.report (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  snapshot_id uuid NOT NULL,
  template_version_id uuid NOT NULL,
  format text NOT NULL,
  state text NOT NULL,
  file_id uuid,
  disclosure_scope_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,snapshot_id,template_version_id,format,disclosure_scope_hash)
);

COMMENT ON TABLE results.report IS '报告生成失败不影响质量快照';

COMMENT ON COLUMN results.report.snapshot_id IS '快照';

COMMENT ON COLUMN results.report.template_version_id IS '模板所在流程资产';

COMMENT ON COLUMN results.report.format IS 'HTML、PDF等';

COMMENT ON COLUMN results.report.state IS 'QUEUED、RUNNING、READY、FAILED';

COMMENT ON COLUMN results.report.file_id IS '输出文件';

COMMENT ON COLUMN results.report.disclosure_scope_hash IS '导出授权范围';

CREATE TABLE results.acceptance (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  report_id uuid,
  snapshot_id uuid NOT NULL,
  reason text NOT NULL,
  conditions jsonb NOT NULL,
  accepted_by text NOT NULL,
  decision text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE results.acceptance IS '业务决定与质量分离';

COMMENT ON COLUMN results.acceptance.report_id IS '报告';

COMMENT ON COLUMN results.acceptance.snapshot_id IS '快照';

COMMENT ON COLUMN results.acceptance.reason IS '理由';

COMMENT ON COLUMN results.acceptance.conditions IS '附条件/适用范围';

COMMENT ON COLUMN results.acceptance.accepted_by IS '业务主体';

COMMENT ON COLUMN results.acceptance.decision IS 'ACCEPTED/RETURNED/CONDITIONAL';

CREATE TABLE results.comparison (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  baseline_snapshot_id uuid NOT NULL,
  candidate_snapshot_id uuid NOT NULL,
  comparability jsonb NOT NULL,
  method_version text NOT NULL,
  result jsonb NOT NULL,
  state text NOT NULL,
  declared_variables jsonb NOT NULL,
  pairing_keys jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE results.comparison IS '相同口径版本比较';

COMMENT ON COLUMN results.comparison.baseline_snapshot_id IS '基线';

COMMENT ON COLUMN results.comparison.candidate_snapshot_id IS '候选';

COMMENT ON COLUMN results.comparison.comparability IS '对象/数据/规则/环境差异';

COMMENT ON COLUMN results.comparison.method_version IS '统计方法';

COMMENT ON COLUMN results.comparison.result IS '差值与不确定性';

COMMENT ON COLUMN results.comparison.state IS 'COMPARABLE、PARTIAL、NOT_COMPARABLE';

COMMENT ON COLUMN results.comparison.declared_variables IS '事前声明变量与值';

COMMENT ON COLUMN results.comparison.pairing_keys IS '稳定配对键';

CREATE TABLE integration.issue_link (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  snapshot_id uuid NOT NULL,
  record_id uuid,
  external_system text NOT NULL,
  external_issue_id text NOT NULL,
  external_state text NOT NULL,
  sync_state text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,external_system,external_issue_id,snapshot_id)
);

COMMENT ON TABLE integration.issue_link IS '外部缺陷为主状态';

COMMENT ON COLUMN integration.issue_link.snapshot_id IS '来源快照';

COMMENT ON COLUMN integration.issue_link.record_id IS '问题证据';

COMMENT ON COLUMN integration.issue_link.external_system IS '缺陷系统';

COMMENT ON COLUMN integration.issue_link.external_issue_id IS '外部编号';

COMMENT ON COLUMN integration.issue_link.external_state IS '原状态';

COMMENT ON COLUMN integration.issue_link.sync_state IS '同步状态';

CREATE TABLE integration.subscription (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  name text NOT NULL,
  trigger_type text NOT NULL,
  rule_version_id uuid NOT NULL,
  enabled boolean NOT NULL,
  config jsonb NOT NULL,
  config_hash char(64) NOT NULL,
  current_decision_id uuid,
  validation_ref jsonb,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (NOT enabled OR (current_decision_id IS NOT NULL AND validation_ref IS NOT NULL))
);

COMMENT ON TABLE integration.subscription IS '持续评测触发规则';

COMMENT ON COLUMN integration.subscription.name IS '订阅名';

COMMENT ON COLUMN integration.subscription.trigger_type IS 'SCHEDULE、VERSION、WEBHOOK、FEEDBACK';

COMMENT ON COLUMN integration.subscription.rule_version_id IS '固定触发/套件规则';

COMMENT ON COLUMN integration.subscription.enabled IS '开关';

COMMENT ON COLUMN integration.subscription.config IS '获准对象范围与去抖窗口';

CREATE TABLE integration.trigger_receipt (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  subscription_id uuid NOT NULL,
  source_key text NOT NULL,
  payload_hash char(64) NOT NULL,
  task_id uuid,
  state text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,subscription_id,source_key)
);

COMMENT ON TABLE integration.trigger_receipt IS '入口去重与新任务关联';

COMMENT ON COLUMN integration.trigger_receipt.subscription_id IS '订阅';

COMMENT ON COLUMN integration.trigger_receipt.source_key IS '来源稳定事件';

COMMENT ON COLUMN integration.trigger_receipt.payload_hash IS '内容摘要';

COMMENT ON COLUMN integration.trigger_receipt.task_id IS '生成任务';

COMMENT ON COLUMN integration.trigger_receipt.state IS 'RECEIVED、ACCEPTED、REJECTED';

CREATE TABLE integration.outbox (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  event_id uuid NOT NULL,
  event_type text NOT NULL,
  aggregate_id uuid NOT NULL,
  aggregate_version bigint NOT NULL,
  payload jsonb NOT NULL,
  state text NOT NULL,
  attempts integer NOT NULL,
  next_attempt_at timestamptz NOT NULL,
  aggregate_type text NOT NULL,
  correlation_id uuid NOT NULL,
  causation_id uuid,
  schema_version text NOT NULL DEFAULT '2.0',
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,event_id),
  CHECK (schema_version='2.0')
);

COMMENT ON TABLE integration.outbox IS '业务事务内写入事件';

COMMENT ON COLUMN integration.outbox.event_id IS '全局事件';

COMMENT ON COLUMN integration.outbox.event_type IS '受控类型';

COMMENT ON COLUMN integration.outbox.aggregate_id IS '所属聚合';

COMMENT ON COLUMN integration.outbox.aggregate_version IS '版本';

COMMENT ON COLUMN integration.outbox.payload IS '只含获准引用';

COMMENT ON COLUMN integration.outbox.state IS 'PENDING、SENT、DEAD';

COMMENT ON COLUMN integration.outbox.attempts IS '投递次数';

COMMENT ON COLUMN integration.outbox.next_attempt_at IS '下次投递';

CREATE TABLE integration.inbox (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  consumer text NOT NULL,
  event_id uuid NOT NULL,
  payload_hash char(64) NOT NULL,
  processed_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,consumer,event_id)
);

COMMENT ON TABLE integration.inbox IS '逐消费者独立幂等';

COMMENT ON COLUMN integration.inbox.consumer IS '稳定消费者名';

COMMENT ON COLUMN integration.inbox.event_id IS '事件';

COMMENT ON COLUMN integration.inbox.payload_hash IS '摘要';

COMMENT ON COLUMN integration.inbox.processed_at IS '处理提交时刻';

CREATE TABLE integration.delivery (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  event_id uuid NOT NULL,
  destination_ref text NOT NULL,
  state text NOT NULL,
  attempts integer NOT NULL,
  last_status integer,
  next_attempt_at timestamptz NOT NULL,
  kind text NOT NULL,
  snapshot_id uuid,
  report_id uuid,
  channel text NOT NULL,
  request_hash char(64) NOT NULL,
  intent_key text NOT NULL,
  requested_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,event_id,destination_ref),
  UNIQUE (project_id,requested_by,intent_key),
  CHECK (kind IN ('ISSUE_SYNC','RESULT_DELIVERY')),
  CHECK (kind <> 'RESULT_DELIVERY' OR snapshot_id IS NOT NULL),
  CHECK (channel IN ('API','WEBHOOK','MANUAL')),
  CHECK (state IN ('PENDING','RETRYING','ACKED','DEAD'))
);

COMMENT ON TABLE integration.delivery IS '外部结果回执';

COMMENT ON COLUMN integration.delivery.event_id IS '来源事件';

COMMENT ON COLUMN integration.delivery.destination_ref IS '获准回调端点';

COMMENT ON COLUMN integration.delivery.state IS 'PENDING、ACKED、DEAD';

COMMENT ON COLUMN integration.delivery.attempts IS '尝试次数';

COMMENT ON COLUMN integration.delivery.last_status IS 'HTTP状态';

COMMENT ON COLUMN integration.delivery.next_attempt_at IS '重试时刻';

CREATE TABLE assistance.proposal (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  task_id uuid,
  target_ref text NOT NULL,
  target_version bigint NOT NULL,
  model_ref text NOT NULL,
  diff jsonb NOT NULL,
  state text NOT NULL,
  adopted_by text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (state IN ('GENERATING','PROPOSED','ADOPTED','REJECTED','CANCELLED','STALE','FAILED'))
);

COMMENT ON TABLE assistance.proposal IS '建议与用户采纳的草稿差异';

COMMENT ON COLUMN assistance.proposal.task_id IS '上下文任务';

COMMENT ON COLUMN assistance.proposal.target_ref IS '目标草稿';

COMMENT ON COLUMN assistance.proposal.target_version IS 'CAS基线';

COMMENT ON COLUMN assistance.proposal.model_ref IS '获准模型';

COMMENT ON COLUMN assistance.proposal.diff IS '受约束差异';

COMMENT ON COLUMN assistance.proposal.state IS 'PROPOSED、ADOPTED、REJECTED、STALE';

COMMENT ON COLUMN assistance.proposal.adopted_by IS '实际采纳人';

CREATE TABLE dispatch.budget_account (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  account_key text NOT NULL,
  currency text NOT NULL,
  pricing_ref jsonb NOT NULL,
  limit_amount numeric NOT NULL,
  reserved_amount numeric NOT NULL,
  settled_amount numeric NOT NULL,
  unknown_usage boolean NOT NULL,
  cycle_start timestamptz NOT NULL,
  cycle_end timestamptz NOT NULL,
  provisional_amount numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,account_key,cycle_start),
  CHECK (limit_amount >= 0),
  CHECK (reserved_amount >= 0),
  CHECK (settled_amount >= 0),
  CHECK (provisional_amount >= 0),
  CHECK (cycle_end > cycle_start)
);

COMMENT ON TABLE dispatch.budget_account IS 'B2费用预留账本';

COMMENT ON COLUMN dispatch.budget_account.account_key IS '项目/范围唯一标识';

COMMENT ON COLUMN dispatch.budget_account.currency IS '币种';

COMMENT ON COLUMN dispatch.budget_account.pricing_ref IS '批准价格与估算规则版本';

COMMENT ON COLUMN dispatch.budget_account.limit_amount IS '批准上限';

COMMENT ON COLUMN dispatch.budget_account.reserved_amount IS '尚未释放预留';

COMMENT ON COLUMN dispatch.budget_account.settled_amount IS '已确认费用';

COMMENT ON COLUMN dispatch.budget_account.unknown_usage IS '是否存在未核费用';

COMMENT ON COLUMN dispatch.budget_account.cycle_start IS '周期开始';

COMMENT ON COLUMN dispatch.budget_account.cycle_end IS '周期结束';

COMMENT ON COLUMN dispatch.budget_account.provisional_amount IS '暂计金额';

CREATE TABLE dispatch.reservation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  account_id uuid NOT NULL,
  flow_id uuid NOT NULL,
  reservation_key text NOT NULL,
  amount numeric NOT NULL,
  state text NOT NULL,
  pricing_version text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,reservation_key)
);

COMMENT ON TABLE dispatch.reservation IS '启动受理同事务预留';

COMMENT ON COLUMN dispatch.reservation.account_id IS '预算';

COMMENT ON COLUMN dispatch.reservation.flow_id IS '流程';

COMMENT ON COLUMN dispatch.reservation.reservation_key IS '稳定意图';

COMMENT ON COLUMN dispatch.reservation.amount IS '预留';

COMMENT ON COLUMN dispatch.reservation.state IS 'RESERVED、SETTLED、RELEASED';

COMMENT ON COLUMN dispatch.reservation.pricing_version IS '计价版本';

CREATE TABLE dispatch.usage_entry (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  source_system text NOT NULL,
  source_event_id text NOT NULL,
  flow_id uuid,
  work_attempt_id uuid,
  category text NOT NULL,
  quantity numeric NOT NULL,
  unit text NOT NULL,
  amount numeric,
  currency text,
  reverses_id uuid,
  reservation_id uuid,
  account_id uuid,
  task_id uuid,
  review_batch_id uuid,
  charge_item text NOT NULL,
  price_version text,
  pricing_state text NOT NULL,
  supersedes_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,source_system,source_event_id,charge_item)
);

COMMENT ON TABLE dispatch.usage_entry IS '追加用量，不补零费用；供应商冲正为上线后预留';

COMMENT ON COLUMN dispatch.usage_entry.source_system IS '来源';

COMMENT ON COLUMN dispatch.usage_entry.source_event_id IS '计费事件';

COMMENT ON COLUMN dispatch.usage_entry.flow_id IS '流程';

COMMENT ON COLUMN dispatch.usage_entry.work_attempt_id IS '技术调用';

COMMENT ON COLUMN dispatch.usage_entry.category IS 'OBJECT、JUDGE、EMBEDDING、SIMULATOR、RESOURCE';

COMMENT ON COLUMN dispatch.usage_entry.quantity IS '数量';

COMMENT ON COLUMN dispatch.usage_entry.unit IS '单位';

COMMENT ON COLUMN dispatch.usage_entry.amount IS '未知费用为空';

COMMENT ON COLUMN dispatch.usage_entry.currency IS '币种';

COMMENT ON COLUMN dispatch.usage_entry.reverses_id IS '上线后扩展预留；B1—B3禁止写入';

COMMENT ON COLUMN dispatch.usage_entry.reservation_id IS '预留归属';

COMMENT ON COLUMN dispatch.usage_entry.account_id IS '预算归属';

COMMENT ON COLUMN dispatch.usage_entry.task_id IS '业务任务';

COMMENT ON COLUMN dispatch.usage_entry.review_batch_id IS '人工工时批次';

COMMENT ON COLUMN dispatch.usage_entry.charge_item IS '来源事件计费项';

COMMENT ON COLUMN dispatch.usage_entry.price_version IS '价格固定版本';

COMMENT ON COLUMN dispatch.usage_entry.pricing_state IS 'UNPRICED/PROVISIONAL/CONFIRMED';

COMMENT ON COLUMN dispatch.usage_entry.supersedes_id IS '未知费用补价关联原记录';

CREATE TABLE ops.audit_event (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  event_id uuid NOT NULL,
  subject text NOT NULL,
  action text NOT NULL,
  resource_ref text NOT NULL,
  decision text NOT NULL,
  trace_id text NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,event_id)
);

COMMENT ON TABLE ops.audit_event IS '关键操作不可变审计';

COMMENT ON COLUMN ops.audit_event.event_id IS '稳定审计标识';

COMMENT ON COLUMN ops.audit_event.subject IS '用户/服务';

COMMENT ON COLUMN ops.audit_event.action IS '操作';

COMMENT ON COLUMN ops.audit_event.resource_ref IS '资源引用';

COMMENT ON COLUMN ops.audit_event.decision IS '结果';

COMMENT ON COLUMN ops.audit_event.trace_id IS '追踪';

COMMENT ON COLUMN ops.audit_event.payload IS '脱敏摘要';

CREATE TABLE ops.operation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  kind text NOT NULL,
  scope jsonb NOT NULL,
  reason text NOT NULL,
  state text NOT NULL,
  requested_by text NOT NULL,
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE ops.operation IS '排空/隔离/核查/补投操作';

COMMENT ON COLUMN ops.operation.kind IS 'DRAIN、ISOLATE、RECONCILE、REPLAY';

COMMENT ON COLUMN ops.operation.scope IS '明确操作范围';

COMMENT ON COLUMN ops.operation.reason IS '原因';

COMMENT ON COLUMN ops.operation.state IS 'ACCEPTED、RUNNING、COMPLETED、FAILED';

COMMENT ON COLUMN ops.operation.requested_by IS '发起人';

COMMENT ON COLUMN ops.operation.result IS '处理结果';

CREATE TABLE review.arbitration (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  batch_id uuid NOT NULL,
  opinion_refs jsonb NOT NULL,
  decisions jsonb NOT NULL,
  arbitrator_id text NOT NULL,
  material_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE review.arbitration IS '锁定前独立仲裁记录';

COMMENT ON COLUMN review.arbitration.batch_id IS '批次';

COMMENT ON COLUMN review.arbitration.opinion_refs IS '固定冲突意见';

COMMENT ON COLUMN review.arbitration.decisions IS '逐项采用与理由';

COMMENT ON COLUMN review.arbitration.arbitrator_id IS '真实仲裁主体';

COMMENT ON COLUMN review.arbitration.material_hash IS '材料摘要';

CREATE TABLE results.diagnosis (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  snapshot_id uuid NOT NULL,
  evidence_refs jsonb NOT NULL,
  facts jsonb NOT NULL,
  hypotheses jsonb NOT NULL,
  state text NOT NULL,
  reviewed_by text,
  category text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (category IS NULL OR category IN ('PRODUCT','REQUIREMENT','DATA','SCORING','PLATFORM'))
);

COMMENT ON TABLE results.diagnosis IS '事实、假设与问题关联';

COMMENT ON COLUMN results.diagnosis.snapshot_id IS '来源快照';

COMMENT ON COLUMN results.diagnosis.evidence_refs IS '精确证据';

COMMENT ON COLUMN results.diagnosis.facts IS '可核验事实';

COMMENT ON COLUMN results.diagnosis.hypotheses IS '候选原因';

COMMENT ON COLUMN results.diagnosis.state IS 'OPEN、CONFIRMED、DISMISSED';

COMMENT ON COLUMN results.diagnosis.reviewed_by IS '确认者';

CREATE TABLE planning.pilot (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  plan_id uuid,
  asset_version_id uuid,
  config_hash char(64) NOT NULL,
  spec jsonb NOT NULL,
  state text NOT NULL,
  result jsonb,
  completed_by text,
  material_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (num_nonnulls(plan_id,asset_version_id) = 1)
);

COMMENT ON TABLE planning.pilot IS '候选或草稿的小规模试评；不得作为正式验收';

COMMENT ON COLUMN planning.pilot.plan_id IS '方案试评';

COMMENT ON COLUMN planning.pilot.asset_version_id IS '候选试评';

COMMENT ON COLUMN planning.pilot.config_hash IS '受试配置摘要';

COMMENT ON COLUMN planning.pilot.spec IS '固定样例、方式、人员、限额、授权和判据';

COMMENT ON COLUMN planning.pilot.state IS 'QUEUED、RUNNING、REVIEW、COMPLETED、FAILED、CANCELLED';

COMMENT ON COLUMN planning.pilot.result IS '正反例及缺记录故障逐项验证结果';

COMMENT ON COLUMN planning.pilot.completed_by IS '完成确认主体';

COMMENT ON COLUMN planning.pilot.material_hash IS '试评材料固定摘要';

CREATE TABLE review.audit_decision (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  batch_id uuid NOT NULL,
  kind text NOT NULL,
  selection_hash char(64) NOT NULL,
  sample_refs jsonb NOT NULL,
  decision text NOT NULL,
  reason text NOT NULL,
  person_key text NOT NULL,
  supersedes_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (kind IN ('SAMPLING','QUALITY_REVIEW')),
  CHECK (decision IN ('APPROVE','REJECT','RETURN'))
);

COMMENT ON TABLE review.audit_decision IS '必要抽检和质量审核的独立追加记录';

COMMENT ON COLUMN review.audit_decision.batch_id IS '批次';

COMMENT ON COLUMN review.audit_decision.kind IS 'SAMPLING或QUALITY_REVIEW';

COMMENT ON COLUMN review.audit_decision.selection_hash IS '受审意见与材料集合';

COMMENT ON COLUMN review.audit_decision.sample_refs IS '抽样规则及选中项；审核时为全量结果引用';

COMMENT ON COLUMN review.audit_decision.decision IS 'APPROVE、REJECT或RETURN';

COMMENT ON COLUMN review.audit_decision.reason IS '判断依据';

COMMENT ON COLUMN review.audit_decision.person_key IS '服务器解析真实审核人';

COMMENT ON COLUMN review.audit_decision.supersedes_id IS '更正前记录';

CREATE TABLE evidence.context (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  unit_id uuid,
  pilot_id uuid,
  validation_id uuid,
  calibration_id uuid,
  kind text NOT NULL,
  item_key text NOT NULL,
  flow_id uuid,
  manifest_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (num_nonnulls(unit_id,pilot_id,validation_id,calibration_id)=1),
  CHECK ((kind='FORMAL')=(unit_id IS NOT NULL)),
  CHECK ((kind='PILOT')=(pilot_id IS NOT NULL)),
  CHECK ((kind='VALIDATION')=(validation_id IS NOT NULL)),
  CHECK ((kind='CALIBRATION')=(calibration_id IS NOT NULL)),
  CHECK ((kind='FORMAL') = (flow_id IS NOT NULL AND manifest_id IS NOT NULL)),
  CHECK (kind='FORMAL' OR (flow_id IS NULL AND manifest_id IS NULL))
);

COMMENT ON TABLE evidence.context IS '独立材料归属；正式覆盖仅FORMAL';

COMMENT ON COLUMN evidence.context.unit_id IS '正式单元';

COMMENT ON COLUMN evidence.context.pilot_id IS '试评';

COMMENT ON COLUMN evidence.context.validation_id IS '验证';

COMMENT ON COLUMN evidence.context.calibration_id IS '自动技术校准';

COMMENT ON COLUMN evidence.context.kind IS 'FORMAL/PILOT/VALIDATION/CALIBRATION';

COMMENT ON COLUMN evidence.context.item_key IS '上下文内稳定样例键';

CREATE TABLE workflow.manual_execution (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  trial_id uuid NOT NULL,
  assignee_id text NOT NULL,
  state text NOT NULL,
  environment_version_id uuid,
  resource_id uuid,
  started_at timestamptz,
  ended_at timestamptz,
  last_heartbeat_sequence bigint NOT NULL DEFAULT -1,
  last_heartbeat_hash char(64),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,trial_id),
  CHECK (last_heartbeat_sequence >= -1)
);

COMMENT ON TABLE workflow.manual_execution IS '人工真实采集，不制造Worker';

COMMENT ON COLUMN workflow.manual_execution.trial_id IS '真实计划试验';

COMMENT ON COLUMN workflow.manual_execution.assignee_id IS '服务端真实操作员';

COMMENT ON COLUMN workflow.manual_execution.state IS 'ASSIGNED/RUNNING/RECONCILING/COMPLETED/CANCELLED';

COMMENT ON COLUMN workflow.manual_execution.environment_version_id IS '实际环境';

COMMENT ON COLUMN workflow.manual_execution.resource_id IS '需排他设备时';

COMMENT ON COLUMN workflow.manual_execution.started_at IS '真实开始';

COMMENT ON COLUMN workflow.manual_execution.ended_at IS '真实结束';

CREATE TABLE dispatch.attempt_completion (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  attempt_id uuid NOT NULL,
  status text NOT NULL,
  ended_at timestamptz NOT NULL,
  receipt_hash char(64) NOT NULL,
  evidence_refs jsonb NOT NULL,
  cleanup_status text NOT NULL,
  revision integer NOT NULL,
  supersedes_id uuid,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,attempt_id,revision)
);

COMMENT ON TABLE dispatch.attempt_completion IS '开始事实与终态事实分离；重复相同回执返回原结果';

COMMENT ON COLUMN dispatch.attempt_completion.attempt_id IS '真实尝试';

COMMENT ON COLUMN dispatch.attempt_completion.status IS 'SUCCEEDED/FAILED/CANCELLED/UNKNOWN';

COMMENT ON COLUMN dispatch.attempt_completion.ended_at IS '实际结束';

COMMENT ON COLUMN dispatch.attempt_completion.receipt_hash IS '终态事实摘要';

COMMENT ON COLUMN dispatch.attempt_completion.evidence_refs IS '证据精确引用';

COMMENT ON COLUMN dispatch.attempt_completion.cleanup_status IS 'PENDING/CLEANED/FAILED_ISOLATED/NOT_APPLICABLE';

COMMENT ON COLUMN dispatch.attempt_completion.revision IS '追加核查修订';

COMMENT ON COLUMN dispatch.attempt_completion.supersedes_id IS '被核查的旧终态事实';

COMMENT ON COLUMN dispatch.attempt_completion.reason IS '核查依据或首次完成原因';

CREATE TABLE workflow.manual_step (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  manual_execution_id uuid NOT NULL,
  sequence bigint NOT NULL,
  action text NOT NULL,
  occurred_at timestamptz NOT NULL,
  outcome text NOT NULL,
  evidence_ids jsonb NOT NULL,
  payload_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,manual_execution_id,sequence)
);

COMMENT ON TABLE workflow.manual_step IS '人工步骤追加事实';

COMMENT ON COLUMN workflow.manual_step.manual_execution_id IS '任务';

COMMENT ON COLUMN workflow.manual_step.sequence IS '递增步骤号';

COMMENT ON COLUMN workflow.manual_step.action IS '实际动作';

COMMENT ON COLUMN workflow.manual_step.occurred_at IS '实际时间';

COMMENT ON COLUMN workflow.manual_step.outcome IS '观察结果';

COMMENT ON COLUMN workflow.manual_step.evidence_ids IS '材料ID';

COMMENT ON COLUMN workflow.manual_step.payload_hash IS '去重摘要';

CREATE TABLE access.operation_job (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  owner_kind text NOT NULL,
  owner_id uuid NOT NULL,
  progress jsonb NOT NULL,
  result_ref jsonb,
  error jsonb,
  requested_by text NOT NULL,
  intent_key text NOT NULL,
  correlation_id uuid NOT NULL,
  state text NOT NULL,
  command_type text NOT NULL,
  payload_hash char(64) NOT NULL,
  requester_kind text NOT NULL,
  subscription_id uuid,
  contract_version text NOT NULL DEFAULT '2026-12-01',
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,requested_by,command_type,intent_key),
  CHECK (state IN ('QUEUED','RUNNING','SUCCEEDED','FAILED','CANCELLED')),
  CHECK (requester_kind IN ('USER','INTEGRATION','SERVICE')),
  CHECK (requester_kind <> 'INTEGRATION' OR (command_type='TRIGGER_ACCEPT' AND subscription_id IS NOT NULL)),
  CHECK (((command_type='IMPORT' AND owner_kind='ingestion.import_job') OR (command_type='VALIDATION' AND owner_kind='registry.validation') OR (command_type='PILOT' AND owner_kind='planning.pilot') OR (command_type='CALIBRATION' AND owner_kind='assessment.calibration') OR (command_type='SCORE' AND owner_kind='assessment.score_job') OR (command_type='REPORT' AND owner_kind='results.report') OR (command_type='FLOW_START' AND owner_kind='workflow.flow_instance') OR (command_type='RUN_CANCEL' AND owner_kind='workflow.run') OR (command_type='TASK_CANCEL' AND owner_kind='workflow.task') OR (command_type='CHECKPOINT_RESUME' AND owner_kind='workflow.runtime_checkpoint') OR (command_type='REVIEW_BATCH_CREATE' AND owner_kind='review.batch') OR (command_type='REVIEW_AUDIT_APPEND' AND owner_kind='review.audit_decision') OR (command_type='ISSUE_SYNC' AND owner_kind='integration.delivery') OR (command_type='TRIGGER_ACCEPT' AND owner_kind='integration.trigger_receipt') OR (command_type='PROPOSAL_GENERATE' AND owner_kind='assistance.proposal') OR (command_type='OPS' AND owner_kind='ops.operation') OR (command_type='RESULT_DELIVERY' AND owner_kind='integration.delivery') OR (command_type='USAGE_PRICING' AND owner_kind='dispatch.usage_pricing_job')))
);

COMMENT ON TABLE access.operation_job IS '所有202唯一状态入口；ops.operation仅领域操作';


COMMENT ON COLUMN access.operation_job.owner_kind IS '受控领域类型';

COMMENT ON COLUMN access.operation_job.owner_id IS '按注册表同项目校验；禁止客户端自由设置';

COMMENT ON COLUMN access.operation_job.progress IS '完成/总数/阶段';

COMMENT ON COLUMN access.operation_job.result_ref IS '类型化领域结果引用';

COMMENT ON COLUMN access.operation_job.error IS 'Error合同';

COMMENT ON COLUMN access.operation_job.requested_by IS '原调用身份';

COMMENT ON COLUMN access.operation_job.intent_key IS '原幂等键';

COMMENT ON COLUMN access.operation_job.correlation_id IS '请求追踪';

COMMENT ON COLUMN access.operation_job.state IS 'QUEUED/RUNNING/SUCCEEDED/FAILED/CANCELLED';

CREATE TABLE assessment.calibration_result (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  calibration_id uuid NOT NULL,
  work_attempt_id uuid NOT NULL,
  result jsonb NOT NULL,
  result_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,calibration_id,work_attempt_id)
);

COMMENT ON TABLE assessment.calibration_result IS '独立技术校准结果；不依赖正式score_job';

COMMENT ON COLUMN assessment.calibration_result.calibration_id IS '技术作业';

COMMENT ON COLUMN assessment.calibration_result.work_attempt_id IS '租约来源';

COMMENT ON COLUMN assessment.calibration_result.result IS 'CalibrationResult完整载荷';

COMMENT ON COLUMN assessment.calibration_result.result_hash IS '规范摘要';

CREATE TABLE dispatch.budget_ledger (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  account_id uuid NOT NULL,
  reservation_id uuid,
  usage_id uuid,
  kind text NOT NULL,
  delta_reserved numeric NOT NULL,
  delta_provisional numeric NOT NULL,
  delta_confirmed numeric NOT NULL,
  intent_key text NOT NULL,
  price_version text,
  valuation_id uuid,
  request_ref jsonb,
  approval_ref jsonb,
  applicant_id text,
  approved_by text,
  limit_before numeric(30,12),
  limit_after numeric(30,12),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,account_id,intent_key),
  CHECK (kind IN ('RESERVE','PROVISION','CONFIRM','RELEASE','ADJUST_LIMIT')),
  CHECK ((kind <> 'ADJUST_LIMIT' OR (request_ref IS NOT NULL AND approval_ref IS NOT NULL AND applicant_id IS NOT NULL AND length(btrim(applicant_id))>0 AND approved_by IS NOT NULL AND length(btrim(approved_by))>0 AND applicant_id<>approved_by AND limit_before IS NOT NULL AND limit_after IS NOT NULL AND limit_before>=0 AND limit_after>=0 AND COALESCE((jsonb_typeof(request_ref)='object' AND request_ref ?& ARRAY['kind','id','version','hash'] AND (request_ref - 'kind' - 'id' - 'version' - 'hash')='{}'::jsonb AND jsonb_typeof(request_ref->'kind')='string' AND length(btrim(request_ref->>'kind'))>0 AND jsonb_typeof(request_ref->'id')='string' AND (request_ref->>'id') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' AND (CASE WHEN jsonb_typeof(request_ref->'version')='number' THEN (request_ref->>'version')::numeric>=0 AND (request_ref->>'version')::numeric=trunc((request_ref->>'version')::numeric) ELSE false END) AND jsonb_typeof(request_ref->'hash')='string' AND (request_ref->>'hash') ~ '^[a-f0-9]{64}$'),false) AND COALESCE((jsonb_typeof(approval_ref)='object' AND approval_ref ?& ARRAY['kind','id','version','hash'] AND (approval_ref - 'kind' - 'id' - 'version' - 'hash')='{}'::jsonb AND jsonb_typeof(approval_ref->'kind')='string' AND length(btrim(approval_ref->>'kind'))>0 AND jsonb_typeof(approval_ref->'id')='string' AND (approval_ref->>'id') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' AND (CASE WHEN jsonb_typeof(approval_ref->'version')='number' THEN (approval_ref->>'version')::numeric>=0 AND (approval_ref->>'version')::numeric=trunc((approval_ref->>'version')::numeric) ELSE false END) AND jsonb_typeof(approval_ref->'hash')='string' AND (approval_ref->>'hash') ~ '^[a-f0-9]{64}$'),false))))
);

COMMENT ON TABLE dispatch.budget_ledger IS '预算追加账本；余额字段为同事务缓存';

COMMENT ON COLUMN dispatch.budget_ledger.account_id IS '账户';

COMMENT ON COLUMN dispatch.budget_ledger.reservation_id IS '预留';

COMMENT ON COLUMN dispatch.budget_ledger.usage_id IS '原始用量';

COMMENT ON COLUMN dispatch.budget_ledger.kind IS 'RESERVE/PROVISION/CONFIRM/RELEASE/ADJUST_LIMIT';

COMMENT ON COLUMN dispatch.budget_ledger.delta_reserved IS '未消耗预留变化';

COMMENT ON COLUMN dispatch.budget_ledger.delta_provisional IS '暂计变化';

COMMENT ON COLUMN dispatch.budget_ledger.delta_confirmed IS '确认变化';

COMMENT ON COLUMN dispatch.budget_ledger.intent_key IS '业务唯一键';

COMMENT ON COLUMN dispatch.budget_ledger.price_version IS '计价版本';

COMMENT ON COLUMN dispatch.budget_ledger.valuation_id IS '计价修订';

CREATE TABLE policy.permission_pack_version (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  pack_key text NOT NULL,
  version integer NOT NULL,
  payload jsonb NOT NULL,
  content_hash char(64) NOT NULL,
  state text NOT NULL,
  published_by text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,pack_key,version)
);

COMMENT ON TABLE policy.permission_pack_version IS '版本化权限包';

COMMENT ON COLUMN policy.permission_pack_version.pack_key IS '稳定包身份';

COMMENT ON COLUMN policy.permission_pack_version.version IS '版本';

COMMENT ON COLUMN policy.permission_pack_version.payload IS 'PermissionPack';

COMMENT ON COLUMN policy.permission_pack_version.content_hash IS '内容摘要';

COMMENT ON COLUMN policy.permission_pack_version.state IS 'DRAFT/PUBLISHED/DISABLED';

COMMENT ON COLUMN policy.permission_pack_version.published_by IS '发布人';

CREATE TABLE policy.match_rule_version (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  rule_key text NOT NULL,
  version integer NOT NULL,
  department text,
  business_type text,
  priority integer NOT NULL,
  pack_version_id uuid NOT NULL,
  state text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,rule_key,version)
);

COMMENT ON TABLE policy.match_rule_version IS '匹配规则独立发布';

COMMENT ON COLUMN policy.match_rule_version.rule_key IS '身份';

COMMENT ON COLUMN policy.match_rule_version.version IS '版本';

COMMENT ON COLUMN policy.match_rule_version.department IS '部门条件';

COMMENT ON COLUMN policy.match_rule_version.business_type IS '业务类型条件';

COMMENT ON COLUMN policy.match_rule_version.priority IS '同级显式优先级';

COMMENT ON COLUMN policy.match_rule_version.pack_version_id IS '精确包';

COMMENT ON COLUMN policy.match_rule_version.state IS 'DRAFT/PUBLISHED/DISABLED';

CREATE TABLE policy.task_binding (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  task_id uuid NOT NULL,
  pack_version_id uuid NOT NULL,
  rule_version_id uuid NOT NULL,
  assignments jsonb NOT NULL,
  state text NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE policy.task_binding IS '任务精确绑定及人员';

COMMENT ON COLUMN policy.task_binding.task_id IS '任务';

COMMENT ON COLUMN policy.task_binding.pack_version_id IS '包';

COMMENT ON COLUMN policy.task_binding.rule_version_id IS '匹配规则';

COMMENT ON COLUMN policy.task_binding.assignments IS '职能→SSO person_key与主体';

COMMENT ON COLUMN policy.task_binding.state IS 'ACTIVE/SUPERSEDED';

COMMENT ON COLUMN policy.task_binding.reason IS '绑定或迁移依据';

CREATE TABLE workflow.task_relation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  parent_task_id uuid NOT NULL,
  child_task_id uuid NOT NULL,
  kind text NOT NULL,
  object_version_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,parent_task_id,child_task_id,kind),
  CHECK (parent_task_id <> child_task_id)
);

COMMENT ON TABLE workflow.task_relation IS 'AI Factory及重测父子关系';

COMMENT ON COLUMN workflow.task_relation.parent_task_id IS '父任务';

COMMENT ON COLUMN workflow.task_relation.child_task_id IS '子任务';

COMMENT ON COLUMN workflow.task_relation.kind IS 'FACTORY_GENERATION/GENERATED_AGENT/RETEST';

COMMENT ON COLUMN workflow.task_relation.object_version_id IS '派生对象版本';

CREATE TABLE results.baseline_promotion (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  snapshot_id uuid NOT NULL,
  scope_hash char(64) NOT NULL,
  gate_version_id uuid NOT NULL,
  approved_by text NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE results.baseline_promotion IS '分析参照与正式基线分开';

COMMENT ON COLUMN results.baseline_promotion.snapshot_id IS '合格快照';

COMMENT ON COLUMN results.baseline_promotion.scope_hash IS '批准范围';

COMMENT ON COLUMN results.baseline_promotion.gate_version_id IS '绝对门槛';

COMMENT ON COLUMN results.baseline_promotion.approved_by IS '获准业务主体';

COMMENT ON COLUMN results.baseline_promotion.reason IS '提升依据';

CREATE TABLE results.trend_selection (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  window_start timestamptz NOT NULL,
  window_end timestamptz NOT NULL,
  selection_rule jsonb NOT NULL,
  selected_snapshot_ids jsonb NOT NULL,
  selection_hash char(64) NOT NULL,
  counts jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE results.trend_selection IS '可复现趋势选择快照';

COMMENT ON COLUMN results.trend_selection.window_start IS '窗口';

COMMENT ON COLUMN results.trend_selection.window_end IS '截止';

COMMENT ON COLUMN results.trend_selection.selection_rule IS '比较单元、固定过滤与最新规则';

COMMENT ON COLUMN results.trend_selection.selected_snapshot_ids IS '每个运行明确快照';

COMMENT ON COLUMN results.trend_selection.selection_hash IS '选择摘要';

COMMENT ON COLUMN results.trend_selection.counts IS '分子分母求和不平均百分数';

CREATE TABLE assistance.work_item (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  task_id uuid NOT NULL,
  revision_hash char(64) NOT NULL,
  assignee_id text,
  state text NOT NULL,
  visibility text NOT NULL,
  owner_id text NOT NULL,
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE assistance.work_item IS '协作事项与交接';

COMMENT ON COLUMN assistance.work_item.task_id IS '关联任务';

COMMENT ON COLUMN assistance.work_item.revision_hash IS '当前配置摘要';

COMMENT ON COLUMN assistance.work_item.assignee_id IS '接收人';

COMMENT ON COLUMN assistance.work_item.state IS 'OPEN/ASSIGNED/DONE/SUPERSEDED';

COMMENT ON COLUMN assistance.work_item.visibility IS 'PRIVATE/SHARED';

COMMENT ON COLUMN assistance.work_item.owner_id IS '创建者';

COMMENT ON COLUMN assistance.work_item.content IS '讨论与建议；不含审批事实';

CREATE TABLE results.feedback (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  snapshot_id uuid,
  task_id uuid NOT NULL,
  category text NOT NULL,
  evidence_ids jsonb NOT NULL,
  state text NOT NULL,
  reviewed_by text,
  candidate_version_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE results.feedback IS '反馈先分类确认再回归候选';

COMMENT ON COLUMN results.feedback.snapshot_id IS '原快照';

COMMENT ON COLUMN results.feedback.task_id IS '任务';

COMMENT ON COLUMN results.feedback.category IS 'PRODUCT/REQUIREMENT/DATA/SCORING/PLATFORM';

COMMENT ON COLUMN results.feedback.evidence_ids IS '事实来源';

COMMENT ON COLUMN results.feedback.state IS 'NEW/CONFIRMED/DISMISSED/CANDIDATE';

COMMENT ON COLUMN results.feedback.reviewed_by IS '确认人';

COMMENT ON COLUMN results.feedback.candidate_version_id IS '仅候选资产';

CREATE TABLE evidence.availability (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  record_id uuid NOT NULL,
  state text NOT NULL,
  reason text NOT NULL,
  checked_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,record_id)
);

COMMENT ON TABLE evidence.availability IS '暂不可读与确认失效分开';

COMMENT ON COLUMN evidence.availability.record_id IS '证据';

COMMENT ON COLUMN evidence.availability.state IS 'AVAILABLE/TEMPORARILY_UNAVAILABLE/INVALID';

COMMENT ON COLUMN evidence.availability.reason IS '诊断原因';

COMMENT ON COLUMN evidence.availability.checked_at IS '检查时间';

CREATE TABLE assessment.validity_decision (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  score_id uuid,
  opinion_id uuid,
  validity text NOT NULL,
  reason text NOT NULL,
  evidence_ids jsonb NOT NULL,
  supersedes_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (num_nonnulls(score_id,opinion_id)=1)
);

COMMENT ON TABLE assessment.validity_decision IS '确认有效性更正追加；人工来源由人工评测Port写入';

COMMENT ON COLUMN assessment.validity_decision.score_id IS '自动分数';

COMMENT ON COLUMN assessment.validity_decision.opinion_id IS '人工意见';

COMMENT ON COLUMN assessment.validity_decision.validity IS 'VALID/INVALID/PENDING';

COMMENT ON COLUMN assessment.validity_decision.reason IS '已确认事实';

COMMENT ON COLUMN assessment.validity_decision.evidence_ids IS '核查依据';

COMMENT ON COLUMN assessment.validity_decision.supersedes_id IS '旧判定';

CREATE TABLE dispatch.usage_valuation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  usage_id uuid NOT NULL,
  revision integer NOT NULL,
  price_version text NOT NULL,
  state text NOT NULL,
  amount numeric NOT NULL,
  currency text NOT NULL,
  supersedes_id uuid,
  pricing_job_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,usage_id,revision),
  UNIQUE (project_id,pricing_job_id,usage_id)
);

COMMENT ON TABLE dispatch.usage_valuation IS '未知用量补价与暂计转确认';

COMMENT ON COLUMN dispatch.usage_valuation.usage_id IS '原始不可变事件';

COMMENT ON COLUMN dispatch.usage_valuation.revision IS '补价修订';

COMMENT ON COLUMN dispatch.usage_valuation.price_version IS '价目版本';

COMMENT ON COLUMN dispatch.usage_valuation.state IS 'PROVISIONAL/CONFIRMED';

COMMENT ON COLUMN dispatch.usage_valuation.amount IS '本次完整金额';

COMMENT ON COLUMN dispatch.usage_valuation.currency IS '币种';

COMMENT ON COLUMN dispatch.usage_valuation.supersedes_id IS '旧计价';

CREATE TABLE review.pilot_assignment (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  pilot_id uuid NOT NULL,
  item_key text NOT NULL,
  person_key text NOT NULL,
  principal_id text NOT NULL,
  blind_key text NOT NULL,
  state text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,pilot_id,item_key,person_key)
);

COMMENT ON TABLE review.pilot_assignment IS '冻结前试评分派；不依赖正式manifest/unit';

COMMENT ON COLUMN review.pilot_assignment.pilot_id IS '试评';

COMMENT ON COLUMN review.pilot_assignment.item_key IS '试评样例';

COMMENT ON COLUMN review.pilot_assignment.person_key IS '真实评审';

COMMENT ON COLUMN review.pilot_assignment.principal_id IS '账号';

COMMENT ON COLUMN review.pilot_assignment.blind_key IS '盲评标识';

COMMENT ON COLUMN review.pilot_assignment.state IS 'PENDING/SUBMITTED';

CREATE TABLE review.pilot_opinion (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  assignment_id uuid NOT NULL,
  revision integer NOT NULL,
  status text NOT NULL,
  material_hash char(64) NOT NULL,
  metrics jsonb NOT NULL,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,assignment_id,revision)
);

COMMENT ON TABLE review.pilot_opinion IS '真实试评意见追加';

COMMENT ON COLUMN review.pilot_opinion.assignment_id IS '试评分派';

COMMENT ON COLUMN review.pilot_opinion.revision IS '意见修订';

COMMENT ON COLUMN review.pilot_opinion.status IS 'DRAFT/SUBMITTED';

COMMENT ON COLUMN review.pilot_opinion.material_hash IS '试评材料摘要';

COMMENT ON COLUMN review.pilot_opinion.metrics IS 'HumanMetricOpinion列表';

COMMENT ON COLUMN review.pilot_opinion.submitted_at IS '提交时间';

CREATE TABLE dispatch.cleanup_record (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  attempt_id uuid,
  revision integer NOT NULL,
  state text NOT NULL,
  evidence_ids jsonb NOT NULL,
  supersedes_id uuid,
  verified_by text NOT NULL,
  reason text NOT NULL,
  work_attempt_id uuid,
  lease_id uuid,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,attempt_id,revision),
  UNIQUE (project_id,work_attempt_id,revision),
  CHECK (num_nonnulls(attempt_id,work_attempt_id)=1)
);

COMMENT ON TABLE dispatch.cleanup_record IS '清理核验追加事实，与尝试终态独立';

COMMENT ON COLUMN dispatch.cleanup_record.attempt_id IS '真实尝试';

COMMENT ON COLUMN dispatch.cleanup_record.revision IS '清理修订';

COMMENT ON COLUMN dispatch.cleanup_record.state IS 'PENDING/CLEANED/FAILED_ISOLATED/NOT_APPLICABLE';

COMMENT ON COLUMN dispatch.cleanup_record.evidence_ids IS '复位或不适用依据';

COMMENT ON COLUMN dispatch.cleanup_record.supersedes_id IS '旧清理事实';

COMMENT ON COLUMN dispatch.cleanup_record.verified_by IS '获准主体';

COMMENT ON COLUMN dispatch.cleanup_record.reason IS '处置依据';

COMMENT ON COLUMN dispatch.cleanup_record.work_attempt_id IS '独立技术工作；正式尝试二选一';

COMMENT ON COLUMN dispatch.cleanup_record.lease_id IS '实际清理资源租约';

CREATE TABLE assessment.calibration_spec (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  calibration_id uuid NOT NULL,
  spec jsonb NOT NULL,
  config_hash char(64) NOT NULL,
  material_hash char(64) NOT NULL,
  scope_hash char(64) NOT NULL,
  split_hash char(64) NOT NULL,
  statistics_rule_version_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,calibration_id)
);

COMMENT ON TABLE assessment.calibration_spec IS '启动时固定的技术校准规格；所有结果按此验证';

COMMENT ON COLUMN assessment.calibration_spec.calibration_id IS '校准作业';

COMMENT ON COLUMN assessment.calibration_spec.spec IS 'CalibrationSpec完整且经Schema验证';

COMMENT ON COLUMN assessment.calibration_spec.config_hash IS '执行指纹';

COMMENT ON COLUMN assessment.calibration_spec.material_hash IS '材料版本与样本集合摘要';

COMMENT ON COLUMN assessment.calibration_spec.scope_hash IS '资格范围';

COMMENT ON COLUMN assessment.calibration_spec.split_hash IS '划分摘要';

COMMENT ON COLUMN assessment.calibration_spec.statistics_rule_version_id IS '统计规则精确版本';

CREATE TABLE registry.validation_spec (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  validation_id uuid NOT NULL,
  bundle jsonb NOT NULL,
  config_hash char(64) NOT NULL,
  material_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,validation_id)
);

COMMENT ON TABLE registry.validation_spec IS '接入验证固定输入';

COMMENT ON COLUMN registry.validation_spec.validation_id IS '验证';

COMMENT ON COLUMN registry.validation_spec.bundle IS '不含临时令牌的ValidationBundle输入投影';

COMMENT ON COLUMN registry.validation_spec.config_hash IS '固定接入/检查项版本';

COMMENT ON COLUMN registry.validation_spec.material_hash IS '样例输入摘要';

CREATE TABLE review.pilot_resolution (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  pilot_id uuid NOT NULL,
  opinion_ids jsonb NOT NULL,
  item_key text NOT NULL,
  decision text NOT NULL,
  reason text NOT NULL,
  config_hash char(64) NOT NULL,
  evidence_ids jsonb NOT NULL,
  approved_by text NOT NULL,
  person_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

COMMENT ON TABLE review.pilot_resolution IS '试评分歧处置在完成事务追加';

COMMENT ON COLUMN review.pilot_resolution.pilot_id IS '试评';

COMMENT ON COLUMN review.pilot_resolution.opinion_ids IS '同样例两位SUBMITTED意见';

COMMENT ON COLUMN review.pilot_resolution.item_key IS '样例';

COMMENT ON COLUMN review.pilot_resolution.decision IS 'CONSENSUS_AFTER_REVIEW/STANDARD_CHANGE_REQUIRED/INSUFFICIENT_MATERIAL';

COMMENT ON COLUMN review.pilot_resolution.reason IS '处置依据';

COMMENT ON COLUMN review.pilot_resolution.config_hash IS '当前配置';

COMMENT ON COLUMN review.pilot_resolution.evidence_ids IS '依据';

COMMENT ON COLUMN review.pilot_resolution.approved_by IS '服务端当前获准审批主体';

COMMENT ON COLUMN review.pilot_resolution.person_key IS '真实人员';

CREATE TABLE dispatch.effort_confirmation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  entry_id uuid NOT NULL,
  revision integer NOT NULL,
  decision text NOT NULL,
  reason text NOT NULL,
  confirmed_by text NOT NULL,
  policy_version bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,entry_id,revision),
  CHECK (revision > 0),
  CHECK (decision IN ('ACCEPTED','RETURNED'))
);

CREATE TABLE dispatch.effort_entry (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  task_id uuid NOT NULL,
  flow_id uuid,
  recorded_by text NOT NULL,
  activity text NOT NULL,
  duration_minutes integer NOT NULL,
  activity_date date NOT NULL,
  source text NOT NULL,
  source_ref text,
  notes text NOT NULL,
  supersedes_id uuid,
  source_entry_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,supersedes_id),
  CHECK (supersedes_id IS NULL OR supersedes_id <> id),
  UNIQUE (project_id,recorded_by,source_entry_key),
  UNIQUE (project_id,id),
  CHECK (activity IN ('PREPARATION','VERIFICATION','REVIEW','EXCEPTION','REWORK','MAINTENANCE')),
  CHECK (duration_minutes > 0 AND duration_minutes <= 1440),
  CHECK (source IN ('MANUAL','TIMESHEET'))
);

CREATE TABLE dispatch.engine_receipt (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  invocation_id uuid NOT NULL,
  source_event_id text NOT NULL,
  sequence bigint NOT NULL,
  payload_hash char(64) NOT NULL,
  work_attempt_id uuid NOT NULL,
  generation uuid NOT NULL,
  epoch bigint NOT NULL,
  raw_state text NOT NULL,
  receipt_payload jsonb NOT NULL,
  accepted_for_progress boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,invocation_id,source_event_id),
  UNIQUE (project_id,invocation_id,sequence),
  CHECK (sequence >= 0)
);

CREATE TABLE ingestion.reference_attachment (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  import_id uuid NOT NULL,
  row_key text NOT NULL,
  stage_id uuid NOT NULL,
  sample_id uuid NOT NULL,
  reference_version_id uuid NOT NULL,
  content_hash char(64) NOT NULL,
  state text NOT NULL,
  item_id uuid,
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz,
  last_error jsonb,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,import_id,row_key),
  CHECK (state IN ('PENDING','ATTACHED','FAILED')),
  CHECK ((state='ATTACHED') = (item_id IS NOT NULL))
);

CREATE TABLE reference.link_receipt (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  locked_result_id uuid NOT NULL,
  reference_version_id uuid NOT NULL,
  sample_id uuid NOT NULL,
  item_id uuid NOT NULL,
  source_hash char(64) NOT NULL,
  content_hash char(64) NOT NULL,
  payload_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,locked_result_id,reference_version_id,sample_id)
);

ALTER TABLE policy.membership ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE policy.membership ENABLE ROW LEVEL SECURITY;

ALTER TABLE policy.membership FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON policy.membership USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE policy.permission_grant ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE policy.permission_grant ENABLE ROW LEVEL SECURITY;

ALTER TABLE policy.permission_grant FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON policy.permission_grant USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE access.idempotency_receipt ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE access.idempotency_receipt ENABLE ROW LEVEL SECURITY;

ALTER TABLE access.idempotency_receipt FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON access.idempotency_receipt USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.asset ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.asset ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.asset FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.asset USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.asset_draft ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.asset_draft ADD FOREIGN KEY (project_id,asset_id) REFERENCES registry.asset(project_id,id);

CREATE INDEX ON registry.asset_draft(project_id,asset_id);

ALTER TABLE registry.asset_draft ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.asset_draft FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.asset_draft USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.asset_version ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.asset_version ADD FOREIGN KEY (project_id,asset_id) REFERENCES registry.asset(project_id,id);

CREATE INDEX ON registry.asset_version(project_id,asset_id);

ALTER TABLE registry.asset_version ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.asset_version FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.asset_version USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.asset_dependency ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.asset_dependency ADD FOREIGN KEY (project_id,version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.asset_dependency(project_id,version_id);

ALTER TABLE registry.asset_dependency ADD FOREIGN KEY (project_id,dependency_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.asset_dependency(project_id,dependency_id);

ALTER TABLE registry.asset_dependency ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.asset_dependency FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.asset_dependency USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.confirmation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.confirmation ADD FOREIGN KEY (project_id,version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.confirmation(project_id,version_id);

ALTER TABLE registry.confirmation ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.confirmation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.confirmation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.asset_release ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.asset_release ADD FOREIGN KEY (project_id,version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.asset_release(project_id,version_id);

ALTER TABLE registry.asset_release ADD FOREIGN KEY (project_id,technical_confirmation_id) REFERENCES registry.confirmation(project_id,id);

CREATE INDEX ON registry.asset_release(project_id,technical_confirmation_id);

ALTER TABLE registry.asset_release ADD FOREIGN KEY (project_id,business_confirmation_id) REFERENCES registry.confirmation(project_id,id);

CREATE INDEX ON registry.asset_release(project_id,business_confirmation_id);

ALTER TABLE registry.asset_release ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.asset_release FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.asset_release USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.sample ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.sample ADD FOREIGN KEY (project_id,dataset_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.sample(project_id,dataset_version_id);

ALTER TABLE registry.sample ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.sample FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.sample USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.object_version ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.object_version ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.object_version FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.object_version USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.access_profile ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.access_profile ADD FOREIGN KEY (project_id,object_version_id) REFERENCES registry.object_version(project_id,id);

CREATE INDEX ON registry.access_profile(project_id,object_version_id);

ALTER TABLE registry.access_profile ADD FOREIGN KEY (project_id,request_mapping_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.access_profile(project_id,request_mapping_id);

ALTER TABLE registry.access_profile ADD FOREIGN KEY (project_id,result_mapping_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.access_profile(project_id,result_mapping_id);

ALTER TABLE registry.access_profile ADD FOREIGN KEY (project_id,executor_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.access_profile(project_id,executor_version_id);

ALTER TABLE registry.access_profile ADD FOREIGN KEY (project_id,adapter_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.access_profile(project_id,adapter_version_id);

ALTER TABLE registry.access_profile ADD FOREIGN KEY (project_id,environment_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.access_profile(project_id,environment_version_id);

ALTER TABLE registry.access_profile ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.access_profile FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.access_profile USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.validation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.validation ADD FOREIGN KEY (project_id,access_profile_id) REFERENCES registry.access_profile(project_id,id);

CREATE INDEX ON registry.validation(project_id,access_profile_id);

ALTER TABLE registry.validation ADD FOREIGN KEY (project_id,asset_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON registry.validation(project_id,asset_version_id);

ALTER TABLE registry.validation ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.validation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.validation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.engine_binding ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.engine_binding ADD FOREIGN KEY (project_id,qualification_id) REFERENCES registry.validation(project_id,id);

CREATE INDEX ON registry.engine_binding(project_id,qualification_id);

ALTER TABLE registry.engine_binding ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.engine_binding FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.engine_binding USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE ingestion.import_job ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE ingestion.import_job ENABLE ROW LEVEL SECURITY;

ALTER TABLE ingestion.import_job FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON ingestion.import_job USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE ingestion.import_row ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE ingestion.import_row ADD FOREIGN KEY (project_id,job_id) REFERENCES ingestion.import_job(project_id,id);

CREATE INDEX ON ingestion.import_row(project_id,job_id);

ALTER TABLE ingestion.import_row ADD FOREIGN KEY (project_id,sample_id) REFERENCES registry.sample(project_id,id);

CREATE INDEX ON ingestion.import_row(project_id,sample_id);

ALTER TABLE ingestion.import_row ENABLE ROW LEVEL SECURITY;

ALTER TABLE ingestion.import_row FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON ingestion.import_row USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.task ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.task ADD FOREIGN KEY (project_id,object_version_id) REFERENCES registry.object_version(project_id,id);

CREATE INDEX ON workflow.task(project_id,object_version_id);

ALTER TABLE workflow.task ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.task FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.task USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE planning.plan_revision ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE planning.plan_revision ADD FOREIGN KEY (project_id,task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON planning.plan_revision(project_id,task_id);

ALTER TABLE planning.plan_revision ENABLE ROW LEVEL SECURITY;

ALTER TABLE planning.plan_revision FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON planning.plan_revision USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE planning.preflight ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE planning.preflight ADD FOREIGN KEY (project_id,plan_id) REFERENCES planning.plan_revision(project_id,id);

CREATE INDEX ON planning.preflight(project_id,plan_id);

ALTER TABLE planning.preflight ENABLE ROW LEVEL SECURITY;

ALTER TABLE planning.preflight FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON planning.preflight USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE planning.plan_confirmation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE planning.plan_confirmation ADD FOREIGN KEY (project_id,plan_id) REFERENCES planning.plan_revision(project_id,id);

CREATE INDEX ON planning.plan_confirmation(project_id,plan_id);

ALTER TABLE planning.plan_confirmation ENABLE ROW LEVEL SECURITY;

ALTER TABLE planning.plan_confirmation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON planning.plan_confirmation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE planning.manifest ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE planning.manifest ADD FOREIGN KEY (project_id,plan_id) REFERENCES planning.plan_revision(project_id,id);

CREATE INDEX ON planning.manifest(project_id,plan_id);

ALTER TABLE planning.manifest ADD FOREIGN KEY (project_id,preflight_id) REFERENCES planning.preflight(project_id,id);

CREATE INDEX ON planning.manifest(project_id,preflight_id);

ALTER TABLE planning.manifest ENABLE ROW LEVEL SECURITY;

ALTER TABLE planning.manifest FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON planning.manifest USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE planning.manifest_binding ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE planning.manifest_binding ADD FOREIGN KEY (project_id,manifest_id) REFERENCES planning.manifest(project_id,id);

CREATE INDEX ON planning.manifest_binding(project_id,manifest_id);

ALTER TABLE planning.manifest_binding ADD FOREIGN KEY (project_id,asset_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON planning.manifest_binding(project_id,asset_version_id);

ALTER TABLE planning.manifest_binding ADD FOREIGN KEY (project_id,engine_binding_id) REFERENCES registry.engine_binding(project_id,id);

CREATE INDEX ON planning.manifest_binding(project_id,engine_binding_id);

ALTER TABLE planning.manifest_binding ENABLE ROW LEVEL SECURITY;

ALTER TABLE planning.manifest_binding FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON planning.manifest_binding USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE planning.mandatory_scope ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE planning.mandatory_scope ADD FOREIGN KEY (project_id,manifest_id) REFERENCES planning.manifest(project_id,id);

CREATE INDEX ON planning.mandatory_scope(project_id,manifest_id);

ALTER TABLE planning.mandatory_scope ENABLE ROW LEVEL SECURITY;

ALTER TABLE planning.mandatory_scope FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON planning.mandatory_scope USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE planning.evaluation_unit ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE planning.evaluation_unit ADD FOREIGN KEY (project_id,manifest_id) REFERENCES planning.manifest(project_id,id);

CREATE INDEX ON planning.evaluation_unit(project_id,manifest_id);

ALTER TABLE planning.evaluation_unit ADD FOREIGN KEY (project_id,sample_id) REFERENCES registry.sample(project_id,id);

CREATE INDEX ON planning.evaluation_unit(project_id,sample_id);

ALTER TABLE planning.evaluation_unit ADD FOREIGN KEY (project_id,case_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON planning.evaluation_unit(project_id,case_version_id);

ALTER TABLE planning.evaluation_unit ENABLE ROW LEVEL SECURITY;

ALTER TABLE planning.evaluation_unit FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON planning.evaluation_unit USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.flow_instance ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.flow_instance ADD FOREIGN KEY (project_id,task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON workflow.flow_instance(project_id,task_id);

ALTER TABLE workflow.flow_instance ADD FOREIGN KEY (project_id,manifest_id) REFERENCES planning.manifest(project_id,id);

CREATE INDEX ON workflow.flow_instance(project_id,manifest_id);

ALTER TABLE workflow.flow_instance ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.flow_instance FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.flow_instance USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.run ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.run ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON workflow.run(project_id,flow_id);

ALTER TABLE workflow.run ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.run FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.run USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.node_instance ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.node_instance ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON workflow.node_instance(project_id,flow_id);

ALTER TABLE workflow.node_instance ADD FOREIGN KEY (project_id,unit_id) REFERENCES planning.evaluation_unit(project_id,id);

CREATE INDEX ON workflow.node_instance(project_id,unit_id);

ALTER TABLE workflow.node_instance ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.node_instance FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.node_instance USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.trial ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.trial ADD FOREIGN KEY (project_id,run_id) REFERENCES workflow.run(project_id,id);

CREATE INDEX ON workflow.trial(project_id,run_id);

ALTER TABLE workflow.trial ADD FOREIGN KEY (project_id,unit_id) REFERENCES planning.evaluation_unit(project_id,id);

CREATE INDEX ON workflow.trial(project_id,unit_id);

ALTER TABLE workflow.trial ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.trial FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.trial USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.work_item ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.work_item ADD FOREIGN KEY (project_id,node_id) REFERENCES workflow.node_instance(project_id,id);

CREATE INDEX ON dispatch.work_item(project_id,node_id);

ALTER TABLE dispatch.work_item ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.work_item FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.work_item USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.work_attempt ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.work_attempt ADD FOREIGN KEY (project_id,work_id) REFERENCES dispatch.work_item(project_id,id);

CREATE INDEX ON dispatch.work_attempt(project_id,work_id);

ALTER TABLE dispatch.work_attempt ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.work_attempt FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.work_attempt USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.attempt ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.attempt ADD FOREIGN KEY (project_id,trial_id) REFERENCES workflow.trial(project_id,id);

CREATE INDEX ON dispatch.attempt(project_id,trial_id);

ALTER TABLE dispatch.attempt ADD FOREIGN KEY (project_id,work_attempt_id) REFERENCES dispatch.work_attempt(project_id,id);

CREATE INDEX ON dispatch.attempt(project_id,work_attempt_id);

ALTER TABLE dispatch.attempt ADD FOREIGN KEY (project_id,manual_execution_id) REFERENCES workflow.manual_execution(project_id,id);

CREATE INDEX ON dispatch.attempt(project_id,manual_execution_id);

ALTER TABLE dispatch.attempt ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.attempt FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.attempt USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.resource ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.resource ADD FOREIGN KEY (project_id,environment_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON dispatch.resource(project_id,environment_version_id);

ALTER TABLE dispatch.resource ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.resource FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.resource USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.resource_lease ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.resource_lease ADD FOREIGN KEY (project_id,resource_id) REFERENCES dispatch.resource(project_id,id);

CREATE INDEX ON dispatch.resource_lease(project_id,resource_id);

ALTER TABLE dispatch.resource_lease ADD FOREIGN KEY (project_id,work_attempt_id) REFERENCES dispatch.work_attempt(project_id,id);

CREATE INDEX ON dispatch.resource_lease(project_id,work_attempt_id);

ALTER TABLE dispatch.resource_lease ADD FOREIGN KEY (project_id,manual_execution_id) REFERENCES workflow.manual_execution(project_id,id);

CREATE INDEX ON dispatch.resource_lease(project_id,manual_execution_id);

ALTER TABLE dispatch.resource_lease ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.resource_lease FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.resource_lease USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.external_action ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.external_action ADD FOREIGN KEY (project_id,attempt_id) REFERENCES dispatch.attempt(project_id,id);

CREATE INDEX ON workflow.external_action(project_id,attempt_id);

ALTER TABLE workflow.external_action ADD FOREIGN KEY (project_id,validation_id) REFERENCES registry.validation(project_id,id);

CREATE INDEX ON workflow.external_action(project_id,validation_id);

ALTER TABLE workflow.external_action ADD FOREIGN KEY (project_id,lease_id) REFERENCES dispatch.resource_lease(project_id,id);

CREATE INDEX ON workflow.external_action(project_id,lease_id);

ALTER TABLE workflow.external_action ADD FOREIGN KEY (project_id,pilot_id) REFERENCES planning.pilot(project_id,id);

CREATE INDEX ON workflow.external_action(project_id,pilot_id);

ALTER TABLE workflow.external_action ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.external_action FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.external_action USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.action_receipt ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.action_receipt ADD FOREIGN KEY (project_id,action_id) REFERENCES workflow.external_action(project_id,id);

CREATE INDEX ON workflow.action_receipt(project_id,action_id);

ALTER TABLE workflow.action_receipt ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.action_receipt FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.action_receipt USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.runtime_checkpoint ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.runtime_checkpoint ADD FOREIGN KEY (project_id,node_id) REFERENCES workflow.node_instance(project_id,id);

CREATE INDEX ON workflow.runtime_checkpoint(project_id,node_id);

ALTER TABLE workflow.runtime_checkpoint ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.runtime_checkpoint FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.runtime_checkpoint USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.engine_invocation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.engine_invocation ADD FOREIGN KEY (project_id,work_attempt_id) REFERENCES dispatch.work_attempt(project_id,id);

CREATE INDEX ON dispatch.engine_invocation(project_id,work_attempt_id);

ALTER TABLE dispatch.engine_invocation ADD FOREIGN KEY (project_id,binding_id) REFERENCES registry.engine_binding(project_id,id);

CREATE INDEX ON dispatch.engine_invocation(project_id,binding_id);

ALTER TABLE dispatch.engine_invocation ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.engine_invocation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.engine_invocation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.engine_unit_map ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.engine_unit_map ADD FOREIGN KEY (project_id,invocation_id) REFERENCES dispatch.engine_invocation(project_id,id);

CREATE INDEX ON dispatch.engine_unit_map(project_id,invocation_id);

ALTER TABLE dispatch.engine_unit_map ADD FOREIGN KEY (project_id,unit_id) REFERENCES planning.evaluation_unit(project_id,id);

CREATE INDEX ON dispatch.engine_unit_map(project_id,unit_id);

ALTER TABLE dispatch.engine_unit_map ADD FOREIGN KEY (project_id,sample_id) REFERENCES registry.sample(project_id,id);

CREATE INDEX ON dispatch.engine_unit_map(project_id,sample_id);

ALTER TABLE dispatch.engine_unit_map ADD FOREIGN KEY (project_id,attempt_id) REFERENCES dispatch.attempt(project_id,id);

CREATE INDEX ON dispatch.engine_unit_map(project_id,attempt_id);

ALTER TABLE dispatch.engine_unit_map ADD FOREIGN KEY (project_id,context_id) REFERENCES evidence.context(project_id,id);

CREATE INDEX ON dispatch.engine_unit_map(project_id,context_id);

ALTER TABLE dispatch.engine_unit_map ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.engine_unit_map FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.engine_unit_map USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE evidence.upload ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE evidence.upload ENABLE ROW LEVEL SECURITY;

ALTER TABLE evidence.upload FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON evidence.upload USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE evidence.file_object ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE evidence.file_object ENABLE ROW LEVEL SECURITY;

ALTER TABLE evidence.file_object FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON evidence.file_object USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE evidence.record ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE evidence.record ADD FOREIGN KEY (project_id,unit_id) REFERENCES planning.evaluation_unit(project_id,id);

CREATE INDEX ON evidence.record(project_id,unit_id);

ALTER TABLE evidence.record ADD FOREIGN KEY (project_id,attempt_id) REFERENCES dispatch.attempt(project_id,id);

CREATE INDEX ON evidence.record(project_id,attempt_id);

ALTER TABLE evidence.record ADD FOREIGN KEY (project_id,file_id) REFERENCES evidence.file_object(project_id,id);

CREATE INDEX ON evidence.record(project_id,file_id);

ALTER TABLE evidence.record ADD FOREIGN KEY (project_id,supersedes_id) REFERENCES evidence.record(project_id,id);

CREATE INDEX ON evidence.record(project_id,supersedes_id);

ALTER TABLE evidence.record ADD FOREIGN KEY (project_id,context_id) REFERENCES evidence.context(project_id,id);

CREATE INDEX ON evidence.record(project_id,context_id);

ALTER TABLE evidence.record ENABLE ROW LEVEL SECURITY;

ALTER TABLE evidence.record FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON evidence.record USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE evidence.injection_observation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE evidence.injection_observation ADD FOREIGN KEY (project_id,record_id) REFERENCES evidence.record(project_id,id);

CREATE INDEX ON evidence.injection_observation(project_id,record_id);

ALTER TABLE evidence.injection_observation ADD FOREIGN KEY (project_id,rule_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON evidence.injection_observation(project_id,rule_version_id);

ALTER TABLE evidence.injection_observation ADD FOREIGN KEY (project_id,replay_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON evidence.injection_observation(project_id,replay_version_id);

ALTER TABLE evidence.injection_observation ENABLE ROW LEVEL SECURITY;

ALTER TABLE evidence.injection_observation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON evidence.injection_observation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE reference.item ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE reference.item ADD FOREIGN KEY (project_id,version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON reference.item(project_id,version_id);

ALTER TABLE reference.item ADD FOREIGN KEY (project_id,sample_id) REFERENCES registry.sample(project_id,id);

CREATE INDEX ON reference.item(project_id,sample_id);

ALTER TABLE reference.item ENABLE ROW LEVEL SECURITY;

ALTER TABLE reference.item FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON reference.item USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE reference.stage ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE reference.stage ADD FOREIGN KEY (project_id,import_id) REFERENCES ingestion.import_job(project_id,id);

CREATE INDEX ON reference.stage(project_id,import_id);

ALTER TABLE reference.stage ADD FOREIGN KEY (project_id,item_id) REFERENCES reference.item(project_id,id);

CREATE INDEX ON reference.stage(project_id,item_id);

ALTER TABLE reference.stage ENABLE ROW LEVEL SECURITY;

ALTER TABLE reference.stage FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON reference.stage USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE reference.access_log ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE reference.access_log ADD FOREIGN KEY (project_id,item_id) REFERENCES reference.item(project_id,id);

CREATE INDEX ON reference.access_log(project_id,item_id);

ALTER TABLE reference.access_log ADD FOREIGN KEY (project_id,grant_id) REFERENCES policy.permission_grant(project_id,id);

CREATE INDEX ON reference.access_log(project_id,grant_id);

ALTER TABLE reference.access_log ENABLE ROW LEVEL SECURITY;

ALTER TABLE reference.access_log FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON reference.access_log USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE assessment.score_job ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assessment.score_job ADD FOREIGN KEY (project_id,manifest_id) REFERENCES planning.manifest(project_id,id);

CREATE INDEX ON assessment.score_job(project_id,manifest_id);

ALTER TABLE assessment.score_job ADD FOREIGN KEY (project_id,unit_id) REFERENCES planning.evaluation_unit(project_id,id);

CREATE INDEX ON assessment.score_job(project_id,unit_id);

ALTER TABLE assessment.score_job ADD FOREIGN KEY (project_id,metric_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON assessment.score_job(project_id,metric_version_id);

ALTER TABLE assessment.score_job ADD FOREIGN KEY (project_id,scorer_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON assessment.score_job(project_id,scorer_version_id);

ALTER TABLE assessment.score_job ENABLE ROW LEVEL SECURITY;

ALTER TABLE assessment.score_job FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assessment.score_job USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE assessment.score_result ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assessment.score_result ADD FOREIGN KEY (project_id,job_id) REFERENCES assessment.score_job(project_id,id);

CREATE INDEX ON assessment.score_result(project_id,job_id);

ALTER TABLE assessment.score_result ADD FOREIGN KEY (project_id,invocation_id) REFERENCES dispatch.engine_invocation(project_id,id);

CREATE INDEX ON assessment.score_result(project_id,invocation_id);

ALTER TABLE assessment.score_result ENABLE ROW LEVEL SECURITY;

ALTER TABLE assessment.score_result FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assessment.score_result USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE assessment.score_evidence ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assessment.score_evidence ADD FOREIGN KEY (project_id,score_result_id) REFERENCES assessment.score_result(project_id,id);

CREATE INDEX ON assessment.score_evidence(project_id,score_result_id);

ALTER TABLE assessment.score_evidence ADD FOREIGN KEY (project_id,record_id) REFERENCES evidence.record(project_id,id);

CREATE INDEX ON assessment.score_evidence(project_id,record_id);

ALTER TABLE assessment.score_evidence ENABLE ROW LEVEL SECURITY;

ALTER TABLE assessment.score_evidence FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assessment.score_evidence USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE assessment.calibration ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assessment.calibration ADD FOREIGN KEY (project_id,scorer_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON assessment.calibration(project_id,scorer_version_id);

ALTER TABLE assessment.calibration ADD FOREIGN KEY (project_id,reference_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON assessment.calibration(project_id,reference_version_id);

ALTER TABLE assessment.calibration ENABLE ROW LEVEL SECURITY;

ALTER TABLE assessment.calibration FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assessment.calibration USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE assessment.qualification ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assessment.qualification ADD FOREIGN KEY (project_id,scorer_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON assessment.qualification(project_id,scorer_version_id);

ALTER TABLE assessment.qualification ADD FOREIGN KEY (project_id,calibration_id) REFERENCES assessment.calibration(project_id,id);

CREATE INDEX ON assessment.qualification(project_id,calibration_id);

ALTER TABLE assessment.qualification ENABLE ROW LEVEL SECURITY;

ALTER TABLE assessment.qualification FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assessment.qualification USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE review.batch ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE review.batch ADD FOREIGN KEY (project_id,manifest_id) REFERENCES planning.manifest(project_id,id);

CREATE INDEX ON review.batch(project_id,manifest_id);

ALTER TABLE review.batch ADD FOREIGN KEY (project_id,task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON review.batch(project_id,task_id);

ALTER TABLE review.batch ADD FOREIGN KEY (project_id,protocol_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON review.batch(project_id,protocol_version_id);

ALTER TABLE review.batch ENABLE ROW LEVEL SECURITY;

ALTER TABLE review.batch FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON review.batch USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE review.assignment ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE review.assignment ADD FOREIGN KEY (project_id,batch_id) REFERENCES review.batch(project_id,id);

CREATE INDEX ON review.assignment(project_id,batch_id);

ALTER TABLE review.assignment ADD FOREIGN KEY (project_id,unit_id) REFERENCES planning.evaluation_unit(project_id,id);

CREATE INDEX ON review.assignment(project_id,unit_id);

ALTER TABLE review.assignment ENABLE ROW LEVEL SECURITY;

ALTER TABLE review.assignment FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON review.assignment USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE review.opinion ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE review.opinion ADD FOREIGN KEY (project_id,assignment_id) REFERENCES review.assignment(project_id,id);

CREATE INDEX ON review.opinion(project_id,assignment_id);

ALTER TABLE review.opinion ADD FOREIGN KEY (project_id,metric_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON review.opinion(project_id,metric_version_id);

ALTER TABLE review.opinion ADD FOREIGN KEY (project_id,supersedes_id) REFERENCES review.opinion(project_id,id);

CREATE INDEX ON review.opinion(project_id,supersedes_id);

ALTER TABLE review.opinion ENABLE ROW LEVEL SECURITY;

ALTER TABLE review.opinion FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON review.opinion USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE review.locked_result ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE review.locked_result ADD FOREIGN KEY (project_id,batch_id) REFERENCES review.batch(project_id,id);

CREATE INDEX ON review.locked_result(project_id,batch_id);

ALTER TABLE review.locked_result ENABLE ROW LEVEL SECURITY;

ALTER TABLE review.locked_result FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON review.locked_result USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE results.snapshot ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE results.snapshot ADD FOREIGN KEY (project_id,manifest_id) REFERENCES planning.manifest(project_id,id);

CREATE INDEX ON results.snapshot(project_id,manifest_id);

ALTER TABLE results.snapshot ADD FOREIGN KEY (project_id,supersedes_id) REFERENCES results.snapshot(project_id,id);

CREATE INDEX ON results.snapshot(project_id,supersedes_id);

ALTER TABLE results.snapshot ENABLE ROW LEVEL SECURITY;

ALTER TABLE results.snapshot FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON results.snapshot USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE results.adoption ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE results.adoption ADD FOREIGN KEY (project_id,snapshot_id) REFERENCES results.snapshot(project_id,id);

CREATE INDEX ON results.adoption(project_id,snapshot_id);

ALTER TABLE results.adoption ADD FOREIGN KEY (project_id,unit_id) REFERENCES planning.evaluation_unit(project_id,id);

CREATE INDEX ON results.adoption(project_id,unit_id);

ALTER TABLE results.adoption ADD FOREIGN KEY (project_id,metric_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON results.adoption(project_id,metric_version_id);

ALTER TABLE results.adoption ADD FOREIGN KEY (project_id,score_result_id) REFERENCES assessment.score_result(project_id,id);

CREATE INDEX ON results.adoption(project_id,score_result_id);

ALTER TABLE results.adoption ADD FOREIGN KEY (project_id,review_result_id) REFERENCES review.locked_result(project_id,id);

CREATE INDEX ON results.adoption(project_id,review_result_id);

ALTER TABLE results.adoption ENABLE ROW LEVEL SECURITY;

ALTER TABLE results.adoption FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON results.adoption USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE results.report ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE results.report ADD FOREIGN KEY (project_id,snapshot_id) REFERENCES results.snapshot(project_id,id);

CREATE INDEX ON results.report(project_id,snapshot_id);

ALTER TABLE results.report ADD FOREIGN KEY (project_id,template_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON results.report(project_id,template_version_id);

ALTER TABLE results.report ADD FOREIGN KEY (project_id,file_id) REFERENCES evidence.file_object(project_id,id);

CREATE INDEX ON results.report(project_id,file_id);

ALTER TABLE results.report ENABLE ROW LEVEL SECURITY;

ALTER TABLE results.report FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON results.report USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE results.acceptance ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE results.acceptance ADD FOREIGN KEY (project_id,report_id) REFERENCES results.report(project_id,id);

CREATE INDEX ON results.acceptance(project_id,report_id);

ALTER TABLE results.acceptance ADD FOREIGN KEY (project_id,snapshot_id) REFERENCES results.snapshot(project_id,id);

CREATE INDEX ON results.acceptance(project_id,snapshot_id);

ALTER TABLE results.acceptance ENABLE ROW LEVEL SECURITY;

ALTER TABLE results.acceptance FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON results.acceptance USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE results.comparison ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE results.comparison ADD FOREIGN KEY (project_id,baseline_snapshot_id) REFERENCES results.snapshot(project_id,id);

CREATE INDEX ON results.comparison(project_id,baseline_snapshot_id);

ALTER TABLE results.comparison ADD FOREIGN KEY (project_id,candidate_snapshot_id) REFERENCES results.snapshot(project_id,id);

CREATE INDEX ON results.comparison(project_id,candidate_snapshot_id);

ALTER TABLE results.comparison ENABLE ROW LEVEL SECURITY;

ALTER TABLE results.comparison FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON results.comparison USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE integration.issue_link ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE integration.issue_link ADD FOREIGN KEY (project_id,snapshot_id) REFERENCES results.snapshot(project_id,id);

CREATE INDEX ON integration.issue_link(project_id,snapshot_id);

ALTER TABLE integration.issue_link ADD FOREIGN KEY (project_id,record_id) REFERENCES evidence.record(project_id,id);

CREATE INDEX ON integration.issue_link(project_id,record_id);

ALTER TABLE integration.issue_link ENABLE ROW LEVEL SECURITY;

ALTER TABLE integration.issue_link FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON integration.issue_link USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE integration.subscription ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE integration.subscription ADD FOREIGN KEY (project_id,rule_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON integration.subscription(project_id,rule_version_id);

ALTER TABLE integration.subscription ENABLE ROW LEVEL SECURITY;

ALTER TABLE integration.subscription FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON integration.subscription USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE integration.trigger_receipt ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE integration.trigger_receipt ADD FOREIGN KEY (project_id,subscription_id) REFERENCES integration.subscription(project_id,id);

CREATE INDEX ON integration.trigger_receipt(project_id,subscription_id);

ALTER TABLE integration.trigger_receipt ADD FOREIGN KEY (project_id,task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON integration.trigger_receipt(project_id,task_id);

ALTER TABLE integration.trigger_receipt ENABLE ROW LEVEL SECURITY;

ALTER TABLE integration.trigger_receipt FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON integration.trigger_receipt USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE integration.outbox ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE integration.outbox ENABLE ROW LEVEL SECURITY;

ALTER TABLE integration.outbox FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON integration.outbox USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE integration.inbox ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE integration.inbox ENABLE ROW LEVEL SECURITY;

ALTER TABLE integration.inbox FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON integration.inbox USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE integration.delivery ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE integration.delivery ENABLE ROW LEVEL SECURITY;

ALTER TABLE integration.delivery FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON integration.delivery USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE assistance.proposal ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assistance.proposal ADD FOREIGN KEY (project_id,task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON assistance.proposal(project_id,task_id);

ALTER TABLE assistance.proposal ENABLE ROW LEVEL SECURITY;

ALTER TABLE assistance.proposal FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assistance.proposal USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.budget_account ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.budget_account ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.budget_account FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.budget_account USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.reservation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.reservation ADD FOREIGN KEY (project_id,account_id) REFERENCES dispatch.budget_account(project_id,id);

CREATE INDEX ON dispatch.reservation(project_id,account_id);

ALTER TABLE dispatch.reservation ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON dispatch.reservation(project_id,flow_id);

ALTER TABLE dispatch.reservation ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.reservation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.reservation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.usage_entry ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.usage_entry ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON dispatch.usage_entry(project_id,flow_id);

ALTER TABLE dispatch.usage_entry ADD FOREIGN KEY (project_id,work_attempt_id) REFERENCES dispatch.work_attempt(project_id,id);

CREATE INDEX ON dispatch.usage_entry(project_id,work_attempt_id);

ALTER TABLE dispatch.usage_entry ADD FOREIGN KEY (project_id,reverses_id) REFERENCES dispatch.usage_entry(project_id,id);

CREATE INDEX ON dispatch.usage_entry(project_id,reverses_id);

ALTER TABLE dispatch.usage_entry ADD FOREIGN KEY (project_id,reservation_id) REFERENCES dispatch.reservation(project_id,id);

CREATE INDEX ON dispatch.usage_entry(project_id,reservation_id);

ALTER TABLE dispatch.usage_entry ADD FOREIGN KEY (project_id,account_id) REFERENCES dispatch.budget_account(project_id,id);

CREATE INDEX ON dispatch.usage_entry(project_id,account_id);

ALTER TABLE dispatch.usage_entry ADD FOREIGN KEY (project_id,task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON dispatch.usage_entry(project_id,task_id);

ALTER TABLE dispatch.usage_entry ADD FOREIGN KEY (project_id,review_batch_id) REFERENCES review.batch(project_id,id);

CREATE INDEX ON dispatch.usage_entry(project_id,review_batch_id);

ALTER TABLE dispatch.usage_entry ADD FOREIGN KEY (project_id,supersedes_id) REFERENCES dispatch.usage_entry(project_id,id);

CREATE INDEX ON dispatch.usage_entry(project_id,supersedes_id);

ALTER TABLE dispatch.usage_entry ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.usage_entry FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.usage_entry USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE ops.audit_event ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE ops.audit_event ENABLE ROW LEVEL SECURITY;

ALTER TABLE ops.audit_event FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON ops.audit_event USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE ops.operation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE ops.operation ENABLE ROW LEVEL SECURITY;

ALTER TABLE ops.operation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON ops.operation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE review.arbitration ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE review.arbitration ADD FOREIGN KEY (project_id,batch_id) REFERENCES review.batch(project_id,id);

CREATE INDEX ON review.arbitration(project_id,batch_id);

ALTER TABLE review.arbitration ENABLE ROW LEVEL SECURITY;

ALTER TABLE review.arbitration FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON review.arbitration USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE results.diagnosis ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE results.diagnosis ADD FOREIGN KEY (project_id,snapshot_id) REFERENCES results.snapshot(project_id,id);

CREATE INDEX ON results.diagnosis(project_id,snapshot_id);

ALTER TABLE results.diagnosis ENABLE ROW LEVEL SECURITY;

ALTER TABLE results.diagnosis FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON results.diagnosis USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE planning.pilot ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE planning.pilot ADD FOREIGN KEY (project_id,plan_id) REFERENCES planning.plan_revision(project_id,id);

CREATE INDEX ON planning.pilot(project_id,plan_id);

ALTER TABLE planning.pilot ADD FOREIGN KEY (project_id,asset_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON planning.pilot(project_id,asset_version_id);

ALTER TABLE planning.pilot ENABLE ROW LEVEL SECURITY;

ALTER TABLE planning.pilot FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON planning.pilot USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE review.audit_decision ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE review.audit_decision ADD FOREIGN KEY (project_id,batch_id) REFERENCES review.batch(project_id,id);

CREATE INDEX ON review.audit_decision(project_id,batch_id);

ALTER TABLE review.audit_decision ADD FOREIGN KEY (project_id,supersedes_id) REFERENCES review.audit_decision(project_id,id);

CREATE INDEX ON review.audit_decision(project_id,supersedes_id);

ALTER TABLE review.audit_decision ENABLE ROW LEVEL SECURITY;

ALTER TABLE review.audit_decision FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON review.audit_decision USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE evidence.context ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE evidence.context ADD FOREIGN KEY (project_id,unit_id) REFERENCES planning.evaluation_unit(project_id,id);

CREATE INDEX ON evidence.context(project_id,unit_id);

ALTER TABLE evidence.context ADD FOREIGN KEY (project_id,pilot_id) REFERENCES planning.pilot(project_id,id);

CREATE INDEX ON evidence.context(project_id,pilot_id);

ALTER TABLE evidence.context ADD FOREIGN KEY (project_id,validation_id) REFERENCES registry.validation(project_id,id);

CREATE INDEX ON evidence.context(project_id,validation_id);

ALTER TABLE evidence.context ADD FOREIGN KEY (project_id,calibration_id) REFERENCES assessment.calibration(project_id,id);

CREATE INDEX ON evidence.context(project_id,calibration_id);

ALTER TABLE evidence.context ENABLE ROW LEVEL SECURITY;

ALTER TABLE evidence.context FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON evidence.context USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.manual_execution ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.manual_execution ADD FOREIGN KEY (project_id,trial_id) REFERENCES workflow.trial(project_id,id);

CREATE INDEX ON workflow.manual_execution(project_id,trial_id);

ALTER TABLE workflow.manual_execution ADD FOREIGN KEY (project_id,environment_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON workflow.manual_execution(project_id,environment_version_id);

ALTER TABLE workflow.manual_execution ADD FOREIGN KEY (project_id,resource_id) REFERENCES dispatch.resource(project_id,id);

CREATE INDEX ON workflow.manual_execution(project_id,resource_id);

ALTER TABLE workflow.manual_execution ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.manual_execution FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.manual_execution USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.attempt_completion ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.attempt_completion ADD FOREIGN KEY (project_id,attempt_id) REFERENCES dispatch.attempt(project_id,id);

CREATE INDEX ON dispatch.attempt_completion(project_id,attempt_id);

ALTER TABLE dispatch.attempt_completion ADD FOREIGN KEY (project_id,supersedes_id) REFERENCES dispatch.attempt_completion(project_id,id);

CREATE INDEX ON dispatch.attempt_completion(project_id,supersedes_id);

ALTER TABLE dispatch.attempt_completion ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.attempt_completion FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.attempt_completion USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.manual_step ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.manual_step ADD FOREIGN KEY (project_id,manual_execution_id) REFERENCES workflow.manual_execution(project_id,id);

CREATE INDEX ON workflow.manual_step(project_id,manual_execution_id);

ALTER TABLE workflow.manual_step ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.manual_step FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.manual_step USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE access.operation_job ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE access.operation_job ENABLE ROW LEVEL SECURITY;

ALTER TABLE access.operation_job FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON access.operation_job USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE assessment.calibration_result ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assessment.calibration_result ADD FOREIGN KEY (project_id,calibration_id) REFERENCES assessment.calibration(project_id,id);

CREATE INDEX ON assessment.calibration_result(project_id,calibration_id);

ALTER TABLE assessment.calibration_result ADD FOREIGN KEY (project_id,work_attempt_id) REFERENCES dispatch.work_attempt(project_id,id);

CREATE INDEX ON assessment.calibration_result(project_id,work_attempt_id);

ALTER TABLE assessment.calibration_result ENABLE ROW LEVEL SECURITY;

ALTER TABLE assessment.calibration_result FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assessment.calibration_result USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.budget_ledger ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.budget_ledger ADD FOREIGN KEY (project_id,account_id) REFERENCES dispatch.budget_account(project_id,id);

CREATE INDEX ON dispatch.budget_ledger(project_id,account_id);

ALTER TABLE dispatch.budget_ledger ADD FOREIGN KEY (project_id,reservation_id) REFERENCES dispatch.reservation(project_id,id);

CREATE INDEX ON dispatch.budget_ledger(project_id,reservation_id);

ALTER TABLE dispatch.budget_ledger ADD FOREIGN KEY (project_id,usage_id) REFERENCES dispatch.usage_entry(project_id,id);

CREATE INDEX ON dispatch.budget_ledger(project_id,usage_id);

ALTER TABLE dispatch.budget_ledger ADD FOREIGN KEY (project_id,valuation_id) REFERENCES dispatch.usage_valuation(project_id,id);

CREATE INDEX ON dispatch.budget_ledger(project_id,valuation_id);

ALTER TABLE dispatch.budget_ledger ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.budget_ledger FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.budget_ledger USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE policy.permission_pack_version ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE policy.permission_pack_version ENABLE ROW LEVEL SECURITY;

ALTER TABLE policy.permission_pack_version FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON policy.permission_pack_version USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE policy.match_rule_version ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE policy.match_rule_version ADD FOREIGN KEY (project_id,pack_version_id) REFERENCES policy.permission_pack_version(project_id,id);

CREATE INDEX ON policy.match_rule_version(project_id,pack_version_id);

ALTER TABLE policy.match_rule_version ENABLE ROW LEVEL SECURITY;

ALTER TABLE policy.match_rule_version FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON policy.match_rule_version USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE policy.task_binding ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE policy.task_binding ADD FOREIGN KEY (project_id,task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON policy.task_binding(project_id,task_id);

ALTER TABLE policy.task_binding ADD FOREIGN KEY (project_id,pack_version_id) REFERENCES policy.permission_pack_version(project_id,id);

CREATE INDEX ON policy.task_binding(project_id,pack_version_id);

ALTER TABLE policy.task_binding ADD FOREIGN KEY (project_id,rule_version_id) REFERENCES policy.match_rule_version(project_id,id);

CREATE INDEX ON policy.task_binding(project_id,rule_version_id);

ALTER TABLE policy.task_binding ENABLE ROW LEVEL SECURITY;

ALTER TABLE policy.task_binding FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON policy.task_binding USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE workflow.task_relation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.task_relation ADD FOREIGN KEY (project_id,parent_task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON workflow.task_relation(project_id,parent_task_id);

ALTER TABLE workflow.task_relation ADD FOREIGN KEY (project_id,child_task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON workflow.task_relation(project_id,child_task_id);

ALTER TABLE workflow.task_relation ADD FOREIGN KEY (project_id,object_version_id) REFERENCES registry.object_version(project_id,id);

CREATE INDEX ON workflow.task_relation(project_id,object_version_id);

ALTER TABLE workflow.task_relation ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.task_relation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.task_relation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE results.baseline_promotion ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE results.baseline_promotion ADD FOREIGN KEY (project_id,snapshot_id) REFERENCES results.snapshot(project_id,id);

CREATE INDEX ON results.baseline_promotion(project_id,snapshot_id);

ALTER TABLE results.baseline_promotion ADD FOREIGN KEY (project_id,gate_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON results.baseline_promotion(project_id,gate_version_id);

ALTER TABLE results.baseline_promotion ENABLE ROW LEVEL SECURITY;

ALTER TABLE results.baseline_promotion FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON results.baseline_promotion USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE results.trend_selection ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE results.trend_selection ENABLE ROW LEVEL SECURITY;

ALTER TABLE results.trend_selection FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON results.trend_selection USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE assistance.work_item ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assistance.work_item ADD FOREIGN KEY (project_id,task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON assistance.work_item(project_id,task_id);

ALTER TABLE assistance.work_item ENABLE ROW LEVEL SECURITY;

ALTER TABLE assistance.work_item FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assistance.work_item USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE results.feedback ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE results.feedback ADD FOREIGN KEY (project_id,snapshot_id) REFERENCES results.snapshot(project_id,id);

CREATE INDEX ON results.feedback(project_id,snapshot_id);

ALTER TABLE results.feedback ADD FOREIGN KEY (project_id,task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON results.feedback(project_id,task_id);

ALTER TABLE results.feedback ADD FOREIGN KEY (project_id,candidate_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON results.feedback(project_id,candidate_version_id);

ALTER TABLE results.feedback ENABLE ROW LEVEL SECURITY;

ALTER TABLE results.feedback FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON results.feedback USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE evidence.availability ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE evidence.availability ADD FOREIGN KEY (project_id,record_id) REFERENCES evidence.record(project_id,id);

CREATE INDEX ON evidence.availability(project_id,record_id);

ALTER TABLE evidence.availability ENABLE ROW LEVEL SECURITY;

ALTER TABLE evidence.availability FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON evidence.availability USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE assessment.validity_decision ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assessment.validity_decision ADD FOREIGN KEY (project_id,score_id) REFERENCES assessment.score_result(project_id,id);

CREATE INDEX ON assessment.validity_decision(project_id,score_id);

ALTER TABLE assessment.validity_decision ADD FOREIGN KEY (project_id,opinion_id) REFERENCES review.opinion(project_id,id);

CREATE INDEX ON assessment.validity_decision(project_id,opinion_id);

ALTER TABLE assessment.validity_decision ADD FOREIGN KEY (project_id,supersedes_id) REFERENCES assessment.validity_decision(project_id,id);

CREATE INDEX ON assessment.validity_decision(project_id,supersedes_id);

ALTER TABLE assessment.validity_decision ENABLE ROW LEVEL SECURITY;

ALTER TABLE assessment.validity_decision FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assessment.validity_decision USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.usage_valuation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.usage_valuation ADD FOREIGN KEY (project_id,usage_id) REFERENCES dispatch.usage_entry(project_id,id);

CREATE INDEX ON dispatch.usage_valuation(project_id,usage_id);

ALTER TABLE dispatch.usage_valuation ADD FOREIGN KEY (project_id,supersedes_id) REFERENCES dispatch.usage_valuation(project_id,id);

CREATE INDEX ON dispatch.usage_valuation(project_id,supersedes_id);

ALTER TABLE dispatch.usage_valuation ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.usage_valuation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.usage_valuation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE review.pilot_assignment ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE review.pilot_assignment ADD FOREIGN KEY (project_id,pilot_id) REFERENCES planning.pilot(project_id,id);

CREATE INDEX ON review.pilot_assignment(project_id,pilot_id);

ALTER TABLE review.pilot_assignment ENABLE ROW LEVEL SECURITY;

ALTER TABLE review.pilot_assignment FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON review.pilot_assignment USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE review.pilot_opinion ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE review.pilot_opinion ADD FOREIGN KEY (project_id,assignment_id) REFERENCES review.pilot_assignment(project_id,id);

CREATE INDEX ON review.pilot_opinion(project_id,assignment_id);

ALTER TABLE review.pilot_opinion ENABLE ROW LEVEL SECURITY;

ALTER TABLE review.pilot_opinion FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON review.pilot_opinion USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE dispatch.cleanup_record ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.cleanup_record ADD FOREIGN KEY (project_id,attempt_id) REFERENCES dispatch.attempt(project_id,id);

CREATE INDEX ON dispatch.cleanup_record(project_id,attempt_id);

ALTER TABLE dispatch.cleanup_record ADD FOREIGN KEY (project_id,supersedes_id) REFERENCES dispatch.cleanup_record(project_id,id);

CREATE INDEX ON dispatch.cleanup_record(project_id,supersedes_id);

ALTER TABLE dispatch.cleanup_record ADD FOREIGN KEY (project_id,work_attempt_id) REFERENCES dispatch.work_attempt(project_id,id);

CREATE INDEX ON dispatch.cleanup_record(project_id,work_attempt_id);

ALTER TABLE dispatch.cleanup_record ADD FOREIGN KEY (project_id,lease_id) REFERENCES dispatch.resource_lease(project_id,id);

CREATE INDEX ON dispatch.cleanup_record(project_id,lease_id);

ALTER TABLE dispatch.cleanup_record ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.cleanup_record FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.cleanup_record USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE assessment.calibration_spec ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assessment.calibration_spec ADD FOREIGN KEY (project_id,calibration_id) REFERENCES assessment.calibration(project_id,id);

CREATE INDEX ON assessment.calibration_spec(project_id,calibration_id);

ALTER TABLE assessment.calibration_spec ADD FOREIGN KEY (project_id,statistics_rule_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON assessment.calibration_spec(project_id,statistics_rule_version_id);

ALTER TABLE assessment.calibration_spec ENABLE ROW LEVEL SECURITY;

ALTER TABLE assessment.calibration_spec FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assessment.calibration_spec USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE registry.validation_spec ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.validation_spec ADD FOREIGN KEY (project_id,validation_id) REFERENCES registry.validation(project_id,id);

CREATE INDEX ON registry.validation_spec(project_id,validation_id);

ALTER TABLE registry.validation_spec ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.validation_spec FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.validation_spec USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

ALTER TABLE review.pilot_resolution ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE review.pilot_resolution ADD FOREIGN KEY (project_id,pilot_id) REFERENCES planning.pilot(project_id,id);

CREATE INDEX ON review.pilot_resolution(project_id,pilot_id);

ALTER TABLE review.pilot_resolution ENABLE ROW LEVEL SECURITY;

ALTER TABLE review.pilot_resolution FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON review.pilot_resolution USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE UNIQUE INDEX resource_one_active ON dispatch.resource_lease(project_id,resource_id) WHERE state = 'ACTIVE';

CREATE UNIQUE INDEX work_one_active_attempt ON dispatch.work_attempt(project_id,work_id) WHERE state IN ('LEASED','RUNNING');

CREATE INDEX queue_ready ON dispatch.work_item(project_id,priority DESC,available_at,id) WHERE state='QUEUED';

CREATE INDEX outbox_due ON integration.outbox(next_attempt_at,id) WHERE state='PENDING';

CREATE INDEX evidence_unit ON evidence.record(project_id,unit_id,created_at DESC);

CREATE INDEX task_owner ON workflow.task(project_id,owner_id,created_at DESC,id);

CREATE FUNCTION ops.reject_immutable_change() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'IMMUTABLE_RECORD'; END; $$;

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON registry.asset_version FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON registry.asset_dependency FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON registry.confirmation FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON registry.sample FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON registry.object_version FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON registry.access_profile FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON planning.preflight FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON planning.plan_confirmation FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON planning.manifest FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON planning.manifest_binding FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON planning.mandatory_scope FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON planning.evaluation_unit FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON workflow.trial FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.attempt FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON workflow.action_receipt FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.engine_unit_map FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON evidence.file_object FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON evidence.record FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON evidence.injection_observation FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON reference.access_log FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON assessment.score_result FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON assessment.score_evidence FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON review.opinion FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON review.locked_result FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON results.snapshot FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON results.adoption FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON results.acceptance FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON integration.inbox FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.usage_entry FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON ops.audit_event FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON review.arbitration FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON review.audit_decision FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON evidence.context FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.attempt_completion FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON workflow.manual_step FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON assessment.calibration_result FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.budget_ledger FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON workflow.task_relation FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON results.baseline_promotion FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON results.trend_selection FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON assessment.validity_decision FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.usage_valuation FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON review.pilot_opinion FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.cleanup_record FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON assessment.calibration_spec FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON registry.validation_spec FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON review.pilot_resolution FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE FUNCTION registry.guard_publication() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE a registry.confirmation; b registry.confirmation; v registry.asset_version; dependency_ref jsonb;
BEGIN
 SELECT * INTO STRICT a FROM registry.confirmation WHERE project_id=NEW.project_id AND id=NEW.technical_confirmation_id;
 SELECT * INTO STRICT b FROM registry.confirmation WHERE project_id=NEW.project_id AND id=NEW.business_confirmation_id;
 SELECT * INTO STRICT v FROM registry.asset_version WHERE project_id=NEW.project_id AND id=NEW.version_id;
 IF NEW.state='PUBLISHED' THEN
  IF jsonb_typeof(v.classification->'business_line') IS DISTINCT FROM 'string'
   OR length(btrim(v.classification->>'business_line'))=0
   OR jsonb_typeof(v.classification->'task_type_refs') IS DISTINCT FROM 'array'
  THEN RAISE EXCEPTION 'ASSET_CLASSIFICATION_INCOMPLETE'; END IF;
  FOR dependency_ref IN SELECT value FROM jsonb_array_elements(v.classification->'task_type_refs') LOOP
   IF NOT EXISTS (SELECT 1 FROM registry.asset_dependency d
      JOIN registry.asset_version tv ON tv.project_id=d.project_id AND tv.id=d.dependency_id
      JOIN registry.asset ta ON ta.project_id=tv.project_id AND ta.id=tv.asset_id
      JOIN registry.asset_release tr ON tr.project_id=tv.project_id AND tr.version_id=tv.id
      WHERE d.project_id=v.project_id AND d.version_id=v.id AND d.purpose='TASK_TYPE'
       AND tv.id=(dependency_ref->>'id')::uuid AND tv.content_hash=dependency_ref->>'content_hash'
       AND ta.kind='pipeline' AND tv.payload->>'role'='TASK_TYPE' AND tr.state='PUBLISHED')
   THEN RAISE EXCEPTION 'TASK_TYPE_DEPENDENCY_NOT_PUBLISHED'; END IF;
  END LOOP;
 END IF;

 IF a.version_id<>v.id OR b.version_id<>v.id OR a.role<>'TECHNICAL' OR b.role<>'BUSINESS'
 OR a.decision<>'APPROVE' OR b.decision<>'APPROVE' OR a.principal_id=b.principal_id
 OR a.person_key=b.person_key OR a.content_hash<>v.content_hash OR b.content_hash<>v.content_hash
 THEN RAISE EXCEPTION 'INVALID_PUBLICATION_CONFIRMATIONS'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_publication BEFORE INSERT OR UPDATE ON registry.asset_release FOR EACH ROW EXECUTE FUNCTION registry.guard_publication();

-- 生产角色不可拥有表或BYPASSRLS；按模块授予最少表权限。SSO/参考服务角色见正文。



CREATE UNIQUE INDEX evidence_context_formal ON evidence.context(project_id,flow_id,unit_id,item_key) WHERE kind='FORMAL';
CREATE UNIQUE INDEX evidence_context_pilot ON evidence.context(project_id,pilot_id,item_key) WHERE kind='PILOT';
CREATE UNIQUE INDEX evidence_context_validation ON evidence.context(project_id,validation_id,item_key) WHERE kind='VALIDATION';
CREATE UNIQUE INDEX evidence_context_calibration ON evidence.context(project_id,calibration_id,item_key) WHERE kind='CALIBRATION';
CREATE UNIQUE INDEX task_one_active_binding ON policy.task_binding(project_id,task_id) WHERE state='ACTIVE';

-- BEGIN CONVERGENCE 20261201
COMMENT ON COLUMN access.operation_job.command_type IS 'operation-registry唯一命令类型；非Worker kind';

COMMENT ON COLUMN access.operation_job.payload_hash IS '同意图异内容冲突';

COMMENT ON COLUMN access.operation_job.requester_kind IS 'USER、INTEGRATION、SERVICE';

ALTER TABLE access.operation_job ADD FOREIGN KEY (project_id,subscription_id) REFERENCES integration.subscription(project_id,id);

CREATE INDEX ON access.operation_job(project_id,subscription_id);

COMMENT ON COLUMN access.operation_job.subscription_id IS '集成服务查询仅本订阅触发回执';

COMMENT ON COLUMN access.operation_job.contract_version IS '完成条件注册版本';

ALTER TABLE assessment.score_job ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON assessment.score_job(project_id,flow_id);

COMMENT ON COLUMN assessment.score_job.flow_id IS '唯一正式启动归属；禁止跨flow采用';

ALTER TABLE dispatch.effort_confirmation ADD FOREIGN KEY (project_id,entry_id) REFERENCES dispatch.effort_entry(project_id,id);

CREATE INDEX ON dispatch.effort_confirmation(project_id,entry_id);

COMMENT ON COLUMN dispatch.effort_confirmation.entry_id IS '';

COMMENT ON COLUMN dispatch.effort_confirmation.revision IS '';

COMMENT ON COLUMN dispatch.effort_confirmation.decision IS '';

COMMENT ON COLUMN dispatch.effort_confirmation.reason IS '';

COMMENT ON COLUMN dispatch.effort_confirmation.confirmed_by IS '';

COMMENT ON COLUMN dispatch.effort_confirmation.policy_version IS '';

ALTER TABLE dispatch.effort_confirmation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.effort_confirmation ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.effort_confirmation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.effort_confirmation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.effort_confirmation FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

ALTER TABLE dispatch.effort_entry ADD FOREIGN KEY (project_id,task_id) REFERENCES workflow.task(project_id,id);

CREATE INDEX ON dispatch.effort_entry(project_id,task_id);

COMMENT ON COLUMN dispatch.effort_entry.task_id IS '';

ALTER TABLE dispatch.effort_entry ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON dispatch.effort_entry(project_id,flow_id);

COMMENT ON COLUMN dispatch.effort_entry.flow_id IS '';

COMMENT ON COLUMN dispatch.effort_entry.recorded_by IS '';

COMMENT ON COLUMN dispatch.effort_entry.activity IS '';

COMMENT ON COLUMN dispatch.effort_entry.duration_minutes IS '';

COMMENT ON COLUMN dispatch.effort_entry.activity_date IS '';

COMMENT ON COLUMN dispatch.effort_entry.source IS '';

COMMENT ON COLUMN dispatch.effort_entry.source_ref IS '';

COMMENT ON COLUMN dispatch.effort_entry.notes IS '';

ALTER TABLE dispatch.effort_entry ADD FOREIGN KEY (project_id,supersedes_id) REFERENCES dispatch.effort_entry(project_id,id);

CREATE INDEX ON dispatch.effort_entry(project_id,supersedes_id);

COMMENT ON COLUMN dispatch.effort_entry.supersedes_id IS '';

ALTER TABLE dispatch.effort_entry ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.effort_entry ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.effort_entry FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.effort_entry USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.effort_entry FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

ALTER TABLE dispatch.engine_receipt ADD FOREIGN KEY (project_id,invocation_id) REFERENCES dispatch.engine_invocation(project_id,id);

CREATE INDEX ON dispatch.engine_receipt(project_id,invocation_id);

COMMENT ON COLUMN dispatch.engine_receipt.invocation_id IS '';

COMMENT ON COLUMN dispatch.engine_receipt.source_event_id IS '';

COMMENT ON COLUMN dispatch.engine_receipt.sequence IS '';

COMMENT ON COLUMN dispatch.engine_receipt.payload_hash IS '';

ALTER TABLE dispatch.engine_receipt ADD FOREIGN KEY (project_id,work_attempt_id) REFERENCES dispatch.work_attempt(project_id,id);

CREATE INDEX ON dispatch.engine_receipt(project_id,work_attempt_id);

COMMENT ON COLUMN dispatch.engine_receipt.work_attempt_id IS '';

COMMENT ON COLUMN dispatch.engine_receipt.generation IS '';

COMMENT ON COLUMN dispatch.engine_receipt.epoch IS '';

COMMENT ON COLUMN dispatch.engine_receipt.raw_state IS '';

COMMENT ON COLUMN dispatch.engine_receipt.receipt_payload IS '';

COMMENT ON COLUMN dispatch.engine_receipt.accepted_for_progress IS '';

ALTER TABLE dispatch.engine_receipt ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.engine_receipt ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.engine_receipt FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.engine_receipt USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.engine_receipt FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

ALTER TABLE evidence.context ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON evidence.context(project_id,flow_id);

COMMENT ON COLUMN evidence.context.flow_id IS '正式路径必须绑定flow；非正式/未启动草稿为空';

ALTER TABLE evidence.context ADD FOREIGN KEY (project_id,manifest_id) REFERENCES planning.manifest(project_id,id);

CREATE INDEX ON evidence.context(project_id,manifest_id);

COMMENT ON COLUMN evidence.context.manifest_id IS 'FORMAL由服务端从flow/unit一致解析';

ALTER TABLE ingestion.import_job ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON ingestion.import_job(project_id,flow_id);

COMMENT ON COLUMN ingestion.import_job.flow_id IS '正式路径必须绑定flow；非正式/未启动草稿为空';

ALTER TABLE ingestion.reference_attachment ADD FOREIGN KEY (project_id,import_id) REFERENCES ingestion.import_job(project_id,id);

CREATE INDEX ON ingestion.reference_attachment(project_id,import_id);

COMMENT ON COLUMN ingestion.reference_attachment.import_id IS '';

COMMENT ON COLUMN ingestion.reference_attachment.row_key IS '';

COMMENT ON COLUMN ingestion.reference_attachment.stage_id IS 'reference服务返回的远端暂存ID';

ALTER TABLE ingestion.reference_attachment ADD FOREIGN KEY (project_id,sample_id) REFERENCES registry.sample(project_id,id);

CREATE INDEX ON ingestion.reference_attachment(project_id,sample_id);

COMMENT ON COLUMN ingestion.reference_attachment.sample_id IS '';

ALTER TABLE ingestion.reference_attachment ADD FOREIGN KEY (project_id,reference_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON ingestion.reference_attachment(project_id,reference_version_id);

COMMENT ON COLUMN ingestion.reference_attachment.reference_version_id IS '';

COMMENT ON COLUMN ingestion.reference_attachment.content_hash IS '';

COMMENT ON COLUMN ingestion.reference_attachment.state IS '';

COMMENT ON COLUMN ingestion.reference_attachment.item_id IS '远端关联回执，成功后记录';

COMMENT ON COLUMN ingestion.reference_attachment.attempts IS '';

COMMENT ON COLUMN ingestion.reference_attachment.next_attempt_at IS '';

COMMENT ON COLUMN ingestion.reference_attachment.last_error IS '';

ALTER TABLE ingestion.reference_attachment ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE ingestion.reference_attachment ENABLE ROW LEVEL SECURITY;

ALTER TABLE ingestion.reference_attachment FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON ingestion.reference_attachment USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

COMMENT ON COLUMN integration.outbox.aggregate_type IS 'EventEnvelope/2.0持久字段';

COMMENT ON COLUMN integration.outbox.correlation_id IS 'EventEnvelope/2.0持久字段';

COMMENT ON COLUMN integration.outbox.causation_id IS 'EventEnvelope/2.0持久字段';

COMMENT ON COLUMN integration.outbox.schema_version IS 'EventEnvelope/2.0持久字段';

COMMENT ON COLUMN integration.outbox.occurred_at IS 'EventEnvelope/2.0持久字段';

ALTER TABLE reference.link_receipt ADD FOREIGN KEY (project_id,locked_result_id) REFERENCES review.locked_result(project_id,id);

CREATE INDEX ON reference.link_receipt(project_id,locked_result_id);

COMMENT ON COLUMN reference.link_receipt.locked_result_id IS '';

ALTER TABLE reference.link_receipt ADD FOREIGN KEY (project_id,reference_version_id) REFERENCES registry.asset_version(project_id,id);

CREATE INDEX ON reference.link_receipt(project_id,reference_version_id);

COMMENT ON COLUMN reference.link_receipt.reference_version_id IS '';

ALTER TABLE reference.link_receipt ADD FOREIGN KEY (project_id,sample_id) REFERENCES registry.sample(project_id,id);

CREATE INDEX ON reference.link_receipt(project_id,sample_id);

COMMENT ON COLUMN reference.link_receipt.sample_id IS '';

ALTER TABLE reference.link_receipt ADD FOREIGN KEY (project_id,item_id) REFERENCES reference.item(project_id,id);

CREATE INDEX ON reference.link_receipt(project_id,item_id);

COMMENT ON COLUMN reference.link_receipt.item_id IS '';

COMMENT ON COLUMN reference.link_receipt.source_hash IS '';

COMMENT ON COLUMN reference.link_receipt.content_hash IS '';

COMMENT ON COLUMN reference.link_receipt.payload_hash IS '';

ALTER TABLE reference.link_receipt ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE reference.link_receipt ENABLE ROW LEVEL SECURITY;

ALTER TABLE reference.link_receipt FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON reference.link_receipt USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON reference.link_receipt FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

ALTER TABLE results.snapshot ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON results.snapshot(project_id,flow_id);

COMMENT ON COLUMN results.snapshot.flow_id IS '唯一正式启动归属；禁止跨flow采用';

ALTER TABLE results.snapshot ADD FOREIGN KEY (project_id,run_id) REFERENCES workflow.run(project_id,id);

CREATE INDEX ON results.snapshot(project_id,run_id);

COMMENT ON COLUMN results.snapshot.run_id IS '存在实际执行时绑定该flow的真实run；已有记录为空';

COMMENT ON COLUMN results.snapshot.published_at IS '创建事务提交即发布；不可变';

COMMENT ON COLUMN results.snapshot.publication_state IS '本期只持久化已发布快照';

ALTER TABLE review.batch ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON review.batch(project_id,flow_id);

COMMENT ON COLUMN review.batch.flow_id IS '正式路径必须绑定flow；非正式/未启动草稿为空';

ALTER TABLE workflow.external_action ADD FOREIGN KEY (project_id,flow_id) REFERENCES workflow.flow_instance(project_id,id);

CREATE INDEX ON workflow.external_action(project_id,flow_id);

COMMENT ON COLUMN workflow.external_action.flow_id IS '正式动作键的稳定组成；技术attempt不进入键';

ALTER TABLE workflow.external_action ADD FOREIGN KEY (project_id,unit_id) REFERENCES planning.evaluation_unit(project_id,id);

CREATE INDEX ON workflow.external_action(project_id,unit_id);

COMMENT ON COLUMN workflow.external_action.unit_id IS '正式动作键的稳定组成；技术attempt不进入键';

COMMENT ON COLUMN workflow.external_action.logical_trial_no IS '正式动作键的稳定组成；技术attempt不进入键';

COMMENT ON COLUMN workflow.external_action.step_key IS '正式动作键的稳定组成；技术attempt不进入键';

COMMENT ON COLUMN workflow.external_action.logical_action_sequence IS '正式动作键的稳定组成；技术attempt不进入键';

COMMENT ON COLUMN workflow.manual_execution.last_heartbeat_sequence IS '首次为-1，接受序号从0开始';

COMMENT ON COLUMN workflow.manual_execution.last_heartbeat_hash IS '同序号重放判定';

ALTER TABLE workflow.flow_instance ADD UNIQUE (project_id,id,manifest_id);

ALTER TABLE workflow.flow_instance ADD UNIQUE (project_id,id,task_id);

ALTER TABLE planning.evaluation_unit ADD UNIQUE (project_id,id,manifest_id);

ALTER TABLE workflow.run ADD UNIQUE (project_id,id,flow_id);

ALTER TABLE results.snapshot ADD FOREIGN KEY (project_id,run_id,flow_id) REFERENCES workflow.run(project_id,id,flow_id);

ALTER TABLE review.batch ADD FOREIGN KEY (project_id,flow_id,task_id) REFERENCES workflow.flow_instance(project_id,id,task_id);

ALTER TABLE dispatch.effort_entry ADD FOREIGN KEY (project_id,flow_id,task_id) REFERENCES workflow.flow_instance(project_id,id,task_id);

ALTER TABLE assessment.score_job ADD FOREIGN KEY (project_id,flow_id,manifest_id) REFERENCES workflow.flow_instance(project_id,id,manifest_id);

ALTER TABLE results.snapshot ADD FOREIGN KEY (project_id,flow_id,manifest_id) REFERENCES workflow.flow_instance(project_id,id,manifest_id);

ALTER TABLE review.batch ADD FOREIGN KEY (project_id,flow_id,manifest_id) REFERENCES workflow.flow_instance(project_id,id,manifest_id);

ALTER TABLE evidence.context ADD FOREIGN KEY (project_id,flow_id,manifest_id) REFERENCES workflow.flow_instance(project_id,id,manifest_id);

ALTER TABLE assessment.score_job ADD FOREIGN KEY (project_id,unit_id,manifest_id) REFERENCES planning.evaluation_unit(project_id,id,manifest_id);

ALTER TABLE evidence.context ADD FOREIGN KEY (project_id,unit_id,manifest_id) REFERENCES planning.evaluation_unit(project_id,id,manifest_id);

CREATE INDEX snapshot_flow_published ON results.snapshot(project_id,flow_id,published_at DESC,id);

CREATE INDEX effort_confirm_latest ON dispatch.effort_confirmation(project_id,entry_id,revision DESC);

CREATE INDEX reference_attachment_due ON ingestion.reference_attachment(project_id,next_attempt_at) WHERE state='PENDING';


CREATE FUNCTION results.guard_adoption_flow() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE selected_flow uuid; selected_manifest uuid; source_flow uuid; source_unit uuid; source_metric uuid;
BEGIN
 SELECT flow_id,manifest_id INTO STRICT selected_flow,selected_manifest FROM results.snapshot WHERE project_id=NEW.project_id AND id=NEW.snapshot_id;
 IF NOT EXISTS (SELECT 1 FROM planning.evaluation_unit WHERE project_id=NEW.project_id AND id=NEW.unit_id AND manifest_id=selected_manifest) THEN RAISE EXCEPTION 'ADOPTION_UNIT_SCOPE_MISMATCH'; END IF;
 IF NEW.score_result_id IS NOT NULL THEN
   SELECT j.flow_id,j.unit_id,j.metric_version_id INTO STRICT source_flow,source_unit,source_metric FROM assessment.score_result r JOIN assessment.score_job j ON j.project_id=r.project_id AND j.id=r.job_id WHERE r.project_id=NEW.project_id AND r.id=NEW.score_result_id;
   IF source_unit<>NEW.unit_id OR source_metric<>NEW.metric_version_id THEN RAISE EXCEPTION 'ADOPTION_RESULT_SCOPE_MISMATCH'; END IF;
 ELSE
   SELECT b.flow_id INTO STRICT source_flow FROM review.locked_result r JOIN review.batch b ON b.project_id=r.project_id AND b.id=r.batch_id WHERE r.project_id=NEW.project_id AND r.id=NEW.review_result_id AND b.state='LOCKED' AND b.purpose='FORMAL_SCORE';
 END IF;
 IF source_flow IS DISTINCT FROM selected_flow THEN RAISE EXCEPTION 'CROSS_FLOW_ADOPTION'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_adoption_flow BEFORE INSERT ON results.adoption FOR EACH ROW EXECUTE FUNCTION results.guard_adoption_flow();

CREATE FUNCTION assessment.guard_score_evidence_flow() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE score_flow uuid; score_unit uuid; material_flow uuid; material_unit uuid;
BEGIN
 SELECT j.flow_id,j.unit_id INTO STRICT score_flow,score_unit FROM assessment.score_result r JOIN assessment.score_job j ON j.project_id=r.project_id AND j.id=r.job_id WHERE r.project_id=NEW.project_id AND r.id=NEW.score_result_id;
 SELECT c.flow_id,c.unit_id INTO STRICT material_flow,material_unit FROM evidence.record r JOIN evidence.context c ON c.project_id=r.project_id AND c.id=r.context_id WHERE r.project_id=NEW.project_id AND r.id=NEW.record_id AND c.kind='FORMAL';
 IF score_flow IS DISTINCT FROM material_flow OR score_unit IS DISTINCT FROM material_unit THEN RAISE EXCEPTION 'CROSS_FLOW_SCORE_EVIDENCE'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_score_evidence_flow BEFORE INSERT ON assessment.score_evidence FOR EACH ROW EXECUTE FUNCTION assessment.guard_score_evidence_flow();

CREATE FUNCTION dispatch.guard_effort_correction() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prior dispatch.effort_entry;
BEGIN
 IF NEW.supersedes_id IS NOT NULL THEN
   SELECT * INTO STRICT prior FROM dispatch.effort_entry WHERE project_id=NEW.project_id AND id=NEW.supersedes_id FOR UPDATE;
   IF prior.task_id<>NEW.task_id OR prior.recorded_by<>NEW.recorded_by OR prior.activity_date<>NEW.activity_date THEN RAISE EXCEPTION 'EFFORT_CORRECTION_SCOPE_MISMATCH'; END IF;
   IF EXISTS (SELECT 1 FROM dispatch.effort_entry WHERE project_id=NEW.project_id AND supersedes_id=NEW.supersedes_id) THEN RAISE EXCEPTION 'EFFORT_CORRECTION_BRANCH_CONFLICT'; END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_effort_correction BEFORE INSERT ON dispatch.effort_entry FOR EACH ROW EXECUTE FUNCTION dispatch.guard_effort_correction();
-- effort_entry UNIQUE(project_id,supersedes_id) permits many roots and one successor per non-null parent.

-- Latest confirmation per entry; accepted descendants supersede earlier accepted entries.
-- security_invoker keeps caller project RLS. No financial amount is invented.
CREATE VIEW dispatch.effective_effort WITH (security_invoker=true) AS
WITH RECURSIVE latest AS (
 SELECT DISTINCT ON (project_id,entry_id) project_id,entry_id,decision,revision
 FROM dispatch.effort_confirmation ORDER BY project_id,entry_id,revision DESC
), accepted AS (
 SELECT e.* FROM dispatch.effort_entry e JOIN latest c ON c.project_id=e.project_id AND c.entry_id=e.id WHERE c.decision='ACCEPTED'
), replaced(project_id,ancestor_id) AS (
 SELECT project_id,supersedes_id FROM accepted WHERE supersedes_id IS NOT NULL
 UNION
 SELECT r.project_id,e.supersedes_id FROM replaced r JOIN dispatch.effort_entry e ON e.project_id=r.project_id AND e.id=r.ancestor_id WHERE e.supersedes_id IS NOT NULL
)
SELECT a.*, a.duration_minutes::numeric/60 AS effective_hours FROM accepted a
WHERE NOT EXISTS (SELECT 1 FROM replaced r WHERE r.project_id=a.project_id AND r.ancestor_id=a.id);

-- END CONVERGENCE 20261201

CREATE FUNCTION review.guard_batch_binding() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.flow_id IS NOT NULL AND (NEW.flow_id IS DISTINCT FROM OLD.flow_id OR NEW.manifest_id IS DISTINCT FROM OLD.manifest_id OR NEW.task_id IS DISTINCT FROM OLD.task_id) THEN RAISE EXCEPTION 'FORMAL_REVIEW_BINDING_IMMUTABLE'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_batch_binding BEFORE UPDATE ON review.batch FOR EACH ROW EXECUTE FUNCTION review.guard_batch_binding();



-- BEGIN FULL PRD DATA CLOSURE 20261202

CREATE TABLE workflow.requirement (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  source_system text NOT NULL,
  source_key text NOT NULL,
  current_revision bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,source_system,source_key),
  CHECK (current_revision>=1)
);

CREATE TABLE workflow.requirement_revision (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  requirement_id uuid NOT NULL,
  revision bigint NOT NULL,
  source_revision text NOT NULL,
  title text NOT NULL,
  goal text,
  success_criteria jsonb,
  data_scope jsonb,
  authorization_refs jsonb,
  object_version_id uuid,
  acceptance_owner_id text,
  content_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,requirement_id,revision),
  UNIQUE (project_id,requirement_id,source_revision),
  CHECK (revision>=1)
);

CREATE TABLE workflow.requirement_confirmation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  requirement_revision_id uuid NOT NULL,
  content_hash char(64) NOT NULL,
  actor_id text NOT NULL,
  decision text NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (decision IN ('CONFIRMED','RETURNED'))
);

CREATE TABLE integration.delivery_receipt (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  delivery_id uuid NOT NULL,
  source_event_id text NOT NULL,
  status text NOT NULL,
  received_at timestamptz NOT NULL,
  receipt_hash char(64) NOT NULL,
  reference jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,delivery_id,source_event_id),
  CHECK (status IN ('RECEIVED','FAILED'))
);

CREATE TABLE dispatch.price_rule_version (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  rule_key text NOT NULL,
  version bigint NOT NULL,
  currency text NOT NULL,
  charge_item text NOT NULL,
  unit text NOT NULL,
  unit_price numeric(30,12) NOT NULL,
  effective_from timestamptz NOT NULL,
  effective_to timestamptz,
  approved_by text NOT NULL,
  content_hash char(64) NOT NULL,
  rounding_mode text NOT NULL,
  rounding_scale integer NOT NULL,
  rounding_scope text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,rule_key,version),
  CHECK (version>=1),
  CHECK (unit_price>=0),
  CHECK (effective_to IS NULL OR effective_to>effective_from),
  CHECK (rounding_mode IN ('HALF_EVEN','HALF_UP','DOWN','UP')),
  CHECK (rounding_scale BETWEEN 0 AND 12),
  CHECK (rounding_scope='ENTRY')
);

CREATE TABLE dispatch.usage_pricing_job (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  usage_ids jsonb NOT NULL,
  selection_hash char(64) NOT NULL,
  price_rule_version_id uuid NOT NULL,
  state text NOT NULL,
  result_ref jsonb,
  error jsonb,
  requested_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (state IN ('QUEUED','RUNNING','SUCCEEDED','FAILED','CANCELLED'))
);

CREATE TABLE ops.alert (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  source_event_id uuid NOT NULL,
  alert_type text NOT NULL,
  resource_ref jsonb NOT NULL,
  severity text NOT NULL,
  owner_id text,
  state text NOT NULL,
  latest_revision bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,source_event_id,alert_type,resource_ref),
  CHECK (state IN ('OPEN','ACKNOWLEDGED','RESOLVED')),
  CHECK (severity IN ('INFO','WARNING','ERROR','CRITICAL')),
  CHECK (latest_revision>=1),
  CHECK (jsonb_typeof(resource_ref)='object')
);

CREATE TABLE ops.alert_action (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  alert_id uuid NOT NULL,
  revision bigint NOT NULL,
  action text NOT NULL,
  actor_id text NOT NULL,
  reason text NOT NULL,
  resolution_evidence jsonb NOT NULL,
  source_idempotency text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,alert_id,revision),
  UNIQUE (project_id,source_idempotency),
  CHECK (action IN ('ACKNOWLEDGE','RESOLVE','REOPEN')),
  CHECK (revision>=1)
);

CREATE TABLE ops.alert_rule (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  scope jsonb NOT NULL,
  alert_type text NOT NULL,
  threshold jsonb NOT NULL,
  routing jsonb NOT NULL,
  enabled boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id)
);

CREATE TABLE registry.source_disclosure (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  source_namespace text NOT NULL,
  independent_group_key text NOT NULL,
  purpose text NOT NULL,
  audience text NOT NULL,
  occurred_at timestamptz NOT NULL,
  reason text NOT NULL,
  evidence_refs jsonb NOT NULL,
  recorded_by text NOT NULL,
  source_event_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  UNIQUE (project_id,source_event_key)
);

CREATE TABLE assessment.scorer_change_validation (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  previous_qualification_id uuid NOT NULL,
  previous_scorer_version_id uuid NOT NULL,
  candidate_scorer_version_id uuid NOT NULL,
  scope_hash char(64) NOT NULL,
  changed_paths jsonb NOT NULL,
  validation_evidence_refs jsonb NOT NULL,
  conclusion text NOT NULL,
  reason text NOT NULL,
  approved_by text NOT NULL,
  content_hash char(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (conclusion='NO_BEHAVIOR_IMPACT'),
  CHECK (previous_scorer_version_id<>candidate_scorer_version_id)
);

CREATE TABLE integration.subscription_decision (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  subscription_id uuid NOT NULL,
  config_hash char(64) NOT NULL,
  decision text NOT NULL,
  validation_ref jsonb,
  actor_id text NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (decision IN ('ENABLE','DISABLE')),
  CHECK (decision <> 'ENABLE' OR validation_ref IS NOT NULL)
);

CREATE TABLE assistance.proposal_decision (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  proposal_id uuid NOT NULL,
  decision text NOT NULL,
  actor_id text NOT NULL,
  reason text NOT NULL,
  expected_version bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (decision IN ('ADOPT','REJECT','CANCEL'))
);

CREATE TABLE results.diagnosis_decision (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  diagnosis_id uuid NOT NULL,
  decision text NOT NULL,
  category text NOT NULL,
  evidence_ids jsonb NOT NULL,
  reason text NOT NULL,
  actor_id text NOT NULL,
  expected_version bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  row_version bigint NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE (project_id,id),
  CHECK (decision IN ('CONFIRM','DISMISS')),
  CHECK (category IN ('PRODUCT','REQUIREMENT','DATA','SCORING','PLATFORM'))
);

COMMENT ON COLUMN ingestion.import_job.mode IS 'PREVIEW或COMMIT';

COMMENT ON COLUMN ingestion.import_job.preview_id IS 'preview_id';

ALTER TABLE ingestion.import_job ADD FOREIGN KEY (project_id,preview_id) REFERENCES ingestion.import_job(project_id,id);

COMMENT ON COLUMN ingestion.import_job.source_revision IS 'source_revision';

COMMENT ON COLUMN ingestion.import_job.source_config IS 'source_config';

COMMENT ON COLUMN ingestion.import_job.selection IS 'selection';

COMMENT ON COLUMN ingestion.import_job.preview_result IS 'preview_result';

COMMENT ON COLUMN ingestion.import_job.preview_hash IS 'preview_hash';

COMMENT ON COLUMN ingestion.import_job.confirmed_by IS 'confirmed_by';

COMMENT ON COLUMN workflow.task.requirement_revision_id IS 'requirement_revision_id';

ALTER TABLE workflow.task ADD FOREIGN KEY (project_id,requirement_revision_id) REFERENCES workflow.requirement_revision(project_id,id);

COMMENT ON COLUMN planning.plan_revision.requirement_revision_id IS 'requirement_revision_id';

ALTER TABLE planning.plan_revision ADD FOREIGN KEY (project_id,requirement_revision_id) REFERENCES workflow.requirement_revision(project_id,id);

COMMENT ON COLUMN assessment.qualification.basis IS 'basis';

COMMENT ON COLUMN assessment.qualification.change_validation_id IS 'change_validation_id';

ALTER TABLE assessment.qualification ADD FOREIGN KEY (project_id,change_validation_id) REFERENCES assessment.scorer_change_validation(project_id,id);

COMMENT ON COLUMN assessment.qualification.previous_qualification_id IS 'previous_qualification_id';

ALTER TABLE assessment.qualification ADD FOREIGN KEY (project_id,previous_qualification_id) REFERENCES assessment.qualification(project_id,id);

COMMENT ON COLUMN review.batch.round_root_id IS 'round_root_id';

ALTER TABLE review.batch ADD FOREIGN KEY (project_id,round_root_id) REFERENCES review.batch(project_id,id);

COMMENT ON COLUMN review.batch.previous_batch_id IS 'previous_batch_id';

ALTER TABLE review.batch ADD FOREIGN KEY (project_id,previous_batch_id) REFERENCES review.batch(project_id,id);

COMMENT ON COLUMN review.batch.correction_reason IS 'correction_reason';

COMMENT ON COLUMN review.assignment.reassigned_from_id IS 'reassigned_from_id';

ALTER TABLE review.assignment ADD FOREIGN KEY (project_id,reassigned_from_id) REFERENCES review.assignment(project_id,id);

COMMENT ON COLUMN review.assignment.reassignment_reason IS 'reassignment_reason';

COMMENT ON COLUMN integration.subscription.config_hash IS 'config_hash';

COMMENT ON COLUMN integration.subscription.current_decision_id IS 'current_decision_id';

ALTER TABLE integration.subscription ADD FOREIGN KEY (project_id,current_decision_id) REFERENCES integration.subscription_decision(project_id,id);

COMMENT ON COLUMN integration.subscription.validation_ref IS 'validation_ref';

COMMENT ON COLUMN integration.delivery.kind IS 'ISSUE_SYNC或RESULT_DELIVERY';

COMMENT ON COLUMN integration.delivery.snapshot_id IS 'snapshot_id';

ALTER TABLE integration.delivery ADD FOREIGN KEY (project_id,snapshot_id) REFERENCES results.snapshot(project_id,id);

COMMENT ON COLUMN integration.delivery.report_id IS 'report_id';

ALTER TABLE integration.delivery ADD FOREIGN KEY (project_id,report_id) REFERENCES results.report(project_id,id);

COMMENT ON COLUMN integration.delivery.channel IS 'channel';

COMMENT ON COLUMN integration.delivery.request_hash IS 'request_hash';

COMMENT ON COLUMN integration.delivery.intent_key IS 'intent_key';

COMMENT ON COLUMN integration.delivery.requested_by IS 'requested_by';

COMMENT ON COLUMN results.diagnosis.category IS 'category';

COMMENT ON COLUMN workflow.requirement.source_system IS 'source_system';

COMMENT ON COLUMN workflow.requirement.source_key IS 'source_key';

COMMENT ON COLUMN workflow.requirement.current_revision IS 'current_revision';

ALTER TABLE workflow.requirement ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.requirement ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.requirement FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.requirement USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

COMMENT ON COLUMN workflow.requirement_revision.requirement_id IS 'requirement_id';

ALTER TABLE workflow.requirement_revision ADD FOREIGN KEY (project_id,requirement_id) REFERENCES workflow.requirement(project_id,id);

COMMENT ON COLUMN workflow.requirement_revision.revision IS 'revision';

COMMENT ON COLUMN workflow.requirement_revision.source_revision IS 'source_revision';

COMMENT ON COLUMN workflow.requirement_revision.title IS 'title';

COMMENT ON COLUMN workflow.requirement_revision.goal IS 'goal';

COMMENT ON COLUMN workflow.requirement_revision.success_criteria IS 'success_criteria';

COMMENT ON COLUMN workflow.requirement_revision.data_scope IS 'data_scope';

COMMENT ON COLUMN workflow.requirement_revision.authorization_refs IS 'authorization_refs';

COMMENT ON COLUMN workflow.requirement_revision.object_version_id IS 'object_version_id';

ALTER TABLE workflow.requirement_revision ADD FOREIGN KEY (project_id,object_version_id) REFERENCES registry.object_version(project_id,id);

COMMENT ON COLUMN workflow.requirement_revision.acceptance_owner_id IS 'acceptance_owner_id';

COMMENT ON COLUMN workflow.requirement_revision.content_hash IS 'content_hash';

ALTER TABLE workflow.requirement_revision ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.requirement_revision ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.requirement_revision FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.requirement_revision USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON workflow.requirement_revision FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

COMMENT ON COLUMN workflow.requirement_confirmation.requirement_revision_id IS 'requirement_revision_id';

ALTER TABLE workflow.requirement_confirmation ADD FOREIGN KEY (project_id,requirement_revision_id) REFERENCES workflow.requirement_revision(project_id,id);

COMMENT ON COLUMN workflow.requirement_confirmation.content_hash IS 'content_hash';

COMMENT ON COLUMN workflow.requirement_confirmation.actor_id IS 'actor_id';

COMMENT ON COLUMN workflow.requirement_confirmation.decision IS 'decision';

COMMENT ON COLUMN workflow.requirement_confirmation.reason IS 'reason';

ALTER TABLE workflow.requirement_confirmation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE workflow.requirement_confirmation ENABLE ROW LEVEL SECURITY;

ALTER TABLE workflow.requirement_confirmation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON workflow.requirement_confirmation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON workflow.requirement_confirmation FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

COMMENT ON COLUMN integration.delivery_receipt.delivery_id IS 'delivery_id';

ALTER TABLE integration.delivery_receipt ADD FOREIGN KEY (project_id,delivery_id) REFERENCES integration.delivery(project_id,id);

COMMENT ON COLUMN integration.delivery_receipt.source_event_id IS 'source_event_id';

COMMENT ON COLUMN integration.delivery_receipt.status IS 'status';

COMMENT ON COLUMN integration.delivery_receipt.received_at IS 'received_at';

COMMENT ON COLUMN integration.delivery_receipt.receipt_hash IS 'receipt_hash';

COMMENT ON COLUMN integration.delivery_receipt.reference IS 'reference';

ALTER TABLE integration.delivery_receipt ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE integration.delivery_receipt ENABLE ROW LEVEL SECURITY;

ALTER TABLE integration.delivery_receipt FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON integration.delivery_receipt USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON integration.delivery_receipt FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

COMMENT ON COLUMN dispatch.price_rule_version.rule_key IS 'rule_key';

COMMENT ON COLUMN dispatch.price_rule_version.version IS 'version';

COMMENT ON COLUMN dispatch.price_rule_version.currency IS 'currency';

COMMENT ON COLUMN dispatch.price_rule_version.charge_item IS 'charge_item';

COMMENT ON COLUMN dispatch.price_rule_version.unit IS 'unit';

COMMENT ON COLUMN dispatch.price_rule_version.unit_price IS 'unit_price';

COMMENT ON COLUMN dispatch.price_rule_version.effective_from IS 'effective_from';

COMMENT ON COLUMN dispatch.price_rule_version.effective_to IS 'effective_to';

COMMENT ON COLUMN dispatch.price_rule_version.approved_by IS 'approved_by';

COMMENT ON COLUMN dispatch.price_rule_version.content_hash IS 'content_hash';

ALTER TABLE dispatch.price_rule_version ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.price_rule_version ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.price_rule_version FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.price_rule_version USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON dispatch.price_rule_version FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

COMMENT ON COLUMN dispatch.usage_pricing_job.usage_ids IS 'usage_ids';

COMMENT ON COLUMN dispatch.usage_pricing_job.selection_hash IS 'selection_hash';

COMMENT ON COLUMN dispatch.usage_pricing_job.price_rule_version_id IS 'price_rule_version_id';

ALTER TABLE dispatch.usage_pricing_job ADD FOREIGN KEY (project_id,price_rule_version_id) REFERENCES dispatch.price_rule_version(project_id,id);

COMMENT ON COLUMN dispatch.usage_pricing_job.state IS 'state';

COMMENT ON COLUMN dispatch.usage_pricing_job.result_ref IS 'result_ref';

COMMENT ON COLUMN dispatch.usage_pricing_job.error IS 'error';

COMMENT ON COLUMN dispatch.usage_pricing_job.requested_by IS 'requested_by';

ALTER TABLE dispatch.usage_pricing_job ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE dispatch.usage_pricing_job ENABLE ROW LEVEL SECURITY;

ALTER TABLE dispatch.usage_pricing_job FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON dispatch.usage_pricing_job USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

COMMENT ON COLUMN ops.alert.source_event_id IS 'source_event_id';

COMMENT ON COLUMN ops.alert.alert_type IS 'alert_type';

COMMENT ON COLUMN ops.alert.resource_ref IS 'resource_ref';

COMMENT ON COLUMN ops.alert.severity IS 'severity';

COMMENT ON COLUMN ops.alert.owner_id IS 'owner_id';

COMMENT ON COLUMN ops.alert.state IS 'state';

COMMENT ON COLUMN ops.alert.latest_revision IS 'latest_revision';

ALTER TABLE ops.alert ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE ops.alert ENABLE ROW LEVEL SECURITY;

ALTER TABLE ops.alert FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON ops.alert USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

COMMENT ON COLUMN ops.alert_action.alert_id IS 'alert_id';

ALTER TABLE ops.alert_action ADD FOREIGN KEY (project_id,alert_id) REFERENCES ops.alert(project_id,id);

COMMENT ON COLUMN ops.alert_action.revision IS 'revision';

COMMENT ON COLUMN ops.alert_action.action IS 'action';

COMMENT ON COLUMN ops.alert_action.actor_id IS 'actor_id';

COMMENT ON COLUMN ops.alert_action.reason IS 'reason';

COMMENT ON COLUMN ops.alert_action.resolution_evidence IS 'resolution_evidence';

COMMENT ON COLUMN ops.alert_action.source_idempotency IS 'source_idempotency';

ALTER TABLE ops.alert_action ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE ops.alert_action ENABLE ROW LEVEL SECURITY;

ALTER TABLE ops.alert_action FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON ops.alert_action USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON ops.alert_action FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

COMMENT ON COLUMN ops.alert_rule.scope IS 'scope';

COMMENT ON COLUMN ops.alert_rule.alert_type IS 'alert_type';

COMMENT ON COLUMN ops.alert_rule.threshold IS 'threshold';

COMMENT ON COLUMN ops.alert_rule.routing IS 'routing';

COMMENT ON COLUMN ops.alert_rule.enabled IS 'enabled';

ALTER TABLE ops.alert_rule ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE ops.alert_rule ENABLE ROW LEVEL SECURITY;

ALTER TABLE ops.alert_rule FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON ops.alert_rule USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

COMMENT ON COLUMN registry.source_disclosure.source_namespace IS 'source_namespace';

COMMENT ON COLUMN registry.source_disclosure.independent_group_key IS 'independent_group_key';

COMMENT ON COLUMN registry.source_disclosure.purpose IS 'purpose';

COMMENT ON COLUMN registry.source_disclosure.audience IS 'audience';

COMMENT ON COLUMN registry.source_disclosure.occurred_at IS 'occurred_at';

COMMENT ON COLUMN registry.source_disclosure.reason IS 'reason';

COMMENT ON COLUMN registry.source_disclosure.evidence_refs IS 'evidence_refs';

COMMENT ON COLUMN registry.source_disclosure.recorded_by IS 'recorded_by';

COMMENT ON COLUMN registry.source_disclosure.source_event_key IS 'source_event_key';

ALTER TABLE registry.source_disclosure ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE registry.source_disclosure ENABLE ROW LEVEL SECURITY;

ALTER TABLE registry.source_disclosure FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON registry.source_disclosure USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON registry.source_disclosure FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

COMMENT ON COLUMN assessment.scorer_change_validation.previous_qualification_id IS 'previous_qualification_id';

ALTER TABLE assessment.scorer_change_validation ADD FOREIGN KEY (project_id,previous_qualification_id) REFERENCES assessment.qualification(project_id,id);

COMMENT ON COLUMN assessment.scorer_change_validation.previous_scorer_version_id IS 'previous_scorer_version_id';

ALTER TABLE assessment.scorer_change_validation ADD FOREIGN KEY (project_id,previous_scorer_version_id) REFERENCES registry.asset_version(project_id,id);

COMMENT ON COLUMN assessment.scorer_change_validation.candidate_scorer_version_id IS 'candidate_scorer_version_id';

ALTER TABLE assessment.scorer_change_validation ADD FOREIGN KEY (project_id,candidate_scorer_version_id) REFERENCES registry.asset_version(project_id,id);

COMMENT ON COLUMN assessment.scorer_change_validation.scope_hash IS 'scope_hash';

COMMENT ON COLUMN assessment.scorer_change_validation.changed_paths IS 'changed_paths';

COMMENT ON COLUMN assessment.scorer_change_validation.validation_evidence_refs IS 'validation_evidence_refs';

COMMENT ON COLUMN assessment.scorer_change_validation.conclusion IS 'conclusion';

COMMENT ON COLUMN assessment.scorer_change_validation.reason IS 'reason';

COMMENT ON COLUMN assessment.scorer_change_validation.approved_by IS 'approved_by';

COMMENT ON COLUMN assessment.scorer_change_validation.content_hash IS 'content_hash';

ALTER TABLE assessment.scorer_change_validation ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assessment.scorer_change_validation ENABLE ROW LEVEL SECURITY;

ALTER TABLE assessment.scorer_change_validation FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assessment.scorer_change_validation USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON assessment.scorer_change_validation FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

COMMENT ON COLUMN integration.subscription_decision.subscription_id IS 'subscription_id';

ALTER TABLE integration.subscription_decision ADD FOREIGN KEY (project_id,subscription_id) REFERENCES integration.subscription(project_id,id);

COMMENT ON COLUMN integration.subscription_decision.config_hash IS 'config_hash';

COMMENT ON COLUMN integration.subscription_decision.decision IS 'decision';

COMMENT ON COLUMN integration.subscription_decision.validation_ref IS 'validation_ref';

COMMENT ON COLUMN integration.subscription_decision.actor_id IS 'actor_id';

COMMENT ON COLUMN integration.subscription_decision.reason IS 'reason';

ALTER TABLE integration.subscription_decision ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE integration.subscription_decision ENABLE ROW LEVEL SECURITY;

ALTER TABLE integration.subscription_decision FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON integration.subscription_decision USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON integration.subscription_decision FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

COMMENT ON COLUMN assistance.proposal_decision.proposal_id IS 'proposal_id';

ALTER TABLE assistance.proposal_decision ADD FOREIGN KEY (project_id,proposal_id) REFERENCES assistance.proposal(project_id,id);

COMMENT ON COLUMN assistance.proposal_decision.decision IS 'decision';

COMMENT ON COLUMN assistance.proposal_decision.actor_id IS 'actor_id';

COMMENT ON COLUMN assistance.proposal_decision.reason IS 'reason';

COMMENT ON COLUMN assistance.proposal_decision.expected_version IS 'expected_version';

ALTER TABLE assistance.proposal_decision ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE assistance.proposal_decision ENABLE ROW LEVEL SECURITY;

ALTER TABLE assistance.proposal_decision FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON assistance.proposal_decision USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON assistance.proposal_decision FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

COMMENT ON COLUMN results.diagnosis_decision.diagnosis_id IS 'diagnosis_id';

ALTER TABLE results.diagnosis_decision ADD FOREIGN KEY (project_id,diagnosis_id) REFERENCES results.diagnosis(project_id,id);

COMMENT ON COLUMN results.diagnosis_decision.decision IS 'decision';

COMMENT ON COLUMN results.diagnosis_decision.category IS 'category';

COMMENT ON COLUMN results.diagnosis_decision.evidence_ids IS 'evidence_ids';

COMMENT ON COLUMN results.diagnosis_decision.reason IS 'reason';

COMMENT ON COLUMN results.diagnosis_decision.actor_id IS 'actor_id';

COMMENT ON COLUMN results.diagnosis_decision.expected_version IS 'expected_version';

ALTER TABLE results.diagnosis_decision ADD FOREIGN KEY (project_id) REFERENCES policy.project(id);

ALTER TABLE results.diagnosis_decision ENABLE ROW LEVEL SECURITY;

ALTER TABLE results.diagnosis_decision FORCE ROW LEVEL SECURITY;

CREATE POLICY project_isolation ON results.diagnosis_decision USING (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid) WITH CHECK (project_id = NULLIF(current_setting('app.project_id',true),'')::uuid);

CREATE TRIGGER immutable_record BEFORE UPDATE OR DELETE ON results.diagnosis_decision FOR EACH ROW EXECUTE FUNCTION ops.reject_immutable_change();

CREATE FUNCTION review.guard_correction_round() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prior review.batch;
BEGIN
 IF NEW.previous_batch_id IS NULL THEN
  NEW.round_root_id:=NEW.id; NEW.round_no:=1;
 ELSE
  SELECT * INTO STRICT prior FROM review.batch WHERE project_id=NEW.project_id AND id=NEW.previous_batch_id FOR UPDATE;
  IF prior.task_id<>NEW.task_id OR prior.purpose<>NEW.purpose OR prior.state NOT IN ('LOCKED','CANCELLED') THEN RAISE EXCEPTION 'REVIEW_CORRECTION_SCOPE_OR_STATE'; END IF;
  NEW.round_root_id:=prior.round_root_id; NEW.round_no:=prior.round_no+1;
  IF EXISTS(SELECT 1 FROM review.batch WHERE project_id=NEW.project_id AND previous_batch_id=prior.id) THEN RAISE EXCEPTION 'REVIEW_CORRECTION_BRANCH'; END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_correction_round BEFORE INSERT ON review.batch FOR EACH ROW EXECUTE FUNCTION review.guard_correction_round();
CREATE FUNCTION review.guard_round_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.round_root_id<>OLD.round_root_id OR NEW.round_no<>OLD.round_no OR NEW.previous_batch_id IS DISTINCT FROM OLD.previous_batch_id THEN RAISE EXCEPTION 'REVIEW_ROUND_IMMUTABLE'; END IF;
 IF OLD.state='LOCKED' AND NEW IS DISTINCT FROM OLD THEN RAISE EXCEPTION 'LOCKED_REVIEW_IMMUTABLE'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_round_identity BEFORE UPDATE ON review.batch FOR EACH ROW EXECUTE FUNCTION review.guard_round_identity();
CREATE FUNCTION review.guard_reassignment() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prior review.assignment;
BEGIN
 IF NEW.reassigned_from_id IS NOT NULL THEN
  SELECT * INTO STRICT prior FROM review.assignment WHERE project_id=NEW.project_id AND id=NEW.reassigned_from_id FOR UPDATE;
  IF prior.batch_id<>NEW.batch_id OR prior.unit_id<>NEW.unit_id OR prior.state NOT IN ('PENDING','IN_REVIEW') OR prior.person_key=NEW.person_key THEN RAISE EXCEPTION 'REVIEW_REASSIGNMENT_INVALID'; END IF;
  IF NEW.submitted_opinion_ids<>'[]'::jsonb THEN RAISE EXCEPTION 'REVIEW_DRAFT_TRANSFER_FORBIDDEN'; END IF;
  UPDATE review.assignment SET state='REASSIGNED',row_version=row_version+1 WHERE project_id=prior.project_id AND id=prior.id;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER guard_reassignment BEFORE INSERT ON review.assignment FOR EACH ROW EXECUTE FUNCTION review.guard_reassignment();

-- END FULL PRD DATA CLOSURE 20261202

ALTER TABLE dispatch.usage_valuation ADD FOREIGN KEY (project_id,pricing_job_id) REFERENCES dispatch.usage_pricing_job(project_id,id);

COMMENT ON COLUMN registry.asset.source_example_ref IS '精确示例来源，USER_FROM_EXAMPLE必填；普通创建PROJECT，SYSTEM_EXAMPLE仅受控初始化；来源创建后不可改';

COMMENT ON COLUMN registry.object_version.source_example_ref IS '精确示例来源，USER_FROM_EXAMPLE必填；普通创建PROJECT，SYSTEM_EXAMPLE仅受控初始化；来源创建后不可改';

COMMENT ON COLUMN workflow.task.source_example_ref IS '精确示例来源，USER_FROM_EXAMPLE必填；普通创建PROJECT，SYSTEM_EXAMPLE仅受控初始化；来源创建后不可改';

-- 普通HTTP不接收record_origin；SYSTEM_EXAMPLE只由受控初始化写入。
-- 独立数据库角色与初始化入口由WP-02/03部署验证；不可把客户端输入映为此字段。
CREATE FUNCTION ops.guard_record_origin() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.record_origin IS DISTINCT FROM OLD.record_origin OR NEW.source_example_ref IS DISTINCT FROM OLD.source_example_ref THEN
    RAISE EXCEPTION 'RECORD_ORIGIN_IMMUTABLE';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER immutable_origin BEFORE UPDATE ON registry.asset FOR EACH ROW EXECUTE FUNCTION ops.guard_record_origin();
CREATE TRIGGER immutable_origin BEFORE UPDATE ON workflow.task FOR EACH ROW EXECUTE FUNCTION ops.guard_record_origin();

COMMENT ON COLUMN dispatch.budget_ledger.request_ref IS 'ADJUST_LIMIT的权威成本申请精确BudgetApprovalRef(kind/id/version/hash)';

COMMENT ON COLUMN dispatch.budget_ledger.approval_ref IS 'ADJUST_LIMIT的权威批准精确BudgetApprovalRef(kind/id/version/hash)；scope/金额/周期匹配由COST服务校验';

COMMENT ON COLUMN dispatch.budget_ledger.applicant_id IS '权威申请主体的真实person_key；不采用客户端自报申请人';

COMMENT ON COLUMN dispatch.budget_ledger.approved_by IS '权威批准人的真实person_key；必须不同于申请人';

COMMENT ON COLUMN dispatch.budget_ledger.limit_before IS '调整前精确额度；新账户记0';

COMMENT ON COLUMN dispatch.budget_ledger.limit_after IS '批准后的精确额度；与账户CAS及本记录同事务提交';

COMMIT;
