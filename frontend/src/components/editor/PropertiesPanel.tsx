'use client';

import React, { useState } from 'react';
import { useEditorStore } from '@/store/editor-store';
import { Block, BlockAction, ListBlockField, BlockStyles } from '@/types/blocks';
import { useBlockData } from '@/hooks/useBlockData';
import { 
    X, Settings2, Palette, Sparkles, Database, Link2, Zap, User, Mail, 
    Shield, Trash2 as TrashIcon, Plus as PlusIcon, Check, Eye, EyeOff, 
    Phone, Hash, Calendar, Maximize, AlignLeft, AlignCenter, AlignRight, 
    AlignJustify, Type, Layers, Box, MousePointer2 
} from 'lucide-react';

// ─── Styled Components (Standardized UI) ─────────────────────

const PanelContainer = ({ children }: { children: React.ReactNode }) => (
    <div style={{
        width: '320px', height: '100vh', background: 'var(--card)', borderLeft: '1px solid var(--border-color)',
        display: 'flex', flexDirection: 'column', overflowY: 'auto', borderRight: '1px solid var(--border-color)'
    }}>
        {children}
    </div>
);

const PanelHeader = ({ title, onClose }: { title: string, onClose: () => void }) => (
    <div style={{
        padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex',
        alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0,
        background: 'var(--card)', zIndex: 10
    }}>
        <h2 style={{ fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'white' }}>{title}</h2>
        <button onClick={onClose} style={{
            background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', padding: '4px'
        }}><X size={18} /></button>
    </div>
);

const TabButton = ({ active, onClick, icon: Icon, label }: any) => (
    <button onClick={onClick} style={{
        flex: 1, padding: '12px', background: active ? 'rgba(108,92,231,0.1)' : 'transparent',
        border: 'none', borderBottom: `2px solid ${active ? '#6C5CE7' : 'transparent'}`,
        color: active ? 'white' : 'rgba(255,255,255,0.4)', cursor: 'pointer',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
        transition: 'all 0.2s'
    }}>
        <Icon size={18} />
        <span style={{ fontSize: '10px', fontWeight: 600 }}>{label}</span>
    </button>
);

const SectionLabel = ({ children, style }: { children: React.ReactNode, style?: React.CSSProperties }) => (
    <h3 style={{
        fontSize: '11px', fontWeight: 800, color: 'rgba(255,255,255,0.25)',
        textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px', marginTop: '24px', ...style
    }}>{children}</h3>
);

const FieldLabel = ({ children, small, style }: { children: React.ReactNode, small?: boolean, style?: React.CSSProperties }) => (
    <label style={{
        display: 'block', fontSize: small ? '11px' : 'var(--fs-md)',
        fontWeight: 600, color: 'rgba(255,255,255,0.5)', marginBottom: '6px', ...style
    }}>{children}</label>
);

const StyledInput = ({ value, onChange, placeholder, type = 'text', style }: any) => (
    <input
        type={type} value={value} placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
        style={{
            width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border-color)', borderRadius: 'var(--r-md)',
            color: 'white', fontSize: 'var(--fs-md)', outline: 'none', boxSizing: 'border-box',
            ...style
        }}
    />
);

const StyledSelect = ({ value, onChange, options, style }: any) => (
    <select
        value={value} onChange={e => onChange(e.target.value)}
        style={{
            width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border-color)', borderRadius: 'var(--r-md)',
            color: 'white', fontSize: 'var(--fs-md)', outline: 'none', cursor: 'pointer', boxSizing: 'border-box',
            ...style
        }}
    >
        {options.map((opt: any) => (
            <option key={opt.value} value={opt.value} style={{ background: '#1A1D23' }}>{opt.label}</option>
        ))}
    </select>
);

const PropToggle = ({ label, value, onChange }: any) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
        <span style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.7)' }}>{label}</span>
        <div
            onClick={() => onChange(!value)}
            style={{
                width: '36px', height: '20px', borderRadius: '20px',
                background: value ? '#6C5CE7' : 'rgba(255,255,255,0.1)',
                position: 'relative', cursor: 'pointer', transition: 'all 0.2s'
            }}
        >
            <div style={{
                width: '14px', height: '14px', borderRadius: '50%', background: 'white',
                position: 'absolute', top: '3px', left: value ? '19px' : '3px',
                transition: 'all 0.2s', boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
            }} />
        </div>
    </div>
);

const PropText = ({ label, value, onChange, placeholder }: any) => (
    <div style={{ marginBottom: '16px' }}>
        <FieldLabel>{label}</FieldLabel>
        <StyledInput value={value} onChange={onChange} placeholder={placeholder} />
    </div>
);

const PropSelect = ({ label, value, onChange, options }: any) => (
    <div style={{ marginBottom: '16px' }}>
        <FieldLabel>{label}</FieldLabel>
        <StyledSelect value={value} onChange={onChange} options={options} />
    </div>
);

const ColorPicker = ({ label, value, onChange }: any) => (
    <div style={{ marginBottom: '16px' }}>
        <FieldLabel>{label}</FieldLabel>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <div style={{
                width: '32px', height: '32px', borderRadius: 'var(--r-sm)', background: value || 'transparent',
                border: '2px solid rgba(255,255,255,0.1)', position: 'relative', cursor: 'pointer', overflow: 'hidden'
            }}>
                <input
                    type="color" value={value || '#ffffff'} onChange={e => onChange(e.target.value)}
                    style={{ position: 'absolute', top: '-10px', left: '-10px', width: '60px', height: '60px', cursor: 'pointer', opacity: 0 }}
                />
            </div>
            <StyledInput value={value || ''} onChange={onChange} placeholder="#HEX" />
        </div>
    </div>
);

// ─── Standardized Property Groups ────────────────────────────

