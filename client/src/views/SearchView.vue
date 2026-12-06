<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Search,
  MapPin,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Calendar,
  Stethoscope,
  Scissors,
  Home,
  SlidersHorizontal,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-vue-next';
import { apiRequest, formatRupiah, CATEGORY_LABELS, TEGAL_AREAS } from '../api.js';

const route = useRoute();
const router = useRouter();

const category = ref(route.query.category || 'semua');
const area = ref(route.query.area || 'semua');
const date = ref(route.query.date || new Date().toISOString().slice(0, 10));
const keyword = ref(route.query.q || '');
const sortBy = ref('rekomendasi');

const partners = ref([]);
const loading = ref(true);
const error = ref('');

const CATEGORY_TABS = [
  { id: 'semua', label: 'Semua Layanan', icon: Sparkles },
  { id: 'klinik', label: 'Klinik & Dokter Hewan', icon: Stethoscope },
  { id: 'grooming', label: 'Jasa Grooming', icon: Scissors },
  { id: 'penitipan', label: 'Penitipan Hewan', icon: Home },
];

const CATEGORY_IMAGES = {
  klinik: 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=900&q=80',
  grooming: '/images/service-grooming.jpg',
  penitipan: '/images/service-penitipan.jpg',
};

const hasActiveFilter = computed(
  () => category.value !== 'semua' || area.value !== 'semua' || keyword.value.trim() !== ''
);

const sortedPartners = computed(() => {
  const list = [...partners.value];
  if (sortBy.value === 'termurah') {
    list.sort((a, b) => (a.min_price || 0) - (b.min_price || 0));
  } else if (sortBy.value === 'slot') {
    const sumSlots = (p) => (p.slots || []).reduce((acc, s) => acc + s.remaining_capacity, 0);
    list.sort((a, b) => sumSlots(b) - sumSlots(a));
  }
  return list;
});

function getPartnerImage(cat) {
  return CATEGORY_IMAGES[cat] || '/images/service-grooming.jpg';
}

function onImgError(e) {
  e.target.src = '/images/service-penitipan.jpg';
}

function totalRemainingSlots(p) {
  return (p.slots || []).reduce((acc, s) => acc + s.remaining_capacity, 0);
}

