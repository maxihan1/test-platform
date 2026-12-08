import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 알림없을때까지 } from './helpers/read.helper.js';
import { 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { type 목록구역, 친구파티창 } from './pages/friend.page.js';

const 봇파티초대받음 = defineCase({
  tcId: 'BRMO-FN-PARTY-001',
  name: '로비 화면 이름 칸에 봇 이름 입력 후 [파티 초대] 선택 시 봇이 받은 초대에 파티 초대가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 초대알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-003',
  name: '로비 화면 봇 이름으로 [파티 초대] 선택 후 알림 대기 시 "… 님을 파티에 초대했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 접속 상태'],
  params: null,
  expected: null,
});

const 새파티 = defineCase({
  tcId: 'BRMO-FN-PARTY-009',
  name: '로비 화면 봇에게 초대 수락 시키기 시 나와 봇 둘로 새 파티가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 파티 없음 · 봇에게 파티 초대 보낸 상태'],
  params: null,
  expected: null,
});

const 들어옴알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-010',
  name: '로비 화면 봇에게 초대 수락 시키기 후 알림 대기 시 "… 님이 파티에 들어왔습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇에게 파티 초대 보낸 상태'],
  params: null,
  expected: null,
});

const 파티장나 = defineCase({
  tcId: 'BRMO-FN-PARTY-006',
  name: '로비 화면 친구 · 파티 창 파티 목록 진입 시 처음 초대한 내가 파티장으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 파티 상태'],
  params: null,
  expected: null,
});

const 금색별 = defineCase({
  tcId: 'BRMO-FN-PARTY-007',
  name: '로비 화면 파티장 줄 진입 시 파티장 이름 앞에 금색 "★" 가 붙어 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 파티 상태'],
  params: null,
  expected: null,
});

const 파티원줄 = defineCase({
  tcId: 'BRMO-FN-FRIEND-029',
  name: '로비 화면 파티원 줄 진입 시 파티원 줄에 파티장 "★" · 이름 · "Lv." 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 파티 상태'],
  params: null,
  expected: null,
});

const 파티인원 = defineCase({
  tcId: 'BRMO-FN-PARTY-021',
  name: '로비 화면 친구 · 파티 창 파티 영역 진입 시 "파티 2/4 · 경험치 +10%" 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 2명 파티 상태'],
  params: null,
  expected: null,
});

