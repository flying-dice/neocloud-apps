<script>
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import SkillTile from '../atoms/SkillTile.svelte';
  import { rowLink } from '../../elements.js';
  import { count } from '../../skill.js';

  let { skill, current, compact, onopen } = $props();
</script>

<ListItem link noChevron={!compact} title={skill.name} after={skill.version ? 'v' + skill.version : undefined}
  subtitle={[...skill.tags, skill.count ? count(skill.count, 'file') : 'No files'].join(' · ')}
  text={skill.description || undefined}
  class={current ? 'skills-row-current' : ''} onClick={() => onopen(skill.id, compact)}
  {@attach rowLink({ 'aria-current': current ? 'true' : 'false', 'data-testid': 'skills-row-' + skill.id })}>
  {#snippet media()}<SkillTile {skill} file />{/snippet}
</ListItem>
