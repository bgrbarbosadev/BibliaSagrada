import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { installSpeechShim } from './native/speechShim'

installSpeechShim()

createRoot(document.getElementById('root')!).render(<App />)
