import type { MascotSkin } from '../../shared/model'
import type { MascotOutfit } from '../../shared/types'

export type Look = MascotOutfit & { skin: MascotSkin }

export interface Preset {
  id: string
  name: string
  english: string
  category: string
  rank: number
  look: Look
}

export const defaultLook: Look = {
  skin: 'classic',
  hat: 'none',
  face: 'none',
  scarf: 'none',
  cape: 'none',
  desk: 'wood',
}

export const slots = ['hat', 'face', 'scarf', 'cape', 'desk'] as const

const make = (partial: Partial<Look>): Look => ({ ...defaultLook, ...partial })

export const PRESET_CATEGORIES = ['经典本命', '热梗二创', '潮流赛博', '奇幻萌趣', '国风节庆'] as const

export const presets: readonly Preset[] = [
  // Top 1 ~ 10：殿堂级顶流
  {
    id: 'classic-bongo',
    name: '经典邦戈猫',
    english: 'Classic Bongo',
    category: '经典本命',
    rank: 1,
    look: make({ skin: 'classic', desk: 'bongo' }),
  },
  {
    id: 'peach-original',
    name: '桃桃本猫',
    english: 'Peachpaw',
    category: '经典本命',
    rank: 2,
    look: make({ skin: 'peach', face: 'blush', desk: 'wood' }),
  },
  {
    id: 'deal-with-it',
    name: '墨镜大佬',
    english: 'Deal With It',
    category: '热梗二创',
    rank: 3,
    look: make({ skin: 'classic', face: 'shades', scarf: 'chain', desk: 'dj' }),
  },
  {
    id: 'nyan-rainbow',
    name: '彩虹波普猫',
    english: 'Nyan Rainbow',
    category: '热梗二创',
    rank: 4,
    look: make({ skin: 'rainbow', face: 'star', cape: 'rainbow', desk: 'rgb' }),
  },
  {
    id: 'gamer-neko',
    name: '电竞猫耳姬',
    english: 'Gamer Neko',
    category: '潮流赛博',
    rank: 5,
    look: make({ skin: 'classic', hat: 'headphones', scarf: 'choker', desk: 'rgb' }),
  },
  {
    id: 'ginger-chonker',
    name: '大橘为重',
    english: 'Ginger Chonker',
    category: '经典本命',
    rank: 6,
    look: make({ skin: 'ginger', scarf: 'bell', desk: 'wood' }),
  },
  {
    id: 'frog-hoodie',
    name: '蛙蛙头套',
    english: 'Froggy Hat',
    category: '奇幻萌趣',
    rank: 7,
    look: make({ skin: 'classic', hat: 'frog', cape: 'teal', desk: 'bongo' }),
  },
  {
    id: 'royal-king',
    name: '国王陛下',
    english: 'King Cat',
    category: '经典本命',
    rank: 8,
    look: make({ skin: 'ragdoll', hat: 'crown', cape: 'royal', desk: 'piano' }),
  },
  {
    id: 'box-kitty',
    name: '纸箱躲猫猫',
    english: 'Box Kitty',
    category: '热梗二创',
    rank: 9,
    look: make({ skin: 'calico', hat: 'box', face: 'bandage', desk: 'wood' }),
  },
  {
    id: 'night-hacker',
    name: '暗夜黑客',
    english: 'Night Hacker',
    category: '潮流赛博',
    rank: 10,
    look: make({ skin: 'black', hat: 'hood', face: 'shades', desk: 'hacker' }),
  },

  // Top 11 ~ 20：高人气爆款
  {
    id: 'cyber-neon',
    name: '赛博霓虹',
    english: 'Cyber Neon',
    category: '潮流赛博',
    rank: 11,
    look: make({ skin: 'cyber', face: 'vr', scarf: 'choker', desk: 'rgb' }),
  },
  {
    id: 'straw-pirate',
    name: '航海草帽',
    english: 'Straw Voyage',
    category: '热梗二创',
    rank: 12,
    look: make({ skin: 'classic', hat: 'straw', face: 'bandage', scarf: 'crimson', desk: 'bongo' }),
  },
  {
    id: 'mint-diva',
    name: '葱色歌姬',
    english: 'Mint Diva',
    category: '热梗二创',
    rank: 13,
    look: make({ skin: 'mint', hat: 'twintail', scarf: 'tie', desk: 'piano' }),
  },
  {
    id: 'volt-spark',
    name: '十万伏特',
    english: 'Volt Spark',
    category: '热梗二创',
    rank: 14,
    look: make({ skin: 'electric', hat: 'cap', desk: 'arcade' }),
  },
  {
    id: 'midnight-wizard',
    name: '午夜巫师',
    english: 'Midnight Wizard',
    category: '奇幻萌趣',
    rank: 15,
    look: make({ skin: 'black', hat: 'wizard', cape: 'moon', desk: 'piano' }),
  },
  {
    id: 'lucky-caishen',
    name: '暴富财神',
    english: 'Fortune God',
    category: '国风节庆',
    rank: 16,
    look: make({ skin: 'gold', hat: 'caishen', cape: 'brocade', desk: 'mahjong' }),
  },
  {
    id: 'british-blue',
    name: '英短蓝胖',
    english: 'British Blue',
    category: '经典本命',
    rank: 17,
    look: make({ skin: 'blue', scarf: 'bell', desk: 'wood' }),
  },
  {
    id: 'overtime-worker',
    name: '加班社畜',
    english: 'Overtime Cat',
    category: '热梗二创',
    rank: 18,
    look: make({ skin: 'siamese', face: 'round', scarf: 'tie', desk: 'hacker' }),
  },
  {
    id: 'holy-angel',
    name: '圣光天使',
    english: 'Holy Angel',
    category: '奇幻萌趣',
    rank: 19,
    look: make({ skin: 'ragdoll', hat: 'halo', cape: 'wings', desk: 'piano' }),
  },
  {
    id: 'crimson-imp',
    name: '暗红小恶魔',
    english: 'Little Devil',
    category: '奇幻萌趣',
    rank: 20,
    look: make({ skin: 'imp', hat: 'horns', cape: 'bat', desk: 'dj' }),
  },

  // Top 21 ~ 30：宝藏风格
  {
    id: 'pixel-arcade',
    name: '8-Bit 像素猫',
    english: '8-Bit Pixel',
    category: '潮流赛博',
    rank: 21,
    look: make({ skin: 'pixel', hat: 'cap', face: 'shades', desk: 'arcade' }),
  },
  {
    id: 'bamboo-panda',
    name: '国宝熊猫',
    english: 'Panda Brew',
    category: '国风节庆',
    rank: 22,
    look: make({ skin: 'panda', hat: 'bamboo', scarf: 'knot', desk: 'mahjong' }),
  },
  {
    id: 'master-chef',
    name: '米其林大厨',
    english: 'Master Chef',
    category: '奇幻萌趣',
    rank: 23,
    look: make({ skin: 'cow', hat: 'chef', scarf: 'bowtie', desk: 'wood' }),
  },
  {
    id: 'star-astronaut',
    name: '星际宇航员',
    english: 'Astronaut',
    category: '潮流赛博',
    rank: 24,
    look: make({ skin: 'galaxy', hat: 'astro', cape: 'jetpack', desk: 'rgb' }),
  },
  {
    id: 'strawberry-cream',
    name: '草莓奶油',
    english: 'Berry Cream',
    category: '奇幻萌趣',
    rank: 25,
    look: make({ skin: 'strawberry', hat: 'beret', scarf: 'bowtie', desk: 'piano' }),
  },
  {
    id: 'sleepy-cloud',
    name: '晚安睡神',
    english: 'Sleepyhead',
    category: '奇幻萌趣',
    rank: 26,
    look: make({ skin: 'ragdoll', hat: 'sleepcap', scarf: 'plaid', desk: 'wood' }),
  },
  {
    id: 'jianghu-knight',
    name: '江湖少侠',
    english: 'Wuxia Hero',
    category: '国风节庆',
    rank: 27,
    look: make({ skin: 'classic', hat: 'bamboo', scarf: 'crimson', cape: 'teal', desk: 'mahjong' }),
  },
  {
    id: 'spooky-ghost',
    name: '捣蛋小幽灵',
    english: 'Spooky Ghost',
    category: '奇幻萌趣',
    rank: 28,
    look: make({ skin: 'ghost', hat: 'pumpkin', cape: 'moon', desk: 'bongo' }),
  },
  {
    id: 'captain-pirate',
    name: '海盗船长',
    english: 'Captain Meow',
    category: '热梗二创',
    rank: 29,
    look: make({ skin: 'ginger', hat: 'pirate', face: 'patch', scarf: 'chain', desk: 'bongo' }),
  },
  {
    id: 'santa-bell',
    name: '圣诞铃铛',
    english: 'Holiday Santa',
    category: '国风节庆',
    rank: 30,
    look: make({ skin: 'peach', hat: 'santa', scarf: 'plaid', cape: 'royal', desk: 'wood' }),
  },
]

export function lookOf({ skin, hat, face, scarf, cape, desk }: Look): Look {
  return { skin, hat, face, scarf, cape, desk }
}

export function matches(a: Look, b: Look) {
  return a.skin === b.skin && slots.every((slot) => a[slot] === b[slot])
}

export function searchPresets(items: readonly Preset[], query: string, category: string) {
  const term = query.trim().toLocaleLowerCase()
  return items
    .filter(
      (p) =>
        (!category || category === p.category) &&
        [p.name, p.english, p.category, p.id, String(p.rank)].some((label) =>
          label.toLocaleLowerCase().includes(term),
        ),
    )
    .sort((a, b) => a.rank - b.rank)
}
