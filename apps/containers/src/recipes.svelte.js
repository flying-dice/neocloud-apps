import { request } from './containers.svelte.js';
import { ask, closeSheet, openSheet, sheetOpen, transients } from './transients.svelte.js';

/** Image recipes, kept in the app's own schema: the list and the editor's draft. */
export const recipes = $state({
  list: null, status: 'Loading recipes…', failed: false,
  editing: null, name: '', dockerfile: '', busy: false, errors: {},
});

let load = 0;

export async function reloadRecipes() {
  const ticket = ++load;
  recipes.failed = false;
  if (!recipes.list) recipes.status = 'Loading recipes…';
  try {
    const { recipes: list } = await request('api/recipes');
    if (ticket !== load) return;
    recipes.list = list;
    recipes.status = list.length ? list.length + (list.length === 1 ? ' image recipe' : ' image recipes') : 'No image recipes yet.';
  } catch (error) {
    if (ticket !== load) return;
    recipes.status = error.message;
    recipes.failed = true;
  }
}

const byTest = id => document.querySelector(`[data-testid="${id}"]`);

export const canSave = () => !recipes.busy && !!recipes.name.trim() && !!recipes.dockerfile.trim();
const dirty = () => recipes.name !== (recipes.editing?.name ?? '') || recipes.dockerfile !== (recipes.editing?.dockerfile ?? '');

export function openRecipe(recipe, opener) {
  if (recipes.busy || !openSheet('recipe', opener, dismiss)) return;
  recipes.editing = recipe;
  recipes.name = recipe?.name ?? '';
  recipes.dockerfile = recipe?.dockerfile ?? '';
  recipes.errors = {};
}

/** Fetch a recipe's Dockerfile, then edit it, if the person is still where they asked. */
export async function editRecipe(summary, opener) {
  if (opener.getAttribute('aria-disabled') === 'true') return;
  opener.setAttribute('aria-disabled', 'true');
  try {
    const recipe = await request('api/recipes/' + summary.id);
    if (opener.isConnected && !transients.sheet) openRecipe(recipe, opener);
  } catch (error) {
    recipes.status = error.message;
  } finally {
    opener.removeAttribute('aria-disabled');
  }
}

export function edited() {
  recipes.errors = {};
}

/** Close the editor, asking first when the draft changed. */
export function dismiss() {
  if (recipes.busy) return;
  if (dirty()) {
    ask(byTest('cancel-editor'), 'Discard draft?', 'Your changes to this recipe will be lost.', 'Keep editing', 'Discard draft',
      () => closeSheet('recipe'));
  } else {
    closeSheet('recipe');
  }
}

async function change(method) {
  if (recipes.busy || !sheetOpen('recipe')) return;
  recipes.busy = true;
  recipes.errors = {};
  const id = recipes.editing?.id;
  try {
    await request(id ? 'api/recipes/' + id : 'api/recipes', {
      method,
      ...(method === 'DELETE' ? {} : {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: recipes.name, dockerfile: recipes.dockerfile }),
      }),
    });
    // New recipe takes focus once the editor has gone, as before: the recipe's row may have changed or gone.
    closeSheet('recipe', 'new-recipe');
    await reloadRecipes();
  } catch (error) {
    const field = error.field === 'name' || error.field === 'dockerfile' ? error.field : 'form';
    recipes.errors = { [field]: error.message };
  } finally {
    recipes.busy = false;
  }
}

export function save() {
  if (canSave()) void change(recipes.editing ? 'PUT' : 'POST');
}

export function remove() {
  if (recipes.busy || !recipes.editing) return;
  ask(byTest('remove-recipe'), 'Remove recipe?', 'Removing ' + recipes.editing.name + ' keeps any images built from it.', 'Cancel',
    'Remove recipe', () => change('DELETE'));
}
