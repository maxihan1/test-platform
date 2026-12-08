import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 알림없을때까지 } from './helpers/read.helper.js';
import { 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 접속끊기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로그인하기, 로비로, 메인메뉴로 } from './helpers/scene.helper.js';
import { type 목록구역, 친구파티창 } from './pages/friend.page.js';
import { 초대창 } from './pages/invite.page.js';

const 나가기알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-014',
  name: '로비 화면 [파티 나가기] 선택 시 "파티를 떠났습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 둘과 3명 파티 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 봇나감알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-015',
  name: '로비 화면 봇 하나에게 파티 나가기 시키기 시 "… 님이 파티를 떠났습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 둘과 3명 파티 상태'],
  params: null,
  expected: null,
});

const 파티없음변경 = defineCase({
  tcId: 'BRMO-FN-PARTY-016',
  name: '로비 화면 봇에게 파티 나가기 시키기 시 친구 · 파티 창 파티가 "파티 없음" 으로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 하나와 2명 파티 상태'],
  params: null,
  expected: null,
});

const 해산알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-017',
  name: '로비 화면 봇이 파티를 나간 뒤 알림 대기 시 "파티가 해산되었습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 하나와 2명 파티 상태'],
  params: null,
  expected: null,
});

const 파티장넘김 = defineCase({
  tcId: 'BRMO-FN-PARTY-008',
  name: '로비 화면 파티장 봇에게 파티 나가기 시키기 시 내가 파티장으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇이 파티장 · 나 · 세 번째 플레이어 순서 3명 파티 상태'],
  params: null,
  expected: null,
});

const 끊김나감알림 = defineCase({
  tcId: 'BRMO-FN-PARTY-019',
  name: '로비 화면 봇 하나 접속 끊기 시 "… 님이 파티를 떠났습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 둘과 3명 파티 상태'],
  params: null,
  expected: null,
});

const 내끊김 = defineCase({
  tcId: 'BRMO-FN-PARTY-018',
  name: '로비 화면 내 접속 끊기 시 남은 봇들이 받은 알림에 내가 파티를 떠난 알림이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 둘과 3명 파티 상태'],
  params: null,
  expected: null,
});

