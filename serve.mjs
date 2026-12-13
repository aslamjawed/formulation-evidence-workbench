import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/engine.js', ['engine.js', 'text/javascript']]
]);

const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  const file = files.get(req.url?.split('?')[0]);
  if (!file) {
    res.writeHead(404).end('Page not found');
    return;
  }
  try {
    const body = await readFile(new URL('./site/' + file[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': file[1] + '; charset=utf-8' }).end(body);
  } catch {
    res.writeHead(500).end('Unable to read page');
  }
}).listen(port, '127.0.0.1', () => console.log('Formulation Evidence Workbench available at http://127.0.0.1:' + port));
