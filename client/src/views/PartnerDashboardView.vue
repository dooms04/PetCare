<script setup>
import { ref, onMounted } from 'vue';
import {
  CalendarCheck,
  Briefcase,
  Building2,
  Crown,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Trash2,
  Gift,
  MessageCircle,
} from 'lucide-vue-next';
import { apiRequest, formatRupiah, formatTanggal, CATEGORY_LABELS, TEGAL_AREAS, STATUS_LABELS } from '../api.js';
import ChatDrawer from '../components/ChatDrawer.vue';

const activeTab = ref('bookings');
const data = ref(null);
const chatThreads = ref([]);
const activeChatOwner = ref(null);
const completingBookingId = ref(null);
const completeForm = ref({ nextDueDate: '', medicalNotes: '' });
const loading = ref(true);
const feedback = ref('');
const error = ref('');

// Forms
const newService = ref({ name: '', description: '', price: 100000, durationMinutes: 60 });
const newSlot = ref({ slotTime: '', maxCapacity: 2 });
const profileForm = ref({});

async function loadDashboard() {
  loading.value = true;
  error.value = '';
  try {
    const [res, chatRes] = await Promise.all([
      apiRequest('/partners/me/dashboard'),
      apiRequest('/chat/threads'),
    ]);
    data.value = res;
    chatThreads.value = chatRes.threads;
    profileForm.value = {
      businessName: res.partner.business_name,
      area: res.partner.area,
      address: res.partner.address,
      whatsapp: res.partner.whatsapp,
      description: res.partner.description,
      operatingHours: res.partner.operating_hours,
      cageCapacity: res.partner.cage_capacity,
      licenseNumber: res.partner.license_number,
      licenseDocName: res.partner.license_doc_name,
    };
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

function startComplete(booking) {
  const next = new Date();
  next.setDate(next.getDate() + (data.value?.partner?.category === 'grooming' ? 30 : 90));
  completingBookingId.value = booking.id;
  completeForm.value = {
    nextDueDate: next.toISOString().slice(0, 10),
    medicalNotes: '',
  };
}

async function updateBookingStatus(bookingId, status, extra = {}) {
  try {
    await apiRequest(`/bookings/${bookingId}/status`, { method: 'PATCH', body: { status, ...extra } });
    completingBookingId.value = null;
    feedback.value =
      status === 'selesai'
        ? 'Perawatan selesai! Riwayat hewan, jadwal kontrol berikutnya, dan notifikasi web pemilik telah diperbarui.'
        : `Status reservasi berhasil diperbarui menjadi ${status.toUpperCase()}.`;
    await loadDashboard();
  } catch (err) {
    error.value = err.message;
  }
}

async function addService() {
  try {
    await apiRequest('/partners/me/services', { method: 'POST', body: newService.value });
    newService.value = { name: '', description: '', price: 100000, durationMinutes: 60 };
    feedback.value = 'Layanan baru ditambahkan.';
    await loadDashboard();
  } catch (err) {
    error.value = err.message;
  }
}

async function removeService(id) {
  await apiRequest(`/partners/me/services/${id}`, { method: 'DELETE' });
  await loadDashboard();
}

async function addSlot() {
  try {
    await apiRequest('/partners/me/slots', { method: 'POST', body: newSlot.value });
    newSlot.value = { slotTime: '', maxCapacity: 2 };
    feedback.value = 'Slot jadwal & kapasitas diperbarui.';
    await loadDashboard();
  } catch (err) {
    error.value = err.message;
  }
}

async function removeSlot(id) {
  await apiRequest(`/partners/me/slots/${id}`, { method: 'DELETE' });
  await loadDashboard();
}

async function saveProfile() {
  try {
    await apiRequest('/partners/me/profile', { method: 'PUT', body: profileForm.value });
    feedback.value = 'Profil usaha & dokumen izin berhasil disimpan.';
    await loadDashboard();
  } catch (err) {
    error.value = err.message;
  }
}

async function activateSubscription() {
  try {
    const res = await apiRequest('/partners/me/subscription/activate', { method: 'POST' });
    feedback.value = res.message;
    await loadDashboard();
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(loadDashboard);
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div v-if="loading" class="py-12 text-center text-slate-500 text-sm">Memuat dasbor mitra...</div>
    <div v-else-if="!data" class="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm">{{ error }}</div>

    <template v-else>
      <!-- Header & Verification Status Banner (F-10) -->
      <div class="mb-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span class="text-xs font-bold text-teal-700 uppercase">{{ CATEGORY_LABELS[data.partner.category] }} · {{ data.partner.area }}</span>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">{{ data.partner.business_name }}</h1>
          </div>
          <div class="text-right">
            <div class="text-xs text-slate-500">Pendapatan Bersih Mitra</div>
            <div class="text-xl font-extrabold text-teal-700">{{ formatRupiah(data.revenueSummary.total_net) }}</div>
          </div>
        </div>

        <div
          v-if="data.partner.verification_status === 'pending'"
          class="mt-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-3"
        >
          <Clock class="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Menunggu Verifikasi Admin (F-10):</strong> Layanan Anda <strong>belum tampil</strong> di halaman pencarian publik sampai dokumen izin praktik ({{ data.partner.license_number || 'belum diisi' }}) diverifikasi oleh Admin Platform.
          </div>
        </div>
        <div
          v-else-if="data.partner.verification_status === 'rejected'"
          class="mt-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex items-start gap-3"
        >
          <AlertTriangle class="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <strong>Verifikasi Ditolak:</strong> {{ data.partner.verification_note }}. Silakan perbarui dokumen izin pada tab Profil & Izin.
          </div>
        </div>
        <div
          v-else
          class="mt-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 class="w-4 h-4 text-emerald-600" />
          Mitra Terverifikasi — Layanan Anda aktif tampil di pencarian publik Kota Tegal.
        </div>
      </div>

      <div v-if="feedback" class="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">{{ feedback }}</div>
      <div v-if="error" class="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">{{ error }}</div>

      <!-- Tabs -->
      <div class="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3">
        <button @click="activeTab = 'bookings'" :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer', activeTab === 'bookings' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']">
          <CalendarCheck class="w-4 h-4" /> Reservasi Masuk ({{ data.bookings.length }})
        </button>
        <button @click="activeTab = 'chat'" :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer', activeTab === 'chat' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']">
          <MessageCircle class="w-4 h-4" /> Pesan Masuk ({{ chatThreads.length }})
        </button>
        <button @click="activeTab = 'services'" :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer', activeTab === 'services' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']">
          <Briefcase class="w-4 h-4" /> Layanan & Slot Jadwal
        </button>
        <button @click="activeTab = 'profile'" :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer', activeTab === 'profile' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']">
          <Building2 class="w-4 h-4" /> Profil & Izin Praktik
        </button>
        <button @click="activeTab = 'subscription'" :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer', activeTab === 'subscription' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200']">
          <Crown class="w-4 h-4" /> Langganan & Rujukan
        </button>
      </div>

      <!-- TAB 1: RESERVASI MASUK -->
      <div v-if="activeTab === 'bookings'" class="space-y-4">
        <div v-if="data.bookings.length === 0" class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Belum ada reservasi masuk.
        </div>
        <div
          v-for="b in data.bookings"
          :key="b.id"
          class="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <div>
            <div class="flex items-center gap-2">
              <span class="font-extrabold text-sm text-teal-700">{{ b.booking_code }}</span>
              <span class="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">{{ STATUS_LABELS[b.status] }}</span>
            </div>
            <h3 class="font-bold text-slate-900 mt-1">{{ b.service_name }}</h3>
            <p class="text-xs text-slate-600 mt-0.5">
              Pemilik: <strong>{{ b.owner_name }}</strong> ({{ b.owner_whatsapp }}) · Hewan: <strong>{{ b.pet_name }}</strong> ({{ b.pet_species }})
            </p>
            <p class="text-xs text-slate-500 mt-0.5">
              Jadwal: {{ formatTanggal(b.booking_date) }} · {{ b.slot_time }} · Bruto {{ formatRupiah(b.total_price) }} · Komisi 10%: {{ formatRupiah(b.platform_commission) }} · Bersih: <strong class="text-teal-700">{{ formatRupiah(b.partner_net) }}</strong>
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              v-if="b.status === 'dikonfirmasi'"
              @click="startComplete(b)"
              class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              Selesai & Jadwalkan Kontrol
            </button>
            <button
              v-if="b.status === 'diajukan' || b.status === 'dikonfirmasi'"
              @click="updateBookingStatus(b.id, 'dibatalkan')"
              class="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
            >
              Batalkan
            </button>
          </div>
          <!-- Form Catatan Periksa & Jadwal Kontrol Berikutnya -->
          <div
            v-if="completingBookingId === b.id"
            class="w-full mt-3 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5"
          >
            <div class="text-xs font-extrabold text-emerald-900">
              Catat Hasil Periksa & Jadwal Kontrol/Vaksin Berikutnya (otomatis kirim notifikasi web ke pemilik)
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Tanggal Jadwal Berikutnya</label>
                <input v-model="completeForm.nextDueDate" type="date" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Catatan Dokter / Groomer</label>
                <input v-model="completeForm.medicalNotes" placeholder="Misal: Kondisi sehat, lanjut vaksin booster" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
              </div>
            </div>
            <div class="flex justify-end gap-2">
              <button type="button" @click="completingBookingId = null" class="px-3 py-1.5 text-xs font-bold text-slate-600 cursor-pointer">Batal</button>
              <button
                type="button"
                @click="updateBookingStatus(b.id, 'selesai', completeForm)"
                class="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Simpan Selesai & Kirim Notifikasi
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 1B: PESAN MASUK CHAT -->
      <div v-else-if="activeTab === 'chat'" class="space-y-3">
        <h2 class="text-lg font-extrabold text-slate-900">Pesan Masuk dari Pemilik Hewan</h2>
        <div v-if="chatThreads.length === 0" class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Belum ada pesan chat masuk dari pelanggan.
        </div>
        <div
          v-for="t in chatThreads"
          :key="t.owner_id"
          class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4"
        >
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="font-bold text-sm text-slate-900">{{ t.owner_name }}</span>
              <span class="text-xs text-slate-400">· {{ t.owner_whatsapp }}</span>
              <span v-if="t.unread_count > 0" class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                {{ t.unread_count }} baru
              </span>
            </div>
            <p class="text-xs text-slate-600 truncate mt-1">{{ t.last_message }}</p>
          </div>
          <button
            @click="activeChatOwner = t"
            class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Balas Pesan
          </button>
        </div>
      </div>

      <!-- TAB 2: LAYANAN & SLOT JADWAL (F-11) -->
      <div v-else-if="activeTab === 'services'" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 class="text-lg font-extrabold text-slate-900">Daftar Paket Layanan</h2>
          <form @submit.prevent="addService" class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <input v-model="newService.name" required placeholder="Nama Layanan (misal: Grooming Lengkap)" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
            <input v-model="newService.description" placeholder="Deskripsi singkat" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
            <div class="grid grid-cols-2 gap-2">
              <input v-model.number="newService.price" required type="number" min="10000" placeholder="Harga (Rp)" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
              <input v-model.number="newService.durationMinutes" type="number" min="15" placeholder="Durasi (menit)" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
            </div>
            <button type="submit" class="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold cursor-pointer">
              <Plus class="w-3.5 h-3.5" /> Tambah Layanan
            </button>
          </form>

          <div class="space-y-2">
            <div v-for="s in data.services" :key="s.id" class="flex items-center justify-between p-3 rounded-xl border border-slate-200">
              <div>
                <div class="font-bold text-sm text-slate-900">{{ s.name }}</div>
                <div class="text-xs text-slate-500">{{ formatRupiah(s.price) }} · {{ s.duration_minutes }} menit</div>
              </div>
              <button @click="removeService(s.id)" class="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer">
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 class="text-lg font-extrabold text-slate-900">Slot Jadwal & Kapasitas</h2>
          <p class="text-xs text-slate-500">
            Atur jam praktik atau kapasitas kandang per slot agar sistem otomatis mencegah pesanan melebihi daya tampung.
          </p>
          <form @submit.prevent="addSlot" class="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-3 gap-2">
            <input v-model="newSlot.slotTime" required placeholder="Jam (misal: 14:00)" class="col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
            <input v-model.number="newSlot.maxCapacity" required type="number" min="1" placeholder="Kapasitas" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
            <button type="submit" class="col-span-3 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold cursor-pointer">
              <Plus class="w-3.5 h-3.5" /> Simpan Slot Jadwal
            </button>
          </form>

          <div class="space-y-2">
            <div v-for="slot in data.slots" :key="slot.id" class="flex items-center justify-between p-3 rounded-xl border border-slate-200">
              <div class="text-sm font-bold text-slate-800">{{ slot.slot_time }}</div>
              <div class="flex items-center gap-3">
                <span class="text-xs font-semibold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700">
                  Maks. {{ slot.max_capacity }} slot
                </span>
                <button @click="removeSlot(slot.id)" class="p-1 text-slate-400 hover:text-rose-600 cursor-pointer">
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 3: PROFIL & IZIN PRAKTIK (F-10, F-11) -->
      <form v-else-if="activeTab === 'profile'" @submit.prevent="saveProfile" class="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-4">
        <h2 class="text-lg font-extrabold text-slate-900">Profil Usaha & Dokumen Izin</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Nama Usaha</label>
            <input v-model="profileForm.businessName" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Wilayah Tegal</label>
            <select v-model="profileForm.area" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <option v-for="w in TEGAL_AREAS" :key="w" :value="w">{{ w }}</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Alamat Lengkap</label>
          <input v-model="profileForm.address" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Jam Operasional</label>
            <input v-model="profileForm.operatingHours" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Kapasitas Kandang (jika ada)</label>
            <input v-model.number="profileForm.cageCapacity" type="number" min="0" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">Deskripsi Layanan</label>
          <textarea v-model="profileForm.description" rows="3" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"></textarea>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Nomor Izin Praktik (SIP / NIB)</label>
            <input v-model="profileForm.licenseNumber" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Dokumen Izin Terunggah</label>
            <input v-model="profileForm.licenseDocName" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
        </div>
        <button type="submit" class="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer">
          Simpan Perubahan
        </button>
      </form>

      <!-- TAB 4: LANGGANAN & PROGRAM RUJUKAN (F-13, F-16) -->
      <div v-else-if="activeTab === 'subscription'" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-extrabold text-slate-900">Langganan Mitra (F-13)</h2>
            <span class="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-teal-100 text-teal-800">
              {{ data.subscription?.status === 'trial' ? 'Uji Coba Gratis 30 Hari' : data.subscription?.status }}
            </span>
          </div>
          <p class="text-sm text-slate-600">
            Tarif tetap <strong>Rp 100.000 / bulan</strong> + komisi 10% dari setiap reservasi berhasil.
          </p>
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
            <div class="flex justify-between">
              <span class="text-slate-500">Akhir Masa Uji Coba</span>
              <span class="font-bold">{{ formatTanggal(data.subscription?.trial_ends_at) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">Aktif Hingga</span>
              <span class="font-bold text-teal-700">{{ formatTanggal(data.subscription?.current_period_end) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">Bonus Bulan Rujukan</span>
              <span class="font-bold text-emerald-700">{{ data.subscription?.bonus_months || 0 }} bulan gratis</span>
            </div>
          </div>
          <button
            @click="activateSubscription"
            class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
          >
            Aktifkan / Perpanjang Langganan (Rp 100.000)
          </button>
        </div>

        <div class="bg-slate-900 text-white rounded-2xl p-6 space-y-4">
          <div class="flex items-center gap-2 text-teal-400 text-xs font-bold uppercase">
            <Gift class="w-4 h-4" /> Program Rujukan Mitra (F-16)
          </div>
          <h3 class="text-xl font-extrabold">Ajak Mitra Baru, Dapat 1 Bulan Gratis!</h3>
          <p class="text-xs text-slate-300 leading-relaxed">
            Bagikan kode rujukan Anda ke klinik, grooming, atau penitipan hewan lain di Kota Tegal. Setiap pendaftaran dengan kode ini otomatis menambah 30 hari gratis pada masa langganan Anda.
          </p>
          <div class="p-4 rounded-xl bg-white/10 border border-white/15 flex items-center justify-between">
            <span class="text-xs text-slate-300">Kode Rujukan Anda</span>
            <span class="text-lg font-extrabold tracking-widest text-teal-300">{{ data.partner.referral_code }}</span>
          </div>
          <div>
            <div class="text-xs font-semibold text-slate-400 mb-2">Mitra yang Bergabung Lewat Kode Anda ({{ data.referrals.length }})</div>
            <div v-if="data.referrals.length === 0" class="text-xs text-slate-500">Belum ada mitra yang menggunakan kode Anda.</div>
            <div v-for="ref in data.referrals" :key="ref.id" class="text-xs py-1.5 border-b border-slate-800 flex justify-between">
              <span>{{ ref.business_name }} ({{ ref.area }})</span>
              <span class="text-teal-400 uppercase">{{ ref.verification_status }}</span>
            </div>
          </div>
        </div>
      </div>
      <ChatDrawer
        :open="Boolean(activeChatOwner)"
        :partner-id="data.partner.id"
        :owner-id="activeChatOwner?.owner_id"
        :title="activeChatOwner?.owner_name || 'Chat Pemilik Hewan'"
        :subtitle="activeChatOwner?.owner_whatsapp || ''"
        @close="activeChatOwner = null; loadDashboard()"
      />
    </template>
  </div>
</template>
