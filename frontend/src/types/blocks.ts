// ─── Block Type Definitions ─────────────────────────────────
export type BlockType =
  // Data
  | 'table' | 'list' | 'list-details' | 'kanban' | 'calendar' | 'chart'
  // Input (Forms)
  | 'form'
  // Content (Composite Sections)
  | 'hero' | 'cta' | 'features' | 'pricing' | 'stats'
  | 'gallery' | 'faq' | 'testimonials' | 'timeline' | 'contact'
  // Basic Elements
  | 'text' | 'image' | 'button' | 'section-header'
  // Layout
  | 'container' | 'split' | 'tabs' | 'modal'
  // Auth & Utility
  | 'login' | 'signup' | 'forgot-password' | 'user-profile' | 'error-404' | 'access-denied'
  // Navigation
  | 'navbar' | 'footer' | 'sidebar-nav';

export type BlockCategory =
  | 'data' | 'input' | 'content' | 'layout' | 'auth' | 'navigation';

// ─── Style Overrides ────────────────────────────────────────
export interface BlockStyles {
  // Spacing
  padding?: string;       // e.g. "20px 32px"
  margin?: string;        // e.g. "0 auto"
  maxWidth?: string;      // e.g. "1200px"
  minHeight?: string;     // e.g. "400px"
  
  // Visuals
  backgroundColor?: string;
  backgroundGradient?: string; // e.g. "linear-gradient(...)"
  backgroundImage?: string;
  backgroundSize?: 'cover' | 'contain' | 'auto';
  opacity?: number;
  shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  
  // Borders
  borderRadius?: string;
  borderColor?: string;
  borderWidth?: string;
  borderStyle?: 'solid' | 'dashed' | 'dotted' | 'none';
  
  // Typography Overrides
  textAlign?: 'right' | 'center' | 'left' | 'justify';
  fontSize?: string;
  fontWeight?: string;
  color?: string;
  lineHeight?: string;
  letterSpacing?: string;
}

// ─── Data Binding ───────────────────────────────────────────
export interface ListBlockField {
  key: string;
  label: string;
  type: 'heading' | 'text' | 'tag' | 'image' | 'label-value' | 'icon' | 'date' | 'number';
  binding?: string;
  showLabel?: boolean;
  visible?: boolean;
}

export interface BlockDataBinding {
  dataSourceId?: string;
  tableName?: string;
  queryId?: string;
  
  // Write-back (Forms/Tables)
  writeTable?: string;
  onSubmitWorkflowId?: string;
  
  // Field Mapping (UI Field -> Table Column)
  fieldMappings: Record<string, string>;
  visibleColumns?: string[];
  
  // Collection Logic
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  filter?: Record<string, any>;
  
  // Master-Detail
  masterBlockId?: string;
  detailFilterField?: string; // Field in current block to match against master selection
  
  // Security
  rlsConfig?: { role: string; filterField: string; filterValue: string }[];
}


// ─── Events & Actions ─────────────────────────────────────────
export type BlockActionType = 'navigate' | 'open_modal' | 'close_modal' | 'run_workflow' | 'api_call';

export interface BlockAction {
  action: BlockActionType;
  targetId?: string;      // e.g. page ID, modal block ID, or workflow ID
  url?: string;           // external URL or internal path
  payload?: Record<string, unknown>; // additional data for the action
}

export interface BlockEvents {
  onClick?: BlockAction;
  onHover?: BlockAction;
  onSubmit?: BlockAction;     // For forms
  onRowClick?: BlockAction;   // For tables/lists
}

// ─── Visibility Rules ───────────────────────────────────────
export interface BlockVisibilityRule {
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than';
  value: string;
}

export type BlockVisibility = {
  isEnabled: boolean;
  matchAll: boolean; // true = AND, false = OR
  rules: BlockVisibilityRule[];
};

// ─── Block Definition ───────────────────────────────────────
export interface Block {
  id: string;
  type: BlockType;
  label: string;      // Display name in editor
  order: number;
  props: Record<string, unknown>;
  styles: BlockStyles;
  dataBinding?: BlockDataBinding;  // Data source binding (replaces queryId)
  events?: BlockEvents; // Interaction events
  visibility?: BlockVisibility; // Conditional visibility rules
  visible?: boolean;   // Legacy visible toggle (can be deprecated or kept as fallback)
  children?: string[]; // Nested block IDs (for containers)
}

// ─── Block Registry Entry ───────────────────────────────────
export interface BlockRegistryEntry {
  type: BlockType;
  category: BlockCategory;
  label: string;
  labelAr: string;
  icon: string;        // Lucide icon name
  description: string;
  descriptionAr: string;
  defaultProps: Record<string, unknown>;
  defaultStyles: BlockStyles;
}

// ─── Block categories for the sidebar ───────────────────────
export interface BlockCategoryGroup {
  id: BlockCategory;
  label: string;
  labelAr: string;
  blocks: BlockRegistryEntry[];
}
