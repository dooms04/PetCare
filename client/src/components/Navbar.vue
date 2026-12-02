<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { PawPrint, Menu, X, LogOut, LayoutDashboard, Search, ShieldCheck } from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();
const router = useRouter();
const mobileOpen = ref(false);

const dashboardPath = computed(() => {
  if (auth.role === 'pemilik') return '/dashboard';
  if (auth.role === 'mitra') return '/mitra-panel';
  if (auth.role === 'admin') return '/admin';
  return '/masuk';
});

const roleLabel = computed(() => {
  if (auth.role === 'pemilik') return 'Pemilik Hewan';
  if (auth.role === 'mitra') return 'Mitra Layanan';
  if (auth.role === 'admin') return 'Admin Platform';
  return '';
});

function handleLogout() {
  auth.logout();
  mobileOpen.value = false;
  router.push('/');
}
</script>

<template>
  <header class="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex h-16 items-center justify-between">
        <RouterLink to="/" class="flex items-center gap-2.5 group">
          <div class="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm group-hover:bg-teal-700 transition">
            <PawPrint class="w-5 h-5" />
          </div>
          <div>
            <span class="font-extrabold text-lg tracking-tight text-slate-900">PetCare</span>
            <span class="font-extrabold text-lg tracking-tight text-teal-600">Connect</span>
            <span class="hidden sm:inline-block ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-100">
              Kota Tegal
            </span>
          </div>
        </RouterLink>

        <nav class="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <RouterLink to="/" class="hover:text-teal-700 transition" active-class="text-teal-700 font-semibold">
            Beranda
          </RouterLink>
          <RouterLink to="/layanan" class="flex items-center gap-1.5 hover:text-teal-700 transition" active-class="text-teal-700 font-semibold">
            <Search class="w-4 h-4" />
            Cari Layanan
          </RouterLink>
          <template v-if="auth.isLoggedIn">
            <RouterLink
              :to="dashboardPath"
              class="flex items-center gap-1.5 hover:text-teal-700 transition"
              active-class="text-teal-700 font-semibold"
            >
              <ShieldCheck v-if="auth.role === 'admin'" class="w-4 h-4" />
              <LayoutDashboard v-else class="w-4 h-4" />
              {{ auth.role === 'admin' ? 'Panel Admin' : auth.role === 'mitra' ? 'Dasbor Mitra' : 'Dasbor Saya' }}
            </RouterLink>
          </template>
        </nav>

        <div class="hidden md:flex items-center gap-3">
          <template v-if="auth.isLoggedIn">
            <div class="text-right leading-tight">
              <div class="text-sm font-semibold text-slate-800">{{ auth.user?.name }}</div>
              <div class="text-xs text-teal-700 font-medium">{{ roleLabel }}</div>
            </div>
            <button
              @click="handleLogout"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
            >
              <LogOut class="w-4 h-4" />
              Keluar
            </button>
          </template>
          <template v-else>
            <RouterLink
              to="/masuk"
              class="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              Masuk
            </RouterLink>
            <RouterLink
              to="/masuk?mode=register"
              class="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 shadow-sm transition"
            >
              Daftar Gratis
            </RouterLink>
          </template>
        </div>

        <button
          @click="mobileOpen = !mobileOpen"
          class="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Menu"
        >
          <X v-if="mobileOpen" class="w-6 h-6" />
          <Menu v-else class="w-6 h-6" />
        </button>
      </div>
    </div>

    <div v-if="mobileOpen" class="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
      <RouterLink @click="mobileOpen = false" to="/" class="block py-2 text-sm font-medium text-slate-700">
        Beranda
      </RouterLink>
      <RouterLink @click="mobileOpen = false" to="/layanan" class="block py-2 text-sm font-medium text-slate-700">
        Cari Layanan
      </RouterLink>
      <template v-if="auth.isLoggedIn">
        <RouterLink @click="mobileOpen = false" :to="dashboardPath" class="block py-2 text-sm font-semibold text-teal-700">
          {{ auth.role === 'admin' ? 'Panel Admin' : auth.role === 'mitra' ? 'Dasbor Mitra' : 'Dasbor Saya' }} ({{ auth.user?.name }})
        </RouterLink>
        <button @click="handleLogout" class="w-full text-left py-2 text-sm font-semibold text-rose-600">
          Keluar
        </button>
      </template>
      <template v-else>
        <div class="pt-2 flex gap-2">
          <RouterLink @click="mobileOpen = false" to="/masuk" class="flex-1 text-center py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700">
            Masuk
          </RouterLink>
          <RouterLink @click="mobileOpen = false" to="/masuk?mode=register" class="flex-1 text-center py-2 rounded-xl bg-teal-600 text-sm font-semibold text-white">
            Daftar
          </RouterLink>
        </div>
      </template>
    </div>
  </header>
</template>
