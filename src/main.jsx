import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// React.StrictMode is intentionally removed — it fires useEffect twice in dev
// mode which breaks Leaflet's single-initialization contract.
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
