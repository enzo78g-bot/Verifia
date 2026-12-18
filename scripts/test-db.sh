#!/usr/bin/env bash
# Lance les migrations et les tests RLS sur un PostgreSQL local jetable.
# Usage : bash scripts/test-db.sh   (nécessite PostgreSQL 15+ installé)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
DATA="$(mktemp -d)"
PORT="${PGPORT:-54329}"
cleanup() { "${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$DATA" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DATA"; }
RUNAS=()
trap cleanup EXIT

if [ "$(id -u)" = "0" ]; then chown -R postgres "$DATA"; RUNAS=(runuser -u postgres --); fi
"${RUNAS[@]}" "$PGBIN/initdb" -D "$DATA" -U postgres -A trust >/dev/null
"${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k /tmp -c listen_addresses=''" -w start >/dev/null

PSQL=(psql -h /tmp -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q -t)
"${PSQL[@]}" -c "create database verifia_test"
"${PSQL[@]}" -d verifia_test -f "$ROOT/supabase/tests/local-shim.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do "${PSQL[@]}" -d verifia_test -f "$f"; done
"${PSQL[@]}" -d verifia_test -f "$ROOT/supabase/seed.sql"
"${PSQL[@]}" -d verifia_test -f "$ROOT/supabase/seed.sql"   # rejouable
"${PSQL[@]}" -d verifia_test -f "$ROOT/supabase/tests/rls.test.sql"
