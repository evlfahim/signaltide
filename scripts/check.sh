#!/bin/sh
# CI check: typecheck, tests, build. Exits non-zero on first failure.
set -e
npm run typecheck
npm test
npm run build
echo "check: OK"
