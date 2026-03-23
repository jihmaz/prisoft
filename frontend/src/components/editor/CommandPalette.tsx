'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
    Search, Home, Blocks, Database, Workflow, Palette,
    LayoutTemplate, Plus, FileText, Rocket, Settings,
    ArrowRight, Command, Hash,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────
type CmdItem = {
    id: string;
    label: string;
    sublabel?: string;
    icon: React.ElementType;
    color?: string;
    action: () => void;
    group: string;
};

// ─── Hook ────────────────────────────────────────────────────
export function useCommandPalette() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setOpen(prev => !prev);
            }
            if (e.key === 'Escape') setOpen(false);
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    return { open, setOpen };
}

// ─── Component ───────────────────────────────────────────────
interface CommandPaletteProps {
    open: boolean;
    onClose: () => void;
    onNavigate?: (section: string) => void;
}

export default function CommandPalette({ open, onClose, onNavigate }: CommandPaletteProps) {
    const [query, setQuery] = useState('');
    const [activeIdx, setActiveIdx] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();

    const items: CmdItem[] = [
        // Navigation
        { id: 'home', label: 'الرئيسية', sublabel: 'لوحة التحكم الرئيسية', icon: Home, color: 'var(--primary)', group: 'تنقل', action: () => { onNavigate?.('home'); onClose(); } },
        { id: 'projects', label: 'المشاريع', sublabel: 'عرض جميع المشاريع', icon: Blocks, color: '#6C5CE7', group: 'تنقل', action: () => { onNavigate?.('projects'); onClose(); } },
        { id: 'templates', label: 'القوالب', sublabel: 'قوالب جاهزة للاستخدام', icon: LayoutTemplate, color: '#00B4D8', group: 'تنقل', action: () => { onNavigate?.('templates'); onClose(); } },
        { id: 'data', label: 'البيانات', sublabel: 'مصادر البيانات والاستعلامات', icon: Database, color: '#51CF66', group: 'تنقل', action: () => { onNavigate?.('data'); onClose(); } },
        { id: 'workflows', label: 'التدفقات', sublabel: 'تدفقات العمل الآلية', icon: Workflow, color: '#FF9F43', group: 'تنقل', action: () => { onNavigate?.('workflows'); onClose(); } },
        { id: 'themes', label: 'السمات', sublabel: 'تخصيص المظهر', icon: Palette, color: '#FF6B6B', group: 'تنقل', action: () => { onNavigate?.('themes'); onClose(); } },
        // Actions
        { id: 'new-project', label: 'مشروع جديد', sublabel: 'فتح المحرر', icon: Plus, color: '#6C5CE7', group: 'إجراءات', action: () => { router.push('/editor'); onClose(); } },
        { id: 'editor', label: 'فتح المحرر', sublabel: 'محرر الصفحات والكتل', icon: Rocket, color: 'var(--primary)', group: 'إجراءات', action: () => { router.push('/editor'); onClose(); } },
        { id: 'settings', label: 'الإعدادات', icon: Settings, color: '#8892A6', group: 'إجراءات', action: () => { onNavigate?.('settings'); onClose(); } },
    ];

    const filtered = query
        ? items.filter(i =>
            i.label.includes(query) ||
            (i.sublabel?.includes(query)) ||
            i.group.includes(query)
        )
        : items;

    // Group items
    const groups = filtered.reduce<Record<string, CmdItem[]>>((acc, item) => {
        if (!acc[item.group]) acc[item.group] = [];
        acc[item.group].push(item);
        return acc;
    }, {});

    // Flat list for keyboard nav
    const flatList = filtered;

    const run = useCallback((item: CmdItem) => {
        item.action();
        setQuery('');
    }, []);

    useEffect(() => {
        if (open) {
            setQuery('');
            setActiveIdx(0);
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [open]);

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (!open) return;
            if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx(i => Math.min(i + 1, flatList.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx(i => Math.max(i - 1, 0)); }
            if (e.key === 'Enter' && flatList[activeIdx]) run(flatList[activeIdx]);
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [open, flatList, activeIdx, run]);

    if (!open) return null;

    let flatIdx = 0;

    return (
        <div className="cmd-overlay" onClick={onClose}>
            <div className="cmd-box" onClick={e => e.stopPropagation()}>
                {/* Search input */}
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '16px',
                    padding: '16px 20px',
                    borderBottom: '1px solid var(--border-color)',
                }}>
                    <Search size={18} color="rgba(255,255,255,0.3)" style={{ flexShrink: 0 }} />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={e => { setQuery(e.target.value); setActiveIdx(0); }}
                        placeholder="ابحث عن أي شيء..."
                        style={{
                            flex: 1, background: 'none', border: 'none', outline: 'none',
                            fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.9)',
                            fontFamily: 'inherit',
                        }}
                    />
                    <kbd style={{
                        padding: '3px 8px', borderRadius: '6px',
                        background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                        fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace',
                    }}>ESC</kbd>
                </div>

                {/* Results */}
                <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '8px' }}>
                    {Object.entries(groups).map(([group, groupItems]) => (
                        <div key={group} style={{ marginBottom: '4px' }}>
                            <p style={{
                                fontSize: 'var(--fs-base)', fontWeight: 700, color: 'rgba(255,255,255,0.25)',
                                letterSpacing: '1px', padding: '8px 12px 4px',
                            }}>{group.toUpperCase()}</p>
                            {groupItems.map(item => {
                                const idx = flatIdx++;
                                const isActive = activeIdx === idx;
                                return (
                                    <button
                                        key={item.id}
                                        onClick={() => run(item)}
                                        onMouseEnter={() => setActiveIdx(idx)}
                                        style={{
                                            display: 'flex', alignItems: 'center', gap: '16px',
                                            width: '100%', padding: '10px 14px', borderRadius: 'var(--r-md)',
                                            background: isActive ? 'rgba(108,92,231,0.12)' : 'transparent',
                                            border: 'none', cursor: 'pointer', textAlign: 'right',
                                            transition: 'background 0.1s',
                                        }}
                                    >
                                        <div style={{
                                            width: '34px', height: '34px', borderRadius: 'var(--r-md)', flexShrink: 0,
                                            background: `${item.color || '#8B7CF8'}18`,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        }}>
                                            <item.icon size={16} color={item.color || '#8B7CF8'} />
                                        </div>
                                        <div style={{ flex: 1, textAlign: 'right' }}>
                                            <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 500, color: 'rgba(255,255,255,0.85)' }}>{item.label}</p>
                                            {item.sublabel && (
                                                <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)' }}>{item.sublabel}</p>
                                            )}
                                        </div>
                                        {isActive && <ArrowRight size={16} color="rgba(108,92,231,0.6)" style={{ flexShrink: 0 }} />}
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                    {filtered.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '40px 20px', color: 'rgba(255,255,255,0.25)' }}>
                            <Hash size={28} style={{ margin: '0 auto 10px', display: 'block' }} />
                            <p style={{ fontSize: 'var(--fs-lg)' }}>لا توجد نتائج لـ "{query}"</p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div style={{
                    padding: '10px 16px',
                    borderTop: '1px solid rgba(255,255,255,0.05)',
                    display: 'flex', alignItems: 'center', gap: '14px',
                }}>
                    {[
                        { key: '↑↓', desc: 'تنقل' },
                        { key: '↵', desc: 'تنفيذ' },
                        { key: 'ESC', desc: 'إغلاق' },
                    ].map(h => (
                        <span key={h.key} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.2)' }}>
                            <kbd style={{ padding: '2px 6px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px', fontFamily: 'monospace', fontSize: 'var(--fs-base)' }}>{h.key}</kbd>
                            {h.desc}
                        </span>
                    ))}
                    <div style={{ marginRight: 'auto', display: 'flex', alignItems: 'center', gap: '4px', color: 'rgba(255,255,255,0.15)', fontSize: 'var(--fs-base)' }}>
                        <Command size={11} />
                        <span>K للفتح</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
