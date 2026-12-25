<script setup>
import { Building2, CalendarCheck, Heart, House, LayoutDashboard, LogOut, MessageSquare, Plus, Search, Settings, Sparkles, UserRound } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import logo from './assets/logo.png'
import { i18n, LOCALES, t } from './i18n.js'
import { useSession } from './stores/session.js'
import { notifyError, toast } from './stores/toast.js'

const session = useSession(), route = useRoute(), router = useRouter()
const open = ref(false), menu = ref()
const bare = computed(() => ['/login', '/signup'].includes(route.path))

const main = [['/', 'nav.home'], ['/properties', 'nav.properties'], ['/estimate', 'nav.estimate'], ['/assistant', 'nav.assistant']]
const account = computed(() => [
  ...(session.user?.role === 'admin' ? [['/admin', 'nav.admin', LayoutDashboard]] : []),
  ...(session.canPost ? [['/my-listings', 'nav.mine', Building2]] : []),
  ['/bookings', 'nav.bookings', CalendarCheck], ['/favorites', 'nav.favorites', Heart],
  ['/messages', 'nav.messages', MessageSquare], ['/settings', 'nav.settings', Settings],
])
const postLink = computed(() => (session.canPost ? '/properties/new' : '/signup?role=owner'))

watch(() => route.fullPath, () => { open.value = false; session.refreshUnread() })
watch(() => [route.path, i18n.locale], () => { document.title = `IJAR+ | ${t('brand')}` }, { immediate: true })

const outside = (e) => { if (!menu.value?.contains(e.target)) open.value = false }
let timer
onMounted(() => { document.addEventListener('click', outside); timer = setInterval(() => { if (!document.hidden) session.refreshUnread() }, 30_000) })
onUnmounted(() => { document.removeEventListener('click', outside); clearInterval(timer) })

async function logout() {
  try { await session.logout(); router.push('/') } catch (e) { notifyError(e) }
}
</script>

<template>
  <header class="bar">
    <div class="wrap in">
      <RouterLink to="/" class="logo"><img :src="logo" alt="IJAR+" width="720" height="187" /></RouterLink>
      <nav class="links" :aria-label="t('nav.main')"><RouterLink v-for="[to, key] in main" :key="to" :to="to">{{ t(key) }}</RouterLink></nav>
      <div class="end">
        <select v-model="i18n.locale" class="lang" :aria-label="t('nav.language')"><option v-for="[code, name] in LOCALES" :key="code" :value="code">{{ name }}</option></select>
        <RouterLink v-if="session.canPost || !session.user" :to="postLink" class="btn gold compact post"><Plus /> {{ t('nav.post') }}</RouterLink>
        <RouterLink v-if="!session.user" to="/login" class="btn compact">{{ t('nav.login') }}</RouterLink>
        <div v-else ref="menu" class="me" @keydown.esc="open = false">
          <button type="button" class="avatar" :aria-expanded="open" :aria-label="t('nav.account')" @click="open = !open">
            <UserRound :size="21" /><i v-if="session.unread" class="dot" />
          </button>
          <div v-if="open" class="menu">
            <p class="who"><strong class="clip">{{ session.user.name }}</strong><span class="soft small">{{ t(`role.${session.user.role}`) }}</span></p>
            <RouterLink v-for="[to, key, icon] in account" :key="to" :to="to"><component :is="icon" :size="19" /> {{ t(key) }}
              <b v-if="to === '/messages' && session.unread" class="count">{{ session.unread }}</b></RouterLink>
            <button type="button" @click="logout"><LogOut :size="19" class="flip" /> {{ t('nav.logout') }}</button>
          </div>
        </div>
      </div>
    </div>
  </header>

  <main><RouterView v-slot="{ Component }"><component :is="Component" :key="route.path.startsWith('/messages') ? 'messages' : route.path" /></RouterView></main>

  <footer v-if="!bare" class="foot">
    <div class="wrap cols3">
      <div class="stack"><span class="plate"><img :src="logo" alt="IJAR+" width="720" height="187" /></span><p>{{ t('tagline') }}</p><p class="dim">{{ t('footer.area') }}</p></div>
      <nav class="stack" :aria-label="t('footer.explore')"><h3>{{ t('footer.explore') }}</h3><RouterLink v-for="[to, key] in main" :key="to" :to="to">{{ t(key) }}</RouterLink></nav>
      <nav class="stack" :aria-label="t('footer.account')"><h3>{{ t('footer.account') }}</h3>
        <template v-if="session.user"><RouterLink v-for="[to, key] in account" :key="to" :to="to">{{ t(key) }}</RouterLink></template>
        <template v-else><RouterLink to="/login">{{ t('nav.login') }}</RouterLink><RouterLink to="/signup">{{ t('auth.signup') }}</RouterLink></template></nav>
    </div>
  </footer>

  <nav class="tabbar" :aria-label="t('nav.main')">
    <RouterLink to="/"><House />{{ t('nav.home') }}</RouterLink>
    <RouterLink to="/properties"><Search />{{ t('search.button') }}</RouterLink>
    <RouterLink to="/assistant"><Sparkles />{{ t('nav.assistant') }}</RouterLink>
    <RouterLink to="/messages"><MessageSquare />{{ t('nav.messages') }}<i v-if="session.unread" class="dot" /></RouterLink>
    <RouterLink :to="session.user ? '/settings' : '/login'"><UserRound />{{ t('nav.account') }}</RouterLink>
  </nav>

  <div class="toast" role="status"><p v-if="toast.text" :class="{ bad: toast.bad }">{{ toast.text }}</p></div>
