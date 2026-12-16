import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-010',
  name: '[새 공지] 창 [저장] 후 뒤로 가기 시 공지 표에 "[QA] 뒤로" 공지가 1건 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[새 공지] 창 열림 · 제목 "[QA] 뒤로"'],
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
  const 기록 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-010 뒤로 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('기록 화면 거쳐 [새 공지] 창 진입 후 제목 입력', async () => {
    await 기록.열기();
    await 화면.열기();
    await 화면.새공지열기();
    await 화면.입력({ 제목, 내용: '뒤로 가기 확인용' });
    await verify('[새 공지] 창 제목 칸에 [QA] 제목이 표시된다', await 화면.제목칸.inputValue(), 제목, { blocker: true });
  });
  await test.step('[저장] 후 뒤로 가기', async () => {
    await 화면.저장누르기();
    await 화면.알림.글('공지를 저장했습니다').waitFor({ timeout: 10_000 });
    await 화면.뒤로가기();
    await 기록.그려질때까지();
    await 화면.열기();
    await verify('공지 표에 "[QA] 뒤로" 공지가 1건 표시된다', await 화면.줄(제목).count(), expected.줄수);
  });
});
