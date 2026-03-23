'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useEditorStore } from '@/store/editor-store';
import PreviewRenderer from '@/components/editor/PreviewRenderer';
import { Loader2, AlertCircle } from 'lucide-react';
import { Project, Page } from '@/types/project';

// This is the standalone Published App Viewer Route
export default function PublishedAppPage() {
    const params = useParams();
    const router = useRouter();

    // e.g. /published/123/customers -> projectId=123, pagePath=["customers"]
    const projectId = params.projectId as string;
    const pagePathArray = params.pagePath as string[] | undefined;
    const currentPath = pagePathArray ? '/' + pagePathArray.join('/') : '/';

    const { project, loadProject, setProjectDataSources, setCurrentPage } = useEditorStore();
    const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'not-found'>('loading');
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        if (!projectId) return;

        // Try load from local storage or prompt for token if necessary
        // Assuming apps might be public eventually, but for now we'll pass the editor token if it exists
        const token = typeof window !== 'undefined' ? localStorage.getItem('prisoft_token') || '' : '';

        const fetchProject = async () => {
            setStatus('loading');
            try {
                const res = await fetch(`http://localhost:4000/api/projects/${projectId}`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });

                if (res.status === 404) {
                    setErrorMsg('التطبيق غير موجود أو تم حذفه');
                    setStatus('error');
                    return;
                }

                if (!res.ok) {
                    setErrorMsg('حدث خطأ أثناء تحميل التطبيق');
                    setStatus('error');
                    return;
                }

                const data = await res.json();
                loadProject(data.project);

                // Fetch data sources
                const dsRes = await fetch('http://localhost:4000/api/datasources', {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });

                if (dsRes.ok) {
                    const sources = await dsRes.json();
                    if (Array.isArray(sources)) {
                        const filtered = sources.filter((d: any) => !d.projectId || d.projectId === projectId);
                        setProjectDataSources(filtered);
                    }
                }

                setStatus('ready');
            } catch (err) {
                setErrorMsg('فشل الاتصال بالخادم');
                setStatus('error');
            }
        };

        fetchProject();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projectId]);

    // Update the currentPage based on the URL params once project is loaded
    useEffect(() => {
        if (status === 'ready' && project) {
            // Find page by path - try exact match first
            let targetPage = project.pages.find((p: Page) => p.path === currentPath);
            let recordId = null;

            // If not found, check if it's a detail page (path/some-id)
            if (!targetPage && pagePathArray && pagePathArray.length > 0) {
                const parentPath = '/' + pagePathArray.slice(0, -1).join('/');
                recordId = pagePathArray[pagePathArray.length - 1];
                targetPage = project.pages.find((p: Page) => p.path === parentPath);
            }

            if (targetPage) {
                setCurrentPage(targetPage.id);
                // We can store the recordId in a global or context if needed, 
                // but since we are using PreviewRenderer which has access to context,
                // we might need to pass it down.
                (window as any)._currentRecordId = recordId;
            } else {
                setStatus('not-found');
            }
        }
    }, [status, project, currentPath, setCurrentPage, pagePathArray]);

    // ── Loading screen ──
    if (status === 'loading') {
        return (
            <div style={{
                minHeight: '100vh', display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                background: '#080A0E', gap: '16px',
            }}>
                <Loader2 size={32} color="#6C5CE7" style={{ animation: 'spin 1s linear infinite' }} />
                <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 'var(--fs-lg)' }}>جاري تشغيل التطبيق...</div>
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
                <AlertCircle size={48} color="#FF6B6B" />
                <h2 style={{ color: 'white', fontSize: '20px' }}>عذراً، حدث خطأ!</h2>
                <p style={{ color: 'rgba(255,255,255,0.6)' }}>{errorMsg}</p>
            </div>
        );
    }

    // ── Page Not Found (404) ──
    if (status === 'not-found') {
        return (
            <div style={{
                minHeight: '100vh', display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                background: '#080A0E', gap: '20px',
            }}>
                <h1 style={{ fontSize: '72px', color: 'rgba(255,255,255,0.1)', fontWeight: 800, margin: 0 }}>404</h1>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '16px' }}>الصفحة المطلوبة ({currentPath}) غير موجودة في هذا التطبيق.</p>
                <button
                    onClick={() => {
                        window.location.href = `/published/${projectId}`;
                    }}
                    style={{
                        padding: '10px 24px', borderRadius: 'var(--r-sm)', border: '1px solid rgba(255,255,255,0.1)',
                        background: 'transparent', color: 'white', cursor: 'pointer', marginTop: '12px'
                    }}
                >
                    العودة للصفحة الرئيسية
                </button>
            </div>
        );
    }

    // ── App Output (Render) ──
    const currentPageId = useEditorStore.getState().currentPageId;
    const page = project?.pages.find((p: Page) => p.id === currentPageId);

    if (!page) return null;

    // Use PreviewRenderer to render all blocks without Editor chrome
    // We sort by order
    const sortedBlocks = [...page.blocks].sort((a, b) => a.order - b.order);

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--background)' }}>
            {/* The Live Published App Interface */}
            <PreviewRenderer blocks={sortedBlocks} />
        </div>
    );
}
