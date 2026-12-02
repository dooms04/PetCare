import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

// F-15: Ringkasan Panel Admin (verifikasi mitra, transaksi & komisi 10%, langganan & titik impas)
router.get('/overview', (req, res) => {
  const partners = db
    .prepare(`
      SELECT p.*, u.name as owner_name, u.email as owner_email,
             s.status as subscription_status, s.trial_ends_at, s.current_period_end, s.bonus_months
      FROM partners p
      JOIN users u ON u.id = p.user_id
      LEFT JOIN subscriptions s ON s.partner_id = p.id
      ORDER BY CASE p.verification_status WHEN 'pending' THEN 0 WHEN 'verified' THEN 1 ELSE 2 END, p.created_at DESC
    `)
    .all();

  const transactions = db
    .prepare(`
      SELECT t.*, b.booking_code, b.booking_date, b.status as booking_status,
             pr.business_name as partner_name, u.name as owner_name, s.name as service_name
      FROM transactions t
      JOIN bookings b ON b.id = t.booking_id
      JOIN partners pr ON pr.id = t.partner_id
      JOIN users u ON u.id = b.owner_id
      JOIN services s ON s.id = b.service_id
      ORDER BY t.paid_at DESC
    `)
    .all();

  const deletionRequests = db
    .prepare(`
      SELECT id, name, email, role, whatsapp, deletion_reason, created_at
      FROM users
      WHERE deletion_requested = 1
    `)
    .all();

  const metrics = db
    .prepare(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'pemilik') as total_owners,
        (SELECT COUNT(*) FROM partners WHERE verification_status = 'verified') as verified_partners,
        (SELECT COUNT(*) FROM partners WHERE verification_status = 'pending') as pending_partners,
        (SELECT COUNT(*) FROM subscriptions WHERE status = 'active') as active_subscribers,
        (SELECT COUNT(*) FROM transactions WHERE payment_status = 'paid') as paid_transactions,
        (SELECT COALESCE(SUM(gross_amount), 0) FROM transactions WHERE payment_status = 'paid') as total_gmv,
        (SELECT COALESCE(SUM(platform_commission), 0) FROM transactions WHERE payment_status = 'paid') as total_commission,
        (SELECT COALESCE(SUM(gateway_fee), 0) FROM transactions WHERE payment_status = 'paid') as total_gateway_fee
    `)
    .get();

  // Hitung metrik bisnis sesuai Bagian 13 PRD (biaya tetap Rp 1.000.000/bln, target BEP 79 transaksi atau 10 mitra berlangganan)
  const monthlySubscriptionRevenue = metrics.active_subscribers * 100000;
  const netContributionFromTx = metrics.total_commission - metrics.total_gateway_fee;
  const totalNetRevenue = netContributionFromTx + monthlySubscriptionRevenue;
  const fixedMonthlyCost = 1000000;

  res.json({
    partners,
    transactions,
    deletionRequests,
    metrics: {
      ...metrics,
      monthly_subscription_revenue: monthlySubscriptionRevenue,
      net_contribution_from_tx: netContributionFromTx,
      total_net_revenue: totalNetRevenue,
      fixed_monthly_cost: fixedMonthlyCost,
      bep_progress_percent: Math.min(100, Math.round((totalNetRevenue / fixedMonthlyCost) * 100)),
    },
  });
});

// F-10 & F-15: Verifikasi atau tolak dokumen izin mitra
router.patch('/partners/:id/verify', (req, res) => {
  const { status, note = '' } = req.body;
  if (!['verified', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Status verifikasi tidak valid.' });
  }

  const partner = db.prepare('SELECT * FROM partners WHERE id = ?').get(req.params.id);
  if (!partner) {
    return res.status(404).json({ error: 'Mitra tidak ditemukan.' });
  }

  db.prepare(`
    UPDATE partners
    SET verification_status = ?, verification_note = ?
    WHERE id = ?
  `).run(status, note, partner.id);

  const updated = db.prepare('SELECT * FROM partners WHERE id = ?').get(partner.id);
  res.json({ partner: updated });
});

// F-17: Eksekusi penghapusan data pengguna atas permintaan
router.delete('/users/:id', (req, res) => {
  const user = db.prepare('SELECT id, role FROM users WHERE id = ?').get(req.params.id);
  if (!user || user.role === 'admin') {
    return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  res.json({ success: true, message: 'Data pengguna berhasil dihapus secara permanen.' });
});

export default router;
