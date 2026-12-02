import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import { runReminderCron } from '../reminders.js';

const router = Router();

router.use(requireAuth, requireRole('pemilik'));

// F-09: Daftar pengingat milik pemilik hewan
router.get('/', (req, res) => {
  // Pastikan pengingat H-3 / H-1 terbaru selalu tersinkronisasi (idempotent)
  runReminderCron('whatsapp');

  const reminders = db
    .prepare(`
      SELECT r.*, p.name as pet_name
      FROM reminders r
      LEFT JOIN pets p ON p.id = r.pet_id
      WHERE r.owner_id = ?
      ORDER BY r.created_at DESC
    `)
    .all(req.user.id);

  res.json({ reminders });
});

// Uji jalankan cron pengingat (untuk membuktikan idempotency & fallback WA -> Email -> Tautan)
router.post('/run-check', (req, res) => {
  const { simulateMode = 'whatsapp' } = req.body;
  const generated = runReminderCron(simulateMode);
  res.json({
    generatedCount: generated.length,
    message:
      generated.length > 0
        ? `${generated.length} pengingat baru berhasil dijadwalkan.`
        : 'Tidak ada pengingat baru (pengingat H-3/H-1 yang sudah terkirim tidak dikirim ganda).',
    generated,
  });
});

export default router;
