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

for site in cuf sjf; do
  php_port=3000
  if [[ $site == sjf ]]; then php_port=3001; fi
  (cd "sites/$site/docs" && exec php -S "localhost:$php_port") &
  pids+=("$!")
  (cd "sites/$site" && exec ../../node_modules/.bin/webpack serve --config webpack.dev.js --host localhost) &
  pids+=("$!")
done

wait -n "${pids[@]}"
