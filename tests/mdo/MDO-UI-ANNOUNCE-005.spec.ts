import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지미리보기화면 } from './pages/announcement-preview.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ANNOUNCE-005',
  name: '[공지사항] 목록 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 게시 공지의 알림 미리보기 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 새공지 = new 새공지사항화면(page);
  const 목록 = new 공지사항화면(page);
  const 미리보기 = new 공지미리보기화면(page);
  const 공지 = `자동 공지 ${고유이름('n')}`;

  try {
    await test.step('게시 공지 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새공지.공지만들기(공지);
    });

    await test.step('게시 공지의 알림 미리보기 화면 진입', async () => {
      await 목록.열기();
      await 목록.사용자들에게알리기((await 목록.공지번호(공지)) ?? '');
      await verify('[공지사항 알림 미리보기] 화면 제목이 노출된다', (await 미리보기.틀.제목.textContent())?.trim() ?? '', '공지사항 알림 미리보기', { blocker: true });
    });

    await test.step('[공지사항으로 돌아가기] 선택', async () => {
      await 미리보기.돌아가기();
      await verify('[공지사항] 목록 화면으로 이동한다', (await 목록.틀.제목.textContent())?.trim() ?? '', '공지사항');
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
