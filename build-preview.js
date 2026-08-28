/* Builds a self-contained single-file version of a page so it can be previewed
   in the conversation (external css/js/images won't resolve there).
   The multi-file source remains the source of truth.

   Usage: node build-preview.js index.html preview/index.preview.html
*/
const fs = require('fs');
const path = require('path');

const [, , src = 'index.html', out = 'preview/index.preview.html'] = process.argv;
const root = __dirname;

let html = fs.readFileSync(path.join(root, src), 'utf8');

// ---- Inline <link rel="stylesheet" href="local.css"> ----
html = html.replace(
  /<link[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/g,
  (match, href) => {
    if (/^https?:\/\//.test(href)) return match; // leave Google Fonts alone
    return `<style>\n${fs.readFileSync(path.join(root, href), 'utf8')}\n</style>`;
  }
);

// ---- Inline <script src="local.js"></script> ----
html = html.replace(
  /<script[^>]*src=["']([^"']+)["'][^>]*><\/script>/g,
  (match, s) => {
    if (/^https?:\/\//.test(s)) return match;
    return `<script>\n${fs.readFileSync(path.join(root, s), 'utf8')}\n</script>`;
  }
);

// ---- Collapse each <picture> to one data-URI <img> ----
// Uses the 1080px WebP so the preview file stays a sensible size.
let inlined = 0;
html = html.replace(/<picture>[\s\S]*?<\/picture>/g, (block) => {
  const imgTag = block.match(/<img\b[^>]*>/);
  if (!imgTag) return block;

  // Prefer the 1080 webp listed in the <source srcset>
  const webp = block.match(/srcset="([^"]*?1080\.webp)[^"]*"/);
  const fallback = imgTag[0].match(/src="([^"]+)"/);
  const file = webp ? webp[1] : fallback && fallback[1];
  if (!file) return block;

  const abs = path.join(root, file);
  if (!fs.existsSync(abs)) {
    console.warn(`  ! missing asset, left as-is: ${file}`);
    return block;
  }

  const mime = file.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  const data = fs.readFileSync(abs).toString('base64');
  inlined++;

  // Keep alt / style / loading, drop srcset+sizes (single source now)
  const attrs = imgTag[0]
    .replace(/\ssrcset="[^"]*"/g, '')
    .replace(/\ssizes="[^"]*"/g, '')
    .replace(/\ssrc="[^"]*"/, ` src="data:${mime};base64,${data}"`);
  return attrs;
});

// ---- Inline local assets referenced from CSS backgrounds and data-full ----
// Prefers the 1080 WebP sibling of any 1920 asset so the preview stays small.
const cache = new Map();
function dataUri(file) {
  if (cache.has(file)) return cache.get(file);
  let target = file;
  const lighter = file.replace(/-1920\.(jpg|webp)$/, '-1080.webp');
  if (lighter !== file && fs.existsSync(path.join(root, lighter))) target = lighter;
  const abs = path.join(root, target);
  if (!fs.existsSync(abs)) return null;
  const mime = target.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  const uri = `data:${mime};base64,${fs.readFileSync(abs).toString('base64')}`;
  cache.set(file, uri);
  return uri;
}

html = html.replace(/url\((['"]?)(assets\/[^'")]+)\1\)/g, (m, q, file) => {
  const uri = dataUri(file);
  if (!uri) { console.warn(`  ! missing background asset: ${file}`); return m; }
  inlined++;
  return `url('${uri}')`;
});

html = html.replace(/data-full="(assets\/[^"]+)"/g, (m, file) => {
  const uri = dataUri(file);
  if (!uri) { console.warn(`  ! missing lightbox asset: ${file}`); return m; }
  inlined++;
  return `data-full="${uri}"`;
});

fs.mkdirSync(path.dirname(path.join(root, out)), { recursive: true });
fs.writeFileSync(path.join(root, out), html);
console.log(`Built ${out} — ${inlined} image reference(s) inlined, ${(html.length / 1024 / 1024).toFixed(2)} MB`);
