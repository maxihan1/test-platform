import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 발밑알림보이는초 } from './helpers/alarm.helper.js';
import { 지금장면, 판에들어가기 } from './helpers/flow.helper.js';
import { 식물종류, 식물칸읽기 } from './helpers/pool-read.helper.js';

const 성장효과 = defineCase({
  tcId: 'CGP-FN-103',
  name: '식물 다섯의 레벨 1 · 레벨 5 값을 읽으면 아기별꽃은 레벨 5 가 레벨 1 보다 더 많은 악마를 공격한다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  elements: ['plant:Sniper_Level1', 'plant:Sniper_Level5', 'plant:Poisoner_Level1', 'plant:Poisoner_Level5', 'plant:Blaster_Level1', 'plant:Blaster_Level5', 'plant:RedFlower_Level1', 'plant:RedFlower_Level5', 'plant:Mushroom_Level1', 'plant:Mushroom_Level5'],
  params: null,
  expected: null,
});

const 발밑알림 = defineCase({
  tcId: 'CGP-FN-847',
  name: '길 위에서 X 를 두 번 눌러 「설치할 수 없습니다」 알림을 띄우면 고양이 발밑 알림 글이 2초 동안 보인다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  elements: ['ui:PersonalWorldHud'],
  params: null,
  expected: z.object({
    보이는초: z.number().describe('발밑 알림 글이 떠 있는 시간(초)').default(2),
    허용오차초: z.number().describe('측정 허용 오차(초) — 원격 조작 지연').default(0.6),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-040',
  name: '식물 성장 효과와 발밑 알림 글',
  platforms: ['windows'],
  precondition: [],
  cases: [성장효과, 발밑알림],
});

test(procedure, async ({ game }) => {
  await test.case(성장효과, async () => {
    await test.step('첫 맵 「소심한 눈사람」에 들어간다', async () => {
      await 판에들어가기(game, { 맵: '소심한 눈사람' });
      await verify('첫 맵 스테이지가 열려 있다', await 지금장면(game), 'BossRoom3', { blocker: true });
    });
    const 값 = { 별꽃1: NaN, 별꽃5: NaN, 독1: NaN, 독5: NaN, 씨앗1: NaN, 씨앗5: NaN, 불꽃1: NaN, 불꽃5: NaN, 버섯수1: NaN, 버섯수5: NaN, 느림1: NaN, 느림5: NaN };
    await test.step('식물 다섯의 레벨 1 · 레벨 5 값을 읽는다', async () => {
      값.별꽃1 = await 식물칸읽기(game, 식물종류.아기별꽃, 1, 'TargetNum');
      값.별꽃5 = await 식물칸읽기(game, 식물종류.아기별꽃, 5, 'TargetNum');
      값.독1 = await 식물칸읽기(game, 식물종류.독뿡이, 1, 'Damage');
      값.독5 = await 식물칸읽기(game, 식물종류.독뿡이, 5, 'Damage');
      값.씨앗1 = await 식물칸읽기(game, 식물종류.쌍둥이꽃, 1, 'ShotNum');
      값.씨앗5 = await 식물칸읽기(game, 식물종류.쌍둥이꽃, 5, 'ShotNum');
      값.불꽃1 = await 식물칸읽기(game, 식물종류.불꽃, 1, 'Damage');
      값.불꽃5 = await 식물칸읽기(game, 식물종류.불꽃, 5, 'Damage');
      값.버섯수1 = await 식물칸읽기(game, 식물종류.눈버섯, 1, 'TargetNum');
      값.버섯수5 = await 식물칸읽기(game, 식물종류.눈버섯, 5, 'TargetNum');
      값.느림1 = await 식물칸읽기(game, 식물종류.눈버섯, 1, 'Damage');
      값.느림5 = await 식물칸읽기(game, 식물종류.눈버섯, 5, 'Damage');
    });
    await test.step('레벨 1 과 레벨 5 값을 비교한다', async () => {
      await verify('아기별꽃은 레벨 5 가 레벨 1 보다 더 많은 악마를 공격한다', 값.별꽃5 > 값.별꽃1, true);
      await verify('독뿡이는 레벨 5 가 레벨 1 보다 더 많은 독을 부여한다', 값.독5 > 값.독1, true);
      await verify('쌍둥이 꽃은 레벨 5 가 레벨 1 보다 더 많은 씨앗을 날린다', 값.씨앗5 > 값.씨앗1, true);
      await verify('불꽃은 레벨 5 가 레벨 1 보다 더 크게 터진다', 값.불꽃5 > 값.불꽃1, true);
      await verify('눈 버섯은 레벨 5 가 레벨 1 보다 더 많은 악마를 느리게 만든다', 값.버섯수5 > 값.버섯수1, true);
      await verify('눈 버섯은 레벨 5 가 레벨 1 보다 악마를 더 느리게 만든다', 값.느림5 > 값.느림1, true);
    });
  });

  await test.case(발밑알림, async ({ expected }) => {
    let 초 = NaN;
    await test.step('길 위에서 X 를 두 번 눌러 「설치할 수 없습니다」 알림을 띄운다', async () => {
      if ((await 지금장면(game)) !== 'BossRoom3') await 판에들어가기(game, { 맵: '소심한 눈사람' });
      초 = await 발밑알림보이는초(game);
    });
    await test.step('발밑 알림 글이 떠 있는 시간을 확인한다', async () => {
      const 판정초 = Math.abs(초 - expected.보이는초) <= expected.허용오차초 ? expected.보이는초 : Number(초.toFixed(1));
      await verify('고양이 발밑 알림 글이 2초 동안 보인다', 판정초, expected.보이는초);
    });
  });
});
