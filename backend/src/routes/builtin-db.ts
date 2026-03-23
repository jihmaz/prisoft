import { Router, Response, Request } from 'express';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { HttpsProxyAgent } from 'https-proxy-agent';
import fetch from 'node-fetch';
import { requireAuth, AuthRequest } from '../middleware/auth';
import mainDb from '../db/database';

const router = Router();
router.use(requireAuth as any);

// ─── Middleware to verify dsId ownership ──────────────────────
router.param('dsId', (req: AuthRequest, res: Response, next, dsId) => {
    const checkDs = mainDb.prepare(`SELECT * FROM datasources WHERE id = ? AND user_id = ?`);
    const ds = checkDs.get(dsId, req.userId);
    if (!ds) {
        res.status(403).json({ error: 'Access denied: Data source not found or unauthorized' });
        return;
    }
    next();
});

// ─── Per-datasource SQLite files in data/userdbs/ ────────────
const USER_DB_DIR = path.resolve(__dirname, '../../data/userdbs');
if (!fs.existsSync(USER_DB_DIR)) fs.mkdirSync(USER_DB_DIR, { recursive: true });

function getUserDb(dsId: string): Database.Database {
    const dbPath = path.join(USER_DB_DIR, `${dsId}.db`);
    const db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    return db;
}

// ──────────────────────────────────────────────────────────────
// SQL INTERCEPTOR — auto-inject created_at / updated_at
// ──────────────────────────────────────────────────────────────

/**
 * After CREATE TABLE: add timestamp columns + UPDATE trigger.
 * Returns extra SQL to execute after the CREATE TABLE statement.
 */
function afterCreateTable(sql: string, db: Database.Database): void {
    // Extract table name from: CREATE TABLE [IF NOT EXISTS] "name" (...)
    const match = sql.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`]?(\w+)["`]?/i);
    if (!match) return;
    const tableName = match[1];

    // Check if already has created_at
    try {
        const cols = db.prepare(`PRAGMA table_info("${tableName}")`).all() as any[];
        const hasCreated = cols.some(c => c.name === 'created_at');
        const hasUpdated = cols.some(c => c.name === 'updated_at');

        if (!hasCreated) {
            db.exec(`ALTER TABLE "${tableName}" ADD COLUMN created_at TEXT DEFAULT (datetime('now','localtime'))`);
        }
        if (!hasUpdated) {
            db.exec(`ALTER TABLE "${tableName}" ADD COLUMN updated_at TEXT DEFAULT (datetime('now','localtime'))`);
        }

        // Create UPDATE trigger (drop existing first to avoid conflicts)
        db.exec(`DROP TRIGGER IF EXISTS trg_${tableName}_updated_at`);
        db.exec(`
            CREATE TRIGGER trg_${tableName}_updated_at
            AFTER UPDATE ON "${tableName}"
            FOR EACH ROW
            BEGIN
                UPDATE "${tableName}" SET updated_at = datetime('now','localtime') WHERE rowid = NEW.rowid;
            END
        `);
    } catch {
        // Non-fatal — table might not exist yet or column add failed
    }
}

/**
 * Intercept UPDATE statements and inject updated_at if the column is not already set.
 * e.g., UPDATE "foo" SET "name" = 'x' WHERE ...
 *    → UPDATE "foo" SET "name" = 'x', updated_at = datetime('now','localtime') WHERE ...
 */
function injectUpdatedAt(sql: string): string {
    const trimmed = sql.trim();
    if (!trimmed.toLowerCase().startsWith('update')) return sql;
    // Don't double-inject
    if (trimmed.toLowerCase().includes('updated_at')) return sql;

    // Inject updated_at = datetime(...) before the WHERE clause
    return trimmed.replace(
        /(\bSET\b\s+.+?)(\bWHERE\b)/i,
        `$1, updated_at = datetime('now','localtime') $2`
    );
}

/**
 * Intercept INSERT statements and inject created_at, updated_at if not present.
 * Validates basic INSERT INTO "table" (col1) VALUES (val1) syntax.
 */
