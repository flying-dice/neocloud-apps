// The shipping registry from the prototype's Model.swift.
export function registry() {
  return [
    ['Agents', 'Register remote agents. Chat requires an approved ACP provider.'],
    ['Containers', 'Docker containers and image recipes.'],
    ['DNS', 'Manage names and settings. DNS service requires a host adapter.'],
    ['Keychain', 'Host credentials require an operator-installed adapter and owner authorization.'],
    ['Notebooks', 'Markdown notebooks with tags and backlinks.'],
    ['Notes', 'Notes in folders, pinned and searchable.'],
    ['Pages', 'Publish operator-approved folders of static files.'],
    ['Processes', 'Processes and resource use of this machine.'],
    ['Projects', 'Boards, issues and pages for your projects.'],
    ['Services', "Status of this machine's approved background services."],
    ['Skills', 'Review and maintain the skills agents receive.'],
    ['Terminal', 'A terminal session on this machine.'],
    ['Todos', 'Keep track of tasks with smart lists and lists of your own.'],
  ].map(([title, description]) => {
    const key = title.toLowerCase();
    return { key, value: { title, description, url: '/frames/' + key } };
  });
}

// Keep embedded apps inside the preview with a local draft field.
export async function stubFrames(page) {
  await page.route('**/frames/*', route => route.fulfill({
    contentType: 'text/html',
    body: '<input aria-label="Draft">',
  }));
}
