import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 표줄값 } from './helpers/dungeon.helper.js';
import { GM읽기, 값꺼내기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';

const 전투망치 = defineCase({
  tcId: 'BRMO-FN-SKILL-008',
  name: '던전 화면 GM data skill 명령 입력 후 [전투 망치] 값 읽기 시 [전투 망치] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 방패오라 = defineCase({
  tcId: 'BRMO-FN-SKILL-009',
  name: '던전 화면 GM data skill 명령 입력 후 [방패 오라] 값 읽기 시 [방패 오라] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  held: '보류 — GM data skill 은 스킬마다 값 · 사거리 · 재사용만 찍어 [방패 오라] 효과 5초 · 반경 6 을 읽을 길 없음(시험 주소 · 운영 API · 게임 함수에도 스킬 효과 시간 · 반경을 읽는 길이 없다)',
  params: null,
  expected: null,
});

const 화살쏘기 = defineCase({
  tcId: 'BRMO-FN-SKILL-010',
  name: '던전 화면 GM data skill 명령 입력 후 [화살 쏘기] 값 읽기 시 [화살 쏘기] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 강화사격 = defineCase({
  tcId: 'BRMO-FN-SKILL-011',
  name: '던전 화면 GM data skill 명령 입력 후 [강화 사격] 값 읽기 시 [강화 사격] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  held: '보류 — GM data skill 은 스킬마다 첫 단계 값 · 사거리 · 재사용만 찍어 [강화 사격] 둘째 · 셋째 단계(피해 10 · 15, 사거리 30 · 50)를 읽을 길 없음(시험 주소 · 운영 API · 게임 함수에도 모은 단계 값을 읽는 길이 없다)',
  params: null,
  expected: null,
});

const 일제사격 = defineCase({
  tcId: 'BRMO-FN-SKILL-012',
  name: '던전 화면 GM data skill 명령 입력 후 [일제 사격] 값 읽기 시 [일제 사격] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 마력탄 = defineCase({
  tcId: 'BRMO-FN-SKILL-013',
  name: '던전 화면 GM data skill 명령 입력 후 [마력탄] 값 읽기 시 [마력탄] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 치유의손길 = defineCase({
  tcId: 'BRMO-FN-SKILL-014',
  name: '던전 화면 GM data skill 명령 입력 후 [치유의 손길] 값 읽기 시 [치유의 손길] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 급소찌르기 = defineCase({
  tcId: 'BRMO-FN-SKILL-015',
  name: '던전 화면 GM data skill 명령 입력 후 [급소 찌르기] 값 읽기 시 [급소 찌르기] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 공통행동 = defineCase({
  tcId: 'BRMO-FN-SKILL-005',
  name: '던전 화면 GM data skill 명령 입력 후 공통 행동 줄 읽기 시 공통 행동 줄에 "부활" · "들기" · "내려놓기" 가 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-104',
  name: '던전에서 GM data skill 로 스킬 표를 읽어 탱커 · 궁수 · 마법사 · 도적 스킬과 공통 행동을 기획서 표와 비교한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [전투망치, 화살쏘기, 일제사격, 마력탄, 치유의손길, 급소찌르기, 공통행동, 방패오라, 강화사격],
});

test(procedure, async ({ game, admin, params }) => {
  await test.cleanup('치울 것 없음(GM 표 읽기만 한다)', async () => {
    await Promise.resolve();
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 던전들어가기(game, 0);
  });

  await test.case(전투망치, async () => {
    await test.step('GM data skill 명령 입력 후 [전투 망치] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '탱커(Tank)', '전투 망치');
      const 수치 = await verify('[전투 망치] 피해가 10 으로 표시된다', 값?.값, 10);
      const 사거리 = await verify('[전투 망치] 사거리가 2 로 표시된다', 값?.사거리, 2);
      const 재사용 = await verify('[전투 망치] 재사용 대기가 없음(0초)으로 표시된다', 값?.재사용, 0);
      await verify('[전투 망치] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(화살쏘기, async () => {
    await test.step('GM data skill 명령 입력 후 [화살 쏘기] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '궁수(Archer)', '화살 쏘기');
      const 수치 = await verify('[화살 쏘기] 피해가 5 로 표시된다', 값?.값, 5);
      const 사거리 = await verify('[화살 쏘기] 사거리가 20 으로 표시된다', 값?.사거리, 20);
      const 재사용 = await verify('[화살 쏘기] 재사용 대기가 0.25초로 표시된다', 값?.재사용, 0.25);
      await verify('[화살 쏘기] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(일제사격, async () => {
    await test.step('GM data skill 명령 입력 후 [일제 사격] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '궁수(Archer)', '일제 사격');
      const 수치 = await verify('[일제 사격] 피해가 7 으로 표시된다', 값?.값, 7);
      const 사거리 = await verify('[일제 사격] 사거리가 20 으로 표시된다', 값?.사거리, 20);
      const 재사용 = await verify('[일제 사격] 재사용 대기가 없음(0초)으로 표시된다', 값?.재사용, 0);
      await verify('[일제 사격] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(마력탄, async () => {
    await test.step('GM data skill 명령 입력 후 [마력탄] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '마법사(Mage)', '마력탄');
      const 수치 = await verify('[마력탄] 피해가 5 로 표시된다', 값?.값, 5);
      const 사거리 = await verify('[마력탄] 사거리가 20 으로 표시된다', 값?.사거리, 20);
      const 재사용 = await verify('[마력탄] 재사용 대기가 0.5초로 표시된다', 값?.재사용, 0.5);
      await verify('[마력탄] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(치유의손길, async () => {
    await test.step('GM data skill 명령 입력 후 [치유의 손길] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '마법사(Mage)', '치유의 손길');
      const 수치 = await verify('[치유의 손길] 회복량이 250 으로 표시된다', Math.abs(값?.값 ?? Number.NaN), 250);
      const 사거리 = await verify('[치유의 손길] 사거리가 10 으로 표시된다', 값?.사거리, 10);
      const 재사용 = await verify('[치유의 손길] 재사용 대기가 없음(0초)으로 표시된다', 값?.재사용, 0);
      await verify('[치유의 손길] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(급소찌르기, async () => {
    await test.step('GM data skill 명령 입력 후 [급소 찌르기] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '도적(Rogue)', '급소 찌르기');
      const 수치 = await verify('[급소 찌르기] 피해가 15 로 표시된다', 값?.값, 15);
      const 사거리 = await verify('[급소 찌르기] 사거리가 2 로 표시된다', 값?.사거리, 2);
      const 재사용 = await verify('[급소 찌르기] 재사용 대기가 없음(0초)으로 표시된다', 값?.재사용, 0);
      await verify('[급소 찌르기] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(공통행동, async () => {
    await test.step('GM data skill 명령 입력 후 공통 행동 줄 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 줄 = (await GM읽기(game, 'data skill')).filter((g) => g.includes('공통 행동'));
      const 이름 = (값꺼내기(줄, '스킬') ?? '').split('),').map((g) => g.split('(')[0]?.trim() ?? '');
      await verify('공통 행동 줄에 "부활" · "들기" · "내려놓기" 가 표시된다', 이름.join(' · '), '부활 · 들기 · 내려놓기');
    });
  });

  await test.case(방패오라, async () => {
    await test.step('GM data skill 명령 입력 후 [방패 오라] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '탱커(Tank)', '방패 오라');
      const 수치 = await verify('[방패 오라] 피해가 30 으로 표시된다', 값?.값, 30);
      const 사거리 = await verify('[방패 오라] 사거리가 0(자신 주변)으로 표시된다', 값?.사거리, 0);
      const 재사용 = await verify('[방패 오라] 재사용 대기가 1.2초로 표시된다', 값?.재사용, 1.2);
      await verify('[방패 오라] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(강화사격, async () => {
    await test.step('GM data skill 명령 입력 후 [강화 사격] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '궁수(Archer)', '강화 사격');
      const 수치 = await verify('[강화 사격] 피해가 5(첫 단계)로 표시된다', 값?.값, 5);
      const 사거리 = await verify('[강화 사격] 사거리가 20(첫 단계)로 표시된다', 값?.사거리, 20);
      const 재사용 = await verify('[강화 사격] 재사용 대기가 0.7초로 표시된다', 값?.재사용, 0.7);
      await verify('[강화 사격] 피해 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });
});
