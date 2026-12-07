import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 가입단계열기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { type 가입칸, 계정만들기화면 } from './pages/signup.page.js';

const 초대링크 = 'https://mastodon.maxihan.com/invite/qajoinmt';
const 유효값 = { 사용자명: 'tc_signup_form', 이메일: 'tc_signup@maxihan.com', 암호: 'qa_pass_01', '암호 확인': 'qa_pass_01' } as const;
const 모든칸: 가입칸[] = ['이름', '사용자명', '이메일', '암호', '암호 확인'];

const FN_SIGNUP_004 = defineCase({
  tcId: 'MDA-FN-SIGNUP-004',
  name: '[계정 만들기] 화면 이름 입력칸 비운 채 나머지 칸에 유효 값 입력 시 [다음] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_SIGNUP_013 = defineCase({
  tcId: 'MDA-FN-SIGNUP-013',
  name: '[계정 만들기] 화면 이름 입력칸에만 "QA 이름" 입력 시 [다음] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면'],
  params: z.object({
    이름: z.string().min(1).describe('이름 칸에 넣을 글 — 1자 이상').default('QA 이름'),
  }),
  expected: null,
});

const FN_SIGNUP_014 = defineCase({
  tcId: 'MDA-FN-SIGNUP-014',
  name: '[계정 만들기] 화면 이메일 입력칸에 "tc_signup" 입력 후 암호 입력칸 선택 시 이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다) (해 본 것: 20261206034858601-가입-양식-오류.json · 가입 양식 이메일 · 암호 넣고 [다음] 6번)',
  techniques: ['동등 분할'],
  params: z.object({
    이메일: z.string().describe('넣을 이메일 — @ 가 없는 글').default('tc_signup'),
  }),
  expected: null,
});

const FN_SIGNUP_015 = defineCase({
  tcId: 'MDA-FN-SIGNUP-015',
  name: '[계정 만들기] 화면 암호 "qa_pass_01" · 암호 확인 "qa_pass_02" 입력 후 이메일 입력칸 선택 시 "비밀번호가 일치하지 않습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("비밀번호가 일치하지 않습니다." 문구가 노출된다) (해 본 것: 20261206034858601-가입-양식-오류.json · 가입 양식 이메일 · 암호 넣고 [다음] 6번)',
  techniques: ['동등 분할'],
  params: z.object({
    암호: z.string().min(8).describe('암호 칸에 넣을 글 — 8자 이상').default('qa_pass_01'),
    암호확인: z.string().min(8).describe('암호 확인 칸에 넣을 글 — 암호와 다른 8자 이상').default('qa_pass_02'),
  }),
  expected: null,
});

const FN_SIGNUP_016 = defineCase({
  tcId: 'MDA-FN-SIGNUP-016',
  name: '[계정 만들기] 화면 두 암호 칸에 같은 8자 "qa_pass1" 입력 후 이메일 입력칸 선택 시 "비밀번호는 최소 8자 이상이어야 합니다" 문구가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면'],
  params: z.object({
    암호: z.string().length(8).describe('두 암호 칸에 넣을 글 — 8자').default('qa_pass1'),
  }),
  expected: null,
});

const FN_SIGNUP_005 = defineCase({
  tcId: 'MDA-FN-SIGNUP-005',
  name: '[계정 만들기] 화면 사용자명 입력칸에 공백만 입력 시 [다음] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-092',
  name: '가입 양식 — 이름 칸 규칙과 포커스가 나갈 때의 오류 문구를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_004, FN_SIGNUP_013, FN_SIGNUP_016, FN_SIGNUP_005, FN_SIGNUP_014, FN_SIGNUP_015],
});

test(procedure, async ({ driver }) => {
  const 가입 = new 계정만들기화면(driver);

  async function 빈양식(): Promise<void> {
    await 가입단계열기(driver, '계정 만들기', 초대링크);
    for (const 칸 of 모든칸) await 가입.칸비우기(칸);
  }

  async function 칸아래에글있나(칸들: 가입칸[], 글: string, 시간: number): Promise<boolean> {
    return 될때까지(
      driver,
      async () => {
        for (const 칸 of 칸들) if ((await 가입.칸오류글들(칸)).some((줄) => 줄.includes(글))) return true;
        return false;
      },
      시간,
    );
  }

  await test.cleanup('치울 것 없음 — 가입을 보내지 않는다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_004, async () => {
    await test.step('이름 입력칸 비운 채 나머지 칸에 유효 값 입력', async () => {
      await 빈양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기(유효값);
      await verify('[다음] 버튼이 활성화된다', await 가입.다음켜졌나(), true);
    });
  });

  await test.case(FN_SIGNUP_013, async ({ params }) => {
    await test.step('이름 입력칸에만 "QA 이름" 입력', async () => {
      await 빈양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.칸적기('이름', params.이름);
      await verify('[다음] 버튼이 비활성화된다', await 가입.다음켜졌나(), false);
    });
  });

  await test.case(FN_SIGNUP_016, async ({ params }) => {
    await test.step('두 암호 칸에 같은 8자 "qa_pass1" 입력 후 이메일 입력칸 선택', async () => {
      await 빈양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.칸눌러적기('암호', params.암호);
      await 가입.칸눌러적기('암호 확인', params.암호);
      await 가입.칸누르기('이메일');
      await verify('"비밀번호는 최소 8자 이상이어야 합니다" 문구가 노출되지 않는다', await 칸아래에글있나(['암호', '암호 확인'], '비밀번호는 최소 8자 이상이어야 합니다', 2_000), false);
    });
  });

  await test.case(FN_SIGNUP_005, async () => {
    await test.step('사용자명 입력칸에 공백만 입력', async () => {
      await 빈양식();
      await 가입.모두적기(유효값);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.칸적기('사용자명', '   ');
      await verify('[다음] 버튼이 비활성화된다', await 가입.다음켜졌나(), false);
    });
  });

  await test.case(FN_SIGNUP_014, async ({ params }) => {
    await test.step('이메일 입력칸에 "tc_signup" 입력 후 암호 입력칸 선택', async () => {
      await 빈양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.칸눌러적기('이메일', params.이메일);
      await 가입.칸누르기('암호');
      await verify('이메일 입력칸 아래 "유효한 이메일 주소처럼 보이지 않습니다." 문구가 노출된다', await 칸아래에글있나(['이메일'], '유효한 이메일 주소처럼 보이지 않습니다.', 5_000), true);
    });
  });

  await test.case(FN_SIGNUP_015, async ({ params }) => {
    await test.step('암호 "qa_pass_01" · 암호 확인 "qa_pass_02" 입력 후 이메일 입력칸 선택', async () => {
      await 빈양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.칸눌러적기('암호', params.암호);
      await 가입.칸눌러적기('암호 확인', params.암호확인);
      await 가입.칸누르기('이메일');
      await verify('"비밀번호가 일치하지 않습니다." 문구가 노출된다', await 칸아래에글있나(['암호', '암호 확인'], '비밀번호가 일치하지 않습니다.', 5_000), true);
    });
  });
});
