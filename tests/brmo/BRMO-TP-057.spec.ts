import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가방속개수, 우편받아두기, 전리품고정풀기 } from './helpers/items.helper.js';
import { 바뀔때까지 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 접속읽기 } from './helpers/game-state.helper.js';
import { GM모두처치, GM상태, GM전리품, GM체력, GM표 } from './helpers/gm.helper.js';
import { 던전들어가기, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 뿔장착없음 = defineCase({
  tcId: 'BRMO-FN-ITEM-005',
  name: '가방 창 "임프의 뿔" 줄 읽기 시 "임프의 뿔" 줄에 [장착] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['가방에 "임프의 뿔" 보유 상태'],
  elements: ['item:임프의 뿔'],
  params: z.object({
    loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 가방물약 = defineCase({
  tcId: 'BRMO-FN-ITEM-004',
  name: '던전 가방 "체력 물약" 줄 [사용] 버튼 선택 시 체력이 사용 전보다 회복되어 표시된다',
  platforms: ['android'],
  precondition: ['체력 300 탱커 던전 단독 진입 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 왕관판매단추 = defineCase({
  tcId: 'BRMO-FN-ITEM-034',
  name: '가방 "보스의 왕관 조각" 판매 버튼 읽기 시 "보스의 왕관 조각" 판매 버튼이 "판매 200G" 로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "보스의 왕관 조각" 보유 상태'],
  elements: ['item:보스의 왕관 조각'],
  params: null,
  expected: null,
});

const 뿔판매단추 = defineCase({
  tcId: 'BRMO-FN-ITEM-035',
  name: '가방 "임프의 뿔" 판매 버튼 읽기 시 "임프의 뿔" 판매 버튼이 "판매 10G" 로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "임프의 뿔" 보유 상태'],
  elements: ['item:임프의 뿔'],
  params: null,
  expected: null,
});

const 불꽃검색 = defineCase({
  tcId: 'BRMO-FN-ITEM-009',
  name: '가방 창 "불꽃의 검" 이름 색 읽기 시 전설 등급 이름 색이 #FF9A3C 로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "불꽃의 검" 보유 상태'],
  elements: ['item:불꽃의 검'],
  params: null,
  expected: null,
});

const 용비늘판매 = defineCase({
  tcId: 'BRMO-FN-ITEM-033',
  name: '가방 "용비늘 갑옷" 판매 버튼 읽기 시 "용비늘 갑옷" 판매 버튼이 "판매 500G" 로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "용비늘 갑옷" 보유 상태'],
  elements: ['item:용비늘 갑옷'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-057',
  name: '아이템 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [뿔장착없음, 가방물약, 왕관판매단추, 뿔판매단추, 불꽃검색, 용비늘판매],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');

  const 받아두기 = async (이름: string): Promise<boolean> => {
    if (가방속개수(await GM표(game, 'bag'), 이름) === 0) await 우편받아두기(game, admin, 둘째.아이디, `QA057 ${이름}`, [{ itemName: 이름, quantity: 1 }]);
    return 가방속개수(await GM표(game, 'bag'), 이름) > 0;
  };

  await test.cleanup('전리품 고정을 풀고 봇 · 점검 · QA 공지를 치운 뒤 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 전리품고정풀기(game);
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(뿔장착없음, async () => {
    await test.step('가방 창 "임프의 뿔" 줄 읽기', async () => {
      await verify('가방에 "임프의 뿔" 보유 상태', await 받아두기('임프의 뿔'), true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('"임프의 뿔" 줄에 [장착] 버튼이 노출되지 않는다', (await 가방.줄단추들('임프의 뿔')).includes('장착'), false);
    });
  });



  await test.case(가방물약, async () => {
    await test.step('가방 "체력 물약" 줄 [사용] 버튼 선택', async () => {
      await 던전들어가기(game, 0);
      await GM전리품(game, 'none');
      await GM모두처치(game);
      await GM체력(game, 300);
      const 상태 = await GM상태(game);
      await verify('던전 화면이 표시된다', await 지금장면(game), '던전', { blocker: true });
      await verify('던전 인원이 1명으로 표시된다', (await 접속읽기(admin)).players.length, 1, { blocker: true });
      await verify('체력 300 탱커 던전 단독 진입 상태', 상태['체력'], '300/1200', { blocker: true });
      await GM모두처치(game);
      await GM체력(game, 300);
      const 던전 = await 던전화면.열기(game);
      const 가방 = await 가방창.열기(game);
      const 앞 = await 던전.내체력막대값();
      await 가방.사용('체력 물약');
      await verify('체력이 사용 전보다 회복되어 표시된다', await 바뀔때까지(() => 던전.내체력막대값(), 앞), 900);
    });
  });

  await test.case(왕관판매단추, async () => {
    await test.step('가방 "보스의 왕관 조각" 판매 버튼 읽기', async () => {
      await verify('가방에 "보스의 왕관 조각" 보유 상태', await 받아두기('보스의 왕관 조각'), true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('"보스의 왕관 조각" 판매 버튼이 "판매 200G" 로 표시된다', await 가방.판매단추글('보스의 왕관 조각'), '판매 200G');
    });
  });

  await test.case(뿔판매단추, async () => {
    await test.step('가방 "임프의 뿔" 판매 버튼 읽기', async () => {
      await verify('가방에 "임프의 뿔" 보유 상태', await 받아두기('임프의 뿔'), true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('"임프의 뿔" 판매 버튼이 "판매 10G" 로 표시된다', await 가방.판매단추글('임프의 뿔'), '판매 10G');
    });
  });

  await test.case(불꽃검색, async () => {
    await test.step('가방 창 "불꽃의 검" 이름 색 읽기', async () => {
      if (가방속개수(await GM표(game, 'bag'), '불꽃의 검') === 0) await 우편받아두기(game, admin, 둘째.아이디, 'QA054 불꽃의 검', [{ itemName: '불꽃의 검', quantity: 1 }]);
      await verify('가방에 "불꽃의 검" 보유 상태', 가방속개수(await GM표(game, 'bag'), '불꽃의 검') > 0, true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('전설 등급 이름 색이 #FF9A3C 로 표시된다', await 가방.이름색('불꽃의 검'), '#FF9A3C');
    });
  });

  await test.case(용비늘판매, async () => {
    await test.step('가방 "용비늘 갑옷" 판매 버튼 읽기', async () => {
      if (가방속개수(await GM표(game, 'bag'), '용비늘 갑옷') === 0) await 우편받아두기(game, admin, 둘째.아이디, 'QA056 용비늘 갑옷', [{ itemName: '용비늘 갑옷', quantity: 1 }]);
      await verify('가방에 "용비늘 갑옷" 보유 상태', 가방속개수(await GM표(game, 'bag'), '용비늘 갑옷') > 0, true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('"용비늘 갑옷" 판매 버튼이 "판매 500G" 로 표시된다', await 가방.판매단추글('용비늘 갑옷'), '판매 500G');
    });
  });
});
