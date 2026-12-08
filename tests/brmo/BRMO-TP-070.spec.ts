import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 골드수, 메뉴우편숫자, 메뉴우편숫자기다리기 } from './helpers/read.helper.js';
import { QA우편회수, 계정되돌리기, 우편지급 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 창모두닫기 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 우편함창 } from './pages/mail.page.js';

const 이름다른우편 = '[QA] TP070 이름 다른 물약';
const 없는이름우편 = '[QA] TP070 없는 이름';
const 첨부없는우편 = '[QA] TP070 첨부 없음';
const 없는이름 = 'QA없는아이템';

const 이름다른물약 = defineCase({
  tcId: 'BRMO-FN-ITEM-031',
  name: '로비 화면 우편 받기 후 가방 진입 시 그 아이템이 알 수 없는 아이템으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · "체력물약" 이름 아이템 지급 우편 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 아이템 표에 없는 이름으로 지급할 길 없음(가이드: 지급 아이템 이름은 items/known 에 있는 것만 쓴다)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 없는이름그대로 = defineCase({
  tcId: 'BRMO-FN-ITEM-015',
  name: '로비 화면 게임에 없는 이름 아이템 우편 받기 후 가방 진입 시 가방에 그 이름 그대로 아이템이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 게임에 없는 이름 아이템 지급 우편 상태'],
  held: '보류 — 아이템 표에 없는 이름으로 지급할 길 없음(가이드: 지급 아이템 이름은 items/known 에 있는 것만 쓴다)',
  params: null,
  expected: null,
});

const 알수없는설명 = defineCase({
  tcId: 'BRMO-FN-ITEM-016',
  name: '로비 화면 가방 창 그 줄 진입 시 설명에 "알 수 없는 아이템" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 알 수 없는 아이템 보유 상태'],
  held: '보류 — 아이템 표에 없는 이름으로 지급할 길 없음(가이드: 지급 아이템 이름은 items/known 에 있는 것만 쓴다)',
  params: null,
  expected: null,
});

const 알수없는판매 = defineCase({
  tcId: 'BRMO-FN-ITEM-017',
  name: '로비 화면 그 아이템 판매 시 골드가 10 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 알 수 없는 아이템 보유 상태'],
  held: '보류 — 아이템 표에 없는 이름으로 지급할 길 없음(가이드: 지급 아이템 이름은 items/known 에 있는 것만 쓴다)',
  params: null,
  expected: null,
});

const 첨부없는안읽음 = defineCase({
  tcId: 'BRMO-FN-MAIL-007',
  name: '로비 화면 [우편함] 창 진입 시 메뉴 우편 숫자가 바로 1 줄어든다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 없는 안 읽은 우편 상태'],
  held: '보류 — 첨부 없는 안 읽은 우편을 만들 길 없음(가이드: 첨부를 받아 비우면 읽음으로도 변경된다)',
  params: null,
  expected: null,
});

const 첨부없는받기 = defineCase({
  tcId: 'BRMO-FN-MAIL-015',
  name: '로비 화면 그 우편 [받기] 선택 시 "받을 첨부가 없습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 없는 우편 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 첨부 없는 우편 줄에는 받는 버튼이 없고 봇 명령에도 우편을 받는 동작이 없다',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-070',
  name: '아이템 표 이름과 다른 이름의 아이템을 우편으로 받아 알 수 없는 아이템이 되는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [이름다른물약, 없는이름그대로, 알수없는설명, 알수없는판매, 첨부없는안읽음, 첨부없는받기],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);

  await test.cleanup('QA 우편 회수 · 일반 회원 기준 상태로 되돌리기', async () => {
    await QA우편회수(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원으로 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  await test.case(이름다른물약, async () => {
    await test.step('"체력물약" 이름 아이템 지급 우편 보내기', async () => {
      await 우편지급(admin, '일반 회원', {
        제목: 이름다른우편,
        아이템: [{ itemName: '체력물약', quantity: 1 }],
      });
      const 창 = await 우편함창.열기(game);
      await verify('"체력물약" 이름 아이템 지급 우편 줄이 표시된다', (await 창.줄기다리기(이름다른우편)) !== null, true, { blocker: true });
    });
    await test.step('우편 받기 후 가방 진입', async () => {
      await (await 우편함창.열기(game)).받기(이름다른우편);
      const 가방 = await 가방창.열기(game);
      await verify('그 아이템이 알 수 없는 아이템으로 표시된다', (await 가방.개수기다리기('알 수 없는 아이템', 1)) >= 1, true);
    });
  });

  await test.case(없는이름그대로, async () => {
    await test.step('게임에 없는 이름 아이템 지급 우편 보내기', async () => {
      await 우편지급(admin, '일반 회원', {
        제목: 없는이름우편,
        아이템: [{ itemName: 없는이름, quantity: 1 }],
      });
      const 창 = await 우편함창.열기(game);
      await verify('게임에 없는 이름 아이템 지급 우편 줄이 표시된다', (await 창.줄기다리기(없는이름우편)) !== null, true, { blocker: true });
    });
    await test.step('게임에 없는 이름 아이템 우편 받기 후 가방 진입', async () => {
      await (await 우편함창.열기(game)).받기(없는이름우편);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 그 이름 그대로 아이템이 표시된다', (await 가방.개수기다리기(없는이름, 1)) >= 1, true);
    });
  });

  await test.case(알수없는설명, async () => {
    await test.step('가방 창 그 줄 진입', async () => {
      const 가방 = await 가방창.열기(game);
      const 줄들 = await 가방.이름줄들(없는이름);
      await verify('알 수 없는 아이템 줄이 표시된다', 줄들.length > 0, true, {
        blocker: true,
      });
      await verify('설명에 "알 수 없는 아이템" 이 표시된다', 줄들[0]?.설명.includes('알 수 없는 아이템') ?? false, true);
    });
  });

  await test.case(알수없는판매, async () => {
    await test.step('그 아이템 판매', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('알 수 없는 아이템 줄이 표시된다', (await 가방.개수(없는이름)) > 0, true, { blocker: true });
      const 앞 = await 골드수(game);
      await 가방.판매(없는이름);
      await verify('골드가 10 늘어난다', (await new HUD부품(game).골드수기다리기(앞 + 10)) - 앞, 10);
    });
  });

  await test.case(첨부없는안읽음, async () => {
    await test.step('첨부 없는 안 읽은 우편 보내기', async () => {
      await 창모두닫기(game);
      await 우편지급(admin, '일반 회원', { 제목: 첨부없는우편 });
      await verify('메뉴 우편 숫자가 노출된다', (await 메뉴우편숫자기다리기(game, 1, 40_000)) > 0, true, { blocker: true });
    });
    await test.step('[우편함] 창 진입', async () => {
      const 앞 = await 메뉴우편숫자(game);
      await 우편함창.열기(game);
      await verify('메뉴 우편 숫자가 바로 1 줄어든다', 앞 - (await 메뉴우편숫자기다리기(game, 앞 - 1, 10_000)), 1);
    });
  });

  await test.case(첨부없는받기, async () => {
    await test.step('그 우편 [받기] 선택', async () => {
      const 창 = await 우편함창.열기(game);
      await verify('첨부 없는 우편 줄이 표시된다', (await 창.줄기다리기(첨부없는우편))?.첨부 === '첨부 없음', true, { blocker: true });
      await 창.받기(첨부없는우편);
      await verify('"받을 첨부가 없습니다" 오류 알림이 노출된다', (await hud.알림기다리기('받을 첨부가 없습니다', 10_000)) !== null, true);
    });
  });
});
