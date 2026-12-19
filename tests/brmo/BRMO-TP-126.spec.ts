import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 바뀔때까지읽기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM쓰러지기 } from './helpers/gm.helper.js';
import { 던전들어가기, 로비로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바, HUD창 } from './components/hud-window.component.js';
import { 가방창 } from './pages/bag.page.js';
import { 채팅창 } from './pages/chat.page.js';
import { 던전화면 } from './pages/dungeon.page.js';
import { 감정표현막대창 } from './pages/emote.page.js';
import { 친구파티창 } from './pages/friend-party.page.js';
import { 길드창 } from './pages/guild.page.js';
import { 우편함창 } from './pages/mail.page.js';
import { 일일퀘스트창 } from './pages/quest.page.js';

const 던전상단바 = defineCase({
  tcId: 'BRMO-FN-SCREEN-004',
  name: '던전 단독 진입 상태에서 던전 진입 후 공통 HUD 읽기 시 던전에 공통 HUD 상단 바가 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 던전가방 = defineCase({
  tcId: 'BRMO-FN-SCREEN-005',
  name: '던전 단독 진입 상태에서 던전 메뉴 [가방] 버튼 선택 시 던전에서 가방 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 던전퀘스트 = defineCase({
  tcId: 'BRMO-FN-SCREEN-007',
  name: '던전 단독 진입 상태에서 던전 메뉴 [퀘스트] 버튼 선택 시 던전에서 일일 퀘스트 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 던전우편 = defineCase({
  tcId: 'BRMO-FN-SCREEN-008',
  name: '던전 단독 진입 상태에서 던전 메뉴 [우편] 버튼 선택 시 던전에서 우편함 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 던전친구 = defineCase({
  tcId: 'BRMO-FN-SCREEN-009',
  name: '던전 단독 진입 상태에서 던전 메뉴 [친구] 버튼 선택 시 던전에서 친구 · 파티 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 던전길드 = defineCase({
  tcId: 'BRMO-FN-SCREEN-010',
  name: '던전 단독 진입 상태에서 던전 메뉴 [길드] 버튼 선택 시 던전에서 길드 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 던전채팅 = defineCase({
  tcId: 'BRMO-FN-SCREEN-011',
  name: '던전 단독 진입 상태에서 던전 채팅 띠 선택 시 던전에서 채팅 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 패배결과 = defineCase({
  tcId: 'BRMO-FN-SCREEN-014',
  name: '던전 단독 진입 상태에서 "/gm faint" 로 패배 시 결과 장면으로 이동한다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

const 감정막대 = defineCase({
  tcId: 'BRMO-FN-SCREEN-017',
  name: '던전 단독 진입 상태에서 던전 행동 막대 [감정] 버튼 선택 시 던전에서 감정 표현 막대가 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-126',
  name: '화면 목록 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [던전상단바, 던전가방, 던전퀘스트, 던전우편, 던전친구, 던전길드, 던전채팅, 패배결과, 감정막대],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 단독던전 = async (): Promise<string> => {
    if ((await 지금장면(game)) !== '던전') {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await 던전들어가기(game);
    }
    await HUD창.모두닫기(game);
    return 지금장면(game);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(방을 로비로)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(던전상단바, async () => {
    await test.step('던전 진입 후 공통 HUD 읽기', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), '던전', { blocker: true });
      await verify('던전에 공통 HUD 상단 바가 노출된다', (await new HUD상단바(game).레벨이름글()) !== '', true);
    });
  });

  await test.case(던전가방, async () => {
    await test.step('던전 메뉴 [가방] 버튼 선택', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), '던전', { blocker: true });
      const 창 = await 가방창.열기(game);
      await verify('던전에서 가방 창이 노출된다', await new HUD창(game, '가방').열렸나(), true);
      await 창.닫기();
    });
  });

  await test.case(던전퀘스트, async () => {
    await test.step('던전 메뉴 [퀘스트] 버튼 선택', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), '던전', { blocker: true });
      const 창 = await 일일퀘스트창.열기(game);
      await verify('던전에서 일일 퀘스트 창이 노출된다', await new HUD창(game, '일일 퀘스트').열렸나(), true);
      await 창.닫기();
    });
  });

  await test.case(던전우편, async () => {
    await test.step('던전 메뉴 [우편] 버튼 선택', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), '던전', { blocker: true });
      const 창 = await 우편함창.열기(game);
      await verify('던전에서 우편함 창이 노출된다', await new HUD창(game, '우편함').열렸나(), true);
      await 창.닫기();
    });
  });

  await test.case(던전친구, async () => {
    await test.step('던전 메뉴 [친구] 버튼 선택', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), '던전', { blocker: true });
      const 창 = await 친구파티창.열기(game);
      await verify('던전에서 친구 · 파티 창이 노출된다', await new HUD창(game, '친구 · 파티').열렸나(), true);
      await 창.닫기();
    });
  });

  await test.case(던전길드, async () => {
    await test.step('던전 메뉴 [길드] 버튼 선택', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), '던전', { blocker: true });
      const 창 = await 길드창.열기(game);
      await verify('던전에서 길드 창이 노출된다', await new HUD창(game, '길드').열렸나(), true);
      await 창.닫기();
    });
  });

  await test.case(던전채팅, async () => {
    await test.step('던전 채팅 띠 선택', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), '던전', { blocker: true });
      const 창 = await 채팅창.열기(game);
      await verify('던전에서 채팅 창이 노출된다', await new HUD창(game, '채팅').열렸나(), true);
      await 창.닫기();
    });
  });

  await test.case(패배결과, async () => {
    await test.step('"/gm faint" 로 패배', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), '던전', { blocker: true });
      await GM쓰러지기(game);
      await verify('결과 장면으로 이동한다', await 바뀔때까지읽기(async (): Promise<string> => 지금장면(game), (장면) => 장면 === '결과', 30), '결과');
    });
  });

  await test.case(감정막대, async () => {
    await test.step('던전 행동 막대 [감정] 버튼 선택', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), '던전', { blocker: true });
      await (await 던전화면.열기(game)).감정단추누르기();
      await verify('던전에서 감정 표현 막대가 노출된다', await 바뀔때까지읽기(async () => 감정표현막대창.열렸나(game), (열림) => 열림, 5), true);
    });
  });
});
