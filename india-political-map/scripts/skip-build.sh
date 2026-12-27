#!/bin/bash
# Vercel runs this before each build. Exit 0: do not build. Exit 1: build.
# [skip publish] marks a commit that is saved without a release. The daily job used it until 27 December 2026, and [skip netlify] before that.
cd "$(dirname "$0")/.." || exit 1
MSG=${SKIP_BUILD_MESSAGE-$(git log -1 --format=%B)}
grep -qF -e '[skip publish]' -e '[skip netlify]' <<<"$MSG" && { echo "Saved only. It goes out with the next release."; exit 0; }
# A side branch of the daily job is only there for GitHub's checks. The same commit is built when it reaches master.
[[ "${VERCEL_GIT_COMMIT_REF:-}" == daily/* ]] && { echo "Waiting for the checks."; exit 0; }
# Previews are not public, so an election pause (data/pauses.json) holds only the live site.
[ "${VERCEL_ENV:-production}" = production ] || exit 1
# The daily job has already kept back everything about the seats that are voting (jobs/publish.py). A correction that cannot wait says so.
grep -qE '^Daily update, [0-9]{4}-[0-9]{2}-[0-9]{2}$' <<<"$(head -1 <<<"$MSG")" && exit 1
grep -qF '[correction]' <<<"$MSG" && { echo "A correction goes out even during a pause."; exit 1; }
node scripts/pause.mjs; case $? in 0) echo "Not published. Release again after the pause, or put [correction] in the commit message."; exit 0;; 2) echo "Not published, because the list of pauses cannot be read."; exit 0;; esac
exit 1
