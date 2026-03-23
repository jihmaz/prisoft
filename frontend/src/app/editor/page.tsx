'use client';

import React, { useState, useEffect } from 'react';
import { useEditorStore, generateNewProject } from '@/store/editor-store';
import EditorHeader from '@/components/editor/Header';
import EditorSidebar from '@/components/editor/Sidebar';
import EditorCanvas from '@/components/editor/Canvas';
import PropertiesPanel from '@/components/editor/PropertiesPanel';
import QueryEditor from '@/components/editor/QueryEditor';
import WorkflowEditor from '@/components/editor/WorkflowEditor';
import ThemePicker from '@/components/editor/ThemePicker';

export default function EditorPage() {
    const showPreview = useEditorStore(s => s.showPreview);
    const projectId = useEditorStore(s => s.project?.id);
    const setProjectDataSources = useEditorStore(s => s.setProjectDataSources);
    const loadProject = useEditorStore(s => s.loadProject);

    const [showThemePicker, setShowThemePicker] = useState(false);

    // Ensure we start with a fresh project if no ID is present and the current project isn't a fresh one
    // But since this is the global /editor route (no ID), we ALWAYS want to start fresh if the user navigates here
    useEffect(() => {
        // Load a completely fresh project every time /editor is visited
        loadProject(generateNewProject());
    }, [loadProject]);

    useEffect(() => {
        const loadSources = async () => {
            try {
                const token = typeof window !== 'undefined' ? localStorage.getItem('prisoft_token') : '';
                const res = await fetch('http://localhost:4000/api/datasources', { headers: { Authorization: `Bearer ${token}` } });
                if (!res.ok) {
                    console.error('Failed to fetch datasources:', res.status, await res.text());
                    return;
                }
                const data = await res.json();
                console.log('Fetched datasources:', data, 'Current projectId:', projectId);
                if (!Array.isArray(data)) {
                    console.error('Datasources API did not return an array:', data);
                    return;
                }
                const filtered = data.filter((d: { projectId?: string }) => !d.projectId || d.projectId === projectId);
                console.log('Filtered datasources:', filtered);
                setProjectDataSources(filtered);
            } catch (err) {
                console.error('Error in loadSources:', err);
            }
        };
        loadSources();
    }, [projectId, setProjectDataSources]);

    useEffect(() => {
        const handler = () => setShowThemePicker(prev => !prev);
        window.addEventListener('toggle-theme-picker', handler);
        return () => window.removeEventListener('toggle-theme-picker', handler);
    }, []);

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
