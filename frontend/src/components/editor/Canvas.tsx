'use client';

import React, { useState, useRef, useCallback } from 'react';
import { useEditorStore } from '@/store/editor-store';
import { Block } from '@/types/blocks';
import { getBlockDef } from '@/lib/block-registry';
import { Trash2, Copy, Plus, GripVertical, Sparkles } from 'lucide-react';
import PreviewRenderer, { LiveBlock, buildBlockStyles } from './PreviewRenderer';
import AIBlockEditor from './AIBlockEditor';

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

export default function EditorCanvas() {
    const { project, currentPageId, selectedBlockId, selectBlock, removeBlock, addBlock, moveBlock, showPreview } = useEditorStore();
    const page = project?.pages.find(p => p.id === currentPageId);
    const sorted = page?.blocks ? [...page.blocks].sort((a, b) => a.order - b.order) : [];
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const dragItemRef = useRef<string | null>(null);
    const [insertIndex, setInsertIndex] = useState<number | null>(null);

    // ─── Preview Mode ───────────────────────────────────────
    if (showPreview) {
        return (
            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--background)' }}>
                <PreviewRenderer blocks={sorted} isEditor={true} />
            </div>
        );
    }

    // ─── Editor Mode ────────────────────────────────────────
    return (
        <div style={{ flex: 1, overflowY: 'auto', background: 'var(--background)', position: 'relative' }}>
            {/* Subtle grid pattern */}
            <div style={{
                position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0,
                backgroundImage: `
          linear-gradient(rgba(255,255,255,0.018) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.018) 1px, transparent 1px)
        `,
                backgroundSize: '32px 32px',
            }} />

            {/* Page title bar */}
            <div style={{
                position: 'sticky', top: 0, zIndex: 10,
                background: 'rgba(11,13,17,0.9)', backdropFilter: 'blur(12px)',
                borderBottom: '1px solid var(--border-color)',
                padding: '10px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>{page?.name || 'صفحة'}</span>
                    <span style={{
                        fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)',
                        background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '4px',
                    }}>{page?.path}</span>
                </div>
                <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.25)' }}>
                    {sorted.length} {sorted.length === 1 ? 'كتلة' : 'كتل'}
                </span>
            </div>

            {/* Canvas body */}
            <div style={{ padding: '32px 24px', position: 'relative', zIndex: 1 }}>
                {sorted.length === 0 ? (
                    <EmptyCanvas />
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <InlineInsert index={0} insertIndex={insertIndex} setInsertIndex={setInsertIndex} />
                        {sorted.map((block, index) => (
                            <React.Fragment key={block.id}>
                                <div
                                    onDragOver={e => { e.preventDefault(); setDragOverIndex(index); }}
                                    onDragLeave={() => setDragOverIndex(null)}
                                    onDrop={e => {
                                        e.preventDefault();
                                        setDragOverIndex(null);
                                        if (dragItemRef.current && dragItemRef.current !== block.id) {
                                            moveBlock(dragItemRef.current, index);
                                        }
                                        dragItemRef.current = null;
                                    }}
                                    style={{ position: 'relative' }}
                                >
                                    {dragOverIndex === index && (
                                        <div style={{
                                            position: 'absolute', top: '-7px', left: 0, right: 0,
                                            height: '3px', borderRadius: '2px',
                                            background: 'linear-gradient(90deg, #6C5CE7, #00B4D8)',
                                            boxShadow: '0 0 10px rgba(108,92,231,0.5)',
                                        }} />
                                    )}
                                    <CanvasBlock
                                        block={block}
                                        isSelected={block.id === selectedBlockId}
                                        onSelect={() => selectBlock(block.id)}
                                        onRemove={() => removeBlock(block.id)}
                                        onDragStart={() => { dragItemRef.current = block.id; }}
                                    />
                                </div>
                                <InlineInsert index={index + 1} insertIndex={insertIndex} setInsertIndex={setInsertIndex} />
                            </React.Fragment>
                        ))}

                        {/* Add more button */}
                        <button
                            onClick={() => addBlock('hero')}
                            style={{
                                width: '100%', padding: '16px',
                                border: '2px dashed rgba(255,255,255,0.08)',
                                borderRadius: 'var(--r-xl)',
                                background: 'transparent',
                                color: 'rgba(255,255,255,0.25)',
                                fontSize: 'var(--fs-lg)', cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                                transition: 'all var(--t-base)',
                            }}
                            onMouseEnter={e => {
                                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,92,231,0.35)';
                                (e.currentTarget as HTMLElement).style.color = 'rgba(108,92,231,0.8)';
                                (e.currentTarget as HTMLElement).style.background = 'rgba(108,92,231,0.04)';
                            }}
                            onMouseLeave={e => {
                                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)';
                                (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.25)';
                                (e.currentTarget as HTMLElement).style.background = 'transparent';
                            }}
                        >
                            <Plus size={18} />
                            إضافة كتلة
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Empty state ─────────────────────────────────────────────
function EmptyCanvas() {
    const { addBlock } = useEditorStore();
    const quickBlocks = [
        { type: 'hero' as const, label: 'بطل الصفحة', emoji: '✨' },
        { type: 'navbar' as const, label: 'شريط تنقل', emoji: '≡' },
        { type: 'table' as const, label: 'جدول بيانات', emoji: '📋' },
        { type: 'form' as const, label: 'نموذج', emoji: '📝' },
        { type: 'login' as const, label: 'تسجيل دخول', emoji: '🔑' },
        { type: 'stats' as const, label: 'إحصائيات', emoji: '📈' },
    ];

    return (
        <div style={{ textAlign: 'center', padding: '80px 24px' }}>
            <div style={{
                width: '72px', height: '72px', borderRadius: '22px', margin: '0 auto 24px',
                background: 'linear-gradient(135deg, rgba(108,92,231,0.2), rgba(0,180,216,0.1))',
                border: '1px solid rgba(108,92,231,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '32px',
                boxShadow: '0 20px 60px rgba(108,92,231,0.15)',
            }}>🧩</div>
            <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'rgba(255,255,255,0.85)', marginBottom: '8px' }}>
                صفحة فارغة
            </h2>
            <p style={{ fontSize: 'var(--fs-lg)', color: 'var(--muted-fg)', marginBottom: '36px', maxWidth: '340px', margin: '0 auto 36px', lineHeight: 1.7 }}>
                أضف كتلاً من القائمة الجانبية أو اختر أحد القوالب السريعة:
            </p>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {quickBlocks.map(b => (
                    <button
                        key={b.type}
                        onClick={() => addBlock(b.type)}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '16px',
                            padding: '8px 16px', borderRadius: 'var(--r-md)',
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid var(--border-color)',
                            color: 'rgba(255,255,255,0.6)', fontSize: 'var(--fs-lg)',
                            cursor: 'pointer', transition: 'all var(--t-fast)',
                        }}
                        onMouseEnter={e => {
                            (e.currentTarget as HTMLElement).style.background = 'rgba(108,92,231,0.1)';
                            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,92,231,0.3)';
                            (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.9)';
                        }}
                        onMouseLeave={e => {
                            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)';
                            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)';
                            (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.6)';
                        }}
                    >
                        <span>{b.emoji}</span> {b.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

// ─── Inline Insert ────────────────────────────────────────────
function InlineInsert({ index, insertIndex, setInsertIndex }: { index: number; insertIndex: number | null; setInsertIndex: (i: number | null) => void }) {
    const { addBlock } = useEditorStore();
    const isActive = insertIndex === index;
    const [hover, setHover] = useState(false);

    const quickBlocks = [
        { type: 'hero' as const, label: 'بطل الصفحة', emoji: '✨' },
        { type: 'navbar' as const, label: 'شريط تنقل', emoji: '≡' },
        { type: 'table' as const, label: 'جدول بيانات', emoji: '📋' },
        { type: 'form' as const, label: 'نموذج', emoji: '📝' },
        { type: 'login' as const, label: 'تسجيل دخول', emoji: '🔑' },
        { type: 'stats' as const, label: 'إحصائيات', emoji: '📈' },
    ];

    if (isActive) {
        return (
            <div style={{ padding: '8px 0', display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center', animation: 'fadeIn 0.2s', margin: '4px 0' }}>
                <button
                    onClick={() => setInsertIndex(null)}
                    style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        width: '30px', height: '30px', borderRadius: '15px',
                        background: 'rgba(255,100,100,0.1)', color: '#FF6B6B',
                        border: '1px solid rgba(255,100,100,0.2)', cursor: 'pointer'
                    }}
                >
                    ✕
                </button>
                {quickBlocks.map(b => (
                    <button
                        key={b.type}
                        onClick={() => { addBlock(b.type, index); setInsertIndex(null); }}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '6px',
                            padding: '6px 12px', borderRadius: '15px',
                            background: 'rgba(108,92,231,0.1)', border: '1px solid rgba(108,92,231,0.2)',
                            color: 'var(--primary)', fontSize: 'var(--fs-md)', cursor: 'pointer', transition: 'all var(--t-fast)'
                        }}
                        onMouseEnter={e => {
                            (e.currentTarget as HTMLElement).style.background = 'rgba(108,92,231,0.2)';
                        }}
                        onMouseLeave={e => {
                            (e.currentTarget as HTMLElement).style.background = 'rgba(108,92,231,0.1)';
                        }}
                    >
                        <span>{b.emoji}</span> {b.label}
                    </button>
                ))}
            </div>
        );
    }

    return (
        <div
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            style={{
                height: '24px', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '-6px 0', zIndex: 10, opacity: hover ? 1 : 0, transition: 'opacity 0.15s'
            }}
        >
            <div style={{ position: 'absolute', left: 0, right: 0, height: '1px', borderTop: '2px dashed #6C5CE7', opacity: 0.5 }} />
            <button
                onClick={() => setInsertIndex(index)}
                style={{
                    position: 'relative', zIndex: 2,
                    width: '24px', height: '24px', borderRadius: 'var(--r-lg)',
                    background: '#6C5CE7', color: 'white',
                    border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', boxShadow: '0 2px 8px rgba(108,92,231,0.4)',
                    padding: 0
                }}
            >
                <Plus size={16} />
            </button>
        </div>
    );
}

