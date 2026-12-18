import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, relative, extname, sep } from 'node:path';

const root = resolve(process.argv[2] || 'public');
const port = Number(process.argv[3] || 4173);
const types = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
    '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon',
    '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
    '.woff2': 'font/woff2'
};

// Apenas desenvolvimento local. A publicação continua no Firebase Hosting.
createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {
        response.writeHead(405, { Allow: 'GET, HEAD' });
        response.end();
        return;
    }
    try {
        const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
        let file = resolve(root, `.${pathname}`);
        const local = relative(root, file);
        if (local === '..' || local.startsWith(`..${sep}`) || local.split(sep).some((part) => part.startsWith('.'))) {
            response.writeHead(403);
            response.end();
            return;
        }
        let info = await stat(file).catch(() => null);
        if (info?.isDirectory()) {
            file = resolve(file, 'index.html');
            info = await stat(file).catch(() => null);
        }
        if (!info && !extname(file)) {
            file += '.html';
            info = await stat(file).catch(() => null);
        }
        const status = info?.isFile() ? 200 : 404;
        const content = await readFile(status === 200 ? file : resolve(root, '404.html'));
        response.writeHead(status, {
            'Content-Type': status === 200 ? types[extname(file)] || 'application/octet-stream' : types['.html'],
            'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
        });
        response.end(request.method === 'HEAD' ? undefined : content);
    } catch {
        response.writeHead(400);
        response.end('Requisição inválida.');
    }
}).listen(port, '127.0.0.1', () => {
    console.log(`Royal: http://127.0.0.1:${port} (${root})`);
});
