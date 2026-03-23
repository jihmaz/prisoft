import { pgTable, text, timestamp, jsonb, boolean, uuid } from 'drizzle-orm/pg-core';

// ─── Users ──────────────────────────────────────────────────
export const users = pgTable('users', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: text('role').notNull().default('user'), // 'admin' | 'user'
    avatar: text('avatar'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Projects ───────────────────────────────────────────────
export const projects = pgTable('projects', {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    icon: text('icon'),
    theme: jsonb('theme').notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Pages ──────────────────────────────────────────────────
export const pages = pgTable('pages', {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'cascade' }).notNull(),
    name: text('name').notNull(),
    path: text('path').notNull(),
    icon: text('icon'),
    blocks: jsonb('blocks').notNull().default([]),
    isHomePage: boolean('is_home_page').default(false),
    order: text('order').default('0'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Data Sources ───────────────────────────────────────────
export const dataSources = pgTable('datasources', {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'cascade' }).notNull(),
    name: text('name').notNull(),
    type: text('type').notNull(), // 'postgresql' | 'mysql' | 'rest-api'
    credentialsEncrypted: text('credentials_encrypted').notNull(),
    connected: boolean('connected').default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ─── Queries ────────────────────────────────────────────────
export const queries = pgTable('queries', {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'cascade' }).notNull(),
    name: text('name').notNull(),
    dataSourceId: uuid('data_source_id').references(() => dataSources.id),
    type: text('type').notNull(), // 'sql' | 'api'
    config: jsonb('config').notNull().default({}),
    runOnLoad: boolean('run_on_load').default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ─── Workflows ──────────────────────────────────────────────
export const workflows = pgTable('workflows', {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'cascade' }).notNull(),
    name: text('name').notNull(),
    active: boolean('active').default(false),
    trigger: jsonb('trigger').notNull().default({}),
    steps: jsonb('steps').notNull().default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Workflow Logs ──────────────────────────────────────────
export const workflowLogs = pgTable('workflow_logs', {
    id: uuid('id').primaryKey().defaultRandom(),
    workflowId: uuid('workflow_id').references(() => workflows.id, { onDelete: 'cascade' }).notNull(),
    status: text('status').notNull(), // 'success' | 'failed' | 'running'
    stepsLog: jsonb('steps_log').notNull().default([]),
    duration: text('duration'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ─── Templates ──────────────────────────────────────────────
export const templates = pgTable('templates', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    description: text('description'),
    category: text('category').notNull(),
    icon: text('icon'),
    definition: jsonb('definition').notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});
