import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { isModelHash } from './share';
import './styles.css';
import './components/LandingHero.css';

const app = <React.StrictMode><App /></React.StrictMode>;
const cover = document.getElementById('__next');
// A static server can also return the root HTML for a direct visit to /lab.
const base = import.meta.env.BASE_URL;
const home = location.pathname === base || location.pathname === base + 'index.html';
if (cover && home && location.hash !== '#lab' && !isModelHash(location.hash)) {
  ReactDOM.hydrateRoot(cover, app);
} else {
  // Direct links and shared models start inside the lab, without the cover.
  ReactDOM.createRoot(cover ?? document.getElementById('root')!).render(app);
}
