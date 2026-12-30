import { drawBambooHat } from './hat'
import { drawSantaHat } from './headwear'
import {
  drawAstroHat,
  drawBeretHat,
  drawBoxHat,
  drawCaishenHat,
  drawCapHat,
  drawChefHat,
  drawCrownHat,
  drawFrogHat,
  drawHaloHat,
  drawHeadphonesHat,
  drawHoodHat,
  drawHornsHat,
  drawPirateHat,
  drawPumpkinHat,
  drawSleepcapHat,
  drawStrawHat,
  drawTwintailHat,
  drawWizardHat,
} from './hatsCatalog'
import { drawTealCape } from './cape'
import { drawBrocadeCape, drawMoonCape } from './cloaks'
import {
  drawBatCape,
  drawJetpackCape,
  drawRainbowCape,
  drawRoyalCape,
  drawWingsCape,
} from './capesCatalog'
import { drawCrimsonScarf } from './scarf'
import { drawKnotScarf, drawPlaidScarf } from './neckwear'
import {
  drawBellCollar,
  drawBowtie,
  drawChoker,
  drawGoldChain,
  drawTie,
} from './neckwearCatalog'
import type { MascotOutfit } from '../../../shared/types'
import type { WardrobeSeason } from './season'

export type Slot = keyof MascotOutfit
type Item = { name: string; season?: WardrobeSeason }
type Catalog<S extends Slot, T> = Record<Exclude<MascotOutfit[S], 'none'>, Item & T>
type Choice<S extends Slot> = Item & { id: MascotOutfit[S] }

interface Hat {
  draw: typeof drawBambooHat
  radius: number
}

// 帽冠高度和重心不同，半径按实际佩戴效果逐项校准。
export const hats: Catalog<'hat', Hat> = {
  crown: { name: 'Crown', draw: drawCrownHat, radius: 0.44 },
  headphones: { name: 'Cat headphones', draw: drawHeadphonesHat, radius: 0.69 },
  frog: { name: 'Frog hat', draw: drawFrogHat, radius: 0.61 },
  box: { name: 'Cardboard box', draw: drawBoxHat, radius: 0.62 },
  hood: { name: 'Hacker hood', draw: drawHoodHat, radius: 0.68 },
  straw: { name: 'Straw hat', draw: drawStrawHat, radius: 0.62 },
  wizard: { name: 'Wizard hat', draw: drawWizardHat, radius: 0.62 },
  halo: { name: 'Angel halo', draw: drawHaloHat, radius: 0.46 },
  horns: { name: 'Devil horns', draw: drawHornsHat, radius: 0.56 },
  caishen: { name: 'Wealth cap', draw: drawCaishenHat, radius: 0.55 },
  chef: { name: 'Chef hat', draw: drawChefHat, radius: 0.54 },
  astro: { name: 'Astro helmet', draw: drawAstroHat, radius: 0.72 },
  beret: { name: 'Strawberry beret', draw: drawBeretHat, radius: 0.5 },
  sleepcap: { name: 'Sleep cap', draw: drawSleepcapHat, radius: 0.58 },
  cap: { name: 'Retro cap', draw: drawCapHat, radius: 0.52 },
  pirate: { name: 'Pirate hat', draw: drawPirateHat, radius: 0.6 },
  pumpkin: { name: 'Pumpkin hat', draw: drawPumpkinHat, radius: 0.54 },
  twintail: { name: 'Diva twintails', draw: drawTwintailHat, radius: 0.69 },
  bamboo: { name: 'Bamboo hat', draw: drawBambooHat, radius: 0.6 },
  santa: { name: 'Santa hat', draw: drawSantaHat, radius: 0.47 },
}

export const neckwear: Catalog<'scarf', { draw: typeof drawCrimsonScarf }> = {
  bell: { name: 'Bell collar', draw: drawBellCollar },
  chain: { name: 'Gold chain', draw: drawGoldChain },
  tie: { name: 'Striped tie', draw: drawTie },
  bowtie: { name: 'Red bowtie', draw: drawBowtie },
  crimson: { name: 'Crimson scarf', draw: drawCrimsonScarf },
  plaid: { name: 'Snow plaid', draw: drawPlaidScarf },
  knot: { name: 'Lucky knot', draw: drawKnotScarf },
  choker: { name: 'Cyber choker', draw: drawChoker },
}

export const capes: Catalog<'cape', { draw: typeof drawTealCape }> = {
  royal: { name: 'Royal mantle', draw: drawRoyalCape },
  rainbow: { name: 'Rainbow trail', draw: drawRainbowCape },
  wings: { name: 'Angel wings', draw: drawWingsCape },
  bat: { name: 'Bat wings', draw: drawBatCape },
  jetpack: { name: 'Jetpack', draw: drawJetpackCape },
  brocade: { name: 'Gold brocade', draw: drawBrocadeCape },
  moon: { name: 'Moon gauze', draw: drawMoonCape },
  teal: { name: 'Teal cape', draw: drawTealCape },
}

function choices<Id extends string>(items: Record<Id, Item>, empty: string) {
  return [
    { id: 'none' as const, name: empty },
    ...(Object.keys(items) as Id[]).map((id) => ({ id, ...items[id] })),
  ]
}

const wardrobe: { [S in Slot]: readonly Choice<S>[] } = {
  hat: choices(hats, 'No hat'),
  face: choices(
    {
      shades: { name: 'Pixel shades' },
      round: { name: 'Round glasses' },
      vr: { name: 'VR visor' },
      patch: { name: 'Eye patch' },
      blush: { name: 'Peach blush' },
      bandage: { name: 'Bandage' },
      monocle: { name: 'Monocle' },
      star: { name: 'Star stickers' },
    },
    'No facewear',
  ),
  scarf: choices(neckwear, 'No neckwear'),
  cape: choices(capes, 'No cape'),
  desk: [
    { id: 'bongo', name: 'Bongos' },
    { id: 'wood', name: 'Wood desk' },
    { id: 'computer', name: 'Classic PC' },
    { id: 'rose', name: 'Peach PC' },
    { id: 'office', name: 'Office PC' },
    { id: 'gaming', name: 'Gaming PC' },
    { id: 'terminal', name: 'Hacker PC' },
    { id: 'rgb', name: 'RGB keys' },
    { id: 'piano', name: 'Piano' },
    { id: 'dj', name: 'DJ deck' },
    { id: 'arcade', name: 'Arcade' },
    { id: 'hacker', name: 'Terminal' },
    { id: 'mahjong', name: 'Tea table' },
  ],
}

export function wardrobeChoices<S extends Slot>(slot: S, season?: WardrobeSeason): readonly Choice<S>[] {
  const items: readonly Choice<S>[] = wardrobe[slot]
  if (!season) return items
  return [
    items[0],
    ...items.filter((item) => item.season === season),
    ...items.slice(1).filter((item) => item.season !== season),
  ]
}
