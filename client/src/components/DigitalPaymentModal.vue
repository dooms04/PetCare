<script setup>
import { ref, computed } from 'vue';
import { X, QrCode, Landmark, Wallet, ShieldCheck, Copy, Check, Lock } from 'lucide-vue-next';
import { formatRupiah } from '../api.js';

const props = defineProps({
  open: Boolean,
  amount: { type: Number, default: 0 },
  serviceName: { type: String, default: '' },
  partnerName: { type: String, default: '' },
  submitting: Boolean,
});

const emit = defineEmits(['close', 'confirm']);

const tab = ref('qris'); // 'qris' | 'va' | 'ewallet'
const selectedBank = ref('BCA Virtual Account');
const selectedWallet = ref('GoPay');
const copied = ref(false);

const BANKS = [
  { name: 'BCA Virtual Account', va: '8801 0812 3456 7890' },
  { name: 'Mandiri Virtual Account', va: '8950 8081 2345 6789' },
  { name: 'BRI Virtual Account', va: '1280 0812 3456 7890' },
  { name: 'BNI Virtual Account', va: '8808 0812 3456 7890' },
];

const WALLETS = ['GoPay', 'OVO', 'DANA', 'ShopeePay'];

const activeBank = computed(() => BANKS.find((b) => b.name === selectedBank.value) || BANKS[0]);

const finalMethodLabel = computed(() => {
  if (tab.value === 'qris') return 'QRIS Digital (Midtrans)';
  if (tab.value === 'va') return activeBank.value.name;
  return `E-Wallet ${selectedWallet.value}`;
});

function copyVa() {
  navigator.clipboard?.writeText(activeBank.value.va.replace(/\s+/g, ''));
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 1800);
}

function handlePay() {
  emit('confirm', finalMethodLabel.value);
}
</script>

