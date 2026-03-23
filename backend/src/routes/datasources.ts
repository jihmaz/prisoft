import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth, AuthRequest } from '../middleware/auth';
import db from '../db/database';
import { Pool } from 'pg';
import mysql from 'mysql2/promise';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const router = Router();
router.use(requireAuth as any);

// ─── In-memory connection pools (for live query execution) ──
const pgPools = new Map<string, Pool>();
const mysqlPools = new Map<string, mysql.Pool>();

// ─── Per-datasource SQLite files in data/userdbs/ ────────────
const USER_DB_DIR = path.resolve(__dirname, '../../data/userdbs');
if (!fs.existsSync(USER_DB_DIR)) fs.mkdirSync(USER_DB_DIR, { recursive: true });

// ─── Prepared statements ────────────────────────────────────
const listAll = db.prepare(`SELECT * FROM datasources WHERE user_id = ? ORDER BY created_at DESC`);
const getOne = db.prepare(`SELECT * FROM datasources WHERE id = ? AND user_id = ?`);
const insert = db.prepare(`INSERT INTO datasources (id, project_id, user_id, name, type, config, status) VALUES (?, ?, ?, ?, ?, ?, ?)`);
const updateStatus = db.prepare(`UPDATE datasources SET status = ? WHERE id = ? AND user_id = ?`);
const remove = db.prepare(`DELETE FROM datasources WHERE id = ? AND user_id = ?`);

// ─── GET /api/datasources ───────────────────────────────────
router.get('/', (req: AuthRequest, res: Response) => {
    const rows = listAll.all(req.userId) as any[];
    res.json(rows.map(r => ({
        id: r.id, name: r.name, type: r.type, status: r.status,
        projectId: r.project_id, createdAt: r.created_at,
    })));
});

// ─── POST /api/datasources ──────────────────────────────────
router.post('/', (req: AuthRequest, res: Response) => {
    const { name, host, port, database: dbName, username, password, projectId, type } = req.body;

    if (!name) { res.status(400).json({ error: 'الاسم مطلوب' }); return; }

    const id = uuidv4();

    if (type === 'builtin') {
        // Embedded SQLite — no credentials needed
        insert.run(id, projectId || null, req.userId, name, 'builtin', '{}', 'connected');
        res.status(201).json({ id, name, type: 'builtin', status: 'connected' });
        return;
    }

    // PostgreSQL
    if (type === 'postgresql') {
        if (!host || !dbName) {
            res.status(400).json({ error: 'يرجى تعبئة المضيف واسم قاعدة البيانات' });
            return;
        }
        const config = JSON.stringify({ host, port: port || 5432, database: dbName, user: username || 'postgres', password: password || '' });
        insert.run(id, projectId || null, req.userId, name, 'postgresql', config, 'pending');
        res.status(201).json({ id, name, type: 'postgresql', status: 'pending' });
        return;
    }

    // MySQL
    if (type === 'mysql') {
        if (!host || !dbName) {
            res.status(400).json({ error: 'يرجى تعبئة المضيف واسم قاعدة البيانات' });
            return;
        }
        const config = JSON.stringify({ host, port: port || 3306, database: dbName, user: username || 'root', password: password || '' });
        insert.run(id, projectId || null, req.userId, name, 'mysql', config, 'pending');
        res.status(201).json({ id, name, type: 'mysql', status: 'pending' });
        return;
    }

    res.status(400).json({ error: 'نوع قاعدة البيانات غير مدعوم' });
});


