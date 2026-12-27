#!/bin/bash
# OpenYourEyes daily update on the GX10 (openyoureyes-daily.timer). Reads official sources, checks them, publishes, then checks the live site.
# Brakes: its own tests, a data check, only data files may change, and it undoes its own release if the live site does not come up right.
# Its code is a fixed copy in jobs/: only DATA is taken from the public repo.   QUIET=1 no Telegram   DRY=1 stop before publishing
set -uo pipefail; cd "$(dirname "$0")"; B=$PWD; REPO=$B/repo; R=apriyadarsh2/openyoureyes; HERMES="$HOME/.local/bin/hermes"; DAY=$(date +%F); LOG=$B/log/$DAY.log; mkdir -p log; exec >>"$LOG" 2>&1
exec 9>"$B/.lock"; flock -n 9 || { echo "already running"; exit 0; }
export GIT_SSH_COMMAND="ssh -i $B/keys/deploy -o IdentitiesOnly=yes -o UserKnownHostsFile=$B/keys/known_hosts -o StrictHostKeyChecking=yes" OYE_SRC=$B/sources/official
say() { echo "TELEGRAM: $1"; [ "${QUIET:-0}" = 1 ] || "$HERMES" send -t telegram "$1" || echo "telegram failed"; }
G() { git -C "$REPO" "$@"; }
echo "=== $(date)"
if python3 jobs/election.py list | grep -q "^ALL PUBLISHING IS PAUSED"; then say "OpenYourEyes: publishing is paused, so today's update did not run. To start again: python3 jobs/election.py resume"; exit 0; fi
for i in 1 2 3 4 5; do curl -s -m 8 -o /dev/null https://github.com && break; sleep 60; done
if [ ! -d "$REPO/.git" ]; then git clone -q --depth 1 --filter=blob:none --sparse https://github.com/$R.git "$REPO" && G sparse-checkout set india-political-map/public/data india-political-map/data jobs; fi
if ! { G fetch -q --depth 1 origin master && G reset -q --hard FETCH_HEAD && G clean -fdq; }; then say "OpenYourEyes: could not read the site's data from GitHub today. The live site is not affected."; exit 1; fi
[ -f state.json ] || cp "$REPO/jobs/state.json" state.json
S=$REPO/india-political-map; OUT=$B/out; rm -rf "$OUT"; cp -r "$B/sources" "$B/.sources.bak" 2>/dev/null
back() { [ -d "$B/.sources.bak" ] && rm -rf "$B/sources" && mv "$B/.sources.bak" "$B/sources"; }
python3 jobs/test_daily.py --site "$S" >log/test.txt 2>&1 || { tail -5 log/test.txt; back; say "OpenYourEyes: the daily job failed its own tests, so it did nothing. Details: $B/log/test.txt"; exit 1; }
[ "${NOREAD:-0}" = 1 ] || timeout 60m python3 jobs/mlc.py jobs/mlc_jobs.json affidavits/mlc_read.json >>log/mlc.txt 2>&1   # only papers nobody has read yet; never stops the day's work
timeout 7h python3 jobs/daily.py --site "$S" --state "$B/state.json" --out "$OUT" || { back; say "OpenYourEyes: the daily job stopped early and published nothing. Details: $LOG"; exit 1; }
rm -rf "$B/.sources.bak"; G add -A
if G diff --cached --name-only | grep -vE '^(india-political-map/public/data/(filed|here|m|w|v/[a-z-]+)/[a-z0-9-]+\.json)$'; then G reset -q --hard; say "OpenYourEyes: the daily job tried to change a file that is not data, so it published nothing."; exit 1; fi
if ! python3 jobs/guard.py "$REPO"; then G reset -q --hard; say "OpenYourEyes: today's data failed the safety check, so nothing was published. Details: $LOG"; exit 1; fi
DONE=""; DATA=$(G diff --cached --name-only -- india-political-map | wc -l)
if [ "$DATA" -gt 0 ] && [ "${DRY:-0}" != 1 ]; then
  G -c user.name="OpenYourEyes daily" -c user.email="daily@openyoureyes.in" commit -qm "Daily update, $DAY" && G push -q "git@github.com:$R.git" HEAD:master || { say "OpenYourEyes: today's update could not be sent to GitHub. The live site is unchanged."; exit 1; }
  F=$(G show --name-only --format= HEAD -- india-political-map/public/data | head -1); W=$(sha256sum "$REPO/$F" | cut -c1-64); U="https://openyoureyes.in/${F#india-political-map/public/}"; good=0
  for i in $(seq 1 40); do sleep 20; [ "$(curl -s -m 20 "$U?t=$i$RANDOM" | sha256sum | cut -c1-64)" = "$W" ] && curl -s -m 20 https://openyoureyes.in/ | grep -q "We voted blind" && good=1 && break; done
  if [ $good = 1 ]; then DONE=1; echo "published $(G rev-parse --short HEAD)"; else
    G -c user.name="OpenYourEyes daily" -c user.email="daily@openyoureyes.in" revert --no-edit HEAD >/dev/null && G push -q "git@github.com:$R.git" HEAD:master; say "OpenYourEyes: today's update did not appear correctly on the site, so I undid it."; exit 1; fi
fi
msg=$(python3 jobs/message.py "$OUT/result.json" "$B/.told" "$DONE") && [ -n "$msg" ] && say "$msg"
find log -name '*.log' -mtime +60 -delete; echo "done"
