import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 알림없을때까지, 왼쪽아래인가, 접속끊길때까지 } from './helpers/read.helper.js';
import { GM골드, 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 접속끊기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { type 길드원줄, 길드창 } from './pages/guild.page.js';

const 봇길드초대받음 = defineCase({
  tcId: 'BRMO-FN-GUILD-010',
  name: '로비 화면 초대 칸에 봇 이름 입력 후 [초대] 선택 시 봇이 받은 초대에 길드 초대가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 길드초대알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-011',
  name: '로비 화면 봇 이름으로 [초대] 선택 후 알림 대기 시 "… 님을 길드에 초대했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 상태'],
  params: null,
  expected: null,
});

const 길드거절알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-018',
  name: '로비 화면 봇에게 초대 거절 시키기 시 "… 님이 길드 초대를 거절했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇에게 길드 초대 보낸 상태'],
  params: null,
  expected: null,
});

const 길드원봇 = defineCase({
  tcId: 'BRMO-FN-GUILD-016',
  name: '로비 화면 봇에게 초대 수락 시키기 시 길드원 목록에 봇이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇에게 길드 초대 보낸 상태'],
  params: null,
  expected: null,
});

const 들어옴알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-017',
  name: '로비 화면 봇에게 수락 시킨 뒤 알림 대기 시 "… 님이 길드에 들어왔습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇에게 길드 초대 보낸 상태'],
  params: null,
  expected: null,
});

const 길드원줄구성 = defineCase({
  tcId: 'BRMO-FN-GUILD-049',
  name: '로비 화면 길드원 줄 진입 시 길드원 줄에 접속 점 · 금색 "[길드장]" · 이름 · "Lv." 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇이 길드원 상태'],
  params: null,
  expected: null,
});

const 길드원차례 = defineCase({
  tcId: 'BRMO-FN-GUILD-050',
  name: '로비 화면 길드원 목록 진입 시 길드장이 맨 위, 그다음 접속 중인 사람이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드원 2명 이상 상태'],
  params: null,
  expected: null,
});

const 추방버튼 = defineCase({
  tcId: 'BRMO-FN-GUILD-051',
  name: '로비 화면 길드원 줄 버튼 영역 진입 시 [추방] 버튼이 길드장이 아닌 줄에만 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 · 봇 길드원 상태'],
  params: null,
  expected: null,
});

const 탈퇴자리 = defineCase({
  tcId: 'BRMO-FN-GUILD-052',
  name: '로비 화면 길드 창 왼쪽 아래 영역 진입 시 왼쪽 아래에 [길드 탈퇴] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 있음 상태'],
  params: null,
  expected: null,
});

