// Server boot contract (Render) — Phase 56.
//
// The backend deploys as a single Express monolith to one Render web
// service (render.yaml). Render probes /health on every boot, so:
//   1. The process must bind and serve /health WITHOUT waiting on the
//      database. The old code called connectDB() before server.listen —
//      up to 15s of Mongo connection timeouts — so a cold boot (or an
//      unreachable Atlas) failed the health check and restart-looped.
//   2. SIGTERM must exit 0 quickly: close idle connections and hard-exit
//      before the container runtime's 10s grace window (Render scale-down
//      / deploys). Node 18+ keep-alive sockets otherwise hold
//      server.close() open indefinitely.
//
// Runs with NO database: MONGODB_URI points at a dead port, which is
// exactly the degraded path under test. Skipped when server/node_modules
// is absent (e.g. the frontend CI job, which installs only root deps).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import http from 'node:http';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverDir = path.join(root, 'server');
const SKIP = !existsSync(path.join(serverDir, 'node_modules'));

const PORT = 43971;

function getJson(pathName, timeoutMs = 2000) {
    return new Promise((resolve, reject) => {
        const req = http.get({ host: '127.0.0.1', port: PORT, path: pathName, timeout: timeoutMs }, (res) => {
            let body = '';
            res.on('data', (c) => (body += c));
            res.on('end', () => {
                let json = null;
                try { json = JSON.parse(body); } catch { /* not json */ }
                resolve({ status: res.statusCode, json });
            });
        });
        req.on('timeout', () => req.destroy(new Error('request timeout')));
        req.on('error', reject);
    });
}

async function waitForHealth(deadlineMs) {
    const start = Date.now();
    for (;;) {
        try {
            const r = await getJson('/health');
            if (r.status === 200) return { r, elapsedMs: Date.now() - start };
        } catch { /* not listening yet */ }
        if (Date.now() - start > deadlineMs) {
            throw new Error(`server did not serve /health within ${deadlineMs}ms`);
        }
        await new Promise((r) => setTimeout(r, 250));
    }
}

test('server boot contract (Render): /health without DB + fast SIGTERM exit', {
    skip: SKIP && 'server/node_modules not installed',
    timeout: 30000,
}, async (t) => {
    const child = spawn(process.execPath, ['server.js'], {
        cwd: serverDir,
        env: {
            ...process.env,
            MONGODB_URI: 'mongodb://127.0.0.1:1/efolio-smoke', // dead port -> degraded path
            PORT: String(PORT),
            NODE_ENV: 'test',
            CLIENT_URL: 'http://localhost:5173',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    let logs = '';
    child.stdout.on('data', (c) => (logs += c));
    child.stderr.on('data', (c) => (logs += c));
    let exited = null;
    child.on('exit', (code, signal) => (exited = { code, signal }));

    t.after(() => {
        if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    });

    // 1) Must be listening and healthy well before the 15s of DB
    //    connection timeouts the old boot path had to burn through — the
    //    10s deadline is the regression check (old code: no bind at all
    //    until ~15s, so this would time out).
    const { r } = await waitForHealth(10000);
    assert.equal(r.status, 200);
    assert.ok(['ok', 'degraded'].includes(r.json?.status), `unexpected /health status: ${JSON.stringify(r.json)}`);
    assert.ok(r.json?.timestamp, '/health must carry a timestamp');

    // The older client probe (/api/health) must keep answering too.
    const api = await getJson('/api/health');
    assert.equal(api.status, 200);
    assert.equal(api.json?.status, 'healthy');

    // 2) SIGTERM -> clean exit 0, before the hard 8s deadline (and well
    //    inside Render's 10s grace window).
    const t0 = Date.now();
    child.kill('SIGTERM');
    for (;;) {
        if (exited) break;
        if (Date.now() - t0 > 9000) {
            throw new Error(`SIGTERM did not exit within 9s (logs:\n${logs})`);
        }
        await new Promise((r) => setTimeout(r, 100));
    }
    const shutdownMs = Date.now() - t0;
    assert.equal(exited.code, 0, `expected exit code 0, got ${JSON.stringify(exited)} (logs:\n${logs})`);
    assert.ok(shutdownMs < 9000, `shutdown took ${shutdownMs}ms`);
});
