<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  MapPin,
  Clock,
  CheckCircle2,
  Calendar,
  CreditCard,
  ShieldCheck,
  MessageCircle,
  ExternalLink,
  AlertCircle,
  Star,
  Send,
} from 'lucide-vue-next';
import { apiRequest, formatRupiah, formatTanggal, CATEGORY_LABELS } from '../api.js';
import { useAuthStore } from '../stores/auth.js';
import DigitalPaymentModal from '../components/DigitalPaymentModal.vue';
import ChatDrawer from '../components/ChatDrawer.vue';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const partner = ref(null);
const services = ref([]);
const slots = ref([]);
const pets = ref([]);
const reviews = ref([]);
const reviewStats = ref({ avg_rating: 0, review_count: 0 });

const selectedDate = ref(route.query.date || new Date().toISOString().slice(0, 10));
const selectedServiceId = ref(null);
const selectedPetId = ref(null);
const selectedSlotTime = ref(route.query.slot ? String(route.query.slot) : '');
const notes = ref('');
const simulateNotification = ref('whatsapp');

const paymentModalOpen = ref(false);
const chatOpen = ref(false);

// Form Ulasan
const reviewRating = ref(5);
const reviewStaff = ref('');
const reviewComment = ref('');
const reviewSubmitting = ref(false);
const reviewFeedback = ref('');

const loading = ref(true);
const submitting = ref(false);
const error = ref('');
const bookingResult = ref(null);

const selectedService = computed(() =>
  services.value.find((s) => s.id === selectedServiceId.value) || null
);

const feeBreakdown = computed(() => {
  const gross = selectedService.value?.price || 0;
  const commission = Math.round(gross * 0.1);
  const gateway = Math.round(gross * 0.015);
  return { gross, commission, gateway, partnerNet: gross - commission - gateway };
});

