#!/usr/bin/env bash
set -euo pipefail

runtime_dir=$(mktemp -d)
heartbeat_pid=
server_pid=
cleanup() {
    if [[ -n "$heartbeat_pid" ]]; then
        kill "$heartbeat_pid" 2>/dev/null || true
        wait "$heartbeat_pid" 2>/dev/null || true
    fi
    if [[ -n "$server_pid" ]]; then
        kill "$server_pid" 2>/dev/null || true
        wait "$server_pid" 2>/dev/null || true
    fi
    rm -f -- "$runtime_dir"/catalog.sqlite{,-journal,-shm,-wal}
    rmdir -- "$runtime_dir"
}
trap cleanup EXIT
trap 'exit 143' TERM INT

export APP_ENV=testing APP_DEBUG=false APP_LOCALE=id
export APP_CONFIG_CACHE="$runtime_dir/config.php"
export APP_URL=http://127.0.0.1:8765
export DB_CONNECTION=sqlite DB_URL= DB_DATABASE="$runtime_dir/catalog.sqlite"
export CACHE_STORE=array SESSION_DRIVER=array LOG_CHANNEL=stack LOG_STACK=daily,errorlog
export TZ=Asia/Jakarta APP_TIMEZONE=Asia/Jakarta

mkdir -p test-results storage/logs
server_log="$PWD/test-results/laravel.log"
persistent_log="$PWD/storage/logs/playwright-$(date +%F).log"
: > "$server_log"
exec 3>&2
if [[ -n "${CI:-}" ]]; then
    exec 2> >(tee -a "$persistent_log" "$server_log" >/dev/null)
else
    exec 2> >(tee -a "$persistent_log" "$server_log" >&2)
fi
printf '\n[%s] Starting Playwright Laravel server\n' "$(date -Is)" >&2

touch "$DB_DATABASE"
# The test server uses AES-256-CBC and its database is created from scratch.
APP_KEY=$(php -r 'echo "base64:".base64_encode(random_bytes(32));')
export APP_KEY APP_PREVIOUS_KEYS=

if ! php -d error_log=/dev/stderr artisan migrate --seed --force --no-interaction >&2; then
    printf 'Playwright could not migrate and seed its test database.\n' >&3
    exit 1
fi
(
    cd public
    exec php -d error_log=/dev/stderr -S 127.0.0.1:8765 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php
) &
server_pid=$!

(
    while true; do
        sleep 1 &
        tick_pid=$!
        http_status=$(curl --silent --noproxy '*' --max-time 0.8 --output /dev/null \
            --write-out '%{http_code}' "$APP_URL/up") || http_status=000
        timestamp=$(date '+%F %T')
        printf '[%s] testing.INFO: playwright.heartbeat http_status=%s\n' "$timestamp" "$http_status" \
            >> "storage/logs/laravel-${timestamp%% *}.log"
        wait "$tick_pid"
    done
) &
heartbeat_pid=$!

if ! wait "$server_pid"; then
    printf 'Playwright Laravel server stopped unexpectedly.\n' >&3
    exit 1
fi
