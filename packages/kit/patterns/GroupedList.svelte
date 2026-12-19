<script>
  import { NCCellAccessory, NCContextualAction, NCSwipeActionsConfiguration } from '../src/index.ts';
  import { attrs } from './attrs.js';
  import { iconTile, monogram } from './icon-tile.js';

  /**
   * The list every iOS screen is built from (Settings, About, Keyboard, Contacts). One engine, many screens: the row
   * decides how it looks.
   *
   * `appearance`: insetGrouped (Settings), grouped, plain (Contacts' people) or sidebar.
   * `sections`: [{ id?, header?, footer?, rows }]. A row:
   *   - `title` and, as needed, `subtitle` (a second line), `value` (trailing secondary text: About, a count)
   *   - `symbol` + `tile` (a Settings icon: the symbol in white on a colour), or `symbol` alone (tinted, as Contacts'
   *     lists), or `image` (a URL or data URL, such as a monogram)
   *   - `accessory`: chevron (pushes), switch (with `on`), checkmark, detail (ⓘ), delete / insert (editing), or none
   *   - `stacked`: a small label over a tinted value (a contact's phone and email); `plain` gives the value the label
   *     colour (a field that isn't a link), `mono` sets it monospaced (a command, a path), `detail` adds a footnote,
   *     `pad` sets the space above and below (11 pt; a List's field row is 13, a card's 10), `gap` between label and
   *     value, `lineHeight` the value's lines (notes over several lines)
   *   - `action`: the row's title (and symbol) in the tint, as a List's Button rows are
   *   - `imageWidth`: the width kept for the symbol, so titles line up past it (Contacts' Lists: 34)
   *   - `note`: a remark, as a Label in subheadline secondary type (with `symbol`): why something can't be done
   *   - `destructive`: a red action row ("Remove Agent"); `disabled`
   *   - `avatar`: a round picture of a person or thing (Messages): a URL, or a name whose initials are drawn
   *   - `time`: trailing secondary text before the chevron (Messages' "16:20", Mail's date)
   *   - `tile`: a Settings-style row whose icon (`image`, or `symbol` + `tile` colour) is centred against a title and a
   *     subtitle, 32 pt (an agent, an account), or a 40 pt round `avatar` (`avatarWidth` for a wider picture, such as
   *     members' overlapped pictures); the accessory still trails. `expand` (true or
   *     false) trails a circled chevron, turned down when true (Messages' group details: the members row)
   *   - `message`: Messages' conversation row: the avatar, a bold title with the time on its first line, and the
   *     subtitle beneath (use with `avatar`, `time`, `subtitle`). With `lines: 2` the preview always takes two lines
   *     (Mail); `unread` puts the blue dot in the margin; `accessory: 'chevron'` trails the time with a chevron;
   *     `check` (true or false) leads with Mail's selection circle, filled and ticked when true (Select Chats);
   *     `lead`: { label, color, symbol? or svg?, onselect } a 28 pt round button before the picture (Messages' Edit Pins:
   *     an orange pin to pin, a grey one to unpin); only the button acts, not the row
   *   - `selected`: the open row. Beside the content (a split view's list) it fills with the tint and its text turns
   *     white, as Messages and Mail mark the open conversation; in a sidebar list the kit draws the sidebar's own mark
   *   - `parts`: the title in pieces, [{ text, bold? }], as Contacts sets a name with the surname bold
   *   - `swipe`: { leading?, trailing? }, each a list of { title, symbol?, color?, destructive?, onselect(row) }: the
   *     row's swipe actions (Mail's Pin and Archive, Messages' Delete); a full swipe performs the outermost
   *   - `id` (the row's element id), `label` (its accessible name)
   *   - `onselect(row, cell)`, `onchange(row, on)` for a switch, `ondetail(row, cell)` for ⓘ, `testid`
   */
  let { appearance = 'insetGrouped', sections = [], ...rest } = $props();

  const configuration = row => (appearance === 'sidebar' ? (row.subtitle ? 'sidebarSubtitleCell' : 'sidebarCell')
    : row.stacked || row.subtitle ? 'subtitleCell' : row.value != null ? 'valueCell' : 'cell');
  const avatar = row => (/^(data:|https?:|\/|\.)/.test(row.avatar) ? row.avatar : monogram(row.avatar, 40));
  const image = row => (row.avatar ? avatar(row) : row.image ?? (row.symbol && row.tile ? iconTile(row.symbol, row.tile) : row.symbol));
  const accessory = row => [row.time ? 'label:' + encodeURIComponent(row.time) : '',
    ({ chevron: 'disclosureIndicator', checkmark: 'checkmark', delete: 'delete', insert: 'insert' })[row.accessory] ?? ''].filter(Boolean).join(' ') || null;
  // Messages' and Mail's open row: filled with the tint, its text white.
  const filled = row => row.selected && appearance !== 'sidebar';

  /** A section's swipe actions: the kit asks the section's list configuration for the row being swiped. */
  const swipes = section => element => {
    if (!section.rows.some(row => row.swipe)) { element.listConfiguration = null; return; }
    const provide = side => indexPath => {
      const row = section.rows[indexPath.item];
      const actions = row?.swipe?.[side];
      if (!actions?.length) return null;
      return new NCSwipeActionsConfiguration(actions.map(item => {
        const contextual = new NCContextualAction(item.destructive ? 'destructive' : 'normal', item.title,
          (_action, _view, done) => { item.onselect?.(row); done(true); });
        if (item.symbol) contextual.image = item.symbol;
        if (item.color) contextual.backgroundColor = item.color;
        return contextual;
      }));
    };
    // The section's own list configuration: the list's look, plus the swipe providers.
    element.listConfiguration = { appearance, showsSeparators: true, leadingSwipeActionsConfigurationProvider: provide('leading'),
      trailingSwipeActionsConfigurationProvider: provide('trailing') };
  };

  /** The rows' selection comes from the app's data (`selected`), not from the tap: the kit selects a tapped cell, as
   *  UIKit does, so after the tap the cell is handed back the selection the data says (data-want-selected). */
  const chosen = handler => event => {
    const cell = event.currentTarget;
    handler?.(event);
    requestAnimationFrame(() => { cell.isSelected = cell.hasAttribute('data-want-selected'); });
  };

  /** ⓘ only answers through a handler, so it is set from code. */
  const detail = row => cell => {
    if (row.accessory === 'detail') cell.accessories = [NCCellAccessory.detail({ actionHandler: () => row.ondetail?.(row, cell) })];
  };
