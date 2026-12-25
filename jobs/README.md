# Daily job

Runs on the GX10 every morning at 7:10, India time. It reads official sources, checks them, publishes to `master`, and then checks the live site. Nobody has to approve anything.

**Sources:** the Election Commission's affidavit portal, Parliament's member lists, the Telangana government, and ADR's list of new reports. Never Wikipedia or news.

**Brakes**
- Its own tests must pass first (`test_daily.py`).
- A short list, an empty page or many changes at once is refused.
- Someone who replaces an MP never gets the old MP's record.
- A case count from a scanned affidavit is used only if two readings agree, the list of cases adds up to the same number, and the name matches. Otherwise the site says "Not read yet". Wealth is never read by machine.
- Only data files may change (`run.sh`), and they must keep their shape (`guard.py`).
- If the live site does not show the update within about 13 minutes, the job undoes it and sends a Telegram message.

| File | What it does |
| --- | --- |
| `daily.py`, `eci.py`, `build_here.py` | Read the sources and build the data |
| `affidavit.py` | Reads a scanned affidavit with the GX10's own model |
| `sworn.json` | Figures read from affidavits and checked against the page by eye |
| `gx10/` | The runner and its timer |

Not automated: court results, promise status and Parliament activity.

## Every state (since 26 December 2026)
`states.py` reads the Chief Minister of each state from NeVA (the legislatures' own portal) and checks the name against a second state government site, and reads the councils of Bihar, Uttar Pradesh and Andhra Pradesh. If only NeVA answers, the last confirmed name stays: NeVA was months out of date for Karnataka. `districts.json` and `seatnotes.json` go with it. Seat borders are built once, on the Mac, by `pipeline/build_ac.py`.
