import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM퀘스트채우기, GM퀘스트처음, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로, 장면 } from './helpers/scene.helper.js';
import { 퀘스트창 } from './pages/quest.page.js';

const 퀘스트셋 = ['임프 30마리 처치', '던전 보스 처치', '상점에서 물건 구매'];

const 창열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-008',
  name: '로비 화면 메뉴 [퀘스트] 선택 시 [일일 퀘스트] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 제목 = defineCase({
  tcId: 'BRMO-FN-QUEST-008',
  name: '[일일 퀘스트] 창 진입 시 창 제목에 "일일 퀘스트" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 일일 퀘스트 창 노출 상태'],
  params: null,
  expected: null,
});

const 세종류 = defineCase({
  tcId: 'BRMO-FN-QUEST-001',
  name: '[일일 퀘스트] 창 퀘스트 목록 진입 시 "임프 30마리 처치" · "던전 보스 처치" · "상점에서 물건 구매" 3종이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 일일 퀘스트 창 노출 상태'],
  params: null,
  expected: null,
});

const 처음상태 = defineCase({
  tcId: 'BRMO-FN-QUEST-002',
  name: '퀘스트 처음 상태 일일 퀘스트 창 진입 시 받기 버튼 없이 3종 모두 진행 "0/" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 퀘스트 처음 상태'],
  params: null,
  expected: null,
});

const 줄모양 = defineCase({
  tcId: 'BRMO-FN-QUEST-009',
  name: '[일일 퀘스트] 창 퀘스트 줄 진입 시 퀘스트 줄 3줄에 이름과 "보상 골드 · 경험치" 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 일일 퀘스트 창 노출 상태'],
  params: null,
  expected: null,
});

const 받기꺼짐 = defineCase({
  tcId: 'BRMO-FN-QUEST-011',
  name: '[일일 퀘스트] 창 [보상 받기] 버튼 영역 진입 시 [보상 받기] 버튼이 흐리게 비활성화된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 퀘스트 처음 상태'],
  params: null,
  expected: null,
});

const 받기켜짐 = defineCase({
  tcId: 'BRMO-FN-QUEST-004',
  name: '[일일 퀘스트] 창 GM 으로 목표를 채운 뒤 [보상 받기] 버튼 영역 진입 시 목표를 채운 퀘스트 [보상 받기] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['로비 화면 · GM 으로 퀘스트 목표 채움 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-071',
  name: '로비에서 일일 퀘스트 창을 열어 퀘스트 셋의 이름 · 보상 · 진행 막대 · 버튼을 보고 GM 으로 목표를 채워 [보상 받기]가 살아나는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [창열기, 제목, 세종류, 처음상태, 줄모양, 받기꺼짐, 받기켜짐],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(창열기, async () => {
    await test.step('메뉴 [퀘스트] 선택', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 창 = await 퀘스트창.열기(game);
      await verify('[일일 퀘스트] 창이 노출된다', await 창.떴나(), true);
      const 배치 = await game.layout('/Showcase HUD/Window 일일 퀘스트');
      await verify('[일일 퀘스트] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
    });
  });

  await test.case(제목, async () => {
    await test.step('일일 퀘스트 창 진입', async () => {
      const 창 = await 퀘스트창.열기(game);
      await verify('[일일 퀘스트] 창이 열린 채 표시된다', await 창.떴나(), true, { blocker: true });
      await verify('창 제목에 "일일 퀘스트" 문구가 노출된다', await 창.제목(), '일일 퀘스트');
    });
  });

  await test.case(세종류, async () => {
    await test.step('퀘스트 목록 진입', async () => {
      const 창 = await 퀘스트창.열기(game);
      await verify('[일일 퀘스트] 창이 열린 채 표시된다', await 창.떴나(), true, { blocker: true });
      await verify('"임프 30마리 처치" · "던전 보스 처치" · "상점에서 물건 구매" 3종이 표시된다', [...(await 창.이름들())].sort().join(', '), [...퀘스트셋].sort().join(', '));
    });
  });

  await test.case(처음상태, async () => {
    await test.step('퀘스트 처음 상태 일일 퀘스트 창 진입', async () => {
      await GM퀘스트처음(game);
      const 창 = await 퀘스트창.열기(game);
      await verify('[임프 30마리 처치] 진행이 처음으로 돌아가 "0/30" 으로 표시된다', await 창.진행글기다리기('임프 30마리 처치', '0/30'), '0/30', { blocker: true });
      const 줄들 = await 창.줄들();
      const 세줄 = await verify('퀘스트 줄이 3줄 표시된다', 줄들.length, 3);
      const 켜진줄 = await verify(
        '받을 수 있는 [보상 받기] 버튼이 노출되지 않는다',
        줄들
          .filter((줄) => 줄.받기버튼 === '켜짐')
          .map((줄) => 줄.이름)
          .join(', '),
        '',
      );
      const 진행 = await verify(
        '3종 모두 진행 "0/" 이 표시된다',
        줄들
          .filter((줄) => !줄.진행.startsWith('0/'))
          .map((줄) => 줄.이름)
          .join(', '),
        '',
      );
      await verify('받기 버튼 없이 3종 모두 진행 "0/" 이 표시된다', 세줄 && 켜진줄 && 진행, true);
    });
  });

  await test.case(줄모양, async () => {
    await test.step('퀘스트 줄 진입', async () => {
      const 창 = await 퀘스트창.열기(game);
      await verify('[일일 퀘스트] 창이 열린 채 표시된다', await 창.떴나(), true, { blocker: true });
      const 맞는줄 = (await 창.줄들()).filter((줄) => 줄.이름 !== '' && 줄.보상.includes('골드') && 줄.보상.includes('경험치'));
      await verify('퀘스트 줄 3줄에 이름과 "보상 골드 · 경험치" 가 표시된다', 맞는줄.length, 3);
    });
  });

  await test.case(받기꺼짐, async () => {
    await test.step('[보상 받기] 버튼 영역 진입', async () => {
      await GM퀘스트처음(game);
      const 창 = await 퀘스트창.열기(game);
      await verify('[일일 퀘스트] 창이 열린 채 표시된다', await 창.떴나(), true, { blocker: true });
      const 상태들: string[] = [];
      for (const 이름 of 퀘스트셋) 상태들.push(await 창.받기버튼(이름));
      await verify('[보상 받기] 버튼이 흐리게 비활성화된다', 상태들.join(', '), '꺼짐, 꺼짐, 꺼짐');
    });
  });

  await test.case(받기켜짐, async () => {
    await test.step('GM 으로 목표를 채운 뒤 [보상 받기] 버튼 영역 진입', async () => {
      await GM퀘스트처음(game);
      await GM퀘스트채우기(game);
      const 창 = await 퀘스트창.열기(game);
      await verify('[임프 30마리 처치] 진행이 "30/30" 으로 채워진 채 표시된다', await 창.진행글기다리기('임프 30마리 처치', '30/30'), '30/30', { blocker: true });
      const 상태들: string[] = [];
      for (const 이름 of 퀘스트셋) 상태들.push(await 창.받기버튼기다리기(이름, '켜짐'));
      await verify('목표를 채운 퀘스트 [보상 받기] 버튼이 활성화된다', 상태들.join(', '), '켜짐, 켜짐, 켜짐');
    });
  });
});
