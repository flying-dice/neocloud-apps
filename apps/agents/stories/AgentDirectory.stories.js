import { expect, fn, userEvent } from 'storybook/test';
import AgentDirectory from '../src/components/organisms/AgentDirectory.svelte';

const registrations = [
  { id: 11, name: 'Build Bot', kind: 'remote', endpoint: 'wss://build.example.test/acp' },
  { id: 12, name: 'Release Assistant', kind: 'program', command: 'release' },
];
export default {
  title: 'Organisms/AgentDirectory',
  component: AgentDirectory,
  parameters: { prototype: { ipad: { image: 'ipad-chat-11.jpg', state: 'chat:11' }, iphone: { image: 'phone-sidebar.jpg', state: 'col:sidebar' } } },
  args: {
    registrations, conversations: [], compact: false, open: { agent: 11 }, infoId: null,
    agentById: id => registrations.find(agent => agent.id === id),
    chooseAgent: fn(), chooseChat: fn(), chooseType: fn(), showInfo: fn(),
  },
};

export const Registry = {
  async play({ canvas, args }) {
    await userEvent.click(canvas.getByTestId('agents-info-11'));
    await expect(args.showInfo).toHaveBeenCalledWith(11, expect.anything());
    await expect(args.chooseAgent).not.toHaveBeenCalled();
  },
};
export const Phone = { parameters: { prototype: { ipad: { image: 'ipad-chat-11.jpg', state: 'chat:11' }, iphone: { image: 'phone-sidebar.jpg', state: 'col:sidebar' } } }, args: { compact: true, conversations: [
  { id: 6, agent: 12, title: 'Release checklist', updated: '2025-03-01T12:00:00Z' },
] } };
export const RemovedAgent = { parameters: { prototype: { ipad: { image: 'ipad-orphan.jpg', state: 'orphan' }, iphone: { image: 'phone-orphan.jpg', state: 'orphan' } } }, args: {
  open: { chat: 7 }, conversations: [{ id: 7, agent: 99, title: 'Deployment', updated: '2025-02-02T12:00:00Z' }],
} };
