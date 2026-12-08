import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, 계정되돌리기, 봇기록, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 상점창 } from './pages/shop.page.js';

const 둘다사기 = defineCase({
  tcId: 'BRMO-FN-SHOP-014',
  name: '[상점] 창 [녹슨 단검] · [가죽 갑옷] 차례로 구매 시 둘 다 사고 골드가 20 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 목걸이못삼 = defineCase({
  tcId: 'BRMO-FN-SHOP-015',
  name: '[상점] 창 [현자의 목걸이] 구매 시도 시 [현자의 목걸이] 를 사지 못하고 골드가 200 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 빠른두번 = defineCase({
  tcId: 'BRMO-FN-DUP-001',
  name: '[상점] 창 [조약돌] [구매] 빠르게 2번 선택 시 조약돌이 2개만 늘고 골드가 6 만 줄어든다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 다시켜기 = defineCase({
  tcId: 'BRMO-FN-DUP-006',
  name: '로비 화면 녹슨 단검 구매 직후 게임 다시 켜기 후 로그인 시 산 녹슨 단검과 줄어든 골드가 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 구매 직후 상태'],
  params: null,
  expected: null,
});

const 봇없는물건 = defineCase({
  tcId: 'BRMO-FN-SHOP-013',
  name: '두 번째 플레이어 봇에게 불꽃의 검 구매 시키기 시 봇 알림에 "상점에서 팔지 않는 아이템입니다" 오류가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 접속 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 통신끊기 = defineCase({
  tcId: 'BRMO-FN-DUP-005',
  name: '[상점] 창 [조약돌] 구매 직후 네트워크 끊었다 다시 연결 시 구매가 한 번만 반영되고 게임이 멈추지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 200 상태'],
  held: '보류 — 디바이스 네트워크를 끊을 길 없음(디바이스 와이파이 · 네트워크를 끊을 길이 없다)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-062',
  name: '로비 상점에서 처음 골드로 살 수 있는 묶음을 사 보고, 빠르게 두 번 사고, 게임을 다시 켜 남은 것을 보며 봇에게 없는 물건을 사게 한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [둘다사기, 목걸이못삼, 빠른두번, 다시켜기, 봇없는물건, 통신끊기],
});

