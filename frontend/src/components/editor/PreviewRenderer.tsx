'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Block, BlockAction, BlockDataBinding } from '@/types/blocks';
import { AppTheme } from '@/types/project';
import { useEditorStore } from '@/store/editor-store';
import { useBlockData } from '@/hooks/useBlockData';
import { useToast } from './Toast';
import { useVirtualizer } from '@tanstack/react-virtual';
import { X, Edit2, Trash2, Eye, ArrowRight, Settings2, Check, Database, Zap, Link2, Mail, Phone, Globe, Calendar, Hash, User, Tag, Briefcase, Clock, ChevronLeft, ChevronRight, Share2, MoreHorizontal, Copy, ExternalLink } from 'lucide-react';

// ─── Block Context (For Master-Detail Relations) ────────────
export const BlockContext = React.createContext<{
    selectedRowId: string | null;
    setSelectedRowId: (id: string | null) => void;
    masterBlockId: string | null;
    setMasterBlockId: (id: string | null) => void;
}>({
    selectedRowId: null,
    setSelectedRowId: () => { },
    masterBlockId: null,
    setMasterBlockId: () => { },
});

// ─── Preview Renderer ───────────────────────────────────────
export default function PreviewRenderer({ blocks, isEditor = false }: { blocks: Block[], isEditor?: boolean }) {
    const project = useEditorStore(s => s.project);
    const theme = project?.theme;
    
    // Avoid Hydration Mismatch
    const [mounted, setMounted] = React.useState(false);
    React.useEffect(() => setMounted(true), []);

    // Master-Detail State
    const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
    const [masterBlockId, setMasterBlockId] = useState<string | null>(null);

    const contextValue = { selectedRowId, setSelectedRowId, masterBlockId, setMasterBlockId };

    const evaluateVisibility = (block: Block): boolean => {
        if (!mounted) return true; 
        if (block.visible === false) return false;

        if (block.visibility?.isEnabled && block.visibility.rules.length > 0) {
            const userStr = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
            const user = userStr ? JSON.parse(userStr) : null;

            let isMatch = block.visibility.matchAll ? true : false;
            for (const rule of block.visibility.rules) {
                let fieldValue: any = '';
                if (rule.field === 'user.role') fieldValue = user?.role || 'guest';
                if (rule.field === 'user.email') fieldValue = user?.email || '';

                let ruleMatches = false;
                switch (rule.operator) {
                    case 'equals': ruleMatches = fieldValue === rule.value; break;
                    case 'not_equals': ruleMatches = fieldValue !== rule.value; break;
                    case 'contains': ruleMatches = String(fieldValue).includes(rule.value); break;
                    default: ruleMatches = false;
                }

                if (block.visibility.matchAll) {
                    if (!ruleMatches) return false;
                } else {
                    if (ruleMatches) isMatch = true;
                }
            }
            return isMatch;
        }
        return true;
    };

    const sidebarBlock = blocks.find(b => b.type === 'sidebar-nav');
    const contentBlocks = blocks.filter(b => b.type !== 'sidebar-nav' && (isEditor || evaluateVisibility(b)));

    return (
        <BlockContext.Provider value={contextValue}>
            <div style={{
                display: 'flex',
                fontFamily: theme?.fontFamily ? `'${theme.fontFamily}', sans-serif` : "'IBM Plex Sans Arabic', sans-serif",
                direction: theme?.direction || 'rtl',
                minHeight: '100vh',
                backgroundColor: theme?.backgroundColor || '#0B0D11',
                alignItems: 'stretch',
            }}>
                {sidebarBlock && (isEditor || evaluateVisibility(sidebarBlock)) && (
                    <div style={{ position: 'sticky', top: 0, alignSelf: 'flex-start', height: '100vh', flexShrink: 0, overflowY: 'auto', zIndex: 100, borderLeft: '1px solid var(--border-color)' }}>
                        <LiveBlock block={sidebarBlock} theme={theme} isEditor={false} />
                    </div>
                )}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    {contentBlocks.map(block => (
                        <div key={block.id} style={buildBlockStyles(block)}>
                            <LiveBlock block={block} theme={theme} isEditor={isEditor} />
                        </div>
                    ))}
                </div>
            </div>
        </BlockContext.Provider>
    );
}

