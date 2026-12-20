import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { WebApp } from './telegram';
import './index.css';

function applyTheme(scheme?: string) {
  const dark = scheme
    ? scheme === 'dark'
    : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
  try {
    WebApp.setHeaderColor(dark ? '#070b14' : '#f3f5fa');
    WebApp.setBackgroundColor(dark ? '#070b14' : '#f3f5fa');
  } catch (e) { /* older Telegram clients */ }
}

try {
  WebApp.ready();
  WebApp.expand();
} catch (e) { /* ignore */ }
applyTheme(WebApp.colorScheme);
try {
  WebApp.onEvent('themeChanged', () => applyTheme(WebApp.colorScheme));
} catch (e) { /* ignore */ }

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
