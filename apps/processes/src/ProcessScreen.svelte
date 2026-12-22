<script lang="ts">
  import ExpandButton from './ExpandButton.svelte';
  import Path from './Path.svelte';
  import { REASONS, children, cpuText, displayName, duration, endingTitle, explanation, finite, kb, machineEndings, stateTitle } from './model.ts';
  import { app, ask, byPid, openProcessById, refusal } from './store.svelte.ts';
  import type { Ending, ProcessRow } from './types.ts';

  // The open program, as iOS 18 Contacts' card: who it is, its facts in grouped read-only rows (Settings' values), where
  // it came from and what it started, and the endings last, each in its own group with what it does under it (decision
  // 007). When neither can be used, both stay, dimmed, with why under them (story 010).
  let { proc }: { proc: ProcessRow } = $props();

  const quit = $derived(!!app.quit[proc.id]);
  const parent = $derived(byPid(proc.ppid));
  const kids = $derived(children(proc, app.processes));
  const endings = $derived(machineEndings(app.machine));
  const refused = $derived(refusal(proc));
  const outcome = $derived(app.outcomes[proc.id]);
  const name = $derived(displayName(proc));
  const facts = $derived([
    [['CPU', quit ? '0%' : cpuText(proc)], ['Memory', kb(proc.rss_kb)], ['Virtual Memory', kb(proc.vsz_kb)],
      ['Threads', finite(proc.threads) ? String(proc.threads) : 'Not reported']],
    [['User', proc.user || 'Not reported'], ['Running Time', finite(proc.elapsed_s) ? duration(proc.elapsed_s) : 'Not reported']],
  ]);
  /** What the terminate group says under it: what it does, or what it did. */
  const footer = (ending: Ending) => {
    if (outcome?.ending === ending) return outcome.ok && ending === 'terminate' ? `${outcome.text} If it keeps running, it ignored the request.` : outcome.text;
    const said = explanation(ending, proc);
    return ending === 'force-terminate' && !endings.includes('terminate') ? 'This machine can only stop a program at once. ' + said : said;
  };
  const refusedFooter = $derived(refused ? [outcome?.text, REASONS[refused]].filter(Boolean).join(' ') : '');

  // Following a parent or child opens it in this one's place (decision 005), from the top of its page.
  let screen: HTMLElement | undefined = $state();
  function follow(other: ProcessRow) {
    openProcessById(other.id);
    screen?.scrollTo?.({ top: 0 });
  }
</script>

<!-- A program to follow to: its name on one line (a long one ends in an ellipsis) and its PID, opening it in place. -->
{#snippet relative(other: ProcessRow)}
  <nc-row accessory="chevron" aria-label={`${displayName(other)}, PID ${other.pid}`} data-testid={'follow-' + other.pid} onselect={() => follow(other)}>
    <span class="relative"><span class="name">{displayName(other)}</span><span class="pid">PID {other.pid}</span></span>
  </nc-row>
{/snippet}

{#snippet ending(which: Ending, disabled: boolean)}
  <nc-row text={endingTitle(which)} action destructive={(which === 'force-terminate' && !disabled) || undefined} disabled={disabled || undefined}
    data-testid={'ending-' + which} onselect={(event: Event) => { if (!disabled) ask(which, proc, event.currentTarget as HTMLElement); }}></nc-row>
{/snippet}

<nc-screen title={name} data-screen="process" data-testid="process" bind:this={screen}>
  <ExpandButton />
  <nc-list>
    <!-- Who it is: the full name, which wraps (the bar's title cuts a long one), over its PID and state. -->
    <nc-section>
      <nc-row selectable="false" aria-label={`${name}, PID ${proc.pid} · ${quit ? 'Has Quit' : stateTitle(proc.state)}`}>
        <span class="who"><span class="heading">{name}</span><span class="state">PID {proc.pid} · {quit ? 'Has Quit' : stateTitle(proc.state)}</span></span>
      </nc-row>
    </nc-section>
    {#each facts as group, index (index)}
      <nc-section>
        {#each group as [label, value] (label)}
          <nc-row selectable="false" text={label} value={value} aria-label={`${label}, ${value}`}></nc-row>
        {/each}
      </nc-section>
    {/each}
    <nc-section header="Command">
      <nc-row selectable="false" aria-label={proc.cmdline ?? undefined}><Path text={proc.cmdline} /></nc-row>
    </nc-section>
    <nc-section header="Executable">
      <nc-row selectable="false" aria-label={proc.exe ?? undefined}><Path text={proc.exe} /></nc-row>
    </nc-section>
    <!-- Where it came from and what it started (story 006). -->
    <nc-section header="Parent">
      {#if parent}
{@render relative(parent)}
      {:else}
        <nc-row selectable="false" aria-label={proc.ppid == null ? 'None' : 'Not running'}><span class="none">{proc.ppid == null ? 'None' : 'Not running'}</span></nc-row>
      {/if}
    </nc-section>
    {#if kids.length}
      <nc-section header="Children">
        {#each kids as child (child.id)}
{@render relative(child)}
        {/each}
      </nc-section>
    {/if}
    {#if refused}
      <nc-section footer={refusedFooter}>
        {#each endings as which (which)}{@render ending(which, true)}{/each}
      </nc-section>
    {:else}
      {#each endings as which (which)}
        <nc-section footer={footer(which)}>{@render ending(which, false)}</nc-section>
      {/each}
    {/if}
  </nc-list>
</nc-screen>

<style>
  /* The name in title3 semibold over its PID and state: 76 pt, as the prototype's header row. */
  .who { display: grid; gap: 4px; padding: 15px 0; }
  .heading { font: var(--nc-font-title3); font-weight: 600; color: var(--nc-color-label); overflow-wrap: anywhere; }
  .state { font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); }
  /* Tabular figures on the PID only: SF's tnum also widens the hyphen, which would misdraw a name as 'sync - worker'. */
  .relative { display: flex; align-items: baseline; gap: 8px; width: 100%; padding: 11px 0; font: var(--nc-font-body); }
  .relative .name { flex: 1; min-width: 0; color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .relative .pid { color: var(--nc-color-secondary-label); font-variant-numeric: tabular-nums; white-space: nowrap; margin-inline-end: -4px; }
  .none { display: block; padding: 11px 0; font: var(--nc-font-body); color: var(--nc-color-secondary-label); }
</style>
