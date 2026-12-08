import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 표줄값 } from './helpers/dungeon.helper.js';
import { GM읽기, 값꺼내기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';

const 질주공격 = defineCase({
  tcId: 'BRMO-FN-SKILL-016',
  name: '던전 화면 GM data skill 명령 입력 후 [질주 공격] 값 읽기 시 [질주 공격] 값 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 은신 = defineCase({
  tcId: 'BRMO-FN-SKILL-017',
  name: '던전 화면 GM data skill 명령 입력 후 [은신] 값 읽기 시 [은신] 값 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 부활 = defineCase({
  tcId: 'BRMO-FN-SKILL-018',
  name: '던전 화면 GM data skill 명령 입력 후 [부활] 값 읽기 시 [부활] 값 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 들기 = defineCase({
  tcId: 'BRMO-FN-SKILL-019',
  name: '던전 화면 GM data skill 명령 입력 후 [들기] 값 읽기 시 [들기] 값 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 내려놓기 = defineCase({
  tcId: 'BRMO-FN-SKILL-020',
  name: '던전 화면 GM data skill 명령 입력 후 [내려놓기] 값 읽기 시 [내려놓기] 값 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 돌진없음 = defineCase({
  tcId: 'BRMO-FN-SKILL-021',
  name: '탱커 던전 입장 상태 GM stat 명령으로 탱커 행동 버튼 스킬 읽기 시 탱커 행동 버튼 스킬에 "돌진" 이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['탱커 던전 입장 상태'],
  params: null,
  expected: null,
});

const 부활사거리 = defineCase({
  tcId: 'BRMO-FN-FAINT-005',
  name: '던전 화면 GM data skill 명령 입력 후 부활 사거리 읽기 시 부활 사거리가 2 로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-105',
  name: '던전에서 GM data skill 로 도적 스킬 · 공통 행동 값을 읽고 탱커 버튼에 없는 돌진과 부활 사거리를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [질주공격, 은신, 부활, 들기, 내려놓기, 돌진없음, 부활사거리],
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

  await test.case(질주공격, async () => {
    await test.step('GM data skill 명령 입력 후 [질주 공격] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '도적(Rogue)', '질주 공격');
      const 수치 = await verify('[질주 공격] 값이 30 으로 표시된다', 값?.값, 30);
      const 사거리 = await verify('[질주 공격] 사거리가 20 으로 표시된다', 값?.사거리, 20);
      const 재사용 = await verify('[질주 공격] 재사용 대기가 2초로 표시된다', 값?.재사용, 2);
      await verify('[질주 공격] 값 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(은신, async () => {
    await test.step('GM data skill 명령 입력 후 [은신] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '도적(Rogue)', '은신');
      const 수치 = await verify('[은신] 값이 0(없음)으로 표시된다', 값?.값, 0);
      const 사거리 = await verify('[은신] 사거리가 0(자신)으로 표시된다', 값?.사거리, 0);
      const 재사용 = await verify('[은신] 재사용 대기가 없음(0초)으로 표시된다', 값?.재사용, 0);
      await verify('[은신] 값 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(부활, async () => {
    await test.step('GM data skill 명령 입력 후 [부활] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '공통 행동', '부활');
      const 수치 = await verify('[부활] 값이 400 으로 표시된다', 값?.값, 400);
      const 사거리 = await verify('[부활] 사거리가 2 로 표시된다', 값?.사거리, 2);
      const 재사용 = await verify('[부활] 재사용 대기가 없음(0초)으로 표시된다', 값?.재사용, 0);
      await verify('[부활] 값 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(들기, async () => {
    await test.step('GM data skill 명령 입력 후 [들기] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '공통 행동', '들기');
      const 수치 = await verify('[들기] 값이 0(없음)으로 표시된다', 값?.값, 0);
      const 사거리 = await verify('[들기] 사거리가 2 로 표시된다', 값?.사거리, 2);
      const 재사용 = await verify('[들기] 재사용 대기가 1.5초로 표시된다', 값?.재사용, 1.5);
      await verify('[들기] 값 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(내려놓기, async () => {
    await test.step('GM data skill 명령 입력 후 [내려놓기] 값 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '공통 행동', '내려놓기');
      const 수치 = await verify('[내려놓기] 값이 0(없음)으로 표시된다', 값?.값, 0);
      const 사거리 = await verify('[내려놓기] 사거리가 2 로 표시된다', 값?.사거리, 2);
      const 재사용 = await verify('[내려놓기] 재사용 대기가 1.5초로 표시된다', 값?.재사용, 1.5);
      await verify('[내려놓기] 값 · 사거리 · 재사용 대기가 스킬 표 값과 같게 표시된다', 수치 && 사거리 && 재사용, true);
    });
  });

  await test.case(돌진없음, async () => {
    await test.step('GM stat 명령으로 탱커 행동 버튼 스킬 읽기', async () => {
      const 줄 = await GM읽기(game, 'stat');
      await verify('GM stat 직업이 탱커로 표시된다', 값꺼내기(줄, '직업'), '탱커', {
        blocker: true,
      });
      const 스킬 = (값꺼내기(줄, '스킬') ?? '').split(',');
      await verify('탱커 행동 버튼 스킬에 "돌진" 이 표시되지 않는다', 스킬.includes('돌진'), false);
    });
  });

  await test.case(부활사거리, async () => {
    await test.step('GM data skill 명령 입력 후 부활 사거리 읽기', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 값 = 표줄값(await GM읽기(game, 'data skill'), '공통 행동', '부활');
      await verify('부활 사거리가 2 로 표시된다', 값?.사거리, 2);
    });
  });
});
