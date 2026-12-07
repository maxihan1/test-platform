import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기, 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 조치화면 } from './pages/account-action.page.js';
import { 신고목록화면계정 } from './pages/reports-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-010',
  name: '조치 취하기에서 [제한] 선택 후 [조치 취하기] 선택 시 그 계정의 신고가 신고 목록 [해결]에 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 미해결 신고가 걸린 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 조치 = new 조치화면(page);
  let 계정: 만든계정 | undefined;
  let 신고번호 = '';
  try {
    await test.step('미해결 신고가 걸린 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      신고번호 = await 신고만들기(page, 계정.아이디);
      await 조치.열기(계정.번호);
      await verify('[조치 취하기] 버튼이 노출된다', await 조치.조치취하기.isVisible(), true, { blocker: true });
    });

    await test.step('조치 취하기에서 [제한] 선택 후 [조치 취하기] 선택', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      const 목록 = new 신고목록화면계정(page);
      await 조치.유형고르기('제한');
      await 조치.알림끄기();
      await 조치.제출();
      await 목록.열기('?resolved=1');
      await verify('그 계정의 신고가 신고 목록 [해결]에 표시된다', await 목록.계정묶음(아이디).isVisible(), true);
    });
  } finally {
    if (신고번호 !== '') await 신고해결(page, 신고번호).catch(() => undefined);
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
