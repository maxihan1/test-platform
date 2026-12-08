import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 알림없을때까지 } from './helpers/read.helper.js';
import { 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { type 목록구역, 친구파티창 } from './pages/friend.page.js';

const 넷파티 = defineCase({
  tcId: 'BRMO-FN-PARTY-024',
  name: '로비 화면 네 번째 플레이어 봇에게 파티 초대 후 수락 시키기 시 파티 인원이 "4/4" 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 둘과 3명 파티 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 최대넷 = defineCase({
  tcId: 'BRMO-FN-PARTY-025',
  name: '로비 화면 이름 칸에 새 계정 캐릭터 이름 입력 후 [파티 초대] 선택 시 "파티는 최대 4명입니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 셋과 4명 파티 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 최대먼저 = defineCase({
  tcId: 'BRMO-FN-PARTY-032',
  name: '로비 화면 이름 칸에 "qa_nobody_9" 입력 후 [파티 초대] 선택 시 "파티는 최대 4명입니다" 알림이 먼저 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 셋과 4명 파티 상태'],
  params: null,
  expected: null,
});

const 없는이름초대 = defineCase({
  tcId: 'BRMO-FN-PARTY-026',
  name: '로비 화면 파티 없이 이름 칸에 "qa_nobody_9" 입력 후 [파티 초대] 선택 시 "접속 중인 캐릭터만 초대할 수 있습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 파티 없음 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 자기초대 = defineCase({
  tcId: 'BRMO-FN-PARTY-027',
  name: '로비 화면 이름 칸에 내 캐릭터 이름 입력 후 [파티 초대] 선택 시 "자신은 초대할 수 없습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 파티 없음 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 다른파티사람 = defineCase({
  tcId: 'BRMO-FN-PARTY-028',
  name: '로비 화면 이름 칸에 두 번째 플레이어 이름 입력 후 [파티 초대] 선택 시 "… 님은 이미 파티에 있습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 · 세 번째 플레이어 봇이 서로 파티 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 자기초대하나 = defineCase({
  tcId: 'BRMO-FN-PARTY-031',
  name: '로비 화면 이름 칸에 내 캐릭터 이름 입력 후 [파티 초대] 선택 후 알림 대기 시 알림이 "자신은 초대할 수 없습니다" 하나만 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 파티 없음 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-087',
  name: '4명 파티를 만들어 다섯째 초대 · 접속 안 한 사람 초대 · 자기 초대 · 다른 파티 사람 초대를 해 실패 문구를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [넷파티, 최대넷, 최대먼저, 없는이름초대, 자기초대, 다른파티사람, 자기초대하나],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 둘째 = 계정('두 번째 플레이어').아이디;
  const 셋째 = 계정('세 번째 플레이어').아이디;
  const 넷째 = 계정('네 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 인원 = (구역: 목록구역): number => Number(/파티 (\d)\/4/.exec(구역.파티머리 ?? '')?.[1] ?? 0);
  const 파티구역 = async (됐나: (구역: 목록구역) => boolean): Promise<목록구역> => (await 친구파티창.열기(game)).구역기다리기(됐나, 15_000);
  const 내가초대 = async (봇: string, 바람인원: number): Promise<목록구역> => {
    const 앞 = await 봇기록수(admin, 봇);
    await (await 친구파티창.열기(game)).파티초대(봇);
    await 봇기록기다리기(admin, 봇, '파티에 초대했습니다', 앞);
    await 봇시키기(admin, 봇, `party_accept:${내이름}`);
    return 파티구역((구역) => 인원(구역) === 바람인원);
  };
  const 넷파티맞추기 = async (): Promise<목록구역> => {
    let 구역 = await (await 친구파티창.열기(game)).구역();
    for (const 봇 of [둘째, 셋째, 넷째]) {
      if (!구역.파티원줄들.some((줄) => 줄.글.includes(봇))) 구역 = await 내가초대(봇, Math.max(인원(구역), 1) + 1);
    }
    return 구역;
  };
  const 접속중 = async (아이디: string): Promise<boolean> => (await 서버상태(admin)).players.some((p) => p.user === 아이디);
  const 내파티원수 = async (): Promise<number> => (await (await 친구파티창.열기(game)).구역()).파티원줄들.length;

  await test.cleanup('봇 끄기 · 봇 계정 넷과 일반 회원 처음 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '네 번째 플레이어', 'base');
    await 계정되돌리기(admin, '새 계정', 'new');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('봇 계정과 일반 회원을 기준 상태로 되돌린 뒤 봇 셋이 접속한 로비 화면 진입', async () => {
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '네 번째 플레이어', 'base');
    await 계정되돌리기(admin, '새 계정', 'new');
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '두 번째 플레이어');
    await 봇켜기(admin, '세 번째 플레이어');
    await 봇켜기(admin, '네 번째 플레이어');
  });

  await test.case(넷파티, async () => {
    await test.step('봇 둘과 3명 파티 만들기', async () => {
      await 내가초대(둘째, 2);
      await verify('파티 인원이 3명으로 표시된다', 인원(await 내가초대(셋째, 3)), 3, { blocker: true });
    });
    await test.step('네 번째 플레이어 봇에게 파티 초대 후 수락 시키기', async () => {
      const 구역 = await 내가초대(넷째, 4);
      await verify('파티 인원이 "4/4" 로 표시된다', (구역.파티머리 ?? '').includes('4/4'), true);
    });
  });

  await test.case(최대넷, async () => {
    await test.step('봇 셋과 4명 파티를 맞추고 새 계정 봇 켜기', async () => {
      await verify('파티 인원이 4명으로 표시된다', 인원(await 넷파티맞추기()), 4, { blocker: true });
      await 봇켜기(admin, '새 계정');
      await verify('새 계정 봇이 접속 중으로 표시된다', await 접속중(계정('새 계정').아이디), true, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('이름 칸에 새 계정 캐릭터 이름 입력 후 [파티 초대] 선택', async () => {
      await (await 친구파티창.열기(game)).파티초대(계정('새 계정').아이디);
      await verify('"파티는 최대 4명입니다" 알림이 노출된다', (await hud.알림기다리기('파티는 최대 4명입니다', 10_000)) !== null, true);
    });
  });

  await test.case(최대먼저, async () => {
    await test.step('봇 셋과 4명 파티 맞추기', async () => {
      await verify('파티 인원이 4명으로 표시된다', 인원(await 넷파티맞추기()), 4, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('이름 칸에 "qa_nobody_9" 입력 후 [파티 초대] 선택', async () => {
      await (await 친구파티창.열기(game)).파티초대('qa_nobody_9');
      await verify('"파티는 최대 4명입니다" 알림이 먼저 노출된다', (await hud.알림모으기(5_000))[0] ?? '', '파티는 최대 4명입니다');
    });
  });

  await test.case(없는이름초대, async () => {
    await test.step('파티 나가기', async () => {
      const 창 = await 친구파티창.열기(game);
      if (await 창.파티나가기있나()) await 창.파티나가기();
      await 파티구역((구역) => 구역.파티머리 === '파티 없음');
      await verify('파티원 줄이 0건 표시된다', await 내파티원수(), 0, {
        blocker: true,
      });
      await 알림없을때까지(game);
    });
    await test.step('파티 없이 이름 칸에 "qa_nobody_9" 입력 후 [파티 초대] 선택', async () => {
      await (await 친구파티창.열기(game)).파티초대('qa_nobody_9');
      await verify('"접속 중인 캐릭터만 초대할 수 있습니다" 알림이 노출된다', (await hud.알림기다리기('접속 중인 캐릭터만 초대할 수 있습니다', 10_000)) !== null, true);
    });
  });

  await test.case(자기초대, async () => {
    await test.step('이름 칸에 내 캐릭터 이름 입력 후 [파티 초대] 선택', async () => {
      await verify('파티원 줄이 0건 표시된다', await 내파티원수(), 0, {
        blocker: true,
      });
      await 알림없을때까지(game);
      await (await 친구파티창.열기(game)).파티초대(내이름);
      await verify('"자신은 초대할 수 없습니다" 알림이 노출된다', (await hud.알림기다리기('자신은 초대할 수 없습니다', 10_000)) !== null, true);
    });
  });

  await test.case(다른파티사람, async () => {
    await test.step('두 번째 · 세 번째 플레이어 봇끼리 파티 맺기', async () => {
      await 봇시키기(admin, 둘째, `party_invite:${셋째}`);
      await 봇시키기(admin, 셋째, `party_accept:${둘째}`);
      await verify('파티원 줄이 0건 표시된다', await 내파티원수(), 0, {
        blocker: true,
      });
      await 알림없을때까지(game);
    });
    await test.step('이름 칸에 두 번째 플레이어 이름 입력 후 [파티 초대] 선택', async () => {
      await (await 친구파티창.열기(game)).파티초대(둘째);
      await verify('"… 님은 이미 파티에 있습니다" 알림이 노출된다', (await hud.알림기다리기(`${둘째} 님은 이미 파티에 있습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(자기초대하나, async () => {
    await test.step('이름 칸에 내 캐릭터 이름 입력 후 [파티 초대] 선택 후 알림 대기', async () => {
      await verify('파티원 줄이 0건 표시된다', await 내파티원수(), 0, {
        blocker: true,
      });
      await 알림없을때까지(game);
      await (await 친구파티창.열기(game)).파티초대(내이름);
      await verify('알림이 "자신은 초대할 수 없습니다" 하나만 노출된다', (await hud.알림모으기(5_000)).join(', '), '자신은 초대할 수 없습니다');
    });
  });
});
