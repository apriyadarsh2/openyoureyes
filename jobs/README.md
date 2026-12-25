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
| `second.py` | When the two reads of a summary page differ, asks Groq's image model to read that page twice. One key, in `keys/groq` on the GX10 only |
| `sworn.json` | Figures read from affidavits and checked against the page by eye |
| `gx10/` | The runner and its timer |

Not automated: court results, promise status and Parliament activity.

## Every state (since 26 December 2026)
`states.py` reads the Chief Minister of each state from NeVA (the legislatures' own portal) and checks the name against a second state government site, and reads the councils of Bihar, Uttar Pradesh and Andhra Pradesh. If only NeVA answers, the last confirmed name stays: NeVA was months out of date for Karnataka. `districts.json` and `seatnotes.json` go with it. Seat borders are built once, on the Mac, by `pipeline/build_ac.py`.

## Wards, villages and council papers (since 26 December 2026)
- `towns.py` reads town ward members from each State Election Commission. `scanlist.py` reads a scanned list twice and keeps rows where both reads agree.
- `villages.py` collects village members from eGramSwaraj, three requests at a time, and can be stopped and resumed. `build_wards.py` turns both into `data/w` and `data/v`; a state's villages appear only when every panchayat has been read.
- `mlc.py` reads council members' affidavits listed in `mlc_jobs.json`. A count is used only if two reads agree, the list of cases matches, and the member's own name is on the paper. `council.json` holds the Karnataka and Maharashtra members. Put a key in `mlc_hold.json` to withhold a reading found wrong by eye.
