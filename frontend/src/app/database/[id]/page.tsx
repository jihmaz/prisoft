'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
    Plus, Trash2, X, Loader2,
    Sparkles, Send, ArrowRight, Table2, RefreshCw,
    Type, Hash, ToggleLeft, Calendar, AlignLeft,
    AlertCircle, Link2,
} from 'lucide-react';

const API = 'http://localhost:4000/api';

/* ─── Types ─────────────────────────────────────────────────── */
type ColDef = { name: string; type: string; pk: boolean; notNull: boolean };
type TableInfo = { name: string; columns: ColDef[]; rows: number };
type ChatMsg = { role: 'user' | 'ai'; text: string; ok?: boolean; sql?: string; ts: number };
type Relation = { id: number; from_table: string; from_column: string; to_table: string; to_column: string; relation_type: string; junction_table?: string | null; created_at: string };

/* ─── Auth ──────────────────────────────────────────────────── */
const token = () => (typeof localStorage !== 'undefined' ? localStorage.getItem('prisoft_token') : '') || '';
const authH = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });

/* ──────────────────────────────────────────────────────────────
   PAGE
   ────────────────────────────────────────────────────────────── */
export default function DatabasePage() {
    const params = useParams();
    const dsId = params?.id as string;

    const [tables, setTables] = useState<TableInfo[]>([]);
    const [activeTable, setActiveTable] = useState<string | null>(null);
    const [rows, setRows] = useState<Record<string, unknown>[]>([]);
    const [loadingRows, setLoadingRows] = useState(false);
    const [dsName, setDsName] = useState('قاعدة البيانات');
    const [aiOpen, setAiOpen] = useState(true);
    const [relationsOpen, setRelationsOpen] = useState(false);
    const [sqlOpen, setSqlOpen] = useState(false);

    /* ── inline new-table state ── */
    const [creatingTable, setCreatingTable] = useState(false);
    const [newTableName, setNewTableName] = useState('');
    const newTableInputRef = useRef<HTMLInputElement>(null);

    const loadTables = useCallback(async () => {
        const res = await fetch(`${API}/builtin/${dsId}/tables`, { headers: { Authorization: `Bearer ${token()}` } });
        if (res.ok) {
            const d = await res.json();
            const tbs: TableInfo[] = d.tables || [];
            setTables(tbs);
            if (tbs.length > 0 && !activeTable) setActiveTable(tbs[0].name);
        }
    }, [dsId, activeTable]);

    const loadRows = useCallback(async (tableName: string) => {
        setLoadingRows(true);
        try {
            const res = await fetch(`${API}/builtin/${dsId}/query`, {
                method: 'POST', headers: authH(),
                body: JSON.stringify({ sql: `SELECT * FROM "${tableName}" LIMIT 200` }),
            });
            if (res.ok) { const d = await res.json(); setRows(d.rows || []); }
        } finally { setLoadingRows(false); }
    }, [dsId]);

    useEffect(() => {
        fetch(`${API}/datasources`, { headers: { Authorization: `Bearer ${token()}` } })
            .then(r => r.json()).then((list: { id: string; name: string }[]) => { const ds = list.find(x => x.id === dsId); if (ds) setDsName(ds.name); }).catch(() => { });
    }, [dsId]);

    useEffect(() => { loadTables(); }, [loadTables]);
    useEffect(() => { if (activeTable) loadRows(activeTable); }, [activeTable, loadRows]);

    const activeTableInfo = tables.find(t => t.name === activeTable);

    const handleAiUpdate = (updated: TableInfo[]) => {
        setTables(updated);
        const keep = updated.find(t => t.name === activeTable) ? activeTable : (updated[0]?.name || null);
        setActiveTable(keep);
        if (keep) loadRows(keep);
    };

    /* ── Create table inline ── */
    const startCreatingTable = () => {
        setCreatingTable(true);
        setNewTableName('');
        setTimeout(() => newTableInputRef.current?.focus(), 50);
    };

    const commitNewTable = async () => {
        const name = newTableName.trim();
        if (!name) { setCreatingTable(false); return; }
        try {
            await fetch(`${API}/builtin/${dsId}/query`, {
                method: 'POST', headers: authH(),
                body: JSON.stringify({ sql: `CREATE TABLE IF NOT EXISTS "${name}" (id INTEGER PRIMARY KEY AUTOINCREMENT)` }),
            });
            setCreatingTable(false);
            setNewTableName('');
            await loadTables();
            setActiveTable(name);
        } catch { setCreatingTable(false); }
    };

    /* ── Delete row ── */
    const handleDeleteRow = async (rowData: Record<string, unknown>) => {
        if (!activeTable || !activeTableInfo) return;
        const pkCol = activeTableInfo.columns.find(c => c.pk);
        if (!pkCol) return;
        const pkVal = rowData[pkCol.name];
        await fetch(`${API}/builtin/${dsId}/query`, {
            method: 'POST', headers: authH(),
            body: JSON.stringify({ sql: `DELETE FROM "${activeTable}" WHERE "${pkCol.name}" = ${typeof pkVal === 'string' ? `'${pkVal.replace(/'/g, "''")}'` : pkVal}` }),
        });
        setRows(r => r.filter(row => row[pkCol.name] !== pkVal));
    };

    /* ── Add row ── */
    const handleAddRow = async (vals?: Record<string, string>) => {
        if (!activeTable || !activeTableInfo) return;
        const nonPk = activeTableInfo.columns.filter(c => !c.pk);
        if (!nonPk.length) { await loadRows(activeTable); return; }
        const cols = nonPk.map(c => `"${c.name}"`).join(', ');
        const sqlVals = nonPk.map(c => {
            const v = vals?.[c.name];
            if (v !== undefined && v !== '') return (c.type === 'INTEGER' || c.type === 'REAL') ? (v || '0') : `'${v.replace(/'/g, "''")}'`;
            return (c.type === 'INTEGER' || c.type === 'REAL') ? '0' : "''";
        }).join(', ');
        await fetch(`${API}/builtin/${dsId}/query`, {
            method: 'POST', headers: authH(),
            body: JSON.stringify({ sql: `INSERT INTO "${activeTable}" (${cols}) VALUES (${sqlVals})` }),
        });
        loadRows(activeTable);
    };

    /* ── Cell edit ── */
    const handleCellEdit = async (rowData: Record<string, unknown>, colName: string, newVal: string) => {
        if (!activeTable || !activeTableInfo) return;
        const pkCol = activeTableInfo.columns.find(c => c.pk);
        if (!pkCol) return;
        const pkVal = rowData[pkCol.name];
        const col = activeTableInfo.columns.find(c => c.name === colName);
        const isNum = col?.type === 'INTEGER' || col?.type === 'REAL';
        const valSql = isNum ? (newVal || '0') : `'${newVal.replace(/'/g, "''")}'`;
        await fetch(`${API}/builtin/${dsId}/query`, {
            method: 'POST', headers: authH(),
            body: JSON.stringify({ sql: `UPDATE "${activeTable}" SET "${colName}" = ${valSql} WHERE "${pkCol.name}" = ${typeof pkVal === 'string' ? `'${pkVal.replace(/'/g, "''")}'` : pkVal}` }),
        });
    };

    /* ── Add column inline ── */
    const handleAddColumn = async (colName: string, colType: string) => {
        if (!activeTable) return;
        const res = await fetch(`${API}/builtin/${dsId}/query`, {
            method: 'POST', headers: authH(),
            body: JSON.stringify({ sql: `ALTER TABLE "${activeTable}" ADD COLUMN "${colName}" ${colType}` }),
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'فشل في إضافة العمود');
        await loadTables();
        loadRows(activeTable);
    };

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--background)', fontFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif", direction: 'rtl', overflow: 'hidden' }}>

            {/* ─── Header ─── */}
            <header style={{ height: '48px', background: 'rgba(13,15,22,0.95)', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', flexShrink: 0, backdropFilter: 'blur(20px)', zIndex: 50 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <Link href="/" style={{ textDecoration: 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '7px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', color: 'rgba(255,255,255,0.45)', fontSize: 'var(--fs-md)', cursor: 'pointer' }}>
                            <ArrowRight size={16} /> لوحة التحكم
                        </div>
                    </Link>
                    <div style={{ width: '1px', height: '14px', background: 'rgba(255,255,255,0.06)' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <div style={{ width: '26px', height: '26px', borderRadius: '7px', background: 'linear-gradient(135deg,#51CF66,#38A169)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--fs-lg)' }}>🗃️</div>
                        <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 'var(--fs-lg)', fontWeight: 600 }}>{dsName}</span>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <button onClick={() => { loadTables(); if (activeTable) loadRows(activeTable); }} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', borderRadius: '7px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', color: 'rgba(255,255,255,0.4)', fontSize: 'var(--fs-base)', cursor: 'pointer' }}>
                        <RefreshCw size={11} /> تحديث
                    </button>
                    <button onClick={() => { setSqlOpen(o => !o); }} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 12px', borderRadius: '7px', background: sqlOpen ? 'rgba(168,230,207,0.12)' : 'rgba(255,255,255,0.04)', border: `1px solid ${sqlOpen ? 'rgba(168,230,207,0.3)' : 'rgba(255,255,255,0.07)'}`, color: sqlOpen ? '#A8E6CF' : 'rgba(255,255,255,0.4)', fontSize: 'var(--fs-base)', cursor: 'pointer', fontWeight: 500 }}>
                        <span style={{ fontSize: 'var(--fs-md)' }}>{'</>'}</span> SQL
                    </button>
                    <button onClick={() => setRelationsOpen(o => !o)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 12px', borderRadius: '7px', background: relationsOpen ? 'rgba(0,180,216,0.15)' : 'rgba(255,255,255,0.04)', border: `1px solid ${relationsOpen ? 'rgba(0,180,216,0.35)' : 'rgba(255,255,255,0.07)'}`, color: relationsOpen ? '#00B4D8' : 'rgba(255,255,255,0.4)', fontSize: 'var(--fs-base)', cursor: 'pointer', fontWeight: 500 }}>
                        <Link2 size={11} /> العلاقات
                    </button>
                    <button onClick={() => setAiOpen(o => !o)} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 12px', borderRadius: '7px', background: aiOpen ? 'rgba(108,92,231,0.15)' : 'rgba(255,255,255,0.04)', border: `1px solid ${aiOpen ? 'rgba(108,92,231,0.35)' : 'rgba(255,255,255,0.07)'}`, color: aiOpen ? '#A78BFA' : 'rgba(255,255,255,0.4)', fontSize: 'var(--fs-base)', cursor: 'pointer', fontWeight: 500 }}>
                        <Sparkles size={11} /> AI
                    </button>
                </div>
            </header>

            <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

                {/* ─── Sidebar ─── */}
                <div style={{ width: '210px', background: 'rgba(255,255,255,0.012)', borderLeft: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
                    <div style={{ padding: '10px 12px 6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase' }}>الجداول</span>
                        <button
                            onClick={startCreatingTable}
                            title="جدول جديد"
                            style={{ width: '20px', height: '20px', borderRadius: '5px', background: 'rgba(108,92,231,0.12)', border: 'none', color: '#A78BFA', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Plus size={11} />
                        </button>
                    </div>

                    <div style={{ flex: 1, overflowY: 'auto', padding: '4px 8px' }}>
                        {/* inline create input */}
                        {creatingTable && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '3px 4px', marginBottom: '2px', borderRadius: '7px', background: 'rgba(108,92,231,0.1)', border: '1px solid rgba(108,92,231,0.3)' }}>
                                <Table2 size={11} color="#A78BFA" style={{ flexShrink: 0 }} />
                                <input
                                    ref={newTableInputRef}
                                    value={newTableName}
                                    onChange={e => setNewTableName(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') commitNewTable(); if (e.key === 'Escape') setCreatingTable(false); }}
                                    onBlur={commitNewTable}
                                    placeholder="اسم الجدول..."
                                    style={{ flex: 1, background: 'none', border: 'none', outline: 'none', color: '#A78BFA', fontSize: 'var(--fs-md)', minWidth: 0 }}
                                />
                            </div>
                        )}

                        {tables.map(t => (
                            <button key={t.name} onClick={() => setActiveTable(t.name)} style={{
                                width: '100%', padding: '10px 14px', borderRadius: 'var(--r-sm)', border: 'none', cursor: 'pointer', textAlign: 'right',
                                background: activeTable === t.name ? 'rgba(108,92,231,0.13)' : 'transparent',
                                color: activeTable === t.name ? '#A78BFA' : 'rgba(255,255,255,0.5)',
                                display: 'flex', alignItems: 'center', gap: '7px', fontSize: 'var(--fs-md)',
                                fontWeight: activeTable === t.name ? 600 : 400, marginBottom: '1px', transition: 'all 0.1s',
                            }}>
                                <Table2 size={16} style={{ flexShrink: 0 }} />
                                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</span>
                                <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.18)', flexShrink: 0 }}>{t.rows}</span>
                            </button>
                        ))}

                        {tables.length === 0 && !creatingTable && (
                            <div style={{ padding: '24px 8px', textAlign: 'center' }}>
                                <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.2)', lineHeight: 1.7 }}>لا توجد جداول<br />اضغط <strong style={{ color: 'rgba(108,92,231,0.6)' }}>+</strong> أو استخدم AI</p>
                            </div>
                        )}
                    </div>

                    <div style={{ padding: '8px' }}>
                        <button onClick={startCreatingTable} style={{ width: '100%', padding: '7px', borderRadius: 'var(--r-sm)', background: 'rgba(108,92,231,0.06)', border: '1px dashed rgba(108,92,231,0.2)', color: 'rgba(108,92,231,0.6)', cursor: 'pointer', fontSize: 'var(--fs-base)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                            <Plus size={16} /> جدول جديد
                        </button>
                    </div>
                </div>

                {/* ─── Grid / SQL Area ─── */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#0D0F14' }}>
                    {/* Tab bar */}
                    <div style={{ height: '36px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', padding: '0 16px', gap: '16px', flexShrink: 0, background: 'rgba(13,15,22,0.6)' }}>
                        {/* Table tab */}
                        {activeTable && (
                            <button onClick={() => setSqlOpen(false)}
                                style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '6px 6px 0 0', background: !sqlOpen ? 'rgba(108,92,231,0.1)' : 'transparent', borderTop: 'none', borderLeft: 'none', borderRight: 'none', borderBottom: !sqlOpen ? '2px solid rgba(108,92,231,0.5)' : '2px solid transparent', cursor: 'pointer' }}>
                                <Table2 size={16} color={!sqlOpen ? '#A78BFA' : 'rgba(255,255,255,0.3)'} />
                                <span style={{ fontSize: 'var(--fs-md)', fontWeight: !sqlOpen ? 600 : 400, color: !sqlOpen ? '#A78BFA' : 'rgba(255,255,255,0.35)' }}>{activeTable}</span>
                            </button>
                        )}
                        {/* SQL Console tab */}
                        <button onClick={() => setSqlOpen(true)}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '6px 6px 0 0', background: sqlOpen ? 'rgba(168,230,207,0.07)' : 'transparent', borderTop: 'none', borderLeft: 'none', borderRight: 'none', borderBottom: sqlOpen ? '2px solid rgba(168,230,207,0.5)' : '2px solid transparent', cursor: 'pointer' }}>
                            <span style={{ fontSize: 'var(--fs-base)', color: sqlOpen ? '#A8E6CF' : 'rgba(255,255,255,0.3)', fontFamily: 'monospace' }}>SQL</span>
                        </button>
                        {!sqlOpen && activeTable && (
                            <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.2)', marginRight: 'auto' }}>{rows.length} سجل · {activeTableInfo?.columns.length || 0} حقل</span>
                        )}
                    </div>

                    <div style={{ flex: 1, overflow: 'auto', position: 'relative' }}>
                        {sqlOpen ? (
                            <SqlConsole dsId={dsId} tables={tables} />
                        ) : !activeTable ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '14px' }}>
                                <div style={{ fontSize: '44px' }}>🗃️</div>
                                <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.25)', textAlign: 'center', lineHeight: 1.7 }}>
                                    اختر جدولاً من اليمين<br />
                                    <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.15)' }}>أو أنشئ جدولاً جديداً بالضغط على +</span>
                                </p>
                            </div>
                        ) : loadingRows ? (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '16px', color: 'rgba(255,255,255,0.25)' }}>
                                <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> تحميل البيانات...
                            </div>
                        ) : (
                            <AirtableGrid
                                dsId={dsId}
                                table={activeTableInfo!}
                                rows={rows}
                                onCellEdit={handleCellEdit}
                                onDeleteRow={handleDeleteRow}
                                onAddRow={handleAddRow}
                                onAddColumn={handleAddColumn}
                                onRefresh={() => { loadTables(); loadRows(activeTable!); }}
                            />
                        )}
                    </div>
                </div>

                {/* ─── AI Panel ─── */}
                {aiOpen && <AiPanel dsId={dsId} tables={tables} onUpdate={handleAiUpdate} />}
                {/* ─── Relations Panel ─── */}
                {relationsOpen && <RelationsPanel dsId={dsId} tables={tables} onClose={() => setRelationsOpen(false)} onRelationCreated={() => { loadTables(); if (activeTable) loadRows(activeTable); }} />}
            </div>
        </div>
    );
}


