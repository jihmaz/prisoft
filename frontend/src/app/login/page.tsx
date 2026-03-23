'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export default function LoginPage() {
    const { login } = useAuth();
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const result = await login(email, password);
        setLoading(false);
        if (result.ok) {
            router.push('/');
        } else {
            setError(result.error || 'فشل تسجيل الدخول');
        }
    };

    return (
        <div style={{
            minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: '#080A0E', fontFamily: "'IBM Plex Sans Arabic', sans-serif", direction: 'rtl',
        }}>
            {/* Ambient glow */}
            <div style={{ position: 'fixed', top: '-100px', right: '-100px', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(108,92,231,0.08) 0%, transparent 65%)', pointerEvents: 'none' }} />
            <div style={{ position: 'fixed', bottom: '-100px', left: '-100px', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(0,180,216,0.05) 0%, transparent 65%)', pointerEvents: 'none' }} />

            <div style={{ width: '420px', position: 'relative', zIndex: 1 }}>
                {/* Logo */}
                <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                    <div style={{
                        width: '56px', height: '56px', borderRadius: 'var(--r-xl)', margin: '0 auto 16px',
                        background: 'linear-gradient(135deg, #6C5CE7, #00B4D8)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'white',
                        boxShadow: '0 0 40px rgba(108,92,231,0.4)',
                    }}>P</div>
                    <h1 style={{
                        fontSize: '28px', fontWeight: 700,
                        background: 'linear-gradient(135deg, #fff, #a78bfa)',
                        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                    }}>Prisoft</h1>
                    <p style={{ fontSize: 'var(--fs-md)', color: 'var(--muted-fg)', marginTop: '6px' }}>مرحباً! سجل دخولك للمتابعة</p>
                </div>

                {/* Form card */}
                <form onSubmit={handleSubmit} style={{
                    padding: '32px', borderRadius: 'var(--r-2xl)',
                    background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-color)',
                    backdropFilter: 'blur(20px)',
                }}>
                    {error && (
                        <div style={{
                            padding: '10px 14px', borderRadius: 'var(--r-md)', marginBottom: '16px',
                            background: 'rgba(255,100,100,0.08)', border: '1px solid rgba(255,100,100,0.15)',
                            color: '#FF6B6B', fontSize: 'var(--fs-lg)',
                        }}>{error}</div>
                    )}

                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ display: 'block', fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.6)', marginBottom: '7px', fontWeight: 500 }}>البريد الإلكتروني</label>
                        <input
                            type="email" value={email} onChange={e => setEmail(e.target.value)} required
                            placeholder="user@example.com"
                            style={{
                                width: '100%', boxSizing: 'border-box', padding: '14px 16px', borderRadius: 'var(--r-lg)',
                                background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                                color: 'rgba(255,255,255,0.9)', fontSize: 'var(--fs-md)', outline: 'none',
                                direction: 'ltr', textAlign: 'left',
                            }}
                        />
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.6)', marginBottom: '7px', fontWeight: 500 }}>كلمة المرور</label>
                        <input
                            type="password" value={password} onChange={e => setPassword(e.target.value)} required
                            placeholder="••••••••"
                            style={{
                                width: '100%', boxSizing: 'border-box', padding: '14px 16px', borderRadius: 'var(--r-lg)',
                                background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                                color: 'rgba(255,255,255,0.9)', fontSize: 'var(--fs-md)', outline: 'none',
                                direction: 'ltr', textAlign: 'left',
                            }}
                        />
                    </div>

                    <button type="submit" disabled={loading} style={{
                        width: '100%', padding: '13px', borderRadius: 'var(--r-lg)', border: 'none',
                        background: loading ? 'rgba(108,92,231,0.3)' : 'linear-gradient(135deg, #6C5CE7, #5A4ED1)',
                        color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600, cursor: loading ? 'wait' : 'pointer',
                        boxShadow: '0 6px 24px rgba(108,92,231,0.35)',
                        transition: 'all var(--t-base)',
                    }}>
                        {loading ? 'جاري الدخول...' : 'تسجيل الدخول'}
                    </button>

                    <p style={{ textAlign: 'center', marginTop: '18px', fontSize: 'var(--fs-lg)', color: 'var(--muted-fg)' }}>
                        ليس لديك حساب؟{' '}
                        <Link href="/signup" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>إنشاء حساب</Link>
                    </p>
                </form>
            </div>
        </div>
    );
}
