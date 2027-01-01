// A local stand-in for Netlify to test sharing between phones: serves the built app from dist/ and the same
// /api/team handler as the Netlify Function, with a memory store. Nothing leaves this computer.
// Run: npx vite build --base=./ && node scripts/team-dev-server.ts [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { handle, memoryStore } from '../src/lib/syncServer.ts';

const port = Number(process.argv[2] ?? 4190);
const root = join(import.meta.dirname, '..', 'dist');
const store = memoryStore();
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`);
  if (url.pathname.startsWith('/api/')) {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const r = await handle(new Request(url, { method: req.method, headers: req.headers as HeadersInit, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }), store);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(await r.text());
    return;
  }
  const path = normalize(join(root, url.pathname === '/' ? 'index.html' : url.pathname));
  if (!path.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(port, () => console.log(`team dev server on http://localhost:${port}`));
