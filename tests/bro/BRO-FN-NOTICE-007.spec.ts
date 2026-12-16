import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-007',
  name: '공지 화면 [QA] 제목 공지 1건 진입 시 "공지가 없습니다" 문구가 노출되지 않고 공지 표가 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[QA] 제목 공지 1건'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-007 1건 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('[QA] 제목 공지 1건 등록', async () => {
    await 공지만들기(page, { title: 제목, body: '1건 확인용' });
  });
  await test.step('공지 화면 진입', async () => {
    await 화면.열기();
    const 빈글없음 = await verify('"공지가 없습니다" 문구가 노출되지 않는다', await 화면.빈글.isVisible(), false);
    const 표 = await verify('공지 표가 표시된다', await 화면.표.isVisible(), true);
    await verify('"공지가 없습니다" 문구가 노출되지 않고 공지 표가 표시된다', 빈글없음 && 표, true);
  });
});
