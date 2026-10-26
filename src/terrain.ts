import * as THREE from 'three'

/* ------------------------------------------------------------------ */
/*  Simple deterministic hash / noise for island shape                */
/* ------------------------------------------------------------------ */
function hash(x: number, z: number): number {
  let h = (x * 374761393 + z * 668265263 + 1234567) | 0
  h = ((h ^ (h >> 13)) * 1274126177) | 0
  return ((h ^ (h >> 16)) >>> 0) / 4294967296
}

/** Smooth value noise on a 2D grid. */
function noise2D(px: number, pz: number): number {
  const ix = Math.floor(px)
  const iz = Math.floor(pz)
  const fx = px - ix
  const fz = pz - iz
  const sx = fx * fx * (3 - 2 * fx)
  const sz = fz * fz * (3 - 2 * fz)
  const a = hash(ix, iz)
  const b = hash(ix + 1, iz)
  const c = hash(ix, iz + 1)
  const d = hash(ix + 1, iz + 1)
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz
}

/* ------------------------------------------------------------------ */
/*  Island shape definition                                           */
/* ------------------------------------------------------------------ */

/** Returns a 0-1 "island factor" for how solidly this XZ is inside the island. */
export function islandFactor(x: number, z: number): number {
  // Elliptical base shape, slightly elongated along Z.
  const cx = 0, cz = -1 // island centre
  const rx = 10, rz = 10.5
  const dx = (x - cx) / rx, dz = (z - cz) / rz
  let dist = Math.sqrt(dx * dx + dz * dz)
  // Add irregular wobble to the edge.
  const angle = Math.atan2(dz, dx)
  dist += noise2D(x * 0.35, z * 0.35) * 0.18
  dist += Math.sin(angle * 5) * 0.06
  dist += Math.sin(angle * 3 + 1.7) * 0.04
  // Convert to 0-1 factor (1 = centre, 0 = edge).
  return Math.max(0, 1 - dist)
}

/** Height of the grass surface at (x, z). Returns NaN if outside the island. */
export function terrainHeight(x: number, z: number): number {
  const f = islandFactor(x, z)
  if (f <= 0) return NaN
  // Gentle rolling hills with a slightly raised centre.
  const base = 0
  const hills = noise2D(x * 0.3 + 50, z * 0.3 + 50) * 0.7
    + noise2D(x * 0.15 + 20, z * 0.15 + 20) * 1.0
  // Small cliff near the cottage area (x > 3, z < -4)
  const cliffBump = (x > 3 && z < -4) ? 0.5 : 0
  return base + hills * 0.5 + cliffBump + (f > 0.6 ? 0.15 : 0)
}

/**
 * Returns the walkable Y for the player at (x, z), or null if off-island.
 * Includes a safety margin from the edge.
 */
export function walkableHeight(x: number, z: number): number | null {
  const f = islandFactor(x, z)
  if (f < 0.12) return null // too close to edge
  return terrainHeight(x, z)
}

/* ------------------------------------------------------------------ */
/*  Merged voxel geometry builder                                     */
/* ------------------------------------------------------------------ */

interface VoxelBlock {
  x: number; y: number; z: number
  color: THREE.Color
}

/**
 * Build a single merged BufferGeometry from a list of unit-cube positions,
 * with per-face vertex colours and simple top/bottom/side face-based AO shading.
 */
