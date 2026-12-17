import ScreenPair from './ScreenPair.svelte';

// The whole Framework7 app beside the whole SwiftUI prototype, at iPad and iPhone size, in the same state. The prototype
// screens are rendered from requirements/prototype (iOS 27 simulator) into .storybook/prototype/; each story's comment
// gives the prototype's `--keys` for it. The app side runs the scenario of the same name in fixtures.js.
export default { title: 'Screens', component: ScreenPair, parameters: { layout: 'fullscreen', prototype: { disable: true } } };

const pair = (scenario, ipad, iphone = ipad.replace('ipad-', 'phone-')) => ({ args: { scenario, ipad: ipad + '.jpg', iphone: iphone + '.jpg' } });

// The agents and their chats
export const AgentsAndChats = pair('list', 'ipad-sidebar');                       // col:sidebar
export const NoAgents = pair('empty', 'ipad-empty');                              // empty
export const RemovedAgent = pair('removed', 'ipad-orphan');                       // orphan

// A conversation, turn by turn: the same chat cut at each step of what an agent does
export const NewChat = pair('newchat', 'ipad-newchat');                           // newchat:1
export const NewChatWithMessage = pair('typed', 'ipad-typed');                    // newchat:1,typed:Check the dev branch too,effort:high
export const Conversation = pair('conversation', 'ipad-conversation');            // chat:12
export const Reasoning = pair('reasoning', 'ipad-reasoning');                     // chat:11,upto:2,thoughts
export const Plan = pair('plan', 'ipad-plan');                                    // chat:11,upto:3
export const ToolCalls = pair('tools', 'ipad-tools');                             // chat:11,upto:6
export const AgentAnswer = pair('answer', 'ipad-answer');                         // chat:11,upto:7
export const FileChange = pair('filechange', 'ipad-filechange');                  // chat:11,upto:8
export const Working = pair('working', 'ipad-working');                           // chat:11,upto:7,streaming
export const ChatWaitingForPermission = pair('chat', 'ipad-chat-11');             // chat:11

// Registering and inspecting agents
export const AgentInfo = pair('info', 'ipad-info');                               // info:1
export const AddAgent = pair('add', 'ipad-add');                                  // add
export const RegisterRemoteAgent = pair('register', 'ipad-register');             // form:remote,fill
export const EditAgent = pair('edit', 'ipad-edit');                               // edit:2