</template>

<style scoped>
.bar { position: sticky; top: 0; z-index: 20; background: #fff; border-bottom: 1px solid var(--line); }
.in { display: flex; align-items: center; gap: 30px; min-height: 70px; }
.logo { flex: none; } .logo img { height: 42px; width: auto; }
.links { display: flex; gap: 24px; }
.links a { padding: 8px 0; font-weight: 500; border-bottom: 2px solid transparent; white-space: nowrap; }
.links a.router-link-exact-active { border-color: var(--gold); }
.end { display: flex; align-items: center; gap: 10px; margin-inline-start: auto; }
.lang { width: auto !important; min-height: 40px !important; padding: 4px 10px !important; font-size: 14px; }
.me { position: relative; }
.avatar { position: relative; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; background: var(--navy); color: #fff; }
.dot { position: absolute; top: 1px; inset-inline-end: 1px; width: 12px; height: 12px; border-radius: 50%; background: #d2452f; border: 2px solid #fff; }
.menu { position: absolute; inset-inline-end: 0; top: 54px; width: 250px; padding: 8px; background: #fff; border: 1px solid var(--line); border-radius: 14px; box-shadow: 0 12px 30px rgb(15 26 43 / .16); }
.who { display: grid; padding: 8px 12px 12px; border-bottom: 1px solid var(--line); margin-bottom: 6px; }
.menu a, .menu button { display: flex; align-items: center; gap: 11px; width: 100%; min-height: 44px; padding: 6px 12px; border-radius: 9px; text-align: start; }
.menu a:hover, .menu button:hover { background: var(--sand); }
.count { margin-inline-start: auto; background: #b5382a; color: #fff; font-size: 13px; padding: 0 9px; border-radius: 99px; }
main { min-height: calc(100dvh - 71px); }
.foot { background: var(--night); color: #dfe4ec; padding-block: 44px; }
.cols3 { display: grid; gap: 32px; grid-template-columns: 2fr 1fr 1fr; }
.foot .stack { gap: 9px; } .foot h3 { color: #fff; } .foot a:hover { color: #e5c987; }
.plate { justify-self: start; background: #fff; border-radius: 12px; padding: 10px 14px; margin-bottom: 6px; } .plate img { height: 38px; width: auto; }
.dim { color: #a7b1c0; font-size: 14px; }
.tabbar { display: none; }
.toast { position: fixed; z-index: 50; inset-inline: 16px; bottom: 28px; display: grid; justify-items: center; pointer-events: none; }
.toast p { background: var(--night); color: #fff; padding: 12px 22px; border-radius: 12px; box-shadow: 0 8px 24px rgb(15 26 43 / .3); }
.toast p.bad { background: var(--bad); }
@media (max-width: 1080px) { .in { gap: 18px; } .links { gap: 16px; } .post { display: none; } }
@media (max-width: 860px) {
  .links, .post { display: none; }
  .in { min-height: 60px; gap: 12px; } .logo img { height: 34px; }
  .tabbar { position: fixed; z-index: 20; inset-inline: 0; bottom: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); background: #fff; border-top: 1px solid var(--line); padding-bottom: env(safe-area-inset-bottom); }
  .tabbar a { position: relative; display: grid; justify-items: center; align-content: center; gap: 2px; min-height: 60px; font-size: 12px; text-align: center; line-height: 1.3; color: var(--soft); }
  .tabbar a.router-link-active { color: var(--navy); font-weight: 600; } .tabbar svg { width: 22px; height: 22px; }
  .tabbar .dot { top: 7px; inset-inline-end: calc(50% - 18px); }
  .foot { padding-bottom: 104px; } main { padding-bottom: 60px; } .foot { margin-top: -60px; }
  .toast { bottom: 80px; }
}
@media (max-width: 700px) { .cols3 { grid-template-columns: 1fr 1fr; } .cols3 > div { grid-column: 1 / -1; } }
</style>
