export type MascotCape = 'teal' | 'brocade' | 'moon' | 'none'
export type MascotCharacter = keyof typeof import('../characters/registry').characters
export type MascotSkin = keyof typeof import('../characters/registry').actor.skins
export type MascotEffects = 'off' | 'subtle' | 'full'
export type MascotHat =
  'bamboo' | 'tiger' | 'rabbit' | 'santa' | 'beret' | 'crown' | 'phones' | 'frog' | 'hood' | 'none'
export type MascotInk = 'gold' | 'cinnabar' | 'moonlight' | 'frost' | 'classic'
export type MascotPersonality = 'laidBack' | 'lively' | 'shy' | 'aloof' | 'playful' | 'curious'
export type MascotScarf = 'crimson' | 'knot' | 'osmanthus' | 'plaid' | 'seal' | 'none'
export type MascotFace = 'none' | 'round' | 'shades' | 'patch' | 'blush' | 'vr' | 'bandage'
export type MascotDesk = 'wood' | 'bongo' | 'piano' | 'rgb' | 'dj' | 'arcade'
