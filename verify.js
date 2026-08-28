/* Fact-check page content against the executive summary, and audit every page
   for confidential material. Run before any deployment. */
const fs = require('fs');

const strip = html => html
  .replace(/<!--[\s\S]*?-->/g, ' ')          // drop HTML comments
  .replace(/<[^>]+>/g, ' ')
  .replace(/&mdash;|&ndash;/g, '-')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&rsquo;|&ldquo;|&rdquo;/g, "'")
  .replace(/&middot;/g, '.').replace(/\s+/g, ' ');

const PAGES = ['index.html', 'about.html', 'service.html', 'contact.html',
               'privacy.html', '404.html']
  .filter(f => fs.existsSync(f));

// ---- Facts that must appear on the Home page ----
const HOME_FACTS = [
  ['600,000', 'Takoradi capacity'], ['150,000', 'Volta / Central capacity'],
  ['900,000', 'combined capacity'], ['1998', 'year founded'],
  ['Regent Oil', 'parent affiliate'], ['Free Zones Authority', 'regulatory status'],
  ['Alan Brittain Oil Refinery', 'renamed flagship refinery'], ['Keta Harbour', 'Volta site'],
  ['54%', 'distillates'], ['24%', 'gasoline'], ['8%', 'naphtha'], ['6%', 'methanol'],
  ['4%', 'bitumen'], ['3%', 'LPG'], ['1%', 'fuel oil'],
  ['70%', 'export share'], ['30%', 'local share'], ['300 MW', 'surplus electricity'],
  ['sixteen regional capitals', 'tank farms'], ['Amb. Prof. Dean Roberts Jr', 'chairman (full form of address)'],
  ['Vlaar', 'co-founder'], ['Managecraft', 'UK partner'], ['IESL', 'Nigeria partner'],
  ['Intecbuild', 'Ghana partner'], ['15%', 'EBIT estimate'],
  ['+233 303 975 158', 'phone'], ['info.prmltd@gmail.com', 'email'],
  ['CT9950', 'PO box'], ['Cantonments', 'address'],
];

// ---- Facts that must appear on About ----
const ABOUT_FACTS = [
  ['1998', 'founding year'], ['Regent Oil Inc', 'affiliation'],
  ['900,000', 'combined capacity'], ['600,000', 'Takoradi'],
  ['Free Zones Authority of Ghana', 'regulatory status'],
  ['Environmental Impact Assessment', 'EIA'],
  ['Keta Harbour', 'Volta site'], ['sixteen regional capitals', 'tank farms'],
  ['Alan Brittain Oil Refinery', 'renamed flagship refinery'],
  ['Managecraft', 'Brittain company'], ['Philomina', 'Mrs Philomina Alan Brittain'],
  ['Amb. Prof. Dean Roberts Jr', 'chairman (full form of address)'], ['Koos', 'co-founder'],
  ['Vlaar Tecknick', 'NL partner'], ['Managecraft', 'UK partner'],
  ['IESL', 'Nigeria partner'], ['Intecbuild', 'Ghana partner'],
];

// ---- Facts that must appear on Service ----
const SERVICE_FACTS = [
  ['Fluid Catalytic Cracker', 'FCC technology'], ['900,000', 'combined capacity'],
  ['600,000', 'Takoradi'], ['150,000', 'Volta / Central'],
  ['54%', 'distillates'], ['24%', 'gasoline'], ['8%', 'naphtha'], ['6%', 'methanol'],
  ['4%', 'bitumen'], ['3%', 'LPG'], ['1%', 'fuel oil'],
  ['70%', 'export share'], ['30%', 'local share'], ['300 MW', 'surplus electricity'],
  ['sixteen regional capitals', 'tank farms'], ['Keta Harbour', 'Volta harbour'],
  ['Alan Brittain Oil Refinery', 'renamed flagship refinery'],
  ['Free Zones Authority', 'regulatory status'],
];

// ---- Third-party material deliberately excluded from the public site ----
// Client decision 28 Aug 2026: neither RNGS nor GEC/MRUS appears on the site,
// and no Russian state-linked entity is named, given the Western European
// off-take and international financing strategy.
const THIRD_PARTY = [
  ['RNGS', 'Rosneftegazstroy'], ['Rosneftegazstroy', 'Russian contractor'],
  ['MRUS', 'GEC refining technology'], ['Global Energy Consultants', 'technology vendor'],
  ['Gazprom', 'sanctioned entity'], ['Rosneft', 'sanctioned entity'],
  ['Sberbank', 'sanctioned entity'], ['VTB', 'sanctioned entity'],
  ['visbreaking', 'MRUS process term'], ['Minneftegazstroy', 'former USSR ministry'],
];

// ---- Confidential material — must appear on NO page ----
const CONFIDENTIAL = [
  ['25.6', 'total project cost US$25.6B'],
  ['SBLC', 'standby letter of credit'],
  ['Standby Letter', 'funding instrument'],
  ['IPO', 'exit strategy'],
  ['6.5B', 'feedstock investment'],
  ['ROR', 'rate of return'],
  ['moratorium', 'repayment moratorium'],
  ['turnkey/BOT basis by a nominated EPC', 'verbatim summary text'],
];

let failures = 0;

function factCheck(page, facts) {
  if (!fs.existsSync(page)) return;
  const text = strip(fs.readFileSync(page, 'utf8'));
  const missing = facts.filter(([n]) => !text.includes(n));
  console.log(`\n--- REQUIRED FACTS: ${page} ---`);
  if (!missing.length) console.log(`  all ${facts.length} present`);
  missing.forEach(([n, l]) => { console.log(`  MISS  ${n}  (${l})`); failures++; });
}

