<script lang="ts">
  import { count, isUp, megabytes, runState } from './model.ts';
  import {
    app, closeSheet, containerById, containersIn, dangling, pruneImages, pruneVolumes, recipeById, removeContainer, removeImage,
    removeNetwork, removeRecipe, removeStack, removeVolume, saveContainer, unusedVolumes,
  } from './store.svelte.ts';

  // The questions and refusals (decisions 003 and 005): a refusal is an alert with Docker's words, Copy and OK; removing
  // asks, with the choices as its buttons, as an action sheet (each choice the whole width); a refusal the app can tell
  // before asking Docker is an alert with only OK.
  // The kit dismisses an alert before it runs the answer (as UIKit does, so an answer can present another alert), so a
  // dismissal clears the alert a task later, after the answer, and only if the answer hasn't put up another (#26).
  const dismiss = () => { const asked = app.alert; setTimeout(() => { if (app.alert === asked) app.alert = null; }); };
  // The answer runs while the alert still holds what it asks about, then the alert goes, unless the answer put up another.
  const chose = (handlers: (() => void)[]) => (event: CustomEvent<{ index: number }>) => {
    const asked = app.alert;
    handlers[event.detail?.index ?? -1]?.();
    if (app.alert === asked) app.alert = null;
  };
  /** The alert's card is what VoiceOver reads as the alert, named by its title (the kit's card has no role yet: a
   *  shared need). */
  const named = (title: string) => (controller: HTMLElement & { updateComplete?: Promise<unknown> }) => {
    let frame = 0;
    const mark = () => {
      const card = controller.shadowRoot?.querySelector('[part=alert]');
      if (card) { card.setAttribute('role', 'alertdialog'); card.setAttribute('aria-label', title); }
      else frame = requestAnimationFrame(mark);
    };
    mark();
    return () => cancelAnimationFrame(frame);
  };
  const sheetName = $derived(app.sheet?.kind === 'container' ? app.sheet.draft.name || app.sheet.original.name : '');
</script>

{#if app.alert?.kind === 'failure'}
  {@const failure = app.alert.failure}
  <nc-alert-controller presented preferred-style="alert" title={failure.title} {@attach named(failure.title)} message={failure.context ? failure.context + '\n\n' + failure.words : failure.words}
    onactionTriggered={chose([() => navigator.clipboard?.writeText(failure.words).catch(() => {})])} ondidDismiss={dismiss}>
    <nc-alert-action title="Copy" action-style="default"></nc-alert-action>
    <nc-alert-action title="OK" action-style="default" preferred></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'refused'}
  <nc-alert-controller presented preferred-style="alert" title={app.alert.title} {@attach named(app.alert.title)} message={app.alert.message} onactionTriggered={dismiss} ondidDismiss={dismiss}>
    <nc-alert-action title="OK" action-style="default"></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'remove-container'}
  {@const { id } = app.alert}
  {@const c = containerById(id)}
  {@const up = !!c && isUp(runState(c.state))}
  {@const stack = c?.labels?.['com.docker.compose.project']}
  <nc-alert-controller presented preferred-style="actionSheet" title={`Remove “${c?.name ?? ''}”?`}
    message={[up ? 'It’s running.' : '', 'Its anonymous volumes stay unless you remove them too.', stack ? `Compose makes it again the next time “${stack}” starts.` : ''].filter(Boolean).join(' ')}
    onactionTriggered={chose([() => removeContainer(id, false), () => removeContainer(id, true)])} ondidDismiss={dismiss}>
    <nc-alert-action title={up ? 'Stop and Remove' : 'Remove Container'} action-style="destructive"></nc-alert-action>
    <nc-alert-action title={up ? 'Stop and Remove with Volumes' : 'Remove with Volumes'} action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'remove-stack'}
  {@const { stack } = app.alert}
  <nc-alert-controller presented preferred-style="actionSheet" title={`Remove “${stack}”?`}
    message={`This removes its ${count(containersIn(`stack:${stack}`).length, 'container')} and its network. Its volumes stay.`}
    onactionTriggered={chose([() => removeStack(stack)])} ondidDismiss={dismiss}>
    <nc-alert-action title="Remove Stack" action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'remove-image'}
  {@const { id } = app.alert}
  {@const image = app.images.find(i => i.id === id)}
  {@const users = image?.containers ?? []}
  <nc-alert-controller presented preferred-style="actionSheet" title={`Remove “${image?.name ?? 'dangling image'}”?`}
    message={users.length ? `Stopped containers use it: ${users.join(', ')}. They can’t start again until it’s back.` : 'Docker pulls it again when a container needs it.'}
    onactionTriggered={chose([() => removeImage(id)])} ondidDismiss={dismiss}>
    <nc-alert-action title={users.length ? 'Remove Anyway' : 'Remove Image'} action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'remove-volume'}
  {@const { name } = app.alert}
  <nc-alert-controller presented preferred-style="actionSheet" title={`Remove “${name}”?`} message="Its data is deleted. You can’t undo this."
    onactionTriggered={chose([() => removeVolume(name)])} ondidDismiss={dismiss}>
    <nc-alert-action title="Remove Volume" action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'remove-network'}
  {@const { name } = app.alert}
  <nc-alert-controller presented preferred-style="actionSheet" title={`Remove “${name}”?`}
    onactionTriggered={chose([() => removeNetwork(name)])} ondidDismiss={dismiss}>
    <nc-alert-action title="Remove Network" action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'remove-recipe'}
  {@const { id } = app.alert}
  <nc-alert-controller presented preferred-style="actionSheet" title={`Remove “${recipeById(id)?.name ?? ''}”?`} message="The images it built stay."
    onactionTriggered={chose([() => removeRecipe(id)])} ondidDismiss={dismiss}>
    <nc-alert-action title="Remove Recipe" action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'prune-images'}
  {@const images = dangling()}
  <nc-alert-controller presented preferred-style="actionSheet" title={`Remove ${count(images.length, 'dangling image')}?`}
    message={`They free about ${megabytes(images.reduce((sum, i) => sum + i.size, 0))}. Images with a name or a container stay.`}
    onactionTriggered={chose([pruneImages])} ondidDismiss={dismiss}>
    <nc-alert-action title="Remove Dangling Images" action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'prune-volumes'}
  {@const volumes = unusedVolumes()}
  <nc-alert-controller presented preferred-style="actionSheet" title={`Remove ${count(volumes.length, 'unused volume')}?`}
    message={`Their data is deleted: ${volumes.map(v => v.name).join(', ')}.`}
    onactionTriggered={chose([pruneVolumes])} ondidDismiss={dismiss}>
    <nc-alert-action title="Remove Unused Volumes" action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'recreate'}
  <!-- Edit's Save recreates the container (story 008): asked, as its footer says. -->
  <nc-alert-controller presented preferred-style="actionSheet" title={`Recreate “${sheetName}”?`}
    message="Saving removes the container and makes it again. Anything it wrote outside a volume or a mounted folder is lost."
    onactionTriggered={chose([saveContainer])} ondidDismiss={dismiss}>
    <nc-alert-action title="Recreate" action-style="default"></nc-alert-action>
    <nc-alert-action title="Cancel" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{:else if app.alert?.kind === 'discard'}
  <nc-alert-controller presented preferred-style="actionSheet" message="Are you sure you want to discard your changes?"
    onactionTriggered={chose([closeSheet])} ondidDismiss={dismiss}>
    <nc-alert-action title="Discard Changes" action-style="destructive"></nc-alert-action>
    <nc-alert-action title="Keep Editing" action-style="cancel"></nc-alert-action>
  </nc-alert-controller>
{/if}
