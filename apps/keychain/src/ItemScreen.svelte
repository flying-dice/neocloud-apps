<script lang="ts">
  import ServiceTile from './ServiceTile.svelte';
  import { WORDS, type Item } from './keychain.ts';
  import { footerArrived } from './relayout.ts';
  import { app, askDelete, copyAccount, copyPassword, hide, show } from './store.svelte.ts';

  // An item's page (stories 004, 005, 009), as iOS 18 Passwords' page for a password: grouped rows on the grey ground,
  // the service's tile and name, the account, the password as dots until the person asks, the copy rows, and Delete
  // Item last. Each field's label sits over its value, as Contacts' card, so a long account or password wraps in the
  // row's whole width. The bar's title is empty, as every house detail page (decision 008): the service is named beside
  // its tile, and the back button says where the person came from.
  let { item }: { item: Item } = $props();
  const reveal = $derived(app.reveal);
  const passwordLabel = $derived(reveal.kind === 'asking' ? `Password, ${WORDS.asking}, ${WORDS.mayAsk}`
    : reveal.kind === 'shown' ? `Password, ${reveal.password}` : 'Password, Hidden');
</script>

{#snippet footer(text: string, error = false)}
  <!-- The kit's grouped footer, in red for a refusal: one sentence beside what it is about (decision 004). -->
  <div slot="footer" role={error ? 'alert' : undefined} {@attach footerArrived}>
    <nc-list-content-view configuration="groupedFooter" {text} text-color={error ? 'systemRed' : undefined}></nc-list-content-view>
  </div>
{/snippet}

{#snippet copyRow(title: string, done: boolean, onselect: () => void)}
  <!-- An action row in the tint (Contacts' card rows); once done it says so in place: "Copied" and a tick (rule 18). -->
  <nc-row action aria-label={done ? `${title}, Copied` : title} onselect={onselect}>
    <span class="copy"><span class="tinted">{title}</span>{#if done}<span class="done"><nc-image-view image="checkmark" point-size="13" symbol-weight="semibold" tint-color="secondaryLabel" aria-hidden="true"></nc-image-view><span>Copied</span></span>{/if}</span>
  </nc-row>
{/snippet}

<div class="page">
  <nc-list>
    <nc-section>
      <nc-row selectable="false" aria-label={item.service}>
        <span class="head"><ServiceTile service={item.service} size={56} /><span class="service">{item.service}</span></span>
      </nc-row>
      <nc-row selectable="false" aria-label={`Account, ${item.account}`}>
        <span class="field"><span class="label">Account</span><span class="value">{item.account}</span></span>
      </nc-row>
      <nc-row selectable="false" data-testid="password">
        <span class="password">
          <span class="field" role="group" aria-label={passwordLabel}>
            <span class="label">Password</span>
            {#if reveal.kind === 'asking'}
              <!-- Story 013: the keychain is working, and may ask the person to allow it. -->
              <span class="asking"><nc-activity-indicator-view animating></nc-activity-indicator-view><span class="secondary">{WORDS.asking}</span></span>
              <span class="hint">{WORDS.mayAsk}</span>
            {:else if reveal.kind === 'shown'}
              <span class="value mono">{reveal.password}</span>
            {:else}
              <span class="value" aria-label="Hidden">••••••••</span>
            {/if}
          </span>
          {#if reveal.kind === 'shown'}
            <button type="button" class="toggle" data-testid="hide" onclick={hide}>Hide</button>
          {:else if reveal.kind !== 'asking'}
            <button type="button" class="toggle" data-testid="show" onclick={show}>Show</button>
          {/if}
        </span>
      </nc-row>
      {#if reveal.kind === 'refused'}
        {@render footer(reveal.why, true)}
      {/if}
    </nc-section>

    <nc-section>
      {@render copyRow('Copy Account', app.copied === 'account', copyAccount)}
      {#if reveal.kind === 'shown'}
        {@render copyRow('Copy Password', app.copied === 'password', copyPassword)}
      {/if}
    </nc-section>

    <nc-section>
      {#if app.deleting}
        <nc-row disabled aria-label="Deleting…">
          <span class="deleting"><nc-activity-indicator-view animating></nc-activity-indicator-view><span class="secondary">Deleting…</span></span>
        </nc-row>
      {:else}
        <!-- As Passwords' Delete Password: a confirmation from the bottom (iPhone), or pointing at this row (iPad). -->
        <nc-row text="Delete Item" action destructive data-testid="delete-item"
          onselect={(event: Event) => askDelete(event.currentTarget as HTMLElement)}></nc-row>
      {/if}
      {#if app.deleting}
        <!-- Story 013: the keychain may ask the person to allow the delete. -->
        {@render footer(WORDS.mayAsk)}
      {:else if app.deleteError}
        {@render footer(app.deleteError, true)}
      {/if}
    </nc-section>
  </nc-list>
</div>

<style>
  .page { display: grid; padding-bottom: 24px; }
  /* Measured on the prototype: the tile and name 86 pt high, the name in title3 semibold beside the 56 pt tile. */
  .head { display: flex; align-items: center; gap: 16px; padding: 15px 0; min-width: 0; }
  .service { font: var(--nc-font-title3-emphasized); letter-spacing: var(--nc-tracking-title3); color: var(--nc-color-label); overflow-wrap: anywhere; -webkit-user-select: text; user-select: text; }
  /* A field: its label over its value, 66 pt for one line (measured on the prototype). */
  .field { display: grid; row-gap: 2px; min-width: 0; padding: 13px 0; }
  .label { font: var(--nc-font-subheadline); letter-spacing: var(--nc-tracking-subheadline); color: var(--nc-color-secondary-label); }
  .value { font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-label); overflow-wrap: anywhere; -webkit-user-select: text; user-select: text; }
  /* The password in a fixed-width face, wrapping on any character. */
  .mono { font-family: ui-monospace, 'SF Mono', Menlo, monospace; letter-spacing: 0; word-break: break-all; }
  /* The password row: the field, and Show or Hide as a 44 pt target at its trailing edge (70 pt, measured). */
  .password { display: flex; align-items: center; gap: 12px; width: 100%; min-width: 0; padding: 13px 0; }
  .password .field { flex: 1; padding: 0; }
  .toggle { flex: none; min-width: 44px; min-height: 44px; margin: 0; padding: 0; border: 0; background: none;
    font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-tint); cursor: pointer; }
  .asking, .deleting { display: flex; align-items: center; gap: 8px; }
  .deleting { padding: 11px 0; }
  .secondary { font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-color-secondary-label); }
  .hint { font: var(--nc-font-footnote); letter-spacing: var(--nc-tracking-footnote); color: var(--nc-color-secondary-label); }
  .copy { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; padding: 11px 0; }
  .tinted { font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); color: var(--nc-tint); }
  .done { display: flex; align-items: center; gap: 5px; font: var(--nc-font-subheadline); letter-spacing: var(--nc-tracking-subheadline); color: var(--nc-color-secondary-label); }
</style>
