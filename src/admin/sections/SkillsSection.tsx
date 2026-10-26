import { useEffect, useState, type FormEvent } from 'react'
import {
  getAdminSkills,
  createAdminSkill,
  updateAdminSkill,
  deleteAdminSkill,
  reorderAdminSkills,
  type DbSkill,
} from '../../lib/portfolioService'

const DEFAULT_CATEGORIES = [
  'Programming Languages',
  'Frontend & 3D Graphics',
  'Backend & APIs',
  'Databases & Storage',
  'AI / Machine Learning',
  'Developer Tools & Practices',
]

export function SkillsSection() {
  const [skills, setSkills] = useState<DbSkill[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingSkill, setDeletingSkill] = useState<DbSkill | null>(null)

  // Form Fields
  const [name, setName] = useState('')
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0])
  const [customCategory, setCustomCategory] = useState('')
  const [level, setLevel] = useState<'Core' | 'Proficient' | 'Familiar'>('Proficient')
  const [icon, setIcon] = useState('✦')
  const [isPublished, setIsPublished] = useState(true)

  const loadData = async () => {
    try {
      const data = await getAdminSkills()
      setSkills(data)
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to load skills' })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const categories = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...skills.map((s) => s.category)])
  )

  const openCreateModal = () => {
    setEditingId(null)
    setName('')
    setCategory(selectedCategory !== 'All' ? selectedCategory : DEFAULT_CATEGORIES[0])
    setCustomCategory('')
    setLevel('Proficient')
    setIcon('✦')
    setIsPublished(true)
    setMessage(null)
    setIsModalOpen(true)
  }

  const openEditModal = (s: DbSkill) => {
    setEditingId(s.id)
    setName(s.name)
    setCategory(s.category)
    setCustomCategory('')
    setLevel((s.level as 'Core' | 'Proficient' | 'Familiar') || 'Proficient')
    setIcon(s.icon || '✦')
    setIsPublished(s.is_published)
    setMessage(null)
    setIsModalOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    const finalCategory = customCategory.trim() || category.trim()
    if (!name.trim() || !finalCategory) {
      setMessage({ type: 'error', text: 'Skill name and Category are required.' })
      return
    }

    setIsSubmitting(true)
    setMessage(null)

    try {
      if (editingId) {
        await updateAdminSkill(editingId, {
          name: name.trim(),
          category: finalCategory,
          level,
          icon: icon.trim() || '✦',
          is_published: isPublished,
        })
        setMessage({ type: 'success', text: `Skill "${name}" updated!` })
      } else {
        await createAdminSkill({
          name: name.trim(),
          category: finalCategory,
          level,
          icon: icon.trim() || '✦',
          is_published: isPublished,
          sort_order: skills.length,
        })
        setMessage({ type: 'success', text: `Skill "${name}" added!` })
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
    if (!deletingSkill) return
    setIsSubmitting(true)
    try {
      await deleteAdminSkill(deletingSkill.id)
      setMessage({ type: 'success', text: `Deleted "${deletingSkill.name}".` })
      setDeletingSkill(null)
      await loadData()
    } catch (err: unknown) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Delete failed' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= skills.length) return

    const reordered = [...skills]
    const temp = reordered[index]
    reordered[index] = reordered[targetIndex]
    reordered[targetIndex] = temp

    setSkills(reordered)
    try {
      await reorderAdminSkills(reordered.map((s) => s.id))
    } catch (err) {
      console.warn('Reorder failed:', err)
      await loadData()
    }
  }

  const filteredSkills = skills.filter((s) =>
    selectedCategory === 'All' ? true : s.category === selectedCategory
  )

  return (
    <div>
      <div className="admin-card-header">
        <div>
          <h2 className="admin-card-title">Skills Tower</h2>
          <p className="admin-card-subtitle">Manage technical competencies, categories, and proficiency tiers</p>
        </div>
        <button type="button" className="admin-btn admin-btn-primary" onClick={openCreateModal}>
          + Add New Skill
        </button>
      </div>

      {message && <div className={`admin-alert ${message.type}`}>{message.text}</div>}

      {/* Category Tabs */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '18px', paddingBottom: '6px' }}>
        <button
          type="button"
          className={`admin-btn admin-btn-sm ${selectedCategory === 'All' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
          onClick={() => setSelectedCategory('All')}
        >
          All Categories ({skills.length})
        </button>
        {categories.map((cat) => {
          const count = skills.filter((s) => s.category === cat).length
          return (
            <button
              key={cat}
              type="button"
              className={`admin-btn admin-btn-sm ${selectedCategory === cat ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat} ({count})
            </button>
          )
        })}
      </div>

      {/* Skills Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: '40px' }}>Order</th>
              <th>Icon</th>
              <th>Skill Name</th>
              <th>Category</th>
              <th>Proficiency</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '32px' }}>
                  Loading skills...
                </td>
              </tr>
            ) : filteredSkills.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: 'var(--admin-text-muted)' }}>
                  No skills in this category. Click "+ Add New Skill" to add one.
                </td>
              </tr>
            ) : (
              filteredSkills.map((s, idx) => (
                <tr key={s.id}>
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
                        disabled={idx === skills.length - 1}
                        onClick={() => handleMoveOrder(idx, 'down')}
                      >
                        ▼
                      </button>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '16px' }}>{s.icon || '✦'}</span>
                  </td>
                  <td>
                    <strong style={{ color: 'var(--admin-text-main)' }}>{s.name}</strong>
                  </td>
                  <td style={{ fontSize: '13px', color: 'var(--admin-text-muted)' }}>{s.category}</td>
                  <td>
                    <span
                      style={{
                        fontSize: '11px',
                        padding: '3px 8px',
                        borderRadius: '4px',
                        background:
                          s.level === 'Core'
                            ? 'var(--admin-primary-light)'
                            : s.level === 'Proficient'
                            ? 'rgba(56, 189, 248, 0.15)'
                            : 'rgba(255, 255, 255, 0.08)',
                        color:
                          s.level === 'Core'
                            ? '#34d399'
                            : s.level === 'Proficient'
                            ? '#38bdf8'
                            : '#94a3b8',
                        fontWeight: 600,
                      }}
                    >
                      {s.level || 'Proficient'}
                    </span>
                  </td>
                  <td>
                    <span className={`admin-badge ${s.is_published ? 'published' : 'draft'}`}>
                      {s.is_published ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => openEditModal(s)}>
                        Edit
                      </button>
                      <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => setDeletingSkill(s)}>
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
          <div className="admin-modal-dialog" style={{ maxWidth: '480px' }}>
            <div className="admin-modal-header">
              <h3 style={{ margin: 0, fontSize: '16px' }}>{editingId ? 'Edit Skill' : 'Add New Skill'}</h3>
              <button type="button" style={{ background: 'none', border: 0, color: 'var(--admin-text-muted)', fontSize: '18px', cursor: 'pointer' }} onClick={() => setIsModalOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div className="admin-modal-body">
                <div className="admin-form-group">
                  <label>Skill Name *</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="e.g. TypeScript, React, Docker"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Category *</label>
                  <select
                    className="admin-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="custom">+ Create New Category...</option>
                  </select>
                </div>

                {category === 'custom' && (
                  <div className="admin-form-group">
                    <label>New Category Name</label>
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="e.g. Cloud & DevOps"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="admin-form-group">
                    <label>Proficiency Tier</label>
                    <select
                      className="admin-select"
                      value={level}
                      onChange={(e) => setLevel(e.target.value as 'Core' | 'Proficient' | 'Familiar')}
                    >
                      <option value="Core">Core</option>
                      <option value="Proficient">Proficient</option>
                      <option value="Familiar">Familiar</option>
                    </select>
                  </div>
                  <div className="admin-form-group">
                    <label>Icon / Emoji</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={icon}
                      onChange={(e) => setIcon(e.target.value)}
                      placeholder="✦, ⚡, ⚙, 🤖"
                    />
                  </div>
                </div>

                <div style={{ marginTop: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
                    Published (Visible in Skills Tower)
                  </label>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : editingId ? 'Update Skill' : 'Add Skill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deletingSkill && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setDeletingSkill(null)}>
          <div className="admin-modal-dialog" style={{ maxWidth: '420px' }}>
            <div className="admin-modal-header">
              <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--admin-danger)' }}>Delete Skill</h3>
              <button type="button" style={{ background: 'none', border: 0, color: 'var(--admin-text-muted)', fontSize: '18px', cursor: 'pointer' }} onClick={() => setDeletingSkill(null)}>
                ✕
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ margin: 0, fontSize: '14px' }}>
                Are you sure you want to delete skill <strong>{deletingSkill.name}</strong>?
              </p>
            </div>
            <div className="admin-modal-footer">
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setDeletingSkill(null)}>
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