const 재접속파티없음 = defineCase({
  tcId: 'BRMO-FN-PARTY-020',
  name: '로비 화면 메인 메뉴로 나간 뒤 다시 로그인해 친구 · 파티 창 진입 시 "파티 없음" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇과 파티 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-086',
  name: '셋이 든 파티에서 나가고 해산되는 알림을 보고, 파티원이 접속을 끊을 때와 내가 다시 접속할 때 파티가 어떻게 되는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [나가기알림, 봇나감알림, 파티없음변경, 해산알림, 파티장넘김, 끊김나감알림, 내끊김, 재접속파티없음],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 둘째 = 계정('두 번째 플레이어').아이디;
  const 셋째 = 계정('세 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 인원 = (구역: 목록구역): number => Number(/파티 (\d)\/4/.exec(구역.파티머리 ?? '')?.[1] ?? 0);
  const 파티장줄 = (구역: 목록구역): 목록구역['파티원줄들'][number] | undefined => 구역.파티원줄들.find((줄) => 줄.글.includes('★'));
  const 파티구역 = async (됐나: (구역: 목록구역) => boolean): Promise<목록구역> => (await 친구파티창.열기(game)).구역기다리기(됐나, 15_000);
  const 내가초대 = async (봇: string, 바람인원: number): Promise<목록구역> => {
    const 앞 = await 봇기록수(admin, 봇);
    await (await 친구파티창.열기(game)).파티초대(봇);
    await 봇기록기다리기(admin, 봇, '파티에 초대했습니다', 앞);
    await 봇시키기(admin, 봇, `party_accept:${내이름}`);
    return 파티구역((구역) => 인원(구역) === 바람인원);
  };

  await test.cleanup('봇 끄기 · 두 번째 · 세 번째 플레이어와 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('봇 계정과 일반 회원을 기준 상태로 되돌린 뒤 두 번째 · 세 번째 플레이어 봇이 접속한 로비 화면 진입', async () => {
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '두 번째 플레이어');
    await 봇켜기(admin, '세 번째 플레이어');
  });

  await test.case(나가기알림, async () => {
    await test.step('봇 둘과 3명 파티 만들기', async () => {
      await 내가초대(둘째, 2);
      await verify('파티 인원이 3명으로 표시된다', 인원(await 내가초대(셋째, 3)), 3, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('[파티 나가기] 선택', async () => {
      await (await 친구파티창.열기(game)).파티나가기();
      await verify('"파티를 떠났습니다" 알림이 노출된다', (await hud.알림모으기(5_000)).includes('파티를 떠났습니다'), true);
    });
  });

  await test.case(봇나감알림, async () => {
    await test.step('봇 둘과 3명 파티 다시 만들기', async () => {
      await 봇시키기(admin, 셋째, 'party_leave');
      await 내가초대(둘째, 2);
      await verify('파티 인원이 3명으로 표시된다', 인원(await 내가초대(셋째, 3)), 3, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('봇 하나에게 파티 나가기 시키기', async () => {
      await 봇시키기(admin, 셋째, 'party_leave');
      await verify('"… 님이 파티를 떠났습니다" 알림이 노출된다', (await hud.알림기다리기(`${셋째} 님이 파티를 떠났습니다`, 10_000)) !== null, true);
    });
  });

  await test.case(파티없음변경, async () => {
    await test.step('봇에게 파티 나가기 시키기', async () => {
      await verify('파티 인원이 2명으로 표시된다', 인원(await 파티구역((구역) => 인원(구역) === 2)), 2, { blocker: true });
      await 봇시키기(admin, 둘째, 'party_leave');
      const 구역 = await 파티구역((그) => 그.파티머리 === '파티 없음');
      await verify('친구 · 파티 창 파티가 "파티 없음" 으로 변경된다', 구역.파티머리, '파티 없음');
    });
  });

  await test.case(해산알림, async () => {
    await test.step('봇 하나와 2명 파티 다시 만들기', async () => {
      await verify('파티 인원이 2명으로 표시된다', 인원(await 내가초대(둘째, 2)), 2, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('봇이 파티를 나간 뒤 알림 대기', async () => {
      await 봇시키기(admin, 둘째, 'party_leave');
      await verify('"파티가 해산되었습니다" 알림이 노출된다', (await hud.알림기다리기('파티가 해산되었습니다', 10_000)) !== null, true);
    });
  });

  await test.case(파티장넘김, async () => {
    await test.step('두 번째 플레이어 봇이 파티장인 3명 파티 만들기', async () => {
      await 파티구역((구역) => 구역.파티머리 === '파티 없음');
      await 봇시키기(admin, 둘째, `party_invite:${내이름}`);
      const 초대 = await 초대창.뜰때까지(game, '파티 초대');
      await 초대.수락();
      await 초대.닫힐때까지();
      await 파티구역((구역) => 인원(구역) === 2);
      const 앞 = await 봇기록수(admin, 셋째);
      await 봇시키기(admin, 둘째, `party_invite:${셋째}`);
      await 봇기록기다리기(admin, 셋째, '파티에 초대했습니다', 앞);
      await 봇시키기(admin, 셋째, `party_accept:${둘째}`);
      const 구역 = await 파티구역((그) => 인원(그) === 3);
      await verify('두 번째 플레이어 봇이 파티장으로 표시된다', 파티장줄(구역)?.글.includes(둘째) ?? false, true, { blocker: true });
    });
    await test.step('파티장 봇에게 파티 나가기 시키기', async () => {
      await 봇시키기(admin, 둘째, 'party_leave');
      const 구역 = await 파티구역((그) => 파티장줄(그)?.글.includes(내이름) ?? false);
      await verify('내가 파티장으로 표시된다', 파티장줄(구역)?.글.includes(내이름) ?? false, true);
    });
  });

  await test.case(끊김나감알림, async () => {
    await test.step('접속 끊기 앞 봇 둘과 3명 파티 맞추기', async () => {
      await verify('파티 인원이 3명으로 표시된다', 인원(await 내가초대(둘째, 3)), 3, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('봇 하나 접속 끊기', async () => {
      await 접속끊기(admin, '세 번째 플레이어');
      await verify('"… 님이 파티를 떠났습니다" 알림이 노출된다', (await hud.알림기다리기(`${셋째} 님이 파티를 떠났습니다`, 15_000)) !== null, true);
    });
  });

  await test.case(내끊김, async () => {
    await test.step('세 번째 플레이어 봇을 다시 켜 3명 파티 맞추기', async () => {
      await 봇켜기(admin, '세 번째 플레이어');
      await verify('파티 인원이 3명으로 표시된다', 인원(await 내가초대(셋째, 3)), 3, { blocker: true });
    });
    await test.step('내 접속 끊기', async () => {
      const 앞둘 = await 봇기록수(admin, 둘째);
      const 앞셋 = await 봇기록수(admin, 셋째);
      await 접속끊기(admin, '일반 회원');
      const 글 = `${내이름} 님이 파티를 떠났습니다`;
      const 둘 = await verify(
        '두 번째 플레이어 봇 알림에 내가 파티를 떠난 알림이 표시된다',
        await 봇기록기다리기(admin, 둘째, 글, 앞둘).then(
          () => true,
          () => false,
        ),
        true,
      );
      const 셋 = await verify(
        '세 번째 플레이어 봇 알림에 내가 파티를 떠난 알림이 표시된다',
        await 봇기록기다리기(admin, 셋째, 글, 앞셋).then(
          () => true,
          () => false,
        ),
        true,
      );
      await verify('남은 봇들이 받은 알림에 내가 파티를 떠난 알림이 표시된다', 둘 && 셋, true);
    });
  });

  await test.case(재접속파티없음, async () => {
    await test.step('다시 로그인해 봇과 2명 파티 만들기', async () => {
      await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
      await 로비로(game, admin);
      await 봇시키기(admin, 셋째, 'party_leave');
      await verify('파티 인원이 2명으로 표시된다', 인원(await 내가초대(둘째, 2)), 2, { blocker: true });
    });
    await test.step('메인 메뉴로 나간 뒤 다시 로그인해 친구 · 파티 창 진입', async () => {
      await 메인메뉴로(game);
      await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
      await 로비로(game, admin);
      const 구역 = await 파티구역((그) => 그.파티머리 !== '파티 없음');
      await verify('"파티 없음" 문구가 노출된다', 구역.파티머리, '파티 없음');
    });
  });
});
