<script setup>
import { ref } from 'vue'
import { api } from '../api.js'
import BookingList from '../components/BookingList.vue'
import Empty from '../components/Empty.vue'
import { t } from '../i18n.js'
import { useSession } from '../stores/session.js'
import { notifyError } from '../stores/toast.js'
const session = useSession()
const tab = ref(session.canPost ? 'incoming' : 'mine'), lists = ref({})
api('/bookings').then((r) => { lists.value.mine = r.items }).catch(notifyError)
if (session.canPost) api('/bookings/incoming').then((r) => { lists.value.incoming = r.items }).catch(notifyError)
</script>

<template>
  <div class="wrap page"><div class="head"><h1>{{ t('nav.bookings') }}</h1></div>
    <div v-if="session.canPost" class="tabs"><button v-for="x in ['incoming', 'mine']" :key="x" type="button" :class="{ on: tab === x }" :aria-pressed="tab === x" @click="tab = x">{{ t(`booking.${x}`) }}</button></div>
    <p v-if="!lists[tab]" class="soft">{{ t('loading') }}</p>
    <BookingList v-else-if="lists[tab].length" :key="tab" :items="lists[tab]" :side="tab === 'mine' ? 'tenant' : 'owner'" />
    <Empty v-else-if="tab === 'incoming'" :title="t('booking.noneIncoming')" />
    <Empty v-else :title="t('booking.none')" :text="t('booking.noneHint')"><RouterLink to="/properties" class="btn">{{ t('home.all') }}</RouterLink></Empty></div>
</template>
