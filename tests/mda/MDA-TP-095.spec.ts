import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입값만들기, 가입양식새로열기, 가입칸오류누르기, 가입칸오류읽기 } from './helpers/signup.helper.js';
import { 웹화면주소읽기 } from './helpers/profile.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const FN_SIGNUP_036 = defineCase({
  tcId: 'MDA-FN-SIGNUP-036',
  name: '[계정 만들기] 화면 사용자명 입력칸에 "qa_user1" 입력 후 [다음] 버튼 선택 시 사용자명 입력칸 아래 "이 사용자명은 이미 사용 중입니다. 다른 것을 시도하거나 다른 서버를 선택하세요." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  held: '보류 — 일회용 계정 없음 — 대상 서버가 가입 요청을 횟수 제한으로 막아("요청 횟수 제한에 도달했습니다") [다음] 뒤 가입이 진행되지 않는다',
  techniques: ['동등 분할'],
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
    사용자명: z.string().min(1).describe('넣을 사용자명 — 서버에 이미 있는 사용자명').default('qa_user1'),
  }),
  expected: null,
});

const FN_SIGNUP_035 = defineCase({
  tcId: 'MDA-FN-SIGNUP-035',
  name: '[계정 만들기] 화면 이메일 입력칸에 일반 회원의 이메일 입력 후 [다음] 버튼 선택 시 이메일 입력칸 아래 "이미 사용 중인 이메일 주소입니다. 혹시 비밀번호를 잊으셨나요?" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  held: '보류 — 디바이스 실행 4회 내내 Fail([계정 만들기] 화면 [이메일] 입력칸 아래 문구가 안 보인다) (해 본 것: 20261206034858601-가입-양식-오류.json · 가입 양식 이메일 · 암호 넣고 [다음] 6번)',
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디(이메일)').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_SIGNUP_037 = defineCase({
  tcId: 'MDA-FN-SIGNUP-037',
  name: '[계정 만들기] 화면 사용자명 입력칸에 예약된 이름 "support" 입력 후 [다음] 버튼 선택 시 사용자명 입력칸 아래 서버가 보낸 오류 설명 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  held: '보류 — 일회용 계정 없음 — 대상 서버가 가입 요청을 횟수 제한으로 막아("요청 횟수 제한에 도달했습니다") [다음] 뒤 가입이 진행되지 않는다',
  techniques: ['동등 분할'],
  params: z.object({
    사용자명: z.string().min(1).describe('넣을 사용자명 — 서버가 예약해 둔 이름').default('support'),
  }),
  expected: null,
});

const FN_SIGNUP_021 = defineCase({
  tcId: 'MDA-FN-SIGNUP-021',
  name: '[계정 만들기] 화면 사용자명 "qa_user1" · "%" 가 든 이메일로 [다음] 버튼 선택 시 사용자명 입력칸 아래 오류 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  held: '보류 — 일회용 계정 없음 — 대상 서버가 가입 요청을 횟수 제한으로 막아("요청 횟수 제한에 도달했습니다") [다음] 뒤 가입이 진행되지 않는다',
  techniques: ['동등 분할'],
  params: z.object({
    사용자명: z.string().min(1).describe('넣을 사용자명 — 서버에 이미 있는 사용자명').default('qa_user1'),
    이메일: z.string().min(1).describe('넣을 이메일 — "%" 가 든 주소').default('tc%signup@mastodon.maxihan.com'),
  }),
  expected: null,
});

