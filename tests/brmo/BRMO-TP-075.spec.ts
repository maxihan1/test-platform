import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 계정, 봇기록, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 색16진, 태그색 } from './helpers/read.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { type 채팅줄, 채팅창 } from './pages/chat.page.js';
import { 친구파티창 } from './pages/friend.page.js';
import { 길드창 } from './pages/guild.page.js';

const 메시지 = (글: string): string => 글.slice(글.indexOf(': ') + 2);
const 글색 = async (창: 채팅창, 줄: 채팅줄): Promise<string> => 태그색(줄.원문) ?? 색16진(await 창.줄글자색(줄));

const 접속알림 = defineCase({
  tcId: 'BRMO-FN-CHAT-002',
  name: '[채팅] 창 노출 중 두 번째 플레이어 봇 접속 시 접속 알림이 "시스템" 줄로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 채팅 창 노출 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 알림머리 = defineCase({
  tcId: 'BRMO-FN-CHAT-012',
  name: '[채팅] 창 알림 줄 진입 시 알림 줄이 "[알림] " 으로 시작해 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 접속 알림 받은 상태'],
  params: null,
  expected: null,
});

const 알림색 = defineCase({
  tcId: 'BRMO-FN-CHAT-016',
  name: '[채팅] 창 알림 줄 색 영역 진입 시 알림 줄 글이 금색(#FFD152)으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 접속 알림 받은 상태'],
  params: null,
  expected: null,
});

const 봇이받음 = defineCase({
  tcId: 'BRMO-FN-CHAT-003',
  name: '[채팅] 창 [전체] 탭에서 "QA 모두" 보내기 시 봇이 받은 채팅에 "QA 모두" 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 접속 상태'],
  params: z.object({
    보낼글: z.string().min(1).max(100).describe('보낼 채팅 글 — 공백만이 아닌 100자 이하').default('QA 모두'),
  }),
  expected: null,
});

const 봇긴글 = defineCase({
  tcId: 'BRMO-FN-CHAT-009',
  name: '로비 화면 봇에게 101자 전체 채팅 보내기 시키기 시 채팅 창에 봇 글이 100자로 잘려 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 접속 상태'],
  params: z.object({
    봇글: z
      .string()
      .length(101)
      .describe('봇이 보낼 글 — 공백 없는 101자')
      .default(`${'F'.repeat(100)}G`),
  }),
  expected: null,
});

