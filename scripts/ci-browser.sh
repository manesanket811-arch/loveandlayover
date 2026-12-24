#!/usr/bin/env bash
# Gets the browser tests ready on GitHub's machines (deploy-pages.yml and site-health.yml).
# Uses the Chrome that is already installed there. Downloading a browser each time usually took 15 seconds,
# but on 24 December 2026 it hung for 23 minutes and held up the site (issue #114).
# Every step has a time limit and is tried again, so a slow download can't block an update for long.
set -u
VERSION=1.63.0

try() { # seconds, command...
  local limit=$1; shift
  for i in 1 2 3; do timeout -k 5 "$limit" "$@" && return 0; echo "Attempt $i failed or took over ${limit}s: $*"; sleep 3; done
  return 1
}

export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
try 60 npm install --no-save --no-package-lock --no-audit --no-fund "playwright@$VERSION" || exit 1

chrome=$(command -v google-chrome || command -v google-chrome-stable || command -v chromium || true)
if [ -n "$chrome" ] && timeout 20 "$chrome" --version; then
  echo "CHROME_PATH=$chrome" >> "${GITHUB_ENV:-/dev/stdout}"
else
  echo "No Chrome on this machine: downloading one"
  unset PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD
  try 120 npx playwright install --with-deps chromium || exit 1
fi
