<script setup>
import { Mail } from 'lucide-vue-next'
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { errorText } from '../api.js'
import logo from '../assets/logo.png'
import PasswordInput from '../components/PasswordInput.vue'
import { t } from '../i18n.js'
import { useSession } from '../stores/session.js'

const session = useSession(), route = useRoute(), router = useRouter()
const form = reactive({ email: '', password: '' }), error = ref(''), busy = ref(false)

async function submit() {
  busy.value = true
  error.value = ''
  try {
    await session.enter('login', form)
    const next = String(route.query.next ?? '')
    router.replace(/^\/(?!\/)/.test(next) ? next : session.user.role === 'admin' ? '/admin' : '/')
  } catch (e) { error.value = errorText(e) } finally { busy.value = false }
}
const demo = (role) => { Object.assign(form, { email: `${role}@ijarplus.dz`, password: `${role}123` }); submit() }
</script>

<template>
  <div class="night">
    <span class="plate"><img :src="logo" alt="IJAR+" width="720" height="187" /></span>
    <p class="gold-text">{{ t('auth.types') }}</p>
    <form class="panel stack" @submit.prevent="submit">
      <h1>{{ t('auth.login') }}</h1>
      <div class="iconed"><Mail :size="21" class="lead" /><input v-model="form.email" type="email" autocomplete="username" required :placeholder="t('field.email')" :aria-label="t('field.email')" /></div>
      <PasswordInput v-model="form.password" autocomplete="current-password" :placeholder="t('field.password')" :aria-label="t('field.password')" />
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <button class="btn big" :disabled="busy">{{ t('auth.enter') }}</button>
      <div v-if="session.demoAccounts" class="demo"><p class="soft small">{{ t('auth.demo') }}</p>
        <div class="row"><button v-for="r in ['admin', 'owner', 'tenant']" :key="r" type="button" class="btn line compact" :disabled="busy" @click="demo(r)">{{ t(`role.${r}`) }}</button></div></div>
    </form>
    <p>{{ t('auth.noAccount') }} <RouterLink class="gold-text" :to="{ path: '/signup', query: route.query }"><strong>{{ t('auth.signup') }}</strong></RouterLink></p>
  </div>
</template>

<style scoped>
.night { min-height: calc(100dvh - 71px); display: grid; justify-items: center; align-content: center; gap: 16px; padding: 36px 16px; background: linear-gradient(var(--navy), var(--night)); color: #fff; text-align: center; }
.plate { background: #fff; border-radius: 20px; padding: 20px 30px; } .plate img { width: 200px; height: auto; }
.gold-text { color: #d9bc78; }
.panel { width: min(440px, 100%); padding: 28px 24px; background: #fff; color: var(--ink); border-radius: 22px; }
.panel h1 { font-size: 23px; } .big { min-height: 54px; }
.demo { border-top: 1px solid var(--line); padding-top: 14px; display: grid; gap: 10px; justify-items: center; }
@media (max-width: 860px) { .night { min-height: calc(100dvh - 121px); } }
</style>
