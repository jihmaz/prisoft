import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth, AuthRequest } from '../middleware/auth';
import db from '../db/database';
import BetterSqlite3 from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const router = Router();
router.use(requireAuth as any);

function getUserDb(dsId: string) {
    const dir = path.resolve(__dirname, '../../data/userdbs');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const udb = new BetterSqlite3(path.join(dir, `${dsId}.db`));
    udb.pragma('journal_mode = WAL');
    return udb;
}

// ─── Prepared statements ────────────────────────────────────
const listProjects = db.prepare(`SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC`);
const getProject = db.prepare(`SELECT * FROM projects WHERE id = ? AND user_id = ?`);
const insertProject = db.prepare(`INSERT INTO projects (id, user_id, name, description, icon, theme) VALUES (?, ?, ?, ?, ?, ?)`);
const updateProject = db.prepare(`UPDATE projects SET name = ?, description = ?, icon = ?, theme = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?`);
const deleteProject = db.prepare(`DELETE FROM projects WHERE id = ? AND user_id = ?`);

const listPages = db.prepare(`SELECT * FROM pages WHERE project_id = ? ORDER BY sort_order`);
const insertPage = db.prepare(`INSERT OR REPLACE INTO pages (id, project_id, name, path, icon, blocks, is_home_page, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
const updatePage = db.prepare(`UPDATE pages SET name = ?, path = ?, icon = ?, blocks = ?, is_home_page = ?, sort_order = ?, updated_at = datetime('now') WHERE id = ?`);
const deletePages = db.prepare(`DELETE FROM pages WHERE project_id = ?`);

const listQueries = db.prepare(`SELECT * FROM queries WHERE project_id = ?`);
const insertQuery = db.prepare(`INSERT OR REPLACE INTO queries (id, project_id, name, data_source_id, type, config) VALUES (?, ?, ?, ?, ?, ?)`);
const deleteQueries = db.prepare(`DELETE FROM queries WHERE project_id = ?`);

const listWorkflows = db.prepare(`SELECT * FROM workflows WHERE project_id = ?`);
const insertWorkflow = db.prepare(`INSERT OR REPLACE INTO workflows (id, project_id, name, active, trigger_config, steps) VALUES (?, ?, ?, ?, ?, ?)`);
const deleteWorkflows = db.prepare(`DELETE FROM workflows WHERE project_id = ?`);

const listDataSources = db.prepare(`SELECT * FROM datasources WHERE project_id = ?`);
const insertDatasource = db.prepare(`INSERT INTO datasources (id, project_id, name, type, status) VALUES (?, ?, ?, ?, ?)`);

// ─── Helper: build full project with relations ──────────────
function buildFullProject(row: any) {
    if (!row) return null;

    const pages = listPages.all(row.id).map((p: any) => ({
        id: p.id, name: p.name, path: p.path, icon: p.icon,
        blocks: JSON.parse(p.blocks || '[]'),
        isHomePage: !!p.is_home_page,
    }));

    const queries = listQueries.all(row.id).map((q: any) => ({
        ...JSON.parse(q.config || '{}'),
        id: q.id, name: q.name, dataSourceId: q.data_source_id, type: q.type,
    }));

    const workflows = listWorkflows.all(row.id).map((w: any) => ({
        id: w.id, name: w.name, active: !!w.active,
        trigger: JSON.parse(w.trigger_config || '{}'),
        steps: JSON.parse(w.steps || '[]'),
    }));

    const dataSources = listDataSources.all(row.id).map((d: any) => ({
        id: d.id, name: d.name, type: d.type, status: d.status
    }));

    return {
        id: row.id,
        name: row.name,
        description: row.description,
        icon: row.icon,
        theme: JSON.parse(row.theme || '{}'),
        pages,
        dataSources,
        queries,
        workflows,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

// ─── Save project transaction (upsert pages, queries, workflows) ──
const saveProjectTx = db.transaction((project: any, userId: string) => {
    const id = project.id;

    // Upsert project row
    const existing = getProject.get(id, userId);
    if (existing) {
        updateProject.run(project.name, project.description || '', project.icon || '📱', JSON.stringify(project.theme || {}), id, userId);
    } else {
        insertProject.run(id, userId, project.name, project.description || '', project.icon || '📱', JSON.stringify(project.theme || {}));
    }

    // Replace pages
    deletePages.run(id);
    (project.pages || []).forEach((p: any, i: number) => {
        insertPage.run(p.id, id, p.name, p.path, p.icon || '', JSON.stringify(p.blocks || []), p.isHomePage ? 1 : 0, i);
    });

    // Replace queries
    deleteQueries.run(id);
    (project.queries || []).forEach((q: any) => {
        const { id: qId, name, dataSourceId, type, ...config } = q;
        insertQuery.run(qId, id, name, dataSourceId || '', type || 'sql', JSON.stringify(config));
    });

    // Replace workflows
    deleteWorkflows.run(id);
    (project.workflows || []).forEach((w: any) => {
        insertWorkflow.run(w.id, id, w.name, w.active ? 1 : 0, JSON.stringify(w.trigger || {}), JSON.stringify(w.steps || []));
    });
});

// ─── GET all projects ───────────────────────────────────────
router.get('/', (req: AuthRequest, res: Response) => {
    const rows = listProjects.all(req.userId);
    const projects = rows.map((r: any) => ({
        id: r.id, name: r.name, description: r.description, icon: r.icon,
        theme: JSON.parse(r.theme || '{}'),
        createdAt: r.created_at, updatedAt: r.updated_at,
    }));
    res.json({ projects });
});

// ─── GET single project (full with pages, queries, workflows) ───
router.get('/:id', (req: AuthRequest, res: Response) => {
    const row = getProject.get(req.params.id, req.userId);
    if (!row) { res.status(404).json({ error: 'المشروع غير موجود' }); return; }
    res.json({ project: buildFullProject(row) });
});

// ─── CREATE project ─────────────────────────────────────────
router.post('/', (req: AuthRequest, res: Response) => {
    const project = {
        id: uuidv4(),
        name: req.body.name || 'مشروع جديد',
        description: req.body.description || '',
        icon: req.body.icon || '📱',
        theme: req.body.theme || {},
        pages: req.body.pages || [{ id: uuidv4(), name: 'الرئيسية', path: '/', blocks: [], isHomePage: true }],
        queries: req.body.queries || [],
        workflows: req.body.workflows || [],
    };
    saveProjectTx(project, req.userId as string);
    const full = buildFullProject(getProject.get(project.id, req.userId));
    res.status(201).json({ project: full });
});

// ─── PUT (full save) ────────────────────────────────────────
router.put('/:id', (req: AuthRequest, res: Response) => {
    try {
        const existingAnyUser = db.prepare('SELECT user_id FROM projects WHERE id = ?').get(req.params.id) as any;
        if (existingAnyUser && existingAnyUser.user_id !== req.userId) {
            return res.status(403).json({ error: 'ليس لديك صلاحيات لتعديل هذا المشروع' });
        }
        
        saveProjectTx({ ...req.body, id: req.params.id }, req.userId as string);
        const full = buildFullProject(getProject.get(req.params.id, req.userId));
        res.json({ project: full });
    } catch (error: any) {
        console.error('Error saving project:', error);
        res.status(500).json({ error: 'حدث خطأ أثناء حفظ المشروع', details: error.message });
    }
});

// ─── DELETE project ─────────────────────────────────────────
router.delete('/:id', (req: AuthRequest, res: Response) => {
    if (!getProject.get(req.params.id, req.userId)) { res.status(404).json({ error: 'المشروع غير موجود' }); return; }
    deleteProject.run(req.params.id, req.userId);
    res.json({ success: true });
});

// ─── POST /provision (Create project + seed tables/data) ──
router.post('/provision', (req: AuthRequest, res: Response) => {
    const { templateId, project } = req.body;
    if (!project || !project.id) { res.status(400).json({ error: 'المشروع مطلوب' }); return; }

    const pid = project.id;
    const dsId = uuidv4();

    // Set data source to all queries
    if (project.queries) {
        project.queries.forEach((q: any) => {
            q.dataSourceId = dsId;
        });
    }

    // Save project
    saveProjectTx(project, req.userId as string);

    // Save datasource
    insertDatasource.run(dsId, pid, 'أساسيات المشروع (SQLite)', 'builtin', 'connected');

    // Provision tables inside the local db
    const udb = getUserDb(dsId);

    try {
        if (templateId === 'crm') {
            udb.exec(`
                CREATE TABLE customers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, phone TEXT, status TEXT, city TEXT, created_at TEXT DEFAULT (datetime('now', 'localtime')));
                CREATE TABLE orders (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER, total NUMERIC, order_date TEXT, status TEXT);
                INSERT INTO customers (name, email, phone, status, city, created_at) VALUES 
                ('أحمد محمد', 'ahmed@email.com', '0551234567', 'active', 'الرياض', datetime('now', '-2 days')),
                ('فاطمة علي', 'fatima@email.com', '0559876543', 'active', 'جدة', datetime('now', '-5 days')),
                ('خالد عبدالله', 'khaled@email.com', '0557654321', 'inactive', 'الدمام', datetime('now', '-10 days'));
                INSERT INTO orders (customer_id, total, order_date, status) VALUES 
                (1, 1500, datetime('now', '-1 days'), 'completed'),
                (1, 2300, datetime('now', '-2 days'), 'completed'),
                (2, 450, datetime('now', '-3 days'), 'pending');
            `);
        } else if (templateId === 'hr') {
            udb.exec(`
                CREATE TABLE employees (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, department TEXT, position TEXT, salary INTEGER, created_at TEXT DEFAULT (datetime('now', 'localtime')));
                INSERT INTO employees (name, email, department, position, salary) VALUES 
                ('علي حسين', 'ali@company.com', 'التقنية', 'مطوّر واجهات', 14000),
                ('منى فهد', 'mona@company.com', 'الموارد البشرية', 'مديرة عمليات', 16000),
                ('يوسف أحمد', 'yousef@company.com', 'المبيعات', 'موظف مبيعات', 9000);
            `);
        } else if (templateId === 'ecommerce') {
            udb.exec(`
                CREATE TABLE products (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, category TEXT, price NUMERIC, stock INTEGER, status TEXT, created_at TEXT DEFAULT (datetime('now', 'localtime')));
                INSERT INTO products (name, category, price, stock, status) VALUES 
                ('ساعة ذكية Pro', 'إلكترونيات', 899, 45, 'متوفر'),
                ('سماعة لاسلكية', 'إلكترونيات', 249, 182, 'متوفر'),
                ('حقيبة ظهر', 'إكسسوارات', 150, 0, 'نفد المخزون');
            `);
        } else if (templateId === 'inventory') {
            udb.exec(`
                CREATE TABLE products (sku TEXT PRIMARY KEY, name TEXT, category TEXT, warehouse TEXT, stock INTEGER, minimum_stock INTEGER, price NUMERIC, status TEXT);
                INSERT INTO products (sku, name, category, warehouse, stock, minimum_stock, price, status) VALUES 
                ('EL-001', 'لابتوب جيمنج', 'إلكترونيات', 'الرياض', 45, 10, 3500, 'جيد'),
                ('EL-002', 'سماعة رأس', 'إلكترونيات', 'جدة', 5, 15, 120, 'منخفض'),
                ('CL-001', 'قميص قطن', 'ملابس', 'الدمام', 2, 20, 45, 'منخفض');
            `);
        } else if (templateId === 'analytics') {
            udb.exec(`
                CREATE TABLE kpi_summary (metric TEXT PRIMARY KEY, value TEXT, change TEXT);
                INSERT INTO kpi_summary VALUES ('النمو', '34%', '+8%'), ('التحويل', '12.4%', '+2.1%');
                CREATE TABLE revenue_by_month (month TEXT, revenue NUMERIC);
                INSERT INTO revenue_by_month VALUES ('يناير', 45000), ('فبراير', 52000), ('مارس', 48000), ('أبريل', 61000);
            `);
        } else if (templateId === 'blog') {
            udb.exec(`
                CREATE TABLE articles (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, category TEXT, author TEXT, status TEXT, created_at TEXT DEFAULT (datetime('now', 'localtime')));
                INSERT INTO articles (title, category, author, status) VALUES 
                ('بناء APIs حديثة', 'برمجة', 'أحمد محمد', 'منشور'),
                ('دليل تعلم TypeScript', 'برمجة', 'سارة علي', 'منشور'),
                ('مقدمة إلى السحابة', 'سحابة', 'خالد يوسف', 'مسودة');
            `);
        } else {
            // Default dummy table
            udb.exec(`CREATE TABLE scaffold (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT);`);
        }
    } catch (e) {
        console.error('SQL Provisioning Error:', e);
    } finally {
        udb.close();
    }

    const full = buildFullProject(getProject.get(pid, req.userId));
    res.status(201).json({ project: full });
});

export { router as projectRoutes };
