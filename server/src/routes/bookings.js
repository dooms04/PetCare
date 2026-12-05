import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import { dispatchNotification, runReminderCron } from '../reminders.js';

const router = Router();

// F-14: Tautan konfirmasi cadangan (dapat diakses langsung oleh pemilik jika WA & Email gagal)
router.get('/confirm/:code', (req, res) => {
  const booking = db
    .prepare(`
      SELECT b.*,
             u.name as owner_name, u.whatsapp as owner_whatsapp,
             pt.name as pet_name, pt.species as pet_species,
             pr.business_name as partner_name, pr.category as partner_category,
             pr.area as partner_area, pr.address as partner_address, pr.whatsapp as partner_whatsapp,
             s.name as service_name,
             t.gross_amount, t.platform_commission, t.gateway_fee, t.payment_method, t.payment_status, t.midtrans_order_id
      FROM bookings b
      JOIN users u ON u.id = b.owner_id
      JOIN pets pt ON pt.id = b.pet_id
      JOIN partners pr ON pr.id = b.partner_id
      JOIN services s ON s.id = b.service_id
      LEFT JOIN transactions t ON t.booking_id = b.id
      WHERE b.booking_code = ?
    `)
    .get(req.params.code);

  if (!booking) {
    return res.status(404).json({ error: 'Kode reservasi tidak ditemukan.' });
  }

  res.json({ booking });
});

// F-08: Daftar reservasi milik pemilik hewan
router.get('/my', requireAuth, requireRole('pemilik'), (req, res) => {
  const bookings = db
    .prepare(`
      SELECT b.*,
             pt.name as pet_name, pt.species as pet_species,
             pr.business_name as partner_name, pr.category as partner_category,
             pr.area as partner_area, pr.address as partner_address, pr.whatsapp as partner_whatsapp,
             s.name as service_name,
             t.payment_method, t.payment_status, t.midtrans_order_id
      FROM bookings b
      JOIN pets pt ON pt.id = b.pet_id
      JOIN partners pr ON pr.id = b.partner_id
      JOIN services s ON s.id = b.service_id
      LEFT JOIN transactions t ON t.booking_id = b.id
      WHERE b.owner_id = ?
      ORDER BY b.created_at DESC
    `)
    .all(req.user.id);

  res.json({ bookings });
});

