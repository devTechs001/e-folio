// services/indexMaintenance.service.js
//
// Removes database indexes that an older schema version created but the
// current schema no longer declares. Mongoose creates missing declared
// indexes at connect time, but it never drops indexes that disappeared
// from a schema, so stale indexes survive migrations and keep enforcing
// constraints on fields the app no longer writes.
//
// Known case (Phase 58): the pre-migration Review schema carried a unique
// { property: 1, user: 1 } index. The current Review model has neither
// field, so every document lands at (property: null, user: null); a
// MongoDB unique index treats null as an ordinary value, meaning only the
// FIRST review in a database could ever be stored and every later one
// failed with E11000 (500 on POST /api/reviews/submit).
//
// Safe to run on every boot: it only drops the exact index names listed
// below, and only when they are actually present. A missing collection or
// a permissions error is logged and swallowed — index hygiene must never
// take the server down.

const STALE_INDEXES = [
    {
        collection: 'reviews',
        index: 'property_1_user_1',
        reason: 'pre-migration unique {property, user} index; the current Review model has neither field'
    }
];

/**
 * Drop the listed stale indexes if present.
 *
 * @param {object} [db] mongoose connection `db` handle. Omitted: uses the
 *   active mongoose connection (the server boot path). An explicit `null`:
 *   no-op, so tests and callers can guard on connection availability.
 *   Injectable, so tests can run it without a real MongoDB.
 * @returns {Promise<string[]>} names of the indexes actually dropped.
 */
async function dropStaleIndexes(db) {
    const handle = db === undefined ? require('mongoose').connection.db : db;
    const dropped = [];
    if (!handle) return dropped;

    for (const entry of STALE_INDEXES) {
        try {
            const collection = handle.collection(entry.collection);
            const indexes = await collection.listIndexes().toArray();
            if (!indexes.some(i => i.name === entry.index)) continue;
            await collection.dropIndex(entry.index);
            dropped.push(entry.index);
            console.log(`🧹 Dropped stale index ${entry.collection}.${entry.index} — ${entry.reason}`);
        } catch (err) {
            console.warn(`[index-maintenance] ${entry.collection}.${entry.index}: ${err.message}`);
        }
    }
    return dropped;
}

module.exports = { STALE_INDEXES, dropStaleIndexes };
