<script setup>
import { Eye, EyeOff, Lock } from 'lucide-vue-next'
import { ref } from 'vue'
import { t } from '../i18n.js'
defineOptions({ inheritAttrs: false })
const model = defineModel()
const show = ref(false)
</script>

<template>
  <div class="iconed">
    <Lock :size="21" class="lead" />
    <input v-bind="$attrs" v-model="model" :type="show ? 'text' : 'password'" required />
    <button type="button" :aria-label="t(show ? 'auth.hidePassword' : 'auth.showPassword')" @click="show = !show"><component :is="show ? Eye : EyeOff" :size="21" /></button>
  </div>
</template>

<style>
.iconed { position: relative; }
.iconed .lead { position: absolute; inset-inline-start: 16px; top: 50%; translate: 0 -50%; pointer-events: none; }
.iconed input:not([type=radio]) { min-height: 54px; padding-inline: 50px; }
.iconed button { position: absolute; inset-inline-end: 5px; top: 5px; width: 44px; height: 44px; display: grid; place-items: center; color: var(--soft); }
</style>
