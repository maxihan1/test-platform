import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바 } from './components/hud-window.component.js';
import { 가방속개수, 우편받아두기 } from './helpers/items.helper.js';
import { 바뀔때까지 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태, GM표 } from './helpers/gm.helper.js';
import { 던전들어가기, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';

const 뿔판매 = defineCase({
  tcId: 'BRMO-FN-SELL-005',
  name: '던전에서 "임프의 뿔" 1개 판매 시 골드가 210 G 로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "임프의 뿔" 보유 · 골드 200 상태'],
  elements: ['item:임프의 뿔'],
  params: z.object({
    loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 왕관판매 = defineCase({
  tcId: 'BRMO-FN-SELL-006',
  name: '던전에서 "보스의 왕관 조각" 1개 판매 시 골드가 400 G 로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "보스의 왕관 조각" 보유 · 골드 200 상태'],
  elements: ['item:보스의 왕관 조각'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-072',
  name: '판매 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [뿔판매, 왕관판매],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');
  const 바 = new HUD상단바(game);

  const 받아두고세기 = async (이름: string): Promise<number> => {
    if (가방속개수(await GM표(game, 'bag'), 이름) === 0) await 우편받아두기(game, admin, 둘째.아이디, `QA072 ${이름}`, [{ itemName: 이름, quantity: 1 }]);
    return 가방속개수(await GM표(game, 'bag'), 이름);
  };

  const 팔고골드글 = async (이름: string): Promise<string> => {
    const 가방 = await 가방창.열기(game);
    const 앞 = await 바.골드글();
    await 가방.판매(이름);
    return 바뀔때까지(() => 바.골드글(), 앞);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.step('탱커로 던전 진입', async () => {
    await 던전들어가기(game, 0);
    await verify('던전 화면이 표시된다', await 지금장면(game), '던전', { blocker: true });
  });

  await test.case(뿔판매, async () => {
    await test.step('"임프의 뿔" 1개 판매', async () => {
      const 뿔 = await verify('서버 가방에 "임프의 뿔"이 1개 표시된다', await 받아두고세기('임프의 뿔'), 1, { blocker: true });
      await GM골드(game, 200);
      const 골드 = await verify('서버 골드가 200 으로 표시된다', (await GM상태(game))['골드'], '200', { blocker: true });
      await verify('가방에 "임프의 뿔" 보유 · 골드 200 상태', 뿔 && 골드, true, { blocker: true });
      await verify('골드가 210 G 로 표시된다', await 팔고골드글('임프의 뿔'), '210 G');
    });
  });

  await test.case(왕관판매, async () => {
    await test.step('"보스의 왕관 조각" 1개 판매', async () => {
      const 왕관 = await verify('서버 가방에 "보스의 왕관 조각"이 1개 표시된다', await 받아두고세기('보스의 왕관 조각'), 1, { blocker: true });
      await GM골드(game, 200);
      const 골드 = await verify('서버 골드가 200 으로 표시된다', (await GM상태(game))['골드'], '200', { blocker: true });
      await verify('가방에 "보스의 왕관 조각" 보유 · 골드 200 상태', 왕관 && 골드, true, { blocker: true });
      await verify('골드가 400 G 로 표시된다', await 팔고골드글('보스의 왕관 조각'), '400 G');
    });
  });
});
