<script setup>
import { ref, onMounted } from 'vue';
import { ShieldCheck, CheckCircle2, XCircle, TrendingUp, Users, Receipt, Trash2 } from 'lucide-vue-next';
import { apiRequest, formatRupiah, formatTanggal, CATEGORY_LABELS } from '../api.js';

const activeTab = ref('verification');
const overview = ref(null);
const loading = ref(true);
const feedback = ref('');
const error = ref('');

async function loadOverview() {
  loading.value = true;
  error.value = '';
  try {
    overview.value = await apiRequest('/admin/overview');
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function verifyPartner(partnerId, status) {
  const note =
    status === 'verified'
      ? 'Dokumen izin praktik dan profil mitra telah diverifikasi oleh Admin.'
      : prompt('Masukkan alasan penolakan dokumen:') || 'Dokumen izin belum lengkap.';
  try {
    await apiRequest(`/admin/partners/${partnerId}/verify`, {
      method: 'PATCH',
      body: { status, note },
    });
    feedback.value = `Status mitra berhasil diubah menjadi ${status.toUpperCase()}.`;
    await loadOverview();
  } catch (err) {
    error.value = err.message;
  }
}

async function executeUserDeletion(userId) {
  if (!confirm('Eksekusi penghapusan data pengguna ini secara permanen sesuai UU No. 27 Tahun 2022?')) return;
  try {
    const res = await apiRequest(`/admin/users/${userId}`, { method: 'DELETE' });
    feedback.value = res.message;
    await loadOverview();
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(loadOverview);
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div class="mb-6">
      <div class="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-teal-700 mb-1">
        <ShieldCheck class="w-4 h-4" /> Panel Admin Platform (F-15)
      </div>
      <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">Verifikasi Mitra, Transaksi & Metrik Bisnis</h1>
    </div>

    <div v-if="feedback" class="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">{{ feedback }}</div>
    <div v-if="error" class="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">{{ error }}</div>

    <div v-if="loading" class="py-12 text-center text-slate-500 text-sm">Memuat data admin...</div>

    <template v-else-if="overview">
      <!-- KPI Cards & BEP Progress (Bagian 13 PRD) -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="text-xs font-semibold text-slate-500">Mitra Terverifikasi / Pending</div>
          <div class="text-2xl font-extrabold text-slate-900 mt-1">
            {{ overview.metrics.verified_partners }}
            <span class="text-sm font-bold text-amber-600">/ {{ overview.metrics.pending_partners }} pending</span>
          </div>
          <div class="text-xs text-slate-500 mt-1">{{ overview.metrics.active_subscribers }} mitra berlangganan aktif</div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="text-xs font-semibold text-slate-500">Komisi Platform (10%)</div>
          <div class="text-2xl font-extrabold text-teal-700 mt-1">{{ formatRupiah(overview.metrics.total_commission) }}</div>
          <div class="text-xs text-slate-500 mt-1">Dari {{ overview.metrics.paid_transactions }} transaksi (GMV {{ formatRupiah(overview.metrics.total_gmv) }})</div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 p-5">
          <div class="text-xs font-semibold text-slate-500">Pendapatan Langganan</div>
          <div class="text-2xl font-extrabold text-indigo-700 mt-1">{{ formatRupiah(overview.metrics.monthly_subscription_revenue) }}</div>
          <div class="text-xs text-slate-500 mt-1">Rp 100.000/mitra/bulan</div>
        </div>

        <div class="bg-slate-900 text-white rounded-2xl p-5">
          <div class="text-xs font-semibold text-teal-300 flex items-center gap-1">
            <TrendingUp class="w-3.5 h-3.5" /> Progres Titik Impas (BEP)
          </div>
          <div class="text-2xl font-extrabold mt-1">{{ overview.metrics.bep_progress_percent }}%</div>
          <div class="w-full bg-slate-700 h-2 rounded-full mt-2 overflow-hidden">
            <div class="bg-teal-400 h-full rounded-full" :style="{ width: overview.metrics.bep_progress_percent + '%' }"></div>
          </div>
          <div class="text-[11px] text-slate-400 mt-1.5">
            Bersih {{ formatRupiah(overview.metrics.total_net_revenue) }} / Biaya tetap {{ formatRupiah(overview.metrics.fixed_monthly_cost) }}
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3">
        <button @click="activeTab = 'verification'" :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer', activeTab === 'verification' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']">
          <ShieldCheck class="w-4 h-4" /> Verifikasi Mitra ({{ overview.partners.length }})
        </button>
        <button @click="activeTab = 'transactions'" :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer', activeTab === 'transactions' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']">
          <Receipt class="w-4 h-4" /> Transaksi & Komisi ({{ overview.transactions.length }})
        </button>
        <button @click="activeTab = 'deletions'" :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer', activeTab === 'deletions' ? 'bg-rose-600 text-white' : 'bg-white text-slate-600 border border-slate-200']">
          <Users class="w-4 h-4" /> Permintaan Hapus Data ({{ overview.deletionRequests.length }})
        </button>
      </div>

      <!-- TAB 1: VERIFIKASI MITRA (F-10) -->
      <div v-if="activeTab === 'verification'" class="space-y-4">
        <div
          v-for="p in overview.partners"
          :key="p.id"
          class="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span
                :class="[
                  'text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full',
                  p.verification_status === 'verified'
                    ? 'bg-emerald-100 text-emerald-800'
                    : p.verification_status === 'pending'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800',
                ]"
              >
                {{ p.verification_status }}
              </span>
              <span class="text-xs font-semibold text-teal-700">{{ CATEGORY_LABELS[p.category] }} · {{ p.area }}</span>
              <span class="text-xs text-slate-500">Langganan: {{ p.subscription_status }}</span>
            </div>
            <h3 class="font-extrabold text-lg text-slate-900 mt-1">{{ p.business_name }}</h3>
            <p class="text-xs text-slate-600">
              Pengelola: {{ p.owner_name }} ({{ p.owner_email }}) · Alamat: {{ p.address }}
            </p>
            <p class="text-xs text-slate-700 mt-1">
              Nomor Izin: <strong>{{ p.license_number || '-' }}</strong> · Dokumen: <strong class="text-teal-700">{{ p.license_doc_name || 'Belum diunggah' }}</strong>
            </p>
          </div>

          <div class="flex flex-wrap gap-2 shrink-0">
            <button
              v-if="p.verification_status !== 'verified'"
              @click="verifyPartner(p.id, 'verified')"
              class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              <CheckCircle2 class="w-4 h-4" /> Setujui & Tampilkan
            </button>
            <button
              v-if="p.verification_status !== 'rejected'"
              @click="verifyPartner(p.id, 'rejected')"
              class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
            >
              <XCircle class="w-4 h-4" /> Tolak / Nonaktifkan
            </button>
          </div>
        </div>
      </div>

      <!-- TAB 2: TRANSAKSI & KOMISI 10% (F-12, F-15) -->
      <div v-else-if="activeTab === 'transactions'" class="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th class="px-4 py-3">Kode / Order</th>
              <th class="px-4 py-3">Mitra & Layanan</th>
              <th class="px-4 py-3">Pemilik</th>
              <th class="px-4 py-3 text-right">Bruto</th>
              <th class="px-4 py-3 text-right">Komisi 10%</th>
              <th class="px-4 py-3 text-right">Biaya PG 1,5%</th>
              <th class="px-4 py-3 text-right">Bersih Mitra</th>
              <th class="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="t in overview.transactions" :key="t.id">
              <td class="px-4 py-3 font-bold text-slate-800">
                <div>{{ t.booking_code }}</div>
                <div class="text-[11px] font-normal text-slate-400">{{ t.midtrans_order_id }}</div>
              </td>
              <td class="px-4 py-3">
                <div class="font-semibold text-slate-800">{{ t.partner_name }}</div>
                <div class="text-slate-500">{{ t.service_name }}</div>
              </td>
              <td class="px-4 py-3 text-slate-700">{{ t.owner_name }}</td>
              <td class="px-4 py-3 text-right font-semibold">{{ formatRupiah(t.gross_amount) }}</td>
              <td class="px-4 py-3 text-right font-bold text-teal-700">{{ formatRupiah(t.platform_commission) }}</td>
              <td class="px-4 py-3 text-right text-slate-500">{{ formatRupiah(t.gateway_fee) }}</td>
              <td class="px-4 py-3 text-right font-semibold text-slate-800">{{ formatRupiah(t.partner_net) }}</td>
              <td class="px-4 py-3">
                <span :class="['px-2 py-0.5 rounded-full text-[10px] font-bold uppercase', t.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800']">
                  {{ t.payment_status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- TAB 3: PERMINTAAN HAPUS DATA (F-17) -->
      <div v-else-if="activeTab === 'deletions'" class="space-y-3">
        <div v-if="overview.deletionRequests.length === 0" class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Tidak ada permintaan penghapusan data pribadi saat ini.
        </div>
        <div
          v-for="u in overview.deletionRequests"
          :key="u.id"
          class="bg-white rounded-2xl border border-rose-200 p-5 flex items-center justify-between gap-4"
        >
          <div>
            <div class="font-bold text-slate-900">{{ u.name }} ({{ u.email }})</div>
            <div class="text-xs text-slate-500">Peran: {{ u.role }} · Alasan: {{ u.deletion_reason }}</div>
          </div>
          <button
            @click="executeUserDeletion(u.id)"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
          >
            <Trash2 class="w-4 h-4" /> Hapus Permanen
          </button>
        </div>
      </div>
    </template>
  </div>
</template>
