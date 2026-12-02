export function getToken() {
  return localStorage.getItem('petcare_token') || '';
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Terjadi kesalahan saat menghubungi server.');
  }
  return data;
}

export function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export function formatTanggal(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export const CATEGORY_LABELS = {
  klinik: 'Klinik & Dokter Hewan',
  grooming: 'Jasa Grooming',
  penitipan: 'Penitipan Hewan',
};

export const TEGAL_AREAS = [
  'Tegal Timur',
  'Tegal Barat',
  'Tegal Selatan',
  'Margadana',
  'Slawi',
];

export const STATUS_LABELS = {
  diajukan: 'Diajukan',
  dikonfirmasi: 'Dikonfirmasi',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
};
