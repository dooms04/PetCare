import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { hashPassword, verifyPassword, createToken, requireAuth } from '../auth.js';

const router = Router();

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// F-01 & F-02: Registrasi dengan persetujuan data pribadi eksplisit (UU No. 27/2022)
router.post('/register', (req, res) => {
  const {
    name,
    email,
    password,
    whatsapp,
    role = 'pemilik',
    privacyConsent,
    // Field tambahan jika role === 'mitra'
    businessName,
    category,
    area,
    address,
    operatingHours,
    cageCapacity,
    licenseNumber,
    licenseDocName,
    referredByCode,
  } = req.body;

  if (!privacyConsent) {
    return res.status(400).json({
      error:
        'Persetujuan pemrosesan data pribadi (UU No. 27 Tahun 2022) wajib disetujui sebelum data Anda disimpan.',
    });
  }

  if (!name || !email || !password || !whatsapp) {
    return res.status(400).json({ error: 'Nama, email, kata sandi, dan nomor WhatsApp wajib diisi.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
  }

  if (!['pemilik', 'mitra'].includes(role)) {
    return res.status(400).json({ error: 'Peran akun tidak valid.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email.trim());
  if (existing) {
    return res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk.' });
  }

  if (role === 'mitra' && (!businessName || !category || !area || !address)) {
    return res.status(400).json({
      error: 'Data usaha mitra (nama usaha, kategori, wilayah Tegal, dan alamat) wajib diisi.',
    });
  }

  const passwordHash = hashPassword(password);
  const consentAt = new Date().toISOString();

  const userInfo = db
    .prepare(`
      INSERT INTO users (name, email, password_hash, whatsapp, role, privacy_consent, consent_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `)
    .run(name.trim(), email.trim().toLowerCase(), passwordHash, whatsapp.trim(), role, consentAt);

  const userId = Number(userInfo.lastInsertRowid);
  let partner = null;

  if (role === 'mitra') {
    const referralCode =
      'PC' + crypto.randomBytes(3).toString('hex').toUpperCase();

    const partnerInfo = db
      .prepare(`
        INSERT INTO partners (
          user_id, business_name, category, area, address, whatsapp,
          operating_hours, cage_capacity, license_number, license_doc_name,
          verification_status, verification_note, referral_code, referred_by_code
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'Menunggu verifikasi dokumen izin oleh admin.', ?, ?)
      `)
      .run(
        userId,
        businessName.trim(),
        category,
        area,
        address.trim(),
        whatsapp.trim(),
        operatingHours || '08:00 - 18:00 WIB',
        Number(cageCapacity) || 0,
        licenseNumber || '',
        licenseDocName || '',
        referralCode,
        (referredByCode || '').trim().toUpperCase()
      );

    const partnerId = Number(partnerInfo.lastInsertRowid);

    // F-13: Uji coba gratis 30 hari untuk mitra baru
    db.prepare(`
      INSERT INTO subscriptions (partner_id, plan_name, monthly_price, status, trial_ends_at, current_period_end, bonus_months)
      VALUES (?, 'Paket Mitra Bulanan', 100000, 'trial', ?, ?, 0)
    `).run(partnerId, addDays(30), addDays(30));

    // Slot jadwal bawaan
    const defaultSlots =
      category === 'penitipan'
        ? ['08:00 (Check-in Pagi)', '13:00 (Check-in Siang)', '17:00 (Check-in Sore)']
        : ['09:00', '11:00', '13:30', '15:30'];
    const defaultCap = category === 'penitipan' ? Math.max(Number(cageCapacity) || 4, 1) : 2;
    const insertSlot = db.prepare(
      'INSERT INTO schedule_slots (partner_id, slot_time, max_capacity) VALUES (?, ?, ?)'
    );
    for (const s of defaultSlots) {
      insertSlot.run(partnerId, s, defaultCap);
    }

    // F-16: Program rujukan — beri 1 bulan gratis ke mitra perujuk jika kode valid
    if (referredByCode && referredByCode.trim()) {
      const referrer = db
        .prepare('SELECT id FROM partners WHERE referral_code = ?')
        .get(referredByCode.trim().toUpperCase());
      if (referrer) {
        const sub = db
          .prepare('SELECT * FROM subscriptions WHERE partner_id = ?')
          .get(referrer.id);
        if (sub) {
          const end = new Date(`${sub.current_period_end}T00:00:00`);
          end.setDate(end.getDate() + 30);
          db.prepare(`
            UPDATE subscriptions
            SET bonus_months = bonus_months + 1,
                current_period_end = ?,
                updated_at = datetime('now')
            WHERE partner_id = ?
          `).run(end.toISOString().slice(0, 10), referrer.id);
        }
      }
    }

    partner = db.prepare('SELECT * FROM partners WHERE id = ?').get(partnerId);
  }

  const user = {
    id: userId,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    whatsapp: whatsapp.trim(),
    role,
    privacy_consent: 1,
  };
  const token = createToken({ id: user.id, role: user.role, email: user.email, name: user.name });

  res.status(201).json({ token, user, partner });
});

// F-01: Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
  }

  const user = db
    .prepare('SELECT * FROM users WHERE lower(email) = lower(?)')
    .get(email.trim());

  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Email atau kata sandi salah.' });
  }

  const partner =
    user.role === 'mitra'
      ? db.prepare('SELECT * FROM partners WHERE user_id = ?').get(user.id)
      : null;

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    whatsapp: user.whatsapp,
    role: user.role,
    privacy_consent: user.privacy_consent,
    consent_at: user.consent_at,
    deletion_requested: user.deletion_requested,
  };

  const token = createToken({
    id: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
  });

  res.json({ token, user: safeUser, partner });
});

