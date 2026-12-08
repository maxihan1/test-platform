import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 던전들어가기, 로그인하기, 로비로, 장면, 창모두닫기 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 채팅창 } from './pages/chat.page.js';
import { 던전화면 } from './pages/dungeon.page.js';
import { 친구파티창 } from './pages/friend.page.js';
import { 길드창 } from './pages/guild.page.js';
import { 우편함창 } from './pages/mail.page.js';
import { 퀘스트창 } from './pages/quest.page.js';
import { 상점창 } from './pages/shop.page.js';

const 던전HUD = defineCase({
  tcId: 'BRMO-FN-HUD-001',
  name: '던전 화면 진입 시 상단 바 · 메뉴 · 채팅 띠가 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 가방열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-003',
  name: '던전 화면 메뉴 [가방] 선택 시 [가방] 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 상점열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-005',
  name: '던전 화면 메뉴 [상점] 선택 시 [상점] 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 퀘스트열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-007',
  name: '던전 화면 메뉴 [퀘스트] 선택 시 [일일 퀘스트] 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 우편열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-009',
  name: '던전 화면 메뉴 [우편] 선택 시 [우편함] 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 친구열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-011',
  name: '던전 화면 메뉴 [친구] 선택 시 [친구 · 파티] 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 길드열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-013',
  name: '던전 화면 메뉴 [길드] 선택 시 [길드] 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 채팅열기 = defineCase({
  tcId: 'BRMO-FN-SCREEN-015',
  name: '던전 화면 채팅 띠 선택 시 [채팅] 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-048',
  name: '던전에 들어가 HUD 자리를 보고 메뉴로 가방 · 상점 · 퀘스트 · 우편 · 친구 · 길드 · 채팅 창을 차례로 연다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [던전HUD, 가방열기, 상점열기, 퀘스트열기, 우편열기, 친구열기, 길드열기, 채팅열기],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);
  const 열림 = <T>(p: Promise<T>): Promise<T | null> =>
    p.then(
      (v) => v,
      () => null,
    );

  await test.cleanup('열린 창 닫기', async () => {
    await 창모두닫기(game);
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 던전들어가기(game, 0);
  });

  await test.case(던전HUD, async () => {
    await test.step('던전 화면 진입', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 상단바 = await verify('상단 바가 노출된다', await 화면.hud.떴나(), true);
      const 메뉴 = await verify('메뉴가 노출된다', (await 열림(화면.hud.메뉴글('가방'))) !== null, true);
      const 채팅띠 = await verify('채팅 띠가 노출된다', (await 열림(화면.hud.채팅띠줄())) !== null, true);
      await verify('상단 바 · 메뉴 · 채팅 띠가 노출된다', 상단바 && 메뉴 && 채팅띠, true);
    });
  });

  await test.case(가방열기, async () => {
    await test.step('메뉴 [가방] 선택', async () => {
      await 창모두닫기(game);
      await verify('던전 화면에 메뉴가 노출된다', (await 열림(화면.hud.메뉴글('가방'))) !== null, true, { blocker: true });
      const 창 = await 열림(가방창.열기(game));
      await verify('[가방] 창이 노출된다', 창 !== null, true);
    });
    await test.step('[가방] 창 전체 영역 진입', async () => {
      const 배치 = await game.layout('/Showcase HUD/Window 가방');
      await verify('[가방] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
    });
  });

  await test.case(상점열기, async () => {
    await test.step('메뉴 [상점] 선택', async () => {
      await 창모두닫기(game);
      await verify('던전 화면에 메뉴가 노출된다', (await 열림(화면.hud.메뉴글('상점'))) !== null, true, { blocker: true });
      const 창 = await 열림(상점창.열기(game));
      await verify('[상점] 창이 노출된다', 창 !== null, true);
    });
    await test.step('[상점] 창 전체 영역 진입', async () => {
      const 배치 = await game.layout('/Showcase HUD/Window 상점');
      await verify('[상점] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
    });
  });

  await test.case(퀘스트열기, async () => {
    await test.step('메뉴 [퀘스트] 선택', async () => {
      await 창모두닫기(game);
      await verify('던전 화면에 메뉴가 노출된다', (await 열림(화면.hud.메뉴글('퀘스트'))) !== null, true, { blocker: true });
      const 창 = await 열림(퀘스트창.열기(game));
      await verify('[일일 퀘스트] 창이 노출된다', 창 !== null, true);
    });
    await test.step('[일일 퀘스트] 창 전체 영역 진입', async () => {
      const 배치 = await game.layout('/Showcase HUD/Window 일일 퀘스트');
      await verify('[일일 퀘스트] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
    });
  });

  await test.case(우편열기, async () => {
    let 창: 우편함창 | null = null;
    await test.step('메뉴 [우편] 선택', async () => {
      await 창모두닫기(game);
      await verify('던전 화면에 메뉴가 노출된다', (await 열림(화면.hud.메뉴글('우편'))) !== null, true, { blocker: true });
      창 = await 열림(우편함창.열기(game));
      await verify('[우편함] 창이 노출된다', 창 !== null, true);
    });
    await test.step('[우편함] 창 전체 영역 진입', async () => {
      await verify('[우편함] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 창 === null ? ['창 없음'] : await 창.배치문제(), []);
    });
  });

  await test.case(친구열기, async () => {
    let 창: 친구파티창 | null = null;
    await test.step('메뉴 [친구] 선택', async () => {
      await 창모두닫기(game);
      await verify('던전 화면에 메뉴가 노출된다', (await 열림(화면.hud.메뉴글('친구'))) !== null, true, { blocker: true });
      창 = await 열림(친구파티창.열기(game));
      await verify('[친구 · 파티] 창이 노출된다', 창 !== null, true);
    });
    await test.step('[친구 · 파티] 창 전체 영역 진입', async () => {
      await verify('[친구 · 파티] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 창 === null ? ['창 없음'] : await 창.배치문제(), []);
    });
  });

  await test.case(길드열기, async () => {
    let 창: 길드창 | null = null;
    await test.step('메뉴 [길드] 선택', async () => {
      await 창모두닫기(game);
      await verify('던전 화면에 메뉴가 노출된다', (await 열림(화면.hud.메뉴글('길드'))) !== null, true, { blocker: true });
      창 = await 열림(길드창.열기(game));
      await verify('[길드] 창이 노출된다', 창 !== null, true);
    });
    await test.step('[길드] 창 전체 영역 진입', async () => {
      await verify('[길드] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 창 === null ? ['창 없음'] : await 창.배치문제(), []);
    });
  });

  await test.case(채팅열기, async () => {
    let 창: 채팅창 | null = null;
    await test.step('채팅 띠 선택', async () => {
      await 창모두닫기(game);
      await verify('던전 화면에 채팅 띠가 노출된다', (await 열림(화면.hud.채팅띠줄())) !== null, true, { blocker: true });
      창 = await 열림(채팅창.열기(game));
      await verify('[채팅] 창이 노출된다', 창 !== null, true);
    });
    await test.step('[채팅] 창 전체 영역 진입', async () => {
      await verify('[채팅] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 창 === null ? ['창 없음'] : await 창.배치문제(), []);
    });
  });
});
