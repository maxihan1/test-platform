import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행게시물화면 } from './pages/trends-statuses.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TREND-001',
  name: '"/admin/trends/statuses" 주소 진입 시 [유행하는 게시물] 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({
    화면제목: z.string().describe('화면 제목').default('유행하는 게시물'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 유행게시물화면(page);

  await test.step('"/admin/trends/statuses" 주소 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 화면.열기();
    await verify('화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    await verify('[유행하는 게시물] 화면이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', expected.화면제목);
  });
});
