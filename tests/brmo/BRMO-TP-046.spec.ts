import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내체력바뀔때까지, 단독던전으로, 던전인원, 물약글바뀔때까지, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM상태, GM체력, GM회복 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 체력영 = defineCase({
  tcId: 'BRMO-FN-DMG-001',
  name: '던전 채팅 칸에 "/gm hp 1" 입력 후 임프에게 맞기 시 체력이 0 으로 표시된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  elements: ['monster:Imp'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 가득물약 = defineCase({
  tcId: 'BRMO-FN-DMG-002',
  name: '던전 체력이 가득 찬 상태에서 "체력 물약" 사용 시 체력이 기본 체력 위로 가지 않게 표시된다',
  platforms: ['android'],
  precondition: ['탱커 던전 단독 진입 상태'],
  elements: ['class:Tank', 'item:체력 물약'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-046',
  name: '피해 계산 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [체력영, 가득물약],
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

  await test.case(체력영, async () => {
    await test.step('채팅 칸에 "/gm hp 1" 입력 후 임프에게 맞기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', `${await 지금장면(game)} ${String(await 던전인원(admin))}명`, '던전 1명', { blocker: true });
      await 한마리만부르기(game, 'imp');
      await GM체력(game, 1);
      await verify('체력이 0 으로 표시된다', await 내체력바뀔때까지(game, 1, 20), 0);
    });
  });

  await test.case(가득물약, async () => {
    await test.step('체력이 가득 찬 상태에서 "체력 물약" 사용', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await 단독던전으로(game, admin, 일반, 0);
      const 상태 = await GM상태(game);
      await verify('탱커 던전 단독 진입 상태', `${상태['직업'] ?? ''} ${await 지금장면(game)} ${String(await 던전인원(admin))}명`, '탱커 던전 1명', { blocker: true });
      await GM회복(game);
      const 던전 = await 던전화면.열기(game);
      const 앞글 = await 던전.물약버튼글();
      await 던전.물약누르기();
      const 뒤글 = await 물약글바뀔때까지(game, 앞글, 10);
      const 수 = (글: string): number => Number(/\d+/.exec(글)?.[0] ?? NaN);
      await verify('[물약] 버튼 개수가 1 줄어 표시된다', 수(앞글) - 수(뒤글), 1, { blocker: true });
      await verify('체력이 기본 체력 위로 가지 않게 표시된다', await 던전.내체력막대값(), 1200);
    });
  });
});
