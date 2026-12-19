import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 색값빨강인가, 점검읽기 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 계정번호, 기준으로되돌리기, 점검켜기 } from './helpers/game-state.helper.js';
import { 로그인화면으로, 지금장면 } from './helpers/play.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 허용계정 = defineCase({
  tcId: 'BRMO-FN-MAINT-005',
  name: '점검 켜짐 · 일반 회원 허용 계정 상태에서 허용 계정으로 로그인 시 점검 중에도 로비로 이동한다',
  platforms: ['android'],
  precondition: ['점검 켜짐 · 일반 회원 허용 계정 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    점검문구: z.string().min(1).describe('운영툴에 적을 점검 안내 문구').default('[QA] 점검 안내 문구'),
  }),
  expected: null,
});

const 점검띠 = defineCase({
  tcId: 'BRMO-FN-MAINT-001',
  name: '점검 켜짐 상태에서 로그인 화면 공지 띠 읽기 시 공지 띠에 "[점검] " 문구가 빨간 바탕으로 표시된다',
  platforms: ['android'],
  precondition: ['점검 켜짐 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-104',
  name: '점검 — 로그인 화면에서 차례로 해 본다',
  platforms: ['android'],
  precondition: [],
  cases: [허용계정, 점검띠],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('점검을 끄고 봇 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(허용계정, async ({ params: 칸 }) => {
    await test.step('운영툴로 일반 회원을 허용 계정으로 두고 점검 켜기', async () => {
      const 번호 = (await 계정번호(admin, 일반.아이디)).id;
      await 점검켜기(admin, 칸.점검문구, [번호]);
      const 점검 = await 점검읽기(admin);
      await verify('점검 켜짐 · 일반 회원 허용 계정 상태', 점검.enabled && 점검.allowedAccountIds.includes(번호), true, { blocker: true });
    });
    await test.step('허용 계정으로 로그인', async () => {
      await (await 로그인화면.열기(game)).시도하기(일반.아이디, 일반.비밀번호);
      await verify('점검 중에도 로비로 이동한다', await 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (장면) => 장면 === '로비', 40), '로비');
    });
  });

  await test.case(점검띠, async () => {
    await test.step('허용 계정 접속을 끝내고 로그인 화면 진입', async () => {
      await 로그인화면으로(game);
      if (!(await 점검읽기(admin)).enabled) await 점검켜기(admin, params.점검문구);
      await verify('점검 켜짐 상태', (await 점검읽기(admin)).enabled, true, { blocker: true });
    });
    await test.step('로그인 화면 공지 띠 읽기', async () => {
      const 창 = await 로그인화면.열기(game);
      const 글 = await 바뀔때까지읽기(async () => 창.공지글(), (값) => (값 ?? '').includes('[점검]'), 75);
      const 문구 = await verify('공지 띠에 "[점검] " 문구가 노출된다', 글, `[점검] ${params.점검문구}`);
      const 바탕 = await verify('공지 띠 바탕이 빨강으로 표시된다', 색값빨강인가(await 창.공지바탕색()), true);
      await verify('공지 띠에 "[점검] " 문구가 빨간 바탕으로 표시된다', 문구 && 바탕, true);
    });
  });
});
