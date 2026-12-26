#!/bin/bash
set -euo pipefail

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    --set=repl_user="$REPLICATION_USER" \
    --set=repl_pass="$REPLICATION_PASSWORD" <<-'EOSQL'
    CREATE ROLE :"repl_user" WITH REPLICATION LOGIN PASSWORD :'repl_pass';
    SELECT pg_create_physical_replication_slot('replica_1_slot');
EOSQL

echo "host replication ${REPLICATION_USER} all scram-sha-256" >> "$PGDATA/pg_hba.conf"