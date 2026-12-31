# OpenYourEyes

India's political record as a fast static website. Next.js 16, no server, no database, no API keys.

## Run it

    npm install
    npm run dev        # http://localhost:3000

## Publish it

    npm run build      # writes the finished site to out/

The site runs on Vercel, with `india-political-map` as the root directory. `vercel.json` holds the build, the headers and the redirects.
To build for another address, set `SITE_URL=https://your-domain`.
The private form needs two settings in the Vercel project: `RESEND_API_KEY`, and `CONTACT_TO`, the inbox that receives the messages. Without them it tells people that the message was not sent.

## Where things are

| Folder | What it holds |
| --- | --- |
| `app/` | One folder per page |
| `components/` | The eye, map, charts, search and tables |
| `data/` | JSON read at build time to make the pages |
| `public/data/` | Small JSON files the browser loads for the eye, map and search |
| `etl/` | First version of the data scripts. The current ones are in `../pipeline/` |
| `scripts/trim.mjs` | Deletes router files the static site never requests |
| `scripts/seats.mjs` | Writes `public/data/current.json` before each build: who holds each changed seat now. Search, MLAs, My area, the seat pages and the directory all read it |
| `scripts/search-index.mjs` | Writes the search list before each build, from `data/people.json` |
| `scripts/sitemap.mjs` | Writes the sitemaps before each build, from the data |
| `scripts/share.mjs` | Draws the share pictures before each build. Finished ones are reused |
| `scripts/pictures.mjs` | Stops a build if a page names a share picture that would not be served |
| `scripts/live.mjs` | Checks the live site after each release and once a day. If something is broken, `../.github/workflows/live-check.yml` opens an issue |
| `lib/site.ts` | The publisher's name, email and policy date, used by every policy page |
| `lib/corrections.ts` | The public list of corrections |
| `api/correction.mjs` | Receives the private form and emails it. Stores nothing |
| `scripts/skip-build.sh` | Tells Vercel not to build a commit marked `[skip publish]`, or a side branch unless its commit message has `[preview]`. Kept builds count towards the 10 GB of the free plan |

## Messages from the form

The privacy page makes a promise, and a person has to keep it in the `CONTACT_TO` inbox. Resend deletes its own copy after 30 days.

| What | Delete |
| --- | --- |
| Attached documents | once decided |
| The message, name and email address | 12 months after the decision |
| The short record: reference, page, decision, reason, date. No name or email address | after 36 months |
| Private facts sent by mistake | at once |

Keep what a legal dispute needs until it ends.

## Refresh the local directory

The snapshot in `data/directory/` is pinned. Each build runs `scripts/directory.mjs`, checks every part and regenerates the state tables, seat exceptions, lists and lookup files under `public/data/places/`. Member lists are matched again on each release. A new member file does not change the date of the LGD snapshot.

To refresh, review the dated [LGD archive](https://ramseraph.github.io/opendata/lgd/) metadata and set the generation, observation date and metadata SHA-256 in `jobs/places.py`. From the repository root run `python3 jobs/places.py /tmp/oye-lgd` with DuckDB 2.0.1 in an isolated Python 3.12 environment. Review exceptions, orphan codes, dates in the pages, and the manifest before replacing the pinned files. Remove superseded parts. Build and compare the generated `coverage.csv`. The raw source reports stay outside the site.

Election lists keep their own labels. Review the dated sources in `data/ward-sources.json`, `data/chennai.json` and `data/assembly-sources.json` when refreshing them. The parliamentary labels in `data/eci-2024.json` are keyed by stable historical IDs. Check them against the ECI gazette before changing numbers or historical URLs.

A town list whose name is spelled or written differently is linked in `data/town-aliases.json`, with the reason. Lists under `open` fit more than one place, or none. Do not guess them. By-election winners in wards go in `data/ward-updates.json`.

## Rebuild the data

The scripts in `etl/` expect the OpenYourEyes `data` folder beside them and text extracted from the PDFs in `txt/`.
Paths at the top of each script point to the machine they were written on, so change them first.
Order: `parse_ge`, `mps`, `mps2`, `build2`, `build3`, `geo.mjs`, `tidy`.

## Rules the site follows

- Every number names its source. Checks and known gaps are listed on `/sources/`.
- "Declared case", never "criminal". A declared case is not a conviction.
- A conviction that a court has set aside, paused or put on hold goes in `data/court.json`, from the court record or the sworn affidavit. `scripts/check.py` fails if its label goes missing.
- A result reported in the news goes beside the count (`public/data/here/news.json`), never into it. `jobs/news.py` adds it when two separate newsrooms agree that a case ended. Anything less, and any conviction or change to one, waits for a person or for Claude (`jobs/desk.py`).
- Case counts say which year they were sworn in. Say "declared a case", not "faces charges".
- Neutral words on report cards, tables and comparisons. The home page may speak plainly, but must be true and show its source.
- Count seats when ADR counts seats, and say so.
- Never put cases, convictions or money in the structured data (`components/Ld.tsx`).
- When an MLA or MP dies, resigns, is disqualified or a court changes a result, add a line with a date and a link to `data/seat-status.json`. The assembly’s own site wins over that line, and the build says when a line can go.
- A count we do not hold is `null`, and pages say “Not in our source” (`lib/count.ts`). Never show it as zero or “none declared”.
- Rate no person and rank no party. Never split case counts by party. `data/union.json` holds the promises: the share fulfilled is a plain count, shown only for a manifesto we read in full.
- `data/record.json` holds the yearly series, the Prime Ministers’ terms and the scams. No averages for each government.
- A person approves every case count above zero: `jobs/approve.py`. Reported convictions may be settled by Claude, with two newsrooms: `jobs/desk.py`.
- TCPD data is not used, because of its licence.
