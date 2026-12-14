import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 곡선글 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

const 레벨21 = defineCase({
  tcId: 'BRMO-FN-CURVE-021',
  name: '로비 "/gm level 21" 뒤 "/gm stat" 입력 시 레벨 21 다음 레벨까지 9,623 · 공격 배율 +60% · 방어율 20% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 21 상태'],
  elements: ['level:21'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 레벨22 = defineCase({
  tcId: 'BRMO-FN-CURVE-022',
  name: '로비 "/gm level 22" 뒤 "/gm stat" 입력 시 레벨 22 다음 레벨까지 10,318 · 공격 배율 +63% · 방어율 21% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 22 상태'],
  elements: ['level:22'],
  params: null,
  expected: null,
});

const 레벨23 = defineCase({
  tcId: 'BRMO-FN-CURVE-023',
  name: '로비 "/gm level 23" 뒤 "/gm stat" 입력 시 레벨 23 다음 레벨까지 11,030 · 공격 배율 +66% · 방어율 22% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 23 상태'],
  elements: ['level:23'],
  params: null,
  expected: null,
});

const 레벨24 = defineCase({
  tcId: 'BRMO-FN-CURVE-024',
  name: '로비 "/gm level 24" 뒤 "/gm stat" 입력 시 레벨 24 다음 레벨까지 11,757 · 공격 배율 +69% · 방어율 23% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 24 상태'],
  elements: ['level:24'],
  params: null,
  expected: null,
});

const 레벨25 = defineCase({
  tcId: 'BRMO-FN-CURVE-025',
  name: '로비 "/gm level 25" 뒤 "/gm stat" 입력 시 레벨 25 다음 레벨까지 12,500 · 공격 배율 +72% · 방어율 24% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 25 상태'],
  elements: ['level:25'],
  params: null,
  expected: null,
});

const 레벨26 = defineCase({
  tcId: 'BRMO-FN-CURVE-026',
  name: '로비 "/gm level 26" 뒤 "/gm stat" 입력 시 레벨 26 다음 레벨까지 13,257 · 공격 배율 +75% · 방어율 25% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 26 상태'],
  elements: ['level:26'],
  params: null,
  expected: null,
});

const 레벨27 = defineCase({
  tcId: 'BRMO-FN-CURVE-027',
  name: '로비 "/gm level 27" 뒤 "/gm stat" 입력 시 레벨 27 다음 레벨까지 14,029 · 공격 배율 +78% · 방어율 26% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 27 상태'],
  elements: ['level:27'],
  params: null,
  expected: null,
});

const 레벨28 = defineCase({
  tcId: 'BRMO-FN-CURVE-028',
  name: '로비 "/gm level 28" 뒤 "/gm stat" 입력 시 레벨 28 다음 레벨까지 14,816 · 공격 배율 +81% · 방어율 27% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 28 상태'],
  elements: ['level:28'],
  params: null,
  expected: null,
});

const 레벨29 = defineCase({
  tcId: 'BRMO-FN-CURVE-029',
  name: '로비 "/gm level 29" 뒤 "/gm stat" 입력 시 레벨 29 다음 레벨까지 15,616 · 공격 배율 +84% · 방어율 28% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 29 상태'],
  elements: ['level:29'],
  params: null,
  expected: null,
});

