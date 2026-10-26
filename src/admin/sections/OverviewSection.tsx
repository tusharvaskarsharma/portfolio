import { useEffect, useState } from 'react'
import {
  getAdminProjects,
  getAdminAchievements,
  getAdminSkills,
  getAdminSocialLinks,
  type DbProject,
  type DbAchievement,
  type DbSkill,
  type DbSocialLink,
} from '../../lib/portfolioService'
import { isSupabaseConfigured } from '../../lib/supabase'

interface OverviewSectionProps {
  onNavigate: (section: string) => void
}

export function OverviewSection({ onNavigate }: OverviewSectionProps) {
  const [projects, setProjects] = useState<DbProject[]>([])
  const [achievements, setAchievements] = useState<DbAchievement[]>([])
  const [skills, setSkills] = useState<DbSkill[]>([])
  const [socialLinks, setSocialLinks] = useState<DbSocialLink[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadStats() {
      try {
        const [p, a, s, l] = await Promise.all([
          getAdminProjects(),
          getAdminAchievements(),
          getAdminSkills(),
          getAdminSocialLinks(),
        ])
        setProjects(p)
        setAchievements(a)
        setSkills(s)
        setSocialLinks(l)
      } catch (err) {
        console.warn('Overview stats error:', err)
      } finally {
        setIsLoading(false)
      }
    }
    loadStats()
  }, [])

  const publishedProjects = projects.filter((p) => p.is_published).length
  const draftProjects = projects.length - publishedProjects
  const isConnected = isSupabaseConfigured()

  return (
    <div>
      <div className="admin-card-header" style={{ marginBottom: '24px' }}>
        <div>
          <h2 className="admin-card-title">Portfolio Overview</h2>
          <p className="admin-card-subtitle">System status, live content counts, and quick actions</p>
        </div>
        <div>
          <span className={`admin-badge ${isConnected ? 'published' : 'draft'}`}>
            {isConnected ? '● Supabase Connected' : '○ Local Fallback Mode'}
          </span>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('projects')}>
          <div className="admin-stat-icon">⚡</div>
          <div>
            <div className="admin-stat-val">{isLoading ? '...' : projects.length}</div>
            <div className="admin-stat-label">
              Projects ({publishedProjects} pub, {draftProjects} draft)
            </div>
          </div>
        </div>

        <div className="admin-stat-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('achievements')}>
          <div className="admin-stat-icon">🏆</div>
          <div>
            <div className="admin-stat-val">{isLoading ? '...' : achievements.length}</div>
            <div className="admin-stat-label">Achievements & Honors</div>
          </div>
        </div>

        <div className="admin-stat-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('skills')}>
          <div className="admin-stat-icon">✦</div>
          <div>
            <div className="admin-stat-val">{isLoading ? '...' : skills.length}</div>
            <div className="admin-stat-label">Technical Skills</div>
          </div>
        </div>

        <div className="admin-stat-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('social')}>
          <div className="admin-stat-icon">🔗</div>
          <div>
            <div className="admin-stat-val">{isLoading ? '...' : socialLinks.length}</div>
            <div className="admin-stat-label">Social & Profile Links</div>
          </div>
        </div>
      </div>

      {/* Live Preview Feature Hero Banner */}
      <div className="admin-card" style={{
        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(56, 189, 248, 0.08) 100%)',
        border: '1px solid rgba(16, 185, 129, 0.35)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        marginBottom: '24px',
        padding: '20px 24px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span style={{ fontSize: '22px' }}>🎮</span>
            <h3 style={{ fontSize: '16px', margin: 0, color: '#f8fafc', fontWeight: 700 }}>
              Real-Time 3D Portfolio Preview
            </h3>
            <span className="admin-badge published">Live Voxel Engine</span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--admin-text-muted)', margin: 0, maxWidth: '680px', lineHeight: 1.5 }}>
            Test the live 3D island with character jump physics, WASD movement, sound synthesizer, 5 modal zones, guided tour, and desktop/tablet/mobile viewport presets.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => onNavigate('preview')}
          >
            Launch Live Preview →
          </button>
        </div>
      </div>

      {/* Quick Launch Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        <div className="admin-card">
          <h3 style={{ fontSize: '15px', margin: '0 0 10px', color: 'var(--admin-primary)' }}>
            👤 About Me & Identity
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--admin-text-muted)', lineHeight: '1.5', margin: '0 0 16px' }}>
            Manage your headline, developer journey, what you build, approach philosophy, and career search status.
          </p>
          <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => onNavigate('profile')}>
            Edit Profile →
          </button>
        </div>

        <div className="admin-card">
          <h3 style={{ fontSize: '15px', margin: '0 0 10px', color: 'var(--admin-primary)' }}>
            ⚡ Projects Lab
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--admin-text-muted)', lineHeight: '1.5', margin: '0 0 16px' }}>
            Add new projects, update GitHub or live demo links, upload screenshots, and toggle draft/published status.
          </p>
          <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => onNavigate('projects')}>
            Manage Projects →
          </button>
        </div>

        <div className="admin-card">
          <h3 style={{ fontSize: '15px', margin: '0 0 10px', color: 'var(--admin-primary)' }}>
            🏆 Achievements & Awards
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--admin-text-muted)', lineHeight: '1.5', margin: '0 0 16px' }}>
            Highlight competition placements, hackathon prizes, and milestones with event details and date badges.
          </p>
          <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => onNavigate('achievements')}>
            Manage Achievements →
          </button>
        </div>

        <div className="admin-card">
          <h3 style={{ fontSize: '15px', margin: '0 0 10px', color: 'var(--admin-primary)' }}>
            ⚙ Global Site Settings
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--admin-text-muted)', lineHeight: '1.5', margin: '0 0 16px' }}>
            Update the title displayed in the top bar, world label, brand monogram mark, and primary contact email.
          </p>
          <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => onNavigate('settings')}>
            Site Settings →
          </button>
        </div>
      </div>
    </div>
  )
}
