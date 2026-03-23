'use client';

import React, { useState, useEffect } from 'react';
import { useEditorStore } from '@/store/editor-store';
import { Query, QueryFilter, QueryVariable } from '@/types/project';
import { X, Play, Sparkles, Filter, Code, Plus, Trash2, ChevronDown } from 'lucide-react';

const generateId = () => `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Operator labels in Arabic
const operatorLabels: Record<string, string> = {
    eq: 'يساوي =', neq: 'لا يساوي ≠', gt: 'أكبر من >', lt: 'أقل من <',
    gte: 'أكبر أو يساوي ≥', lte: 'أقل أو يساوي ≤', like: 'يحتوي على ≈',
    in: 'ضمن القائمة', between: 'بين قيمتين',
};

export default function QueryEditor() {
    const { project, editingQueryId, setEditingQuery, addQuery, updateQuery } = useEditorStore();
    const [tab, setTab] = useState<'sql' | 'filters' | 'ai'>('sql');

    // Find or create query
    const existingQuery = project?.queries.find(q => q.id === editingQueryId);
    const [name, setName] = useState('');
    const [sql, setSql] = useState('');
    const [variables, setVariables] = useState<QueryVariable[]>([]);
    const [filters, setFilters] = useState<QueryFilter[]>([]);
    const [aiPrompt, setAiPrompt] = useState('');
    const [aiLoading, setAiLoading] = useState(false);
    const [aiResult, setAiResult] = useState('');

    useEffect(() => {
        if (existingQuery) {
            setName(existingQuery.name);
            setSql(existingQuery.sql || '');
            setVariables(existingQuery.variables || []);
            setFilters(existingQuery.filters || []);
        } else {
            setName('استعلام جديد');
            setSql('SELECT * FROM ');
            setVariables([]);
            setFilters([]);
        }
    }, [editingQueryId, existingQuery]);

    // Auto-detect {{variables}} from SQL
    useEffect(() => {
        const matches = sql.match(/\{\{(\w+)\}\}/g);
        if (!matches) return;
        const found = [...new Set(matches.map(m => m.replace(/[{}]/g, '')))];
        setVariables(prev => {
            const existing = new Set(prev.map(v => v.name));
            const newVars = found
                .filter(name => !existing.has(name))
                .map(name => ({ name, defaultValue: '', source: 'manual' as const }));
            return [...prev, ...newVars];
        });
    }, [sql]);

    if (!editingQueryId) return null;

    const handleSave = () => {
        const queryData: Query = {
            id: existingQuery?.id || generateId(),
            name,
            dataSourceId: existingQuery?.dataSourceId || '',
            type: 'sql',
            sql,
            variables,
            filters,
            runOnLoad: existingQuery?.runOnLoad ?? true,
        };

        if (existingQuery) {
            updateQuery(queryData.id, queryData);
        } else {
            addQuery(queryData);
        }
        setEditingQuery(null);
    };

    const handleAiGenerate = async () => {
        if (!aiPrompt.trim()) return;
        setAiLoading(true);
        setAiResult('');

        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('prisoft_token') : '';
            const res = await fetch('http://localhost:4000/api/ai/generate-sql', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ prompt: aiPrompt }),
            });
            const data = await res.json();
            if (data.sql) {
                setAiResult(data.sql);
            } else {
                setAiResult('-- فشل في توليد الاستعلام');
            }
        } catch {
            setAiResult('-- خطأ في الاتصال بالخادم');
        } finally {
            setAiLoading(false);
        }
    };

    const useAiSql = () => {
        if (aiResult) {
            setSql(aiResult);
            setTab('sql');
        }
    };

    const addFilter = () => {
        setFilters([...filters, { id: generateId(), field: '', operator: 'eq', value: '', enabled: true }]);
    };

    const updateFilter = (id: string, updates: Partial<QueryFilter>) => {
        setFilters(filters.map(f => f.id === id ? { ...f, ...updates } : f));
    };

    const removeFilter = (id: string) => {
        setFilters(filters.filter(f => f.id !== id));
    };

    const tabs = [
        { id: 'sql' as const, icon: Code, label: 'SQL' },
        { id: 'filters' as const, icon: Filter, label: 'فلاتر' },
        { id: 'ai' as const, icon: Sparkles, label: 'AI ✨' },
    ];

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 100,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
        }} onClick={() => setEditingQuery(null)}>
            <div
                onClick={e => e.stopPropagation()}
                style={{
                    width: '720px', maxHeight: '85vh',
                    background: '#0C0E14', border: '1px solid var(--border-color)',
                    borderRadius: '18px', overflow: 'hidden',
                    boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
                    display: 'flex', flexDirection: 'column',
                }}
            >
                {/* Header */}
                <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '16px 20px', borderBottom: '1px solid var(--border-color)',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{
                            width: '32px', height: '32px', borderRadius: 'var(--r-md)',
                            background: 'rgba(108,92,231,0.15)', display: 'flex',
                            alignItems: 'center', justifyContent: 'center',
                        }}>
                            <Code size={16} color="#8B7CF8" />
                        </div>
                        <input
                            value={name}
                            onChange={e => setName(e.target.value)}
                            style={{
                                background: 'transparent', border: 'none', outline: 'none',
                                fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.9)',
                                width: '200px',
                            }}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '16px' }}>
                        <button onClick={handleSave} style={{
                            padding: '7px 18px', borderRadius: 'var(--r-sm)',
                            background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)',
                            border: 'none', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600,
                            cursor: 'pointer', boxShadow: '0 4px 14px rgba(108,92,231,0.3)',
                        }}>حفظ</button>
                        <button onClick={() => setEditingQuery(null)} style={{
                            width: '32px', height: '32px', borderRadius: 'var(--r-sm)',
                            background: 'rgba(255,255,255,0.06)', border: 'none',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', color: 'rgba(255,255,255,0.4)',
                        }}>
                            <X size={16} />
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div style={{
                    display: 'flex', borderBottom: '1px solid var(--border-color)',
                    padding: '0 20px',
                }}>
                    {tabs.map(t => (
                        <button
                            key={t.id}
                            onClick={() => setTab(t.id)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '6px',
                                padding: '10px 16px', fontSize: 'var(--fs-md)', fontWeight: 500, cursor: 'pointer',
                                background: 'none', border: 'none',
                                borderBottom: tab === t.id ? '2px solid #6C5CE7' : '2px solid transparent',
                                color: tab === t.id ? '#8B7CF8' : 'rgba(255,255,255,0.35)',
                                transition: 'all var(--t-fast)',
                            }}
                        >
                            <t.icon size={16} />
                            {t.label}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
                    {tab === 'sql' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {/* SQL Editor */}
                            <div>
                                <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', fontWeight: 600, marginBottom: '8px', display: 'block', letterSpacing: '0.5px' }}>
                                    SQL QUERY — استخدم {'{{variableName}}'} للمتغيرات الديناميكية
                                </label>
                                <textarea
                                    value={sql}
                                    onChange={e => setSql(e.target.value)}
                                    placeholder="SELECT * FROM users WHERE id = {{userId}}"
                                    rows={8}
                                    dir="ltr"
                                    style={{
                                        width: '100%', boxSizing: 'border-box',
                                        background: 'rgba(255,255,255,0.03)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: 'var(--r-md)', padding: '14px',
                                        fontFamily: "'Fira Code', 'Cascadia Code', monospace",
                                        fontSize: 'var(--fs-lg)', color: '#A5D6FF', lineHeight: 1.7,
                                        outline: 'none', resize: 'vertical', whiteSpace: 'pre',
                                    }}
                                />
                            </div>

                            {/* Auto-detected Variables */}
                            {variables.length > 0 && (
                                <div>
                                    <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', fontWeight: 600, marginBottom: '10px', display: 'block', letterSpacing: '0.5px' }}>
                                        المتغيرات المكتشفة — VARIABLES
                                    </label>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                        {variables.map((v, i) => (
                                            <div key={v.name} style={{
                                                display: 'grid', gridTemplateColumns: '120px 1fr 140px',
                                                gap: '16px', alignItems: 'center',
                                                padding: '10px 14px', borderRadius: 'var(--r-sm)',
                                                background: 'rgba(108,92,231,0.06)',
                                                border: '1px solid rgba(108,92,231,0.12)',
                                            }}>
                                                <span style={{ fontSize: 'var(--fs-md)', fontFamily: 'monospace', color: 'var(--primary)', fontWeight: 600 }}>
                                                    {`{{${v.name}}}`}
                                                </span>
                                                <input
                                                    value={v.defaultValue}
                                                    onChange={e => {
                                                        const updated = [...variables];
                                                        updated[i] = { ...v, defaultValue: e.target.value };
                                                        setVariables(updated);
                                                    }}
                                                    placeholder="القيمة الافتراضية"
                                                    style={{
                                                        background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)',
                                                        borderRadius: '6px', padding: '6px 10px',
                                                        fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.8)', outline: 'none',
                                                    }}
                                                />
                                                <select
                                                    value={v.source}
                                                    onChange={e => {
                                                        const updated = [...variables];
                                                        updated[i] = { ...v, source: e.target.value as QueryVariable['source'] };
                                                        setVariables(updated);
                                                    }}
                                                    style={{
                                                        background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)',
                                                        borderRadius: '6px', padding: '6px 8px',
                                                        fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.7)', outline: 'none',
                                                    }}
                                                >
                                                    <option value="manual">يدوي</option>
                                                    <option value="url_param">معامل URL</option>
                                                    <option value="block_value">قيمة كتلة</option>
                                                    <option value="current_user">المستخدم الحالي</option>
                                                </select>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {tab === 'filters' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                                <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', fontWeight: 600, letterSpacing: '0.5px' }}>
                                    FILTERS — فلاتر البيانات
                                </label>
                                <button onClick={addFilter} style={{
                                    display: 'flex', alignItems: 'center', gap: '5px',
                                    padding: '5px 12px', borderRadius: '7px',
                                    background: 'rgba(108,92,231,0.12)', border: '1px solid rgba(108,92,231,0.2)',
                                    color: 'var(--primary)', fontSize: 'var(--fs-base)', fontWeight: 600, cursor: 'pointer',
                                }}>
                                    <Plus size={16} /> إضافة فلتر
                                </button>
                            </div>

                            {filters.length === 0 && (
                                <div style={{ textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.2)', fontSize: 'var(--fs-lg)' }}>
                                    لا توجد فلاتر — أضف فلتراً لتصفية البيانات
                                </div>
                            )}

                            {filters.map(f => (
                                <div key={f.id} style={{
                                    display: 'grid', gridTemplateColumns: '1fr 150px 1fr 32px',
                                    gap: '16px', alignItems: 'center',
                                    padding: '10px 14px', borderRadius: 'var(--r-md)',
                                    background: 'rgba(255,255,255,0.03)',
                                    border: '1px solid var(--border-color)',
                                    opacity: f.enabled ? 1 : 0.5,
                                }}>
                                    <input
                                        value={f.field}
                                        onChange={e => updateFilter(f.id, { field: e.target.value })}
                                        placeholder="اسم الحقل"
                                        style={{
                                            background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                                            borderRadius: '6px', padding: '10px 14px', fontSize: 'var(--fs-md)',
                                            color: 'rgba(255,255,255,0.8)', outline: 'none',
                                        }}
                                    />
                                    <select
                                        value={f.operator}
                                        onChange={e => updateFilter(f.id, { operator: e.target.value as QueryFilter['operator'] })}
                                        style={{
                                            background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                                            borderRadius: '6px', padding: '7px 8px', fontSize: 'var(--fs-base)',
                                            color: 'rgba(255,255,255,0.7)', outline: 'none',
                                        }}
                                    >
                                        {Object.entries(operatorLabels).map(([val, label]) => (
                                            <option key={val} value={val}>{label}</option>
                                        ))}
                                    </select>
                                    <input
                                        value={String(f.value ?? '')}
                                        onChange={e => updateFilter(f.id, { value: e.target.value })}
                                        placeholder="القيمة"
                                        style={{
                                            background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                                            borderRadius: '6px', padding: '10px 14px', fontSize: 'var(--fs-md)',
                                            color: 'rgba(255,255,255,0.8)', outline: 'none',
                                        }}
                                    />
                                    <button onClick={() => removeFilter(f.id)} style={{
                                        width: '28px', height: '28px', borderRadius: '6px',
                                        background: 'none', border: 'none', cursor: 'pointer',
                                        color: 'rgba(255,100,100,0.5)', display: 'flex',
                                        alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {tab === 'ai' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', fontWeight: 600, marginBottom: '8px', display: 'block', letterSpacing: '0.5px' }}>
                                    AI SQL GENERATOR — اكتب طلبك بالعربية
                                </label>
                                <div style={{ display: 'flex', gap: '16px' }}>
                                    <input
                                        value={aiPrompt}
                                        onChange={e => setAiPrompt(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleAiGenerate()}
                                        placeholder="مثال: اعرض جميع المستخدمين النشطين مرتبين حسب تاريخ التسجيل"
                                        style={{
                                            flex: 1, background: 'rgba(255,255,255,0.04)',
                                            border: '1px solid var(--border-color)',
                                            borderRadius: 'var(--r-md)', padding: '14px 16px',
                                            fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.8)',
                                            outline: 'none',
                                        }}
                                    />
                                    <button
                                        onClick={handleAiGenerate}
                                        disabled={aiLoading}
                                        style={{
                                            display: 'flex', alignItems: 'center', gap: '6px',
                                            padding: '10px 18px', borderRadius: 'var(--r-md)',
                                            background: aiLoading ? 'rgba(108,92,231,0.1)' : 'linear-gradient(135deg, #6C5CE7, #5A4ED1)',
                                            border: 'none', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600,
                                            cursor: aiLoading ? 'wait' : 'pointer', flexShrink: 0,
                                        }}
                                    >
                                        <Sparkles size={16} />
                                        {aiLoading ? 'جارٍ...' : 'توليد'}
                                    </button>
                                </div>
                            </div>

                            {/* AI Result */}
                            {aiResult && (
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                        <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', fontWeight: 600, letterSpacing: '0.5px' }}>
                                            النتيجة — GENERATED SQL
                                        </label>
                                        <button onClick={useAiSql} style={{
                                            display: 'flex', alignItems: 'center', gap: '5px',
                                            padding: '5px 12px', borderRadius: '7px',
                                            background: 'rgba(81,207,102,0.12)', border: '1px solid rgba(81,207,102,0.2)',
                                            color: '#51CF66', fontSize: 'var(--fs-base)', fontWeight: 600, cursor: 'pointer',
                                        }}>
                                            <Play size={11} /> استخدم هذا الاستعلام
                                        </button>
                                    </div>
                                    <pre dir="ltr" style={{
                                        background: 'rgba(255,255,255,0.03)',
                                        border: '1px solid rgba(81,207,102,0.15)',
                                        borderRadius: 'var(--r-md)', padding: '14px',
                                        fontFamily: "'Fira Code', monospace",
                                        fontSize: 'var(--fs-lg)', color: '#A5D6FF',
                                        lineHeight: 1.7, overflow: 'auto',
                                        whiteSpace: 'pre-wrap',
                                    }}>
                                        {aiResult}
                                    </pre>
                                </div>
                            )}

                            {/* Tips */}
                            <div style={{
                                padding: '14px', borderRadius: 'var(--r-md)',
                                background: 'rgba(108,92,231,0.06)',
                                border: '1px solid rgba(108,92,231,0.12)',
                            }}>
                                <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.6)', lineHeight: 1.7 }}>
                                    {'💡'} <strong>نصائح:</strong> اكتب طلبك بوضوح. يمكنك طلب متغيرات ديناميكية مثل &quot;أعطني المستخدم حسب {'{{userId}}'}&quot; وستُدرج تلقائياً.
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
