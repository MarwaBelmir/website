<script setup>
import Empty from '../components/Empty.vue'
import { t } from '../i18n.js'
</script>

<template><div class="wrap page"><Empty :title="t('notFound.title')" :text="t('notFound.text')"><RouterLink to="/properties" class="btn">{{ t('home.all') }}</RouterLink></Empty></div></template>
