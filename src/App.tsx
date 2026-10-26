import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { buildMergedGeometry, generateIslandBlocks, terrainHeight, walkableHeight } from './terrain'
import {
  VoxelTree, FlowerPatches, GrassTufts, Rocks, Lantern,
  FloatingClouds, Waterfall, StreamPond, EdgeMist, PortfolioMarker,
} from './environment'
import { DayNightController, getDayNightProgress } from './components/DayNightController'
import {
  ZONES_CONFIG,
  type PortfolioZoneConfig,
  type PortfolioZoneKey,
} from './data/portfolio'
import { TOUR_STOPS, type TourStop } from './data/tour'
import { WelcomeOverlay } from './components/WelcomeOverlay'
import { TourDialogue } from './components/TourDialogue'
import { VoxelCharacter } from './components/VoxelCharacter'
import { ShowcaseHUD } from './components/ShowcaseHUD'
import { soundSystem } from './audio/soundSystem'
import { fetchPublicPortfolioData, type PublicPortfolioData } from './lib/portfolioService'

// Lazy-load the portfolio modal to optimize initial 3D bundle loading
const PortfolioModal = lazy(() =>
  import('./components/PortfolioModal').then(m => ({ default: m.PortfolioModal }))
)

// Lazy-load the secure Admin CMS at /iamadmin
const AdminDashboard = lazy(() => import('./admin/AdminDashboard'))

/* ------------------------------------------------------------------ */
/*  Utility & WebGL Detection                                         */
/* ------------------------------------------------------------------ */
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

function isTypingActive(): boolean {
  if (typeof document === 'undefined') return false
  const el = document.activeElement
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || (el as HTMLElement).isContentEditable === true
}

function lerpAngle(current: number, target: number, t: number): number {
  let diff = target - current
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2
  return current + diff * t
}

