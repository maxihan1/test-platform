import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 물약수맞추기 } from './helpers/dungeon.helper.js';
import { GM모두처치, GM체력, GM회복, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로그인하기, 로비로, 창모두닫기 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 절반회복 = defineCase({
  tcId: 'BRMO-FN-POTION-001',
  name: '던전 화면 탱커 체력 100 상태 물약 버튼 선택 시 내 영웅 체력이 700 으로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 탱커 체력 100 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 기본체력상한 = defineCase({
  tcId: 'BRMO-FN-POTION-002',
  name: '던전 화면 탱커 체력 1,000 상태 물약 버튼으로 체력 물약 사용 시 내 영웅 체력이 1,200 으로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 탱커 체력 1,000 상태'],
  params: null,
  expected: null,
});

const 가득일때 = defineCase({
  tcId: 'BRMO-FN-DMG-002',
  name: '던전 화면 체력 가득 상태에서 물약 버튼 선택 시 내 영웅 체력이 1,200 그대로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 탱커 체력 1,200 상태'],
  params: null,
  expected: null,
});

const 물약버튼회복 = defineCase({
  tcId: 'BRMO-FN-POTION-003',
  name: '던전 화면 "물약 n" 버튼 선택 시 내 영웅 체력이 늘어난다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 300 상태'],
  params: null,
  expected: null,
});

const 가방사용회복 = defineCase({
  tcId: 'BRMO-FN-POTION-004',
  name: '던전 화면 가방 창 [체력 물약] 줄 [사용] 버튼 선택 시 내 영웅 체력이 늘어난다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 300 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 하나줄기 = defineCase({
  tcId: 'BRMO-FN-POTION-006',
  name: '던전 화면 물약 버튼으로 1번 사용 시 체력 물약 수가 1개 줄어든다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 물약 보유 상태'],
  params: null,
  expected: null,
});

const 사용알림 = defineCase({
  tcId: 'BRMO-FN-POTION-007',
  name: '던전 화면 물약 버튼으로 사용 후 알림 대기 시 "체력 물약 사용" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 물약 보유 상태'],
  params: null,
  expected: null,
});

const 묶음하나 = defineCase({
  tcId: 'BRMO-FN-BAG-018',
  name: '던전 화면 가방 창 묶음 줄 [사용] 선택 시 묶음 수가 1개만 줄어든다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 물약 묶음 보유 · 가방 창 노출 상태'],
  params: null,
  expected: null,
});

const 연속두번 = defineCase({
  tcId: 'BRMO-FN-POTION-005',
  name: '던전 화면 체력 물약 2개 보유 상태 물약 버튼 2번 바로 이어 선택 시 체력 물약이 2개 모두 쓰여 0개로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 물약 2개 보유 상태'],
  params: null,
  expected: null,
});

