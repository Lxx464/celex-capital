#!/usr/bin/env bash
# Run against a built Celex/Nginx container (or an approved deployed URL).
set -euo pipefail
base="${1:-http://localhost:8080}"
repo_root="$(cd "$(dirname "$0")/.." && pwd)"
smoke_tmp="$(mktemp -d)"
trap 'rm -rf "$smoke_tmp"' EXIT

# check_help <path with trailing slash> <expected heading> <download>...
check_help() {
  local help_path="$1" heading="$2"
  shift 2
  curl -fsS "${base}${help_path}" > "$smoke_tmp/help.html"
  grep -q "$heading" "$smoke_tmp/help.html"
  grep -q "rel=\"canonical\" href=\"https://celexstrategy.com${help_path}\"" "$smoke_tmp/help.html"
  for alias_path in "${help_path%/}" "${help_path}index.html"; do
    test "$(curl -sS -o /dev/null -w '%{http_code}' "${base}${alias_path}")" = '308'
    curl -sSI "${base}${alias_path}" | tr -d '\r' | grep -qi "^location: ${help_path}\$"
    curl -fsSL --max-redirs 2 "${base}${alias_path}" > "$smoke_tmp/redirect.html"
    cmp "$smoke_tmp/help.html" "$smoke_tmp/redirect.html"
  done
  for filename in "$@"; do
    curl -fsS "${base}${help_path}${filename}" > "$smoke_tmp/$filename"
    cmp "$repo_root/public${help_path}$filename" "$smoke_tmp/$filename"
  done
}

check_help '/en/help/import-portfolio-csv/' 'Import a portfolio from Excel: into Celex with a CSV template' celex-portfolio-template.csv celex-sample-portfolio.csv
check_help '/hilfe/portfolio-csv-import/' 'Depot aus Excel importieren: mit CSV-Vorlage zu Celex' celex-bestandsvorlage.csv celex-testbestand.csv
printf 'CSV help (en, de): HTML, canonical URL, relative redirects and downloads passed.\n'
