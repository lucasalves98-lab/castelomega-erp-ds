import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@ds/styles/index.css';
import './kitchen-sink.css';
import { App } from './App';
import { applyPrefs, loadPrefs } from './lib/prefs';

const prefs = loadPrefs();
applyPrefs(prefs);

const container = document.getElementById('root');
if (!container) throw new Error('Falta #root en index.html');

createRoot(container).render(
  <StrictMode>
    <App initial={prefs} />
  </StrictMode>,
);
