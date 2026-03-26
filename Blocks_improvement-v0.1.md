# Blocks Improvement - v0.1

## Completed Work (Phases 1 & 2)

### 1. Standardization & Unification
- **Property Naming:** Standardized `cols` → `columns` and `desc` → `description` across registry, renderer, and templates.
- **UI Consistency:** Reordered properties in `hero` and `section-header` (Title -> Subtitle -> Actions -> Layout).
- **Registry Cleanup:** Commented out ~15 non-functional blocks (pricing, gallery, kanban, etc.) to ensure a reliable catalog.

### 2. Critical Functional Gaps
- **Table Pagination:** Implemented full pagination UI in `TableBlockRenderer` linked to `pageSize` and `showPagination` props.
- **Visibility Rules:** Added a Visibility tab and engine supporting role/email-based rendering logic.
- **Event Support:** Added `onRowClick` for tables and `onSubmit` for forms, enabling navigation and workflow triggers after data actions.
- **List/Details Sync:** Fixed property mismatch; both now correctly use `dataBinding.masterBlockId`.
- **List Block Upgrade:** Added support for `listLayout`, `cardLayout`, and live search filtering.

### 3. Stability Fixes
- **Key Warnings:** Added index-based fallback keys across all renderers to prevent React "duplicate key" warnings.

## Planned Work

### Phase 3: Data Maturity
- [ ] Connect `chart` and `stats` blocks to real data-binding (currently static).
- [ ] Implement actual `run_workflow` logic in the execution engine.
- [ ] Sync `templates.ts` property names (e.g., `alignment` → `align`) for perfect one-click layouts.

### Phase 4: Structural Layouts
- [ ] Implement `container` and `split` block renderers.
- [ ] Add layout-specific property editors (gap, ratio, columns).
- [ ] Enable nested block rendering for structural blocks.
