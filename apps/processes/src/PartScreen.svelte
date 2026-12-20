<script lang="ts">
  import ExpandButton from './ExpandButton.svelte';
  import UsageRow from './UsageRow.svelte';
  import { PARTS, bytes, diskUse, duration, finite, machineCPU, machineEndings, memoryUse, percent, rate, swapUse } from './model.ts';
  import { app } from './store.svelte.ts';
  import type { Part } from './types.ts';

  // One part of the machine, close up (story 012): read-only values in groups, a footer saying what they cover.
  let { part }: { part: Part } = $props();
  const m = $derived(app.machine);
  const info = $derived(PARTS[part]);
  const processors = $derived(finite(m?.cpus) ? m.cpus : m?.cores?.length ?? null);
  const use = $derived(m && (part === 'memory' ? memoryUse(m) : part === 'swap' ? swapUse(m) : part === 'disks' ? diskUse(m) : null));
  const amountsFooter: Partial<Record<Part, string>> = { swap: 'Memory the machine has moved to disk to make room.', disks: 'Across all disks.' };
  const minutes = ['1 Minute', '5 Minutes', '15 Minutes'];
</script>

{#snippet value(label: string, shown: string)}
  <nc-row selectable="false" text={label} value={shown} aria-label={`${label}, ${shown}`}></nc-row>
{/snippet}
{#snippet note(text: string)}
  <nc-section><nc-row selectable="false" aria-label={text}><span class="note">{text}</span></nc-row></nc-section>
{/snippet}

<nc-screen title={info.title} data-screen="part" data-testid={'part-screen-' + part}>
  <ExpandButton />
  {#if m}
    <nc-list>
      {#if part === 'processor'}
        {@const cpu = machineCPU(m)}
        {#if cpu != null && m.cores?.length}
          <nc-section>{@render value('All Cores', percent(cpu))}</nc-section>
          <nc-section header="Cores" footer="A share of each core, measured since the last reading.">
            {#each m.cores as load, index (index)}
              <UsageRow title={`Core ${index + 1}`} value={percent(load)} fraction={load / 100} color={info.color} />
            {/each}
          </nc-section>
        {:else if cpu != null}
          <nc-section footer="Measured since the last reading.">{@render value('All Cores', percent(cpu))}</nc-section>
        {:else}
          {@render note('CPU needs two readings. It appears after the next refresh.')}
        {/if}
      {:else if part === 'load'}
        {#if m.load?.length === 3}
          <nc-section footer={`How many programs were running or waiting for a processor, on average.${processors ? ` This machine has ${processors} processors.` : ''}`}>
            {#each minutes as label, index (label)}{@render value(label, m.load[index].toFixed(2))}{/each}
          </nc-section>
        {:else}
          {@render note('This machine didn’t report any.')}
        {/if}
      {:else if part === 'memory' || part === 'swap' || part === 'disks'}
        {#if use}
          <nc-section footer={amountsFooter[part]}>
            <UsageRow title="In Use" value={`${Math.round((use.used / use.total) * 100)}%`} fraction={use.used / use.total} color={info.color} />
            {@render value('Used', bytes(use.used))}
            {@render value('Free', bytes(use.total - use.used))}
            {@render value('Total', bytes(use.total))}
          </nc-section>
        {:else}
          {@render note('This machine didn’t report any.')}
        {/if}
      {:else if part === 'network'}
        <nc-section footer="Per second, across all network interfaces.">
          {@render value('Received', finite(m.rx_bytes_s) ? rate(m.rx_bytes_s) : 'Not measured yet')}
          {@render value('Sent', finite(m.tx_bytes_s) ? rate(m.tx_bytes_s) : 'Not measured yet')}
        </nc-section>
      {:else}
        <nc-section>
          {@render value('Name', m.hostname || 'Not reported')}
          {@render value('System', m.os || 'Not reported')}
          {@render value('Kernel', m.kernel || 'Not reported')}
          {@render value('Architecture', m.arch || 'Not reported')}
          {@render value('Processors', processors != null ? String(processors) : 'Not reported')}
          {@render value('Uptime', finite(m.uptime_s) ? duration(m.uptime_s) : 'Not reported')}
          {@render value('Processes', String(app.processes.length))}
        </nc-section>
        <nc-section header="Ways to End a Program">
          {@render value('Terminate', machineEndings(m).includes('terminate') ? 'Offered' : 'Not Offered')}
          {@render value('Force Terminate', machineEndings(m).includes('force-terminate') ? 'Offered' : 'Not Offered')}
        </nc-section>
      {/if}
    </nc-list>
  {/if}
</nc-screen>

<style>
  .note { display: block; padding: 11px 0; font: var(--nc-font-body); color: var(--nc-color-secondary-label); }
</style>
