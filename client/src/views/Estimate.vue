<script setup>
import { ChartLine } from 'lucide-vue-next'
import { reactive, ref } from 'vue'
import { api, errorText } from '../api.js'
import { CONDITIONS, MODEL_DISTRICTS, MODEL_TYPES } from '../data.js'
import { money, t, tv } from '../i18n.js'

const f = reactive({ type: 'شقة', neighborhood: MODEL_DISTRICTS[0], area: '', bedrooms: 3, condition: 'جيدة', furnished: false })
const result = ref(null), error = ref(''), busy = ref(false)
api('/ai/wake', { method: 'POST' }).catch(() => {})

async function predict() {
  busy.value = true
  error.value = ''
  result.value = null
  try { result.value = { ...(await api('/ai/predict', { method: 'POST', body: { ...f, daira: 'بشار' } })), type: f.type } } catch (e) { error.value = errorText(e) } finally { busy.value = false }
}
</script>

<template>
  <div class="wrap page narrow stack">
    <div><h1>{{ t('estimate.title') }}</h1><p class="soft">{{ t('estimate.lead') }}</p></div>
    <form class="card stack" @submit.prevent="predict">
      <fieldset :disabled="busy" class="cols">
        <label class="field"><span>{{ t('field.type') }}</span><select v-model="f.type"><option v-for="x in MODEL_TYPES" :key="x" :value="x">{{ tv(x) }}</option></select></label>
        <label class="field"><span>{{ t('field.neighborhood') }}</span><select v-model="f.neighborhood"><option v-for="x in MODEL_DISTRICTS" :key="x" :value="x">{{ tv(x) }}</option></select></label>
        <label class="field"><span>{{ t('field.area') }}</span><input v-model="f.area" inputmode="decimal" required /></label>
        <label class="field"><span>{{ t('field.bedrooms') }}</span><input v-model="f.bedrooms" type="number" min="0" max="50" required /></label>
        <label class="field"><span>{{ t('field.condition') }}</span><select v-model="f.condition"><option v-for="x in CONDITIONS" :key="x" :value="x">{{ tv(x) }}</option></select></label>
        <label class="field"><span>{{ t('field.furnished') }}</span><select v-model="f.furnished"><option :value="false">{{ t('no') }}</option><option :value="true">{{ t('yes') }}</option></select></label>
      </fieldset>
      <p class="soft small">{{ t('estimate.range') }}</p>
      <button class="btn gold" :disabled="busy"><ChartLine /> {{ t('form.predict') }}</button>
      <p v-if="busy" class="soft small" role="status">{{ t('form.predicting') }}</p>
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
    </form>
    <section v-if="result" class="result" role="status">
      <h2>{{ t('estimate.result') }}</h2>
      <p class="big"><bdi>{{ money(result.price) }}</bdi></p>
      <dl><div v-for="k in ['low', 'high']" :key="k"><dt>{{ t(`estimate.${k}`) }}</dt><dd><bdi>{{ money(result[k]) }}</bdi></dd></div></dl>
      <p class="small">{{ result.source === 'model' ? t('form.fromModel') : t('form.fromLocal', { n: result.count }) }}</p>
      <RouterLink class="btn gold" :to="{ path: '/properties', query: { type: result.type } }">{{ t('estimate.browse') }}</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.result { display: grid; justify-items: center; gap: 12px; padding: 30px 20px; text-align: center; border-radius: 18px; background: var(--navy); color: #fff; }
h2 { font-size: 18px; font-weight: 500; } .big { font-size: clamp(34px, 7vw, 50px); font-weight: 700; line-height: 1.2; }
dl { display: flex; gap: 48px; } dt { font-size: 14px; color: #ccd4e0; } dd { font-size: 19px; font-weight: 600; }
</style>
