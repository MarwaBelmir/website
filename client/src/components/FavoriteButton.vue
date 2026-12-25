<script setup>
import { Heart } from 'lucide-vue-next'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api.js'
import { t } from '../i18n.js'
import { useSession } from '../stores/session.js'
import { notifyError } from '../stores/toast.js'

const props = defineProps({ property: { type: Object, required: true } })
const emit = defineEmits(['change'])
const session = useSession(), route = useRoute(), router = useRouter()
const busy = ref(false)

async function toggle() {
  if (!session.user) return router.push({ path: '/login', query: { next: route.fullPath } })
  busy.value = true
  try {
    const r = await api(`/properties/${props.property.id}/favorite`, { method: props.property.isFavorite ? 'DELETE' : 'PUT' })
    props.property.isFavorite = r.isFavorite
    emit('change', r.isFavorite)
  } catch (e) { notifyError(e) } finally { busy.value = false }
}
</script>

<template>
  <button class="fav" type="button" :class="{ on: property.isFavorite }" :disabled="busy" :aria-pressed="property.isFavorite"
    :aria-label="t(property.isFavorite ? 'listing.unsave' : 'listing.save')" @click="toggle"><Heart :size="21" /></button>
</template>

<style scoped>
.fav { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; background: #fff; color: var(--navy); border: 1px solid var(--line); }
.fav.on { color: #b5382a; }
.fav.on svg { fill: currentColor; }
</style>
