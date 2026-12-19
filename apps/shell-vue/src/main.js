import { createApp } from 'vue';
import '@neocloud/shell';
import App from './App.vue';

// The window (<nc-app>) fills the page from wherever it is mounted.
createApp(App).mount(document.body.appendChild(document.createElement('div')));
