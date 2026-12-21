// An app's features: what a person can do with it, as Gherkin scenarios in tests/features/*.feature, one file per
// story. Each scenario runs on the SwiftUI prototype first (run.mjs, through FeatureRunner.swift), which proves the
// design does what the story asks, and then on the web app (featureStep, in Playwright), which proves the build does the
// same. The web refuses a scenario the prototype hasn't passed as written.
//
// Scenarios use one small set of steps, written as a person would say them and run the same way on both:
//
//   Given the "<screen>" screen          opens a screen of requirements/prototype/spec/screens.json, as the UI spec does
//   When I tap "<name>"                  a control or text with that name, front-most
//   When I touch and hold "<name>"
//   When I swipe left on "<name>"
//   When I type "<text>"                 into what has the keyboard; "… and press Return" ends with Return
//   Then I see "<name>"                  something with that name is on screen
//   Then I don't see "<name>"
//   Then "<name>" shows "<text>"         the element with that name holds the text (its value, or its text on the web)
//   Then "<name>" doesn't show "<text>"
//
// Names are what a person reads: a control's label, or a text on screen. A step outside this list is an error: grow
// the list here, for every app, rather than in one app's tests.
import { AstBuilder, GherkinClassicTokenMatcher, Parser, compile } from '@cucumber/gherkin';
import { IdGenerator } from '@cucumber/messages';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageNodes, prototypeScreens } from '../prototype-spec/check.js';

