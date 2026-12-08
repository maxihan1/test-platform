import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-COMMON-006',
  name: '화면마다 본문 맨 위 큰 제목이 메뉴 이름과 같게 표시된다',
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
    await verify('[대시보드] 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('여섯 메뉴 화면 차례로 진입', async () => {
    const 제목들 = [(await 화면.머리.본문제목.innerText()).trim()];
    for (const 메뉴 of ['유저 · 제재', '지급 · 회수', '공지', '점검', '기록']) 제목들.push(await 화면.메뉴눌러제목읽기(메뉴));
    await verify('화면마다 본문 맨 위 큰 제목이 메뉴 이름과 같게 표시된다', 제목들.join(', '), '대시보드, 유저 · 제재, 지급 · 회수, 공지, 점검, 기록');
  });
});
