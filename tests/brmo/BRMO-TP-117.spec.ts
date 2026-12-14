import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 알림이머문초 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바, HUD알림, HUD창 } from './components/hud-window.component.js';
import { 가방창 } from './pages/bag.page.js';
import { 상점창 } from './pages/shop.page.js';

const 골드다시그림 = defineCase({
  tcId: 'BRMO-FN-WIN-005',
  name: '가방 창 열림 상태에서 가방 창이 열린 채 "체력 물약" 판매 시 가방 창 골드 줄이 상단 바 골드와 같게 표시된다',
  platforms: ['android'],
  precondition: ['가방 창 열림 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 퀘스트메뉴 = defineCase({
  tcId: 'BRMO-FN-WIN-006',
  name: '가방 창 열림 상태에서 창이 열린 채 [퀘스트] 메뉴 선택 시 일일 퀘스트 창이 노출된다',
  platforms: ['android'],
  precondition: ['가방 창 열림 상태'],
  params: null,
  expected: null,
});

const 삼초노출 = defineCase({
  tcId: 'BRMO-FN-WIN-008',
  name: '골드 600 상태에서 알림이 뜬 뒤 3초 지켜보기 시 알림이 3초 동안 노출된다',
  platforms: ['android'],
  precondition: ['골드 600 상태'],
  params: z.object({
    허용오차초: z.number().min(0).describe('알림 노출 시간 허용 오차(초) — test-design 허용 오차').default(0.5),
  }),
  expected: null,
});

const 삼점오초뒤 = defineCase({
  tcId: 'BRMO-FN-WIN-009',
  name: '골드 600 상태에서 알림이 뜬 뒤 3.5초 지켜보기 시 알림이 3.5초 뒤 노출되지 않는다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 알림이 3.5초 뒤 노출되지 않는다 · 화면 false)',
  precondition: ['골드 600 상태'],
  params: null,
  expected: null,
});

const 네개쌓임 = defineCase({
  tcId: 'BRMO-FN-WIN-010',
  name: '골드 600 상태에서 "조약돌" 4번 연달아 구매 시 알림이 4개 쌓여 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 알림이 4개 쌓여 노출된다 · 화면 1)',
  precondition: ['골드 600 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 다섯째 = defineCase({
  tcId: 'BRMO-FN-WIN-011',
  name: '골드 600 상태에서 "조약돌" 5번 연달아 구매 시 가장 오래된 알림이 지워지고 4개가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 다섯째 알림 뒤 알림 4개 노출 · 화면 2)',
  precondition: ['골드 600 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-117',
  name: '화면 공통 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [골드다시그림, 퀘스트메뉴, 삼초노출, 삼점오초뒤, 네개쌓임, 다섯째],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 알림 = new HUD알림(game);
  const 상단바 = new HUD상단바(game);
  const 골드맞추기 = async (): Promise<number> => {
    await GM골드(game, 600);
    await 바뀔때까지읽기(async () => 알림.알림글들(), (들) => 들.length === 0, 10);
    return 상단바.골드();
  };
  const 여러번구매 = async (횟수: number): Promise<number> => {
    const 상점 = await 상점창.열기(game);
    for (let 번 = 0; 번 < 횟수; 번 += 1) {
      const 앞골드 = await 상단바.골드();
      const 앞수 = (await 알림.알림글들()).length;
      await 상점.구매('조약돌');
      await 바뀔때까지읽기(async () => 상단바.골드(), (골드) => 골드 !== 앞골드, 10);
      if (앞수 < 4) await 바뀔때까지읽기(async () => (await 알림.알림글들()).length, (수) => 수 > 앞수, 5);
    }
    const 수 = (await 알림.알림글들()).length;
    await 상점.닫기();
    return 수;
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(골드 · 가방)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(골드다시그림, async () => {
    await test.step('가방 창 진입', async () => {
      await 가방창.열기(game);
      await verify('가방 창 열림 상태', await new HUD창(game, '가방').열렸나(), true, { blocker: true });
    });
    await test.step('가방 창이 열린 채 "체력 물약" 판매', async () => {
      const 가방 = await 가방창.열기(game);
      const 앞 = await 상단바.골드();
      await 가방.판매('체력 물약');
      const 바 = await 바뀔때까지읽기(async () => 상단바.골드(), (골드) => 골드 !== 앞, 10);
      const 줄 = await 바뀔때까지읽기(async () => Number(/골드 (\d+)/.exec(await 가방.능력줄글())?.[1] ?? NaN), (골드) => 골드 === 바, 5);
      await verify('가방 창 골드 줄이 상단 바 골드와 같게 표시된다', 줄, 바);
      await 가방.닫기();
    });
  });

  await test.case(퀘스트메뉴, async () => {
    await test.step('가방 창 열기', async () => {
      await 가방창.열기(game);
      await verify('가방 창 열림 상태', await new HUD창(game, '가방').열렸나(), true, { blocker: true });
    });
    await test.step('창이 열린 채 [퀘스트] 메뉴 선택', async () => {
      const 퀘스트 = new HUD창(game, '일일 퀘스트');
      await 퀘스트.메뉴단추만누르기();
      await verify('일일 퀘스트 창이 노출된다', await 바뀔때까지읽기(async () => 퀘스트.열렸나(), (열림) => 열림, 10), true);
      await HUD창.모두닫기(game);
    });
  });

  await test.case(삼초노출, async ({ params: 칸 }) => {
    await test.step('채팅 칸 "/gm gold 600" 으로 골드 맞추기', async () => {
      await verify('골드 600 상태', await 골드맞추기(), 600, { blocker: true });
    });
    await test.step('알림이 뜬 뒤 3초 지켜보기', async () => {
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      const 초 = await 알림이머문초(game, 10);
      await 상점.닫기();
      await verify('알림이 3초 동안 노출된다', 초 >= 3 - 칸.허용오차초, true);
    });
  });

  await test.case(삼점오초뒤, async () => {
    await test.step('채팅 칸 "/gm gold 600" 으로 골드 다시 맞추기', async () => {
      await verify('골드 600 상태', await 골드맞추기(), 600, { blocker: true });
    });
    await test.step('알림이 뜬 뒤 3.5초 지켜보기', async () => {
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      const 초 = await 알림이머문초(game, 10);
      await 상점.닫기();
      await verify('알림이 3.5초 뒤 노출되지 않는다', 초 <= 3.5, true);
    });
  });

  await test.case(네개쌓임, async () => {
    await test.step('채팅 칸 "/gm gold 600" 으로 골드 맞춰 두기', async () => {
      await verify('골드 600 상태', await 골드맞추기(), 600, { blocker: true });
    });
    await test.step('"조약돌" 4번 연달아 구매', async () => {
      await verify('알림이 4개 쌓여 노출된다', await 여러번구매(4), 4);
    });
  });

  await test.case(다섯째, async () => {
    await test.step('채팅 칸 "/gm gold 600" 으로 골드 맞춰 놓기', async () => {
      await verify('골드 600 상태', await 골드맞추기(), 600, { blocker: true });
    });
    await test.step('"조약돌" 5번 연달아 구매', async () => {
      await verify('가장 오래된 알림이 지워지고 4개가 노출된다', await 여러번구매(5), 4);
    });
  });
});
