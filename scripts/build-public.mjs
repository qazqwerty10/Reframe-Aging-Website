// Builds the public website into dist/ and checks it before Cloudflare
// uploads anything. Cloudflare runs this automatically (see wrangler.jsonc).
// If any check fails, dist/ is deleted, nothing is uploaded, and the live
// site stays exactly as it was.
//
// Run it yourself with:  node scripts/build-public.mjs
//
// Only files matched by the rules below are published. Everything else in
// the repository (Git data, documents, scripts, settings, the drafts/
// folder) is left out.

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, extname, join, posix } from 'node:path';

const root = process.cwd();
const out = join(root, 'dist');

// ---- What is public -------------------------------------------------------

// Files in the top folder with these endings are published. New articles
// (.html) and images added there are published automatically.
const PUBLIC_ROOT_EXTENSIONS = ['.html', '.css', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.ico', '.pdf'];

// Files in the top folder published by exact name.
const PUBLIC_ROOT_NAMES = ['_redirects', '_headers', 'robots.txt', 'sitemap.xml'];

// Folders published, and the file endings allowed inside them. Any other
// folder, including drafts/, is never published.
const PUBLIC_FOLDERS = {
  brand: ['.svg', '.png', '.jpg', '.jpeg', '.webp', '.ico'],
};

// Never published, even if a rule above matches.
const NEVER_PUBLISH = ['brand/og-image-source.svg'];

// ---- Helpers ----------------------------------------------------------------

const errors = [];
const published = [];
const leftOut = [];

function info(path) {
  return lstatSync(join(root, path));
}

function isPublicFile(path) {
  if (NEVER_PUBLISH.includes(path)) return false;
  const parts = path.split('/');
  const ext = extname(path).toLowerCase();
  if (parts.length === 1) return !path.startsWith('.') && (PUBLIC_ROOT_NAMES.includes(path) || PUBLIC_ROOT_EXTENSIONS.includes(ext));
  return parts.length === 2 && Boolean(PUBLIC_FOLDERS[parts[0]]?.includes(ext));
}

function consider(path) {
  const stat = info(path);
  if (stat.isSymbolicLink()) {
    if (isPublicFile(path) || PUBLIC_FOLDERS[path]) errors.push(`${path} is a symbolic link. Links are never published: replace it with the real file.`);
    else leftOut.push(path);
  } else if (stat.isFile() && isPublicFile(path)) {
    published.push(path);
  } else {
    leftOut.push(stat.isDirectory() ? `${path}/` : path);
  }
}

// Turns a link or asset reference into a site path such as /brand/logo.svg.
// Returns null for references that are not files on this site.
function sitePath(reference, fromDir) {
  let value = reference.trim().replace(/&amp;/g, '&');
  const ownSite = value.match(/^https?:\/\/(?:www\.)?reframeaging\.com(\/.*)?$/i);
  if (ownSite) value = ownSite[1] || '/';
  else if (!value || /^(?:#|\?|\/\/|[a-z][a-z0-9+.-]*:)/i.test(value)) return null;
  value = value.split(/[?#]/)[0];
  try {
    value = decodeURI(value);
  } catch {
    // Leave badly encoded references as they are; the file check reports them.
  }
  return posix.normalize(value.startsWith('/') ? value : posix.join('/', fromDir, value));
}

// Every place a page or stylesheet can point to a local file.
function referencesIn(text, isHtml) {
  const found = [];
  for (const match of text.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"\s]+))\s*\)/gi)) found.push(match[1] ?? match[2] ?? match[3]);
  for (const match of text.matchAll(/@import\s+(?:"([^"]*)"|'([^']*)')/gi)) found.push(match[1] ?? match[2]);
  if (!isHtml) return found;
  for (const match of text.matchAll(/\s(href|src|srcset|poster|content)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4];
    if (name === 'srcset') {
      if (!/^\s*data:/i.test(value)) found.push(...value.split(',').map((candidate) => candidate.trim().split(/\s+/)[0]).filter(Boolean));
    } else if (name !== 'content' || /^https?:\/\/(?:www\.)?reframeaging\.com/i.test(value)) {
      found.push(value);
    }
  }
  return found;
}

// validate-site.mjs reads double-quoted attributes only, so a single-quoted
// or unquoted value could hide a problem from it (a missing alt text, a
// duplicate id). Every page on the site uses double quotes; keep it that way.
const TAG = /<[a-zA-Z][^\s>/]*(?:\s+[^\s"'=<>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/g;
const ATTRIBUTE = /\s+([^\s"'=<>/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;
function notDoubleQuoted(html) {
  const markup = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const found = [];
  for (const tag of markup.match(TAG) ?? []) {
    for (const match of tag.matchAll(ATTRIBUTE)) if (match[2] && !match[2].startsWith('"')) found.push(`${match[1]}=${match[2]}`);
  }
  return found;
}

function walk(dir) {
  return readdirSync(join(out, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = dir ? `${dir}/${entry.name}` : entry.name;
    return entry.isDirectory() ? walk(path) : [path];
  });
}

// ---- Build ------------------------------------------------------------------

function build() {
  rmSync(out, { recursive: true, force: true });

  // 1. Choose the public files.
  for (const name of readdirSync(root).sort()) {
    if (name === 'dist' || name === '.git' || name === 'node_modules') continue;
    const stat = info(name);
    if (PUBLIC_FOLDERS[name] && stat.isDirectory()) {
      for (const child of readdirSync(join(root, name)).sort()) consider(`${name}/${child}`);
    } else {
      consider(name);
    }
  }
  if (errors.length) return;

  // 2. Copy them into dist/.
  for (const path of published) {
    mkdirSync(join(out, dirname(path)), { recursive: true });
    copyFileSync(join(root, path), join(out, path));
  }

  // 3. The existing site validator, run against dist/ instead of the repository.
  const validator = spawnSync(process.execPath, [join(root, 'validate-site.mjs')], { cwd: out, encoding: 'utf8' });
  process.stdout.write(validator.stdout ?? '');
  process.stderr.write(validator.stderr ?? '');
  if (validator.status !== 0) errors.push('the site validator failed on dist/ (details above)');

  // 4. Every local page, image, stylesheet, srcset entry, CSS url() and
  //    @import, in single, double or no quotes, relative or root-relative,
  //    must exist in dist/.
  const pages = published.filter((path) => path.endsWith('.html'));
  const routes = new Set(['/', ...pages.map((page) => `/${page.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')}`)]);
  const redirectSources = new Set();
  if (existsSync(join(out, '_redirects'))) {
    for (const line of readFileSync(join(out, '_redirects'), 'utf8').split('\n')) {
      const [from, to] = line.trim().split(/\s+/);
      if (!from || from.startsWith('#')) continue;
      redirectSources.add(from);
      const target = to && sitePath(to, '');
      if (target && !routes.has(target) && !existsSync(join(out, target))) errors.push(`_redirects: ${from} points to ${to}, which is not published`);
    }
  }
  const publishedPaths = new Set(published.map((path) => `/${path}`));
  for (const file of published.filter((path) => /\.(html|css)$/.test(path))) {
    const text = readFileSync(join(out, file), 'utf8');
    if (file.endsWith('.html')) {
      for (const attribute of notDoubleQuoted(text)) errors.push(`${file}: use double quotes in ${attribute}`);
    }
    for (const reference of referencesIn(text, file.endsWith('.html'))) {
      const path = sitePath(reference, dirname(file) === '.' ? '' : dirname(file));
      if (path === null) continue;
      const route = path.length > 1 ? path.replace(/\/$/, '') : path;
      if (routes.has(route) || redirectSources.has(route) || publishedPaths.has(path)) continue;
      errors.push(`${file}: points to ${reference}, which is not published`);
    }
  }

  // 5. Pages listed in the sitemap are published.
  for (const match of readFileSync(join(out, 'sitemap.xml'), 'utf8').matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
    if (!routes.has(sitePath(match[1], ''))) errors.push(`sitemap.xml: ${match[1]} is not a published page`);
  }

  // 6. Nothing private, internal or linked slipped into dist/.
  if (!existsSync(join(out, '404.html'))) errors.push('404.html is missing');
  for (const path of walk('')) {
    if (lstatSync(join(out, path)).isSymbolicLink()) errors.push(`dist/${path} is a symbolic link`);
    const internalType = /\.(md|mjs|cjs|js|json|jsonc|ya?ml|toml|lock|txt)$/i.test(path) && path !== 'robots.txt';
    if (/(^|\/)\./.test(path) || internalType) errors.push(`dist/${path} should not be published`);
  }
}

try {
  build();
} catch (error) {
  errors.push(`unexpected error: ${error.message}`);
}

console.log(`\nPublished ${published.length} files to dist/.`);
console.log(`Not published: ${leftOut.join(', ') || 'nothing'}`);
if (errors.length) {
  rmSync(out, { recursive: true, force: true });
  console.error(`\nBuild stopped. Nothing was uploaded and dist/ was removed (${errors.length} problem${errors.length === 1 ? '' : 's'}):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log('All checks passed.');
