import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입값만들기, 가입양식새로열기, 가입칸오류읽기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_SIGNUP_059 = defineCase({
  tcId: 'MDA-FN-SIGNUP-059',
  name: '[계정 만들기] 화면 사용자명 입력칸에 "qa_user1" 입력 후 [다음] 버튼 선택 시 사용자명 입력칸 아래 "이 사용자명은 이미 사용 중입니다. 다른 것을 시도하거나 다른 서버를 선택하세요." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['[계정 만들기] 화면', '사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
    사용자명: z.string().min(1).describe('넣을 사용자명 — 이 서버에 이미 있는 사용자명').default('qa_user1'),
  }),
  expected: null,
});

const FN_SIGNUP_060 = defineCase({
  tcId: 'MDA-FN-SIGNUP-060',
  name: '[계정 만들기] 화면 사용자명 입력칸에 예약된 이름 "support" 입력 후 [다음] 버튼 선택 시 사용자명 입력칸 아래 서버가 보낸 오류 설명 문구가 노출된다',
  platforms: ['android'],
  precondition: ['[계정 만들기] 화면', '사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    사용자명: z.string().min(1).describe('넣을 사용자명 — 서버가 예약해 둔 이름').default('support'),
  }),
  expected: null,
});

const FN_SIGNUP_050 = defineCase({
  tcId: 'MDA-FN-SIGNUP-050',
  name: '[계정 만들기] 화면 사용자명 "qa_user1" · "%" 가 든 이메일로 [다음] 버튼 선택 시 사용자명 입력칸 아래 오류 문구가 노출된다',
  platforms: ['android'],
  precondition: ['[계정 만들기] 화면', '사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    사용자명: z.string().min(1).describe('넣을 사용자명 — 이 서버에 이미 있는 사용자명').default('qa_user1'),
    이메일: z.string().min(1).describe('넣을 이메일 — % 가 든 주소').default('tc_sign%up@mastodon.maxihan.com'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-196',
  name: '가입 양식 — 이미 쓰는 사용자명 · 예약된 이름 · 함께 틀린 값으로 보내 오류 문구를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_059, FN_SIGNUP_060, FN_SIGNUP_050],
});

test(procedure, async ({ driver, params }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;

  const 유효값입력됐나 = async (값: ReturnType<typeof 가입값만들기>): Promise<boolean> =>
    (await 가입.칸읽기('사용자명')) === 값.사용자명 &&
    (await 가입.칸읽기('이메일')) === 값.이메일 &&
    (await 가입.칸읽기('암호')).length === 값.암호.length &&
    (await 가입.칸읽기('암호 확인')).length === 값['암호 확인'].length;

  await test.cleanup('치울 것 없음 — 서버가 거절하는 값만 보낸다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_SIGNUP_059, async ({ params: 값 }) => {
    await test.step('사용자명 입력칸에 "qa_user1" 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면', await 가입.떴나(), true, { blocker: true });
      const 유효값 = 가입값만들기();
      await 가입.모두적기(유효값);
      await verify('사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태', await 유효값입력됐나(유효값), true, { blocker: true });
      await 가입.모두적기({ 사용자명: 값.사용자명 });
      await 가입.다음누르기();
      await verify(
        '사용자명 입력칸 아래 "이 사용자명은 이미 사용 중입니다. 다른 것을 시도하거나 다른 서버를 선택하세요." 문구가 노출된다',
        await 가입칸오류읽기(driver, '사용자명'),
        '이 사용자명은 이미 사용 중입니다. 다른 것을 시도하거나 다른 서버를 선택하세요.',
      );
    });
  });

  await test.case(FN_SIGNUP_060, async ({ params: 값 }) => {
    await test.step('사용자명 입력칸에 예약된 이름 "support" 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면', await 가입.떴나(), true, { blocker: true });
      const 유효값 = 가입값만들기();
      await 가입.모두적기(유효값);
      await verify('사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태', await 유효값입력됐나(유효값), true, { blocker: true });
      await 가입.모두적기({ 사용자명: 값.사용자명 });
      await 가입.다음누르기();
      await verify('사용자명 입력칸 아래 서버가 보낸 오류 설명 문구가 노출된다', (await 가입칸오류읽기(driver, '사용자명')) !== '', true);
    });
  });

  await test.case(FN_SIGNUP_050, async ({ params: 값 }) => {
    await test.step('사용자명 "qa_user1" · "%" 가 든 이메일로 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면', await 가입.떴나(), true, { blocker: true });
      const 유효값 = 가입값만들기();
      await 가입.모두적기(유효값);
      await verify('사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태', await 유효값입력됐나(유효값), true, { blocker: true });
      await 가입.모두적기({ 사용자명: 값.사용자명, 이메일: 값.이메일 });
      await 가입.다음누르기();
      await verify('사용자명 입력칸 아래 오류 문구가 노출된다', (await 가입칸오류읽기(driver, '사용자명')) !== '', true);
      await verify('이메일 입력칸 아래 오류 문구가 노출된다', (await 가입칸오류읽기(driver, '이메일', 5_000)) !== '', true);
      await verify('사용자명 입력칸이 포커스 상태로 표시된다', await 가입.칸포커스됐나('사용자명'), true);
    });
  });
});
