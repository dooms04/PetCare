<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ShieldCheck, User, Building2, Lock, Sparkles, CheckCircle2 } from 'lucide-vue-next';
import { apiRequest, TEGAL_AREAS } from '../api.js';
import { useAuthStore } from '../stores/auth.js';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const googleBtnRef = ref(null);
const googlePendingCredential = ref('');
const googleProfile = ref(null);
const googleWhatsapp = ref('');
const googlePrivacyConsent = ref(false);
let googleInitTimer = null;

const mode = ref(route.query.mode === 'register' ? 'register' : 'login');
const role = ref(route.query.role === 'mitra' ? 'mitra' : 'pemilik');

const email = ref('');
const password = ref('');
const name = ref('');
const whatsapp = ref('');
const privacyConsent = ref(false);

// Field Mitra
const businessName = ref('');
const category = ref('klinik');
const area = ref('Tegal Timur');
const address = ref('');
const operatingHours = ref('08:00 - 18:00 WIB');
const cageCapacity = ref(4);
const licenseNumber = ref('');
const licenseDocName = ref('');
const referredByCode = ref('');

const loading = ref(false);
const error = ref('');

function redirectAfterAuth(userRole) {
  if (route.query.redirect) {
    router.push(String(route.query.redirect));
    return;
  }
  if (userRole === 'pemilik') router.push('/dashboard');
  else if (userRole === 'mitra') router.push('/mitra-panel');
  else if (userRole === 'admin') router.push('/admin');
  else router.push('/');
}

async function handleSubmit() {
  error.value = '';
  loading.value = true;
  try {
    if (mode.value === 'login') {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: email.value, password: password.value },
      });
      auth.setSession(data.token, data.user, data.partner);
      redirectAfterAuth(data.user.role);
    } else {
      if (!privacyConsent.value) {
        error.value =
          'Anda wajib menyetujui kebijakan pemrosesan data pribadi (UU No. 27 Tahun 2022) sebelum mendaftar.';
        loading.value = false;
        return;
      }
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: {
          name: name.value,
          email: email.value,
          password: password.value,
          whatsapp: whatsapp.value,
          role: role.value,
          privacyConsent: privacyConsent.value,
          businessName: businessName.value,
          category: category.value,
          area: area.value,
          address: address.value,
          operatingHours: operatingHours.value,
          cageCapacity: cageCapacity.value,
          licenseNumber: licenseNumber.value,
          licenseDocName: licenseDocName.value,
          referredByCode: referredByCode.value,
        },
      });
      auth.setSession(data.token, data.user, data.partner);
      redirectAfterAuth(data.user.role);
    }
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function quickLogin(demoEmail) {
  email.value = demoEmail;
  password.value = 'password123';
  mode.value = 'login';
  await handleSubmit();
}

