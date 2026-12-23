import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱비우기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계산기처음으로 } from './helpers/calculator.helper.js';
import { 계산기화면 } from './pages/calculator.page.js';

const 영나누기 = defineCase({
  tcId: 'GCA-FN-CALC-008',
  name: '계산기 화면 키패드로 "8÷0" 입력 후 [등호] 키 입력 시 결과 미리 보기 칸에 "0으로 나눌 수 없음"이 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 괄호영나누기 = defineCase({
  tcId: 'GCA-FN-CALC-009',
  name: '계산기 화면 키패드로 "8÷(2−2)" 입력 후 [등호] 키 입력 시 결과 미리 보기 칸에 "0으로 나눌 수 없음"이 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 연산자끝등호 = defineCase({
  tcId: 'GCA-FN-CALC-010',
  name: '계산기 화면 키패드로 "5+" 입력 후 [등호] 키 입력 시 수식 칸에 "5+"가 그대로 남는다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 연산자대체 = defineCase({
  tcId: 'GCA-FN-CALC-011',
  name: '계산기 화면 키패드로 "5+" 입력 후 [곱하기] 키 입력 시 수식 칸에 "5×"가 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 음수부호 = defineCase({
  tcId: 'GCA-FN-CALC-012',
  name: '계산기 화면 키패드로 "5×−3" 입력 후 [등호] 키 입력 시 수식 칸 자리에 결과 "−15"가 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 소수점두번 = defineCase({
  tcId: 'GCA-FN-CALC-016',
  name: '계산기 화면 [1] · [소수점] · [소수점] · [5] 키 차례로 입력 시 수식 칸에 "1.5"가 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 한글자삭제 = defineCase({
  tcId: 'GCA-FN-CALC-017',
  name: '계산기 화면 [삭제] 키 한 번 입력 시 수식 칸에 "1."이 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸에 "1.5" 입력 상태'],
  params: z.object({}),
  expected: null,
});

const 괄호입력 = defineCase({
  tcId: 'GCA-FN-CALC-018',
  name: '계산기 화면 [소괄호 열기 또는 닫기] 키 입력 시 수식 칸에 "("가 입력된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 안닫은괄호 = defineCase({
  tcId: 'GCA-FN-CALC-019',
  name: '계산기 화면 키패드로 "(2+3" 입력 시 결과 미리 보기 칸에 "5"가 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 괄호만 = defineCase({
  tcId: 'GCA-FN-CALC-020',
  name: '계산기 화면 빈 수식 칸에서 [소괄호 열기 또는 닫기] 키 입력 시 결과 미리 보기 칸에 "형식 오류"가 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'GCA-TP-002',
  name: '식을 입력하며 0으로 나누기 · 연산자로 끝난 식 · 연산자 바꾸기 · 소수점 · 삭제 · 괄호가 어떻게 되는지 본다',
  platforms: ['android'],
  precondition: [],
  cases: [영나누기, 괄호영나누기, 연산자끝등호, 연산자대체, 음수부호, 소수점두번, 한글자삭제, 괄호입력, 안닫은괄호, 괄호만],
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

  await test.case(영나누기, async () => {
    await test.step('키패드로 "8÷0" 입력 후 [등호] 키 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      const 이전기록 = await 계산기.기록줄결과();
      await 계산기.식입력('8÷0');
      await 계산기.등호();
      await verify('결과 미리 보기 칸에 "0으로 나눌 수 없음"이 표시된다', await 계산기.미리보기(), '0으로 나눌 수 없음');
      await verify('수식 칸에 "8÷0"이 그대로 남는다', await 계산기.수식(), '8÷0');
      await verify('기록 줄에 계산이 더해지지 않는다', (await 계산기.기록줄결과()) === 이전기록, true);
    });
  });

  await test.case(괄호영나누기, async () => {
    await test.step('키패드로 "8÷(2−2)" 입력 후 [등호] 키 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      const 이전기록 = await 계산기.기록줄결과();
      await 계산기.식입력('8÷(2−2)');
      await 계산기.등호();
      await verify('결과 미리 보기 칸에 "0으로 나눌 수 없음"이 표시된다', await 계산기.미리보기(), '0으로 나눌 수 없음');
      await verify('수식 칸에 "8÷(2−2)"가 그대로 남는다', await 계산기.수식(), '8÷(2−2)');
      await verify('기록 줄에 계산이 더해지지 않는다', (await 계산기.기록줄결과()) === 이전기록, true);
    });
  });

  await test.case(연산자끝등호, async () => {
    await test.step('키패드로 "5+" 입력 후 [등호] 키 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      const 이전기록 = await 계산기.기록줄결과();
      await 계산기.식입력('5+');
      await 계산기.등호();
      await verify('수식 칸에 "5+"가 그대로 남는다', await 계산기.수식(), '5+');
      await verify('결과 미리 보기 칸에 "결과 없음"이 표시된다', await 계산기.미리보기(), '결과 없음');
      await verify('기록 줄에 계산이 더해지지 않는다', (await 계산기.기록줄결과()) === 이전기록, true);
    });
  });

  await test.case(연산자대체, async () => {
    await test.step('키패드로 "5+" 입력 후 [곱하기] 키 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('5+×');
      await verify('수식 칸에 "5×"가 표시된다', await 계산기.수식(), '5×');
    });
  });

  await test.case(음수부호, async () => {
    await test.step('키패드로 "5×−3" 입력 후 [등호] 키 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('5×−3');
      await 계산기.등호();
      await verify('수식 칸 자리에 결과 "−15"가 표시된다', await 계산기.결과(), '−15');
    });
  });

  await test.case(소수점두번, async () => {
    await test.step('[1] · [소수점] · [소수점] · [5] 키 차례로 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('1.');
      await 계산기.키만누르기('.');
      await 계산기.식입력('5');
      await verify('수식 칸에 "1.5"가 표시된다', await 계산기.수식(), '1.5');
    });
  });

  await test.case(한글자삭제, async () => {
    await test.step('[삭제] 키 한 번 입력', async () => {
      if ((await 계산기.수식()) !== '1.5') await 계산기.식맞추기('1.5');
      await verify('수식 칸에 "1.5" 입력 상태', await 계산기.수식(), '1.5', { blocker: true });
      await 계산기.한글자지우기();
      await verify('수식 칸에 "1."이 표시된다', await 계산기.수식(), '1.');
    });
  });

  await test.case(괄호입력, async () => {
    await test.step('[소괄호 열기 또는 닫기] 키 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('(');
      await verify('수식 칸에 "("가 입력된다', await 계산기.수식(), '(');
    });
    await test.step('괄호 안에 "3" 입력 후 [소괄호 열기 또는 닫기] 키 입력', async () => {
      await 계산기.식입력('3)');
      await verify('수식 칸 끝에 ")"가 입력된다', ((await 계산기.수식()) ?? '').slice(-1), ')');
    });
  });

  await test.case(안닫은괄호, async () => {
    await test.step('키패드로 "(2+3" 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('(2+3');
      await verify('결과 미리 보기 칸에 "5"가 표시된다', await 계산기.미리보기(), '5');
    });
  });

  await test.case(괄호만, async () => {
    await test.step('빈 수식 칸에서 [소괄호 열기 또는 닫기] 키 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('(');
      await verify('결과 미리 보기 칸에 "형식 오류"가 표시된다', await 계산기.미리보기(), '형식 오류');
    });
  });
});
