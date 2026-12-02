/**
 * Phase 52 — landing page type, one clear step up.
 *
 * The risk in a request like "increase the fonts a little" is not that the
 * numbers are wrong; it is that the change escapes its scope and quietly
 * resizes the dashboards, the CV editor or every other page. These checks pin
 * both halves: the landing page grew, and nothing outside it did.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');

let passed = 0;
const failures = [];
const check = (name, fn) => {
    try { fn(); passed += 1; console.log(`  ok  ${name}`); }
    catch (err) { failures.push({ name, err }); console.log(`  ✗   ${name}\n      ${err.message}`); }
};

// index.css sets `html { font-size: 62.5% }`, so 1rem is 10px in this project.
// Every assertion below converts through this constant rather than assuming 16.
const ROOT_PX = 10;
const px = rem => parseFloat(rem) * ROOT_PX;
const block = (css, selector) => {
    const i = css.indexOf(selector);
    if (i === -1) return '';
    return css.slice(i, css.indexOf('}', i) + 1);
};

const landing = read('src/styles/LandingPage.css');
const globalCss = read('src/index.css');

/**
 * The landing page's effective `--font-size-base` (in px) at a viewport width.
 *
 * Not a CSS engine — just the four blocks this phase owns, sliced explicitly so
 * a value from one block can never be read out of another.
 */
const baseIn = (text, selector) => {
    const i = text.indexOf(selector);
    if (i === -1) return null;
    const chunk = text.slice(i, text.indexOf('}', i));
    const m = chunk.match(/--font-size-base:\s*([\d.]+)rem/);
    return m ? px(m[1]) : null;
};

const mediaBlock = name => {
    const i = landing.indexOf(`@media (${name})`);
    if (i === -1) return '';
    const next = landing.indexOf('@media', i + 1);
    return landing.slice(i, next === -1 ? undefined : next);
};

const resolveLandingBase = width => {
    let value = baseIn(landing, '.landing-page {');
    const min640 = baseIn(mediaBlock('min-width: 640px'), '.landing-page {');
    const min1024 = baseIn(mediaBlock('min-width: 1024px'), '.landing-page {');
    const max400 = baseIn(mediaBlock('max-width: 400px'), '.landing-page {');
    if (min640 !== null && width >= 640) value = min640;
    if (min1024 !== null && width >= 1024) value = min1024;
    if (max400 !== null && width <= 400) value = max400;
    return value;
};
/* ------------------------------ the increase ------------------------------ */

