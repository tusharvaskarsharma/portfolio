import { type TourStop } from '../data/tour'

interface TourDialogueProps {
  currentStop: TourStop
  isTraveling: boolean
  onNext: () => void
  onSkip: () => void
  onExit: () => void
  onOpenDetails: () => void
}

export function TourDialogue({
  currentStop,
  isTraveling,
  onNext,
  onSkip,
  onExit,
  onOpenDetails,
}: TourDialogueProps) {
  const isLast = currentStop.stepNumber === currentStop.totalSteps

  return (
    <aside className="tour-card" aria-label="Guided Tour Dialogue">
      <div className="tour-header">
        <div className="tour-header-left">
          <span className="tour-icon" aria-hidden="true">
            {currentStop.zoneConfig.icon}
          </span>
          <div>
            <div className="tour-badge">
              TOUR · {currentStop.stepNumber} OF {currentStop.totalSteps}
              {isTraveling && <span className="tour-traveling-indicator"> · Walking to beacon...</span>}
            </div>
            <h3 className="tour-title">{currentStop.title}</h3>
          </div>
        </div>
        <button
          type="button"
          className="tour-exit-btn"
          onClick={onExit}
          title="Exit tour mode (free exploration)"
          aria-label="Exit tour"
        >
          Exit Tour ✕
        </button>
      </div>

      <p className="tour-text">{currentStop.introText}</p>

      <div className="tour-actions">
        <button
          type="button"
          className="tour-btn inspect"
          onClick={onOpenDetails}
          title={`Open detailed ${currentStop.title} modal`}
        >
          Inspect {currentStop.title} ↗
        </button>

        <div className="tour-nav-group">
          {!isLast && (
            <button
              type="button"
              className="tour-btn skip"
              onClick={onSkip}
              title="Skip this section"
            >
              Skip ⏭
            </button>
          )}

          <button
            type="button"
            className="tour-btn next"
            onClick={onNext}
            title={isLast ? 'Complete guided tour' : 'Proceed to next tour beacon'}
          >
            {isLast ? 'Complete Tour ✓' : 'Next Stop ➔'}
          </button>
        </div>
      </div>
    </aside>
  )
}