const 파티없음 = defineCase({
  tcId: 'BRMO-FN-CHAT-017',
  name: '[채팅] 창 [파티] 탭에서 글 보내기 시 "파티에 들어가 있지 않습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 파티 없음 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 길드없음 = defineCase({
  tcId: 'BRMO-FN-CHAT-018',
  name: '[채팅] 창 [길드] 탭에서 글 보내기 시 "길드에 들어가 있지 않습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-075',
  name: '두 번째 플레이어 봇과 함께 접속해 전체 채팅을 주고받고 접속 알림 줄과 파티 · 길드 없이 보낸 오류를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [접속알림, 알림머리, 알림색, 봇이받음, 봇긴글, 파티없음, 길드없음],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);

  await test.cleanup('켜 둔 봇 끄기', async () => {
    await 봇모두끄기(admin);
  });

  const 봇 = 계정('두 번째 플레이어').아이디;
  const 알림줄찾기 = async (창: 채팅창): Promise<채팅줄 | undefined> => {
    const 줄들 = await 창.줄들();
    return 줄들.find((줄) => 줄.글.includes(봇) && !줄.글.startsWith('[전체]')) ?? 줄들.find((줄) => !줄.글.startsWith('[전체]'));
  };

  await test.step('봇 없이 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 봇모두끄기(admin);
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(접속알림, async () => {
    await test.step('두 번째 플레이어 봇 접속', async () => {
      const 창 = await 채팅창.열기(game);
      await verify('[채팅] 창이 열린 채 표시된다', await 채팅창.열렸나(game), true, { blocker: true });
      const 앞 = await 창.줄수();
      await 봇켜기(admin, '두 번째 플레이어');
      await 창.줄수기다리기(앞, 15_000);
      const 새줄 = (await 창.줄들()).slice(앞);
      await verify(
        '접속 알림이 "시스템" 줄로 표시된다',
        새줄.some((줄) => 줄.글.startsWith('[알림]')),
        true,
      );
    });
  });

  await test.case(알림머리, async () => {
    await test.step('채팅 창 알림 줄 진입', async () => {
      const 창 = await 채팅창.열기(game);
      const 줄 = await 알림줄찾기(창);
      await verify('채팅 창에 봇 접속 알림 줄이 있는 채 표시된다', 줄 !== undefined, true, { blocker: true });
      await verify('알림 줄이 "[알림] " 으로 시작해 표시된다', (줄?.글 ?? '').startsWith('[알림] '), true);
    });
  });

  await test.case(알림색, async () => {
    await test.step('알림 줄 색 영역 진입', async () => {
      const 창 = await 채팅창.열기(game);
      const 줄 = await 알림줄찾기(창);
      await verify('채팅 창에 봇 접속 알림 줄이 있는 채 표시된다', 줄 !== undefined, true, { blocker: true });
      await verify('알림 줄 글이 금색(#FFD152)으로 표시된다', 줄 === undefined ? null : await 글색(창, 줄), '#FFD152');
    });
  });

  await test.case(봇이받음, async ({ params: 입력 }) => {
    await test.step('[전체] 탭에서 "QA 모두" 보내기', async () => {
      await verify(
        '두 번째 플레이어 봇이 접속한 채 표시된다',
        (await 서버상태(admin)).players.some((p) => p.user === 봇),
        true,
        { blocker: true },
      );
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('전체');
      const 앞 = (await 봇기록(admin, 봇)).length;
      await 창.글보내기(입력.보낼글);
      const 받음 = JSON.stringify((await 봇기록기다리기(admin, 봇, 입력.보낼글, 앞)).data).includes(입력.보낼글);
      await verify('봇이 받은 채팅에 "QA 모두" 가 표시된다', 받음, true);
    });
  });

  await test.case(봇긴글, async ({ params: 입력 }) => {
    await test.step('봇에게 101자 전체 채팅 보내기 시키기', async () => {
      await verify(
        '두 번째 플레이어 봇이 접속한 채 표시된다',
        (await 서버상태(admin)).players.some((p) => p.user === 봇),
        true,
        { blocker: true },
      );
      const 창 = await 채팅창.열기(game);
      await 봇시키기(admin, 봇, `say:${입력.봇글}`);
      const 줄 = await 창.줄기다리기(입력.봇글.slice(0, 100), 15_000);
      await verify('채팅 창에 봇 글이 100자로 잘려 표시된다', 메시지(줄?.글 ?? ''), 입력.봇글.slice(0, 100));
    });
  });

  await test.case(파티없음, async () => {
    await test.step('[파티] 탭에서 글 보내기', async () => {
      const 친구 = await 친구파티창.열기(game);
      await verify('[친구 · 파티] 창에 [파티 나가기] 버튼이 없는 채 표시된다', await 친구.파티나가기있나(), false, { blocker: true });
      await 친구.닫기();
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('파티');
      await 창.글보내기('QA 파티 없음');
      await verify('"파티에 들어가 있지 않습니다" 오류 알림이 노출된다', (await hud.알림기다리기('파티에 들어가 있지 않습니다')) !== null, true);
    });
  });

  await test.case(길드없음, async () => {
    await test.step('[길드] 탭에서 글 보내기', async () => {
      const 길드 = await 길드창.열기(game);
      await verify('[길드] 창에 길드 이름 입력칸이 있는 채 표시된다', await 길드.이름칸있나(), true, { blocker: true });
      await 길드.닫기();
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('길드');
      await 창.글보내기('QA 길드 없음');
      await verify('"길드에 들어가 있지 않습니다" 오류 알림이 노출된다', (await hud.알림기다리기('길드에 들어가 있지 않습니다')) !== null, true);
    });
  });
});
