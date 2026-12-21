import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 곡선글 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

const 레벨1 = defineCase({
  tcId: 'BRMO-FN-CURVE-001',
  name: '로비 "/gm level 1" 뒤 "/gm stat" 입력 시 레벨 1 다음 레벨까지 100 · 공격 배율 +0% · 방어율 0% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 1 상태'],
  elements: ['level:1'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 레벨2 = defineCase({
  tcId: 'BRMO-FN-CURVE-002',
  name: '로비 "/gm level 2" 뒤 "/gm stat" 입력 시 레벨 2 다음 레벨까지 282 · 공격 배율 +3% · 방어율 1% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 2 상태'],
  elements: ['level:2'],
  params: null,
  expected: null,
});

const 레벨3 = defineCase({
  tcId: 'BRMO-FN-CURVE-003',
  name: '로비 "/gm level 3" 뒤 "/gm stat" 입력 시 레벨 3 다음 레벨까지 519 · 공격 배율 +6% · 방어율 2% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 3 상태'],
  elements: ['level:3'],
  params: null,
  expected: null,
});

const 레벨4 = defineCase({
  tcId: 'BRMO-FN-CURVE-004',
  name: '로비 "/gm level 4" 뒤 "/gm stat" 입력 시 레벨 4 다음 레벨까지 800 · 공격 배율 +9% · 방어율 3% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 4 상태'],
  elements: ['level:4'],
  params: null,
  expected: null,
});

const 레벨5 = defineCase({
  tcId: 'BRMO-FN-CURVE-005',
  name: '로비 "/gm level 5" 뒤 "/gm stat" 입력 시 레벨 5 다음 레벨까지 1,118 · 공격 배율 +12% · 방어율 4% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 5 상태'],
  elements: ['level:5'],
  params: null,
  expected: null,
});

const 레벨6 = defineCase({
  tcId: 'BRMO-FN-CURVE-006',
  name: '로비 "/gm level 6" 뒤 "/gm stat" 입력 시 레벨 6 다음 레벨까지 1,469 · 공격 배율 +15% · 방어율 5% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 6 상태'],
  elements: ['level:6'],
  params: null,
  expected: null,
});

const 레벨7 = defineCase({
  tcId: 'BRMO-FN-CURVE-007',
  name: '로비 "/gm level 7" 뒤 "/gm stat" 입력 시 레벨 7 다음 레벨까지 1,852 · 공격 배율 +18% · 방어율 6% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 7 상태'],
  elements: ['level:7'],
  params: null,
  expected: null,
});

const 레벨8 = defineCase({
  tcId: 'BRMO-FN-CURVE-008',
  name: '로비 "/gm level 8" 뒤 "/gm stat" 입력 시 레벨 8 다음 레벨까지 2,262 · 공격 배율 +21% · 방어율 7% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 8 상태'],
  elements: ['level:8'],
  params: null,
  expected: null,
});

const 레벨9 = defineCase({
  tcId: 'BRMO-FN-CURVE-009',
  name: '로비 "/gm level 9" 뒤 "/gm stat" 입력 시 레벨 9 다음 레벨까지 2,700 · 공격 배율 +24% · 방어율 8% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 9 상태'],
  elements: ['level:9'],
  params: null,
  expected: null,
});

