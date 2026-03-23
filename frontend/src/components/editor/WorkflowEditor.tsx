'use client';

import React, { useState, useEffect } from 'react';
import { useEditorStore } from '@/store/editor-store';
import { Workflow, WorkflowStep, WorkflowTrigger } from '@/types/project';
import { X, Plus, Trash2, Play, Pause, Zap, Mail, Database, Clock, GitBranch, Globe, Sparkles } from 'lucide-react';

const triggerTypes: { value: WorkflowTrigger['type']; label: string; icon: string }[] = [
    { value: 'form_submit', label: 'إرسال نموذج', icon: '📝' },
    { value: 'button_click', label: 'ضغط زر', icon: '🖱️' },
    { value: 'record_created', label: 'إنشاء سجل', icon: '➕' },
    { value: 'record_updated', label: 'تحديث سجل', icon: '✏️' },
    { value: 'record_deleted', label: 'حذف سجل', icon: '🗑️' },
    { value: 'schedule', label: 'جدول زمني', icon: '⏰' },
    { value: 'webhook', label: 'Webhook', icon: '🌐' },
];

const stepTypes: { value: WorkflowStep['type']; label: string; icon: React.ElementType; color: string }[] = [
    { value: 'send_email', label: 'إرسال بريد', icon: Mail, color: '#FF6B6B' },
    { value: 'create_record', label: 'إنشاء سجل', icon: Database, color: '#51CF66' },
    { value: 'update_record', label: 'تحديث سجل', icon: Database, color: '#00B4D8' },
    { value: 'delete_record', label: 'حذف سجل', icon: Trash2, color: '#FF9F43' },
    { value: 'condition', label: 'شرط', icon: GitBranch, color: '#A855F7' },
    { value: 'delay', label: 'تأخير', icon: Clock, color: '#6C5CE7' },
    { value: 'webhook', label: 'Webhook', icon: Globe, color: '#00D2FF' },
    { value: 'ai_action', label: 'إجراء AI', icon: Sparkles, color: '#F59E0B' },
];

