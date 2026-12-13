import { mkdir, readFile, writeFile } from 'node:fs/promises';

const [html, css, engine, app] = await Promise.all(
  ['index.html', 'style.css', 'engine.js', 'app.js'].map(file => readFile(new URL('./site/' + file, import.meta.url), 'utf8'))
);
const script = engine.replace(/^export /gm, '') + '\n' + app.replace(/^import .*from '\.\/engine\.js';\s*/m, '');
const bundled = html
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace('<script type="module" src="app.js"></script>', () => '<script type="module">' + script + '</script>');
await mkdir(new URL('./dist/', import.meta.url), { recursive: true });
await writeFile(new URL('./dist/index.html', import.meta.url), bundled);
