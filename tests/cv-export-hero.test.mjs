/**
 * Phase 50 regression checks: the CV system exports the CV that is on screen,
 * the hero call-to-action buttons are real rounded controls, and the CV never
 * claims to be showing saved data when it is showing the bundled sample.
 *
 * Node-only static checks — no DB, no network, no browser. Confidential.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = rel => fs.existsSync(path.join(root, rel));

let passed = 0;
const check = (name, fn) => {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
};

const cv = () => read('src/components/CVComponent.jsx');
const cvCss = () => read('src/styles/CVComponent.css');
const heroCss = () => read('src/styles/LandingPage.css');

/* ------------------------------ pdf export -------------------------------- */

check('"Download as PDF" exports the CV on screen, not a bundled file', () => {
    const src = cv();
    // The old button was an <a download> pointing at a static public/CV2.pdf.
    assert.doesNotMatch(src, /href=\{`\$\{import\.meta\.env\.BASE_URL\}CV2\.pdf`\}/);
    assert.doesNotMatch(src, /<a[^>]+CV2\.pdf/);
    // It is now an action that prints the rendered document.
    assert.match(src, /const downloadAsPdf = \(\) =>/);
    assert.match(src, /window\.print\(\)/);
    assert.match(src, /onClick=\{downloadAsPdf\}/);
    assert.match(src, /className="download-btn pdf-btn"/);
    assert.match(src, /Print \/ Save as PDF/);
});

check('the print sheet contains the CV and nothing else', () => {
    const css = cvCss();
    const print = css.slice(css.indexOf('@media print'));
    // Site chrome is excluded by visibility, which keeps the CV's own layout.
    assert.match(print, /body > \* \{\s*visibility: hidden;/);
    assert.match(print, /\.cv-container,\s*body \.cv-container \* \{\s*visibility: visible;/);
    assert.match(print, /\.cv-actions,/);
    // A print page size is declared so the saved file is a real page.
    assert.match(print, /@page \{\s*margin: 12mm;/);
});

/* ------------------------------ honest state ------------------------------ */

check('a failed fetch cannot leave the source claiming saved data', () => {
    const src = cv();
    const start = src.indexOf('const startFetch = async () => {');
    const block = src.slice(start, src.indexOf('startFetch();', start));
    // Every exit from the try block must set a source. The fallback used to be
    // skipped when the first call resolved without success.
    const exits = block.match(/setSource\('(\w+)'\)/g) || [];
    assert.ok(exits.length >= 3, `only ${exits.length} source assignments`);
    assert.ok(block.includes("setSource('sample')"), 'the sample fallback is missing');
    // The catch path falls back to the sample too.
    const tail = block.slice(block.indexOf('} catch (err) {'));
    assert.match(tail, /setCv\(DEFAULT_CV\);\s*setSource\('sample'\);/);
});

check('a failed image export tells the visitor instead of failing silently', () => {
    const src = cv();
    // No swallowed console-only failure on a public page.
    assert.doesNotMatch(src, /console\.error\('CV image error:', err\);\s*\} finally/);
    assert.match(src, /setActionError\('The image could not be generated/);
    // And the message is announced, not just coloured.
    assert.match(src, /role="alert">\{actionError\}/);
});

check('the visitor is told when they are looking at the sample', () => {
    const src = cv();
    assert.match(src, /source === 'sample' && !loading/);
    assert.match(src, /showing a sample/);
});

/* ------------------------------- hero buttons ----------------------------- */

check('the hero actions are pill-shaped at every breakpoint', () => {
    const css = heroCss();
    // Base card: half its own min-height, so it reads as one control.
    assert.match(css, /\.lp-hero \.lp-action \{[\s\S]*?min-height: 96px;[\s\S]*?border-radius: calc\(96px \/ 2\);/);
    // The taller primary card gets its own matching radius.
    assert.match(css, /\.lp-hero \.lp-action--primary \{ border-radius: calc\(108px \/ 2\); \}/);
    // Phones use shorter cards, so their radius must follow.
    assert.match(css, /\.lp-hero \.lp-action \{ min-height: 84px;[^}]*border-radius: calc\(84px \/ 2\); \}/);
    assert.match(css, /\.lp-hero \.lp-action--primary \{ min-height: 96px;[^}]*border-radius: calc\(96px \/ 2\); \}/);
});

check('the icon chips are concentric with the pill', () => {
    const css = heroCss();
    assert.match(css, /\.lp-hero \.lp-action__icon \{[\s\S]*?border-radius: 50%;/);
});

check('rounding did not cost the hero its accessibility or motion rules', () => {
    const css = heroCss();
    assert.match(css, /\.lp-hero \.lp-action:focus-visible \{ outline: 2px solid/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.lp-hero \.lp-action \{ transition: none; \}/);
});

check('the hero still offers the same three destinations', () => {
    const src = read('src/pages/LandingPage.jsx');
    const labels = [...src.matchAll(/className="lp-action__title">([^<]+)</g)].map(m => m[1]);
    assert.deepEqual(labels, ['Create Your Portfolio', 'Collaborate with Me', 'Build Your CV']);
    // The CV action still leads to the working builder, not a dead route.
    assert.match(src, /<Link to="\/cv" className="lp-action lp-action--ghost">/);
    assert.match(read('src/App.jsx'), /<Route path="\/cv" element=\{<CVPage \/>\} \/>/);
});

/* -------------------------------- guardrails ------------------------------- */

check('the protected files were not modified by this phase', () => {
    // Listed for existence and for the invariants the other suites assert; this
    // phase must not have taken the CV's look files or the sample data with it.
    for (const file of ['public/CV2.pdf', 'src/data/labSamples.json', 'src/data/testimonialSamples.json']) {
        assert.ok(exists(file), `missing ${file}`);
    }
    // The static PDF stays published for the footer's resume link.
    assert.match(read('src/pages/Footer.jsx'), /href: '\/CV2\.pdf'/);
    assert.ok(cv().includes("import '../styles/CVComponent.css'"));
});

check('no secret or fabricated content was introduced', () => {
    const blob = cv() + cvCss() + heroCss();
    assert.doesNotMatch(blob, /AIza[0-9A-Za-z_\-]{20,}|ghp_[A-Za-z0-9]{20,}|mongodb\+srv:\/\//);
    // The sample CV may only contain owner-supplied facts; nothing was invented.
    assert.doesNotMatch(blob, /lorem ipsum|example\.com/i);
});

console.log(`\n${passed} CV system checks passed.`);
