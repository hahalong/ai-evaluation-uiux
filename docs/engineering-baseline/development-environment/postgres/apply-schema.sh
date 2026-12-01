#!/usr/bin/env bash
set -euo pipefail
# Fresh local design-database bootstrap, never an upgrade or an application entrypoint.
existing=$(psql -X -U postgres -d eval_dev -Atc "SELECT count(*) FROM information_schema.tables WHERE table_type='BASE TABLE' AND table_schema NOT IN ('pg_catalog','information_schema')")
if [ "$existing" != 0 ]; then
  printf '%s\n' 'Refusing fresh-schema bootstrap: eval_dev already contains tables. Use a reviewed migration.' >&2
  exit 2
fi
psql -X -U postgres -d eval_dev --set ON_ERROR_STOP=1 -c 'SET ROLE eval_migrate' -f /design/schema.sql
psql -X -U postgres -d eval_dev --set ON_ERROR_STOP=1 -f /design/roles.sql -f /bootstrap/runtime-grants.sql
printf '%s\n' 'Fresh design schema and runtime grants installed. Application and RLS integration acceptance remain separate.'
