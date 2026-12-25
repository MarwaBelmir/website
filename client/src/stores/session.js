import { defineStore } from 'pinia'
import { api } from '../api.js'

export const useSession = defineStore('session', {
  state: () => ({ user: null, unread: 0, demoAccounts: false }),
  getters: { canPost: (s) => ['owner', 'admin'].includes(s.user?.role) },
  actions: {
    async load() {
      const [me, config] = await Promise.allSettled([api('/auth/me'), api('/config')])
      this.user = me.value?.user ?? null
      this.demoAccounts = config.value?.demoAccounts ?? false
      this.refreshUnread()
    },
    async enter(path, body) {
      this.user = (await api(`/auth/${path}`, { method: 'POST', body })).user
      this.refreshUnread()
    },
    async logout() {
      await api('/auth/logout', { method: 'POST' })
      this.user = null
      this.unread = 0
    },
    async refreshUnread() {
      if (!this.user) return
      try { this.unread = (await api('/messages/unread')).count } catch (e) { if (e.status === 401) this.user = null }
    },
  },
})
