// ENTRY POINT: this is the first JavaScript file that runs (index.html loads it).
// Its only job is to start React and draw the <App /> component on the page.

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css' // Global styles (colors, fonts). Importing a CSS file applies it to the whole site.
import App from './App.jsx'

// index.html contains <div id="root"></div>. We tell React to draw our app inside that div.
createRoot(document.getElementById('root')).render(
  // StrictMode is a development helper that runs some code twice to help catch bugs.
  // It does nothing in the final built website.
  <StrictMode>
    <App />
  </StrictMode>,
)