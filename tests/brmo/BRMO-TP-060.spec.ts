import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 가방개수맞추기, 가방속개수, 장착칸비우기, 장착해두기 } from './helpers/items.helper.js';
import { 바뀔때까지, 새알림기다리기, 새알림모으기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태, GM표 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창, type 장착칸이름 } from './pages/bag.page.js';

const 해제알림없음 = defineCase({
  tcId: 'BRMO-FN-EQUIP-006',
  name: '무기 칸 [해제] 버튼 선택 후 알림 읽기 시 해제 알림이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['"녹슨 단검" 장착 상태'],
  elements: ['item:녹슨 단검'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 바꿔끼기 = defineCase({
  tcId: 'BRMO-FN-EQUIP-001',
  name: '"강철 롱소드" 줄 [장착] 버튼 선택 시 "녹슨 단검"이 가방 목록에 표시된다',
  platforms: ['android'],
  precondition: ['"녹슨 단검" 장착 · "강철 롱소드" 보유 상태'],
  elements: ['item:녹슨 단검', 'item:강철 롱소드'],
  params: null,
  expected: null,
});

const 해제돌아옴 = defineCase({
  tcId: 'BRMO-FN-EQUIP-005',
  name: '무기 칸 [해제] 버튼 선택 시 가방 목록에 "녹슨 단검"이 표시된다',
  platforms: ['android'],
  precondition: ['"녹슨 단검" 장착 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 공격배율 = defineCase({
  tcId: 'BRMO-FN-EQUIP-007',
  name: '"녹슨 단검" 장착 후 "/gm stat" 입력 시 공격 배율이 장착 전과 다르게 바로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 보유 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 방어율 = defineCase({
  tcId: 'BRMO-FN-EQUIP-008',
  name: '"가죽 갑옷" 장착 후 "/gm stat" 입력 시 방어율이 장착 전과 다르게 바로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "가죽 갑옷" 보유 상태'],
  elements: ['item:가죽 갑옷'],
  params: null,
  expected: null,
});

const 골드배율 = defineCase({
  tcId: 'BRMO-FN-EQUIP-009',
  name: '"행운의 반지" 장착 후 "/gm stat" 입력 시 골드 배율이 장착 전과 다르게 바로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "행운의 반지" 보유 상태'],
  elements: ['item:행운의 반지'],
  params: null,
  expected: null,
});

const 경험치배율 = defineCase({
  tcId: 'BRMO-FN-EQUIP-010',
  name: '"현자의 목걸이" 장착 후 "/gm stat" 입력 시 경험치 배율이 장착 전과 다르게 바로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "현자의 목걸이" 보유 상태'],
  elements: ['item:현자의 목걸이'],
  params: null,
  expected: null,
});

const 장착알림 = defineCase({
  tcId: 'BRMO-FN-EQUIP-002',
  name: '"녹슨 단검" 장착 후 알림 읽기 시 "녹슨 단검 장착" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 보유 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-060',
  name: '장착 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [해제알림없음, 바꿔끼기, 해제돌아옴, 공격배율, 방어율, 골드배율, 경험치배율, 장착알림],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 알림 = new HUD알림(game);

  const 단검만장착 = async (): Promise<string> => {
    await GM골드(game, 1000);
    await 장착해두기(game, '녹슨 단검', '무기');
    await 가방개수맞추기(game, '녹슨 단검', 0);
    return (await GM상태(game))['공격배율'] ?? '';
  };

  const 빈칸에하나 = async (이름: string, 칸: 장착칸이름): Promise<number> => {
    await GM골드(game, 1000);
    await 장착칸비우기(game, [칸]);
    await 가방개수맞추기(game, 이름, 1);
    return 가방속개수(await GM표(game, 'bag'), 이름);
  };

  const 끼고상태 = async (이름: string, 칸: 장착칸이름): Promise<Record<string, string>> => {
    const 가방 = await 가방창.열기(game);
    const 앞 = (await 가방.장착칸(칸)).이름;
    await 가방.장착(이름);
    await 바뀔때까지(async () => (await 가방.장착칸(칸)).이름, 앞);
    return GM상태(game);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(해제알림없음, async () => {
    await test.step('무기 칸 [해제] 버튼 선택 후 알림 읽기', async () => {
      await verify('"녹슨 단검" 장착 상태', await 단검만장착(), '1.05', { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞알림 = await 알림.알림글들();
      await 가방.해제('무기');
      await 바뀔때까지(async () => (await 가방.장착칸('무기')).이름, '녹슨 단검');
      await verify('해제 알림이 노출되지 않는다', await 새알림모으기(game, 앞알림, 3), []);
    });
  });

  await test.case(바꿔끼기, async () => {
    await test.step('"강철 롱소드" 줄 [장착] 버튼 선택', async () => {
      const 단검 = await verify('서버 공격 배율이 1.05 로 표시된다', await 단검만장착(), '1.05', { blocker: true });
      await 가방개수맞추기(game, '강철 롱소드', 1);
      const 롱소드 = await verify('서버 가방에 "강철 롱소드"가 1개 표시된다', 가방속개수(await GM표(game, 'bag'), '강철 롱소드'), 1, { blocker: true });
      await verify('"녹슨 단검" 장착 · "강철 롱소드" 보유 상태', 단검 && 롱소드, true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞 = await 가방.줄이름들();
      await 가방.장착('강철 롱소드');
      const 뒤 = await 바뀔때까지(() => 가방.줄이름들(), 앞);
      await verify('"녹슨 단검"이 가방 목록에 표시된다', 뒤.filter((이름) => 이름 === '녹슨 단검').length, 1);
    });
  });

  await test.case(해제돌아옴, async () => {
    await test.step('무기 칸 [해제] 버튼 선택', async () => {
      await verify('"녹슨 단검" 장착 상태', await 단검만장착(), '1.05', { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞 = await 가방.줄이름들();
      await 가방.해제('무기');
      const 뒤 = await 바뀔때까지(() => 가방.줄이름들(), 앞);
      await verify('가방 목록에 "녹슨 단검"이 표시된다', 뒤.filter((이름) => 이름 === '녹슨 단검').length, 1);
    });
  });

  await test.case(공격배율, async () => {
    await test.step('"녹슨 단검" 장착 후 "/gm stat" 입력', async () => {
      await verify('가방에 "녹슨 단검" 보유 상태', await 빈칸에하나('녹슨 단검', '무기'), 1, { blocker: true });
      await verify('공격 배율이 장착 전과 다르게 바로 표시된다', (await 끼고상태('녹슨 단검', '무기'))['공격배율'], '1.05');
    });
  });

  await test.case(방어율, async () => {
    await test.step('"가죽 갑옷" 장착 후 "/gm stat" 입력', async () => {
      await verify('가방에 "가죽 갑옷" 보유 상태', await 빈칸에하나('가죽 갑옷', '갑옷'), 1, { blocker: true });
      await verify('방어율이 장착 전과 다르게 바로 표시된다', (await 끼고상태('가죽 갑옷', '갑옷'))['방어율'], '0.08');
    });
  });

  await test.case(골드배율, async () => {
    await test.step('"행운의 반지" 장착 후 "/gm stat" 입력', async () => {
      await verify('가방에 "행운의 반지" 보유 상태', await 빈칸에하나('행운의 반지', '장신구'), 1, { blocker: true });
      await verify('골드 배율이 장착 전과 다르게 바로 표시된다', (await 끼고상태('행운의 반지', '장신구'))['골드배율'], '1.2');
    });
  });

  await test.case(경험치배율, async () => {
    await test.step('"현자의 목걸이" 장착 후 "/gm stat" 입력', async () => {
      await verify('가방에 "현자의 목걸이" 보유 상태', await 빈칸에하나('현자의 목걸이', '장신구'), 1, { blocker: true });
      await verify('경험치 배율이 장착 전과 다르게 바로 표시된다', (await 끼고상태('현자의 목걸이', '장신구'))['경험치배율'], '1.2');
    });
  });

  await test.case(장착알림, async () => {
    await test.step('"녹슨 단검" 장착 후 알림 읽기', async () => {
      await verify('가방에 "녹슨 단검" 보유 상태', await 빈칸에하나('녹슨 단검', '무기'), 1, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞알림 = await 알림.알림글들();
      await 가방.장착('녹슨 단검');
      await verify('"녹슨 단검 장착" 알림이 노출된다', await 새알림기다리기(game, 앞알림, '장착'), '녹슨 단검 장착');
    });
  });
});
