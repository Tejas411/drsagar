# CLAUDE.md — drsagarkolhe.com

Architectural reference for this project. Read this before making changes so edits
stay consistent with how the site is actually built — this is a hand-authored static
site with no build step, so consistency has to come from following the existing
patterns, not from tooling enforcing them.

## What this project is

A marketing/info site for Dr. Sagar Kolhe (consultant urologist & andrologist,
Kudal & Sawantwadi, Sindhudurg): one main page plus small About, Contact and Terms
pages. Plain HTML/CSS/JS. No framework, no bundler, no package.json, no build step —
what's in this folder is exactly what gets deployed. The live site is on **Hostinger**
web hosting (LiteSpeed behind Hostinger's CDN); pushes to `main` go live within
minutes. The only host-specific file is `.htaccess`.

## File map

```
index.html          the main page — almost all content lives here, in commented <section> blocks
about.html           bio, education, conditions treated (copy of #about + extras)
contact.html         phone/WhatsApp/email + copies of both location cards
terms.html           terms of use, medical disclaimer, privacy (LEGAL_REVIEW pending)
css/style.css        all styles; design tokens declared at the top under :root
js/main.js           ~40 lines: mobile nav toggle, footer year, GA4 click tracking
js/webmcp.js         WebMCP tools for in-browser AI agents (homepage only), see below
img/                 hero portrait (.jpg + .webp), OG image, app icons
favicon.svg / .ico, apple-touch-icon.png, site.webmanifest
robots.txt           includes the Content-Signal line (search=yes, ai-input=yes, ai-train=no)
sitemap.xml          clean URLs (/about, /contact, /terms), served by .htaccess rewrites
llms.txt             agent-facing site summary + links to key pages
index.md             Markdown copy of the homepage, served to agents (see "Agent readiness")
.htaccess            Hostinger server config: www->apex, clean URLs, Markdown negotiation,
                     Link header, .md content type, blocks CLAUDE.md/README.md/.claude/
README.md            editing/deployment instructions for a human maintainer
```

There is intentionally no templating engine, no includes, no CMS. Everything that
appears in more than one place (phone numbers, hours, doctor name) is duplicated by
hand across the `.html` files, `index.md` and `llms.txt` — see "Duplication points"
below before editing shared facts.

## Page structure (index.html)

Sections appear in this order, each wrapped in `<!-- ===== NAME ===== -->` /
`<!-- ===== END NAME ===== -->` comments (header/footer) or just a section-opening
comment (everything else). Find a section by searching its `id`:

| Order | `id` | Content |
|---|---|---|
| 1 | site header (no id, `class="site-header"`) | Brand name/credentials, primary nav, header Call/WhatsApp CTAs, mobile nav drawer |
| 2 | `#hero` (via `<main id="main">`) | Tagline, H1, credentials, bio, CTAs, credibility strip, portrait |
| 3 | `#about` | Long bio, education timeline, languages |
| 4 | `#services` | Service cards, each with its own `id` (e.g. `#service-kidney-stones`) — anticipates a future page-per-service split, see README |
| 5 | trust strip (no id) | 4 short credibility badges |
| 6 | `#locations` | One `.location-card` per clinic: address, phone, hours, Call + Get Directions buttons, embedded Google Maps iframe |
| 7 | `#testimonials` | Real quotes only (see "No fabricated content" below) |
| 8 | `#faq` | `<details>/<summary>` accordion; content must exactly mirror the FAQPage JSON-LD in `<head>` |
| 9 | site footer / `#contact` | Name, contact, hours recap, socials; `.footer__links` row linking About / Contact / Terms |
| 10 | mobile sticky bar (no id) | Persistent Call/WhatsApp bar, mobile only |

The inner pages (`about.html`, `contact.html`, `terms.html`) carry identical copies
of the icon sprite, site header, site footer and sticky bar, with header links
rewritten to `/#services`, `/about` etc. and the brand linking to `/`. Each
opens with a `.page-intro` band; `terms.html` uses a `.prose` column. Links to inner
pages always use the clean form (`/about`, `/contact`, `/terms`), never `.html`:
`.htaccess` serves `about.html` at `/about` and 301-redirects `/about.html` there.

An inlined SVG `<symbol>` sprite sits right after `<body>` (before the skip link).
All icons throughout the page reference it via `<svg class="icon"><use href="#icon-NAME"></use></svg>` — never inline a new one-off SVG; add a new `<symbol>` to the sprite instead so it stays reusable and stroke/fill styling stays consistent via `.icon` CSS.

## Design system (css/style.css)

Design tokens live under `:root` at the very top of the file, grouped by category
(Color, Type, Spacing, Radius/shadow, Layout). The stylesheet has a numbered section
map in its header comment (1. Design tokens … 15. Responsive tweaks) — when adding
new CSS, find the matching numbered section rather than appending to the bottom.

Key conventions:
- **8px spacing grid**: use `--space-1` through `--space-9`, never a raw px/rem value for spacing.
- **Color via tokens only**: `--navy-900/700/500/100`, `--teal-600/700`, `--whatsapp-green(-dark)`, `--color-bg/surface/text/text-muted/border`. Don't hardcode hex values in component rules.
- **`.container`** caps width at `--container-max` (1200px) with responsive inline padding — wrap new top-level section content in it.
- **`.card`** is the base surface for services/locations/testimonials — reuse it (with a modifier class like `.service-card`) rather than writing a new box style.
- **Buttons**: `.btn` base + variant (`.btn-call`, `.btn-whatsapp`, `.btn-outline`) + optional size (`.btn-sm`, `.btn-block`). Every Call/WhatsApp button everywhere on the page uses these two variants consistently — don't introduce a third CTA color.
- Respects `prefers-reduced-motion`; `:focus-visible` has an explicit outline — preserve both when touching interactive elements.

## JavaScript (js/main.js)

Single IIFE, three responsibilities only: mobile nav open/close, footer year
auto-fill, and GA4 `contact_click` event tracking. It is intentionally generic — any
element anywhere on the page with `data-analytics="contact_click"` automatically gets
tracked, reading `data-method` (`call`/`whatsapp`) and `data-loc` (which section, e.g.
`header`, `hero`, `location_kudal`, `footer`, `sticky_bar`) off the element.

**When adding a new Call/WhatsApp button, always add these three attributes** so it's
tracked automatically — no JS changes needed:
```html
data-analytics="contact_click" data-method="call|whatsapp" data-loc="<short_section_name>"
```

## Structured data (JSON-LD, in `<head>`)

One `@graph` with: a `Physician` (typed `["Physician", "LocalBusiness"]` so agents
that don't resolve schema.org subtypes still find a business node, with address,
contactPoint, credentials and `availableService`), one `MedicalClinic` per physical
location (cross-linked to the physician via `@id`), a `WebSite`, and a `FAQPage`.
Inner pages carry a small `AboutPage`/`ContactPage`/`WebPage` node pointing back at
`#physician` and `#website`. Hard rules:
1. The `FAQPage` `mainEntity` list must stay in sync with the visible `#faq` section — every `<details>` should have a matching `Question`/`acceptedAnswer` pair, verbatim.
2. Re-validate at https://search.google.com/test/rich-results after any edit to this block.
3. `sameAs` on the Physician node holds only verified profiles (currently the Google Business Profile, as a `maps?cid=` link). Never add a guessed URL.
4. `js/webmcp.js` reads this block at runtime (physician, clinics, hours, FAQ), so its shape matters: keep the `@type` names and property names it reads.

## Agent readiness

- **WebMCP** (`js/webmcp.js`, loaded only by `index.html`): registers five read-only tools via `navigator.modelContext.registerTool()` — `get_doctor_profile`, `get_clinic_locations`, `get_contact_options`, `get_faq`, `create_whatsapp_booking_link` (builds a link; sends nothing). All data comes from the JSON-LD, so there is nothing to update here when facts change. No-ops in browsers without WebMCP. It is deliberately separate from `main.js`.
- **Markdown**: `.htaccess` rewrites `/` to `index.md` when the `Accept` header lists `text/markdown` first (or asks for Markdown but not HTML), and adds a `Link` header plus `Vary: Accept` on the homepage. A syntax error in `.htaccess` returns HTTP 500 for the whole site, so check the live site after every edit to it.
- **MCP Server Card** (`/.well-known/mcp/server-card.json`): intentionally not published — there is no MCP server, and a card must point at a real endpoint.

## Analytics wiring

GA4 (`gtag.js`) and Search Console verification are both wired with placeholder IDs
(`G-XXXXXXXXXX`, `REPLACE_WITH_YOUR_SEARCH_CONSOLE_CODE`) — check `index.html` `<head>`
before assuming analytics are live. The GA snippet is copied into every `.html` file;
the Search Console tag is on `index.html` only. See README.md "Analytics setup" for the exact
activation steps; don't remove the placeholders, they're intentional until a human
completes setup.

## Duplication points — edit everywhere or not at all

No templating means these appear multiple times across `index.html`, `about.html`,
`contact.html`, `terms.html`, `index.md` and `llms.txt`, and must be hand-edited in
every location if they change:

- Phone number (`+918208287344`), email, and WhatsApp deep link (`https://wa.me/918208287344?text=...`) — appear in header, mobile nav, hero, footer, mobile sticky bar, and per-location cards (separate numbers for Kudal/Sawantwadi clinics) on every page, plus `index.md`, `llms.txt` and the JSON-LD.
- Doctor name and credentials.
- Clinic hours — appear in the `#locations` cards, the footer "Clinic Hours" column, the JSON-LD `openingHoursSpecification`, `contact.html`'s location cards, `about.html`'s "Where he consults", `index.md` and `llms.txt`.
- Homepage text (bio, services, FAQ) — mirrored in `index.md`; the bio is also in `about.html`.
- Header/footer/sprite markup — copied into all four `.html` files.

When asked to update a phone number, hours, or name, grep the whole project for every
occurrence rather than trusting a single edit (`js/webmcp.js` needs no edit: it reads the JSON-LD).

## No fabricated content

This project has a strict rule (stated in README.md too): **placeholders must be
honest, not invented.** Do not write fake testimonials, guessed addresses, invented
years-in-practice numbers, or made-up quotes. If a fact isn't confirmed, leave a
visible, findable placeholder (e.g. "Ask us — details coming soon", or an HTML
comment like `LINKEDIN_URL_HERE`) rather than filling the gap with something
plausible-sounding.

## Images

No image pipeline — every image must be manually resized/compressed before adding:
- Content photos: resize to real display width (~800px for hero), keep both `.jpg` and `.webp` under ~150KB.
- OG image: exactly 1200×630px, under ~300KB.
- Always set explicit `width`/`height` on `<img>`; add `loading="lazy"` below the fold.

## Future multi-page split (partly done)

`about.html`, `contact.html` and `terms.html` exist, but the homepage keeps its own
`#about` and contact content too. Service section `id`s (`#service-kidney-stones`, etc.) and testimonials/FAQ already
anticipate a future page-per-topic split — see the table in README.md "Adding pages
later." If asked to split a section into its own page: copy the header/footer blocks
(marked with `<!-- ===== SITE HEADER ===== -->` etc.) into the new file, move that
section's HTML out of `index.html`, update the relevant nav link, and add one `<url>`
entry to `sitemap.xml`. `css/style.css` and `js/main.js` are already referenced
root-relatively and contain nothing homepage-specific, so no changes needed there.

## Related docs

- `README.md` — human-facing editing/deployment/analytics-activation instructions.
- `dr-neha-pawaskar-website-plan.md` — build plan for a sister site (different
  doctor/specialty/domain) that reuses this project's architecture as a template.
