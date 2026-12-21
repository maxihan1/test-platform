import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내이동속도, 단독던전으로, 던전인원 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM레벨, GM상태 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 이동속도 = defineCase({
  tcId: 'BRMO-FN-HERO-006',
  name: '던전 직업마다 던전 진입 후 이동 속도 읽기 시 네 직업의 이동 속도가 모두 5 로 표시된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['던전 단독 진입 상태'],
  elements: ['class:Tank', 'class:Archer', 'class:Mage', 'class:Rogue'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 탱커최대체력 = defineCase({
  tcId: 'BRMO-FN-HERO-007',
  name: '던전 채팅 칸에 "/gm stat" 입력 시 탱커 체력 최대값이 레벨이 올라도 기본 체력 그대로 표시된다',
  platforms: ['android'],
  precondition: ['레벨 30 탱커 던전 단독 진입 상태'],
  elements: ['class:Tank', 'level:30'],
  params: null,
  expected: null,
});

const 탱커처음체력 = defineCase({
  tcId: 'BRMO-FN-HERO-008',
  name: '던전 탱커 던전 진입 직후 체력 읽기 시 탱커 체력이 1200 으로 표시된다',
  platforms: ['android'],
  precondition: ['탱커 던전 단독 진입 상태'],
  elements: ['class:Tank'],
  params: null,
  expected: null,
});

const 궁수처음체력 = defineCase({
  tcId: 'BRMO-FN-HERO-009',
  name: '던전 궁수 던전 진입 직후 체력 읽기 시 궁수 체력이 900 으로 표시된다',
  platforms: ['android'],
  precondition: ['궁수 던전 단독 진입 상태'],
  elements: ['class:Archer'],
  params: null,
  expected: null,
});

const 마법사처음체력 = defineCase({
  tcId: 'BRMO-FN-HERO-010',
  name: '던전 마법사 던전 진입 직후 체력 읽기 시 마법사 체력이 800 으로 표시된다',
  platforms: ['android'],
  precondition: ['마법사 던전 단독 진입 상태'],
  elements: ['class:Mage'],
  params: null,
  expected: null,
});

const 도적처음체력 = defineCase({
  tcId: 'BRMO-FN-HERO-011',
  name: '던전 도적 던전 진입 직후 체력 읽기 시 도적 체력이 1000 으로 표시된다',
  platforms: ['android'],
  precondition: ['도적 던전 단독 진입 상태'],
  elements: ['class:Rogue'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-005',
  name: '영웅 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [이동속도, 탱커최대체력, 탱커처음체력, 궁수처음체력, 마법사처음체력, 도적처음체력],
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

  const 처음체력 = async (자리번호: number): Promise<number> => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await 단독던전으로(game, admin, 일반, 자리번호);
    return (await 던전화면.열기(game)).내체력막대최대값();
  };

  await test.case(이동속도, async () => {
    await test.step('직업마다 던전 진입 후 이동 속도 읽기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', `${await 지금장면(game)} ${String(await 던전인원(admin))}명`, '던전 1명', { blocker: true });
      const 속도들: string[] = [];
      for (const [자리번호, 직업] of [[0, '탱커'], [2, '궁수'], [4, '마법사'], [6, '도적']] as const) {
        if (자리번호 !== 0) {
          await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
          await 단독던전으로(game, admin, 일반, 자리번호);
        }
        속도들.push(`${직업} ${String(await 내이동속도(game))}`);
      }
      await verify('네 직업의 이동 속도가 모두 5 로 표시된다', 속도들.join(' · '), '탱커 5 · 궁수 5 · 마법사 5 · 도적 5');
    });
  });

  await test.case(탱커최대체력, async () => {
    await test.step('채팅 칸에 "/gm stat" 입력', async () => {
      await 단독던전으로(game, admin, 일반, 0, true);
      await GM레벨(game, 30);
      const 상태 = await GM상태(game);
      await verify('레벨 30 탱커 던전 단독 진입 상태', `레벨 ${상태['레벨'] ?? ''} ${상태['직업'] ?? ''} ${await 지금장면(game)} ${String(await 던전인원(admin))}명`, '레벨 30 탱커 던전 1명', { blocker: true });
      await verify('탱커 체력 최대값이 레벨이 올라도 기본 체력 그대로 표시된다', (상태['체력'] ?? '').split('/')[1] ?? null, '1200');
    });
  });

  await test.case(탱커처음체력, async () => {
    await test.step('탱커 던전 진입 직후 체력 읽기', async () => {
      const 체력 = await 처음체력(0);
      const 상태 = await GM상태(game);
      await verify('탱커 던전 단독 진입 상태', `${상태['직업'] ?? ''} ${await 지금장면(game)} ${String(await 던전인원(admin))}명`, '탱커 던전 1명', { blocker: true });
      await verify('탱커 체력이 1200 으로 표시된다', 체력, 1200);
    });
  });

  await test.case(궁수처음체력, async () => {
    await test.step('궁수 던전 진입 직후 체력 읽기', async () => {
      const 체력 = await 처음체력(2);
      const 상태 = await GM상태(game);
      await verify('궁수 던전 단독 진입 상태', `${상태['직업'] ?? ''} ${await 지금장면(game)} ${String(await 던전인원(admin))}명`, '궁수 던전 1명', { blocker: true });
      await verify('궁수 체력이 900 으로 표시된다', 체력, 900);
    });
  });

  await test.case(마법사처음체력, async () => {
    await test.step('마법사 던전 진입 직후 체력 읽기', async () => {
      const 체력 = await 처음체력(4);
      const 상태 = await GM상태(game);
      await verify('마법사 던전 단독 진입 상태', `${상태['직업'] ?? ''} ${await 지금장면(game)} ${String(await 던전인원(admin))}명`, '마법사 던전 1명', { blocker: true });
      await verify('마법사 체력이 800 으로 표시된다', 체력, 800);
    });
  });

  await test.case(도적처음체력, async () => {
    await test.step('도적 던전 진입 직후 체력 읽기', async () => {
      const 체력 = await 처음체력(6);
      const 상태 = await GM상태(game);
      await verify('도적 던전 단독 진입 상태', `${상태['직업'] ?? ''} ${await 지금장면(game)} ${String(await 던전인원(admin))}명`, '도적 던전 1명', { blocker: true });
      await verify('도적 체력이 1000 으로 표시된다', 체력, 1000);
    });
  });
});
