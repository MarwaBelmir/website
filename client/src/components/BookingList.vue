<script setup>
import { MessageSquare, Phone } from 'lucide-vue-next'
import { ref } from 'vue'
import { api } from '../api.js'
import { date, money, t, titleOf } from '../i18n.js'
import { notifyError } from '../stores/toast.js'

// side: 'tenant' (my requests), 'owner' (incoming) or 'admin'
const props = defineProps({ items: { type: Array, required: true }, side: String })
const busy = ref(false)
async function answer(b, status) {
  busy.value = true
  try { Object.assign(b, (await api(`/bookings/${b.id}`, { method: 'PATCH', body: { status } })).booking) } catch (e) { notifyError(e) } finally { busy.value = false }
}
const other = (b) => (props.side === 'tenant' ? b.owner : b.tenant)
</script>

<template>
  <ul class="stack"><li v-for="b in items" :key="b.id" class="card item">
    <div class="info"><div class="row"><h3><RouterLink :to="`/properties/${b.propertyId}`">{{ titleOf({ ...b, title: b.propertyTitle }) }}</RouterLink></h3><span class="tag" :class="b.status">{{ t(`status.${b.status}`) }}</span></div>
      <p>{{ t('booking.period', { date: date(b.startDate), n: b.months }) }}</p>
      <p class="soft">{{ t(side === 'tenant' ? 'detail.owner' : 'booking.tenant') }}: {{ other(b).name }}</p>
      <p v-if="b.notes" class="notes" dir="auto">{{ b.notes }}</p></div>
    <div class="acts"><p class="price"><bdi>{{ b.totalPrice ? money(b.totalPrice) : t('listing.onCall') }}</bdi></p>
      <div class="row">
        <template v-if="side !== 'tenant' && b.status === 'pending'"><button type="button" class="btn compact" :disabled="busy" @click="answer(b, 'approved')">{{ t('booking.approve') }}</button>
          <button type="button" class="btn danger compact" :disabled="busy" @click="answer(b, 'rejected')">{{ t('booking.reject') }}</button></template>
        <button v-if="side === 'tenant' && ['pending', 'approved'].includes(b.status)" type="button" class="btn danger compact" :disabled="busy" @click="answer(b, 'cancelled')">{{ t('booking.cancel') }}</button>
        <template v-if="side !== 'admin'"><RouterLink class="btn line compact" :to="{ path: `/messages/${other(b).id}`, query: { property: b.propertyId } }" :aria-label="t('nav.messages')"><MessageSquare /></RouterLink>
          <a v-if="other(b).phone" class="btn line compact" :href="`tel:${other(b).phone.replace(/[^\d+]/g, '')}`"><Phone /> <bdi dir="ltr">{{ other(b).phone }}</bdi></a></template></div></div>
  </li></ul>
</template>

<style scoped>
.stack { gap: 12px; } .item { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 14px 24px; } .info { flex: 1 1 280px; display: grid; gap: 3px; align-content: start; }
.acts { display: grid; gap: 10px; align-content: space-between; } .price { font-size: 19px; } .notes { background: var(--page); border-radius: 10px; padding: 8px 12px; margin-top: 6px; white-space: pre-line; }
</style>
