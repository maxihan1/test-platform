import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 꺼진뒤다시열기, 앱다시켜기, 앱비우기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계산기처음으로 } from './helpers/calculator.helper.js';
import { 계산기화면 } from './pages/calculator.page.js';
import { 추가옵션메뉴 } from './pages/options-menu.page.js';

const 다시켜기식 = defineCase({
  tcId: 'GCA-FN-STATE-004',
  name: '계산기 화면 앱을 완전히 끄고 다시 켜기 시 수식 칸이 비워진다',
  platforms: ['android'],
  precondition: ['수식 칸에 "4+5" 입력 상태', '기록에 지난 계산 "1+2" 있음'],
  params: z.object({}),
  expected: null,
});

const 다시켜기각도 = defineCase({
  tcId: 'GCA-FN-SCI-004',
  name: '계산기 화면 라디안 상태에서 앱을 완전히 끄고 다시 켜기 시 각도 단위 버튼 이름이 "도로 전환"으로 남아 있다',
  platforms: ['android'],
  precondition: ['각도 단위 라디안 상태'],
  params: z.object({}),
  expected: null,
});

const 다시켜기테마 = defineCase({
  tcId: 'GCA-FN-MENU-005',
  name: '계산기 화면 테마를 밝게 고른 채 앱을 완전히 끄고 다시 켜기 시 다시 연 [테마 선택] 창에 "밝게"가 선택된 상태로 표시된다',
  platforms: ['android'],
  precondition: ['테마 "밝게" 적용 상태'],
  params: z.object({}),
  expected: null,
});

const 데이터비우기 = defineCase({
  tcId: 'GCA-FN-STATE-005',
  name: '계산기 화면 앱 데이터를 비우고 처음 켜기 시 권한 요청 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['계산기 화면 노출 상태'],
  params: z.object({}),
  expected: null,
});

const 뒤로가기 = defineCase({
  tcId: 'GCA-FN-SCREEN-001',
  name: '계산기 화면 뒤로 가기 키 입력 시 홈 화면으로 나간다',
  platforms: ['android'],
  precondition: ['수식 칸에 "7+8" 입력 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const 꺼진뒤열기 = defineCase({
  tcId: 'GCA-FN-SCREEN-002',
  name: '계산기 화면 시스템이 앱을 끈 뒤 다시 열기 시 계산기 화면으로 돌아온다',
  platforms: ['android'],
  precondition: ['수식 칸에 "7+8" 입력 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'GCA-TP-007',
  name: '앱을 끄고 다시 켜거나 데이터를 비운 뒤 식 · 기록 · 각도 단위 · 테마가 남는지 보고, 뒤로 가기와 시스템 종료 뒤에도 식이 남는지 본다',
  platforms: ['android'],
  precondition: [],
  cases: [다시켜기식, 다시켜기각도, 다시켜기테마, 데이터비우기, 뒤로가기, 꺼진뒤열기],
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

  await test.case(다시켜기식, async () => {
    await test.step('지난 계산 "1+2" 뒤 "4+5" 입력', async () => {
      await 계산기.계산해두기('1+2');
      await 계산기.식입력('4+5');
      await verify('기록에 지난 계산 "1+2" 있음', (await 계산기.기록결과수()) > 0, true, { blocker: true });
      await verify('수식 칸에 "4+5" 입력 상태', await 계산기.수식(), '4+5', { blocker: true });
    });
    await test.step('앱을 완전히 끄고 다시 켜기', async () => {
      await 앱다시켜기(driver, 계산기화면.꾸러미);
      await 계산기.떴나(15_000);
      await verify('수식 칸이 비워진다', await 계산기.수식비었나(), true);
    });
    await test.step('다시 켠 뒤 기록 모드 버튼 선택', async () => {
      await 계산기.기록펼치기();
      await verify('기록에 지난 식 "1+2"가 남아 있다', await 계산기.기록식들(), '1+2');
      await 계산기.기록접기();
    });
  });

  await test.case(다시켜기각도, async () => {
    await test.step('각도 단위를 라디안으로 바꾸기', async () => {
      await 계산기.과학용펼치기();
      await 계산기.라디안으로맞추기();
      await verify('각도 단위 라디안 상태', await 계산기.각도버튼이름(), '도로 전환', { blocker: true });
    });
    await test.step('라디안 상태에서 앱을 완전히 끄고 다시 켜기', async () => {
      await 앱다시켜기(driver, 계산기화면.꾸러미);
      await 계산기.떴나(15_000);
      await 계산기.과학용펼치기();
      await verify('각도 단위 버튼 이름이 "도로 전환"으로 남아 있다', await 계산기.각도버튼이름(), '도로 전환');
      await 계산기.도로되돌리기();
      await 계산기.과학용접기();
    });
  });

  await test.case(다시켜기테마, async () => {
    await test.step('테마를 밝게 적용', async () => {
      await 메뉴.테마적용('밝게');
      await 계산기.떴나();
      await 메뉴.테마창열기();
      await verify('테마 "밝게" 적용 상태', await 메뉴.선택된테마(), '밝게', { blocker: true });
      await 메뉴.취소();
    });
    await test.step('테마를 밝게 고른 채 앱을 완전히 끄고 다시 켜기', async () => {
      await 앱다시켜기(driver, 계산기화면.꾸러미);
      await 계산기.떴나(15_000);
      await 메뉴.테마창열기();
      await verify('다시 연 [테마 선택] 창에 "밝게"가 선택된 상태로 표시된다', await 메뉴.선택된테마(), '밝게');
      await 메뉴.취소();
    });
  });

  await test.case(데이터비우기, async () => {
    await test.step('앱 데이터를 비우고 처음 켜기', async () => {
      await 메뉴.창닫기();
      await verify('계산기 화면 노출 상태', await 계산기.떴나(), true, { blocker: true });
      await 앱비우기(driver);
      await 계산기.떴나(15_000);
      await verify('권한 요청 창이 노출되지 않는다', await 계산기.지금앱(), 계산기화면.꾸러미);
      await verify('계산기 화면이 바로 노출된다', await 계산기.떴나(), true);
    });
  });

  await test.case(뒤로가기, async () => {
    await test.step('뒤로 가기 키 입력', async () => {
      await 계산기.열기();
      await 계산기.식맞추기('7+8');
      await verify('수식 칸에 "7+8" 입력 상태', await 계산기.수식(), '7+8', { blocker: true });
      await 계산기.뒤로가기();
      await 계산기.안보일때까지(계산기.등호키, 10_000);
      await verify('홈 화면으로 나간다', await 계산기.앞에있나(), false);
    });
    await test.step('계산기 앱 다시 열기', async () => {
      await 계산기.열기();
      await verify('수식 칸에 입력하던 "7+8"이 남아 있다', await 계산기.수식(), '7+8');
    });
  });

  await test.case(꺼진뒤열기, async () => {
    await test.step('시스템이 앱을 끈 뒤 다시 열기', async () => {
      await 계산기.열기();
      await 계산기.식맞추기('7+8');
      await verify('수식 칸에 "7+8" 입력 상태', await 계산기.수식(), '7+8', { blocker: true });
      await 꺼진뒤다시열기(driver);
      await verify('계산기 화면으로 돌아온다', await 계산기.떴나(15_000), true);
      await verify('수식 칸에 입력하던 "7+8"이 남아 있다', await 계산기.수식(), '7+8');
    });
  });
});
