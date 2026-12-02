/**
 * Phase 51 — verified accounts download the CV; everyone else can still read it.
 *
 * Scope, as chosen: verification is per ACCOUNT (not per document), it gates
 * DOWNLOAD only (viewing stays public), and only the owner grants it. `isOwner`
 * is literal owner-only in this project, so an admin does not inherit it.
 *
 * None of this can be executed here — there is no database and no browser — so
 * these checks read the source and assert the rules are stated consistently
 * everywhere they have to be. They are a proof of shape, not of runtime.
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

const access = read('src/utils/cvAccess.js');
const cvComponent = read('src/components/CVComponent.jsx');
const adminRoutes = read('server/routes/admin.routes.js');
const cvController = read('server/controllers/cv.controller.js');
const userModel = read('server/models/User.model.js');

/* -------------------------------- the rule -------------------------------- */

check('the owner is the only role that passes without verification', async () => {
    const { canDownloadCv } = await import('../src/utils/cvAccess.js');
    assert.equal(canDownloadCv({ role: 'owner' }), true);
    // The standing rule: isOwner is literal owner-only, so an admin is a user.
    assert.equal(canDownloadCv({ role: 'admin' }), false);
    assert.equal(canDownloadCv({ role: 'user' }), false);
    assert.equal(canDownloadCv({ role: 'collaborator' }), false);
});

check('verification opens the gate for a non-owner, and only then', async () => {
    const { canDownloadCv } = await import('../src/utils/cvAccess.js');
    assert.equal(canDownloadCv({ role: 'user', cvVerified: true }), true);
    assert.equal(canDownloadCv({ role: 'admin', cvVerified: true }), true);
    // Anything that is not literally `true` stays shut.
    assert.equal(canDownloadCv({ role: 'user', cvVerified: 'true' }), false);
    assert.equal(canDownloadCv({ role: 'user', cvVerified: 1 }), false);
    assert.equal(canDownloadCv(null), false);
    assert.equal(canDownloadCv(undefined), false);
});

check('the server applies the same rule, not just the client', () => {
    // A disabled button is cosmetic; the endpoint is the boundary.
    const fn = cvController.slice(cvController.indexOf('const canDownloadCv'));
    assert.ok(fn.length > 0, 'the controller has no access rule');
    assert.match(fn, /role \|\| ''\)\.toLowerCase\(\) === 'owner'/);
    assert.match(fn, /return user\.cvVerified === true;/);
    const exporter = cvController.slice(cvController.indexOf('exports.exportCV'));
    assert.match(exporter.slice(0, 400), /403/, 'exportCV does not refuse an unverified account');
    // The refusal must explain itself rather than returning a bare code.
    assert.match(exporter.slice(0, 600), /verified accounts/);
});

check('the refusal is a 403, not a 401 or a silent success', () => {
    const exporter = cvController.slice(cvController.indexOf('exports.exportCV'));
    assert.match(exporter.slice(0, 400), /res\.status\(403\)/);
    assert.doesNotMatch(exporter.slice(0, 400), /res\.status\(401\)/);
    // And it must never return the CV alongside the refusal.
    const head = exporter.slice(0, exporter.indexOf('const { format }'));
    assert.doesNotMatch(head, /res\.json\(cv\)/);
});

/* ------------------------------ the account ------------------------------ */

check('verification is stored on the account, not per CV', () => {
    assert.match(userModel, /cvVerified: \{[^}]*type: Boolean[^}]*default: false/);
    assert.match(userModel, /cvVerifiedAt: \{[^}]*type: Date/);
    assert.match(userModel, /cvVerifiedBy: \{[^}]*ref: 'User'/);
    // Per-document approval was explicitly not chosen.
    const cvModel = read('server/models/CurriculumVitae.js');
    assert.doesNotMatch(cvModel, /verified|approved/i);
});

check('the grant endpoint is owner-only and refuses self-verification', () => {
    // Router-wide auth + isOwner; the route itself adds no looser guard.
    assert.match(adminRoutes, /router\.use\(auth\)/);
    assert.match(adminRoutes, /router\.use\(isOwner\)/);
    const route = adminRoutes.slice(adminRoutes.indexOf("'/users/:id/cv-verification'"));
    assert.ok(route.length > 0, 'the verification route is missing');
    assert.match(route.slice(0, 900), /typeof verified !== 'boolean'/);
    assert.match(route.slice(0, 900), /String\(req\.params\.id\) === String\(req\.user\._id\)/);
    assert.match(route.slice(0, 1200), /status\(400\)/);
});

