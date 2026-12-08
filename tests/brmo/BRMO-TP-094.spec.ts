import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 안내창부품 } from './components/popup.component.js';
import { 봇기록수, 알림없을때까지 } from './helpers/read.helper.js';
import { GM골드, 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로그인하기, 로비로, 메인메뉴로 } from './helpers/scene.helper.js';
import { type 길드원줄, 길드창 } from './pages/guild.page.js';
import { 초대창 } from './pages/invite.page.js';

const 내길드 = 'QA길드T94';
const 다시길드 = 'QA길드T94B';
const 봇길드 = 'QA봇길드T94';

const 재접속길드 = defineCase({
  tcId: 'BRMO-FN-GUILD-028',
  name: '로비 화면 메인 메뉴로 나간 뒤 다시 로그인해 길드 창 진입 시 길드 이름 · 길드장 · 길드원 목록이 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 내가 길드장 · 봇 둘 길드원 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 봇탈퇴알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-021',
  name: '로비 화면 봇 하나에게 길드 탈퇴 시키기 시 "… 님이 길드를 떠났습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 둘 길드원 상태'],
  params: null,
  expected: null,
});

const 추방빠짐 = defineCase({
  tcId: 'BRMO-FN-GUILD-024',
  name: '로비 화면 봇 줄 [추방] 선택 시 길드원 목록에서 봇이 빠진다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 · 봇 길드원 상태'],
  params: null,
  expected: null,
});

const 추방봇알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-025',
  name: '로비 화면 봇 줄 [추방] 선택 후 봇 알림 대기 시 봇 알림에 "길드 ’…’에서 추방되었습니다" 오류가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 · 봇 길드원 상태'],
  params: null,
  expected: null,
});

const 추방남은봇알림 = defineCase({
  tcId: 'BRMO-FN-GUILD-026',
  name: '로비 화면 봇 하나 추방 시 남은 봇 알림에 "… 님이 길드를 떠났습니다" 가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 · 봇 둘 길드원 상태'],
  params: null,
  expected: null,
});

const 추방확인창없음 = defineCase({
  tcId: 'BRMO-FN-GUILD-027',
  name: '로비 화면 봇 줄 [추방] 선택 후 확인 창 대기 시 추방 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드장 · 봇 길드원 상태'],
  params: null,
  expected: null,
});

const 길드장넘김 = defineCase({
  tcId: 'BRMO-FN-GUILD-022',
  name: '로비 화면 길드장 봇에게 길드 탈퇴 시키기 시 내가 길드장으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇이 길드장 · 나 · 세 번째 순서 길드 상태'],
  params: null,
  expected: null,
});

const 탈퇴없음글 = defineCase({
  tcId: 'BRMO-FN-GUILD-019',
  name: '로비 화면 [길드 탈퇴] 선택 시 길드 창이 "아직 길드가 없습니다" 로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드원 상태'],
  params: null,
  expected: null,
});

const 탈퇴확인창없음 = defineCase({
  tcId: 'BRMO-FN-GUILD-020',
  name: '로비 화면 [길드 탈퇴] 선택 후 확인 창 대기 시 탈퇴 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드원 상태'],
  params: null,
  expected: null,
});

