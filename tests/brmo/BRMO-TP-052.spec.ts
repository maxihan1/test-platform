import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, GM레벨, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 장착상태로 } from './helpers/lobby.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 상점창 } from './pages/shop.page.js';

const 장착알림 = defineCase({
  tcId: 'BRMO-FN-EQUIP-002',
  name: '[가방] 창 [녹슨 단검] 줄 [장착] 선택 시 "녹슨 단검 장착" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 · 장착 없음 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 무기칸 = defineCase({
  tcId: 'BRMO-FN-ITEM-002',
  name: '[가방] 창 [녹슨 단검] 줄 [장착] 버튼 선택 시 장착 중 [무기] 칸에 [녹슨 단검] 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 · 녹슨 단검 미장착 상태'],
  params: null,
  expected: null,
});

const 공격배율 = defineCase({
  tcId: 'BRMO-FN-ITEM-001',
  name: '로비 화면 녹슨 단검 장착 후 GM stat 명령 입력 시 GM stat 공격배율이 1.05 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 1 · 녹슨 단검 미장착 상태'],
  params: null,
  expected: null,
});

const 목록에서빠짐 = defineCase({
  tcId: 'BRMO-FN-BAG-004',
  name: '[가방] 창 가방 목록 진입 시 가방 목록에 [녹슨 단검] 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 장착 상태'],
  params: null,
  expected: null,
});

const 왼쪽칸 = defineCase({
  tcId: 'BRMO-FN-BAG-005',
  name: '[가방] 창 왼쪽 장착 칸 진입 시 왼쪽 [무기] 칸에 [녹슨 단검] 이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 장착 상태'],
  params: null,
  expected: null,
});

const 장착칸모양 = defineCase({
  tcId: 'BRMO-FN-BAG-010',
  name: '[가방] 창 [무기] 장착 칸 진입 시 장착 칸에 등급 색 이름 "녹슨 단검" · 설명 "공격력 +5%" · [해제] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 장착 상태'],
  params: null,
  expected: null,
});

const 갑옷칸 = defineCase({
  tcId: 'BRMO-FN-ITEM-004',
  name: '[가방] 창 [가죽 갑옷] 줄 [장착] 버튼 선택 시 장착 중 [갑옷] 칸에 [가죽 갑옷] 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 · 가죽 갑옷 미장착 상태'],
  params: null,
  expected: null,
});

const 방어율 = defineCase({
  tcId: 'BRMO-FN-ITEM-003',
  name: '로비 화면 가죽 갑옷 장착 후 GM stat 명령 입력 시 GM stat 방어율이 0.08 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 1 · 가죽 갑옷 미장착 상태'],
  params: null,
  expected: null,
});

const 장신구칸 = defineCase({
  tcId: 'BRMO-FN-ITEM-006',
  name: '[가방] 창 [행운의 반지] 줄 [장착] 버튼 선택 시 장착 중 [장신구] 칸에 [행운의 반지] 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 · 행운의 반지 미장착 상태'],
  params: null,
  expected: null,
});

