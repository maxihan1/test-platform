import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM읽기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 색16진, 태그색 } from './helpers/read.helper.js';
import { 로그인하기, 로비로, 메인메뉴로 } from './helpers/scene.helper.js';
import { type 채팅줄, 채팅창 } from './pages/chat.page.js';

const 메시지 = (글: string): string => 글.slice(글.indexOf(': ') + 2);
const 글색 = async (창: 채팅창, 줄: 채팅줄): Promise<string> => 태그색(줄.원문) ?? 색16진(await 창.줄글자색(줄));

const 전체색 = defineCase({
  tcId: 'BRMO-FN-CHAT-013',
  name: '[채팅] 창 전체 채팅 줄 색 영역 진입 시 전체 채팅 글이 밝은 베이지(#F2ECE0)로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 전체 채팅 1줄 보낸 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 공백 = defineCase({
  tcId: 'BRMO-FN-CHAT-010',
  name: '[채팅] 창 입력칸에 공백 3자 입력 후 [보내기] 선택 시 채팅 창에 새 줄이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 창 노출 상태'],
  params: null,
  expected: null,
});

const 백자 = defineCase({
  tcId: 'BRMO-FN-CHAT-006',
  name: '[채팅] 창 100자 글 입력 후 [보내기] 선택 시 채팅 창에 100자 글이 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 창 노출 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    글: z.string().length(100).describe('보낼 글 — 공백 없는 100자').default('A'.repeat(100)),
  }),
  expected: null,
});

const 백일자 = defineCase({
  tcId: 'BRMO-FN-CHAT-007',
  name: '[채팅] 창 101자 글 입력 후 [보내기] 선택 시 채팅 창에 앞 100자만 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 창 노출 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    글: z
      .string()
      .length(101)
      .describe('보낼 글 — 공백 없는 101자')
      .default(`${'B'.repeat(100)}C`),
  }),
  expected: null,
});

const 입력제한 = defineCase({
  tcId: 'BRMO-FN-CHAT-008',
  name: '[채팅] 창 입력칸에 101자 입력 시 입력칸에 100자까지만 입력된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 창 노출 상태'],
  params: z.object({
    글: z.string().length(101).describe('넣을 글 — 공백 없는 101자').default('D'.repeat(101)),
  }),
  expected: null,
});

const 전체탭 = defineCase({
  tcId: 'BRMO-FN-CHAT-021',
  name: '[채팅] 창 [전체] 탭 선택 시 전체 채팅 줄과 알림 줄이 모두 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 전체 · 시스템 줄이 있는 상태'],
  params: null,
  expected: null,
});

const 삼십줄 = defineCase({
  tcId: 'BRMO-FN-CHAT-019',
  name: '[채팅] 창 31줄 보내기 시 채팅 창에 최근 30줄이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 창 [전체] 탭 상태'],
  params: null,
  expected: null,
});

