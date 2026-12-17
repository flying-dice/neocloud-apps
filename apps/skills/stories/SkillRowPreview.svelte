<script>
  import List from 'framework7-svelte/components/list.svelte';
  import SkillRow from '../src/components/molecules/SkillRow.svelte';

  let { skill, compact } = $props();
  let selected = $state(null);
  let destination = $state('');
  function open(id, push) {
    selected = id;
    destination = push ? 'Open reader' : 'Update pane';
  }
</script>

<List mediaList inset class="skills-rows" aria-label="All Skills">
  <SkillRow {skill} {compact} current={selected === skill.id} onopen={open} />
</List>
<output data-testid="skill-destination">{destination}</output>
