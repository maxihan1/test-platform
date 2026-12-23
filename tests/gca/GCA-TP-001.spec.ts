import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱비우기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계산기처음으로 } from './helpers/calculator.helper.js';
import { 계산기화면 } from './pages/calculator.page.js';

const 화면구성 = defineCase({
  tcId: 'GCA-UI-SCREEN-001',
  name: '로그인 화면 없이 계산기 화면이 노출된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 미리보기 = defineCase({
  tcId: 'GCA-FN-CALC-001',
  name: '계산기 화면 키패드로 "1+2" 입력 시 결과 미리 보기 칸에 "3"이 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  smoke: true,
  params: z.object({}),
  expected: null,
});

const 등호결과 = defineCase({
  tcId: 'GCA-FN-CALC-002',
  name: '계산기 화면 [등호] 키 입력 시 수식 칸 자리에 결과 "3"이 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸에 "1+2" 입력 상태'],
  smoke: true,
  params: z.object({}),
  expected: null,
});

const 숫자하나 = defineCase({
  tcId: 'GCA-FN-CALC-003',
  name: '계산기 화면 키패드로 "5" 입력 시 결과 미리 보기 칸에 "결과 없음"이 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const 곱셈먼저 = defineCase({
  tcId: 'GCA-FN-CALC-004',
  name: '계산기 화면 키패드로 "2+3×4" 입력 시 결과 미리 보기 칸에 "14"가 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  smoke: true,
  params: z.object({}),
  expected: null,
});

const 나눗셈먼저 = defineCase({
  tcId: 'GCA-FN-CALC-005',
  name: '계산기 화면 키패드로 "10−6÷2" 입력 시 결과 미리 보기 칸에 "7"이 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 이어계산 = defineCase({
  tcId: 'GCA-FN-CALC-006',
  name: '계산기 화면 키패드로 "+1" 입력 시 수식 칸에 "42+1"이 표시된다',
  platforms: ['android'],
  precondition: ['등호로 계산한 결과 "42" 표시 상태'],
  params: z.object({}),
  expected: null,
});

const 새식시작 = defineCase({
  tcId: 'GCA-FN-CALC-007',
  name: '계산기 화면 [5] 키 입력 시 수식 칸에 "5"만 표시된다',
  platforms: ['android'],
  precondition: ['등호로 계산한 결과 "3" 표시 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'GCA-TP-001',
  name: '계산기를 켜서 화면 구성을 보고 사칙연산 식을 입력해 미리 보기와 등호 결과를 본다',
  platforms: ['android'],
  precondition: [],
  cases: [화면구성, 미리보기, 등호결과, 숫자하나, 곱셈먼저, 나눗셈먼저, 이어계산, 새식시작],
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

  await test.case(화면구성, async () => {
    await test.step('계산기 화면 진입', async () => {
      await 계산기.열기();
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await verify('로그인 화면 없이 계산기 화면이 노출된다', await 계산기.떴나(), true);
      await verify('화면 위쪽에 기록 줄이 노출된다', await 계산기.보이는가(계산기.기록줄), true);
      await verify('기록 모드 버튼이 노출된다', await 계산기.보이는가(계산기.기록접힘버튼), true);
      await verify('[추가 옵션] 버튼이 노출된다', await 계산기.보이는가(계산기.추가옵션버튼), true);
      await verify('수식 칸이 노출된다', await 계산기.보이는가(계산기.수식칸), true);
      await verify('결과 미리 보기 칸이 노출된다', await 계산기.보이는가(계산기.미리보기칸), true);
      await verify('숫자 키가 노출된다', await 계산기.숫자키다보이나(), true);
      await verify('사칙연산 키가 노출된다', await 계산기.사칙연산키다보이나(), true);
      await verify('[모두 지우기] · 괄호 · 퍼센트 · 소수점 · 삭제 · 등호 키가 노출된다', await 계산기.기능키다보이나(), true);
      await verify('[과학용 버튼 표시] 버튼이 노출된다', await 계산기.보이는가(계산기.과학용표시버튼), true);
    });
  });

  await test.case(미리보기, async () => {
    await test.step('키패드로 "1+2" 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('1+2');
      await verify('결과 미리 보기 칸에 "3"이 표시된다', await 계산기.미리보기(), '3');
    });
  });

  await test.case(등호결과, async () => {
    await test.step('[등호] 키 입력', async () => {
      if ((await 계산기.수식()) !== '1+2') await 계산기.식맞추기('1+2');
      await verify('수식 칸에 "1+2" 입력 상태', await 계산기.수식(), '1+2', { blocker: true });
      await 계산기.등호();
      await verify('수식 칸 자리에 결과 "3"이 표시된다', await 계산기.결과(), '3');
      await verify('기록 줄에 결과 "3"이 더해진다', await 계산기.기록줄결과(), '3');
    });
  });

  await test.case(숫자하나, async () => {
    await test.step('키패드로 "5" 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('5');
      await verify('결과 미리 보기 칸에 "결과 없음"이 표시된다', await 계산기.미리보기(), '결과 없음');
    });
  });

  await test.case(곱셈먼저, async () => {
    await test.step('키패드로 "2+3×4" 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('2+3×4');
      await verify('결과 미리 보기 칸에 "14"가 표시된다', await 계산기.미리보기(), '14');
    });
  });

  await test.case(나눗셈먼저, async () => {
    await test.step('키패드로 "10−6÷2" 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('10−6÷2');
      await verify('결과 미리 보기 칸에 "7"이 표시된다', await 계산기.미리보기(), '7');
    });
  });

  await test.case(이어계산, async () => {
    await test.step('"6×7" 등호로 계산', async () => {
      await 계산기.계산해두기('6×7');
      await verify('등호로 계산한 결과 "42" 표시 상태', await 계산기.결과(), '42', { blocker: true });
    });
    await test.step('키패드로 "+1" 입력', async () => {
      await 계산기.식입력('+1');
      await verify('수식 칸에 "42+1"이 표시된다', await 계산기.수식(), '42+1');
      await verify('결과 미리 보기 칸에 "43"이 표시된다', await 계산기.미리보기(), '43');
    });
  });

  await test.case(새식시작, async () => {
    await test.step('"1+2" 등호로 계산', async () => {
      await 계산기.계산해두기('1+2');
      await verify('등호로 계산한 결과 "3" 표시 상태', await 계산기.결과(), '3', { blocker: true });
    });
    await test.step('[5] 키 입력', async () => {
      await 계산기.식입력('5');
      await verify('수식 칸에 "5"만 표시된다', await 계산기.수식(), '5');
    });
  });
});
