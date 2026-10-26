import { useEffect, useState, type FormEvent } from 'react'
import {
  getAdminProjects,
  createAdminProject,
  updateAdminProject,
  deleteAdminProject,
  reorderAdminProjects,
  uploadMediaImage,
  deleteMediaImage,
  type DbProject,
} from '../../lib/portfolioService'

export function ProjectsSection() {
  const [projects, setProjects] = useState<DbProject[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Edit/Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  // Delete Confirmation Modal State
  const [deletingProject, setDeletingProject] = useState<DbProject | null>(null)

  // Form Fields
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [tagline, setTagline] = useState('')
  const [description, setDescription] = useState('')
  const [techStackStr, setTechStackStr] = useState('')
  const [highlights, setHighlights] = useState<string[]>([])
  const [githubUrl, setGithubUrl] = useState('')
  const [demoUrl, setDemoUrl] = useState('')
  const [thumbnailUrl, setThumbnailUrl] = useState('')
  const [isFeatured, setIsFeatured] = useState(false)
  const [isPublished, setIsPublished] = useState(true)

  const loadProjects = async () => {
    try {
      const data = await getAdminProjects()
      setProjects(data)
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load projects' })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadProjects()
  }, [])

  const openCreateModal = () => {
    setEditingId(null)
    setTitle('')
    setSlug('')
    setTagline('')
    setDescription('')
    setTechStackStr('')
    setHighlights(['Key technical feature or architecture highlight'])
    setGithubUrl('')
    setDemoUrl('')
    setThumbnailUrl('')
    setIsFeatured(false)
    setIsPublished(true)
    setMessage(null)
    setIsModalOpen(true)
  }

  const openEditModal = (p: DbProject) => {
    setEditingId(p.id)
    setTitle(p.title)
    setSlug(p.slug)
    setTagline(p.tagline)
    setDescription(p.description)
    setTechStackStr(p.tech_stack ? p.tech_stack.join(', ') : '')
    setHighlights(p.highlights && p.highlights.length > 0 ? p.highlights : [''])
    setGithubUrl(p.github_url || '')
    setDemoUrl(p.demo_url || '')
    setThumbnailUrl(p.thumbnail_url || '')
    setIsFeatured(p.is_featured)
    setIsPublished(p.is_published)
    setMessage(null)
    setIsModalOpen(true)
  }

  const handleTitleChange = (val: string) => {
    setTitle(val)
    if (!editingId && !slug) {
      // Auto-generate clean slug
      setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''))
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploading(true)
    setMessage(null)

    try {
      const url = await uploadMediaImage(file, 'projects')
      setThumbnailUrl(url)
      setMessage({ type: 'success', text: 'Thumbnail uploaded successfully!' })
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Upload failed' })
    } finally {
      setIsUploading(false)
      e.target.value = ''
    }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !slug.trim()) {
      setMessage({ type: 'error', text: 'Title and Slug are required fields.' })
      return
    }

    setIsSubmitting(true)
    setMessage(null)

    const techStack = techStackStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const cleanHighlights = highlights.map((h) => h.trim()).filter(Boolean)

    try {
      if (editingId) {
        await updateAdminProject(editingId, {
          title: title.trim(),
          slug: slug.trim(),
          tagline: tagline.trim(),
          description: description.trim(),
          tech_stack: techStack,
          highlights: cleanHighlights,
          github_url: githubUrl.trim() || null,
          demo_url: demoUrl.trim() || null,
          thumbnail_url: thumbnailUrl.trim() || null,
          is_featured: isFeatured,
          is_published: isPublished,
        })
        setMessage({ type: 'success', text: `Project "${title}" updated successfully!` })
      } else {
        await createAdminProject({
          title: title.trim(),
          slug: slug.trim(),
          tagline: tagline.trim(),
          description: description.trim(),
          tech_stack: techStack,
          highlights: cleanHighlights,
          github_url: githubUrl.trim() || null,
          demo_url: demoUrl.trim() || null,
          thumbnail_url: thumbnailUrl.trim() || null,
          is_featured: isFeatured,
          is_published: isPublished,
          sort_order: projects.length,
        })
        setMessage({ type: 'success', text: `Project "${title}" created successfully!` })
      }

      setIsModalOpen(false)
      await loadProjects()
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Operation failed' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingProject) return
    setIsSubmitting(true)

    try {
      if (deletingProject.thumbnail_url) {
        await deleteMediaImage(deletingProject.thumbnail_url)
      }
      await deleteAdminProject(deletingProject.id)
      setMessage({ type: 'success', text: `Deleted "${deletingProject.title}" successfully!` })
      setDeletingProject(null)
      await loadProjects()
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Delete failed' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleTogglePublish = async (p: DbProject) => {
    try {
      const nextStatus = !p.is_published
      await updateAdminProject(p.id, { is_published: nextStatus })
      setProjects(projects.map((item) => (item.id === p.id ? { ...item, is_published: nextStatus } : item)))
      setMessage({
        type: 'success',
        text: `"${p.title}" ${nextStatus ? 'published' : 'moved to drafts'}.`,
      })
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Status update failed' })
    }
  }

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= projects.length) return

    const reordered = [...projects]
    const temp = reordered[index]
    reordered[index] = reordered[targetIndex]
    reordered[targetIndex] = temp

    setProjects(reordered)
    try {
      await reorderAdminProjects(reordered.map((p) => p.id))
    } catch (err) {
      console.warn('Reorder failed:', err)
      await loadProjects()
    }
  }

  const filteredProjects = projects.filter(
    (p) =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.tagline.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.tech_stack?.some((t) => t.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  return (
    <div>
      <div className="admin-card-header">
        <div>
          <h2 className="admin-card-title">Projects Lab</h2>
          <p className="admin-card-subtitle">Manage portfolio project cards, links, tech stacks, and live deployments</p>
        </div>
        <button type="button" className="admin-btn admin-btn-primary" onClick={openCreateModal}>
          + Add New Project
        </button>
      </div>

      {message && <div className={`admin-alert ${message.type}`}>{message.text}</div>}

      {/* Filter / Search Bar */}
      <div style={{ marginBottom: '18px', display: 'flex', gap: '12px' }}>
        <input
          type="search"
          className="admin-input"
          placeholder="Search projects by title, tagline, or tech stack..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ maxWidth: '400px' }}
        />
      </div>

      {/* Projects Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: '40px' }}>Order</th>
              <th>Project Title & Summary</th>
              <th>Tech Stack</th>
              <th>Links</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '32px' }}>
                  Loading projects...
                </td>
              </tr>
            ) : filteredProjects.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--admin-text-muted)' }}>
                  {searchTerm ? 'No projects match your search.' : 'No projects yet. Click "+ Add New Project" to create one.'}
                </td>
              </tr>
            ) : (
              filteredProjects.map((p, idx) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{ padding: '2px 5px', fontSize: '9px' }}
                        disabled={idx === 0}
                        onClick={() => handleMoveOrder(idx, 'up')}
                        title="Move Up"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{ padding: '2px 5px', fontSize: '9px' }}
                        disabled={idx === projects.length - 1}
                        onClick={() => handleMoveOrder(idx, 'down')}
                        title="Move Down"
                      >
                        ▼
                      </button>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {p.thumbnail_url ? (
                        <img src={p.thumbnail_url} alt="" className="admin-preview-thumbnail" style={{ width: '48px', height: '36px' }} />
                      ) : (
                        <div style={{ width: '48px', height: '36px', background: 'var(--admin-border)', borderRadius: '4px', display: 'grid', placeItems: 'center', fontSize: '14px' }}>
                          ⚡
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--admin-text-main)' }}>
                          {p.title} {p.is_featured && <span style={{ color: 'var(--admin-warning)', fontSize: '12px' }}>★ Featured</span>}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--admin-text-muted)', marginTop: '2px' }}>
                          {p.tagline}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: '240px' }}>
                      {p.tech_stack?.slice(0, 4).map((tech, i) => (
                        <span key={i} style={{ fontSize: '10.5px', background: 'rgba(255, 255, 255, 0.08)', padding: '2px 6px', borderRadius: '3px' }}>
                          {tech}
                        </span>
                      ))}
                      {p.tech_stack && p.tech_stack.length > 4 && (
                        <span style={{ fontSize: '10.5px', color: 'var(--admin-text-subtle)' }}>
                          +{p.tech_stack.length - 4}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {p.github_url && (
                        <a href={p.github_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--admin-accent)', fontSize: '12px' }}>
                          Repo ↗
                        </a>
                      )}
                      {p.demo_url && (
                        <a href={p.demo_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--admin-primary)', fontSize: '12px' }}>
                          Demo ↗
                        </a>
                      )}
                      {!p.github_url && !p.demo_url && (
                        <span style={{ fontSize: '12px', color: 'var(--admin-text-subtle)' }}>None</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`admin-badge ${p.is_published ? 'published' : 'draft'}`}
                      style={{ cursor: 'pointer', border: '1px solid transparent' }}
                      onClick={() => handleTogglePublish(p)}
                      title="Click to toggle published / draft"
                    >
                      {p.is_published ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => openEditModal(p)}>
                        Edit
                      </button>
                      <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => setDeletingProject(p)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal Dialog */}
      {isModalOpen && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}>
          <div className="admin-modal-dialog">
            <div className="admin-modal-header">
              <h3 style={{ margin: 0, fontSize: '16px' }}>{editingId ? 'Edit Project' : 'Create New Project'}</h3>
              <button type="button" style={{ background: 'none', border: 0, color: 'var(--admin-text-muted)', fontSize: '18px', cursor: 'pointer' }} onClick={() => setIsModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="admin-modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="admin-form-group">
                    <label>Project Title *</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      required
                      placeholder="e.g. StudyBee"
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>URL Slug *</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      required
                      placeholder="e.g. studybee"
                    />
                  </div>
                </div>

                <div className="admin-form-group">
                  <label>Tagline / One-Liner Summary *</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    required
                    placeholder="e.g. AI-Powered Study Tracking & Productivity System"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Full Description</label>
                  <textarea
                    className="admin-textarea"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Comprehensive description of the application architecture, user problem, and solution..."
                  />
                </div>

                <div className="admin-form-group">
                  <label>Tech Stack (Comma-separated)</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={techStackStr}
                    onChange={(e) => setTechStackStr(e.target.value)}
                    placeholder="React, TypeScript, Node.js, Python, PostgreSQL"
                  />
                </div>

                {/* Highlights */}
                <div className="admin-form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <label>Key Architectural Highlights (Bullet Points)</label>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      onClick={() => setHighlights([...highlights, ''])}
                    >
                      + Add Bullet
                    </button>
                  </div>
                  {highlights.map((h, i) => (
                    <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '6px' }}>
                      <input
                        type="text"
                        className="admin-input"
                        value={h}
                        onChange={(e) => {
                          const next = [...highlights]
                          next[i] = e.target.value
                          setHighlights(next)
                        }}
                        placeholder={`Highlight #${i + 1}`}
                      />
                      <button
                        type="button"
                        className="admin-btn admin-btn-danger admin-btn-sm"
                        onClick={() => setHighlights(highlights.filter((_, idx) => idx !== i))}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="admin-form-group">
                    <label>GitHub Repository URL</label>
                    <input
                      type="url"
                      className="admin-input"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://github.com/username/project"
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Live Demo URL</label>
                    <input
                      type="url"
                      className="admin-input"
                      value={demoUrl}
                      onChange={(e) => setDemoUrl(e.target.value)}
                      placeholder="https://myproject.com"
                    />
                  </div>
                </div>

                {/* Thumbnail Upload */}
                <div className="admin-form-group">
                  <label>Project Thumbnail / Screenshot</label>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {thumbnailUrl && (
                      <img
                        src={thumbnailUrl}
                        alt="Preview"
                        style={{ width: '80px', height: '48px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--admin-border)' }}
                      />
                    )}
                    <input
                      type="text"
                      className="admin-input"
                      value={thumbnailUrl}
                      onChange={(e) => setThumbnailUrl(e.target.value)}
                      placeholder="Image URL or upload a file..."
                    />
                    <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ whiteSpace: 'nowrap', cursor: 'pointer' }}>
                      {isUploading ? 'Uploading...' : 'Upload'}
                      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} disabled={isUploading} />
                    </label>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '20px', marginTop: '14px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                    Featured Project
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
                    Published (Visible to visitors)
                  </label>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : editingId ? 'Update Project' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deletingProject && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setDeletingProject(null)}>
          <div className="admin-modal-dialog" style={{ maxWidth: '440px' }}>
            <div className="admin-modal-header">
              <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--admin-danger)' }}>Delete Project</h3>
              <button type="button" style={{ background: 'none', border: 0, color: 'var(--admin-text-muted)', fontSize: '18px', cursor: 'pointer' }} onClick={() => setDeletingProject(null)}>
                ✕
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ margin: '0 0 12px', fontSize: '14px' }}>
                Are you sure you want to permanently delete <strong>{deletingProject.title}</strong>?
              </p>
              <p style={{ margin: 0, fontSize: '12px', color: 'var(--admin-text-muted)' }}>
                This will remove the project and its stored images from the database immediately.
              </p>
            </div>
            <div className="admin-modal-footer">
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setDeletingProject(null)}>
                Cancel
              </button>
              <button type="button" className="admin-btn admin-btn-danger" onClick={handleDeleteConfirm} disabled={isSubmitting}>
                {isSubmitting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
