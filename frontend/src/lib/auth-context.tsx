'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface User {
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'user';
    avatar?: string;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
    register: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const API = 'http://localhost:4000/api/auth';

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    // Fetch user on mount if we have a token
    useEffect(() => {
        const stored = localStorage.getItem('prisoft_token');
        if (stored) {
            fetch(`${API}/me`, { headers: { Authorization: `Bearer ${stored}` } })
                .then(r => r.ok ? r.json() : Promise.reject())
                .then(data => {
                    setUser(data);
                    setToken(stored);
                })
                .catch(() => {
                    localStorage.removeItem('prisoft_token');
                    setToken(null);
                })
                .finally(() => setLoading(false));
        } else {
            // Defer to avoid synchronous setState in effect body
            Promise.resolve().then(() => setLoading(false));
        }
    }, []);

    const login = useCallback(async (email: string, password: string) => {
        try {
            const res = await fetch(`${API}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();
            if (!res.ok) return { ok: false, error: data.error };
            setUser(data.user);
            setToken(data.token);
            localStorage.setItem('prisoft_token', data.token);
            return { ok: true };
        } catch {
            return { ok: false, error: 'فشل الاتصال بالخادم' };
        }
    }, []);

    const register = useCallback(async (name: string, email: string, password: string) => {
        try {
            const res = await fetch(`${API}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password }),
            });
            const data = await res.json();
            if (!res.ok) return { ok: false, error: data.error };
            setUser(data.user);
            setToken(data.token);
            localStorage.setItem('prisoft_token', data.token);
            return { ok: true };
        } catch {
            return { ok: false, error: 'فشل الاتصال بالخادم' };
        }
    }, []);

    const logout = useCallback(() => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('prisoft_token');
    }, []);

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
