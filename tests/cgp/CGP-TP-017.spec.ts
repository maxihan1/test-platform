import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고기바뀔때까지, 미리보기닫기, 못심는자리시도, 자리판정, 헛회수시도 } from './helpers/case-plant.helper.js';
import { 판에들어가기 } from './helpers/flow.helper.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 장식곁 = defineCase({
  tcId: 'CGP-FN-806',
  name: '첫 맵 시작 자리 둘레 장식 곁에서 심으려 하면 식물이 심기지 않는다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: null,
});

const 설치불가안내 = defineCase({
  tcId: 'CGP-FN-822',
  name: '스테이지에서 식물을 심을 수 없는 자리에서 X 를 두 번 누르면 「이 곳에는 설치할 수 없습니다」 안내가 뜬다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: null,
});

const 안내사라짐 = defineCase({
  tcId: 'CGP-FN-823',
  name: '「이 곳에는 설치할 수 없습니다」 안내가 뜨면 10초 안에 사라진다',
  platforms: ['windows'],
  precondition: ['「이 곳에는 설치할 수 없습니다」 안내가 떴다'],
  params: null,
  expected: z.object({
    한도초: z.number().describe('안내가 사라질 때까지 기다리는 한도(초)').default(10),
  }),
});

const 고기그대로 = defineCase({
  tcId: 'CGP-FN-804',
  name: '식물이 심기지 않는 자리에서 X 를 누르면 고기가 줄지 않는다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: null,
});

const 빈자리회수 = defineCase({
  tcId: 'CGP-FN-665',
  name: '근처에 식물이 없는 자리에서 F 를 누르면 고기가 그대로다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: null,
});

const 못심는곳 = defineCase({
  tcId: 'CGP-FN-664',
  name: '길 위에서 X 로 심으려 하면 식물이 심기지 않는다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다', '심은 식물이 하나 있다'],
  held: '보류 — 첫 맵의 물가와 바위 곁 자리를 모른다(해 본 것: 20261130004458647-빠진칸살펴보기.json · /Water 위치만 읽히고 심기 막는 범위는 못 읽음 1번)',
  params: z.object({
    물가자리: z.string().describe('첫 맵 물가에서 심기를 해 볼 자리 — 「x,z」 꼴'),
    바위자리: z.string().describe('첫 맵 바위 곁에서 심기를 해 볼 자리 — 「x,z」 꼴'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-017',
  name: '심을 수 없는 자리 — 안내와 고기',
  platforms: ['windows'],
  precondition: [],
  cases: [장식곁, 설치불가안내, 안내사라짐, 고기그대로, 빈자리회수, 못심는곳],
});

const 장식자리: [number, number] = [19.5, 30.0];
const 경유: [number, number][] = [[24.6, 27.2]];
const 길위: [number, number] = [24.4, 22];

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(장식곁, async () => {
    await test.step('첫 맵 스테이지를 준비한다', async () => {
      const 판 = await 판에들어가기(game);
      await verify('첫 맵 스테이지가 열려 있다', await 판.열렸나(), true, { blocker: true });
    });
    await test.step('첫 맵 시작 자리 둘레 장식 곁에서 X 로 미리보기를 연다', async () => {
      const 판정 = await 자리판정(game, 장식자리);
      await verify('X 로 심기 미리보기가 뜬다', 판정.미리보기떴나, true, { blocker: true });
      await verify('첫 맵 시작 자리 둘레 장식 곁에서 심으려 하면 식물이 심기지 않는다', 판정.심김, false);
    });
  });

  await test.case(설치불가안내, async () => {
    await test.step('첫 맵 스테이지가 열린 상태에서 길 위로 간다', async () => {
      await new 스테이지화면(game).열릴때까지(10_000);
      await 미리보기닫기(game);
    });
    await test.step('심을 수 없는 길 위에서 X 를 두 번 누른다', async () => {
      const 시도 = await 못심는자리시도(game, 경유, 길위);
      await verify('스테이지에서 식물을 심을 수 없는 자리에서 X 를 두 번 누르면 「이 곳에는 설치할 수 없습니다」 안내가 뜬다', 시도.안내떴나, true);
    });
  });

  await test.case(안내사라짐, async ({ expected }) => {
    await test.step('안내가 뜬 상태를 준비한다', async () => {
      const 시도 = await 못심는자리시도(game, 경유, 길위);
      await verify('「이 곳에는 설치할 수 없습니다」 안내가 떴다', 시도.안내떴나, true, { blocker: true });
    });
    await test.step('안내가 사라질 때까지 기다린다', async () => {
      const 사라짐 = await new 스테이지화면(game).설치불가안내사라졌나(expected.한도초 * 1_000);
      await verify('「이 곳에는 설치할 수 없습니다」 안내가 뜨면 10초 안에 사라진다', 사라짐, true);
    });
  });

  await test.case(고기그대로, async () => {
    await test.step('심을 수 없는 자리에서 X 를 두 번 누른 뒤 고기를 확인한다', async () => {
      const 시도 = await 못심는자리시도(game, 경유, 길위);
      const 뒤 = await 고기바뀔때까지(game, 시도.고기앞, 2_000);
      await verify('식물이 심기지 않는 자리에서 X 를 누르면 고기가 줄지 않는다', 시도.고기앞 - 뒤, 0);
    });
  });

  await test.case(빈자리회수, async () => {
    await test.step('근처에 식물이 없는 자리에서 F 를 누른다', async () => {
      const 앞식물 = await 헛회수시도(game);
      await verify('첫 맵 스테이지에 식물이 없다', 앞식물.식물수, 0, { blocker: true });
      await verify('근처에 식물이 없는 자리에서 F 를 누르면 고기가 그대로다', 앞식물.고기앞 - 앞식물.고기뒤, 0);
    });
  });
  await test.case(못심는곳, async ({ params }) => {
    const 자리로 = (글: string): [number, number] => {
      const [x, z] = 글.split(',').map(Number);
      return [x ?? NaN, z ?? NaN];
    };
    await test.step('길 위에서 X 로 심기 미리보기를 연다', async () => {
      await verify('길 위에서 X 로 심으려 하면 식물이 심기지 않는다', (await 자리판정(game, 길위)).심김, false);
    });
    await test.step('물가에서 X 로 심기 미리보기를 연다', async () => {
      await verify('물 위에서는 식물을 심을 수 없다', (await 자리판정(game, 자리로(params.물가자리))).심김, false);
    });
    await test.step('바위 곁에서 X 로 심기 미리보기를 연다', async () => {
      await verify('바위가 있는 곳에서는 식물을 심을 수 없다', (await 자리판정(game, 자리로(params.바위자리))).심김, false);
    });
    await test.step('세계수 옆에서 X 로 심기 미리보기를 연다', async () => {
      await verify('세계수 옆에서는 식물을 심을 수 없다', (await 자리판정(game, [22.9, 32.6])).심김, false);
    });
    await test.step('심은 식물과 겹치는 자리에서 X 로 심기 미리보기를 연다', async () => {
      const 식물 = (await new 스테이지화면(game).심긴식물들())[0];
      const 곳: [number, number] = 식물 === undefined ? [NaN, NaN] : [식물.x, 식물.z];
      await verify('식물끼리 겹치는 곳에서는 식물을 심을 수 없다', (await 자리판정(game, 곳)).빈자리, false);
    });
  });
});
