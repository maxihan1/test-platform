import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM스킬표, 스킬글, type 스킬값 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

const 은신 = defineCase({
  tcId: 'BRMO-FN-SKILL-017',
  name: '로비 "/gm data skill" 의 "은신" 값 읽기 시 "은신" 이 기본 수치 0 · 재사용 0초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:은신'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 들기 = defineCase({
  tcId: 'BRMO-FN-SKILL-019',
  name: '로비 "/gm data skill" 의 "들기" 값 읽기 시 "들기" 가 사거리 2 · 재사용 1.5초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:들기'],
  params: null,
  expected: null,
});

const 내려놓기 = defineCase({
  tcId: 'BRMO-FN-SKILL-020',
  name: '로비 "/gm data skill" 의 "내려놓기" 값 읽기 시 "내려놓기" 가 사거리 2 · 재사용 1.5초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:내려놓기'],
  params: null,
  expected: null,
});

const 부활값 = defineCase({
  tcId: 'BRMO-FN-SKILL-018',
  name: '로비 "/gm data skill" 의 "부활" 값 읽기 시 "부활" 이 체력 400 · 사거리 2 · 재사용 0초로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['skill:부활'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-043',
  name: '스킬 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [은신, 들기, 내려놓기, 부활값],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  let 표: Record<string, 스킬값> = {};

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(은신, async () => {
    await test.step('"/gm data skill" 의 "은신" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      표 = await GM스킬표(game);
      const 값 = 표['은신'];
      await verify('"은신" 이 기본 수치 0 · 재사용 0초로 표시된다', 값 === undefined ? null : `기본 수치 ${String(값.값)} · 재사용 ${String(값.재사용초)}초`, '기본 수치 0 · 재사용 0초');
    });
  });

  await test.case(들기, async () => {
    await test.step('"/gm data skill" 의 "들기" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['들기'] === undefined) 표 = await GM스킬표(game);
      await verify('"들기" 가 사거리 2 · 재사용 1.5초로 표시된다', 스킬글(표['들기'], '사거리'), '사거리 2 · 재사용 1.5초');
    });
  });

  await test.case(내려놓기, async () => {
    await test.step('"/gm data skill" 의 "내려놓기" 값 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      if (표['내려놓기'] === undefined) 표 = await GM스킬표(game);
      await verify('"내려놓기" 가 사거리 2 · 재사용 1.5초로 표시된다', 스킬글(표['내려놓기'], '사거리'), '사거리 2 · 재사용 1.5초');
    });
  });

  await test.case(부활값, async () => {
    await test.step('"/gm data skill" 의 "부활" 값 읽기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 부활 = (await GM스킬표(game))['부활'];
      const 글 = 부활 === undefined ? null : `체력 ${String(부활.값)} · 사거리 ${String(부활.사거리)} · 재사용 ${String(부활.재사용초)}초`;
      await verify('"부활" 이 체력 400 · 사거리 2 · 재사용 0초로 표시된다', 글, '체력 400 · 사거리 2 · 재사용 0초');
    });
  });
});
