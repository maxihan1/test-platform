import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 사이드킥화면 } from './pages/sidekiq-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-039',
  name: '"/sidekiq" 주소 진입 시 404 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({
    없음문구: z.string().describe('404 화면 문구').default('찾으려는 페이지가 존재하지 않습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 사이드킥화면(page);

  await test.step('"/sidekiq" 주소 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 화면.열기();
    await verify('주소를 연 화면이 노출된다', await 화면.응답화면.isVisible(), true, { blocker: true });
    await verify('404 화면이 노출된다', await 화면.오류.문구(expected.없음문구).isVisible(), true);
  });
});
