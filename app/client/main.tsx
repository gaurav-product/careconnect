import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './lib/auth';
import { ToastProvider } from './components/ui';
import { IS_DEMO } from './lib/demo';
import { DemoBanner } from './components/DemoBanner';
import './styles.css';

// The live demo is a static site that can be hosted under any path, so it uses #/ addresses:
// a reload or a shared link never depends on the host's 404 page.
const Router = IS_DEMO ? HashRouter : BrowserRouter;

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {IS_DEMO && <DemoBanner />}
    <Router>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </Router>
  </React.StrictMode>
);
