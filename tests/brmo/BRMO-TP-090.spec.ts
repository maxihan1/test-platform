import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 골드수, 봇기록수, 알림없을때까지 } from './helpers/read.helper.js';
import { GM골드, 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 길드창 } from './pages/guild.page.js';

const 한자이름 = defineCase({
  tcId: 'BRMO-FN-GUILD-003',
  name: '로비 화면 길드 이름 "Q" 입력 후 [만들기 · 500G] 선택 시 "길드 이름은 2~12자로 지어 주세요" 알림이 노출되고 골드가 600 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 · 골드 600 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 두자이름 = defineCase({
  tcId: 'BRMO-FN-GUILD-004',
  name: '로비 화면 길드 이름 "QA" 입력 후 [만들기 · 500G] 선택 시 길드가 만들어져 길드 창 위쪽에 "QA" 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 · 골드 600 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 열두자이름 = defineCase({
  tcId: 'BRMO-FN-GUILD-005',
  name: '로비 화면 12자 길드 이름 입력 후 [만들기 · 500G] 선택 시 길드가 만들어져 길드 창 위쪽에 12자 이름이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 · 골드 600 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    길드이름: z.string().length(12).describe('만들 길드 이름 — 12자').default('QA길드이름열두자입니다'),
  }),
  expected: null,
});

const 열세자이름 = defineCase({
  tcId: 'BRMO-FN-GUILD-006',
  name: '로비 화면 13자 길드 이름 입력 후 [만들기 · 500G] 선택 시 길드 이름이 앞 12자로 만들어진다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 · 골드 600 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    길드이름: z.string().length(13).describe('넣을 길드 이름 — 13자').default('QA길드이름열세글자입니다'),
  }),
  expected: null,
});

const 입력제한 = defineCase({
  tcId: 'BRMO-FN-GUILD-007',
  name: '로비 화면 길드 이름 입력칸에 13자 입력 시 길드 이름 입력칸에 12자까지만 입력된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 상태'],
  params: z.object({
    길드이름: z.string().length(13).describe('넣을 길드 이름 — 13자').default('QA길드입력열세글자입니다'),
  }),
  expected: null,
});

const 공백이름 = defineCase({
  tcId: 'BRMO-FN-GUILD-031',
  name: '로비 화면 길드 이름 입력칸에 공백 3자 입력 후 [만들기 · 500G] 선택 시 "길드 이름은 2~12자로 지어 주세요" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 · 골드 600 상태'],
  params: null,
  expected: null,
});

