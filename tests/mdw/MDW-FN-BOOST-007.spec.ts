import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 계정글고르기 } from './helpers/post-find.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-BOOST-007',
  name: 'yuna_locked 팔로워만 글 부스트 아이콘 선택 시 부스트 버튼이 비활성화되어 인용할 수 없다',
  precondition: ['두 번째 사용자 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  let 주소 = '';

  await test.step('yuna_locked 팔로워만 글 찾기', async () => {
    const 둘째 = await 다른계정새창(page, params.user2Id, params.user2Password);
    try {
      주소 = (await 계정글고르기(둘째, 'yuna_locked', (글) => 글.visibility === 'private'))?.url ?? '';
    } finally {
      await 둘째.context().close();
    }
    await 로그인하기(page, params.user2Id, params.user2Password);
    await 화면.열기(주소);
    await verify('yuna_locked 팔로워만 글이 노출된다', await 화면.부스트.isVisible(), true, { blocker: true });
  });

  await test.step('yuna_locked 팔로워만 글 부스트 아이콘 선택', async () => {
    await 화면.부스트억지로누르기();
    const 막힘 = await verify('부스트 버튼이 비활성화된다', await 화면.부스트.isDisabled(), true);
    const 메뉴없음 = await verify('인용할 수 없다', await 화면.정확한메뉴항목('인용').isVisible(), false);
    await verify('부스트 버튼이 비활성화되어 인용할 수 없다', 막힘 && 메뉴없음, true);
  });
});
