#!/bin/bash
# Installs a new version of jobs/ on the GX10. Run it on the GX10, with the full commit id you want:
#   curl -fsSL https://raw.githubusercontent.com/apriyadarsh2/openyoureyes/COMMIT/jobs/gx10/install.sh | bash -s COMMIT
# It fetches that exact commit, runs its tests against this machine's own files, keeps a copy of the old version, and only then swaps.
# If a test fails, nothing changes. It never touches keys/, state.json, approvals.json, evidence.jsonl, election.json, staged/, rejected/ or sources/.
set -euo pipefail
C=${1:-}; B=${OYE_HOME:-$HOME/ai-stack/openyoureyes}; FROM=${OYE_FROM:-https://github.com/apriyadarsh2/openyoureyes.git}
[[ $C =~ ^[0-9a-f]{40}$ ]] || { echo "Give the full 40 character commit id. Nothing was changed."; exit 1; }
[ -d "$B/jobs" ] && [ -f "$B/run.sh" ] || { echo "No installation found in $B. Nothing was changed."; exit 1; }
exec 9>"$B/.lock"; flock -n 9 || { echo "The daily job is running. Try again when it has finished. Nothing was changed."; exit 1; }
T=$(mktemp -d "$B/.new.XXXXXX"); trap 'rm -rf "$T"' EXIT
git init -q "$T/r"; git -C "$T/r" remote add origin "$FROM"; git -C "$T/r" sparse-checkout set jobs india-political-map/data india-political-map/public/data
git -C "$T/r" fetch -q --depth 1 --filter=blob:none origin "$C"; git -C "$T/r" checkout -q FETCH_HEAD
[ "$(git -C "$T/r" rev-parse HEAD)" = "$C" ] || { echo "GitHub sent another commit. Nothing was changed."; exit 1; }
bash -n "$T/r/jobs/gx10/run.sh"
if ! OYE_SRC="$B/sources/official" python3 "$T/r/jobs/test_daily.py" --site "$T/r/india-political-map" >"$T/test.txt" 2>&1; then grep -E "FAIL|Error" "$T/test.txt" | head; cp "$T/test.txt" "$B/install-test.txt"; echo "The new version failed its tests here. Nothing was changed. Details: $B/install-test.txt"; exit 1; fi
tail -1 "$T/test.txt"; O=$B/jobs.old-$(date +%Y%m%d-%H%M%S); mkdir "$O"; cp -a "$B/jobs" "$O/jobs"; cp -a "$B/run.sh" "$O/run.sh"
# files this machine made itself inside jobs/ (caches, notes) are kept; code that is gone from the repository goes
for f in "$B"/jobs/*.py; do [ -e "$T/r/jobs/$(basename "$f")" ] || rm -f "$f"; done
cp -a "$T/r/jobs/." "$B/jobs/"; cp "$T/r/jobs/gx10/run.sh" "$B/.run.sh.new"; chmod +x "$B/.run.sh.new"; mv "$B/.run.sh.new" "$B/run.sh"; echo "$C" >"$B/.version"
echo "Installed ${C:0:7}. The old version is in $O. Put it back with: cp -a $O/jobs/. $B/jobs/ && cp $O/run.sh $B/run.sh"
[ -f "$B/keys/groq" ] && echo "keys/groq is no longer used. You can delete it, and the key at Groq."
echo "Now run: cd $B && python3 jobs/news.py selftest"
