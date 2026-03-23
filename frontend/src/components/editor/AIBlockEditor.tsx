'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useEditorStore } from '@/store/editor-store';
import { Sparkles, Send, Loader2, X } from 'lucide-react';
import { Block } from '@/types/blocks';

interface Props {
    block: Block;
    onClose: () => void;
}

export default function AIBlockEditor({ block, onClose }: Props) {
    const { replaceBlockContent } = useEditorStore();
    const [prompt, setPrompt] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => { inputRef.current?.focus(); }, []);

    const handleSubmit = async () => {
        if (!prompt.trim() || loading) return;
        setLoading(true);
        setError('');
        setSuccess('');

        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('prisoft_token') : '';

            const res = await fetch('http://localhost:4000/api/ai/edit-block', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ block, prompt: prompt.trim() }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'فشل التعديل');
                setLoading(false);
                return;
            }

            if (data.success && data.block) {
                // Full replacement: AI returns the COMPLETE block, so we replace props/styles/label entirely
                replaceBlockContent(block.id, {
                    props: data.block.props || {},
                    styles: data.block.styles || block.styles || {},
                    label: data.block.label || block.label,
                });

                setSuccess('✓ تم التعديل');
                setPrompt('');
                setTimeout(() => setSuccess(''), 2000);
            } else {
                setError('لم يتم تلقي بيانات صحيحة');
            }
        } catch {
            setError('فشل الاتصال بالخادم');
        }
        setLoading(false);
    };

    const quickActions = getQuickActions(block.type);

    return (
        <div style={{
            position: 'absolute', bottom: '-58px', left: '50%', transform: 'translateX(-50%)',
            zIndex: 60, direction: 'rtl',
        }}>
            <div style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '6px', borderRadius: 'var(--r-xl)',
                background: 'rgba(12,14,20,0.95)', border: '1px solid rgba(108,92,231,0.3)',
                backdropFilter: 'blur(16px)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(108,92,231,0.1)',
                minWidth: '360px',
            }}>
                {/* AI icon */}
                <div style={{
                    width: '32px', height: '32px', borderRadius: 'var(--r-md)', flexShrink: 0,
                    background: loading ? 'rgba(108,92,231,0.3)' : 'linear-gradient(135deg, #6C5CE7, #00B4D8)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                    {loading ? <Loader2 size={16} color="white" style={{ animation: 'spin 1s linear infinite' }} /> : <Sparkles size={16} color="white" />}
                </div>

                {/* Input */}
                <input
                    ref={inputRef}
                    value={prompt}
                    onChange={e => setPrompt(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') handleSubmit(); if (e.key === 'Escape') onClose(); }}
                    placeholder="عدّل هذه الكتلة... (مثال: غيّر الألوان، أضف عمود)"
                    disabled={loading}
                    style={{
                        flex: 1, padding: '10px 14px', borderRadius: 'var(--r-sm)',
                        background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                        color: 'rgba(255,255,255,0.9)', fontSize: 'var(--fs-md)', outline: 'none',
                        direction: 'rtl', minWidth: '0',
                    }}
                />

                {/* Send */}
                <button onClick={handleSubmit} disabled={loading || !prompt.trim()} style={{
                    width: '32px', height: '32px', borderRadius: 'var(--r-sm)', flexShrink: 0,
                    background: prompt.trim() ? 'rgba(108,92,231,0.25)' : 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(108,92,231,0.2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: prompt.trim() ? 'pointer' : 'default',
                    color: prompt.trim() ? '#8B7CF8' : 'rgba(255,255,255,0.15)',
                }}>
                    <Send size={18} />
                </button>

                {/* Close */}
                <button onClick={onClose} style={{
                    width: '28px', height: '28px', borderRadius: '7px', flexShrink: 0,
                    background: 'none', border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'rgba(255,255,255,0.2)',
                }}>
                    <X size={16} />
                </button>
            </div>

            {/* Quick action chips */}
            {quickActions.length > 0 && !loading && !success && (
                <div style={{
                    display: 'flex', gap: '4px', marginTop: '6px', flexWrap: 'wrap',
                    justifyContent: 'center',
                }}>
                    {quickActions.map((action, i) => (
                        <button key={i} onClick={() => { setPrompt(action); inputRef.current?.focus(); }} style={{
                            padding: '4px 10px', borderRadius: 'var(--r-2xl)', fontSize: 'var(--fs-base)',
                            background: 'rgba(108,92,231,0.08)', border: '1px solid rgba(108,92,231,0.15)',
                            color: 'rgba(108,92,231,0.7)', cursor: 'pointer', whiteSpace: 'nowrap',
                        }}>
                            {action}
                        </button>
                    ))}
                </div>
            )}

            {/* Feedback */}
            {error && <div style={{ marginTop: '6px', padding: '5px 10px', borderRadius: 'var(--r-sm)', background: 'rgba(255,100,100,0.1)', border: '1px solid rgba(255,100,100,0.2)', color: '#FF6B6B', fontSize: 'var(--fs-base)', textAlign: 'center' }}>{error}</div>}
            {success && <div style={{ marginTop: '6px', padding: '5px 10px', borderRadius: 'var(--r-sm)', background: 'rgba(81,207,102,0.1)', border: '1px solid rgba(81,207,102,0.2)', color: '#51CF66', fontSize: 'var(--fs-base)', textAlign: 'center' }}>{success}</div>}

            {/* Spin animation */}
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}

// ─── Quick action suggestions per block type ────────────────
function getQuickActions(type: string): string[] {
    switch (type) {
        case 'table': return ['أضف عمود جديد', 'غيّر البيانات', 'أضف 5 صفوف'];
        case 'chart': return ['حوّل لرسم دائري', 'غيّر الألوان', 'أضف بيانات جديدة'];
        case 'form': return ['أضف حقل', 'اجعل الحقول مطلوبة', 'أضف حقل تاريخ'];
        case 'stats': return ['غيّر الأرقام', 'أضف إحصائية جديدة', 'غيّر الأيقونات'];
        case 'text': return ['اكتب فقرة جديدة', 'لخّص النص', 'ترجم للإنجليزية'];
        case 'section-header': return ['غيّر العنوان', 'أضف خلفية متدرجة', 'اجعله أكبر'];
        case 'button': return ['غيّر اللون', 'غيّر النص', 'اجعله أكبر'];
        case 'hero': return ['غيّر النص', 'أضف زر CTA', 'غيّر الخلفية'];
        default: return ['غيّر التصميم', 'أضف محتوى', 'غيّر الألوان'];
    }
}
