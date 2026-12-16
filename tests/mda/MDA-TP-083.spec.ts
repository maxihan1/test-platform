import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 누르기 } from './helpers/app.helper.js';
import { 서버고르기맞추기, 서버안내창보이나 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

async function 서버없음안내읽기(driver: AppDriver): Promise<string> {
  if (!(await 뜰때까지(driver, 서버고르기화면.빈안내, 5_000))) return '';
  return driver.$(서버고르기화면.빈안내).getText();
}

const FN_SERVER_004 = defineCase({
  tcId: 'MDA-FN-SERVER-004',
  name: '[서버 고르기] 화면 [초대 링크 사용하기] 버튼 선택 시 [초대 링크 입력하기] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_022 = defineCase({
  tcId: 'MDA-FN-SERVER-022',
  name: '[서버 고르기] 화면 초대 링크 입력칸에 "qajoinmt" 입력 후 창의 확인 버튼 선택 시 입력칸 아래 "이 초대 링크는 유효하지 않습니다." 문구가 빨간색으로 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면; [초대 링크 입력하기] 창'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_023 = defineCase({
  tcId: 'MDA-FN-SERVER-023',
  name: '[서버 고르기] 화면 초대 링크 입력칸에 "https://mastodon.maxihan.com/invite/qanocode0" 입력 후 창의 확인 버튼 선택 시 입력칸 아래 "이 초대 링크는 유효하지 않습니다." 문구가 빨간색으로 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면; [초대 링크 입력하기] 창'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_016 = defineCase({
  tcId: 'MDA-FN-SERVER-016',
  name: '[서버 고르기] 화면 서버 입력칸에 "qanomatchzzz" 입력 시 서버 목록이 비어 있다',
  platforms: ['android'],
  precondition: ['가입 경로 서버 고르기 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SERVER_007 = defineCase({
  tcId: 'MDA-UI-SERVER-007',
  name: '카탈로그 서버 카드가 1건 이상 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-083',
  name: '가입 경로 서버 고르기 — 화면 모양을 보고 초대 링크 창에 틀린 링크를 넣는다 후반',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SERVER_004, FN_SERVER_022, FN_SERVER_023, UI_SERVER_007, FN_SERVER_016],
});

test(procedure, async ({ driver }) => {
  const 서버 = new 서버고르기화면(driver);

  const 초대창으로 = async (): Promise<boolean> => {
    if (await 서버.초대창떴나(2_000)) return true;
    await 서버고르기맞추기(driver, '가입');
    await 서버.초대창열기();
    return 서버.초대창떴나();
  };

  const 가입경로로 = async (): Promise<boolean> => {
    if (await 서버.초대창떴나(1_000)) await 서버.초대창취소누르기();
    await 서버고르기맞추기(driver, '가입');
    return 서버.가입경로떴나();
  };

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_SERVER_004, async () => {
    await test.step('[초대 링크 사용하기] 버튼 선택', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 누르기(driver, 서버고르기화면.초대버튼);
      await verify('[초대 링크 입력하기] 창이 노출된다', await 서버.초대창떴나(), true);
    });
  });

  await test.case(FN_SERVER_022, async () => {
    await test.step('초대 링크 입력칸에 "qajoinmt" 입력 후 창의 확인 버튼 선택', async () => {
      await verify('[초대 링크 입력하기] 창 입력칸이 노출된다', await 초대창으로(), true, { blocker: true });
      await 서버.초대링크적기('qajoinmt');
      await 서버.초대창다음누르기();
      await verify('입력칸 아래 "이 초대 링크는 유효하지 않습니다." 문구가 빨간색으로 노출된다', await 서버.초대안내읽기(), '이 초대 링크는 유효하지 않습니다.');
      await verify('안내 창이 노출되지 않는다', await 서버안내창보이나(driver), false);
    });
  });

  await test.case(FN_SERVER_023, async () => {
    await test.step('초대 링크 입력칸에 "https://mastodon.maxihan.com/invite/qanocode0" 입력 후 창의 확인 버튼 선택', async () => {
      await verify('[초대 링크 입력하기] 창 입력칸이 노출된다', await 초대창으로(), true, { blocker: true });
      await 서버.초대링크적기('https://mastodon.maxihan.com/invite/qanocode0');
      await 서버.초대창다음누르기();
      await verify('입력칸 아래 "이 초대 링크는 유효하지 않습니다." 문구가 빨간색으로 노출된다', await 서버.초대안내읽기(), '이 초대 링크는 유효하지 않습니다.');
      await verify('안내 창이 노출되지 않는다', await 서버안내창보이나(driver), false);
    });
  });

  await test.case(UI_SERVER_007, async () => {
    await test.step('가입 경로 서버 목록 영역 진입', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸비우기();
      await verify('카탈로그 서버 카드가 1건 이상 표시된다', (await 서버.서버이름들()).length >= 1, true);
    });
  });

  await test.case(FN_SERVER_016, async () => {
    await test.step('서버 입력칸에 "qanomatchzzz" 입력', async () => {
      await verify('가입 경로 서버 고르기 화면', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸비우기();
      const 앞목록 = (await 서버.서버이름들()).join(' · ');
      await verify('가입 경로 서버 목록이 표시된다', 앞목록 !== '', true, { blocker: true });
      await 서버.서버칸에치기('qanomatchzzz');
      await 될때까지(driver, async () => (await 서버.빈안내보이나()) || (await 서버.서버이름들(0)).join(' · ') !== 앞목록, 10_000);
      await verify('서버 목록이 비어 있다', (await 서버.서버이름들(0)).length, 0);
      const 안내 = await 서버없음안내읽기(driver);
      await verify('“qanomatchzzz” 서버를 찾을 수 없습니다 문구가 노출된다', 안내.includes('qanomatchzzz') && 안내.includes('서버를 찾을 수 없습니다'), true);
    });
  });
});
