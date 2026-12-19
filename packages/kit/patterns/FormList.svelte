<script>
  import { NCCellAccessory, NCFont, menu, action, presentMenu } from '../src/index.ts';
  import { attrs } from './attrs.js';

  /**
   * An editing form, as Contacts' edit card, Settings' VPN and every "New …" sheet: inset sections of rows, each row a
   * field. A section's `footer` explains it; its `errors` show beneath it in red, as iOS shows a field's problem.
   *
   * `sections`: [{ id?, header?, footer?, errors?: string[], rows?, repeating? }]. A row is one of (`kind`):
   *   - text (default): { id, label?, placeholder?, value, oninput(value), invalid?, keyboard?, autocapitalize?, testid }
   *     With a label the field trails it ("Name   Build Bot"); without one the field fills the row (Contacts).
   *   - choice: { id, label, value, options: [{ value, label }], placeholder?, onchange(value), testid } — the value
   *     trails the label; tapping the row opens a menu of the options (UIKit's pop-up button row).
   *   - check: { id, label, checked, onchange(checked), testid } — a checkmark row, for picking several of a list.
   *   - action: { id, label, image?, destructive?, disabled?, onselect(), testid } — a row that does something
   *     ("Choose Picture…", "Remove Agent", red when destructive).
   *   - add: { id, label, onselect(), testid } — the green ⊕ row that adds one more of a repeating group.
   * `stacked` on a text or choice row: Contacts' edit form, the label small and tinted above the field (a choice shows
   *   its value as a tinted pop-up button); `mono` sets the field monospaced (a command, a path).
   * `repeating`: Contacts' phones: { items: [{ id, label, value }], addTitle, onadd(), onremove(item), oninput(item, value), mono? }.
   *   With `choices` ([{ value, label }]) the items are picked, not typed: each shows its label small and tinted over its
   *   value, and the ⊕ row opens a menu of the choices not yet taken, calling onpick(choice).
   
   */
  let { sections = [], ...rest } = $props();

  /** A text field's text and edits. The value is written into the field only while it isn't being edited: writing it
   *  back on each keystroke would reset the field under the person's typing. */
  const edits = (handler, value = '') => field => {
    if (!field.matches(':focus-within') && field.text !== value) field.text = value;
    const changed = event => handler?.(event.detail?.text ?? field.text ?? '');
    field.addEventListener('editingChanged', changed);
    return () => field.removeEventListener('editingChanged', changed);
  };

  /** A choice row's pop-up menu: the options, the current one checked; the cell shows the checked one's title. */
  const choice = row => cell => {
    const options = row.placeholder ? [{ value: '', label: row.placeholder }, ...row.options] : row.options;
    cell.accessories = [NCCellAccessory.popUpMenu(menu({ options: ['singleSelection'], children: options.map(option =>
      action({ title: option.label, identifier: String(option.value), state: option.value === (row.value ?? '') ? 'on' : 'off',
        handler: () => row.onchange?.(option.value) })) }))];
  };
  // Body type in SF Mono, for a command or a path.
  const MONO = NCFont.preferredFont('body').withDesign('monospaced');
  /** Contacts' red − before a repeating field, read as "Remove …" (its accessibility label). */
  const removable = label => cell => { cell.accessories = [NCCellAccessory.delete({ accessibilityLabel: label })]; };
  const current = row => row.options.find(option => option.value === row.value)?.label ?? row.placeholder ?? '';
</script>

