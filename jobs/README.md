# Daily job

Runs on the GX10 every morning at 7:10, India time. It reads official sources, checks them, publishes to `master`, and then checks the live site. Nobody has to approve anything, except a count that the news check is unsure about.

**Sources:** the Election Commission's affidavit portal, Parliament's member lists, the Telangana government, and ADR's list of new reports. Never Wikipedia. News is used only to check a count, never to make one.

**Brakes**
- Its own tests must pass first (`test_daily.py`).
- A short list, an empty page or many changes at once is refused.
- Someone who replaces an MP never gets the old MP's record.
- A case count from a scanned affidavit is used only if two readings agree, the list of cases adds up to the same number, and the name matches. Otherwise the site says "Not read yet". Wealth is never read by machine.
- **Every new case count is checked against the latest news before it goes live** (`news.py`, below). If the search or the model is down, the count waits.
- Only data files may change (`run.sh`), and they must keep their shape (`guard.py`).
- If the live site does not show the update within about 13 minutes, the job undoes it and sends a Telegram message.

| File | What it does |
| --- | --- |
| `daily.py`, `eci.py`, `build_here.py` | Read the sources and build the data |
| `affidavit.py` | Reads a scanned affidavit with the GX10's own model |
| `second.py` | When the two reads of a summary page differ, asks Groq's image model to read that page twice. One key, in `keys/groq` on the GX10 only |
| `news.py` | The news check, and the commands to decide what it is unsure about |
| `sworn.json` | Figures read from affidavits and checked against the page by eye |
| `gx10/` | The runner and its timer |

Not automated: promise status and Parliament activity.

## The news check (since 26 December 2026)
For each count it searches in English and Hindi (SearXNG on the GX10, and Bing's news feed), opens the reports that a site's robots.txt allows, and the GX10's model reads each one twice.

| What it finds | What happens |
| --- | --- |
| Nothing a court did | The count goes live, with the day of the check |
| Two separate newsrooms report the same acquittal, discharge, cancelled case, or conviction set aside or paused | The count goes live as sworn, with the result and both links beside it |
| One newsroom only, a reported conviction, an unclear date or a possible namesake | A new count waits. Telegram asks you once |
| Search or model down | New counts wait until it works |

News feeds mostly return recent stories, so results older than a few months can be missed. Add those by hand.

The number is what the person swore. News never changes it. Counts already live are checked in turn, `OYE_NEWS_MINUTES` a day (60), those with cases first.

**To decide:** `python3 jobs/news.py list`, then `count ID`, `note ID` or `drop ID`. The next daily run acts on it, before it checks anyone else. `drop` keeps a new count off the site; one already there stays as it is.
**After installing:** `python3 jobs/news.py selftest`. It must end without FAIL.

## Every state (since 26 December 2026)
`states.py` reads the Chief Minister of each state from NeVA (the legislatures' own portal) and checks the name against a second state government site, and reads the councils of Bihar, Uttar Pradesh and Andhra Pradesh. If only NeVA answers, the last confirmed name stays: NeVA was months out of date for Karnataka. `districts.json` and `seatnotes.json` go with it. Seat borders are built once, on the Mac, by `pipeline/build_ac.py`.

## Wards, villages and council papers (since 26 December 2026)
- `towns.py` reads town ward members from each State Election Commission. `scanlist.py` reads a scanned list twice and keeps rows where both reads agree.
- `villages.py` collects village members from eGramSwaraj, three requests at a time, and can be stopped and resumed. `build_wards.py` turns both into `data/w` and `data/v`; a state's villages appear only when every panchayat has been read.

### Village lists
Panchayats type these lists in themselves, so `village_clean.py` leaves out filler ("abcd", "ward member"), officials, members marked as dead, and one name entered for four or more wards. In Gujarat most ward members carry an official's title; the title is dropped and the ward is shown.
A new state is **held back**, and Telegram tells you once, when over 20% of its posts do not look elected or over 10% of its names are filler. Look at the list, teach `village_clean.py` what is needed, then add the state to `SEEN` in `build_wards.py`.
- `mlc.py` reads council members' affidavits listed in `mlc_jobs.json`. A count is used only if two reads agree, the list of cases matches, and the member's own name is on the paper. `council.json` holds the Karnataka and Maharashtra members. Put a key in `mlc_hold.json` to withhold a reading found wrong by eye.