function injectInsertTimestamps(sql: string): string {
    const trimmed = sql.trim();
    if (!trimmed.toLowerCase().startsWith('insert ')) return sql;

    // If they already provide them, skip
    const lower = trimmed.toLowerCase();
    if (lower.includes('created_at') || lower.includes('updated_at')) return sql;

    // Match INSERT INTO table (col1, col2) VALUES (v1, v2)
    // We want to inject into the columns list and the values list
    const match = trimmed.match(/^(INSERT\s+INTO\s+["`]?\w+["`]?\s*\()(.+?)(\)\s*VALUES\s*\()(.+?)(\)\s*)$/i);
    if (!match) return sql; // If it doesn't match this exact pattern, leave it alone (e.g. INSERT INTO SELECT)

    return `${match[1]}${match[2]}, created_at, updated_at${match[3]}${match[4]}, datetime('now','localtime'), datetime('now','localtime')${match[5]}`;
}

/**
 * Execute a single SQL statement with auto-timestamp logic.
 */
function execSqlWithTimestamps(db: Database.Database, sql: string): { isSelect: boolean; rows?: any[]; info?: Database.RunResult } {
    const lower = sql.trim().toLowerCase();
    const isSelect = lower.startsWith('select') || lower.startsWith('pragma');

    // Handle CREATE TABLE: run it, then add timestamp columns and trigger
    if (lower.startsWith('create table')) {
        const stmt = db.prepare(sql);
        const info = stmt.run();
        afterCreateTable(sql, db);
        return { isSelect: false, info };
    }

    // Handle UPDATE: inject updated_at
    if (lower.startsWith('update')) {
        const modifiedSql = injectUpdatedAt(sql);
        const stmt = db.prepare(modifiedSql);
        const info = stmt.run();
        return { isSelect: false, info };
    }

    // Handle INSERT: inject created_at and updated_at
    if (lower.startsWith('insert')) {
        const modifiedSql = injectInsertTimestamps(sql);
        const stmt = db.prepare(modifiedSql);
        const info = stmt.run();
        return { isSelect: false, info };
    }

    if (isSelect) {
        const rows = db.prepare(sql).all();
        return { isSelect: true, rows };
    }

    const info = db.prepare(sql).run();
    return { isSelect: false, info };
}

// ─── GET /api/builtin/:id/tables  — list all user tables ─────
router.get('/:id/tables', (req: Request, res: Response) => {
    try {
        const db = getUserDb(req.params.id);
        const tables = db.prepare(`
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name NOT LIKE 'sqlite_%'
            ORDER BY name
        `).all() as { name: string }[];

        const result = tables.map(t => {
            const cols = db.prepare(`PRAGMA table_info("${t.name}")`).all() as any[];
            const count = (db.prepare(`SELECT COUNT(*) as c FROM "${t.name}"`).get() as any).c;
            return {
                name: t.name,
                columns: cols.map(c => ({ name: c.name, type: c.type, pk: c.pk === 1, notNull: c.notnull === 1 })),
                rows: count,
            };
        });
        db.close();
        res.json({ tables: result });
    } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ' });
    }
});

// ─── POST /api/builtin/:id/query  — run any SQL ──────────────
router.post('/:id/query', (req: Request, res: Response) => {
    const { sql } = req.body;
    if (!sql) { res.status(400).json({ error: 'SQL مطلوب' }); return; }

    try {
        const db = getUserDb(req.params.id);
        const result = execSqlWithTimestamps(db, sql);
        db.close();

        if (result.isSelect) {
            res.json({ rows: result.rows, rowCount: result.rows!.length });
        } else {
            res.json({ rowsAffected: result.info!.changes, lastInsertRowid: result.info!.lastInsertRowid });
        }
    } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'خطأ في SQL' });
    }
});

// ─── POST /api/builtin/:id/tables  — create a new table ──────
router.post('/:id/tables', (req: Request, res: Response) => {
    const { name, columns } = req.body as {
        name: string;
        columns: { name: string; type: string; pk?: boolean; notNull?: boolean }[];
    };
    if (!name || !columns?.length) { res.status(400).json({ error: 'الاسم والأعمدة مطلوبة' }); return; }

    try {
        const db = getUserDb(req.params.id);
        const colDefs = columns.map(c => {
            let def = `"${c.name}" ${c.type || 'TEXT'}`;
            if (c.pk) def += ' PRIMARY KEY AUTOINCREMENT';
            if (c.notNull && !c.pk) def += ' NOT NULL';
            return def;
        }).join(', ');
        const createSql = `CREATE TABLE IF NOT EXISTS "${name}" (${colDefs})`;
        db.exec(createSql);
        afterCreateTable(createSql, db);
        db.close();
        res.json({ success: true, table: name });
    } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'خطأ في إنشاء الجدول' });
    }
});

// ─── DELETE /api/builtin/:id/tables/:table  — drop a table ───
router.delete('/:id/tables/:table', (req: Request, res: Response) => {
    try {
        const db = getUserDb(req.params.id);
        db.exec(`DROP TRIGGER IF EXISTS trg_${req.params.table}_updated_at`);
        db.exec(`DROP TABLE IF EXISTS "${req.params.table}"`);
        db.close();
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'خطأ' });
    }
});

// ─── POST /api/builtin/:id/test  — always succeeds ───────────
router.post('/:id/test', (req: Request, res: Response) => {
    try {
        const db = getUserDb(req.params.id);
        const version = (db.prepare('SELECT sqlite_version() as v').get() as any).v;
        db.close();
        res.json({ success: true, version: `SQLite ${version} (مدمج)` });
    } catch (err) {
        res.status(500).json({ success: false, error: err instanceof Error ? err.message : 'خطأ' });
    }
});

// ─── POST /api/builtin/:id/ai-command  — natural language → SQL → execute ──
router.post('/:id/ai-command', async (req: Request, res: Response) => {
    const { command } = req.body;
    if (!command) { res.status(400).json({ error: 'الأمر مطلوب' }); return; }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    try {
        const db = getUserDb(req.params.id);

        // Build current schema for context
        const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`).all() as { name: string }[];
        const schemaContext = tables.map(t => {
            const cols = db.prepare(`PRAGMA table_info("${t.name}")`).all() as any[];
            return `جدول "${t.name}": ${cols.map(c => `${c.name} ${c.type}${c.pk ? ' PRIMARY KEY' : ''}${c.notnull ? ' NOT NULL' : ''}`).join(', ')}`;
        }).join('\n');

        db.close();

        if (!apiKey) {
            res.json({ success: false, error: 'GEMINI_API_KEY غير مُعيَّن. يرجى إضافته في ملف .env', hint: true });
            return;
        }

        const systemPrompt = `أنت مساعد ذكي لبناء قواعد بيانات SQLite. مهمتك: تحويل أوامر المستخدم بالعربية أو الإنجليزية إلى SQL statements صالحة لـ SQLite.

قواعد حرجة لإنشاء الجداول:
1. أعد JSON فقط بهذا الشكل: {"statements": ["SQL1", "SQL2", ...], "summary": "وصف مختصر بالعربية لما تم"}
2. استخدم SQLite syntax بدقة: PRIMARY KEY AUTOINCREMENT يجب أن يكون على عمود من نوع INTEGER حصراً.
3. أنواع الحقول المدعومة وعليك استخدامها بدقة:
   - للنصوص العادية والأسماء والبريد: TEXT
   - للأرقام الصحيحة والروابط والأموال (بدون كسور): INTEGER
   - للأرقام العشرية (أسعار، نسب): REAL
   - للتواريخ والوقت: TEXT (بصيغة ISO8601 مثل 'YYYY-MM-DD')
   - للقيم المنطقية (Boolean): INTEGER (0 أو 1)
   - للبيانات الثنائية أو الملفات: BLOB
4. لا تستخدم أنواع غير المذكورة أعلاه (لا تستخدم DATE أو DATETIME أو BOOLEAN أو VARCHAR، استخدم TEXT و INTEGER بدلاً منها).
5. إذا طُلب إضافة عمود لجدول موجود: ALTER TABLE "name" ADD COLUMN col_name TYPE
6. إذا طُلب بيانات تجريبية: INSERT INTO ... VALUES (...)  — أضف بيانات واقعية بالعربية
7. لا تمسح جداول موجودة إلا إذا طُلب صراحة
8. استخدم IF NOT EXISTS دائماً في CREATE TABLE
9. لا تضيف created_at أو updated_at يدوياً — يتم ذلك تلقائياً بواسطة النظام
10. لا تضيف AUTOINCREMENT على أعمدة غير pk

هيكل قاعدة البيانات الحالي:
${schemaContext || 'لا توجد جداول بعد'}`;

        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

        const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.https_proxy || process.env.http_proxy;
        const agent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\nأمر المستخدم: ${command}` }] }],
                generationConfig: { temperature: 0.1, maxOutputTokens: 2048, responseMimeType: 'application/json' },
            }),
            agent
        } as any);

        if (!response.ok) {
            let errorDetails = '';
            try {
                const errText = await response.text();
                errorDetails = ` (${response.status}: ${errText})`;
            } catch (e) { }
            console.error('Gemini API Error:', errorDetails);
            res.status(502).json({ error: `فشل الاتصال بـ Gemini${errorDetails}` });
            return;
        }

        const geminiData = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        let parsed: { statements: string[]; summary: string };

        try {
            const clean = rawText.replace(/```json\n?/gi, '').replace(/```\n?/g, '').trim();
            parsed = JSON.parse(clean);
        } catch {
            res.status(422).json({ error: 'تعذّر تحليل رد الذكاء الاصطناعي', raw: rawText });
            return;
        }

        // Execute all statements with auto-timestamp interception
        const db2 = getUserDb(req.params.id);
        const results: { sql: string; ok: boolean; error?: string; rowsAffected?: number }[] = [];

        for (const sql of (parsed.statements || [])) {
            try {
                const r = execSqlWithTimestamps(db2, sql);
                results.push({ sql, ok: true, rowsAffected: r.isSelect ? r.rows!.length : r.info!.changes });
            } catch (e) {
                results.push({ sql, ok: false, error: e instanceof Error ? e.message : 'خطأ' });
            }
        }

        // Return updated tables list
        const updatedTables = db2.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`).all() as { name: string }[];
        const tablesInfo = updatedTables.map(t => {
            const cols = db2.prepare(`PRAGMA table_info("${t.name}")`).all() as any[];
            const count = (db2.prepare(`SELECT COUNT(*) as c FROM "${t.name}"`).get() as any).c;
            return { name: t.name, columns: cols.map(c => ({ name: c.name, type: c.type, pk: c.pk === 1, notNull: c.notnull === 1 })), rows: count };
        });
        db2.close();

        res.json({ success: true, summary: parsed.summary, results, tables: tablesInfo });
    } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ' });
    }
});

