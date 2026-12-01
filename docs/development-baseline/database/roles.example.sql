-- 权限评审模板；由DBA以迁移/管理身份执行并适配企业登录身份。无密码、无业务Worker登录。
CREATE ROLE eval_control NOLOGIN NOSUPERUSER NOBYPASSRLS;
CREATE ROLE eval_reference NOLOGIN NOSUPERUSER NOBYPASSRLS;
REVOKE ALL ON SCHEMA reference FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA reference FROM PUBLIC;
GRANT USAGE ON SCHEMA access TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA access TO eval_control;
GRANT USAGE ON SCHEMA assessment TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA assessment TO eval_control;
GRANT USAGE ON SCHEMA assistance TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA assistance TO eval_control;
GRANT USAGE ON SCHEMA dispatch TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA dispatch TO eval_control;
GRANT USAGE ON SCHEMA evidence TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA evidence TO eval_control;
GRANT USAGE ON SCHEMA ingestion TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA ingestion TO eval_control;
GRANT USAGE ON SCHEMA integration TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA integration TO eval_control;
GRANT USAGE ON SCHEMA ops TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA ops TO eval_control;
GRANT USAGE ON SCHEMA planning TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA planning TO eval_control;
GRANT USAGE ON SCHEMA policy TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA policy TO eval_control;
GRANT USAGE ON SCHEMA registry TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA registry TO eval_control;
GRANT USAGE ON SCHEMA results TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA results TO eval_control;
GRANT USAGE ON SCHEMA review TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA review TO eval_control;
GRANT USAGE ON SCHEMA workflow TO eval_control;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA workflow TO eval_control;
GRANT USAGE ON SCHEMA reference,registry,policy,ingestion TO eval_reference;
GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA reference TO eval_reference;
GRANT SELECT ON registry.asset_version,registry.sample,policy.permission_grant,policy.membership,ingestion.import_job TO eval_reference;
-- reference角色不能列出其他用途/项目；RLS与请求用途验证仍必须执行。
-- eval_control不授予reference表访问；不要授予schema所有权或BYPASSRLS。
-- 创建业务LOGIN身份并加入上述角色由企业凭据系统完成；迁移身份独立。
-- project目录没有RLS：应用仅经受控会话入口查询获准项目，不开放任意SQL。
-- 不设宽泛DEFAULT PRIVILEGES；新增表随迁移逐项审查权限。
