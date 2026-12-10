import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 이메일도메인풀기 } from './helpers/admin.helper.js';
import { 가입값만들기, 가입양식새로열기, 가입칸오류읽기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';
import { 시작화면 } from './pages/start.page.js';

const FN_SIGNUP_056 = defineCase({
  tcId: 'MDA-FN-SIGNUP-056',
  name: '[계정 만들기] 화면 이메일 입력칸에 끝이 하이픈인 도메인 주소 입력 후 [다음] 버튼 선택 시 이메일 입력칸 아래 "존재하지 않는 것 같습니다" 가 든 문구가 노출된다',
  platforms: ['android'],
  precondition: ['[계정 만들기] 화면', '사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
    이메일: z.string().min(1).describe('넣을 이메일 — 도메인 끝이 하이픈인 주소').default('tc_signup@example.com-'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-197',
  name: '가입 양식 — 없는 도메인 · 막힌 도메인 · 이미 쓰는 이메일로 보내 오류 문구를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_056],
});

test(procedure, async ({ driver, params, admin }) => {
  const 가입 = new 계정만들기화면(driver);
  const 초대링크 = params.초대링크;
  let 막은번호 = '';

  const 유효값입력됐나 = async (값: ReturnType<typeof 가입값만들기>): Promise<boolean> =>
    (await 가입.칸읽기('사용자명')) === 값.사용자명 &&
    (await 가입.칸읽기('이메일')) === 값.이메일 &&
    (await 가입.칸읽기('암호')).length === 값.암호.length &&
    (await 가입.칸읽기('암호 확인')).length === 값['암호 확인'].length;

  await test.cleanup('이 프로시저가 막은 이메일 도메인 차단 삭제', async () => {
    if (막은번호 !== '') await 이메일도메인풀기(admin, 막은번호);
  });

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_SIGNUP_056, async ({ params: 값 }) => {
    await test.step('이메일 입력칸에 끝이 하이픈인 도메인 주소 입력 후 [다음] 버튼 선택', async () => {
      await 가입양식새로열기(driver, 초대링크);
      await verify('[계정 만들기] 화면', await 가입.떴나(), true, { blocker: true });
      const 유효값 = 가입값만들기();
      await 가입.모두적기(유효값);
      await verify('사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태', await 유효값입력됐나(유효값), true, { blocker: true });
      await 가입.모두적기({ 이메일: 값.이메일 });
      await 가입.다음누르기();
      await verify('이메일 입력칸 아래 "존재하지 않는 것 같습니다" 가 든 문구가 노출된다', (await 가입칸오류읽기(driver, '이메일')).includes('존재하지 않는 것 같습니다'), true);
    });
  });

});
