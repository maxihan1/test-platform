import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 앱다시켜기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 가입값만들기, 가입양식새로열기, 수신함떴나 } from './helpers/signup.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';
import { 꾸러미 } from './helpers/app.helper.js';
import { 화면글자포함읽기 } from './helpers/onboarding.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';

const FN_LOGIN_012 = defineCase({
  tcId: 'MDA-FN-LOGIN-012',
  name: '이메일 확인 대기 계정으로 로그인된 채 앱 실행 시 앱 첫 화면으로 [수신함 확인하기] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['이메일 확인 대기 계정 로그인 상태'],
  held: '보류 — 다른 앱 로그인 — 이메일 확인 대기 계정은 웹이 /auth/setup 으로 보내 로그인 도우미가 토큰을 못 받는다',
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-129',
  name: '이메일 확인 대기 계정으로 로그인된 채 켜 이메일 확인 화면을 본다',
  platforms: ['android'],
  precondition: ['이메일 확인 대기 계정 로그인 상태'],
  cases: [FN_LOGIN_012],
});

test(procedure, async ({ driver }) => {
  const 가입 = new 계정만들기화면(driver);

  const 수신함까지가기 = async (초대링크: string): Promise<boolean> => {
    if (await 수신함떴나(driver, 3_000)) return true;
    await 가입양식새로열기(driver, 초대링크);
    await 가입.모두적기(가입값만들기());
    await 가입.다음누르기();
    return 수신함떴나(driver);
  };

  await test.cleanup('치울 것 없음 — 가입한 tc_signup 계정은 실행 준비가 지운다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_LOGIN_012, async ({ params: 값 }) => {
    await test.step('가입 양식을 끝까지 보내 이메일 확인 대기 계정 만들기', async () => {
      await verify('가입 직후 [수신함 확인하기] 화면이 노출된다', await 수신함까지가기(값.초대링크), true, { blocker: true });
    });
    await test.step('이메일 확인 대기 계정으로 로그인된 채 앱 실행', async () => {
      await 앱다시켜기(driver, 꾸러미);
      await verify('앱 첫 화면으로 [수신함 확인하기] 화면이 노출된다', await 수신함떴나(driver), true);
      const 안내 = await 화면글자포함읽기(driver, '인증하기 위해');
      if (안내 === undefined) await verify.unread('안내 문장의 이메일 자리에 "TODO unknown email" 이 표시된다', '안내 문장');
      else await verify('안내 문장의 이메일 자리에 "TODO unknown email" 이 표시된다', 안내.includes('TODO unknown email'), true);
    });
  });
});
