# Flora Huang (黄湘影)

Bilingual personal site for Flora Huang, AI product manager in Guangzhou. English first, with a 简体中文 toggle. The page is plain HTML, CSS, and a small script. There is no build step and no backend, so it can be deployed as a [Render static site](https://render.com/docs/static-sites) with the publish directory set to the repository root.

The employer is unnamed on purpose. English copy says “a major Chinese state-owned bank”. Chinese copy says 「某国有大行」. Do not add an employer name, internal system names, a product brand for the wealth assistant, customer data, or figures that are not in the source files.

## Preview locally

From the repository root:

```bash
python3 -m http.server 47321 --bind 127.0.0.1
```

Open http://127.0.0.1:47321/

Serve the folder over HTTP. Opening `index.html` as a `file://` URL will not load `data/geo_audit.json`, and the case-study charts will show an error instead of the table.

The language toggle stores `en` or `zh` in `localStorage` under `flora-lang`. The theme toggle stores `light` or `dark` under `flora-theme`. With no saved choice, the page opens dark.

The portrait is `images/portrait.jpg`, with WebP and AVIF alongside it. The hero `picture` element chooses the format.

Wording held back for confirmation: bank technology is "over a decade", not a specific year count. Languages are "Mandarin and Cantonese; English (professional working); Japanese JLPT N2."

## Sources

Ideas only. No template or skill source was copied into the page.

- [anthropics/skills](https://github.com/anthropics/skills) `skills/frontend-design` (Apache-2.0): a distinct palette and type choice, one load motion, reduced motion, and sentence-case labels. About 205,000 stars on the repo as of December 2026.
- [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills): a catalog of agent skills, including frontend and SEO entries. About 81,000 stars.
- [Cited-io/ai-seo-geo-checklist](https://github.com/Cited-io/ai-seo-geo-checklist) (MIT): answer-first copy, entity `sameAs`, JSON-LD that matches the visible text, crawler access, and an honest note that `llms.txt` is optional.
- [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) (MIT): GEO alongside technical SEO, and the same caution on `llms.txt`. About 35,000 stars.
- [RyanFitzgerald/devportfolio](https://github.com/ryanfitzgerald/devportfolio) (MIT): a single-page portfolio that leads with the person, then work, skills, and education. About 5,000 stars. Layout idea only.
- [once-ui-system/magic-portfolio](https://github.com/once-ui-system/magic-portfolio) (CC BY-NC 4.0): case-study-led portfolios. No code was taken from it.
- Instrument Sans and Instrument Serif, SIL Open Font License 1.1. The license is in `fonts/OFL.txt`.

## Update the Macau GEO audit

The share-of-voice chart, the table, and the Wynn headline figures are rendered from [`data/geo_audit.json`](data/geo_audit.json). Edit that file and reload.

`"is_example"` is `false`. The page does not show an example-data banner. Keep it `false` for this reading.

The opening paragraphs in `index.html`, the FAQ, and `llms.txt` repeat the same figures so the page still reads without JavaScript. If you change a number in the JSON, change those sentences too.

### Fields

| Field | Meaning |
| --- | --- |
| `is_example` | `false` for this audit. |
| `study` | Date, assistant (`ChatGPT`), `session: "logged_out"`, `runs: 1`. |
| `methodology` | 12 questions asked, 10 generic questions in the scores, engines not tested. |
| `headline` | Wynn on the 10 generic questions: mention rate, the English and Chinese split, top-pick rate, average position. Rates are 0–100. `2.25` is the mean rank (1 means first). |
| `share_of_voice[]` | `mentions` out of `of` (10). `subject: true` marks Wynn, the group this note is about. |
| `gap` | The English family, spa, and shopping gap, in `en` and `zh`. |
| `fact_checks[]` | Optional. The page shows a claim only when its `status` is `verified`, `accurate`, `correct`, or `supported`. Items marked `unverifiable` are not shown as facts. |

The methodology and limitations in `index.html` are part of the page, not only the JSON.

The Dataset `contentUrl` in the JSON-LD block is `https://flora-huang.onrender.com/data/geo_audit.json`.

## Deploy on Render

Publish directory: the repository root (`.` ).

Static sites are served from Render’s CDN. They do not run a server. This repo has no install step. Render’s static-site docs describe optional dependency detection; `SKIP_INSTALL_DEPS=true` turns that off. Bandwidth and pipeline minutes count against the workspace’s included amounts ([static sites](https://render.com/docs/static-sites)).

### Dashboard

1. In the Render Dashboard, choose **New → Static Site** and connect the Git repository.
2. Branch: the branch you want to publish.
3. **Build command:** `true`  
   There is nothing to compile. Render still expects the build command to be a string; `true` is a no-op (the same pattern Render’s blueprint spec uses when a command must be present and do nothing).
4. **Publish directory:** `.`
5. Add an environment variable: `SKIP_INSTALL_DEPS` = `true`.
6. Deploy.

Do not add a catch-all rewrite to `index.html`. A rewrite of `/*` would swallow `data/geo_audit.json`, the stylesheet, the script, and `llms.txt`.

Unknown paths are served from `404.html` with status 404. That file links styles and the icon from the site root (`/styles.css`, `/favicon.svg`) so they still load when the browser address is not `/`.

`render.yaml` in the repo root describes the same static site (`runtime: static`, `staticPublishPath: .`, build command `true`, `SKIP_INSTALL_DEPS`, and a few response headers). Creating a Blueprint from that file is the other way to stand the site up. Blueprint sync reads the file from the Git remote, so commit and push before syncing.

### After the first deploy

Replace the host in these two places, or crawlers will not see a real sitemap:

- `sitemap.xml` — the `<loc>` URL
- `robots.txt` — uncomment the `Sitemap:` line and use the same origin

Canonical, Open Graph, sitemap, robots, and JSON-LD already use `https://flora-huang.onrender.com/`.

The page already includes semantic headings, a Person / Article / Dataset / FAQPage JSON-LD graph, Open Graph tags, `llms.txt`, `robots.txt`, and `sitemap.xml`.

## Files

| File | Role |
| --- | --- |
| `index.html` | The page, both languages, and structured data |
| `404.html` | Bilingual not-found page for unknown paths. Not listed in the sitemap. |
| `styles.css` | Layout |
| `main.js` | Language toggle, theme toggle, and the audit chart |
| `data/geo_audit.json` | GEO case-study numbers |
| `llms.txt` | Short summary for language models |
| `robots.txt` | Crawler rules |
| `sitemap.xml` | Sitemap (set the real URL before relying on it) |
| `favicon.svg` | Icon |
| `render.yaml` | Render static-site blueprint |
