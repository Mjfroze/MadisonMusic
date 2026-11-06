// ENTRY POINT: the first JavaScript file that runs (index.html loads it).
// It starts React and draws <App /> inside <div id="root">.

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// HashRouter keeps the page path after the # in the URL (/#/shows), which works on
// GitLab Pages without any server setup (Lecture 10).
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
