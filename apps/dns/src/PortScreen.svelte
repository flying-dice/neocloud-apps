<script lang="ts">
  import { portProblem } from './model.ts';
  import { app, savePort } from './store.svelte.ts';
  import { field } from './field.ts';
  import Footer from './Footer.svelte';

  // The port, on a page of its own: Save, top right, once the value is valid and different (decision 003).
  let text = $state(String(app.board?.settings.port ?? ''));
  const problem = $derived(portProblem(text));
  const canSave = $derived(!problem && Number(text.trim()) !== app.board?.settings.port);
</script>

<nc-screen title="Port" data-screen="port" data-testid="port">
  <nc-bar-item title="Save" prominent disabled={!canSave || undefined} data-testid="save" onclick={() => savePort(text)}></nc-bar-item>
  <nc-list>
    <nc-section>
      <nc-row>
        <nc-text-field class="fill" placeholder="53" accessibility-label="Port" keyboard-type="numberPad" data-testid="port-field"
          {@attach field({ value: text, oninput: value => (text = value), onreturn: () => { if (canSave) savePort(text); } })}></nc-text-field>
      </nc-row>
      <div slot="footer"><Footer {problem} note="The port your machines ask on. Most networks use 53." /></div>
    </nc-section>
  </nc-list>
</nc-screen>

<style>
  .fill { width: 100%; }
</style>