const STEPS = [
  [/^the "(.+)" screen$/, ([screen]) => ({ open: screen })],
  [/^I tap "(.+)"$/, ([name]) => ({ tap: name })],
  [/^I touch and hold "(.+)"$/, ([name]) => ({ hold: name })],
  [/^I swipe left on "(.+)"$/, ([name]) => ({ swipeLeft: name })],
  [/^I type "(.+)" and press Return$/, ([text]) => ({ type: text + '\n' })],
  [/^I type "(.+)"$/, ([text]) => ({ type: text })],
  [/^I see "(.+)"$/, ([name]) => ({ see: name })],
  [/^I don't see "(.+)"$/, ([name]) => ({ notSee: name })],
  [/^"(.+)" shows "(.+)"$/, ([name, text]) => ({ shows: name, text })],
  [/^"(.+)" doesn't show "(.+)"$/, ([name, text]) => ({ notShows: name, text })],
];

/** A step's action, or an error naming the step. */
function action(text, where) {
  for (const [pattern, make] of STEPS) {
    const found = text.match(pattern);
    if (found) return make(found.slice(1));
  }
  throw new Error(`${where}: no such step, "${text}". The steps are listed in packages/tooling/prototype-features/features.js.`);
}

const root = appDir => (typeof appDir === 'string' ? appDir : fileURLToPath(appDir));
/** Where the prototype's results are kept, beside the features. */
export const resultsFile = appDir => join(root(appDir), 'tests/features/prototype-results.json');

/**
 * The app's scenarios, each with its key (it changes whenever the scenario's words do), the screen it starts on, its
 * steps and what the prototype made of it: 'passed', 'failed' or null when it hasn't run that version.
 */
export function featureScenarios(appDir) {
  const dir = join(root(appDir), 'tests/features');
  const screens = Object.fromEntries(prototypeScreens(root(appDir)).map(screen => [screen.id, screen]));
  const results = existsSync(resultsFile(appDir)) ? JSON.parse(readFileSync(resultsFile(appDir), 'utf8')).scenarios ?? {} : {};
  const parser = new Parser(new AstBuilder(IdGenerator.uuid()), new GherkinClassicTokenMatcher());
  return readdirSync(dir).filter(name => name.endsWith('.feature')).sort().flatMap(file => {
    const document = parser.parse(readFileSync(join(dir, file), 'utf8'));
    return compile(document, file, IdGenerator.uuid()).map(pickle => {
      const where = `${file}, "${pickle.name}"`;
      const steps = pickle.steps.map(step => ({ text: step.text, action: action(step.text, where) }));
      const screen = screens[steps[0]?.action.open];
      if (!screen) throw new Error(`${where}: start with Given the "<screen>" screen, a screen of screens.json.`);
      const key = createHash('sha1').update([file, pickle.name, ...steps.map(step => step.text)].join('\n')).digest('hex').slice(0, 12);
      const result = results[key];
      return { key, file, feature: document.feature.name, name: pickle.name, screen, steps: steps.slice(1),
        prototype: result ? (result.passed ? 'passed' : 'failed') : null, failure: result?.failure ?? null };
    });
  });
}

const normalise = text => String(text ?? '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/\s+/g, ' ').trim().toLowerCase();

/** The front-most thing on the page with that name (its label or its text), as the UI spec sees the page. */
async function find(page, name) {
  const want = normalise(name);
  const nodes = (await pageNodes(page)).filter(node => !node.hidden && [node.name, node.text, node.full].some(text => normalise(text) === want));
  // The last is the front-most: an alert, a menu or a sheet comes after the screen it covers.
  const node = nodes.at(-1);
  if (!node) return null;
  const [x, y, width, height] = node.tbox ?? node.cbox ?? node.frame;
  return { x: x + width / 2, y: y + height / 2 };
}

/** The text of what is named, through shadow roots: the elements whose label is the name; null when none is. */
const textOf = (page, name) => page.evaluate(name => {
  const texts = [];
  const visit = root => {
    for (const element of root.querySelectorAll('*')) {
      if (element.getAttribute('aria-label') === name) texts.push(element.innerText ?? element.textContent ?? '');
      if (element.shadowRoot) visit(element.shadowRoot);
    }
  };
  visit(document);
  return texts.length ? texts.join('\n') : null;
}, name);

const WAIT = 5000;
async function until(check, timeout = WAIT) {
  const end = Date.now() + timeout;
  for (;;) {
    if (await check()) return true;
    if (Date.now() > end) return false;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
}

/** Runs one step on the web page, as a person would; throws when what it expects isn't so. */
export async function featureStep(page, { action: step, text }) {
  const target = async name => {
    let point = null;
    await until(async () => (point = await find(page, name)));
    if (!point) throw new Error(`${text}: nothing named "${name}" on screen.`);
    return point;
  };
  if (step.tap) { const { x, y } = await target(step.tap); await page.mouse.click(x, y); }
  else if (step.hold) {
    const { x, y } = await target(step.hold);
    await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up();
  } else if (step.swipeLeft) {
    const { x, y } = await target(step.swipeLeft);
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 100, y, { steps: 10 }); await page.mouse.up();
  } else if (step.type) {
    const [line, ...rest] = step.type.split('\n');
    await page.keyboard.type(line);
    if (rest.length) await page.keyboard.press('Enter');
  } else if (step.see) {
    if (!(await until(() => find(page, step.see)))) throw new Error(`${text}: "${step.see}" is not on screen.`);
  } else if (step.notSee) {
    if (!(await until(async () => !(await find(page, step.notSee))))) throw new Error(`${text}: "${step.notSee}" is still on screen.`);
  } else if (step.shows) {
    if (!(await until(async () => normalise(await textOf(page, step.shows)).includes(normalise(step.text))))) {
      const held = await textOf(page, step.shows);
      throw new Error(held === null ? `${text}: nothing named "${step.shows}" on screen.` : `${text}: "${step.shows}" holds "${held.slice(-300)}".`);
    }
  } else if (step.notShows) {
    // Given a moment to arrive, as it would be.
    await page.waitForTimeout(1000);
    const held = await textOf(page, step.notShows);
    // Only something on screen can be said not to show the text.
    if (held === null) throw new Error(`${text}: nothing named "${step.notShows}" on screen.`);
    if (normalise(held).includes(normalise(step.text))) throw new Error(`${text}: "${step.notShows}" shows "${step.text}".`);
  }
  // Let what the step started settle, as the prototype's runner does.
  await page.waitForTimeout(500);
}
