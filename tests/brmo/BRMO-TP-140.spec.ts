import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 곡선글 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

const 레벨11 = defineCase({
  tcId: 'BRMO-FN-CURVE-011',
  name: '로비 "/gm level 11" 뒤 "/gm stat" 입력 시 레벨 11 다음 레벨까지 3,648 · 공격 배율 +30% · 방어율 10% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 11 상태'],
  elements: ['level:11'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 레벨12 = defineCase({
  tcId: 'BRMO-FN-CURVE-012',
  name: '로비 "/gm level 12" 뒤 "/gm stat" 입력 시 레벨 12 다음 레벨까지 4,156 · 공격 배율 +33% · 방어율 11% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 12 상태'],
  elements: ['level:12'],
  params: null,
  expected: null,
});

const 레벨13 = defineCase({
  tcId: 'BRMO-FN-CURVE-013',
  name: '로비 "/gm level 13" 뒤 "/gm stat" 입력 시 레벨 13 다음 레벨까지 4,687 · 공격 배율 +36% · 방어율 12% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 13 상태'],
  elements: ['level:13'],
  params: null,
  expected: null,
});

const 레벨14 = defineCase({
  tcId: 'BRMO-FN-CURVE-014',
  name: '로비 "/gm level 14" 뒤 "/gm stat" 입력 시 레벨 14 다음 레벨까지 5,238 · 공격 배율 +39% · 방어율 13% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 14 상태'],
  elements: ['level:14'],
  params: null,
  expected: null,
});

const 레벨15 = defineCase({
  tcId: 'BRMO-FN-CURVE-015',
  name: '로비 "/gm level 15" 뒤 "/gm stat" 입력 시 레벨 15 다음 레벨까지 5,809 · 공격 배율 +42% · 방어율 14% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 15 상태'],
  elements: ['level:15'],
  params: null,
  expected: null,
});

const 레벨16 = defineCase({
  tcId: 'BRMO-FN-CURVE-016',
  name: '로비 "/gm level 16" 뒤 "/gm stat" 입력 시 레벨 16 다음 레벨까지 6,400 · 공격 배율 +45% · 방어율 15% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 16 상태'],
  elements: ['level:16'],
  params: null,
  expected: null,
});

const 레벨17 = defineCase({
  tcId: 'BRMO-FN-CURVE-017',
  name: '로비 "/gm level 17" 뒤 "/gm stat" 입력 시 레벨 17 다음 레벨까지 7,009 · 공격 배율 +48% · 방어율 16% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 17 상태'],
  elements: ['level:17'],
  params: null,
  expected: null,
});

const 레벨18 = defineCase({
  tcId: 'BRMO-FN-CURVE-018',
  name: '로비 "/gm level 18" 뒤 "/gm stat" 입력 시 레벨 18 다음 레벨까지 7,636 · 공격 배율 +51% · 방어율 17% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 18 상태'],
  elements: ['level:18'],
  params: null,
  expected: null,
});

const 레벨19 = defineCase({
  tcId: 'BRMO-FN-CURVE-019',
  name: '로비 "/gm level 19" 뒤 "/gm stat" 입력 시 레벨 19 다음 레벨까지 8,281 · 공격 배율 +54% · 방어율 18% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 19 상태'],
  elements: ['level:19'],
  params: null,
  expected: null,
});

