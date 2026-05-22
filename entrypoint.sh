#!/bin/bash
set -e

PGDATA=/var/lib/postgresql/data
PG_BIN=/usr/lib/postgresql/15/bin

if [ ! -f "$PGDATA/PG_VERSION" ]; then
    echo "Initializing PostgreSQL database..."
    mkdir -p "$PGDATA"
    chown postgres:postgres "$PGDATA"

    su - postgres -c "$PG_BIN/initdb -D $PGDATA --encoding=utf8 --locale=C.UTF-8"

    sed -i "s/#listen_addresses = 'localhost'/listen_addresses = '*'/" "$PGDATA/postgresql.conf"
    sed -i "s|#unix_socket_directories = '/var/run/postgresql'|unix_socket_directories = '/var/run/postgresql'|" "$PGDATA/postgresql.conf"

    cat > "$PGDATA/pg_hba.conf" << EOF
local   all   all   trust
host    all   all   0.0.0.0/0   trust
host    all   all   ::1/128     trust
EOF

    mkdir -p /var/run/postgresql
    chown postgres:postgres /var/run/postgresql

    echo "Starting PostgreSQL temporarily to create database..."
    su - postgres -c "$PG_BIN/pg_ctl -D $PGDATA -w start"
    su - postgres -c "createdb -E utf8 formdb" 2>/dev/null || true
    su - postgres -c "$PG_BIN/pg_ctl -D $PGDATA -m fast stop"

    echo "PostgreSQL initialization complete."
fi

mkdir -p /var/run/postgresql
chown postgres:postgres /var/run/postgresql

exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf
