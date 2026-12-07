import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 공지수정화면 } from './pages/announcement-edit-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ERROR-008',
  name: '"/admin/announcements/999999999/edit" 주소 진입 시 404 화면 "찾으려는 페이지가 존재하지 않습니다." 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    없음문구: z.string().describe('404 화면 문구').default('찾으려는 페이지가 존재하지 않습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 공지수정화면(page);

  await test.step('"/admin/announcements/999999999/edit" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('999999999');
    await verify('화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    await verify('404 화면 "찾으려는 페이지가 존재하지 않습니다." 가 노출된다', await 화면.오류.문구(expected.없음문구).isVisible(), true);
  });
});
