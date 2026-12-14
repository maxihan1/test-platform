import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM골드, GM퀘스트채우기, GM퀘스트처음 } from './helpers/gm.helper.js';
import { 골드글색, 색값빨강인가 } from './helpers/entry.helper.js';
import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바, HUD알림, HUD창 } from './components/hud-window.component.js';
import { 가방창 } from './pages/bag.page.js';
import { 일일퀘스트창 } from './pages/quest.page.js';
import { 상점창 } from './pages/shop.page.js';

const 알림자리 = defineCase({
  tcId: 'BRMO-FN-WIN-007',
  name: '골드 600 상태에서 "조약돌" 구매 후 알림 자리 읽기 시 알림이 화면 위쪽 가운데에 한 줄로 노출된다',
  platforms: ['android'],
  precondition: ['골드 600 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 오류바탕 = defineCase({
  tcId: 'BRMO-FN-WIN-012',
  name: '로비 화면 로비에서 물약 사용 후 오류 알림 바탕 색 읽기 시 오류 알림 바탕이 어두운 빨강으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 오류글씨 = defineCase({
  tcId: 'BRMO-FN-WIN-013',
  name: '로비 화면 로비에서 물약 사용 후 오류 알림 글씨 색 읽기 시 오류 알림 글씨가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 골드금색 = defineCase({
  tcId: 'BRMO-FN-WIN-017',
  name: '로비 화면 상단 바 골드 글씨 색 읽기 시 골드 글씨가 금색 #FFD152 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 받음초록 = defineCase({
  tcId: 'BRMO-FN-WIN-018',
  name: '"상점에서 물건 구매" 보상 받은 상태에서 퀘스트 창 "받음" 글 색 읽기 시 "받음" 이 초록 #80F280 으로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: "받음" 이 초록 #80F280 으로 표시된다 · 화면 null)',
  precondition: ['"상점에서 물건 구매" 보상 받은 상태'],
  params: null,
  expected: null,
});

const 설명크림 = defineCase({
  tcId: 'BRMO-FN-WIN-019',
  name: '로비 화면 가방 창 설명 글 색 읽기 시 일반 글씨가 크림 #FAF0DB 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 다른메뉴 = defineCase({
  tcId: 'BRMO-FN-WIN-001',
  name: '가방 창 열림 상태에서 가방 창이 열린 채 [상점] 메뉴 선택 시 가방 창이 닫힌다',
  platforms: ['android'],
  precondition: ['가방 창 열림 상태'],
  params: null,
  expected: null,
});

const 닫기버튼 = defineCase({
  tcId: 'BRMO-FN-WIN-002',
  name: '가방 창 열림 상태에서 오른쪽 아래 [닫기] 버튼 선택 시 가방 창이 닫힌다',
  platforms: ['android'],
  precondition: ['가방 창 열림 상태'],
  params: null,
  expected: null,
});

const 바깥선택 = defineCase({
  tcId: 'BRMO-FN-WIN-003',
  name: '가방 창 열림 상태에서 창 바깥 어두운 곳 선택 시 창 바깥 선택으로 가방 창이 닫힌다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-WIN-019 가 통과하지 못해 실행되지 않음)',
  precondition: ['가방 창 열림 상태'],
  params: null,
  expected: null,
});

const 메뉴다시 = defineCase({
  tcId: 'BRMO-FN-WIN-004',
  name: '가방 창 열림 상태에서 [가방] 메뉴 버튼 다시 선택 시 메뉴 다시 선택으로 가방 창이 닫힌다',
  platforms: ['android'],
  precondition: ['가방 창 열림 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-116',
  name: '화면 공통 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [알림자리, 오류바탕, 오류글씨, 골드금색, 다른메뉴, 닫기버튼, 메뉴다시, 설명크림, 바깥선택, 받음초록],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 가방틀 = new HUD창(game, '가방');
  const 알림 = new HUD알림(game);
  const 상단바 = new HUD상단바(game);

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(퀘스트 보상 · 골드)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(알림자리, async () => {
    await test.step('채팅 칸 "/gm gold 600" 으로 골드 맞추기', async () => {
      await GM골드(game, 600);
      await 바뀔때까지읽기(async () => 알림.알림글들(), (들) => 들.length === 0, 10);
      await verify('골드 600 상태', await 상단바.골드(), 600, { blocker: true });
    });
    await test.step('"조약돌" 구매 후 알림 자리 읽기', async () => {
      const 상점 = await 상점창.열기(game);
      await 상점.구매('조약돌');
      const 원문들 = await 바뀔때까지읽기(async () => 알림.알림원문들(), (들) => 들.length > 0, 10);
      const 자리 = await 알림.알림자리();
      const 화면 = await 상단바.화면크기();
      await 상점.닫기();
      const 위쪽 = await verify('알림이 화면 위쪽 절반에 노출된다', 자리 !== null && 화면 !== null && 자리[1] + 자리[3] / 2 > 화면[1] / 2, true);
      const 가운데 = await verify('알림이 화면 가로 가운데에 걸쳐 노출된다', 자리 !== null && 화면 !== null && 자리[0] < 화면[0] / 2 && 자리[0] + 자리[2] > 화면[0] / 2, true);
      const 한줄 = await verify('알림 글이 한 줄로 노출된다', 원문들.every((글) => !글.includes('\n')), true);
      await verify('알림이 화면 위쪽 가운데에 한 줄로 노출된다', 위쪽 && 가운데 && 한줄, true);
    });
  });

  await test.case(오류바탕, async () => {
    await test.step('로비에서 물약 사용 후 오류 알림 바탕 색 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 바뀔때까지읽기(async () => 알림.알림글들(), (들) => 들.length === 0, 10);
      const 가방 = await 가방창.열기(game);
      await 가방.사용('체력 물약');
      const 색 = await 바뀔때까지읽기(async () => 알림.알림바탕색(), (값) => 값 !== null, 10);
      await 가방.닫기();
      await verify('오류 알림 바탕이 어두운 빨강으로 표시된다', 색값빨강인가(색), true);
    });
  });

  await test.case(오류글씨, async () => {
    await test.step('로비에서 물약 사용 후 오류 알림 글씨 색 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 바뀔때까지읽기(async () => 알림.알림글들(), (들) => 들.length === 0, 10);
      const 가방 = await 가방창.열기(game);
      await 가방.사용('체력 물약');
      const 글들 = await 바뀔때까지읽기(async () => 알림.알림글들(), (들) => 들.length > 0, 10);
      await 가방.닫기();
      await verify('오류 알림 글씨가 노출된다', 글들.length > 0, true);
    });
  });

  await test.case(골드금색, async () => {
    await test.step('상단 바 골드 글씨 색 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await verify('골드 글씨가 금색 #FFD152 로 표시된다', await 골드글색(game), '#FFD152');
    });
  });

  await test.case(다른메뉴, async () => {
    await test.step('가방 창 열기', async () => {
      await 가방창.열기(game);
      await verify('가방 창 열림 상태', await 가방틀.열렸나(), true, { blocker: true });
    });
    await test.step('가방 창이 열린 채 [상점] 메뉴 선택', async () => {
      await new HUD창(game, '상점').메뉴단추만누르기();
      await verify('가방 창이 닫힌다', await 바뀔때까지읽기(async () => 가방틀.열렸나(), (열림) => !열림, 5), false);
      await HUD창.모두닫기(game);
    });
  });

  await test.case(닫기버튼, async () => {
    await test.step('가방 창 진입', async () => {
      await 가방창.열기(game);
      await verify('가방 창 열림 상태', await 가방틀.열렸나(), true, { blocker: true });
    });
    await test.step('오른쪽 아래 [닫기] 버튼 선택', async () => {
      await (await 가방창.열기(game)).닫기();
      await verify('가방 창이 닫힌다', await 가방틀.열렸나(), false);
    });
  });

  await test.case(메뉴다시, async () => {
    await test.step('가방 창 한 번 더 열기', async () => {
      await 가방창.열기(game);
      await verify('가방 창 열림 상태', await 가방틀.열렸나(), true, { blocker: true });
    });
    await test.step('[가방] 메뉴 버튼 다시 선택', async () => {
      await 가방틀.메뉴단추만누르기();
      await verify('메뉴 다시 선택으로 가방 창이 닫힌다', await 바뀔때까지읽기(async () => 가방틀.열렸나(), (열림) => !열림, 5), false);
    });
  });

  await test.case(설명크림, async () => {
    await test.step('가방 창 설명 글 색 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 가방 = await 가방창.열기(game);
      const 색 = await 가방.설명글색('체력 물약');
      await 가방.닫기();
      await verify('일반 글씨가 크림 #FAF0DB 로 표시된다', 색, '#FAF0DB');
    });
  });

  await test.case(바깥선택, async () => {
    await test.step('가방 창 다시 열기', async () => {
      await 가방창.열기(game);
      await verify('가방 창 열림 상태', await 가방틀.열렸나(), true, { blocker: true });
    });
    await test.step('창 바깥 어두운 곳 선택', async () => {
      await 가방틀.바깥누르기();
      await verify('창 바깥 선택으로 가방 창이 닫힌다', await 바뀔때까지읽기(async () => 가방틀.열렸나(), (열림) => !열림, 5), false);
    });
  });

  await test.case(받음초록, async () => {
    await test.step('채팅 칸 /gm quest 로 퀘스트를 채운 뒤 "상점에서 물건 구매" 보상 받기', async () => {
      await GM퀘스트처음(game);
      await GM퀘스트채우기(game);
      const 퀘스트 = await 일일퀘스트창.열기(game);
      await 퀘스트.보상받기('상점에서 물건 구매');
      await verify('"상점에서 물건 구매" 보상 받은 상태', (await 퀘스트.줄글('상점에서 물건 구매')).받음, '받음', { blocker: true });
    });
    await test.step('퀘스트 창 "받음" 글 색 읽기', async () => {
      const 퀘스트 = await 일일퀘스트창.열기(game);
      await verify('"받음" 이 초록 #80F280 으로 표시된다', await 퀘스트.받음글색('상점에서 물건 구매'), '#80F280');
      await 퀘스트.닫기();
    });
  });
});