const 레벨30 = defineCase({
  tcId: 'BRMO-FN-CURVE-030',
  name: '로비 "/gm level 30" 뒤 "/gm stat" 입력 시 레벨 30 공격 배율 +87% · 방어율 29% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 30 상태'],
  elements: ['level:30'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-141',
  name: '레벨 곡선 — 로비에서 차례로 해 본다 (3)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [레벨21, 레벨22, 레벨23, 레벨24, 레벨25, 레벨26, 레벨27, 레벨28, 레벨29, 레벨30],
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

  await test.case(레벨21, async () => {
    await test.step('"/gm level 21" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 21);
      const 상태 = await GM상태(game);
      await verify('레벨 21 상태', 상태['레벨'] ?? null, '21', { blocker: true });
      await verify('레벨 21 다음 레벨까지 9,623 · 공격 배율 +60% · 방어율 20% 로 표시된다', 곡선글(상태), '레벨 21 다음 레벨까지 9,623 · 공격 배율 +60% · 방어율 20%');
    });
  });

  await test.case(레벨22, async () => {
    await test.step('"/gm level 22" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 22);
      const 상태 = await GM상태(game);
      await verify('레벨 22 상태', 상태['레벨'] ?? null, '22', { blocker: true });
      await verify('레벨 22 다음 레벨까지 10,318 · 공격 배율 +63% · 방어율 21% 로 표시된다', 곡선글(상태), '레벨 22 다음 레벨까지 10,318 · 공격 배율 +63% · 방어율 21%');
    });
  });

  await test.case(레벨23, async () => {
    await test.step('"/gm level 23" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 23);
      const 상태 = await GM상태(game);
      await verify('레벨 23 상태', 상태['레벨'] ?? null, '23', { blocker: true });
      await verify('레벨 23 다음 레벨까지 11,030 · 공격 배율 +66% · 방어율 22% 로 표시된다', 곡선글(상태), '레벨 23 다음 레벨까지 11,030 · 공격 배율 +66% · 방어율 22%');
    });
  });

  await test.case(레벨24, async () => {
    await test.step('"/gm level 24" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 24);
      const 상태 = await GM상태(game);
      await verify('레벨 24 상태', 상태['레벨'] ?? null, '24', { blocker: true });
      await verify('레벨 24 다음 레벨까지 11,757 · 공격 배율 +69% · 방어율 23% 로 표시된다', 곡선글(상태), '레벨 24 다음 레벨까지 11,757 · 공격 배율 +69% · 방어율 23%');
    });
  });

  await test.case(레벨25, async () => {
    await test.step('"/gm level 25" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 25);
      const 상태 = await GM상태(game);
      await verify('레벨 25 상태', 상태['레벨'] ?? null, '25', { blocker: true });
      await verify('레벨 25 다음 레벨까지 12,500 · 공격 배율 +72% · 방어율 24% 로 표시된다', 곡선글(상태), '레벨 25 다음 레벨까지 12,500 · 공격 배율 +72% · 방어율 24%');
    });
  });

  await test.case(레벨26, async () => {
    await test.step('"/gm level 26" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 26);
      const 상태 = await GM상태(game);
      await verify('레벨 26 상태', 상태['레벨'] ?? null, '26', { blocker: true });
      await verify('레벨 26 다음 레벨까지 13,257 · 공격 배율 +75% · 방어율 25% 로 표시된다', 곡선글(상태), '레벨 26 다음 레벨까지 13,257 · 공격 배율 +75% · 방어율 25%');
    });
  });

  await test.case(레벨27, async () => {
    await test.step('"/gm level 27" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 27);
      const 상태 = await GM상태(game);
      await verify('레벨 27 상태', 상태['레벨'] ?? null, '27', { blocker: true });
      await verify('레벨 27 다음 레벨까지 14,029 · 공격 배율 +78% · 방어율 26% 로 표시된다', 곡선글(상태), '레벨 27 다음 레벨까지 14,029 · 공격 배율 +78% · 방어율 26%');
    });
  });

  await test.case(레벨28, async () => {
    await test.step('"/gm level 28" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 28);
      const 상태 = await GM상태(game);
      await verify('레벨 28 상태', 상태['레벨'] ?? null, '28', { blocker: true });
      await verify('레벨 28 다음 레벨까지 14,816 · 공격 배율 +81% · 방어율 27% 로 표시된다', 곡선글(상태), '레벨 28 다음 레벨까지 14,816 · 공격 배율 +81% · 방어율 27%');
    });
  });

  await test.case(레벨29, async () => {
    await test.step('"/gm level 29" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 29);
      const 상태 = await GM상태(game);
      await verify('레벨 29 상태', 상태['레벨'] ?? null, '29', { blocker: true });
      await verify('레벨 29 다음 레벨까지 15,616 · 공격 배율 +84% · 방어율 28% 로 표시된다', 곡선글(상태), '레벨 29 다음 레벨까지 15,616 · 공격 배율 +84% · 방어율 28%');
    });
  });

  await test.case(레벨30, async () => {
    await test.step('"/gm level 30" 뒤 "/gm stat" 입력', async () => {
      await GM레벨(game, 30);
      const 상태 = await GM상태(game);
      await verify('레벨 30 상태', 상태['레벨'] ?? null, '30', { blocker: true });
      await verify('레벨 30 공격 배율 +87% · 방어율 29% 로 표시된다', 곡선글(상태, false), '레벨 30 공격 배율 +87% · 방어율 29%');
    });
  });

});
