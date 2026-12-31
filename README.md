# anhnbien.com

Anh Bien's personal site. A glowing ring works as a dial: turn it (or scroll) to move
through each stop while particles of light re-form into a new figure.

## Run it

- `npm install`
- `npm run dev` starts a local server
- `npm run build` builds to `dist/`
- `npm run preview` builds and serves it locally the way Cloudflare will
- `npm run deploy` builds and deploys to Cloudflare Workers (settings in `wrangler.jsonc`)

## Deploys

Every push to `main` deploys to https://anhnbien.com (`.github/workflows/deploy.yml`). Pull requests
are only built. It needs one repository secret, `CLOUDFLARE_API_TOKEN`: a Cloudflare token made from
the **Edit Cloudflare Workers** template.

## Change it

- **Jobs:** `src/data/experience.js`
- **Own projects:** `src/data/projects.js`
- **Skills and education:** `src/data/skills.js`
- **Resume file:** replace `public/AnhBien_Resume.pdf`, keeping the name
- **Order of stops and ring labels:** `src/data/stops.js`
- **Figures in the ring:** `src/halo/shapes.js`. Draw one with canvas 2D, add it to `buildShapes`,
  then use its name as a stop's `shape`
- **Link preview image:** `public/share.jpg` (1200 x 630)

## How it works

- `src/halo/engine.js` runs everything that moves. Scroll position decides the current stop;
  dragging the ring just scrolls the page.
- On upright phones half the wheel sits at the bottom edge and turns as you scroll. It rises to show
  in full only at the last stop (`moveWheel` in `engine.js`, `.wheel` in `styles.css`).
- `src/halo/shaders.js` holds the WebGL sky, halo and particles.
- `scripts/prerender.js` writes the page's text into the built HTML, and copies it to `404.html`
  so unknown addresses still open the site.
- `public/_redirects` sends the old site's pages home, and `public/_headers` sets caching.
