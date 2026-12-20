import { mount } from 'svelte';
import '@neocloud/shell';
import { registerSymbols } from '@neocloud/kit/foundation';
import App from './App.svelte';
import './rows.css';
import './menu.css';

// The flag (Flagged, a flagged todo, its Flag row) isn't among the kit's symbols yet: drawn here until it is (README).
registerSymbols({
  'flag.fill': {
    viewBox: '0 0 56 56',
    svg: '<path fill="currentColor" d="M12 6.5a2.5 2.5 0 0 1 2.5 2.5v1.2c2.9-1.6 6.1-2.2 9.6-1.1 4.4 1.3 7.7 3.4 12.8 2.4 2.4-.5 4.7-1.4 6.6-2.5 1.6-.9 3.5.2 3.5 2.1v22.4c0 1-.5 1.9-1.4 2.4-2.6 1.5-5.3 2.5-8.5 2.9-5.6.7-9.2-1.6-13.6-2.9-3.3-1-6.4-.5-9 .9V49a2.5 2.5 0 0 1-5 0V9A2.5 2.5 0 0 1 12 6.5Z"/>',
  },
});

mount(App, { target: document.body });
