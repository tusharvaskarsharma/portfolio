import { useEffect, useState, type FormEvent } from 'react'
import {
  getAdminProfile,
  updateAdminProfile,
  getAdminSiteSettings,
  updateAdminSiteSetting,
  uploadMediaImage,
  type DbProfile,
} from '../../lib/portfolioService'

export function ContactSection() {
  const [profile, setProfile] = useState<DbProfile | null>(null)
  const [contactEmail, setContactEmail] = useState('')
  const [location, setLocation] = useState('')
  const [bio, setBio] = useState('')
  const [resumeUrl, setResumeUrl] = useState('')

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [p, settings] = await Promise.all([getAdminProfile(), getAdminSiteSettings()])
        if (p) {
          setProfile(p)
          setLocation(p.location || '')
          setBio(p.bio || '')
          setResumeUrl(p.resume_url || '')
        }
        const emailSetting = settings.find((s) => s.key === 'contact_email')
        if (emailSetting) {
          setContactEmail(emailSetting.value)
        }
      } catch (err: unknown) {
        setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load contact data' })
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [])

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setMessage(null)

    try {
      await Promise.all([
        updateAdminSiteSetting('contact_email', contactEmail.trim(), 'Primary contact email'),
        profile
          ? updateAdminProfile(profile.id, {
              location: location.trim(),
              bio: bio.trim(),
              resume_url: resumeUrl.trim() || null,
            })
          : Promise.resolve(),
      ])

      setMessage({ type: 'success', text: 'Contact Portal settings updated successfully!' })
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Save failed' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploading(true)
    setMessage(null)

    try {
      const url = await uploadMediaImage(file, 'resume')
      setResumeUrl(url)
      setMessage({ type: 'success', text: 'File uploaded successfully!' })
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Upload failed' })
    } finally {
      setIsUploading(false)
      e.target.value = ''
    }
  }

  if (isLoading) {
    return <div className="admin-card">Loading contact details...</div>
  }

  return (
    <form onSubmit={handleSave}>
      <div className="admin-card-header">
        <div>
          <h2 className="admin-card-title">Contact Portal Settings</h2>
          <p className="admin-card-subtitle">Manage direct communication channels, contact email, and resume downloads</p>
        </div>
        <button type="submit" className="admin-btn admin-btn-primary" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save Contact Settings'}
        </button>
      </div>

      {message && <div className={`admin-alert ${message.type}`}>{message.text}</div>}

      <div className="admin-card">
        <div className="admin-form-group">
          <label>Primary Contact Email *</label>
          <input
            type="email"
            className="admin-input"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            required
            placeholder="your.name@example.com"
          />
          <small style={{ color: 'var(--admin-text-subtle)', marginTop: '4px', display: 'block' }}>
            This email is copied when visitors tap "Copy Email" in the Contact Portal beacon modal.
          </small>
        </div>

        <div className="admin-form-group">
          <label>Work Location & Availability</label>
          <input
            type="text"
            className="admin-input"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Available for Remote & Hybrid Opportunities"
          />
        </div>

        <div className="admin-form-group">
          <label>Short Contact Bio</label>
          <textarea
            className="admin-textarea"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Specializing in building intuitive web applications, AI-integrated productivity tools..."
          />
        </div>

        <div className="admin-form-group">
          <label>Resume / CV Link</label>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <input
              type="text"
              className="admin-input"
              value={resumeUrl}
              onChange={(e) => setResumeUrl(e.target.value)}
              placeholder="https://... or /resume.pdf"
            />
            <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ whiteSpace: 'nowrap', cursor: 'pointer' }}>
              {isUploading ? 'Uploading...' : 'Upload File'}
              <input type="file" style={{ display: 'none' }} onChange={handleResumeUpload} disabled={isUploading} />
            </label>
          </div>
        </div>
      </div>
    </form>
  )
}
