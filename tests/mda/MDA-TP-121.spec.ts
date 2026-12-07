import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 가입값만들기, 가입양식새로열기 } from './helpers/signup.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';
import { 글읽기 } from './helpers/app.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 제목줄 } from './helpers/system.helper.js';

const UI_ONBOARD_001 = defineCase({
  tcId: 'MDA-UI-ONBOARD-001',
  name: '"수신함 확인하기" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['이메일 확인 대기 계정 로그인 상태; [수신함 확인하기] 화면'],
  held: '보류 — 다른 앱 로그인 — 이메일 확인 대기 계정은 웹이 /auth/setup 으로 보내 로그인 도우미가 토큰을 못 받는다',
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-121',
  name: '이메일 확인 대기 계정으로 켜 수신함 확인하기 제목을 본다',
  platforms: ['android'],
  precondition: ['이메일 확인 대기 계정 로그인 상태'],
  cases: [UI_ONBOARD_001],
});

test(procedure, async ({ driver }) => {
  const 가입 = new 계정만들기화면(driver);

  await test.cleanup('치울 것 없음 — 가입한 tc_signup 계정은 실행 준비가 지운다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(UI_ONBOARD_001, async ({ params: 값 }) => {
    await test.step('[수신함 확인하기] 화면 진입', async () => {
      await 가입양식새로열기(driver, 값.초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.모두적기(가입값만들기());
      await 가입.다음누르기();
      let 제목 = '';
      await 될때까지(
        driver,
        async () => {
          제목 = await 글읽기(driver, 제목줄(), 2_000);
          return 제목 !== '' && 제목 !== '계정 만들기';
        },
        30_000,
      );
      await verify('"수신함 확인하기" 제목이 노출된다', 제목, '수신함 확인하기');
    });
  });
});
