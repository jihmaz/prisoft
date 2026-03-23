'use client';

import React, { useState } from 'react';
import { useEditorStore } from '@/store/editor-store';
import { blockCategories } from '@/lib/block-registry';
import { BlockType, BlockRegistryEntry } from '@/types/blocks';
import {
    Search, Plus, FileText, Database, Workflow,
    Blocks, Home, Grid2x2, ChevronDown, ChevronUp, Trash2, Palette,
} from 'lucide-react';

// ─── Icon rendering using emoji fallbacks for reliability ───
const categoryIcons: Record<string, string> = {
    content: '✦', data: '📊', input: '📝', layout: '▦', auth: '🔐', navigation: '≡',
};

import { themePresets, ThemePreset } from '@/lib/themes';

export default function EditorSidebar() {
    const { sidebarTab, setSidebarTab, addBlock } = useEditorStore();

    const tabs = [
        { id: 'blocks' as const, icon: Blocks, label: 'الكتل' },
        { id: 'pages' as const, icon: FileText, label: 'الصفحات' },
        { id: 'data' as const, icon: Database, label: 'البيانات' },
        { id: 'workflows' as const, icon: Workflow, label: 'التدفقات' },
        { id: 'theme' as const, icon: Palette, label: 'السمة' },
    ];

    return (
        <aside className="animate-slide-in-right" style={{
            display: 'flex', height: '100%',
            borderLeft: '1px solid var(--border-color)',
        }}>
            {/* Icon rail */}
            <div style={{
                width: '52px', display: 'flex', flexDirection: 'column',
                alignItems: 'center', paddingTop: '12px', gap: '4px',
                background: 'var(--background)',
                borderLeft: '1px solid var(--border-color)',
            }}>
                {tabs.map(tab => {
                    const isActive = sidebarTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setSidebarTab(tab.id)}
                            title={tab.label}
                            style={{
                                width: '36px', height: '36px', borderRadius: 'var(--r-md)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                background: isActive ? 'rgba(108,92,231,0.18)' : 'transparent',
                                border: isActive ? '1px solid rgba(108,92,231,0.28)' : '1px solid transparent',
                                color: isActive ? '#8B7CF8' : 'rgba(255,255,255,0.28)',
                                cursor: 'pointer', transition: 'all var(--t-fast)',
                            }}
                            onMouseEnter={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.6)'; } }}
                            onMouseLeave={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.28)'; } }}
                        >
                            <tab.icon size={18} />
                        </button>
                    );
                })}
            </div>

            {/* Panel */}
            <div style={{
                width: '240px',
                background: 'var(--card)',
                overflowY: 'auto',
                overflowX: 'hidden',
            }}>
                {sidebarTab === 'blocks' && <BlocksPanel onAdd={addBlock} />}
                {sidebarTab === 'pages' && <PagesPanel />}
                {sidebarTab === 'data' && <DataPanel />}
                {sidebarTab === 'workflows' && <WorkflowsPanel />}
                {sidebarTab === 'theme' && <ThemePanel />}
            </div>
        </aside>
    );
}