// F-07 & F-12: Buat reservasi + pembayaran Midtrans + komisi 10% + konfirmasi otomatis
router.post('/', requireAuth, requireRole('pemilik'), (req, res) => {
  const {
    partnerId,
    serviceId,
    petId,
    bookingDate,
    slotTime,
    notes = '',
    paymentMethod = 'Midtrans QRIS',
    simulateNotification = 'whatsapp', // 'whatsapp' | 'email_fallback' | 'link_fallback'
  } = req.body;

  if (!partnerId || !serviceId || !petId || !bookingDate || !slotTime) {
    return res.status(400).json({ error: 'Layanan, hewan, tanggal, dan jam kunjungan wajib dipilih.' });
  }

  // Pastikan mitra terverifikasi
  const partner = db
    .prepare("SELECT * FROM partners WHERE id = ? AND verification_status = 'verified'")
    .get(partnerId);
  if (!partner) {
    return res.status(400).json({ error: 'Mitra belum terverifikasi atau tidak ditemukan.' });
  }

  // Pastikan hewan milik pengguna saat ini
  const pet = db
    .prepare('SELECT * FROM pets WHERE id = ? AND owner_id = ?')
    .get(petId, req.user.id);
  if (!pet) {
    return res.status(403).json({ error: 'Hewan peliharaan bukan milik akun Anda.' });
  }

  // Pastikan layanan aktif milik mitra
  const service = db
    .prepare('SELECT * FROM services WHERE id = ? AND partner_id = ? AND is_active = 1')
    .get(serviceId, partner.id);
  if (!service) {
    return res.status(404).json({ error: 'Layanan tidak tersedia.' });
  }

  // Kriteria Penerimaan #1: Dua reservasi tidak boleh menempati slot yang sama jika kapasitas penuh
  const slot = db
    .prepare('SELECT * FROM schedule_slots WHERE partner_id = ? AND slot_time = ? AND is_active = 1')
    .get(partner.id, slotTime);
  if (!slot) {
    return res.status(400).json({ error: 'Slot waktu tidak tersedia pada jadwal mitra.' });
  }

  const used = db
    .prepare(`
      SELECT COUNT(*) as count
      FROM bookings
      WHERE partner_id = ? AND booking_date = ? AND slot_time = ? AND status IN ('diajukan', 'dikonfirmasi')
    `)
    .get(partner.id, bookingDate, slotTime);

  if (used.count >= slot.max_capacity) {
    return res.status(409).json({
      error: `Slot ${slotTime} pada ${bookingDate} sudah penuh (${used.count}/${slot.max_capacity}). Silakan pilih jam lain.`,
    });
  }

  // Buat reservasi: alur PRD -> diajukan lalu dikonfirmasi otomatis setelah pembayaran
  const bookingCode = 'PC-TGL-' + crypto.randomBytes(2).toString('hex').toUpperCase();
  const grossAmount = service.price;
  const platformCommission = Math.round(grossAmount * 0.1); // 10% komisi platform
  const gatewayFee = Math.round(grossAmount * 0.015); // 1.5% biaya payment gateway
  const partnerNet = grossAmount - platformCommission - gatewayFee;
  const midtransOrderId = `MID-${bookingCode}`;

  const bookingInfo = db
    .prepare(`
      INSERT INTO bookings (
        booking_code, owner_id, pet_id, partner_id, service_id,
        booking_date, slot_time, status, notes, total_price
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'dikonfirmasi', ?, ?)
    `)
    .run(
      bookingCode,
      req.user.id,
      pet.id,
      partner.id,
      service.id,
      bookingDate,
      slotTime,
      notes.trim(),
      grossAmount
    );

  const bookingId = Number(bookingInfo.lastInsertRowid);

  db.prepare(`
    INSERT INTO transactions (
      booking_id, partner_id, gross_amount, platform_commission,
      gateway_fee, partner_net, payment_method, payment_status, midtrans_order_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'paid', ?)
  `).run(
    bookingId,
    partner.id,
    grossAmount,
    platformCommission,
    gatewayFee,
    partnerNet,
    paymentMethod,
    midtransOrderId
  );

  // Kirim notifikasi konfirmasi (dengan fallback Email -> Tautan Konfirmasi Cadangan)
  const fallbackUrl = `/konfirmasi/${bookingCode}`;
  const notif = dispatchNotification({
    ownerId: req.user.id,
    petId: pet.id,
    bookingId,
    reminderType: 'reservasi',
    title: `Reservasi ${bookingCode} Dikonfirmasi: ${service.name} di ${partner.business_name} (${bookingDate} ${slotTime})`,
    dueDate: bookingDate,
    triggerLabel: 'Konfirmasi',
    idempotencyKey: `booking-confirm-${bookingId}`,
    fallbackUrl,
    simulateMode: simulateNotification,
  });

  // Notifikasi Web untuk Pemilik & Mitra
  db.prepare(`
    INSERT INTO web_notifications (user_id, notif_type, title, body, link_url)
    VALUES (?, 'reservasi', ?, ?, ?)
  `).run(
    req.user.id,
    `Reservasi ${bookingCode} Dikonfirmasi`,
    `${service.name} untuk ${pet.name} di ${partner.business_name} (${bookingDate} · ${slotTime}) telah dibayar via ${paymentMethod}.`,
    fallbackUrl
  );

  db.prepare(`
    INSERT INTO web_notifications (user_id, notif_type, title, body, link_url)
    VALUES (?, 'reservasi', ?, ?, '/mitra-panel')
  `).run(
    partner.user_id,
    `Reservasi Baru: ${bookingCode}`,
    `${req.user.name} memesan ${service.name} untuk ${pet.name} (${bookingDate} · ${slotTime}).`
  );

  const created = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  res.status(201).json({
    booking: created,
    transaction: {
      gross_amount: grossAmount,
      platform_commission: platformCommission,
      gateway_fee: gatewayFee,
      partner_net: partnerNet,
      midtrans_order_id: midtransOrderId,
      payment_method: paymentMethod,
    },
    notification: notif.reminder,
    fallbackUrl,
  });
});