const 넷길드원 = defineCase({
  tcId: 'BRMO-FN-GUILD-009',
  name: '로비 화면 세 번째 · 네 번째 플레이어 봇 초대 후 수락 시키기 시 길드원 목록에 4명이 모두 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드원 2명 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-092',
  name: '길드장으로 두 번째 플레이어 봇을 길드에 초대해 수락 · 거절 알림과 길드원 목록을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [봇길드초대받음, 길드초대알림, 길드거절알림, 길드원봇, 들어옴알림, 길드원줄구성, 길드원차례, 추방버튼, 탈퇴자리, 넷길드원],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 봇 = 계정('두 번째 플레이어').아이디;
  const 셋째 = 계정('세 번째 플레이어').아이디;
  const 넷째 = 계정('네 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 길드원 = async (됐나: (줄들: 길드원줄[]) => boolean = (줄들) => 줄들.length >= 1): Promise<길드원줄[]> => (await 길드창.열기(game)).길드원기다리기(됐나);
  const 내가길드장인가 = async (): Promise<boolean> => (await 길드원((줄들) => 줄들.some((줄) => 줄.길드장))).find((줄) => 줄.길드장)?.글.includes(내이름) ?? false;
  const 길드초대받은줄 = async (누구: string, 앞: number): Promise<string> =>
    봇기록기다리기(admin, 누구, '님이 길드', 앞).then(
      (줄) => 줄.type,
      () => '없음',
    );
  const 봇줄있나 = (줄들: 길드원줄[], 이름: string): boolean => 줄들.some((줄) => 줄.글.includes(이름));

  await test.cleanup('봇 끄기 · 봇 셋과 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '네 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('봇 계정과 일반 회원을 기준 상태로 되돌린 뒤 길드장으로 봇 셋이 접속한 로비 화면 진입', async () => {
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '네 번째 플레이어', 'base');
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await GM골드(game, 600);
    await new HUD부품(game).골드수기다리기(600);
    const 창 = await 길드창.열기(game);
    const 앞 = await 창.위쪽글();
    await 창.만들기('QA길드T92');
    await 창.위쪽글기다리기(앞);
    await 봇켜기(admin, '두 번째 플레이어');
    await 봇켜기(admin, '세 번째 플레이어');
    await 봇켜기(admin, '네 번째 플레이어');
  });

  await test.case(봇길드초대받음, async () => {
    await test.step('초대 칸에 봇 이름 입력 후 [초대] 선택', async () => {
      await verify('길드장 줄에 내가 표시된다', await 내가길드장인가(), true, {
        blocker: true,
      });
      const 앞 = await 봇기록수(admin, 봇);
      await (await 길드창.열기(game)).초대(봇);
      await verify('봇이 받은 초대에 길드 초대가 표시된다', await 길드초대받은줄(봇, 앞), 'invite');
    });
  });

  await test.case(길드초대알림, async () => {
    await test.step('봇 이름으로 [초대] 선택 후 알림 대기', async () => {
      await verify('길드장 줄에 내가 표시된다', await 내가길드장인가(), true, {
        blocker: true,
      });
      await 알림없을때까지(game);
      await (await 길드창.열기(game)).초대(봇);
      await verify('"… 님을 길드에 초대했습니다" 알림이 노출된다', (await hud.알림기다리기(`${봇} 님을 길드에 초대했습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(길드거절알림, async () => {
    await test.step('길드 초대 거절 앞 알림 비우기', async () => {
      await verify('길드장 줄에 내가 표시된다', await 내가길드장인가(), true, {
        blocker: true,
      });
      await 알림없을때까지(game);
    });
    await test.step('봇에게 초대 거절 시키기', async () => {
      await 봇시키기(admin, 봇, `guild_decline:${내이름}`);
      await verify('"… 님이 길드 초대를 거절했습니다" 알림이 노출된다', (await hud.알림기다리기(`${봇} 님이 길드 초대를 거절했습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(길드원봇, async () => {
    await test.step('봇에게 길드 초대 다시 보내기', async () => {
      const 앞 = await 봇기록수(admin, 봇);
      await (await 길드창.열기(game)).초대(봇);
      await verify('봇 기록에 길드 초대 줄이 표시된다', await 길드초대받은줄(봇, 앞), 'invite', { blocker: true });
    });
    await test.step('봇에게 초대 수락 시키기', async () => {
      await 봇시키기(admin, 봇, `guild_accept:${내이름}`);
      await verify('길드원 목록에 봇이 표시된다', 봇줄있나(await 길드원((줄들) => 봇줄있나(줄들, 봇)), 봇), true);
    });
  });

  await test.case(들어옴알림, async () => {
    await test.step('봇을 길드에서 내보낸 뒤 다시 초대', async () => {
      await 봇시키기(admin, 봇, 'guild_leave');
      await 길드원((줄들) => !봇줄있나(줄들, 봇));
      await 알림없을때까지(game);
      const 앞 = await 봇기록수(admin, 봇);
      await (await 길드창.열기(game)).초대(봇);
      await verify('봇 기록에 길드 초대 줄이 표시된다', await 길드초대받은줄(봇, 앞), 'invite', { blocker: true });
    });
    await test.step('봇에게 수락 시킨 뒤 알림 대기', async () => {
      await 봇시키기(admin, 봇, `guild_accept:${내이름}`);
      await verify('"… 님이 길드에 들어왔습니다" 알림이 노출된다', (await hud.알림기다리기(`${봇} 님이 길드에 들어왔습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(길드원줄구성, async () => {
    await test.step('길드원 줄 진입', async () => {
      const 줄들 = await 길드원((그) => 봇줄있나(그, 봇));
      await verify('길드원 목록에 두 번째 플레이어 줄이 표시된다', 봇줄있나(줄들, 봇), true, { blocker: true });
      const 장 = 줄들.find((줄) => 줄.길드장);
      const 점 = await verify('길드원 줄에 접속 점이 표시된다', (장?.점색 ?? null) !== null, true);
      const 금색 = await verify('"[길드장]" 이 금색(#FFD152)으로 표시된다', /<color=(#[0-9A-Fa-f]{6})>\s*\[길드장\]/.exec(장?.원문 ?? '')?.[1]?.toUpperCase() ?? null, '#FFD152');
      const 이름 = await verify('길드원 줄에 이름이 표시된다', 장?.글.includes(내이름) ?? false, true);
      const 레벨 = await verify('길드원 줄에 "Lv." 가 표시된다', 장?.글.includes('Lv.') ?? false, true);
      await verify('길드원 줄에 접속 점 · 금색 "[길드장]" · 이름 · "Lv." 가 표시된다', 점 && 금색 && 이름 && 레벨, true);
    });
  });

  await test.case(길드원차례, async () => {
    await test.step('세 번째 플레이어 봇을 길드에 들인 뒤 접속 끊기', async () => {
      const 앞 = await 봇기록수(admin, 셋째);
      await (await 길드창.열기(game)).초대(셋째);
      await 봇기록기다리기(admin, 셋째, '님이 길드', 앞);
      await 봇시키기(admin, 셋째, `guild_accept:${내이름}`);
      await 길드원((그) => 봇줄있나(그, 셋째));
      await 접속끊기(admin, '세 번째 플레이어');
      await 접속끊길때까지(admin, 셋째);
      const 줄들 = await 길드원((그) => 봇줄있나(그, 봇) && 봇줄있나(그, 셋째));
      await verify('길드원 목록에 접속 중인 두 번째 플레이어와 접속 끊은 세 번째 플레이어 줄이 표시된다', 봇줄있나(줄들, 봇) && 봇줄있나(줄들, 셋째), true, { blocker: true });
    });
    await test.step('길드원 목록 진입', async () => {
      const 줄들 = await 길드원((그) => 봇줄있나(그, 봇) && 봇줄있나(그, 셋째));
      const 맨위 = await verify('길드장이 맨 위에 표시된다', 줄들[0]?.길드장 ?? false, true);
      const 다음 = await verify('길드장 다음 줄에 접속 중인 봇이 표시된다', 줄들[1]?.글.includes(봇) ?? false, true);
      await verify('길드장이 맨 위, 그다음 접속 중인 사람이 표시된다', 맨위 && 다음, true);
    });
  });

  await test.case(추방버튼, async () => {
    await test.step('길드원 줄 버튼 영역 진입', async () => {
      const 줄들 = await 길드원((그) => 봇줄있나(그, 봇));
      await verify('길드원 목록에 두 번째 플레이어 줄이 표시된다', 봇줄있나(줄들, 봇), true, { blocker: true });
      const 장 = await verify('길드장 줄에 [추방] 버튼이 노출되지 않는다', 줄들.find((줄) => 줄.길드장)?.버튼들.includes('추방') ?? true, false);
      const 봇쪽 = await verify('봇 줄에 [추방] 버튼이 노출된다', 줄들.find((줄) => 줄.글.includes(봇))?.버튼들.includes('추방') ?? false, true);
      await verify('[추방] 버튼이 길드장이 아닌 줄에만 노출된다', 장 && 봇쪽, true);
    });
  });

  await test.case(탈퇴자리, async () => {
    await test.step('길드 창 왼쪽 아래 영역 진입', async () => {
      await verify('길드원 줄이 1건 이상 표시된다', (await 길드원()).length >= 1, true, { blocker: true });
      const 자리 = await (await 길드창.열기(game)).탈퇴자리();
      await verify('왼쪽 아래에 [길드 탈퇴] 버튼이 노출된다', 왼쪽아래인가(자리.버튼, 자리.창), true);
    });
  });

  await test.case(넷길드원, async () => {
    await test.step('세 번째 · 네 번째 플레이어 봇 초대 후 수락 시키기', async () => {
      await 봇켜기(admin, '세 번째 플레이어');
      await 봇시키기(admin, 셋째, 'guild_leave');
      await verify('길드원 줄이 2건 표시된다', (await 길드원((그) => 그.length === 2)).length, 2, { blocker: true });
      for (const 누구 of [셋째, 넷째]) {
        const 앞 = await 봇기록수(admin, 누구);
        await (await 길드창.열기(game)).초대(누구);
        await 봇기록기다리기(admin, 누구, '님이 길드', 앞);
        await 봇시키기(admin, 누구, `guild_accept:${내이름}`);
      }
      await verify('길드원 목록에 4명이 모두 표시된다', (await 길드원((그) => 그.length >= 4)).length, 4);
    });
  });
});
