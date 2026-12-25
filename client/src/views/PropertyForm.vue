<script setup>
import { ChartLine, ImagePlus, Sparkles, X } from 'lucide-vue-next'
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, errorText } from '../api.js'
import Confirm from '../components/Confirm.vue'
import { CONDITIONS, DAIRAS, TYPES } from '../data.js'
import { money, t, tv } from '../i18n.js'
import { useSession } from '../stores/session.js'
import { notify, notifyError } from '../stores/toast.js'

const route = useRoute(), router = useRouter(), session = useSession()
const id = route.params.id
const f = reactive({ title: '', type: 'شقة', daira: 'بشار', neighborhood: '', locationUrl: '', price: '', area: '', bedrooms: 3, bathrooms: 1,
  condition: 'جيدة', furnished: false, description: '', phone: session.user.phone ?? '', images: [] })
const ready = ref(!id), error = ref(''), saving = ref(false), uploading = ref(false)
const predicting = ref(false), estimate = ref(null), writing = ref(false), replacing = ref('')
api('/ai/wake', { method: 'POST' }).catch(() => {})
const home = computed(() => ['شقة', 'منزل', 'فيلا'].includes(f.type))
const basics = computed(() => f.neighborhood.trim() && f.area)

if (id) api(`/properties/${id}`).then(({ property: p }) => {
  for (const k of Object.keys(f)) f[k] = p[k] ?? ''
  ready.value = true
}).catch((e) => { error.value = errorText(e) })

const facts = () => ({ type: f.type, daira: f.daira, neighborhood: f.neighborhood, area: f.area, bedrooms: f.bedrooms, condition: f.condition, furnished: f.furnished, price: f.price || 0 })
async function predict() {
  predicting.value = true
  estimate.value = null
  try { estimate.value = await api('/ai/predict', { method: 'POST', body: facts() }) } catch (e) { notifyError(e) } finally { predicting.value = false }
}
async function write() {
  writing.value = true
  try {
    const { description } = await api('/ai/describe', { method: 'POST', body: facts() })
    if (f.description.trim()) replacing.value = description
    else f.description = description
  } catch (e) { notifyError(e) } finally { writing.value = false }
}
async function upload(event) {
  const files = [...event.target.files]
  event.target.value = ''
  if (!files.length) return
  if (files.length + f.images.length > 6) return notifyError({ code: 'too_many_images' })
  const body = new FormData()
  files.forEach((x) => body.append('images', x))
  uploading.value = true
  try { f.images.push(...(await api('/uploads', { method: 'POST', body })).urls) } catch (e) { notifyError(e) } finally { uploading.value = false }
}
async function save() {
  saving.value = true
  error.value = ''
  try {
    const { property } = await api(id ? `/properties/${id}` : '/properties', { method: id ? 'PUT' : 'POST', body: { ...f, bedrooms: home.value ? f.bedrooms : Number(f.bedrooms) || 0 } })
    notify(t(id ? 'form.saved' : 'form.published'))
    router.push(`/properties/${property.id}`)
  } catch (e) { error.value = errorText(e) } finally { saving.value = false }
}
</script>

