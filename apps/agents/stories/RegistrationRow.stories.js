import RegistrationPreview from './RegistrationPreview.svelte';

export default { title: 'Molecules/RegistrationRow', parameters: { prototype: { ipad: { image: 'ipad-chat-11.jpg', state: 'chat:11' }, iphone: { image: 'phone-sidebar.jpg', state: 'col:sidebar' } } }, component: RegistrationPreview };
const agent = { id: 11, name: 'Build Bot', kind: 'remote', folder: '/workspace', endpoint: 'wss://build.example.test/acp' };
export const Remote = { args: { agent } };
export const LongAddress = { args: { agent: { ...agent,
  endpoint: 'wss://build.example.test/registrations/release-automation/integration/development/worker/acp' } } };
