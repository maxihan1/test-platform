import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공지지우기 } from './helpers/role-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 공지미리보기화면 } from './pages/announcement-preview-nav-perm.page.js';
import { 공지사항화면 } from './pages/announcements-nav-perm.page.js';
import { 새공지사항화면 } from './pages/announcements-new-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-047',
  name: '공지 알림 미리보기 주소 진입 시 설정 관리 권한 없는 계정에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['공지 관리만 가진 역할 계정 로그인 상태 · 케이스가 만든 게시 공지'],
  techniques: ['동등 분할'],
  params: z.object({
    noticeOnlyId: z.string().describe('공지 관리 역할 아이디').optional().meta({ secret: true, account: '공지 관리만 가진 역할' }),
    noticeOnlyPassword: z.string().describe('공지 관리 역할 비밀번호').optional().meta({ secret: true, account: '공지 관리만 가진 역할' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 새공지 = new 새공지사항화면(page);
  const 목록 = new 공지사항화면(page);
  const 화면 = new 공지미리보기화면(page);
  const 글 = `미리보기 ${고유이름('n')}`;
  let 번호 = '';
  let 만듦 = false;

  try {
    await test.step('게시 공지 준비', async () => {
      await 로그인하기(page, params.noticeOnlyId, params.noticeOnlyPassword);
      await 새공지.열기();
      만듦 = true;
      await 새공지.생성(글);
    });

    await test.step('케이스가 만든 게시 공지 확인', async () => {
      번호 = await 목록.공지번호(글);
      await verify('케이스가 만든 공지가 목록에 표시된다', /^\d+$/.test(번호), true, { blocker: true });
    });

    await test.step('공지 알림 미리보기 주소 진입', async () => {
      await 화면.열기(번호);
      await verify('설정 관리 권한 없는 계정에게 403 화면이 노출된다', await 화면.오류.문구(expected.권한없음문구).isVisible(), true);
    });
  } finally {
    if (만듦) await 공지지우기(page, 글);
  }
});
