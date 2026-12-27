#!/usr/bin/env bash
# Publish one platform of one project to the report site branch, leaving every other folder as it
# is. Each publish force-pushes one fresh commit holding the whole current site (so the branch never
# grows), with a lease on the commit it started from: if another project published in between, the
# push is refused and this run starts again from the new state.
#
# Env: REMOTE (git URL with credentials), PROJECT, PLATFORM, RESULTS (Allure results dir),
#      REF, COMMIT, RUN_URL (shown on the dashboard), BRANCH (default gh-pages), WORK (default _pages)
set -euo pipefail
: "${REMOTE:?}" "${PROJECT:?}" "${PLATFORM:?}" "${RESULTS:?}"
BRANCH="${BRANCH:-gh-pages}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
RESULTS="$(cd "$RESULTS" && pwd)"
WORK="$(mkdir -p "${WORK:-_pages}" && cd "${WORK:-_pages}" && pwd)"

for attempt in 1 2 3 4; do
  rm -rf "$WORK" && mkdir -p "$WORK"
  base=""
  if git clone --quiet --depth 1 --branch "$BRANCH" "$REMOTE" "$WORK" 2>/dev/null; then
    base="$(git -C "$WORK" rev-parse HEAD)"
    rm -rf "$WORK/.git"
  fi
  dest="$WORK/$PROJECT/$PLATFORM"

  # Allure's trend continues from this platform's own last report.
  rm -rf "$RESULTS/history"
  if [ -d "$dest/history" ]; then cp -r "$dest/history" "$RESULTS/history"; fi
  (cd "$ROOT" && pnpm exec allure generate "$RESULTS" --clean -o "$dest" >/dev/null)

  node "$ROOT/scripts/pages/dashboard.mjs" update --site "$WORK" --project "$PROJECT" \
    --platform "$PLATFORM" --ref "${REF:-}" --commit "${COMMIT:-}" --run-url "${RUN_URL:-}"

  git -C "$WORK" init --quiet --initial-branch "$BRANCH"
  git -C "$WORK" -c core.autocrlf=false add --all
  git -C "$WORK" -c user.name="github-actions[bot]" \
    -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
    commit --quiet -m "reports: $PROJECT/$PLATFORM (${REF:-?} ${COMMIT:0:7})"
  if git -C "$WORK" push --quiet --force-with-lease="$BRANCH:$base" "$REMOTE" "HEAD:$BRANCH"; then
    echo "published $PROJECT/$PLATFORM"
    exit 0
  fi
  echo "another publish landed first; starting again (attempt $attempt)"
  sleep $((attempt * 3))
done
echo "could not publish $PROJECT/$PLATFORM after 4 attempts" >&2
exit 1
