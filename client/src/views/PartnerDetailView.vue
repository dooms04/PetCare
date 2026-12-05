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
} from 'lucide-vue-next';
import { apiRequest, formatRupiah, CATEGORY_LABELS } from '../api.js';
import { useAuthStore } from '../stores/auth.js';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const partner = ref(null);
const services = ref([]);
const slots = ref([]);
const pets = ref([]);

const selectedDate = ref(route.query.date || new Date().toISOString().slice(0, 10));
const selectedServiceId = ref(null);
const selectedPetId = ref(null);
const selectedSlotTime = ref(route.query.slot ? String(route.query.slot) : '');
const notes = ref('');
const paymentMethod = ref('Midtrans QRIS');
const simulateNotification = ref('whatsapp');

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
    const data = await apiRequest(`/partners/${route.params.id}?date=${selectedDate.value}`);
    partner.value = data.partner;
    services.value = data.services;
    slots.value = data.slots;
    if (!selectedServiceId.value && data.services.length > 0) {
      selectedServiceId.value = data.services[0].id;
    }
    // Reset selectedSlotTime jika slot tidak lagi tersedia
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

async function submitBooking() {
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
        paymentMethod: paymentMethod.value,
        simulateNotification: simulateNotification.value,
      },
    });
    bookingResult.value = res;
    await loadPartnerDetail();
  } catch (err) {
    error.value = err.message;
  } finally {
    submitting.value = false;
  }
}

onMounted(async () => {
  await Promise.all([loadPartnerDetail(), loadMyPets()]);
});

