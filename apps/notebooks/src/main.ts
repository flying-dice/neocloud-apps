import { mount } from 'svelte';
import '@neocloud/shell';
import './symbols.ts';
import App from './App.svelte';

mount(App, { target: document.body });
