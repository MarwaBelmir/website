<script setup>
import { BadgeCheck, Trash2 } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { api } from '../api.js'
import BookingList from '../components/BookingList.vue'
import Confirm from '../components/Confirm.vue'
import Empty from '../components/Empty.vue'
import Photo from '../components/Photo.vue'
import { date, money, num, t, titleOf, tv } from '../i18n.js'
import { notifyError } from '../stores/toast.js'

const data = ref(null), bookings = ref([]), tab = ref('users'), removing = ref(null), busy = ref(false)
const load = async () => { try { const [d, b] = await Promise.all([api('/admin/overview'), api('/bookings/all')]); data.value = d; bookings.value = b.items } catch (e) { notifyError(e) } }
load()
const stats = computed(() => { const s = data.value.stats; return [['users', num(s.users)], ['properties', num(s.properties)], ['bookings', num(s.bookings)], ['pending', num(s.pending)], ['messages', num(s.messages)], ['average', s.averagePrice ? money(s.averagePrice) : '-']] })

async function run(work) { busy.value = true; try { await work() } catch (e) { notifyError(e) } finally { busy.value = false } }
const verify = (u) => run(async () => { u.isVerified = (await api(`/admin/users/${u.id}/verified`, { method: 'PUT', body: { verified: !u.isVerified } })).user.isVerified })
const promote = (p) => run(async () => Object.assign(p, (await api(`/properties/${p.id}/promotion`, { method: 'PUT', body: { active: !p.isPromoted } })).property))
const remove = () => run(async () => { const { kind, item } = removing.value; await api(kind === 'user' ? `/admin/users/${item.id}` : `/properties/${item.id}`, { method: 'DELETE' }); removing.value = null; await load() })
</script>

<template>
  <div class="wrap page"><div class="head"><h1>{{ t('nav.admin') }}</h1></div>
    <p v-if="!data" class="soft">{{ t('loading') }}</p>
    <template v-else>
      <dl class="stats"><div v-for="[k, v] in stats" :key="k"><dt>{{ t(`admin.${k}`) }}</dt><dd><bdi>{{ v }}</bdi></dd></div></dl>
      <div class="tabs"><button v-for="x in ['users', 'properties', 'bookings']" :key="x" type="button" :class="{ on: tab === x }" :aria-pressed="tab === x" @click="tab = x">{{ t(`admin.${x}`) }}</button></div>
      <ul v-if="tab === 'users'" class="stack"><li v-for="u in data.users" :key="u.id" class="card item">
        <div class="info"><div class="row"><h3>{{ u.name }}</h3><span class="tag">{{ t(`role.${u.role}`) }}</span><span v-if="u.isVerified" class="tag approved"><BadgeCheck /> {{ t('detail.verified') }}</span></div>
          <p class="soft small"><bdi>{{ u.email }}</bdi><template v-if="u.phone"> · <bdi dir="ltr">{{ u.phone }}</bdi></template></p><p class="soft small">{{ t('admin.joined', { date: date(u.createdAt) }) }} · {{ t('admin.listings', { n: u.listings }) }}</p></div>
        <div class="row"><button type="button" class="btn line compact" :disabled="busy" @click="verify(u)">{{ t(u.isVerified ? 'admin.unverify' : 'admin.verify') }}</button><button v-if="u.role !== 'admin'" type="button" class="btn danger compact" @click="removing = { kind: 'user', item: u }"><Trash2 /> {{ t('delete') }}</button></div></li></ul>
      <ul v-else-if="tab === 'properties'" class="stack"><li v-for="p in data.properties" :key="p.id" class="card item"><div class="thumb"><Photo :property="p" /></div>
        <div class="info"><h3><RouterLink :to="`/properties/${p.id}`">{{ titleOf(p) }}</RouterLink></h3><p class="soft small">{{ tv(p.neighborhood) }}{{ t('comma') }}{{ tv(p.daira) }} · {{ p.owner.name }}</p><p class="price"><bdi>{{ p.price ? money(p.price) : t('listing.onCall') }}</bdi></p></div>
        <div class="row"><button type="button" class="btn line compact" :disabled="busy" @click="promote(p)">{{ t(p.isPromoted ? 'mine.stop' : 'mine.promote') }}</button><RouterLink class="btn line compact" :to="`/properties/${p.id}/edit`">{{ t('edit') }}</RouterLink><button type="button" class="btn danger compact" @click="removing = { kind: 'property', item: p }"><Trash2 /> {{ t('delete') }}</button></div></li></ul>
      <template v-else><BookingList v-if="bookings.length" :items="bookings" side="admin" /><Empty v-else :title="t('booking.none')" /></template>
      <Confirm v-if="removing" :busy="busy" :action="t('delete')" :text="t(removing.kind === 'user' ? 'confirm.deleteUser' : 'confirm.deleteListing', { name: removing.item.name ?? titleOf(removing.item) })" @yes="remove" @close="removing = null" />
    </template></div>
</template>

<style scoped>
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px 24px; padding: 20px 24px; margin-bottom: 22px; border-radius: 18px; background: var(--navy); color: #fff; } dt { font-size: 14px; color: #ccd4e0; } dd { font-size: 25px; font-weight: 700; }
.stack { gap: 10px; } .item { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; padding: 14px; } .info { flex: 1 1 240px; }
</style>
