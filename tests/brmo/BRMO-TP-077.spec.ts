import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM골드, 계정되돌리기, 봇기록, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 캐릭터정보 } from './helpers/game-state.helper.js';
import { 색16진, 태그색 } from './helpers/read.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { type 채팅줄, 채팅창 } from './pages/chat.page.js';
import { 길드창 } from './pages/guild.page.js';

const 글색 = async (창: 채팅창, 줄: 채팅줄): Promise<string> => 태그색(줄.원문) ?? 색16진(await 창.줄글자색(줄));

const 길드보내기 = defineCase({
  tcId: 'BRMO-FN-CHAT-005',
  name: '[채팅] 창 [길드] 탭에서 "QA 길드" 보내기 시 봇이 받은 길드 채팅에 "QA 길드" 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 같은 길드 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    보낼글: z.string().min(1).max(100).describe('보낼 길드 채팅 글 — 공백만이 아닌 100자 이하').default('QA 길드'),
  }),
  expected: null,
});

const 길드색 = defineCase({
  tcId: 'BRMO-FN-CHAT-015',
  name: '로비 화면 봇에게 길드 채팅 보내기 시키기 시 길드 채팅 글이 연두(#9BE37B)로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 같은 길드 상태'],
  params: null,
  expected: null,
});

const 길드탭 = defineCase({
  tcId: 'BRMO-FN-CHAT-023',
  name: '[채팅] 창 [길드] 탭 선택 시 길드 채팅 줄과 알림 줄만 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 전체 · 길드 채팅 받은 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-077',
  name: '두 번째 플레이어 봇과 같은 길드에 들어가 길드 채팅을 주고받고 [길드] 탭을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [길드보내기, 길드색, 길드탭],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  let 봇 = '';
  let 봇이름 = '';

  await test.cleanup('봇 끄기 · 일반 회원 · 두 번째 플레이어 계정 기준 상태로 되돌려 길드 풀기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
  });

  const 같은길드인가 = async (): Promise<boolean> => {
    const 창 = await 길드창.열기(game);
    const 있음 = (await 창.길드원줄들()).some((줄) => 줄.글.includes(봇이름));
    await 창.닫기();
    return 있음;
  };

  await test.step('길드를 만들고 두 번째 플레이어 봇을 길드에 들이기', async () => {
    await 봇모두끄기(admin);
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
    봇 = await 봇켜기(admin, '두 번째 플레이어');
    봇이름 = (await 캐릭터정보(admin, '두 번째 플레이어')).name;
    const 내이름 = (await 캐릭터정보(admin, '일반 회원')).name;
    await GM골드(game, 600);
    const 길드 = await 길드창.열기(game);
    await 길드.만들기(`QA${String(Date.now()).slice(-6)}`);
    await 길드.초대(봇이름);
    await 봇시키기(admin, 봇, `guild_accept:${내이름}`);
    await 길드.길드원기다리기((줄들) => 줄들.some((줄) => 줄.글.includes(봇이름)));
    await 길드.닫기();
  });

  await test.case(길드보내기, async ({ params: 입력 }) => {
    await test.step('[길드] 탭에서 "QA 길드" 보내기', async () => {
      await verify('[길드] 창 길드원 줄에 두 번째 플레이어가 표시된다', await 같은길드인가(), true, { blocker: true });
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('길드');
      const 앞 = (await 봇기록(admin, 봇)).length;
      await 창.글보내기(입력.보낼글);
      const 받음 = JSON.stringify((await 봇기록기다리기(admin, 봇, 입력.보낼글, 앞)).data).includes(입력.보낼글);
      await verify('봇이 받은 길드 채팅에 "QA 길드" 가 표시된다', 받음, true);
    });
  });

  await test.case(길드색, async () => {
    await test.step('봇에게 길드 채팅 보내기 시키기', async () => {
      await verify('[길드] 창 길드원 줄에 두 번째 플레이어가 표시된다', await 같은길드인가(), true, { blocker: true });
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('길드');
      await 봇시키기(admin, 봇, 'gsay:QA 봇 길드');
      const 줄 = await 창.줄기다리기('QA 봇 길드', 15_000);
      await verify('길드 채팅 글이 연두(#9BE37B)로 표시된다', 줄 === null ? null : await 글색(창, 줄), '#9BE37B');
    });
  });

  await test.case(길드탭, async () => {
    await test.step('봇 전체 · 길드 채팅 받기', async () => {
      const 창 = await 채팅창.열기(game);
      await 창.탭누르기('전체');
      await 봇시키기(admin, 봇, 'say:QA 봇 전체 셋');
      await 봇시키기(admin, 봇, 'gsay:QA 봇 길드 셋');
      const 전체줄 = await 창.줄기다리기('QA 봇 전체 셋', 15_000);
      const 길드줄 = await 창.줄기다리기('QA 봇 길드 셋', 15_000);
      await verify('[전체] 탭에 봇 전체 · 길드 채팅 줄이 있는 채 표시된다', 전체줄 !== null && 길드줄 !== null, true, { blocker: true });
    });
    await test.step('[길드] 탭 선택', async () => {
      const 창 = await 채팅창.열기(game);
      const 앞수 = await 창.줄수();
      await 창.탭누르기('길드');
      await 창.줄수기다리기(앞수);
      const 줄들 = await 창.줄들();
      const 길드 = await verify(
        '길드 채팅 줄이 표시된다',
        줄들.some((줄) => 줄.글.startsWith('[길드]')),
        true,
      );
      const 다른줄 = 줄들.filter((줄) => !줄.글.startsWith('[길드]') && !줄.글.startsWith('[알림]')).map((줄) => 줄.글);
      const 만 = await verify('길드 · 알림 밖의 줄이 노출되지 않는다', 다른줄.join(', '), '');
      await verify('길드 채팅 줄과 알림 줄만 표시된다', 길드 && 만, true);
    });
  });
});
