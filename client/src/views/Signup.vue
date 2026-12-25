<script setup>
import { HandCoins, Mail, Phone, UserRound, UserRoundSearch } from 'lucide-vue-next'
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { errorText } from '../api.js'
import PasswordInput from '../components/PasswordInput.vue'
import { t } from '../i18n.js'
import { useSession } from '../stores/session.js'

const session = useSession(), route = useRoute(), router = useRouter()
const form = reactive({ role: route.query.role === 'owner' ? 'owner' : 'tenant', name: '', email: '', phone: '', password: '' })
const error = ref(''), busy = ref(false)
const roles = [['tenant', 'auth.seeker', 'role.tenant', UserRoundSearch], ['owner', 'role.owner', 'auth.ownerHint', HandCoins]]
const fields = [['name', 'text', 'name', UserRound], ['email', 'email', 'username', Mail], ['phone', 'tel', 'tel', Phone]]

async function submit() {
  busy.value = true
  error.value = ''
  try {
    await session.enter('register', form)
    const next = String(route.query.next ?? '')
    router.replace(/^\/(?!\/)/.test(next) ? next : form.role === 'owner' ? '/properties/new' : '/properties')
  } catch (e) { error.value = errorText(e) } finally { busy.value = false }
}
</script>

<template>
  <div class="wrap page sign">
    <div class="center"><h1>{{ t('auth.signup') }}</h1><p class="link">{{ t('tagline') }}</p></div>
    <form class="stack" @submit.prevent="submit">
      <fieldset class="roles"><legend class="sr">{{ t('auth.role') }}</legend>
        <label v-for="[value, title, hint, icon] in roles" :key="value" :class="{ on: form.role === value }"><input v-model="form.role" type="radio" name="role" :value="value" class="sr" />
          <component :is="icon" :size="32" /><strong>{{ t(title) }}</strong><span>{{ t(hint) }}</span></label></fieldset>
      <div v-for="[key, type, auto, icon] in fields" :key="key" class="iconed"><component :is="icon" :size="21" class="lead" />
        <input v-model="form[key]" :type="type" :autocomplete="auto" required :placeholder="t(`field.${key}`)" :aria-label="t(`field.${key}`)" :class="{ tel: type === 'tel' }" /></div>
      <PasswordInput v-model="form.password" autocomplete="new-password" minlength="8" :placeholder="`${t('field.password')} (${t('auth.passwordHint')})`" :aria-label="t('field.password')" />
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <button class="btn big" :disabled="busy">{{ t('auth.create') }}</button>
    </form>
    <p class="center">{{ t('auth.hasAccount') }} <RouterLink class="link" :to="{ path: '/login', query: route.query }">{{ t('auth.login') }}</RouterLink></p>
  </div>
</template>

<style scoped>
.sign { max-width: 520px; display: grid; gap: 22px; } .center { text-align: center; } .big { min-height: 54px; }
.roles { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.roles label { position: relative; display: grid; justify-items: center; align-content: center; gap: 4px; min-height: 136px; padding: 14px 8px; text-align: center; background: #fff; border: 1px solid var(--line); border-radius: 18px; cursor: pointer; }
.roles span { font-size: 14px; color: var(--soft); } .roles label.on { background: var(--navy); color: #fff; } .roles .on span { color: #d5dce7; } .roles .on svg { color: var(--gold); }
.roles label:focus-within { outline: 3px solid var(--gold); outline-offset: 2px; }
[dir='rtl'] .tel { text-align: right; }
</style>
