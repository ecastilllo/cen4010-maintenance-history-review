import { readFile, writeFile } from 'node:fs/promises';

const read = (name) => readFile(new URL(name, import.meta.url), 'utf8');
const [template, styles, history, app] = await Promise.all([
  read('index.html'), read('styles.css'), read('history.mjs'), read('app.mjs'),
]);

const inlineApp = app.replace(/^import .* from '\.\/history\.mjs';\r?\n/, '');
if (inlineApp === app) throw new Error('The application import has changed. Update the demo build.');

const demo = template
  .replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${styles}</style>`)
  .replace('<script type="module" src="app.mjs"></script>', () => `<script type="module">\n${history}\n${inlineApp}</script>`);

await writeFile(new URL('demo.html', import.meta.url), demo);
console.log('Open demo.html in your browser.');
