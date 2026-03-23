'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/editor/Toast';
import { useEditorStore } from '@/store/editor-store';
import { templateRegistry } from '@/lib/templates';
import CommandPalette, { useCommandPalette } from '@/components/editor/CommandPalette';
import { SkeletonDataList, SkeletonStatsCard, SkeletonProjectCard } from '@/components/editor/SkeletonCard';
import {
  Plus, Blocks, Clock, ArrowUpRight, Search, Bell,
  Sparkles, Database, Workflow, Shield, Zap, Globe,
  FolderOpen, Settings, ChevronLeft, MoreHorizontal,
  TrendingUp, Users, Activity, LayoutDashboard,
  LayoutTemplate, Rocket, Home, FileText, Palette,
  HelpCircle, LogOut, ChevronsLeft, Check, Trash2,
  Loader2, AlertCircle, X, RefreshCw, Command,
} from 'lucide-react';

// ─── Data ──────────────────────────────────────────────────
// Projects are loaded from the API in DashboardPage
type Project = {
  id: string;
  name: string;
  icon: string;
  description: string;
  pageCount: number;
  blockCount: number;
  updatedAt: string;
  color: string;
};


const stats = [
  { label: 'إجمالي المشاريع', value: '12', change: '+3', icon: Blocks, color: '#6C5CE7' },
  { label: 'الصفحات المنشأة', value: '87', change: '+12', icon: Activity, color: '#00B4D8' },
  { label: 'المستخدمون', value: '1,240', change: '+8%', icon: Users, color: '#51CF66' },
  { label: 'معدل الإنجاز', value: '94%', change: '+2%', icon: TrendingUp, color: '#FF9F43' },
];

// Templates removed (using templateRegistry instead)

const sidebarNav = [
  { id: 'home', icon: Home, label: 'الرئيسية', active: true },
  { id: 'projects', icon: Blocks, label: 'المشاريع', active: false },
  { id: 'templates', icon: LayoutTemplate, label: 'القوالب', active: false },
  { id: 'data', icon: Database, label: 'البيانات', active: false },
  { id: 'workflows', icon: Workflow, label: 'التدفقات', active: false },
  { id: 'themes', icon: Palette, label: 'السمات', active: false },
];

