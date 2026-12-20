<script lang="ts">
  /**
   * A chat as Messages lists one: its 40 pt picture, the bold title with its time (and, on a phone, a chevron) on one
   * line, a two-line preview beneath, and the unread dot. Selecting, an edit-mode circle leads the row (`check`);
   * editing pins, a round pin button (`lead`). Put it in an `nc-row`. The shell's nc-message-row is Mail's (82 pt rows);
   * this is the prototype's Messages row (90 pt).
   */
  interface Lead { label: string; color: string; symbol: string; onselect: () => void }
  interface Props { title: string; time?: string; subtitle?: string; avatar: string; unread?: boolean; chevron?: boolean; check?: boolean | null; lead?: Lead | null }
  let { title, time = '', subtitle = '', avatar, unread = false, chevron = false, check = null, lead = null }: Props = $props();
</script>

<span class="message" class:checking={check != null || !!lead}>
  {#if check != null}
    <span class="check" class:on={check} role="checkbox" aria-checked={check ? 'true' : 'false'} aria-label={title}>
      {#if check}<nc-image-view image="checkmark" tint-color="white" aria-hidden="true"></nc-image-view>{/if}
    </span>
  {/if}
  {#if lead}
    <button type="button" class="lead" aria-label={lead.label} style:background={lead.color}
      onclick={event => { event.stopPropagation(); lead.onselect(); }} onpointerdown={event => event.stopPropagation()}>
      <nc-image-view image={lead.symbol} tint-color="white" aria-hidden="true"></nc-image-view>
    </button>
  {/if}
  {#if unread}<span class="dot" aria-label="Unread"></span>{/if}
  <img class="avatar" src={avatar} alt="" width="40" height="40" />
  <span class="title">{title}</span><span class="time">{time}{#if chevron}<nc-image-view image="chevron.forward" tint-color="tertiaryLabel" aria-hidden="true"></nc-image-view>{/if}</span>
  <span class="subtitle">{subtitle}</span>
</span>

<style>
  /* 15 pt above and below the title and its two preview lines (90 pt in all, measured on iOS). */
  .message { position: relative; display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; grid-template-rows: auto auto; column-gap: 12px;
    row-gap: 2px; align-items: baseline; width: 100%; padding: 15px 0; }
  .avatar { grid-row: 1 / 3; align-self: start; margin-top: 2px; border-radius: 50%; }
  .title { font: var(--nc-font-headline); color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .time { display: inline-flex; align-items: center; gap: 6px; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); }
  .time nc-image-view { width: 8px; height: 13px; }
  /* The preview: always two lines tall, so every row is the same height. */
  .subtitle { grid-column: 2 / 4; font: var(--nc-font-subheadline); line-height: 19px; color: var(--nc-color-secondary-label); overflow: hidden;
    text-overflow: ellipsis; white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; min-height: calc(2 * 1lh); }
  /* Select Chats (the prototype, iOS 18 edit mode): the 22 pt circle in line with the avatar's centre, the picture 18 pt
     after it; the circle a hairline ring when off, the tint with a white tick when on. */
  .checking { grid-template-columns: 22px 40px minmax(0, 1fr) auto; }
  .checking:has(.check) { grid-template-columns: 22px 46px minmax(0, 1fr) auto; }
  .checking:has(.check) .avatar { margin-left: 6px; }
  .checking .subtitle { grid-column: 3 / 5; }
  .check { grid-row: 1 / 3; align-self: start; margin-top: 11px; display: grid; place-items: center; width: 22px; height: 22px; box-sizing: border-box;
    border-radius: 50%; border: 1.5px solid var(--nc-color-secondary-label, #8e8e93); }
  .check.on { border: 0; background: var(--nc-tint); }
  .check nc-image-view { width: 12px; height: 12px; color: #fff; }
  /* Editing pins: the round 28 pt pin button, in the row's middle as the prototype's HStack centres it. */
  .checking:has(.lead) { grid-template-columns: 28px 40px minmax(0, 1fr) auto; }
  .lead { grid-row: 1 / 3; align-self: center; display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0;
    border-radius: 50%; color: #fff; cursor: pointer; }
  .lead nc-image-view { width: 13px; height: 13px; }
  .lead:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 2px; }
  .dot { position: absolute; left: -14px; top: 16px; width: 10px; height: 10px; border-radius: 50%; background: var(--nc-tint); }
</style>
