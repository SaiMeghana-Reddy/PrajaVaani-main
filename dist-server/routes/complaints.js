import { Router } from 'express';
import { nextComplaintId, toComplaintDTO, withTransaction, } from '../db.js';
import { classifyComplaint } from '../nlp/classifier.js';
import { findDuplicateComplaint } from '../nlp/dedupe.js';
import { CATEGORIES, DEPARTMENT_BY_CATEGORY } from '../nlp/lexicon.js';
import { parsePhoneNumber, parseSpokenId } from '../nlp/numbers.js';
import { computeSeverity } from '../nlp/severity.js';
const VALID_STATUSES = ['Submitted', 'Under Review', 'In Progress', 'Resolved'];
function sanitizeString(value, maxLen) {
    if (typeof value !== 'string')
        return '';
    return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}
export function createComplaintsRouter(db) {
    const router = Router();
    // POST /api/auth/login - Citizen login (name, phone, area, otp=123456)
    router.post('/auth/login', (req, res) => {
        const body = (req.body || {});
        const phone = sanitizeString(body.phone, 20).replace(/\D/g, '').slice(-10);
        const otp = sanitizeString(body.otp, 10).trim();
        const name = sanitizeString(body.name, 80);
        const area = sanitizeString(body.area, 120);
        const rawLang = sanitizeString(body.language, 10);
        const language = rawLang === 'te' || rawLang === 'hi' || rawLang === 'en' ? rawLang : 'te';
        if (phone.length !== 10) {
            res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
            return;
        }
        if (otp !== '123456') {
            res.status(401).json({ error: 'Invalid OTP. Use 123456 for demonstration.' });
            return;
        }
        const now = new Date().toISOString();
        db.prepare(`
      INSERT INTO users (phone, name, area, preferred_language, created_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(phone) DO UPDATE SET
        name = CASE WHEN excluded.name != '' THEN excluded.name ELSE users.name END,
        area = CASE WHEN excluded.area != '' THEN excluded.area ELSE users.area END,
        preferred_language = excluded.preferred_language
    `).run(phone, name, area, language, now);
        res.json({
            ok: true,
            user: { role: 'citizen', phone, name: name || 'Citizen', area, language },
        });
    });
    // POST /api/auth/officer - Officer / MP Console login (demo credentials)
    router.post('/auth/officer', (req, res) => {
        const body = (req.body || {});
        const email = sanitizeString(body.email, 100).toLowerCase();
        const password = sanitizeString(body.password, 100);
        const validEmails = new Set(['officer@ap.gov.in', 'mp@ap.gov.in']);
        if (!validEmails.has(email) || password !== 'password123') {
            res.status(401).json({
                error: 'Invalid officer credentials. Demo: officer@ap.gov.in / password123',
            });
            return;
        }
        res.json({
            ok: true,
            user: { role: 'officer', email, name: 'Municipal / MP Officer' },
        });
    });
    // POST /api/complaints - create complaint or merge with open duplicate
    router.post('/complaints', (req, res) => {
        const body = (req.body || {});
        const transcript = sanitizeString(body.transcript, 1500);
        if (!transcript) {
            res.status(400).json({ error: 'Complaint transcript is required.' });
            return;
        }
        const location = sanitizeString(body.location, 300) || 'Location not specified';
        const rawLang = sanitizeString(body.language, 10);
        const language = rawLang === 'te' || rawLang === 'hi' || rawLang === 'en' ? rawLang : 'en';
        const rawPhone = sanitizeString(body.phone, 20);
        const phone = rawPhone ? rawPhone.replace(/\D/g, '').slice(-10) : null;
        let citizenName = sanitizeString(body.citizenName, 80) || null;
        if (!citizenName && phone) {
            const userRow = db
                .prepare(`SELECT name FROM users WHERE phone = ?`)
                .get(phone);
            if (userRow?.name)
                citizenName = userRow.name;
        }
        const classification = classifyComplaint(transcript, language);
        const override = sanitizeString(body.categoryOverride, 30);
        const category = override && CATEGORIES.includes(override) ? override : classification.category;
        const department = DEPARTMENT_BY_CATEGORY[category];
        // Check open duplicates in same category
        const openRows = db
            .prepare(`SELECT id, category, transcript, location, status, report_count FROM complaints WHERE category = ? AND status != 'Resolved'`)
            .all(category);
        const duplicate = findDuplicateComplaint(transcript, location, category, openRows.map((r) => ({
            id: r.id,
            category: r.category,
            transcript: r.transcript,
            location: r.location,
            status: r.status,
            reportCount: r.report_count,
        })));
        const now = new Date().toISOString();
        if (duplicate) {
            const updated = withTransaction(db, () => {
                const existing = db
                    .prepare(`SELECT * FROM complaints WHERE id = ?`)
                    .get(duplicate.id);
                const nextCount = (existing.report_count || 1) + 1;
                const sev = computeSeverity(existing.transcript, existing.category, nextCount);
                db.prepare(`
          UPDATE complaints
          SET report_count = ?, severity = ?, severity_reasons = ?, updated_at = ?
          WHERE id = ?
        `).run(nextCount, sev.score, JSON.stringify(sev.reasons), now, duplicate.id);
                db.prepare(`
          INSERT INTO status_history (complaint_id, status, note, at)
          VALUES (?, ?, ?, ?)
        `).run(duplicate.id, existing.status, `Another citizen reported the same issue (total reports: ${nextCount}).`, now);
                const refreshed = db
                    .prepare(`SELECT * FROM complaints WHERE id = ?`)
                    .get(duplicate.id);
                return toComplaintDTO(refreshed);
            });
            res.status(200).json({
                id: updated.id,
                category: updated.category,
                department: updated.department,
                duplicateOf: updated.id,
                reportCount: updated.reportCount,
                severity: updated.severity,
                severityReasons: updated.severityReasons,
                status: updated.status,
                complaint: updated,
            });
            return;
        }
        // Create new complaint
        const created = withTransaction(db, () => {
            if (phone) {
                db.prepare(`
          INSERT INTO users (phone, name, preferred_language, created_at)
          VALUES (?, '', ?, ?)
          ON CONFLICT(phone) DO UPDATE SET preferred_language = excluded.preferred_language
        `).run(phone, language, now);
            }
            const id = nextComplaintId(db);
            const sev = computeSeverity(transcript, category, 1);
            db.prepare(`
        INSERT INTO complaints (
          id, phone, citizen_name, language, transcript, location, category, confidence,
          severity, severity_reasons, report_count, department, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'Submitted', ?, ?)
      `).run(id, phone, citizenName, language, transcript, location, category, classification.confidence, sev.score, JSON.stringify(sev.reasons), department, now, now);
            db.prepare(`
        INSERT INTO status_history (complaint_id, status, note, at)
        VALUES (?, 'Submitted', ?, ?)
      `).run(id, `Registered via PrajaVaani (${language}) · Routed to ${department} (simulated)`, now);
            const row = db.prepare(`SELECT * FROM complaints WHERE id = ?`).get(id);
            return toComplaintDTO(row);
        });
        res.status(201).json({
            id: created.id,
            category: created.category,
            department: created.department,
            reportCount: created.reportCount,
            severity: created.severity,
            severityReasons: created.severityReasons,
            status: created.status,
            complaint: created,
        });
    });
    // GET /api/complaints?phone=&status=
    router.get('/complaints', (req, res) => {
        const phoneQuery = sanitizeString(req.query.phone, 20).replace(/\D/g, '');
        const statusQuery = sanitizeString(req.query.status, 30);
        const conditions = [];
        const params = [];
        if (phoneQuery) {
            conditions.push(`phone LIKE ?`);
            params.push(`%${phoneQuery.slice(-10)}%`);
        }
        if (statusQuery && VALID_STATUSES.includes(statusQuery)) {
            conditions.push(`status = ?`);
            params.push(statusQuery);
        }
        const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const sql = `SELECT * FROM complaints ${where} ORDER BY severity DESC, report_count DESC, created_at DESC LIMIT 200`;
        const rows = db.prepare(sql).all(...params);
        res.json({
            complaints: rows.map(toComplaintDTO),
        });
    });
    // GET /api/complaints/:id
    router.get('/complaints/:id', (req, res) => {
        const rawId = sanitizeString(req.params.id, 40);
        const parsedId = parseSpokenId(rawId) || rawId.toUpperCase();
        const row = db
            .prepare(`SELECT * FROM complaints WHERE UPPER(id) = UPPER(?)`)
            .get(parsedId);
        if (!row) {
            res.status(404).json({ error: `Complaint ${parsedId} not found.` });
            return;
        }
        const historyRows = db
            .prepare(`SELECT id, complaint_id, status, note, at FROM status_history WHERE complaint_id = ? ORDER BY id ASC`)
            .all(row.id);
        const history = historyRows.map((h) => ({
            id: h.id,
            complaintId: h.complaint_id,
            status: h.status,
            note: h.note,
            at: h.at,
        }));
        res.json({
            complaint: toComplaintDTO(row),
            history,
        });
    });
    // GET /api/status/:idOrPhone (convenience lookup by spoken ID or phone)
    router.get('/status/:idOrPhone', (req, res) => {
        const raw = sanitizeString(req.params.idOrPhone, 80);
        const parsedId = parseSpokenId(raw);
        const phone = parsePhoneNumber(raw);
        if (parsedId) {
            const row = db
                .prepare(`SELECT * FROM complaints WHERE UPPER(id) = UPPER(?)`)
                .get(parsedId);
            if (row) {
                const historyRows = db
                    .prepare(`SELECT id, complaint_id, status, note, at FROM status_history WHERE complaint_id = ? ORDER BY id ASC`)
                    .all(row.id);
                res.json({
                    mode: 'id',
                    complaint: toComplaintDTO(row),
                    history: historyRows.map((h) => ({
                        id: h.id,
                        complaintId: h.complaint_id,
                        status: h.status,
                        note: h.note,
                        at: h.at,
                    })),
                });
                return;
            }
        }
        if (phone) {
            const rows = db
                .prepare(`SELECT * FROM complaints WHERE phone = ? ORDER BY created_at DESC LIMIT 10`)
                .all(phone);
            if (rows.length > 0) {
                const latest = toComplaintDTO(rows[0]);
                const historyRows = db
                    .prepare(`SELECT id, complaint_id, status, note, at FROM status_history WHERE complaint_id = ? ORDER BY id ASC`)
                    .all(latest.id);
                res.json({
                    mode: 'phone',
                    complaint: latest,
                    complaints: rows.map(toComplaintDTO),
                    history: historyRows.map((h) => ({
                        id: h.id,
                        complaintId: h.complaint_id,
                        status: h.status,
                        note: h.note,
                        at: h.at,
                    })),
                });
                return;
            }
        }
        res.status(404).json({ error: 'No matching complaint found for that ID or phone number.', parsedId });
    });
    // PATCH /api/complaints/:id/status
    router.patch('/complaints/:id/status', (req, res) => {
        const id = sanitizeString(req.params.id, 40).toUpperCase();
        const body = (req.body || {});
        const status = sanitizeString(body.status, 30);
        const note = sanitizeString(body.note, 300);
        if (!VALID_STATUSES.includes(status)) {
            res.status(400).json({ error: `Status must be one of: ${VALID_STATUSES.join(', ')}` });
            return;
        }
        const existing = db
            .prepare(`SELECT * FROM complaints WHERE UPPER(id) = UPPER(?)`)
            .get(id);
        if (!existing) {
            res.status(404).json({ error: `Complaint ${id} not found.` });
            return;
        }
        const now = new Date().toISOString();
        const updated = withTransaction(db, () => {
            db.prepare(`UPDATE complaints SET status = ?, updated_at = ? WHERE id = ?`).run(status, now, existing.id);
            db.prepare(`
        INSERT INTO status_history (complaint_id, status, note, at)
        VALUES (?, ?, ?, ?)
      `).run(existing.id, status, note || `Status updated to ${status}`, now);
            const refreshed = db
                .prepare(`SELECT * FROM complaints WHERE id = ?`)
                .get(existing.id);
            const historyRows = db
                .prepare(`SELECT id, complaint_id, status, note, at FROM status_history WHERE complaint_id = ? ORDER BY id ASC`)
                .all(existing.id);
            return {
                complaint: toComplaintDTO(refreshed),
                history: historyRows.map((h) => ({
                    id: h.id,
                    complaintId: h.complaint_id,
                    status: h.status,
                    note: h.note,
                    at: h.at,
                })),
            };
        });
        res.json(updated);
    });
    // POST /api/duplicates
    router.post('/duplicates', (req, res) => {
        const body = (req.body || {});
        const transcript = sanitizeString(body.transcript, 1500);
        const location = sanitizeString(body.location, 300);
        const category = sanitizeString(body.category, 40) || classifyComplaint(transcript).category;
        if (!transcript) {
            res.status(400).json({ error: 'Field "transcript" is required.' });
            return;
        }
        const openRows = db
            .prepare(`SELECT id, category, transcript, location, status, report_count FROM complaints WHERE category = ? AND status != 'Resolved'`)
            .all(category);
        const match = findDuplicateComplaint(transcript, location, category, openRows.map((r) => ({
            id: r.id,
            category: r.category,
            transcript: r.transcript,
            location: r.location,
            status: r.status,
            reportCount: r.report_count,
        })));
        res.json(match ? { match } : {});
    });
    return router;
}