// ─── POST /api/datasources/:id/test ─────────────────────────
router.post('/:id/test', async (req: AuthRequest, res: Response) => {
    const row = getOne.get(req.params.id, req.userId) as any;
    if (!row) { res.status(404).json({ error: 'مصدر البيانات غير موجود' }); return; }

    const config = JSON.parse(row.config || '{}');

    try {
        // Built-in SQLite
        if (row.type === 'builtin') {
            res.json({ success: true, version: 'SQLite (مدمج)' });
            return;
        }

        // PostgreSQL
        if (row.type === 'postgresql') {
            if (pgPools.has(row.id)) {
                await pgPools.get(row.id)!.end();
                pgPools.delete(row.id);
            }

            const pool = new Pool({
                host: config.host,
                port: config.port,
                database: config.database,
                user: config.user,
                password: config.password,
                max: 3,
                connectionTimeoutMillis: 5000,
            });

            const result = await pool.query('SELECT version()');
            pgPools.set(row.id, pool);
            updateStatus.run('connected', row.id, req.userId);
            res.json({ success: true, version: result.rows[0].version });
            return;
        }

        // MySQL
        if (row.type === 'mysql') {
            if (mysqlPools.has(row.id)) {
                await mysqlPools.get(row.id)!.end();
                mysqlPools.delete(row.id);
            }

            const pool = mysql.createPool({
                host: config.host,
                port: config.port,
                database: config.database,
                user: config.user,
                password: config.password,
                connectionLimit: 3,
                connectTimeout: 5000,
            });

            const [result] = await pool.query('SELECT VERSION() as version');
            mysqlPools.set(row.id, pool);
            updateStatus.run('connected', row.id, req.userId);
            res.json({ success: true, version: (result as any)[0].version });
            return;
        }

        res.status(400).json({ success: false, error: 'نوع قاعدة البيانات غير مدعوم' });
    } catch (err) {
        updateStatus.run('error', row.id, req.userId);
        res.json({ success: false, error: err instanceof Error ? err.message : 'فشل الاتصال' });
    }
});

// ─── GET /api/datasources/:id/schema ────────────────────────
router.get('/:id/schema', async (req: AuthRequest, res: Response) => {
    const row = getOne.get(req.params.id, req.userId) as any;
    if (!row) { res.status(404).json({ error: 'مصدر البيانات غير موجود' }); return; }

    try {
        // Built-in SQLite
        if (row.type === 'builtin') {
            const dbPath = path.join(USER_DB_DIR, `${req.params.id}.db`);
            if (!fs.existsSync(dbPath)) {
                res.json({ tables: {}, type: row.type });
                return;
            }
            const userDb = new Database(dbPath);
            const tablesList = userDb.prepare(`
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name NOT LIKE 'sqlite_%'
                ORDER BY name
            `).all() as { name: string }[];

            const schema: Record<string, any[]> = {};
            tablesList.forEach(t => {
                const cols = userDb.prepare(`PRAGMA table_info("${t.name}")`).all() as any[];
                schema[t.name] = cols.map(c => ({
                    column: c.name,
                    type: c.type,
                    nullable: c.notnull === 0,
                    pk: c.pk === 1
                }));
            });
            userDb.close();
            res.json({ tables: schema, type: row.type });
            return;
        }

        // PostgreSQL
        if (row.type === 'postgresql') {
            const pool = pgPools.get(req.params.id);
            if (!pool) { res.status(400).json({ error: 'الاتصال غير فعّال — اختبر الاتصال أولاً' }); return; }

            const result = await pool.query(`
                SELECT 
                    cols.table_name, 
                    cols.column_name, 
                    cols.data_type, 
                    cols.is_nullable,
                    CASE WHEN pk.column_name IS NOT NULL THEN true ELSE false END as is_primary
                FROM information_schema.columns cols
                LEFT JOIN information_schema.key_column_usage pk 
                    ON cols.table_name = pk.table_name 
                    AND cols.column_name = pk.column_name 
                    AND pk.constraint_name LIKE '%_pkey'
                WHERE cols.table_schema = 'public' 
                ORDER BY cols.table_name, cols.ordinal_position
            `);

            const schema: Record<string, any[]> = {};
            result.rows.forEach((r: any) => {
                if (!schema[r.table_name]) schema[r.table_name] = [];
                schema[r.table_name].push({ 
                    column: r.column_name, 
                    type: r.data_type, 
                    nullable: r.is_nullable === 'YES',
                    pk: r.is_primary
                });
            });

            res.json({ tables: schema, type: row.type });
            return;
        }

        // MySQL
        if (row.type === 'mysql') {
            const pool = mysqlPools.get(req.params.id);
            if (!pool) { res.status(400).json({ error: 'الاتصال غير فعّال — اختبر الاتصال أولاً' }); return; }

            const dbConfig = JSON.parse(row.config || '{}');
            const [tablesResult] = await pool.query(`
                SELECT 
                    cols.TABLE_NAME, 
                    cols.COLUMN_NAME, 
                    cols.DATA_TYPE, 
                    cols.IS_NULLABLE,
                    CASE WHEN cols.COLUMN_KEY = 'PRI' THEN true ELSE false END as IS_PRIMARY
                FROM INFORMATION_SCHEMA.COLUMNS cols
                WHERE cols.TABLE_SCHEMA = ?
                ORDER BY cols.TABLE_NAME, cols.ORDINAL_POSITION
            `, [dbConfig.database]);

            const schema: Record<string, any[]> = {};
            (tablesResult as any[]).forEach((r: any) => {
                if (!schema[r.TABLE_NAME]) schema[r.TABLE_NAME] = [];
                schema[r.TABLE_NAME].push({ 
                    column: r.COLUMN_NAME, 
                    type: r.DATA_TYPE, 
                    nullable: r.IS_NULLABLE === 'YES',
                    pk: r.IS_PRIMARY
                });
            });

            res.json({ tables: schema, type: row.type });
            return;
        }

        res.status(400).json({ error: 'نوع قاعدة البيانات غير مدعوم' });
    } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ' });
    }
});