const 물약없음 = defineCase({
  tcId: 'BRMO-FN-POTION-010',
  name: '던전 화면 체력 물약 0개에서 물약 버튼 선택 시 "체력 물약이 없습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 물약 0개 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-056',
  name: '던전에서 체력을 낮춰 물약 버튼과 가방 [사용]으로 체력 물약을 쓰며 회복량 · 개수 · 알림을 보고 물약을 다 쓴다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [절반회복, 기본체력상한, 가득일때, 물약버튼회복, 가방사용회복, 하나줄기, 사용알림, 묶음하나, 연속두번, 물약없음],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기(물약 · 골드 · 레벨)', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입 · 적 치우기', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 던전들어가기(game, 0);
    await GM모두처치(game);
  });

  const 체력맞추기 = async (체력: number): Promise<number> => {
    await 창모두닫기(game);
    if ((await 화면.물약수()) < 1) await 물약수맞추기(game, 1);
    await GM체력(game, 체력);
    return 화면.체력();
  };

  await test.case(절반회복, async () => {
    await test.step('물약 버튼 선택', async () => {
      await verify('내 영웅 체력이 100 으로 표시된다', await 체력맞추기(100), 100, { blocker: true });
      await 화면.물약누르기();
      await verify('내 영웅 체력이 700 으로 표시된다', await 화면.내체력바뀔때까지(100), 700);
    });
  });

  await test.case(기본체력상한, async () => {
    await test.step('물약 버튼으로 체력 물약 사용', async () => {
      await verify('내 영웅 체력이 1,000 으로 표시된다', await 체력맞추기(1000), 1000, { blocker: true });
      await 화면.물약누르기();
      await verify('내 영웅 체력이 1,200 으로 표시된다', await 화면.내체력바뀔때까지(1000), 1200);
    });
  });

  await test.case(가득일때, async () => {
    await test.step('체력 가득 상태에서 물약 버튼 선택', async () => {
      await 창모두닫기(game);
      if ((await 화면.물약수()) < 1) await 물약수맞추기(game, 1);
      await GM회복(game);
      await verify('내 영웅 체력이 1,200 으로 표시된다', await 화면.체력(), 1200, { blocker: true });
      await 화면.물약누르기();
      const 뒤 = await 화면.내체력바뀔때까지(1200, 3_000).then(
        (v) => v,
        () => 1200,
      );
      await verify('내 영웅 체력이 1,200 그대로 표시된다', 뒤, 1200);
    });
  });

  await test.case(물약버튼회복, async () => {
    await test.step('던전 화면 "물약 n" 버튼 선택', async () => {
      await verify('내 영웅 체력이 300 으로 표시된다', await 체력맞추기(300), 300, { blocker: true });
      await 화면.물약누르기();
      await verify('내 영웅 체력이 늘어난다', (await 화면.내체력바뀔때까지(300)) > 300, true);
    });
  });

  await test.case(가방사용회복, async () => {
    await test.step('[체력 물약] 줄 [사용] 버튼 선택', async () => {
      await verify('내 영웅 체력이 300 으로 표시된다', await 체력맞추기(300), 300, { blocker: true });
      const 가방 = await 가방창.열기(game);
      await 가방.사용('체력 물약');
      await verify('내 영웅 체력이 늘어난다', (await 화면.내체력바뀔때까지(300)) > 300, true);
      await 가방.닫기();
    });
  });

  await test.case(하나줄기, async () => {
    await test.step('물약 버튼으로 1번 사용', async () => {
      await verify('내 영웅 체력이 300 으로 표시된다', await 체력맞추기(300), 300, { blocker: true });
      const 앞 = await 화면.물약수();
      await 화면.물약누르기();
      await 화면.내체력바뀔때까지(300);
      await verify('체력 물약 수가 1개 줄어든다', await 화면.물약수(), 앞 - 1);
    });
  });

  await test.case(사용알림, async () => {
    await test.step('물약 버튼으로 사용 후 알림 대기', async () => {
      await verify('내 영웅 체력이 300 으로 표시된다', await 체력맞추기(300), 300, { blocker: true });
      await 화면.물약누르기();
      await verify('"체력 물약 사용" 알림이 노출된다', (await 화면.hud.알림기다리기('체력 물약 사용', 10_000)) !== null, true);
    });
  });

  await test.case(묶음하나, async () => {
    await test.step('묶음 줄 [사용] 선택', async () => {
      await 창모두닫기(game);
      await 물약수맞추기(game, 3);
      await GM체력(game, 300);
      const 가방 = await 가방창.열기(game);
      const 앞 = await 가방.개수('체력 물약');
      await verify('가방에 [체력 물약] 이 3개 묶음으로 노출된다', 앞, 3, {
        blocker: true,
      });
      await 가방.사용('체력 물약');
      await verify('묶음 수가 1개만 줄어든다', await 가방.개수기다리기('체력 물약', 앞 - 1), 앞 - 1);
      await 가방.닫기();
    });
  });

  await test.case(연속두번, async () => {
    await test.step('물약 버튼 2번 바로 이어 선택', async () => {
      await 창모두닫기(game);
      await verify('체력 물약이 2개로 표시된다', await 물약수맞추기(game, 2), 2, { blocker: true });
      await GM체력(game, 100);
      await 화면.물약누르기();
      await 화면.물약누르기();
      const 가방 = await 가방창.열기(game);
      await verify('체력 물약이 2개 모두 쓰여 0개로 표시된다', await 가방.개수기다리기('체력 물약', 0), 0);
      await 가방.닫기();
    });
  });

  await test.case(물약없음, async () => {
    await test.step('체력 물약 0개에서 물약 버튼 선택', async () => {
      await 창모두닫기(game);
      if ((await 화면.물약수()) > 0) await 물약수맞추기(game, 0);
      const 가방 = await 가방창.열기(game);
      const 수 = await 가방.개수('체력 물약');
      await 가방.닫기();
      await verify('체력 물약이 0개로 표시된다', 수, 0, { blocker: true });
      await 화면.물약누르기();
      await verify('"체력 물약이 없습니다" 오류 알림이 노출된다', (await 화면.hud.알림기다리기('체력 물약이 없습니다', 10_000)) !== null, true);
    });
  });
});