export default function DashboardPage() {
  const [activeNav, setActiveNav] = useState('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const { user, loading, logout, token } = useAuth();
  const { toast } = useToast();
  const { open: cmdOpen, setOpen: setCmdOpen } = useCommandPalette();
  const router = useRouter();

  // Load real projects from backend
  const loadProjects = useCallback(async () => {
    if (!token) return;
    setProjectsLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const colorPalette = ['#6C5CE7', '#00B4D8', '#51CF66', '#FF9F43', '#FF6B6B', '#A78BFA'];
        const mapped: Project[] = (data.projects || []).map((p: any, i: number) => ({
          id: p.id,
          name: p.name,
          icon: p.icon || '📱',
          description: p.description || '',
          pageCount: 0,
          blockCount: 0,
          updatedAt: p.updatedAt ? new Date(p.updatedAt).toLocaleDateString('ar-SA') : '',
          color: colorPalette[i % colorPalette.length],
        }));
        setProjects(mapped);
      }
    } catch { /* silent */ } finally {
      setProjectsLoading(false);
    }
  }, [token]);

  useEffect(() => { if (!loading && user) loadProjects(); }, [loading, user, loadProjects]);

  const startFromTemplate = async (templateId: string) => {
    try {
      const tDef = templateRegistry.find(t => t.id === templateId);
      if (!tDef) return;
      const project = tDef.create();
      toast('جاري تجهيز المشروع وقاعدة البيانات...', 'success');

      const res = await fetch('http://localhost:4000/api/projects/provision', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ templateId, project })
      });
      if (!res.ok) throw new Error('فشل التجهيز');
      const data = await res.json();

      // Navigate to the project-specific editor URL
      useEditorStore.getState().loadProject(data.project);
      router.push(`/editor/${data.project.id}`);
    } catch (err) {
      toast('حدث خطأ أثناء تجهيز القالب', 'error');
    }
  };

  // Auth guard — skeleton screen during auth check
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', background: '#080A0E', overflow: 'hidden' }}>
        {/* Sidebar skeleton */}
        <div style={{ width: '220px', background: 'rgba(12,14,20,0.95)', borderLeft: '1px solid var(--border-color)', flexShrink: 0, padding: '20px 16px' }}>
          <div className="skeleton" style={{ width: '140px', height: '38px', borderRadius: 'var(--r-lg)', marginBottom: '24px' }} />
          <div className="skeleton" style={{ width: '100%', height: '40px', borderRadius: 'var(--r-lg)', marginBottom: '16px' }} />
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="skeleton" style={{ width: '100%', height: '36px', borderRadius: 'var(--r-md)', marginBottom: '6px' }} />
          ))}
        </div>
        {/* Main skeleton */}
        <div style={{ flex: 1, padding: '32px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '18px', marginBottom: '32px' }}>
            {[1, 2, 3, 4].map(i => <SkeletonStatsCard key={i} />)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            {[1, 2, 3, 4].map(i => <SkeletonProjectCard key={i} />)}
          </div>
        </div>
      </div>
    );
  }
  if (!user) {
    if (typeof window !== 'undefined') {
      setTimeout(() => router.push('/login'), 0);
    }
    return null;
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#080A0E', overflow: 'hidden' }}>
      {/* ── Command Palette ── */}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} onNavigate={setActiveNav} />

      {/* ── Ambient glow ── */}
      <div style={{ position: 'fixed', top: '-100px', right: '-100px', width: '700px', height: '700px', background: 'radial-gradient(circle, rgba(108,92,231,0.07) 0%, transparent 65%)', pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'fixed', bottom: '-100px', left: '-100px', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(0,180,216,0.05) 0%, transparent 65%)', pointerEvents: 'none', zIndex: 0 }} />

      {/* ═══════════════ Sidebar ═══════════════ */}
      <aside style={{
        width: sidebarCollapsed ? '68px' : '220px',
        background: 'rgba(12,14,20,0.95)',
        borderLeft: '1px solid var(--border-color)',
        display: 'flex', flexDirection: 'column',
        position: 'sticky', top: 0, height: '100vh',
        transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        flexShrink: 0, zIndex: 30, overflow: 'hidden',
      }}>
        {/* Logo */}
        <div style={{
          padding: sidebarCollapsed ? '20px 14px' : '20px 18px',
          display: 'flex', alignItems: 'center', gap: '16px',
          borderBottom: '1px solid var(--border-color)',
          minHeight: '65px',
        }}>
          <div style={{
            width: '38px', height: '38px', borderRadius: 'var(--r-lg)', flexShrink: 0,
            background: 'linear-gradient(135deg, #6C5CE7, #00B4D8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 24px rgba(108,92,231,0.4)',
            fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'white',
          }}>P</div>
          {!sidebarCollapsed && (
            <div style={{ overflow: 'hidden' }}>
              <span style={{
                fontSize: 'var(--fs-xl)', fontWeight: 700,
                background: 'linear-gradient(135deg, #fff, #a78bfa)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>Prisoft</span>
              <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.25)', marginTop: '1px' }}>منصة بناء الأدوات</p>
            </div>
          )}
        </div>

        {/* New project button */}
        <div style={{ padding: sidebarCollapsed ? '14px 12px' : '14px 14px' }}>
          <Link href="/editor" style={{ textDecoration: 'none' }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
              gap: '16px',
              padding: sidebarCollapsed ? '10px' : '10px 14px',
              borderRadius: 'var(--r-lg)',
              background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)',
              boxShadow: '0 4px 20px rgba(108,92,231,0.35)',
              cursor: 'pointer', transition: 'all var(--t-base)',
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 28px rgba(108,92,231,0.5)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 20px rgba(108,92,231,0.35)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
            >
              <Plus size={18} color="white" />
              {!sidebarCollapsed && <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'white' }}>مشروع جديد</span>}
            </div>
          </Link>
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1, padding: sidebarCollapsed ? '4px 10px' : '4px 12px' }}>
          {!sidebarCollapsed && <p style={{ fontSize: 'var(--fs-base)', fontWeight: 600, color: 'rgba(255,255,255,0.2)', marginBottom: '8px', padding: '0 6px', letterSpacing: '1.5px' }}>القائمة</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {sidebarNav.map(item => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  style={{
                    display: 'flex', alignItems: 'center',
                    justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                    gap: '16px',
                    padding: sidebarCollapsed ? '10px' : '9px 12px',
                    borderRadius: 'var(--r-md)', width: '100%',
                    background: isActive ? 'rgba(108,92,231,0.14)' : 'transparent',
                    border: isActive ? '1px solid rgba(108,92,231,0.22)' : '1px solid transparent',
                    color: isActive ? '#8B7CF8' : 'rgba(255,255,255,0.35)',
                    cursor: 'pointer', transition: 'all var(--t-fast)',
                    fontSize: 'var(--fs-lg)', fontWeight: isActive ? 600 : 400,
                  }}
                  onMouseEnter={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.65)'; } }}
                  onMouseLeave={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; } }}
                >
                  <item.icon size={18} />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Bottom section */}
        <div style={{ padding: sidebarCollapsed ? '12px 10px' : '12px 12px', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
          {[
            { icon: Settings, label: 'الإعدادات' },
            { icon: HelpCircle, label: 'المساعدة' },
          ].map(item => (
            <button key={item.label} style={{
              display: 'flex', alignItems: 'center',
              justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
              gap: '16px', width: '100%',
              padding: sidebarCollapsed ? '9px' : '8px 12px',
              borderRadius: 'var(--r-sm)', background: 'none', border: 'none',
              color: 'var(--muted-fg)', fontSize: 'var(--fs-md)', cursor: 'pointer',
              transition: 'color 0.15s',
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.6)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.28)'; }}
            >
              <item.icon size={16} />
              {!sidebarCollapsed && <span>{item.label}</span>}
            </button>
          ))}

          {/* Collapse toggle */}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            style={{
              display: 'flex', alignItems: 'center',
              justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
              gap: '16px', width: '100%', marginTop: '6px',
              padding: sidebarCollapsed ? '9px' : '8px 12px',
              borderRadius: 'var(--r-sm)', background: 'none', border: 'none',
              color: 'rgba(255,255,255,0.2)', fontSize: 'var(--fs-md)', cursor: 'pointer',
            }}
          >
            <ChevronsLeft size={16} style={{ transform: sidebarCollapsed ? 'rotate(180deg)' : 'none', transition: 'transform 0.25s' }} />
            {!sidebarCollapsed && <span>طي القائمة</span>}
          </button>

          {/* User avatar */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '16px',
            padding: sidebarCollapsed ? '10px 0' : '10px 8px',
            marginTop: '10px', borderTop: '1px solid rgba(255,255,255,0.04)',
            justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
          }}>
            <div style={{
              width: '34px', height: '34px', borderRadius: 'var(--r-md)', flexShrink: 0,
              background: 'linear-gradient(135deg, rgba(108,92,231,0.5), rgba(0,180,216,0.5))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 'var(--fs-md)', fontWeight: 600, color: 'white',
              border: '1.5px solid rgba(108,92,231,0.25)',
            }}>{user.name.charAt(0)}</div>
            {!sidebarCollapsed && (
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <p style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'rgba(255,255,255,0.75)' }}>{user.name}</p>
                <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.25)' }}>{user.role === 'admin' ? 'مدير المنصة' : 'مستخدم'}</p>
              </div>
            )}
            {!sidebarCollapsed && (
              <button onClick={logout} title="تسجيل الخروج" style={{
                width: '28px', height: '28px', borderRadius: '6px', border: 'none',
                background: 'rgba(255,100,100,0.08)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'rgba(255,100,100,0.4)',
              }}><LogOut size={18} /></button>
            )}
          </div>
        </div>
      </aside>

      {/* ═══════════════ Main Content ═══════════════ */}
      <div style={{ flex: 1, overflowY: 'auto', position: 'relative', zIndex: 1 }}>
        {/* Top bar */}
        <header style={{
          position: 'sticky', top: 0, zIndex: 20,
          background: 'rgba(8,10,14,0.85)',
          backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid var(--border-color)',
          padding: '0 32px', height: '60px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          {/* Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <LayoutDashboard size={16} color="rgba(108,92,231,0.7)" />
            <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>لوحة التحكم</span>
          </div>

          {/* Search + actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {/* Search triggers Command Palette */}
            <button
              onClick={() => setCmdOpen(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: '16px',
                background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                borderRadius: 'var(--r-md)', padding: '8px 16px', width: '280px',
                cursor: 'pointer', transition: 'all var(--t-fast)', textAlign: 'right',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,92,231,0.3)'; (e.currentTarget as HTMLElement).style.background = 'rgba(108,92,231,0.06)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; }}
            >
              <Search size={16} color="rgba(255,255,255,0.25)" />
              <span style={{ flex: 1, fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.25)', textAlign: 'right' }}>بحث أو انتقل...</span>
              <kbd style={{ fontSize: 'var(--fs-base)', background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: '4px', color: 'rgba(255,255,255,0.25)', fontFamily: 'monospace', display: 'flex', alignItems: 'center', gap: '2px' }}>
                <Command size={9} style={{ display: 'inline' }} /> K
              </kbd>
            </button>
            <IconBtn>
              <Bell size={16} />
              <span style={{ position: 'absolute', top: '7px', right: '7px', width: '7px', height: '7px', background: '#FF6B6B', borderRadius: '50%', border: '2px solid #080A0E' }} />
            </IconBtn>
            <IconBtn><Settings size={16} /></IconBtn>
          </div>
        </header>

        {/* ─── Nav-driven content ─── */}
        <main style={{ padding: '32px' }}>

          {/* ══ HOME ══ */}
          {activeNav === 'home' && <>
            <div className="animate-fade-in" style={{ marginBottom: '32px' }}>
              <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(108,92,231,0.8)', marginBottom: '6px', fontWeight: 500 }}>مرحباً، {user.name} 👋</p>
              <h1 style={{ fontSize: '28px', fontWeight: 700, color: 'white', lineHeight: 1.3, marginBottom: '6px' }}>نظرة عامة على مشاريعك</h1>
              <p style={{ fontSize: 'var(--fs-md)', color: 'var(--muted-fg)' }}>تابع إحصائياتك وأحدث التعديلات</p>
            </div>
            <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '18px', marginBottom: '32px' }}>
              {stats.map(s => (
                <div key={s.label} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-color)', borderRadius: '18px', padding: '24px', transition: 'all var(--t-base)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = `${s.color}30`; (e.currentTarget as HTMLElement).style.background = `${s.color}08`; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.025)'; }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '18px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: 'var(--r-lg)', background: `${s.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><s.icon size={20} color={s.color} /></div>
                    <span style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.4)' }}>{s.label}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '32px', fontWeight: 700, color: 'white', lineHeight: 1 }}>{s.value}</span>
                    <span style={{ fontSize: 'var(--fs-md)', color: '#51CF66', background: 'rgba(81,207,102,0.1)', padding: '4px 10px', borderRadius: 'var(--r-2xl)', fontWeight: 500 }}>{s.change}</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '24px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                  <h2 style={{ fontSize: 'var(--fs-xl)', fontWeight: 600, color: 'white' }}>مشاريعك</h2>
                  <button onClick={() => setActiveNav('projects')} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: 'var(--fs-md)', color: 'rgba(108,92,231,0.8)', background: 'rgba(108,92,231,0.1)', border: '1px solid rgba(108,92,231,0.2)', padding: '7px 14px', borderRadius: '9px', cursor: 'pointer' }}>عرض الكل <ChevronLeft size={18} /></button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <Link href="/editor" style={{ textDecoration: 'none' }}>
                    <div style={{ borderRadius: '18px', padding: '28px', background: 'linear-gradient(135deg, rgba(108,92,231,0.12), rgba(0,180,216,0.06))', border: '1px dashed rgba(108,92,231,0.3)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '190px', gap: '16px', cursor: 'pointer', transition: 'all var(--t-base)', textAlign: 'center' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,92,231,0.6)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,92,231,0.3)'; }}>
                      <div style={{ width: '52px', height: '52px', borderRadius: 'var(--r-xl)', background: 'linear-gradient(135deg, #6C5CE7, #00B4D8)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 28px rgba(108,92,231,0.4)' }}><Plus size={26} color="white" /></div>
                      <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>مشروع جديد</span>
                      <span style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.3)' }}>أنشئ أداة من الصفر</span>
                    </div>
                  </Link>
                  {projectsLoading
                    ? [1, 2, 3].map(i => <SkeletonProjectCard key={i} />)
                    : projects.slice(0, 3).map(p => <ProjectCard key={p.id} project={p} />)
                  }
                </div>
              </div>
              <Panel title="إجراءات سريعة">
                {[
                  { icon: LayoutTemplate, label: 'استيراد قالب جاهز', color: '#00B4D8', nav: 'templates' },
                  { icon: Database, label: 'ربط قاعدة بيانات', color: '#51CF66', nav: 'data' },
                  { icon: Workflow, label: 'إنشاء تدفق عمل', color: '#FF9F43', nav: 'workflows' },
                  { icon: Palette, label: 'تخصيص السمات', color: '#FF6B6B', nav: 'themes' },
                ].map(a => (
                  <button key={a.label} onClick={() => setActiveNav(a.nav)} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '12px 16px', borderRadius: 'var(--r-lg)', width: '100%', background: 'transparent', border: '1px solid var(--border-color)', cursor: 'pointer', textAlign: 'right', transition: 'all var(--t-fast)', color: 'rgba(255,255,255,0.65)', fontSize: 'var(--fs-lg)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = `${a.color}10`; (e.currentTarget as HTMLElement).style.borderColor = `${a.color}25`; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.05)'; }}>
                    <div style={{ width: '34px', height: '34px', borderRadius: 'var(--r-md)', background: `${a.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><a.icon size={16} color={a.color} /></div>
                    {a.label}
                  </button>
                ))}
              </Panel>
            </div>
          </>}

          {/* ══ PROJECTS ══ */}
          {activeNav === 'projects' && <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
              <div>
                <h1 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'white', marginBottom: '4px' }}>المشاريع</h1>
                <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.3)' }}>جميع مشاريعك محفوظة في قاعدة البيانات</p>
              </div>
              <Link href="/editor" style={{ textDecoration: 'none' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '10px 20px', background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)', borderRadius: 'var(--r-lg)', cursor: 'pointer', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600 }}>
                  <Plus size={16} /> مشروع جديد
                </div>
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px' }}>
              {projectsLoading
                ? [1, 2, 3, 4, 5].map(i => <SkeletonProjectCard key={i} />)
                : projects.map(p => <ProjectCard key={p.id} project={p} />)
              }
              <Link href="/editor" style={{ textDecoration: 'none' }}>
                <div style={{ borderRadius: '18px', padding: '28px', background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '180px', gap: '16px', cursor: 'pointer', transition: 'all var(--t-base)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,92,231,0.4)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.1)'; }}>
                  <Plus size={32} color="rgba(108,92,231,0.5)" />
                  <span style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.3)' }}>مشروع جديد</span>
                </div>
              </Link>
            </div>
          </>}

          {/* ══ TEMPLATES ══ */}
          {activeNav === 'templates' && <>
            <div style={{ marginBottom: '28px' }}>
              <h1 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'white', marginBottom: '4px' }}>القوالب الجاهزة</h1>
              <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.3)' }}>ابدأ مشروعك بقالب جاهز في ثوانٍ</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
              {templateRegistry.map(t => (
                <button key={t.id} onClick={() => startFromTemplate(t.id)} style={{ padding: 0, margin: 0, background: 'none', border: 'none', textAlign: 'right', display: 'block', width: '100%', fontFamily: 'inherit' }}>
                  <div style={{ borderRadius: 'var(--r-xl)', padding: '20px', background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-color)', cursor: 'pointer', transition: 'all var(--t-base)', display: 'flex', flexDirection: 'column', gap: '16px', height: '100%' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = `${t.color}30`; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ width: '42px', height: '42px', borderRadius: 'var(--r-lg)', background: `${t.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>{t.icon}</div>
                      <span style={{ fontSize: 'var(--fs-base)', padding: '3px 8px', borderRadius: 'var(--r-2xl)', background: `${t.color}12`, color: t.color, fontWeight: 600 }}>قالب جاهز</span>
                    </div>
                    <div>
                      <p style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'rgba(255,255,255,0.85)', marginBottom: '4px' }}>{t.name}</p>
                      <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', lineHeight: 1.5 }}>{t.desc.split('—')[0]}</p>
                    </div>
                    <div style={{ padding: '7px 0', textAlign: 'center', borderRadius: 'var(--r-sm)', background: `${t.color}12`, border: `1px solid ${t.color}20`, fontSize: 'var(--fs-base)', fontWeight: 600, color: t.color, marginTop: 'auto' }}>ابدأ من قالب</div>
                  </div>
                </button>
              ))}
            </div>
          </>}

          {/* ══ DATA ══ */}
          {activeNav === 'data' && <DataSection />}

          {/* ══ WORKFLOWS ══ */}
          {activeNav === 'workflows' && <>
            <div style={{ marginBottom: '28px' }}>
              <h1 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'white', marginBottom: '4px' }}>تدفقات العمل</h1>
              <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.3)' }}>أتمتة المهام والعمليات التلقائية</p>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-color)', borderRadius: '18px', padding: '32px', textAlign: 'center' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚡</div>
              <p style={{ fontSize: '16px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', marginBottom: '8px' }}>لا توجد تدفقات بعد</p>
              <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.3)', marginBottom: '24px' }}>أنشئ تدفقات عمل تلقائية لمشاريعك</p>
              <Link href="/editor" style={{ textDecoration: 'none' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '16px', padding: '10px 24px', background: 'linear-gradient(135deg, #FF9F43, #FF6B6B)', borderRadius: 'var(--r-lg)', cursor: 'pointer', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600 }}>
                  <Plus size={16} /> إنشاء تدفق جديد
                </div>
              </Link>
            </div>
          </>}

          {/* ══ THEMES ══ */}
          {activeNav === 'themes' && <>
            <div style={{ marginBottom: '28px' }}>
              <h1 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'white', marginBottom: '4px' }}>السمات والمظهر</h1>
              <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.3)' }}>خصّص مظهر تطبيقاتك بالكامل</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '18px' }}>
              {[
                { name: 'داكن احترافي', colors: ['#080A0E', '#6C5CE7', '#00B4D8'], desc: 'الافتراضي — داكن وأنيق' },
                { name: 'أزرق المحيط', colors: ['#0A1628', '#1E6BFF', '#00D2FF'], desc: 'ألوان زرقاء مريحة للعين' },
                { name: 'أخضر الغابة', colors: ['#0A1A0F', '#2ECC71', '#27AE60'], desc: 'تصميم طبيعي هادئ' },
                { name: 'غروب الشمس', colors: ['#1A0A08', '#FF6B35', '#FFB347'], desc: 'ألوان دافئة وحيوية' },
                { name: 'فاتح نظيف', colors: ['#F8FAFC', '#6C5CE7', '#334155'], desc: 'واجهة فاتحة واضحة' },
                { name: 'مؤسسي', colors: ['#0D1117', '#1F6FEB', '#58A6FF'], desc: 'مظهر احترافي للشركات' },
              ].map(theme => (
                <div key={theme.name} style={{ borderRadius: 'var(--r-xl)', overflow: 'hidden', border: '1px solid var(--border-color)', cursor: 'pointer', transition: 'all var(--t-base)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 32px rgba(0,0,0,0.3)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; (e.currentTarget as HTMLElement).style.boxShadow = 'none'; }}>
                  <div style={{ height: '72px', background: theme.colors[0], display: 'flex', gap: '16px', alignItems: 'center', justifyContent: 'center' }}>
                    {theme.colors.map((c, i) => <div key={i} style={{ width: '24px', height: '24px', borderRadius: '50%', background: c, border: '2px solid rgba(255,255,255,0.15)' }} />)}
                  </div>
                  <div style={{ padding: '16px', background: 'rgba(255,255,255,0.025)' }}>
                    <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.85)', marginBottom: '4px' }}>{theme.name}</p>
                    <p style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)' }}>{theme.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </>}

        </main>
      </div>
    </div>
  );
}


// ─── Sub-components ─────────────────────────────────────────
function IconBtn({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      width: '36px', height: '36px', borderRadius: 'var(--r-md)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
      cursor: 'pointer', color: 'rgba(255,255,255,0.45)', position: 'relative',
    }}>{children}</div>
  );
}

