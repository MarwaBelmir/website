<script setup>
import { t } from '../i18n.js'
import Modal from './Modal.vue'
defineProps({ text: String, action: String, busy: Boolean })
defineEmits(['yes', 'close'])
</script>

<template>
  <Modal :title="action" @close="$emit('close')">
    <p>{{ text }}</p>
    <div class="row"><button type="button" class="btn danger" :disabled="busy" @click="$emit('yes')">{{ action }}</button>
      <button type="button" class="btn line" @click="$emit('close')">{{ t('cancel') }}</button></div>
  </Modal>
</template>
