<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  PawPrint,
  CalendarCheck,
  History,
  BellRing,
  ShieldAlert,
  Plus,
  Trash2,
  Syringe,
  ExternalLink,
  RefreshCw,
  MessageCircle,
  Star,
} from 'lucide-vue-next';
import { apiRequest, formatRupiah, formatTanggal, STATUS_LABELS } from '../api.js';
import { useAuthStore } from '../stores/auth.js';
import ChatDrawer from '../components/ChatDrawer.vue';

const auth = useAuthStore();
const router = useRouter();

const activeTab = ref('pets');
const pets = ref([]);
const bookings = ref([]);
const history = ref([]);
const reminders = ref([]);
const chatThreads = ref([]);
const activeChatPartner = ref(null);
const filterPetId = ref('');
const loading = ref(true);
const feedback = ref('');
const error = ref('');

// Form Tambah Hewan (F-03)
const showPetForm = ref(false);
const newPet = ref({ name: '', species: 'Kucing', breed: '', birthDate: '', weightKg: '', notes: '' });

// Form Tambah Catatan Vaksin / Pemeriksaan (F-04)
const recordPetId = ref(null);
const newRecord = ref({
  recordType: 'vaksin',
  title: '',
  performedDate: new Date().toISOString().slice(0, 10),
  nextDueDate: '',
  vetOrClinic: '',
  notes: '',
});

// Form Hapus Data (F-17)
const deleteReason = ref('');

