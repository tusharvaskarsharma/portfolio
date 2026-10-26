import { useEffect, useState, type FormEvent } from 'react'
import {
  getAdminSocialLinks,
  createAdminSocialLink,
  updateAdminSocialLink,
  deleteAdminSocialLink,
  reorderAdminSocialLinks,
  type DbSocialLink,
} from '../../lib/portfolioService'

export function SocialLinksSection() {
  const [links, setLinks] = useState<DbSocialLink[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingLink, setDeletingLink] = useState<DbSocialLink | null>(null)

  // Form Fields
  const [label, setLabel] = useState('')
  const [url, setUrl] = useState('')
  const [icon, setIcon] = useState('🔗')
  const [isVisible, setIsVisible] = useState(true)

  const loadData = async () => {
    try {
      const data = await getAdminSocialLinks()
      setLinks(data)
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load social links' })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const openCreateModal = () => {
    setEditingId(null)
    setLabel('')
    setUrl('')
    setIcon('🔗')
    setIsVisible(true)
    setMessage(null)
    setIsModalOpen(true)
  }

  const openEditModal = (link: DbSocialLink) => {
    setEditingId(link.id)
    setLabel(link.label)
    setUrl(link.url)
    setIcon(link.icon || '🔗')
    setIsVisible(link.is_visible)
    setMessage(null)
    setIsModalOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!label.trim() || !url.trim()) {
      setMessage({ type: 'error', text: 'Label and URL are required.' })
      return
    }

    setIsSubmitting(true)
    setMessage(null)

    try {
      if (editingId) {
        await updateAdminSocialLink(editingId, {
          label: label.trim(),
          url: url.trim(),
          icon: icon.trim() || '🔗',
          is_visible: isVisible,
        })
        setMessage({ type: 'success', text: `Link "${label}" updated successfully!` })
      } else {
        await createAdminSocialLink({
          label: label.trim(),
          url: url.trim(),
          icon: icon.trim() || '🔗',
          is_visible: isVisible,
          sort_order: links.length,
        })
        setMessage({ type: 'success', text: `Link "${label}" added successfully!` })
      }

      setIsModalOpen(false)
      await loadData()
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Save failed' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingLink) return
    setIsSubmitting(true)
    try {
      await deleteAdminSocialLink(deletingLink.id)
      setMessage({ type: 'success', text: `Deleted "${deletingLink.label}".` })
      setDeletingLink(null)
      await loadData()
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Delete failed' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= links.length) return

    const reordered = [...links]
    const temp = reordered[index]
    reordered[index] = reordered[targetIndex]
    reordered[targetIndex] = temp

    setLinks(reordered)
    try {
      await reorderAdminSocialLinks(reordered.map((l) => l.id))
    } catch (err) {
      console.warn('Reorder failed:', err)
      await loadData()
    }
  }

  return (
    <div>
      <div className="admin-card-header">
        <div>
          <h2 className="admin-card-title">Social & Profile Links</h2>
          <p className="admin-card-subtitle">Manage public links (GitHub, LinkedIn, Resume, Twitter/X) in modal and contact views</p>
        </div>
        <button type="button" className="admin-btn admin-btn-primary" onClick={openCreateModal}>
          + Add New Link
        </button>
      </div>

      {message && <div className={`admin-alert ${message.type}`}>{message.text}</div>}

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: '40px' }}>Order</th>
              <th>Icon</th>
              <th>Label</th>
              <th>Destination URL</th>
              <th>Visibility</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '32px' }}>
                  Loading links...
                </td>
              </tr>
            ) : links.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--admin-text-muted)' }}>
                  No social links yet. Click "+ Add New Link" to add your GitHub, LinkedIn, or personal profiles.
                </td>
              </tr>
            ) : (
              links.map((link, idx) => (
                <tr key={link.id}>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{ padding: '2px 5px', fontSize: '9px' }}
                        disabled={idx === 0}
                        onClick={() => handleMoveOrder(idx, 'up')}
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{ padding: '2px 5px', fontSize: '9px' }}
                        disabled={idx === links.length - 1}
                        onClick={() => handleMoveOrder(idx, 'down')}
                      >
                        ▼
                      </button>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '18px' }}>{link.icon || '🔗'}</span>
                  </td>
                  <td>
                    <strong style={{ color: 'var(--admin-text-main)' }}>{link.label}</strong>
                  </td>
                  <td>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--admin-accent)', fontSize: '12.5px', wordBreak: 'break-all' }}
                    >
                      {link.url} ↗
                    </a>
                  </td>
                  <td>
                    <span className={`admin-badge ${link.is_visible ? 'published' : 'draft'}`}>
                      {link.is_visible ? 'Visible' : 'Hidden'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => openEditModal(link)}>
                        Edit
                      </button>
                      <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => setDeletingLink(link)}>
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

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}>
          <div className="admin-modal-dialog" style={{ maxWidth: '440px' }}>
            <div className="admin-modal-header">
              <h3 style={{ margin: 0, fontSize: '16px' }}>{editingId ? 'Edit Link' : 'Add New Link'}</h3>
              <button type="button" style={{ background: 'none', border: 0, color: 'var(--admin-text-muted)', fontSize: '18px', cursor: 'pointer' }} onClick={() => setIsModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div className="admin-modal-body">
                <div className="admin-form-group">
                  <label>Label *</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    required
                    placeholder="e.g. GitHub Profile, LinkedIn, Resume"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Destination URL *</label>
                  <input
                    type="url"
                    className="admin-input"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    required
                    placeholder="https://github.com/yourusername"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Icon / Emoji</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    placeholder="🐙, 💼, 📄, 🌐"
                  />
                </div>

                <div style={{ marginTop: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={isVisible} onChange={(e) => setIsVisible(e.target.checked)} />
                    Visible to visitors
                  </label>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : editingId ? 'Update Link' : 'Add Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deletingLink && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setDeletingLink(null)}>
          <div className="admin-modal-dialog" style={{ maxWidth: '400px' }}>
            <div className="admin-modal-header">
              <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--admin-danger)' }}>Delete Link</h3>
              <button type="button" style={{ background: 'none', border: 0, color: 'var(--admin-text-muted)', fontSize: '18px', cursor: 'pointer' }} onClick={() => setDeletingLink(null)}>
                ✕
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ margin: 0, fontSize: '14px' }}>
                Are you sure you want to delete <strong>{deletingLink.label}</strong>?
              </p>
            </div>
            <div className="admin-modal-footer">
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setDeletingLink(null)}>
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
