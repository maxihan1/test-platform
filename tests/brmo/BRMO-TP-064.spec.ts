import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, QA우편회수, 계정되돌리기, 봇기록, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 우편지급 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 우편함창 } from './pages/mail.page.js';
import { 상점창 } from './pages/shop.page.js';

const 우편제목 = '[QA] TP064 판매 시험 아이템';

const 뿔판매 = defineCase({
  tcId: 'BRMO-FN-SELL-005',
  name: '[가방] 창 [임프의 뿔] 판매 시 골드가 10 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 임프의 뿔 보유 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 왕관판매 = defineCase({
  tcId: 'BRMO-FN-SELL-006',
  name: '[가방] 창 [보스의 왕관 조각] 판매 시 골드가 200 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 보스의 왕관 조각 보유 상태'],
  params: null,
  expected: null,
});

const 검판매 = defineCase({
  tcId: 'BRMO-FN-SELL-007',
  name: '[가방] 창 [불꽃의 검] 판매 시 골드가 500 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 불꽃의 검 보유 상태'],
  params: null,
  expected: null,
});

const 전설색 = defineCase({
  tcId: 'BRMO-FN-ITEM-014',
  name: '[가방] 창 [불꽃의 검] 이름 영역 진입 시 전설 등급 이름이 주황(#FF9A3C)으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 불꽃의 검 보유 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 장착중판매버튼 = defineCase({
  tcId: 'BRMO-FN-SELL-013',
  name: '[가방] 창 가방 목록 진입 시 장착 중인 녹슨 단검 판매 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 장착 상태'],
  params: null,
  expected: null,
});

