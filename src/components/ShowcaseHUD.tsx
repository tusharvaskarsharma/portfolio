import { useState, useCallback, useRef } from 'react'
import { soundSystem } from '../audio/soundSystem'

export interface ShowcaseHUDProps {
  isTourActive?: boolean
  activeZone?: string | null
  showWelcome?: boolean
}

/* ------------------------------------------------------------------ */
/*  Pixel Art SVG Components (Original 9x9 crisp voxel geometry)       */
/* ------------------------------------------------------------------ */

interface PixelIconProps {
  variant: 'full' | 'half' | 'empty'
  isDamaged?: boolean
  isHealed?: boolean
  isLow?: boolean
  onClick?: () => void
  title?: string
}

export function PixelHeart({ variant, isDamaged, isHealed, isLow, onClick, title }: PixelIconProps) {
  return (
    <span
      className={`hud-pixel-icon heart-icon heart-${variant} ${isDamaged ? 'damaged' : ''} ${isHealed ? 'healed' : ''} ${isLow ? 'low-pulse' : ''}`}
      onClick={onClick}
      title={title}
      role="img"
      aria-label={`${variant} heart`}
    >
      <svg viewBox="0 0 9 9" width="16" height="16" shapeRendering="crispEdges">
        {/* Universal Dark Outline for 9x9 Heart */}
        <rect x="1" y="0" width="2" height="1" fill="#180404" />
        <rect x="5" y="0" width="2" height="1" fill="#180404" />
        <rect x="0" y="1" width="1" height="3" fill="#180404" />
        <rect x="3" y="0" width="1" height="1" fill="#180404" />
        <rect x="4" y="1" width="1" height="1" fill="#180404" />
        <rect x="7" y="0" width="1" height="1" fill="#180404" />
        <rect x="8" y="1" width="1" height="3" fill="#180404" />
        <rect x="1" y="4" width="1" height="1" fill="#180404" />
        <rect x="7" y="4" width="1" height="1" fill="#180404" />
        <rect x="2" y="5" width="1" height="1" fill="#180404" />
        <rect x="6" y="5" width="1" height="1" fill="#180404" />
        <rect x="3" y="6" width="1" height="1" fill="#180404" />
        <rect x="5" y="6" width="1" height="1" fill="#180404" />
        <rect x="4" y="7" width="1" height="1" fill="#180404" />

        {variant === 'empty' && (
          <>
            {/* Empty container interior */}
            <rect x="1" y="1" width="2" height="1" fill="#3a161b" />
            <rect x="5" y="1" width="2" height="1" fill="#2d0e12" />
            <rect x="1" y="2" width="6" height="2" fill="#260b0e" />
            <rect x="2" y="4" width="4" height="1" fill="#1f070a" />
            <rect x="3" y="5" width="2" height="1" fill="#180507" />
          </>
        )}

        {variant === 'full' && (
          <>
            {/* Top Highlights */}
            <rect x="1" y="1" width="1" height="1" fill="#ffffff" />
            <rect x="2" y="1" width="1" height="1" fill="#ff8093" />
            <rect x="5" y="1" width="2" height="1" fill="#e52521" />

            {/* Upper Red Body */}
            <rect x="1" y="2" width="1" height="1" fill="#ffb3be" />
            <rect x="2" y="2" width="4" height="1" fill="#e52521" />
            <rect x="6" y="2" width="1" height="1" fill="#b81414" />

            {/* Mid Red Body */}
            <rect x="1" y="3" width="5" height="1" fill="#e52521" />
            <rect x="6" y="3" width="1" height="1" fill="#b81414" />

            {/* Lower Body & Shading */}
            <rect x="2" y="4" width="3" height="1" fill="#e52521" />
            <rect x="5" y="4" width="1" height="1" fill="#780b0b" />
            <rect x="3" y="5" width="1" height="1" fill="#b81414" />
            <rect x="4" y="5" width="1" height="1" fill="#780b0b" />
            <rect x="4" y="6" width="1" height="1" fill="#780b0b" />
          </>
        )}

        {variant === 'half' && (
          <>
            {/* Left Half: Full vibrant heart */}
            <rect x="1" y="1" width="1" height="1" fill="#ffffff" />
            <rect x="2" y="1" width="1" height="1" fill="#ff8093" />
            <rect x="1" y="2" width="1" height="1" fill="#ffb3be" />
            <rect x="2" y="2" width="2" height="1" fill="#e52521" />
            <rect x="1" y="3" width="3" height="1" fill="#e52521" />
            <rect x="2" y="4" width="2" height="1" fill="#e52521" />
            <rect x="3" y="5" width="1" height="1" fill="#b81414" />

            {/* Right Half: Empty container */}
            <rect x="5" y="1" width="2" height="1" fill="#2d0e12" />
            <rect x="4" y="2" width="3" height="1" fill="#260b0e" />
            <rect x="4" y="3" width="3" height="1" fill="#260b0e" />
            <rect x="4" y="4" width="2" height="1" fill="#1f070a" />
            <rect x="4" y="5" width="1" height="1" fill="#180507" />
            <rect x="4" y="6" width="1" height="1" fill="#180507" />
          </>
        )}
      </svg>
    </span>
  )
}

