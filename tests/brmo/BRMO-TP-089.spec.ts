import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 알림없을때까지 } from './helpers/read.helper.js';
import { GM골드, 계정, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 길드창 } from './pages/guild.page.js';

const 길드창노출 = defineCase({
  tcId: 'BRMO-FN-SCREEN-014',
  name: '로비 화면 메뉴 [길드] 선택 시 [길드] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 길드창제목 = defineCase({
  tcId: 'BRMO-FN-GUILD-044',
  name: '로비 화면 길드 창 진입 시 창 제목에 "길드" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 창 노출 상태'],
  params: null,
  expected: null,
});

const 길드없음안내 = defineCase({
  tcId: 'BRMO-FN-GUILD-045',
  name: '로비 화면 길드 없이 길드 창 안내 글 영역 진입 시 "아직 길드가 없습니다" 다음 줄에 "길드를 만들거나 길드장의 초대를 받아 보세요" 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 상태'],
  params: null,
  expected: null,
});

const 길드이름안내 = defineCase({
  tcId: 'BRMO-FN-GUILD-046',
  name: '로비 화면 길드 이름 입력칸 영역 진입 시 길드 이름 입력칸 안내 글에 "길드 이름 (2~12자)" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 상태'],
  params: null,
  expected: null,
});

const 만들기골드 = defineCase({
  tcId: 'BRMO-FN-GUILD-001',
  name: '로비 화면 길드 이름 "QA길드A" 입력 후 [만들기 · 500G] 선택 시 골드가 100 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 600 · 길드 없음 상태'],
  params: null,
  expected: null,
});

const 길드장나 = defineCase({
  tcId: 'BRMO-FN-GUILD-002',
  name: '로비 화면 길드원 목록 진입 시 내가 길드장으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 만든 직후 상태'],
  params: null,
  expected: null,
});

const 창설알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-008',
  name: '로비 화면 길드 이름 "QA길드B" 입력 후 [만들기 · 500G] 선택 후 알림 대기 시 "길드 창설 완료: ‘QA길드B’" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 골드 600 · 길드 없음 상태'],
  params: null,
  expected: null,
});

const 위쪽길드원1명 = defineCase({
  tcId: 'BRMO-FN-GUILD-029',
  name: '로비 화면 길드 창 위쪽 영역 진입 시 길드 창 위쪽에 "‘QA길드B’ · 길드원 1명" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 혼자인 길드 상태'],
  params: null,
  expected: null,
});

const 초대칸있음 = defineCase({
  tcId: 'BRMO-FN-GUILD-047',
  name: '로비 화면 길드 창 초대 영역 진입 시 초대 입력칸과 [초대] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 상태'],
  params: null,
  expected: null,
});

