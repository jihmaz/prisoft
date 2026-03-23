import React, { useState } from 'react';
import { X, Save } from 'lucide-react';

interface RenameProjectModalProps {
    currentName: string;
    onSave: (newName: string) => void;
    onClose: () => void;
}

export function RenameProjectModal({ currentName, onSave, onClose }: RenameProjectModalProps) {
    const [name, setName] = useState(currentName || '');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name.trim()) {
            onSave(name.trim());
        }
    };

    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
            <div style={{ width: '400px', background: '#0F1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 'var(--r-xl)', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
                {/* Header */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h3 style={{ margin: 0, fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'white' }}>تسمية المشروع</h3>
                    <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', display: 'flex', padding: '4px', borderRadius: '6px' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)'; (e.currentTarget as HTMLElement).style.color = 'white'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.4)'; }}>
                        <X size={16} />
                    </button>
                </div>
                
                {/* Body */}
                <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
                    <label style={{ display: 'block', fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.6)', marginBottom: '8px' }}>اسم المشروع</label>
                    <input
                        autoFocus
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="مشروع جديد..."
                        style={{
                            width: '100%', padding: '10px 14px', borderRadius: 'var(--r-sm)',
                            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)',
                            color: 'white', fontSize: 'var(--fs-md)', outline: 'none',
                            fontFamily: 'inherit', boxSizing: 'border-box'
                        }}
                        onFocus={e => { (e.target as HTMLElement).style.borderColor = '#6C5CE7'; }}
                        onBlur={e => { (e.target as HTMLElement).style.borderColor = 'rgba(255,255,255,0.1)'; }}
                    />
                    
                    {/* Footer */}
                    <div style={{ marginTop: '24px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '16px' }}>
                        <button type="button" onClick={onClose} style={{ padding: '8px 16px', borderRadius: 'var(--r-sm)', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'rgba(255,255,255,0.7)', fontSize: 'var(--fs-lg)', cursor: 'pointer' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
                            إلغاء
                        </button>
                        <button type="submit" disabled={!name.trim()} style={{ padding: '8px 16px', borderRadius: 'var(--r-sm)', border: 'none', background: name.trim() ? '#6C5CE7' : 'rgba(108,92,231,0.5)', color: 'white', fontSize: 'var(--fs-lg)', cursor: name.trim() ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', gap: '6px' }}
                            onMouseEnter={e => { if (name.trim()) (e.currentTarget as HTMLElement).style.background = '#5A4ED1'; }}
                            onMouseLeave={e => { if (name.trim()) (e.currentTarget as HTMLElement).style.background = '#6C5CE7'; }}>
                            <Save size={16} /> حفظ المشروع
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
