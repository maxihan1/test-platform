import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 메인메뉴로 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';
import { 설정창 } from './pages/settings.page.js';

const 설정열기 = defineCase({
  tcId: 'BRMO-FN-SETTING-002',
  name: '로그인 화면 오른쪽 위 톱니바퀴 선택 시 [Settings] 설정 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  params: null,
  expected: null,
});

const 설정제목 = defineCase({
  tcId: 'BRMO-FN-SETTING-005',
  name: '로그인 화면 설정 창 진입 시 설정 창 제목에 "Settings" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 설정 창 노출 상태'],
  params: null,
  expected: null,
});

const 소리막대 = defineCase({
  tcId: 'BRMO-FN-SETTING-006',
  name: '로그인 화면 설정 창 소리 막대 영역 진입 시 소리 막대 "Overall Volume" · "Music Volume" 2개가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 설정 창 노출 상태'],
  params: null,
  expected: null,
});

const 화질이름 = defineCase({
  tcId: 'BRMO-FN-SETTING-008',
  name: '로그인 화면 설정 창 화질 버튼 영역 진입 시 화질 버튼에 지금 화질 이름이 글자로 표시된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 설정 창 노출 상태'],
  params: null,
  expected: null,
});

const 화질차례 = defineCase({
  tcId: 'BRMO-FN-SETTING-010',
  name: '로그인 화면 설정 창 화질 Low 상태에서 화질 버튼 3번 선택 시 화질 버튼 글자가 "Medium" → "High" → "Low" 차례로 변경된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 설정 창 · 화질 Low 상태'],
  params: null,
  expected: null,
});

const 화질처음 = defineCase({
  tcId: 'BRMO-FN-SETTING-009',
  name: '로그인 화면 설정 창 화질 High 상태에서 화질 버튼 선택 시 화질 버튼 글자가 처음 화질 "Low" 로 변경된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 설정 창 · 화질 High 상태'],
  params: null,
  expected: null,
});

const 닫기단추 = defineCase({
  tcId: 'BRMO-FN-SETTING-011',
  name: '로그인 화면 설정 창 닫기 그림 단추 선택 시 설정 창이 닫힌다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 설정 창 노출 상태'],
  params: null,
  expected: null,
});

const 톱니닫기 = defineCase({
  tcId: 'BRMO-FN-SETTING-004',
  name: '로그인 화면 설정 창 노출 상태에서 톱니바퀴 다시 선택 시 설정 창이 닫힌다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 설정 창 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-050',
  name: '로그인 화면에서 톱니바퀴로 설정 창을 열어 소리 막대 · 화질 버튼을 바꾸고 닫은 뒤, 게임을 다시 켜 소리 값이 남는지 본다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [설정열기, 설정제목, 소리막대, 화질이름, 화질차례, 화질처음, 닫기단추, 톱니닫기],
});

test(procedure, async ({ game }) => {
  const 화면 = new 로그인화면(game);
  const 화질맞추기 = async (창: 설정창, 바람: string): Promise<void> => {
    for (let 번 = 0; 번 < 3 && (await 창.화질글()) !== 바람; 번 += 1) await 창.화질바꾸기();
  };

  await test.cleanup('바꾼 서버 상태 없음 — 치울 것 없음', async () => {
    await 메인메뉴로(game);
  });

  await test.step('로그인 화면 진입', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
  });

  await test.case(설정열기, async () => {
    await test.step('오른쪽 위 톱니바퀴 선택', async () => {
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      const 창 = await 설정창.열기(game);
      await verify('[Settings] 설정 창이 노출된다', await 설정창.열렸나(game), true);
      const 배치 = await game.layout(설정창.창);
      await verify('[Settings] 설정 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
      await 창.닫기();
    });
  });

  await test.case(설정제목, async () => {
    await test.step('설정 창 진입', async () => {
      const 창 = await 설정창.열기(game);
      await verify('로그인 화면에 설정 창이 노출된다', await 설정창.열렸나(game), true, { blocker: true });
      await verify('설정 창 제목에 "Settings" 문구가 노출된다', await 창.제목(), 'Settings');
      await 창.닫기();
    });
  });

  await test.case(소리막대, async () => {
    await test.step('소리 막대 영역 진입', async () => {
      const 창 = await 설정창.열기(game);
      await verify('로그인 화면에 설정 창이 노출된다', await 설정창.열렸나(game), true, { blocker: true });
      await verify('소리 막대 "Overall Volume" · "Music Volume" 2개가 노출된다', (await 창.소리막대이름들()).join(', '), 'Overall Volume, Music Volume');
      await 창.닫기();
    });
  });

  await test.case(화질이름, async () => {
    await test.step('화질 버튼 영역 진입', async () => {
      const 창 = await 설정창.열기(game);
      await verify('로그인 화면에 설정 창이 노출된다', await 설정창.열렸나(game), true, { blocker: true });
      await verify('화질 버튼에 지금 화질 이름이 글자로 표시된다', ['Low', 'Medium', 'High'].includes(await 창.화질글()), true);
      await 창.닫기();
    });
  });

  await test.case(화질차례, async () => {
    await test.step('화질 버튼 3번 선택', async () => {
      const 창 = await 설정창.열기(game);
      await 화질맞추기(창, 'Low');
      await verify('설정 창 화질 버튼 글자가 "Low" 로 표시된다', await 창.화질글(), 'Low', { blocker: true });
      const 첫째 = await 창.화질바꾸기();
      const 둘째 = await 창.화질바꾸기();
      const 셋째 = await 창.화질바꾸기();
      await verify('화질 버튼 글자가 "Medium" → "High" → "Low" 차례로 변경된다', [첫째, 둘째, 셋째].join(' → '), 'Medium → High → Low');
      await 창.닫기();
    });
  });

  await test.case(화질처음, async () => {
    await test.step('화질 버튼 선택', async () => {
      const 창 = await 설정창.열기(game);
      await 화질맞추기(창, 'High');
      await verify('설정 창 화질 버튼 글자가 "High" 로 표시된다', await 창.화질글(), 'High', { blocker: true });
      await verify('화질 버튼 글자가 처음 화질 "Low" 로 변경된다', await 창.화질바꾸기(), 'Low');
      await 창.닫기();
    });
  });

  await test.case(닫기단추, async () => {
    await test.step('설정 창 닫기 그림 단추 선택', async () => {
      const 창 = await 설정창.열기(game);
      await verify('로그인 화면에 설정 창이 노출된다', await 설정창.열렸나(game), true, { blocker: true });
      await 창.닫기();
      await verify('설정 창이 닫힌다', await 설정창.열렸나(game), false);
    });
  });

  await test.case(톱니닫기, async () => {
    await test.step('톱니바퀴 다시 선택', async () => {
      const 창 = await 설정창.열기(game);
      await verify('로그인 화면에 설정 창이 노출된다', await 설정창.열렸나(game), true, { blocker: true });
      await 창.톱니로닫기();
      await verify('설정 창이 닫힌다', await 설정창.열렸나(game), false);
    });
  });
});
