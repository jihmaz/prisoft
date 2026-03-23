'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useEditorStore } from '@/store/editor-store';
import { useToast } from '@/components/editor/Toast';
import {
    Save, Eye, Undo2, Redo2, Smartphone, Monitor, Tablet,
    ChevronDown, Rocket, Settings, Layers, Palette, ArrowRight, LayoutDashboard,
    CheckCircle,
} from 'lucide-react';
import { RenameProjectModal } from './modals/RenameProjectModal';

export default function EditorHeader() {
    const { project, setProject, showPreview, togglePreview, undo, redo, canUndo, canRedo } = useEditorStore();
    const [activeDevice, setActiveDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
    const [saved, setSaved] = useState(false);
    const { toast } = useToast();

    const [isSaving, setIsSaving] = useState(false);
    const [showRenameModal, setShowRenameModal] = useState(false);

    // Keep track of if the project hasn't been saved yet / needs naming
    // The default template name might be 'نظام إدارة العملاء — CRM'
    const isNewProject = project?.name === 'نظام إدارة العملاء — CRM' || !project?.name;

    const performSave = async (projectToSave = project) => {
        if (!projectToSave || !projectToSave.id) return;

        setIsSaving(true);
        try {
            const token = localStorage.getItem('prisoft_token'); // Ensure we use the correct token key
            const res = await fetch(`http://localhost:4000/api/projects/${projectToSave.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(project)
            });

            if (!res.ok) throw new Error('فشل الحفظ');

            setSaved(true);
            toast('تم حفظ المشروع بنجاح', 'success');
            setTimeout(() => setSaved(false), 3000);
        } catch (error) {
            console.error('Error saving project:', error);
            toast('حدث خطأ أثناء حفظ المشروع', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveRequest = () => {
        if (isNewProject) {
            setShowRenameModal(true);
        } else {
            performSave();
        }
    };

    const handleRenameAndSave = (newName: string) => {
        if (!project) return;
        const updatedProject = { ...project, name: newName };
        setProject(updatedProject);
        setShowRenameModal(false);
        performSave(updatedProject);
    };

    // Ctrl+S shortcut
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                handleSaveRequest();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    return (
        <header style={{
            height: '56px',
            background: 'rgba(11,13,17,0.95)',
            borderBottom: '1px solid var(--border-color)',
            backdropFilter: 'blur(20px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            flexShrink: 0,
            gap: '16px',
            zIndex: 50,
        }}>
            {/* Right: Back + Logo + Project Name */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>

                {/* ← Back to dashboard */}
                <Link href="/" style={{ textDecoration: 'none' }}>
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '5px 10px', borderRadius: 'var(--r-sm)',
                        background: 'rgba(255,255,255,0.035)',
                        border: '1px solid var(--border-color)',
                        color: 'rgba(255,255,255,0.6)', fontSize: 'var(--fs-md)',
                        cursor: 'pointer', transition: 'all var(--t-fast)', whiteSpace: 'nowrap',
                    }}
                        onMouseEnter={e => {
                            (e.currentTarget as HTMLElement).style.background = 'rgba(108,92,231,0.12)';
                            (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.85)';
                            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,92,231,0.3)';
                        }}
                        onMouseLeave={e => {
                            (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.035)';
                            (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.5)';
                            (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)';
                        }}
                    >
                        <ArrowRight size={18} />
                        <LayoutDashboard size={18} />
                        <span>لوحة التحكم</span>
                    </div>
                </Link>

                <div style={{ width: '1px', height: '18px', background: 'rgba(255,255,255,0.07)' }} />

                {/* Logo */}
                <div style={{
                    width: '30px', height: '30px', borderRadius: 'var(--r-sm)',
                    background: 'linear-gradient(135deg, #6C5CE7, #00B4D8)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 'var(--fs-md)', fontWeight: 700, color: 'white',
                    boxShadow: '0 0 16px rgba(108,92,231,0.35)',
                }}>P</div>

                <div style={{ width: '1px', height: '18px', background: 'rgba(255,255,255,0.07)' }} />

                {/* Project name */}
                <button 
                onClick={() => setShowRenameModal(true)}
                title="تسمية المشروع"
                style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--r-sm)', padding: '5px 10px',
                    color: 'rgba(255,255,255,0.85)', fontSize: 'var(--fs-lg)', fontWeight: 500,
                    cursor: 'pointer', maxWidth: '200px', transition: 'all var(--t-fast)',
                }}
                onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)';
                    (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.15)';
                }}
                onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)';
                    (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)';
                }}>
                    <Layers size={18} color="rgba(108,92,231,0.8)" />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {project?.name && project.name !== 'نظام إدارة العملاء — CRM' ? project.name : 'مشروع جديد'}
                    </span>
                    <ChevronDown size={16} color="rgba(255,255,255,0.35)" />
                </button>
            </div>

            {/* Center: Tools */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {/* History */}
                <div style={{ display: 'flex', gap: '2px', marginLeft: '4px' }}>
                    <ToolBtn icon={Undo2} label="تراجع" onClick={undo} active={canUndo()} />
                    <ToolBtn icon={Redo2} label="إعادة" onClick={redo} active={canRedo()} />
                </div>

                <div style={{ width: '1px', height: '18px', background: 'rgba(255,255,255,0.07)', margin: '0 6px' }} />

                {/* Device switcher */}
                <div style={{
                    display: 'flex',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--r-sm)',
                    padding: '3px',
                    gap: '2px',
                }}>
                    {([
                        { id: 'desktop', icon: Monitor },
                        { id: 'tablet', icon: Tablet },
                        { id: 'mobile', icon: Smartphone },
                    ] as const).map(d => (
                        <button
                            key={d.id}
                            onClick={() => setActiveDevice(d.id)}
                            style={{
                                width: '28px', height: '28px', borderRadius: '5px',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                background: activeDevice === d.id ? 'rgba(108,92,231,0.2)' : 'transparent',
                                border: 'none', cursor: 'pointer',
                                color: activeDevice === d.id ? '#6C5CE7' : 'rgba(255,255,255,0.3)',
                                transition: 'all var(--t-fast)',
                            }}
                        >
                            <d.icon size={16} />
                        </button>
                    ))}
                </div>

                <div style={{ width: '1px', height: '18px', background: 'rgba(255,255,255,0.07)', margin: '0 6px' }} />

                {/* Preview */}
                <ToolBtn
                    icon={Eye}
                    label={showPreview ? 'إيقاف المعاينة' : 'معاينة'}
                    onClick={togglePreview}
                    active={showPreview}
                />
            </div>

            {/* Left: Theme + Save + Publish */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <ToolBtn icon={Palette} label="السمة" onClick={() => {
                    const evt = new CustomEvent('toggle-theme-picker');
                    window.dispatchEvent(evt);
                }} />
                {/* Save */}
                <button
                    onClick={handleSaveRequest}
                    disabled={isSaving}
                    title="حفظ (Ctrl+S)"
                    style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '6px 14px', borderRadius: 'var(--r-sm)',
                        background: saved ? 'rgba(81,207,102,0.08)' : 'transparent',
                        border: saved ? '1px solid rgba(81,207,102,0.2)' : '1px solid rgba(255,255,255,0.09)',
                        color: saved ? '#51CF66' : 'rgba(255,255,255,0.55)',
                        fontSize: 'var(--fs-lg)', cursor: isSaving ? 'wait' : 'pointer', transition: 'all var(--t-base)',
                    }}
                    onMouseEnter={e => { if (!saved && !isSaving) { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.9)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.18)'; } }}
                    onMouseLeave={e => { if (!saved && !isSaving) { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.55)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.09)'; } }}
                >
                    {isSaving ? <Layers size={18} style={{ animation: 'spin 1.5s linear infinite' }} /> : saved ? <CheckCircle size={18} /> : <Save size={18} />}
                    {isSaving ? 'يتم الحفظ...' : saved ? 'محفوظ' : 'حفظ'}
                </button>
                <button
                    onClick={() => {
                        if (project?.id) {
                            window.open(`/published/${project.id}`, '_blank');
                        } else {
                            toast('برجاء حفظ المشروع أولا لكي تتمكن من نشره', 'error');
                        }
                    }}
                    style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '6px 16px', borderRadius: 'var(--r-sm)',
                        background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)',
                        border: 'none', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600,
                        cursor: 'pointer',
                        boxShadow: '0 0 20px rgba(108,92,231,0.3)',
                        transition: 'all var(--t-fast)',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 0 30px rgba(108,92,231,0.5)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 0 20px rgba(108,92,231,0.3)'; }}
                >
                    <Rocket size={18} />
                    نشر ومطالعة
                </button>
            </div>
            
            {/* Modals */}
            {showRenameModal && (
                <RenameProjectModal
                    currentName={project?.name && project.name !== 'نظام إدارة العملاء — CRM' ? project.name : ''}
                    onSave={handleRenameAndSave}
                    onClose={() => setShowRenameModal(false)}
                />
            )}
        </header>
    );
}

function ToolBtn({ icon: Icon, label, onClick, active }: {
    icon: React.ElementType; label: string; onClick?: () => void; active?: boolean;
}) {
    return (
        <button
            onClick={onClick}
            title={label}
            style={{
                width: '30px', height: '30px', borderRadius: '7px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: active ? 'rgba(108,92,231,0.15)' : 'transparent',
                border: active ? '1px solid rgba(108,92,231,0.25)' : '1px solid transparent',
                color: active ? '#6C5CE7' : 'rgba(255,255,255,0.35)',
                cursor: 'pointer', transition: 'all var(--t-fast)',
            }}
            onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.7)'; } }}
            onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; } }}
        >
            <Icon size={18} />
        </button>
    );
}