async function loadPartnerDetail() {
  loading.value = true;
  error.value = '';
  try {
    const [data, revData] = await Promise.all([
      apiRequest(`/partners/${route.params.id}?date=${selectedDate.value}`),
      apiRequest(`/reviews/partner/${route.params.id}`),
    ]);
    partner.value = data.partner;
    services.value = data.services;
    slots.value = data.slots;
    reviews.value = revData.reviews;
    reviewStats.value = revData.stats;

    if (!selectedServiceId.value && data.services.length > 0) {
      selectedServiceId.value = data.services[0].id;
    }
    const match = data.slots.find((s) => s.slot_time === selectedSlotTime.value && s.remaining_capacity > 0);
    if (!match) {
      const firstAvail = data.slots.find((s) => s.remaining_capacity > 0);
      selectedSlotTime.value = firstAvail ? firstAvail.slot_time : '';
    }
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function loadMyPets() {
  if (auth.role !== 'pemilik') return;
  try {
    const data = await apiRequest('/pets');
    pets.value = data.pets;
    if (pets.value.length > 0 && !selectedPetId.value) {
      selectedPetId.value = pets.value[0].id;
    }
  } catch {
    pets.value = [];
  }
}

function openPaymentFlow() {
  error.value = '';
  if (!auth.isLoggedIn) {
    router.push({ name: 'auth', query: { redirect: route.fullPath } });
    return;
  }
  if (auth.role !== 'pemilik') {
    error.value = 'Hanya akun Pemilik Hewan yang dapat membuat reservasi.';
    return;
  }
  if (!selectedPetId.value) {
    error.value = 'Silakan tambahkan profil hewan peliharaan di Dasbor terlebih dahulu.';
    return;
  }
  if (!selectedSlotTime.value) {
    error.value = 'Tidak ada slot waktu yang tersedia pada tanggal ini.';
    return;
  }
  paymentModalOpen.value = true;
}

async function confirmDigitalPayment(methodLabel) {
  submitting.value = true;
  error.value = '';
  try {
    const res = await apiRequest('/bookings', {
      method: 'POST',
      body: {
        partnerId: partner.value.id,
        serviceId: selectedServiceId.value,
        petId: selectedPetId.value,
        bookingDate: selectedDate.value,
        slotTime: selectedSlotTime.value,
        notes: notes.value,
        paymentMethod: methodLabel,
        simulateNotification: simulateNotification.value,
      },
    });
    paymentModalOpen.value = false;
    bookingResult.value = res;
    await loadPartnerDetail();
  } catch (err) {
    paymentModalOpen.value = false;
    error.value = err.message;
  } finally {
    submitting.value = false;
  }
}

function openChat() {
  if (!auth.isLoggedIn) {
    router.push({ name: 'auth', query: { redirect: route.fullPath } });
    return;
  }
  if (auth.role !== 'pemilik') {
    error.value = 'Masuk sebagai Pemilik Hewan untuk memulai chat dengan mitra.';
    return;
  }
  chatOpen.value = true;
}

async function submitReview() {
  if (!reviewComment.value.trim()) return;
  reviewSubmitting.value = true;
  reviewFeedback.value = '';
  try {
    await apiRequest('/reviews', {
      method: 'POST',
      body: {
        partnerId: partner.value.id,
        rating: reviewRating.value,
        vetOrStaffName: reviewStaff.value,
        comment: reviewComment.value,
      },
    });
    reviewComment.value = '';
    reviewStaff.value = '';
    reviewRating.value = 5;
    reviewFeedback.value = 'Terima kasih! Ulasan Anda berhasil ditambahkan.';
    await loadPartnerDetail();
  } catch (err) {
    error.value = err.message;
  } finally {
    reviewSubmitting.value = false;
  }
}

onMounted(async () => {
  await Promise.all([loadPartnerDetail(), loadMyPets()]);
});

watch(selectedDate, loadPartnerDetail);
</script>

<template>
  <div class="bg-[#FAF8F4] min-h-screen py-8">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <RouterLink to="/layanan" class="text-sm font-bold text-teal-700 hover:underline">
        ← Kembali ke Pencarian Layanan
      </RouterLink>

      <div v-if="loading" class="py-12 text-center text-stone-500 text-sm">Memuat informasi mitra...</div>
      <div v-else-if="!partner" class="mt-6 p-6 rounded-2xl bg-rose-50 text-rose-700 text-sm">
        {{ error || 'Mitra tidak ditemukan atau belum terverifikasi.' }}
      </div>

      <div v-else class="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <!-- Info Mitra, Layanan, Slot & Ulasan -->
        <div class="lg:col-span-2 space-y-6">
          <div class="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs">
            <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-extrabold px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-100">
                  {{ CATEGORY_LABELS[partner.category] }}
                </span>
                <span class="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                  <CheckCircle2 class="w-3.5 h-3.5" />
                  Izin Terverifikasi: {{ partner.license_number }}
                </span>
                <span
                  v-if="reviewStats.review_count > 0"
                  class="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200"
                >
                  <Star class="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  {{ reviewStats.avg_rating }} ({{ reviewStats.review_count }} ulasan)
                </span>
              </div>

              <!-- Tombol Chat Langsung dengan Mitra -->
              <button
                type="button"
                @click="openChat"
                class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-extrabold transition cursor-pointer"
              >
                <MessageCircle class="w-4 h-4" />
                Chat dengan Tempat Ini
              </button>
            </div>

            <h1 class="text-2xl sm:text-3xl font-extrabold text-stone-900">{{ partner.business_name }}</h1>
            <div class="mt-3 space-y-1.5 text-sm text-stone-600">
              <p class="flex items-center gap-2">
                <MapPin class="w-4 h-4 text-teal-700 shrink-0" />
                <span><strong>{{ partner.area }}</strong> — {{ partner.address }}</span>
              </p>
              <p class="flex items-center gap-2">
                <Clock class="w-4 h-4 text-teal-700 shrink-0" />
                <span>Jam Operasional: {{ partner.operating_hours }}</span>
                <span v-if="partner.category === 'penitipan'" class="ml-2 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                  Kapasitas {{ partner.cage_capacity }} Kandang
                </span>
              </p>
            </div>
            <p class="mt-4 text-sm text-stone-600 leading-relaxed">{{ partner.description }}</p>
          </div>

          <!-- Pilih Layanan -->
          <div class="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs">
            <h2 class="text-lg font-extrabold text-stone-900 mb-4">1. Pilih Layanan</h2>
            <div class="space-y-3">
              <label
                v-for="s in services"
                :key="s.id"
                :class="[
                  'flex items-start justify-between gap-4 p-4 rounded-2xl border cursor-pointer transition',
                  selectedServiceId === s.id
                    ? 'border-teal-700 bg-teal-50/50 ring-1 ring-teal-700'
                    : 'border-stone-200 hover:border-stone-300',
                ]"
              >
                <div class="flex items-start gap-3">
                  <input
                    v-model="selectedServiceId"
                    :value="s.id"
                    type="radio"
                    class="mt-1 text-teal-700 focus:ring-teal-600"
                  />
                  <div>
                    <div class="font-bold text-stone-900 text-sm">{{ s.name }}</div>
                    <div class="text-xs text-stone-600 mt-0.5">{{ s.description }}</div>
                    <div class="text-[11px] text-stone-400 mt-1">Estimasi durasi: {{ s.duration_minutes }} menit</div>
                  </div>
                </div>
                <div class="font-extrabold text-teal-700 text-sm shrink-0">
                  {{ formatRupiah(s.price) }}
                </div>
              </label>
            </div>
          </div>

          <!-- Pilih Tanggal & Slot -->
          <div class="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs">
            <h2 class="text-lg font-extrabold text-stone-900 mb-4">2. Pilih Tanggal & Jam Kunjungan</h2>
            <div class="max-w-xs mb-4">
              <label class="block text-xs font-bold text-stone-500 mb-1">Tanggal Kunjungan</label>
              <input
                v-model="selectedDate"
                type="date"
                class="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm font-semibold"
              />
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                v-for="slot in slots"
                :key="slot.id"
                type="button"
                :disabled="slot.remaining_capacity === 0"
                @click="selectedSlotTime = slot.slot_time"
                :class="[
                  'p-3 rounded-2xl border text-left transition',
                  slot.remaining_capacity === 0
                    ? 'bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed'
                    : selectedSlotTime === slot.slot_time
                    ? 'bg-teal-700 border-teal-700 text-white shadow-sm cursor-pointer'
                    : 'bg-white border-stone-200 hover:border-teal-400 text-stone-800 cursor-pointer',
                ]"
              >
                <div class="font-bold text-sm flex items-center gap-1.5">
                  <Calendar class="w-3.5 h-3.5" />
                  {{ slot.slot_time }}
                </div>
                <div class="text-[11px] mt-0.5 opacity-85">
                  {{ slot.remaining_capacity > 0 ? `Sisa ${slot.remaining_capacity}/${slot.max_capacity} slot` : 'Penuh' }}
                </div>
              </button>
            </div>
          </div>

          <!-- ULASAN PELANGGAN TENTANG TEMPAT / DOKTER HEWAN (F-18) -->
          <div class="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-6">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="text-lg font-extrabold text-stone-900">Ulasan Pelanggan & Dokter / Tim</h2>
                <p class="text-xs text-stone-500 mt-0.5">Pengalaman nyata pemilik hewan di {{ partner.business_name }}.</p>
              </div>
              <div class="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3.5 py-2 rounded-2xl">
                <Star class="w-5 h-5 fill-amber-400 text-amber-500" />
                <span class="text-lg font-extrabold text-stone-900">{{ reviewStats.avg_rating || '-' }}</span>
                <span class="text-xs text-stone-500">/ 5 ({{ reviewStats.review_count }})</span>
              </div>
            </div>

            <!-- Form Tulis Ulasan (Pemilik Hewan) -->
            <form
              v-if="auth.role === 'pemilik'"
              @submit.prevent="submitReview"
              class="p-4 rounded-2xl bg-[#FAF8F4] border border-stone-200 space-y-3"
            >
              <div class="text-xs font-extrabold text-stone-800">Tulis Ulasan Anda tentang Tempat / Dokter Hewan</div>
              <div v-if="reviewFeedback" class="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold">
                {{ reviewFeedback }}
              </div>
              <div class="flex items-center gap-1.5">
                <span class="text-xs text-stone-500 mr-1">Rating:</span>
                <button
                  v-for="star in 5"
                  :key="star"
                  type="button"
                  @click="reviewRating = star"
                  class="p-0.5 hover:scale-125 active:scale-90 transition cursor-pointer"
                >
                  <Star
                    :class="[
                      'w-5 h-5 transition',
                      star <= reviewRating ? 'fill-amber-400 text-amber-500' : 'text-stone-300',
                    ]"
                  />
                </button>
              </div>
              <input
                v-model="reviewStaff"
                type="text"
                placeholder="Nama dokter hewan / groomer yang melayani (opsional, misal: drh. Aditya)"
                class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs"
              />
              <textarea
                v-model="reviewComment"
                required
                rows="2"
                placeholder="Ceritakan pengalaman pelayanan, kebersihan tempat, atau keramahan dokter..."
                class="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm"
              ></textarea>
              <div class="flex justify-end">
                <button
                  type="submit"
                  :disabled="reviewSubmitting"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Send class="w-3.5 h-3.5" />
                  {{ reviewSubmitting ? 'Mengirim...' : 'Kirim Ulasan' }}
                </button>
              </div>
            </form>

            <!-- Daftar Ulasan -->
            <div v-if="reviews.length === 0" class="text-xs text-stone-500">Belum ada ulasan untuk tempat ini.</div>
            <div v-else v-auto-animate class="space-y-3">
              <div
                v-for="rev in reviews"
                :key="rev.id"
                class="p-4 rounded-2xl border border-stone-100 bg-[#FAF8F4]/70"
              >
                <div class="flex items-center justify-between gap-2">
                  <div>
                    <span class="font-extrabold text-sm text-stone-900">{{ rev.owner_name }}</span>
                    <span v-if="rev.vet_or_staff_name" class="ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800">
                      {{ rev.vet_or_staff_name }}
                    </span>
                  </div>
                  <div class="flex items-center gap-0.5">
                    <Star
                      v-for="s in 5"
                      :key="s"
                      :class="['w-3.5 h-3.5', s <= rev.rating ? 'fill-amber-400 text-amber-500' : 'text-stone-300']"
                    />
                  </div>
                </div>
                <p class="text-sm text-stone-700 mt-2 leading-relaxed">{{ rev.comment }}</p>
                <div class="text-[11px] text-stone-400 mt-1.5">{{ formatTanggal(rev.created_at) }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Panel Ringkasan & Pembayaran Digital -->
        <div class="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs sticky top-24">
          <template v-if="bookingResult">
            <div class="text-center">
              <div class="animate-success-pop w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3 shadow-sm">
                <CheckCircle2 class="w-8 h-8" />
              </div>
              <h3 class="text-lg font-extrabold text-stone-900">Reservasi Dikonfirmasi!</h3>
              <p class="text-xs text-stone-600 mt-1">
                Kode: <strong class="text-teal-700">{{ bookingResult.booking.booking_code }}</strong>
              </p>
            </div>

            <div class="mt-4 p-3.5 rounded-2xl bg-[#FAF8F4] border border-stone-200 text-xs space-y-1.5">
              <div class="flex justify-between">
                <span class="text-stone-500">Order Midtrans</span>
                <span class="font-bold">{{ bookingResult.transaction.midtrans_order_id }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-stone-500">Metode Bayar</span>
                <span class="font-bold">{{ bookingResult.transaction.payment_method }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-stone-500">Total Dibayar</span>
                <span class="font-bold text-teal-700">{{ formatRupiah(bookingResult.transaction.gross_amount) }}</span>
              </div>
            </div>

            <div class="mt-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
              <div class="font-bold">Tautan Konfirmasi Cadangan (F-14)</div>
              <div class="flex flex-col gap-2 pt-1">
                <RouterLink
                  :to="bookingResult.fallbackUrl"
                  class="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold transition"
                >
                  <ExternalLink class="w-3.5 h-3.5" />
                  Buka Bukti Reservasi
                </RouterLink>
                <button
                  type="button"
                  @click="openChat"
                  class="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold transition cursor-pointer"
                >
                  <MessageCircle class="w-3.5 h-3.5" />
                  Chat Langsung di Web
                </button>
              </div>
            </div>

            <RouterLink
              to="/dashboard"
              class="mt-4 block w-full text-center py-2.5 rounded-full bg-stone-900 text-white text-sm font-bold"
            >
              Lihat di Dasbor Saya
            </RouterLink>
          </template>

          <template v-else>
            <h3 class="text-lg font-extrabold text-stone-900 flex items-center gap-2">
              <CreditCard class="w-5 h-5 text-teal-700" />
              Ringkasan Reservasi
            </h3>

            <div v-if="error" class="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
              <span>{{ error }}</span>
            </div>

            <div class="mt-4 space-y-3">
              <div>
                <label class="block text-xs font-bold text-stone-600 mb-1">Hewan Peliharaan</label>
                <template v-if="!auth.isLoggedIn">
                  <p class="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-xl">
                    Masuk sebagai Pemilik Hewan untuk memilih anabul dan melanjutkan reservasi.
                  </p>
                </template>
                <template v-else-if="auth.role !== 'pemilik'">
                  <p class="text-xs text-stone-600 bg-stone-100 p-2.5 rounded-xl">
                    Gunakan akun Pemilik Hewan untuk membuat reservasi.
                  </p>
                </template>
                <template v-else-if="pets.length === 0">
                  <RouterLink to="/dashboard" class="block text-xs font-bold text-teal-700 bg-teal-50 p-2.5 rounded-xl">
                    + Tambah Profil Hewan di Dasbor terlebih dahulu
                  </RouterLink>
                </template>
                <select
                  v-else
                  v-model="selectedPetId"
                  class="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm font-semibold"
                >
                  <option v-for="p in pets" :key="p.id" :value="p.id">
                    {{ p.name }} ({{ p.species }} - {{ p.breed || 'Umum' }})
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-stone-600 mb-1">Catatan Tambahan (Opsional)</label>
                <textarea
                  v-model="notes"
                  rows="2"
                  placeholder="Misal: alergi tertentu, agak takut suara keras..."
                  class="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                ></textarea>
              </div>

              <div>
                <label class="block text-xs font-bold text-stone-600 mb-1">Kanal Notifikasi</label>
                <select v-model="simulateNotification" class="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs">
                  <option value="whatsapp">Normal: Notifikasi Web + WhatsApp Gateway</option>
                  <option value="email_fallback">Simulasi WA Gagal → Cadangan Email + Web</option>
                  <option value="link_fallback">Simulasi WA & Email Gagal → Tautan Cadangan</option>
                </select>
              </div>

              <div class="p-4 rounded-2xl bg-[#FAF8F4] border border-stone-200 space-y-2 text-xs">
                <div class="flex justify-between">
                  <span class="text-stone-500">Layanan</span>
                  <span class="font-bold text-stone-800 text-right">{{ selectedService?.name || '-' }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-stone-500">Jadwal</span>
                  <span class="font-bold text-stone-800">{{ selectedDate }} · {{ selectedSlotTime || 'Belum dipilih' }}</span>
                </div>
                <div class="border-t border-stone-200 pt-2 flex justify-between text-sm">
                  <span class="font-bold text-stone-900">Total Bayar</span>
                  <span class="font-extrabold text-teal-700">{{ formatRupiah(feeBreakdown.gross) }}</span>
                </div>
                <div class="text-[11px] text-stone-500 pt-1">
                  Mendukung QRIS, Virtual Account (BCA/Mandiri/BRI/BNI), dan E-Wallet (GoPay/OVO/DANA/ShopeePay).
                </div>
              </div>

              <button
                type="button"
                @click="openPaymentFlow"
                class="w-full py-3.5 rounded-full bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-sm shadow-sm transition cursor-pointer"
              >
                {{ auth.isLoggedIn ? 'Pilih Metode Pembayaran Digital' : 'Masuk untuk Reservasi' }}
              </button>

              <p class="text-[11px] text-stone-500 flex items-center justify-center gap-1">
                <ShieldCheck class="w-3.5 h-3.5 text-teal-700" />
                Pembatalan & pengembalian dana diproses dalam 1 hari.
              </p>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Modal Pembayaran Digital -->
    <DigitalPaymentModal
      :open="paymentModalOpen"
      :amount="feeBreakdown.gross"
      :service-name="selectedService?.name || ''"
      :partner-name="partner?.business_name || ''"
      :submitting="submitting"
      @close="paymentModalOpen = false"
      @confirm="confirmDigitalPayment"
    />

    <!-- Drawer Chat dengan Mitra -->
    <ChatDrawer
      :open="chatOpen"
      :partner-id="partner?.id"
      :title="partner?.business_name || 'Chat Mitra'"
      :subtitle="`${partner?.area || ''} · ${partner?.operating_hours || ''}`"
      @close="chatOpen = false"
    />
  </div>
</template>
