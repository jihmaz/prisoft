'use client';

import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────
type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
    id: string;
    type: ToastType;
    message: string;
    exiting?: boolean;
}

interface ToastContextValue {
    toast: (message: string, type?: ToastType) => void;
}

// ─── Context ─────────────────────────────────────────────────
const ToastContext = createContext<ToastContextValue>({ toast: () => { } });

export function useToast() {
    return useContext(ToastContext);
}

// ─── Provider ────────────────────────────────────────────────
export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

    const dismiss = useCallback((id: string) => {
        // Start exit animation
        setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t));
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 280);
    }, []);

    const toast = useCallback((message: string, type: ToastType = 'info') => {
        const id = crypto.randomUUID();
        setToasts(prev => [...prev, { id, type, message }]);
        // Auto-dismiss after 3.5s
        timers.current[id] = setTimeout(() => dismiss(id), 3500);
    }, [dismiss]);

    const icons: Record<ToastType, React.ReactNode> = {
        success: <CheckCircle size={16} />,
        error: <XCircle size={16} />,
        info: <Info size={16} />,
    };

    return (
        <ToastContext.Provider value={{ toast }}>
            {children}
            {toasts.length > 0 && (
                <div className="toast-container">
                    {toasts.map(t => (
                        <div
                            key={t.id}
                            className={`toast ${t.type}${t.exiting ? ' exiting' : ''}`}
                        >
                            {icons[t.type]}
                            <span style={{ flex: 1 }}>{t.message}</span>
                            <button
                                onClick={() => dismiss(t.id)}
                                style={{
                                    background: 'none', border: 'none', cursor: 'pointer',
                                    color: 'currentColor', opacity: 0.6, padding: '2px',
                                    display: 'flex', alignItems: 'center',
                                }}
                            >
                                <X size={18} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </ToastContext.Provider>
    );
}
