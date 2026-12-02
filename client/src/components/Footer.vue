<script setup>
import { PawPrint, ShieldCheck, MapPin } from 'lucide-vue-next';
</script>

<template>
  <footer class="bg-slate-900 text-slate-300 mt-16">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div class="flex items-center gap-2 text-white font-extrabold text-lg mb-3">
            <PawPrint class="w-5 h-5 text-teal-400" />
            PetCare Connect
          </div>
          <p class="text-sm text-slate-400 leading-relaxed">
            Platform web responsif untuk reservasi dokter hewan, grooming, dan penitipan hewan terverifikasi di Kota Tegal dan sekitarnya.
          </p>
        </div>
        <div>
          <h4 class="text-white font-semibold text-sm mb-3">Wilayah Layanan</h4>
          <p class="text-sm text-slate-400 flex items-start gap-2">
            <MapPin class="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            Tegal Timur, Tegal Barat, Tegal Selatan, Margadana, dan Slawi (Kab. Tegal).
          </p>
        </div>
        <div>
          <h4 class="text-white font-semibold text-sm mb-3">Keamanan & Privasi Data</h4>
          <p class="text-sm text-slate-400 flex items-start gap-2">
            <ShieldCheck class="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            Mengacu pada UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (persetujuan eksplisit, isolasi data, dan penghapusan atas permintaan).
          </p>
        </div>
      </div>
      <div class="border-t border-slate-800 mt-8 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-500">
        <span>© 2026 PetCare Connect — Disusun oleh Muhamad Djafar Ilyasa & Imzy Zulhijar Setiawan.</span>
        <span>Pemilik hewan gratis · Mitra uji coba 30 hari gratis</span>
      </div>
    </div>
  </footer>
</template>
