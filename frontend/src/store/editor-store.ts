import { create } from 'zustand';
import { Block, BlockDataBinding, BlockStyles, BlockType } from '@/types/blocks';
import { Page, Project, Query, DataSource, Workflow } from '@/types/project';
import { getBlockDef } from '@/lib/block-registry';
import { createCRMTemplate } from '@/lib/templates';

// ─── Editor State ───────────────────────────────────────────
interface EditorState {
    // Current project
    project: Project | null;
    currentPageId: string | null;
    selectedBlockId: string | null;

    // UI state
    sidebarTab: 'blocks' | 'pages' | 'data' | 'workflows' | 'theme';
    rightPanelTab: 'properties' | 'styles' | 'events' | 'data' | 'ai';
    showPreview: boolean;
    isDragging: boolean;
    editingQueryId: string | null;
    editingWorkflowId: string | null;
    currentRecordId: string | null;
    previousPageId: string | null;

    // Undo/Redo
    history: Project[];
    historyIndex: number;

    // Actions
    setProject: (project: Project) => void;
    loadProject: (project: Project) => void;
    setCurrentPage: (pageId: string) => void;
    selectBlock: (blockId: string | null) => void;
    setSidebarTab: (tab: EditorState['sidebarTab']) => void;
    setRightPanelTab: (tab: EditorState['rightPanelTab']) => void;
    togglePreview: () => void;
    setDragging: (dragging: boolean) => void;
    setEditingQuery: (queryId: string | null) => void;
    setEditingWorkflow: (workflowId: string | null) => void;
    setRecordId: (recordId: string | null) => void;

    // Block operations
    addBlock: (type: BlockType, insertIndex?: number) => void;
    removeBlock: (blockId: string) => void;
    updateBlockProps: (blockId: string, props: Record<string, unknown>) => void;
    updateBlockStyles: (blockId: string, styles: Partial<BlockStyles>) => void;
    updateBlock: (blockId: string, updates: Partial<Block>) => void;
    replaceBlockContent: (blockId: string, content: { props: Record<string, unknown>; styles: Partial<BlockStyles>; label?: string }) => void;
    updateBlockDataBinding: (blockId: string, binding: BlockDataBinding | undefined) => void;
    updateBlockEvents: (blockId: string, events: Record<string, any>) => void;
    moveBlock: (blockId: string, newOrder: number) => void;

    // Page operations
    addPage: (name: string, path: string) => void;
    removePage: (pageId: string) => void;
    updatePage: (pageId: string, updates: Partial<Page>) => void;

    // Query operations
    addQuery: (query: Query) => void;
    updateQuery: (queryId: string, updates: Partial<Query>) => void;
    removeQuery: (queryId: string) => void;

    // Workflow operations
    addWorkflow: (workflow: Workflow) => void;
    updateWorkflow: (workflowId: string, updates: Partial<Workflow>) => void;
    removeWorkflow: (workflowId: string) => void;

    // DataSource operations
    setProjectDataSources: (dataSources: DataSource[]) => void;

    // Undo/Redo
    undo: () => void;
    redo: () => void;
    canUndo: () => boolean;
    canRedo: () => boolean;

    // Helpers
    getCurrentPage: () => Page | null;
    getSelectedBlock: () => Block | null;
    getBlocksLinkedTo: (masterBlockId: string) => Block[];
}

