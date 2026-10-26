import { useEffect } from 'react'

interface WelcomeOverlayProps {
  isOpen: boolean
  onStartTour: () => void
  onExploreFreely: () => void
}

export function WelcomeOverlay({ isOpen, onStartTour, onExploreFreely }: WelcomeOverlayProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault()
        onExploreFreely()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onExploreFreely])

  if (!isOpen) return null

  return (
    <div className="welcome-overlay" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="welcome-card">
        <div className="welcome-badge">
          <span className="brand-mark-mini">V</span>
          <span className="welcome-tag">WELCOME TO MY WORLD</span>
        </div>

        <h2 id="welcome-title" className="welcome-heading">
          The Voxel Portfolio<span>.</span>
        </h2>

        <p className="welcome-desc">
          An interactive, Minecraft-inspired 3D floating island built with React, TypeScript, and Three.js.
          Discover my background, projects, achievements, skills, and contact portals across the island.
        </p>

        <div className="controls-guide-box">
          <div className="controls-col">
            <span className="controls-label">DESKTOP CONTROLS</span>
            <div className="controls-item"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrow keys to move</div>
            <div className="controls-item"><b>Click + drag</b> to orbit camera</div>
            <div className="controls-item"><kbd>E</kbd> or click to inspect beacons</div>
          </div>
          <div className="controls-col">
            <span className="controls-label">TOUCH / MOBILE</span>
            <div className="controls-item">Use on-screen <b>D-pad</b> to move</div>
            <div className="controls-item"><b>Swipe anywhere</b> to rotate camera</div>
            <div className="controls-item"><b>Tap zone banner</b> to inspect</div>
          </div>
        </div>

        <div className="welcome-actions">
          <button
            type="button"
            className="welcome-btn primary"
            onClick={onStartTour}
            autoFocus
          >
            Start Guided Tour ✦
          </button>
          <button
            type="button"
            className="welcome-btn secondary"
            onClick={onExploreFreely}
          >
            Explore Freely ➔
          </button>
        </div>
      </div>
    </div>
  )
}
