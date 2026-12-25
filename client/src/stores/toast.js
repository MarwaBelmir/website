import { reactive } from 'vue'
import { errorText } from '../api.js'

export const toast = reactive({ text: '', bad: false })
let timer
export function notify(text, bad = false) {
  Object.assign(toast, { text, bad })
  clearTimeout(timer)
  timer = setTimeout(() => { toast.text = '' }, 4500)
}
export const notifyError = (err) => { if (!err.code) console.error(err); notify(errorText(err), true) }