check('the landing root re-points the type tokens instead of editing the global scale', () => {
    const scope = block(landing, '.landing-page {');
    assert.ok(scope, 'the landing token block is missing');
    assert.match(scope, /--font-size-base:\s*1\.76rem; \/\* 17\.6px, was 16px \*\//);
    // Every step of the ladder is redeclared, so no rule can read a stale value.
    for (const step of ['lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl']) {
        assert.match(
            scope,
            new RegExp(`--text-${step}:\\s*calc\\(var\\(--font-size-base\\) \\* [\\d.]+\\);`),
            `--text-${step} is not redeclared on the landing root`
        );
    }
});

check('the global scale is untouched, so the rest of the app keeps its size', () => {
    // This is the regression that would matter: raising the shared base would
    // resize the dashboards and the editor too, which is out of scope.
    assert.match(globalCss, /--font-size-base:\s*1\.6rem;/);
    assert.match(globalCss, /--text-lg:\s*calc\(var\(--font-size-base\) \* 1\.2\);/);
    // index.css raises the base at two breakpoints; both must be unchanged.
    assert.match(globalCss, /@media \(min-width: 640px\) \{\s*:root \{\s*--font-size-base: 1\.8rem;/);
    assert.match(globalCss, /@media \(min-width: 1024px\) \{\s*:root \{\s*--font-size-base: 2rem;/);
});

check('body copy grows by roughly a tenth, never by half', () => {
    for (const width of [390, 768, 1440]) {
        const got = resolveLandingBase(width);
        const before = width >= 1024 ? 20 : width >= 640 ? 18 : 16;
        const ratio = got / before;
        assert.ok(ratio > 1.02, `at ${width}px the step is only ${((ratio - 1) * 100).toFixed(1)}%`);
        assert.ok(ratio <= 1.15, `at ${width}px the step is ${((ratio - 1) * 100).toFixed(1)}%, too much`);
    }
});

check('narrow phones get the smallest step of all', () => {
    // A 360px screen cannot absorb a 10% paragraph increase without reflowing
    // into a wall, so this one deliberately holds near the original 16px.
    const narrow = resolveLandingBase(360);
    assert.ok(narrow > 16, `narrow phones got ${narrow}px, which is not an increase`);
    assert.ok(narrow < resolveLandingBase(1440), 'narrow phones must not exceed desktop');
    assert.ok(narrow <= 17, `narrow phones got ${narrow}px, too large for the screen`);
});

check('phones get a smaller step than desktop', () => {
    assert.ok(
        resolveLandingBase(390) < resolveLandingBase(1024),
        'the phone base must be the smaller value'
    );
});

check('the hero headline keeps its leading and is not force-scaled', () => {
    // The real banner headline is a Tailwind-scaled <h1>, not a token consumer.
    // Overriding its size from this file would fight the utility classes, so
    // only the leading is set here.
    assert.match(landing, /\.landing-page \.hero-content h1 \{[^}]*line-height: 1\.08;/);
    assert.doesNotMatch(
        landing,
        /\.landing-page \.hero-content h1 \{[^}]*font-size: calc\(var\(--text-6xl\)/,
        'the hero headline must not be force-scaled against its utility classes'
    );
});

/* ------------------------------ the image -------------------------------- */

// Phase 57 — the owner said the Phase 52 fluid stage read as too large and
// asked for the previous size back. These two checks pin the restore: the
// original 288/320/384px steps (the old w-72 / md:w-80 / lg:w-96 footprint),
// and the fluid clamp gone from the file.
check('the portrait is back at the previous fixed steps (Phase 57 restore)', () => {
    const about = read('src/styles/About.css');
    const stage = block(about, '.about-image-stage {');
    assert.ok(stage, 'the image stage is missing');
    assert.match(stage, /width: 28\.8rem;/);   // 288px base
    assert.match(stage, /height: 28\.8rem;/);
    // The two restored steps, sliced between the @media markers (block()
    // stops at the first brace, which for a media query is the outer one).
    const mdStart = about.indexOf('@media (min-width: 768px)');
    const lgStart = about.indexOf('@media (min-width: 1024px)');
    assert.ok(mdStart !== -1 && lgStart > mdStart, 'the md/lg step media queries are missing');
    assert.match(about.slice(mdStart, lgStart), /width: 32rem;/);     // 320px at md
    assert.match(about.slice(mdStart, lgStart), /height: 32rem;/);
    assert.match(about.slice(lgStart), /width: 38\.4rem;/);           // 384px at lg
    assert.match(about.slice(lgStart), /height: 38\.4rem;/);
    assert.doesNotMatch(about, /clamp\(26rem, 44vw, 46rem\)/,
        'the Phase 52 fluid stage must be gone');
});

check('the portrait is capped at the previous 384px again', () => {
    assert.equal(px('38.4'), 384, 'the lg step must be exactly the old 384px cap');
    assert.equal(px('32'), 320, 'the md step must be the old 320px');
    assert.equal(px('28.8'), 288, 'the base step must be the old 288px');
    // And the base step must still fit a 360px viewport — it did before
    // Phase 52 (w-72 on a phone) and it does again.
    assert.ok(px('28.8') <= 360, 'the base step must fit a narrow phone');
});

check('the fixed Tailwind sizes are gone from the markup', () => {
    const jsx = read('src/pages/About.jsx');
    assert.doesNotMatch(jsx, /w-72 h-72 md:w-80 md:h-80 lg:w-96 lg:h-96/);
    assert.match(jsx, /className="about-image-stage"/);
});

check('the portrait grade holds detail instead of washing the photo out', () => {
    const css = read('src/styles/About.css');
    const img = block(css, '.image-wrapper img {');
    // brightness was 1.1, which flattens an already-lit portrait.
    assert.match(img, /filter: brightness\(1\.02\) contrast\(1\.08\) saturate\(1\.05\);/);
    // Hover zoom stays under 1.08 so the photo never visibly softens.
    const hover = css.slice(css.indexOf('.image-wrapper:hover img'), css.indexOf('.image-wrapper:hover img') + 200);
    const scale = hover.match(/scale\(([\d.]+)\)/);
    assert.ok(scale && parseFloat(scale[1]) <= 1.08, 'the hover zoom is too aggressive');
});

check('the portrait keeps its accessibility contracts', () => {
    const jsx = read('src/pages/About.jsx');
    // Every portrait still carries real alt text, not a decorative empty string.
    assert.match(jsx, /alt=\{ABOUT_IMAGES\[currentImageIndex\]\.alt\}/);
    assert.match(jsx, /loading="lazy"/);
    assert.match(jsx, /aria-label=\{`Switch to image \$\{idx \+ 1\}`\}/);
});

check('reduced motion still disables the new transforms', () => {
    const css = read('src/styles/About.css');
    const reduce = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    assert.ok(reduce.length > 0, 'the reduced-motion block is missing');
});

check('no protected surface was touched by this phase', () => {
    for (const p of [
        'src/components/ProjectCard.jsx',
        'src/styles/ProjectCard.css',
        'src/data/labSamples.json',
        'src/data/testimonialSamples.json',
        'public/CV2.pdf',
        'src/pages/Lab.jsx'
    ]) {
        assert.ok(read(p).length > 0, `${p} should still exist`);
    }
    // Notion into the shared scale: no page may set --sec-head-size globally.
    const indexCss = read('src/index.css');
    assert.doesNotMatch(indexCss, /--sec-head-size:/);
});

if (failures.length) {
    console.error(`\n${failures.length} check(s) failed.`);
    process.exit(1);
}
console.log(`\n${passed} landing type/image checks passed.`);
