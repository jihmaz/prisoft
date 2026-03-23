'use client';

import React from 'react';

// ─── Skeleton Card: بطاقة مشروع ─────────────────────────────
export function SkeletonProjectCard() {
    return (
        <div className="skeleton-card" style={{ minHeight: '190px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                <div className="skeleton" style={{ width: '44px', height: '44px', borderRadius: 'var(--r-lg)', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                    <div className="skeleton skeleton-line medium" style={{ marginBottom: '8px' }} />
                    <div className="skeleton skeleton-line short" />
                </div>
            </div>
            <div style={{ marginTop: 'auto' }}>
                <div className="skeleton skeleton-line full" />
            </div>
        </div>
    );
}

// ─── Skeleton Stats Card ────────────────────────────────────
export function SkeletonStatsCard() {
    return (
        <div className="skeleton-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '18px' }}>
                <div className="skeleton" style={{ width: '40px', height: '40px', borderRadius: 'var(--r-lg)', flexShrink: 0 }} />
                <div className="skeleton skeleton-line medium" />
            </div>
            <div className="skeleton" style={{ width: '80px', height: '32px', borderRadius: 'var(--r-sm)' }} />
        </div>
    );
}

// ─── Skeleton Data Source Row ───────────────────────────────
export function SkeletonDataRow() {
    return (
        <div style={{
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--r-xl)', padding: '20px 24px',
            display: 'flex', alignItems: 'center', gap: '14px',
        }}>
            <div className="skeleton" style={{ width: '44px', height: '44px', borderRadius: 'var(--r-lg)', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
                <div className="skeleton skeleton-line medium" style={{ marginBottom: '8px' }} />
                <div className="skeleton skeleton-line short" />
            </div>
            <div className="skeleton" style={{ width: '70px', height: '28px', borderRadius: 'var(--r-2xl)' }} />
            <div className="skeleton" style={{ width: '80px', height: '32px', borderRadius: '9px' }} />
        </div>
    );
}

// ─── Skeleton List ──────────────────────────────────────────
export function SkeletonProjectGrid({ count = 4 }: { count?: number }) {
    return (
        <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '18px' }}>
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="animate-fade-in">
                    <SkeletonStatsCard />
                </div>
            ))}
        </div>
    );
}

export function SkeletonDataList({ count = 3 }: { count?: number }) {
    return (
        <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="animate-fade-in">
                    <SkeletonDataRow />
                </div>
            ))}
        </div>
    );
}
