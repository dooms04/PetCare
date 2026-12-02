<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  Search,
  Stethoscope,
  Scissors,
  Home,
  BellRing,
  ShieldCheck,
  CalendarCheck,
  FileHeart,
  MapPin,
  ArrowRight,
  CheckCircle2,
} from 'lucide-vue-next';
import { apiRequest, formatRupiah, CATEGORY_LABELS, TEGAL_AREAS } from '../api.js';

const router = useRouter();
const category = ref('semua');
const area = ref('semua');
const date = ref(new Date().toISOString().slice(0, 10));
const featuredPartners = ref([]);

function goSearch() {
  router.push({
    name: 'search',
    query: {
      category: category.value,
      area: area.value,
      date: date.value,
    },
  });
}

onMounted(async () => {
  try {
    const data = await apiRequest('/partners');
    featuredPartners.value = data.partners.slice(0, 3);
  } catch {
    featuredPartners.value = [];
  }
});
</script>

<template>
  <div>
    <!-- Hero Section -->
    <section class="relative overflow-hidden bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-900 text-white">
      <div class="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_right,#ffffff,transparent_55%)]"></div>
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 relative">
        <div class="max-w-3xl">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-teal-100 text-xs font-semibold mb-5 backdrop-blur">
            <ShieldCheck class="w-4 h-4 text-emerald-300" />
            Seluruh mitra terverifikasi izin praktik · Kota Tegal & Sekitarnya
          </div>
          <h1 class="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Reservasi Perawatan Hewan Tanpa Ribet Chat Berulang Kali
          </h1>
          <p class="mt-4 text-base sm:text-lg text-teal-100/90 leading-relaxed max-w-2xl">
            Temukan dokter hewan, jasa grooming, dan penitipan hewan terverifikasi di Kota Tegal. Simpan riwayat vaksin digital dan terima pengingat otomatis agar jadwal anabul tidak pernah terlewat.
          </p>
        </div>

        <!-- Quick Search Card (F-06) -->
        <form
          @submit.prevent="goSearch"
          class="mt-8 bg-white text-slate-900 p-4 sm:p-5 rounded-2xl shadow-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1.5">Jenis Layanan</label>
            <select
              v-model="category"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="semua">Semua Layanan</option>
              <option value="klinik">Klinik & Dokter Hewan</option>
              <option value="grooming">Jasa Grooming</option>
              <option value="penitipan">Penitipan Hewan</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1.5">Wilayah Tegal</label>
            <select
              v-model="area"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="semua">Semua Wilayah Tegal</option>
              <option v-for="w in TEGAL_AREAS" :key="w" :value="w">{{ w }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1.5">Tanggal Kunjungan</label>
            <input
              v-model="date"
              type="date"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <button
            type="submit"
            class="w-full inline-flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold py-2.5 px-5 rounded-xl shadow-sm transition cursor-pointer"
          >
            <Search class="w-4 h-4" />
            Cari Jadwal Tersedia
          </button>
        </form>
      </div>
    </section>

    <!-- 3 Kategori Layanan -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div class="text-center max-w-2xl mx-auto mb-10">
        <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900">Satu Platform untuk Semua Kebutuhan Anabul</h2>
        <p class="mt-2 text-slate-600 text-sm sm:text-base">
          Gratis untuk pemilik hewan peliharaan. Pilih layanan sesuai kebutuhan dengan slot waktu yang transparan.
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <RouterLink
          to="/layanan?category=klinik"
          class="group bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-teal-300 transition"
        >
          <div class="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white transition">
            <Stethoscope class="w-6 h-6" />
          </div>
          <h3 class="font-bold text-lg text-slate-900">Klinik & Dokter Hewan</h3>
          <p class="mt-1.5 text-sm text-slate-600">
            Vaksinasi, pemeriksaan rutin, dan tindakan medis oleh dokter hewan berizin resmi (SIP).
          </p>
        </RouterLink>

        <RouterLink
          to="/layanan?category=grooming"
          class="group bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-amber-300 transition"
        >
          <div class="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4 group-hover:bg-amber-500 group-hover:text-white transition">
            <Scissors class="w-6 h-6" />
          </div>
          <h3 class="font-bold text-lg text-slate-900">Jasa Grooming</h3>
          <p class="mt-1.5 text-sm text-slate-600">
            Paket mandi sehat, anti kutu & jamur, potong kuku, dan spa bulu sesuai jam pilihan Anda.
          </p>
        </RouterLink>

        <RouterLink
          to="/layanan?category=penitipan"
          class="group bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-300 transition"
        >
          <div class="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center mb-4 group-hover:bg-indigo-600 group-hover:text-white transition">
            <Home class="w-6 h-6" />
          </div>
          <h3 class="font-bold text-lg text-slate-900">Penitipan Hewan</h3>
          <p class="mt-1.5 text-sm text-slate-600">
            Pantau ketersediaan kapasitas kandang secara langsung tanpa khawatir penuh mendadak.
          </p>
        </RouterLink>
      </div>
    </section>

    <!-- Mitra Terverifikasi di Tegal -->
    <section class="bg-white border-y border-slate-200/80 py-14">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 class="text-2xl font-extrabold text-slate-900">Mitra Terverifikasi di Kota Tegal</h2>
            <p class="text-sm text-slate-600 mt-1">
              Hanya penyedia layanan yang izin praktiknya telah diverifikasi admin yang tampil di sini.
            </p>
          </div>
          <RouterLink
            to="/layanan"
            class="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-800"
          >
            Lihat Semua Mitra
            <ArrowRight class="w-4 h-4" />
          </RouterLink>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            v-for="p in featuredPartners"
            :key="p.id"
            class="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 flex flex-col justify-between hover:border-teal-300 transition"
          >
            <div>
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="text-xs font-bold px-2.5 py-1 rounded-full bg-teal-100 text-teal-800">
                  {{ CATEGORY_LABELS[p.category] }}
                </span>
                <span class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 class="w-3.5 h-3.5" />
                  Terverifikasi
                </span>
              </div>
              <h3 class="font-bold text-lg text-slate-900">{{ p.business_name }}</h3>
              <p class="text-xs text-slate-500 flex items-center gap-1 mt-1">
                <MapPin class="w-3.5 h-3.5 text-teal-600" />
                {{ p.area }} · {{ p.operating_hours }}
              </p>
              <p class="text-sm text-slate-600 mt-3 line-clamp-2">{{ p.description }}</p>
            </div>

            <div class="mt-5 pt-4 border-t border-slate-200/80 flex items-center justify-between">
              <div>
                <div class="text-[11px] text-slate-500">Mulai dari</div>
                <div class="font-extrabold text-teal-700">{{ formatRupiah(p.min_price) }}</div>
              </div>
              <RouterLink
                :to="`/mitra/${p.id}`"
                class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition"
              >
                Pilih Jadwal
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Keunggulan Fitur Utama -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="bg-white p-6 rounded-2xl border border-slate-200">
          <FileHeart class="w-8 h-8 text-teal-600 mb-3" />
          <h3 class="font-bold text-base text-slate-900">Profil & Riwayat Kesehatan Digital</h3>
          <p class="text-sm text-slate-600 mt-1.5">
            Simpan data lebih dari satu hewan beserta riwayat vaksin, pemeriksaan, dan grooming agar tidak tercecer.
          </p>
        </div>
        <div class="bg-white p-6 rounded-2xl border border-slate-200">
          <BellRing class="w-8 h-8 text-amber-500 mb-3" />
          <h3 class="font-bold text-base text-slate-900">Pengingat Otomatis H-3 & H-1</h3>
          <p class="text-sm text-slate-600 mt-1.5">
            Dikirim via WhatsApp, otomatis beralih ke email atau tautan konfirmasi cadangan jika terjadi gangguan.
          </p>
        </div>
        <div class="bg-white p-6 rounded-2xl border border-slate-200">
          <CalendarCheck class="w-8 h-8 text-emerald-600 mb-3" />
          <h3 class="font-bold text-base text-slate-900">Konfirmasi Otomatis & Anti Bentrok</h3>
          <p class="text-sm text-slate-600 mt-1.5">
            Slot jadwal terhubung langsung dengan kapasitas mitra sehingga jadwal kunjungan tidak pernah tumpang tindih.
          </p>
        </div>
      </div>

      <!-- CTA Mitra -->
      <div class="mt-12 rounded-3xl bg-slate-900 text-white p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div class="max-w-2xl">
          <span class="text-xs font-bold uppercase tracking-wider text-teal-400">Untuk Klinik, Grooming & Pet Hotel Tegal</span>
          <h3 class="text-2xl sm:text-3xl font-extrabold mt-1.5">
            Coba Gratis 30 Hari untuk Mitra Baru
          </h3>
          <p class="text-sm sm:text-base text-slate-300 mt-2">
            Kelola jadwal praktik, kapasitas kandang, dan reservasi pelanggan dalam satu dasbor. Langganan Rp 100.000/bulan + komisi 10% per transaksi berhasil, serta bonus 1 bulan gratis lewat program rujukan.
          </p>
        </div>
        <RouterLink
          to="/masuk?mode=register&role=mitra"
          class="shrink-0 px-6 py-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold text-sm transition"
        >
          Daftar Jadi Mitra
        </RouterLink>
      </div>
    </section>
  </div>
</template>
