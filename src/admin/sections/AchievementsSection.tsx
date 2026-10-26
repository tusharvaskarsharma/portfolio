import { useEffect, useState, type FormEvent } from 'react'
import {
  getAdminAchievements,
  createAdminAchievement,
  updateAdminAchievement,
  deleteAdminAchievement,
  reorderAdminAchievements,
  type DbAchievement,
} from '../../lib/portfolioService'

export function AchievementsSection() {
  const [achievements, setAchievements] = useState<DbAchievement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingItem, setDeletingItem] = useState<DbAchievement | null>(null)

  // Form Fields
  const [title, setTitle] = useState('')
  const [award, setAward] = useState('')
  const [event, setEvent] = useState('')
  const [date, setDate] = useState('')
  const [description, setDescription] = useState('')
  const [tagsStr, setTagsStr] = useState('')
  const [evidenceUrl, setEvidenceUrl] = useState('')
  const [isPublished, setIsPublished] = useState(true)

  const loadData = async () => {
    try {
      const data = await getAdminAchievements()
      setAchievements(data)
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load achievements' })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const openCreateModal = () => {
    setEditingId(null)
    setTitle('')
    setAward('1st Place 🏆')
    setEvent('')
    setDate('Verified Competition Award')
    setDescription('')
    setTagsStr('AI/ML, Full Stack, Hackathon')
    setEvidenceUrl('')
    setIsPublished(true)
    setMessage(null)
    setIsModalOpen(true)
  }

  const openEditModal = (ach: DbAchievement) => {
    setEditingId(ach.id)
    setTitle(ach.title)
    setAward(ach.award)
    setEvent(ach.event)
    setDate(ach.date)
    setDescription(ach.description)
    setTagsStr(ach.tags ? ach.tags.join(', ') : '')
    setEvidenceUrl(ach.evidence_url || '')
    setIsPublished(ach.is_published)
    setMessage(null)
    setIsModalOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !award.trim()) {
      setMessage({ type: 'error', text: 'Title and Award are required.' })
      return
    }

    setIsSubmitting(true)
    setMessage(null)

    const tags = tagsStr
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    try {
      if (editingId) {
        await updateAdminAchievement(editingId, {
          title: title.trim(),
          award: award.trim(),
          event: event.trim(),
          date: date.trim(),
          description: description.trim(),
          tags,
          evidence_url: evidenceUrl.trim() || null,
          is_published: isPublished,
        })
        setMessage({ type: 'success', text: `Updated "${title}" successfully!` })
      } else {
        await createAdminAchievement({
          title: title.trim(),
          award: award.trim(),
          event: event.trim(),
          date: date.trim(),
          description: description.trim(),
          tags,
          evidence_url: evidenceUrl.trim() || null,
          is_published: isPublished,
          sort_order: achievements.length,
        })
        setMessage({ type: 'success', text: `Created "${title}" successfully!` })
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
    if (!deletingItem) return
    setIsSubmitting(true)
    try {
      await deleteAdminAchievement(deletingItem.id)
      setMessage({ type: 'success', text: `Deleted "${deletingItem.title}".` })
      setDeletingItem(null)
      await loadData()
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Delete failed' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleTogglePublish = async (ach: DbAchievement) => {
    try {
      const nextStatus = !ach.is_published
      await updateAdminAchievement(ach.id, { is_published: nextStatus })
      setAchievements(achievements.map((item) => (item.id === ach.id ? { ...item, is_published: nextStatus } : item)))
      setMessage({
        type: 'success',
        text: `"${ach.title}" ${nextStatus ? 'published' : 'moved to drafts'}.`,
      })
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Update failed' })
    }
  }

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= achievements.length) return

    const reordered = [...achievements]
    const temp = reordered[index]
    reordered[index] = reordered[targetIndex]
    reordered[targetIndex] = temp

    setAchievements(reordered)
    try {
      await reorderAdminAchievements(reordered.map((a) => a.id))
    } catch (err) {
      console.warn('Reorder failed:', err)
      await loadData()
    }
  }

  return (
    <div>
      <div className="admin-card-header">
        <div>
          <h2 className="admin-card-title">Achievement Hall</h2>
          <p className="admin-card-subtitle">Manage competition awards, hackathon prizes, and verified milestones</p>
        </div>
        <button type="button" className="admin-btn admin-btn-primary" onClick={openCreateModal}>
          + Add New Achievement
        </button>
      </div>

      {message && <div className={`admin-alert ${message.type}`}>{message.text}</div>}

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: '40px' }}>Order</th>
              <th>Award Badge</th>
              <th>Title & Event</th>
              <th>Date</th>
              <th>Tags</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '32px' }}>
                  Loading achievements...
                </td>
              </tr>
            ) : achievements.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--admin-text-muted)' }}>
                  No achievements listed yet. Click "+ Add New Achievement" to create one.
                </td>
              </tr>
            ) : (
              achievements.map((ach, idx) => (
                <tr key={ach.id}>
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
                        disabled={idx === achievements.length - 1}
                        onClick={() => handleMoveOrder(idx, 'down')}
                      >
                        ▼
                      </button>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontWeight: 700, color: 'var(--admin-warning)', fontSize: '13px' }}>
                      {ach.award}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--admin-text-main)' }}>
                      {ach.title}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--admin-text-muted)' }}>{ach.event}</div>
                  </td>
                  <td style={{ fontSize: '12.5px', color: 'var(--admin-text-muted)' }}>{ach.date}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: '200px' }}>
                      {ach.tags?.map((tag, i) => (
                        <span key={i} style={{ fontSize: '10.5px', background: 'rgba(255, 255, 255, 0.08)', padding: '2px 6px', borderRadius: '3px' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`admin-badge ${ach.is_published ? 'published' : 'draft'}`}
                      style={{ cursor: 'pointer', border: '1px solid transparent' }}
                      onClick={() => handleTogglePublish(ach)}
                    >
                      {ach.is_published ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => openEditModal(ach)}>
                        Edit
                      </button>
                      <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => setDeletingItem(ach)}>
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
          <div className="admin-modal-dialog">
            <div className="admin-modal-header">
              <h3 style={{ margin: 0, fontSize: '16px' }}>{editingId ? 'Edit Achievement' : 'Create New Achievement'}</h3>
              <button type="button" style={{ background: 'none', border: 0, color: 'var(--admin-text-muted)', fontSize: '18px', cursor: 'pointer' }} onClick={() => setIsModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="admin-modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="admin-form-group">
                    <label>Title *</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                      placeholder="e.g. StudyBee — 1st Prize Winner"
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Award / Placement Badge *</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={award}
                      onChange={(e) => setAward(e.target.value)}
                      required
                      placeholder="e.g. 1st Place 🏆 or Winner"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="admin-form-group">
                    <label>Host Event / Organization</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={event}
                      onChange={(e) => setEvent(e.target.value)}
                      placeholder="e.g. AI & Productivity Innovation Hackathon"
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Date / Status Badge</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      placeholder="e.g. Verified Competition Award or 2026"
                    />
                  </div>
                </div>

                <div className="admin-form-group">
                  <label>Description & Recognition Details</label>
                  <textarea
                    className="admin-textarea"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the recognition, evaluation criteria, and competition scope..."
                  />
                </div>

                <div className="admin-form-group">
                  <label>Tags (Comma-separated)</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={tagsStr}
                    onChange={(e) => setTagsStr(e.target.value)}
                    placeholder="AI/ML, Productivity, Full Stack, 1st Prize"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Evidence / Certificate / Project URL</label>
                  <input
                    type="url"
                    className="admin-input"
                    value={evidenceUrl}
                    onChange={(e) => setEvidenceUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>

                <div style={{ marginTop: '12px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
                    Published (Visible in Achievement Hall)
                  </label>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : editingId ? 'Update Achievement' : 'Create Achievement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deletingItem && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setDeletingItem(null)}>
          <div className="admin-modal-dialog" style={{ maxWidth: '440px' }}>
            <div className="admin-modal-header">
              <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--admin-danger)' }}>Delete Achievement</h3>
              <button type="button" style={{ background: 'none', border: 0, color: 'var(--admin-text-muted)', fontSize: '18px', cursor: 'pointer' }} onClick={() => setDeletingItem(null)}>
                ✕
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ margin: '0 0 12px', fontSize: '14px' }}>
                Are you sure you want to permanently delete <strong>{deletingItem.title}</strong>?
              </p>
            </div>
            <div className="admin-modal-footer">
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setDeletingItem(null)}>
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