// Build inline styles from block settings
export function buildBlockStyles(block: Block): React.CSSProperties {
    const s = block.styles || {};
    
    const styles: React.CSSProperties = {
        padding: s.padding || undefined,
        margin: s.margin || undefined,
        maxWidth: s.maxWidth || undefined,
        minHeight: s.minHeight || undefined,
        
        backgroundColor: s.backgroundColor || undefined,
        backgroundImage: s.backgroundGradient || (s.backgroundImage ? `url(${s.backgroundImage})` : undefined),
        backgroundSize: s.backgroundSize || 'cover',
        opacity: s.opacity,
        
        borderRadius: s.borderRadius || undefined,
        borderColor: s.borderColor || undefined,
        borderWidth: s.borderWidth || undefined,
        borderStyle: s.borderStyle || 'none',
        
        textAlign: s.textAlign as any,
        fontSize: s.fontSize || undefined,
        fontWeight: s.fontWeight || undefined,
        color: s.color || undefined,
        lineHeight: s.lineHeight || undefined,
        letterSpacing: s.letterSpacing || undefined,
        
        position: 'relative',
        boxSizing: 'border-box',
        width: '100%'
    };

    if (s.shadow && s.shadow !== 'none') {
        const shadows = {
            sm: '0 1px 2px rgba(0,0,0,0.1)',
            md: '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06)',
            lg: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)',
            xl: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)'
        };
        styles.boxShadow = shadows[s.shadow as keyof typeof shadows];
    }

    return styles;
}

// ─── Events Logic ───────────────────────────────────────────
export function useBlockEvents(block: Block, isEditor: boolean) {
    const { toast } = useToast();
    const router = useRouter();
    const { setCurrentPage, showPreview, setRecordId } = useEditorStore();

    const executeAction = async (action?: BlockAction, payloadData?: any) => {
        if (!action) return;
        if (isEditor && !showPreview) {
            toast(`[Editor] Action: ${action.action}`, 'info');
            return;
        }

        try {
            switch (action.action) {
                case 'navigate': {
                    if (action.url) {
                        window.open(action.url, '_blank');
                    } else if (action.targetId) {
                        if (isEditor && showPreview) {
                            if (payloadData?.recordId) setRecordId(payloadData.recordId);
                            setCurrentPage(action.targetId);
                            return;
                        }
                        const url = new URL(window.location.href);
                        if (url.pathname.includes('/published/')) {
                            const parts = url.pathname.split('/');
                            parts[parts.length - 1] = action.targetId;
                            let targetPath = parts.join('/');
                            if (payloadData?.recordId) targetPath += `/${payloadData.recordId}`;
                            router.push(targetPath + url.search);
                        } else {
                            url.searchParams.set('pageId', action.targetId);
                            if (payloadData?.recordId) url.searchParams.set('recordId', payloadData.recordId);
                            router.push(url.pathname + url.search);
                        }
                    }
                    break;
                }
                case 'run_workflow': toast(`Workflow: ${action.targetId}`, 'info'); break;
                default: console.log('Action:', action);
            }
        } catch (err) { console.error(err); }
    };

    return { executeAction };
}

