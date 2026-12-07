import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FILTER-016',
  name: '없는 필터 번호 편집 주소 진입 시 화면이 깨지지 않고 안내가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['오류 추정'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 편집 = new 필터편집화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('없는 필터 번호 편집 주소 진입', async () => {
    const 상태 = await 편집.주소로열고그려질때까지('/filters/999999999/edit');
    const 안깨짐 = await verify('화면이 깨지지 않는다', 상태 > 0 && 상태 < 500, true);
    const 안내 = await verify('안내가 노출된다', await 편집.안내제목().isVisible(), true);
    await verify('화면이 깨지지 않고 안내가 노출된다', 안깨짐 && 안내, true);
  });
});