export function buildMergedGeometry(blocks: VoxelBlock[]): THREE.BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const colors: number[] = []
  const indices: number[] = []

  // Lookup set for occlusion — which cells are occupied.
  const occupied = new Set<string>()
  for (const b of blocks) occupied.add(`${b.x},${b.y},${b.z}`)

  const faces: { dir: [number, number, number]; corners: [number, number, number][] }[] = [
    { dir: [0, 1, 0], corners: [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]] },   // top (+Y)
    { dir: [0, -1, 0], corners: [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]] }, // bottom (-Y)
    { dir: [0, 0, 1], corners: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },    // front (+Z)
    { dir: [0, 0, -1], corners: [[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]] }, // back (-Z)
    { dir: [1, 0, 0], corners: [[0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]] },    // right (+X)
    { dir: [-1, 0, 0], corners: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] }, // left (-X)
  ]

  let vi = 0
  for (const block of blocks) {
    for (const face of faces) {
      const nx = block.x + face.dir[0]
      const ny = block.y + face.dir[1]
      const nz = block.z + face.dir[2]
      if (occupied.has(`${nx},${ny},${nz}`)) continue // hidden face

      // Simple directional shading: top faces brighter, bottom darker, sides medium.
      let shade = 1.0
      if (face.dir[1] === 1) shade = 1.05
      else if (face.dir[1] === -1) shade = 0.7
      else shade = 0.85

      const r = Math.min(1, block.color.r * shade)
      const g = Math.min(1, block.color.g * shade)
      const b = Math.min(1, block.color.b * shade)

      for (const c of face.corners) {
        positions.push(block.x + c[0], block.y + c[1], block.z + c[2])
        normals.push(face.dir[0], face.dir[1], face.dir[2])
        colors.push(r, g, b)
      }
      indices.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3)
      vi += 4
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  return geo
}

/* ------------------------------------------------------------------ */
/*  Generate all island voxels                                        */
/* ------------------------------------------------------------------ */

/** Palette colours. */
const GRASS_COLORS = ['#6aaa5e', '#74b765', '#5b9d52', '#67a85a', '#7bc06a'].map(c => new THREE.Color(c))
const DIRT_COLORS = ['#8b6940', '#79543a', '#68472f', '#7a5c3f'].map(c => new THREE.Color(c))
const STONE_COLORS = ['#7a7a7a', '#6e6e6e', '#858585', '#636363'].map(c => new THREE.Color(c))
const DARK_STONE = ['#4a4a4a', '#555555', '#3e3e3e'].map(c => new THREE.Color(c))

export function generateIslandBlocks(): VoxelBlock[] {
  const blocks: VoxelBlock[] = []

  for (let bx = -11; bx <= 11; bx++) {
    for (let bz = -12; bz <= 10; bz++) {
      const f = islandFactor(bx, bz)
      if (f <= 0) continue

      const surfaceY = Math.round(terrainHeight(bx, bz))

      // Grass top layer
      const gi = Math.abs((bx * 7 + bz * 13) % GRASS_COLORS.length)
      blocks.push({ x: bx, y: surfaceY, z: bz, color: GRASS_COLORS[gi] })

      // Dirt layers below grass (1–3 deep depending on how far from edge)
      const dirtDepth = Math.min(3, Math.floor(f * 5))
      for (let d = 1; d <= dirtDepth; d++) {
        const di = Math.abs((bx * 3 + bz * 7 + d * 11) % DIRT_COLORS.length)
        blocks.push({ x: bx, y: surfaceY - d, z: bz, color: DIRT_COLORS[di] })
      }

      // Stone layers (deeper)
      const stoneDepth = Math.min(4, Math.floor(f * 7))
      for (let s = dirtDepth + 1; s <= dirtDepth + stoneDepth; s++) {
        const si = Math.abs((bx * 5 + bz * 11 + s * 3) % STONE_COLORS.length)
        blocks.push({ x: bx, y: surfaceY - s, z: bz, color: STONE_COLORS[si] })
      }

      // Deep dark stone (tapered bottom for floating look)
      const deepExtra = Math.floor(f * 4)
      for (let d = 0; d < deepExtra; d++) {
        const totalDepth = dirtDepth + stoneDepth + d + 1
        // Taper: skip more blocks the deeper we go and the closer to the edge
        if (hash(bx + d, bz + d) > f * 0.8) continue
        const dsi = Math.abs((bx + bz + d) % DARK_STONE.length)
        blocks.push({ x: bx, y: surfaceY - totalDepth, z: bz, color: DARK_STONE[dsi] })
      }
    }
  }

  return blocks
}
