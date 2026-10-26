import React, { useEffect, useState } from 'react'
import {
  getAdminSiteSettings,
  updateAdminSiteSetting,
} from '../../lib/portfolioService'
import type { DbSiteSetting } from '../../types/database'

interface SettingFormState {
  site_title: string
  site_eyebrow: string
  brand_mark: string
  world_label: string
  contact_email: string
}

const DEFAULT_SETTINGS: SettingFormState = {
  site_title: 'YOUR NAME.',
  site_eyebrow: 'A WORLD BUILT BY',
  brand_mark: 'V',
  world_label: 'THE FLOATING ISLAND',
  contact_email: 'your.name@example.com',
}

export const SettingsSection: React.FC = () => {
  const [settings, setSettings] = useState<DbSiteSetting[]>([])
  const [formData, setFormData] = useState<SettingFormState>(DEFAULT_SETTINGS)
  const [customKey, setCustomKey] = useState('')
  const [customValue, setCustomValue] = useState('')
  const [customDesc, setCustomDesc] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const [savingAll, setSavingAll] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setLoading(true)
    try {
      const data = await getAdminSiteSettings()
      setSettings(data)
      const mapped: Partial<SettingFormState> = {}
      for (const item of data) {
        if (item.key in DEFAULT_SETTINGS) {
          mapped[item.key as keyof SettingFormState] = item.value
        }
      }
      setFormData(prev => ({ ...prev, ...mapped }))
    } catch (err: unknown) {
      console.error(err)
      setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Failed to load site settings' })
    } finally {
      setLoading(false)
    }
  }

  const handleFieldChange = (key: keyof SettingFormState, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }))
  }

  const handleSaveStandardSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingAll(true)
    setFeedback(null)

    try {
      const updates = [
        { key: 'site_title', value: formData.site_title, desc: 'Displayed in topbar brand header' },
        { key: 'site_eyebrow', value: formData.site_eyebrow, desc: 'Small uppercase subtitle above brand name' },
        { key: 'brand_mark', value: formData.brand_mark, desc: 'Single letter or monogram in the top left brand badge' },
        { key: 'world_label', value: formData.world_label, desc: 'World status label at the top center' },
        { key: 'contact_email', value: formData.contact_email, desc: 'Primary contact email for communication' },
      ]

      for (const item of updates) {
        await updateAdminSiteSetting(item.key, item.value, item.desc)
      }

      setFeedback({ type: 'success', message: 'Global site settings saved successfully!' })
      await loadSettings()
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Failed to save settings' })
    } finally {
      setSavingAll(false)
    }
  }

  const handleAddCustomSetting = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanKey = customKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_')
    if (!cleanKey) {
      setFeedback({ type: 'error', message: 'Setting key cannot be empty' })
      return
    }

    setSavingKey(cleanKey)
    try {
      await updateAdminSiteSetting(cleanKey, customValue, customDesc.trim() || undefined)
      setCustomKey('')
      setCustomValue('')
      setCustomDesc('')
      setFeedback({ type: 'success', message: `Setting "${cleanKey}" saved!` })
      await loadSettings()
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Failed to add custom setting' })
    } finally {
      setSavingKey(null)
    }
  }

  const handleInlineEditSave = async (setting: DbSiteSetting, newValue: string) => {
    setSavingKey(setting.key)
    try {
      await updateAdminSiteSetting(setting.key, newValue, setting.description || undefined)
      setFeedback({ type: 'success', message: `Updated "${setting.key}"` })
      await loadSettings()
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Update failed' })
    } finally {
      setSavingKey(null)
    }
  }

  const filteredSettings = settings.filter(s =>
    s.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.value.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.description && s.description.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  if (loading) {
    return (
      <div className="admin-card">
        <p style={{ color: 'var(--admin-text-muted)', margin: 0 }}>Loading site settings...</p>
      </div>
    )
  }

  return (
    <div className="admin-section">
      <div className="admin-card-header">
        <div>
          <h2 className="admin-card-title">Site Settings & Branding</h2>
          <p className="admin-card-subtitle">
            Configure global brand labels, titles, and site-wide metadata stored in Supabase.
          </p>
        </div>
      </div>

      {feedback && (
        <div className={`admin-alert ${feedback.type === 'success' ? 'admin-alert-success' : 'admin-alert-danger'}`}>
          {feedback.message}
        </div>
      )}

      {/* Primary Brand & HUD Settings */}
      <div className="admin-card">
        <h3 className="admin-card-title" style={{ fontSize: '16px', marginBottom: '18px', color: '#ffffff' }}>
          Brand & Topbar Display
        </h3>
        <form onSubmit={handleSaveStandardSettings} className="admin-form">
          <div className="admin-grid-2">
            <div className="admin-field">
              <label htmlFor="site_eyebrow">Brand Eyebrow Text</label>
              <input
                id="site_eyebrow"
                type="text"
                className="admin-input"
                value={formData.site_eyebrow}
                onChange={e => handleFieldChange('site_eyebrow', e.target.value)}
                placeholder="A WORLD BUILT BY"
              />
              <span className="admin-help-text">Small uppercase subtitle above brand name</span>
            </div>

            <div className="admin-field">
              <label htmlFor="site_title">Site Title / Name *</label>
              <input
                id="site_title"
                type="text"
                className="admin-input"
                value={formData.site_title}
                onChange={e => handleFieldChange('site_title', e.target.value)}
                placeholder="YOUR NAME."
                required
              />
              <span className="admin-help-text">Main headline shown in the HUD topbar</span>
            </div>
          </div>

          <div className="admin-grid-3">
            <div className="admin-field">
              <label htmlFor="brand_mark">Brand Monogram / Icon</label>
              <input
                id="brand_mark"
                type="text"
                className="admin-input"
                maxLength={4}
                value={formData.brand_mark}
                onChange={e => handleFieldChange('brand_mark', e.target.value)}
                placeholder="V"
              />
              <span className="admin-help-text">1-2 letters inside top left badge</span>
            </div>

            <div className="admin-field">
              <label htmlFor="world_label">World Header Label</label>
              <input
                id="world_label"
                type="text"
                className="admin-input"
                value={formData.world_label}
                onChange={e => handleFieldChange('world_label', e.target.value)}
                placeholder="THE FLOATING ISLAND"
              />
              <span className="admin-help-text">Center world pill label in 3D HUD</span>
            </div>

            <div className="admin-field">
              <label htmlFor="contact_email">Public Contact Email</label>
              <input
                id="contact_email"
                type="email"
                className="admin-input"
                value={formData.contact_email}
                onChange={e => handleFieldChange('contact_email', e.target.value)}
                placeholder="your.email@example.com"
              />
              <span className="admin-help-text">Default email linked from contact zone</span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={savingAll}>
              {savingAll ? 'Saving Settings...' : 'Save Brand Settings'}
            </button>
          </div>
        </form>
      </div>

      {/* All Key/Value Settings Table */}
      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', color: '#ffffff' }}>All Configuration Keys ({settings.length})</h3>
            <p className="admin-help-text" style={{ margin: '4px 0 0' }}>
              Live key-value settings accessible by public visitor queries.
            </p>
          </div>
          <div style={{ width: '100%', maxWidth: '300px' }}>
            <input
              type="search"
              className="admin-input admin-search-input"
              placeholder="Search keys or values..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {filteredSettings.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--admin-text-muted)' }}>
            <p style={{ margin: 0 }}>No matching settings found.</p>
          </div>
        ) : (
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: '24%' }}>Key</th>
                  <th style={{ width: '38%' }}>Value</th>
                  <th>Description</th>
                  <th style={{ width: '14%', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSettings.map(setting => (
                  <SettingTableRow
                    key={setting.id}
                    setting={setting}
                    saving={savingKey === setting.key}
                    onSave={handleInlineEditSave}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Add Custom Setting */}
        <div style={{ marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--admin-border)' }}>
          <h4 style={{ marginBottom: '1.25rem', color: '#ffffff', fontSize: '15px' }}>
            Add Custom Configuration Key
          </h4>
          <form onSubmit={handleAddCustomSetting}>
            <div className="admin-grid-3">
              <div className="admin-field">
                <label htmlFor="custom_key">Key Name *</label>
                <input
                  id="custom_key"
                  type="text"
                  className="admin-input"
                  placeholder="e.g. enable_sound_effects"
                  value={customKey}
                  onChange={e => setCustomKey(e.target.value)}
                  required
                />
                <span className="admin-help-text">Lowercase alphanumeric and underscores</span>
              </div>

              <div className="admin-field">
                <label htmlFor="custom_value">Value *</label>
                <input
                  id="custom_value"
                  type="text"
                  className="admin-input"
                  placeholder="e.g. true or text"
                  value={customValue}
                  onChange={e => setCustomValue(e.target.value)}
                  required
                />
                <span className="admin-help-text">Stored value accessible by components</span>
              </div>

              <div className="admin-field">
                <label htmlFor="custom_desc">Description (Optional)</label>
                <input
                  id="custom_desc"
                  type="text"
                  className="admin-input"
                  placeholder="Explain purpose of this key"
                  value={customDesc}
                  onChange={e => setCustomDesc(e.target.value)}
                />
                <span className="admin-help-text">Context note for admin reference</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button
                type="submit"
                className="admin-btn admin-btn-primary"
                disabled={savingKey === customKey}
              >
                {savingKey === customKey ? 'Saving...' : '+ Add Configuration Key'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

interface SettingTableRowProps {
  setting: DbSiteSetting
  saving: boolean
  onSave: (setting: DbSiteSetting, newValue: string) => Promise<void>
}

const SettingTableRow: React.FC<SettingTableRowProps> = ({ setting, saving, onSave }) => {
  const [val, setVal] = useState(setting.value)
  const isDirty = val !== setting.value

  return (
    <tr>
      <td style={{ verticalAlign: 'middle' }}>
        <code style={{ fontSize: '0.82rem', color: 'var(--admin-primary)', background: '#0b0f19', padding: '3px 8px', borderRadius: '4px', border: '1px solid var(--admin-border)' }}>
          {setting.key}
        </code>
      </td>
      <td style={{ verticalAlign: 'middle' }}>
        <input
          type="text"
          className="admin-input admin-input-sm"
          value={val}
          onChange={e => setVal(e.target.value)}
          placeholder="Configuration value"
        />
      </td>
      <td style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)', verticalAlign: 'middle' }}>
        {setting.description || '—'}
      </td>
      <td style={{ textAlign: 'right', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
        {isDirty && (
          <button
            type="button"
            className="admin-btn admin-btn-sm admin-btn-primary"
            disabled={saving}
            onClick={() => onSave(setting, val)}
          >
            {saving ? '...' : 'Save'}
          </button>
        )}
      </td>
    </tr>
  )
}
export default SettingsSection
