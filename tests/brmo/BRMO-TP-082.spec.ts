import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 봇켜기 } from './helpers/game-state.helper.js';
import { 가장밝은탭, 길드새로열기, } from './helpers/social.helper.js';
import { 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 바뀔때까지읽기, 새알림기다리기 } from './helpers/wait.helper.js';
import { HUD알림 } from './components/hud-window.component.js';
import { 채팅창 } from './pages/chat.page.js';

const 입력막힘 = defineCase({
  tcId: 'BRMO-FN-CHAT-008',
  name: '로비 채팅 입력 칸에 101자 입력 시 입력 칸에 100자만 들어간다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    입력글: z.string().length(101).describe('입력 칸에 넣을 글 — 101자').default(`QA8${'하나둘셋넷다섯여섯일곱'.repeat(8)}여덟아홉열하나둘셋넷`),
  }),
  expected: null,
});

const 공백만 = defineCase({
  tcId: 'BRMO-FN-CHAT-010',
  name: '로비 채팅 칸에 공백만 입력 후 [보내기] 버튼 선택 시 채팅 창에 새 줄이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 길드없이길드채팅 = defineCase({
  tcId: 'BRMO-FN-CHAT-018',
  name: '로비 길드 탭에서 채팅 보내기 시 "길드에 들어가 있지 않습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['길드 없음 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 창제목 = defineCase({
  tcId: 'BRMO-FN-CHAT-024',
  name: '로비 채팅 띠 선택 시 채팅 창 제목이 "채팅" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 파티탭밝게 = defineCase({
  tcId: 'BRMO-FN-CHAT-025',
  name: '로비 채팅 [파티] 탭 선택 시 고른 [파티] 탭이 밝게 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 알림머리 = defineCase({
  tcId: 'BRMO-FN-CHAT-012',
  name: '로비 두 번째 플레이어 봇 접속 후 알림 줄 읽기 시 알림 줄이 "[알림] " 으로 시작해 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 전체줄모양 = defineCase({
  tcId: 'BRMO-FN-CHAT-011',
  name: '로비 채팅 칸에 "QA 안녕" 입력 후 [보내기] 버튼 선택 시 채팅 줄이 "[전체] <일반 회원>: QA 안녕" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-082',
  name: '채팅 — 로비에서 차례로 해 본다 (2)',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [입력막힘, 공백만, 길드없이길드채팅, 창제목, 파티탭밝게, 알림머리, 전체줄모양],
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

  await test.case(입력막힘, async ({ params }) => {
    await test.step('채팅 입력 칸에 101자 입력', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.입력(params.입력글);
      await verify('입력 칸에 100자만 들어간다', (await 채팅.입력칸글()).length, 100);
    });
  });

  await test.case(공백만, async () => {
    await test.step('채팅 칸에 공백만 입력 후 [보내기] 버튼 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 표지 = `QA 표지 ${String(Date.now()).slice(-6)}`;
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      const 앞줄수 = (await 채팅.줄들()).length;
      await 채팅.보내기('     ');
      await 채팅.보내기(표지);
      await 채팅.줄기다리기(표지);
      const 뒤줄 = await 채팅.줄들();
      await verify('채팅 창에 새 줄이 표시되지 않는다', 뒤줄.slice(앞줄수, 뒤줄.findIndex((줄) => 줄.includes(표지))).length, 0);
    });
  });

  await test.case(길드없이길드채팅, async () => {
    await test.step('길드 탭에서 채팅 보내기', async () => {
      const 길드 = await 길드새로열기(game);
      await verify('길드 없음 상태', (await 길드.길드있음()) ? '길드 있음' : '길드 없음', '길드 없음', { blocker: true });
      await 열린창모두닫기(game);
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('길드');
      const 앞알림 = await new HUD알림(game).알림글들();
      await 채팅.보내기('QA 길드 082');
      await verify('"길드에 들어가 있지 않습니다" 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, '길드에 들어가 있지 않습니다'), '길드에 들어가 있지 않습니다');
    });
  });

  await test.case(창제목, async () => {
    await test.step('채팅 띠 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 열린창모두닫기(game);
      const 채팅 = await 채팅창.열기(game);
      await verify('채팅 창 제목이 "채팅" 으로 표시된다', await 채팅.제목(), '채팅');
    });
  });

  await test.case(파티탭밝게, async () => {
    await test.step('채팅 [파티] 탭 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      await 채팅.탭('파티');
      await verify('고른 [파티] 탭이 밝게 표시된다', await 바뀔때까지읽기(() => 가장밝은탭(채팅), (x) => x === '파티', 5), '파티');
    });
  });

  await test.case(알림머리, async () => {
    await test.step('두 번째 플레이어 봇 접속 후 알림 줄 읽기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      const 줄 = await 채팅.줄기다리기(`${둘째.아이디} 님이`);
      await verify('알림 줄이 "[알림] " 으로 시작해 표시된다', 줄.slice(0, 5), '[알림] ');
    });
  });

  await test.case(전체줄모양, async () => {
    await test.step('채팅 칸에 "QA 안녕" 입력 후 [보내기] 버튼 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      const 채팅 = await 채팅창.열기(game);
      await 채팅.탭('전체');
      await 채팅.보내기('QA 안녕');
      await verify('채팅 줄이 "[전체] <일반 회원>: QA 안녕" 으로 표시된다', await 채팅.줄기다리기('QA 안녕'), `[전체] ${일반.아이디}: QA 안녕`);
    });
  });
});
