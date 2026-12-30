import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import App from './App.jsx'
import { loadTheme } from './lib/theme.js'
import { keepLayoutWhileTyping } from "./lib/keyboard";

loadTheme()

keepLayoutWhileTyping();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
