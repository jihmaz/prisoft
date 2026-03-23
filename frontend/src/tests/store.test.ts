import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore, generateNewProject } from '../store/editor-store';
import { BlockType } from '@/types/blocks';

describe('Editor Store', () => {
    beforeEach(() => {
        const state = useEditorStore.getState();
        const freshProject = generateNewProject();
        state.loadProject(freshProject);
    });

    it('should initialize with a default project', () => {
        const state = useEditorStore.getState();
        expect(state.project).not.toBeNull();
        expect(state.project?.pages.length).toBeGreaterThan(0);
        expect(state.currentPageId).toBe(state.project?.pages[0].id);
    });

    it('should change current page', () => {
        const state = useEditorStore.getState();
        if (state.project && state.project.pages.length > 1) {
            const secondPageId = state.project.pages[1].id;
            state.setCurrentPage(secondPageId);
            expect(useEditorStore.getState().currentPageId).toBe(secondPageId);
        } else {
            // Add a page first
            state.addPage('New Page', '/new-page');
            const newState = useEditorStore.getState();
            const newPageId = newState.project?.pages.find(p => p.name === 'New Page')?.id;
            expect(newState.currentPageId).toBe(newPageId);
        }
    });

    it('should add and remove a block', () => {
        const state = useEditorStore.getState();
        const initialBlocks = state.getCurrentPage()?.blocks || [];
        const initialBlockCount = initialBlocks.length;
        console.log('Initial blocks:', initialBlocks.map(b => b.type));

        // Add a text block
        state.addBlock('text' as BlockType);
        
        const stateAfterAdd = useEditorStore.getState();
        const pageAfterAdd = stateAfterAdd.getCurrentPage();
        const finalBlocks = pageAfterAdd?.blocks || [];
        console.log('Blocks after add:', finalBlocks.map(b => b.type));
        
        expect(finalBlocks.length).toBe(initialBlockCount + 1);
        
        const newBlockId = stateAfterAdd.selectedBlockId;
        expect(newBlockId).not.toBeNull();

        // Remove the block
        if (newBlockId) {
            stateAfterAdd.removeBlock(newBlockId);
            const stateAfterRemove = useEditorStore.getState();
            expect(stateAfterRemove.getCurrentPage()?.blocks.length).toBe(initialBlockCount);
        }
    });

    it('should update block props', () => {
        const state = useEditorStore.getState();
        state.addBlock('button' as BlockType);
        const blockId = useEditorStore.getState().selectedBlockId!;
        
        state.updateBlockProps(blockId, { text: 'Clicked!' });
        
        const updatedBlock = useEditorStore.getState().getSelectedBlock();
        expect(updatedBlock?.props.text).toBe('Clicked!');
    });

    it('should handle undo/redo', () => {
        const state = useEditorStore.getState();
        const originalName = state.project?.name;
        
        state.addPage('Undo Test', '/undo');
        expect(useEditorStore.getState().project?.pages.some(p => p.name === 'Undo Test')).toBe(true);
        
        state.undo();
        expect(useEditorStore.getState().project?.pages.some(p => p.name === 'Undo Test')).toBe(false);
        
        state.redo();
        expect(useEditorStore.getState().project?.pages.some(p => p.name === 'Undo Test')).toBe(true);
    });
});
