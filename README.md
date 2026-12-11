# Project Henry — Henry Muli Muthini

Project Henry is a static HTML, CSS and JavaScript website hosted on **Cloudflare Pages**.

## Main pages
- `index.html` — main interactive Project Henry hub.
- `portfolio.html` — portfolio, clickable work-history tabs and CV download.
- `radio.html` — radio hub.
- `media.html` — movies and series catalogue.
- `games.html` — browser games hub.
- `music/index.html` and `music.html` — music search/player experiences.
- `admin/index.html` — Watchtower analytics dashboard.
- `revision.html` — Revision Library interface for course-filtered full-text search across indexed passages.

## Deployment
The production site is `https://henrymuli.pages.dev`. Cloudflare Pages deploys the static project from the GitHub `main` branch. Keep experimental changes on feature branches and merge them through pull requests.

Cloudflare Pages Functions live under `functions/`; they provide the Watchtower tracking/data endpoints and radio-stream proxy. The legacy `netlify/` directory and `netlify.toml` are retained for reference and are not used by the Cloudflare Pages deployment.

## Key files
- `Henry_Muli_2026_CV.pdf` — portfolio CV download target.
- `slogo.png`, `sphoto.png`, `desktopicon.ico` — site branding and imagery.
- `site.webmanifest`, `desktop.webmanifest`, `sw.js` — install and offline-cache support.
- `schema.sql` — Watchtower D1 schema.
- `functions/watchtower-track.js` and `functions/watchtower-data.js` — Watchtower event collection and protected analytics endpoint.
- `functions/api/radio-stream.js` — allow-listed radio stream proxy.
- `functions/api/revision-search.js` — D1 FTS5 passage search and course listing.
- `functions/api/revision-file.js` — serves original revision documents from R2.

## Cloudflare configuration
Configure the Pages D1 bindings as `WATCHTOWER_DB` and `REVISION_DB`. Bind the existing revision R2 bucket as `REVISION_FILES`. Set `WATCHTOWER_PASSWORD` for the protected Watchtower endpoint. The Revision Library uses the existing `documents`, `document_courses`, `passages` and `passages_fts` tables; do not recreate or re-import them.

## Contact and social links
The portfolio contains contact actions and social-link placeholders where a verified destination has not been supplied. Update those in the page/source only when the correct destination is known.


## Revision Library
The Revision Library is served on the same Pages domain at `/revision.html`. It uses the Pages Functions endpoints `/api/revision-search` and `/api/revision-file`. Required bindings: D1 database `REVISION_DB` pointing to `project-henry-revision-db`, and R2 bucket `REVISION_FILES` pointing to `project-henry-revision-files` (confirm the exact bucket name in Cloudflare before binding). No AI provider or separate AI Worker is used by this feature.
