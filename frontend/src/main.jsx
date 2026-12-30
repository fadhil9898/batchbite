import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import App from './App.jsx'
import { loadTheme } from './lib/theme.js'
import { keepLayoutWhileTyping } from "./lib/keyboard";
import { startLenses } from "./lib/lens";

loadTheme()

keepLayoutWhileTyping();
startLenses();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
