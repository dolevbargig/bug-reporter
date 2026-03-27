import express, { Request, Response } from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import fs from 'fs';
import db from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 4000;

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Types
interface Report {
  id: string;
  issueType: string;
  title: string;
  description: string;
  stepsToReproduce: string;
  impact: string;
  proofOfConcept?: string;
  contactName: string;
  contactEmail: string;
  severity?: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'NEW' | 'APPROVED' | 'RESOLVED' | 'REJECTED';
  createdAt: number;
  approvedAt?: number;
  attachmentUrl: string;
}

// File upload setup
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Files stored as [timestamp]-[uuid][ext] — timestamp makes them sortable, uuid prevents collisions
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'application/pdf'];
    cb(null, allowed.includes(file.mimetype));
  },
});

// ─── API Routes ────────────────────────────────────────────────────────────────

// GET /api/reports
app.get('/api/reports', (_req: Request, res: Response) => {
  const reports = db.prepare('SELECT * FROM reports ORDER BY createdAt DESC').all() as Report[];
  res.json(reports);
});

// GET /api/reports/my?email=xxx  — reports submitted by a specific user
app.get('/api/reports/my', (req: Request, res: Response) => {
  const { email } = req.query;
  if (!email) {
    res.status(400).json({ error: 'Email is required' });
    return;
  }
  const reports = db
    .prepare('SELECT * FROM reports WHERE contactEmail = ? ORDER BY createdAt DESC')
    .all(email as string) as Report[];
  res.json(reports);
});

// POST /api/reports
app.post('/api/reports', upload.single('attachment'), (req: Request, res: Response) => {
  const { issueType, title, description, stepsToReproduce, impact, proofOfConcept, contactName, contactEmail } = req.body;

  const attachmentUrl = req.file
    ? `/uploads/${req.file.filename}`
    : '/uploads/placeholder.txt';

  const newReport: Report = {
    id: uuidv4(),
    issueType: issueType || 'Other',
    title: title || '',
    description: description || '',
    stepsToReproduce: stepsToReproduce || '',
    impact: impact || '',
    proofOfConcept: proofOfConcept || '',
    contactName: contactName || '',
    contactEmail: contactEmail || '',
    status: 'NEW',
    createdAt: Date.now(),
    attachmentUrl,
  };

  db.prepare(`
    INSERT INTO reports
      (id, issueType, title, description, stepsToReproduce, impact, proofOfConcept,
       contactName, contactEmail, status, createdAt, approvedAt, attachmentUrl)
    VALUES
      (@id, @issueType, @title, @description, @stepsToReproduce, @impact, @proofOfConcept,
       @contactName, @contactEmail, @status, @createdAt, @approvedAt, @attachmentUrl)
  `).run({ ...newReport, approvedAt: null });

  res.status(201).json(newReport);
});

// POST /api/check-status
app.post('/api/check-status', (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email) {
    res.status(400).json({ error: 'Email is required' });
    return;
  }

  const entry = db
    .prepare('SELECT * FROM user_statuses WHERE LOWER(email) = LOWER(?)')
    .get(email) as { email: string; status: string; reason?: string } | undefined;

  if (!entry) {
    res.json({ status: 'allowed' });
    return;
  }

  res.json({ status: entry.status, reason: entry.reason });
});

// POST /api/reports/:id/severity
app.post('/api/reports/:id/severity', (req: Request, res: Response) => {
  const { severity } = req.body;
  const valid = ['Critical', 'High', 'Medium', 'Low'];

  if (!valid.includes(severity)) {
    res.status(400).json({ error: 'Invalid severity' });
    return;
  }

  const result = db
    .prepare('UPDATE reports SET severity = ? WHERE id = ?')
    .run(severity, req.params.id);

  if (result.changes === 0) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }

  const updated = db.prepare('SELECT * FROM reports WHERE id = ?').get(req.params.id) as Report;
  res.json(updated);
});

// POST /api/reports/:id/status — update status (NEW / APPROVED / REJECTED / RESOLVED)
app.post('/api/reports/:id/status', (req: Request, res: Response) => {
  const { status } = req.body;
  const valid = ['NEW', 'APPROVED', 'RESOLVED', 'REJECTED'];

  if (!valid.includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }

  const approvedAt = status === 'APPROVED' ? Date.now() : null;
  const result = db
    .prepare('UPDATE reports SET status = ?, approvedAt = ? WHERE id = ?')
    .run(status, approvedAt, req.params.id);

  if (result.changes === 0) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }

  const updated = db.prepare('SELECT * FROM reports WHERE id = ?').get(req.params.id) as Report;
  res.json(updated);
});

// DELETE /api/reports/:id
app.delete('/api/reports/:id', (req: Request, res: Response) => {
  const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(req.params.id) as Report | undefined;

  if (!report) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }

  // Only delete real uploads — placeholder.txt is a server-generated fallback, not a user file
  if (report.attachmentUrl && !report.attachmentUrl.includes('placeholder')) {
    const filePath = path.join(__dirname, '..', report.attachmentUrl);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }

  db.prepare('DELETE FROM reports WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// GET /api/users/blocked — list all blocked users
app.get('/api/users/blocked', (_req: Request, res: Response) => {
  const blocked = db
    .prepare("SELECT email, reason FROM user_statuses WHERE status = 'blacklisted' ORDER BY email")
    .all() as { email: string; reason: string | null }[];
  res.json(blocked);
});

// POST /api/users/block — block a user (body: { email, reason? })
app.post('/api/users/block', (req: Request, res: Response) => {
  const { email, reason } = req.body;

  if (!email) {
    res.status(400).json({ error: 'Email is required' });
    return;
  }

  // Protect admin accounts — can never be blocked
  const existing = db
    .prepare('SELECT status FROM user_statuses WHERE LOWER(email) = LOWER(?)')
    .get(email) as { status: string } | undefined;

  if (existing?.status === 'admin') {
    res.status(403).json({ error: 'Cannot block an admin account' });
    return;
  }

  db.prepare(
    'INSERT OR REPLACE INTO user_statuses (email, status, reason) VALUES (LOWER(?), ?, ?)'
  ).run(email, 'blacklisted', reason || null);

  res.json({ success: true });
});

// DELETE /api/users/block/:email — unblock a user
app.delete('/api/users/block/:email', (req: Request, res: Response) => {
  const email = decodeURIComponent(req.params.email);
  db.prepare(
    "DELETE FROM user_statuses WHERE LOWER(email) = LOWER(?) AND status = 'blacklisted'"
  ).run(email);
  res.json({ success: true });
});

// GET /api/health
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Server running at http://localhost:${PORT}`);
  console.log(`📁 Database: server/data/bugreporter.db`);
  console.log(`📎 Uploads:  server/uploads/\n`);
});
