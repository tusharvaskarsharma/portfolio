/**
 * Web Audio-based Procedural Sound System
 *
 * Implements lightweight procedural sound effects and ambient melodic chimes
 * using the standard browser Web Audio API. Zero copyrighted assets, zero download bandwidth,
 * completely safe and responsive.
 */

class SoundSystem {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private isMuted: boolean = true
  private volume: number = 0.4
  private ambientTimer: number | null = null
  private lastFootstepTime: number = 0

  constructor() {
    if (typeof window !== 'undefined') {
      // Load preference from localStorage if previously chosen
      const savedMute = localStorage.getItem('voxel_audio_muted')
      if (savedMute !== null) {
        this.isMuted = savedMute === 'true'
      }
    }
  }

  /**
   * Initializes or resumes the AudioContext on first user interaction.
   * Required by modern browsers to satisfy autoplay policy.
   */
  public ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime)
      this.masterGain.connect(this.ctx.destination)

      // Start gentle ambient generator if unmuted
      if (!this.isMuted) {
        this.startAmbientLoop()
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume()
    }

    return this.ctx
  }

  public getMuted(): boolean {
    return this.isMuted
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted
    if (typeof window !== 'undefined') {
      localStorage.setItem('voxel_audio_muted', String(muted))
    }

    if (!muted) {
      this.ensureContext()
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime)
      }
      this.startAmbientLoop()
    } else {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime)
      }
      this.stopAmbientLoop()
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted)
    return this.isMuted
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol))
    if (!this.isMuted && this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime)
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Procedural Sound Effects                                          */
  /* ------------------------------------------------------------------ */

  /** Footstep sound on grass/stone: soft filtered noise pop (throttled). */
  public playFootstep(): void {
    if (this.isMuted) return
    const now = Date.now()
    if (now - this.lastFootstepTime < 320) return
    this.lastFootstepTime = now

    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(140 + Math.random() * 40, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.08)

      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(400, ctx.currentTime)

      gain.gain.setValueAtTime(0.12 * this.volume, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.masterGain)

      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.08)
    } catch {
      // Ignore audio synthesis errors gracefully
    }
  }

  /** UI click / button tap sound. */
  public playClick(): void {
    if (this.isMuted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(620, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(840, ctx.currentTime + 0.05)

      gain.gain.setValueAtTime(0.18 * this.volume, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05)

      osc.connect(gain)
      gain.connect(this.masterGain)

      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.05)
    } catch {
      // Ignore
    }
  }

  /** Proximity chime when approaching a portfolio beacon. */
  public playBeaconChime(): void {
    if (this.isMuted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    try {
      const notes = [523.25, 659.25, 783.99] // C5, E5, G5 triad
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.06)

        const start = ctx.currentTime + idx * 0.06
        gain.gain.setValueAtTime(0.14 * this.volume, start)
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5)

        osc.connect(gain)
        gain.connect(this.masterGain!)

        osc.start(start)
        osc.stop(start + 0.5)
      })
    } catch {
      // Ignore
    }
  }

  /** Tour transition chord when advancing or finishing a tour stop. */
  public playTourTransition(): void {
    if (this.isMuted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    try {
      const freqs = [392.0, 523.25, 659.25, 1046.5] // G4, C5, E5, C6
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08)

        const t = ctx.currentTime + i * 0.08
        gain.gain.setValueAtTime(0.15 * this.volume, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7)

        osc.connect(gain)
        gain.connect(this.masterGain!)

        osc.start(t)
        osc.stop(t + 0.7)
      })
    } catch {
      // Ignore
    }
  }

  /** Jump sound: rising pitch sweep with soft attack. */
  public playJump(): void {
    if (this.isMuted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(160, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.12)

      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(800, ctx.currentTime)

      gain.gain.setValueAtTime(0.18 * this.volume, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.masterGain)

      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.14)
    } catch {
      // Ignore
    }
  }

  /** Landing sound: soft cushioned thud on terrain. */
  public playLanding(): void {
    if (this.isMuted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(110, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(35, ctx.currentTime + 0.1)

      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(350, ctx.currentTime)

      gain.gain.setValueAtTime(0.22 * this.volume, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.masterGain)

      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.1)
    } catch {
      // Ignore
    }
  }

  /** Damage sound: classic retro voxel hurt chirp. */
  public playHurt(): void {
    if (this.isMuted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(240, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.14)

      gain.gain.setValueAtTime(0.2 * this.volume, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14)

      osc.connect(gain)
      gain.connect(this.masterGain)

      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.14)
    } catch {
      // Ignore
    }
  }

  /** Heal sound: sparkling ascending triad chime. */
  public playHeal(): void {
    if (this.isMuted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    try {
      const freqs = [523.25, 659.25, 783.99] // C5, E5, G5
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()

        osc.type = 'sine'
        const start = ctx.currentTime + idx * 0.05
        osc.frequency.setValueAtTime(freq, start)

        gain.gain.setValueAtTime(0.12 * this.volume, start)
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22)

        osc.connect(gain)
        gain.connect(this.masterGain!)

        osc.start(start)
        osc.stop(start + 0.22)
      })
    } catch {
      // Ignore
    }
  }

  /** Eat sound: procedural crisp munch bursts. */
  public playEat(): void {
    if (this.isMuted) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    try {
      [0, 0.08].forEach(offset => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const filter = ctx.createBiquadFilter()

        osc.type = 'triangle'
        const start = ctx.currentTime + offset
        osc.frequency.setValueAtTime(320 + Math.random() * 80, start)
        osc.frequency.exponentialRampToValueAtTime(140, start + 0.06)

        filter.type = 'bandpass'
        filter.frequency.setValueAtTime(900, start)
        filter.Q.setValueAtTime(2.5, start)

        gain.gain.setValueAtTime(0.18 * this.volume, start)
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.06)

        osc.connect(filter)
        filter.connect(gain)
        gain.connect(this.masterGain!)

        osc.start(start)
        osc.stop(start + 0.06)
      })
    } catch {
      // Ignore
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Calm Procedural Ambiance (Minecraft-inspired Pentatonic Pad)       */
  /* ------------------------------------------------------------------ */
  private startAmbientLoop(): void {
    this.stopAmbientLoop()
    if (this.isMuted) return

    // Calm Pentatonic C-major scale frequencies across octaves
    const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25]

    const playAmbientNote = () => {
      if (this.isMuted || !this.ctx || !this.masterGain) return
      if (document.hidden) return // Don't play when tab is backgrounded

      try {
        const freq = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)]
        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()
        const filter = this.ctx.createBiquadFilter()

        osc.type = Math.random() > 0.5 ? 'sine' : 'triangle'
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime)

        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(800, this.ctx.currentTime)

        const dur = 2.5 + Math.random() * 1.5
        gain.gain.setValueAtTime(0.001, this.ctx.currentTime)
        gain.gain.linearRampToValueAtTime(0.06 * this.volume, this.ctx.currentTime + 0.8)
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur)

        osc.connect(filter)
        filter.connect(gain)
        gain.connect(this.masterGain)

        osc.start(this.ctx.currentTime)
        osc.stop(this.ctx.currentTime + dur)
      } catch {
        // Ignore
      }

      // Next chime in 3 to 6 seconds
      const nextDelay = 3200 + Math.random() * 3000
      this.ambientTimer = window.setTimeout(playAmbientNote, nextDelay)
    }

    // First note after a gentle 1.5s delay
    this.ambientTimer = window.setTimeout(playAmbientNote, 1500)
  }

  private stopAmbientLoop(): void {
    if (this.ambientTimer !== null) {
      clearTimeout(this.ambientTimer)
      this.ambientTimer = null
    }
  }

  /** Cleans up resources when component unmounts. */
  public dispose(): void {
    this.stopAmbientLoop()
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close()
    }
    this.ctx = null
    this.masterGain = null
  }
}

export const soundSystem = new SoundSystem()
