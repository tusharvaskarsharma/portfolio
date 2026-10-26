import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { islandFactor, terrainHeight } from './terrain'
import { getDayNightProgress } from './components/DayNightController'

/* ------------------------------------------------------------------ */
/*  Simple deterministic hash (same as terrain.ts)                    */
/* ------------------------------------------------------------------ */
function hash(x: number, z: number): number {
  let h = (x * 374761393 + z * 668265263 + 1234567) | 0
  h = ((h ^ (h >> 13)) * 1274126177) | 0
  return ((h ^ (h >> 16)) >>> 0) / 4294967296
}

/* ------------------------------------------------------------------ */
/*  Voxel Tree (improved with more variety)                           */
/* ------------------------------------------------------------------ */
function Block({ position, color, scale = [1, 1, 1] }: {
  position: [number, number, number]; color: string; scale?: [number, number, number]
}) {
  return <mesh position={position} scale={scale} castShadow receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial color={color} roughness={1} />
  </mesh>
}

export function VoxelTree({ x, z, variant }: { x: number; z: number; variant?: number }) {
  const v = variant ?? 0
  const surfaceY = terrainHeight(x, z)
  if (isNaN(surfaceY)) return null
  const baseY = Math.round(surfaceY)
  const trunkH = 1.8 + (v % 3) * 0.4
  const leafSize = 1.6 + (v % 2) * 0.5
  const leafColors = ['#347b45', '#2d8a3e', '#438d4b', '#3a7d42']
  const lc = leafColors[v % leafColors.length]

  return <group position={[x, baseY + 0.5, z]}>
    <Block position={[0, trunkH * 0.5, 0]} color="#795238" scale={[0.35, trunkH, 0.35]} />
    <Block position={[0, trunkH + leafSize * 0.3, 0]} color={lc} scale={[leafSize, leafSize * 0.75, leafSize]} />
    <Block position={[0.2, trunkH + leafSize * 0.7, 0.15]} color="#4a9b55" scale={[leafSize * 0.65, leafSize * 0.55, leafSize * 0.65]} />
    {v % 3 === 0 && <Block position={[-0.3, trunkH - 0.2, 0.2]} color="#286b3b" scale={[leafSize * 0.7, leafSize * 0.5, leafSize * 0.7]} />}
  </group>
}

/* ------------------------------------------------------------------ */
/*  Flower patches (instanced)                                        */
/* ------------------------------------------------------------------ */
const FLOWER_COLORS = [0xee4444, 0xeeee44, 0xffa0d0, 0xffffff, 0xcc88ff, 0xff8844]

export function FlowerPatches() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const count = 60

  const { matrices, colors } = useMemo(() => {
    const m: THREE.Matrix4[] = []
    const c: THREE.Color[] = []
    const mat = new THREE.Matrix4()
    const scale = new THREE.Vector3()

    let placed = 0
    for (let attempt = 0; attempt < 500 && placed < count; attempt++) {
      const fx = (hash(attempt, 0) - 0.5) * 18
      const fz = (hash(0, attempt) - 0.5) * 20 - 1
      const f = islandFactor(fx, fz)
      if (f < 0.2 || f > 0.85) continue
      const h = terrainHeight(fx, fz)
      if (isNaN(h)) continue

      const s = 0.12 + hash(attempt, 99) * 0.12
      scale.set(s, s * (1.5 + hash(attempt, 77) * 1.5), s)
      mat.identity()
      mat.makeTranslation(fx, Math.round(h) + 0.5 + scale.y * 0.5, fz)
      mat.scale(scale)
      m.push(mat.clone())
      c.push(new THREE.Color(FLOWER_COLORS[placed % FLOWER_COLORS.length]))
      placed++
    }
    return { matrices: m, colors: c }
  }, [])

  // Apply instance matrices + colors once.
  useMemo(() => {
    if (!meshRef.current) return
    const mesh = meshRef.current
    for (let i = 0; i < matrices.length; i++) {
      mesh.setMatrixAt(i, matrices[i])
      mesh.setColorAt(i, colors[i])
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  // eslint-disable-next-line
  }, [matrices, colors])

  return <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial roughness={1} />
  </instancedMesh>
}

