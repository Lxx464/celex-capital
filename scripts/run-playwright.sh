#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

NETWORK="sunshineelaskreativwelt_sunshineelas-network"
IMAGE="mcr.microsoft.com/playwright:v1.49.0-jammy"
BASE_URL="${BASE_URL:-http://celex-release}"

# Allow overriding the target URL: ./scripts/run-playwright.sh http://release.celexstrategy.com
if [ $# -ge 1 ]; then
  BASE_URL="$1"
fi

echo "Running Playwright tests against: $BASE_URL"
echo "Network: $NETWORK"

docker run --rm \
  --network "$NETWORK" \
  -e BASE_URL="$BASE_URL" \
  -v "$(pwd)/tests:/app/tests" \
  -v "$(pwd)/src:/app/src" \
  -v "$(pwd)/playwright.config.js:/app/playwright.config.js" \
  -v "$(pwd)/package.json:/app/package.json" \
  -w /app \
  "$IMAGE" \
  bash -c "npm install --silent && npx playwright test"
