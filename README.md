# Reframe Aging Website

Static website for Reframe Aging PLLC — the professional platform of Tim Nguyen, PT, DPT, GCS.

**Live site:** [reframeaging.com](https://reframeaging.com)
**Host:** Cloudflare Pages, deploying automatically from the `main` branch of this repo.

---

## The one rule: every public page lives at the root

Every public page sits at the **top level of the repo**. Brand assets live in `brand/`, but there are **no page folders**, and there is only **one `index.html`** (the homepage). If a page moves into a folder, or a second `index.html` appears, stop and fix it before committing.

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

To confirm it worked, open `reframeaging.com` on a phone: the top-left should show the `REFRAME AGING` logo, and the menu button should open the full navigation.

---

## Cloudflare Pages settings (already configured)

- Framework preset: **None**
- Build command: leave blank
- Build output directory: `/`
- Root directory: leave blank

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

Before uploading, run:

```bash
node validate-site.mjs
```

This checks internal links, canonical URLs, shared logo use, footer year, placeholder language, and other consistency rules.

---

## Still on Tim's list (content, not code)

- [ ] Add a real headshot to `about.html` when the final image is available; the current identity card can be replaced without leaving an under-construction message.
- [ ] Connect a newsletter service when there is a real list workflow; until then, update-list buttons open a personal email.
- [ ] Submit `https://reframeaging.com/sitemap.xml` in Google Search Console.
- [ ] Create a Google Business Profile (high-value, free local SEO).
- [ ] Continue the editorial taxonomy in `BRAND-VISION.md` as new articles are added.
