import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 공개프로필설정화면 } from './pages/profile-settings.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-SETTINGS-002',
  name: '"웹사이트 인증"과 "나를 기여자로 올릴 수 있도록 허용된 웹사이트들" 입력이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공개프로필설정화면(page);

  await test.step('일반 회원 로그인 후 [공개 프로필] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('[공개 프로필] 화면이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });

  await test.step('설정 [공개 프로필] [검증] 탭 선택', async () => {
    await 화면.검증탭누르기();
    const 인증 = await verify('"웹사이트 인증"이 노출된다', await 화면.웹사이트인증.isVisible(), true);
    const 허용 = await verify('"나를 기여자로 올릴 수 있도록 허용된 웹사이트들" 입력이 노출된다', await 화면.기여자허용칸.isVisible(), true);
    await verify('"웹사이트 인증"과 "나를 기여자로 올릴 수 있도록 허용된 웹사이트들" 입력이 노출된다', 인증 && 허용, true);
  });
});
