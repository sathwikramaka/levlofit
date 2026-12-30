#!/usr/bin/env bash
# Local verification runner with compact output: one line per step, full log tail only on failure.
# Usage (repo root): bash tools/verify.sh [handbook] [functions] [deno] [db] [flutter] [website]   (no args = all but db)
# Read-only apart from build caches; never touches a remote project. Mirrors .github/workflows/ci.yml plus local DB tests.
set -u
cd "$(dirname "$0")/.." || exit 2
ROOT=$(pwd)
DENO=${DENO:-$(command -v deno || echo "$HOME/.deno/bin/deno.exe")}
FLUTTER=${FLUTTER:-$(command -v flutter || echo /c/flutter/bin/flutter)}
LOG=$(mktemp)
fail=0

step() {  # step <label> <summary-grep> <command...>
  local label=$1 pat=$2; shift 2
  local t0=$SECONDS
  if "$@" >"$LOG" 2>&1; then
    local s; s=$(grep -E "$pat" "$LOG" | tail -1 | tr -s ' ')
    printf 'PASS %-34s %3ss  %s\n' "$label" $((SECONDS - t0)) "${s:0:90}"
  else
    fail=$((fail + 1))
    printf 'FAIL %-34s %3ss\n' "$label" $((SECONDS - t0))
    tail -40 "$LOG" | sed 's/^/     /'
  fi
}

F=supabase/functions
handbook() {
  step "handbook: register tests" '^(Ran|OK)' python -I data/evidence/test_extract_claims.py
  step "food data: FDC builder tests" '^(Ran|OK)' python -I data/fdc/test_build_foods_fdc.py
  step "food data: home-recipe builder tests" '^(Ran|OK)' python -I data/fdc/test_build_home_recipes.py
  step "handbook: freshness --check" 'reviewed' python -I data/evidence/extract_claims.py --check
}
handbook4() {  # The 77-chapter Handbook book (data/handbook_book)
  step "handbook book: builds and checks" 'chapters' python -X utf8 data/handbook_book/build.py
  step "handbook book: register --check" 'reviewed' python -X utf8 data/evidence/extract_claims.py --check --builder data/handbook_book/build.py --claims data/handbook_book/claims_register.csv --sources data/handbook_book/sources_register.csv --passages supabase/functions/_shared/handbook-book-passages.json
}
functions() {
  step "functions: node tests" '^# pass' node --test $F/_shared/plan-engine.test.ts $F/_shared/llm.test.ts $F/_shared/body-check.test.ts $F/_shared/handbook.test.ts $F/_shared/research-assess.test.ts $F/_shared/rate.test.ts $F/_shared/checkins.test.ts $F/_shared/reviews.test.ts $F/_shared/websearch.test.ts $F/_shared/moments.test.ts $F/_shared/day-plan.test.ts $F/_shared/daily-limits.test.ts $F/_shared/run-plan.test.ts $F/_shared/site-answers.test.ts $F/_shared/fits.test.ts $F/_shared/real-life.test.ts $F/_shared/cards.test.ts $F/_shared/their-line.test.ts \
    $F/coach-chat/*.test.ts $F/delete-account/delete-account.test.ts $F/send-feedback/send-feedback.test.ts $F/generate-plan/generate-plan.test.ts $F/_eval/eval.test.ts $F/_eval/history.test.ts $F/_eval/bank-off.test.ts $F/_eval/allergy.test.ts $F/_eval/menu.test.ts $F/_eval/menu-route.test.ts $F/_eval/safety.test.ts tools/release_docs.test.mjs tools/next_version.test.mjs
  step "functions: offline eval" '^strict:' node $F/_eval/run.ts
  step "functions: strict tsc" '.' bash -c "website/node_modules/.bin/tsc --noEmit --strict --target es2022 --module esnext --moduleResolution bundler \
    --allowImportingTsExtensions --resolveJsonModule --lib es2022,dom --types node --typeRoots website/node_modules/@types \
    $F/_shared/*.ts $F/_eval/personas.ts $F/_eval/score.ts $F/_eval/cases.ts && echo clean"
}
deno_() {
  step "deno: check" 'Check' bash -c "cd $F && '$DENO' check --lock=_test/deno.lock --frozen coach-chat/index.ts generate-plan/index.ts delete-account/index.ts body-check/index.ts send-feedback/index.ts"
  step "deno: lint" 'Checked' bash -c "cd $F && '$DENO' lint coach-chat/index.ts generate-plan/index.ts delete-account/index.ts body-check/index.ts send-feedback/index.ts _shared/body-check.ts _shared/coach-context.ts _shared/health.ts _shared/llm.ts _shared/handbook.ts _shared/rate.ts _shared/plan-engine.ts _shared/swap.ts _shared/fits.ts _shared/meal.ts _shared/food-facts.ts _shared/red-flags.ts _shared/checkins.ts _shared/talk.ts _shared/reviews.ts _shared/checkin-io.ts _shared/websearch.ts _test/deno-smoke.ts"
  step "deno: smoke (127.0.0.1 only)" 'passed' bash -c "cd $F && '$DENO' run --lock=_test/deno.lock --frozen --allow-env --allow-read --allow-net=127.0.0.1 _test/deno-smoke.ts"
}
db() { step "db: supabase test db (LOCAL)" 'Result|Tests=' supabase test db; }
flutter_() {
  step "flutter: analyze" 'issues|No issues' bash -c "cd app && '$FLUTTER' analyze --no-pub"
  step "flutter: test" 'All tests passed|[0-9]+:[0-9]+ \+[0-9]+' bash -c "cd app && '$FLUTTER' test --no-pub"
}
website() {
  step "website: lint" '.' bash -c 'cd website && npm run -s lint && echo clean'
  # Build first: next build writes the route types (.next/types) that tsc needs on a clean checkout.
  step "website: build" 'Compiled|Route' bash -c 'cd website && NEXT_TELEMETRY_DISABLED=1 npm run -s build'
  step "website: tsc" '.' bash -c 'cd website && npx --no-install tsc --noEmit --incremental false && echo clean'
}

suites=("$@"); [ ${#suites[@]} -eq 0 ] && suites=(handbook functions deno flutter website)
for s in "${suites[@]}"; do
  case $s in
    handbook) handbook ;; handbook4) handbook4 ;; functions) functions ;; deno) deno_ ;; db) db ;; flutter) flutter_ ;; website) website ;;
    *) echo "unknown suite: $s"; exit 2 ;;
  esac
done
rm -f "$LOG"
echo "== $fail failed step(s) =="
[ $fail -eq 0 ]
