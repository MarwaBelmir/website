<script setup>
import { computed, reactive, ref } from 'vue'
import { api, errorText } from '../api.js'
import { money, t } from '../i18n.js'
import { notify } from '../stores/toast.js'
import Modal from './Modal.vue'

const props = defineProps({ property: { type: Object, required: true } })
const emit = defineEmits(['close'])
const now = new Date()
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
const form = reactive({ startDate: today, months: 1, notes: '' })
const total = computed(() => props.property.price * (Number(form.months) || 0))
const busy = ref(false), error = ref('')

async function send() {
  busy.value = true
  error.value = ''
  try {
    await api('/bookings', { method: 'POST', body: { propertyId: props.property.id, ...form } })
    notify(t('booking.sent'))
    emit('close')
  } catch (e) { error.value = errorText(e) } finally { busy.value = false }
}
</script>

<template>
  <Modal :title="t('booking.title')" @close="$emit('close')">
    <form class="stack" @submit.prevent="send">
      <label class="field"><span>{{ t('booking.start') }}</span><input v-model="form.startDate" type="date" :min="today" required /></label>
      <label class="field"><span>{{ t('booking.months') }}</span><input v-model="form.months" type="number" min="1" max="60" required /></label>
      <label class="field"><span>{{ t('booking.notes') }}</span><textarea v-model="form.notes" rows="3" maxlength="2000" /></label>
      <p class="total"><span>{{ t('booking.total') }}</span><strong><bdi>{{ property.price ? money(total) : t('listing.onCall') }}</bdi></strong></p>
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <button class="btn" :disabled="busy">{{ t('booking.confirm') }}</button>
    </form>
  </Modal>
</template>

<style scoped>
.total { display: flex; justify-content: space-between; padding: 12px 16px; background: var(--sand); border-radius: 12px; }
</style>
