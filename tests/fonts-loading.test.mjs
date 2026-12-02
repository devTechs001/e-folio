/**
 * Phase 49 regression checks: the site uses the fonts index.css defines, the new
 * showcase entry is wired, the projects page paints before the network settles,
 * and the testimonials feed stops re-rendering and re-compositing while you
 * scroll.
 *
 * Node-only static checks — no DB, no network, no browser. Confidential.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const json = rel => JSON.parse(read(rel));

let passed = 0;
const check = (name, fn) => {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
};

/* ---------------------------------- fonts ---------------------------------- */

check('index.css defines the typeface the site actually uses', () => {
    const css = read('src/index.css');
    // Poppins is imported and set as the base family.
    assert.match(css, /@import url\(https:\/\/fonts\.googleapis\.com\/css2\?family=Poppins/);
    assert.match(css, /\*\s*\{[\s\S]*?font-family: 'Poppins', sans-serif;/);
    assert.match(css, /body\s*\{[\s\S]*?font-family: 'Poppins', sans-serif;/);
});

check('no component overrides the typeface any more', () => {
    const files = [
        'src/styles/Header.css',
        'src/styles/Footer.css',
        'src/styles/LandingPage.css',
        'src/styles/CVComponent.css'
    ];
    for (const file of files) {
        const css = read(file);
        // Inherit/monospace are legitimate; a second display face is not.
        const families = [...css.matchAll(/font-family:\s*([^;]+);/g)]
            .map(m => m[1].trim())
            .filter(value => !value.includes('inherit') && !value.includes('monospace'));
        for (const family of families) {
            assert.match(family, /'Poppins'/, `${file} still sets ${family}`);
        }
    }
});

check('nothing references Orbitron, which is no longer loaded', () => {
    // A Tailwind class like font-['Orbitron'] is live styling, not config — it
    // really does render an unloaded family. Theme presets carried the same
    // family in metadata; that field is now the site typeface.
    const offenders = [];
    const walk = dir => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (/\.(jsx?|css)$/.test(entry.name)) {
                if (fs.readFileSync(full, 'utf8').includes('Orbitron')) {
                    offenders.push(path.relative(root, full));
                }
            }
        }
    };
    walk(path.join(root, 'src'));
    assert.deepEqual(offenders, [], `still reference an unloaded family: ${offenders.join(', ')}`);
});

check('the families the editors let users pick stay loaded', () => {
    // Inter and Montserrat are options in the CV and portfolio font pickers, and
    // ThemeContext writes fontBody onto the body. Dropping them from the font
    // request would silently degrade a working feature to a system fallback.
    const url = (read('index.html').match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"]+/) || [''])[0];
    // Escaped for a RegExp: Fira+Code appears literally in the URL.
    for (const family of ['Inter', 'Montserrat', 'Fira\\+Code']) {
        assert.match(url, new RegExp(`family=${family}:`), `${family} disappeared from the font request`);
    }
    // And the pickers still offer them.
    assert.match(read('src/components/dashboard/CVEditorStyled.jsx'), /value="Montserrat, sans-serif"/);
    assert.match(read('src/components/dashboard/PortfolioEditorStyled.jsx'), /value="Inter, sans-serif"/);
});

check('the font request no longer downloads unused families', () => {
    const html = read('index.html');
    // Only the request URL matters — the surrounding comment names the families
    // it removed, which is documentation, not a download.
    const url = (html.match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"]+/) || [''])[0];
    assert.match(url, /family=Poppins:/);
    // Fira Code is the real monospace used by code blocks; keep it.
    assert.match(url, /family=Fira\+Code:/);
    // Orbitron is the only family removed: it was chrome, never a user option.
    assert.ok(!url.includes('Orbitron'), 'Orbitron is still requested');
});

/* ------------------------------- showcase entry ---------------------------- */

check('AuraStudio 3D is a complete showcase record', () => {
    const { projects } = json('src/data/projectShowcase.json');
    const entry = projects.find(p => p.slug === 'aurastudio-3d');
    assert.ok(entry, 'the AuraStudio 3D entry is missing');
    assert.equal(entry.url, 'https://aura-keyz.netlify.app/showcase');
    assert.equal(entry.status, 'live');
    // Every field the card renders must be present, or it renders a blank block.
    for (const key of ['title', 'label', 'description', 'linkLabel', 'category']) {
        assert.ok(String(entry[key] || '').trim(), `missing ${key}`);
    }
    assert.ok(entry.features.length >= 3);
    assert.ok(entry.securityNotes.length >= 1);
    assert.equal(entry.verifiedAt, '2026-11-03');
});

check('the showcase keeps unique slugs and urls', () => {
    const { projects } = json('src/data/projectShowcase.json');
    assert.ok(projects.length >= 4);
    assert.equal(new Set(projects.map(p => p.slug)).size, projects.length);
    assert.equal(new Set(projects.map(p => p.url)).size, projects.length);
    // Appended, not inserted: the earlier records keep their positions.
    assert.equal(projects[0].slug, 'cellarkeep-client-portal');
    assert.equal(projects[1].slug, 'homescape-property-marketplace');
    assert.equal(projects[2].slug, 'pro-studio-master');
});

check('no showcase record points at a dead domain', () => {
    const blob = read('src/data/projectShowcase.json');
    assert.doesNotMatch(blob, /homescape-pro\.netlify\.app/);
    assert.match(blob, /https:\/\/home-scape-platform\.netlify\.app\//);
});

/* ------------------------------ projects loading --------------------------- */

check('the projects page never renders a blank full-page loader', () => {
    const src = read('src/pages/Projects.jsx');
    // The old early return replaced the entire page with a spinner.
    assert.doesNotMatch(src, /if \(loading\) \{\s*return \(\s*<section className="min-h-screen/);
    // It now keeps its shell and shows skeletons in place of the grid.
    assert.match(src, /if \(loading && !projects\.length\)/);
    assert.match(src, /className="project-skeleton"/);
    assert.match(src, /aria-busy="true"/);
});

check('the skeleton reserves the same space as the real cards', () => {
    const css = read('src/styles/Projects.css');
    assert.match(css, /\.project-skeleton \{/);
    assert.match(css, /\.project-skeleton__media \{/);
    assert.match(css, /\.project-skeleton__line \{/);
    // A shimmer is decorative: it must stop for reduced-motion visitors.
    const block = css.slice(css.indexOf('.project-skeleton {'));
    assert.match(block, /@media \(prefers-reduced-motion: reduce\)/);
});

check('the saved catalogue paints before the request settles', () => {
    const src = read('src/pages/Projects.jsx');
    // The bundled copy is rendered on first load, then reconciled with the API.
    assert.match(src, /Phase 49 — paint the saved copy first/);
    assert.match(src, /const early = getSnapshotSection\('projects'\)\.projects;/);
    assert.match(src, /if \(!loadedOnceRef\.current\) \{/);
    assert.match(src, /setContentSource\('snapshot'\)/);
    // It must never be labelled as live data.
    assert.doesNotMatch(
        src.slice(src.indexOf('const early ='), src.indexOf('if (!loadedOnceRef.current) setLoading(true);')),
        /setContentSource\('live'\)/
    );
});

/* ---------------------------- testimonials scrolling ---------------------- */

check('an unchanged poll does not re-render the testimonial list', () => {
    const src = read('src/pages/Testimonials.jsx');
    assert.match(src, /const feedSignature = \(list\) =>/);
    // The previous array identity is kept when the signature matches.
    assert.match(src, /setItems\(previous => \(feedSignature\(previous\) === feedSignature\(display\) \? previous : display\)\);/);
    // The signature covers what a visitor can actually see.
    for (const field of ['item.id', 'item.likes', 'item.rating']) {
        assert.ok(src.includes(field), `signature ignores ${field}`);
    }
});

check('the static hero panel no longer forces a backdrop blur', () => {
    const css = read('src/styles/TestimonialsPage.css');
    const hero = css.slice(css.indexOf('.tst-hero {'), css.indexOf('.tst-hero-copy'));
    // Check declarations, not prose: the comment explains what was removed.
    assert.doesNotMatch(hero, /^\s*backdrop-filter\s*:/m, 'the hero still blurs its backdrop');
    assert.match(hero, /Phase 49/);
});

check('offscreen testimonial cards skip layout and paint', () => {
    const css = read('src/styles/TestimonialsPage.css');
    assert.match(css, /\.tst-grid--scroll > \.tst-card,\s*\.tst-grid--scroll > \.tst-row \{/);
    const block = css.slice(css.indexOf('content-visibility: auto'));
    assert.match(css, /content-visibility: auto;/);
    assert.match(css, /contain-intrinsic-size: auto 320px;/);
    assert.ok(block.length > 0);
});

check('the modal keeps its blur but is promoted before it opens', () => {
    const css = read('src/styles/TestimonialsPage.css');
    const at = css.indexOf('backdrop-filter: blur(6px)');
    assert.ok(at > -1, 'the modal backdrop lost its blur');
    const block = css.slice(at, at + 200);
    assert.match(block, /will-change: opacity;/);
    assert.match(block, /contain: layout paint;/);
});

/* -------------------------------- guardrails ------------------------------- */

check('no new listener or timer was added to the scroll path', () => {
    const src = read('src/pages/Testimonials.jsx') + read('src/pages/Projects.jsx');
    // Scrolling must not be turned into JS work; the existing poll is unchanged.
    assert.doesNotMatch(src, /addEventListener\('scroll',\s*\(\)\s*=>\s*\{[\s\S]{0,200}setItems/);
    assert.match(src, /setInterval\(refresh, 30000\)/);
});

check('no secret or public diagnostic was introduced', () => {
    const blob = read('src/pages/Projects.jsx') + read('src/pages/Testimonials.jsx')
        + read('src/styles/Projects.css') + read('src/styles/TestimonialsPage.css')
        + read('index.html');
    assert.doesNotMatch(blob, /AIza[0-9A-Za-z_\-]{20,}|ghp_[A-Za-z0-9]{20,}|mongodb\+srv:\/\//);
});

check('the protected card surfaces were not touched', () => {
    for (const file of ['src/components/ProjectCard.jsx', 'src/styles/ProjectCard.css']) {
        const text = read(file);
        assert.ok(!text.includes('project-skeleton'), `${file} absorbed the skeleton`);
        assert.ok(!text.includes('content-visibility'), `${file} absorbed the perf rule`);
    }
});

console.log(`\n${passed} font and loading checks passed.`);