// ─── POST /api/builtin/:id/generate-sql  — natural language → SQL query only ──
router.post('/:id/generate-sql', async (req: Request, res: Response) => {
    const { prompt } = req.body;
    if (!prompt) { res.status(400).json({ error: 'الوصف مطلوب' }); return; }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    if (!apiKey) {
        res.status(400).json({ error: 'GEMINI_API_KEY غير مُعيَّن' });
        return;
    }

    try {
        const db = getUserDb(req.params.id);
        const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`).all() as { name: string }[];
        const schemaContext = tables.map(t => {
            const cols = db.prepare(`PRAGMA table_info("${t.name}")`).all() as any[];
            return `Table "${t.name}": ${cols.map(c => `${c.name} ${c.type}`).join(', ')}`;
        }).join('\n');
        db.close();

        const systemPrompt = `You are an expert SQLite developer. Generate a single, highly optimized SQL query based on the user's prompt and the current database schema.
Rules:
1. ONLY output raw SQL. NO markdown formatting, NO backticks, NO explanations.
2. The user's prompt might be in Arabic or English.
3. Use only standard SQLite syntax.
4. Ensure the query works perfectly with the provided schema.

Current Schema:
${schemaContext || 'No tables exist yet'}`;

        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

        const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.https_proxy || process.env.http_proxy;
        const agent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\nUser Request: ${prompt}` }] }],
                generationConfig: { temperature: 0.1, maxOutputTokens: 1024 },
            }),
            agent
        } as any);

        if (!response.ok) {
            let errorDetails = '';
            try {
                const errText = await response.text();
                errorDetails = ` (${response.status}: ${errText})`;
            } catch (e) { }
            console.error('Gemini API Error (generate-sql):', errorDetails);
            res.status(502).json({ error: `فشل الاتصال بـ Gemini${errorDetails}` });
            return;
        }

        const geminiData = await response.json() as any;
        const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';

        // Clean up markdown block if the model ignores the instruction
        let sql = rawText.trim();
        if (sql.startsWith('\`\`\`sql')) sql = sql.substring(sql.indexOf('\n') + 1);
        if (sql.startsWith('\`\`\`')) sql = sql.substring(sql.indexOf('\n') + 1);
        if (sql.endsWith('\`\`\`')) sql = sql.substring(0, sql.lastIndexOf('\`\`\`'));

        res.json({ sql: sql.trim() });
    } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ در استعلام AI' });
    }
});


