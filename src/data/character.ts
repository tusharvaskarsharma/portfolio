/**
 * Centralized Character Appearance Configuration
 *
 * Customize your voxel avatar here! You can adjust skin tones, hair colors,
 * shirt and trim hues, pants, boots, and facial features.
 *
 * To match a future reference photo:
 * - Update `skinColor` with your skin tone hex.
 * - Update `hairColor` to your hair shade.
 * - Change `shirtColor` and `pantsColor` to your favorite clothing palette.
 */

export interface CharacterSkinConfig {
  /** Hex color for skin (face, hands) */
  skinColor: string
  /** Hex color for hair (top cap, back fringe, sideburns) */
  hairColor: string
  /** Primary shirt/jacket hex color */
  shirtColor: string
  /** Accent color for waist hem / belt / trim */
  shirtAccent: string
  /** Hex color for pants */
  pantsColor: string
  /** Hex color for boots / shoes */
  shoesColor: string
  /** Hex color for eyes / iris */
  eyeColor: string
  /** Hex color for eye whites */
  eyeWhite: string
  /** Hex color for smile / mouth line */
  mouthColor: string
  /** Hex color for inner shirt collar */
  collarColor: string
}

export const CHARACTER_APPEARANCE: CharacterSkinConfig = {
  skinColor: '#dca27c',      // Warm natural skin tone
  hairColor: '#332219',      // Dark espresso hair
  shirtColor: '#28588f',     // Classic cobalt blue jacket
  shirtAccent: '#1c3e66',    // Dark navy belt & trim
  pantsColor: '#2b3447',     // Dark denim trousers
  shoesColor: '#1a1d24',     // Charcoal leather boots
  eyeColor: '#243242',       // Dark blue-grey pupils
  eyeWhite: '#ffffff',       // Crisp white sclera
  mouthColor: '#9c5446',     // Subtle rose mouth line
  collarColor: '#f0f4f8',    // White inner crewneck
}
