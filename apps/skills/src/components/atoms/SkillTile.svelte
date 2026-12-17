<script>
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { skillSymbol } from '../../skill.js';

  let { skill, hero = false, file = false } = $props();
</script>

<span class="skills-tile {hero ? 'skills-tile-hero' : 'skills-tile-row'}"
  data-testid={(hero ? 'skill-hero-' : 'skill-tile-') + skill.id}>
  <Icon aria-hidden="true" f7={file ? 'doc_text' : skillSymbol(skill)} />
</span>
