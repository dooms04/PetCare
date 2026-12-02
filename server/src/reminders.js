import { db } from './db.js';

/**
 * Simulasi pengiriman notifikasi sesuai PRD Bagian 9 & 15:
 * 1. Coba WhatsApp Gateway API
 * 2. Jika gagal, fallback ke Email
 * 3. Jika keduanya gagal, sediakan tautan konfirmasi cadangan (F-14)
 */
export function dispatchNotification({
  ownerId,
  petId = null,
  healthRecordId = null,
  bookingId = null,
  reminderType,
  title,
  dueDate,
  triggerLabel,
  idempotencyKey,
  fallbackUrl = '',
  simulateMode = 'whatsapp', // 'whatsapp' | 'email_fallback' | 'link_fallback'
}) {
  // Idempotency check: pastikan pengingat tidak pernah terkirim ganda
  const existing = db
    .prepare('SELECT * FROM reminders WHERE idempotency_key = ?')
    .get(idempotencyKey);
  if (existing) {
    return { skipped: true, reminder: existing };
  }

  let channelUsed = 'whatsapp';
  let status = 'terkirim';

  if (simulateMode === 'email_fallback') {
    channelUsed = 'email';
    status = 'terkirim';
  } else if (simulateMode === 'link_fallback') {
    channelUsed = 'fallback_link';
    status = 'fallback';
  }

  const stmt = db.prepare(`
    INSERT INTO reminders (
      owner_id, pet_id, health_record_id, booking_id,
      reminder_type, title, due_date, trigger_label,
      idempotency_key, channel_used, status, fallback_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const info = stmt.run(
    ownerId,
    petId,
    healthRecordId,
    bookingId,
    reminderType,
    title,
    dueDate,
    triggerLabel,
    idempotencyKey,
    channelUsed,
    status,
    fallbackUrl
  );

  const created = db.prepare('SELECT * FROM reminders WHERE id = ?').get(info.lastInsertRowid);
  return { skipped: false, reminder: created };
}

/**
 * Cron job idempotent: memindai catatan kesehatan (vaksin/pemeriksaan/grooming)
 * yang jatuh tempo H-3 atau H-1 dan membuat pengingat otomatis tanpa duplikasi.
 */
export function runReminderCron(simulateMode = 'whatsapp') {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const records = db
    .prepare(`
      SELECT hr.*, p.owner_id, p.name as pet_name
      FROM health_records hr
      JOIN pets p ON p.id = hr.pet_id
      WHERE hr.next_due_date IS NOT NULL AND hr.next_due_date != ''
    `)
    .all();

  const generated = [];

  for (const rec of records) {
    const due = new Date(`${rec.next_due_date}T00:00:00`);
    const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));

    if (diffDays <= 3 && diffDays >= 0) {
      const triggerLabel = diffDays <= 1 ? 'H-1' : 'H-3';
      const idempotencyKey = `health-${rec.id}-${rec.next_due_date}-${triggerLabel}`;
      const result = dispatchNotification({
        ownerId: rec.owner_id,
        petId: rec.pet_id,
        healthRecordId: rec.id,
        reminderType: rec.record_type,
        title: `Pengingat ${triggerLabel}: ${rec.title} untuk ${rec.pet_name} (${rec.next_due_date})`,
        dueDate: rec.next_due_date,
        triggerLabel,
        idempotencyKey,
        fallbackUrl: '/dashboard',
        simulateMode,
      });
      if (!result.skipped) {
        generated.push(result.reminder);
      }
    }
  }

  return generated;
}
