import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Make sure the data folder exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db: Database.Database = new Database(path.join(dataDir, 'bugreporter.db'));

// Create tables on first run
db.exec(`
  CREATE TABLE IF NOT EXISTS reports (
    id              TEXT PRIMARY KEY,
    issueType       TEXT NOT NULL DEFAULT 'Other',
    title           TEXT NOT NULL DEFAULT '',
    description     TEXT NOT NULL DEFAULT '',
    stepsToReproduce TEXT NOT NULL DEFAULT '',
    impact          TEXT NOT NULL DEFAULT '',
    proofOfConcept  TEXT,
    contactName     TEXT NOT NULL DEFAULT '',
    contactEmail    TEXT NOT NULL DEFAULT '',
    severity        TEXT,
    status          TEXT NOT NULL DEFAULT 'NEW',
    createdAt       INTEGER NOT NULL,
    approvedAt      INTEGER,
    attachmentUrl   TEXT NOT NULL DEFAULT '/uploads/placeholder.txt'
  );

  CREATE TABLE IF NOT EXISTS user_statuses (
    email   TEXT PRIMARY KEY,
    status  TEXT NOT NULL,
    reason  TEXT
  );
`);

// Seed reports — only on first run (empty table)
const reportCount = (db.prepare('SELECT COUNT(*) as count FROM reports').get() as { count: number }).count;

if (reportCount === 0) {
  const insertReport = db.prepare(`
    INSERT INTO reports
      (id, issueType, title, description, stepsToReproduce, impact, proofOfConcept,
       contactName, contactEmail, status, createdAt, approvedAt, attachmentUrl)
    VALUES
      (@id, @issueType, @title, @description, @stepsToReproduce, @impact, @proofOfConcept,
       @contactName, @contactEmail, @status, @createdAt, @approvedAt, @attachmentUrl)
  `);

  insertReport.run({
    id: uuidv4(),
    issueType: 'Bug',
    title: 'App crashes when submitting form with special characters',
    description: 'The submit button causes a crash when the description field contains characters like <, >, or &.',
    stepsToReproduce: '1. Go to the report form\n2. Type <script> in the description\n3. Click Submit\n4. Page crashes with a white screen',
    impact: 'Users cannot submit reports containing common programming characters, blocking a key workflow.',
    proofOfConcept: 'Type any HTML tag in the description field and submit.',
    contactName: 'Alice Johnson',
    contactEmail: 'alice@example.com',
    status: 'NEW',
    createdAt: Date.now() - 86400000 * 3,
    approvedAt: null,
    attachmentUrl: '/uploads/placeholder.txt',
  });

  insertReport.run({
    id: uuidv4(),
    issueType: 'Feature Request',
    title: 'Add email notifications when report status changes',
    description: 'When an admin approves or resolves a report, the original reporter gets no notification.',
    stepsToReproduce: '1. Submit a bug report\n2. Have admin approve it\n3. Notice there is no email sent to the reporter',
    impact: 'Reporters have no way of knowing their issue was handled without manually checking back.',
    proofOfConcept: null,
    contactName: 'Bob Smith',
    contactEmail: 'bob@example.com',
    status: 'APPROVED',
    createdAt: Date.now() - 86400000 * 5,
    approvedAt: Date.now() - 86400000 * 2,
    attachmentUrl: '/uploads/placeholder.txt',
  });

  insertReport.run({
    id: uuidv4(),
    issueType: 'Bug',
    title: 'Form validation not working on Safari mobile',
    description: 'Required field validation does not trigger on Safari iOS 17. Users can submit empty forms.',
    stepsToReproduce: '1. Open the report form on iPhone Safari\n2. Leave all fields empty\n3. Tap Submit\n4. Form submits without errors',
    impact: 'Junk/empty reports end up in the admin dashboard, wasting triage time.',
    proofOfConcept: null,
    contactName: 'Carol Davis',
    contactEmail: 'carol@example.com',
    status: 'RESOLVED',
    createdAt: Date.now() - 86400000 * 7,
    approvedAt: Date.now() - 86400000 * 4,
    attachmentUrl: '/uploads/placeholder.txt',
  });

  console.log('✅ Database seeded with 3 demo reports');
}

// Seed user statuses — only on first run
const userCount = (db.prepare('SELECT COUNT(*) as count FROM user_statuses').get() as { count: number }).count;

if (userCount === 0) {
  const insertUser = db.prepare(
    'INSERT INTO user_statuses (email, status, reason) VALUES (@email, @status, @reason)'
  );
  insertUser.run({ email: 'admin@example.com',   status: 'admin',        reason: null });
  insertUser.run({ email: 'blocked@example.com', status: 'blacklisted',  reason: 'Account suspended due to policy violation' });
  insertUser.run({ email: 'spam@test.com',        status: 'blacklisted',  reason: 'Multiple spam reports received' });

  console.log('✅ Database seeded with user statuses');
}

export default db;
