import ServiceState from '../src/components/atoms/ServiceState.svelte';

export default { title: 'Atoms/ServiceState', component: ServiceState };

export const Starting = { args: { record: { ok: true, active: 'activating' } } };
export const Failed = { args: { record: { ok: true, active: 'failed' } } };
export const Unreadable = { args: { record: { ok: false } } };
