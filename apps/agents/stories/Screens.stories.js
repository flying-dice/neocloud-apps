import ScreenPair from './ScreenPair.svelte';

// The whole Framework7 app beside the whole SwiftUI prototype, at iPad and iPhone size, in the same state. The prototype
// screens are rendered from requirements/prototype (iOS 27 simulator) into .storybook/prototype/.
export default { title: 'Screens', component: ScreenPair, parameters: { layout: 'fullscreen', prototype: { disable: true } } };

export const ChatWaitingForPermission = { args: { scenario: 'chat', ipad: 'ipad-chat-11.png', iphone: 'phone-chat-11.png' } };
export const AgentsAndChats = { args: { scenario: 'list', ipad: 'ipad-sidebar.png', iphone: 'phone-sidebar.png' } };
export const NoAgents = { args: { scenario: 'empty', ipad: 'ipad-empty.png', iphone: 'phone-empty.png' } };
export const RemovedAgent = { args: { scenario: 'removed', ipad: 'ipad-orphan.png', iphone: 'phone-orphan.png' } };
