import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, GM퀘스트채우기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 알림없을때까지 } from './helpers/read.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 우편함창 } from './pages/mail.page.js';
import { 상점창 } from './pages/shop.page.js';

const 하나만열림 = defineCase({
  tcId: 'BRMO-FN-WIN-001',
  name: '[가방] 창 노출 중 메뉴 [상점] 선택 시 가방 창이 닫히고 상점 창만 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 노출 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 닫기버튼 = defineCase({
  tcId: 'BRMO-FN-WIN-002',
  name: '[상점] 창 오른쪽 아래 [닫기] 선택 시 상점 창이 닫힌다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 위메뉴 = defineCase({
  tcId: 'BRMO-FN-WIN-006',
  name: '[가방] 창 노출 중 창 위에 있는 메뉴 [우편] 선택 시 우편함 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 알림넷 = defineCase({
  tcId: 'BRMO-FN-WIN-009',
  name: '[상점] 창 조약돌 4번 빠르게 구매 시 알림 4개가 쌓여 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 알림 없음 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 알림다섯 = defineCase({
  tcId: 'BRMO-FN-WIN-010',
  name: '[상점] 창 조약돌 5번 빠르게 구매 시 알림이 4개만 노출되고 가장 오래된 알림이 사라진다',
  platforms: ['android'],
  precondition: ['로비 화면 · 알림 없음 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-096',
  name: '로비에서 창을 여러 개 열고 닫으며 창이 하나만 열리는 규칙과 닫는 방법 · 알림 띠 쌓임을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [하나만열림, 닫기버튼, 위메뉴, 알림넷, 알림다섯],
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

  await test.case(하나만열림, async () => {
    await test.step('메뉴 [상점] 선택', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('[가방] 창이 열린 채 표시된다', await 가방.떴나(), true, {
        blocker: true,
      });
      const 상점 = await 상점창.열기(game);
      const 가방닫힘 = await verify('가방 창이 닫힌다', await 가방.떴나(), false);
      const 상점열림 = await verify('상점 창이 노출된다', await 상점.떴나(), true);
      await verify('가방 창이 닫히고 상점 창만 노출된다', 가방닫힘 && 상점열림, true);
    });
  });

  await test.case(닫기버튼, async () => {
    await test.step('오른쪽 아래 [닫기] 선택', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await 상점.닫기();
      await verify('상점 창이 닫힌다', await 상점.떴나(), false);
    });
  });

  await test.case(위메뉴, async () => {
    await test.step('창 위에 있는 메뉴 [우편] 선택', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('[가방] 창이 열린 채 표시된다', await 가방.떴나(), true, {
        blocker: true,
      });
      await 우편함창.열기(game);
      await verify('우편함 창이 노출된다', await 우편함창.열렸나(game), true);
    });
  });

  await test.case(알림넷, async () => {
    await test.step('조약돌 4번 빠르게 구매', async () => {
      await GM골드(game, 200);
      await GM퀘스트채우기(game);
      const 상점 = await 상점창.열기(game);
      const 단추 = await 상점.줄보이게('조약돌');
      await verify('알림 띠에 알림이 없다', await 알림없을때까지(game), true, { blocker: true });
      const 시작 = Date.now();
      for (let 번 = 0; 번 < 4; 번 += 1) await game.click(단추);
      await hud.알림모으기(800);
      const 알림 = await hud.알림들();
      const 걸린ms = Date.now() - 시작;
      const 넷 = await verify('알림이 4개 노출된다', 알림.length, 4);
      const 구매알림 = await verify('4개 모두 "조약돌 1개 구매" 알림이다', 알림.filter((g) => g.includes('조약돌 1개 구매')).length, 4);
      const 그대로 = await verify('첫 알림이 사라질 3초가 지나기 전에 센다', 걸린ms < 3_000, true);
      await verify('알림 4개가 쌓여 노출된다', 넷 && 구매알림 && 그대로, true);
    });
  });

  await test.case(알림다섯, async () => {
    await test.step('조약돌 5번 빠르게 구매', async () => {
      const 상점 = await 상점창.열기(game);
      const 단추 = await 상점.줄보이게('조약돌');
      await verify('알림 띠에 알림이 없다', await 알림없을때까지(game), true, { blocker: true });
      const 시작 = Date.now();
      for (let 번 = 0; 번 < 5; 번 += 1) await game.click(단추);
      await hud.알림모으기(800);
      const 알림 = await hud.알림들();
      const 걸린ms = Date.now() - 시작;
      const 넷 = await verify('알림이 4개만 노출된다', 알림.length, 4);
      const 구매알림 = await verify('남은 4개 모두 "조약돌 1개 구매" 알림이다', 알림.filter((g) => g.includes('조약돌 1개 구매')).length, 4);
      const 밀려남 = await verify('첫 알림이 스스로 사라질 3초가 지나기 전에 하나가 빠진다', 걸린ms < 3_000, true);
      await verify('알림이 4개만 노출되고 가장 오래된 알림이 사라진다', 넷 && 구매알림 && 밀려남, true);
    });
  });
});
