import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가방개수맞추기, 가방속개수, 우편함열고기다리기, 장착칸비우기, 장착해두기 } from './helpers/items.helper.js';
import { 바뀔때까지 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 우편지급, 제목으로지급찾기 } from './helpers/game-state.helper.js';
import { GM골드, GM상태, GM표 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 가방창 } from './pages/bag.page.js';

const 스무개받기 = defineCase({
  tcId: 'BRMO-FN-BAG-001',
  name: '우편 [받기] 버튼 선택 후 가방 창 진입 시 가방에 받은 아이템 20개가 모두 표시된다',
  platforms: ['android'],
  precondition: ['아이템 20개 첨부 우편 1통 상태'],
  elements: ['item:가죽 갑옷'],
  params: z.object({
    loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 단검두줄 = defineCase({
  tcId: 'BRMO-FN-BAG-003',
  name: '가방 창 진입 후 "녹슨 단검" 줄 수 읽기 시 "녹슨 단검" 줄이 2줄 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "녹슨 단검" 2개 보유 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 장착은목록밖 = defineCase({
  tcId: 'BRMO-FN-BAG-004',
  name: '가방 창 목록 읽기 시 가방 목록에 "녹슨 단검"이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['"녹슨 단검" 장착 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 장착은왼쪽칸 = defineCase({
  tcId: 'BRMO-FN-BAG-005',
  name: '가방 창 왼쪽 장착 칸 읽기 시 왼쪽 무기 칸에 "녹슨 단검"이 표시된다',
  platforms: ['android'],
  precondition: ['"녹슨 단검" 장착 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 장착중칸 = defineCase({
  tcId: 'BRMO-FN-BAG-008',
  name: '가방 창 장착 중 칸 머리 읽기 시 "장착 중" 에 "무기" · "갑옷" · "장신구" 칸 셋이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 빈칸 = defineCase({
  tcId: 'BRMO-FN-BAG-009',
  name: '가방 창 빈 장착 칸 읽기 시 빈 장착 칸에 "비어 있음" 이 표시된다',
  platforms: ['android'],
  precondition: ['장비 장착 없음 상태'],
  params: null,
  expected: null,
});

const 무기칸 = defineCase({
  tcId: 'BRMO-FN-BAG-010',
  name: '가방 창 무기 칸 읽기 시 무기 칸에 "녹슨 단검" · 설명 · [해제] 가 표시된다',
  platforms: ['android'],
  precondition: ['"녹슨 단검" 장착 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 물약줄 = defineCase({
  tcId: 'BRMO-FN-BAG-012',
  name: '가방 목록 줄 읽기 시 "체력 물약" 줄에 이름과 설명이 표시된다',
  platforms: ['android'],
  precondition: ['가방에 "체력 물약" 보유 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 물약장착없음 = defineCase({
  tcId: 'BRMO-FN-BAG-013',
  name: '가방 "체력 물약" 줄 버튼 읽기 시 "체력 물약" 줄에 [장착] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['가방에 "체력 물약" 보유 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-058',
  name: '가방 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [스무개받기, 단검두줄, 장착은목록밖, 장착은왼쪽칸, 장착중칸, 빈칸, 무기칸, 물약줄, 물약장착없음],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');

  const 단검만장착 = async (): Promise<string> => {
    await GM골드(game, 1000);
    await 장착해두기(game, '녹슨 단검', '무기');
    await 가방개수맞추기(game, '녹슨 단검', 0);
    return (await (await 가방창.열기(game)).장착칸('무기')).이름;
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(스무개받기, async () => {
    await test.step('우편 [받기] 버튼 선택 후 가방 창 진입', async () => {
      await 가방개수맞추기(game, '가죽 갑옷', 0);
      await 우편지급(admin, 둘째.아이디, 'QA058 스무 개', [{ itemName: '가죽 갑옷', quantity: 20 }]);
      await verify('아이템 20개 첨부 우편 1통 상태', (await 제목으로지급찾기(admin, 'QA058 스무 개')).mails[0]?.status, 'SENT', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA058 스무 개');
      const 앞 = (await 우편함.줄글('QA058 스무 개')).첨부;
      await 우편함.받기('QA058 스무 개');
      await 바뀔때까지(async () => (await 우편함.줄글('QA058 스무 개')).첨부, 앞);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 받은 아이템 20개가 모두 표시된다', (await 가방.줄순번들('가죽 갑옷')).length, 20);
    });
  });

  await test.case(단검두줄, async () => {
    await test.step('가방 창 진입 후 "녹슨 단검" 줄 수 읽기', async () => {
      await GM골드(game, 1000);
      await 장착칸비우기(game, ['무기']);
      await 가방개수맞추기(game, '녹슨 단검', 2);
      await verify('가방에 "녹슨 단검" 2개 보유 상태', 가방속개수(await GM표(game, 'bag'), '녹슨 단검'), 2, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('"녹슨 단검" 줄이 2줄 표시된다', (await 가방.줄순번들('녹슨 단검')).length, 2);
    });
  });

  await test.case(장착은목록밖, async () => {
    await test.step('가방 창 목록 읽기', async () => {
      await verify('"녹슨 단검" 장착 상태', await 단검만장착(), '녹슨 단검', { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('가방 목록에 "녹슨 단검"이 노출되지 않는다', (await 가방.줄이름들()).includes('녹슨 단검'), false);
    });
  });

  await test.case(장착은왼쪽칸, async () => {
    await test.step('가방 창 왼쪽 장착 칸 읽기', async () => {
      await 단검만장착();
      await verify('"녹슨 단검" 장착 상태', (await GM상태(game))['공격배율'], '1.05', { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('왼쪽 무기 칸에 "녹슨 단검"이 표시된다', (await 가방.장착칸('무기')).이름, '녹슨 단검');
    });
  });

  await test.case(장착중칸, async () => {
    await test.step('가방 창 장착 중 칸 머리 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 머리 = await verify('"장착 중" 머리글이 표시된다', await 가방.장착중머리글(), '장착 중');
      const 칸들 = await verify('장착 칸 머리가 "무기" · "갑옷" · "장신구" 로 표시된다', await 가방.장착칸머리들(), ['무기', '갑옷', '장신구']);
      await verify('"장착 중" 에 "무기" · "갑옷" · "장신구" 칸 셋이 표시된다', 머리 && 칸들, true);
    });
  });

  await test.case(빈칸, async () => {
    await test.step('가방 창 빈 장착 칸 읽기', async () => {
      await 장착칸비우기(game);
      const 가방 = await 가방창.열기(game);
      const 해제단추 = [...(await 가방.장착칸('무기')).단추들, ...(await 가방.장착칸('갑옷')).단추들, ...(await 가방.장착칸('장신구')).단추들].filter((x) => x === '해제').length;
      await verify('장비 장착 없음 상태', 해제단추, 0, { blocker: true });
      const 무기 = await verify('무기 칸에 "비어 있음" 이 표시된다', (await 가방.장착칸('무기')).이름, '비어 있음');
      const 갑옷 = await verify('갑옷 칸에 "비어 있음" 이 표시된다', (await 가방.장착칸('갑옷')).이름, '비어 있음');
      const 장신구 = await verify('장신구 칸에 "비어 있음" 이 표시된다', (await 가방.장착칸('장신구')).이름, '비어 있음');
      await verify('빈 장착 칸에 "비어 있음" 이 표시된다', 무기 && 갑옷 && 장신구, true);
    });
  });

  await test.case(무기칸, async () => {
    await test.step('가방 창 무기 칸 읽기', async () => {
      await verify('"녹슨 단검" 장착 상태', await 단검만장착(), '녹슨 단검', { blocker: true });
      const 칸 = await (await 가방창.열기(game)).장착칸('무기');
      const 이름 = await verify('무기 칸 이름이 "녹슨 단검" 으로 표시된다', 칸.이름, '녹슨 단검');
      const 설명 = await verify('무기 칸 설명이 "공격력 +5%" 로 표시된다', 칸.설명, '공격력 +5%');
      const 해제 = await verify('무기 칸에 [해제] 버튼이 노출된다', 칸.단추들.includes('해제'), true);
      await verify('무기 칸에 "녹슨 단검" · 설명 · [해제] 가 표시된다', 이름 && 설명 && 해제, true);
    });
  });

  await test.case(물약줄, async () => {
    await test.step('가방 목록 줄 읽기', async () => {
      await GM골드(game, 1000);
      await 가방개수맞추기(game, '체력 물약', 3);
      await verify('가방에 "체력 물약" 보유 상태', 가방속개수(await GM표(game, 'bag'), '체력 물약') > 0, true, { blocker: true });
      const 줄 = await (await 가방창.열기(game)).줄글('체력 물약');
      const 이름 = await verify('"체력 물약" 줄 이름이 "체력 물약" 으로 표시된다', 줄.이름, '체력 물약');
      const 설명 = await verify('"체력 물약" 줄 설명이 "체력 50% 회복 · 던전에서 사용" 으로 표시된다', 줄.설명, '체력 50% 회복 · 던전에서 사용');
      await verify('"체력 물약" 줄에 이름과 설명이 표시된다', 이름 && 설명, true);
    });
  });

  await test.case(물약장착없음, async () => {
    await test.step('가방 "체력 물약" 줄 버튼 읽기', async () => {
      await GM골드(game, 1000);
      await 가방개수맞추기(game, '체력 물약', 3);
      await verify('가방에 "체력 물약" 보유 상태', 가방속개수(await GM표(game, 'bag'), '체력 물약') > 0, true, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await verify('"체력 물약" 줄에 [장착] 버튼이 노출되지 않는다', (await 가방.줄단추들('체력 물약')).includes('장착'), false);
    });
  });
});
