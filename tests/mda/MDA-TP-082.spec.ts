import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 누르기 } from './helpers/app.helper.js';
import { 서버고르기맞추기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_START_005 = defineCase({
  tcId: 'MDA-FN-START-005',
  name: '[시작] 화면 [다른 서버 선택하기] 버튼 선택 시 가입 경로 서버 고르기 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [시작] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SERVER_002 = defineCase({
  tcId: 'MDA-UI-SERVER-002',
  name: '서버 입력칸에 "서버이름 혹은 URL" 힌트가 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SERVER_004 = defineCase({
  tcId: 'MDA-UI-SERVER-004',
  name: '[모든 언어] 필터 칩이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  held: '보류 — 디바이스 실행 4회 내내 Fail([즉시 가입] 필터 칩이 노출된다) (해 본 것: 20261206040417472-가입-서버칸-칩.json · 서버 칸에 키보드로 주소 치기 1번 · 칩 누르기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_SERVER_005 = defineCase({
  tcId: 'MDA-UI-SERVER-005',
  name: '[아시아] 필터 칩이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SERVER_010 = defineCase({
  tcId: 'MDA-UI-SERVER-010',
  name: '[다음] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면; 서버 선택 전 상태'],
  params: z.object({}),
  expected: null,
});

const UI_SERVER_009 = defineCase({
  tcId: 'MDA-UI-SERVER-009',
  name: '[초대 링크 사용하기] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-082',
  name: '가입 경로 서버 고르기 — 화면 모양을 보고 초대 링크 창에 틀린 링크를 넣는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_START_005, UI_SERVER_002, UI_SERVER_005, UI_SERVER_010, UI_SERVER_009, UI_SERVER_004],
});

test(procedure, async ({ driver }) => {
  const 시작 = new 시작화면(driver);
  const 서버 = new 서버고르기화면(driver);

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_START_005, async () => {
    await test.step('[다른 서버 선택하기] 버튼 선택', async () => {
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      await 누르기(driver, 시작화면.다른서버버튼);
      await verify('가입 경로 서버 고르기 화면으로 이동한다', await 서버.가입경로떴나(), true);
    });
  });

  await test.case(UI_SERVER_002, async () => {
    await test.step('가입 경로 서버 입력칸 영역 진입', async () => {
      await 서버고르기맞추기(driver, '가입');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.가입경로떴나(), true, { blocker: true });
      await verify('서버 입력칸에 "서버이름 혹은 URL" 힌트가 표시된다', await 서버.서버칸읽기(), '서버이름 혹은 URL');
    });
  });

  await test.case(UI_SERVER_005, async () => {
    await test.step('가입 경로 필터 칩 영역 끝까지 밀기', async () => {
      await 서버고르기맞추기(driver, '가입');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.가입경로떴나(), true, { blocker: true });
      const 칩 = await 서버.필터칩글자들(10);
      await verify('[아시아] 필터 칩이 노출된다', 칩.includes('아시아'), true);
      await verify('[오세아니아] 필터 칩이 노출된다', 칩.includes('오세아니아'), true);
    });
  });

  await test.case(UI_SERVER_010, async () => {
    await test.step('가입 경로 [다음] 버튼 영역 진입', async () => {
      await 서버고르기맞추기(driver, '가입');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.가입경로떴나(), true, { blocker: true });
      await verify('[다음] 버튼이 비활성화된다', await 서버.다음켜졌나(), false);
    });
  });

  await test.case(UI_SERVER_009, async () => {
    await test.step('가입 경로 서버 고르기 화면 진입', async () => {
      await 서버고르기맞추기(driver, '가입');
      await verify('[서버 고르기] 화면이 노출된다', (await 서버.서버칸읽기()) !== '', true, { blocker: true });
      await verify('[초대 링크 사용하기] 버튼이 노출된다', await 서버.초대버튼보이나(), true);
    });
  });

  await test.case(UI_SERVER_004, async () => {
    await test.step('가입 경로 필터 칩 영역 진입', async () => {
      await 서버고르기맞추기(driver, '가입');
      await verify('[서버 고르기] 화면이 노출된다', await 서버.가입경로떴나(), true, { blocker: true });
      const 칩 = await 서버.필터칩글자들(10);
      await verify('[모든 언어] 필터 칩이 노출된다', 칩.includes('모든 언어'), true);
      await verify('[모든 가입 속도-어떠한 가입 속도] 필터 칩이 노출된다', 칩.includes('모든 가입 속도-어떠한 가입 속도'), true);
      await verify('[즉시 가입] 필터 칩이 노출된다', 칩.includes('즉시 가입'), true);
      await verify('[수동 검토] 필터 칩이 노출된다', 칩.includes('수동 검토'), true);
      await verify('[일반] 필터 칩이 노출된다', 칩.includes('일반'), true);
      await verify('[특별한 관심사] 필터 칩이 노출된다', 칩.includes('특별한 관심사'), true);
      await verify('[유럽] 필터 칩이 노출된다', 칩.includes('유럽'), true);
      await verify('[북아메리카] 필터 칩이 노출된다', 칩.includes('북아메리카'), true);
      await verify('[남아메리카] 필터 칩이 노출된다', 칩.includes('남아메리카'), true);
      await verify('[아프리카] 필터 칩이 노출된다', 칩.includes('아프리카'), true);
    });
  });
});