function LayoutPropGroup({ styles, updateStyle }: { styles: BlockStyles, updateStyle: (s: any) => void }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <SectionLabel style={{ marginTop: 0 }}><Maximize size={12} style={{ marginLeft: '6px' }} /> المساحات (Layout)</SectionLabel>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                    <FieldLabel small>الهامش الداخلي (Padding)</FieldLabel>
                    <StyledInput value={styles.padding || ''} onChange={(v: any) => updateStyle({ padding: v })} placeholder="20px 32px" />
                </div>
                <div>
                    <FieldLabel small>الهامش الخارجي (Margin)</FieldLabel>
                    <StyledInput value={styles.margin || ''} onChange={(v: any) => updateStyle({ margin: v })} placeholder="0 auto" />
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                    <FieldLabel small>أقصى عرض (Max Width)</FieldLabel>
                    <StyledInput value={styles.maxWidth || ''} onChange={(v: any) => updateStyle({ maxWidth: v })} placeholder="1200px" />
                </div>
                <div>
                    <FieldLabel small>أقل ارتفاع (Min Height)</FieldLabel>
                    <StyledInput value={styles.minHeight || ''} onChange={(v: any) => updateStyle({ minHeight: v })} placeholder="400px" />
                </div>
            </div>
        </div>
    );
}

function VisualPropGroup({ styles, updateStyle }: { styles: BlockStyles, updateStyle: (s: any) => void }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <SectionLabel style={{ marginTop: 0 }}><Layers size={12} style={{ marginLeft: '6px' }} /> المظهر (Visuals)</SectionLabel>
            
            <ColorPicker label="لون الخلفية" value={styles.backgroundColor} onChange={(v: any) => updateStyle({ backgroundColor: v })} />
            
            <div style={{ marginBottom: '12px' }}>
                <FieldLabel small>تدرج الخلفية (Gradient)</FieldLabel>
                <StyledInput value={styles.backgroundGradient || ''} onChange={(v: any) => updateStyle({ backgroundGradient: v })} placeholder="linear-gradient(...)" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                    <FieldLabel small>تدوير الحواف</FieldLabel>
                    <StyledInput value={styles.borderRadius || ''} onChange={(v: any) => updateStyle({ borderRadius: v })} placeholder="12px" />
                </div>
                <div>
                    <FieldLabel small>الشفافية (0-1)</FieldLabel>
                    <StyledInput type="number" step="0.1" min="0" max="1" value={styles.opacity ?? 1} onChange={(v: any) => updateStyle({ opacity: parseFloat(v) })} />
                </div>
            </div>

            <div>
                <FieldLabel small>الظل (Shadow)</FieldLabel>
                <StyledSelect 
                    value={styles.shadow || 'none'} 
                    onChange={(v: any) => updateStyle({ shadow: v })}
                    options={[
                        { value: 'none', label: 'بدون ظل' },
                        { value: 'sm', label: 'خفيف (Small)' },
                        { value: 'md', label: 'متوسط (Medium)' },
                        { value: 'lg', label: 'كبير (Large)' },
                        { value: 'xl', label: 'ضخم (Extra Large)' }
                    ]}
                />
            </div>
        </div>
    );
}

function BorderPropGroup({ styles, updateStyle }: { styles: BlockStyles, updateStyle: (s: any) => void }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <SectionLabel style={{ marginTop: 0 }}><Box size={12} style={{ marginLeft: '6px' }} /> الحدود (Borders)</SectionLabel>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                    <FieldLabel small>عرض الحد</FieldLabel>
                    <StyledInput value={styles.borderWidth || ''} onChange={(v: any) => updateStyle({ borderWidth: v })} placeholder="1px" />
                </div>
                <div>
                    <FieldLabel small>نمط الحد</FieldLabel>
                    <StyledSelect 
                        value={styles.borderStyle || 'none'} 
                        onChange={(v: any) => updateStyle({ borderStyle: v })}
                        options={[
                            { value: 'none', label: 'بدون' },
                            { value: 'solid', label: 'متصل' },
                            { value: 'dashed', label: 'مقطع' },
                            { value: 'dotted', label: 'نقاط' }
                        ]}
                    />
                </div>
            </div>
            <ColorPicker label="لون الحد" value={styles.borderColor} onChange={(v: any) => updateStyle({ borderColor: v })} />
        </div>
    );
}

