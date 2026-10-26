import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { AdminLogin } from './AdminLogin'

export type AdminSectionKey =
  | 'overview'
  | 'preview'
  | 'profile'
  | 'projects'
  | 'achievements'
  | 'skills'
  | 'social'
  | 'contact'
  | 'settings'

interface AdminLayoutProps {
  currentSection: AdminSectionKey
  onSelectSection: (section: AdminSectionKey) => void
  children: React.ReactNode
}

interface NavItem {
  key: AdminSectionKey
  label: string
  icon: string
  badge?: string
}

const NAV_ITEMS: NavItem[] = [
  { key: 'overview', label: 'Overview', icon: '📊' },
  { key: 'preview', label: 'Live Preview', icon: '🎮' },
  { key: 'profile', label: 'About Me', icon: '👤' },
  { key: 'projects', label: 'Projects', icon: '🚀' },
  { key: 'achievements', label: 'Achievements', icon: '🏆' },
  { key: 'skills', label: 'Skills', icon: '⚡' },
  { key: 'social', label: 'Social Links', icon: '🔗' },
  { key: 'contact', label: 'Contact & Resume', icon: '📫' },
  { key: 'settings', label: 'Site Settings', icon: '⚙️' },
]

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentSection,
  onSelectSection,
  children,
}) => {
  const { user, isAdmin, isConfigured, isLoading, signOut, refreshAdminStatus } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [copiedSql, setCopiedSql] = useState(false)
  const [verifyingStatus, setVerifyingStatus] = useState(false)
  const [verifyError, setVerifyError] = useState<string | null>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0
    }
  }, [currentSection])

  // 1. Loading state
  if (isLoading && !user) {
    return (
      <div className="admin-loading-screen">
        <div className="admin-spinner" />
        <p>Verifying secure session...</p>
      </div>
    )
  }

  // 2. Not logged in -> Show Login View
  if (!user) {
    return <AdminLogin />
  }

  // 3. Logged in, but NOT in admin allowlist -> Setup Admin Privileges Screen
  if (!isAdmin) {
    const sqlSnippet = `INSERT INTO public.admin_users (user_id, email) VALUES ('${user.id}', '${user.email || ''}') ON CONFLICT (user_id) DO NOTHING;`

    const handleCopySql = () => {
      navigator.clipboard.writeText(sqlSnippet)
      setCopiedSql(true)
      setTimeout(() => setCopiedSql(false), 2500)
    }

    const handleVerifyAdmin = async () => {
      setVerifyingStatus(true)
      setVerifyError(null)
      try {
        const isNowAdmin = await refreshAdminStatus()
        if (!isNowAdmin) {
          setVerifyError(
            'Account is not yet present in public.admin_users. Please paste and run the SQL query above in your Supabase SQL Editor, then click this button again.'
          )
        }
      } catch (err: unknown) {
        setVerifyError(err instanceof Error ? err.message : 'Failed to verify admin status')
      } finally {
        setVerifyingStatus(false)
      }
    }

    return (
      <div className="admin-login-wrapper" style={{ padding: '2rem 1rem' }}>
        <div className="admin-card" style={{ maxWidth: '620px', margin: '2rem auto', textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🔐</div>
          <h2 style={{ color: '#d4af37', marginBottom: '0.5rem' }}>Step 2: Activate Admin Privileges</h2>
          <p style={{ color: 'var(--admin-text-muted)', marginBottom: '1.25rem', lineHeight: '1.6', fontSize: '0.95rem' }}>
            Account created for <strong>{user.email}</strong>! To protect your portfolio, only designated accounts can edit content. Run the 1-line query below in your Supabase SQL Editor to grant admin access.
          </p>

          {verifyError && (
            <div className="admin-alert admin-alert-danger" style={{ marginBottom: '1rem', textAlign: 'left' }}>
              {verifyError}
            </div>
          )}

          <div style={{
            background: 'var(--admin-surface-2)',
            border: '1px solid var(--admin-border)',
            borderRadius: '6px',
            padding: '1.25rem',
            textAlign: 'left',
            marginBottom: '1.5rem',
            fontSize: '0.85rem'
          }}>
            <p style={{ margin: '0 0 0.5rem 0', color: 'var(--admin-text)' }}>
              <strong>Your Supabase User ID (UUID):</strong>
            </p>
            <code style={{ display: 'block', wordBreak: 'break-all', color: 'var(--admin-primary)', marginBottom: '1rem', background: '#111', padding: '6px 10px', borderRadius: '4px' }}>
              {user.id}
            </code>
            <p style={{ margin: '0 0 0.5rem 0', color: 'var(--admin-text)' }}>
              Execute this in your <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--admin-accent)' }}>Supabase SQL Editor ↗</a> (or run <code>supabase/setup_everything.sql</code> if tables aren't created yet):
            </p>
            <pre style={{
              background: '#0e0e0e',
              padding: '0.75rem',
              borderRadius: '4px',
              overflowX: 'auto',
              color: '#d4af37',
              fontSize: '0.8rem',
              margin: '0.5rem 0',
              border: '1px solid #2d2b27'
            }}>
              {sqlSnippet}
            </pre>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              <button
                type="button"
                className="admin-btn admin-btn-sm admin-btn-secondary"
                onClick={handleCopySql}
              >
                {copiedSql ? '✓ Copied SQL to Clipboard' : '📋 Copy Activation Query'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={handleVerifyAdmin}
              disabled={verifyingStatus}
            >
              {verifyingStatus ? 'Verifying in Supabase...' : '🔄 I Have Run the SQL · Enter Dashboard'}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={signOut}
            >
              Sign Out / Switch Account
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 4. Authenticated & Authorized Admin Layout
  const activeItem = NAV_ITEMS.find(n => n.key === currentSection)

  return (
    <div className="admin-root">
      {/* Mobile Top Navigation Bar (Hidden on desktop via CSS) */}
      <header className="admin-mobile-bar">
        <button
          type="button"
          className="admin-hamburger"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle Navigation Menu"
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>
        <span className="admin-mobile-brand">PORTFOLIO CMS</span>
        <button
          type="button"
          className="admin-btn admin-btn-sm admin-btn-primary"
          onClick={() => onSelectSection('preview')}
        >
          🎮 Preview
        </button>
      </header>

      {/* Sidebar Navigation */}
      <aside className={`admin-sidebar ${mobileMenuOpen ? 'admin-sidebar-open' : ''}`}>
        <div className="admin-sidebar-header">
          <div className="admin-brand-icon">❖</div>
          <div className="admin-brand-info">
            <span className="admin-brand-title">PORTFOLIO CMS</span>
            <span className="admin-brand-version">v1.0 • Supabase</span>
          </div>
        </div>

        <div className="admin-user-profile">
          <div className="admin-avatar">
            {user.email ? user.email.slice(0, 2).toUpperCase() : 'AD'}
          </div>
          <div className="admin-user-details">
            <span className="admin-user-email" title={user.email}>
              {user.email}
            </span>
            <span className="admin-badge admin-badge-success">Admin</span>
          </div>
        </div>

        <nav className="admin-nav" role="navigation">
          {NAV_ITEMS.map(item => {
            const isActive = currentSection === item.key
            return (
              <button
                key={item.key}
                type="button"
                className={`admin-nav-item ${isActive ? 'admin-nav-item-active' : ''}`}
                onClick={() => {
                  onSelectSection(item.key)
                  setMobileMenuOpen(false)
                }}
              >
                <span className="admin-nav-icon">{item.icon}</span>
                <span className="admin-nav-label">{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <a
            href="/"
            className="admin-nav-item admin-view-site-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="admin-nav-icon">↗</span>
            <span className="admin-nav-label">Live Site Tab</span>
          </a>
          <button
            type="button"
            className="admin-nav-item admin-logout-btn"
            onClick={signOut}
          >
            <span className="admin-nav-icon">🚪</span>
            <span className="admin-nav-label">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Backdrop for mobile drawer */}
      {mobileMenuOpen && (
        <div
          className="admin-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumbs">
            <span className="admin-breadcrumb-muted">CMS</span>
            <span className="admin-breadcrumb-sep">/</span>
            <span className="admin-breadcrumb-active">{activeItem?.label || 'Section'}</span>
          </div>
          <div className="admin-topbar-actions">
            {!isConfigured && (
              <span className="admin-badge admin-badge-warning" title="Supabase environment variables not set">
                Offline Mode
              </span>
            )}
            <button
              type="button"
              className={`admin-btn admin-btn-sm ${currentSection === 'preview' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
              onClick={() => onSelectSection('preview')}
            >
              🎮 Live Preview
            </button>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="admin-btn admin-btn-sm admin-btn-secondary"
            >
              View World ↗
            </a>
          </div>
        </header>

        <div ref={contentRef} className="admin-content-container">
          {children}
        </div>
      </main>
    </div>
  )
}
