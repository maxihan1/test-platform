import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  악마가기절중인가,
  악마앞으로가기,
  악마한대치기,
  악마앞칸수로가기,
  맞을때까지폭탄던져기절보기,
  맞을때까지폭탄던져기절시키기,
  폭탄쿨이풀릴때까지,
} from './helpers/combat.helper.js';
import { 무적켜기 } from './helpers/game-call.helper.js';
import { 폭탄쿨보기 } from './helpers/measure.helper.js';
import { 장면이름 } from './helpers/move.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';

const 폭탄쿨 = defineCase({
  tcId: 'CAT-FN-CHAR-006',
  name: '소심한 눈사람 판 Q 키로 폭탄 던진 뒤 0.5초 대기 시 폭탄 아이콘에 "4"가 표시된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 · 폭탄 쿨타임 0'],
  params: null,
  expected: null,
});

const 폭탄기절 = defineCase({
  tcId: 'CAT-FN-CHAR-007',
  name: '소심한 눈사람 판 악마 쪽으로 Q 키 입력 시 맞은 악마가 기절 상태로 변경된다',
  platforms: ['windows'],
  precondition: ['악마 5칸 앞 · 폭탄 쿨타임 0'],
  params: null,
  expected: null,
});

const 기절피해 = defineCase({
  tcId: 'CAT-FN-CHAR-008',
  name: '소심한 눈사람 판 기절한 악마에 Z 키 1회 입력 시 악마 체력이 공격력보다 많이 줄어든다',
  platforms: ['windows'],
  precondition: ['폭탄 맞아 기절한 악마 앞'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-019',
  name: '소심한 눈사람에서 폭탄을 던져 쿨타임과 악마 기절을 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [폭탄쿨, 폭탄기절, 기절피해],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판 진입 · 세계수 무적', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '소심한 눈사람' });
    await 무적켜기(game);
  });

  await test.case(폭탄쿨, async () => {
    await test.step('폭탄 쿨타임 0 대기', async () => {
      await verify('소심한 눈사람 판이 노출된다', (await 장면이름(game)) === 'BossRoom3', true, { blocker: true });
      await verify('폭탄 쿨타임이 0 으로 표시된다', await 폭탄쿨이풀릴때까지(game), true, { blocker: true });
    });
    await test.step('Q 키로 폭탄 던진 뒤 0.5초 대기', async () => {
      const 본 = await 폭탄쿨보기(game, 0.5);
      await verify('폭탄 아이콘에 "4"가 표시된다', 본.글자, '4');
    });
    await test.step('폭탄 재사용 대기', async () => {
      await verify('폭탄 쿨타임이 0 으로 표시된다', await 폭탄쿨이풀릴때까지(game), true, { blocker: true });
    });
    await test.step('Q 키로 폭탄 던진 뒤 2.5초 대기', async () => {
      const 본 = await 폭탄쿨보기(game, 2.5);
      await verify('폭탄 아이콘에 "2"가 표시된다', 본.글자, '2');
    });
  });

  await test.case(폭탄기절, async () => {
    let 악마: string | null = null;
    await test.step('악마 5칸 앞으로 이동', async () => {
      await verify('폭탄 쿨타임이 0 으로 표시된다', await 폭탄쿨이풀릴때까지(game), true, { blocker: true });
      악마 = await 악마앞칸수로가기(game, 5, 60);
      await verify('악마가 5칸 앞에 노출된다', 악마 !== null, true, { blocker: true });
    });
    await test.step('악마 쪽으로 Q 키 입력', async () => {
      await verify('맞은 악마가 기절 상태로 변경된다', 악마 !== null && (await 맞을때까지폭탄던져기절보기(game, 악마)), true);
    });
  });

  await test.case(기절피해, async () => {
    let 악마: string | null = null;
    await test.step('악마에 폭탄 던져 기절시키기', async () => {
      await verify('폭탄 쿨타임이 0 으로 표시된다', await 폭탄쿨이풀릴때까지(game), true, { blocker: true });
      악마 = await 악마앞칸수로가기(game, 5, 60);
      await verify('악마가 5칸 앞에 노출된다', 악마 !== null, true, { blocker: true });
      악마 = 악마 === null ? null : await 맞을때까지폭탄던져기절시키기(game, 악마);
      await verify('맞은 악마가 기절 상태로 변경된다', 악마 !== null, true, { blocker: true });
    });
    await test.step('기절한 악마 앞으로 이동', async () => {
      const 도착 = 악마 !== null && (await 악마앞으로가기(game, 악마));
      await verify('기절한 악마 앞에 고양이가 노출된다', 도착 && 악마 !== null && (await 악마가기절중인가(game, 악마)), true, { blocker: true });
    });
    await test.step('기절한 악마에 Z 키 1회 입력', async () => {
      const 친값 = 악마 === null ? null : await 악마한대치기(game, 악마);
      await verify('악마 체력이 공격력보다 많이 줄어든다', 친값 !== null && 친값.체력앞 - 친값.체력뒤 > 친값.공격력, true);
    });
  });
});
