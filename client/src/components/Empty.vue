<script setup>
defineProps({ title: String, text: String })
</script>

<template>
  <div class="empty">
    <svg viewBox="0 0 160 90" width="150" aria-hidden="true">
      <path d="M42 72a38 38 0 0 1 76 0" fill="none" stroke="#c5a55a" stroke-width="8" />
      <path d="M0 74C26 56 44 60 66 74H0Zm94 0c20-14 42-16 66 0z" fill="#e7d3a4" />
      <path d="M46 74 80 42l34 32H98V66L80 52 62 66v8z" fill="#182840" />
    </svg>
    <h2>{{ title }}</h2>
    <p v-if="text" class="soft">{{ text }}</p>
    <slot />
  </div>
</template>

<style scoped>
.empty { display: grid; justify-items: center; gap: 10px; text-align: center; padding: 48px 16px; }
h2 { font-size: 20px; }
</style>
