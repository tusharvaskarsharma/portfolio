import { useState } from 'react'

type ViewportMode = 'desktop' | 'tablet' | 'mobile'

export function PreviewSection() {
  const [viewport, setViewport] = useState<ViewportMode>('desktop')
  const [previewKey, setPreviewKey] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [previewMode, setPreviewMode] = useState<'published' | 'draft'>('published')

  const handleRefresh = () => {
    setIsRefreshing(true)
    setPreviewKey((k) => k + 1)
    setTimeout(() => setIsRefreshing(false), 500)
  }

  const iframeSrc = `/?preview=true&mode=${previewMode}&v=${previewKey}`

  return (
    <div className="admin-preview-section">
      {/* Preview Header & Controls */}
      <div className="admin-preview-header">
        <div className="admin-preview-header-left">
          <div className="admin-preview-title-row">
            <h2 className="admin-card-title">Live Portfolio Preview</h2>
            <div className="admin-preview-badges">
              <span className={`admin-badge ${previewMode === 'published' ? 'published' : 'draft'}`}>
                {previewMode === 'published' ? '● Published View (Live)' : '◐ Draft Preview (Staged)'}
              </span>
              <span className="admin-preview-origin-badge">Same-Origin 3D Canvas</span>
            </div>
          </div>
          <p className="admin-card-subtitle">
            Authentic live preview running the real 3D voxel engine, avatar jump physics, HUD, 5 zones, and guided tour.
          </p>
        </div>

        <div className="admin-preview-header-right">
          {/* Viewport Switcher */}
          <div className="admin-viewport-switcher" role="group" aria-label="Preview Viewport Size">
            <button
              type="button"
              className={`admin-viewport-btn ${viewport === 'desktop' ? 'active' : ''}`}
              onClick={() => setViewport('desktop')}
              title="Desktop View (100% Full Viewport)"
            >
              <span className="admin-viewport-icon">🖥</span>
              <span className="admin-viewport-label">Desktop</span>
            </button>
            <button
              type="button"
              className={`admin-viewport-btn ${viewport === 'tablet' ? 'active' : ''}`}
              onClick={() => setViewport('tablet')}
              title="Tablet View (768px)"
            >
              <span className="admin-viewport-icon">💻</span>
              <span className="admin-viewport-label">Tablet</span>
            </button>
            <button
              type="button"
              className={`admin-viewport-btn ${viewport === 'mobile' ? 'active' : ''}`}
              onClick={() => setViewport('mobile')}
              title="Mobile View (390px)"
            >
              <span className="admin-viewport-icon">📱</span>
              <span className="admin-viewport-label">Mobile</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="admin-preview-actions">
            {/* Draft / Published Toggle */}
            <button
              type="button"
              className="admin-btn admin-btn-sm admin-btn-secondary"
              onClick={() => {
                setPreviewMode(m => m === 'published' ? 'draft' : 'published')
                handleRefresh()
              }}
              title="Switch between live visitor data and draft preview"
            >
              {previewMode === 'published' ? 'Mode: Published' : 'Mode: Draft'}
            </button>

            {/* Refresh */}
            <button
              type="button"
              className="admin-btn admin-btn-sm admin-btn-secondary"
              onClick={handleRefresh}
              disabled={isRefreshing}
              title="Reload preview canvas and refresh data"
            >
              {isRefreshing ? '🔄 Reloading...' : '🔄 Refresh Preview'}
            </button>

            {/* Open in New Tab */}
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="admin-btn admin-btn-sm admin-btn-primary"
              title="Open public portfolio in a new browser tab"
            >
              ↗ Open in Tab
            </a>
          </div>
        </div>
      </div>

      {/* Helpful Hint Banner */}
      <div className="admin-preview-instructions">
        <span className="admin-preview-instructions-icon">💡</span>
        <span>
          <strong>Click inside the preview frame to control:</strong> Press <strong>W A S D</strong> to walk · <strong>Spacebar</strong> to jump · <strong>Click & Drag</strong> to rotate camera · <strong>E</strong> or proximity pill to inspect zones · Touch controls appear in mobile view.
        </span>
      </div>

      {/* Viewport Frame Surface */}
      <div className={`admin-preview-stage admin-preview-stage-${viewport}`}>
        <div className={`admin-preview-frame admin-preview-frame-${viewport}`}>
          {viewport === 'mobile' && (
            <div className="admin-preview-notch-bar">
              <div className="admin-preview-notch">
                <div className="admin-preview-camera-lens" />
                <div className="admin-preview-speaker" />
              </div>
            </div>
          )}

          <iframe
            key={previewKey}
            src={iframeSrc}
            title="Interactive 3D Portfolio Real Preview"
            className="admin-preview-iframe"
            allow="autoplay; fullscreen"
          />
        </div>
      </div>
    </div>
  )
}