const 초대칸안내 = defineCase({
  tcId: 'BRMO-FN-GUILD-048',
  name: '로비 화면 초대 입력칸 영역 진입 시 초대 입력칸 안내 글에 "초대할 캐릭터 이름" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-089',
  name: '길드가 없는 상태로 길드 창을 열어 빈 창 모양을 보고 골드를 채워 길드를 만든다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [길드창노출, 길드창제목, 길드없음안내, 길드이름안내, 만들기골드, 길드장나, 창설알림, 위쪽길드원1명, 초대칸있음, 초대칸안내],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 내가길드장인가 = async (): Promise<boolean> => (await (await 길드창.열기(game)).길드원기다리기((줄들) => 줄들.some((줄) => 줄.길드장))).find((줄) => 줄.길드장)?.글.includes(내이름) ?? false;

  await test.cleanup('일반 회원 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('길드 없는 일반 회원으로 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  await test.case(길드창노출, async () => {
    await test.step('메뉴 [길드] 선택', async () => {
      await verify('로비 화면 상단 바가 노출된다', await hud.떴나(), true, {
        blocker: true,
      });
      const 창 = await 길드창.열기(game);
      await verify('[길드] 창이 노출된다', await 길드창.열렸나(game), true);
      await verify('[길드] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', await 창.배치문제(), []);
    });
  });

  await test.case(길드창제목, async () => {
    await test.step('길드 창 진입', async () => {
      const 창 = await 길드창.열기(game);
      await verify('[길드] 창 목록 영역이 노출된다', await 길드창.열렸나(game), true, { blocker: true });
      await verify('창 제목에 "길드" 문구가 노출된다', (await 창.제목()).includes('길드'), true);
    });
  });

  await test.case(길드없음안내, async () => {
    await test.step('길드 없이 길드 창 안내 글 영역 진입', async () => {
      const 창 = await 길드창.열기(game);
      await verify('길드 이름 입력칸이 노출된다', await 창.이름칸있나(), true, {
        blocker: true,
      });
      await verify('"아직 길드가 없습니다" 다음 줄에 "길드를 만들거나 길드장의 초대를 받아 보세요" 가 표시된다', await 창.위쪽글(), '아직 길드가 없습니다\n길드를 만들거나 길드장의 초대를 받아 보세요');
    });
  });

  await test.case(길드이름안내, async () => {
    await test.step('길드 이름 입력칸 영역 진입', async () => {
      const 창 = await 길드창.열기(game);
      await verify('길드 이름 입력칸이 노출된다', await 창.이름칸있나(), true, {
        blocker: true,
      });
      await verify('길드 이름 입력칸 안내 글에 "길드 이름 (2~12자)" 문구가 노출된다', (await 창.이름칸안내글()).includes('길드 이름 (2~12자)'), true);
    });
  });

  await test.case(만들기골드, async () => {
    await test.step('골드 600 으로 맞추기', async () => {
      await GM골드(game, 600);
      await verify('상단 바 골드가 600 으로 맞춰진다', await new HUD부품(game).골드수기다리기(600), 600, { blocker: true });
      await verify('길드 이름 입력칸이 노출된다', await (await 길드창.열기(game)).이름칸있나(), true, { blocker: true });
    });
    await test.step('길드 이름 "QA길드A" 입력 후 [만들기 · 500G] 선택', async () => {
      await (await 길드창.열기(game)).만들기('QA길드A');
      await verify('골드가 100 으로 표시된다', await new HUD부품(game).골드수기다리기(100), 100);
    });
  });

  await test.case(길드장나, async () => {
    await test.step('길드원 목록 진입', async () => {
      const 줄들 = await (await 길드창.열기(game)).길드원기다리기((그) => 그.length >= 1);
      await verify('길드원 줄이 1건 이상 표시된다', 줄들.length >= 1, true, {
        blocker: true,
      });
      await verify('내가 길드장으로 표시된다', 줄들.find((줄) => 줄.길드장)?.글.includes(내이름) ?? false, true);
    });
  });

  await test.case(창설알림, async () => {
    await test.step('길드 탈퇴 후 골드 600 으로 맞추기', async () => {
      const 창 = await 길드창.열기(game);
      if (await 창.탈퇴있나()) {
        const 앞 = await 창.위쪽글();
        await 창.탈퇴();
        await 창.위쪽글기다리기(앞);
      }
      await GM골드(game, 600);
      await verify('상단 바 골드가 600 으로 맞춰진다', await new HUD부품(game).골드수기다리기(600), 600, { blocker: true });
      await verify('길드 이름 입력칸이 노출된다', await (await 길드창.열기(game)).이름칸있나(), true, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('길드 이름 "QA길드B" 입력 후 [만들기 · 500G] 선택 후 알림 대기', async () => {
      await (await 길드창.열기(game)).만들기('QA길드B');
      await verify('"길드 창설 완료: ‘QA길드B’" 알림이 노출된다', (await hud.알림기다리기('길드 창설 완료: ‘QA길드B’', 10_000)) !== null, true);
    });
  });

  await test.case(위쪽길드원1명, async () => {
    await test.step('길드 창 위쪽 영역 진입', async () => {
      const 창 = await 길드창.열기(game);
      await verify('길드원 줄이 1건 표시된다', (await 창.길드원기다리기((그) => 그.length >= 1)).length, 1, { blocker: true });
      await verify('길드 창 위쪽에 "‘QA길드B’ · 길드원 1명" 이 표시된다', await 창.위쪽글(), '‘QA길드B’ · 길드원 1명');
    });
  });

  await test.case(초대칸있음, async () => {
    await test.step('길드 창 초대 영역 진입', async () => {
      await verify('길드장 줄에 내가 표시된다', await 내가길드장인가(), true, {
        blocker: true,
      });
      await verify('초대 입력칸과 [초대] 버튼이 노출된다', await (await 길드창.열기(game)).초대칸있나(), true);
    });
  });

  await test.case(초대칸안내, async () => {
    await test.step('초대 입력칸 영역 진입', async () => {
      await verify('길드장 줄에 내가 표시된다', await 내가길드장인가(), true, {
        blocker: true,
      });
      await verify('초대 입력칸 안내 글에 "초대할 캐릭터 이름" 문구가 노출된다', (await (await 길드창.열기(game)).초대칸안내글()).includes('초대할 캐릭터 이름'), true);
    });
  });
});
