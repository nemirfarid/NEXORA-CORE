#!/usr/bin/env bash
set -euo pipefail

: "${PGHOST:?PGHOST is required}"
: "${PGPORT:?PGPORT is required}"
: "${PGUSER:?PGUSER is required}"
: "${PGPASSWORD:?PGPASSWORD is required}"

run_id="${GITHUB_RUN_ID:-local}"
attempt="${GITHUB_RUN_ATTEMPT:-1}"
restore_source_db="nexora_restore_source_${run_id}_${attempt}"
restore_target_db="nexora_restore_target_${run_id}_${attempt}"
container_dump="/tmp/nexora-core-restore-${run_id}-${attempt}.dump"
postgres_container="$(docker ps --filter ancestor=postgres:16 --format '{{.ID}}' | head -n 1)"

if [[ -z "$postgres_container" ]]; then
  echo "Could not locate the PostgreSQL 16 service container." >&2
  exit 1
fi

cleanup() {
  docker exec "$postgres_container" rm -f "$container_dump" >/dev/null 2>&1 || true
  dropdb --if-exists "$restore_target_db" >/dev/null 2>&1 || true
  dropdb --if-exists "$restore_source_db" >/dev/null 2>&1 || true
}
trap cleanup EXIT

createdb "$restore_source_db"
export DATABASE_URL="postgresql+psycopg://${PGUSER}:${PGPASSWORD}@${PGHOST}:${PGPORT}/${restore_source_db}"
python -m alembic -c alembic.ini upgrade head

psql -v ON_ERROR_STOP=1 -d "$restore_source_db" <<'SQL'
INSERT INTO applications (id, slug, name, is_enabled)
VALUES ('00000000-0000-4000-8000-000000000001', 'restore-rehearsal', 'Restore rehearsal', true);
INSERT INTO application_modules (id, application_id, module_key, display_name, is_enabled, config_json)
VALUES ('00000000-0000-4000-8000-000000000002',
        '00000000-0000-4000-8000-000000000001',
        'backup-probe', 'Backup probe', true, '{"probe": "preserved"}');
INSERT INTO audit_events (
  id, application_id, actor_issuer, actor_subject, action,
  resource_type, resource_id, outcome, metadata_json
)
VALUES (
  '00000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000001',
  'https://restore-rehearsal.invalid', 'ci-restore-probe',
  'restore.probe', 'application_module',
  '00000000-0000-4000-8000-000000000002', 'success', '{"probe": true}'
);
SQL

# Use pg_dump/pg_restore from the same PostgreSQL 16 image as the server.
docker exec "$postgres_container" pg_dump -U "$PGUSER" --format=custom --no-owner --no-privileges --file="$container_dump" "$restore_source_db"
createdb "$restore_target_db"
docker exec "$postgres_container" pg_restore -U "$PGUSER" --exit-on-error --no-owner --no-privileges --dbname="$restore_target_db" "$container_dump"

assert_query() {
  local query="$1"
  local expected="$2"
  local actual
  actual="$(psql -X -A -t -v ON_ERROR_STOP=1 -d "$restore_target_db" -c "$query" | tr -d '[:space:]')"
  if [[ "$actual" != "$expected" ]]; then
    echo "Restore verification failed: expected [$expected], got [$actual] for query: $query" >&2
    exit 1
  fi
}

assert_query "SELECT version_num FROM alembic_version" "0004_audit_events"
assert_query "SELECT count(*) FROM applications WHERE slug='restore-rehearsal'" "1"
assert_query "SELECT count(*) FROM application_modules WHERE module_key='backup-probe' AND config_json->>'probe'='preserved'" "1"
assert_query "SELECT count(*) FROM audit_events WHERE action='restore.probe' AND metadata_json->>'probe'='true'" "1"
assert_query "SELECT count(*) FROM pg_class WHERE relname IN ('application_modules','audit_events') AND relrowsecurity AND relforcerowsecurity" "2"
assert_query "SELECT count(*) FROM pg_policies WHERE schemaname='public' AND ((tablename='application_modules' AND policyname='application_modules_app_scope') OR (tablename='audit_events' AND policyname='audit_events_app_scope')) AND cmd='ALL' AND qual LIKE '%app.current_application_id%' AND with_check LIKE '%app.current_application_id%'" "2"
assert_query "SELECT count(*) FROM pg_trigger WHERE tgrelid='audit_events'::regclass AND NOT tgisinternal AND tgname IN ('audit_events_no_update','audit_events_no_delete')" "2"

# Verify that the restored runtime connection remains a non-privileged role and
# cannot mutate identity, membership, role, permission, or application metadata.
assert_query "SELECT count(*) FROM pg_roles WHERE rolname='nexora_app' AND NOT rolsuper AND NOT rolbypassrls AND NOT rolcreaterole AND NOT rolcreatedb" "1"
psql -v ON_ERROR_STOP=1 -d "$restore_target_db" <<'SQL'
GRANT USAGE ON SCHEMA public TO nexora_app;
GRANT SELECT ON applications, identities, memberships, roles, permissions, membership_roles, role_permissions TO nexora_app;
SQL

