import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, GM레벨, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 장착상태로 } from './helpers/lobby.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 상점창 } from './pages/shop.page.js';

const 두줄 = defineCase({
  tcId: 'BRMO-FN-BAG-003',
  name: '로비 화면 녹슨 단검 2개 보유 중 가방 창 진입 시 [녹슨 단검] 이 2줄로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 2개 보유 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 바꿔끼기 = defineCase({
  tcId: 'BRMO-FN-EQUIP-001',
  name: '[가방] 창 [강철 롱소드] 줄 [장착] 선택 시 [무기] 칸이 [강철 롱소드] 로 변경되고 녹슨 단검은 가방 목록으로 돌아간다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 장착 상태'],
  params: null,
  expected: null,
});

const 다시그림 = defineCase({
  tcId: 'BRMO-FN-BAG-016',
  name: '[가방] 창 [가죽 갑옷] 줄 [장착] 선택 시 가방 창이 바로 다시 그려져 [갑옷] 칸에 [가죽 갑옷] 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 능력줄 = defineCase({
  tcId: 'BRMO-FN-BAG-011',
  name: '[가방] 창 장착 칸 아래 영역 진입 시 능력 줄에 "Lv.1 · 골드 200" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 1 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 무기해제 = defineCase({
  tcId: 'BRMO-FN-EQUIP-006',
  name: '[가방] 창 [무기] 칸 [해제] 버튼 선택 시 [강철 롱소드] 가 가방 목록으로 돌아간다',
  platforms: ['android'],
  precondition: ['로비 화면 · 강철 롱소드 장착 상태'],
  params: null,
  expected: null,
});

const 해제알림없음 = defineCase({
  tcId: 'BRMO-FN-EQUIP-007',
  name: '[가방] 창 [갑옷] 칸 [해제] 선택 시 해제 알림이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가죽 갑옷 장착 상태'],
  params: null,
  expected: null,
});

const 공격배율 = defineCase({
  tcId: 'BRMO-FN-EQUIP-008',
  name: '로비 화면 강철 롱소드 해제 후 GM stat 명령 입력 시 GM stat 공격배율이 1.00 으로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 1 · 강철 롱소드 장착 상태'],
  params: null,
  expected: null,
});

const 방어율 = defineCase({
  tcId: 'BRMO-FN-EQUIP-009',
  name: '로비 화면 가죽 갑옷 해제 후 GM stat 명령 입력 시 GM stat 방어율이 0 으로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 1 · 가죽 갑옷 장착 상태'],
  params: null,
  expected: null,
});

const 골드배율 = defineCase({
  tcId: 'BRMO-FN-EQUIP-010',
  name: '로비 화면 행운의 반지 해제 후 GM stat 명령 입력 시 GM stat 골드배율이 1.0 으로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 행운의 반지 장착 상태'],
  params: null,
  expected: null,
});

