# Reframe Aging Website

Static website for Reframe Aging PLLC — the professional platform of Tim Nguyen, PT, DPT, GCS.

**Live site:** [reframeaging.com](https://reframeaging.com)
**Host:** Cloudflare Workers (static assets), deploying automatically from the `main` branch of this repo.

---

## The one rule: every public page lives at the root

Every public page sits at the **top level of the repo**. Brand assets live in `brand/` and unfinished work lives in `drafts/`, but there are **no page folders**, and there is only **one `index.html`** (the homepage). If a page moves into a folder, or a second `index.html` appears, stop and fix it before committing.

This flat layout is deliberate: it's what keeps uploads from getting confused.

---

## What's in the repo

| File | The page it becomes | Lives at this URL |
|------|--------------------|-------------------|
| `index.html` | Homepage | `reframeaging.com/` |
| `start-here.html` | Start Here | `reframeaging.com/start-here` |
| `about.html` | About Tim | `reframeaging.com/about` |
| `services.html` | Services | `reframeaging.com/services` |
| `geriatric-functional-milestones.html` | Milestones + printable self-check | `reframeaging.com/geriatric-functional-milestones` |
| `insights.html` | Insights landing | `reframeaging.com/insights` |
| `the-capacity-principle.html` | Flagship article | `reframeaging.com/the-capacity-principle` |
| `technology-movement-recovery.html` | Recovery article | `reframeaging.com/technology-movement-recovery` |
| `workshops.html` | Workshops | `reframeaging.com/workshops` |
| `for-clinicians.html` | Clinician and student pathway | `reframeaging.com/for-clinicians` |
| `contact.html` | Contact | `reframeaging.com/contact` |
| `404.html` | Not-found page | automatic |
| `_redirects` | Legacy URL redirects | — |
| `styles.css` | Shared stylesheet (all pages) | — |
| `sitemap.xml` | Sitemap for search engines | `reframeaging.com/sitemap.xml` |
| `robots.txt` | Crawl directives | `reframeaging.com/robots.txt` |
| `README.md` | This file (not published) | — |
| `drafts/` | Unfinished pages (not published, see below) | — |
| `BRAND-VISION.md`, `brand/README.md` | Brand notes (not published) | — |
| `scripts/build-public.mjs`, `validate-site.mjs` | Build and checks (not published) | — |
| `wrangler.jsonc`, `package.json`, `package-lock.json`, `.gitignore` | Cloudflare and tool settings (not published) | — |

**Important:** `index.html` is the homepage and must always be named exactly `index.html` at the root. `insights.html` is a normal page — it is *not* a second homepage. Don't let the two get swapped.

The favicon and header/footer logos use the shared files in `brand/`. Do not paste new inline copies into individual pages.

---

## Two things to delete from the repo (one-time cleanup)

If either of these still exists in the repo, delete it:

1. **`insights/` folder** — the old location of the Insights pages. They now live at the root as `insights.html` and `the-capacity-principle.html`, so the folder is obsolete and will create a confusing second `index.html`.
2. **`mnt/` folder** (e.g. `mnt/user-data/outputs/...`) — this was uploaded by accident with a full file path. It is not part of the website and should be removed entirely.

---

## How to upload changes (GitHub web)

1. Open the repo on github.com, on the `main` branch.
2. Click **Add file -> Upload files**.
3. Drag the **files themselves** (not a folder) into the page. They land at the root.
4. When GitHub asks to replace existing files, that's correct — confirm.
5. Commit. Cloudflare rebuilds automatically in about a minute.

If Cloudflare finds a problem (for example a link to a page that does not exist, or a missing image), **the live site stays as it was** and the change is not published. You will see a red ✗ next to the commit on GitHub, and the reason under **Workers & Pages → reframe-aging-website → Builds** in Cloudflare, in a message that starts "Build stopped". Fix the file, upload it again, and it publishes.

To confirm it worked, open `reframeaging.com` on a phone: the top-left should show the `REFRAME AGING` logo, and the menu button should open the full navigation.

---

## What gets published

Cloudflare publishes a copy of the site built by `scripts/build-public.mjs`, never the whole repo. It includes:

- top-level files ending `.html`, `.css`, `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.svg`, `.ico` or `.pdf`;
- `_redirects`, `_headers`, `robots.txt` and `sitemap.xml`;
- image files in `brand/` (except `brand/og-image-source.svg`).

Everything else is left out: documents, scripts, settings, Git data, and the `drafts/` folder. New articles and images at the top level are published automatically; there is no list to update.

### Drafts

Keep unfinished pages in the **`drafts/`** folder. Nothing in it is ever published or checked. On GitHub, use **Add file → Create new file** and type `drafts/` before the file name, or open the `drafts/` folder and use **Upload files**. To publish a draft, move it to the top level (edit the file and delete `drafts/` from its name), then add it to `insights.html` and `sitemap.xml` as described below.

### Confidential material never goes in this repo

This repository is **public on GitHub**: anyone can read every file in it, including drafts, notes and its history, even though the website does not publish them. Keep confidential material, patient information, contracts, finances and private notes somewhere private, never here. Deleting a file later does not remove it from the repository's history.

---

## Cloudflare settings (already configured)

Cloudflare Workers dashboard, **Settings → Builds**:

- Build command: **leave empty** (the build runs from `wrangler.jsonc`)
- Deploy command: `npx wrangler deploy`
- Version command: `npx wrangler versions upload`
- Root directory: `/`

Everything else (the published folder, the 404 page, redirects behaviour, logging) is in `wrangler.jsonc`, so changes are reviewed in a pull request and can be undone. `package.json` pins the Wrangler version Cloudflare uses.

---

## Editing the site

- **Change wording on a page:** edit that page's `.html` file directly.
- **Change colors, spacing, fonts, layout:** edit `styles.css` only — it controls every page at once.
- **Add a new article:**
  1. Make a copy of `the-capacity-principle.html` and rename it (e.g. `strength-and-age.html`).
  2. Update its `<title>`, canonical link, and `og:url` to the extensionless public URL.
  3. Replace the article content.
  4. Add a linking card to `insights.html`.
  5. Add a `<url>` line for it to `sitemap.xml`.
- **Add a new top-level page:** copy any root `.html`, update the nav highlight (`aria-current="page"`), and add the new page to the nav on every other page.

Before uploading, you can run the same build and checks Cloudflare runs (needs only Node.js, nothing to install):

```bash
node scripts/build-public.mjs
```

This runs `validate-site.mjs` (internal links, canonical URLs, shared logo use, footer year, placeholder language and other consistency rules) on the published copy, then checks that every image, stylesheet and linked file exists and that nothing internal is included.

---

## Still on Tim's list (content, not code)

- [ ] Add a real headshot to `about.html` when the final image is available; the current identity card can be replaced without leaving an under-construction message.
- [ ] Connect a newsletter service when there is a real list workflow; until then, update-list buttons open a personal email.
- [ ] Submit `https://reframeaging.com/sitemap.xml` in Google Search Console.
- [ ] Create a Google Business Profile (high-value, free local SEO).
- [ ] Continue the editorial taxonomy in `BRAND-VISION.md` as new articles are added.
