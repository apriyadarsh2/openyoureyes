# Daily job

`daily.py` runs every morning at 7:10, India time, on the GX10. It reads the Election Commission's affidavit portal, the names parties have announced (Wikipedia), ADR's list of reports, and the live site.

- **It proposes, a person approves.** It saves a proposal and sends a Telegram message. It has no GitHub login, so it cannot publish.
- **It never writes a criminal case, a conviction or an amount of money.** Affidavits are scanned PDFs, so those numbers need a person or an ADR report.
- **It refuses bad reads.** If the portal's total does not match, if a page is empty, or if many names vanish at once, it changes nothing and says so.
- **It stays quiet** when nothing is new, apart from one line on Mondays. It repeats waiting news every third day.

| File | What it does |
| --- | --- |
| `daily.py`, `eci.py` | The checks |
| `message.py` | The Telegram message |
| `test_daily.py` | Tests, run before every check |
| `gx10/` | The runner and its timer |
| `publish.sh` | On the Mac: turns the latest proposal into a pull request. `--check` tests it without pushing |

Not automated: court results, promise status, and Parliament activity.
