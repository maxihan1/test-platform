import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱비우기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계산기처음으로 } from './helpers/calculator.helper.js';
import { 계산기화면 } from './pages/calculator.page.js';

const 더하기퍼센트 = defineCase({
  tcId: 'GCA-FN-CALC-013',
  name: '계산기 화면 키패드로 "50+10%" 입력 시 결과 미리 보기 칸에 "55"가 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 곱하기퍼센트 = defineCase({
  tcId: 'GCA-FN-CALC-014',
  name: '계산기 화면 키패드로 "200×10%" 입력 시 결과 미리 보기 칸에 "20"이 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 퍼센트만 = defineCase({
  tcId: 'GCA-FN-CALC-015',
  name: '계산기 화면 빈 수식 칸에서 [퍼센트] 키 입력 시 결과 미리 보기 칸에 "형식 오류"가 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const 과학용펼침 = defineCase({
  tcId: 'GCA-UI-SCI-001',
  name: '√ · π · ^ · ! · 각도 단위 · sin · cos · tan · Inv · e · ln · log 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['과학용 버튼 접힘 상태'],
  params: z.object({}),
  expected: null,
});

const 함수결과 = defineCase({
  tcId: 'GCA-FN-SCI-001',
  name: '계산기 화면 키패드로 "√9" 입력 시 결과 미리 보기 칸에 "3"이 표시된다',
  platforms: ['android'],
  precondition: ['과학용 버튼 펼침 상태'],
  smoke: true,
  params: z.object({}),
  expected: null,
});

const 역함수 = defineCase({
  tcId: 'GCA-FN-SCI-002',
  name: '계산기 화면 [역함수 표시] 버튼 선택 시 √ 키가 "제곱" 키로 변경된다',
  platforms: ['android'],
  precondition: ['과학용 버튼 펼침 상태'],
  params: z.object({}),
  expected: null,
});

const 각도전환 = defineCase({
  tcId: 'GCA-FN-SCI-003',
  name: '계산기 화면 [사인] 키 입력 후 "90" 입력 시 각도 단위 버튼 이름이 "라디안으로 전환"으로 표시된다',
  platforms: ['android'],
  precondition: ['과학용 버튼 펼침 상태'],
  params: z.object({}),
  expected: null,
});

const 음수제곱근 = defineCase({
  tcId: 'GCA-FN-SCI-005',
  name: '계산기 화면 키패드로 "√−4" 입력 후 [등호] 키 입력 시 결과 미리 보기 칸에 "실수를 사용해야 함"이 표시된다',
  platforms: ['android'],
  precondition: ['과학용 버튼 펼침 상태'],
  params: z.object({}),
  expected: null,
});

