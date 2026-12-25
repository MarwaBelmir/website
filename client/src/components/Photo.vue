<script setup>
import { ref, watch } from 'vue'
import { titleOf } from '../i18n.js'
import PropertyArt from './PropertyArt.vue'
const props = defineProps({ property: { type: Object, required: true }, index: { type: Number, default: 0 } })
const broken = ref(false)
watch(() => [props.property.id, props.index], () => { broken.value = false })
defineExpose({ broken })
</script>

<template>
  <img v-if="property.images[index] && !broken" class="photo" :src="property.images[index]" :alt="titleOf(property)" loading="lazy" referrerpolicy="no-referrer" @error="broken = true" />
  <PropertyArt v-else :type="property.type" :seed="property.id" />
</template>

<style scoped>.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }</style>
