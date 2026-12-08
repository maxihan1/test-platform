import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM읽기, 값꺼내기 } from './helpers/game-state.helper.js';
import { 안내닫힌던전으로 } from './helpers/dungeon.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 마법사체력 = defineCase({
  tcId: 'BRMO-FN-HERO-004',
  name: '로비 화면 [준비!] 선택 후 던전 진입 시 내 영웅 기본 체력이 800 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 마법사 자리 선택 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 마법사속도 = defineCase({
  tcId: 'BRMO-FN-HERO-008',
  name: '마법사 던전 입장 상태 내 영웅 이동 속도 칸 진입 시 마법사 이동 속도가 5 로 표시된다',
  platforms: ['android'],
  precondition: ['마법사 던전 입장 상태'],
  params: null,
  expected: null,
});

const 마법사스킬 = defineCase({
  tcId: 'BRMO-FN-SKILL-003',
  name: '마법사 던전 입장 상태 GM stat 명령 입력 시 행동 버튼 스킬이 "마력탄" · "치유의 손길" 로 표시된다',
  platforms: ['android'],
  precondition: ['마법사 던전 입장 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-029',
  name: '마법사로 던전에 들어가 체력 · 이동 속도 · 행동 버튼 스킬을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [마법사체력, 마법사속도, 마법사스킬],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('치울 것 없음(던전 입장과 값 읽기만 한다)', async () => {
    await Promise.resolve();
  });

  await test.step('일반 회원 로그인 후 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  await test.case(마법사체력, async () => {
    await test.step('[준비!] 선택 후 던전 진입', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 던전들어가기(game, 4);
      await verify('내 영웅 기본 체력이 800 으로 표시된다', await 화면.내직업값('기본체력'), 800);
    });
  });

  await test.case(마법사속도, async () => {
    await test.step('내 영웅 이동 속도 칸 진입', async () => {
      await 안내닫힌던전으로(game, 4);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      await verify('마법사 이동 속도가 5 로 표시된다', await 화면.내직업값('이동속도'), 5);
    });
  });

  await test.case(마법사스킬, async () => {
    await test.step('GM stat 명령 입력', async () => {
      await 안내닫힌던전으로(game, 4);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 스킬 = (값꺼내기(await GM읽기(game, 'stat'), '스킬') ?? '').split(',').filter((g) => g !== '-');
      await verify('행동 버튼 스킬이 "마력탄" · "치유의 손길" 로 표시된다', 스킬.join(' · '), '마력탄 · 치유의 손길');
    });
  });
});