// ─── Canvas Block ─────────────────────────────────────────────
function CanvasBlock({ block, isSelected, onSelect, onRemove, onDragStart }: {
    block: Block; isSelected: boolean; onSelect: () => void; onRemove: () => void; onDragStart: () => void;
}) {
    const [hovered, setHovered] = useState(false);
    const [showAI, setShowAI] = useState(false);

    return (
        <div
            draggable
            onDragStart={e => { onDragStart(); e.dataTransfer.effectAllowed = 'move'; }}
            onClick={onSelect}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                borderRadius: 'var(--r-xl)',
                border: `1px solid ${isSelected ? 'rgba(108,92,231,0.45)' : hovered ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.06)'}`,
                background: isSelected ? 'rgba(108,92,231,0.06)' : hovered ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.02)',
                boxShadow: isSelected ? '0 0 0 3px rgba(108,92,231,0.12), 0 8px 32px rgba(108,92,231,0.1)' : 'none',
                transition: 'all var(--t-fast)', cursor: 'pointer',
                overflow: 'visible',
                animation: 'fadeIn 0.2s ease-out',
                position: 'relative',
            }}
        >
            {/* Block label bar */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: '16px',
                padding: '8px 14px',
                background: isSelected ? 'rgba(108,92,231,0.08)' : 'rgba(255,255,255,0.02)',
                borderBottom: `1px solid ${isSelected ? 'rgba(108,92,231,0.15)' : 'rgba(255,255,255,0.04)'}`,
            }}>
                <GripVertical size={18} color="rgba(255,255,255,0.2)" style={{ cursor: 'grab' }} />
                <span style={{ fontSize: 'var(--fs-md)' }}>{getBlockEmoji(block.type)}</span>
                <span style={{ fontSize: 'var(--fs-base)', fontWeight: 500, color: 'rgba(255,255,255,0.45)', flex: 1 }}>{block.label}</span>

                {/* Action buttons */}
                <div style={{ display: 'flex', gap: '4px', opacity: isSelected || hovered ? 1 : 0, transition: 'opacity 0.15s' }}>
                    <ActionBtn onClick={e => { e.stopPropagation(); setShowAI(!showAI); }} color="rgba(108,92,231,0.5)" hoverColor="#8B7CF8">
                        <Sparkles size={16} />
                    </ActionBtn>
                    <ActionBtn onClick={e => { e.stopPropagation(); }} color="rgba(255,255,255,0.3)" hoverColor="rgba(255,255,255,0.7)">
                        <Copy size={16} />
                    </ActionBtn>
                    <ActionBtn onClick={e => { e.stopPropagation(); onRemove(); }} color="rgba(255,100,100,0.5)" hoverColor="#FF6B6B">
                        <Trash2 size={16} />
                    </ActionBtn>
                </div>
            </div>

            {/* Block preview */}
            <div style={{ padding: '0', width: '100%' }}>
                <div style={{ ...buildBlockStyles(block), position: 'relative', pointerEvents: 'none' }}>
                    <LiveBlock block={block} isEditor={true} />
                </div>
            </div>

            {/* AI Editor */}
            {showAI && isSelected && <AIBlockEditor block={block} onClose={() => setShowAI(false)} />}
        </div>
    );
}

