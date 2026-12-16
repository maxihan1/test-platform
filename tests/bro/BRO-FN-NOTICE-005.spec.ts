import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-005',
  name: '공지 화면 [QA] 공지 2건 차례로 등록 후 진입 시 나중에 만든 공지가 먼저 만든 공지보다 위에 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[QA] 공지 2건 차례로 등록'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 기기 = await 기기표시(page);
  const 먼저 = `[QA] BRO-FN-NOTICE-005 먼저 ${기기}`;
  const 나중 = `[QA] BRO-FN-NOTICE-005 나중 ${기기}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 먼저);
    await 제목으로공지정리(page, 나중);
  });
  await test.step('[QA] 공지 2건 차례로 등록', async () => {
    await 공지만들기(page, { title: 먼저, body: '순서 확인용 먼저' });
    await 공지만들기(page, { title: 나중, body: '순서 확인용 나중' });
  });
  await test.step('공지 화면 진입', async () => {
    await 화면.열기();
    const 내것 = (await 화면.표읽기()).map((r) => r['제목'] ?? '').filter((t) => t === 먼저 || t === 나중);
    await verify('[QA] 공지가 공지 표에 2건 표시된다', 내것.length, 2, { blocker: true });
    await verify('나중에 만든 공지가 먼저 만든 공지보다 위에 표시된다', 내것.join(', '), `${나중}, ${먼저}`);
  });
});