const 경험치배율 = defineCase({
  tcId: 'BRMO-FN-EQUIP-011',
  name: '로비 화면 현자의 목걸이 해제 후 GM stat 명령 입력 시 GM stat 경험치배율이 1.0 으로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 현자의 목걸이 장착 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-053',
  name: '로비 가방 창에서 장착한 장비를 바꿔 끼우고 해제하며 배율이 바로 바뀌고 창이 다시 그려지는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [두줄, 바꿔끼기, 다시그림, 능력줄, 무기해제, 해제알림없음, 공격배율, 방어율, 골드배율, 경험치배율],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);
  const 사기 = async (이름: string, 가격: number): Promise<void> => {
    await GM골드(game, 가격);
    await hud.골드글기다리기(`${String(가격)} G`);
    const 상점 = await 상점창.열기(game);
    await 상점.구매(이름);
    await hud.골드글기다리기('0 G');
    await 상점.닫기();
  };

  await test.cleanup('일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(두줄, async () => {
    await test.step('가방 창 진입', async () => {
      await 사기('녹슨 단검', 80);
      await 사기('녹슨 단검', 80);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 녹슨 단검이 2개 표시된다', await 가방.개수기다리기('녹슨 단검', 2), 2, { blocker: true });
      await verify('[녹슨 단검] 이 2줄로 표시된다', (await 가방.이름줄들('녹슨 단검')).length, 2);
    });
  });

  await test.case(바꿔끼기, async () => {
    await test.step('[강철 롱소드] 줄 [장착] 선택', async () => {
      await 사기('강철 롱소드', 350);
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('무기')) === '비어 있음') await 가방.장착('녹슨 단검');
      await verify('[무기] 칸에 [녹슨 단검] 이 장착된 채 표시된다', await 가방.칸아이템기다리기('무기', '녹슨 단검'), '녹슨 단검', { blocker: true });
      const 앞단검 = await 가방.개수('녹슨 단검');
      await 가방.장착('강철 롱소드');
      const 칸 = await verify('[무기] 칸이 [강철 롱소드] 로 변경된다', await 가방.칸아이템기다리기('무기', '강철 롱소드'), '강철 롱소드');
      const 돌아옴 = await verify('녹슨 단검이 가방 목록으로 돌아간다', await 가방.개수기다리기('녹슨 단검', 앞단검 + 1), 앞단검 + 1);
      await verify('[무기] 칸이 [강철 롱소드] 로 변경되고 녹슨 단검은 가방 목록으로 돌아간다', 칸 && 돌아옴, true);
    });
  });

  await test.case(다시그림, async () => {
    await test.step('[가죽 갑옷] 줄 [장착] 선택', async () => {
      await 사기('가죽 갑옷', 100);
      const 가방 = await 가방창.열기(game);
      await verify('[가방] 창이 열린 채 표시된다', await 가방.떴나(), true, {
        blocker: true,
      });
      await 가방.장착('가죽 갑옷');
      const 열림 = await verify('[가방] 창이 닫히지 않고 표시된다', await 가방.떴나(), true);
      const 칸 = await verify('[갑옷] 칸에 [가죽 갑옷] 이 표시된다', await 가방.칸아이템기다리기('갑옷', '가죽 갑옷'), '가죽 갑옷');
      await verify('가방 창이 바로 다시 그려져 [갑옷] 칸에 [가죽 갑옷] 이 표시된다', 열림 && 칸, true);
    });
  });

  await test.case(능력줄, async () => {
    await test.step('가방 창 장착 칸 아래 영역 진입', async () => {
      await GM레벨(game, 1);
      await GM골드(game, 200);
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await hud.골드글기다리기('200 G'), '200 G', { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('능력 줄에 "Lv.1 · 골드 200" 이 표시된다', await 가방.능력줄기다리기('Lv.1 · 골드 200'), 'Lv.1 · 골드 200');
    });
  });

  await test.case(무기해제, async () => {
    await test.step('강철 롱소드를 [무기] 칸에 장착한 상태로 맞추기', async () => {
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('무기')) !== '강철 롱소드' && (await 가방.개수('강철 롱소드')) === 0) await 사기('강철 롱소드', 350);
      await 장착상태로(game, '강철 롱소드', '무기');
    });
    await test.step('[무기] 칸 [해제] 버튼 선택', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('[무기] 칸에 [강철 롱소드] 가 장착된 채 표시된다', await 가방.칸아이템('무기'), '강철 롱소드', { blocker: true });
      const 앞 = await 가방.개수('강철 롱소드');
      await 가방.해제('무기');
      await verify('[강철 롱소드] 가 가방 목록으로 돌아간다', await 가방.개수기다리기('강철 롱소드', 앞 + 1), 앞 + 1);
    });
  });

  await test.case(해제알림없음, async () => {
    await test.step('가죽 갑옷을 [갑옷] 칸에 장착한 상태로 맞추기', async () => {
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('갑옷')) !== '가죽 갑옷' && (await 가방.개수('가죽 갑옷')) === 0) await 사기('가죽 갑옷', 100);
      await 장착상태로(game, '가죽 갑옷', '갑옷');
    });
    await test.step('[갑옷] 칸 [해제] 선택', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('[갑옷] 칸에 [가죽 갑옷] 이 장착된 채 표시된다', await 가방.칸아이템('갑옷'), '가죽 갑옷', { blocker: true });
      await 가방.해제('갑옷');
      await 가방.칸아이템기다리기('갑옷', '비어 있음');
      const 본알림 = await hud.알림모으기(3_000);
      await verify('해제 알림이 노출되지 않는다', 본알림.filter((g) => g.includes('해제')).join(', '), '');
    });
  });

  await test.case(공격배율, async () => {
    await test.step('강철 롱소드 해제 후 GM stat 명령 입력', async () => {
      await GM레벨(game, 1);
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('무기')) !== '강철 롱소드') {
        if ((await 가방.칸아이템('무기')) !== '비어 있음') await 가방.해제('무기');
        await 가방.장착('강철 롱소드');
      }
      await verify('[무기] 칸에 [강철 롱소드] 가 장착된 채 표시된다', await 가방.칸아이템기다리기('무기', '강철 롱소드'), '강철 롱소드', { blocker: true });
      await 가방.해제('무기');
      const 줄들 = await GM읽기(game, 'stat');
      await verify('GM stat 공격배율이 1.00 으로 변경된다', Number(값꺼내기(줄들, '공격배율')), 1);
    });
  });

  await test.case(방어율, async () => {
    await test.step('가죽 갑옷 해제 후 GM stat 명령 입력', async () => {
      await GM레벨(game, 1);
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('갑옷')) === '비어 있음') await 가방.장착('가죽 갑옷');
      await verify('[갑옷] 칸에 [가죽 갑옷] 이 장착된 채 표시된다', await 가방.칸아이템기다리기('갑옷', '가죽 갑옷'), '가죽 갑옷', { blocker: true });
      await 가방.해제('갑옷');
      const 줄들 = await GM읽기(game, 'stat');
      await verify('GM stat 방어율이 0 으로 변경된다', Number(값꺼내기(줄들, '방어율')), 0);
    });
  });

  await test.case(골드배율, async () => {
    await test.step('행운의 반지 해제 후 GM stat 명령 입력', async () => {
      await 사기('행운의 반지', 300);
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('장신구')) !== '비어 있음') await 가방.해제('장신구');
      await 가방.장착('행운의 반지');
      await verify('[장신구] 칸에 [행운의 반지] 가 장착된 채 표시된다', await 가방.칸아이템기다리기('장신구', '행운의 반지'), '행운의 반지', { blocker: true });
      await 가방.해제('장신구');
      const 줄들 = await GM읽기(game, 'stat');
      await verify('GM stat 골드배율이 1.0 으로 변경된다', Number(값꺼내기(줄들, '골드배율')), 1);
    });
  });

  await test.case(경험치배율, async () => {
    await test.step('현자의 목걸이 해제 후 GM stat 명령 입력', async () => {
      await 사기('현자의 목걸이', 300);
      const 가방 = await 가방창.열기(game);
      if ((await 가방.칸아이템('장신구')) !== '비어 있음') await 가방.해제('장신구');
      await 가방.장착('현자의 목걸이');
      await verify('[장신구] 칸에 [현자의 목걸이] 가 장착된 채 표시된다', await 가방.칸아이템기다리기('장신구', '현자의 목걸이'), '현자의 목걸이', { blocker: true });
      await 가방.해제('장신구');
      const 줄들 = await GM읽기(game, 'stat');
      await verify('GM stat 경험치배율이 1.0 으로 변경된다', Number(값꺼내기(줄들, '경험치배율')), 1);
    });
  });
});
