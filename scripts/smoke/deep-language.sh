#!/bin/sh
# Runs the deep tool test (run.mjs) on the pages of one language. It finds buttons by their English
# names, so only errors of the page itself count here, not "no output".
# Usage: sh scripts/smoke/deep-language.sh DIST CODE [run.mjs options]
set -e
DIST=$1; CODE=$2; shift 2
node scripts/serve.mjs --port 46297 --dir "$DIST" > /dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER' EXIT
sleep 1
node scripts/smoke/run.mjs --base "http://127.0.0.1:46297/$CODE" --index "$DIST/search-index.json" --report "/tmp/otd-$CODE.json" "$@" > /tmp/otd-$CODE.log 2>&1 || true
node -e '
const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))
const rows = Array.isArray(r) ? r : (r.results ?? r.tools ?? Object.values(r))
const bad = rows.map((t) => [t.slug, (t.problems ?? t.errors ?? []).filter((p) => /pageerror|console|csp|hydrat|http \d/i.test(p))]).filter(([, p]) => p.length)
console.log(rows.length + " tools, " + bad.length + " with page errors")
for (const [s, p] of bad.slice(0, 40)) console.log(s + ": " + p[0].slice(0, 220))' "/tmp/otd-$CODE.json"
