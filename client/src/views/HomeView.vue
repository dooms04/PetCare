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
  Clock,
  Sparkles,
  HeartHandshake,
  MessageCircle,
  PawPrint,
} from 'lucide-vue-next';
import { apiRequest, formatRupiah, CATEGORY_LABELS, TEGAL_AREAS } from '../api.js';

const router = useRouter();
const category = ref('semua');
const area = ref('semua');
const date = ref(new Date().toISOString().slice(0, 10));
const featuredPartners = ref([]);

const CATEGORY_IMAGES = {
  klinik: 'https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?auto=format&fit=crop&w=900&q=80',
  grooming: '/images/service-grooming.jpg',
  penitipan: '/images/service-penitipan.jpg',
};

const QUICK_FILTERS = [
  { label: 'Vaksin & Dokter Hewan', category: 'klinik', area: 'semua' },
  { label: 'Grooming & Spa Bulu', category: 'grooming', area: 'semua' },
  { label: 'Pet Hotel AC Slawi', category: 'penitipan', area: 'Slawi' },
  { label: 'Layanan Tegal Timur', category: 'semua', area: 'Tegal Timur' },
];

const STORIES = [
  {
    name: 'Rina Kusuma',
    role: 'Mahasiswa · Tegal Timur',
    pet: 'Pemilik Mochi (Persia)',
    quote:
      'Dulu jadwal vaksin Mochi sering lupa karena catatannya tercecer di galeri HP. Sekarang ada pengingat H-3 langsung dan bisa pesan grooming tanpa bolak-balik chat.',
  },
  {
    name: 'Dimas Pratama',
    role: 'Pekerja Muda · Tegal Barat',
    pet: 'Pemilik Bruno (Pomeranian)',
    quote:
      'Enak banget bisa lihat slot jam yang masih kosong secara langsung. Begitu bayar, reservasi langsung terkonfirmasi dan nggak bentrok sama pelanggan lain.',
  },
  {
    name: 'Nadia & Reza',
    role: 'Keluarga Muda · Slawi',
    pet: 'Pemilik 2 Kucing Domestik',
    quote:
      'Saat dinas luar kota, kami tenang titip anabul karena semua mitra penitipan di sini izinnya sudah diverifikasi dan kapasitas kandangnya transparan.',
  },
];

function goSearch(customCategory, customArea) {
  router.push({
    name: 'search',
    query: {
      category: customCategory ?? category.value,
      area: customArea ?? area.value,
      date: date.value,
    },
  });
}

function getPartnerImage(cat) {
  return CATEGORY_IMAGES[cat] || '/images/service-grooming.jpg';
}

