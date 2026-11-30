// Placeholder app so the template runs out of the box. Replace it with your own app:
// set BASE_URL, or change `webServer` in playwright.config.ts.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT ?? 4173);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' };

createServer(async (request, response) => {
	const path = normalize(new URL(request.url ?? '/', 'http://localhost').pathname).replace(/^(\.\.[/\\])+/, '');
	const file = join(root, path.endsWith('/') ? `${path}index.html` : path);

	try {
		const body = await readFile(file);
		response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
		response.end(body);
	} catch {
		response.writeHead(404, { 'content-type': 'text/plain' });
		response.end('Not found');
	}
}).listen(port, '127.0.0.1', () => console.log(`Demo app on http://127.0.0.1:${port}`));
