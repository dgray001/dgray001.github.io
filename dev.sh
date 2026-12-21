#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
pids=()

cleanup() {
  if (( ${#pids[@]} )); then
    kill "${pids[@]}" 2>/dev/null || true
    wait "${pids[@]}" 2>/dev/null || true
  fi
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

repo=$PWD
db_dir="$repo/.devdb"
db_sock="$db_dir/mysqld.sock"
mkdir -p "$db_dir"
if [[ ! -d $db_dir/data/mysql ]]; then
  mariadb-install-db --no-defaults --datadir="$db_dir/data" --auth-root-authentication-method=normal >/dev/null
fi
mariadbd --no-defaults --datadir="$db_dir/data" --socket="$db_sock" --skip-networking --log-error="$db_dir/mariadb.log" &
pids+=("$!")
until mariadb-admin --no-defaults --socket="$db_sock" -uroot ping --silent 2>/dev/null; do
  kill -0 "${pids[0]}"
  sleep 1
done
mariadb --no-defaults --socket="$db_sock" -uroot < tools/dev_schema.sql
php -r 'require $argv[1]; $u = addslashes($dbUsername); $p = addslashes($dbPassword);
  echo "CREATE USER IF NOT EXISTS \"$u\"@\"localhost\" IDENTIFIED BY \"$p\";";
  echo "GRANT ALL ON stjose14_cuf.* TO \"$u\"@\"localhost\";";' \
  sites/cuf/config_cuf/db_login.php | mariadb --no-defaults --socket="$db_sock" -uroot
php -d mysqli.default_socket="$db_sock" tools/dev_seed_sjf.php
mailhog -smtp-bind-addr 127.0.0.1:1025 -ui-bind-addr 127.0.0.1:8025 -api-bind-addr 127.0.0.1:8025 >"$db_dir/mailhog.log" 2>&1 &
pids+=("$!")

for site in cuf sjf; do
  php_port=3400
  if [[ $site == sjf ]]; then php_port=3001; fi
  (cd "sites/$site/docs" && exec php -d mysqli.default_socket="$db_sock" \
    -d auto_prepend_file="$repo/tools/dev_recaptcha.php" -S "localhost:$php_port") &
  pids+=("$!")
  (cd "sites/$site" && exec ../../node_modules/.bin/webpack serve --config webpack.dev.js --host localhost \
    --allowed-hosts .trycloudflare.com) &
  pids+=("$!")
done

wait -n "${pids[@]}"
