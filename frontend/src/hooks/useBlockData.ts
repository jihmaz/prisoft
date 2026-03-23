'use client';

import { useState, useEffect, useCallback } from 'react';
import { Block } from '@/types/blocks';
import { useEditorStore } from '@/store/editor-store';

const API = 'http://localhost:4000/api';

function getToken() {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('prisoft_token') || '';
}

function interpolateSQL(sql: string, variables: Record<string, string> = {}): string {
    return sql.replace(/\{\{(\w+)\}\}/g, (_, name) => {
        const val = variables[name];
        return val !== undefined ? val : 'NULL';
    });
}

export interface BlockDataResult {
    data: Record<string, unknown>[];
    columns: string[];
    pkColumn: string | null;
    loading: boolean;
    error: string | null;
    refetch: () => void;
    /** Execute INSERT/UPDATE/DELETE and auto-refetch */
    execute: (sql: string, params?: unknown[]) => Promise<boolean>;
    /** Insert a row object (column → value) into the bound table */
    insertRow: (row: Record<string, unknown>) => Promise<boolean>;
    /** Delete a row by the value of the first column (primary key) */
    deleteRow: (pkValue: unknown) => Promise<boolean>;
    /** Update a row: pkValue is the value of the first column, updates is column→value */
    updateRow: (pkValue: unknown, updates: Record<string, unknown>) => Promise<boolean>;
}

export interface UseBlockDataOptions {
    page?: number;
    pageSize?: number;
    recordId?: string | null;
}