export function PixelFood({ variant, isDamaged, isHealed, isLow, onClick, title }: PixelIconProps) {
  return (
    <span
      className={`hud-pixel-icon food-icon food-${variant} ${isDamaged ? 'damaged' : ''} ${isHealed ? 'healed' : ''} ${isLow ? 'low-jitter' : ''}`}
      onClick={onClick}
      title={title}
      role="img"
      aria-label={`${variant} drumstick`}
    >
      <svg viewBox="0 0 9 9" width="16" height="16" shapeRendering="crispEdges">
        {/* Universal Dark Outline for 9x9 Drumstick */}
        <rect x="5" y="0" width="2" height="1" fill="#241203" />
        <rect x="4" y="1" width="1" height="1" fill="#241203" />
        <rect x="7" y="1" width="1" height="1" fill="#241203" />
        <rect x="3" y="2" width="1" height="1" fill="#241203" />
        <rect x="8" y="2" width="1" height="2" fill="#241203" />
        <rect x="2" y="3" width="1" height="1" fill="#241203" />
        <rect x="7" y="4" width="1" height="1" fill="#241203" />
        <rect x="2" y="4" width="1" height="1" fill="#241203" />
        <rect x="6" y="5" width="1" height="1" fill="#241203" />
        <rect x="1" y="5" width="1" height="1" fill="#241203" />
        <rect x="5" y="6" width="1" height="1" fill="#241203" />
        <rect x="0" y="6" width="1" height="2" fill="#241203" />
        <rect x="1" y="8" width="3" height="1" fill="#241203" />
        <rect x="4" y="7" width="1" height="1" fill="#241203" />

        {variant === 'empty' && (
          <>
            {/* Empty drumstick container */}
            <rect x="5" y="1" width="2" height="1" fill="#2d1607" />
            <rect x="4" y="2" width="4" height="2" fill="#221004" />
            <rect x="3" y="4" width="4" height="1" fill="#1b0c03" />
            <rect x="2" y="5" width="4" height="1" fill="#160902" />
            <rect x="1" y="6" width="3" height="1" fill="#160902" />
            <rect x="1" y="7" width="2" height="1" fill="#1a0c04" />
          </>
        )}

        {variant === 'full' && (
          <>
            {/* Roasted Meaty Meat Body */}
            <rect x="5" y="1" width="1" height="1" fill="#f8cf74" />
            <rect x="6" y="1" width="1" height="1" fill="#e08e28" />
            <rect x="4" y="2" width="1" height="1" fill="#f8cf74" />
            <rect x="5" y="2" width="2" height="1" fill="#d97f1e" />
            <rect x="7" y="2" width="1" height="1" fill="#99480a" />

            <rect x="3" y="3" width="2" height="1" fill="#e08e28" />
            <rect x="5" y="3" width="2" height="1" fill="#bf6a15" />
            <rect x="7" y="3" width="1" height="1" fill="#692d04" />

            <rect x="3" y="4" width="2" height="1" fill="#d97f1e" />
            <rect x="5" y="4" width="1" height="1" fill="#99480a" />
            <rect x="6" y="4" width="1" height="1" fill="#542303" />

            <rect x="3" y="5" width="2" height="1" fill="#99480a" />
            <rect x="5" y="5" width="1" height="1" fill="#542303" />

            {/* Bone Handle */}
            <rect x="2" y="5" width="1" height="1" fill="#eceade" />
            <rect x="2" y="6" width="1" height="1" fill="#d8d4c2" />
            <rect x="3" y="6" width="1" height="1" fill="#ada895" />
            <rect x="1" y="6" width="1" height="1" fill="#eceade" />
            <rect x="1" y="7" width="1" height="1" fill="#eceade" />
            <rect x="2" y="7" width="1" height="1" fill="#d8d4c2" />
          </>
        )}

        {variant === 'half' && (
          <>
            {/* Upper portion empty */}
            <rect x="5" y="1" width="2" height="1" fill="#2d1607" />
            <rect x="6" y="2" width="2" height="1" fill="#221004" />
            <rect x="6" y="3" width="2" height="1" fill="#1b0c03" />

            {/* Lower half roasted */}
            <rect x="4" y="2" width="2" height="1" fill="#e08e28" />
            <rect x="3" y="3" width="3" height="1" fill="#d97f1e" />
            <rect x="3" y="4" width="3" height="1" fill="#bf6a15" />
            <rect x="3" y="5" width="2" height="1" fill="#99480a" />

            {/* Bone Handle */}
            <rect x="2" y="5" width="1" height="1" fill="#eceade" />
            <rect x="1" y="6" width="2" height="1" fill="#eceade" />
            <rect x="1" y="7" width="2" height="1" fill="#d8d4c2" />
          </>
        )}
      </svg>
    </span>
  )
}

