import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지미리보기화면 } from './pages/announcement-preview.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ANNOUNCE-004',
  name: '"공지사항 알림 미리보기" 화면에 [미리보기를 <내 이메일>에 보내기] · [N 건의 메일 발송] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 게시 공지'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    화면제목: z.string().describe('미리보기 화면 제목').default('공지사항 알림 미리보기'),
  }),
});

test(spec, async ({ page, params, expected }) => {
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
    });

    await test.step('[사용자들에게 알리기] 선택', async () => {
      const 미리보기 = new 공지미리보기화면(page);
      await 목록.사용자들에게알리기((await 목록.공지번호(공지)) ?? '');
      const 제목 = await verify('"공지사항 알림 미리보기" 화면이 노출된다', (await 미리보기.틀.제목.textContent())?.trim() ?? '', expected.화면제목);
      const 보내기 = await verify('[미리보기를 <내 이메일>에 보내기] 링크가 노출된다', await 미리보기.미리보기보내기.isVisible(), true);
      const 발송 = await verify('[N 건의 메일 발송] 링크가 노출된다', await 미리보기.메일발송.isVisible(), true);
      await verify('"공지사항 알림 미리보기" 화면에 [미리보기를 <내 이메일>에 보내기] · [N 건의 메일 발송] 이 노출된다', 제목 && 보내기 && 발송, true);
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
