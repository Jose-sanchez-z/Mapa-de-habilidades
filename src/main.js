import { createApp } from 'vue'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-600.css'
import '@fontsource/dm-sans/latin-700.css'
import '@fontsource/space-mono/latin-400.css'
import './style.css'
import App from './App.vue'
createApp(App).mount('#app')
if (
  import.meta.env.PROD &&
  'serviceWorker' in navigator &&
  !window.Capacitor?.isNativePlatform?.()
) {
  window.addEventListener('load', () =>
    navigator.serviceWorker.register('./sw.js').catch(console.warn),
  )
}