export default function WorkflowEditor() {
    const { editingWorkflowId, setEditingWorkflow, project, addWorkflow, updateWorkflow } = useEditorStore();
    const [name, setName] = useState('');
    const [trigger, setTrigger] = useState<WorkflowTrigger>({ type: 'form_submit', config: {} });
    const [steps, setSteps] = useState<WorkflowStep[]>([]);
    const [active, setActive] = useState(true);

    const existing = editingWorkflowId && editingWorkflowId !== 'new'
        ? project?.workflows.find(w => w.id === editingWorkflowId)
        : null;

    useEffect(() => {
        if (existing) {
            Promise.resolve().then(() => {
                setName(existing.name);
                setTrigger(existing.trigger);
                setSteps(existing.steps);
                setActive(existing.active);
            });
        } else if (editingWorkflowId === 'new') {
            Promise.resolve().then(() => {
                setName('تدفق جديد');
                setTrigger({ type: 'form_submit', config: {} });
                setSteps([]);
                setActive(true);
            });
        }
    }, [editingWorkflowId, existing]);

    const addStep = React.useCallback((type: WorkflowStep['type']) => {
        const genId = `step_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        setSteps(s => [...s, { id: genId, type, config: {} }]);
    }, []);

    const removeStep = React.useCallback((id: string) => {
        setSteps(s => s.filter(st => st.id !== id));
    }, []);

    const updateStepConfig = React.useCallback((id: string, key: string, value: string) => {
        setSteps(s => s.map(st => st.id === id ? { ...st, config: { ...st.config, [key]: value } } : st));
    }, []);

    const save = React.useCallback(() => {
        const wfId = existing?.id || `step_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        const wf: Workflow = {
            id: wfId,
            name,
            active,
            trigger,
            steps,
        };
        if (existing) {
            updateWorkflow(wf.id, wf);
        } else {
            addWorkflow(wf);
        }
        setEditingWorkflow(null);
    }, [existing, name, active, trigger, steps, updateWorkflow, addWorkflow, setEditingWorkflow]);

    if (!editingWorkflowId) return null;

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 100,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
        }} onClick={() => setEditingWorkflow(null)}>
            <div onClick={e => e.stopPropagation()} style={{
                width: '680px', maxHeight: '85vh',
                background: 'var(--card)', borderRadius: 'var(--r-xl)',
                border: '1px solid var(--border-color)',
                display: 'flex', flexDirection: 'column', overflow: 'hidden',
                boxShadow: '0 24px 80px rgba(0,0,0,0.5)',
            }}>
                {/* Header */}
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '16px',
                    padding: '16px 20px', borderBottom: '1px solid var(--border-color)',
                }}>
                    <div style={{
                        width: '32px', height: '32px', borderRadius: 'var(--r-sm)',
                        background: 'linear-gradient(135deg, #FF9F43, #FF6B6B)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}><Zap size={16} color="white" /></div>
                    <input
                        value={name}
                        onChange={e => setName(e.target.value)}
                        style={{
                            flex: 1, background: 'transparent', border: 'none',
                            color: 'rgba(255,255,255,0.9)', fontSize: 'var(--fs-lg)', fontWeight: 600, outline: 'none',
                        }}
                    />
                    <button onClick={() => setActive(!active)} style={{
                        padding: '5px 12px', borderRadius: '6px', fontSize: 'var(--fs-base)', fontWeight: 600,
                        background: active ? 'rgba(81,207,102,0.12)' : 'rgba(255,255,255,0.05)',
                        border: active ? '1px solid rgba(81,207,102,0.25)' : '1px solid rgba(255,255,255,0.08)',
                        color: active ? '#51CF66' : 'rgba(255,255,255,0.3)', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: '4px',
                    }}>
                        {active ? <Play size={10} /> : <Pause size={10} />}
                        {active ? 'مفعّل' : 'متوقف'}
                    </button>
                    <button onClick={save} style={{
                        padding: '6px 16px', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-md)', fontWeight: 600,
                        background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)', border: 'none',
                        color: 'white', cursor: 'pointer',
                    }}>حفظ</button>
                    <button onClick={() => setEditingWorkflow(null)} style={{
                        width: '28px', height: '28px', borderRadius: '6px', border: 'none',
                        background: 'rgba(255,255,255,0.05)', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'rgba(255,255,255,0.4)',
                    }}><X size={16} /></button>
                </div>

                {/* Body */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
                    {/* Trigger */}
                    <div style={{ marginBottom: '24px' }}>
                        <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.5px', marginBottom: '10px' }}>المحفّز — TRIGGER</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                            {triggerTypes.map(t => (
                                <button
                                    key={t.value}
                                    onClick={() => setTrigger({ type: t.value, config: {} })}
                                    style={{
                                        padding: '10px 6px', borderRadius: 'var(--r-md)', border: 'none',
                                        background: trigger.type === t.value ? 'rgba(255,159,67,0.12)' : 'rgba(255,255,255,0.03)',
                                        borderWidth: '1px', borderStyle: 'solid',
                                        borderColor: trigger.type === t.value ? 'rgba(255,159,67,0.3)' : 'rgba(255,255,255,0.06)',
                                        color: trigger.type === t.value ? '#FF9F43' : 'rgba(255,255,255,0.4)',
                                        cursor: 'pointer', fontSize: 'var(--fs-base)', textAlign: 'center',
                                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
                                    }}
                                >
                                    <span style={{ fontSize: 'var(--fs-xl)' }}>{t.icon}</span>
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        {/* Trigger config */}
                        {trigger.type === 'form_submit' && (
                            <div style={{ marginTop: '10px' }}>
                                <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', display: 'block', marginBottom: '5px' }}>اسم النموذج (Block ID)</label>
                                <input value={(trigger.config.blockId as string) || ''} onChange={e => setTrigger({ ...trigger, config: { ...trigger.config, blockId: e.target.value } })}
                                    placeholder="form_block_id" style={inputStyle} />
                            </div>
                        )}
                        {trigger.type === 'schedule' && (
                            <div style={{ marginTop: '10px' }}>
                                <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', display: 'block', marginBottom: '5px' }}>تعبير Cron</label>
                                <input value={(trigger.config.cron as string) || ''} onChange={e => setTrigger({ ...trigger, config: { ...trigger.config, cron: e.target.value } })}
                                    placeholder="0 */5 * * *" style={{ ...inputStyle, fontFamily: 'monospace', direction: 'ltr' as const }} />
                            </div>
                        )}
                        {trigger.type === 'webhook' && (
                            <div style={{ marginTop: '10px' }}>
                                <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', display: 'block', marginBottom: '5px' }}>URL</label>
                                <input value={(trigger.config.url as string) || ''} onChange={e => setTrigger({ ...trigger, config: { ...trigger.config, url: e.target.value } })}
                                    placeholder="https://..." style={{ ...inputStyle, direction: 'ltr' as const }} />
                            </div>
                        )}
                    </div>

                    {/* Connector line */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '8px 0' }}>
                        <div style={{ width: '2px', height: '24px', background: 'rgba(255,255,255,0.08)' }} />
                    </div>

                    {/* Steps */}
                    <div style={{ marginBottom: '16px' }}>
                        <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.5px', marginBottom: '10px' }}>الخطوات — STEPS</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {steps.map((step, idx) => {
                                const def = stepTypes.find(s => s.value === step.type);
                                if (!def) return null;
                                const Icon = def.icon;
                                return (
                                    <div key={step.id}>
                                        <div style={{
                                            padding: '14px', borderRadius: 'var(--r-lg)',
                                            background: 'rgba(255,255,255,0.03)',
                                            border: '1px solid var(--border-color)',
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '10px' }}>
                                                <div style={{
                                                    width: '20px', height: '20px', borderRadius: '4px', fontSize: 'var(--fs-base)',
                                                    background: `${def.color}18`, color: def.color,
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                }}>{idx + 1}</div>
                                                <Icon size={16} color={def.color} />
                                                <span style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.7)', fontWeight: 500, flex: 1 }}>{def.label}</span>
                                                <button onClick={() => removeStep(step.id)} style={{
                                                    width: '20px', height: '20px', borderRadius: '4px', background: 'none', border: 'none',
                                                    cursor: 'pointer', color: 'rgba(255,100,100,0.4)',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                }}><Trash2 size={11} /></button>
                                            </div>

                                            {/* Step configs */}
                                            {step.type === 'send_email' && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                                    <input value={(step.config.to as string) || ''} onChange={e => updateStepConfig(step.id, 'to', e.target.value)} placeholder="إلى (البريد)" style={inputStyle} />
                                                    <input value={(step.config.subject as string) || ''} onChange={e => updateStepConfig(step.id, 'subject', e.target.value)} placeholder="الموضوع" style={inputStyle} />
                                                    <textarea value={(step.config.body as string) || ''} onChange={e => updateStepConfig(step.id, 'body', e.target.value)} placeholder="نص الرسالة..." style={{ ...inputStyle, minHeight: '60px', resize: 'vertical' as const }} />
                                                </div>
                                            )}
                                            {(step.type === 'create_record' || step.type === 'update_record' || step.type === 'delete_record') && (
                                                <DatabaseStepConfig
                                                    step={step}
                                                    onUpdate={(key, val) => updateStepConfig(step.id, key, val)}
                                                />
                                            )}
                                            {step.type === 'condition' && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                                    <input value={(step.config.expression as string) || ''} onChange={e => updateStepConfig(step.id, 'expression', e.target.value)} placeholder='التعبير (مثال: {{status}} === "active")' style={{ ...inputStyle, fontFamily: 'monospace', direction: 'ltr' as const }} />
                                                </div>
                                            )}
                                            {step.type === 'delay' && (
                                                <input value={(step.config.seconds as string) || ''} onChange={e => updateStepConfig(step.id, 'seconds', e.target.value)} placeholder="مدة التأخير (ثواني)" type="number" style={inputStyle} />
                                            )}
                                            {step.type === 'webhook' && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                                    <input value={(step.config.url as string) || ''} onChange={e => updateStepConfig(step.id, 'url', e.target.value)} placeholder="URL" style={{ ...inputStyle, direction: 'ltr' as const }} />
                                                    <textarea value={(step.config.payload as string) || ''} onChange={e => updateStepConfig(step.id, 'payload', e.target.value)} placeholder='Payload (JSON)' style={{ ...inputStyle, minHeight: '50px', fontFamily: 'monospace', direction: 'ltr' as const, resize: 'vertical' as const }} />
                                                </div>
                                            )}
                                            {step.type === 'ai_action' && (
                                                <textarea value={(step.config.prompt as string) || ''} onChange={e => updateStepConfig(step.id, 'prompt', e.target.value)} placeholder="وصف الإجراء بالعربية..." style={{ ...inputStyle, minHeight: '60px', resize: 'vertical' as const }} />
                                            )}
                                        </div>
                                        {/* Connector */}
                                        {idx < steps.length - 1 && (
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '16px' }}>
                                                <div style={{ width: '2px', height: '16px', background: 'rgba(255,255,255,0.08)' }} />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Add step */}
                    <div>
                        <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'rgba(255,255,255,0.2)', marginBottom: '8px' }}>إضافة خطوة</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                            {stepTypes.map(st => {
                                const Icon = st.icon;
                                return (
                                    <button key={st.value} onClick={() => addStep(st.value)} style={{
                                        padding: '10px 6px', borderRadius: 'var(--r-sm)', border: '1px solid var(--border-color)',
                                        background: 'rgba(255,255,255,0.02)', cursor: 'pointer',
                                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px',
                                        color: 'var(--muted-fg)', fontSize: 'var(--fs-base)', transition: 'all var(--t-fast)',
                                    }}>
                                        <Icon size={16} color={st.color} />
                                        {st.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

const inputStyle: React.CSSProperties = {
    width: '100%', boxSizing: 'border-box',
    padding: '10px 14px', borderRadius: '7px',
    background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
    color: 'rgba(255,255,255,0.8)', fontSize: 'var(--fs-md)', outline: 'none',
};

// ─── Database Step Config (create_record / update_record / delete_record) ───
function DatabaseStepConfig({ step, onUpdate }: {
    step: WorkflowStep;
    onUpdate: (key: string, val: string) => void;
}) {
    const { project } = useEditorStore();
    const dataSources = project?.dataSources || [];

    const selectedDsId = (step.config.dataSourceId as string) || '';
    const selectedTable = (step.config.table as string) || '';

    const [schema, setSchema] = useState<Record<string, string[]>>({});
    const [schemaLoading, setSchemaLoading] = useState(false);

    useEffect(() => {
        if (!selectedDsId) { setSchema({}); return; }
        setSchemaLoading(true);
        const token = typeof window !== 'undefined' ? localStorage.getItem('prisoft_token') : '';
        fetch(`http://localhost:4000/api/datasources/${selectedDsId}/schema`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(r => r.json())
            .then(data => {
                if (data.tables) {
                    const mapped: Record<string, string[]> = {};
                    Object.entries(data.tables).forEach(([tbl, cols]) => {
                        mapped[tbl] = (cols as { column: string }[]).map(c => c.column);
                    });
                    setSchema(mapped);
                }
            })
            .catch(() => setSchema({}))
            .finally(() => setSchemaLoading(false));
    }, [selectedDsId]);

    const tableNames = Object.keys(schema);
    const tableColumns = selectedTable ? (schema[selectedTable] || []) : [];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* DataSource picker */}
            <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)' }}>قاعدة البيانات</label>
            <select
                value={selectedDsId}
                onChange={e => { onUpdate('dataSourceId', e.target.value); onUpdate('table', ''); }}
                style={inputStyle}
            >
                <option value="">— اختر قاعدة بيانات —</option>
                {dataSources.map(ds => (
                    <option key={ds.id} value={ds.id}>{ds.name}</option>
                ))}
            </select>

            {/* Table picker */}
            {selectedDsId && (
                <>
                    <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)' }}>الجدول</label>
                    {schemaLoading ? (
                        <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)' }}>جاري التحميل...</p>
                    ) : (
                        <select
                            value={selectedTable}
                            onChange={e => onUpdate('table', e.target.value)}
                            style={inputStyle}
                        >
                            <option value="">— اختر جدولاً —</option>
                            {tableNames.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    )}
                </>
            )}

            {/* Field mapping for create / update */}
            {selectedTable && tableColumns.length > 0 && step.type !== 'delete_record' && (
                <div style={{ marginTop: '4px' }}>
                    <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', display: 'block', marginBottom: '6px' }}>
                        ربط الحقول (عمود القاعدة ← متغير النموذج)
                    </label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {tableColumns.map(col => {
                            const mappings = JSON.parse((step.config.fieldMappings as string) || '{}');
                            return (
                                <div key={col} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ fontSize: 'var(--fs-base)', fontFamily: 'monospace', color: 'rgba(255,255,255,0.6)', minWidth: '100px', background: 'rgba(255,255,255,0.04)', padding: '10px 14px', borderRadius: '5px' }}>{col}</span>
                                    <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: 'var(--fs-md)' }}>←</span>
                                    <input
                                        value={mappings[col] || ''}
                                        onChange={e => {
                                            const updated = { ...mappings, [col]: e.target.value };
                                            onUpdate('fieldMappings', JSON.stringify(updated));
                                        }}
                                        placeholder={`{{${col}}}`}
                                        style={{ ...inputStyle, flex: 1, fontFamily: 'monospace', direction: 'ltr' }}
                                    />
                                </div>
                            );
                        })}
                    </div>
                    <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.2)', marginTop: '6px' }}>
                        استخدم {'{{fieldName}}'} لأخذ قيمة من النموذج تلقائياً
                    </p>
                </div>
            )}

            {/* WHERE clause for update / delete */}
            {selectedTable && step.type !== 'create_record' && (
                <>
                    <label style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)' }}>عمود الهوية (Primary Key)</label>
                    <select
                        value={(step.config.pkColumn as string) || ''}
                        onChange={e => onUpdate('pkColumn', e.target.value)}
                        style={inputStyle}
                    >
                        <option value="">— اختر العمود —</option>
                        {tableColumns.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </>
            )}
        </div>
    );
}
