import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.VERCEL
  ? path.join(os.tmpdir(), 'petcare.sqlite')
  : path.join(__dirname, '..', 'petcare.sqlite');

export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('pemilik', 'mitra', 'admin')),
      privacy_consent INTEGER NOT NULL DEFAULT 0,
      consent_at TEXT,
      deletion_requested INTEGER NOT NULL DEFAULT 0,
      deletion_reason TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      species TEXT NOT NULL,
      breed TEXT NOT NULL DEFAULT '',
      birth_date TEXT,
      weight_kg REAL,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS health_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pet_id INTEGER NOT NULL,
      record_type TEXT NOT NULL CHECK(record_type IN ('vaksin', 'pemeriksaan', 'grooming')),
      title TEXT NOT NULL,
      performed_date TEXT NOT NULL,
      next_due_date TEXT,
      vet_or_clinic TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS partners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      business_name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('klinik', 'grooming', 'penitipan')),
      area TEXT NOT NULL,
      address TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      description TEXT DEFAULT '',
      operating_hours TEXT DEFAULT '08:00 - 20:00',
      cage_capacity INTEGER DEFAULT 0,
      license_number TEXT DEFAULT '',
      license_doc_name TEXT DEFAULT '',
      verification_status TEXT NOT NULL DEFAULT 'pending' CHECK(verification_status IN ('pending', 'verified', 'rejected')),
      verification_note TEXT DEFAULT '',
      referral_code TEXT UNIQUE,
      referred_by_code TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      price INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 60,
      is_active INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS schedule_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_id INTEGER NOT NULL,
      slot_time TEXT NOT NULL,
      max_capacity INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      UNIQUE(partner_id, slot_time),
      FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      owner_id INTEGER NOT NULL,
      pet_id INTEGER NOT NULL,
      partner_id INTEGER NOT NULL,
      service_id INTEGER NOT NULL,
      booking_date TEXT NOT NULL,
      slot_time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'diajukan' CHECK(status IN ('diajukan', 'dikonfirmasi', 'selesai', 'dibatalkan')),
      notes TEXT DEFAULT '',
      total_price INTEGER NOT NULL,
      refund_status TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE,
      FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE,
      FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL UNIQUE,
      partner_id INTEGER NOT NULL,
      gross_amount INTEGER NOT NULL,
      platform_commission INTEGER NOT NULL,
      gateway_fee INTEGER NOT NULL,
      partner_net INTEGER NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'Midtrans Snap',
      payment_status TEXT NOT NULL DEFAULT 'paid' CHECK(payment_status IN ('pending', 'paid', 'refunded')),
      midtrans_order_id TEXT NOT NULL,
      paid_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_id INTEGER NOT NULL UNIQUE,
      plan_name TEXT NOT NULL DEFAULT 'Paket Mitra Bulanan',
      monthly_price INTEGER NOT NULL DEFAULT 100000,
      status TEXT NOT NULL DEFAULT 'trial' CHECK(status IN ('trial', 'active', 'expired')),
      trial_ends_at TEXT NOT NULL,
      current_period_end TEXT NOT NULL,
      bonus_months INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL,
      pet_id INTEGER,
      health_record_id INTEGER,
      booking_id INTEGER,
      reminder_type TEXT NOT NULL CHECK(reminder_type IN ('vaksin', 'pemeriksaan', 'grooming', 'reservasi')),
      title TEXT NOT NULL,
      due_date TEXT NOT NULL,
      trigger_label TEXT NOT NULL,
      idempotency_key TEXT NOT NULL UNIQUE,
      channel_used TEXT NOT NULL DEFAULT 'whatsapp' CHECK(channel_used IN ('whatsapp', 'email', 'fallback_link')),
      status TEXT NOT NULL DEFAULT 'terkirim' CHECK(status IN ('terjadwal', 'terkirim', 'fallback')),
      fallback_url TEXT DEFAULT '',
      sent_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_id INTEGER NOT NULL,
      owner_id INTEGER NOT NULL,
      booking_id INTEGER,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      vet_or_staff_name TEXT DEFAULT '',
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_id INTEGER NOT NULL,
      owner_id INTEGER NOT NULL,
      sender_role TEXT NOT NULL CHECK(sender_role IN ('pemilik', 'mitra')),
      sender_name TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS web_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      notif_type TEXT NOT NULL DEFAULT 'info',
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link_url TEXT DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (existingUsers.count === 0) {
    seedData();
  }
}

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function seedData() {
  const pw = hashPassword('password123');
  const now = new Date().toISOString();

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, whatsapp, role, privacy_consent, consent_at)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);

  const ownerId = insertUser.run('Rina Kusuma', 'rina@petcare.id', pw, '6281234567890', 'pemilik', now).lastInsertRowid;
  const klinikUserId = insertUser.run('drh. Aditya Pratama', 'klinik@petcare.id', pw, '6281326001122', 'mitra', now).lastInsertRowid;
  const groomingUserId = insertUser.run('Siti Nurhaliza', 'grooming@petcare.id', pw, '6285742003344', 'mitra', now).lastInsertRowid;
  const penitipanUserId = insertUser.run('Budi Santoso', 'penitipan@petcare.id', pw, '6281902005566', 'mitra', now).lastInsertRowid;
  const pendingUserId = insertUser.run('drh. Hendra Wijaya', 'mitrabaru@petcare.id', pw, '6285290007788', 'mitra', now).lastInsertRowid;
  insertUser.run('Admin PetCare Connect', 'admin@petcare.id', pw, '6281122334455', 'admin', now);

  // Pets for Rina
  const insertPet = db.prepare(`
    INSERT INTO pets (owner_id, name, species, breed, birth_date, weight_kg, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const mochiId = insertPet.run(ownerId, 'Mochi', 'Kucing', 'Persia Peaknose', '2024-03-14', 3.8, 'Alergi ayam, suka disisir pelan').lastInsertRowid;
  const brunoId = insertPet.run(ownerId, 'Bruno', 'Anjing', 'Pomeranian', '2023-08-20', 4.5, 'Aktif dan ramah, butuh vaksin rabies rutin').lastInsertRowid;

  // Health records (with upcoming H-3 / H-1 dates so reminders work immediately!)
  const insertHealth = db.prepare(`
    INSERT INTO health_records (pet_id, record_type, title, performed_date, next_due_date, vet_or_clinic, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertHealth.run(mochiId, 'vaksin', 'Vaksin Tricat F3', addDays(-362), addDays(3), 'Klinik Hewan Tegal Bahari Vet', 'Kondisi sehat, suhu normal 38.5C');
  insertHealth.run(mochiId, 'grooming', 'Grooming Jamur & Kutu', addDays(-29), addDays(1), 'PawPaw Grooming & Spa Tegal', 'Bulu bersih, disarankan rutin tiap bulan');
  insertHealth.run(brunoId, 'pemeriksaan', 'Pemeriksaan Gigi & Kesehatan Rutin', addDays(-90), addDays(14), 'Klinik Hewan Tegal Bahari Vet', 'Berat ideal, lanjutkan suplemen');

  // Partners in Kota Tegal & sekitarnya
  const insertPartner = db.prepare(`
    INSERT INTO partners (
      user_id, business_name, category, area, address, whatsapp, description,
      operating_hours, cage_capacity, license_number, license_doc_name,
      verification_status, verification_note, referral_code
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const p1 = insertPartner.run(
    klinikUserId,
    'Klinik Hewan Tegal Bahari Vet',
    'klinik',
    'Tegal Timur',
    'Jl. Kartini No. 48, Kejambon, Kec. Tegal Timur, Kota Tegal',
    '6281326001122',
    'Klinik dokter hewan berizin resmi melayani vaksinasi, pemeriksaan umum, sterilisasi, dan rawat jalan untuk kucing & anjing di pusat Kota Tegal.',
    '08:00 - 20:00 WIB',
    4,
    'SIP-DRH/3376/2025/014',
    'SIP_TegalBahariVet_2025.pdf',
    'verified',
    'Dokumen SIP dokter hewan dan NIB terverifikasi.',
    'TEGALVET1'
  ).lastInsertRowid;

  const p2 = insertPartner.run(
    groomingUserId,
    'PawPaw Grooming & Spa Tegal',
    'grooming',
    'Tegal Barat',
    'Jl. Pemuda No. 19, Tegalsari, Kec. Tegal Barat, Kota Tegal',
    '6285742003344',
    'Jasa grooming profesional dengan sampo hypoallergenic, mandi kutu & jamur, potong kuku, serta blow dry rendah bising agar anabul tidak stres.',
    '09:00 - 18:00 WIB',
    0,
    'NIB-3376022025089',
    'NIB_PawPawGrooming.pdf',
    'verified',
    'Izin usaha mikro dan sertifikat groomer terverifikasi.',
    'PAWPAW02'
  ).lastInsertRowid;

  const p3 = insertPartner.run(
    penitipanUserId,
    'Rumah Anabul Pet Hotel Slawi',
    'penitipan',
    'Slawi',
    'Jl. Ahmad Yani No. 72, Procot, Kec. Slawi, Kab. Tegal',
    '6281902005566',
    'Penitipan hewan ber-AC dengan kandang luas terpisah untuk kucing dan anjing, pemantauan CCTV, laporan foto harian via WhatsApp, serta area bermain.',
    '07:00 - 21:00 WIB',
    8,
    'NIB-3328012025112',
    'Izin_PetHotel_Slawi.pdf',
    'verified',
    'Kapasitas kandang dan standar sanitasi terverifikasi.',
    'ANABUL03'
  ).lastInsertRowid;

  const p4 = insertPartner.run(
    pendingUserId,
    'Klinik Satwa Margadana',
    'klinik',
    'Margadana',
    'Jl. Dr. Cipto Mangunkusumo No. 115, Kaligangsa, Kec. Margadana, Kota Tegal',
    '6285290007788',
    'Layanan dokter hewan umum dan konsultasi nutrisi hewan peliharaan untuk wilayah Tegal Barat dan Margadana.',
    '09:00 - 19:00 WIB',
    2,
    'SIP-DRH/3376/2026/088',
    'SIP_KlinikSatwaMargadana.pdf',
    'pending',
    'Menunggu verifikasi admin.',
    'SATWA004'
  ).lastInsertRowid;

  // Services
  const insertService = db.prepare(`
    INSERT INTO services (partner_id, name, description, price, duration_minutes)
    VALUES (?, ?, ?, ?, ?)
  `);
  const s1 = insertService.run(p1, 'Vaksinasi Lengkap (Tricat / Rabies)', 'Pemeriksaan fisik sebelum vaksin + buku/catatan vaksin digital', 165000, 45).lastInsertRowid;
  insertService.run(p1, 'Pemeriksaan Kesehatan Umum', 'Cek suhu, telinga, gigi, kulit, dan konsultasi dokter hewan', 95000, 30);
  insertService.run(p1, 'Sterilisasi Kucing Jantan', 'Termasuk anestesi aman dan observasi pasca tindakan', 350000, 120);

  const s4 = insertService.run(p2, 'Grooming Lengkap & Spa', 'Mandi hangat, potong kuku, bersihkan telinga, sisir bulu & parfum aman', 120000, 60).lastInsertRowid;
  insertService.run(p2, 'Grooming Anti Jamur & Kutu', 'Perawatan khusus kulit sensitif dengan sampo medicated', 150000, 75);

  const s6 = insertService.run(p3, 'Penitipan Harian Kandang Standar (AC)', 'Termasuk makan 2x/hari, litter box bersih, dan update foto harian', 85000, 1440).lastInsertRowid;
  insertService.run(p3, 'Penitipan VIP Room + Playtime', 'Ruang pribadi luas untuk anabul + sesi bermain 2x sehari', 150000, 1440);

  insertService.run(p4, 'Konsultasi & Pemeriksaan Dasar', 'Pemeriksaan dokter hewan umum', 85000, 30);

  // Schedule slots
  const insertSlot = db.prepare(`
    INSERT INTO schedule_slots (partner_id, slot_time, max_capacity)
    VALUES (?, ?, ?)
  `);
  for (const t of ['09:00', '11:00', '13:30', '15:30', '17:30']) {
    insertSlot.run(p1, t, 2);
  }
  for (const t of ['09:00', '10:30', '13:00', '14:30', '16:00']) {
    insertSlot.run(p2, t, 2);
  }
  for (const t of ['08:00 (Check-in Pagi)', '13:00 (Check-in Siang)', '17:00 (Check-in Sore)']) {
    insertSlot.run(p3, t, 8);
  }
  for (const t of ['09:00', '13:00', '16:00']) {
    insertSlot.run(p4, t, 1);
  }

  // Subscriptions
  const insertSub = db.prepare(`
    INSERT INTO subscriptions (partner_id, plan_name, monthly_price, status, trial_ends_at, current_period_end, bonus_months)
    VALUES (?, 'Paket Mitra Bulanan', 100000, ?, ?, ?, ?)
  `);
  insertSub.run(p1, 'active', addDays(-10), addDays(25), 0);
  insertSub.run(p2, 'trial', addDays(21), addDays(21), 0);
  insertSub.run(p3, 'active', addDays(-5), addDays(55), 1);
  insertSub.run(p4, 'trial', addDays(30), addDays(30), 0);

  // Sample completed booking (for Riwayat Perawatan & Admin Revenue) + upcoming confirmed booking
  const insertBooking = db.prepare(`
    INSERT INTO bookings (booking_code, owner_id, pet_id, partner_id, service_id, booking_date, slot_time, status, notes, total_price)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertTx = db.prepare(`
    INSERT INTO transactions (booking_id, partner_id, gross_amount, platform_commission, gateway_fee, partner_net, payment_method, payment_status, midtrans_order_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'paid', ?)
  `);

  const b1 = insertBooking.run('PC-TGL-1001', ownerId, mochiId, p2, s4, addDays(-14), '10:30', 'selesai', 'Grooming rutin bulanan Mochi', 120000).lastInsertRowid;
  insertTx.run(b1, p2, 120000, 12000, 1800, 106200, 'Midtrans Virtual Account', 'MID-PC-1001');

  const b2 = insertBooking.run('PC-TGL-1002', ownerId, brunoId, p1, s1, addDays(2), '11:00', 'dikonfirmasi', 'Vaksin tahunan Bruno', 165000).lastInsertRowid;
  insertTx.run(b2, p1, 165000, 16500, 2475, 146025, 'Midtrans QRIS', 'MID-PC-1002');

  const b3 = insertBooking.run('PC-TGL-1003', ownerId, mochiId, p3, s6, addDays(-30), '08:00 (Check-in Pagi)', 'selesai', 'Titip 1 hari saat dinas luar kota', 85000).lastInsertRowid;
  insertTx.run(b3, p3, 85000, 8500, 1275, 75225, 'E-Wallet GoPay', 'MID-PC-1003');

  // Seed Ulasan Pelanggan (F-18)
  const insertReview = db.prepare(`
    INSERT INTO reviews (partner_id, owner_id, booking_id, rating, vet_or_staff_name, comment)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertReview.run(
    p1,
    ownerId,
    null,
    5,
    'drh. Aditya Pratama',
    'Dokternya sangat ramah dan sabar menangani Mochi. Penjelasan jadwal vaksin berikutnya jelas sekali dan ruang periksanya bersih.'
  );
  insertReview.run(
    p2,
    ownerId,
    b1,
    5,
    'Tim Groomer PawPaw',
    'Hasil grooming bersih, wangi, dan bulu Mochi jadi super lembut! Tidak perlu antre lama karena jadwalnya sudah pasti.'
  );
  insertReview.run(
    p3,
    ownerId,
    b3,
    5,
    'Pengelola Rumah Anabul',
    'Kandang luas ber-AC dan selalu dikirimi update foto harian lewat chat. Tenang sekali menitipkan anabul di sini.'
  );

  // Seed Chat awal
  const insertChat = db.prepare(`
    INSERT INTO chat_messages (partner_id, owner_id, sender_role, sender_name, message, is_read)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertChat.run(p1, ownerId, 'pemilik', 'Rina Kusuma', 'Halo dok, apakah sebelum vaksin Bruno besok perlu puasa makan dulu?', 1);
  insertChat.run(p1, ownerId, 'mitra', 'Klinik Hewan Tegal Bahari Vet', 'Halo Kak Rina! Tidak perlu puasa ya, pastikan saja Bruno dalam kondisi sehat dan sudah makan pagi secukupnya.', 0);

  // Seed Notifikasi Web Awal
  const insertNotif = db.prepare(`
    INSERT INTO web_notifications (user_id, notif_type, title, body, link_url, is_read)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertNotif.run(
    ownerId,
    'jadwal',
    'Pengingat Vaksin H-3: Mochi',
    'Jadwal Vaksin Tricat F3 untuk Mochi jatuh tempo 3 hari lagi. Segera pesan slot di klinik terverifikasi.',
    '/dashboard',
    0
  );
  insertNotif.run(
    ownerId,
    'chat',
    'Pesan baru dari Klinik Hewan Tegal Bahari Vet',
    'Halo Kak Rina! Tidak perlu puasa ya, pastikan saja Bruno dalam kondisi sehat...',
    '/mitra/1',
    0
  );
  insertNotif.run(
    klinikUserId,
    'reservasi',
    'Reservasi Baru Dikonfirmasi (PC-TGL-1002)',
    'Rina Kusuma memesan Vaksinasi Lengkap untuk Bruno pada jadwal mendatang.',
    '/mitra-panel',
    0
  );
}
