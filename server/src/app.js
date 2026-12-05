import express from 'express';
import cors from 'cors';
import { initDatabase } from './db.js';
import { runReminderCron } from './reminders.js';
import authRoutes from './routes/auth.js';
import petsRoutes from './routes/pets.js';
import partnersRoutes from './routes/partners.js';
import bookingsRoutes from './routes/bookings.js';
import remindersRoutes from './routes/reminders.js';
import adminRoutes from './routes/admin.js';
import reviewsRoutes from './routes/reviews.js';
import chatRoutes from './routes/chat.js';
import notificationsRoutes from './routes/notifications.js';

initDatabase();
runReminderCron('whatsapp');

export const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'PetCare Connect API',
    region: 'Kota Tegal',
    runtime: process.env.VERCEL ? 'vercel-serverless' : 'local-node',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/pets', petsRoutes);
app.use('/api/partners', partnersRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/reminders', remindersRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationsRoutes);

export default app;
