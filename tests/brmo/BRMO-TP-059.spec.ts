import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가방개수맞추기, 가방속개수, 장착칸비우기 } from './helpers/items.helper.js';
import { 바뀔때까지 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태, GM표, 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';

const 단검사용없음 = defineCase({
  tcId: 'BRMO-FN-BAG-014',
  name: '가방 "녹슨 단검" 줄 버튼 읽기 시 "녹슨 단검" 줄에 [사용] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 보유 상태'],
  elements: ['item:녹슨 단검'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 가방제목 = defineCase({
  tcId: 'BRMO-FN-BAG-007',
  name: '로비 [가방] 메뉴 선택 시 가방 창 제목이 "가방" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 장착즉시 = defineCase({
  tcId: 'BRMO-FN-BAG-016',
  name: '가방 창에서 "녹슨 단검" 장착 시 가방 목록에서 "녹슨 단검" 줄이 바로 사라져 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 보유 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 묶음판매 = defineCase({
  tcId: 'BRMO-FN-BAG-017',
  name: '"체력 물약 x3" 줄 [판매] 버튼 선택 시 묶음 줄 "체력 물약" 이 1개 줄어 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "체력 물약" 3개 보유 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 물약한줄 = defineCase({
  tcId: 'BRMO-FN-BAG-002',
  name: '가방 창 진입 시 "체력 물약" 3개가 "x" 를 붙인 한 줄로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "체력 물약" 3개 보유 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 능력줄 = defineCase({
  tcId: 'BRMO-FN-BAG-011',
  name: '가방 창 능력 줄 읽기 시 능력 줄에 레벨 1 · 골드 200 이 표시된다',
  platforms: ['android'],
  precondition: ['레벨 1 · 골드 200 상태'],
  params: null,
  expected: null,
});

const 모든줄판매 = defineCase({
  tcId: 'BRMO-FN-BAG-015',
  name: '가방 목록 줄마다 판매 버튼 읽기 시 모든 줄에 "판매 G" 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" · "체력 물약" 보유 상태'],
  elements: ['item:녹슨 단검', 'item:체력 물약'],
  params: null,
  expected: null,
});

const 하나는이름만 = defineCase({
  tcId: 'BRMO-FN-BAG-019',
  name: '가방 줄 이름 읽기 시 하나뿐인 "체력 물약" 줄이 이름만으로 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "체력 물약" 1개 · "녹슨 단검" 1개 상태'],
  elements: ['item:체력 물약', 'item:녹슨 단검'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-059',
  name: '가방 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [단검사용없음, 가방제목, 장착즉시, 묶음판매, 물약한줄, 능력줄, 모든줄판매, 하나는이름만],
});

test(procedure, async ({ game, admin, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  const 맞추고세기 = async (이름: string, 수: number): Promise<number> => {
    await GM골드(game, 1000);
    await 가방개수맞추기(game, 이름, 수);
    return 가방속개수(await GM표(game, 'bag'), 이름);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [회원]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 회원.아이디, 회원.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(단검사용없음, async () => {
    await test.step('가방 "녹슨 단검" 줄 버튼 읽기', async () => {
      await verify('가방에 "녹슨 단검" 보유 상태', await 맞추고세기('녹슨 단검', 1), 1, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('"녹슨 단검" 줄에 [사용] 버튼이 노출되지 않는다', (await 가방.줄단추들('녹슨 단검')).includes('사용'), false);
    });
  });

  await test.case(가방제목, async () => {
    await test.step('[가방] 메뉴 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 열린창모두닫기(game);
      const 가방 = await 가방창.열기(game);
      const 배치 = await game.layout('/Showcase HUD/Window 가방');
      await verify('[가방] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
      await verify('가방 창 제목이 "가방" 으로 표시된다', await 가방.제목(), '가방');
    });
  });

  await test.case(장착즉시, async () => {
    await test.step('가방 창에서 "녹슨 단검" 장착', async () => {
      await verify('가방에 "녹슨 단검" 보유 상태', await 맞추고세기('녹슨 단검', 1), 1, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞 = await 가방.줄이름들();
      await 가방.장착('녹슨 단검');
      const 뒤 = await 바뀔때까지(() => 가방.줄이름들(), 앞, 3);
      await verify('가방 목록에서 "녹슨 단검" 줄이 바로 사라져 표시된다', 뒤.filter((이름) => 이름 === '녹슨 단검').length, 0);
    });
  });

  await test.case(묶음판매, async () => {
    await test.step('"체력 물약 x3" 줄 [판매] 버튼 선택', async () => {
      await verify('가방에 "체력 물약" 3개 보유 상태', await 맞추고세기('체력 물약', 3), 3, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 앞 = (await 가방.줄글('체력 물약')).이름글;
      await 가방.판매('체력 물약');
      await verify('묶음 줄 "체력 물약" 이 1개 줄어 표시된다', await 바뀔때까지(async () => (await 가방.줄글('체력 물약')).이름글, 앞), '체력 물약 x2');
    });
  });

  await test.case(물약한줄, async () => {
    await test.step('가방 창 진입', async () => {
      await verify('가방에 "체력 물약" 3개 보유 상태', await 맞추고세기('체력 물약', 3), 3, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 줄수 = await verify('"체력 물약" 줄이 1줄 표시된다', (await 가방.줄순번들('체력 물약')).length, 1);
      const 글 = await verify('"체력 물약" 줄 이름이 "체력 물약 x3" 으로 표시된다', (await 가방.줄글('체력 물약')).이름글, '체력 물약 x3');
      await verify('"체력 물약" 3개가 "x" 를 붙인 한 줄로 표시된다', 줄수 && 글, true);
    });
  });

  await test.case(능력줄, async () => {
    await test.step('가방 창 능력 줄 읽기', async () => {
      await GM골드(game, 200);
      const 상태 = await GM상태(game);
      const 레벨 = await verify('서버 레벨이 1 로 표시된다', 상태['레벨'], '1', { blocker: true });
      const 골드 = await verify('서버 골드가 200 으로 표시된다', 상태['골드'], '200', { blocker: true });
      await verify('레벨 1 · 골드 200 상태', 레벨 && 골드, true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('능력 줄에 레벨 1 · 골드 200 이 표시된다', await 가방.능력줄글(), 'Lv.1 · 골드 200');
    });
  });

  await test.case(모든줄판매, async () => {
    await test.step('가방 목록 줄마다 판매 버튼 읽기', async () => {
      await 장착칸비우기(game, ['무기']);
      const 단검 = await verify('서버 가방에 "녹슨 단검"이 1개 표시된다', await 맞추고세기('녹슨 단검', 1), 1, { blocker: true });
      const 물약 = await verify('서버 가방에 "체력 물약"이 3개 표시된다', await 맞추고세기('체력 물약', 3), 3, { blocker: true });
      await verify('가방에 "녹슨 단검" · "체력 물약" 보유 상태', 단검 && 물약, true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 이름들 = await 가방.줄이름들();
      const 판매없는줄: string[] = [];
      for (const [순번, 이름] of 이름들.entries()) {
        const 몇째 = 이름들.slice(0, 순번).filter((x) => x === 이름).length;
        if (!(await 가방.줄단추들(이름, 몇째)).some((단추) => /^판매 \d+G$/.test(단추))) 판매없는줄.push(이름);
      }
      await verify('모든 줄에 "판매 G" 버튼이 노출된다', 판매없는줄, []);
    });
  });

  await test.case(하나는이름만, async () => {
    await test.step('가방 줄 이름 읽기', async () => {
      await 장착칸비우기(game, ['무기']);
      const 물약 = await verify('서버 가방에 "체력 물약"이 1개 표시된다', await 맞추고세기('체력 물약', 1), 1, { blocker: true });
      const 단검 = await verify('서버 가방에 "녹슨 단검"이 1개 표시된다', await 맞추고세기('녹슨 단검', 1), 1, { blocker: true });
      await verify('가방에 "체력 물약" 1개 · "녹슨 단검" 1개 상태', 물약 && 단검, true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('하나뿐인 "체력 물약" 줄이 이름만으로 표시된다', (await 가방.줄글('체력 물약')).개수, null);
    });
  });
});
