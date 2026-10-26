import { useEffect, useState, useCallback } from 'react'
import {
  ABOUT_DATA,
  PROJECTS_DATA,
  ACHIEVEMENTS_DATA,
  SKILLS_DATA,
  CONTACT_DATA,
  type PortfolioZoneKey,
  type Project,
  type Achievement,
  type SkillCategory,
} from '../data/portfolio'
import type { PublicPortfolioData } from '../lib/portfolioService'

export type { PortfolioZoneKey }

interface PortfolioModalProps {
  activeZone: PortfolioZoneKey | null
  onClose: () => void
  onSwitchZone?: (zone: PortfolioZoneKey) => void
  portfolioData?: PublicPortfolioData | null
}

const ZONE_METADATA: Record<PortfolioZoneKey, { eyebrow: string; title: string; icon: string; theme: string }> = {
  about: {
    eyebrow: 'ZONE 01 · IDENTITY & JOURNEY',
    title: 'About Me',
    icon: '👤',
    theme: 'theme-about',
  },
  projects: {
    eyebrow: 'ZONE 02 · RESEARCH & LAB',
    title: 'Projects Lab',
    icon: '⚡',
    theme: 'theme-projects',
  },
  achievements: {
    eyebrow: 'ZONE 03 · RECOGNITION & HONORS',
    title: 'Achievement Hall',
    icon: '🏆',
    theme: 'theme-achievements',
  },
  skills: {
    eyebrow: 'ZONE 04 · CAPABILITIES & TOOLING',
    title: 'Skills Tower',
    icon: '✦',
    theme: 'theme-skills',
  },
  contact: {
    eyebrow: 'ZONE 05 · TRANSMISSION & DIALOGUE',
    title: 'Contact Portal',
    icon: '✉',
    theme: 'theme-contact',
  },
}

