import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ANNOUNCE-008',
  name: '[공지사항]에 공백만 입력 후 [공지사항 생성] 선택 시 공지가 만들어지지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 새 공지사항 화면'],
  techniques: ['동등 분할'],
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
    await test.step('새 공지사항 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새공지.열기();
      await verify('[새 공지사항] 화면 제목이 노출된다', (await 새공지.틀.제목.textContent())?.trim() ?? '', '새 공지사항', { blocker: true });
    });

    await test.step('[공지사항]에 공백만 입력 후 [공지사항 생성] 선택', async () => {
      await 새공지.넣기(새공지.공지칸, '   ');
      await 새공지.제출();
      await verify('공지가 만들어지지 않는다', await 새공지.틀.알림.성공.isVisible(), false);
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
