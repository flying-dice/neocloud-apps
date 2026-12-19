<script>
  import { deviceIdiom } from '@neocloud/kit/patterns/idiom.js';
  import NavigationStack from '@neocloud/kit/patterns/NavigationStack.svelte';
  import { app, shown } from './store.svelte.js';
  import HomeScreen from './HomeScreen.svelte';
  import DiagnosticsScreen from './DiagnosticsScreen.svelte';
  import EdgeColoursScreen from './EdgeColoursScreen.svelte';
  import KeyboardScreen from './KeyboardScreen.svelte';
  import VariantsScreen from './VariantsScreen.svelte';
  import LogScreen from './LogScreen.svelte';
  import ConfigurationScreen from './ConfigurationScreen.svelte';

  // One stack on every device: Home › a tool. The window is the kit's, as every app has it: its status bar colour,
  // keyboard and safe-area handling are part of the reference configuration.
  const TOOLS = {
    diagnostics: DiagnosticsScreen, edges: EdgeColoursScreen, keyboard: KeyboardScreen,
    variants: VariantsScreen, log: LogScreen, configuration: ConfigurationScreen,
  };
</script>

<nc-window user-interface-idiom={deviceIdiom()} tint-color="systemBlue" data-testid="pwadebug">
  <NavigationStack bar="solid" onpop={shown}>
    <HomeScreen />
    {#each app.stack as tool (tool)}
      {@const Tool = TOOLS[tool]}
      <Tool />
    {/each}
  </NavigationStack>
</nc-window>
