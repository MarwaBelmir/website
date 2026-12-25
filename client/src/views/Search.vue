<script setup>
import { SlidersHorizontal } from 'lucide-vue-next'
import { reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, errorText } from '../api.js'
import Empty from '../components/Empty.vue'
import PropertyCard from '../components/PropertyCard.vue'
import { CONDITIONS, DAIRAS, TYPES } from '../data.js'
import { num, t, tv } from '../i18n.js'

const route = useRoute(), router = useRouter()
const KEYS = ['q', 'type', 'daira', 'neighborhood', 'minPrice', 'maxPrice', 'minArea', 'rooms', 'furnished', 'condition', 'sort']
const f = reactive(Object.fromEntries(KEYS.map((k) => [k, ''])))
const result = ref(null), error = ref(''), show = ref(false)
let ticket = 0, timer

// The address bar holds the filters, so a search can be shared and the back button works.
async function load() {
  clearTimeout(timer)
  for (const k of KEYS) f[k] = String(route.query[k] ?? '')
  f.sort ||= 'newest'
  const mine = ++ticket
  error.value = ''
  try {
    const r = await api(`/properties?${new URLSearchParams(route.query)}`)
    if (mine === ticket) result.value = r
  } catch (e) { if (mine === ticket) error.value = errorText(e) }
}
watch(() => route.query, () => { if (route.path === '/properties') load() }, { immediate: true })

function apply(page) {
  const query = Object.fromEntries(KEYS.map((k) => [k, String(f[k] ?? '').trim()]).filter(([k, v]) => v && !(k === 'sort' && v === 'newest')))
  if (page > 1) query.page = page
  router.push({ path: '/properties', query })
  if (page) window.scrollTo({ top: 0 })
}
const typing = () => { clearTimeout(timer); timer = setTimeout(apply, 450) }
const set = (key, value) => { f[key] = f[key] === value ? '' : value; apply() }
const reset = () => router.push('/properties')
</script>

<template>
  <div class="wrap page">
    <div class="head"><h1>{{ t('search.title') }}</h1></div>
    <div class="layout">
      <aside>
        <button type="button" class="btn line toggle" :aria-expanded="show" @click="show = !show"><SlidersHorizontal /> {{ t('search.filters') }}</button>
        <form class="card stack filters" :class="{ show }" @submit.prevent="apply(); show = false">
          <label class="field"><span>{{ t('search.button') }}</span><input v-model="f.q" type="search" :placeholder="t('search.placeholder')" @input="typing" /></label>
          <fieldset><legend>{{ t('field.type') }}</legend><div class="chips">
            <button type="button" class="chip" :class="{ on: !f.type }" :aria-pressed="!f.type" @click="f.type = ''; apply()">{{ t('search.all') }}</button>
            <button v-for="x in TYPES" :key="x" type="button" class="chip" :class="{ on: f.type === x }" :aria-pressed="f.type === x" @click="set('type', x)">{{ tv(x) }}</button></div></fieldset>
          <label class="field"><span>{{ t('field.daira') }}</span><select v-model="f.daira" @change="apply()"><option value="">{{ t('search.all') }}</option><option v-for="(_, d) in DAIRAS" :key="d" :value="d">{{ tv(d) }}</option></select></label>
          <fieldset><legend>{{ t('search.priceRange') }}</legend><div class="pair">
            <input v-model="f.minPrice" inputmode="numeric" :placeholder="t('search.min')" :aria-label="t('search.min')" @input="typing" />
            <input v-model="f.maxPrice" inputmode="numeric" :placeholder="t('search.max')" :aria-label="t('search.max')" @input="typing" /></div></fieldset>
          <fieldset><legend>{{ t('field.bedrooms') }}</legend><div class="chips">
            <button v-for="n in ['1', '2', '3', '4', '5']" :key="n" type="button" class="chip" :class="{ on: f.rooms === n }" :aria-pressed="f.rooms === n" @click="set('rooms', n)"><bdi>F{{ n }}{{ n === '5' ? '+' : '' }}</bdi></button></div></fieldset>
          <label class="field"><span>{{ t('search.minArea') }}</span><input v-model="f.minArea" inputmode="numeric" @input="typing" /></label>
          <div class="pair">
            <label class="field"><span>{{ t('field.furnished') }}</span><select v-model="f.furnished" @change="apply()"><option value="">{{ t('search.all') }}</option><option value="yes">{{ t('yes') }}</option><option value="no">{{ t('no') }}</option></select></label>
            <label class="field"><span>{{ t('field.condition') }}</span><select v-model="f.condition" @change="apply()"><option value="">{{ t('search.all') }}</option><option v-for="c in CONDITIONS" :key="c" :value="c">{{ tv(c) }}</option></select></label></div>
          <button type="button" class="btn line" @click="reset">{{ t('search.reset') }}</button>
        </form>
      </aside>

      <section>
        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <p v-else-if="!result" class="soft">{{ t('loading') }}</p>
        <template v-else>
          <div class="head"><p role="status">{{ t('search.count', { n: num(result.total) }) }}</p>
            <label class="row sort"><span class="small">{{ t('search.sort') }}</span><select v-model="f.sort" @change="apply()"><option v-for="s in ['newest', 'priceAsc', 'priceDesc', 'area']" :key="s" :value="s">{{ t(`sort.${s}`) }}</option></select></label></div>
          <div v-if="result.items.length" class="grid"><PropertyCard v-for="p in result.items" :key="p.id" :property="p" /></div>
          <Empty v-else :title="t('search.none')" :text="t('search.noneHint')"><button type="button" class="btn" @click="reset">{{ t('search.reset') }}</button></Empty>
          <nav v-if="result.pages > 1" class="pager" :aria-label="t('page.of', { a: result.page, b: result.pages })">
            <button type="button" class="btn line" :disabled="result.page <= 1" @click="apply(result.page - 1)">{{ t('page.prev') }}</button>
            <span>{{ t('page.of', { a: result.page, b: result.pages }) }}</span>
            <button type="button" class="btn line" :disabled="result.page >= result.pages" @click="apply(result.page + 1)">{{ t('page.next') }}</button></nav>
        </template>
      </section>
    </div>
  </div>
</template>

<style scoped>
.layout { display: grid; grid-template-columns: 310px minmax(0, 1fr); gap: 28px; align-items: start; }
.toggle { display: none; }
legend { margin-bottom: 8px; padding: 0; }
.filters .chip { padding-inline: 13px; font-size: 14px; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.sort { flex-wrap: nowrap; } .sort span { white-space: nowrap; } .sort select { min-height: 42px; }
.pager { display: flex; align-items: center; justify-content: center; gap: 18px; margin-top: 32px; }
@media (max-width: 900px) { .layout { grid-template-columns: minmax(0, 1fr); } .toggle { display: flex; width: 100%; } .filters { display: none; margin-top: 12px; } .filters.show { display: grid; } }
</style>
