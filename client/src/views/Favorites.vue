<script setup>
import { ref } from 'vue'
import { api } from '../api.js'
import Empty from '../components/Empty.vue'
import PropertyCard from '../components/PropertyCard.vue'
import { t } from '../i18n.js'
import { notifyError } from '../stores/toast.js'
const items = ref(null)
api('/properties/favorites').then((r) => { items.value = r.items }).catch(notifyError)
</script>

<template>
  <div class="wrap page"><div class="head"><h1>{{ t('favorites.title') }}</h1></div>
    <p v-if="!items" class="soft">{{ t('loading') }}</p>
    <Empty v-else-if="!items.length" :title="t('favorites.none')" :text="t('favorites.hint')"><RouterLink to="/properties" class="btn">{{ t('home.all') }}</RouterLink></Empty>
    <div v-else class="grid"><PropertyCard v-for="p in items" :key="p.id" :property="p" @favorite="items = items.filter((x) => x.id !== p.id)" /></div></div>
</template>
