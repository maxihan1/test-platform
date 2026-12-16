import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 굴려서찾았나 } from './helpers/app.helper.js';
import { 가입양식새로열기, 가입칸오류읽기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_SIGNUP_047 = defineCase({
  tcId: 'MDA-FN-SIGNUP-047',
  name: '[계정 만들기] 화면 이메일 입력칸에 "tc_signup" 입력 후 암호 입력칸 선택 시 이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['[계정 만들기] 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
    이메일: z.string().min(1).describe('넣을 이메일 — @ 가 없는 글').default('tc_signup'),
  }),
  expected: null,
});

const FN_SIGNUP_048 = defineCase({
  tcId: 'MDA-FN-SIGNUP-048',
  name: '[계정 만들기] 화면 암호 "qa_pass_01" · 암호 확인 "qa_pass_02" 입력 후 이메일 입력칸 선택 시 "비밀번호가 일치하지 않습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['[계정 만들기] 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    암호: z.string().min(1).describe('암호 입력칸에 넣을 글').default('qa_pass_01'),
    암호확인: z.string().min(1).describe('암호 확인 입력칸에 넣을 글 — 암호와 다른 글').default('qa_pass_02'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-194',
  name: '가입 양식 — 틀린 이메일과 다른 암호를 넣고 다른 칸으로 옮겨 오류 문구를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_047, FN_SIGNUP_048],
});

test(procedure, async ({ driver, params }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;
  const 암호확인아래오류읽기 = async (): Promise<string> => {
    await 굴려서찾았나(driver, '비밀번호가 일치하지 않습니다', { 목록: 'scroller', 최대: 3 });
    return 가입칸오류읽기(driver, '암호 확인', 10_000);
  };

  await test.cleanup('치울 것 없음 — 가입 양식을 보내지 않는다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_SIGNUP_047, async ({ params: 값 }) => {
    await test.step('이메일 입력칸에 "tc_signup" 입력 후 암호 입력칸 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면', await 가입.떴나(), true, { blocker: true });
      await 가입.칸눌러적기('이메일', 값.이메일);
      await 가입.칸누르기('암호');
      await verify('이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다', await 가입칸오류읽기(driver, '이메일', 10_000), '유효한 이메일 주소처럼 보이지 않습니다.');
    });
  });

  await test.case(FN_SIGNUP_048, async ({ params: 값 }) => {
    await test.step('암호 "qa_pass_01" · 암호 확인 "qa_pass_02" 입력 후 이메일 입력칸 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면', await 가입.떴나(), true, { blocker: true });
      await 가입.칸적기('암호', 값.암호);
      await 가입.칸눌러적기('암호 확인', 값.암호확인);
      await 가입.칸누르기('이메일');
      await verify('"비밀번호가 일치하지 않습니다." 문구가 노출된다', (await 암호확인아래오류읽기()).includes('비밀번호가 일치하지 않습니다.'), true);
    });
  });
});
