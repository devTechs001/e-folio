/**
 * Phase 54 regression checks: the dashboard's add-project modal has a URL
 * system that fetches the live project site server-side and prefills the
 * form with the site's real details (title, description, images, tech
 * stack, links) in the Project schema shape, so saving auto-publishes the
 * project onto the public projects page.
 *
 * Includes a real functional test: the parser runs against a fixture page,
 * and the fetch/reader/parse pipeline runs against a local HTTP server
 * (loopback is rejected for production callers, which is tested too).
 * No external network, no DB, no browser. Confidential.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

const svc = require(path.join(root, 'server/services/siteFetcher.service.js'));

let passed = 0;
const check = (name, fn) => {
    const run = async () => {
        const r = fn();
        if (r && typeof r.then === 'function') await r;
        passed += 1;
        console.log(`  ok  ${name}`);
    };
    PENDING.push(run);
};

const PENDING = [];

const FIXTURE = `<!doctype html>
<html><head>
<title>HomeScape Platform — Property Discovery | HomeScape</title>
<meta name="description" content="Meta description fallback that must lose to the Open Graph one.">
<meta property="og:title" content="HomeScape Platform — Property Discovery">
<meta property="og:description" content="Explore property listings, compare options, and discover living spaces.">
<meta property="og:image" content="/hero.webp">
<meta name="generator" content="Next.js">
<script src="/_next/static/chunks/main.js"></script>
</head><body data-reactroot>
<main><h1>Find your space</h1>
<p>HomeScape Platform helps users explore property listings, compare options, and discover living spaces with an elegant and responsive experience.</p>
<img src="/homes/1.jpg" alt="Home 1"><img src="/homes/2.jpg" alt="Home 2">
<img src="data:image/gif;base64,R0lGOD" alt="spacer">
</main></body></html>`;

/* ------------------------------ parser (real) ---------------------------- */

check('parseSiteHtml extracts the real title, cleaned of the domain suffix', () => {
    const p = svc.parseSiteHtml(FIXTURE, 'https://home-scape.netlify.app/');
    assert.equal(p.title, 'HomeScape Platform');
});

check('parseSiteHtml prefers og:description over the plain meta description', () => {
    const p = svc.parseSiteHtml(FIXTURE, 'https://home-scape.netlify.app/');
    assert.equal(p.description, 'Explore property listings, compare options, and discover living spaces.');
});

check('parseSiteHtml finds the first substantial paragraph as fullDescription', () => {
    const p = svc.parseSiteHtml(FIXTURE, 'https://home-scape.netlify.app/');
    assert.match(p.fullDescription, /property listings, compare options/);
});

check('parseSiteHtml resolves relative images to absolute and skips data URLs', () => {
    const p = svc.parseSiteHtml(FIXTURE, 'https://home-scape.netlify.app/');
    assert.equal(p.images.length, 3);
    assert.equal(p.images[0].url, 'https://home-scape.netlify.app/hero.webp');
    assert.equal(p.images[1].url, 'https://home-scape.netlify.app/homes/1.jpg');
    assert.equal(p.images[2].url, 'https://home-scape.netlify.app/homes/2.jpg');
    for (const img of p.images) assert.ok(!img.url.startsWith('data:'));
    for (const img of p.images) assert.equal(img.caption, '');
});

check('parseSiteHtml detects the tech stack from generator meta and signatures', () => {
    const p = svc.parseSiteHtml(FIXTURE, 'https://home-scape.netlify.app/');
    assert.deepEqual(p.technologies, ['Next.js', 'React', 'Netlify']);
});

check('parseSiteHtml maps links: live always, netlify only for netlify hosts', () => {
    const net = svc.parseSiteHtml(FIXTURE, 'https://home-scape.netlify.app/');
    assert.equal(net.links.live, 'https://home-scape.netlify.app/');
    assert.equal(net.links.netlify, 'https://home-scape.netlify.app/');
    const other = svc.parseSiteHtml(FIXTURE, 'https://demo.example.com/');
    assert.equal(other.links.live, 'https://demo.example.com/');
    assert.equal(other.links.netlify, '');
});

