import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import { runReminderCron } from '../reminders.js';

const router = Router();

// Semua endpoint hewan hanya untuk pemilik hewan (isolasi data: hanya data milik sendiri)
router.use(requireAuth, requireRole('pemilik'));

// F-03: Daftar hewan milik pemilik
router.get('/', (req, res) => {
  const pets = db
    .prepare('SELECT * FROM pets WHERE owner_id = ? ORDER BY created_at DESC')
    .all(req.user.id);

  const records = db
    .prepare(`
      SELECT hr.*
      FROM health_records hr
      JOIN pets p ON p.id = hr.pet_id
      WHERE p.owner_id = ?
      ORDER BY hr.performed_date DESC
    `)
    .all(req.user.id);

  const enriched = pets.map((pet) => ({
    ...pet,
    health_records: records.filter((r) => r.pet_id === pet.id),
  }));

  res.json({ pets: enriched });
});

// F-03: Tambah profil hewan baru
router.post('/', (req, res) => {
  const { name, species, breed = '', birthDate = '', weightKg = null, notes = '' } = req.body;
  if (!name || !species) {
    return res.status(400).json({ error: 'Nama hewan dan jenis hewan wajib diisi.' });
  }

  const info = db
    .prepare(`
      INSERT INTO pets (owner_id, name, species, breed, birth_date, weight_kg, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(req.user.id, name.trim(), species, breed.trim(), birthDate, weightKg ? Number(weightKg) : null, notes.trim());

  const pet = db.prepare('SELECT * FROM pets WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ pet: { ...pet, health_records: [] } });
});

// F-03: Ubah profil hewan
router.put('/:id', (req, res) => {
  const pet = db
    .prepare('SELECT * FROM pets WHERE id = ? AND owner_id = ?')
    .get(req.params.id, req.user.id);
  if (!pet) {
    return res.status(404).json({ error: 'Hewan peliharaan tidak ditemukan.' });
  }

  const { name, species, breed, birthDate, weightKg, notes } = req.body;
  db.prepare(`
    UPDATE pets
    SET name = ?, species = ?, breed = ?, birth_date = ?, weight_kg = ?, notes = ?
    WHERE id = ? AND owner_id = ?
  `).run(
    name ?? pet.name,
    species ?? pet.species,
    breed ?? pet.breed,
    birthDate ?? pet.birth_date,
    weightKg !== undefined ? (weightKg === '' ? null : Number(weightKg)) : pet.weight_kg,
    notes ?? pet.notes,
    pet.id,
    req.user.id
  );

  const updated = db.prepare('SELECT * FROM pets WHERE id = ?').get(pet.id);
  res.json({ pet: updated });
});

// F-03: Hapus profil hewan
router.delete('/:id', (req, res) => {
  const info = db
    .prepare('DELETE FROM pets WHERE id = ? AND owner_id = ?')
    .run(req.params.id, req.user.id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Hewan peliharaan tidak ditemukan.' });
  }
  res.json({ success: true });
});

// F-04: Tambah catatan vaksin / pemeriksaan / grooming per hewan
router.post('/:id/records', (req, res) => {
  const pet = db
    .prepare('SELECT * FROM pets WHERE id = ? AND owner_id = ?')
    .get(req.params.id, req.user.id);
  if (!pet) {
    return res.status(404).json({ error: 'Hewan peliharaan tidak ditemukan.' });
  }

  const { recordType, title, performedDate, nextDueDate = '', vetOrClinic = '', notes = '' } = req.body;
  if (!recordType || !title || !performedDate) {
    return res.status(400).json({ error: 'Jenis catatan, judul, dan tanggal pelaksanaan wajib diisi.' });
  }

  const info = db
    .prepare(`
      INSERT INTO health_records (pet_id, record_type, title, performed_date, next_due_date, vet_or_clinic, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(pet.id, recordType, title.trim(), performedDate, nextDueDate, vetOrClinic.trim(), notes.trim());

  // Jalankan pengecekan pengingat otomatis (idempotent)
  runReminderCron('whatsapp');

  const record = db.prepare('SELECT * FROM health_records WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ record });
});

// F-05: Riwayat perawatan (gabungan reservasi selesai + catatan kesehatan, bisa difilter per hewan)
router.get('/history/all', (req, res) => {
  const { petId } = req.query;

  let bookingSql = `
    SELECT b.id, b.booking_code, b.booking_date, b.slot_time, b.status, b.total_price, b.notes,
           p.id as pet_id, p.name as pet_name, p.species as pet_species,
           pr.business_name as partner_name, pr.category as partner_category, pr.area as partner_area,
           s.name as service_name
    FROM bookings b
    JOIN pets p ON p.id = b.pet_id
    JOIN partners pr ON pr.id = b.partner_id
    JOIN services s ON s.id = b.service_id
    WHERE b.owner_id = ? AND b.status = 'selesai'
  `;
  const params = [req.user.id];
  if (petId) {
    bookingSql += ' AND b.pet_id = ?';
    params.push(Number(petId));
  }
  bookingSql += ' ORDER BY b.booking_date DESC';

  const completedBookings = db.prepare(bookingSql).all(...params);
  res.json({ history: completedBookings });
});

export default router;
