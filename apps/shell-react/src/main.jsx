import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@neocloud/shell';
import App from './App.jsx';

// The window (<nc-app>) fills the page from wherever it is mounted.
createRoot(document.body.appendChild(document.createElement('div'))).render(<StrictMode><App /></StrictMode>);
