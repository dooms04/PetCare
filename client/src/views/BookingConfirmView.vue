<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { CheckCircle2, MapPin, Calendar, MessageCircle, ShieldCheck, AlertCircle } from 'lucide-vue-next';
import { apiRequest, formatRupiah, formatTanggal, STATUS_LABELS } from '../api.js';

const route = useRoute();
const booking = ref(null);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    const data = await apiRequest(`/bookings/confirm/${route.params.code}`);
    booking.value = data.booking;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="max-w-2xl mx-auto px-4 py-10">
    <div v-if="loading" class="text-center text-slate-500 text-sm">Memuat bukti reservasi...</div>
    <div v-else-if="error" class="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
      <AlertCircle class="w-5 h-5" />
      {{ error }}
    </div>
    <div v-else class="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
      <div class="flex items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <span class="text-xs font-bold uppercase tracking-wider text-teal-700">Konfirmasi Cadangan Reservasi</span>
          <h1 class="text-2xl font-extrabold text-slate-900 mt-1">{{ booking.booking_code }}</h1>
        </div>
        <span
          :class="[
            'px-3 py-1.5 rounded-full text-xs font-extrabold uppercase',
            booking.status === 'dikonfirmasi'
              ? 'bg-emerald-100 text-emerald-800'
              : booking.status === 'selesai'
              ? 'bg-teal-100 text-teal-800'
              : booking.status === 'dibatalkan'
              ? 'bg-rose-100 text-rose-800'
              : 'bg-amber-100 text-amber-800',
          ]"
        >
          {{ STATUS_LABELS[booking.status] }}
        </span>
      </div>

      <div class="mt-5 space-y-3 text-sm">
        <div class="flex justify-between">
          <span class="text-slate-500">Pemilik & Hewan</span>
          <span class="font-bold text-slate-900">{{ booking.owner_name }} · {{ booking.pet_name }} ({{ booking.pet_species }})</span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500">Mitra Layanan</span>
          <span class="font-bold text-slate-900">{{ booking.partner_name }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500">Layanan</span>
          <span class="font-bold text-slate-900">{{ booking.service_name }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500">Tanggal & Jam</span>
          <span class="font-bold text-teal-700 flex items-center gap-1">
            <Calendar class="w-4 h-4" />
            {{ formatTanggal(booking.booking_date) }} · {{ booking.slot_time }}
          </span>
        </div>
        <div class="flex justify-between">
          <span class="text-slate-500">Alamat Mitra</span>
          <span class="font-medium text-slate-800 text-right max-w-xs">{{ booking.partner_address }}</span>
        </div>
        <div class="flex justify-between pt-3 border-t border-slate-100">
          <span class="text-slate-500">Pembayaran ({{ booking.payment_method || 'Midtrans' }})</span>
          <span class="font-extrabold text-slate-900">{{ formatRupiah(booking.total_price) }}</span>
        </div>
        <div v-if="booking.refund_status" class="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">
          {{ booking.refund_status }}
        </div>
      </div>

      <div class="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row gap-3">
        <a
          :href="`https://wa.me/${booking.partner_whatsapp}?text=${encodeURIComponent('Halo ' + booking.partner_name + ', saya konfirmasi reservasi ' + booking.booking_code + ' atas nama ' + booking.owner_name)}`"
          target="_blank"
          class="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition"
        >
          <MessageCircle class="w-4 h-4" />
          Konfirmasi Langsung via WhatsApp
        </a>
        <RouterLink
          to="/dashboard"
          class="flex-1 text-center py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition"
        >
          Ke Dasbor Pemilik
        </RouterLink>
      </div>

      <p class="mt-4 text-[11px] text-slate-500 flex items-center justify-center gap-1">
        <ShieldCheck class="w-3.5 h-3.5 text-teal-600" />
        Halaman ini tersedia sebagai konfirmasi cadangan apabila layanan notifikasi WhatsApp/Email sedang mengalami gangguan.
      </p>
    </div>
  </div>
</template>
