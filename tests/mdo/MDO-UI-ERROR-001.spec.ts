import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ERROR-001',
  name: '404 화면에서 첫 화면 "/" 으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 없는 계정 번호의 404 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    없음문구: z.string().describe('404 화면 문구').default('찾으려는 페이지가 존재하지 않습니다.'),
    홈주소: z.string().describe('[Go home]이 여는 주소').default('/'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정상세화면(page);

  await test.step('없는 계정 번호의 404 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('999999999');
    await verify('404 화면 문구가 노출된다', await 화면.오류.문구(expected.없음문구).isVisible(), true, { blocker: true });
  });

  await test.step('[Go home] 선택', async () => {
    await verify('404 화면에서 첫 화면 "/" 으로 이동한다', await 화면.오류.홈으로가기(), expected.홈주소);
  });
});
