import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { HUD부품 } from './components/hud.component.js';
import { 계정, 계정되돌리기, 캐릭터값넣기 } from './helpers/game-state.helper.js';
import { 메인메뉴로, 안내창닫기, 역할로그인, 장면 } from './helpers/scene.helper.js';

const 빈이름 = defineCase({
  tcId: 'BRMO-FN-CHAR-003',
  name: '새 계정 캐릭터 이름 빈 글자 상태에서 새 계정으로 로그인 시 상단 바 캐릭터 이름이 로그인 아이디로 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 캐릭터 이름 빈 글자 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 기본이름 = defineCase({
  tcId: 'BRMO-FN-CHAR-004',
  name: '이름을 "New Player" 로 바꾼 뒤 새 계정으로 로그인 시 상단 바 캐릭터 이름이 로그인 아이디로 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 캐릭터 이름 "New Player" 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 레벨상한 = defineCase({
  tcId: 'BRMO-FN-CHAR-009',
  name: '레벨을 31 로 바꾼 뒤 새 계정으로 로그인 시 상단 바 레벨이 "Lv.30" 으로 표시된다',
  platforms: ['android'],
  precondition: ['새 계정 캐릭터 레벨 31 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-013',
  name: '새 계정 캐릭터의 이름 · 레벨을 시험 주소로 바꾼 뒤 다시 로그인해 보이는 이름 · 레벨을 본다',
  platforms: ['android'],
  precondition: ['새 계정 캐릭터 있음 상태'],
  cases: [빈이름, 기본이름, 레벨상한],
});

test(procedure, async ({ game, admin }) => {
  const hud = new HUD부품(game);
  const 아이디 = 계정('새 계정').아이디;
  const 나가기 = async (): Promise<void> => {
    await 메인메뉴로(game);
    await 안내창닫기(game);
  };

  await test.cleanup('새 계정 캐릭터 지우기', async () => {
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '새 계정', 'new');
  });

  await test.step('새 계정 캐릭터 만들기', async () => {
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '새 계정', 'new');
    await 역할로그인(game, '새 계정');
    await 나가기();
  });

  await test.case(빈이름, async () => {
    await test.step('새 계정으로 로그인', async () => {
      await 나가기();
      await 캐릭터값넣기(admin, '새 계정', { charName: '' });
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      await 역할로그인(game, '새 계정');
      const 보이는이름 = (await hud.이름줄()).replace(/^Lv\.\d+\s+/, '');
      await verify('상단 바 캐릭터 이름이 로그인 아이디로 표시된다', 보이는이름, 아이디);
    });
  });

  await test.case(기본이름, async () => {
    await test.step('이름을 "New Player" 로 바꾼 뒤 새 계정으로 로그인', async () => {
      await 나가기();
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      await 캐릭터값넣기(admin, '새 계정', { charName: 'New Player' });
      await 역할로그인(game, '새 계정');
      const 보이는이름 = (await hud.이름줄()).replace(/^Lv\.\d+\s+/, '');
      await verify('상단 바 캐릭터 이름이 로그인 아이디로 표시된다', 보이는이름, 아이디);
    });
  });

  await test.case(레벨상한, async () => {
    await test.step('레벨을 31 로 바꾼 뒤 새 계정으로 로그인', async () => {
      await 나가기();
      await verify('로그인 화면이 노출된다', await 장면(game), 'MainMenu', {
        blocker: true,
      });
      await 캐릭터값넣기(admin, '새 계정', { level: 31 });
      await 역할로그인(game, '새 계정');
      await verify('상단 바 레벨이 "Lv.30" 으로 표시된다', /^Lv\.\d+/.exec(await hud.이름줄())?.[0] ?? '', 'Lv.30');
    });
  });
});