/* ------------------------------------------------------------------ */
/*  Grass tufts (instanced)                                           */
/* ------------------------------------------------------------------ */
export function GrassTufts() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const count = 100

  const matrices = useMemo(() => {
    const m: THREE.Matrix4[] = []
    const mat = new THREE.Matrix4()
    let placed = 0
    for (let attempt = 0; attempt < 800 && placed < count; attempt++) {
      const gx = (hash(attempt + 200, 33) - 0.5) * 18
      const gz = (hash(33, attempt + 200) - 0.5) * 20 - 1
      const f = islandFactor(gx, gz)
      if (f < 0.15) continue
      const h = terrainHeight(gx, gz)
      if (isNaN(h)) continue
      const s = 0.08 + hash(attempt, 55) * 0.08
      mat.identity()
      mat.makeTranslation(gx, Math.round(h) + 0.5 + s * 1.5, gz)
      mat.scale(new THREE.Vector3(s, s * 3, s))
      m.push(mat.clone())
      placed++
    }
    return m
  }, [])

  useMemo(() => {
    if (!meshRef.current) return
    const c = new THREE.Color()
    for (let i = 0; i < matrices.length; i++) {
      meshRef.current.setMatrixAt(i, matrices[i])
      c.setHSL(0.3 + hash(i, 88) * 0.08, 0.5, 0.35 + hash(i, 99) * 0.15)
      meshRef.current.setColorAt(i, c)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true
  // eslint-disable-next-line
  }, [matrices])

  return <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial roughness={1} />
  </instancedMesh>
}

/* ------------------------------------------------------------------ */
/*  Small rocks (instanced)                                           */
/* ------------------------------------------------------------------ */
export function Rocks() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const count = 30

  const matrices = useMemo(() => {
    const m: THREE.Matrix4[] = []
    const mat = new THREE.Matrix4()
    let placed = 0
    for (let attempt = 0; attempt < 300 && placed < count; attempt++) {
      const rx = (hash(attempt + 500, 77) - 0.5) * 18
      const rz = (hash(77, attempt + 500) - 0.5) * 20 - 1
      const f = islandFactor(rx, rz)
      if (f < 0.1 || f > 0.9) continue
      const h = terrainHeight(rx, rz)
      if (isNaN(h)) continue
      const s = 0.2 + hash(attempt, 123) * 0.3
      mat.identity()
      mat.makeTranslation(rx, Math.round(h) + 0.5, rz)
      mat.scale(new THREE.Vector3(s * (1 + hash(attempt, 1) * 0.5), s * 0.6, s * (1 + hash(attempt, 2) * 0.5)))
      m.push(mat.clone())
      placed++
    }
    return m
  }, [])

  useMemo(() => {
    if (!meshRef.current) return
    const c = new THREE.Color()
    for (let i = 0; i < matrices.length; i++) {
      meshRef.current.setMatrixAt(i, matrices[i])
      c.setHSL(0, 0, 0.4 + hash(i, 44) * 0.2)
      meshRef.current.setColorAt(i, c)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true
  // eslint-disable-next-line
  }, [matrices])

  return <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial roughness={1} />
  </instancedMesh>
}

