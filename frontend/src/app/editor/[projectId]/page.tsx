'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useEditorStore } from '@/store/editor-store';
import EditorHeader from '@/components/editor/Header';
import EditorSidebar from '@/components/editor/Sidebar';
import EditorCanvas from '@/components/editor/Canvas';
import PropertiesPanel from '@/components/editor/PropertiesPanel';
import QueryEditor from '@/components/editor/QueryEditor';
import WorkflowEditor from '@/components/editor/WorkflowEditor';
import ThemePicker from '@/components/editor/ThemePicker';
import { Loader2, AlertCircle } from 'lucide-react';

export default function ProjectEditorPage() {
    const params = useParams();
    const router = useRouter();
    const projectId = params.projectId as string;

    const { loadProject, setProjectDataSources } = useEditorStore();
    const showPreview = useEditorStore(s => s.showPreview);

    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const [errorMsg, setErrorMsg] = useState('');
    const [showThemePicker, setShowThemePicker] = useState(false);

    // Load project from backend by ID
    useEffect(() => {
        if (!projectId) return;

        const token = typeof window !== 'undefined' ? localStorage.getItem('prisoft_token') : '';
        if (!token) {
            router.push('/login');
            return;
        }

        const fetchProject = async () => {
            setStatus('loading');
            try {
                const res = await fetch(`http://localhost:4000/api/projects/${projectId}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (res.status === 401) {
                    router.push('/login');
                    return;
                }

                if (res.status === 404) {
                    setErrorMsg('المشروع غير موجود أو تم حذفه');
                    setStatus('error');
                    return;
                }

                if (!res.ok) {
                    setErrorMsg('حدث خطأ أثناء تحميل المشروع');
                    setStatus('error');
                    return;
                }

                const data = await res.json();
                loadProject(data.project);

                // Load datasources for this project
                const dsRes = await fetch('http://localhost:4000/api/datasources', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (dsRes.ok) {
                    const sources = await dsRes.json();
                    if (Array.isArray(sources)) {
                        const filtered = sources.filter((d: { projectId?: string }) => !d.projectId || d.projectId === projectId);
                        setProjectDataSources(filtered);
                    }
                }

                setStatus('ready');
            } catch {
                setErrorMsg('فشل الاتصال بالخادم');
                setStatus('error');
            }
        };

        fetchProject();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projectId]);

    // Synchronize store with URL search params
    useEffect(() => {
        if (status === 'ready') {
            const sp = new URLSearchParams(window.location.search);
            const urlPageId = sp.get('pageId');
            const urlRecordId = sp.get('recordId');
            
            if (urlPageId) {
                const { setCurrentPage, setRecordId } = useEditorStore.getState();
                setCurrentPage(urlPageId);
                if (urlRecordId) {
                    setRecordId(urlRecordId);
                }
            }
        }
    }, [status]);

    // Theme picker event listener
    useEffect(() => {
        const handler = () => setShowThemePicker(prev => !prev);
        window.addEventListener('toggle-theme-picker', handler);
        return () => window.removeEventListener('toggle-theme-picker', handler);
    }, []);

    // ── Loading screen ──
    if (status === 'loading') {
        return (
            <div style={{
                minHeight: '100vh', display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                background: '#080A0E', gap: '16px',
            }}>
                <div style={{
                    width: '48px', height: '48px', borderRadius: 'var(--r-xl)',
                    background: 'linear-gradient(135deg, #6C5CE7, #00B4D8)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 0 32px rgba(108,92,231,0.5)',
                    fontSize: '20px', fontWeight: 700, color: 'white',
                }}>P</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', color: 'rgba(255,255,255,0.6)', fontSize: 'var(--fs-md)' }}>
                    <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                    جاري تحميل المشروع...
                </div>
                <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    // ── Error screen ──
    if (status === 'error') {
        return (
            <div style={{
                minHeight: '100vh', display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                background: '#080A0E', gap: '20px',
            }}>
                <div style={{
                    width: '52px', height: '52px', borderRadius: 'var(--r-xl)',
                    background: 'rgba(255,107,107,0.1)', border: '1px solid rgba(255,107,107,0.25)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                    <AlertCircle size={24} color="#FF6B6B" />
                </div>
                <div style={{ textAlign: 'center' }}>
                    <p style={{ fontSize: '16px', fontWeight: 600, color: 'rgba(255,255,255,0.8)', marginBottom: '6px' }}>{errorMsg}</p>
                    <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.3)' }}>معرّف المشروع: {projectId}</p>
                </div>
                <button
                    onClick={() => router.push('/')}
                    style={{
                        padding: '10px 24px', borderRadius: 'var(--r-lg)', border: 'none', cursor: 'pointer',
                        background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)',
                        color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600,
                    }}
                >
                    العودة للوحة التحكم
                </button>
            </div>
        );
    }

    // ── Editor ──
    return (
        <div className="h-screen flex flex-col overflow-hidden bg-background">
            <EditorHeader />

            <div className="flex-1 flex overflow-hidden">
                {!showPreview && <EditorSidebar />}
                <EditorCanvas />
                {!showPreview && <PropertiesPanel />}
            </div>

            {/* Modals */}
            <QueryEditor />
            <WorkflowEditor />
            {showThemePicker && <ThemePicker onClose={() => setShowThemePicker(false)} />}
        </div>
    );
}
