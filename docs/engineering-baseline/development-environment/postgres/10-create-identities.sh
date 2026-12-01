#!/usr/bin/env bash
set -euo pipefail
# Called only for an empty PostgreSQL data directory. Do not enable shell tracing.
export DEV_MIGRATE_PASSWORD="$(cat /run/secrets/pg_migrate_password)"
export DEV_API_PASSWORD="$(cat /run/secrets/pg_api_password)"
export DEV_CONTROL_PASSWORD="$(cat /run/secrets/pg_control_password)"
export DEV_GATEWAY_PASSWORD="$(cat /run/secrets/pg_gateway_password)"
export DEV_REFERENCE_PASSWORD="$(cat /run/secrets/pg_reference_password)"
psql -X --username "$POSTGRES_USER" --dbname postgres --set ON_ERROR_STOP=1 <<'SQL'
\getenv migrate_password DEV_MIGRATE_PASSWORD
\getenv api_password DEV_API_PASSWORD
\getenv control_password DEV_CONTROL_PASSWORD
\getenv gateway_password DEV_GATEWAY_PASSWORD
\getenv reference_password DEV_REFERENCE_PASSWORD
CREATE ROLE eval_migrate LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD :'migrate_password';
CREATE ROLE eval_api LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD :'api_password';
CREATE ROLE eval_control_login LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD :'control_password';
CREATE ROLE eval_gateway_login LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD :'gateway_password';
CREATE ROLE eval_reference_login LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD :'reference_password';
CREATE DATABASE eval_dev OWNER eval_migrate;
REVOKE ALL ON DATABASE eval_dev FROM PUBLIC;
GRANT CONNECT ON DATABASE eval_dev TO eval_api, eval_control_login, eval_gateway_login, eval_reference_login;
SQL
unset DEV_MIGRATE_PASSWORD DEV_API_PASSWORD DEV_CONTROL_PASSWORD DEV_GATEWAY_PASSWORD DEV_REFERENCE_PASSWORD
