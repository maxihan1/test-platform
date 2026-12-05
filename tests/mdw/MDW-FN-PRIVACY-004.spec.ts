import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 개인정보화면 } from './pages/privacy.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PRIVACY-004',
  name: '작성 상자 공개 범위를 [팔로워]로 저장 시 "이 계정은 비공개상태가 아닙니다." 문구가 노출되지 않는다',
  precondition: ['자동 수락을 끈 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 개인 = new 개인정보화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('새 팔로워 자동 수락 끄기', async () => {
    await 개인.열기();
    await 개인.자동수락.uncheck();
    await 개인.저장하기();
    await verify('"새 팔로워를 자동으로 수락하기"가 꺼진다', await 개인.켜짐(개인.자동수락), false, { blocker: true });
  });

  await test.step('작성 상자 공개 범위를 [팔로워]로 저장', async () => {
    await 웹.홈열기();
    await 웹.공개범위바꾸기('팔로워');
    await verify('"이 계정은 비공개상태가 아닙니다." 문구가 노출되지 않는다', await 웹.문구보임('이 계정은 비공개상태가 아닙니다.'), false);
  });
});
