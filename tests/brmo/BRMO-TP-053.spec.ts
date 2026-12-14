import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM전리품줄, 단독던전으로, 던전인원, 서버가방개수, 서버가방바뀔때까지, 알림들, 새알림띠기다리기, 지금구역 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM보스처치, GM순간이동, GM전리품 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

const 불꽃의검 = defineCase({
  tcId: 'BRMO-FN-REWARD-005',
  name: '던전 보스 임프 처치 시 가방에 "불꽃의 검"이 1개 늘어 표시된다',
  platforms: ['android'],
  precondition: ['보스 전리품 "불꽃의 검" 고정 상태'],
  techniques: ['경계값 분석'],
  elements: ['item:불꽃의 검', 'monster:ImpBoss'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 불꽃의검없음 = defineCase({
  tcId: 'BRMO-FN-REWARD-006',
  name: '던전 전리품 없음 고정 뒤 보스 임프 처치 시 가방에 "불꽃의 검"이 늘지 않는다',
  platforms: ['android'],
  precondition: ['보스 전리품 없음 고정 상태'],
  techniques: ['동등 분할'],
  elements: ['item:불꽃의 검', 'monster:ImpBoss'],
  params: null,
  expected: null,
});

const 보스알림 = defineCase({
  tcId: 'BRMO-FN-REWARD-009',
  name: '던전 보스 임프 처치 후 알림 읽기 시 "보스 처치! 획득" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['보스 방 단독 진입 상태'],
  elements: ['monster:ImpBoss'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-053',
  name: '처치 보상 — 던전에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [불꽃의검, 불꽃의검없음, 보스알림],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('전리품 고정을 풀고 봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    if (['로비', '던전'].includes(await 지금장면(game))) await GM전리품(game, 'off');
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(불꽃의검, async () => {
    await test.step('보스 임프 처치', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('보스 전리품 "불꽃의 검" 고정 상태', await GM전리품줄(game, '불꽃의 검'), '[GM] loot 불꽃의 검', { blocker: true });
      await GM순간이동(game, 'boss');
      const 앞 = await 서버가방개수(admin, 일반.아이디, '불꽃의 검');
      await GM보스처치(game);
      await verify('가방에 "불꽃의 검"이 1개 늘어 표시된다', (await 서버가방바뀔때까지(admin, 일반.아이디, '불꽃의 검', 앞, 25)) - 앞, 1);
    });
  });

  await test.case(불꽃의검없음, async () => {
    await test.step('전리품 없음 고정 뒤 보스 임프 처치', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('보스 전리품 없음 고정 상태', await GM전리품줄(game, 'none'), '[GM] loot none', { blocker: true });
      await GM순간이동(game, 'boss');
      const 앞 = await 서버가방개수(admin, 일반.아이디, '불꽃의 검');
      await GM보스처치(game);
      await verify('가방에 "불꽃의 검"이 늘지 않는다', await 서버가방바뀔때까지(admin, 일반.아이디, '불꽃의 검', 앞, 25), 앞);
    });
  });

  await test.case(보스알림, async () => {
    await test.step('보스 임프 처치 후 알림 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await GM전리품(game, 'off');
      await GM순간이동(game, 'boss');
      await verify('보스 방 단독 진입 상태', `${await 지금구역(game)} ${String(await 던전인원(admin))}명`, '보스 방 1명', { blocker: true });
      const 앞 = await 알림들(game);
      await GM보스처치(game);
      await verify('"보스 처치! 획득" 알림이 노출된다', await 새알림띠기다리기(game, 앞, '보스 처치', 10), '보스 처치! 획득');
    });
  });
});
