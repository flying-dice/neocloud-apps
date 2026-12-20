<script lang="ts">
  import Footer from './Footer.svelte';
  import FieldRow from './FieldRow.svelte';
  import { app, canSave, cancelForm, formChanged, formIssue, saveForm } from './store.svelte.ts';
  import type { FieldId, Issue, SiteForm } from './types.ts';

  // New Site and Edit Site, as iOS 18 Settings' sheet for joining another Wi-Fi network: Cancel and the confirming
  // action in the bar, each value's name to the left of its field, and a footer saying what the values are for. The
  // refusal replaces its group's footer, in red, and the value's name turns red (stories 004, 005, 008).
  let { form }: { form: SiteForm } = $props();

  const issue = $derived(formIssue(form));
  const isNew = $derived(form.id === null);
  const sharedPort = $derived(app.server?.sharedPort ?? 80);
  const set = (field: FieldId) => (value: string) => { form.input[field] = value; };
  const about = (fields: FieldId[], current: Issue | null) => (current && fields.includes(current.field) ? current : null);
  let cancel: HTMLElement | undefined = $state();
</script>


<!-- A swipe down can't throw away what was typed: it asks, as Cancel does. -->
<nc-sheet presented={!form.closing || undefined} modal-presentation-style="formSheet" detents="large" data-testid="site-sheet"
  is-modal-in-presentation={formChanged(form) || undefined} ondidAttemptToDismiss={cancelForm} ondidDismiss={() => (app.form = null)}
  onkeydown={(event: KeyboardEvent) => { if (event.key === 'Escape' && !form.discarding) { event.preventDefault(); cancelForm(); } }}>
  <nc-stack>
    <nc-screen title={isNew ? 'New Site' : 'Edit Site'} data-screen="form">
      <nc-bar-item bind:this={cancel} system-item="cancel" placement="leading" data-testid="cancel-site" onclick={cancelForm}></nc-bar-item>
      <nc-bar-item title={isNew ? 'Add' : 'Save'} prominent data-testid="save-site" disabled={!canSave(form) || undefined} onclick={saveForm}></nc-bar-item>
      <nc-list>
        <nc-section>
          <!-- New things open ready to use (STYLE-GUIDE rule 16): the name, with the keyboard up. -->
          <FieldRow label="Name" value={form.input.name} placeholder="Blog" autocapitalize="words" warning={issue?.field === 'name'}
            autofocus={isNew && !formChanged(form)} oninput={set('name')} />
          <FieldRow label="Folder" value={form.input.folder} placeholder="/Users/me/Sites/blog" keyboard="URL" warning={issue?.field === 'folder'} oninput={set('folder')} />
          <Footer text={about(['name', 'folder'], issue)?.message ?? 'The folder on this machine whose files the site serves. Its files are never changed.'} warning={!!about(['name', 'folder'], issue)} />
        </nc-section>
        <nc-section>
          <FieldRow label="Port" value={form.input.port} placeholder="8081" keyboard="numberPad" warning={issue?.field === 'port'} oninput={set('port')} />
          <FieldRow label="Hostnames" value={form.input.hostnames} placeholder="blog.home" keyboard="URL" warning={issue?.field === 'hostnames'} oninput={set('hostnames')} />
          <Footer text={about(['port', 'hostnames'], issue)?.message
            ?? `Give the site its own port on this machine, hostnames, or both. Hostnames share the port for hostnames, ${sharedPort}. Separate them with commas or spaces.`}
            warning={!!about(['port', 'hostnames'], issue)} />
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>
</nc-sheet>

{#if form.discarding}
  <!-- As iOS 18 Contacts asks: Discard Changes or Keep Editing, an action sheet on a phone, a popover from Cancel on iPad. -->
  <nc-alert-controller presented preferred-style="actionSheet" source={cancel ?? null}
    title={isNew ? 'Are you sure you want to discard this new site?' : 'Are you sure you want to discard your changes?'}
    onactionTriggered={(event: CustomEvent<{ index: number }>) => { form.discarding = false; if (event.detail?.index === 0) form.closing = true; }}
    ondidDismiss={() => (form.discarding = false)}>
    <nc-alert-action title="Discard Changes" action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Keep Editing" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{/if}