watch(selectedDate, loadPartnerDetail);
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <RouterLink to="/layanan" class="text-sm font-semibold text-teal-700 hover:underline">
      ← Kembali ke Pencarian Layanan
    </RouterLink>

    <div v-if="loading" class="py-12 text-center text-slate-500 text-sm">Memuat informasi mitra...</div>
    <div v-else-if="!partner" class="mt-6 p-6 rounded-2xl bg-rose-50 text-rose-700 text-sm">
      {{ error || 'Mitra tidak ditemukan atau belum terverifikasi.' }}
    </div>

    <div v-else class="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      <!-- Info Mitra & Layanan -->
      <div class="lg:col-span-2 space-y-6">
        <div class="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div class="flex flex-wrap items-center gap-2 mb-3">
            <span class="text-xs font-bold px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-100">
              {{ CATEGORY_LABELS[partner.category] }}
            </span>
            <span class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              <CheckCircle2 class="w-3.5 h-3.5" />
              Izin Terverifikasi: {{ partner.license_number }}
            </span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">{{ partner.business_name }}</h1>
          <div class="mt-3 space-y-1.5 text-sm text-slate-600">
            <p class="flex items-center gap-2">
              <MapPin class="w-4 h-4 text-teal-600 shrink-0" />
              <span><strong>{{ partner.area }}</strong> — {{ partner.address }}</span>
            </p>
            <p class="flex items-center gap-2">
              <Clock class="w-4 h-4 text-teal-600 shrink-0" />
              <span>Jam Operasional: {{ partner.operating_hours }}</span>
              <span v-if="partner.category === 'penitipan'" class="ml-2 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                Kapasitas {{ partner.cage_capacity }} Kandang
              </span>
            </p>
          </div>
          <p class="mt-4 text-sm text-slate-600 leading-relaxed">{{ partner.description }}</p>
        </div>

        <!-- Pilih Layanan -->
        <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <h2 class="text-lg font-extrabold text-slate-900 mb-4">1. Pilih Layanan</h2>
          <div class="space-y-3">
            <label
              v-for="s in services"
              :key="s.id"
              :class="[
                'flex items-start justify-between gap-4 p-4 rounded-2xl border cursor-pointer transition',
                selectedServiceId === s.id
                  ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                  : 'border-slate-200 hover:border-slate-300',
              ]"
            >
              <div class="flex items-start gap-3">
                <input
                  v-model="selectedServiceId"
                  :value="s.id"
                  type="radio"
                  class="mt-1 text-teal-600 focus:ring-teal-500"
                />
                <div>
                  <div class="font-bold text-slate-900 text-sm">{{ s.name }}</div>
                  <div class="text-xs text-slate-600 mt-0.5">{{ s.description }}</div>
                  <div class="text-[11px] text-slate-400 mt-1">Estimasi durasi: {{ s.duration_minutes }} menit</div>
                </div>
              </div>
              <div class="font-extrabold text-teal-700 text-sm shrink-0">
                {{ formatRupiah(s.price) }}
              </div>
            </label>
          </div>
        </div>

        <!-- Pilih Tanggal & Slot -->
        <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <h2 class="text-lg font-extrabold text-slate-900 mb-4">2. Pilih Tanggal & Jam Kunjungan</h2>
          <div class="max-w-xs mb-4">
            <label class="block text-xs font-semibold text-slate-500 mb-1">Tanggal Kunjungan</label>
            <input
              v-model="selectedDate"
              type="date"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium"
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
                'p-3 rounded-xl border text-left transition',
                slot.remaining_capacity === 0
                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  : selectedSlotTime === slot.slot_time
                  ? 'bg-teal-600 border-teal-600 text-white shadow-sm cursor-pointer'
                  : 'bg-white border-slate-200 hover:border-teal-400 text-slate-800 cursor-pointer',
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
      </div>

      <!-- Panel Ringkasan & Pembayaran Midtrans (F-07, F-12, F-14) -->
      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm sticky top-24">
        <template v-if="bookingResult">
          <div class="text-center">
            <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 class="w-7 h-7" />
            </div>
            <h3 class="text-lg font-extrabold text-slate-900">Reservasi Dikonfirmasi!</h3>
            <p class="text-xs text-slate-600 mt-1">
              Kode: <strong class="text-teal-700">{{ bookingResult.booking.booking_code }}</strong> · Status otomatis <strong>Dikonfirmasi</strong>
            </p>
          </div>

          <div class="mt-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
            <div class="flex justify-between">
              <span class="text-slate-500">Order Midtrans</span>
              <span class="font-bold">{{ bookingResult.transaction.midtrans_order_id }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">Total Dibayar</span>
              <span class="font-bold text-teal-700">{{ formatRupiah(bookingResult.transaction.gross_amount) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">Kanal Notifikasi</span>
              <span class="font-bold uppercase">{{ bookingResult.notification?.channel_used }}</span>
            </div>
          </div>

          <!-- F-14: Konfirmasi Cadangan -->
          <div class="mt-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
            <div class="font-bold">Tautan Konfirmasi Cadangan (F-14)</div>
            <p>Jika pesan WhatsApp atau email belum masuk, gunakan tautan langsung ini atau hubungi mitra:</p>
            <div class="flex flex-col gap-2 pt-1">
              <RouterLink
                :to="bookingResult.fallbackUrl"
                class="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold transition"
              >
                <ExternalLink class="w-3.5 h-3.5" />
                Buka Bukti Reservasi
              </RouterLink>
              <a
                :href="`https://wa.me/${partner.whatsapp}?text=${encodeURIComponent('Halo ' + partner.business_name + ', saya ingin memastikan reservasi ' + bookingResult.booking.booking_code)}`"
                target="_blank"
                class="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition"
              >
                <MessageCircle class="w-3.5 h-3.5" />
                Hubungi Mitra via WhatsApp
              </a>
            </div>
          </div>

          <RouterLink
            to="/dashboard"
            class="mt-4 block w-full text-center py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold"
          >
            Lihat di Dasbor Saya
          </RouterLink>
        </template>

        <template v-else>
          <h3 class="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <CreditCard class="w-5 h-5 text-teal-600" />
            Ringkasan & Pembayaran
          </h3>

          <div v-if="error" class="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
            <span>{{ error }}</span>
          </div>

          <div class="mt-4 space-y-3">
            <!-- Pilih Hewan -->
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Hewan Peliharaan</label>
              <template v-if="!auth.isLoggedIn">
                <p class="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-xl">
                  Masuk sebagai Pemilik Hewan untuk memilih anabul dan melanjutkan reservasi.
                </p>
              </template>
              <template v-else-if="auth.role !== 'pemilik'">
                <p class="text-xs text-slate-600 bg-slate-100 p-2.5 rounded-xl">
                  Anda sedang masuk sebagai {{ auth.role }}. Gunakan akun Pemilik Hewan untuk memesan.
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
                class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
              >
                <option v-for="p in pets" :key="p.id" :value="p.id">
                  {{ p.name }} ({{ p.species }} - {{ p.breed || 'Umum' }})
                </option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Catatan Tambahan (Opsional)</label>
              <textarea
                v-model="notes"
                rows="2"
                placeholder="Misal: alergi tertentu, agak takut suara keras..."
                class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              ></textarea>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Metode Pembayaran (Midtrans)</label>
              <select v-model="paymentMethod" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                <option value="Midtrans QRIS">Midtrans — QRIS</option>
                <option value="Midtrans Virtual Account">Midtrans — Virtual Account</option>
                <option value="Midtrans E-Wallet">Midtrans — GoPay / ShopeePay</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Simulasi Kanal Notifikasi</label>
              <select v-model="simulateNotification" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs">
                <option value="whatsapp">Normal: WhatsApp Gateway API</option>
                <option value="email_fallback">Simulasi WA Gagal → Cadangan Email</option>
                <option value="link_fallback">Simulasi WA & Email Gagal → Tautan Cadangan</option>
              </select>
            </div>

            <!-- Rincian Biaya -->
            <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div class="flex justify-between">
                <span class="text-slate-500">Layanan</span>
                <span class="font-bold text-slate-800 text-right">{{ selectedService?.name || '-' }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-500">Jadwal</span>
                <span class="font-bold text-slate-800">{{ selectedDate }} · {{ selectedSlotTime || 'Belum dipilih' }}</span>
              </div>
              <div class="border-t border-slate-200 pt-2 flex justify-between text-sm">
                <span class="font-bold text-slate-900">Total Bayar</span>
                <span class="font-extrabold text-teal-700">{{ formatRupiah(feeBreakdown.gross) }}</span>
              </div>
              <div class="text-[11px] text-slate-500 pt-1">
                *Transparansi platform: komisi mitra 10% ({{ formatRupiah(feeBreakdown.commission) }}) & biaya payment gateway 1,5% ({{ formatRupiah(feeBreakdown.gateway) }}) ditanggung oleh mitra, bukan pemilik hewan.
              </div>
            </div>

            <button
              type="button"
              @click="submitBooking"
              :disabled="submitting"
              class="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-extrabold text-sm shadow-sm transition cursor-pointer"
            >
              {{ submitting ? 'Memproses Pembayaran...' : auth.isLoggedIn ? 'Bayar & Konfirmasi Otomatis' : 'Masuk untuk Reservasi' }}
            </button>

            <p class="text-[11px] text-slate-500 flex items-center justify-center gap-1">
              <ShieldCheck class="w-3.5 h-3.5 text-teal-600" />
              Pembatalan & pengembalian dana diproses dalam 1 hari.
            </p>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
