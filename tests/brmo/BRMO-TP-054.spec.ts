import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 아이템줄글 } from './helpers/items.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM표 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 상점창 } from './pages/shop.page.js';

const 단검색 = defineCase({
  tcId: 'BRMO-FN-ITEM-006',
  name: '상점 창 "녹슨 단검" 이름 색 읽기 시 일반 등급 이름 색이 #E8E2D6 으로 표시된다',
  platforms: ['android'],
  smoke: true,
  precondition: ['로비 화면'],
  elements: ['item:녹슨 단검'],
  params: z.object({
    loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 롱소드색 = defineCase({
  tcId: 'BRMO-FN-ITEM-007',
  name: '상점 창 "강철 롱소드" 이름 색 읽기 시 희귀 등급 이름 색이 #5AB8FF 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:강철 롱소드'],
  params: null,
  expected: null,
});

const 도끼색 = defineCase({
  tcId: 'BRMO-FN-ITEM-008',
  name: '상점 창 "룬 새김 도끼" 이름 색 읽기 시 영웅 등급 이름 색이 #C77DFF 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:룬 새김 도끼'],
  params: null,
  expected: null,
});

const 단검표 = defineCase({
  tcId: 'BRMO-FN-ITEM-010',
  name: '로비 채팅 칸에 "/gm data item" 입력 후 "녹슨 단검" 줄 읽기 시 "녹슨 단검" 줄이 무기 · 일반 · 상점가 80 · 판매가 20 · 공격 +5% · "공격력 +5%" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 롱소드표 = defineCase({
  tcId: 'BRMO-FN-ITEM-011',
  name: '로비 "/gm data item" 의 "강철 롱소드" 줄 읽기 시 "강철 롱소드" 줄이 무기 · 희귀 · 상점가 350 · 판매가 87 · 공격 +12% · "공격력 +12%" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:강철 롱소드'],
  params: null,
  expected: null,
});

const 도끼표 = defineCase({
  tcId: 'BRMO-FN-ITEM-012',
  name: '로비 "/gm data item" 의 "룬 새김 도끼" 줄 읽기 시 "룬 새김 도끼" 줄이 무기 · 영웅 · 상점가 900 · 판매가 225 · 공격 +20% · "공격력 +20%" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  elements: ['item:룬 새김 도끼'],
  params: null,
  expected: null,
});

const 불꽃검표 = defineCase({
  tcId: 'BRMO-FN-ITEM-013',
  name: '로비 "/gm data item" 의 "불꽃의 검" 줄 읽기 시 "불꽃의 검" 줄이 무기 · 전설 · 상점가 없음 · 판매가 500 · 공격 +30% · "공격력 +30% · 보스 처치 보상" 으로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(GM /gm data item 결과 줄이 20초 안에 안 떴다)',
  precondition: ['로비 화면'],
  elements: ['item:불꽃의 검'],
  params: null,
  expected: null,
});

const 가죽표 = defineCase({
  tcId: 'BRMO-FN-ITEM-014',
  name: '로비 "/gm data item" 의 "가죽 갑옷" 줄 읽기 시 "가죽 갑옷" 줄이 갑옷 · 일반 · 상점가 100 · 판매가 25 · 받는 피해 −8% · "받는 피해 -8%" 로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(GM /gm data item 결과 줄이 20초 안에 안 떴다)',
  precondition: ['로비 화면'],
  elements: ['item:가죽 갑옷'],
  params: null,
  expected: null,
});

const 사슬표 = defineCase({
  tcId: 'BRMO-FN-ITEM-015',
  name: '로비 "/gm data item" 의 "사슬 갑옷" 줄 읽기 시 "사슬 갑옷" 줄이 갑옷 · 희귀 · 상점가 400 · 판매가 100 · 받는 피해 −15% · "받는 피해 -15%" 로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-ITEM-014 가 통과하지 못해 실행되지 않음)',
  precondition: ['로비 화면'],
  elements: ['item:사슬 갑옷'],
  params: null,
  expected: null,
});

const 왕관표 = defineCase({
  tcId: 'BRMO-FN-ITEM-022',
  name: '로비 "/gm data item" 의 "보스의 왕관 조각" 줄 읽기 시 "보스의 왕관 조각" 줄이 전리품 · 영웅 · 상점가 없음 · 판매가 200 · "상점에 비싸게 팔 수 있는 전리품" 으로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(GM /gm data item 결과 줄이 20초 안에 안 떴다)',
  precondition: ['로비 화면'],
  elements: ['item:보스의 왕관 조각'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-054',
  name: '아이템 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [단검색, 롱소드색, 도끼색, 단검표, 롱소드표, 도끼표, 사슬표, 불꽃검표, 왕관표, 가죽표],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(단검색, async () => {
    await test.step('상점 창 "녹슨 단검" 이름 색 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('일반 등급 이름 색이 #E8E2D6 으로 표시된다', await 상점.이름색('녹슨 단검'), '#E8E2D6');
    });
  });

  await test.case(롱소드색, async () => {
    await test.step('상점 창 "강철 롱소드" 이름 색 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('희귀 등급 이름 색이 #5AB8FF 로 표시된다', await 상점.이름색('강철 롱소드'), '#5AB8FF');
    });
  });

  await test.case(도끼색, async () => {
    await test.step('상점 창 "룬 새김 도끼" 이름 색 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 상점 = await 상점창.열기(game);
      await verify('영웅 등급 이름 색이 #C77DFF 로 표시된다', await 상점.이름색('룬 새김 도끼'), '#C77DFF');
    });
  });

  await test.case(단검표, async () => {
    await test.step('채팅 칸에 "/gm data item" 입력 후 "녹슨 단검" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"녹슨 단검" 줄이 무기 · 일반 · 상점가 80 · 판매가 20 · 공격 +5% · "공격력 +5%" 로 표시된다', 아이템줄글(표['녹슨 단검']), '무기 · 일반 · 상점가 80 · 판매가 20 · 공격 +5% · "공격력 +5%"');
    });
  });

  await test.case(롱소드표, async () => {
    await test.step('"/gm data item" 의 "강철 롱소드" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"강철 롱소드" 줄이 무기 · 희귀 · 상점가 350 · 판매가 87 · 공격 +12% · "공격력 +12%" 로 표시된다', 아이템줄글(표['강철 롱소드']), '무기 · 희귀 · 상점가 350 · 판매가 87 · 공격 +12% · "공격력 +12%"');
    });
  });

  await test.case(도끼표, async () => {
    await test.step('"/gm data item" 의 "룬 새김 도끼" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"룬 새김 도끼" 줄이 무기 · 영웅 · 상점가 900 · 판매가 225 · 공격 +20% · "공격력 +20%" 로 표시된다', 아이템줄글(표['룬 새김 도끼']), '무기 · 영웅 · 상점가 900 · 판매가 225 · 공격 +20% · "공격력 +20%"');
    });
  });

  await test.case(사슬표, async () => {
    await test.step('"/gm data item" 의 "사슬 갑옷" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"사슬 갑옷" 줄이 갑옷 · 희귀 · 상점가 400 · 판매가 100 · 받는 피해 −15% · "받는 피해 -15%" 로 표시된다', 아이템줄글(표['사슬 갑옷']), '갑옷 · 희귀 · 상점가 400 · 판매가 100 · 받는 피해 −15% · "받는 피해 -15%"');
    });
  });

  await test.case(불꽃검표, async () => {
    await test.step('"/gm data item" 의 "불꽃의 검" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"불꽃의 검" 줄이 무기 · 전설 · 상점가 없음 · 판매가 500 · 공격 +30% · "공격력 +30% · 보스 처치 보상" 으로 표시된다', 아이템줄글(표['불꽃의 검']), '무기 · 전설 · 상점가 없음 · 판매가 500 · 공격 +30% · "공격력 +30% · 보스 처치 보상"');
    });
  });

  await test.case(왕관표, async () => {
    await test.step('"/gm data item" 의 "보스의 왕관 조각" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"보스의 왕관 조각" 줄이 전리품 · 영웅 · 상점가 없음 · 판매가 200 · "상점에 비싸게 팔 수 있는 전리품" 으로 표시된다', 아이템줄글(표['보스의 왕관 조각']), '전리품 · 영웅 · 상점가 없음 · 판매가 200 · "상점에 비싸게 팔 수 있는 전리품"');
    });
  });

  await test.case(가죽표, async () => {
    await test.step('"/gm data item" 의 "가죽 갑옷" 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표 = await GM표(game, 'item');
      await verify('"가죽 갑옷" 줄이 갑옷 · 일반 · 상점가 100 · 판매가 25 · 받는 피해 −8% · "받는 피해 -8%" 로 표시된다', 아이템줄글(표['가죽 갑옷']), '갑옷 · 일반 · 상점가 100 · 판매가 25 · 받는 피해 −8% · "받는 피해 -8%"');
    });
  });
});