/* ------------------------------------------------------------------ */
/*  Lantern posts (with dynamic nocturnal warm ignition)              */
/* ------------------------------------------------------------------ */
export function Lantern({ x, z }: { x: number; z: number }) {
  const h = terrainHeight(x, z)
  if (isNaN(h)) return null
  const baseY = Math.round(h) + 0.5

  const lightRef = useRef<THREE.PointLight>(null)
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const glowMatRef = useRef<THREE.MeshBasicMaterial>(null)

  useFrame(({ clock }) => {
    const p = getDayNightProgress()
    // Staged sequence: lanterns ignite first during dusk (p=0.32 to 0.65)
    const lanternP = THREE.MathUtils.clamp((p - 0.32) / 0.33, 0, 1)

    if (lightRef.current) {
      const flicker = Math.sin(clock.getElapsedTime() * 7.5 + x * 4 + z * 3) * 0.08
      lightRef.current.intensity = THREE.MathUtils.lerp(0.2, 1.55 + flicker, lanternP)
      lightRef.current.distance = THREE.MathUtils.lerp(5, 8.5, lanternP)
      lightRef.current.color.set(lanternP > 0.1 ? '#ffb042' : '#ffdb7d')
    }
    if (coreMatRef.current) {
      coreMatRef.current.emissive.set(lanternP > 0.1 ? '#ff9100' : '#ffc44d')
      coreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.1, 1.7, lanternP)
    }
    if (glowMatRef.current) {
      glowMatRef.current.opacity = lanternP * 0.35
    }
  })

  return <group position={[x, baseY, z]}>
    <Block position={[0, 0.8, 0]} color="#6b4930" scale={[0.18, 1.6, 0.18]} />
    {/* Lamp core */}
    <mesh position={[0, 1.65, 0]} scale={[0.38, 0.38, 0.38]} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial ref={coreMatRef} color="#ffdb7d" roughness={0.6} />
    </mesh>
    {/* Soft warm atmospheric halo */}
    <mesh position={[0, 1.65, 0]} scale={[0.55, 0.55, 0.55]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial ref={glowMatRef} color="#ffaa33" transparent opacity={0} depthWrite={false} />
    </mesh>
    <pointLight ref={lightRef} position={[0, 1.65, 0]} color="#ffdb7d" intensity={0.2} distance={5} />
  </group>
}

/* ------------------------------------------------------------------ */
/*  Floating clouds (animated, instanced, day/night color adaptive)   */
/* ------------------------------------------------------------------ */
export function FloatingClouds() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const matRef = useRef<THREE.MeshStandardMaterial>(null)
  const count = 12

  const cloudColors = useMemo(() => ({
    day: new THREE.Color('#ffffff'),
    night: new THREE.Color('#252d42'),
    temp: new THREE.Color(),
  }), [])

  const cloudData = useMemo(() => {
    const data: { ox: number; oy: number; oz: number; speed: number; sx: number; sy: number; sz: number }[] = []
    for (let i = 0; i < count; i++) {
      data.push({
        ox: (hash(i, 300) - 0.5) * 40,
        oy: 10 + hash(i, 301) * 6,
        oz: (hash(i, 302) - 0.5) * 40,
        speed: 0.3 + hash(i, 303) * 0.4,
        sx: 2.5 + hash(i, 304) * 3,
        sy: 0.6 + hash(i, 305) * 0.4,
        sz: 1.5 + hash(i, 306) * 2,
      })
    }
    return data
  }, [])

  const _mat = useMemo(() => new THREE.Matrix4(), [])
  const _pos = useMemo(() => new THREE.Vector3(), [])
  const _scale = useMemo(() => new THREE.Vector3(), [])
  const _quat = useMemo(() => new THREE.Quaternion(), [])

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.getElapsedTime()
    for (let i = 0; i < count; i++) {
      const c = cloudData[i]
      _pos.set(
        c.ox + Math.sin(t * c.speed * 0.2 + i) * 3,
        c.oy + Math.sin(t * 0.15 + i * 2) * 0.5,
        c.oz + t * c.speed * 0.5 % 50 - 25,
      )
      _scale.set(c.sx, c.sy, c.sz)
      _mat.compose(_pos, _quat, _scale)
      meshRef.current.setMatrixAt(i, _mat)
    }
    meshRef.current.instanceMatrix.needsUpdate = true

    // Synchronize cloud color and opacity with day/night progress
    const p = getDayNightProgress()
    if (matRef.current) {
      cloudColors.temp.lerpColors(cloudColors.day, cloudColors.night, p)
      matRef.current.color.copy(cloudColors.temp)
      matRef.current.opacity = THREE.MathUtils.lerp(0.75, 0.42, p)
    }
  })

  return <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial ref={matRef} color="#ffffff" roughness={1} transparent opacity={0.75} />
  </instancedMesh>
}

