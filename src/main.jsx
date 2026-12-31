// First, before any code makes a form rule (ADR 0057). On its own, so an editor sorting the imports leaves it here.
import './lib/forms/zodConfig';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './styles/theme.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
