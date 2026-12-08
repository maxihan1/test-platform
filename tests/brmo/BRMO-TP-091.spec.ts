import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 골드수, 봇기록수, 알림없을때까지 } from './helpers/read.helper.js';
import { GM골드, 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 길드창 } from './pages/guild.page.js';

const 내길드 = 'QA길드T91';

const 이미있는이름 = defineCase({
  tcId: 'BRMO-FN-GUILD-033',
  name: '로비 화면 길드 이름 "QA봇길드" 입력 후 [만들기 · 500G] 선택 시 "이미 있는 길드 이름입니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇이 "QA봇길드" 길드 보유 · 골드 600 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 골드499 = defineCase({
  tcId: 'BRMO-FN-GUILD-034',
  name: '로비 화면 길드 이름 입력 후 [만들기 · 500G] 선택 시 "길드를 만들려면 500 골드가 필요합니다" 알림이 노출되고 골드가 499 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 · 골드 499 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 골드500 = defineCase({
  tcId: 'BRMO-FN-GUILD-035',
  name: '로비 화면 골드 500 에서 길드 이름 입력 후 [만들기 · 500G] 선택 시 길드가 만들어지고 골드가 0 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 · 골드 500 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 골드100 = defineCase({
  tcId: 'BRMO-FN-GUILD-036',
  name: '로비 화면 골드 100 에서 [만들기 · 500G] 선택 시 "길드를 만들려면 500 골드가 필요합니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 · 골드 100 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 봇이미길드 = defineCase({
  tcId: 'BRMO-FN-GUILD-030',
  name: '로비 화면 봇에게 다른 이름으로 길드 만들기 시키기 시 봇 알림에 "이미 길드에 들어가 있습니다" 가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 길드 보유 · 골드 600 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 두번만들기 = defineCase({
  tcId: 'BRMO-FN-DUP-004',
  name: '로비 화면 [만들기 · 500G] 빠르게 2번 선택 시 길드가 하나만 생기고 골드가 700 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 · 골드 1,200 상태'],
  params: null,
  expected: null,
});

const 저장실패알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-037',
  name: '로비 화면 [만들기 · 500G] 선택 시 "길드를 만들지 못했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 저장 실패 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 길드 저장 요청을 실패시키는 길이 가이드에 없다',
  params: null,
  expected: null,
});

