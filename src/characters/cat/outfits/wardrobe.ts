import { headpiece } from './accessories'
import { drawTealCape } from './cape'
import { drawBrocadeCape, drawMoonCape } from './cloaks'
import { drawBambooHat } from './hat'
import { drawBeret, drawRabbitCrown, drawSantaHat, drawTigerHat } from './headwear'
import { drawKnotScarf, drawOsmanthusScarf, drawPlaidScarf, drawSealPendant } from './neckwear'
import { drawCrimsonScarf } from './scarf'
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

// 帽冠的高度和重心不同，半径按实际佩戴效果调整。
export const hats: Catalog<'hat', Hat> = {
  crown: { name: 'Crown', draw: headpiece('crown'), radius: 0.3 },
  phones: { name: 'Headphones', draw: headpiece('phones'), radius: 0.62 },
  hood: { name: 'Hood', draw: headpiece('hood'), radius: 0.63 },
  frog: { name: 'Frog hat', draw: headpiece('frog'), radius: 0.55 },
  bamboo: {
    name: 'Bamboo hat',
    draw: drawBambooHat,
    radius: 0.59,
  },
  beret: { name: 'Artist’s beret', draw: drawBeret, radius: 0.465 },
  tiger: {
    name: 'Tiger hat',
    draw: drawTigerHat,
    radius: 0.49,
    season: 'newYear',
  },
  rabbit: {
    name: 'Rabbit crown',
    draw: drawRabbitCrown,
    radius: 0.37,
    season: 'moonFestival',
  },
  santa: {
    name: 'Santa hat',
    draw: drawSantaHat,
    radius: 0.445,
    season: 'winter',
  },
}

export const neckwear: Catalog<'scarf', { draw: typeof drawCrimsonScarf }> = {
  crimson: { name: 'Crimson scarf', draw: drawCrimsonScarf },
  seal: { name: 'Jade seal', draw: drawSealPendant },
  knot: { name: 'Lucky knot', draw: drawKnotScarf, season: 'newYear' },
  osmanthus: { name: 'Osmanthus tassel', draw: drawOsmanthusScarf, season: 'moonFestival' },
  plaid: { name: 'Snow plaid', draw: drawPlaidScarf, season: 'winter' },
}

export const capes: Catalog<'cape', { draw: typeof drawTealCape }> = {
  teal: { name: 'Teal cape', draw: drawTealCape },
  brocade: { name: 'Gold brocade', draw: drawBrocadeCape, season: 'newYear' },
  moon: { name: 'Moon gauze', draw: drawMoonCape, season: 'moonFestival' },
}

function choices<Id extends string>(items: Record<Id, Item>, empty: string) {
  return [
    { id: 'none' as const, name: empty },
    ...(Object.keys(items) as Id[]).map((id) => ({ id, ...items[id] })),
  ]
}

const wardrobe: { [S in Slot]: readonly Choice<S>[] } = {
  face: choices(
    {
      round: { name: 'Glasses' },
      shades: { name: 'Pixel shades' },
      patch: { name: 'Eye patch' },
      vr: { name: 'VR visor' },
      blush: { name: 'Blush' },
      bandage: { name: 'Bandage' },
    },
    'No facewear',
  ),
  desk: [
    { id: 'wood', name: 'Wood' },
    { id: 'bongo', name: 'Bongos' },
    { id: 'piano', name: 'Piano' },
    { id: 'rgb', name: 'RGB keys' },
    { id: 'dj', name: 'DJ deck' },
    { id: 'arcade', name: 'Arcade' },
  ],
  hat: choices(hats, 'No hat'),
  scarf: choices(neckwear, 'No neckwear'),
  cape: choices(capes, 'No cape'),
}

export function wardrobeChoices<S extends Slot>(slot: S, season?: WardrobeSeason): readonly Choice<S>[] {
  const items: readonly Choice<S>[] = wardrobe[slot]
  if (!season) return items
  // 不穿戴固定在首位，节令不参与配置保存或饰品解锁。
  return [
    items[0],
    ...items.filter((item) => item.season === season),
    ...items.slice(1).filter((item) => item.season !== season),
  ]
}
