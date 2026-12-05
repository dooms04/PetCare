import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

const router = Router();

// F-06: Pencarian layanan publik — HANYA menampilkan mitra dengan verification_status = 'verified'
router.get('/', (req, res) => {
  const { category, area, date, q } = req.query;

  let sql = `
    SELECT p.*,
      (SELECT MIN(price) FROM services s WHERE s.partner_id = p.id AND s.is_active = 1) as min_price,
      (SELECT COUNT(*) FROM services s WHERE s.partner_id = p.id AND s.is_active = 1) as service_count,
      (SELECT COALESCE(ROUND(AVG(r.rating), 1), 0) FROM reviews r WHERE r.partner_id = p.id) as avg_rating,
      (SELECT COUNT(*) FROM reviews r WHERE r.partner_id = p.id) as review_count
    FROM partners p
    WHERE p.verification_status = 'verified'
  `;
  const params = [];

  if (category && category !== 'semua') {
    sql += ' AND p.category = ?';
    params.push(category);
  }
  if (area && area !== 'semua') {
    sql += ' AND p.area = ?';
    params.push(area);
  }
  if (q && q.trim()) {
    sql += ' AND (lower(p.business_name) LIKE ? OR lower(p.description) LIKE ? OR lower(p.address) LIKE ?)';
    const like = `%${q.trim().toLowerCase()}%`;
    params.push(like, like, like);
  }

  sql += ' ORDER BY p.id ASC';
  const partners = db.prepare(sql).all(...params);

  const checkDate = date || new Date().toISOString().slice(0, 10);

  const enriched = partners.map((p) => {
    const services = db
      .prepare('SELECT * FROM services WHERE partner_id = ? AND is_active = 1 ORDER BY price ASC')
      .all(p.id);
    const slots = db
      .prepare('SELECT * FROM schedule_slots WHERE partner_id = ? AND is_active = 1 ORDER BY slot_time ASC')
      .all(p.id);

    const bookedCounts = db
      .prepare(`
        SELECT slot_time, COUNT(*) as count
        FROM bookings
        WHERE partner_id = ? AND booking_date = ? AND status IN ('diajukan', 'dikonfirmasi')
        GROUP BY slot_time
      `)
      .all(p.id, checkDate);

    const countMap = Object.fromEntries(bookedCounts.map((b) => [b.slot_time, b.count]));
    const availableSlots = slots.map((s) => {
      const used = countMap[s.slot_time] || 0;
      return {
        ...s,
        booked_count: used,
        remaining_capacity: Math.max(0, s.max_capacity - used),
      };
    });

    const totalRemaining = availableSlots.reduce((acc, s) => acc + s.remaining_capacity, 0);

    return {
      ...p,
      services,
      slots: availableSlots,
      has_availability: totalRemaining > 0,
      checked_date: checkDate,
    };
  });

  res.json({ partners: enriched });
});

