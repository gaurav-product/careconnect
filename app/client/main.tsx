import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './lib/auth';
import { ToastProvider } from './components/ui';
import { IS_DEMO } from './lib/demo';
import { DemoBanner } from './components/DemoBanner';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {IS_DEMO && <DemoBanner />}
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