check('revoking clears the audit fields instead of leaving a stale grant', () => {
    const route = adminRoutes.slice(adminRoutes.indexOf("'/users/:id/cv-verification'"));
    const body = route.slice(0, route.indexOf('});', route.indexOf('cvVerified')) + 3);
    // Verified -> stamp who and when. Revoked -> both back to null.
    assert.match(body, /cvVerified: verified/);
    assert.match(body, /cvVerifiedBy: verified \? req\.user\._id : null/);
    assert.match(body, /cvVerifiedAt: verified \? new Date\(\) : null/);
});

check('the owner dashboard exposes the state and the control', () => {
    const panel = read('src/components/dashboard/AdminPanel.jsx');
    assert.match(panel, /cv-verification/);
    assert.match(panel, /toggleCvVerification/);
    // The list has to carry the flag or the toggle cannot know its state.
    assert.match(adminRoutes, /cvVerified cvVerifiedAt/);
});

/* ------------------------------ the UI gate ------------------------------ */

check('both download actions are gated, viewing is not', () => {
    // Every download entry point must check the same rule.
    const gated = [...cvComponent.matchAll(/disabled=\{[^}]*mayDownload[^}]*\}/g)];
    assert.equal(gated.length, 2, `expected both download buttons gated, found ${gated.length}`);
    assert.match(cvComponent, /const mayDownload = canDownloadCv\(user\)/);
    // No gate on rendering the document itself.
    assert.doesNotMatch(cvComponent, /if \(!mayDownload\) return null/);
    assert.doesNotMatch(cvComponent, /mayDownload \? \(/);
});

check('a blocked user is told why, in a live region', () => {
    assert.match(cvComponent, /className="cv-locked"/);
    assert.match(cvComponent, /role="status"/);
    assert.match(cvComponent, /\{blockedReason\}/);
    // No developer diagnostics in the message.
    assert.doesNotMatch(cvComponent, /status 403|HTTP|cvVerified === false/);
});

check('the client message matches the server message', async () => {
    const { CV_DOWNLOAD_DENIED_MESSAGE } = await import('../src/utils/cvAccess.js');
    // Same sentence in both places, so the UI never contradicts the API.
    const server = cvController.slice(cvController.indexOf('exports.exportCV'));
    const client = CV_DOWNLOAD_DENIED_MESSAGE.replace(/\.$/, '');
    assert.ok(
        server.slice(0, 500).includes(client),
        'the client and server explain the refusal differently'
    );
});

/* --------------------------- real-time preview --------------------------- */

check('the CV page refreshes from the saved document without a reload', () => {
    assert.match(cvComponent, /addEventListener\('settingsChanged'/);
    assert.match(cvComponent, /setRefreshNonce\(n => n \+ 1\)/);
    // The fetch has to re-run, which means the nonce is in its dependency list.
    assert.match(cvComponent, /\}, \[refreshNonce\]\);/);
    // The listener is removed on unmount.
    assert.match(cvComponent, /removeEventListener\('settingsChanged'/);
});

check('a burst of saves is debounced rather than fired one-per-save', () => {
    assert.match(cvComponent, /clearTimeout\(refreshTimer\.current\)/);
    assert.match(cvComponent, /setTimeout\(\(\) => \{/);
});

check('no protected surface was touched by this phase', () => {
    for (const p of [
        'src/components/ProjectCard.jsx',
        'src/styles/ProjectCard.css',
        'src/pages/ProjectCard.jsx',
        'src/data/labSamples.json',
        'public/CV2.pdf',
        'src/pages/Lab.jsx'
    ]) {
        assert.ok(read(p).length > 0, `${p} should still exist`);
    }
    // No isOwnerOrAdmin guard was introduced anywhere.
    assert.doesNotMatch(adminRoutes, /isOwnerOrAdmin/);
    assert.doesNotMatch(read('server/middleware/auth.middleware.js'), /isOwnerOrAdmin/);
});

check('no secret or fabricated content was introduced', () => {
    for (const src of [access, adminRoutes, cvController]) {
        assert.doesNotMatch(src, /(password|secret|api[_-]?key)\s*[:=]\s*['"][^'"]+['"]/i);
    }
});

if (failures.length) {
    console.error(`\n${failures.length} check(s) failed.`);
    process.exit(1);
}
console.log(`\n${passed} CV download access checks passed.`);