function Panel({ title, children, flex }: { title: string; children: React.ReactNode; flex?: boolean }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-color)',
      borderRadius: '18px', padding: '22px', ...(flex ? { flex: 1 } : {}),
    }}>
      <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.6)', marginBottom: '16px', letterSpacing: '0.3px' }}>{title}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>{children}</div>
    </div>
  );
}

function ProjectCard({ project }: { project: Project }) {
  // Show a visual indicator based on project recency (all new = 100%)
  const progress = 100;
  return (
    <Link href={`/editor/${project.id}`} style={{ textDecoration: 'none' }} className="animate-fade-in">
      <div style={{
        borderRadius: '18px', padding: '22px',
        background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-color)',
        cursor: 'pointer', transition: 'all var(--t-base)',
        minHeight: '180px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = `${project.color}40`; (e.currentTarget as HTMLElement).style.transform = 'translateY(-3px)'; (e.currentTarget as HTMLElement).style.boxShadow = `0 16px 48px ${project.color}14`; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; (e.currentTarget as HTMLElement).style.boxShadow = 'none'; }}
      >
        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '44px', height: '44px', borderRadius: 'var(--r-lg)',
              background: `${project.color}18`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px',
              border: `1px solid ${project.color}20`,
            }}>{project.icon}</div>
            <div>
              <p style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'rgba(255,255,255,0.9)', marginBottom: '5px' }}>{project.name}</p>
              {project.description && (
                <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', display: 'block', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{project.description}</span>
              )}
            </div>
          </div>
          <MoreHorizontal size={16} color="rgba(255,255,255,0.15)" />
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '16px' }}>
            <span style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', display: 'flex', alignItems: 'center', gap: '4px' }}><Blocks size={11} /> {project.pageCount} صفحة</span>
          </div>
          <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={10} /> {project.updatedAt}</span>
        </div>
      </div>
    </Link>
  );
}