<template>
  <div class="wrap page narrow">
    <div class="head"><h1>{{ t(id ? 'form.edit' : 'form.new') }}</h1></div>
    <p v-if="!ready" :class="error ? 'alert' : 'soft'">{{ error || t('loading') }}</p>
    <form v-else class="stack form" @submit.prevent="save">
      <section class="card stack"><h2>{{ t('form.about') }}</h2>
        <label class="field"><span>{{ t('field.title') }}</span><input v-model="f.title" required maxlength="255" :placeholder="t('form.titleExample')" /></label>
        <fieldset><legend>{{ t('field.type') }}</legend><div class="chips"><button v-for="x in TYPES" :key="x" type="button" class="chip" :class="{ on: f.type === x }" :aria-pressed="f.type === x" @click="f.type = x">{{ tv(x) }}</button></div></fieldset>
        <div class="cols">
          <label class="field"><span>{{ t('field.area') }}</span><input v-model="f.area" inputmode="decimal" required /></label>
          <label class="field"><span>{{ t('field.bedrooms') }}</span><input v-model="f.bedrooms" type="number" min="0" max="50" required /></label>
          <label class="field"><span>{{ t('field.bathrooms') }}</span><input v-model="f.bathrooms" type="number" min="0" max="50" required /></label>
          <label class="field"><span>{{ t('field.condition') }}</span><select v-model="f.condition"><option v-for="c in CONDITIONS" :key="c" :value="c">{{ tv(c) }}</option></select></label>
          <label class="field"><span>{{ t('field.furnished') }}</span><select v-model="f.furnished"><option :value="false">{{ t('no') }}</option><option :value="true">{{ t('yes') }}</option></select></label></div></section>

      <section class="card stack"><h2>{{ t('form.where') }}</h2>
        <div class="cols"><label class="field"><span>{{ t('field.daira') }}</span><select v-model="f.daira"><option v-for="(_, d) in DAIRAS" :key="d" :value="d">{{ tv(d) }}</option></select></label>
          <label class="field"><span>{{ t('field.neighborhood') }}</span><input v-model="f.neighborhood" list="hoods" required maxlength="150" /><datalist id="hoods"><option v-for="n in DAIRAS[f.daira]" :key="n" :value="n">{{ tv(n) }}</option></datalist></label></div>
        <label class="field"><span>{{ t('field.locationUrl') }}</span><input v-model="f.locationUrl" type="url" dir="ltr" maxlength="500" /></label></section>

      <section class="card stack"><h2>{{ t('form.price') }}</h2>
        <div class="cols"><label class="field"><span>{{ t('field.price') }}</span><input v-model="f.price" inputmode="numeric" required /><small class="soft">{{ t('form.priceHint') }}</small></label>
          <label class="field"><span>{{ t('field.phone') }}</span><input v-model="f.phone" type="tel" required /></label></div>
        <div class="row"><button type="button" class="btn line" :disabled="predicting || !basics" @click="predict"><ChartLine /> {{ t('form.predict') }}</button>
          <span v-if="!basics || predicting" class="soft small" role="status">{{ t(predicting ? 'form.predicting' : 'form.needBasics') }}</span></div>
        <div v-if="estimate" class="estimate" role="status"><p>{{ estimate.source === 'model' ? t('form.fromModel') : t('form.fromLocal', { n: estimate.count }) }}</p>
          <p class="price"><bdi>{{ money(estimate.price) }}</bdi></p><p class="small">{{ t('form.range', { a: money(estimate.low), b: money(estimate.high) }) }}</p>
          <button type="button" class="btn compact" @click="f.price = estimate.price">{{ t('form.use') }}</button></div></section>

      <section class="card stack"><div class="head flat"><h2>{{ t('field.description') }}</h2>
          <button type="button" class="btn line compact" :disabled="writing || !basics" @click="write"><Sparkles /> {{ t(writing ? 'form.smartBusy' : 'form.smart') }}</button></div>
        <textarea v-model="f.description" rows="6" maxlength="5000" :dir="f.description ? 'auto' : null" :aria-label="t('field.description')" /></section>

      <section class="card stack"><h2>{{ t('field.images') }}</h2><p class="soft small">{{ t('form.photoHint') }}</p>
        <div class="photos"><div v-for="(src, i) in f.images" :key="src" class="shot"><img :src="src" alt="" referrerpolicy="no-referrer" /><button type="button" :aria-label="t('form.removePhoto', { n: i + 1 })" @click="f.images.splice(i, 1)"><X :size="18" /></button></div>
          <label v-if="f.images.length < 6" class="add"><input type="file" class="sr" multiple accept="image/jpeg,image/png,image/webp" :disabled="uploading" @change="upload" /><ImagePlus :size="26" />{{ t(uploading ? 'form.uploading' : 'form.addPhotos') }}</label></div></section>

      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <button class="btn gold big" :disabled="saving || uploading">{{ t(id ? 'form.save' : 'form.publish') }}</button>
    </form>
    <Confirm v-if="replacing" :text="t('form.replaceText')" :action="t('form.smart')" @close="replacing = ''" @yes="f.description = replacing; replacing = ''" />
  </div>
</template>

<style scoped>
.form { gap: 20px; } h2 { font-size: 19px; } legend { margin-bottom: 8px; padding: 0; } .flat { margin: 0; } .big { min-height: 54px; }
.estimate { display: grid; justify-items: start; gap: 4px; padding: 16px 18px; background: var(--sand); border-radius: 12px; } .estimate .price { font-size: 26px; }
.photos { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 12px; }
.shot { position: relative; aspect-ratio: 4/3; border-radius: 12px; overflow: hidden; background: var(--sand); } .shot img { width: 100%; height: 100%; object-fit: cover; }
.shot button { position: absolute; top: 4px; inset-inline-end: 4px; width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%; background: rgb(15 26 43 / .85); color: #fff; }
.add { aspect-ratio: 4/3; display: grid; place-content: center; justify-items: center; gap: 6px; border: 2px dashed #cfc6b3; border-radius: 12px; cursor: pointer; font-size: 14px; } .add:hover, .add:focus-within { border-color: var(--navy); }
</style>
