import { useRef, useMemo, forwardRef, useImperativeHandle } from 'react'
import * as THREE from 'three'
import { CHARACTER_APPEARANCE, type CharacterSkinConfig } from '../data/character'

export { type CharacterSkinConfig, CHARACTER_APPEARANCE }

interface VoxelCharacterProps {
  skin?: CharacterSkinConfig
  isMoving: boolean
  isGesturing?: boolean
  isJumping?: boolean
  landingSquash?: number
  walkPhase: number
  clockTime: number
}

export interface VoxelCharacterHandle {
  group: THREE.Group | null
}

export const VoxelCharacter = forwardRef<VoxelCharacterHandle, VoxelCharacterProps>(
  function VoxelCharacter({
    skin = CHARACTER_APPEARANCE,
    isMoving,
    isGesturing = false,
    isJumping = false,
    landingSquash = 0,
    walkPhase,
    clockTime
  }, ref) {
    const mainGroup = useRef<THREE.Group>(null)
    const headGroup = useRef<THREE.Group>(null)
    const torsoGroup = useRef<THREE.Group>(null)
    const leftArmGroup = useRef<THREE.Group>(null)
    const rightArmGroup = useRef<THREE.Group>(null)
    const leftLegGroup = useRef<THREE.Group>(null)
    const rightLegGroup = useRef<THREE.Group>(null)

    useImperativeHandle(ref, () => ({
      get group() {
        return mainGroup.current
      },
    }))

    // Calculate transforms based on animation state
    useMemo(() => {
      // 1. Walking swing (suppressed during jump)
      const swing = isMoving && !isJumping ? Math.sin(walkPhase) * 0.65 : 0

      // 2. Idle breathing & subtle sway
      const idleBob = !isMoving && !isJumping ? Math.sin(clockTime * 2.2) * 0.012 : 0
      const idleArmSway = !isMoving && !isGesturing && !isJumping ? Math.sin(clockTime * 1.5) * 0.04 : 0

      // Apply subtle landing squash to main character scale & offset
      if (mainGroup.current) {
        const sq = Math.max(0, landingSquash)
        mainGroup.current.scale.set(1 + sq * 0.45, 1 - sq * 0.75, 1 + sq * 0.45)
        mainGroup.current.position.y = -sq * 0.12
      }

      // Apply to Torso
      if (torsoGroup.current) {
        torsoGroup.current.position.y = 0.42 + idleBob
      }

      // Apply to Head
      if (headGroup.current) {
        headGroup.current.position.y = 1.08 + idleBob
        if (isGesturing) {
          headGroup.current.rotation.y = Math.sin(clockTime * 2) * 0.1
          headGroup.current.rotation.z = -0.06
        } else if (!isMoving && !isJumping) {
          headGroup.current.rotation.y = Math.sin(clockTime * 0.8) * 0.04
          headGroup.current.rotation.z = Math.sin(clockTime * 1.2) * 0.02
        } else {
          headGroup.current.rotation.set(0, 0, 0)
        }
      }

      // Apply to Legs (pivoting from hip y = 0)
      if (leftLegGroup.current) {
        leftLegGroup.current.rotation.x = isJumping ? -0.32 : swing
      }
      if (rightLegGroup.current) {
        rightLegGroup.current.rotation.x = isJumping ? 0.38 : -swing
      }

      // Apply to Left Arm
      if (leftArmGroup.current) {
        if (isJumping) {
          leftArmGroup.current.rotation.x = -0.42
          leftArmGroup.current.rotation.z = -0.16
        } else {
          leftArmGroup.current.rotation.x = isMoving ? -swing * 0.75 : idleArmSway
          leftArmGroup.current.rotation.z = 0
        }
      }

      // Apply to Right Arm (either waving or walking/idle/jumping)
      if (rightArmGroup.current) {
        if (isGesturing) {
          // Energetic greeting wave
          rightArmGroup.current.rotation.z = -1.25 + Math.sin(clockTime * 8) * 0.25
          rightArmGroup.current.rotation.x = 0.35 + Math.cos(clockTime * 8) * 0.15
        } else if (isJumping) {
          rightArmGroup.current.rotation.x = -0.42
          rightArmGroup.current.rotation.z = 0.16
        } else {
          rightArmGroup.current.rotation.z = 0
          rightArmGroup.current.rotation.x = isMoving ? swing * 0.75 : -idleArmSway
        }
      }
    }, [isMoving, isGesturing, isJumping, landingSquash, walkPhase, clockTime])

    return (
      <group ref={mainGroup}>
        {/* ======================================================== */}
        {/*  Head + Hair + Face Details                              */}
        {/* ======================================================== */}
        <group ref={headGroup} position={[0, 1.08, 0]}>
          {/* Main Head Skull */}
          <mesh castShadow position={[0, 0, 0]}>
            <boxGeometry args={[0.58, 0.58, 0.58]} />
            <meshStandardMaterial color={skin.skinColor} roughness={1} />
          </mesh>

          {/* Hair Top Cap */}
          <mesh castShadow position={[0, 0.22, 0]}>
            <boxGeometry args={[0.62, 0.18, 0.62]} />
            <meshStandardMaterial color={skin.hairColor} roughness={1} />
          </mesh>
          {/* Hair Back Fringe */}
          <mesh castShadow position={[0, 0.05, -0.22]}>
            <boxGeometry args={[0.62, 0.36, 0.18]} />
            <meshStandardMaterial color={skin.hairColor} roughness={1} />
          </mesh>
          {/* Left Hair Sideburn */}
          <mesh castShadow position={[-0.26, 0.06, 0.02]}>
            <boxGeometry args={[0.12, 0.28, 0.32]} />
            <meshStandardMaterial color={skin.hairColor} roughness={1} />
          </mesh>
          {/* Right Hair Sideburn */}
          <mesh castShadow position={[0.26, 0.06, 0.02]}>
            <boxGeometry args={[0.12, 0.28, 0.32]} />
            <meshStandardMaterial color={skin.hairColor} roughness={1} />
          </mesh>

          {/* Left Eye (White Sclera + Dark Pupil) */}
          <mesh position={[-0.13, 0.02, 0.292]}>
            <boxGeometry args={[0.11, 0.09, 0.02]} />
            <meshStandardMaterial color={skin.eyeWhite} roughness={1} />
          </mesh>
          <mesh position={[-0.13, 0.02, 0.298]}>
            <boxGeometry args={[0.07, 0.07, 0.015]} />
            <meshStandardMaterial color={skin.eyeColor} roughness={1} />
          </mesh>

          {/* Right Eye (White Sclera + Dark Pupil) */}
          <mesh position={[0.13, 0.02, 0.292]}>
            <boxGeometry args={[0.11, 0.09, 0.02]} />
            <meshStandardMaterial color={skin.eyeWhite} roughness={1} />
          </mesh>
          <mesh position={[0.13, 0.02, 0.298]}>
            <boxGeometry args={[0.07, 0.07, 0.015]} />
            <meshStandardMaterial color={skin.eyeColor} roughness={1} />
          </mesh>

          {/* Subtle Smile */}
          <mesh position={[0, -0.15, 0.293]}>
            <boxGeometry args={[0.16, 0.045, 0.015]} />
            <meshStandardMaterial color={skin.mouthColor} roughness={1} />
          </mesh>
        </group>

        {/* ======================================================== */}
        {/*  Torso & Shirt Details                                   */}
        {/* ======================================================== */}
        <group ref={torsoGroup} position={[0, 0.42, 0]}>
          {/* Main Torso */}
          <mesh castShadow position={[0, 0, 0]}>
            <boxGeometry args={[0.66, 0.74, 0.36]} />
            <meshStandardMaterial color={skin.shirtColor} roughness={1} />
          </mesh>
          {/* Inner Shirt Collar */}
          <mesh position={[0, 0.26, 0.17]}>
            <boxGeometry args={[0.22, 0.16, 0.04]} />
            <meshStandardMaterial color={skin.collarColor} roughness={1} />
          </mesh>
          {/* Waist Hem / Belt */}
          <mesh castShadow position={[0, -0.32, 0]}>
            <boxGeometry args={[0.68, 0.12, 0.38]} />
            <meshStandardMaterial color={skin.shirtAccent} roughness={1} />
          </mesh>
        </group>

        {/* ======================================================== */}
        {/*  Arms (Pivot groups anchored at shoulder)                */}
        {/* ======================================================== */}
        {/* Left Arm */}
        <group ref={leftArmGroup} position={[-0.45, 0.74, 0]}>
          {/* Sleeve */}
          <mesh castShadow position={[0, -0.22, 0]}>
            <boxGeometry args={[0.22, 0.44, 0.24]} />
            <meshStandardMaterial color={skin.shirtColor} roughness={1} />
          </mesh>
          {/* Hand */}
          <mesh castShadow position={[0, -0.52, 0]}>
            <boxGeometry args={[0.20, 0.18, 0.22]} />
            <meshStandardMaterial color={skin.skinColor} roughness={1} />
          </mesh>
        </group>

        {/* Right Arm */}
        <group ref={rightArmGroup} position={[0.45, 0.74, 0]}>
          {/* Sleeve */}
          <mesh castShadow position={[0, -0.22, 0]}>
            <boxGeometry args={[0.22, 0.44, 0.24]} />
            <meshStandardMaterial color={skin.shirtColor} roughness={1} />
          </mesh>
          {/* Hand */}
          <mesh castShadow position={[0, -0.52, 0]}>
            <boxGeometry args={[0.20, 0.18, 0.22]} />
            <meshStandardMaterial color={skin.skinColor} roughness={1} />
          </mesh>
        </group>

        {/* ======================================================== */}
        {/*  Legs (Pivot groups anchored at hip)                     */}
        {/* ======================================================== */}
        {/* Left Leg */}
        <group ref={leftLegGroup} position={[-0.18, 0.06, 0]}>
          {/* Pants */}
          <mesh castShadow position={[0, -0.18, 0]}>
            <boxGeometry args={[0.24, 0.38, 0.26]} />
            <meshStandardMaterial color={skin.pantsColor} roughness={1} />
          </mesh>
          {/* Boot / Shoe */}
          <mesh castShadow position={[0, -0.41, 0.01]}>
            <boxGeometry args={[0.25, 0.14, 0.28]} />
            <meshStandardMaterial color={skin.shoesColor} roughness={1} />
          </mesh>
        </group>

        {/* Right Leg */}
        <group ref={rightLegGroup} position={[0.18, 0.06, 0]}>
          {/* Pants */}
          <mesh castShadow position={[0, -0.18, 0]}>
            <boxGeometry args={[0.24, 0.38, 0.26]} />
            <meshStandardMaterial color={skin.pantsColor} roughness={1} />
          </mesh>
          {/* Boot / Shoe */}
          <mesh castShadow position={[0, -0.41, 0.01]}>
            <boxGeometry args={[0.25, 0.14, 0.28]} />
            <meshStandardMaterial color={skin.shoesColor} roughness={1} />
          </mesh>
        </group>
      </group>
    )
  }
)
