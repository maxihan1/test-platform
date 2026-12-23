import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import type { GameDriver } from '@platform/kit';

import { 쉬기 } from './helpers/move.helper.js';
import { 마을2웨이브넘기기 } from './helpers/stage-flow.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 판화면 } from './pages/stage-hud.page.js';

const 큰유령주소 = "/PooledObjectsRoot/*/*[contains(@name,'MonsterGhostBig')]";

async function 큰유령체력(game: GameDriver, 주소: string): Promise<number | null> {
  try {
    return Number(await game.get(주소, 'MonsterNetworkHP.HP.Value'));
  } catch (오류) {
    if ((await game.find(주소)) === null) return null;
    throw 오류;
  }
}

async function 살아있는큰유령(game: GameDriver): Promise<Map<string, string>> {
  const 살아있음 = new Map<string, string>();
  for (const 개체 of await game.findAll(큰유령주소)) {
    if (!/\(Clone\)(\[\d+\])?$/.test(개체.path.split('/').pop() ?? '')) continue;
    const 체력 = await 큰유령체력(game, 개체.path);
    if (체력 !== null && 체력 > 0) 살아있음.set(개체.path, 개체.path.split('/')[2] ?? '');
  }
  return 살아있음;
}

async function 새로나온큰유령종류(game: GameDriver, 그때있던: Set<string>, 한도초: number): Promise<string[]> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 지금 = await 살아있는큰유령(game);
    for (const 주소 of [...그때있던]) if (!지금.has(주소)) 그때있던.delete(주소);
    const 종류 = new Set<string>();
    for (const [주소, 이름] of 지금) if (!그때있던.has(주소)) 종류.add(이름);
    if (종류.size > 0 || Date.now() >= 끝) return [...종류];
    await 쉬기(1000);
  }
}

const 큰유령 = defineCase({
  tcId: 'CAT-FN-STAGE-017',
  name: '고양이 마을 2 판 다섯째 웨이브 시작까지 대기 시 다섯째 웨이브에 고양이 마을 2 큰 유령이 나온다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판'],
  elements: ['wave:MonsterSpawner@BossRoom1_2:웨이브5큰유령'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-024',
  name: '고양이 마을 2 다섯째 웨이브 출현을 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [큰유령],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('고양이 마을 2 판 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '고양이 마을 2' });
  });

  await test.case(큰유령, async () => {
    let 그때있던큰유령 = new Set<string>();
    await test.step('넷째 웨이브까지 넘기기', async () => {
      await 마을2웨이브넘기기(game, 4);
    });
    await test.step('다섯째 웨이브로 넘기고 그때 남아 있는 큰 유령 기억', async () => {
      await 마을2웨이브넘기기(game, 5);
      그때있던큰유령 = new Set((await 살아있는큰유령(game)).keys());
    });
    await test.step('다섯째 웨이브 시작까지 대기', async () => {
      const 판 = await 판화면.지금(game);
      await verify('웨이브 5/6 이 표시된다', await 판.웨이브글(), '5/6', { blocker: true });
      const 종류들 = await 새로나온큰유령종류(game, 그때있던큰유령, 60);
      await verify('다섯째 웨이브에 고양이 마을 2 큰 유령이 나온다', 종류들.some((종류) => 종류.startsWith('B1_2_MonsterGhostBig')), true);
    });
  });
});
