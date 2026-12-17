import { expect, fn } from 'storybook/test';
import SkillProperties from './PropertiesPreview.svelte';

const info = {
  is_front_matter: true, description: 'Prepare release notes.', version: '1.2.0',
  tags: ['writing', 'release'], fields: { audience: 'Editors' },
};
export default {
  title: 'Organisms/SkillProperties', component: SkillProperties,
  args: {
    name: 'release-notes', info, onTag: fn(), onFile: fn(),
    files: [{ id: 7, path: 'examples/intro.md' }, { id: 8, path: 'templates/intro.md' }],
  },
};
// The keyboard check owns focus on this canvas. The interactive example below moves focus between controls.
export const Keyboard = {};
export const Bundle = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show writing' }));
    await expect(args.onTag).toHaveBeenCalledWith('writing');
    await userEvent.click(canvas.getByTestId('skill-file-8'));
    await expect(args.onFile).toHaveBeenCalledWith(8);
  },
};
export const NoMetadata = { args: { info: { is_front_matter: false }, files: [] } };
export const LongPath = {
  args: { name: 'prepare-and-check-the-final-release-notes', files: [
    { id: 14, path: 'templates/customer-notifications/translations/summer-release/introduction.md' },
  ] },
};
