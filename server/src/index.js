import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './db.js';
import { runReminderCron } from './reminders.js';
import authRoutes from './routes/auth.js';
import petsRoutes from './routes/pets.js';
import partnersRoutes from './routes/partners.js';
import bookingsRoutes from './routes/bookings.js';
import remindersRoutes from './routes/reminders.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

initDatabase();

// Jalankan cron pengingat saat startup & setiap 15 menit (idempotent)
runReminderCron('whatsapp');
setInterval(() => {
  try {
    runReminderCron('whatsapp');
  } catch (err) {
    console.error('[Cron Pengingat] Gagal:', err.message);
  }
}, 15 * 60 * 1000);

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'PetCare Connect API', region: 'Kota Tegal' });
});

app.use('/api/auth', authRoutes);
app.use('/api/pets', petsRoutes);
app.use('/api/partners', partnersRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/reminders', remindersRoutes);
app.use('/api/admin', adminRoutes);

// Sajikan hasil build Vue jika tersedia (untuk mode produksi)
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`PetCare Connect API berjalan di http://localhost:${PORT}`);
});
