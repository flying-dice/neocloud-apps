import ContainerState from '../src/components/atoms/ContainerState.svelte';

export default { title: 'Atoms/ContainerState', component: ContainerState };

export const Running = { args: { record: { state: 'running' } } };
export const Restarting = { args: { record: { state: 'restarting' }, busy: true } };
export const Unknown = { args: { record: { state: 'unreported' } } };
