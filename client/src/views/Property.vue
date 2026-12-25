<script setup>
import { BadgeCheck, CalendarCheck, MapPin, MessageSquare, Pencil, Phone, Share2 } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, errorText } from '../api.js'
import BookingDialog from '../components/BookingDialog.vue'
import FavoriteButton from '../components/FavoriteButton.vue'
import Photo from '../components/Photo.vue'
import PropertyCard from '../components/PropertyCard.vue'
import { date, i18n, isArabic, money, num, showRooms, t, titleOf, tv } from '../i18n.js'
import { useSession } from '../stores/session.js'
import { notify } from '../stores/toast.js'
import NotFound from './NotFound.vue'

const route = useRoute(), router = useRouter(), session = useSession()
const p = ref(null), analysis = ref(null), similar = ref([]), error = ref(null), shown = ref(0), booking = ref(false)
const mine = computed(() => session.user && p.value.owner.id === session.user.id)

api(`/properties/${encodeURIComponent(route.params.id)}`).then(async (r) => {
  p.value = r.property
  analysis.value = r.analysis
  document.title = `${titleOf(p.value)} | IJAR+`
  const s = await api(`/properties?${new URLSearchParams({ type: p.value.type })}`).catch(() => ({ items: [] }))
  similar.value = s.items.filter((x) => x.id !== p.value.id).slice(0, 4)
}).catch((e) => { error.value = e })

const specs = computed(() => [
  ['field.type', tv(p.value.type)],
  ...(p.value.area ? [['field.area', num(p.value.area)]] : []),
  ...(showRooms(p.value) ? [['field.bedrooms', `F${p.value.bedrooms}`]] : []),
  ...(p.value.type === 'قطعة أرض' ? [] : [['field.bathrooms', p.value.bathrooms], ['field.condition', tv(p.value.condition)], ['field.furnished', t(p.value.furnished ? 'yes' : 'no')]]),
])
const map = computed(() => p.value.locationUrl
  || `https://www.google.com/maps/search/?${new URLSearchParams({ api: 1, query: `${p.value.neighborhood} ${p.value.daira} بشار الجزائر` })}`)
const bars = computed(() => {
  const a = analysis.value
  if (!['low', 'fair', 'high'].includes(a.verdict)) return []
  const top = Math.max(a.average, p.value.price)
  return [['analysis.this', p.value.price], ['analysis.average', a.average]].map(([key, value]) => ({ key, value, width: (value / top) * 100 }))
})

const needLogin = (then) => (session.user ? then() : router.push({ path: '/login', query: { next: route.fullPath } }))
const message = () => router.push({ path: `/messages/${p.value.owner.id}`, query: { property: p.value.id } })
async function share() {
  try {
    if (navigator.share) await navigator.share({ title: titleOf(p.value), url: location.href })
    else { await navigator.clipboard.writeText(location.href); notify(t('detail.copied')) }
  } catch { /* the person closed the share sheet */ }
}
</script>

