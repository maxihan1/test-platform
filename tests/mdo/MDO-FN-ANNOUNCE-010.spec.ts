import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ANNOUNCE-010',
  name: '[발행 일정]을 비우고 [공지사항 생성] 선택 시 "공지사항이 성공적으로 발행되었습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 새 공지사항 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    성공문구: z.string().describe('발행 알림').default('공지사항이 성공적으로 발행되었습니다!'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 새공지 = new 새공지사항화면(page);
  const 목록 = new 공지사항화면(page);
  const 공지 = `자동 공지 ${고유이름('n')}`;

  try {
    await test.step('새 공지사항 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새공지.열기();
      await verify('[새 공지사항] 화면 제목이 노출된다', (await 새공지.틀.제목.textContent())?.trim() ?? '', '새 공지사항', { blocker: true });
    });

    await test.step('[발행 일정]을 비우고 [공지사항 생성] 선택', async () => {
      await 새공지.넣기(새공지.공지칸, 공지);
      await 새공지.넣기(새공지.발행일정칸, '');
      await 새공지.제출();
      await verify('"공지사항이 성공적으로 발행되었습니다!" 알림이 노출된다', await 새공지.틀.알림.글(expected.성공문구).isVisible(), true);
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
