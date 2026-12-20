<script lang="ts">
  import { middleCut } from './middle.ts';

  /**
   * One session in the list: its picture, its title and the time it last printed on one line, and beneath it the last
   * line it printed (in the output's face), or its status when it isn't running (stories 005 and 013). The picture is
   * filled while the shell is live and grey once it has ended; the second line says the same in words. Put it in an
   * `nc-row`.
   */
  let { title, time, line, mono = false, live = true }: { title: string; time: string; line: string; mono?: boolean; live?: boolean } = $props();
</script>

<span class="session">
  <span class="picture" class:ended={!live}><nc-image-view image="apple.terminal.fill" tint-color="white"></nc-image-view></span>
  {#key title}<span class="title" {@attach middleCut(title)}></span>{/key}
  <span class="time">{time}</span>
  <span class="line" class:mono>{line}</span>
</span>

<style>
  /* Messages' row: a 40 pt picture, the title in bold with the time on its line, one line beneath; 70 pt tall. */
  .session { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; grid-template-rows: auto auto; column-gap: 12px; row-gap: 2px;
    align-items: baseline; width: 100%; padding: 15px 0; }
  .picture { grid-row: 1 / 3; align-self: start; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 9px;
    background: var(--nc-tint); }
  .picture.ended { background: var(--nc-color-system-gray, #8e8e93); }
  .picture nc-image-view { width: 24px; height: 19px; color: #fff; }
  .title { min-width: 0; overflow: hidden; white-space: nowrap; font: var(--nc-font-headline); color: var(--nc-color-label); }
  .time { margin-left: 8px; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); white-space: nowrap; }
  .line { grid-column: 2 / 4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: var(--nc-font-subheadline);
    color: var(--nc-color-secondary-label); }
  .line.mono { font-family: ui-monospace, "SF Mono", Menlo, monospace; }
</style>
