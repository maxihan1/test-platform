import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-GRANT-004',
  name: '지급 이력 표 열 [번호] · [보낸 시각] · [제목] · [내용] · [받는 캐릭터] · [사유] · [처리]가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    const 열들 = (await 화면.이력머리들.allInnerTexts()).map((글) => 글.trim()).filter((글) => 글 !== '');
    await verify('지급 이력 표 열 [번호] · [보낸 시각] · [제목] · [내용] · [받는 캐릭터] · [사유] · [처리]가 노출된다', 열들.join(', '), '번호, 보낸 시각, 제목, 내용, 받는 캐릭터, 사유, 처리');
  });
});
