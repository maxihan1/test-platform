import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱비우기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계산기처음으로 } from './helpers/calculator.helper.js';
import { 계산기화면 } from './pages/calculator.page.js';

const 계산기버튼 = defineCase({
  tcId: 'GCA-UI-SCREEN-002',
  name: '수식 칸이 비워진다',
  platforms: ['android'],
  precondition: ['수식 칸에 "1+2" 입력 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'GCA-TP-008',
  name: '계산기 화면 버튼 반응',
  platforms: ['android'],
  precondition: [],
  cases: [계산기버튼],
});

test(procedure, async ({ driver }) => {
  const 계산기 = new 계산기화면(driver);

  await test.cleanup('앱 데이터를 비워 기록 · 식 · 설정을 처음 상태로 되돌리기', async () => {
    await 앱비우기(driver);
    await 계산기처음으로(driver);
  });

  await test.step('계산기 앱 열기', async () => {
    await 계산기.열기();
  });

  await test.case(계산기버튼, async () => {
    await test.step('[모두 지우기] 키 선택', async () => {
      await 계산기.식맞추기('1+2');
      await verify('수식 칸에 "1+2" 입력 상태', await 계산기.수식(), '1+2', { blocker: true });
      await 계산기.누르기(계산기.모두지우기키);
      await verify('수식 칸이 비워진다', await 계산기.수식비워질때까지(), true);
    });
  });
});
