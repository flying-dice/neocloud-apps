<script lang="ts">
  import { NCCellAccessory, NCFont, menu, action, presentMenu } from '@neocloud/kit';

  /**
   * The editor's form, as Contacts' edit card: inset sections of shell rows, each row a field. A section's `footer`
   * explains it; its `errors` show beneath it in red, as iOS shows a field's problem.
   *
   * `sections`: [{ id, header?, footer?, errors?, rows?, repeating? }]. A row is one of (`kind`):
   *   - text (default): { id, label?, placeholder?, value, oninput(value), stacked?, mono?, lines?, keyboard?, autocapitalize?, testid }.
   *     Without a label the field fills the row; `stacked`: the label small and tinted above the field.
   *   - choice: { id, label, value, options: [{ value, label }], placeholder?, onchange(value), stacked?, testid }: the value
   *     trails the label and a tap opens a menu of the options; stacked, the value is a tinted pop-up button under it.
   *   - action: { id, label, destructive?, onselect(), testid }.
   * `repeating`: Contacts' phones: { items: [{ id, label, value }], addTitle, onadd(), onremove(item), oninput(item, value),
   *   removeLabel?, mono? }. With `choices` the items are picked, not typed: each shows its label small and tinted over
   *   its value, and the ⊕ row opens a menu of the choices not yet taken, calling onpick(choice).
   */
  /* eslint-disable @typescript-eslint/no-explicit-any */
  let { sections = [] }: { sections: any[] } = $props();

  /** A text field's text and edits. The value is written into the field only while it isn't being edited: writing it
   *  back on each keystroke would reset the field under the person's typing. */
  const edits = (handler: ((value: string) => void) | undefined, value = '') => (field: any) => {
    if (!field.matches(':focus-within') && field.text !== value) field.text = value;
    const changed = (event: CustomEvent<{ text?: string }>) => handler?.(event.detail?.text ?? field.text ?? '');
    field.addEventListener('editingChanged', changed);
    return () => field.removeEventListener('editingChanged', changed);
  };
  const options = (row: any) => (row.placeholder ? [{ value: '', label: row.placeholder }, ...row.options] : row.options);
  const optionsMenu = (row: any) => menu({ options: ['singleSelection'], children: options(row).map((option: any) =>
    action({ title: option.label, identifier: String(option.value), state: option.value === (row.value ?? '') ? 'on' : 'off',
      handler: () => row.onchange?.(option.value) })) });
  /** A choice row's pop-up menu: the options, the current one checked. */
  const popUp = (row: any) => (cell: any) => { cell.accessories = [NCCellAccessory.popUpMenu(optionsMenu(row))]; };
  /** Contacts' red − before a repeating field, read as "Remove …"; the green ⊕ on its add row. */
  const removable = (label: string) => (cell: any) => { cell.accessories = [NCCellAccessory.delete({ accessibilityLabel: label })]; };
  const insertable = (cell: any) => { cell.accessories = [NCCellAccessory.insert()]; };
  const current = (row: any) => row.options.find((option: any) => option.value === row.value)?.label ?? row.placeholder ?? '';
  // Body type in SF Mono, for a command or a path.
  const MONO = NCFont.preferredFont('body').withDesign('monospaced');
</script>