<template>
  <Transition name="modal-pop">
    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs">
      <div class="modal-card bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-stone-200 overflow-hidden">
      <!-- Header -->
      <div class="px-6 py-4 bg-teal-900 text-white flex items-center justify-between">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-teal-300 flex items-center gap-1">
            <Lock class="w-3 h-3" /> Pembayaran Digital Midtrans
          </div>
          <h3 class="text-lg font-extrabold mt-0.5">Pilih Metode Pembayaran</h3>
        </div>
        <button @click="emit('close')" class="p-1.5 rounded-full hover:bg-white/10 cursor-pointer">
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Amount Bar -->
      <div class="px-6 py-3.5 bg-[#FAF8F4] border-b border-stone-200 flex items-center justify-between">
        <div class="min-w-0">
          <div class="text-xs font-bold text-stone-800 truncate">{{ serviceName }}</div>
          <div class="text-[11px] text-stone-500 truncate">{{ partnerName }}</div>
        </div>
        <div class="text-right shrink-0 ml-3">
          <div class="text-[10px] font-semibold text-stone-400 uppercase">Total Tagihan</div>
          <div class="text-lg font-extrabold text-teal-700">{{ formatRupiah(amount) }}</div>
        </div>
      </div>

      <!-- Method Tabs -->
      <div class="p-6 space-y-5">
        <div class="grid grid-cols-3 gap-2">
          <button
            type="button"
            @click="tab = 'qris'"
            :class="[
              'flex flex-col items-center gap-1.5 py-3 px-2 rounded-2xl border text-xs font-bold transition cursor-pointer',
              tab === 'qris'
                ? 'border-teal-700 bg-teal-50 text-teal-800 ring-1 ring-teal-700'
                : 'border-stone-200 text-stone-600 hover:bg-stone-50',
            ]"
          >
            <QrCode class="w-5 h-5" />
            QRIS
          </button>
          <button
            type="button"
            @click="tab = 'va'"
            :class="[
              'flex flex-col items-center gap-1.5 py-3 px-2 rounded-2xl border text-xs font-bold transition cursor-pointer',
              tab === 'va'
                ? 'border-teal-700 bg-teal-50 text-teal-800 ring-1 ring-teal-700'
                : 'border-stone-200 text-stone-600 hover:bg-stone-50',
            ]"
          >
            <Landmark class="w-5 h-5" />
            Virtual Account
          </button>
          <button
            type="button"
            @click="tab = 'ewallet'"
            :class="[
              'flex flex-col items-center gap-1.5 py-3 px-2 rounded-2xl border text-xs font-bold transition cursor-pointer',
              tab === 'ewallet'
                ? 'border-teal-700 bg-teal-50 text-teal-800 ring-1 ring-teal-700'
                : 'border-stone-200 text-stone-600 hover:bg-stone-50',
            ]"
          >
            <Wallet class="w-5 h-5" />
            E-Wallet
          </button>
        </div>

        <!-- QRIS Panel -->
        <div v-if="tab === 'qris'" class="rounded-2xl border border-stone-200 bg-[#FAF8F4] p-5 text-center space-y-3">
          <div class="text-xs font-bold text-stone-700">Scan QRIS dari Mobile Banking atau E-Wallet Anda</div>
          <div class="w-40 h-40 mx-auto bg-white p-3 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-center">
            <svg viewBox="0 0 100 100" class="w-full h-full text-stone-900">
              <rect x="4" y="4" width="28" height="28" rx="4" fill="none" stroke="currentColor" stroke-width="6" />
              <rect x="13" y="13" width="10" height="10" fill="currentColor" />
              <rect x="68" y="4" width="28" height="28" rx="4" fill="none" stroke="currentColor" stroke-width="6" />
              <rect x="77" y="13" width="10" height="10" fill="currentColor" />
              <rect x="4" y="68" width="28" height="28" rx="4" fill="none" stroke="currentColor" stroke-width="6" />
              <rect x="13" y="77" width="10" height="10" fill="currentColor" />
              <rect x="42" y="10" width="8" height="8" fill="currentColor" />
              <rect x="52" y="18" width="8" height="8" fill="currentColor" />
              <rect x="42" y="34" width="16" height="8" fill="currentColor" />
              <rect x="10" y="44" width="14" height="8" fill="currentColor" />
              <rect x="34" y="48" width="10" height="14" fill="currentColor" />
              <rect x="52" y="46" width="16" height="10" fill="currentColor" />
              <rect x="74" y="44" width="18" height="8" fill="currentColor" />
              <rect x="46" y="68" width="12" height="12" fill="currentColor" />
              <rect x="66" y="64" width="10" height="18" fill="currentColor" />
              <rect x="82" y="70" width="12" height="22" fill="currentColor" />
              <rect x="44" y="86" width="18" height="8" fill="currentColor" />
            </svg>
          </div>
          <div class="text-[11px] text-stone-500">Mendukung BCA, Mandiri, BRI, BNI, GoPay, OVO, DANA, dan ShopeePay</div>
        </div>

        <!-- Virtual Account Panel -->
        <div v-else-if="tab === 'va'" class="space-y-3">
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="b in BANKS"
              :key="b.name"
              type="button"
              @click="selectedBank = b.name"
              :class="[
                'px-3 py-2.5 rounded-xl border text-xs font-bold text-left transition cursor-pointer',
                selectedBank === b.name
                  ? 'border-teal-700 bg-teal-50 text-teal-800'
                  : 'border-stone-200 text-stone-700 hover:bg-stone-50',
              ]"
            >
              {{ b.name.replace(' Virtual Account', '') }} VA
            </button>
          </div>
          <div class="p-4 rounded-2xl bg-[#FAF8F4] border border-stone-200 flex items-center justify-between">
            <div>
              <div class="text-[11px] text-stone-500">Nomor {{ activeBank.name }}</div>
              <div class="font-mono font-extrabold text-base text-stone-900 mt-0.5">{{ activeBank.va }}</div>
            </div>
            <button
              type="button"
              @click="copyVa"
              class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-teal-700 hover:bg-teal-50 cursor-pointer"
            >
              <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-600" />
              <Copy v-else class="w-3.5 h-3.5" />
              {{ copied ? 'Tersalin' : 'Salin' }}
            </button>
          </div>
        </div>

        <!-- E-Wallet Panel -->
        <div v-else class="space-y-3">
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="w in WALLETS"
              :key="w"
              type="button"
              @click="selectedWallet = w"
              :class="[
                'px-3.5 py-3 rounded-xl border text-xs font-extrabold transition cursor-pointer',
                selectedWallet === w
                  ? 'border-teal-700 bg-teal-50 text-teal-800'
                  : 'border-stone-200 text-stone-700 hover:bg-stone-50',
              ]"
            >
              {{ w }}
            </button>
          </div>
          <div class="p-3.5 rounded-2xl bg-[#FAF8F4] border border-stone-200 text-xs text-stone-600">
            Anda akan diarahkan ke konfirmasi instan <strong>{{ selectedWallet }}</strong> untuk menyelesaikan pembayaran sebesar <strong>{{ formatRupiah(amount) }}</strong>.
          </div>
        </div>

        <!-- CTA -->
        <div class="pt-2 space-y-2.5">
          <button
            type="button"
            @click="handlePay"
            :disabled="submitting"
            class="w-full py-3.5 rounded-2xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-extrabold text-sm shadow-sm transition cursor-pointer"
          >
            {{ submitting ? 'Memverifikasi Pembayaran...' : `Konfirmasi Bayar via ${finalMethodLabel}` }}
          </button>
          <p class="text-[11px] text-stone-500 flex items-center justify-center gap-1">
            <ShieldCheck class="w-3.5 h-3.5 text-emerald-600" />
            Pembayaran terenkripsi · Reservasi otomatis terkonfirmasi setelah bayar
          </p>
        </div>
      </div>
      </div>
    </div>
  </Transition>
</template>
