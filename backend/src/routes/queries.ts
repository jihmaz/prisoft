import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import mainDb from '../db/database';
import { getPoolForDataSource } from './datasources';

const router = Router();
router.use(requireAuth as any);

// ─── Helper: Interpolate {{variables}} ──────────────────────
function interpolateVariables(sql: string, variables: Record<string, string>): string {
    return sql.replace(/\{\{(\w+)\}\}/g, (match, varName) => {
        if (varName in variables) {
            // Use parameterized value (escape single quotes for safety)
            const val = String(variables[varName]).replace(/'/g, "''");
            return `'${val}'`;
        }
        return match; // leave unresolved variables as-is
    });
}

// ─── Helper: Extract {{variable}} names from SQL ────────────
function extractVariables(sql: string): string[] {
    const matches = sql.match(/\{\{(\w+)\}\}/g);
    if (!matches) return [];
    return [...new Set(matches.map(m => m.replace(/[{}]/g, '')))];
}

// ─── Helper: Build WHERE clause from filters ────────────────
function buildFilterClause(filters: Array<{
    field: string;
    operator: string;
    value: unknown;
    enabled: boolean;
}>): string {
    const ops: Record<string, string> = {
        eq: '=', neq: '!=', gt: '>', lt: '<',
        gte: '>=', lte: '<=', like: 'LIKE',
    };

    const clauses = filters
        .filter(f => f.enabled && f.field && f.value !== undefined)
        .map(f => {
            const op = ops[f.operator];
            if (!op) return null;

            if (f.operator === 'like') {
                const val = String(f.value).replace(/'/g, "''");
                return `"${f.field}" LIKE '%${val}%'`;
            }
            if (f.operator === 'in' && Array.isArray(f.value)) {
                const vals = f.value.map(v => `'${String(v).replace(/'/g, "''")}'`).join(', ');
                return `"${f.field}" IN (${vals})`;
            }
            if (f.operator === 'between' && Array.isArray(f.value) && f.value.length === 2) {
                return `"${f.field}" BETWEEN '${f.value[0]}' AND '${f.value[1]}'`;
            }
            const val = typeof f.value === 'number' ? f.value : `'${String(f.value).replace(/'/g, "''")}'`;
            return `"${f.field}" ${op} ${val}`;
        })
        .filter(Boolean);

    return clauses.length > 0 ? ' AND ' + clauses.join(' AND ') : '';
}

// ─── POST /api/queries/execute ──────────────────────────────
router.post('/execute', async (req: AuthRequest, res: Response) => {
    const {
        dataSourceId,
        type,
        sql,
        endpoint,
        method,
        variables = {},
        filters = [],
        sortField,
        sortDirection,
        limit
    } = req.body;

    if (type === 'sql' && sql) {
        // 1. Interpolate {{variables}}
        let processedSql = interpolateVariables(sql, variables);

        // 2. Append filter clause (inject before ORDER BY / LIMIT if present)
        const filterClause = buildFilterClause(filters);
        if (filterClause) {
            const orderIdx = processedSql.toUpperCase().indexOf('ORDER BY');
            const limitIdx = processedSql.toUpperCase().indexOf('LIMIT');
            const insertIdx = orderIdx > -1 ? orderIdx : limitIdx > -1 ? limitIdx : -1;

            if (insertIdx > -1) {
                processedSql = processedSql.slice(0, insertIdx) + filterClause + ' ' + processedSql.slice(insertIdx);
            } else {
                if (/WHERE/i.test(processedSql)) {
                    processedSql += filterClause;
                } else {
                    processedSql += ' WHERE 1=1' + filterClause;
                }
            }
        }

        // 3. Append ORDER BY
        if (sortField) {
            if (!/ORDER\s+BY/i.test(processedSql)) {
                processedSql += ` ORDER BY "${sortField}" ${sortDirection === 'desc' ? 'DESC' : 'ASC'}`;
            }
        }

        // 4. Append LIMIT
        if (limit && !/LIMIT/i.test(processedSql)) {
            processedSql += ` LIMIT ${parseInt(String(limit), 10)}`;
        }

        // 5. Try real DB execution if dataSourceId is provided
        // Verify ownership first
        let pool = null;
        if (dataSourceId) {
            const ds = mainDb.prepare(`SELECT id FROM datasources WHERE id = ? AND user_id = ?`).get(dataSourceId, req.userId);
            if (!ds) {
                res.status(403).json({ success: false, error: 'غير مصرح للوصول إلى قاعدة البيانات هذه' });
                return;
            }
            pool = getPoolForDataSource(dataSourceId);
        }

        if (pool) {
            try {
                const result = await pool.query(processedSql);
                res.json({
                    success: true,
                    processedSql,
                    data: result.rows,
                    rowCount: result.rowCount ?? result.rows.length,
                    columns: result.fields.map(f => f.name),
                    source: 'live',
                });
            } catch (err) {
                const msg = err instanceof Error ? err.message : 'خطأ في تنفيذ الاستعلام';
                res.status(500).json({ success: false, error: msg, processedSql });
            }
        } else {
            // Fallback: mock data
            res.json({
                success: true,
                processedSql,
                data: [
                    { id: 1, name: 'أحمد محمد', email: 'ahmed@example.com', role: 'مدير', status: 'نشط' },
                    { id: 2, name: 'سارة أحمد', email: 'sara@example.com', role: 'مطور', status: 'نشط' },
                    { id: 3, name: 'خالد علي', email: 'khaled@example.com', role: 'مصمم', status: 'متوقف' },
                ],
                rowCount: 3,
                source: 'mock',
            });
        }
    } else if (type === 'api') {
        res.json({
            success: true,
            data: { message: 'API query placeholder' },
        });
    } else {
        res.status(400).json({ error: 'يجب تحديد نوع الاستعلام (sql أو api)' });
    }
});

// ─── POST /api/queries/extract-variables ────────────────────
// Parse SQL and return found {{variable}} names
router.post('/extract-variables', (req: AuthRequest, res: Response) => {
    const { sql } = req.body;
    if (!sql) {
        res.json({ variables: [] });
        return;
    }
    const vars = extractVariables(sql);
    res.json({ variables: vars });
});

// ─── POST /api/queries/validate-sql ─────────────────────────
// Basic SQL validation (syntax check)
router.post('/validate-sql', (req: AuthRequest, res: Response) => {
    const { sql } = req.body;
    if (!sql || typeof sql !== 'string') {
        res.json({ valid: false, error: 'الاستعلام فارغ' });
        return;
    }

    const trimmed = sql.trim().toUpperCase();
    const dangerousKeywords = ['DROP', 'TRUNCATE', 'ALTER', 'CREATE'];
    const hasDangerous = dangerousKeywords.some(kw =>
        trimmed.startsWith(kw) || trimmed.includes(` ${kw} `)
    );

    if (hasDangerous) {
        res.json({
            valid: false,
            error: 'الاستعلام يحتوي على عمليات غير مسموح بها (DROP/ALTER/CREATE/TRUNCATE)',
        });
        return;
    }

    // Basic SELECT check
    if (!trimmed.startsWith('SELECT') && !trimmed.startsWith('WITH') && !trimmed.startsWith('--')) {
        res.json({
            valid: false,
            error: 'فقط استعلامات SELECT مسموح بها',
        });
        return;
    }

    res.json({ valid: true, variables: extractVariables(sql) });
});

export { router as queryRoutes };