// ─── DELETE /api/datasources/:id ────────────────────────────
router.delete('/:id', async (req: AuthRequest, res: Response) => {
    const row = getOne.get(req.params.id, req.userId) as any;
    if (!row) { res.status(404).json({ error: 'مصدر البيانات غير موجود' }); return; }

    if (row.type === 'postgresql' && pgPools.has(req.params.id)) {
        await pgPools.get(req.params.id)!.end();
        pgPools.delete(req.params.id);
    }

    if (row.type === 'mysql' && mysqlPools.has(req.params.id)) {
        await mysqlPools.get(req.params.id)!.end();
        mysqlPools.delete(req.params.id);
    }

    remove.run(req.params.id, req.userId);
    res.json({ success: true });
});

// ─── POST /api/datasources/:id/query ────────────────────────
// Executes a SELECT SQL and returns rows (used by LiveBlock data binding)
router.post('/:id/query', async (req: AuthRequest, res: Response) => {
    const row = getOne.get(req.params.id, req.userId) as any;
    if (!row) { res.status(404).json({ error: 'مصدر البيانات غير موجود' }); return; }

    const { sql, params = [], limit, offset, rlsConfig } = req.body as {
        sql: string;
        params?: unknown[];
        limit?: number;
        offset?: number;
        rlsConfig?: { role: string; filterField: string; filterValue: string }[];
    };
    if (!sql) { res.status(400).json({ error: 'SQL مطلوب' }); return; }

    // RLS (Record-Level Security) Injection
    let finalSql = sql;
    let finalParams = [...params];

    if (rlsConfig?.length) {
        const userRole = req.userRole || 'user';
        // Find if there's a specific rule for this user's role
        const roleRule = rlsConfig.find(r => r.role === userRole);

        if (roleRule) {
            // Very naive SQL injection of RLS for demonstration
            // A safer approach requires an AST parser (like sql-parser)
            // But for this phase, we append the WHERE if it's a simple SELECT
            // format: SELECT * FROM table WHERE <RLS>
            const hasWhere = finalSql.toLowerCase().includes(' where ');
            const logicOp = hasWhere ? 'AND' : 'WHERE';

            // If the rule says filter by user ID
            if (roleRule.filterValue === '{{USER_ID}}') {
                finalSql = `${finalSql} ${logicOp} ${roleRule.filterField} = ?`;
                finalParams.push(req.userId);
            } else {
                finalSql = `${finalSql} ${logicOp} ${roleRule.filterField} = ?`;
                finalParams.push(roleRule.filterValue);
            }
        }
    }

    // Pagination Injection
    if (limit !== undefined) {
        finalSql += ` LIMIT ?`;
        finalParams.push(limit);
    }
    if (offset !== undefined) {
        finalSql += ` OFFSET ?`;
        finalParams.push(offset);
    }

    // Safety: block DML in query endpoint
    const trimmed = sql.trim().toUpperCase();
    if (trimmed.startsWith('INSERT') || trimmed.startsWith('UPDATE') || trimmed.startsWith('DELETE') || trimmed.startsWith('DROP') || trimmed.startsWith('TRUNCATE')) {
        res.status(400).json({ error: 'استخدم endpoint التنفيذ لعمليات التعديل' });
        return;
    }

    try {
        if (row.type === 'builtin') {
            const dbPath = path.join(USER_DB_DIR, `${req.params.id}.db`);
            const userDb = new Database(dbPath);
            const stmt = userDb.prepare(finalSql);
            const rows = stmt.all(finalParams as any[]);
            const fields = stmt.columns().map(c => c.name);
            userDb.close();
            res.json({ rows, fields });
            return;
        }

        if (row.type === 'postgresql') {
            const pool = pgPools.get(req.params.id);
            if (!pool) { res.status(400).json({ error: 'الاتصال غير فعّال — اختبر الاتصال أولاً' }); return; }
            const result = await pool.query(finalSql, finalParams as any[]);
            res.json({ rows: result.rows, fields: result.fields?.map((f: any) => f.name) || [] });
            return;
        }
        if (row.type === 'mysql') {
            const pool = mysqlPools.get(req.params.id);
            if (!pool) { res.status(400).json({ error: 'الاتصال غير فعّال — اختبر الاتصال أولاً' }); return; }
            const [rows, fields] = await pool.query(finalSql, finalParams);
            res.json({ rows, fields: (fields as any[])?.map((f: any) => f.name) || [] });
            return;
        }
        res.status(400).json({ error: 'نوع غير مدعوم' });
    } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ في تنفيذ الاستعلام' });
    }
});

