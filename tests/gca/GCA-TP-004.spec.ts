import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱비우기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계산기처음으로 } from './helpers/calculator.helper.js';
import { 계산기화면 } from './pages/calculator.page.js';
import { 추가옵션메뉴 } from './pages/options-menu.page.js';

const 빈기록 = defineCase({
  tcId: 'GCA-FN-HIST-006',
  name: '계산기 화면 기록이 없는 상태에서 기록 모드 버튼 선택 시 펼친 기록 영역에 "기록이 없습니다."가 표시된다',
  platforms: ['android'],
  precondition: ['기록 0건 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const 첫기록 = defineCase({
  tcId: 'GCA-FN-HIST-007',
  name: '계산기 화면 키패드로 "1+2" 입력 후 [등호] 키 입력 시 기록 줄에 "기록이 없습니다."가 표시되지 않는다',
  platforms: ['android'],
  precondition: ['기록 0건 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const 밀어서펼침 = defineCase({
  tcId: 'GCA-FN-HIST-001',
  name: '계산기 화면 계산 화면을 아래로 밀기 시 "현재 수식" 머리가 표시된다',
  platforms: ['android'],
  precondition: ['지난 계산 2건 상태(1+2 · 4+5)'],
  smoke: true,
  params: z.object({}),
  expected: null,
});

const 버튼토글 = defineCase({
  tcId: 'GCA-FN-HIST-002',
  name: '계산기 화면 기록 접힘 상태에서 기록 모드 버튼 선택 시 기록 영역이 펼쳐진다',
  platforms: ['android'],
  precondition: ['기록 영역 접힘 상태'],
  params: z.object({}),
  expected: null,
});

const 기록줄누름 = defineCase({
  tcId: 'GCA-FN-HIST-003',
  name: '계산기 화면 접힌 기록 줄 선택 시 기록 영역이 펼쳐지지 않는다',
  platforms: ['android'],
  precondition: ['기록 영역 접힘 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const 빈식에결과 = defineCase({
  tcId: 'GCA-FN-HIST-004',
  name: '계산기 화면 빈 수식 칸에서 펼친 기록의 결과 "42" 선택 시 수식 칸에 "42"가 표시된다',
  platforms: ['android'],
  precondition: ['기록에 지난 결과 "42" 있음'],
  params: z.object({}),
  expected: null,
});

const 연산자뒤결과 = defineCase({
  tcId: 'GCA-FN-HIST-005',
  name: '계산기 화면 수식 칸에 "2+" 입력 후 펼친 기록의 결과 "42" 선택 시 결과 미리 보기 칸에 "44"가 표시된다',
  platforms: ['android'],
  precondition: ['기록에 지난 결과 "42" 있음'],
  params: z.object({}),
  expected: null,
});

const 삭제취소 = defineCase({
  tcId: 'GCA-FN-MENU-001',
  name: '계산기 화면 [추가 옵션] 버튼 선택 후 [기록 삭제] 메뉴 선택 시 "기록 및 메모리를 삭제하시겠습니까?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['기록에 지난 계산 "1+2" 있음'],
  params: z.object({}),
  expected: null,
});

const 삭제확인 = defineCase({
  tcId: 'GCA-FN-MENU-002',
  name: '계산기 화면 [기록 삭제] 확인 창에서 [삭제] 버튼 선택 시 기록이 모두 삭제된다',
  platforms: ['android'],
  precondition: ['수식 칸에 "7+6" 입력 상태', '기록에 지난 계산 "1+2" 있음'],
  smoke: true,
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'GCA-TP-004',
  name: '기록이 없을 때와 있을 때 기록을 펼쳐 보고, 지난 결과를 식에 넣은 뒤 기록을 삭제한다',
  platforms: ['android'],
  precondition: [],
  cases: [빈기록, 첫기록, 밀어서펼침, 버튼토글, 기록줄누름, 빈식에결과, 연산자뒤결과, 삭제취소, 삭제확인],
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

  await test.case(빈기록, async () => {
    await test.step('기록이 없는 상태에서 기록 모드 버튼 선택', async () => {
      await 계산기.기록접기();
      await verify('기록 0건 상태', await 계산기.기록결과수(), 0, { blocker: true });
      await 계산기.기록모드버튼선택();
      await 계산기.기록펼쳤나(10_000);
      await verify('펼친 기록 영역에 "기록이 없습니다."가 표시된다', await 계산기.빈기록글(), '기록이 없습니다.');
      await verify('펼친 기록 영역에 지난 식이 표시되지 않는다', await 계산기.기록식들(), null);
    });
  });

  await test.case(첫기록, async () => {
    await test.step('키패드로 "1+2" 입력 후 [등호] 키 입력', async () => {
      await 계산기.기록접기();
      await verify('기록 0건 상태', await 계산기.기록결과수(), 0, { blocker: true });
      await 계산기.식맞추기('1+2');
      await 계산기.등호();
      await 계산기.결과();
      await verify('기록 줄에 "기록이 없습니다."가 표시되지 않는다', (await 계산기.빈기록글()) === null, true);
      await verify('기록 줄에 지난 계산 결과가 표시된다', (await 계산기.기록줄결과()) !== null, true);
    });
  });

  await test.case(밀어서펼침, async () => {
    await test.step('지난 계산 "1+2" 와 "4+5" 만들기', async () => {
      await 계산기.기록접기();
      await 메뉴.기록모두삭제();
      await 계산기.계산해두기('1+2');
      await 계산기.식입력('4+5=');
      await 계산기.결과();
      await verify('지난 계산 2건 상태(1+2 · 4+5)', await 계산기.기록줄결과(), '9', { blocker: true });
    });
    await test.step('계산 화면을 아래로 밀기', async () => {
      await 계산기.계산화면아래로밀기();
      await 계산기.기록펼쳤나(10_000);
      await verify('"현재 수식" 머리가 표시된다', await 계산기.현재수식머리글(), '현재 수식');
    });
    await test.step('[기록 더보기…] 손잡이를 아래로 밀기', async () => {
      await 계산기.기록손잡이아래로밀기();
      await verify('기록 영역에 날짜 머리 "오늘"이 표시된다', await 계산기.날짜머리글(), '오늘');
      await verify('지난 식이 "1+2, 4+5" 차례로 표시된다', await 계산기.기록식들(), '1+2, 4+5');
    });
  });

  await test.case(버튼토글, async () => {
    await test.step('기록 접힘 상태에서 기록 모드 버튼 선택', async () => {
      await 계산기.기록접기();
      await verify('기록 영역 접힘 상태', await 계산기.기록접혔나(), true, { blocker: true });
      await 계산기.기록모드버튼선택();
      await verify('기록 영역이 펼쳐진다', await 계산기.기록펼쳤나(10_000), true);
    });
    await test.step('기록 펼침 상태에서 기록 모드 버튼 선택', async () => {
      await 계산기.기록모드버튼선택();
      await verify('기록 영역이 접힌다', await 계산기.기록접혔나(10_000), true);
    });
  });

  await test.case(기록줄누름, async () => {
    await test.step('접힌 기록 줄 선택', async () => {
      await 계산기.기록접기();
      await verify('기록 영역 접힘 상태', await 계산기.기록접혔나(), true, { blocker: true });
      await 계산기.기록줄누르기();
      await verify('기록 영역이 펼쳐지지 않는다', await 계산기.기록펼쳤나(3_000), false);
    });
  });

  await test.case(빈식에결과, async () => {
    await test.step('지난 결과 "42" 만들기', async () => {
      await 계산기.기록접기();
      await 메뉴.기록모두삭제();
      await 계산기.계산해두기('6×7');
      await 계산기.모두지우기();
      await 계산기.기록펼치기();
      await verify('기록에 지난 결과 "42" 있음', await 계산기.기록줄결과(), '42', { blocker: true });
    });
    await test.step('빈 수식 칸에서 펼친 기록의 결과 "42" 선택', async () => {
      await 계산기.기록결과누르기('42');
      await verify('수식 칸에 "42"가 표시된다', await 계산기.수식(), '42');
      await verify('기록 영역이 펼친 채로 남는다', await 계산기.기록펼쳤나(), true);
    });
  });

  await test.case(연산자뒤결과, async () => {
    await test.step('수식 칸에 "2+" 입력 후 펼친 기록의 결과 "42" 선택', async () => {
      if ((await 계산기.기록줄결과()) !== '42') {
        await 계산기.기록접기();
        await 메뉴.기록모두삭제();
        await 계산기.계산해두기('6×7');
      }
      await 계산기.기록펼치기();
      await verify('기록에 지난 결과 "42" 있음', await 계산기.기록줄결과(), '42', { blocker: true });
      await 계산기.식맞추기('2+');
      await 계산기.기록펼치기();
      await 계산기.기록결과누르기('42');
      await verify('결과 미리 보기 칸에 "44"가 표시된다', await 계산기.미리보기(), '44');
    });
  });

  await test.case(삭제취소, async () => {
    await test.step('지난 계산 "1+2" 만들기', async () => {
      await 계산기.기록접기();
      await 메뉴.기록모두삭제();
      await 계산기.계산해두기('1+2');
      await verify('기록에 지난 계산 "1+2" 있음', await 계산기.기록결과수(), 1, { blocker: true });
    });
    await test.step('[추가 옵션] 버튼 선택 후 [기록 삭제] 메뉴 선택', async () => {
      await 메뉴.열기();
      await 메뉴.고르기('기록 삭제');
      await verify('"기록 및 메모리를 삭제하시겠습니까?" 확인 창이 노출된다', await 메뉴.창글읽기(), '기록 및 메모리를 삭제하시겠습니까?');
    });
    await test.step('[취소] 버튼 선택', async () => {
      await 메뉴.취소();
      await verify('기록에 지난 계산이 그대로 남는다', await 계산기.기록결과수(), 1);
    });
  });

  await test.case(삭제확인, async () => {
    await test.step('지난 계산이 있는 채로 "7+6" 입력', async () => {
      await 계산기.기록접기();
      if ((await 계산기.기록결과수()) === 0) await 계산기.계산해두기('1+2');
      await 계산기.식맞추기('7+6');
      await verify('기록에 지난 계산 "1+2" 있음', (await 계산기.기록결과수()) > 0, true, { blocker: true });
      await verify('수식 칸에 "7+6" 입력 상태', await 계산기.수식(), '7+6', { blocker: true });
      await 메뉴.열기();
      await 메뉴.고르기('기록 삭제');
      await 메뉴.창떴나();
    });
    await test.step('[기록 삭제] 확인 창에서 [삭제] 버튼 선택', async () => {
      await 메뉴.확인();
      await verify('기록이 모두 삭제된다', await 계산기.기록결과수(), 0);
      await verify('수식 칸의 식이 삭제된다', await 계산기.수식비워질때까지(), true);
    });
  });
});
