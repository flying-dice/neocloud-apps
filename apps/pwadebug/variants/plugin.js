// Builds the install variants (list.js) into variants/: for each, <id>.html (a plain page, without the kit, running
// probe.js) and <id>.json (its manifest), plus the shared scripts the pages load as they are. Served by the dev server
// and written to the build, next to the app.
import { readFile } from 'node:fs/promises';
import { webAppHead, webAppManifest } from '@neocloud/pwa';
import { VARIANTS } from './list.js';

const SHARED = ['measure.js', 'log.js', 'edges.js'];
const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function head(variant) {
  const shortName = `PWA ${variant.short}`;
  let lines = webAppHead({ shortName, manifest: `./${variant.id}.json`, icons: '../icons/' }).split('\n');
  if (variant.manifest === false) lines = lines.filter(line => !line.includes('rel="manifest"'));
  if (variant.apple === false) lines = lines.filter(line => !line.includes('<meta name="apple-'));
  if (variant.darkTheme) lines = lines.filter(line => !line.includes('name="theme-color"')).concat('  <meta name="theme-color" content="#000000">');
  if (variant.statusBar === 'none') lines = lines.filter(line => !line.includes('apple-mobile-web-app-status-bar-style'));
  else if (variant.statusBar) {
    const tag = `  <meta name="apple-mobile-web-app-status-bar-style" content="${variant.statusBar}">`;
    const at = lines.findIndex(line => line.includes('apple-mobile-web-app-status-bar-style'));
    if (at >= 0) lines[at] = tag; else lines.push(tag);
  }
  return lines.filter(line => line.trim()).join('\n');
}

function page(variant) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
${variant.colorScheme === false ? '' : '  <meta name="color-scheme" content="light dark">\n'}  <title>PWA Debug · ${escape(variant.title)}</title>
  <link rel="stylesheet" href="./probe.css">
${head(variant)}
  <script type="module" src="./probe.js"></script>
</head>
<body data-variant="${variant.id}" data-layout="${variant.layout ?? ''}" data-title="${escape(variant.title)}" data-about="${escape(variant.about)}"></body>
</html>
`;
}

function manifest(variant) {
  const colours = variant.darkTheme ? { color: '#000000', background: '#000000' } : {};
  const json = webAppManifest({ name: `PWA Debug ${variant.title}`, shortName: `PWA ${variant.short}`, start: `./${variant.id}.html`, scope: './', icons: '../icons/', ...colours });
  return JSON.stringify(json, null, 2) + '\n';
}

/** Every file of the variants, by its path under variants/. */
async function files() {
  const out = {};
  for (const variant of VARIANTS) {
    out[`${variant.id}.html`] = page(variant);
    if (variant.manifest !== false) out[`${variant.id}.json`] = manifest(variant);
  }
  for (const name of SHARED) out[name] = await readFile(new URL(`../shared/${name}`, import.meta.url), 'utf8');
  out['probe.js'] = await readFile(new URL('./probe.js', import.meta.url), 'utf8');
  out['probe.css'] = await readFile(new URL('./probe.css', import.meta.url), 'utf8');
  return out;
}

const TYPES = { html: 'text/html', json: 'application/manifest+json', js: 'text/javascript', css: 'text/css' };

export function variants() {
  return {
    name: 'pwadebug-variants',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const name = request.url.split('?')[0].match(/\/variants\/([\w.-]+)$/)?.[1];
        const source = name && (await files())[name];
        if (source === undefined) return next();
        response.setHeader('Content-Type', TYPES[name.split('.').pop()] + '; charset=utf-8');
        response.end(source);
      });
    },
    async generateBundle() {
      for (const [name, source] of Object.entries(await files())) this.emitFile({ type: 'asset', fileName: `variants/${name}`, source });
    },
  };
}
