import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM모두처치, GM체력, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 던전들어가기, 로비로 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 오류문구 = '던전에서 살아 있을 때만 쓸 수 있습니다';

const 로비사용 = defineCase({
  tcId: 'BRMO-FN-POTION-008',
  name: '로비 가방 창 [체력 물약] 줄 [사용] 버튼 선택 시 "던전에서 살아 있을 때만 쓸 수 있습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 보유 · 가방 창 노출 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 물약수그대로 = defineCase({
  tcId: 'BRMO-FN-POTION-011',
  name: '로비 가방 창 [사용] 선택 후 물약 수 대기 시 오류 알림 "던전에서 살아 있을 때만 쓸 수 있습니다" 가 노출되고 물약 수는 3개 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 3개 · 가방 창 노출 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 던전사용 = defineCase({
  tcId: 'BRMO-FN-ITEM-007',
  name: '던전 화면 가방 창 [체력 물약] [사용] 선택 시 내 영웅 체력이 회복된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 300 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-057',
  name: '로비 가방 창에서 체력 물약 [사용]을 눌러 거절 알림과 물약 수를 보고, 던전에 들어가 물약을 써서 체력이 회복되는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [로비사용, 물약수그대로, 던전사용],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const hud = new HUD부품(game);

  await test.cleanup('일반 회원 계정 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('기준 상태 일반 회원 로그인 후 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(로비사용, async () => {
    await test.step('[체력 물약] 줄 [사용] 버튼 선택', async () => {
      const 가방 = await 가방창.열기(game);
      await verify('가방에 [체력 물약] 줄이 있는 채 표시된다', (await 가방.이름줄들('체력 물약')).length > 0, true, { blocker: true });
      await 가방.사용('체력 물약');
      await verify('"던전에서 살아 있을 때만 쓸 수 있습니다" 오류 알림이 노출된다', (await hud.알림기다리기(오류문구)) !== null, true);
    });
  });

  await test.case(물약수그대로, async () => {
    await test.step('로비에서 [사용] 선택 후 물약 수 대기', async () => {
      await hud.알림모으기(4_000);
      const 가방 = await 가방창.열기(game);
      await verify('가방에 체력 물약이 3개 표시된다', await 가방.개수('체력 물약'), 3, { blocker: true });
      await 가방.사용('체력 물약');
      const 알림 = await verify('오류 알림 "던전에서 살아 있을 때만 쓸 수 있습니다" 가 노출된다', (await hud.알림기다리기(오류문구)) !== null, true);
      const 수 = await verify('물약 수가 3개 그대로 표시된다', await 가방.개수('체력 물약'), 3);
      await verify('오류 알림 "던전에서 살아 있을 때만 쓸 수 있습니다" 가 노출되고 물약 수는 3개 그대로 표시된다', 알림 && 수, true);
    });
  });

  await test.case(던전사용, async () => {
    await test.step('던전에 들어가 적을 치우고 체력 300 설정', async () => {
      await 던전들어가기(game);
      const 던전 = await 던전화면.뜰때까지(game);
      await GM모두처치(game);
      await GM체력(game, 300);
      await verify('내 영웅 체력이 300 으로 맞춰진 채 표시된다', await 던전.체력(), 300, { blocker: true });
    });
    await test.step('가방 창 [체력 물약] [사용] 선택', async () => {
      const 던전 = await 던전화면.뜰때까지(game);
      const 가방 = await 가방창.열기(game);
      await 가방.사용('체력 물약');
      const 뒤 = await 던전.내체력바뀔때까지(300);
      await verify('내 영웅 체력이 회복된다', 뒤 > 300, true);
    });
  });
});
