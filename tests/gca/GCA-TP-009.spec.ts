import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱비우기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계산기처음으로 } from './helpers/calculator.helper.js';
import { 계산기화면 } from './pages/calculator.page.js';
import { 추가옵션메뉴 } from './pages/options-menu.page.js';

const 메뉴버튼 = defineCase({
  tcId: 'GCA-UI-MENU-002',
  name: '추가 옵션 메뉴 버튼 반응',
  platforms: ['android'],
  precondition: ['계산기 화면 노출 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'GCA-TP-009',
  name: '추가 옵션 메뉴 버튼 반응',
  platforms: ['android'],
  precondition: [],
  cases: [메뉴버튼],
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

  await test.case(메뉴버튼, async () => {
    await test.step('[추가 옵션] 메뉴의 [개인정보처리방침] 선택', async () => {
      await 계산기.열기();
      await verify('계산기 화면 노출 상태', await 계산기.떴나(), true, { blocker: true });
      await 메뉴.열기();
      await 메뉴.고르기('개인정보처리방침');
      await 계산기.안보일때까지(계산기.등호키, 10_000);
      await verify('개인정보처리방침이 Chrome(com.android.chrome)으로 열린다', await 계산기.지금앱(), 'com.android.chrome');
      await 계산기.열기();
    });
    await test.step('[추가 옵션] 메뉴의 [의견 보내기] 선택', async () => {
      await 메뉴.열기();
      await 메뉴.고르기('의견 보내기');
      await 계산기.안보일때까지(계산기.등호키, 10_000);
      await verify('의견 보내기가 Google 서비스 앱(com.google.android.gms)으로 열린다', await 계산기.지금앱(), 'com.google.android.gms');
      await 계산기.열기();
    });
    await test.step('[추가 옵션] 메뉴의 [고객센터] 선택', async () => {
      await 메뉴.열기();
      await 메뉴.고르기('고객센터');
      await 계산기.안보일때까지(계산기.등호키, 10_000);
      await verify('고객센터가 Google 서비스 앱(com.google.android.gms)으로 열린다', await 계산기.지금앱(), 'com.google.android.gms');
      await 계산기.열기();
    });
  });
});
