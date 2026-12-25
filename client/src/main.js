import { createPinia } from 'pinia'
import { createApp } from 'vue'
import '@fontsource-variable/readex-pro'
import './style.css'
import App from './App.vue'
import { router } from './router.js'
import { useSession } from './stores/session.js'

const app = createApp(App).use(createPinia())
await useSession().load()
app.use(router).mount('#app')