const 큰수 = defineCase({
  tcId: 'GCA-FN-CALC-021',
  name: '계산기 화면 키패드로 "100!" 입력 시 결과 미리 보기 칸의 결과가 "E157"로 끝난다',
  platforms: ['android'],
  precondition: ['과학용 버튼 펼침 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'GCA-TP-003',
  name: '퍼센트 식을 계산한 뒤 과학용 버튼을 펼쳐 함수 · 역함수 · 각도 단위를 써 본다',
  platforms: ['android'],
  precondition: [],
  cases: [더하기퍼센트, 곱하기퍼센트, 퍼센트만, 과학용펼침, 함수결과, 역함수, 각도전환, 음수제곱근, 큰수],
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

  await test.case(더하기퍼센트, async () => {
    await test.step('키패드로 "50+10%" 입력', async () => {
      await 계산기.과학용접기();
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('50+10%');
      await verify('결과 미리 보기 칸에 "55"가 표시된다', await 계산기.미리보기(), '55');
    });
    await test.step('키패드로 "80−25%" 입력', async () => {
      await 계산기.식맞추기('80−25%');
      await verify('결과 미리 보기 칸에 "60"이 표시된다', await 계산기.미리보기(), '60');
    });
  });

  await test.case(곱하기퍼센트, async () => {
    await test.step('키패드로 "200×10%" 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('200×10%');
      await verify('결과 미리 보기 칸에 "20"이 표시된다', await 계산기.미리보기(), '20');
    });
    await test.step('키패드로 "50÷25%" 입력', async () => {
      await 계산기.식맞추기('50÷25%');
      await verify('결과 미리 보기 칸에 "200"이 표시된다', await 계산기.미리보기(), '200');
    });
  });

  await test.case(퍼센트만, async () => {
    await test.step('빈 수식 칸에서 [퍼센트] 키 입력', async () => {
      await 계산기.식맞추기('');
      await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
      await 계산기.식입력('%');
      await verify('결과 미리 보기 칸에 "형식 오류"가 표시된다', await 계산기.미리보기(), '형식 오류');
    });
  });

  await test.case(과학용펼침, async () => {
    await test.step('[과학용 버튼 표시] 버튼 선택', async () => {
      await 계산기.식맞추기('');
      await 계산기.과학용접기();
      await verify('과학용 버튼 접힘 상태', await 계산기.과학용접혔나(), true, { blocker: true });
      await 계산기.과학용표시버튼선택();
      await verify('√ · π · ^ · ! · 각도 단위 · sin · cos · tan · Inv · e · ln · log 버튼이 노출된다', await 계산기.과학용키다보이나(), true);
    });
  });

  await test.case(함수결과, async () => {
    await test.step('키패드로 "√9" 입력', async () => {
      await 계산기.과학용펼치기();
      await verify('과학용 버튼 펼침 상태', await 계산기.과학용펼쳤나(), true, { blocker: true });
      await 계산기.식맞추기('√9');
      await verify('결과 미리 보기 칸에 "3"이 표시된다', await 계산기.미리보기(), '3');
    });
    await test.step('키패드로 "2^10" 입력', async () => {
      await 계산기.식맞추기('2^10');
      await verify('결과 미리 보기 칸에 "1024"가 표시된다', await 계산기.미리보기(), '1024');
    });
    await test.step('키패드로 "5!" 입력', async () => {
      await 계산기.식맞추기('5!');
      await verify('결과 미리 보기 칸에 "120"이 표시된다', await 계산기.미리보기(), '120');
    });
    await test.step('[로그] 키 입력 후 "100" 입력', async () => {
      await 계산기.식맞추기('');
      await 계산기.함수키('로그');
      await 계산기.식입력('100');
      await verify('결과 미리 보기 칸에 "2"가 표시된다', await 계산기.미리보기(), '2');
    });
    await test.step('[자연 로그] 키 입력 후 [오일러의 수] 키 입력', async () => {
      await 계산기.식맞추기('');
      await 계산기.함수키('자연 로그');
      await 계산기.식입력('e');
      await verify('결과 미리 보기 칸에 "1"이 표시된다', await 계산기.미리보기(), '1');
    });
  });

  await test.case(역함수, async () => {
    await test.step('[역함수 표시] 버튼 선택', async () => {
      await 계산기.과학용펼치기();
      await verify('과학용 버튼 펼침 상태', await 계산기.과학용펼쳤나(), true, { blocker: true });
      await 계산기.역함수켜기();
      await verify('√ 키가 "제곱" 키로 변경된다', await 계산기.키이름('op_sqr'), '제곱');
      await verify('sin 키가 "역사인" 키로 변경된다', await 계산기.키이름('fun_arcsin'), '역사인');
      await verify('cos 키가 "역코사인" 키로 변경된다', await 계산기.키이름('fun_arccos'), '역코사인');
      await verify('tan 키가 "역탄젠트" 키로 변경된다', await 계산기.키이름('fun_arctan'), '역탄젠트');
      await verify('ln 키가 "지수 함수" 키로 변경된다', await 계산기.키이름('fun_exp'), '지수 함수');
      await verify('log 키가 "10의 거듭제곱" 키로 변경된다', await 계산기.키이름('fun_10pow'), '10의 거듭제곱');
    });
  });

  await test.case(각도전환, async () => {
    let 도단위미리보기: string | null = null;
    await test.step('[사인] 키 입력 후 "90" 입력', async () => {
      await 계산기.과학용펼치기();
      await 계산기.역함수끄기();
      await verify('과학용 버튼 펼침 상태', await 계산기.과학용펼쳤나(), true, { blocker: true });
      await 계산기.식맞추기('');
      await 계산기.함수키('사인');
      await 계산기.식입력('90');
      도단위미리보기 = await 계산기.미리보기();
      await verify('각도 단위 버튼 이름이 "라디안으로 전환"으로 표시된다', await 계산기.각도버튼이름(), '라디안으로 전환');
    });
    await test.step('[라디안으로 전환] 버튼 선택', async () => {
      await 계산기.각도버튼선택();
      await verify('각도 단위 버튼 이름이 "도로 전환"으로 변경된다', await 계산기.각도버튼이름(), '도로 전환');
      const 라디안미리보기 = await 계산기.미리보기();
      await verify('결과 미리 보기 칸의 결과가 다시 계산되어 변경된다', 도단위미리보기 !== null && 라디안미리보기 !== null && 라디안미리보기 !== 도단위미리보기, true);
    });
  });

  await test.case(음수제곱근, async () => {
    await test.step('키패드로 "√−4" 입력 후 [등호] 키 입력', async () => {
      await 계산기.과학용펼치기();
      await verify('과학용 버튼 펼침 상태', await 계산기.과학용펼쳤나(), true, { blocker: true });
      await 계산기.식맞추기('√−4');
      await 계산기.등호();
      await verify('결과 미리 보기 칸에 "실수를 사용해야 함"이 표시된다', await 계산기.미리보기(), '실수를 사용해야 함');
      await verify('수식 칸에 "√−4"가 그대로 남는다', await 계산기.수식(), '√−4');
    });
  });

  await test.case(큰수, async () => {
    await test.step('키패드로 "100!" 입력', async () => {
      await 계산기.과학용펼치기();
      await verify('과학용 버튼 펼침 상태', await 계산기.과학용펼쳤나(), true, { blocker: true });
      await 계산기.식맞추기('100!');
      await verify('결과 미리 보기 칸의 결과가 "E157"로 끝난다', ((await 계산기.미리보기()) ?? '').match(/E\d+$/)?.[0] ?? null, 'E157');
    });
  });
});
