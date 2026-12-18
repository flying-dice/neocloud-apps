import FullApp from './FullApp.svelte';

// The whole Agents window, src/App.svelte, on fixture data (fixtures.js). It is the frame the Screens stories embed beside
// the SwiftUI prototype, one per device and scenario (`args=scenario:<name>`), so it is hidden from the sidebar.
export default { title: 'Full app', component: FullApp, parameters: { fullApp: true, prototype: { disable: true } }, tags: ['!dev'] };

export const App = { args: { scenario: 'chat' } };
export const AddAgent = { args: { scenario: 'add' } };
export const ContainerForm = { args: { scenario: 'container' } };
export const ContainerChat = { args: { scenario: 'containerchat' } };
