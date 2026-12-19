<script>
  import { onMount } from 'svelte';
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';

  // What this page installs with, as the browser has it: the manifest the page links to, fetched, and the install tags
  // in its head (the shared tooling's, plus anything the kit added at run time, such as its own theme-color).
  let manifest = $state(null);
  let problem = $state('');
  onMount(async () => {
    const link = document.querySelector('link[rel="manifest"]');
    if (!link) { problem = 'The page links no manifest.'; return; }
    try { manifest = await (await fetch(link.href, { cache: 'no-store' })).json(); } catch (error) { problem = error.message; }
  });

  const INSTALL = 'meta[name="viewport"], meta[name="color-scheme"], meta[name^="apple-"], meta[name="mobile-web-app-capable"], '
    + 'meta[name="theme-color"], link[rel="manifest"], link[rel="apple-touch-icon"], link[rel="icon"]';
  const tags = [...document.head.querySelectorAll(INSTALL)].map(el => ({
    name: el.tagName === 'LINK' ? `link ${el.rel}` : `meta ${el.name}`,
    html: el.outerHTML,
  }));

  const sections = $derived([
    {
      id: 'manifest', header: 'Manifest', footer: problem || 'Fetched from the manifest link.',
      rows: manifest ? Object.entries(manifest).map(([key, value]) => ({
        id: 'manifest-' + key, stacked: true, title: key, value: typeof value === 'string' ? value : JSON.stringify(value), plain: true, mono: true,
      })) : [],
    },
    {
      id: 'head', header: 'Install Tags', footer: 'In the page’s head now, in order. The first theme-color that matches the appearance applies.',
      rows: tags.map((tag, i) => ({ id: 'tag-' + i, stacked: true, title: tag.name, value: tag.html, plain: true, mono: true })),
    },
  ]);
</script>

<Screen title="Configuration" ground="grouped" data-screen="configuration" data-testid="configuration">
  <GroupedList appearance="insetGrouped" {sections} />
</Screen>