// ─── Blocks Panel ───────────────────────────────────────────
function BlocksPanel({ onAdd }: { onAdd: (t: BlockType) => void }) {
    const [q, setQ] = useState('');
    const [expanded, setExpanded] = useState<string>('content');

    const filtered = blockCategories.map(cat => ({
        ...cat,
        blocks: cat.blocks.filter(b =>
            !q || b.labelAr.includes(q) || b.label.toLowerCase().includes(q.toLowerCase())
        ),
    })).filter(c => c.blocks.length > 0);

    return (
        <div style={{ padding: '16px 16px' }}>
            <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--muted-fg)', marginBottom: '10px', letterSpacing: '0.5px' }}>BLOCKS</p>

            {/* Search */}
            <div style={{ position: 'relative', marginBottom: '14px' }}>
                <Search size={18} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)' }} />
                <input
                    type="text"
                    placeholder="ابحث..."
                    value={q}
                    onChange={e => setQ(e.target.value)}
                    style={{
                        width: '100%', background: 'rgba(255,255,255,0.04)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--r-sm)', padding: '9px 32px 9px 12px',
                        fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.8)',
                        outline: 'none', boxSizing: 'border-box',
                    }}
                />
            </div>

            {/* Categories */}
            {filtered.map(cat => (
                <div key={cat.id} style={{ marginBottom: '8px' }}>
                    <button
                        onClick={() => setExpanded(expanded === cat.id ? '' : cat.id)}
                        style={{
                            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '8px 8px', background: 'none', border: 'none',
                            cursor: 'pointer', marginBottom: '6px',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: 'var(--fs-md)' }}>{categoryIcons[cat.id]}</span>
                            <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.3px' }}>
                                {cat.labelAr.toUpperCase()}
                            </span>
                        </div>
                        {expanded === cat.id
                            ? <ChevronUp size={16} color="rgba(255,255,255,0.25)" />
                            : <ChevronDown size={16} color="rgba(255,255,255,0.25)" />
                        }
                    </button>

                    {expanded === cat.id && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                            {cat.blocks.map(b => <BlockCard key={b.type} block={b} onAdd={onAdd} />)}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

function BlockCard({ block, onAdd }: { block: BlockRegistryEntry; onAdd: (t: BlockType) => void }) {
    const [hovered, setHovered] = useState(false);
    return (
        <button
            onClick={() => onAdd(block.type)}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
                padding: '12px 12px', borderRadius: 'var(--r-md)',
                background: hovered ? 'rgba(108,92,231,0.1)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${hovered ? 'rgba(108,92,231,0.25)' : 'rgba(255,255,255,0.05)'}`,
                cursor: 'pointer', transition: 'all var(--t-fast)', textAlign: 'center',
            }}
        >
            <div style={{
                width: '32px', height: '32px', borderRadius: 'var(--r-sm)',
                background: hovered ? 'rgba(108,92,231,0.15)' : 'rgba(255,255,255,0.05)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '16px', transition: 'all var(--t-fast)',
            }}>
                {getBlockEmoji(block.type)}
            </div>
            <span style={{ fontSize: 'var(--fs-md)', color: hovered ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.4)', lineHeight: 1.3, transition: 'color 0.15s' }}>
                {block.labelAr}
            </span>
        </button>
    );
}

function getBlockEmoji(type: string): string {
    const map: Record<string, string> = {
        table: '📋', list: '📃', 'list-details': '📄', chart: '📊', kanban: '🗂️', calendar: '📅', stats: '📈',
        form: '📝',
        hero: '✨', cta: '📢', features: '🏅', pricing: '💰', gallery: '🖼️',
        faq: '❓', testimonials: '💬', timeline: '⏳', contact: '📬',
        container: '□', split: '⊟', tabs: '⊞', modal: '⧉',
        login: '🔑', signup: '👤', 'forgot-password': '🔓', 'user-profile': '👤', 'error-404': '🚫', 'access-denied': '⛔',
        navbar: '≡', footer: '⊻', 'sidebar-nav': '◧',
    };
    return map[type] || '◈';
}

// ─── Pages Panel ────────────────────────────────────────────
function PagesPanel() {
    const { project, currentPageId, setCurrentPage, addPage } = useEditorStore();
    const [adding, setAdding] = useState(false);
    const [name, setName] = useState('');

    const handleAdd = () => {
        if (name.trim()) {
            addPage(name.trim(), `/${name.trim().replace(/\s+/g, '-')}`);
            setName(''); setAdding(false);
        }
    };

    return (
        <div style={{ padding: '16px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--muted-fg)', letterSpacing: '0.5px' }}>PAGES</p>
                <button
                    onClick={() => setAdding(true)}
                    style={{
                        width: '24px', height: '24px', borderRadius: '6px',
                        background: 'rgba(108,92,231,0.15)', border: '1px solid rgba(108,92,231,0.25)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', color: 'var(--primary)',
                    }}
                >
                    <Plus size={16} />
                </button>
            </div>

            {adding && (
                <input
                    autoFocus
                    type="text"
                    placeholder="اسم الصفحة..."
                    value={name}
                    onChange={e => setName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAdd()}
                    onBlur={() => { if (!name.trim()) setAdding(false); }}
                    style={{
                        width: '100%', marginBottom: '10px', boxSizing: 'border-box',
                        background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(108,92,231,0.35)',
                        borderRadius: 'var(--r-sm)', padding: '9px 12px', fontSize: 'var(--fs-md)',
                        color: 'rgba(255,255,255,0.8)', outline: 'none',
                    }}
                />
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {project?.pages.map(page => {
                    const isActive = page.id === currentPageId;
                    return (
                        <button
                            key={page.id}
                            onClick={() => setCurrentPage(page.id)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '16px',
                                padding: '10px 14px', borderRadius: 'var(--r-sm)', width: '100%',
                                background: isActive ? 'rgba(108,92,231,0.12)' : 'transparent',
                                border: isActive ? '1px solid rgba(108,92,231,0.2)' : '1px solid transparent',
                                color: isActive ? '#8B7CF8' : 'rgba(255,255,255,0.45)',
                                fontSize: 'var(--fs-md)', cursor: 'pointer', textAlign: 'right',
                                transition: 'all var(--t-fast)',
                            }}
                        >
                            {page.isHomePage ? <Home size={18} /> : <FileText size={18} />}
                            <span style={{ flex: 1 }}>{page.name}</span>
                            {page.isHomePage && (
                                <span style={{ fontSize: 'var(--fs-md)', background: 'rgba(108,92,231,0.2)', color: 'var(--primary)', padding: '2px 6px', borderRadius: '4px' }}>رئيسية</span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Workflows Panel ────────────────────────────────────────
function WorkflowsPanel() {
    const { project, setEditingWorkflow, removeWorkflow } = useEditorStore();
    const workflows = project?.workflows || [];

    return (
        <div style={{ padding: '16px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--muted-fg)', letterSpacing: '0.5px' }}>WORKFLOWS — التدفقات</p>
                <button
                    onClick={() => setEditingWorkflow('new')}
                    style={{
                        width: '24px', height: '24px', borderRadius: '6px',
                        background: 'rgba(255,159,67,0.15)', border: '1px solid rgba(255,159,67,0.25)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', color: '#FF9F43',
                    }}
                >
                    <Plus size={16} />
                </button>
            </div>

            {workflows.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(255,255,255,0.2)' }}>
                    <div style={{ fontSize: '28px', marginBottom: '10px' }}>⚡</div>
                    <p style={{ fontSize: 'var(--fs-md)', marginBottom: '4px', color: 'rgba(255,255,255,0.4)' }}>لا توجد تدفقات</p>
                    <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.2)', lineHeight: 1.5 }}>أنشئ تدفقاً لأتمتة العمليات</p>
                    <button
                        onClick={() => setEditingWorkflow('new')}
                        style={{
                            marginTop: '12px', padding: '9px 16px', borderRadius: 'var(--r-sm)',
                            background: 'rgba(255,159,67,0.15)', border: '1px solid rgba(255,159,67,0.25)',
                            color: '#FF9F43', fontSize: 'var(--fs-md)', fontWeight: 600, cursor: 'pointer',
                        }}
                    >
                        <Plus size={16} style={{ display: 'inline', marginLeft: '4px' }} />
                        تدفق جديد
                    </button>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {workflows.map(w => (
                        <div
                            key={w.id}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '16px',
                                padding: '10px 14px', borderRadius: 'var(--r-sm)',
                                background: 'rgba(255,255,255,0.03)',
                                border: '1px solid var(--border-color)',
                                cursor: 'pointer', transition: 'all var(--t-fast)',
                            }}
                            onClick={() => setEditingWorkflow(w.id)}
                        >
                            <div style={{
                                width: '8px', height: '8px', borderRadius: '50%',
                                background: w.active ? '#51CF66' : 'rgba(255,255,255,0.15)',
                                flexShrink: 0,
                            }} />
                            <div style={{ flex: 1, overflow: 'hidden' }}>
                                <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.7)', fontWeight: 500 }}>{w.name}</p>
                                <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.25)' }}>
                                    {w.steps.length} خطوات • {w.trigger.type === 'form_submit' ? '📝 نموذج' : w.trigger.type === 'schedule' ? '⏰ جدول' : '⚡ حدث'}
                                </p>
                            </div>
                            <button
                                onClick={e => { e.stopPropagation(); removeWorkflow(w.id); }}
                                style={{
                                    width: '24px', height: '24px', borderRadius: '4px',
                                    background: 'none', border: 'none', cursor: 'pointer',
                                    color: 'rgba(255,100,100,0.4)', display: 'flex',
                                    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                }}
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── Data Panel ─────────────────────────────────────────────
function DataPanel() {
    const { project, setEditingQuery, removeQuery } = useEditorStore();
    const queries = project?.queries || [];

    return (
        <div style={{ padding: '16px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--muted-fg)', letterSpacing: '0.5px' }}>QUERIES — الاستعلامات</p>
                <button
                    onClick={() => setEditingQuery('new')}
                    style={{
                        width: '24px', height: '24px', borderRadius: '6px',
                        background: 'rgba(108,92,231,0.15)', border: '1px solid rgba(108,92,231,0.25)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', color: 'var(--primary)',
                    }}
                >
                    <Plus size={16} />
                </button>
            </div>

            {queries.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(255,255,255,0.2)' }}>
                    <div style={{ fontSize: '28px', marginBottom: '10px' }}>🗄️</div>
                    <p style={{ fontSize: 'var(--fs-md)', marginBottom: '4px', color: 'rgba(255,255,255,0.4)' }}>لا توجد استعلامات</p>
                    <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.2)', lineHeight: 1.5 }}>أنشئ استعلام SQL لجلب البيانات</p>
                    <button
                        onClick={() => setEditingQuery('new')}
                        style={{
                            marginTop: '12px', padding: '9px 16px', borderRadius: 'var(--r-sm)',
                            background: 'rgba(108,92,231,0.15)', border: '1px solid rgba(108,92,231,0.25)',
                            color: 'var(--primary)', fontSize: 'var(--fs-md)', fontWeight: 600, cursor: 'pointer',
                        }}
                    >
                        <Plus size={16} style={{ display: 'inline', marginLeft: '4px' }} />
                        استعلام جديد
                    </button>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {queries.map(q => (
                        <div
                            key={q.id}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '16px',
                                padding: '10px 14px', borderRadius: 'var(--r-sm)',
                                background: 'rgba(255,255,255,0.03)',
                                border: '1px solid var(--border-color)',
                                cursor: 'pointer', transition: 'all var(--t-fast)',
                            }}
                            onClick={() => setEditingQuery(q.id)}
                        >
                            <div style={{
                                width: '24px', height: '24px', borderRadius: '6px',
                                background: 'rgba(0,180,216,0.12)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 'var(--fs-md)', color: '#00B4D8', flexShrink: 0,
                            }}>SQL</div>
                            <div style={{ flex: 1, overflow: 'hidden' }}>
                                <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.7)', fontWeight: 500 }}>{q.name}</p>
                                {q.sql && (
                                    <p style={{
                                        fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.2)',
                                        fontFamily: 'monospace', overflow: 'hidden',
                                        textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                    }}>{q.sql.slice(0, 40)}...</p>
                                )}
                            </div>
                            <button
                                onClick={e => { e.stopPropagation(); removeQuery(q.id); }}
                                style={{
                                    width: '24px', height: '24px', borderRadius: '4px',
                                    background: 'none', border: 'none', cursor: 'pointer',
                                    color: 'rgba(255,100,100,0.4)', display: 'flex',
                                    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                }}
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Data Sources Section */}
            <div style={{ marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px' }}>
                <DataSourcesSection />
            </div>
        </div>
    );
}

function DataSourcesSection() {
    const projectId = useEditorStore(s => s.project?.id);
    const setProjectDataSources = useEditorStore(s => s.setProjectDataSources);
    const [sources, setSources] = React.useState<{ id: string; name: string; status: string; type: string }[]>([]);
    const [showForm, setShowForm] = React.useState(false);
    const [form, setForm] = React.useState({ name: '', host: 'localhost', port: '5432', database: '', username: 'postgres', password: '' });
    const [testing, setTesting] = React.useState<string | null>(null);
    const [testResult, setTestResult] = React.useState<{ id: string; ok: boolean; msg: string } | null>(null);

    const API = 'http://localhost:4000/api/datasources';
    const getToken = () => typeof window !== 'undefined' ? localStorage.getItem('prisoft_token') : '';

    const loadSources = React.useCallback(async () => {
        try {
            const res = await fetch(API, { headers: { Authorization: `Bearer ${getToken()}` } });
            const data = await res.json();
            const filtered = data.filter((d: any) => !d.projectId || d.projectId === projectId);
            setSources(filtered);
            setProjectDataSources(filtered);
        } catch { /* ignore */ }
    }, [projectId, setProjectDataSources]);

    React.useEffect(() => { loadSources(); }, [loadSources]);

    const addSource = async () => {
        try {
            const res = await fetch(API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
                body: JSON.stringify({ ...form, port: parseInt(form.port), type: 'postgresql', projectId }),
            });
            if (res.ok) { setShowForm(false); setForm({ name: '', host: 'localhost', port: '5432', database: '', username: 'postgres', password: '' }); loadSources(); }
        } catch { /* ignore */ }
    };

    const testSource = async (id: string) => {
        setTesting(id); setTestResult(null);
        try {
            const res = await fetch(`${API}/${id}/test`, { method: 'POST', headers: { Authorization: `Bearer ${getToken()}` } });
            const data = await res.json();
            setTestResult({ id, ok: data.success, msg: data.success ? data.version : data.error });
            loadSources();
        } catch { setTestResult({ id, ok: false, msg: 'فشل الاتصال' }); }
        setTesting(null);
    };

    const removeSource = async (id: string) => {
        await fetch(`${API}/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${getToken()}` } });
        loadSources();
    };

    return (
        <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--muted-fg)', letterSpacing: '0.5px' }}>DATA SOURCES — مصادر البيانات</p>
                <button onClick={() => setShowForm(!showForm)} style={{
                    width: '24px', height: '24px', borderRadius: '6px',
                    background: 'rgba(81,207,102,0.15)', border: '1px solid rgba(81,207,102,0.25)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', color: '#51CF66',
                }}><Plus size={16} /></button>
            </div>

            {showForm && (
                <div style={{ padding: '10px', borderRadius: 'var(--r-sm)', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {[
                        { key: 'name', placeholder: 'اسم الاتصال', dir: 'rtl' },
                        { key: 'host', placeholder: 'Host', dir: 'ltr' },
                        { key: 'port', placeholder: 'Port', dir: 'ltr' },
                        { key: 'database', placeholder: 'Database', dir: 'ltr' },
                        { key: 'username', placeholder: 'Username', dir: 'ltr' },
                        { key: 'password', placeholder: 'Password', dir: 'ltr' },
                    ].map(f => (
                        <input key={f.key} value={form[f.key as keyof typeof form]} onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                            placeholder={f.placeholder} type={f.key === 'password' ? 'password' : 'text'}
                            style={{
                                width: '100%', boxSizing: 'border-box', padding: '10px 14px', borderRadius: '6px',
                                background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                                color: 'rgba(255,255,255,0.7)', fontSize: 'var(--fs-lg)', outline: 'none',
                                direction: f.dir as 'ltr' | 'rtl',
                            }} />
                    ))}
                    <button onClick={addSource} style={{
                        padding: '8px', borderRadius: '6px', fontSize: 'var(--fs-lg)', fontWeight: 600,
                        background: 'rgba(81,207,102,0.15)', border: '1px solid rgba(81,207,102,0.25)',
                        color: '#51CF66', cursor: 'pointer',
                    }}>إضافة مصدر بيانات</button>
                </div>
            )}

            {sources.length === 0 && !showForm && (
                <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.2)', textAlign: 'center', padding: '8px 0' }}>لا توجد مصادر بيانات</p>
            )}

            {sources.map(s => (
                <div key={s.id} style={{
                    display: 'flex', alignItems: 'center', gap: '16px',
                    padding: '9px 12px', borderRadius: 'var(--r-sm)', marginBottom: '4px',
                    background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)',
                }}>
                    <div style={{
                        width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0,
                        background: s.status === 'connected' ? '#51CF66' : s.status === 'error' ? '#FF6B6B' : 'rgba(255,255,255,0.15)',
                    }} />
                    <span style={{ flex: 1, fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.6)' }}>{s.name}</span>
                    <button onClick={() => testSource(s.id)} disabled={testing === s.id} style={{
                        fontSize: 'var(--fs-md)', padding: '4px 8px', borderRadius: '4px',
                        background: 'rgba(0,180,216,0.1)', border: '1px solid rgba(0,180,216,0.2)',
                        color: '#00B4D8', cursor: 'pointer',
                    }}>{testing === s.id ? '...' : 'اختبار'}</button>
                    <button onClick={() => removeSource(s.id)} style={{
                        width: '20px', height: '20px', borderRadius: '4px', background: 'none', border: 'none',
                        cursor: 'pointer', color: 'rgba(255,100,100,0.4)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}><Trash2 size={18} /></button>
                </div>
            ))}

            {testResult && (
                <div style={{
                    padding: '10px 14px', borderRadius: '6px', fontSize: 'var(--fs-md)', marginTop: '4px',
                    background: testResult.ok ? 'rgba(81,207,102,0.08)' : 'rgba(255,100,100,0.08)',
                    border: testResult.ok ? '1px solid rgba(81,207,102,0.15)' : '1px solid rgba(255,100,100,0.15)',
                    color: testResult.ok ? '#51CF66' : '#FF6B6B',
                }}>{testResult.ok ? `✓ ${testResult.msg}` : `✗ ${testResult.msg}`}</div>
            )}
        </>
    );
}

function EmptyPanel({ icon, title, desc, color }: { icon: string; title: string; desc: string; color: string }) {
    return (
        <div style={{ padding: '16px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', textAlign: 'center', gap: '16px' }}>
            <div style={{ fontSize: '32px', marginBottom: '4px' }}>{icon}</div>
            <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.7)' }}>{title}</p>
            <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.3)', maxWidth: '180px', lineHeight: 1.6 }}>{desc}</p>
            <button style={{
                marginTop: '8px', padding: '9px 16px', borderRadius: 'var(--r-sm)',
                background: `${color}18`, border: `1px solid ${color}30`,
                color: color, fontSize: 'var(--fs-md)', fontWeight: 600, cursor: 'pointer',
            }}>
                <Plus size={16} style={{ display: 'inline', marginLeft: '4px' }} />
                إضافة
            </button>
        </div>
    );
}

// ─── Theme Panel ────────────────────────────────────────────
function ThemePanel() {
    const { project, setProject } = useEditorStore();
    const currentThemeColor = project?.theme.primaryColor;

    if (!project) return null;

    const applyTheme = (preset: ThemePreset) => {
        setProject({ ...project, theme: preset.theme, updatedAt: new Date().toISOString() });
    };

    const updateTheme = (key: keyof ThemePreset['theme'], value: string) => {
        setProject({
            ...project,
            theme: { ...project.theme, [key]: value },
            updatedAt: new Date().toISOString()
        });
    };

    return (
        <div style={{ padding: '16px 16px' }}>
            <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--muted-fg)', marginBottom: '16px', letterSpacing: '0.5px' }}>THEME — السمة</p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '24px' }}>
                {themePresets.map(preset => {
                    const isActive = currentThemeColor === preset.theme.primaryColor;
                    return (
                        <button
                            key={preset.id}
                            onClick={() => applyTheme(preset)}
                            style={{
                                padding: '0', borderRadius: 'var(--r-md)', cursor: 'pointer',
                                border: isActive ? `2px solid ${preset.preview.accent}` : '2px solid rgba(255,255,255,0.06)',
                                background: 'transparent', overflow: 'hidden',
                                transition: 'all var(--t-base)', textAlign: 'left',
                            }}
                        >
                            {/* Preview swatch */}
                            <div style={{
                                height: '50px', background: preset.preview.bg,
                                padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px',
                            }}>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                    <div style={{ width: '12px', height: '4px', borderRadius: '2px', background: preset.preview.accent, opacity: 0.7 }} />
                                    <div style={{ width: '20px', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.08)' }} />
                                </div>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                    <div style={{ flex: 1, height: '16px', borderRadius: '4px', background: preset.preview.card }} />
                                </div>
                            </div>

                            {/* Label */}
                            <div style={{ padding: '6px 8px', background: preset.preview.card, textAlign: 'center' }}>
                                <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>{preset.nameAr}</p>
                            </div>
                        </button>
                    );
                })}
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'var(--muted-fg)' }}>تخصيص (CUSTOMIZE)</p>
                
                <div>
                    <label style={{ display: 'block', fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.6)', marginBottom: '6px' }}>اللون الأساسي (Primary)</label>
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                        <input 
                            type="color" 
                            value={project.theme.primaryColor} 
                            onChange={e => updateTheme('primaryColor', e.target.value)}
                            style={{ width: '32px', height: '32px', padding: 0, border: 'none', borderRadius: '6px', cursor: 'pointer', background: 'transparent' }} 
                        />
                        <input 
                            type="text" 
                            value={project.theme.primaryColor} 
                            onChange={e => updateTheme('primaryColor', e.target.value)}
                            style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 10px', color: 'rgba(255,255,255,0.8)', fontSize: 'var(--fs-lg)' }}
                        />
                    </div>
                </div>

                <div>
                    <label style={{ display: 'block', fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.6)', marginBottom: '6px' }}>لون الخلفية (Background)</label>
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                        <input 
                            type="color" 
                            value={project.theme.backgroundColor} 
                            onChange={e => updateTheme('backgroundColor', e.target.value)}
                            style={{ width: '32px', height: '32px', padding: 0, border: 'none', borderRadius: '6px', cursor: 'pointer', background: 'transparent' }} 
                        />
                        <input 
                            type="text" 
                            value={project.theme.backgroundColor} 
                            onChange={e => updateTheme('backgroundColor', e.target.value)}
                            style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 10px', color: 'rgba(255,255,255,0.8)', fontSize: 'var(--fs-lg)' }}
                        />
                    </div>
                </div>

                <div>
                    <label style={{ display: 'block', fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.6)', marginBottom: '6px' }}>انحناء الحواف (Border Radius)</label>
                    <select
                        value={project.theme.borderRadius}
                        onChange={e => updateTheme('borderRadius', e.target.value)}
                        style={{
                            width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                            borderRadius: '6px', padding: '10px 14px', color: 'rgba(255,255,255,0.8)', fontSize: 'var(--fs-lg)', outline: 'none'
                        }}
                    >
                        <option value="4px">حادة (4px)</option>
                        <option value="8px">متوسطة (8px)</option>
                        <option value="12px">ناعمة (12px)</option>
                        <option value="16px">دائرية جداً (16px)</option>
                        <option value="9999px">بيضاوي (Pill)</option>
                    </select>
                </div>
            </div>
        </div>
    );
}
