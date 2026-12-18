// Tiny static server for dist/ used by the visual tests (port 8097, never 8099).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../../dist', import.meta.url)));
const port = Number(process.env.PORT || 8097);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

createServer(async (req, res) => {
    try {
        let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        if (path.endsWith('/')) path += 'config.html';
        const file = join(root, normalize(path));
        if (!file.startsWith(root)) throw new Error('outside root');
        const body = await readFile(file);
        res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
        res.end(body);
    } catch (e) {
        res.writeHead(404).end('not found');
    }
}).listen(port, '127.0.0.1', () => console.log(`visual-test server on http://127.0.0.1:${port}`));
