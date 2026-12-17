import ItemsPage from './ItemsPage.svelte';
import ItemPage from './ItemPage.svelte';

/** Framework7's routes. The list is the master page; an item opens beside it on wide windows and over it on phones. */
export const routes = [
  {
    path: '/',
    component: ItemsPage,
    master: true,
    detailRoutes: [{ path: '/items/:id/', component: ItemPage }],
  },
];