async function loadAll() {
  loading.value = true;
  error.value = '';
  try {
    const [petsRes, bookingsRes, historyRes, remRes, chatRes] = await Promise.all([
      apiRequest('/pets'),
      apiRequest('/bookings/my'),
      apiRequest(`/pets/history/all${filterPetId.value ? `?petId=${filterPetId.value}` : ''}`),
      apiRequest('/reminders'),
      apiRequest('/chat/threads'),
    ]);
    pets.value = petsRes.pets;
    bookings.value = bookingsRes.bookings;
    history.value = historyRes.history;
    reminders.value = remRes.reminders;
    chatThreads.value = chatRes.threads;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function addPet() {
  error.value = '';
  try {
    await apiRequest('/pets', { method: 'POST', body: newPet.value });
    newPet.value = { name: '', species: 'Kucing', breed: '', birthDate: '', weightKg: '', notes: '' };
    showPetForm.value = false;
    feedback.value = 'Profil hewan berhasil ditambahkan.';
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function deletePet(id) {
  if (!confirm('Hapus profil hewan beserta catatan kesehatannya?')) return;
  try {
    await apiRequest(`/pets/${id}`, { method: 'DELETE' });
    feedback.value = 'Profil hewan dihapus.';
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function addHealthRecord(petId) {
  error.value = '';
  try {
    await apiRequest(`/pets/${petId}/records`, { method: 'POST', body: newRecord.value });
    recordPetId.value = null;
    newRecord.value = {
      recordType: 'vaksin',
      title: '',
      performedDate: new Date().toISOString().slice(0, 10),
      nextDueDate: '',
      vetOrClinic: '',
      notes: '',
    };
    feedback.value = 'Catatan kesehatan tersimpan & jadwal pengingat diperbarui.';
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function cancelBooking(id) {
  if (!confirm('Batalkan reservasi ini? Pengembalian dana akan diproses dalam 1 hari kerja.')) return;
  try {
    await apiRequest(`/bookings/${id}/status`, { method: 'PATCH', body: { status: 'dibatalkan' } });
    feedback.value = 'Reservasi dibatalkan. Pengembalian dana diproses (maks. 1 hari).';
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function runReminderCheck() {
  try {
    const res = await apiRequest('/reminders/run-check', { method: 'POST', body: { simulateMode: 'whatsapp' } });
    feedback.value = res.message;
    await loadAll();
  } catch (err) {
    error.value = err.message;
  }
}

async function filterHistory() {
  const res = await apiRequest(`/pets/history/all${filterPetId.value ? `?petId=${filterPetId.value}` : ''}`);
  history.value = res.history;
}

async function requestDeletion(immediate) {
  const msg = immediate
    ? 'Yakin hapus seluruh akun & data hewan secara permanen sekarang?'
    : 'Ajukan permintaan penghapusan data pribadi ke Admin?';
  if (!confirm(msg)) return;
  try {
    const res = await apiRequest('/auth/deletion-request', {
      method: 'POST',
      body: { reason: deleteReason.value || 'Permintaan pemilik data (UU PDP)', immediate },
    });
    if (res.deleted) {
      auth.logout();
      router.push('/');
    } else {
      feedback.value = res.message;
      await auth.refreshProfile();
    }
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(loadAll);
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">Dasbor Pemilik Hewan</h1>
        <p class="text-sm text-slate-600 mt-0.5">Halo, {{ auth.user?.name }} · Kelola anabul, jadwal vaksin, dan reservasi Anda.</p>
      </div>
      <RouterLink
        to="/layanan"
        class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold shadow-sm transition"
      >
        + Buat Reservasi Baru
      </RouterLink>
    </div>

    <div v-if="feedback" class="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
      {{ feedback }}
    </div>
    <div v-if="error" class="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
      {{ error }}
    </div>

    <!-- Tabs -->
    <div class="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3">
      <button
        @click="activeTab = 'pets'"
        :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition', activeTab === 'pets' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']"
      >
        <PawPrint class="w-4 h-4" /> Hewan & Vaksin ({{ pets.length }})
      </button>
      <button
        @click="activeTab = 'bookings'"
        :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition', activeTab === 'bookings' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']"
      >
        <CalendarCheck class="w-4 h-4" /> Reservasi ({{ bookings.length }})
      </button>
      <button
        @click="activeTab = 'history'"
        :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition', activeTab === 'history' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']"
      >
        <History class="w-4 h-4" /> Riwayat Perawatan ({{ history.length }})
      </button>
      <button
        @click="activeTab = 'reminders'"
        :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition', activeTab === 'reminders' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']"
      >
        <BellRing class="w-4 h-4" /> Pengingat ({{ reminders.length }})
      </button>
      <button
        @click="activeTab = 'chat'"
        :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition', activeTab === 'chat' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200']"
      >
        <MessageCircle class="w-4 h-4" /> Pesan Chat ({{ chatThreads.length }})
      </button>
      <button
        @click="activeTab = 'privacy'"
        :class="['inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition', activeTab === 'privacy' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200']"
      >
        <ShieldAlert class="w-4 h-4" /> Privasi & Hapus Data
      </button>
    </div>

    <div v-if="loading" class="py-12 text-center text-slate-500 text-sm">Memuat data dasbor...</div>

    <!-- TAB 1: PROFIL HEWAN & CATATAN VAKSIN (F-03, F-04) -->
    <div v-else-if="activeTab === 'pets'" class="space-y-6">
      <div class="flex justify-between items-center">
        <h2 class="text-lg font-extrabold text-slate-900">Daftar Hewan Peliharaan</h2>
        <button
          @click="showPetForm = !showPetForm"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
        >
          <Plus class="w-4 h-4" /> Tambah Hewan
        </button>
      </div>

      <form v-if="showPetForm" @submit.prevent="addPet" class="bg-white p-5 rounded-2xl border border-teal-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input v-model="newPet.name" required placeholder="Nama Hewan (misal: Mochi)" class="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <select v-model="newPet.species" class="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option>Kucing</option>
          <option>Anjing</option>
          <option>Kelinci</option>
          <option>Burung</option>
          <option>Lainnya</option>
        </select>
        <input v-model="newPet.breed" placeholder="Ras (misal: Persia)" class="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <input v-model="newPet.birthDate" type="date" class="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <input v-model="newPet.weightKg" type="number" step="0.1" placeholder="Berat (kg)" class="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <input v-model="newPet.notes" placeholder="Catatan alergi/perilaku" class="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <div class="sm:col-span-3 flex justify-end gap-2">
          <button type="button" @click="showPetForm = false" class="px-4 py-2 text-xs font-bold text-slate-600">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer">Simpan Hewan</button>
        </div>
      </form>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div v-for="pet in pets" :key="pet.id" class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="text-lg font-extrabold text-slate-900">{{ pet.name }}</h3>
              <p class="text-xs text-slate-500">
                {{ pet.species }} · {{ pet.breed || 'Ras umum' }}
                <span v-if="pet.weight_kg"> · {{ pet.weight_kg }} kg</span>
                <span v-if="pet.birth_date"> · Lahir {{ formatTanggal(pet.birth_date) }}</span>
              </p>
              <p v-if="pet.notes" class="text-xs text-slate-600 mt-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg">{{ pet.notes }}</p>
            </div>
            <button @click="deletePet(pet.id)" class="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer" title="Hapus hewan">
              <Trash2 class="w-4 h-4" />
            </button>
          </div>

          <div class="mt-4 pt-4 border-t border-slate-100">
            <div class="flex items-center justify-between mb-2.5">
              <span class="text-xs font-bold text-slate-700 flex items-center gap-1">
                <Syringe class="w-3.5 h-3.5 text-teal-600" /> Catatan Vaksin & Pemeriksaan
              </span>
              <button
                @click="recordPetId = recordPetId === pet.id ? null : pet.id"
                class="text-xs font-bold text-teal-700 hover:underline cursor-pointer"
              >
                + Tambah Catatan
              </button>
            </div>

            <form
              v-if="recordPetId === pet.id"
              @submit.prevent="addHealthRecord(pet.id)"
              class="mb-3 p-3 rounded-xl bg-teal-50/60 border border-teal-200 space-y-2"
            >
              <div class="grid grid-cols-2 gap-2">
                <select v-model="newRecord.recordType" class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
                  <option value="vaksin">Vaksin</option>
                  <option value="pemeriksaan">Pemeriksaan</option>
                  <option value="grooming">Grooming</option>
                </select>
                <input v-model="newRecord.title" required placeholder="Judul (misal: Vaksin Rabies)" class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block text-[10px] text-slate-500">Tanggal Dilakukan</label>
                  <input v-model="newRecord.performedDate" required type="date" class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label class="block text-[10px] text-slate-500">Jadwal Berikutnya (untuk pengingat)</label>
                  <input v-model="newRecord.nextDueDate" type="date" class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
              </div>
              <input v-model="newRecord.vetOrClinic" placeholder="Nama Klinik / Dokter" class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              <div class="flex justify-end gap-2">
                <button type="button" @click="recordPetId = null" class="text-xs text-slate-500">Batal</button>
                <button type="submit" class="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold cursor-pointer">Simpan</button>
              </div>
            </form>

            <div v-if="pet.health_records.length === 0" class="text-xs text-slate-400">Belum ada catatan vaksin atau pemeriksaan.</div>
            <div v-else class="space-y-2">
              <div v-for="rec in pet.health_records" :key="rec.id" class="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-slate-800">{{ rec.title }}</span>
                  <span class="uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-800">{{ rec.record_type }}</span>
                </div>
                <div class="text-slate-500 mt-1">
                  Dilakukan: {{ formatTanggal(rec.performed_date) }}
                  <span v-if="rec.next_due_date" class="ml-2 text-amber-700 font-semibold">
                    · Jadwal berikutnya: {{ formatTanggal(rec.next_due_date) }}
                  </span>
                </div>
                <div v-if="rec.vet_or_clinic" class="text-slate-500">{{ rec.vet_or_clinic }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- TAB 2: STATUS RESERVASI (F-08, F-14) -->
    <div v-else-if="activeTab === 'bookings'" class="space-y-4">
      <div v-if="bookings.length === 0" class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Belum ada reservasi.
      </div>
      <div
        v-for="b in bookings"
        :key="b.id"
        class="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-extrabold text-sm text-teal-700">{{ b.booking_code }}</span>
            <span
              :class="[
                'text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase',
                b.status === 'dikonfirmasi'
                  ? 'bg-emerald-100 text-emerald-800'
                  : b.status === 'selesai'
                  ? 'bg-teal-100 text-teal-800'
                  : b.status === 'dibatalkan'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-800',
              ]"
            >
              {{ STATUS_LABELS[b.status] }}
            </span>
          </div>
          <h3 class="font-bold text-slate-900 mt-1">{{ b.service_name }} — {{ b.partner_name }}</h3>
          <p class="text-xs text-slate-600 mt-0.5">
            Hewan: <strong>{{ b.pet_name }}</strong> · {{ formatTanggal(b.booking_date) }} pukul {{ b.slot_time }} · {{ formatRupiah(b.total_price) }}
          </p>
          <p v-if="b.refund_status" class="text-xs text-rose-600 font-medium mt-1">{{ b.refund_status }}</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <RouterLink
            :to="`/konfirmasi/${b.booking_code}`"
            class="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
          >
            <ExternalLink class="w-3.5 h-3.5" /> Bukti Cadangan
          </RouterLink>
          <button
            v-if="b.status === 'diajukan' || b.status === 'dikonfirmasi'"
            @click="cancelBooking(b.id)"
            class="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
          >
            Batalkan
          </button>
        </div>
      </div>
    </div>

    <!-- TAB 3: RIWAYAT PERAWATAN (F-05) -->
    <div v-else-if="activeTab === 'history'" class="space-y-4">
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-lg font-extrabold text-slate-900">Riwayat Perawatan Selesai</h2>
        <select v-model="filterPetId" @change="filterHistory" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold">
          <option value="">Semua Hewan</option>
          <option v-for="p in pets" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </div>
      <div v-if="history.length === 0" class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Belum ada riwayat perawatan selesai untuk filter ini.
      </div>
      <div v-for="h in history" :key="h.id" class="bg-white rounded-2xl border border-slate-200 p-5">
        <div class="flex items-center justify-between text-xs text-slate-500">
          <span>{{ formatTanggal(h.booking_date) }} · {{ h.booking_code }}</span>
          <span class="font-bold text-teal-700">{{ formatRupiah(h.total_price) }}</span>
        </div>
        <h3 class="font-bold text-slate-900 mt-1">{{ h.service_name }}</h3>
        <p class="text-xs text-slate-600 mt-0.5">
          Anabul: <strong>{{ h.pet_name }}</strong> · Mitra: {{ h.partner_name }} ({{ h.partner_area }})
        </p>
      </div>
    </div>

    <!-- TAB 4: PENGINGAT JADWAL (F-09) -->
    <div v-else-if="activeTab === 'reminders'" class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-slate-900">Pengingat Otomatis (H-3 & H-1)</h2>
          <p class="text-xs text-slate-500">Sistem cron bersifat idempotent agar pengingat tidak terkirim ganda.</p>
        </div>
        <button
          @click="runReminderCheck"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
        >
          <RefreshCw class="w-3.5 h-3.5" /> Sinkronisasi Pengingat Sekarang
        </button>
      </div>

      <div v-if="reminders.length === 0" class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Belum ada pengingat yang dijadwalkan.
      </div>
      <div v-for="r in reminders" :key="r.id" class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="text-[11px] font-extrabold px-2 py-0.5 rounded bg-amber-100 text-amber-800">{{ r.trigger_label }}</span>
            <span class="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">Kanal: {{ r.channel_used }}</span>
          </div>
          <p class="font-bold text-sm text-slate-900 mt-1">{{ r.title }}</p>
          <p class="text-xs text-slate-500">Jatuh tempo: {{ formatTanggal(r.due_date) }}</p>
        </div>
        <RouterLink
          v-if="r.fallback_url"
          :to="r.fallback_url"
          class="text-xs font-bold text-teal-700 hover:underline shrink-0"
        >
          Buka Tautan →
        </RouterLink>
      </div>
    </div>

    <!-- TAB 4B: PESAN CHAT DENGAN MITRA -->
    <div v-else-if="activeTab === 'chat'" class="space-y-3">
      <h2 class="text-lg font-extrabold text-slate-900">Percakapan dengan Mitra Layanan</h2>
      <div v-if="chatThreads.length === 0" class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Belum ada percakapan. Buka halaman detail mitra dan klik "Chat dengan Tempat Ini" untuk memulai percakapan.
      </div>
      <div
        v-for="t in chatThreads"
        :key="t.partner_id"
        class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4 hover:border-teal-300 transition"
      >
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="font-bold text-slate-900 text-sm">{{ t.partner_name }}</span>
            <span class="text-xs text-slate-400">· {{ t.partner_area }}</span>
            <span v-if="t.unread_count > 0" class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
              {{ t.unread_count }} baru
            </span>
          </div>
          <p class="text-xs text-slate-600 truncate mt-1">{{ t.last_message }}</p>
        </div>
        <button
          @click="activeChatPartner = t"
          class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shrink-0 cursor-pointer"
        >
          Buka Chat
        </button>
      </div>
    </div>

    <!-- TAB 5: PRIVASI & HAPUS DATA (F-02, F-17) -->
    <div v-else-if="activeTab === 'privacy'" class="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-5">
      <div>
        <h2 class="text-lg font-extrabold text-slate-900">Pelindungan Data Pribadi (UU No. 27 Tahun 2022)</h2>
        <p class="text-sm text-slate-600 mt-1">
          Status persetujuan data pribadi: <strong class="text-emerald-700">Disetujui</strong>
          <span v-if="auth.user?.consent_at"> pada {{ formatTanggal(auth.user.consent_at) }}</span>.
        </p>
      </div>

      <div class="pt-4 border-t border-slate-200 space-y-3">
        <h3 class="font-bold text-sm text-rose-700">Permintaan Penghapusan Akun & Data (F-17)</h3>
        <p class="text-xs text-slate-600">
          Anda dapat mengajukan penghapusan akun, profil hewan, serta seluruh riwayat data pribadi Anda kapan saja.
        </p>
        <div v-if="auth.user?.deletion_requested" class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-semibold">
          Permintaan penghapusan data Anda sedang menunggu diproses oleh Admin Platform.
        </div>
        <textarea
          v-model="deleteReason"
          rows="2"
          placeholder="Alasan penghapusan data (opsional)..."
          class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
        ></textarea>
        <div class="flex flex-wrap gap-3">
          <button
            @click="requestDeletion(false)"
            class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
          >
            Ajukan Hapus Data ke Admin
          </button>
          <button
            @click="requestDeletion(true)"
            class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
          >
            Hapus Akun & Data Permanen Sekarang
          </button>
        </div>
      </div>
    </div>
    <ChatDrawer
      :open="Boolean(activeChatPartner)"
      :partner-id="activeChatPartner?.partner_id"
      :title="activeChatPartner?.partner_name || 'Chat Mitra'"
      :subtitle="activeChatPartner?.partner_area || ''"
      @close="activeChatPartner = null; loadAll()"
    />
  </div>
</template>
