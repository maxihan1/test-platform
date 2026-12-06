import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 역할변경화면 } from './pages/account-role.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-054',
  name: '그 계정 역할 변경에서 [Moderator] 선택 후 [변경 사항을 저장] 선택 시 "역할이 성공적으로 변경되었습니다!" 알림이 노출된다',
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
    await test.step('신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정 역할 변경에서 [Moderator] 선택 후 [변경 사항을 저장] 선택', async () => {
      const 화면 = new 역할변경화면(page);
      await 상세.링크누르기('역할 변경');
      await 화면.역할저장('Moderator');
      await verify('"역할이 성공적으로 변경되었습니다!" 알림이 노출된다', await 화면.틀.알림.글('역할이 성공적으로 변경되었습니다!').isVisible(), true);
    });
  } finally {
    if (계정 !== undefined) {
      const 화면 = new 역할변경화면(page);
      await 상세.열기(계정.번호);
      await 화면.주소열기(await 상세.역할변경주소());
      await 화면.역할저장('역할 없음').catch(() => undefined);
      await 계정지우기(page, 계정.번호);
    }
  }
});