// Dashboard Mitra (harus diletakkan sebelum /:id agar tidak bentrok)
router.get('/me/dashboard', requireAuth, requireRole('mitra'), (req, res) => {
  const partner = db.prepare('SELECT * FROM partners WHERE user_id = ?').get(req.user.id);
  if (!partner) {
    return res.status(404).json({ error: 'Profil mitra tidak ditemukan.' });
  }

  const services = db
    .prepare('SELECT * FROM services WHERE partner_id = ? ORDER BY id DESC')
    .all(partner.id);
  const slots = db
    .prepare('SELECT * FROM schedule_slots WHERE partner_id = ? ORDER BY slot_time ASC')
    .all(partner.id);
  const subscription = db
    .prepare('SELECT * FROM subscriptions WHERE partner_id = ?')
    .get(partner.id);

  const bookings = db
    .prepare(`
      SELECT b.*,
             u.name as owner_name, u.whatsapp as owner_whatsapp,
             pt.name as pet_name, pt.species as pet_species, pt.breed as pet_breed,
             s.name as service_name,
             t.platform_commission, t.gateway_fee, t.partner_net, t.payment_status
      FROM bookings b
      JOIN users u ON u.id = b.owner_id
      JOIN pets pt ON pt.id = b.pet_id
      JOIN services s ON s.id = b.service_id
      LEFT JOIN transactions t ON t.booking_id = b.id
      WHERE b.partner_id = ?
      ORDER BY b.booking_date DESC, b.id DESC
    `)
    .all(partner.id);

  const referrals = db
    .prepare('SELECT id, business_name, area, verification_status, created_at FROM partners WHERE referred_by_code = ?')
    .all(partner.referral_code);

  const revenueSummary = db
    .prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN gross_amount ELSE 0 END), 0) as total_gross,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN platform_commission ELSE 0 END), 0) as total_commission,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN gateway_fee ELSE 0 END), 0) as total_gateway_fee,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN partner_net ELSE 0 END), 0) as total_net
      FROM transactions
      WHERE partner_id = ?
    `)
    .get(partner.id);

  res.json({ partner, services, slots, subscription, bookings, referrals, revenueSummary });
});

// F-10 & F-11: Perbarui profil mitra & dokumen izin praktik
router.put('/me/profile', requireAuth, requireRole('mitra'), (req, res) => {
  const partner = db.prepare('SELECT * FROM partners WHERE user_id = ?').get(req.user.id);
  if (!partner) return res.status(404).json({ error: 'Profil mitra tidak ditemukan.' });

  const {
    businessName,
    area,
    address,
    whatsapp,
    description,
    operatingHours,
    cageCapacity,
    licenseNumber,
    licenseDocName,
  } = req.body;

  // Jika mitra sebelumnya ditolak dan mengunggah dokumen baru, kembalikan status ke pending
  const nextStatus =
    partner.verification_status === 'rejected' && (licenseNumber || licenseDocName)
      ? 'pending'
      : partner.verification_status;

  db.prepare(`
    UPDATE partners
    SET business_name = ?, area = ?, address = ?, whatsapp = ?, description = ?,
        operating_hours = ?, cage_capacity = ?, license_number = ?, license_doc_name = ?,
        verification_status = ?
    WHERE id = ?
  `).run(
    businessName ?? partner.business_name,
    area ?? partner.area,
    address ?? partner.address,
    whatsapp ?? partner.whatsapp,
    description ?? partner.description,
    operatingHours ?? partner.operating_hours,
    cageCapacity !== undefined ? Number(cageCapacity) : partner.cage_capacity,
    licenseNumber ?? partner.license_number,
    licenseDocName ?? partner.license_doc_name,
    nextStatus,
    partner.id
  );

  const updated = db.prepare('SELECT * FROM partners WHERE id = ?').get(partner.id);
  res.json({ partner: updated });
});

// F-11: Tambah layanan / paket mitra
router.post('/me/services', requireAuth, requireRole('mitra'), (req, res) => {
  const partner = db.prepare('SELECT * FROM partners WHERE user_id = ?').get(req.user.id);
  if (!partner) return res.status(404).json({ error: 'Profil mitra tidak ditemukan.' });

  const { name, description = '', price, durationMinutes = 60 } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: 'Nama layanan dan harga wajib diisi.' });
  }

  const info = db
    .prepare(`
      INSERT INTO services (partner_id, name, description, price, duration_minutes)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(partner.id, name.trim(), description.trim(), Number(price), Number(durationMinutes));

  const service = db.prepare('SELECT * FROM services WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ service });
});

router.delete('/me/services/:serviceId', requireAuth, requireRole('mitra'), (req, res) => {
  const partner = db.prepare('SELECT * FROM partners WHERE user_id = ?').get(req.user.id);
  if (!partner) return res.status(404).json({ error: 'Profil mitra tidak ditemukan.' });

  db.prepare('DELETE FROM services WHERE id = ? AND partner_id = ?').run(
    req.params.serviceId,
    partner.id
  );
  res.json({ success: true });
});

