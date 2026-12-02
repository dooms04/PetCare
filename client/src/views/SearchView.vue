<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Search, MapPin, Clock, CheckCircle2, ShieldCheck, Calendar } from 'lucide-vue-next';
import { apiRequest, formatRupiah, CATEGORY_LABELS, TEGAL_AREAS } from '../api.js';

const route = useRoute();
const router = useRouter();

const category = ref(route.query.category || 'semua');
const area = ref(route.query.area || 'semua');
const date = ref(route.query.date || new Date().toISOString().slice(0, 10));
const keyword = ref(route.query.q || '');

const partners = ref([]);
const loading = ref(true);
const error = ref('');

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
watch(() => route.query, () => {
  category.value = route.query.category || 'semua';
  area.value = route.query.area || 'semua';
  date.value = route.query.date || new Date().toISOString().slice(0, 10);
  loadPartners();
});
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div class="mb-6">
      <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">Cari Layanan Perawatan Hewan</h1>
      <p class="text-sm text-slate-600 mt-1 flex items-center gap-1.5">
        <ShieldCheck class="w-4 h-4 text-teal-600" />
        Hanya menampilkan mitra di Kota Tegal & sekitarnya yang dokumen izinnya telah diverifikasi admin.
      </p>
    </div>

    <!-- Filter Bar (F-06) -->
    <form
      @submit.prevent="applyFilter"
      class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end mb-8"
    >
      <div>
        <label class="block text-xs font-semibold text-slate-500 mb-1">Jenis Layanan</label>
        <select v-model="category" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="semua">Semua Layanan</option>
          <option value="klinik">Klinik & Dokter Hewan</option>
          <option value="grooming">Jasa Grooming</option>
          <option value="penitipan">Penitipan Hewan</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-500 mb-1">Wilayah Tegal</label>
        <select v-model="area" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="semua">Semua Wilayah</option>
          <option v-for="w in TEGAL_AREAS" :key="w" :value="w">{{ w }}</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-500 mb-1">Tanggal</label>
        <input v-model="date" type="date" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-500 mb-1">Kata Kunci</label>
        <input
          v-model="keyword"
          type="text"
          placeholder="Nama klinik / layanan..."
          class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
      </div>
      <button
        type="submit"
        class="w-full inline-flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold py-2 px-4 rounded-xl text-sm transition cursor-pointer"
      >
        <Search class="w-4 h-4" />
        Terapkan Filter
      </button>
    </form>

    <div v-if="loading" class="text-center py-12 text-slate-500 text-sm">Memuat daftar mitra terverifikasi...</div>
    <div v-else-if="error" class="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm">{{ error }}</div>
    <div v-else-if="partners.length === 0" class="bg-white rounded-2xl border border-slate-200 p-10 text-center">
      <p class="font-bold text-slate-800">Tidak ada mitra terverifikasi yang cocok dengan filter Anda.</p>
      <p class="text-sm text-slate-500 mt-1">Coba ubah wilayah atau jenis layanan lainnya.</p>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div
        v-for="p in partners"
        :key="p.id"
        class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-teal-300 transition flex flex-col justify-between"
      >
        <div>
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span class="text-xs font-bold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-100">
              {{ CATEGORY_LABELS[p.category] }}
            </span>
            <span class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              <CheckCircle2 class="w-3.5 h-3.5" />
              Izin Terverifikasi ({{ p.license_number }})
            </span>
          </div>

          <h2 class="text-xl font-extrabold text-slate-900">{{ p.business_name }}</h2>
          <div class="mt-2 space-y-1 text-xs text-slate-600">
            <p class="flex items-center gap-1.5">
              <MapPin class="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span><strong>{{ p.area }}</strong> — {{ p.address }}</span>
            </p>
            <p class="flex items-center gap-1.5">
              <Clock class="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>Jam Operasional: {{ p.operating_hours }}</span>
              <span v-if="p.category === 'penitipan'" class="ml-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">
                Kapasitas {{ p.cage_capacity }} kandang
              </span>
            </p>
          </div>

          <p class="text-sm text-slate-600 mt-3">{{ p.description }}</p>

          <!-- Daftar Layanan Ringkas -->
          <div class="mt-4 space-y-1.5">
            <div
              v-for="s in p.services.slice(0, 3)"
              :key="s.id"
              class="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-lg"
            >
              <span class="font-medium text-slate-800">{{ s.name }}</span>
              <span class="font-bold text-teal-700">{{ formatRupiah(s.price) }}</span>
            </div>
          </div>

          <!-- Slot Tersedia pada Tanggal Terpilih -->
          <div class="mt-4">
            <div class="text-xs font-semibold text-slate-500 flex items-center gap-1 mb-2">
              <Calendar class="w-3.5 h-3.5" />
              Ketersediaan Slot ({{ p.checked_date }}):
            </div>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="slot in p.slots"
                :key="slot.id"
                :class="[
                  'text-[11px] font-semibold px-2.5 py-1 rounded-lg border',
                  slot.remaining_capacity > 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-slate-100 text-slate-400 border-slate-200 line-through',
                ]"
              >
                {{ slot.slot_time }} ({{ slot.remaining_capacity }}/{{ slot.max_capacity }})
              </span>
            </div>
          </div>
        </div>

        <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <div class="text-xs text-slate-500">Mulai dari</div>
            <div class="text-lg font-extrabold text-teal-700">{{ formatRupiah(p.min_price) }}</div>
          </div>
          <RouterLink
            :to="{ name: 'partner-detail', params: { id: p.id }, query: { date } }"
            class="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold transition shadow-sm"
          >
            Reservasi Sekarang
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>