/* ══════════════════════════════════════════════════════════════
   RICH FIELD TYPE DEFINITIONS
   ══════════════════════════════════════════════════════════════ */
type DisplayType = 'text' | 'longtext' | 'email' | 'url' | 'phone' | 'number' | 'currency' | 'percent' | 'checkbox' | 'date' | 'datetime' | 'rating' | 'select';

type FieldTypeDef = { id: DisplayType; label: string; emoji: string; sqlType: string; color: string };

const DISPLAY_TYPES: FieldTypeDef[] = [
    { id: 'text', label: 'نص', emoji: '🔤', sqlType: 'TEXT', color: '#6C5CE7' },
    { id: 'longtext', label: 'نص طويل', emoji: '📝', sqlType: 'TEXT', color: '#A855F7' },
    { id: 'number', label: 'رقم', emoji: '🔢', sqlType: 'REAL', color: '#00B4D8' },
    { id: 'currency', label: 'عملة', emoji: '💰', sqlType: 'REAL', color: '#F59E0B' },
    { id: 'percent', label: 'نسبة %', emoji: '📊', sqlType: 'REAL', color: '#06B6D4' },
    { id: 'checkbox', label: 'نعم / لا', emoji: '✅', sqlType: 'INTEGER', color: '#51CF66' },
    { id: 'date', label: 'تاريخ', emoji: '📅', sqlType: 'TEXT', color: '#FF9F43' },
    { id: 'datetime', label: 'تاريخ ووقت', emoji: '🕐', sqlType: 'TEXT', color: '#FB923C' },
    { id: 'rating', label: 'تقييم ⭐', emoji: '⭐', sqlType: 'INTEGER', color: '#FBBF24' },
    { id: 'email', label: 'بريد إلكتروني', emoji: '📧', sqlType: 'TEXT', color: '#34D399' },
    { id: 'url', label: 'رابط', emoji: '🔗', sqlType: 'TEXT', color: '#60A5FA' },
    { id: 'phone', label: 'هاتف', emoji: '📞', sqlType: 'TEXT', color: '#4ADE80' },
    { id: 'select', label: 'قائمة منسدلة', emoji: '🏷️', sqlType: 'TEXT', color: '#E879F9' },
];