</script>

<nc-collection-view list-appearance={appearance} scrolls="false" {...rest}>
  {#each sections as section, index (section.id ?? index)}
    <nc-list-section header={section.header} footer={section.footer} data-header={section.header} {@attach swipes(section)}>
      {#each section.rows as row, rowIndex (row.id ?? rowIndex)}
        {#if row.tileRow}
          <!-- An icon centred against its title and subtitle (the kit's subtitle cell aligns it to the first line) -->
          <nc-collection-view-list-cell separator-hidden={rowIndex === section.rows.length - 1 || undefined} selected={row.selected || undefined} id={typeof row.id === 'string' ? row.id : undefined}
            aria-label={row.label} aria-current={row.selected ? 'true' : undefined} data-testid={row.testid} data-want-selected={row.selected ? '' : undefined}
            selectable={row.disabled ? 'false' : undefined} aria-disabled={row.disabled ? 'true' : undefined}
            {@attach attrs({ accessories: accessory(row) })} {@attach detail(row)}
            ondidSelectItem={chosen(event => { if (!row.disabled) row.onselect?.(row, event.currentTarget); })}>
            <span class="tile-row" class:disabled={row.disabled} class:tinted={row.selected && appearance === 'sidebar'} class:big={!!row.avatar} class:expands={row.expand != null}
              style:--avatar-width={row.avatarWidth ? row.avatarWidth + 'px' : undefined}>
              <img class="tile" class:round={!!row.avatar && !row.avatarWidth} src={image(row)} alt="" width={row.avatar ? row.avatarWidth ?? 40 : 32} height={row.avatar ? 40 : 32} />
              <span class="title">{row.title}</span>
              {#if row.subtitle}<span class="subtitle">{row.subtitle}</span>{/if}
              {#if row.expand != null}<nc-image-view class="expand" image={row.expand ? 'chevron.down.circle' : 'chevron.right.circle'} tint-color="secondaryLabel" point-size="22" aria-hidden="true"></nc-image-view>{/if}
            </span>
          </nc-collection-view-list-cell>
        {:else if row.message}
          <!-- A conversation, as Messages lists it -->
          <nc-collection-view-list-cell separator-hidden={rowIndex === section.rows.length - 1 || undefined} selected={(row.selected && !filled(row)) || undefined} id={typeof row.id === 'string' ? row.id : undefined}
            aria-label={row.label} aria-current={row.selected ? 'true' : undefined} data-testid={row.testid}
            cell-background-color={filled(row) ? 'tintColor' : undefined} data-want-selected={row.selected && !filled(row) ? '' : undefined}
            ondidSelectItem={chosen(event => row.onselect?.(row, event.currentTarget))}>
            <span class="message" class:two={row.lines === 2} class:checking={row.check != null || !!row.lead} class:inverse={filled(row)} class:tinted={row.selected && appearance === 'sidebar'}>
              {#if row.check != null}
                <span class="check" class:on={row.check} role="checkbox" aria-checked={row.check ? 'true' : 'false'} aria-label={row.title}>
                  {#if row.check}<nc-image-view image="checkmark" tint-color="white" aria-hidden="true"></nc-image-view>{/if}
                </span>
              {/if}
              {#if row.lead}
                <button type="button" class="lead" aria-label={row.lead.label} style:background={row.lead.color}
                  onclick={event => { event.stopPropagation(); row.lead.onselect?.(row); }}
                  onpointerdown={event => event.stopPropagation()}>
                  {#if row.lead.svg}{@html row.lead.svg}{:else}<nc-image-view image={row.lead.symbol} tint-color="white" aria-hidden="true"></nc-image-view>{/if}
                </button>
              {/if}
              {#if row.unread}<span class="dot" aria-label="Unread"></span>{/if}
              <img class="avatar" src={avatar(row)} alt="" width="40" height="40" />
              <span class="title">{row.title}</span><span class="time">{row.time ?? ''}{#if row.accessory === 'chevron'}<nc-image-view image="chevron.forward" tint-color="tertiaryLabel" aria-hidden="true"></nc-image-view>{/if}</span>
              <span class="subtitle">{row.subtitle ?? ''}</span>
            </span>
          </nc-collection-view-list-cell>
        {:else if row.parts}
          <!-- A name as Contacts sets it: the first words regular, the surname bold -->
          <nc-collection-view-list-cell separator-hidden={rowIndex === section.rows.length - 1 || undefined} selected={(row.selected && !filled(row)) || undefined}
            id={typeof row.id === 'string' ? row.id : undefined} aria-label={row.label ?? row.parts.map(part => part.text).join(' ')}
            aria-current={row.selected ? 'true' : undefined} data-testid={row.testid}
            cell-background-color={filled(row) ? 'tintColor' : undefined} {@attach attrs({ accessories: accessory(row) })}
            data-want-selected={row.selected && !filled(row) ? '' : undefined}
            ondidSelectItem={chosen(event => row.onselect?.(row, event.currentTarget))}>
            <span class="parts" class:inverse={filled(row)}>{#each row.parts as part, index (index)}{#if index}{' '}{/if}{#if part.bold}<b>{part.text}</b>{:else}{part.text}{/if}{/each}</span>
          </nc-collection-view-list-cell>
        {:else if row.note}
          <!-- A remark: a Label in the secondary colour -->
          <nc-collection-view-list-cell separator-hidden={rowIndex === section.rows.length - 1 || undefined} selectable="false" data-testid={row.testid}>
            <span class="note">{#if row.symbol}<nc-image-view image={row.symbol} tint-color="secondaryLabel" aria-hidden="true"></nc-image-view>{/if}<span>{row.title}</span></span>
          </nc-collection-view-list-cell>
        {:else if row.stacked}
          <!-- A small label over its value, which reads as a link (a phone number or address) -->
          <nc-collection-view-list-cell separator-hidden={rowIndex === section.rows.length - 1 || undefined} selectable={row.onselect ? undefined : 'false'} data-testid={row.testid}
            aria-label={`${row.title}, ${row.value}`} ondidSelectItem={() => row.onselect?.(row)}>
            <span class="stacked" style:padding-block={row.pad != null ? row.pad + 'px' : undefined} style:row-gap={row.gap != null ? row.gap + 'px' : undefined}
              style:--value-line={row.lineHeight ? row.lineHeight + 'px' : undefined}><span class="label">{row.title}</span><span class="value" class:plain={row.plain} class:mono={row.mono}>{row.value}</span>{#if row.detail}<span class="detail">{row.detail}</span>{/if}</span>
          </nc-collection-view-list-cell>
        {:else}
          <nc-collection-view-list-cell separator-hidden={rowIndex === section.rows.length - 1 || undefined} configuration={configuration(row)} text={row.title}
            secondary-text={row.subtitle ?? (row.value != null ? String(row.value) : undefined)} image={image(row)}
            image-tint-color={row.symbol && !row.tile ? 'tintColor' : undefined}
            text-color={filled(row) ? 'white' : row.destructive ? 'systemRed' : row.disabled ? 'tertiaryLabel' : row.action ? 'tintColor' : undefined}
            secondary-text-color={filled(row) ? 'white' : row.subtitle ? 'secondaryLabel' : undefined} cell-background-color={filled(row) ? 'tintColor' : undefined}
            image-maximum-size={row.avatar ? 40 : undefined} image-reserved-width={row.avatar ? 40 : row.imageWidth}
            image-corner-radius={row.avatar ? 20 : row.image && !row.symbol ? 8 : undefined}
            selectable={row.onselect && !row.disabled && row.accessory !== 'switch' ? undefined : 'false'}
            selected={(row.selected && !filled(row)) || undefined}
            id={row.id != null && typeof row.id === 'string' ? row.id : undefined} aria-label={row.label}
            aria-current={row.selected ? 'true' : undefined} aria-disabled={row.disabled ? 'true' : undefined} data-testid={row.testid}
            {@attach attrs({ accessories: accessory(row) })} {@attach detail(row)} data-want-selected={row.selected && !filled(row) ? '' : undefined}
            ondidSelectItem={chosen(event => { if (!row.disabled) row.onselect?.(row, event.currentTarget); })}>
            {#if row.accessory === 'switch'}
              <nc-switch slot="accessory" isOn={!!row.on} disabled={row.disabled || undefined}
                aria-label={row.title} onvalueChanged={event => row.onchange?.(row, event.detail?.isOn ?? event.currentTarget.isOn)}></nc-switch>
            {/if}
          </nc-collection-view-list-cell>
        {/if}
      {/each}
    </nc-list-section>
  {/each}
</nc-collection-view>

<style>
  /* Messages' row: a 40 pt avatar, the bold title and its time on one line, the subtitle beneath. */
  .message { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; grid-template-rows: auto auto; column-gap: 12px;
    align-items: baseline; width: 100%; padding: 10px 0; }
  /* Mail's two-line row: 15 pt above and below the title and its two preview lines (90 pt in all, measured on iOS). */
  .message.two { padding: 15px 0; row-gap: 2px; }
  .message.two .subtitle { line-height: 19px; }
  .avatar { grid-row: 1 / 3; align-self: center; border-radius: 50%; }
  .message .title { font: var(--nc-font-headline); color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .message .time { font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); }
  .message .subtitle { grid-column: 2 / 4; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .inverse :is(.title, .time, .subtitle) { color: #fff; }
  .message { position: relative; }
  .message .time { display: inline-flex; align-items: center; gap: 6px; }
  .message .time nc-image-view { width: 8px; height: 13px; }
  /* Mail's preview: always two lines tall, so every row is the same height. */
  .message.two .subtitle { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
    line-clamp: 2; min-height: calc(2 * 1lh); }
  .message.two .avatar { align-self: start; margin-top: 2px; }
  /* The selection circle lines up with the avatar's centre (2 + 20 pt down); the lead button (Edit Pins) sits in the
     row's middle, as the prototype's HStack centres it. */
  .message.two .check { align-self: start; margin-top: 11px; }
  /* Mail's selection circle: 22 pt, a hairline ring when off, the tint with a white tick when on. */
  /* Select Chats (the prototype, iOS 18 edit mode): the circle, then the picture 18 pt after it. */
  .message.checking { grid-template-columns: 22px 40px minmax(0, 1fr) auto; }
  .message.checking:has(.check) { grid-template-columns: 22px 46px minmax(0, 1fr) auto; }
  .message.checking:has(.check) .avatar { margin-left: 6px; }
  .message.checking .subtitle { grid-column: 3 / 5; }
  .check { grid-row: 1 / 3; align-self: center; display: grid; place-items: center; width: 22px; height: 22px; box-sizing: border-box;
    border-radius: 50%; border: 1.5px solid var(--nc-color-secondary-label, #8e8e93); }
  .check.on { border: 0; background: var(--nc-tint); }
  .check nc-image-view { width: 12px; height: 12px; color: #fff; }
  .message.checking:has(.lead) { grid-template-columns: 28px 40px minmax(0, 1fr) auto; }
  .lead { grid-row: 1 / 3; align-self: center; display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0;
    border-radius: 50%; color: #fff; cursor: pointer; }
  .lead :global(svg), .lead nc-image-view { width: 13px; height: 13px; }
  .lead:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 2px; }
  .dot { position: absolute; left: -14px; top: 16px; width: 10px; height: 10px; border-radius: 50%; background: var(--nc-tint); }
  /* A tile row: the 32 pt icon centred on the two lines beside it, 11 pt above and below (Settings' rows). */
  .tile-row { display: grid; grid-template-columns: 32px minmax(0, 1fr); grid-template-rows: auto auto; column-gap: 14px;
    align-items: center; width: 100%; padding: 11px 0; }
  .tile-row .tile { grid-row: 1 / 3; align-self: center; border-radius: 7px; }
  .tile-row .title { font: var(--nc-font-body); color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tile-row .subtitle { font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); overflow: hidden;
    text-overflow: ellipsis; white-space: nowrap; }
  .tile-row:not(:has(.subtitle)) .tile { grid-row: 1; }
  .tile-row.big { grid-template-columns: var(--avatar-width, 40px) minmax(0, 1fr); column-gap: 12px; }
  /* 2 pt between the title and the line under it, as a SwiftUI VStack sets them (61 pt rows in New Chat). */
  .tile-row:has(.subtitle) { row-gap: 2px; }
  /* A row that can't be chosen (an assistant that can't chat here): dimmed, as a disabled List button. */
  .tile-row.disabled { opacity: 0.45; }
  .tile-row.expands { grid-template-columns: 32px minmax(0, 1fr) auto; }
  .tile-row.big.expands { grid-template-columns: var(--avatar-width, 40px) minmax(0, 1fr) auto; }
  .tile-row .tile.round { border-radius: 50%; }
  .tile-row .expand { grid-column: 3; grid-row: 1 / 3; align-self: center; margin-inline-end: 4px; }
  /* The sidebar's open row (iPad): the kit draws its rounded highlight; the text takes the tint. */
  .tinted :is(.title, .time, .subtitle) { color: var(--nc-tint); }
  /* A name in parts (Contacts' list): body type, the bold part semibold. */
  .parts { padding: 11px 0; font: var(--nc-font-body); color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .parts b { font-weight: 600; }
  .parts.inverse { color: #fff; }
  /* A contact's field: the kit's cells put the larger text first, so the small label over a tinted value is laid out
     here, with the kit's type and colours. */
  .stacked { display: grid; gap: 2px; padding: 11px 0; }
  .label { font: var(--nc-font-subheadline); color: var(--nc-color-label); }
  .value { font: var(--nc-font-body); color: var(--nc-tint, var(--nc-color-system-blue)); overflow-wrap: anywhere; }
  .value.plain { color: var(--nc-color-label); }
  .value { line-height: var(--value-line, normal); }
  .note { display: flex; align-items: center; gap: 8px; padding: 11px 0; font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); }
  .value.mono { font-family: ui-monospace, 'SF Mono', Menlo, monospace; }
  .detail { margin-top: 2px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
</style>
