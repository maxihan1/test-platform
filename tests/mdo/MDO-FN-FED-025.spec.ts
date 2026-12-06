import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 서버상세화면 } from './pages/instance-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-025',
  name: '"/admin/instances/<존재하지 않는 도메인>" 주소 진입 시 오류 화면으로 깨지지 않고 기록이 없다는 안내가 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['오류 추정'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 서버상세화면(page);
  const 도메인 = `${고유이름('nx')}.example`;

  await test.step('"/admin/instances/<존재하지 않는 도메인>" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    const 코드 = await 상세.열기(도메인);
    const 안깨짐 = await verify('오류 화면으로 깨지지 않는다', 코드 < 500, true);
    const 안내 = await verify('기록이 없다는 안내가 노출된다', await 상세.기록없음안내.isVisible(), true);
    await verify('오류 화면으로 깨지지 않고 기록이 없다는 안내가 노출된다', 안깨짐 && 안내, true);
  });
});
