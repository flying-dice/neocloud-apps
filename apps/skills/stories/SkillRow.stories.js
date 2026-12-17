import SkillRowPreview from './SkillRowPreview.svelte';

export default { title: 'Molecules/SkillRow', component: SkillRowPreview };
const skill = { id: 16, name: 'release-notes', description: 'Draft notes for the next release.',
  tags: ['writing', 'release'], version: '1.2.0', count: 1 };
export const Phone = { args: { skill, compact: true } };
export const Wide = { args: { skill: { id: 17, name: 'notes', description: '', tags: [], count: 0 }, compact: false } };
