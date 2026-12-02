/**
 * Phase 61 — the "Leave a Review" modal (ReviewForm) follows the site's
 * theme discipline.
 *
 * The site is fixed-dark and theme-driven: Tailwind's `dark:` variant is
 * never activated, and the palette comes from document-level tokens
 * (--bgColor, --surface-color, --textColor, --text-secondary,
 * --border-color, --mainColor) set by ThemeContext. The Phase 61 restyle
 * replaced the modal's light-first markup (`bg-white dark:bg-gray-800`,
 * blue→purple gradients, gray-* text) with those tokens. These static
 * checks stop the modal drifting back to a white surface.
 *
 * Semantic state colours are allowed: red for validation errors and green
 * for the success state (same policy as the themed ReviewFloatingButton).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(root, 'src/components/ReviewForm.jsx'), 'utf8');

let passed = 0;
const check = (name, fn) => {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
};

check('no light-first surfaces or dark: variants remain in the modal', () => {
    // `dark:` can never apply on this site (the `dark` class is never added),
    // so any dark: utility is dead light-theme residue by definition.
    assert.doesNotMatch(src, /\bdark:[a-z]/, 'dark: variants are dead on this site');
    assert.doesNotMatch(src, /bg-white\b/, 'no white surfaces');
    assert.doesNotMatch(src, /bg-gray-\d{2}\b/, 'no hardcoded gray surfaces');
    assert.doesNotMatch(src, /text-gray-\d{2}\b/, 'no hardcoded gray text');
    assert.doesNotMatch(src, /border-gray-\d{2}\b/, 'no hardcoded gray borders');
});

check('the off-palette blue/purple accent gradients are gone', () => {
    assert.doesNotMatch(src, /from-blue-\d{2}/, 'no blue gradient stops');
    assert.doesNotMatch(src, /to-purple-\d{2}/, 'no purple gradient stops');
    assert.doesNotMatch(src, /from-purple-\d{2}/, 'no purple gradient stops');
    assert.doesNotMatch(src, /text-blue-\d{2}\b/, 'no blue accent text');
    // The submit button is theme accent now, not a standalone green gradient.
    assert.doesNotMatch(src, /from-green-\d{2} to-green-\d{2}/, 'no green gradient button');
});

check('the modal is built from the theme tokens', () => {
    for (const token of [
        'var(--surface-color)', // modal shells (form + success)
        'var(--bgColor)', // inputs, inset panels, progress track, back button
        'var(--textColor)', // headings
        'var(--text-secondary)', // labels, captions, secondary text
        'var(--border-color)', // dividers, input borders
        'var(--mainColor)' // accents: progress fill, Next/Submit, stars' ring, links
    ]) {
        assert.ok(src.includes(token), `modal must use ${token}`);
    }
});

check('the modal keeps its behaviour surface', () => {
    assert.match(src, /Leave a Review/);
    assert.match(src, /submitReview/);
    assert.match(src, /StarRating/);
    assert.match(src, /totalSteps = 3/);
    assert.match(src, /onClose/);
});

console.log(`\n${passed} review-modal theme regression checks passed.`);