{#snippet field(row: any)}
  {#if row.kind === 'choice' && row.stacked}
    <nc-row data-testid={row.testid} data-value={row.value ?? ''}>
      <span class="stacked">
        <span class="caption">{row.label}</span>
        <button type="button" class="popup" aria-label={`${row.label}, ${current(row)}`} aria-haspopup="menu"
          onclick={(event) => presentMenu(optionsMenu(row), event.currentTarget)}>
          {current(row)}<nc-image-view image="chevron.up.chevron.down" tint-color="tintColor" point-size="13" symbol-weight="semibold" aria-hidden="true"></nc-image-view>
        </button>
      </span>
    </nc-row>
  {:else if row.kind === 'choice'}
    <nc-row text={row.label} value={current(row)} aria-label={row.label} data-testid={row.testid} data-value={row.value ?? ''} {@attach popUp(row)}></nc-row>
  {:else if row.kind === 'action'}
    <nc-row text={row.label} action destructive={row.destructive || undefined} data-testid={row.testid} onselect={() => row.onselect?.()}></nc-row>
  {:else if row.stacked}
    <nc-row>
      <label class="stacked"><span class="caption">{row.label}</span>
        <nc-text-field border-style="none" placeholder={row.placeholder ?? ''} id={row.id} aria-label={row.label} font={row.mono ? MONO : 'body'}
          keyboard-type={row.keyboard} autocapitalization-type={row.autocapitalize}
          style:min-height={row.lines > 1 ? `${row.lines * 22}px` : undefined} style:align-items={row.lines > 1 ? 'start' : undefined}
          data-testid={row.testid} {@attach edits(row.oninput, row.value ?? '')}></nc-text-field></label>
    </nc-row>
  {:else}
    <nc-row>
      <nc-text-field class="fill" border-style="none" placeholder={row.placeholder} id={row.id} aria-label={row.placeholder}
        keyboard-type={row.keyboard} autocapitalization-type={row.autocapitalize} data-testid={row.testid}
        {@attach edits(row.oninput, row.value ?? '')}></nc-text-field>
    </nc-row>
  {/if}
{/snippet}

<nc-list>
  {#each sections as section (section.id)}
    <nc-section header={section.header} footer={section.errors?.length ? undefined : section.footer}>
      {#each section.rows ?? [] as row (row.id)}{@render field(row)}{/each}
      {#if section.repeating}
        {@const repeating = section.repeating}
        {#if repeating.choices}
          {@const left = repeating.choices.filter((choice: any) => !repeating.items.some((item: any) => item.value === choice.label))}
          {#each repeating.items as item (item.id)}
            <nc-row editing aria-label={`${item.label}, ${item.value}`} {@attach removable(`Remove ${item.value}`)} onselect={() => repeating.onremove?.(item)}>
              <span class="stacked picked-row"><span class="caption">{item.label}</span><span class="picked">{item.value}</span></span>
            </nc-row>
          {/each}
          <nc-row text={repeating.addTitle} editing action={left.length > 0 || undefined} disabled={!left.length || undefined} aria-haspopup="menu" {@attach insertable}
            onselect={(event: Event) => { if (left.length) presentMenu(menu({ children: left.map((choice: any) =>
              action({ title: choice.label, identifier: String(choice.label), handler: () => repeating.onpick?.(choice) })) }), event.currentTarget as HTMLElement); }}></nc-row>
        {:else}
          {#each repeating.items as item (item.id)}
            <nc-row editing {@attach removable(repeating.removeLabel ?? 'Remove')} onselect={() => repeating.onremove?.(item)}>
              <nc-text-field class="repeated" border-style="none" placeholder={item.label} aria-label={item.label} font={repeating.mono ? MONO : 'body'}
                {@attach edits(value => repeating.oninput?.(item, value), item.value ?? '')}></nc-text-field>
            </nc-row>
          {/each}
          <nc-row text={repeating.addTitle} editing action {@attach insertable} onselect={() => repeating.onadd?.()}></nc-row>
        {/if}
      {/if}
      {#if section.errors?.length}
        <div slot="footer" class="footer">
          {#each section.errors as error (error)}<p class="error" role="alert">{error}</p>{/each}
          {#if section.footer}<p>{section.footer}</p>{/if}
        </div>
      {/if}
    </nc-section>
  {/each}
</nc-list>

<style>
  .fill { width: 100%; }
  /* Measured on the prototype's form (iOS 18): a labelled field's row 68 pt, a picker's 81, a chosen value's 62 with its
     text 12 pt after the − (UIKit's 15, less the 3 the prototype's HStack takes back). */
  .stacked { display: grid; gap: 2px; width: 100%; padding: 13px 0; }
  .picked-row { padding: 11px 0; margin-inline-start: -5px; }
  /* A typed one (a variable) takes the rest of the row, its text as near the − as a chosen value's. */
  .repeated { flex: 1; width: 100%; min-width: 0; margin-inline-start: -5px; }
  .caption { font: var(--nc-font-subheadline); color: var(--nc-tint); }
  .stacked nc-text-field { width: 100%; min-height: 22px; }
  .picked { font: var(--nc-font-body); color: var(--nc-color-label); }
  .popup { display: inline-flex; align-items: center; gap: 5px; justify-self: start; box-sizing: border-box; height: 35px; margin: 0; padding: 0 12px;
    border: 0; background: none; font: var(--nc-font-body); color: var(--nc-tint); cursor: pointer; }
  .footer { display: grid; gap: 4px; padding: 6px 20px 0; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  .footer p { margin: 0; }
  .error { color: var(--nc-color-system-red); }
</style>