// ──────────────────────────────────────────────────────────────
// COLUMN METADATA — display types, labels — stored in _prisoft_columns_meta
// ──────────────────────────────────────────────────────────────

function ensureColumnsMeta(db: Database.Database): void {
    db.exec(`
        CREATE TABLE IF NOT EXISTS _prisoft_columns_meta (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            table_name TEXT NOT NULL,
            column_name TEXT NOT NULL,
            display_type TEXT NOT NULL DEFAULT 'text',
            UNIQUE(table_name, column_name)
        )
    `);
}

// GET /api/builtin/:id/columns-meta?table=xxx
router.get('/:id/columns-meta', (req: Request, res: Response) => {
    const tableName = req.query.table as string;
    try {
        const db = getUserDb(req.params.id);
        ensureColumnsMeta(db);
        const where = tableName ? `WHERE table_name = ?` : '';
        const rows = tableName
            ? db.prepare(`SELECT * FROM _prisoft_columns_meta ${where}`).all(tableName)
            : db.prepare(`SELECT * FROM _prisoft_columns_meta`).all();
        db.close();
        res.json({ meta: rows });
    } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ' });
    }
});

// PUT /api/builtin/:id/columns-meta — upsert display type for a column
router.put('/:id/columns-meta', (req: Request, res: Response) => {
    const { table_name, column_name, display_type } = req.body;
    if (!table_name || !column_name || !display_type) {
        res.status(400).json({ error: 'table_name, column_name, display_type مطلوبة' }); return;
    }
    try {
        const db = getUserDb(req.params.id);
        ensureColumnsMeta(db);
        db.prepare(`
            INSERT INTO _prisoft_columns_meta (table_name, column_name, display_type)
            VALUES (?, ?, ?)
            ON CONFLICT(table_name, column_name) DO UPDATE SET display_type = excluded.display_type
        `).run(table_name, column_name, display_type);
        db.close();
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'خطأ' });
    }
});

