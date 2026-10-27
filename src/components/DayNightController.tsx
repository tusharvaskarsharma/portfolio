import { useRef, useMemo, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

/* ------------------------------------------------------------------ */
/*  Global synchronized transition progress (0.0 = Day, 1.0 = Night)  */
/* ------------------------------------------------------------------ */
let currentProgress = 0

/**
 * Returns current continuous environmental progress (0.0 for full Day, 1.0 for full Night).
 * Accessible inside useFrame for any scene mesh without triggering React re-renders.
 */
export function getDayNightProgress(): number {
  return currentProgress
}

export function setDayNightProgress(val: number): void {
  currentProgress = THREE.MathUtils.clamp(val, 0, 1)
}

/* ------------------------------------------------------------------ */
/*  Procedural soft atmospheric glow textures                         */
/* ------------------------------------------------------------------ */
function createRadialGlowTexture(innerColor: string, outerColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, innerColor)
    gradient.addColorStop(0.35, outerColor)
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 128, 128)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  return texture
}

/* ------------------------------------------------------------------ */
/*  Sky Dome Shaders (Smooth Celestial Horizon Gradient)              */
/* ------------------------------------------------------------------ */
const skyVertexShader = `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const skyFragmentShader = `
  uniform vec3 topColor;
  uniform vec3 bottomColor;
  uniform float exponent;
  varying vec3 vWorldPosition;
  void main() {
    float h = normalize(vWorldPosition).y;
    float factor = max(pow(max(h, 0.0), exponent), 0.0);
    gl_FragColor = vec4(mix(bottomColor, topColor, factor), 1.0);
  }
