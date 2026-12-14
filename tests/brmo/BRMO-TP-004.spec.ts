import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로비자리수 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM표 } from './helpers/gm.helper.js';
import { 로비로, 자리고르기, 지금장면 } from './helpers/play.helper.js';
import { 로비화면 } from './pages/lobby.page.js';

const 영웅카드 = defineCase({
  tcId: 'BRMO-FN-HERO-001',
  name: '로비 영웅 카드 목록 진입 시 영웅 카드가 탱커 2 · 궁수 2 · 마법사 2 · 도적 2 로 8장 표시된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['로비 화면'],
  elements: ['class:Tank', 'class:Archer', 'class:Mage', 'class:Rogue'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 궁수체력 = defineCase({
  tcId: 'BRMO-FN-HERO-003',
  name: '로비 채팅 칸에 "/gm data skill" 입력 후 궁수 줄 읽기 시 궁수 기본 체력이 900 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['class:Archer'],
  params: null,
  expected: null,
});

const 마법사체력 = defineCase({
  tcId: 'BRMO-FN-HERO-004',
  name: '로비 채팅 칸에 "/gm data skill" 입력 후 마법사 줄 읽기 시 마법사 기본 체력이 800 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['class:Mage'],
  params: null,
  expected: null,
});

const 도적체력 = defineCase({
  tcId: 'BRMO-FN-HERO-005',
  name: '로비 채팅 칸에 "/gm data skill" 입력 후 도적 줄 읽기 시 도적 기본 체력이 1000 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['class:Rogue'],
  params: null,
  expected: null,
});

const 탱커체력 = defineCase({
  tcId: 'BRMO-FN-HERO-002',
  name: '로비 채팅 칸에 "/gm data skill" 입력 시 탱커 기본 체력이 1200 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['class:Tank'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-004',
  name: '영웅 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [영웅카드, 궁수체력, 마법사체력, 도적체력, 탱커체력],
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

  await test.case(영웅카드, async () => {
    await test.step('로비 영웅 카드 목록 진입', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 로비 = await 로비화면.열기(game);
      const 셈: Record<string, number> = { 탱커: 0, 궁수: 0, 마법사: 0, 도적: 0 };
      const 장수 = await 로비자리수(game);
      for (let 자리번호 = 0; 자리번호 < 장수; 자리번호 += 1) {
        await 자리고르기(game, 자리번호);
        const 직업 = (await 로비.고른직업()) ?? '없음';
        셈[직업] = (셈[직업] ?? 0) + 1;
      }
      const 글 = `${Object.entries(셈).map(([직업, 수]) => `${직업} ${String(수)}`).join(' · ')} 로 ${String(장수)}장`;
      await verify('영웅 카드가 탱커 2 · 궁수 2 · 마법사 2 · 도적 2 로 8장 표시된다', 글, '탱커 2 · 궁수 2 · 마법사 2 · 도적 2 로 8장');
    });
  });

  await test.case(궁수체력, async () => {
    await test.step('채팅 칸에 "/gm data skill" 입력 후 궁수 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'skill');
      await verify('궁수 기본 체력이 900 으로 표시된다', 표['궁수(Archer)']?.['체력'] ?? null, '900');
    });
  });

  await test.case(마법사체력, async () => {
    await test.step('채팅 칸에 "/gm data skill" 입력 후 마법사 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'skill');
      await verify('마법사 기본 체력이 800 으로 표시된다', 표['마법사(Mage)']?.['체력'] ?? null, '800');
    });
  });

  await test.case(도적체력, async () => {
    await test.step('채팅 칸에 "/gm data skill" 입력 후 도적 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'skill');
      await verify('도적 기본 체력이 1000 으로 표시된다', 표['도적(Rogue)']?.['체력'] ?? null, '1000');
    });
  });

  await test.case(탱커체력, async () => {
    await test.step('채팅 칸에 "/gm data skill" 입력', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'skill');
      await verify('탱커 기본 체력이 1200 으로 표시된다', 표['탱커(Tank)']?.['체력'] ?? null, '1200');
    });
  });
});