<template>
  <NotFound v-if="error?.status === 404" />
  <div v-else class="wrap page">
    <p v-if="error" class="alert" role="alert">{{ errorText(error) }}</p>
    <p v-else-if="!p" class="soft">{{ t('loading') }}</p>
    <template v-else>
      <div class="layout">
        <div class="stack main">
          <figure class="stage"><Photo :property="p" :index="shown" />
            <figcaption v-if="!p.images.length" class="note">{{ t('listing.noPhoto') }}</figcaption></figure>
          <div v-if="p.images.length > 1" class="row">
            <button v-for="(_, i) in p.images" :key="i" type="button" class="thumb" :class="{ on: i === shown }" :aria-label="t('detail.photo', { n: i + 1 })" @click="shown = i"><Photo :property="p" :index="i" /></button></div>

          <div><h1>{{ titleOf(p) }}</h1>
            <p class="row soft meta"><span class="row tight"><MapPin :size="18" /> {{ tv(p.neighborhood) }}{{ t('comma') }}{{ tv(p.daira) }}</span>
              <span>{{ date(p.createdAt) }}</span><span>{{ t('listing.views', { n: num(p.viewsCount) }) }}</span>
              <span v-if="p.isPromoted" class="tag">{{ t('listing.promoted') }}</span></p></div>

          <section><h2>{{ t('detail.specs') }}</h2><dl class="specs"><div v-for="[k, v] in specs" :key="k"><dt>{{ t(k) }}</dt><dd>{{ v }}</dd></div></dl></section>
          <section><h2>{{ t('detail.description') }}</h2>
            <template v-if="p.description"><p v-if="i18n.locale !== 'ar' && isArabic(p.description)" class="soft small">{{ t('detail.arabicOnly') }}</p>
              <p class="text" dir="auto">{{ p.description }}</p></template><p v-else class="soft">{{ t('detail.noDescription') }}</p></section>
          <section class="card analysis"><h2>{{ t('analysis.title') }}</h2><p>{{ t(`analysis.${analysis.verdict}`) }}</p>
            <div v-for="(b, i) in bars" :key="b.key" class="bar"><span>{{ t(b.key) }}</span><i><b :class="{ me: !i }" :style="{ width: `${b.width}%` }" /></i><strong><bdi>{{ money(b.value) }}</bdi></strong></div>
            <p v-if="bars.length" class="soft small">{{ t('analysis.based', { n: analysis.count, type: tv(p.type) }) }}</p></section>
        </div>

        <aside class="card stack side">
          <div class="head flat"><p class="price"><bdi v-if="p.price">{{ money(p.price) }}</bdi><template v-else>{{ t('listing.onCall') }}</template><small v-if="p.price"> {{ t('perMonth') }}</small></p><FavoriteButton :property="p" /></div>
          <p class="owner"><span class="soft small">{{ t('detail.owner') }}</span><strong>{{ p.owner.name }}</strong>
            <span v-if="p.owner.isVerified" class="tag approved"><BadgeCheck /> {{ t('detail.verified') }}</span></p>
          <template v-if="mine"><p class="soft">{{ t('detail.yours') }}</p><RouterLink class="btn" :to="`/properties/${p.id}/edit`"><Pencil /> {{ t('edit') }}</RouterLink></template>
          <template v-else>
            <button type="button" class="btn gold" @click="needLogin(() => { booking = true })"><CalendarCheck /> {{ t('detail.book') }}</button>
            <button type="button" class="btn" @click="needLogin(message)"><MessageSquare /> {{ t('detail.message') }}</button>
            <a v-if="p.phone" class="btn line" :href="`tel:${p.phone.replace(/[^\d+]/g, '')}`"><Phone /> <bdi dir="ltr">{{ p.phone }}</bdi></a></template>
          <a class="btn line" :href="map" target="_blank" rel="noopener noreferrer"><MapPin /> {{ t('detail.map') }}</a>
          <button type="button" class="btn line" @click="share"><Share2 /> {{ t('detail.share') }}</button>
        </aside>
      </div>
      <section v-if="similar.length" class="more"><h2>{{ t('detail.similar') }}</h2><div class="grid"><PropertyCard v-for="s in similar" :key="s.id" :property="s" /></div></section>
      <BookingDialog v-if="booking" :property="p" @close="booking = false" />
    </template>
  </div>
</template>

<style scoped>
.layout { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 32px; align-items: start; }
.main { gap: 28px; }
.stage { position: relative; aspect-ratio: 16/10; border-radius: 18px; overflow: hidden; background: var(--night); }
.stage :deep(.photo) { object-fit: contain; }
.note { position: absolute; inset-block-end: 12px; inset-inline-start: 12px; background: rgb(15 26 43 / .8); color: #fff; padding: 3px 12px; border-radius: 99px; font-size: 13px; }
.thumb.on { outline: 3px solid var(--gold); }
.meta { margin-top: 8px; gap: 6px 18px; } .tight { gap: 5px; }
.specs { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 0 24px; margin-top: 10px; }
.specs div { padding: 12px 0; border-top: 1px solid var(--line); } dt { font-size: 14px; color: var(--soft); } dd { font-weight: 600; }
.text { white-space: pre-line; line-height: 1.95; max-width: 68ch; margin-top: 8px; }
.analysis { display: grid; gap: 12px; background: var(--sand); border: 0; } .analysis h2 { font-size: 19px; }
.bar { display: grid; grid-template-columns: 110px minmax(0, 1fr) auto; gap: 12px; align-items: center; font-size: 15px; }
.bar i { height: 14px; background: #fff; border-radius: 99px; overflow: hidden; } .bar b { display: block; height: 100%; background: #9aa5b5; } .bar b.me { background: var(--navy); }
.side { position: sticky; top: 90px; gap: 12px; } .flat { margin: 0; flex-wrap: nowrap; }
.side .price { font-size: 25px; white-space: normal; } .side small { margin-inline-start: 6px; font-size: 14px; font-weight: 400; color: var(--soft); }
.owner { display: grid; justify-items: start; gap: 3px; padding-block: 10px; border-block: 1px solid var(--line); }
.more { margin-top: 52px; display: grid; gap: 18px; }
@media (max-width: 900px) { .layout { grid-template-columns: minmax(0, 1fr); } .side { position: static; } }
@media (max-width: 480px) { .bar { grid-template-columns: 1fr auto; } .bar i { grid-column: 1 / -1; grid-row: 2; } }
</style>
