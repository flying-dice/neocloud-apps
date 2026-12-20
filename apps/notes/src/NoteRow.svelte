<script lang="ts">
  /**
   * A note as iOS 18 Notes lists it (the prototype's NoteRow): its title in bold, then its time and the start of the rest
   * on one grey line, and, where notes from several folders show, its folder with a small folder symbol. Every line is
   * one line, cut with an ellipsis. Put it in an `nc-row`: the shell's row has a two-line subtitle that wraps, and no
   * third line.
   */
  interface Props { title: string; time: string; preview: string; folder?: string | null }
  let { title, time, preview, folder = null }: Props = $props();
</script>

<span class="note">
  <span class="title">{title}</span>
  <span class="line"><span class="time">{time}</span><span class="preview">{preview}</span></span>
  {#if folder}
    <span class="folder"><nc-image-view image="folder" point-size="11" tint-color="secondaryLabel" aria-hidden="true"></nc-image-view><span class="name">{folder}</span></span>
  {/if}
</span>

<style>
  /* 13 pt above the title and below the last line, 2 pt between lines (the prototype's VStack, spacing 2, padded 2 pt in
     the row's own 11): 66 pt for two lines, 86 for three. */
  .note { display: flex; flex-direction: column; gap: 2px; min-width: 0; width: 100%; padding: 13px 0; }
  .title { font: var(--nc-font-headline); color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .line, .folder { display: flex; align-items: baseline; min-width: 0; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); white-space: nowrap; }
  .line { gap: 6px; }
  .time { flex: none; }
  .preview, .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .folder { align-items: center; gap: 6px; }
  /* The folder symbol at the small scale, close to its name, as the prototype's FolderLineStyle. */
  .folder nc-image-view { flex: none; margin-left: 1px; }
</style>
