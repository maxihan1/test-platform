import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 이메일바꾸기화면 } from './pages/account-email.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-051',
  name: '그 계정 [이메일 바꾸기]에서 새 이메일 입력 후 [이메일 바꾸기] 선택 시 계정 상세로 이동하고 "이메일이 성공적으로 변경되었습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 준비 후 이메일 바꾸기 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정 [이메일 바꾸기]에서 새 이메일 입력 후 [이메일 바꾸기] 선택', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      const 번호 = 계정?.번호 ?? '';
      const 화면 = new 이메일바꾸기화면(page);
      await 화면.열기(번호);
      await 화면.바꾸기제출(`new-${아이디}@maxihan.com`);
      const 이동 = await verify('계정 상세로 이동한다', 상세.번호(), 번호);
      const 알림 = await verify('"이메일이 성공적으로 변경되었습니다!" 알림이 노출된다', await 상세.틀.알림.글('이메일이 성공적으로 변경되었습니다!').isVisible(), true);
      await verify('계정 상세로 이동하고 "이메일이 성공적으로 변경되었습니다!" 알림이 노출된다', 이동 && 알림, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
