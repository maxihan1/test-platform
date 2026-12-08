import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 계정되돌리기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로, 장면 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 상점창 } from './pages/shop.page.js';

const 가방열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-004',
  smoke: true,
  name: '로비 화면 메뉴 [가방] 선택 시 [가방] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 제목 = defineCase({
  tcId: 'BRMO-FN-BAG-007',
  name: '[가방] 창 진입 시 가방 창 제목에 "가방" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 장착칸들 = defineCase({
  tcId: 'BRMO-FN-BAG-008',
  name: '[가방] 창 왼쪽 "장착 중" 영역 진입 시 "무기" · "갑옷" · "장신구" 칸 3개가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 빈칸 = defineCase({
  tcId: 'BRMO-FN-BAG-009',
  name: '[가방] 창 장착 칸 영역 진입 시 빈 장착 칸에 "비어 있음" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장착 없음 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 단검줄 = defineCase({
  tcId: 'BRMO-FN-BAG-012',
  name: '가방 목록 [녹슨 단검] 줄 진입 시 줄에 일반 등급 색 이름 "녹슨 단검" 과 설명 "공격력 +5%" 가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 장착버튼 = defineCase({
  tcId: 'BRMO-FN-BAG-013',
  name: '가방 목록 줄 버튼 영역 진입 시 [장착] 버튼이 [녹슨 단검] 줄에만 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 사용버튼 = defineCase({
  tcId: 'BRMO-FN-BAG-014',
  name: '가방 목록 줄 [사용] 버튼 영역 진입 시 [사용] 버튼이 [체력 물약] 줄에만 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 판매버튼 = defineCase({
  tcId: 'BRMO-FN-BAG-015',
  name: '가방 목록 줄 판매 버튼 영역 진입 시 가방 목록 모든 줄에 "판매 G" 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 물약묶음 = defineCase({
  tcId: 'BRMO-FN-BAG-002',
  name: '가방 창 [체력 물약] 줄 진입 시 [체력 물약] 이 한 줄로 묶여 "x3" 이 붙어 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 3개 보유 상태'],
  params: null,
  expected: null,
});