function TableBlockRenderer({ block, isEditor, primary, accent, radius }: any) {
    const p = (key: string, fallback: string = '') => block.props[key] as string || fallback;
    const pb = (key: string, fallback?: boolean) => block.props[key] === undefined ? fallback : block.props[key] as boolean;
    const pn = (key: string, fallback = 0) => (block.props[key] as number) ?? fallback;

    const { toast } = useToast();
    const { executeAction } = useBlockEvents(block, isEditor);
    const { selectedRowId, setSelectedRowId, setMasterBlockId } = React.useContext(BlockContext);
    const { data, columns: tableCols, loading, error, insertRow, updateRow, deleteRow, pkColumn } = useBlockData(block);
    
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [modal, setModal] = useState<{ mode: 'add' | 'edit'; row?: Record<string, unknown> } | null>(null);
    const [formValues, setFormValues] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    const pageSize = pn('pageSize', 10);
    const displayColumns = block.dataBinding?.visibleColumns?.length ? block.dataBinding.visibleColumns : (tableCols.length ? tableCols : ['الاسم', 'الحالة']);
    
    const filtered = data.filter(row => !search || displayColumns.some((c: string) => String(row[c] || '').toLowerCase().includes(search.toLowerCase())));
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

    const handleSave = async () => {
        setIsSaving(true);
        const ok = modal?.mode === 'add' ? await insertRow(formValues) : await updateRow(modal?.row?.[pkColumn || 'id'], formValues);
        if (ok) { 
            toast('تم الحفظ', 'success'); 
            setModal(null); 
            if (modal?.mode === 'add') executeAction(block.events?.onSubmit);
        }
        setIsSaving(false);
    };

    return (
        <section style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', gap: '16px' }}>
                {pb('showSearch', true) && <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث..." style={{ flex: 1, maxWidth: '300px', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', outline: 'none' }} />}
                {pb('showAddButton', true) && <button onClick={() => setModal({ mode: 'add' })} style={{ padding: '10px 20px', background: primary, borderRadius: radius, color: 'white', border: 'none', cursor: 'pointer', fontWeight: 600 }}>{p('addButtonLabel', '+ إضافة')}</button>}
            </div>

            <div style={{ border: '1px solid rgba(255,255,255,0.05)', borderRadius: radius, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
                    <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
                        <tr>
                            {displayColumns.map((c: string, idx: number) => <th key={c || idx} style={{ padding: '12px 16px', color: 'rgba(255,255,255,0.4)', fontSize: '12px', fontWeight: 600 }}>{(block.props.columnLabels as any)?.[c] || c}</th>)}
                            {pb('showActions', true) && <th style={{ padding: '12px 16px', color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>الإجراءات</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {paged.map((row, i) => (
                            <tr 
                                key={row[pkColumn || 'id'] || i} 
                                onClick={() => { 
                                    setSelectedRowId(String(row[pkColumn || 'id'])); 
                                    setMasterBlockId(block.id); 
                                    executeAction(block.events?.onRowClick, { recordId: row[pkColumn || 'id'] });
                                }} 
                                style={{ borderTop: '1px solid rgba(255,255,255,0.03)', background: selectedRowId === String(row[pkColumn || 'id']) ? 'rgba(108,92,231,0.05)' : 'transparent', cursor: 'pointer' }}
                            >
                                {displayColumns.map((c: string, idx: number) => <td key={c || idx} style={{ padding: '12px 16px', color: 'rgba(255,255,255,0.8)', fontSize: '14px' }}>{String(row[c] || '')}</td>)}
                                {pb('showActions', true) && (
                                    <td style={{ padding: '12px 16px' }}>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button onClick={(e) => { e.stopPropagation(); executeAction({ action: 'navigate', targetId: block.props.detailPageId as string }, { recordId: row[pkColumn || 'id'] }); }} style={{ background: 'none', border: 'none', color: accent, cursor: 'pointer' }}><Eye size={14}/></button>
                                            <button onClick={(e) => { e.stopPropagation(); setModal({ mode: 'edit', row }); }} style={{ background: 'none', border: 'none', color: primary, cursor: 'pointer' }}><Edit2 size={14}/></button>
                                        </div>
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
                
                {pb('showPagination', true) && totalPages > 1 && (
                    <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.01)' }}>
                        <button disabled={page === 1} onClick={() => setPage(page - 1)} style={{ background: 'none', border: 'none', color: page === 1 ? 'rgba(255,255,255,0.1)' : primary, cursor: page === 1 ? 'default' : 'pointer' }}><ChevronRight size={18}/></button>
                        <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)' }}>الصفحة {page} من {totalPages}</span>
                        <button disabled={page === totalPages} onClick={() => setPage(page + 1)} style={{ background: 'none', border: 'none', color: page === totalPages ? 'rgba(255,255,255,0.1)' : primary, cursor: page === totalPages ? 'default' : 'pointer' }}><ChevronLeft size={18}/></button>
                    </div>
                )}
            </div>
        </section>
    );
}

function FormBlockRenderer({ block, isEditor, primary, radius, textColor }: any) {
    const p = (k: string, fallback = '') => (block.props[k] as string) || fallback;
    const pb = (k: string, fallback = false) => block.props[k] === undefined ? fallback : (block.props[k] as boolean);
    const pn = (k: string, fallback = 0) => (block.props[k] as number) ?? fallback;

    const { toast } = useToast();
    const { insertRow } = useBlockData(block);
    const [formValues, setFormValues] = useState<Record<string, string>>({});
    const [submitting, setSubmitting] = useState(false);

    const fields = (block.props.fields as any[])?.length ? block.props.fields : [{ key: 'name', label: 'الاسم', type: 'text' }];

    const handleSubmit = async () => {
        setSubmitting(true);
        const ok = await insertRow(formValues);
        if (ok) { toast('تم الحفظ', 'success'); setFormValues({}); }
        setSubmitting(false);
    };

    return (
        <section style={{ width: '100%' }}>
            {pb('showTitle', true) && <h3 style={{ fontSize: '20px', fontWeight: 700, color: textColor, marginBottom: '20px' }}>{p('title', 'نموذج')}</h3>}
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${pn('gridCols', 1)}, 1fr)`, gap: '16px' }}>
                {fields.map((f: any, idx: number) => (
                    <div key={f.key || `field-${idx}`} style={{ gridColumn: `span ${f.colSpan || 1}` }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'rgba(255,255,255,0.5)', marginBottom: '6px' }}>{f.label}</label>
                        <input value={formValues[f.key] || ''} onChange={e => setFormValues({...formValues, [f.key]: e.target.value})} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: radius, color: 'white', outline: 'none' }} />
                    </div>
                ))}
            </div>
            <button onClick={handleSubmit} disabled={submitting} style={{ marginTop: '20px', padding: '12px 32px', background: primary, borderRadius: radius, color: 'white', border: 'none', cursor: 'pointer', fontWeight: 600, opacity: submitting ? 0.7 : 1 }}>{p('submitLabel', 'إرسال')}</button>
        </section>
    );
}

// ─── Live Block Renderer ────────────────────────────────────
export function LiveBlock({ block, theme, isEditor = false }: { block: Block; theme?: AppTheme; isEditor?: boolean }) {
    const p = (k: string, fallback = '') => (block.props[k] as string) || fallback;
    const pb = (k: string, fallback = false) => block.props[k] === undefined ? fallback : (block.props[k] as boolean);
    const pn = (k: string, fallback = 0) => (block.props[k] as number) ?? fallback;

    const primary = theme?.primaryColor || '#6C5CE7';
    const accent = theme?.accentColor || '#00B4D8';
    const textColor = theme?.textColor || 'rgba(255,255,255,0.9)';
    const bgColor = theme?.backgroundColor || '#0B0D11';
    const radius = theme?.borderRadius || '12px';

    const { executeAction } = useBlockEvents(block, isEditor);

    switch (block.type) {
        case 'sidebar-nav': return <SidebarNavLive block={block} primary={primary} bgColor={bgColor} textColor={textColor} radius={radius} isEditor={isEditor} />;
        
        case 'navbar': return (
            <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 32px', width: '100%', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ fontSize: '20px', fontWeight: 700, color: textColor }}>{p('brand', 'شعارك')}</div>
                <div style={{ display: 'flex', gap: '24px' }}>
                    {['الرئيسية', 'عن الشركة', 'تواصل'].map(l => <span key={l} style={{ color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontSize: '14px' }}>{l}</span>)}
                </div>
                {pb('showLogin', true) && <button style={{ padding: '8px 20px', background: primary, borderRadius: radius, color: 'white', border: 'none', cursor: 'pointer' }}>دخول</button>}
            </nav>
        );

        case 'hero': return (
            <section style={{ textAlign: p('align', 'center') as any, width: '100%' }}>
                <h1 style={{ fontSize: p('size') === 'large' ? '48px' : '32px', fontWeight: 800, color: textColor, marginBottom: '16px' }}>{p('title')}</h1>
                <p style={{ fontSize: '18px', color: 'rgba(255,255,255,0.6)', marginBottom: '32px', maxWidth: '700px', margin: p('align') === 'center' ? '0 auto 32px' : '0 0 32px' }}>{p('subtitle')}</p>
                <div style={{ display: 'flex', gap: '16px', justifyContent: p('align') === 'center' ? 'center' : 'flex-start' }}>
                    <button onClick={() => executeAction(block.events?.onClick)} style={{ padding: '12px 32px', background: primary, borderRadius: radius, color: 'white', border: 'none', cursor: 'pointer', fontWeight: 700 }}>{p('ctaText')}</button>
                    {pb('showSecondary', true) && <button style={{ padding: '12px 32px', background: 'rgba(255,255,255,0.05)', borderRadius: radius, color: 'white', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer' }}>{p('secondaryBtnText')}</button>}
                </div>
            </section>
        );

        case 'stats': {
            const stats = (block.props.items as any[]) || [];
            return (
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${pn('columns', 3)}, 1fr)`, gap: '20px', width: '100%' }}>
                    {stats.map((s, i) => (
                        <div key={i} style={{ padding: '24px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: radius, textAlign: 'center' }}>
                            <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.4)', marginBottom: '8px' }}>{s.label}</div>
                            <div style={{ fontSize: '28px', fontWeight: 800, color: 'white' }}>{s.value}</div>
                            {pb('showChange', true) && <div style={{ fontSize: '12px', color: primary, marginTop: '4px' }}>{s.change}</div>}
                        </div>
                    ))}
                </div>
            );
        }

        case 'features': {
            const features = (block.props.items as any[]) || [];
            return (
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${pn('columns', 3)}, 1fr)`, gap: '24px', width: '100%' }}>
                    {features.map((f, i) => (
                        <div key={i} style={{ padding: '24px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: radius, textAlign: 'center' }}>
                            <div style={{ fontSize: '32px', marginBottom: '16px' }}>{f.icon}</div>
                            <h4 style={{ fontSize: '18px', fontWeight: 700, color: 'white', marginBottom: '10px' }}>{f.title}</h4>
                            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>{f.description || f.desc}</p>
                        </div>
                    ))}
                </div>
            );
        }

        case 'table': return <TableBlockRenderer block={block} isEditor={isEditor} primary={primary} accent={accent} radius={radius} />;
        case 'form': return <FormBlockRenderer block={block} isEditor={isEditor} primary={primary} radius={radius} textColor={textColor} />;
        case 'list': return <ListBlockRenderer block={block} isEditor={isEditor} />;
        case 'list-details': return <ListDetailsBlockRenderer block={block} isEditor={isEditor} />;

        case 'chart': return (
            <div style={{ width: '100%', height: pn('height', 300), background: 'rgba(255,255,255,0.02)', borderRadius: radius, border: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'flex-end', padding: '20px', gap: '10px' }}>
                {[40, 70, 55, 90, 65].map((h, i) => <div key={i} style={{ flex: 1, height: `${h}%`, background: primary, borderRadius: '4px 4px 0 0' }} />)}
            </div>
        );

        case 'cta': return (
            <section style={{ textAlign: 'center', background: primary + '10', padding: '60px 40px', borderRadius: radius, border: `1px solid ${primary}20`, width: '100%' }}>
                <h2 style={{ fontSize: '32px', fontWeight: 800, color: 'white', marginBottom: '16px' }}>{p('title')}</h2>
                <p style={{ fontSize: '18px', color: 'rgba(255,255,255,0.6)', marginBottom: '32px' }}>{p('subtitle')}</p>
                <button onClick={() => executeAction(block.events?.onClick)} style={{ padding: '14px 40px', background: primary, borderRadius: radius, color: 'white', border: 'none', cursor: 'pointer', fontWeight: 700 }}>{p('primaryBtn', 'ابدأ الآن')}</button>
            </section>
        );

        case 'text': {
            const El = p('element', 'p') as any;
            return <El style={{ color: 'inherit', fontSize: 'inherit', fontWeight: 'inherit', lineHeight: '1.6', margin: 0 }}>{p('content')}</El>;
        }

        case 'image': return <img src={p('url')} alt={p('alt')} style={{ width: '100%', borderRadius: 'inherit', objectFit: p('fit', 'cover') as any }} />;

        case 'button': return (
            <button onClick={() => executeAction(block.events?.onClick)} style={{ 
                padding: '12px 32px', background: p('variant') === 'outline' ? 'transparent' : primary, 
                border: p('variant') === 'outline' ? `1px solid ${primary}` : 'none',
                color: p('variant') === 'outline' ? primary : 'white',
                borderRadius: radius, cursor: 'pointer', fontWeight: 600, width: p('width') === 'full' ? '100%' : 'auto'
            }}>{p('label')}</button>
        );

        case 'section-header': return (
            <div style={{ textAlign: p('align', 'center') as any, width: '100%' }}>
                <h2 style={{ fontSize: p('size') === 'large' ? '36px' : '24px', fontWeight: 800, color: 'white', marginBottom: '8px' }}>{p('title')}</h2>
                <p style={{ fontSize: '16px', color: 'rgba(255,255,255,0.4)' }}>{p('subtitle')}</p>
            </div>
        );

        default: return <div style={{ padding: '20px', textAlign: 'center', opacity: 0.3 }}>{block.labelAr || block.label}</div>;
    }
}

function SidebarNavLive({ block, primary, bgColor, textColor, radius, isEditor }: any) {
    const { project, currentPageId, setCurrentPage, showPreview } = useEditorStore();
    const [collapsed, setCollapsed] = useState(false);
    const pages = project?.pages || [];
    const brand = (block.props.brand as string) || 'تطبيقنا';
    const isCollapsible = block.props.collapsible !== false;
    
    const links = (block.props.links as string[]) || [];
    const visiblePages = links.length > 0 
        ? pages.filter(pg => links.includes(pg.id))
        : pages; // Fallback to all if none selected

    return (
        <div style={{ width: collapsed ? '80px' : '260px', height: '100%', background: bgColor, borderLeft: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', transition: 'width 0.3s' }}>
            <div style={{ padding: '24px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                {!collapsed && <span style={{ fontWeight: 700, color: textColor }}>{brand}</span>}
                {isCollapsible && <button onClick={() => setCollapsed(!collapsed)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer' }}>{collapsed ? '▶' : '◀'}</button>}
            </div>
            <div style={{ flex: 1, padding: '16px' }}>
                {visiblePages.map(pg => (
                    <div key={pg.id} onClick={() => setCurrentPage(pg.id)} style={{ padding: '12px', borderRadius: radius, background: currentPageId === pg.id ? primary + '20' : 'transparent', color: currentPageId === pg.id ? primary : 'rgba(255,255,255,0.5)', cursor: 'pointer', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span>📄</span>
                        {!collapsed && <span>{pg.name}</span>}
                    </div>
                ))}
            </div>
        </div>
    );
}

function ListBlockRenderer({ block, isEditor }: { block: Block; isEditor: boolean }) {
    const { data, columns, loading, pkColumn } = useBlockData(block);
    const { selectedRowId, setSelectedRowId, setMasterBlockId } = React.useContext(BlockContext);
    const { executeAction } = useBlockEvents(block, isEditor);
    
    const [search, setSearch] = useState('');
    const p = (key: string, fallback: string = '') => (block.props[key] as string) || fallback;
    const pb = (key: string, fallback = false) => block.props[key] === undefined ? fallback : (block.props[key] as boolean);
    const pa = (key: string, fallback: any[] = []) => (block.props[key] as any[]) ?? fallback;
    
    const mainFields = pa('mainFields');
    const layout = p('listLayout', 'grid'); // list or grid
    const cardLayout = p('cardLayout', 'vertical'); // horizontal or vertical

    const filtered = data.filter(row => !search || mainFields.some((f: any) => String(row[f.binding || f.key] || '').toLowerCase().includes(search.toLowerCase())));

    return (
        <div style={{ width: '100%' }}>
            {pb('showSearch', true) && (
                <input 
                    value={search} 
                    onChange={e => setSearch(e.target.value)} 
                    placeholder={p('searchPlaceholder', 'بحث...')} 
                    style={{ width: '100%', maxWidth: '300px', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', outline: 'none', marginBottom: '20px' }} 
                />
            )}
            
            <div style={{ 
                display: 'grid', 
                gridTemplateColumns: layout === 'grid' ? 'repeat(auto-fill, minmax(280px, 1fr))' : '1fr', 
                gap: '16px', 
                width: '100%' 
            }}>
                {filtered.map((item, i) => (
                    <div 
                        key={i} 
                        onClick={() => { setSelectedRowId(String(item[pkColumn || 'id'])); setMasterBlockId(block.id); }} 
                        style={{ 
                            padding: '20px', 
                            background: 'rgba(255,255,255,0.02)', 
                            border: '1px solid rgba(255,255,255,0.05)', 
                            borderRadius: '12px', 
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: cardLayout === 'horizontal' ? 'row' : 'column',
                            gap: '16px',
                            alignItems: cardLayout === 'horizontal' ? 'center' : 'stretch'
                        }}
                    >
                        <div style={{ flex: 1 }}>
                            {mainFields.map((f: any, idx: number) => (
                                <div key={f.key || `field-${idx}`} style={{ marginBottom: '8px' }}>
                                    {f.type === 'heading' ? <h4 style={{ margin: 0, color: 'white' }}>{String(item[f.binding || f.key] || '')}</h4> : <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)' }}>{String(item[f.binding || f.key] || '')}</div>}
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function ListDetailsBlockRenderer({ block, isEditor }: { block: Block; isEditor: boolean }) {
    const { currentRecordId } = useEditorStore();
    const { selectedRowId, masterBlockId } = React.useContext(BlockContext);
    const primary = useEditorStore(s => s.project?.theme?.primaryColor) || '#6C5CE7';

    const pa = (key: string, fallback: any[] = []) => (block.props[key] as any[]) ?? fallback;
    const recId = (block.dataBinding?.masterBlockId && masterBlockId === block.dataBinding.masterBlockId) ? selectedRowId : (selectedRowId || currentRecordId);

    const { data, loading, pkColumn } = useBlockData(block, { recordId: recId || undefined });
    const item = data.find(r => String(r[pkColumn || 'id']) === String(recId)) || data[0] || (isEditor ? { title: 'سجل تجريبي', description: 'بيانات افتراضية للمحرر' } : null);

    if (!item) return <div style={{ padding: '40px', textAlign: 'center', opacity: 0.3 }}>بانتظار اختيار سجل...</div>;

    const mainFields = pa('mainFields');
    const secondaryFields = pa('secondaryFields');

    return (
        <div style={{ width: '100%' }}>
            <div style={{ display: 'flex', gap: '32px', marginBottom: '40px', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '32px', borderRadius: '24px' }}>
                <div style={{ flex: 1 }}>
                    {mainFields.map((f: any, idx: number) => (
                        <div key={f.key || `main-${idx}`} style={{ marginBottom: '12px' }}>
                            {f.type === 'heading' ? <h1 style={{ fontSize: '32px', margin: 0, color: 'white' }}>{String(item[f.binding || f.key] || '')}</h1> : <p style={{ color: 'rgba(255,255,255,0.5)', margin: 0 }}>{String(item[f.binding || f.key] || '')}</p>}
                        </div>
                    ))}
                </div>
            </div>
            
            {secondaryFields.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
                    {secondaryFields.map((f: any, idx: number) => (
                        <div key={f.key || `sec-${idx}`} style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', marginBottom: '4px' }}>{f.label}</div>
                            <div style={{ color: 'white' }}>{String(item[f.binding || f.key] || '---')}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
