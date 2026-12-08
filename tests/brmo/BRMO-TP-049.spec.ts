import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 봇모두끄기, 봇시키기, 봇켜기, 서버상태 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 장면, 창모두닫기 } from './helpers/scene.helper.js';
import { 초대창 } from './pages/invite.page.js';
import { 설정창 } from './pages/settings.page.js';
import { 상점창 } from './pages/shop.page.js';

const 설정열기 = defineCase({
  tcId: 'BRMO-FN-SETTING-001',
  name: '던전 화면 오른쪽 위 톱니바퀴 선택 시 [Settings] 설정 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 던전구매 = defineCase({
  tcId: 'BRMO-FN-SHOP-005',
  name: '던전 화면 메뉴 [상점] 선택 후 [구매] 버튼 영역 진입 시 던전에서도 [상점] 창 [구매] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: z.object({
    상품: z.string().min(1).describe('[구매] 버튼을 볼 상품 이름 — 보유 골드로 살 수 있는 상점 상품').default('체력 물약'),
  }),
  expected: null,
});

const 내렸다올리기 = defineCase({
  tcId: 'BRMO-FN-DUP-007',
  name: '던전 화면 앱을 내렸다가 30초 뒤 다시 올리기 시 던전 화면이 그대로 노출되고 접속이 이어진다',
  platforms: ['android'],
  precondition: ['던전 화면'],
  params: null,
  expected: null,
});

const 파티초대창 = defineCase({
  tcId: 'BRMO-FN-SCREEN-017',
  name: '던전 화면 봇에게 파티 초대 시키기 시 던전 화면에 [파티 초대] 초대 창이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 두 번째 플레이어 봇 접속 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-049',
  name: '던전에서 톱니바퀴로 설정 창을 열고 앱을 내렸다 올려 접속이 이어지는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [설정열기, 던전구매, 내렸다올리기, 파티초대창],
});

test(procedure, async ({ game, driver, admin, params }) => {
  const 열림 = <T>(p: Promise<T>): Promise<T | null> =>
    p.then(
      (v) => v,
      () => null,
    );

  await test.cleanup('켜 둔 봇 끄기 · 열린 창 닫기', async () => {
    await 봇모두끄기(admin);
    if ((await 장면(game)) !== '모름') await 창모두닫기(game);
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 던전들어가기(game, 0);
  });

  await test.case(설정열기, async () => {
    await test.step('오른쪽 위 톱니바퀴 선택', async () => {
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 창 = await 열림(설정창.열기(game));
      await verify('[Settings] 설정 창이 노출된다', 창 !== null, true);
      await 창?.닫기();
    });
  });

  await test.case(던전구매, async ({ params: 입력 }) => {
    await test.step('메뉴 [상점] 선택 후 [구매] 버튼 영역 진입', async () => {
      await 창모두닫기(game);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 상점 = await 상점창.열기(game);
      await 상점.줄보이게(입력.상품);
      await verify('던전에서도 [상점] 창 [구매] 버튼이 활성화된다', await 상점.구매버튼눌림(입력.상품), true);
      await 상점.닫기();
    });
  });

  await test.case(내렸다올리기, async () => {
    await test.step('앱을 내렸다가 30초 뒤 다시 올리기', async () => {
      await 창모두닫기(game);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      await 뒤로보냈다오기(driver, 30);
      const 돌아옴 = await game.waitForValue('/BossRoomHudCanvas/Hero Action Bar/Button0', 'UIHUDButton.interactable', true, { timeoutMs: 120_000 }).then(
        () => true,
        () => false,
      );
      const 화면그대로 = await verify('던전 화면이 그대로 노출된다', 돌아옴 && (await 장면(game)) === 'BossRoom', true);
      const 상태 = await 서버상태(admin);
      const 접속 = await verify('서버 접속이 이어진다', 상태.scene === 'BossRoom' && 상태.clients >= 1, true);
      await verify('던전 화면이 그대로 노출되고 접속이 이어진다', 화면그대로 && 접속, true);
    });
  });

  await test.case(파티초대창, async () => {
    await test.step('봇에게 파티 초대 시키기', async () => {
      const 봇 = await 봇켜기(admin, '두 번째 플레이어');
      const 상태 = await 서버상태(admin);
      const 나 = 상태.players.find((p) => !p.bot);
      await verify('두 번째 플레이어 봇이 접속 상태로 표시된다', 상태.bots.length >= 1 && 나 !== undefined, true, { blocker: true });
      await 봇시키기(admin, 봇, `party_invite:${나?.name ?? ''}`);
      const 창 = await 열림(초대창.뜰때까지(game, '파티 초대', 15_000));
      await verify('던전 화면에 [파티 초대] 초대 창이 노출된다', 창 !== null, true);
    });
  });
});