assert_query "SELECT count(*) FROM (VALUES ('applications'), ('identities'), ('memberships'), ('roles'), ('permissions'), ('membership_roles'), ('role_permissions')) AS control_table(table_name) WHERE has_table_privilege('nexora_app', format('public.%I', table_name), 'SELECT') AND NOT has_table_privilege('nexora_app', format('public.%I', table_name), 'INSERT') AND NOT has_table_privilege('nexora_app', format('public.%I', table_name), 'UPDATE') AND NOT has_table_privilege('nexora_app', format('public.%I', table_name), 'DELETE') AND NOT has_table_privilege('nexora_app', format('public.%I', table_name), 'TRUNCATE')" "7"
assert_query "SELECT count(*) FROM pg_tables WHERE schemaname='public' AND tablename IN ('applications','identities','memberships','roles','permissions','membership_roles','role_permissions') AND tableowner='nexora_app'" "0"

# Verify append-only behavior survived restoration, not just trigger metadata.
# PGUSER is the migration/test owner here; the database trigger must still reject
# mutation even for this privileged role.
if psql -X -v ON_ERROR_STOP=1 -d "$restore_target_db" \
  -c "UPDATE audit_events SET action='restore.tampered' WHERE action='restore.probe'" \
  >/dev/null 2>&1; then
  echo "Restore verification failed: UPDATE unexpectedly modified an audit event." >&2
  exit 1
fi
if psql -X -v ON_ERROR_STOP=1 -d "$restore_target_db" \
  -c "DELETE FROM audit_events WHERE action='restore.probe'" \
  >/dev/null 2>&1; then
  echo "Restore verification failed: DELETE unexpectedly removed an audit event." >&2
  exit 1
fi
assert_query "SELECT count(*) FROM audit_events WHERE action='restore.probe'" "1"

# Verify the restored policies enforce isolation under the restricted runtime role,
# not merely that their catalog definitions survived the dump/restore.
psql -v ON_ERROR_STOP=1 -d "$restore_target_db" <<'SQL'
GRANT SELECT ON application_modules, audit_events TO nexora_app;
GRANT INSERT ON application_modules, audit_events TO nexora_app;
BEGIN;
SET LOCAL ROLE nexora_app;
DO $restore_check$
BEGIN
  IF (SELECT count(*) FROM application_modules) <> 0 THEN
    RAISE EXCEPTION 'runtime role can read modules without application scope';
  END IF;
  IF (SELECT count(*) FROM audit_events) <> 0 THEN
    RAISE EXCEPTION 'runtime role can read audit events without application scope';
  END IF;
  PERFORM set_config('app.current_application_id', '00000000-0000-4000-8000-000000000001', true);
  IF (SELECT count(*) FROM application_modules) <> 1 THEN
    RAISE EXCEPTION 'runtime role cannot read the restored module in its application scope';
  END IF;
  IF (SELECT count(*) FROM audit_events) <> 1 THEN
    RAISE EXCEPTION 'runtime role cannot read the restored audit event in its application scope';
  END IF;

  INSERT INTO application_modules (
    id, application_id, module_key, display_name, is_enabled, config_json
  ) VALUES (
    '00000000-0000-4000-8000-000000000004',
    '00000000-0000-4000-8000-000000000001',
    'restore-scope-write-probe', 'Restore scope write probe', true, '{}'
  );
  IF (SELECT count(*) FROM application_modules WHERE module_key='restore-scope-write-probe') <> 1 THEN
    RAISE EXCEPTION 'runtime role cannot insert a module in its application scope';
  END IF;

  INSERT INTO audit_events (
    id, application_id, actor_issuer, actor_subject, action,
    resource_type, resource_id, outcome, metadata_json
  ) VALUES (
    '00000000-0000-4000-8000-000000000006',
    '00000000-0000-4000-8000-000000000001',
    'https://restore-rehearsal.invalid', 'ci-runtime-probe',
    'restore.runtime.probe', 'application_module',
    '00000000-0000-4000-8000-000000000004', 'success', '{"runtime": true}'
  );
  IF (SELECT count(*) FROM audit_events WHERE action='restore.runtime.probe') <> 1 THEN
    RAISE EXCEPTION 'runtime role cannot append an audit event in its application scope';
  END IF;

  BEGIN
    INSERT INTO application_modules (
      id, application_id, module_key, display_name, is_enabled, config_json
    ) VALUES (
      '00000000-0000-4000-8000-000000000005',
      '00000000-0000-4000-8000-000000000099',
      'restore-cross-app-write-probe', 'Cross-app write probe', true, '{}'
    );
    RAISE EXCEPTION 'runtime role unexpectedly inserted a module for another application';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL;
  END;

  BEGIN
    INSERT INTO audit_events (
      id, application_id, actor_issuer, actor_subject, action,
      resource_type, resource_id, outcome, metadata_json
    ) VALUES (
      '00000000-0000-4000-8000-000000000007',
      '00000000-0000-4000-8000-000000000099',
      'https://restore-rehearsal.invalid', 'ci-runtime-probe',
      'restore.cross-app.probe', 'application_module',
      'forbidden-resource', 'success', '{"runtime": true}'
    );
    RAISE EXCEPTION 'runtime role unexpectedly inserted an audit event for another application';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL;
  END;

  PERFORM set_config('app.current_application_id', '00000000-0000-4000-8000-000000000099', true);
  IF (SELECT count(*) FROM application_modules) <> 0 THEN
    RAISE EXCEPTION 'runtime role can read another application module';
  END IF;
  IF (SELECT count(*) FROM audit_events) <> 0 THEN
    RAISE EXCEPTION 'runtime role can read another application audit event';
  END IF;
END;
$restore_check$;
ROLLBACK;
SQL

echo "PostgreSQL migration + custom-format backup/restore rehearsal passed."
