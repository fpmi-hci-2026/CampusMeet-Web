import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadEvents } from './api.mjs';

const html = await readFile(fileURLToPath(new URL('./index.html', import.meta.url)));
const apiUrl = process.env.API_URL || 'http://127.0.0.1:8000/api/v1';
const port = Number(process.env.PORT || 3000);
const server = http.createServer(async (request, response) => {
  if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET' });
    response.end();
    return;
  }
  if (request.url === '/api/events') {
    try {
      const data = await loadEvents(apiUrl);
      response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify(data));
    } catch {
      response.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify({ message: 'Не удалось загрузить события. Проверьте подключение к API.' }));
    }
    return;
  }
  if (request.url === '/health') {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ status: 'ok', service: 'CampusMeet-Web Lab4 demo' }));
    return;
  }
  if (request.url !== '/') {
    response.writeHead(404);
    response.end('Not found');
    return;
  }
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(html);
});
server.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`CampusMeet Web: http://127.0.0.1:${port}`));