const 저장실패골드 = defineCase({
  tcId: 'BRMO-FN-GUILD-038',
  name: '로비 화면 [만들기 · 500G] 선택 후 골드 대기 시 골드가 600 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 저장 실패 · 골드 600 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 길드 저장 요청을 실패시키는 길이 가이드에 없다',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-091',
  name: '길드를 만들 때 이미 있는 이름 · 모자란 골드 · 이미 든 길드 · 빠른 두 번 누르기를 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [이미있는이름, 골드499, 골드500, 골드100, 봇이미길드, 두번만들기, 저장실패알림, 저장실패골드],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 봇 = 계정('두 번째 플레이어').아이디;
  const 길드없애고골드맞추기 = async (골드: number): Promise<void> => {
    const 창 = await 길드창.열기(game);
    if (await 창.탈퇴있나()) {
      const 앞 = await 창.위쪽글();
      await 창.탈퇴();
      await 창.위쪽글기다리기(앞);
    }
    await GM골드(game, 골드);
    await new HUD부품(game).골드수기다리기(골드);
  };
  const 이름칸확인 = async (): Promise<void> => {
    await verify('길드 이름 입력칸이 노출된다', await (await 길드창.열기(game)).이름칸있나(), true, { blocker: true });
  };
  const 알림떴나 = async (글: string): Promise<boolean> => (await hud.알림기다리기(글, 10_000)) !== null;
  const 봇골드맞추기 = async (): Promise<boolean> => {
    const 앞 = await 봇기록수(admin, 봇);
    await 봇시키기(admin, 봇, 'gm:gold 600');
    return 봇기록기다리기(admin, 봇, '[GM] gold 600', 앞).then(
      () => true,
      () => false,
    );
  };

  await test.cleanup('봇 끄기 · 두 번째 플레이어와 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('"QA봇길드" 길드를 가진 두 번째 플레이어 봇이 접속한 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '두 번째 플레이어');
    await 봇골드맞추기();
    const 앞 = await 봇기록수(admin, 봇);
    await 봇시키기(admin, 봇, 'guild_create:QA봇길드');
    await 봇기록기다리기(admin, 봇, '길드 창설 완료', 앞);
  });

  await test.case(이미있는이름, async () => {
    await test.step('길드 없이 골드 600 맞추기', async () => {
      await 길드없애고골드맞추기(600);
      await verify('상단 바 골드가 600 으로 맞춰진다', await 골드수(game), 600, { blocker: true });
      await 이름칸확인();
      await 알림없을때까지(game);
    });
    await test.step('길드 이름 "QA봇길드" 입력 후 [만들기 · 500G] 선택', async () => {
      await (await 길드창.열기(game)).만들기('QA봇길드');
      await verify('"이미 있는 길드 이름입니다" 알림이 노출된다', await 알림떴나('이미 있는 길드 이름입니다'), true);
    });
  });

  await test.case(골드499, async () => {
    await test.step('길드 없이 골드 499 맞추기', async () => {
      await 길드없애고골드맞추기(499);
      await verify('상단 바 골드가 499 로 맞춰진다', await 골드수(game), 499, {
        blocker: true,
      });
      await 이름칸확인();
      await 알림없을때까지(game);
    });
    await test.step('길드 이름 입력 후 [만들기 · 500G] 선택', async () => {
      await (await 길드창.열기(game)).만들기(내길드);
      const 알림 = await verify('"길드를 만들려면 500 골드가 필요합니다" 알림이 노출된다', await 알림떴나('길드를 만들려면 500 골드가 필요합니다'), true);
      const 골드 = await verify('골드가 499 그대로 표시된다', await 골드수(game), 499);
      await verify('"길드를 만들려면 500 골드가 필요합니다" 알림이 노출되고 골드가 499 그대로 표시된다', 알림 && 골드, true);
    });
  });

  await test.case(골드500, async () => {
    await test.step('길드 없이 골드 500 맞추기', async () => {
      await 길드없애고골드맞추기(500);
      await verify('상단 바 골드가 500 으로 맞춰진다', await 골드수(game), 500, { blocker: true });
      await 이름칸확인();
    });
    await test.step('골드 500 에서 길드 이름 입력 후 [만들기 · 500G] 선택', async () => {
      const 창 = await 길드창.열기(game);
      const 앞 = await 창.위쪽글();
      await 창.만들기(내길드);
      const 생김 = await verify('길드 창 위쪽에 "QA길드T91" 이 표시된다', (await 창.위쪽글기다리기(앞))?.includes(내길드) ?? false, true);
      const 골드 = await verify('골드가 0 으로 표시된다', await new HUD부품(game).골드수기다리기(0), 0);
      await verify('길드가 만들어지고 골드가 0 으로 표시된다', 생김 && 골드, true);
    });
  });

  await test.case(골드100, async () => {
    await test.step('길드 없이 골드 100 맞추기', async () => {
      await 길드없애고골드맞추기(100);
      await verify('상단 바 골드가 100 으로 맞춰진다', await 골드수(game), 100, { blocker: true });
      await 이름칸확인();
      await 알림없을때까지(game);
    });
    await test.step('골드 100 에서 [만들기 · 500G] 선택', async () => {
      await (await 길드창.열기(game)).만들기(내길드);
      await verify('"길드를 만들려면 500 골드가 필요합니다" 알림이 노출된다', await 알림떴나('길드를 만들려면 500 골드가 필요합니다'), true);
    });
  });

  await test.case(봇이미길드, async () => {
    await test.step('두 번째 플레이어 봇 골드 600 으로 맞추기', async () => {
      await verify('두 번째 플레이어 봇 알림에 "[GM] gold 600" 이 노출된다', await 봇골드맞추기(), true, { blocker: true });
    });
    await test.step('봇에게 다른 이름으로 길드 만들기 시키기', async () => {
      const 앞 = await 봇기록수(admin, 봇);
      await 봇시키기(admin, 봇, 'guild_create:QA봇길드둘');
      await verify(
        '봇 알림에 "이미 길드에 들어가 있습니다" 가 노출된다',
        await 봇기록기다리기(admin, 봇, '이미 길드에 들어가 있습니다', 앞).then(
          () => true,
          () => false,
        ),
        true,
      );
    });
  });

  await test.case(두번만들기, async () => {
    await test.step('길드 없이 골드 1,200 맞추기', async () => {
      await 길드없애고골드맞추기(1200);
      await verify('상단 바 골드가 1,200 으로 맞춰진다', await 골드수(game), 1200, { blocker: true });
      await 이름칸확인();
    });
    await test.step('[만들기 · 500G] 빠르게 2번 선택', async () => {
      const 창 = await 길드창.열기(game);
      await 창.이름넣기(내길드);
      const 앞 = await 창.위쪽글();
      await 창.빠르게두번만들기();
      const 하나 = await verify('길드가 생겨 길드 창 위쪽에 "QA길드T91" 이 표시된다', (await 창.위쪽글기다리기(앞))?.includes(내길드) ?? false, true);
      await new HUD부품(game).골드수기다리기(700);
      const 골드 = await verify('골드가 700 으로 표시된다', await new HUD부품(game).골드수기다리기(200, 5_000), 700);
      await verify('길드가 하나만 생기고 골드가 700 으로 표시된다', 하나 && 골드, true);
    });
  });

  await test.case(저장실패알림, async () => {
    await test.step('길드 저장 실패 앞 길드 없이 골드 600 맞추기', async () => {
      await 길드없애고골드맞추기(600);
      await verify('상단 바 골드가 600 으로 맞춰진다', await 골드수(game), 600, { blocker: true });
      await 이름칸확인();
    });
    await test.step('[만들기 · 500G] 선택', async () => {
      await (await 길드창.열기(game)).만들기(내길드);
      await verify('"길드를 만들지 못했습니다" 알림이 노출된다', await 알림떴나('길드를 만들지 못했습니다'), true);
    });
  });

  await test.case(저장실패골드, async () => {
    await test.step('길드 저장 실패 뒤 골드 확인 앞 길드 없이 골드 600 맞추기', async () => {
      await 길드없애고골드맞추기(600);
      await verify('상단 바 골드가 600 으로 맞춰진다', await 골드수(game), 600, { blocker: true });
      await 이름칸확인();
    });
    await test.step('[만들기 · 500G] 선택 후 골드 대기', async () => {
      await (await 길드창.열기(game)).만들기(내길드);
      await verify('골드가 600 그대로 표시된다', await new HUD부품(game).골드수기다리기(100, 10_000), 600);
    });
  });
});
