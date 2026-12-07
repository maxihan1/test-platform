import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정가입화면 } from './pages/settings-registrations.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-016',
  name: '서버 설정 가입 탭 진입 시 [가입 하는 이유를 필수로 입력하게 하기] 체크박스가 비활성화된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 가입 방식 [누구나 가입 할 수 있음]'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    가입방식: z.string().describe('지금 가입 방식').default('누구나 가입 할 수 있음'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 서버설정가입화면(page);

  await test.step('서버 설정 가입 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('가입 방식이 [누구나 가입 할 수 있음] 으로 노출된다', await 화면.고른가입방식(), expected.가입방식, { blocker: true });
    await verify('[가입 하는 이유를 필수로 입력하게 하기] 체크박스가 비활성화된다', await 화면.가입이유필수체크.isDisabled(), true);
  });
});