const 봇장착중판매 = defineCase({
  tcId: 'BRMO-FN-SELL-012',
  name: '두 번째 플레이어 봇에게 녹슨 단검 판매 시키기 시 봇 알림에 "장착 중인 아이템은 팔 수 없습니다" 오류가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 녹슨 단검 장착 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 뿔판매가 = defineCase({
  tcId: 'BRMO-FN-ITEM-043',
  name: '[가방] 창 [임프의 뿔] 줄 판매 버튼 영역 진입 시 임프의 뿔 판매 버튼이 "판매 10G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 임프의 뿔 보유 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 왕관판매가 = defineCase({
  tcId: 'BRMO-FN-ITEM-042',
  name: '[가방] 창 [보스의 왕관 조각] 줄 판매 버튼 영역 진입 시 보스의 왕관 조각 판매 버튼이 "판매 200G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 보스의 왕관 조각 보유 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 용비늘판매가 = defineCase({
  tcId: 'BRMO-FN-ITEM-041',
  name: '[가방] 창 [용비늘 갑옷] 줄 판매 버튼 영역 진입 시 용비늘 갑옷 판매 버튼이 "판매 500G" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 용비늘 갑옷 보유 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-064',
  name: '우편으로 받은 상점에 없는 전리품 · 전설 장비를 팔아 등급 기준 판매가를 보고, 장착 중 아이템을 봇에게 팔게 해 거절을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [뿔판매, 왕관판매, 검판매, 전설색, 장착중판매버튼, 봇장착중판매, 뿔판매가, 왕관판매가, 용비늘판매가],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);
  const 골드맞추기 = async (골드: number): Promise<string> => {
    await GM골드(game, 골드);
    return hud.골드글기다리기(`${String(골드)} G`);
  };

  await test.cleanup('봇 끄기 · 안 받은 QA 우편 회수 · 일반 회원 · 두 번째 플레이어 계정 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await QA우편회수(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 전리품 · 전설 장비 지급 우편 받기', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
    await 우편지급(admin, '일반 회원', {
      제목: 우편제목,
      아이템: [
        { itemName: '임프의 뿔', quantity: 2 },
        { itemName: '보스의 왕관 조각', quantity: 2 },
        { itemName: '불꽃의 검', quantity: 2 },
        { itemName: '용비늘 갑옷', quantity: 1 },
      ],
    });
    const 우편함 = await 우편함창.열기(game);
    await 우편함.줄기다리기(우편제목);
    await 우편함.받기(우편제목);
    await 우편함.닫기();
  });

  await test.case(뿔판매, async () => {
    await test.step('[임프의 뿔] 판매', async () => {
      await verify('상단 바 골드가 "100 G" 로 맞춰진 채 표시된다', await 골드맞추기(100), '100 G', { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('가방에 임프의 뿔이 2개 있는 채 표시된다', await 가방.개수기다리기('임프의 뿔', 2), 2, { blocker: true });
      await 가방.판매('임프의 뿔');
      await verify('골드가 10 늘어난다', await hud.골드글기다리기('110 G'), '110 G');
    });
  });

  await test.case(왕관판매, async () => {
    await test.step('[보스의 왕관 조각] 판매', async () => {
      await verify('상단 바 골드가 "100 G" 로 맞춰진 채 표시된다', await 골드맞추기(100), '100 G', { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('가방에 보스의 왕관 조각이 2개 있는 채 표시된다', await 가방.개수('보스의 왕관 조각'), 2, { blocker: true });
      await 가방.판매('보스의 왕관 조각');
      await verify('골드가 200 늘어난다', await hud.골드글기다리기('300 G'), '300 G');
    });
  });

  await test.case(검판매, async () => {
    await test.step('[불꽃의 검] 판매', async () => {
      await verify('상단 바 골드가 "100 G" 로 맞춰진 채 표시된다', await 골드맞추기(100), '100 G', { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('가방에 불꽃의 검이 2개 있는 채 표시된다', await 가방.개수('불꽃의 검'), 2, { blocker: true });
      await 가방.판매('불꽃의 검');
      await verify('골드가 500 늘어난다', await hud.골드글기다리기('600 G'), '600 G');
    });
  });

  await test.case(전설색, async () => {
    await test.step('[불꽃의 검] 이름 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      const 줄들 = await 가방.이름줄들('불꽃의 검');
      await verify('가방에 [불꽃의 검] 줄이 있는 채 표시된다', 줄들.length > 0, true, { blocker: true });
      await verify('전설 등급 이름이 주황(#FF9A3C)으로 표시된다', 줄들[0]?.이름색 ?? null, '#FF9A3C');
    });
  });

  await test.case(장착중판매버튼, async () => {
    await test.step('가방 목록 진입', async () => {
      await 골드맞추기(80);
      const 상점 = await 상점창.열기(game);
      await 상점.구매('녹슨 단검');
      await hud.골드글기다리기('0 G');
      const 가방 = await 가방창.열기(game);
      await 가방.장착('녹슨 단검');
      await verify('[무기] 칸에 [녹슨 단검] 이 장착된 채 표시된다', await 가방.칸아이템기다리기('무기', '녹슨 단검'), '녹슨 단검', { blocker: true });
      const 판매줄 = (await 가방.이름줄들('녹슨 단검')).filter((줄) => 줄.버튼들.some((b) => b.startsWith('판매')));
      await verify('장착 중인 녹슨 단검 판매 버튼이 노출되지 않는다', 판매줄.length, 0);
    });
  });

  await test.case(봇장착중판매, async () => {
    await test.step('봇에게 녹슨 단검 판매 시키기', async () => {
      const 봇 = await 봇켜기(admin, '두 번째 플레이어');
      const 앞구매 = (await 봇기록(admin, 봇)).length;
      await 봇시키기(admin, 봇, 'buy:녹슨 단검');
      const 샀나 = JSON.stringify((await 봇기록기다리기(admin, 봇, '녹슨 단검 1개 구매', 앞구매)).data).includes('녹슨 단검 1개 구매');
      await verify('두 번째 플레이어 봇 알림에 "녹슨 단검 1개 구매" 가 표시된다', 샀나, true, { blocker: true });
      const 앞장착 = (await 봇기록(admin, 봇)).length;
      await 봇시키기(admin, 봇, 'equip:녹슨 단검');
      const 장착 = JSON.stringify((await 봇기록기다리기(admin, 봇, '녹슨 단검 장착', 앞장착)).data).includes('녹슨 단검 장착');
      await verify('두 번째 플레이어 봇 알림에 "녹슨 단검 장착" 이 표시된다', 장착, true, { blocker: true });
      const 앞 = (await 봇기록(admin, 봇)).length;
      await 봇시키기(admin, 봇, 'sell:녹슨 단검');
      const 받음 = JSON.stringify((await 봇기록기다리기(admin, 봇, '장착 중인 아이템은 팔 수 없습니다', 앞)).data).includes('장착 중인 아이템은 팔 수 없습니다');
      await verify('봇 알림에 "장착 중인 아이템은 팔 수 없습니다" 오류가 노출된다', 받음, true);
    });
  });

  await test.case(뿔판매가, async () => {
    await test.step('[임프의 뿔] 줄 판매 버튼 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방에 [임프의 뿔] 줄이 있는 채 표시된다', (await 가방.이름줄들('임프의 뿔')).length > 0, true, { blocker: true });
      await verify('임프의 뿔 판매 버튼이 "판매 10G" 로 표시된다', await 가방.판매버튼글('임프의 뿔'), '판매 10G');
    });
  });

  await test.case(왕관판매가, async () => {
    await test.step('[보스의 왕관 조각] 줄 판매 버튼 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방에 [보스의 왕관 조각] 줄이 있는 채 표시된다', (await 가방.이름줄들('보스의 왕관 조각')).length > 0, true, { blocker: true });
      await verify('보스의 왕관 조각 판매 버튼이 "판매 200G" 로 표시된다', await 가방.판매버튼글('보스의 왕관 조각'), '판매 200G');
    });
  });

  await test.case(용비늘판매가, async () => {
    await test.step('[용비늘 갑옷] 줄 판매 버튼 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방에 [용비늘 갑옷] 줄이 있는 채 표시된다', (await 가방.이름줄들('용비늘 갑옷')).length > 0, true, { blocker: true });
      await verify('용비늘 갑옷 판매 버튼이 "판매 500G" 로 표시된다', await 가방.판매버튼글('용비늘 갑옷'), '판매 500G');
    });
  });
});
