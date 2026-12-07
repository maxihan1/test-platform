import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단확인화면 } from './pages/domain-block-confirm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-005',
  name: '"/admin/domain_blocks" 주소 진입 시 404 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 도메인차단확인화면(page);

  await test.step('"/admin/domain_blocks" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    const 코드 = await 화면.열기();
    const 없음 = await verify('응답 코드 404 가 반환된다', 코드, 404);
    const 문구 = await verify('"찾으려는 페이지가 존재하지 않습니다." 문구가 노출된다', await 화면.오류.문구('찾으려는 페이지가 존재하지 않습니다.').isVisible(), true);
    await verify('404 화면이 노출된다', 없음 && 문구, true);
  });
});
