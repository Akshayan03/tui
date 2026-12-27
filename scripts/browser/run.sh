#!/bin/bash
# Every browser check, on the built app: npm run build, then npm run check:browser (needs Chrome, and Xcode for the Safari part)
set -u
cd "$(dirname "$0")/../.."
export OUT="${OUT:-$(mktemp -d)}"
mkdir -p "$OUT"
npx tsx scripts/browser/sounds.ts "$OUT" || exit 1
PORT=8790 node_modules/.bin/tsx server/index.ts > "$OUT/server.log" 2>&1 &
server=$!
trap 'kill $server 2>/dev/null' EXIT
for _ in $(seq 40); do curl -s -o /dev/null http://127.0.0.1:8790 && break; sleep 0.25; done
failed=0
echo "== Homework and practice, Chrome"; node scripts/browser/flows.mjs || failed=1
echo "== Backups and the scoring study, Chrome"; node scripts/browser/keep.mjs || failed=1
echo "== Brothers and sisters, two tabs, the garden, Chrome"; node scripts/browser/family.mjs || failed=1
if [ "$(uname)" = Darwin ] && command -v xcrun > /dev/null; then
  echo "== Safari's engine"
  xcrun swiftc -module-cache-path "$OUT/swift" scripts/browser/safari.swift -o "$OUT/safari" 2> "$OUT/swift.log" && "$OUT/safari" http://127.0.0.1:8790 "$OUT" || { failed=1; grep error "$OUT/swift.log"; }
fi
echo "Pictures are in $OUT"
exit $failed