// F-08: Ubah status reservasi (selesai oleh mitra -> perbarui riwayat perawatan + jadwal kontrol berikutnya + notifikasi web)
router.patch('/:id/status', requireAuth, (req, res) => {
  const { status, nextDueDate = '', medicalNotes = '' } = req.body;
  if (!['diajukan', 'dikonfirmasi', 'selesai', 'dibatalkan'].includes(status)) {
    return res.status(400).json({ error: 'Status reservasi tidak valid.' });
  }

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) {
    return res.status(404).json({ error: 'Reservasi tidak ditemukan.' });
  }

  // Isolasi akses
  if (req.user.role === 'pemilik') {
    if (booking.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Anda tidak berhak mengubah reservasi ini.' });
    }
    if (status !== 'dibatalkan') {
      return res.status(403).json({ error: 'Pemilik hewan hanya dapat membatalkan reservasi.' });
    }
  } else if (req.user.role === 'mitra') {
    const partner = db.prepare('SELECT id FROM partners WHERE user_id = ?').get(req.user.id);
    if (!partner || booking.partner_id !== partner.id) {
      return res.status(403).json({ error: 'Reservasi ini bukan milik mitra Anda.' });
    }
  }

  const refundStatus =
    status === 'dibatalkan' ? 'Pengembalian dana diproses (maks. 1 hari kerja)' : booking.refund_status;

  db.prepare(`
    UPDATE bookings
    SET status = ?, refund_status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(status, refundStatus, booking.id);

  if (status === 'dibatalkan') {
    db.prepare(`UPDATE transactions SET payment_status = 'refunded' WHERE booking_id = ?`).run(
      booking.id
    );
  }

  // Jika selesai, otomatis catat ke health_records + jadwalkan kontrol/vaksin berikutnya + kirim notifikasi web
  if (status === 'selesai') {
    const partner = db.prepare('SELECT business_name, category FROM partners WHERE id = ?').get(booking.partner_id);
    const service = db.prepare('SELECT name FROM services WHERE id = ?').get(booking.service_id);
    const pet = db.prepare('SELECT name FROM pets WHERE id = ?').get(booking.pet_id);
    const recordType =
      partner?.category === 'grooming'
        ? 'grooming'
        : service?.name.toLowerCase().includes('vaksin')
        ? 'vaksin'
        : 'pemeriksaan';

    // Jika mitra tidak mengisi jadwal kontrol berikutnya, usulkan otomatis +30 hari (grooming) atau +90 hari (klinik)
    let computedNextDue = nextDueDate;
    if (!computedNextDue && (recordType === 'grooming' || recordType === 'vaksin' || recordType === 'pemeriksaan')) {
      const next = new Date(`${booking.booking_date}T00:00:00`);
      next.setDate(next.getDate() + (recordType === 'grooming' ? 30 : 90));
      computedNextDue = next.toISOString().slice(0, 10);
    }

    const noteText = medicalNotes
      ? `${medicalNotes} (Reservasi ${booking.booking_code})`
      : `Selesai melalui reservasi ${booking.booking_code}`;

    db.prepare(`
      INSERT INTO health_records (pet_id, record_type, title, performed_date, next_due_date, vet_or_clinic, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      booking.pet_id,
      recordType,
      service?.name || 'Perawatan Layanan',
      booking.booking_date,
      computedNextDue,
      partner?.business_name || '',
      noteText
    );

    runReminderCron('whatsapp');

    // Notifikasi Web langsung ke Pemilik Hewan tentang hasil periksa & jadwal berikutnya
    db.prepare(`
      INSERT INTO web_notifications (user_id, notif_type, title, body, link_url)
      VALUES (?, 'jadwal', ?, ?, '/dashboard')
    `).run(
      booking.owner_id,
      `Perawatan ${pet?.name || 'Anabul'} Selesai — Jadwal Berikutnya Tersedia`,
      `${service?.name} di ${partner?.business_name} selesai. Jadwal kontrol/perawatan berikutnya dijadwalkan pada ${computedNextDue}. Jangan lupa beri ulasan!`
    );
  } else if (status === 'dibatalkan') {
    db.prepare(`
      INSERT INTO web_notifications (user_id, notif_type, title, body, link_url)
      VALUES (?, 'reservasi', ?, ?, '/dashboard')
    `).run(
      booking.owner_id,
      `Reservasi ${booking.booking_code} Dibatalkan`,
      'Pengembalian dana sedang diproses otomatis (maksimal 1 hari kerja).'
    );
  }

  // Kirim notifikasi perubahan status
  dispatchNotification({
    ownerId: booking.owner_id,
    petId: booking.pet_id,
    bookingId: booking.id,
    reminderType: 'reservasi',
    title: `Status Reservasi ${booking.booking_code} diperbarui menjadi: ${status.toUpperCase()}`,
    dueDate: booking.booking_date,
    triggerLabel: 'Konfirmasi',
    idempotencyKey: `booking-status-${booking.id}-${status}`,
    fallbackUrl: `/konfirmasi/${booking.booking_code}`,
    simulateMode: 'whatsapp',
  });

  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id);
  res.json({ booking: updated });
});

export default router;