const FN_SIGNUP_026 = defineCase({
  tcId: 'MDA-FN-SIGNUP-026',
  name: '[계정 만들기] 화면 이메일 입력칸에 막힌 도메인 주소 입력 후 [다음] 버튼 선택 시 이메일 입력칸 아래 "은 에서의 가입을 허용하지 않습니다. 다른 것을 시도하거나 다른 서버를 선택하세요." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 어드민 키 없음 — 이메일 도메인 차단 목록은 관리 API 로만 넣을 수 있는데 대상 서버 줄에 어드민 키가 없다',
  params: z.object({
    이메일: z.string().min(1).describe('넣을 이메일 — 서버 이메일 도메인 차단 목록에 든 주소').default('tcsignup@blocked.example'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-095',
  name: '가입 양식 — 이미 쓰이거나 서버가 막는 사용자명 · 이메일로 보내 오류 문구를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_036, FN_SIGNUP_035, FN_SIGNUP_037, FN_SIGNUP_021, FN_SIGNUP_026],
});

test(procedure, async ({ driver, params }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;

  await test.cleanup('치울 것 없음 — 서버가 거절하는 값만 보낸다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_036, async ({ params: 값 }) => {
    await test.step('사용자명 입력칸에 "qa_user1" 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기(가입값만들기(값.사용자명));
      await 가입.다음누르기();
      await verify(
        '사용자명 입력칸 아래 "이 사용자명은 이미 사용 중입니다. 다른 것을 시도하거나 다른 서버를 선택하세요." 문구가 노출된다',
        await 가입칸오류읽기(driver, '사용자명'),
        '이 사용자명은 이미 사용 중입니다. 다른 것을 시도하거나 다른 서버를 선택하세요.',
      );
    });
  });

  await test.case(FN_SIGNUP_035, async ({ params: 값 }) => {
    await test.step('이메일 입력칸에 일반 회원의 이메일 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 이메일: 값.loginId ?? '' });
      await 가입.다음누르기();
      await verify(
        '이메일 입력칸 아래 "이미 사용 중인 이메일 주소입니다. 혹시 비밀번호를 잊으셨나요?" 문구가 노출된다',
        await 가입칸오류읽기(driver, '이메일'),
        '이미 사용 중인 이메일 주소입니다. 혹시 비밀번호를 잊으셨나요?',
      );
    });
    await test.step('이미 사용 중 이메일 오류 문구의 링크 선택', async () => {
      await 가입칸오류누르기(driver, '이메일');
      const 주소 = await 웹화면주소읽기(driver, 'https://mastodon.maxihan.com/auth/password/new');
      await verify('https://mastodon.maxihan.com/auth/password/new 페이지가 브라우저에 노출된다', 주소.startsWith('https://mastodon.maxihan.com/auth/password/new'), true);
    });
  });

  await test.case(FN_SIGNUP_037, async ({ params: 값 }) => {
    await test.step('사용자명 입력칸에 예약된 이름 "support" 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기(가입값만들기(값.사용자명));
      await 가입.다음누르기();
      await verify('사용자명 입력칸 아래 서버가 보낸 오류 설명 문구가 노출된다', (await 가입칸오류읽기(driver, '사용자명')) !== '', true);
    });
  });

  await test.case(FN_SIGNUP_021, async ({ params: 값 }) => {
    await test.step('사용자명 "qa_user1" · "%" 가 든 이메일로 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(값.사용자명), 이메일: 값.이메일 });
      await 가입.다음누르기();
      await verify('사용자명 입력칸 아래 오류 문구가 노출된다', (await 가입칸오류읽기(driver, '사용자명')) !== '', true);
      await verify('이메일 입력칸 아래 오류 문구가 노출된다', (await 가입칸오류읽기(driver, '이메일')) !== '', true);
      await verify('사용자명 입력칸이 포커스 상태로 표시된다', await 가입.칸포커스됐나('사용자명'), true);
    });
  });

  await test.case(FN_SIGNUP_026, async ({ params: 값 }) => {
    await test.step('이메일 입력칸에 막힌 도메인 주소 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기({ ...가입값만들기(), 이메일: 값.이메일 });
      await 가입.다음누르기();
      await verify(
        '이메일 입력칸 아래 "은 에서의 가입을 허용하지 않습니다. 다른 것을 시도하거나 다른 서버를 선택하세요." 문구가 노출된다',
        (await 가입칸오류읽기(driver, '이메일')).includes('가입을 허용하지 않습니다. 다른 것을 시도하거나 다른 서버를 선택하세요.'),
        true,
      );
    });
    await test.step('막힌 도메인 오류 문구의 링크 선택', async () => {
      await 가입칸오류누르기(driver, '이메일');
      await verify('가입 경로 서버 고르기 화면으로 이동한다', await new 서버고르기화면(driver).가입경로떴나(), true);
    });
  });
});