const 파티없음아님 = defineCase({
  tcId: 'BRMO-FN-PARTY-023',
  name: '로비 화면 파티를 맺은 뒤 친구 · 파티 창 파티 영역 진입 시 "파티 없음" 문구가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 파티 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 나가기있음 = defineCase({
  tcId: 'BRMO-FN-FRIEND-031',
  name: '로비 화면 친구 · 파티 창 아래쪽 영역 진입 시 [파티 나가기] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 파티 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-084',
  name: '두 번째 플레이어 봇을 이름으로 파티에 초대해 수락받고 파티장 표시 · 파티 인원 줄 · 파티원 줄을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [봇파티초대받음, 초대알림, 새파티, 들어옴알림, 파티장나, 금색별, 파티원줄, 파티인원, 파티없음아님, 나가기있음],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 봇 = 계정('두 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 접속중 = async (아이디: string): Promise<boolean> => (await 서버상태(admin)).players.some((p) => p.user === 아이디);
  const 파티구역 = async (됐나: (구역: 목록구역) => boolean = (구역) => 구역.파티원줄들.length >= 2): Promise<목록구역> => (await 친구파티창.열기(game)).구역기다리기(됐나);
  const 파티초대받은줄 = async (앞: number): Promise<string> =>
    봇기록기다리기(admin, 봇, '파티에 초대했습니다', 앞).then(
      (줄) => 줄.type,
      () => '없음',
    );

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

  await test.case(봇파티초대받음, async () => {
    await test.step('이름 칸에 봇 이름 입력 후 [파티 초대] 선택', async () => {
      await verify('두 번째 플레이어 봇이 접속 중으로 표시된다', await 접속중(봇), true, { blocker: true });
      const 앞 = await 봇기록수(admin, 봇);
      await (await 친구파티창.열기(game)).파티초대(봇);
      await verify('봇이 받은 초대에 파티 초대가 표시된다', await 파티초대받은줄(앞), 'invite');
    });
  });

  await test.case(초대알림, async () => {
    await test.step('봇 이름으로 [파티 초대] 선택 후 알림 대기', async () => {
      await verify('두 번째 플레이어 봇이 접속 중으로 표시된다', await 접속중(봇), true, { blocker: true });
      await 알림없을때까지(game);
      await (await 친구파티창.열기(game)).파티초대(봇);
      await verify('"… 님을 파티에 초대했습니다" 알림이 노출된다', (await hud.알림기다리기(`${봇} 님을 파티에 초대했습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(새파티, async () => {
    await test.step('봇에게 초대 수락 시키기', async () => {
      await verify('파티원 줄이 0건 표시된다', (await (await 친구파티창.열기(game)).구역()).파티원줄들.length, 0, { blocker: true });
      await 봇시키기(admin, 봇, `party_accept:${내이름}`);
      const 구역 = await 파티구역();
      const 수 = await verify('파티원이 2명 표시된다', 구역.파티원줄들.length, 2);
      const 나 = await verify(
        '파티원 줄에 내가 표시된다',
        구역.파티원줄들.some((줄) => 줄.글.includes(내이름)),
        true,
      );
      const 봇줄 = await verify(
        '파티원 줄에 봇이 표시된다',
        구역.파티원줄들.some((줄) => 줄.글.includes(봇)),
        true,
      );
      await verify('나와 봇 둘로 새 파티가 노출된다', 수 && 나 && 봇줄, true);
    });
  });

  await test.case(들어옴알림, async () => {
    await test.step('봇을 파티에서 내보낸 뒤 다시 초대', async () => {
      await 봇시키기(admin, 봇, 'party_leave');
      await 파티구역((구역) => 구역.파티원줄들.length === 0);
      await 알림없을때까지(game);
      const 앞 = await 봇기록수(admin, 봇);
      await (await 친구파티창.열기(game)).파티초대(봇);
      await verify('봇 기록에 파티 초대 줄이 표시된다', await 파티초대받은줄(앞), 'invite', { blocker: true });
    });
    await test.step('봇에게 초대 수락 시키기 후 알림 대기', async () => {
      await 봇시키기(admin, 봇, `party_accept:${내이름}`);
      await verify('"… 님이 파티에 들어왔습니다" 알림이 노출된다', (await hud.알림기다리기(`${봇} 님이 파티에 들어왔습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(파티장나, async () => {
    await test.step('친구 · 파티 창 파티 목록 진입', async () => {
      const 구역 = await 파티구역();
      await verify('파티원이 2명 표시된다', 구역.파티원줄들.length, 2, {
        blocker: true,
      });
      const 파티장 = 구역.파티원줄들.find((줄) => 줄.글.includes('★'));
      await verify('처음 초대한 내가 파티장으로 표시된다', 파티장?.글.includes(내이름) ?? false, true);
    });
  });

  await test.case(금색별, async () => {
    await test.step('파티장 줄 진입', async () => {
      const 구역 = await 파티구역();
      await verify('파티원이 2명 표시된다', 구역.파티원줄들.length, 2, {
        blocker: true,
      });
      const 파티장 = 구역.파티원줄들.find((줄) => 줄.글.includes('★'));
      const 앞 = await verify('파티장 이름 앞에 "★" 가 붙어 표시된다', 파티장?.글.startsWith('★') ?? false, true);
      const 색 = await verify('"★" 가 금색(#FFD152)으로 표시된다', /<color=(#[0-9A-Fa-f]{6})>\s*★/.exec(파티장?.원문 ?? '')?.[1]?.toUpperCase() ?? null, '#FFD152');
      await verify('파티장 이름 앞에 금색 "★" 가 붙어 표시된다', 앞 && 색, true);
    });
  });

  await test.case(파티원줄, async () => {
    await test.step('파티원 줄 진입', async () => {
      const 구역 = await 파티구역();
      await verify('파티원이 2명 표시된다', 구역.파티원줄들.length, 2, {
        blocker: true,
      });
      const 별 = await verify(
        '파티장 줄에 "★" 가 표시된다',
        구역.파티원줄들.some((줄) => 줄.글.startsWith('★')),
        true,
      );
      const 이름 = await verify(
        '파티원 줄마다 이름이 표시된다',
        구역.파티원줄들.every((줄) => 줄.글.includes(내이름) || 줄.글.includes(봇)),
        true,
      );
      const 레벨 = await verify(
        '파티원 줄마다 "Lv." 가 표시된다',
        구역.파티원줄들.every((줄) => 줄.글.includes('Lv.')),
        true,
      );
      await verify('파티원 줄에 파티장 "★" · 이름 · "Lv." 가 표시된다', 별 && 이름 && 레벨, true);
    });
  });

  await test.case(파티인원, async () => {
    await test.step('친구 · 파티 창 파티 영역 진입', async () => {
      const 구역 = await 파티구역();
      await verify('파티원이 2명 표시된다', 구역.파티원줄들.length, 2, {
        blocker: true,
      });
      await verify('"파티 2/4 · 경험치 +10%" 가 표시된다', 구역.파티머리, '파티 2/4 · 경험치 +10%');
    });
  });

  await test.case(파티없음아님, async () => {
    await test.step('파티를 맺은 뒤 친구 · 파티 창 파티 영역 진입', async () => {
      const 구역 = await 파티구역();
      await verify('파티원이 2명 표시된다', 구역.파티원줄들.length, 2, {
        blocker: true,
      });
      await verify('"파티 없음" 문구가 노출되지 않는다', 구역.파티머리 === '파티 없음', false);
    });
  });

  await test.case(나가기있음, async () => {
    await test.step('친구 · 파티 창 아래쪽 영역 진입', async () => {
      const 구역 = await 파티구역();
      await verify('파티원이 2명 표시된다', 구역.파티원줄들.length, 2, {
        blocker: true,
      });
      await verify('[파티 나가기] 버튼이 노출된다', await (await 친구파티창.열기(game)).파티나가기있나(), true);
    });
  });
});
