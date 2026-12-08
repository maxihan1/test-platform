import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, GM퀘스트채우기, GM퀘스트처음, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 임프보상받은상태로 } from './helpers/lobby.helper.js';
import { 색16진 } from './helpers/read.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 퀘스트창 } from './pages/quest.page.js';
import { 상점창 } from './pages/shop.page.js';

const 받음색16진 = (색: number[] | null): string | null => (색 === null ? null : 색16진(색));

const 보상알림 = defineCase({
  tcId: 'BRMO-FN-QUEST-005',
  name: '[일일 퀘스트] 창 [상점에서 물건 구매] [보상 받기] 선택 시 "보상 받음 +50 골드 · +50 경험치" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 구매 퀘스트 목표 채움 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 받음표시 = defineCase({
  tcId: 'BRMO-FN-QUEST-006',
  name: '[일일 퀘스트] 창 [임프 30마리 처치] [보상 받기] 선택 시 버튼 자리에 초록 "받음" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 임프 처치 퀘스트 목표 채움 상태'],
  params: null,
  expected: null,
});

const 받음색 = defineCase({
  tcId: 'BRMO-FN-WIN-019',
  name: '[일일 퀘스트] 창 퀘스트 줄 "받음" 영역 진입 시 "받음" 글이 초록(#80F280)으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 보상 받은 퀘스트 상태'],
  params: null,
  expected: null,
});

const 다시못받음 = defineCase({
  tcId: 'BRMO-FN-QUEST-007',
  name: '[일일 퀘스트] 창 받은 퀘스트 버튼 자리 선택 시 골드와 경험치가 변경되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 보상 받은 퀘스트 상태'],
  params: null,
  expected: null,
});

const 진행상한 = defineCase({
  tcId: 'BRMO-FN-QUEST-003',
  name: '로비 화면 상점에서 조약돌 2번 구매 후 퀘스트 창 진입 시 [상점에서 물건 구매] 진행이 "1/1" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 퀘스트 처음 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-072',
  name: 'GM 으로 목표를 채운 퀘스트의 보상을 받아 알림 · 받음 표시를 보고 다시 받지 못하는 것과 진행 상한을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [보상알림, 받음표시, 받음색, 다시못받음, 진행상한],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);

  await test.cleanup('일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(보상알림, async () => {
    await test.step('[상점에서 물건 구매] [보상 받기] 선택', async () => {
      await GM퀘스트처음(game);
      await GM퀘스트채우기(game);
      const 창 = await 퀘스트창.열기(game);
      await verify('[상점에서 물건 구매] 줄 [보상 받기] 버튼이 켜진 채 표시된다', await 창.받기버튼기다리기('상점에서 물건 구매', '켜짐'), '켜짐', { blocker: true });
      await 창.보상받기('상점에서 물건 구매');
      await verify('"보상 받음 +50 골드 · +50 경험치" 알림이 노출된다', (await hud.알림기다리기('보상 받음 +50 골드 · +50 경험치')) !== null, true);
    });
  });

  await test.case(받음표시, async () => {
    await test.step('GM 으로 퀘스트를 처음으로 돌린 뒤 목표 채우기', async () => {
      await GM퀘스트처음(game);
      await GM퀘스트채우기(game);
    });
    await test.step('[임프 30마리 처치] [보상 받기] 선택', async () => {
      const 창 = await 퀘스트창.열기(game);
      await verify('[임프 30마리 처치] 줄 [보상 받기] 버튼이 켜진 채 표시된다', await 창.받기버튼기다리기('임프 30마리 처치', '켜짐'), '켜짐', { blocker: true });
      await 창.보상받기('임프 30마리 처치');
      const 글 = await verify('버튼 자리에 "받음" 이 표시된다', await 창.받음글('임프 30마리 처치'), '받음');
      const 초록 = await verify('"받음" 글이 초록(#80F280)으로 표시된다', 받음색16진(await 창.받음글색('임프 30마리 처치')), '#80F280');
      await verify('버튼 자리에 초록 "받음" 이 표시된다', 글 && 초록, true);
    });
  });

  await test.case(받음색, async () => {
    await test.step('받음 색 확인 전 임프 처치 퀘스트 보상을 받은 상태로 맞추기', async () => {
      await 임프보상받은상태로(game);
    });
    await test.step('퀘스트 줄 "받음" 영역 진입', async () => {
      const 창 = await 퀘스트창.열기(game);
      await verify('[임프 30마리 처치] 줄에 "받음" 이 있는 채 표시된다', await 창.받음글('임프 30마리 처치'), '받음', { blocker: true });
      await verify('"받음" 글이 초록(#80F280)으로 표시된다', 받음색16진(await 창.받음글색('임프 30마리 처치')), '#80F280');
    });
  });

  await test.case(다시못받음, async () => {
    await test.step('다시 받기 전 임프 처치 퀘스트 보상을 받은 상태로 맞추기', async () => {
      await 임프보상받은상태로(game);
    });
    await test.step('받은 퀘스트 버튼 자리 선택', async () => {
      const 창 = await 퀘스트창.열기(game);
      await verify('[임프 30마리 처치] 줄에 "받음" 이 있는 채 표시된다', await 창.받음글('임프 30마리 처치'), '받음', { blocker: true });
      const 앞골드 = await hud.골드글();
      const 앞경험치 = await hud.경험치글();
      await 창.받음누르기('임프 30마리 처치');
      await hud.알림모으기(3_000);
      const 골드 = await verify('골드가 그대로 표시된다', await hud.골드글(), 앞골드);
      const 경험치 = await verify('경험치가 그대로 표시된다', await hud.경험치글(), 앞경험치);
      await verify('골드와 경험치가 변경되지 않는다', 골드 && 경험치, true);
    });
  });

  await test.case(진행상한, async () => {
    await test.step('상점에서 조약돌 2번 구매 후 퀘스트 창 진입', async () => {
      await GM퀘스트처음(game);
      await GM골드(game, 200);
      await hud.골드글기다리기('200 G');
      const 처음창 = await 퀘스트창.열기(game);
      await verify('[상점에서 물건 구매] 진행이 "0/" 으로 시작해 표시된다', (await 처음창.진행글('상점에서 물건 구매')).startsWith('0/'), true, { blocker: true });
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      await hud.골드글기다리기('197 G');
      await 상점.구매('조약돌');
      await hud.골드글기다리기('194 G');
      const 창 = await 퀘스트창.열기(game);
      await verify('[상점에서 물건 구매] 진행이 "1/1" 로 표시된다', await 창.진행글기다리기('상점에서 물건 구매', '1/1'), '1/1');
    });
  });
});
