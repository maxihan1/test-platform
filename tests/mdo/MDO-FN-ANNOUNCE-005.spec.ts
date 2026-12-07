import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ANNOUNCE-005',
  name: '공지사항 화면 진입 시 설정 관리 권한 없는 계정에게 [사용자들에게 알리기] 가 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['공지 관리만 가진 역할 계정 로그인 상태 · 케이스가 만든 게시 공지'],
  techniques: ['동등 분할'],
  params: z.object({
    annRoleId: z.string().describe('공지 관리 역할 아이디').optional().meta({ secret: true, account: '공지 관리만 가진 역할' }),
    annRolePassword: z.string().describe('공지 관리 역할 비밀번호').optional().meta({ secret: true, account: '공지 관리만 가진 역할' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 새공지 = new 새공지사항화면(page);
  const 목록 = new 공지사항화면(page);
  const 공지 = `자동 공지 ${고유이름('n')}`;

  try {
    await test.step('게시 공지 만들기', async () => {
      await 로그인하기(page, params.annRoleId, params.annRolePassword);
      await 새공지.공지만들기(공지);
    });

    await test.step('공지사항 화면 진입', async () => {
      await 목록.열기();
      await verify('케이스가 만든 공지 링크가 노출된다', await 목록.공지링크(공지).isVisible(), true, { blocker: true });
      const 줄 = await 목록.줄글(공지);
      await verify('설정 관리 권한 없는 계정에게 [사용자들에게 알리기] 가 노출되지 않는다', 줄.includes('사용자들에게 알리기'), false);
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
