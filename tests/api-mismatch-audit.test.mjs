/**
 * Phase 55 regression checks (extended Phase 58): API mismatch audit.
 *
 * The running app's client calls must match the Express routes (path +
 * method) with zero gaps, and the parity auditor itself must not report
 * phantoms. Two auditor bugs produced 101 false mismatches before this
 * phase:
 *
 *   1. `this.get('/api/...')` calls (old full-prefix convention) were not
 *      stripped of the `/api` prefix the way `fetch`/literal collection
 *      already was, so they were compared as `/api/api/...` and every one
 *      of them looked like a 404 even though the route exists.
 *   2. the options window for `fetch(...)` / `request(...)` ended at the
 *      first `)`; a long body argument put the real `method: 'POST'` past
 *      the window, so a genuine POST was reported as a phantom GET.
 *
 * Phase 58 closed a third, coverage-shaped blind spot: endpoint *maps*
 * (e.g. the PUBLIC_ENDPOINTS table, whose values are handed to request()
 * through a variable) were invisible to every collector, so
 * GET /api/public/lab 404'd on every page load for months while the audit
 * still reported zero live gaps. The map collector is now pinned below.
 *
 * The remaining reported mismatches are real and live only in four
 * orphaned files that the app never imports (pre-migration API shapes).
 *
 * Node-only static checks via the auditor's own module — no DB, no
 * network, no browser. Confidential.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { analyse } = require(path.join(root, 'server/scripts/check-endpoint-parity.js'));

let passed = 0;
const check = (name, fn) => {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
};

const { live, legacy, matched, missing, routes, calls } = analyse();
const missingPaths = new Map(missing.map(m => [`${m.method} ${m.path}`, m]));

/* ------------------------------ the headline ----------------------------- */

check('the live app has zero API mismatches (path + method)', () => {
    assert.equal(live.length, 0, JSON.stringify(live, null, 2));
    assert.ok(calls.length > 300, 'sanity: the audit actually collected live calls');
    assert.ok(routes.length > 300, 'sanity: the audit actually collected server routes');
});

/* ------------------------- auditor bug 1: prefix -------------------------- */

check('no reported gap has a doubled /api/api prefix (phantom class)', () => {
    for (const m of missing) {
        assert.ok(!m.path.startsWith('/api/api/'), `doubled prefix: ${m.method} ${m.path}`);
    }
});

check('full-prefix legacy calls now match their real routes', () => {
    // api/api.service.js calls this.get('/api/collaborators') — the route
    // exists (GET /api/collaborators). Before the fix this was a phantom gap.
    assert.ok(!missingPaths.has('GET /collaborators'), 'GET /collaborators must match, not mismatch');
    // this.get('/api/emails') — GET /api/emails exists.
    assert.ok(!missingPaths.has('GET /emails'), 'GET /emails must match, not mismatch');
});

/* ------------------------ auditor bug 2: method window -------------------- */

check('a long-body fetch keeps its real method (POST, not phantom GET)', () => {
    // services/tracking.service.js sends POST /api/tracking/pageview with a
    // ~320-char body; the old window (first `)` within 300 chars) missed the
    // method and reported GET. The server route is POST.
    assert.ok(!missingPaths.has('GET /tracking/pageview'), 'the pageview POST must be recognised');
});

/* --------------------- what genuinely remains, and where ------------------ */

check('all remaining mismatches live in the four known orphaned files', () => {
    const knownOrphans = new Set([
        'api/api.service.js',
        'services/aiAssistant.service.js',
        'src/services/apiProxy.js',
        'src/services/aiservice.js'
    ]);
    const sources = new Set(legacy.map(g => g.source));
    assert.ok(sources.size > 0, 'sanity: the orphaned files still report (their endpoints were retired)');
    for (const src of sources) {
        assert.ok(knownOrphans.has(src), `unexpected file with API mismatches: ${src}`);
    }
    // And they are all classified legacy (unreachable from main.jsx) —
    // if a live file ever starts mismatching, this must fail loudly.
    assert.equal(live.length, 0);
});

check('the retired endpoints really are absent from the server (no fake "fix")', () => {
    // These legacy calls point at pre-migration shapes. They must remain
    // reported (legacy) rather than "resolved" by adding stub endpoints:
    // /portfolio-editor/* (now /portfolio/*), /user/* (now /profile/*),
    // /files/* (now /media/files/*), /conversations (now /ai/conversations),
    // /ai/voices and /ai/speech never existed.
    const mustRemain = [
        'GET /portfolio-editor/config',
        'GET /user/profile',
        'POST /files/upload',
        'GET /conversations',
        'GET /ai/voices',
        'POST /ai/speech'
    ];
    for (const key of mustRemain) {
        const m = missingPaths.get(key);
        assert.ok(m, `expected ${key} to still be a (legacy) gap`);
        assert.equal(m.legacy, true, `${key} must be a legacy gap, not a live one`);
    }
});

check('strict mode stays green because legacy gaps do not fail it', () => {
    // The auditor's --strict contract: exit 1 only on live gaps.
    const src = require('fs').readFileSync(path.join(root, 'server/scripts/check-endpoint-parity.js'), 'utf8');
    assert.match(src, /if \(strict && live\.length\) process\.exitCode = 1;/);
});

/* ------------- Phase 58: endpoint maps are inside the audit net ---------- */

check('endpoint-map calls (src/services) are collected by the audit', () => {
    // The PUBLIC_ENDPOINTS table passes its values to request() through a
    // variable — no collector saw them until the Phase 58 map collector.
    // If coverage regresses, /lab/public must reappear as a live gap, and
    // the `live.length === 0` checks above would fail loudly.
    const { collectFrontendCalls } = require(path.join(root, 'server/scripts/check-endpoint-parity.js'));
    const calls = collectFrontendCalls();
    const lab = calls.find(c => c.path === '/lab/public' && c.source === 'src/services/publicContent.js');
    assert.ok(lab, 'GET /lab/public (the real Phase 42 public grid) must be collected');
    assert.equal(lab.method, 'GET');
    assert.equal(lab.legacy, false);
});

check('the retired /public/lab mapping is gone from the client', () => {
    // The old mapping 404'd on every page load (the public Lab section
    // silently fell back to its snapshot). Pin the fix so nobody reintroduces
    // the wrong mount: the Lab router lives at /api/lab, not /api/public.
    const { collectFrontendCalls } = require(path.join(root, 'server/scripts/check-endpoint-parity.js'));
    const calls = collectFrontendCalls();
    assert.ok(!calls.some(c => c.path === '/public/lab'), 'GET /public/lab must not be called anymore');
});

console.log(`\napi-mismatch-audit: ${passed} checks passed`);
console.log(`  (audit summary: ${routes.length} server routes, ${calls.length} client calls, ${matched.length} matched, ${missing.length} legacy gaps, ${live.length} live gaps)`);