function isWebGLSupported(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

/* ------------------------------------------------------------------ */
/*  Input store (ref-based, never causes React renders)               */
/* ------------------------------------------------------------------ */
type Keys = { [code: string]: boolean }

interface TouchDpad {
  x: number
  z: number
  pointers: Map<number, { x: number; z: number }>
}

function makeTouchDpad(): TouchDpad {
  return { x: 0, z: 0, pointers: new Map() }
}

function recalcTouch(td: TouchDpad) {
  let x = 0
  let z = 0
  td.pointers.forEach((v) => {
    x += v.x
    z += v.z
  })
  td.x = clamp(x, -1, 1)
  td.z = clamp(z, -1, 1)
}

/* ------------------------------------------------------------------ */
/*  House (preserved from original)                                   */
/* ------------------------------------------------------------------ */
function Block({ position, color, scale = [1, 1, 1] }: {
  position: [number, number, number]; color: string; scale?: [number, number, number]
}) {
  return <mesh position={position} scale={scale} castShadow receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial color={color} roughness={1} />
  </mesh>
}

function House() {
  const blocks = useMemo(() => {
    const out: { p: [number, number, number]; c: string }[] = []
    for (let x = 0; x < 5; x++) for (let y = 0; y < 3; y++) {
      if (!(x === 2 && y === 1)) out.push({ p: [x - 2.5, y + 0.55, -7], c: y === 0 ? '#8b623e' : '#d6bd8c' })
    }
    for (let x = 0; x < 5; x++) {
      out.push({ p: [x - 2.5, 3.15, -7], c: '#75452e' })
      out.push({ p: [x - 2.5, 3.65, -7], c: '#5f3929' })
    }
    return out
  }, [])

  // Anchor house to terrain height
  const houseY = useMemo(() => {
    const h = terrainHeight(5, -7)
    return isNaN(h) ? 0 : Math.round(h)
  }, [])

  const porchLightRef = useRef<THREE.PointLight>(null)
  const windowLeftMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const windowRightMatRef = useRef<THREE.MeshStandardMaterial>(null)

  useFrame(({ clock }) => {
    const p = getDayNightProgress()
    // Staged sequence: Cottage illuminates at evening (p=0.4 to 0.78)
    const houseP = THREE.MathUtils.clamp((p - 0.4) / 0.38, 0, 1)

    if (porchLightRef.current) {
      const flicker = Math.sin(clock.getElapsedTime() * 5.2) * 0.08
      porchLightRef.current.intensity = THREE.MathUtils.lerp(0.0, 1.7 + flicker, houseP)
      porchLightRef.current.distance = THREE.MathUtils.lerp(4, 9, houseP)
    }

    if (windowLeftMatRef.current && windowRightMatRef.current) {
      const windowColor = houseP > 0.08 ? '#ffc83b' : '#7bc4e3'
      windowLeftMatRef.current.color.set(windowColor)
      windowLeftMatRef.current.emissive.set('#ff9100')
      windowLeftMatRef.current.emissiveIntensity = houseP * 1.5

      windowRightMatRef.current.color.set(windowColor)
      windowRightMatRef.current.emissive.set('#ff9100')
      windowRightMatRef.current.emissiveIntensity = houseP * 1.5
    }
  })

  return <group position={[5, houseY, 0]}>
    {blocks.map((b, i) => <Block key={i} position={b.p} color={b.c} />)}
    <Block position={[0, 1.55, -7.48]} color="#6ca8bf" scale={[0.7, 1.2, 0.08]} />
    <Block position={[0, 0.3, -7.55]} color="#63452e" scale={[1, 0.6, 0.15]} />
    {/* Left Window */}
    <mesh position={[-1.25, 1.4, -7.5]} scale={[0.55, 0.65, 0.08]} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial ref={windowLeftMatRef} color="#7bc4e3" roughness={0.4} />
    </mesh>
    {/* Right Window */}
    <mesh position={[1.25, 1.4, -7.5]} scale={[0.55, 0.65, 0.08]} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial ref={windowRightMatRef} color="#7bc4e3" roughness={0.4} />
    </mesh>
    <Block position={[0, 4.15, -7]} color="#a35d3b" scale={[3.2, 0.55, 2.1]} />
    <Block position={[0, 4.5, -7]} color="#81452f" scale={[2.2, 0.4, 1.6]} />
    {/* Warm interior porch glow */}
    <pointLight ref={porchLightRef} position={[0, 1.6, -7.1]} color="#ffa726" intensity={0} distance={9} />
  </group>
}

/* ------------------------------------------------------------------ */
/*  Merged terrain mesh                                               */
/* ------------------------------------------------------------------ */
function TerrainMesh() {
  const geometry = useMemo(() => {
    const blocks = generateIslandBlocks()
    return buildMergedGeometry(blocks)
  }, [])

  return <mesh geometry={geometry} receiveShadow castShadow>
    <meshStandardMaterial vertexColors roughness={0.95} />
  </mesh>
}

/* ------------------------------------------------------------------ */
/*  Cottage path (preserved, terrain-anchored)                        */
/* ------------------------------------------------------------------ */
function CottagePath() {
  return <group>
    {Array.from({ length: 8 }, (_, i) => {
      const px = i * 0.5 - 0.3 + 5
      const pz = -i * 0.85 - 1
      const h = terrainHeight(px, pz)
      const baseY = isNaN(h) ? 0.42 : Math.round(h) + 0.52
      return <Block key={'p' + i} position={[px, baseY, pz]} color={i % 2 ? '#c5b28a' : '#d5c39a'} scale={[1.1, 0.12, 0.9]} />
    })}
  </group>
}

/* ------------------------------------------------------------------ */
/*  Player (Voxel Character + Controls + Camera Follow)               */
/* ------------------------------------------------------------------ */
const MOVE_SPEED = 4.2
const TOUR_WALK_SPEED = 3.6
const CAMERA_DISTANCE = 8.5
const CAMERA_HEIGHT_OFFSET = 2.0
const CAMERA_FOLLOW_SPEED = 7
const FACING_TURN_SPEED = 12

// Minecraft-inspired jump physics parameters (scaled to 1-block voxel terrain)
const JUMP_VELOCITY = 7.0
const GRAVITY = 22.0
const COYOTE_TIME = 0.12
const JUMP_BUFFER_DURATION = 0.14

/** Cylindrical obstacles (trees + house). */
const OBSTACLES = [
  { x: -5, z: -4, r: 1.25 },
  { x: -6, z: 4, r: 1.25 },
  { x: 6, z: 5, r: 1.25 },
  { x: -2, z: -7, r: 1.15 },
  { x: 3, z: -5, r: 1.15 },
  { x: -7, z: 0, r: 1.15 },
  { x: 7, z: -2, r: 1.15 },
  { x: -4, z: -1, r: 1.15 },
  { x: 5, z: -7, r: 2.2 }, // house
]

function Player({
  keys,
  touch,
  look,
  positionRef,
  isPaused,
  tourTarget,
  isGesturing,
  onTourArrived,
  jumpRequestedRef,
}: {
  keys: React.MutableRefObject<Keys>
  touch: React.MutableRefObject<TouchDpad>
  look: React.MutableRefObject<{ yaw: number; pitch: number }>
  positionRef: React.MutableRefObject<THREE.Vector3>
  isPaused: boolean
  tourTarget: [number, number] | null
  isGesturing: boolean
  onTourArrived?: () => void
  jumpRequestedRef: React.MutableRefObject<boolean>
}) {
  const group = useRef<THREE.Group>(null)
  const walkPhase = useRef(0)
  const facingAngle = useRef(0)

  // Physics & Jump state refs (kept in refs to prevent unnecessary React re-renders)
  const isGroundedRef = useRef(true)
  const velocityYRef = useRef(0)
  const coyoteTimerRef = useRef(0)
  const jumpBufferTimerRef = useRef(0)
  const landingSquashRef = useRef(0)
  const spaceHeldRef = useRef(false)

  const [moving, setMoving] = useState(false)
  const [isJumping, setIsJumping] = useState(false)
  const [clockTime, setClockTime] = useState(0)

  // Pre-allocated vectors for manual movement.
  const _inputDir = useMemo(() => new THREE.Vector3(), [])
  const _camForward = useMemo(() => new THREE.Vector3(), [])
  const _camRight = useMemo(() => new THREE.Vector3(), [])
  const _moveDir = useMemo(() => new THREE.Vector3(), [])
  const _camTarget = useMemo(() => new THREE.Vector3(), [])
  const _camDesired = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ camera, clock }, delta) => {
    if (!group.current) return
    const dt = Math.min(delta, 0.05)
    const t = clock.getElapsedTime()
    setClockTime(t)
    const cur = group.current.position

    let currentlyMoving = false

    /* --- Mode A: Guided Tour Automatic Movement ----------------------- */
    if (tourTarget && !isPaused) {
      isGroundedRef.current = true
      velocityYRef.current = 0
      coyoteTimerRef.current = 0
      jumpRequestedRef.current = false
      jumpBufferTimerRef.current = 0
      landingSquashRef.current = 0

      const tx = tourTarget[0]
      const tz = tourTarget[1]
      const dx = tx - cur.x
      const dz = tz - cur.z
      const dist = Math.hypot(dx, dz)

      if (dist > 0.35) {
        currentlyMoving = true
        const step = Math.min(dist, dt * TOUR_WALK_SPEED)
        const nextX = cur.x + (dx / dist) * step
        const nextZ = cur.z + (dz / dist) * step

        // Verify terrain & obstacle
        const wh = walkableHeight(nextX, nextZ)
        if (wh !== null) {
          cur.x = nextX
          cur.z = nextZ
        } else {
          cur.x += (dx / dist) * step * 0.8
          cur.z += (dz / dist) * step * 0.8
        }

        const targetAngle = Math.atan2(dx, dz)
        facingAngle.current = lerpAngle(facingAngle.current, targetAngle, 1 - Math.exp(-FACING_TURN_SPEED * dt))
        group.current.rotation.y = facingAngle.current
        walkPhase.current += dt * 8

        // Smooth camera follow orientation
        look.current.yaw = lerpAngle(look.current.yaw, targetAngle + Math.PI, 1 - Math.exp(-2.2 * dt))
      } else {
        // Arrived at tour destination
        walkPhase.current = 0
        currentlyMoving = false
        if (onTourArrived) onTourArrived()
      }

      // Smoothly track ground surface on tour path
      const currentH = walkableHeight(cur.x, cur.z)
      const surfaceY = currentH !== null ? Math.round(currentH) + 0.92 : 0.42
      cur.y += (surfaceY - cur.y) * Math.min(1, dt * 14)
    }
    /* --- Mode B: Manual Free Exploration ----------------------------- */
    else {
      // 1. Jump Buffer countdown
      if (jumpBufferTimerRef.current > 0) {
        jumpBufferTimerRef.current -= dt
        if (jumpBufferTimerRef.current <= 0) {
          jumpRequestedRef.current = false
        }
      }

      // 2. Spacebar fresh press detection
      const k = keys.current
      const spacePressed = !isPaused && Boolean(k.Space || k.Spacebar)
      const isFreshSpace = spacePressed && !spaceHeldRef.current
      spaceHeldRef.current = spacePressed

      if (isFreshSpace) {
        jumpRequestedRef.current = true
        jumpBufferTimerRef.current = JUMP_BUFFER_DURATION
      }

      // 3. Trigger Jump if grounded or within coyote time
      const wantsJump = !isPaused && (jumpRequestedRef.current || jumpBufferTimerRef.current > 0)
      const canJump = isGroundedRef.current || coyoteTimerRef.current > 0

      if (wantsJump && canJump) {
        velocityYRef.current = JUMP_VELOCITY
        isGroundedRef.current = false
        coyoteTimerRef.current = 0
        jumpRequestedRef.current = false
        jumpBufferTimerRef.current = 0
        soundSystem.playJump()
      }

      // 4. WASD & Mobile Touch Movement
      const fwd = isPaused ? 0 : (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + touch.current.z
      const side = isPaused ? 0 : (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + touch.current.x
      _inputDir.set(side, 0, fwd)
      const hasInput = !isPaused && _inputDir.lengthSq() > 0.01

      if (hasInput) {
        _inputDir.normalize()
        const yaw = look.current.yaw
        _camForward.set(-Math.sin(yaw), 0, -Math.cos(yaw))
        _camRight.set(Math.cos(yaw), 0, -Math.sin(yaw))
        _moveDir
          .copy(_camForward).multiplyScalar(_inputDir.z)
          .addScaledVector(_camRight, _inputDir.x)

        if (_moveDir.lengthSq() > 0.001) {
          _moveDir.normalize()
          currentlyMoving = true
          const step = dt * MOVE_SPEED

          const nextX = cur.x + _moveDir.x * step
          const nextZ = cur.z + _moveDir.z * step

          // Check terrain boundary, ledge height, and obstacle collisions
          const wh = walkableHeight(nextX, nextZ)
          if (wh !== null) {
            const nextGroundY = Math.round(wh) + 0.92
            // Block forward step if obstacle exists or ground is too high to step over without jumping
            const isTooHigh = nextGroundY > cur.y + 0.55
            const blockedFull = isTooHigh || OBSTACLES.some(o => Math.hypot(nextX - o.x, nextZ - o.z) < o.r)

            if (!blockedFull) {
              cur.x = nextX
              cur.z = nextZ
            } else {
              // Sliding along X axis
              const whX = walkableHeight(nextX, cur.z)
              const tooHighX = whX !== null && (Math.round(whX) + 0.92 > cur.y + 0.55)
              const blockedX = whX === null || tooHighX || OBSTACLES.some(o => Math.hypot(nextX - o.x, cur.z - o.z) < o.r)

              // Sliding along Z axis
              const whZ = walkableHeight(cur.x, nextZ)
              const tooHighZ = whZ !== null && (Math.round(whZ) + 0.92 > cur.y + 0.55)
              const blockedZ = whZ === null || tooHighZ || OBSTACLES.some(o => Math.hypot(cur.x - o.x, nextZ - o.z) < o.r)

              if (!blockedX) cur.x = nextX
              if (!blockedZ) cur.z = nextZ
            }
          }

          const targetAngle = Math.atan2(_moveDir.x, _moveDir.z)
          facingAngle.current = lerpAngle(facingAngle.current, targetAngle, 1 - Math.exp(-FACING_TURN_SPEED * dt))
          group.current.rotation.y = facingAngle.current
          walkPhase.current += dt * 8
        }
      } else {
        walkPhase.current = 0
      }

      // 5. Airborne Physics vs Grounded Surface Physics
      if (!isGroundedRef.current) {
        coyoteTimerRef.current = Math.max(0, coyoteTimerRef.current - dt)
        velocityYRef.current -= GRAVITY * dt
        velocityYRef.current = Math.max(-18, velocityYRef.current)
        cur.y += velocityYRef.current * dt

        const currentH = walkableHeight(cur.x, cur.z)
        const groundY = currentH !== null ? Math.round(currentH) + 0.92 : 0.42

        if (cur.y <= groundY) {
          // Touchdown on ground
          cur.y = groundY
          const impactSpeed = velocityYRef.current
          velocityYRef.current = 0
          isGroundedRef.current = true
          coyoteTimerRef.current = COYOTE_TIME

          if (impactSpeed < -2.2) {
            soundSystem.playLanding()
            landingSquashRef.current = Math.min(0.2, Math.abs(impactSpeed) * 0.02)
          }
        }
      } else {
        // Grounded
        const currentH = walkableHeight(cur.x, cur.z)
        const groundY = currentH !== null ? Math.round(currentH) + 0.92 : 0.42

        if (cur.y > groundY + 0.35) {
          // Stepped off a ledge into air
          isGroundedRef.current = false
          velocityYRef.current = 0
          coyoteTimerRef.current = COYOTE_TIME
        } else {
          const stepBob = currentlyMoving ? Math.abs(Math.sin(walkPhase.current * 1.1)) * 0.025 : 0
          const targetY = groundY + stepBob
          cur.y += (targetY - cur.y) * Math.min(1, dt * 16)
          coyoteTimerRef.current = COYOTE_TIME
        }
      }
    }

    if (moving !== currentlyMoving) setMoving(currentlyMoving)

    // Trigger footstep sound (only while walking on the ground)
    if (currentlyMoving && isGroundedRef.current && !isPaused) {
      soundSystem.playFootstep()
    }

    // Decay landing squash smoothly
    if (landingSquashRef.current > 0.001) {
      landingSquashRef.current -= landingSquashRef.current * Math.min(1, dt * 14)
    } else {
      landingSquashRef.current = 0
    }

    const jumpingState = !isGroundedRef.current
    if (jumpingState !== isJumping) {
      setIsJumping(jumpingState)
    }

    /* --- Third-person camera ----------------------------------------- */
    const yaw = look.current.yaw
    const pitch = look.current.pitch
    _camTarget.set(group.current.position.x, group.current.position.y + 0.75, group.current.position.z)
    _camDesired.set(
      _camTarget.x + Math.sin(yaw) * Math.cos(pitch) * CAMERA_DISTANCE,
      _camTarget.y + CAMERA_HEIGHT_OFFSET + Math.sin(pitch) * CAMERA_DISTANCE,
      _camTarget.z + Math.cos(yaw) * Math.cos(pitch) * CAMERA_DISTANCE,
    )
    const followT = 1 - Math.exp(-CAMERA_FOLLOW_SPEED * dt)
    camera.position.lerp(_camDesired, followT)
    camera.lookAt(_camTarget)

    positionRef.current.copy(group.current.position)
  })

  return (
    <group ref={group} position={[0, 1.6, 3]}>
      <VoxelCharacter
        isMoving={moving}
        isGesturing={isGesturing}
        isJumping={isJumping}
        landingSquash={landingSquashRef.current}
        walkPhase={walkPhase.current}
        clockTime={clockTime}
      />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/*  Island (merged terrain + environment decorations)                 */
/* ------------------------------------------------------------------ */
function Island() {
  return <group>
    <TerrainMesh />
    <House />
    <CottagePath />

    {/* Trees placed at safe interior positions */}
    <VoxelTree x={-5} z={-4} variant={0} />
    <VoxelTree x={-6} z={4} variant={1} />
    <VoxelTree x={6} z={5} variant={2} />
    <VoxelTree x={-2} z={-7} variant={3} />
    <VoxelTree x={3} z={-5} variant={0} />
    <VoxelTree x={-7} z={0} variant={2} />
    <VoxelTree x={7} z={-2} variant={1} />
    <VoxelTree x={-4} z={-1} variant={3} />

    {/* Decorative elements */}
    <FlowerPatches />
    <GrassTufts />
    <Rocks />
    <Lantern x={-3} z={-2} />
    <Lantern x={2} z={-1} />
    <Lantern x={0} z={4} />
    <Lantern x={4} z={-4} />

    {/* Water features */}
    <StreamPond x={-3} z={2} />
    <Waterfall x={-8} z={-1} />

    {/* Atmospheric effects */}
    <FloatingClouds />
    <EdgeMist />

    {/* Portfolio zone markers matching ZONES_CONFIG coordinates */}
    {ZONES_CONFIG.map(zone => (
      <PortfolioMarker key={zone.key} x={zone.x} z={zone.z} zone={zone.key} label={zone.label} />
    ))}
  </group>
}

/* ------------------------------------------------------------------ */
/*  World                                                             */
/* ------------------------------------------------------------------ */
function World({
  keys,
  touch,
  look,
  positionRef,
  isPaused,
  tourTarget,
  isGesturing,
  onTourArrived,
  jumpRequestedRef,
  isNight,
}: {
  keys: React.MutableRefObject<Keys>
  touch: React.MutableRefObject<TouchDpad>
  look: React.MutableRefObject<{ yaw: number; pitch: number }>
  positionRef: React.MutableRefObject<THREE.Vector3>
  isPaused: boolean
  tourTarget: [number, number] | null
  isGesturing: boolean
  onTourArrived?: () => void
  jumpRequestedRef: React.MutableRefObject<boolean>
  isNight: boolean
}) {
  return <>
    <DayNightController isNight={isNight} />
    <Island />
    <Player
      keys={keys}
      touch={touch}
      look={look}
      positionRef={positionRef}
      isPaused={isPaused}
      tourTarget={tourTarget}
      isGesturing={isGesturing}
      onTourArrived={onTourArrived}
      jumpRequestedRef={jumpRequestedRef}
    />
  </>
}

/* ------------------------------------------------------------------ */
/*  HUD & Proximity Interaction UI                                    */
/* ------------------------------------------------------------------ */
function HUD({
  positionRef,
  nearHouseRef,
  activeZone,
  nearZone,
  isTourActive,
  isMuted,
  isNight,
  siteSettings,
  onOpenZone,
  onToggleTour,
  onToggleAudio,
  onToggleTheme,
}: {
  positionRef: React.MutableRefObject<THREE.Vector3>
  nearHouseRef: React.MutableRefObject<boolean>
  activeZone: PortfolioZoneKey | null
  nearZone: PortfolioZoneConfig | null
  isTourActive: boolean
  isMuted: boolean
  isNight: boolean
  siteSettings?: Record<string, string>
  onOpenZone: (zone: PortfolioZoneKey) => void
  onToggleTour: () => void
  onToggleAudio: () => void
  onToggleTheme: () => void
}) {
  const [pos, setPos] = useState({ x: 0, z: 3 })
  const [nearHouse, setNearHouse] = useState(false)
  const [showHelp, setShowHelp] = useState(false)

  const brandMark = siteSettings?.brand_mark || 'V'
  const siteEyebrow = siteSettings?.site_eyebrow || 'A WORLD BUILT BY'
  const siteTitle = siteSettings?.site_title || 'YOUR NAME.'
  const worldLabel = siteSettings?.world_label || 'THE FLOATING ISLAND'

  useEffect(() => {
    let raf: number
    let last = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - last < 250) return
      last = now
      const p = positionRef.current
      setPos(prev => {
        if (Math.abs(prev.x - p.x) < 0.4 && Math.abs(prev.z - p.z) < 0.4) return prev
        return { x: p.x, z: p.z }
      })
      const near = Math.abs(p.x - 5) < 3 && Math.abs(p.z + 7) < 3
      nearHouseRef.current = near
      setNearHouse(near)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [positionRef, nearHouseRef])

  return <>
    <header className="topbar">
      <div className="brand-mark">{brandMark}</div>
      <div>
        <div className="eyebrow">{siteEyebrow}</div>
        <h1>{siteTitle}</h1>
      </div>
      <button className="help-button" onClick={() => setShowHelp(v => !v)}>
        Controls
      </button>
      <button
        type="button"
        className={`tour-toggle-button ${isTourActive ? 'active' : ''}`}
        onClick={onToggleTour}
        title={isTourActive ? 'Exit guided tour' : 'Start guided walking tour'}
      >
        {isTourActive ? 'Exit Tour ✕' : 'Tour ✦'}
      </button>
      <button
        type="button"
        className={`audio-toggle-button ${!isMuted ? 'unmuted' : ''}`}
        onClick={onToggleAudio}
        aria-label={isMuted ? 'Unmute sound effects and music' : 'Mute sound effects'}
        title={isMuted ? 'Unmute audio' : 'Mute audio'}
      >
        {isMuted ? '🔇' : '🔊'}
      </button>
      <button
        type="button"
        className={`theme-toggle-button ${isNight ? 'night' : 'day'}`}
        onClick={onToggleTheme}
        aria-label={isNight ? 'Current mode: Night. Click to switch to Day mode' : 'Current mode: Day. Click to switch to Night mode'}
        aria-pressed={isNight}
        title={isNight ? 'Switch to Day mode' : 'Switch to Night mode'}
      >
        <span className="theme-toggle-track">
          <span className="theme-toggle-thumb">
            <span className="theme-toggle-icon" aria-hidden="true">{isNight ? '🌙' : '☀️'}</span>
          </span>
        </span>
        <span className="theme-toggle-label">{isNight ? 'Night' : 'Day'}</span>
      </button>
    </header>

    <div className="world-label">
      <span className="status-dot" /> {worldLabel} <span className="coords">X {pos.x.toFixed(0)} · Z {pos.z.toFixed(0)}</span>
    </div>

    {showHelp && !activeZone && (
      <aside className="help-card">
        <button className="close" onClick={() => setShowHelp(false)} aria-label="Close controls">×</button>
        <div className="eyebrow">HOW TO EXPLORE</div>
        <p><b>W A S D</b> or arrow keys to move</p>
        <p><b>Spacebar</b> to jump (or mobile JUMP button)</p>
        <p><b>Click + drag</b> to rotate the camera</p>
        <p><b>Walk around</b> trees and the cottage</p>
        <p><b>E</b> to interact with zone beacons</p>
        <div style={{ marginTop: '12px' }}>
          <button
            type="button"
            className="tour-btn next"
            style={{ width: '100%' }}
            onClick={() => { setShowHelp(false); onToggleTour() }}
          >
            {isTourActive ? 'Exit Guided Tour' : 'Start Guided Tour ✦'}
          </button>
        </div>
        <small>Mobile: drag the world to look around; use the directional pad to move; tap JUMP to leap. Tap on any zone prompt to open it.</small>
        <div style={{ marginTop: '12px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '8px', textAlign: 'center' }}>
          <a
            href="/iamadmin"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'rgba(255,255,255,0.6)', fontSize: '11px', textDecoration: 'none' }}
          >
            🔒 Portfolio Admin CMS · /iamadmin ↗
          </a>
        </div>
      </aside>
    )}

    {nearHouse && !activeZone && !isTourActive && (
      <aside className="dialogue-card">
        <div className="eyebrow">ISLAND GUIDE · COTTAGE</div>
        <h2>Welcome to the Island!</h2>
        <p>Explore the 5 floating beacons around the island to inspect About Me, Projects Lab, Achievement Hall, Skills Tower, and Contact Portal.</p>
        <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
          <button onClick={() => onOpenZone('about')}>About Me</button>
          <button onClick={() => onOpenZone('projects')}>Projects Lab</button>
          <button onClick={() => setNearHouse(false)} style={{ background: '#365947' }}>Dismiss</button>
        </div>
      </aside>
    )}

    {nearZone && !nearHouse && !activeZone && !isTourActive && (
      <button
        type="button"
        className="zone-indicator"
        onClick={() => onOpenZone(nearZone.key)}
        aria-label={`Open ${nearZone.label}`}
      >
        <div className="zone-eyebrow">APPROACHING ZONE</div>
        <div className="zone-name">
          <span className="zone-badge-icon">{nearZone.icon}</span> {nearZone.label}
        </div>
        <div className="zone-hint">
          Press <kbd>E</kbd> or <b>Tap to Open</b>
        </div>
      </button>
    )}
  </>
}

/* ------------------------------------------------------------------ */
/*  App root                                                          */
/* ------------------------------------------------------------------ */
export default function App() {
  const keys = useRef<Keys>({})
  const touch = useRef<TouchDpad>(makeTouchDpad())
  const look = useRef({ yaw: 0, pitch: 0.12 })
  const drag = useRef<{ x: number; y: number; pointerId: number | null }>({ x: 0, y: 0, pointerId: null })
  const positionRef = useRef(new THREE.Vector3(0, 1.6, 3))
  const nearHouseRef = useRef(false)
  const jumpRequestedRef = useRef(false)

  // Hardware capability check
  const [hasWebGL] = useState(() => isWebGLSupported())

  // Path routing check for admin panel at /iamadmin
  const [isAdminPath, setIsAdminPath] = useState(() => {
    return typeof window !== 'undefined' && window.location.pathname.startsWith('/iamadmin')
  })

  useEffect(() => {
    const handleLocationChange = () => {
      setIsAdminPath(window.location.pathname.startsWith('/iamadmin'))
    }
    window.addEventListener('popstate', handleLocationChange)
    return () => window.removeEventListener('popstate', handleLocationChange)
  }, [])

  // Dynamic portfolio data fetched outside 3D render loop with fallback
  const [portfolioData, setPortfolioData] = useState<PublicPortfolioData | null>(null)

  useEffect(() => {
    let isMounted = true
    fetchPublicPortfolioData()
      .then(data => {
        if (isMounted) setPortfolioData(data)
      })
      .catch(err => {
        console.warn('Portfolio public data load fallback:', err)
      })
    return () => {
      isMounted = false
    }
  }, [])

  // Welcome overlay state (persisted per session)
  const [showWelcome, setShowWelcome] = useState(() => {
    return typeof window !== 'undefined' && sessionStorage.getItem('voxel_welcome_dismissed') !== 'true'
  })

  // Audio system state
  const [isMuted, setIsMuted] = useState(() => soundSystem.getMuted())

  // Day / Night Environment Mode (persisted in localStorage, default 'day')
  const [isNight, setIsNight] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('portfolio_theme')
      if (saved !== null) {
        return saved === 'night'
      }
    }
    return false
  })

  const handleToggleTheme = useCallback(() => {
    setIsNight(prev => {
      const next = !prev
      if (typeof window !== 'undefined') {
        localStorage.setItem('portfolio_theme', next ? 'night' : 'day')
      }
      soundSystem.playClick()
      return next
    })
  }, [])

  // Guided Tour State
  const [isTourActive, setIsTourActive] = useState(false)
  const [tourStep, setTourStep] = useState(0)
  const [isTraveling, setIsTraveling] = useState(false)
  const [isGesturing, setIsGesturing] = useState(false)

  // If path is /iamadmin, render the secure Admin Dashboard directly (no 3D world overhead)
  if (isAdminPath) {
    return (
      <Suspense fallback={
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          background: '#0d0d0c',
          color: '#d4af37',
          fontFamily: 'system-ui, sans-serif'
        }}>
          <p>Loading Admin Dashboard...</p>
        </div>
      }>
        <AdminDashboard />
      </Suspense>
    )
  }

  // Modal State
  const [activeZone, setActiveZone] = useState<PortfolioZoneKey | null>(null)
  const activeZoneRef = useRef<PortfolioZoneKey | null>(null)
  activeZoneRef.current = activeZone

  // Nearest Zone State
  const [nearZone, setNearZone] = useState<PortfolioZoneConfig | null>(null)
  const nearZoneRef = useRef<PortfolioZoneConfig | null>(null)
  nearZoneRef.current = nearZone

  // Distance tracking loop for proximity beacon detection (only in free explore)
  useEffect(() => {
    let raf: number
    let last = 0
    const checkProximity = (now: number) => {
      raf = requestAnimationFrame(checkProximity)
      if (now - last < 150) return
      last = now

      const p = positionRef.current
      let closest: PortfolioZoneConfig | null = null
      let minDist = 2.6
      for (const zone of ZONES_CONFIG) {
        const dist = Math.hypot(p.x - zone.x, p.z - zone.z)
        if (dist < minDist) {
          closest = zone
          minDist = dist
        }
      }

      if (closest?.key !== nearZoneRef.current?.key) {
        if (closest && !nearZoneRef.current && !isTourActive) {
          soundSystem.playBeaconChime()
        }
        nearZoneRef.current = closest
        setNearZone(closest)
      }
    }
    raf = requestAnimationFrame(checkProximity)
    return () => cancelAnimationFrame(raf)
  }, [isTourActive])

  // Clean up sound system resources on component unmount
  useEffect(() => {
    return () => {
      soundSystem.dispose()
    }
  }, [])

  /* --- Tour Management ---------------------------------------------- */
  const currentTourStop: TourStop | undefined = TOUR_STOPS[tourStep]

  const handleStartTour = useCallback(() => {
    setShowWelcome(false)
    sessionStorage.setItem('voxel_welcome_dismissed', 'true')
    soundSystem.ensureContext()
    soundSystem.playTourTransition()
    setActiveZone(null)
    setTourStep(0)
    setIsTourActive(true)
    setIsTraveling(true)
    setIsGesturing(false)
  }, [])

  const handleExploreFreely = useCallback(() => {
    setShowWelcome(false)
    sessionStorage.setItem('voxel_welcome_dismissed', 'true')
    soundSystem.ensureContext()
    soundSystem.playClick()
    setIsTourActive(false)
    setIsTraveling(false)
    setIsGesturing(false)
  }, [])

  const handleTourNext = useCallback(() => {
    soundSystem.playTourTransition()
    if (tourStep < TOUR_STOPS.length - 1) {
      setTourStep(s => s + 1)
      setIsTraveling(true)
      setIsGesturing(false)
    } else {
      // Completed Tour
      setIsTourActive(false)
      setIsTraveling(false)
      setIsGesturing(false)
    }
  }, [tourStep])

  const handleTourSkip = useCallback(() => {
    soundSystem.playClick()
    if (tourStep < TOUR_STOPS.length - 1) {
      setTourStep(s => s + 1)
      setIsTraveling(true)
      setIsGesturing(false)
    }
  }, [tourStep])

  const handleTourExit = useCallback(() => {
    soundSystem.playClick()
    setIsTourActive(false)
    setIsTraveling(false)
    setIsGesturing(false)
  }, [])

  const handleTourArrived = useCallback(() => {
    soundSystem.playTourTransition()
    setIsTraveling(false)
    setIsGesturing(true)
  }, [])

  const handleToggleTour = useCallback(() => {
    if (isTourActive) {
      handleTourExit()
    } else {
      handleStartTour()
    }
  }, [isTourActive, handleTourExit, handleStartTour])

  /* --- Audio Toggle ------------------------------------------------- */
  const handleToggleAudio = useCallback(() => {
    const muted = soundSystem.toggleMute()
    setIsMuted(muted)
    if (!muted) {
      soundSystem.playClick()
    }
  }, [])

  /* --- Zone Modal Management ---------------------------------------- */
  const handleOpenZone = useCallback((zoneKey: PortfolioZoneKey) => {
    soundSystem.playClick()
    setActiveZone(zoneKey)
    for (const code in keys.current) keys.current[code] = false
    touch.current.pointers.clear()
    touch.current.x = 0
    touch.current.z = 0
  }, [])

  const handleCloseZone = useCallback(() => {
    soundSystem.playClick()
    setActiveZone(null)
    for (const code in keys.current) keys.current[code] = false
    touch.current.pointers.clear()
    touch.current.x = 0
    touch.current.z = 0
  }, [])

  /* --- Keyboard input ----------------------------------------------- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (activeZoneRef.current) return
      if (isTypingActive()) return

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault()
      }

      // Spacebar jump trigger (prevent page scroll, queue jump if grounded)
      if (e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault()
        if (!isTourActive) {
          jumpRequestedRef.current = true
        }
      }

      // 'E' key opens nearest zone if available and not currently in tour walking
      if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') {
        if (nearZoneRef.current && !isTourActive) {
          e.preventDefault()
          handleOpenZone(nearZoneRef.current.key)
          return
        }
      }

      keys.current[e.code] = true
    }

    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false
    }

    const blur = () => {
      for (const code in keys.current) keys.current[code] = false
      touch.current.pointers.clear()
      touch.current.x = 0
      touch.current.z = 0
      jumpRequestedRef.current = false
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        blur()
      }
    }

    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [handleOpenZone, isTourActive])

  /* --- Touch d-pad (multi-touch safe) ------------------------------- */
  const dpadDown = useCallback((x: number, z: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (activeZoneRef.current || isTourActive) return
    e.preventDefault()
    e.stopPropagation()
    const td = touch.current
    td.pointers.set(e.pointerId, { x, z })
    recalcTouch(td)
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }, [isTourActive])

  const dpadEnd = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const td = touch.current
    td.pointers.delete(e.pointerId)
    recalcTouch(td)
  }, [])

  /* --- Mobile Jump Button Handler (Touch-safe) ---------------------- */
  const handleMobileJump = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (activeZoneRef.current || isTourActive) return
    e.preventDefault()
    e.stopPropagation()
    jumpRequestedRef.current = true
  }, [isTourActive])

  /* --- Camera drag -------------------------------------------------- */
  const onLookDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (activeZoneRef.current) return
    if ((e.target as HTMLElement).closest('button, aside, header, .zone-indicator, .portfolio-modal-overlay, .welcome-overlay, .tour-card')) return
    if (drag.current.pointerId !== null) return
    drag.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId }
    e.currentTarget.setPointerCapture(e.pointerId)
  }, [])

  const onLookMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (activeZoneRef.current) return
    if (drag.current.pointerId !== e.pointerId) return
    const dx = e.clientX - drag.current.x
    const dy = e.clientY - drag.current.y
    look.current.yaw -= dx * 0.006
    look.current.pitch = clamp(look.current.pitch - dy * 0.004, -0.25, 0.65)
    drag.current.x = e.clientX
    drag.current.y = e.clientY
  }, [])

  const onLookEnd = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current.pointerId !== e.pointerId) return
    drag.current.pointerId = null
  }, [])

  // WebGL unavailable fallback display
  if (!hasWebGL) {
    return (
      <main className="webgl-fallback">
        <div className="webgl-fallback-card">
          <h2>The Voxel Portfolio</h2>
          <p>
            WebGL hardware acceleration is unavailable in your browser environment. You can still explore and inspect all portfolio sections directly below:
          </p>
          <div className="webgl-fallback-grid">
            <button type="button" className="webgl-fallback-btn" onClick={() => handleOpenZone('about')}>
              👤 About Me
            </button>
            <button type="button" className="webgl-fallback-btn" onClick={() => handleOpenZone('projects')}>
              ⚡ Projects Lab
            </button>
            <button type="button" className="webgl-fallback-btn" onClick={() => handleOpenZone('achievements')}>
              🏆 Achievement Hall
            </button>
            <button type="button" className="webgl-fallback-btn" onClick={() => handleOpenZone('skills')}>
              ✦ Skills Tower
            </button>
            <button type="button" className="webgl-fallback-btn" onClick={() => handleOpenZone('contact')}>
              ✉ Contact Portal
            </button>
          </div>
        </div>
        <Suspense fallback={null}>
          <PortfolioModal
            activeZone={activeZone}
            onClose={handleCloseZone}
            onSwitchZone={handleOpenZone}
            portfolioData={portfolioData}
          />
        </Suspense>
      </main>
    )
  }

  // Determine current destination for guided tour auto-walk
  const tourTarget = isTourActive && isTraveling && currentTourStop ? currentTourStop.standPosition : null

  return (
    <main className={`app-shell ${isNight ? 'theme-night' : 'theme-day'}`}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 5, 12], fov: 55 }}
        gl={{ antialias: false, powerPreference: 'low-power' }}
      >
        <Suspense fallback={null}>
          <World
            keys={keys}
            touch={touch}
            look={look}
            positionRef={positionRef}
            isPaused={Boolean(activeZone) || showWelcome}
            tourTarget={tourTarget}
            isGesturing={isGesturing}
            onTourArrived={handleTourArrived}
            jumpRequestedRef={jumpRequestedRef}
            isNight={isNight}
          />
        </Suspense>
      </Canvas>

      <div
        className="look-layer"
        aria-label="Drag to rotate the camera"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookEnd}
        onPointerCancel={onLookEnd}
      />

      <HUD
        positionRef={positionRef}
        nearHouseRef={nearHouseRef}
        activeZone={activeZone}
        nearZone={nearZone}
        isTourActive={isTourActive}
        isMuted={isMuted}
        isNight={isNight}
        siteSettings={portfolioData?.siteSettings}
        onOpenZone={handleOpenZone}
        onToggleTour={handleToggleTour}
        onToggleAudio={handleToggleAudio}
        onToggleTheme={handleToggleTheme}
      />

      {/* Showcase Status HUD (Pixel Hearts & Drumsticks) */}
      <ShowcaseHUD
        isTourActive={isTourActive}
        activeZone={activeZone}
        showWelcome={showWelcome}
      />

      {/* Guided Tour Dialogue Card */}
      {isTourActive && currentTourStop && !activeZone && !showWelcome && (
        <TourDialogue
          currentStop={currentTourStop}
          isTraveling={isTraveling}
          onNext={handleTourNext}
          onSkip={handleTourSkip}
          onExit={handleTourExit}
          onOpenDetails={() => handleOpenZone(currentTourStop.id)}
        />
      )}

      {/* Touch Movement & Jump Controls for Mobile (Free Exploration Only) */}
      {!activeZone && !isTourActive && !showWelcome && (
        <>
          <div className="mobile-controls" aria-label="Touch movement controls">
            <button onPointerDown={dpadDown(-1, 0)} onPointerUp={dpadEnd} onPointerCancel={dpadEnd} aria-label="Move left">←</button>
            <div className="vertical-controls">
              <button onPointerDown={dpadDown(0, 1)} onPointerUp={dpadEnd} onPointerCancel={dpadEnd} aria-label="Move forward">↑</button>
              <button onPointerDown={dpadDown(0, -1)} onPointerUp={dpadEnd} onPointerCancel={dpadEnd} aria-label="Move backward">↓</button>
            </div>
            <button onPointerDown={dpadDown(1, 0)} onPointerUp={dpadEnd} onPointerCancel={dpadEnd} aria-label="Move right">→</button>
          </div>

          <div className="mobile-jump-control" aria-label="Touch jump control">
            <button
              type="button"
              className="mobile-jump-btn"
              onPointerDown={handleMobileJump}
              aria-label="Jump (Spacebar)"
            >
              <span className="mobile-jump-icon">▲</span>
              <span className="mobile-jump-text">JUMP</span>
            </button>
          </div>
        </>
      )}

      <div className="bottom-note">PROTOTYPE 01 <span>·</span> BUILT TO EXPLORE</div>

      {/* Code-split Portfolio Modal */}
      <Suspense fallback={null}>
        <PortfolioModal
          activeZone={activeZone}
          onClose={handleCloseZone}
          onSwitchZone={handleOpenZone}
          portfolioData={portfolioData}
        />
      </Suspense>

      {/* Welcome Experience Overlay (First Load) */}
      <WelcomeOverlay
        isOpen={showWelcome}
        onStartTour={handleStartTour}
        onExploreFreely={handleExploreFreely}
      />
    </main>
  )
}