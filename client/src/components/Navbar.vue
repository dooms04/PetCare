<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  PawPrint,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Search,
  ShieldCheck,
  Heart,
  Bell,
  CheckCheck,
} from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth.js';
import { apiRequest } from '../api.js';

const auth = useAuthStore();
const router = useRouter();
const mobileOpen = ref(false);
const notifOpen = ref(false);
const notifications = ref([]);
const unreadCount = ref(0);
let pollTimer = null;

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

async function loadNotifications() {
  if (!auth.isLoggedIn) {
    notifications.value = [];
    unreadCount.value = 0;
    return;
  }
  try {
    const data = await apiRequest('/notifications');
    notifications.value = data.notifications;
    unreadCount.value = data.unreadCount;
  } catch {
    // diamkan jika sesi berakhir
  }
}

async function openNotifItem(n) {
  if (!n.is_read) {
    await apiRequest(`/notifications/${n.id}/read`, { method: 'PATCH' }).catch(() => {});
    n.is_read = 1;
    unreadCount.value = Math.max(0, unreadCount.value - 1);
  }
  notifOpen.value = false;
  if (n.link_url) {
    router.push(n.link_url);
  }
}

async function markAllRead() {
  await apiRequest('/notifications/read-all', { method: 'POST' }).catch(() => {});
  notifications.value = notifications.value.map((n) => ({ ...n, is_read: 1 }));
  unreadCount.value = 0;
}

function handleLogout() {
  auth.logout();
  mobileOpen.value = false;
  notifOpen.value = false;
  router.push('/');
}

watch(
  () => auth.isLoggedIn,
  (loggedIn) => {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (loggedIn) {
      loadNotifications();
      pollTimer = setInterval(loadNotifications, 15000);
    } else {
      notifications.value = [];
      unreadCount.value = 0;
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer);
});
</script>

