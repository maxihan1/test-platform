import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM모두처치, GM부르기, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 안내닫힌던전으로 } from './helpers/dungeon.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 궁수체력 = defineCase({
  tcId: 'BRMO-FN-HERO-003',
  name: '로비 화면 [준비!] 선택 후 던전 진입 시 내 영웅 기본 체력이 900 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 궁수 자리 선택 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 궁수속도 = defineCase({
  tcId: 'BRMO-FN-HERO-006',
  name: '궁수 던전 입장 상태 내 영웅 이동 속도 칸 진입 시 궁수 이동 속도가 5 로 표시된다',
  platforms: ['android'],
  precondition: ['궁수 던전 입장 상태'],
  params: null,
  expected: null,
});

const 버튼넷 = defineCase({
  tcId: 'BRMO-FN-ACT-001',
  name: '궁수 던전 입장 상태 오른쪽 아래 행동 막대 영역 진입 시 행동 막대에 버튼 4개가 노출된다',
  platforms: ['android'],
  precondition: ['궁수 던전 입장 상태'],
  params: null,
  expected: null,
});

const 버튼글자 = defineCase({
  tcId: 'BRMO-FN-ACT-007',
  name: '궁수 던전 입장 상태 행동 막대 버튼 글자 영역 진입 시 버튼 글자가 "공격" · "스킬 1" · "스킬 2" · "감정" 으로 표시된다',
  platforms: ['android'],
  precondition: ['궁수 던전 입장 상태'],
  params: null,
  expected: null,
});

const 궁수스킬 = defineCase({
  tcId: 'BRMO-FN-SKILL-002',
  name: '궁수 던전 입장 상태 GM stat 명령 입력 시 행동 버튼 스킬이 "화살 쏘기" · "강화 사격" · "일제 사격" 으로 표시된다',
  platforms: ['android'],
  precondition: ['궁수 던전 입장 상태'],
  params: null,
  expected: null,
});

const 공격화살 = defineCase({
  tcId: 'BRMO-FN-ACT-002',
  name: '궁수 던전 입장 상태 [공격] 버튼 선택 시 GM stat 쓴스킬이 "화살 쏘기" 로 표시된다',
  platforms: ['android'],
  precondition: ['궁수 던전 입장 · 임프 대상 선택 상태'],
  params: null,
  expected: null,
});

const 스킬1강화 = defineCase({
  tcId: 'BRMO-FN-ACT-003',
  name: '궁수 던전 입장 상태 [스킬 1] 버튼 선택 시 GM stat 쓴스킬이 "강화 사격" 으로 표시된다',
  platforms: ['android'],
  precondition: ['궁수 던전 입장 · 임프 대상 선택 상태'],
  params: null,
  expected: null,
});

const 스킬2일제 = defineCase({
  tcId: 'BRMO-FN-ACT-004',
  name: '궁수 던전 입장 상태 [스킬 2] 버튼 선택 시 GM stat 쓴스킬이 "일제 사격" 으로 표시된다',
  platforms: ['android'],
  precondition: ['궁수 던전 입장 · 임프 대상 선택 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-028',
  name: '궁수로 던전에 들어가 체력 · 이동 속도 · 행동 버튼 넷을 보고 임프에게 세 스킬을 차례로 써 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [궁수체력, 궁수속도, 버튼넷, 버튼글자, 궁수스킬, 공격화살, 스킬1강화, 스킬2일제],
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

  const 임프고르기 = async (): Promise<boolean> => {
    await 안내닫힌던전으로(game, 2);
    await GM모두처치(game);
    await GM부르기(game, 'imp');
    const 임프 = (await 화면.적들())[0] ?? '';
    return 화면.적고르기(임프).then(
      () => true,
      () => false,
    );
  };

  await test.case(궁수체력, async () => {
    await test.step('[준비!] 선택 후 던전 진입', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 던전들어가기(game, 2);
      await verify('내 영웅 기본 체력이 900 으로 표시된다', await 화면.내직업값('기본체력'), 900);
    });
  });

  await test.case(궁수속도, async () => {
    await test.step('내 영웅 이동 속도 칸 진입', async () => {
      await 안내닫힌던전으로(game, 2);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      await verify('궁수 이동 속도가 5 로 표시된다', await 화면.내직업값('이동속도'), 5);
    });
  });

  await test.case(버튼넷, async () => {
    await test.step('오른쪽 아래 행동 막대 영역 진입', async () => {
      await 안내닫힌던전으로(game, 2);
      await verify('[공격] 버튼이 노출된다', await 화면.행동버튼있나(0), true, {
        blocker: true,
      });
      await verify('행동 막대에 버튼 4개가 노출된다', (await 화면.행동버튼들()).length, 4);
    });
  });

  await test.case(버튼글자, async () => {
    await test.step('행동 막대 버튼 글자 영역 진입', async () => {
      await 안내닫힌던전으로(game, 2);
      await verify('[공격] 버튼이 노출된다', await 화면.행동버튼있나(0), true, {
        blocker: true,
      });
      const 글자 = (await 화면.행동버튼들()).map((b) => b.글).join(' · ');
      await verify('버튼 글자가 "공격" · "스킬 1" · "스킬 2" · "감정" 으로 표시된다', 글자, '공격 · 스킬 1 · 스킬 2 · 감정');
    });
  });

  await test.case(궁수스킬, async () => {
    await test.step('GM stat 명령 입력', async () => {
      await 안내닫힌던전으로(game, 2);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 스킬 = (값꺼내기(await GM읽기(game, 'stat'), '스킬') ?? '').split(',').filter((g) => g !== '-');
      await verify('행동 버튼 스킬이 "화살 쏘기" · "강화 사격" · "일제 사격" 으로 표시된다', 스킬.join(' · '), '화살 쏘기 · 강화 사격 · 일제 사격');
    });
  });

  await test.case(공격화살, async () => {
    await test.step('[공격] 버튼 선택', async () => {
      await verify('임프가 대상으로 골라진다', await 임프고르기(), true, {
        blocker: true,
      });
      await 화면.풀린뒤누르기(0);
      await verify('GM stat 쓴스킬이 "화살 쏘기" 로 표시된다', 값꺼내기(await GM읽기(game, 'stat'), '쓴스킬'), '화살 쏘기');
    });
  });

  await test.case(스킬1강화, async () => {
    await test.step('[스킬 1] 버튼 선택', async () => {
      await verify('임프가 대상으로 골라진다', await 임프고르기(), true, {
        blocker: true,
      });
      await 화면.눌러둔채효과보기(1, 'ChargeUpInput');
      await verify('GM stat 쓴스킬이 "강화 사격" 으로 표시된다', 값꺼내기(await GM읽기(game, 'stat'), '쓴스킬'), '강화 사격');
    });
  });

  await test.case(스킬2일제, async () => {
    await test.step('[스킬 2] 버튼 선택', async () => {
      await verify('임프가 대상으로 골라진다', await 임프고르기(), true, {
        blocker: true,
      });
      await 화면.풀린뒤누르기(2);
      await verify('GM stat 쓴스킬이 "일제 사격" 으로 표시된다', 값꺼내기(await GM읽기(game, 'stat'), '쓴스킬'), '일제 사격');
    });
  });
});
