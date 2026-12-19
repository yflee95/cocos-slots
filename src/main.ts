import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@fontsource/fredoka/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/nunito/latin-900.css'
import './style.css'
import App from './App.vue'

createApp(App).use(createPinia()).mount('#app')
