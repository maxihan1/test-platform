import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇모두끄기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 상점창 } from './pages/shop.page.js';

const 상품9 = ['녹슨 단검', '강철 롱소드', '룬 새김 도끼', '가죽 갑옷', '사슬 갑옷', '행운의 반지', '현자의 목걸이', '체력 물약', '조약돌'];
const 안파는것 = ['불꽃의 검', '용비늘 갑옷', '임프의 뿔', '보스의 왕관 조각'];

const 상점열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-006',
  smoke: true,
  name: '로비 화면 메뉴 [상점] 선택 시 [상점] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 제목 = defineCase({
  tcId: 'BRMO-FN-SHOP-016',
  name: '[상점] 창 진입 시 상점 창 제목에 "상점" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 상품목록 = defineCase({
  tcId: 'BRMO-FN-SHOP-001',
  name: '[상점] 창 상품 목록 진입 시 상품 9종 "녹슨 단검" · "강철 롱소드" · "룬 새김 도끼" · "가죽 갑옷" · "사슬 갑옷" · "행운의 반지" · "현자의 목걸이" · "체력 물약" · "조약돌" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 상품차례 = defineCase({
  tcId: 'BRMO-FN-SHOP-017',
  name: '[상점] 창 상품 목록 차례 진입 시 상품 9종이 아이템 표 차례로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 안파는상품 = defineCase({
  tcId: 'BRMO-FN-SHOP-002',
  name: '[상점] 창 상품 목록에서 팔지 않는 아이템 찾기 시 "불꽃의 검" · "용비늘 갑옷" · "임프의 뿔" · "보스의 왕관 조각" 이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 상품줄 = defineCase({
  tcId: 'BRMO-FN-SHOP-018',
  name: '[상점] 창 [녹슨 단검] 상품 줄 진입 시 줄에 등급 색 이름 · 설명 "공격력 +5%" · "80 G" · [구매] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 목록넘기기 = defineCase({
  tcId: 'BRMO-FN-SHOP-019',
  name: '[상점] 창 상품 목록 위로 끌어 넘기기 시 아래쪽 [조약돌] 줄이 목록 안에 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 일반색 = defineCase({
  tcId: 'BRMO-FN-ITEM-011',
  name: '[상점] 창 [녹슨 단검] 이름 영역 진입 시 일반 등급 이름이 밝은 베이지(#E8E2D6)로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 희귀색 = defineCase({
  tcId: 'BRMO-FN-ITEM-012',
  name: '[상점] 창 [강철 롱소드] 이름 영역 진입 시 희귀 등급 이름이 파랑(#5AB8FF)으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

const 영웅색 = defineCase({
  tcId: 'BRMO-FN-ITEM-013',
  name: '[상점] 창 [룬 새김 도끼] 이름 영역 진입 시 영웅 등급 이름이 보라(#C77DFF)로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 상점 창 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-059',
  name: '로비에서 상점 창을 열어 상품 9종의 차례 · 이름 색 · 가격 줄을 보고 목록을 넘긴다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [상점열기, 제목, 상품목록, 상품차례, 안파는상품, 상품줄, 목록넘기기, 일반색, 희귀색, 영웅색],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('치울 것 없음 — 켜 둔 봇만 끈다', async () => {
    await 봇모두끄기(admin);
  });

  await test.step('일반 회원 로그인 후 로비 화면 진입', async () => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(상점열기, async () => {
    await test.step('메뉴 [상점] 선택', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 노출된다', await 상점.떴나(), true);
      const 배치 = await game.layout('/Showcase HUD/Window 상점');
      await verify('[상점] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
    });
  });

  await test.case(제목, async () => {
    await test.step('상점 창 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('상점 창 제목에 "상점" 문구가 노출된다', await 상점.제목(), '상점');
    });
  });

  await test.case(상품목록, async () => {
    await test.step('상품 목록 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      const 이름들 = [...(await 상점.상품이름들())].sort();
      await verify('상품 9종 "녹슨 단검" · "강철 롱소드" · "룬 새김 도끼" · "가죽 갑옷" · "사슬 갑옷" · "행운의 반지" · "현자의 목걸이" · "체력 물약" · "조약돌" 이 표시된다', 이름들.join(', '), [...상품9].sort().join(', '));
    });
  });

  await test.case(상품차례, async () => {
    await test.step('상품 목록 차례 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('상품 9종이 아이템 표 차례로 표시된다', (await 상점.상품이름들()).join(', '), 상품9.join(', '));
    });
  });

  await test.case(안파는상품, async () => {
    await test.step('상품 목록에서 팔지 않는 아이템 찾기', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      const 보인것 = (await 상점.상품이름들()).filter((이름) => 안파는것.includes(이름));
      await verify('"불꽃의 검" · "용비늘 갑옷" · "임프의 뿔" · "보스의 왕관 조각" 이 노출되지 않는다', 보인것.join(', '), '');
    });
  });

  await test.case(상품줄, async () => {
    await test.step('[녹슨 단검] 상품 줄 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      const 줄 = await 상점.상품('녹슨 단검');
      const 색 = await verify('녹슨 단검 이름이 일반 등급 색(#E8E2D6)으로 표시된다', 줄.이름색, '#E8E2D6');
      const 설명 = await verify('줄에 설명 "공격력 +5%" 가 노출된다', 줄.효과, '공격력 +5%');
      const 가격 = await verify('줄에 "80 G" 가 노출된다', 줄.가격, '80 G');
      const 버튼 = await verify('줄에 [구매] 버튼이 노출된다', await 상점.구매버튼있나('녹슨 단검'), true);
      await verify('줄에 등급 색 이름 · 설명 "공격력 +5%" · "80 G" · [구매] 버튼이 노출된다', 색 && 설명 && 가격 && 버튼, true);
    });
  });

  await test.case(목록넘기기, async () => {
    await test.step('상품 목록 위로 끌어 넘기기', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await 상점.아래로내리기();
      await verify('아래쪽 [조약돌] 줄이 목록 안에 노출된다', await 상점.줄보이나('조약돌'), true);
    });
  });

  await test.case(일반색, async () => {
    await test.step('[녹슨 단검] 이름 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('일반 등급 이름이 밝은 베이지(#E8E2D6)로 표시된다', (await 상점.상품('녹슨 단검')).이름색, '#E8E2D6');
    });
  });

  await test.case(희귀색, async () => {
    await test.step('[강철 롱소드] 이름 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('희귀 등급 이름이 파랑(#5AB8FF)으로 표시된다', (await 상점.상품('강철 롱소드')).이름색, '#5AB8FF');
    });
  });

  await test.case(영웅색, async () => {
    await test.step('[룬 새김 도끼] 이름 영역 진입', async () => {
      const 상점 = await 상점창.열기(game);
      await verify('[상점] 창이 열린 채 표시된다', await 상점.떴나(), true, {
        blocker: true,
      });
      await verify('영웅 등급 이름이 보라(#C77DFF)로 표시된다', (await 상점.상품('룬 새김 도끼')).이름색, '#C77DFF');
    });
  });
});
