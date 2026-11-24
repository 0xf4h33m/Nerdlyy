import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './app/App';
import { brandAssets } from './assets/assetRegistry';
import './styles/globals.css';

const iconSelector = 'link[rel="icon"]';
let favicon = document.querySelector<HTMLLinkElement>(iconSelector);
if (!favicon) {
  favicon = document.createElement('link');
  favicon.rel = 'icon';
  document.head.append(favicon);
}
favicon.type = 'image/png';
favicon.href = brandAssets.favicon.src;

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
