import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { app } from './app.js';
import { runReminderCron } from './reminders.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

// Jalankan cron pengingat setiap 15 menit saat berjalan di server lokal/VPS (idempotent)
setInterval(() => {
  try {
    runReminderCron('whatsapp');
  } catch (err) {
    console.error('[Cron Pengingat] Gagal:', err.message);
  }
}, 15 * 60 * 1000);

// Sajikan hasil build Vue jika tersedia (untuk mode produksi non-Vercel)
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