const 묶음표기 = defineCase({
  tcId: 'BRMO-FN-BAG-019',
  name: '가방 창 목록 진입 시 체력 물약 줄은 "x3" 이 붙고 녹슨 단검 줄은 이름만 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 녹슨 단검 1개 · 체력 물약 3개 보유 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-051',
  name: '로비에서 체력 물약과 무기가 든 가방 창을 열어 장착 칸 · 목록 줄 · 버튼을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [가방열기, 제목, 장착칸들, 빈칸, 단검줄, 장착버튼, 사용버튼, 판매버튼, 물약묶음, 묶음표기],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);

  await test.cleanup('일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 녹슨 단검 1개 구매', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
    const 상점 = await 상점창.열기(game);
    await 상점.구매('녹슨 단검');
    await hud.골드글기다리기('120 G');
    await 상점.닫기();
  });

  await test.case(가방열기, async () => {
    await test.step('메뉴 [가방] 선택', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 가방 = await 가방창.열기(game);
      await verify('[가방] 창이 노출된다', await 가방.떴나(), true);
      const 배치 = await game.layout('/Showcase HUD/Window 가방');
      await verify('[가방] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
    });
  });

  await test.case(제목, async () => {
    await test.step('가방 창 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('[가방] 창이 열린 채 표시된다', await 가방.떴나(), true, {
        blocker: true,
      });
      await verify('가방 창 제목에 "가방" 문구가 노출된다', await 가방.제목(), '가방');
    });
  });

  await test.case(장착칸들, async () => {
    await test.step('가방 창 왼쪽 "장착 중" 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('[가방] 창이 열린 채 표시된다', await 가방.떴나(), true, {
        blocker: true,
      });
      await verify('"무기" · "갑옷" · "장신구" 칸 3개가 노출된다', (await 가방.칸이름들()).join(', '), '무기, 갑옷, 장신구');
    });
  });

  await test.case(빈칸, async () => {
    await test.step('장착 칸 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('녹슨 단검이 장착되지 않은 채 가방 목록에 표시된다', (await 가방.이름줄들('녹슨 단검')).length, 1, { blocker: true });
      const 무기 = await verify('[무기] 칸에 "비어 있음" 문구가 노출된다', await 가방.칸아이템('무기'), '비어 있음');
      const 갑옷 = await verify('[갑옷] 칸에 "비어 있음" 문구가 노출된다', await 가방.칸아이템('갑옷'), '비어 있음');
      const 장신구 = await verify('[장신구] 칸에 "비어 있음" 문구가 노출된다', await 가방.칸아이템('장신구'), '비어 있음');
      await verify('빈 장착 칸에 "비어 있음" 문구가 노출된다', 무기 && 갑옷 && 장신구, true);
    });
  });

  await test.case(단검줄, async () => {
    await test.step('가방 목록 [녹슨 단검] 줄 진입', async () => {
      const 가방 = await 가방창.열기(game);
      const 줄들 = await 가방.이름줄들('녹슨 단검');
      await verify('가방 목록에 [녹슨 단검] 줄이 1건 표시된다', 줄들.length, 1, { blocker: true });
      const 줄 = 줄들[0];
      const 이름 = await verify('줄에 이름 "녹슨 단검" 이 노출된다', 줄?.이름 ?? '', '녹슨 단검');
      const 색 = await verify('녹슨 단검 이름이 일반 등급 색(#E8E2D6)으로 표시된다', 줄?.이름색 ?? null, '#E8E2D6');
      const 설명 = await verify('줄에 설명 "공격력 +5%" 가 노출된다', 줄?.설명 ?? '', '공격력 +5%');
      await verify('줄에 일반 등급 색 이름 "녹슨 단검" 과 설명 "공격력 +5%" 가 노출된다', 이름 && 색 && 설명, true);
    });
  });

  await test.case(장착버튼, async () => {
    await test.step('가방 목록 줄 버튼 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방 목록 줄이 2건 표시된다', await 가방.줄수(), 2, {
        blocker: true,
      });
      const 줄들 = await 가방.줄들();
      const 장착줄 = 줄들.filter((줄) => 줄.버튼들.includes('장착')).map((줄) => 줄.이름);
      await verify('[장착] 버튼이 [녹슨 단검] 줄에만 노출된다', 장착줄.join(', '), '녹슨 단검');
    });
  });

  await test.case(사용버튼, async () => {
    await test.step('가방 목록 줄 [사용] 버튼 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방 목록 줄이 2건 표시된다', await 가방.줄수(), 2, {
        blocker: true,
      });
      const 줄들 = await 가방.줄들();
      const 사용줄 = 줄들.filter((줄) => 줄.버튼들.includes('사용')).map((줄) => 줄.이름);
      await verify('[사용] 버튼이 [체력 물약] 줄에만 노출된다', 사용줄.join(', '), '체력 물약');
    });
  });

  await test.case(판매버튼, async () => {
    await test.step('가방 목록 줄 판매 버튼 영역 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방 목록 줄이 2건 표시된다', await 가방.줄수(), 2, {
        blocker: true,
      });
      const 줄들 = await 가방.줄들();
      const 없는줄 = 줄들.filter((줄) => !줄.버튼들.some((b) => /^판매 \d+G$/.test(b))).map((줄) => 줄.이름);
      await verify('가방 목록 모든 줄에 "판매 G" 버튼이 노출된다', 없는줄.join(', '), '');
    });
  });

  await test.case(물약묶음, async () => {
    await test.step('가방 창 [체력 물약] 줄 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('체력 물약이 3개 표시된다', await 가방.개수('체력 물약'), 3, { blocker: true });
      const 줄들 = await 가방.이름줄들('체력 물약');
      const 한줄 = await verify('[체력 물약] 이 한 줄로 표시된다', 줄들.length, 1);
      const 셋 = await verify('[체력 물약] 줄에 "x3" 이 붙는다', 줄들[0]?.묶음수 ?? null, 3);
      await verify('[체력 물약] 이 한 줄로 묶여 "x3" 이 붙어 표시된다', 한줄 && 셋, true);
    });
  });

  await test.case(묶음표기, async () => {
    await test.step('가방 창 목록 진입', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('녹슨 단검이 1개 표시된다', await 가방.개수('녹슨 단검'), 1, { blocker: true });
      const 물약 = await verify('체력 물약 줄에 "x3" 이 붙는다', (await 가방.이름줄들('체력 물약'))[0]?.묶음수 ?? null, 3);
      const 단검 = (await 가방.이름줄들('녹슨 단검'))[0];
      const 이름만 = await verify('녹슨 단검 줄에 묶음 수 없이 이름만 표시된다', 단검?.묶음수 ?? null, null);
      await verify('체력 물약 줄은 "x3" 이 붙고 녹슨 단검 줄은 이름만 표시된다', 물약 && 이름만, true);
    });
  });
});
