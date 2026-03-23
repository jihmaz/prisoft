import { Block } from './blocks';

// ─── Theme ──────────────────────────────────────────────────
export interface AppTheme {
    primaryColor: string;
    accentColor: string;
    backgroundColor: string;
    textColor: string;
    fontFamily: string;
    borderRadius: string;
    direction: 'rtl' | 'ltr';
}

// ─── Page ───────────────────────────────────────────────────
export interface Page {
    id: string;
    name: string;
    path: string;         // e.g. "/dashboard"
    icon?: string;
    blocks: Block[];
    isHomePage?: boolean;
}

// ─── DataSource ─────────────────────────────────────────────
export interface DataSource {
    id: string;
    name: string;
    type: 'postgresql' | 'mysql' | 'rest-api' | 'graphql';
    config: Record<string, unknown>;
    connected: boolean;
}

// ─── Query Filter ───────────────────────────────────────────
export interface QueryFilter {
    id: string;
    field: string;
    operator: 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'like' | 'in' | 'between';
    value: unknown;
    enabled: boolean;
}

// ─── Query Variable ─────────────────────────────────────────
export interface QueryVariable {
    name: string;             // e.g. "userId"
    defaultValue: string;
    source: 'manual' | 'url_param' | 'block_value' | 'current_user';
    sourceConfig?: Record<string, unknown>;
}

// ─── Query ──────────────────────────────────────────────────
export interface Query {
    id: string;
    name: string;
    dataSourceId: string;
    type: 'sql' | 'api';
    sql?: string;                // supports {{variableName}} syntax
    endpoint?: string;
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: Record<string, unknown>;
    headers?: Record<string, string>;
    variables: QueryVariable[];
    filters: QueryFilter[];
    runOnLoad: boolean;
    sortField?: string;
    sortDirection?: 'asc' | 'desc';
    limit?: number;
}

// ─── Workflow ───────────────────────────────────────────────
export interface WorkflowTrigger {
    type: 'form_submit' | 'button_click' | 'record_created' | 'record_updated' | 'record_deleted' | 'schedule' | 'webhook';
    config: Record<string, unknown>;
}

export interface WorkflowStep {
    id: string;
    type: 'send_email' | 'create_record' | 'update_record' | 'delete_record' | 'condition' | 'delay' | 'webhook' | 'ai_action';
    config: Record<string, unknown>;
    nextStep?: string;
    nextStepTrue?: string;
    nextStepFalse?: string;
}

export interface Workflow {
    id: string;
    name: string;
    active: boolean;
    trigger: WorkflowTrigger;
    steps: WorkflowStep[];
}

// ─── Project ────────────────────────────────────────────────
export interface Project {
    id: string;
    name: string;
    description?: string;
    icon?: string;
    theme: AppTheme;
    pages: Page[];
    dataSources: DataSource[];
    queries: Query[];
    workflows: Workflow[];
    createdAt: string;
    updatedAt: string;
}
