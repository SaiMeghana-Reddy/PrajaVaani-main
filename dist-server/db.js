import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { classifyComplaint } from './nlp/classifier.js';
import { computeSeverity } from './nlp/severity.js';
import { DEPARTMENT_BY_CATEGORY } from './nlp/lexicon.js';
let dbInstance = null;
export function withTransaction(db, fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
        const result = fn();
        db.exec('COMMIT');
        return result;
    }
    catch (err) {
        db.exec('ROLLBACK');
        throw err;
    }
}
export function getDb(dbPathOverride) {
    if (dbInstance)
        return dbInstance;
    const targetPath = dbPathOverride || process.env.DB_PATH || path.resolve(process.cwd(), 'data', 'prajavaani.db');
    if (targetPath !== ':memory:') {
        fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    }
    const db = new DatabaseSync(targetPath);
    db.exec('PRAGMA journal_mode = WAL;');
    initSchema(db);
    seedIfEmpty(db);
    dbInstance = db;
    return db;
}
export function initSchema(db) {
    db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      phone TEXT PRIMARY KEY,
      name TEXT,
      area TEXT,
      preferred_language TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      phone TEXT,
      citizen_name TEXT,
      language TEXT,
      transcript TEXT,
      location TEXT,
      category TEXT,
      confidence REAL,
      severity INTEGER,
      severity_reasons TEXT,
      report_count INTEGER DEFAULT 1,
      department TEXT,
      status TEXT DEFAULT 'Submitted',
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS status_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id TEXT,
      status TEXT,
      note TEXT,
      at TEXT
    );

    CREATE TABLE IF NOT EXISTS counters (
      name TEXT PRIMARY KEY,
      value INTEGER NOT NULL
    );
  `);
    // Safe column migrations if upgrading an existing SQLite DB file
    const userCols = db.prepare(`PRAGMA table_info(users)`).all();
    if (!userCols.some((c) => c.name === 'area')) {
        db.exec(`ALTER TABLE users ADD COLUMN area TEXT`);
    }
    const compCols = db.prepare(`PRAGMA table_info(complaints)`).all();
    if (!compCols.some((c) => c.name === 'citizen_name')) {
        db.exec(`ALTER TABLE complaints ADD COLUMN citizen_name TEXT`);
    }
    db.prepare(`INSERT OR IGNORE INTO counters (name, value) VALUES ('complaint_seq', 1000)`).run();
}
export function toComplaintDTO(row) {
    let reasons = [];
    try {
        const parsed = JSON.parse(row.severity_reasons || '[]');
        if (Array.isArray(parsed))
            reasons = parsed;
    }
    catch {
        reasons = [];
    }
    return {
        id: row.id,
        phone: row.phone,
        citizenName: row.citizen_name || null,
        language: row.language,
        transcript: row.transcript,
        location: row.location,
        category: row.category,
        confidence: row.confidence,
        severity: row.severity,
        severityReasons: reasons,
        reportCount: row.report_count,
        department: row.department,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}
export function nextComplaintId(db) {
    db.prepare(`UPDATE counters SET value = value + 1 WHERE name = 'complaint_seq'`).run();
    const row = db.prepare(`SELECT value FROM counters WHERE name = 'complaint_seq'`).get();
    return `PV${String(row.value).padStart(4, '0')}`;
}
const SEED_ITEMS = [
    {
        phone: '9848022338',
        language: 'te',
        transcript: 'బెంజ్ సర్కిల్ వద్ద మెయిన్ రోడ్డు మీద పెద్ద గుంతలు పడ్డాయి. ప్రమాదాలు జరుగుతున్నాయి.',
        location: 'Benz Circle, Vijayawada',
        reportCount: 6,
        status: 'In Progress',
        daysAgo: 4,
        note: 'Municipal engineering crew inspected site; patching scheduled.',
    },
    {
        phone: '9010203040',
        language: 'te',
        transcript: 'ద్వారకా నగర్ లో 3 రోజులుగా తాగునీరు రావడం లేదు. పైపులైన్ లీకేజీ ఉంది.',
        location: 'Dwaraka Nagar, Visakhapatnam',
        reportCount: 4,
        status: 'Under Review',
        daysAgo: 3,
        note: 'Assigned to Water Supply junior engineer.',
    },
    {
        phone: '9440112233',
        language: 'en',
        transcript: 'Streetlights on 5th lane have not been working for a week near the school.',
        location: '5th Lane, Lakshmipuram, Guntur',
        reportCount: 3,
        status: 'Submitted',
        daysAgo: 2,
    },
    {
        phone: '9811223344',
        language: 'hi',
        transcript: 'मुख्य बाजार के पास कचरा पड़ा है और बहुत बदबू आ रही है।',
        location: 'Main Bazaar near Banyan Tree, Kurnool',
        reportCount: 2,
        status: 'Submitted',
        daysAgo: 1,
    },
    {
        phone: '9550304050',
        language: 'en',
        transcript: 'Live electricity wires are sparking near the bus stand transformer.',
        location: 'RTC Bus Stand, Tirupati',
        reportCount: 5,
        status: 'In Progress',
        daysAgo: 2,
        note: 'DISCOM emergency lineman dispatched.',
    },
    {
        phone: '9703456789',
        language: 'hi',
        transcript: 'नाली का गंदा पानी सड़क पर बह रहा है, बच्चों को स्कूल जाने में दिक्कत है।',
        location: 'Gandhi Nagar Ward 4, Nizamabad',
        reportCount: 3,
        status: 'Under Review',
        daysAgo: 3,
        note: 'Sanitation inspector notified for de-silting.',
    },
    {
        phone: '9490123456',
        language: 'te',
        transcript: 'ప్రైమరీ హెల్త్ సెంటర్ లో డాక్టర్ మరియు మందులు అందుబాటులో లేవు.',
        location: 'Alipiri Road PHC, Tirupati',
        reportCount: 4,
        status: 'Submitted',
        daysAgo: 5,
    },
    {
        phone: '9988776655',
        language: 'en',
        transcript: 'Community center water tap was leaking heavily and wasting water.',
        location: 'Community Center, Mangalagiri 522503',
        reportCount: 1,
        status: 'Resolved',
        daysAgo: 6,
        note: 'Valve and tap washer replaced by panchayat plumber.',
    },
];
export function seedIfEmpty(db) {
    const countRow = db.prepare(`SELECT COUNT(*) as cnt FROM complaints`).get();
    if (countRow.cnt > 0)
        return;
    const insertComplaint = db.prepare(`
    INSERT INTO complaints (
      id, phone, language, transcript, location, category, confidence,
      severity, severity_reasons, report_count, department, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
    const insertHistory = db.prepare(`
    INSERT INTO status_history (complaint_id, status, note, at) VALUES (?, ?, ?, ?)
  `);
    const now = Date.now();
    withTransaction(db, () => {
        for (const item of SEED_ITEMS) {
            const id = nextComplaintId(db);
            const cls = classifyComplaint(item.transcript, item.language);
            const sev = computeSeverity(item.transcript, cls.category, item.reportCount);
            const dept = DEPARTMENT_BY_CATEGORY[cls.category];
            const createdAt = new Date(now - item.daysAgo * 86400_000).toISOString();
            const updatedAt = item.status === 'Submitted' ? createdAt : new Date(now - 3600_000).toISOString();
            insertComplaint.run(id, item.phone, item.language, item.transcript, item.location, cls.category, cls.confidence, sev.score, JSON.stringify(sev.reasons), item.reportCount, dept, item.status, createdAt, updatedAt);
            insertHistory.run(id, 'Submitted', `Complaint registered via PrajaVaani (${item.language})`, createdAt);
            if (item.status !== 'Submitted') {
                insertHistory.run(id, item.status, item.note || `Updated to ${item.status}`, updatedAt);
            }
        }
    });
}