factCheck('index.html', HOME_FACTS);
factCheck('about.html', ABOUT_FACTS);
factCheck('service.html', SERVICE_FACTS);

console.log('\n--- CONFIDENTIAL AUDIT (all pages) ---');
let leaks = 0;
PAGES.forEach(page => {
  const text = strip(fs.readFileSync(page, 'utf8'));
  CONFIDENTIAL.forEach(([n, l]) => {
    if (text.includes(n)) { console.log(`  LEAK  ${page}: "${n}" (${l})`); leaks++; failures++; }
  });
});
if (!leaks) console.log(`  clean across ${PAGES.length} page(s)`);

console.log('\n--- THIRD-PARTY / SANCTIONS AUDIT (all pages) ---');
let tp = 0;
PAGES.forEach(page => {
  const text = strip(fs.readFileSync(page, 'utf8'));
  THIRD_PARTY.forEach(([n, l]) => {
    if (text.includes(n)) { console.log(`  FOUND  ${page}: "${n}" (${l})`); tp++; failures++; }
  });
});
if (!tp) console.log(`  clean across ${PAGES.length} page(s)`);

// ---- Product slate integrity ----
if (fs.existsSync('index.html')) {
  const pcts = [...fs.readFileSync('index.html', 'utf8').matchAll(/data-pct="(\d+)"/g)].map(m => +m[1]);
  const sum = pcts.reduce((a, b) => a + b, 0);
  console.log(`\n--- RETIRED REFINERY NAME ---`);
// "Takoradi Oil Refinery" is retired. It may appear only as a historical
// reference ("formerly ..."), never as the current operating name.
let rn = 0;
PAGES.forEach(page => {
  const text = strip(fs.readFileSync(page, 'utf8'));
  let from = 0, idx;
  while ((idx = text.indexOf('Takoradi Oil Refinery', from)) !== -1) {
    const before = text.slice(Math.max(0, idx - 90), idx).toLowerCase();
    const ok = ['formerly', 'until now', 'known until', 'known and called',
                'original operating name', 'original name', 'previously']
      .some(c => before.includes(c));
    console.log(`  ${ok ? 'OK  ' : 'BARE'}  ${page}${ok ? ' (historical reference)' : ' — used without a "formerly" qualifier'}`);
    if (!ok) { rn++; failures++; }
    from = idx + 1;
  }
});
if (!rn) console.log('  no bare use of the retired name');

console.log(`\n--- SLATE ---\n  ${pcts.join(' + ')} = ${sum}${sum === 100 ? ' OK' : ' MISMATCH'}`);
  if (sum !== 100) failures++;
}

// ---- Cross-page consistency: nav, footer contact ----
console.log('\n--- CONSISTENCY ---');
const contacts = ['+233 303 975 158', 'info.prmltd@gmail.com', 'CT9950',
                  'GZ-017-5847', 'Tsui Bleoo Bush Road'];
PAGES.forEach(page => {
  const text = strip(fs.readFileSync(page, 'utf8'));
  const missing = contacts.filter(c => !text.includes(c));
  console.log(`  ${missing.length ? 'MISS' : 'OK  '}  ${page} footer contact details${missing.length ? ': ' + missing.join(', ') : ''}`);
  if (missing.length) failures++;
});

// ---- Share metadata + privacy link ----
console.log('\n--- SHARE META & PRIVACY LINK ---');
const CONTENT_PAGES = PAGES.filter(p => p !== '404.html');
CONTENT_PAGES.forEach(page => {
  const src = fs.readFileSync(page, 'utf8');
  const bits = {
    og: (src.match(/property="og:/g) || []).length,
    tw: (src.match(/name="twitter:/g) || []).length,
    canonical: /rel="canonical"/.test(src),
    privacy: /href="privacy\.html"/.test(src) || page === 'privacy.html',
  };
  const ok = bits.og >= 8 && bits.tw >= 3 && bits.canonical && bits.privacy;
  if (!ok) failures++;
  console.log(`  ${ok ? 'OK  ' : 'MISS'}  ${page}  og:${bits.og} twitter:${bits.tw} ` +
    `canonical:${bits.canonical ? 'y' : 'n'} privacy-link:${bits.privacy ? 'y' : 'n'}`);
});

// The social card must actually exist, or every share renders blank
const cardOk = fs.existsSync('assets/social-card.jpg');
console.log(`  ${cardOk ? 'OK  ' : 'MISS'}  assets/social-card.jpg`);
if (!cardOk) failures++;

// ---- Internal links ----
console.log('\n--- INTERNAL LINKS ---');
const links = new Set();
PAGES.forEach(p => [...fs.readFileSync(p, 'utf8').matchAll(/href="([^"#:]+\.html)"/g)].forEach(m => links.add(m[1])));
[...links].sort().forEach(l => console.log(`  ${fs.existsSync(l) ? 'exists ' : 'PENDING'}  ${l}`));

// ---- Draft flags and sample copy still on the page ----
console.log('\n--- DRAFT FLAGS (remove before launch) ---');
PAGES.forEach(page => {
  const src = fs.readFileSync(page, 'utf8');
  const flags = (src.match(/class="draft-flag/g) || []).length;
  const samples = (src.match(/class="tag-sample"/g) || []).length;
  if (flags || samples) {
    console.log(`  ${page}: ${flags} draft flag(s), ${samples} block(s) of sample copy`);
  }
});

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} problem(s) found.`);
process.exit(failures ? 1 : 0);
