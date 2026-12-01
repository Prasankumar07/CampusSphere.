import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const frontendOrigin = 'https://campussphere-live.vercel.app';
const hopByHopHeaders = new Set([
    'connection',
    'content-encoding',
    'content-length',
    'keep-alive',
    'proxy-authenticate',
    'proxy-authorization',
    'te',
    'trailer',
    'transfer-encoding',
    'upgrade',
]);

export async function proxyFrontend(request, response, next) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
        return next();
    }

    const targetUrl = new URL(request.originalUrl, frontendOrigin);
    if (targetUrl.origin !== frontendOrigin) {
        return response.status(400).end();
    }

    const controller = new AbortController();
    response.on('close', () => {
        if (!response.writableEnded) {
            controller.abort();
        }
    });

    try {
        const upstream = await fetch(targetUrl, {
            method: request.method,
            headers: {
                accept: request.get('accept') || '*/*',
                'accept-language': request.get('accept-language') || '',
                'user-agent': request.get('user-agent') || '',
            },
            redirect: 'follow',
            signal: controller.signal,
        });

        response.status(upstream.status);
        for (const [name, value] of upstream.headers) {
            if (!hopByHopHeaders.has(name)) {
                response.setHeader(name, value);
            }
        }

        const setCookies = upstream.headers.getSetCookie?.();
        if (setCookies?.length) {
            response.setHeader('set-cookie', setCookies);
        }

        if (request.method === 'HEAD' || !upstream.body) {
            return response.end();
        }

        try {
            await pipeline(Readable.fromWeb(upstream.body), response);
        } catch (error) {
            if (!response.destroyed) {
                return next(error);
            }
        }
    } catch (error) {
        if (!response.destroyed) {
            return next(error);
        }
    }
}
