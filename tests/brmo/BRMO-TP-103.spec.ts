import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지수 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { QA공지모두지우기, 계정꺼내기, 공지올리기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인화면으로, 로비로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';

const 공지케이스 = defineCase({
  tcId: 'BRMO-FN-NOTICE-004',
  name: '[QA] 공지 1건 상태에서 던전 진입 후 공지 띠 읽기 시 던전에서 공지 띠가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['[QA] 공지 1건 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    공지제목: z.string().regex(/^\[QA\]/).describe('올릴 공지 제목 — "[QA]" 로 시작').default('[QA] 제목'),
    공지본문: z.string().min(1).describe('올릴 공지 본문').default('본문'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-103',
  name: '공지 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: [],
  cases: [공지케이스],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 상단바 = new HUD상단바(game);

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(공지케이스, async ({ params: 칸 }) => {
    await test.step('운영툴로 [QA] 공지 1건 올리기', async () => {
      await QA공지모두지우기(admin);
      await 공지올리기(admin, 칸.공지제목, 칸.공지본문);
      await verify('[QA] 공지 1건 상태', await QA공지수(admin), 1, { blocker: true });
    });
    await test.step('로비 공지 띠에 [QA] 공지 받기', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      const 글 = await 바뀔때까지읽기(async () => 상단바.공지글(), (값) => (값 ?? '').includes('[QA]'), 75);
      await verify('로비 공지 띠에 "[QA]" 공지가 표시된다', 글, `[공지] ${칸.공지제목} — ${칸.공지본문}`, { blocker: true });
    });
    await test.step('던전 진입 후 공지 띠 읽기', async () => {
      await 던전들어가기(game);
      await verify('던전 화면이 노출된다', await 지금장면(game), '던전', { blocker: true });
      await verify('던전에서 공지 띠가 노출되지 않는다', (await 상단바.공지글()) !== null, false);
    });
  });
});
