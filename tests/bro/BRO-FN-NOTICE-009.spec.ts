import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-009',
  name: '[새 공지] 창 [저장] 직후 새로 고침 시 공지 표에 "[QA] 새로고침" 공지가 1건 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[새 공지] 창 열림 · 제목 "[QA] 새로고침"'],
  techniques: ['오류 추정'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    줄수: z.number().describe('공지 표의 같은 제목 공지 줄 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-009 새로고침 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('공지 화면 [새 공지] 창 진입 후 제목 입력', async () => {
    await 화면.열기();
    await 화면.새공지열기();
    await 화면.입력({ 제목, 내용: '새로 고침 확인용' });
    await verify('[새 공지] 창 제목 칸에 [QA] 제목이 표시된다', await 화면.제목칸.inputValue(), 제목, { blocker: true });
  });
  await test.step('[저장] 직후 새로 고침', async () => {
    const 저장응답 = page.waitForResponse((r) => r.url().endsWith('/api/ops/notices') && r.request().method() === 'POST', { timeout: 10_000 });
    await 화면.저장누르기();
    await 저장응답;
    await 화면.새로고침();
    await 화면.열기();
    await verify('공지 표에 "[QA] 새로고침" 공지가 1건 표시된다', await 화면.줄(제목).count(), expected.줄수);
  });
});