/* ------------------------------------------------------------------ */
/*  Waterfall / stream particles (instanced, animated)                */
/* ------------------------------------------------------------------ */
export function Waterfall({ x, z }: { x: number; z: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const matRef = useRef<THREE.MeshStandardMaterial>(null)
  const count = 40

  const h = terrainHeight(x, z)
  const baseY = isNaN(h) ? 0 : Math.round(h)

  const waterColors = useMemo(() => ({
    day: new THREE.Color('#7ec8e8'),
    night: new THREE.Color('#386f8c'),
    temp: new THREE.Color(),
  }), [])

  const _mat = useMemo(() => new THREE.Matrix4(), [])
  const _pos = useMemo(() => new THREE.Vector3(), [])
  const _scale = useMemo(() => new THREE.Vector3(), [])
  const _quat = useMemo(() => new THREE.Quaternion(), [])

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.getElapsedTime()
    for (let i = 0; i < count; i++) {
      const phase = (t * 1.5 + i * 0.15) % 3.0
      const fallProgress = phase / 3.0

      _pos.set(
        x + Math.sin(i * 2.3) * 0.3,
        baseY - fallProgress * 8 + 0.5,
        z + Math.cos(i * 1.7) * 0.3 + fallProgress * 0.5,
      )
      const s = 0.15 * (1 - fallProgress * 0.5)
      _scale.set(s, s * 1.5, s)
      _mat.compose(_pos, _quat, _scale)
      meshRef.current.setMatrixAt(i, _mat)
    }
    meshRef.current.instanceMatrix.needsUpdate = true

    const p = getDayNightProgress()
    if (matRef.current) {
      waterColors.temp.lerpColors(waterColors.day, waterColors.night, p)
      matRef.current.color.copy(waterColors.temp)
      matRef.current.opacity = THREE.MathUtils.lerp(0.6, 0.48, p)
    }
  })

  return <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial ref={matRef} color="#7ec8e8" roughness={0.3} transparent opacity={0.6} />
  </instancedMesh>
}

/* ------------------------------------------------------------------ */
/*  Small stream / water surface on the island                        */
/* ------------------------------------------------------------------ */
export function StreamPond({ x, z }: { x: number; z: number }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const matRef = useRef<THREE.MeshStandardMaterial>(null)
  const h = terrainHeight(x, z)
  const baseY = isNaN(h) ? 0 : Math.round(h) + 0.52

  const pondColors = useMemo(() => ({
    day: new THREE.Color('#5ba8c8'),
    night: new THREE.Color('#28556f'),
    temp: new THREE.Color(),
  }), [])

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.position.y = baseY + Math.sin(clock.getElapsedTime() * 0.8) * 0.03
    }
    const p = getDayNightProgress()
    if (matRef.current) {
      pondColors.temp.lerpColors(pondColors.day, pondColors.night, p)
      matRef.current.color.copy(pondColors.temp)
      matRef.current.roughness = THREE.MathUtils.lerp(0.2, 0.12, p)
    }
  })

  return <mesh ref={meshRef} position={[x, baseY, z]} receiveShadow>
    <boxGeometry args={[2.5, 0.08, 3.5]} />
    <meshStandardMaterial ref={matRef} color="#5ba8c8" roughness={0.2} transparent opacity={0.7} metalness={0.3} />
  </mesh>
}

/* ------------------------------------------------------------------ */
/*  Edge mist particles (instanced)                                   */
/* ------------------------------------------------------------------ */
export function EdgeMist() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const matRef = useRef<THREE.MeshStandardMaterial>(null)
  const count = 24

  const mistColors = useMemo(() => ({
    day: new THREE.Color('#c8e4f5'),
    night: new THREE.Color('#192238'),
    temp: new THREE.Color(),
  }), [])

  const mistData = useMemo(() => {
    const data: { ox: number; oz: number; oy: number; speed: number }[] = []
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const radius = 10 + hash(i, 400) * 2
      data.push({
        ox: Math.cos(angle) * radius,
        oz: Math.sin(angle) * radius - 1,
        oy: -2 + hash(i, 401) * 2,
        speed: 0.2 + hash(i, 402) * 0.3,
      })
    }
    return data
  }, [])

  const _mat = useMemo(() => new THREE.Matrix4(), [])
  const _pos = useMemo(() => new THREE.Vector3(), [])
  const _scale = useMemo(() => new THREE.Vector3(), [])
  const _quat = useMemo(() => new THREE.Quaternion(), [])

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.getElapsedTime()
    for (let i = 0; i < count; i++) {
      const d = mistData[i]
      _pos.set(
        d.ox + Math.sin(t * d.speed + i) * 1.5,
        d.oy + Math.sin(t * 0.3 + i * 0.5) * 1,
        d.oz + Math.cos(t * d.speed * 0.7 + i) * 1.5,
      )
      const s = 2 + Math.sin(t * 0.2 + i) * 0.5
      _scale.set(s, s * 0.3, s)
      _mat.compose(_pos, _quat, _scale)
      meshRef.current.setMatrixAt(i, _mat)
    }
    meshRef.current.instanceMatrix.needsUpdate = true

    const p = getDayNightProgress()
    if (matRef.current) {
      mistColors.temp.lerpColors(mistColors.day, mistColors.night, p)
      matRef.current.color.copy(mistColors.temp)
      matRef.current.opacity = THREE.MathUtils.lerp(0.35, 0.22, p)
    }
  })

  return <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial ref={matRef} color="#c8e4f5" roughness={1} transparent opacity={0.35} />
  </instancedMesh>
}