test(procedure, async ({ game, admin, driver, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);
  const 골드맞추기 = async (골드: number): Promise<string> => {
    await GM골드(game, 골드);
    return hud.골드글기다리기(`${String(골드)} G`);
  };

  await test.cleanup('봇 끄기 · 일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(둘다사기, async () => {
    await test.step('[녹슨 단검] · [가죽 갑옷] 차례로 구매', async () => {
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await 골드맞추기(200), '200 G', { blocker: true });
      const 앞가방 = await 가방창.열기(game);
      const 앞단검 = await 앞가방.개수('녹슨 단검');
      const 앞갑옷 = await 앞가방.개수('가죽 갑옷');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      await hud.골드글기다리기('120 G');
      await 상점.구매('가죽 갑옷');
      const 골드 = await verify('골드가 20 으로 표시된다', await hud.골드글기다리기('20 G'), '20 G');
      const 가방 = await 가방창.열기(game);
      const 단검 = await verify('가방에 녹슨 단검이 1개 늘어 표시된다', await 가방.개수기다리기('녹슨 단검', 앞단검 + 1), 앞단검 + 1);
      const 갑옷 = await verify('가방에 가죽 갑옷이 1개 늘어 표시된다', await 가방.개수기다리기('가죽 갑옷', 앞갑옷 + 1), 앞갑옷 + 1);
      await verify('둘 다 사고 골드가 20 으로 표시된다', 골드 && 단검 && 갑옷, true);
    });
  });

  await test.case(목걸이못삼, async () => {
    await test.step('[현자의 목걸이] 구매 시도', async () => {
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await 골드맞추기(200), '200 G', { blocker: true });
      const 앞 = await (await 가방창.열기(game)).개수('현자의 목걸이');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('현자의 목걸이');
      await hud.알림기다리기('골드가 부족합니다');
      const 골드 = await verify('골드가 200 그대로 표시된다', await hud.골드글(), '200 G');
      const 가방 = await 가방창.열기(game);
      const 못삼 = await verify('가방의 현자의 목걸이 수가 그대로 표시된다', await 가방.개수('현자의 목걸이'), 앞);
      await verify('[현자의 목걸이] 를 사지 못하고 골드가 200 그대로 표시된다', 골드 && 못삼, true);
    });
  });

  await test.case(빠른두번, async () => {
    await test.step('[조약돌] [구매] 빠르게 2번 선택', async () => {
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await 골드맞추기(200), '200 G', { blocker: true });
      const 앞 = await (await 가방창.열기(game)).개수('조약돌');
      const 상점 = await 상점창.열기(game);
      await 상점.빠르게두번구매('조약돌');
      await hud.골드글기다리기('194 G');
      const 가방 = await 가방창.열기(game);
      const 수 = await verify('조약돌이 2개 늘어 표시된다', await 가방.개수기다리기('조약돌', 앞 + 2), 앞 + 2);
      const 골드 = await verify('골드가 194 로 표시된다', await hud.골드글(), '194 G');
      await verify('조약돌이 2개만 늘고 골드가 6 만 줄어든다', 수 && 골드, true);
    });
  });

  await test.case(다시켜기, async () => {
    let 앞 = 0;
    await test.step('[녹슨 단검] 구매로 구매 직후 상태 만들기', async () => {
      await 골드맞추기(200);
      앞 = await (await 가방창.열기(game)).개수('녹슨 단검');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      await verify('상단 바 골드가 "120 G" 로 줄어든 채 표시된다', await hud.골드글기다리기('120 G'), '120 G', { blocker: true });
    });
    await test.step('게임 다시 켜기 후 로그인', async () => {
      await game.restart();
      await 로그인하기(game, 아이디, 비밀번호);
      await 로비로(game, admin);
      const 골드 = await verify('줄어든 골드 "120 G" 가 그대로 표시된다', await hud.골드글기다리기('120 G', 20_000), '120 G');
      const 가방 = await 가방창.열기(game);
      const 단검 = await verify('산 녹슨 단검이 가방에 그대로 표시된다', await 가방.개수('녹슨 단검'), 앞 + 1);
      await verify('산 녹슨 단검과 줄어든 골드가 그대로 표시된다', 골드 && 단검, true);
    });
  });

  await test.case(봇없는물건, async () => {
    await test.step('봇에게 불꽃의 검 구매 시키기', async () => {
      const 봇 = await 봇켜기(admin, '두 번째 플레이어');
      const 접속 = (await 서버상태(admin)).players.some((p) => p.user === 봇);
      await verify('두 번째 플레이어 봇이 접속한 채 표시된다', 접속, true, {
        blocker: true,
      });
      const 앞 = (await 봇기록(admin, 봇)).length;
      await 봇시키기(admin, 봇, 'buy:불꽃의 검');
      const 받음 = JSON.stringify((await 봇기록기다리기(admin, 봇, '상점에서 팔지 않는 아이템입니다', 앞)).data).includes('상점에서 팔지 않는 아이템입니다');
      await verify('봇 알림에 "상점에서 팔지 않는 아이템입니다" 오류가 노출된다', 받음, true);
    });
  });

  await test.case(통신끊기, async () => {
    await test.step('[조약돌] 구매 직후 네트워크 끊었다 다시 연결', async () => {
      await 봇모두끄기(admin);
      await verify('상단 바 골드가 "200 G" 로 맞춰진 채 표시된다', await 골드맞추기(200), '200 G', { blocker: true });
      const 앞 = await (await 가방창.열기(game)).개수('조약돌');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => undefined);
      const 살아있음 = await verify(
        '다시 연결한 뒤 상단 바가 노출된다',
        await game.waitFor(HUD부품.상단바, { timeoutMs: 60_000 }).then(
          () => true,
          () => false,
        ),
        true,
      );
      const 골드 = await verify('골드가 3 만 줄어 197 로 표시된다', await hud.골드글기다리기('197 G', 20_000), '197 G');
      const 가방 = await 가방창.열기(game);
      const 한번 = await verify('조약돌이 1개만 늘어 표시된다', await 가방.개수('조약돌'), 앞 + 1);
      await verify('구매가 한 번만 반영되고 게임이 멈추지 않는다', 살아있음 && 골드 && 한번, true);
    });
  });
});
