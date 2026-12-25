<script setup>
import { Search } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api.js'
import HeroScene from '../components/HeroScene.vue'
import PropertyCard from '../components/PropertyCard.vue'
import { DAIRAS, TYPES } from '../data.js'
import { num, t, tv } from '../i18n.js'
import { useSession } from '../stores/session.js'
import { notifyError } from '../stores/toast.js'

const router = useRouter(), session = useSession()
const q = ref(''), type = ref(''), items = ref([]), total = ref(0), summary = ref({ types: [], dairas: [] })
const latest = computed(() => items.value.slice(0, 8)) // promoted ones come first
const dairas = computed(() => Object.keys(DAIRAS)
  .map((name) => ({ name, count: summary.value.dairas.find((d) => d.name === name)?.count ?? 0 })).sort((a, b) => b.count - a.count))

Promise.all([api('/properties'), api('/properties/summary')])
  .then(([p, s]) => { items.value = p.items; total.value = p.total; summary.value = s }).catch(notifyError)

const search = () => router.push({ path: '/properties', query: { ...(q.value && { q: q.value }), ...(type.value && { type: type.value }) } })
</script>

<template>
  <section class="hero">
    <HeroScene class="scene" />
    <div class="wrap copy">
      <h1>{{ t('home.title') }}</h1>
      <p v-if="total">{{ t('home.lead', { n: num(total) }) }}</p>
      <form class="find" role="search" @submit.prevent="search">
        <input v-model="q" type="search" :placeholder="t('search.placeholder')" :aria-label="t('search.button')" />
        <select v-model="type" :aria-label="t('field.type')"><option value="">{{ t('field.type') }}</option><option v-for="x in TYPES" :key="x" :value="x">{{ tv(x) }}</option></select>
        <button class="btn gold"><Search /> {{ t('search.button') }}</button>
      </form>
    </div>
  </section>

  <section class="wrap band">
    <div class="head"><h2>{{ t('home.latest') }}</h2><RouterLink to="/properties" class="link">{{ t('home.all') }}</RouterLink></div>
    <div class="grid"><PropertyCard v-for="p in latest" :key="p.id" :property="p" /></div>
  </section>

  <section class="dairas"><div class="wrap">
    <h2>{{ t('home.dairas') }}</h2>
    <ul><li v-for="d in dairas" :key="d.name">
      <RouterLink v-if="d.count" :to="{ path: '/properties', query: { daira: d.name } }"><strong>{{ tv(d.name) }}</strong><span>{{ t('admin.listings', { n: d.count }) }}</span></RouterLink>
      <p v-else><strong>{{ tv(d.name) }}</strong><span>{{ t('home.none') }}</span></p>
    </li></ul>
  </div></section>

  <section class="wrap band two">
    <div class="ask"><h2>{{ t('home.assistantTitle') }}</h2><p>{{ t('home.assistantText') }}</p><RouterLink to="/assistant" class="btn">{{ t('home.assistantCta') }}</RouterLink></div>
    <div v-if="session.user?.role !== 'tenant'" class="own"><h2>{{ t('home.ownerTitle') }}</h2><p>{{ t('home.ownerText') }}</p>
      <RouterLink :to="session.canPost ? '/properties/new' : '/signup?role=owner'" class="btn gold">{{ t('nav.post') }}</RouterLink></div>
  </section>
</template>

<style scoped>
.hero { position: relative; min-height: min(600px, 78vh); display: grid; align-items: start; overflow: hidden; background: #142238; color: #fff; }
.scene { position: absolute; inset: 0; width: 100%; height: 100%; }
.copy { position: relative; padding-block: clamp(40px, 7vh, 76px) 250px; display: grid; gap: 12px; justify-items: center; text-align: center; }
.hero h1 { font-size: clamp(30px, 4.8vw, 52px); font-weight: 650; }
.hero p { font-size: 18px; color: #e8edf5; }
.find { display: grid; grid-template-columns: minmax(0, 1fr) 190px auto; gap: 8px; width: min(780px, 100%); margin-top: 16px; padding: 10px; background: #fff; border-radius: 18px; color: var(--ink); }
.find input, .find select { border-color: transparent; }
.find select { border-inline-start: 1px solid var(--line); border-radius: 0; }
.band { padding-block: 48px 8px; }
.dairas { margin-top: 56px; padding-block: 48px; background: var(--navy); color: #fff; }
.dairas ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(160px, 100%), 1fr)); gap: 0 28px; margin-top: 18px; }
.dairas li > * { display: grid; padding: 13px 0; border-top: 1px solid #3a4c69; }
.dairas strong { font-weight: 600; } .dairas span { font-size: 14px; color: #e0c88f; } .dairas p { opacity: .72; } .dairas p span { color: #ced6e2; }
.dairas a:hover strong { color: #e8cd8e; }
.two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr)); gap: 22px; padding-bottom: 64px; }
.two > div { padding: 30px; border-radius: 18px; display: grid; gap: 12px; justify-items: start; align-content: space-between; }
.ask { background: var(--sand); } .own { background: var(--night); color: #fff; }
@media (max-width: 640px) { .find { grid-template-columns: 1fr; } .find select { border: 0; border-top: 1px solid var(--line); } .copy { padding-bottom: 210px; } }
</style>
