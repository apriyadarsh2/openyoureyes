#!/bin/bash
# Vercel runs this before each build. Exit 0: do not build. Exit 1: build.
# The daily job saves data on most days without publishing it, and says so in its commit message (jobs/gx10/run.sh).
# [skip netlify] is the mark it used until December 2026.
git log -1 --format=%B | grep -qF -e '[skip publish]' -e '[skip netlify]' && { echo "Saved only. It goes out with the next release."; exit 0; }
exit 1