const 봇열세자 = defineCase({
  tcId: 'BRMO-FN-GUILD-032',
  name: '로비 화면 봇에게 13자 이름으로 길드 만들기 시키기 시 봇 알림에 "길드 이름은 2~12자로 지어 주세요" 가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 길드 없음 · 골드 600 상태'],
  params: z.object({
    봇길드이름: z.string().length(13).describe('봇이 만들 길드 이름 — 13자').default('QA봇길드이름은열세글자임'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-090',
  name: '길드 이름 길이를 바꿔 가며 [만들기 · 500G]를 눌러 2~12자 규칙과 12자 입력 제한을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [한자이름, 두자이름, 열두자이름, 열세자이름, 입력제한, 공백이름, 봇열세자],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 봇 = 계정('두 번째 플레이어').아이디;
  const 길드없애고골드맞추기 = async (): Promise<void> => {
    const 창 = await 길드창.열기(game);
    if (await 창.탈퇴있나()) {
      const 앞 = await 창.위쪽글();
      await 창.탈퇴();
      await 창.위쪽글기다리기(앞);
    }
    await GM골드(game, 600);
    await new HUD부품(game).골드수기다리기(600);
  };
  const 새길드위쪽글 = async (이름: string): Promise<string | null> => {
    const 창 = await 길드창.열기(game);
    const 앞 = await 창.위쪽글();
    await 창.만들기(이름);
    return 창.위쪽글기다리기(앞);
  };

  await test.cleanup('봇 끄기 · 두 번째 플레이어와 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('두 번째 플레이어 봇이 접속한 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '두 번째 플레이어');
  });

  await test.case(한자이름, async () => {
    await test.step('길드 없이 골드 600 맞추기', async () => {
      await 길드없애고골드맞추기();
      await verify('상단 바 골드가 600 으로 맞춰진다', await 골드수(game), 600, { blocker: true });
      await verify('길드 이름 입력칸이 노출된다', await (await 길드창.열기(game)).이름칸있나(), true, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('길드 이름 "Q" 입력 후 [만들기 · 500G] 선택', async () => {
      await (await 길드창.열기(game)).만들기('Q');
      const 알림 = await verify('"길드 이름은 2~12자로 지어 주세요" 알림이 노출된다', (await hud.알림기다리기('길드 이름은 2~12자로 지어 주세요', 10_000)) !== null, true);
      const 골드 = await verify('골드가 600 에서 줄지 않고 표시된다', await 골드수(game), 600);
      await verify('"길드 이름은 2~12자로 지어 주세요" 알림이 노출되고 골드가 600 그대로 표시된다', 알림 && 골드, true);
    });
  });

  await test.case(두자이름, async () => {
    await test.step('두 글자 이름 앞 길드 없이 골드 600 맞추기', async () => {
      await 길드없애고골드맞추기();
      await verify('상단 바 골드가 600 으로 맞춰진다', await 골드수(game), 600, { blocker: true });
      await verify('길드 이름 입력칸이 노출된다', await (await 길드창.열기(game)).이름칸있나(), true, { blocker: true });
    });
    await test.step('길드 이름 "QA" 입력 후 [만들기 · 500G] 선택', async () => {
      const 위쪽 = await 새길드위쪽글('QA');
      await verify('길드가 만들어져 길드 창 위쪽에 "QA" 가 표시된다', 위쪽?.includes('QA') ?? false, true);
    });
  });

  await test.case(열두자이름, async ({ params: 칸 }) => {
    await test.step('열두 자 이름 앞 길드 없이 골드 600 맞추기', async () => {
      await 길드없애고골드맞추기();
      await verify('상단 바 골드가 600 으로 맞춰진다', await 골드수(game), 600, { blocker: true });
      await verify('길드 이름 입력칸이 노출된다', await (await 길드창.열기(game)).이름칸있나(), true, { blocker: true });
    });
    await test.step('12자 길드 이름 입력 후 [만들기 · 500G] 선택', async () => {
      const 위쪽 = await 새길드위쪽글(칸.길드이름);
      await verify('길드가 만들어져 길드 창 위쪽에 12자 이름이 표시된다', 위쪽?.includes(칸.길드이름) ?? false, true);
    });
  });

  await test.case(열세자이름, async ({ params: 칸 }) => {
    await test.step('열세 자 이름 앞 길드 없이 골드 600 맞추기', async () => {
      await 길드없애고골드맞추기();
      await verify('상단 바 골드가 600 으로 맞춰진다', await 골드수(game), 600, { blocker: true });
      await verify('길드 이름 입력칸이 노출된다', await (await 길드창.열기(game)).이름칸있나(), true, { blocker: true });
    });
    await test.step('13자 길드 이름 입력 후 [만들기 · 500G] 선택', async () => {
      const 위쪽 = (await 새길드위쪽글(칸.길드이름)) ?? '';
      const 앞열둘 = await verify('길드 창 위쪽에 앞 12자 이름이 표시된다', 위쪽.includes(칸.길드이름.slice(0, 12)), true);
      const 전체 = await verify('길드 창 위쪽에 13자 이름이 표시되지 않는다', 위쪽.includes(칸.길드이름), false);
      await verify('길드 이름이 앞 12자로 만들어진다', 앞열둘 && 전체, true);
    });
  });

  await test.case(입력제한, async ({ params: 칸 }) => {
    await test.step('입력 제한 앞 길드 없이 골드 600 맞추기', async () => {
      await 길드없애고골드맞추기();
      await verify('상단 바 골드가 600 으로 맞춰진다', await 골드수(game), 600, { blocker: true });
      await verify('길드 이름 입력칸이 노출된다', await (await 길드창.열기(game)).이름칸있나(), true, { blocker: true });
    });
    await test.step('길드 이름 입력칸에 13자 입력', async () => {
      const 넣은글 = await (await 길드창.열기(game)).이름넣기(칸.길드이름);
      await verify('길드 이름 입력칸에 12자까지만 입력된다', 넣은글.length, 12);
    });
  });

  await test.case(공백이름, async () => {
    await test.step('공백 이름 앞 길드 없이 골드 600 맞추기', async () => {
      await 길드없애고골드맞추기();
      await verify('상단 바 골드가 600 으로 맞춰진다', await 골드수(game), 600, { blocker: true });
      await verify('길드 이름 입력칸이 노출된다', await (await 길드창.열기(game)).이름칸있나(), true, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('길드 이름 입력칸에 공백 3자 입력 후 [만들기 · 500G] 선택', async () => {
      await (await 길드창.열기(game)).만들기('   ');
      await verify('"길드 이름은 2~12자로 지어 주세요" 알림이 노출된다', (await hud.알림기다리기('길드 이름은 2~12자로 지어 주세요', 10_000)) !== null, true);
    });
  });

  await test.case(봇열세자, async ({ params: 칸 }) => {
    await test.step('두 번째 플레이어 봇 골드 600 으로 맞추기', async () => {
      const 앞 = await 봇기록수(admin, 봇);
      await 봇시키기(admin, 봇, 'gm:gold 600');
      const 맞춤 = await 봇기록기다리기(admin, 봇, '[GM] gold 600', 앞).then(
        () => true,
        () => false,
      );
      await verify('두 번째 플레이어 봇 알림에 "[GM] gold 600" 이 노출된다', 맞춤, true, { blocker: true });
    });
    await test.step('봇에게 13자 이름으로 길드 만들기 시키기', async () => {
      const 앞 = await 봇기록수(admin, 봇);
      await 봇시키기(admin, 봇, `guild_create:${칸.봇길드이름}`);
      await verify(
        '봇 알림에 "길드 이름은 2~12자로 지어 주세요" 가 노출된다',
        await 봇기록기다리기(admin, 봇, '길드 이름은 2~12자로 지어 주세요', 앞).then(
          () => true,
          () => false,
        ),
        true,
      );
    });
  });
});
