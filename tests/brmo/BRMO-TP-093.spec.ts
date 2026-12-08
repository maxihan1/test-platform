import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 알림없을때까지, 초대창문구기다리기, 초대창수기다리기 } from './helpers/read.helper.js';
import { GM골드, 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 길드창 } from './pages/guild.page.js';
import { 초대창 } from './pages/invite.page.js';

const 둘째길드 = 'QA봇길드B';
const 셋째길드 = 'QA봇길드C';

const 길드초대창 = defineCase({
  tcId: 'BRMO-FN-GUILD-012',
  name: '로비 화면 두 번째 플레이어 봇에게 길드 초대 시키기 시 [길드 초대] 초대 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 길드 없음 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 길드초대문구 = defineCase({
  tcId: 'BRMO-FN-GUILD-013',
  name: '로비 화면 [길드 초대] 초대 창 진입 시 초대 창에 "… 님이 길드 ’…’에 초대했습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 길드 초대 받은 상태'],
  params: null,
  expected: null,
});

const 새길드초대창 = defineCase({
  tcId: 'BRMO-FN-GUILD-015',
  name: '로비 화면 세 번째 플레이어 봇에게 길드 초대 시키기 시 앞 초대 창이 닫히고 새 초대 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 길드 초대 창 노출 상태'],
  params: null,
  expected: null,
});