// ─── DataSection ─────────────────────────────────────────────
const API = 'http://localhost:4000/api';

type DS = { id: string; name: string; type: string; status: 'pending' | 'connected' | 'error' };

function DataSection() {
  const [sources, setSources] = useState<DS[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, { ok: boolean; msg: string }>>({});
  const [manageDs, setManageDs] = useState<DS | null>(null); // kept for legacy, replaced by /database/:id nav


  const load = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('prisoft_token');
      const res = await fetch(`${API}/datasources`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setSources(await res.json());
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string) => {
    const token = localStorage.getItem('prisoft_token');
    await fetch(`${API}/datasources/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    setSources(s => s.filter(x => x.id !== id));
  };

  const handleTest = async (id: string) => {
    setTesting(id);
    const token = localStorage.getItem('prisoft_token');
    try {
      const res = await fetch(`${API}/datasources/${id}/test`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setTestResult(r => ({ ...r, [id]: { ok: data.success, msg: data.success ? data.version?.split(' ').slice(0, 2).join(' ') || 'متصل' : data.error || 'فشل' } }));
      setSources(s => s.map(x => x.id === id ? { ...x, status: data.success ? 'connected' : 'error' } : x));
    } finally { setTesting(null); }
  };

  const statusColor = (s: DS['status']) => s === 'connected' ? '#51CF66' : s === 'error' ? '#FF6B6B' : '#FF9F43';
  const statusLabel = (s: DS['status']) => s === 'connected' ? 'متصل' : s === 'error' ? 'خطأ' : 'معلّق';

  return (
    <>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
        <div>
          <h1 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 700, color: 'white', marginBottom: '4px' }}>مصادر البيانات</h1>
          <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.3)' }}>ربط قواعد البيانات — مدمجة (SQLite) أو خارجية (PostgreSQL)</p>
        </div>
        <button onClick={() => setShowModal(true)} style={{
          display: 'flex', alignItems: 'center', gap: '16px', padding: '10px 20px',
          background: 'linear-gradient(135deg, #6C5CE7, #5A4ED1)', borderRadius: 'var(--r-lg)',
          cursor: 'pointer', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600, border: 'none',
        }}>
          <Plus size={16} /> إضافة مصدر بيانات
        </button>
      </div>

      {/* List */}
      {loading ? (
        <SkeletonDataList count={3} />
      ) : sources.length === 0 ? (
        <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '18px', padding: '60px 32px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🗄️</div>
          <p style={{ fontSize: '16px', fontWeight: 600, color: 'rgba(255,255,255,0.6)', marginBottom: '8px' }}>لا توجد مصادر بيانات بعد</p>
          <p style={{ fontSize: 'var(--fs-lg)', color: 'rgba(255,255,255,0.25)', marginBottom: '24px' }}>اضغط «إضافة مصدر بيانات» للبدء</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px', maxWidth: '400px', margin: '0 auto' }}>
            {[{ icon: '🗃️', name: 'مدمج (SQLite)', desc: 'لا يحتاج إعداداً — موصى به', color: '#51CF66' }, { icon: '🐘', name: 'PostgreSQL', desc: 'اتصال بقاعدة خارجية', color: '#A78BFA' }].map(db => (
              <div key={db.name} style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', border: `1px solid ${db.color}20`, borderRadius: 'var(--r-lg)' }}>
                <div style={{ fontSize: 'var(--fs-2xl)', marginBottom: '8px' }}>{db.icon}</div>
                <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: db.color, marginBottom: '2px' }}>{db.name}</p>
                <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)' }}>{db.desc}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {sources.map(ds => (
            <div key={ds.id} style={{
              background: 'rgba(255,255,255,0.025)', border: `1px solid ${ds.type === 'builtin' ? 'rgba(81,207,102,0.12)' : 'rgba(255,255,255,0.07)'}`,
              borderRadius: 'var(--r-xl)', padding: '20px 24px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1 }}>
                <div style={{ width: '44px', height: '44px', borderRadius: 'var(--r-lg)', background: ds.type === 'builtin' ? 'rgba(81,207,102,0.1)' : 'rgba(108,92,231,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>
                  {ds.type === 'builtin' ? '🗃️' : '🐘'}
                </div>
                <div>
                  <p style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: 'rgba(255,255,255,0.9)', marginBottom: '4px' }}>{ds.name}</p>
                  <p style={{ fontSize: 'var(--fs-base)', color: ds.type === 'builtin' ? 'rgba(81,207,102,0.6)' : 'rgba(255,255,255,0.3)' }}>
                    {ds.type === 'builtin' ? 'SQLite مدمج' : 'PostgreSQL'}
                  </p>
                  {testResult[ds.id] && (
                    <p style={{ fontSize: 'var(--fs-base)', color: testResult[ds.id].ok ? '#51CF66' : '#FF6B6B', marginTop: '3px' }}>
                      {testResult[ds.id].msg}
                    </p>
                  )}
                </div>
              </div>

              {/* Status badge */}
              <span style={{
                fontSize: 'var(--fs-base)', padding: '4px 10px', borderRadius: 'var(--r-2xl)', fontWeight: 600,
                background: `${statusColor(ds.status)}18`, color: statusColor(ds.status),
                border: `1px solid ${statusColor(ds.status)}30`, whiteSpace: 'nowrap',
              }}>● {statusLabel(ds.status)}</span>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '16px' }}>
                {ds.type === 'builtin' && (
                  <Link href={`/database/${ds.id}`} style={{ textDecoration: 'none' }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '9px',
                      background: 'rgba(81,207,102,0.1)', border: '1px solid rgba(81,207,102,0.2)',
                      color: '#51CF66', fontSize: 'var(--fs-md)', cursor: 'pointer', fontWeight: 500,
                    }}>
                      <Database size={18} /> فتح منشئ البيانات
                    </div>
                  </Link>
                )}
                {ds.type !== 'builtin' && (
                  <button onClick={() => handleTest(ds.id)} disabled={testing === ds.id} style={{
                    display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '9px',
                    background: 'rgba(81,207,102,0.1)', border: '1px solid rgba(81,207,102,0.2)',
                    color: '#51CF66', fontSize: 'var(--fs-md)', cursor: 'pointer', fontWeight: 500,
                  }}>
                    {testing === ds.id ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <RefreshCw size={18} />}
                    اختبار
                  </button>
                )}

                <button onClick={() => handleDelete(ds.id)} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', width: '34px', height: '34px',
                  borderRadius: '9px', background: 'rgba(255,107,107,0.08)', border: '1px solid rgba(255,107,107,0.15)',
                  cursor: 'pointer', color: 'rgba(255,107,107,0.7)',
                }}>
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      {showModal && <AddDatasourceModal onClose={() => setShowModal(false)} onAdded={ds => { setSources(s => [...s, ds]); setShowModal(false); }} />}
    </>
  );
}


function AddDatasourceModal({ onClose, onAdded }: { onClose: () => void; onAdded: (ds: DS) => void }) {
  const [dbType, setDbType] = useState<'builtin' | 'postgresql' | null>(null);
  const [form, setForm] = useState({ name: '', host: 'localhost', port: '5432', database: '', username: 'postgres', password: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const f = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(prev => ({ ...prev, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) { setErr('الاسم مطلوب'); return; }
    if (dbType === 'postgresql' && (!form.host || !form.database)) { setErr('يرجى تعبئة المضيف واسم قاعدة البيانات'); return; }
    setSaving(true); setErr('');
    try {
      const token = localStorage.getItem('prisoft_token');
      const body: any = { name: form.name, type: dbType };
      if (dbType === 'postgresql') Object.assign(body, { host: form.host, port: Number(form.port), database: form.database, username: form.username, password: form.password });
      const res = await fetch(`${API}/datasources`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || 'خطأ'); }
      onAdded(await res.json());
    } catch (e: any) { setErr(e.message); } finally { setSaving(false); }
  };

  const inp = (label: string, key: keyof typeof form, placeholder = '', type = 'text') => (
    <div style={{ marginBottom: '14px' }}>
      <label style={{ display: 'block', fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.6)', marginBottom: '6px' }}>{label}</label>
      <input type={type} value={form[key]} onChange={f(key)} placeholder={placeholder} style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '9px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', color: 'rgba(255,255,255,0.85)', fontSize: 'var(--fs-lg)', outline: 'none' }} />
    </div>
  );

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, backdropFilter: 'blur(6px)' }}>
      <div style={{ width: '500px', background: '#0F1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 'var(--r-2xl)', padding: '32px', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '16px', left: '16px', background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 'var(--r-sm)', width: '32px', height: '32px', cursor: 'pointer', color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} /></button>

        <h2 style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'white', marginBottom: '4px' }}>إضافة مصدر بيانات</h2>
        <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.3)', marginBottom: '24px' }}>اختر نوع قاعدة البيانات</p>

        {/* Type picker */}
        {!dbType && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            {/* Builtin */}
            <button onClick={() => setDbType('builtin')} style={{ padding: '24px 20px', background: 'rgba(81,207,102,0.06)', border: '1px solid rgba(81,207,102,0.2)', borderRadius: 'var(--r-xl)', cursor: 'pointer', textAlign: 'right', transition: 'all var(--t-fast)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(81,207,102,0.12)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(81,207,102,0.4)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(81,207,102,0.06)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(81,207,102,0.2)'; }}>
              <div style={{ fontSize: '28px', marginBottom: '10px' }}>🗃️</div>
              <p style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: '#51CF66', marginBottom: '4px' }}>مدمج (SQLite)</p>
              <p style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', lineHeight: 1.5 }}>قاعدة بيانات داخل التطبيق، لا يحتاج اتصالاً خارجياً</p>
              <div style={{ marginTop: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: 'var(--fs-base)', padding: '3px 8px', background: 'rgba(81,207,102,0.15)', color: '#51CF66', borderRadius: 'var(--r-2xl)', fontWeight: 600 }}>
                ✓ موصى به
              </div>
            </button>
            {/* PostgreSQL */}
            <button onClick={() => setDbType('postgresql')} style={{ padding: '24px 20px', background: 'rgba(108,92,231,0.06)', border: '1px solid rgba(108,92,231,0.2)', borderRadius: 'var(--r-xl)', cursor: 'pointer', textAlign: 'right', transition: 'all var(--t-fast)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(108,92,231,0.12)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,92,231,0.4)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(108,92,231,0.06)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,92,231,0.2)'; }}>
              <div style={{ fontSize: '28px', marginBottom: '10px' }}>🐘</div>
              <p style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: '#A78BFA', marginBottom: '4px' }}>PostgreSQL</p>
              <p style={{ fontSize: 'var(--fs-base)', color: 'var(--muted-fg)', lineHeight: 1.5 }}>اتصال بقاعدة بيانات خارجية عبر بيانات الاتصال</p>
            </button>
          </div>
        )}

        {/* Form */}
        {dbType && (
          <form onSubmit={handleSubmit}>
            {dbType === 'builtin' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '14px 16px', background: 'rgba(81,207,102,0.07)', border: '1px solid rgba(81,207,102,0.2)', borderRadius: 'var(--r-md)', marginBottom: '18px' }}>
                <span style={{ fontSize: 'var(--fs-xl)' }}>🗃️</span>
                <div>
                  <p style={{ fontSize: 'var(--fs-md)', fontWeight: 600, color: '#51CF66' }}>قاعدة بيانات مدمجة (SQLite)</p>
                  <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)' }}>تعمل فوراً دون أي إعداد خارجي</p>
                </div>
              </div>
            )}
            {inp('اسم المصدر *', 'name', dbType === 'builtin' ? 'مثال: بيانات المشروع' : 'مثال: قاعدة الإنتاج')}
            {dbType === 'postgresql' && <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: '16px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.6)', marginBottom: '6px' }}>المضيف *</label>
                  <input value={form.host} onChange={f('host')} placeholder="localhost" style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '9px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', color: 'rgba(255,255,255,0.85)', fontSize: 'var(--fs-lg)', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.6)', marginBottom: '6px' }}>المنفذ</label>
                  <input value={form.port} onChange={f('port')} style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '9px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', color: 'rgba(255,255,255,0.85)', fontSize: 'var(--fs-lg)', outline: 'none' }} />
                </div>
              </div>
              {inp('اسم قاعدة البيانات *', 'database', 'mydb')}
              {inp('المستخدم', 'username', 'postgres')}
              {inp('كلمة المرور', 'password', '••••••••', 'password')}
            </>}

            {err && <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '10px 14px', borderRadius: '9px', background: 'rgba(255,107,107,0.08)', border: '1px solid rgba(255,107,107,0.2)', color: '#FF6B6B', fontSize: 'var(--fs-md)', marginBottom: '14px' }}><AlertCircle size={16} /> {err}</div>}

            <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
              <button type="button" onClick={() => setDbType(null)} style={{ padding: '11px 18px', borderRadius: 'var(--r-md)', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontSize: 'var(--fs-lg)' }}>← رجوع</button>
              <button type="submit" disabled={saving} style={{ flex: 1, padding: '11px', borderRadius: 'var(--r-md)', background: dbType === 'builtin' ? 'linear-gradient(135deg, #51CF66, #38A169)' : 'linear-gradient(135deg, #6C5CE7, #5A4ED1)', border: 'none', color: 'white', cursor: 'pointer', fontSize: 'var(--fs-lg)', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
                {saving ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Check size={18} />}
                {saving ? 'جاري الإنشاء...' : dbType === 'builtin' ? 'إنشاء قاعدة البيانات' : 'إضافة الاتصال'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── BuiltinTableManager ─────────────────────────────────────
type TableInfo = { name: string; columns: { name: string; type: string; pk: boolean }[]; rows: number };

function BuiltinTableManager({ dsId, dsName, onClose }: { dsId: string; dsName: string; onClose: () => void }) {
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [sql, setSql] = useState('CREATE TABLE customers (\n  id INTEGER PRIMARY KEY,\n  name TEXT NOT NULL,\n  email TEXT,\n  created_at TEXT DEFAULT (datetime(\'now\'))\n);');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const token = localStorage.getItem('prisoft_token');
    const res = await fetch(`${API}/builtin/${dsId}/tables`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) { const d = await res.json(); setTables(d.tables || []); }
    setLoading(false);
  }, [dsId]);

  useEffect(() => { load(); }, [load]);

  const runSql = async () => {
    setRunning(true); setResult(null);
    const token = localStorage.getItem('prisoft_token');
    try {
      const res = await fetch(`${API}/builtin/${dsId}/query`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ sql }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setResult({ ok: true, msg: d.rowsAffected !== undefined ? `تم التنفيذ — ${d.rowsAffected} صفوف متأثرة` : `${d.rowCount} صفوف` });
      load();
    } catch (e: any) { setResult({ ok: false, msg: e.message }); } finally { setRunning(false); }
  };

  const dropTable = async (name: string) => {
    if (!confirm(`حذف الجدول "${name}"؟`)) return;
    const token = localStorage.getItem('prisoft_token');
    await fetch(`${API}/builtin/${dsId}/tables/${name}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    load();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, backdropFilter: 'blur(8px)' }}>
      <div style={{ width: '860px', maxHeight: '85vh', background: '#0F1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 'var(--r-2xl)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <span style={{ fontSize: '20px' }}>🗃️</span>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 700, color: 'white' }}>{dsName}</h2>
              <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)' }}>قاعدة بيانات SQLite مدمجة</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 'var(--r-sm)', width: '32px', height: '32px', cursor: 'pointer', color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} /></button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', flex: 1, overflow: 'hidden' }}>
          {/* Tables list */}
          <div style={{ borderLeft: '1px solid var(--border-color)', padding: '16px', overflowY: 'auto' }}>
            <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', marginBottom: '12px', fontWeight: 600, letterSpacing: '0.5px' }}>الجداول ({tables.length})</p>
            {loading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite', color: 'rgba(255,255,255,0.3)' }} /> :
              tables.length === 0 ? <p style={{ fontSize: 'var(--fs-md)', color: 'rgba(255,255,255,0.2)', textAlign: 'center', padding: '20px 0' }}>لا توجد جداول بعد</p> :
                tables.map(t => (
                  <div key={t.name} style={{ padding: '10px 14px', borderRadius: 'var(--r-md)', background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-color)', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <p style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>{t.name}</p>
                      <button onClick={() => dropTable(t.name)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,107,107,0.5)', padding: '2px' }}><Trash2 size={16} /></button>
                    </div>
                    <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.25)' }}>{t.columns.length} أعمدة · {t.rows} صفوف</p>
                    <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {t.columns.slice(0, 4).map(c => (
                        <span key={c.name} style={{ fontSize: 'var(--fs-base)', padding: '2px 6px', borderRadius: '4px', background: c.pk ? 'rgba(108,92,231,0.15)' : 'rgba(255,255,255,0.04)', color: c.pk ? '#A78BFA' : 'rgba(255,255,255,0.3)' }}>{c.name}</span>
                      ))}
                      {t.columns.length > 4 && <span style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.2)' }}>+{t.columns.length - 4}</span>}
                    </div>
                  </div>
                ))
            }
          </div>

          {/* SQL Runner */}
          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.3)', fontWeight: 600, letterSpacing: '0.5px' }}>محرر SQL</p>
            <textarea value={sql} onChange={e => setSql(e.target.value)} rows={8} style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: 'var(--r-md)', padding: '14px 16px', color: 'rgba(255,255,255,0.8)', fontSize: 'var(--fs-md)', fontFamily: 'monospace', outline: 'none', resize: 'vertical', lineHeight: 1.7 }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <button onClick={runSql} disabled={running} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 20px', background: 'linear-gradient(135deg, #51CF66, #38A169)', border: 'none', borderRadius: 'var(--r-md)', color: 'white', fontSize: 'var(--fs-lg)', fontWeight: 600, cursor: 'pointer' }}>
                {running ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Zap size={16} />}
                تنفيذ
              </button>
              {result && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '9px', background: result.ok ? 'rgba(81,207,102,0.08)' : 'rgba(255,107,107,0.08)', border: `1px solid ${result.ok ? 'rgba(81,207,102,0.2)' : 'rgba(255,107,107,0.2)'}`, color: result.ok ? '#51CF66' : '#FF6B6B', fontSize: 'var(--fs-md)' }}>
                  {result.ok ? <Check size={18} /> : <AlertCircle size={18} />} {result.msg}
                </div>
              )}
            </div>
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: 'var(--r-md)', padding: '14px 16px' }}>
              <p style={{ fontSize: 'var(--fs-base)', color: 'rgba(255,255,255,0.25)', lineHeight: 1.7, fontFamily: 'monospace' }}>
                أمثلة:<br />
                • <span style={{ color: 'rgba(108,92,231,0.7)' }}>CREATE TABLE orders (id INTEGER PRIMARY KEY, total REAL, status TEXT);</span><br />
                • <span style={{ color: 'rgba(108,92,231,0.7)' }}>INSERT INTO customers (name, email) VALUES (&#39;أحمد&#39;, &#39;ahmed@co.com&#39;);</span><br />
                • <span style={{ color: 'rgba(108,92,231,0.7)' }}>SELECT * FROM customers;</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
