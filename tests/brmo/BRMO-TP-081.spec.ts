import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 봇켜기 } from './helpers/game-state.helper.js';
import { 길드만들어두기, 글색, 채팅본문 } from './helpers/social.helper.js';
import { GM상태 } from './helpers/gm.helper.js';
import { 다시켜고로그인화면, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 채팅창 } from './pages/chat.page.js';

const 탭표시 = defineCase({
  tcId: 'BRMO-FN-CHAT-001',
  name: '로비 채팅 창 진입 시 채팅 탭이 "전체" · "파티" · "길드" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 접속알림 = defineCase({
  tcId: 'BRMO-FN-CHAT-002',
  name: '로비 두 번째 플레이어 봇 접속 후 채팅 창 진입 시 접속 알림이 시스템 줄로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 전체색 = defineCase({
  tcId: 'BRMO-FN-CHAT-013',
  name: '로비 전체 채팅 보낸 뒤 줄 색 읽기 시 전체 채팅 색이 #F2ECE0 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 길드색 = defineCase({
  tcId: 'BRMO-FN-CHAT-015',
  name: '로비 길드 채팅 보낸 뒤 줄 색 읽기 시 길드 채팅 색이 #9BE37B 로 표시된다',
  platforms: ['android'],
  precondition: ['길드 있음 상태'],
  elements: ['state:길드=있음'],
  params: null,
  expected: null,
});

const 알림색 = defineCase({
  tcId: 'BRMO-FN-CHAT-016',
  name: '로비 알림 줄 색 읽기 시 알림 줄 색이 #FFD152 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 다시접속 = defineCase({
  tcId: 'BRMO-FN-CHAT-020',
  name: '로비 게임을 다시 켜 다시 접속 후 채팅 창 진입 시 지난 채팅이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['채팅 1줄 보낸 상태'],
  techniques: ['상태 전이'],
  params: null,
  expected: null,
});

const 입력안내 = defineCase({
  tcId: 'BRMO-FN-CHAT-027',
  name: '로비 채팅 입력 칸 안내 글 읽기 시 입력 칸 안내 글이 "메시지 입력 (100자)" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 입력칸비움 = defineCase({
  tcId: 'BRMO-FN-CHAT-029',
  name: '로비 "QA 안녕" 보낸 뒤 입력 칸 읽기 시 입력 칸이 빈 칸으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 백자 = defineCase({
  tcId: 'BRMO-FN-CHAT-006',
  name: '로비 채팅 칸에 100자 입력 후 [보내기] 버튼 선택 시 채팅 창에 보낸 100자가 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  techniques: ['경계값 분석'],
  params: z.object({
    채팅글: z.string().length(100).describe('보낼 채팅 — 100자 · 앞뒤 공백 없이').default(`QA6${'가나다라마바사아자차'.repeat(9)}카타파하거너두`),
  }),
  expected: null,
});

