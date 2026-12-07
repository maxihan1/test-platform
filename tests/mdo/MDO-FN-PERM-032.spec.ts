import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이메일도메인차단화면 } from './pages/email-domain-blocks-nav-perm.page.js';
import { IP규칙화면 } from './pages/ip-blocks-nav-perm.page.js';
import { 사용자명규칙화면 } from './pages/username-blocks-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-032',
  name: '"/admin/email_domain_blocks" · "/admin/username_blocks" · "/admin/ip_blocks" 주소 차례로 진입 시 세 화면이 모두 403 으로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  await test.step('"/admin/email_domain_blocks" · "/admin/username_blocks" · "/admin/ip_blocks" 주소 차례로 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    const 화면1 = new 이메일도메인차단화면(page);
    await 화면1.열기();
    await verify('"/admin/email_domain_blocks" 화면 제목이 노출된다', await 화면1.틀.제목.isVisible(), true, { blocker: true });
    const 결과1 = await verify('"/admin/email_domain_blocks" 화면이 403 으로 노출된다', await 화면1.오류.문구(expected.권한없음문구).isVisible(), true);
    const 화면2 = new 사용자명규칙화면(page);
    await 화면2.열기();
    const 결과2 = await verify('"/admin/username_blocks" 화면이 403 으로 노출된다', await 화면2.오류.문구(expected.권한없음문구).isVisible(), true);
    const 화면3 = new IP규칙화면(page);
    await 화면3.열기();
    const 결과3 = await verify('"/admin/ip_blocks" 화면이 403 으로 노출된다', await 화면3.오류.문구(expected.권한없음문구).isVisible(), true);
    await verify('세 화면이 모두 403 으로 노출된다', 결과1 && 결과2 && 결과3, true);
  });
});
