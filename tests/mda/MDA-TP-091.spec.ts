import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입단계열기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const 초대링크 = 'https://mastodon.maxihan.com/invite/qajoinmt';
const 유효값 = { 사용자명: 'tc_signup_form', 이메일: 'tc_signup@maxihan.com', 암호: 'qa_pass_01', '암호 확인': 'qa_pass_01' } as const;

const FN_SIGNUP_006 = defineCase({
  tcId: 'MDA-FN-SIGNUP-006',
  name: '[계정 만들기] 화면 사용자명 입력칸 비움 시 [다음] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_SIGNUP_007 = defineCase({
  tcId: 'MDA-FN-SIGNUP-007',
  name: '[계정 만들기] 화면 이메일 입력칸에 "tc_signup@maxihan.c" 입력 시 [다음] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    이메일: z.string().describe('넣을 이메일 — 마지막 점 뒤가 1자').default('tc_signup@maxihan.c'),
  }),
  expected: null,
});

const FN_SIGNUP_008 = defineCase({
  tcId: 'MDA-FN-SIGNUP-008',
  name: '[계정 만들기] 화면 이메일 입력칸에 "tc_signup@maxihan.co" 입력 시 [다음] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    이메일: z.string().describe('넣을 이메일 — 마지막 점 뒤가 2자').default('tc_signup@maxihan.co'),
  }),
  expected: null,
});

const FN_SIGNUP_009 = defineCase({
  tcId: 'MDA-FN-SIGNUP-009',
  name: '[계정 만들기] 화면 이메일 입력칸에 "tc_signup.maxihan.com" 입력 시 [다음] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    이메일: z.string().describe('넣을 이메일 — @ 가 없는 글').default('tc_signup.maxihan.com'),
  }),
  expected: null,
});

const FN_SIGNUP_010 = defineCase({
  tcId: 'MDA-FN-SIGNUP-010',
  name: '[계정 만들기] 화면 암호 두 칸에 같은 7자 입력 시 [다음] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    암호: z.string().length(7).describe('두 암호 칸에 넣을 글 — 7자').default('qa_pas1'),
  }),
  expected: null,
});

const FN_SIGNUP_011 = defineCase({
  tcId: 'MDA-FN-SIGNUP-011',
  name: '[계정 만들기] 화면 암호 두 칸에 같은 8자 입력 시 [다음] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    암호: z.string().length(8).describe('두 암호 칸에 넣을 글 — 8자').default('qa_pass1'),
  }),
  expected: null,
});

const FN_SIGNUP_012 = defineCase({
  tcId: 'MDA-FN-SIGNUP-012',
  name: '[계정 만들기] 화면 암호 확인 입력칸에 암호와 다른 8자 입력 시 [다음] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    암호확인: z.string().length(8).describe('암호 확인 칸에 넣을 글 — 암호 "qa_pass_01" 과 다른 8자').default('qa_pass2'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-091',
  name: '가입 양식 — 화면 모양을 보고 입력 규칙에 따라 다음 버튼이 켜지고 꺼지는 것을 본다 후반',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_006, FN_SIGNUP_007, FN_SIGNUP_008, FN_SIGNUP_009, FN_SIGNUP_010, FN_SIGNUP_011, FN_SIGNUP_012],
});

test(procedure, async ({ driver }) => {
  const 가입 = new 계정만들기화면(driver);

  async function 유효값채운양식(): Promise<void> {
    await 가입단계열기(driver, '계정 만들기', 초대링크);
    await 가입.모두적기(유효값);
    await verify('유효값을 채운 양식의 [다음] 버튼이 켜져 있다', await 가입.다음켜졌나(), true, { blocker: true });
  }

  await test.cleanup('치울 것 없음 — 가입을 보내지 않는다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_006, async () => {
    await test.step('사용자명 입력칸 비움', async () => {
      await 유효값채운양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.칸비우기('사용자명');
      await verify('[다음] 버튼이 비활성화된다', await 가입.다음켜졌나(), false);
    });
  });

  await test.case(FN_SIGNUP_007, async ({ params }) => {
    await test.step('이메일 입력칸에 "tc_signup@maxihan.c" 입력', async () => {
      await 유효값채운양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.칸적기('이메일', params.이메일);
      await verify('[다음] 버튼이 비활성화된다', await 가입.다음켜졌나(), false);
    });
  });

  await test.case(FN_SIGNUP_008, async ({ params }) => {
    await test.step('이메일 입력칸에 "tc_signup@maxihan.co" 입력', async () => {
      await 유효값채운양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.칸적기('이메일', params.이메일);
      await verify('[다음] 버튼이 활성화된다', await 가입.다음켜졌나(), true);
    });
  });

  await test.case(FN_SIGNUP_009, async ({ params }) => {
    await test.step('이메일 입력칸에 "tc_signup.maxihan.com" 입력', async () => {
      await 유효값채운양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.칸적기('이메일', params.이메일);
      await verify('[다음] 버튼이 비활성화된다', await 가입.다음켜졌나(), false);
    });
  });

  await test.case(FN_SIGNUP_010, async ({ params }) => {
    await test.step('암호 두 칸에 같은 7자 입력', async () => {
      await 유효값채운양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ 암호: params.암호, '암호 확인': params.암호 });
      await verify('[다음] 버튼이 비활성화된다', await 가입.다음켜졌나(), false);
    });
  });

  await test.case(FN_SIGNUP_011, async ({ params }) => {
    await test.step('암호 두 칸에 같은 8자 입력', async () => {
      await 유효값채운양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ 암호: params.암호, '암호 확인': params.암호 });
      await verify('[다음] 버튼이 활성화된다', await 가입.다음켜졌나(), true);
    });
  });

  await test.case(FN_SIGNUP_012, async ({ params }) => {
    await test.step('암호 확인 입력칸에 암호와 다른 8자 입력', async () => {
      await 유효값채운양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.칸적기('암호 확인', params.암호확인);
      await verify('[다음] 버튼이 비활성화된다', await 가입.다음켜졌나(), false);
    });
  });
});
