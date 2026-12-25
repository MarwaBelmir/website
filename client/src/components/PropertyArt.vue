<script setup>
// Drawn stand-in for listings without a photo: one building per property type, on desert light that varies by id.
import { computed } from 'vue'
const props = defineProps({ type: String, seed: { type: String, default: '' } })
const SKIES = [['#a9cbe0', '#f3e2c0'], ['#e9b98a', '#f8e6c8'], ['#2b4468', '#d99d6b'], ['#8fb7cc', '#efe3cf']]
const n = computed(() => [...props.seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7))
const sky = computed(() => SKIES[n.value % SKIES.length])
const uid = computed(() => `sky${n.value}`)
</script>

<template>
  <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" width="100%" height="100%">
    <defs><linearGradient :id="uid" x2="0" y2="1"><stop :stop-color="sky[0]" /><stop offset=".8" :stop-color="sky[1]" /></linearGradient></defs>
    <rect width="400" height="300" :fill="`url(#${uid})`" />
    <circle :cx="n % 2 ? 322 : 78" cy="78" r="25" fill="#fff3d3" />
    <path d="M0 208C70 150 128 164 190 204S330 146 400 178V300H0Z" fill="#dcae6c" />
    <path d="M190 204C240 236 330 146 400 178V300H150Z" fill="#c99654" />
    <path d="M0 246C110 226 260 250 400 232V300H0Z" fill="#e7c48c" />

    <g v-if="type === 'شقة'">
      <path d="M118 90h112v160H118z" fill="#f6ead6" /><path d="M230 90h52v160h-52z" fill="#cfae83" />
      <path d="M112 80h176v12H112z" fill="#182840" />
      <g v-for="y in [106, 142, 178]" :key="y">
        <path v-for="x in [132, 166, 200]" :key="x" :d="`M${x} ${y}h18v20h-18z`" fill="#33496b" />
        <path v-for="x in [240, 260]" :key="x" :d="`M${x} ${y}h12v20h-12z`" fill="#2a3d5b" />
        <path :d="`M128 ${y + 20}h94v5h-94z`" fill="#c5a55a" />
      </g>
      <path d="M162 250v-22a13 13 0 0 1 26 0v22z" fill="#8a5a2b" />
    </g>
    <g v-else-if="type === 'فيلا'">
      <path d="M92 158h138v92H92z" fill="#fbf3e4" /><path d="M230 158h84v92h-84z" fill="#dcbf94" />
      <path d="M126 104h104v54H126z" fill="#f6ead6" /><path d="M230 104h42v54h-42z" fill="#cfae83" />
      <path d="M118 96h162v10H118zM84 152h238v9H84z" fill="#182840" />
      <path d="M144 116h64v32h-64zM112 178h46v36h-46z" fill="#33496b" />
      <path d="M182 250v-52a15 15 0 0 1 30 0v52z" fill="#8a5a2b" /><path d="M244 184h54v66h-54z" fill="#b08c5c" />
      <path d="M338 250c2-40-2-64-6-92" stroke="#7a5630" stroke-width="7" fill="none" />
      <path d="M332 158c-24-22-42-8-48 12 16-12 32-14 48-12-10-28 4-40 20-40-10 12-16 24-20 40 26-16 46 0 48 20-14-14-30-20-48-20" fill="#4d6b3c" />
    </g>
    <g v-else-if="type === 'محل تجاري'">
      <path d="M94 118h166v132H94z" fill="#f6ead6" /><path d="M260 118h48v132h-48z" fill="#cfae83" />
      <path d="M94 104h214v26H94z" fill="#182840" /><path d="M150 113h100v8H150z" fill="#c5a55a" />
      <path v-for="(x, i) in [94, 122, 150, 178, 206, 234]" :key="x" :d="`M${x} 144h28v20a14 12 0 0 1-28 0z`" :fill="i % 2 ? '#fbf6ea' : '#b5482f'" />
      <path d="M108 186h76v48h-76z" fill="#33496b" /><path d="M202 182h42v68h-42z" fill="#2a3d5b" /><path d="M108 234h76v6h-76z" fill="#c5a55a" />
    </g>
    <g v-else-if="type === 'مكتب'">
      <path d="M126 70h96v180h-96z" fill="#3d5880" /><path d="M222 70h50v180h-50z" fill="#263c5e" />
      <path v-for="y in [88, 112, 136, 160, 184, 208]" :key="y" :d="`M126 ${y}h146v4H126z`" fill="#e9d6ac" opacity=".75" />
      <path d="M158 70h4v180h-4zM190 70h4v180h-4z" fill="#e9d6ac" opacity=".5" />
      <path d="M126 88 190 70h32L126 150z" fill="#fff" opacity=".16" /><path d="M156 218h40v32h-40z" fill="#182840" />
    </g>
    <g v-else-if="type === 'مستودع'">
      <path d="M80 156 172 112l92 44v94H80z" fill="#e6d5b7" /><path d="M264 156 172 112h68l84 44v94h-60z" fill="#a98a5e" />
      <path d="M108 180h110v70H108z" fill="#33496b" /><path v-for="y in [192, 206, 220, 234]" :key="y" :d="`M108 ${y}h110v3H108z`" fill="#182840" />
    </g>
    <g v-else-if="type === 'قطعة أرض'">
      <path d="M70 262 138 214h142l58 48z" fill="#f2d9a9" stroke="#182840" stroke-width="3" stroke-dasharray="9 7" />
      <path v-for="[x, y] in [[70, 262], [138, 214], [280, 214], [338, 262]]" :key="x" :d="`M${x - 3} ${y}v-26h6v26z`" fill="#8a5a2b" />
      <path d="M204 238v-60" stroke="#8a5a2b" stroke-width="6" /><path d="M168 150h74v36h-74z" fill="#182840" /><path d="M180 162h50v5h-50zM188 172h34v4h-34z" fill="#c5a55a" />
    </g>
    <g v-else>
      <path d="M92 140h146v110H92z" fill="#e0b27a" /><path d="M238 140h72v110h-72z" fill="#b98550" />
      <path d="M92 140v-14h16v8h16v-8h16v8h16v-8h16v8h16v-8h16v8h16v-8h18v14z" fill="#e0b27a" /><path d="M238 140v-14h14v8h16v-8h16v8h12v-8h14v14z" fill="#b98550" />
      <path d="M112 172a11 11 0 0 1 22 0v24h-22zM196 172a11 11 0 0 1 22 0v24h-22zM262 172a10 10 0 0 1 20 0v24h-20z" fill="#33496b" />
      <path d="M150 250v-50a15 15 0 0 1 30 0v50z" fill="#6f4421" /><path d="M92 206h54v4H92zM184 206h54v4h-54z" fill="#c2935b" />
    </g>
  </svg>
</template>
