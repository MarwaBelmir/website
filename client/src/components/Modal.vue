<script setup>
import { X } from 'lucide-vue-next'
import { onMounted, ref } from 'vue'
import { t } from '../i18n.js'
defineProps({ title: String })
defineEmits(['close'])
const el = ref()
onMounted(() => el.value.showModal())
</script>

<template>
  <dialog ref="el" aria-labelledby="modal-title" @close="$emit('close')" @click.self="el.close()">
    <div class="inner stack">
      <div class="top"><h2 id="modal-title">{{ title }}</h2>
        <button type="button" class="x" :aria-label="t('close')" @click="el.close()"><X :size="22" /></button></div>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
dialog { width: min(500px, calc(100% - 32px)); max-height: calc(100dvh - 32px); padding: 0; border: 0; border-radius: 18px; color: var(--ink); background: var(--card); }
dialog::backdrop { background: rgb(15 26 43 / .6); }
.inner { padding: 22px; }
.top { display: flex; align-items: center; justify-content: space-between; }
.top h2 { font-size: 20px; }
.x { width: 44px; height: 44px; display: grid; place-items: center; }
</style>
