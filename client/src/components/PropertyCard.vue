<script setup>
import { BadgeCheck, Bath, BedDouble, MapPin, Maximize } from 'lucide-vue-next'
import { money, num, showRooms, t, titleOf, tv } from '../i18n.js'
import FavoriteButton from './FavoriteButton.vue'
import Photo from './Photo.vue'
defineProps({ property: { type: Object, required: true } })
defineEmits(['favorite'])
</script>

<template>
  <article class="listing">
    <div class="media">
      <Photo :property="property" />
      <span v-if="property.isPromoted" class="promo">{{ t('listing.promoted') }}</span>
      <FavoriteButton class="heart" :property="property" @change="$emit('favorite', $event)" />
    </div>
    <div class="body">
      <p class="price"><bdi v-if="property.price">{{ money(property.price) }}</bdi><template v-else>{{ t('listing.onCall') }}</template>
        <span v-if="property.price" class="per">{{ t('perMonth') }}</span></p>
      <h3><RouterLink :to="`/properties/${property.id}`">{{ titleOf(property) }}</RouterLink></h3>
      <p class="place"><MapPin :size="16" /> {{ tv(property.neighborhood) }}{{ t('comma') }}{{ tv(property.daira) }}</p>
      <ul class="facts">
        <li v-if="showRooms(property)"><BedDouble :size="17" /> F{{ property.bedrooms }}</li>
        <li v-if="property.area"><Maximize :size="16" /> {{ t('listing.area', { n: num(property.area) }) }}</li>
        <li v-if="showRooms(property)"><Bath :size="17" /> {{ property.bathrooms }}</li>
        <li v-if="property.furnished">{{ t('listing.furnished') }}</li>
        <li v-if="property.owner.isVerified" class="ok" :title="t('detail.verified')"><BadgeCheck :size="18" /><span class="sr">{{ t('detail.verified') }}</span></li>
      </ul>
    </div>
  </article>
</template>

<style scoped>
.listing { position: relative; display: flex; flex-direction: column; background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; }
.listing:hover { border-color: var(--gold); }
.media { position: relative; aspect-ratio: 4/3; background: var(--sand); }
.promo { position: absolute; inset-block-start: 12px; inset-inline-start: 12px; background: var(--gold); color: var(--night); font-size: 13px; font-weight: 600; padding: 3px 12px; border-radius: 99px; }
.heart { position: absolute; z-index: 2; inset-block-start: 8px; inset-inline-end: 8px; }
.body { padding: 14px 16px 16px; display: grid; gap: 5px; flex: 1; align-content: start; }
.price { font-size: 20px; }
.per { margin-inline-start: 6px; font-size: 14px; font-weight: 400; color: var(--soft); }
h3 { font-size: 16px; font-weight: 500; }
h3 a::after { content: ''; position: absolute; inset: 0; z-index: 1; }
.place, .facts li { display: flex; align-items: center; gap: 5px; color: var(--soft); font-size: 14px; }
.place svg { flex: none; }
.facts { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 5px; }
.facts li { color: var(--ink); }
.ok { margin-inline-start: auto; color: var(--good) !important; }
</style>
