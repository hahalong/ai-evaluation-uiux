-- Execute as local DBA after the canonical schema and roles.example.sql.
GRANT eval_control TO eval_api, eval_control_login, eval_gateway_login;
GRANT eval_reference TO eval_reference_login;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
-- No Worker login, main-data access for the reference role, or reference access for control.
-- The reference role retains only the explicit supporting SELECT grants in roles.example.sql.
-- Application requests must SET LOCAL app.project_id in each transaction and validate purpose.