const 같은이름다시 = defineCase({
  tcId: 'BRMO-FN-GUILD-023',
  name: '로비 화면 [길드 탈퇴] 선택 후 같은 이름으로 길드 만들기 시 같은 이름으로 길드가 다시 만들어진다',
  platforms: ['android'],
  precondition: ['로비 화면 · 혼자인 길드장 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-094',
  name: '여럿이 든 길드에서 탈퇴 · 추방 · 길드장 넘김 · 마지막 탈퇴를 해 알림과 길드원 목록을 보고 다시 접속해 길드가 남는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [재접속길드, 봇탈퇴알림, 추방빠짐, 추방봇알림, 추방남은봇알림, 추방확인창없음, 길드장넘김, 탈퇴없음글, 탈퇴확인창없음, 같은이름다시],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 안내창 = new 안내창부품(game);
  const 둘째 = 계정('두 번째 플레이어').아이디;
  const 셋째 = 계정('세 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 길드원 = async (됐나: (줄들: 길드원줄[]) => boolean = (줄들) => 줄들.length >= 1): Promise<길드원줄[]> => (await 길드창.열기(game)).길드원기다리기(됐나);
  const 있나 = (줄들: 길드원줄[], 이름: string): boolean => 줄들.some((줄) => 줄.글.includes(이름));
  const 길드장 = (줄들: 길드원줄[]): string => 줄들.find((줄) => 줄.길드장)?.글 ?? '';
  const 내가초대 = async (봇: string): Promise<길드원줄[]> => {
    const 앞 = await 봇기록수(admin, 봇);
    await (await 길드창.열기(game)).초대(봇);
    await 봇기록기다리기(admin, 봇, '님이 길드', 앞);
    await 봇시키기(admin, 봇, `guild_accept:${내이름}`);
    return 길드원((줄들) => 있나(줄들, 봇));
  };
  const 봇초대받기 = async (봇: string): Promise<void> => {
    await 봇시키기(admin, 봇, `guild_invite:${내이름}`);
    const 창 = await 초대창.뜰때까지(game, '길드 초대');
    await 창.수락();
    await 창.닫힐때까지();
  };
  const 길드나가기 = async (): Promise<void> => {
    const 창 = await 길드창.열기(game);
    if (await 창.탈퇴있나()) {
      const 앞 = await 창.위쪽글();
      await 창.탈퇴();
      await 창.위쪽글기다리기(앞);
    }
  };

  await test.cleanup('봇 끄기 · 두 번째 · 세 번째 플레이어와 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('봇 계정과 일반 회원을 기준 상태로 되돌린 뒤 봇 둘이 길드원인 길드의 길드장으로 로비 화면 진입', async () => {
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await GM골드(game, 600);
    await new HUD부품(game).골드수기다리기(600);
    const 창 = await 길드창.열기(game);
    const 앞 = await 창.위쪽글();
    await 창.만들기(내길드);
    await 창.위쪽글기다리기(앞);
    await 봇켜기(admin, '두 번째 플레이어');
    await 봇켜기(admin, '세 번째 플레이어');
    await 내가초대(둘째);
    await 내가초대(셋째);
  });

  await test.case(재접속길드, async () => {
    await test.step('메인 메뉴로 나간 뒤 다시 로그인해 길드 창 진입', async () => {
      await verify('길드원 줄이 3건 표시된다', (await 길드원((줄들) => 줄들.length >= 3)).length, 3, { blocker: true });
      await 메인메뉴로(game);
      await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
      await 로비로(game, admin);
      const 줄들 = await 길드원((그) => 그.length >= 3);
      const 이름 = await verify('길드 창 위쪽에 길드 이름이 그대로 표시된다', (await (await 길드창.열기(game)).위쪽글())?.includes(내길드) ?? false, true);
      const 장 = await verify('길드장 줄에 내가 그대로 표시된다', 길드장(줄들).includes(내이름), true);
      const 목록 = await verify('길드원이 3명 그대로 표시된다', 줄들.length, 3);
      await verify('길드 이름 · 길드장 · 길드원 목록이 그대로 표시된다', 이름 && 장 && 목록, true);
    });
  });

  await test.case(봇탈퇴알림, async () => {
    await test.step('봇 탈퇴 앞 길드원 셋 맞추기', async () => {
      await verify('길드원 줄이 3건 표시된다', (await 길드원((줄들) => 줄들.length >= 3)).length, 3, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('봇 하나에게 길드 탈퇴 시키기', async () => {
      await 봇시키기(admin, 셋째, 'guild_leave');
      await verify('"… 님이 길드를 떠났습니다" 알림이 노출된다', (await hud.알림기다리기(`${셋째} 님이 길드를 떠났습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(추방빠짐, async () => {
    await test.step('봇 줄 [추방] 선택', async () => {
      await verify('길드원 목록에 두 번째 플레이어 줄이 표시된다', 있나(await 길드원((그) => 있나(그, 둘째)), 둘째), true, { blocker: true });
      await (await 길드창.열기(game)).추방(둘째);
      await verify('길드원 목록에서 봇이 빠진다', 있나(await 길드원((그) => !있나(그, 둘째)), 둘째), false);
    });
  });

  await test.case(추방봇알림, async () => {
    await test.step('두 번째 플레이어 봇 다시 길드에 들이기', async () => {
      await verify('길드원 목록에 두 번째 플레이어 줄이 표시된다', 있나(await 내가초대(둘째), 둘째), true, { blocker: true });
    });
    await test.step('봇 줄 [추방] 선택 후 봇 알림 대기', async () => {
      const 앞 = await 봇기록수(admin, 둘째);
      await (await 길드창.열기(game)).추방(둘째);
      await verify(
        '봇 알림에 "길드 ’…’에서 추방되었습니다" 오류가 노출된다',
        await 봇기록기다리기(admin, 둘째, `길드 ’${내길드}’에서 추방되었습니다`, 앞).then(
          () => true,
          () => false,
        ),
        true,
      );
    });
  });

  await test.case(추방남은봇알림, async () => {
    await test.step('봇 둘 다시 길드에 들이기', async () => {
      await 내가초대(둘째);
      await 내가초대(셋째);
      await verify('길드원 줄이 3건 표시된다', (await 길드원((줄들) => 줄들.length >= 3)).length, 3, { blocker: true });
    });
    await test.step('봇 하나 추방', async () => {
      const 앞 = await 봇기록수(admin, 둘째);
      await (await 길드창.열기(game)).추방(셋째);
      await verify(
        '남은 봇 알림에 "… 님이 길드를 떠났습니다" 가 노출된다',
        await 봇기록기다리기(admin, 둘째, `${셋째} 님이 길드를 떠났습니다`, 앞).then(
          () => true,
          () => false,
        ),
        true,
      );
    });
  });

  await test.case(추방확인창없음, async () => {
    await test.step('봇 줄 [추방] 선택 후 확인 창 대기', async () => {
      await verify('길드원 목록에 두 번째 플레이어 줄이 표시된다', 있나(await 길드원((그) => 있나(그, 둘째)), 둘째), true, { blocker: true });
      await (await 길드창.열기(game)).추방(둘째);
      await 길드원((그) => !있나(그, 둘째));
      await verify('추방 확인 창이 노출되지 않는다', await 안내창.떴나(), false);
    });
  });

  await test.case(길드장넘김, async () => {
    await test.step('두 번째 플레이어 봇이 길드장인 3명 길드 만들기', async () => {
      await 길드나가기();
      let 앞 = await 봇기록수(admin, 둘째);
      await 봇시키기(admin, 둘째, 'gm:gold 600');
      await 봇기록기다리기(admin, 둘째, '[GM] gold 600', 앞);
      앞 = await 봇기록수(admin, 둘째);
      await 봇시키기(admin, 둘째, `guild_create:${봇길드}`);
      await 봇기록기다리기(admin, 둘째, '길드 창설 완료', 앞);
      await 봇초대받기(둘째);
      await 길드원((줄들) => 줄들.length >= 2);
      const 앞셋 = await 봇기록수(admin, 셋째);
      await 봇시키기(admin, 둘째, `guild_invite:${셋째}`);
      await 봇기록기다리기(admin, 셋째, '님이 길드', 앞셋);
      await 봇시키기(admin, 셋째, `guild_accept:${둘째}`);
      const 줄들 = await 길드원((그) => 그.length >= 3);
      await verify('두 번째 플레이어 봇이 길드장으로 표시된다', 길드장(줄들).includes(둘째), true, { blocker: true });
    });
    await test.step('길드장 봇에게 길드 탈퇴 시키기', async () => {
      await 봇시키기(admin, 둘째, 'guild_leave');
      await verify('내가 길드장으로 표시된다', 길드장(await 길드원((그) => 길드장(그).includes(내이름))).includes(내이름), true);
    });
  });

  await test.case(탈퇴없음글, async () => {
    await test.step('세 번째 플레이어 봇이 길드장인 길드에 길드원으로 들기', async () => {
      await 길드나가기();
      await 봇초대받기(셋째);
      const 줄들 = await 길드원((그) => 그.length >= 2);
      await verify('길드장 줄에 내가 표시되지 않는다', 길드장(줄들).includes(내이름), false, { blocker: true });
    });
    await test.step('[길드 탈퇴] 선택', async () => {
      const 창 = await 길드창.열기(game);
      const 앞 = await 창.위쪽글();
      await 창.탈퇴();
      await verify('길드 창이 "아직 길드가 없습니다" 로 변경된다', (await 창.위쪽글기다리기(앞))?.startsWith('아직 길드가 없습니다') ?? false, true);
    });
  });

  await test.case(탈퇴확인창없음, async () => {
    await test.step('세 번째 플레이어 봇 길드에 다시 길드원으로 들기', async () => {
      await 봇초대받기(셋째);
      const 줄들 = await 길드원((그) => 그.length >= 2);
      await verify('길드장 줄에 내가 표시되지 않는다', 길드장(줄들).includes(내이름), false, { blocker: true });
    });
    await test.step('[길드 탈퇴] 선택 후 확인 창 대기', async () => {
      const 창 = await 길드창.열기(game);
      const 앞 = await 창.위쪽글();
      await 창.탈퇴();
      await 창.위쪽글기다리기(앞);
      await verify('탈퇴 확인 창이 노출되지 않는다', await 안내창.떴나(), false);
    });
  });

  await test.case(같은이름다시, async () => {
    await test.step('혼자인 길드장 길드 만들기', async () => {
      await 길드나가기();
      await GM골드(game, 1100);
      await new HUD부품(game).골드수기다리기(1100);
      const 창 = await 길드창.열기(game);
      const 앞 = await 창.위쪽글();
      await 창.만들기(다시길드);
      await 창.위쪽글기다리기(앞);
      await verify('길드원 줄이 1건 표시된다', (await 길드원()).length, 1, { blocker: true });
    });
    await test.step('[길드 탈퇴] 선택 후 같은 이름으로 길드 만들기', async () => {
      const 창 = await 길드창.열기(game);
      const 앞 = await 창.위쪽글();
      await 창.탈퇴();
      const 빈 = await 창.위쪽글기다리기(앞);
      await 창.만들기(다시길드);
      await verify('같은 이름으로 길드가 다시 만들어진다', (await 창.위쪽글기다리기(빈))?.includes(다시길드) ?? false, true);
    });
  });
});
