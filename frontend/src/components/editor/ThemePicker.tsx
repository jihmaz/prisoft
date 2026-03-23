'use client';

import React from 'react';
import { useEditorStore } from '@/store/editor-store';
import { themePresets, ThemePreset } from '@/lib/themes';
import { Check } from 'lucide-react';

export default function ThemePicker({ onClose }: { onClose: () => void }) {
    const { project, setProject } = useEditorStore();
    const currentThemeColor = project?.theme.primaryColor;

    const applyTheme = (preset: ThemePreset) => {
        if (!project) return;
        setProject({ ...project, theme: preset.theme, updatedAt: new Date().toISOString() });
    };

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 100,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
        }} onClick={onClose}>
            <div onClick={e => e.stopPropagation()} style={{
                width: '560px',
                background: 'var(--card)', borderRadius: 'var(--r-2xl)',
                border: '1px solid var(--border-color)',
                padding: '28px', boxShadow: '0 24px 80px rgba(0,0,0,0.5)',
            }}>
                <h2 style={{
                    fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'rgba(255,255,255,0.9)',
                    marginBottom: '6px',
                }}>اختر السمة</h2>
                <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.3)', marginBottom: '24px' }}>
                    اختر مظهراً لتطبيقك — يمكنك تغييره لاحقاً
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                    {themePresets.map(preset => {
                        const isActive = currentThemeColor === preset.theme.primaryColor;
                        return (
                            <button
                                key={preset.id}
                                onClick={() => applyTheme(preset)}
                                style={{
                                    padding: '0', borderRadius: 'var(--r-xl)', cursor: 'pointer',
                                    border: isActive ? `2px solid ${preset.preview.accent}` : '2px solid rgba(255,255,255,0.06)',
                                    background: 'transparent', overflow: 'hidden',
                                    transition: 'all var(--t-base)',
                                }}
                            >
                                {/* Preview swatch */}
                                <div style={{
                                    height: '80px', background: preset.preview.bg,
                                    position: 'relative', padding: '12px',
                                    display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                                }}>
                                    {/* Mini layout preview */}
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                        <div style={{ width: '20px', height: '6px', borderRadius: '3px', background: preset.preview.accent, opacity: 0.7 }} />
                                        <div style={{ width: '30px', height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.08)' }} />
                                    </div>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                        <div style={{ flex: 1, height: '24px', borderRadius: '6px', background: preset.preview.card }} />
                                        <div style={{ flex: 1, height: '24px', borderRadius: '6px', background: preset.preview.card }} />
                                    </div>
                                    {isActive && (
                                        <div style={{
                                            position: 'absolute', top: '8px', left: '8px',
                                            width: '20px', height: '20px', borderRadius: '50%',
                                            background: preset.preview.accent,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        }}>
                                            <Check size={16} color="white" />
                                        </div>
                                    )}
                                </div>

                                {/* Label */}
                                <div style={{ padding: '10px 14px', background: preset.preview.card }}>
                                    <p style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'rgba(255,255,255,0.8)', marginBottom: '2px' }}>{preset.nameAr}</p>
                                    <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)' }}>{preset.name}</p>
                                </div>
                            </button>
                        );
                    })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: '20px' }}>
                    <button onClick={onClose} style={{
                        padding: '9px 20px', borderRadius: 'var(--r-md)',
                        background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)',
                        color: 'rgba(255,255,255,0.6)', fontSize: 'var(--fs-lg)', cursor: 'pointer',
                    }}>إغلاق</button>
                </div>
            </div>
        </div>
    );
}
