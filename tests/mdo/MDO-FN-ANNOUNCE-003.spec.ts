import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ANNOUNCE-003',
  name: '공지사항 화면 진입 시 그 공지 행에 본문 앞부분 링크 · 날짜 · [게시 취소] · [삭제] 가 노출된다',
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

    await test.step('공지사항 화면 진입', async () => {
      await 목록.열기();
      await verify('케이스가 만든 공지 링크가 노출된다', await 목록.공지링크(공지).isVisible(), true, { blocker: true });
      const 줄 = await 목록.줄글(공지);
      const 본문 = await verify('그 공지 행에 본문 앞부분 링크가 노출된다', 줄.includes(공지), true);
      const 날짜 = await verify('그 공지 행에 날짜가 노출된다', /\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(줄), true);
      const 취소 = await verify('그 공지 행에 [게시 취소] 링크가 노출된다', 줄.includes('게시 취소'), true);
      const 삭제 = await verify('그 공지 행에 [삭제] 링크가 노출된다', 줄.includes('삭제'), true);
      await verify('그 공지 행에 본문 앞부분 링크 · 날짜 · [게시 취소] · [삭제] 가 노출된다', 본문 && 날짜 && 취소 && 삭제, true);
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
