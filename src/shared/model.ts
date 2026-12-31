export type MascotCape =
  | 'royal'
  | 'rainbow'
  | 'wings'
  | 'bat'
  | 'jetpack'
  | 'brocade'
  | 'moon'
  | 'teal'
  | 'none'
// 角色与皮肤 ID 由注册表校验，扩展角色不需要修改共享联合类型。
export type MascotCharacter = string
export type MascotSkin = string
export type MascotEffects = 'off' | 'subtle' | 'full'
// 头饰 ID 和皮肤一样，由角色自己的衣橱校验。各角色不用实现彼此的头饰。
export type MascotHat = string
export type MascotInk = 'gold' | 'cinnabar' | 'moonlight' | 'frost' | 'classic'
export type MascotPersonality = 'laidBack' | 'lively' | 'shy' | 'aloof' | 'playful' | 'curious'
export type MascotScarf =
  | 'bell'
  | 'chain'
  | 'tie'
  | 'bowtie'
  | 'crimson'
  | 'plaid'
  | 'knot'
  | 'choker'
  | 'none'
export type MascotFace =
  | 'shades'
  | 'round'
  | 'vr'
  | 'patch'
  | 'blush'
  | 'bandage'
  | 'monocle'
  | 'star'
  | 'none'
export type MascotDesk = 'computer' | 'rose' | 'office' | 'gaming' | 'terminal' | 'bongo' | 'wood' | 'rgb' | 'piano' | 'dj' | 'arcade' | 'hacker' | 'mahjong'