function TypographyPropGroup({ styles, updateStyle }: { styles: BlockStyles, updateStyle: (s: any) => void }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <SectionLabel style={{ marginTop: 0 }}><Type size={12} style={{ marginLeft: '6px' }} /> الخطوط (Typography)</SectionLabel>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                    <FieldLabel small>حجم الخط</FieldLabel>
                    <StyledInput value={styles.fontSize || ''} onChange={(v: any) => updateStyle({ fontSize: v })} placeholder="16px" />
                </div>
                <div>
                    <FieldLabel small>وزن الخط</FieldLabel>
                    <StyledSelect 
                        value={styles.fontWeight || '400'} 
                        onChange={(v: any) => updateStyle({ fontWeight: v })}
                        options={[
                            { value: '300', label: 'خفيف' },
                            { value: '400', label: 'عادي' },
                            { value: '600', label: 'عريض' },
                            { value: '700', label: 'عريض جداً' },
                            { value: '800', label: 'سميك' }
                        ]}
                    />
                </div>
            </div>

            <ColorPicker label="لون النص" value={styles.color} onChange={(v: any) => updateStyle({ color: v })} />

            <div>
                <FieldLabel small>محاذاة النص</FieldLabel>
                <div style={{ display: 'flex', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '4px' }}>
                    {[
                        { id: 'right', icon: AlignRight },
                        { id: 'center', icon: AlignCenter },
                        { id: 'left', icon: AlignLeft },
                        { id: 'justify', icon: AlignJustify }
                    ].map(btn => (
                        <button
                            key={btn.id}
                            onClick={() => updateStyle({ textAlign: btn.id })}
                            style={{ 
                                flex: 1, padding: '8px', background: styles.textAlign === btn.id ? 'rgba(108,92,231,0.2)' : 'transparent',
                                border: 'none', borderRadius: '6px', color: styles.textAlign === btn.id ? '#6C5CE7' : 'rgba(255,255,255,0.3)', cursor: 'pointer'
                            }}
                        ><btn.icon size={16} style={{ margin: '0 auto' }} /></button>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ─── Main Component ─────────────────────────────────────────

export default function PropertiesPanel() {
    const { selectedBlockId, project, updateBlockProps, setSelectedBlockId } = useEditorStore();
    const [activeTab, setActiveTab] = useState<'settings' | 'style' | 'data' | 'actions' | 'visibility'>('settings');

    const block = selectedBlockId
        ? project?.pages.flatMap(p => p.blocks).find(b => b.id === selectedBlockId)
        : null;

    if (!block) return null;

    return (
        <PanelContainer>
            <PanelHeader
                title={`خصائص ${block.labelAr || block.label}`}
                onClose={() => setSelectedBlockId(null)}
            />

            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
                <TabButton active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={Settings2} label="الإعدادات" />
                <TabButton active={activeTab === 'style'} onClick={() => setActiveTab('style')} icon={Palette} label="التصميم" />
                <TabButton active={activeTab === 'data'} onClick={() => setActiveTab('data')} icon={Database} label="البيانات" />
                <TabButton active={activeTab === 'actions'} onClick={() => setActiveTab('actions')} icon={Sparkles} label="الأحداث" />
                <TabButton active={activeTab === 'visibility'} onClick={() => setActiveTab('visibility')} icon={Eye} label="الظهور" />
            </div>

            <div style={{ padding: '20px', flex: 1 }}>
                {activeTab === 'settings' && <SettingsTab block={block} updateBlockProps={updateBlockProps} />}
                {activeTab === 'style' && <StyleTab block={block} updateBlockProps={updateBlockProps} />}
                {activeTab === 'data' && <DataTab block={block} />}
                {activeTab === 'actions' && <ActionsTab block={block} updateBlockProps={updateBlockProps} />}
                {activeTab === 'visibility' && <VisibilityTab block={block} updateBlockProps={updateBlockProps} />}
            </div>
        </PanelContainer>
    );
}

// ─── Settings Tab ───────────────────────────────────────────

function SettingsTab({ block, updateBlockProps }: { block: Block, updateBlockProps: (id: string, props: any) => void }) {
    const p = (key: string, fallback = '') => (block.props[key] as string) ?? fallback;
    const pb = (key: string, fallback = false) => (block.props[key] === undefined ? fallback : block.props[key] as boolean);
    const pn = (key: string, fallback = 0) => (block.props[key] as number) ?? fallback;

    switch (block.type) {
        case 'hero':
            return (
                <div>
                    <SectionLabel>محتوى الواجهة</SectionLabel>
                    <PropText label="العنوان الرئيسي" value={p('title')} onChange={v => updateBlockProps(block.id, { title: v })} />
                    <PropText label="العنوان الفرعي" value={p('subtitle')} onChange={v => updateBlockProps(block.id, { subtitle: v })} />
                    <PropText label="نص الزر الأساسي" value={p('ctaText')} onChange={v => updateBlockProps(block.id, { ctaText: v })} />
                    <PropToggle label="إظهار الزر الثانوي" value={pb('showSecondary')} onChange={v => updateBlockProps(block.id, { showSecondary: v })} />
                    {pb('showSecondary') && <PropText label="نص الزر الثانوي" value={p('secondaryBtnText')} onChange={v => updateBlockProps(block.id, { secondaryBtnText: v })} />}

                    <SectionLabel>التنسيق</SectionLabel>
                    <PropSelect label="المحاذاة" value={p('align', 'center')} onChange={v => updateBlockProps(block.id, { align: v })} options={[{ value: 'right', label: 'يمين' }, { value: 'center', label: 'وسط' }, { value: 'left', label: 'يسار' }]} />
                    <PropSelect label="الحجم" value={p('size', 'large')} onChange={v => updateBlockProps(block.id, { size: v })} options={[{ value: 'small', label: 'صغير' }, { value: 'medium', label: 'متوسط' }, { value: 'large', label: 'كبير' }]} />
                </div>
            );

        case 'table':
            return (
                <div>
                    <SectionLabel>إعدادات الجدول</SectionLabel>
                    <PropToggle label="إظهار شريط البحث" value={pb('showSearch')} onChange={v => updateBlockProps(block.id, { showSearch: v })} />
                    <PropToggle label="تفعيل الترقيم" value={pb('showPagination')} onChange={v => updateBlockProps(block.id, { showPagination: v })} />
                    <PropToggle label="إظهار الإجراءات" value={pb('showActions')} onChange={v => updateBlockProps(block.id, { showActions: v })} />
                    <PropToggle label="زر إضافة سجل" value={pb('showAddButton')} onChange={v => updateBlockProps(block.id, { showAddButton: v })} />
                    
                    <PropSelect label="حجم الصفوف" value={p('rowSize')} onChange={v => updateBlockProps(block.id, { rowSize: v })} options={[{ value: 'compact', label: 'مضغوط' }, { value: 'normal', label: 'عادي' }, { value: 'comfortable', label: 'مريح' }]} />
                    <PropSelect label="نمط الأزرار" value={p('actionStyle')} onChange={v => updateBlockProps(block.id, { actionStyle: v })} options={[{ value: 'icons', label: 'أيقونات' }, { value: 'text', label: 'نص' }]} />
                    
                    <SectionLabel>تسميات الأعمدة</SectionLabel>
                    <TableHeadersEditor block={block} updateBlockProps={updateBlockProps} />
                </div>
            );

        case 'list':
            return (
                <div>
                    <SectionLabel>تنسيق القائمة</SectionLabel>
                    <PropSelect label="نمط العرض" value={p('listLayout')} onChange={v => updateBlockProps(block.id, { listLayout: v })} options={[{ value: 'list', label: 'قائمة' }, { value: 'grid', label: 'شبكة' }]} />
                    <PropSelect label="اتجاه البطاقة" value={p('cardLayout')} onChange={v => updateBlockProps(block.id, { cardLayout: v })} options={[{ value: 'horizontal', label: 'أفقي' }, { value: 'vertical', label: 'رأسي' }]} />
                    <PropToggle label="شريط البحث" value={pb('showSearch')} onChange={v => updateBlockProps(block.id, { showSearch: v })} />
                    
                    <SectionLabel>الحقول (Mapping)</SectionLabel>
                    <ListFieldsEditor block={block} updateBlockProps={updateBlockProps} />
                </div>
            );

        case 'form':
            return (
                <div>
                    <SectionLabel>إعدادات النموذج</SectionLabel>
                    <PropToggle label="إظهار العنوان" value={pb('showTitle')} onChange={v => updateBlockProps(block.id, { showTitle: v })} />
                    {pb('showTitle') && <PropText label="عنوان النموذج" value={p('title')} onChange={v => updateBlockProps(block.id, { title: v })} />}
                    <PropText label="نص زر الإرسال" value={p('submitLabel')} onChange={v => updateBlockProps(block.id, { submitLabel: v })} />
                    <PropSelect label="عدد الأعمدة" value={String(pn('gridCols'))} onChange={v => updateBlockProps(block.id, { gridCols: parseInt(v) })} options={[{ value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }]} />

                    <SectionLabel>الحقول</SectionLabel>
                    <FormFieldsEditor block={block} updateBlockProps={updateBlockProps} />
                </div>
            );

        case 'chart':
            return (
                <div>
                    <SectionLabel>إعدادات الرسم</SectionLabel>
                    <PropSelect label="نوع الرسم" value={p('chartType')} onChange={v => updateBlockProps(block.id, { chartType: v })} options={[{ value: 'bar', label: 'أعمدة' }, { value: 'line', label: 'خطوط' }, { value: 'pie', label: 'دائري' }]} />
                    <PropSelect label="نظام الألوان" value={p('colorScheme')} onChange={v => updateBlockProps(block.id, { colorScheme: v })} options={[{ value: 'purple', label: 'أرجواني' }, { value: 'blue', label: 'أزرق' }, { value: 'green', label: 'أخضر' }, { value: 'multi', label: 'متعدد' }]} />
                    <div>
                        <FieldLabel small>الارتفاع (px)</FieldLabel>
                        <StyledInput type="number" value={pn('height')} onChange={(v: any) => updateBlockProps(block.id, { height: parseInt(v) })} />
                    </div>
                    <PropToggle label="إظهار الشبكة" value={pb('showGrid')} onChange={v => updateBlockProps(block.id, { showGrid: v })} />
                    <PropToggle label="إظهار التسميات" value={pb('showLabels')} onChange={v => updateBlockProps(block.id, { showLabels: v })} />
                </div>
            );

        case 'section-header':
            return (
                <div>
                    <SectionLabel>محتوى العنوان</SectionLabel>
                    <PropText label="العنوان الرئيسي" value={p('title')} onChange={v => updateBlockProps(block.id, { title: v })} />
                    <PropText label="العنوان الفرعي" value={p('subtitle')} onChange={v => updateBlockProps(block.id, { subtitle: v })} />
                    <PropSelect label="المحاذاة" value={p('align', 'center')} onChange={v => updateBlockProps(block.id, { align: v })} options={[{ value: 'right', label: 'يمين' }, { value: 'center', label: 'وسط' }, { value: 'left', label: 'يسار' }]} />
                    <PropSelect label="الحجم" value={p('size', 'medium')} onChange={v => updateBlockProps(block.id, { size: v })} options={[{ value: 'small', label: 'صغير' }, { value: 'medium', label: 'متوسط' }, { value: 'large', label: 'كبير' }]} />
                </div>
            );

        case 'list-details':
            return (
                <div>
                    <SectionLabel>إعدادات التفاصيل</SectionLabel>
                    <PropSelect label="التخطيط" value={p('layout', 'standard')} onChange={v => updateBlockProps(block.id, { layout: v })} options={[{ value: 'standard', label: 'قياسي' }, { value: 'split', label: 'منقسم' }]} />
                    <PropToggle label="إظهار الحقول الثانوية" value={pb('showSecondary', true)} onChange={v => updateBlockProps(block.id, { showSecondary: v })} />

                    <SectionLabel>الحقول الرئيسية (Main)</SectionLabel>
                    <ListFieldsEditor block={block} updateBlockProps={updateBlockProps} fieldKey="mainFields" />
                    
                    <SectionLabel>الحقول الثانوية (Secondary)</SectionLabel>
                    <ListFieldsEditor block={block} updateBlockProps={updateBlockProps} fieldKey="secondaryFields" />
                </div>
            );

        case 'stats':
            return (
                <div>
                    <SectionLabel>إعدادات الإحصائيات</SectionLabel>
                    <PropSelect label="عدد الأعمدة" value={String(pn('columns', 3))} onChange={v => updateBlockProps(block.id, { columns: parseInt(v) })} options={[{ value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }]} />
                    <PropToggle label="إظهار الأيقونات" value={pb('showIcons', true)} onChange={v => updateBlockProps(block.id, { showIcons: v })} />
                    <PropToggle label="إظهار نسبة التغير" value={pb('showChange', true)} onChange={v => updateBlockProps(block.id, { showChange: v })} />
                </div>
            );

        case 'features':
            return (
                <div>
                    <SectionLabel>إعدادات المميزات</SectionLabel>
                    <PropSelect label="عدد الأعمدة" value={String(pn('columns', 3))} onChange={v => updateBlockProps(block.id, { columns: parseInt(v) })} options={[{ value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }]} />
                </div>
            );

        case 'navbar':
            return (
                <div>
                    <SectionLabel>شريط التنقل</SectionLabel>
                    <PropText label="اسم العلامة التجارية" value={p('brand')} onChange={v => updateBlockProps(block.id, { brand: v })} />
                    <PropSelect label="موقع الشعار" value={p('logoPosition')} onChange={v => updateBlockProps(block.id, { logoPosition: v })} options={[{ value: 'right', label: 'يمين' }, { value: 'left', label: 'يسار' }, { value: 'center', label: 'وسط' }]} />
                    <PropSelect label="نوع الخلفية" value={p('bg')} onChange={v => updateBlockProps(block.id, { bg: v })} options={[{ value: 'blur', label: 'شفاف مشوش' }, { value: 'solid', label: 'لون ثابت' }, { value: 'transparent', label: 'شفاف تماماً' }]} />
                    <PropToggle label="إظهار زر الدخول" value={pb('showLogin')} onChange={v => updateBlockProps(block.id, { showLogin: v })} />
                </div>
            );

        case 'button':
            return (
                <div>
                    <SectionLabel>خصائص الزر</SectionLabel>
                    <PropText label="نص الزر" value={p('label')} onChange={v => updateBlockProps(block.id, { label: v })} />
                    <PropSelect label="النمط" value={p('variant')} onChange={v => updateBlockProps(block.id, { variant: v })} options={[{ value: 'primary', label: 'أساسي' }, { value: 'secondary', label: 'ثانوي' }, { value: 'outline', label: 'حدود' }, { value: 'ghost', label: 'شفاف' }, { value: 'danger', label: 'تنبيه' }]} />
                    <PropSelect label="الحجم" value={p('size')} onChange={v => updateBlockProps(block.id, { size: v })} options={[{ value: 'small', label: 'صغير' }, { value: 'medium', label: 'متوسط' }, { value: 'large', label: 'كبير' }]} />
                    <PropSelect label="العرض" value={p('width')} onChange={v => updateBlockProps(block.id, { width: v })} options={[{ value: 'auto', label: 'تلقائي' }, { value: 'full', label: 'كامل العرض' }]} />
                </div>
            );

        case 'sidebar-nav':
            return (
                <div>
                    <SectionLabel>القائمة الجانبية</SectionLabel>
                    <PropText label="العلامة التجارية" value={p('brand')} onChange={v => updateBlockProps(block.id, { brand: v })} />
                    <PropToggle label="قابلة للطي" value={pb('collapsible', true)} onChange={v => updateBlockProps(block.id, { collapsible: v })} />
                    
                    <SectionLabel>الصفحات المعروضة</SectionLabel>
                    <SidebarPagesEditor block={block} updateBlockProps={updateBlockProps} />
                </div>
            );

        default:
            return <div style={{ textAlign: 'center', padding: '20px', color: 'rgba(255,255,255,0.2)' }}>هذا النوع من الكتل لا يملك إعدادات خاصة حالياً.</div>;
    }
}

// ─── Style Tab (Refactored to Groups) ─────────────────────────

function StyleTab({ block, updateBlockProps }: { block: Block, updateBlockProps: (id: string, props: any) => void }) {
    const s = block.styles || {};

    const updateStyle = (updates: any) => {
        updateBlockProps(block.id, { styles: { ...s, ...updates } });
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
            <LayoutPropGroup styles={s} updateStyle={updateStyle} />
            <VisualPropGroup styles={s} updateStyle={updateStyle} />
            <BorderPropGroup styles={s} updateStyle={updateStyle} />
            <TypographyPropGroup styles={s} updateStyle={updateStyle} />
        </div>
    );
}

// ─── Data Tab ───────────────────────────────────────────────

function DataTab({ block }: { block: Block }) {
    const project = useEditorStore(s => s.project);
    const workflows = project?.workflows || [];
    const dataSources = project?.dataSources || [];
    const otherBlocks = project?.pages.flatMap(p => p.blocks).filter(b => b.id !== block.id) || [];

    const binding = block.dataBinding || { fieldMappings: {} };
    const selectedDsId = binding.dataSourceId;
    const selectedTable = binding.tableName;
    const selectedQueryId = binding.queryId;

    const { tableNames, columns: tableColumns, loading: dsLoading } = useBlockData(block);

    const isDataBlock = ['table', 'list', 'list-details', 'chart', 'kanban', 'calendar', 'stats'].includes(block.type);
    const isFormBlock = block.type === 'form';

    const setBinding = (updates: any) => {
        useEditorStore.getState().updateBlockDataBinding(block.id, { ...binding, ...updates });
    };

    const clearBinding = () => {
        useEditorStore.getState().updateBlockDataBinding(block.id, { dataSourceId: '', tableName: '', queryId: '', fieldMappings: {} });
    };

    const dsQueries = dataSources.find(ds => ds.id === selectedDsId)?.queries || [];

    if (!isDataBlock && !isFormBlock) {
        return <div style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.3)', textAlign: 'center', padding: '40px 0' }}>هذا العنصر لا يدعم ربط البيانات المباشر.</div>;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Step 1: Source */}
            <div>
                <SectionLabel>① مصدر البيانات</SectionLabel>
                <StyledSelect
                    value={selectedDsId || ''}
                    onChange={(v: string) => setBinding({ dataSourceId: v, tableName: '', queryId: '' })}
                    options={[
                        { value: '', label: '— اختر مصدر البيانات —' },
                        ...dataSources.map(ds => ({ value: ds.id, label: `${ds.name} (${ds.type})` }))
                    ]}
                />

                {selectedDsId && (
                    <div style={{ display: 'flex', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--r-md)', padding: '4px', marginTop: '12px' }}>
                        <button
                            onClick={() => setBinding({ queryId: '', tableName: '' })}
                            style={{ flex: 1, padding: '8px', border: 'none', borderRadius: '4px', background: !selectedQueryId ? '#6C5CE7' : 'transparent', color: 'white', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                        >جداول</button>
                        <button
                            onClick={() => setBinding({ tableName: '', queryId: dsQueries[0]?.id || '' })}
                            style={{ flex: 1, padding: '8px', border: 'none', borderRadius: '4px', background: selectedQueryId ? '#6C5CE7' : 'transparent', color: 'white', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                        >استعلامات</button>
                    </div>
                )}
            </div>

            {/* Step 2: Selection */}
            {selectedDsId && (
                <div>
                    <SectionLabel>② تحديد البيانات</SectionLabel>
                    {!selectedQueryId ? (
                        <StyledSelect
                            value={selectedTable || ''}
                            onChange={(v: string) => setBinding({ tableName: v })}
                            options={[
                                { value: '', label: '— اختر الجدول —' },
                                ...(tableNames || []).map(t => ({ value: t, label: t }))
                            ]}
                        />
                    ) : (
                        <StyledSelect
                            value={selectedQueryId || ''}
                            onChange={(v: string) => setBinding({ queryId: v })}
                            options={[
                                { value: '', label: '— اختر الاستعلام —' },
                                ...dsQueries.map(q => ({ value: q.id, label: q.name }))
                            ]}
                        />
                    )}
                </div>
            )}

            {/* Step 3: Form Config */}
            {isFormBlock && selectedTable && (
                <div>
                    <SectionLabel>③ إعدادات الحفظ</SectionLabel>
                    <FieldLabel small>الجدول المستهدف</FieldLabel>
                    <StyledSelect
                        value={binding.writeTable || selectedTable}
                        onChange={(v: string) => setBinding({ writeTable: v })}
                        options={tableNames.map(t => ({ value: t, label: t }))}
                    />
                    <div style={{ marginTop: '12px' }}>
                        <FieldLabel small>Workflow الحفظ</FieldLabel>
                        <StyledSelect
                            value={binding.onSubmitWorkflowId || ''}
                            onChange={(v: string) => setBinding({ onSubmitWorkflowId: v })}
                            options={[
                                { value: '', label: '— بدون Workflow —' },
                                ...workflows.map(w => ({ value: w.id, label: w.name }))
                            ]}
                        />
                    </div>
                </div>
            )}

            {/* Step 4: Relation */}
            {isDataBlock && (selectedTable || selectedQueryId) && (
                <div>
                    <SectionLabel>③ علاقة البيانات (Master-Detail)</SectionLabel>
                    <FieldLabel small>الربط مع كتلة أخرى</FieldLabel>
                    <StyledSelect
                        value={binding.masterBlockId || ''}
                        onChange={(v: string) => setBinding({ masterBlockId: v || undefined })}
                        options={[
                            { value: '', label: '— لا يوجد ربط —' },
                            ...otherBlocks.map(b => ({ value: b.id, label: `${b.labelAr || b.label} (${b.type})` }))
                        ]}
                    />
                    {binding.masterBlockId && (
                        <div style={{ marginTop: '12px' }}>
                            <FieldLabel small>حقل التصفية المحلي</FieldLabel>
                            <StyledSelect
                                value={binding.detailFilterField || ''}
                                onChange={(v: string) => setBinding({ detailFilterField: v })}
                                options={[
                                    { value: '', label: '— اختر حقل —' },
                                    ...tableColumns.map(c => ({ value: c, label: c }))
                                ]}
                            />
                        </div>
                    )}
                </div>
            )}

            {selectedDsId && (
                <button onClick={clearBinding} style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'rgba(255,100,100,0.05)', border: '1px solid rgba(255,100,100,0.1)', color: '#FF6B6B', fontSize: '12px', cursor: 'pointer', marginTop: '12px' }}>
                    إزالة ربط البيانات
                </button>
            )}
        </div>
    );
}

// ─── Internal Sub-Editors ──────────────────────────────────

function TableHeadersEditor({ block, updateBlockProps }: any) {
    const { columns } = useBlockData(block);
    const labels = (block.props.columnLabels as any) || {};
    if (!columns.length) return null;
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {columns.map(c => (
                <div key={c} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', width: '60px', overflow: 'hidden' }}>{c}</span>
                    <StyledInput value={labels[c] || ''} onChange={(v: string) => updateBlockProps(block.id, { columnLabels: { ...labels, [c]: v } })} placeholder="تسمية..." />
                </div>
            ))}
        </div>
    );
}

function ListFieldsEditor({ block, updateBlockProps }: any) {
    const { columns } = useBlockData(block);
    const renderSection = (title: string, section: 'mainFields' | 'secondaryFields') => {
        const fields = (block.props[section] as any[]) || [];
        return (
            <div style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <FieldLabel small style={{ marginBottom: 0 }}>{title}</FieldLabel>
                    <button onClick={() => updateBlockProps(block.id, { [section]: [...fields, { key: '', label: 'حقل جديد', type: 'text', visible: true }] })} style={{ background: 'none', border: 'none', color: '#6C5CE7', cursor: 'pointer', fontSize: '11px' }}>+ إضافة</button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {fields.map((f, i) => (
                        <div key={i} style={{ padding: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                <button onClick={() => {
                                    const next = [...fields];
                                    next[i] = { ...f, visible: !f.visible };
                                    updateBlockProps(block.id, { [section]: next });
                                }} style={{ background: 'none', border: 'none', color: f.visible ? '#6C5CE7' : 'rgba(255,255,255,0.2)', cursor: 'pointer' }}>{f.visible ? <Eye size={14} /> : <EyeOff size={14} />}</button>
                                <button onClick={() => updateBlockProps(block.id, { [section]: fields.filter((_, idx) => idx !== i) })} style={{ background: 'none', border: 'none', color: 'rgba(255,100,100,0.4)', cursor: 'pointer', fontSize: '10px' }}>حذف</button>
                            </div>
                            <StyledInput value={f.label} onChange={(v: string) => {
                                const next = [...fields];
                                next[i] = { ...f, label: v };
                                updateBlockProps(block.id, { [section]: next });
                            }} placeholder="التسمية" style={{ marginBottom: '6px', fontSize: '12px', padding: '6px 8px' }} />
                            <StyledSelect 
                                value={f.binding || f.key || ''} 
                                onChange={(v: string) => {
                                    const next = [...fields];
                                    next[i] = { ...f, binding: v, key: v };
                                    updateBlockProps(block.id, { [section]: next });
                                }}
                                options={[{ value: '', label: '— الحقل —' }, ...columns.map(c => ({ value: c, label: c }))]}
                                style={{ fontSize: '12px', padding: '6px 8px' }}
                            />
                        </div>
                    ))}
                </div>
            </div>
        );
    };
    return (
        <div>
            {renderSection('الحقول الرئيسية', 'mainFields')}
            {renderSection('الحقول الإضافية', 'secondaryFields')}
        </div>
    );
}

function FormFieldsEditor({ block, updateBlockProps }: any) {
    const fields = (block.props.fields as any[]) || [];
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {fields.map((f, i) => (
                <div key={i} style={{ padding: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)', position: 'relative' }}>
                    <button onClick={() => updateBlockProps(block.id, { fields: fields.filter((_, idx) => idx !== i) })} style={{ position: 'absolute', top: '6px', left: '6px', background: 'none', border: 'none', color: 'rgba(255,100,100,0.4)', cursor: 'pointer' }}><TrashIcon size={14}/></button>
                    <StyledInput value={f.label} onChange={(v: string) => {
                        const next = [...fields];
                        next[i] = { ...f, label: v };
                        updateBlockProps(block.id, { fields: next });
                    }} placeholder="اسم الحقل" style={{ marginBottom: '6px', fontSize: '12px' }} />
                    <div style={{ display: 'flex', gap: '6px' }}>
                        <StyledSelect 
                            value={f.type || 'text'} 
                            onChange={(v: string) => {
                                const next = [...fields];
                                next[i] = { ...f, type: v };
                                updateBlockProps(block.id, { fields: next });
                            }}
                            options={[{ value: 'text', label: 'نص' }, { value: 'number', label: 'رقم' }, { value: 'email', label: 'بريد' }, { value: 'date', label: 'تاريخ' }, { value: 'textarea', label: 'نص طويل' }]}
                            style={{ flex: 1, fontSize: '11px', padding: '4px 6px' }}
                        />
                        <StyledSelect 
                            value={String(f.colSpan || 1)} 
                            onChange={(v: string) => {
                                const next = [...fields];
                                next[i] = { ...f, colSpan: parseInt(v) };
                                updateBlockProps(block.id, { fields: next });
                            }}
                            options={[{ value: '1', label: 'عرض 1' }, { value: '2', label: 'عرض 2' }, { value: '3', label: 'عرض 3' }]}
                            style={{ flex: 1, fontSize: '11px', padding: '4px 6px' }}
                        />
                    </div>
                </div>
            ))}
            <button onClick={() => updateBlockProps(block.id, { fields: [...fields, { key: `f_${Date.now()}`, label: 'حقل جديد', type: 'text', colSpan: 1 }] })} style={{ padding: '8px', borderRadius: '8px', background: 'rgba(108,92,231,0.1)', border: '1px dashed #6C5CE7', color: '#8B7CF8', cursor: 'pointer', fontSize: '12px' }}>+ إضافة حقل</button>
        </div>
    );
}

function VisibilityTab({ block, updateBlockProps }: { block: Block, updateBlockProps: (id: string, props: any) => void }) {
    const visibility = block.visibility || { isEnabled: false, matchAll: true, rules: [] };

    const updateVisibility = (updates: any) => {
        updateBlockProps(block.id, { visibility: { ...visibility, ...updates } });
    };

    const addRule = () => {
        updateVisibility({ rules: [...visibility.rules, { field: 'user.role', operator: 'equals', value: 'admin' }] });
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <SectionLabel style={{ marginTop: 0 }}><Eye size={12} style={{ marginLeft: '6px' }} /> قواعد الظهور (Visibility)</SectionLabel>
            
            <div style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <PropToggle label="تفعيل القواعد" value={visibility.isEnabled} onChange={(v: boolean) => updateVisibility({ isEnabled: v })} />
                <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.2)', marginTop: '8px' }}>عند التفعيل، سيتم إخفاء الكتلة إلا إذا انطبقت القواعد أدناه.</p>
            </div>

            {visibility.isEnabled && (
                <>
                    <div style={{ marginBottom: '12px' }}>
                        <FieldLabel small>منطق الربط</FieldLabel>
                        <StyledSelect 
                            value={visibility.matchAll ? 'and' : 'or'} 
                            onChange={(v: string) => updateVisibility({ matchAll: v === 'and' })}
                            options={[{ value: 'and', label: 'تحقق جميع القواعد (AND)' }, { value: 'or', label: 'تحقق قاعدة واحدة على الأقل (OR)' }]}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {visibility.rules.map((rule, i) => (
                            <div key={i} style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)', position: 'relative' }}>
                                <button onClick={() => updateVisibility({ rules: visibility.rules.filter((_, idx) => idx !== i) })} style={{ position: 'absolute', top: '6px', left: '6px', background: 'none', border: 'none', color: 'rgba(255,100,100,0.4)', cursor: 'pointer' }}><TrashIcon size={14}/></button>
                                
                                <div style={{ marginBottom: '8px' }}>
                                    <FieldLabel small>الحقل</FieldLabel>
                                    <StyledSelect value={rule.field} onChange={(v: string) => {
                                        const next = [...visibility.rules];
                                        next[i] = { ...rule, field: v };
                                        updateVisibility({ rules: next });
                                    }} options={[{ value: 'user.role', label: 'دور المستخدم' }, { value: 'user.email', label: 'بريد المستخدم' }]} />
                                </div>

                                <div style={{ marginBottom: '8px' }}>
                                    <FieldLabel small>العملية</FieldLabel>
                                    <StyledSelect value={rule.operator} onChange={(v: string) => {
                                        const next = [...visibility.rules];
                                        next[i] = { ...rule, operator: v };
                                        updateVisibility({ rules: next });
                                    }} options={[{ value: 'equals', label: 'يساوي' }, { value: 'not_equals', label: 'لا يساوي' }, { value: 'contains', label: 'يحتوي على' }]} />
                                </div>

                                <div>
                                    <FieldLabel small>القيمة</FieldLabel>
                                    <StyledInput value={rule.value} onChange={(v: string) => {
                                        const next = [...visibility.rules];
                                        next[i] = { ...rule, value: v };
                                        updateVisibility({ rules: next });
                                    }} placeholder="admin, guest, ..." />
                                </div>
                            </div>
                        ))}

                        <button onClick={addRule} style={{ padding: '10px', borderRadius: '8px', background: 'rgba(108,92,231,0.05)', border: '1px dashed #6C5CE7', color: '#8B7CF8', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                            <PlusIcon size={14} /> إضافة قاعدة جديدة
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}

function SidebarPagesEditor({ block, updateBlockProps }: any) {
    const project = useEditorStore(s => s.project);
    const pages = project?.pages || [];
    const currentLinks = (block.props.links as string[]) || [];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {pages.map(pg => {
                const isSelected = currentLinks.includes(pg.id);
                return (
                    <div 
                        key={pg.id} 
                        onClick={() => {
                            const next = isSelected 
                                ? currentLinks.filter(id => id !== pg.id) 
                                : [...currentLinks, pg.id];
                            updateBlockProps(block.id, { links: next });
                        }}
                        style={{ 
                            padding: '10px', background: isSelected ? 'rgba(108,92,231,0.1)' : 'rgba(255,255,255,0.02)', 
                            borderRadius: '8px', border: `1px solid ${isSelected ? '#6C5CE7' : 'var(--border-color)'}`,
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer'
                        }}
                    >
                        <span style={{ fontSize: 'var(--fs-md)', color: isSelected ? 'white' : 'rgba(255,255,255,0.5)' }}>{pg.name}</span>
                        {isSelected ? <Check size={14} color="#6C5CE7" /> : <div style={{ width: '14px' }} />}
                    </div>
                );
            })}
        </div>
    );
}

function ActionsTab({ block, updateBlockProps }: { block: Block, updateBlockProps: (id: string, props: any) => void }) {
    const project = useEditorStore(s => s.project);
    const pages = project?.pages || [];
    const events = block.events || {};

    const updateEvent = (trigger: string, action: BlockAction) => {
        updateBlockProps(block.id, { events: { ...events, [trigger]: action } });
    };

    const renderEvent = (label: string, trigger: string) => (
        <div style={{ padding: '16px', background: 'rgba(108,92,231,0.05)', borderRadius: '12px', border: '1px solid rgba(108,92,231,0.1)', marginBottom: '12px' }}>
            <FieldLabel>{label}</FieldLabel>
            <StyledSelect
                value={events[trigger]?.action || 'none'}
                onChange={(v: any) => updateEvent(trigger, { action: v })}
                options={[
                    { value: 'none', label: 'لا شيء' },
                    { value: 'navigate', label: 'انتقال لصفحة' },
                    { value: 'run_workflow', label: 'تشغيل Workflow' },
                    { value: 'api_call', label: 'طلب خارجي (API)' }
                ]}
            />

            {events[trigger]?.action === 'navigate' && (
                <div style={{ marginTop: '12px' }}>
                    <FieldLabel small>الصفحة المستهدفة</FieldLabel>
                    <StyledSelect
                        value={events[trigger]?.targetId || ''}
                        onChange={(v: string) => updateEvent(trigger, { ...events[trigger]!, targetId: v })}
                        options={[
                            { value: '', label: '— اختر الصفحة —' },
                            ...pages.map(p => ({ value: p.id, label: p.name }))
                        ]}
                    />
                </div>
            )}
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <SectionLabel style={{ marginTop: 0 }}><MousePointer2 size={12} style={{ marginLeft: '6px' }} /> التفاعلات (Interactions)</SectionLabel>
            
            {renderEvent('عند النقر (onClick)', 'onClick')}
            {block.type === 'table' && renderEvent('عند اختيار صف (onRowClick)', 'onRowClick')}
            {block.type === 'form' && renderEvent('بعد الحفظ (onSubmit)', 'onSubmit')}
            
            <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.2)', lineHeight: 1.5, marginTop: '12px' }}>
                استخدم التفاعلات لربط الكتل ببعضها أو بصفحات أخرى لبناء تجربة مستخدم ديناميكية.
            </p>
        </div>
    );
}
