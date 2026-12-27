#!/bin/bash
# Vercel runs this before each build. Exit 0: do not build. Exit 1: build.
# The daily job saves data on most days without publishing it, and says so in its commit message (jobs/gx10/run.sh).
git log -1 --format=%B | grep -qF '[skip publish]' && { echo "Saved only. It goes out with the next release."; exit 0; }
exit 1
