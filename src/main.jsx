import { createRoot, hydrateRoot } from 'react-dom/client';
import '@fontsource/krona-one/latin-400.css';
import '@fontsource-variable/hanken-grotesk/index.css';
import './styles.css';
import App from './App.jsx';

// 404.html serves this same page, so any unknown address lands here.
if (location.pathname !== '/') history.replaceState(null, '', '/' + location.hash);

const root = document.getElementById('root');
if (root.firstElementChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);