<template>
  <header class="sticky top-0 z-40 bg-[#FAF8F4]/90 backdrop-blur-md border-b border-stone-200/80">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex h-18 items-center justify-between">
        <RouterLink to="/" class="flex items-center gap-2.5 group">
          <div class="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
            <PawPrint class="w-5 h-5" />
          </div>
          <div class="leading-none">
            <div class="flex items-center gap-1.5">
              <span class="font-extrabold text-lg tracking-tight text-stone-900">PetCare</span>
              <span class="font-extrabold text-lg tracking-tight text-teal-700">Connect</span>
            </div>
            <span class="text-[11px] font-semibold text-stone-500">Perawatan Hewan Kota Tegal</span>
          </div>
        </RouterLink>

        <nav class="hidden md:flex items-center gap-1 text-sm font-semibold text-stone-600">
          <RouterLink
            to="/"
            class="px-3.5 py-2 rounded-full hover:bg-stone-200/60 hover:text-stone-900 transition"
            active-class="bg-teal-50 text-teal-800"
          >
            Beranda
          </RouterLink>
          <RouterLink
            to="/layanan"
            class="px-3.5 py-2 rounded-full flex items-center gap-1.5 hover:bg-stone-200/60 hover:text-stone-900 transition"
            active-class="bg-teal-50 text-teal-800"
          >
            <Search class="w-4 h-4" />
            Cari Layanan
          </RouterLink>
          <RouterLink
            v-if="!auth.isLoggedIn"
            to="/masuk?mode=register&role=mitra"
            class="px-3.5 py-2 rounded-full flex items-center gap-1.5 hover:bg-stone-200/60 hover:text-stone-900 transition"
          >
            <Heart class="w-4 h-4 text-amber-500" />
            Gabung Mitra
          </RouterLink>
          <RouterLink
            v-if="auth.isLoggedIn"
            :to="dashboardPath"
            class="px-3.5 py-2 rounded-full flex items-center gap-1.5 hover:bg-stone-200/60 hover:text-stone-900 transition"
            active-class="bg-teal-50 text-teal-800"
          >
            <ShieldCheck v-if="auth.role === 'admin'" class="w-4 h-4" />
            <LayoutDashboard v-else class="w-4 h-4" />
            {{ auth.role === 'admin' ? 'Panel Admin' : auth.role === 'mitra' ? 'Dasbor Mitra' : 'Dasbor Saya' }}
          </RouterLink>
        </nav>

        <div class="hidden md:flex items-center gap-3">
          <template v-if="auth.isLoggedIn">
            <!-- Web Notification Bell -->
            <div class="relative">
              <button
                @click="notifOpen = !notifOpen; if (notifOpen) loadNotifications()"
                class="relative p-2.5 rounded-full bg-white border border-stone-200 text-stone-700 hover:bg-teal-50 hover:text-teal-800 active:scale-95 transition cursor-pointer"
                aria-label="Notifikasi Web"
              >
                <Bell :class="['w-4 h-4', unreadCount > 0 ? 'animate-bell-wiggle text-teal-700' : '']" />
                <span
                  v-if="unreadCount > 0"
                  class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center animate-bounce"
                >
                  {{ unreadCount }}
                </span>
              </button>

              <Transition name="dropdown-pop">
              <div
                v-if="notifOpen"
                class="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden z-50"
              >
                <div class="px-4 py-3 bg-[#FAF8F4] border-b border-stone-200 flex items-center justify-between">
                  <span class="text-xs font-extrabold text-stone-900">Notifikasi Web Terbaru</span>
                  <button
                    v-if="unreadCount > 0"
                    @click="markAllRead"
                    class="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                  >
                    <CheckCheck class="w-3.5 h-3.5" /> Tandai semua dibaca
                  </button>
                </div>
                <div class="max-h-80 overflow-y-auto divide-y divide-stone-100">
                  <div v-if="notifications.length === 0" class="p-6 text-center text-xs text-stone-500">
                    Belum ada notifikasi baru.
                  </div>
                  <button
                    v-for="n in notifications"
                    :key="n.id"
                    @click="openNotifItem(n)"
                    :class="[
                      'w-full text-left px-4 py-3 hover:bg-teal-50/50 transition cursor-pointer',
                      !n.is_read ? 'bg-teal-50/30' : 'bg-white',
                    ]"
                  >
                    <div class="flex items-start justify-between gap-2">
                      <span class="text-xs font-extrabold text-stone-900">{{ n.title }}</span>
                      <span v-if="!n.is_read" class="w-2 h-2 rounded-full bg-teal-600 shrink-0 mt-1"></span>
                    </div>
                    <p class="text-[11px] text-stone-600 mt-0.5 leading-relaxed">{{ n.body }}</p>
                  </button>
                </div>
              </div>
              </Transition>
            </div>

            <div class="text-right leading-tight">
              <div class="text-sm font-bold text-stone-800">{{ auth.user?.name }}</div>
              <div class="text-xs text-teal-700 font-semibold">{{ roleLabel }}</div>
            </div>
            <button
              @click="handleLogout"
              class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold text-stone-700 bg-white border border-stone-200 hover:bg-stone-100 transition cursor-pointer"
            >
              <LogOut class="w-4 h-4" />
              Keluar
            </button>
          </template>
          <template v-else>
            <RouterLink
              to="/masuk"
              class="px-4 py-2 rounded-full text-sm font-bold text-stone-700 hover:bg-stone-200/60 transition"
            >
              Masuk
            </RouterLink>
            <RouterLink
              to="/masuk?mode=register"
              class="px-5 py-2.5 rounded-full text-sm font-bold text-white bg-teal-700 hover:bg-teal-800 shadow-sm transition"
            >
              Daftar Gratis
            </RouterLink>
          </template>
        </div>

        <div class="md:hidden flex items-center gap-2">
          <button
            v-if="auth.isLoggedIn"
            @click="notifOpen = !notifOpen; if (notifOpen) loadNotifications()"
            class="relative p-2 rounded-xl text-stone-700 hover:bg-stone-200/60"
          >
            <Bell class="w-5 h-5" />
            <span
              v-if="unreadCount > 0"
              class="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center"
            >
              {{ unreadCount }}
            </span>
          </button>
          <button
            @click="mobileOpen = !mobileOpen"
            class="p-2 rounded-xl text-stone-700 hover:bg-stone-200/60"
            aria-label="Menu"
          >
            <X v-if="mobileOpen" class="w-6 h-6" />
            <Menu v-else class="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Notification Panel -->
    <div v-if="notifOpen" class="md:hidden border-t border-stone-200 bg-white px-4 py-3 max-h-72 overflow-y-auto">
      <div class="flex items-center justify-between mb-2">
        <span class="text-xs font-extrabold text-stone-900">Notifikasi Web</span>
        <button v-if="unreadCount > 0" @click="markAllRead" class="text-[11px] font-bold text-teal-700">
          Tandai dibaca
        </button>
      </div>
      <div v-if="notifications.length === 0" class="text-xs text-stone-500 py-3">Belum ada notifikasi.</div>
      <button
        v-for="n in notifications"
        :key="n.id"
        @click="openNotifItem(n)"
        class="w-full text-left py-2 border-b border-stone-100 last:border-0"
      >
        <div class="text-xs font-bold text-stone-900">{{ n.title }}</div>
        <div class="text-[11px] text-stone-600">{{ n.body }}</div>
      </button>
    </div>

    <div v-if="mobileOpen" class="md:hidden border-t border-stone-200 bg-white px-4 py-3 space-y-2">
      <RouterLink @click="mobileOpen = false" to="/" class="block py-2 text-sm font-semibold text-stone-700">
        Beranda
      </RouterLink>
      <RouterLink @click="mobileOpen = false" to="/layanan" class="block py-2 text-sm font-semibold text-stone-700">
        Cari Layanan
      </RouterLink>
      <template v-if="auth.isLoggedIn">
        <RouterLink @click="mobileOpen = false" :to="dashboardPath" class="block py-2 text-sm font-bold text-teal-700">
          {{ auth.role === 'admin' ? 'Panel Admin' : auth.role === 'mitra' ? 'Dasbor Mitra' : 'Dasbor Saya' }} ({{ auth.user?.name }})
        </RouterLink>
        <button @click="handleLogout" class="w-full text-left py-2 text-sm font-bold text-rose-600">
          Keluar
        </button>
      </template>
      <template v-else>
        <div class="pt-2 flex gap-2">
          <RouterLink @click="mobileOpen = false" to="/masuk" class="flex-1 text-center py-2.5 rounded-full border border-stone-300 text-sm font-bold text-stone-700">
            Masuk
          </RouterLink>
          <RouterLink @click="mobileOpen = false" to="/masuk?mode=register" class="flex-1 text-center py-2.5 rounded-full bg-teal-700 text-sm font-bold text-white">
            Daftar Gratis
          </RouterLink>
        </div>
      </template>
    </div>
  </header>
</template>