check('parseSiteHtml never invents data for a bare page', () => {
    const p = svc.parseSiteHtml('<html><head><title>x</title></head><body><p>hi</p></body></html>', 'https://bare.example.com/');
    assert.equal(p.title, ''); // "x" is under the 3-char minimum
    assert.equal(p.description, '');
    assert.equal(p.fullDescription, '');
    assert.deepEqual(p.technologies, []);
    assert.deepEqual(p.images, []);
});

/* ------------------------------ SSRF guard (real) ------------------------ */

check('assertSafeUrl rejects loopback, private, link-local and non-http URLs', async () => {
    const bad = [
        'http://127.0.0.1:3000/',
        'http://localhost/admin',
        'http://10.1.2.3/',
        'http://192.168.0.9/',
        'http://172.16.5.5/',
        'http://169.254.169.254/latest/meta-data/',
        'http://0.0.0.0:8080/',
        'http://[::1]/',
        'file:///etc/passwd',
        'ftp://example.com/x'
    ];
    for (const url of bad) {
        await assert.rejects(() => svc.assertSafeUrl(url), /cannot be fetched|Only http/, url);
    }
});

check('isPrivateAddress classifies public, private and mapped addresses', () => {
    assert.equal(svc.isPrivateAddress('8.8.8.8'), false);
    assert.equal(svc.isPrivateAddress('93.184.216.34'), false);
    assert.equal(svc.isPrivateAddress('127.0.0.1'), true);
    assert.equal(svc.isPrivateAddress('172.16.5.5'), true);
    assert.equal(svc.isPrivateAddress('203.0.113.7'), true); // documentation range
    assert.equal(svc.isPrivateAddress('::ffff:127.0.0.1'), true); // v4-mapped loopback
    assert.equal(svc.isPrivateAddress('fe80::1'), true); // link-local
    assert.equal(svc.isPrivateAddress('2606:4700:4700::1111'), false); // public v6
});

/* --------------------------- pipeline (local server) --------------------- */

check('fetchSiteHtml blocks a loopback target for production callers', async () => {
    await assert.rejects(() => svc.fetchSiteHtml('http://127.0.0.1:9/'), /cannot be fetched/);
});