const generateId = () => `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// ─── Default Project ────────────────────────────────────────
export const generateNewProject = (): Project => createCRMTemplate();

export const useEditorStore = create<EditorState>((set, get) => {
    // Helper to push to history before mutations
    const pushHistory = () => {
        const state = get();
        if (!state.project) return;
        const newHistory = state.history.slice(0, state.historyIndex + 1);
        const snapshot = JSON.parse(JSON.stringify(state.project));
        
        if (newHistory.length > 0) {
            const lastSnapshot = newHistory[newHistory.length - 1];
            if (JSON.stringify(lastSnapshot) === JSON.stringify(snapshot)) {
                return;
            }
        }
        
        newHistory.push(snapshot);
        // Keep max 50 history items
        if (newHistory.length > 50) newHistory.shift();
        set({ history: newHistory, historyIndex: newHistory.length - 1 });
    };

    const initialProject = generateNewProject();

    return {
        project: initialProject,
        currentPageId: initialProject.pages[0].id,
        selectedBlockId: null,

        sidebarTab: 'blocks',
        rightPanelTab: 'properties',
        showPreview: false,
        isDragging: false,
        editingQueryId: null,
        editingWorkflowId: null,
        currentRecordId: null,
        previousPageId: null,

        history: [JSON.parse(JSON.stringify(initialProject))],
        historyIndex: 0,

        setProject: (project) => set({ project }),
        loadProject: (project) => set({
            project,
            currentPageId: project.pages?.[0]?.id || null,
            selectedBlockId: null,
            history: [JSON.parse(JSON.stringify(project))],
            historyIndex: 0,
            sidebarTab: 'blocks',
            rightPanelTab: 'properties',
            editingQueryId: null,
            editingWorkflowId: null,
            showPreview: false, // Reset preview mode
        }),
        setCurrentPage: (pageId) => set((s) => ({ 
            previousPageId: s.currentPageId,
            currentPageId: pageId, 
            selectedBlockId: null 
        })),
        selectBlock: (blockId) => set({ selectedBlockId: blockId }),
        setSidebarTab: (tab) => set({ sidebarTab: tab }),
        setRightPanelTab: (tab) => set({ rightPanelTab: tab }),
        togglePreview: () => set((s) => ({ showPreview: !s.showPreview })),
        setDragging: (dragging) => set({ isDragging: dragging }),
        setEditingQuery: (queryId) => set({ editingQueryId: queryId }),
        setEditingWorkflow: (workflowId) => set({ editingWorkflowId: workflowId }),
        setRecordId: (recordId) => set({ currentRecordId: recordId }),

        addBlock: (type, insertIndex) => {
            const def = getBlockDef(type);
            if (!def) {
                console.warn(`[EditorStore] Attempted to add unregistered block type: ${type}`);
                return;
            }
            const state = get();
            const page = state.getCurrentPage();
            if (!page || !state.project) return;

            const newBlockOrder = insertIndex !== undefined ? insertIndex : page.blocks.length;

            const newBlock: Block = {
                id: generateId(),
                type,
                label: def.labelAr,
                order: newBlockOrder,
                props: { ...def.defaultProps },
                styles: { ...def.defaultStyles },
                visible: true,
            };

            let updatedBlocks = [...page.blocks];
            if (insertIndex !== undefined) {
                updatedBlocks = updatedBlocks.map(b => 
                    b.order >= insertIndex ? { ...b, order: b.order + 1 } : b
                );
            }
            updatedBlocks.push(newBlock);

            const updatedPages = state.project.pages.map(p =>
                p.id === page.id ? { ...p, blocks: updatedBlocks } : p
            );

            set({
                project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() },
                selectedBlockId: newBlock.id,
                rightPanelTab: 'properties',
            });
            pushHistory();
        },

        removeBlock: (blockId) => {
            const state = get();
            const page = state.getCurrentPage();
            if (!page || !state.project) return;

            const updatedBlocks = page.blocks
                .filter(b => b.id !== blockId)
                .map((b, i) => ({ ...b, order: i }));

            const updatedPages = state.project.pages.map(p =>
                p.id === page.id ? { ...p, blocks: updatedBlocks } : p
            );

            set({
                project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() },
                selectedBlockId: state.selectedBlockId === blockId ? null : state.selectedBlockId,
            });
            pushHistory();
        },

        updateBlockProps: (blockId, props) => {
            const state = get();
            const page = state.getCurrentPage();
            if (!page || !state.project) return;

            const updatedBlocks = page.blocks.map(b =>
                b.id === blockId ? { ...b, props: { ...b.props, ...props } } : b
            );

            const updatedPages = state.project.pages.map(p =>
                p.id === page.id ? { ...p, blocks: updatedBlocks } : p
            );

            set({ project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() } });
            pushHistory();
        },

        updateBlockStyles: (blockId, styles) => {
            const state = get();
            const page = state.getCurrentPage();
            if (!page || !state.project) return;

            const updatedBlocks = page.blocks.map(b =>
                b.id === blockId ? { ...b, styles: { ...b.styles, ...styles } } : b
            );

            const updatedPages = state.project.pages.map(p =>
                p.id === page.id ? { ...p, blocks: updatedBlocks } : p
            );

            set({ project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() } });
            pushHistory();
        },
        updateBlock: (blockId, updates) => {
            const state = get();
            const page = state.getCurrentPage();
            if (!page || !state.project) return;

            const updatedBlocks = page.blocks.map(b =>
                b.id === blockId ? {
                    ...b,
                    ...updates,
                    props: updates.props ? { ...b.props, ...updates.props } : b.props,
                    styles: updates.styles ? { ...b.styles, ...updates.styles } : b.styles,
                    id: b.id,
                    type: b.type
                } : b
            );

            const updatedPages = state.project.pages.map(p =>
                p.id === page.id ? { ...p, blocks: updatedBlocks } : p
            );

            set({ project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() } });
            pushHistory();
        },

        replaceBlockContent: (blockId, content) => {
            const state = get();
            const page = state.getCurrentPage();
            if (!page || !state.project) return;

            const updatedBlocks = page.blocks.map(b =>
                b.id === blockId ? {
                    ...b,
                    props: { ...b.props, ...content.props },
                    styles: { ...b.styles, ...content.styles },
                    label: content.label || b.label,
                } : b
            );

            const updatedPages = state.project.pages.map(p =>
                p.id === page.id ? { ...p, blocks: updatedBlocks } : p
            );

            set({ project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() } });
            pushHistory();
        },

        moveBlock: (blockId, newOrder) => {
            const state = get();
            const page = state.getCurrentPage();
            if (!page || !state.project) return;

            const blocks = [...page.blocks];
            const currentIndex = blocks.findIndex(b => b.id === blockId);
            if (currentIndex === -1) return;

            const [movedBlock] = blocks.splice(currentIndex, 1);
            blocks.splice(newOrder, 0, movedBlock);
            const reordered = blocks.map((b, i) => ({ ...b, order: i }));

            const updatedPages = state.project.pages.map(p =>
                p.id === page.id ? { ...p, blocks: reordered } : p
            );

            set({ project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() } });
            pushHistory();
        },

        addPage: (name, path) => {
            const state = get();
            if (!state.project) return;

            const newPage: Page = {
                id: generateId(),
                name,
                path,
                blocks: [],
            };

            set({
                project: {
                    ...state.project,
                    pages: [...state.project.pages, newPage],
                    updatedAt: new Date().toISOString(),
                },
                currentPageId: newPage.id,
            });
            pushHistory();
        },

        removePage: (pageId) => {
            const state = get();
            if (!state.project || state.project.pages.length <= 1) return;

            const updatedPages = state.project.pages.filter(p => p.id !== pageId);
            set({
                project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() },
                currentPageId: updatedPages[0].id,
            });
            pushHistory();
        },

        updatePage: (pageId, updates) => {
            const state = get();
            if (!state.project) return;

            const updatedPages = state.project.pages.map(p =>
                p.id === pageId ? { ...p, ...updates } : p
            );

            set({ project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() } });
            pushHistory();
        },

        updateBlockDataBinding: (blockId, binding) => {
            const state = get();
            const page = state.getCurrentPage();
            if (!page || !state.project) return;

            const updatedBlocks = page.blocks.map(b =>
                b.id === blockId ? { ...b, dataBinding: binding } : b
            );

            const updatedPages = state.project.pages.map(p =>
                p.id === page.id ? { ...p, blocks: updatedBlocks } : p
            );

            set({ project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() } });
            pushHistory();
        },
        updateBlockEvents: (blockId, events) => {
            const state = get();
            const page = state.getCurrentPage();
            if (!page || !state.project) return;

            const updatedBlocks = page.blocks.map(b =>
                b.id === blockId ? { ...b, events: { ...b.events, ...events } } : b
            );

            const updatedPages = state.project.pages.map(p =>
                p.id === page.id ? { ...p, blocks: updatedBlocks } : p
            );

            set({ project: { ...state.project, pages: updatedPages, updatedAt: new Date().toISOString() } });
            pushHistory();
        },

        addQuery: (query) => {
            const state = get();
            if (!state.project) return;
            set({
                project: {
                    ...state.project,
                    queries: [...state.project.queries, query],
                    updatedAt: new Date().toISOString(),
                },
            });
        },

        updateQuery: (queryId, updates) => {
            const state = get();
            if (!state.project) return;
            const updatedQueries = state.project.queries.map(q =>
                q.id === queryId ? { ...q, ...updates } : q
            );
            set({ project: { ...state.project, queries: updatedQueries, updatedAt: new Date().toISOString() } });
        },

        removeQuery: (queryId) => {
            const state = get();
            if (!state.project) return;
            const updatedQueries = state.project.queries.filter(q => q.id !== queryId);
            set({ project: { ...state.project, queries: updatedQueries, updatedAt: new Date().toISOString() } });
        },

        getCurrentPage: () => {
            const state = get();
            if (!state.project || !state.currentPageId) return null;
            return state.project.pages.find(p => p.id === state.currentPageId) || null;
        },

        getSelectedBlock: () => {
            const state = get();
            const page = state.getCurrentPage();
            if (!page || !state.selectedBlockId) return null;
            return page.blocks.find(b => b.id === state.selectedBlockId) || null;
        },

        getBlocksLinkedTo: (masterBlockId) => {
            const state = get();
            const page = state.getCurrentPage();
            if (!page) return [];
            return page.blocks.filter(b => b.dataBinding?.masterBlockId === masterBlockId);
        },

        // Workflow operations
        addWorkflow: (workflow) => {
            const state = get();
            if (!state.project) return;
            set({
                project: {
                    ...state.project,
                    workflows: [...state.project.workflows, workflow],
                    updatedAt: new Date().toISOString(),
                },
            });
            pushHistory();
        },

        updateWorkflow: (workflowId, updates) => {
            const state = get();
            if (!state.project) return;
            const updatedWorkflows = state.project.workflows.map(w =>
                w.id === workflowId ? { ...w, ...updates } : w
            );
            set({ project: { ...state.project, workflows: updatedWorkflows, updatedAt: new Date().toISOString() } });
            pushHistory();
        },

        removeWorkflow: (workflowId) => {
            const state = get();
            if (!state.project) return;
            const updatedWorkflows = state.project.workflows.filter(w => w.id !== workflowId);
            set({ project: { ...state.project, workflows: updatedWorkflows, updatedAt: new Date().toISOString() } });
            pushHistory();
        },

        // DataSource operations
        setProjectDataSources: (dataSources) => {
            const state = get();
            if (!state.project) return;
            // No history push for just loading data sources
            set({ project: { ...state.project, dataSources } });
        },

        // Undo / Redo
        undo: () => {
            const state = get();
            if (state.historyIndex <= 0) return;
            const newIndex = state.historyIndex - 1;
            set({
                project: JSON.parse(JSON.stringify(state.history[newIndex])),
                historyIndex: newIndex,
            });
        },

        redo: () => {
            const state = get();
            if (state.historyIndex >= state.history.length - 1) return;
            const newIndex = state.historyIndex + 1;
            set({
                project: JSON.parse(JSON.stringify(state.history[newIndex])),
                historyIndex: newIndex,
            });
        },

        canUndo: () => get().historyIndex > 0,
        canRedo: () => get().historyIndex < get().history.length - 1,
    };
});
