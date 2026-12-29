#!/bin/bash
# OpenYourEyes daily update on the GX10 (openyoureyes-daily.timer). Reads official sources, checks them, publishes, then checks the live site.
# Brakes: its own tests, a data check, only data files may change, and it undoes its own release if the live site breaks.
# It reads daily and publishes on Mondays and Thursdays (publish.py). Until then the data stays on this machine, in staged/.
# A release first goes to a side branch. It reaches master only after GitHub has built it and all checks have passed.
#   FORCE=1 publish today, except in an election pause   FORCE=correction even then, for a correction that cannot wait
# Its code is a fixed copy in jobs/: only DATA is taken from the public repo.   QUIET=1 no Telegram   DRY=1 stop before publishing
set -uo pipefail; cd "$(dirname "$0")"; B=$PWD; REPO=$B/repo; R=apriyadarsh2/openyoureyes; HERMES="$HOME/.local/bin/hermes"; DAY=$(date +%F); LOG=$B/log/$DAY.log; mkdir -p log; exec >>"$LOG" 2>&1
exec 9>"$B/.lock"; flock -n 9 || { echo "already running"; exit 0; }
export GIT_SSH_COMMAND="ssh -i $B/keys/deploy -o IdentitiesOnly=yes -o UserKnownHostsFile=$B/keys/known_hosts -o StrictHostKeyChecking=yes" OYE_SRC=$B/sources/official
FETCH=${OYE_FETCH:-https://github.com/$R.git} PUSH=${OYE_PUSH:-git@github.com:$R.git} API=${OYE_API:-https://api.github.com} LIVE=${OYE_LIVE:-https://openyoureyes.in} NAP=${OYE_NAP:-20} KEPT=$B/staged      # other values only for tests
say() { echo "TELEGRAM: $1"; [ "${QUIET:-0}" = 1 ] || "$HERMES" send -t telegram "$1" || echo "telegram failed"; }
G() { git -C "$REPO" "$@"; }
echo "=== $(date)"
# Claude's desk (jobs/desk.py): a private repository for the day's report and the answers to simple questions. Without keys/desk it is off, and every question comes to Telegram. It never stops the day's work
DESK=${OYE_DESK:-git@github.com:apriyadarsh2/openyoureyes-desk.git}; SENT=0; DSSH="ssh -i $B/keys/desk -o IdentitiesOnly=yes -o UserKnownHostsFile=$B/keys/known_hosts -o StrictHostKeyChecking=yes"
desk() {
  [ -f "$B/keys/desk" ] && [ -f jobs/desk.py ] || return 1; local i
  for i in 1 2 3; do
    rm -rf "$B/desk"; GIT_SSH_COMMAND=$DSSH timeout 120 git clone -q --depth 1 "$DESK" "$B/desk" || { sleep "$NAP"; continue; }
    if [ "$1" = take ]; then python3 jobs/desk.py take "$B/desk"; return; fi
    python3 jobs/desk.py send "$B/desk" "$B/out/result.json" "$2" && git -C "$B/desk" add report.json && git -C "$B/desk" -c user.name="OpenYourEyes daily" -c user.email="daily@openyoureyes.in" commit -qm "Report, $DAY" && GIT_SSH_COMMAND=$DSSH timeout 120 git -C "$B/desk" push -q origin HEAD && { SENT=1; return 0; }
    sleep "$NAP"
  done; echo "the desk could not be reached"; return 1
}
trap 'c=$?; [ $SENT = 1 ] && [ $c = 0 ] || [ "${DRY:-0}" = 1 ] || desk send $c; exit $c' EXIT
if python3 jobs/election.py list | grep -q "^ALL PUBLISHING IS PAUSED"; then say "OpenYourEyes: publishing is paused, so today's update did not run. To start again: python3 jobs/election.py resume"; exit 0; fi
for i in 1 2 3 4 5; do curl -s -m 8 -o /dev/null "$API" && break; sleep 60; done
# the connection can drop in the middle of this download (it did on 28 December 2026), so it is tried five times in about half an hour.
# Git throws a broken download away as a whole, so the files come 50 at a time: what has arrived stays, and the next try goes on from there
files() {
  local d; d=$(mktemp -d)
  G rev-list --objects --missing=print FETCH_HEAD -- india-political-map/public/data india-political-map/data jobs | sed -n 's/^?//p' | split -l 50 - "$d/"
  for f in "$d"/*; do [ -s "$f" ] || continue; G "$@" -c fetch.negotiationAlgorithm=noop fetch -q --no-tags --no-write-fetch-head --recurse-submodules=no --filter=blob:none --stdin origin <"$f" || { rm -rf "$d"; return 1; }; done
  rm -rf "$d"
}
get() {
  local h=("$@")
  if [ ! -d "$REPO/.git" ]; then git "${h[@]}" clone -q --no-checkout --depth 1 --filter=blob:none --sparse "$FETCH" "$REPO" && G "${h[@]}" sparse-checkout set india-political-map/public/data india-political-map/data jobs || { rm -rf "$REPO"; return 1; }; fi
  G "${h[@]}" fetch -q --depth 1 origin master && files "${h[@]}" && G "${h[@]}" reset -q --hard FETCH_HEAD && G clean -fdq
}
got=0; how=(-c core.quotePath=true)
for i in 1 2 3 4 5; do
  get "${how[@]}" && got=1 && break
  echo "GitHub download, try $i of 5 failed"; how=(-c http.version=HTTP/1.1); [ $i -lt 5 ] && sleep $((NAP*3*i*i))      # 1, 4, 9 and 16 minutes; HTTP/1.1 is steadier on a weak line
done
[ $got = 1 ] || { say "OpenYourEyes: could not read the site's data from GitHub today, after five tries. The live site is not affected."; exit 1; }
[ -f state.json ] || cp "$REPO/jobs/state.json" state.json
S=$REPO/india-political-map; OUT=$B/out; rm -rf "$OUT"; cp -r "$B/sources" "$B/.sources.bak" 2>/dev/null
back() { [ -d "$B/.sources.bak" ] && rm -rf "$B/sources" && mv "$B/.sources.bak" "$B/sources"; }
python3 jobs/test_daily.py --site "$S" >log/test.txt 2>&1 || { tail -5 log/test.txt; back; say "OpenYourEyes: the daily job failed its own tests, so it did nothing. Details: $B/log/test.txt"; exit 1; }
LOST=$(python3 jobs/publish.py restore "$REPO" "$KEPT") || { back; G reset -q --hard; say "OpenYourEyes: could not put back the data that waits on this machine, so nothing was done. It is still in $KEPT."; exit 1; }
[ -n "$LOST" ] && { echo "changed in both places, GitHub kept: $LOST"; say "OpenYourEyes: the same record was changed on GitHub and here. The version on GitHub was kept: $(head -3 <<<"$LOST")"; }
[ "${NOREAD:-0}" = 1 ] || timeout 60m python3 jobs/mlc.py jobs/mlc_jobs.json affidavits/mlc_read.json >>log/mlc.txt 2>&1   # only papers nobody has read yet; never stops the day's work
desk take
timeout 7h python3 jobs/daily.py --site "$S" --state "$B/state.json" --out "$OUT" || { back; say "OpenYourEyes: the daily job stopped early and published nothing. Details: $LOG"; exit 1; }
rm -rf "$B/.sources.bak"; G add -A
if G diff --cached --name-only | grep -vE '^(india-political-map/public/data/(filed|here|m|w|v/[a-z-]+)/[a-z0-9-]+\.json)$'; then G reset -q --hard; say "OpenYourEyes: the daily job tried to change a file that is not data, so it published nothing."; exit 1; fi
if ! python3 jobs/guard.py "$REPO" "$KEPT"; then G reset -q --hard; say "OpenYourEyes: today's data failed the safety check, so nothing was published. Details: $LOG"; exit 1; fi
DONE=""; MEM=$B/.publish.json; ME=(-c user.name="OpenYourEyes daily" -c user.email="daily@openyoureyes.in"); send() { G push -q "$PUSH" HEAD:master; }
# what Vercel told GitHub about this commit: success, failure, error, skipped or wait
vercel() { curl -s -m 20 "$API/repos/$R/commits/$(G rev-parse HEAD)/status" | python3 -c 'import json,re,sys
L=[x for x in json.load(sys.stdin).get("statuses",[]) if x.get("context")=="Vercel"]; x=L[0] if L else {}
print("skipped" if re.search("cancel|ignored|skip",x.get("description") or "",re.I) else {"pending":"wait"}.get(x.get("state"),x.get("state") or "wait"))' 2>/dev/null || echo wait; }
# 0: on master. 1: GitHub did not take it. 2: a check failed. 3: no answer in time
release() {
  local b="daily/$DAY-$(date +%H%M%S)" sha r=3 s; sha=$(G rev-parse HEAD)
  G push -q "$PUSH" "HEAD:refs/heads/$b" || return 1
  for i in $(seq 1 45); do
    sleep "$NAP"; s=$(curl -s -m 20 "$API/repos/$R/commits/$sha/check-runs?check_name=site" | python3 -c 'import json,sys; L=json.load(sys.stdin).get("check_runs",[]); print(L[0]["conclusion"] or "wait" if L else "wait")' 2>/dev/null)
    case "$s" in success) r=0; break;; failure|cancelled|timed_out|action_required) r=2; break;; esac
  done
  G push -q "$PUSH" ":refs/heads/$b" || echo "could not delete the side branch $b"
  [ $r = 0 ] && { send || r=1; }; return $r
}
IFS='|' read -r WHEN WHY <<<"$(python3 jobs/publish.py plan "$REPO" "$MEM" || echo 'fail|')"; echo "publish: $WHEN $WHY"
if [ "$WHEN" = fail ] || [ -z "$WHEN" ]; then G reset -q --hard; say "OpenYourEyes: could not work out whether to publish today, so nothing was published. Details: $LOG"; exit 1; fi
[ "${DRY:-0}" != 1 ] && G diff --cached --quiet && rm -rf "$KEPT"      # what waited is on GitHub by now, or GitHub's version was kept
if [ "${DRY:-0}" != 1 ] && [ "$WHEN" = later ]; then      # kept on this machine only: the public repository never shows what is not published
  python3 jobs/publish.py stage "$REPO" "$MEM" "$KEPT" || { say "OpenYourEyes: today's data could not be kept on this machine. The live site is unchanged. Details: $LOG"; exit 1; }
  G reset -q --hard; DONE=$WHY; echo "kept in $KEPT, goes out on $WHY"
elif [ "${DRY:-0}" != 1 ] && [ "$WHEN" = now ]; then
  python3 jobs/publish.py stage "$REPO" "$MEM" "$KEPT" || { say "OpenYourEyes: today's data could not be kept on this machine, so nothing was published. Details: $LOG"; exit 1; }      # so that nothing is lost if the release fails
  python3 jobs/publish.py mark "$REPO" && G add -A
  G "${ME[@]}" commit -qm "Daily update, $DAY" && release; case $? in 0) ;;
    2) say "OpenYourEyes: GitHub's checks refused today's update, so it was not published. The live site is unchanged and the data is kept. See github.com/$R/actions"; exit 1;;
    3) say "OpenYourEyes: GitHub's checks gave no answer in time, so today's update was not published. The data is kept for the next run."; exit 1;;
    *) say "OpenYourEyes: today's update could not be sent to GitHub. The live site is unchanged and the data is kept."; exit 1;; esac
  rm -rf "$KEPT.out"; mv "$KEPT" "$KEPT.out"
  printf '{"at":"%s","release":"%s","jobs":"%s"}\n' "$(date -u +%FT%TZ)" "$(G rev-parse HEAD)" "$(cat "$B/.version" 2>/dev/null)" >>"$B/releases.jsonl"      # GitHub links the commit to its Vercel deployment
  W=$(sha256sum "$S/public/data/here/published.json" | cut -c1-64); U="$LIVE/data/here/published.json"; good=0; home=0; CODE=""; OUTNOW=wait
  # Vercel tells GitHub when a release is out. That is asked first, so that the site itself is opened only a few times: many quick requests make Vercel take this machine for a robot (28 December 2026)
  for i in $(seq 1 40); do sleep "$NAP"; OUTNOW=$(vercel); case "$OUTNOW" in success|failure|error|skipped) break;; esac; done; echo "Vercel: $OUTNOW"
  for i in 1 2 3 4; do [ "$(curl -s -m 20 "$U?t=$i$RANDOM" | sha256sum | cut -c1-64)" = "$W" ] && curl -s -m 20 "$LIVE/" | grep "We voted blind" >/dev/null && good=1 && break; sleep $((NAP*3*i)); done
  if [ $good = 1 ]; then DONE=1; rm -rf "$KEPT.out"; python3 jobs/publish.py done "$MEM" $([ "$WHY" = "urgent court result" ] && echo urgent); echo "published $(G rev-parse --short HEAD)"
  else
    # broken means that the site itself answers with a wrong page or an error. No answer, or a refusal (Vercel's check for robots), says nothing about the release
    for i in 1 2 3; do CODE=$(curl -s -m 20 -o "$B/.home" -w '%{http_code}' "$LIVE/?t=$i$RANDOM"); case "$CODE" in 000|401|403|429|"") home=2;; *) if grep "We voted blind" "$B/.home" >/dev/null 2>&1; then home=1; break; else home=0; fi;; esac; sleep "$NAP"; done; rm -f "$B/.home"
    if [ $home = 2 ] && [ "$OUTNOW" = success ]; then      # out, by Vercel's own word. Nothing is wrong and nothing has to be sent again
      DONE=1; rm -rf "$KEPT.out"; python3 jobs/publish.py done "$MEM" $([ "$WHY" = "urgent court result" ] && echo urgent); echo "published $(G rev-parse --short HEAD), not checked: answer $CODE"
      say "OpenYourEyes: published, but not checked. Vercel says today's update is out. The site did not let this machine open it (answer $CODE), so nobody has looked at the pages yet."
    elif [ $home = 2 ]; then
      python3 jobs/publish.py saved "$REPO" "$MEM"; say "OpenYourEyes: today's update is on GitHub, but neither Vercel nor the site could confirm that it is out (answer $CODE). Please open openyoureyes.in and look."; exit 1
    elif [ $home = 1 ]; then      # the old version is up and well: Vercel did not publish. The data stays on GitHub for the next try
      python3 jobs/publish.py saved "$REPO" "$MEM"; say "OpenYourEyes: the update is saved on GitHub, but Vercel has not published it. The site still shows the last version. Check the Deployments page on Vercel."; exit 1
    else
    mkdir -p "$B/rejected"; rm -rf "$B/rejected/$DAY"; mv "$KEPT.out" "$B/rejected/$DAY"; python3 jobs/publish.py drop "$MEM"
    G "${ME[@]}" revert --no-edit HEAD >/dev/null && send; say "OpenYourEyes: the site did not come up correctly after today's update, so I undid it. The data is in $B/rejected/$DAY and will not go out by itself."; exit 1; fi; fi
fi
[ "${DRY:-0}" = 1 ] || desk send 0
msg=$(python3 jobs/message.py "$OUT/result.json" "$B/.told" "$DONE" "$SENT") && [ -n "$msg" ] && say "$msg"
find log -name '*.log' -mtime +60 -delete; echo "done"
