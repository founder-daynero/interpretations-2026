#!/usr/bin/env bash
# Applies the Supabase migrations to a throwaway Postgres database and runs the RLS tests.
# Needs a Postgres server; set DATABASE_URL (default: postgres://postgres:postgres@localhost:5432/postgres).
set -euo pipefail
cd "$(dirname "$0")/../.."
URL="${DATABASE_URL:-postgres://postgres:postgres@localhost:5432/postgres}"
DB="interp_test_$$"
psql "$URL" -qc "create database $DB" >/dev/null
trap 'psql "$URL" -qc "drop database if exists $DB" >/dev/null' EXIT
TEST_URL="${URL%/*}/$DB"
run() { psql "$TEST_URL" -v ON_ERROR_STOP=1 -q -o /dev/null -f "$1"; }
run tests/db/supabase-shim.sql
for f in supabase/migrations/*.sql; do run "$f"; done
run tests/db/rls.test.sql
