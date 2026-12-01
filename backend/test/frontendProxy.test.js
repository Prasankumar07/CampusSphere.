import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { proxyFrontend } from '../src/middleware/frontendProxy.js';

async function startProxyServer() {
    const app = express();
    app.use(proxyFrontend);
    app.use((_request, response) => response.status(404).end('not proxied'));
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    return {
        server,
        port: server.address().port,
    };
}

function request(port, path, method = 'GET') {
    return new Promise((resolve, reject) => {
        const outgoing = http.request({
            hostname: '127.0.0.1',
            port,
            path,
            method,
        }, (response) => {
            const chunks = [];
            response.on('data', (chunk) => chunks.push(chunk));
            response.on('end', () => resolve({
                status: response.statusCode,
                headers: response.headers,
                body: Buffer.concat(chunks).toString(),
            }));
        });
        outgoing.on('error', reject);
        outgoing.end();
    });
}

async function closeServer(server) {
    server.close();
    await once(server, 'close');
}

test('proxies React routes and static assets with their query strings', async (t) => {
    const originalFetch = globalThis.fetch;
    const requestedUrls = [];
    globalThis.fetch = async (url, options) => {
        requestedUrls.push({ url: new URL(url), options });
        return url.pathname.startsWith('/assets/')
            ? new Response('window.loaded = true;', {
                headers: { 'content-type': 'application/javascript' },
            })
            : new Response('<main>CampusSphere</main>', {
                headers: { 'content-type': 'text/html; charset=utf-8' },
            });
    };
    const { server, port } = await startProxyServer();
    t.after(async () => {
        globalThis.fetch = originalFetch;
        await closeServer(server);
    });

    const page = await request(port, '/workspace?view=week');
    const asset = await request(port, '/assets/app.js');

    assert.equal(page.status, 200);
    assert.match(page.headers['content-type'], /text\/html/);
    assert.equal(page.body, '<main>CampusSphere</main>');
    assert.equal(asset.status, 200);
    assert.match(asset.headers['content-type'], /application\/javascript/);
    assert.equal(asset.body, 'window.loaded = true;');
    assert.deepEqual(requestedUrls.map(({ url }) => `${url.pathname}${url.search}`), [
        '/workspace?view=week',
        '/assets/app.js',
    ]);
    assert.ok(requestedUrls.every(({ options }) => options.redirect === 'follow'));
});

test('keeps HEAD requests bodyless and refuses proxying non-GET methods', async (t) => {
    const originalFetch = globalThis.fetch;
    let fetchCount = 0;
    globalThis.fetch = async (_url, options) => {
        fetchCount += 1;
        assert.equal(options.method, 'HEAD');
        return new Response(null, { status: 200 });
    };
    const { server, port } = await startProxyServer();
    t.after(async () => {
        globalThis.fetch = originalFetch;
        await closeServer(server);
    });

    const head = await request(port, '/', 'HEAD');
    const post = await request(port, '/login', 'POST');

    assert.equal(head.status, 200);
    assert.equal(head.body, '');
    assert.equal(post.status, 404);
    assert.equal(fetchCount, 1);
});

test('rejects absolute-authority paths rather than proxying another host', async (t) => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
        assert.fail('Unexpected upstream request');
    };
    const { server, port } = await startProxyServer();
    t.after(async () => {
        globalThis.fetch = originalFetch;
        await closeServer(server);
    });

    const response = await request(port, '//example.invalid/path');

    assert.equal(response.status, 400);
});
