import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

const router = Router();

// Daftar ulasan untuk mitra tertentu (publik)
router.get('/partner/:partnerId', (req, res) => {
  const reviews = db
    .prepare(`
      SELECT r.*, u.name as owner_name
      FROM reviews r
      JOIN users u ON u.id = r.owner_id
      WHERE r.partner_id = ?
      ORDER BY r.created_at DESC
    `)
    .all(req.params.partnerId);

  const stats = db
    .prepare(`
      SELECT COUNT(*) as review_count, COALESCE(ROUND(AVG(rating), 1), 0) as avg_rating
      FROM reviews
      WHERE partner_id = ?
    `)
    .get(req.params.partnerId);

  res.json({ reviews, stats });
});

// Tambah ulasan pelanggan tentang tempat / dokter hewan (Pemilik Hewan)
router.post('/', requireAuth, requireRole('pemilik'), (req, res) => {
  const { partnerId, bookingId = null, rating, vetOrStaffName = '', comment } = req.body;

  if (!partnerId || !rating || !comment || !comment.trim()) {
    return res.status(400).json({ error: 'Rating bintang dan komentar ulasan wajib diisi.' });
  }

  const numRating = Number(rating);
  if (numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: 'Rating harus antara 1 sampai 5 bintang.' });
  }

  const partner = db
    .prepare("SELECT id, user_id, business_name FROM partners WHERE id = ? AND verification_status = 'verified'")
    .get(partnerId);
  if (!partner) {
    return res.status(404).json({ error: 'Mitra tidak ditemukan.' });
  }

  const info = db
    .prepare(`
      INSERT INTO reviews (partner_id, owner_id, booking_id, rating, vet_or_staff_name, comment)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(partner.id, req.user.id, bookingId || null, numRating, vetOrStaffName.trim(), comment.trim());

  // Kirim notifikasi web ke mitra bahwa ada ulasan baru
  db.prepare(`
    INSERT INTO web_notifications (user_id, notif_type, title, body, link_url)
    VALUES (?, 'ulasan', ?, ?, '/mitra-panel')
  `).run(
    partner.user_id,
    `Ulasan Baru (${numRating}★) dari ${req.user.name}`,
    comment.trim().slice(0, 120)
  );

  const created = db
    .prepare(`
      SELECT r.*, u.name as owner_name
      FROM reviews r
      JOIN users u ON u.id = r.owner_id
      WHERE r.id = ?
    `)
    .get(info.lastInsertRowid);

  res.status(201).json({ review: created });
});

export default router;