const 골드배율 = defineCase({
  tcId: 'BRMO-FN-ITEM-005',
  name: '로비 화면 행운의 반지 장착 후 GM stat 명령 입력 시 GM stat 골드배율이 1.2 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 행운의 반지 미장착 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-052',
  name: '로비 가방 창에서 무기 · 갑옷 · 장신구를 하나씩 장착해 장착 칸 · 목록 · 배율 · 알림을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [장착알림, 무기칸, 공격배율, 목록에서빠짐, 왼쪽칸, 장착칸모양, 갑옷칸, 방어율, 장신구칸, 골드배율],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);

  await test.cleanup('일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 녹슨 단검 · 가죽 갑옷 · 행운의 반지 구매', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
    await GM골드(game, 480);
    await hud.골드글기다리기('480 G');
    const 상점 = await 상점창.열기(game);
    await 상점.구매('녹슨 단검');
    await hud.골드글기다리기('400 G');
    await 상점.구매('가죽 갑옷');
    await hud.골드글기다리기('300 G');
    await 상점.구매('행운의 반지');
    await hud.골드글기다리기('0 G');
    await 상점.닫기();
  });

  await test.case(장착알림, async () => {
    await test.step('[녹슨 단검] 줄 [장착] 선택', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('[무기] 칸이 비어 있는 채 표시된다', await 가방.칸아이템('무기'), '비어 있음', { blocker: true });
      await 가방.장착('녹슨 단검');
      await verify('"녹슨 단검 장착" 알림이 노출된다', (await hud.알림기다리기('녹슨 단검 장착')) !== null, true);
    });
  });

  await test.case(무기칸, async () => {
    await test.step('[녹슨 단검] 줄 [장착] 버튼 선택', async () => {
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('무기')) !== '비어 있음') await 가방.해제('무기');
      await verify('[무기] 칸이 비어 있는 채 표시된다', await 가방.칸아이템기다리기('무기', '비어 있음'), '비어 있음', { blocker: true });
      await 가방.장착('녹슨 단검');
      await verify('장착 중 [무기] 칸에 [녹슨 단검] 이 표시된다', await 가방.칸아이템기다리기('무기', '녹슨 단검'), '녹슨 단검');
    });
  });

  await test.case(공격배율, async () => {
    await test.step('녹슨 단검 장착 후 GM stat 명령 입력', async () => {
      await GM레벨(game, 1);
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('무기')) !== '비어 있음') await 가방.해제('무기');
      await verify('[무기] 칸이 비어 있는 채 표시된다', await 가방.칸아이템기다리기('무기', '비어 있음'), '비어 있음', { blocker: true });
      await 가방.장착('녹슨 단검');
      await 가방.칸아이템기다리기('무기', '녹슨 단검');
      const 줄들 = await GM읽기(game, 'stat');
      await verify('GM stat 공격배율이 1.05 로 표시된다', Number(값꺼내기(줄들, '공격배율')), 1.05);
    });
  });

  await test.case(목록에서빠짐, async () => {
    await test.step('목록 확인 전 녹슨 단검을 [무기] 칸에 장착하기', async () => {
      await 장착상태로(game, '녹슨 단검', '무기');
    });
    await test.step('가방 목록 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('[무기] 칸에 [녹슨 단검] 이 장착된 채 표시된다', await 가방.칸아이템('무기'), '녹슨 단검', { blocker: true });
      await verify('가방 목록에 [녹슨 단검] 줄이 노출되지 않는다', (await 가방.이름줄들('녹슨 단검')).length, 0);
    });
  });

  await test.case(왼쪽칸, async () => {
    await test.step('왼쪽 칸 확인 전 녹슨 단검을 [무기] 칸에 장착하기', async () => {
      await 장착상태로(game, '녹슨 단검', '무기');
    });
    await test.step('가방 창 왼쪽 장착 칸 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('[무기] 칸에 [해제] 버튼이 표시된다', await 가방.해제버튼있나('무기'), true, { blocker: true });
      await verify('왼쪽 [무기] 칸에 [녹슨 단검] 이 노출된다', await 가방.칸아이템('무기'), '녹슨 단검');
    });
  });

  await test.case(장착칸모양, async () => {
    await test.step('칸 모양 확인 전 녹슨 단검을 [무기] 칸에 장착하기', async () => {
      await 장착상태로(game, '녹슨 단검', '무기');
    });
    await test.step('[무기] 장착 칸 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방 목록에 녹슨 단검이 0개 표시된다', await 가방.개수('녹슨 단검'), 0, { blocker: true });
      const 이름 = await verify('[무기] 칸에 이름 "녹슨 단검" 이 노출된다', await 가방.칸아이템('무기'), '녹슨 단검');
      const 색 = await verify('[무기] 칸 이름이 일반 등급 색(#E8E2D6)으로 표시된다', await 가방.칸아이템색('무기'), '#E8E2D6');
      const 설명 = await verify('[무기] 칸에 설명 "공격력 +5%" 가 노출된다', await 가방.칸설명('무기'), '공격력 +5%');
      const 해제 = await verify('[무기] 칸에 [해제] 버튼이 노출된다', await 가방.해제버튼있나('무기'), true);
      await verify('장착 칸에 등급 색 이름 "녹슨 단검" · 설명 "공격력 +5%" · [해제] 버튼이 노출된다', 이름 && 색 && 설명 && 해제, true);
    });
  });

  await test.case(갑옷칸, async () => {
    await test.step('[가죽 갑옷] 줄 [장착] 버튼 선택', async () => {
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('갑옷')) !== '비어 있음') await 가방.해제('갑옷');
      await verify('[갑옷] 칸이 비어 있는 채 표시된다', await 가방.칸아이템기다리기('갑옷', '비어 있음'), '비어 있음', { blocker: true });
      await 가방.장착('가죽 갑옷');
      await verify('장착 중 [갑옷] 칸에 [가죽 갑옷] 이 표시된다', await 가방.칸아이템기다리기('갑옷', '가죽 갑옷'), '가죽 갑옷');
    });
  });

  await test.case(방어율, async () => {
    await test.step('가죽 갑옷 장착 후 GM stat 명령 입력', async () => {
      await GM레벨(game, 1);
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('갑옷')) !== '비어 있음') await 가방.해제('갑옷');
      await verify('[갑옷] 칸이 비어 있는 채 표시된다', await 가방.칸아이템기다리기('갑옷', '비어 있음'), '비어 있음', { blocker: true });
      await 가방.장착('가죽 갑옷');
      await 가방.칸아이템기다리기('갑옷', '가죽 갑옷');
      const 줄들 = await GM읽기(game, 'stat');
      await verify('GM stat 방어율이 0.08 로 표시된다', Number(값꺼내기(줄들, '방어율')), 0.08);
    });
  });

  await test.case(장신구칸, async () => {
    await test.step('[행운의 반지] 줄 [장착] 버튼 선택', async () => {
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('장신구')) !== '비어 있음') await 가방.해제('장신구');
      await verify('[장신구] 칸이 비어 있는 채 표시된다', await 가방.칸아이템기다리기('장신구', '비어 있음'), '비어 있음', { blocker: true });
      await 가방.장착('행운의 반지');
      await verify('장착 중 [장신구] 칸에 [행운의 반지] 가 표시된다', await 가방.칸아이템기다리기('장신구', '행운의 반지'), '행운의 반지');
    });
  });

  await test.case(골드배율, async () => {
    await test.step('행운의 반지 장착 후 GM stat 명령 입력', async () => {
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('장신구')) !== '비어 있음') await 가방.해제('장신구');
      await verify('[장신구] 칸이 비어 있는 채 표시된다', await 가방.칸아이템기다리기('장신구', '비어 있음'), '비어 있음', { blocker: true });
      await 가방.장착('행운의 반지');
      await 가방.칸아이템기다리기('장신구', '행운의 반지');
      const 줄들 = await GM읽기(game, 'stat');
      await verify('GM stat 골드배율이 1.2 로 표시된다', Number(값꺼내기(줄들, '골드배율')), 1.2);
    });
  });
});