// F-11: Tambah / perbarui slot jadwal & kapasitas
router.post('/me/slots', requireAuth, requireRole('mitra'), (req, res) => {
  const partner = db.prepare('SELECT * FROM partners WHERE user_id = ?').get(req.user.id);
  if (!partner) return res.status(404).json({ error: 'Profil mitra tidak ditemukan.' });

  const { slotTime, maxCapacity = 1 } = req.body;
  if (!slotTime) {
    return res.status(400).json({ error: 'Jam slot wajib diisi.' });
  }

  db.prepare(`
    INSERT INTO schedule_slots (partner_id, slot_time, max_capacity, is_active)
    VALUES (?, ?, ?, 1)
    ON CONFLICT(partner_id, slot_time) DO UPDATE SET max_capacity = excluded.max_capacity, is_active = 1
  `).run(partner.id, slotTime.trim(), Math.max(1, Number(maxCapacity)));

  const slots = db
    .prepare('SELECT * FROM schedule_slots WHERE partner_id = ? ORDER BY slot_time ASC')
    .all(partner.id);
  res.json({ slots });
});

router.delete('/me/slots/:slotId', requireAuth, requireRole('mitra'), (req, res) => {
  const partner = db.prepare('SELECT * FROM partners WHERE user_id = ?').get(req.user.id);
  if (!partner) return res.status(404).json({ error: 'Profil mitra tidak ditemukan.' });

  db.prepare('DELETE FROM schedule_slots WHERE id = ? AND partner_id = ?').run(
    req.params.slotId,
    partner.id
  );
  res.json({ success: true });
});

// F-13: Aktivasi / perpanjangan langganan mitra (Rp 100.000 / bulan)
router.post('/me/subscription/activate', requireAuth, requireRole('mitra'), (req, res) => {
  const partner = db.prepare('SELECT * FROM partners WHERE user_id = ?').get(req.user.id);
  if (!partner) return res.status(404).json({ error: 'Profil mitra tidak ditemukan.' });

  const sub = db.prepare('SELECT * FROM subscriptions WHERE partner_id = ?').get(partner.id);
  const baseDate = sub && sub.current_period_end ? new Date(`${sub.current_period_end}T00:00:00`) : new Date();
  const now = new Date();
  const start = baseDate > now ? baseDate : now;
  start.setDate(start.getDate() + 30);

  db.prepare(`
    UPDATE subscriptions
    SET status = 'active',
        current_period_end = ?,
        updated_at = datetime('now')
    WHERE partner_id = ?
  `).run(start.toISOString().slice(0, 10), partner.id);

  const updated = db.prepare('SELECT * FROM subscriptions WHERE partner_id = ?').get(partner.id);
  res.json({
    subscription: updated,
    message: 'Langganan Mitra Rp 100.000/bulan berhasil diaktifkan untuk 30 hari ke depan.',
  });
});

// Detail mitra terverifikasi + ketersediaan slot per tanggal
router.get('/:id', (req, res) => {
  const partner = db
    .prepare("SELECT * FROM partners WHERE id = ? AND verification_status = 'verified'")
    .get(req.params.id);

  if (!partner) {
    return res.status(404).json({ error: 'Mitra tidak ditemukan atau belum terverifikasi.' });
  }

  const checkDate = req.query.date || new Date().toISOString().slice(0, 10);
  const services = db
    .prepare('SELECT * FROM services WHERE partner_id = ? AND is_active = 1 ORDER BY price ASC')
    .all(partner.id);
  const slots = db
    .prepare('SELECT * FROM schedule_slots WHERE partner_id = ? AND is_active = 1 ORDER BY slot_time ASC')
    .all(partner.id);

  const bookedCounts = db
    .prepare(`
      SELECT slot_time, COUNT(*) as count
      FROM bookings
      WHERE partner_id = ? AND booking_date = ? AND status IN ('diajukan', 'dikonfirmasi')
      GROUP BY slot_time
    `)
    .all(partner.id, checkDate);

  const countMap = Object.fromEntries(bookedCounts.map((b) => [b.slot_time, b.count]));
  const availableSlots = slots.map((s) => {
    const used = countMap[s.slot_time] || 0;
    return {
      ...s,
      booked_count: used,
      remaining_capacity: Math.max(0, s.max_capacity - used),
    };
  });

  res.json({ partner, services, slots: availableSlots, checked_date: checkDate });
});

export default router;
