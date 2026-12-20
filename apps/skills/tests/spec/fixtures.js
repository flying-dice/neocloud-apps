// The prototype's sample data (requirements/prototype/Sources/Model.swift, Fixtures) in the API's shapes
// (app/main.luau), so the web UI shows what the prototype shows while it is checked against its spec. Writes succeed and
// change nothing, except where a screen's `web.fixture` asks otherwise: `empty` (no skills) or `save-error` (the node
// refuses a save).
const longLine = 'Record https://releases.example.invalid/very/long/verification/path/that/never/breaks/naturally/and/must/wrap/inside/its/box/v1.2.0/evidence.json in the handover.';

const releaseCheck = `---
name: release-check
description: Verify the evidence for a release before it is published, so nothing ships on a broken link.
version: 1.2.0
tags: [release, quality]
author: Platform team
---

# Release check

Confirm the version, the evidence and the published link before a release goes out.

## Before publishing

1. Confirm the tag matches the release.
2. Open each verification link.
3. Read \`checks.md\` and tick every check.

\`\`\`
git tag --list 'v1.2.*'
\`\`\`

If any check fails, **stop** and say which one.`;

const skills = [
  { id: 1, name: 'release-check', files: [
    [101, 'SKILL.md', releaseCheck],
    [102, 'checks.md', `# Checks\n\n- The archive is signed.\n- ${longLine}\n- The changelog names every change.\n`],
    [103, 'rollout.md', '# Rollout\n\nStage the release, then widen it.\n'],
    [104, 'scripts/verify-links.sh', '#!/bin/sh\n# Checks every link in the release notes answers.\nfor url in $(grep -o \'https://[^ )]*\' notes.md); do\n  curl -fsI "$url" > /dev/null || echo "broken: $url"\ndone\n'],
  ] },
  { id: 2, name: 'release-notes', files: [
    [201, 'SKILL.md', '---\ndescription: Draft release notes from merged changes, grouped by who they matter to, with evidence links.\nversion: 0.4.0\ntags:\n  - release\n  - writing\n---\n\n# Release notes\n\nGroup changes by audience.\n'],
  ] },
  { id: 3, name: 'review-changes', files: [
    [301, 'SKILL.md', '---\ndescription: Review a change against its story\'s acceptance criteria and say what is missing.\nversion: 1.0.0\ntags: quality\n---\n\n# Review\n\nRead the story first.\n'],
    [302, 'rubric.txt', 'correctness\nclarity\ntests\n'],
  ] },
  { id: 4, name: 'summarise-incident-for-the-weekly-operations-review-and-handover', files: [
    [401, 'SKILL.md', '---\ndescription: Summarise an incident for the weekly review.\ntags: [operations, writing]\n---\n\n# Incident summary\n'],
  ] },
  { id: 5, name: 'write-handover', files: [
    [501, 'SKILL.md', '---\ndescription: Summarise work so another person can pick it up tomorrow.\ntags: [writing]\n---\n\n# Handover\n\nSay what is done, what is next, and what is blocked.\n'],
  ] },
  { id: 6, name: 'scratch', files: [[601, 'SKILL.md', '# Scratch\n\nNo front matter yet.\n']] },
].map(skill => ({ ...skill, files: skill.files.map(([id, path, text]) => ({ id, skill_id: skill.id, path, text, revision: 1 })) }));

/** SKILL.md's front matter as the backend reads it (a flow list, a block list or a comma-separated line of tags). */
function metadata(text) {
  const match = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  const fields = {};
  const tags = [];
  let key = null;
  for (const line of match ? match[1].split('\n') : []) {
    const item = line.match(/^\s*-\s+(.*)$/);
    if (item && key === 'tags') { tags.push(item[1].trim()); continue; }
    const pair = line.match(/^([\w-]+):\s*(.*)$/);
    if (!pair) continue;
    key = pair[1];
    if (key === 'tags') tags.push(...pair[2].replace(/^\[|\]$/g, '').split(',').map(tag => tag.trim()).filter(Boolean));
    else fields[key] = pair[2];
  }
  const { description = '', version = '', ...rest } = fields;
  return { tags: [...new Set(tags.map(tag => tag.toLowerCase()))], description, version, is_front_matter: !!match,
    markdown: match ? match[2] : text, fields: rest };
}

const main = skill => skill.files.find(file => file.path === 'SKILL.md');
const summary = skill => {
  const { description, version, tags } = metadata(main(skill).text);
  return { id: skill.id, name: skill.name, description, version, tags, count: skill.files.length - 1 };
};

/** Answers the app's requests (check.js openScreen's `api`). */
export function skillsApi(fixture) {
  const all = fixture === 'empty' ? [] : skills;
  return (method, path) => {
    if (method === 'GET' && path === 'skills') return { skills: all.map(summary).sort((a, b) => a.name.localeCompare(b.name)) };
    const one = path.match(/^skills\/(\d+)$/);
    if (method === 'GET' && one) {
      const skill = all.find(entry => entry.id === Number(one[1]));
      return skill ? { ...skill, metadata: metadata(main(skill).text) } : { status: 404, body: { error: 'There is no such skill.' } };
    }
    const file = path.match(/^skills\/(\d+)\/files\/(\d+)$/);
    if (method === 'PATCH' && file && fixture === 'save-error')
      return { status: 503, body: { error: 'The node is busy and didn’t save the file. Your text is still here; try again.' } };
    if (method === 'DELETE') return { status: 204, body: null };
    if (method !== 'GET') return { ok: true };
    return undefined;
  };
}
