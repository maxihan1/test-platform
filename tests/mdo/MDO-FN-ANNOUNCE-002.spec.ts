import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ANNOUNCE-002',
  name: '"/admin/announcements" 주소 진입 시 공지 관리 권한 없는 계정에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['규칙 관리만 가진 역할 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    ruleRoleId: z.string().describe('규칙 관리 역할 아이디').optional().meta({ secret: true, account: '규칙 관리만 가진 역할' }),
    ruleRolePassword: z.string().describe('규칙 관리 역할 비밀번호').optional().meta({ secret: true, account: '규칙 관리만 가진 역할' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 공지사항화면(page);

  await test.step('"/admin/announcements" 주소 진입', async () => {
    await 로그인하기(page, params.ruleRoleId, params.ruleRolePassword);
    await 화면.열기();
    await verify('화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    await verify('공지 관리 권한 없는 계정에게 403 화면이 노출된다', await 화면.오류.문구(expected.권한없음문구).isVisible(), true);
  });
});
