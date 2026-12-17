#!/usr/bin/env bash
# Used by the GitLab CI jobs: commit the given paths and push them to GitHub main.
# GitHub then deploys the site as usual (Deploy site workflow). Nothing here is secret;
# the token comes from the CI variable GITHUB_PUSH_TOKEN.
#   ci/push-back.sh "<commit message>" <path>...
# Env: PRESERVE  space-separated files kept when main moved on and we rebuild
#      REBUILD   command that regenerates the site on top of the latest main
set -euo pipefail
msg="$1"; shift
paths=(); for p in "$@"; do [ -e "$p" ] && paths+=("$p"); done
if [ ${#paths[@]} -eq 0 ]; then echo "Nothing to commit"; exit 0; fi
git add -A -- "${paths[@]}"
if git diff --staged --quiet; then echo "No changes"; exit 0; fi
git commit -q -m "$msg"
for i in 1 2 3 4 5 6 7 8; do
  if err=$(git push -q "$PUSH_URL" HEAD:main 2>&1); then echo "Pushed to GitHub main"; exit 0; fi
  # show git's reason, with the token blanked out
  echo "$err" | sed "s|${GITHUB_PUSH_TOKEN:-@@none@@}|[token]|g" >&2
  echo "Push failed, retrying from the latest main" >&2
  git fetch -q "$PUSH_URL" main
  # keep our new data files, reset to latest main, then regenerate the site
  tmp=$(mktemp -d)
  for p in ${PRESERVE:-}; do [ -e "$p" ] && mkdir -p "$tmp/$(dirname "$p")" && cp -r "$p" "$tmp/$p"; done
  git reset -q --hard FETCH_HEAD
  for p in ${PRESERVE:-}; do [ -e "$tmp/$p" ] && rm -rf "$p" && mkdir -p "$(dirname "$p")" && cp -r "$tmp/$p" "$p"; done
  [ -n "${REBUILD:-}" ] && eval "$REBUILD"
  git add -A -- "${paths[@]}" 2>/dev/null || true
  if git diff --staged --quiet; then echo "Nothing left to push"; exit 0; fi
  git commit -q -m "$msg"
  sleep $(( (RANDOM % 10) + 3 ))   # random wait, so parallel jobs do not retry together
done
echo "Gave up after retries" >&2; exit 1
