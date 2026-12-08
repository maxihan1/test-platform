import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-COMMON-007',
  name: '확인 창 제목이 "확인"으로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('대시보드 화면 진입', async () => {
    await 화면.열기();
    await verify('헤더에 [로그아웃] 버튼이 노출된다', await 화면.머리.로그아웃버튼.isVisible(), true, { blocker: true });
  });
  await test.step('헤더 [로그아웃] 버튼 선택', async () => {
    await 화면.로그아웃창열기();
    await verify('확인 창 제목이 "확인"으로 노출된다', (await 화면.창.제목.innerText()).trim(), '확인');
    await 화면.창닫기('취소');
  });
});