async function loadPartners() {
  loading.value = true;
  error.value = '';
  try {
    const params = new URLSearchParams();
    if (category.value) params.set('category', category.value);
    if (area.value) params.set('area', area.value);
    if (date.value) params.set('date', date.value);
    if (keyword.value) params.set('q', keyword.value);

    const data = await apiRequest(`/partners?${params.toString()}`);
    partners.value = data.partners;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

function selectCategory(catId) {
  category.value = catId;
  applyFilter();
}

function resetFilters() {
  category.value = 'semua';
  area.value = 'semua';
  keyword.value = '';
  date.value = new Date().toISOString().slice(0, 10);
  sortBy.value = 'rekomendasi';
  applyFilter();
}

function applyFilter() {
  router.replace({
    query: {
      category: category.value,
      area: area.value,
      date: date.value,
      ...(keyword.value ? { q: keyword.value } : {}),
    },
  });
  loadPartners();
}

onMounted(loadPartners);
watch(
  () => route.query,
  () => {
    category.value = route.query.category || 'semua';
    area.value = route.query.area || 'semua';
    date.value = route.query.date || new Date().toISOString().slice(0, 10);
    keyword.value = route.query.q || '';
    loadPartners();
  }
);
</script>

<template>
  <div class="bg-[#FAF8F4] min-h-screen text-stone-900 pb-16">
    <!-- Top Warm Header -->
    <section class="relative overflow-hidden border-b border-stone-200/80 bg-gradient-to-b from-teal-50/70 via-[#FAF8F4] to-[#FAF8F4] pt-8 pb-8">
      <div class="pointer-events-none absolute -top-20 right-0 w-72 h-72 rounded-full bg-teal-200/30 blur-3xl"></div>
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-teal-200/80 text-teal-800 text-xs font-bold mb-3 shadow-xs">
              <ShieldCheck class="w-3.5 h-3.5 text-emerald-600" />
              Hanya Mitra Terverifikasi SIP / NIB · Kota Tegal & Sekitarnya
            </div>
            <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900">
              Cari Layanan Perawatan Hewan
            </h1>
            <p class="text-sm sm:text-base text-stone-600 mt-1.5 max-w-2xl">
              Bandingkan jadwal praktik dokter hewan, paket grooming, dan sisa kapasitas kandang penitipan secara langsung tanpa ribet chat.
            </p>
          </div>
          <div class="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white border border-stone-200 text-xs font-bold text-stone-700 self-start md:self-auto shadow-xs">
            <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
            {{ partners.length }} Mitra Terverifikasi Ditemukan
          </div>
        </div>

        <!-- Category Pill Tabs -->
        <div class="mt-6 flex flex-wrap gap-2">
          <button
            v-for="tab in CATEGORY_TABS"
            :key="tab.id"
            type="button"
            @click="selectCategory(tab.id)"
            :class="[
              'inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold active:scale-95 transition cursor-pointer',
              category === tab.id
                ? 'bg-teal-700 text-white shadow-sm'
                : 'bg-white text-stone-700 border border-stone-200 hover:border-teal-300 hover:text-teal-800',
            ]"
          >
            <component :is="tab.icon" class="w-4 h-4" />
            {{ tab.label }}
          </button>
        </div>

        <!-- Filter Dock (F-06) -->
        <form
          @submit.prevent="applyFilter"
          class="mt-5 bg-white p-4 sm:p-5 rounded-3xl border border-stone-200/90 shadow-md shadow-stone-900/5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
        >
          <div class="lg:col-span-3">
            <label class="block text-xs font-bold text-stone-500 mb-1.5">Wilayah Tegal</label>
            <select
              v-model="area"
              class="w-full rounded-2xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-sm font-semibold text-stone-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="semua">Semua Wilayah Tegal</option>
              <option v-for="w in TEGAL_AREAS" :key="w" :value="w">{{ w }}</option>
            </select>
          </div>

          <div class="lg:col-span-3">
            <label class="block text-xs font-bold text-stone-500 mb-1.5">Tanggal Kunjungan</label>
            <input
              v-model="date"
              type="date"
              class="w-full rounded-2xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-sm font-semibold text-stone-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div class="lg:col-span-3">
            <label class="block text-xs font-bold text-stone-500 mb-1.5">Cari Nama / Alamat</label>
            <div class="relative">
              <Search class="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                v-model="keyword"
                type="text"
                placeholder="Klinik, grooming, Jl..."
                class="w-full rounded-2xl border border-stone-200 bg-stone-50/70 pl-10 pr-3.5 py-2.5 text-sm font-medium text-stone-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div class="lg:col-span-3 flex gap-2">
            <button
              type="submit"
              class="flex-1 inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 text-white font-extrabold py-2.5 px-4 rounded-2xl text-sm shadow-xs transition cursor-pointer"
            >
              <Search class="w-4 h-4" />
              Terapkan
            </button>
            <button
              v-if="hasActiveFilter"
              type="button"
              @click="resetFilters"
              title="Reset Filter"
              class="inline-flex items-center justify-center px-3.5 py-2.5 rounded-2xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 transition cursor-pointer"
            >
              <RotateCcw class="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </section>

    <!-- Results Section -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
      <!-- Toolbar Sort -->
      <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div class="text-sm text-stone-600">
          Menampilkan jadwal tersedia untuk tanggal <strong class="text-stone-900">{{ date }}</strong>
        </div>
        <div class="inline-flex items-center gap-2 text-xs font-semibold text-stone-600">
          <SlidersHorizontal class="w-3.5 h-3.5 text-teal-700" />
          <span>Urutkan:</span>
          <select
            v-model="sortBy"
            class="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="rekomendasi">Rekomendasi</option>
            <option value="termurah">Harga Terendah</option>
            <option value="slot">Slot Tersedia Terbanyak</option>
          </select>
        </div>
      </div>

      <!-- Loading Skeleton -->
      <div v-if="loading" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div v-for="n in 2" :key="n" class="bg-white rounded-3xl border border-stone-200 overflow-hidden animate-pulse">
          <div class="h-52 bg-stone-200"></div>
          <div class="p-6 space-y-3">
            <div class="h-5 bg-stone-200 rounded w-2/3"></div>
            <div class="h-3 bg-stone-100 rounded w-1/2"></div>
            <div class="h-16 bg-stone-100 rounded-2xl"></div>
          </div>
        </div>
      </div>

      <!-- Error -->
      <div v-else-if="error" class="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
        {{ error }}
      </div>

      <!-- Empty State -->
      <div v-else-if="sortedPartners.length === 0" class="bg-white rounded-3xl border border-stone-200 p-12 text-center shadow-xs">
        <div class="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto mb-4">
          <Search class="w-7 h-7" />
        </div>
        <h2 class="text-lg font-extrabold text-stone-900">Belum ada mitra yang cocok dengan filter Anda</h2>
        <p class="text-sm text-stone-500 mt-1 max-w-md mx-auto">
          Coba perluas pilihan wilayah di Kota Tegal atau pilih kategori "Semua Layanan" untuk melihat mitra terverifikasi lainnya.
        </p>
        <button
          type="button"
          @click="resetFilters"
          class="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition cursor-pointer"
        >
          <RotateCcw class="w-4 h-4" />
          Tampilkan Semua Mitra
        </button>
      </div>

      <!-- Partner Cards Grid -->
      <div v-else v-auto-animate class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article
          v-for="p in sortedPartners"
          :key="p.id"
          class="group bg-white rounded-3xl border border-stone-200/90 overflow-hidden shadow-xs hover:shadow-xl hover:border-teal-300 transition duration-300 flex flex-col justify-between"
        >
          <div>
            <!-- Photo Banner -->
            <div class="relative h-52 overflow-hidden bg-stone-200">
              <img
                :src="getPartnerImage(p.category)"
                @error="onImgError"
                :alt="p.business_name"
                class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-stone-950/75 via-stone-900/20 to-transparent"></div>

              <div class="absolute top-3.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-extrabold px-3 py-1 rounded-full bg-white/95 backdrop-blur text-teal-800 shadow-xs">
                  {{ CATEGORY_LABELS[p.category] }}
                </span>
                <span
                  v-if="p.category === 'penitipan'"
                  class="text-xs font-extrabold px-3 py-1 rounded-full bg-indigo-600/95 text-white shadow-xs"
                >
                  Kapasitas {{ p.cage_capacity }} Kandang
                </span>
                <span
                  v-else
                  class="text-xs font-bold px-3 py-1 rounded-full bg-stone-900/75 backdrop-blur text-white"
                >
                  {{ totalRemainingSlots(p) }} slot tersisa
                </span>
              </div>

              <div class="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                <div>
                  <span class="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 mb-1">
                    <CheckCircle2 class="w-3.5 h-3.5" />
                    Izin Terverifikasi · {{ p.license_number }}
                  </span>
                  <h2 class="text-xl font-extrabold text-white leading-tight">{{ p.business_name }}</h2>
                </div>
                <span
                  v-if="p.review_count > 0"
                  class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-stone-900 text-xs font-extrabold shrink-0"
                >
                  <Star class="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  {{ p.avg_rating }} ({{ p.review_count }})
                </span>
              </div>
            </div>

            <!-- Body -->
            <div class="p-6">
              <div class="flex flex-wrap gap-y-1.5 gap-x-4 text-xs text-stone-600">
                <span class="inline-flex items-center gap-1.5">
                  <MapPin class="w-3.5 h-3.5 text-teal-700 shrink-0" />
                  <strong class="text-stone-800">{{ p.area }}</strong> — {{ p.address }}
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <Clock class="w-3.5 h-3.5 text-teal-700 shrink-0" />
                  {{ p.operating_hours }}
                </span>
              </div>

              <p class="text-sm text-stone-600 mt-3 leading-relaxed line-clamp-2">
                {{ p.description }}
              </p>

              <!-- Daftar Layanan & Harga -->
              <div class="mt-4">
                <div class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 mb-2">
                  Layanan & Tarif
                </div>
                <div class="space-y-1.5">
                  <div
                    v-for="s in p.services.slice(0, 3)"
                    :key="s.id"
                    class="flex items-center justify-between gap-2 text-xs bg-[#FAF8F4] border border-stone-200/60 px-3.5 py-2.5 rounded-2xl"
                  >
                    <div class="min-w-0">
                      <span class="font-bold text-stone-800">{{ s.name }}</span>
                      <span class="text-stone-400 ml-1.5">· {{ s.duration_minutes }} mnt</span>
                    </div>
                    <span class="font-extrabold text-teal-700 shrink-0">{{ formatRupiah(s.price) }}</span>
                  </div>
                </div>
              </div>

              <!-- Slot Jadwal Real-Time -->
              <div class="mt-4">
                <div class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 flex items-center gap-1 mb-2">
                  <Calendar class="w-3.5 h-3.5 text-teal-700" />
                  Slot Tersedia ({{ p.checked_date }}) — klik jam untuk pesan
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <RouterLink
                    v-for="slot in p.slots"
                    :key="slot.id"
                    :to="
                      slot.remaining_capacity > 0
                        ? { name: 'partner-detail', params: { id: p.id }, query: { date, slot: slot.slot_time } }
                        : '#'
                    "
                    :class="[
                      'text-[11px] font-bold px-3 py-1.5 rounded-full border transition',
                      slot.remaining_capacity > 0
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-teal-700 hover:text-white hover:border-teal-700'
                        : 'bg-stone-100 text-stone-400 border-stone-200 line-through pointer-events-none',
                    ]"
                  >
                    {{ slot.slot_time }} ({{ slot.remaining_capacity }}/{{ slot.max_capacity }})
                  </RouterLink>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Footer -->
          <div class="px-6 py-4 bg-[#FAF8F4]/80 border-t border-stone-200/70 flex items-center justify-between gap-4">
            <div>
              <div class="text-[11px] font-semibold text-stone-500">Mulai dari</div>
              <div class="text-xl font-extrabold text-teal-700">{{ formatRupiah(p.min_price) }}</div>
            </div>
            <RouterLink
              :to="{ name: 'partner-detail', params: { id: p.id }, query: { date } }"
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-xs transition"
            >
              Pilih Jadwal
              <ArrowRight class="w-4 h-4" />
            </RouterLink>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>