// PATCH /api/builtin/:id/rename-column — rename a column (full table rebuild for SQLite)
router.patch('/:id/rename-column', (req: Request, res: Response) => {
    const { table_name, old_name, new_name } = req.body;
    if (!table_name || !old_name || !new_name) {
        res.status(400).json({ error: 'table_name, old_name, new_name مطلوبة' }); return;
    }
    try {
        const db = getUserDb(req.params.id);
        // SQLite 3.26+ supports RENAME COLUMN
        db.exec(`ALTER TABLE "${table_name}" RENAME COLUMN "${old_name}" TO "${new_name}"`);
        // Also update metadata
        ensureColumnsMeta(db);
        db.prepare(`UPDATE _prisoft_columns_meta SET column_name = ? WHERE table_name = ? AND column_name = ?`)
            .run(new_name, table_name, old_name);
        db.close();
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'خطأ في إعادة التسمية' });
    }
});

// ──────────────────────────────────────────────────────────────
// RELATIONS — metadata stored in _prisoft_relations table
// ──────────────────────────────────────────────────────────────

function ensureRelationsTable(db: Database.Database): void {
    db.exec(`
        CREATE TABLE IF NOT EXISTS _prisoft_relations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            from_table TEXT NOT NULL,
            from_column TEXT NOT NULL,
            to_table TEXT NOT NULL,
            to_column TEXT NOT NULL,
            relation_type TEXT NOT NULL, -- one_to_one | one_to_many | many_to_many
            junction_table TEXT,
            created_at TEXT DEFAULT (datetime('now','localtime'))
        )
    `);
}

