#!/bin/bash
# Run on the Mac. Turns the GX10's latest proposal into a pull request. It does not merge.
#   ./publish.sh           show the report, check it, open the pull request
#   ./publish.sh --check   everything except pushing
set -euo pipefail; W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; R=apriyadarsh2/openyoureyes; g() { git -c credential.helper= -c credential.helper='!gh auth git-credential' "$@"; }
rsync -aL "gx10-86ac:ai-stack/openyoureyes/proposals/${PROPOSAL:-latest}/" "$W/p/"; cat "$W/p/report.md"; [ -s "$W/p/changes.patch" ] || { echo "No data changes to publish."; exit 0; }
g clone -q --depth 1 https://github.com/$R.git "$W/r"; cd "$W/r"; B=daily-$(date +%F); git checkout -q -b "$B"
if grep -E '^(\+\+\+|---) ' "$W/p/changes.patch" | grep -vE '^(\+\+\+|---) (/dev/null|[ab]/(india-political-map/(public/)?data/|jobs/state\.json))'; then echo "STOP: the proposal touches files that are not data."; exit 1; fi
git apply --index "$W/p/changes.patch" || { echo "The site has changed since this proposal. Wait for tomorrow's, or run the job again."; exit 1; }
cd india-political-map; npm ci --no-audit --no-fund >/dev/null 2>&1; URL=https://openyoureyes.in npm run build >/dev/null; python3 scripts/check.py; cd ..; git diff --cached --stat | tail -5
[ "${1:-}" = --check ] && { echo "Checked. Nothing pushed."; exit 0; }
ID=$(gh api user --jq .id); L=$(gh api user --jq .login); git -c user.name="$L" -c user.email="$ID+$L@users.noreply.github.com" commit -q -m "Daily update, $(date +%F)"; g push -q -u origin "$B"; gh pr create --repo $R --base master --head "$B" --title "Daily update, $(date '+%-d %B')" --body-file "$W/p/report.md"
