// Puts the page's text into the built HTML so search engines, link previews and
// visitors without JavaScript get it, then copies it to 404.html for old URLs.
import { readFile, writeFile, rm } from 'node:fs/promises';
import { render } from '../.prerender/prerender.js';

const page = await readFile('dist/index.html', 'utf8');
const html = page.replace('<div id="root"></div>', () => `<div id="root">${render()}</div>`);
if (html === page) throw new Error('Could not find the empty #root in dist/index.html');
await writeFile('dist/index.html', html);
await writeFile('dist/404.html', html);
await rm('.prerender', { recursive: true });