const 백일자 = defineCase({
  tcId: 'BRMO-FN-CHAT-007',
  name: '로비 채팅 칸에 101자 입력 후 [보내기] 버튼 선택 시 채팅 창에 100자까지만 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  techniques: ['경계값 분석'],
  params: z.object({
    채팅글: z.string().length(101).describe('보낼 채팅 — 101자 · 앞뒤 공백 없이').default(`QA7${'하나둘셋넷다섯여섯일곱'.repeat(8)}여덟아홉열하나둘셋넷`),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-081',
  name: '채팅 — 로비에서 차례로 해 본다 (1)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [탭표시, 접속알림, 전체색, 길드색, 알림색, 다시접속, 입력안내, 입력칸비움, 백자, 백일자],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(탭표시, async () => {
    await test.step('채팅 창 진입', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await verify('채팅 탭이 "전체" · "파티" · "길드" 로 표시된다', (await 채팅.탭글들()).join(' · '), '전체 · 파티 · 길드');
    });
  });

  await test.case(접속알림, async () => {
    await test.step('두 번째 플레이어 봇 접속 후 채팅 창 진입', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      const 줄 = await 채팅.줄기다리기(`${둘째.아이디} 님이`);
      await verify('접속 알림이 시스템 줄로 표시된다', 줄, `[알림] ${둘째.아이디}`);
    });
  });

  await test.case(전체색, async () => {
    await test.step('전체 채팅 보낸 뒤 줄 색 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      await 채팅.보내기('QA 전체 081');
      await 채팅.줄기다리기('QA 전체 081');
      const 원문 = (await 채팅.줄원문들()).find((줄) => 줄.includes('QA 전체 081'));
      await verify('전체 채팅 색이 #F2ECE0 으로 표시된다', 글색(원문), '#F2ECE0');
    });
  });

  await test.case(길드색, async () => {
    await test.step('길드 채팅 보낸 뒤 줄 색 읽기', async () => {
      const 길드 = await 길드만들어두기(game, `QA81-${String(Date.now()).slice(-6)}`);
      await verify('길드 있음 상태', (await 길드.길드있음()) ? '길드 있음' : '길드 없음', '길드 있음', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('길드');
      await 채팅.보내기('QA 길드 081');
      await 채팅.줄기다리기('QA 길드 081');
      const 원문 = (await 채팅.줄원문들()).find((줄) => 줄.includes('QA 길드 081'));
      await verify('길드 채팅 색이 #9BE37B 로 표시된다', 글색(원문), '#9BE37B');
    });
  });

  await test.case(알림색, async () => {
    await test.step('알림 줄 색 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await GM상태(game);
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      const 줄 = await 채팅.줄기다리기('[알림]');
      const 원문 = (await 채팅.줄원문들()).find((x) => x.includes(줄.slice(-10)));
      await verify('알림 줄 색이 #FFD152 로 표시된다', 글색(원문), '#FFD152');
    });
  });

  await test.case(다시접속, async () => {
    await test.step('게임을 다시 켜 다시 접속 후 채팅 창 진입', async () => {
      const 보낸글 = `QA 지난 ${String(Date.now()).slice(-6)}`;
      const 앞채팅 = await 채팅창.열기(game);
      await 앞채팅.탭('전체');
      await 앞채팅.보내기(보낸글);
      await 앞채팅.줄기다리기(보낸글);
      await verify('채팅 1줄 보낸 상태', (await 앞채팅.줄들()).filter((줄) => 줄.includes(보낸글)).length, 1, { blocker: true });
      await 다시켜고로그인화면(game);
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      const 채팅 = await 채팅창.열기(game);
      await verify('지난 채팅이 노출되지 않는다', (await 채팅.줄들()).filter((줄) => 줄.includes(보낸글)).length, 0);
    });
  });

  await test.case(입력안내, async () => {
    await test.step('채팅 입력 칸 안내 글 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await verify('입력 칸 안내 글이 "메시지 입력 (100자)" 로 표시된다', await 채팅.입력칸안내글(), '메시지 입력 (100자)');
    });
  });

  await test.case(입력칸비움, async () => {
    await test.step('"QA 안녕" 보낸 뒤 입력 칸 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      await 채팅.보내기('QA 안녕');
      await 채팅.줄기다리기('QA 안녕');
      await verify('입력 칸이 빈 칸으로 표시된다', await 채팅.입력칸글(), '');
    });
  });

  await test.case(백자, async ({ params }) => {
    await test.step('채팅 칸에 100자 입력 후 [보내기] 버튼 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      await 채팅.보내기(params.채팅글);
      const 줄 = await 채팅.줄기다리기(params.채팅글.slice(0, 20));
      await verify('채팅 창에 보낸 100자가 그대로 표시된다', 채팅본문(줄), params.채팅글);
    });
  });

  await test.case(백일자, async ({ params }) => {
    await test.step('채팅 칸에 101자 입력 후 [보내기] 버튼 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      await 채팅.보내기(params.채팅글);
      const 줄 = await 채팅.줄기다리기(params.채팅글.slice(0, 20));
      await verify('채팅 창에 100자까지만 표시된다', 채팅본문(줄), params.채팅글.slice(0, 100));
    });
  });
});
