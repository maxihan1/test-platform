import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기, 앱비우기, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계산기처음으로 } from './helpers/calculator.helper.js';
import { 계산기화면 } from './pages/calculator.page.js';
import { 추가옵션메뉴 } from './pages/options-menu.page.js';

const 네트워크없이 = defineCase({
  tcId: 'GCA-FN-STATE-001',
  name: '계산기 화면 네트워크가 끊긴 상태에서 키패드로 "9−4" 입력 시 결과 미리 보기 칸에 "5"가 표시된다',
  platforms: ['android'],
  precondition: ['수식 칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const 백그라운드식 = defineCase({
  tcId: 'GCA-FN-STATE-002',
  name: '계산기 화면 앱을 백그라운드로 5초 보냈다 돌아오기 시 수식 칸에 "12+3"이 그대로 남는다',
  platforms: ['android'],
  precondition: ['수식 칸에 "12+3" 입력 상태'],
  params: z.object({}),
  expected: null,
});

const 백그라운드결과 = defineCase({
  tcId: 'GCA-FN-STATE-003',
  name: '계산기 화면 결과가 표시된 채 앱을 백그라운드로 10초 보냈다 돌아오기 시 수식 칸 자리에 결과 "81"이 그대로 표시된다',
  platforms: ['android'],
  precondition: ['등호로 계산한 결과 "81" 표시 상태', '과학용 버튼 펼침 상태'],
  params: z.object({}),
  expected: null,
});

const 가로화면 = defineCase({
  tcId: 'GCA-FN-STATE-006',
  name: '계산기 화면 폰을 가로로 돌리기 시 키패드가 가로로 넓게 다시 배치된다',
  platforms: ['android'],
  precondition: ['수식 칸에 "7×8" 입력 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'GCA-TP-006',
  name: '식을 입력한 채 네트워크를 끊고 계산하고, 앱을 백그라운드로 보냈다 돌아오고, 폰을 가로로 돌려 본다',
  platforms: ['android'],
  precondition: [],
  cases: [네트워크없이, 백그라운드식, 백그라운드결과, 가로화면],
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

  await test.case(네트워크없이, async () => {
    await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
      await test.step('네트워크가 끊긴 상태에서 키패드로 "9−4" 입력', async () => {
        await 계산기.식맞추기('');
        await verify('수식 칸 비움 상태', await 계산기.수식비었나(), true, { blocker: true });
        await 계산기.식입력('9−4');
        await verify('결과 미리 보기 칸에 "5"가 표시된다', await 계산기.미리보기(), '5');
      });
      await test.step('네트워크가 끊긴 채 [등호] 키 입력', async () => {
        await 계산기.등호();
        await verify('수식 칸 자리에 결과 "5"가 표시된다', await 계산기.결과(), '5');
        await verify('기록 줄에 결과 "5"가 더해진다', await 계산기.기록줄결과(), '5');
        await verify('오류 안내 창이 노출되지 않는다', await 계산기.보이는가(메뉴.창글), false);
      });
      await test.step('네트워크가 끊긴 채 [기록 삭제] 실행', async () => {
        await 메뉴.기록모두삭제();
        await verify('기록이 모두 삭제된다', await 계산기.기록결과수(), 0);
      });
    });
  });

  await test.case(백그라운드식, async () => {
    await test.step('앱을 백그라운드로 5초 보냈다 돌아오기', async () => {
      if ((await 계산기.수식()) !== '12+3') await 계산기.식맞추기('12+3');
      await verify('수식 칸에 "12+3" 입력 상태', await 계산기.수식(), '12+3', { blocker: true });
      await 뒤로보냈다오기(driver, 5);
      await 계산기.떴나();
      await verify('수식 칸에 "12+3"이 그대로 남는다', await 계산기.수식(), '12+3');
      await verify('결과 미리 보기 칸에 "15"가 그대로 표시된다', await 계산기.미리보기(), '15');
    });
  });

  await test.case(백그라운드결과, async () => {
    await test.step('"3^4" 등호로 계산', async () => {
      await 계산기.과학용펼치기();
      await verify('과학용 버튼 펼침 상태', await 계산기.과학용펼쳤나(), true, { blocker: true });
      await 계산기.계산해두기('3^4');
      await verify('등호로 계산한 결과 "81" 표시 상태', await 계산기.결과(), '81', { blocker: true });
    });
    await test.step('결과가 표시된 채 앱을 백그라운드로 10초 보냈다 돌아오기', async () => {
      await 뒤로보냈다오기(driver, 10);
      await 계산기.떴나();
      await verify('수식 칸 자리에 결과 "81"이 그대로 표시된다', await 계산기.결과(), '81');
      await verify('기록 줄에 결과 "81"이 남아 있다', await 계산기.기록줄결과(), '81');
      await verify('과학용 버튼이 펼친 채로 남아 있다', await 계산기.과학용펼쳤나(), true);
    });
  });

  await test.case(가로화면, async () => {
    await test.step('폰을 가로로 돌리기', async () => {
      await 계산기.과학용접기();
      await 계산기.식맞추기('7×8');
      await verify('수식 칸에 "7×8" 입력 상태', await 계산기.수식(), '7×8', { blocker: true });
      await 폰상태에서(driver, { 방향: '가로' }, async () => {
        await 계산기.떴나();
        await verify('키패드가 가로로 넓게 다시 배치된다', await 계산기.키패드가로로넓은가(), true);
        await verify('수식 칸에 "7×8"이 그대로 남는다', await 계산기.수식(), '7×8');
      });
    });
  });
});
