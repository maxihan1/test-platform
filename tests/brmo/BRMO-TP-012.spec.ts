import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { HUD부품 } from './components/hud.component.js';
import { 계정, 계정되돌리기, 캐릭터정보 } from './helpers/game-state.helper.js';
import { 메인메뉴로, 안내창닫기, 역할로그인 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 로그인화면 } from './pages/login.page.js';

const 새이름 = defineCase({
  tcId: 'BRMO-FN-CHAR-005',
  name: '새 계정 캐릭터 없음 상태에서 새 계정으로 로그인 시 로비 상단 바에 새 캐릭터 이름이 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 캐릭터 없음 상태'],
  params: null,
  expected: null,
});

const 아이디이름 = defineCase({
  tcId: 'BRMO-FN-CHAR-002',
  name: '새 계정 캐릭터 없음 상태에서 새 계정으로 처음 로그인 시 상단 바 캐릭터 이름이 로그인 아이디와 같게 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 캐릭터 없음 상태'],
  params: null,
  expected: null,
});

const 첫레벨 = defineCase({
  tcId: 'BRMO-FN-LEVEL-001',
  name: '새 계정으로 처음 로그인 후 상단 바 레벨 영역 진입 시 상단 바 레벨이 "Lv.1" 로 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 캐릭터 없음 상태'],
  params: null,
  expected: null,
});

const 첫골드 = defineCase({
  tcId: 'BRMO-FN-CHAR-006',
  name: '새 계정으로 처음 로그인 후 상단 바 골드 영역 진입 시 상단 바 골드가 "200 G" 로 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 캐릭터 없음 상태'],
  params: null,
  expected: null,
});

const 첫물약 = defineCase({
  tcId: 'BRMO-FN-CHAR-007',
  name: '처음 로그인 후 [가방] 창 진입 시 가방에 [체력 물약] 3개가 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 캐릭터 없음 상태'],
  params: null,
  expected: null,
});

const 한번만 = defineCase({
  tcId: 'BRMO-FN-CHAR-008',
  name: '시작 지급 받은 새 계정에서 메인 메뉴로 나간 뒤 다시 로그인 시 가방 [체력 물약] 수가 2개 그대로 표시된다',
  platforms: ['android'],
  precondition: ['시작 지급 받은 새 계정 · 체력 물약 1개 판매 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-012',
  name: '새 계정 캐릭터를 지우고 처음 로그인해 이름 · 레벨 · 시작 지급을 본 뒤 다시 들어가 지급이 한 번뿐인지 본다',
  platforms: ['android'],
  precondition: ['새 계정'],
  cases: [새이름, 아이디이름, 첫레벨, 첫골드, 첫물약, 한번만],
});

test(procedure, async ({ game, admin }) => {
  const hud = new HUD부품(game);
  const 아이디 = 계정('새 계정').아이디;
  const 캐릭터없음 = async (): Promise<boolean> =>
    캐릭터정보(admin, '새 계정').then(
      () => false,
      () => true,
    );
  const 처음상태로 = async (): Promise<void> => {
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '새 계정', 'new');
    await 안내창닫기(game);
  };

  await test.cleanup('새 계정 캐릭터 지우기', async () => {
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '새 계정', 'new');
  });

  await test.step('로그인 화면 진입', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  });

  await test.case(새이름, async () => {
    await test.step('새 계정으로 로그인', async () => {
      await 처음상태로();
      await verify('새 계정 캐릭터가 조회되지 않는다', await 캐릭터없음(), true, { blocker: true });
      await 역할로그인(game, '새 계정');
      const 만든이름 = (await 캐릭터정보(admin, '새 계정')).name;
      const 보이는이름 = (await hud.이름줄()).replace(/^Lv\.\d+\s+/, '');
      await verify('로비 상단 바에 새 캐릭터 이름이 표시된다', 보이는이름, 만든이름);
    });
  });

  await test.case(아이디이름, async () => {
    await test.step('새 계정으로 처음 로그인', async () => {
      await 처음상태로();
      await verify('새 계정 캐릭터가 조회되지 않는다', await 캐릭터없음(), true, { blocker: true });
      await 역할로그인(game, '새 계정');
      const 보이는이름 = (await hud.이름줄()).replace(/^Lv\.\d+\s+/, '');
      await verify('상단 바 캐릭터 이름이 로그인 아이디와 같게 표시된다', 보이는이름, 아이디);
    });
  });

  await test.case(첫레벨, async () => {
    await test.step('새 계정으로 처음 로그인 후 상단 바 레벨 영역 진입', async () => {
      await 처음상태로();
      await verify('새 계정 캐릭터가 조회되지 않는다', await 캐릭터없음(), true, { blocker: true });
      await 역할로그인(game, '새 계정');
      await verify('상단 바 레벨이 "Lv.1" 로 표시된다', /^Lv\.\d+/.exec(await hud.이름줄())?.[0] ?? '', 'Lv.1');
    });
  });

  await test.case(첫골드, async () => {
    await test.step('새 계정으로 처음 로그인 후 상단 바 골드 영역 진입', async () => {
      await 처음상태로();
      await verify('새 계정 캐릭터가 조회되지 않는다', await 캐릭터없음(), true, { blocker: true });
      await 역할로그인(game, '새 계정');
      await verify('상단 바 골드가 "200 G" 로 표시된다', await hud.골드글기다리기('200 G'), '200 G');
    });
  });

  await test.case(첫물약, async () => {
    await test.step('처음 로그인 후 [가방] 창 진입', async () => {
      await 처음상태로();
      await verify('새 계정 캐릭터가 조회되지 않는다', await 캐릭터없음(), true, { blocker: true });
      await 역할로그인(game, '새 계정');
      const 가방 = await 가방창.열기(game);
      await verify('가방에 [체력 물약] 3개가 표시된다', await 가방.개수('체력 물약'), 3);
      await 가방.닫기();
    });
  });

  await test.case(한번만, async () => {
    await test.step('메인 메뉴로 나간 뒤 다시 로그인', async () => {
      await 역할로그인(game, '새 계정');
      const 가방 = await 가방창.열기(game);
      if ((await 가방.개수('체력 물약')) === 3) {
        await 가방.판매('체력 물약');
        await 가방.개수기다리기('체력 물약', 2);
      }
      await verify('시작 지급 받은 새 계정 가방에 [체력 물약] 2개가 표시된다', await 가방.개수('체력 물약'), 2, { blocker: true });
      await 가방.닫기();
      await 메인메뉴로(game);
      await 역할로그인(game, '새 계정');
      const 다시 = await 가방창.열기(game);
      await verify('가방 [체력 물약] 수가 2개 그대로 표시된다', await 다시.개수('체력 물약'), 2);
      await 다시.닫기();
    });
  });
});