function onImgError(e) {
  e.target.src = '/images/service-penitipan.jpg';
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
  <div class="bg-[#FAF8F4] text-stone-900">
    <!-- HERO SECTION: Warm Consumer PetCare Editorial -->
    <section class="relative overflow-hidden pt-8 pb-16 sm:pt-12 sm:pb-24">
      <!-- Soft organic background accents -->
      <div class="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-teal-200/40 blur-3xl"></div>
      <div class="pointer-events-none absolute top-40 -left-24 w-80 h-80 rounded-full bg-amber-200/40 blur-3xl"></div>

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <!-- Left Copy -->
          <div class="lg:col-span-6 animate-fade-up">
            <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-teal-200/80 text-teal-800 text-xs font-bold shadow-xs mb-6">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              100% Mitra Terverifikasi Izin Praktik · Kota Tegal & Sekitarnya
            </div>

            <h1 class="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-stone-900 leading-[1.12]">
              Perawatan terbaik untuk
              <span class="text-teal-700">anabul kesayangan</span>, pesan semudah satu klik.
            </h1>

            <p class="mt-5 text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl">
              Temukan dokter hewan, jasa grooming, dan penitipan hewan terpercaya di Kota Tegal. Catat riwayat vaksin digital dan terima pengingat otomatis agar jadwal sehat anabul tidak pernah terlewat.
            </p>

            <div class="mt-7 flex flex-wrap items-center gap-3">
              <RouterLink
                to="/layanan"
                class="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow-md shadow-teal-900/10 transition"
              >
                Cari Layanan Sekarang
                <ArrowRight class="w-4 h-4" />
              </RouterLink>
              <RouterLink
                to="/masuk?mode=register"
                class="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 font-bold text-sm transition"
              >
                <PawPrint class="w-4 h-4 text-teal-700" />
                Buat Profil Anabul (Gratis)
              </RouterLink>
            </div>

            <!-- Micro trust indicators -->
            <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-stone-500">
              <span class="inline-flex items-center gap-1.5">
                <CheckCircle2 class="w-4 h-4 text-emerald-600" /> Gratis untuk Pemilik Hewan
              </span>
              <span class="inline-flex items-center gap-1.5">
                <CheckCircle2 class="w-4 h-4 text-emerald-600" /> Konfirmasi Otomatis Anti Bentrok
              </span>
              <span class="inline-flex items-center gap-1.5">
                <CheckCircle2 class="w-4 h-4 text-emerald-600" /> Pengingat Vaksin H-3 & H-1
              </span>
            </div>
          </div>

          <!-- Right Visual Collage -->
          <div class="lg:col-span-6 relative">
            <div class="grid grid-cols-12 gap-4 items-end">
              <div class="col-span-7 relative">
                <div class="rounded-[2rem] overflow-hidden shadow-xl border-4 border-white aspect-[4/5] bg-stone-200 relative">
                  <video
                    src="/videos/hero-pets.mp4"
                    poster="/images/service-grooming.jpg"
                    autoplay
                    loop
                    muted
                    playsinline
                    preload="metadata"
                    class="w-full h-full object-cover"
                    aria-label="Video kucing dan anak anjing duduk bersama di PetCare Connect"
                  ></video>
                  <div class="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-stone-950/35 to-transparent"></div>
                </div>
                <!-- Floating Card: Live Booking Confirmation -->
                <div class="animate-float absolute -bottom-4 -left-3 sm:-left-6 bg-white/95 backdrop-blur rounded-2xl p-3.5 shadow-lg border border-stone-100 max-w-[230px]">
                  <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CalendarCheck class="w-5 h-5" />
                    </div>
                    <div class="leading-tight">
                      <div class="text-xs font-extrabold text-stone-900">Reservasi Dikonfirmasi</div>
                      <div class="text-[11px] text-stone-500 mt-0.5">Mochi · Grooming 10:30 WIB</div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="col-span-5 space-y-4">
                <!-- Floating Card: Vaccine Reminder -->
                <div class="animate-float-delayed bg-white rounded-2xl p-4 shadow-md border border-amber-100">
                  <div class="flex items-center gap-2 text-amber-600 text-[11px] font-extrabold uppercase">
                    <BellRing class="w-3.5 h-3.5" /> Pengingat H-3
                  </div>
                  <div class="text-sm font-extrabold text-stone-900 mt-1">Vaksin Tricat F3</div>
                  <div class="text-xs text-stone-500 mt-0.5">Klinik Tegal Bahari Vet</div>
                  <div class="mt-2 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    WhatsApp & Email Siap
                  </div>
                </div>

                <div class="rounded-[2rem] overflow-hidden shadow-xl border-4 border-white aspect-[4/4] bg-stone-200">
                  <img
                    src="/images/service-penitipan.jpg"
                    alt="Penitipan hewan nyaman ber-AC di Kota Tegal"
                    class="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- FLOATING SEARCH DOCK (F-06) -->
        <div class="animate-fade-up delay-200 mt-12 lg:mt-14 bg-white rounded-3xl shadow-xl shadow-stone-900/5 border border-stone-200/80 p-4 sm:p-6">
          <form
            @submit.prevent="goSearch()"
            class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
          >
            <div class="lg:col-span-3">
              <label class="block text-xs font-bold text-stone-500 mb-1.5">Jenis Layanan</label>
              <select
                v-model="category"
                class="w-full rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-sm font-semibold text-stone-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="semua">Semua Layanan Hewan</option>
                <option value="klinik">Klinik & Dokter Hewan</option>
                <option value="grooming">Jasa Grooming & Spa</option>
                <option value="penitipan">Penitipan Hewan (Pet Hotel)</option>
              </select>
            </div>
            <div class="lg:col-span-3">
              <label class="block text-xs font-bold text-stone-500 mb-1.5">Wilayah Tegal</label>
              <select
                v-model="area"
                class="w-full rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-sm font-semibold text-stone-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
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
                class="w-full rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-sm font-semibold text-stone-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div class="lg:col-span-3">
              <button
                type="submit"
                class="w-full inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 text-white font-extrabold py-3 px-5 rounded-2xl shadow-sm transition cursor-pointer"
              >
                <Search class="w-4 h-4" />
                Cek Slot Tersedia
              </button>
            </div>
          </form>

          <!-- Quick Filter Chips -->
          <div class="mt-4 pt-3.5 border-t border-stone-100 flex flex-wrap items-center gap-2">
            <span class="text-xs font-semibold text-stone-400 mr-1">Pencarian populer:</span>
            <button
              v-for="chip in QUICK_FILTERS"
              :key="chip.label"
              type="button"
              @click="goSearch(chip.category, chip.area)"
              class="text-xs font-semibold px-3 py-1.5 rounded-full bg-stone-100 hover:bg-teal-50 hover:text-teal-800 text-stone-600 transition cursor-pointer"
            >
              {{ chip.label }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- 3 KATEGORI LAYANAN DENGAN FOTO ASLI -->
    <section v-reveal class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div class="max-w-2xl">
          <span class="text-xs font-extrabold uppercase tracking-wider text-teal-700">Layanan Lengkap Anabul</span>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1">
            Pilih Perawatan Sesuai Kebutuhan Hewan Anda
          </h2>
        </div>
        <p class="text-sm text-stone-500 max-w-sm">
          Semua penyedia layanan telah melalui pemeriksaan dokumen SIP/NIB sebelum tampil di PetCare Connect.
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- Klinik -->
        <RouterLink
          to="/layanan?category=klinik"
          class="group bg-white rounded-3xl overflow-hidden border border-stone-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col"
        >
          <div class="relative aspect-[16/10] overflow-hidden bg-teal-50">
            <img
              :src="CATEGORY_IMAGES.klinik"
              @error="onImgError"
              alt="Klinik dan Dokter Hewan Kota Tegal"
              class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <span class="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur text-teal-800 text-xs font-extrabold shadow-xs">
              <Stethoscope class="w-3.5 h-3.5" /> Dokter Hewan
            </span>
          </div>
          <div class="p-6 flex-1 flex flex-col justify-between">
            <div>
              <h3 class="font-extrabold text-lg text-stone-900 group-hover:text-teal-700 transition">
                Klinik & Dokter Hewan
              </h3>
              <p class="mt-2 text-sm text-stone-600 leading-relaxed">
                Vaksinasi lengkap, pemeriksaan rutin, hingga sterilisasi bersama dokter hewan berizin resmi di Tegal.
              </p>
            </div>
            <div class="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between text-xs font-bold text-teal-700">
              <span>Lihat Klinik Terverifikasi</span>
              <ArrowRight class="w-4 h-4 group-hover:translate-x-1 transition" />
            </div>
          </div>
        </RouterLink>

        <!-- Grooming -->
        <RouterLink
          to="/layanan?category=grooming"
          class="group bg-white rounded-3xl overflow-hidden border border-stone-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col"
        >
          <div class="relative aspect-[16/10] overflow-hidden bg-amber-50">
            <img
              :src="CATEGORY_IMAGES.grooming"
              alt="Jasa Grooming Hewan Kota Tegal"
              class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <span class="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur text-amber-800 text-xs font-extrabold shadow-xs">
              <Scissors class="w-3.5 h-3.5" /> Grooming & Spa
            </span>
          </div>
          <div class="p-6 flex-1 flex flex-col justify-between">
            <div>
              <h3 class="font-extrabold text-lg text-stone-900 group-hover:text-teal-700 transition">
                Jasa Grooming & Perawatan Bulu
              </h3>
              <p class="mt-2 text-sm text-stone-600 leading-relaxed">
                Mandi sehat, terapi kutu & jamur, potong kuku, dan blow dry nyaman sesuai jam pilihan Anda.
              </p>
            </div>
            <div class="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between text-xs font-bold text-teal-700">
              <span>Pilih Paket Grooming</span>
              <ArrowRight class="w-4 h-4 group-hover:translate-x-1 transition" />
            </div>
          </div>
        </RouterLink>

        <!-- Penitipan -->
        <RouterLink
          to="/layanan?category=penitipan"
          class="group bg-white rounded-3xl overflow-hidden border border-stone-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col"
        >
          <div class="relative aspect-[16/10] overflow-hidden bg-indigo-50">
            <img
              :src="CATEGORY_IMAGES.penitipan"
              alt="Penitipan Hewan Pet Hotel Tegal"
              class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <span class="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur text-indigo-800 text-xs font-extrabold shadow-xs">
              <Home class="w-3.5 h-3.5" /> Pet Hotel
            </span>
          </div>
          <div class="p-6 flex-1 flex flex-col justify-between">
            <div>
              <h3 class="font-extrabold text-lg text-stone-900 group-hover:text-teal-700 transition">
                Penitipan Hewan Nyaman
              </h3>
              <p class="mt-2 text-sm text-stone-600 leading-relaxed">
                Ruangan ber-AC bersih dengan informasi sisa kapasitas kandang real-time dan update foto harian.
              </p>
            </div>
            <div class="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between text-xs font-bold text-teal-700">
              <span>Cek Kapasitas Kandang</span>
              <ArrowRight class="w-4 h-4 group-hover:translate-x-1 transition" />
            </div>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- MITRA TERVERIFIKASI DI KOTA TEGAL -->
    <section v-reveal class="bg-white border-y border-stone-200/80 py-16">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span class="text-xs font-extrabold uppercase tracking-wider text-teal-700">Rekomendasi Mitra Tegal</span>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1">
              Mitra Pilihan yang Siap Melayani Hari Ini
            </h2>
          </div>
          <RouterLink
            to="/layanan"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-50 text-teal-800 hover:bg-teal-100 text-sm font-bold transition"
          >
            Lihat Semua Mitra
            <ArrowRight class="w-4 h-4" />
          </RouterLink>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            v-for="p in featuredPartners"
            :key="p.id"
            class="rounded-3xl border border-stone-200 bg-[#FAF8F4]/60 overflow-hidden flex flex-col justify-between hover:border-teal-400 hover:shadow-lg transition"
          >
            <div>
              <div class="relative h-44 overflow-hidden bg-stone-200">
                <img
                  :src="getPartnerImage(p.category)"
                  @error="onImgError"
                  :alt="p.business_name"
                  class="w-full h-full object-cover"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-stone-900/60 via-transparent to-transparent"></div>
                <span class="absolute top-3 left-3 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-white/95 text-teal-800">
                  {{ CATEGORY_LABELS[p.category] }}
                </span>
                <span class="absolute bottom-3 left-3 inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-600 text-white">
                  <ShieldCheck class="w-3.5 h-3.5" /> Izin Terverifikasi
                </span>
              </div>

              <div class="p-5">
                <h3 class="font-extrabold text-lg text-stone-900">{{ p.business_name }}</h3>
                <div class="mt-2 space-y-1 text-xs text-stone-500">
                  <p class="flex items-center gap-1.5">
                    <MapPin class="w-3.5 h-3.5 text-teal-700 shrink-0" />
                    <span><strong class="text-stone-700">{{ p.area }}</strong> · {{ p.address }}</span>
                  </p>
                  <p class="flex items-center gap-1.5">
                    <Clock class="w-3.5 h-3.5 text-teal-700 shrink-0" />
                    <span>{{ p.operating_hours }}</span>
                  </p>
                </div>
                <p class="text-sm text-stone-600 mt-3 line-clamp-2">{{ p.description }}</p>
              </div>
            </div>

            <div class="px-5 pb-5 pt-4 border-t border-stone-200/70 flex items-center justify-between">
              <div>
                <div class="text-[11px] font-medium text-stone-500">Mulai dari</div>
                <div class="text-lg font-extrabold text-teal-700">{{ formatRupiah(p.min_price) }}</div>
              </div>
              <RouterLink
                :to="`/mitra/${p.id}`"
                class="px-5 py-2.5 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition shadow-xs"
              >
                Pilih Jadwal
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CARA KERJA & FITUR UNGGULAN -->
    <section v-reveal class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div class="text-center max-w-2xl mx-auto mb-12">
        <span class="text-xs font-extrabold uppercase tracking-wider text-teal-700">Sederhana & Tanpa Ribet</span>
        <h2 class="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1">
          Cara Kerja PetCare Connect
        </h2>
        <p class="mt-2 text-sm sm:text-base text-stone-600">
          Dirancang agar bisa langsung dipakai dari ponsel tanpa panduan panjang.
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
        <div class="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs">
          <div class="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 font-extrabold text-lg flex items-center justify-center mb-4">
            1
          </div>
          <h3 class="font-extrabold text-base text-stone-900">Cari Mitra & Slot Kosong</h3>
          <p class="text-sm text-stone-600 mt-1.5 leading-relaxed">
            Filter berdasarkan jenis layanan, wilayah Kota Tegal, dan tanggal kunjungan. Lihat sisa slot atau kandang secara transparan.
          </p>
        </div>

        <div class="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs">
          <div class="w-11 h-11 rounded-2xl bg-amber-50 text-amber-700 font-extrabold text-lg flex items-center justify-center mb-4">
            2
          </div>
          <h3 class="font-extrabold text-base text-stone-900">Konfirmasi Otomatis</h3>
          <p class="text-sm text-stone-600 mt-1.5 leading-relaxed">
            Pilih profil anabul Anda, selesaikan pembayaran via Midtrans, dan reservasi langsung berstatus dikonfirmasi dengan bukti cadangan.
          </p>
        </div>

        <div class="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs">
          <div class="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 font-extrabold text-lg flex items-center justify-center mb-4">
            3
          </div>
          <h3 class="font-extrabold text-base text-stone-900">Riwayat & Pengingat Otomatis</h3>
          <p class="text-sm text-stone-600 mt-1.5 leading-relaxed">
            Setelah perawatan selesai, riwayat kesehatan otomatis tercatat dan pengingat vaksin/grooming berikutnya dikirim pada H-3 & H-1.
          </p>
        </div>
      </div>

      <!-- Bento Fitur Keamanan & Privasi -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div class="bg-teal-900 text-white rounded-3xl p-6 flex flex-col justify-between">
          <FileHeart class="w-8 h-8 text-teal-300 mb-4" />
          <div>
            <h3 class="font-extrabold text-lg">Buku Vaksin & Medis Digital</h3>
            <p class="text-sm text-teal-100/85 mt-1.5 leading-relaxed">
              Simpan profil banyak hewan dalam satu akun. Mudah ditunjukkan saat berpindah klinik atau grooming.
            </p>
          </div>
        </div>

        <div class="bg-white rounded-3xl p-6 border border-stone-200 flex flex-col justify-between">
          <MessageCircle class="w-8 h-8 text-amber-500 mb-4" />
          <div>
            <h3 class="font-extrabold text-lg text-stone-900">Notifikasi WhatsApp + Cadangan</h3>
            <p class="text-sm text-stone-600 mt-1.5 leading-relaxed">
              Jika WhatsApp gangguan, sistem otomatis beralih ke email dan menyediakan tautan konfirmasi langsung ke mitra.
            </p>
          </div>
        </div>

        <div class="bg-white rounded-3xl p-6 border border-stone-200 flex flex-col justify-between">
          <ShieldCheck class="w-8 h-8 text-emerald-600 mb-4" />
          <div>
            <h3 class="font-extrabold text-lg text-stone-900">Privasi Sesuai UU PDP</h3>
            <p class="text-sm text-stone-600 mt-1.5 leading-relaxed">
              Mengacu pada UU No. 27 Tahun 2022 dengan persetujuan eksplisit, isolasi data antar pengguna, dan hak hapus data kapan saja.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- CERITA PEMILIK HEWAN DI TEGAL -->
    <section v-reveal class="bg-white border-y border-stone-200/80 py-16">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center max-w-2xl mx-auto mb-10">
          <span class="text-xs font-extrabold uppercase tracking-wider text-teal-700">Untuk Keseharian Pemilik Hewan</span>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1">
            Dibuat untuk Mahasiswa, Pekerja & Keluarga di Tegal
          </h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            v-for="story in STORIES"
            :key="story.name"
            class="rounded-3xl bg-[#FAF8F4] border border-stone-200/80 p-6 flex flex-col justify-between"
          >
            <p class="text-sm text-stone-700 leading-relaxed italic">“{{ story.quote }}”</p>
            <div class="mt-5 pt-4 border-t border-stone-200/70">
              <div class="font-extrabold text-sm text-stone-900">{{ story.name }}</div>
              <div class="text-xs text-stone-500">{{ story.role }} · <span class="text-teal-700 font-semibold">{{ story.pet }}</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA MITRA -->
    <section v-reveal class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div class="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-stone-900 via-teal-950 to-emerald-950 text-white p-8 sm:p-12 shadow-xl">
        <div class="pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full bg-teal-500/20 blur-3xl"></div>
        <div class="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div class="max-w-2xl">
            <div class="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-2">
              <HeartHandshake class="w-4 h-4" /> Kemitraan Klinik, Grooming & Pet Hotel
            </div>
            <h3 class="text-2xl sm:text-4xl font-extrabold leading-tight">
              Kelola Jadwal Lebih Rapi, Coba Gratis 30 Hari
            </h3>
            <p class="text-sm sm:text-base text-stone-300 mt-3 leading-relaxed">
              Tinggalkan pencatatan manual dari banyak chat. Atur jam praktik, paket grooming, dan kapasitas kandang dalam satu dasbor. Langganan Rp 100.000/bulan + komisi 10% per transaksi berhasil, ditambah bonus 1 bulan gratis dari program rujukan mitra.
            </p>
          </div>
          <div class="flex flex-col sm:flex-row gap-3 shrink-0">
            <RouterLink
              to="/masuk?mode=register&role=mitra"
              class="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-sm shadow-lg transition"
            >
              <Sparkles class="w-4 h-4" />
              Daftar Jadi Mitra
            </RouterLink>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
