# OpenYourEyes

India's political record as a fast static website. Next.js 16, no server, no database, no API keys.

## Run it

    npm install
    npm run dev        # http://localhost:3000

## Publish it

    npm run build      # writes the finished site to out/

Upload `out/` to any static host. On Netlify, `netlify.toml` already does this.
On other hosts, set `URL=https://your-domain` when you build so link previews work.

## Where things are

| Folder | What it holds |
| --- | --- |
| `app/` | One folder per page |
| `components/` | The eye, map, charts, search and tables |
| `data/` | JSON read at build time to make the pages |
| `public/data/` | Small JSON files the browser loads for the eye, map and search |
| `etl/` | First version of the data scripts. The current ones are in `../pipeline/` |
| `scripts/trim.mjs` | Deletes router files the static site never requests |

## Rebuild the data

The scripts in `etl/` expect the OpenYourEyes `data` folder beside them and text extracted from the PDFs in `txt/`.
Paths at the top of each script point to the machine they were written on, so change them first.
Order: `parse_ge`, `mps`, `mps2`, `build2`, `build3`, `geo.mjs`, `tidy`.

## Rules the site follows

- Every number names its source. Checks and known gaps are listed on `/sources/`.
- "Declared case", never "criminal". A declared case is not a conviction.
- A conviction that a court has set aside, paused or put on hold goes in `data/court.json`, from the court record or the sworn affidavit. `scripts/check.py` fails if its label goes missing.
- A result reported in the news goes beside the count (`public/data/here/news.json`), never into it. `jobs/news.py` adds it when two separate newsrooms agree. Anything less waits for a person.
- Case counts say which year they were sworn in. Say "declared a case", not "faces charges".
- No scores. Lists may be sorted by plain counts.
- A person approves anything that puts a name next to a crime.
- TCPD data is not used, because of its licence.
