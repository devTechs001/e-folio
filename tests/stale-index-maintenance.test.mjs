/**
 * Phase 58 regression checks: stale database index removal + review submit
 * error contract.
 *
 * Background: a pre-migration unique index `{ property: 1, user: 1 }`
 * (property_1_user_1) was left behind in deployed MongoDBs when the Review
 * model was rewritten. The current model has neither field, so every
 * review document lands at (null, null); MongoDB unique indexes treat null
 * as an ordinary value, so only the first review in a database could ever
 * be stored and every later POST /api/reviews/submit died with E11000 →
 * 500. Mongoose never drops indexes its schema no longer declares, so the
 * server removes the known stale index itself on first connect.
 *
 * Node-only checks with an injected fake db handle — no MongoDB, no
 * network. Confidential.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { STALE_INDEXES, dropStaleIndexes } = require(path.join(root, 'server/services/indexMaintenance.service.js'));

const checks = [];
const check = (name, fn) => checks.push([name, fn]);

/** Build a fake mongoose `db` handle around a per-collection index list. */
function fakeDb(initial = {}) {
    const state = {};
    for (const [col, names] of Object.entries(initial)) {
        state[col] = { indexes: names.map(n => ({ name: n })), dropped: [] };
    }
    return {
        state,
        collection(name) {
            if (!state[name]) state[name] = { indexes: [], dropped: [] };
            const s = state[name];
            return {
                listIndexes: () => ({ toArray: async () => s.indexes.slice() }),
                dropIndex: async index => {
                    s.dropped.push(index);
                    s.indexes = s.indexes.filter(i => i.name !== index);
                }
            };
        }
    };
}

check('the known stale index is on the maintenance list', () => {
    const entry = STALE_INDEXES.find(e => e.collection === 'reviews' && e.index === 'property_1_user_1');
    assert.ok(entry, 'reviews.property_1_user_1 must be listed for removal');
    assert.ok(entry.reason, 'the entry must document why the index is stale');
});

check('the stale index is dropped when present', async () => {
    const db = fakeDb({ reviews: ['_id_', 'status_1_createdAt_-1', 'property_1_user_1'] });
    const dropped = await dropStaleIndexes(db);
    assert.deepEqual(dropped, ['property_1_user_1']);
    assert.equal(db.state.reviews.dropped.length, 1, 'dropIndex must be called exactly once');
    // Declared, still-valid indexes must be left alone.
    assert.ok(db.state.reviews.indexes.some(i => i.name === 'status_1_createdAt_-1'));
    assert.ok(!db.state.reviews.indexes.some(i => i.name === 'property_1_user_1'));
});

check('nothing is dropped when the stale index is absent', async () => {
    const db = fakeDb({ reviews: ['_id_', 'status_1_createdAt_-1'] });
    const dropped = await dropStaleIndexes(db);
    assert.deepEqual(dropped, []);
    assert.equal(db.state.reviews.dropped.length, 0);
});

check('a missing collection and db errors are swallowed, never thrown', async () => {
    // Empty fake: collection() auto-creates with no indexes — no drop.
    assert.deepEqual(await dropStaleIndexes(fakeDb({})), []);

    // A db handle that rejects every call must not take the boot path down.
    const broken = {
        collection: () => ({
            listIndexes: () => { throw new Error('boom'); },
            dropIndex: () => { throw new Error('boom'); }
        })
    };
    assert.deepEqual(await dropStaleIndexes(broken), []);
});

check('a null db handle is a no-op (no active connection)', async () => {
    assert.deepEqual(await dropStaleIndexes(null), []);
});

check('server.js runs the maintenance on first successful connection', () => {
    const serverJs = readFileSync(path.join(root, 'server/server.js'), 'utf8');
    assert.match(serverJs, /require\('\.\/services\/indexMaintenance\.service'\)/);
    // It must run where dbConnected becomes true — after the connection
    // actually succeeded, not before the server binds.
    const connIdx = serverJs.indexOf('dbConnected = true');
    const callIdx = serverJs.indexOf('dropStaleIndexes()');
    assert.ok(connIdx !== -1 && callIdx !== -1, 'both the connection flag and the maintenance call must exist');
    assert.ok(callIdx > connIdx, 'dropStaleIndexes must run after the first successful connection');
});

check('createReview answers E11000 with 409, never 500', () => {
    const controller = readFileSync(path.join(root, 'server/controllers/reviews.controller.js'), 'utf8');
    assert.match(controller, /error\s*&&\s*error\.code\s*===\s*11000/);
    assert.match(controller, /res\.status\(409\)/);
});

check('the public review list degrades to a clean 503 when the DB is down', () => {
    // A database blip must not read as a dead review system: like every
    // other reviews endpoint, the public list answers the standard 503
    // ("temporarily unavailable", no sample data) instead of a raw 500.
    const controller = readFileSync(path.join(root, 'server/controllers/reviews.controller.js'), 'utf8');
    const fn = controller.slice(
        controller.indexOf('exports.getPublicReviews'),
        controller.indexOf('exports.getFeaturedReviews')
    );
    assert.ok(fn.length > 0, 'getPublicReviews must exist');
    assert.match(fn, /if \(!dbAvailable\(\)\)/);
    assert.match(fn, /reportUnavailable\(/);
});

// Run sequentially (top-level await is available in .mjs).
let passed = 0;
for (const [name, fn] of checks) {
    try {
        await fn();
        passed += 1;
        console.log(`  ok  ${name}`);
    } catch (err) {
        console.log(`  ✗   ${name}\n      ${err.message}`);
        process.exitCode = 1;
    }
}
console.log(`\nstale-index-maintenance: ${passed}/${checks.length} checks passed`);
