import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/inter'
import '@fontsource/jersey-10/latin.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './styles.css'
import './sections.css'
import './responsive.css'
import './studio.css'
import './interactions.css'

const root = document.getElementById('root')!
if (root.childElementCount) hydrateRoot(root, <App initialProject={root.dataset.project}/>)
else createRoot(root).render(<App />)