`

/* ------------------------------------------------------------------ */
/*  DayNightController Component                                      */
/* ------------------------------------------------------------------ */
export interface DayNightControllerProps {
  isNight: boolean
}

export function DayNightController({ isNight }: DayNightControllerProps) {
  const { scene } = useThree()

  // Transition state refs
  const progressRef = useRef(isNight ? 1 : 0)
  currentProgress = progressRef.current

  // Directional Light Refs
  const sunLightRef = useRef<THREE.DirectionalLight>(null)
  const moonLightRef = useRef<THREE.DirectionalLight>(null)
  const fillLightRef = useRef<THREE.DirectionalLight>(null)
  const ambientLightRef = useRef<THREE.AmbientLight>(null)
  const hemiLightRef = useRef<THREE.HemisphereLight>(null)

  // Celestial Bodies Mesh Refs
  const sunGroupRef = useRef<THREE.Group>(null)
  const sunCoreMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const sunHaloMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const sunCoronaMatRef = useRef<THREE.MeshBasicMaterial>(null)

  const moonGroupRef = useRef<THREE.Group>(null)
  const moonCoreMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const moonHaloMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const moonCoronaMatRef = useRef<THREE.MeshBasicMaterial>(null)

  // Stars system
  const starsPointsRef = useRef<THREE.Points>(null)
  const starsMatRef = useRef<THREE.PointsMaterial>(null)

  // Sky dome shader material
  const skyUniforms = useMemo(() => ({
    topColor: { value: new THREE.Color('#3a87e8') },
    bottomColor: { value: new THREE.Color('#c0e2f8') },
    exponent: { value: 0.75 },
  }), [])

  // Corona textures (cached)
  const sunCoronaTexture = useMemo(() => createRadialGlowTexture('rgba(255, 230, 150, 0.7)', 'rgba(255, 160, 50, 0.22)'), [])
  const moonCoronaTexture = useMemo(() => createRadialGlowTexture('rgba(215, 235, 255, 0.65)', 'rgba(130, 175, 245, 0.2)'), [])

  // Helper colors for multi-stage environmental interpolation
  const colors = useMemo(() => ({
    // Sky Zenith (Top of Dome)
    skyTopDay: new THREE.Color('#3888eb'),
    skyTopSunset: new THREE.Color('#46295c'),
    skyTopDusk: new THREE.Color('#1f193d'),
    skyTopNight: new THREE.Color('#0c102b'),

    // Sky Horizon (Bottom of Dome / Fog base)
    skyBottomDay: new THREE.Color('#bce0f8'),
    skyBottomSunset: new THREE.Color('#d95e2e'),
    skyBottomDusk: new THREE.Color('#331d45'),
    skyBottomNight: new THREE.Color('#161d36'),

    // Directional Sunlight
    sunDay: new THREE.Color('#fff5e6'),
    sunSunset: new THREE.Color('#ffa042'),
    sunLateSunset: new THREE.Color('#d84524'),

    // Moonlight
    moonNight: new THREE.Color('#94bcf8'),

    // Ambient Light
    ambientDay: new THREE.Color('#ffeedd'),
    ambientSunset: new THREE.Color('#e07a52'),
    ambientNight: new THREE.Color('#2c3756'),

    // Hemisphere Light
    hemiSkyDay: new THREE.Color('#87ceeb'),
    hemiSkySunset: new THREE.Color('#e68058'),
    hemiSkyNight: new THREE.Color('#31446b'),

    hemiGroundDay: new THREE.Color('#654321'),
    hemiGroundSunset: new THREE.Color('#4a2c1d'),
    hemiGroundNight: new THREE.Color('#171e2e'),

    // Scratch working color instances
    tempTop: new THREE.Color(),
    tempBottom: new THREE.Color(),
    tempSun: new THREE.Color(),
    tempAmbient: new THREE.Color(),
    tempHemiSky: new THREE.Color(),
    tempHemiGround: new THREE.Color(),
  }), [])

  // Procedural Stars Field (380 stars scattered across the celestial sky)
  const starsData = useMemo(() => {
    const count = 380
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const color = new THREE.Color()

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2
      // Distribute in upper hemisphere above the horizon
      const phi = Math.acos(0.06 + Math.random() * 0.94)
      const r = 38 + Math.random() * 22

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = Math.max(2.5, r * Math.cos(phi))
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)

      const tint = Math.random()
      if (tint < 0.65) {
        color.set('#f4f8ff') // silver white
      } else if (tint < 0.85) {
        color.set('#ffe4ad') // warm gold
      } else {
        color.set('#b2dbff') // pale cyan
      }

      colors[i * 3] = color.r
      colors[i * 3 + 1] = color.g
      colors[i * 3 + 2] = color.b
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return geometry
  }, [])

  // Pre-allocated vectors for celestial trajectories
  const sunPos = useMemo(() => new THREE.Vector3(), [])
  const moonPos = useMemo(() => new THREE.Vector3(), [])

  // Initialize fog and background in scene
  useEffect(() => {
    if (!scene.fog) {
      scene.fog = new THREE.Fog(colors.skyBottomDay.getHex(), 24, 55)
    }
    return () => {
      // Clean up procedural textures on unmount
      sunCoronaTexture.dispose()
      moonCoronaTexture.dispose()
      starsData.dispose()
    }
  }, [scene, colors, sunCoronaTexture, moonCoronaTexture, starsData])

  // Continuous frame animation
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.08)
    const target = isNight ? 1 : 0

    // Detect user motion preference (reduce duration to 1s if motion-sensitive)
    const prefersReducedMotion = typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = prefersReducedMotion ? 1.0 : 4.8
    const stepSpeed = 1.0 / duration

    // Smoothly step current progress toward target (allows immediate mid-transition interruption)
    const curP = progressRef.current
    if (Math.abs(curP - target) > 0.0001) {
      const dir = Math.sign(target - curP)
      progressRef.current = THREE.MathUtils.clamp(curP + dir * dt * stepSpeed, 0, 1)
    } else {
      progressRef.current = target
    }
    const p = progressRef.current
    currentProgress = p

    /* ---------------------------------------------------------------- */
    /*  1. Sky Gradient & Fog Interpolation                             */
    /* ---------------------------------------------------------------- */
    if (p < 0.5) {
      // Day (0.0) -> Golden Sunset (0.5)
      const t = p / 0.5
      colors.tempTop.lerpColors(colors.skyTopDay, colors.skyTopSunset, t)
      colors.tempBottom.lerpColors(colors.skyBottomDay, colors.skyBottomSunset, t)
    } else if (p < 0.75) {
      // Sunset (0.5) -> Twilight Dusk (0.75)
      const t = (p - 0.5) / 0.25
      colors.tempTop.lerpColors(colors.skyTopSunset, colors.skyTopDusk, t)
      colors.tempBottom.lerpColors(colors.skyBottomSunset, colors.skyBottomDusk, t)
    } else {
      // Dusk (0.75) -> Deep Midnight (1.0)
      const t = (p - 0.75) / 0.25
      colors.tempTop.lerpColors(colors.skyTopDusk, colors.skyTopNight, t)
      colors.tempBottom.lerpColors(colors.skyBottomDusk, colors.skyBottomNight, t)
    }

    skyUniforms.topColor.value.copy(colors.tempTop)
    skyUniforms.bottomColor.value.copy(colors.tempBottom)

    // Match fog color seamlessly with horizon bottom
    if (scene.fog && scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(colors.tempBottom)
      scene.fog.near = THREE.MathUtils.lerp(24, 18, p)
      scene.fog.far = THREE.MathUtils.lerp(55, 48, p)
    }

    if (scene.background instanceof THREE.Color) {
      scene.background.copy(colors.tempBottom)
    }

    /* ---------------------------------------------------------------- */
    /*  2. Sun Orbital Motion & Appearance                              */
    /* ---------------------------------------------------------------- */
    // Sun descends from distant elevated day position [30.0, 11.2, -44.0] down toward sunset horizon [52.0, -14.0, -50.0]
    const sunT = p
    const sunX = THREE.MathUtils.lerp(30.0, 52.0, sunT)
    const finalSunY = sunT < 0.35
      ? THREE.MathUtils.lerp(11.2, 7.5, sunT / 0.35)
      : THREE.MathUtils.lerp(7.5, -14.0, (sunT - 0.35) / 0.65)
    const sunZ = THREE.MathUtils.lerp(-44.0, -50.0, sunT)
    sunPos.set(sunX, finalSunY, sunZ)

    if (sunGroupRef.current) {
      sunGroupRef.current.position.copy(sunPos)
      sunGroupRef.current.lookAt(0, 1.6, 3)

      // Fade out sun as it sinks below horizon (between p=0.45 and p=0.72)
      const sunFade = THREE.MathUtils.clamp(1 - (p - 0.45) / 0.27, 0, 1)
      sunGroupRef.current.visible = sunFade > 0.001

      if (sunCoreMatRef.current && sunHaloMatRef.current && sunCoronaMatRef.current) {
        if (p < 0.45) {
          colors.tempSun.lerpColors(colors.sunDay, colors.sunSunset, p / 0.45)
        } else {
          colors.tempSun.lerpColors(colors.sunSunset, colors.sunLateSunset, Math.min(1, (p - 0.45) / 0.2))
        }

        sunCoreMatRef.current.color.copy(colors.tempSun)
        sunCoreMatRef.current.opacity = sunFade

        sunHaloMatRef.current.color.copy(colors.tempSun)
        sunHaloMatRef.current.opacity = sunFade * 0.3

        sunCoronaMatRef.current.opacity = sunFade * 0.42
      }
    }

    // Sun directional light tracks sun position and fades smoothly
    if (sunLightRef.current) {
      sunLightRef.current.position.copy(sunPos)

      if (p < 0.4) {
        sunLightRef.current.intensity = THREE.MathUtils.lerp(2.2, 1.4, p / 0.4)
        sunLightRef.current.color.copy(colors.sunDay)
      } else if (p < 0.7) {
        const t = (p - 0.4) / 0.3
        sunLightRef.current.intensity = THREE.MathUtils.lerp(1.4, 0.0, t)
        colors.tempSun.lerpColors(colors.sunSunset, colors.sunLateSunset, t)
        sunLightRef.current.color.copy(colors.tempSun)
      } else {
        sunLightRef.current.intensity = 0
      }

      sunLightRef.current.castShadow = p < 0.55
    }

    /* ---------------------------------------------------------------- */
    /*  3. Moon Orbital Motion & Appearance                             */
    /* ---------------------------------------------------------------- */
    // Moon rises opposite the sun: from below distant horizon [-52.0, -14.0, -50.0] up to elevated night sky [-28.0, 11.2, -44.0]
    const moonT = p
    const moonX = THREE.MathUtils.lerp(-52.0, -28.0, moonT)
    const finalMoonY = moonT < 0.65
      ? THREE.MathUtils.lerp(-14.0, 7.5, moonT / 0.65)
      : THREE.MathUtils.lerp(7.5, 11.2, (moonT - 0.65) / 0.35)
    const moonZ = THREE.MathUtils.lerp(-50.0, -44.0, moonT)
    moonPos.set(moonX, finalMoonY, moonZ)

    if (moonGroupRef.current) {
      moonGroupRef.current.position.copy(moonPos)
      moonGroupRef.current.lookAt(0, 1.6, 3)

      // Fade in moon smoothly between p=0.32 and p=0.62
      const moonFade = THREE.MathUtils.clamp((p - 0.32) / 0.3, 0, 1)
      moonGroupRef.current.visible = moonFade > 0.001

      if (moonCoreMatRef.current && moonHaloMatRef.current && moonCoronaMatRef.current) {
        moonCoreMatRef.current.opacity = moonFade
        moonHaloMatRef.current.opacity = moonFade * 0.25
        moonCoronaMatRef.current.opacity = moonFade * 0.35
      }
    }

    // Moon directional light casts crisp soft moonlight across the island at night
    if (moonLightRef.current) {
      moonLightRef.current.position.copy(moonPos)

      if (p < 0.38) {
        moonLightRef.current.intensity = 0
        moonLightRef.current.castShadow = false
      } else {
        const t = (p - 0.38) / 0.62
        moonLightRef.current.intensity = THREE.MathUtils.lerp(0.0, 0.72, t)
        moonLightRef.current.color.copy(colors.moonNight)
        // Enable moonlight shadows at night for crisp voxel definition
        moonLightRef.current.castShadow = p >= 0.55
      }
    }

    /* ---------------------------------------------------------------- */
    /*  4. Stars Particle Field (Twinkle & Celestial Rotation)          */
    /* ---------------------------------------------------------------- */
    if (starsPointsRef.current && starsMatRef.current) {
      const time = clock.getElapsedTime()
      // Slowly rotate celestial sphere
      starsPointsRef.current.rotation.y = time * 0.004

      // Stars fade in smoothly as dusk falls (between p=0.38 and p=0.8)
      const starsAlpha = THREE.MathUtils.clamp((p - 0.38) / 0.42, 0, 1)
      // Subtle organic twinkle
      const twinkle = 0.88 + Math.sin(time * 2.4) * 0.12
      starsMatRef.current.opacity = starsAlpha * 0.9 * twinkle
      starsPointsRef.current.visible = starsAlpha > 0.01
    }

    /* ---------------------------------------------------------------- */
    /*  5. Fill, Ambient, and Hemisphere Lighting                       */
    /* ---------------------------------------------------------------- */
    if (fillLightRef.current) {
      fillLightRef.current.intensity = THREE.MathUtils.lerp(0.4, 0.24, p)
      fillLightRef.current.color.set(p < 0.5 ? '#aaccff' : '#283c66')
    }

    if (ambientLightRef.current) {
      if (p < 0.5) {
        colors.tempAmbient.lerpColors(colors.ambientDay, colors.ambientSunset, p / 0.5)
        ambientLightRef.current.intensity = THREE.MathUtils.lerp(0.9, 0.58, p / 0.5)
      } else {
        colors.tempAmbient.lerpColors(colors.ambientSunset, colors.ambientNight, (p - 0.5) / 0.5)
        ambientLightRef.current.intensity = THREE.MathUtils.lerp(0.58, 0.34, (p - 0.5) / 0.5)
      }
      ambientLightRef.current.color.copy(colors.tempAmbient)
    }

    if (hemiLightRef.current) {
      if (p < 0.5) {
        colors.tempHemiSky.lerpColors(colors.hemiSkyDay, colors.hemiSkySunset, p / 0.5)
        colors.tempHemiGround.lerpColors(colors.hemiGroundDay, colors.hemiGroundSunset, p / 0.5)
      } else {
        colors.tempHemiSky.lerpColors(colors.hemiSkySunset, colors.hemiSkyNight, (p - 0.5) / 0.5)
        colors.tempHemiGround.lerpColors(colors.hemiGroundSunset, colors.hemiGroundNight, (p - 0.5) / 0.5)
      }
      hemiLightRef.current.color.copy(colors.tempHemiSky)
      hemiLightRef.current.groundColor.copy(colors.tempHemiGround)
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.3, 0.25, p)
    }
  })

  return (
    <>
      {/* ------------------------------------------------------------- */}
      {/*  A. Atmospheric Sky Dome (Inverted Gradient Sphere)           */}
      {/* ------------------------------------------------------------- */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[130, 32, 16]} />
        <shaderMaterial
          vertexShader={skyVertexShader}
          fragmentShader={skyFragmentShader}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* ------------------------------------------------------------- */}
      {/*  B. Stars Particle Field                                      */}
      {/* ------------------------------------------------------------- */}
      <points ref={starsPointsRef} geometry={starsData}>
        <pointsMaterial
          ref={starsMatRef}
          size={2.4}
          sizeAttenuation={false}
          vertexColors
          transparent
          opacity={0}
          depthWrite={false}
          fog={false}
        />
      </points>

      {/* ------------------------------------------------------------- */}
      {/*  C. Voxel-Inspired Sun                                        */}
      {/* ------------------------------------------------------------- */}
      <group ref={sunGroupRef}>
        {/* Main Sun Cube */}
        <mesh>
          <boxGeometry args={[7.2, 7.2, 7.2]} />
          <meshBasicMaterial ref={sunCoreMatRef} color="#fff6b0" fog={false} transparent opacity={1} />
        </mesh>
        {/* Soft Golden Outer Halo */}
        <mesh>
          <boxGeometry args={[8.8, 8.8, 8.8]} />
          <meshBasicMaterial ref={sunHaloMatRef} color="#ffb74d" fog={false} transparent opacity={0.3} />
        </mesh>
        {/* Atmospheric Corona Billboard Quad */}
        <mesh position={[0, 0, -0.6]}>
          <planeGeometry args={[18, 18]} />
          <meshBasicMaterial
            ref={sunCoronaMatRef}
            map={sunCoronaTexture}
            fog={false}
            transparent
            opacity={0.42}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* ------------------------------------------------------------- */}
      {/*  D. Voxel-Inspired Moon                                       */}
      {/* ------------------------------------------------------------- */}
      <group ref={moonGroupRef} visible={false}>
        {/* Main Moon Cube */}
        <mesh>
          <boxGeometry args={[6.5, 6.5, 6.5]} />
          <meshBasicMaterial ref={moonCoreMatRef} color="#e6f2ff" fog={false} transparent opacity={0} />
        </mesh>
        {/* Voxel Crater Markings (Minecraft-style lunar details) */}
        <mesh position={[-1.37, 1.2, 3.26]}>
          <boxGeometry args={[1.7, 1.7, 0.1]} />
          <meshBasicMaterial color="#a8c2de" fog={false} />
        </mesh>
        <mesh position={[1.2, -1.02, 3.26]}>
          <boxGeometry args={[2.0, 1.5, 0.1]} />
          <meshBasicMaterial color="#a8c2de" fog={false} />
        </mesh>
        <mesh position={[-0.85, -1.37, 3.26]}>
          <boxGeometry args={[1.2, 1.2, 0.1]} />
          <meshBasicMaterial color="#b6cee8" fog={false} />
        </mesh>
        {/* Soft Silver/Blue Outer Halo */}
        <mesh>
          <boxGeometry args={[8.0, 8.0, 8.0]} />
          <meshBasicMaterial ref={moonHaloMatRef} color="#90b8f0" fog={false} transparent opacity={0} />
        </mesh>
        {/* Moonlight Corona Billboard Quad */}
        <mesh position={[0, 0, -0.6]}>
          <planeGeometry args={[17, 17]} />
          <meshBasicMaterial
            ref={moonCoronaMatRef}
            map={moonCoronaTexture}
            fog={false}
            transparent
            opacity={0.35}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* ------------------------------------------------------------- */}
      {/*  E. Scene Directional Lights                                  */}
      {/* ------------------------------------------------------------- */}
      {/* Primary Daylight / Sunset Directional Light */}
      <directionalLight
        ref={sunLightRef}
        position={[30, 11.2, -44]}
        intensity={2.2}
        color="#fff5e6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={100}
        shadow-bias={-0.001}
      />

      {/* Primary Moonlight Directional Light */}
      <directionalLight
        ref={moonLightRef}
        position={[-28, 11.2, -44]}
        intensity={0}
        color="#8cb6f4"
        castShadow={false}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={100}
        shadow-bias={-0.001}
      />

      {/* Secondary Fill Directional Light */}
      <directionalLight
        ref={fillLightRef}
        position={[-6, 8, -5]}
        intensity={0.4}
        color="#aaccff"
      />

      {/* Ambient and Hemisphere Environment Lights */}
      <ambientLight ref={ambientLightRef} intensity={0.9} color="#ffeedd" />
      <hemisphereLight ref={hemiLightRef} args={['#87ceeb', '#654321', 0.3]} />
    </>
  )
}
