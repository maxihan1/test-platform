import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-002',
  name: '공지 화면 [QA] 제목 공지 1건 진입 시 그 공지 [고친 시각]이 "<일시> · <운영자 아이디>"로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[QA] 제목 공지 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-002 고친 시각 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('[QA] 제목 공지 1건 등록', async () => {
    await 공지만들기(page, { title: 제목, body: '고친 시각 확인용' });
  });
  await test.step('공지 화면 진입', async () => {
    await 화면.열기();
    await verify('[QA] 제목 공지가 공지 표에 1건 표시된다', await 화면.줄(제목).count(), 1, { blocker: true });
    const 고친시각 = await 화면.칸글(제목, '고친 시각');
    await verify('그 공지 [고친 시각]이 "<일시> · <운영자 아이디>"로 표시된다', 고친시각.replace(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/, '<일시>'), `<일시> · ${params.loginId ?? ''}`);
  });
});
