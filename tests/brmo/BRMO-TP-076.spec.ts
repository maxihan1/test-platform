import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇기록, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 캐릭터정보 } from './helpers/game-state.helper.js';
import { 색16진, 태그색 } from './helpers/read.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { type 채팅줄, 채팅창 } from './pages/chat.page.js';
import { 친구파티창 } from './pages/friend.page.js';
import { 초대창 } from './pages/invite.page.js';

const 글색 = async (창: 채팅창, 줄: 채팅줄): Promise<string> => 태그색(줄.원문) ?? 색16진(await 창.줄글자색(줄));

const 파티보내기 = defineCase({
  tcId: 'BRMO-FN-CHAT-004',
  name: '[채팅] 창 [파티] 탭에서 "QA 파티" 보내기 시 봇이 받은 파티 채팅에 "QA 파티" 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 파티 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    보낼글: z.string().min(1).max(100).describe('보낼 파티 채팅 글 — 공백만이 아닌 100자 이하').default('QA 파티'),
  }),
  expected: null,
});

const 파티색 = defineCase({
  tcId: 'BRMO-FN-CHAT-014',
  name: '로비 화면 봇에게 파티 채팅 보내기 시키기 시 파티 채팅 글이 하늘색(#7FD7FF)으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 파티 상태'],
  params: null,
  expected: null,
});

const 파티탭 = defineCase({
  tcId: 'BRMO-FN-CHAT-022',
  name: '[채팅] 창 [파티] 탭 선택 시 파티 채팅 줄과 알림 줄만 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 전체 · 파티 채팅 받은 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-076',
  name: '두 번째 플레이어 봇과 파티를 맺어 파티 채팅을 주고받고 [파티] 탭을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [파티보내기, 파티색, 파티탭],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  let 봇 = '';

  await test.cleanup('켜 둔 봇 끄기 — 봇이 나가면 파티도 풀린다', async () => {
    await 봇모두끄기(admin);
  });

  const 파티인가 = async (): Promise<boolean> => {
    const 창 = await 친구파티창.열기(game);
    const 있음 = await 창.파티나가기있나();
    await 창.닫기();
    return 있음;
  };

  await test.step('일반 회원 로그인 후 두 번째 플레이어 봇의 파티 초대 수락', async () => {
    await 봇모두끄기(admin);
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
    봇 = await 봇켜기(admin, '두 번째 플레이어');
    const 내이름 = (await 캐릭터정보(admin, '일반 회원')).name;
    await 봇시키기(admin, 봇, `party_invite:${내이름}`);
    const 초대 = await 초대창.뜰때까지(game, '파티 초대');
    await 초대.수락();
    await 초대.닫힐때까지();
  });

  await test.case(파티보내기, async ({ params: 입력 }) => {
    await test.step('[파티] 탭에서 "QA 파티" 보내기', async () => {
      await verify('[친구 · 파티] 창에 [파티 나가기] 버튼이 표시된다', await 파티인가(), true, { blocker: true });
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('파티');
      const 앞 = (await 봇기록(admin, 봇)).length;
      await 창.글보내기(입력.보낼글);
      const 받음 = JSON.stringify((await 봇기록기다리기(admin, 봇, 입력.보낼글, 앞)).data).includes(입력.보낼글);
      await verify('봇이 받은 파티 채팅에 "QA 파티" 가 표시된다', 받음, true);
    });
  });

  await test.case(파티색, async () => {
    await test.step('봇에게 파티 채팅 보내기 시키기', async () => {
      await verify('[친구 · 파티] 창에 [파티 나가기] 버튼이 표시된다', await 파티인가(), true, { blocker: true });
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('파티');
      await 봇시키기(admin, 봇, 'psay:QA 봇 파티');
      const 줄 = await 창.줄기다리기('QA 봇 파티', 15_000);
      await verify('파티 채팅 글이 하늘색(#7FD7FF)으로 표시된다', 줄 === null ? null : await 글색(창, 줄), '#7FD7FF');
    });
  });

  await test.case(파티탭, async () => {
    await test.step('봇 전체 · 파티 채팅 받기', async () => {
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('전체');
      await 봇시키기(admin, 봇, 'say:QA 봇 전체 둘');
      await 봇시키기(admin, 봇, 'psay:QA 봇 파티 둘');
      const 전체줄 = await 창.줄기다리기('QA 봇 전체 둘', 15_000);
      const 파티줄 = await 창.줄기다리기('QA 봇 파티 둘', 15_000);
      await verify('[전체] 탭에 봇 전체 · 파티 채팅 줄이 있는 채 표시된다', 전체줄 !== null && 파티줄 !== null, true, { blocker: true });
    });
    await test.step('[파티] 탭 선택', async () => {
      const 창 = await 채팅창.열기(game);
      const 앞수 = await 창.줄수();
      await 창.탭누르기('파티');
      await 창.줄수기다리기(앞수);
      const 줄들 = await 창.줄들();
      const 파티 = await verify(
        '파티 채팅 줄이 표시된다',
        줄들.some((줄) => 줄.글.startsWith('[파티]')),
        true,
      );
      const 다른줄 = 줄들.filter((줄) => !줄.글.startsWith('[파티]') && !줄.글.startsWith('[알림]')).map((줄) => 줄.글);
      const 만 = await verify('파티 · 알림 밖의 줄이 노출되지 않는다', 다른줄.join(', '), '');
      await verify('파티 채팅 줄과 알림 줄만 표시된다', 파티 && 만, true);
    });
  });
});
