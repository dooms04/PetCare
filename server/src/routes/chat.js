import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

// Daftar thread chat milik pemilik hewan atau mitra
router.get('/threads', (req, res) => {
  if (req.user.role === 'pemilik') {
    const threads = db
      .prepare(`
        SELECT cm.partner_id,
               p.business_name as partner_name,
               p.category as partner_category,
               p.area as partner_area,
               MAX(cm.created_at) as last_message_at,
               (SELECT message FROM chat_messages c2 WHERE c2.partner_id = cm.partner_id AND c2.owner_id = cm.owner_id ORDER BY c2.id DESC LIMIT 1) as last_message,
               SUM(CASE WHEN cm.sender_role = 'mitra' AND cm.is_read = 0 THEN 1 ELSE 0 END) as unread_count
        FROM chat_messages cm
        JOIN partners p ON p.id = cm.partner_id
        WHERE cm.owner_id = ?
        GROUP BY cm.partner_id
        ORDER BY last_message_at DESC
      `)
      .all(req.user.id);
    return res.json({ threads });
  }

  if (req.user.role === 'mitra') {
    const partner = db.prepare('SELECT id FROM partners WHERE user_id = ?').get(req.user.id);
    if (!partner) return res.json({ threads: [] });

    const threads = db
      .prepare(`
        SELECT cm.owner_id,
               u.name as owner_name,
               u.whatsapp as owner_whatsapp,
               MAX(cm.created_at) as last_message_at,
               (SELECT message FROM chat_messages c2 WHERE c2.partner_id = cm.partner_id AND c2.owner_id = cm.owner_id ORDER BY c2.id DESC LIMIT 1) as last_message,
               SUM(CASE WHEN cm.sender_role = 'pemilik' AND cm.is_read = 0 THEN 1 ELSE 0 END) as unread_count
        FROM chat_messages cm
        JOIN users u ON u.id = cm.owner_id
        WHERE cm.partner_id = ?
        GROUP BY cm.owner_id
        ORDER BY last_message_at DESC
      `)
      .all(partner.id);
    return res.json({ threads });
  }

  res.json({ threads: [] });
});

// Ambil isi pesan antara pemilik dan mitra
router.get('/messages', (req, res) => {
  let partnerId = Number(req.query.partnerId);
  let ownerId = Number(req.query.ownerId);

  if (req.user.role === 'pemilik') {
    ownerId = req.user.id;
    if (!partnerId) return res.status(400).json({ error: 'partnerId wajib diisi.' });
    // Tandai pesan dari mitra sebagai sudah dibaca
    db.prepare(
      "UPDATE chat_messages SET is_read = 1 WHERE partner_id = ? AND owner_id = ? AND sender_role = 'mitra'"
    ).run(partnerId, ownerId);
  } else if (req.user.role === 'mitra') {
    const partner = db.prepare('SELECT id FROM partners WHERE user_id = ?').get(req.user.id);
    if (!partner) return res.status(404).json({ error: 'Mitra tidak ditemukan.' });
    partnerId = partner.id;
    if (!ownerId) return res.status(400).json({ error: 'ownerId wajib diisi.' });
    db.prepare(
      "UPDATE chat_messages SET is_read = 1 WHERE partner_id = ? AND owner_id = ? AND sender_role = 'pemilik'"
    ).run(partnerId, ownerId);
  } else {
    return res.status(403).json({ error: 'Fitur chat hanya untuk pemilik hewan dan mitra.' });
  }

  const messages = db
    .prepare(`
      SELECT * FROM chat_messages
      WHERE partner_id = ? AND owner_id = ?
      ORDER BY id ASC
    `)
    .all(partnerId, ownerId);

  res.json({ messages });
});

// Kirim pesan baru + buat notifikasi web otomatis ke penerima
router.post('/messages', (req, res) => {
  const { partnerId: rawPartnerId, ownerId: rawOwnerId, message } = req.body;
  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
  }

  let partnerId = Number(rawPartnerId);
  let ownerId = Number(rawOwnerId);
  let senderRole = req.user.role;
  let senderName = req.user.name;
  let recipientUserId = null;
  let linkUrl = '';

  if (req.user.role === 'pemilik') {
    ownerId = req.user.id;
    const partner = db.prepare('SELECT id, user_id, business_name FROM partners WHERE id = ?').get(partnerId);
    if (!partner) return res.status(404).json({ error: 'Mitra tidak ditemukan.' });
    recipientUserId = partner.user_id;
    linkUrl = '/mitra-panel';
  } else if (req.user.role === 'mitra') {
    const partner = db.prepare('SELECT id, business_name FROM partners WHERE user_id = ?').get(req.user.id);
    if (!partner) return res.status(404).json({ error: 'Mitra tidak ditemukan.' });
    partnerId = partner.id;
    senderName = partner.business_name;
    recipientUserId = ownerId;
    linkUrl = `/mitra/${partner.id}`;
  } else {
    return res.status(403).json({ error: 'Fitur chat hanya untuk pemilik hewan dan mitra.' });
  }

  const info = db
    .prepare(`
      INSERT INTO chat_messages (partner_id, owner_id, sender_role, sender_name, message, is_read)
      VALUES (?, ?, ?, ?, ?, 0)
    `)
    .run(partnerId, ownerId, senderRole, senderName, message.trim());

  if (recipientUserId) {
    db.prepare(`
      INSERT INTO web_notifications (user_id, notif_type, title, body, link_url)
      VALUES (?, 'chat', ?, ?, ?)
    `).run(recipientUserId, `Pesan baru dari ${senderName}`, message.trim().slice(0, 110), linkUrl);
  }

  const created = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ message: created });
});

export default router;
