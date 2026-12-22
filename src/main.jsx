import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';
import './styles/gym-theme.css';
import { registerServiceWorker } from './lib/pwa';
import { preloadDemoSeed } from './lib/demoSeed';
import { installErrorReporting } from './lib/errorReport';
import AppErrorBoundary from './components/AppErrorBoundary';
import AnalyticsTracker from './components/AnalyticsTracker';

installErrorReporting();
registerServiceWorker();

const render = () =>
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <BrowserRouter>
          <AnalyticsTracker />
          <App />
        </BrowserRouter>
      </AppErrorBoundary>
    </React.StrictMode>
  );

// modo demo: baixa os dados de exemplo antes da primeira tela
preloadDemoSeed().then(render, (err) => {
  console.error('Falha ao carregar os dados de demonstração:', err);
  render();
});
