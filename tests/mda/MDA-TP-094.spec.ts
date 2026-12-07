import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입값만들기, 가입양식새로열기, 가입칸오류읽기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const FN_SIGNUP_027 = defineCase({
  tcId: 'MDA-FN-SIGNUP-027',
  name: '[계정 만들기] 화면 이메일 입력칸에 "%" 가 든 주소 입력 후 [다음] 버튼 선택 시 이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다) (해 본 것: 20261206034858601-가입-양식-오류.json · 가입 양식 이메일 · 암호 넣고 [다음] 6번)',
  techniques: ['동등 분할'],
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
    이메일: z.string().min(1).describe('넣을 이메일 — "%" 가 든 주소').default('tc%signup@mastodon.maxihan.com'),
  }),
  expected: null,
});

const FN_SIGNUP_028 = defineCase({
  tcId: 'MDA-FN-SIGNUP-028',
  name: '[계정 만들기] 화면 이메일 입력칸에 쉼표가 든 주소 입력 후 [다음] 버튼 선택 시 이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다) (해 본 것: 20261206034858601-가입-양식-오류.json · 가입 양식 이메일 · 암호 넣고 [다음] 6번)',
  techniques: ['동등 분할'],
  params: z.object({
    이메일: z.string().min(1).describe('넣을 이메일 — 쉼표가 든 주소').default('tc,signup@mastodon.maxihan.com'),
  }),
  expected: null,
});

const FN_SIGNUP_029 = defineCase({
  tcId: 'MDA-FN-SIGNUP-029',
  name: '[계정 만들기] 화면 이메일 입력칸에 큰따옴표가 든 주소 입력 후 [다음] 버튼 선택 시 이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다) (해 본 것: 20261206034858601-가입-양식-오류.json · 가입 양식 이메일 · 암호 넣고 [다음] 6번)',
  techniques: ['동등 분할'],
  params: z.object({
    이메일: z.string().min(1).describe('넣을 이메일 — 큰따옴표가 든 주소').default('tc"signup@mastodon.maxihan.com'),
  }),
  expected: null,
});

const FN_SIGNUP_030 = defineCase({
  tcId: 'MDA-FN-SIGNUP-030',
  name: '[계정 만들기] 화면 이메일 입력칸에 공백이 든 주소 입력 후 [다음] 버튼 선택 시 이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다) (해 본 것: 20261206034858601-가입-양식-오류.json · 가입 양식 이메일 · 암호 넣고 [다음] 6번)',
  techniques: ['동등 분할'],
  params: z.object({
    이메일: z.string().min(1).describe('넣을 이메일 — 가운데 공백이 든 주소').default('tc signup@mastodon.maxihan.com'),
  }),
  expected: null,
});

const FN_SIGNUP_033 = defineCase({
  tcId: 'MDA-FN-SIGNUP-033',
  name: '[계정 만들기] 화면 이메일 입력칸에 끝이 하이픈인 도메인 주소 입력 후 [다음] 버튼 선택 시 이메일 입력칸 아래 "존재하지 않는 것 같습니다" 가 든 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(이메일 입력칸 아래 "존재하지 않는 것 같습니다" 가 든 문구가 노출된다) (해 본 것: 20261206034858601-가입-양식-오류.json · 가입 양식 이메일 · 암호 넣고 [다음] 6번)',
  techniques: ['동등 분할'],
  params: z.object({
    이메일: z.string().min(1).describe('넣을 이메일 — 도메인 끝이 하이픈인 주소').default('tcsignup@maxihan-.com'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-094',
  name: '가입 양식 — 이메일 칸을 서버가 거절하는 값으로 보내 오류 문구를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_027, FN_SIGNUP_028, FN_SIGNUP_029, FN_SIGNUP_030, FN_SIGNUP_033],
});

test(procedure, async ({ driver, params }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;

  await test.cleanup('치울 것 없음 — 가입이 끝나지 않는 이메일만 보낸다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_027, async ({ params: 값 }) => {
    await test.step('이메일 입력칸에 "%" 가 든 주소 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 이메일: 값.이메일 });
      await 가입.다음누르기();
      await verify('이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다', await 가입칸오류읽기(driver, '이메일'), '유효한 이메일 주소처럼 보이지 않습니다.');
    });
  });

  await test.case(FN_SIGNUP_028, async ({ params: 값 }) => {
    await test.step('이메일 입력칸에 쉼표가 든 주소 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 이메일: 값.이메일 });
      await 가입.다음누르기();
      await verify('이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다', await 가입칸오류읽기(driver, '이메일'), '유효한 이메일 주소처럼 보이지 않습니다.');
    });
  });

  await test.case(FN_SIGNUP_029, async ({ params: 값 }) => {
    await test.step('이메일 입력칸에 큰따옴표가 든 주소 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 이메일: 값.이메일 });
      await 가입.다음누르기();
      await verify('이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다', await 가입칸오류읽기(driver, '이메일'), '유효한 이메일 주소처럼 보이지 않습니다.');
    });
  });

  await test.case(FN_SIGNUP_030, async ({ params: 값 }) => {
    await test.step('이메일 입력칸에 공백이 든 주소 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 이메일: 값.이메일 });
      await 가입.다음누르기();
      await verify('이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다', await 가입칸오류읽기(driver, '이메일'), '유효한 이메일 주소처럼 보이지 않습니다.');
    });
  });

  await test.case(FN_SIGNUP_033, async ({ params: 값 }) => {
    await test.step('이메일 입력칸에 끝이 하이픈인 도메인 주소 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 이메일: 값.이메일 });
      await 가입.다음누르기();
      const 오류 = await 가입칸오류읽기(driver, '이메일');
      await verify('이메일 입력칸 아래 "존재하지 않는 것 같습니다" 가 든 문구가 노출된다', 오류.includes('존재하지 않는 것 같습니다'), true);
    });
  });
});
