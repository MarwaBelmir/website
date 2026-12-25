<script setup>
import { CalendarCheck, Building2, Heart, LayoutDashboard, LogOut } from 'lucide-vue-next'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, errorText } from '../api.js'
import { i18n, LOCALES, t } from '../i18n.js'
import { useSession } from '../stores/session.js'
import { notify, notifyError } from '../stores/toast.js'

const session = useSession(), router = useRouter()
const form = reactive({ name: session.user.name, phone: session.user.phone ?? '', currentPassword: '', newPassword: '' })
const error = ref(''), busy = ref(false)
const links = [...(session.user.role === 'admin' ? [['/admin', 'nav.admin', LayoutDashboard]] : []), ...(session.canPost ? [['/my-listings', 'nav.mine', Building2]] : []), ['/bookings', 'nav.bookings', CalendarCheck], ['/favorites', 'nav.favorites', Heart]]

async function save() {
  busy.value = true
  error.value = ''
  try {
    session.user = (await api('/auth/me', { method: 'PATCH', body: form })).user
    form.currentPassword = form.newPassword = ''
    notify(t('form.saved'))
  } catch (e) { error.value = errorText(e) } finally { busy.value = false }
}
async function logout() { try { await session.logout(); router.push('/') } catch (e) { notifyError(e) } }
</script>

<template>
  <div class="wrap page narrow stack"><h1>{{ t('settings.title') }}</h1>
    <nav class="row" :aria-label="t('nav.account')"><RouterLink v-for="[to, key, icon] in links" :key="to" :to="to" class="btn line"><component :is="icon" /> {{ t(key) }}</RouterLink></nav>
    <form class="card stack" @submit.prevent="save"><div class="head flat"><h2>{{ t('settings.profile') }}</h2><span class="tag">{{ t(`role.${session.user.role}`) }}</span></div>
      <p class="soft"><bdi>{{ session.user.email }}</bdi></p>
      <div class="cols"><label class="field"><span>{{ t('field.name') }}</span><input v-model="form.name" required maxlength="150" autocomplete="name" /></label><label class="field"><span>{{ t('field.phone') }}</span><input v-model="form.phone" type="tel" autocomplete="tel" /></label></div>
      <h2>{{ t('settings.password') }}</h2>
      <div class="cols"><label class="field"><span>{{ t('field.currentPassword') }}</span><input v-model="form.currentPassword" type="password" autocomplete="current-password" :required="!!form.newPassword" /></label><label class="field"><span>{{ t('field.newPassword') }} ({{ t('auth.passwordHint') }})</span><input v-model="form.newPassword" type="password" minlength="8" autocomplete="new-password" /></label></div>
      <p v-if="error" class="alert" role="alert">{{ error }}</p><div><button class="btn" :disabled="busy">{{ t('form.save') }}</button></div></form>
    <section class="card stack"><h2>{{ t('settings.language') }}</h2><div class="chips"><button v-for="[code, name] in LOCALES" :key="code" type="button" class="chip" :class="{ on: i18n.locale === code }" :aria-pressed="i18n.locale === code" @click="i18n.locale = code">{{ name }}</button></div></section>
    <div><button type="button" class="btn danger" @click="logout"><LogOut class="flip" /> {{ t('nav.logout') }}</button></div></div>
</template>

<style scoped>h2 { font-size: 18px; } .flat { margin: 0; }</style>
