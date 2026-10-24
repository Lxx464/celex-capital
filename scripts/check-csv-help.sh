#!/usr/bin/env bash
# Run against a built Celex/Nginx container (or an approved deployed URL).
set -euo pipefail
base="${1:-http://localhost:8080}"
repo_root="$(cd "$(dirname "$0")/.." && pwd)"
smoke_tmp="$(mktemp -d)"
trap 'rm -rf "$smoke_tmp"' EXIT
help_path='/hilfe/portfolio-csv-import/'
curl -fsS "${base}${help_path}" > "$smoke_tmp/help.html"
grep -q 'Depot aus Excel importieren: mit CSV-Vorlage zu Celex' "$smoke_tmp/help.html"
grep -q 'rel="canonical" href="https://celexstrategy.com/hilfe/portfolio-csv-import/"' "$smoke_tmp/help.html"
for alias_path in '/hilfe/portfolio-csv-import' '/hilfe/portfolio-csv-import/index.html'; do
  test "$(curl -sS -o /dev/null -w '%{http_code}' "${base}${alias_path}")" = '308'
  curl -sSI "${base}${alias_path}" | tr -d '\r' | grep -qi '^location: /hilfe/portfolio-csv-import/$'
  curl -fsSL --max-redirs 2 "${base}${alias_path}" > "$smoke_tmp/redirect.html"
  cmp "$smoke_tmp/help.html" "$smoke_tmp/redirect.html"
done
for filename in celex-bestandsvorlage.csv celex-testbestand.csv; do
  curl -fsS "${base}${help_path}${filename}" > "$smoke_tmp/$filename"
  cmp "$repo_root/public${help_path}$filename" "$smoke_tmp/$filename"
done
printf 'CSV help: HTML, canonical URL, relative redirects and both downloads passed.\n'
