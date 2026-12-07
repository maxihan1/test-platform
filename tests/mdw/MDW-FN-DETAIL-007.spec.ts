import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 계정글고르기 } from './helpers/post-find.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DETAIL-007',
  name: 'yuna_locked 팔로워만 글 주소 진입 시 404 화면 "찾으려는 페이지가 존재하지 않습니다."가 노출되고 로그인 화면으로 이동하지 않는다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  let 경로 = '';

  await test.step('두 번째 사용자로 yuna_locked 팔로워만 글 주소 찾기', async () => {
    const 둘째 = await 다른계정새창(page, params.user2Id, params.user2Password);
    try {
      경로 = new URL((await 계정글고르기(둘째, 'yuna_locked', (글) => 글.visibility === 'private'))?.url ?? 'https://x.invalid/').pathname;
    } finally {
      await 둘째.context().close();
    }
    await 한국어화면(page);
    await verify('yuna_locked 팔로워만 글 주소가 조회된다', 경로.startsWith('/@yuna_locked/'), true, { blocker: true });
  });

  await test.step('yuna_locked 팔로워만 글 주소 진입', async () => {
    await 화면.열어보기(경로);
    const 안내 = await verify('"찾으려는 페이지가 존재하지 않습니다." 404 안내가 노출된다', await 화면.문구('찾으려는 페이지가 존재하지 않습니다.').isVisible(), true);
    const 남음 = await verify('로그인 화면으로 이동하지 않는다', 화면.주소경로().startsWith('/auth/sign_in'), false);
    await verify('404 화면 "찾으려는 페이지가 존재하지 않습니다."가 노출되고 로그인 화면으로 이동하지 않는다', 안내 && 남음, true);
  });
});