// GET /api/builtin/:id/relations
router.get('/:id/relations', (req: Request, res: Response) => {
    try {
        const db = getUserDb(req.params.id);
        ensureRelationsTable(db);
        const relations = db.prepare(`SELECT * FROM _prisoft_relations ORDER BY id`).all();
        db.close();
        res.json({ relations });
    } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ' });
    }
});

// POST /api/builtin/:id/relations — create a relation
router.post('/:id/relations', (req: Request, res: Response) => {
    const { from_table, from_column, to_table, to_column, relation_type } = req.body as {
        from_table: string; from_column: string;
        to_table: string; to_column: string;
        relation_type: 'one_to_one' | 'one_to_many' | 'many_to_many';
    };

    if (!from_table || !to_table || !relation_type) {
        res.status(400).json({ error: 'الحقول المطلوبة: from_table, to_table, relation_type' });
        return;
    }

    try {
        const db = getUserDb(req.params.id);
        ensureRelationsTable(db);

        let junction_table: string | null = null;

        if (relation_type === 'many_to_many') {
            // Create junction table
            junction_table = `${from_table}_${to_table}`;
            const fkFrom = from_column || `${from_table}_id`;
            const fkTo = to_column || `${to_table}_id`;
            db.exec(`
                CREATE TABLE IF NOT EXISTS "${junction_table}" (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    "${fkFrom}" INTEGER NOT NULL REFERENCES "${from_table}"(id),
                    "${fkTo}" INTEGER NOT NULL REFERENCES "${to_table}"(id),
                    created_at TEXT DEFAULT (datetime('now','localtime'))
                )
            `);

            db.prepare(`
                INSERT INTO _prisoft_relations (from_table, from_column, to_table, to_column, relation_type, junction_table)
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(from_table, fkFrom, to_table, fkTo, relation_type, junction_table);

        } else {
            // one_to_one or one_to_many: add FK column to "from_table"
            const fkCol = from_column || `${to_table}_id`;

            // Check if column already exists
            const cols = db.prepare(`PRAGMA table_info("${from_table}")`).all() as any[];
            const colExists = cols.some((c: any) => c.name === fkCol);

            if (!colExists) {
                let alterSql = `ALTER TABLE "${from_table}" ADD COLUMN "${fkCol}" INTEGER REFERENCES "${to_table}"(id)`;
                db.exec(alterSql);

                // For one_to_one add unique index
                if (relation_type === 'one_to_one') {
                    db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS uq_${from_table}_${fkCol} ON "${from_table}"("${fkCol}")`);
                }
            }

            db.prepare(`
                INSERT INTO _prisoft_relations (from_table, from_column, to_table, to_column, relation_type)
                VALUES (?, ?, ?, ?, ?)
            `).run(from_table, fkCol, to_table, to_column || 'id', relation_type);
        }

        // Return updated relations
        const relations = db.prepare(`SELECT * FROM _prisoft_relations ORDER BY id`).all();
        db.close();
        res.json({ success: true, relations, junction_table });
    } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'خطأ في إنشاء العلاقة' });
    }
});

// DELETE /api/builtin/:id/relations/:relId — remove a relation record (metadata only)
router.delete('/:id/relations/:relId', (req: Request, res: Response) => {
    try {
        const db = getUserDb(req.params.id);
        ensureRelationsTable(db);
        db.prepare(`DELETE FROM _prisoft_relations WHERE id = ?`).run(req.params.relId);
        db.close();
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'خطأ' });
    }
});

export { router as builtinDbRoutes };
