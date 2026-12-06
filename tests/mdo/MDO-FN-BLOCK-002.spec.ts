import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 차단된이메일도메인화면 } from './pages/email-domain-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-002',
  name: '"/admin/email_domain_blocks" 주소 진입 시 차단 관리 권한 없는 Moderator 에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['Moderator 계정 로그인 상태'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 차단된이메일도메인화면(page);

  await test.step('"/admin/email_domain_blocks" 주소 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    const 코드 = await 화면.열기();
    const 막힘 = await verify('응답 코드 403 이 반환된다', 코드, 403);
    const 문구 = await verify('"이 페이지를 표시할 권한이 없습니다." 문구가 노출된다', await 화면.오류.문구('이 페이지를 표시할 권한이 없습니다.').isVisible(), true);
    await verify('차단 관리 권한 없는 Moderator 에게 403 화면이 노출된다', 막힘 && 문구, true);
  });
});
