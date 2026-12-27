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
| `scripts/search-index.mjs` | Writes the search list before each build, from `data/people.json` |
| `scripts/sitemap.mjs` | Writes the sitemaps before each build, from the data |
| `scripts/share.mjs` | Draws the share pictures before each build. Finished ones are reused |
| `scripts/pictures.mjs` | Stops a build if a page names a share picture that would not be served |
| `scripts/live.mjs` | Checks the live site after each release and once a day. If something is broken, `../.github/workflows/live-check.yml` opens an issue |
| `lib/site.ts` | The publisher's name, email and policy date, used by every policy page |
| `lib/corrections.ts` | The public list of corrections |
| `api/correction.mjs` | Receives the private form and emails it. Stores nothing |
| `scripts/skip-build.sh` | Tells Vercel not to build a commit marked `[skip publish]` |

## Messages from the form

The privacy page makes a promise, and a person has to keep it in the `CONTACT_TO` inbox. Resend deletes its own copy after 30 days.

| What | Delete |
| --- | --- |
| Attached documents | once decided |
| The message, name and email address | 12 months after the decision |
| The short record: reference, page, decision, reason, date. No name or email address | after 36 months |
| Private facts sent by mistake | at once |

Keep what a legal dispute needs until it ends.

## Rebuild the data

The scripts in `etl/` expect the OpenYourEyes `data` folder beside them and text extracted from the PDFs in `txt/`.
Paths at the top of each script point to the machine they were written on, so change them first.
Order: `parse_ge`, `mps`, `mps2`, `build2`, `build3`, `geo.mjs`, `tidy`.

## Rules the site follows

- Every number names its source. Checks and known gaps are listed on `/sources/`.
- "Declared case", never "criminal". A declared case is not a conviction.
- A conviction that a court has set aside, paused or put on hold goes in `data/court.json`, from the court record or the sworn affidavit. `scripts/check.py` fails if its label goes missing.
- A result reported in the news goes beside the count (`public/data/here/news.json`), never into it. `jobs/news.py` adds it when two separate newsrooms agree that a case ended. A change to a conviction always waits for a person. Anything less waits for a person.
- Case counts say which year they were sworn in. Say "declared a case", not "faces charges".
- Neutral words on report cards, tables and comparisons. The home page may speak plainly, but must be true and show its source.
- Count seats when ADR counts seats, and say so.
- Never put cases, convictions or money in the structured data (`components/Ld.tsx`).
- No scores. Lists may be sorted by plain counts.
- A person approves anything that puts a name next to a crime: `jobs/approve.py`.
- TCPD data is not used, because of its licence.
