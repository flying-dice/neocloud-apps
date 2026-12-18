import { test, expect } from '@playwright/test';
import { openStory } from './story.js';

const requests = page => page.evaluate(() => globalThis.__requests);

test('a container agent is registered from the type picker with an image, command, secret and skills', async ({ page }) => {
  await openStory(page, 'full-app--add-agent');
  await expect(page.getByTestId('agents-kind-container')).not.toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByTestId('agents-kind-program')).toHaveAttribute('aria-disabled', 'true');
  await page.getByTestId('agents-kind-container').click();
  await expect(page.getByRole('heading', { name: 'New Container Agent' })).toBeVisible();
  await expect(page.getByTestId('agents-field-folder')).toHaveValue('/workspace');
  await expect(page.getByTestId('agents-field-skillsDir')).toHaveValue('/root/.claude/skills');
  await expect(page.getByTestId('agents-save')).toHaveClass(/disabled/);

  await page.getByTestId('agents-field-name').fill('Sysadmin');
  await page.getByTestId('agents-field-image').selectOption('sysadmin:latest');
  await page.getByTestId('agents-field-command').fill('sysadmin-agent');
  await page.getByTestId('agents-env-add').click();
  await page.getByTestId('agents-env-name-0').fill('GITHUB_TOKEN');
  await page.getByTestId('agents-env-mode-0').selectOption('secret');
  await expect(page.getByTestId('agents-save')).toHaveClass(/disabled/);
  await page.getByTestId('agents-env-secret-0').selectOption({ label: 'github · deploy-token' });
  await page.getByTestId('agents-env-add').click();
  await page.getByTestId('agents-env-name-1').fill('REGION');
  await page.getByTestId('agents-env-value-1').fill('eu-west');
  await page.getByRole('checkbox', { name: 'flying-dice-infra' }).check();
  await page.getByTestId('agents-save').click();

  await expect(page.getByTestId('agents-registration')).toHaveCount(0);
  const post = (await requests(page)).find(request => request.method === 'POST' && request.path === 'agents');
  expect(post.write).toBe('registry');
  expect(post.body).toEqual({
    kind: 'container', name: 'Sysadmin', folder: '/workspace', image: 'sysadmin:latest', command: 'sysadmin-agent',
    skills_dir: '/root/.claude/skills', picture: '',
    env: [{ name: 'GITHUB_TOKEN', secret: { service: 'github', account: 'deploy-token' } }, { name: 'REGION', value: 'eu-west' }],
    skills: ['flying-dice-infra'],
  });
});

test('the container form refuses a bad or repeated variable name and says when a list is empty', async ({ page }) => {
  await openStory(page, 'full-app--container-form');
  await page.getByTestId('agents-env-add').click();
  await page.getByTestId('agents-env-name-0').fill('1BAD');
  await expect(page.getByRole('alert').filter({ hasText: 'not starting with a digit' })).toBeVisible();
  await page.getByTestId('agents-env-name-0').fill('A');
  await page.getByTestId('agents-env-add').click();
  await page.getByTestId('agents-env-name-1').fill('A');
  await expect(page.getByRole('alert').filter({ hasText: 'already used' })).toBeVisible();
  await expect(page.getByTestId('agents-no-images')).toHaveCount(0);
});

test('a message in a container chat is stored, then run, and the reply and permission request arrive by polling', async ({ page }) => {
  await openStory(page, 'full-app--container-chat');
  await page.getByTestId('agents-message').fill('Check the cluster');
  await page.getByTestId('agents-send').click();
  await expect(page.getByTestId('agents-reply')).toHaveText('Looking at the pods…');
  await expect(page.getByTestId('agents-permission')).toBeVisible();
  const sent = (await requests(page)).filter(request => request.method === 'POST');
  expect(sent.map(request => request.path)).toEqual(['chats', 'chats/21/run']);
  expect(sent[0].body).toEqual({ agent: 1, text: 'Check the cluster', effort: 'Medium' });
  expect(sent[0].write).toBe('chat');
  expect(sent[1].body).toBeUndefined();
  await expect(page.getByTestId('agents-working')).toBeVisible();
});

test('answering the permission request posts the option while the run is still waiting', async ({ page }) => {
  await openStory(page, 'full-app--container-chat');
  await page.getByTestId('agents-message').fill('Check the cluster');
  await page.getByTestId('agents-send').click();
  await page.getByTestId('agents-option-allow').click();
  await expect(page.getByTestId('agents-permission-answer')).toHaveText('You chose Allow.');
  await expect(page.getByTestId('agents-reply')).toHaveText('All pods are running.');
  await expect(page.getByTestId('agents-working')).toHaveCount(0);
  const answer = (await requests(page)).find(request => request.path === 'chats/21/permissions/3');
  expect(answer.body).toEqual({ option: 'allow' });
  expect(answer.write).toBe('chat');
});
