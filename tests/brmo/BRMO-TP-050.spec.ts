import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바 } from './components/hud-window.component.js';
import { 상단바글바뀔때까지 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

const 레벨4다음 = defineCase({
  tcId: 'BRMO-FN-LEVEL-003',
  name: '로비 채팅 칸에 "/gm stat" 입력 후 다음레벨 읽기 시 다음 레벨까지 경험치가 100 × 레벨^1.5 를 정수로 버린 값으로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 4 상태'],
  elements: ['level:4'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 레벨30다음 = defineCase({
  tcId: 'BRMO-FN-LEVEL-004',
  name: '로비 레벨 30 에서 "/gm stat" 입력 후 다음레벨 읽기 시 다음 레벨까지 경험치가 0 으로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 30 상태'],
  elements: ['level:30'],
  params: null,
  expected: null,
});

const 레벨2공격 = defineCase({
  tcId: 'BRMO-FN-LEVEL-007',
  name: '로비 채팅 칸에 "/gm stat" 입력 후 공격배율 읽기 시 공격 배율이 레벨당 공격 +3% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 2 상태'],
  elements: ['level:2'],
  params: null,
  expected: null,
});

const 레벨2방어 = defineCase({
  tcId: 'BRMO-FN-LEVEL-008',
  name: '로비 채팅 칸에 "/gm stat" 입력 후 방어율 읽기 시 방어율이 레벨당 받는 피해 −1% 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 2 상태'],
  elements: ['level:2'],
  params: null,
  expected: null,
});

const 최고막대 = defineCase({
  tcId: 'BRMO-FN-LEVEL-011',
  name: '로비 상단 바 경험치 막대 채움 읽기 시 경험치 막대가 가득 찬 채로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 30 상태'],
  elements: ['level:30'],
  params: null,
  expected: null,
});

const 최고글 = defineCase({
  tcId: 'BRMO-FN-LEVEL-012',
  name: '로비 상단 바 경험치 글 읽기 시 경험치 글이 "최고 레벨" 로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 30 상태'],
  elements: ['level:30'],
  params: null,
  expected: null,
});

const 레벨30명령 = defineCase({
  tcId: 'BRMO-FN-LEVEL-002',
  name: '로비 채팅 칸에 "/gm level 30" 입력 시 상단 바 레벨이 최고 레벨 30 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['level:30'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-050',
  name: '레벨 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [레벨4다음, 레벨30다음, 레벨2공격, 레벨2방어, 최고막대, 최고글, 레벨30명령],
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

  const 레벨맞추기 = async (레벨: number): Promise<Record<string, string>> => {
    await GM레벨(game, 레벨);
    return GM상태(game);
  };

  await test.case(레벨4다음, async () => {
    await test.step('채팅 칸에 "/gm stat" 입력 후 다음레벨 읽기', async () => {
      const 상태 = await 레벨맞추기(4);
      await verify('레벨 4 상태', 상태['레벨'] ?? null, '4', { blocker: true });
      await verify('다음 레벨까지 경험치가 100 × 레벨^1.5 를 정수로 버린 값으로 표시된다', 상태['다음레벨'] ?? null, String(Math.floor(100 * 4 ** 1.5)));
    });
  });

  await test.case(레벨30다음, async () => {
    await test.step('레벨 30 에서 "/gm stat" 입력 후 다음레벨 읽기', async () => {
      const 상태 = await 레벨맞추기(30);
      await verify('레벨 30 상태', 상태['레벨'] ?? null, '30', { blocker: true });
      await verify('다음 레벨까지 경험치가 0 으로 표시된다', 상태['다음레벨'] ?? null, '0');
    });
  });

  await test.case(레벨2공격, async () => {
    await test.step('채팅 칸에 "/gm stat" 입력 후 공격배율 읽기', async () => {
      const 상태 = await 레벨맞추기(2);
      await verify('레벨 2 상태', 상태['레벨'] ?? null, '2', { blocker: true });
      await verify('공격 배율이 레벨당 공격 +3% 로 표시된다', 상태['공격배율'] ?? null, '1.03');
    });
  });

  await test.case(레벨2방어, async () => {
    await test.step('채팅 칸에 "/gm stat" 입력 후 방어율 읽기', async () => {
      const 상태 = await 레벨맞추기(2);
      await verify('레벨 2 상태', 상태['레벨'] ?? null, '2', { blocker: true });
      await verify('방어율이 레벨당 받는 피해 −1% 로 표시된다', 상태['방어율'] ?? null, '0.01');
    });
  });

  await test.case(최고막대, async () => {
    await test.step('상단 바 경험치 막대 채움 읽기', async () => {
      const 상태 = await 레벨맞추기(30);
      await verify('레벨 30 상태', 상태['레벨'] ?? null, '30', { blocker: true });
      await verify('경험치 막대가 가득 찬 채로 표시된다', await new HUD상단바(game).경험치채움비율(), 1);
    });
  });

  await test.case(최고글, async () => {
    await test.step('상단 바 경험치 글 읽기', async () => {
      const 상태 = await 레벨맞추기(30);
      await verify('레벨 30 상태', 상태['레벨'] ?? null, '30', { blocker: true });
      await verify('경험치 글이 "최고 레벨" 로 표시된다', await new HUD상단바(game).경험치글(), '최고 레벨');
    });
  });

  await test.case(레벨30명령, async () => {
    await test.step('채팅 칸에 "/gm level 30" 입력', async () => {
      await GM레벨(game, 1);
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 바 = new HUD상단바(game);
      const 앞 = await 바.레벨이름글();
      await GM레벨(game, 30);
      await 상단바글바뀔때까지(game, 앞, 10);
      await verify('상단 바 레벨이 최고 레벨 30 으로 표시된다', await 바.레벨(), 30);
    });
  });
});
