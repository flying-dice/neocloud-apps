<script lang="ts">
  import { NCContextMenuInteraction, NCContextMenuConfiguration, NCListContentConfiguration, NCCellAccessory, menu, action } from '@neocloud/kit';
  import { notesIn } from './model.ts';
  import { app, compose, firstFolder, openPlace } from './store.svelte.ts';
  import type { Place } from './types.ts';

  // Folders: the places, as iOS 18 Notes lists them (All Notes, each folder, Recently Deleted, one group), white rows in
  // a rounded group on the grey ground, each with its symbol, name, count and (on a phone) chevron (rules 10, 11).
  // On iPad it is the first column, with New Folder alone in its bar: compose is top right of the note's (rule 20).
  let { top = false }: { top?: boolean } = $props();

  const count = (place: Place) => String(app.failed ? 0 : notesIn(place, app.notes).length);
  const current = (place: Place) => (!app.compact && app.place === place) || undefined;
  const deleteFolder = (id: number) => { app.alert = { kind: 'delete-folder', id }; };

  /** A place's row on one line, its name cut with an ellipsis (the prototype's lineLimit(1)), its count beside the
   *  chevron as UIKit's label accessory: the kit's value cell would drop a long name's count under it. The row's own
   *  `text` stays its name for assistive technology. */
  const oneLine = (text: string, value: string, symbol: string, chevron: boolean) =>
    (row: HTMLElement & { contentConfiguration?: NCListContentConfiguration; accessories?: unknown[] }) => {
      const content = NCListContentConfiguration.cell();
      content.text = text;
      content.image = symbol;
      content.imageProperties.tintColor = 'tintColor';
      content.textProperties.numberOfLines = 1;
      row.contentConfiguration = content;
      row.accessories = [NCCellAccessory.label(value), ...(chevron ? [NCCellAccessory.disclosureIndicator()] : [])];
    };

  /** A long press on a folder: Delete Folder, which the folder's own ⋯ also has (Patterns › Row actions). */
  const folderMenu = (id: number) => (row: HTMLElement & { addInteraction?: (i: unknown) => void; removeInteraction?: (i: unknown) => void }) => {
    const interaction = new NCContextMenuInteraction({
      configurationForMenuAtLocation: () => new NCContextMenuConfiguration({ actionProvider: () => menu({ children: [
        action({ title: 'Delete Folder', image: 'trash', attributes: ['destructive'], handler: () => deleteFolder(id) }),
      ] }) }),
    } as never);
    row.addInteraction?.(interaction);
    return () => row.removeInteraction?.(interaction);
  };
</script>

<nc-screen title="Folders" data-screen="folders" data-testid="folders">
  <!-- The first trailing item is the outermost: compose at the edge on a phone, New Folder to its left (rule 4). -->
  {#if app.compact}
    <nc-bar-item system-item="compose" aria-label="New Note" data-testid={top ? 'compose' : undefined}
      onclick={compose}></nc-bar-item>
  {/if}
  <nc-bar-item image="folder.badge.plus" aria-label="New Folder" data-testid="new-folder"
    onclick={() => (app.alert = { kind: 'new-folder', name: '' })}></nc-bar-item>
  <nc-list>
    <nc-section>
      <nc-row text="All Notes" {@attach oneLine('All Notes', count('all'), 'folder', app.compact)}
        current={current('all')} data-testid="folder-all" onselect={() => openPlace('all')}></nc-row>
      {#each app.folders as folder (folder.id)}
        {#if folder.id === firstFolder()?.id}
          <nc-row text={folder.name} {@attach oneLine(folder.name, count(folder.id), 'folder', app.compact)}
            current={current(folder.id)} data-testid={'folder-' + folder.id} onselect={() => openPlace(folder.id)}></nc-row>
        {:else}
          <nc-row text={folder.name} {@attach oneLine(folder.name, count(folder.id), 'folder', app.compact)}
            current={current(folder.id)} data-testid={'folder-' + folder.id} onselect={() => openPlace(folder.id)} {@attach folderMenu(folder.id)}>
            <nc-action swipe="trailing" title="Delete" symbol="trash" destructive onselect={() => deleteFolder(folder.id)}></nc-action>
          </nc-row>
        {/if}
      {/each}
      <nc-row text="Recently Deleted" {@attach oneLine('Recently Deleted', count('deleted'), 'trash', app.compact)}
        current={current('deleted')} data-testid="folder-deleted" onselect={() => openPlace('deleted')}></nc-row>
    </nc-section>
  </nc-list>
</nc-screen>
