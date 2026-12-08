import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM모두처치, GM부르기, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 안내닫힌던전으로 } from './helpers/dungeon.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 도적체력 = defineCase({
  tcId: 'BRMO-FN-HERO-005',
  name: '로비 화면 [준비!] 선택 후 던전 진입 시 내 영웅 기본 체력이 1,000 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 도적 자리 선택 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 도적속도 = defineCase({
  tcId: 'BRMO-FN-HERO-007',
  name: '도적 던전 입장 상태 내 영웅 이동 속도 칸 진입 시 도적 이동 속도가 5 로 표시된다',
  platforms: ['android'],
  precondition: ['도적 던전 입장 상태'],
  params: null,
  expected: null,
});

const 도적스킬 = defineCase({
  tcId: 'BRMO-FN-SKILL-004',
  name: '도적 던전 입장 상태 GM stat 명령 입력 시 행동 버튼 스킬이 "급소 찌르기" · "질주 공격" · "은신" 으로 표시된다',
  platforms: ['android'],
  precondition: ['도적 던전 입장 상태'],
  params: null,
  expected: null,
});

const 질주공격 = defineCase({
  tcId: 'BRMO-FN-SKILL-022',
  name: '도적 던전 입장 상태 휴대폰에서 [스킬 1] 버튼 선택 시 GM stat 쓴스킬이 "질주 공격" 으로 표시된다',
  platforms: ['android'],
  precondition: ['도적 던전 입장 · 임프 대상 선택 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-030',
  name: '도적으로 던전에 들어가 체력 · 이동 속도 · 행동 버튼 스킬을 보고 임프에게 질주 공격을 써 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [도적체력, 도적속도, 도적스킬, 질주공격],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기(적 처치로 오른 레벨)', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  await test.case(도적체력, async () => {
    await test.step('[준비!] 선택 후 던전 진입', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 던전들어가기(game, 6);
      await verify('내 영웅 기본 체력이 1,000 으로 표시된다', await 화면.내직업값('기본체력'), 1000);
    });
  });

  await test.case(도적속도, async () => {
    await test.step('내 영웅 이동 속도 칸 진입', async () => {
      await 안내닫힌던전으로(game, 6);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      await verify('도적 이동 속도가 5 로 표시된다', await 화면.내직업값('이동속도'), 5);
    });
  });

  await test.case(도적스킬, async () => {
    await test.step('GM stat 명령 입력', async () => {
      await 안내닫힌던전으로(game, 6);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 스킬 = (값꺼내기(await GM읽기(game, 'stat'), '스킬') ?? '').split(',').filter((g) => g !== '-');
      await verify('행동 버튼 스킬이 "급소 찌르기" · "질주 공격" · "은신" 으로 표시된다', 스킬.join(' · '), '급소 찌르기 · 질주 공격 · 은신');
    });
  });

  await test.case(질주공격, async () => {
    await test.step('휴대폰에서 [스킬 1] 버튼 선택', async () => {
      await 안내닫힌던전으로(game, 6);
      await GM모두처치(game);
      await GM부르기(game, 'imp');
      const 임프 = (await 화면.적들())[0] ?? '';
      const 골라짐 = await 화면.적고르기(임프).then(
        () => true,
        () => false,
      );
      await verify('임프가 대상으로 골라진다', 골라짐, true, { blocker: true });
      await 화면.풀린뒤누르기(1);
      await verify('GM stat 쓴스킬이 "질주 공격" 으로 표시된다', 값꺼내기(await GM읽기(game, 'stat'), '쓴스킬'), '질주 공격');
    });
  });
});