async function handleGoogleCredential(response) {
  if (!response?.credential) return;
  error.value = '';
  loading.value = true;
  try {
    const data = await apiRequest('/auth/google', {
      method: 'POST',
      body: { credential: response.credential },
    });
    if (data.needsConsent) {
      googlePendingCredential.value = response.credential;
      googleProfile.value = data.googleProfile;
    } else {
      auth.setSession(data.token, data.user, data.partner);
      redirectAfterAuth(data.user.role);
    }
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function completeGoogleSignup() {
  if (!googlePrivacyConsent.value) {
    error.value =
      'Anda wajib menyetujui kebijakan pemrosesan data pribadi (UU No. 27 Tahun 2022) sebelum menyimpan akun.';
    return;
  }
  if (!googleWhatsapp.value.trim()) {
    error.value = 'Nomor WhatsApp wajib diisi untuk pengingat jadwal vaksin & konfirmasi reservasi.';
    return;
  }
  error.value = '';
  loading.value = true;
  try {
    const data = await apiRequest('/auth/google', {
      method: 'POST',
      body: {
        credential: googlePendingCredential.value,
        whatsapp: googleWhatsapp.value.trim(),
        privacyConsent: true,
      },
    });
    auth.setSession(data.token, data.user, data.partner);
    redirectAfterAuth(data.user.role);
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

function initGoogleButton() {
  if (!googleClientId || !googleBtnRef.value) return false;
  if (!window.google?.accounts?.id) return false;
  window.google.accounts.id.initialize({
    client_id: googleClientId,
    callback: handleGoogleCredential,
  });
  googleBtnRef.value.innerHTML = '';
  window.google.accounts.id.renderButton(googleBtnRef.value, {
    theme: 'outline',
    size: 'large',
    shape: 'pill',
    text: 'continue_with',
    locale: 'id',
    width: 340,
  });
  return true;
}

onMounted(() => {
  if (!googleClientId) return;
  if (!initGoogleButton()) {
    let attempts = 0;
    googleInitTimer = setInterval(() => {
      attempts += 1;
      if (initGoogleButton() || attempts > 25) {
        clearInterval(googleInitTimer);
        googleInitTimer = null;
      }
    }, 200);
  }
});

onUnmounted(() => {
  if (googleInitTimer) clearInterval(googleInitTimer);
});
</script>

<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 py-10">
    <div class="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
      <!-- Form Utama -->
      <div class="lg:col-span-3 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div class="flex rounded-xl bg-slate-100 p-1 mb-6">
          <button
            type="button"
            @click="mode = 'login'; error = ''"
            :class="[
              'flex-1 py-2 text-sm font-bold rounded-lg transition cursor-pointer',
              mode === 'login' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600',
            ]"
          >
            Masuk Akun
          </button>
          <button
            type="button"
            @click="mode = 'register'; error = ''"
            :class="[
              'flex-1 py-2 text-sm font-bold rounded-lg transition cursor-pointer',
              mode === 'register' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600',
            ]"
          >
            Daftar Baru
          </button>
        </div>

        <h1 class="text-2xl font-extrabold text-slate-900">
          {{ mode === 'login' ? 'Selamat Datang Kembali' : 'Buat Akun PetCare Connect' }}
        </h1>
        <p class="text-sm text-slate-600 mt-1">
          {{
            mode === 'login'
              ? 'Masuk sebagai Pemilik Hewan, Mitra Layanan, atau Admin.'
              : 'Gratis untuk pemilik hewan. Mitra baru otomatis mendapat uji coba 30 hari gratis.'
          }}
        </p>

        <div v-if="error" class="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {{ error }}
        </div>

        <!-- Langkah Lengkapi Data & Persetujuan UU PDP untuk Akun Google Baru -->
        <form
          v-if="googleProfile"
          @submit.prevent="completeGoogleSignup"
          class="mt-6 p-5 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-4"
        >
          <div class="flex items-center gap-3">
            <img
              v-if="googleProfile.picture"
              :src="googleProfile.picture"
              :alt="googleProfile.name"
              class="w-11 h-11 rounded-full border-2 border-white shadow-xs"
            />
            <div>
              <div class="text-xs font-extrabold text-teal-800 flex items-center gap-1">
                <CheckCircle2 class="w-3.5 h-3.5" /> Akun Google Terverifikasi
              </div>
              <div class="text-sm font-bold text-slate-900">{{ googleProfile.name }}</div>
              <div class="text-xs text-slate-500">{{ googleProfile.email }}</div>
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Nomor WhatsApp (untuk pengingat vaksin & reservasi)</label>
            <input
              v-model="googleWhatsapp"
              required
              type="text"
              placeholder="Contoh: 6281234567890"
              class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
            />
          </div>

          <label class="flex items-start gap-3 cursor-pointer">
            <input
              v-model="googlePrivacyConsent"
              type="checkbox"
              class="mt-1 h-4 w-4 rounded border-teal-400 text-teal-600 focus:ring-teal-500"
            />
            <span class="text-xs text-slate-700 leading-relaxed">
              <strong>Persetujuan Data Pribadi (UU No. 27 Tahun 2022):</strong> Saya menyetujui PetCare Connect menyimpan nama, email Google, nomor WhatsApp, dan data hewan peliharaan saya untuk keperluan reservasi dan pengingat.
            </span>
          </label>

          <div class="flex gap-2">
            <button
              type="button"
              @click="googleProfile = null; googlePendingCredential = ''"
              class="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="loading"
              class="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer"
            >
              {{ loading ? 'Menyimpan...' : 'Selesaikan Pendaftaran Google' }}
            </button>
          </div>
        </form>

        <!-- Tombol Masuk dengan Google -->
        <div v-if="!googleProfile && googleClientId" class="mt-5">
          <div ref="googleBtnRef" class="flex justify-center"></div>
          <div class="relative my-5">
            <div class="absolute inset-0 flex items-center">
              <div class="w-full border-t border-slate-200"></div>
            </div>
            <div class="relative flex justify-center text-xs">
              <span class="bg-white px-3 text-slate-400 font-semibold">atau lanjutkan dengan email</span>
            </div>
          </div>
        </div>

        <form v-if="!googleProfile" @submit.prevent="handleSubmit" class="mt-6 space-y-4">
          <template v-if="mode === 'register'">
            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1.5">Daftar Sebagai</label>
              <div class="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  @click="role = 'pemilik'"
                  :class="[
                    'flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-bold transition cursor-pointer',
                    role === 'pemilik'
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50',
                  ]"
                >
                  <User class="w-4 h-4" />
                  Pemilik Hewan
                </button>
                <button
                  type="button"
                  @click="role = 'mitra'"
                  :class="[
                    'flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-bold transition cursor-pointer',
                    role === 'mitra'
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50',
                  ]"
                >
                  <Building2 class="w-4 h-4" />
                  Mitra Layanan
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-600 mb-1">Nama Lengkap</label>
                <input v-model="name" required type="text" placeholder="Contoh: Rina Kusuma" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-600 mb-1">Nomor WhatsApp</label>
                <input v-model="whatsapp" required type="text" placeholder="6281234567890" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
              </div>
            </div>
          </template>

          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Email</label>
            <input v-model="email" required type="email" placeholder="nama@email.com" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Kata Sandi</label>
            <input v-model="password" required type="password" placeholder="Minimal 6 karakter" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          </div>

          <!-- Form Khusus Mitra (F-10, F-11, F-16) -->
          <template v-if="mode === 'register' && role === 'mitra'">
            <div class="pt-3 border-t border-slate-200 space-y-3">
              <div class="text-xs font-extrabold uppercase tracking-wider text-teal-700">
                Data Profil & Izin Usaha Mitra
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1">Nama Usaha / Klinik</label>
                  <input v-model="businessName" required type="text" placeholder="Klinik Hewan Tegal..." class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1">Kategori Layanan</label>
                  <select v-model="category" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                    <option value="klinik">Klinik & Dokter Hewan</option>
                    <option value="grooming">Jasa Grooming</option>
                    <option value="penitipan">Penitipan Hewan</option>
                  </select>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1">Wilayah Tegal</label>
                  <select v-model="area" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                    <option v-for="w in TEGAL_AREAS" :key="w" :value="w">{{ w }}</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1">Jam Operasional</label>
                  <input v-model="operatingHours" type="text" placeholder="08:00 - 18:00 WIB" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-600 mb-1">Alamat Lengkap</label>
                <input v-model="address" required type="text" placeholder="Jl. ..." class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1">Nomor SIP / NIB</label>
                  <input v-model="licenseNumber" type="text" placeholder="SIP-DRH / NIB..." class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1">Nama File Dokumen Izin</label>
                  <input v-model="licenseDocName" type="text" placeholder="SIP_Klinik.pdf" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div v-if="category === 'penitipan'">
                  <label class="block text-xs font-semibold text-slate-600 mb-1">Kapasitas Kandang</label>
                  <input v-model.number="cageCapacity" type="number" min="1" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1">Kode Rujukan Mitra (Opsional)</label>
                  <input v-model="referredByCode" type="text" placeholder="Contoh: TEGALVET1" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase" />
                </div>
              </div>
            </div>
          </template>

          <!-- F-02: Persetujuan Data Pribadi Eksplisit (UU No. 27 Tahun 2022) -->
          <div v-if="mode === 'register'" class="p-4 rounded-2xl bg-teal-50/70 border border-teal-200">
            <label class="flex items-start gap-3 cursor-pointer">
              <input
                v-model="privacyConsent"
                type="checkbox"
                class="mt-1 h-4 w-4 rounded border-teal-400 text-teal-600 focus:ring-teal-500"
              />
              <span class="text-xs text-slate-700 leading-relaxed">
                <strong>Persetujuan Data Pribadi (UU No. 27 Tahun 2022):</strong> Saya menyetujui PetCare Connect menyimpan dan memproses nama, email, nomor WhatsApp, serta data hewan peliharaan/usaha saya untuk keperluan reservasi dan pengingat. Saya berhak meminta penghapusan data kapan saja.
              </span>
            </label>
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition cursor-pointer"
          >
            {{ loading ? 'Memproses...' : mode === 'login' ? 'Masuk Sekarang' : 'Buat Akun & Simpan Data' }}
          </button>
        </form>
      </div>

      <!-- Panel Akun Demo Cepat -->
      <div class="lg:col-span-2 space-y-4">
        <div class="bg-slate-900 text-white rounded-3xl p-6">
          <div class="flex items-center gap-2 text-teal-400 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles class="w-4 h-4" />
            Akses Cepat Uji Coba (Demo)
          </div>
          <p class="text-xs text-slate-300 leading-relaxed mb-4">
            Klik salah satu peran di bawah untuk langsung menguji seluruh alur PRD (sandi semua akun demo: <code class="text-teal-300">password123</code>).
          </p>
          <div class="space-y-2.5">
            <button
              @click="quickLogin('rina@petcare.id')"
              class="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/15 transition cursor-pointer"
            >
              <div class="text-sm font-bold text-white">Pemilik Hewan — Rina Kusuma</div>
              <div class="text-xs text-slate-300">2 hewan (Mochi & Bruno), pengingat H-3/H-1, riwayat</div>
            </button>
            <button
              @click="quickLogin('klinik@petcare.id')"
              class="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/15 transition cursor-pointer"
            >
              <div class="text-sm font-bold text-white">Mitra Klinik — Tegal Bahari Vet</div>
              <div class="text-xs text-slate-300">Terverifikasi, kelola jadwal & reservasi masuk</div>
            </button>
            <button
              @click="quickLogin('mitrabaru@petcare.id')"
              class="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-white/15 transition cursor-pointer"
            >
              <div class="text-sm font-bold text-white">Mitra Pending — Klinik Satwa Margadana</div>
              <div class="text-xs text-slate-300">Belum terverifikasi (belum tampil di pencarian)</div>
            </button>
            <button
              @click="quickLogin('admin@petcare.id')"
              class="w-full text-left p-3 rounded-xl bg-teal-600/30 border border-teal-500/40 hover:bg-teal-600/40 transition cursor-pointer"
            >
              <div class="text-sm font-bold text-teal-200">Admin Platform PetCare Connect</div>
              <div class="text-xs text-teal-100/80">Verifikasi mitra, pantau komisi 10% & target BEP</div>
            </button>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 p-5 text-xs text-slate-600 space-y-2">
          <div class="flex items-center gap-2 font-bold text-slate-800">
            <Lock class="w-4 h-4 text-teal-600" />
            Keamanan & Isolasi Data
          </div>
          <p>Kata sandi disimpan menggunakan hash kriptografi aman (scrypt + salt). Data antar pemilik hewan dan antar mitra dipisahkan secara logis.</p>
        </div>
      </div>
    </div>
  </div>
</template>
