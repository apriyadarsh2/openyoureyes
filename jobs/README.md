# Daily job

Runs on the GX10 every morning at 7:10, India time. It reads official sources and checks them. The data stays on the GX10 until it is published, on Mondays and Thursdays. Then it checks the site. A person approves every new case count above zero. Unclear court results and convictions go to Claude (`desk.py`). The rest publishes by itself.

**Sources:** the Election Commission's affidavit portal, Parliament's member lists and the Telangana government. Never Wikipedia. ADR's list of new reports is off: ADR's terms ask for written consent before automatic collection. With that consent, set `OYE_ADR=1` for the service. News is used only to check a count, never to make one.

If the connection to GitHub drops, the job tries up to five times in about half an hour before it gives up for the day.

**Brakes**
- Its own tests must pass first (`test_daily.py`).
- A short list, an empty page or many changes at once is refused.
- Someone who replaces an MP never gets the old MP's record.
- No outside AI service is used. A case count from a scanned affidavit is used only if two readings agree, the list of cases adds up to the same number, and the name matches. Otherwise the site says "Not read yet". Wealth is never read by machine.
- **Every new case count is checked against the latest news before it goes live** (`news.py`, below). If the search or the model is down, the count waits.
- **Every new count above zero waits for a person** (`approve.py`, below). `guard.py` refuses a release that carries one without an approval.
- Nothing goes out for a seat in its election pause (`election.py`, below).
- Only data files may change (`run.sh`), and they must keep their shape (`guard.py`).
- If the site breaks after a release, the job undoes it and sends a Telegram message. If the old version simply stays up, Vercel has not published: the data stays on GitHub, and you get a message.

| File | What it does |
| --- | --- |
| `daily.py`, `eci.py`, `build_here.py` | Read the sources and build the data |
| `affidavit.py` | Reads a scanned affidavit with the GX10's own model |
| `twice.py` | Finds one person who filed for two constituencies, which the law allows, and compares the two papers |
| `news.py` | The news check, and the commands to decide what it is unsure about |
| `approve.py` | The list of counts that wait for a person, the decisions, and the record of every step |
| `publish.py` | Decides whether today's data goes on the site now or on the next publishing day |
| `election.py` | Pauses near polling day, and the emergency stop |
| `sworn.json` | Figures read from affidavits and checked against the page by eye |
| `sweep.py` | One search of older news about every MP |
| `gx10/` | The runner and its timer |

Not automated: promise status and Parliament activity.

