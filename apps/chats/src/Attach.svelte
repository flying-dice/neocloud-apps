<script lang="ts">
  /**
   * The + menu's file pickers: Add Files or Photos and Add Folder open the system's chooser; what's picked is read as
   * text into the draft's attachments. Call `files()` or `folder()` from a menu item.
   */
  import { attach } from './store.svelte.ts';

  import type { DraftKey } from './types.ts';

  let { key }: { key: DraftKey } = $props();
  let fileInput: HTMLInputElement | undefined, folderInput: HTMLInputElement | undefined;
  export const files = () => fileInput?.click();
  export const folder = () => folderInput?.click();
  const take = (event: Event & { currentTarget: HTMLInputElement }) => { attach(key, [...event.currentTarget.files ?? []]); event.currentTarget.value = ''; };
</script>

<input bind:this={fileInput} type="file" multiple hidden onchange={take} />
<input bind:this={folderInput} type="file" webkitdirectory multiple hidden onchange={take} />