const 길드사라짐 = defineCase({
  tcId: 'BRMO-FN-GUILD-042',
  name: '로비 화면 봇이 길드를 없앤 뒤 초대 창 [수락] 선택 시 "초대한 길드를 찾지 못했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 길드 초대 받은 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 이미다른길드 = defineCase({
  tcId: 'BRMO-FN-GUILD-043',
  name: '로비 화면 초대 창 [수락] 선택 시 "이미 길드에 들어가 있습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 봇 길드 초대 받은 뒤 다른 길드에 든 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-093',
  name: '두 번째 플레이어 봇이 길드장인 길드의 초대를 받아 초대 창을 보고, 새 초대를 받거나 길드가 사라진 뒤 · 다른 길드에 든 뒤 수락해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [길드초대창, 길드초대문구, 새길드초대창, 길드사라짐, 이미다른길드],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 둘째 = 계정('두 번째 플레이어').아이디;
  const 셋째 = 계정('세 번째 플레이어').아이디;
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 초대떴나 = async (): Promise<boolean> =>
    초대창.뜰때까지(game, '길드 초대').then(
      () => true,
      () => false,
    );
  const 문구창떴나 = async (든글: string, 한도ms?: number): Promise<boolean> =>
    초대창문구기다리기(game, '길드 초대', 든글, 한도ms).then(
      () => true,
      () => false,
    );
  const 봇길드만들기 = async (봇: string, 이름: string): Promise<void> => {
    let 앞 = await 봇기록수(admin, 봇);
    await 봇시키기(admin, 봇, 'gm:gold 600');
    await 봇기록기다리기(admin, 봇, '[GM] gold 600', 앞);
    앞 = await 봇기록수(admin, 봇);
    await 봇시키기(admin, 봇, `guild_create:${이름}`);
    await 봇기록기다리기(admin, 봇, '길드 창설 완료', 앞);
  };
  const 초대모두거절 = async (): Promise<void> => {
    for (let 번 = 0; 번 < 5 && (await 초대창.수(game, '길드 초대')) > 0; 번++) {
      const 창 = await 초대창.뜰때까지(game, '길드 초대');
      await 창.거절();
      await 창.닫힐때까지();
    }
  };

  await test.cleanup('봇 끄기 · 두 번째 · 세 번째 플레이어와 일반 회원 기준 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('봇 계정과 일반 회원을 기준 상태로 되돌린 뒤 길드장 봇 둘이 접속한 로비 화면 진입', async () => {
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '두 번째 플레이어');
    await 봇켜기(admin, '세 번째 플레이어');
    await 봇길드만들기(둘째, 둘째길드);
    await 봇길드만들기(셋째, 셋째길드);
  });

  await test.case(길드초대창, async () => {
    await test.step('두 번째 플레이어 봇에게 길드 초대 시키기', async () => {
      await verify('길드 이름 입력칸이 노출된다', await (await 길드창.열기(game)).이름칸있나(), true, { blocker: true });
      await 봇시키기(admin, 둘째, `guild_invite:${내이름}`);
      await verify('[길드 초대] 초대 창이 노출된다', await 초대떴나(), true);
    });
  });

  await test.case(길드초대문구, async () => {
    await test.step('[길드 초대] 초대 창 진입', async () => {
      await verify('받은 [길드 초대] 초대 창이 1개 이상 노출된다', await 초대떴나(), true, { blocker: true });
      const 창 = await 초대창.뜰때까지(game, '길드 초대');
      await verify('초대 창에 "… 님이 길드 ’…’에 초대했습니다" 문구가 노출된다', await 창.문구(), `${둘째} 님이 길드 ’${둘째길드}’에 초대했습니다`);
    });
  });

  await test.case(새길드초대창, async () => {
    await test.step('세 번째 플레이어 봇에게 길드 초대 시키기', async () => {
      await verify('두 번째 플레이어 봇의 [길드 초대] 초대 창이 노출된다', await 문구창떴나(둘째, 5_000), true, { blocker: true });
      await 봇시키기(admin, 셋째, `guild_invite:${내이름}`);
      const 새 = await verify('새 초대 창이 노출된다', await 문구창떴나(셋째), true);
      const 앞닫힘 = await verify('앞 초대 창이 닫힌다', await 초대창수기다리기(game, '길드 초대', 1, 5_000), 1);
      await verify('앞 초대 창이 닫히고 새 초대 창이 노출된다', 새 && 앞닫힘, true);
    });
  });

  await test.case(길드사라짐, async () => {
    await test.step('떠 있는 초대 창을 닫고 두 번째 플레이어 봇 길드 초대 받기', async () => {
      await 초대모두거절();
      await 봇시키기(admin, 둘째, `guild_invite:${내이름}`);
      await verify('두 번째 플레이어 봇의 [길드 초대] 초대 창이 노출된다', await 문구창떴나(둘째), true, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('봇이 길드를 없앤 뒤 초대 창 [수락] 선택', async () => {
      const 앞 = await 봇기록수(admin, 둘째);
      await 봇시키기(admin, 둘째, 'guild_leave');
      await 봇시키기(admin, 둘째, 'gm:gold 600');
      await 봇기록기다리기(admin, 둘째, '[GM] gold 600', 앞);
      const 창 = await 초대창문구기다리기(game, '길드 초대', 둘째);
      await 창.수락();
      await verify('"초대한 길드를 찾지 못했습니다" 알림이 노출된다', (await hud.알림기다리기('초대한 길드를 찾지 못했습니다', 10_000)) !== null, true);
    });
  });

  await test.case(이미다른길드, async () => {
    await test.step('두 번째 플레이어 봇 길드 초대를 받은 뒤 내 길드 만들기', async () => {
      await 초대모두거절();
      await 봇길드만들기(둘째, 둘째길드);
      await GM골드(game, 600);
      await new HUD부품(game).골드수기다리기(600);
      const 창 = await 길드창.열기(game);
      await 창.이름넣기('QA길드T93');
      const 앞 = await 창.위쪽글();
      await 봇시키기(admin, 둘째, `guild_invite:${내이름}`);
      await 초대창.뜰때까지(game, '길드 초대');
      await 창.만들기누르기();
      await 창.위쪽글기다리기(앞);
      await verify('내 길드 초대 칸이 노출된다', await 창.초대칸있나(), true, {
        blocker: true,
      });
      await verify('받은 [길드 초대] 초대 창이 1개 이상 노출된다', await 초대떴나(), true, { blocker: true });
      await 알림없을때까지(game);
    });
    await test.step('초대 창 [수락] 선택', async () => {
      await (await 초대창.뜰때까지(game, '길드 초대')).수락();
      await verify('"이미 길드에 들어가 있습니다" 알림이 노출된다', (await hud.알림기다리기('이미 길드에 들어가 있습니다', 10_000)) !== null, true);
    });
  });
});