function ActionBtn({ children, onClick, color, hoverColor }: {
    children: React.ReactNode; onClick: (e: React.MouseEvent) => void;
    color: string; hoverColor: string;
}) {
    const [hov, setHov] = useState(false);
    return (
        <button
            onClick={onClick}
            onMouseEnter={() => setHov(true)}
            onMouseLeave={() => setHov(false)}
            style={{
                width: '24px', height: '24px', borderRadius: '6px', border: 'none',
                background: hov ? 'rgba(255,255,255,0.08)' : 'transparent',
                color: hov ? hoverColor : color,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', transition: 'all var(--t-fast)',
            }}
        >
            {children}
        </button>
    );
}

// ─── Block Previews ─────────────────────────────────────────
function BlockPreview({ block }: { block: Block }) {
    const pre = (k: string, fallback: string) => (block.props[k] as string) || fallback;

    switch (block.type) {
        case 'hero':
            return (
                <div style={{ padding: '48px 20px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(108,92,231,0.08), rgba(0,180,216,0.05))', borderRadius: 'var(--r-md)' }}>
                    <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'rgba(255,255,255,0.9)', marginBottom: '8px' }}>{pre('title', 'عنوان رئيسي')}</h2>
                    <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.45)', marginBottom: '20px' }}>{pre('subtitle', 'وصف مختصر جذاب')}</p>
                    <div style={{ display: 'inline-flex', gap: '16px' }}>
                        <div style={{ padding: '8px 20px', background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)', borderRadius: 'var(--r-sm)', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600, boxShadow: '0 4px 14px rgba(108,92,231,0.35)' }}>
                            {pre('ctaText', 'ابدأ الآن')}
                        </div>
                        <div style={{ padding: '8px 20px', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 'var(--r-sm)', color: 'rgba(255,255,255,0.6)', fontSize: 'var(--fs-lg)' }}>
                            معرفة المزيد
                        </div>
                    </div>
                </div>
            );

        case 'sidebar-nav': {
            const project = useEditorStore.getState().project;
            const pages = project?.pages || [];
            const hiddenPages = (block.props.hiddenPages as string[]) || [];
            const visiblePages = pages.filter(pg => !hiddenPages.includes(pg.id));
            const baseLinks = visiblePages.length > 0
                ? visiblePages.map(p => ({ label: p.name, icon: p.icon || '📄' }))
                : [{ label: 'الرئيسية', icon: '🏠' }, { label: 'المشاريع', icon: '📁' }, { label: 'التقارير', icon: '📊' }];

            return (
                <div style={{ display: 'flex', minHeight: '180px', background: 'rgba(255,255,255,0.01)', borderRadius: 'var(--r-md)', border: '1px dashed rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                    <div style={{
                        width: '110px', borderLeft: '1px solid var(--border-color)',
                        padding: '16px 8px', display: 'flex', flexDirection: 'column', gap: '4px',
                        background: 'rgba(15,17,21,0.5)',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px', padding: '0 4px' }}>
                            <div style={{ width: '20px', height: '20px', borderRadius: '6px', background: '#6C5CE7', boxShadow: '0 2px 8px rgba(108,92,231,0.4)' }} />
                            <div style={{ height: '8px', width: '40px', background: 'rgba(255,255,255,0.2)', borderRadius: '4px' }} />
                        </div>
                        {baseLinks.slice(0, 5).map((item, i) => (
                            <div key={item.label} style={{
                                padding: '8px', borderRadius: '6px',
                                fontSize: 'var(--fs-base)', fontWeight: i === 0 ? 600 : 500,
                                color: i === 0 ? '#fff' : 'rgba(255,255,255,0.4)',
                                background: i === 0 ? 'rgba(255,255,255,0.06)' : 'transparent',
                                display: 'flex', alignItems: 'center', gap: '6px',
                                boxShadow: i === 0 ? 'inset 2px 0 0 0 #6C5CE7' : 'none'
                            }}>
                                <span style={{ opacity: i === 0 ? 1 : 0.5, fontSize: 'var(--fs-md)' }}>{item.icon}</span>
                                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            );
        }

        case 'navbar':
            return (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--r-md)', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', gap: '20px' }}>
                        {['الرئيسية', 'المنتجات', 'عن الشركة', 'تواصل'].map(l => (
                            <span key={l} style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.4)' }}>{l}</span>
                        ))}
                    </div>
                    <div style={{ padding: '6px 14px', background: 'rgba(108,92,231,0.2)', borderRadius: '6px', fontSize: 'var(--fs-md)', color: 'var(--primary)' }}>دخول</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '4px 10px', background: 'rgba(255,255,255,0.04)', borderRadius: 'var(--r-sm)' }}>
                        <div style={{ width: '26px', height: '26px', borderRadius: '6px', background: 'linear-gradient(135deg, #6C5CE7, #00B4D8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--fs-md)', color: 'white', fontWeight: 700 }}>ب</div>
                        <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>الشعار</span>
                    </div>
                </div>
            );

        case 'table':
            return (
                <div style={{ borderRadius: 'var(--r-md)', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr', background: 'rgba(255,255,255,0.04)', padding: '10px 14px', gap: '16px' }}>
                        {['الاسم', 'البريد الإلكتروني', 'الدور', 'الحالة'].map(h => (
                            <span key={h} style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'var(--muted-fg)', letterSpacing: '0.3px' }}>{h}</span>
                        ))}
                    </div>
                    {[
                        { name: 'أحمد محمد', email: 'ahmed@company.com', role: 'مدير', status: 'نشط', color: '#51CF66' },
                        { name: 'سارة أحمد', email: 'sara@company.com', role: 'مطور', status: 'نشط', color: '#51CF66' },
                        { name: 'خالد علي', email: 'khaled@company.com', role: 'مصمم', status: 'متوقف', color: '#FF9F43' },
                    ].map((row, i) => (
                        <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr', padding: '10px 14px', gap: '16px', borderTop: '1px solid rgba(255,255,255,0.04)', alignItems: 'center' }}>
                            <span style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.75)', fontWeight: 500 }}>{row.name}</span>
                            <span style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.4)' }}>{row.email}</span>
                            <span style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.4)' }}>{row.role}</span>
                            <span style={{ fontSize: 'var(--fs-base)', padding: '2px 8px', borderRadius: 'var(--r-2xl)', background: `${row.color}18`, color: row.color, textAlign: 'center' }}>{row.status}</span>
                        </div>
                    ))}
                </div>
            );

        case 'form':
            return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '400px' }}>
                    {[{ label: 'الاسم الكامل', ph: 'أدخل اسمك...' }, { label: 'البريد الإلكتروني', ph: 'example@email.com' }].map(f => (
                        <div key={f.label}>
                            <label style={{ display: 'block', fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.6)', marginBottom: '6px', fontWeight: 500 }}>{f.label}</label>
                            <div style={{ padding: '9px 12px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.25)' }}>{f.ph}</div>
                        </div>
                    ))}
                    <div style={{ padding: '10px', background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)', borderRadius: 'var(--r-sm)', textAlign: 'center', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600, boxShadow: '0 4px 14px rgba(108,92,231,0.3)' }}>
                        {pre('submitLabel', 'إرسال')}
                    </div>
                </div>
            );

        case 'stats':
            return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                    {[
                        { label: 'المستخدمين', value: '12,450', change: '+12%', color: '#6C5CE7' },
                        { label: 'الطلبات', value: '3,821', change: '+5%', color: '#00B4D8' },
                        { label: 'الإيرادات', value: '84,290', change: '+18%', color: '#51CF66' },
                    ].map(s => (
                        <div key={s.label} style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--r-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                            <p style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', marginBottom: '8px' }}>{s.label}</p>
                            <p style={{ fontSize: '20px', fontWeight: 700, color: 'rgba(255,255,255,0.9)', marginBottom: '4px' }}>{s.value}</p>
                            <p style={{ fontSize: 'var(--fs-base)', color: s.color }}>{s.change}</p>
                        </div>
                    ))}
                </div>
            );

        case 'chart':
            return (
                <div style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--r-md)' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '80px', padding: '0 4px' }}>
                        {[40, 65, 45, 80, 55, 70, 50, 85, 60, 75].map((h, i) => (
                            <div key={i} style={{ flex: 1, height: `${h}%`, background: `linear-gradient(to top, #6C5CE7, rgba(108,92,231,0.3))`, borderRadius: '4px 4px 0 0' }} />
                        ))}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
                        {['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو'].map(m => (
                            <span key={m} style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.25)' }}>{m}</span>
                        ))}
                    </div>
                </div>
            );

        case 'list-details':
            return (
                <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '20px', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--r-lg)' }}>
                    <div style={{ width: '100%', height: '150px', background: 'rgba(255,255,255,0.05)', borderRadius: 'var(--r-md)' }} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <h3 style={{ fontSize: 'var(--fs-xl)', fontWeight: 600, color: 'white' }}>تفاصيل العنصر</h3>
                        <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>وصف تفصيلي للعنصر مع كافة البيانات الديناميكية المرتبطة به. يمكن أن يحتوي على عدة حقول مختلفة بناءً على مصدر البيانات (Airtable, PostgreSQL).</p>
                        <div style={{ display: 'flex', gap: '16px', marginTop: 'auto' }}>
                            <span style={{ fontSize: 'var(--fs-base)', padding: '4px 10px', background: 'rgba(108,92,231,0.15)', color: 'var(--primary)', borderRadius: '6px' }}>تصنيف 1</span>
                            <span style={{ fontSize: 'var(--fs-base)', padding: '4px 10px', background: 'rgba(0,180,216,0.15)', color: '#00B4D8', borderRadius: '6px' }}>نشط</span>
                        </div>
                    </div>
                </div>
            );

        case 'gallery':
            return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                    {[1, 2, 3, 4, 5, 6].map(i => (
                        <div key={i} style={{ aspectRatio: '1', background: 'rgba(255,255,255,0.04)', borderRadius: 'var(--r-sm)', border: '1px solid var(--border-color)' }} />
                    ))}
                </div>
            );

        case 'faq':
            return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {[
                        { q: 'كيف يمكنني البدء في استخدام المنصة؟', a: 'يمكنك البدء بإنشاء حساب جديد والبدء في بناء تطبيقك فوراً.' },
                        { q: 'هل تدعم المنصة اللغة العربية؟', a: 'نعم، المنصة مبنية لدعم اللغة العربية من اليمين إلى اليسار (RTL) بشكل كامل.' }
                    ].map((item, i) => (
                        <div key={i} style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--r-md)', border: '1px solid var(--border-color)' }}>
                            <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'white', marginBottom: '8px' }}>{item.q}</p>
                            <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.4)', lineHeight: 1.5 }}>{item.a}</p>
                        </div>
                    ))}
                </div>
            );

        case 'testimonials':
            return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                    {[1, 2].map(i => (
                        <div key={i} style={{ padding: '20px', background: 'linear-gradient(135deg, rgba(255,255,255,0.03), transparent)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-color)' }}>
                            <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.7)', fontStyle: 'italic', marginBottom: '16px', lineHeight: 1.6 }}>"هذه المنصة ساعدتنا في توفير الكثير من الوقت في بناء أدواتنا الداخلية. سهلة جداً وسريعة."</p>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }} />
                                <div>
                                    <p style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'white' }}>أحمد محمد</p>
                                    <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)' }}>المدير التنفيذي</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            );

        case 'timeline':
            return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0', position: 'relative', paddingLeft: '20px' }}>
                    <div style={{ position: 'absolute', right: '11px', top: '10px', bottom: '10px', width: '2px', background: 'rgba(255,255,255,0.1)' }} />
                    {[
                        { title: 'إنشاء الحساب', desc: 'تم التسجيل بنجاح في المنصة.' },
                        { title: 'بناء التطبيق', desc: 'استخدام واجهة السحب والإفلات لإنشاء التطبيق.' },
                        { title: 'النشر', desc: 'تم إطلاق التطبيق داخلياً للموظفين.' }
                    ].map((item, i) => (
                        <div key={i} style={{ display: 'flex', gap: '16px', position: 'relative', paddingBottom: '24px' }}>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#6C5CE7', position: 'absolute', right: '6px', top: '4px', border: '3px solid #0B0D11' }} />
                            <div style={{ marginRight: '32px' }}>
                                <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'white', marginBottom: '4px' }}>{item.title}</p>
                                <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.4)' }}>{item.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            );

        case 'user-profile':
            return (
                <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', padding: '24px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-color)' }}>
                    <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(135deg, rgba(108,92,231,0.5), rgba(0,180,216,0.5))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', color: 'white', border: '2px solid rgba(255,255,255,0.1)' }}>👤</div>
                    <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: 'var(--fs-xl)', fontWeight: 600, color: 'white', marginBottom: '4px' }}>User Name</h3>
                        <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.4)', marginBottom: '16px' }}>user@example.com</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {[1, 2].map(i => (
                                <div key={i} style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                    <div style={{ width: '100px', height: '32px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px' }} />
                                    <div style={{ flex: 1, height: '32px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px' }} />
                                </div>
                            ))}
                            <div style={{ marginTop: '8px', padding: '8px 16px', background: '#6C5CE7', color: 'white', fontSize: 'var(--fs-md)', borderRadius: '6px', width: 'fit-content' }}>تحديث البيانات</div>
                        </div>
                    </div>
                </div>
            );

        case 'cta':
            return (
                <div style={{ padding: '40px 20px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(108,92,231,0.06), rgba(0,210,255,0.04))', borderRadius: 'var(--r-lg)', border: '1px solid rgba(108,92,231,0.1)' }}>
                    <h3 style={{ fontSize: '20px', fontWeight: 700, color: 'rgba(255,255,255,0.9)', marginBottom: '10px' }}>{pre('title', 'هل أنت جاهز للبدء؟')}</h3>
                    <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.45)', marginBottom: '24px', maxWidth: '460px', margin: '0 auto 24px', lineHeight: 1.7 }}>{pre('subtitle', 'انضم إلى آلاف المستخدمين الذين يبنون تطبيقاتهم بسهولة')}</p>
                    <div style={{ display: 'inline-flex', gap: '16px' }}>
                        <div style={{ padding: '10px 24px', background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)', borderRadius: 'var(--r-md)', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600, boxShadow: '0 4px 14px rgba(108,92,231,0.3)' }}>
                            {pre('primaryBtn', 'ابدأ مجاناً')}
                        </div>
                        <div style={{ padding: '10px 24px', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 'var(--r-md)', color: 'rgba(255,255,255,0.6)', fontSize: 'var(--fs-lg)' }}>
                            {pre('secondaryBtn', 'تعرف أكثر')}
                        </div>
                    </div>
                </div>
            );

        case 'contact':
            return (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', padding: '24px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border-color)' }}>
                    {/* Contact Form */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <h4 style={{ fontSize: '16px', fontWeight: 600, color: 'rgba(255,255,255,0.85)', marginBottom: '4px' }}>{pre('title', 'تواصل معنا')}</h4>
                        {['الاسم الكامل', 'البريد الإلكتروني', 'الرسالة'].map((f, i) => (
                            <div key={f}>
                                <div style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.4)', marginBottom: '5px' }}>{f}</div>
                                <div style={{ padding: '9px 12px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.2)', minHeight: i === 2 ? '60px' : 'auto' }}>{i === 2 ? 'اكتب رسالتك...' : ''}</div>
                            </div>
                        ))}
                        <div style={{ padding: '10px', background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)', borderRadius: 'var(--r-sm)', textAlign: 'center', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600 }}>إرسال</div>
                    </div>
                    {/* Contact Info */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', justifyContent: 'center' }}>
                        {[
                            { icon: '📧', label: 'البريد', value: pre('email', 'info@example.com') },
                            { icon: '📱', label: 'الهاتف', value: pre('phone', '+966 555 1234') },
                            { icon: '📍', label: 'العنوان', value: pre('address', 'الرياض، المملكة العربية السعودية') },
                        ].map(item => (
                            <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--r-md)', border: '1px solid var(--border-color)' }}>
                                <div style={{ width: '36px', height: '36px', borderRadius: 'var(--r-md)', background: 'rgba(108,92,231,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>{item.icon}</div>
                                <div>
                                    <div style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', marginBottom: '2px' }}>{item.label}</div>
                                    <div style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.7)' }}>{item.value}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            );

        case 'login':
            return (
                <div style={{ maxWidth: '360px', margin: '0 auto', padding: '24px' }}>
                    <h3 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'rgba(255,255,255,0.9)', textAlign: 'center', marginBottom: '20px' }}>تسجيل الدخول</h3>
                    {['البريد الإلكتروني', 'كلمة المرور'].map(l => (
                        <div key={l} style={{ marginBottom: '12px' }}>
                            <div style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.45)', marginBottom: '5px' }}>{l}</div>
                            <div style={{ padding: '10px 14px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', borderRadius: 'var(--r-sm)', height: '38px' }} />
                        </div>
                    ))}
                    <div style={{ marginTop: '4px', padding: '10px', background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)', borderRadius: 'var(--r-sm)', textAlign: 'center', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600 }}>دخول</div>
                </div>
            );

        case 'features':
            return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                    {[
                        { icon: '⚡', title: 'سريع', desc: 'أداء عالٍ ومحسّن' },
                        { icon: '🔒', title: 'آمن', desc: 'حماية متكاملة للبيانات' },
                        { icon: '🌐', title: 'مرن', desc: 'يتكيّف مع احتياجاتك' },
                    ].map(f => (
                        <div key={f.title} style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--r-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                            <div style={{ fontSize: 'var(--fs-2xl)', marginBottom: '8px' }}>{f.icon}</div>
                            <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.8)', marginBottom: '4px' }}>{f.title}</p>
                            <p style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', lineHeight: 1.5 }}>{f.desc}</p>
                        </div>
                    ))}
                </div>
            );

        case 'footer':
            return (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--r-md)', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.25)' }}>© 2026 شركتك. جميع الحقوق محفوظة.</div>
                    <div style={{ display: 'flex', gap: '16px' }}>
                        {['الرئيسية', 'عن الشركة', 'تواصل'].map(l => (
                            <span key={l} style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)' }}>{l}</span>
                        ))}
                    </div>
                </div>
            );

        case 'error-404':
            return (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                    <p style={{ fontSize: '64px', fontWeight: 800, background: 'linear-gradient(135deg, #6C5CE7, #00B4D8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1 }}>404</p>
                    <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.4)', marginTop: '12px' }}>{pre('message', 'الصفحة غير موجودة')}</p>
                </div>
            );

        default:
            return (
                <div style={{ textAlign: 'center', padding: '24px', color: 'rgba(255,255,255,0.2)', fontSize: 'var(--fs-lg)' }}>
                    معاينة {block.label}
                </div>
            );
    }
}
