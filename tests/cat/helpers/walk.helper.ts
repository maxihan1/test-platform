import type { GameDriver } from '@platform/kit';
import type { 맵걷기손, 선자리 } from '@platform/kit/parts';

import { 걸어가기, 고양이, 위치, 장면이름 } from './move.helper.js';

const 방향키 = { 오른쪽: 'RightArrow', 왼쪽: 'LeftArrow', 위: 'UpArrow', 아래: 'DownArrow' } as const;
const 떨어진고기 = "//*[contains(@name,'MeatDrop(Clone)')]";
const 고기줍는거리 = 1.6;
const 걷기한도초 = 40;
const 닿은거리 = 0.45;

async function 높이까지(game: GameDriver): Promise<선자리 | null> {
  const 수 = (JSON.stringify(await game.get(고양이, 'Transform.position')).match(/-?\d+(\.\d+)?(e-?\d+)?/gi) ?? []).map(Number);
  return 수.length === 3 ? [수[0], 수[1], 수[2]] : null;
}

export function 맵걷기도우미(game: GameDriver): 맵걷기손 {
  return {
    자리: () => 높이까지(game),
    장면: () => 장면이름(game),
    걷기: async (p) => (await 걸어가기(game, p[0], p[1], 걷기한도초, 닿은거리)).닿음,
    밀기: (방향, ms) => game.key(방향키[방향], { duration: ms / 1000 }),
    물건들: async () => {
      const 고기들 = (await game.findAll(떨어진고기)) as { path: string }[];
      const 답: { 이름: string; 자리: [number, number]; 거리: number }[] = [];
      for (const 고기 of 고기들) {
        const 자리 = await 위치(game, 고기.path).catch(() => null);
        if (자리 !== null) 답.push({ 이름: '떨어진 고기', 자리, 거리: 고기줍는거리 });
      }
      return 답;
    },
  };
}
