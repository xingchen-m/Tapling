export interface PuffSkin {
  name: string
  english: string
  backdrop: string
  body: string
  fur: string
  cheek: string
  ink: string
  mouth: string
  sweat: string
  pad: string
  deskTop: string
  deskSide: string
  keyFill: string
  keyAccent: string
}

export const puffSkins = {
  cream: {
    name: '原味奶咖',
    english: 'Milk Tea',
    backdrop: '#f5ebe0',
    body: '#ffffff',
    fur: '#e5caa7',
    cheek: '#f5d0c0',
    ink: '#593422',
    mouth: '#ff7a7a',
    sweat: '#2b67d1',
    pad: '#f2b8a8',
    deskTop: '#f7eee2',
    deskSide: '#e4cfb6',
    keyFill: '#fffdf9',
    keyAccent: '#ffd1a8',
  },
  caramel: {
    name: '焦糖布丁',
    english: 'Caramel',
    backdrop: '#fcebd2',
    body: '#fff6e4',
    fur: '#df9a52',
    cheek: '#f6b89e',
    ink: '#5a3118',
    mouth: '#ff726a',
    sweat: '#2f6ad9',
    pad: '#f0a695',
    deskTop: '#fae6c8',
    deskSide: '#dfb886',
    keyFill: '#fffaf0',
    keyAccent: '#ffc078',
  },
  matcha: {
    name: '抹茶麻薯',
    english: 'Matcha',
    backdrop: '#e2f0df',
    body: '#f7fbf2',
    fur: '#9ec99b',
    cheek: '#f4c6c6',
    ink: '#2d4a34',
    mouth: '#ff7d82',
    sweat: '#3578d4',
    pad: '#f2b6bc',
    deskTop: '#edf5e9',
    deskSide: '#c3d9bc',
    keyFill: '#fcfff9',
    keyAccent: '#a9e3a3',
  },
  berry: {
    name: '草莓大福',
    english: 'Berry',
    backdrop: '#fbe1e8',
    body: '#fff7f9',
    fur: '#f5a9be',
    cheek: '#ffbfd0',
    ink: '#692d45',
    mouth: '#ff6e84',
    sweat: '#3370e0',
    pad: '#f7a8be',
    deskTop: '#fcebf0',
    deskSide: '#ebc1cf',
    keyFill: '#fffafb',
    keyAccent: '#ffadc4',
  },
  soot: {
    name: '煤球小猫',
    english: 'Soot',
    backdrop: '#e1dfea',
    body: '#3b3844',
    fur: '#5a5568',
    cheek: '#d98c9c',
    ink: '#1a1820',
    mouth: '#ff7b8a',
    sweat: '#5ea2ff',
    pad: '#d99aa8',
    deskTop: '#ebe9f2',
    deskSide: '#c5c0d4',
    keyFill: '#f9f8fc',
    keyAccent: '#a89dff',
  },
} as const satisfies Record<string, PuffSkin>

export type PuffSkinId = keyof typeof puffSkins
