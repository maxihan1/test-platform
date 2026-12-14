import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 실패걸기, 점검끄기, 점검켜기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 안내창 } from './pages/popup.page.js';

const 점검안내본문 = defineCase({
  tcId: 'BRMO-FN-MAINT-003',
  name: '로비 화면 점검으로 내보낸 뒤 안내 창 본문 읽기 시 "서버 점검 중" 창에 점검 안내 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    점검문구: z.string().min(1).describe('운영툴에 적을 점검 안내 문구').default('[QA] 점검 안내 문구'),
  }),
  expected: null,
});

const 기본문구 = defineCase({
  tcId: 'BRMO-FN-MAINT-004',
  name: '로비 화면 점검 문구 읽기 실패를 건 뒤 점검 켜기 시 "서버 점검 중입니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({ 점검문구: z.string().min(1).describe('운영툴에 적을 점검 안내 문구').default('[QA] 점검 안내 문구') }),
  expected: null,
});

const 삼십초안 = defineCase({
  tcId: 'BRMO-FN-MAINT-002',
  name: '로비 화면 일반 회원 접속 중 점검 켜기 시 30초 안에 "서버 점검 중" 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({ 점검문구: z.string().min(1).describe('운영툴에 적을 점검 안내 문구').default('[QA] 점검 안내 문구') }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-105',
  name: '점검 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [점검안내본문, 기본문구, 삼십초안],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 로비다시 = async (): Promise<void> => {
    await 점검끄기(admin);
    await 로그인화면으로(game);
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
  };

  await test.cleanup('점검을 끄고 봇 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(점검안내본문, async ({ params: 칸 }) => {
    await test.step('점검으로 내보낸 뒤 안내 창 본문 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 점검켜기(admin, 칸.점검문구);
      const 안내 = await 안내창.뜰때까지(game, 45);
      await verify('"서버 점검 중" 창에 점검 안내 문구가 노출된다', `${await 안내.제목()} ${await 안내.본문()}`, `서버 점검 중 ${칸.점검문구}`);
    });
  });

  await test.case(기본문구, async ({ params: 칸 }) => {
    await test.step('점검 문구 읽기 실패를 건 뒤 점검 켜기', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 실패걸기(admin, '/api/serverstatus');
      await 점검켜기(admin, 칸.점검문구);
      const 안내 = await 안내창.뜰때까지(game, 45);
      await verify('"서버 점검 중입니다" 문구가 노출된다', await 안내.본문(), '서버 점검 중입니다');
    });
  });

  await test.case(삼십초안, async ({ params: 칸 }) => {
    await test.step('일반 회원 접속 중 점검 켜기', async () => {
      await 로비다시();
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 시작 = Date.now();
      await 점검켜기(admin, 칸.점검문구);
      const 안내 = await 안내창.뜰때까지(game, 45);
      const 걸린초 = (Date.now() - 시작) / 1000;
      const 제목 = await verify('"서버 점검 중" 창이 노출된다', await 안내.제목(), '서버 점검 중');
      const 때 = await verify('30초 안에 창이 노출된다', 걸린초 <= 30, true);
      await verify('30초 안에 "서버 점검 중" 창이 노출된다', 제목 && 때, true);
    });
  });
});