// ─── POST /api/datasources/:id/execute ──────────────────────
// Executes INSERT / UPDATE / DELETE and returns affected rows
router.post('/:id/execute', async (req: AuthRequest, res: Response) => {
    const row = getOne.get(req.params.id, req.userId) as any;
    if (!row) { res.status(404).json({ error: 'مصدر البيانات غير موجود' }); return; }

    const { sql, params = [] } = req.body as { sql: string; params?: unknown[] };
    if (!sql) { res.status(400).json({ error: 'SQL مطلوب' }); return; }

    try {
        if (row.type === 'builtin') {
            const dbPath = path.join(USER_DB_DIR, `${req.params.id}.db`);
            const userDb = new Database(dbPath);
            const info = userDb.prepare(sql).run(params as any[]);
            userDb.close();
            res.json({ success: true, rowCount: info.changes });
            return;
        }

        if (row.type === 'postgresql') {
            const pool = pgPools.get(req.params.id);
            if (!pool) { res.status(400).json({ error: 'الاتصال غير فعّال' }); return; }
            const result = await pool.query(sql, params as any[]);
            res.json({ success: true, rowCount: result.rowCount, rows: result.rows });
            return;
        }
        if (row.type === 'mysql') {
            const pool = mysqlPools.get(req.params.id);
            if (!pool) { res.status(400).json({ error: 'الاتصال غير فعّال' }); return; }
            const [result] = await pool.query(sql, params);
            res.json({ success: true, rowCount: (result as any).affectedRows });
            return;
        }
        res.status(400).json({ error: 'نوع غير مدعوم' });
    } catch (err) {
        console.error('Execute error:', err, { sql, params });
        res.status(500).json({ error: err instanceof Error ? err.message : 'خطأ في التنفيذ' });
    }
});



// ─── Export pool getter for queries route ────────────────────
export function getPoolForDataSource(id: string): Pool | undefined {
    return pgPools.get(id);
}

export function getMySqlPoolForDataSource(id: string): mysql.Pool | undefined {
    return mysqlPools.get(id);
}

export { router as dataSourceRoutes };
