<script setup>
import { Send, Sparkles } from 'lucide-vue-next'
import { nextTick, ref } from 'vue'
import { api, errorText } from '../api.js'
import PropertyCard from '../components/PropertyCard.vue'
import { i18n, money, t } from '../i18n.js'

const turns = ref([]), draft = ref(''), busy = ref(false), end = ref()
async function ask(message) {
  message = message.trim()
  if (!message || busy.value) return
  busy.value = true
  draft.value = ''
  const turn = { message }
  turns.value.push(turn)
  const at = turns.value.length - 1
  const down = () => nextTick(() => end.value?.scrollIntoView({ block: 'end' }))
  down()
  try { turns.value[at].reply = await api('/ai/chat', { method: 'POST', body: { message } }) } catch (e) { turns.value[at].error = errorText(e) }
  busy.value = false
  down()
}
const intro = (r) => (r.kind === 'analysis' ? t(r.stats.count ? 'assistant.analysis' : 'assistant.noPrices', { n: r.stats.count }) : t(`assistant.${r.kind}`, { n: r.total }))
</script>

<template>
  <div class="wrap page chat">
    <h1><Sparkles :size="26" /> {{ t('assistant.title') }}</h1>
    <p class="bubble">{{ t('assistant.welcome') }}</p>
    <div class="chips"><button v-for="n in 5" :key="n" type="button" class="chip" :disabled="busy" @click="ask(t(`assistant.s${n}`))">{{ t(`assistant.s${n}`) }}</button></div>
    <div class="log" aria-live="polite"><template v-for="(x, i) in turns" :key="i">
      <p class="bubble mine" dir="auto">{{ x.message }}</p>
      <p v-if="x.error" class="alert">{{ x.error }}</p><p v-else-if="!x.reply" class="soft">{{ t('loading') }}</p>
      <div v-else class="answer"><p class="bubble">{{ intro(x.reply) }}</p>
        <dl v-if="x.reply.stats?.count" class="stats"><div v-for="[k, v] in [['avg', x.reply.stats.avg], ['min', x.reply.stats.min], ['max', x.reply.stats.max], ['perMeter', x.reply.stats.perMeter]].filter(([, v]) => v)" :key="k"><dt>{{ t(`assistant.${k}`) }}</dt><dd><bdi>{{ money(v) }}</bdi></dd></div></dl>
        <div v-if="x.reply.items.length" class="grid"><PropertyCard v-for="p in x.reply.items" :key="p.id" :property="p" /></div></div></template></div>
    <form class="ask" @submit.prevent="ask(draft)"><input v-model="draft" maxlength="500" :placeholder="t('assistant.placeholder')" :aria-label="t('assistant.placeholder')" :lang="i18n.locale" /><button class="btn" :disabled="busy || !draft.trim()" :aria-label="t('messages.send')"><Send class="flip" /></button></form>
    <i ref="end" class="end" />
  </div>
</template>

<style scoped>
.chat { max-width: 960px; display: grid; gap: 16px; } h1 { display: flex; align-items: center; gap: 10px; } h1 svg { color: var(--gold); }
.bubble { justify-self: start; max-width: 680px; padding: 12px 18px; border-radius: 16px; background: var(--sand); } .mine { background: var(--navy); color: #fff; justify-self: end; }
.log, .answer { display: grid; gap: 14px; } .grid { grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr)); gap: 16px; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0 24px; background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 6px 20px; } .stats div { padding: 10px 0; } dt { font-size: 14px; color: var(--soft); } dd { font-size: 21px; font-weight: 700; }
.ask { position: sticky; bottom: 16px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; padding: 8px; background: #fff; border: 1px solid #d8d0bf; border-radius: 18px; box-shadow: 0 6px 22px rgb(15 26 43 / .1); } .ask input { border-color: transparent; }
.end { scroll-margin-bottom: 90px; }
@media (max-width: 860px) { .ask { bottom: 72px; } .end { scroll-margin-bottom: 150px; } }
</style>
