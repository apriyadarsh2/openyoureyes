# Daily jobs

`daily.py` runs every morning on GitHub Actions. It reads the Election Commission's affidavit portal, the names parties have announced (Wikipedia), ADR's list of reports, and the live site.

- **It proposes, you approve.** New data goes to a branch called `daily-update`, and an issue tells you what changed. Nothing reaches the site until you merge it.
- **It never writes a criminal case, a conviction or an amount of money.** Affidavits are scanned PDFs, so those numbers need a person or an ADR report.
- **It refuses bad reads.** If the portal's total does not match, if a page is empty, or if many names vanish at once, it changes nothing and the run fails, so GitHub emails you.

Run it yourself: `python3 jobs/daily.py`. Test it: `python3 jobs/test_daily.py`.

Not automated yet: court results, promise status, and Parliament activity.
