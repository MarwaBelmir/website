import { createRouter, createWebHistory } from 'vue-router'
import { useSession } from './stores/session.js'
import Home from './views/Home.vue'

const posting = { roles: ['owner', 'admin'] }
export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? undefined : { top: 0 }),
  routes: [
    { path: '/', component: Home },
    { path: '/properties', component: () => import('./views/Search.vue') },
    { path: '/properties/new', component: () => import('./views/PropertyForm.vue'), meta: posting },
    { path: '/properties/:id', component: () => import('./views/Property.vue') },
    { path: '/properties/:id/edit', component: () => import('./views/PropertyForm.vue'), meta: posting },
    { path: '/assistant', component: () => import('./views/Assistant.vue') },
    { path: '/estimate', component: () => import('./views/Estimate.vue') },
    { path: '/login', component: () => import('./views/Login.vue'), meta: { guest: true } },
    { path: '/signup', component: () => import('./views/Signup.vue'), meta: { guest: true } },
    { path: '/favorites', component: () => import('./views/Favorites.vue'), meta: { roles: [] } },
    { path: '/bookings', component: () => import('./views/Bookings.vue'), meta: { roles: [] } },
    { path: '/messages/:id?', component: () => import('./views/Messages.vue'), meta: { roles: [] } },
    { path: '/settings', component: () => import('./views/Settings.vue'), meta: { roles: [] } },
    { path: '/my-listings', component: () => import('./views/MyListings.vue'), meta: posting },
    { path: '/admin', component: () => import('./views/Admin.vue'), meta: { roles: ['admin'] } },
    { path: '/:path(.*)*', component: () => import('./views/NotFound.vue') },
  ],
})

router.beforeEach((to) => {
  const { user } = useSession()
  if (to.meta.guest && user) return '/'
  if (!to.meta.roles) return
  if (!user) return { path: '/login', query: { next: to.fullPath } }
  if (to.meta.roles.length && !to.meta.roles.includes(user.role)) return '/'
})
