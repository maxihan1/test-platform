import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM레벨, GM모두처치, GM부르기, GM읽기, GM체력, GM회복, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 안내닫힌던전으로 } from './helpers/dungeon.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 탱커체력 = defineCase({
  tcId: 'BRMO-FN-HERO-002',
  name: '로비 화면 [준비!] 선택 후 던전 진입 시 내 영웅 기본 체력이 1,200 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 탱커 자리 선택 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 탱커속도 = defineCase({
  tcId: 'BRMO-FN-HERO-009',
  name: '탱커 던전 입장 상태 내 영웅 이동 속도 칸 진입 시 탱커 이동 속도가 5 로 표시된다',
  platforms: ['android'],
  precondition: ['탱커 던전 입장 상태'],
  params: null,
  expected: null,
});

const 탱커스킬 = defineCase({
  tcId: 'BRMO-FN-SKILL-001',
  name: '탱커 던전 입장 상태 GM stat 명령 입력 시 행동 버튼 스킬이 "전투 망치" · "방패 오라" 로 표시된다',
  platforms: ['android'],
  precondition: ['탱커 던전 입장 상태'],
  params: null,
  expected: null,
});

const 스킬2없음 = defineCase({
  tcId: 'BRMO-FN-ACT-005',
  name: '탱커 던전 입장 상태 행동 막대 영역 진입 시 [스킬 2] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['탱커 던전 입장 상태'],
  params: null,
  expected: null,
});

const 행동막대 = defineCase({
  tcId: 'BRMO-FN-DHUD-007',
  name: '탱커 던전 입장 상태 던전 HUD 행동 막대 영역 진입 시 공격(1) · 스킬 1(2) · 감정(4) 버튼과 "물약 3" 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['탱커 던전 입장 상태'],
  params: null,
  expected: null,
});

const 공격효과 = defineCase({
  tcId: 'BRMO-FN-SKILL-006',
  name: '탱커 던전 입장 상태 [공격] 버튼 선택 시 영웅 몸에 공격 효과가 노출된다',
  platforms: ['android'],
  precondition: ['탱커 던전 입장 · 임프 대상 선택 상태'],
  params: null,
  expected: null,
});

const 레벨올려도체력 = defineCase({
  tcId: 'BRMO-FN-HERO-010',
  name: '탱커 던전 입장 상태 GM 명령으로 레벨 5 설정 시 내 영웅 기본 체력이 1,200 그대로 표시된다',
  platforms: ['android'],
  precondition: ['탱커 던전 입장 · 레벨 1 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-027',
  name: '탱커로 던전에 들어가 체력 · 이동 속도 · 행동 막대를 보고 임프를 공격한 뒤 레벨을 올려 체력을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [탱커체력, 탱커속도, 탱커스킬, 스킬2없음, 행동막대, 공격효과, 레벨올려도체력],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기(레벨 · 물약)', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  await test.case(탱커체력, async () => {
    await test.step('[준비!] 선택 후 던전 진입', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 던전들어가기(game, 0);
      await verify('내 영웅 기본 체력이 1,200 으로 표시된다', await 화면.내직업값('기본체력'), 1200);
    });
  });

  await test.case(탱커속도, async () => {
    await test.step('내 영웅 이동 속도 칸 진입', async () => {
      await 안내닫힌던전으로(game);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      await verify('탱커 이동 속도가 5 로 표시된다', await 화면.내직업값('이동속도'), 5);
    });
  });

  await test.case(탱커스킬, async () => {
    await test.step('GM stat 명령 입력', async () => {
      await 안내닫힌던전으로(game);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 스킬 = (값꺼내기(await GM읽기(game, 'stat'), '스킬') ?? '').split(',').filter((g) => g !== '-');
      await verify('행동 버튼 스킬이 "전투 망치" · "방패 오라" 로 표시된다', 스킬.join(' · '), '전투 망치 · 방패 오라');
    });
  });

  await test.case(스킬2없음, async () => {
    await test.step('행동 막대 영역 진입', async () => {
      await 안내닫힌던전으로(game);
      await verify('[공격] 버튼이 노출된다', await 화면.행동버튼있나(0), true, {
        blocker: true,
      });
      await verify('[스킬 2] 버튼이 노출되지 않는다', await 화면.행동버튼있나(2), false);
    });
  });

  await test.case(행동막대, async () => {
    await test.step('던전 HUD 행동 막대 영역 진입', async () => {
      await 안내닫힌던전으로(game);
      await verify('[공격] 버튼이 노출된다', await 화면.행동버튼있나(0), true, {
        blocker: true,
      });
      const 버튼 = (await 화면.행동버튼들()).map((b) => `${b.글}(${b.키})`).join(' · ');
      const 셋 = await verify('공격(1) · 스킬 1(2) · 감정(4) 버튼이 노출된다', 버튼, '공격(1) · 스킬 1(2) · 감정(4)');
      const 물약 = await verify('"물약 3" 버튼이 노출된다', await 화면.물약글(), '물약 3');
      await verify('공격(1) · 스킬 1(2) · 감정(4) 버튼과 "물약 3" 버튼이 노출된다', 셋 && 물약, true);
    });
  });

  await test.case(공격효과, async () => {
    await test.step('[공격] 버튼 선택', async () => {
      await 안내닫힌던전으로(game);
      await GM모두처치(game);
      await GM부르기(game, 'imp');
      const 임프 = (await 화면.적들())[0] ?? '';
      const 골라짐 = await 화면.적고르기(임프).then(
        () => true,
        () => false,
      );
      await verify('임프가 대상으로 골라진다', 골라짐, true, { blocker: true });
      await 화면.풀린뒤누르기(0);
      await verify('영웅 몸에 공격 효과가 노출된다', await 화면.효과뜰때까지('fx_TankAttack1', 5_000), true);
    });
  });

  await test.case(레벨올려도체력, async () => {
    await test.step('GM 명령으로 레벨 5 설정', async () => {
      await 안내닫힌던전으로(game);
      await GM레벨(game, 1);
      await verify('GM stat 레벨이 1 로 표시된다', 값꺼내기(await GM읽기(game, 'stat'), '레벨'), '1', { blocker: true });
      await GM레벨(game, 5);
      await GM체력(game, 100);
      await GM회복(game);
      await verify('내 영웅 기본 체력이 1,200 그대로 표시된다', await 화면.내체력바뀔때까지(100), 1200);
    });
  });
});