export function PortfolioModal({ activeZone, onClose, onSwitchZone, portfolioData }: PortfolioModalProps) {
  const [copiedEmail, setCopiedEmail] = useState(false)

  const about = portfolioData?.about || ABOUT_DATA
  const projects = portfolioData?.projects || PROJECTS_DATA
  const achievements = portfolioData?.achievements || ACHIEVEMENTS_DATA
  const skills = portfolioData?.skills || SKILLS_DATA
  const contact = portfolioData?.contact || CONTACT_DATA

  // Close on Escape key
  useEffect(() => {
    if (!activeZone) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown, { capture: true })
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true })
  }, [activeZone, onClose])

  const copyEmail = useCallback(() => {
    navigator.clipboard?.writeText(contact.emailPlaceholder)
    setCopiedEmail(true)
    setTimeout(() => setCopiedEmail(false), 2200)
  }, [contact.emailPlaceholder])

  if (!activeZone) return null

  const meta = ZONE_METADATA[activeZone]

  return (
    <div
      className="portfolio-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-modal-title"
      onClick={(e) => {
        // Clicking outside the card closes the modal
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className={`portfolio-modal-card ${meta.theme}`}>
        {/* Header */}
        <header className="modal-header">
          <div className="modal-header-left">
            <span className="modal-icon" aria-hidden="true">{meta.icon}</span>
            <div>
              <div className="modal-eyebrow">{meta.eyebrow}</div>
              <h2 id="portfolio-modal-title" className="modal-title">{meta.title}</h2>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            ×
          </button>
        </header>

        {/* Modal Scrollable Body */}
        <div className="modal-body">
          {activeZone === 'about' && (
            <div className="about-section">
              {/* 1. Introduction Card */}
              <div className="about-hero-card">
                <div className="about-avatar-voxel">
                  <div className="voxel-face-badge" aria-hidden="true">
                    <span>👤</span>
                  </div>
                  <div className="voxel-status-badge">ONLINE · EXPLORING</div>
                </div>

                <div className="about-identity">
                  <div className="about-greeting">{about.introduction.greeting}</div>
                  <h3 className="about-role">{about.introduction.role}</h3>
                  <div className="about-education">
                    <span className="edu-icon">🎓</span>
                    <span>{about.introduction.education}</span>
                  </div>
                  <p className="about-summary">{about.introduction.summary}</p>
                </div>
              </div>

              {/* 2. My Developer Journey */}
              <section className="about-block" aria-labelledby="journey-heading">
                <h4 id="journey-heading" className="about-block-title">
                  <span className="about-block-icon">🧭</span> {about.journey.title}
                </h4>
                <div className="about-philosophy-callout">
                  <p>{about.journey.philosophy}</p>
                </div>
                <div className="about-approach-grid">
                  {about.journey.approach.map((item: { title: string; desc: string }, idx: number) => (
                    <div key={idx} className="approach-card">
                      <div className="approach-num">0{idx + 1}</div>
                      <h5 className="approach-title">{item.title}</h5>
                      <p className="approach-desc">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3. What I Build */}
              <section className="about-block" aria-labelledby="what-i-build-heading">
                <h4 id="what-i-build-heading" className="about-block-title">
                  <span className="about-block-icon">⚡</span> What I Build
                </h4>
                <div className="what-i-build-grid">
                  {about.whatIBuild.map((item: { area: string; description: string; examples: string[] }, idx: number) => (
                    <article key={idx} className="build-card">
                      <div className="build-area-title">{item.area}</div>
                      <p className="build-desc">{item.description}</p>
                      <div className="build-examples">
                        <span className="examples-label">Examples:</span>
                        <div className="examples-tags">
                          {item.examples.map((ex: string) => (
                            <span key={ex} className="example-tag">{ex}</span>
                          ))}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              {/* 4. Achievements Link Summary */}
              <section className="about-block" aria-labelledby="achievements-summary-heading">
                <h4 id="achievements-summary-heading" className="about-block-title">
                  <span className="about-block-icon">🏆</span> Hackathons & Recognition
                </h4>
                <div className="about-achievements-bridge">
                  <div className="achievements-bridge-content">
                    <p className="achievements-highlight-text">
                      {about.achievementsSummary.highlightText}
                    </p>
                    <p className="achievements-bridge-sub">
                      Explore detailed contest dates, hackathon sponsors, and project context in the Achievement Hall.
                    </p>
                  </div>
                  {onSwitchZone && (
                    <button
                      type="button"
                      className="btn-switch-zone"
                      onClick={() => onSwitchZone(about.achievementsSummary.targetZoneKey)}
                    >
                      Inspect Achievement Hall ➔
                    </button>
                  )}
                </div>
              </section>

              {/* 5. Currently Exploring */}
              <section className="about-block" aria-labelledby="exploring-heading">
                <h4 id="exploring-heading" className="about-block-title">
                  <span className="about-block-icon">🔬</span> Currently Exploring
                </h4>
                <div className="exploring-tags-grid">
                  {about.currentlyExploring.map((topic: string, idx: number) => (
                    <div key={idx} className="exploring-pill">
                      <span className="exploring-bullet">✦</span>
                      <span>{topic}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* 6. What I'm Looking For */}
              <section className="about-block" aria-labelledby="looking-for-heading">
                <h4 id="looking-for-heading" className="about-block-title">
                  <span className="about-block-icon">🎯</span> What I'm Looking For
                </h4>
                <div className="looking-for-box">
                  <p className="looking-for-text">{about.lookingFor.statement}</p>
                  {about.lookingFor.isPlaceholder && (
                    <div className="editable-notice">
                      ℹ Editable in CMS dashboard under <code>/iamadmin</code> or <code>ABOUT_DATA.lookingFor</code>
                    </div>
                  )}
                </div>
              </section>

              {/* 7. Personal Links */}
              <section className="about-block" aria-labelledby="links-heading">
                <h4 id="links-heading" className="about-block-title">
                  <span className="about-block-icon">🔗</span> Verified Profiles & Links
                </h4>
                <div className="about-links-grid">
                  {about.personalLinks.map((link: { label: string; url?: string; icon: string }, idx: number) => (
                    <div key={idx} className="about-link-item">
                      <span className="link-icon" aria-hidden="true">{link.icon}</span>
                      <span className="link-label">{link.label}</span>
                      {link.url ? (
                        <a href={link.url} target="_blank" rel="noreferrer" className="btn-link">
                          Visit ↗
                        </a>
                      ) : (
                        <span className="link-pending-badge">Pending Configuration</span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeZone === 'projects' && (
            <div className="projects-grid">
              <div className="zone-intro">
                Select a build from the lab below to inspect architecture, highlights, and stack details.
              </div>
              {projects.map((p: Project) => (
                <article key={p.id} className="project-card">
                  <div className="project-card-header">
                    <div>
                      <h3 className="project-name">{p.title}</h3>
                      <div className="project-tagline">{p.tagline}</div>
                    </div>
                  </div>

                  <p className="project-desc">{p.description}</p>

                  <div className="project-highlights">
                    <div className="section-subtitle">KEY HIGHLIGHTS</div>
                    <ul>
                      {p.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="project-tech">
                    {p.techStack.map((tech) => (
                      <span key={tech} className="tech-badge">{tech}</span>
                    ))}
                  </div>

                  <div className="project-links">
                    {p.githubUrl ? (
                      <a href={p.githubUrl} target="_blank" rel="noreferrer" className="btn-link">
                        Source Code ↗
                      </a>
                    ) : (
                      <span className="link-placeholder" title="Add repository link in CMS dashboard or portfolio.ts">
                        Repository link pending
                      </span>
                    )}
                    {p.demoUrl ? (
                      <a href={p.demoUrl} target="_blank" rel="noreferrer" className="btn-link demo">
                        Live Demo ↗
                      </a>
                    ) : (
                      <span className="link-placeholder" title="Add demo link in CMS dashboard or portfolio.ts">
                        Demo deployment pending
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          {activeZone === 'achievements' && (
            <div className="achievements-section">
              <div className="zone-intro">
                Verified competition achievements, hackathon placements, and technical recognition.
              </div>
              <div className="achievements-list">
                {achievements.map((ach: Achievement) => (
                  <article key={ach.id} className="achievement-card">
                    <div className="achievement-header">
                      <span className="award-ribbon">{ach.award}</span>
                      <span className="achievement-date">{ach.date}</span>
                    </div>
                    <h3 className="achievement-title">{ach.title}</h3>
                    <div className="achievement-event">{ach.event}</div>
                    <p className="achievement-desc">{ach.description}</p>
                    <div className="achievement-tags">
                      {ach.tags.map(t => (
                        <span key={t} className="tag-pill">{t}</span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {activeZone === 'skills' && (
            <div className="skills-section">
              <div className="zone-intro">
                Core engineering proficiencies, languages, frameworks, and spatial graphics tooling.
              </div>
              <div className="skills-categories-grid">
                {skills.map((cat: SkillCategory) => (
                  <div key={cat.category} className="skill-cat-card">
                    <div className="skill-cat-header">
                      <span className="skill-cat-icon">{cat.icon}</span>
                      <h3 className="skill-cat-title">{cat.category}</h3>
                    </div>
                    <div className="skills-pill-group">
                      {cat.skills.map(s => (
                        <div key={s.name} className="skill-item">
                          <span className="skill-name">{s.name}</span>
                          {s.level && <span className={`skill-level ${s.level.toLowerCase()}`}>{s.level}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeZone === 'contact' && (
            <div className="contact-section">
              <div className="zone-intro">
                Direct channels for technical collaborations, hackathons, and software engineering opportunities.
              </div>

              <div className="contact-card-main">
                <div className="contact-identity">
                  <h3>{contact.name}</h3>
                  <div className="contact-role">{contact.title}</div>
                  <div className="contact-loc">📍 {contact.location}</div>
                  <p className="contact-bio">{contact.bio}</p>
                </div>

                <div className="contact-action-box">
                  <div className="section-subtitle">DIRECT EMAIL CHANNEL</div>
                  <div className="email-copy-row">
                    <code className="email-display">{contact.emailPlaceholder}</code>
                    <button type="button" className="btn-copy" onClick={copyEmail}>
                      {copiedEmail ? 'Copied ✓' : 'Copy Email'}
                    </button>
                  </div>
                  <div className="contact-note">
                    {contact.isPlaceholder && (
                      <span className="verified-notice">
                        ℹ Contact placeholder: update in CMS dashboard under <code>/iamadmin</code> or in <code>portfolio.ts</code>
                      </span>
                    )}
                  </div>
                </div>

                <div className="social-links-grid">
                  <div className="social-channel">
                    <span className="channel-icon">🐙</span>
                    <div>
                      <div className="channel-name">GitHub</div>
                      <div className="channel-status">
                        {contact.githubUrl ? (
                          <a href={contact.githubUrl} target="_blank" rel="noreferrer">
                            View Profile ↗
                          </a>
                        ) : (
                          <span className="channel-placeholder">URL placeholder in portfolio.ts</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="social-channel">
                    <span className="channel-icon">💼</span>
                    <div>
                      <div className="channel-name">LinkedIn</div>
                      <div className="channel-status">
                        {contact.linkedinUrl ? (
                          <a href={contact.linkedinUrl} target="_blank" rel="noreferrer">
                            Connect ↗
                          </a>
                        ) : (
                          <span className="channel-placeholder">URL placeholder in portfolio.ts</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="social-channel">
                    <span className="channel-icon">📄</span>
                    <div>
                      <div className="channel-name">Resume / CV</div>
                      <div className="channel-status">
                        {contact.resumeUrl ? (
                          <a href={contact.resumeUrl} target="_blank" rel="noreferrer">
                            Download PDF ↗
                          </a>
                        ) : (
                          <span className="channel-placeholder">Upload resume in CMS or add to public folder</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <footer className="modal-footer">
          <span className="modal-footer-hint">
            <kbd>ESC</kbd> to return to island
          </span>
          <button type="button" className="modal-footer-close" onClick={onClose}>
            Back to Island
          </button>
        </footer>
      </div>
    </div>
  )
}
