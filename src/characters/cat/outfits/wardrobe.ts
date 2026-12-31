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
  x: number
  y: number
  radius: number
}

interface Drape {
  y: number
  radius: number
  depth: number
}

// 佩戴点与尺寸均为 P0 图集坐标。头饰落在双耳之间，领口与披风共用各自的横向中心。
export const hats: Catalog<'hat', Hat> = {
  crown: { name: 'Crown', draw: drawCrownHat, x: 367, y: 74, radius: 72 },
  headphones: { name: 'Cat headphones', draw: drawHeadphonesHat, x: 333, y: 112, radius: 154 },
  frog: { name: 'Frog hat', draw: drawFrogHat, x: 343, y: 90, radius: 161 },
  box: { name: 'Cardboard box', draw: drawBoxHat, x: 343, y: 91, radius: 165 },
  hood: { name: 'Hacker hood', draw: drawHoodHat, x: 334, y: 107, radius: 170 },
  straw: { name: 'Straw hat', draw: drawStrawHat, x: 350, y: 79, radius: 166 },
  wizard: { name: 'Wizard hat', draw: drawWizardHat, x: 352, y: 73, radius: 136 },
  halo: { name: 'Angel halo', draw: drawHaloHat, x: 365, y: 49, radius: 88 },
  horns: { name: 'Devil horns', draw: drawHornsHat, x: 358, y: 83, radius: 124 },
  caishen: { name: 'Wealth cap', draw: drawCaishenHat, x: 352, y: 77, radius: 128 },
  chef: { name: 'Chef hat', draw: drawChefHat, x: 353, y: 74, radius: 115 },
  astro: { name: 'Astro helmet', draw: drawAstroHat, x: 338, y: 103, radius: 173 },
  beret: { name: 'Strawberry beret', draw: drawBeretHat, x: 352, y: 68, radius: 119 },
  sleepcap: { name: 'Sleep cap', draw: drawSleepcapHat, x: 353, y: 72, radius: 122 },
  cap: { name: 'Retro cap', draw: drawCapHat, x: 340, y: 74, radius: 129 },
  pirate: { name: 'Pirate hat', draw: drawPirateHat, x: 346, y: 76, radius: 139 },
  pumpkin: { name: 'Pumpkin hat', draw: drawPumpkinHat, x: 350, y: 81, radius: 150 },
  twintail: { name: 'Diva twintails', draw: drawTwintailHat, x: 340, y: 98, radius: 154 },
  bamboo: { name: 'Bamboo hat', draw: drawBambooHat, x: 354, y: 74, radius: 149 },
  santa: { name: 'Santa hat', draw: drawSantaHat, x: 354, y: 69, radius: 113 },
}

export const neckwear: Catalog<'scarf', Drape & { draw: typeof drawCrimsonScarf }> = {
  bell: { name: 'Bell collar', draw: drawBellCollar, y: 169, radius: 96, depth: 64 },
  chain: { name: 'Gold chain', draw: drawGoldChain, y: 169, radius: 90, depth: 63 },
  tie: { name: 'Striped tie', draw: drawTie, y: 170, radius: 93, depth: 54 },
  bowtie: { name: 'Red bowtie', draw: drawBowtie, y: 171, radius: 91, depth: 61 },
  crimson: { name: 'Crimson scarf', draw: drawCrimsonScarf, y: 172, radius: 103, depth: 63 },
  plaid: { name: 'Snow plaid', draw: drawPlaidScarf, y: 172, radius: 101, depth: 64 },
  knot: { name: 'Lucky knot', draw: drawKnotScarf, y: 171, radius: 95, depth: 60 },
  choker: { name: 'Cyber choker', draw: drawChoker, y: 176, radius: 96, depth: 69 },
}

export const capes: Catalog<'cape', Drape & { draw: typeof drawTealCape }> = {
  royal: { name: 'Royal mantle', draw: drawRoyalCape, y: 146, radius: 122, depth: 100 },
  rainbow: { name: 'Rainbow trail', draw: drawRainbowCape, y: 149, radius: 118, depth: 94 },
  wings: { name: 'Angel wings', draw: drawWingsCape, y: 166, radius: 138, depth: 106 },
  bat: { name: 'Bat wings', draw: drawBatCape, y: 166, radius: 138, depth: 106 },
  jetpack: { name: 'Jetpack', draw: drawJetpackCape, y: 127, radius: 136, depth: 92 },
  brocade: { name: 'Gold brocade', draw: drawBrocadeCape, y: 136, radius: 119, depth: 89 },
  moon: { name: 'Moon gauze', draw: drawMoonCape, y: 141, radius: 114, depth: 100 },
  teal: { name: 'Teal cape', draw: drawTealCape, y: 146, radius: 121, depth: 96 },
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
