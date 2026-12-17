<script>
  import SkillProperties from '../src/components/organisms/SkillProperties.svelte';
  let props = $props();
</script>

<div class="skills-reader"><SkillProperties {...props} /></div>
