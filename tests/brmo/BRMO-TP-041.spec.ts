import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 단독던전으로, 던전인원, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 마법사말풍선 = defineCase({
  tcId: 'BRMO-FN-SKILL-025',
  name: '던전 마법사 [공격] 버튼 길게 누르기 중 말풍선 글 읽기 시 말풍선에 "마력탄 — 빗나가지 않는 마력탄을 쏩니다. 피해는 작지만 멀리서도 맞힙니다" 가 노출된다',
  platforms: ['android'],
  precondition: ['마법사 던전 단독 진입 상태'],
  elements: ['skill:마력탄'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 도적말풍선 = defineCase({
  tcId: 'BRMO-FN-SKILL-026',
  name: '던전 도적 [공격] 버튼 길게 누르기 중 말풍선 글 읽기 시 말풍선에 "급소 찌르기 — 칼로 급소를 정확히 찌릅니다. 느리지만 치명적입니다" 가 노출된다',
  platforms: ['android'],
  precondition: ['도적 던전 단독 진입 상태'],
  elements: ['skill:급소 찌르기'],
  params: null,
  expected: null,
});

const 질주 = defineCase({
  tcId: 'BRMO-FN-SKILL-022',
  name: '던전 임프 선택 후 [스킬 1] 버튼 선택 시 쓴스킬이 "질주 공격" 으로 표시된다',
  platforms: ['android'],
  precondition: ['도적 · 임프 1마리 소환 상태'],
  elements: ['class:Rogue', 'skill:질주 공격', 'monster:Imp'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-041',
  name: '스킬 — 던전에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [마법사말풍선, 도적말풍선, 질주],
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

  const 직업인원글 = async (자리번호: number): Promise<string> => {
    await 단독던전으로(game, admin, 일반, 자리번호, true);
    return `${(await GM상태(game))['직업'] ?? ''} ${await 지금장면(game)} ${String(await 던전인원(admin))}명`;
  };
  const 말풍선읽기 = async (): Promise<string | null> => {
    const 던전 = await 던전화면.열기(game);
    const 손가락 = await 던전.행동단추눌러두기(0);
    try {
      await 던전.말풍선뜰때까지(3);
      return await 던전.말풍선글();
    } finally {
      await 던전.손떼기(손가락);
    }
  };

  await test.case(마법사말풍선, async () => {
    await test.step('마법사 [공격] 버튼 길게 누르기 중 말풍선 글 읽기', async () => {
      await verify('마법사 던전 단독 진입 상태', await 직업인원글(4), '마법사 던전 1명', { blocker: true });
      await verify('말풍선에 "마력탄 — 빗나가지 않는 마력탄을 쏩니다. 피해는 작지만 멀리서도 맞힙니다" 가 노출된다', await 말풍선읽기(), '마력탄 — 빗나가지 않는 마력탄을 쏩니다. 피해는 작지만 멀리서도 맞힙니다');
    });
  });

  await test.case(도적말풍선, async () => {
    await test.step('도적 [공격] 버튼 길게 누르기 중 말풍선 글 읽기', async () => {
      await verify('도적 던전 단독 진입 상태', await 직업인원글(6), '도적 던전 1명', { blocker: true });
      await verify('말풍선에 "급소 찌르기 — 칼로 급소를 정확히 찌릅니다. 느리지만 치명적입니다" 가 노출된다', await 말풍선읽기(), '급소 찌르기 — 칼로 급소를 정확히 찌릅니다. 느리지만 치명적입니다');
    });
  });

  await test.case(질주, async () => {
    await test.step('임프 선택 후 [스킬 1] 버튼 선택', async () => {
      await 단독던전으로(game, admin, 일반, 6, true);
      const 임프수 = await 한마리만부르기(game, 'imp');
      const 직업 = (await GM상태(game))['직업'] ?? '';
      await verify('도적 · 임프 1마리 소환 상태', `${직업} · 임프 ${String(임프수)}마리`, '도적 · 임프 1마리', { blocker: true });
      await (await 던전화면.열기(game)).대상스킬(던전화면.임프, 1);
      await verify('쓴스킬이 "질주 공격" 으로 표시된다', (await GM상태(game))['쓴스킬'] ?? null, '질주 공격');
    });
  });
});