const 레벨20 = defineCase({
  tcId: 'BRMO-FN-CURVE-020',
  name: '로비 "/gm level 20" 뒤 "/gm stat" 입력 시 레벨 20 다음 레벨까지 8,944 · 공격 배율 +57% · 방어율 19% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 20 상태'],
  elements: ['level:20'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-140',
  name: '레벨 곡선 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [레벨11, 레벨12, 레벨13, 레벨14, 레벨15, 레벨16, 레벨17, 레벨18, 레벨19, 레벨20],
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

  await test.case(레벨11, async () => {
    await test.step('"/gm level 11" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 11);
      const 상태 = await GM상태(game);
      await verify('레벨 11 상태', 상태['레벨'] ?? null, '11', { blocker: true });
      await verify('레벨 11 다음 레벨까지 3,648 · 공격 배율 +30% · 방어율 10% 로 표시된다', 곡선글(상태), '레벨 11 다음 레벨까지 3,648 · 공격 배율 +30% · 방어율 10%');
    });
  });

  await test.case(레벨12, async () => {
    await test.step('"/gm level 12" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 12);
      const 상태 = await GM상태(game);
      await verify('레벨 12 상태', 상태['레벨'] ?? null, '12', { blocker: true });
      await verify('레벨 12 다음 레벨까지 4,156 · 공격 배율 +33% · 방어율 11% 로 표시된다', 곡선글(상태), '레벨 12 다음 레벨까지 4,156 · 공격 배율 +33% · 방어율 11%');
    });
  });

  await test.case(레벨13, async () => {
    await test.step('"/gm level 13" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 13);
      const 상태 = await GM상태(game);
      await verify('레벨 13 상태', 상태['레벨'] ?? null, '13', { blocker: true });
      await verify('레벨 13 다음 레벨까지 4,687 · 공격 배율 +36% · 방어율 12% 로 표시된다', 곡선글(상태), '레벨 13 다음 레벨까지 4,687 · 공격 배율 +36% · 방어율 12%');
    });
  });

  await test.case(레벨14, async () => {
    await test.step('"/gm level 14" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 14);
      const 상태 = await GM상태(game);
      await verify('레벨 14 상태', 상태['레벨'] ?? null, '14', { blocker: true });
      await verify('레벨 14 다음 레벨까지 5,238 · 공격 배율 +39% · 방어율 13% 로 표시된다', 곡선글(상태), '레벨 14 다음 레벨까지 5,238 · 공격 배율 +39% · 방어율 13%');
    });
  });

  await test.case(레벨15, async () => {
    await test.step('"/gm level 15" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 15);
      const 상태 = await GM상태(game);
      await verify('레벨 15 상태', 상태['레벨'] ?? null, '15', { blocker: true });
      await verify('레벨 15 다음 레벨까지 5,809 · 공격 배율 +42% · 방어율 14% 로 표시된다', 곡선글(상태), '레벨 15 다음 레벨까지 5,809 · 공격 배율 +42% · 방어율 14%');
    });
  });

  await test.case(레벨16, async () => {
    await test.step('"/gm level 16" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 16);
      const 상태 = await GM상태(game);
      await verify('레벨 16 상태', 상태['레벨'] ?? null, '16', { blocker: true });
      await verify('레벨 16 다음 레벨까지 6,400 · 공격 배율 +45% · 방어율 15% 로 표시된다', 곡선글(상태), '레벨 16 다음 레벨까지 6,400 · 공격 배율 +45% · 방어율 15%');
    });
  });

  await test.case(레벨17, async () => {
    await test.step('"/gm level 17" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 17);
      const 상태 = await GM상태(game);
      await verify('레벨 17 상태', 상태['레벨'] ?? null, '17', { blocker: true });
      await verify('레벨 17 다음 레벨까지 7,009 · 공격 배율 +48% · 방어율 16% 로 표시된다', 곡선글(상태), '레벨 17 다음 레벨까지 7,009 · 공격 배율 +48% · 방어율 16%');
    });
  });

  await test.case(레벨18, async () => {
    await test.step('"/gm level 18" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 18);
      const 상태 = await GM상태(game);
      await verify('레벨 18 상태', 상태['레벨'] ?? null, '18', { blocker: true });
      await verify('레벨 18 다음 레벨까지 7,636 · 공격 배율 +51% · 방어율 17% 로 표시된다', 곡선글(상태), '레벨 18 다음 레벨까지 7,636 · 공격 배율 +51% · 방어율 17%');
    });
  });

  await test.case(레벨19, async () => {
    await test.step('"/gm level 19" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 19);
      const 상태 = await GM상태(game);
      await verify('레벨 19 상태', 상태['레벨'] ?? null, '19', { blocker: true });
      await verify('레벨 19 다음 레벨까지 8,281 · 공격 배율 +54% · 방어율 18% 로 표시된다', 곡선글(상태), '레벨 19 다음 레벨까지 8,281 · 공격 배율 +54% · 방어율 18%');
    });
  });

  await test.case(레벨20, async () => {
    await test.step('"/gm level 20" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 20);
      const 상태 = await GM상태(game);
      await verify('레벨 20 상태', 상태['레벨'] ?? null, '20', { blocker: true });
      await verify('레벨 20 다음 레벨까지 8,944 · 공격 배율 +57% · 방어율 19% 로 표시된다', 곡선글(상태), '레벨 20 다음 레벨까지 8,944 · 공격 배율 +57% · 방어율 19%');
    });
  });

});
