import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 공지편집화면 } from './pages/announcement-edit.page.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ANNOUNCE-007',
  name: '그 공지 편집 화면 진입 시 [발행 일정] 칸이 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 게시 공지'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 새공지 = new 새공지사항화면(page);
  const 목록 = new 공지사항화면(page);
  const 공지 = `자동 공지 ${고유이름('n')}`;

  try {
    await test.step('게시 공지 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새공지.공지만들기(공지);
    });

    await test.step('그 공지 편집 화면 진입', async () => {
      const 편집 = new 공지편집화면(page);
      await 목록.열기();
      await 편집.열기((await 목록.공지번호(공지)) ?? '');
      await verify('공지사항 편집 화면에 그 공지 본문이 노출된다', await 편집.공지칸.inputValue(), 공지, { blocker: true });
      await verify('[발행 일정] 칸이 노출되지 않는다', await 편집.발행일정칸.isVisible(), false);
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
