# drsagarkolhe.com — site source

Plain HTML/CSS/JS. No build step, no framework, no npm dependency to run or edit this site — everything in this folder is exactly what gets deployed.

```
index.html          the main page
about.html, contact.html, terms.html   inner pages, linked from every footer
css/style.css        all styles (design tokens at the top)
js/main.js            mobile menu + analytics click tracking
js/webmcp.js          tools for AI agents running in the visitor's browser (WebMCP)
img/                   hero photo, OG image, app icons
favicon.svg / .ico, apple-touch-icon.png, site.webmanifest
robots.txt, sitemap.xml
llms.txt, index.md     summary + Markdown copy of the homepage, for AI agents
.htaccess             Hostinger server config (see Deployment)
```

## Previewing locally

Icons are inlined directly in `index.html`, so double-clicking the file and opening it in a browser works. But the Google Maps embeds and any future fetch-based features need a real server, so prefer this over plain file-opening:

```
python -m http.server 8000
```

then open `http://localhost:8000`. (Any static server works — `npx serve` is a fine alternative if you have Node installed.)

Links to the inner pages use clean addresses (`/about`, `/contact`, `/terms`), which only the live server's `.htaccess` understands. With `python -m http.server`, open them as `/about.html` etc. instead; `npx serve` handles clean addresses on its own. Nothing in `.htaccess` (redirects, Markdown for agents, Link header) runs locally — check those on the live site after pushing.

## Editing content

Everything is in `index.html`, split into clearly commented `<section>` blocks in page order (header → hero → about → services → trust strip → locations → testimonials → FAQ → footer → mobile sticky bar). Open the file, search for the section you want (e.g. `id="faq"`), and edit the text directly. No template syntax — it's just HTML.

### Placeholder content to replace before you consider the site "final"

These are intentionally left as honest placeholders rather than invented — search `index.html` for each:

- **Hero photo** (`img/hero-portrait.jpg` / `.jpg`/`.webp`) — currently the existing photo from the old site, re-cropped and upscaled. Swap for a proper professional portrait when available (see image rule below).
- **About section pull-quote** — marked "Placeholder quote — replace with Dr. Kolhe's own words."
- **Trust strip "Years in Practice" badge** — currently shows "Ask us — details coming soon."
- **Testimonials section** — no fake reviews were added on purpose. Real ones can go directly into `#testimonials` as more `.card` blocks once collected.
- **Location addresses** — only "Kudal, Maharashtra" / "Sawantwadi, Maharashtra" are on record; exact street address + PIN code for both clinics should be added to the location cards and to the JSON-LD block in `<head>` once confirmed.
- **LinkedIn** — icon markup exists but is commented out in the footer (search `LINKEDIN_URL_HERE`) because no verified profile URL was available. Uncomment and fill in once you have it.
- **More profile links for AI agents and Google (`sameAs`)** — the Google Business Profile is already listed in the `"sameAs"` array of the Physician node in `index.html`'s JSON-LD. Add other real profile URLs there as they're confirmed (Practo, LinkedIn, hospital pages).
- **Terms & privacy page** — `terms.html` was written from what the site actually does, but it has not been reviewed by a lawyer (search `LEGAL_REVIEW`). Get it checked, and bump its "Last updated" date whenever it changes.

### Pages and files that repeat homepage facts

Phone numbers, email, clinic hours and the FAQ are repeated in `about.html`, `contact.html`, `terms.html`, `index.md` and `llms.txt`. When a fact changes, use find-in-files across the whole folder. `index.md` is the Markdown copy AI agents read, so keep it matching `index.html`. `js/webmcp.js` needs no edits: it reads the JSON-LD block in `index.html`.

### Image publishing rule

The old Wix site loaded ~1MB across 115 requests for one simple page. To keep the new site fast, **manually resize and compress every image before adding it** — there's no build tool doing this automatically:

