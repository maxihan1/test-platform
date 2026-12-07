import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import type { 새계정 } from './helpers/account.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import type { Page } from '@playwright/test';
import { 개인정보화면 } from './pages/privacy.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PRIVACY-003',
  name: '두 번째 사용자가 그 계정 [팔로우] 선택 시 두 번째 사용자 화면 버튼이 [요청 취소]로 변경된다',
  precondition: ['자동 수락을 끈 신규 가입 계정'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 개인 = new 개인정보화면(page);
  let 계정: 새계정 | undefined;
  let 창: Page | undefined;

  try {
    await test.step('신규 가입 계정으로 로그인', async () => {
      계정 = await 신규계정로그인(page, params.adminId, params.adminPassword);
      await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
    });

    await test.step('새 팔로워 자동 수락 끄기', async () => {
      await 개인.열기();
      await 개인.자동수락.uncheck();
      await 개인.저장하기();
      await verify('"새 팔로워를 자동으로 수락하기"가 꺼진다', await 개인.켜짐(개인.자동수락), false, { blocker: true });
    });

    await test.step('두 번째 사용자가 그 계정 [팔로우] 선택', async () => {
      if (!계정) throw new Error('신규 가입 계정이 없다');
      창 = await 다른계정새창(page, params.user2Id, params.user2Password);
      const 둘째 = new 계정확인웹화면(창);
      await 둘째.프로필열기(계정.사용자명);
      await 둘째.팔로우누르기();
      const 바뀜 = await 둘째.버튼('요청 취소').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('두 번째 사용자 화면 버튼이 [요청 취소]로 변경된다', 바뀜, true);
    });
  } finally {
    if (창) await 창.context().close();
  }
});
