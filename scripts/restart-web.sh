#!/usr/bin/env bash
# Rebuild and restart the production server on :3000 (local QA helper).
set -euo pipefail
cd "$(dirname "$0")/.."
pkill -f "next-server" 2>/dev/null || true; sleep 0.5
npm run build >/tmp/cm-web-build.log 2>&1 || { tail -40 /tmp/cm-web-build.log; exit 1; }
nohup npx next start -p 3000 >/tmp/cm-web.log 2>&1 &
for _ in $(seq 1 30); do curl -fs -o /dev/null http://localhost:3000/ && exit 0; sleep 0.5; done
echo "server did not start"; exit 1
