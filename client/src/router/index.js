import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';

import HomeView from '../views/HomeView.vue';
import SearchView from '../views/SearchView.vue';
import PartnerDetailView from '../views/PartnerDetailView.vue';
import AuthView from '../views/AuthView.vue';
import OwnerDashboardView from '../views/OwnerDashboardView.vue';
import PartnerDashboardView from '../views/PartnerDashboardView.vue';
import AdminDashboardView from '../views/AdminDashboardView.vue';
import BookingConfirmView from '../views/BookingConfirmView.vue';

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior() {
    return { top: 0 };
  },
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/layanan', name: 'search', component: SearchView },
    { path: '/mitra/:id', name: 'partner-detail', component: PartnerDetailView },
    { path: '/masuk', name: 'auth', component: AuthView },
    {
      path: '/dashboard',
      name: 'owner-dashboard',
      component: OwnerDashboardView,
      meta: { requiresAuth: true, role: 'pemilik' },
    },
    {
      path: '/mitra-panel',
      name: 'partner-dashboard',
      component: PartnerDashboardView,
      meta: { requiresAuth: true, role: 'mitra' },
    },
    {
      path: '/admin',
      name: 'admin-dashboard',
      component: AdminDashboardView,
      meta: { requiresAuth: true, role: 'admin' },
    },
    {
      path: '/konfirmasi/:code',
      name: 'booking-confirm',
      component: BookingConfirmView,
    },
  ],
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { name: 'auth', query: { redirect: to.fullPath } };
  }
  if (to.meta.role && auth.role !== to.meta.role) {
    if (auth.role === 'pemilik') return { name: 'owner-dashboard' };
    if (auth.role === 'mitra') return { name: 'partner-dashboard' };
    if (auth.role === 'admin') return { name: 'admin-dashboard' };
    return { name: 'home' };
  }
  return true;
});

export default router;