check('fetch pipeline: local server -> bounded fetch -> real preview', async () => {
    const server = http.createServer((req, res) => {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(FIXTURE);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    try {
        const { html, finalUrl } = await svc.fetchSiteHtml(`http://127.0.0.1:${port}/`, { skipSafetyCheck: true });
        assert.equal(finalUrl, `http://127.0.0.1:${port}/`);
        const preview = svc.parseSiteHtml(html, finalUrl);
        assert.equal(preview.title, 'HomeScape Platform');
        assert.equal(preview.description, 'Explore property listings, compare options, and discover living spaces.');
        assert.equal(preview.images.length, 3);
        assert.equal(preview.technologies.length, 2); // Next.js + React (no netlify host)
    } finally {
        server.close();
    }
});

check('fetch pipeline: a page over the 2MB cap is refused, not truncated', async () => {
    const block = `<p>${'a'.repeat(1000)}</p>`; // ~1KB per block
    const big = `<!doctype html><html><body>${block.repeat(2100)}</body></html>`; // ~2.1MB
    const server = http.createServer((req, res) => {
        res.writeHead(200, { 'content-type': 'text/html' });
        res.end(big);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    try {
        await assert.rejects(
            () => svc.fetchSiteHtml(`http://127.0.0.1:${port}/`, { skipSafetyCheck: true }),
            /too large/
        );
    } finally {
        server.close();
    }
});

/* ------------------------------ server wiring ---------------------------- */

check('POST /fetch-from-url is owner-only, rate limited, and declared before /:id', () => {
    const routes = read('server/routes/projects.routes.js');
    const protect = routes.indexOf('router.use(protect);');
    const fetchRoute = routes.indexOf("router.post('/fetch-from-url', isOwner, rateLimiter(10), fetchProjectFromUrl)");
    const mainRoute = routes.indexOf("router.route('/')");
    assert.ok(protect >= 0 && fetchRoute > protect, 'must sit behind auth');
    assert.ok(fetchRoute < mainRoute, 'must be declared before the main routes');
    assert.match(routes, /fetchProjectFromUrl\s*\n\}\s*=\s*require\('\.\.\/controllers\/projectController'\)/);
});

check('the controller validates the body and answers with schema-shaped preview', () => {
    const controller = read('server/controllers/projectController.js');
    assert.match(controller, /exports\.fetchProjectFromUrl = asyncHandler/);
    assert.match(controller, /A project site URL is required/);
    assert.match(controller, /parseSiteHtml\(html, finalUrl\)/);
    assert.match(controller, /No readable project details were found/);
});

check('the fetch is bounded: 8s timeout, 2MB cap, custom user agent', () => {
    const service = read('server/services/siteFetcher.service.js');
    assert.match(service, /FETCH_TIMEOUT_MS = 8000/);
    assert.match(service, /MAX_BODY_BYTES = 2 \* 1024 \* 1024/);
    assert.match(service, /AbortSignal\.timeout\(FETCH_TIMEOUT_MS\)/);
    assert.match(service, /user-agent.*USER_AGENT/);
});

/* ------------------------------ dashboard modal -------------------------- */

check('the add-project modal gets the URL block via an optional prop (create only)', () => {
    const modal = read('src/components/dashboard/ProjectManagerEnhanced.jsx');
    // Documented optional prop, off by default.
    assert.match(modal, /allowUrlFetch = false/);
    // The CREATE usage opts in...
    const createBlock = modal.slice(modal.indexOf('show={showAddModal}'), modal.indexOf('show={showEditModal}'));
    assert.match(createBlock, /allowUrlFetch/);
    // ...the EDIT usage does not.
    const editBlock = modal.slice(modal.indexOf('show={showEditModal}'), modal.indexOf('<ImageGalleryModal'));
    assert.doesNotMatch(editBlock, /allowUrlFetch/);
});

check('the modal calls the new endpoint and prefills only empty fields', () => {
    const modal = read('src/components/dashboard/ProjectManagerEnhanced.jsx');
    assert.match(modal, /ApiService\.request\('\/projects\/fetch-from-url', \{\s*method: 'POST'/);
    assert.match(modal, /!project\.title && preview\.title/);
    assert.match(modal, /!project\.description && preview\.description/);
    assert.match(modal, /(!project\.technologies \|\| project\.technologies\.length === 0)/);
    assert.match(modal, /(!project\.images \|\| project\.images\.length === 0)/);
    assert.match(modal, /!nextLinks\.live && preview\.links\?\.live/);
    assert.match(modal, /!nextLinks\.netlify && preview\.links\?\.netlify/);
});

check('fetching never publishes: only Save creates the project', () => {
    const modal = read('src/components/dashboard/ProjectManagerEnhanced.jsx');
    const handler = modal.slice(modal.indexOf('const handleFetchSite'), modal.indexOf('const handleSubmit'));
    assert.doesNotMatch(handler, /createProject/);
    assert.doesNotMatch(handler, /onSave\(/);
    // The existing publish chain is intact: save -> create -> sync -> public cache refresh.
    const add = modal.slice(modal.indexOf('const handleAddProject'), modal.indexOf('const handleUpdateProject'));
    assert.match(add, /ApiService\.createProject\(projectData\)/);
    assert.match(add, /publishProjectsChanged\(\)/);
    assert.match(add, /\/public\/projects\/refresh/);
});

check('the newProject state and reset carry the netlify link the schema has', () => {
    const modal = read('src/components/dashboard/ProjectManagerEnhanced.jsx');
    assert.match(modal, /netlify: ''/);
    const resets = (modal.match(/netlify: ''/g) || []).length;
    assert.ok(resets >= 2, 'both the initial state and resetForm must include netlify');
});

/* ------------------------------ run -------------------------------------- */

await (async () => {
    for (const run of PENDING) await run();
})().catch(err => {
    console.error(err);
    process.exitCode = 1;
});

console.log(`\nproject-url-import: ${passed} checks passed`);