## The news check (since 26 December 2026)
For each count it searches in English and Hindi (SearXNG on the GX10, and Bing's news feed), opens the reports that a site's robots.txt allows, and the GX10's model reads each one twice.

| What it finds | What happens |
| --- | --- |
| Nothing a court did | The count goes live, with the day of the check |
| Two separate newsrooms report the same acquittal, discharge, or cancelled or withdrawn case | The count goes live as sworn, with the result and both links beside it |
| One newsroom only, a reported conviction, a conviction set aside or paused, an unclear date or a possible namesake | A new count waits. Telegram asks you once |
| Search or model down | New counts wait until it works |

News feeds mostly return recent stories, so results older than a few months can be missed. Add those by hand.

The number is what the person swore. News never changes it. Counts already live are checked in turn, `OYE_NEWS_MINUTES` a day (60), those with cases first.

**To decide:** `python3 jobs/news.py list`, then `count ID`, `note ID` or `drop ID`. The next daily run acts on it, before it checks anyone else. If a report gives the wrong day, correct it: `note ID 2026-06-30`. `drop` keeps a new count off the site; one already there stays as it is.
**After installing:** `python3 jobs/news.py selftest`. It must end without FAIL.

## Older news (since 27 December 2026)
The daily check mostly sees recent news. `python3 jobs/sweep.py run` goes through all MPs and Rajya Sabha members once and asks for each year since 2024. It takes a night or more, waits while the daily job runs, and can be stopped and started. `python3 jobs/sweep.py list` shows what it found. It never changes the site: read the reports, then add a result by hand.

## Complaints by email
The live check asks the site once a day whether messages from the form arrived. If one bounced or is over two hours late, GitHub opens an issue with the number only. This needs a Resend key that may read, not only send.
**Once a month:** delete attachments of decided complaints, messages 12 months after the decision and notes after 36 months, from the mailbox, its trash and any copy. Write the day down. Resend deletes its own copy after 30 days on the plan the privacy policy describes.

## When data goes live (since 27 December 2026)
The site is published twice a week, about nine times a month.
- **Every day** the job reads, checks and keeps the data in `staged/` on the GX10. Nothing unpublished is on GitHub, which is public.
- **Monday and Thursday** everything kept since the last release goes out together.
- **A release** goes to a side branch `daily/…` first. The job waits up to 15 minutes for GitHub's checks, and only then pushes to `master`. If a check fails or gives no answer, nothing is published, the data stays in `staged/` and Telegram tells you.
- **If you change a file on GitHub** while data waits, both changes are joined. If both changed the same record, yours on GitHub wins and Telegram names it.
- **If a release breaks the site**, the job undoes it and moves the data to `rejected/DATE`. It does not come back by itself.
- `releases.jsonl` lists each release with its commit and the version of `jobs/`. GitHub links the commit to its Vercel deployment.
- **At once, on any day:** a court result from the last 10 days, or a conviction set aside or paused. At most five times a month.
- **Election pauses:** what is saved goes out in the day before a pause begins, and nothing older goes out during it.
- A push to `master` that changes the website folder still publishes at once. It no longer takes waiting data along.

To publish today: `FORCE=1 ./run.sh` on the GX10. It keeps to election pauses. If a correction cannot wait for the end of a pause, use `FORCE=correction ./run.sh`. That is written to `evidence.jsonl`. To change the days or the limit, set `OYE_PUBLISH_DAYS="1 4"` (Monday is 1) or `OYE_URGENT=5` for the service.

## Approving counts (since 27 December 2026)
A new count of zero goes live after the news check. Any other new count waits, and Telegram tells you how many. The site says only that the paper is being checked, so it does not hint at the number.

    python3 jobs/approve.py list                 who waits, with the paper to open
    python3 jobs/approve.py yes ID               it matches the paper
    python3 jobs/approve.py no ID                it does not: never publish this reading
    python3 jobs/approve.py yes-all punjab       go through a state one paper at a time, except convictions
    python3 jobs/approve.py history NAME         what was read, decided and published, and when

An approval is for one person, one exact count and one paper. If the same count is read from another paper, it asks again. The next daily run acts on it. Counts that were live before this rule stay as they are.
`python3 jobs/approve.py reviewed "mp|some-id"` puts today's date on that report card as "Last reviewed by a person".
`approvals.json` and `evidence.jsonl` stay on the GX10, beside `jobs/`. Back them up, with `releases.jsonl`, `staged/` and `affidavits/`: they are the record of who approved what.

## One person, two constituencies (since 27 December 2026)
The law lets one person stand in two seats at the same election, and no more. Each seat has its own sworn paper.
- The job pairs two filings when the full name and the party match, in one state or two. Telegram tells you once. Independents are not paired: their names repeat too often.
- If the two papers show different counts, both wait for you, even a zero. `approve.py list` marks them LOOK.
- The same name and party in three seats or more cannot be one person. It is reported and never linked.
- For past Lok Sabha elections, `scripts/people.mjs` does the same check at each build, and `scripts/check.py`, which runs at the end of each build, stops a release while two records share a name and nobody has decided. Decisions are in `data/people-links.json`.

## Election pauses (since 27 December 2026)
When the Election Commission announces the dates, add one pause for each state and phase:

    python3 jobs/election.py add punjab --end "2027-02-14 18:00"
    python3 jobs/election.py add uttar-pradesh --phase 1 --seats kairana,shamli --end "2027-02-10 18:00"

`--end` is when voting ends, India time (the date above is only an example). The pause covers the 48 hours before it. It holds new counts, court results and candidate lists for those seats, and sends them out afterwards. Pages already public do not change. Ask a lawyer whether the law needs more than this.
## Claude's desk (`desk.py`)

A private repository, `openyoureyes-desk`, so that nobody has to carry messages between the GX10 and Claude. It is off until `keys/desk` exists.
- After each run the GX10 writes `report.json` there: how the day ended, and the open questions that Claude may settle.
- A scheduled Claude task reads the reports, checks each question against the news, and writes `answers.json`. The next run uses the answers that pass the checks in `desk.py`.
- Claude may settle only a reported court result beside a count that is already live, with two newsrooms. Since 31 December 2026, on the owner's decision, that includes convictions and changes to a conviction. For a conviction the GX10 must be able to open both reports, and both must say so. New counts above zero still wait for a person. `guard.py` enforces this again.
- `evidence.jsonl` records these answers with `by: claude`. To switch it off, remove `keys/desk`. Questions then come to Telegram again.

**Releases made by hand:** the GX10 cannot stop a push to `master`. Add the same pause to `india-political-map/data/pauses.json`, with `state`, `start` and `end`. During it, Vercel builds the live site only for the daily job, or for a commit with `[correction]` in its message.
`python3 jobs/election.py pause "why"` stops all publishing at once. `resume` starts it again.

## Marking a record "Under review"
Edit `india-political-map/public/data/here/disputed.json` on GitHub. It is live a few minutes later, and the daily job never touches it:

    {"asof":"2027-01-03","p":{"mp|some-id":{"on":"2027-01-03","t":"The person says one case ended in 2025. We are checking the court record."}}}

Keys: `mp|ID`, `rs|NAME`, `mla|STATE|SEAT|NAME`, `mlc|STATE|NAME`, `f|STATE|SEAT|NAME|PARTY`. Remove the entry when you have decided, and add the correction to `india-political-map/lib/corrections.ts`.

## What stops a bad release (since 27 December 2026)
`npm run build` runs `scripts/verify.mjs` first and `scripts/check.py` last, on Vercel and on GitHub (`.github/workflows/checks.yml`). If either fails, the live site stays as it is. `verify.mjs` stops a release if:
- two pages show different totals or convictions for one MP elected in 2024
- a list of cases is shorter than the total and is not in `data/count-gaps.json`
- a punishment may mean custody and nobody has decided what to say (`data/custody.json`)
- a ward or village list holds a phone number, an ID number or an email address

`python3 jobs/test_run.py` rehearses the whole daily run with a pretend GitHub and website. GitHub runs it on every change.

**To make the checks compulsory:** the daily job already pushes to `master` only what GitHub has checked. After one good Monday or Thursday release, add the rule "Require status checks to pass" with the check `site` to the ruleset of `master`. An undo of a broken release would then have to be done in Vercel (Instant Rollback), because it goes to `master` without waiting.

## Installing a new version on the GX10
The GX10 runs its own copy of `jobs/`, on purpose: nobody who can change the public repository can change what runs there. Changes here do nothing until you install them. On the GX10, with the full commit id you have read:

    curl -fsSL https://raw.githubusercontent.com/apriyadarsh2/openyoureyes/COMMIT/jobs/gx10/install.sh | bash -s COMMIT

It tests the new version on that machine first, keeps the old one, and changes nothing if a test fails. Then run `python3 jobs/news.py selftest`.

## Every state (since 26 December 2026)
`states.py` reads the Chief Minister of each state from NeVA (the legislatures' own portal) and checks the name against a second state government site, and reads the councils of Bihar, Uttar Pradesh and Andhra Pradesh. If only NeVA answers, the last confirmed name stays: NeVA was months out of date for Karnataka. `districts.json` and `seatnotes.json` go with it. Seat borders are built once, on the Mac, by `pipeline/build_ac.py`.

## Wards, villages and council papers (since 26 December 2026)
- `towns.py` reads town ward members from each State Election Commission. Madhya Pradesh comes from `mp-towns.json`, which was read once from scanned gazettes: add a new by-election or an empty seat there and in `data/ward-updates.json`. `scanlist.py` reads a scanned list twice and keeps rows where both reads agree.
- `villages.py` collects village members from eGramSwaraj, three requests at a time, and can be stopped and resumed. `build_wards.py` turns both into `data/w` and `data/v`; the collection gate requires a response for at least 97% of expected panchayat codes. Empty lists and records that fail the quality checks can still leave gaps. See the site README for the separate LGD directory refresh.

## Filling gaps (since 31 December 2026)
`gaps.py run` goes on by itself for up to three days and publishes nothing. It asks eGramSwaraj which states it has member lists for this year and collects them with `villages.py`. It also notes where each State Election Commission keeps its town results, so that a collector can be written. Only page layouts, links and counts go to the desk, as `gaps.json`: no person's row. The daily job publishes a village list once the state is complete and passes the checks.

    systemd-run --user --unit=openyoureyes-gaps --collect -p Nice=10 -p MemoryMax=1500M -p WorkingDirectory=$HOME/ai-stack/openyoureyes -p StandardOutput=append:$HOME/ai-stack/openyoureyes/log/gaps.log -p StandardError=append:$HOME/ai-stack/openyoureyes/log/gaps.log python3 jobs/gaps.py run
    python3 jobs/gaps.py show                    how far it is
    systemctl --user stop openyoureyes-gaps      stop it. Started again, it goes on where it was

An older year's list is reported and not collected, because it names people who may have left office. `python3 jobs/test_gaps.py` rehearses it.

### Village lists
Panchayats type these lists in themselves, so `village_clean.py` leaves out filler ("abcd", "ward member"), officials, members marked as dead, and one name entered for four or more wards. In Gujarat most ward members carry an official's title; the title is dropped and the ward is shown.
A new state is **held back**, and Telegram tells you once, when over 20% of its posts do not look elected or over 10% of its names are filler. Look at the list, teach `village_clean.py` what is needed, then add the state to `SEEN` in `build_wards.py`.
- `mlc.py` reads council members' affidavits listed in `mlc_jobs.json`. A count is used only if two reads agree, the list of cases matches, and the member's own name is on the paper. `council.json` holds the Karnataka and Maharashtra members. Put a key in `mlc_hold.json` to withhold a reading found wrong by eye.