const 레벨10 = defineCase({
  tcId: 'BRMO-FN-CURVE-010',
  name: '로비 "/gm level 10" 뒤 "/gm stat" 입력 시 레벨 10 다음 레벨까지 3,162 · 공격 배율 +27% · 방어율 9% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 10 상태'],
  elements: ['level:10'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-139',
  name: '레벨 곡선 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [레벨1, 레벨2, 레벨3, 레벨4, 레벨5, 레벨6, 레벨7, 레벨8, 레벨9, 레벨10],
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

  await test.case(레벨1, async () => {
    await test.step('"/gm level 1" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 1);
      const 상태 = await GM상태(game);
      await verify('레벨 1 상태', 상태['레벨'] ?? null, '1', { blocker: true });
      await verify('레벨 1 다음 레벨까지 100 · 공격 배율 +0% · 방어율 0% 로 표시된다', 곡선글(상태), '레벨 1 다음 레벨까지 100 · 공격 배율 +0% · 방어율 0%');
    });
  });

  await test.case(레벨2, async () => {
    await test.step('"/gm level 2" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 2);
      const 상태 = await GM상태(game);
      await verify('레벨 2 상태', 상태['레벨'] ?? null, '2', { blocker: true });
      await verify('레벨 2 다음 레벨까지 282 · 공격 배율 +3% · 방어율 1% 로 표시된다', 곡선글(상태), '레벨 2 다음 레벨까지 282 · 공격 배율 +3% · 방어율 1%');
    });
  });

  await test.case(레벨3, async () => {
    await test.step('"/gm level 3" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 3);
      const 상태 = await GM상태(game);
      await verify('레벨 3 상태', 상태['레벨'] ?? null, '3', { blocker: true });
      await verify('레벨 3 다음 레벨까지 519 · 공격 배율 +6% · 방어율 2% 로 표시된다', 곡선글(상태), '레벨 3 다음 레벨까지 519 · 공격 배율 +6% · 방어율 2%');
    });
  });

  await test.case(레벨4, async () => {
    await test.step('"/gm level 4" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 4);
      const 상태 = await GM상태(game);
      await verify('레벨 4 상태', 상태['레벨'] ?? null, '4', { blocker: true });
      await verify('레벨 4 다음 레벨까지 800 · 공격 배율 +9% · 방어율 3% 로 표시된다', 곡선글(상태), '레벨 4 다음 레벨까지 800 · 공격 배율 +9% · 방어율 3%');
    });
  });

  await test.case(레벨5, async () => {
    await test.step('"/gm level 5" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 5);
      const 상태 = await GM상태(game);
      await verify('레벨 5 상태', 상태['레벨'] ?? null, '5', { blocker: true });
      await verify('레벨 5 다음 레벨까지 1,118 · 공격 배율 +12% · 방어율 4% 로 표시된다', 곡선글(상태), '레벨 5 다음 레벨까지 1,118 · 공격 배율 +12% · 방어율 4%');
    });
  });

  await test.case(레벨6, async () => {
    await test.step('"/gm level 6" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 6);
      const 상태 = await GM상태(game);
      await verify('레벨 6 상태', 상태['레벨'] ?? null, '6', { blocker: true });
      await verify('레벨 6 다음 레벨까지 1,469 · 공격 배율 +15% · 방어율 5% 로 표시된다', 곡선글(상태), '레벨 6 다음 레벨까지 1,469 · 공격 배율 +15% · 방어율 5%');
    });
  });

  await test.case(레벨7, async () => {
    await test.step('"/gm level 7" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 7);
      const 상태 = await GM상태(game);
      await verify('레벨 7 상태', 상태['레벨'] ?? null, '7', { blocker: true });
      await verify('레벨 7 다음 레벨까지 1,852 · 공격 배율 +18% · 방어율 6% 로 표시된다', 곡선글(상태), '레벨 7 다음 레벨까지 1,852 · 공격 배율 +18% · 방어율 6%');
    });
  });

  await test.case(레벨8, async () => {
    await test.step('"/gm level 8" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 8);
      const 상태 = await GM상태(game);
      await verify('레벨 8 상태', 상태['레벨'] ?? null, '8', { blocker: true });
      await verify('레벨 8 다음 레벨까지 2,262 · 공격 배율 +21% · 방어율 7% 로 표시된다', 곡선글(상태), '레벨 8 다음 레벨까지 2,262 · 공격 배율 +21% · 방어율 7%');
    });
  });

  await test.case(레벨9, async () => {
    await test.step('"/gm level 9" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 9);
      const 상태 = await GM상태(game);
      await verify('레벨 9 상태', 상태['레벨'] ?? null, '9', { blocker: true });
      await verify('레벨 9 다음 레벨까지 2,700 · 공격 배율 +24% · 방어율 8% 로 표시된다', 곡선글(상태), '레벨 9 다음 레벨까지 2,700 · 공격 배율 +24% · 방어율 8%');
    });
  });

  await test.case(레벨10, async () => {
    await test.step('"/gm level 10" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 10);
      const 상태 = await GM상태(game);
      await verify('레벨 10 상태', 상태['레벨'] ?? null, '10', { blocker: true });
      await verify('레벨 10 다음 레벨까지 3,162 · 공격 배율 +27% · 방어율 9% 로 표시된다', 곡선글(상태), '레벨 10 다음 레벨까지 3,162 · 공격 배율 +27% · 방어율 9%');
    });
  });

});