- Portraits/content photos: resize to their real display width (≈800px for the hero) before saving; keep both a `.jpg` and `.webp` version under ~150KB each.
- Any new Open Graph image: exactly 1200×630px, under ~300KB.
- Always set explicit `width`/`height` attributes on new `<img>` tags, and add `loading="lazy"` for anything below the fold.

## Analytics setup (Google Search Console + GA4)

GA4 is live; Search Console is still a placeholder.

1. **Search Console**: go to [search.google.com/search-console](https://search.google.com/search-console), add `drsagarkolhe.com` as a property, choose the "HTML tag" verification method, and copy the code it gives you into the `<meta name="google-site-verification" content="...">` tag near the top of `<head>` in `index.html`. Once the site is live, submit `sitemap.xml` from within Search Console.
2. **GA4** (done): the site reports to Measurement ID `G-115DKGYJL8`. It appears twice near the bottom of `<head>` (the `<script src=...>` URL and the `gtag('config', ...)` call) in **every** `.html` file: `index.html`, `about.html`, `contact.html` and `terms.html`. If the property ever changes, replace it in all eight places. In GA4 Admin, register `method` and `location` as event-scoped custom dimensions and mark `contact_click` as a key event, so the button clicks can be broken down in reports.
3. Once both are wired up, every Call/WhatsApp button click across the site (header, hero, service cards, locations, footer, mobile sticky bar) automatically reports a `contact_click` GA4 event with which method and which section it came from — that's what answers "which part of the site actually drives contact attempts," not just raw pageviews.

## Adding pages later

The site intentionally started as a single page, but section `id`s already anticipate a future page-per-topic split:

| Section `id` today | Future file |
|---|---|
| `#about` | `about.html` |
| `#service-kidney-stones` | `services/kidney-stones.html` |
| `#service-prostate-enlargement` | `services/enlarged-prostate-turp.html` |
| `#service-urethral-stricture` | `services/urethral-stricture.html` |
| `#service-urologic-cancers` | `services/urologic-cancers.html` |
| `#service-mens-health-infertility` | `services/mens-sexual-health-infertility.html` |
| `#testimonials` | `testimonials.html` |
| `#faq` | `faq.html` |

When that day comes: copy everything between the `<!-- ===== SITE HEADER ===== -->` / `<!-- ===== END SITE HEADER ===== -->` markers (and the matching footer block) into the new file, cut the relevant section's HTML out of `index.html` into it, change that nav link from `#services` to a root-relative `/services/` style path, and add one `<url>` entry to `sitemap.xml`. No redesign needed — `css/style.css` and `js/main.js` are already referenced root-relatively and contain nothing homepage-specific.

**Maintenance note:** with no templating, things that appear in multiple places (phone numbers, hours) must be hand-edited everywhere they appear if they ever change. At today's single-page size that's one file; keep this in mind if/when the site grows to many pages — use your editor's find-and-replace-across-files feature.

## Deployment

The live site is on **Hostinger** web hosting, deployed from this GitHub repo: pushing to `main` updates https://drsagarkolhe.com within a few minutes.

The one Hostinger-specific file is **`.htaccess`**, which the server reads on every request. It:
- redirects `www.drsagarkolhe.com` to `https://drsagarkolhe.com/`;
- serves `about.html` at `/about` (same for contact and terms) and redirects the `.html` addresses there;
- returns `index.md` instead of the homepage when an AI agent asks for Markdown (`Accept: text/markdown`), while browsers still get `index.html`;
- adds a `Link` header on the homepage pointing at `index.md` and `llms.txt`;
- blocks `CLAUDE.md`, `README.md` and `.claude/`, which are repo notes, not site pages.

**A typo in `.htaccess` makes the whole site return an error (HTTP 500).** After any change to it, push and check the live site straight away; if it's broken, revert the commit and push again.

To check after deploying (PowerShell — note `curl.exe`, not `curl`):

```
curl.exe -sI https://drsagarkolhe.com/
curl.exe -s -H "Accept: text/markdown" https://drsagarkolhe.com/
curl.exe -sI https://drsagarkolhe.com/about
```

The first should include a `Link:` line, the second should print Markdown, the third should return `200`.
