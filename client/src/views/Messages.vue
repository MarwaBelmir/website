<script setup>
import { ArrowRight, BadgeCheck, Send } from 'lucide-vue-next'
import { nextTick, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '../api.js'
import Empty from '../components/Empty.vue'
import { date, i18n, t } from '../i18n.js'
import { useSession } from '../stores/session.js'
import { notifyError } from '../stores/toast.js'

const route = useRoute(), session = useSession()
const list = ref(null), thread = ref(null), about = ref(null), draft = ref(''), sending = ref(false), scroller = ref()
let alive = true

async function loadList() { list.value = (await api('/messages')).items }
async function loadThread(jump) {
  const id = route.params.id
  if (!id) { thread.value = null; return }
  const r = await api(`/messages/with/${id}`)
  if (id !== route.params.id || !alive) return
  const grew = r.items.at(-1)?.id !== thread.value?.items.at(-1)?.id
  thread.value = r
  if (jump || grew) { await nextTick(); if (scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight }
}
watch(() => route.params.id, async () => {
  thread.value = null
  draft.value = ''
  about.value = null
  try {
    if (route.query.property) about.value = (await api(`/properties/${encodeURIComponent(route.query.property)}`)).property
    await loadThread(true)
    await loadList()
    session.refreshUnread()
  } catch (e) { notifyError(e); list.value ??= [] }
}, { immediate: true })

const timer = setInterval(async () => {
  if (document.hidden) return
  try { await loadThread(); await loadList() } catch { /* the next round tries again */ }
}, 5000)
onUnmounted(() => { alive = false; clearInterval(timer) })

async function send() {
  const content = draft.value.trim()
  if (!content || sending.value) return
  sending.value = true
  try {
    await api('/messages', { method: 'POST', body: { receiverId: Number(route.params.id), content, propertyId: about.value?.id } })
    draft.value = ''
    await loadThread(true)
    await loadList()
  } catch (e) { notifyError(e) } finally { sending.value = false }
}
const enter = (e) => { if (!e.shiftKey && !e.isComposing) { e.preventDefault(); send() } }
const when = (d) => date(d, { dateStyle: 'short', timeStyle: 'short' })
</script>

<template>
  <div class="wrap page"><div class="head"><h1>{{ t('nav.messages') }}</h1></div>
    <p v-if="!list" class="soft">{{ t('loading') }}</p>
    <Empty v-else-if="!list.length && !route.params.id" :title="t('messages.none')" :text="t('messages.noneHint')"><RouterLink to="/properties" class="btn">{{ t('home.all') }}</RouterLink></Empty>
    <div v-else class="box" :class="{ open: route.params.id }">
      <ul class="people"><li v-for="c in list" :key="c.user.id"><RouterLink :to="`/messages/${c.user.id}`" :class="{ on: String(c.user.id) === route.params.id }">
        <span class="top"><strong class="clip">{{ c.user.name }}</strong><b v-if="c.unread" class="count">{{ c.unread }}</b></span><span class="clip soft small" dir="auto">{{ c.last.content }}</span></RouterLink></li></ul>
      <section class="talk">
        <p v-if="!route.params.id" class="hint soft">{{ t('messages.pick') }}</p>
        <template v-else-if="thread">
          <div class="who"><RouterLink to="/messages" class="back" :aria-label="t('messages.back')"><ArrowRight :size="22" :class="{ ltr: i18n.locale !== 'ar' }" /></RouterLink><strong>{{ thread.user.name }}</strong><BadgeCheck v-if="thread.user.isVerified" :size="19" color="#1d6b45" :aria-label="t('detail.verified')" /></div>
          <div ref="scroller" class="lines"><p v-if="!thread.items.length" class="hint soft">{{ t('messages.first', { name: thread.user.name }) }}</p>
            <div v-for="(m, i) in thread.items" :key="m.id" class="line" :class="{ me: m.senderId === session.user.id }">
              <RouterLink v-if="m.propertyId && m.propertyId !== thread.items[i - 1]?.propertyId" class="small link" :to="`/properties/${m.propertyId}`">{{ t('messages.about', { title: m.propertyTitle }) }}</RouterLink>
              <p dir="auto">{{ m.content }}</p><time :datetime="m.createdAt">{{ when(m.createdAt) }}</time></div></div>
          <form @submit.prevent="send"><p v-if="about" class="small soft clip">{{ t('messages.about', { title: about.title }) }}</p>
            <textarea v-model="draft" rows="2" maxlength="4000" :dir="draft ? 'auto' : null" :placeholder="t('messages.placeholder')" :aria-label="t('messages.placeholder')" @keydown.enter="enter" />
            <button class="btn" :disabled="sending || !draft.trim()" :aria-label="t('messages.send')"><Send class="flip" /></button></form>
        </template>
      </section></div></div>
</template>

<style scoped>
.box { display: grid; grid-template-columns: 300px minmax(0, 1fr); height: max(460px, calc(100dvh - 240px)); background: #fff; border: 1px solid var(--line); border-radius: 18px; overflow: hidden; }
.people { overflow-y: auto; border-inline-end: 1px solid var(--line); } .people a { display: grid; padding: 13px 16px; border-bottom: 1px solid var(--line); } .people a.on, .people a:hover { background: var(--sand); }
.top { display: flex; justify-content: space-between; gap: 8px; } .count { background: #b5382a; color: #fff; font-size: 13px; padding: 0 8px; border-radius: 99px; }
.talk { display: flex; flex-direction: column; min-height: 0; } .hint { margin: auto; padding: 24px; text-align: center; }
.who { display: flex; align-items: center; gap: 8px; min-height: 58px; padding: 8px 18px; border-bottom: 1px solid var(--line); } .back { display: none; width: 44px; height: 44px; place-items: center; } .back .ltr { transform: scaleX(-1); }
.lines { flex: 1; overflow-y: auto; padding: 18px; display: flex; flex-direction: column; gap: 12px; background: var(--page); }
.line { max-width: min(78%, 520px); align-self: flex-end; display: grid; gap: 3px; } .line p { background: #fff; border: 1px solid var(--line); border-radius: 16px; padding: 9px 15px; white-space: pre-line; overflow-wrap: anywhere; }
.line.me { align-self: flex-start; } .line.me p { background: var(--navy); color: #fff; } time { font-size: 13px; color: var(--soft); }
form { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; padding: 12px; border-top: 1px solid var(--line); } form p { grid-column: 1 / -1; } form .btn { min-height: 100%; }
@media (max-width: 760px) { .box { grid-template-columns: minmax(0, 1fr); } .box.open .people, .box:not(.open) .talk { display: none; } .back { display: grid; } }
</style>
