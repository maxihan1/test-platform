import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 배경음악값되돌리기, 환경설정창닫기 } from './helpers/menu.helper.js';
import { 메인메뉴화면 } from './pages/main-menu.page.js';
import { 환경설정창 } from './pages/setting.page.js';

const 설정줄 = defineCase({
  tcId: 'CAT-FN-MENU-007',
  name: '메인 메뉴 [환경설정] 버튼 선택 시 [마스터 볼륨] 줄이 노출된다',
  platforms: ['windows'],
  precondition: ['메인 메뉴 화면'],
  params: null,
  expected: null,
});

const 처음값 = defineCase({
  tcId: 'CAT-FN-MENU-008',
  name: '[환경설정] 창 진입 시 마스터 볼륨 값이 50 으로 표시된다',
  platforms: ['windows'],
  precondition: ['게임 처음 실행 상태'],
  params: null,
  expected: null,
});

const 배경음악 = defineCase({
  tcId: 'CAT-FN-MENU-009',
  name: '배경 음악 줄에서 → 키 1회 입력 시 배경 음악 값이 60 으로 표시된다',
  platforms: ['windows'],
  precondition: ['[환경설정] 창 배경 음악 값 50'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-002',
  name: '메인 메뉴에서 환경설정 창을 열어 처음 값을 보고 배경 음악을 한 칸 올렸다 내린다',
  platforms: ['windows'],
  precondition: [],
  cases: [설정줄, 처음값, 배경음악],
});

test(procedure, async ({ game }) => {
  const 메뉴 = 메인메뉴화면.지금(game);
  const 설정 = 환경설정창.지금(game);

  await test.cleanup('배경 음악 값을 50 으로 되돌리기', async () => {
    await 배경음악값되돌리기(game, '50');
  });

  await test.step('게임 처음 실행', async () => {
    await game.restart();
  });

  await test.case(설정줄, async () => {
    await test.step('메인 메뉴 [환경설정] 버튼 선택', async () => {
      await verify('메인 메뉴 화면이 노출된다', await 메뉴.돌아왔나(10_000), true, { blocker: true });
      await 메뉴.환경설정누르기();
      await verify('[환경설정] 창이 떠 있다', await 설정.열릴때까지(), true, { blocker: true });
      await verify('[마스터 볼륨] 줄이 노출된다', await 설정.줄보이나('마스터 볼륨'), true);
      await verify('[배경 음악] 줄이 노출된다', await 설정.줄보이나('배경 음악'), true);
      await verify('[효과음] 줄이 노출된다', await 설정.줄보이나('효과음'), true);
      await verify('[언어] 줄이 노출된다', await 설정.줄보이나('언어'), true);
      await verify('[온라인 랭킹에 기록 등록] 토글이 노출된다', await 설정.토글보이나(), true);
    });
  });

  await test.case(처음값, async () => {
    await test.step('[환경설정] 창 진입', async () => {
      await verify('[환경설정] 창이 떠 있다', await 설정.열어두기(), true, { blocker: true });
      await verify('마스터 볼륨 값이 50 으로 표시된다', await 설정.볼륨글('마스터 볼륨'), '50');
      await verify('배경 음악 값이 50 으로 표시된다', await 설정.볼륨글('배경 음악'), '50');
      await verify('효과음 값이 50 으로 표시된다', await 설정.볼륨글('효과음'), '50');
    });
  });

  await test.case(배경음악, async () => {
    await test.step('배경 음악 줄로 이동', async () => {
      await 설정.열어두기();
      await verify('[환경설정] 창의 배경 음악 값이 50 으로 표시된다', await 설정.볼륨글('배경 음악'), '50', { blocker: true });
      await 설정.배경음악줄로옮기기();
    });
    await test.step('배경 음악 줄에서 → 키 1회 입력', async () => {
      await 설정.오른쪽누르기();
      await verify('배경 음악 값이 60 으로 표시된다', await 설정.볼륨이바뀔때까지('배경 음악', '50'), '60');
    });
    await test.step('배경 음악 줄에서 ← 키 1회 입력', async () => {
      await 설정.왼쪽누르기();
      await verify('배경 음악 값이 50 으로 표시된다', await 설정.볼륨이바뀔때까지('배경 음악', '60'), '50');
    });
    await test.step('[환경설정] 창 닫기', async () => {
      await 환경설정창닫기(game);
    });
  });
});