export function useBlockData(block: Block, options?: UseBlockDataOptions): BlockDataResult {
    const project = useEditorStore(s => s.project);
    const [data, setData] = useState<Record<string, unknown>[]>([]);
    const [columns, setColumns] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [dsType, setDsType] = useState<string>('postgresql');
    const [pkColumn, setPkColumn] = useState<string | null>(null);

    const binding = block.dataBinding;

    // Resolve the DataSource ID and SQL to run
    const dsId = binding?.dataSourceId;
    const tableName = binding?.tableName;
    const queryId = binding?.queryId;

    const query = project?.queries.find(q => q.id === queryId);

    // Which dataSourceId to actually use
    const effectiveDsId = dsId || query?.dataSourceId;

    const fetchData = useCallback(async () => {
        if (!effectiveDsId) {
            setData([]);
            setColumns([]);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            // 1. Fetch Schema First to find PK
            const schemaRes = await fetch(`${API}/datasources/${effectiveDsId}/schema`, {
                headers: { Authorization: `Bearer ${getToken()}` },
            });
            const schemaData = await schemaRes.json();
            if (schemaData.type) setDsType(schemaData.type);

            let pkCol = 'id';
            if (tableName && schemaData.tables?.[tableName]) {
                const tableCols = schemaData.tables[tableName];
                setColumns(tableCols.map((c: any) => c.column));
                const pk = tableCols.find((c: any) => c.pk);
                if (pk) pkCol = pk.column;
            }
            setPkColumn(pkCol);

            // 2. Build SQL
            let sql = '';
            const variables: Record<string, string> = {};
            if (options?.recordId) {
                variables['recordId'] = options.recordId;
                variables['id'] = options.recordId;
            }

            if (tableName) {
                sql = `SELECT * FROM "${tableName}"`;
                if (options?.recordId) {
                    sql += ` WHERE "${pkCol}" = '${options.recordId}'`; 
                }
            } else if (query?.sql) {
                sql = interpolateSQL(query.sql, variables);
            }

            if (!sql) {
                setData([]);
                setLoading(false);
                return;
            }

            // 3. Execute Query
            const payload = {
                sql,
                limit: options?.pageSize || (options?.recordId ? 1 : 1000),
                offset: options?.page ? (options.page - 1) * (options.pageSize || 1000) : 0,
                rlsConfig: binding?.rlsConfig || []
            };

            const res = await fetch(`${API}/datasources/${effectiveDsId}/query`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${getToken()}`,
                },
                body: JSON.stringify(payload),
            });

            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'خطأ في الاستعلام');

            setData(json.rows || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'خطأ');
            setData([]);
        } finally {
            setLoading(false);
        }
    }, [effectiveDsId, tableName, query?.sql, options?.page, options?.pageSize, options?.recordId, binding?.rlsConfig]);

    const getPK = useCallback(() => {
        return pkColumn || columns[0] || 'id';
    }, [pkColumn, columns]);

    const execute = useCallback(async (sql: string, params: unknown[] = []): Promise<boolean> => {
        if (!effectiveDsId) return false;
        try {
            const res = await fetch(`${API}/datasources/${effectiveDsId}/execute`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${getToken()}`,
                },
                body: JSON.stringify({ sql, params }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error);
            
            // Check if any rows were actually affected
            if (json.rowCount === 0) {
                console.warn('⚠️ No rows were affected by this operation');
                // We still return true if the query was valid, but maybe we should show a warning?
                // For now, let's just make sure we refetch.
            }

            await fetchData();
            return true;
        } catch (err) {
            setError(err instanceof Error ? err.message : 'خطأ في التنفيذ');
            return false;
        }
    }, [effectiveDsId, fetchData]);

    const getPlaceholder = (i: number) => dsType === 'postgresql' ? `$${i + 1}` : '?';

    const insertRow = useCallback(async (row: Record<string, unknown>): Promise<boolean> => {
        const tbl = tableName || binding?.writeTable;
        if (!tbl || !effectiveDsId) return false;

        // Filter row to only include valid columns from the schema
        const validCols = columns.length > 0
            ? Object.keys(row).filter(k => columns.includes(k))
            : Object.keys(row);

        if (validCols.length === 0) return false;

        const placeholders = validCols.map((_, i) => getPlaceholder(i)).join(', ');
        const sql = `INSERT INTO "${tbl}" (${validCols.map(c => `"${c}"`).join(', ')}) VALUES (${placeholders})`;
        return execute(sql, validCols.map(c => row[c]));
    }, [tableName, binding?.writeTable, effectiveDsId, columns, dsType, execute]);

    const deleteRow = useCallback(async (pkValue: unknown): Promise<boolean> => {
        const tbl = tableName || binding?.writeTable;
        const pkCol = getPK();
        if (!tbl || !effectiveDsId || !pkCol) return false;
        const placeholder = getPlaceholder(0);
        return execute(`DELETE FROM "${tbl}" WHERE "${pkCol}" = ${placeholder}`, [pkValue]);
    }, [tableName, binding?.writeTable, effectiveDsId, getPK, dsType, execute]);

    const updateRow = useCallback(async (pkValue: unknown, updates: Record<string, unknown>): Promise<boolean> => {
        const tbl = tableName || binding?.writeTable;
        const pkCol = getPK();
        if (!tbl || !effectiveDsId || !pkCol) return false;

        // Filter updates to only include valid columns from the schema
        const validSetCols = Object.keys(updates).filter(k => columns.includes(k) && k !== pkCol);

        if (validSetCols.length === 0) return true; // Nothing to update

        const setClauses = validSetCols.map((c, i) => `"${c}" = ${getPlaceholder(i + 1)}`).join(', ');
        const sql = `UPDATE "${tbl}" SET ${setClauses} WHERE "${pkCol}" = ${getPlaceholder(0)}`;
        
        // Ensure parameter order matches the SQL string for positional parameters (?)
        const params = dsType === 'postgresql' 
            ? [pkValue, ...validSetCols.map(c => updates[c])] // PostgreSQL uses $1, $2, etc., so array order maps to indices
            : [...validSetCols.map(c => updates[c]), pkValue]; // SQLite/MySQL use ?, so order must match appearance in SQL

        return execute(sql, params);
    }, [tableName, binding?.writeTable, effectiveDsId, columns, getPK, dsType, execute]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { data, columns, pkColumn, loading, error, refetch: fetchData, execute, insertRow, deleteRow, updateRow };
}
