import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱비우기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계산기처음으로 } from './helpers/calculator.helper.js';
import { 계산기화면 } from './pages/calculator.page.js';
import { 추가옵션메뉴 } from './pages/options-menu.page.js';

const 메뉴항목 = defineCase({
  tcId: 'GCA-UI-MENU-001',
  name: '메뉴에 "기록 삭제" · "테마 선택" · "개인정보처리방침" · "의견 보내기" · "고객센터"가 노출된다',
  platforms: ['android'],
  precondition: ['추가 옵션 메뉴 닫힘 상태'],
  params: z.object({}),
  expected: null,
});

const 테마창 = defineCase({
  tcId: 'GCA-FN-MENU-003',
  name: '계산기 화면 [테마 선택] 메뉴 선택 시 [테마 선택] 창에 "밝게" · "어둡게" · "시스템 기본값"이 노출된다',
  platforms: ['android'],
  precondition: ['추가 옵션 메뉴 열림 상태'],
  params: z.object({}),
  expected: null,
});

const 테마취소 = defineCase({
  tcId: 'GCA-FN-MENU-006',
  name: '계산기 화면 "어둡게" 선택 후 [취소] 버튼 선택 시 다시 연 [테마 선택] 창에 "시스템 기본값"이 선택된 상태로 표시된다',
  platforms: ['android'],
  precondition: ['[테마 선택] 창 열림 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const 테마확인 = defineCase({
  tcId: 'GCA-FN-MENU-004',
  name: '계산기 화면 "어둡게" 선택 후 [확인] 버튼 선택 시 다시 연 [테마 선택] 창에 "어둡게"가 선택된 상태로 표시된다',
  platforms: ['android'],
  precondition: ['[테마 선택] 창 열림 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'GCA-TP-005',
  name: '추가 옵션 메뉴를 열어 보고 테마를 골라 취소하거나 확인한다',
  platforms: ['android'],
  precondition: [],
  cases: [메뉴항목, 테마창, 테마취소, 테마확인],
});

test(procedure, async ({ driver }) => {
  const 계산기 = new 계산기화면(driver);
  const 메뉴 = new 추가옵션메뉴(driver);

  await test.cleanup('앱 데이터를 비워 기록 · 식 · 설정을 처음 상태로 되돌리기', async () => {
    await 앱비우기(driver);
    await 계산기처음으로(driver);
  });

  await test.step('계산기 앱 열기', async () => {
    await 계산기.열기();
  });

  await test.case(메뉴항목, async () => {
    await test.step('[추가 옵션] 버튼 선택', async () => {
      await 메뉴.창닫기();
      await verify('추가 옵션 메뉴 닫힘 상태', await 메뉴.닫혔나(), true, { blocker: true });
      await 메뉴.열기();
      const 기대항목 = ['기록 삭제', '테마 선택', '개인정보처리방침', '의견 보내기', '고객센터'];
      await verify('메뉴에 "기록 삭제" · "테마 선택" · "개인정보처리방침" · "의견 보내기" · "고객센터"가 노출된다', [...(await 메뉴.항목들())].sort().join(', '), [...기대항목].sort().join(', '));
    });
  });

  await test.case(테마창, async () => {
    await test.step('[테마 선택] 메뉴 선택', async () => {
      if (!(await 메뉴.떴나())) {
        await 메뉴.창닫기();
        await 메뉴.열기();
      }
      await verify('추가 옵션 메뉴 열림 상태', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.고르기('테마 선택');
      await verify('[테마 선택] 창에 "밝게" · "어둡게" · "시스템 기본값"이 노출된다', await 메뉴.테마선택지들(), '밝게, 어둡게, 시스템 기본값');
      await verify('"시스템 기본값"이 선택된 상태로 표시된다', await 메뉴.선택된테마(), '시스템 기본값');
    });
  });

  await test.case(테마취소, async () => {
    await test.step('"어둡게" 선택 후 [취소] 버튼 선택', async () => {
      if ((await 메뉴.테마선택지들()) === null) {
        await 메뉴.창닫기();
        await 메뉴.테마창열기();
      }
      await verify('[테마 선택] 창 열림 상태', (await 메뉴.테마선택지들()) !== null, true, { blocker: true });
      await 메뉴.테마고르기('어둡게');
      await 메뉴.취소();
      await 메뉴.테마창열기();
      await verify('다시 연 [테마 선택] 창에 "시스템 기본값"이 선택된 상태로 표시된다', await 메뉴.선택된테마(), '시스템 기본값');
    });
  });

  await test.case(테마확인, async () => {
    await test.step('"어둡게" 선택 후 [확인] 버튼 선택', async () => {
      if ((await 메뉴.테마선택지들()) === null) {
        await 메뉴.창닫기();
        await 메뉴.테마창열기();
      }
      await verify('[테마 선택] 창 열림 상태', (await 메뉴.테마선택지들()) !== null, true, { blocker: true });
      await 메뉴.테마고르기('어둡게');
      await 메뉴.확인();
      await 계산기.떴나();
      await 메뉴.테마창열기();
      await verify('다시 연 [테마 선택] 창에 "어둡게"가 선택된 상태로 표시된다', await 메뉴.선택된테마(), '어둡게');
      await 메뉴.취소();
    });
  });
});
