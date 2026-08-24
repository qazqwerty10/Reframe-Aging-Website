import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

const root = process.cwd();
const pages = readdirSync(root).filter((name) => name.endsWith('.html'));
const errors = [];

function expectedFile(href) {
  const path = href.split(/[?#]/)[0];
  if (path === '/') return 'index.html';
  return `${path.replace(/^\//, '')}.html`;
}

for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8');
  const label = basename(page);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
  const headings = [...html.matchAll(/<h([1-6])\b/g)].map((match) => Number(match[1]));

  if (!/<html lang="en">/.test(html)) errors.push(`${label}: missing lang="en"`);
  if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`${label}: missing document title`);
  if ((html.match(/<h1\b/g) || []).length !== 1) errors.push(`${label}: expected exactly one h1`);
  if (duplicateIds.length) errors.push(`${label}: duplicate id(s): ${[...new Set(duplicateIds)].join(', ')}`);
  for (let index = 1; index < headings.length; index += 1) {
    if (headings[index] - headings[index - 1] > 1) errors.push(`${label}: heading level jumps from h${headings[index - 1]} to h${headings[index]}`);
  }
  if (/href="[^"]+\.html(?:[?#][^"]*)?"/.test(html)) errors.push(`${label}: contains an internal .html link`);
  if (/work-with|instagram\.com\/reframeaging|Coming soon|Photo coming soon|© 2025/.test(html)) errors.push(`${label}: contains retired or placeholder language`);
  if (!/instagram\.com\/reframe\.aging\//.test(html)) errors.push(`${label}: missing the official @reframe.aging Instagram link`);
  if (!/\/brand\/logo-horizontal\.svg/.test(html)) errors.push(`${label}: does not use the shared header logo`);
  if (!/\/brand\/logo-horizontal-onforest\.svg/.test(html)) errors.push(`${label}: does not use the shared footer logo`);
  for (const match of html.matchAll(/<img\b([^>]*)>/g)) {
    if (!/\balt="[^"]*"/.test(match[1])) errors.push(`${label}: image missing alt attribute`);
  }
  for (const match of html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
    const id = match[2].match(/\bid="([^"]+)"/)?.[1];
    if (!id && !/\baria-label="[^"]+"/.test(match[2])) errors.push(`${label}: ${match[1]} lacks an accessible label`);
    if (id && !new RegExp(`<label[^>]+for="${id}"`).test(html) && !/\baria-label(?:ledby)?="[^"]+"/.test(match[2])) errors.push(`${label}: ${match[1]}#${id} has no matching label`);
  }

  if (page !== '404.html') {
    const canonical = html.match(/<link rel="canonical" href="([^"]+)">/);
    const expectedCanonical = page === 'index.html' ? 'https://reframeaging.com/' : `https://reframeaging.com/${page.replace(/\.html$/, '')}`;
    if (!canonical) errors.push(`${label}: missing canonical URL`);
    else if (/\.html(?:$|[?#])/.test(canonical[1])) errors.push(`${label}: canonical URL is not extensionless`);
    else if (canonical[1] !== expectedCanonical) errors.push(`${label}: canonical should be ${expectedCanonical}`);
    const ogUrl = html.match(/<meta property="og:url" content="([^"]+)">/)?.[1];
    if (ogUrl && canonical && ogUrl !== canonical[1]) errors.push(`${label}: og:url does not match canonical`);
    if (!/&copy; 2026 Reframe Aging PLLC/.test(html)) errors.push(`${label}: footer year or legal name is inconsistent`);
  }

  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    const href = match[1];
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    if (/\.(?:css|svg|jpg|jpeg|png|xml|txt)$/.test(href.split(/[?#]/)[0])) continue;
    const target = expectedFile(href);
    if (!existsSync(join(root, target))) errors.push(`${label}: broken internal link ${href} -> ${target}`);
  }
  for (const match of html.matchAll(/src="(\/[^"]+)"/g)) {
    const source = match[1].split(/[?#]/)[0].replace(/^\//, '');
    if (!existsSync(join(root, source))) errors.push(`${label}: missing local asset /${source}`);
  }
}

const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
if (/https:\/\/reframeaging\.com\/[^<]*\.html/.test(sitemap)) errors.push('sitemap.xml: contains .html URLs');
if (!existsSync(join(root, 'og-image.jpg'))) errors.push('Missing og-image.jpg');

if (errors.length) {
  console.error(`Site validation failed (${errors.length}):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}

console.log(`Site validation passed for ${pages.length} HTML pages.`);