/* ------------------------------------------------------------------ */
/*  Showcase HUD Main Component                                       */
/* ------------------------------------------------------------------ */

export function ShowcaseHUD({ isTourActive = false, activeZone = null, showWelcome = false }: ShowcaseHUDProps) {
  // Explicit health and food values (20 = full 10 units, 2 points per icon)
  const [health, setHealth] = useState(20)
  const [food, setFood] = useState(20)
  const [showTools, setShowTools] = useState(false)
  const [healthAnim, setHealthAnim] = useState<'damaged' | 'healed' | null>(null)
  const [foodAnim, setFoodAnim] = useState<'depleted' | 'eaten' | null>(null)

  const healthTimer = useRef<number | null>(null)
  const foodTimer = useRef<number | null>(null)

  // Trigger feedback animations with safety clear
  const triggerHealthAnim = (type: 'damaged' | 'healed') => {
    if (healthTimer.current) clearTimeout(healthTimer.current)
    setHealthAnim(type)
    healthTimer.current = window.setTimeout(() => setHealthAnim(null), 450)
  }

  const triggerFoodAnim = (type: 'depleted' | 'eaten') => {
    if (foodTimer.current) clearTimeout(foodTimer.current)
    setFoodAnim(type)
    foodTimer.current = window.setTimeout(() => setFoodAnim(null), 450)
  }

  /* --- Showcase Actions (safe bounds, visitor never dies) ------------ */
  const handleTakeDamage = useCallback(() => {
    setHealth(prev => {
      // Minimum 2 HP (1 heart) so visitor is never eliminated
      const next = Math.max(2, prev - 2)
      if (next !== prev) {
        soundSystem.playHurt()
        triggerHealthAnim('damaged')
      }
      return next
    })
  }, [])

  const handleHeal = useCallback(() => {
    setHealth(prev => {
      const next = Math.min(20, prev + 2)
      if (next !== prev) {
        soundSystem.playHeal()
        triggerHealthAnim('healed')
      }
      return next
    })
  }, [])

  const handleDepleteFood = useCallback(() => {
    setFood(prev => {
      const next = Math.max(0, prev - 2)
      if (next !== prev) {
        soundSystem.playClick()
        triggerFoodAnim('depleted')
      }
      return next
    })
  }, [])

  const handleEat = useCallback(() => {
    setFood(prev => {
      const next = Math.min(20, prev + 2)
      if (next !== prev) {
        soundSystem.playEat()
        triggerFoodAnim('eaten')
      }
      return next
    })
  }, [])

  const handleReset = useCallback(() => {
    soundSystem.playHeal()
    setHealth(20)
    setFood(20)
    triggerHealthAnim('healed')
    triggerFoodAnim('eaten')
  }, [])

  // Do not show HUD during modal view or welcome splash
  if (activeZone || showWelcome) return null

  // Calculate icon variants
  const heartSlots = Array.from({ length: 10 }, (_, i) => {
    const val = (i + 1) * 2
    if (health >= val) return 'full'
    if (health === val - 1) return 'half'
    return 'empty'
  })

  const foodSlots = Array.from({ length: 10 }, (_, i) => {
    const val = (i + 1) * 2
    if (food >= val) return 'full'
    if (food === val - 1) return 'half'
    return 'empty'
  })

  const isLowHealth = health <= 6
  const isLowFood = food <= 6

  return (
    <aside
      className={`voxel-hud-container ${isTourActive ? 'tour-mode' : ''}`}
      role="region"
      aria-label="Player Status HUD"
    >
      {/* Optional Interactive Showcase Toolbar */}
      {showTools && (
        <div className="hud-showcase-toolbar" role="toolbar" aria-label="Showcase Controls">
          <div className="hud-showcase-header">
            <span className="hud-showcase-title">STATUS HUD · SHOWCASE MODE</span>
            <button
              type="button"
              className="hud-showcase-close"
              onClick={() => setShowTools(false)}
              aria-label="Close showcase controls"
            >
              ✕
            </button>
          </div>
          <div className="hud-showcase-buttons">
            <button type="button" onClick={handleTakeDamage} title="Test damage animation (-2 HP)">
              ❤️ -2 Damage
            </button>
            <button type="button" onClick={handleHeal} title="Test heal animation (+2 HP)">
              ❤️ +2 Heal
            </button>
            <button type="button" onClick={handleDepleteFood} title="Test hunger (-2 Food)">
              🍗 -2 Hunger
            </button>
            <button type="button" onClick={handleEat} title="Test eating sound (+2 Food)">
              🍗 +2 Eat
            </button>
            <button type="button" onClick={handleReset} className="reset-btn" title="Restore all to full">
              ↺ Reset
            </button>
          </div>
          <p className="hud-showcase-hint">
            Showcase status bars. Exploration is safe and non-punitive. Click icons to test feedback!
          </p>
        </div>
      )}

      {/* Main Status Plaque */}
      <div className="voxel-hud-plaque">
        {/* Health Bar (10 Red Pixel Hearts) */}
        <div
          className={`hud-bar health-bar ${healthAnim ? `anim-${healthAnim}` : ''}`}
          role="status"
          aria-label={`Health: ${health} of 20`}
          onClick={handleTakeDamage}
          title="Health: 20/20 (Click to test damage/heal animation)"
        >
          <span className="hud-bar-label">HP</span>
          <div className="hud-icons-track">
            {heartSlots.map((variant, i) => (
              <PixelHeart
                key={`heart-${i}`}
                variant={variant}
                isDamaged={healthAnim === 'damaged'}
                isHealed={healthAnim === 'healed'}
                isLow={isLowHealth && variant !== 'empty'}
                title={`Heart ${i + 1}: ${variant === 'full' ? '2/2' : variant === 'half' ? '1/2' : '0/2'} HP`}
              />
            ))}
          </div>
        </div>

        {/* Center Showcase Trigger Badge */}
        <button
          type="button"
          className={`hud-showcase-badge ${showTools ? 'active' : ''}`}
          onClick={() => {
            soundSystem.playClick()
            setShowTools(v => !v)
          }}
          title="Toggle interactive showcase controls"
          aria-expanded={showTools}
        >
          {showTools ? 'Close ✕' : 'Showcase ✦'}
        </button>

        {/* Food Bar (10 Golden Roasted Drumsticks) */}
        <div
          className={`hud-bar food-bar ${foodAnim ? `anim-${foodAnim}` : ''}`}
          role="status"
          aria-label={`Food: ${food} of 20`}
          onClick={handleDepleteFood}
          title="Food: 20/20 (Click to test hunger/eating animation)"
        >
          <div className="hud-icons-track reversed">
            {foodSlots.map((variant, i) => (
              <PixelFood
                key={`food-${i}`}
                variant={variant}
                isDamaged={foodAnim === 'depleted'}
                isHealed={foodAnim === 'eaten'}
                isLow={isLowFood && variant !== 'empty'}
                title={`Drumstick ${i + 1}: ${variant === 'full' ? '2/2' : variant === 'half' ? '1/2' : '0/2'} Food`}
              />
            ))}
          </div>
          <span className="hud-bar-label">HUNGER</span>
        </div>
      </div>
    </aside>
  )
}
