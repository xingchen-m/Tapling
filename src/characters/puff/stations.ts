import type { StationCatalog } from '../../shared/stations'

// 键盘和鼠标同时在场，由最近的输入决定用一只爪还是两只爪。
export const puffStations: StationCatalog = {
  defaultMode: () => 'pointer',
  groups: [
    {
      id: 'pointer', desks: ['computer'],
      scene: {
        name: '键鼠搭档', english: 'Desk buddy',
        description: '双爪分区打字，移动鼠标时腾出一只爪。连打后停手，看看它的表情。',
        hint: 'Type with both paws. Move the mouse to free one paw. Try a typing sprint, then pause.',
      },
    },
    {
      id: 'companion', desks: [],
      scene: {
        name: '抱鱼陪伴', english: 'Fish cuddles',
        description: '按键时轻轻踩鱼，点鱼肚子看它抱紧蹬腿。试试摸头，或轻点尾巴。',
        hint: 'Type to knead the fish. Tap its belly for bunny kicks, stroke the head or tap the tail.',
      },
    },
  ],
}
