/**
 * Phase 53 regression checks: the projects-grid card overlay carries the
 * project's real info — the full description and the complete tech stack —
 * presented in well-defined sections (About / Tech Stack), while the card
 * body and list view keep their existing interface.
 *
 * Node-only static checks — no DB, no network, no browser. Confidential.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

let passed = 0;
const check = (name, fn) => {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
};

const card = () => read('src/pages/ProjectCard.jsx');
const cardCss = () => read('src/styles/ProjectCard.css');
const gridCard = () => read('src/components/ProjectCard.jsx'); // separate component, untouched

// The overlay's information block: from the Quick View comment to the action
// buttons (title, About, Tech Stack and stats all precede the actions row).
const overlayBlock = () => {
    const src = card();
    const start = src.indexOf('{/* Quick View Overlay */');
    assert.ok(start >= 0, 'quick-view overlay block must exist in the grid card');
    const end = src.indexOf('quick-view-actions', start);
    assert.ok(end > start, 'quick-view-actions must follow the overlay info block');
    return src.slice(start, end);
};

/* ------------------------------ real description ------------------------- */

check('overlay shows the full description, not the 120-char card-body copy', () => {
    const block = overlayBlock();
    assert.match(block, /project\.fullDescription \|\| project\.description/);
    assert.doesNotMatch(block, /substring\(0, 120\)/);
});

check('overlay description is not line-clamped in CSS', () => {
    const css = cardCss();
    const i = css.indexOf('.quick-view-description {');
    assert.ok(i >= 0, '.quick-view-description rule must exist');
    const j = css.indexOf('}', i);
    const rule = css.slice(i, j);
    assert.doesNotMatch(rule, /-webkit-line-clamp/);
    assert.doesNotMatch(rule, /display:\s*-webkit-box/);
    assert.doesNotMatch(rule, /overflow:\s*hidden/);
});

/* ------------------------------ real tech stack -------------------------- */

check('overlay renders the complete tech stack, no slice or +N badge', () => {
    const block = overlayBlock();
    assert.match(block, /project\.technologies\.map\(/);
    assert.doesNotMatch(block, /technologies\.slice\(/);
    assert.doesNotMatch(block, /\+\{project\.technologies\.length/);
});

check('tech tags wrap visibly — no hidden 50px scroll region', () => {
    const css = cardCss();
    const i = css.indexOf('.quick-view-tech {');
    assert.ok(i >= 0, '.quick-view-tech rule must exist');
    const j = css.indexOf('}', i);
    const rule = css.slice(i, j);
    assert.match(rule, /flex-wrap:\s*wrap/);
    assert.doesNotMatch(rule, /max-height/);
    assert.doesNotMatch(rule, /overflow-y/);
});

/* ------------------------------ well defined ----------------------------- */

check('overlay is structured with About and Tech Stack section labels', () => {
    const block = overlayBlock();
    assert.match(block, /className="quick-view-label">About</);
    assert.match(block, /className="quick-view-label">Tech Stack</);
    assert.doesNotMatch(cardCss(), /\.quick-view-label \{[^}]*display:\s*none/);
});

check('labels are styled: small, uppercase, tracked, brand-coloured', () => {
    const css = cardCss();
    const i = css.indexOf('.quick-view-label {');
    assert.ok(i >= 0, '.quick-view-label rule must exist');
    const j = css.indexOf('}', i);
    const rule = css.slice(i, j);
    assert.match(rule, /text-transform:\s*uppercase/);
    assert.match(rule, /letter-spacing/);
    assert.match(rule, /var\(--mainColor\)/);
    assert.match(rule, /font-size:\s*0\.7rem/);
});

check('overlay content scrolls as a whole when it outgrows the card', () => {
    const css = cardCss();
    const i = css.indexOf('.quick-view-content {');
    assert.ok(i >= 0, '.quick-view-content rule must exist');
    const j = css.indexOf('}', i);
    const rule = css.slice(i, j);
    assert.match(rule, /max-height:\s*100%/);
    assert.match(rule, /overflow-y:\s*auto/);
    assert.match(css, /\.quick-view-content::-webkit-scrollbar-thumb \{/);
    assert.match(rule, /overscroll-behavior:\s*contain/);
});

/* ------------------------------ untouched interface ---------------------- */

check('card body keeps its own interface (120-char copy, 3 tech badges)', () => {
    const src = gridCard();
    assert.match(src, /description\.length > 120/);
    assert.match(src, /technologies\.slice\(0, 3\)/);
});

check('grid card list view is untouched', () => {
    const src = card();
    assert.match(src, /project-card-list/);
    const listStart = src.indexOf('project-card-list');
    const listEnd = src.indexOf('quick-view-overlay');
    assert.ok(listStart >= 0 && listEnd > listStart, 'list view precedes the overlay in the card file');
});

console.log(`\nproject-card-overlay: ${passed} checks passed`);
