import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 단독던전으로, 던전인원, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 들기 = defineCase({
  tcId: 'BRMO-FN-ACT-010',
  name: '던전 항아리 선택 시 [공격] 버튼 이름이 "들기"로 표시된다',
  platforms: ['android'],
  precondition: ['항아리 1개 소환 상태'],
  elements: ['skill:들기'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 떼면사라짐 = defineCase({
  tcId: 'BRMO-FN-ACT-015',
  name: '던전 [공격] 버튼 길게 누르기 뒤 떼기 시 스킬 설명 말풍선이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 말풍선시각 = defineCase({
  tcId: 'BRMO-FN-ACT-014',
  name: '던전 [공격] 버튼 길게 누르기 뒤 말풍선이 뜬 시각 읽기 시 말풍선이 0.5초쯤 뒤에 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 말풍선이 뜨기까지 0.5초 안팎이 걸린다 · 화면 false)',
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-036',
  name: '행동 버튼 — 던전에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [들기, 떼면사라짐, 말풍선시각],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 단독인원글 = async (): Promise<string> => `${await 지금장면(game)} ${String(await 던전인원(admin))}명`;

  await test.case(들기, async () => {
    await test.step('항아리 선택', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('항아리 1개 소환 상태', await 한마리만부르기(game, 'pot'), 1, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      await 던전.대상고르기(던전화면.항아리);
      await verify('[공격] 버튼 이름이 "들기"로 표시된다', await 던전.행동단추글(0), '들기');
    });
  });

  await test.case(떼면사라짐, async () => {
    await test.step('[공격] 버튼 길게 누르기 뒤 떼기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 손가락 = await 던전.행동단추눌러두기(0);
      try {
        await verify('떼기 전에 스킬 설명 말풍선이 먼저 노출된다', await 던전.말풍선뜰때까지(3), true, { blocker: true });
      } finally {
        await 던전.손떼기(손가락);
      }
      await verify('스킬 설명 말풍선이 노출되지 않는다', await 던전.말풍선사라질때까지(3), true);
    });
  });

  await test.case(말풍선시각, async () => {
    await test.step('[공격] 버튼 길게 누르기 뒤 말풍선이 뜬 시각 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      const 던전 = await 던전화면.열기(game);
      const 손가락 = await 던전.행동단추눌러두기(0);
      let 초: number | null = null;
      try {
        초 = await 던전.말풍선뜬초(3);
      } finally {
        await 던전.손떼기(손가락);
      }
      const 뜸 = await verify('말풍선이 노출된다', 초 !== null, true);
      const 때 = await verify('말풍선이 뜨기까지 0.5초 안팎이 걸린다', 초 !== null && Math.abs(초 - 0.5) <= 0.1, true);
      await verify('말풍선이 0.5초쯤 뒤에 노출된다', 뜸 && 때, true);
    });
  });
});
