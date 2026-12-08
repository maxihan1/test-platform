import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, 계정, 계정되돌리기, 봇기록, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태, 캐릭터정보 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 상점창 } from './pages/shop.page.js';

const 물약장착없음 = defineCase({
  tcId: 'BRMO-FN-ITEM-008',
  name: '가방 창 [체력 물약] 줄 진입 시 [체력 물약] 줄에 [장착] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 보유 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 조약돌장착없음 = defineCase({
  tcId: 'BRMO-FN-ITEM-009',
  name: '가방 창 [조약돌] 줄 진입 시 [조약돌] 줄에 [장착] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 조약돌 보유 상태'],
  params: null,
  expected: null,
});

const 조약돌판매가 = defineCase({
  tcId: 'BRMO-FN-ITEM-010',
  name: '가방 창 [조약돌] 줄 판매 버튼 영역 진입 시 [조약돌] 줄에 "판매 1G" 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 조약돌 보유 상태'],
  params: null,
  expected: null,
});

const 봇물약장착 = defineCase({
  tcId: 'BRMO-FN-EQUIP-003',
  name: '두 번째 플레이어 봇에게 체력 물약 장착 시키기 시 봇 알림에 "장착할 수 없는 아이템입니다" 오류가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 체력 물약 보유 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 봇조약돌장착 = defineCase({
  tcId: 'BRMO-FN-EQUIP-004',
  name: '두 번째 플레이어 봇에게 조약돌 장착 시키기 시 봇 알림에 "장착할 수 없는 아이템입니다" 오류가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 조약돌 보유 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 봇모르는아이템 = defineCase({
  tcId: 'BRMO-FN-EQUIP-005',
  name: '두 번째 플레이어 봇에게 알 수 없는 아이템 장착 시키기 시 봇 알림에 "장착할 수 없는 아이템입니다" 오류가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 알 수 없는 아이템 보유 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 가방에 알 수 없는 아이템을 넣을 길 없음(가이드: 지급 아이템 이름은 items/known 에 있는 것만 쓴다)',
  params: z.object({
    알수없는아이템: z.string().describe('봇 가방에 든 알 수 없는 아이템 이름'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-054',
  name: '로비 가방에서 물약 · 전리품 줄에 [장착]이 없는 것을 보고, 봇에게 물약 · 전리품 · 알 수 없는 아이템 장착을 시켜 거절 알림을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [물약장착없음, 조약돌장착없음, 조약돌판매가, 봇물약장착, 봇조약돌장착, 봇모르는아이템],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);
  await test.cleanup('봇 끄기 · 일반 회원 · 두 번째 플레이어 계정 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
  });

  const 봇 = 계정('두 번째 플레이어').아이디;

  await test.step('두 번째 플레이어 봇을 켜고 기준 상태 일반 회원 로그인', async () => {
    await 봇켜기(admin, '두 번째 플레이어');
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(물약장착없음, async () => {
    await test.step('가방 창 [체력 물약] 줄 진입', async () => {
      const 가방 = await 가방창.열기(game);
      const 줄들 = await 가방.이름줄들('체력 물약');
      await verify('가방에 [체력 물약] 줄이 1건 표시된다', 줄들.length, 1, {
        blocker: true,
      });
      await verify('[체력 물약] 줄에 [장착] 버튼이 노출되지 않는다', 줄들[0]?.버튼들.includes('장착') ?? false, false);
    });
  });

  await test.case(조약돌장착없음, async () => {
    await test.step('가방 창 [조약돌] 줄 진입', async () => {
      await GM골드(game, 3);
      await hud.골드글기다리기('3 G');
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      await hud.골드글기다리기('0 G');
      const 가방 = await 가방창.열기(game);
      await verify('가방에 조약돌이 1개 표시된다', await 가방.개수기다리기('조약돌', 1), 1, { blocker: true });
      const 줄 = (await 가방.이름줄들('조약돌'))[0];
      await verify('[조약돌] 줄에 [장착] 버튼이 노출되지 않는다', 줄?.버튼들.includes('장착') ?? false, false);
    });
  });

  await test.case(조약돌판매가, async () => {
    await test.step('가방 창 [조약돌] 줄 판매 버튼 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방에 [조약돌] 줄이 있는 채 표시된다', (await 가방.이름줄들('조약돌')).length > 0, true, { blocker: true });
      await verify('[조약돌] 줄에 "판매 1G" 버튼이 노출된다', await 가방.판매버튼글('조약돌'), '판매 1G');
    });
  });

  await test.case(봇물약장착, async () => {
    await test.step('봇에게 체력 물약 장착 시키기', async () => {
      const 물약 = (await 캐릭터정보(admin, '두 번째 플레이어')).items['체력 물약'] ?? 0;
      await verify('두 번째 플레이어 캐릭터 아이템에 체력 물약이 표시된다', 물약 > 0, true, { blocker: true });
      const 앞 = (await 봇기록(admin, 봇)).length;
      await 봇시키기(admin, 봇, 'equip:체력 물약');
      const 받음 = JSON.stringify((await 봇기록기다리기(admin, 봇, '장착할 수 없는 아이템입니다', 앞)).data).includes('장착할 수 없는 아이템입니다');
      await verify('봇 알림에 "장착할 수 없는 아이템입니다" 오류가 노출된다', 받음, true);
    });
  });

  await test.case(봇조약돌장착, async () => {
    await test.step('봇에게 조약돌 장착 시키기', async () => {
      const 앞구매 = (await 봇기록(admin, 봇)).length;
      await 봇시키기(admin, 봇, 'buy:조약돌');
      const 샀나 = JSON.stringify((await 봇기록기다리기(admin, 봇, '조약돌 1개 구매', 앞구매)).data).includes('조약돌 1개 구매');
      await verify('두 번째 플레이어 봇 알림에 "조약돌 1개 구매" 가 표시된다', 샀나, true, { blocker: true });
      const 앞 = (await 봇기록(admin, 봇)).length;
      await 봇시키기(admin, 봇, 'equip:조약돌');
      const 받음 = JSON.stringify((await 봇기록기다리기(admin, 봇, '장착할 수 없는 아이템입니다', 앞)).data).includes('장착할 수 없는 아이템입니다');
      await verify('봇 알림에 "장착할 수 없는 아이템입니다" 오류가 노출된다', 받음, true);
    });
  });

  await test.case(봇모르는아이템, async ({ params: 입력 }) => {
    await test.step('봇에게 알 수 없는 아이템 장착 시키기', async () => {
      const 접속 = (await 서버상태(admin)).players.some((p) => p.user === 봇);
      await verify('두 번째 플레이어 봇이 접속한 채 표시된다', 접속, true, {
        blocker: true,
      });
      const 앞 = (await 봇기록(admin, 봇)).length;
      await 봇시키기(admin, 봇, `equip:${입력.알수없는아이템}`);
      const 받음 = JSON.stringify((await 봇기록기다리기(admin, 봇, '장착할 수 없는 아이템입니다', 앞)).data).includes('장착할 수 없는 아이템입니다');
      await verify('봇 알림에 "장착할 수 없는 아이템입니다" 오류가 노출된다', 받음, true);
    });
  });
});