function getDisplayType(id: string): FieldTypeDef {
    return DISPLAY_TYPES.find(t => t.id === id) || DISPLAY_TYPES[0];
}

/* Cell renderer */
function CellValue({ val, dtype }: { val: unknown; dtype: DisplayType }) {
    if (val === null || val === undefined || val === '') {
        return <span style={{ color: 'rgba(255,255,255,0.1)', fontStyle: 'italic', fontSize: 'var(--fs-base)' }}>—</span>;
    }
    const s = String(val);
    if (dtype === 'checkbox') return <span style={{ fontSize: 'var(--fs-md)' }}>{val === 1 || val === '1' || val === 'true' ? '☑️' : '☐'}</span>;
    if (dtype === 'rating') {
        const n = Math.min(5, Math.max(0, Number(val)));
        return <span style={{ fontSize: 'var(--fs-md)', letterSpacing: '1px' }}>{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>;
    }
    if (dtype === 'currency') return <span style={{ color: '#F59E0B', fontFamily: 'monospace' }}>{Number(val).toLocaleString('ar-SA', { style: 'currency', currency: 'SAR' })}</span>;
    if (dtype === 'percent') return <span style={{ color: '#06B6D4' }}>{Number(val).toFixed(1)}%</span>;
    if (dtype === 'email') return <span style={{ color: '#34D399', textDecoration: 'underline dotted' }}>{s}</span>;
    if (dtype === 'url') return <span style={{ color: '#60A5FA', textDecoration: 'underline dotted', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>{s}</span>;
    if (dtype === 'phone') return <span style={{ color: '#4ADE80', fontFamily: 'monospace', letterSpacing: '0.5px' }}>{s}</span>;
    if (dtype === 'date') return <span style={{ color: '#FF9F43' }}>{s}</span>;
    if (dtype === 'datetime') return <span style={{ color: '#FB923C', fontSize: 'var(--fs-base)' }}>{s}</span>;
    return <span>{s}</span>;
}

/* Cell editor */
function CellEditor({ val, dtype, onChange, onCommit, onCancel }: {
    val: string; dtype: DisplayType;
    onChange: (v: string) => void;
    onCommit: () => void; onCancel: () => void;
}) {
    const base: React.CSSProperties = { position: 'absolute', inset: 0, background: 'rgba(108,92,231,0.08)', border: '1.5px solid rgba(108,92,231,0.5)', outline: 'none', color: 'rgba(255,255,255,0.9)', fontSize: 'var(--fs-md)', textAlign: 'right', zIndex: 5, padding: '0 10px' };
    if (dtype === 'checkbox') {
        return (
            <div style={{ ...base, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                onClick={() => { onChange(val === '1' ? '0' : '1'); onCommit(); }}>
                <span style={{ fontSize: 'var(--fs-xl)' }}>{val === '1' ? '☑️' : '☐'}</span>
            </div>
        );
    }
    if (dtype === 'rating') {
        return (
            <div style={{ ...base, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                {[1, 2, 3, 4, 5].map(n => (
                    <span key={n} style={{ fontSize: '16px', cursor: 'pointer', color: Number(val) >= n ? '#FBBF24' : 'rgba(255,255,255,0.2)' }}
                        onClick={() => { onChange(String(n)); onCommit(); }}>★</span>
                ))}
            </div>
        );
    }
    if (dtype === 'longtext') {
        return <textarea autoFocus value={val} onChange={e => onChange(e.target.value)}
            onKeyDown={e => { if (e.key === 'Escape') onCancel(); if (e.key === 'Enter' && e.ctrlKey) onCommit(); }}
            style={{ ...base, height: '80px', padding: '6px 10px', resize: 'none', fontFamily: 'inherit', lineHeight: 1.5 }} />;
    }
    if (dtype === 'date') return <input autoFocus type="date" value={val} onChange={e => onChange(e.target.value)} onBlur={onCommit} onKeyDown={e => { if (e.key === 'Escape') onCancel(); }} style={base} />;
    if (dtype === 'datetime') return <input autoFocus type="datetime-local" value={val} onChange={e => onChange(e.target.value)} onBlur={onCommit} onKeyDown={e => { if (e.key === 'Escape') onCancel(); }} style={base} />;
    return <input autoFocus value={val} onChange={e => onChange(e.target.value)} onBlur={onCommit}
        onKeyDown={e => { if (e.key === 'Enter') onCommit(); if (e.key === 'Escape') onCancel(); }} style={base} />;
}

/* ── Column Header with Edit Popup ── */
function ColHeader({ col, tableName, dsId, displayType, onRename, onTypeChange }: {
    col: ColDef; tableName: string; dsId: string;
    displayType: DisplayType;
    onRename: (newName: string) => void;
    onTypeChange: (dt: DisplayType) => void;
}) {
    const [open, setOpen] = useState(false);
    const [editName, setEditName] = useState(col.name);
    const [saving, setSaving] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const ft = getDisplayType(displayType);

    useEffect(() => {
        const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
        if (open) document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    const handleRename = async () => {
        const trimmed = editName.trim();
        if (!trimmed || trimmed === col.name) { setOpen(false); return; }
        setSaving(true);
        const res = await fetch(`${API}/builtin/${dsId}/rename-column`, {
            method: 'PATCH', headers: authH(),
            body: JSON.stringify({ table_name: tableName, old_name: col.name, new_name: trimmed }),
        });
        setSaving(false);
        if (res.ok) { onRename(trimmed); setOpen(false); }
    };

    const handleTypeChange = async (dt: DisplayType) => {
        await fetch(`${API}/builtin/${dsId}/columns-meta`, {
            method: 'PUT', headers: authH(),
            body: JSON.stringify({ table_name: tableName, column_name: col.name, display_type: dt }),
        });
        onTypeChange(dt);
        setOpen(false);
    };

    return (
        <div ref={ref} style={{ position: 'relative', width: '100%', height: '100%' }}>
            <div
                onClick={() => !col.pk && setOpen(o => !o)}
                style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '0 10px', height: '100%', cursor: col.pk ? 'default' : 'pointer', userSelect: 'none' }}
            >
                <span style={{ fontSize: 'var(--fs-base)' }}>{ft.emoji}</span>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontWeight: 600, fontSize: 'var(--fs-base)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{col.name}</span>
                {col.pk && <span style={{ fontSize: '8px', color: 'rgba(167,139,250,0.5)', flexShrink: 0 }}>PK</span>}
            </div>

            {open && !col.pk && (
                <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 9999, width: '280px', background: '#1a1d2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 'var(--r-md)', boxShadow: '0 16px 40px rgba(0,0,0,0.7)', overflow: 'hidden' }}>
                    {/* Rename */}
                    <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-color)' }}>
                        <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', marginBottom: '5px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase' }}>اسم الحقل</p>
                        <div style={{ display: 'flex', gap: '5px' }}>
                            <input value={editName} onChange={e => setEditName(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') setOpen(false); }}
                                style={{ flex: 1, padding: '10px 14px', borderRadius: '6px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.85)', fontSize: 'var(--fs-md)', outline: 'none' }}
                            />
                            <button onClick={handleRename} disabled={saving} style={{ padding: '5px 10px', borderRadius: '6px', background: 'rgba(108,92,231,0.2)', border: '1px solid rgba(108,92,231,0.4)', color: '#A78BFA', cursor: 'pointer', fontSize: 'var(--fs-base)' }}>
                                {saving ? '...' : '✓'}
                            </button>
                        </div>
                    </div>
                    {/* Type picker */}
                    <div style={{ padding: '10px 14px' }}>
                        <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', marginBottom: '6px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase' }}>نوع الحقل</p>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                            {DISPLAY_TYPES.map(dt => (
                                <button key={dt.id} onClick={() => handleTypeChange(dt.id)}
                                    style={{ padding: '5px 7px', borderRadius: '7px', background: displayType === dt.id ? `${dt.color}22` : 'rgba(255,255,255,0.03)', border: `1px solid ${displayType === dt.id ? dt.color + '55' : 'rgba(255,255,255,0.06)'}`, color: displayType === dt.id ? dt.color : 'rgba(255,255,255,0.45)', cursor: 'pointer', fontSize: 'var(--fs-base)', display: 'flex', alignItems: 'center', gap: '5px', textAlign: 'right' }}>
                                    <span style={{ fontSize: 'var(--fs-md)', flexShrink: 0 }}>{dt.emoji}</span>
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{dt.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ──────────────────────────────────────────────────────────────
   AIRTABLE GRID
   ══════════════════════════════════════════════════════════════ */
function AirtableGrid({ dsId, table, rows, onCellEdit, onDeleteRow, onAddRow, onAddColumn, onRefresh }: {
    dsId: string;
    table: TableInfo;
    rows: Record<string, unknown>[];
    onCellEdit: (row: Record<string, unknown>, col: string, val: string) => Promise<void>;
    onDeleteRow: (row: Record<string, unknown>) => Promise<void>;
    onAddRow: (vals?: Record<string, string>) => Promise<void>;
    onAddColumn: (name: string, type: string) => Promise<void>;
    onRefresh: () => void;
}) {
    const [editing, setEditing] = useState<{ row: number; col: string } | null>(null);
    const [editVal, setEditVal] = useState('');
    const [hovRow, setHovRow] = useState<number | null>(null);
    const [showAddCol, setShowAddCol] = useState(false);
    const [newColName, setNewColName] = useState('');
    const [newColDisplayType, setNewColDisplayType] = useState<DisplayType>('text');
    const [savingCol, setSavingCol] = useState(false);
    const [colMeta, setColMeta] = useState<Record<string, DisplayType>>({});
    const [phantomVals, setPhantomVals] = useState<Record<string, string>>({});
    const [phantomActive, setPhantomActive] = useState<string | null>(null);
    const addColRef = useRef<HTMLInputElement>(null);

    // Load column metadata
    useEffect(() => {
        fetch(`${API}/builtin/${dsId}/columns-meta?table=${encodeURIComponent(table.name)}`, { headers: { Authorization: `Bearer ${token()}` } })
            .then(r => r.ok ? r.json() : { meta: [] })
            .then(d => {
                const map: Record<string, DisplayType> = {};
                (d.meta || []).forEach((m: { column_name: string; display_type: DisplayType }) => { map[m.column_name] = m.display_type; });
                setColMeta(map);
            }).catch(() => { });
    }, [dsId, table.name]);

    useEffect(() => { if (showAddCol) setTimeout(() => addColRef.current?.focus(), 50); }, [showAddCol]);

    const getFieldType = (colName: string): DisplayType => colMeta[colName] || 'text';

    const startEdit = (ri: number, col: ColDef, cur: unknown) => {
        if (col.pk) return;
        setEditing({ row: ri, col: col.name });
        setEditVal(String(cur ?? ''));
    };

    const commitEdit = async () => {
        if (!editing) return;
        const row = rows[editing.row];
        await onCellEdit(row, editing.col, editVal);
        onRefresh();
        setEditing(null);
    };

    const commitAddCol = async () => {
        const colN = newColName.trim();
        if (!colN) { setShowAddCol(false); return; }
        setSavingCol(true);
        try {
            const ft = getDisplayType(newColDisplayType);
            await onAddColumn(colN, ft.sqlType);
            // Save display type metadata
            await fetch(`${API}/builtin/${dsId}/columns-meta`, {
                method: 'PUT', headers: authH(),
                body: JSON.stringify({ table_name: table.name, column_name: colN, display_type: newColDisplayType }),
            });
            setColMeta(m => ({ ...m, [colN]: newColDisplayType }));
            setNewColName(''); setNewColDisplayType('text');
            setShowAddCol(false);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'خطأ غير معروف';
            alert('تعذر إضافة الحقل: ' + message);
        } finally {
            setSavingCol(false);
        }
    };

    const commitPhantomRow = async () => {
        if (Object.values(phantomVals).some(v => v !== '')) await onAddRow(phantomVals);
        setPhantomVals({}); setPhantomActive(null);
    };

    const handleRename = (oldName: string, newName: string) => {
        setColMeta(m => { const c = { ...m }; if (c[oldName]) { c[newName] = c[oldName]; delete c[oldName]; } return c; });
        onRefresh();
    };

    const handleTypeChange = (colName: string, dt: DisplayType) => {
        setColMeta(m => ({ ...m, [colName]: dt }));
    };

    const ROW_H = 36;
    const COL_W = 200;
    const FIRST_COL = 48;
    const nonPkCols = table.columns.filter(c => !c.pk);

    return (
        <div style={{ minWidth: 'fit-content', fontSize: 'var(--fs-lg)' }}>
            {/* ── Header Row ── */}
            <div style={{ display: 'flex', alignItems: 'stretch', background: 'rgba(255,255,255,0.022)', borderBottom: '1px solid var(--border-color)', position: 'sticky', top: 0, zIndex: 20 }}>
                <div style={{ width: FIRST_COL, flexShrink: 0, borderLeft: '1px solid var(--border-color)', height: ROW_H, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.15)' }}>#</span>
                </div>

                {table.columns.map(col => {
                    const dt = getFieldType(col.name);
                    return (
                        <div key={col.name} style={{ width: COL_W, flexShrink: 0, borderLeft: '1px solid var(--border-color)', height: ROW_H, position: 'relative' }}>
                            <ColHeader col={col} tableName={table.name} dsId={dsId} displayType={dt}
                                onRename={newName => handleRename(col.name, newName)}
                                onTypeChange={newDt => handleTypeChange(col.name, newDt)} />
                        </div>
                    );
                })}

                {/* + Field button */}
                <div style={{ flexShrink: 0, borderLeft: '1px solid var(--border-color)', position: 'relative' }}>
                    {showAddCol ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0 8px', height: ROW_H, background: 'rgba(108,92,231,0.08)', borderBottom: '2px solid rgba(108,92,231,0.4)', minWidth: '340px' }}>
                            <input ref={addColRef} value={newColName} onChange={e => setNewColName(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') commitAddCol(); if (e.key === 'Escape') setShowAddCol(false); }}
                                placeholder="اسم الحقل الجديد..."
                                style={{ background: 'none', border: 'none', outline: 'none', color: 'rgba(255,255,255,0.85)', fontSize: 'var(--fs-md)', width: '120px' }}
                            />
                            <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
                                {DISPLAY_TYPES.slice(0, 8).map(dt => (
                                    <button key={dt.id} onClick={() => setNewColDisplayType(dt.id)} title={dt.label}
                                        style={{ padding: '2px 6px', borderRadius: '5px', background: newColDisplayType === dt.id ? `${dt.color}22` : 'rgba(255,255,255,0.03)', border: `1px solid ${newColDisplayType === dt.id ? dt.color + '55' : 'transparent'}`, color: newColDisplayType === dt.id ? dt.color : 'rgba(255,255,255,0.3)', cursor: 'pointer', fontSize: 'var(--fs-base)' }}>
                                        {dt.emoji}
                                    </button>
                                ))}
                            </div>
                            {savingCol ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite', color: '#A78BFA', flexShrink: 0 }} /> : (
                                <button onClick={commitAddCol} style={{ background: 'rgba(108,92,231,0.2)', border: 'none', borderRadius: '5px', padding: '2px 8px', color: '#A78BFA', cursor: 'pointer', fontSize: 'var(--fs-base)', flexShrink: 0 }}>✓ إضافة</button>
                            )}
                            <button onClick={() => setShowAddCol(false)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer', padding: '2px', flexShrink: 0 }}><X size={16} /></button>
                        </div>
                    ) : (
                        <button onClick={() => setShowAddCol(true)}
                            style={{ height: ROW_H, padding: '0 14px', background: 'none', border: 'none', color: 'rgba(255,255,255,0.2)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: 'var(--fs-base)', whiteSpace: 'nowrap', transition: 'all 0.1s' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(108,92,231,0.07)'; (e.currentTarget as HTMLElement).style.color = '#A78BFA'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.2)'; }}>
                            <Plus size={16} /> حقل
                        </button>
                    )}
                </div>
            </div>

            {/* ── Data Rows ── */}
            {rows.map((row, ri) => (
                <div key={ri} onMouseEnter={() => setHovRow(ri)} onMouseLeave={() => setHovRow(null)}
                    style={{ display: 'flex', alignItems: 'stretch', borderBottom: '1px solid rgba(255,255,255,0.03)', background: hovRow === ri ? 'rgba(255,255,255,0.015)' : 'transparent', transition: 'background 0.08s' }}>
                    <div style={{ width: FIRST_COL, flexShrink: 0, height: ROW_H, display: 'flex', alignItems: 'center', justifyContent: 'center', borderLeft: '1px solid var(--border-color)' }}>
                        {hovRow === ri ? (
                            <button onClick={() => onDeleteRow(row).then(onRefresh)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,85,85,0.5)', padding: '3px', display: 'flex', borderRadius: '3px' }}
                                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#FF5555'}
                                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'rgba(255,85,85,0.5)'}>
                                <Trash2 size={11} />
                            </button>
                        ) : <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.12)' }}>{ri + 1}</span>}
                    </div>

                    {table.columns.map(col => {
                        const isEditing = editing?.row === ri && editing.col === col.name;
                        const val = row[col.name];
                        const dt = getFieldType(col.name);
                        return (
                            <div key={col.name}
                                style={{ width: COL_W, flexShrink: 0, height: ROW_H, borderLeft: '1px solid rgba(255,255,255,0.03)', position: 'relative', cursor: col.pk ? 'default' : 'text', overflow: 'hidden' }}
                                onClick={() => !col.pk && !isEditing && startEdit(ri, col, val)}>
                                {isEditing ? (
                                    <CellEditor val={editVal} dtype={dt} onChange={setEditVal} onCommit={commitEdit} onCancel={() => setEditing(null)} />
                                ) : (
                                    <div style={{ padding: '0 10px', height: '100%', display: 'flex', alignItems: 'center', color: col.pk ? 'rgba(167,139,250,0.5)' : 'rgba(255,255,255,0.75)', fontSize: 'var(--fs-md)', overflow: 'hidden' }}>
                                        <CellValue val={val} dtype={dt} />
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    <div style={{ width: 40, flexShrink: 0 }} />
                </div>
            ))}

            {/* ── Phantom Row ── */}
            {nonPkCols.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'stretch', borderBottom: '1px solid rgba(255,255,255,0.025)', opacity: phantomActive ? 1 : 0.5, transition: 'opacity 0.15s' }}
                    onFocus={() => setPhantomActive('yes')}
                    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) commitPhantomRow(); }}>
                    <div style={{ width: FIRST_COL, flexShrink: 0, height: ROW_H, display: 'flex', alignItems: 'center', justifyContent: 'center', borderLeft: '1px solid rgba(255,255,255,0.03)' }}>
                        <Plus size={11} color="rgba(108,92,231,0.4)" />
                    </div>
                    {table.columns.map(col => (
                        <div key={col.name} style={{ width: COL_W, flexShrink: 0, height: ROW_H, borderLeft: '1px solid rgba(255,255,255,0.025)' }}>
                            {!col.pk && (
                                <input value={phantomVals[col.name] || ''}
                                    onChange={e => setPhantomVals(v => ({ ...v, [col.name]: e.target.value }))}
                                    onKeyDown={e => { if (e.key === 'Enter') commitPhantomRow(); if (e.key === 'Escape') { setPhantomVals({}); setPhantomActive(null); } }}
                                    placeholder={phantomActive ? col.name : (col.name === nonPkCols[0]?.name ? '+ إضافة سجل...' : '')}
                                    style={{ width: '100%', height: '100%', background: 'none', border: 'none', outline: 'none', padding: '0 10px', color: 'rgba(255,255,255,0.7)', fontSize: 'var(--fs-md)', textAlign: 'right' }}
                                />
                            )}
                        </div>
                    ))}
                    <div style={{ width: 40, flexShrink: 0 }} />
                </div>
            )}

            {rows.length === 0 && table.columns.length > 0 && (
                <div style={{ padding: '28px', textAlign: 'center' }}>
                    <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.15)', margin: 0 }}>انقر على الصف أعلاه لإضافة أول سجل</p>
                </div>
            )}
            {table.columns.length === 0 && (
                <div style={{ padding: '32px', textAlign: 'center' }}>
                    <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.18)', lineHeight: 1.8, margin: 0 }}>لا توجد حقول<br />
                        <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.1)' }}>اضغط «+ حقل» في أعلى الجدول</span></p>
                </div>
            )}
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════
   SQL CONSOLE
   ══════════════════════════════════════════════════════════════ */
function SqlConsole({ dsId }: { dsId: string; tables: TableInfo[] }) {
    const [sql, setSql] = useState('SELECT * FROM ');
    const [running, setRunning] = useState(false);
    const [result, setResult] = useState<{ rows: Record<string, unknown>[]; cols: string[]; time: number } | null>(null);
    const [err, setErr] = useState('');
    const [history, setHistory] = useState<string[]>([]);
    const [showHistory, setShowHistory] = useState(false);

    // AI state
    const [aiPrompt, setAiPrompt] = useState('');
    const [aiLoading, setAiLoading] = useState(false);

    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const runQuery = async (query?: string) => {
        const q = (query ?? sql).trim();
        if (!q) return;
        setRunning(true); setErr(''); setResult(null);
        const t0 = Date.now();
        try {
            const res = await fetch(`${API}/builtin/${dsId}/query`, {
                method: 'POST', headers: authH(),
                body: JSON.stringify({ sql: q }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'خطأ في الاستعلام');
            const rows: Record<string, unknown>[] = data.rows || [];
            const cols = rows.length > 0 ? Object.keys(rows[0]) : [];
            setResult({ rows, cols, time: Date.now() - t0 });
            setHistory(h => [q, ...h.filter(x => x !== q)].slice(0, 10));
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : 'خطأ غير معروف';
            setErr(message);
        } finally { setRunning(false); }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runQuery(); }
    };

    const generateAiSql = async () => {
        if (!aiPrompt.trim() || aiLoading) return;
        setAiLoading(true); setErr('');
        try {
            const res = await fetch(`${API}/builtin/${dsId}/generate-sql`, {
                method: 'POST', headers: authH(),
                body: JSON.stringify({ prompt: aiPrompt }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'خطأ من الذكاء الاصطناعي');
            setSql(data.sql || '');
            setAiPrompt('');
            textareaRef.current?.focus();
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : 'خطأ غير معروف';
            setErr(message);
        } finally { setAiLoading(false); }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#080A0E' }}>
            {/* Editor area */}
            <div style={{ padding: '12px', borderBottom: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.015)' }}>
                {/* AI Input Block */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px', background: 'linear-gradient(90deg, rgba(82,0,255,0.08) 0%, rgba(168,85,247,0.02) 100%)', padding: '6px 10px', borderRadius: 'var(--r-sm)', border: '1px solid rgba(168,85,247,0.2)' }}>
                    <Sparkles size={16} color="#A855F7" />
                    <input
                        value={aiPrompt}
                        onChange={e => setAiPrompt(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') generateAiSql(); }}
                        placeholder="اكتب ما تحتاجه بلغتك وسيولد AI الاستعلام (مثال: أحدث 5 طلبيات)..."
                        style={{ flex: 1, background: 'none', border: 'none', outline: 'none', color: '#E9D5FF', fontSize: 'var(--fs-base)', fontFamily: 'inherit' }}
                    />
                    <button
                        onClick={generateAiSql}
                        disabled={!aiPrompt.trim() || aiLoading}
                        style={{ background: 'rgba(168,85,247,0.15)', border: 'none', color: '#D8B4FE', padding: '4px 10px', borderRadius: '5px', fontSize: 'var(--fs-base)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 600, opacity: (!aiPrompt.trim() || aiLoading) ? 0.5 : 1 }}
                    >
                        {aiLoading ? <Loader2 size={10} style={{ animation: 'spin 1s linear infinite' }} /> : 'توليد SQL'}
                    </button>
                </div>

                {/* SQL Textarea */}
                <div style={{ position: 'relative' }}>
                    <textarea
                        ref={textareaRef}
                        value={sql}
                        onChange={e => setSql(e.target.value)}
                        onKeyDown={handleKeyDown}
                        spellCheck={false}
                        rows={4}
                        placeholder="SELECT * FROM table_name WHERE ..."
                        style={{
                            width: '100%', boxSizing: 'border-box',
                            padding: '10px 14px', borderRadius: '9px',
                            background: 'rgba(0,0,0,0.35)', border: '1px solid var(--border-color)',
                            color: '#A8E6CF', fontSize: 'var(--fs-md)', fontFamily: "'Fira Code', 'Courier New', monospace",
                            outline: 'none', resize: 'vertical', lineHeight: 1.7,
                            transition: 'border-color 0.15s',
                        }}
                        onFocus={e => (e.target as HTMLElement).style.borderColor = 'rgba(108,92,231,0.4)'}
                        onBlur={e => (e.target as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)'}
                    />
                    <span style={{ position: 'absolute', bottom: '8px', left: '10px', fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.15)', fontFamily: 'monospace' }}>
                        Ctrl+Enter لتشغيل
                    </span>
                </div>

                {/* Toolbar */}
                <div style={{ display: 'flex', gap: '7px', marginTop: '8px', alignItems: 'center' }}>
                    <button
                        onClick={() => runQuery()}
                        disabled={running || !sql.trim()}
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 16px', borderRadius: 'var(--r-sm)', background: 'linear-gradient(135deg,#6C5CE7,#5A4ED1)', border: 'none', color: 'white', cursor: 'pointer', fontSize: 'var(--fs-md)', fontWeight: 600, opacity: (running || !sql.trim()) ? 0.5 : 1, flexShrink: 0 }}
                    >
                        {running ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <span style={{ fontSize: 'var(--fs-md)' }}>▶</span>}
                        تشغيل
                    </button>
                    <button
                        onClick={() => { setSql(''); setResult(null); setErr(''); setAiPrompt(''); textareaRef.current?.focus(); }}
                        style={{ padding: '7px 12px', borderRadius: 'var(--r-sm)', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', fontSize: 'var(--fs-base)', flexShrink: 0 }}
                    >
                        مسح
                    </button>
                    {history.length > 0 && (
                        <button
                            onClick={() => setShowHistory(h => !h)}
                            style={{ padding: '10px 14px', borderRadius: 'var(--r-sm)', background: showHistory ? 'rgba(108,92,231,0.12)' : 'rgba(255,255,255,0.03)', border: `1px solid ${showHistory ? 'rgba(108,92,231,0.3)' : 'rgba(255,255,255,0.06)'}`, color: showHistory ? '#A78BFA' : 'rgba(255,255,255,0.35)', cursor: 'pointer', fontSize: 'var(--fs-base)', flexShrink: 0 }}
                        >
                            السجل ({history.length})
                        </button>
                    )}
                    <div style={{ flex: 1 }} />
                    {result && (
                        <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(81,207,102,0.7)', fontFamily: 'monospace' }}>
                            {result.rows.length} صف · {result.time}ms
                        </span>
                    )}
                </div>

                {/* History dropdown */}
                {showHistory && history.length > 0 && (
                    <div style={{ marginTop: '7px', borderRadius: '9px', background: 'rgba(0,0,0,0.4)', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                        {history.map((h, i) => (
                            <button key={i} onClick={() => { setSql(h); setShowHistory(false); }}
                                style={{ display: 'block', width: '100%', padding: '6px 12px', background: 'none', border: 'none', borderBottom: i < history.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none', color: 'rgba(168,230,207,0.65)', cursor: 'pointer', fontSize: 'var(--fs-base)', fontFamily: 'monospace', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(108,92,231,0.07)'}
                                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'none'}
                            >
                                {h}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Results area */}
            <div style={{ flex: 1, overflow: 'auto' }}>
                {err && (
                    <div style={{ margin: '12px', padding: '10px 14px', borderRadius: '9px', background: 'rgba(255,85,85,0.07)', border: '1px solid rgba(255,85,85,0.2)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                            <AlertCircle size={18} color="#FF5555" />
                            <span style={{ fontSize: 'var(--fs-base)', fontWeight: 700, color: '#FF5555' }}>خطأ</span>
                        </div>
                        <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,100,100,0.8)', fontFamily: 'monospace', margin: 0, lineHeight: 1.6, wordBreak: 'break-all' }}>{err}</p>
                    </div>
                )}

                {result && result.cols.length === 0 && (
                    <div style={{ padding: '28px', textAlign: 'center' }}>
                        <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.2)', margin: 0 }}>لا توجد نتائج · الاستعلام نجح دون بيانات</p>
                    </div>
                )}

                {result && result.cols.length > 0 && (
                    <div style={{ minWidth: 'fit-content' }}>
                        {/* Column headers */}
                        <div style={{ display: 'flex', background: 'rgba(255,255,255,0.025)', borderBottom: '1px solid var(--border-color)', position: 'sticky', top: 0, zIndex: 2 }}>
                            <div style={{ width: '36px', flexShrink: 0, padding: '6px 8px', fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.2)', textAlign: 'center', borderLeft: '1px solid var(--border-color)' }}>#</div>
                            {result.cols.map(col => (
                                <div key={col} style={{ minWidth: '120px', maxWidth: '240px', padding: '6px 10px', fontSize: 'var(--fs-base)', fontWeight: 700, color: 'rgba(255,255,255,0.55)', borderLeft: '1px solid var(--border-color)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'monospace' }}>
                                    {col}
                                </div>
                            ))}
                        </div>
                        {/* Data rows */}
                        {result.rows.map((row, ri) => (
                            <div key={ri} style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.03)' }}
                                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.015)'}
                                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                            >
                                <div style={{ width: '36px', flexShrink: 0, padding: '10px 14px', fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.15)', textAlign: 'center', borderLeft: '1px solid var(--border-color)' }}>{ri + 1}</div>
                                {result.cols.map(col => {
                                    const val = row[col];
                                    const isNull = val === null || val === undefined;
                                    const isNum = typeof val === 'number';
                                    return (
                                        <div key={col} style={{ minWidth: '120px', maxWidth: '240px', padding: '5px 10px', fontSize: 'var(--fs-base)', color: isNull ? 'rgba(255,255,255,0.18)' : isNum ? '#74C7EC' : 'rgba(255,255,255,0.72)', borderLeft: '1px solid rgba(255,255,255,0.03)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: isNum ? 'monospace' : 'inherit', fontStyle: isNull ? 'italic' : 'normal' }}>
                                            {isNull ? 'NULL' : String(val)}
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                        {/* Footer */}
                        <div style={{ padding: '10px 14px', borderTop: '1px solid rgba(255,255,255,0.04)', fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.2)' }}>
                            {result.rows.length} صف · {result.cols.length} عمود · {result.time}ms
                        </div>
                    </div>
                )}

                {!result && !err && !running && (
                    <div style={{ padding: '40px 24px', textAlign: 'center' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: 'var(--r-xl)', background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                            <Sparkles size={24} color="#A855F7" />
                        </div>
                        <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.6)', marginBottom: '8px', fontWeight: 600 }}>الذكاء الاصطناعي في خدمتك</p>
                        <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.25)', lineHeight: 1.8 }}>
                            اكتب في الحقل البنفسجي بالأعلى ليقوم AI بكتابة <br />استعلام SQL المناسب لك تلقائياً
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}


/* ══════════════════════════════════════════════════════════════
   RELATIONS PANEL
   ══════════════════════════════════════════════════════════════ */
function AiPanel({ dsId, onUpdate }: { dsId: string; tables: TableInfo[]; onUpdate: (t: TableInfo[]) => void }) {
    const [messages, setMessages] = useState<ChatMsg[]>([
        { role: 'ai', text: 'مرحباً! أنا مساعدك لبناء قواعد البيانات.\n\nجرّب:\n• «أنشئ جدول للموظفين مع الاسم والراتب والقسم»\n• «أضف 5 سجلات تجريبية»\n• «أضف حقل تاريخ الميلاد»', ok: true, ts: 0 },
    ]);
    const [input, setInput] = useState('');
    const [thinking, setThinking] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

    const QUICK = [
        'أنشئ جدول للعملاء: الاسم، البريد، الهاتف، المدينة',
        'أضف 5 سجلات تجريبية بأسماء عربية',
        'أنشئ جدول الطلبات مرتبطاً بالعملاء',
        'أضف حقل «الحالة» لآخر جدول',
    ];

    const send = async (cmd: string) => {
        if (!cmd.trim() || thinking) return;
        setMessages(m => [...m, { role: 'user', text: cmd, ts: Date.now() }]);
        setInput('');
        setThinking(true);
        try {
            const res = await fetch(`${API}/builtin/${dsId}/ai-command`, {
                method: 'POST', headers: authH(),
                body: JSON.stringify({ command: cmd }),
            });
            const data = await res.json();
            if (data.success) {
                const fails = data.results?.filter((r: { ok: boolean }) => !r.ok).length || 0;
                const executedSql = data.results?.map((r: { sql: string }) => r.sql).join(`\n\n`) || '';
                setMessages(m => [...m, {
                    role: 'ai',
                    text: `✅ ${data.summary || 'تم التنفيذ'}${fails > 0 ? `\n⚠️ ${fails} عملية فشلت` : ''}`,
                    ok: true,
                    sql: executedSql,
                    ts: Date.now()
                }]);
                if (data.tables) onUpdate(data.tables);
            } else {
                setMessages(m => [...m, { role: 'ai', text: `❌ ${data.error || 'حدث خطأ'}`, ok: false, ts: Date.now() }]);
            }
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : 'خطأ غير معروف';
            setMessages(m => [...m, { role: 'ai', text: `❌ خطأ: ${message}`, ok: false, ts: Date.now() }]);
        } finally { setThinking(false); }
    };

    return (
        <div style={{ width: '300px', background: 'rgba(11,13,17,0.92)', borderRight: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
            <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ width: '26px', height: '26px', borderRadius: '7px', background: 'linear-gradient(135deg,#6C5CE7,#A855F7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Sparkles size={16} color="white" />
                </div>
                <div>
                    <p style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'rgba(255,255,255,0.85)' }}>مساعد AI</p>
                    <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.25)' }}>Gemini · بناء قواعد البيانات</p>
                </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {messages.map((msg, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-start' : 'flex-end' }}>
                        <div style={{
                            maxWidth: '90%', padding: '8px 11px',
                            borderRadius: msg.role === 'user' ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
                            background: msg.role === 'user' ? 'rgba(108,92,231,0.13)' : (msg.ok === false ? 'rgba(255,87,87,0.07)' : 'rgba(255,255,255,0.035)'),
                            border: `1px solid ${msg.role === 'user' ? 'rgba(108,92,231,0.22)' : (msg.ok === false ? 'rgba(255,87,87,0.15)' : 'rgba(255,255,255,0.05)')}`,
                            fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.78)', lineHeight: 1.65, whiteSpace: 'pre-wrap',
                        }}>
                            {msg.text}

                            {msg.sql && (
                                <div style={{ marginTop: '8px', padding: '6px 8px', borderRadius: '6px', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)', fontFamily: "'Fira Code', 'Courier New', monospace", fontSize: 'var(--fs-base)', color: '#A8E6CF', direction: 'ltr', textAlign: 'left', overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                                    {msg.sql}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                {thinking && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <div style={{ padding: '10px 14px', borderRadius: '12px 12px 12px 3px', background: 'rgba(255,255,255,0.035)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '7px' }}>
                            <Loader2 size={11} style={{ animation: 'spin 1s linear infinite', color: 'rgba(108,92,231,0.7)' }} />
                            <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)' }}>يفكر...</span>
                        </div>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {messages.length <= 2 && (
                <div style={{ padding: '0 10px 8px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    {QUICK.map(q => (
                        <button key={q} onClick={() => send(q)} style={{ padding: '6px 9px', borderRadius: 'var(--r-sm)', background: 'rgba(108,92,231,0.05)', border: '1px solid rgba(108,92,231,0.12)', color: 'rgba(255,255,255,0.45)', cursor: 'pointer', fontSize: 'var(--fs-base)', textAlign: 'right', lineHeight: 1.5 }}>
                            {q}
                        </button>
                    ))}
                </div>
            )}

            <div style={{ padding: '10px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ display: 'flex', gap: '7px', alignItems: 'flex-end' }}>
                    <textarea
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
                        placeholder="اكتب أمرك... (Enter = إرسال)"
                        rows={2}
                        style={{ flex: 1, padding: '10px 14px', borderRadius: '9px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', color: 'rgba(255,255,255,0.8)', fontSize: 'var(--fs-base)', outline: 'none', resize: 'none', fontFamily: 'inherit', lineHeight: 1.5 }}
                    />
                    <button onClick={() => send(input)} disabled={!input.trim() || thinking} style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'linear-gradient(135deg,#6C5CE7,#5A4ED1)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, opacity: !input.trim() || thinking ? 0.35 : 1 }}>
                        <Send size={18} color="white" />
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════
   RELATIONS PANEL
   ══════════════════════════════════════════════════════════════ */
const RELATION_META: Record<string, { label: string; icon: string; color: string; desc: string }> = {
    'one_to_one': { label: 'واحد لواحد', icon: '1:1', color: '#00B4D8', desc: '1 : 1' },
    'one_to_many': { label: 'واحد لكثير', icon: '1:N', color: '#51CF66', desc: '1 : N' },
    'many_to_many': { label: 'كثير لكثير', icon: 'N:N', color: '#FF9F43', desc: 'N : N' },
};

function RelationsPanel({ dsId, tables, onClose, onRelationCreated }: {
    dsId: string; tables: TableInfo[];
    onClose: () => void; onRelationCreated: () => void;
}) {
    const [relations, setRelations] = useState<Relation[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [fromTable, setFromTable] = useState('');
    const [toTable, setToTable] = useState('');
    const [relType, setRelType] = useState<'one_to_one' | 'one_to_many' | 'many_to_many'>('one_to_many');
    const [fromCol, setFromCol] = useState('');   // FK column in from_table
    const [toCol, setToCol] = useState('id');     // PK column in to_table (default: id)
    const [saving, setSaving] = useState(false);
    const [err, setErr] = useState('');
    const [success, setSuccess] = useState('');

    const userTables = tables.filter(t => !t.name.startsWith('_'));

    // Derive columns from the tables prop (already loaded)
    const fromTableCols = fromTable ? (userTables.find(t => t.name === fromTable)?.columns || []) : [];
    const toTableCols = toTable ? (userTables.find(t => t.name === toTable)?.columns || []) : [];
    const toPkCols = toTableCols.filter(c => c.pk || c.name === 'id');

    // Auto-reset cols when tables change
    useEffect(() => { setFromCol(''); }, [fromTable]);
    useEffect(() => {
        const pk = toTableCols.find(c => c.pk)?.name || 'id';
        setToCol(pk);
    }, [toTableCols]);

    const loadRelations = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API}/builtin/${dsId}/relations`, { headers: { Authorization: `Bearer ${token()}` } });
            if (res.ok) { const d = await res.json(); setRelations(d.relations || []); }
        } finally { setLoading(false); }
    }, [dsId]);

    useEffect(() => { loadRelations(); }, [loadRelations]);

    const handleCreate = async () => {
        if (!fromTable || !toTable) { setErr('يرجى اختيار الجدولَين'); return; }
        if (fromTable === toTable) { setErr('يجب أن يكون الجدولان مختلفَين'); return; }

        // Check duplicate relation
        const dup = relations.find(r => r.from_table === fromTable && r.to_table === toTable && r.relation_type === relType);
        if (dup) { setErr('هذه العلاقة موجودة بالفعل'); return; }

        setSaving(true); setErr('');
        try {
            const body: Record<string, string> = {
                from_table: fromTable,
                to_table: toTable,
                relation_type: relType,
                to_column: toCol || 'id',
            };
            if (fromCol.trim()) body.from_column = fromCol.trim();

            const res = await fetch(`${API}/builtin/${dsId}/relations`, {
                method: 'POST', headers: authH(), body: JSON.stringify(body),
            });
            const d = await res.json();
            if (!res.ok) throw new Error(d.error);

            setRelations(d.relations || []);
            setSuccess(`✅ تم إنشاء العلاقة بنجاح${d.junction_table ? ` · جدول وسيط: ${d.junction_table}` : ''}`);
            setTimeout(() => setSuccess(''), 4000);
            setShowForm(false); setFromTable(''); setToTable(''); setFromCol(''); setToCol('id');
            // Refresh parent tables list to reflect new FK column
            onRelationCreated();
        } catch (e: unknown) {
            const message = e instanceof Error ? e.message : 'خطأ غير معروف';
            setErr(message);
        } finally { setSaving(false); }
    };

    const handleDelete = async (id: number) => {
        await fetch(`${API}/builtin/${dsId}/relations/${id}`, { method: 'DELETE', headers: authH() });
        setRelations(r => r.filter(rel => rel.id !== id));
        onRelationCreated(); // refresh parent tables too
    };

    // Selective dropdown component
    const ColSelect = ({ label, cols, value, onChange, placeholder }: {
        label: string; cols: { name: string; type: string; pk: boolean }[];
        value: string; onChange: (v: string) => void; placeholder?: string;
    }) => (
        <div>
            <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', marginBottom: '4px', fontWeight: 700, letterSpacing: '0.4px', textTransform: 'uppercase' }}>{label}</p>
            <select value={value} onChange={e => onChange(e.target.value)}
                style={{ padding: '10px 14px', borderRadius: 'var(--r-sm)', background: '#0f1117', border: `1px solid ${value ? 'rgba(0,180,216,0.4)' : 'rgba(255,255,255,0.08)'}`, color: value ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.3)', fontSize: 'var(--fs-md)', outline: 'none', width: '100%', cursor: 'pointer' }}>
                <option value="">{placeholder || '— اختر حقل —'}</option>
                {cols.filter(c => !c.pk).map(c => (
                    <option key={c.name} value={c.name} style={{ background: '#1a1d2e' }}>
                        {c.name} ({c.type})
                    </option>
                ))}
            </select>
        </div>
    );

    const TableSelect = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
        <div>
            <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', marginBottom: '4px', fontWeight: 700, letterSpacing: '0.4px', textTransform: 'uppercase' }}>{label}</p>
            <select value={value} onChange={e => onChange(e.target.value)}
                style={{ padding: '10px 14px', borderRadius: 'var(--r-sm)', background: '#0f1117', border: `1px solid ${value ? 'rgba(0,180,216,0.4)' : 'rgba(255,255,255,0.08)'}`, color: value ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.3)', fontSize: 'var(--fs-md)', outline: 'none', width: '100%', cursor: 'pointer' }}>
                <option value="" disabled>— اختر جدولاً —</option>
                {userTables.map(t => <option key={t.name} value={t.name} style={{ background: '#1a1d2e' }}>{t.name} ({t.rows} سجل)</option>)}
            </select>
        </div>
    );

    return (
        <div style={{ width: '340px', background: 'rgba(10,12,20,0.96)', borderRight: '1px solid rgba(0,180,216,0.15)', display: 'flex', flexDirection: 'column', flexShrink: 0, fontFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif", direction: 'rtl' }}>
            {/* Header */}
            <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '26px', height: '26px', borderRadius: '7px', background: 'linear-gradient(135deg,#00B4D8,#48CAE4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Link2 size={16} color="white" />
                    </div>
                    <div>
                        <p style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'rgba(255,255,255,0.85)', margin: 0 }}>علاقات الجداول</p>
                        <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.25)', margin: 0 }}>{relations.length} علاقة مُعرَّفة</p>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button onClick={loadRelations} title="تحديث" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'rgba(255,255,255,0.3)', cursor: 'pointer', padding: '4px 6px', display: 'flex' }}>
                        <RefreshCw size={11} />
                    </button>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer', padding: '3px' }}><X size={16} /></button>
                </div>
            </div>

            {/* Success banner */}
            {success && (
                <div style={{ margin: '8px 10px 0', padding: '10px 14px', borderRadius: 'var(--r-sm)', background: 'rgba(81,207,102,0.08)', border: '1px solid rgba(81,207,102,0.2)', color: '#51CF66', fontSize: 'var(--fs-base)' }}>
                    {success}
                </div>
            )}

            {/* Relations list */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
                {loading ? (
                    <div style={{ display: 'flex', justifyContent: 'center', padding: '24px', color: 'rgba(255,255,255,0.25)' }}>
                        <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                    </div>
                ) : relations.length === 0 ? (
                    <div style={{ padding: '24px', textAlign: 'center' }}>
                        <div style={{ fontSize: '28px', marginBottom: '10px' }}>🔗</div>
                        <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.25)', lineHeight: 1.7, margin: 0 }}>
                            لا توجد علاقات بعد<br />
                            <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.15)' }}>اضغط «+ علاقة جديدة» أدناه</span>
                        </p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {relations.map(rel => {
                            const meta = RELATION_META[rel.relation_type] || RELATION_META['one_to_many'];
                            return (
                                <div key={rel.id} style={{ borderRadius: 'var(--r-md)', background: 'rgba(255,255,255,0.025)', border: `1px solid ${meta.color}22`, padding: '10px 14px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                                        <span style={{ fontSize: 'var(--fs-base)', padding: '2px 8px', borderRadius: 'var(--r-2xl)', background: `${meta.color}18`, border: `1px solid ${meta.color}44`, color: meta.color, fontWeight: 600 }}>
                                            {meta.icon} {meta.label} · {meta.desc}
                                        </span>
                                        <div style={{ flex: 1 }} />
                                        <button onClick={() => handleDelete(rel.id)} style={{ background: 'none', border: 'none', color: 'rgba(255,85,85,0.35)', cursor: 'pointer', padding: '2px', borderRadius: '4px' }}
                                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#ff5555'}
                                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'rgba(255,85,85,0.35)'}>
                                            <Trash2 size={11} />
                                        </button>
                                    </div>
                                    {/* Visual diagram */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <div style={{ flex: 1, padding: '10px 14px', borderRadius: '7px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)' }}>
                                            <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.65)', fontWeight: 600, margin: 0 }}>{rel.from_table}</p>
                                            <p style={{ fontSize: 'var(--fs-base)', color: meta.color, fontFamily: 'monospace', margin: 0 }}>.{rel.from_column}</p>
                                        </div>
                                        <span style={{ fontSize: 'var(--fs-md)', color: meta.color, flexShrink: 0, fontWeight: 700 }}>{meta.icon}</span>
                                        <div style={{ flex: 1, padding: '10px 14px', borderRadius: '7px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)' }}>
                                            <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.65)', fontWeight: 600, margin: 0 }}>{rel.to_table}</p>
                                            <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace', margin: 0 }}>.{rel.to_column}</p>
                                        </div>
                                    </div>
                                    {rel.junction_table && (
                                        <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,180,0,0.55)', fontFamily: 'monospace', margin: '6px 0 0' }}>
                                            جدول وسيط: {rel.junction_table}
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create form or add button */}
            {showForm ? (
                <div style={{ padding: '12px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'rgba(255,255,255,0.65)', margin: 0 }}>علاقة جديدة</p>

                    {/* Relation type */}
                    <div style={{ display: 'flex', gap: '5px' }}>
                        {(Object.entries(RELATION_META)).map(([rt, m]) => (
                            <button key={rt} onClick={() => setRelType(rt as 'one_to_one' | 'one_to_many' | 'many_to_many')}
                                style={{ flex: 1, padding: '7px 4px', borderRadius: 'var(--r-sm)', background: relType === rt ? `${m.color}1a` : 'rgba(255,255,255,0.03)', border: `1px solid ${relType === rt ? m.color + '55' : 'rgba(255,255,255,0.06)'}`, color: relType === rt ? m.color : 'rgba(255,255,255,0.3)', cursor: 'pointer', fontSize: 'var(--fs-base)', textAlign: 'center', lineHeight: 1.4 }}>
                                <div style={{ fontWeight: 700, fontSize: 'var(--fs-base)', marginBottom: '2px' }}>{m.icon}</div>
                                <div>{m.label}</div>
                                <div style={{ color: 'rgba(255,255,255,0.2)', fontSize: 'var(--fs-base)' }}>{m.desc}</div>
                            </button>
                        ))}
                    </div>

                    {/* Tables */}
                    <TableSelect label="الجدول المصدر (from)" value={fromTable} onChange={setFromTable} />

                    {/* From column — FK column selector (auto-suggested or manual) */}
                    {relType !== 'many_to_many' && fromTable && (
                        <ColSelect
                            label="حقل الربط في المصدر (FK) — اختياري"
                            cols={fromTableCols}
                            value={fromCol}
                            onChange={setFromCol}
                            placeholder={`— سيُنشأ تلقائياً: ${toTable || 'table'}_id —`}
                        />
                    )}

                    <div style={{ textAlign: 'center', color: RELATION_META[relType].color, fontWeight: 700, fontSize: 'var(--fs-md)' }}>
                        {RELATION_META[relType].icon} {RELATION_META[relType].desc}
                    </div>

                    <TableSelect label="الجدول الهدف (to)" value={toTable} onChange={setToTable} />

                    {/* To column — target PK */}
                    {toTable && toPkCols.length > 0 && (
                        <div>
                            <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', marginBottom: '4px', fontWeight: 700, letterSpacing: '0.4px', textTransform: 'uppercase' }}>حقل المفتاح في الهدف (PK)</p>
                            <select value={toCol} onChange={e => setToCol(e.target.value)}
                                style={{ padding: '10px 14px', borderRadius: 'var(--r-sm)', background: '#0f1117', border: '1px solid rgba(0,180,216,0.4)', color: 'rgba(255,255,255,0.85)', fontSize: 'var(--fs-md)', outline: 'none', width: '100%', cursor: 'pointer' }}>
                                {toTableCols.filter(c => c.pk || c.name === 'id').map(c => (
                                    <option key={c.name} value={c.name} style={{ background: '#1a1d2e' }}>🔑 {c.name} ({c.type})</option>
                                ))}
                                {toTableCols.filter(c => !c.pk && c.name !== 'id').slice(0, 5).map(c => (
                                    <option key={c.name} value={c.name} style={{ background: '#1a1d2e' }}>{c.name} ({c.type})</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Info box */}
                    {fromTable && toTable && relType !== 'many_to_many' && (
                        <div style={{ padding: '10px 14px', borderRadius: 'var(--r-sm)', background: 'rgba(0,180,216,0.05)', border: '1px solid rgba(0,180,216,0.15)', fontSize: 'var(--fs-base)', color: 'rgba(0,180,216,0.7)', lineHeight: 1.6 }}>
                            سيُضاف عمود <code style={{ background: 'rgba(0,180,216,0.1)', padding: '1px 4px', borderRadius: '3px' }}>{fromCol || `${toTable}_id`}</code> إلى جدول <strong>{fromTable}</strong> كمفتاح خارجي يشير إلى <strong>{toTable}.{toCol || 'id'}</strong>
                        </div>
                    )}
                    {fromTable && toTable && relType === 'many_to_many' && (
                        <div style={{ padding: '10px 14px', borderRadius: 'var(--r-sm)', background: 'rgba(255,159,67,0.05)', border: '1px solid rgba(255,159,67,0.15)', fontSize: 'var(--fs-base)', color: 'rgba(255,159,67,0.7)', lineHeight: 1.6 }}>
                            سيُنشأ جدول وسيط <code style={{ background: 'rgba(255,159,67,0.1)', padding: '1px 4px', borderRadius: '3px' }}>{fromTable}_{toTable}</code> يربط الجدولَين
                        </div>
                    )}

                    {err && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 10px', borderRadius: '7px', background: 'rgba(255,85,85,0.08)', border: '1px solid rgba(255,85,85,0.2)', color: '#FF5555', fontSize: 'var(--fs-base)' }}>
                            <AlertCircle size={11} /> {err}
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '6px' }}>
                        <button onClick={() => { setShowForm(false); setErr(''); setFromTable(''); setToTable(''); setFromCol(''); }}
                            style={{ flex: 1, padding: '7px', borderRadius: 'var(--r-sm)', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', fontSize: 'var(--fs-base)' }}>
                            إلغاء
                        </button>
                        <button onClick={handleCreate} disabled={saving || !fromTable || !toTable}
                            style={{ flex: 2, padding: '7px', borderRadius: 'var(--r-sm)', background: 'linear-gradient(135deg,#00B4D8,#0097A7)', border: 'none', color: 'white', cursor: 'pointer', fontSize: 'var(--fs-base)', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', opacity: (saving || !fromTable || !toTable) ? 0.5 : 1 }}>
                            {saving ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Link2 size={16} />}
                            إنشاء العلاقة
                        </button>
                    </div>
                </div>
            ) : (
                <div style={{ padding: '10px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <button onClick={() => setShowForm(true)}
                        style={{ width: '100%', padding: '8px', borderRadius: '9px', background: 'rgba(0,180,216,0.05)', border: '1px dashed rgba(0,180,216,0.22)', color: 'rgba(0,180,216,0.65)', cursor: 'pointer', fontSize: 'var(--fs-base)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                        <Plus size={16} /> علاقة جديدة
                    </button>
                </div>
            )}
        </div>
    );
}

