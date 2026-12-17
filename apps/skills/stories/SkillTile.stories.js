import SkillTile from '../src/components/atoms/SkillTile.svelte';

export default { title: 'Atoms/SkillTile', component: SkillTile };
const skill = { id: 31, metadata: { tags: ['quality'] } };
export const Quality = { args: { skill, hero: true } };
export const SupportingFile = { args: { skill, hero: true, file: true } };
export const Release = { args: { skill: { id: 16, tags: ['release'] } } };
