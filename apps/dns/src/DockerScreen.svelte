<script lang="ts">
  import { dockerProblem, dockerTitle } from './model.ts';
  import { app, connectDocker } from './store.svelte.ts';
  import { field } from './field.ts';
  import Footer from './Footer.svelte';

  // Which Docker runs the server: the one in use, its version and image, and another to use instead (story 010).
  // Connect, top right, once the address is one Docker can be reached at and different, or the one in use is lost.
  const server = $derived(app.board?.server);
  let text = $state(app.board?.server.docker?.address ?? '');
  const problem = $derived(dockerProblem(text));
  const reachable = $derived(server?.docker_reachable !== false);
  const canConnect = $derived(!problem && ((text.trim() || null) !== (server?.docker?.address ?? null) || !reachable));
</script>

<nc-screen title="Docker" data-screen="docker" data-testid="docker">
  <nc-bar-item title="Connect" prominent disabled={!canConnect || undefined} data-testid="connect" onclick={() => connectDocker(text)}></nc-bar-item>
  {#if server}
    <nc-list>
      <nc-section>
        <nc-row text="In Use" value={dockerTitle(server)}></nc-row>
        <nc-row text="Status" value={reachable ? 'Connected' : 'Can’t be reached'}></nc-row>
        <nc-row text="Version" value={reachable ? (server.docker?.version ?? '—') : '—'}></nc-row>
        <nc-row text="Image" value={server.docker?.image ?? '—'}></nc-row>
      </nc-section>
      <nc-section header="Use Another Docker">
        <nc-row>
          <nc-text-field class="fill" placeholder="tcp://192.168.1.5:2375" accessibility-label="Docker Address" keyboard-type="URL"
            autocapitalization-type="none" autocorrection-type="no" data-testid="docker-field"
            {@attach field({ value: text, oninput: value => (text = value), onreturn: () => { if (canConnect) connectDocker(text); } })}></nc-text-field>
        </nc-row>
        <div slot="footer"><Footer {problem} note="Leave it empty to use this machine’s Docker." /></div>
      </nc-section>
    </nc-list>
  {/if}
</nc-screen>

<style>
  .fill { width: 100%; }
</style>
