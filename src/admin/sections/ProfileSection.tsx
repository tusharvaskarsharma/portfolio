import { useEffect, useState, type FormEvent } from 'react'
import {
  getAdminProfile,
  updateAdminProfile,
  uploadMediaImage,
  type DbProfile,
} from '../../lib/portfolioService'
import type { ApproachItem, WhatIBuildItem } from '../../types/database'

export function ProfileSection() {
  const [profile, setProfile] = useState<DbProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Editable form fields
  const [greeting, setGreeting] = useState('')
  const [role, setRole] = useState('')
  const [education, setEducation] = useState('')
  const [summary, setSummary] = useState('')
  const [philosophy, setPhilosophy] = useState('')
  const [location, setLocation] = useState('')
  const [bio, setBio] = useState('')
  const [lookingFor, setLookingFor] = useState('')
  const [isLookingForPlaceholder, setIsLookingForPlaceholder] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState('')
  const [resumeUrl, setResumeUrl] = useState('')

  const [approach, setApproach] = useState<ApproachItem[]>([])
  const [whatIBuild, setWhatIBuild] = useState<WhatIBuildItem[]>([])
  const [currentlyExploring, setCurrentlyExploring] = useState<string[]>([])

  useEffect(() => {
    async function load() {
      try {
        const p = await getAdminProfile()
        if (p) {
          setProfile(p)
          setGreeting(p.greeting || '')
          setRole(p.role || '')
          setEducation(p.education || '')
          setSummary(p.summary || '')
          setPhilosophy(p.philosophy || '')
          setLocation(p.location || '')
          setBio(p.bio || '')
          setLookingFor(p.looking_for || '')
          setIsLookingForPlaceholder(p.is_looking_for_placeholder ?? false)
          setAvatarUrl(p.avatar_url || '')
          setResumeUrl(p.resume_url || '')
          setApproach(Array.isArray(p.approach) ? p.approach : [])
          setWhatIBuild(Array.isArray(p.what_i_build) ? p.what_i_build : [])
          setCurrentlyExploring(Array.isArray(p.currently_exploring) ? p.currently_exploring : [])
        }
      } catch (err: unknown) {
        setMessage({
          type: 'error',
          text: err instanceof Error ? err.message : 'Failed to load profile',
        })
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [])

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setIsSaving(true)
    setMessage(null)

    try {
      const updated = await updateAdminProfile(profile.id, {
        greeting,
        role,
        education,
        summary,
        philosophy,
        location,
        bio,
        looking_for: lookingFor,
        is_looking_for_placeholder: isLookingForPlaceholder,
        avatar_url: avatarUrl || null,
        resume_url: resumeUrl || null,
        approach,
        what_i_build: whatIBuild,
        currently_exploring: currentlyExploring,
      })
      setProfile(updated)
      setMessage({ type: 'success', text: 'About Me profile updated successfully!' })
    } catch (err: unknown) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Save failed',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploading(true)
    setMessage(null)

    try {
      const url = await uploadMediaImage(file, 'profile')
      setAvatarUrl(url)
      setMessage({ type: 'success', text: 'Image uploaded successfully!' })
    } catch (err: unknown) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Upload failed',
      })
    } finally {
      setIsUploading(false)
      e.target.value = ''
    }
  }

  // Helper mutators for structured lists
  const addApproach = () => {
    setApproach([...approach, { title: 'New Pillar', desc: 'Description of development approach' }])
  }
  const updateApproach = (index: number, field: 'title' | 'desc', val: string) => {
    const next = [...approach]
    next[index] = { ...next[index], [field]: val }
    setApproach(next)
  }
  const removeApproach = (index: number) => {
    setApproach(approach.filter((_, i) => i !== index))
  }

  const addWhatIBuild = () => {
    setWhatIBuild([...whatIBuild, { area: 'New Area', description: 'What you build in this domain', examples: ['Example Project'] }])
  }
  const updateWhatIBuild = (index: number, field: 'area' | 'description', val: string) => {
    const next = [...whatIBuild]
    next[index] = { ...next[index], [field]: val }
    setWhatIBuild(next)
  }
  const updateWhatIBuildExamples = (index: number, raw: string) => {
    const next = [...whatIBuild]
    next[index] = { ...next[index], examples: raw.split(',').map((s) => s.trim()).filter(Boolean) }
    setWhatIBuild(next)
  }
  const removeWhatIBuild = (index: number) => {
    setWhatIBuild(whatIBuild.filter((_, i) => i !== index))
  }

  const addExploring = () => {
    setCurrentlyExploring([...currentlyExploring, 'New technology or research topic'])
  }
  const updateExploring = (index: number, val: string) => {
    const next = [...currentlyExploring]
    next[index] = val
    setCurrentlyExploring(next)
  }
  const removeExploring = (index: number) => {
    setCurrentlyExploring(currentlyExploring.filter((_, i) => i !== index))
  }

  if (isLoading) {
    return <div className="admin-card">Loading profile data...</div>
  }

  return (
    <form onSubmit={handleSave}>
      <div className="admin-card-header">
        <div>
          <h2 className="admin-card-title">About Me & Profile</h2>
          <p className="admin-card-subtitle">Manage personal background, journey, what you build, and career availability</p>
        </div>
        <button type="submit" className="admin-btn admin-btn-primary" disabled={isSaving}>
          {isSaving ? 'Saving Changes...' : 'Save Profile'}
        </button>
      </div>

      {message && <div className={`admin-alert ${message.type}`}>{message.text}</div>}

      <div className="admin-card">
        <h3 style={{ fontSize: '15px', margin: '0 0 16px', color: 'var(--admin-primary)' }}>
          1. Hero & Headline Information
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="admin-form-group">
            <label>Greeting Headline</label>
            <input
              type="text"
              className="admin-input"
              value={greeting}
              onChange={(e) => setGreeting(e.target.value)}
              required
            />
          </div>
          <div className="admin-form-group">
            <label>Professional Role / Title</label>
            <input
              type="text"
              className="admin-input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="admin-form-group">
            <label>Education / Degree Field</label>
            <input
              type="text"
              className="admin-input"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
            />
          </div>
          <div className="admin-form-group">
            <label>Location / Availability</label>
            <input
              type="text"
              className="admin-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
        </div>

        <div className="admin-form-group">
          <label>Executive Summary</label>
          <textarea
            className="admin-textarea"
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </div>

        <div className="admin-form-group">
          <label>Profile Image / Avatar</label>
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
            {avatarUrl && (
              <img
                src={avatarUrl}
                alt="Avatar Preview"
                style={{ width: '56px', height: '56px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--admin-border)' }}
              />
            )}
            <input
              type="text"
              className="admin-input"
              placeholder="https://... or upload below"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
            />
            <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ whiteSpace: 'nowrap', cursor: 'pointer' }}>
              {isUploading ? 'Uploading...' : 'Upload File'}
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} disabled={isUploading} />
            </label>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <h3 style={{ fontSize: '15px', margin: '0 0 16px', color: 'var(--admin-primary)' }}>
          2. Developer Journey & Philosophy
        </h3>
        <div className="admin-form-group">
          <label>Engineering Philosophy</label>
          <textarea
            className="admin-textarea"
            rows={4}
            value={philosophy}
            onChange={(e) => setPhilosophy(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--admin-text-muted)' }}>
            Approach Pillars
          </label>
          <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={addApproach}>
            + Add Pillar
          </button>
        </div>

        {approach.map((item, idx) => (
          <div key={idx} style={{ background: '#0f172a', border: '1px solid var(--admin-border)', borderRadius: '6px', padding: '12px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
              <input
                type="text"
                className="admin-input"
                placeholder="Pillar Title"
                value={item.title}
                onChange={(e) => updateApproach(idx, 'title', e.target.value)}
              />
              <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => removeApproach(idx)}>
                ✕
              </button>
            </div>
            <textarea
              className="admin-textarea"
              rows={2}
              placeholder="Description"
              value={item.desc}
              onChange={(e) => updateApproach(idx, 'desc', e.target.value)}
            />
          </div>
        ))}
      </div>

      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '15px', margin: 0, color: 'var(--admin-primary)' }}>
            3. What I Build Domains
          </h3>
          <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={addWhatIBuild}>
            + Add Domain
          </button>
        </div>

        {whatIBuild.map((item, idx) => (
          <div key={idx} style={{ background: '#0f172a', border: '1px solid var(--admin-border)', borderRadius: '6px', padding: '12px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
              <input
                type="text"
                className="admin-input"
                placeholder="Domain Area Title"
                value={item.area}
                onChange={(e) => updateWhatIBuild(idx, 'area', e.target.value)}
              />
              <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => removeWhatIBuild(idx)}>
                ✕
              </button>
            </div>
            <textarea
              className="admin-textarea"
              rows={2}
              placeholder="Description"
              value={item.description}
              onChange={(e) => updateWhatIBuild(idx, 'description', e.target.value)}
              style={{ marginBottom: '8px' }}
            />
            <input
              type="text"
              className="admin-input"
              placeholder="Example Projects (comma-separated)"
              value={item.examples?.join(', ') || ''}
              onChange={(e) => updateWhatIBuildExamples(idx, e.target.value)}
            />
          </div>
        ))}
      </div>

      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '15px', margin: 0, color: 'var(--admin-primary)' }}>
            4. Currently Exploring Topics
          </h3>
          <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={addExploring}>
            + Add Topic
          </button>
        </div>

        {currentlyExploring.map((topic, idx) => (
          <div key={idx} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <input
              type="text"
              className="admin-input"
              value={topic}
              onChange={(e) => updateExploring(idx, e.target.value)}
            />
            <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => removeExploring(idx)}>
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="admin-card">
        <h3 style={{ fontSize: '15px', margin: '0 0 16px', color: 'var(--admin-primary)' }}>
          5. Career Objectives & Looking For
        </h3>
        <div className="admin-form-group">
          <label>Current Availability Statement</label>
          <textarea
            className="admin-textarea"
            rows={3}
            value={lookingFor}
            onChange={(e) => setLookingFor(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            id="is-looking-for-placeholder"
            type="checkbox"
            checked={isLookingForPlaceholder}
            onChange={(e) => setIsLookingForPlaceholder(e.target.checked)}
          />
          <label htmlFor="is-looking-for-placeholder" style={{ fontSize: '13px', color: 'var(--admin-text-muted)' }}>
            Flag as placeholder / needs custom review
          </label>
        </div>
      </div>
    </form>
  )
}
