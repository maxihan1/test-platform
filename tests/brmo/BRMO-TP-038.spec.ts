import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 단독던전으로 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 감정표현막대창 } from './pages/emote.page.js';

const 단추글 = defineCase({
  tcId: 'BRMO-FN-EMOTE-004',
  name: '던전 감정 표현 막대 단추 글 읽기 시 단추가 "CHEER" · "DANCE" · "WAVE" · "SIT" 로 표시된다',
  platforms: ['android'],
  precondition: ['감정 표현 막대 열림 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 키번호 = defineCase({
  tcId: 'BRMO-FN-EMOTE-005',
  name: '던전 단추 아래 키 번호 읽기 시 단추 아래 키 번호가 5 · 6 · 7 · 8 로 표시된다',
  platforms: ['android'],
  precondition: ['감정 표현 막대 열림 상태'],
  params: null,
  expected: null,
});

const 손흔들기 = defineCase({
  tcId: 'BRMO-FN-EMOTE-002',
  name: '던전 [WAVE] 버튼 선택 시 감정 표현 막대가 닫힌다',
  platforms: ['android'],
  precondition: ['감정 표현 막대 열림 상태'],
  params: null,
  expected: null,
});

const 다시누르기 = defineCase({
  tcId: 'BRMO-FN-EMOTE-003',
  name: '던전 [감정] 버튼 다시 선택 시 감정 표현 막대가 닫힌다',
  platforms: ['android'],
  precondition: ['감정 표현 막대 열림 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-038',
  name: '감정 표현 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [단추글, 키번호, 손흔들기, 다시누르기],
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

  const 막대열기 = async (): Promise<감정표현막대창> => {
    await 단독던전으로(game, admin, 일반, 0);
    return 감정표현막대창.열기(game);
  };

  await test.case(단추글, async () => {
    await test.step('감정 표현 막대 단추 글 읽기', async () => {
      const 막대 = await 막대열기();
      await verify('감정 표현 막대 열림 상태', await 감정표현막대창.열렸나(game), true, { blocker: true });
      await verify('단추가 "CHEER" · "DANCE" · "WAVE" · "SIT" 로 표시된다', (await 막대.단추글들()).join(' · '), 'CHEER · DANCE · WAVE · SIT');
    });
  });

  await test.case(키번호, async () => {
    await test.step('단추 아래 키 번호 읽기', async () => {
      const 막대 = await 막대열기();
      await verify('감정 표현 막대 열림 상태', await 감정표현막대창.열렸나(game), true, { blocker: true });
      await verify('단추 아래 키 번호가 5 · 6 · 7 · 8 로 표시된다', (await 막대.키번호들()).join(' · '), '5 · 6 · 7 · 8');
    });
  });

  await test.case(손흔들기, async () => {
    await test.step('[WAVE] 버튼 선택', async () => {
      const 막대 = await 막대열기();
      await verify('감정 표현 막대 열림 상태', await 감정표현막대창.열렸나(game), true, { blocker: true });
      await 막대.감정누르기('WAVE');
      await verify('감정 표현 막대가 닫힌다', await 막대.닫혔나(), true);
    });
  });

  await test.case(다시누르기, async () => {
    await test.step('[감정] 버튼 다시 선택', async () => {
      const 막대 = await 막대열기();
      await verify('감정 표현 막대 열림 상태', await 감정표현막대창.열렸나(game), true, { blocker: true });
      await 막대.감정버튼다시누르기();
      await verify('감정 표현 막대가 닫힌다', await 막대.닫혔나(), true);
    });
  });
});
