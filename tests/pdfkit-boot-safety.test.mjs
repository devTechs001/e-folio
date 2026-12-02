/**
 * Phase 61 — pdfkit must never sit on the server's startup require chain.
 *
 * Production runs Node 18, which cannot require() ESM-only packages. The
 * Phase 60 `pdfkit@^0.21.0` (fontkit 3.x, ESM-only) was required at the top
 * of ExportService.js, so `server.js -> compat.routes -> ExportService`
 * threw ERR_REQUIRE_ESM at boot and the whole backend crash-looped.
 *
 * These Node-only checks pin the fix:
 *   1. pdfkit + fontkit are pinned to exact CJS-safe versions (no carets).
 *   2. ExportService loads pdfkit lazily inside exportToPDF only.
 *   3. The production crash chain (compat.routes) still loads.
 *   4. fontkit resolves to a CommonJS entry (the Node 18 rule).
 *   5. The PDF path still produces a real PDF.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const require = createRequire(import.meta.url);

let passed = 0;
const check = (name, fn) => {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
};

check('pdfkit and fontkit are pinned to exact CJS-safe versions', () => {
    const deps = JSON.parse(read('server/package.json')).dependencies;
    // Exact pins (no ^ or ~): a caret would let a future ESM-only release
    // back in and re-break the Node 18 boot.
    assert.equal(deps.pdfkit, '0.15.2', 'pdfkit must be pinned to 0.15.2 exactly');
    assert.equal(deps.fontkit, '1.9.0', 'fontkit must be pinned to 1.9.0 exactly (CJS entry under pdfkit ^1.8.1)');
});

check('ExportService does not require pdfkit at module level', () => {
    // Strip block comments so prose mentioning the pattern cannot fool the
    // check (the very comment that documents this bug used to trip it).
    const src = read('server/services/ExportService.js').replace(/\/\*[\s\S]*?\*\//g, '');
    const methodAt = src.indexOf('async exportToPDF');
    assert.ok(methodAt > 0, 'exportToPDF must still exist');
    // The single pdfkit require must live inside exportToPDF — never in the
    // top-level require block.
    const firstRequire = src.indexOf("require('pdfkit')");
    assert.ok(firstRequire > 0, 'pdfkit must still be required (lazily)');
    assert.ok(firstRequire > methodAt, 'the pdfkit require must be inside exportToPDF, not at module level');
    assert.equal(firstRequire, src.lastIndexOf("require('pdfkit')"), 'exactly one pdfkit require');
});

check('the production crash chain (compat.routes) loads', () => {
    // This is the exact module chain that died with ERR_REQUIRE_ESM in
    // production: server.js -> routes/compat.routes -> services/ExportService.
    require(path.join(root, 'server/routes/compat.routes.js'));
});

check('fontkit resolves to a CommonJS entry (Node 18 rule)', () => {
    // Resolve from the SERVER context: pdfkit/fontkit install under
    // server/node_modules, not at the repo root.
    const serverRequire = createRequire(path.join(root, 'server', 'server.js'));
    const resolved = serverRequire.resolve('fontkit');
    const pkg = JSON.parse(fs.readFileSync(path.join(path.dirname(resolved), '..', 'package.json'), 'utf8'));
    if (pkg.type === 'module') {
        // An ESM-typed package can only be require()d on Node 18 when the
        // resolved file is explicitly .cjs.
        assert.ok(
            resolved.endsWith('.cjs'),
            `fontkit is type:module and resolved to ${resolved} — must be a .cjs entry on Node 18`
        );
    }
});

// The PDF check is async (the generator is promise-based), so it runs after
// the synchronous checks and reports itself.
const fixtures = [{
    sessionId: 'boot-safety-check', startTime: new Date(), duration: 42000,
    pagesViewed: 3, clicks: 4, device: { isMobile: false }, browser: 'Test',
    location: { country: 'Test', city: 'City' }, converted: true
}];

const E = require(path.join(root, 'server/services/ExportService.js'));
E.exportToPDF(fixtures)
    .then(buf => {
        assert.ok(buf.length > 500, 'PDF buffer should be non-trivial');
        assert.equal(buf.slice(0, 5).toString(), '%PDF-', 'PDF header');
        passed += 1;
        console.log('  ok  the PDF path still produces a real PDF');
        console.log(`\n${passed} pdfkit boot-safety regression checks passed.`);
    })
    .catch(err => {
        console.error('FAIL  the PDF path still produces a real PDF');
        console.error(err);
        process.exit(1);
    });
