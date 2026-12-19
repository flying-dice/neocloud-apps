<script setup>
// The Notes demo in Vue: the shell's elements in a template, the shared blueprint's state in a ref. Screens are v-if
// blocks: one appearing pushes it, one going pops it, and going back with the bar or a swipe pops by itself, which
// `pop` hands to the state.
import { computed, ref } from 'vue';
import * as notes from '@neocloud/shell/demo/notes.js';

const state = ref(notes.initialState());
const set = (next) => { state.value = next; };
const note = computed(() => notes.openNote(state.value));
</script>

<template>
  <nc-app>
    <nc-stack @pop="set(notes.poppedTo(state, $event.detail.screen?.dataset.screen))">
      <nc-screen title="Folders" data-screen="folders">
        <nc-bar-item system-item="compose" aria-label="New Note" @click="set(notes.compose(state))"></nc-bar-item>
        <nc-list>
          <nc-section v-for="group in notes.folders(state)" :key="group.section" :header="group.section">
            <nc-row v-for="folder in group.items" :key="folder.id" :text="folder.title" :symbol="folder.symbol" :value="String(folder.count)"
              accessory="chevron" :current="state.folder === folder.id" @select="set(notes.openFolder(state, folder.id))"></nc-row>
          </nc-section>
        </nc-list>
      </nc-screen>

      <nc-screen v-if="state.folder" :title="notes.folderTitle(state.folder)" data-screen="notes">
        <nc-bar-item system-item="compose" aria-label="New Note" @click="set(notes.compose(state))"></nc-bar-item>
        <nc-bar-item image="ellipsis.circle" aria-label="More">
          <nc-action title="Sort By" symbol="line.3.horizontal.decrease" single :subtitle="state.sort === 'title' ? 'Title' : 'Date Edited'">
            <nc-action title="Date Edited" :checked="state.sort === 'edited' || undefined" @select="set(notes.setSort(state, 'edited'))"></nc-action>
            <nc-action title="Title" :checked="state.sort === 'title' || undefined" @select="set(notes.setSort(state, 'title'))"></nc-action>
          </nc-action>
        </nc-bar-item>
        <nc-search placeholder="Search" @search="set(notes.search(state, $event.detail.text))"></nc-search>
        <nc-list>
          <nc-section v-for="group in notes.noteSections(state)" :key="group.section" :header="group.section">
            <nc-row v-for="item in group.notes" :key="item.id" v-bind="notes.row(item)" :current="state.note === item.id"
              @select="set(notes.open(state, item.id))"></nc-row>
          </nc-section>
        </nc-list>
      </nc-screen>

      <nc-screen v-if="note" title="" ground="plain" data-screen="note">
        <nc-bar-item system-item="compose" aria-label="New Note" @click="set(notes.compose(state))"></nc-bar-item>
        <nc-bar-item image="ellipsis.circle" aria-label="More">
          <nc-action :title="note.pinned ? 'Unpin Note' : 'Pin Note'" symbol="pin" @select="set(notes.togglePin(state, note.id))"></nc-action>
          <nc-action inline>
            <nc-action title="Delete" symbol="trash" destructive @select="set(notes.remove(state, note.id))"></nc-action>
          </nc-action>
        </nc-bar-item>
        <nc-content>
          <p class="nc-meta center">{{ notes.editedAt(note) }}</p>
          <!-- A new note opens ready to type: its screen focuses [autofocus] as it comes on top. -->
          <textarea aria-label="Note" placeholder="Start typing" :value="note.text" :autofocus="!note.text"
            @input="set(notes.edit(state, note.id, $event.target.value))"></textarea>
        </nc-content>
      </nc-screen>
    </nc-stack>
  </nc-app>
</template>