/* ------------------------------------------------------------------ */
/*  Portfolio zone marker                                             */
/* ------------------------------------------------------------------ */
const ZONE_COLORS: Record<string, { primary: string; accent: string; icon: string }> = {
  about:        { primary: '#9f2d55', accent: '#f43f5e', icon: '👤' },
  projects:     { primary: '#2d6a9f', accent: '#4a9fd4', icon: '⚡' },
  achievements: { primary: '#b8860b', accent: '#daa520', icon: '🏆' },
  skills:       { primary: '#5b3a8f', accent: '#8b5fcf', icon: '✦' },
  contact:      { primary: '#2e8b57', accent: '#3cb371', icon: '✉' },
}

export function PortfolioMarker({ x, z, zone, label }: {
  x: number; z: number; zone: string; label: string
}) {
  const meshRef = useRef<THREE.Group>(null)
  const lightRef = useRef<THREE.PointLight>(null)
  const beaconMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const h = terrainHeight(x, z)
  if (isNaN(h)) return null
  const baseY = Math.round(h) + 0.5
  const colors = ZONE_COLORS[zone] ?? ZONE_COLORS.projects

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.position.y = baseY + 2.2 + Math.sin(clock.getElapsedTime() * 1.5 + x) * 0.15
      meshRef.current.rotation.y = clock.getElapsedTime() * 0.5
    }

    const p = getDayNightProgress()
    // Staged sequence: Beacons brighten between p = 0.45 and 0.85
    const beaconP = THREE.MathUtils.clamp((p - 0.45) / 0.4, 0, 1)
    if (lightRef.current) {
      const baseIntensity = zone === 'about' ? 1.5 : 1.2
      lightRef.current.intensity = THREE.MathUtils.lerp(baseIntensity, baseIntensity * 1.6, beaconP)
      lightRef.current.distance = THREE.MathUtils.lerp(8, 11, beaconP)
    }
    if (beaconMatRef.current) {
      beaconMatRef.current.emissive.set(colors.accent)
      beaconMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.1, 1.4, beaconP)
    }
  })

  void label

  return <group position={[x, 0, z]}>
    {/* Ground pedestal */}
    <Block position={[0, baseY, 0]} color={colors.primary} scale={[1.8, 0.25, 1.8]} />
    <Block position={[0, baseY + 0.25, 0]} color={colors.accent} scale={[1.4, 0.12, 1.4]} />
    {/* Floating beacon */}
    <group ref={meshRef} position={[0, baseY + 2.2, 0]}>
      <mesh position={[0, 0, 0]} scale={[0.7, 0.7, 0.7]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial ref={beaconMatRef} color={colors.accent} roughness={0.3} />
      </mesh>
      <Block position={[0, 0, 0]} color={colors.primary} scale={[0.45, 0.45, 0.45]} />
      {zone === 'about' && (
        <Block position={[0, 0, 0]} color="#ffffff" scale={[0.25, 0.25, 0.25]} />
      )}
    </group>
    {/* Light glow */}
    <pointLight ref={lightRef} position={[0, baseY + 2.5, 0]} color={colors.accent} intensity={zone === 'about' ? 1.5 : 1.2} distance={8} />
  </group>
}
