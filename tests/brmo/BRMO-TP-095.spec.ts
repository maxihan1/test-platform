import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 알림없을때까지 } from './helpers/read.helper.js';
import { GM골드, 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { type 길드원줄, 길드창 } from './pages/guild.page.js';

const 접속안함초대 = defineCase({
  tcId: 'BRMO-FN-GUILD-040',
  name: '로비 화면 초대 칸에 세 번째 플레이어 이름 입력 후 [초대] 선택 시 "접속 중인 캐릭터만 초대할 수 있습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 · 세 번째 플레이어 접속 안 함 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 이미길드있음 = defineCase({
  tcId: 'BRMO-FN-GUILD-041',
  name: '로비 화면 초대 칸에 봇 이름 입력 후 [초대] 선택 시 "… 님은 이미 길드에 있습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 · 봇 다른 길드 보유 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 빈칸초대 = defineCase({
  tcId: 'BRMO-FN-DUP-009',
  name: '로비 화면 초대 칸 비움 후 [초대] 선택 시 길드원 목록이 그대로이고 게임이 멈추지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 상태'],
  params: null,
  expected: null,
});

const 길드장만초대 = defineCase({
  tcId: 'BRMO-FN-GUILD-039',
  name: '로비 화면 봇에게 길드 초대 시키기 시 봇 알림에 "길드장만 초대할 수 있습니다" 가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 내 길드원 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-095',
  name: '길드장으로 접속 안 한 캐릭터 · 이미 길드가 있는 캐릭터 · 빈 칸으로 초대해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [접속안함초대, 이미길드있음, 빈칸초대, 길드장만초대],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 봇 = 계정('두 번째 플레이어').아이디;
  const 셋째 = 계정('세 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 접속중 = async (아이디: string): Promise<boolean> => (await 서버상태(admin)).players.some((p) => p.user === 아이디);
  const 길드원 = async (됐나: (줄들: 길드원줄[]) => boolean = (줄들) => 줄들.length >= 1): Promise<길드원줄[]> => (await 길드창.열기(game)).길드원기다리기(됐나);
  const 내가길드장인가 = async (): Promise<boolean> => (await 길드원((줄들) => 줄들.some((줄) => 줄.길드장))).find((줄) => 줄.길드장)?.글.includes(내이름) ?? false;

  await test.cleanup('봇 끄기 · 두 번째 플레이어와 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('길드장으로 다른 길드를 가진 두 번째 플레이어 봇이 접속한 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await GM골드(game, 600);
    await new HUD부품(game).골드수기다리기(600);
    const 창 = await 길드창.열기(game);
    const 앞 = await 창.위쪽글();
    await 창.만들기('QA길드T95');
    await 창.위쪽글기다리기(앞);
    await 봇켜기(admin, '두 번째 플레이어');
    let 줄수 = await 봇기록수(admin, 봇);
    await 봇시키기(admin, 봇, 'gm:gold 600');
    await 봇기록기다리기(admin, 봇, '[GM] gold 600', 줄수);
    줄수 = await 봇기록수(admin, 봇);
    await 봇시키기(admin, 봇, 'guild_create:QA봇길드T95');
    await 봇기록기다리기(admin, 봇, '길드 창설 완료', 줄수);
  });

  await test.case(접속안함초대, async () => {
    await test.step('초대 칸에 세 번째 플레이어 이름 입력 후 [초대] 선택', async () => {
      await verify('길드장 줄에 내가 표시된다', await 내가길드장인가(), true, {
        blocker: true,
      });
      await verify('세 번째 플레이어가 접속 안 함으로 표시된다', await 접속중(셋째), false, { blocker: true });
      await 알림없을때까지(game);
      await (await 길드창.열기(game)).초대(셋째);
      await verify('"접속 중인 캐릭터만 초대할 수 있습니다" 알림이 노출된다', (await hud.알림기다리기('접속 중인 캐릭터만 초대할 수 있습니다', 10_000)) !== null, true);
    });
  });

  await test.case(이미길드있음, async () => {
    await test.step('초대 칸에 봇 이름 입력 후 [초대] 선택', async () => {
      await verify('길드장 줄에 내가 표시된다', await 내가길드장인가(), true, {
        blocker: true,
      });
      await 알림없을때까지(game);
      await (await 길드창.열기(game)).초대(봇);
      await verify('"… 님은 이미 길드에 있습니다" 알림이 노출된다', (await hud.알림기다리기(`${봇} 님은 이미 길드에 있습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(빈칸초대, async () => {
    await test.step('초대 칸 비움 후 [초대] 선택', async () => {
      await verify('길드장 줄에 내가 표시된다', await 내가길드장인가(), true, {
        blocker: true,
      });
      const 앞 = (await 길드원()).length;
      await (await 길드창.열기(game)).초대('');
      await hud.알림모으기(3_000);
      const 목록 = await verify('길드원 목록이 그대로 표시된다', (await 길드원()).length, 앞);
      const 멈춤 = await verify('게임이 멈추지 않고 상단 바가 노출된다', await hud.떴나(), true);
      await verify('길드원 목록이 그대로이고 게임이 멈추지 않는다', 목록 && 멈춤, true);
    });
  });

  await test.case(길드장만초대, async () => {
    await test.step('두 번째 플레이어 봇을 내 길드원으로 들이기', async () => {
      await 봇시키기(admin, 봇, 'guild_leave');
      const 앞 = await 봇기록수(admin, 봇);
      await (await 길드창.열기(game)).초대(봇);
      await 봇기록기다리기(admin, 봇, '님이 길드', 앞);
      await 봇시키기(admin, 봇, `guild_accept:${내이름}`);
      const 줄들 = await 길드원((그) => 그.some((줄) => 줄.글.includes(봇)));
      await verify(
        '길드원 목록에 두 번째 플레이어 줄이 표시된다',
        줄들.some((줄) => 줄.글.includes(봇)),
        true,
        { blocker: true },
      );
    });
    await test.step('봇에게 길드 초대 시키기', async () => {
      const 앞 = await 봇기록수(admin, 봇);
      await 봇시키기(admin, 봇, `guild_invite:${셋째}`);
      await verify(
        '봇 알림에 "길드장만 초대할 수 있습니다" 가 노출된다',
        await 봇기록기다리기(admin, 봇, '길드장만 초대할 수 있습니다', 앞).then(
          () => true,
          () => false,
        ),
        true,
      );
    });
  });
});
