# @neocloud/pwa

What makes a NeoCloud app installable on its own (Add to Home Screen on iPhone and iPad, Install on desktop), for any
framework. It is separate from the shell (`@neocloud/shell`): an app can take one without the other.

```js
// vite.config.js: the whole config of a NeoCloud app
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { neocloudApp } from '@neocloud/pwa/vite';
import { kit } from '@neocloud/kit/vite';

export default defineConfig(neocloudApp({ name: 'Notes', icons: new URL('./app-icon/', import.meta.url), plugins: [kit(), svelte()] }));
```

That is `apps/notes-svelte`'s config, the house way. Another framework passes its own plugin instead of `svelte()`
(`apps/notes-react`, `apps/notes-vue`).

- `neocloudApp()` is the framework's plugins, then `pwa()`, and the build every app shares (one bundle in
  `build/public/` with relative paths, which `bun run neoc2:stage` packages).
- `pwa()` alone writes the page's `<head>` (viewport, colour scheme, the background before the app loads, the
  trailing-slash redirect, the manifest link and the home-screen tags), serves the manifest and icons in development
  and emits them with the build. An app's `index.html` needs only its `<title>` and its script.
- `webAppManifest()`, `webAppHead()` and `pageHead()` (`@neocloud/pwa`) are the same pieces for pages made another way
  (apps/pwadebug's install variants).
- `app-icon.mjs` makes an app's icons from a Framework7 Icons glyph on the launcher's wallpaper:
  `bun ../../packages/pwa/app-icon.mjs square_pencil` in the app's folder (its `icons` script).

The reference configuration and the findings behind it (no status bar style; the bar colour behind the status bar)
are in apps/pwadebug's README.