{#snippet field(row)}
  {#if row.stacked && row.kind === 'choice'}
    <nc-collection-view-list-cell selectable="false" data-testid={row.testid} data-value={row.value ?? ''}>
      <span class="stacked">
        <span class="caption">{row.label}</span>
        <button type="button" class="popup" aria-label={`${row.label}, ${current(row)}`} aria-haspopup="menu"
          onclick={event => presentMenu(menu({ options: ['singleSelection'], children: (row.placeholder ? [{ value: '', label: row.placeholder }, ...row.options] : row.options).map(option =>
            action({ title: option.label, identifier: String(option.value), state: option.value === (row.value ?? '') ? 'on' : 'off', handler: () => row.onchange?.(option.value) })) }), event.currentTarget)}>
          {current(row)}<nc-image-view image="chevron.up.chevron.down" tint-color="tintColor" point-size="13" weight="semibold" aria-hidden="true"></nc-image-view>
        </button>
      </span>
    </nc-collection-view-list-cell>
  {:else if row.stacked}
    <nc-collection-view-list-cell selectable="false">
      <label class="stacked"><span class="caption">{row.label}</span>
        <nc-text-field border-style="none" placeholder={row.placeholder ?? ''} id={row.id} aria-label={row.label} font={row.mono ? MONO : 'body'}
          aria-invalid={row.invalid ? 'true' : undefined} keyboard-type={row.keyboard} autocapitalization-type={row.autocapitalize}
          style:min-height={row.lines > 1 ? `${row.lines * 22}px` : undefined} style:align-items={row.lines > 1 ? 'start' : undefined}
          data-testid={row.testid} {@attach edits(row.oninput, row.value ?? '')}></nc-text-field></label>
    </nc-collection-view-list-cell>
  {:else if row.kind === 'choice'}
    <nc-collection-view-list-cell configuration="valueCell" text={row.label} secondary-text={current(row)} aria-label={row.label}
      data-testid={row.testid} data-value={row.value ?? ''} {@attach choice(row)}></nc-collection-view-list-cell>
  {:else if row.kind === 'check'}
    <nc-collection-view-list-cell text={row.label} role="checkbox" aria-checked={row.checked ? 'true' : 'false'} data-testid={row.testid}
      {@attach attrs({ accessories: row.checked ? 'checkmark' : null })} ondidSelectItem={() => row.onchange?.(!row.checked)}>
    </nc-collection-view-list-cell>
  {:else if row.kind === 'action' || row.kind === 'add'}
    <nc-collection-view-list-cell text={row.label} image={row.image} image-corner-radius={row.image ? 8 : undefined}
      text-color={row.destructive ? 'systemRed' : row.kind === 'action' ? 'tintColor' : undefined}
      selectable={row.disabled ? 'false' : undefined} aria-disabled={row.disabled ? 'true' : undefined} data-testid={row.testid}
      {@attach attrs({ accessories: row.kind === 'add' ? 'insert' : null })} editing={row.kind === 'add' || undefined}
      ondidSelectItem={() => { if (!row.disabled) row.onselect?.(); }}></nc-collection-view-list-cell>
  {:else if row.label}
    <nc-collection-view-list-cell text={row.label} selectable="false">
      <nc-text-field slot="accessory" class="trailing" border-style="none" text-alignment="right" placeholder={row.placeholder ?? ''}
        id={row.id} aria-label={row.label} aria-invalid={row.invalid ? 'true' : undefined}
        keyboard-type={row.keyboard} autocapitalization-type={row.autocapitalize} data-testid={row.testid}
        {@attach edits(row.oninput, row.value ?? '')}></nc-text-field>
    </nc-collection-view-list-cell>
  {:else}
    <nc-collection-view-list-cell selectable="false">
      <nc-text-field border-style="none" placeholder={row.placeholder} id={row.id}
        keyboard-type={row.keyboard} aria-label={row.placeholder} aria-invalid={row.invalid ? 'true' : undefined}
        data-testid={row.testid} {@attach edits(row.oninput, row.value ?? '')}></nc-text-field>
    </nc-collection-view-list-cell>
  {/if}
{/snippet}

<nc-collection-view list-appearance="insetGrouped" scrolls="false" {...rest}>
  {#each sections as section, index (section.id ?? index)}
    <nc-list-section header={section.header} footer={section.errors?.length ? undefined : section.footer}>
      {#each section.rows ?? section.fields ?? [] as row (row.id)}{@render field(row)}{/each}
      {#if section.repeating}
        {@const repeating = section.repeating}
        {#if repeating.choices}
          {@const left = repeating.choices.filter(choice => !repeating.items.some(item => item.value === choice.label))}
          {#each repeating.items as item (item.id)}
            <nc-collection-view-list-cell selectable="false" {@attach removable(`Remove ${item.value}`)} editing aria-label={`${item.label}, ${item.value}`}
              ondidSelectItem={() => repeating.onremove?.(item)}>
              <span class="stacked picked-row"><span class="caption">{item.label}</span><span class="picked">{item.value}</span></span>
            </nc-collection-view-list-cell>
          {/each}
          <nc-collection-view-list-cell text={repeating.addTitle} text-color={left.length ? 'tintColor' : 'tertiaryLabel'} {@attach attrs({ accessories: 'insert' })} editing
            selectable={left.length ? undefined : 'false'} aria-disabled={left.length ? undefined : 'true'} aria-haspopup="menu"
            ondidSelectItem={event => { if (left.length) presentMenu(menu({ children: left.map(choice =>
              action({ title: choice.label, identifier: String(choice.label), handler: () => repeating.onpick?.(choice) })) }), event.currentTarget); }}></nc-collection-view-list-cell>
        {:else}
        {#each repeating.items as item (item.id)}
          <nc-collection-view-list-cell selectable="false" {@attach removable(repeating.removeLabel ?? 'Remove')} editing
            ondidSelectItem={() => repeating.onremove?.(item)}>
            <nc-text-field class="repeated" border-style="none" placeholder={item.label} aria-label={item.label} font={repeating.mono ? MONO : 'body'}
              {@attach edits(value => repeating.oninput?.(item, value), item.value ?? '')}></nc-text-field>
          </nc-collection-view-list-cell>
        {/each}
        <nc-collection-view-list-cell text={repeating.addTitle} text-color="tintColor" {@attach attrs({ accessories: 'insert' })} editing
          ondidSelectItem={() => repeating.onadd?.()}></nc-collection-view-list-cell>
        {/if}
      {/if}
      {#if section.errors?.length}
        <div slot="footer" class="footer">
          {#each section.errors as error (error)}<p class="error" role="alert">{error}</p>{/each}
          {#if section.footer}<p>{section.footer}</p>{/if}
        </div>
      {/if}
    </nc-list-section>
  {/each}
</nc-collection-view>

<style>
  /* A labelled field takes the rest of its row; a section's problems read in the system red above its footer. */
  .trailing { min-width: 9em; flex: 1; }
  /* Contacts' edit fields: the label small and tinted over the field (a phone's "mobile"). */
  /* Measured on the prototype's form (iOS 18): a labelled field's row 68 pt, a picker's 81, a chosen value's 62 with its
     text 12 pt after the − (UIKit's 15, less the 3 the prototype's HStack takes back). */
  .stacked { display: grid; gap: 2px; width: 100%; padding: 13px 0; }
  .picked-row { padding: 11px 0; margin-inline-start: -5px; }
  /* A typed one (a variable) takes the rest of the row, its text as near the − as a chosen value's. */
  .repeated { flex: 1; width: 100%; min-width: 0; margin-inline-start: -5px; }
  .caption { font: var(--nc-font-subheadline); color: var(--nc-tint); }
  .stacked nc-text-field { width: 100%; min-height: 22px; }
  .picked { font: var(--nc-font-body); color: var(--nc-color-label); }
  .popup { display: inline-flex; align-items: center; gap: 5px; justify-self: start; box-sizing: border-box; height: 35px; margin: 0; padding: 0 12px; border: 0; background: none;
    font: var(--nc-font-body); color: var(--nc-tint); cursor: pointer; }
  .footer { display: grid; gap: 4px; padding: 6px 20px 0; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  .footer p { margin: 0; }
  .error { color: var(--nc-color-system-red); }
</style>
