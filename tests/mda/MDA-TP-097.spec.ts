import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입값만들기, 가입양식새로열기, 가입칸오류읽기, 긴이메일만들기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const FN_SIGNUP_031 = defineCase({
  tcId: 'MDA-FN-SIGNUP-031',
  name: '[계정 만들기] 화면 이메일 입력칸에 320자 주소 입력 후 [다음] 버튼 선택 시 이메일 입력칸 아래 길이 오류 문구가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

const FN_SIGNUP_032 = defineCase({
  tcId: 'MDA-FN-SIGNUP-032',
  name: '[계정 만들기] 화면 이메일 입력칸에 321자 주소 입력 후 [다음] 버튼 선택 시 이메일 입력칸 아래 서버 오류 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-097',
  name: '가입 양식 — 이메일 길이 한도로 보내 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_031, FN_SIGNUP_032],
});

test(procedure, async ({ driver, params }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;

  await test.cleanup('치울 것 없음 — 메일 서버가 없는 도메인의 긴 이메일만 보낸다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_031, async () => {
    await test.step('이메일 입력칸에 320자 주소 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 이메일: 긴이메일만들기(320) });
      await 가입.다음누르기();
      await verify('이메일 입력칸 아래 길이 오류 문구가 노출되지 않는다', (await 가입칸오류읽기(driver, '이메일')).includes('320'), false);
    });
  });

  await test.case(FN_SIGNUP_032, async () => {
    await test.step('이메일 입력칸에 321자 주소 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 이메일: 긴이메일만들기(321) });
      await 가입.다음누르기();
      await verify('이메일 입력칸 아래 서버 오류 문구가 노출된다', (await 가입칸오류읽기(driver, '이메일')).includes('320자를 넘을 수 없습니다'), true);
    });
  });
});
