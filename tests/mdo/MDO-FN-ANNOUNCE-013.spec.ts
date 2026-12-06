import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ANNOUNCE-013',
  name: '[게시 취소] 선택 · 확인 창 수락 시 "공지가 성공적으로 발행 취소되었습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 게시 공지'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    성공문구: z.string().describe('발행 취소 알림').default('공지가 성공적으로 발행 취소되었습니다!'),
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

    await test.step('[게시 취소] 선택 · 확인 창 수락', async () => {
      await 목록.열기();
      const 번호 = (await 목록.공지번호(공지)) ?? '';
      await 확인창답하기(page, true);
      await 목록.게시취소(번호);
      await verify('"공지가 성공적으로 발행 취소되었습니다!" 알림이 노출된다', await 목록.틀.알림.글(expected.성공문구).isVisible(), true);
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
