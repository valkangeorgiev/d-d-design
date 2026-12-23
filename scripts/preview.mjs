// Показва готовия билд така, както ще работи във Vercel: статичните файлове, 404 и функцията на формуляра.
// Пускане: npm run build, после npm run preview (по желание: npm run preview -- 4400)
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { brotliCompressSync, constants } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = join(root, '.vercel', 'output');
const files = join(output, 'static');
const port = Number(process.argv[2] ?? process.env.PORT ?? 4400);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('✗ Портът трябва да е число, например: npm run preview -- 4400');
  process.exit(1);
}

if (!existsSync(join(output, 'config.json'))) {
  console.error('✗ Няма готов билд. Пуснете първо: npm run build');
  process.exit(1);
}
try { process.loadEnvFile(join(root, '.env')); } catch { /* няма .env: формулярът работи в демо режим */ }

const { routes } = JSON.parse(readFileSync(join(output, 'config.json'), 'utf8'));
const functionRoutes = routes.filter((r) => r.dest === '_render').map((r) => new RegExp(r.src));
const headerRules = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')).headers.map((rule) => ({ test: new RegExp(`^${rule.source}$`), headers: rule.headers }));
const func = join(output, 'functions', '_render.func');
const { handler } = JSON.parse(readFileSync(join(func, '.vc-config.json'), 'utf8'));
const { default: app } = await import(pathToFileURL(join(func, handler)).href);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
  '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon', '.mp4': 'video/mp4',
};
const COMPRESS = new Set(['.html', '.css', '.js', '.json', '.svg', '.xml', '.txt']);
const compressed = new Map();

function sendFile(req, res, file, status = 200) {
  const ext = extname(file);
  const { size, mtimeMs } = statSync(file);
  const headers = { 'Content-Type': TYPES[ext] ?? 'application/octet-stream' };
  if (COMPRESS.has(ext) && req.headers['accept-encoding']?.includes('br')) {
    const key = `${file}:${mtimeMs}`;
    if (!compressed.has(key)) compressed.set(key, brotliCompressSync(readFileSync(file), { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }));
    const body = compressed.get(key);
    res.writeHead(status, { ...headers, 'Content-Encoding': 'br', 'Content-Length': body.length, Vary: 'Accept-Encoding' });
    return res.end(req.method === 'HEAD' ? undefined : body);
  }
  const range = status === 200 && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
  const start = range ? Number(range[1]) : 0;
  const end = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (range && start > end) {
    res.writeHead(416, { 'Content-Range': `bytes */${size}` });
    return res.end();
  }
  if (range) res.writeHead(206, { ...headers, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
  else res.writeHead(status, { ...headers, 'Accept-Ranges': 'bytes', 'Content-Length': size });
  if (req.method === 'HEAD' || size === 0) return res.end();
  createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
}

async function callFunction(req, res, url) {
  const init = { method: req.method, headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string') };
  init.headers.push(['x-forwarded-for', req.socket.remoteAddress ?? '127.0.0.1']);
  if (req.method !== 'GET' && req.method !== 'HEAD') Object.assign(init, { body: req, duplex: 'half' });
  const answer = await app.fetch(new Request(url, init));
  res.writeHead(answer.status, Object.fromEntries(answer.headers));
  res.end(Buffer.from(await answer.arrayBuffer()));
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const path = decodeURIComponent(url.pathname);
    for (const rule of headerRules) if (rule.test.test(path)) for (const h of rule.headers) res.setHeader(h.key, h.value);
    if (path.startsWith('/_astro/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

    if (functionRoutes.some((r) => r.test(path))) return await callFunction(req, res, url);
    const file = normalize(join(files, path.endsWith('/') ? `${path}index.html` : path));
    if (file.startsWith(files + sep) && existsSync(file)) {
      if (statSync(file).isFile()) return sendFile(req, res, file);
      res.writeHead(308, { Location: `${path}/${url.search}` });
      return res.end();
    }
    sendFile(req, res, join(files, '404.html'), 404);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `✗ Порт ${port} е зает. Опитайте с друг, например: npm run preview -- 4500` : error);
  process.exit(1);
}).listen(port, () => console.log(`Сайтът е на http://localhost:${port}/`));
