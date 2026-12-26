#!/bin/bash
set -euo pipefail

if [ ! -s "$PGDATA/PG_VERSION" ]; then
    echo "[replica] Data directory kosong, menunggu primary siap..."
    until pg_isready -h primary -p 5432 -U "$REPLICATION_USER" >/dev/null 2>&1; do
    sleep 2
    done

    echo "[replica] Menjalankan pg_basebackup dari primary..."
    mkdir -p "$PGDATA"
    find "$PGDATA" -mindepth 1 -delete

    export PGPASSWORD="$REPLICATION_PASSWORD"
    pg_basebackup \
    -h primary \
    -p 5432 \
    -U "$REPLICATION_USER" \
    -D "$PGDATA" \
    -Fp \
    -Xs \
    -P \
    -R \
    -S replica_1_slot
    unset PGPASSWORD

    chown -R postgres:postgres "$PGDATA"
    chmod 0700 "$PGDATA"
    echo "[replica] pg_basebackup selesai!"
fi

exec docker-entrypoint.sh postgres -c hot_standby=on