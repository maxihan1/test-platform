import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행게시물화면 } from './pages/trends-statuses.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TREND-002',
  name: '"/admin/trends/statuses" 주소 진입 시 분류 관리 권한 없는 계정에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['커스텀 에모지 화면만 볼 수 있는 역할 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    emojiRoleId: z.string().describe('커스텀 에모지 역할 아이디').optional().meta({ secret: true, account: '커스텀 에모지 화면만 볼 수 있는 역할' }),
    emojiRolePassword: z.string().describe('커스텀 에모지 역할 비밀번호').optional().meta({ secret: true, account: '커스텀 에모지 화면만 볼 수 있는 역할' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 유행게시물화면(page);

  await test.step('"/admin/trends/statuses" 주소 진입', async () => {
    await 로그인하기(page, params.emojiRoleId, params.emojiRolePassword);
    await 화면.열기();
    await verify('화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    await verify('분류 관리 권한 없는 계정에게 403 화면이 노출된다', await 화면.오류.문구(expected.권한없음문구).isVisible(), true);
  });
});
