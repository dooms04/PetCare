import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

// Ambil notifikasi web terupdate untuk pengguna saat ini
router.get('/', (req, res) => {
  const notifications = db
    .prepare(`
      SELECT * FROM web_notifications
      WHERE user_id = ?
      ORDER BY id DESC
      LIMIT 25
    `)
    .all(req.user.id);

  const unread = db
    .prepare('SELECT COUNT(*) as count FROM web_notifications WHERE user_id = ? AND is_read = 0')
    .get(req.user.id);

  res.json({ notifications, unreadCount: unread.count });
});

// Tandai 1 notifikasi sudah dibaca
router.patch('/:id/read', (req, res) => {
  db.prepare('UPDATE web_notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
    req.params.id,
    req.user.id
  );
  res.json({ success: true });
});

// Tandai semua notifikasi sudah dibaca
router.post('/read-all', (req, res) => {
  db.prepare('UPDATE web_notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ success: true });
});

export default router;