const 지난대화없음 = defineCase({
  tcId: 'BRMO-FN-CHAT-020',
  name: '로비 화면 메인 메뉴로 나간 뒤 다시 로그인해 채팅 창 진입 시 지난 대화가 표시되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 전체 채팅 보낸 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-074',
  name: '로비 채팅 창에서 공백 · 100자 · 101자 글을 넣어 보내고 30줄 넘게 보낸 뒤 다시 접속해 지난 대화를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [전체색, 공백, 백자, 백일자, 입력제한, 전체탭, 삼십줄, 지난대화없음],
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

  await test.case(전체색, async () => {
    await test.step('전체 채팅 1줄 보내기', async () => {
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('전체');
      await 창.글보내기('QA 베이지');
      await verify('채팅 창에 "QA 베이지" 줄이 표시된다', (await 창.줄기다리기('QA 베이지')) !== null, true, { blocker: true });
    });
    await test.step('전체 채팅 줄 색 영역 진입', async () => {
      const 창 = await 채팅창.열기(game);
      const 줄 = await 창.줄기다리기('QA 베이지');
      await verify('전체 채팅 글이 밝은 베이지(#F2ECE0)로 표시된다', 줄 === null ? null : await 글색(창, 줄), '#F2ECE0');
    });
  });

  await test.case(공백, async () => {
    await test.step('입력칸에 공백 3자 입력 후 [보내기] 선택', async () => {
      const 창 = await 채팅창.열기(game);
      await verify('[채팅] 창이 열린 채 표시된다', await 채팅창.열렸나(game), true, { blocker: true });
      const 앞 = await 창.줄수();
      await 창.글보내기('   ');
      await verify('채팅 창에 새 줄이 표시되지 않는다', await 창.줄수기다리기(앞, 3_000), 앞);
    });
  });

  await test.case(백자, async ({ params: 입력 }) => {
    await test.step('100자 글 입력 후 [보내기] 선택', async () => {
      const 창 = await 채팅창.열기(game);
      await verify('[채팅] 창이 열린 채 표시된다', await 채팅창.열렸나(game), true, { blocker: true });
      await 창.글보내기(입력.글);
      const 줄 = await 창.줄기다리기(입력.글);
      await verify('채팅 창에 100자 글이 그대로 표시된다', 메시지(줄?.글 ?? ''), 입력.글);
    });
  });

  await test.case(백일자, async ({ params: 입력 }) => {
    await test.step('101자 글 입력 후 [보내기] 선택', async () => {
      const 창 = await 채팅창.열기(game);
      await verify('[채팅] 창이 열린 채 표시된다', await 채팅창.열렸나(game), true, { blocker: true });
      await 창.글보내기(입력.글);
      const 줄 = await 창.줄기다리기(입력.글.slice(0, 100));
      await verify('채팅 창에 앞 100자만 표시된다', 메시지(줄?.글 ?? ''), 입력.글.slice(0, 100));
    });
  });

  await test.case(입력제한, async ({ params: 입력 }) => {
    await test.step('입력칸에 101자 입력', async () => {
      const 창 = await 채팅창.열기(game);
      await verify('[채팅] 창이 열린 채 표시된다', await 채팅창.열렸나(game), true, { blocker: true });
      await 창.글넣기(입력.글);
      await verify('입력칸에 100자까지만 입력된다', (await 창.입력칸글()).length, 100);
      await 창.보내기();
    });
  });

  await test.case(전체탭, async () => {
    await test.step('GM stat 명령으로 알림 줄 만들기', async () => {
      await GM읽기(game, 'stat');
      const 창 = await 채팅창.열기(game);
      const 줄들 = await 창.줄들();
      await verify(
        '채팅 창에 "[알림]" 줄이 있는 채 표시된다',
        줄들.some((줄) => 줄.글.startsWith('[알림]')),
        true,
        { blocker: true },
      );
    });
    await test.step('[전체] 탭 선택', async () => {
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('전체');
      const 줄들 = await 창.줄들();
      const 전체 = await verify(
        '전체 채팅 줄이 표시된다',
        줄들.some((줄) => 줄.글.startsWith('[전체]')),
        true,
      );
      const 알림 = await verify(
        '알림 줄이 표시된다',
        줄들.some((줄) => 줄.글.startsWith('[알림]')),
        true,
      );
      await verify('전체 채팅 줄과 알림 줄이 모두 표시된다', 전체 && 알림, true);
    });
  });

  await test.case(삼십줄, async () => {
    await test.step('31줄 보내기', async () => {
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('전체');
      await verify('[채팅] 창이 열린 채 표시된다', await 채팅창.열렸나(game), true, { blocker: true });
      for (let 번 = 1; 번 <= 31; 번 += 1) {
        await 창.글보내기(`QA 줄 ${String(번)}`);
        await 창.줄기다리기(`QA 줄 ${String(번)}`);
      }
      const 줄들 = await 창.줄들();
      const 수 = await verify('채팅 창에 30줄이 표시된다', 줄들.length, 30);
      const 마지막 = await verify('마지막 줄에 "QA 줄 31" 이 표시된다', 메시지(줄들[줄들.length - 1]?.글 ?? ''), 'QA 줄 31');
      const 첫줄 = await verify(
        '가장 오래된 "QA 줄 1" 이 노출되지 않는다',
        줄들.some((줄) => 메시지(줄.글) === 'QA 줄 1'),
        false,
      );
      await verify('채팅 창에 최근 30줄이 표시된다', 수 && 마지막 && 첫줄, true);
    });
  });

  await test.case(지난대화없음, async () => {
    await test.step('메인 메뉴로 나간 뒤 다시 로그인해 채팅 창 진입', async () => {
      const 앞창 = await 채팅창.열기(game);
      await verify(
        '채팅 창에 보낸 "QA 줄" 이 있는 채 표시된다',
        (await 앞창.줄들()).some((줄) => 줄.글.includes('QA 줄')),
        true,
        { blocker: true },
      );
      await 메인메뉴로(game);
      await 로그인하기(game, 아이디, 비밀번호);
      await 로비로(game, admin);
      const 창 = await 채팅창.열기(game);
      const 남은줄 = (await 창.줄들()).filter((줄) => 줄.글.includes('QA ')).map((줄) => 줄.글);
      await verify('지난 대화가 표시되지 않는다', 남은줄.join(', '), '');
    });
  });
});