// F-01 & F-02: Masuk / Daftar dengan Google (Google Identity Services)
router.post('/google', async (req, res) => {
  const { credential, whatsapp = '', privacyConsent = false } = req.body;
  if (!credential) {
    return res.status(400).json({ error: 'Token kredensial Google tidak ditemukan.' });
  }

  let googlePayload;
  try {
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      return res.status(401).json({ error: 'Token Google tidak valid atau sudah kedaluwarsa.' });
    }
    googlePayload = await verifyRes.json();
  } catch {
    return res.status(502).json({ error: 'Gagal memverifikasi token ke server Google.' });
  }

  const configuredClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  if (configuredClientId && googlePayload.aud !== configuredClientId) {
    return res.status(401).json({ error: 'Client ID Google tidak cocok dengan konfigurasi server.' });
  }

  if (!googlePayload.email || googlePayload.email_verified !== 'true') {
    return res.status(400).json({ error: 'Email akun Google Anda belum terverifikasi.' });
  }

  const email = googlePayload.email.trim().toLowerCase();
  const displayName = (googlePayload.name || email.split('@')[0]).trim();

  let user = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email);

  if (!user) {
    // Sesuai F-02 (UU No. 27 Tahun 2022): wajib persetujuan eksplisit & nomor WhatsApp sebelum menyimpan data baru
    if (!privacyConsent || !whatsapp.trim()) {
      return res.json({
        needsConsent: true,
        googleProfile: {
          name: displayName,
          email,
          picture: googlePayload.picture || '',
        },
      });
    }

    const randomPasswordHash = hashPassword(crypto.randomBytes(24).toString('hex'));
    const consentAt = new Date().toISOString();

    const userInfo = db
      .prepare(`
        INSERT INTO users (name, email, password_hash, whatsapp, role, privacy_consent, consent_at)
        VALUES (?, ?, ?, ?, 'pemilik', 1, ?)
      `)
      .run(displayName, email, randomPasswordHash, whatsapp.trim(), consentAt);

    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userInfo.lastInsertRowid);
  }

  const partner =
    user.role === 'mitra'
      ? db.prepare('SELECT * FROM partners WHERE user_id = ?').get(user.id)
      : null;

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    whatsapp: user.whatsapp,
    role: user.role,
    privacy_consent: user.privacy_consent,
    consent_at: user.consent_at,
    deletion_requested: user.deletion_requested,
  };

  const token = createToken({
    id: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
  });

  res.json({ token, user: safeUser, partner });
});

// Profil akun saat ini
router.get('/me', requireAuth, (req, res) => {
  const user = db
    .prepare(
      'SELECT id, name, email, whatsapp, role, privacy_consent, consent_at, deletion_requested, deletion_reason, created_at FROM users WHERE id = ?'
    )
    .get(req.user.id);

  if (!user) {
    return res.status(404).json({ error: 'Akun tidak ditemukan.' });
  }

  const partner =
    user.role === 'mitra'
      ? db.prepare('SELECT * FROM partners WHERE user_id = ?').get(user.id)
      : null;

  res.json({ user, partner });
});

// F-17: Permintaan hapus data / hapus akun atas permintaan pengguna (UU No. 27/2022)
router.post('/deletion-request', requireAuth, (req, res) => {
  const { reason = 'Permintaan pengguna sesuai UU No. 27 Tahun 2022', immediate = false } = req.body;

  if (req.user.role === 'admin') {
    return res.status(400).json({ error: 'Akun admin tidak dapat dihapus dari endpoint ini.' });
  }

  if (immediate) {
    db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
    return res.json({
      deleted: true,
      message: 'Seluruh data akun, hewan, dan riwayat Anda telah dihapus secara permanen.',
    });
  }

  db.prepare(`
    UPDATE users
    SET deletion_requested = 1, deletion_reason = ?
    WHERE id = ?
  `).run(reason, req.user.id);

  res.json({
    deleted: false,
    message:
      'Permintaan penghapusan data pribadi Anda telah dicatat dan akan segera diproses oleh Admin sesuai UU PDP.',
  });
});

export default router;
