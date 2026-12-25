<script setup>
import { Pencil, Plus, Rocket, Trash2 } from 'lucide-vue-next'
import { ref } from 'vue'
import { api } from '../api.js'
import Confirm from '../components/Confirm.vue'
import Empty from '../components/Empty.vue'
import Photo from '../components/Photo.vue'
import { date, money, num, t, titleOf, tv } from '../i18n.js'
import { notifyError } from '../stores/toast.js'

const items = ref(null), removing = ref(null), busy = ref(false)
api('/properties/mine').then((r) => { items.value = r.items }).catch(notifyError)

async function run(work) { busy.value = true; try { await work() } catch (e) { notifyError(e) } finally { busy.value = false } }
const promote = (p) => run(async () => Object.assign(p, (await api(`/properties/${p.id}/promotion`, { method: 'PUT', body: { active: !p.isPromoted } })).property))
const remove = () => run(async () => {
  await api(`/properties/${removing.value.id}`, { method: 'DELETE' })
  items.value = items.value.filter((p) => p !== removing.value)
  removing.value = null
})
</script>

<template>
  <div class="wrap page">
    <div class="head"><div><h1>{{ t('mine.title') }}</h1><p class="soft">{{ t('mine.promoteHint') }}</p></div><RouterLink to="/properties/new" class="btn gold"><Plus /> {{ t('nav.post') }}</RouterLink></div>
    <p v-if="!items" class="soft">{{ t('loading') }}</p>
    <Empty v-else-if="!items.length" :title="t('mine.none')" :text="t('home.ownerText')" />
    <ul v-else class="stack"><li v-for="p in items" :key="p.id" class="card item">
      <div class="thumb"><Photo :property="p" /></div>
      <div class="info"><h3><RouterLink :to="`/properties/${p.id}`">{{ titleOf(p) }}</RouterLink></h3><p class="soft small">{{ tv(p.neighborhood) }}{{ t('comma') }}{{ tv(p.daira) }} · {{ t('listing.views', { n: num(p.viewsCount) }) }}</p>
        <p class="price"><bdi>{{ p.price ? money(p.price) : t('listing.onCall') }}</bdi></p>
        <span v-if="p.isPromoted" class="tag">{{ p.promotedUntil ? t('mine.until', { date: date(p.promotedUntil) }) : t('listing.promoted') }}</span></div>
      <div class="row acts"><button type="button" class="btn line compact" :disabled="busy" @click="promote(p)"><Rocket /> {{ t(p.isPromoted ? 'mine.stop' : 'mine.promote') }}</button>
        <RouterLink class="btn line compact" :to="`/properties/${p.id}/edit`"><Pencil /> {{ t('edit') }}</RouterLink>
        <button type="button" class="btn danger compact" @click="removing = p"><Trash2 /> {{ t('delete') }}</button></div></li></ul>
    <Confirm v-if="removing" :text="t('confirm.deleteListing', { name: titleOf(removing) })" :action="t('delete')" :busy="busy" @yes="remove" @close="removing = null" />
  </div>
</template>

<style scoped>
.item { display: flex; flex-wrap: wrap; gap: 14px 18px; align-items: center; padding: 14px; } .info { flex: 1 1 200px; } .stack { gap: 12px; }
</style>
